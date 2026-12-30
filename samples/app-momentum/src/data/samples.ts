import { readBoard, workFields } from './board';
import { type Board, key, type Work, validateWork } from './model';
import type { Json, SharePoint } from './sharePoint';

const ideas = [
  ['Sketch the next workflow template','Research','Low','Interview two pilot teams about a repetitive handoff. Capture what starts the process and who needs the result.'],
  ['Plan the FlowPilot launch demo','Launch','Normal','Prepare a three-minute walkthrough from a purchase request to an approved order. Include a manual exception.'],
  ['Build the approval routing rules','Automation','High','Send routine requests to the team lead and route high-value purchases to finance. Test both paths.'],
  ['Connect the shared request inbox','Integration','High','Turn incoming requests into draft cases and prevent duplicate processing when a message is resent.','Waiting for a test mailbox and sample requests.'],
  ['Measure time saved per request','Analytics','Normal','Compare the same ten requests with and without automation. Separate waiting time from time spent entering data.'],
  ['Write the exception handling guide','Training','Normal','Show how to pause a workflow, correct an incomplete request and resume without creating another approval.'],
  ['Review the mobile approval card','Design','High','Check the amount, supplier and decision buttons on a phone. Verify keyboard order and accessible labels.'],
  ['Verify the pilot release checklist','Quality','Normal','Review the test results, rollback steps and support contacts with the launch team.','Two exception scenarios still need sign-off.'],
  ['Map the manual purchase process','Discovery','Normal','Document each handoff from the original email to the final order. Highlight duplicate entry and common delays.'],
  ['Choose the first pilot workflow','Planning','Low','Agree on a small, measurable process for the pilot. Start with internal purchase requests and a single approval chain.']
] as const;

const updates = [
  ['Meet FlowPilot, our process automation pilot',
    'Our first workflow turns a purchase request into an approval without copying the same details into three places. The pilot starts with one team and one request type.\n\nBring an example of a handoff where work often gets stuck. We’ll compare those examples when choosing the next template.'],
  ['The first workflow map is ready',
    'We traced a request from the shared inbox to the final order. The biggest delay came when someone had to ask for a missing cost center.\n\nThe new intake form checks for that detail before it sends the request to an approver.'],
  ['Two approval routes to try',
    'Try a routine supply order and then a higher-value equipment request. The first goes to the team lead; the second should include finance.\n\nCheck that the requester can see who has the next step in both cases.'],
  ['Help us test the tricky cases',
    'What happens if someone forwards the same request twice, or an approver is away? This rehearsal focuses on those exceptions.\n\nUse fictional suppliers and amounts. Record the expected outcome and what happened so the team can reproduce any surprises.'],
  ['FlowPilot launch rehearsal: show the difference',
    'The launch demo will follow one purchase request through the old process and then through FlowPilot. We’ll show the time spent entering data separately from the time waiting for approval.\n\nThe final walkthrough will also show how to stop a workflow and hand a decision back to a person.']
] as const;

export const sampleCounts={tasks:ideas.length,announcements:updates.length};
export interface SampleBatch {
  tasks: Work[];
  announcements: {key:string; title:string; body:string}[];
}
export interface SampleProgress { completed:number; total:number; stage:string }

