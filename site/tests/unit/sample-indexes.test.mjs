import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  INDEX_START, INDEX_END, renderSampleListing, replaceSampleListing, updateSampleIndexes
} from '../../scripts/update-sample-indexes.mjs';

const temporaryDirectories = [];
afterEach(async () => {
  for (const directory of temporaryDirectories.splice(0)) await rm(directory, { recursive: true, force: true });
});

async function addSample(root, number) {
  const folder = path.join(root, 'samples', `sample-${number}`);
  for (const child of ['assets', 'config', path.join('sharepoint', 'solution')]) await mkdir(path.join(folder, child), { recursive: true });
  await writeFile(path.join(folder, 'assets', 'sample.json'), JSON.stringify([{
    title: `Sample ${number}`, shortDescription: `Scenario ${number}`
  }]));
  await writeFile(path.join(folder, 'config', 'package-solution.json'), JSON.stringify({
    paths: { zippedPackage: `solution/delivery-${number}.sppkg` }
  }));
  await writeFile(path.join(folder, 'sharepoint', 'solution', `delivery-${number}.sppkg`), 'PK-index-fixture');
}

async function fixture() {
  const root = await mkdtemp(path.join(tmpdir(), 'spa-indexes-'));
  temporaryDirectories.push(root);
  await mkdir(path.join(root, 'samples'));
  await writeFile(path.join(root, 'README.md'), `# Authored introduction\n\n${INDEX_START}\nstale\n${INDEX_END}\n\nKeep this authored footer.\n`);
  return root;
}

describe('repository sample indexes', () => {
  it('automatically adds a fifth sample to both listings and uses the configured delivery filename', async () => {
    const root = await fixture();
    for (let number = 1; number <= 4; number++) await addSample(root, number);
    expect((await updateSampleIndexes({ repositoryRoot: root })).sampleCount).toBe(4);
    await addSample(root, 5);
    const result = await updateSampleIndexes({ repositoryRoot: root });
    expect(result.sampleCount).toBe(5);
    for (const filename of ['README.md', path.join('samples', 'README.md')]) {
      const text = await readFile(path.join(root, filename), 'utf8');
      expect(text).toContain('**5 sample solutions**');
      expect(text).toContain('Sample 5');
      expect(text).toContain('delivery-5.sppkg');
    }
    const rootReadme = await readFile(path.join(root, 'README.md'), 'utf8');
    expect(rootReadme).toContain('# Authored introduction');
    expect(rootReadme).toContain('Keep this authored footer.');
    expect(rootReadme).toContain('(samples/sample-5/sharepoint/solution/delivery-5.sppkg)');
    expect((await updateSampleIndexes({ repositoryRoot: root })).updatedFiles).toEqual([]);
  });

  it('reports stale listings without modifying them in validation mode', async () => {
    const root = await fixture();
    await addSample(root, 1);
    await updateSampleIndexes({ repositoryRoot: root });
    const before = await readFile(path.join(root, 'README.md'), 'utf8');
    await addSample(root, 2);
    await expect(updateSampleIndexes({ repositoryRoot: root, check: true })).rejects.toThrow('Sample listings are stale');
    expect(await readFile(path.join(root, 'README.md'), 'utf8')).toBe(before);
  });

  it('escapes metadata and refuses to overwrite authored content when markers are missing or duplicated', () => {
    const listing = renderSampleListing([{
      slug: 'demo', title: 'Title | <tag>', description: 'Line one\nLine two [link]', packageName: 'demo.sppkg'
    }], 'samples/');
    expect(listing).toContain('Title \\| &lt;tag&gt;');
    expect(listing).toContain('Line one Line two \\[link\\]');
    expect(() => replaceSampleListing('# No markers', listing)).toThrow('exactly one ordered');
    expect(() => replaceSampleListing(`${INDEX_START}${INDEX_START}${INDEX_END}`, listing)).toThrow('exactly one ordered');
  });
});
