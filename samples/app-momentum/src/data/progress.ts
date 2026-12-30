import { dueWindow, lastDayOfWeek, type Member, type Work, type WorkSnapshot } from './model';

export interface Group {
  id: string;
  label: string;
  tasks: Work[];
  member?: Member;
}
export type Chart = 'completion'|'stages'|'dates'|'owners';

export function progressData(board: WorkSnapshot): {
  completion: Group[]; stages: Group[]; dates: Group[]; owners: Group[];
  complete: Work[]; open: Work[]; blocked: Work[]; rate: number | undefined; through: string;
} {
  const final = board.stages[board.stages.length - 1];
  const through = lastDayOfWeek(board.today);
  const stages: Group[] = board.stages.map(s => ({id:String(s.id),label:s.title,tasks:[]}));
  const members: Group[] = board.team.filter(m=>m.active).map(member=>({
    member,id:String(member.id),label:member.name,tasks:[]
  }));
  const unassigned: Group = {id:'unassigned',label:'Unassigned',tasks:[]};
  const byStage = new Map(stages.map(s=>[s.id,s]));
  const byMember = new Map(members.map(m=>[m.id,m]));
  const windows: Record<ReturnType<typeof dueWindow>,Group> = {
    late:{id:'late',label:'Overdue',tasks:[]},
    soon:{id:'soon',label:'Next 7 days',tasks:[]},
    later:{id:'later',label:'Later',tasks:[]},
    undated:{id:'undated',label:'No due date',tasks:[]}
  };
  const open: Work[] = [];
  const complete: Work[] = [];
  const blocked: Work[] = [];
  for (const task of board.tasks) {
    const stage = byStage.get(String(task.stage));
    if (!stage) throw new Error(`Unknown stage for work item ${task.id}.`);
    stage.tasks.push(task);
    if (task.stage===final.id) {
      complete.push(task);
      continue;
    }
    open.push(task);
    if (task.blocked) blocked.push(task);
    const owner = task.owner === undefined ? unassigned : byMember.get(String(task.owner));
    if (!owner) throw new Error(`Unknown owner for open work item ${task.id}.`);
    owner.tasks.push(task);
    windows[dueWindow(task.due,board.today,through)].tasks.push(task);
  }
  members.sort((a,b)=>b.tasks.length-a.tasks.length || a.label.localeCompare(b.label));
  if(unassigned.tasks.length) members.push(unassigned);
  return {
    stages, owners:members, open, complete, blocked, through,
    completion:[{id:'complete',label:'Complete',tasks:complete},{id:'open',label:'Open',tasks:open}],
    dates:Object.values(windows).filter(group=>group.id!=='undated'||group.tasks.length),
    rate:board.tasks.length ? complete.length/board.tasks.length : undefined
  };
}
