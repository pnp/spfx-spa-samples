import * as React from 'react';
import { createRoot } from 'react-dom/client';
import DepotPortal from '../src/components/DepotPortal';
import type { Item, FieldValue, ListKey, WebIdentity } from '../src/core/contracts';
import { APP_ID, SCHEMA, SCHEMA_VERSION, SEED_VERSION } from '../src/data/schema';
import { createSeeds } from '../src/data/seeds';
import { validateValues } from '../src/data/validation';
import { createPreviewServices, fixtureNotice, type PreviewData } from './services';

const parameters = new URLSearchParams(location.search);
const reader = parameters.get('role') === 'reader';
const web: WebIdentity = {
  id: '00000000-0000-4000-8000-000000000001',
  url: 'https://preview.invalid/sites/depot',
  title: 'Depot Dispatch - isolated UX review',
  userId: 7, userName: 'UX reviewer',
  canManageLists: !reader, canAddItems: !reader, timeZone: 'Europe/London'
};

function fixtureData(): PreviewData {
  const seeds = createSeeds(web.timeZone);
  const ids = new Map<ListKey, Map<string, number>>();
  const result: Partial<Record<ListKey, Item[]>> = {};
  const now = new Date().toISOString();
  for (const list of SCHEMA) {
    result[list.key] = [];
    ids.set(list.key, new Map());
  }
  for (const seed of seeds) {
    const listIds = ids.get(seed.list);
    if (!listIds) throw new Error(`Unknown fixture list ${seed.list}.`);
    listIds.set(seed.key, listIds.size + 1);
  }
  for (const seed of seeds) {
    const values: Record<string, FieldValue> = {};
    for (const [field, value] of Object.entries(seed.values)) {
      if (value !== null && typeof value === 'object') {
        const id = ids.get(value.list)?.get(value.key);
        if (id === undefined) throw new Error(`Unresolved fixture relationship ${value.list}/${value.key}.`);
        values[field] = id;
      } else values[field] = value;
    }
    const id = ids.get(seed.list)?.get(seed.key);
    const list = result[seed.list];
    if (!id || !list) throw new Error('The fixture identity registry is incomplete.');
    list.push({ id, key: seed.key, title: seed.title, values, authorId: 1, modified: now, etag: '"1"' });
  }
  const common = { AppId: APP_ID, WebId: web.id, SchemaVersion: SCHEMA_VERSION, SeedVersion: SEED_VERSION };
  result.Setup = [{
    id: 1, key: 'coordinator', title: 'Isolated fixture setup',
    values: { ...common, EntryKind: 'Coordinator', State: 'Ready', ConsentedAt: now, ConsentedBy: web.userId },
    authorId: 7, modified: now, etag: '"1"'
  }, ...SCHEMA.map((list, index): Item => ({
    id: index + 2, key: `list:${list.key}`, title: list.title,
    values: {
      ...common, EntryKind: 'ListManifest', OwnedListKey: list.key,
      OwnedListId: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`
    },
    authorId: 7, modified: now, etag: '"1"'
  }))];
  for (const list of SCHEMA) {
    result[list.key] = (result[list.key] || []).map(item => ({
      ...item, values: validateValues(list.key, item.values, web.timeZone)
    }));
  }
  return result;
}

const controller = createPreviewServices(fixtureData(), web, parameters.has('setup'));

function Review(): React.ReactElement {
  const [notice, setNotice] = React.useState('');
  return <>
    <DepotPortal services={controller.services} ownerDocument={document} layout="container"
      synchronizeHash previewLabel="UX REVIEW - ISOLATED FIXTURES. No SharePoint connection; changes reset on reload." />
    <aside aria-label="Isolated UX review controls" data-preview-only={fixtureNotice} style={{
      padding: '12px 20px', background: '#222d25', color: '#fff7df',
      font: '13px/1.5 Segoe UI, sans-serif', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center'
    }}>
      <strong>UX review controls</strong>
      <button onClick={() => { controller.failNextRead(); setNotice('Next data read will fail intentionally. Use Refresh, then Retry.'); }}>Fail next fixture read</button>
      <button onClick={() => { controller.changeLatestClose(); setNotice('Latest fixture close increased by USD 1.00. Use Refresh to verify chart and figures.'); }}>Change fixture closing price</button>
      <a style={{ color: 'inherit' }} href="?setup=1">Review setup</a>
      <a style={{ color: 'inherit' }} href="?role=reader">Review read-only</a>
      <a style={{ color: 'inherit' }} href="?">Reload original fixtures</a>
      <span role="status">{notice}</span>
    </aside>
  </>;
}

const container = document.getElementById('root');
if (!container) throw new Error('The isolated preview root is missing.');
createRoot(container).render(<Review />);
