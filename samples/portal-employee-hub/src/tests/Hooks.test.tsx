import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { useRead } from '../components/hooks';
import { Repository } from '../data/repository';
import { emptyRecords, type Host, type Records } from '../data/model';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

it('never renders a new surface against the previous surface generation', async () => {
  const host: Host = {
    site: { id: 'site', title: 'Test site', url: 'https://tenant.invalid/sites/demo', timeZone: 'Etc/UTC' },
    user: { id: 1, name: 'Demo reader', email: 'demo@example.invalid' },
    document, photo: async () => undefined,
    transport: { request: async () => { throw new Error('Unexpected transport request'); } }
  };
  const repo = new Repository(host), first = emptyRecords(), second = emptyRecords();
  const read = jest.spyOn(repo, 'read').mockResolvedValue({ data: first, at: new Date() });
  const snapshots: { surface: string; data?: Records }[] = [];
  function Surface({ name }: { name: string }): React.ReactElement {
    const state = useRead(repo, ['News'], name, document);
    snapshots.push({ surface: name, data: state.data });
    return <div>{state.busy ? 'Reading' : 'Ready'}</div>;
  }
  const container = document.createElement('div'), root = createRoot(container);
  try {
    await React.act(async () => { root.render(<Surface name="Today" />); });
    expect(snapshots[snapshots.length - 1].data).toBe(first);
    let finish: ((value: { data: Records; at: Date }) => void) | undefined;
    read.mockImplementationOnce(async () => new Promise(resolve => { finish = resolve; }));
    await React.act(async () => { root.render(<Surface name="Newsroom" />); });
    expect(snapshots.filter(snapshot => snapshot.surface === 'Newsroom').every(snapshot => !snapshot.data)).toBe(true);
    await React.act(async () => { finish?.({ data: second, at: new Date() }); });
    expect(snapshots[snapshots.length - 1].data).toBe(second);
  } finally { await React.act(async () => { root.unmount(); }); }
});
