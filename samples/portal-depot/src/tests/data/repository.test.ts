import { RequestOptions, sourceVersion } from '../../core/contracts';
import { Api, assertBatchParts, object, SharePointError } from '../../data/api';
import { createRepository } from '../../data/repository';
import { OWNERSHIP_MARKER } from '../../data/schema';
import { closeRow, response, ScriptTransport, WEB, withWriteManifests } from './support';

describe('checked current-web SharePoint reads', () => {
  it('requests response metadata for authoritative item ETags', async () => {
    const transport = new ScriptTransport((_url, request) => {
      const row = closeRow();
      delete row['@odata.etag'];
      if (request.headers?.Accept === 'application/json;odata=minimalmetadata') row['odata.etag'] = '"server-etag-7"';
      return response({ value: [row] });
    });
    const result = await createRepository(transport, WEB).read('ShareCloses');
    expect(result.items[0].etag).toBe('"server-etag-7"');
  });
  it('follows pages, emits no-cache headers and rejects foreign-web next links', async () => {
    const transport = new ScriptTransport(url => response(url.includes('page=2') ? { value: [closeRow(2)] } : { value: [closeRow()], '@odata.nextLink': `${WEB.url}/_api/web/lists?page=2` }));
    const result = await createRepository(transport, WEB).read('ShareCloses');
    expect(result.items.map(item => item.id)).toEqual([1, 2]);
    expect(transport.calls.every(call => call.options.headers?.['Cache-Control'] === 'no-cache, no-store')).toBe(true);
    const foreign = new ScriptTransport(() => response({ value: [], '@odata.nextLink': 'https://example.invalid/sites/another/_api/web/lists' }));
    await expect(createRepository(foreign, WEB).read('ShareCloses')).rejects.toThrow('outside the current web');
  });
  it.each([400, 403, 404, 412, 500])('surfaces HTTP %s and correlation rather than returning an empty list', async status => {
    const transport = new ScriptTransport(() => response({ error: { message: 'A real service failure' } }, status, { SPRequestGuid: 'correlation-test' }));
    await expect(createRepository(transport, WEB).read('ShareCloses')).rejects.toThrow(`HTTP ${status}`);
    await expect(createRepository(transport, WEB).read('ShareCloses')).rejects.toThrow('correlation-test');
  });
  it('honors retryable responses with a bounded Retry-After retry', async () => {
    let attempts = 0;
    const transport = new ScriptTransport(() => ++attempts < 3 ? response({ error: { message: 'Throttled' } }, 429, { 'Retry-After': '0' }) : response({ value: [] }));
    await expect(new Api(transport, WEB).collection('/_api/web/lists')).resolves.toEqual([]);
    expect(attempts).toBe(3);
  });
  it('checks individual batch operation failures', () => {
    expect(() => assertBatchParts('--batch\r\nHTTP/1.1 201 Created\r\n\r\n{}\r\nHTTP/1.1 403 Forbidden\r\n')).toThrow('403');
    expect(() => assertBatchParts('HTTP/1.1 200 OK\r\nHTTP/1.1 204 No Content')).not.toThrow();
    expect(() => assertBatchParts('{}')).toThrow('did not contain');
  });
  it('uses LastItemUserModifiedDate and retries a changed generation without mixing results', async () => {
    let stamps = 0, reads = 0;
    const transport = new ScriptTransport(url => {
      if (url.includes('LastItemUserModifiedDate')) return response({ LastItemUserModifiedDate: ++stamps === 1 ? 'before' : 'after', LastItemModifiedDate: String(stamps) });
      return response({ value: [closeRow(1, ++reads === 1 ? 10 : 20)] });
    });
    const result = await createRepository(transport, WEB).readMany(['ShareCloses']);
    expect(result.ShareCloses?.items[0].values.ClosePrice).toBe(20);
    expect(reads).toBe(2);
    expect(transport.calls.filter(call => call.url.includes('LastItemUserModifiedDate'))).toHaveLength(4);
  });
  it('bounds unstable generations and aborts cancelled reads', async () => {
    let stamps = 0;
    const transport = new ScriptTransport(url => response(url.includes('LastItemUserModifiedDate') ? { LastItemUserModifiedDate: String(++stamps) } : { value: [closeRow()] }));
    await expect(createRepository(transport, WEB).readMany(['ShareCloses'])).rejects.toThrow('three consecutive');
    expect(stamps).toBe(6);
    const controller = new AbortController();
    const cancelled = new ScriptTransport(() => { controller.abort(); return response({ value: [closeRow()] }); });
    await expect(createRepository(cancelled, WEB).read('ShareCloses', controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  });
  it('always filters own lists and rejects an incorrectly returned foreign author', async () => {
    const transport = new ScriptTransport(() => response({ value: [{ Id: 1, RecordKey: 'note', Title: 'A note', AuthorId: 9, Modified: '2026-12-01T00:00:00Z', '@odata.etag': '"1"', ServiceDeskId: 1, Body: 'Prepared only' }] }));
    await expect(createRepository(transport, WEB).read('HelpNotes')).rejects.toThrow('another author');
    expect(decodeURIComponent(transport.calls[0].url)).toContain('$filter=AuthorId eq 7');
  });
});

describe('confirmed SharePoint mutations', () => {
  const depot = { Id: 4, RecordKey: 'north', Title: 'North Depot', AuthorId: 7, Modified: '2026-12-01T00:00:00Z', '@odata.etag': '"1"', Code: 'ND', Desk: 'Parts window', TimeZoneId: 'Europe/London', DrawingKind: 'NorthYard', IsDefault: true };
  function equipmentService(uncertain = false): { transport: ScriptTransport; bodies: unknown[] } {
    let saved: unknown;
    const bodies: unknown[] = [];
    const transport = new ScriptTransport((url, options) => {
      if (options.method === 'POST') {
        const body = object(JSON.parse(options.body || '{}'));
        bodies.push(body);
        saved = { ...body, Id: 9, AuthorId: 7, Modified: '2026-12-02T00:00:00Z', '@odata.etag': '"1"' };
        if (uncertain) throw new Error('Connection interrupted after send');
        return response(saved, 201);
      }
      if (url.includes('EffectiveBasePermissions')) return response({ Description: OWNERSHIP_MARKER, EffectiveBasePermissions: { High: '0', Low: '15' } });
      if (url.includes('LastItemUserModifiedDate')) return response({ LastItemUserModifiedDate: 'stable' });
      if (url.includes('DDDepots')) return response({ value: [depot] });
      return response({ value: saved ? [saved] : [] });
    });
    return { transport: withWriteManifests(transport), bodies };
  }
  it('serializes lookup names with Id only at the REST boundary and confirms the real record', async () => {
    const { transport, bodies } = equipmentService();
    const saved = await createRepository(transport, WEB).save('EquipmentIssues', 'issue-key', 'Case inspection', { Depot: 4, AssetLabel: 'LC-184', Detail: 'Latch needs attention' });
    expect(object(bodies[0]).DepotId).toBe(4);
    expect(object(bodies[0]).Depot).toBeUndefined();
    expect(saved.values.Depot).toBe(4);
    expect(saved.id).toBe(9);
  });
  it('serializes simultaneous author-private creates instead of duplicating a stable key', async () => {
    const { transport, bodies } = equipmentService();
    const first = createRepository(transport, WEB), second = createRepository(transport, WEB);
    const values = { Depot: 4, AssetLabel: 'LC-184', Detail: 'Latch needs attention' };
    const result = await Promise.all([
      first.save('EquipmentIssues', 'same-key', 'Case inspection', values),
      second.save('EquipmentIssues', 'same-key', 'Case inspection', values)
    ]);
    expect(result[0].id).toBe(result[1].id);
    expect(bodies).toHaveLength(1);
  });
  it('reconciles an uncertain create by unique stable key instead of blindly posting again', async () => {
    const { transport, bodies } = equipmentService(true);
    const saved = await createRepository(transport, WEB).save('EquipmentIssues', 'issue-key', 'Case inspection', { Depot: 4, AssetLabel: 'LC-184', Detail: 'Latch needs attention' });
    expect(saved.id).toBe(9);
    expect(bodies).toHaveLength(1);
  });
  it('accepts the exact source version used by bench-slip preparation and verifies its read-back', async () => {
    const contact = { Id: 2, RecordKey: 'imani', Title: 'Imani Cole', AuthorId: 7, Modified: '2026-12-01T00:00:00Z', '@odata.etag': '"2"', DepotId: 4, Role: 'Duty coordinator', Team: 'Operations', DeskHours: '06:00-14:00', Skills: 'Handover', Biography: 'Fictional duty contact.', Bring: 'Case reference', RelatedEventId: null };
    const order = { Id: 3, RecordKey: 'north-order', Title: 'Loan kit returns', AuthorId: 7, Modified: '2026-12-02T06:00:00Z', '@odata.etag': '"9"', DepotId: 4, Edition: '04', PreviousPoint: 'Bay 2', ReturnPoint: 'Service Stores', EffectiveDate: '2026-12-02T12:00:00Z', OwnerContactId: 2, CounterInstructions: 'Bring the fixed case label.' };
    let saved: unknown;
    const transport = new ScriptTransport((url, options) => {
      if (options.method === 'POST') {
        saved = { ...object(JSON.parse(options.body || '{}')), Id: 10, AuthorId: 7, Modified: '2026-12-02T07:00:00Z', '@odata.etag': '"1"' };
        return response(saved, 201);
      }
      if (url.includes('EffectiveBasePermissions')) return response({ Description: OWNERSHIP_MARKER, EffectiveBasePermissions: { Low: '15' } });
      if (url.includes('LastItemUserModifiedDate')) return response({ LastItemUserModifiedDate: 'stable' });
      if (url.includes('DDPreparedSlips')) return response({ value: saved ? [saved] : [] });
      if (url.includes('DDReturnOrders')) return response({ value: [order] });
      if (url.includes('DDContacts')) return response({ value: [contact] });
      if (url.includes('DDDepots')) return response({ value: [depot] });
      throw new Error(`Unexpected protocol request: ${url}`);
    });
    const repository = createRepository(withWriteManifests(transport), WEB);
    const currentOrder = (await repository.read('ReturnOrders')).items[0];
    const version = sourceVersion(currentOrder);
    const slip = await repository.save('PreparedSlips', 'prepared-key', 'North Depot bench slip', {
      ReturnOrder: 3, Depot: 4, SourceVersion: version, PreparedEdition: '04',
      PreparedEffectiveDate: '2026-12-02', PreparedPreviousPoint: 'Bay 2',
      PreparedReturnPoint: 'Service Stores', PreparedOwnerName: 'Imani Cole'
    });
    expect(slip.values.SourceVersion).toBe(version);
    expect(slip.values.PreparedReturnPoint).toBe('Service Stores');
  });
  it('retries a throttled create only after checking that its stable key is still absent', async () => {
    const installed = equipmentService();
    let attempts = 0;
    const transport = new ScriptTransport((url, options) => options.method === 'POST' && url.includes('DDEquipmentIssues') && ++attempts === 1
      ? response({ error: { message: 'Throttled' } }, 429, { 'Retry-After': '0' })
      : installed.transport.request(url, options));
    const saved = await createRepository(transport, WEB).save('EquipmentIssues', 'issue-key', 'Case inspection', { Depot: 4, AssetLabel: 'LC-184', Detail: 'Latch needs attention' });
    expect(saved.id).toBe(9);
    expect(attempts).toBe(2);
    expect(installed.bodies).toHaveLength(1);
  });
  it('reconciles an uncertain conditional deletion without deleting twice', async () => {
    let deleted = false;
    const row = { Id: 9, RecordKey: 'issue-key', Title: 'Case inspection', AuthorId: 7, Modified: '2026-12-01T00:00:00Z', '@odata.etag': '"4"', DepotId: 4, AssetLabel: 'LC-184', Detail: 'Latch needs attention' };
    const transport = new ScriptTransport((url, options) => {
      if (options.headers?.['X-HTTP-Method'] === 'DELETE') { deleted = true; throw new Error('Connection interrupted after deletion'); }
      if (url.includes('EffectiveBasePermissions')) return response({ Description: OWNERSHIP_MARKER, EffectiveBasePermissions: { Low: '15' } });
      return response({ value: deleted ? [] : [row] });
    });
    const repository = createRepository(withWriteManifests(transport), WEB);
    const item = (await repository.read('EquipmentIssues')).items[0];
    await expect(repository.remove('EquipmentIssues', item)).resolves.toBeUndefined();
    const deletions = transport.calls.filter(call => call.options.headers?.['X-HTTP-Method'] === 'DELETE');
    expect(deletions).toHaveLength(1);
    expect(deletions[0].options.headers?.['IF-MATCH']).toBe('"4"');
  });
  it('rejects permission failure and ETag conflicts without false success', async () => {
    const { transport } = equipmentService();
    const repository = createRepository(transport, WEB);
    const saved = await repository.save('EquipmentIssues', 'issue-key', 'Case inspection', { Depot: 4, AssetLabel: 'LC-184', Detail: 'Latch needs attention' });
    await expect(repository.save('EquipmentIssues', saved.key, saved.title, saved.values, { ...saved, etag: '"old"' })).rejects.toBeInstanceOf(SharePointError);
    const denied = new ScriptTransport(() => response({ Description: OWNERSHIP_MARKER, EffectiveBasePermissions: { Low: '1' } }));
    await expect(createRepository(denied, WEB).remove('EquipmentIssues', saved)).rejects.toThrow('Delete Items');
    expect(denied.calls.some(call => call.options.method === 'POST')).toBe(false);
  });
  it('rejects invalid input before sending a mutation', async () => {
    const transport = new ScriptTransport((_url: string, _options: RequestOptions) => response({}));
    await expect(createRepository(transport, WEB).save('EquipmentIssues', 'key', 'Inspection', { Depot: 4, AssetLabel: ' '.repeat(3), Detail: 'Test' })).rejects.toThrow('nonempty');
    expect(transport.calls).toHaveLength(0);
  });
});
