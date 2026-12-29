import type {
  ApplicationServices, Item, ItemValues, ListKey, ReadResult, Repository, SetupProgress, WebIdentity
} from '../src/core/contracts';
import { validateRelationships, validateValues } from '../src/data/validation';

export const fixtureNotice = 'DEPOT_UX_FIXTURE_ONLY';
export type PreviewData = Readonly<Partial<Record<ListKey, readonly Item[]>>>;

const ownLists: readonly ListKey[] = [
  'HandoverMatches', 'EquipmentIssues', 'UserPreferences', 'UserSelections',
  'LeavePlans', 'HelpNotes', 'PreparedSlips'
];

export interface PreviewController {
  readonly services: ApplicationServices;
  failNextRead(): void;
  changeLatestClose(): void;
}

export function createPreviewServices(
  initial: PreviewData,
  user: WebIdentity,
  needsSetup: boolean
): PreviewController {
  const rows = new Map<ListKey, Item[]>();
  const revisions = new Map<ListKey, number>();
  let ready = !needsSetup;
  let empty = false;
  let failRead = false;
  const populate = (): void => {
    for (const list of Object.keys(initial) as ListKey[]) {
      rows.set(list, (initial[list] || []).map(item => ({ ...item, values: { ...item.values } })));
      revisions.set(list, 1);
    }
  };
  if (ready) populate();
  const authorize = (list: ListKey): void => {
    if (!user.canAddItems || !ownLists.includes(list)) throw new Error('This fixture account cannot write these records.');
  };
  const assertActive = (signal?: AbortSignal): void => {
    if (signal?.aborted) throw new DOMException('The read was cancelled.', 'AbortError');
    if (!ready) throw new Error('The isolated preview has not completed its setup scenario.');
    if (failRead) {
      failRead = false;
      throw new Error('Injected preview read failure. No SharePoint request was made. Retry to recover.');
    }
  };
  const repository: Repository = {
    async versions(lists, signal) {
      assertActive(signal);
      return new Map(lists.map(list => [list, `${revisions.get(list)}:${rows.get(list)?.length}`]));
    },
    async read(list, signal): Promise<ReadResult> {
      assertActive(signal);
      return {
        items: (rows.get(list) || []).filter(item => !ownLists.includes(list) || item.authorId === user.userId),
        readAt: new Date().toISOString()
      };
    },
    async readMany(lists, signal) {
      const results: Partial<Record<ListKey, ReadResult>> = {};
      await Promise.all(lists.map(async list => { results[list] = await repository.read(list, signal); }));
      validateRelationships(results);
      return results;
    },
    async save(list, key, title, values: ItemValues, existing) {
      authorize(list);
      const items = rows.get(list) || [];
      const current = items.find(item => item.key === key);
      if (current && current.authorId !== user.userId) throw new Error('This fixture record belongs to another author.');
      if (existing && (!current || current.etag !== existing.etag)) throw new Error('The record changed. Refresh and retry.');
      const validated = validateValues(list, { ...current?.values, ...values }, user.timeZone);
      const revision = (revisions.get(list) || 0) + 1;
      const item: Item = {
        id: current?.id || Math.max(0, ...items.map(row => row.id)) + 1,
        key, title, values: validated, authorId: user.userId,
        modified: new Date().toISOString(), etag: `"${revision}"`
      };
      const proposed = [...items.filter(row => row.key !== key), item];
      const related: Partial<Record<ListKey, ReadResult>> = {};
      for (const [key, values] of rows) related[key] = { items: values, readAt: item.modified };
      related[list] = { items: proposed, readAt: item.modified };
      validateRelationships(related);
      rows.set(list, proposed);
      revisions.set(list, revision);
      return item;
    },
    async remove(list, item) {
      authorize(list);
      const current = rows.get(list)?.find(row => row.id === item.id);
      if (!current || current.authorId !== user.userId || current.etag !== item.etag) {
        throw new Error('The record changed or is not owned by this fixture user.');
      }
      rows.set(list, (rows.get(list) || []).filter(row => row.id !== item.id));
    },
    listUrl(list) {
      return `#data?list=${encodeURIComponent(list)}`;
    }
  };
  return {
    services: {
      web: user,
      repository,
      provisioning: {
        async inspect() {
          if (empty) return { state: 'empty', stage: 'Empty fixture workspace', completed: 1, total: 1, canGenerate: user.canManageLists };
          return {
            state: ready ? 'ready' : user.canManageLists ? 'consent' : 'blocked',
            stage: ready ? 'Isolated fixture data ready' : 'Review the fixture setup scenario',
            completed: ready ? 1 : 0, total: 1,
            message: 'UX fixtures only. This scenario does not create SharePoint lists.'
          };
        },
        async start(onProgress, signal, samples = false) {
          if (!user.canManageLists) throw new Error('This fixture user cannot run setup.');
          if (signal?.aborted) throw new DOMException('Setup cancelled.', 'AbortError');
          const progress: SetupProgress = {
            state: 'running', stage: 'Loading isolated UX fixtures (not SharePoint)',
            completed: 0, total: Object.keys(initial).length
          };
          onProgress(progress);
          empty = !samples;
          if (empty) return;
          populate();
          ready = true;
          onProgress({ ...progress, state: 'ready', stage: 'Isolated fixtures loaded', completed: progress.total });
        }
      }
    },
    failNextRead() { failRead = true; },
    changeLatestClose() {
      const closes = rows.get('ShareCloses') || [];
      const latest = [...closes].sort((a, b) => String(b.values.CloseDate).localeCompare(String(a.values.CloseDate)))[0];
      if (!latest || typeof latest.values.ClosePrice !== 'number') throw new Error('The treasury fixture is unavailable.');
      const changedPrice = latest.values.ClosePrice + 1;
      revisions.set('ShareCloses', (revisions.get('ShareCloses') || 0) + 1);
      rows.set('ShareCloses', closes.map(row => row === latest
        ? { ...row, values: { ...row.values, ClosePrice: changedPrice }, modified: new Date().toISOString() }
        : row));
    }
  };
}
