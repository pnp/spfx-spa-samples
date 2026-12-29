import * as React from 'react';
import { createDOMRenderer, RendererProvider } from '@griffel/react';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, FluentProvider, Input, ProgressBar, webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { DepotPortalProps, Item, ItemValues, numeric, SetupProgress, sourceVersion, text } from '../core/contracts';
import { errorMessage, one, own, Records, related, returnSummary, rows, selectedDepot } from '../ui/domain';
import { allLists, knownRoute, navigation, routeLists, routeTitle, shortcuts } from '../ui/routes';
import { useFresh } from '../ui/useFresh';
import { forDisplay } from '../data/display';
import { COUNTS, SCHEMA, schemaFor } from '../data/schema';
import Dashboard, { StockChart } from './Dashboard';
import { Articles, Dining, Tools, Treasury } from './Editorial';
import { Employee } from './Employee';
import { Equipment, Events, Manual, Network, newKey, Notice, Receipt, ReturnControl, Rota } from './Operations';
import { Definitions, Directory, Help, NotFound, Profile, Search } from './Utilities';
import { assets, Desk, DeskContext, Eyebrow, Failure, Facts, Loading, ReadTime, SourceLinks, SurfaceBoundary } from './shared';
import styles from './DepotPortal.module.scss';

function hashRoute(ownerDocument: Document): string {
  const hash = ownerDocument.defaultView?.location.hash.slice(1) || 'home';
  return hash.length <= 500 ? hash : 'home';
}
export default function DepotPortal(props: DepotPortalProps): React.ReactElement {
  const { ownerDocument } = props;
  const renderer = React.useMemo(() => createDOMRenderer(ownerDocument), [ownerDocument]);
  const media = React.useMemo(() => ownerDocument.defaultView?.matchMedia?.('(prefers-color-scheme: dark)'), [ownerDocument]);
  const [deviceDark, setDeviceDark] = React.useState(!!media?.matches);
  const [override, setOverride] = React.useState<boolean>();
  const dark = override ?? deviceDark;
  React.useEffect(() => {
    const update = (): void => setDeviceDark(!!media?.matches);
    media?.addEventListener('change', update);
    return () => media?.removeEventListener('change', update);
  }, [media]);
  const services = React.useMemo(() => ({ ...props.services, repository: forDisplay(props.services.repository) }), [props.services]);
  React.useEffect(() => () => services.repository.display?.invalidate(), [services]);
  const theme = React.useMemo(() => ({
    ...(dark ? webDarkTheme : webLightTheme),
    colorBrandBackground: dark ? '#ffae7e' : '#303b2e',
    colorBrandBackgroundHover: dark ? '#ffc39f' : '#44543f',
    colorBrandBackgroundPressed: dark ? '#ff985c' : '#202a20',
    colorNeutralForegroundOnBrand: dark ? '#20291f' : '#fff9e7',
    colorNeutralBackground1: dark ? '#222820' : '#eae7d9',
    colorNeutralForeground1: dark ? '#f1ecda' : '#252c25',
    borderRadiusMedium: '0px',
    borderRadiusSmall: '0px',
    fontFamilyBase: '"Segoe UI", Arial, sans-serif'
  }), [dark]);
  return <RendererProvider renderer={renderer}><FluentProvider targetDocument={ownerDocument} theme={theme} style={{ backgroundColor: dark ? '#222820' : '#eae7d9', color: dark ? '#f1ecda' : '#252c25' }} className={`${styles.depotPortal} ${dark ? styles.dark : ''} ${props.layout === 'viewport' ? styles.viewport : ''}`}>
    <Application {...props} key={`${services.web.url}|${services.web.id}|${services.web.userId}`} services={services} dark={dark} toggleTheme={() => setOverride(!dark)} useDevice={() => setOverride(undefined)} />
  </FluentProvider></RendererProvider>;
}
function Application({ services, ownerDocument, synchronizeHash = false, previewLabel, dark, toggleTheme, useDevice }: DepotPortalProps & { dark: boolean; toggleTheme: () => void; useDevice: () => void }): React.ReactElement {
  const [location, setLocation] = React.useState(() => synchronizeHash ? hashRoute(ownerDocument) : 'home');
  const [setup, setSetup] = React.useState<SetupProgress>({ state: 'checking', stage: 'Inspecting current-web readiness', completed: 0, total: 0 });
  const [setupAttempt, setSetupAttempt] = React.useState(0);
  const setupController = React.useRef<AbortController>();
  const startLock = React.useRef(false), writeLock = React.useRef(false);
  const releaseSetup = (): void => { startLock.current = false; };
  const releaseWrite = (): void => { writeLock.current = false; };
  const [busy, setBusy] = React.useState(false), [feedback, setFeedback] = React.useState(''), [writeError, setWriteError] = React.useState('');
  const [menu, setMenu] = React.useState(false), [search, setSearch] = React.useState('');
  const [inspector, setInspector] = React.useState<'returns' | 'stock'>();
  const [inspectorKind, setInspectorKind] = React.useState<'returns' | 'stock'>('returns');
  const [portal, setPortal] = React.useState<HTMLDivElement | null>(null);
  const lastFocus = React.useRef<HTMLElement | null>(null);
  const mainRef = React.useRef<HTMLElement>(null);
  const instanceId = React.useId().replace(/:/g, '');
  const [route, encodedQuery = ''] = location.split('?');
  const query = new URLSearchParams(encodedQuery).get('q') || '';
  const [verifying, setVerifying] = React.useState(false);
  const source = useFresh(services.repository, routeLists(route), ownerDocument, location, setup.state === 'ready', !inspector && !busy && !verifying);
  const recheck = (): void => {
    if (verifying || busy || startLock.current) return;
    services.repository.display?.invalidate();
    setVerifying(true);
    setSetupAttempt(value => value + 1);
  };
  const go = React.useCallback((next: string): void => {
    const name = next.split('?')[0];
    if (!knownRoute(name)) { setLocation('missing'); return; }
    setInspector(undefined); setMenu(false); setWriteError(''); setFeedback('');
    if (synchronizeHash && ownerDocument.defaultView) {
      if (hashRoute(ownerDocument) === next) source.refresh();
      else ownerDocument.defaultView.location.hash = next;
    } else {
      if (next === location) source.refresh();
      setLocation(next);
    }
  }, [synchronizeHash, ownerDocument, location, source.refresh]);
  React.useEffect(() => {
    if (!synchronizeHash) return;
    const change = (): void => { setLocation(hashRoute(ownerDocument)); setInspector(undefined); setWriteError(''); };
    ownerDocument.defaultView?.addEventListener('hashchange', change);
    return () => ownerDocument.defaultView?.removeEventListener('hashchange', change);
  }, [ownerDocument, synchronizeHash]);
  React.useEffect(() => { mainRef.current?.focus({ preventScroll: true }); }, [location]);
  React.useEffect(() => {
    const controller = new AbortController();
    setupController.current = controller;
    let active = true;
    const deadline = setTimeout(() => {
      if (!active) return;
      active = false;
      controller.abort();
      setVerifying(false);
      setSetup({ state: 'failed', stage: 'Readiness inspection timed out', completed: 0, total: 0, message: 'The read-only readiness check exceeded 30 seconds. No data was changed. Use Inspect again to retry; provisioning is not required for an existing Ready installation.' });
    }, 30000);
    setSetup(old => old.state === 'ready' ? old : { state: 'checking', stage: 'Inspecting current-web readiness', completed: 0, total: 0 });
    services.provisioning.inspect(controller.signal).then(result => {
      clearTimeout(deadline);
      if (!active) return;
      setVerifying(false);
      setSetup(result);
      if (result.state === 'ready' && setupAttempt) {
        services.repository.display?.invalidate();
        source.refresh();
      }
    }).catch((error: unknown) => {
      clearTimeout(deadline);
      if (active) {
        setVerifying(false);
        setSetup({ state: 'failed', stage: 'Readiness inspection failed', completed: 0, total: 0, message: errorMessage(error) });
      }
    });
    return () => { active = false; clearTimeout(deadline); controller.abort(); };
  }, [services, setupAttempt, source.refresh]);
  React.useEffect(() => () => setupController.current?.abort(), []);
  const startSetup = async (samples: boolean, repair?: SetupProgress['repair']): Promise<void> => {
    if (startLock.current) return;
    startLock.current = true;
    const controller = new AbortController();
    setupController.current = controller;
    setSetup({ state: 'running', stage: 'Starting consented setup', completed: 0, total: 0 });
    try {
      if (repair) {
        if (!services.provisioning.repair) throw new Error('Contact the site owner for recovery.');
        await services.provisioning.repair(repair.list, repair.originalId, controller.signal);
      } else {
        await services.provisioning.start(progress => { if (!controller.signal.aborted && progress.state !== 'ready') setSetup(progress); }, controller.signal, samples);
      }
      if (!controller.signal.aborted) setSetupAttempt(value => value + 1);
    } catch (error) {
      if (!controller.signal.aborted) setSetup(previous => ({ ...previous, state: 'failed', message: errorMessage(error) }));
    } finally { releaseSetup(); }
  };
  const run = async (work: () => Promise<void>, success?: string, refresh = true): Promise<void> => {
    if (writeLock.current) return;
    writeLock.current = true; setBusy(true); setWriteError(''); setFeedback('');
    try {
      await work();
      setFeedback(success || 'Action completed and verified.');
      if (refresh) source.refresh();
    } catch (error) { setWriteError(errorMessage(error)); source.refresh(); }
    finally { releaseWrite(); setBusy(false); }
  };
  const inspect = (kind: 'returns' | 'stock'): void => {
    const active = ownerDocument.activeElement;
    lastFocus.current = active && 'focus' in active ? active as HTMLElement : null;
    setInspectorKind(kind);
    setInspector(kind);
  };
  const closeInspector = (): void => {
    setInspector(undefined);
    ownerDocument.defaultView?.requestAnimationFrame(() => lastFocus.current?.focus());
  };
  const selectionKey = (kind: string, target: Item): string =>
    `u-${services.web.userId}-${kind.toLowerCase()}-${target.key}${kind === 'NoticeRead' ? `-${text(target, 'Edition')}` : ''}`;
  const selection = async (kind: 'ToolPin' | 'Reading' | 'Agenda' | 'NoticeRead', target: Item, active: boolean): Promise<void> => run(async () => {
    if (!services.web.canAddItems) throw new Error('You do not have permission to save list items.');
    const field = kind === 'ToolPin' ? 'Tool' : kind === 'Reading' ? 'Article' : kind === 'Agenda' ? 'Event' : 'Notice';
    const list = kind === 'ToolPin' ? 'Tools' : kind === 'Reading' ? 'Articles' : kind === 'Agenda' ? 'Events' : 'Notices';
    const fresh = await services.repository.readMany([list, 'UserSelections']);
    const currentTarget = one(rows(fresh, list).filter(item => item.id === target.id && item.key === target.key), 'selection target');
    if (kind === 'NoticeRead' && text(currentTarget, 'Edition') !== text(target, 'Edition')) throw new Error('This notice edition changed. Refresh and read the new notice.');
    const key = selectionKey(kind, currentTarget);
    const existing = own(rows(fresh, 'UserSelections'), services.web.userId).find(item => item.key === key);
    const values: ItemValues = { Kind: kind, Tool: null, Article: null, Event: null, Notice: null, [field]: target.id, IsActive: active };
    await services.repository.save('UserSelections', key, `${kind}: ${currentTarget.title}`, values, existing);
  }, 'Own selection saved and verified in SharePoint.');
  const prepare = async (): Promise<void> => run(async () => {
    if (!services.web.canAddItems) throw new Error('You have read-only access. A prepared slip must be saved in SharePoint before it can be printed.');
    if (!source.data) throw new Error('Read the depot desk first.');
    const depot = selectedDepot(source.data, services.web.userId);
    const fresh = await services.repository.readMany(['ReturnOrders', 'Contacts', 'Depots', 'UserPreferences']);
    const currentDepot = selectedDepot(fresh, services.web.userId);
    if (currentDepot.id !== depot.id) throw new Error('Your selected depot changed. Refresh before preparing this slip.');
    const order = one(related(rows(fresh, 'ReturnOrders'), 'Depot', depot.id), 'fresh current order');
    const owner = one(rows(fresh, 'Contacts').filter(item => item.id === numeric(order, 'OwnerContact')), 'fresh order owner');
    await services.repository.save('PreparedSlips', newKey(ownerDocument, 'slip'), `${depot.title} · edition ${text(order, 'Edition')}`, {
      ReturnOrder: order.id, Depot: depot.id, SourceVersion: sourceVersion(order),
      PreparedEdition: text(order, 'Edition'), PreparedEffectiveDate: text(order, 'EffectiveDate'),
      PreparedPreviousPoint: text(order, 'PreviousPoint'), PreparedReturnPoint: text(order, 'ReturnPoint'), PreparedOwnerName: owner.title
    });
    go(`slip-${depot.key}`);
  }, 'Bench slip saved from a freshly verified order.');
  const navLink = (to: string, label: string, className?: string): React.ReactElement =>
    <a key={to} href={`#${to}`} className={className} aria-current={route === to ? 'page' : undefined} onClick={event => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey) { event.preventDefault(); go(to); } }}>{label}</a>;
  return <><a href={`#${instanceId}-main`} className={styles.skip} onClick={event => { event.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
    {previewLabel && <div className={styles.previewLabel}>{previewLabel}</div>}
    <header className={styles.mast}><div className={styles.mastInner}><a href="#home" className={styles.brand} onClick={event => { event.preventDefault(); go('home'); }}><img src={assets.logo} alt="ZavaCore — Depot desk" /></a><span className={styles.brandSub}>FIELD<br />SERVICES</span><nav aria-label="Primary" className={`${styles.navlinks} ${menu ? styles.menuOpen : ''}`}>{navigation.map(([to, label]) => navLink(to, label))}</nav>
      <form className={styles.headerSearch} role="search" onSubmit={event => { event.preventDefault(); go(`search?q=${encodeURIComponent(search.trim())}`); }}><Input aria-label="Search all ZavaCore" type="search" placeholder="Search all ZavaCore" value={search} maxLength={160} onChange={(_, value) => setSearch(value.value)} contentBefore={<Button type="submit" size="small" appearance="transparent" aria-label="Search" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /><path d="m15 15 6 6" /></svg>} />} /></form>
      <Button appearance="subtle" onClick={toggleTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}>{dark ? '☀ Light' : '◐ Dark'}</Button>{navLink('profile', services.web.userName.split(' ').filter(Boolean).map(value => value[0]).slice(0, 2).join('').toUpperCase(), styles.profileLink)}<Button className={styles.menuButton} onClick={() => setMenu(value => !value)} aria-expanded={menu} aria-label="Toggle navigation">☰</Button></div>
      <nav className={styles.shortcuts} aria-label="Employee shortcuts"><span className={styles.editionStamp}>DEPOT DISPATCH</span>{shortcuts.map(([to, label]) => navLink(to, label))}</nav>
    </header>
    <div className={styles.freshness} role="status"><span>{setup.state === 'ready' ? verifying || source.checking ? 'Checking for changes…' : source.loading ? previewLabel ? 'Reading isolated preview fixtures…' : 'Reading fresh SharePoint data…' : source.error ? source.data ? 'Showing older data · check failed' : 'Source unavailable' : previewLabel ? 'Latest isolated fixture read — not SharePoint' : 'Latest successful SharePoint read' : previewLabel ? 'Isolated preview setup — not SharePoint' : 'Current-web setup'} · {services.web.title}</span><div><ReadTime value={source.readAt} />{source.checkedAt && <span>Checked {new Date(source.checkedAt).toLocaleTimeString('en-GB')}</span>}<Button size="small" appearance="transparent" onClick={recheck} disabled={verifying || busy || startLock.current || setup.state === 'checking'}>↻ Refresh</Button></div></div>
    <main ref={mainRef} id={`${instanceId}-main`} tabIndex={-1} className={route === 'home' && setup.state === 'ready' ? styles.homeMain : styles.main} aria-busy={source.loading || setup.state === 'checking'}>
      {setup.state !== 'ready' ? <Setup key={setup.state} progress={setup} webTitle={services.web.title} webUrl={services.web.url} canManage={services.web.canManageLists} start={samples => startSetup(samples)} repair={() => startSetup(false, setup.repair)} inspect={recheck} /> : <>
        {route !== 'home' && <nav className={styles.breadcrumb} aria-label="Breadcrumb">{navLink('home', 'Depot desk')}<span>/</span><span>{routeTitle(route, source.data)}</span></nav>}
        {writeError && <div className={styles.writeError} role="alert"><strong>No success confirmed.</strong> {writeError}<Button appearance="transparent" onClick={() => setWriteError('')}>Dismiss</Button></div>}
        {feedback && <div className={styles.feedback} role="status">{previewLabel ? feedback.replace(/SharePoint/g, 'isolated preview fixtures') : feedback}</div>}
        {source.error && <Failure error={source.error} retry={recheck} />}
        {source.lost && <RecoveryLinks webUrl={services.web.url} />}
        {route === 'preferences' && <Button onClick={useDevice}>Use device appearance</Button>}
        {source.loading ? <Loading /> : source.data ? <SurfaceBoundary key={location} retry={recheck}><Ready data={source.data} route={route} query={query} services={services} ownerDocument={ownerDocument} busy={busy} go={go} run={run} selection={selection} selectionKey={selectionKey} prepare={prepare} inspect={inspect} refresh={source.refresh} inspector={inspector} inspectorKind={inspectorKind} detailGeneration={setupAttempt} closeInspector={closeInspector} portal={portal} /></SurfaceBoundary> : null}
      </>}
    </main>
    <footer className={styles.footer}><strong>ZavaCore / Field Services</strong><span>Operations network · Edition content, fresh list reads</span><div>{navLink('company', 'Company home')}{navLink('data', 'Data & definitions')}</div></footer>
    <div ref={setPortal} className={styles.portal} />
  </>;
}
interface ReadyProps extends Omit<DeskContext, 'depot' | 'settings' | 'isSelected'> {
  readonly inspector?: 'returns' | 'stock';
  readonly inspectorKind: 'returns' | 'stock';
  readonly detailGeneration: number;
  readonly closeInspector: () => void;
  readonly portal: HTMLElement | null;
  readonly selectionKey: (kind: string, item: Item) => string;
}
function Ready(props: ReadyProps): React.ReactElement {
  const depot = selectedDepot(props.data, props.services.web.userId), settings = one(rows(props.data, 'Settings'), 'edition settings');
  const context: DeskContext = {
    ...props, depot, settings,
    isSelected: (kind, target, fallback = false) => {
      const item = own(rows(props.data, 'UserSelections'), props.services.web.userId).find(item => item.key === props.selectionKey(kind, target));
      if (!item) return fallback;
      if (typeof item.values.IsActive !== 'boolean') throw new Error(`${item.key}: IsActive must be true or false.`);
      return item.values.IsActive;
    }
  };
  return <Desk.Provider value={context}><Routes />{props.portal && <Inspector open={!!props.inspector} kind={props.inspectorKind} generation={props.detailGeneration} close={props.closeInspector} portal={props.portal} />}</Desk.Provider>;
}
function Routes(): React.ReactElement {
  const context = React.useContext(Desk);
  if (!context) throw new Error('Missing application context.');
  const { route, data } = context;
  if (route === 'home') return <Dashboard />;
  if (route === 'company' || route === 'depots') return <Network />;
  if (route === 'manual' || route === 'returns' || route.startsWith('slip-')) return <Manual />;
  if (route === 'handover' || route === 'ceo-letter' || route.startsWith('news')) return <Articles />;
  if (route === 'rota') return <Rota />;
  if (route === 'notice' || route === 'yard-bulletin') return <Notice />;
  if (route === 'equipment') return <Equipment />;
  if (route === 'return-control') return <ReturnControl />;
  if (route.startsWith('match-')) return <Receipt />;
  if (route === 'my-tools') return <Tools />;
  if (['events', 'events-week-one', 'events-week-two', 'events-later'].includes(route) || rows(data, 'Events').some(item => route === `event-${item.key}` || route === item.key)) return <Events />;
  if (['hr', 'leave', 'pay-benefits', 'my-pay'].includes(route)) return <Employee />;
  if (route === 'lunch') return <Dining />;
  if (route === 'share-price') return <Treasury />;
  if (route === 'people' || route.startsWith('person-')) return <Directory />;
  if (route === 'help' || route.startsWith('desk-')) return <Help />;
  if (route === 'profile' || route === 'preferences') return <Profile />;
  if (route === 'search') return <Search />;
  if (route === 'data') return <Definitions />;
  return <NotFound />;
}
function RecoveryLinks({ webUrl }: { webUrl: string }): React.ReactElement {
  const root = webUrl.replace(/\/$/, '');
  return <div className={styles.sourceLinks}><a href={`${root}/_layouts/15/viewlsts.aspx`} target="_blank" rel="noreferrer">Site contents ↗</a><a href={`${root}/_layouts/15/RecycleBin.aspx`} target="_blank" rel="noreferrer">Open Recycle Bin ↗</a></div>;
}
function Setup({ progress, webTitle, webUrl, canManage, start, inspect, repair }: {
  progress: SetupProgress; webTitle: string; webUrl: string; canManage: boolean; start: (samples: boolean) => void; inspect: () => void; repair: () => void;
}): React.ReactElement {
  const running = progress.state === 'running', checking = progress.state === 'checking';
  const needsOwner = !canManage || progress.state === 'blocked';
  const [samples, setSamples] = React.useState(false);
  const empty = progress.state === 'empty';
  const review = progress.state === 'consent' || (empty && progress.canGenerate);
  return <section className={styles.setup}><div className={styles.setupDrawing}><Eyebrow>ZavaCore / Field services</Eyebrow><h1>A better<br />handover<br />starts here.</h1><img src={assets.yard} alt="Illustrative service yard" /><p>Depot Dispatch / Current-web workspace</p></div><div className={styles.setupContent}><Eyebrow>{checking ? '01 / Inspecting without writes' : running ? '02 / Consented provisioning' : empty ? 'Workspace settings' : needsOwner ? 'Site owner handoff' : 'Before the first shift'}</Eyebrow><h2>{running ? 'Preparing your desk.' : checking ? 'Checking the source.' : empty ? 'Your lists are ready.' : needsOwner ? 'Bring in a site owner.' : progress.state === 'failed' ? 'Check the installation.' : 'Make room for the working edition.'}</h2><p>This application uses live SharePoint list data.</p><Facts pairs={[['Destination', webTitle], ['Current web', webUrl], ['Foundation', `${COUNTS.lists} lists · ${COUNTS.fields} fields · ${COUNTS.indexes} indexes · ${COUNTS.setupSeeds} setup records`]]} />
      {empty && <p>No edition has been published. {progress.canGenerate ? 'Add the demo below or use Site contents to configure the edition and its related records.' : 'Ask the site owner to publish a working edition.'}</p>}
      {empty && <RecoveryLinks webUrl={webUrl} />}
      {review && <><label className={styles.sampleChoice}><input type="checkbox" checked={samples} onChange={event => setSamples(event.target.checked)} /> Generate sample content</label>
        <p>{samples ? `Up to ${COUNTS.businessSeeds} shared fictional records for 2 December 2026. Includes sample shifts and pay, not real employee records.` : 'No sample records selected. The desk needs a configured edition before it can display a shift.'}</p>
        {samples && <details><summary>Preview the two-depot edition</summary><p>{SCHEMA.filter(def => def.key !== 'Setup' && def.seedCount).map(def => `${def.key}: ${def.seedCount}`).join(' · ')}</p><p>North and Quay have fixed fictional assignments. Retry uses the same edition keys and preserves edits.</p></details>}</>}
      {(running || checking) && <div className={styles.setupProgress} role="status" aria-busy="true">{running && <picture><source media="(prefers-reduced-motion: reduce)" srcSet={assets.poster} /><img src={assets.provisioning} alt="" /></picture>}<strong>{progress.stage}</strong><ProgressBar value={progress.total > 0 ? Math.min(progress.completed / progress.total, 1) : undefined} /><p>{progress.total > 0 ? `${progress.completed} / ${progress.total} verified operations` : 'Waiting for verified server responses'}</p></div>}
      {progress.message && <p className={styles.setupMessage} role={progress.state === 'failed' ? 'alert' : 'status'}>{progress.message}</p>}
      {progress.state === 'failed' && <><p>Check access first. If a list was deleted, restore the original from the Recycle Bin. An empty replacement cannot recover its records or identity.</p><RecoveryLinks webUrl={webUrl} /></>}
      {progress.repair && <RepairReview target={progress.repair} webUrl={webUrl} confirm={repair} />}
      {!checking && !running && <>{needsOwner ? <p>A site owner with Manage Lists, Add and Edit Items must run setup here. No tenant-admin access is requested.</p> : progress.state === 'consent' && <p>{progress.resumeEdition ? 'An edition was interrupted. Select the same sample batch to resume.' : 'Start creates the selected records and editable lists in this web.'} Resume preserves edits. Closing the tab does not roll back changes.</p>}<div className={styles.actions}>{review && !needsOwner && <Button appearance="primary" disabled={(empty || !!progress.resumeEdition) && !samples} onClick={() => start(samples)}>{empty ? 'Add sample content' : progress.resumeEdition ? 'Retry batch' : 'Start provisioning'}</Button>}{samples && <Button onClick={() => setSamples(false)}>Cancel</Button>}<Button onClick={inspect}>Check again</Button></div><p>Inspect again without changing site data.</p></>}
      <details><summary>Lists, persistence & permissions</summary><p>{allLists.join(' · ')}</p><p>Normal item rights are needed to save work. Seven own-record lists hold matches, issues, preferences, selections, plans, help notes and prepared slips. Administrators and list managers can access them. Do not enter sensitive personal information.</p></details>
    </div></section>;
}
function RepairReview({ target, webUrl, confirm }: { target: NonNullable<SetupProgress['repair']>; webUrl: string; confirm: () => void }): React.ReactElement {
  const [review, setReview] = React.useState(false);
  const [accepted, setAccepted] = React.useState(false);
  const definition = schemaFor(target.list);
  if (!review) return <Button onClick={() => setReview(true)}>Review re-provisioning</Button>;
  return <section><h3>Replace only {definition.title}</h3>
    <p>{webUrl}/{definition.url}</p>
    <p>Only if restoration is unavailable: create an empty, versioned list with author-only read and edit access. List managers can still see all items.</p>
    <ul>{definition.fields.map(field => <li key={field.name}>{field.name} · {field.type}{field.lookup && ` to ${schemaFor(field.lookup).title}`}{field.indexed && ' · indexed'}</li>)}</ul>
    <p>Author is also indexed. Other lists and sample records will not be reset.</p>
    <label><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} /> I understand this list starts empty and deleted records will not return.</label>
    <div className={styles.actions}><Button onClick={() => { setAccepted(false); setReview(false); }}>Cancel</Button><Button disabled={!accepted} appearance="primary" onClick={confirm}>Create empty list</Button></div>
  </section>;
}
function Inspector({ open, kind, close, portal, generation }: { open: boolean; kind: 'returns' | 'stock'; close: () => void; portal: HTMLElement; generation: number }): React.ReactElement {
  const parent = React.useContext(Desk);
  if (!parent) throw new Error('Missing inspector context.');
  const lists = kind === 'stock' ? ['ShareCloses'] as const : ['Depots', 'ReturnSnapshots', 'ReturnExceptions', 'ReceiptCandidates', 'HandoverMatches'] as const;
  const detail = useFresh(parent.services.repository, lists, parent.ownerDocument, `${kind}|${parent.depot.key}|${generation}`, open);
  const refreshDetail = (): void => {
    lists.forEach(list => parent.services.repository.display?.invalidate(list));
    detail.refresh();
  };
  return <Dialog open={open} onOpenChange={(_, value) => { if (!value.open) close(); }}><DialogSurface mountNode={portal} className={styles.inspector}><DialogBody><DialogTitle>{kind === 'stock' ? 'Closing bulletin / source desk' : 'Return control / source desk'}</DialogTitle><DialogContent>{detail.error && <Failure error={detail.error} retry={refreshDetail} />}{detail.loading ? <Loading label="Reading only this inspector’s dependencies…" /> : detail.data ? <SurfaceBoundary key={kind} retry={refreshDetail}><Desk.Provider value={{ ...parent, data: detail.data }}>
    <Eyebrow>{detail.error ? 'Older snapshot' : 'Source records'} · {parent.depot.title}</Eyebrow><ReadTime value={detail.readAt} />
    {kind === 'stock' ? <StockChart detailed /> : <ReturnInspector data={detail.data} />}
    <SourceLinks lists={lists} />
  </Desk.Provider></SurfaceBoundary> : null}</DialogContent><DialogActions><Button onClick={refreshDetail} disabled={detail.loading || detail.checking}>Refresh detail</Button><Button appearance="primary" onClick={close}>Close source desk</Button></DialogActions></DialogBody></DialogSurface></Dialog>;
}
function ReturnInspector({ data }: { data: Records }): React.ReactElement {
  const context = React.useContext(Desk);
  if (!context) throw new Error('Missing inspector context.');
  const depot = one(rows(data, 'Depots').filter(item => item.id === context.depot.id), 'fresh selected depot');
  const snapshot = one(related(rows(data, 'ReturnSnapshots'), 'Depot', depot.id), 'opening snapshot');
  const exceptions = related(rows(data, 'ReturnExceptions'), 'Snapshot', snapshot.id);
  const received = numeric(snapshot, 'ReceivedCount'), matched = numeric(snapshot, 'MatchedCount');
  if (received < matched || matched < 0 || exceptions.length !== received - matched) throw new Error('Opening counts and exception rows do not reconcile.');
  const matches = own(rows(data, 'HandoverMatches'), context.services.web.userId).filter(item => exceptions.some(exception => exception.id === numeric(item, 'Exception')));
  const summary = returnSummary(snapshot, exceptions, rows(data, 'ReceiptCandidates'), matches);
  return <><Facts pairs={[['Published opening', `${matched} matched / ${received} received`], ['Opening gap', received - matched], ['Own notebook remainder', summary.remaining.length], ['Basis', 'Matched ÷ received; notes do not post source counts.']]} />{summary.invalid > 0 && <p role="alert">{summary.invalid} saved own notes no longer match current candidate evidence.</p>}<table className={styles.table}><caption>Opening exceptions and current candidate evidence</caption><thead><tr><th scope="col">Case</th><th scope="col">Loan</th><th scope="col">Candidate receipts</th><th scope="col">Own note</th></tr></thead><tbody>{exceptions.map(item => {
    const match = matches.find(note => note.values.Exception === item.id);
    const candidate = rows(data, 'ReceiptCandidates').find(candidate => candidate.id === match?.values.Candidate);
    return <tr key={item.key}><th scope="row">{text(item, 'CaseLabel')}</th><td>{text(item, 'LoanReference')}</td><td>{related(rows(data, 'ReceiptCandidates'), 'Exception', item.id).map(candidate => `${text(candidate, 'ReceiptReference')} (${text(candidate, 'CaseLabel')} / ${text(candidate, 'LoanReference')})`).join('; ')}</td><td>{candidate ? `${text(candidate, 'ReceiptReference')}${summary.remaining.some(open => open.id === item.id) ? ' — no longer valid' : ' — verified match'}` : match ? 'Candidate removed — review required' : 'Not matched'}</td></tr>;
  })}</tbody></table><p>Own matches are stored in HandoverMatches. They are handover notes, not an update to an external source register.</p></>;
}
