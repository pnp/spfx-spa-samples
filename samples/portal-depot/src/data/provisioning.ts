import { FieldValue, ItemValues, ListKey, Provisioning, Repository, SetupProgress, SharePointTransport, WebIdentity } from '../core/contracts';
import { abort, Api, delay, endpoint, JsonObject, number, object, query, quote, SharePointError, string, unwrap } from './api';
import { APP_ID, canRebuildEmpty, COUNTS, FieldDefinition, ListDefinition, OWNERSHIP_MARKER, SCHEMA, SCHEMA_VERSION, SEED_VERSION, schemaFor } from './schema';
import { withItemWriteLease } from './itemLease';
import { createSeeds, SAMPLE_DISCLOSURE, SeedRecord, SeedReference } from './seeds';
import { coerce, localTimeToUtc, validateValues } from './validation';

const LEASE_MS = 120000;
const HEARTBEAT_MS = 30000;
const TOTAL = COUNTS.lists + COUNTS.fields + COUNTS.indexes + COUNTS.lists + COUNTS.businessSeeds + COUNTS.setupSeeds;
const EMPTY_TOTAL = TOTAL - COUNTS.businessSeeds;
const EMPTY_STAGE = 'Infrastructure verified; no edition requested';
const xml = (value: string): string => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function id(value: unknown): string {
  const result = string(value, 'SharePoint GUID').replace(/[{}]/g, '').toLowerCase();
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(result)) throw new Error('SharePoint returned an invalid GUID.');
  return result;
}
function etag(row: JsonObject): string {
  return string(row['@odata.etag'] ?? row['odata.etag'] ?? (row.__metadata === undefined ? undefined : object(row.__metadata).etag), 'Setup ETag');
}
function isReference(value: FieldValue | SeedReference): value is SeedReference {
  return typeof value === 'object' && value !== null;
}
function matchesMarker(row: JsonObject): boolean {
  return typeof row.Description === 'string' && row.Description.split('\n').indexOf(OWNERSHIP_MARKER) >= 0;
}
export function createProvisioning(transport: SharePointTransport, web: WebIdentity, repository: Repository): Provisioning {
  const api = new Api(transport, web);
  const paths = (list: ListKey, suffix: string): string => endpoint(web, schemaFor(list).url, suffix);
  const listIds = new Map<ListKey, string>();
  const completed = new Set<string>();
  let running = false;
  let planned = TOTAL;
  let runId: string | undefined;
  let lost: Error | undefined;
  let coordinator: JsonObject | undefined;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let heartbeatWork: Promise<void> = Promise.resolve();
  let signal: AbortSignal | undefined;
  let repairGuard: (() => Promise<void>) | undefined;
  let notify: (progress: SetupProgress) => void = () => undefined;
  let stage = 'Checking access';
  // Only start owns these transitions; synchronous setters also keep heartbeat/error
  // transitions explicit. Coordinator writes remain protected by server ETags.
  const setRunning = (value: boolean): void => { running = value; };
  const setRunId = (value: string | undefined): void => { runId = value; };
  const setLost = (value: Error | undefined): void => { lost = value; };
  const setCoordinator = (value: JsonObject | undefined): void => { coordinator = value; };
  const emit = (state: SetupProgress['state'], message?: string): void => notify({ state, stage, completed: completed.size, total: planned, message });
  const mark = (key: string): void => { completed.add(key); emit('running'); };
  const setStage = (value: string): void => { stage = value; emit('running'); };
  const setupRows = (): Promise<readonly JsonObject[]> => api.collection(paths('Setup', '/items?$orderby=Id&$top=100'), signal);
  const coordinatorRead = async (): Promise<JsonObject | undefined> => {
    const rows = await api.collection(paths('Setup', `/items?$filter=RecordKey eq ${query(quote('coordinator'))}&$top=2`), signal);
    if (rows.length > 1) throw new Error('Setup has duplicate coordinator records; review the unique RecordKey constraint.');
    if (rows[0] && rows[0].EntryKind !== 'Coordinator') throw new Error('The stable coordinator key belongs to a non-coordinator record. A reviewed setup repair is required.');
    return rows[0];
  };
  const identity = (row: JsonObject): void => {
    if (row.AppId !== APP_ID || id(row.WebId) !== id(web.id) || row.SchemaVersion !== SCHEMA_VERSION || row.SeedVersion !== SEED_VERSION) throw new Error('Setup belongs to a different application/web or schema/seed version. A reviewed migration is required.');
    const values: Record<string, FieldValue> = {};
    for (const field of schemaFor('Setup').fields) if (field.name !== 'RecordKey') values[field.name] = coerce(field, row[field.type === 'User' ? `${field.name}Id` : field.name], web.timeZone);
    validateValues('Setup', values, web.timeZone);
  };
  const checkWeb = async (): Promise<boolean> => {
    const actual = unwrap(await api.request('/_api/web?$select=Id,Url,EffectiveBasePermissions', { signal }));
    if (id(actual.Id) !== id(web.id) || string(actual.Url, 'Current web URL').replace(/\/$/, '').toLowerCase() !== web.url.replace(/\/$/, '').toLowerCase()) throw new Error('The authenticated SharePoint transport does not match the hosting web.');
    const permissions = object(actual.EffectiveBasePermissions);
    const low = Number(permissions.Low);
    if (!Number.isSafeInteger(low) || (low & 1) !== 1) throw new Error('View Items permission is required in the current web.');
    const allowed = web.canManageLists && web.canAddItems && (low & 2055) === 2055;
    if (running && !allowed) throw new Error('Setup requires Manage Lists, Add and Edit Items in this web. Ask a site owner to provision the application.');
    return allowed;
  };
  const owner = async (): Promise<boolean> => {
    const user = unwrap(await api.request('/_api/web/currentuser?$select=Id,IsSiteAdmin', { signal }));
    if (user.Id !== web.userId) throw new Error('The signed-in account changed. Reopen this site before continuing.');
    if (user.IsSiteAdmin === true) return true;
    const group = unwrap(await api.request('/_api/web/associatedownergroup?$select=Id', { signal }));
    const groups = await api.collection('/_api/web/currentuser/groups?$select=Id', signal);
    return typeof group.Id === 'number' && groups.some(candidate => candidate.Id === group.Id);
  };
  const listCollection = (): Promise<readonly JsonObject[]> => api.collection('/_api/web/lists?$select=Id,Title,Description,BaseTemplate,Hidden,ItemCount,EnableVersioning,ReadSecurity,WriteSecurity,RootFolder/ServerRelativeUrl&$expand=RootFolder', signal);
  const findList = (definition: ListDefinition, rows: readonly JsonObject[]): JsonObject | undefined => {
    const expected = `${decodeURIComponent(new URL(web.url).pathname).replace(/\/$/, '')}/${definition.url}`.toLowerCase();
    const atPath = rows.find(row => string(object(row.RootFolder).ServerRelativeUrl, 'List root path').toLowerCase() === expected);
    const sameName = rows.find(row => row.Title === definition.title || row.Title === `DD${definition.key}`);
    if (!atPath && sameName) throw new Error(`${definition.title}: a same-name list exists at another URL; no list will be adopted or renamed.`);
    if (atPath && (!matchesMarker(atPath) || atPath.BaseTemplate !== 100 || atPath.Hidden !== false)) throw new Error(`${definition.title}: the expected URL is occupied by a foreign or incompatible list. Existing data was not changed.`);
    if (atPath) listIds.set(definition.key, id(atPath.Id));
    return atPath;
  };
  const fieldRead = async (list: ListKey, name: string): Promise<JsonObject | undefined> => {
    const rows = await api.collection(paths(list, `/fields?$filter=InternalName eq ${query(quote(name))}`), signal);
    if (rows.length > 1) throw new Error(`${list}.${name}: duplicate internal field names.`);
    return rows[0];
  };
  const fieldCollection = async (definition: ListDefinition): Promise<ReadonlyMap<string, JsonObject>> => {
    const names = [...definition.fields.map(field => field.name), ...(definition.ownItems ? ['Author'] : [])];
    const filter = names.map(name => `InternalName eq ${quote(name)}`).join(' or ');
    const rows = await api.collection(paths(definition.key, `/fields?$filter=${query(filter)}`), signal);
    const result = new Map<string, JsonObject>();
    for (const row of rows) {
      const name = string(row.InternalName, `${definition.key} field name`);
      if (result.has(name)) throw new Error(`${definition.key}.${name}: duplicate internal field names.`);
      result.set(name, row);
    }
    return result;
  };
  const fieldCompatible = (definition: ListDefinition, field: FieldDefinition, actual: JsonObject): void => {
    const fail = (message: string): never => { throw new Error(`${definition.key}.${field.name}: ${message}. Review ${repository.listUrl(definition.key)}; no incompatible field was replaced.`); };
    if (actual.InternalName !== field.name || actual.TypeAsString !== field.type) fail(`expected ${field.type}, found ${String(actual.TypeAsString)}`);
    if (actual.Required !== field.required) fail('required setting differs');
    if ((field.indexed && actual.Indexed !== true) || Boolean(actual.EnforceUniqueValues) !== Boolean(field.unique)) fail('index/unique setting differs');
    if (field.type === 'Text' && actual.MaxLength !== field.maxLength) fail('text length differs');
    const schema = string(actual.SchemaXml, `${definition.key}.${field.name}.SchemaXml`);
    const attributes = Array.from(schema.matchAll(/\b(Decimals|LCID)=["']([^"']*)["']/gi));
    const attribute = (name: string): string | undefined => attributes.find(match => match[1].toLowerCase() === name.toLowerCase())?.[2];
    if (field.type === 'Note' && (actual.RichText !== false || actual.AppendOnly !== false)) fail('plain editable multiline text is required');
    if (field.type === 'Number' || field.type === 'Currency') {
      if (Number(attribute('Decimals')) !== field.decimals) fail('decimal precision differs');
      if (field.type === 'Currency' && Number(actual.CurrencyLocaleId ?? attribute('LCID')) !== 1033) fail('USD locale 1033 is required');
    }
    if (field.type === 'DateTime' && Number(actual.DisplayFormat) !== (field.dateOnly ? 0 : 1)) fail('date display format differs');
    if (field.type === 'Choice') {
      const rawChoices = actual.Choices;
      const choices = Array.isArray(rawChoices) ? rawChoices : object(rawChoices).results;
      if (!Array.isArray(choices) || choices.length !== field.choices?.length || !field.choices?.every((choice, index) => choices[index] === choice) || actual.FillInChoice !== false) fail('choice values differ');
    }
    if (field.type === 'Lookup') {
      if (!field.lookup || id(actual.LookupList) !== listIds.get(field.lookup) || id(actual.LookupWebId) !== id(web.id) || actual.LookupField !== 'Title' || Number(actual.RelationshipDeleteBehavior) !== 2 || actual.AllowMultipleValues !== false) fail('lookup target or restrict-delete relationship differs');
    }
    if (field.type === 'User' && (actual.AllowMultipleValues !== false || Number(actual.SelectionMode) !== 0)) fail('single person-only consent field is required');
  };
  const fieldXml = (field: FieldDefinition): string => {
    const attributes: Record<string, string> = {
      Name: field.name, StaticName: field.name, DisplayName: field.name.replace(/([a-z])([A-Z])/g, '$1 $2'), Type: field.type,
      Required: field.required ? 'TRUE' : 'FALSE', Indexed: field.indexed ? 'TRUE' : 'FALSE', EnforceUniqueValues: field.unique ? 'TRUE' : 'FALSE', Description: field.description
    };
    if (field.type === 'Text') attributes.MaxLength = String(field.maxLength);
    if (field.type === 'Note') { attributes.RichText = 'FALSE'; attributes.AppendOnly = 'FALSE'; attributes.NumLines = '6'; }
    if (field.type === 'Number' || field.type === 'Currency') { attributes.Decimals = String(field.decimals); attributes.Min = '0'; }
    if (field.type === 'Currency') attributes.LCID = '1033';
    if (field.type === 'DateTime') { attributes.Format = field.dateOnly ? 'DateOnly' : 'DateTime'; attributes.StorageTZ = 'UTC'; }
    if (field.type === 'Choice') { attributes.FillInChoice = 'FALSE'; attributes.Format = 'Dropdown'; }
    if (field.lookup) {
      const target = listIds.get(field.lookup);
      if (!target) throw new Error(`Missing list GUID for lookup ${field.lookup}.`);
      attributes.List = `{${target}}`; attributes.ShowField = 'Title'; attributes.RelationshipDeleteBehavior = 'Restrict'; attributes.Mult = 'FALSE';
      attributes.WebId = `{${id(web.id)}}`;
    }
    if (field.type === 'User') { attributes.Mult = 'FALSE'; attributes.UserSelectionMode = 'PeopleOnly'; }
    return `<Field ${Object.entries(attributes).map(([name, value]) => `${name}="${xml(value)}"`).join(' ')}>${field.choices ? `<CHOICES>${field.choices.map(value => `<CHOICE>${xml(value)}</CHOICE>`).join('')}</CHOICES>` : ''}</Field>`;
  };
  const guard = async (): Promise<void> => {
    abort(signal);
    if (repairGuard) return repairGuard();
    if (lost) throw lost;
    if (!runId) throw new Error('No setup lease is held.');
    const current = await coordinatorRead();
    if (!current || current.RunId !== runId || Date.parse(string(current.LeaseExpiresAt, 'Lease expiry')) <= api.now()) {
      setLost(new Error('The setup lease expired or another run owns it. No further writes will be scheduled. Inspect and retry setup.'));
      throw lost;
    }
    identity(current);
    setCoordinator(current);
  };
  const write = async (url: string, body: unknown, headers?: Readonly<Record<string, string>>, bootstrap = false, reconcile?: () => Promise<boolean>): Promise<void> => {
    for (let attempt = 0; ; attempt++) {
      if (!bootstrap) await guard(); else abort(signal);
      try { await api.post(url, body, signal, headers); return; }
      catch (error) {
        if (reconcile && await reconcile()) return;
        if (!(error instanceof SharePointError) || [429, 503, 504].indexOf(error.status) < 0 || attempt >= 3) throw error;
        await delay(error.retryAfter ?? 500 * Math.pow(2, attempt), signal);
      }
    }
  };
  const ensureList = async (definition: ListDefinition, bootstrap = false, repairMarker?: string): Promise<void> => {
    let actual = findList(definition, await listCollection());
    if (repairMarker && actual && !String(actual.Description).split('\n').includes(repairMarker)) throw new Error('The original list or another replacement appeared. Check again before continuing.');
    if (!actual) {
      // Creating with the internal URL name then changing Title uses supported SP.List REST properties.
      await write('/_api/web/lists', { BaseTemplate: 100, Title: `DD${definition.key}`, Description: `${OWNERSHIP_MARKER}\n${repairMarker || SAMPLE_DISCLOSURE}` }, undefined, bootstrap, async () => Boolean(findList(definition, await listCollection())));
      actual = findList(definition, await listCollection());
      if (!actual) throw new Error(`${definition.key}: SharePoint did not create the expected list URL.`);
    }
    if (repairMarker && (!String(actual.Description).split('\n').includes(repairMarker) || actual.ItemCount !== 0)) throw new Error('The replacement is not the reviewed empty list. Stop and check again.');
    const permissionMetadata = unwrap(await api.request(paths(definition.key, '?$select=EffectiveBasePermissions'), { signal }));
    const permissionLow = Number(object(permissionMetadata.EffectiveBasePermissions).Low);
    if (!Number.isSafeInteger(permissionLow) || (permissionLow & 2054) !== 2054) throw new Error(`${definition.key}: setup requires Manage Lists, Add Items and Edit Items on this specific list.`);
    const desiredRead = definition.ownItems ? 2 : 1;
    const desiredWrite = definition.ownItems ? 2 : 1;
    if (actual.Title !== definition.title || actual.EnableVersioning !== true || actual.ReadSecurity !== desiredRead || actual.WriteSecurity !== desiredWrite) {
      await write(paths(definition.key, ''), { Title: definition.title, EnableVersioning: true, MajorVersionLimit: 100, ReadSecurity: desiredRead, WriteSecurity: desiredWrite }, { 'IF-MATCH': '*', 'X-HTTP-Method': 'MERGE' }, bootstrap);
    }
    const verified = findList(definition, await listCollection());
    if (!verified || verified.EnableVersioning !== true || verified.ReadSecurity !== desiredRead || verified.WriteSecurity !== desiredWrite) throw new Error(`${definition.key}: list versioning or own-item permissions could not be verified.`);
    mark(`list:${definition.key}`);
  };
  const ensureField = async (definition: ListDefinition, field: FieldDefinition, bootstrap = false): Promise<void> => {
    let actual = await fieldRead(definition.key, field.name);
    if (!actual) {
      for (let attempt = 0; ; attempt++) {
        try {
          await write(paths(definition.key, '/fields/createfieldasxml'), { parameters: { SchemaXml: fieldXml(field), Options: 24 } }, undefined, bootstrap, async () => Boolean(await fieldRead(definition.key, field.name)));
          break;
        } catch (error) {
          if (!(error instanceof SharePointError) || error.message.toLowerCase().indexOf('0x8007047e') < 0 || attempt >= 2) throw error;
          await delay(250 * Math.pow(2, attempt), signal);
        }
      }
      actual = await fieldRead(definition.key, field.name);
    }
    if (!actual) throw new Error(`${definition.key}.${field.name}: the created field is still missing.`);
    fieldCompatible(definition, field, actual);
    mark(`field:${definition.key}:${field.name}`);
    if (field.indexed) mark(`index:${definition.key}:${field.name}`);
  };
  const configureView = async (definition: ListDefinition, bootstrap = false): Promise<void> => {
    const readView = async (): Promise<readonly unknown[]> => {
      const actual = unwrap(await api.request(paths(definition.key, '/DefaultView/ViewFields'), { signal }));
      const items = actual.Items;
      if (Array.isArray(items)) return items;
      const results = object(items).results;
      if (!Array.isArray(results)) throw new Error(`${definition.key}: invalid default-view field collection.`);
      return results;
    };
    const columns = new Set(await readView());
    for (const name of ['Title', ...definition.fields.map(field => field.name)]) {
      if (!columns.has(name) && !(name === 'Title' && (columns.has('LinkTitle') || columns.has('LinkTitleNoMenu')))) {
        await write(paths(definition.key, `/DefaultView/ViewFields/AddViewField(${quote(name)})`), {}, undefined, bootstrap, async () => (await readView()).indexOf(name) >= 0);
        if (!(await readView()).includes(name)) throw new Error(`${definition.key}.${name}: default-view inclusion was not persisted.`);
        columns.add(name);
      }
    }
    if (!definition.fields.every(field => columns.has(field.name))) throw new Error(`${definition.key}: default view does not expose every editable field.`);
    if (definition.ownItems) {
      const author = await fieldRead(definition.key, 'Author');
      if (!author) throw new Error(`${definition.key}: built-in Author field is missing.`);
      if (author.Indexed !== true) await write(paths(definition.key, `/fields/GetByInternalNameOrTitle('Author')`), { Indexed: true }, { 'IF-MATCH': '*', 'X-HTTP-Method': 'MERGE' }, bootstrap);
      if ((await fieldRead(definition.key, 'Author'))?.Indexed !== true) throw new Error(`${definition.key}: Author index was not persisted.`);
      mark(`index:${definition.key}:Author`);
    }
    mark(`view:${definition.key}`);
  };
  const common = (): ItemValues => ({ AppId: APP_ID, WebId: id(web.id), SchemaVersion: SCHEMA_VERSION, SeedVersion: SEED_VERSION });
  const coordinatorWrite = async (changes: ItemValues, release = false): Promise<void> => {
    for (let attempt = 0; ; attempt++) {
      await guard();
      if (!coordinator) throw new Error('The coordinator could not be read.');
      const row = coordinator;
      try {
        await api.post(paths('Setup', `/items(${number(row.Id, 'Coordinator ID')})`), changes, signal, { 'IF-MATCH': etag(row), 'X-HTTP-Method': 'MERGE' });
        break;
      } catch (error) {
        const latest = await coordinatorRead();
        if (latest && Object.entries(changes).every(([name, value]) => latest[name] === value)) break;
        if (!latest || latest.RunId !== runId) {
          setLost(new Error('Another initializer owns the setup lease.'));
          throw lost;
        }
        if (!(error instanceof SharePointError) || [412, 429, 503, 504].indexOf(error.status) < 0 || attempt >= 3) throw error;
        await delay(error.retryAfter ?? 500 * Math.pow(2, attempt), signal);
      }
    }
    if (!release) {
      const current = await coordinatorRead();
      if (!current || current.RunId !== runId) { setLost(new Error('The setup lease was lost after a coordinator update.')); throw lost; }
      setCoordinator(current);
    }
  };
  const queueHeartbeat = (): void => {
    heartbeatWork = heartbeatWork.then(async () => {
      if (lost || !runId) return;
      await coordinatorWrite({ HeartbeatAt: new Date(api.now()).toISOString(), LeaseExpiresAt: new Date(api.now() + LEASE_MS).toISOString(), Stage: stage, CompletedCount: completed.size, ExpectedCount: planned });
    }).catch((error: unknown) => { setLost(error instanceof Error ? error : new Error(String(error))); });
  };
  const stopHeartbeat = async (): Promise<void> => {
    if (heartbeat) clearInterval(heartbeat);
    heartbeat = undefined;
    await heartbeatWork;
  };
  const acquire = async (addingEdition: boolean): Promise<boolean> => {
    for (let attempt = 0; ; attempt++) {
      const existing = await coordinatorRead();
      if (existing) {
        identity(existing);
        if (existing.State === 'Ready' && !(addingEdition && existing.Stage === EMPTY_STAGE && existing.ExpectedCount === EMPTY_TOTAL)) return false;
        if (existing.RunId && Date.parse(string(existing.LeaseExpiresAt, 'Lease expiry')) + 2000 > api.now()) throw new Error('Another setup run holds an active lease. Wait for it to finish or for its 120-second lease to expire, then inspect again.');
      }
      const claim = { State: 'Provisioning', RunId: runId, HeartbeatAt: new Date(api.now()).toISOString(), LeaseExpiresAt: new Date(api.now() + LEASE_MS).toISOString(), Stage: stage, CompletedCount: completed.size, ExpectedCount: planned, LastError: null, ConsentedAt: new Date(api.now()).toISOString(), ConsentedById: web.userId };
      try {
        if (existing) await api.post(paths('Setup', `/items(${number(existing.Id, 'Coordinator ID')})`), claim, signal, { 'IF-MATCH': etag(existing), 'X-HTTP-Method': 'MERGE' });
        else await api.post(paths('Setup', '/items'), { RecordKey: 'coordinator', Title: 'Depot Dispatch setup coordinator', EntryKind: 'Coordinator', ...common(), ...claim }, signal);
        break;
      } catch (error) {
        const reconciled = await coordinatorRead();
        if (reconciled?.RunId === runId) break;
        if (reconciled?.State === 'Ready') return false;
        if (reconciled?.RunId) throw new Error('Another initializer acquired the setup lease; this run will not change its status.');
        if (!(error instanceof SharePointError) || [429, 503, 504].indexOf(error.status) < 0 || attempt >= 3) throw error;
        await delay(error.retryAfter ?? 500 * Math.pow(2, attempt), signal);
      }
    }
    await guard();
    mark('setup:coordinator');
    heartbeat = setInterval(queueHeartbeat, HEARTBEAT_MS);
    return true;
  };
  const verifySchema = async (inventory?: readonly JsonObject[], skip?: ListKey): Promise<void> => {
    const rows = inventory || await listCollection();
    const required = SCHEMA.filter(definition => definition.key !== skip);
    const missing = required.filter(definition => !findList(definition, rows));
    if (missing.length) throw new Error(`Missing or inaccessible on ${web.title}: ${missing.map(def => def.title).join(', ')}. Check permissions or restore the original lists.`);
    const verifyList = async (definition: ListDefinition): Promise<void> => {
      const actual = findList(definition, rows);
      if (!actual || actual.EnableVersioning !== true || actual.ReadSecurity !== (definition.ownItems ? 2 : 1) || actual.WriteSecurity !== (definition.ownItems ? 2 : 1)) throw new Error(`${definition.key}: versioning or own-item security is incompatible.`);
      const fields = await fieldCollection(definition);
      for (const field of definition.fields) {
        const actualField = fields.get(field.name);
        if (!actualField) throw new Error(`${definition.key}.${field.name} is missing. A reviewed schema repair is required; no business rows will be reseeded.`);
        fieldCompatible(definition, field, actualField);
      }
      const view = unwrap(await api.request(paths(definition.key, '/DefaultView/ViewFields'), { signal }));
      const raw = view.Items;
      const columns = Array.isArray(raw) ? raw : object(raw).results;
      if (!Array.isArray(columns) || !definition.fields.every(field => columns.indexOf(field.name) >= 0)) throw new Error(`${definition.key}: the editable default view is incomplete.`);
      if (definition.ownItems && fields.get('Author')?.Indexed !== true) throw new Error(`${definition.key}: Author index is missing.`);
    };
    for (let index = 0; index < required.length; index += 4) {
      await Promise.all(required.slice(index, index + 4).map(verifyList));
    }
  };
  const verifyManifest = async (skip?: ListKey, inventory?: readonly JsonObject[]): Promise<void> => {
    const rows = inventory || await setupRows();
    if (rows.length !== COUNTS.setupSeeds) throw new Error(`Setup: expected exactly ${COUNTS.setupSeeds} operational records, found ${rows.length}.`);
    for (const row of rows) identity(row);
    const keySet = new Set(rows.map(row => string(row.RecordKey, 'Setup.RecordKey')));
    if (keySet.size !== rows.length || !keySet.has('coordinator')) throw new Error('Setup: operational keys are missing or duplicated.');
    for (const definition of SCHEMA) {
      const matches = rows.filter(row => row.RecordKey === `manifest-${definition.key}` && row.EntryKind === 'ListManifest');
      if (matches.length !== 1 || matches[0].OwnedListKey !== definition.key || (definition.key !== skip && id(matches[0].OwnedListId) !== listIds.get(definition.key))) throw new Error(`${definition.key}: the owned-list GUID does not match its setup manifest.`);
    }
    if (!skip) repository.bindLists?.(listIds);
  };
  const inspectState = async (inspectSignal?: AbortSignal): Promise<SetupProgress> => {
    signal = inspectSignal;
    try {
      abort(signal);
      const rights = await checkWeb();
      const lists = await listCollection();
      listIds.clear();
      for (const definition of SCHEMA) findList(definition, lists);
      if (!listIds.has('Setup')) {
        if (listIds.size) throw new Error(`${schemaFor('Setup').title} is missing or inaccessible on ${web.title}. Other lists survive. Restore the original setup list before continuing.`);
        const allowed = rights && await owner();
        return { state: allowed ? 'consent' : 'blocked', stage: 'Awaiting explicit setup consent', completed: 0, total: TOTAL, message: allowed ? SAMPLE_DISCLOSURE : 'Ask a site owner with Manage Lists, Add and Edit Items to provision this web.' };
      }
      const setupFields = await fieldCollection(schemaFor('Setup'));
      for (const field of schemaFor('Setup').fields) if (!setupFields.has(field.name)) {
        const setup = findList(schemaFor('Setup'), lists);
        if (listIds.size > 1 || setup?.ItemCount !== 0) throw new Error(`Setup.${field.name} is missing from an established setup store. A reviewed schema repair is required; automatic provisioning is blocked.`);
        const allowed = rights && await owner();
        return { state: allowed ? 'consent' : 'blocked', stage: 'Partial setup; consent required to resume', completed: 0, total: TOTAL };
      }
      const current = await coordinatorRead();
      if (!current) {
        if (listIds.size > 1 || findList(schemaFor('Setup'), lists)?.ItemCount !== 0) throw new Error('The original Setup coordinator is missing or inaccessible. Restore it before continuing.');
        const allowed = rights && await owner();
        return { state: allowed ? 'consent' : 'blocked', stage: 'Setup coordinator not created', completed: 0, total: TOTAL };
      }
      identity(current);
      if (current.State === 'Ready') {
        const manifests = await setupRows();
        const unavailable = SCHEMA.filter(def => !listIds.has(def.key) || manifests.some(row =>
          row.OwnedListKey === def.key && id(row.OwnedListId) !== listIds.get(def.key)));
        if (unavailable.length === 1 && canRebuildEmpty(unavailable[0].key) && rights && await owner()) {
          const definition = unavailable[0];
          const manifest = manifests.find(row => row.RecordKey === `manifest-${definition.key}`);
          const originalId = id(manifest?.OwnedListId);
          const partial = findList(definition, lists);
          if (!partial || (String(partial.Description).split('\n').includes(`Replacement:${originalId}`) && partial.ItemCount === 0)) {
            await verifyManifest(definition.key, manifests);
            return { state: 'failed', stage: 'Restore the original list first', completed: 0, total: TOTAL,
              message: `${definition.title} is missing, inaccessible or awaiting repair on ${web.title}. Check permissions first.`,
              repair: { list: definition.key, originalId } };
          }
        }
        await verifySchema(lists);
        await verifyManifest(undefined, manifests);
        if (current.Stage === EMPTY_STAGE && current.ExpectedCount === EMPTY_TOTAL) {
          const empty = SCHEMA.every(def => def.key === 'Setup' || findList(def, lists)?.ItemCount === 0);
          if (empty) return { state: 'empty', stage: EMPTY_STAGE, completed: EMPTY_TOTAL, total: EMPTY_TOTAL, canGenerate: rights && await owner() };
        }
        return { state: 'ready', stage: 'Verified SharePoint installation', completed: TOTAL, total: TOTAL };
      }
      if (current.RunId && Date.parse(string(current.LeaseExpiresAt, 'Lease expiry')) + 2000 > api.now()) return { state: 'running', stage: typeof current.Stage === 'string' ? current.Stage : 'Another tab is provisioning', completed: typeof current.CompletedCount === 'number' ? current.CompletedCount : 0, total: TOTAL, message: 'Another initializer holds the current setup lease.' };
      for (const row of await setupRows()) {
        identity(row);
        if (row.EntryKind === 'ListManifest' && listIds.get(row.OwnedListKey as ListKey) !== id(row.OwnedListId)) throw new Error(`${row.OwnedListKey}: restore the original registered list before resuming.`);
      }
      const allowed = rights && await owner();
      return { state: allowed ? 'consent' : 'blocked', resumeEdition: current.ExpectedCount === TOTAL, stage: 'Partial setup; explicit consent required to resume', completed: 0, total: TOTAL, message: typeof current.LastError === 'string' ? current.LastError : undefined };
    } catch (error) {
      abort(signal);
      return { state: 'failed', stage: 'Inspection failed; no data was changed', completed: 0, total: TOTAL, message: error instanceof Error ? error.message : String(error) };
    }
  };
  const inspect = (inspectSignal?: AbortSignal): Promise<SetupProgress> => running
    ? Promise.resolve({ state: 'running', stage, completed: completed.size, total: TOTAL })
    : inspectState(inspectSignal);
  const seedBody = (seed: SeedRecord, existing: ReadonlyMap<string, JsonObject>): Record<string, FieldValue> => {
    const values: Record<string, FieldValue> = {};
    for (const [name, value] of Object.entries(seed.values)) {
      if (isReference(value)) {
        const parent = existing.get(`${value.list}:${value.key}`);
        if (!parent) throw new Error(`${seed.list}.${name}: missing seed parent ${value.list}/${value.key}.`);
        values[name] = number(parent.Id, 'Seed parent ID');
      } else values[name] = value;
    }
    const validated = validateValues(seed.list, values, web.timeZone);
    const body: Record<string, FieldValue> = { RecordKey: seed.key, Title: seed.title };
    for (const field of schemaFor(seed.list).fields) if (field.name !== 'RecordKey') {
      const value = validated[field.name];
      body[field.type === 'Lookup' ? `${field.name}Id` : field.name] = field.type === 'DateTime' && field.dateOnly && typeof value === 'string' ? localTimeToUtc(`${value}T12:00`, web.timeZone) : value;
    }
    return body;
  };
  const start = async (onProgress: (progress: SetupProgress) => void, startSignal?: AbortSignal, samples = false): Promise<void> => {
    if (running) throw new Error('This initializer is already provisioning.');
    planned = samples ? TOTAL : EMPTY_TOTAL;
    setRunning(true);
    signal = startSignal; notify = onProgress; setLost(undefined); setCoordinator(undefined); completed.clear(); heartbeatWork = Promise.resolve();
    let acquired = false;
    try {
      const initial = await inspectState(startSignal);
      if (initial.state === 'ready') { onProgress(initial); return; }
      if (initial.resumeEdition && !samples) throw new Error('This edition is partially provisioned. Review the same sample batch before resuming.');
      const addingEdition = initial.state === 'empty' && initial.canGenerate === true && samples;
      if (initial.state !== 'consent' && !addingEdition) throw new Error(initial.message || `Cannot provision while setup state is ${initial.state}.`);
      setRunId(crypto.randomUUID());
      setStage('Checking current-web permissions');
      await checkWeb();
      const setup = schemaFor('Setup');
      setStage('Bootstrapping the owned setup store');
      await ensureList(setup, true);
      for (const field of setup.fields) await ensureField(setup, field, true);
      await configureView(setup, true);
      acquired = await acquire(addingEdition);
      if (!acquired) {
        await verifySchema(); await verifyManifest();
        onProgress({ state: 'checking', stage: 'Another run completed setup. Checking its configuration.', completed: 0, total: 0 });
        return;
      }
      setStage('Creating and verifying list shells');
      for (const definition of SCHEMA.filter(value => value.key !== 'Setup')) await ensureList(definition);
      setStage('Configuring typed fields and lookup relationships');
      for (const definition of SCHEMA.filter(value => value.key !== 'Setup')) {
        const existingFields = await fieldCollection(definition);
        for (const field of definition.fields) {
          const existingField = existingFields.get(field.name);
          if (!existingField) await ensureField(definition, field);
          else {
            fieldCompatible(definition, field, existingField);
            mark(`field:${definition.key}:${field.name}`);
            if (field.indexed) mark(`index:${definition.key}:${field.name}`);
          }
        }
        await configureView(definition);
      }
      setStage('Recording owned-list GUID manifests');
      const manifests = await setupRows();
      for (const definition of SCHEMA) {
        const key = `manifest-${definition.key}`;
        let rows: readonly JsonObject[] = manifests.filter(row => row.RecordKey === key);
        if (!rows.length) {
          await write(paths('Setup', '/items'), { RecordKey: key, Title: definition.title, EntryKind: 'ListManifest', ...common(), OwnedListKey: definition.key, OwnedListId: listIds.get(definition.key) }, undefined, false, async () => (await api.collection(paths('Setup', `/items?$filter=RecordKey eq ${query(quote(key))}&$top=2`), signal)).length === 1);
          rows = await api.collection(paths('Setup', `/items?$filter=RecordKey eq ${query(quote(key))}&$top=2`), signal);
        }
        if (rows.length !== 1 || id(rows[0].OwnedListId) !== listIds.get(definition.key)) throw new Error(`${definition.key}: conflicting GUID manifest.`);
        identity(rows[0]); mark(`setup:${key}`);
      }
      if (!samples) {
        setStage('Verifying the list foundation without generating samples');
        await verifySchema();
        await verifyManifest();
        await stopHeartbeat();
        if (completed.size !== EMPTY_TOTAL) throw new Error('Incomplete setup verification. Check the installation again.');
        await coordinatorWrite({ State: 'Ready', Stage: EMPTY_STAGE, CompletedCount: EMPTY_TOTAL, ExpectedCount: EMPTY_TOTAL, RunId: null, LeaseExpiresAt: null, HeartbeatAt: null, LastError: null }, true);
        setRunId(undefined);
        setStage(EMPTY_STAGE);
        return;
      }
      setStage('Creating only missing approved fictional sample records');
      const seeds = createSeeds(web.timeZone);
      const existing = new Map<string, JsonObject>();
      for (const definition of SCHEMA.filter(value => value.key !== 'Setup' && value.seedCount > 0)) {
        const rows = await api.collection(paths(definition.key, '/items?$top=500'), signal);
        for (const row of rows) {
          const key = `${definition.key}:${string(row.RecordKey, 'Seed RecordKey')}`;
          if (existing.has(key)) throw new Error(`${definition.key}: duplicate key ${key}.`);
          existing.set(key, row);
        }
      }
      const pending = seeds.slice();
      while (pending.length) {
        const ready = pending.findIndex(seed => Object.values(seed.values).every(value => !isReference(value) || existing.has(`${value.list}:${value.key}`)));
        if (ready < 0) throw new Error('The approved seed dependency graph contains a cycle or missing parent.');
        const seed = pending[ready];
        pending.splice(ready, 1);
        const stable = `${seed.list}:${seed.key}`;
        if (!existing.has(stable)) {
          const readCreated = (): Promise<readonly JsonObject[]> => api.collection(paths(seed.list, `/items?$filter=RecordKey eq ${query(quote(seed.key))}&$top=2`), signal);
          await write(paths(seed.list, '/items'), seedBody(seed, existing), undefined, false, async () => {
            const found = await readCreated();
            if (found.length > 1) throw new Error(`${stable}: duplicate seed key.`);
            return found.length === 1;
          });
          const rows = await readCreated();
          if (rows.length !== 1) throw new Error(`${stable}: the inserted seed could not be read back uniquely.`);
          existing.set(stable, rows[0]);
        }
        mark(`seed:${stable}`);
      }
      setStage('Verifying actual schema, seeds and live relationships');
      await verifySchema();
      await verifyManifest();
      const fresh = await repository.readMany(SCHEMA.filter(definition => definition.key !== 'Setup').map(definition => definition.key), signal);
      for (const definition of SCHEMA.filter(value => value.key !== 'Setup')) {
        const rows = fresh[definition.key]?.items;
        if (!rows) throw new Error(`${definition.key}: missing fresh verification read.`);
        for (const seed of seeds.filter(value => value.list === definition.key)) {
          const row = rows.find(value => value.key === seed.key);
          if (!row) throw new Error(`${definition.key}/${seed.key}: a required baseline seed is missing.`);
          for (const [name, reference] of Object.entries(seed.values)) if (isReference(reference)) {
            const parent = fresh[reference.list]?.items.find(value => value.key === reference.key);
            if (!parent || row.values[name] !== parent.id) throw new Error(`${definition.key}/${seed.key}: ${name} no longer points to its approved stable parent. Existing edits were preserved; review before resuming.`);
          }
        }
        if (rows.length < definition.seedCount) throw new Error(`${definition.key}: fewer rows than the approved initial baseline.`);
      }
      await stopHeartbeat();
      if (completed.size !== TOTAL) throw new Error(`Verified operation count ${completed.size} does not match planned ${TOTAL}.`);
      await coordinatorWrite({ State: 'Ready', Stage: 'Verified live SharePoint data', CompletedCount: TOTAL, ExpectedCount: TOTAL, RunId: null, LeaseExpiresAt: null, HeartbeatAt: null, LastError: null }, true);
      setRunId(undefined);
      setStage('Verified live SharePoint data'); emit('ready');
    } catch (error) {
      await stopHeartbeat();
      const message = error instanceof Error ? error.message : String(error);
      if (acquired && !lost && runId && !signal?.aborted) {
        try { await coordinatorWrite({ State: 'Failed', Stage: stage, LastError: message.slice(0, 60000), RunId: null, LeaseExpiresAt: null, HeartbeatAt: null }, true); } catch { /* Never clear a lease that this run no longer owns. */ }
      }
      emit('failed', message);
      throw error;
    } finally {
      await stopHeartbeat();
      setRunning(false); setRunId(undefined);
    }
  };
  const repair = async (list: ListKey, originalId: string, repairSignal?: AbortSignal): Promise<void> => {
    if (running || !canRebuildEmpty(list)) throw new Error('Restore the original list. Empty replacement is not safe here.');
    setRunning(true);
    signal = repairSignal;
    notify = () => undefined;
    try {
      const plan = await inspectState(signal);
      if (plan.repair?.list !== list || plan.repair.originalId !== originalId) throw new Error('The reviewed repair changed. Check the installation again.');
      const definition = schemaFor(list);
      const marker = `Replacement:${originalId}`;
      await verifySchema(undefined, list);
      await withItemWriteLease(api, web, list, async verifyLease => {
        repairGuard = verifyLease;
        await checkWeb();
        if (!await owner()) throw new Error('Only a verified site owner may repair a list.');
        const current = await coordinatorRead();
        if (!current || current.State !== 'Ready' || current.RunId) throw new Error('Setup is no longer Ready. Check again.');
        identity(current);
        await verifyManifest(list);
        const registered = (await setupRows()).find(row => row.RecordKey === `manifest-${list}`);
        if (!registered || id(registered.OwnedListId) !== originalId) throw new Error('The original list registration changed. Check again.');
        await ensureList(definition, false, marker);
        const createdId = listIds.get(list);
        if (!createdId || createdId === originalId) throw new Error('Restore detected. Check again.');
        for (const field of definition.fields) await ensureField(definition, field);
        await configureView(definition);
        await verifySchema();
        await verifyManifest(list);
        await verifyLease();
        const row = (await setupRows()).find(item => item.RecordKey === `manifest-${list}`);
        if (!row || row.RunId !== registered.RunId || id(row.OwnedListId) !== originalId || listIds.get(list) !== createdId) throw new Error('The repair lease or list identity changed. Review before retrying.');
        await api.post(paths('Setup', `/items(${number(row.Id, 'Manifest ID')})`), { OwnedListId: createdId }, signal, { 'IF-MATCH': etag(row), 'X-HTTP-Method': 'MERGE' });
        await verifyManifest();
      });
    } finally { repairGuard = undefined; setRunning(false); }
  };
  return { inspect, start, repair };
}
