import { type Item, type Records, type ListName, number, text, schema } from './model';

export function validateData(data: Partial<Records>): void {
  for (const definition of schema) {
    const rows = data[definition.name]; if (!rows) continue;
    const keys = new Set<string>();
    for (const row of rows) {
      if (!row.SeedKey || keys.has(row.SeedKey)) throw new Error(`Duplicate or missing key in EH_${definition.name}. Open Data & lists to repair it.`);
      keys.add(row.SeedKey);
      if (!row.Title.trim()) throw new Error(`EH_${definition.name} item ${row.Id} needs a title.`);
      for (const field of definition.fields) {
        const value = row[field.type === 'Lookup' ? `${field.name}Id` : field.name];
        if (field.required && (value === undefined || value === null || value === '')) throw new Error(`${row.Title}: ${field.name} is required in EH_${definition.name}. Open its source list to repair it.`);
        if (value === undefined || value === null || value === '') continue;
        if (field.type === 'Number' || field.type === 'Currency') {
          if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error(`${row.Title}: ${field.name} must be a nonnegative number.`);
          if (['Battery', 'MapX', 'MapY'].includes(field.name) && value > 100) throw new Error(`${row.Title}: ${field.name} must be between 0 and 100.`);
          if (field.precision === 0 && !Number.isInteger(value)) throw new Error(`${row.Title}: ${field.name} must be a whole number.`);
        }
        if (field.type === 'Choice' && !field.choices?.includes(String(value))) throw new Error(`${row.Title}: unrecognized ${field.name} value.`);
        if (field.type === 'DateTime' && !Number.isFinite(Date.parse(String(value)))) throw new Error(`${row.Title}: invalid ${field.name} date.`);
        if (field.lookup && data[field.lookup] && value && !data[field.lookup]?.some(parent => parent.Id === value)) throw new Error(`${row.Title}: missing ${field.lookup} relationship.`);
      }
      if (row.Starts && row.Ends && String(row.Starts) > String(row.Ends)) throw new Error(`${row.Title}: end precedes start.`);
      if (row.Published && row.Expires && String(row.Expires) <= String(row.Published)) throw new Error(`${row.Title}: expiry must follow publication.`);
      if (row.Resolved && row.Requested && String(row.Resolved) < String(row.Requested)) throw new Error(`${row.Title}: resolution precedes request.`);
      if (definition.name === 'Requests' && (row.Status === 'Resolved') !== !!row.Resolved) throw new Error(`${row.Title}: resolved status and resolution date must be maintained together.`);
      if (definition.name === 'Market' && number(row, 'Close') <= 0) throw new Error(`${row.Title}: closing price must be greater than zero.`);
      if (row.CurrencyCode && !/^[A-Z]{3}$/.test(String(row.CurrencyCode))) throw new Error(`${row.Title}: use a three-letter uppercase currency code.`);
    }
    if (definition.name === 'Market' && new Set(rows.map(row => row.CurrencyCode)).size > 1) throw new Error('The market illustration contains mixed currencies. Use one consistent currency; no exchange-rate conversion is performed.');
  }
}
export function weekdays(start: string, end: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) throw new Error('Choose a start and end date.');
  const from = Date.parse(`${start}T00:00:00Z`), to = Date.parse(`${end}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to) || new Date(from).toISOString().slice(0, 10) !== start || new Date(to).toISOString().slice(0, 10) !== end || to < from || to - from > 366 * 86400000) throw new Error('Choose a valid date range of up to one year.');
  let count = 0;
  for (let t = from; t <= to; t += 86400000) { const day = new Date(t).getUTCDay(); if (day !== 0 && day !== 6) count++; }
  return count;
}
export function validatePlan(start: string, end: string, existing: Item[], today: string): number {
  const days = weekdays(start, end);
  if (start < today || days === 0) throw new Error('Choose future dates including at least one weekday.');
  if (existing.some(row => row.Status !== 'Cancelled' && text(row, 'Starts').slice(0, 10) <= end && text(row, 'Ends').slice(0, 10) >= start)) throw new Error('This overlaps an existing time-away plan.');
  return days;
}
export const dateLabel = (value: string, options?: Intl.DateTimeFormatOptions): string => {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString(undefined, options || { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not specified';
};
export const money = (value: number, currency = 'USD'): string => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value);
export const isOpen = (row: Item): boolean => !['Resolved', 'Cancelled'].includes(text(row, 'Status'));
export function marketSummary(rows: Item[]): { latest: number; change: number; percentage: number } {
  if (!rows.length) throw new Error('No company-share illustration records are available.');
  const first = number(rows[0], 'Close'), latest = number(rows[rows.length - 1], 'Close');
  if (first <= 0) throw new Error('The first share price must be greater than zero.');
  return { latest, change: latest - first, percentage: (latest / first - 1) * 100 };
}
export function report(rows: Item[], now: Date, weeks: number): { label: string; received: number; resolved: number; hours: number }[] {
  return Array.from({ length: weeks }, (_, i) => {
    const end = now.getTime() - (weeks - 1 - i) * 7 * 86400000, start = end - 7 * 86400000;
    const received = rows.filter(r => Date.parse(text(r, 'Requested')) > start && Date.parse(text(r, 'Requested')) <= end).length;
    const done = rows.filter(r => r.Resolved && Date.parse(text(r, 'Resolved')) > start && Date.parse(text(r, 'Resolved')) <= end);
    return { label: dateLabel(new Date(end).toISOString(), { month: 'short', day: 'numeric' }), received, resolved: done.length, hours: done.length ? done.reduce((sum, r) => sum + (Date.parse(text(r, 'Resolved')) - Date.parse(text(r, 'Requested'))) / 3600000, 0) / done.length : 0 };
  });
}
export function calendar(event: Item, now: Date): string {
  const esc = (v: string): string => v.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const stamp = (v: string): string => new Date(v).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Employee Hub//Events//EN', 'BEGIN:VEVENT', `UID:${esc(event.SeedKey)}@employee-hub`, `DTSTAMP:${stamp(now.toISOString())}`, `DTSTART:${stamp(text(event, 'Starts'))}`, `DTEND:${stamp(text(event, 'Ends'))}`, `SUMMARY:${esc(event.Title)}`, `LOCATION:${esc(text(event, 'Location'))}`, `DESCRIPTION:${esc(text(event, 'Summary'))}`, 'END:VEVENT', 'END:VCALENDAR'];
  return lines.map(line => {
    const parts: string[] = []; let part = '', bytes = 0;
    for (const char of line) {
      const code = char.codePointAt(0) || 0, size = code > 0xffff ? 4 : code > 0x7ff ? 3 : code > 0x7f ? 2 : 1;
      if (bytes + size > 73) { parts.push(part); part = ' '; bytes = 1; }
      part += char; bytes += size;
    }
    parts.push(part); return parts.join('\r\n');
  }).join('\r\n') + '\r\n';
}
export function csv(rows: (string | number)[][]): string { return rows.map(row => row.map(v => `"${String(v).replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`).join(',')).join('\r\n'); }
export const detailDependencies = (list: ListName): ListName[] => list === 'Requests' ? ['Requests', 'Messages', 'Decisions', 'Devices', 'Catalog'] : ['News', 'Events', 'Resources', 'Services'].includes(list) ? [list, 'Preferences'] : [list];
