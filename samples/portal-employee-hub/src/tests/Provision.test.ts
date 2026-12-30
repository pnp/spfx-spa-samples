import { Repository, SharePointError, type ListInfo } from '../data/repository';
import { provision } from '../data/provision';
import { createSeeds } from '../data/seed';
import { emptyRecords, ownership, type Host, type Item } from '../data/model';

function installation(): { repo: Repository; setup: Item } {
  const host: Host = {
    site: { id: 'site', title: 'Test site', url: 'https://tenant.invalid/sites/demo', timeZone: 'Etc/UTC' },
    user: { id: 1, name: 'Demo reader', email: 'demo@example.invalid' },
    document, photo: async () => undefined,
    transport: { request: async () => { throw new Error('Unexpected transport request'); } }
  };
  const repo = new Repository(host);
  const setup: Item = { Id: 1, Title: 'Employee Hub installation', SeedKey: 'installation', etag: '"1"', SchemaVersion: 1, SeedVersion: 1, Status: 'Failed', RunId: '', LeaseExpires: null, Created: new Date().toISOString() };
  const data = emptyRecords();
  for (const seed of createSeeds(new Date(String(setup.Created)), host.user)) data[seed.list].push({ ...seed.values, Id: data[seed.list].length + 1, Title: String(seed.values.Title), SeedKey: seed.key, etag: '"1"' });
  const info: ListInfo = { Id: 'list', Title: 'Owned list', Description: ownership, LastItemUserModifiedDate: 'unchanged', HasUniqueRoleAssignments: true, BaseTemplate: 100 };
  jest.spyOn(repo, 'access').mockResolvedValue({ manage: true, write: true });
  jest.spyOn(repo, 'inventory').mockResolvedValue({});
  jest.spyOn(repo, 'fieldMetadata').mockResolvedValue([]);
  jest.spyOn(repo, 'ensureList').mockResolvedValue(info);
  jest.spyOn(repo, 'ensureField').mockResolvedValue(undefined);
  jest.spyOn(repo, 'secureOwnerWrites').mockResolvedValue(undefined);
  jest.spyOn(repo, 'verifySchema').mockResolvedValue(undefined);
  jest.spyOn(repo, 'items').mockImplementation(async list => list === 'Setup' ? [{ ...setup }] : data[list]);
  jest.spyOn(repo, 'read').mockResolvedValue({ data, at: new Date() });
  jest.spyOn(repo, 'update').mockImplementation(async (list, row, values) => {
    if (list !== 'Setup') throw new Error('Unexpected business update');
    if (row.etag !== setup.etag) throw new SharePointError(412, 'Lease changed');
    Object.assign(setup, values, { etag: `"${Number(setup.etag.replace(/"/g, '')) + 1}"` });
    return { ...setup };
  });
  return { repo, setup };
}
describe('setup heartbeat lifecycle', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2027-03-10T09:00:00Z') });
    Object.defineProperty(crypto, 'randomUUID', { configurable: true, value: () => 'setup-test-run' });
  });
  afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });

  it('renews during a slow schema operation and stops before the final conditional Ready write', async () => {
    const { repo, setup } = installation();
    let release: (() => void) | undefined, started: (() => void) | undefined;
    const pending = new Promise<void>(resolve => { release = resolve; });
    const blocked = new Promise<void>(resolve => { started = resolve; });
    jest.spyOn(repo, 'ensureField').mockImplementation(async list => {
      if (list === 'News') { started?.(); await pending; }
    });
    const running = provision(repo, () => undefined, true);
    await blocked;
    await jest.advanceTimersByTimeAsync(40000);
    expect(jest.mocked(repo.update).mock.calls.filter(([, , values]) => values.Stage)).toHaveLength(2);
    expect(Date.parse(String(setup.LeaseExpires))).toBeGreaterThan(Date.now() + 170000);
    release?.(); await running;
    expect(setup).toMatchObject({ Status: 'Ready', RunId: '', LeaseExpires: null });
    expect(repo.verifySchema).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('stops after losing ownership without clearing or failing the foreign lease', async () => {
    const { repo, setup } = installation();
    let release: (() => void) | undefined, started: (() => void) | undefined;
    const pending = new Promise<void>(resolve => { release = resolve; });
    const blocked = new Promise<void>(resolve => { started = resolve; });
    jest.spyOn(repo, 'ensureField').mockImplementation(async list => {
      if (list === 'News') { started?.(); await pending; }
    });
    const running = provision(repo, () => undefined, true);
    await blocked;
    Object.assign(setup, { RunId: 'foreign-run', etag: '"3"' });
    await jest.advanceTimersByTimeAsync(20000);
    release?.();
    await expect(running).rejects.toThrow('heartbeat failed');
    expect(setup).toMatchObject({ Status: 'Preparing', RunId: 'foreign-run' });
    expect(repo.update).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('preserves the original failure when lease cleanup also fails', async () => {
    const { repo } = installation();
    jest.spyOn(repo, 'ensureField').mockImplementation(async list => {
      if (list === 'News') {
        jest.mocked(repo.items).mockRejectedValueOnce(new Error('Cleanup offline'));
        throw new Error('Schema operation failed');
      }
    });
    await expect(provision(repo, () => undefined, true)).rejects.toThrow('Schema operation failed Setup lease could not be verified/released: Cleanup offline');
    expect(jest.getTimerCount()).toBe(0);
  });
});
