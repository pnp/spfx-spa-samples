import { type DetailScope, type IDetailData, type IDataset, type IPerformanceData, type IProgress, type ISetupStatus, type ISharePointTransport, SharePointError, StorageError, blocksSnapshot, errorMessage } from './contracts';
import { calculate, calculateAttribution, calculateCapital, calculatePerformance } from './model';
import { type IField, type ListKey, fieldXml, listKeys, listTitle, owner, schema } from './schema';
import { seeds } from './seed';

type Item = Record<string, unknown>;
interface IPage { value: Item[]; '@odata.nextLink'?: string; 'odata.nextLink'?: string; }
interface IList { Id: string; Title: string; Description: string; BaseTemplate: number; LastItemUserModifiedDate: string; ItemCount: number; }
interface IServerField { InternalName: string; TypeAsString: string; Indexed: boolean; EnforceUniqueValues: boolean; LookupList?: string; }
const endpoint = (key: ListKey): string => `/_api/web/lists/getbytitle('${listTitle(key)}')`;
const text = (item: Item, key: string): string => {
  const value = item[key];
  if (typeof value !== 'string') throw new StorageError(`Invalid SharePoint field ${key}: text is required.`);
  return value;
};
const number = (item: Item, key: string): number => {
  const value = item[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new StorageError(`Invalid SharePoint field ${key}: a finite number is required.`);
  return value;
};
const boolean = (item: Item, key: string): boolean => {
  if (typeof item[key] !== 'boolean') throw new StorageError(`Invalid SharePoint field ${key}: a Boolean is required.`);
  return item[key];
};
const date = (item: Item, key: string): string => {
  const value = text(item, key);
  if (!Number.isFinite(Date.parse(value))) throw new StorageError(`Invalid SharePoint date ${key}.`);
  return value.substring(0, 10);
};
const record = (item: Item): { id: number; key: string; name: string } => ({ id: number(item, 'Id'), key: text(item, 'SeedKey'), name: text(item, 'Title') });
const absent = (error: unknown): boolean => error instanceof SharePointError && error.status === 404;
const portfolioRecord = (p: Item): IDataset['portfolio'] => ({
  ...record(p), start: date(p, 'PeriodStart'), end: date(p, 'PeriodEnd'), currency: text(p, 'CurrencyCode'),
  opening: number(p, 'OpeningNAV'), shock: number(p, 'StressShockPct'), budget: number(p, 'RiskBudgetPct')
});
const valuationRecord = (v: Item): IDataset['valuations'][number] => ({
  ...record(v), date: date(v, 'ValuationDate'), portfolio: number(v, 'PortfolioIndex'), benchmark: number(v, 'BenchmarkIndex')
});
const sleeveRecord = (s: Item): IDataset['sleeves'][number] => ({
  ...record(s), contribution: number(s, 'ContributionBp'),
  limit: s.MandateLimitPct === null || s.MandateLimitPct === undefined ? undefined : number(s, 'MandateLimitPct'),
  liquid: number(s, 'FiveDayLiquidPct'), cash: boolean(s, 'IsCash'), target: boolean(s, 'IsScenarioTarget')
});
const movementRecord = (m: Item): IDataset['movements'][number] => ({
  ...record(m), date: date(m, 'MovementDate'), amount: number(m, 'SignedAmount'), kind: text(m, 'MovementType')
});

export const detailSources: Record<DetailScope, readonly ListKey[]> = {
  performance: ['Portfolios', 'Valuations'],
  capital: ['Portfolios', 'Valuations', 'CapitalMovements'],
  attribution: ['Portfolios', 'Valuations', 'Sleeves'],
  full: listKeys.filter(key => key !== 'Setup')
};

export class SharePointRepository {
  private readonly snapshots = new Map<ListKey, { version: string; query: string; rows: Item[]; readAt: Date; checked: number }>();
  private readonly identities = new Map<ListKey, string>();
  private readonly pending = new Map<DetailScope, { promise: Promise<IDetailData>; signal?: AbortSignal; id: symbol }>();
  private readonly verified = new Map<DetailScope, IDetailData>();
  private revision = 0;
  private setupVersion: string | undefined;
  public constructor(private readonly transport: ISharePointTransport) {}

  public clear(): void {
    this.revision++;
    this.snapshots.clear();
    this.pending.clear();
    this.verified.clear();
  }

  private async get<T>(path: string, signal?: AbortSignal): Promise<T> {
    return (await this.transport.request<T>(path, { signal })).value;
  }

  private async post<T>(path: string, body: unknown, headers?: HeadersInit): Promise<T> {
    return (await this.transport.request<T>(path, { method: 'POST', headers, body: JSON.stringify(body) })).value;
  }

  public async rows(key: ListKey, query = '', signal?: AbortSignal): Promise<Item[]> {
    const select = query.includes('$select=') ? '' : `&$select=Id,Title,${schema[key].map(f => f.lookup ? `${f.name}Id` : f.name).join(',')}`;
    let path: string | undefined = `${endpoint(key)}/items?$top=5000${select}${query ? `&${query}` : ''}`;
    const result: Item[] = [];
    const visited = new Set<string>();
    while (path) {
      if (visited.has(path)) throw new Error('SharePoint returned a repeated pagination link.');
      visited.add(path);
      const page: IPage = await this.get<IPage>(path, signal);
      if (!Array.isArray(page.value)) throw new Error('SharePoint returned an invalid list response.');
      result.push(...page.value);
      path = page['@odata.nextLink'] || page['odata.nextLink'];
    }
    return result;
  }

  private async list(key: ListKey, signal?: AbortSignal): Promise<IList> {
    const value = await this.get<IList>(`${endpoint(key)}?$select=Id,Title,Description,BaseTemplate,LastItemUserModifiedDate,ItemCount`, signal);
    this.verifyList(key, value);
    return value;
  }

  private verifyList(key: ListKey, value: IList): void {
    const previousId = this.identities.get(key) || this.snapshots.get(key)?.version.split(':')[0];
    if (value.BaseTemplate !== 100 || value.Description !== owner ||
      (previousId && previousId !== value.Id.toLowerCase())) {
      throw new StorageError(`${listTitle(key)} has incompatible ownership or a changed identity. Ask a site owner to restore the original list; no data was changed.`, [listTitle(key)]);
    }
  }

  private version(list: IList): string {
    if (!list.Id || typeof list.LastItemUserModifiedDate !== 'string' || typeof list.ItemCount !== 'number') {
      throw new Error(`Cannot verify the version of ${list.Title}. Check access and try again.`);
    }
    return `${list.Id.toLowerCase()}:${list.LastItemUserModifiedDate}:${list.ItemCount}`;
  }

  private async metadata(keys: readonly ListKey[], signal?: AbortSignal): Promise<Map<ListKey, IList>> {
    const filter = keys.map(key => `Title eq '${listTitle(key)}'`).join(' or ');
    const result = await this.get<{ value: IList[] }>(
      `/_api/web/lists?$filter=${encodeURIComponent(filter)}&$select=Id,Title,Description,BaseTemplate,LastItemUserModifiedDate,ItemCount&$top=100`, signal);
    if (!Array.isArray(result.value)) throw new Error('SharePoint returned an invalid list inventory.');
    const found = new Map<ListKey, IList>();
    for (const key of keys) {
      const rows = result.value.filter(row => row.Title === listTitle(key));
      if (rows.length > 1) throw new StorageError(`Duplicate list identity for ${listTitle(key)}.`, [listTitle(key)]);
      if (rows[0]) { this.verifyList(key, rows[0]); this.version(rows[0]); found.set(key, rows[0]); }
    }
    return found;
  }

  private requireLists(keys: readonly ListKey[], lists: Map<ListKey, IList>): void {
    const missing = keys.filter(key => !lists.has(key)).map(listTitle);
    if (missing.length) throw new StorageError(`Closing Bell cannot access ${missing.join(', ')} on this site. Check permissions or restore the original lists from the Recycle Bin.`, missing);
  }

  private assertField(key: ListKey, expected: IField, actual: IServerField | undefined, ids?: Partial<Record<ListKey, string>>): void {
    if (!actual || actual.TypeAsString !== expected.kind ||
      (expected.unique && (!actual.EnforceUniqueValues || !actual.Indexed)) ||
      (expected.indexed && !actual.Indexed) ||
      (expected.lookup && ids && actual.LookupList?.replace(/[{}]/g, '').toLowerCase() !== ids[expected.lookup]?.toLowerCase())) {
      throw new StorageError(`${listTitle(key)}.${expected.name} is missing or incompatible. Ask the site owner to review the schema; automatic destructive repair is disabled.`, [listTitle(key)]);
    }
  }

  private async findField(key: ListKey, name: string): Promise<IServerField | undefined> {
    const fields = await this.get<{ value: IServerField[] }>(
      `${endpoint(key)}/fields?$filter=InternalName eq '${name.replace(/'/g, "''")}'`);
    if (!Array.isArray(fields.value)) throw new Error(`SharePoint returned an invalid field collection for ${listTitle(key)}.`);
    if (fields.value.length > 1) throw new Error(`Duplicate internal field name ${listTitle(key)}.${name}.`);
    return fields.value[0];
  }

  private fields(key: ListKey, signal?: AbortSignal): Promise<{ value: IServerField[] }> {
    const filter = schema[key].map(field => `InternalName eq '${field.name}'`).join(' or ');
    return this.get(`${endpoint(key)}/fields?$filter=${encodeURIComponent(`(${filter})`)}`, signal);
  }

  private async verifyFields(key: ListKey, ids?: Partial<Record<ListKey, string>>, signal?: AbortSignal): Promise<void> {
    const fields = await this.fields(key, signal);
    if (!Array.isArray(fields.value)) throw new Error(`SharePoint returned an invalid field collection for ${listTitle(key)}.`);
    for (const expected of schema[key]) this.assertField(key, expected, fields.value.find(f => f.InternalName === expected.name), ids);
    const view = await this.get<{ Items: string[] }>(`${endpoint(key)}/DefaultView/ViewFields`, signal);
    if (!Array.isArray(view.Items) || schema[key].some(field => view.Items.indexOf(field.name) < 0)) {
      throw new StorageError(`${listTitle(key)} is missing editable columns in its default view. Ask the site owner to restore the view.`, [listTitle(key)]);
    }
  }

  private async verifySchema(ids: Partial<Record<ListKey, string>>, signal?: AbortSignal): Promise<void> {
    for (let index = 0; index < listKeys.length; index += 3) {
      await Promise.all(listKeys.slice(index, index + 3).map(key => this.verifyFields(key, ids, signal)));
    }
  }

  private async canProvision(signal?: AbortSignal): Promise<boolean> {
    const permission = await this.get<{ Low: string; High: string }>('/_api/web/effectiveBasePermissions', signal);
    return (Number(permission.Low) & 2055) === 2055;
  }

  public async inspect(signal?: AbortSignal): Promise<ISetupStatus> {
    const lists = await this.metadata(listKeys, signal);
    const missing = listKeys.filter(key => !lists.has(key)).map(listTitle);
    if (!lists.has('Setup')) {
      if (lists.size) throw new StorageError('The Closing Bell setup list is missing or inaccessible while business lists survive. Restore the original setup list; initial setup is disabled to preserve those records.', [listTitle('Setup')]);
      return { ready: false, canProvision: await this.canProvision(signal), state: 'new', missing };
    }
    const setupFields = await this.fields('Setup', signal);
    if (!Array.isArray(setupFields.value)) throw new Error('Cannot verify the setup schema.');
    if (schema.Setup.some(expected => !setupFields.value.some(actual => actual.InternalName === expected.name))) {
      if (lists.get('Setup')!.ItemCount > 0) throw new StorageError('The existing setup schema is damaged. Ask a site owner to restore its original columns; initial setup is disabled.', [listTitle('Setup')]);
      return { ready: false, canProvision: await this.canProvision(signal), state: 'partial', missing };
    }
    const state = await this.rows('Setup', "$filter=AppKey eq 'closing-bell'", signal);
    if (state.length > 1) throw new StorageError('Duplicate Closing Bell setup records exist. A site owner must resolve this conflict.');
    if (!state.length && (lists.size > 1 || lists.get('Setup')!.ItemCount > 0)) {
      throw new StorageError('The setup manifest record is missing while application data survives. Restore the original configuration; initial setup is disabled.', [listTitle('Setup')]);
    }
    const ids: Partial<Record<ListKey, string>> = {};
    lists.forEach((value, key) => { ids[key] = value.Id; });
    for (const key of detailSources.full) {
      const expected = state[0]?.[`${key}ListId`];
      if (typeof expected === 'string' && expected &&
        expected.toLowerCase() !== ids[key]?.toLowerCase()) {
        throw new StorageError(`${listTitle(key)} is missing, inaccessible or no longer matches the setup manifest. Restore the original list instead of running initial setup.`, [listTitle(key)]);
      }
    }
    if (state[0]?.State !== 'Ready') {
      const running = typeof state[0]?.LeaseExpires === 'string' && Date.parse(state[0].LeaseExpires) > Date.now();
      return { ready: false, canProvision: !running && await this.canProvision(signal), state: running ? 'running' : 'partial', missing };
    }
    if (state[0].SchemaVersion !== 1 || state[0].SeedVersion !== 1) throw new StorageError('This site uses an unsupported Closing Bell schema/seed version.');
    this.requireLists(listKeys, lists);
    for (const key of detailSources.full) {
      if (!state[0][`${key}ListId`]) throw new StorageError(`The setup manifest is missing the ${listTitle(key)} identity. Ask the site owner to restore its configuration.`);
    }
    await this.verifySchema(ids, signal);
    lists.forEach((value, key) => this.identities.set(key, value.Id.toLowerCase()));
    this.setupVersion = this.version(lists.get('Setup')!);
    return { ready: true, canProvision: false, state: 'ready', missing: [] };
  }

  private activePortfolio(portfolios: Item[]): Item {
    if (portfolios.length !== 1) throw new StorageError('The active portfolio is missing or duplicated. Review the portfolio list; no automatic reseeding was performed.');
    return portfolios[0];
  }

  private domainRows(key: Exclude<ListKey, 'Setup' | 'Portfolios'>, p: Item, signal?: AbortSignal): Promise<Item[]> {
    const order = key === 'Valuations' ? '&$orderby=ValuationDate asc' :
      key === 'Sleeves' || key === 'Regions' ? '&$orderby=SortOrder asc,Id asc' : '';
    return this.rows(key, `$filter=PortfolioId eq ${number(p, 'Id')}${order}`, signal);
  }

  private buildDetail(scope: DetailScope, rows: Map<ListKey, Item[]>, readAt: Date): IDetailData {
    const records = (key: ListKey): Item[] => {
      const value = rows.get(key);
      if (!value) throw new Error(`The ${listTitle(key)} snapshot is incomplete.`);
      const keys = value.map(item => text(item, 'SeedKey')), ids = value.map(item => number(item, 'Id'));
      if (keys.some(key => !key) || new Set(keys).size !== value.length || new Set(ids).size !== value.length) {
        throw new StorageError(`Duplicate or missing keys in ${listTitle(key)}. Review the source records.`, [listTitle(key)]);
      }
      return value;
    };
    const p = this.activePortfolio(records('Portfolios'));
    const data: IPerformanceData = { portfolio: portfolioRecord(p), valuations: records('Valuations').map(valuationRecord), readAt: new Date(readAt.getTime()) };
    if (scope === 'full') {
      const full: IDataset = { ...data, sleeves: records('Sleeves').map(sleeveRecord),
        regions: records('Regions').map(r => ({ ...record(r), longitude: number(r, 'Longitude'), latitude: number(r, 'Latitude') })),
        allocations: records('Allocations').map(a => ({ ...record(a), regionId: number(a, 'RegionId'), sleeveId: number(a, 'SleeveId'), weight: number(a, 'WeightPct') })),
        movements: records('CapitalMovements').map(movementRecord) };
      calculate(full, false);
      return { scope, data: full };
    }
    if (scope === 'capital') {
      const capital = { ...data, movements: records('CapitalMovements').map(movementRecord) };
      calculateCapital(capital);
      return { scope, data: capital };
    }
    if (scope === 'attribution') {
      const attribution = { ...data, sleeves: records('Sleeves').map(sleeveRecord) };
      calculateAttribution(attribution);
      return { scope, data: attribution };
    }
    calculatePerformance(data);
    return { scope, data };
  }

  public cachedDetail(scope: DetailScope): IDetailData | undefined {
    const stored = this.verified.get(scope);
    if (!stored) return undefined;
    const rows = new Map(detailSources[scope].map(key => [key, this.snapshots.get(key)!.rows] as [ListKey, Item[]]));
    return this.buildDetail(scope, rows, stored.data.readAt);
  }

  private async readSnapshot(scope: DetailScope, signal?: AbortSignal, force = false): Promise<IDetailData> {
    const keys = detailSources[scope], check: ListKey[] = ['Setup', ...keys];
    const generation = this.revision;
    const guard = (): void => {
      if (signal?.aborted || generation !== this.revision) throw new Error('SharePoint read was cancelled or superseded.');
    };
    try {
      if (!force && keys.every(key => {
        const entry = this.snapshots.get(key);
        return entry && Date.now() - entry.checked < 15000;
      })) {
        guard();
        const rows = new Map(keys.map(key => [key, this.snapshots.get(key)!.rows] as [ListKey, Item[]]));
        return this.buildDetail(scope, rows, new Date(Math.max(...keys.map(key => this.snapshots.get(key)!.readAt.getTime()))));
      }
      for (let attempt = 0; attempt < 2; attempt++) {
        guard();
        const before = await this.metadata(check, signal);
        this.requireLists(check, before);
        if (this.setupVersion && this.setupVersion !== this.version(before.get('Setup')!)) {
          const status = await this.inspect(signal);
          if (!status.ready) throw new StorageError('Setup is no longer Ready. Check the original setup list before continuing.');
        }
        const rows = new Map<ListKey, Item[]>(), queries = new Map<ListKey, string>(), changed: ListKey[] = [];
        const fetchRows = async (key: ListKey, p?: Item): Promise<void> => {
          const query = key === 'Portfolios' ? 'active-portfolio' : `portfolio:${number(p!, 'Id')}`;
          queries.set(key, query);
          const old = this.snapshots.get(key);
          if (!force && old?.version === this.version(before.get(key)!) && old.query === query) {
            rows.set(key, old.rows);
          } else {
            if (key === 'Setup') throw new Error('Operational setup records cannot enter the business cache.');
            rows.set(key, key === 'Portfolios' ? await this.rows(key, "$filter=SeedKey eq 'portfolio-q3-2026'", signal) :
              await this.domainRows(key, p!, signal));
            changed.push(key);
          }
        };
        await fetchRows('Portfolios');
        const p = this.activePortfolio(rows.get('Portfolios')!);
        await Promise.all(keys.filter(key => key !== 'Portfolios').map(key => fetchRows(key, p)));
        const after = changed.length ? await this.metadata(check, signal) : before;
        this.requireLists(check, after);
        guard();
        if (check.some(key => this.version(before.get(key)!) !== this.version(after.get(key)!))) {
          if (attempt === 0) continue;
          throw new Error('The lists changed during both refresh attempts. Finish editing, then refresh for a consistent view.');
        }
        const now = new Date();
        const readAt = changed.length ? now : new Date(Math.max(...keys.map(key => this.snapshots.get(key)!.readAt.getTime())));
        const result = this.buildDetail(scope, rows, readAt);
        guard();
        for (const key of keys) {
          const old = this.snapshots.get(key);
          const stableRows = rows.get(key)!.map(row => Object.freeze({ ...row }));
          this.snapshots.set(key, { rows: stableRows, query: queries.get(key)!, version: this.version(after.get(key)!),
            readAt: changed.indexOf(key) >= 0 ? now : old!.readAt, checked: now.getTime() });
        }
        this.verified.forEach((value, projection) => {
          if (changed.some(key => detailSources[projection].indexOf(key) >= 0)) this.verified.delete(projection);
        });
        this.verified.set(scope, this.buildDetail(scope, rows, readAt));
        if (scope === 'full') {
          for (const projection of ['performance', 'capital', 'attribution'] as const) {
            this.verified.set(projection, this.buildDetail(projection, rows, readAt));
          }
        }
        return result;
      }
      throw new Error('Unable to obtain a consistent SharePoint read.');
    } catch (error) {
      if (blocksSnapshot(error) && generation === this.revision && !signal?.aborted) this.clear();
      throw error;
    }
  }

  public async load(signal?: AbortSignal, force = false): Promise<IDataset> {
    const result = await this.loadDetail('full', signal, force);
    if (result.scope !== 'full') throw new Error('The dashboard snapshot is incomplete.');
    return result.data;
  }

  public loadDetail(scope: DetailScope, signal?: AbortSignal, force = false): Promise<IDetailData> {
    if (force) this.clear();
    const pending = this.pending.get(scope);
    if (!force && pending && !pending.signal?.aborted) return pending.promise;
    const id = Symbol();
    const cleanup = (): void => {
      if (this.pending.get(scope)?.id === id) this.pending.delete(scope);
    };
    const promise = this.readSnapshot(scope, signal, force).then(result => { cleanup(); return result; }, error => { cleanup(); throw error; });
    this.pending.set(scope, { promise, signal, id });
    return promise;
  }

  private async ensureList(key: ListKey): Promise<IList> {
    try { return await this.list(key); }
    catch (error) { if (!absent(error)) throw error; }
    try {
      await this.post('/_api/web/lists', { Title: listTitle(key), Description: owner, BaseTemplate: 100 });
    } catch (error) {
      try { return await this.list(key); }
      catch (readError) { if (!absent(readError)) throw readError; throw error; }
    }
    return this.list(key);
  }

  private async ensureField(key: ListKey, field: IField, ids: Partial<Record<ListKey, string>>, progress: (message: string) => void, known: IServerField[]): Promise<void> {
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) progress(`Retrying ${key}.${field.name} after a SharePoint schema conflict (${attempt + 1}/3)`);
      const existing = known.find(actual => actual.InternalName === field.name);
      if (existing) {
        this.assertField(key, field, existing, ids);
        return;
      }
      try {
        // AddFieldInternalNameHint | AddFieldToDefaultView keeps names stable and columns editable.
        await this.post(`${endpoint(key)}/fields/createfieldasxml`, { parameters: { SchemaXml: fieldXml(field, ids), Options: 24 } });
      } catch (error) {
        const concurrent = await this.findField(key, field.name);
        if (concurrent) {
          this.assertField(key, field, concurrent, ids);
          return;
        }
        if (!(error instanceof SharePointError) || error.status !== 500 ||
          error.message.toLowerCase().indexOf('0x8007047e') < 0 || attempt === 2) throw error;
        progress(`Retrying ${key}.${field.name} after a SharePoint schema conflict (${attempt + 2}/3)`);
        await new Promise<void>(resolve => setTimeout(resolve, 500 * (attempt + 1)));
        continue;
      }
      this.assertField(key, field, await this.findField(key, field.name), ids);
      return;
    }
    throw new Error(`Could not verify ${listTitle(key)}.${field.name}.`);
  }

  private async ensureItem(key: ListKey, uniqueField: string, uniqueValue: string, values: Item, known?: Item[]): Promise<Item> {
    const query = `$filter=${uniqueField} eq '${uniqueValue.replace(/'/g, "''")}'`;
    const existing = known ? known.filter(item => item[uniqueField] === uniqueValue) : await this.rows(key, query);
    if (existing.length > 1) throw new Error(`Duplicate key ${uniqueValue} in ${listTitle(key)}.`);
    if (existing.length) return existing[0];
    try { return await this.post<Item>(`${endpoint(key)}/items`, { ...values, [uniqueField]: uniqueValue }); }
    catch (error) {
      const reconciled = await this.rows(key, query);
      if (reconciled.length === 1) return reconciled[0];
      throw error;
    }
  }

  public async provision(report: (progress: IProgress) => void, signal: AbortSignal): Promise<void> {
    this.clear();
    const total = listKeys.length + listKeys.reduce((n, k) => n + schema[k].length + seeds(k).length, 0) + 2;
    let completed = 0;
    const step = (label: string): void => {
      if (signal.aborted) throw new Error('Setup interrupted. Completed SharePoint changes were preserved; Retry setup will resume safely.');
      report({ step: label, completed, total });
    };
    step('Checking permissions');
    if (!await this.canProvision()) throw new Error('Manage Lists permission is required. Ask a site owner to complete setup.');
    const status = await this.inspect(signal);
    if (status.state === 'running') throw new Error('Setup is already running in another tab. Wait for it to finish, or retry after its two-minute lease expires.');
    if (status.ready) throw new Error('Setup is already complete. Select Check again to read the existing records.');
    const ids: Partial<Record<ListKey, string>> = {};
    ids.Setup = (await this.ensureList('Setup')).Id;
    completed++;
    const setupFields = await this.fields('Setup', signal);
    if (!Array.isArray(setupFields.value)) throw new Error('Cannot verify setup columns.');
    for (const field of schema.Setup) { step(`Preparing setup: ${field.name}`); await this.ensureField('Setup', field, ids, step, setupFields.value); completed++; step(`Prepared setup: ${field.name}`); }
    const setup = await this.ensureItem('Setup', 'AppKey', 'closing-bell', { Title: 'Closing Bell', State: 'Provisioning', SchemaVersion: 1, SeedVersion: 1 });
    completed++;
    const setupId = number(setup, 'Id');
    const path = `${endpoint('Setup')}/items(${setupId})`;
    const run = crypto.randomUUID();
    const update = async (values: Item, acquiring = false): Promise<void> => {
      const result = await this.transport.request<Item>(path);
      if (!result.etag) throw new Error('SharePoint did not provide an ETag for safe setup coordination.');
      const serverNow = Date.parse(result.serverDate || '');
      if (!Number.isFinite(serverNow)) throw new Error('Cannot verify the SharePoint server clock for safe setup coordination. Check again before retrying.');
      if (acquiring) {
        if (result.value.State === 'Ready') throw new Error('Another setup completed. Reload the application to use its live data.');
        if (typeof result.value.LeaseExpires === 'string' && Date.parse(result.value.LeaseExpires) > serverNow) {
          throw new Error('Setup is already running in another tab. Wait for it to finish, or retry after its two-minute lease expires.');
        }
      } else if (result.value.RunId !== run) throw new Error('Setup ownership changed. Reload before continuing.');
      await this.post(path, { RunId: run, LeaseExpires: new Date(serverNow + 120000).toISOString(), ...values },
        { 'IF-MATCH': result.etag, 'X-HTTP-Method': 'MERGE' });
    };
    await update({ State: 'Provisioning', LastError: '' }, true);
    try {
      for (const key of listKeys.filter(k => k !== 'Setup')) {
        step(`Creating or checking ${listTitle(key)}`);
        ids[key] = (await this.ensureList(key)).Id;
        completed++;
        await update({ Step: `Configuring ${key}`, [`${key}ListId`]: ids[key] });
      }
      for (const key of listKeys.filter(k => k !== 'Setup')) {
        const fields = await this.fields(key);
        if (!Array.isArray(fields.value)) throw new Error(`Cannot verify ${listTitle(key)} columns.`);
        for (let i = 0; i < schema[key].length; i += 4) {
          step(`Configuring ${key}`);
          for (const field of schema[key].slice(i, i + 4)) {
            await this.ensureField(key, field, ids, step, fields.value); completed++; step(`Configuring ${key}: ${field.name}`);
          }
          await update({ Step: `Configured ${key} fields` });
        }
      }
      const itemIds = new Map<string, number>();
      for (const key of listKeys.filter(k => k !== 'Setup')) {
        const records = seeds(key);
        const existing = await this.rows(key);
        for (let i = 0; i < records.length; i += 4) {
          step(`Creating initial records: ${key}`);
          const outcomes = await Promise.all(records.slice(i, i + 4).map(async seed => {
            try {
            const values: Item = { ...seed.values };
            for (const field of schema[key].filter(f => f.kind === 'DateTime')) {
              const value = values[field.name];
              if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) values[field.name] = `${value}T00:00:00Z`;
            }
            for (const field of ['PortfolioId', 'RegionId', 'SleeveId'] as const) {
              const lookup = seed.links?.[field];
              if (!lookup) continue;
              const id = itemIds.get(lookup);
              if (!id) throw new Error(`Missing parent record ${lookup}; setup stopped without inventing a lookup.`);
              values[field] = id;
            }
            const item = await this.ensureItem(key, 'SeedKey', seed.key, values, existing);
            itemIds.set(seed.key, number(item, 'Id'));
            completed++; step(`Creating initial records: ${key}`);
            return undefined;
            } catch (error) { return { error }; }
          }));
          const failed = outcomes.find(outcome => outcome);
          if (failed) throw failed.error;
          await update({ Step: `Seeded ${key}` });
        }
      }
      step('Verifying schema, relationships and live data');
      await this.verifySchema(ids, signal);
      for (const key of listKeys.filter(k => k !== 'Setup')) {
        const found = await this.rows(key, '$select=Id,SeedKey');
        if (seeds(key).some(seed => !found.some(item => item.SeedKey === seed.key))) throw new Error(`Initial records are incomplete in ${listTitle(key)}.`);
      }
      await this.load(signal);
      completed++;
      await update({ State: 'Ready', SchemaVersion: 1, SeedVersion: 1, CompletedAt: new Date().toISOString(), LeaseExpires: null, Step: 'Complete', LastError: '' });
      this.clear();
      report({ step: 'Setup verified. Opening live SharePoint data.', completed, total });
    } catch (error) {
      this.clear();
      try { await update({ State: 'Failed', LastError: errorMessage(error), LeaseExpires: null, Step: 'Retry required' }); }
      catch (writeError) { throw new Error(`${errorMessage(error)} Setup-status update also failed: ${errorMessage(writeError)}`); }
      throw error;
    }
  }
}
