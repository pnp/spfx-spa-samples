import { createSeeds } from '../data/seed';
import { schema, emptyRecords, type Item } from '../data/model';
import { calendar, validatePlan, weekdays, validateData, marketSummary, report } from '../data/domain';
import { dateInZone, dateOnlyToUtc, regionalTimeZone } from '../data/dates';

const now = new Date('2027-03-10T09:00:00Z');
const user = { id: 1, name: 'Demo reader', email: 'demo@example.invalid' };
const item = (values: Partial<Item>): Item => ({ Id: 1, Title: 'Example item', SeedKey: 'example', etag: '"1"', ...values });
describe('canonical provisioning inputs', () => {
  it('creates stable, unique business keys with dates relative to provisioning, not presentation dates', () => {
    const seeds = createSeeds(now, user);
    expect(seeds).toHaveLength(91);
    expect(new Set(seeds.map(s => `${s.list}:${s.key}`)).size).toBe(91);
    expect(schema).toHaveLength(13);
    expect(seeds.filter(s => s.list === 'Events').every(s => Date.parse(String(s.values.Starts)) > now.getTime())).toBe(true);
    expect(seeds.filter(s => s.list === 'News').every(s => Date.parse(String(s.values.Published)) < now.getTime())).toBe(true);
    const keys = new Set(seeds.map(s => s.key));
    for (const seed of seeds) for (const reference of Object.values(seed.references || {})) expect(keys.has(reference)).toBe(true);
  });
  it('rejects broken live facts rather than normalizing them', () => {
    const data = emptyRecords(); data.Market = [item({ Close: -5, Observed: now.toISOString(), CurrencyCode: 'USD' })];
    expect(() => validateData({ Market: data.Market })).toThrow('nonnegative');
    expect(() => validateData({ Events: [item({ Workspace: 'Home', Summary: 'Event', Body: 'Details', Capacity: 10, Starts: '2027-03-15', Ends: '2027-03-14' })] })).toThrow('precedes');
    expect(() => validateData({ Requests: [item({ Workspace: 'TechWeb', Category: 'Device support', Description: 'Details', Status: 'Open', Priority: 'Normal', RequesterEmail: user.email, Requested: now.toISOString(), DeviceId: 99 })], Devices: [] })).toThrow('relationship');
    expect(() => validateData({ Market: [item({ Observed: now.toISOString(), CurrencyCode: 'USD' })] })).toThrow('Close is required');
  });
});
describe('time planning and derived measures', () => {
  it.each([
    ['America/Los_Angeles', '2027-03-13', '2027-03-13T20:00:00.000Z'],
    ['America/Los_Angeles', '2027-03-15', '2027-03-15T19:00:00.000Z'],
    ['Pacific/Auckland', '2027-01-15', '2027-01-14T23:00:00.000Z']
  ])('preserves date-only days across offsets and DST in %s', (zone, day, utc) => {
    expect(dateOnlyToUtc(day, zone)).toBe(utc);
    expect(dateInZone(utc, zone)).toBe(day);
  });
  it('rejects unmapped regional settings and invalid civil dates', () => {
    expect(() => regionalTimeZone(-1)).toThrow('not mapped');
    expect(() => dateOnlyToUtc('2027-02-30', 'Etc/UTC')).toThrow('Invalid date-only');
  });
  it('counts UTC weekdays across daylight-saving boundaries and rejects overlap', () => {
    expect(weekdays('2027-03-12', '2027-03-15')).toBe(2);
    expect(() => validatePlan('2027-03-12', '2027-03-16', [item({ Starts: '2027-03-15T12:00:00Z', Ends: '2027-03-16T12:00:00Z', Status: 'Open' })], '2027-03-10')).toThrow('overlaps');
    expect(() => weekdays('2027-04-02', '2027-03-10')).toThrow('valid date range');
  });
  it('recomputes closing-price and weighted resolution measures after a list edit', () => {
    const rows = [item({ Close: 100 }), item({ Id: 2, SeedKey: 'b', Close: 110 })];
    expect(marketSummary(rows).percentage).toBeCloseTo(10);
    rows[1].Close = 125; expect(marketSummary(rows).percentage).toBe(25);
    const requests = [item({ Requested: '2027-03-08T09:00:00Z', Resolved: '2027-03-09T09:00:00Z' }), item({ Id: 2, SeedKey: 'b', Requested: '2027-03-07T09:00:00Z', Resolved: '2027-03-09T09:00:00Z' })];
    expect(report(requests, now, 4)[3].hours).toBe(36);
  });
  it('escapes calendar fields, uses UTC, and folds lines by UTF-8 bytes', () => {
    const ics = calendar(item({ Title: 'A, new; possibility', Starts: '2027-03-12T10:00:00Z', Ends: '2027-03-12T11:00:00Z', Summary: 'Ä'.repeat(100), Location: 'Campus' }), now);
    expect(ics).toContain('SUMMARY:A\\, new\\; possibility');
    expect(ics).toContain('DTSTART:20270312T100000Z');
    expect(ics.split('\r\n').every(line => new Blob([line]).size <= 75)).toBe(true);
  });
});
