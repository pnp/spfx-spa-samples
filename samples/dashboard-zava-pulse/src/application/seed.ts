import { type ListKey } from './schema';

export interface ISeed {
  key: string;
  values: Record<string, string | number | boolean | undefined>;
  links?: Partial<Record<'PortfolioId' | 'RegionId' | 'SleeveId', string>>;
}

export function seeds(list: ListKey): ISeed[] {
  const parent = { PortfolioId: 'portfolio-q3-2026' };
  if (list === 'Portfolios') return [{
    key: 'portfolio-q3-2026',
    values: { Title: 'Multi-asset strategy', Code: 'ZAVA-Q3-2026', PeriodStart: '2026-07-01',
      PeriodEnd: '2026-09-30', CurrencyCode: 'USD', OpeningNAV: 240000000, StressShockPct: 15, RiskBudgetPct: 4 }
  }];
  if (list === 'Valuations') {
    const dates = ['07-01', '07-06', '07-09', '07-14', '07-17', '07-22', '07-27', '07-30', '08-04', '08-07', '08-12',
      '08-17', '08-20', '08-25', '08-28', '09-02', '09-07', '09-10', '09-15', '09-18', '09-23', '09-30'];
    const portfolio = [100, 100.8, 100.45, 101.75, 101.05, 102.38, 101.65, 103, 102.45, 103.65, 104.1,
      103.32, 101.4, 102, 103.8, 104.45, 103.9, 105.15, 104.6, 105.4, 104.95, 106.2];
    const benchmark = [100, 100.3, 100.52, 100.7, 100.62, 101.25, 101.15, 101.77, 101.89, 102.32, 102.8,
      102.45, 101.7, 102.02, 102.64, 103, 103.27, 103.67, 103.52, 104, 104.18, 104.8];
    return dates.map((date, i) => ({ key: `valuation-${date}`, links: parent,
      values: { Title: `2026-${date}`, ValuationDate: `2026-${date}`, PortfolioIndex: portfolio[i],
        BenchmarkIndex: benchmark[i], SortOrder: i } }));
  }
  if (list === 'Sleeves') {
    const names = ['Semiconductors', 'Industrials', 'Consumer', 'Other sectors', 'Cash'];
    return names.map((name, i) => ({ key: `sleeve-${i}`, links: parent,
      values: { Title: name, ContributionBp: [190, 35, -55, -30, 0][i], MandateLimitPct: [25, 30, 30, undefined, undefined][i],
        FiveDayLiquidPct: [86, 80, 93, 75, 100][i], IsCash: i === 4, IsScenarioTarget: i === 0,
        Narrative: `${name} at quarter close.`, SortOrder: i } }));
  }
  if (list === 'Regions') return ['Americas', 'Europe', 'Asia Pacific', 'Africa / ME'].map((name, i) => ({
    key: `region-${i}`, links: parent,
    values: { Title: name, Longitude: [-96, 14, 113, 38][i], Latitude: [35, 50, 25, 2][i], SortOrder: i }
  }));
  if (list === 'Allocations') return [[16, 10, 8, 12, 0], [3, 8, 8, 10, 0], [9, 4, 4, 6, 0], [0, 0, 1, 1, 0]]
    .reduce<ISeed[]>((all, row, r) => all.concat(row.map((weight, s) => ({
      key: `allocation-${r}-${s}`, links: { ...parent, RegionId: `region-${r}`, SleeveId: `sleeve-${s}` },
      values: { Title: `Region ${r + 1} / sleeve ${s + 1}`, WeightPct: weight }
    }))), []);
  if (list === 'CapitalMovements') return [{
    key: 'subscription-quarter-close', links: parent,
    values: { Title: 'Quarter-end net subscription', MovementDate: '2026-09-30', MovementType: 'Subscription',
      SignedAmount: 3120000, Description: 'External subscription received at the final valuation.' }
  }];
  return [];
}
