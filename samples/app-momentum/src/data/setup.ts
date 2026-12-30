import { readBoard } from './board';
import { type Board, type Brand, type Plan, key, message, validatePlan } from './model';
import { fields, inventory, type List, selected, title } from './schema';
import { MissingLists, SharePoint, type Row, type Json } from './sharePoint';
import { launchSamples, writeSamples } from './samples';

export type Inspection = {state:'ready'; board:Board} | {state:'running'} |
  {state:'owner'|'new'; partial:boolean} | {state:'resume'; plan:Plan};
export interface Progress { completed:number; total:number; stage:string }
async function installation(sp: SharePoint): Promise<Row | undefined> {
  const rows = await sp.rows('Setup');
  if (rows.length === 0) return undefined;
  const [row] = rows;
  if (rows.length !== 1 || row.Key !== 'installation' || row.SchemaVersion !== 1 || row.SeedVersion !== 1 ||
    !['Preparing','Failed','Ready'].includes(String(row.State)) || typeof row.IncludeNews !== 'boolean')
    throw new Error('Incompatible setup record. Ask the site owner to review Momentum Setup.');
  return row;
}
async function verify(sp: SharePoint, news: boolean, allowMissingAnnouncements=false, exclude?:List): Promise<void> {
  const names = selected(news).filter(n=>n!==exclude);
  const missing:List[]=[];
  for (let i=0;i<names.length;i+=3) {
    await Promise.all(names.slice(i,i+3).map(async n=>{
      if (!await sp.info(n)) missing.push(n);
    }));
  }
  if(missing.some(n=>n!=='News'||!allowMissingAnnouncements))throw new MissingLists(missing);
  const available=names.filter(n=>!missing.includes(n));
  for (let i=0;i<available.length;i+=3) await Promise.all(available.slice(i,i+3).map(n=>sp.schema(n)));
}
function busy(sp: SharePoint, row: Row): boolean {
  if (!row.RunId && !row.LeaseUntil) return false;
  const expires = Date.parse(String(row.LeaseUntil));
  if (!row.RunId || !Number.isFinite(expires)) throw new Error('Invalid setup lease. Contact the site owner.');
  return expires + 2000 > sp.now();
}
export async function inspect(sp: SharePoint): Promise<Inspection> {
  await sp.initialize();
  const exists = await sp.info('Setup');
  if (exists) {
    const metadata = await sp.metadata('Setup');
    if (fields('Setup').every(f=>metadata.some(m=>m.InternalName===f.name))) {
      const row = await installation(sp);
      if (row?.State === 'Ready') {
        if (row.SetupInput || ((row.RunId || row.LeaseUntil) && row.Step !== 'Adding News' && row.Step !== 'Adding Work'))
          throw new Error('Ready setup contains an unfinished operation.');
        if(row.Step==='Adding Work' || row.Step==='Work setup paused') throw new MissingLists(['Work']);
        const interrupted=row.IncludeNews===true && (row.Step==='News setup paused' || row.Step==='Adding News');
        await verify(sp,row.IncludeNews===true && !interrupted,true);
        const board = await readBoard(sp);
        if (!row.IncludeNews) board.newsEnabled = false;
        return {state:'ready',board};
      }
      if (row) {
        if (busy(sp,row)) return {state:'running'};
        if (!await sp.owner()) return {state:'owner',partial:true};
        const plan: Plan = JSON.parse(String(row.SetupInput));
        if (!plan || validatePlan(plan) || plan.news !== row.IncludeNews) throw new Error('Setup answers need owner review.');
        return {state:'resume',plan};
      }
    }
  }
  for (const n of selected(true).slice(1)) {
    if (await sp.info(n)) throw new MissingLists(['Setup']);
  }
  if (!await sp.owner()) return {state:'owner',partial:!!exists};
  return {state:'new',partial:!!exists};
}

export type ReprovisionTarget='Work'|'News';

