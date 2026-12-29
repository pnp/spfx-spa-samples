import * as React from 'react';
import { scaleLinear } from 'd3-scale';
import { line, pie } from 'd3-shape';
import { type IDataset } from '../application/contracts';
import { type IModel, colors, day, format, money } from '../application/model';
import { capitalGeometry } from '../application/chartGeometry';

export function Icon({ name, size = 16 }: { name: string; size?: number }): React.ReactElement {
  const paths: Record<string, string> = {
    up: 'M5 19 19 5M6 5h13v13', arrow: 'M4 12h16m-6-6 6 6-6 6', back: 'M20 12H4m6-6-6 6 6 6',
    close: 'm5 5 14 14m0-14L5 19', reset: 'M4 10a8 8 0 1 1 1 8M4 4v6h6',
    expand: 'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
    data: 'M3 9h18M9 9v11M3 4h18v16H3Z', layers: 'm2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
    sun: 'M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l-2 2',
    menu: 'M4 6h16M4 12h16M4 18h16'
  };
  return <svg className="icon" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {name === 'sun' && <circle cx="12" cy="12" r="4" />}<path d={paths[name] || paths.up} />
  </svg>;
}

export function Spark({ values }: { values: number[] }): React.ReactElement {
  const min = Math.min(...values), max = Math.max(...values);
  const points = values.map((v, i) => `${2 + 87 * i / Math.max(1, values.length - 1)},${31 - 25 * (v - min) / (max - min || 1)}`);
  return <svg className="k-spark" viewBox="0 0 92 35" aria-hidden="true">
    <path d={`M${points.join(' L')} L89 33H2Z`} fill="currentColor" opacity=".10" />
    <path d={`M${points.join(' L')}`} stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinejoin="round" />
    <circle cx="89" cy={31 - 25 * (values[values.length - 1] - min) / (max - min || 1)} r="2.6" />
  </svg>;
}

export function PriceChart({ data, model, mode, mark, onMark, narrow }: {
  data: IDataset; model: IModel; mode: 'growth' | 'drawdown'; mark: number; onMark: (mark: number) => void; narrow: boolean;
}): React.ReactElement {
  const gradient = `price-${React.useId().replace(/:/g, '')}`;
  const growth = mode === 'growth';
  const p = growth ? data.valuations.map(v => v.portfolio / data.valuations[0].portfolio * 100) : model.pd;
  const b = growth ? data.valuations.map(v => v.benchmark / data.valuations[0].benchmark * 100) : model.bd;
  const left = narrow ? 27 : 43, end = narrow ? 283 : 730, width = narrow ? 366 : 858;
  const start = Date.parse(data.valuations[0].date);
  const duration = Date.parse(data.valuations[data.valuations.length - 1].date) - start;
  const xScale = scaleLinear().domain([start, start + duration]).range([left, end]);
  const x = (i: number): number => xScale(Date.parse(data.valuations[i].date));
  const low = growth ? Math.floor(Math.min(...p, ...b) / 2) * 2 : -Math.max(3, Math.ceil(Math.abs(Math.min(...p, ...b))));
  const high = growth ? Math.max(low + 8, Math.ceil(Math.max(...p, ...b) / 2) * 2) : 0;
  const y = scaleLinear().domain(growth ? [low, high] : [low, 0]).range(growth ? [165, 5] : [176, 35]);
  const path = (values: number[]): string => {
    const result = line<number>().x((_, i) => x(i)).y(value => y(value))(values);
    if (!result || /NaN|Infinity/.test(result)) throw new Error('Performance chart received invalid geometry.');
    return result;
  };
  const ticks = Array.from({ length: 4 }, (_, i) => growth ? low + i * (high - low) / 4 : i * low / 3);
  const labels = Array.from(new Set([0, Math.round((p.length - 1) / 3), Math.round((p.length - 1) * 2 / 3), p.length - 1]));
  return <svg className="chart price-figure" viewBox={`0 0 ${width} 209`} role="img" tabIndex={0}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        onMark(Math.max(0, Math.min(p.length - 1, mark + (event.key === 'ArrowLeft' ? -1 : 1))));
      }
    }}
    aria-label={`${growth ? 'Growth of 100' : 'Drawdown'}: portfolio ${format(p[p.length - 1], 2)}, benchmark ${format(b[b.length - 1], 2)}. Use left and right arrows to inspect dates. Exact observations are available through Inspect.`}>
    <title>{growth ? 'Indexed performance' : 'Drawdown from running peak'}</title>
    <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--area-top)" stopOpacity=".35" /><stop offset="1" stopColor="var(--area-bottom)" stopOpacity="0" /></linearGradient></defs>
    {ticks.map(v => <g key={v}><path d={`M${left} ${y(v)}H${end}`} stroke="var(--chart-line)" strokeDasharray="2 5" /><text x={left - 7} y={y(v) + 4} textAnchor="end" fill="var(--muted)" fontSize="10">{format(v, growth ? 0 : 1)}{growth ? '' : '%'}</text></g>)}
    {labels.map(i => <g key={i}><path d={`M${x(i)} 18v159`} stroke="var(--chart-grid)" strokeDasharray="2 5" /><text x={x(i)} y="197" textAnchor={i === 0 ? 'start' : 'middle'} fill="var(--chart-label)" fontSize="10">{day(data.valuations[i].date).toUpperCase()}</text></g>)}
    <path d={`${path(p)} L${end} 177H${left}Z`} fill={`url(#${gradient})`} />
    <path d={path(b)} fill="none" stroke="var(--benchmark)" strokeWidth="2.1" strokeDasharray="6 4" strokeLinejoin="round" />
    <path d={path(p)} fill="none" stroke="var(--performance)" strokeWidth="3.1" strokeLinejoin="round" />
    <path d={`M${x(mark)} 21V176`} stroke="var(--muted)" strokeDasharray="2 4" />
    <circle cx={x(mark)} cy={y(p[mark])} r="5" fill="var(--point-fill)" stroke="var(--point-stroke)" strokeWidth="2" />
    <text x={Math.min(end - 56, Math.max(left + 2, x(mark) - 22))} y="13" fill="var(--muted)" fontSize="10">{day(data.valuations[mark].date).toUpperCase()}</text>
    <circle cx={end} cy={y(p[p.length - 1])} r="4" fill="var(--signal)" />
    <text x={end + 8} y={y(p[p.length - 1]) + (growth ? 3 : -6)} fill="var(--portfolio-label)" fontSize="11">PORT. {format(p[p.length - 1], 1)}{growth ? '' : '%'}</text>
    <text x={end + 8} y={y(b[b.length - 1]) + (growth ? 4 : 13)} fill="var(--benchmark-label)" fontSize="11">BMK. {format(b[b.length - 1], 1)}{growth ? '' : '%'}</text>
    {p.map((_, i) => {
      const a = i ? (x(i) + x(i - 1)) / 2 : left;
      const right = i < p.length - 1 ? (x(i) + x(i + 1)) / 2 : end;
      return <rect key={data.valuations[i].id} x={a} y="15" width={right - a} height="164" fill="transparent"
        className="valuation-hit" onClick={() => onMark(i)}><title>{day(data.valuations[i].date)}: portfolio {format(p[i], 2)}, benchmark {format(b[i], 2)}</title></rect>;
    })}
  </svg>;
}

