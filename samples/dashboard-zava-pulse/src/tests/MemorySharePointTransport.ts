import { type IHttpResult, type ISharePointTransport, SharePointError } from '../application/contracts';
import { fieldXml, listKeys, listTitle, owner, schema, type ListKey } from '../application/schema';
import { seeds } from '../application/seed';

type Item = Record<string, unknown> & { Id: number };
interface IMemoryList {
  id: string;
  fields: Record<string, unknown>[];
  items: Item[];
  revision: number;
}

export class MemorySharePointTransport implements ISharePointTransport {
  public readonly lists = new Map<string, IMemoryList>();
  public readonly requests: { path: string; method: string }[] = [];
  public reads = 0;
  public writes = 0;
  public manageLists = true;
  public failure: SharePointError | undefined;
  public latency = 0;
  public pageSize: number | undefined;
  public fieldReadFailure: SharePointError | undefined;
  public createdFieldTypeOverride: string | undefined;
  public metadataNoise = false;
  public schemaConflicts = 0;
  public fieldCreateFailure: SharePointError | undefined;
  private metadataReads = 0;
  private readonly fieldWrites = new Set<string>();

  public constructor(ready = true) {
    if (!ready) return;
    for (const [i, key] of listKeys.map((key, index) => [index, key] as const)) {
      this.lists.set(listTitle(key), { id: `00000000-0000-0000-0000-${`000000000000${i + 1}`.slice(-12)}`,
        fields: [], items: [], revision: 1 });
    }
    const ids: Partial<Record<ListKey, string>> = {};
    for (const key of listKeys) ids[key] = this.lists.get(listTitle(key))!.id;
    for (const key of listKeys) for (const field of schema[key]) this.addField(listTitle(key), fieldXml(field, ids));
    const itemIds = new Map<string, number>();
    for (const key of listKeys) {
      const list = this.lists.get(listTitle(key))!;
      for (const seed of seeds(key)) {
        const values: Item = { Id: list.items.length + 1, SeedKey: seed.key, ...seed.values };
        for (const field of ['PortfolioId', 'RegionId', 'SleeveId'] as const) {
          const lookup = seed.links?.[field];
          if (lookup) values[field] = itemIds.get(lookup);
        }
        list.items.push(values); itemIds.set(seed.key, values.Id);
      }
    }
    this.lists.get(listTitle('Setup'))!.items.push({ Id: 1, Title: 'Closing Bell', AppKey: 'closing-bell',
      State: 'Ready', SchemaVersion: 1, SeedVersion: 1 });
    for (const key of listKeys.filter(key => key !== 'Setup')) this.lists.get(listTitle('Setup'))!.items[0][`${key}ListId`] = ids[key];
  }

