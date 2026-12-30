import * as React from 'react';
import { Button, Dialog, DialogBody, DialogContent, DialogSurface, DialogTitle, Spinner, useRestoreFocusSource, useRestoreFocusTarget } from '@fluentui/react-components';
import { ArrowRightRegular, ArrowSyncRegular, DismissRegular, InfoRegular } from '@fluentui/react-icons';
import { scaleLinear } from 'd3-scale';
import { readProgress } from '../data/board';
import { dayLabel, message, type Board, type WorkSnapshot } from '../data/model';
import { progressData, type Chart, type Group } from '../data/progress';
import type { SharePoint } from '../data/sharePoint';
import { Face, memberPhoto } from './People';
import styles from './ProgressDashboard.module.scss';

const titles = {
  completion:'Work complete', stages:'Work by stage', dates:'Open work by due date',
  owners:'Open work by owner', blocked:'Blocked work', definitions:'Data & definitions', all:'All tasks'
};
type Selection = { chart: keyof typeof titles; id?: string };
type Inspect = (selection: Selection) => void;
type DashboardProps = { board: Board; sp: SharePoint; inspecting: (open:boolean)=>void };
const numberWords = ['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'];
const countLabel = (n:number):string => `${n} ${n===1?'task':'tasks'}`;
const clock = (data:WorkSnapshot,zone:string):string =>
  data.readAt.toLocaleTimeString('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit'});
const colors = ['neutral','action','owner','secondary','tertiary'];

function Panel({chart,inspect,children}:{chart:Chart;inspect:Inspect;children:React.ReactNode}):React.ReactElement {
  return <section className={styles.panel} aria-label={titles[chart]}>
    <div className={styles.heading}>
      <h2>{titles[chart]}</h2>
      <button aria-label={`View data: ${titles[chart]}`} onClick={()=>inspect({chart})}>View data <ArrowRightRegular/></button>
    </div>
    {children}
  </section>;
}

function Bars({groups,chart,sp,inspect}:{groups:Group[];chart:'stages'|'owners';sp:SharePoint;inspect:Inspect}):React.ReactElement {
  const width=scaleLinear().domain([0,Math.max(1,...groups.map(g=>g.tasks.length))]).range([0,100]);
  return <div className={styles.bars}>
    {groups.map(({id,label,tasks,member},i)=>{
      const tone=chart==='owners' ? member?'owner':'neutral' : i===groups.length-1?'complete':colors[i%colors.length];
      return <button key={id} data-tone={tone} onClick={()=>inspect({chart,id})} aria-label={`${label}: ${countLabel(tasks.length)}`}>
        <span>{member && <Face name={member.name} id={memberPhoto(sp.host,member)} host={sp.host} size={24}/>}{label}</span>
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label={`${label}: ${tasks.length}`}>
          <rect width={width(tasks.length)} height="10" fill="var(--bar)"/>
        </svg>
        <b>{tasks.length}</b>
      </button>;
    })}
  </div>;
}

function Dates({groups,total,inspect}:{groups:Group[];total:number;inspect:Inspect}):React.ReactElement {
  const width=scaleLinear().domain([0,total || 1]).range([0,100]);
  return <>
    <div className={styles.stack} aria-label="Open tasks by deadline">
      {total===0 ? <span>No open work</span> : groups.filter(g=>g.tasks.length).map(g=>
        <button key={g.id} data-tone={g.id} style={{width:`${width(g.tasks.length)}%`}}
          aria-label={`${g.label}: ${countLabel(g.tasks.length)}`} onClick={()=>inspect({chart:'dates',id:g.id})}>
          {g.tasks.length/total>=.1 ? g.tasks.length : ''}
        </button>)}
    </div>
    <div className={styles.legend}>
      {groups.map(g=><button data-tone={g.id} key={g.id} onClick={()=>inspect({chart:'dates',id:g.id})}>
        <i/>{g.label} <b>{g.tasks.length}</b>
      </button>)}
    </div>
  </>;
}

