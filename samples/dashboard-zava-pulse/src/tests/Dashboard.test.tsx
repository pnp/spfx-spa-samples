jest.mock('../components/Dashboard.module.scss', () => ({ dashboard: 'dashboard', viewport: 'viewport' }));
jest.mock('../assets/world.svg', () => 'world.svg');
jest.mock('../assets/pulse-white.svg', () => 'pulse.svg');
jest.mock('../assets/provisioning.gif', () => 'progress.gif');
jest.mock('../assets/provisioning.png', () => 'progress.png');

import * as React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import Dashboard from '../components/Dashboard';
import { calculate, sum } from '../application/model';
import { SharePointRepository } from '../application/SharePointRepository';
import { SharePointError, type IApplicationProps, type IHttpResult } from '../application/contracts';
import { listKeys, listTitle } from '../application/schema';
import { capitalGeometry } from '../application/chartGeometry';
import { MemorySharePointTransport } from './MemorySharePointTransport';
import { detailEvidence, evidence, evidenceScope, type IDetailRequest, type IDetailSelection } from '../components/ClosingBellView';

class DetailTransport extends MemorySharePointTransport {
  public readonly paths: string[] = [];
  private hold: Promise<void> | undefined;
  public pendingSignal: AbortSignal | undefined;

  public pauseValuations(): () => void {
    let release!: () => void;
    this.hold = new Promise<void>(resolve => { release = resolve; });
    return () => { this.hold = undefined; release(); };
  }

  public override async request<T>(path: string, options: RequestInit = {}): Promise<IHttpResult<T>> {
    this.paths.push(path);
    if (this.hold && path.includes("ZavaClosingBellValuations')/items")) {
      this.pendingSignal = options.signal || undefined;
      await this.hold;
    }
    return super.request<T>(path, options);
  }
}

