import * as React from 'react';
import { scaleLinear } from 'd3-scale';
import { line, curveMonotoneX } from 'd3-shape';
import type { Item } from '../data/model';
import { number, text } from '../data/model';
import { dateLabel, marketSummary, money, report, csv } from '../data/domain';
import { Button } from '@fluentui/react-components';
import { Kicker, download } from './ui';
import styles from './MsEmployeeHub.module.scss';

export function geometry(values: number[]): string {
  if (!values.length) return '';
  const min = Math.min(...values), max = Math.max(...values);
  const x = scaleLinear().domain([0, Math.max(1, values.length - 1)]).range([8, 632]);
  const y = scaleLinear().domain([Math.max(0, min - (max - min || 1) * .2), max + (max - min || 1) * .2]).range([170, 15]);
  return line<number>().x((_, i) => x(i)).y(value => y(value)).curve(curveMonotoneX)(values) || '';
}
export function MarketChart({ rows }: { rows: Item[] }): React.ReactElement {
  const [period, set] = React.useState(5);
  const selected = [...rows].sort((a, b) => text(a, 'Observed').localeCompare(text(b, 'Observed'))).slice(-period);
  if (!selected.length) return <p>No company-share illustration records yet.</p>;
  if (selected.length === 1) return <section className={styles.market}><Kicker>COMPANY-SHARE ILLUSTRATION</Kicker><h3>{money(number(selected[0], 'Close'), text(selected[0], 'CurrencyCode'))}</h3><p>{dateLabel(text(selected[0], 'Observed'))} · Add another closing price to compare dates.</p></section>;
  const stats = marketSummary(selected);
  const currency = text(selected[0], 'CurrencyCode');
  return <section className={styles.market}><Kicker>MSFT / COMPANY-SHARE ILLUSTRATION</Kicker><div className={styles.marketValue}><strong>{money(stats.latest, currency)}</strong><span>{stats.change >= 0 ? '+' : ''}{money(stats.change, currency)}<br />{stats.percentage.toFixed(2)}% over this period</span></div>
    <svg role="img" aria-label={`Illustrative closing-price history, ${currency}; exact values below`} viewBox="0 0 640 190"><path d={geometry(selected.map(r => number(r, 'Close')))} fill="none" stroke="currentColor" strokeWidth="3" /></svg>
    <div className={styles.row}><div className={styles.pills}>{[5, 22].map(p => <button key={p} aria-pressed={p === period} onClick={() => set(p)}>{p === 5 ? '1 week' : '1 month'}</button>)}</div><small>AS OF {dateLabel(text(selected[selected.length - 1], 'Observed'))}</small></div>
    <p className={styles.note}>Illustrative list data. Not a market feed or financial advice.</p>
    <details><summary>Exact closing values</summary><table><thead><tr><th>Date</th><th>Close ({currency})</th></tr></thead><tbody>{selected.map(r => <tr key={r.Id}><td>{dateLabel(text(r, 'Observed'))}</td><td>{money(number(r, 'Close'), currency)}</td></tr>)}</tbody></table></details>
  </section>;
}
export function Reports({ rows, now, doc }: { rows: Item[]; now: Date; doc: Document }): React.ReactElement {
  const [weeks, set] = React.useState(4), values = report(rows, now, weeks);
  const received = values.reduce((sum, r) => sum + r.received, 0), resolved = values.reduce((sum, r) => sum + r.resolved, 0);
  const hours = resolved ? values.reduce((sum, r) => sum + r.hours * r.resolved, 0) / resolved : 0;
  return <section className={styles.report}><div className={styles.row}><div><Kicker>SUPPORT / THE WORKING WEEK</Kicker><h2>A clearer view of the friction.</h2></div><div className={styles.pills}>{[4, 8].map(n => <button key={n} aria-pressed={weeks === n} onClick={() => set(n)}>{n} weeks</button>)}</div></div>
    <div className={styles.metrics}><div><strong>{received}</strong><span>received</span></div><div><strong>{resolved}</strong><span>resolved</span></div><div><strong>{resolved ? `${hours.toFixed(1)}h` : '-'}</strong><span>{resolved ? 'average resolution' : 'no resolutions yet'}</span></div></div>
    <svg role="img" aria-label="Requests received by week; exact values in the table below" viewBox="0 0 640 190"><path d={geometry(values.map(r => r.received))} fill="none" stroke="currentColor" strokeWidth="3" /></svg>
    <p>These measures derive from the site&apos;s request dates, not a live ITSM feed. Average resolution is weighted by resolved requests; cancelled requests are not resolutions.</p>
    <table><caption>Weekly support records</caption><thead><tr><th>Week ending</th><th>Received</th><th>Resolved</th><th>Avg hours</th></tr></thead><tbody>{values.map(r => <tr key={r.label}><td>{r.label}</td><td>{r.received}</td><td>{r.resolved}</td><td>{r.hours.toFixed(1)}</td></tr>)}</tbody></table>
    <Button onClick={() => download(doc, csv([['Week ending', 'Received', 'Resolved', 'Average hours'], ...values.map(r => [r.label, r.received, r.resolved, r.hours.toFixed(1)])]), 'text/csv;charset=utf-8', 'employee-hub-support.csv')}>Download this report</Button>
  </section>;
}
