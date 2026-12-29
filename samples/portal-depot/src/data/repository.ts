import { FieldValue, Item, ItemValues, ListKey, ReadResult, Repository, SharePointTransport, sourceVersion, WebIdentity } from '../core/contracts';
import { abort, Api, delay, endpoint, JsonObject, number, object, query, quote, SharePointError, string, unwrap } from './api';
import { OWNERSHIP_MARKER, schemaFor } from './schema';
import { coerce, localTimeToUtc, validateRelationships, validateValues } from './validation';
import { withItemWriteLease } from './itemLease';

export function createRepository(transport: SharePointTransport, web: WebIdentity): Repository {
  const api = new Api(transport, web);
  const ids = new Map<ListKey, string>();
  const versions = async (lists: readonly ListKey[], signal?: AbortSignal): Promise<ReadonlyMap<ListKey, string>> => {
    const filter = lists.map(list => {
      const guid = ids.get(list);
      if (!guid) throw new SharePointError(409, `${list}: check the installation before continuing.`);
      return `Id eq guid'${guid}'`;
    }).join(' or ');
    const rows = await api.collection(`/_api/web/lists?$select=Id,Description,LastItemUserModifiedDate,ItemCount,ReadSecurity,WriteSecurity,RootFolder/ServerRelativeUrl&$expand=RootFolder&$filter=${query(filter)}`, signal);
    const result = new Map<ListKey, string>();
    for (const list of lists) {
      const definition = schemaFor(list);
      const row = rows.find(item => String(item.Id).toLowerCase() === ids.get(list));
      const expected = `${decodeURIComponent(new URL(web.url).pathname).replace(/\/$/, '')}/${definition.url}`;
      if (!row) throw new SharePointError(404, `${definition.title} is missing or inaccessible on ${web.title}. Check permissions or restore the original list.`);
      if (String(row.Description).split('\n').indexOf(OWNERSHIP_MARKER) < 0 ||
          String(object(row.RootFolder).ServerRelativeUrl).toLowerCase() !== expected.toLowerCase() ||
          row.ReadSecurity !== (definition.ownItems ? 2 : 1) || row.WriteSecurity !== (definition.ownItems ? 2 : 1)) {
        throw new SharePointError(409, `${definition.title}: list identity or permissions changed. Ask a site owner to review the installation.`);
      }
      result.set(list, `${ids.get(list)}|${string(row.LastItemUserModifiedDate, list)}|${number(row.ItemCount, list)}`);
    }
    return result;
  };
  const path = (list: ListKey, suffix: string): string => endpoint(web, schemaFor(list).url, suffix);
  const map = (list: ListKey, row: JsonObject): Item => {
    const values: Record<string, FieldValue> = {};
    for (const field of schemaFor(list).fields) if (field.name !== 'RecordKey') values[field.name] = coerce(field, row[field.type === 'Lookup' || field.type === 'User' ? `${field.name}Id` : field.name], web.timeZone);
    const etag = row['@odata.etag'] ?? row['odata.etag'] ?? (row.__metadata === undefined ? undefined : object(row.__metadata).etag);
    const item: Item = { id: number(row.Id ?? row.ID, `${list} item ID`), key: string(row.RecordKey, `${list}.RecordKey`), title: string(row.Title, `${list}.Title`), values: validateValues(list, values, web.timeZone), authorId: number(row.AuthorId, `${list}.AuthorId`), modified: string(row.Modified, `${list}.Modified`), etag: string(etag, `${list} ETag`) };
    if (!Number.isSafeInteger(item.id) || item.id < 1 || !Number.isSafeInteger(item.authorId) || item.authorId < 1 || !item.key.trim() || !item.title.trim()) throw new Error(`${list}: invalid item identity.`);
    if (schemaFor(list).ownItems && item.authorId !== web.userId) throw new Error(`${list}: SharePoint returned a record belonging to another author.`);
    return item;
  };
  const read = async (list: ListKey, signal?: AbortSignal): Promise<ReadResult> => {
    abort(signal);
    const definition = schemaFor(list);
    const select = ['Id', 'Title', 'AuthorId', 'Modified', ...definition.fields.map(field => `${field.name}${field.type === 'Lookup' || field.type === 'User' ? 'Id' : ''}`)].join(',');
    const response = await api.collection(path(list, `/items?$select=${select}&$orderby=Id&$top=500${definition.ownItems ? `&$filter=AuthorId eq ${web.userId}` : ''}`), signal);
    const items = response.map(row => map(list, row));
    const keys = new Set<string>();
    for (const item of items) {
      if (keys.has(item.key)) throw new Error(`${list}: duplicate stable key ${item.key}. Open ${web.url}/${definition.url}.`);
      keys.add(item.key);
    }
    return { items, readAt: new Date().toISOString() };
  };
  const stamp = async (list: ListKey, signal?: AbortSignal): Promise<string> => {
    const result = unwrap(await api.request(path(list, '?$select=LastItemUserModifiedDate'), { signal }));
    return string(result.LastItemUserModifiedDate, `${list}.LastItemUserModifiedDate`);
  };
  const readMany = async (lists: readonly ListKey[], signal?: AbortSignal): Promise<Readonly<Partial<Record<ListKey, ReadResult>>>> => {
    const distinct = Array.from(new Set(lists));
    for (let attempt = 0; attempt < 3; attempt++) {
      abort(signal);
      const before = await Promise.all(distinct.map(list => stamp(list, signal)));
      const result: Partial<Record<ListKey, ReadResult>> = {};
      // Bounded dependency reads; do not make a whole-site fan-out.
      for (let index = 0; index < distinct.length; index += 4) await Promise.all(distinct.slice(index, index + 4).map(async list => { result[list] = await read(list, signal); }));
      const after = await Promise.all(distinct.map(list => stamp(list, signal)));
      abort(signal);
      if (before.every((value, index) => value === after[index])) { validateRelationships(result); return result; }
    }
    throw new Error('SharePoint items changed during three consecutive read generations. Refresh when source edits have finished; no mixed generation was displayed.');
  };
  const byKey = async (list: ListKey, key: string): Promise<Item | undefined> => {
    const result = await api.collection(path(list, `/items?$filter=RecordKey eq ${query(quote(key))}${schemaFor(list).ownItems ? ` and AuthorId eq ${web.userId}` : ''}&$top=2`));
    if (result.length > 1) throw new Error(`${list}: duplicate stable key ${key}.`);
    return result.length ? map(list, result[0]) : undefined;
  };
  const permission = async (list: ListKey, bit: number): Promise<void> => {
    const metadata = unwrap(await api.request(path(list, '?$select=Id,Description,EffectiveBasePermissions,ReadSecurity,WriteSecurity')));
    if (ids.has(list) && (String(metadata.Id).toLowerCase() !== ids.get(list) ||
        (schemaFor(list).ownItems && (metadata.ReadSecurity !== 2 || metadata.WriteSecurity !== 2)))) {
      throw new SharePointError(409, `${list}: identity or private-list permissions changed. Check the installation before saving.`);
    }
    if (typeof metadata.Description !== 'string' || metadata.Description.indexOf(OWNERSHIP_MARKER) < 0) throw new Error(`${list}: ownership marker is missing; refusing writes.`);
    const permissions = object(metadata.EffectiveBasePermissions);
    const low = Number(permissions.Low);
    if (!Number.isSafeInteger(low) || (low & bit) !== bit) throw new Error(`${list}: SharePoint does not grant the required ${bit === 2 ? 'Add' : bit === 4 ? 'Edit' : 'Delete'} Items permission.`);
  };
  const dependencies = (list: ListKey): readonly ListKey[] => {
    switch (list) {
      case 'HandoverMatches': return ['HandoverMatches', 'ReturnExceptions', 'ReceiptCandidates', 'ReturnSnapshots', 'Depots'];
      case 'LeavePlans': return ['LeavePlans', 'EmployeeSamples', 'Settings'];
      case 'PreparedSlips': return ['PreparedSlips', 'ReturnOrders', 'Depots', 'Contacts'];
      case 'UserSelections': return ['UserSelections', 'Tools', 'Articles', 'Events', 'Notices'];
      default: return [list, ...schemaFor(list).fields.flatMap(field => field.lookup ? [field.lookup] : [])];
    }
  };
  const saveUnlocked = async (list: ListKey, key: string, title: string, incoming: ItemValues, existing: Item | undefined, guard: () => Promise<void>): Promise<Item> => {
    const values = incoming;
    const current = await byKey(list, key);
    if (!existing && current) {
      if (current.title !== title.trim() || !Object.entries(values).every(([name, value]) => current.values[name] === value)) throw new SharePointError(409, `${list}: this stable key already exists with different values. Refresh and use its ETag to edit.`);
      const verified = await readMany(dependencies(list));
      const confirmed = verified[list]?.items.find(item => item.key === key);
      if (!confirmed) throw new Error(`${list}: the existing keyed record disappeared during confirmation.`);
      return confirmed;
    }
    if (existing && (!current || current.id !== existing.id || current.etag !== existing.etag)) throw new SharePointError(412, `${list}: this record changed or was removed. Refresh before editing.`);
    const related = await readMany(dependencies(list));
    for (const field of schemaFor(list).fields) if (field.lookup && values[field.name] !== null && !related[field.lookup]?.items.some(item => item.id === values[field.name])) throw new Error(`${list}: ${field.name} does not identify an accessible record in this web.`);
    const proposed: Item = { id: existing?.id || -1, key, title: title.trim(), values, authorId: web.userId, modified: new Date().toISOString(), etag: existing?.etag || '' };
    const candidate: Partial<Record<ListKey, ReadResult>> = { ...related, [list]: { items: [...(related[list]?.items || []).filter(item => item.id !== proposed.id), proposed], readAt: new Date().toISOString() } };
    validateRelationships(candidate);
    if (list === 'UserPreferences' && key !== `u-${web.userId}-preferences`) throw new Error('UserPreferences: use the stable author-scoped preference key.');
    if (list === 'HandoverMatches') {
      const exception = related.ReturnExceptions?.items.find(item => item.id === values.Exception);
      if (!exception || key !== `u-${web.userId}-match-${exception.key}`) throw new Error('HandoverMatches: use the stable author/exception key.');
    }
    if (list === 'UserSelections') {
      const target = [
        { field: 'Tool', list: 'Tools' }, { field: 'Article', list: 'Articles' }, { field: 'Event', list: 'Events' }, { field: 'Notice', list: 'Notices' }
      ].find(entry => values[entry.field] !== null);
      const targetItems = target?.list === 'Tools' ? related.Tools : target?.list === 'Articles' ? related.Articles : target?.list === 'Events' ? related.Events : related.Notices;
      const record = targetItems?.items.find(item => target && item.id === values[target.field]);
      const expected = `u-${web.userId}-${String(values.Kind).toLowerCase()}-${record?.key || ''}${values.Kind === 'NoticeRead' ? `-${String(record?.values.Edition)}` : ''}`;
      if (!record || key !== expected) throw new Error('UserSelections: use the stable author/kind/target key, including the current edition for notice read status.');
    }
    if (list === 'PreparedSlips') {
      const order = related.ReturnOrders?.items.find(item => item.id === values.ReturnOrder);
      const owner = related.Contacts?.items.find(item => item.id === order?.values.OwnerContact);
      if (!order || order.values.Depot !== values.Depot || sourceVersion(order) !== values.SourceVersion || order.values.Edition !== values.PreparedEdition || order.values.EffectiveDate !== values.PreparedEffectiveDate || order.values.PreviousPoint !== values.PreparedPreviousPoint || order.values.ReturnPoint !== values.PreparedReturnPoint || owner?.title !== values.PreparedOwnerName) throw new Error('PreparedSlips: the source order changed or the prepared facts/depot do not match. Prepare again from a fresh order.');
    }
    const body: Record<string, FieldValue> = { RecordKey: key, Title: title.trim() };
    for (const field of schemaFor(list).fields) if (field.name !== 'RecordKey') {
      const value = values[field.name];
      body[field.type === 'Lookup' || field.type === 'User' ? `${field.name}Id` : field.name] = field.type === 'DateTime' && field.dateOnly && typeof value === 'string' ? localTimeToUtc(`${value}T12:00`, web.timeZone) : value;
    }
    for (let attempt = 0; ; attempt++) {
      await guard();
      try {
        await api.post(path(list, existing ? `/items(${existing.id})` : '/items'), body, undefined, existing ? { 'IF-MATCH': existing.etag, 'X-HTTP-Method': 'MERGE' } : undefined);
        break;
      } catch (error) {
        if (error instanceof SharePointError && [400, 403, 404, 412].indexOf(error.status) >= 0) throw error;
        const reconciled = await byKey(list, key);
        if (reconciled && (!existing || reconciled.id === existing.id) && reconciled.title === title.trim() && Object.entries(values).every(([name, value]) => reconciled.values[name] === value)) break;
        if (reconciled && !existing) throw new SharePointError(409, `${list}: another create used this stable key with different values. Refresh before editing.`);
        if (!(error instanceof SharePointError) || [429, 503, 504].indexOf(error.status) < 0 || attempt >= 3) throw error;
        await delay(error.retryAfter ?? 500 * Math.pow(2, attempt));
      }
    }
    const confirmed = await readMany(dependencies(list));
    const saved = confirmed[list]?.items.find(item => item.key === key);
    if (!saved) throw new Error(`${list}: the write response succeeded but the record could not be read back. Refresh before retrying.`);
    if (saved.title !== title.trim() || !Object.entries(values).every(([name, value]) => saved.values[name] === value)) throw new SharePointError(412, `${list}: the record changed before write verification. Refresh to see the authoritative saved values.`);
    if (list === 'PreparedSlips') {
      const currentOrder = confirmed.ReturnOrders?.items.find(item => item.id === saved.values.ReturnOrder);
      if (!currentOrder || sourceVersion(currentOrder) !== saved.values.SourceVersion) throw new Error('The prepared slip was saved, but its source changed during preparation. Prepare a new current artifact.');
    }
    return saved;
  };
  const removeUnlocked = async (list: ListKey, item: Item, guard: () => Promise<void>): Promise<void> => {
      if (schemaFor(list).ownItems && item.authorId !== web.userId) throw new Error('Only the author may remove this record.');
      const current = await byKey(list, item.key);
      if (!current || current.id !== item.id || current.etag !== item.etag) throw new SharePointError(412, 'The record changed or was removed. Refresh before deleting.');
      for (let attempt = 0; ; attempt++) {
        await guard();
        try {
          await api.post(path(list, `/items(${item.id})`), {}, undefined, { 'IF-MATCH': item.etag, 'X-HTTP-Method': 'DELETE' });
          break;
        } catch (error) {
          if (error instanceof SharePointError && [400, 403, 412].indexOf(error.status) >= 0) throw error;
          const remaining = await byKey(list, item.key);
          if (!remaining) return;
          if (remaining.id !== item.id || remaining.etag !== item.etag) throw new SharePointError(412, 'The record changed during deletion. Refresh before retrying.');
          if (!(error instanceof SharePointError) || [429, 503, 504].indexOf(error.status) < 0 || attempt >= 3) throw error;
          await delay(error.retryAfter ?? 500 * Math.pow(2, attempt));
        }
      }
      if (await byKey(list, item.key)) throw new Error('The removed record is still present. Refresh and verify before retrying.');
  };
  const coordinated = <T>(list: ListKey, work: (guard: () => Promise<void>) => Promise<T>): Promise<T> =>
    schemaFor(list).ownItems ? withItemWriteLease(api, web, list, work) : work(async () => undefined);
  return {
    bindLists: bindings => { ids.clear(); bindings.forEach((guid, list) => ids.set(list, guid)); },
    versions,
    read, readMany,
    save: async (list, key, title, incoming, existing) => {
      if (!web.canAddItems && !existing) throw new Error('Add Items permission is required to save a Depot Dispatch record.');
      if (!key.trim() || key !== key.trim() || key.length > 255 || !title.trim() || title.length > (list === 'HelpNotes' ? 90 : 255)) throw new Error(`${list}: a stable key and a valid trimmed title are required.`);
      if (existing && (existing.key !== key || (schemaFor(list).ownItems && existing.authorId !== web.userId))) throw new Error(`${list}: the edit identity/author does not match.`);
      const values = validateValues(list, { ...(existing?.values || {}), ...incoming }, web.timeZone);
      await permission(list, existing ? 4 : 2);
      return coordinated(list, guard => saveUnlocked(list, key, title, values, existing, guard));
    },
    remove: async (list, item) => {
      if (schemaFor(list).ownItems && item.authorId !== web.userId) throw new Error('Only the author may remove this record.');
      await permission(list, 8);
      return coordinated(list, guard => removeUnlocked(list, item, guard));
    },
    listUrl: list => `${web.url.replace(/\/$/, '')}/${schemaFor(list).url}/AllItems.aspx`
  };
}