describe('Closing Bell live-data application', () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { value: true, configurable: true });
    globalThis.ResizeObserver = class {
      public observe(): void {}
      public unobserve(): void {}
      public disconnect(): void {}
    };
    HTMLDialogElement.prototype.showModal = function (): void { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function (): void { this.removeAttribute('open'); };
    Object.defineProperty(globalThis.crypto, 'randomUUID', { configurable: true, value: () => `test-${Math.random()}` });
  });
  afterEach(() => { jest.restoreAllMocks(); });

  it('reconciles reference returns, capital, risk and regional cash transfers from list records', async () => {
    const data = await new SharePointRepository(new MemorySharePointTransport()).load();
    const held = calculate(data, false), capped = calculate(data, true);
    expect(held.returns).toBeCloseTo(6.2);
    expect(held.benchmarkReturn).toBeCloseTo(4.8);
    expect(held.excess).toBeCloseTo(140);
    expect(held.nav).toBe(258000000);
    expect(capped.totals[capped.cash]).toBe(7740000);
    expect(held.stress).toBeCloseTo(10836000);
    expect(capped.stress).toBeCloseTo(9675000);
    expect(held.liquidity).toBeCloseTo(82.96);
    expect(capped.liquidity).toBeCloseTo(83.38);
    expect(capped.sources).toEqual(held.sources);
    expect(sum(capped.totals)).toBe(capped.nav);
    expect(capped.pd).toEqual(held.pd);
    expect(held.winning).toBe(11);
  });

  it('force refresh bypasses version hints and rejects invalid data instead of fabricating a result', async () => {
    const transport = new MemorySharePointTransport(), repository = new SharePointRepository(transport);
    const before = calculate(await repository.load(), false);
    const portfolio = transport.lists.get(listTitle('Portfolios'))!;
    portfolio.items[0].StressShockPct = 10; portfolio.revision++;
    const after = calculate(await repository.load(undefined, true), false);
    expect(after.stress).toBeLessThan(before.stress);
    transport.lists.get(listTitle('Allocations'))!.items[0].WeightPct = 50;
    await expect(repository.load(undefined, true)).rejects.toThrow('total 100%');
  });

  it('does not reject stable item data because SharePoint background metadata changed', async () => {
    const transport = new MemorySharePointTransport();
    transport.metadataNoise = true;
    expect(calculate(await new SharePointRepository(transport).load(), false).nav).toBe(258000000);
  });

  it('retries when user item data changes during a read and returns the fresh values', async () => {
    class ChangingTransport extends MemorySharePointTransport {
      private changed = false;
      public override async request<T>(path: string, options: RequestInit = {}): Promise<IHttpResult<T>> {
        const result = await super.request<T>(path, options);
        if (!this.changed && path.indexOf("ZavaClosingBellValuations')/items") >= 0 && !options.method) {
          this.changed = true;
          const list = this.lists.get(listTitle('Valuations'))!;
          list.items[1].PortfolioIndex = 101.8; list.revision++;
        }
        return result;
      }
    }
    const data = await new SharePointRepository(new ChangingTransport()).load();
    expect(data.valuations[1].portfolio).toBe(101.8);
  });

  it('follows every SharePoint next-page link and never serves a cached success after a failed read', async () => {
    const transport = new MemorySharePointTransport();
    transport.pageSize = 7;
    const repository = new SharePointRepository(transport);
    const result = await repository.load();
    expect(result.valuations).toHaveLength(22);
    expect(result.allocations).toHaveLength(20);
    expect(result.valuations[21].date).toBe('2026-09-30');
    transport.failure = new SharePointError('Read access revoked', 403);
    await expect(repository.load(undefined, true)).rejects.toThrow('Read access revoked');
    expect(repository.cachedDetail('full')).toBeUndefined();
  });

  it('recomputes D3 ribbons and node widths when live allocation inputs change', async () => {
    const data = await new SharePointRepository(new MemorySharePointTransport()).load();
    const before = capitalGeometry(data, calculate(data, false));
    data.allocations[0].weight -= 4;
    data.allocations[1].weight += 4;
    const after = capitalGeometry(data, calculate(data, false));
    const key = `${data.regions[0].id}:${data.sleeves[0].id}`;
    expect(after.links.find(link => link.id === key)!.width).toBeLessThan(before.links.find(link => link.id === key)!.width);
    expect(after.links.find(link => link.id === key)!.path).not.toBe(before.links.find(link => link.id === key)!.path);
    expect(after.links.every(link => !/NaN|Infinity/.test(link.path))).toBe(true);
    expect(calculate(data, true).trim).toBe(0);
    expect(before.nodes.some(n => n.node.id === `sleeve:${data.sleeves[4].id}`)).toBe(false);
  });

  it('serializes missing-column creation before querying and seeding, preserving later edits without duplicate writes', async () => {
    const transport = new MemorySharePointTransport(false), repository = new SharePointRepository(transport);
    expect(await repository.inspect()).toMatchObject({ ready: false, canProvision: true, state: 'new' });
    expect(transport.writes).toBe(0);
    const progress: number[] = [];
    await repository.provision(p => progress.push(p.completed), new AbortController().signal);
    expect(await repository.inspect()).toMatchObject({ ready: true, canProvision: false, state: 'ready' });
    expect(listKeys.map(key => transport.lists.get(listTitle(key))!.items.length)).toEqual([1, 1, 22, 5, 4, 20, 1]);
    expect(progress[progress.length - 1]).toBeGreaterThan(100);
    const portfolio = transport.lists.get(listTitle('Portfolios'))!.items[0];
    portfolio.StressShockPct = 10;
    const writes = transport.writes;
    await repository.inspect(); await repository.load();
    expect(transport.writes).toBe(writes);
    expect(portfolio.StressShockPct).toBe(10);
  });

  it('does not interpret an unrelated field-query 400 as a missing column', async () => {
    const transport = new MemorySharePointTransport(false);
    transport.fieldReadFailure = new SharePointError('Invalid field query', 400);
    await expect(new SharePointRepository(transport).provision(() => undefined, new AbortController().signal))
      .rejects.toThrow('Invalid field query');
    expect(transport.lists.get(listTitle('Setup'))!.fields).toHaveLength(0);
    expect(transport.writes).toBe(1);
  });

  it('verifies created column metadata before inserting setup or sample records', async () => {
    const transport = new MemorySharePointTransport(false);
    transport.createdFieldTypeOverride = 'Number';
    await expect(new SharePointRepository(transport).provision(() => undefined, new AbortController().signal))
      .rejects.toThrow('AppKey is missing or incompatible');
    expect(transport.lists.get(listTitle('Setup'))!.items).toHaveLength(0);
    expect(transport.lists.size).toBe(1);
  });

  it('reconciles and retries only the known transient SharePoint schema conflict', async () => {
    const transport = new MemorySharePointTransport(false);
    transport.schemaConflicts = 2;
    const steps: string[] = [];
    await new SharePointRepository(transport).provision(p => steps.push(p.step), new AbortController().signal);
    expect(steps.some(step => step.indexOf('Retrying Setup.AppKey') >= 0)).toBe(true);
    expect(transport.lists.get(listTitle('Valuations'))!.items).toHaveLength(22);
  });

  it('surfaces unrelated field-creation server failures without repeating the write', async () => {
    const transport = new MemorySharePointTransport(false);
    transport.fieldCreateFailure = new SharePointError('Unexpected server failure', 500);
    await expect(new SharePointRepository(transport).provision(() => undefined, new AbortController().signal))
      .rejects.toThrow('Unexpected server failure');
    expect(transport.writes).toBe(2);
  });

  it('blocks setup without Manage Lists and surfaces REST errors', async () => {
    const transport = new MemorySharePointTransport(false);
    transport.manageLists = false;
    const repository = new SharePointRepository(transport);
    expect((await repository.inspect()).canProvision).toBe(false);
    await expect(repository.provision(() => undefined, new AbortController().signal)).rejects.toThrow('Manage Lists');
    expect(transport.writes).toBe(0);
    transport.failure = new SharePointError('Access denied', 403);
    await expect(repository.inspect()).rejects.toThrow('Access denied');
  });

  it('resumes a failed setup without overwriting existing seed keys', async () => {
    const transport = new MemorySharePointTransport(), repository = new SharePointRepository(transport);
    const setup = transport.lists.get(listTitle('Setup'))!.items[0];
    setup.State = 'Failed';
    transport.lists.get(listTitle('Sleeves'))!.items[1].Title = 'Edited industrials';
    transport.lists.get(listTitle('Valuations'))!.items.pop();
    await repository.provision(() => undefined, new AbortController().signal);
    expect(transport.lists.get(listTitle('Valuations'))!.items).toHaveLength(22);
    expect(transport.lists.get(listTitle('Sleeves'))!.items[1].Title).toBe('Edited industrials');
  });

  it('does not acquire an active setup lease or overwrite an incompatible schema', async () => {
    const transport = new MemorySharePointTransport();
    const setup = transport.lists.get(listTitle('Setup'))!.items[0];
    setup.State = 'Provisioning'; setup.LeaseExpires = new Date(Date.now() + 120000).toISOString();
    const repository = new SharePointRepository(transport);
    await expect(repository.provision(() => undefined, new AbortController().signal)).rejects.toThrow('another tab');
    setup.State = 'Ready';
    transport.lists.get(listTitle('Valuations'))!.fields.find(f => f.InternalName === 'PortfolioIndex')!.TypeAsString = 'Text';
    await expect(repository.inspect()).rejects.toThrow('incompatible');
  });

  it('meets cold, warm, unchanged, changed-list and force-refresh request budgets', async () => {
    let now = Date.now();
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    const transport = new MemorySharePointTransport(), repository = new SharePointRepository(transport);
    const data = await repository.load();
    expect(transport.requests).toHaveLength(8);
    const lastRead = data.readAt;
    transport.requests.splice(0);
    data.sleeves[0].name = 'Local copy';
    await repository.load();
    await repository.loadDetail('performance');
    expect(transport.requests).toHaveLength(0);
    const cached = repository.cachedDetail('full');
    if (cached?.scope !== 'full') throw new Error('Expected the verified dashboard projection.');
    expect(cached.data.sleeves[0].name).not.toBe('Local copy');
    now += 16000;
    const same = await repository.load();
    expect(transport.requests).toHaveLength(1);
    expect(same.readAt).toEqual(lastRead);
    transport.requests.splice(0);
    const list = transport.lists.get(listTitle('Portfolios'))!;
    list.items[0].StressShockPct = 10; list.revision++;
    now += 16000;
    expect(calculate(await repository.load(), false).stress).toBeLessThan(10836000);
    expect(transport.requests).toHaveLength(3);
    expect(transport.requests.filter(r => r.path.includes('/items')).map(r => r.path)).toEqual([expect.stringContaining("ZavaClosingBellPortfolios')/items")]);
    transport.requests.splice(0);
    await repository.load(undefined, true);
    expect(transport.requests).toHaveLength(8);
    expect(transport.requests.filter(r => r.path.includes('/items'))).toHaveLength(6);
  });

  it('uses item counts as well as timestamps and never silently reseeds a deleted row', async () => {
    let now = Date.now();
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    const transport = new MemorySharePointTransport(), repository = new SharePointRepository(transport);
    await repository.load();
    transport.requests.splice(0);
    transport.lists.get(listTitle('CapitalMovements'))!.items.pop();
    now += 16000;
    expect((await repository.load()).movements).toHaveLength(0);
    expect(transport.requests.filter(r => r.path.includes('/items'))).toHaveLength(1);
    expect(transport.writes).toBe(0);
  });

  it('rejects damaged setup and replaced parents without offering or running initial provisioning', async () => {
    const transport = new MemorySharePointTransport(), repository = new SharePointRepository(transport);
    transport.lists.delete(listTitle('Setup'));
    await expect(repository.inspect()).rejects.toThrow('business lists survive');
    await expect(repository.provision(() => undefined, new AbortController().signal)).rejects.toThrow('business lists survive');
    expect(transport.writes).toBe(0);
    const replaced = new MemorySharePointTransport();
    replaced.lists.get(listTitle('Regions'))!.id = 'replacement-guid';
    await expect(new SharePointRepository(replaced).inspect()).rejects.toThrow('setup manifest');
    expect(replaced.writes).toBe(0);
  });

  it('discards verified snapshots when required storage disappears, identity changes or access is revoked', async () => {
    let now = Date.now();
    jest.spyOn(Date, 'now').mockImplementation(() => now);
    for (const kind of ['missing', 'replaced', 'denied']) {
      const transport = new MemorySharePointTransport(), repository = new SharePointRepository(transport);
      await repository.inspect(); await repository.load();
      if (kind === 'missing') transport.lists.delete(listTitle('Valuations'));
      else if (kind === 'replaced') transport.lists.get(listTitle('Valuations'))!.id = 'replacement-guid';
      else transport.failure = new SharePointError('Read access revoked', 403);
      now += 16000;
      await expect(repository.load()).rejects.toThrow(kind === 'missing' ? 'cannot access' : kind === 'replaced' ? 'changed identity' : 'Read access revoked');
      expect(repository.cachedDetail('full')).toBeUndefined();
      expect(transport.writes).toBe(0);
    }
  });

  it('coalesces overlapping reads and prevents superseded requests from repopulating a cleared cache', async () => {
    const transport = new DetailTransport(), repository = new SharePointRepository(transport);
    const release = transport.pauseValuations();
    const controller = new AbortController();
    const first = repository.loadDetail('performance', controller.signal);
    const second = repository.loadDetail('performance', controller.signal);
    expect(second).toBe(first);
    repository.clear(); controller.abort(); release();
    await expect(first).rejects.toThrow(/cancel|abort/i);
    expect(repository.cachedDetail('performance')).toBeUndefined();
  });

  it('avoids per-seed existence probes on setup and preserves a Ready installation on resubmission', async () => {
    const transport = new MemorySharePointTransport(false), repository = new SharePointRepository(transport);
    await repository.provision(() => undefined, new AbortController().signal);
    expect(transport.requests.filter(r => r.path.includes("ZavaClosingBellValuations')/items") && r.path.includes('$filter=SeedKey'))).toHaveLength(0);
    expect(transport.requests.filter(r => r.path.includes('/fields?$filter=InternalName'))).toHaveLength(54);
    const writes = transport.writes;
    await expect(repository.provision(() => undefined, new AbortController().signal)).rejects.toThrow('already complete');
    expect(transport.writes).toBe(writes);
  });

  it('uses the server clock to reject a live setup lease despite an ahead-of-time client clock', async () => {
    const transport = new MemorySharePointTransport();
    const setup = transport.lists.get(listTitle('Setup'))!.items[0];
    setup.State = 'Provisioning'; setup.LeaseExpires = new Date(Date.now() + 120000).toISOString();
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 86400000);
    await expect(new SharePointRepository(transport).provision(() => undefined, new AbortController().signal)).rejects.toThrow('already running');
    expect(transport.writes).toBe(0);
  });

  async function mount(transport: MemorySharePointTransport, container: HTMLDivElement, layout?: IApplicationProps['layout']): Promise<Root> {
    const root = createRoot(container);
    await act(async () => { root.render(<Dashboard site={{ id: 'test', title: '<script>Site</script>', url: 'https://tenant.example/sites/demo' }} transport={transport} layout={layout} />); });
    return root;
  }

  it('renders warm routes and details without traffic, keeps transient failures visible, and clears denied data', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const transport = new MemorySharePointTransport(), root = await mount(transport, container);
    try {
      transport.requests.splice(0);
      await act(async () => { Array.from(container.querySelectorAll('button')).find(b => b.textContent === 'Decision lab')!.click(); });
      expect(container.textContent).toContain('Behind the lead');
      await act(async () => { Array.from(container.querySelectorAll('button')).find(b => b.textContent === 'Overview')!.click(); });
      await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Inspect The quarter in motion"]')!.click(); });
      expect(container.querySelectorAll('dialog tbody tr')).toHaveLength(22);
      await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Close dialog"]')!.click(); });
      expect(transport.requests).toHaveLength(0);
      const panel = container.querySelector('.exec-panel');
      jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 16000);
      transport.failure = new SharePointError('Temporary service outage', 503);
      await act(async () => { window.dispatchEvent(new Event('focus')); });
      expect(container.querySelector('.exec-panel')).toBe(panel);
      expect(panel?.closest('[hidden]')).toBeNull();
      expect(container.querySelector('.live-status')?.textContent).toBe('Showing older data');
      expect(container.querySelector('.refresh-note')?.textContent).toContain('Temporary service outage');
      transport.failure = new SharePointError('Access revoked', 403);
      await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Refresh SharePoint data"]')!.click(); });
      expect(container.querySelector('.exec-panel')).toBeNull();
      expect(container.querySelector('.score-tile')).toBeNull();
      expect(container.querySelector('.error-state')?.textContent).toContain('SharePoint access could not be verified');
      expect(container.querySelector('a[href$="RecycleBin.aspx"]')).not.toBeNull();
      expect(transport.writes).toBe(0);
    } finally { await act(async () => root.unmount()); container.remove(); }
  });

  it('uses one 60-second scheduler, coalesces focus triggers and forces all reads on explicit Refresh', async () => {
    jest.useFakeTimers();
    const container = document.createElement('div');
    document.body.append(container);
    const transport = new MemorySharePointTransport(), root = await mount(transport, container);
    try {
      transport.requests.splice(0);
      await act(async () => { jest.advanceTimersByTime(60000); });
      expect(transport.requests).toHaveLength(1);
      await act(async () => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); });
      expect(transport.requests).toHaveLength(1);
      transport.requests.splice(0);
      const panel = container.querySelector('.exec-panel');
      await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Refresh SharePoint data"]')!.click(); });
      expect(transport.requests.filter(r => r.path.includes('/items') && !r.path.includes('ZavaClosingBellSetup'))).toHaveLength(6);
      expect(transport.requests).toHaveLength(25);
      expect(transport.requests.some(r => r.path.includes('/fields'))).toBe(true);
      expect(container.querySelector('.exec-panel')).toBe(panel);
      await act(async () => { root.unmount(); });
      transport.requests.splice(0);
      jest.advanceTimersByTime(120000);
      expect(transport.requests).toHaveLength(0);
    } finally { container.remove(); jest.useRealTimers(); }
  });

  it('offers restore-first recovery instead of first-use setup when the setup list disappears', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const transport = new MemorySharePointTransport();
    transport.lists.delete(listTitle('Setup'));
    const root = await mount(transport, container);
    try {
      expect(container.textContent).toContain('business lists survive');
      expect(container.querySelector('.start-button')).toBeNull();
      expect(container.querySelector('.exec-panel')).toBeNull();
      expect(container.querySelectorAll('.recovery-actions a')).toHaveLength(2);
      expect(transport.writes).toBe(0);
    } finally { await act(async () => root.unmount()); container.remove(); }
  });

  it('reads only a detail calculation dependency set and preserves the exact evidence', async () => {
    const transport = new DetailTransport(), repository = new SharePointRepository(transport);
    const data = await repository.load();
    const selection: IDetailSelection = { view: 'overview', capped: true, mode: 'growth', mark: 12, sector: 0, trace: '',
      selectedDate: data.valuations[12].date, selectedSectorId: data.sleeves[0].id };
    const report = evidence(data, calculate(data, true), selection);
    const cases: { request: IDetailRequest; lists: string[] }[] = [
      { request: { kind: 'panel', index: 0 }, lists: ['Portfolios', 'Valuations'] },
      { request: { kind: 'panel', index: 5 }, lists: ['CapitalMovements', 'Portfolios', 'Valuations'] },
      { request: { kind: 'panel', index: 4 }, lists: ['Portfolios', 'Sleeves', 'Valuations'] }
    ];
    for (const { request, lists } of cases) {
      transport.paths.splice(0);
      const result = await repository.loadDetail(evidenceScope(request), undefined, true);
      expect(detailEvidence(result, request, selection)).toEqual(report.panels[request.index]);
      expect(Array.from(new Set(transport.paths.filter(path => path.includes('/items')).map(path => /getbytitle\('ZavaClosingBell([^']+)'\)/.exec(path)?.[1]))).sort()).toEqual(lists);
    }
    transport.lists.get(listTitle('Allocations'))!.items[0].WeightPct = 50;
    const result = await repository.loadDetail('performance', undefined, true);
    expect(detailEvidence(result, { kind: 'metric', index: 1 }, selection)).toEqual(report.metrics[1]);
    expect(transport.writes).toBe(0);
  });

  it('keeps the dashboard visible during detail reads, focuses detail refreshes and cancels closed requests', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const transport = new DetailTransport(), root = await mount(transport, container);
    try {
      const panel = container.querySelector('.exec-panel')!;
      const trigger = container.querySelector<HTMLButtonElement>('[aria-label="Inspect The quarter in motion"]')!;
      jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 16000);
      transport.lists.get(listTitle('Valuations'))!.revision++;
      const release = transport.pauseValuations();
      transport.paths.splice(0);
      await act(async () => { trigger.focus(); trigger.click(); });
      expect(container.querySelector('main')?.getAttribute('aria-busy')).toBe('false');
      expect(panel.closest('[hidden]')).toBeNull();
      expect(container.querySelector('dialog [role="status"]')?.textContent).toContain('this view');
      expect(container.querySelectorAll('dialog tbody tr')).toHaveLength(22);
      const firstSignal = transport.pendingSignal!;
      await act(async () => { window.dispatchEvent(new Event('focus')); });
      expect(firstSignal.aborted).toBe(false);
      const pendingSignal = transport.pendingSignal!;
      await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Close dialog"]')!.click(); });
      expect(pendingSignal.aborted).toBe(true);
      await act(async () => { release(); });
      expect(container.querySelector('dialog')).toBeNull();
      expect(container.querySelector('.exec-panel')).toBe(panel);
      expect(Array.from(new Set(transport.paths.filter(path => path.includes('/items')).map(path => /getbytitle\('ZavaClosingBell([^']+)'\)/.exec(path)?.[1]))).sort())
        .toEqual(['Valuations']);
      const valuations = transport.lists.get(listTitle('Valuations'))!;
      valuations.items[12].PortfolioIndex = 102.4; valuations.revision++;
      await act(async () => { trigger.click(); });
      expect(container.querySelector('dialog')?.textContent).toContain('102.40');
      expect(panel.textContent).toContain('101.40');
      expect(panel.closest('[hidden]')).toBeNull();
      expect(transport.writes).toBe(0);
    } finally { await act(async () => root.unmount()); container.remove(); }
  });

  it('contains detail failures and retry inside the dialog without changing dashboard status or data', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const transport = new DetailTransport(), root = await mount(transport, container);
    try {
      const panel = container.querySelector('.exec-panel');
      jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 16000);
      transport.failure = new SharePointError('Detail temporarily unavailable', 503);
      await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Inspect The quarter in motion"]')!.click(); });
      expect(container.querySelector('dialog [role="alert"]')?.textContent).toContain('Detail temporarily unavailable');
      expect(container.querySelector('main [role="alert"]')).toBeNull();
      expect(container.querySelector('.live-status')?.textContent).toBe('Live SharePoint data');
      expect(container.querySelector('.exec-panel')).toBe(panel);
      expect(panel?.closest('[hidden]')).toBeNull();
      transport.failure = undefined;
      await act(async () => { Array.from(container.querySelectorAll('dialog button')).find(button => button.textContent === 'Retry detail')!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
      expect(container.querySelectorAll('dialog tbody tr')).toHaveLength(22);
      expect(container.querySelectorAll('dialog .source-list a')).toHaveLength(2);
      expect(container.querySelector('.score-tile strong')?.textContent).toBe('$258.0m');
    } finally { await act(async () => root.unmount()); container.remove(); }
  });

  it('renders independent React hosts, preserves theme/scenario state and opens exact live evidence', async () => {
    const a = document.createElement('div'), b = document.createElement('div');
    document.body.append(a, b);
    const transport = new MemorySharePointTransport();
    const roots = [await mount(transport, a, 'viewport'), await mount(transport, b)];
    try {
      expect(a.querySelector('.viewport')).not.toBeNull();
      expect(b.querySelector('.viewport')).toBeNull();
      expect(a.querySelectorAll('.exec-panel')).toHaveLength(7);
      expect(a.querySelector('script')).toBeNull();
      await act(async () => { a.querySelector<HTMLButtonElement>('[aria-label="Switch to light mode"]')!.click(); });
      expect(a.querySelector('[data-theme="light"]')).not.toBeNull();
      expect(b.querySelector('[data-theme="dark"]')).not.toBeNull();
      await act(async () => { Array.from(a.querySelectorAll('button')).find(button => button.textContent === 'Cap sector at 25%')!.click(); });
      expect(a.textContent).toContain('$7.74m');
      expect(b.textContent).toContain('$0.00m');
      const reads = transport.reads;
      await act(async () => { a.querySelector<HTMLButtonElement>('[aria-label="Inspect Where capital flows"]')!.click(); });
      expect(transport.reads).toBe(reads);
      expect(a.querySelector('dialog')?.textContent).toContain('258.00');
      await act(async () => {
        a.querySelector<HTMLButtonElement>('[aria-label="Close dialog"]')!
          .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      });
      expect(a.querySelector('dialog')).toBeNull();
      await act(async () => { a.querySelector<HTMLButtonElement>('[aria-label="Trace Cash, $7.74m"]')!.click(); });
      expect(a.querySelectorAll('.capital-band.is-muted').length).toBeGreaterThan(0);
      const allocations = transport.lists.get(listTitle('Allocations'))!;
      allocations.items[0].WeightPct = 12; allocations.items[1].WeightPct = 14; allocations.revision++;
      await act(async () => { a.querySelector<HTMLButtonElement>('[aria-label="Refresh SharePoint data"]')!.click(); });
      expect(a.querySelector('[aria-label="Trace Cash, $7.74m"]')).toBeNull();
      expect(a.querySelectorAll('.capital-band.is-muted')).toHaveLength(0);
    } finally {
      await act(async () => { roots.forEach(root => root.unmount()); });
      a.remove(); b.remove();
    }
  });
});
