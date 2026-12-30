import { ListKey, RequestOptions } from '../../core/contracts';
import { JsonObject, object } from '../../data/api';
import { createProvisioning } from '../../data/provisioning';
import { createRepository } from '../../data/repository';
import { APP_ID, FieldDefinition, OWNERSHIP_MARKER, SCHEMA, SCHEMA_VERSION, SEED_VERSION } from '../../data/schema';
import { createSeeds } from '../../data/seeds';
import { response, ScriptTransport, WEB } from './support';

/**
 * Protocol-shaped fault fixture, not evidence that SharePoint accepts the schema.
 * Only pre-existing field metadata is represented; no fake CreateFieldAsXml engine.
 */
function installation(options: { ready?: boolean; noCoordinator?: boolean; bootstrap?: boolean; absent?: ListKey; missing?: readonly string[]; loseAfterCreate?: boolean; throttleCreate?: boolean; brokenField?: string } = {}): {
  transport: ScriptTransport; business: Map<ListKey, JsonObject[]>; setup: JsonObject[]; writes: JsonObject[]; creates: JsonObject[];
} {
  const guids = new Map(SCHEMA.map((definition, index) => [definition.key, `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`]));
  const common = { AppId: APP_ID, WebId: WEB.id, SchemaVersion: SCHEMA_VERSION, SeedVersion: SEED_VERSION };
  const setup: JsonObject[] = SCHEMA.map((definition, index) => ({ Id: index + 2, RecordKey: `manifest-${definition.key}`, Title: definition.title, EntryKind: 'ListManifest', ...common, OwnedListKey: definition.key, OwnedListId: guids.get(definition.key), '@odata.etag': '"1"' }));
  if (options.bootstrap) setup.length = 0;
  else if (!options.noCoordinator) setup.unshift({ Id: 1, RecordKey: 'coordinator', Title: 'Setup coordinator', EntryKind: 'Coordinator', ...common, State: options.ready ? 'Ready' : 'Failed', ConsentedAt: '2026-12-01T00:00:00Z', ConsentedById: 7, '@odata.etag': '"1"' });
  const seeds = createSeeds(WEB.timeZone);
  const ids = new Map(seeds.map((seed, index) => [`${seed.list}:${seed.key}`, index + 101]));
  const business = new Map<ListKey, JsonObject[]>();
  for (const definition of SCHEMA.filter(value => value.key !== 'Setup')) business.set(definition.key, []);
  seeds.forEach(seed => {
    if (options.missing?.indexOf(`${seed.list}:${seed.key}`) !== undefined && options.missing.indexOf(`${seed.list}:${seed.key}`) >= 0) return;
    const raw: JsonObject = { Id: ids.get(`${seed.list}:${seed.key}`), RecordKey: seed.key, Title: seed.key === 'early-crew' ? 'Deliberately edited story - preserve me' : seed.title, AuthorId: 7, Modified: '2026-12-01T00:00:00Z', '@odata.etag': '"5"' };
    for (const [name, value] of Object.entries(seed.values)) raw[value && typeof value === 'object' ? `${name}Id` : name] = value && typeof value === 'object' ? ids.get(`${value.list}:${value.key}`) : value;
    business.get(seed.list)?.push(raw);
  });
  const fieldMetadata = (field: FieldDefinition): JsonObject => ({
    InternalName: field.name, TypeAsString: field.type, Required: field.required, Indexed: Boolean(field.indexed), EnforceUniqueValues: Boolean(field.unique), MaxLength: field.maxLength,
    SchemaXml: `<Field Decimals="${field.decimals ?? 0}" LCID="1033"/>`, CurrencyLocaleId: 1033, RichText: false, AppendOnly: false, DisplayFormat: field.dateOnly ? 0 : 1,
    Choices: field.choices, FillInChoice: false, LookupList: field.lookup ? guids.get(field.lookup) : undefined, LookupWebId: WEB.id, LookupField: 'Title', RelationshipDeleteBehavior: 2, AllowMultipleValues: false, SelectionMode: 0
  });
  const writes: JsonObject[] = [], creates: JsonObject[] = [];
  let version = 1, nextId = 1000, throttled = false;
  const transport = new ScriptTransport((url: string, request: RequestOptions) => {
    if (url.startsWith('/_api/web/currentuser?')) return response({ Id: WEB.userId, IsSiteAdmin: true });
    if (url.startsWith('/_api/web?')) return response({ Id: WEB.id, Url: WEB.url, EffectiveBasePermissions: { High: '0', Low: '2063' } });
    if (url.startsWith('/_api/web/lists?')) return response({ value: SCHEMA.filter(def => def.key !== options.absent && (!options.bootstrap || setup.length || def.key === 'Setup')).map(definition => ({
      Id: guids.get(definition.key), Title: definition.title, Description: OWNERSHIP_MARKER, BaseTemplate: 100, Hidden: false, ItemCount: definition.key === 'Setup' ? setup.length : business.get(definition.key)?.length,
      EnableVersioning: true, ReadSecurity: definition.ownItems ? 2 : 1, WriteSecurity: definition.ownItems ? 2 : 1, RootFolder: { ServerRelativeUrl: `/sites/dispatch/subweb/${definition.url}` }
    })) });
    const definition = SCHEMA.find(value => url.includes(`/${value.url}'`));
    if (!definition) throw new Error(`Unexpected protocol fixture URL: ${url}`);
    const list = definition.key;
    if (request.method === 'POST') {
      const body = object(JSON.parse(request.body || '{}'));
      writes.push({ list, ...body });
      if (!url.includes('/items')) throw new Error(`Unexpected schema mutation in pre-existing fixture: ${url}`);
      if (list === 'Setup' && url.includes('/items(')) {
        const row = setup.find(value => value.RecordKey === 'coordinator');
        if (!row || request.headers?.['IF-MATCH'] !== row['@odata.etag']) return response({ error: { message: 'ETag conflict' } }, 412);
        Object.assign(row, body, { '@odata.etag': `"${++version}"` });
        return response({}, 204);
      }
      const rows = list === 'Setup' ? setup : business.get(list);
      if (!rows) throw new Error('Missing fixture collection');
      if (rows.some(row => row.RecordKey === body.RecordKey)) return response({ error: { message: 'Duplicate RecordKey' } }, 409);
      if (list !== 'Setup' && options.throttleCreate && !throttled) { throttled = true; return response({ error: { message: 'Throttled' } }, 429, { 'Retry-After': '0' }); }
      const row = { ...body, Id: nextId++, AuthorId: 7, Modified: '2026-12-02T00:00:00Z', '@odata.etag': '"1"' };
      rows.push(row);
      if (list !== 'Setup') creates.push(row);
      if (options.loseAfterCreate && list !== 'Setup') {
        const owner = setup.find(value => value.RecordKey === 'coordinator');
        if (owner) { owner.RunId = 'another-run'; owner.LeaseExpiresAt = new Date(Date.now() + 120000).toISOString(); }
      }
      return response(row, 201);
    }
    if (url.includes('/fields?')) {
      const names = Array.from(url.matchAll(/InternalName eq '([^']+)'/g), match => match[1]);
      return response({ value: names.flatMap(name => {
        if (`${list}.${name}` === options.brokenField) return [];
        if (name === 'Author') return [{ InternalName: 'Author', Indexed: true }];
        const field = definition.fields.find(value => value.name === name);
        return field ? [fieldMetadata(field)] : [];
      }) });
    }
    if (url.includes('/DefaultView/ViewFields')) return response({ Items: ['LinkTitle', ...definition.fields.map(field => field.name)] });
    if (url.includes('EffectiveBasePermissions')) return response({ EffectiveBasePermissions: { Low: '2063' } });
    if (url.includes('LastItemUserModifiedDate')) return response({ LastItemUserModifiedDate: '2026-12-02T00:00:00Z' });
    if (url.includes('/items')) {
      const key = /RecordKey eq '([^']+)'/.exec(url)?.[1];
      const rows = list === 'Setup' ? setup : business.get(list) || [];
      return response({ value: key === undefined ? rows : rows.filter(row => row.RecordKey === key) });
    }
    throw new Error(`Unhandled protocol fixture URL: ${url}`);
  });
  return { transport, business, setup, writes, creates };
}

