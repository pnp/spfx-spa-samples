import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

const json = async file => JSON.parse(await readFile(file, 'utf8'));
const pkg = await json('package.json');
const config = await json(join('config', 'package-solution.json'));
const packagePath = resolve('sharepoint', config.paths.zippedPackage);
const samples = await json(join('assets', 'sample.json'));
assert.equal(samples.length, 1);
const [sample] = samples;
assert.equal(sample.source, 'pnp');
assert.match(sample.name, /^pnp-[a-z0-9-]+$/);
assert.deepEqual(sample.products, ['SharePoint']);
assert.ok(sample.title && sample.shortDescription && sample.longDescription.length && sample.authors[0].gitHubAccount);
const meta = Object.fromEntries(sample.metadata.map(({key, value}) => [key, value]));
assert.equal(meta['SPFX-VERSION'], pkg.dependencies['@microsoft/sp-single-page-application-base']);
assert.equal(meta['CLIENT-SIDE-DEV'], 'React');
assert.equal(meta['SAMPLE-TYPE'], 'SPFx-SinglePageApplication');
assert.match(sample.url, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/tree\/[\w.-]+\/[\w./-]+$/);
assert.equal(sample.downloadUrl, `https://pnp.github.io/download-partial/?url=${sample.url}`);
const raw = sample.url.replace('/tree/', '/raw/');
const blob = sample.url.replace('/tree/', '/blob/');
const pngs = (await readdir('assets')).filter(f => /\.png$/i.test(f)).sort();
assert.equal(pngs.length, 9);
assert.deepEqual(sample.thumbnails.map(t => t.name).sort(), pngs);
assert.equal(new Set(sample.thumbnails.map(t => t.order)).size, pngs.length);
for (const {name, type, url, alt, order} of sample.thumbnails) {
  assert.equal(type, 'image');
  assert.ok(Number.isInteger(order) && alt.trim().length >= 25, name);
  assert.equal(url, `${raw}/assets/${name}`);
  const bytes = await readFile(join('assets', name));
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', name);
  const [width, height] = name.endsWith('-phone.png') ? [390, 844] : [1440, 960];
  assert.ok(bytes.length > 10000 && bytes.readUInt32BE(16) === width && bytes.readUInt32BE(20) === height, name);
}
const docs = ['README.md', ...sample.references.filter(r => r.url.startsWith('https://github.com/')).map(r => {
  assert.ok(r.url.startsWith(`${blob}/`), r.url);
  return r.url.slice(blob.length + 1);
}), join('docs', 'publishing.md')];
assert.equal(new Set(docs).size, 5);
for (const file of docs) {
  const markdown = await readFile(file, 'utf8');
  for (const [,link] of markdown.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^https?:|^#/.test(link)) continue;
    const target = join(dirname(file), link.split('#')[0]);
    if (target.endsWith('.sppkg')) {
      assert.equal(resolve(target), packagePath, `Link must target the configured production package: ${file}`);
    }
    await stat(target);
  }
}
console.log(`Verified ${pngs.length} PNGs, metadata, URL consistency and local links in ${docs.length} documents.`);
console.log(`Confirm this planned path before publication: ${sample.url} (remote URLs not tested)`);
