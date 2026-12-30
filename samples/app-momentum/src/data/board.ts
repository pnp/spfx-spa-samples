import { dateInZone } from './dates';
import { brands, type Board, type Work, type WorkSnapshot, validateWork, validDay, states } from './model';
import { type SharePoint, type Row, type Json } from './sharePoint';
import { type List } from './schema';

const text = (v: unknown): string => String(v ?? '');
function toTask(row: Row): Work {
  return {
    key:row.Key, id:row.Id, etag:row.etag, title:row.Title, details:text(row.Details), label:text(row.Label),
    stage:Number(row.StageId), owner:row.OwnerId ? Number(row.OwnerId) : undefined, due:text(row.DueDay),
    milestone:row.MilestoneId ? Number(row.MilestoneId) : undefined, priority:text(row.Priority),
    blocked:row.Blocked === true, reason:text(row.BlockReason)
  };
}
function workSnapshot(sp:SharePoint,stages:Row[],team:Row[],tasks:Row[]):WorkSnapshot {
  if (stages.length < 2 || stages.some(s=>!Number.isInteger(s.Position) || Number(s.Position)<1) ||
    new Set(stages.map(s=>s.Position)).size !== stages.length ||
    new Set(stages.map(s=>s.Title.trim().toLowerCase())).size !== stages.length)
    throw new Error('Momentum Stages needs at least two distinct stages and unique positions.');
  if (new Set(team.map(m=>m.PersonId)).size !== team.length || team.some(m=>!m.PersonId))
    throw new Error('Review missing or duplicate people in Momentum Team.');
  return {
    today:dateInZone(new Date(sp.now()).toISOString(),sp.zone), readAt:new Date(sp.now()),
    stages:stages.sort((a,b)=>Number(a.Position)-Number(b.Position)).map(r=>({id:r.Id,title:r.Title})),
    team:team.map(r=>({id:r.Id,key:r.Key,name:r.Title,principal:Number(r.PersonId),active:r.Active===true})),
    tasks:tasks.map(toTask).sort((a,b)=>(a.due||'z').localeCompare(b.due||'z')||a.key.localeCompare(b.key))
  };
}
export async function readProgress(sp:SharePoint):Promise<WorkSnapshot> {
  const {rows}=await sp.snapshot(['Stages','Team','Work']);
  const snapshot=workSnapshot(sp,rows('Stages'),rows('Team'),rows('Work'));
  for(const task of snapshot.tasks) {
    const issue=validateWork(task,snapshot,true);
    if(issue) throw new Error(`Check Momentum Work item ${task.id}: ${issue}`);
  }
  return snapshot;
}
export async function readBoard(sp: SharePoint, taskId?: number, writing=false): Promise<Board> {
    const sources: List[] = ['Project','Stages','Team','Milestones','Setup'];
    if(taskId===undefined)sources.push('Work');
    const {rows,newsVersion}=await sp.snapshot(sources,taskId===undefined);
    const [tasks,rights]=await Promise.all([
      taskId===undefined ? rows('Work') : taskId ? sp.rows('Work',`Id eq ${taskId}`) : [],
      writing ? sp.api(`${sp.path('Work')}/effectivebasepermissions`).then(r=>Number(r.Low)) : sp.rights('Work')
    ]);
    const projects=rows('Project'), stages=rows('Stages'), team=rows('Team'), dates=rows('Milestones');
    const installation=rows('Setup');
    if(installation.length!==1 || installation[0].Key!=='installation') throw new Error('Review the Momentum installation.');
    const project = projects[0];
    const brand = brands.find(b => b === project?.Brand);
    if (projects.length !== 1 || project.Key !== 'project' || !brand || !project.Mission ||
      !validDay(text(project.StartDay)) || !validDay(text(project.EndDay)) || text(project.StartDay)>text(project.EndDay))
      throw new Error('Review the project name, mission, brand and dates in Momentum Project.');
    if (dates.some(d=>!states.some(s=>s===d.State) || !validDay(text(d.TargetDay)) ||
      text(d.TargetDay)<text(project.StartDay) || text(d.TargetDay)>text(project.EndDay)))
      throw new Error('A milestone has an invalid date or state. Check Momentum Milestones.');
    const announcementsMissing=taskId===undefined && project.NewsEnabled===true && installation[0].IncludeNews===true &&
      (!newsVersion || installation[0].Step==='News setup paused' || installation[0].Step==='Adding News');
    const newsEnabled=project.NewsEnabled===true && installation[0].IncludeNews===true && !announcementsMissing;
    if(!newsEnabled)sp.forgetNews();
    const board: Board = {
      newsEnabled,announcementsMissing,hasAnnouncementList:!!newsVersion,newsVersion:newsEnabled?newsVersion:undefined,
      name:project.Title, start:text(project.StartDay), end:text(project.EndDay), mission:text(project.Mission),
      context:text(project.Context), brand, ...workSnapshot(sp,stages,team,tasks),
      dates:dates.map(d=>({id:d.Id,key:d.Key,title:d.Title,day:text(d.TargetDay),detail:text(d.Detail),state:text(d.State)}))
        .sort((a,b)=>a.day.localeCompare(b.day)||a.key.localeCompare(b.key)),
      canAdd:!!(rights&2),canEdit:!!(rights&4)
    };
    for (const task of board.tasks) {
      const error = validateWork(task,board,true);
      if (error) throw new Error(`Check Momentum Work item ${task.id}: ${error}`);
    }
    if (taskId && !tasks.length) throw new Error('That task has been removed. Close this panel and refresh.');
    return board;
}
export async function saveWork(sp: SharePoint, task: Work): Promise<void> {
  const fresh = await readBoard(sp,task.id,true);
  if (task.id ? !fresh.canEdit : !fresh.canAdd) throw new Error('You do not have permission to save this work.');
  const issue = validateWork(task,fresh);
  if (issue) throw new Error(issue);
  const previous = fresh.tasks.find(t=>t.id===task.id);
  if (task.id && (!previous || previous.etag !== task.etag || previous.key !== task.key))
    throw new Error('Another person updated this task. Reopen it before saving.');
  await sp.save('Work',workFields(task),previous ? {Id:previous.id,Key:previous.key,etag:previous.etag,Title:previous.title} : undefined);
}
export function workFields(task:Work):Json {
  return {
    ...(task.id ? {} : { Key:task.key }),Title:task.title.trim(),Details:task.details || null,Priority:task.priority,
    StageId:task.stage,OwnerId:task.owner || null,DueDay:task.due || null,Label:task.label || null,
    MilestoneId:task.milestone || null,Blocked:task.blocked,BlockReason:task.blocked && task.reason || null
  };
}
