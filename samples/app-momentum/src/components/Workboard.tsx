import * as React from 'react';
import { Button, Checkbox, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, Field, Input, Select, Spinner, Textarea } from '@fluentui/react-components';
import { AddRegular, ArrowRightRegular, ArrowUpRegular, CheckmarkCircleRegular, ChevronLeftRegular, ChevronRightRegular, DismissRegular, ErrorCircleRegular, FlagRegular, InfoRegular, SearchRegular } from '@fluentui/react-icons';
import { ProgressDashboard } from './ProgressDashboard';
import { type Board, type Work, dayLabel, key, message, priorities, totals, validateWork } from '../data/model';
import type { SharePoint } from '../data/sharePoint';
import { readBoard, saveWork } from '../data/board';
import { Face, memberPhoto, Owner } from './People';
import { Poster } from './Setup';
import styles from './Momentum.module.scss';

interface Props {
  board:Board; sp:SharePoint; progress:boolean; refresh:()=>void; inspecting:(open:boolean)=>void;
  compactChoice?:boolean; compactChange:(value:boolean)=>void;
  syncing:boolean; syncError:string; retryRefresh:()=>void;
}
interface Edit { task:Work; move?:number }
function draft(stage:number):Work {
  return {key:key(),id:0,etag:'',title:'',details:'',label:'',priority:'Normal',stage,due:'',blocked:false,reason:''};
}
export default function Workboard({board,sp,progress,refresh,inspecting,compactChoice,compactChange,syncing,syncError,retryRefresh}:Props):React.ReactElement {
  const [phone,setPhone]=React.useState(()=>sp.host.element.clientWidth<=680);
  const [stageId,setStageId]=React.useState<number>();
  const [query,setQuery]=React.useState('');
  const [mine,setMine]=React.useState(false);
  const [edit,setEdit]=React.useState<Edit>();
  const [detail,setDetail]=React.useState<Board>();
  const [task,setTask]=React.useState<Work>();
  const [dirty,setDirty]=React.useState(false);
  const [error,setError]=React.useState('');
  const [notice,setNotice]=React.useState('');
  const [pending,setPending]=React.useState(false);
  const [retry,setRetry]=React.useState(0);
  const [drop,setDrop]=React.useState<number>();
  const host=sp.host;
  const win=host.element.ownerDocument.defaultView;
  const busy=pending || syncing;
  React.useEffect(()=>{if(syncing)setError('');},[syncing]);
  React.useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setPhone(entry.contentRect.width<=680));
    observer.observe(host.element);
    return ()=>observer.disconnect();
  },[host.element]);
  const compact=compactChoice ?? phone;
  const summary=totals(board);
  const me=board.team.find(m=>m.principal===host.userId);
  const person=(t:Work):Board['team'][number]|undefined=>board.team.find(m=>m.id===t.owner);
  const visible=board.tasks.filter(t=>(!mine || (!!me && me.id===t.owner)) &&
    `${t.title} ${t.label} ${person(t)?.name || ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  const filtered=mine || !!query.trim();
  const noMatches=filtered && !visible.length;
  const fallback=filtered ? board.stages.find(s=>visible.some(t=>t.stage===s.id)) : undefined;
  const selected=board.stages.find(s=>s.id===stageId) || fallback || board.stages[0];
  const index=board.stages.indexOf(selected);
  const nextDate=board.dates.find(d=>d.state!=='Done');
  const dates=phone && compact ? (nextDate?[nextDate]:[]) : board.dates;
  const open=(t:Work,move?:number):void=>{setError('');setNotice('');setDirty(false);setDetail(undefined);setTask(undefined);inspecting(true);setEdit({task:t,move});};
  const close=():void=>{
    if(pending || (dirty && !win?.confirm('Discard unsaved changes?'))) return;
    setEdit(undefined);inspecting(false);
  };
  const patch=(value:Partial<Work>):void=>{if(task){setTask({...task,...value});setDirty(true);setError('');}};
  React.useEffect(()=>{
    if(!edit) return;
    const controller=new AbortController();
    const load=async ():Promise<void>=>{
      const data=await readBoard(sp,edit.task.id);
      if(controller.signal.aborted) return;
      const current=edit.task.id ? data.tasks[0] : edit.task;
      if(edit.move && current.etag!==edit.task.etag) throw new Error('This task has changed. Close and refresh the board.');
      setDetail(data);setTask({...current,stage:edit.move || current.stage});
    };
    load().catch((e:unknown)=>{if(!controller.signal.aborted)setError(message(e));});
    return ()=>controller.abort();
  },[edit,retry,sp,host]);
  const save=async (t:Work):Promise<void>=>{
    if(busy) return;
    setPending(true);setError('');
    try {
      await saveWork(sp,t);
      setStageId(t.stage);
      setNotice(`Saved “${t.title.trim()}” in ${board.stages.find(s=>s.id===t.stage)?.title}.`);
      setEdit(undefined);inspecting(false);setDirty(false);refresh();
    } catch(e) {setError(message(e));}
    finally {setPending(false);}
  };
  const move=(t:Work,stage:number):void=>{
    if(stage===t.stage || !board.canEdit || busy) return;
    if(validateWork({...t,stage},board)) open(t,stage);
    else save({...t,stage}).catch((e:unknown)=>setError(message(e)));
  };
  const cut=board.mission.indexOf(' ',Math.floor(board.mission.length*.24));
  const canSave=task?.id ? detail?.canEdit : detail?.canAdd;
  const quick=!!task && !task.id && task.stage===board.stages[0].id;
  const failure=error?`Changes were not saved. ${error}`:syncError?
    `${notice?'Your changes were saved, but the board could not be refreshed.':`Showing data from ${board.readAt.toLocaleTimeString()}.`} Refresh failed: ${syncError}`:'';
  const statusState=busy?'busy':failure?'error':noMatches?'ready':notice?'success':'ready';
  const statusText=pending?'Saving your changes. Please wait.':syncing?'Refreshing board items. Please wait.':
    failure || (noMatches?'No matching work items. Clear your filters to see all board items.':
      notice || (board.tasks.length?'All board items are loaded.':'Board ready. No work items yet.'));
  if(progress) return <ProgressDashboard board={board} sp={sp} inspecting={inspecting}/>;
  return <div className="workboard" data-busy={busy}>
    <div className={`hero ${compact?'compact':''}`}>
      {!compact && <Poster brand={board.brand} name={board.name}/>}
      <div>
        <div className="row spread"><span className="ey">{board.name} · {dayLabel(board.start)} – {dayLabel(board.end,true)}</span>
          <Button appearance="subtle" onClick={()=>compactChange(!compact)}>{compact?'Expand':'Collapse'}</Button></div>
        {!compact && <>
          <h1>{cut>0?<>{board.mission.slice(0,cut)}<br/><em>{board.mission.slice(cut+1)}</em></>:board.mission}</h1>
          {board.context && <p>{board.context}</p>}
          <div className="row faces">{board.team.filter(m=>m.active).slice(0,6).map(m=>
            <Face key={m.id} name={m.name} host={host} id={memberPhoto(host,m)}/>)}<small>{board.team.filter(m=>m.active).length} teammates</small></div>
        </>}
        <div className="stats">{[['Work complete',`${summary.complete} / ${board.tasks.length}`],['Due in the next 7 days',summary.soon],['Blocked',summary.blocked]]
          .map(([label,n])=><div key={label}><small>{label}</small><b>{n}</b></div>)}</div>
      </div>
    </div>
    {!!dates.length && <div className="rail">{dates.map((d,i)=><div key={d.key} data-done={d.state==='Done'}>
      <span className="ey">{phone && compact?'Next':String(i+1).padStart(2,'0')} / {dayLabel(d.day)} · {d.state}</span><b>{d.title}</b><i/></div>)}</div>}
    <div className="row toolbar">
      {!phone && <div><div className="ey">Small steps. Shared progress.</div><h2>The work that makes it real.</h2></div>}
      <Input className="end" aria-label="Find work" placeholder="Find work…" contentBefore={<SearchRegular/>} value={query}
        onChange={(_,d)=>{setQuery(d.value);setStageId(undefined);}}/>
      <Button aria-pressed={mine} appearance={mine?'primary':'secondary'} onClick={()=>{setMine(!mine);setStageId(undefined);}}>My work</Button>
      {board.canAdd && <Button appearance="primary" icon={<AddRegular/>} disabled={busy} onClick={()=>open(draft(board.stages[0].id))}>Add work</Button>}
    </div>
    {phone && <div className="stagePicker">
      <Button aria-label="Previous stage" disabled={index===0} icon={<ChevronLeftRegular/>} onClick={()=>setStageId(board.stages[index-1].id)}/>
      <Select aria-label="Work stage" value={selected.id} onChange={(_,d)=>setStageId(Number(d.value))}>
        {board.stages.map(s=><option key={s.id} value={s.id}>{s.title} ({visible.filter(t=>t.stage===s.id).length})</option>)}
      </Select>
      <Button aria-label="Next stage" disabled={index===board.stages.length-1} icon={<ChevronRightRegular/>} onClick={()=>setStageId(board.stages[index+1].id)}/>
    </div>}
    <div className="boardStatus" data-state={statusState}>
      <span className="boardStatusIcon" aria-hidden>{busy?<Spinner size="tiny"/>:
        failure?<ErrorCircleRegular/>:noMatches?<InfoRegular/>:<CheckmarkCircleRegular/>}</span>
      <div className="boardStatusText" role={statusState==='error'?'alert':'status'} aria-atomic="true"
        tabIndex={failure?0:undefined} title={statusText}>{statusText}</div>
      {!busy && syncError && !error?<Button appearance="subtle" onClick={retryRefresh}>Retry refresh</Button>:
        noMatches?<Button appearance="subtle" onClick={()=>{setMine(false);setQuery('');}}>Clear filters</Button>:undefined}
    </div>
    <div className="lanes" aria-label="Work stages" aria-busy={busy}>
      {(phone?[selected]:board.stages).map(s=>{
        const tasks=visible.filter(t=>t.stage===s.id);
        return <section key={s.id} className="lane" data-target={s.id===drop}
          onDragOver={e=>{if(board.canEdit && !busy && e.dataTransfer.types.includes('application/x-momentum')) {e.preventDefault();setDrop(s.id);}}}
          onDrop={e=>{e.preventDefault();setDrop(undefined);const t=board.tasks.find(v=>v.key===e.dataTransfer.getData('application/x-momentum'));if(t)move(t,s.id);}}>
          <div className="row"><h3>{s.title}</h3><small>{tasks.length}</small>
            {board.canAdd && <Button className="end" appearance="subtle" aria-label={`Add to ${s.title}`} icon={<AddRegular/>} disabled={busy} onClick={()=>open(draft(s.id))}/>}</div>
          {!tasks.length && <p>{board.tasks.length?'Room for the next move.':'No tasks yet.'}</p>}
          {tasks.map(t=>{
            const owner=person(t);
            const late=t.due && t.due<board.today && t.stage!==board.stages[board.stages.length-1].id;
            return <button type="button" className="card" key={t.key} onClick={()=>open(t)} disabled={busy} draggable={!phone && board.canEdit && !busy}
              onDragStart={e=>e.dataTransfer.setData('application/x-momentum',t.key)} onDragEnd={()=>setDrop(undefined)}>
              <span className="cardTop">
                <span className="ey">{t.label || (t.priority==='High'?'Work item':t.priority)}</span>
                {t.blocked && <span className="marker" title={t.reason || 'Blocked'}><FlagRegular aria-hidden/>Blocked</span>}
                {t.priority==='High' && <span className="marker"><ArrowUpRegular aria-hidden/>High</span>}
              </span>
              <b>{t.title}</b><span className="row">
                {owner?<Face host={host} id={memberPhoto(host,owner)} name={owner.name} size={24}/>:<small>Unassigned</small>}
                <small className={late?'overdue':''}>{dayLabel(t.due)}{late?' · Overdue':''}</small><ArrowRightRegular className="end"/>
              </span></button>;
          })}
        </section>;
      })}
    </div>
    <Dialog open={!!edit} onOpenChange={(_,d)=>{if(!d.open)close();}}>
      <DialogSurface className={styles.editor} data-busy={pending}><DialogBody>
        <DialogTitle action={<Button appearance="subtle" aria-label="Close editor" icon={<DismissRegular/>} onClick={close}/>}>
          {edit?.move?'Save and move':edit?.task.id?'Work item':quick?'Capture an idea':'New work'}</DialogTitle>
        <DialogContent>
          {error && <p role="alert">{error}</p>}
          {!task && !error && <p role="status">Reading project data…</p>}
          {task && detail && <div className="form">
            <Field label="Title" required><Input disabled={!canSave || pending} maxLength={120} value={task.title} onChange={(_,d)=>patch({title:d.value})}
              onKeyDown={e=>{if(e.key==='Enter' && quick && !e.nativeEvent.isComposing) {e.preventDefault();save(task).catch((err:unknown)=>setError(message(err)));}}}/></Field>
            {quick && <p>Only a title is needed. Press Enter to add it now.</p>}
            <div className="two">
              <Field label="Status"><Select disabled={!canSave || pending} value={task.stage} onChange={(_,d)=>patch({stage:Number(d.value)})}>
                {detail.stages.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</Select></Field>
              <Field label="Priority"><Select disabled={!canSave || pending} value={task.priority} onChange={(_,d)=>patch({priority:d.value})}>
                {priorities.map(p=><option key={p}>{p}</option>)}</Select></Field>
              <Owner team={detail.team} value={task.owner} disabled={!canSave || pending} change={owner=>patch({owner})}/>
              <Field label="Due date" required={task.stage!==detail.stages[0].id}><Input disabled={!canSave || pending} type="date" value={task.due} onChange={(_,d)=>patch({due:d.value})}/></Field>
            </div>
            <Field label="Details"><Textarea disabled={!canSave || pending} value={task.details} maxLength={2000} onChange={(_,d)=>patch({details:d.value})}/></Field>
            <div className="two">
              <Field label="Label"><Input disabled={!canSave || pending} maxLength={40} value={task.label} onChange={(_,d)=>patch({label:d.value})}/></Field>
              <Field label="Milestone"><Select disabled={!canSave || pending} value={task.milestone || ''} onChange={(_,d)=>patch({milestone:Number(d.value)||undefined})}>
                <option value="">None</option>{detail.dates.map(m=><option key={m.id} value={m.id}>{m.title}</option>)}</Select></Field>
            </div>
            <Checkbox disabled={!canSave || pending} label="Blocked" checked={task.blocked} onChange={(_,d)=>patch({blocked:!!d.checked})}/>
            {task.blocked && <Field label="What’s in the way?"><Input disabled={!canSave || pending} value={task.reason} maxLength={255} onChange={(_,d)=>patch({reason:d.value})}/></Field>}
          </div>}
        </DialogContent>
        <DialogActions><Button disabled={pending} onClick={close}>Cancel</Button>
          {error && !task && <Button onClick={()=>{setError('');setRetry(n=>n+1);}}>Retry</Button>}
          {task && canSave && <Button disabled={busy} aria-busy={pending} appearance="primary"
            icon={pending?<Spinner size="tiny" aria-hidden/>:undefined} onClick={()=>{save(task).catch((e:unknown)=>setError(message(e)));}}>
            {pending?'Saving…':edit?.move?'Save and move':'Save work'}</Button>}
        </DialogActions>
      </DialogBody></DialogSurface>
    </Dialog>
  </div>;
}
