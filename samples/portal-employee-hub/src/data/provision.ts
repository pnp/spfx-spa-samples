import { Repository, quote, StorageError, SharePointError } from './repository';
import { schema, type Item, type ListName, newKey, errorMessage, emptyReplacement } from './model';
import { createSeeds, type Seed } from './seed';
import { validateData } from './domain';

export interface Progress { stage: string; completed: number; total: number }
export interface Readiness { ready: boolean; canManage: boolean; canWrite: boolean; setup?: Item; repair?: boolean }
export async function inspect(repo: Repository, signal?: AbortSignal): Promise<Readiness> {
  const access = await repo.access(signal);
  const inventory = await repo.inventory(schema.map(d => d.name), signal);
  const list = inventory.Setup;
  const surviving = Object.keys(inventory).filter(name => name !== 'Setup');
  const damaged = (): never => { throw new StorageError(`EH_Setup or its installation record is unavailable while ${surviving.map(name => `EH_${name}`).join(', ')} still exist. Restore the original configuration. Do not start a new installation.`); };
  if (!list && surviving.length) damaged();
  if (!list) return { ready: false, canManage: access.manage, canWrite: access.write };
  const fields = await repo.collection(`${repo.path('Setup')}/fields?$select=InternalName`, signal);
  if (schema.find(def => def.name === 'Setup')?.fields.some(field => !fields.some(actual => actual.InternalName === field.name))) {
    if (surviving.length || list.ItemCount) damaged();
    return { ready: false, canManage: access.manage, canWrite: access.write };
  }
  const rows = await repo.items('Setup', "SeedKey eq 'installation'", signal);
  if (rows.length > 1) throw new Error('The installation has duplicate setup keys. An owner must review the setup list.');
  const setup = rows[0];
  if (!setup && (surviving.length || list.ItemCount)) damaged();
  if (setup && !['Preparing', 'Failed', 'Ready'].includes(String(setup.Status))) throw new StorageError('EH_Setup has an unknown installation state. Ask an owner to review it.');
  if (setup?.RunId && Date.parse(String(setup.LeaseExpires)) + 2000 > repo.now()) throw new StorageError('Setup is already running. Wait for it to finish, then check again.');
  if (setup && (setup.SchemaVersion !== 1 || setup.SeedVersion !== 1)) throw new StorageError('This site has a different Employee Hub schema version. An owner must review the upgrade before continuing.');
  if (setup?.Status === 'Ready') {
    const repairId = /^Repair EH_Market: (.+)$/.exec(String(setup.Stage))?.[1];
    const interrupted = setup.Stage === 'Replacing EH_Market' || !!repairId;
    if ((setup.RunId || setup.LeaseExpires) && !(interrupted && Date.parse(String(setup.LeaseExpires)) + 2000 <= repo.now())) throw new StorageError('Ready setup still has an active lease. Ask an owner to review the setup record.');
    if (repairId && inventory.Market && access.manage) {
      if (inventory.Market.Id !== repairId || inventory.Market.ItemCount !== 0 || inventory.Market.HasUniqueRoleAssignments) throw new StorageError('The interrupted replacement has changed. Ask an owner to review EH_Market.');
      await repo.verifySchema(signal, true, inventory, true);
      return { ready: false, canManage: true, canWrite: access.write, repair: true, setup };
    }
    if (!inventory[emptyReplacement] && surviving.length === schema.length - 2 && access.manage) {
      await repo.verifySchema(signal, true, inventory, true);
      try { await repo.api(`${repo.path(emptyReplacement)}?$select=Id`, {}, signal); }
      catch (error) {
        if (error instanceof SharePointError && error.status === 404) return { ready: false, canManage: true, canWrite: access.write, repair: true, setup };
        throw error;
      }
      throw new StorageError('EH_Market may have been restored. Check again before proceeding.');
    }
    try { await repo.verifySchema(signal, access.manage, inventory); }
    catch (error) {
      if (error instanceof SharePointError || signal?.aborted || /within 60 seconds/.test(errorMessage(error))) throw error;
      throw new StorageError(errorMessage(error));
    }
  }
  return { ready: setup?.Status === 'Ready', canManage: access.manage, canWrite: access.write, setup };
}
export async function provision(repo: Repository, report: (progress: Progress) => void, samples = false): Promise<void> {
  if (!(await repo.access()).manage) throw new Error('A site owner with Manage Lists and Manage Permissions must perform setup.');
  const definitions = schema, setupDef = definitions.find(def => def.name === 'Setup');
  if (!setupDef) throw new Error('Setup schema is missing.');
  const status = await inspect(repo);
  if (status.ready) return;
  if (status.repair) throw new StorageError('Restore EH_Market or review its separate empty replacement. Setup cannot repair a Ready site.');
  if (!status.canManage || !status.canWrite) throw new Error('Setup requires site owner and item write permissions.');
  const includeSamples = status.setup ? ['Employee Hub installation', 'Employee Hub installation (samples)'].includes(status.setup.Title) : samples;
  if (status.setup && !includeSamples && status.setup.Title !== 'Employee Hub installation (empty)') throw new StorageError('The saved setup options are not recognized. Review the original installation record.');
  const total = definitions.length + definitions.reduce((sum, def) => sum + def.fields.length, 0) + (includeSamples ? createSeeds(new Date(), repo.host.user).length : 0) + 2;
  let completed = 0;
  const step = (stage: string): void => { report({ stage, completed, total }); };
  step('Preparing the protected setup store');
  const setupInfo = await repo.ensureList(setupDef);
  const ids: Partial<Record<ListName, string>> = { Setup: setupInfo.Id };
  for (const field of setupDef.fields) await repo.ensureField('Setup', field, ids);
  await repo.secureOwnerWrites('Setup');
  let existing = (await repo.items('Setup', "SeedKey eq 'installation'"))[0];
  if (!existing) existing = await repo.create('Setup', { Title: includeSamples ? 'Employee Hub installation (samples)' : 'Employee Hub installation (empty)', SchemaVersion: 1, SeedVersion: 1, Status: 'Preparing', RunId: '', LeaseExpires: null, Stage: 'Consent received' }, 'installation');
  if (existing.SchemaVersion !== 1 || existing.SeedVersion !== 1) throw new Error('Setup has an incompatible schema or seed version. An owner must review it before proceeding.');
  if (existing.Status === 'Ready') {
    if (existing.RunId || existing.LeaseExpires) throw new Error('Ready setup still has an active lease. Ask an owner to review the setup record.');
    await repo.verifySchema(undefined, true); return;
  }
  if (!existing.Created || !Number.isFinite(Date.parse(String(existing.Created)))) throw new Error('Setup is missing its server-created timestamp; no sample records were inserted.');
  if (includeSamples !== ['Employee Hub installation', 'Employee Hub installation (samples)'].includes(existing.Title)) throw new StorageError('Another session changed the setup choices. Check again before continuing.');
  if (includeSamples && existing.AuthorId && existing.AuthorId !== repo.host.user.id) throw new StorageError('The original setup owner must resume this sample batch so assignments stay unchanged.');
  const seeds = includeSamples ? createSeeds(new Date(String(existing.Created)), repo.host.user, repo.host.site.timeZone, existing.Title === 'Employee Hub installation' ? '' : 'initial') : [];
  if (existing.RunId) {
    const expires = Date.parse(String(existing.LeaseExpires));
    if (!Number.isFinite(expires)) throw new Error('Setup has an invalid lease timestamp. Ask an owner to review it.');
    if (expires + 2000 > repo.now()) throw new Error('Setup is already running in another tab. Wait for its lease to finish before retrying.');
  }
  const run = newKey();
  let lease = await repo.update('Setup', existing, { RunId: run, LeaseExpires: new Date(repo.now() + 180000).toISOString(), Status: 'Preparing' });
  let heartbeatAt = repo.now(), leaseStage = 'Preparing lists';
  let heartbeatTask: Promise<void> | undefined, heartbeatFailure: Error | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;
  const renew = (): Promise<void> => {
    if (!heartbeatTask) heartbeatTask = (async () => {
      try {
        const current = (await repo.items('Setup', "SeedKey eq 'installation'"))[0];
        const expiry = Date.parse(String(current?.LeaseExpires));
        if (!current || current.RunId !== run || !Number.isFinite(expiry) || expiry <= repo.now()) throw new Error('This setup lease expired or changed owner. Retry safely; completed records are preserved.');
        lease = await repo.update('Setup', current, { LeaseExpires: new Date(repo.now() + 180000).toISOString(), Stage: leaseStage });
        heartbeatAt = repo.now();
      } catch (error) {
        heartbeatFailure = new Error(`Setup heartbeat failed: ${errorMessage(error)}`);
        clearInterval(timer);
      }
    })().finally(() => { heartbeatTask = undefined; });
    return heartbeatTask;
  };
  const heartbeat = async (stage: string, force = false): Promise<void> => {
    leaseStage = stage;
    await heartbeatTask;
    if (heartbeatFailure) throw heartbeatFailure;
    if (Date.parse(String(lease.LeaseExpires)) <= repo.now()) throw new Error('This setup lease expired. Retry safely; completed records are preserved.');
    if (force || repo.now() - heartbeatAt >= 20000) await renew();
    if (heartbeatFailure) throw heartbeatFailure;
  };
  const stopHeartbeat = async (): Promise<void> => { clearInterval(timer); timer = undefined; await heartbeatTask; };
  timer = setInterval(() => { if (!heartbeatFailure) void renew(); }, 20000);
  try {
    completed = 1 + setupDef.fields.length;
    for (const def of definitions.filter(def => def.name !== 'Setup')) {
      step(`Creating or verifying ${def.name}`);
      await heartbeat(`List ${def.name}`);
      ids[def.name] = (await repo.ensureList(def)).Id; completed++;
    }
    for (const def of definitions.filter(def => def.name !== 'Setup')) {
      const fields = await repo.fieldMetadata(def.name);
      for (const field of def.fields) {
        step(`Configuring ${def.name} / ${field.name}`);
        await heartbeat(`Field ${def.name}.${field.name}`);
        await repo.ensureField(def.name, field, ids, fields); completed++;
      }
      if (def.ownerOnly) await repo.secureOwnerWrites(def.name);
    }
    await writeExamples(repo, seeds, async (stage, verified) => {
      report({ stage, completed: completed + verified, total }); await heartbeat(stage);
    });
    report({ stage: 'Verifying unique keys, relationships and fresh live records', completed: total - 2, total });
    await heartbeat('Verification', true);
    await repo.verifySchema(undefined, true);
    const lists = definitions.map(def => def.name).filter(name => name !== 'Setup');
    const { data } = await repo.read(lists);
    for (const seed of seeds) {
      if (data[seed.list].filter(row => row.SeedKey === seed.key).length !== 1) throw new Error(`Could not verify ${seed.list}:${seed.key}.`);
    }

    report({ stage: 'Finishing verified setup', completed: total - 1, total });
    await stopHeartbeat();
    await heartbeat('Ready', true);
    await repo.update('Setup', lease, { Status: 'Ready', Stage: 'Verified', RunId: '', LeaseExpires: null });
    report({ stage: 'Your Employee Hub is ready', completed: total, total });
  } catch (error) {
    await stopHeartbeat();
    try {
      const current = (await repo.items('Setup', `SeedKey eq '${quote('installation')}'`))[0];
      if (current?.RunId === run) await repo.update('Setup', current, { Status: 'Failed', Stage: errorMessage(error).slice(0, 255), RunId: '', LeaseExpires: null });
    } catch (releaseError) { throw new Error(`${errorMessage(error)} Setup lease could not be verified/released: ${errorMessage(releaseError)}`); }
    throw error;
  } finally { await stopHeartbeat(); }
}

