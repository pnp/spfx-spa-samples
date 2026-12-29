import * as React from 'react';
import { type DetailScope, type ICapitalData, type IDataset, type IDetailData, type IPerformanceData } from '../application/contracts';
import { type ICapitalModel, type IModel, type IPerformanceModel, calculate, calculateAttribution, calculateCapital, calculatePerformance, colors, day, format, money, signed } from '../application/model';
import { CapitalFlow, Geography, Icon, PriceChart, Ring, Spark, Underwater } from './Charts';
import world from '../assets/world.svg';

export interface IEvidence {
  title: string;
  note: string;
  headers: string[];
  rows: (string | number)[][];
  value?: string;
}
export interface IViewState {
  view: 'overview' | 'decision';
  capped: boolean;
  mode: 'growth' | 'drawdown';
  mark: number;
  sector: number;
  trace: string;
}
export interface IDetailRequest { kind: 'metric' | 'signal' | 'panel' | 'data'; index: number; }
export interface IEvidenceReport { metrics: IEvidence[]; signals: IEvidence[]; panels: IEvidence[]; }
export interface IDetailSelection extends IViewState { selectedDate: string; selectedSectorId: number; }

const scopes: Record<IDetailRequest['kind'], readonly DetailScope[]> = {
  metric: ['capital', 'performance', 'performance', 'full'],
  signal: ['full', 'full', 'performance'],
  panel: ['performance', 'full', 'full', 'full', 'attribution', 'capital', 'full'],
  data: ['full']
};
export function evidenceScope(request: IDetailRequest): DetailScope {
  const scope = scopes[request.kind][request.index];
  if (!scope) throw new Error('The requested evidence view is not supported.');
  return scope;
}

function withProvenance(metric: IEvidence): IEvidence {
  return { ...metric, rows: [...metric.rows, ['Data provenance',
    'Illustrative investment records read live from SharePoint. No market feed or investment execution.']] };
}

function performanceEvidence(data: IPerformanceData, model: IPerformanceModel, mark: number): {
  metrics: IEvidence[]; panel: IEvidence; signal: IEvidence;
} {
  const { portfolio: p, valuations } = data;
  return {
    metrics: [
      { title: 'Portfolio return', value: `${signed(model.returns, 2)}%`, note: `Benchmark ${signed(model.benchmarkReturn, 2)}% \u00b7 Q${Math.floor(new Date(p.end).getUTCMonth() / 3) + 1}`,
        headers: ['Return basis', 'Value'], rows: [['Portfolio total return', `${signed(model.returns, 2)}%`], ['Benchmark total return', `${signed(model.benchmarkReturn, 2)}%`], ['Basis', 'Last / first index - 1; distributions reinvested. Preview does not rewrite history.']] },
      { title: 'Excess return', value: `${signed(model.excess)} bp`, note: `USD ${format(p.opening * model.excess / 10000 / 1000000, 2)}m on opening capital`,
        headers: ['Basis', 'Value'], rows: [['Relative return', `${signed(model.excess)} bp`], ['Opening-capital equivalent', money(p.opening * model.excess / 10000)], ['Basis point', 'One hundredth of a percentage point.']] }
    ],
    panel: { title: 'The quarter in motion', note: `${day(valuations[mark].date)} \u00b7 portfolio ${format(valuations[mark].portfolio, 2)} / benchmark ${format(valuations[mark].benchmark, 2)} \u00b7 max drawdown ${format(Math.min(...model.pd), 2)}%`,
      headers: ['Valuation', 'Portfolio', 'Benchmark', 'Drawdown'], rows: valuations.map((v, i) => [day(v.date), format(v.portfolio, 2), format(v.benchmark, 2), `${format(model.pd[i], 2)}%`]) },
    signal: { title: 'Relative winning intervals', value: `${model.winning} / ${valuations.length - 1}`, note: 'Observed valuation-to-valuation returns, not equal-duration trading days.',
      headers: ['Interval end', 'Portfolio return', 'Benchmark return'], rows: valuations.slice(1).map((v, i) => [day(v.date), `${format((v.portfolio / valuations[i].portfolio - 1) * 100, 3)}%`, `${format((v.benchmark / valuations[i].benchmark - 1) * 100, 3)}%`]) }
  };
}

