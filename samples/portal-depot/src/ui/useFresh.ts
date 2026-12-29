import * as React from 'react';
import { ListKey, Repository } from '../core/contracts';
import { errorMessage, Records } from './domain';
import { accessLost } from '../data/display';

export interface FreshState {
  readonly data?: Records;
  readonly loading: boolean;
  readonly error?: string;
  readonly readAt?: string;
  readonly checkedAt?: string;
  readonly checking?: boolean;
  readonly lost?: boolean;
  readonly refresh: () => void;
}
export function useFresh(repository: Repository, lists: readonly ListKey[], ownerDocument: Document, identity: string, enabled = true, focusEnabled = true): FreshState {
  const [generation, setGeneration] = React.useState(0);
  const key = lists.join('|');
  const requestKey = `${identity}|${key}|${enabled ? 'active' : 'inactive'}`;
  const [state, setState] = React.useState<Omit<FreshState, 'refresh'> & { requestKey: string; repository: Repository }>({ loading: enabled, requestKey, repository });
  const refresh = React.useCallback((): void => setGeneration(value => value + 1), []);
  React.useEffect(() => {
    if (!enabled) { setState({ loading: false, requestKey, repository }); return; }
    const controller = new AbortController();
    let current = true;
    const scope = key.split('|') as ListKey[];
    setState(old => repository.display && old.repository === repository && old.requestKey === requestKey && old.data
      ? { ...old, checking: true } : { loading: true, requestKey, repository });
    const read = repository.display ? repository.display.load(scope, controller.signal) : repository.readMany(scope, controller.signal);
    read.then(data => {
      if (current) {
        const times = Object.values(data).map(result => result?.readAt || '').sort();
        setState({ loading: false, data, readAt: times[times.length - 1], checkedAt: data[scope[0]]?.checkedAt, requestKey, repository });
      }
    }).catch((error: unknown) => {
      if (current) setState(old => ({
        ...(!accessLost(error) && old.requestKey === requestKey && old.repository === repository ? old : {}),
        loading: false, checking: false, lost: accessLost(error), error: errorMessage(error), requestKey, repository
      }));
    });
    return () => { current = false; controller.abort(); };
  }, [repository, key, requestKey, enabled, generation]);
  React.useEffect(() => {
    if (!enabled || !focusEnabled) return;
    const view = ownerDocument.defaultView;
    let queued = false, active = true;
    const trigger = (): void => {
      if (ownerDocument.visibilityState === 'hidden' || view?.navigator.onLine === false || queued || state.checking || state.loading) return;
      queued = true;
      Promise.resolve().then(() => { queued = false; if (active) refresh(); }).catch(() => undefined);
    };
    const unsubscribe = repository.display?.schedule(ownerDocument, trigger);
    return () => { active = false; unsubscribe?.(); };
  }, [repository, ownerDocument, enabled, focusEnabled, refresh, state.loading, state.checking]);
  if (!enabled) return { loading: false, refresh };
  if (state.requestKey !== requestKey || state.repository !== repository || state.loading) {
    const data = repository.display?.peek(lists);
    return { loading: !data, data, refresh };
  }
  return { ...state, refresh };
}
