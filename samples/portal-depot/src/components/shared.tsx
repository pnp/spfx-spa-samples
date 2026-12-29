import * as React from 'react';
import { Button, Input, Spinner, Textarea } from '@fluentui/react-components';
import { ApplicationServices, Item, ListKey, numeric, text } from '../core/contracts';
import { displayDate, Records, rows } from '../ui/domain';
import logo from '../assets/c.png';
import yard from '../assets/yard.svg';
import worker from '../assets/worker.jpg';
import crew from '../assets/depot-crew.webp';
import profile from '../assets/depot-profile.webp';
import newsOne from '../assets/depot-news-1.webp';
import newsFour from '../assets/depot-news-4.webp';
import newsFive from '../assets/depot-news-5.webp';
import provisioning from '../assets/provisioning.gif';
import poster from '../assets/provisioning-static.svg';
import styles from './DepotPortal.module.scss';

export interface DeskContext {
  readonly data: Records;
  readonly depot: Item;
  readonly settings: Item;
  readonly services: ApplicationServices;
  readonly ownerDocument: Document;
  readonly route: string;
  readonly query: string;
  readonly busy: boolean;
  readonly go: (route: string) => void;
  readonly run: (work: () => Promise<void>, success?: string, refresh?: boolean) => Promise<void>;
  readonly selection: (kind: 'ToolPin' | 'Reading' | 'Agenda' | 'NoticeRead', target: Item, active: boolean) => Promise<void>;
  readonly isSelected: (kind: string, target: Item, fallback?: boolean) => boolean;
  readonly prepare: () => Promise<void>;
  readonly inspect: (kind: 'returns' | 'stock') => void;
  readonly refresh: () => void;
}
export const Desk = React.createContext<DeskContext | undefined>(undefined);
export function useDesk(): DeskContext {
  const context = React.useContext(Desk);
  if (!context) throw new Error('Depot desk context is missing.');
  return context;
}
export const assets = {
  logo, yard, worker, crew, profile,
  'depot-news-1.webp': newsOne,
  'depot-news-4.webp': newsFour,
  'depot-news-5.webp': newsFive,
  provisioning, poster
};
export function articleImage(item: Item): string | undefined {
  const key = item.values.ImageAsset;
  if (key === null || key === undefined || key === '') return undefined;
  if (key === 'depot-news-1.webp' || key === 'depot-news-4.webp' || key === 'depot-news-5.webp') return assets[key];
  throw new Error(`${item.key}: ImageAsset is not a bundled approved image.`);
}
export function Eyebrow({ children }: { children: React.ReactNode }): React.ReactElement {
  return <p className={styles.eyebrow}>{children}</p>;
}
export function Head({ kicker, title, lead }: { kicker: string; title: string; lead?: string }): React.ReactElement {
  return <header className={styles.pagehead}><Eyebrow>{kicker}</Eyebrow><h1>{title}</h1>{lead && <p className={styles.lead}>{lead}</p>}</header>;
}
export function Link({ to, children, className }: { to: string; children: React.ReactNode; className?: string }): React.ReactElement {
  const { go } = useDesk();
  return <a className={className} href={`#${to}`} onClick={event => {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && event.button === 0) { event.preventDefault(); go(to); }
  }}>{children}</a>;
}
export function Cta({ to, children }: { to: string; children: React.ReactNode }): React.ReactElement {
  return <Link to={to} className={styles.cta}>{children}</Link>;
}
export function Row({ to, index, title, description }: { to: string; index?: string; title: string; description?: string }): React.ReactElement {
  return <Link to={to} className={styles.rowlink}><span className={styles.index}>{index || '↗'}</span><span><strong>{title}</strong>{description && <small>{description}</small>}</span><span aria-hidden="true">↗</span></Link>;
}
export function Facts({ pairs }: { pairs: readonly (readonly [string, React.ReactNode])[] }): React.ReactElement {
  return <dl className={styles.facts}>{pairs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}
export function Empty({ children }: { children: React.ReactNode }): React.ReactElement {
  return <p className={styles.empty}>{children}</p>;
}
export function Loading({ label = 'Reading fresh SharePoint records…' }: { label?: string }): React.ReactElement {
  return <div className={styles.loading} role="status" aria-busy="true"><Spinner size="small" label={label} /><div className={styles.skeleton} /><div className={styles.skeleton} /></div>;
}
export function Failure({ error, retry }: { error: string; retry: () => void }): React.ReactElement {
  return <section className={styles.failure} role="alert"><Eyebrow>Source needs attention</Eyebrow><h2>We could not verify this view.</h2><p>{error}</p><Button onClick={retry}>Retry fresh read</Button><p>Check list access and the source records. No sample values have been substituted.</p></section>;
}
export class SurfaceBoundary extends React.Component<{ children: React.ReactNode; retry: () => void }, { error?: string }> {
  public state: { error?: string } = {};
  public static getDerivedStateFromError(error: Error): { error: string } { return { error: error.message }; }
  public render(): React.ReactNode {
    return this.state.error ? <Failure error={this.state.error} retry={() => { this.setState({ error: undefined }); this.props.retry(); }} /> : this.props.children;
  }
}
export function ReadTime({ value }: { value?: string }): React.ReactElement {
  return <span>{value ? `Read ${new Date(value).toLocaleTimeString('en-GB')}` : 'No successful read'}</span>;
}
export function SourceLinks({ lists }: { lists: readonly ListKey[] }): React.ReactElement {
  const { services } = useDesk();
  return <div className={styles.sourceLinks}>{lists.map(list => <a key={list} href={services.repository.listUrl(list)} target="_blank" rel="noreferrer">{list} ↗</a>)}</div>;
}
export function TextForm({ fields, submit, label }: {
  fields: readonly { name: string; label: string; max: number; multiline?: boolean }[];
  submit: (values: Readonly<Record<string, string>>) => Promise<void>;
  label: string;
}): React.ReactElement {
  const { busy, services } = useDesk();
  const [values, setValues] = React.useState<Record<string, string>>({});
  return <form className={styles.form} onSubmit={event => { event.preventDefault(); void submit(values); }}>
    {fields.map(field => <label key={field.name}>{field.label}{field.multiline
      ? <Textarea required maxLength={field.max} resize="vertical" value={values[field.name] || ''} onChange={(_, data) => setValues(old => ({ ...old, [field.name]: data.value }))} />
      : <Input required maxLength={field.max} value={values[field.name] || ''} onChange={(_, data) => setValues(old => ({ ...old, [field.name]: data.value }))} />}</label>)}
    {!services.web.canAddItems && <p role="note">Read-only access: you cannot save preparation notes in this web.</p>}
    <Button type="submit" appearance="primary" disabled={busy || !services.web.canAddItems}>{busy ? 'Saving and verifying…' : label}</Button>
  </form>;
}
export function eventRoute(event: Item): string { return `event-${event.key}`; }
export function articleRoute(article: Item): string { return text(article, 'Kind') === 'Leadership' ? 'ceo-letter' : text(article, 'Kind') === 'Manual' ? 'handover' : `news-${article.key}`; }
export function selectedEvents(data: Records, depot: Item): readonly Item[] {
  return rows(data, 'Events').filter(item => item.values.Depot === null || item.values.Depot === undefined || numeric(item, 'Depot') === depot.id)
    .slice().sort((a, b) => text(a, 'StartsAt').localeCompare(text(b, 'StartsAt')));
}
export function dateLeaf(value: string): React.ReactElement {
  return <span className={styles.dateLeaf}><strong>{displayDate(value, { day: '2-digit', month: undefined, year: undefined })}</strong><small>{displayDate(value, { day: undefined, month: 'short', year: undefined })}</small></span>;
}
export function download(ownerDocument: Document, filename: string, content: string, type: string): void {
  const urlApi = ownerDocument.defaultView?.URL;
  if (!urlApi) throw new Error('Downloads are unavailable in this host.');
  const url = urlApi.createObjectURL(new Blob([content], { type }));
  const anchor = ownerDocument.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.hidden = true;
  ownerDocument.body.appendChild(anchor); anchor.click(); anchor.remove();
  ownerDocument.defaultView?.setTimeout(() => urlApi.revokeObjectURL(url), 1000);
}
