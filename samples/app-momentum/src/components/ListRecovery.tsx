import * as React from 'react';
import { Button, Checkbox, Spinner } from '@fluentui/react-components';
import { ArrowSyncRegular, WarningRegular } from '@fluentui/react-icons';
import { message, type Host } from '../data/model';
import { fields, type List, title } from '../data/schema';
import { reprovisionList } from '../data/setup';
import type { SharePoint } from '../data/sharePoint';

interface Props {
  host: Host;
  missing: List[];
  check: () => void;
  service?: SharePoint;
}

export function ListRecovery({host,missing,check,service}:Props):React.ReactElement {
  const [owner,setOwner]=React.useState(false);
  const [review,setReview]=React.useState(false);
  const [confirmed,setConfirmed]=React.useState(false);
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState('');
  const root=host.url.replace(/\/$/,'');
  const recoverable=missing.every(name=>name==='News' || name==='Work');
  const target=missing.includes('Work')?'Work':'News';
  const columns=fields(target);
  React.useEffect(()=>{
    if(!service || !recoverable)return;
    let active=true;
    service.owner().then(allowed=>{if(active)setOwner(allowed);})
      .catch((e:unknown)=>{if(active)setError(message(e));});
    return ()=>{active=false;};
  },[service,recoverable]);
  const repair=():void=>{
    if(!recoverable || !confirmed || !owner || !service || busy)return;
    setBusy(true);setError('');
    reprovisionList(service,target).then(check).catch((e:unknown)=>{
      setBusy(false);setConfirmed(false);setError(message(e));
    });
  };
  return <section className="recovery form" aria-label="List recovery">
    <div className="row"><WarningRegular aria-hidden/><h2>Project setup needs attention</h2></div>
    <p role="alert">Missing or inaccessible on {host.site}: <b>{missing.map(title).join(', ')}</b>.</p>
    <p>Check site permissions first. If a list was deleted, restore it from the SharePoint Recycle Bin to recover its data, then select Check again.</p>
    {!recoverable && <p>Ask a site owner to restore the original lists. Creating empty lists would break project configuration or task links.</p>}
    {recoverable && <p>If the original is unavailable, a site owner can re-provision {title(target)} without resetting the rest of the project.</p>}
    <div className="row">
      <a href={`${root}/_layouts/15/RecycleBin.aspx`} target="_blank" rel="noreferrer">Open Recycle Bin</a>
      <a href={`${root}/_layouts/15/viewlsts.aspx`} target="_blank" rel="noreferrer">Site contents</a>
      <Button icon={<ArrowSyncRegular/>} onClick={check} disabled={busy}>Check again</Button>
      {recoverable && owner && !review && <Button appearance="primary" onClick={()=>setReview(true)}>Review re-provisioning</Button>}
    </div>
    {recoverable && owner && review && <>
      <p>Create or finish <b>{title(target)}</b> on {host.url} with {columns.length} fields, {columns.filter(f=>f.indexed).length} indexes and inherited permissions. The list will start empty. This cannot recover deleted items.</p>
      <Checkbox checked={confirmed} disabled={busy} onChange={(_,d)=>setConfirmed(d.checked===true)}
        label={`I understand that ${title(target)} will start empty.`}/>
      <div className="row">
        <Button disabled={busy} onClick={()=>{setReview(false);setConfirmed(false);setError('');}}>Cancel</Button>
        <Button appearance="primary" disabled={!confirmed || busy} onClick={repair}>Re-provision list</Button>
        {busy && <Spinner label="Verifying the list and its fields…"/>}
      </div>
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