// Seed the rotation from the approved batch ID so an interrupted setup keeps its assignments.
export function launchSamples(board:Board,announcements:boolean,batch=key()):SampleBatch {
  const members=board.team.filter(m=>m.active).sort((a,b)=>a.id-b.id);
  if(!members.length)throw new Error('Add an active teammate before generating sample tasks.');
  if(board.stages.length<2)throw new Error('At least two work stages are required.');
  if(announcements && (!board.newsEnabled || !board.hasAnnouncementList))
    throw new Error('Enable announcements and save the project settings first.');
  let seed=parseInt(batch.slice(0,8),16);
  for(let i=members.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const j=Math.floor(seed/4294967296*(i+1));
    [members[i],members[j]]=[members[j],members[i]];
  }
  const last=board.stages.length-1;
  const span=Date.parse(board.end)-Date.parse(board.start);
  const prefix=`flowpilot:${batch}:`;
  const tasks=ideas.map(([title,label,priority,description,reason],i):Work=>{
    // Reserve two completed cards on typical boards; stretch ten slots across larger workflows.
    const position=last>=9 ? Math.round(i*last/9) :
      i>=8 ? last : last===1 || i<2 ? 0 : 1+Math.floor((i-2)*(last-1)/6);
    const milestone=board.dates[Math.round((9-i)*(board.dates.length-1)/9)];
    const target=milestone?.day || new Date(Date.parse(board.start)+span*(9-i)/9).toISOString().slice(0,10);
    const offset=i===2 ? -1 : i===4 ? 3 : undefined;
    const near=offset===undefined?'':new Date(Date.parse(board.today)+offset*86400000).toISOString().slice(0,10);
    const due=near>=board.start && near<=board.end ? near : target;
    const blocked=!!reason && position!==last;
    return {
      id:0,etag:'',key:`${prefix}task:${i}`,title,label,priority,
      details:`${description}\n\nFlowPilot · Fictional sample task`,
      stage:board.stages[position].id,owner:i?members[(i-1)%members.length].id:undefined,
      due:i?due:'',milestone:milestone?.id,blocked,reason:blocked?reason || '':''
    };
  });
  return {tasks,announcements:announcements?updates.map(([title,body],i)=>({
    key:`${prefix}post:${i}`,title,body:`${body}\n\nFlowPilot · Fictional sample announcement`
  })):[]};
}

export async function writeSamples(sp:SharePoint,batch:SampleBatch,report:(state:SampleProgress)=>void,
  guard:()=>Promise<void>=async()=>sp.signal.throwIfAborted()):Promise<void> {
  const total=batch.tasks.length+batch.announcements.length;
  let completed=0;
  const status=(stage:string):void=>report({completed,total,stage});
  status('Checking permissions and project details');
  if(!await sp.owner())throw new Error('Only a verified site owner can create sample content.');
  const fresh=await readBoard(sp,undefined,true);
  if(!fresh.canAdd)throw new Error('You need permission to add work.');
  if(batch.announcements.length && (!fresh.newsEnabled || !fresh.hasAnnouncementList ||
    !(Number((await sp.api(`${sp.path('News')}/effectivebasepermissions`)).Low)&2)))
    throw new Error('Check announcement settings and permissions before continuing.');
  for(const task of batch.tasks) {
    const issue=validateWork(task,fresh);
    if(issue || (task.due && (task.due<fresh.start || task.due>fresh.end)))
      throw new Error(`${task.title}: ${issue || 'The project dates changed. Review your sample plan.'}`);
  }
  const insert=async (name:'Work'|'News',entries:{key:string;values:()=>Json}[]):Promise<void>=>{
    if(!entries.length)return;
    const filter=entries.map(e=>`Key eq '${e.key}'`).join(' or ');
    const existing=new Set((await sp.rows(name,filter)).map(row=>row.Key));
    for(const [index,entry] of entries.entries()){
      await guard();
      const label=name==='Work'?'task':'announcement';
      status(`Creating ${label} ${index+1} of ${entries.length}`);
      if(!existing.has(entry.key))await sp.save(name,entry.values());
      completed++;
      status(`Verified ${label} ${index+1} of ${entries.length}`);
    }
    const verified=new Set((await sp.rows(name,filter)).map(row=>row.Key));
    if(entries.some(entry=>!verified.has(entry.key)))throw new Error('Some sample items could not be verified. Retry to finish this batch.');
  };
  await insert('Work',batch.tasks.map(task=>({key:task.key,values:()=>workFields(task)})));
  await insert('News',batch.announcements.map(post=>({key:post.key,values:()=>({
    Key:post.key,Title:post.title,Body:post.body,PublishedAt:new Date(sp.now()).toISOString()
  })})));
}
