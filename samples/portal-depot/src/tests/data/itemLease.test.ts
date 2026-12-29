import { Api } from '../../data/api';
import { withItemWriteLease } from '../../data/itemLease';
import { response, ScriptTransport, WEB, withWriteManifests, writeManifests } from './support';

function fixture(): { api: Api; rows: ReturnType<typeof writeManifests>; transport: ScriptTransport } {
  const rows = writeManifests();
  const transport = withWriteManifests(new ScriptTransport(() => response({})), rows);
  return { api: new Api(transport, WEB), rows, transport };
}

describe('author-private write coordination', () => {
  it('uses conditional manifest updates and clears only its own lease on failure', async () => {
    const installed = fixture();
    await expect(withItemWriteLease(installed.api, WEB, 'EquipmentIssues', async guard => {
      await guard();
      throw new Error('Rejected private record');
    })).rejects.toThrow('Rejected private record');
    expect(installed.rows.find(row => row.OwnedListKey === 'EquipmentIssues')?.RunId).toBeNull();
    const writes = installed.transport.calls.filter(call => call.options.method === 'POST');
    expect(writes).toHaveLength(2);
    expect(writes.every(call => call.options.headers?.['IF-MATCH'] && call.options.headers['IF-MATCH'] !== '*')).toBe(true);
  });
  it('does not release another writer’s lease after ownership is lost', async () => {
    const installed = fixture();
    await expect(withItemWriteLease(installed.api, WEB, 'EquipmentIssues', async guard => {
      const row = installed.rows.find(value => value.OwnedListKey === 'EquipmentIssues');
      if (!row) throw new Error('Missing fixture manifest');
      row.RunId = 'another-writer';
      await guard();
    })).rejects.toThrow('changed owner');
    expect(installed.rows.find(row => row.OwnedListKey === 'EquipmentIssues')?.RunId).toBe('another-writer');
  });
  it('takes over an expired lease without storing a private key or record body', async () => {
    const installed = fixture();
    const row = installed.rows.find(value => value.OwnedListKey === 'HelpNotes');
    if (!row) throw new Error('Missing fixture manifest');
    Object.assign(row, { RunId: 'expired', LeaseExpiresAt: '2020-01-01T00:02:00Z', HeartbeatAt: '2020-01-01T00:00:00Z' });
    await expect(withItemWriteLease(installed.api, WEB, 'HelpNotes', async guard => {
      await guard();
      return 'verified';
    })).resolves.toBe('verified');
    expect(row.RunId).toBeNull();
    for (const call of installed.transport.calls.filter(value => value.options.method === 'POST')) {
      expect(Object.keys(JSON.parse(call.options.body || '{}')).sort()).toEqual(['HeartbeatAt', 'LeaseExpiresAt', 'RunId']);
    }
  });
  it('renews during a slow operation and cleans up its timer', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-14T10:00:00Z') });
    let release = (): void => undefined, reached = (): void => undefined;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const paused = new Promise<void>(resolve => { reached = resolve; });
    try {
      const installed = fixture();
      const pending = withItemWriteLease(installed.api, WEB, 'UserPreferences', async guard => { reached(); await gate; await guard(); });
      await paused;
      await jest.advanceTimersByTimeAsync(65000);
      const row = installed.rows.find(value => value.OwnedListKey === 'UserPreferences');
      expect(row?.HeartbeatAt).toBe('2026-12-14T10:01:00.000Z');
      expect(row?.LeaseExpiresAt).toBe('2026-12-14T10:03:00.000Z');
      release();
      await pending;
      expect(row?.RunId).toBeNull();
      expect(jest.getTimerCount()).toBe(0);
    } finally { release(); jest.useRealTimers(); }
  });
});
