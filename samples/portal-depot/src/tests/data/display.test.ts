import { ListKey, Repository } from '../../core/contracts';
import { forDisplay } from '../../data/display';
import { createRepository } from '../../data/repository';
import { OWNERSHIP_MARKER, schemaFor } from '../../data/schema';
import { response, ScriptTransport, WEB } from './support';

function fixture(): { source: Repository; load: (lists: ListKey[]) => Promise<unknown>; revisions: Map<ListKey, string>; reads: ListKey[]; checks: jest.Mock } {
  const revisions = new Map<ListKey, string>([['Articles', '1'], ['Events', '1']]);
  const reads: ListKey[] = [];
  const checks = jest.fn(async () => new Map(revisions));
  const source = forDisplay({
    versions: checks, readMany: jest.fn(), save: jest.fn(), remove: jest.fn(), listUrl: key => key,
    read: async list => { reads.push(list); return { items: [], readAt: new Date().toISOString() }; }
  });
  const load = (lists: ListKey[]): Promise<unknown> => source.display!.load(lists, new AbortController().signal);
  return { source, load, revisions, reads, checks };
}
describe('mounted display snapshots', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });
  it('shares warm routes, checks once when unchanged and fetches only the changed list', async () => {
    const { source, load, revisions, reads, checks } = fixture();
    await Promise.all([load(['Articles', 'Events']), load(['Events', 'Articles'])]);
    expect(checks).toHaveBeenCalledTimes(2);
    expect(reads).toEqual(['Articles', 'Events']);
    await load(['Articles']);
    expect(checks).toHaveBeenCalledTimes(2);
    jest.advanceTimersByTime(15000);
    await load(['Articles', 'Events']);
    expect(checks).toHaveBeenCalledTimes(3);
    expect(reads).toHaveLength(2);
    revisions.set('Events', '2');
    jest.advanceTimersByTime(60000);
    await load(['Articles', 'Events']);
    expect(reads).toEqual(['Articles', 'Events', 'Events']);
    source.display!.invalidate();
    await load(['Articles', 'Events']);
    expect(reads.slice(3)).toEqual(['Articles', 'Events']);
    expect(fixture().source.display!.peek(['Articles'])).toBeUndefined();
  });
  it('invalidates a write even with identical hints and retries a racing version change', async () => {
    const { source, load, reads, checks } = fixture();
    await load(['Articles', 'Events']);
    await source.save('Articles', 'key', 'Title', {});
    checks.mockResolvedValueOnce(new Map([['Articles', 'older'], ['Events', '1']]));
    await load(['Articles', 'Events']);
    expect(reads).toEqual(['Articles', 'Events', 'Articles', 'Articles']);
  });
  it('uses a single GUID-filtered SharePoint collection, checks item counts and evicts inaccessible records', async () => {
    const lists: ListKey[] = ['Articles', 'Events'];
    const ids = new Map(lists.map((list, index) => [list, `00000000-0000-4000-8000-00000000000${index}`]));
    let count = 0, missing = false;
    const transport = new ScriptTransport(url => {
      if (!url.includes('/web/lists?')) return response({ value: [] });
      expect(url).toContain(`$filter=Id eq guid'${ids.get('Articles')}' or Id eq guid'${ids.get('Events')}'`);
      return response({ value: lists.filter(key => !missing || key !== 'Events').map(key => ({
        Id: ids.get(key), Description: OWNERSHIP_MARKER, RootFolder: { ServerRelativeUrl: `/sites/dispatch/subweb/${schemaFor(key).url}` },
        ReadSecurity: 1, WriteSecurity: 1, LastItemUserModifiedDate: 'stable', ItemCount: key === 'Articles' ? count : 0
      })) });
    });
    const repo = createRepository(transport, WEB);
    repo.bindLists?.(ids);
    const display = forDisplay(repo).display!;
    const read = (): Promise<unknown> => display.load(lists, new AbortController().signal);
    await read();
    count++;
    jest.advanceTimersByTime(60000);
    await read();
    expect(transport.calls.filter(call => call.url.includes('/items?'))).toHaveLength(3);
    missing = true;
    jest.advanceTimersByTime(60000);
    await expect(read()).rejects.toThrow('missing or inaccessible');
    expect(display.peek(['Articles'])).toBeUndefined();
  });
});
