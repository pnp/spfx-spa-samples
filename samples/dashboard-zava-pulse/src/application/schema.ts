export type ListKey = 'Setup' | 'Portfolios' | 'Valuations' | 'Sleeves' | 'Regions' | 'Allocations' | 'CapitalMovements';
export type FieldKind = 'Text' | 'Number' | 'Currency' | 'DateTime' | 'Boolean' | 'Choice' | 'Note' | 'Lookup';
export interface IField {
  name: string;
  kind: FieldKind;
  lookup?: ListKey;
  choices?: string[];
  unique?: boolean;
  indexed?: boolean;
  required?: boolean;
  dateOnly?: boolean;
}
export const listKeys: ListKey[] = ['Setup', 'Portfolios', 'Valuations', 'Sleeves', 'Regions', 'Allocations', 'CapitalMovements'];
export const listTitle = (key: ListKey): string => `ZavaClosingBell${key}`;
export const owner = 'Closing Bell application-owned list; schema 1.';
const field = (name: string, kind: FieldKind, options: Partial<IField> = {}): IField => ({ name, kind, ...options });
const key = field('SeedKey', 'Text', { unique: true, required: true });
const portfolio = field('Portfolio', 'Lookup', { lookup: 'Portfolios', indexed: true, required: true });
export const schema: Record<ListKey, IField[]> = {
  Setup: [
    field('AppKey', 'Text', { unique: true, required: true }),
    field('SchemaVersion', 'Number'), field('SeedVersion', 'Number'),
    field('State', 'Choice', { choices: ['Provisioning', 'Ready', 'Failed'] }),
    field('Step', 'Text'), field('RunId', 'Text'), field('LeaseExpires', 'DateTime'),
    field('CompletedAt', 'DateTime'), field('LastError', 'Note'),
    ...listKeys.filter(k => k !== 'Setup').map(k => field(`${k}ListId`, 'Text'))
  ],
  Portfolios: [key, field('Code', 'Text'), field('PeriodStart', 'DateTime', { dateOnly: true }),
    field('PeriodEnd', 'DateTime', { dateOnly: true }), field('CurrencyCode', 'Choice', { choices: ['USD'] }),
    field('OpeningNAV', 'Currency'), field('StressShockPct', 'Number'), field('RiskBudgetPct', 'Number')],
  Valuations: [key, portfolio, field('ValuationDate', 'DateTime', { dateOnly: true, indexed: true }),
    field('PortfolioIndex', 'Number'), field('BenchmarkIndex', 'Number'), field('SortOrder', 'Number')],
  Sleeves: [key, portfolio, field('ContributionBp', 'Number'), field('MandateLimitPct', 'Number'),
    field('FiveDayLiquidPct', 'Number'), field('IsCash', 'Boolean'), field('IsScenarioTarget', 'Boolean'),
    field('Narrative', 'Note'), field('SortOrder', 'Number')],
  Regions: [key, portfolio, field('Longitude', 'Number'), field('Latitude', 'Number'), field('SortOrder', 'Number')],
  Allocations: [key, portfolio, field('Region', 'Lookup', { lookup: 'Regions', required: true }),
    field('Sleeve', 'Lookup', { lookup: 'Sleeves', required: true }), field('WeightPct', 'Number')],
  CapitalMovements: [key, portfolio, field('MovementDate', 'DateTime', { dateOnly: true }),
    field('MovementType', 'Choice', { choices: ['Subscription', 'Redemption'] }),
    field('SignedAmount', 'Currency'), field('Description', 'Note')]
};

const escapeXml = (text: string): string => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export function fieldXml(definition: IField, ids: Partial<Record<ListKey, string>>): string {
  const unique = definition.unique ? ' Indexed="TRUE" EnforceUniqueValues="TRUE"' : definition.indexed ? ' Indexed="TRUE"' : '';
  const lookup = definition.lookup ? ` List="{${ids[definition.lookup]}}" ShowField="Title"` : '';
  const format = definition.kind === 'DateTime' ? ` Format="${definition.dateOnly ? 'DateOnly' : 'DateTime'}"` : '';
  const decimals = definition.kind === 'Currency' ? ' Decimals="2" LCID="1033"' : definition.kind === 'Number' ?
    ` Decimals="${definition.name.endsWith('Version') || definition.name === 'SortOrder' ? 0 : 5}"` : '';
  const choices = definition.choices ? `<CHOICES>${definition.choices.map(c => `<CHOICE>${escapeXml(c)}</CHOICE>`).join('')}</CHOICES>` : '';
  return `<Field Name="${definition.name}" StaticName="${definition.name}" DisplayName="${definition.name}" Type="${definition.kind}" Required="${definition.required ? 'TRUE' : 'FALSE'}"${unique}${lookup}${format}${decimals}>${choices}</Field>`;
}
