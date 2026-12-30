import * as React from 'react';
import { Avatar, Button, Combobox, Field, Option } from '@fluentui/react-components';
import { DismissRegular } from '@fluentui/react-icons';
import { type Host, type Member, type Person, message } from '../data/model';
import { SharePoint, escapeQuote, object } from '../data/sharePoint';

export function Face({host,name,id,size=32}:{host:Host;name:string;id?:string;size?:24|32|40}): React.ReactElement {
  const [url,setUrl] = React.useState<string>();
  React.useEffect(()=>{
    let active = true;
    let src: string | undefined;
    setUrl(undefined);
    if (id) host.photo(id).then(blob=>{
      if (active) { src=URL.createObjectURL(blob); setUrl(src); }
    }).catch(()=>{ if (active) setUrl(undefined); });
    return ()=>{active=false;if(src) URL.revokeObjectURL(src);};
  },[host,id]);
  return <Avatar title={name} size={size} name={name} image={url ? {src:url}:undefined}/>;
}
export function memberPhoto(host: Host, member: Member): string | undefined {
  return member.principal===host.userId ? 'me' : member.key.startsWith('aad:') ? member.key.slice(4) : undefined;
}
export function Roster({host,people,change}:{host:Host;people:Person[];change:(p:Person[])=>void}): React.ReactElement {
  const [query,setQuery]=React.useState('');
  const [site,setSite]=React.useState(false);
  const [open,setOpen]=React.useState(false);
  const [options,setOptions]=React.useState<Person[]>([]);
  const [status,setStatus]=React.useState('');
  const [retry,setRetry]=React.useState(0);
  const [limit,setLimit]=React.useState(10);
  React.useEffect(()=>{
    const controller=new AbortController();
    const q=escapeQuote(query.trim());
    setOptions([]);setStatus('');
    if (query.trim().length<2) return;
    const search=async (): Promise<Person[]>=>{
      const columns=site ? ['Title','Email'] : ['displayName','mail','userPrincipalName'];
      const filter=encodeURIComponent(columns.map(c=>`startswith(${c},'${q}')`).join(' or '));
      if (site) {
        const rows=await new SharePoint(host,controller.signal).collection(`web/siteusers?$select=Id,Title,LoginName,Email,PrincipalType&$filter=${filter}`);
        return rows.filter(r=>r.PrincipalType===1 && r.LoginName).map(r=>({
          key:`site:${r.Id}`,name:String(r.Title),login:String(r.LoginName),email:String(r.Email || '')
        }));
      }
      const data=object(await host.graph(`/users?$select=id,displayName,mail,userPrincipalName&$filter=${filter}&$top=${limit}`));
      if(!Array.isArray(data.value)) throw new Error('Invalid directory result.');
      return data.value.map(object).filter(p=>p.userPrincipalName && p.id).map(p=>({
        key:`aad:${p.id}`,name:String(p.displayName || p.userPrincipalName),email:String(p.mail || p.userPrincipalName),login:String(p.userPrincipalName)
      }));
    };
    const timer=setTimeout(()=>{
      setStatus('Searching…');
      search().then(rows=>{
        if(controller.signal.aborted) return;
        setOptions(rows);
        setStatus(rows.length ? `${rows.length} result${rows.length===1?'':'s'}` : 'No matches');
      }).catch((err:unknown)=>{if(!controller.signal.aborted) setStatus(`Search unavailable. ${message(err)}`);});
    },300);
    return ()=>{controller.abort();clearTimeout(timer);};
  },[query,site,host,retry,limit]);
  const available=options.filter(p=>!people.some(m=>p.key===m.key || m.login.toLowerCase().split('|').pop()===p.login.toLowerCase().split('|').pop()));
  return <>
    <Field label={site?'Find someone known to this site':'Find a person by name or email'}>
      <Combobox inlinePopup multiselect open={open} onOpenChange={(_,d)=>setOpen(d.open)}
        placeholder="Type at least two characters" value={query} selectedOptions={people.map(p=>p.key)}
        onInput={e=>{setOpen(true);setQuery(e.currentTarget.value);setLimit(10);}} onOptionSelect={(_,d)=>{
          const person=available.find(p=>p.key===d.optionValue);
          if(person) {change([...people,person]);setQuery('');setOpen(false);}
        }}>
        {available.map(p=><Option key={p.key} value={p.key} text={p.name}><Face name={p.name} host={host} id={p.key.startsWith('aad:')?p.key.slice(4):undefined}/>
          <span>{p.name}<small>{p.email}</small></span></Option>)}
      </Combobox>
    </Field>
    <div className="row"><small role="status">{status}</small>
      {status.startsWith('Search unavailable') && <Button onClick={()=>setRetry(n=>n+1)}>Retry</Button>}
      {!site && options.length===limit && limit<100 && <Button onClick={()=>setLimit(n=>n+10)}>More results</Button>}
      <Button appearance="subtle" onClick={()=>setSite(!site)}>{site?'Search Microsoft 365':'Search site users instead'}</Button>
    </div>
    <h3>Project team · {people.length}</h3>
    {people.map(p=><div className="row team" key={p.key}><Face host={host} name={p.name} id={p.key===host.user.key?'me':p.key.startsWith('aad:')?p.key.slice(4):undefined}/>
      <div>{p.name}<small>{p.email}</small></div>
      <Button className="end" aria-label={`Remove ${p.name}`} icon={<DismissRegular/>} appearance="subtle" onClick={()=>change(people.filter(m=>p.key!==m.key))}/>
    </div>)}
    <p className="hint">Adding people here does not grant site access. A site owner manages access in SharePoint.</p>
  </>;
}
export function Owner({team,value,disabled,change}:{team:Member[];value?:number;disabled:boolean;change:(id?:number)=>void}): React.ReactElement {
  const [query,setQuery]=React.useState<string>();
  return <Field label="Owner"><Combobox disabled={disabled} inlinePopup clearable value={query ?? team.find(m=>m.id===value)?.name ?? ''}
    placeholder="Unassigned" selectedOptions={value?[String(value)]:[]} onInput={e=>setQuery(e.currentTarget.value)}
    onBlur={()=>setQuery(undefined)} onOptionSelect={(_,d)=>{change(Number(d.optionValue)||undefined);setQuery(undefined);}}>
    {team.filter(m=>m.active && m.name.toLowerCase().includes((query||'').toLowerCase())).map(m=>
      <Option value={String(m.id)} key={m.id}>{m.name}</Option>)}
  </Combobox></Field>;
}