describe('consent, inspection and ownership', () => {
  it.each([{ absent: 'Setup' }, { absent: 'Depots' }, { noCoordinator: true }] as const)('blocks both inspection and forced setup for damaged storage %j', async options => {
    const installed = installation({ ready: true, ...options });
    const service = createProvisioning(installed.transport, WEB, createRepository(installed.transport, WEB));
    await expect(service.inspect()).resolves.toMatchObject({ state: 'failed', message: expect.stringMatching(/restore/i) });
    await expect(service.start(() => undefined)).rejects.toThrow(/restore/i);
    expect(installed.writes).toHaveLength(0);
  });
  it('checks all Ready fields using bounded parallel collection reads without writes', async () => {
    const installed = installation({ ready: true });
    let active = 0, maximum = 0;
    const transport = new ScriptTransport(async (url, request) => {
      if (!url.includes('/fields?')) return installed.transport.request(url, request);
      active++; maximum = Math.max(maximum, active);
      try {
        await new Promise(resolve => setTimeout(resolve, 1));
        return await installed.transport.request(url, request);
      } finally { active--; }
    });
    await expect(createProvisioning(transport, WEB, createRepository(transport, WEB)).inspect()).resolves.toMatchObject({ state: 'ready' });
    expect(transport.calls.filter(call => call.url.includes('/fields?'))).toHaveLength(SCHEMA.length + 1);
    expect(maximum).toBeGreaterThan(1);
    expect(maximum).toBeLessThanOrEqual(4);
    expect(installed.writes).toHaveLength(0);
  });
  it('creates list shells with JSON-light payloads accepted by SharePoint', async () => {
    const controller = new AbortController();
    let accepted = false;
    const transport = new ScriptTransport((url, request) => {
      if (url.startsWith('/_api/web/currentuser?')) return response({ Id: WEB.userId, IsSiteAdmin: true });
      if (url.startsWith('/_api/web?')) return response({ Id: WEB.id, Url: WEB.url, EffectiveBasePermissions: { Low: '2063' } });
      if (url.startsWith('/_api/web/lists?')) return response({ value: [] });
      if (url === '/_api/web/lists' && request.method === 'POST') {
        expect(request.headers?.['Content-Type']).toBe('application/json;odata=nometadata');
        const body = object(JSON.parse(request.body || '{}'));
        if ('__metadata' in body) return response({ error: { message: "The property '__metadata' does not exist on type 'SP.List'." } }, 400);
        expect(body).toMatchObject({ BaseTemplate: 100, Title: 'DDSetup' });
        expect(body.Description).toContain(OWNERSHIP_MARKER);
        accepted = true;
        controller.abort();
        return response({}, 201);
      }
      throw new Error(`Unexpected protocol fixture URL: ${url}`);
    });
    const provisioning = createProvisioning(transport, WEB, createRepository(transport, WEB));
    await expect(provisioning.start(() => undefined, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(accepted).toBe(true);
    expect(transport.calls.filter(call => call.options.method === 'POST')).toHaveLength(1);
  });
  it('does not write during first-use inspection and blocks insufficient rights', async () => {
    const transport = new ScriptTransport(url => response(url.startsWith('/_api/web?') ? { Id: WEB.id, Url: WEB.url, EffectiveBasePermissions: { Low: '1' } } : { value: [] }));
    const provisioning = createProvisioning(transport, { ...WEB, canManageLists: false, canAddItems: false }, createRepository(transport, WEB));
    await expect(provisioning.inspect()).resolves.toMatchObject({ state: 'blocked' });
    await expect(provisioning.start(() => undefined)).rejects.toThrow('site owner');
    expect(transport.calls.every(call => call.options.method !== 'POST')).toBe(true);
  });
  it('does not confuse Edit permissions with verified site ownership', async () => {
    const transport = new ScriptTransport(url => {
      if (url.startsWith('/_api/web?')) return response({ Id: WEB.id, Url: WEB.url, EffectiveBasePermissions: { Low: '2063' } });
      if (url.startsWith('/_api/web/currentuser?')) return response({ Id: WEB.userId, IsSiteAdmin: false });
      if (url.includes('associatedownergroup')) return response({ Id: 3 });
      return response({ value: [] });
    });
    const service = createProvisioning(transport, WEB, createRepository(transport, WEB));
    await expect(service.inspect()).resolves.toMatchObject({ state: 'blocked' });
    await expect(service.start(() => undefined)).rejects.toThrow('site owner');
    expect(transport.calls.every(call => call.options.method !== 'POST')).toBe(true);
  });
  it('offers a leaf-only review without writes and rejects a restored list or a parent', async () => {
    const missing = installation({ ready: true, absent: 'HelpNotes' });
    const restored = installation({ ready: true });
    let visible = false;
    const transport = new ScriptTransport((url, request) => (visible ? restored : missing).transport.request(url, request));
    const service = createProvisioning(transport, WEB, createRepository(transport, WEB));
    const plan = await service.inspect();
    expect(plan.repair?.list).toBe('HelpNotes');
    visible = true;
    await expect(service.repair?.('HelpNotes', plan.repair!.originalId)).rejects.toThrow('changed');
    await expect(service.repair?.('Depots', WEB.id)).rejects.toThrow('not safe');
    expect(transport.calls.every(call => call.options.method !== 'POST')).toBe(true);
  });
  it('repairs only the reviewed empty private leaf, verifies its GUID and releases its manifest', async () => {
    const installed = installation({ ready: true });
    const manifest = installed.setup.find(row => row.RecordKey === 'manifest-HelpNotes')!;
    const original = String(manifest.OwnedListId);
    const replacement = '22222222-2222-4222-8222-222222222222';
    let created = false, revision = 1;
    const transport = new ScriptTransport(async (url, options) => {
      if (url.startsWith('/_api/web/lists?')) {
        const raw = await installed.transport.request(url, options);
        const rows: JsonObject[] = JSON.parse(await raw.text()).value;
        const visible = rows.filter(row => row.Id !== original || created);
        return response({ value: visible.map(row => row.Id === original
          ? { ...row, Id: replacement, Description: `${OWNERSHIP_MARKER}\nReplacement:${original}` } : row) });
      }
      if (options.method === 'POST') {
        const payload = object(JSON.parse(options.body || '{}'));
        if (url === '/_api/web/lists') {
          expect(payload.Title).toBe('DDHelpNotes');
          expect(payload.Description).toBe(`${OWNERSHIP_MARKER}\nReplacement:${original}`);
          created = true;
          return response({}, 201);
        }
        expect(url).toContain(`DDSetup`);
        expect(url).toContain(`/items(${manifest.Id})`);
        expect(options.headers?.['IF-MATCH']).toBe(manifest['@odata.etag']);
        Object.assign(manifest, payload, { '@odata.etag': `"${++revision}"` });
        return response({}, 204);
      }
      return installed.transport.request(url, options);
    });
    const service = createProvisioning(transport, WEB, createRepository(transport, WEB));
    await service.repair?.('HelpNotes', original);
    expect(manifest).toMatchObject({ OwnedListId: replacement, RunId: null, LeaseExpiresAt: null });
    expect(installed.creates).toHaveLength(0);
    await expect(service.inspect()).resolves.toMatchObject({ state: 'ready' });
  });
  it('never classifies an arbitrary field HTTP400 as absent', async () => {
    const installed = installation();
    const transport = new ScriptTransport((url, options) => url.includes('/fields?') ? response({ error: { message: 'Invalid field query' } }, 400, { SPRequestGuid: 'bad-field-query' }) : installed.transport.request(url, options));
    const provisioning = createProvisioning(transport, WEB, createRepository(transport, WEB));
    await expect(provisioning.inspect()).resolves.toMatchObject({ state: 'failed', message: expect.stringContaining('bad-field-query') });
    expect(installed.writes).toHaveLength(0);
  });
  it('rejects a foreign marker at the deterministic path without adopting the list', async () => {
    const transport = new ScriptTransport(url => response(url.startsWith('/_api/web?') ? { Id: WEB.id, Url: WEB.url, EffectiveBasePermissions: { Low: '2063' } } : { value: [{ Id: WEB.id, Title: 'Foreign list', Description: 'Not Depot Dispatch', BaseTemplate: 100, Hidden: false, RootFolder: { ServerRelativeUrl: '/sites/dispatch/subweb/Lists/DDSetup' } }] }));
    await expect(createProvisioning(transport, WEB, createRepository(transport, WEB)).inspect()).resolves.toMatchObject({ state: 'failed', message: expect.stringContaining('foreign') });
    expect(transport.calls.some(call => call.options.method === 'POST')).toBe(false);
  });
  it('does not reseed a deleted business item once Ready', async () => {
    const installed = installation({ ready: true, missing: ['ShareCloses:zcor-2026-12-01'] });
    const provisioning = createProvisioning(installed.transport, WEB, createRepository(installed.transport, WEB));
    await provisioning.start(() => undefined);
    expect(installed.writes).toHaveLength(0);
    expect(installed.business.get('ShareCloses')).toHaveLength(4);
    expect(installed.transport.calls.some(call => call.url.includes('/items') && !decodeURIComponent(call.url).includes('DDSetup'))).toBe(false);
  });
  it('requires reviewed repair for schema damage after Ready', async () => {
    const installed = installation({ ready: true, brokenField: 'Articles.Deck' });
    const provisioning = createProvisioning(installed.transport, WEB, createRepository(installed.transport, WEB));
    await expect(provisioning.inspect()).resolves.toMatchObject({ state: 'failed', message: expect.stringContaining('reviewed schema repair') });
    await expect(provisioning.start(() => undefined)).rejects.toThrow('reviewed schema repair');
    expect(installed.writes).toHaveLength(0);
  });
});

describe('conditional setup runs against protocol fault fixtures', () => {
  it('defaults to empty storage and adds the fixed edition only after a second explicit choice', async () => {
    const installed = installation();
    installed.business.forEach(rows => { rows.length = 0; });
    const service = createProvisioning(installed.transport, WEB, createRepository(installed.transport, WEB));
    await service.start(() => undefined);
    expect(installed.creates).toHaveLength(0);
    await expect(service.inspect()).resolves.toMatchObject({ state: 'empty', canGenerate: true, completed: 354 });
    await service.start(() => undefined, undefined, true);
    expect(installed.creates).toHaveLength(114);
    await expect(service.inspect()).resolves.toMatchObject({ state: 'ready' });
    await service.start(() => undefined, undefined, true);
    expect(installed.creates).toHaveLength(114);
  });
  it('creates indexed private keys without weakening author-only read security', async () => {
    const installed = installation();
    let created = false;
    const transport = new ScriptTransport((url, request) => {
      if (url.includes('DDHandoverMatches') && url.includes('/fields?') && url.includes("InternalName eq 'RecordKey'") && !created) return response({ value: [] });
      if (url.includes('DDHandoverMatches') && url.includes('/fields/createfieldasxml')) {
        const parameters = object(object(JSON.parse(request.body || '{}')).parameters);
        const schema = String(parameters.SchemaXml);
        if (schema.includes('EnforceUniqueValues="TRUE"')) return response({ error: { message: 'A list for which users can only view their own items cannot have fields that enforce unique values.' } }, 500);
        expect(schema).toContain('Indexed="TRUE"');
        created = true;
        return response({}, 201);
      }
      return installed.transport.request(url, request);
    });
    await createProvisioning(transport, WEB, createRepository(transport, WEB)).start(() => undefined);
    expect(created).toBe(true);
    expect(installed.setup.find(row => row.RecordKey === 'coordinator')?.State).toBe('Ready');
    expect(installed.writes.some(row => row.ReadSecurity === 1)).toBe(false);
  });
  it('resumes missing-only, respects Retry-After and preserves an edited record/version', async () => {
    const installed = installation({ missing: ['ShareCloses:zcor-2026-12-01'], throttleCreate: true });
    const before = installed.business.get('Articles')?.find(row => row.RecordKey === 'early-crew');
    const original = JSON.stringify(before);
    const progress: number[] = [];
    await createProvisioning(installed.transport, WEB, createRepository(installed.transport, WEB)).start(value => { if (value.state === 'ready') progress.push(value.completed); }, undefined, true);
    expect(installed.creates).toHaveLength(1);
    expect(JSON.stringify(before)).toBe(original);
    const coordinator = installed.setup.find(row => row.RecordKey === 'coordinator');
    expect(coordinator?.State).toBe('Ready');
    expect(coordinator?.RunId).toBeNull();
    expect(progress).toEqual([468]);
    expect(installed.writes.filter(row => row.list !== 'Setup')).toHaveLength(2);
  });
  it('reconciles simultaneous initial coordinator creation; the loser never marks the winner Failed', async () => {
    const installed = installation({ bootstrap: true });
    const first = createProvisioning(installed.transport, WEB, createRepository(installed.transport, WEB));
    const second = createProvisioning(installed.transport, WEB, createRepository(installed.transport, WEB));
    const results = await Promise.allSettled([first.start(() => undefined), second.start(() => undefined)]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(installed.setup.filter(row => row.RecordKey === 'coordinator')).toHaveLength(1);
    expect(installed.setup.find(row => row.RecordKey === 'coordinator')?.State).toBe('Ready');
    expect(installed.writes.some(row => row.State === 'Failed')).toBe(false);
  });
  it('stops future writes after lease loss and cannot release the new owner’s lease', async () => {
    const installed = installation({ missing: ['ShareCloses:zcor-2026-11-30', 'ShareCloses:zcor-2026-12-01'], loseAfterCreate: true });
    await expect(createProvisioning(installed.transport, WEB, createRepository(installed.transport, WEB)).start(() => undefined, undefined, true)).rejects.toThrow('another run owns');
    expect(installed.creates).toHaveLength(1);
    expect(installed.setup.find(row => row.RecordKey === 'coordinator')?.RunId).toBe('another-run');
    expect(installed.writes.some(row => row.State === 'Failed')).toBe(false);
  });
  it('refuses an active lease but permits an expired lease using conditional ETags', async () => {
    const installed = installation();
    const coordinator = installed.setup.find(row => row.RecordKey === 'coordinator');
    if (!coordinator) throw new Error('Missing coordinator fixture');
    Object.assign(coordinator, { State: 'Provisioning', RunId: 'old-run', HeartbeatAt: new Date().toISOString(), LeaseExpiresAt: new Date(Date.now() + 120000).toISOString() });
    const provisioning = createProvisioning(installed.transport, WEB, createRepository(installed.transport, WEB));
    await expect(provisioning.inspect()).resolves.toMatchObject({ state: 'running' });
    await expect(provisioning.start(() => undefined)).rejects.toThrow('setup lease');
    expect(installed.writes).toHaveLength(0);
    coordinator.LeaseExpiresAt = '2020-01-01T00:00:00Z';
    coordinator.HeartbeatAt = '2019-12-31T23:59:00Z';
    await provisioning.start(() => undefined);
    const updates = installed.transport.calls.filter(call => call.options.method === 'POST' && decodeURIComponent(call.url).includes('/items('));
    expect(updates.length).toBeGreaterThan(0);
    expect(updates.every(call => Boolean(call.options.headers?.['IF-MATCH']) && call.options.headers?.['IF-MATCH'] !== '*')).toBe(true);
    expect(coordinator.State).toBe('Ready');
  });
  it('keeps heartbeats alive during slow reads without counting them as completed work', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-13T10:00:00Z') });
    let release = (): void => undefined;
    let reached = (): void => undefined;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const paused = new Promise<void>(resolve => { reached = resolve; });
    try {
      const installed = installation();
      let held = false;
      const transport = new ScriptTransport(async (url, options) => {
        if (!held && url.includes('DDSettings') && url.includes('/items')) {
          held = true; reached(); await gate;
        }
        return installed.transport.request(url, options);
      });
      const provisioning = createProvisioning(transport, WEB, createRepository(transport, WEB));
      const running = provisioning.start(() => undefined, undefined, true);
      await paused;
      await expect(provisioning.start(() => undefined)).rejects.toThrow('already provisioning');
      await jest.advanceTimersByTimeAsync(65000);
      const owner = installed.setup.find(row => row.RecordKey === 'coordinator');
      expect(owner?.HeartbeatAt).toBe('2026-12-13T10:01:00.000Z');
      expect(owner?.LeaseExpiresAt).toBe('2026-12-13T10:03:00.000Z');
      release();
      await running;
      expect(owner?.State).toBe('Ready');
      expect(owner?.CompletedCount).toBe(468);
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      release();
      jest.useRealTimers();
    }
  });
});
