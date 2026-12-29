import * as React from 'react';
import { type DetailScope, type IApplicationProps, type IDataset, type IProgress, type ISetupStatus, StorageError, blocksSnapshot, errorMessage } from '../application/contracts';
import { SharePointRepository, detailSources } from '../application/SharePointRepository';
import { calculate } from '../application/model';
import { listTitle } from '../application/schema';
import { fontLicense } from '../application/assetNotices';
import ClosingBellView, { DataTable, detailEvidence, evidence, evidenceScope, type IDetailRequest, type IDetailSelection, type IEvidence, type IEvidenceReport, type IViewState } from './ClosingBellView';
import { Icon } from './Charts';
import ApplicationBoundary from './ApplicationBoundary';
import styles from './Dashboard.module.scss';
import logo from '../assets/pulse-white.svg';
import animation from '../assets/provisioning.gif';
import still from '../assets/provisioning.png';

interface IDialog { kind: 'metric' | 'signal' | 'panel' | 'data' | 'menu' | 'fullscreen'; index: number; title: string; }
interface IDetailRead { request: IDetailRequest; selection: IDetailSelection; scope: DetailScope; }
interface IDetailState { busy: boolean; error: string; content?: IEvidence | IEvidenceReport; readAt?: Date; }

function Modal({ title, children, onClose, restoreFocus }: { title: string; children: React.ReactNode; onClose: () => void; restoreFocus?: HTMLElement }): React.ReactElement {
  const ref = React.useRef<HTMLDialogElement>(null);
  const id = React.useId();
  React.useEffect(() => {
    const dialog = ref.current!;
    const previous = restoreFocus || dialog.ownerDocument.activeElement;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      const ownerWindow = dialog.ownerDocument.defaultView;
      if (ownerWindow && previous instanceof ownerWindow.HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return <dialog ref={ref} aria-labelledby={id} onCancel={onClose} onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); }
  }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="dialog-body"><div className="dialog-head"><div><span className="kicker">Closing Bell / Evidence</span><h2 id={id}>{title}</h2></div>
      <button className="tool square" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div>{children}</div>
  </dialog>;
}

