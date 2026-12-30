import * as React from 'react';
import { Button, Checkbox, Field, Input, Select, Switch, Textarea } from '@fluentui/react-components';
import { AddRegular, ArrowDownRegular, ArrowUpRegular, CheckmarkRegular, DismissRegular } from '@fluentui/react-icons';
import { type Brand, type Host, type Plan, brands, key, newDate, states, validatePlan } from '../data/model';
import { inventory, title } from '../data/schema';
import { sampleCounts } from '../data/samples';
import { Roster } from './People';
import relay from '../assets/relay.jpg';
import forge from '../assets/forge.jpg';
import form from '../assets/form.jpg';
import pulse from '../assets/pulse.jpg';

export const artwork: Record<Brand,string> = {Relay:relay,Forge:forge,Form:form,Pulse:pulse};
export function Poster({brand,name}:{brand:Brand;name:string}): React.ReactElement {
  return <div className="poster"><img src={artwork[brand]} alt=""/><span className="ey">{name}</span>
    <strong>{brand==='Relay'?'MAKE\nYOUR\nMOVE.':brand==='Form'?'GIVE\nIDEAS\nSHAPE.':brand==='Forge'?'BUILD\nWHAT’S\nNEXT.':'FIND\nYOUR\nRHYTHM.'}</strong></div>;
}
const steps=['Project & brief','Look & feel','Project team','Work stages','Milestones','Announcements & review'];
const headlines=['What are we making?','Choose a look for your team.','Who’s on the project?','How does work move?','Mark the key dates.','Ready to set up?'];
interface SetupProps {
  host:Host; plan:Plan; resume:boolean; change:(plan:Plan)=>void; start:()=>void; cancel:()=>void;
}
export function Setup({host,plan:p,resume,change,start,cancel}:SetupProps):React.ReactElement {
  const [step,setStep]=React.useState(resume?5:0);
  const [error,setError]=React.useState('');
  const heading=React.useRef<HTMLHeadingElement>(null);
  const summary=inventory(p);
  const update=(changes:Partial<Plan>):void=>{change({...p,...changes});setError('');};
  const go=(n:number):void=>{setError('');setStep(n);};
  React.useEffect(()=>{heading.current?.focus();},[step]);
  const reorder=(i:number,j:number):void=>{
    const stages=p.stages.slice();
    [stages[i],stages[j]]=[stages[j],stages[i]];
    update({stages});
  };
  const advance=():void=>{
    const issue=validatePlan(p,step===5?undefined:step);
    if(issue) setError(issue);
    else if(step===5) start();
    else go(step+1);
  };
  return <div className="wizard">
    <aside><div className="ey accent">Project setup · {step+1} of 6</div><h2>{p.name || host.site}</h2>
      <ol>{steps.map((label,i)=><li key={label} aria-current={step===i?'step':undefined}>
        <button type="button" onClick={()=>go(i)} disabled={i>=step || resume}><span>{i<step?<CheckmarkRegular/>:i+1}</span>{label}</button></li>)}</ol>
      <p>{resume?'Resume the approved plan. Completed records will be kept.':'Nothing changes on this site until you start provisioning.'}</p>
    </aside>
    <section className="sheet form">
      <h1 ref={heading} tabIndex={-1}>{resume?'Resume setup':headlines[step]}</h1>
      {step===0 && <>
        <p>Give the team a clear reason to work together.</p>
        <Field label="Project name" required><Input value={p.name} maxLength={100} onChange={(_,d)=>update({name:d.value})}/></Field>
        <div className="two">{(['start','end'] as const).map(k=><Field key={k} label={k==='start'?'Start date':'End date'} required>
          <Input type="date" value={p[k]} onChange={(_,d)=>update({[k]:d.value})}/></Field>)}</div>
        <Field label="Mission statement" required><Textarea rows={3} maxLength={300} value={p.mission} onChange={(_,d)=>update({mission:d.value})}/></Field>
        <Field label="What does success look like?"><Textarea rows={3} maxLength={2000} value={p.context} onChange={(_,d)=>update({context:d.value})}/></Field>
        <p className="hint">This application uses live SharePoint list data. You’ll review everything before it’s saved to {host.site}.</p>
      </>}
      {step===1 && <><p>The team shares the artwork and colors. Each person can choose light or dark mode.</p>
        <div className="two">{brands.map(b=><button type="button" className="sample" data-brand={b} aria-pressed={p.brand===b} onClick={()=>update({brand:b})} key={b}>
          <img alt="" src={artwork[b]}/><span>{b} {p.brand===b && <CheckmarkRegular/>}</span></button>)}</div></>}
      {step===2 && <><p>Only project teammates can be assigned work.</p><Roster host={host} people={p.people} change={people=>update({people})}/></>}
      {step===3 && <>
        <p>Choose at least two stages. You can capture a title alone in the first stage. The last counts as complete.</p>
        <div className="row spread"><b>Number of stages · {p.stages.length}</b>
          <Button icon={<AddRegular/>} onClick={()=>update({stages:[...p.stages.slice(0,-1),{key:key(),title:''},...p.stages.slice(-1)]})}>Add stage</Button></div>
        {p.stages.map((s,i)=><div className="row stageEdit" key={s.key}>
          <span className="accent">{i+1}</span><Input aria-label={`Stage ${i+1}`} value={s.title} maxLength={40} onChange={(_,d)=>
            update({stages:p.stages.map((v,j)=>i===j?{...v,title:d.value}:v)})}/>
          <Button icon={<ArrowUpRegular/>} aria-label={`Move ${s.title} up`} disabled={!i} onClick={()=>reorder(i,i-1)}/>
          <Button icon={<ArrowDownRegular/>} aria-label={`Move ${s.title} down`} disabled={i===p.stages.length-1} onClick={()=>reorder(i,i+1)}/>
          <Button icon={<DismissRegular/>} aria-label={`Remove ${s.title}`} disabled={p.stages.length===2} onClick={()=>{
            if(!s.title || host.element.ownerDocument.defaultView?.confirm(`Remove ${s.title} from the draft?`)) update({stages:p.stages.filter(v=>v!==s)});
          }}/></div>)}
        <div className="ey">Board preview</div><div className="preview">{p.stages.map(s=><b key={s.key}>{s.title}</b>)}</div>
      </>}
      {step===4 && <>
        <p>Choose at least two milestones between {p.start} and {p.end}. These dates are independent of work stages.</p>
        {p.dates.map((d,i)=>{
          const edit=(patch:Partial<typeof d>):void=>update({dates:p.dates.map(v=>v===d?{...v,...patch}:v)});
          return <div className="milestone" key={d.key}><div className="two">
            <Field label={`Milestone ${i+1}`} required><Input value={d.title} maxLength={120} onChange={(_,v)=>edit({title:v.value})}/></Field>
            <Field label="Target date" required><Input type="date" value={d.day} min={p.start} max={p.end} onChange={(_,v)=>edit({day:v.value})}/></Field>
            <Field label="Detail"><Input value={d.detail} maxLength={1000} onChange={(_,v)=>edit({detail:v.value})}/></Field>
            <Field label="Status"><Select value={d.state} onChange={(_,v)=>edit({state:v.value})}>{states.map(s=><option key={s}>{s}</option>)}</Select></Field>
          </div>{p.dates.length>2 && <Button appearance="subtle" onClick={()=>update({dates:p.dates.filter(v=>v!==d)})}>Remove milestone</Button>}</div>;
        })}
        <Button icon={<AddRegular/>} onClick={()=>update({dates:[...p.dates,newDate()]})}>Add milestone</Button>
      </>}
      {step===5 && <>
        <p>This application uses live SharePoint list data.</p>
        <div className="setupOptions">
          <Switch disabled={resume} checked={p.news} onChange={(_,v)=>update({
            news:v.checked,samples:p.samples?{...p.samples,announcements:v.checked}:undefined
          })} label="Enable announcements"/>
          <p>Add an Announcements tab and a shared list for project updates.</p>
          <Switch disabled={resume} checked={!!p.samples} onChange={(_,v)=>update({
            samples:v.checked?{batch:key(),announcements:p.news}:undefined
          })} label="Generate sample content"/>
          <p>FlowPilot · A fictional process automation launch. Add {sampleCounts.tasks} tasks across your stages and assign them to your team.</p>
          {p.samples && (p.news ?
            <Checkbox label={`Include ${sampleCounts.announcements} sample announcements`} disabled={resume} checked={p.samples.announcements}
              onChange={(_,v)=>update({samples:p.samples && {...p.samples,announcements:!!v.checked}})}/> :
            <small>Enable announcements above to include five sample updates.</small>)}
        </div>
        <dl>{[
          ['Destination',`${host.site} · ${host.url}`],['Project',`${p.name} · ${p.start} – ${p.end}`],['Mission',p.mission],
          ['Appearance & team',`${p.brand} · ${p.people.map(m=>m.name).join(', ')}`],['Workflow',p.stages.map(s=>s.title).join(' → ')],
          ['Milestones',p.dates.map(d=>`${d.title} · ${d.day}`).join('; ')],
          [`${summary.names.length} lists`,summary.names.map(title).join(', ')],
          ['Initial records',`${summary.rows} project records + 1 setup record`],
          ['Sample content',p.samples?`${sampleCounts.tasks} tasks · ${p.samples.announcements?sampleCounts.announcements:0} announcements`:'None'],
          ['Configuration',`${summary.count} custom fields · ${summary.indexes} indexes · 3 lookups`]
        ].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="hint">Site owners only. Lists and setup answers inherit site access. Selected accounts are resolved on this site. {p.samples?'Sample items are real, shared SharePoint records.':'No sample work or announcements.'} Setup can resume if interrupted.</p>
      </>}
      {error && <p role="alert">{error}</p>}
      <div className="row spread actions"><Button onClick={()=>step && !resume?go(step-1):cancel()}>{step && !resume?'Back':'Cancel'}</Button>
        <Button appearance="primary" onClick={advance}>{step===5?resume?'Resume provisioning':'Start provisioning':'Continue'}</Button></div>
    </section>
  </div>;
}