function capitalEvidence({ portfolio: p }: ICapitalData, model: ICapitalModel): { metric: IEvidence; panel: IEvidence } {
  return {
    metric: { title: 'Net assets', value: money(model.nav, 1), note: `${model.gain + model.netFlow >= 0 ? '+' : '-'}${money(Math.abs(model.gain + model.netFlow), 1)} since quarter open`,
      headers: ['Capital bridge', 'USD'], rows: [['Opening assets', format(p.opening, 2)], ['Investment gain', format(model.gain, 2)], ['External flows', format(model.netFlow, 2)], ['Closing assets', format(model.nav, 2)]] },
    panel: { title: 'Where growth came from', note: `USD ${format(p.opening / 1000000)}m opening \u2192 USD ${format(model.nav / 1000000)}m closing.`,
      headers: ['Capital bridge', 'USD millions'], rows: [['Opening assets', format(p.opening / 1000000, 2)], ['Investment gains', format(model.gain / 1000000, 2)], ['Net subscriptions / redemptions', format(model.netFlow / 1000000, 2)], ['Closing assets', format(model.nav / 1000000, 2)]] }
  };
}

function attributionEvidence({ sleeves }: Pick<IDataset, 'sleeves'>, model: Pick<IModel, 'excess'>, sector: number): IEvidence {
  const active = sleeves[sector];
  return { title: 'Who earned the lead?', note: `${active.name} \u00b7 ${signed(active.contribution)} bp of ${signed(model.excess)} bp.`,
    headers: ['Sector', 'Contribution (bp)'], rows: sleeves.filter(s => !s.cash).map(s => [s.name, signed(s.contribution)]) };
}

export function detailEvidence(result: IDetailData, request: IDetailRequest, selection: IDetailSelection): IEvidence | IEvidenceReport {
  if (evidenceScope(request) !== result.scope) throw new Error('The evidence data does not match the requested view.');
  const found = result.data.valuations.findIndex(v => v.date === selection.selectedDate);
  const mark = found >= 0 ? found : Math.min(selection.mark, result.data.valuations.length - 1);
  let selected: IEvidence | undefined;
  if (result.scope === 'full' || result.scope === 'attribution') {
    const sectorFound = result.data.sleeves.findIndex(s => s.id === selection.selectedSectorId);
    const sector = sectorFound >= 0 ? sectorFound : Math.min(selection.sector, result.data.sleeves.length - 1);
    if (result.scope === 'full') {
      const report = evidence(result.data, calculate(result.data, selection.capped), { ...selection, mark, sector });
      if (request.kind === 'data') return report;
      selected = report[request.kind === 'metric' ? 'metrics' : request.kind === 'signal' ? 'signals' : 'panels'][request.index];
      if (!selected) throw new Error('The requested evidence is missing.');
      return selected;
    }
    selected = attributionEvidence(result.data, calculateAttribution(result.data), sector);
  } else if (result.scope === 'capital') {
    const report = capitalEvidence(result.data, calculateCapital(result.data));
    selected = request.kind === 'metric' ? report.metric : report.panel;
  } else {
    const report = performanceEvidence(result.data, calculatePerformance(result.data), mark);
    selected = request.kind === 'metric' ? report.metrics[request.index - 1] : request.kind === 'signal' ? report.signal : report.panel;
  }
  if (!selected) throw new Error('The requested evidence is missing.');
  return request.kind === 'metric' ? withProvenance(selected) : selected;
}
export interface IViewProps {
  data: IDataset;
  model: IModel;
  state: IViewState;
  narrow: boolean;
  onCap: (cap: boolean) => void;
  onMode: (mode: 'growth' | 'drawdown') => void;
  onMark: (mark: number) => void;
  onSector: (sector: number) => void;
  onTrace: (key: string) => void;
  onInspect: (kind: 'metric' | 'signal' | 'panel', index: number) => void;
}

