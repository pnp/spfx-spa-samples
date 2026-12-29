import { FieldValue, Item, ListKey, ReadResult } from '../../core/contracts';
import { COUNTS, SCHEMA, schemaFor } from '../../data/schema';
import { createSeeds } from '../../data/seeds';
import { coerce, localTimeToUtc, validateRelationships, validateValues, weekdayCount } from '../../data/validation';

describe('canonical editable seed graph', () => {
  it('reconciles the approved inventory, including service-required lookup indexes', () => {
    expect(COUNTS).toEqual({ lists: 27, fields: 191, lookups: 29, indexes: 81, unique: 21, businessSeeds: 114, setupSeeds: 28 });
    const seeds = createSeeds('America/New_York');
    const ids = new Map(seeds.map((seed, index) => [`${seed.list}:${seed.key}`, index + 1]));
    const data: Partial<Record<ListKey, ReadResult>> = {};
    for (const definition of SCHEMA.filter(value => value.key !== 'Setup')) {
      const items: Item[] = seeds.filter(seed => seed.list === definition.key).map(seed => {
        const values: Record<string, FieldValue> = {};
        for (const [name, value] of Object.entries(seed.values)) {
          if (value && typeof value === 'object') {
            const parent = ids.get(`${value.list}:${value.key}`);
            if (!parent) throw new Error('Missing seed parent');
            values[name] = parent;
          } else values[name] = value;
        }
        return { id: ids.get(`${seed.list}:${seed.key}`) || 0, key: seed.key, title: seed.title, values: validateValues(seed.list, values, 'America/New_York'), authorId: 7, modified: '2026-12-02T00:00:00Z', etag: '"1"' };
      });
      expect(items).toHaveLength(definition.seedCount);
      data[definition.key] = { items, readAt: '2026-12-02T00:00:00Z' };
    }
    expect(() => validateRelationships(data)).not.toThrow();
    expect(data.ReturnSnapshots?.items[0].values.CapturedAt).toBe('2026-12-02T11:00:00.000Z');
    expect(data.EmployeeSamples?.items[0].title).toContain('fictional');
    const november = data.PayStatements?.items.find(item => item.key === '2026-11');
    expect(Number(november?.values.Regular) + Number(november?.values.Allowances) - Number(november?.values.Tax) - Number(november?.values.Benefits)).toBeCloseTo(2792.90);
  });
  it('rejects ambiguous/absent local times and preserves calendar dates in non-browser zones', () => {
    expect(localTimeToUtc('2026-12-02T06:00', 'Pacific/Auckland')).toBe('2026-12-01T17:00:00.000Z');
    expect(() => localTimeToUtc('2026-03-08T02:30', 'America/New_York')).toThrow('missing or ambiguous');
    expect(() => localTimeToUtc('2026-11-01T01:30', 'America/New_York')).toThrow('missing or ambiguous');
    expect(() => localTimeToUtc('2026-04-05T01:45', 'Australia/Lord_Howe')).toThrow('missing or ambiguous');
    const field = schemaFor('Settings').fields.find(value => value.name === 'EditionDate');
    if (!field) throw new Error('Missing date field');
    const instant = localTimeToUtc('2026-12-02T12:00', 'Pacific/Kiritimati');
    expect(coerce(field, instant, 'Pacific/Kiritimati')).toBe('2026-12-02');
    expect(() => coerce(field, '2026-02-30', 'UTC')).toThrow('valid ISO');
  });
  it('rejects invalid selections, impossible counts, fractional IDs and unsafe money', () => {
    expect(() => validateValues('UserSelections', { Kind: 'Reading', Tool: 1, Article: 2, IsActive: true }, 'UTC')).toThrow('Exactly one');
    expect(() => validateValues('ReturnSnapshots', { Depot: 1, CapturedAt: '2026-12-02T06:00:00Z', ReceivedCount: 2, MatchedCount: 3 }, 'UTC')).toThrow('cannot exceed');
    expect(() => validateValues('EquipmentIssues', { Depot: 1.5, AssetLabel: 'LC-184', Detail: 'Test' }, 'UTC')).toThrow('decimal');
    expect(() => validateValues('ShareCloses', { Symbol: 'ZCOR', CloseDate: '2026-12-01', ClosePrice: Infinity, CurrencyCode: 'USD' }, 'UTC')).toThrow('finite');
    expect(weekdayCount('2026-12-04', '2026-12-07')).toBe(2);
  });
});
