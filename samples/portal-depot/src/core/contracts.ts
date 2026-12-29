export type ListKey =
  | 'Settings' | 'Depots' | 'Contacts' | 'ReturnOrders' | 'Rota' | 'Notices'
  | 'ReturnSnapshots' | 'ReturnExceptions' | 'ReceiptCandidates' | 'HandoverMatches'
  | 'EquipmentIssues' | 'Articles' | 'ArticleSections' | 'Events' | 'Tools'
  | 'Dining' | 'Menus' | 'EmployeeSamples' | 'PayStatements' | 'ServiceDesks'
  | 'UserPreferences' | 'UserSelections' | 'LeavePlans' | 'HelpNotes'
  | 'PreparedSlips' | 'ShareCloses' | 'Setup';

export type FieldValue = string | number | boolean | null;
export type ItemValues = Readonly<Record<string, FieldValue>>;

export interface Item {
  readonly id: number;
  readonly key: string;
  readonly title: string;
  readonly values: ItemValues;
  readonly authorId: number;
  readonly modified: string;
  readonly etag: string;
}

export function sourceVersion(item: Pick<Item, 'etag' | 'modified'>): string {
  return `${item.etag}|${item.modified}`;
}

export interface WebIdentity {
  readonly id: string;
  readonly url: string;
  readonly title: string;
  readonly userId: number;
  readonly userName: string;
  readonly canManageLists: boolean;
  readonly canAddItems: boolean;
  readonly timeZone: string;
}

export interface HttpResponse {
  readonly status: number;
  readonly ok: boolean;
  readonly headers: { get(name: string): string | null };
  text(): Promise<string>;
}

export interface RequestOptions {
  readonly method?: 'GET' | 'POST';
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
  readonly signal?: AbortSignal;
}

export interface SharePointTransport {
  request(relativeUrl: string, options?: RequestOptions): Promise<HttpResponse>;
}

export interface ReadResult {
  readonly items: readonly Item[];
  readonly readAt: string;
  readonly checkedAt?: string;
}

export type Snapshot = Readonly<Partial<Record<ListKey, ReadResult>>>;
export interface DisplayReads {
  schedule(doc: Document, trigger: () => void): () => void;
  peek(lists: readonly ListKey[]): Snapshot | undefined;
  load(lists: readonly ListKey[], signal: AbortSignal): Promise<Snapshot>;
  invalidate(list?: ListKey): void;
}
export interface Repository {
  readonly display?: DisplayReads;
  bindLists?(ids: ReadonlyMap<ListKey, string>): void;
  versions?(lists: readonly ListKey[], signal?: AbortSignal): Promise<ReadonlyMap<ListKey, string>>;
  read(list: ListKey, signal?: AbortSignal): Promise<ReadResult>;
  readMany(lists: readonly ListKey[], signal?: AbortSignal): Promise<Readonly<Partial<Record<ListKey, ReadResult>>>>;
  save(list: ListKey, key: string, title: string, values: ItemValues, existing?: Item): Promise<Item>;
  remove(list: ListKey, item: Item): Promise<void>;
  listUrl(list: ListKey): string;
}

export type SetupState = 'checking' | 'consent' | 'running' | 'ready' | 'blocked' | 'failed' | 'empty';

export interface SetupProgress {
  readonly resumeEdition?: boolean;
  readonly canGenerate?: boolean;
  readonly repair?: { list: ListKey; originalId: string };
  readonly state: SetupState;
  readonly stage: string;
  readonly completed: number;
  readonly total: number;
  readonly message?: string;
}

export interface Provisioning {
  repair?(list: ListKey, originalId: string, signal?: AbortSignal): Promise<void>;
  inspect(signal?: AbortSignal): Promise<SetupProgress>;
  start(onProgress: (progress: SetupProgress) => void, signal?: AbortSignal, samples?: boolean): Promise<void>;
}

export interface ApplicationServices {
  readonly web: WebIdentity;
  readonly repository: Repository;
  readonly provisioning: Provisioning;
}

export interface DepotPortalProps {
  readonly services: ApplicationServices;
  readonly ownerDocument: Document;
  readonly layout?: 'container' | 'viewport';
  readonly synchronizeHash?: boolean;
  readonly previewLabel?: string;
}

export function text(item: Item, field: string): string {
  const value = item.values[field];
  if (typeof value !== 'string') throw new Error(`${item.key}: ${field} must be text.`);
  return value;
}

export function numeric(item: Item, field: string): number {
  const value = item.values[field];
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${item.key}: ${field} must be a finite number.`);
  return value;
}

export function flag(item: Item, field: string): boolean {
  const value = item.values[field];
  if (typeof value !== 'boolean') throw new Error(`${item.key}: ${field} must be true or false.`);
  return value;
}

export function optionalText(item: Item, field: string): string | undefined {
  const value = item.values[field];
  if (value === null || value === undefined || value === '') return undefined;
  return text(item, field);
}
