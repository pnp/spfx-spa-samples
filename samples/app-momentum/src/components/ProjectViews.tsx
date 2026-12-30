import * as React from 'react';
import { Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, DrawerBody, DrawerFooter, DrawerHeader, DrawerHeaderTitle, Field, Input, OverlayDrawer, Select, Spinner, Switch, Textarea, useRestoreFocusSource } from '@fluentui/react-components';
import { AddRegular, ArrowLeftRegular, CheckmarkRegular, DismissRegular, EditRegular } from '@fluentui/react-icons';
import { type Board, type Brand, brands, dayLabel, key, message, states, validDay } from '../data/model';
import { object, type Row, type SharePoint } from '../data/sharePoint';
import { saveSettings } from '../data/setup';
import { title } from '../data/schema';
import { dateInZone } from '../data/dates';
import { artwork, Poster } from './Setup';
import { SampleContent } from './SampleContent';
import styles from './Momentum.module.scss';

export type Page = 'Board'|'Roadmap'|'Brief'|'Progress'|'Announcements';
type Source = 'Project'|'Milestones'|'News';
interface Props {
  sp: SharePoint;
  board: Board;
  navigate: (page: Page)=>void;
  refresh: ()=>void;
  inspecting: (active: boolean)=>void;
}
interface Draft { title: string; body: string; day: string; state: string; key: string }

export function ProjectSettings({sp,board,close,saved,mode,appearance,brand,preview,open,refresh}: Pick<Props,'sp'|'board'|'refresh'> & {
  close:()=>void; saved:(news:boolean)=>void; mode:string; appearance:string; brand:Brand;
  preview:(brand:Brand,appearance:string)=>void; open:boolean
}): React.ReactElement {
  const [news,setNews]=React.useState(board.newsEnabled);
  const [samples,setSamples]=React.useState(false);
  const restoreFocus=useRestoreFocusSource();
  const changed=brand!==board.brand || news!==board.newsEnabled;
  const createList=news && !board.newsEnabled && !board.hasAnnouncementList;
  const [allowed,setAllowed]=React.useState<boolean>();
  const [saving,setSaving]=React.useState(false);
  const [error,setError]=React.useState('');
  React.useEffect(()=>{
    if (!open) {setSamples(false);return;}
    setAllowed(undefined);setNews(board.newsEnabled);setSaving(false);setError('');
    let active=true;
    sp.owner().then(ok=>{if(active)setAllowed(ok);}).catch((e:unknown)=>{if(active)setError(message(e));});
    return ()=>{active=false;};
  },[sp,board,open]);
  const save=():void=>{
    if(saving) return;
    if(!changed){saved(board.newsEnabled);return;}
    if(!allowed) return;
    setSaving(true);setError('');
    saveSettings(sp,board,brand,news).then(()=>saved(news)).catch((e:unknown)=>{setSaving(false);setError(message(e));});
  };
  return <OverlayDrawer {...restoreFocus} position="end" open={open} className={styles.settingsPanel} backdrop={{className:styles.settingsBackdrop}}
    onOpenChange={(_,d)=>{if(!d.open && !saving)close();}}>
      <DrawerHeader>
        <DrawerHeaderTitle action={<Button disabled={saving} appearance="subtle" aria-label="Close settings" icon={<DismissRegular/>} onClick={close}/>}>
          {samples?'Review sample content':'Project settings'}
        </DrawerHeaderTitle>
      </DrawerHeader>
      {samples?<SampleContent board={board} sp={sp} busy={saving} setBusy={setSaving} refresh={refresh}
        cancel={()=>setSamples(false)} close={close}/>:<>
      <DrawerBody>
        <div className="form">
          <div>
            <b>Project theme</b>
            <p role="status">{brand===board.brand?`${brand} is the current theme.`:`Previewing ${brand}. Only you can see this change.`}</p>
          </div>
          <div className="themeOptions" role="group" aria-label="Project theme">{brands.map(b=><button type="button" disabled={!allowed || saving} key={b}
            aria-pressed={brand===b} onClick={()=>preview(b,appearance)}><img alt="" src={artwork[b]}/>
            <span>{b}{brand===b && <CheckmarkRegular aria-hidden/>}</span></button>)}</div>
          <small>Saving shares the theme with everyone on {sp.host.site}.</small>
          <Field label="Your appearance · this session only"><Select disabled={saving} value={appearance} onChange={(_,d)=>preview(brand,d.value)}>
            <option value="system">Follow device appearance</option><option value="light">Light</option><option value="dark">Dark</option>
          </Select></Field>
          <Switch label="Enable announcements" checked={news} disabled={!allowed || saving || board.announcementsMissing} onChange={(_,d)=>setNews(d.checked)}/>
          {board.announcementsMissing && <small>Check list recovery on the Board before changing announcements.</small>}
          {news!==board.newsEnabled && <div role="status">{createList?
            `Momentum Announcements is missing. Create the list on ${sp.host.url} with three fields, two indexes and inherited site permissions to enable this tab. No sample announcements will be added.`:
            news?`Verify and reuse ${title('News')} on ${sp.host.url}. Existing announcements will be preserved.`:
            'Hide the Announcements tab for everyone. Existing announcements and permissions will be preserved.'}</div>}
          {allowed===false && <p>Only a site owner can change the project theme and announcements.</p>}
          {allowed && <div className="sampleIntro">
            <b>FlowPilot · Sample content</b>
            <p>Preview 10 launch tasks{board.newsEnabled?' and 5 optional announcements':''} using your project stages and team.</p>
            <Button disabled={changed || appearance!==mode || saving || !board.canAdd || !board.team.some(m=>m.active)}
              onClick={()=>setSamples(true)}>Generate sample content</Button>
            {(changed || appearance!==mode) && <small>Save or cancel your settings changes first.</small>}
            {!board.team.some(m=>m.active) && <small>Add an active teammate first.</small>}
            {!board.canAdd && <small>You need permission to add work.</small>}
          </div>}
        </div>
        {error && <p role="alert">{error}</p>}
        {saving && <Spinner label="Verifying project settings in SharePoint…"/>}
      </DrawerBody>
      <DrawerFooter>
        <Button disabled={saving} onClick={close}>Cancel</Button>
        <Button appearance="primary" disabled={saving || (changed ? !allowed : mode===appearance)} onClick={save}>{createList?'Create list and enable':'Save settings'}</Button>
      </DrawerFooter>
      </>}
  </OverlayDrawer>;
}