export function DataTable({ headers, rows }: Pick<IEvidence, 'headers' | 'rows'>): React.ReactElement {
  return <div className="table-wrap"><table><thead><tr>{headers.map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => j ? <td key={j}>{cell}</td> : <th scope="row" key={j}>{cell}</th>)}</tr>)}</tbody></table></div>;
}

export function evidence(data: IDataset, model: IModel, state: IViewState): IEvidenceReport {
  const { portfolio: p, sleeves, regions } = data;
  const target = sleeves[model.target];
  const performance = performanceEvidence(data, model, state.mark);
  const capital = capitalEvidence(data, model);
  const metrics: IEvidence[] = [
    capital.metric, ...performance.metrics,
    { title: 'Sector stress loss', value: money(model.stress), note: `${format(model.weights[model.target] * p.shock / 100, 2)}% of NAV \u00b7 ${format(p.budget)}% risk budget`,
      headers: ['Assumption', 'Value'], rows: [['Target sleeve', target.name], ['Sector shock', `${format(p.shock)}%`], ['Modeled target weight', `${format(model.weights[model.target], 2)}%`], ['Risk budget', money(model.riskBudget)], ['Meaning', 'Isolated sector shock, all other holdings unchanged; not a forecast.']] }
  ];
  const signals: IEvidence[] = [
    { title: 'Cash after allocation', value: money(model.totals[model.cash]), note: state.capped ? 'Modeled cash raised; no trade placed.' : 'Recorded cash at quarter close.',
      headers: ['Allocation', 'Value'], rows: [['Cash', money(model.totals[model.cash])], ['Transferred weight', `${format(model.trim, 2)} pp`], ['Historical performance', 'Unchanged. Preview does not persist holdings.']] },
    { title: 'Five-day liquidity', value: `${format(model.liquidity, 1)}%`, note: 'Allocation-weighted liquid share of NAV.',
      headers: ['Sleeve', 'Weight', 'Five-day liquid share'], rows: sleeves.map((s, i) => [s.name, `${format(model.weights[i], 2)}%`, `${format(s.liquid, 2)}%`]) },
    performance.signal
  ];
  const over = model.weights[model.target] - model.limit;
  const panels: IEvidence[] = [
    performance.panel,
    { title: 'Capital footprint', note: state.capped ? `${format(100 - model.weights[model.cash])}% in issuers; remaining ${format(model.weights[model.cash])}% is cash.` : 'Issuer headquarters, not listing exchange.',
      headers: ['Region', 'Issuer weight'], rows: [...regions.map((r, i) => [r.name, `${format((model.sources[i] - model.links[i][model.cash]) / model.nav * 100, 2)}%`]), ['Cash', `${format(model.weights[model.cash], 2)}%`]] },
    { title: 'Where capital flows', note: state.trace ? 'Selected capital highlighted; select the label again to clear.' : state.capped ? `${money(model.nav * model.trim / 100)} moves to cash. NAV is unchanged.` : 'Select a label to trace its capital. Width encodes USD millions.',
      headers: ['Issuer region (USD m)', ...sleeves.map(s => s.name), 'Total'],
      rows: [...regions.map((r, i) => [r.name, ...model.links[i].map(v => format(v / 1000000, 2)), format(model.sources[i] / 1000000, 2)]), ['Total', ...model.totals.map(v => format(v / 1000000, 2)), format(model.nav / 1000000, 2)]] },
    { title: 'Capital allocation', note: `${target.name} ceiling ${format(model.limit)}% \u00b7 ${over > .001 ? `${format(over)} pp over mandate` : 'at or below mandate'}.`,
      headers: ['Sleeve', 'Current weight'], rows: sleeves.filter((_, i) => model.weights[i] > 0).map(s => [s.name, `${format(model.weights[sleeves.indexOf(s)], 2)}%`]) },
    attributionEvidence(data, model, state.sector),
    capital.panel,
    { title: 'Mandate stress test', note: `${format(p.shock)}% sector shock \u00b7 cap reduces modeled loss by USD ${format((model.heldStress - model.cappedStress) / 1000000, 2)}m.`,
      headers: ['Scenario', 'Target weight', 'Loss (USD m)'], rows: [['Current', `${format(model.originalWeights[model.target])}%`, format(model.heldStress / 1000000, 3)], ['Capped', `${format(Math.min(model.originalWeights[model.target], model.limit))}%`, format(model.cappedStress / 1000000, 3)], ['Budget', `${format(p.budget)}% of NAV`, format(model.riskBudget / 1000000, 3)]] }
  ];
  return { metrics: metrics.map(withProvenance), signals, panels };
}

