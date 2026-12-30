import * as React from 'react';
import * as strings from 'MomentumSinglePageApplicationStrings';
import { Button, FluentProvider, ProgressBar, Spinner, useRestoreFocusTarget } from '@fluentui/react-components';
import { ArrowSyncRegular, CheckmarkCircleRegular, LockClosedRegular, SettingsRegular, WeatherMoonRegular, WeatherSunnyRegular } from '@fluentui/react-icons';
import { createDOMRenderer, RendererProvider } from '@griffel/react';
import { type Brand, type Host, type Plan, message, newPlan } from '../data/model';
import { MissingLists, RequestError, SharePoint } from '../data/sharePoint';
import { ListRecovery } from './ListRecovery';
import { readBoard } from '../data/board';
import { inspect, type Inspection, type Progress, provision } from '../data/setup';
import { Face } from './People';
import { Setup, Poster } from './Setup';
import Workboard from './Workboard';
import { type Page, ProjectSettings, ProjectView } from './ProjectViews';
import brand from '../assets/brand.png';
import white from '../assets/white.png';
import steps from '../assets/steps.gif';
import still from '../assets/still.gif';
import styles from './Momentum.module.scss';
import { projectTheme } from './projectTheme';

export default function MomentumComponent({host}:{host:Host}): React.ReactElement {
  const scope=`${host.webId}:${host.url}:${host.user.login}`;
  return <Project key={scope} host={host}/>;
}

