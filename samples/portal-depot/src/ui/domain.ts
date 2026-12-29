import { flag, Item, ListKey, numeric, ReadResult, sourceVersion, text } from '../core/contracts';

export type Records = Readonly<Partial<Record<ListKey, ReadResult>>>;
export const rows = (data: Records, list: ListKey): readonly Item[] => data[list]?.items || [];
export function one(items: readonly Item[], description: string): Item {
  if (items.length !== 1) throw new Error(`Expected one ${description}; found ${items.length}. Check the source list.`);
  return items[0];
}
export const related = (items: readonly Item[], field: string, id: number): readonly Item[] =>
  items.filter(item => numeric(item, field) === id);
export const own = (items: readonly Item[], userId: number): readonly Item[] => items.filter(item => item.authorId === userId);
export const byDate = (field: string): ((a: Item, b: Item) => number) => (a, b) => text(a, field).localeCompare(text(b, field));
export const byOrder = (a: Item, b: Item): number => numeric(a, 'SortOrder') - numeric(b, 'SortOrder');
export function selectedDepot(data: Records, userId: number): Item {
  const depots = rows(data, 'Depots');
  const preferences = own(rows(data, 'UserPreferences'), userId);
  if (preferences.length > 1) throw new Error('Duplicate depot preferences. Check UserPreferences.');
  return preferences.length
    ? one(depots.filter(depot => depot.id === numeric(preferences[0], 'SelectedDepot')), 'selected depot')
    : one(depots.filter(depot => flag(depot, 'IsDefault')), 'default depot');
}
export function money(value: number, currency: string): string {
  if (!Number.isFinite(value)) throw new Error('A monetary amount is not finite.');
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
}
export const cents = (value: number): number => Math.round(value * 100);
export function isCurrentSlip(slip: Item, order: Item, owner: Item, depot: Item): boolean {
  return numeric(slip, 'Depot') === depot.id && numeric(order, 'Depot') === depot.id
    && numeric(slip, 'ReturnOrder') === order.id
    && text(slip, 'SourceVersion') === sourceVersion(order)
    && text(slip, 'PreparedEdition') === text(order, 'Edition')
    && text(slip, 'PreparedEffectiveDate').slice(0, 10) === text(order, 'EffectiveDate').slice(0, 10)
    && text(slip, 'PreparedPreviousPoint') === text(order, 'PreviousPoint')
    && text(slip, 'PreparedReturnPoint') === text(order, 'ReturnPoint')
    && text(slip, 'PreparedOwnerName') === owner.title;
}
export function payTotals(statement: Item): { gross: number; net: number } {
  const gross = cents(numeric(statement, 'Regular')) + cents(numeric(statement, 'Allowances'));
  return { gross: gross / 100, net: (gross - cents(numeric(statement, 'Tax')) - cents(numeric(statement, 'Benefits'))) / 100 };
}
function dateNumber(value: string): number {
  const day = value.slice(0, 10);
  const parsed = Date.parse(`${day}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== day) {
    throw new Error('Use a valid calendar date.');
  }
  return parsed;
}
export function weekdays(start: string, end: string): number {
  const first = dateNumber(start), last = dateNumber(end);
  if (last < first) throw new Error('The end date must not precede the start date.');
  if (last - first > 366 * 86400000) throw new Error('The planning range is too long.');
  let count = 0;
  for (let day = first; day <= last; day += 86400000) {
    const weekday = new Date(day).getUTCDay();
    if (weekday !== 0 && weekday !== 6) count++;
  }
  return count;
}
export function validateLeave(start: string, end: string, settings: Item, employee: Item, plans: readonly Item[]): number {
  const days = weekdays(start, end);
  if (!days) throw new Error('Choose a range containing at least one weekday.');
  if (start < text(settings, 'PlanningStart').slice(0, 10) || end > text(settings, 'PlanningEnd').slice(0, 10)) {
    throw new Error('Keep this plan within the configured planning period.');
  }
  if (plans.some(plan => start <= text(plan, 'EndDate').slice(0, 10) && end >= text(plan, 'StartDate').slice(0, 10))) {
    throw new Error('This range overlaps an existing plan.');
  }
  const planned = plans.reduce((sum, plan) => sum + weekdays(text(plan, 'StartDate'), text(plan, 'EndDate')), 0);
  if (days + planned > numeric(employee, 'AvailableLeaveDays')) throw new Error('The combined plans exceed the illustrative leave balance.');
  return days;
}
export function receiptMatch(exception: Item, candidate: Item, candidates: readonly Item[]): boolean {
  const exact = candidates.filter(item => numeric(item, 'Exception') === exception.id
    && text(item, 'CaseLabel') === text(exception, 'CaseLabel') && text(item, 'LoanReference') === text(exception, 'LoanReference'));
  return exact.length === 1 && exact[0].id === candidate.id;
}
export function returnSummary(snapshot: Item, exceptions: readonly Item[], candidates: readonly Item[], matches: readonly Item[]): {
  received: number; matched: number; remaining: readonly Item[]; invalid: number;
} {
  const received = numeric(snapshot, 'ReceivedCount'), matched = numeric(snapshot, 'MatchedCount');
  if (!Number.isInteger(received) || !Number.isInteger(matched) || matched < 0 || received < matched) throw new Error('Opening counts must satisfy 0 ≤ matched ≤ received.');
  const local = related(exceptions, 'Snapshot', snapshot.id);
  if (local.length !== received - matched) throw new Error('The opening gap does not reconcile with its exception records.');
  const valid = matches.filter(match => {
    const exception = local.find(item => item.id === numeric(match, 'Exception'));
    const candidate = candidates.find(item => item.id === numeric(match, 'Candidate'));
    return !!exception && !!candidate && receiptMatch(exception, candidate, candidates);
  });
  if (new Set(valid.map(item => numeric(item, 'Exception'))).size !== valid.length) throw new Error('Duplicate own match notes exist for an exception.');
  return { received, matched, remaining: local.filter(item => !valid.some(match => numeric(match, 'Exception') === item.id)), invalid: matches.length - valid.length };
}
export function closingSummary(items: readonly Item[]): { sorted: readonly Item[]; latest: Item; previous: Item; change: number; percent: number } {
  const sorted = items.slice().sort(byDate('CloseDate'));
  if (sorted.length < 2) throw new Error('At least two dated closes are needed.');
  const latest = sorted[sorted.length - 1], previous = sorted[sorted.length - 2];
  const currency = text(latest, 'CurrencyCode'), symbol = text(latest, 'Symbol');
  const dates = new Set<string>();
  sorted.forEach(item => {
    const date = text(item, 'CloseDate').slice(0, 10);
    dateNumber(date);
    if (numeric(item, 'ClosePrice') <= 0 || text(item, 'CurrencyCode') !== currency || text(item, 'Symbol') !== symbol || dates.has(date)) throw new Error('Closes need unique dates, one symbol/currency and positive prices.');
    dates.add(date);
  });
  const change = (cents(numeric(latest, 'ClosePrice')) - cents(numeric(previous, 'ClosePrice'))) / 100;
  return { sorted, latest, previous, change, percent: change / numeric(previous, 'ClosePrice') * 100 };
}
export function calendarFile(event: Item, now: Date = new Date()): string {
  const escape = (value: string): string => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
  const stamp = (value: string): string => {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) throw new Error('The event contains an invalid date.');
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  };
  if (Date.parse(text(event, 'EndsAt')) <= Date.parse(text(event, 'StartsAt'))) throw new Error('The event must end after it starts.');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ZavaCore//Depot Dispatch//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${escape(event.key)}@depot-dispatch`, `DTSTAMP:${stamp(now.toISOString())}`, `DTSTART:${stamp(text(event, 'StartsAt'))}`,
    `DTEND:${stamp(text(event, 'EndsAt'))}`, `SUMMARY:${escape(event.title)}`, `LOCATION:${escape(text(event, 'Location'))}`,
    `DESCRIPTION:${escape(text(event, 'Lead'))}`, 'END:VEVENT', 'END:VCALENDAR'];
  return lines.map(line => {
    const chunks: string[] = [];
    let current = '', bytes = 0;
    for (const char of line) {
      const codePoint = char.codePointAt(0) || 0;
      const length = codePoint > 0xffff ? 4 : codePoint > 0x7ff ? 3 : codePoint > 0x7f ? 2 : 1;
      if (bytes + length > 73) { chunks.push(current); current = ' '; bytes = 1; }
      current += char; bytes += length;
    }
    chunks.push(current);
    return chunks.join('\r\n');
  }).join('\r\n') + '\r\n';
}
export const errorMessage = (error: unknown): string => error instanceof Error ? error.message : 'The request could not be completed.';
export function displayDate(value: string, options?: Intl.DateTimeFormatOptions): string {
  const date = new Date(value.slice(0, 10) + 'T12:00:00Z');
  if (!Number.isFinite(date.getTime())) throw new Error('The source contains an invalid date.');
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', ...options }).format(date);
}
export function localTime(value: string, zone: string): string {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(new Date(value));
}
export function localDate(value: string, zone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: zone }).formatToParts(new Date(value));
  const part = (kind: string): string => parts.find(item => item.type === kind)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export const minuteTime = (value: number): string => {
  if (!Number.isInteger(value) || value < 0 || value > 1439) throw new Error('Opening minutes must be between 0 and 1439.');
  return `${Math.floor(value / 60).toString().padStart(2, '0')}:${(value % 60).toString().padStart(2, '0')}`;
};
