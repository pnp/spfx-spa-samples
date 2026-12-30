import { type Host, type Item, type ListName, type Records, type Value, type Definition, type Field, type TransportResponse, emptyRecords, emptyReplacement, schema, listTitle, ownership } from './model';
import { validateData } from './domain';
import { dateInZone, dateOnlyToUtc } from './dates';

type Json = Record<string, unknown>;
export class SharePointError extends Error {
  public constructor(public readonly status: number, message: string, public readonly correlation?: string) {
    super(`${message} (HTTP ${status}${correlation ? `, correlation ${correlation}` : ''})`);
    Object.setPrototypeOf(this, SharePointError.prototype);
  }
}
export function object(value: unknown): Json {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('SharePoint returned an unexpected response shape.');
  return value as Json;
}
const array = (value: unknown): unknown[] => { if (!Array.isArray(value)) throw new Error('SharePoint returned an invalid collection.'); return value; };
export const quote = (value: string): string => value.replace(/'/g, "''");
const xml = (value: string): string => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const isDateOnly = (list: ListName, field: string): boolean => list === 'Requests' && ['Starts', 'Ends'].includes(field);
function pause(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup: { abort?: () => void } = {};
    const timer = setTimeout(() => { if (cleanup.abort) signal?.removeEventListener('abort', cleanup.abort); resolve(); }, ms);
    const abort = (): void => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')); };
    cleanup.abort = abort;
    if (signal?.aborted) abort(); else signal?.addEventListener('abort', abort, { once: true });
  });
}
export interface ListInfo { Id: string; Title: string; Description: string; LastItemUserModifiedDate: string; ItemCount?: number; HasUniqueRoleAssignments: boolean; BaseTemplate: number }
export interface Snapshot { data: Records; at: Date; checked?: Date }
interface Stored { rows: Item[]; version: string; read: number; checked: number }
export class StorageError extends Error {
  public constructor(message: string) { super(message); Object.setPrototypeOf(this, StorageError.prototype); }
}
export function unavailable(error: unknown): boolean {
  return error instanceof StorageError || (error instanceof SharePointError && [401, 403, 404].includes(error.status));
}
export interface Access { manage: boolean; write: boolean }
export class Repository {
  private clockOffset = 0;
  private readonly snapshots = new Map<ListName, Stored>();
  private readonly identities = new Map<ListName, string>();
  private revision = 0;
  private setupVersion?: string;
  private readonly pending = new Map<string, { task: Promise<Snapshot>; signal?: AbortSignal }>();
  public constructor(public readonly host: Host, private readonly lifetime?: AbortSignal) {
    lifetime?.addEventListener('abort', () => this.invalidate(), { once: true });
  }
  public invalidate(name?: ListName): void {
    this.revision++;
    if (name) this.snapshots.delete(name);
    else this.snapshots.clear();
    this.pending.clear();
  }
  public cached(lists: ListName[]): Snapshot | undefined {
    const data = emptyRecords();
    let read = 0, checked = Infinity;
    for (const name of lists) {
      const entry = this.snapshots.get(name);
      if (!entry) return undefined;
      data[name] = entry.rows;
      read = Math.max(read, entry.read); checked = Math.min(checked, entry.checked);
    }
    return { data, at: new Date(read), checked: new Date(checked) };
  }
  public now(): number { return Date.now() + this.clockOffset; }
  public async createEmptyMarket(): Promise<void> {
    const created = await this.api('web/lists', { method: 'POST', body: JSON.stringify({ Title: listTitle(emptyReplacement), Description: ownership, BaseTemplate: 100, EnableVersioning: true }) });
    if (!created.Id) throw new StorageError('The new list identity could not be verified. Check Site contents before retrying.');
    this.invalidate(); this.identities.set(emptyReplacement, String(created.Id));
    const actual = await this.info(emptyReplacement);
    if (!actual || actual.ItemCount !== 0 || actual.HasUniqueRoleAssignments) throw new StorageError('The new list is not empty or has unexpected permissions. Ask an owner to inspect it.');
  }
  public path(list: ListName): string { return `web/lists/getbytitle('${listTitle(list)}')`; }
  public listLink(list: ListName): string { return `${this.host.site.url}/Lists/${listTitle(list)}/AllItems.aspx`; }
  public async api(path: string, init: RequestInit = {}, signal: AbortSignal | undefined = this.lifetime): Promise<Json> {
    const root = `${this.host.site.url.replace(/\/$/, '')}/_api/`;
    const url = new URL(path, root);
    if (!url.href.startsWith(root) || url.origin !== new URL(root).origin) throw new Error('A SharePoint request attempted to leave the current web.');
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json;odata=minimalmetadata');
    if (init.body) headers.set('Content-Type', 'application/json;odata=nometadata');
    for (let attempt = 0; ; attempt++) {
      let deadline: ReturnType<typeof setTimeout> | undefined, abort: (() => void) | undefined;
      const { response, raw, receivedAt } = await new Promise<{ response: TransportResponse; raw: string; receivedAt: number }>((resolve, reject) => {
        const controller = new AbortController();
        abort = (): void => { controller.abort(); reject(new DOMException('Aborted', 'AbortError')); };
        deadline = setTimeout(() => {
          controller.abort();
          reject(new Error('SharePoint did not respond within 60 seconds. Refresh to verify the latest state before retrying; completed writes may have been preserved.'));
        }, 60000);
        if (signal?.aborted) { abort(); return; }
        signal?.addEventListener('abort', abort, { once: true });
        this.host.transport.request(url.href, { ...init, headers, signal: controller.signal, cache: 'no-store' }).then(async response => {
          const receivedAt = Date.now();
          return { response, raw: await response.text(), receivedAt };
        }).then(resolve, reject);
      }).finally(() => { clearTimeout(deadline); if (abort) signal?.removeEventListener('abort', abort); });
      const serverDate = response.headers.get('Date');
      if (serverDate && Number.isFinite(Date.parse(serverDate))) this.clockOffset = Date.parse(serverDate) - receivedAt;
      if ((response.status === 429 || response.status === 503) && attempt < 3) {
        const retry = response.headers.get('Retry-After');
        const seconds = retry ? Number(retry) : NaN;
        const wait = Number.isFinite(seconds) ? seconds * 1000 : retry && Number.isFinite(Date.parse(retry)) ? Math.max(0, Date.parse(retry) - this.now()) : 1000 * 2 ** attempt;
        if (wait > 60000) throw new SharePointError(response.status, 'SharePoint asked for a long pause. Retry this action later.', response.headers.get('SPRequestGuid') || undefined);
        await pause(wait, signal); continue;
      }
      if (!response.ok) {
        let detail = raw.slice(0, 400);
        if (raw.startsWith('{')) {
          const parsed = object(JSON.parse(raw)); const error = parsed.error || parsed['odata.error'];
          if (error && typeof error === 'object') { const message = object(error).message; detail = typeof message === 'string' ? message : message && typeof message === 'object' ? String(object(message).value) : detail; }
        }
        throw new SharePointError(response.status, response.status === 412 ? 'This record changed in another session. Refresh this dialog, review the latest values, and try again.' : detail || 'SharePoint could not complete the request.', response.headers.get('SPRequestGuid') || undefined);
      }
      return raw.trim() ? object(JSON.parse(raw)) : {};
    }
  }
  public async collection(path: string, signal?: AbortSignal): Promise<Json[]> {
    const results: Json[] = []; let next: string | undefined = path;
    const seen = new Set<string>();
    while (next) {
      if (seen.has(next)) throw new Error('SharePoint returned a repeating pagination link.');
      seen.add(next);
      const data = await this.api(next, {}, signal);
      results.push(...array(data.value).map(object));
      const link = data['@odata.nextLink'] || data['odata.nextLink'];
      next = typeof link === 'string' ? link : undefined;
    }
    return results;
  }
  public async access(signal?: AbortSignal): Promise<Access> {
    const value = await this.api('web/effectivebasepermissions', {}, signal);
    const bits = Number(value.Low);
    if (!Number.isFinite(bits)) throw new Error('Could not verify the current user’s site permissions.');
    const required = 2048 | 33554432 | 7;
    let manage = false;
    if ((bits & required) === required) {
      const user = await this.api('web/currentuser?$select=Id,IsSiteAdmin', {}, signal);
      if (user.Id !== this.host.user.id) throw new StorageError('The signed-in account changed. Reopen Employee Hub.');
      if (user.IsSiteAdmin === true) manage = true;
      else {
        try {
          const group = await this.api('web/associatedownergroup?$select=Id', {}, signal);
          const groups = await this.collection('web/currentuser/groups?$select=Id', signal);
          manage = !!group.Id && groups.some(g => g.Id === group.Id);
        } catch (error) {
          if (!(error instanceof SharePointError && [403, 404].includes(error.status))) throw error;
        }
      }
    }
    return { manage, write: (bits & 2) !== 0 };
  }
  public async inventory(names: ListName[], signal?: AbortSignal): Promise<Partial<Record<ListName, ListInfo>>> {
    const filter = names.map(name => `Title eq '${listTitle(name)}'`).join(' or ');
    const rows = await this.collection(`web/lists?$filter=${encodeURIComponent(filter)}&$select=Id,Title,Description,LastItemUserModifiedDate,ItemCount,HasUniqueRoleAssignments,BaseTemplate`, signal);
    const result: Partial<Record<ListName, ListInfo>> = {};
    for (const name of names) {
      const row = rows.find(r => r.Title === listTitle(name));
      if (!row) continue;
      if (!row.Id || row.Description !== ownership || row.BaseTemplate !== 100 || (this.identities.has(name) && this.identities.get(name) !== row.Id))
        throw new StorageError(`${listTitle(name)} has a different identity or ownership. Ask an owner to review the original list before continuing.`);
      result[name] = { Id: String(row.Id), Title: String(row.Title), Description: String(row.Description), LastItemUserModifiedDate: String(row.LastItemUserModifiedDate), ItemCount: Number(row.ItemCount), HasUniqueRoleAssignments: row.HasUniqueRoleAssignments === true, BaseTemplate: Number(row.BaseTemplate) };
    }
    return result;
  }
  public async info(list: ListName, signal?: AbortSignal): Promise<ListInfo | undefined> {
    return (await this.inventory([list], signal))[list];
  }
  public async items(list: ListName, filter?: string, signal?: AbortSignal): Promise<Item[]> {
    const fields = schema.find(s => s.name === list);
    if (!fields) throw new Error(`Unknown list ${list}.`);
    const select = ['Id', 'Title', 'AuthorId', 'Created', 'Modified', ...fields.fields.map(f => f.type === 'Lookup' ? `${f.name}Id` : f.name)].join(',');
    const rows = await this.collection(`${this.path(list)}/items?$select=${select}&$top=5000${filter ? `&$filter=${encodeURIComponent(filter)}` : ''}`, signal);
    return rows.map(row => {
      const item: Item = { Id: Number(row.Id), Title: String(row.Title || ''), SeedKey: String(row.SeedKey || ''), etag: String(row['@odata.etag'] || row['odata.etag'] || '') };
      if (!item.etag) throw new Error(`${listTitle(list)} returned a record without an ETag.`);
      for (const [key, value] of Object.entries(row)) if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) item[key] = isDateOnly(list, key) && typeof value === 'string' ? `${dateInZone(value, this.host.site.timeZone)}T00:00:00Z` : value as Value;
      return item;
    });
  }
  public async read(lists: ListName[], signal?: AbortSignal, check = false): Promise<Snapshot> {
    const cached = this.cached(lists);
    if (!check && cached?.checked && Date.now() - cached.checked.getTime() < 15000) return cached;
    const key = [...lists].sort().join(',');
    const running = this.pending.get(key);
    if (running && !running.signal?.aborted) return running.task;
    const revision = this.revision;
    const task = this.load(lists, revision, signal);
    this.pending.set(key, { task, signal });
    try { return await task; }
    catch (error) { if (unavailable(error) && revision === this.revision) this.invalidate(); throw error; }
    finally { if (this.pending.get(key)?.task === task) this.pending.delete(key); }
  }
  private async load(lists: ListName[], revision: number, signal?: AbortSignal): Promise<Snapshot> {
    const guard = (): void => {
      if (revision !== this.revision || signal?.aborted || this.lifetime?.aborted) throw new DOMException('Superseded', 'AbortError');
    };
    const versions = async (): Promise<Map<ListName, string>> => {
      const names = this.identities.has('Setup') ? schema.map(d => d.name) : lists;
      const infos = await this.inventory(names, signal);
      guard();
      const missing = names.filter(name => !infos[name]);
      if (infos.Setup?.ItemCount === 0) throw new StorageError('The EH_Setup installation record is missing. Restore the original configuration.');
      if (missing.length) throw new StorageError(`Cannot access ${missing.map(listTitle).join(', ')}. Check permissions or restore the original lists from the Recycle Bin.`);
      const result = new Map<ListName, string>();
      for (const name of names) {
        const info = infos[name]!;
        if (schema.some(d => d.name === name && d.ownerOnly) && !info.HasUniqueRoleAssignments) throw new StorageError(`${listTitle(name)} no longer has protected permissions.`);
        this.identities.set(name, info.Id);
        const version = `${info.Id}:${info.LastItemUserModifiedDate}:${info.ItemCount}`;
        if (name === 'Setup' && this.setupVersion && version !== this.setupVersion) throw new StorageError('The installation changed. Check again to verify access and the current configuration.');
        result.set(name, version);
      }
      return result;
    };
    for (let attempt = 0; attempt < 3; attempt++) {
      const before = await versions(), data = emptyRecords();
      const changed = lists.filter(name => this.snapshots.get(name)?.version !== before.get(name));
      for (const name of lists) data[name] = this.snapshots.get(name)?.rows || [];
      for (let i = 0; i < changed.length; i += 4) {
        await Promise.all(changed.slice(i, i + 4).map(async name => {
          const rows = await this.items(name, undefined, signal);
          rows.forEach(row => Object.freeze(row));
          data[name] = rows; Object.freeze(rows);
        }));
        guard();
      }
      if (changed.length) {
        const after = await versions();
        if (lists.some(name => before.get(name) !== after.get(name))) continue;
      }
      guard();
      try { validateData(Object.fromEntries(lists.map(name => [name, data[name]]))); }
      catch (error) { throw new StorageError(error instanceof Error ? error.message : String(error)); }
      const now = Date.now();
      for (const name of lists) {
        const prior = this.snapshots.get(name);
        this.snapshots.set(name, { rows: data[name], version: before.get(name)!, read: changed.includes(name) ? now : prior?.read || now, checked: now });
      }
      return this.cached(lists)!;
    }
    throw new Error('Records changed while they were being read. Retry to get a coherent view.');
  }
  private writeValues(list: ListName, values: Record<string, Value>): Record<string, Value> {
    return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, isDateOnly(list, name) && typeof value === 'string' ? dateOnlyToUtc(value, this.host.site.timeZone) : value]));
  }
  public async create(list: ListName, values: Record<string, Value>, key: string): Promise<Item> {
    return this.mutate(list, 2, () => this.insert(list, values, key));
  }
  public async addExamples(list: ListName, examples: { key: string; values: Record<string, Value> }[]): Promise<Item[]> {
    if (!(await this.info(list))) throw new StorageError(`Check access to ${listTitle(list)}.`);
    await this.requireRights(list, 2);
    this.invalidate(list);
    try {
      const results = await Promise.allSettled(examples.map(row => this.insert(list, row.values, row.key)));
      const saved: Item[] = [];
      for (const result of results) {
        if (result.status === 'rejected') throw result.reason;
        saved.push(result.value);
      }
      return saved;
    } finally { this.invalidate(list); }
  }
  public async requireRights(list: ListName, mask: number): Promise<void> {
    const rights = await this.api(`${this.path(list)}/EffectiveBasePermissions`);
    const bits = Number(rights.Low);
    if ((bits & mask) !== mask || (schema.some(d => d.name === list && d.ownerOnly) && !(bits & 33554432))) throw new SharePointError(403, `Check your permissions for ${listTitle(list)}.`);
  }
  private async mutate<T>(list: ListName, mask: number, action: () => Promise<T>): Promise<T> {
    this.invalidate(list);
    try {
      if (this.identities.has('Setup') && list !== 'Setup') {
        const current = await this.info(list);
        if (!current) throw new StorageError(`Cannot access ${listTitle(list)}. Restore the original list or check permissions.`);
        await this.requireRights(list, mask);
      }
      return await action();
    } finally { this.invalidate(list); }
  }
  private async insert(list: ListName, values: Record<string, Value>, key: string): Promise<Item> {
    const payload = this.writeValues(list, values);
    try { await this.api(`${this.path(list)}/items`, { method: 'POST', body: JSON.stringify({ ...payload, SeedKey: key }) }); }
    catch (error) {
      if (error instanceof SharePointError && error.status < 500 && ![408, 409, 429].includes(error.status) && !(error.status === 400 && /duplicate|unique/i.test(error.message))) throw error;
      const existing = await this.items(list, `SeedKey eq '${quote(key)}'`);
      if (existing.length !== 1) throw error;
      for (const [name, value] of Object.entries(values)) if (existing[0][name] !== value && !(isDateOnly(list, name) && typeof value === 'string' && String(existing[0][name]).slice(0, 10) === value.slice(0, 10))) throw error;
      return existing[0];
    }
    const created = await this.items(list, `SeedKey eq '${quote(key)}'`);
    if (created.length !== 1) throw new Error('The saved record could not be verified. Refresh before retrying.');
    return created[0];
  }
  public async update(list: ListName, row: Item, values: Record<string, Value>): Promise<Item> {
    return this.mutate(list, 4, () => this.merge(list, row, values));
  }
  private async merge(list: ListName, row: Item, values: Record<string, Value>): Promise<Item> {
    await this.api(`${this.path(list)}/items(${row.Id})`, { method: 'POST', headers: { 'IF-MATCH': row.etag, 'X-HTTP-Method': 'MERGE' }, body: JSON.stringify(this.writeValues(list, values)) });
    const result = await this.items(list, `Id eq ${row.Id}`);
    if (!result[0]) throw new Error('The updated record is no longer available.');
    return result[0];
  }
  public async remove(list: ListName, row: Item): Promise<void> {
    await this.mutate(list, 8, async () => {
      await this.api(`${this.path(list)}/items(${row.Id})`, { method: 'POST', headers: { 'IF-MATCH': row.etag, 'X-HTTP-Method': 'DELETE' } });
      if ((await this.items(list, `Id eq ${row.Id}`)).length) throw new Error('Removal could not be verified. Refresh before retrying.');
    });
  }
  public async togglePreference(kind: string, key: string, value = ''): Promise<void> {
    const email = this.host.user.email;
    const uniqueKey = `${email.toLowerCase()}|${kind}|${kind === 'Office' ? 'selection' : key}`;
    if (uniqueKey.length > 255) throw new Error('This preference key is too long to save.');
    const current = await this.items('Preferences', `ReaderEmail eq '${quote(email)}' and Kind eq '${quote(kind)}'`);
    const existing = current.find(row => row.ResourceKey === key);
    if (kind === 'Office' && current[0]) await this.update('Preferences', current[0], { ResourceKey: key, Value: value });
    else if (existing && kind !== 'Office') await this.remove('Preferences', existing);
    else await this.create('Preferences', { Title: `${kind} preference`, ReaderEmail: email, Kind: kind, ResourceKey: key, Value: value }, uniqueKey);
  }
  public async ensureList(def: Definition): Promise<ListInfo> {
    let info = await this.info(def.name);
    if (!info) {
      try { await this.api('web/lists', { method: 'POST', body: JSON.stringify({ Title: listTitle(def.name), Description: ownership, BaseTemplate: 100, EnableVersioning: true }) }); }
      catch (error) { info = await this.info(def.name); if (!info) throw error; }
      info = await this.info(def.name);
    }
    if (!info) throw new Error(`Unable to verify ${listTitle(def.name)}.`);
    return info;
  }
  public async fieldMetadata(list: ListName, signal?: AbortSignal): Promise<Json[]> {
    const definition = schema.find(def => def.name === list);
    if (!definition) throw new Error(`Unknown list ${list}.`);
    const filter = definition.fields.map(field => `InternalName eq '${quote(field.name)}'`).join(' or ');
    return this.collection(`${this.path(list)}/fields?$filter=${encodeURIComponent(filter)}&$select=InternalName,TypeAsString,Indexed,EnforceUniqueValues,Required,SchemaXml`, signal);
  }
  private verifyField(list: ListName, field: Field, actual: Json | undefined, ids: Partial<Record<ListName, string>>, indexes = true): void {
    if (!actual || actual.TypeAsString !== field.type) throw new Error(`${listTitle(list)}.${field.name} has an incompatible type or is missing. No existing data was changed.`);
    if (field.required && actual.Required !== true) throw new Error(`${listTitle(list)}.${field.name} must be a required field. Ask an owner to review the schema.`);
    const actualPrecision = /\bDecimals="(\d+)"/i.exec(String(actual.SchemaXml))?.[1];
    if ((field.type === 'Number' || field.type === 'Currency') && field.precision !== undefined && actualPrecision !== String(field.precision)) throw new Error(`${listTitle(list)}.${field.name} has incompatible numeric precision.`);
    if (field.lookup || field.choices) {
      const parsed = new DOMParser().parseFromString(String(actual.SchemaXml), 'text/xml');
      const lookup = actual.LookupList || parsed.documentElement.getAttribute('List');
      if (field.lookup && String(lookup).replace(/[{}]/g, '').toLowerCase() !== ids[field.lookup]?.toLowerCase()) throw new Error(`${listTitle(list)}.${field.name} points to a different list.`);
      const choices = Array.isArray(actual.Choices) ? actual.Choices : Array.from(parsed.getElementsByTagName('CHOICE')).map(choice => choice.textContent);
      if (field.choices?.some(choice => !choices.includes(choice))) throw new Error(`${listTitle(list)}.${field.name} has incompatible choices.`);
    }
    if (indexes && ((field.index && actual.Indexed !== true) || (field.unique && actual.EnforceUniqueValues !== true))) throw new Error(`${listTitle(list)}.${field.name} is missing its required index or unique constraint. Ask an owner to review the schema.`);
  }
  public async verifySchema(signal?: AbortSignal, canManage = false, inventory?: Partial<Record<ListName, ListInfo>>, beforeMarketRepair = false): Promise<void> {
    const ids: Partial<Record<ListName, string>> = {};
    const infos = inventory || await this.inventory(schema.map(d => d.name), signal);
    const selected = schema.filter(d => !beforeMarketRepair || d.name !== emptyReplacement);
    const missing = selected.filter(d => !infos[d.name]);
    if (missing.length) throw new StorageError(`Cannot access ${missing.map(d => listTitle(d.name)).join(', ')}. Check permissions or restore the originals from the Recycle Bin.`);
    for (const def of selected) ids[def.name] = infos[def.name]!.Id;
    for (let start = 0; start < selected.length; start += 4) {
      await Promise.all(selected.slice(start, start + 4).map(async def => {
        const fields = await this.fieldMetadata(def.name, signal);
        for (const field of def.fields) this.verifyField(def.name, field, fields.find(actual => actual.InternalName === field.name), ids);
        const view = await this.api(`${this.path(def.name)}/DefaultView/ViewFields`, {}, signal);
        if (def.fields.some(field => !array(view.Items).includes(field.name))) throw new Error(`${listTitle(def.name)} is missing an application field in its default view. Ask an owner to review it.`);
        if (def.ownerOnly) {
          if (!infos[def.name]?.HasUniqueRoleAssignments) throw new Error(`${listTitle(def.name)} no longer has protected permissions. Ask an owner to review it.`);
          if (canManage) await this.verifyOwnerWrites(def.name, signal);
        }
      }));
    }
    for (const def of selected) this.identities.set(def.name, infos[def.name]!.Id);
    const setup = infos.Setup!;
    this.setupVersion = inventory ? `${setup.Id}:${setup.LastItemUserModifiedDate}:${setup.ItemCount}` : undefined;
  }
  public async ensureField(list: ListName, field: Field, ids: Partial<Record<ListName, string>>, existing?: Json[]): Promise<void> {
    const read = (): Promise<Json[]> => this.collection(`${this.path(list)}/fields?$filter=InternalName eq '${quote(field.name)}'&$select=InternalName,TypeAsString,Indexed,EnforceUniqueValues,Required,SchemaXml${field.type === 'Lookup' ? ',LookupList' : ''}${field.type === 'Choice' ? ',Choices' : ''}`);
    let rows = existing ? existing.filter(row => row.InternalName === field.name) : await read();
    if (!rows.length) {
      const choices = field.choices ? `<CHOICES>${field.choices.map(c => `<CHOICE>${xml(c)}</CHOICE>`).join('')}</CHOICES>` : '';
      const lookup = field.lookup ? ` List="{${ids[field.lookup]}}" ShowField="Title"` : '';
      if (field.lookup && !ids[field.lookup]) throw new Error(`Missing lookup list ${field.lookup}.`);
      const attrs = field.type === 'Note' ? ' RichText="FALSE" NumLines="6"' : field.type === 'Number' ? ` Decimals="${field.precision || 0}" Min="0"${['Battery', 'MapX', 'MapY'].includes(field.name) ? ' Max="100"' : ''}` : field.type === 'Currency' ? ' Decimals="2" LCID="1033" Min="0"' : field.type === 'DateTime' ? ` Format="${list === 'Requests' && ['Starts', 'Ends'].includes(field.name) ? 'DateOnly' : 'DateTime'}"` : '';
      const fieldXml = `<Field Type="${field.type}" Name="${field.name}" StaticName="${field.name}" DisplayName="${field.name}" Required="${field.required ? 'TRUE' : 'FALSE'}"${attrs}${lookup}>${choices}</Field>`;
      for (let attempt = 0; ; attempt++) {
        try {
          await this.api(`${this.path(list)}/fields/createfieldasxml`, { method: 'POST', body: JSON.stringify({ parameters: { SchemaXml: fieldXml, Options: 24 } }) });
          break;
        } catch (error) {
          rows = await read();
          if (rows.length) break;
          if (attempt < 2 && error instanceof SharePointError && error.message.includes('0x8007047E')) { await pause(500 * (attempt + 1), this.lifetime); continue; }
          throw error;
        }
      }
      rows = await read();
    }
    const actual = rows[0];
    this.verifyField(list, field, actual, ids, false);
    if ((field.index && actual.Indexed !== true) || (field.unique && actual.EnforceUniqueValues !== true)) {
      await this.api(`${this.path(list)}/fields/getbyinternalnameortitle('${field.name}')`, { method: 'POST', headers: { 'IF-MATCH': '*', 'X-HTTP-Method': 'MERGE' }, body: JSON.stringify({ Indexed: !!field.index, EnforceUniqueValues: !!field.unique }) });
      const verified = (await read())[0];
      this.verifyField(list, field, verified, ids);
    }
    if (existing) return; // Bulk setup checks the entire view once after field creation.
    const view = await this.api(`${this.path(list)}/DefaultView/ViewFields`);
    if (!array(view.Items).includes(field.name)) {
      await this.api(`${this.path(list)}/DefaultView/ViewFields/addviewfield('${field.name}')`, { method: 'POST' });
      const verified = await this.api(`${this.path(list)}/DefaultView/ViewFields`);
      if (!array(verified.Items).includes(field.name)) throw new Error(`${listTitle(list)}.${field.name} could not be verified in the default view.`);
    }
  }
  public async secureOwnerWrites(list: ListName): Promise<void> {
    const info = await this.info(list);
    if (!info?.HasUniqueRoleAssignments) await this.api(`${this.path(list)}/breakroleinheritance(copyRoleAssignments=true,clearSubscopes=false)`, { method: 'POST' });
    const roles = await this.collection('web/roledefinitions?$select=Id,RoleTypeKind');
    const reader = roles.find(role => role.RoleTypeKind === 2);
    if (!reader) throw new Error('The site Read permission level could not be resolved.');
    const assignments = await this.collection(`${this.path(list)}/roleassignments?$expand=RoleDefinitionBindings&$select=PrincipalId,RoleDefinitionBindings/Id,RoleDefinitionBindings/BasePermissions`);
    for (const assignment of assignments) {
      const bindings = array(assignment.RoleDefinitionBindings).map(object);
      const owner = bindings.some(binding => (Number(object(binding.BasePermissions).Low) & 33554432) !== 0);
      if (owner) continue;
      for (const binding of bindings) {
        if (Number(binding.Id) === Number(reader.Id)) continue;
        await this.api(`${this.path(list)}/roleassignments/removeroleassignment(principalid=${Number(assignment.PrincipalId)},roledefid=${Number(binding.Id)})`, { method: 'POST' });
      }
      if (!bindings.some(binding => Number(binding.Id) === Number(reader.Id))) await this.api(`${this.path(list)}/roleassignments/addroleassignment(principalid=${Number(assignment.PrincipalId)},roledefid=${Number(reader.Id)})`, { method: 'POST' });
    }
    const verified = await this.info(list);
    if (!verified?.HasUniqueRoleAssignments) throw new Error(`Unable to verify protected permissions on ${listTitle(list)}.`);
    await this.verifyOwnerWrites(list);
  }
  private async verifyOwnerWrites(list: ListName, signal?: AbortSignal): Promise<void> {
    const actual = await this.collection(`${this.path(list)}/roleassignments?$expand=RoleDefinitionBindings&$select=PrincipalId,RoleDefinitionBindings/BasePermissions`, signal);
    for (const assignment of actual) {
      const permissions = array(assignment.RoleDefinitionBindings).map(binding => Number(object(object(binding).BasePermissions).Low));
      if (!permissions.some(bits => (bits & 33554432) !== 0) && permissions.some(bits => (bits & (2 | 4 | 8 | 2048)) !== 0)) throw new Error(`Unexpected write access remains on ${listTitle(list)}. Ask a site owner to inspect permissions.`);
    }
  }
}