function Project({host:origin}:{host:Host}): React.ReactElement {
  const host=React.useMemo<Host>(()=>{
    const photos=new Map<string,{until:number; image:Promise<Blob>}>();
    return {...origin,photo:id=>{
      const known=photos.get(id);
      if(known && Date.now()<known.until)return known.image;
      const image=origin.photo(id);
      const entry={until:Date.now()+300000,image};
      photos.set(id,entry);
      image.catch(()=>{entry.until=Date.now()+60000;});
      return image;
    }};
  },[origin]);
  const doc=host.element.ownerDocument;
  const win=doc.defaultView;
  const renderer=React.useMemo(()=>createDOMRenderer(doc),[doc]);
  const modeKey=`momentum:${host.webId}:${host.user.login}:mode`;
  const compactKey=`momentum:${host.webId}:${host.user.login}:board-compact`;
  const system=React.useMemo(()=>win?.matchMedia('(prefers-color-scheme: dark)'),[win]);
  const [osDark,setOS]=React.useState(!!system?.matches);
  const [mode,setMode]=React.useState(()=>{
    try{return win?.sessionStorage.getItem(modeKey) || 'system';}catch{return 'system';}
  });
  const [compactChoice,setCompact]=React.useState<boolean>();
  const [preview,setPreview]=React.useState<{brand:Brand; mode:string}>();
  const settingsTrigger=useRestoreFocusTarget();
  const appearance=preview?.mode ?? mode;
  const dark=appearance==='dark' || (appearance==='system' && osDark);
  React.useEffect(()=>{
    const changed=():void=>setOS(!!system?.matches);
    system?.addEventListener('change',changed);
    return ()=>system?.removeEventListener('change',changed);
  },[system]);
  const [preferenceWarning,setWarning]=React.useState('');
  React.useEffect(()=>{
    try {
      const value=win?.sessionStorage.getItem(compactKey);
      setCompact(value==='true'?true:value==='false'?false:undefined);
    } catch {setWarning('Board layout applies until reload. Session storage is unavailable.');}
  },[win,compactKey]);
  const chooseCompact=(value:boolean):void=>{
    setCompact(value);
    try {win?.sessionStorage.setItem(compactKey,String(value));}
    catch {setWarning('Board layout applies until reload. Session storage is unavailable.');}
  };
  const choose=(value:string):void=>{
    setMode(value);
    try {
      if(value==='system')win?.sessionStorage.removeItem(modeKey);else win?.sessionStorage.setItem(modeKey,value);
    } catch {setWarning('Appearance applies until reload. Session storage is unavailable.');}
  };
  const [inspection,setInspection]=React.useState<Inspection>();
  const [plan,setPlan]=React.useState<Plan>();
  const [progress,setProgress]=React.useState<Progress>();
  const [error,setError]=React.useState('');
  const [missing,setMissing]=React.useState<MissingLists>();
  const [page,setPage]=React.useState<Page>('Board');
  const settings=!!preview;
  const [postCount,setPostCount]=React.useState<number>();
  const [countError,setCountError]=React.useState(false);
  const [loading,setLoading]=React.useState(true);
  const [cycle,setCycle]=React.useState(0);
  const [detail,setDetail]=React.useState(false);
  const [service,setService]=React.useState<SharePoint>();
  const provisioning=React.useRef(false);
  const retry=React.useCallback(()=>setCycle(n=>n+1),[]);
  const [syncError,setSyncError]=React.useState('');
  const [syncing,setSyncing]=React.useState(false);
  const [forcing,setForcing]=React.useState(false);
  const lastCheck=React.useRef(0);
  const sequence=React.useRef(0);
  const working=React.useRef(false);
  const board=inspection?.state==='ready'?inspection.board:undefined;
  const ready=!!board;
  React.useEffect(()=>{
    let active=true;
    setCountError(false);
    if(service && board?.newsEnabled) {
      if(!board.newsVersion){setCountError(true);setPostCount(undefined);return;}
      service.collection(`${service.path('News')}/items?$select=Id&$top=1000`).then(rows=>{
        if(active)setPostCount(rows.length);
      }).catch(()=>{if(active && !service.signal.aborted){setCountError(true);setPostCount(undefined);}});
    } else setPostCount(undefined);
    return ()=>{active=false;};
  },[service,board?.newsEnabled,board?.newsVersion]);
  React.useEffect(()=>{
    const controller=new AbortController();
    const sp=new SharePoint(host,controller.signal);
    let timeout=false;
    const deadline=setTimeout(()=>{timeout=true;controller.abort();setError('Site inspection timed out. Check your connection and retry.');setLoading(false);},30000);
    setMissing(undefined);setError('');setSyncError('');setLoading(true);setSyncing(false);setForcing(false);
    inspect(sp).then(result=>{
      if(controller.signal.aborted) return;
      lastCheck.current=Date.now();
      setService(sp);setInspection(result);
      if(result.state!=='ready' || !result.board.newsEnabled)setPage(p=>p==='Announcements'?'Board':p);
      setPlan(result.state==='resume'?result.plan:undefined);
    }).catch((err:unknown)=>{
      if(!controller.signal.aborted && !timeout) {
        if(err instanceof MissingLists){setService(sp);setMissing(err);}
        else setError(message(err));
      }
    }).finally(()=>{clearTimeout(deadline);if(!controller.signal.aborted)setLoading(false);});
    return ()=>{clearTimeout(deadline);controller.abort();sequence.current++;working.current=false;};
  },[host,cycle]);

  const sync=React.useCallback((reason:'check'|'write'|'force'):void=>{
    if(!service || service.signal.aborted) return;
    if(reason==='check' && (working.current || Date.now()-lastCheck.current<15000))return;
    const generation=++sequence.current;
    working.current=true;
    lastCheck.current=Date.now();
    setSyncing(true);
    if(reason==='force'){setForcing(true);service.resetSnapshots();}
    const update=async ():Promise<Inspection>=>{
      if(reason==='force')return inspect(service);
      return {state:'ready',board:await readBoard(service)};
    };
    update().then(result=>{
      if(service.signal.aborted || sequence.current!==generation)return;
      if(result.state!=='ready') {
        setInspection(undefined);
        retry();
        return;
      }
      setInspection(result);
      setSyncError('');
      if(!result.board.newsEnabled)setPage(p=>p==='Announcements'?'Board':p);
    }).catch((err:unknown)=>{
      if(service.signal.aborted || sequence.current!==generation)return;
      if(err instanceof MissingLists){
        service.resetSnapshots();setInspection(undefined);setMissing(err);
      } else if(err instanceof RequestError && [401,403,404].includes(err.status)) {
        service.resetSnapshots();
        setInspection(undefined);setError(message(err));
      } else setSyncError(message(err));
    }).finally(()=>{
      if(sequence.current===generation){working.current=false;setSyncing(false);setForcing(false);}
    });
  },[service,retry]);
  const refresh=React.useCallback(()=>sync('write'),[sync]);
  const force=React.useCallback(()=>sync('force'),[sync]);
  const recheck=():void=>{setInspection(undefined);setService(undefined);setPlan(undefined);retry();};
  React.useEffect(()=>{
    if(!ready || detail || settings || loading || error) return;
    const check=():void=>{if(doc.visibilityState==='visible' && win?.navigator.onLine!==false)sync('check');};
    const timer=win?.setInterval(check,60000);
    win?.addEventListener('focus',check);
    win?.addEventListener('online',check);
    doc.addEventListener('visibilitychange',check);
    return ()=>{
      win?.clearInterval(timer);
      win?.removeEventListener('focus',check);
      win?.removeEventListener('online',check);
      doc.removeEventListener('visibilitychange',check);
    };
  },[ready,detail,settings,loading,error,win,doc,sync]);
  const start=():void=>{
    if(!service || !plan || provisioning.current) return;
    provisioning.current=true;
    provision(service,plan,setProgress).then(data=>{
      setInspection({state:'ready',board:data});setPlan(undefined);
    }).catch((err:unknown)=>setError(message(err))).finally(()=>{setProgress(undefined);provisioning.current=false;});
  };
  const currentHost=service?.host || host;
  const theme=plan?.brand || preview?.brand || board?.brand || 'Relay';
  const fluentTheme=React.useMemo(()=>projectTheme(theme,dark),[theme,dark]);
  const displayBoard=board && preview ? {...board,brand:preview.brand} : board;
  const route=(value:Page):void=>{if(page!==value){setPage(value);sync('check');}};
  const pages:Page[]=['Board','Roadmap','Brief','Progress'];
  if(board?.newsEnabled) pages.push('Announcements');
  return <RendererProvider renderer={renderer} targetDocument={doc}>
    {/* Portals need the Fluent theme, not the application shell's opaque background. */}
    <FluentProvider targetDocument={doc} theme={fluentTheme} applyStylesToPortals={false} className={styles.momentum}
      data-brand={theme} data-dark={dark} data-layout={host.layout || 'container'} data-preview={settings}>
      <header>
        <img src={dark?white:brand} alt="Zava"/><strong>{strings.Title}</strong>
        <span className="project">/ &nbsp;{board?.name || host.site}</span>
        {board && <nav aria-label="Project">{pages.map(name=><button key={name} aria-current={page===name?'page':undefined} onClick={()=>route(name)}>
          {name}{name==='Announcements' && !!postCount && <span className="postCount" aria-label={`${postCount} published`}>{postCount}</span>}
        </button>)}</nav>}
        <div className="end row">
          {board && <Button appearance="subtle" icon={<ArrowSyncRegular/>} aria-label="Refresh" onClick={force} disabled={forcing || syncing}
            className={syncing?'syncing':undefined} aria-busy={syncing}
            title={`Refresh now · Last checked ${board.readAt.toLocaleTimeString()}`}/>}
          <Button appearance="subtle" icon={dark?<WeatherSunnyRegular/>:<WeatherMoonRegular/>} aria-label={dark?'Use light mode':'Use dark mode'}
            onClick={()=>choose(dark?'light':'dark')}/>
          {board && <Button {...settingsTrigger} appearance="subtle" icon={<SettingsRegular/>} title="Project settings" aria-label="Project settings"
            disabled={loading || syncing || !!error} onClick={()=>setPreview({brand:board.brand,mode})}/>}
          <Face host={host} name={host.user.name} id="me"/>
        </div>
      </header>
      <main aria-busy={loading || !!progress} data-wide={page==='Board' && !!board && board.stages.length>=5}>
        {preferenceWarning && <p role="status">{preferenceWarning}</p>}
        {missing?<ListRecovery service={service} host={host} missing={missing.names} check={recheck}/>:
          error?<section className="sheet form"><h2>Let’s check the project.</h2><p role="alert">{error}</p>
          <a href={`${host.url}/_layouts/15/viewlsts.aspx`}>Open site contents</a><Button onClick={retry}>Retry</Button></section>:
          progress?<div className="hero"><Poster brand={theme} name={host.site}/><section className="sheet form" role="status">
            <picture><source media="(prefers-reduced-motion: reduce)" srcSet={still}/><img src={steps} alt=""/></picture>
            <h2>Setting up your board.</h2><p>{progress.stage}</p>
            <ProgressBar aria-label="Verified setup operations" value={progress.completed} max={progress.total}/>
            <b>{progress.completed} of {progress.total} verified</b><p>You can resume from this site if interrupted.</p></section></div>:
          !inspection || !service || (loading && !board)?<Spinner label="Checking Momentum lists and your site permissions…"/>:
          board && displayBoard?<>
            {board.announcementsMissing && <ListRecovery service={service} host={host} missing={['News']} check={recheck}/>}
            {syncError && page!=='Board' && <div className="row" role="alert">
              Showing data from {board.readAt.toLocaleTimeString()}. Refresh failed: {syncError}
              <Button onClick={force}>Retry</Button>
            </div>}
            {countError && <small role="status">Announcement count unavailable. Use Refresh to retry.</small>}
            {page==='Board' || page==='Progress' ?
              <Workboard board={displayBoard} sp={service} progress={page==='Progress'} refresh={refresh} inspecting={setDetail}
                compactChoice={compactChoice} compactChange={chooseCompact} syncing={syncing} syncError={syncError} retryRefresh={force}/> :
              <ProjectView key={page} board={displayBoard} sp={service} page={page} navigate={route} refresh={refresh} inspecting={setDetail}/>}
            <ProjectSettings open={settings} board={board} sp={service} mode={mode} brand={theme} appearance={appearance} refresh={refresh}
              preview={(b,m)=>setPreview({brand:b,mode:m})} close={()=>setPreview(undefined)}
              saved={enabled=>{
                if(appearance!==mode) choose(appearance);
                setPreview(undefined);
                if(theme!==board.brand || enabled!==board.newsEnabled) {
                  setInspection({state:'ready',board:{...board,brand:theme,newsEnabled:enabled}});
                  if(!enabled && page==='Announcements')setPage('Board');
                  refresh();
                }
              }}/>
          </>:
          plan?<Setup key={inspection.state} host={currentHost} plan={plan} resume={inspection.state==='resume'} change={setPlan} start={start}
            cancel={()=>{if(inspection.state==='resume' || win?.confirm('Discard this setup draft?'))setPlan(undefined);}}/>:
          <section className="hero intro"><Poster brand={theme} name={host.site}/><div className="form">
            <span className="ey">{host.site} · SharePoint</span>
            {inspection.state==='new' || inspection.state==='owner' ? <>
              <h1>Momentum needs<br/><em>SharePoint lists.</em></h1>
              <p>{inspection.partial ? 'Setup is incomplete on this site.' : 'This site is missing the lists Momentum needs to run.'}
                {' '}Setup creates six lists for your project, team, stages, milestones, work and setup status. Announcements are optional.</p>
              <div className="accessNote" role="status">
                {inspection.state==='new' ? <CheckmarkCircleRegular aria-hidden/> : <LockClosedRegular aria-hidden/>}
                <div>
                  <b>{inspection.state==='new'?'You have permission to set up Momentum.':'Ask a site owner to finish setup.'}</b>
                  <p>Setup requires site ownership, Manage Lists, and permission to view, add and edit items.</p>
                </div>
              </div>
              <div className="row">
                <Button appearance="primary" disabled={inspection.state!=='new'} onClick={()=>{
                  if(inspection.state==='new') setPlan(newPlan(currentHost));
                }}>{strings.WelcomeLabel}</Button>
                {inspection.state==='owner' && <Button appearance="subtle" icon={<ArrowSyncRegular/>} onClick={retry}>Check again</Button>}
              </div>
              {inspection.state==='new' && <small>Nothing is created until you review your choices and start provisioning.</small>}
            </> : <>
              <h1>Project setup<br/><em>is in progress.</em></h1>
              <p>{inspection.state==='running'?'Another owner is setting up this site.':'This site has unfinished setup.'}</p>
              <Button onClick={retry}>Check again</Button>
            </>}
          </div></section>}
      </main>
    </FluentProvider>
  </RendererProvider>;
}