async function writeExamples(repo: Repository, seeds: Seed[], check: (stage: string, count: number) => Promise<void>): Promise<void> {
  const ids = new Map<string, number>();
  let verified = 0;
  for (const { name } of schema) {
    const group = seeds.filter(seed => seed.list === name);
    if (!group.length) continue;
    const present = await repo.items(name);
    for (const row of present) ids.set(`${name}:${row.SeedKey}`, row.Id);
    for (let i = 0; i < group.length; i += 4) {
      await check(`Preparing ${name} examples`, verified);
      const chunk = group.slice(i, i + 4);
      const pending = chunk.filter(seed => !ids.has(`${name}:${seed.key}`)).map(seed => {
        const values = { ...seed.values };
        for (const [field, key] of Object.entries(seed.references || {})) {
          const parent = field === 'DeviceId' ? 'Devices' : field === 'CatalogItemId' ? 'Catalog' : 'Requests';
          const id = ids.get(`${parent}:${key}`);
          if (!id) throw new Error(`Missing sample parent ${parent}:${key}.`);
          values[field] = id;
        }
        validateData({ [name]: [{ ...values, Title: String(values.Title), SeedKey: seed.key, Id: 0, etag: '' }] });
        return { key: seed.key, values };
      });
      if (pending.length) {
        try {
          const saved = await repo.addExamples(name, pending);
          for (const row of saved) ids.set(`${name}:${row.SeedKey}`, row.Id);
        } catch (error) {
          throw new Error(`${verified} examples verified before the interrupted ${name} group. Retry checks each key before adding anything. ${errorMessage(error)}`);
        }
      }
      verified += chunk.length;
    }
  }
}

