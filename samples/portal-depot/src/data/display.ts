import { DisplayReads, ListKey, ReadResult, Repository, Snapshot } from '../core/contracts';
import { abort, SharePointError } from './api';
import { validateRelationships } from './validation';

interface Entry { version: string; result: ReadResult; checked: number }

export function accessLost(error: unknown): boolean {
  return error instanceof SharePointError && [401, 403, 404, 409].includes(error.status);
}

// Only whole, author-filtered display reads participate. Save guards and setup always
// use the underlying repository directly, never a cached ETag or a cached lease.
export function forDisplay(source: Repository): Repository {
  const versions = source.versions;
  if (!versions) return source;
  const entries = new Map<ListKey, Entry>();
  let revision = 0;
  const invalidate = (list?: ListKey): void => {
    revision++;
    if (list) entries.delete(list); else entries.clear();
  };
  const peek = (lists: readonly ListKey[]): Snapshot | undefined => {
    const data: Partial<Record<ListKey, ReadResult>> = {};
    for (const list of lists) {
      const entry = entries.get(list);
      if (!entry) return undefined;
      data[list] = entry.result;
    }
    // Separate scopes may have been checked at different times. Never render
    // their combination until a grouped read confirms it is consistent.
    try { validateRelationships(data); }
    catch { return undefined; }
    return data;
  };
  const check = async (lists: readonly ListKey[], signal: AbortSignal): Promise<Snapshot> => {
    for (let attempt = 0; attempt < 3; attempt++) {
      abort(signal);
      const start = revision;
      const before = await versions(lists, signal);
      const changed = lists.filter(list => !entries.has(list) || entries.get(list)?.version !== before.get(list));
      const data: Partial<Record<ListKey, ReadResult>> = {};
      for (let i = 0; i < changed.length; i += 4) {
        await Promise.all(changed.slice(i, i + 4).map(async list => {
          const result = await source.read(list, signal);
          data[list] = Object.freeze({ ...result, items: Object.freeze(result.items.map(item =>
            Object.freeze({ ...item, values: Object.freeze({ ...item.values }) }))) });
        }));
      }
      const after = changed.length ? await versions(lists, signal) : before;
      abort(signal);
      if (revision !== start || lists.some(list => before.get(list) !== after.get(list))) continue;
      const checked = Date.now(), checkedAt = new Date(checked).toISOString();
      for (const list of lists) {
        const result = data[list] || entries.get(list)?.result;
        if (!result || !after.has(list)) throw new SharePointError(404, `${list}: inaccessible. Check permissions or restore the original list.`);
        data[list] = Object.freeze({ ...result, checkedAt });
      }
      validateRelationships(data);
      for (const list of lists) {
        const result = data[list], version = after.get(list);
        if (result && version && list !== 'Setup') entries.set(list, { result, version, checked });
      }
      if (changed.length) revision++;
      return data;
    }
    throw new Error('Source records keep changing. Retry to read a consistent edition.');
  };
  const pending = new Map<string, { signal: AbortSignal; promise: Promise<Snapshot> }>();
  const listeners = new Set<() => void>();
  let stop: (() => void) | undefined;
  const display: DisplayReads = {
    peek, invalidate,
    schedule: (doc, trigger) => {
      listeners.add(trigger);
      if (!stop) {
        const view = doc.defaultView;
        const notify = (): void => listeners.forEach(listener => listener());
        const timer = view?.setInterval(notify, 60000);
        view?.addEventListener('focus', notify);
        view?.addEventListener('online', notify);
        doc.addEventListener('visibilitychange', notify);
        stop = () => {
          view?.clearInterval(timer);
          view?.removeEventListener('focus', notify);
          view?.removeEventListener('online', notify);
          doc.removeEventListener('visibilitychange', notify);
        };
      }
      return () => {
        listeners.delete(trigger);
        if (!listeners.size) { stop?.(); stop = undefined; }
      };
    },
    load: async (lists, signal) => {
      abort(signal);
      const cached = peek(lists);
      if (cached && lists.every(list => Date.now() - (entries.get(list)?.checked || 0) < 15000)) return cached;
      const key = [...lists].sort().join('|');
      const current = pending.get(key);
      if (current && !current.signal.aborted) return current.promise;
      const promise = check(lists, signal).catch((error: unknown) => {
        if (accessLost(error)) invalidate();
        throw error;
      }).finally(() => {
        if (pending.get(key)?.signal === signal) pending.delete(key);
      });
      pending.set(key, { signal, promise });
      return promise;
    }
  };
  return {
    ...source, display,
    save: async (list, ...args) => {
      invalidate(list);
      try { return await source.save(list, ...args); }
      finally { invalidate(list); }
    },
    remove: async (list, item) => {
      invalidate(list);
      try { await source.remove(list, item); }
      finally { invalidate(list); }
    }
  };
}
