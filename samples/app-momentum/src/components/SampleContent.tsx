import * as React from 'react';
import { Button, Checkbox, DrawerBody, DrawerFooter, ProgressBar } from '@fluentui/react-components';
import { ArrowShuffleRegular, CheckmarkCircleRegular } from '@fluentui/react-icons';
import { type Board, dayLabel, message } from '../data/model';
import { launchSamples, type SampleProgress, writeSamples } from '../data/samples';
import type { SharePoint } from '../data/sharePoint';
import steps from '../assets/steps.gif';
import still from '../assets/still.gif';

interface Props {
  board:Board; sp:SharePoint; busy:boolean; setBusy:(value:boolean)=>void;
  cancel:()=>void; close:()=>void; refresh:()=>void;
}

export function SampleContent({board,sp,busy,setBusy,cancel,close,refresh}:Props):React.ReactElement {
  const [batch,setBatch]=React.useState(()=>launchSamples(board,board.newsEnabled));
  const [includePosts,setIncludePosts]=React.useState(board.newsEnabled);
  const [progress,setProgress]=React.useState<SampleProgress>();
  const [error,setError]=React.useState('');
  const [complete,setComplete]=React.useState(false);
  const started=React.useRef(false);
  const count=`${batch.tasks.length} tasks${includePosts?` and ${batch.announcements.length} announcements`:''}`;
  const submit=():void=>{
    if(started.current)return;
    started.current=true;
    setBusy(true);setError('');
    writeSamples(sp,{...batch,announcements:includePosts?batch.announcements:[]},setProgress).then(()=>{
      setComplete(true);setBusy(false);refresh();
    }).catch((err:unknown)=>{
      started.current=false;
      setError(message(err));setBusy(false);
    });
  };
  return <>
    <DrawerBody>
      <div className="form">
        <div className="sampleIntro">
          <small>FICTIONAL PRODUCT LAUNCH</small>
          <h3>FlowPilot</h3>
          <p>Automate purchase requests, from the shared inbox to the final approval.</p>
        </div>
        {complete?<div role="status">
          <CheckmarkCircleRegular aria-hidden/> Added {count} to {board.name}. Your existing work was preserved.
        </div>:busy && progress?<div role="status" className="form">
          <picture><source media="(prefers-reduced-motion: reduce)" srcSet={still}/><img src={steps} alt=""/></picture>
          <b>{progress.stage}</b>
          <ProgressBar aria-label="Sample content progress" value={progress.completed} max={progress.total}/>
          <span>{progress.completed} of {progress.total} verified in SharePoint</span>
        </div>:<>
          {error && <div role="alert">{error} {progress?.completed || 0} items verified. Retry will check this batch and skip saved items.</div>}
          <p>Add <b>{count}</b> to <b>{board.name}</b> on {sp.host.site}? These are shared SharePoint items assigned to real teammates. Existing items will not be changed.</p>
          {board.newsEnabled?<Checkbox disabled={!!progress} checked={includePosts} onChange={(_,d)=>setIncludePosts(d.checked===true)}
            label="Include 5 sample announcements"/>:<small>Announcements are off. Enable them in settings first to include the five updates.</small>}
          {board.team.filter(m=>m.active).length>1 && <Button disabled={!!progress} icon={<ArrowShuffleRegular/>} onClick={()=>{
            const next=launchSamples(board,board.newsEnabled);
            if(next.tasks.every((task,i)=>task.owner===batch.tasks[i].owner)){
              const first=next.tasks[1].owner;
              next.tasks[1].owner=next.tasks[2].owner;
              next.tasks[2].owner=first;
            }
            setBatch(next);
          }}>Shuffle assignments</Button>}
          <ol className="samplePreview">{batch.tasks.map(task=><li key={task.key}>
            <b>{task.title}</b>
            <small>{board.stages.find(s=>s.id===task.stage)?.title} · {board.team.find(m=>m.id===task.owner)?.name || 'Unassigned'} · {dayLabel(task.due)}</small>
          </li>)}</ol>
          {includePosts && <><b>Announcements</b>
            <ol className="samplePreview">{batch.announcements.map(post=><li key={post.key}>{post.title}</li>)}</ol></>}
        </>}
      </div>
    </DrawerBody>
    <DrawerFooter>
      {complete?<Button appearance="primary" onClick={close}>Done</Button>:<>
        <Button disabled={busy} onClick={cancel}>Cancel</Button>
        <Button disabled={busy} appearance="primary" onClick={submit}>{busy?'Creating…':error?'Retry batch':'Add sample content'}</Button>
      </>}
    </DrawerFooter>
  </>;
}