function Evidence({source,selection,sp}:{source:WorkSnapshot;selection:Selection;sp:SharePoint}):React.ReactElement {
  const stats=progressData(source);
  const {chart,id}=selection;
  const definitions={
    completion:`Tasks in “${source.stages[source.stages.length-1].title}” divided by all tasks, rounded to the nearest percent. Reopening work reduces this count.`,
    stages:'Every task appears once under its current stage, in project order. The longest bar is the largest count.',
    dates:`Overdue is before ${dayLabel(source.today,true)}. Next 7 days includes today through ${dayLabel(stats.through,true)}. Later and undated tasks are separate.`,
    owners:'Open tasks per person, including people with zero tasks. Unassigned work is separate. Counts do not measure effort or capacity.',
    blocked:'Open tasks explicitly marked blocked. No blocker is inferred from a stage name.'
  };
  const byOwner=new Map(source.team.map(m=>[m.id,m.name]));
  const byStage=new Map(source.stages.map(s=>[s.id,s.title]));
  const groups=chart==='definitions'||chart==='blocked'||chart==='all'?[]:stats[chart];
  const selected=groups.find(g=>g.id===id);
  const tasks=selected ? selected.tasks : chart==='blocked'?stats.blocked:
    chart==='owners'||chart==='dates'?stats.open:source.tasks;
  return <>
    <p>SharePoint · {dayLabel(source.today,true)} · {clock(source,sp.zone)} site time</p>
    {chart==='definitions' ? <dl>{(Object.keys(definitions) as (keyof typeof definitions)[]).map(k=>
      <React.Fragment key={k}><dt>{titles[k]}</dt><dd>{definitions[k]}</dd></React.Fragment>)}</dl> :
      id && !selected ? <p role="status">This group is no longer available. Refresh the dashboard.</p> :
      <>
        {chart!=='all' && <p>{definitions[chart]}</p>}
        {!id && !!groups.length && <table><caption>Breakdown</caption>
          <thead><tr><th scope="col">Group</th><th scope="col">Tasks</th></tr></thead>
          <tbody>{groups.map(g=><tr key={g.id}><th scope="row">{g.label}</th><td>{g.tasks.length}</td></tr>)}</tbody></table>}
        <h3>{selected && `${selected.label} · `}{countLabel(tasks.length)}</h3>
        {tasks.length ? <div className={styles.tableWrap}>
          <table aria-label="Matching tasks">
            <thead><tr>{['Task','Stage','Owner','Due date'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{tasks.map(t=><tr key={t.key}>
              <th scope="row">{t.title}{t.blocked && <small>Blocked{t.reason?`: ${t.reason}`:''}</small>}</th>
              <td>{byStage.get(t.stage)}</td><td>{t.owner?byOwner.get(t.owner):'Unassigned'}</td>
              <td>{dayLabel(t.due,true)}</td>
            </tr>)}</tbody>
          </table>
        </div> : <p>No tasks match this selection.</p>}
      </>}
    <p>Source lists: {(['Work','Stages','Team'] as const).map(name=>{
      const url=sp.listUrl(name);
      return url?<a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>:<span key={name}>{name} </span>;
    })}</p>
  </>;
}

function Inspector({selection,sp,close}:{selection?:Selection;sp:SharePoint;close:()=>void}):React.ReactElement {
  const [fresh,setFresh]=React.useState<{data:WorkSnapshot;reader:SharePoint}>();
  const [error,setError]=React.useState('');
  const [cycle,setCycle]=React.useState(0);
  const restore=useRestoreFocusSource();
  React.useEffect(()=>{
    if(!selection) {
      setFresh(undefined);
      setError('');
      return;
    }
    const doc=sp.host.element.ownerDocument;
    const controller=new AbortController();
    setFresh(undefined);setError('');
    readProgress(sp).then(data=>{
      if(!controller.signal.aborted)setFresh({data,reader:sp});
    }).catch((e:unknown)=>{if(!controller.signal.aborted)setError(message(e));});
    const focus=():void=>{if(doc.visibilityState==='visible' && doc.hasFocus())setCycle(c=>c+1);};
    doc.defaultView?.addEventListener('focus',focus);
    doc.addEventListener('visibilitychange',focus);
    return ()=>{
      controller.abort();
      doc.defaultView?.removeEventListener('focus',focus);
      doc.removeEventListener('visibilitychange',focus);
    };
  },[selection,sp,cycle]);
  return <Dialog open={!!selection} onOpenChange={(_,d)=>{if(!d.open)close();}}>
    <DialogSurface {...restore} className={styles.inspector}><DialogBody>
      <DialogTitle action={<Button appearance="subtle" aria-label="Close data" onClick={close} icon={<DismissRegular/>}/>}>
        {selection && titles[selection.chart]}
      </DialogTitle>
      <DialogContent>
        {error ? <p role="alert">{error}</p> : selection && fresh ?
          <Evidence source={fresh.data} sp={fresh.reader} selection={selection}/> : <Spinner label="Reading project data…"/>}
        <Button icon={<ArrowSyncRegular/>} onClick={()=>setCycle(c=>c+1)}>{error?'Retry':'Refresh data'}</Button>
      </DialogContent>
    </DialogBody></DialogSurface>
  </Dialog>;
}

export function ProgressDashboard({board,sp,inspecting}:DashboardProps):React.ReactElement {
  const [selection,setSelection]=React.useState<Selection>();
  const restore=useRestoreFocusTarget();
  const inspect:Inspect=value=>{setSelection(value);inspecting(true);};
  const stats=React.useMemo(()=>progressData(board),[board]);
  const done=stats.complete.length, total=board.tasks.length, remaining=stats.open.length;
  const overdue=stats.dates[0].tasks.length, due=stats.dates[1].tasks.length;
  const unassigned=stats.owners.find(g=>g.id==='unassigned')?.tasks.length || 0;
  const largest=Math.max(...stats.stages.map(g=>g.tasks.length));
  const leading=stats.stages.filter(g=>g.tasks.length===largest);
  const percent=stats.rate===undefined?'-':`${Math.round(stats.rate*100)}%`;
  const arc=scaleLinear().domain([0,1]).range([0,100])(stats.rate ?? 0);
  const subtitle=!total?'Add a task to get started.':!remaining?'All work is complete.':
    `${stats.blocked.length} blocked · ${unassigned} unassigned`;
  return <div className={styles.dashboard} {...restore}>
    <div className={styles.intro}>
      <div><div className="ey">Project progress &nbsp; / &nbsp; {dayLabel(board.today,true)}</div>
        <h1>{!total?'No tasks yet.':!remaining?'All done.':<>
          {numberWords[done] ?? done} down. <em>{numberWords[remaining] ?? remaining} to go.</em>
        </>}</h1></div>
      <Button icon={<InfoRegular/>} onClick={()=>inspect({chart:'definitions'})}>Data &amp; definitions</Button>
    </div>
    <div className={styles.grid}>
      <Panel chart="completion" inspect={inspect}>
        <div className={styles.completion}>
          <button aria-label={`Completed tasks: ${done} of ${total}`} onClick={()=>inspect({chart:'completion',id:'complete'})}>
            <svg viewBox="0 0 220 220" role="img" aria-label={total?`${percent} complete`:'No completion rate yet'}>
              <circle cx="110" cy="110" r="96" stroke="var(--line)" strokeWidth="23" fill="none"/>
              <circle cx="110" cy="110" r="96" transform="rotate(-90 110 110)" stroke="var(--finish)" strokeWidth="23" fill="none"
                pathLength="100" strokeDasharray={`${arc} 100`}/>
            </svg>
            <strong>{percent}</strong>
          </button>
          <div><h3>{done} of {countLabel(total)}</h3><p>{subtitle}</p>
            {remaining>0 && <button className={styles.link} onClick={()=>inspect(stats.blocked.length?{chart:'blocked'}:{chart:'completion',id:'open'})}>
              {stats.blocked.length?'See blocked work':'See open work'} <ArrowRightRegular/></button>}
          </div>
        </div>
      </Panel>
      <Panel chart="stages" inspect={inspect}>
        <Bars chart="stages" groups={stats.stages} inspect={inspect} sp={sp}/>
        <p>{!total?'The Board is ready for your first task.':leading.length===1?`${leading[0].label} has the most work: ${countLabel(largest)}.`:
          `${leading.length} stages have ${countLabel(largest)} each, the highest count.`}</p>
      </Panel>
      <Panel chart="dates" inspect={inspect}>
        <Dates groups={stats.dates} total={remaining} inspect={inspect}/>
        <p>{remaining?`${due} of ${remaining} open ${remaining===1?'task':'tasks'} due ${dayLabel(board.today)} – ${dayLabel(stats.through)}. ${overdue?`${overdue} overdue.`:'None overdue.'}`:
          'No upcoming deadlines for open tasks.'}</p>
      </Panel>
      <Panel chart="owners" inspect={inspect}>
        <Bars chart="owners" groups={stats.owners} inspect={inspect} sp={sp}/>
        <p>{unassigned?`${countLabel(unassigned)} still ${unassigned===1?'needs':'need'} an owner.`:
          remaining?'Every open task has an owner.':'No open assignments.'}</p>
      </Panel>
    </div>
    <div className={styles.foot}><small>SharePoint &nbsp; / &nbsp; Last read {clock(board,sp.zone)} · Site time</small>
      <button onClick={()=>inspect({chart:'all'})}>View all {countLabel(total)} <ArrowRightRegular/></button>
    </div>
    <Inspector sp={sp} selection={selection} close={()=>{setSelection(undefined);inspecting(false);}}/>
  </div>;
}