export function Scenario({ capped, limit, onCap }: { capped: boolean; limit: number; onCap: (cap: boolean) => void }): React.ReactElement {
  return <div className="choices" aria-label="Allocation preview"><button className="choice" aria-pressed={!capped} onClick={() => onCap(false)}>Current weights</button>
    <button className="choice" aria-pressed={capped} onClick={() => onCap(true)}>Cap sector at {format(limit)}%</button></div>;
}

export default function ClosingBellView(props: IViewProps): React.ReactElement {
  const { data, model, state, onInspect } = props;
  const { metrics, signals, panels } = evidence(data, model, state);
  const selected = data.sleeves[state.sector], target = data.sleeves[model.target];
  const [lead, setLead] = React.useState(false);
  const date = new Date(`${data.portfolio.end}T12:00:00Z`);
  const quarter = `Q${Math.floor(date.getUTCMonth() / 3) + 1} ${date.getUTCFullYear()}`;
  const period = `${quarter} \u00b7 USD`;
  const modes = <div className="choices" aria-label="Performance view">
    <button className="choice" aria-pressed={state.mode === 'growth'} onClick={() => props.onMode('growth')}>{state.view === 'overview' ? 'Growth' : 'Growth of 100'}</button>
    <button className="choice" aria-pressed={state.mode === 'drawdown'} onClick={() => props.onMode('drawdown')}>Drawdown</button></div>;
  const chart = <PriceChart data={data} model={model} mode={state.mode} mark={state.mark} onMark={props.onMark} narrow={props.narrow} />;
  const legend = <div className="chart-key"><span><i style={{ borderColor: colors[0] }} />Portfolio</span><span><i className="dashed" style={{ borderColor: colors[1] }} />Benchmark</span></div>;
  const scenario = <Scenario capped={state.capped} limit={model.limit} onCap={props.onCap} />;
  const attributionScale = Math.max(1, ...data.sleeves.map(s => Math.abs(s.contribution))) / 64;
  const attribution = (ledger = false): React.ReactElement[] => data.sleeves.map((s, i) => !s.cash &&
    <button key={s.id} className={ledger ? `sector ${state.sector === i ? 'active' : ''}` : 'alpha-row'} aria-pressed={state.sector === i} onClick={() => { props.onSector(i); setLead(false); }}>
      <span>{s.name}</span>{ledger && <b>{signed(s.contribution)}</b>}<i><em style={{ left: `${s.contribution < 0 ? 30 - Math.abs(s.contribution) / attributionScale : 30}%`,
        width: `${Math.abs(s.contribution) / attributionScale}%`, background: s.contribution < 0 ? colors[2] : colors[0] }} /></i>{!ledger && <b>{signed(s.contribution)}</b>}</button>
  ).filter((node): node is React.ReactElement => !!node);
  const inspector = <div className="quote-inspector"><button aria-label="Previous valuation" disabled={state.mark === 0} onClick={() => props.onMark(state.mark - 1)}><Icon name="back" size={13} /></button>
    <span><b>{day(data.valuations[state.mark].date)}</b> &nbsp; Portfolio {format(data.valuations[state.mark].portfolio, 2)} / Benchmark {format(data.valuations[state.mark].benchmark, 2)}</span>
    <button aria-label="Next valuation" disabled={state.mark === data.valuations.length - 1} onClick={() => props.onMark(state.mark + 1)}><Icon name="arrow" size={13} /></button></div>;
  if (state.view === 'decision') return <>
    <div className="bell-mast"><div><span className="kicker">Investment committee / Quarter close</span><h1>Closing Bell<span>.</span></h1></div>
      <div className="closing-date"><i /><div>MARKET CLOSE<b>{new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(date).toUpperCase()} &nbsp; / &nbsp; USD</b></div></div></div>
    <div className="bell-layout"><section className="tape"><div className="tape-heading"><div className="micro">01 / MULTI-ASSET STRATEGY</div><span className="micro">TOTAL RETURN &middot; {quarter}</span></div>
      <div className="returns"><div><span>Portfolio</span><strong>{signed(model.returns, 2)}<small>%</small></strong></div><div><span>Benchmark</span><b>{signed(model.benchmarkReturn, 2)}%</b></div>
        <button aria-expanded={lead} onClick={() => { props.onSector(model.target); setLead(!lead); }}><span>Excess return <Icon name="up" size={12} /></span><b>{signed(model.excess)} bp</b></button></div>
      <div className="plot-nav">{legend}{modes}</div>{chart}{inspector}<Underwater values={model.pd} dates={data.valuations.map(v => v.date)} /></section>
      <aside className="ledger"><div className="micro">02 / RELATIVE ATTRIBUTION</div><h2>Behind the lead</h2>
        {lead ? <div className="lead-reveal"><b>{signed(target.contribution)} <small>bp</small></b><span>from {target.name.toLowerCase()}</span><b>{signed(model.excess - target.contribution)} <small>bp</small></b><span>from all other sectors</span></div> :
          <p>{target.contribution > model.excess && model.excess > 0 ? "One sector added more than the entire quarter's excess return." : 'Review each sector behind the relative result.'}</p>}
        <div className="ledger-head"><span>SECTOR</span><span>CONTRIB. / BP</span></div>{attribution(true)}<div className="ledger-total"><span>Total excess</span><b>{signed(model.excess)} bp</b></div></aside></div>
    <section className="risk-desk"><div><div className="micro">03 / RISK DESK &middot; {state.capped ? 'MODELED WEIGHTS' : 'CLOSING WEIGHTS'}</div><h3>{selected.name}</h3>
      <p>{selected.target && selected.contribution > model.excess && model.excess > 0 ?
        `One sector delivered more than the entire benchmark lead. The other sectors netted ${signed(model.excess - selected.contribution)} bp.` :
        `${selected.name} ${selected.contribution >= 0 ? 'added' : 'detracted'} ${format(Math.abs(selected.contribution))} basis points ${selected.contribution >= 0 ? 'to' : 'from'} relative return.`}</p></div>
      <div className="weight"><div><b>{format(model.weights[state.sector], 1)}%</b><span>portfolio weight</span></div>
        <i><em style={{ width: `${Math.min(100, model.weights[state.sector] * 2.5)}%` }} />{selected.limit !== undefined && <u style={{ left: `${Math.min(100, selected.limit * 2.5)}%` }} />}</i>
        <small>{selected.limit === undefined ? 'Aggregate; no single-sector limit' : `Mandate limit: ${format(selected.limit)}%`}</small></div>
      <div>{scenario}<p className="cap-note">{state.capped ? `${format(model.trim)} pp moved to cash; historical returns unchanged.` : `Preview the ${target.name.toLowerCase()} cap; no trade is placed.`}</p></div></section>
  </>;

  const allocations = data.sleeves.map((s, i) => ({ name: s.name, value: model.weights[i], text: `${format(model.weights[i])}%`, color: colors[i % colors.length] })).filter(s => s.value > 0);
  const bridge = [{ name: 'Investment gain', value: model.gain, text: money(model.gain) }, { name: 'Net subscriptions', value: model.netFlow, text: money(model.netFlow) }];
  const stressMax = Math.max(1, Math.ceil(Math.max(model.heldStress, model.cappedStress, model.riskBudget) / 2000000) * 2000000);
  const stressPercent = model.stress / model.nav * 100;
  const bulletMax = Math.max(1, Math.ceil(Math.max(stressPercent, data.portfolio.budget) / 2) * 2);
  const bodies = [
    <React.Fragment key="price"><div className="chart-toolbar">{legend}{modes}</div>{chart}</React.Fragment>,
    <Geography key="geo" data={data} model={model} mapUrl={world} />,
    <CapitalFlow key="capital" data={data} model={model} trace={state.trace} capped={state.capped} onTrace={props.onTrace} />,
    <Ring key="allocation" parts={allocations} center={`${format(model.weights[model.target])}%`} sub={target.name === 'Semiconductors' ? 'SEMIS' : 'TARGET'} />,
    <div key="alpha" className="alpha-chart">{attribution()}</div>,
    bridge.every(p => p.value >= 0) ? <Ring key="bridge" parts={bridge} center={money(model.gain + model.netFlow, 0)} sub="ADDED" /> : <DataTable key="bridge" {...panels[5]} />,
    <div key="stress" className="rank-chart">{[
      { name: 'As held', value: model.heldStress }, { name: `At ${format(model.limit)}% cap`, value: model.cappedStress }, { name: 'Risk budget', value: model.riskBudget }
    ].map((r, i) => <div key={r.name} className="rank-line"><span>{r.name}</span><i><em style={{ width: `${r.value / stressMax * 100}%`, background: colors[i] }} />
      {i < 2 && <u style={{ left: `${model.riskBudget / stressMax * 100}%` }} />}</i><b>{format(r.value / 1000000, 2)}m</b></div>)}</div>
  ];
  const sparks = [
    data.valuations.map((v, i) => data.portfolio.opening * v.portfolio / data.valuations[0].portfolio + (i === data.valuations.length - 1 ? model.netFlow : 0)),
    data.valuations.map(v => v.portfolio),
    data.valuations.map(v => (v.portfolio / data.valuations[0].portfolio - v.benchmark / data.valuations[0].benchmark) * 10000)
  ];
  return <>
    <div className="exec-mast"><div><div className="exec-eyebrow"><i />Capital markets / Investment committee</div><h1>Closing Bell<em>.</em></h1>
      <p>{model.excess > 0 && target.contribution > model.excess ? `A ${format(model.excess)} bp lead rests on one sector. Test the concentration before celebrating the quarter.` :
        `${signed(model.excess)} bp relative return. Review the drivers, exposure and mandate risk.`}</p></div>
      <div className="exec-command"><div className="exec-period">{period}<b>{state.capped ? 'Modeled allocation' : 'Quarter close'}</b></div>{scenario}</div></div>
    <div className="score-ribbon">{metrics.map((m, i) => <button key={m.title} className="score-tile" style={{ '--tile': colors[i] } as React.CSSProperties} onClick={() => onInspect('metric', i)}>
      <span className="score-label">{m.title}<Icon name="up" size={11} /></span><strong>{m.value}</strong><span className="score-visual">
        {i < 3 ? <Spark values={sparks[i]} /> : <span className="k-bullet"><i style={{ width: `${Math.min(100, stressPercent / bulletMax * 100)}%` }} /><b style={{ left: `${data.portfolio.budget / bulletMax * 100}%` }} /></span>}
      </span><small>{m.note}</small></button>)}</div>
    <div className="exec-grid grid-closing-bell">{panels.map((panel, i) => <section key={panel.title} className={`exec-panel p${i} ${i === 2 ? 'capital-flow' : i === 4 ? 'active-contribution' : ''}`}>
      <div className="exec-panel-head"><div className="panel-tag">{['01 / Indexed performance', '02 / Issuer exposure', '03 / Region to sleeve', '04 / Portfolio mix', '05 / Active contribution', '06 / Assets bridge', '07 / Downside scenario'][i]}</div>
        <button aria-label={`Inspect ${panel.title}`} title="Open figures and definitions" onClick={() => onInspect('panel', i)}><Icon name="up" size={13} /></button></div>
      <h2>{panel.title}</h2><div className="panel-content">{bodies[i]}</div><div className="panel-foot">{panel.note}</div></section>)}</div>
    <div className="signal-tape"><span className="tape-label"><Icon name="layers" size={14} />Operating signals</span>
      {signals.map((s, i) => <button key={s.title} onClick={() => onInspect('signal', i)}><span>{s.title}</span><b>{s.value}</b><Icon name="up" size={10} /></button>)}</div>
  </>;
}