  private addField(title: string, xml: string): void {
    const attributes: Record<string, string> = {};
    const expression = /(\w+)="([^"]*)"/g;
    let match = expression.exec(xml);
    while (match) { attributes[match[1]] = match[2]; match = expression.exec(xml); }
    const attr = (name: string): string | undefined => attributes[name];
    this.lists.get(title)!.fields.push({ InternalName: attr('Name'), TypeAsString: attr('Type'),
      Indexed: attr('Indexed') === 'TRUE', EnforceUniqueValues: attr('EnforceUniqueValues') === 'TRUE',
      LookupList: attr('List') });
  }

  public async request<T>(path: string, options: RequestInit = {}): Promise<IHttpResult<T>> {
    if (this.latency) await new Promise<void>(resolve => setTimeout(resolve, this.latency));
    if (options.signal?.aborted) throw new Error('Review request aborted.');
    const method = options.method || 'GET';
    this.requests.push({ path, method });
    if (method === 'GET') this.reads++; else this.writes++;
    if (this.failure) throw this.failure;
    const result = (value: unknown, etag?: string): IHttpResult<T> => ({ value: value as T, etag, serverDate: new Date().toUTCString() });
    if (path === '/_api/web/effectiveBasePermissions') return result({ Low: this.manageLists ? '2055' : '1', High: '0' });
    if (path.startsWith('/_api/web/lists?')) {
      const filter = decodeURIComponent(path);
      return result({ value: Array.from(this.lists.entries()).filter(([title]) => filter.includes(`Title eq '${title}'`))
        .map(([title, list]) => ({ Id: list.id, Title: title, Description: owner, BaseTemplate: 100,
          LastItemUserModifiedDate: String(list.revision), ItemCount: list.items.length })) });
    }
    const body: Record<string, unknown> = options.body ? JSON.parse(String(options.body)) : {};
    if (path === '/_api/web/lists' && method === 'POST') {
      const title = String(body.Title);
      if (this.lists.has(title)) throw new SharePointError('List exists', 409);
      this.lists.set(title, { id: `00000000-0000-0000-0000-${`000000000000${this.lists.size + 1}`.slice(-12)}`, fields: [], items: [], revision: 1 });
      return result({});
    }
    const title = /getbytitle\('([^']+)'\)/.exec(path)?.[1];
    const list = title ? this.lists.get(title) : undefined;
    if (!list || !title) throw new SharePointError(`Review list not found: ${path}`, 404);
    if (path.includes('/fields/createfieldasxml')) {
      if (this.fieldCreateFailure) throw this.fieldCreateFailure;
      if (this.schemaConflicts > 0) {
        this.schemaConflicts--;
        throw new SharePointError('SharePoint schema conflict (0x8007047E)', 500);
      }
      if (this.fieldWrites.has(title)) throw new SharePointError('Concurrent list-schema update (0x8007047E)', 500);
      this.fieldWrites.add(title);
      try {
        await Promise.resolve();
        const parameters = body.parameters as { SchemaXml: string };
        const name = /Name="([^"]+)"/.exec(parameters.SchemaXml)?.[1];
        if (list.fields.some(f => f.InternalName === name)) throw new SharePointError('Field already exists', 400);
        this.addField(title, parameters.SchemaXml);
        if (this.createdFieldTypeOverride) list.fields[list.fields.length - 1].TypeAsString = this.createdFieldTypeOverride;
        return result({});
      } finally { this.fieldWrites.delete(title); }
    }
    if (path.includes('/fields/getbyinternalnameortitle')) {
      const name = /getbyinternalnameortitle\('([^']+)'\)/.exec(path)?.[1];
      const field = list.fields.find(f => f.InternalName === name);
      if (!field) throw new SharePointError(`Column '${name}' does not exist.`, 400);
      return result(field);
    }
    if (path.includes('/fields')) {
      if (this.fieldReadFailure) throw this.fieldReadFailure;
      const name = /\$filter=InternalName eq '([^']+)'/.exec(path)?.[1];
      return result({ value: name ? list.fields.filter(f => f.InternalName === name) : list.fields });
    }
    if (path.includes('/DefaultView/ViewFields')) return result({ Items: ['Title', ...list.fields.map(field => field.InternalName)] });
    if (!path.includes('/items')) return result({ Id: list.id, Title: title, Description: owner, BaseTemplate: 100, ItemCount: list.items.length,
      LastItemModifiedDate: this.metadataNoise ? `${list.revision}-${++this.metadataReads}` : String(list.revision),
      LastItemUserModifiedDate: String(list.revision) });
    const id = /\/items\((\d+)\)/.exec(path)?.[1];
    if (id) {
      const item = list.items.find(i => i.Id === Number(id));
      if (!item) throw new SharePointError('Item not found', 404);
      if (method === 'POST') {
        const headers = options.headers as Record<string, string>;
        if (headers['IF-MATCH'] !== `"${list.revision}"`) throw new SharePointError('ETag conflict', 412);
        Object.assign(item, body); list.revision++;
      }
      return result({ ...item }, `"${list.revision}"`);
    }
    if (method === 'POST') {
      const unique = body.SeedKey === undefined ? 'AppKey' : 'SeedKey';
      if (list.items.some(i => i[unique] === body[unique])) throw new SharePointError('Unique key conflict', 409);
      const item = { ...body, Id: list.items.length + 1 };
      list.items.push(item); list.revision++;
      return result({ ...item });
    }
    let items = list.items;
    const filter = /\$filter=(\w+) eq (?:'([^']*)'|(\d+))/.exec(path);
    if (filter) items = items.filter(i => i[filter[1]] === (filter[2] === undefined ? Number(filter[3]) : filter[2]));
    const order = /\$orderby=(\w+)/.exec(path)?.[1];
    if (order) items = [...items].sort((a, b) => String(a[order]).localeCompare(String(b[order]), 'en', { numeric: true }));
    if (this.pageSize) {
      const offset = Number(/\$skiptoken=(\d+)/.exec(path)?.[1] || 0);
      const next = offset + this.pageSize;
      return result({ value: items.slice(offset, next).map(item => ({ ...item })),
        'odata.nextLink': next < items.length ? `${path.replace(/&\$skiptoken=\d+/, '')}&$skiptoken=${next}` : undefined });
    }
    return result({ value: items.map(item => ({ ...item })) });
  }
}
