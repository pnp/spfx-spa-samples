import * as React from 'react';
import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { ListKey, ReadResult, Repository } from '../../core/contracts';
import { Records } from '../../ui/domain';
import { FreshState, useFresh } from '../../ui/useFresh';

describe('fresh surface reads', () => {
  let container: HTMLDivElement, root: Root;
  beforeAll(() => { Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { configurable: true, value: true }); });
  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(async () => { await act(async () => root.unmount()); container.remove(); });
  it('ignores a superseded generation, targets active dependencies and aborts on unmount', async () => {
    const pending: { lists: readonly ListKey[]; signal?: AbortSignal; resolve: (records: Records) => void }[] = [];
    const repository: Repository = {
      read: jest.fn(), save: jest.fn(), remove: jest.fn(), listUrl: key => key,
      readMany: jest.fn((lists: readonly ListKey[], signal?: AbortSignal) => new Promise<Records>(resolve => pending.push({ lists, signal, resolve })))
    };
    let active: FreshState | undefined;
    function Surface({ identity }: { identity: string }): React.ReactElement {
      active = useFresh(repository, identity === 'home' ? ['Depots'] : ['ShareCloses'], document, identity);
      return <p>{active.loading ? 'Reading' : active.error || active.readAt}</p>;
    }
    await act(async () => root.render(<Surface identity="home" />));
    await act(async () => root.render(<Surface identity="stock" />));
    expect(pending[0].signal?.aborted).toBe(true);
    expect(pending[1].lists).toEqual(['ShareCloses']);
    const readAt = '2026-12-02T10:00:00Z';
    await act(async () => pending[1].resolve({ ShareCloses: { items: [], readAt } }));
    await act(async () => pending[0].resolve({ Depots: { items: [], readAt: 'obsolete' } }));
    expect(container.textContent).toBe(readAt);
    await act(async () => active?.refresh());
    expect(pending).toHaveLength(3);
    expect(container.textContent).toBe('Reading');
    await act(async () => pending[2].resolve({ ShareCloses: { items: [], readAt } }));
  });
  it('keeps an independent dashboard visible during detail loading and failure', async () => {
    let rejectDetail: ((reason: Error) => void) | undefined;
    const result: ReadResult = { items: [], readAt: '2026-12-02T10:00:00Z' };
    const repository: Repository = {
      read: jest.fn(), save: jest.fn(), remove: jest.fn(), listUrl: key => key,
      readMany: jest.fn((lists: readonly ListKey[]) => lists[0] === 'ShareCloses'
        ? new Promise<Records>((_resolve, reject) => { rejectDetail = reject; }) : Promise.resolve({ Depots: result }))
    };
    function Surface({ detail }: { detail: boolean }): React.ReactElement {
      const dashboard = useFresh(repository, ['Depots'], document, 'home', true, !detail);
      const inspector = useFresh(repository, ['ShareCloses'], document, 'stock', detail);
      return <><p>{dashboard.data ? 'Dashboard visible' : 'Dashboard loading'}</p>{detail && <p>{inspector.loading ? 'Detail loading' : inspector.error}</p>}</>;
    }
    await act(async () => root.render(<Surface detail={false} />));
    await act(async () => root.render(<Surface detail />));
    expect(container.textContent).toContain('Dashboard visibleDetail loading');
    expect(repository.readMany).toHaveBeenCalledTimes(2);
    await act(async () => rejectDetail?.(new Error('Detail denied')));
    expect(container.textContent).toContain('Dashboard visibleDetail denied');
    expect(repository.readMany).toHaveBeenCalledTimes(2);
  });
  it('never renders a new route against the preceding route’s successful dependency set', async () => {
    const repository: Repository = {
      read: jest.fn(), save: jest.fn(), remove: jest.fn(), listUrl: key => key,
      readMany: jest.fn((lists: readonly ListKey[]) => Promise.resolve({ [lists[0]]: { items: [], readAt: '2026-12-02T10:00:00Z' } }))
    };
    function Surface({ identity }: { identity: string }): React.ReactElement {
      const list = identity === 'home' ? 'Depots' : 'EmployeeSamples';
      const state = useFresh(repository, [list], document, identity);
      if (state.data && !state.data[list]) throw new Error('A previous route generation escaped into this surface.');
      return <p>{state.loading ? 'Reading' : `${identity} verified`}</p>;
    }
    await act(async () => root.render(<Surface identity="home" />));
    expect(container.textContent).toBe('home verified');
    await act(async () => root.render(<Surface identity="hr" />));
    expect(container.textContent).toBe('hr verified');
    expect(repository.readMany).toHaveBeenCalledTimes(2);
  });
});
