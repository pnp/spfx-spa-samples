import { ListKey } from '../core/contracts';

export const APP_ID = 'f5fdf368-7d1d-40a2-a7ba-ed79a959f3ba';
export const SCHEMA_VERSION = 1;
export const SEED_VERSION = 1;
export const OWNERSHIP_MARKER = `DepotDispatch:${APP_ID}`;

export type FieldKind = 'Text' | 'Note' | 'Number' | 'Currency' | 'Boolean' | 'DateTime' | 'Choice' | 'Lookup' | 'User';
export interface FieldDefinition {
  readonly name: string;
  readonly type: FieldKind;
  readonly required: boolean;
  readonly indexed?: boolean;
  readonly unique?: boolean;
  readonly maxLength?: number;
  readonly decimals?: number;
  readonly dateOnly?: boolean;
  readonly choices?: readonly string[];
  readonly lookup?: ListKey;
  readonly description: string;
}
export interface ListDefinition {
  readonly key: ListKey;
  readonly title: string;
  readonly url: string;
  readonly fields: readonly FieldDefinition[];
  readonly ownItems: boolean;
  readonly seedCount: number;
}

const field = (name: string, type: FieldKind, options: Partial<Omit<FieldDefinition, 'name' | 'type'>> = {}): FieldDefinition =>
  ({ name, type, required: true, description: `${name.replace(/([a-z])([A-Z])/g, '$1 $2')}. Editable Depot Dispatch source data.`, ...options });
const t = (name: string, options: Partial<FieldDefinition> = {}): FieldDefinition => field(name, 'Text', { maxLength: 255, ...options });
const m = (name: string, required = true, maxLength = 63999): FieldDefinition => field(name, 'Note', { required, maxLength });
const n = (name: string, indexed = false, decimals = 0): FieldDefinition => field(name, 'Number', { indexed, decimals });
const d = (name: string, dateOnly = true, indexed = false): FieldDefinition => field(name, 'DateTime', { dateOnly, indexed });
// SharePoint requires an index on every lookup that enforces Restrict deletion.
// Twelve additional lookup indexes correct the plan's original 69-index estimate.
const l = (name: string, lookup: ListKey, _indexed = false, required = true): FieldDefinition => field(name, 'Lookup', { lookup, indexed: true, required });
const c = (name: string, choices: readonly string[], required = true, indexed = false): FieldDefinition => field(name, 'Choice', { choices, required, indexed });
const b = (name: string): FieldDefinition => field(name, 'Boolean');
const money = (name: string): FieldDefinition => field(name, 'Currency', { decimals: 2, description: `${name}: actual major-unit USD amount, two decimal places. Illustrative, not actual payroll or a market feed.` });
const keyField = t('RecordKey', { unique: true, indexed: true, description: 'Stable application key. Required and unique; do not rename.' });
const own: readonly ListKey[] = ['HandoverMatches', 'EquipmentIssues', 'UserPreferences', 'UserSelections', 'LeavePlans', 'HelpNotes', 'PreparedSlips'];
const list = (key: ListKey, seedCount: number, fields: readonly FieldDefinition[]): ListDefinition => ({
  key, title: `Depot Dispatch - ${key.replace(/([a-z])([A-Z])/g, '$1 $2')}`, url: `Lists/DD${key}`,
  fields: [own.includes(key) ? { ...keyField, unique: false, description: 'Stable author-scoped key. App writes are serialized through the setup manifest; do not rename.' } : keyField, ...fields],
  ownItems: own.indexOf(key) >= 0, seedCount
});

