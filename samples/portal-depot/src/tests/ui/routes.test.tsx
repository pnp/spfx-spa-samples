jest.mock('d3-scale', () => ({
  scaleLinear: () => {
    const scale = (value: number): number => value;
    scale.domain = (): typeof scale => scale;
    scale.range = (): typeof scale => scale;
    return scale;
  }
}));
jest.mock('d3-shape', () => ({
  line: () => {
    const generator = (): string => 'M0,0L1,1';
    generator.x = (): typeof generator => generator;
    generator.y = (): typeof generator => generator;
    return generator;
  }
}));

import * as React from 'react';
import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { ApplicationServices, FieldValue, Item, ListKey, ReadResult, text } from '../../core/contracts';
import { createSeeds } from '../../data/seeds';
import { Records, rows } from '../../ui/domain';
import { allLists, routeLists } from '../../ui/routes';
import Dashboard from '../../components/Dashboard';
import { Articles, Dining, Tools, Treasury } from '../../components/Editorial';
import { Employee } from '../../components/Employee';
import { Equipment, Events, Manual, Network, Notice, Receipt, ReturnControl, Rota } from '../../components/Operations';
import { articleRoute, Desk, DeskContext } from '../../components/shared';
import { Definitions, Directory, Help, Profile, Search } from '../../components/Utilities';

const seeds = createSeeds('Europe/London');
const ids = new Map(seeds.map((seed, index) => [`${seed.list}/${seed.key}`, index + 1]));
const fixture: Partial<Record<ListKey, ReadResult>> = {};
allLists.forEach(list => {
  const items: Item[] = seeds.filter(seed => seed.list === list).map(seed => {
    const values: Record<string, FieldValue> = {};
    Object.entries(seed.values).forEach(([field, value]) => {
      values[field] = typeof value === 'object' && value !== null ? ids.get(`${value.list}/${value.key}`) || 0 : value;
    });
    return { id: ids.get(`${list}/${seed.key}`) || 0, key: seed.key, title: seed.title, values, authorId: 1, modified: '2026-12-02T06:00:00Z', etag: '"1"' };
  });
  fixture[list] = { items, readAt: '2026-12-02T10:00:00Z' };
});
fixture.Setup = { items: [{ id: 1, key: 'coordinator', title: 'Ready fixture', values: { EntryKind: 'Coordinator', SchemaVersion: 1, SeedVersion: 1, State: 'Ready' }, authorId: 1, modified: '2026-12-02T06:00:00Z', etag: '"1"' }], readAt: '2026-12-02T10:00:00Z' };
const services: ApplicationServices = {
  web: { id: 'fixture', title: 'Isolated UI test', url: 'https://example.test/sites/depot', userId: 7, userName: 'Test Colleague', canAddItems: true, canManageLists: true, timeZone: 'Europe/London' },
  repository: { read: jest.fn(), readMany: jest.fn(), save: jest.fn(), remove: jest.fn(), listUrl: key => `https://example.test/Lists/${key}` },
  provisioning: { inspect: jest.fn(), start: jest.fn() }
};
const routes: readonly (readonly [string, () => React.ReactElement])[] = [
  ['home', Dashboard], ['company', Network], ['depots', Network], ['manual', Manual], ['returns', Manual], ['slip-north', Manual],
  ['handover', Articles], ['rota', Rota], ['notice', Notice], ['yard-bulletin', Notice], ['equipment', Equipment],
  ['return-control', ReturnControl], ['my-tools', Tools], ['newsroom', Articles], ['news-reports', Articles], ['news-bulletins', Articles], ['ceo-letter', Articles],
  ['events', Events], ['events-week-one', Events], ['events-week-two', Events], ['events-later', Events], ['lunch', Dining],
  ['hr', Employee], ['leave', Employee], ['pay-benefits', Employee], ['my-pay', Employee], ['share-price', Treasury],
  ['people', Directory], ['person-1', Directory], ['person-2', Directory], ['help', Help], ['desk-1', Help], ['desk-2', Help], ['profile', Profile], ['preferences', Profile], ['search', Search], ['data', Definitions],
  ...rows(fixture, 'Articles').filter(item => ['Feature', 'Bulletin'].indexOf(text(item, 'Kind')) >= 0).map(item => [`news-${item.key}`, Articles] as const),
  ...rows(fixture, 'Events').map(item => [item.key, Events] as const),
  ...rows(fixture, 'ReturnExceptions').map(item => [`match-${text(item, 'CaseLabel').toLowerCase()}`, Receipt] as const)
];
describe('retained depot route surfaces', () => {
  let container: HTMLDivElement, root: Root;
  beforeAll(() => { Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { configurable: true, value: true }); });
  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(async () => { await act(async () => root.unmount()); container.remove(); });
  it('finds an article through its section text, not just its card metadata', async () => {
    const section = rows(fixture, 'ArticleSections')[0];
    const article = rows(fixture, 'Articles').find(item => item.id === section.values.Article);
    if (!article) throw new Error('The explicit article fixture is incomplete.');
    const data: Records = {
      ...fixture,
      ArticleSections: {
        items: [{ ...section, values: { ...section.values, Body: 'quartz-only searchable editorial detail' } }],
        readAt: '2026-12-02T10:00:00Z'
      }
    };
    const context: DeskContext = {
      data, depot: rows(data, 'Depots')[0], settings: rows(data, 'Settings')[0], services,
      ownerDocument: document, route: 'search', query: 'quartz-only', busy: false,
      go: jest.fn(), run: jest.fn(), selection: jest.fn(), isSelected: () => false,
      prepare: jest.fn(), inspect: jest.fn(), refresh: jest.fn()
    };
    await act(async () => root.render(<Desk.Provider value={context}><Search /></Desk.Provider>));
    expect(container.querySelector(`a[href="#${articleRoute(article)}"]`)?.textContent).toContain(article.title);
  });
  it.each(routes)('%s renders from its actual dependency set without writes', async (route, Component) => {
    const data: Partial<Record<ListKey, ReadResult>> = {};
    routeLists(route).forEach(list => { data[list] = fixture[list]; });
    const depotKey = route.includes('quay') || route.includes('qc-') ? 'quay' : 'north';
    const depot = rows(data, 'Depots').find(item => item.key === depotKey);
    const settings = rows(data, 'Settings')[0];
    if (!depot || !settings) throw new Error('The explicit test fixture is incomplete.');
    const context: DeskContext = {
      data: data as Records, depot, settings, services, ownerDocument: document, route, query: route === 'search' ? 'handover' : '', busy: false,
      go: jest.fn(), run: jest.fn(), selection: jest.fn(), isSelected: () => false, prepare: jest.fn(), inspect: jest.fn(), refresh: jest.fn()
    };
    await act(async () => root.render(<Desk.Provider value={context}><Component /></Desk.Provider>));
    expect(container.querySelector('h1')).not.toBeNull();
    expect(container.textContent).not.toContain('coming soon');
    expect(services.repository.save).not.toHaveBeenCalled();
    expect(services.provisioning.start).not.toHaveBeenCalled();
    expect(services.repository.read).not.toHaveBeenCalled();
  });
});
