import { type IAttributionData, type ICapitalData, type IDataset, type IPerformanceData, type ISleeve, StorageError } from './contracts';

export const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);
export const format = (n: number, digits = 0): string =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
export const money = (n: number, digits = 2): string => `$${format(n / 1000000, digits)}m`;
export const signed = (n: number, digits = 0): string => `${n > 0 ? '+' : ''}${format(n, digits)}`;
export const day = (date: string): string =>
  new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(date)).replace('Sept', 'Sep');
export const colors = ['var(--signal)', 'var(--signal2)', 'var(--signal3)', 'var(--signal4)', 'var(--cash)'];

export function drawdown(values: number[]): number[] {
  let peak = values[0];
  return values.map(value => {
    peak = Math.max(peak, value);
    return (value / peak - 1) * 100;
  });
}

function requireData(condition: boolean, message: string): void {
  if (!condition) throw new StorageError(`SharePoint data needs attention: ${message}`);
}

export interface IModel {
  returns: number; benchmarkReturn: number; excess: number; gain: number; netFlow: number; nav: number;
  target: number; cash: number; limit: number; trim: number; links: number[][]; totals: number[];
  sources: number[]; weights: number[]; originalWeights: number[]; stress: number; heldStress: number;
  cappedStress: number; riskBudget: number; liquidity: number; pd: number[]; bd: number[]; winning: number;
}

export type IPerformanceModel = Pick<IModel, 'returns' | 'benchmarkReturn' | 'excess' | 'pd' | 'bd' | 'winning'>;
export type ICapitalModel = IPerformanceModel & Pick<IModel, 'gain' | 'netFlow' | 'nav'>;

export function calculatePerformance({ portfolio: p, valuations }: IPerformanceData): IPerformanceModel {
  requireData(valuations.length >= 2, 'at least two valuation observations are required.');
  requireData(p.currency === 'USD', 'this version supports USD portfolios only.');
  requireData(p.opening > 0 && p.shock >= 0 && p.shock <= 100 && p.budget >= 0 && p.budget <= 100,
    'opening NAV and risk assumptions are invalid.');
  requireData(Number.isFinite(Date.parse(p.start)) && p.start <= p.end, 'the reporting period is invalid.');
  valuations.forEach((v, i) => {
    requireData(v.portfolio > 0 && v.benchmark > 0 && Number.isFinite(Date.parse(v.date)), 'valuation indices/dates are invalid.');
    requireData(v.date >= p.start && v.date <= p.end, 'a valuation falls outside the reporting period.');
    if (i) requireData(v.date > valuations[i - 1].date, 'valuation dates must be unique and ascending.');
  });
  requireData(valuations[0].date === p.start && valuations[valuations.length - 1].date === p.end,
    'valuations must cover the reporting period boundaries.');
  const returns = (valuations[valuations.length - 1].portfolio / valuations[0].portfolio - 1) * 100;
  const benchmarkReturn = (valuations[valuations.length - 1].benchmark / valuations[0].benchmark - 1) * 100;
  const excess = (returns - benchmarkReturn) * 100;
  return { returns, benchmarkReturn, excess,
    pd: drawdown(valuations.map(v => v.portfolio)), bd: drawdown(valuations.map(v => v.benchmark)),
    winning: valuations.slice(1).filter((v, i) =>
      v.portfolio / valuations[i].portfolio > v.benchmark / valuations[i].benchmark).length };
}

function validateContributions(sleeves: ISleeve[], excess: number): void {
  requireData(sleeves.length > 0 && Math.abs(sum(sleeves.map(s => s.contribution)) - excess) <= 0.05,
    'sector contributions do not reconcile with portfolio minus benchmark return (0.05 bp tolerance).');
}

export function calculateAttribution(data: IAttributionData): IPerformanceModel {
  const performance = calculatePerformance(data);
  validateContributions(data.sleeves, performance.excess);
  return performance;
}

