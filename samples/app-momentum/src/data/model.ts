export const brands = ['Relay', 'Forge', 'Form', 'Pulse'] as const;
export const states = ['Upcoming', 'In review', 'Done'] as const;
export const priorities = ['Low', 'Normal', 'High'] as const;
export type Brand = typeof brands[number];
export interface Person { key: string; name: string; login: string; email: string }
export interface Milestone { key: string; title: string; day: string; detail: string; state: string }
export interface Plan {
  name: string; start: string; end: string; mission: string; context: string; brand: Brand;
  people: Person[]; stages: { key: string; title: string }[]; dates: Milestone[]; news: boolean;
  samples?: { batch:string; announcements:boolean };
}
export interface Member { id: number; key: string; name: string; principal: number; active: boolean }
export interface Stage { id: number; title: string }
export interface Work {
  id: number; key: string; etag: string; title: string; details: string; label: string; priority: string;
  stage: number; owner?: number; due: string; milestone?: number; blocked: boolean; reason: string;
}
export interface Board {
  newsEnabled: boolean;
  newsVersion?: string;
  announcementsMissing?: boolean;
  hasAnnouncementList?: boolean;
  name: string; mission: string; context: string; brand: Brand; start: string; end: string;
  team: Member[]; stages: Stage[]; dates: (Milestone & {id: number})[]; tasks: Work[];
  today: string; readAt: Date; canAdd: boolean; canEdit: boolean;
}
export type ResponseData = Pick<Response, 'ok' | 'status' | 'headers' | 'text'>;
export interface Host {
  element: HTMLElement; url: string; webId: string; site: string; user: Person; userId?: number;
  request: (url: string, init: RequestInit) => Promise<ResponseData>;
  graph: (resource: string) => Promise<unknown>;
  photo: (id: string) => Promise<Blob>;
  layout?: 'viewport' | 'container';
}
export const key = (): string => crypto.randomUUID();
export const message = (error: unknown): string => error instanceof Error ? error.message : String(error);
export function dayLabel(day: string, year = false): string {
  if (!day) return 'No due date';
  return new Date(`${day}T12:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: year ? 'numeric' : undefined, timeZone: 'UTC'
  });
}
export function validDay(day: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day;
}
export function newPlan(host: Host): Plan {
  return {
    name: host.site, mission: '', context: '', start: '', end: '', brand: 'Relay', news: false,
    people: [host.user], stages: ['Backlog','In progress','Review','Done'].map(title => ({key: key(), title})),
    dates: [newDate(), newDate()]
  };
}
export function newDate(): Milestone {
  return {key: key(), title: '', day: '', detail: '', state: states[0]};
}
export function validatePlan(plan: Plan, step?: number): string {
  const check = (index: number): boolean => step === undefined || step === index;
  if (check(0)) {
    if (!plan.name.trim() || plan.name.length > 100 || !plan.mission.trim() || plan.mission.length > 300 || plan.context.length > 2000)
      return 'Enter a project name and a short mission.';
    if (!validDay(plan.start) || !validDay(plan.end) || plan.start > plan.end) return 'Set a start and end date in order.';
  }
  if (check(1) && !brands.includes(plan.brand)) return 'Choose a project look.';
  if (check(2) && (!plan.people.length || plan.people.some(p => !p.login || !p.name || !p.key || p.key.length > 100) ||
    new Set(plan.people.map(p => p.key)).size !== plan.people.length)) return 'Select at least one person and remove duplicate accounts.';
  if (check(3)) {
    const titles = plan.stages.map(s => s.title.trim().toLowerCase());
    if (titles.length < 2 || titles.some(t => !t || t.length > 40) || new Set(titles).size !== titles.length)
      return 'Use at least two stages, each with a different name.';
  }
  if (check(4) && (plan.dates.length < 2 || plan.dates.some(d => !d.title.trim() || d.title.length > 120 ||
    d.detail.length > 1000 || !validDay(d.day) || d.day < plan.start || d.day > plan.end || !states.some(s => s === d.state))))
    return 'Give each milestone a title and a date inside the project window. Add at least two.';
  if (step === undefined) {
    if (plan.samples && (!/^[0-9a-f-]{36}$/i.test(plan.samples.batch) || typeof plan.samples.announcements!=='boolean' ||
      (plan.samples.announcements && !plan.news))) return 'Review the sample content and announcement options.';
    for (const rows of [plan.stages, plan.dates]) {
      const keys = rows.map(r => r.key);
      if (keys.some(k => !k || k.length > 100) || new Set(keys).size !== keys.length) return 'Invalid setup keys.';
    }
    if (typeof plan.news !== 'boolean' || JSON.stringify(plan).length > 60000) return 'Review the setup options or reduce the size of your plan.';
  }
  return '';
}
export function validateWork(task: Work, board: WorkSnapshot & Partial<Pick<Board,'dates'>>, historical = false): string {
  if (task.title.trim().length < 3 || task.title.length > 120) return 'Use a title of 3 to 120 characters.';
  if (!board.stages.some(s => s.id === task.stage)) return 'Choose an existing stage.';
  if (task.stage !== board.stages[0].id && (!task.owner || !task.due)) return 'Choose an owner and a due date to move forward.';
  if (task.due && !validDay(task.due)) return 'Enter a valid due date.';
  const completed = task.stage === board.stages[board.stages.length-1].id;
  if (task.owner && !board.team.some(m => m.id === task.owner && (m.active || historical && completed))) return 'Select an active teammate.';
  if (task.milestone && board.dates && !board.dates.some(m => m.id === task.milestone)) return 'Select an existing milestone.';
  if (!priorities.some(p => p === task.priority)) return 'Select a priority.';
  if (task.blocked && task.stage === board.stages[board.stages.length-1].id) return 'Resolve the blocker before completing this task.';
  return '';
}
export type WorkSnapshot = Pick<Board,'tasks'|'stages'|'team'|'today'|'readAt'>;
export function lastDayOfWeek(today: string): string {
  return new Date(Date.parse(today) + 6 * 86400000).toISOString().slice(0,10);
}
export function dueWindow(due: string, today: string, through: string): 'late'|'soon'|'later'|'undated' {
  if (!due) return 'undated';
  if (due < today) return 'late';
  return due <= through ? 'soon' : 'later';
}
export function totals(board: WorkSnapshot): {complete: number; soon: number; blocked: number} {
  const open = board.tasks.filter(t => t.stage !== board.stages[board.stages.length-1].id);
  const through = lastDayOfWeek(board.today);
  return {
    complete: board.tasks.length - open.length, blocked: open.filter(t => t.blocked).length,
    soon: open.filter(t => dueWindow(t.due,board.today,through)==='soon').length
  };
}
