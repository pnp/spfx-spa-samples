import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, readFile, readdir } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const release = process.argv.includes('--release');
const text = path => readFile(resolve(root, path), 'utf8');
const json = async path => JSON.parse((await text(path)).replace(/^\uFEFF/, ''));
const exists = async path => {
  try { await access(path); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
};
const headings = source => {
  const slugs = new Set(), counts = new Map();
  for (const match of source.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    const slug = match[1].toLowerCase().replace(/[`*]/g, '').replace(/[^\p{L}\p{N}_ -]/gu, '').replace(/ /g, '-');
    const count = counts.get(slug) || 0;
    counts.set(slug, count + 1);
    slugs.add(count ? `${slug}-${count}` : slug);
  }
  return slugs;
};

const [pkg, config, samples, evidence, ignores] = await Promise.all([
  json('package.json'), json('config/package-solution.json'), json('assets/sample.json'),
  json('assets/release-evidence.json'), text('.gitignore')
]);
assert(Array.isArray(samples) && samples.length === 1, 'Expected exactly one sample metadata entry.');
const sample = samples[0];
for (const key of ['name', 'source', 'title', 'shortDescription', 'url', 'downloadUrl']) {
  assert(typeof sample[key] === 'string' && sample[key].trim(), `Missing sample ${key}.`);
}
assert(Array.isArray(sample.longDescription) && sample.longDescription.length >= 2 &&
  sample.longDescription.every(line => typeof line === 'string' && line.trim()), 'Sample descriptions are incomplete.');
assert.deepEqual(sample.products, ['SharePoint'], 'Do not advertise unshipped product hosts.');
assert(pkg.private === true, 'This source sample is not an npm library.');
assert.equal(evidence.packageVersion, config.solution.version, 'Release evidence/package version mismatch.');
assert.equal(config.solution.version, `${pkg.version}.0`, 'npm and solution versions differ.');
assert(config.solution.features.every(feature => feature.version === config.solution.version), 'Feature versions differ.');
const framework = sample.metadata.find(item => item.key === 'SPFX-VERSION')?.value;
assert.equal(framework, pkg.dependencies['@microsoft/sp-core-library'], 'Sample metadata has the wrong SPFx version.');
assert.equal(evidence.spfxVersion, framework, 'Release evidence has the wrong SPFx version.');
assert.equal(sample.metadata.find(item => item.key === 'SAMPLE-TYPE')?.value,
  'SPFx-SinglePageApplication', 'Sample type must describe the shipped SPA.');
for (const key of ['creationDateTime', 'updateDateTime']) {
  assert(/^\d{4}-\d{2}-\d{2}$/.test(sample[key]) && Number.isFinite(Date.parse(sample[key])), `Invalid ${key}.`);
}
assert(sample.creationDateTime <= sample.updateDateTime, 'Sample dates are reversed.');
assert(sample.authors?.length && sample.authors.every(author => author.name && author.gitHubAccount),
  'Author attribution is missing.');

const destination = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/tree\/([^/]+)\/(.+)$/.exec(sample.url);
assert(destination, 'Expected a GitHub tree URL with an explicit sample folder.');
const [, owner, repository, branch, folder] = destination;
const repo = `https://github.com/${owner}/${repository}`;
const rawPrefix = `${repo}/raw/${branch}/${folder}/`;
const blobPrefix = `${repo}/blob/${branch}/${folder}/`;
assert.equal(new URL(sample.downloadUrl).searchParams.get('url'), sample.url, 'Download/source destinations differ.');
const draft = /\b(?:OWNER|REPOSITORY|BRANCH)\b/.test(JSON.stringify(sample)) ||
  sample.metadata.some(item => item.key === 'PUBLISHING-STATUS' && /\bdraft\b/i.test(item.value));
assert(sample.thumbnails?.length >= 3, 'Expected representative application screenshots.');
const orders = new Set();
for (const image of sample.thumbnails) {
  assert(image.type === 'image' && typeof image.order === 'number' && !orders.has(image.order),
    `Invalid/duplicate thumbnail order: ${image.name}`);
  orders.add(image.order);
  assert(image.name === basename(image.name) && extname(image.name) === '.png' && image.alt?.trim(),
    'Thumbnail needs a local PNG name and alternative text.');
  assert.equal(image.url, `${rawPrefix}assets/${image.name}`, `Thumbnail destination differs: ${image.name}`);
  const png = await readFile(resolve(root, 'assets', image.name));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `Invalid PNG: ${image.name}`);
  assert(png.readUInt32BE(16) >= 320 && png.readUInt32BE(20) >= 200, `Thumbnail is too small: ${image.name}`);
}
for (const reference of sample.references) {
  const url = new URL(reference.url);
  assert(url.protocol === 'https:' && reference.name && reference.description, 'Reference metadata is incomplete.');
  if (reference.url.startsWith(`${repo}/`)) {
    assert(reference.url.startsWith(blobPrefix), `Reference destination differs: ${reference.name}`);
    const local = decodeURIComponent(reference.url.slice(blobPrefix.length).split('#')[0]);
    assert(await exists(resolve(root, local)), `Reference target missing: ${local}`);
  }
}

for (const ignored of ['/config/serve.json', '/docs/internal/', '/ux-review/evidence/',
  '/ux-review/live.ts', '/ux-review/live-ui.tsx', '/scripts/build-live-tests.mjs']) {
  assert(ignores.split(/\r?\n/).includes(ignored), `Missing local-only exclusion: ${ignored}`);
}
const documents = ['README.md', 'todo.md', 'assets/README.md',
  'Closing-Bell-5-Minute-Business-Demo.md', 'Closing-Bell-5-Minute-Tech-Demo.md', 'Closing-Bell-10-Minute-Demo.md',
  ...(await readdir(resolve(root, 'docs'))).filter(name => name.endsWith('.md')).map(name => `docs/${name}`)];
let links = 0;
for (const document of documents) {
  const source = await text(document);
  assert(!/[A-Za-z]:[\\/](?:pnp|git|Users)[\\/]/i.test(source), `Local workstation path in ${document}.`);
  const tenantUrls = source.match(/https?:\/\/[a-z0-9-]+\.sharepoint\.com/gi) || [];
  assert(tenantUrls.every(url => /^https?:\/\/(?:contoso|tenant|your-tenant)\.sharepoint\.com$/i.test(url)),
    `Tenant-specific URL in ${document}.`);
  const body = source.replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm, '');
  for (const match of body.matchAll(/!?\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const href = match[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(href)) continue;
    const [path, fragment] = href.split('#');
    const target = resolve(dirname(resolve(root, document)), decodeURIComponent(path || basename(document)));
    const within = relative(root, target);
    assert(!isAbsolute(within) && within !== '..' && !within.startsWith(`..${sep}`),
      `Link escapes the sample: ${document} -> ${href}`);
    assert(await exists(target), `Broken local link: ${document} -> ${href}`);
    if (fragment && extname(target) === '.md') {
      assert(headings(await readFile(target, 'utf8')).has(decodeURIComponent(fragment)),
        `Broken Markdown anchor: ${document} -> ${href}`);
    }
    links++;
  }
}
const packagePath = resolve(root, 'sharepoint', config.paths.zippedPackage);
let packageChecked = false;
if (await exists(packagePath)) {
  const bytes = await readFile(packagePath);
  assert.equal(evidence.packageBytes, bytes.length, 'Recorded package size differs; review the new build evidence.');
  assert.equal(evidence.packageSha256.toLowerCase(), createHash('sha256').update(bytes).digest('hex'),
    'Recorded package fingerprint differs; do not silently relabel a new archive.');
  packageChecked = true;
}
console.log(JSON.stringify({
  scope: 'Publication content checks; not runtime, legal, gallery-service or tenant certification',
  documents: documents.length, localLinks: links, thumbnails: sample.thumbnails.length,
  packageVersion: evidence.packageVersion, localPackageFingerprintVerified: packageChecked,
  publicationDraft: draft,
  remainingManualGates: ['Repository license', 'Artwork redistribution', 'Installed package and least-privilege acceptance', 'Final visual/accessibility rehearsal']
}, null, 2));
assert(!release || !draft, 'Publication is still a draft. Replace destination placeholders and resolve the publishing-status gate before release.');