export function calculateCapital(data: ICapitalData): ICapitalModel {
  const { portfolio: p, movements } = data;
  const performance = calculatePerformance(data);
  requireData(movements.every(m => m.date === p.end && ((m.kind === 'Subscription' && m.amount >= 0) ||
    (m.kind === 'Redemption' && m.amount <= 0))), 'only correctly signed quarter-end subscriptions/redemptions are supported.');
  const gain = Math.round(p.opening * performance.returns) / 100;
  const netFlow = sum(movements.map(m => m.amount));
  const nav = Math.round((p.opening + gain + netFlow) * 100) / 100;
  requireData(nav > 0, 'closing net assets must be positive.');
  return { ...performance, gain, netFlow, nav };
}

export function calculate(data: IDataset, capped: boolean): IModel {
  const { portfolio: p, sleeves, regions, allocations } = data;
  const capital = calculateCapital(data);
  requireData(sleeves.filter(s => s.cash).length === 1 && sleeves.filter(s => s.target).length === 1,
    'exactly one cash sleeve and one scenario target are required.');
  const target = sleeves.findIndex(s => s.target);
  const cash = sleeves.findIndex(s => s.cash);
  requireData(target !== cash && sleeves[target].limit !== undefined, 'the target needs a mandate limit and cannot be cash.');
  const limit = sleeves[target].limit!;
  requireData(sleeves.every(s => s.liquid >= 0 && s.liquid <= 100 &&
    (s.limit === undefined || (s.limit >= 0 && s.limit <= 100))), 'sleeve limits/liquidity must be between 0 and 100.');
  requireData(regions.length > 0 && regions.every(r => Math.abs(r.longitude) <= 180 && Math.abs(r.latitude) <= 90),
    'issuer coordinates are invalid.');
  validateContributions(sleeves, capital.excess);
  requireData(allocations.length > 0 && allocations.every(a => a.weight >= 0 &&
    regions.some(r => r.id === a.regionId) && sleeves.some(s => s.id === a.sleeveId)), 'an allocation has an invalid weight or lookup.');
  const pairs = allocations.map(a => `${a.regionId}:${a.sleeveId}`);
  requireData(new Set(pairs).size === pairs.length, 'duplicate region/sleeve allocations exist.');
  requireData(Math.abs(sum(allocations.map(a => a.weight)) - 100) < 0.0001, 'allocation weights must total 100%.');
  const { nav } = capital;
  const originalWeights = sleeves.map(s => sum(allocations.filter(a => a.sleeveId === s.id).map(a => a.weight)));
  const trim = capped ? Math.max(0, originalWeights[target] - limit) : 0;
  const links = regions.map(r => sleeves.map(s =>
    sum(allocations.filter(a => a.regionId === r.id && a.sleeveId === s.id).map(a => a.weight))));
  let cumulativeWeight = 0;
  let transferred = 0;
  const totalCents = Math.round(nav * 100);
  let allocatedCents = 0;
  let cumulativeAllocation = 0;
  const dollarLinks = links.map(row => row.map(weight => {
    cumulativeAllocation += weight;
    const next = Math.round(totalCents * cumulativeAllocation / 100);
    const amount = next - allocatedCents;
    allocatedCents = next;
    return amount;
  }));
  dollarLinks.forEach((row, i) => {
    cumulativeWeight += links[i][target];
    const next = originalWeights[target] ? Math.round(totalCents * trim / 100 * cumulativeWeight / originalWeights[target]) : 0;
    const amount = next - transferred;
    transferred = next;
    row[target] -= amount;
    row[cash] += amount;
  });
  const dollars = dollarLinks.map(row => row.map(value => value / 100));
  const totals = sleeves.map((_, i) => sum(dollars.map(row => row[i])));
  const sources = dollars.map(sum);
  const weights = totals.map(v => v / nav * 100);
  const stressAt = (weight: number): number => nav * weight * p.shock / 10000;
  return {
    ...capital, target, cash, limit, trim,
    links: dollars, totals, sources, weights, originalWeights,
    stress: stressAt(weights[target]), heldStress: stressAt(originalWeights[target]),
    cappedStress: stressAt(Math.min(originalWeights[target], limit)), riskBudget: nav * p.budget / 100,
    liquidity: sum(weights.map((w, i) => w * sleeves[i].liquid / 100))
  };
}