export async function addSampleBatch(repo: Repository, seeds: Seed[], report: (progress: Progress) => void): Promise<void> {
  const ready = await inspect(repo);
  if (!ready.ready || !ready.canManage || !ready.canWrite) throw new Error('Only a verified site owner can add examples to a ready site.');
  const names = Array.from(new Set(seeds.map(s => s.list)));
  await writeExamples(repo, seeds, async (stage, completed) => report({ stage, completed, total: seeds.length }));
  report({ stage: 'Verifying the new records', completed: seeds.length, total: seeds.length });
  const result = await repo.read(names, undefined, true);
  for (const seed of seeds) if (!result.data[seed.list].some(row => row.SeedKey === seed.key)) throw new Error(`Could not verify ${seed.list} example ${seed.key}. Retry this batch.`);
}

export async function repairMarket(repo: Repository, reviewed: Item): Promise<void> {
  const web = await repo.api('web?$select=Id');
  const status = await inspect(repo);
  const def = schema.find(d => d.name === emptyReplacement);
  if (!def || web.Id !== repo.host.site.id || !status.repair || !status.canManage || !status.canWrite || !status.setup || status.setup.etag !== reviewed.etag || status.setup.Id !== reviewed.Id)
    throw new StorageError('The site, installation or permissions changed. Check again before reviewing a replacement.');
  await repo.requireRights('Setup', 4);
  const run = newKey();
  const resume = /^Repair EH_Market: (.+)$/.exec(String(status.setup.Stage))?.[1];
  const lease = await repo.update('Setup', status.setup, { RunId: run, LeaseExpires: new Date(repo.now() + 180000).toISOString(), Stage: resume ? String(status.setup.Stage) : 'Replacing EH_Market' });
  if (lease.RunId !== run) throw new StorageError('Another operation owns this installation.');
  let complete = false;
  try {
    const existing = await repo.info(emptyReplacement);
    if (resume) {
      if (existing?.Id !== resume || existing.ItemCount !== 0) throw new StorageError('The replacement changed. Check again.');
    } else {
      if (existing) throw new StorageError('The original list reappeared. Check again.');
      await repo.createEmptyMarket();
      const created = await repo.info(emptyReplacement);
      if (!created) throw new StorageError('Cannot verify the replacement. Check Site contents.');
      await repo.update('Setup', lease, { Stage: `Repair EH_Market: ${created.Id}` });
    }
    for (const field of def.fields) {
      const current = (await repo.items('Setup', "SeedKey eq 'installation'"))[0];
      if (current?.RunId !== run || Date.parse(String(current.LeaseExpires)) <= repo.now()) throw new StorageError('Repair lease expired. Check the installation before continuing.');
      await repo.ensureField(def.name, field, {});
    }
    await repo.verifySchema(undefined, true);
    complete = true;
  } finally {
    const current = (await repo.items('Setup', "SeedKey eq 'installation'"))[0];
    if (current?.RunId === run) await repo.update('Setup', current, { RunId: '', LeaseExpires: null, Stage: complete ? 'Verified' : String(current.Stage) });
    repo.invalidate();
  }
}
