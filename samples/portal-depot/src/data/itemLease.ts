import { ListKey, WebIdentity } from '../core/contracts';
import { Api, delay, endpoint, JsonObject, number, query, quote, SharePointError, string } from './api';
import { APP_ID, SCHEMA_VERSION, SEED_VERSION, schemaFor } from './schema';

const duration = 120000;
const heartbeatInterval = 30000;

function version(row: JsonObject): string {
  return string(row['odata.etag'] ?? row['@odata.etag'], 'Write coordination ETag');
}

export async function withItemWriteLease<T>(
  api: Api,
  web: WebIdentity,
  list: ListKey,
  work: (guard: () => Promise<void>) => Promise<T>
): Promise<T> {
  const setup = schemaFor('Setup');
  const path = (suffix: string): string => endpoint(web, setup.url, suffix);
  const run = crypto.randomUUID();
  const state: { owned: boolean; lost?: Error; renewal: Promise<void> } = { owned: false, renewal: Promise.resolve() };
  const lose = (error: Error): Error => { state.lost = state.lost || error; return state.lost; };
  const read = async (): Promise<JsonObject> => {
    const records = await api.collection(path(`/items?$filter=RecordKey eq ${query(quote(`manifest-${list}`))}&$top=2`));
    const row = records[0];
    if (records.length !== 1 || row.EntryKind !== 'ListManifest' || row.AppId !== APP_ID ||
      typeof row.WebId !== 'string' || row.WebId.toLowerCase() !== web.id.toLowerCase() ||
      row.SchemaVersion !== SCHEMA_VERSION || row.SeedVersion !== SEED_VERSION || row.OwnedListKey !== list) {
      throw new Error(`${list}: the owned write-coordination manifest is missing or incompatible. Ask the setup owner to inspect this installation.`);
    }
    return row;
  };
  const guard = async (): Promise<void> => {
    if (state.lost) throw state.lost;
    const row = await read();
    if (state.lost) throw state.lost;
    if (row.RunId !== run || Date.parse(string(row.LeaseExpiresAt, 'Write lease expiry')) <= api.now()) {
      throw lose(new Error(`${list}: the write lease expired or changed owner. Refresh before retrying; no further writes were scheduled.`));
    }
  };
  const patch = async (row: JsonObject, changes: JsonObject): Promise<void> => {
    await api.post(path(`/items(${number(row.Id, 'Write manifest ID')})`), changes, undefined,
      { 'IF-MATCH': version(row), 'X-HTTP-Method': 'MERGE' });
  };
  const renew = (): void => {
    state.renewal = state.renewal.then(async () => {
      for (let attempt = 0; ; attempt++) {
        await guard();
        const row = await read();
        if (row.RunId !== run) throw new Error(`${list}: write coordination ownership changed.`);
        try {
          await patch(row, { HeartbeatAt: new Date(api.now()).toISOString(), LeaseExpiresAt: new Date(api.now() + duration).toISOString() });
          return;
        } catch (error) {
          if (!(error instanceof SharePointError) || ![412, 429, 503, 504].includes(error.status) || attempt >= 3) throw error;
          await delay(error.retryAfter ?? 250 * Math.pow(2, attempt));
        }
      }
    }).catch((error: unknown) => { lose(error instanceof Error ? error : new Error(String(error))); });
  };
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let outcome: { ok: true; value: T } | { ok: false; error: unknown } | undefined;
  try {
    for (let attempt = 0; ; attempt++) {
      const row = await read();
      const expires = row.LeaseExpiresAt ? Date.parse(string(row.LeaseExpiresAt, 'Write lease expiry')) : 0;
      if (row.RunId && expires + 2000 > api.now()) {
        if (attempt >= 20) throw new Error(`${list}: another save is still running. Wait a moment, then retry.`);
        await delay(500);
        continue;
      }
      try {
        await patch(row, { RunId: run, HeartbeatAt: new Date(api.now()).toISOString(), LeaseExpiresAt: new Date(api.now() + duration).toISOString() });
        state.owned = true;
        break;
      } catch (error) {
        const current = await read();
        if (current.RunId === run) { state.owned = true; break; }
        if (!(error instanceof SharePointError) || ![412, 429, 503, 504].includes(error.status) || attempt >= 20) throw error;
        await delay(error.retryAfter ?? 250);
      }
    }
    await guard();
    heartbeat = setInterval(renew, heartbeatInterval);
    const result = await work(guard);
    await guard();
    outcome = { ok: true, value: result };
  } catch (error) {
    outcome = { ok: false, error };
  } finally {
    if (heartbeat !== undefined) clearInterval(heartbeat);
    await state.renewal;
  }
  if (state.owned) {
      try {
        for (let attempt = 0; ; attempt++) {
          const row = await read();
          if (row.RunId !== run) throw new Error(`${list}: the saved operation lost its lease; another owner's lease was not cleared.`);
          try {
            await patch(row, { RunId: null, LeaseExpiresAt: null, HeartbeatAt: null });
            break;
          } catch (error) {
            const current = await read();
            if (!current.RunId) break;
            if (!(error instanceof SharePointError) || ![412, 429, 503, 504].includes(error.status) || attempt >= 3) throw error;
            await delay(error.retryAfter ?? 250);
          }
        }
      } catch (cleanup) {
        const message = cleanup instanceof Error ? cleanup.message : String(cleanup);
        const primary = outcome?.ok === false ? outcome.error : undefined;
        outcome = { ok: false, error: new Error(primary
          ? `${primary instanceof Error ? primary.message : String(primary)} Write coordination could not be released: ${message}`
          : `The operation finished, but its write lease could not be released. Refresh before retrying. ${message}`) };
      }
  }
  if (!outcome) throw new Error(`${list}: the coordinated write did not finish.`);
  if (!outcome.ok) throw outcome.error;
  return outcome.value;
}