async function ensureStorage(sp:SharePoint,setup:Row,target:ReprovisionTarget):Promise<void> {
    if (busy(sp,setup)) throw new Error('Another owner is updating the project. Check again shortly.');
    const run = key();
    const expires = (): string => new Date(sp.now()+180000).toISOString();
    let lease = await sp.save('Setup',{RunId:run,LeaseUntil:expires(),Step:`Adding ${target}`},setup);
    const guard = async (): Promise<void> => {
      const current = await installation(sp);
      if (!current || current.RunId !== run || current.etag !== lease.etag || Date.parse(String(current.LeaseUntil))<=sp.now())
        throw new Error('List setup changed in another session. Refresh and try again.');
      if (Date.parse(String(current.LeaseUntil))-sp.now()<120000) {
        const renewed = await sp.save('Setup',{LeaseUntil:expires()},current);
        if (lease.etag !== current.etag) throw new Error('List setup changed while renewing.');
        lease = renewed;
      }
    };
    try {
      await guard();
      await sp.ensureList(target);
      await guard();
      await sp.schema(target,guard);
      await sp.schema(target);
      await sp.rows(target);
      await guard();
      await sp.save('Setup',{...(target==='News'?{IncludeNews:true}:{}),RunId:null,LeaseUntil:null,Step:'Verified'},lease);
    } catch (error) {
      if (!sp.signal.aborted && lease.RunId===run && Date.parse(String(lease.LeaseUntil))>sp.now()) {
        try { await sp.save('Setup',{Step:`${target} setup paused`,RunId:null,LeaseUntil:null},lease); }
        catch (release) { throw new Error(`${message(error)} Could not verify release: ${message(release)}`); }
      }
      throw error;
    }
}

export async function reprovisionList(current:SharePoint,target:ReprovisionTarget):Promise<void> {
  // A restored or newly created list may have a different GUID. Do not reuse the old bindings.
  const sp=new SharePoint(current.host,current.signal);
  await sp.initialize();
  if(!await sp.owner())throw new Error('Only a verified site owner can repair project lists.');
  await verify(sp,false,false,target);
  const setup=await installation(sp);
  if(!setup || setup.State!=='Ready' || setup.SetupInput || (target==='News' && !setup.IncludeNews))
    throw new Error('The project configuration changed. Check the site again before repairing.');
  const existing=await sp.info(target);
  if(existing && !(existing.ItemCount===0 && (setup.Step===`${target} setup paused`||setup.Step===`Adding ${target}`)))
    throw new Error(`${title(target)} is now present. Select Check again to use it.`);
  await ensureStorage(sp,setup,target);
}

export async function saveSettings(sp: SharePoint, board: Board, brand: Brand, enabled: boolean): Promise<void> {
  if (!await sp.owner()) throw new Error('Only a verified site owner can change project settings.');
  const setup = await installation(sp);
  const projects = await sp.rows('Project');
  if (!setup || setup.State !== 'Ready' || setup.SetupInput || projects.length !== 1 || projects[0].Key !== 'project')
    throw new Error('Verify the Momentum installation before changing announcements.');
  if (busy(sp,setup)) throw new Error('Another owner is updating the project. Check again shortly.');
  const project = projects[0];
  if (project.Brand !== board.brand || (setup.IncludeNews && !board.announcementsMissing && project.NewsEnabled !== board.newsEnabled))
    throw new Error('Settings changed in another session. Close settings and refresh before saving.');
  if (enabled && (!setup.IncludeNews || !board.hasAnnouncementList)) {
    await ensureStorage(sp,setup,'News');
  } else if (enabled) {
    if (!await sp.info('News')) throw new Error('The configured announcements list is missing. Ask a site owner to review it.');
    await sp.schema('News');
  }
  const changes: Json = {};
  if (!board.announcementsMissing && project.NewsEnabled !== enabled) changes.NewsEnabled=enabled;
  if (project.Brand !== brand) changes.Brand=brand;
  if (Object.keys(changes).length) await sp.save('Project',changes,project);
}