function draftFor(source:Source, row?:Row):Draft {
  return {
    title:String((source==='Project'?row?.Mission:row?.Title) || ''),
    body:String((source==='Project'?row?.Context:source==='News'?row?.Body:row?.Detail) || ''),
    day:String(row?.TargetDay || ''),state:String(row?.State || states[0]),key:row?.Key || key()
  };
}

function Editor({sp,board,source,id,close,saved,open}:Pick<Props,'sp'|'board'> & {
  source:Source; id?:number; close:()=>void; saved:(row:Row)=>void; open:boolean
}):React.ReactElement {
  const [previous,setPrevious]=React.useState<Row>();
  const [draft,setDraft]=React.useState<Draft>();
  const [dirty,setDirty]=React.useState(false);
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState('');
  const [retry,setRetry]=React.useState(0);
  const brief=source==='Project', news=source==='News';
  React.useEffect(()=>{
    if (!open) {
      setDraft(undefined);setPrevious(undefined);setBusy(false);setDirty(false);setError('');
      return;
    }
    let active=true;
    const load=async ():Promise<void>=>{
      const row=brief || id ? (await sp.rows(source,id?`Id eq ${id}`:"Key eq 'project'"))[0] : undefined;
      if((brief || id) && !row) throw new Error('This item is no longer available. Refresh the project.');
      if(active){setPrevious(row);setDraft(draftFor(source,row));}
    };
    load().catch((e:unknown)=>{if(active)setError(message(e));});
    return ()=>{active=false;};
  },[source,sp,brief,id,retry,open]);
  const patch=(delta:Partial<Draft>):void=>{if(draft){setDirty(true);setDraft({...draft,...delta});}};
  const dismiss=():void=>{
    if(!busy && (!dirty || sp.host.element.ownerDocument.defaultView?.confirm('Discard unsaved changes?'))) close();
  };
  const save=async ():Promise<void>=>{
    if(!draft || busy) return;
    const title=draft.title.trim(), body=draft.body.trim();
    if(!title || (news && !body)){setError('Complete all required fields.');return;}
    if(source==='Milestones' && (!validDay(draft.day) || draft.day<board.start || draft.day>board.end)){
      setError(`Select a date from ${dayLabel(board.start,true)} to ${dayLabel(board.end,true)}.`);return;
    }
    setBusy(true);setError('');
    try {
      const permissions=await sp.api(`${sp.path(source)}/effectivebasepermissions`);
      if(!(Number(permissions.Low)&(previous?4:2))) throw new Error('You no longer have permission to save this item.');
      if(news && (await sp.rows('Project'))[0]?.NewsEnabled!==true) throw new Error('Announcements are now off for this project.');
      const fields=brief ? {Mission:title,Context:body || null} : news ?
        {Title:title,Body:body,...(!previous?{PublishedAt:new Date(sp.now()).toISOString()}: {})} :
        {Title:title,Detail:body || null,TargetDay:draft.day,State:draft.state};
      const row=await sp.save(source,{...(!previous?{Key:draft.key}:{}),...fields},previous);
      saved(row);
    } catch(e){setError(message(e));setBusy(false);}
  };
  return <Dialog open={open} onOpenChange={(_,d)=>{if(!d.open)dismiss();}}>
    <DialogSurface className={styles.editor} data-announcement={news}><DialogBody>
      <DialogTitle action={<Button icon={<DismissRegular/>} appearance="subtle" aria-label="Close editor" onClick={dismiss}/>}>
        {brief?'Edit brief':news?id?'Edit announcement':'New announcement':id?'Edit milestone':'Add milestone'}
      </DialogTitle>
      <DialogContent>
        {error && <p role="alert">{error}</p>}
        {!draft && !error && <Spinner label="Reading from SharePoint…"/>}
        {draft && <div className="form">
          <Field required label={brief?'Mission statement':news?'Headline':'Milestone title'}>
            <Input value={draft.title} maxLength={brief?300:120} onChange={(_,d)=>patch({title:d.value})}/>
          </Field>
          {source==='Milestones' && <div className="two">
            <Field required label="Target date"><Input type="date" min={board.start} max={board.end} value={draft.day} onChange={(_,d)=>patch({day:d.value})}/></Field>
            <Field label="Status"><Select value={draft.state} onChange={(_,d)=>patch({state:d.value})}>{states.map(s=><option key={s}>{s}</option>)}</Select></Field>
          </div>}
          <Field required={news} label={brief?'What does success look like?':news?'Message':'Details'}>
            <Textarea rows={news?14:6} resize={news?'vertical':undefined} maxLength={news?4000:brief?2000:1000} value={draft.body} onChange={(_,d)=>patch({body:d.value})}/>
          </Field>
          {news && <small>Everyone with read access to this site can see this announcement. No email will be sent.</small>}
        </div>}
      </DialogContent>
      <DialogActions>
        <Button onClick={dismiss} disabled={busy}>Cancel</Button>
        {error && !draft && <Button onClick={()=>{setError('');setRetry(i=>i+1);}}>Retry</Button>}
        <Button appearance="primary" disabled={!draft || busy} onClick={()=>{save().catch((e:unknown)=>setError(message(e)));}}>
          {busy?'Saving…':news && !id?'Publish':'Save changes'}
        </Button>
      </DialogActions>
    </DialogBody></DialogSurface>
  </Dialog>;
}

