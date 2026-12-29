import { FieldValue, Item, ItemValues, ListKey, ReadResult } from '../core/contracts';
import { FieldDefinition, schemaFor } from './schema';

export function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}
export function localTimeToUtc(value: string, timeZone: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value) || !validDate(value.slice(0, 10))) throw new Error(`Invalid local date/time: ${value}`);
  const wanted = Date.parse(`${value.length === 16 ? `${value}:00` : value}Z`);
  if (!Number.isFinite(wanted)) throw new Error(`Invalid local date/time: ${value}`);
  const format = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const wall = (instant: number): number => {
    const parts = format.formatToParts(new Date(instant));
    const part = (type: string): string => {
      const found = parts.find(entry => entry.type === type);
      if (!found) throw new Error(`Cannot resolve ${type} in time zone ${timeZone}.`);
      return found.value;
    };
    return Date.parse(`${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}:${part('second')}Z`);
  };
  const candidates = new Set<number>();
  for (let hours = -48; hours <= 48; hours += 6) {
    const sample = wanted + hours * 3600000;
    const candidate = wanted - (wall(sample) - sample);
    if (wall(candidate) === wanted) candidates.add(candidate);
  }
  if (candidates.size !== 1) throw new Error(`Local time ${value} is missing or ambiguous in ${timeZone}; choose an explicit UTC instant.`);
  const instant = Array.from(candidates)[0];
  return new Date(instant).toISOString();
}
export function dateInZone(value: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value));
  const part = (type: string): string => {
    const found = parts.find(entry => entry.type === type);
    if (!found) throw new Error(`Invalid date: ${value}`);
    return found.value;
  };
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function coerce(field: FieldDefinition, value: unknown, timeZone: string): FieldValue {
  if (value === undefined || value === null || value === '') {
    if (field.required) throw new Error(`${field.name} is required.`);
    return null;
  }
  switch (field.type) {
    case 'Text':
    case 'Note':
    case 'Choice': {
      if (typeof value !== 'string' || !value.trim() || value.length > (field.maxLength || 63999)) throw new Error(`${field.name} must be nonempty text of at most ${field.maxLength || 63999} characters.`);
      if (field.choices && field.choices.indexOf(value) < 0) throw new Error(`${field.name} has an unsupported choice: ${value}.`);
      return value;
    }
    case 'Number':
    case 'Currency':
    case 'Lookup':
    case 'User': {
      const result = typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value) ? Number(value) : value;
      if (typeof result !== 'number' || !Number.isFinite(result)) throw new Error(`${field.name} must be a finite number.`);
      const precision = field.type === 'Lookup' || field.type === 'User' ? 0 : field.decimals || 0;
      if (!Number.isSafeInteger(Math.round(result * Math.pow(10, precision)))) throw new Error(`${field.name} exceeds safe numeric precision.`);
      if (Math.abs(result * Math.pow(10, precision) - Math.round(result * Math.pow(10, precision))) > 0.000001) throw new Error(`${field.name} allows ${precision} decimal places.`);
      if ((field.type === 'Lookup' || field.type === 'User') && (!Number.isSafeInteger(result) || result <= 0)) throw new Error(`${field.name} must reference a positive SharePoint item ID.`);
      if (result < 0) throw new Error(`${field.name} cannot be negative.`);
      return result;
    }
    case 'Boolean':
      if (value === true || value === false) return value;
      if (value === 'true') return true;
      if (value === 'false') return false;
      throw new Error(`${field.name} must be true or false.`);
    case 'DateTime': {
      if (typeof value !== 'string') throw new Error(`${field.name} must be a date.`);
      if (field.dateOnly && validDate(value)) return value;
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,7})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value)) || !validDate(value.slice(0, 10))) throw new Error(`${field.name} must be a valid ISO date${field.dateOnly ? '' : ' with UTC offset'}.`);
      return field.dateOnly ? dateInZone(value, timeZone) : new Date(value).toISOString();
    }
  }
}
export function validateValues(list: ListKey, values: ItemValues, timeZone: string): ItemValues {
  const definition = schemaFor(list);
  const output: Record<string, FieldValue> = {};
  for (const name of Object.keys(values)) if (!definition.fields.some(field => field.name === name && name !== 'RecordKey')) throw new Error(`${list}: unknown field ${name}.`);
  for (const field of definition.fields) if (field.name !== 'RecordKey') output[field.name] = coerce(field, values[field.name], timeZone);
  const fail = (message: string): never => { throw new Error(`${list}: ${message}`); };
  if (list === 'ReturnSnapshots' && Number(output.MatchedCount) > Number(output.ReceivedCount)) fail('MatchedCount cannot exceed ReceivedCount.');
  if (list === 'EquipmentIssues' && (String(output.AssetLabel) !== String(output.AssetLabel).trim() || String(output.Detail) !== String(output.Detail).trim())) fail('Trim the asset label and detail before saving.');
  if ((list === 'Events' || list === 'Rota') && String(output.StartsAt) >= String(output.EndsAt)) fail('The start must precede the end.');
  if (list === 'Dining' && (Number(output.OpensMinute) >= Number(output.ClosesMinute) || Number(output.ClosesMinute) > 1439)) fail('Opening/closing minutes must be ordered within 0..1439.');
  if (list === 'EmployeeSamples' && output.IsIllustrative !== true) fail('Employee records must be explicitly fictional illustrative samples.');
  if (list === 'PayStatements' && (String(output.PeriodStart) > String(output.PeriodEnd) || Number(output.Tax) + Number(output.Benefits) > Number(output.Regular) + Number(output.Allowances))) fail('Invalid period or deductions exceed earnings.');
  if (list === 'Settings' && (String(output.PlanningStart) > String(output.PlanningEnd) || String(output.EditionDate) < String(output.PlanningStart) || String(output.EditionDate) > String(output.PlanningEnd))) fail('Edition/planning dates do not reconcile.');
  if (list === 'LeavePlans' && (String(output.StartDate) > String(output.EndDate) || weekdayCount(String(output.StartDate), String(output.EndDate)) === 0)) fail('Choose an ordered range containing a weekday.');
  if (list === 'UserSelections') {
    const target = { ToolPin: 'Tool', Reading: 'Article', Agenda: 'Event', NoticeRead: 'Notice' }[String(output.Kind)];
    if (!target || !output[target] || ['Tool', 'Article', 'Event', 'Notice'].filter(name => output[name] !== null).length !== 1) fail('Exactly one target must match the selection kind.');
  }
  if (list === 'Setup') {
    const fields = output.EntryKind === 'Coordinator' ? ['State', 'ConsentedAt', 'ConsentedBy'] : ['OwnedListKey', 'OwnedListId'];
    for (const name of fields) if (output[name] === null) fail(`${name} is required for ${String(output.EntryKind)}.`);
    const coordinatorFields = ['State', 'Stage', 'CompletedCount', 'ExpectedCount', 'LastError', 'ConsentedAt', 'ConsentedBy'];
    if (output.EntryKind === 'ListManifest' && coordinatorFields.some(name => output[name] !== null)) fail('Manifest rows must not carry coordinator state or consent fields.');
    if (output.EntryKind === 'Coordinator' && (output.OwnedListKey !== null || output.OwnedListId !== null)) fail('Coordinator rows must not carry manifest fields.');
    if (Boolean(output.RunId) !== Boolean(output.LeaseExpiresAt) || Boolean(output.RunId) !== Boolean(output.HeartbeatAt)) fail('Run ID, lease expiry and heartbeat must be populated or cleared together.');
    if (output.RunId && ((output.EntryKind === 'Coordinator' && output.State !== 'Provisioning') || String(output.LeaseExpiresAt) <= String(output.HeartbeatAt))) fail('An active lease requires a valid owner state and an expiry after the heartbeat.');
    if (output.CompletedCount !== null && output.ExpectedCount !== null && Number(output.CompletedCount) > Number(output.ExpectedCount)) fail('Completed operations exceed the expected count.');
  }
  for (const name of ['CompanyTimeZone', 'TimeZoneId']) if (typeof output[name] === 'string') new Intl.DateTimeFormat('en-US', { timeZone: output[name] }).format(new Date(0));
  if (output.CurrencyCode !== undefined && output.CurrencyCode !== 'USD') fail('This schema uses USD currency fields (SharePoint locale 1033); another currency requires reviewed schema configuration.');
  if (output.Symbol !== undefined && !/^[A-Z][A-Z0-9.-]{0,14}$/.test(String(output.Symbol))) fail('Invalid market symbol.');
  if (output.ImageAsset && ['depot-news-1.webp', 'depot-news-4.webp', 'depot-news-5.webp'].indexOf(String(output.ImageAsset)) < 0) fail('Unknown packaged editorial image.');
  for (const name of ['Route', 'RelatedRoute']) if (output[name] && !isKnownRoute(String(output[name]))) fail(`${name} is not a registered application route.`);
  return output;
}
export function isKnownRoute(value: string): boolean {
  return ['home', 'company', 'depots', 'manual', 'returns', 'handover', 'rota', 'notice', 'equipment', 'return-control', 'yard-bulletin', 'my-tools', 'newsroom', 'news-reports', 'news-bulletins', 'ceo-letter', 'events', 'events-week-one', 'events-week-two', 'events-later', 'lunch', 'hr', 'leave', 'pay-benefits', 'my-pay', 'share-price', 'people', 'person-1', 'person-2', 'help', 'desk-1', 'desk-2', 'profile', 'preferences', 'north-brief', 'quay-brief', 'counter-roundtable', 'relief-induction', 'count-in', 'printer-hour', 'allowance-desk', 'handover-lab', 'vendor-window', 'case-library', 'close-board', 'slip-north', 'slip-quay'].indexOf(value) >= 0 ||
    /^news-(early-crew|locker-list|case-tags|opening-tally|access-note|print-margin|relief-claim|shift-pocket|rota-codes|label-drawer|mentor-desk|invitation-copy)$/.test(value) ||
    /^match-(lc-184|lc-219|lc-205|qc-071|qc-084)$/.test(value);
}
export function weekdayCount(start: string, end: string): number {
  if (!validDate(start) || !validDate(end) || start > end) throw new Error('Invalid weekday date range.');
  const days = (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000;
  if (days > 3660) throw new Error('The planning range is too large.');
  let count = 0;
  for (let index = 0; index <= days; index++) {
    const day = new Date(Date.parse(`${start}T00:00:00Z`) + index * 86400000).getUTCDay();
    if (day > 0 && day < 6) count++;
  }
  return count;
}

export function validateRelationships(data: Readonly<Partial<Record<ListKey, ReadResult>>>): void {
  const records = (list: ListKey): readonly Item[] => data[list]?.items || [];
  const fail = (list: ListKey, message: string): never => { throw new Error(`${list}: ${message} Review the Depot Dispatch source list.`); };
  for (const definition of Object.keys(data)) {
    const list = schemaForName(definition);
    for (const item of records(list)) for (const field of schemaFor(list).fields) {
      if (field.lookup && data[field.lookup] && item.values[field.name] !== null && !records(field.lookup).some(parent => parent.id === item.values[field.name])) fail(list, `${item.key} has a missing ${field.name} relationship.`);
    }
  }
  if (data.Depots && records('Depots').filter(item => item.values.IsDefault === true).length !== 1) fail('Depots', 'Exactly one default depot is required.');
  for (const depot of records('Depots')) for (const key of ['ReturnOrders', 'Dining', 'ReturnSnapshots']) {
    const list = schemaForName(key);
    if (data[list] && records(list).filter(item => item.values.Depot === depot.id).length !== 1) fail(list, `${depot.title} requires exactly one current record.`);
  }
  for (const item of records('ReturnOrders').concat(records('Notices'))) {
    const owner = records('Contacts').find(contact => contact.id === item.values.OwnerContact);
    if (owner && owner.values.Depot !== item.values.Depot) fail('Contacts', `${item.key} owner belongs to another depot.`);
  }
  if (data.ReturnExceptions) for (const snapshot of records('ReturnSnapshots')) {
    const exceptions = records('ReturnExceptions').filter(item => item.values.Snapshot === snapshot.id);
    if (exceptions.length !== Number(snapshot.values.ReceivedCount) - Number(snapshot.values.MatchedCount)) fail('ReturnExceptions', `${snapshot.key} exceptions do not reconcile with the opening gap.`);
  }
  if (data.ReceiptCandidates) for (const exception of records('ReturnExceptions')) {
    const candidates = records('ReceiptCandidates').filter(item => item.values.Exception === exception.id);
    if (candidates.filter(candidate => candidate.values.CaseLabel === exception.values.CaseLabel && candidate.values.LoanReference === exception.values.LoanReference).length !== 1) fail('ReceiptCandidates', `${exception.key} needs one unambiguous exact case/loan match.`);
  }
  for (const match of records('HandoverMatches')) {
    const exception = records('ReturnExceptions').find(item => item.id === match.values.Exception);
    const candidate = records('ReceiptCandidates').find(item => item.id === match.values.Candidate);
    if (exception && candidate && (candidate.values.Exception !== exception.id || candidate.values.CaseLabel !== exception.values.CaseLabel || candidate.values.LoanReference !== exception.values.LoanReference)) fail('HandoverMatches', `${match.key} no longer matches both source identifiers.`);
  }
  const unique = (list: ListKey, key: (item: Item) => string): void => {
    const seen = new Set<string>();
    for (const item of records(list)) {
      const value = key(item);
      if (seen.has(value)) fail(list, `Duplicate business relationship ${value}.`);
      seen.add(value);
    }
  };
  unique('Menus', item => `${String(item.values.DiningService)}/${String(item.values.MenuDate)}`);
  unique('ShareCloses', item => `${String(item.values.Symbol)}/${String(item.values.CloseDate)}`);
  unique('HandoverMatches', item => `${item.authorId}/${String(item.values.Exception)}`);
  unique('UserPreferences', item => String(item.authorId));
  unique('UserSelections', item => `${item.authorId}/${String(item.values.Kind)}/${String(item.values.Tool ?? item.values.Article ?? item.values.Event ?? item.values.Notice)}/${item.values.Kind === 'NoticeRead' ? item.key : ''}`);
  const settings = records('Settings')[0];
  if (data.Settings && records('Settings').length !== 1) fail('Settings', 'Exactly one edition settings record is required.');
  for (const plan of records('LeavePlans')) {
    const start = String(plan.values.StartDate), end = String(plan.values.EndDate);
    if (settings && (start < String(settings.values.PlanningStart) || end > String(settings.values.PlanningEnd))) fail('LeavePlans', 'A saved plan is outside the configured planning period.');
    if (records('LeavePlans').some(other => other.id !== plan.id && other.authorId === plan.authorId && String(other.values.StartDate) <= end && String(other.values.EndDate) >= start)) fail('LeavePlans', 'Saved plans overlap.');
  }
  for (const employee of records('EmployeeSamples')) {
    const plans = records('LeavePlans').filter(item => item.values.EmployeeSample === employee.id);
    const authors = new Set(plans.map(item => item.authorId));
    for (const author of authors) if (plans.filter(item => item.authorId === author).reduce((sum, item) => sum + weekdayCount(String(item.values.StartDate), String(item.values.EndDate)), 0) > Number(employee.values.AvailableLeaveDays)) fail('LeavePlans', 'Own planned weekdays exceed the illustrative balance.');
  }
}
function schemaForName(name: string): ListKey {
  // Resolve untrusted property names without asserting that arbitrary text is a ListKey.
  const keys: readonly ListKey[] = ['Settings', 'Depots', 'Contacts', 'ReturnOrders', 'Rota', 'Notices', 'ReturnSnapshots', 'ReturnExceptions', 'ReceiptCandidates', 'HandoverMatches', 'EquipmentIssues', 'Articles', 'ArticleSections', 'Events', 'Tools', 'Dining', 'Menus', 'EmployeeSamples', 'PayStatements', 'ServiceDesks', 'UserPreferences', 'UserSelections', 'LeavePlans', 'HelpNotes', 'PreparedSlips', 'ShareCloses', 'Setup'];
  const key = keys.find(value => value === name);
  if (!key) throw new Error(`Unknown source list ${name}.`);
  return key;
}
