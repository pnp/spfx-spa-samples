import * as React from 'react';
import { createDOMRenderer, RendererProvider } from '@griffel/react';
import { FluentProvider, webLightTheme, webDarkTheme, Button, Input, ProgressBar, MessageBar, MessageBarBody } from '@fluentui/react-components';
import { ArrowClockwise24Regular, WeatherMoon24Regular, WeatherSunny24Regular, Search24Regular, Database24Regular, Bookmark24Regular } from '@fluentui/react-icons';
import { type Host, type Item, type ListName, type Workspace, schema, errorMessage, workspaces, newKey } from '../data/model';
import { Repository, unavailable } from '../data/repository';
import { addSampleBatch, inspect, provision, repairMarket, type Progress, type Readiness } from '../data/provision';
import { createSeeds } from '../data/seed';
import { RecoveryContext, useClock, useRead } from './hooks';
import { Surfaces, navigation } from './Surfaces';
import Detail, { type Selection } from './Detail';
import Editor from './Editor';
import { Busy, ErrorState, Kicker, Modal, Wordmark } from './ui';
import styles from './MsEmployeeHub.module.scss';
import setupAnimation from '../assets/setup.gif';
import setupStatic from '../assets/setup.svg';
import notices from '../assets/third-party-notices.json';
const surfaces: Record<Workspace, ListName[]> = {
  Home: ['News', 'Events', 'Offices', 'Resources', 'Requests', 'Preferences', 'Market'],
  HRWeb: ['News', 'Events', 'Resources', 'Requests', 'Preferences'],
  TechWeb: ['News', 'Resources', 'Requests', 'Preferences', 'Devices', 'Catalog', 'Services', 'Decisions']
};
const sections: Record<string, ListName[]> = {
  'News & stories': ['News', 'Preferences'],
  'Around the world': ['Offices', 'Preferences'],
  Events: ['Events', 'Preferences'],
  Saved: ['News', 'Resources', 'Events', 'Preferences'],
  'My HR requests': ['Requests'],
  'Service health': ['Services'],
  'Manager view': ['Requests', 'Decisions'],
  'Devices & apps': ['Devices', 'Catalog', 'Requests'],
  'My requests': ['Requests', 'Decisions', 'Devices', 'Catalog']
};
interface Edit { list: ListName; row?: Item; category?: string; catalogId?: number; deviceId?: number }
class Boundary extends React.Component<{ children: React.ReactNode }, { error?: string }> {
  public state: { error?: string } = {};
  public static getDerivedStateFromError(error: Error): { error: string } { return { error: error.message }; }
  public render(): React.ReactNode { return this.state.error ? <div role="alert" className={styles.empty}><h1>This experience couldn&apos;t render.</h1><p>{this.state.error}</p><p>Reload the application and inspect the source lists. No replacement data has been shown.</p></div> : this.props.children; }
}
export default function MsEmployeeHub({ host }: { host: Host }): React.ReactElement {
  const renderer = React.useMemo(() => createDOMRenderer(host.document), [host.document]);
  return <RendererProvider renderer={renderer}><Boundary><Application key={JSON.stringify([host.site.id, host.site.url, host.user.id, host.user.email])} host={host} /></Boundary></RendererProvider>;
}
function Application({ host }: { host: Host }): React.ReactElement {
  const lifetime = React.useMemo(() => new AbortController(), [host]);
  const repo = React.useMemo(() => new Repository(host, lifetime.signal), [host, lifetime]);
  React.useEffect(() => () => lifetime.abort(), [lifetime]);
  const [override, setOverride] = React.useState<boolean>(), now = useClock(host.document);
  const device = React.useMemo(() => host.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)'), [host]);
  const [system, setSystem] = React.useState(!!device?.matches);
  React.useEffect(() => {
    const change = (): void => setSystem(!!device?.matches);
    device?.addEventListener('change', change);
    return () => device?.removeEventListener('change', change);
  }, [device]);
  const dark = override ?? system;
  const [samples, setSamples] = React.useState(false);
  const [review, setReview] = React.useState(false), [ack, setAck] = React.useState(false);
  const surface = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const element = surface.current, view = host.document.defaultView;
    if (host.layout === 'viewport' && host.setShellBackground && element && view) host.setShellBackground(view.getComputedStyle(element).backgroundColor);
  }, [host, dark]);
  const [ready, setReady] = React.useState<Readiness>();
  const [setupError, setSetupError] = React.useState<string>();
  const [inspecting, setInspecting] = React.useState(true), [progress, setProgress] = React.useState<Progress>();
  const recover = React.useCallback((message: string): void => {
    repo.invalidate(); setReady(undefined); setSetupError(message); setInspecting(false);
  }, [repo]);
  const [attempt, retry] = React.useReducer((n: number) => n + 1, 0);
  const running = React.useRef(false), alive = React.useRef(true);
  const setupTitle = inspecting ? 'Microsoft Employee Hub' : `${progress ? 'Setting up' : setupError ? 'Setup needs attention' : 'Set up'} | Microsoft Employee Hub`;
  React.useEffect(() => {
    if (!ready?.ready && host.layout === 'viewport') host.setPageTitle?.(setupTitle);
  }, [host, ready?.ready, setupTitle]);
  React.useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  React.useEffect(() => {
    const controller = new AbortController(); setInspecting(true); setSetupError(undefined); setReady(undefined); setReview(false); setAck(false);
    const deadline = setTimeout(() => {
      controller.abort();
      setSetupError('Site readiness checks exceeded 30 seconds. Check your connection and SharePoint access, then try again. No setup changes were made.');
      setInspecting(false);
    }, 30000);
    inspect(repo, controller.signal).then(result => { if (!controller.signal.aborted) setReady(result); }).catch((error: unknown) => { if (!controller.signal.aborted) setSetupError(errorMessage(error)); }).finally(() => {
      clearTimeout(deadline);
      if (!controller.signal.aborted) setInspecting(false);
    });
    return () => { clearTimeout(deadline); controller.abort(); };
  }, [repo, attempt]);
  const start = async (): Promise<void> => {
    if (running.current) return; running.current = true; setSetupError(undefined);
    try {
      if (ready?.repair && ready.setup && ack) {
        setProgress({ stage: 'Checking access and replacing only EH_Market', completed: 0, total: 0 });
        await repairMarket(repo, ready.setup);
      } else if (!ready?.repair) await provision(repo, update => { if (alive.current) setProgress(update); }, samples);
      if (alive.current) { setProgress(undefined); retry(); }
    } catch (error) { if (alive.current) { setSetupError(errorMessage(error)); setProgress(undefined); } }
    finally { running.current = false; }
  };
  const theme = dark ? webDarkTheme : webLightTheme;
  return <FluentProvider ref={surface} theme={{ ...theme, colorBrandBackground: dark ? '#9eb6ff' : '#3157bc', colorBrandBackgroundHover: dark ? '#b1c4ff' : '#274aa6', colorBrandBackgroundPressed: dark ? '#c6d4ff' : '#1c3886', colorNeutralForegroundOnBrand: dark ? '#17213c' : '#ffffff' }} targetDocument={host.document}
    className={`${styles.msEmployeeHub} ${dark ? styles.dark : ''} ${host.layout === 'viewport' ? styles.viewport : ''}`}>
    {ready?.ready ? <RecoveryContext.Provider value={recover}><WorkspaceApp repo={repo} readiness={ready} updateAccess={setReady} dark={dark} toggleTheme={() => setOverride(!dark)} followDevice={() => setOverride(undefined)} now={now} /></RecoveryContext.Provider> :
      <div className={styles.setup}><header><Wordmark /><span>EMPLOYEE HUB</span><Button appearance="subtle" icon={dark ? <WeatherSunny24Regular /> : <WeatherMoon24Regular />} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setOverride(!dark)} /></header>
        <div className={styles.setupGrid}><section><Kicker>A BETTER WORKING DAY STARTS HERE</Kicker><h1>Your people.<br />Your possibilities.<br /><span>One connected place.</span></h1><p>Home, HRWeb and TechWeb. Thoughtful experiences, on a foundation you already know.</p><div className={styles.setupIdentity}><strong>{host.site.title}</strong><span>{host.site.url}</span></div><p className={styles.note}>{now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p></section>
          <section className={styles.setupCard} aria-busy={inspecting || !!progress}>
            {inspecting ? <Busy label="Checking this site without making changes…" /> : ready?.repair ? <>
              <Kicker>RESTORE FIRST / COMPANY SHARES</Kicker><h2>We can’t find EH_Market.</h2>
              <p>Check permissions and restore the original list on {host.site.title} if possible. The other lists won’t be reset.</p>
              <div className={styles.actions}><a href={`${host.site.url}/_layouts/15/viewlsts.aspx`} target="_blank" rel="noreferrer">Site contents</a><a href={`${host.site.url}/_layouts/15/RecycleBin.aspx`} target="_blank" rel="noreferrer">Open Recycle Bin</a></div>
              {progress ? <Busy label={progress.stage} /> : review ? <>
                <p>Only EH_Market will be created at {host.site.url}. It inherits site permissions. Fields: Title, SeedKey (unique, indexed), Observed (indexed), Close and CurrencyCode. No lookup targets or samples.</p>
                <label className={styles.sampleChoice}><input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} />I can’t restore the original. I understand the new list starts empty and deleted items won’t return.</label>
                <div className={styles.actions}><Button onClick={() => { setReview(false); setAck(false); }}>Cancel</Button><Button appearance="primary" disabled={!ack} onClick={() => { void start(); }}>Create empty list</Button></div>
              </> : <div className={styles.actions}><Button appearance="primary" onClick={retry}>Check again</Button><Button onClick={() => setReview(true)}>Review re-provisioning</Button></div>}
            </> : !ready && setupError ? <>
              <Kicker>SHAREPOINT / SITE CHECK</Kicker><h2>Let’s reconnect your workspace.</h2>
              <p>Check access to {host.site.title}. If a list was deleted, restore the original from the Recycle Bin to preserve its connections. Nothing will be recreated automatically.</p>
              <div className={styles.actions}><a href={`${host.site.url}/_layouts/15/viewlsts.aspx`} target="_blank" rel="noreferrer">Site contents</a><a href={`${host.site.url}/_layouts/15/RecycleBin.aspx`} target="_blank" rel="noreferrer">Open Recycle Bin</a><Button onClick={retry}>Check again</Button></div>
            </> : <>
              <picture><source media="(prefers-reduced-motion: reduce)" srcSet={setupStatic} /><img className={styles.setupAnimation} src={progress ? setupAnimation : setupStatic} alt="" /></picture>
              <Kicker>{progress ? 'MAKING ROOM FOR YOUR WORKING DAY' : 'A LIVE SHAREPOINT FOUNDATION'}</Kicker><h2>{progress ? 'A little setup. A lot of possibility.' : 'Make this place your own.'}</h2>
              {progress ? <><p role="status" aria-live="polite">{progress.stage}</p><ProgressBar value={progress.completed / progress.total} aria-label="Verified provisioning operations" /><p>{progress.completed} of {progress.total} verified operations</p><p className={styles.note}>Keep this tab open. Completed work is preserved if interrupted; another tab cannot take over an active setup lease.</p></> : <>
                <p>This application uses live SharePoint list data.</p><p>We’ll prepare <strong>{schema.length} application-owned lists</strong> with <strong>{schema.reduce((sum, s) => sum + s.fields.length, 0)} editable fields</strong> and one protected setup record. Your existing edits stay in place.</p>
                {ready?.setup ? <p>Resume the original setup {ready.setup.Title === 'Employee Hub installation (empty)' ? 'without examples' : 'with its previously selected shared examples'}. Completed work and edits stay in place.</p> : <label className={styles.sampleChoice}><input type="checkbox" checked={samples} onChange={e => setSamples(e.target.checked)} disabled={!ready?.canManage || !!setupError} /><span><strong>Generate sample content</strong><small>{samples ? 'Add 91 shared fictional records, including requests and devices linked to your account.' : 'Leave off for a clean workspace. You can add examples later in Data & lists.'}</small></span></label>}
                {(ready?.setup ? ready.setup.Title !== 'Employee Hub installation (empty)' : samples) && <SampleCounts repo={repo} />}
                <details><summary>What gets created and who can access it?</summary><p>{schema.map(s => `EH_${s.name}`).join(', ')}.</p><p>Dates are relative to setup time. Existing records are preserved on retry. Lists and records remain after closing this app. Setup and decision lists are secured for owner-only writes; other lists follow the site&apos;s access.</p><p>Site members may read non-confidential demo requests. Do not enter real private employee, medical, financial or security information. This is not a payroll, ITSM, LMS, notification or absence-approval system.</p></details>
                {ready?.canManage && ready.canWrite ? <Button appearance="primary" size="large" disabled={running.current} onClick={() => { void start(); }}>{setupError ? 'Retry setup safely' : 'Start provisioning'}</Button> : <><MessageBar intent="warning"><MessageBarBody>A site owner with Manage Lists and Manage Permissions needs to complete setup. Send them this application URL; no permissions will be elevated automatically.</MessageBarBody></MessageBar><Button onClick={retry}>Check again</Button></>}
              </>}
            </>}
            {setupError && <ErrorState error={setupError} retry={retry} />}
          </section></div>
      </div>}
  </FluentProvider>;
}
function SampleCounts({ repo }: { repo: Repository }): React.ReactElement {
  const rows = React.useMemo(() => createSeeds(new Date(), repo.host.user), [repo]);
  return <p className={styles.note}>{schema.map(d => ({ name: d.name, count: rows.filter(r => r.list === d.name).length })).filter(d => d.count).map(d => `${d.name}: ${d.count}`).join(' · ')}</p>;
}
function WorkspaceApp({ repo, readiness, updateAccess, dark, toggleTheme, followDevice, now }: { repo: Repository; readiness: Readiness; updateAccess: (access: Readiness) => void; dark: boolean; toggleTheme: () => void; followDevice: () => void; now: Date }): React.ReactElement {
  const [workspace, setWorkspace] = React.useState<Workspace>('Home'), [view, setView] = React.useState('Today');
  const [query, setQuery] = React.useState(''), [submitted, setSubmitted] = React.useState(''), [filter, setFilter] = React.useState('All');
  const [selection, setSelection] = React.useState<Selection>(), [edit, setEdit] = React.useState<Edit>();
  const [utility, setUtility] = React.useState<'data' | 'profile'>();
  const [batch, setBatch] = React.useState<{ id: string; date: Date; shuffle: number }>();
  const [batchProgress, setBatchProgress] = React.useState<Progress>();
  const [batchError, setBatchError] = React.useState<string>();
  const [batchSaved, setBatchSaved] = React.useState(false);
  const examples = React.useMemo(() => batch ? createSeeds(batch.date, repo.host.user, repo.host.site.timeZone, batch.id, batch.shuffle) : [], [batch, repo]);
  const batchLock = React.useRef(false);
  const saveBatch = async (): Promise<void> => {
    if (!batch || batchLock.current) return;
    batchLock.current = true; setBatchError(undefined);
    setBatchProgress({ stage: 'Checking the site and your permissions', completed: 0, total: examples.length });
    try {
      await addSampleBatch(repo, examples, setBatchProgress);
      setBatchSaved(true); setBatch(undefined);
    } catch (error) { setBatchError(errorMessage(error)); }
    finally { batchLock.current = false; setBatchProgress(undefined); }
  };
  const [portal, setPortal] = React.useState<HTMLDivElement | null>(null);
  const [actionError, setActionError] = React.useState<string>(), [actionBusy, setActionBusy] = React.useState(false);
  const [photo, setPhoto] = React.useState<string>(), [photoError, setPhotoError] = React.useState<string>();
  const heading = React.useRef<HTMLElement>(null), top = React.useRef<HTMLDivElement>(null), contentId = React.useId();
  const locked = React.useRef(false);
  const [checking, setChecking] = React.useState(false);
  const recover = React.useContext(RecoveryContext);
  const scope = submitted ? surfaces[workspace] : sections[view] || surfaces[workspace];
  const read = useRead(repo, scope, `${workspace}:${view}`, repo.host.document, !selection && !edit && !utility && !checking && !actionBusy);
  const force = async (): Promise<void> => {
    if (locked.current) return;
    locked.current = true; setChecking(true); setActionError(undefined); repo.invalidate();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const access = await inspect(repo, controller.signal);
      if (!access.ready) { recover?.('The original installation could not be verified.'); return; }
      updateAccess(access);
    } catch (error) {
      if (unavailable(error)) recover?.(errorMessage(error));
      else setActionError(`The site check failed. Check access and try Refresh again. ${controller.signal.aborted ? 'The site did not respond within 30 seconds.' : errorMessage(error)}`);
    }
    finally { clearTimeout(timer); locked.current = false; setChecking(false); }
  };
  const pageTitle = submitted ? `Search | ${workspace}` : view === navigation[workspace][0] ? workspace : `${view} | ${workspace}`;
  React.useEffect(() => {
    if (repo.host.layout === 'viewport') repo.host.setPageTitle?.(`${pageTitle} | Microsoft Employee Hub`);
  }, [repo, pageTitle]);
  React.useEffect(() => {
    let active = true, url: string | undefined;
    repo.host.photo().then(blob => { if (blob && active) { url = URL.createObjectURL(blob); setPhoto(url); } }).catch((error: unknown) => { if (active) setPhotoError(`Profile photo unavailable: ${errorMessage(error)}. Check Graph User.Read approval.`); });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [repo]);
  React.useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [workspace, view, submitted]);
  const go = (next: Workspace, page = navigation[next][0]): void => { setWorkspace(next); setView(page); setSubmitted(''); setQuery(''); setFilter('All'); setActionError(undefined); top.current?.scrollIntoView({ block: 'start' }); };
  const closeDetail = (): void => setSelection(undefined);
  const create = (list: ListName, category?: string, catalogId?: number, deviceId?: number): void => { setSelection(undefined); setEdit({ list, category, catalogId, deviceId }); };
  const toggle = async (kind: string, key: string, value = ''): Promise<void> => {
    if (locked.current) return; locked.current = true; setActionBusy(true); setActionError(undefined);
    try {
      await repo.togglePreference(kind, key, value);
    } catch (error) { if (unavailable(error)) recover?.(errorMessage(error)); else setActionError(errorMessage(error)); }
    finally { locked.current = false; setActionBusy(false); }
  };
  const fullName = repo.host.user.name, firstName = fullName.trim().split(/\s+/)[0], initials = fullName.split(/\s+/).slice(0, 2).map(part => part[0]).join('');
  const date = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: repo.host.site.timeZone });
  return <>
    <div ref={top} />
    <a className={styles.skip} href={`#${contentId}`} onClick={e => { e.preventDefault(); heading.current?.focus(); }}>Skip to content</a>
    <header className={styles.header}><div className={styles.headerMain}><button className={styles.brandHome} onClick={() => go('Home')} aria-label="Microsoft Employee Hub home"><Wordmark /><span>Employee Hub</span></button>
      <nav className={styles.primary} aria-label="Primary navigation">{workspaces.map(w => <button key={w} aria-current={w === workspace ? 'page' : undefined} onClick={() => go(w)}>{w}</button>)}</nav>
      <form className={styles.search} role="search" onSubmit={e => { e.preventDefault(); setSubmitted(query.trim()); }}><Input contentBefore={<Search24Regular />} aria-label={`Search ${workspace}`} placeholder={`Search ${workspace === 'Home' ? 'stories, places, possibilities' : workspace}`} value={query} onChange={(_, d) => setQuery(d.value)} maxLength={100} /><Button type="submit" appearance="subtle">Search</Button></form>
      <Button appearance="subtle" icon={<ArrowClockwise24Regular />} aria-label="Refresh" title="Refresh from SharePoint" disabled={checking || actionBusy} onClick={() => { void force(); }} />
      <Button appearance="subtle" icon={<Bookmark24Regular />} aria-label="Open your saved items" onClick={() => go('Home', 'Saved')} />
      <Button appearance="subtle" icon={dark ? <WeatherSunny24Regular /> : <WeatherMoon24Regular />} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme} />
      <button className={styles.avatar} onClick={() => setUtility('profile')} aria-label={`Your profile, ${fullName}`}>{photo ? <img src={photo} alt="" /> : initials}</button></div>
      <div className={styles.headerBottom}><nav aria-label={`${workspace} scenarios`}>{navigation[workspace].map(page => <button key={page} aria-current={page === view && !submitted ? 'page' : undefined} onClick={() => go(workspace, page)}>{page}</button>)}</nav>
        <Button appearance="subtle" icon={<Database24Regular />} onClick={() => setUtility('data')}>Data & lists</Button></div>
    </header>
    <main className={styles.main} ref={heading} id={contentId} tabIndex={-1}>
      <div className={styles.context}><span><i /> {workspace === 'Home' ? `HELLO, ${firstName.toUpperCase()}. THERE’S A WORLD OF POSSIBILITY HERE.` : workspace === 'HRWeb' ? 'YOUR PERSONAL HRWEB / MADE FOR YOUR WORKING LIFE' : 'YOUR TECHNOLOGY. YOUR MOMENTUM.'}</span><time dateTime={now.toISOString()}>{date}</time></div>
      <div className={styles.readStatus}><span role="status" data-error={!!read.error}>{read.error ? read.data ? `Showing older data · last checked ${read.checked?.toLocaleTimeString()}` : 'Could not load SharePoint data' : read.busy || checking ? 'Refreshing from SharePoint…' : `SharePoint · read ${read.at?.toLocaleTimeString()} · checked ${read.checked?.toLocaleTimeString()}`}</span>{submitted && <Button size="small" onClick={() => { setSubmitted(''); setQuery(''); }}>Clear search</Button>}</div>
      {photoError && <MessageBar intent="warning"><MessageBarBody>{photoError} Your initials are shown instead.</MessageBarBody></MessageBar>}
      {actionError && <ErrorState error={actionError} />}
      {read.error && <ErrorState error={read.error} retry={read.refresh} />}
      {!read.data ? !read.error && <Busy /> : <div aria-busy={read.busy}><Surfaces workspace={workspace} view={view} data={read.data} userName={firstName} email={repo.host.user.email} now={now} doc={repo.host.document}
        query={submitted} filter={filter} setFilter={setFilter} canWrite={readiness.canWrite} canManage={readiness.canManage} actionBusy={actionBusy}
        go={go} open={(list, item) => setSelection({ list, id: item.Id })} create={create} toggle={(kind, key, value) => { void toggle(kind, key, value); }} /></div>}
    </main>
    <footer className={styles.footer}><Wordmark /><span>Your work. Your life. A little more connected.</span><button onClick={() => setUtility('data')}>Live SharePoint foundation ↗</button></footer>
    <div ref={setPortal} className={styles.portal} />
    {portal && selection && <Detail key={`${selection.list}:${selection.id}`} repo={repo} selection={selection} mountNode={portal} canManage={readiness.canManage} canWrite={readiness.canWrite} onClose={closeDetail} onEdit={(list, row) => { setSelection(undefined); setEdit({ list, row }); }} onRequest={(category, catalogId, deviceId) => create('Requests', category, catalogId, deviceId)} />}
    {portal && edit && <Editor repo={repo} list={edit.list} row={edit.row} workspace={workspace} category={edit.category} catalogId={edit.catalogId} deviceId={edit.deviceId} devices={(read.data?.Devices || []).filter(r => r.OwnerEmail === repo.host.user.email)} catalog={read.data?.Catalog || []} plans={(read.data?.Requests || []).filter(r => r.RequesterEmail === repo.host.user.email && r.Category === 'Time away')} mountNode={portal} onClose={() => setEdit(undefined)} onOpen={row => { setEdit(undefined); setSelection({ list: edit.list, id: row.Id }); }} />}
    {portal && utility && <Modal title={utility === 'data' ? 'A live foundation. A clearer picture.' : 'A little space for you.'} mountNode={portal} onClose={() => { if (!batchLock.current) setUtility(undefined); }} actions={<Button appearance="primary" disabled={!!batchProgress} onClick={() => setUtility(undefined)}>Done</Button>}>
      <Button onClick={followDevice}>Use device appearance</Button>
      {utility === 'data' && readiness.canManage && <section className={styles.batch}>
        <Kicker>DEMO CONTENT / SITE OWNERS</Kicker>
        {batchSaved && <p role="status">Verified 91 new examples in SharePoint. Existing records were preserved.</p>}
        {!batch ? <Button onClick={() => { setBatchSaved(false); setBatch({ id: newKey(), date: new Date(repo.now()), shuffle: 0 }); }}>Generate sample content</Button> : <>
          <h3>Review {examples.length} shared examples</h3>
          <p>{repo.host.site.title} · Devices and personal requests use your account. Support teams are fictional. No invitations or messages will be sent.</p>
          <SampleCounts repo={repo} />
          <details><summary>Preview titles and assignments</summary>{examples.map(row => <p key={row.key}>{row.list} · {row.values.Title} {row.values.Assignee && ` / ${row.values.Assignee}`}</p>)}</details>
          <p className={styles.note}>Retry keeps the same examples until you reload this page. Cancel won’t remove any saved items.</p>
          {batchError && <ErrorState error={batchError} />}
          {batchProgress ? <div role="status"><picture><source media="(prefers-reduced-motion: reduce)" srcSet={setupStatic} /><img src={setupAnimation} width="48" alt="" /></picture>{batchProgress.stage} · {batchProgress.completed}/{batchProgress.total}<ProgressBar value={batchProgress.completed / batchProgress.total} /></div> :
            <div className={styles.actions}>
              {!batchError && <Button onClick={() => setBatch({ ...batch, shuffle: batch.shuffle + 1 })}>Shuffle assignments</Button>}
              <Button onClick={() => { setBatch(undefined); setBatchError(undefined); }}>Cancel</Button>
              <Button appearance="primary" onClick={() => { void saveBatch(); }}>{batchError ? 'Retry batch' : 'Add sample content'}</Button>
            </div>}
        </>}
      </section>}
      {utility === 'profile' ? <><div className={styles.profile}><div className={styles.avatar}>{photo ? <img src={photo} alt="" /> : initials}</div><h2>{fullName}</h2><p>{repo.host.user.email}</p></div>{photoError && <ErrorState error={photoError} />}<p>Your name comes from the signed-in SharePoint user. Your photo is requested from Microsoft Graph. No personal values are stored in the browser.</p><p>This demonstration does not infer a life event, location, health, benefits eligibility or work performance from your activity. Bookmarks, reviews and workplace choices are explicit list records.</p></> :
        <><Kicker>THE DATA BEHIND YOUR WORKING DAY</Kicker><p>Content comes from this site’s SharePoint lists. Examples are illustrative, not live market, HRIS or ITSM feeds.</p><p><strong>{repo.host.site.title}</strong><br />{repo.host.site.url}</p><div className={styles.listDirectory}>{schema.map(def => <a href={repo.listLink(def.name)} key={def.name} target="_blank" rel="noreferrer"><strong>EH_{def.name}</strong><span>{def.ownerOnly ? 'Owner-write protected' : 'Editable using site permissions'} / {def.fields.length} fields ↗</span></a>)}</div><p>Verified records stay in memory for this visit. We check for changes in the background. Use Refresh to recheck access and reload this workspace now.</p><p>Delete or edit content through normal lists. Setup will not restore intentionally deleted business rows after Ready. If a list/column is damaged, review repair with a site owner; do not delete the setup list to force a reset.</p><details><summary>Third-party software notices</summary><p>{notices.description}</p><p>Additional upstream declarations without a root license file: {notices.missingLicenseFiles.join('; ')}.</p><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 11 }}>{notices.groups.map(group => `${group.packages.join('\n')}\n\n${group.notice}`).join('\n\n----------------------------------------\n\n')}</pre></details></>}
    </Modal>}
  </>;
}