export function Underwater({ values, dates }: { values: number[]; dates: string[] }): React.ReactElement {
  const x = scaleLinear().domain([Date.parse(dates[0]), Date.parse(dates[dates.length - 1])]).range([43, 730]);
  const d = line<number>().x((_, i) => x(Date.parse(dates[i]))).y(v => 9 - v * 10)(values);
  if (!d) throw new Error('Drawdown chart requires valuation observations.');
  return <div className="draw-strip"><span>UNDERWATER<br /><b>{format(Math.min(...values), 2)}% trough</b></span>
    <svg viewBox="40 0 700 48" preserveAspectRatio="none" role="img" aria-label={`Portfolio drawdown: ${format(Math.min(...values), 2)}% trough`}>
      <path d={`${d} L730 9H43Z`} fill="var(--signal3)" fillOpacity=".72" /><path d={d} fill="none" stroke="var(--signal3)" strokeWidth="1.5" />
    </svg></div>;
}

export interface IRingPart { name: string; value: number; text: string; color?: string; }
export function Ring({ parts, center, sub }: { parts: IRingPart[]; center: string; sub: string }): React.ReactElement {
  const arcs = pie<IRingPart>().sort(null).value(p => Math.max(0, p.value))(parts);
  return <div className="ring-chart"><svg viewBox="0 0 112 112" role="img" aria-label={parts.map(p => `${p.name}: ${p.text}`).join('; ')}>
    <circle cx="56" cy="56" r="44" fill="none" stroke="var(--track)" strokeWidth="12" />
    {parts.map((p, i) => {
      const amount = (arcs[i].endAngle - arcs[i].startAngle) / (2 * Math.PI) * 100;
      const old = arcs[i].startAngle / (2 * Math.PI) * 100;
      return <circle key={p.name} className="ring-segment" cx="56" cy="56" r="44" fill="none" stroke={p.color || colors[i % colors.length]}
        strokeWidth="12" pathLength="100" strokeDasharray={`${Math.max(0, amount - .7)} 100`} strokeDashoffset={-old} transform="rotate(-90 56 56)" />;
    })}
    <text x="56" y="58" textAnchor="middle" fill="var(--ink)" fontSize="21" fontWeight="600">{center}</text>
    <text x="56" y="71" textAnchor="middle" fill="var(--muted)" fontSize="8">{sub}</text>
  </svg><div className="ring-legend">{parts.map((p, i) => <div key={p.name}><i style={{ background: p.color || colors[i % colors.length] }} /><span>{p.name}</span><b>{p.text}</b></div>)}</div></div>;
}