export const SCHEMA: readonly ListDefinition[] = [
  list('Settings', 1, [d('EditionDate'), d('PlanningStart'), d('PlanningEnd'), t('CompanyTimeZone'), t('CurrencyCode'), m('HrIntro'), m('CoverGuidance'), m('PayIntro'), m('PayCopy'), m('BenefitsCopy'), d('PayrollDate'), d('PayrollCutoff', false), m('ToolIntro'), m('HelpIntro')]),
  list('Depots', 2, [t('Code', { indexed: true, unique: true }), t('Desk'), t('TimeZoneId'), c('DrawingKind', ['NorthYard', 'QuayPlan']), b('IsDefault')]),
  list('Contacts', 2, [l('Depot', 'Depots', true), t('Role'), t('Team'), t('DeskHours'), t('Skills'), m('Biography'), m('Bring'), l('RelatedEvent', 'Events', false, false)]),
  list('ReturnOrders', 2, [l('Depot', 'Depots', true), t('Edition'), t('PreviousPoint'), t('ReturnPoint'), d('EffectiveDate'), l('OwnerContact', 'Contacts'), m('CounterInstructions')]),
  list('Rota', 6, [l('EmployeeSample', 'EmployeeSamples', true), l('Depot', 'Depots', true), d('StartsAt', false, true), d('EndsAt', false), t('Duty')]),
  list('Notices', 4, [l('Depot', 'Depots', true), c('Kind', ['DepotNews', 'Access'], true, true), d('PublishedOn', true, true), t('Edition'), m('Lead'), m('Body', false), l('OwnerContact', 'Contacts'), l('RelatedEvent', 'Events', false, false)]),
  list('ReturnSnapshots', 2, [l('Depot', 'Depots', true), d('CapturedAt', false, true), n('ReceivedCount'), n('MatchedCount')]),
  list('ReturnExceptions', 5, [l('Snapshot', 'ReturnSnapshots', true), t('CaseLabel', { indexed: true }), t('LoanReference'), t('ReceivingCounter'), m('Reason')]),
  list('ReceiptCandidates', 15, [l('Exception', 'ReturnExceptions', true), t('ReceiptReference'), t('CaseLabel'), t('LoanReference')]),
  list('HandoverMatches', 0, [l('Exception', 'ReturnExceptions', true), l('Candidate', 'ReceiptCandidates')]),
  list('EquipmentIssues', 0, [l('Depot', 'Depots', true), t('AssetLabel', { maxLength: 50 }), m('Detail', true, 750)]),
  list('Articles', 14, [c('Kind', ['Feature', 'Bulletin', 'Leadership', 'Manual'], true, true), d('PublishedOn', true, true), t('Topic'), t('AuthorName'), m('Deck'), m('Quote', false), t('Edition', { required: false }), t('ImageAsset', { required: false }), t('ImageAlt', { required: false }), t('ImageCaption', { required: false }), t('RelatedRoute', { required: false }), t('RelatedLabel', { required: false }), n('SortOrder')]),
  list('ArticleSections', 20, [l('Article', 'Articles', true), n('SortOrder', true), c('SectionKind', ['Paragraph', 'Section', 'OrderedList']), m('Body')]),
  list('Events', 11, [l('Depot', 'Depots', true, false), d('StartsAt', false, true), d('EndsAt', false), t('TimeZoneId'), t('Location'), t('OwnerName'), m('Lead'), m('Agenda'), c('AgendaFormat', ['Paragraph', 'OrderedList']), m('Bring', false)]),
  list('Tools', 7, [t('Route'), t('Description'), c('Icon', ['clock', 'book', 'tag', 'people', 'file', 'grid']), b('DefaultPinned'), n('SortOrder', true)]),
  list('Dining', 2, [l('Depot', 'Depots', true), n('OpensMinute'), n('ClosesMinute'), money('PlatePrice'), money('SoupPrice'), t('CurrencyCode'), t('OwnerName'), m('ServiceInstructions')]),
  list('Menus', 10, [l('DiningService', 'Dining', true), d('MenuDate', true, true), t('MainDish'), t('VegetarianDish')]),
  list('EmployeeSamples', 1, [n('AvailableLeaveDays', false, 2), b('IsIllustrative')]),
  list('PayStatements', 3, [l('EmployeeSample', 'EmployeeSamples', true), d('PeriodStart'), d('PeriodEnd', true, true), money('Regular'), money('Allowances'), money('Tax'), money('Benefits'), t('CurrencyCode')]),
  list('ServiceDesks', 2, [t('OwnerName'), t('LocationHours'), m('Description'), m('Instructions')]),
  list('UserPreferences', 0, [l('SelectedDepot', 'Depots')]),
  list('UserSelections', 0, [c('Kind', ['ToolPin', 'Reading', 'Agenda', 'NoticeRead'], true, true), l('Tool', 'Tools', false, false), l('Article', 'Articles', false, false), l('Event', 'Events', false, false), l('Notice', 'Notices', false, false), b('IsActive')]),
  list('LeavePlans', 0, [l('EmployeeSample', 'EmployeeSamples'), d('StartDate', true, true), d('EndDate', true, true)]),
  list('HelpNotes', 0, [l('ServiceDesk', 'ServiceDesks', true), m('Body', true, 1200)]),
  list('PreparedSlips', 0, [l('ReturnOrder', 'ReturnOrders', true), l('Depot', 'Depots'), t('SourceVersion'), t('PreparedEdition'), d('PreparedEffectiveDate'), t('PreparedPreviousPoint'), t('PreparedReturnPoint'), t('PreparedOwnerName')]),
  list('ShareCloses', 5, [t('Symbol', { indexed: true }), d('CloseDate', true, true), money('ClosePrice'), t('CurrencyCode')]),
  list('Setup', 28, [c('EntryKind', ['Coordinator', 'ListManifest']), t('AppId'), t('WebId'), n('SchemaVersion'), n('SeedVersion'), c('State', ['Provisioning', 'Ready', 'Failed'], false), t('RunId', { required: false }), { ...d('LeaseExpiresAt', false), required: false }, { ...d('HeartbeatAt', false), required: false }, t('Stage', { required: false }), { ...n('CompletedCount'), required: false }, { ...n('ExpectedCount'), required: false }, m('LastError', false), { ...d('ConsentedAt', false), required: false }, field('ConsentedBy', 'User', { required: false }), t('OwnedListKey', { required: false }), t('OwnedListId', { required: false })])
];

export function schemaFor(key: ListKey): ListDefinition {
  const definition = SCHEMA.find(value => value.key === key);
  if (!definition) throw new Error(`Unknown Depot Dispatch list: ${key}`);
  return definition;
}

export function canRebuildEmpty(key: ListKey): boolean {
  const definition = schemaFor(key);
  return definition.ownItems && !definition.seedCount &&
    !SCHEMA.some(candidate => candidate.fields.some(field => field.lookup === key));
}

export const COUNTS = {
  lists: SCHEMA.length,
  fields: SCHEMA.reduce((sum, value) => sum + value.fields.length, 0),
  lookups: SCHEMA.reduce((sum, value) => sum + value.fields.filter(column => column.type === 'Lookup').length, 0),
  indexes: SCHEMA.reduce((sum, value) => sum + value.fields.filter(column => column.indexed).length + (value.ownItems ? 1 : 0), 0),
  unique: SCHEMA.reduce((sum, value) => sum + value.fields.filter(column => column.unique).length, 0),
  businessSeeds: SCHEMA.filter(value => value.key !== 'Setup').reduce((sum, value) => sum + value.seedCount, 0),
  setupSeeds: 28
};
