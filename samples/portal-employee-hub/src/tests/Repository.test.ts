import { TestHeaders } from './headers';
import { Repository, SharePointError } from '../data/repository';
import { type Host, type TransportResponse, ownership, schema, listTitle } from '../data/model';
import { inspect, provision } from '../data/provision';

Object.assign(globalThis, { Headers: TestHeaders });
const response = (value: unknown, status = 200, headers: Record<string, string> = {}): TransportResponse => ({
  status, ok: status < 300, headers: new Headers(headers), text: async () => status === 204 ? '' : JSON.stringify(value)
});
const row = { Id: 1, Title: 'Live record', SeedKey: 'key', '@odata.etag': '"2"' };
function fixture(replies: TransportResponse[]): { repo: Repository; request: jest.Mock } {
  const request = jest.fn(async (_url: string, _init?: RequestInit) => { const result = replies.shift(); if (!result) throw new Error('Unexpected request'); return result; });
  const host: Host = { site: { id: 'site', title: 'Site', url: 'https://tenant.invalid/sites/demo', timeZone: 'Etc/UTC' }, user: { id: 1, name: 'Demo', email: 'demo@example.invalid' }, document, photo: async () => undefined, transport: { request } };
  return { repo: new Repository(host), request };
}
describe('SharePoint boundary', () => {
  it('creates annotation-free JSON-light lists and requests real opaque response ETags', async () => {
    const info = { Id: 'list', Title: 'EH_News', Description: ownership, BaseTemplate: 100 };
    const { repo, request } = fixture([response({ value: [] }), response({}), response({ value: [info] })]);
    await repo.ensureList({ name: 'News', fields: [] });
    const write = request.mock.calls[1][1];
    expect(new Headers(write.headers).get('Content-Type')).toBe('application/json;odata=nometadata');
    expect(JSON.parse(String(write.body))).not.toHaveProperty('__metadata');
    request.mockImplementationOnce(async (_url: string, init?: RequestInit) => {
      const metadata = new Headers(init?.headers).get('Accept') === 'application/json;odata=minimalmetadata';
      return response({ value: [{ Id: 1, Title: 'Live record', SeedKey: 'key', ...(metadata ? { 'odata.etag': 'W/"opaque-4"' } : {}) }] });
    });
    expect((await repo.items('News'))[0].etag).toBe('W/"opaque-4"');
  });
  it('does not turn a denied create into success by finding an existing readable record', async () => {
    const { repo, request } = fixture([response({ error: { message: 'Access denied' } }, 403), response({ value: [row] })]);
    await expect(repo.create('News', { Title: row.Title }, row.SeedKey)).rejects.toMatchObject({ status: 403 });
    expect(request).toHaveBeenCalledTimes(1);
  });
  it('round-trips date-only request fields in the site zone, not the browser zone', async () => {
    const { repo, request } = fixture([response({}, 204), response({ value: [{ ...row, Starts: '2027-03-15T19:00:00Z', Ends: '2027-03-16T19:00:00Z' }] })]);
    repo.host.site.timeZone = 'America/Los_Angeles';
    const saved = await repo.update('Requests', { ...row, etag: '"2"' }, { Starts: '2027-03-15T00:00:00Z', Ends: '2027-03-16T00:00:00Z' });
    expect(JSON.parse(String(request.mock.calls[0][1].body)).Starts).toBe('2027-03-15T19:00:00.000Z');
    expect(saved.Starts).toBe('2027-03-15T00:00:00Z');
    expect(saved.Ends).toBe('2027-03-16T00:00:00Z');
  });
  it('adjusts lease time to the SharePoint response clock', async () => {
    const server = new Date(Date.now() - 600000);
    const { repo } = fixture([response({ Low: '2' }, 200, { Date: server.toUTCString() })]);
    await repo.access();
    expect(Math.abs(repo.now() - Date.parse(server.toUTCString()))).toBeLessThan(1000);
  });
  it('aborts a stalled transport with an explicit bounded failure', async () => {
    jest.useFakeTimers();
    try {
      const { repo, request } = fixture([]);
      let signal: AbortSignal | undefined;
      request.mockImplementationOnce(async (_url: string, init?: RequestInit) => {
        signal = init?.signal || undefined;
        return { ...response({}), text: async () => new Promise<string>(() => undefined) };
      });
      const failed = expect(repo.access()).rejects.toThrow('within 60 seconds');
      await jest.advanceTimersByTimeAsync(60000);
      await failed;
      expect(signal?.aborted).toBe(true);
      expect(jest.getTimerCount()).toBe(0);
    } finally { jest.useRealTimers(); }
  });
  it('uses no-store and follows pages without leaving the destination web', async () => {
    const { repo, request } = fixture([response({ value: [row], '@odata.nextLink': "https://tenant.invalid/sites/demo/_api/web/lists/getbytitle('EH_News')/items?$skiptoken=next" }), response({ value: [{ ...row, Id: 2, SeedKey: 'next' }] })]);
    expect(await repo.items('News')).toHaveLength(2);
    expect(request.mock.calls[0][1].cache).toBe('no-store');
    const other = fixture([response({ value: [], '@odata.nextLink': 'https://other.invalid/_api/web/lists' })]);
    await expect(other.repo.items('News')).rejects.toThrow('current web');
    expect(other.request).toHaveBeenCalledTimes(1);
  });

  function readyFixture(damage?: 'index' | 'precision' | 'lookup' | 'view' | 'permissions'): { repo: Repository; request: jest.Mock; peak: () => number } {
    const { repo, request } = fixture([]);
    let active = 0, maximum = 0;
    request.mockImplementation(async (url: string) => {
      const parsed = new URL(url), path = decodeURIComponent(parsed.pathname), filter = parsed.searchParams.get('$filter') || '';
      if (path.endsWith('/effectivebasepermissions')) return response({ Low: String(33554432 + 2048 + 2) });
      if (path.endsWith('/web/lists')) {
        return response({ value: schema.filter(d => filter.includes(`Title eq '${listTitle(d.name)}'`)).map(({ name }) => ({ Id: `list-${name}`, Title: `EH_${name}`, Description: ownership, BaseTemplate: 100, HasUniqueRoleAssignments: !(damage === 'permissions' && name === 'Decisions') })) });
      }
      const def = schema.find(definition => path.includes(`getbytitle('${listTitle(definition.name)}')`));
      if (!def) throw new Error(`Unexpected schema request ${url}`);
      if (path.endsWith('/items')) return response({ value: [{ ...row, SeedKey: 'installation', Status: 'Ready', SchemaVersion: 1, SeedVersion: 1, RunId: '', LeaseExpires: null }] });
      if (path.endsWith('/fields')) {
        active++; maximum = Math.max(maximum, active); await Promise.resolve(); active--;
        return response({ value: def.fields.map(field => ({
          InternalName: field.name, TypeAsString: field.type, Required: !!field.required,
          Indexed: damage === 'index' && def.name === 'News' && field.name === 'SeedKey' ? false : !!field.index,
          EnforceUniqueValues: !!field.unique,
          SchemaXml: `<Field Decimals="${damage === 'precision' && def.name === 'Market' && field.name === 'Close' ? 0 : field.precision}"${field.lookup ? ` List="{list-${damage === 'lookup' ? 'Other' : field.lookup}}"` : ''}>${field.choices ? `<CHOICES>${field.choices.map(choice => `<CHOICE>${choice.replace(/&/g, '&amp;')}</CHOICE>`).join('')}</CHOICES>` : ''}</Field>`
        })) });
      }
      if (path.endsWith('/DefaultView/ViewFields')) return response({ Items: def.fields.filter(field => damage !== 'view' || def.name !== 'Offices' || field.name !== 'Country').map(field => field.name) });
      if (path.endsWith('/roleassignments')) return response({ value: [] });
      throw new Error(`Unexpected schema request ${url}`);
    });
    return { repo, request, peak: () => maximum };
  }
  describe('complete read-only readiness', () => {
    it('verifies all lists using thirteen filtered field collections and bounded parallelism', async () => {
      const { repo, request, peak } = readyFixture();
      expect((await inspect(repo)).ready).toBe(true);
      const fields = request.mock.calls.filter(([url]) => new URL(url).pathname.endsWith('/fields'));
      expect(fields).toHaveLength(14);
      expect(fields.slice(1).every(([url]) => new URL(url).searchParams.get('$filter')?.includes("InternalName eq 'SeedKey'"))).toBe(true);
      expect(peak()).toBeLessThanOrEqual(4);
      expect(peak()).toBeGreaterThan(1);
      expect(request.mock.calls.every(([, init]) => !init.method)).toBe(true);
    });
    it.each([
      ['index', 'index or unique constraint'],
      ['precision', 'precision'],
      ['lookup', 'different list'],
      ['view', 'default view'],
      ['permissions', 'protected permissions']
    ] as const)('rejects damaged %s without repairing or reseeding', async (damage, message) => {
      const { repo, request } = readyFixture(damage);
      await expect(inspect(repo)).rejects.toThrow(message);
      expect(request.mock.calls.every(([, init]) => !init.method)).toBe(true);
    });
  });
  it('surfaces permission/correlation details and protects specific ETags', async () => {
    const { repo, request } = fixture([response({ error: { message: 'Conflict' } }, 412, { SPRequestGuid: 'correlation-example' })]);
    await expect(repo.update('Requests', { Id: 1, Title: 'Request', SeedKey: 'key', etag: '"2"' }, { Status: 'Resolved' })).rejects.toThrow('correlation-example');
    expect(new Headers(request.mock.calls[0][1].headers).get('IF-MATCH')).toBe('"2"');
  });
  it('honors throttling and reconciles an uncertain create by its unique key', async () => {
    const throttled = fixture([response({}, 429, { 'Retry-After': '0' }), response({ value: [row] })]);
    expect(await throttled.repo.items('News')).toHaveLength(1);
    const uncertain = fixture([response({ error: { message: 'Timeout' } }, 504), response({ value: [row] })]);
    expect((await uncertain.repo.create('News', { Title: 'Live record' }, 'key')).Id).toBe(1);
    expect(uncertain.request).toHaveBeenCalledTimes(2);
  });
  it('does not interpret arbitrary HTTP 400 as a missing field', async () => {
    const { repo, request } = fixture([response({ error: { message: 'Invalid query' } }, 400)]);
    await expect(repo.ensureField('News', { name: 'SeedKey', type: 'Text' }, {})).rejects.toBeInstanceOf(SharePointError);
    expect(request).toHaveBeenCalledTimes(1);
  });
  it('stops on an existing incompatible field before any mutation', async () => {
    const { repo, request } = fixture([response({ value: [{ InternalName: 'Close', TypeAsString: 'Text' }] })]);
    await expect(repo.ensureField('Market', { name: 'Close', type: 'Currency' }, {})).rejects.toThrow('incompatible type');
    expect(request).toHaveBeenCalledTimes(1);
  });
  it('creates a missing typed field with default-view option 24 and verifies it', async () => {
    const { repo, request } = fixture([response({ value: [] }), response({}), response({ value: [{ InternalName: 'Close', TypeAsString: 'Currency' }] }), response({ Items: ['Close'] })]);
    await repo.ensureField('Market', { name: 'Close', type: 'Currency' }, {});
    const sent = JSON.parse(String(request.mock.calls[1][1].body));
    expect(sent.parameters.Options).toBe(24);
    expect(sent.parameters.SchemaXml).toContain('LCID="1033"');
    expect(sent.parameters.SchemaXml).toContain('Decimals="2"');
  });
  it('detects an item edit during reads but ignores unrelated metadata noise', async () => {
    const info = (stamp: string): TransportResponse => response({ value: [{ Id: 'list', Title: 'EH_Market', Description: ownership, BaseTemplate: 100, LastItemUserModifiedDate: stamp, LastItemModifiedDate: Math.random().toString() }] });
    const { repo, request } = fixture([info('a'), response({ value: [{ ...row, Close: 100, Observed: '2027-03-09T10:00:00Z', CurrencyCode: 'USD' }] }), info('b'), info('b'), response({ value: [{ ...row, Close: 125, Observed: '2027-03-09T10:00:00Z', CurrencyCode: 'USD' }] }), info('b')]);
    const read = await repo.read(['Market']);
    expect(read.data.Market[0].Close).toBe(125); expect(request).toHaveBeenCalledTimes(6);
  });
  it('never mutates during readiness inspection and refuses ownerless provisioning', async () => {
    const { repo, request } = fixture([response({ Low: '2' }), response({ value: [] }), response({ Low: '2' })]);
    expect((await inspect(repo)).ready).toBe(false);
    await expect(provision(repo, () => undefined)).rejects.toThrow('site owner');
    expect(request.mock.calls.every(call => !call[1].method)).toBe(true);
  });
  it('coalesces checks, isolates instances and rejects late generations after invalidation', async () => {
    const meta = response({ value: [{ Id: 'm', Title: 'EH_Market', Description: ownership, BaseTemplate: 100, ItemCount: 0, LastItemUserModifiedDate: 'a' }] });
    const { repo, request } = fixture([meta, response({ value: [] }), meta, meta]);
    const [first, second] = await Promise.all([repo.read(['Market']), repo.read(['Market'])]);
    expect(first.data.Market).toBe(second.data.Market);
    expect(Object.isFrozen(first.data.Market)).toBe(true);
    expect(request).toHaveBeenCalledTimes(3);
    expect(new Repository(repo.host).cached(['Market'])).toBeUndefined();
    const stale = repo.read(['Market'], undefined, true);
    repo.invalidate('Market');
    await expect(stale).rejects.toMatchObject({ name: 'AbortError' });
    expect(repo.cached(['Market'])).toBeUndefined();
  });
  it('drops a previous snapshot instead of adopting a replacement list with the same title', async () => {
    const meta = (Id: string): TransportResponse => response({ value: [{ Id, Title: 'EH_News', Description: ownership, BaseTemplate: 100, ItemCount: 0, LastItemUserModifiedDate: 'a' }] });
    const { repo } = fixture([meta('original'), response({ value: [] }), meta('original'), meta('replacement')]);
    await repo.read(['News']);
    await expect(repo.read(['News'], undefined, true)).rejects.toThrow('different identity');
    expect(repo.cached(['News'])).toBeUndefined();
  });
});
