// SharePoint regional IDs: Microsoft [MS-WSSFO], Time Zone Identifier.
const zones: Readonly<Record<number, string>> = {
  2: 'Europe/London', 3: 'Europe/Paris', 4: 'Europe/Berlin', 5: 'Europe/Athens',
  6: 'Europe/Prague', 8: 'America/Sao_Paulo', 9: 'America/Halifax',
  10: 'America/New_York', 11: 'America/Chicago', 12: 'America/Denver',
  13: 'America/Los_Angeles', 14: 'America/Anchorage', 15: 'Pacific/Honolulu',
  17: 'Pacific/Auckland', 18: 'Australia/Brisbane', 19: 'Australia/Adelaide',
  20: 'Asia/Tokyo', 21: 'Asia/Singapore', 22: 'Asia/Bangkok',
  23: 'Asia/Kolkata', 24: 'Asia/Dubai', 25: 'Asia/Tehran', 26: 'Asia/Baghdad',
  27: 'Asia/Jerusalem', 28: 'America/St_Johns', 29: 'Atlantic/Azores',
  32: 'America/Argentina/Buenos_Aires', 34: 'America/Indiana/Indianapolis',
  35: 'America/Bogota', 36: 'America/Regina', 37: 'America/Mexico_City',
  38: 'America/Phoenix', 42: 'Australia/Hobart', 43: 'Pacific/Port_Moresby',
  44: 'Australia/Darwin', 45: 'Asia/Shanghai', 47: 'Asia/Karachi',
  48: 'Asia/Kabul', 49: 'Africa/Cairo', 50: 'Africa/Johannesburg',
  51: 'Europe/Moscow', 53: 'Atlantic/Cape_Verde', 54: 'Asia/Baku',
  55: 'America/Guatemala', 56: 'Africa/Nairobi', 57: 'Europe/Warsaw',
  58: 'Asia/Yekaterinburg', 59: 'Europe/Helsinki', 61: 'Asia/Yangon',
  62: 'Asia/Kathmandu', 65: 'America/Santiago', 66: 'Asia/Colombo',
  67: 'Pacific/Tongatapu', 69: 'Africa/Lagos', 71: 'Asia/Dhaka',
  72: 'Asia/Seoul', 73: 'Australia/Perth', 74: 'Asia/Riyadh',
  75: 'Asia/Taipei', 76: 'Australia/Sydney', 78: 'America/Tijuana',
  79: 'Asia/Amman', 80: 'Asia/Beirut', 81: 'America/Manaus',
  82: 'Asia/Tbilisi', 84: 'Asia/Yerevan', 93: 'Etc/UTC'
};
export function regionalTimeZone(id: number): string {
  const zone = zones[id];
  if (!zone) throw new Error(`SharePoint regional time zone ${id} is not mapped. Confirm its IANA zone; the browser zone will not be substituted.`);
  new Intl.DateTimeFormat('en-GB', { timeZone: zone }).format();
  return zone;
}
export function dateInZone(value: string, timeZone: string): string {
  if (!timeZone) throw new Error('The host must supply the SharePoint site time zone for date-only fields.');
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value));
  const part = (type: string): string => {
    const found = parts.find(entry => entry.type === type);
    if (!found) throw new Error(`Invalid date: ${value}`);
    return found.value;
  };
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function dateOnlyToUtc(value: string, timeZone: string): string {
  const day = value.slice(0, 10), wanted = Date.parse(`${day}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(wanted) || new Date(wanted).toISOString().slice(0, 10) !== day) throw new Error(`Invalid date-only value: ${value}`);
  if (!timeZone) throw new Error('The host must supply the SharePoint site time zone for date-only fields.');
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
    const sample = wanted + hours * 3600000, candidate = wanted - (wall(sample) - sample);
    if (wall(candidate) === wanted) candidates.add(candidate);
  }
  if (candidates.size !== 1) throw new Error(`Date ${day} has no unambiguous local noon in ${timeZone}. Review the site regional settings.`);
  return new Date(Array.from(candidates)[0]).toISOString();
}
