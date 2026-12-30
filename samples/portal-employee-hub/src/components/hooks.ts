import * as React from 'react';
import type { ListName, Records } from '../data/model';
import { errorMessage } from '../data/model';
import { type Repository, type Snapshot, unavailable } from '../data/repository';

export const RecoveryContext = React.createContext<((message: string) => void) | undefined>(undefined);
export function useRead(repo: Repository, lists: ListName[], trigger: string | number, doc: Document, enabled = true, detailId?: number): {
  data?: Records; at?: Date; checked?: Date; busy: boolean; error?: string; refresh: () => void;
} {
  const recover = React.useContext(RecoveryContext);
  const [version, bump] = React.useReducer((n: number) => n + 1, 0);
  const dependencies = lists.join(','), key = JSON.stringify([dependencies, trigger]);
  const [state, set] = React.useState<{ key: string; busy: boolean; snapshot?: Snapshot; error?: string }>({ key, busy: true });
  React.useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const scope = dependencies.split(',') as ListName[], view = doc.defaultView;
    const task = { running: false };
    const load = async (initial: boolean): Promise<void> => {
      const cached = repo.cached(scope);
      if (task.running || controller.signal.aborted) return;
      if (!initial && (doc.hidden || view?.navigator.onLine === false || (cached?.checked && Date.now() - cached.checked.getTime() < 15000))) return;
      task.running = true;
      set(old => ({ key, busy: true, snapshot: old.key === key ? old.snapshot : cached }));
      try {
        let snapshot = await repo.read(scope, controller.signal);
        if (detailId !== undefined) {
          const list = scope[0];
          const rows = await repo.items(list, `Id eq ${detailId}`, controller.signal);
          snapshot = { ...snapshot, at: new Date(), data: { ...snapshot.data, [list]: rows } };
        }
        if (!controller.signal.aborted) set({ key, busy: false, snapshot });
      } catch (error) {
        if (controller.signal.aborted) return;
        if (unavailable(error)) { repo.invalidate(); recover?.(errorMessage(error)); }
        else if (error instanceof DOMException && error.name === 'AbortError') bump();
        else set(old => ({ ...old, busy: false, error: errorMessage(error) }));
      } finally { task.running = false; }
    };
    const refresh = (): void => { void load(false); };
    void load(true);
    const timer = view?.setInterval(refresh, 60000);
    view?.addEventListener('focus', refresh);
    view?.addEventListener('online', refresh);
    doc.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort(); view?.clearInterval(timer);
      view?.removeEventListener('focus', refresh); view?.removeEventListener('online', refresh);
      doc.removeEventListener('visibilitychange', refresh);
    };
  }, [repo, dependencies, key, version, enabled, doc, detailId, recover]);
  const current = state.key === key;
  const snapshot = current ? state.snapshot : repo.cached(lists);
  return { ...snapshot, busy: !current || state.busy, error: current ? state.error : undefined, refresh: bump };
}
export function useClock(doc: Document): Date {
  const [now, set] = React.useState(() => new Date());
  React.useEffect(() => {
    const update = (): void => set(new Date());
    const timer = setInterval(update, 30000); doc.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); doc.removeEventListener('visibilitychange', update); };
  }, [doc]);
  return now;
}