export async function provision(sp: SharePoint, plan: Plan, report: (progress: Progress)=>void): Promise<Board> {
  const issue = validatePlan(plan);
  if (issue) throw new Error(issue);
  const {names,units} = inventory(plan);
  let completed = 0;
  const progress = (stage: string): void => report({completed,total:units,stage});
  progress('Checking site ownership');
  const state = await inspect(sp);
  if (state.state === 'ready') return state.board;
  if (state.state === 'running') throw new Error('Another owner is already setting up this project. Refresh to check progress.');
  if (state.state === 'owner') throw new Error('Only a verified site owner can set up this project.');
  const input = JSON.stringify(plan);
  if (state.state === 'resume' && JSON.stringify(state.plan) !== input)
    throw new Error('The setup plan changed. Refresh to review the saved answers.');
  const tick = async (label: string): Promise<void> => { completed++; progress(`Verified ${label}`); };
  progress('Preparing the setup list');
  await sp.ensureList('Setup'); await tick('Setup');
  await sp.schema('Setup',tick);
  const existing = await installation(sp) || await sp.save('Setup',{
    Title:'Momentum installation',Key:'installation',SchemaVersion:1,SeedVersion:1,State:'Preparing',
    Step:'Consent received',SetupInput:input,IncludeNews:plan.news
  });
  if (existing.State === 'Ready' || existing.SetupInput !== input || busy(sp,existing))
    throw new Error('Another setup has started. Refresh to check its progress.');
  await tick('installation');
  const run = key();
  const expiry = (): string => new Date(sp.now()+180000).toISOString();
  let lease = await sp.save('Setup',{State:'Preparing',RunId:run,LeaseUntil:expiry()},existing);
  let stage = 'Creating project lists';
  const setStage = (label: string): void => { stage = label; progress(label); };
  let renewal: Promise<void> | undefined;
  let failure: Error | undefined;
  function check(): void {
    sp.signal.throwIfAborted();
    if (failure) throw failure;
    if (lease.RunId !== run || Date.parse(String(lease.LeaseUntil)) <= sp.now()) throw new Error('Setup ownership expired. Refresh to resume.');
  }
  const timer = setInterval(()=>{
    if (!renewal && !failure) renewal = Promise.resolve().then(()=>{
      check();
      return sp.save('Setup',{LeaseUntil:expiry(),Step:stage},lease);
    }).then(saved=>{lease=saved;}).catch((e: unknown)=>{ failure = new Error(`Could not renew setup: ${message(e)}`); }).finally(()=>{renewal=undefined;});
  },20000);
  const next = async (label: string): Promise<void> => {
    await renewal; check(); await tick(label);
  };
  try {
    progress(stage);
    for (const n of names.slice(1)) {
      check(); await sp.ensureList(n); await next(n);
    }
    for (const n of names.slice(1)) {
      check(); setStage(`Configuring ${n}`); await sp.schema(n,next);
    }
    const seed = async (name: List, entries: Json[]): Promise<void> => {
      setStage(`Saving ${name}`);
      const rows = await sp.rows(name);
      for (const values of entries) {
        check();
        if (!rows.some(r=>r.Key===values.Key)) await sp.save(name,values);
        await next(name);
      }
      const saved = await sp.rows(name);
      if (saved.length !== entries.length || entries.some(entry=>!saved.some(r=>r.Key===entry.Key)))
        throw new Error(`Review unexpected records in Momentum ${name}.`);
    };
    await seed('Project',[{Key:'project',Title:plan.name.trim(),Mission:plan.mission.trim(),Context:plan.context || null,
      Brand:plan.brand,StartDay:plan.start,EndDay:plan.end,NewsEnabled:plan.news}]);
    const members: Json[] = [];
    for (const person of plan.people) {
      check();
      const id = await sp.resolve(person);
      if (members.some(m=>m.PersonId===id)) throw new Error('Two selections resolve to the same site user.');
      members.push({Key:person.key,Title:person.name,PersonId:id,Active:true});
    }
    await seed('Team',members);
    await seed('Stages',plan.stages.map((s,i)=>({Key:s.key,Title:s.title.trim(),Position:100*(i+1)})));
    await seed('Milestones',plan.dates.map(d=>({Key:d.key,Title:d.title.trim(),TargetDay:d.day,State:d.state,Detail:d.detail || null})));
    setStage('Checking relationships and reading live work');
    await verify(sp,plan.news);
    const initial=await readBoard(sp);
    const samples=plan.samples && launchSamples(initial,plan.samples.announcements,plan.samples.batch);
    const posts=plan.news?await sp.rows('News'):[];
    if(initial.tasks.some(t=>!samples?.tasks.some(s=>s.key===t.key)) ||
      posts.some(r=>!samples?.announcements.some(s=>s.key===r.Key)))
      throw new Error('Unexpected work or announcements were found. Review the project lists before continuing.');
    if(samples){
      const base=completed;
      await writeSamples(sp,samples,update=>{
        completed=base+update.completed;
        progress(update.stage);
      },async()=>{await renewal;check();});
    }
    const board=samples?await readBoard(sp):initial;
    if (board.tasks.length!==(samples?.tasks.length ?? 0) ||
      (plan.news && (await sp.rows('News')).length!==(samples?.announcements.length ?? 0)) ||
      members.some(m=>!board.team.some(t=>t.key===m.Key && t.principal===m.PersonId)))
      throw new Error('Unexpected work, posts or team mappings. Review the project lists before continuing.');
    await next('live project data');
    clearInterval(timer); await renewal; check();
    await sp.save('Setup',{State:'Ready',Step:'Verified',SetupInput:null,RunId:null,LeaseUntil:null},lease);
    await tick('Ready');
    return board;
  } catch (error) {
    clearInterval(timer); await renewal;
    if (!sp.signal.aborted && !failure && lease.RunId === run && Date.parse(String(lease.LeaseUntil)) > sp.now()) {
      try { await sp.save('Setup',{State:'Failed',Step:stage,RunId:null,LeaseUntil:null},lease); }
      catch (release) { throw new Error(`${message(error)} Could not confirm lease release: ${message(release)}`); }
    }
    throw error;
  } finally { clearInterval(timer); }
}
