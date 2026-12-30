export type Workspace = 'Home' | 'HRWeb' | 'TechWeb';
export type ListName = 'News' | 'Events' | 'Offices' | 'Resources' | 'Services' | 'Devices' | 'Catalog' | 'Requests' | 'Messages' | 'Decisions' | 'Preferences' | 'Market' | 'Setup';
// SharePoint REST uses null to clear nullable columns.
// eslint-disable-next-line @rushstack/no-new-null
export type Value = string | number | boolean | null;
export interface Item {
  Id: number;
  Title: string;
  SeedKey: string;
  etag: string;
  AuthorId?: number;
  [field: string]: Value | undefined;
}
export type Records = Record<ListName, Item[]>;
export interface User { id: number; name: string; email: string }
export interface Site { url: string; title: string; id: string; timeZone: string }
export interface TransportResponse { status: number; ok: boolean; headers: Headers; text: () => Promise<string> }
export interface Transport {
  request: (url: string, init?: RequestInit) => Promise<TransportResponse>;
}
export interface Host {
  site: Site;
  user: User;
  transport: Transport;
  document: Document;
  photo: () => Promise<Blob | undefined>;
  layout?: 'container' | 'viewport';
  setShellBackground?: (color: string) => void;
  setPageTitle?: (title: string) => void;
}
export interface Field {
  name: string;
  type: 'Text' | 'Note' | 'Choice' | 'DateTime' | 'Number' | 'Currency' | 'Boolean' | 'Lookup';
  choices?: readonly string[];
  index?: boolean;
  unique?: boolean;
  lookup?: ListName;
  required?: boolean;
  precision?: number;
}
export interface Definition { name: ListName; fields: Field[]; ownerOnly?: boolean }
// Only the independent illustration series has no history, identity or bookmark dependencies.
export const emptyReplacement: ListName = 'Market';
export const workspaces: Workspace[] = ['Home', 'HRWeb', 'TechWeb'];
export const requestStatuses = ['Open', 'In progress', 'Awaiting you', 'Resolved', 'Awaiting approval', 'Cancelled'] as const;
export const outcomes = ['Approved', 'Changes requested'] as const;
const f = (name: string, type: Field['type'] = 'Text', extra: Partial<Field> = {}): Field => ({ name, type, ...extra });
const workspace = (): Field => f('Workspace', 'Choice', { choices: workspaces, index: true });
const requiredFields: Partial<Record<ListName, readonly string[]>> = {
  News: ['Workspace', 'Category', 'Summary', 'Body', 'Published', 'ReadMinutes'],
  Events: ['Workspace', 'Summary', 'Body', 'Starts', 'Ends', 'Capacity'],
  Offices: ['Country', 'Summary', 'MapX', 'MapY'],
  Resources: ['Workspace', 'Category', 'Summary', 'Body', 'ReadMinutes'],
  Services: ['Status', 'Summary', 'Updated'],
  Devices: ['Kind', 'AssetTag', 'Status', 'OwnerEmail', 'Battery'],
  Catalog: ['Kind', 'Cost', 'CurrencyCode', 'LeadDays'],
  Requests: ['Workspace', 'Category', 'Description', 'Status', 'Priority', 'RequesterEmail', 'Requested'],
  Messages: ['Request', 'Body', 'Sent'],
  Decisions: ['Request', 'Outcome', 'Note', 'Decided'],
  Preferences: ['ReaderEmail', 'Kind', 'ResourceKey'],
  Market: ['Observed', 'Close', 'CurrencyCode'],
  Setup: ['SchemaVersion', 'SeedVersion', 'Status']
};
export const schema: Definition[] = ([
  { name: 'News', fields: [workspace(), f('Category'), f('Summary', 'Note'), f('Body', 'Note'), f('Published', 'DateTime', { index: true }), f('Expires', 'DateTime'), f('ImageKey'), f('ContentOwner'), f('ReadMinutes', 'Number'), f('Featured', 'Boolean')] },
  { name: 'Events', fields: [workspace(), f('Category'), f('Summary', 'Note'), f('Body', 'Note'), f('Starts', 'DateTime', { index: true }), f('Ends', 'DateTime'), f('Location'), f('Capacity', 'Number')] },
  { name: 'Offices', fields: [f('Country'), f('Summary', 'Note'), f('MapX', 'Number'), f('MapY', 'Number')] },
  { name: 'Resources', fields: [workspace(), f('Category'), f('Summary', 'Note'), f('Body', 'Note'), f('ImageKey'), f('ReadMinutes', 'Number'), f('Due', 'DateTime')] },
  { name: 'Services', fields: [f('Status', 'Choice', { choices: ['Operational', 'Investigating', 'Maintenance'] }), f('Summary', 'Note'), f('Updated', 'DateTime')] },
  { name: 'Devices', fields: [f('Kind', 'Choice', { choices: ['Laptop', 'Phone', 'Headset'] }), f('Summary', 'Note'), f('AssetTag'), f('OperatingSystem'), f('Status', 'Choice', { choices: ['Ready to work', 'Update available', 'Needs attention'] }), f('Checked', 'DateTime'), f('Refresh', 'DateTime'), f('Battery', 'Number'), f('OwnerEmail', 'Text', { index: true }), f('Location')] },
  { name: 'Catalog', fields: [f('Kind', 'Choice', { choices: ['Display', 'Dock', 'Headset', 'Laptop'] }), f('Summary', 'Note'), f('Cost', 'Currency'), f('CurrencyCode'), f('LeadDays', 'Number')] },
  { name: 'Requests', fields: [workspace(), f('Category'), f('Description', 'Note'), f('Status', 'Choice', { choices: requestStatuses, index: true }), f('Priority', 'Choice', { choices: ['Normal', 'High', 'Urgent'] }), f('RequesterEmail', 'Text', { index: true }), f('Requested', 'DateTime', { index: true }), f('Resolved', 'DateTime'), f('Assignee'), f('Device', 'Lookup', { lookup: 'Devices', index: true }), f('CatalogItem', 'Lookup', { lookup: 'Catalog', index: true }), f('Starts', 'DateTime'), f('Ends', 'DateTime'), f('Days', 'Number'), f('DecisionNote', 'Note'), f('Location')] },
  { name: 'Messages', fields: [f('Request', 'Lookup', { lookup: 'Requests', index: true }), f('Body', 'Note'), f('Sent', 'DateTime')] },
  { name: 'Decisions', ownerOnly: true, fields: [f('Request', 'Lookup', { lookup: 'Requests', index: true }), f('Outcome', 'Choice', { choices: outcomes }), f('Note', 'Note'), f('Decided', 'DateTime')] },
  { name: 'Preferences', fields: [f('ReaderEmail', 'Text', { index: true }), f('Kind', 'Choice', { choices: ['Bookmark', 'Review', 'Office', 'Interest', 'Follow'] }), f('ResourceKey'), f('Value')] },
  { name: 'Market', fields: [f('Observed', 'DateTime', { index: true }), f('Close', 'Currency'), f('CurrencyCode')] },
  { name: 'Setup', ownerOnly: true, fields: [f('SchemaVersion', 'Number'), f('SeedVersion', 'Number'), f('Status', 'Choice', { choices: ['Preparing', 'Failed', 'Ready'] }), f('RunId'), f('LeaseExpires', 'DateTime'), f('Stage')] }
] satisfies Definition[]).map(def => ({
  ...def,
  fields: [f('SeedKey', 'Text', { unique: true, index: true }), ...def.fields].map(field => ({
    ...field, required: field.name === 'SeedKey' || !!requiredFields[def.name]?.includes(field.name),
    precision: field.type === 'Currency' || ['MapX', 'MapY', 'Battery'].includes(field.name) ? 2 : 0
  }))
}));
export const ownership = 'MS Employee Hub | b2959440-8678-4d59-ac6d-538e0f84dd39 | schema 1';
export const listTitle = (name: ListName): string => `EH_${name}`;
export const emptyRecords = (): Records => ({ News: [], Events: [], Offices: [], Resources: [], Services: [], Devices: [], Catalog: [], Requests: [], Messages: [], Decisions: [], Preferences: [], Market: [], Setup: [] });
export function text(item: Item, field: string): string { return typeof item[field] === 'string' ? String(item[field]) : ''; }
export function number(item: Item, field: string): number {
  const value = item[field];
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${item.Title}: ${field} must be a finite number. Check its source list.`);
  return value;
}
export const errorMessage = (error: unknown): string => error instanceof Error ? error.message : String(error);
export const newKey = (): string => crypto.randomUUID();
