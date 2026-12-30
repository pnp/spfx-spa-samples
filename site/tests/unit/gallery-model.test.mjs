import path from 'node:path';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {
  normalizeRepositoryUrl,
  renderReadme,
  resolveThumbnailPath,
  selectPrimaryImage,
  validateVisitorStatsTracker,
  readApplication,
  validateSampleContent,
} from '../../scripts/gallery-model.mjs';

describe('gallery metadata', () => {
  it('accepts HTTPS demo references and rejects executable or insecure link schemes', async () => {
    const schema = JSON.parse(await readFile(new URL('../../../.github/schemas/sample.schema.json', import.meta.url), 'utf8'));
    const sample = JSON.parse(await readFile(new URL('../../../templates/sample-template.json', import.meta.url), 'utf8'));
    const ajv = new Ajv2020();
    addFormats(ajv);
    const validate = ajv.compile(schema);
    expect(validate(sample)).toBe(true);
    sample[0].references[0].url = 'javascript:alert(1)';
    expect(validate(sample)).toBe(false);
    sample[0].references[0].url = 'http://example.com/demo';
    expect(validate(sample)).toBe(false);
  });

  it('selects the first ordered image without requiring preview.png', () => {
    const selected = selectPrimaryImage([
      { type: 'video', order: 1, url: 'https://example.com/demo' },
      { type: 'image', order: 200, name: 'second.png' },
      { type: 'image', order: 100, name: 'introduction.png' },
    ]);

    expect(selected.name).toBe('introduction.png');
  });

  it('resolves encoded image URLs to the owning sample assets', () => {
    const resolved = resolveThumbnailPath('D:\\repo', 'time-off-absence', {
      url: 'https://github.com/pnp/spfx-spa-apps/raw/main/samples/time-off-absence/assets/my%20time%20off.png',
    });

    expect(resolved).toBe(path.resolve('D:\\repo', 'samples', 'time-off-absence', 'assets', 'my time off.png'));
  });

  it('normalizes stale repository links for generated output', () => {
    expect(normalizeRepositoryUrl('https://github.com/pnp/spfx-spa-apps/issues'))
      .toBe('https://github.com/pnp/spfx-spa-samples/issues');
  });

  it('sanitizes README HTML and secures external links', () => {
    const html = renderReadme('demo', '# Demo\n\n[Docs](https://example.com)\n\n<script>alert(1)</script>');

    expect(html).not.toContain('<script>');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('preserves working copy/paste anchors and disambiguates repeated headings', () => {
    const html = renderReadme('demo', '[Test](#test-url-copypaste)\n\n### Test URL (copy/paste)\n\n### Test URL (copy/paste)');
    expect(html).toContain('href="#test-url-copypaste"');
    expect(html).toContain('id="test-url-copypaste"');
    expect(html).toContain('id="test-url-copypaste-1"');
  });

  it('resolves linked Markdown and raw HTML screenshots to current optimized assets', () => {
    const optimized = '../../generated/gallery/demo-0-content-hash.webp';
    const html = renderReadme('demo',
      '![Desktop](assets/preview.png)\n\n[![Linked](assets/preview.png)](assets/preview.png)\n\n<img src="assets/preview.png" alt="Phone" width="390" />\n\n<img src="assets/other.png" alt="Other" />',
      new Map([['https://raw.githubusercontent.com/pnp/spfx-spa-samples/main/samples/demo/assets/preview.png', optimized]]),
    );
    expect(html.split(`src="${optimized}"`)).toHaveLength(4);
    expect(html).toContain('href="https://github.com/pnp/spfx-spa-samples/blob/main/samples/demo/assets/preview.png"');
    expect(html).toContain('width="390"');
    expect(html).toContain('src="https://raw.githubusercontent.com/pnp/spfx-spa-samples/main/samples/demo/assets/other.png"');
  });

  it('allows README links within samples', () => {
    const html = renderReadme(
      'copilot-readiness-action-centre',
      '[Rules](../my-day/agentic-creation-rules.md)',
    );

    expect(html).toContain(
      'href="https://github.com/pnp/spfx-spa-samples/blob/main/samples/my-day/agentic-creation-rules.md"',
    );
  });

  const temporaryDirectories = [];
  afterEach(async () => {
    for (const directory of temporaryDirectories.splice(0)) await rm(directory, { recursive: true, force: true });
  });

  async function applicationFixture(packagePath = 'solution/demo.sppkg') {
    const root = await mkdtemp(path.join(tmpdir(), 'spa-gallery-'));
    temporaryDirectories.push(root);
    const sample = path.join(root, 'samples', 'demo');
    for (const folder of ['config', 'src', path.join('sharepoint', 'solution')]) await mkdir(path.join(sample, folder), { recursive: true });
    await writeFile(path.join(sample, 'config', 'package-solution.json'), JSON.stringify({
      paths: { zippedPackage: packagePath }, solution: { version: '1.0.0.0' },
    }));
    await writeFile(path.join(sample, 'config', 'config.json'), JSON.stringify({
      bundles: { demo: { components: [{ manifest: './src/demo.manifest.json' }] } },
    }));
    await writeFile(path.join(sample, 'src', 'demo.manifest.json'), JSON.stringify({
      id: 'f3c13acf-fd55-4dd5-ab90-7258e92248db', componentType: 'SinglePageApplication',
    }));
    await writeFile(path.join(sample, 'sharepoint', 'solution', 'demo.sppkg'), 'PK-test-package');
    return { root, sample };
  }

  describe('ready-built SPA distribution', () => {
    it('validates canonical metadata and real README/demo targets for submissions', async () => {
      const { root, sample } = await applicationFixture();
      await writeFile(path.join(sample, 'package.json'), JSON.stringify({
        dependencies: { '@microsoft/sp-single-page-application-base': '1.25.0-beta.0' }
      }));
      const url = 'https://github.com/pnp/spfx-spa-samples/tree/main/samples/demo';
      const metadata = {
        url, downloadUrl: `https://pnp.github.io/download-partial/?url=${url}`,
        metadata: [{ key: 'SPFX-VERSION', value: '1.25.0-beta.0' }, { key: 'CLIENT-SIDE-DEV', value: 'React' }],
        thumbnails: [{ order: 100 }], references: []
      };
      await expect(validateSampleContent({
        repositoryRoot: root, slug: 'demo', sample: metadata,
        readmeMarkdown: '[Manifest](src/demo.manifest.json)\n\n```text\n[Example](does-not-exist.md)\n```'
      })).resolves.toBeUndefined();
      await expect(validateSampleContent({
        repositoryRoot: root, slug: 'demo', sample: metadata, readmeMarkdown: '[Missing](missing-demo.md)'
      })).rejects.toThrow('broken documentation/reference target');
      metadata.url = 'https://github.com/other/repo/tree/main/samples/demo';
      await expect(validateSampleContent({
        repositoryRoot: root, slug: 'demo', sample: metadata, readmeMarkdown: ''
      })).rejects.toThrow('canonical repository folder');
    });

    it('rejects framework version drift before producing a catalog entry', async () => {
      const { root, sample } = await applicationFixture();
      await writeFile(path.join(sample, 'package.json'), JSON.stringify({
        dependencies: {
          '@microsoft/sp-single-page-application-base': '1.25.0-beta.0',
          '@microsoft/sp-core-library': '1.24.0'
        }
      }));
      await expect(validateSampleContent({
        repositoryRoot: root, slug: 'demo',
        sample: { metadata: [{ key: 'SPFX-VERSION', value: '1.25.0-beta.0' }, { key: 'CLIENT-SIDE-DEV', value: 'React' }] },
        readmeMarkdown: ''
      })).rejects.toThrow('framework package @microsoft/sp-core-library is not aligned');
    });

    it('uses the configured package and manifest identity for downloads and launch URLs', async () => {
      const { root } = await applicationFixture();
      const app = await readApplication(root, 'demo');
      expect(app.package).toMatchObject({ fileName: 'demo.sppkg', version: '1.0.0.0', bytes: 15 });
      expect(app.package.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(app.launchPath).toContain(`componentId=${app.componentId}`);
      expect(app.launchPath).toContain('enableFeatures=SPFxStandaloneSinglePageApplications');
    });

    it('rejects packages outside the production distribution folder', async () => {
      const { root } = await applicationFixture('../private.sppkg');
      await expect(readApplication(root, 'demo')).rejects.toThrow('expected one production package');
    });

    it('fails explicitly when the documented ready-built binary is absent', async () => {
      const { root, sample } = await applicationFixture();
      await rm(path.join(sample, 'sharepoint', 'solution', 'demo.sppkg'));
      await expect(readApplication(root, 'demo')).rejects.toThrow('production package is missing');
    });
  });

  it('allows README links and images elsewhere in the repository', () => {
    const html = renderReadme(
      'demo',
      '[Readiness](../../RC0-updates.md#validation)\n\n![Overview](../../assets/copilot-components-github.png)',
    );

    expect(html).toContain(
      'href="https://github.com/pnp/spfx-spa-samples/blob/main/RC0-updates.md#validation"',
    );
    expect(html).toContain(
      'src="https://raw.githubusercontent.com/pnp/spfx-spa-samples/main/assets/copilot-components-github.png"',
    );
  });

  it.each(['../../../outside.md', '../../../', '..\\..\\..\\outside.md'])(
    'rejects README links and images that escape the repository: %s',
    (target) => {
      expect(() => renderReadme('demo', `[Outside](${target})`))
        .toThrow(`Unsafe README link in demo: ${target}`);
      expect(() => renderReadme('demo', `![Outside](${target})`))
        .toThrow(`Unsafe README link in demo: ${target}`);
    },
  );

  it('encodes relative README paths and normalizes Windows separators', () => {
    const html = renderReadme('demo', '[Docs](..\\other\\setup.md#deploy)');

    expect(html).toContain(
      'href="https://github.com/pnp/spfx-spa-samples/blob/main/samples/other/setup.md#deploy"',
    );
  });

  it('requires one sample-specific visitor tracker as the final README entry', () => {
    const tracker = '<img src="https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/samples/demo" />';

    expect(() => validateVisitorStatsTracker('demo', `# Demo\n\n${tracker}\n`)).not.toThrow();
    expect(() => validateVisitorStatsTracker('demo', `${tracker}\n\nMore content\n`))
      .toThrow('README must end with');
    expect(() => validateVisitorStatsTracker('demo', tracker.replace('/demo', '/other')))
      .toThrow('README must end with');
    expect(() => validateVisitorStatsTracker('demo', `${tracker}\n${tracker}`))
      .toThrow('README must contain exactly one visitor-stats tracker');
  });
});