export function Geography({ data, model, mapUrl }: { data: IDataset; model: IModel; mapUrl: string }): React.ReactElement {
  return <div className="geo-view"><svg viewBox="0 0 885 353" role="img" aria-label="Issuer exposure by region; exact percentages follow.">
    <image href={mapUrl} width="885" height="353" opacity=".42" />
    {data.regions.map((r, i) => {
      const value = (model.sources[i] - model.links[i][model.cash]) / model.nav * 100;
      const x = (r.longitude + 150) * 2.65, y = (72 - r.latitude) * 2.65, radius = Math.sqrt(Math.max(0, value)) * 3.3;
      return <g key={r.id}><title>{r.name}: {format(value, 1)}%</title><circle cx={x} cy={y} r={radius + 6} fill="none" stroke={colors[i % colors.length]} strokeWidth="1.7" />
        <circle className="exposure-marker" cx={x} cy={y} r={radius} fill={colors[i % colors.length]} opacity=".92" /><circle cx={x} cy={y} r="3" fill="var(--paper)" /></g>;
    })}</svg><div className="geo-key">{data.regions.map((r, i) => <span key={r.id}><i style={{ background: colors[i % colors.length] }} />{r.name} <b>{format((model.sources[i] - model.links[i][model.cash]) / model.nav * 100, 1)}%</b></span>)}</div></div>;
}

export function CapitalFlow({ data, model, trace, onTrace, capped }: {
  data: IDataset; model: IModel; trace: string; onTrace: (key: string) => void; capped: boolean;
}): React.ReactElement {
  const prefix = React.useId().replace(/:/g, '');
  const graph = capitalGeometry(data, model);
  const active = (source: string, target: string): boolean => trace === source || trace === target;
  return <><div className="capital-key"><span>Issuer regions at close</span><span>USD m</span><span>{capped ? 'Modeled mix' : 'Closing mix'}</span></div>
    <div className="capital-sankey">
      <div className="capital-side capital-origin">{graph.nodes.filter(n => n.node.side === 'region').map(n => <button key={n.node.id} className="capital-node"
        aria-label={`Trace ${data.regions[n.node.index].name}, ${money(n.value)}`} aria-pressed={trace === n.node.id} onClick={() => onTrace(n.node.id)} style={{ top: `${(n.y0 + n.y1) / 2 / graph.height * 100}%` }}>
        <span>{data.regions[n.node.index].name}</span><b>{money(n.value)}</b></button>)}</div>
      <svg viewBox={`0 0 240 ${graph.height}`} preserveAspectRatio="none" role="img" aria-label="Capital from issuer regions to portfolio sleeves. Ribbon width represents USD millions. Select a label to trace.">
        <defs>{data.sleeves.map((s, j) => <linearGradient key={s.id} id={`${prefix}-band-${j}`}><stop stopColor={colors[j % colors.length]} stopOpacity=".42" /><stop offset="1" stopColor={colors[j % colors.length]} /></linearGradient>)}</defs>
        <path className="capital-guides" d="M60 4V176 M120 4V176 M180 4V176" />
        {graph.links.sort((a, b) => Number(active(a.source.id, a.target.id)) - Number(active(b.source.id, b.target.id)) || b.value - a.value).map(link =>
          <path key={link.id} className={`capital-band ${trace ? active(link.source.id, link.target.id) ? 'is-active' : 'is-muted' : ''}`}
            d={link.path} fill={`url(#${prefix}-band-${link.target.index})`} stroke="var(--ink)" strokeWidth=".4" vectorEffect="non-scaling-stroke">
            <title>{data.regions[link.source.index].name} to {data.sleeves[link.target.index].name}: {money(link.value)}</title></path>)}
        {graph.nodes.map(n => <rect key={n.node.id} x={n.x0} y={n.y0} width={n.x1 - n.x0} height={n.y1 - n.y0}
          fill={n.node.side === 'region' ? 'var(--muted)' : colors[n.node.index % colors.length]} />)}
      </svg>
      <div className="capital-side capital-destination">{graph.nodes.filter(n => n.node.side === 'sleeve').map(n => <button key={n.node.id} className="capital-node"
        aria-label={`Trace ${data.sleeves[n.node.index].name}, ${money(n.value)}`} aria-pressed={trace === n.node.id} onClick={() => onTrace(n.node.id)}
        style={{ top: `${(n.y0 + n.y1) / 2 / graph.height * 100}%`, '--node-color': colors[n.node.index % colors.length] } as React.CSSProperties}>
        <span>{data.sleeves[n.node.index].name}</span><b>{money(n.value)}</b></button>)}</div>
    </div></>;
}