export function ProjectView({sp,board,page,navigate,refresh,inspecting}:Props & {page:'Brief'|'Roadmap'|'Announcements'}):React.ReactElement {
  const source:Source=page==='Brief'?'Project':page==='Roadmap'?'Milestones':'News';
  const [rights,setRights]=React.useState(0);
  const [editing,setEditing]=React.useState<{id?:number}>();
  const [error,setError]=React.useState('');
  const [posts,setPosts]=React.useState<Row[]>();
  const [selected,setSelected]=React.useState<number>();
  const [limit,setLimit]=React.useState(10);
  React.useEffect(()=>{
    let active=true;
    setError('');
    const load=async ():Promise<void>=>{
      const permissions=await sp.rights(source);
      if(active)setRights(permissions);
      if(source!=='News' || !board.newsEnabled) return;
      if(!board.newsVersion)throw new Error('Cannot verify the announcements list. Check site permissions and refresh.');
      const rows=await sp.news(board.newsVersion);
      if(rows.some(r=>!r.Body || !Number.isFinite(Date.parse(String(r.PublishedAt))))) throw new Error(`Review missing content or dates in ${title('News')}.`);
      if(active)setPosts(rows.slice().sort((a,b)=>String(b.PublishedAt).localeCompare(String(a.PublishedAt)) || a.Key.localeCompare(b.Key)));
    };
    load().catch((e:unknown)=>{if(active && !sp.signal.aborted)setError(message(e));});
    return ()=>{active=false;};
  },[source,sp,board.newsEnabled,board.newsVersion]);
  const edit=(id?:number):void=>{inspecting(true);setEditing({id});};
  const close=():void=>{setEditing(undefined);inspecting(false);};
  const canAdd=!!(rights&2),canEdit=!!(rights&4);
  const next=board.dates.find(m=>m.state!=='Done');
  const current=posts?.find(r=>r.Id===selected) || posts?.[0];
  const byline=(row:Row):string=>{
    const author=row.Author ? object(row.Author).Title : undefined;
    return `${author || 'Project team'} · ${dayLabel(dateInZone(String(row.PublishedAt),sp.zone),true)}`;
  };
  const duration=Date.parse(board.end)-Date.parse(board.start);
  const position=(day:string):string=>`${duration?100*(Date.parse(day)-Date.parse(board.start))/duration:50}%`;
  return <>
    {error && <div role="alert">{error} <Button onClick={refresh}>Retry</Button></div>}
    {page==='Brief' && <>
      <section className="brief hero">
        <div className="form">
          <div className="ey">The brief · {board.name}</div>
          <h1>{board.mission}</h1>
          {board.context && <p>{board.context}</p>}
          <div className="row">
            {canEdit && <Button icon={<EditRegular/>} appearance="primary" onClick={()=>edit()}>Edit brief</Button>}
            <Button onClick={()=>navigate('Board')}>Back to Board</Button>
          </div>
        </div>
        <Poster brand={board.brand} name={board.name}/>
      </section>
      <section className="briefFacts sheet">
        <div><span className="ey accent">01 · Project window</span><h3>{dayLabel(board.start,true)} – {dayLabel(board.end,true)}</h3></div>
        <div><span className="ey accent">02 · Next milestone</span><h3>{next?.title || 'All milestones complete'}</h3>
          <Button appearance="subtle" onClick={()=>navigate('Roadmap')}>View Roadmap</Button></div>
        <div><span className="ey accent">03 · Team</span><h3>{board.team.filter(t=>t.active).map(t=>t.name).join(', ')}</h3></div>
      </section>
    </>}
    {page==='Roadmap' && <section className="sheet roadmap">
      <div className="row spread"><div><div className="ey">{board.name} · {board.dates.filter(m=>m.state==='Done').length} of {board.dates.length} complete</div>
        <h1>Project <em>roadmap.</em></h1></div>
        {canAdd && <Button icon={<AddRegular/>} appearance="primary" onClick={()=>edit()}>Add milestone</Button>}
      </div>
      <div className="timeline">
        <div className="axis">
          {board.dates.map((m,i)=><a key={m.key} href={`#milestone-${m.key}`} style={{left:position(m.day)}}
            aria-label={`${m.title}, ${dayLabel(m.day,true)}`} title={m.title} data-done={m.state==='Done'}
            onClick={e=>{e.preventDefault();sp.host.element.querySelector<HTMLElement>(`[data-milestone="${m.id}"]`)?.focus();}}>{i+1}</a>)}
        </div>
        <div className="row spread"><b>{dayLabel(board.start,true)}</b><b>{dayLabel(board.end,true)}</b></div>
      </div>
      {board.dates.map((m,i)=><div className="moment" key={m.key} tabIndex={-1} data-milestone={m.id}>
        <span className="accent">{String(i+1).padStart(2,'0')}</span><time dateTime={m.day}>{dayLabel(m.day,true)}</time>
        <div><h3>{m.title}</h3><p>{m.detail}</p></div><b>{m.state}{m.state!=='Done' && m.day<board.today?' · Late':''}</b>
        {canEdit && <Button appearance="subtle" aria-label={`Edit ${m.title}`} icon={<EditRegular/>} onClick={()=>edit(m.id)}/>}
      </div>)}
    </section>}
    {page==='Announcements' && board.newsEnabled && <section className="news">
      <div className="row spread"><div><div className="ey">{board.name}</div><h1>Project <em>announcements.</em></h1></div>
        {canAdd && <Button icon={<AddRegular/>} appearance="primary" onClick={()=>edit()}>New announcement</Button>}
      </div>
      {!posts && !error && <Spinner label="Reading announcements…"/>}
      {posts && !current && <div className="sheet"><h2>No announcements yet</h2>
        <p>{canAdd?'Share a short message with the team.':'Project announcements will appear here.'}</p></div>}
      {posts && current && <div className="newsGrid" data-reading={!!selected}>
        <div>{posts.slice(0,limit).map(r=><button key={r.Key} aria-current={r.Id===current.Id?'true':undefined}
          className="newsRow" onClick={()=>setSelected(r.Id)}><small>{byline(r)}</small><b>{r.Title}</b><small>{String(r.Body)}</small></button>)}
          {limit<posts.length && <Button onClick={()=>setLimit(n=>n+10)}>Load more</Button>}</div>
        <article className="sheet form">
          <Button className="backNews" icon={<ArrowLeftRegular/>} onClick={()=>setSelected(undefined)}>Back to Announcements</Button>
          <div className="row spread"><small>{byline(current)}{current.Modified!==current.Created?' · Edited':''}</small>
            {canEdit && <Button icon={<EditRegular/>} onClick={()=>edit(current.Id)}>Edit announcement</Button>}</div>
          <h2>{current.Title}</h2><p>{String(current.Body)}</p>
        </article>
      </div>}
    </section>}
    <Editor open={!!editing} source={source} id={editing?.id} sp={sp} board={board} close={close}
      saved={row=>{if(source==='News')setSelected(row.Id);close();refresh();}}/>
  </>;
}