function ClosingBellApplication({ site, transport, navigation }: IApplicationProps): React.ReactElement {
  const repository = React.useMemo(() => new SharePointRepository(transport), [transport]);
  const root = React.useRef<HTMLDivElement>(null);
  const [view, setView] = React.useState<'overview' | 'decision'>(() => navigation?.read() || 'overview');
  const [theme, setTheme] = React.useState<'dark' | 'light'>('dark');
  const [data, setData] = React.useState<IDataset>();
  const [setup, setSetup] = React.useState<ISetupStatus>();
  const [busy, setBusy] = React.useState(true);
  const [error, setError] = React.useState('');
  const [storageError, setStorageError] = React.useState<StorageError>();
  const [lastChecked, setLastChecked] = React.useState<Date>();
  const [progress, setProgress] = React.useState<IProgress>();
  const [provisioning, setProvisioning] = React.useState(false);
  const [capped, setCapped] = React.useState(false);
  const [mode, setMode] = React.useState<'growth' | 'drawdown'>('growth');
  const [markDate, setMarkDate] = React.useState('');
  const [sectorId, setSectorId] = React.useState<number>();
  const [trace, setTrace] = React.useState('');
  const [dialog, setDialog] = React.useState<IDialog>();
  const [detail, setDetail] = React.useState<IDetailState>({ busy: false, error: '' });
  const [narrow, setNarrow] = React.useState(false);
  const [fullscreen, setFullscreen] = React.useState(false);
  const [announcement, setAnnouncement] = React.useState('');
  const [resetVersion, setResetVersion] = React.useState(0);
  const dialogTrigger = React.useRef<HTMLElement>();
  const generation = React.useRef(0);
  const readController = React.useRef<AbortController>();
  const detailController = React.useRef<AbortController>();
  const detailGeneration = React.useRef(0);
  const detailChecking = React.useRef(false);
  const detailRead = React.useRef<IDetailRead>();
  const dialogOpen = React.useRef(false);
  const setupController = React.useRef<AbortController>();
  const ready = React.useRef(false);
  const activeView = React.useRef(view);
  const alive = React.useRef(true);
  const setupTasks = React.useRef(new Set<AbortController>());
  const mainId = `scene-${React.useId().replace(/:/g, '')}`;
  const checking = React.useRef(false);
  const checkedAt = React.useRef(0);
  const finishCheck = React.useCallback((success = false): void => {
    checking.current = false;
    if (success) checkedAt.current = Date.now();
  }, []);
  const clearActiveDetail = React.useCallback((): void => {
    detailChecking.current = false;
    detailRead.current = undefined; detailGeneration.current++; detailController.current?.abort();
    dialogOpen.current = false; setDialog(undefined);
  }, []);
  const finishDetailCheck = React.useCallback((): void => { detailChecking.current = false; }, []);

  const refresh = React.useCallback(async (inspect = false, force = false): Promise<void> => {
    if (!inspect && !force && (checking.current || Date.now() - checkedAt.current < 15000)) return;
    const current = ++generation.current;
    readController.current?.abort();
    const controller = new AbortController();
    readController.current = controller;
    checking.current = true;
    let timedOut = false;
    const deadline = setTimeout(() => { timedOut = true; controller.abort(); }, 30000);
    setBusy(true); setError(''); setStorageError(undefined);
    try {
      if (force) repository.clear();
      if (inspect) {
        const status = await repository.inspect(controller.signal);
        if (!alive.current || current !== generation.current) return;
        ready.current = status.ready; setSetup(status);
        if (!status.ready) { setData(undefined); return; }
      }
      const next = await repository.load(controller.signal, force);
      if (alive.current && current === generation.current && !controller.signal.aborted) {
        finishCheck(true); setLastChecked(new Date());
        setData(next); setAnnouncement('SharePoint data checked.');
      }
    } catch (failure) {
      if (alive.current && current === generation.current && (!controller.signal.aborted || timedOut)) {
        setError(timedOut ? 'The SharePoint check timed out. Check your connection and try again.' : errorMessage(failure));
        if (blocksSnapshot(failure)) {
          repository.clear(); ready.current = false; setData(undefined); setSetup(undefined);
          setStorageError(failure instanceof StorageError ? failure : new StorageError('Access to required SharePoint data could not be verified. Check permissions before continuing.'));
          clearActiveDetail();
        }
      }
    } finally {
      clearTimeout(deadline);
      if (alive.current && current === generation.current) { finishCheck(); setBusy(false); }
    }
  }, [repository, finishCheck, clearActiveDetail]);

  const launch = React.useCallback((operation: Promise<void>): void => {
    operation.catch(failure => { if (alive.current) setError(errorMessage(failure)); });
  }, []);

  const refreshDetail = React.useCallback(async (force = false): Promise<void> => {
    const request = detailRead.current;
    if (!request || (detailChecking.current && !force)) return;
    detailChecking.current = true;
    const current = ++detailGeneration.current;
    detailController.current?.abort();
    const controller = new AbortController();
    detailController.current = controller;
    const cached = repository.cachedDetail(request.scope);
    setDetail(previous => ({ ...previous, busy: true, error: '',
      content: previous.content || (cached ? detailEvidence(cached, request.request, request.selection) : undefined),
      readAt: previous.readAt || cached?.data.readAt }));
    let timedOut = false;
    const deadline = setTimeout(() => { timedOut = true; controller.abort(); }, 30000);
    try {
      const result = await repository.loadDetail(request.scope, controller.signal, force);
      const content = detailEvidence(result, request.request, request.selection);
      if (alive.current && current === detailGeneration.current && !controller.signal.aborted) {
        setDetail({ busy: false, error: '', content, readAt: result.data.readAt });
      }
    } catch (failure) {
      if (alive.current && current === detailGeneration.current && (!controller.signal.aborted || timedOut)) {
        setDetail(previous => ({ ...previous, busy: false, error: timedOut ? 'This detail check timed out. Try again.' : errorMessage(failure) }));
        if (blocksSnapshot(failure)) {
          ready.current = false; setData(undefined); setSetup(undefined);
          setStorageError(failure instanceof StorageError ? failure : new StorageError('Access to required SharePoint data could not be verified. Check permissions.'));
          setError(errorMessage(failure)); clearActiveDetail();
        }
      }
    } finally {
      clearTimeout(deadline);
      if (current === detailGeneration.current) finishDetailCheck();
    }
  }, [repository, clearActiveDetail, finishDetailCheck]);

  const closeDialog = (): void => {
    clearActiveDetail(); setDetail({ busy: false, error: '' });
  };

  React.useEffect(() => {
    alive.current = true;
    launch(refresh(true));
    const element = root.current!;
    const document = element.ownerDocument;
    const window = document.defaultView;
    const onFocus = (): void => {
      if (document.visibilityState === 'visible' && window?.navigator.onLine !== false && ready.current && !setupTasks.current.size) {
        if (detailRead.current) launch(refreshDetail());
        else if (!dialogOpen.current) launch(refresh());
      }
    };
    const onFullscreen = (): void => setFullscreen(document.fullscreenElement === element);
    window?.addEventListener('focus', onFocus);
    window?.addEventListener('online', onFocus);
    const timer = window?.setInterval(onFocus, 60000);
    document.addEventListener('visibilitychange', onFocus);
    document.addEventListener('fullscreenchange', onFullscreen);
    const observer = new ResizeObserver(entries => setNarrow(entries[0].contentRect.width <= 600));
    observer.observe(element);
    return () => {
      alive.current = false; generation.current++;
      readController.current?.abort(); setupController.current?.abort();
      detailGeneration.current++; detailController.current?.abort();
      repository.clear();
      window?.clearInterval(timer);
      observer.disconnect();
      window?.removeEventListener('focus', onFocus);
      window?.removeEventListener('online', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      document.removeEventListener('fullscreenchange', onFullscreen);
    };
  }, [refresh, refreshDetail, launch, repository]);

  React.useEffect(() => navigation?.subscribe(() => {
    const next = navigation.read();
    if (next !== activeView.current) {
      activeView.current = next; setView(next);
      if (ready.current) launch(refresh());
    }
  }), [navigation, refresh, launch]);

  const navigate = (next: 'overview' | 'decision'): void => {
    if (next === activeView.current) return;
    activeView.current = next; setView(next); navigation?.write(next);
    if (ready.current) launch(refresh());
  };
  const startSetup = async (): Promise<void> => {
    if (setupTasks.current.size) return;
    setProvisioning(true); setError('');
    const controller = new AbortController();
    setupTasks.current.add(controller);
    setupController.current = controller;
    try {
      await repository.provision(value => { if (alive.current) setProgress(value); }, controller.signal);
      if (alive.current) await refresh(true, true);
    } catch (failure) { if (alive.current) setError(errorMessage(failure)); }
    finally { setupTasks.current.delete(controller); if (alive.current) setProvisioning(false); }
  };
  const model = data ? calculate(data, capped) : undefined;
  const markFound = data?.valuations.findIndex(v => v.date === markDate) ?? -1;
  const mark = markFound >= 0 ? markFound : Math.min(12, (data?.valuations.length || 1) - 1);
  const sectorFound = data?.sleeves.findIndex(s => s.id === sectorId) ?? -1;
  const sector = sectorFound >= 0 ? sectorFound : model?.target || 0;
  const traceAvailable = data && model && (data.regions.some((r, i) => trace === `region:${r.id}` && model.sources[i] > 0) ||
    data.sleeves.some((s, i) => trace === `sleeve:${s.id}` && model.totals[i] > 0));
  const state: IViewState = { view, capped, mode, mark, sector, trace: traceAvailable ? trace : '' };
  const report = data && model ? evidence(data, model, state) : undefined;
  const inspect = (kind: IDialog['kind'], index = 0): void => {
    const document = root.current?.ownerDocument;
    const active = document?.activeElement;
    if (document?.defaultView && active instanceof document.defaultView.HTMLElement) dialogTrigger.current = active;
    if (kind === 'menu' || kind === 'fullscreen') {
      dialogOpen.current = true;
      setDialog({ kind, index, title: kind === 'menu' ? 'Your application' : 'Full screen unavailable' });
      return;
    }
    const selected = report && kind !== 'data' ?
      report[kind === 'metric' ? 'metrics' : kind === 'signal' ? 'signals' : 'panels'][index] : undefined;
    if (!data || !model || (kind !== 'data' && !selected)) {
      setError('The requested evidence is unavailable. Refresh the dashboard and try again.');
      return;
    }
    const request = { kind, index };
    detailRead.current = { request, scope: evidenceScope(request),
      selection: { ...state, selectedDate: data.valuations[mark].date, selectedSectorId: data.sleeves[sector].id } };
    dialogOpen.current = true;
    setDialog({ kind, index, title: selected?.title || 'Data & definitions' });
    launch(refreshDetail());
  };
  const toggleFullscreen = async (): Promise<void> => {
    const element = root.current!, document = element.ownerDocument;
    try {
      if (document.fullscreenElement === element) await document.exitFullscreen();
      else if (element.requestFullscreen) await element.requestFullscreen();
      else inspect('fullscreen');
    } catch (failure) {
      setAnnouncement(`Full screen unavailable: ${errorMessage(failure)}`);
      inspect('fullscreen');
    }
  };
  const selectedEvidence = detail.content && 'headers' in detail.content ? detail.content : undefined;
  const detailReport = detail.content && 'panels' in detail.content ? detail.content : undefined;
  const sourceLinks = (keys = detailSources.full): React.ReactElement => <nav className="source-list" aria-label="SharePoint source lists">{keys.map(key =>
    <a key={key} href={`${site.url}/Lists/${listTitle(key)}/AllItems.aspx`} target="_blank" rel="noopener noreferrer">{listTitle(key)} <Icon name="up" size={12} /></a>)}</nav>;

  return <div ref={root} className={styles.dashboard} data-theme={theme}>
    <div className={view === 'overview' ? 'exec-mode' : ''}>
      <a className="skip" href={`#${mainId}`} onClick={event => { event.preventDefault(); root.current?.querySelector<HTMLElement>('main')?.focus(); }}>Skip to dashboard</a>
      <header className="topbar"><div className="top-inner">
        <img className="brand-logo" src={logo} alt="ZavaPulse" /><span className="nav-divider" />
        <button className="studio-menu" onClick={() => inspect('menu')} aria-label="Closing Bell application menu"><Icon name="menu" size={14} /><span>Closing Bell</span></button>
        <nav className="view-switch" aria-label="Dashboard view"><button aria-pressed={view === 'overview'} onClick={() => navigate('overview')}>Overview</button>
          <button aria-pressed={view === 'decision'} onClick={() => navigate('decision')}>Decision lab</button></nav>
        <div className="top-right"><span className={`live-status ${error ? 'has-error' : ''}`} title={data ? `Data read: ${data.readAt.toLocaleString()}. Last checked: ${lastChecked?.toLocaleString() || 'checking'}` : site.title}>
          <i />{error ? data ? 'Showing older data' : 'Data unavailable' : busy ? data ? 'Checking for changes' : 'Reading SharePoint' : setup?.ready ? 'Live SharePoint data' : 'SharePoint lists'}</span>
          <button className="tool square" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}><Icon name="sun" /></button>
          <button className="tool" disabled={!data || provisioning} onClick={() => inspect('data')}><Icon name="data" /><span>Data</span></button>
          <button className="tool square" disabled={busy || provisioning} aria-label="Refresh SharePoint data" title="Force a fresh SharePoint read and access check" onClick={() => launch(refresh(true, true))}><Icon name="reset" /></button>
          <button className="tool square" disabled={!data || provisioning} aria-label="Reset this dashboard" title="Reset view (does not change SharePoint)" onClick={() => {
            setCapped(false); setMode('growth'); setMarkDate(''); setSectorId(undefined); setTrace(''); setResetVersion(value => value + 1); setAnnouncement('View reset. SharePoint records were not changed.');
          }}><Icon name="back" /></button>
          <button className="tool square" aria-label={fullscreen ? 'Exit full screen' : 'Enter full screen'} title={fullscreen ? 'Exit full screen' : 'Enter full screen'} onClick={() => launch(toggleFullscreen())}><Icon name="expand" /></button>
        </div></div></header>
      <main id={mainId} className="scene" tabIndex={-1} aria-busy={busy || provisioning}>
        {error && !data && <section className="error-state" role="alert"><div className="micro">Action required</div><h2>{storageError ? 'Restore your data connection' : setup?.ready ? 'Unable to display live data' : 'Setup needs attention'}</h2>
          <p>{error}</p>{storageError && <><p>Site: {site.title}.{storageError.lists.length > 0 && ` Affected lists: ${storageError.lists.join(', ')}.`} Check access first. If a list was deleted, restore the original to recover its data and relationships. Initial setup will not recreate or reseed a damaged installation.</p>
            <div className="recovery-actions"><a href={`${site.url}/_layouts/15/viewlsts.aspx`} target="_blank" rel="noopener noreferrer">Site contents</a><a href={`${site.url}/_layouts/15/RecycleBin.aspx`} target="_blank" rel="noopener noreferrer">Open Recycle Bin</a></div></>}
          <button className="tool primary" disabled={provisioning || busy} onClick={() => launch(!storageError && setup && !setup.ready && setup.canProvision ? startSetup() : refresh(true, true))}>{!storageError && setup && !setup.ready && setup.canProvision ? 'Retry setup' : 'Check again'}</button>{sourceLinks()}</section>}
        {error && data && <section className="refresh-note" role="alert"><b>Showing the last verified data.</b> {error} <button className="tool" disabled={busy} onClick={() => launch(refresh(true, true))}>Retry refresh</button></section>}
        {!error && busy && !data && <section className="loading-state" role="status"><div className="micro">Closing Bell / SharePoint</div><h1>Reading the latest.</h1><p>Loading live list records and validating the portfolio.</p>
          <div className="skeleton-ribbon">{[0, 1, 2, 3].map(i => <div key={i} />)}</div><div className="skeleton-chart" /></section>}
        {!busy && !error && !setup?.ready && <section className="welcome">
          <div className="welcome-copy"><div className="exec-eyebrow"><i />Your site. Your source of truth.</div><h1>Closing Bell<span>.</span></h1>
            <h2>{setup?.state === 'running' ? 'Setup is already running.' : setup?.state === 'partial' ? 'Continue preparing your site.' : 'This application uses live SharePoint list data.'}</h2><p>A complete investment committee experience, connected to the records you control. Prepare this site once, then move instantly between views while SharePoint changes are checked in the background.</p>
            <div className="site-pill"><Icon name="data" /><div><b>{site.title}</b><a href={site.url} target="_blank" rel="noopener noreferrer">{site.url}</a></div></div>
            <div className="setup-facts"><span><b>7</b> typed lists</span><span><b>53</b> initial business records</span><span><b>0</b> automatic writes</span></div>
            {!!setup?.missing.length && <p className="disclosure">Lists to prepare: {setup.missing.join(', ')}.</p>}
            <p className="disclosure">Initial records are illustrative Q3 2026 investment data, saved in this site and editable in SharePoint. This is not a live market feed. Setup requires Manage Lists permission and never places trades.</p>
            {provisioning ? <div className="provision-status" role="status" aria-live="polite">
              <img className="motion-animation" src={animation} alt="" /><img className="static-animation" src={still} alt="" />
              <div><b>{progress?.step || 'Checking permissions'}</b><p>{progress?.completed || 0} / {progress?.total || '...'} verified operations</p>
                <progress max={progress?.total || 1} value={progress?.completed || 0} aria-label="Provisioning progress" /></div></div> :
              setup?.canProvision ? <button className="start-button" onClick={() => launch(startSetup())}>Start provisioning <Icon name="arrow" /></button> :
                <div className="permission-note" role="status">{setup?.state === 'running' ? 'Another setup holds the active lease. Wait for it to finish, then check again; do not start a second run.' : 'Someone with Manage Lists and list-item write rights needs to complete setup. Ask your site owner for help.'}</div>}
            {!provisioning && <button className="tool setup-check" onClick={() => launch(refresh(true, true))}>Check again</button>}
          </div><aside className="welcome-art" aria-label="Setup stages"><div className="orb"><span>Z</span></div><div className="micro">From records to conviction.</div><h3>One clear view.<br />A live foundation.</h3>
            <ol>{['Verify site permissions', 'Create lists and typed fields', 'Add the initial portfolio records', 'Verify relationships and live reads'].map((step, i) => <li key={step}><span>0{i + 1}</span>{step}</li>)}</ol>
          </aside></section>}
        {setup?.ready && data && model && <div><ClosingBellView key={resetVersion} data={data} model={model} state={state} narrow={narrow}
          onCap={cap => { setCapped(cap); setSectorId(data.sleeves[model.target].id); if (!cap) setTrace(''); setAnnouncement(cap ? 'Modeled allocation applied. No trade placed; historical returns unchanged.' : 'Recorded allocation restored.'); }}
          onMode={setMode} onMark={i => setMarkDate(data.valuations[i].date)} onSector={i => setSectorId(data.sleeves[i].id)}
          onTrace={key => setTrace(state.trace === key ? '' : key)} onInspect={inspect} /></div>}
      </main>
      <footer className="scene-footer"><span>CLOSING BELL <b>/</b> {site.title}</span><span>{data ? `Data read ${data.readAt.toLocaleTimeString()}${lastChecked ? ` / Checked ${lastChecked.toLocaleTimeString()}` : ''}` : 'Live SharePoint list data'}</span></footer>
      <div className="sr" role="status" aria-live="polite">{announcement}</div>
      {dialog && <Modal restoreFocus={dialogTrigger.current} title={dialog.title} onClose={closeDialog}>
        {dialog.kind === 'menu' ? <><div className="menu-list"><button onClick={() => { closeDialog(); navigate('overview'); }}>Overview <Icon name="arrow" /></button><button onClick={() => { closeDialog(); navigate('decision'); }}>Decision lab <Icon name="arrow" /></button></div><h3>Manage source records in SharePoint</h3>{sourceLinks()}</> :
          dialog.kind === 'fullscreen' ? <p>This host does not allow full screen. Open the standalone application in a browser window and use the browser&apos;s presentation controls.</p> :
          <div aria-busy={detail.busy}>
          {detail.busy && <p role="status">{detail.content ? 'Checking this view for changes...' : 'Reading this view\'s SharePoint records...'}</p>}
          {detail.error && <div role="alert"><p>{detail.content ? 'Showing previously verified detail. ' : ''}{detail.error}</p>
            <button className="tool primary" onClick={() => launch(refreshDetail(true))}>Retry detail</button>{sourceLinks(detailSources[detailRead.current?.scope || 'full'])}</div>}
          {selectedEvidence ? <>{selectedEvidence.value && <div className="detail-kpi"><strong>{selectedEvidence.value}</strong></div>}<p>{selectedEvidence.note}</p><DataTable {...selectedEvidence} />{sourceLinks(detailSources[detailRead.current?.scope || 'full'])}</> :
          detailReport && <><p className="modal-intro">SharePoint is the source of truth. Verified data is reused in memory while changes are checked in the background. The initial investment dataset is illustrative; scenario estimates never change recorded holdings or place trades. Indices include reinvested distributions. Drawdown measures decline from each sampled running peak.</p>
            <DataTable headers={['Executive KPI', 'Value', 'Basis']} rows={[...detailReport.metrics, ...detailReport.signals].map(m => [m.title, m.value || '', m.note])} />
            {detailReport.panels.map(p => <section key={p.title}><h3>{p.title}</h3><p>{p.note}</p><DataTable {...p} /></section>)}{sourceLinks()}
            <details className="asset-notices"><summary>Artwork, map and font notices</summary><p>Supplied ZavaPulse artwork. World boundaries derived from public-domain Natural Earth data. Provisioning animation authored for Closing Bell.</p><pre>{fontLicense}</pre></details></>}
          {detail.readAt && <p className="micro">Detail read {detail.readAt.toLocaleTimeString()}</p>}</div>}
      </Modal>}
    </div>
  </div>;
}

export default function Dashboard(props: IApplicationProps): React.ReactElement {
  return <ApplicationBoundary layout={props.layout}><ClosingBellApplication key={`${props.site.id}:${props.site.url}:${props.userKey || ''}`} {...props} /></ApplicationBoundary>;
}
