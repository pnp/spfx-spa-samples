import { HttpResponse, RequestOptions, SharePointTransport, WebIdentity } from '../../core/contracts';
import { JsonObject, object } from '../../data/api';
import { APP_ID, SCHEMA, SCHEMA_VERSION, SEED_VERSION } from '../../data/schema';

export const WEB: WebIdentity = { id: '11111111-1111-4111-8111-111111111111', url: 'https://example.invalid/sites/dispatch/subweb', title: 'Isolated test web', userId: 7, userName: 'Test author', canManageLists: true, canAddItems: true, timeZone: 'Europe/London' };
export function response(value: unknown, status = 200, headers: Readonly<Record<string, string>> = {}): HttpResponse {
  return {
    status, ok: status >= 200 && status < 300,
    headers: { get: name => Object.entries(headers).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1] || null },
    text: async () => JSON.stringify(value)
  };
}
export class ScriptTransport implements SharePointTransport {
  public readonly calls: { url: string; options: RequestOptions }[] = [];
  public constructor(private readonly handler: (url: string, options: RequestOptions) => HttpResponse | Promise<HttpResponse>) {}
  public async request(url: string, options: RequestOptions = {}): Promise<HttpResponse> {
    this.calls.push({ url, options });
    return this.handler(decodeURIComponent(url), options);
  }
}
export const closeRow = (id = 1, price = 67.83): JsonObject => ({ Id: id, RecordKey: `zcor-2026-12-0${id}`, Title: 'Illustrative close', AuthorId: 7, Modified: '2026-12-02T00:00:00Z', '@odata.etag': '"1"', Symbol: 'ZCOR', CloseDate: `2026-12-0${id}`, ClosePrice: price, CurrencyCode: 'USD' });

export function writeManifests(): JsonObject[] {
  return SCHEMA.map((definition, index) => ({
    Id: 200 + index, RecordKey: `manifest-${definition.key}`, EntryKind: 'ListManifest',
    AppId: APP_ID, WebId: WEB.id, SchemaVersion: SCHEMA_VERSION, SeedVersion: SEED_VERSION,
    OwnedListKey: definition.key, OwnedListId: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    RunId: null, LeaseExpiresAt: null, HeartbeatAt: null, 'odata.etag': '"1"'
  }));
}

export function withWriteManifests(transport: SharePointTransport, manifests = writeManifests()): ScriptTransport {
  let version = 1;
  return new ScriptTransport((url, request) => {
    if (!url.includes("/Lists/DDSetup'") || !url.includes('/items')) return transport.request(url, request);
    if (request.method === 'POST') {
      const id = Number(/\/items\((\d+)\)/.exec(url)?.[1]);
      const row = manifests.find(value => value.Id === id);
      if (!row || request.headers?.['IF-MATCH'] !== row['odata.etag']) return response({ error: { message: 'Manifest ETag conflict' } }, 412);
      Object.assign(row, object(JSON.parse(request.body || '{}')), { 'odata.etag': `"${++version}"` });
      return response({}, 204);
    }
    const key = /RecordKey eq '([^']+)'/.exec(url)?.[1];
    return response({ value: manifests.filter(row => row.RecordKey === key).map(row => ({ ...row })) });
  });
}
