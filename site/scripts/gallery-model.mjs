import { access, copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';
import sharp from 'sharp';

const REPOSITORY_URL = 'https://github.com/pnp/spfx-spa-samples';
const OLD_REPOSITORY_SLUG = 'pnp/spfx-spa-apps';
const REPOSITORY_SLUG = 'pnp/spfx-spa-samples';
const VISITOR_STATS_BASE_URL = 'https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function isExternalTarget(target) {
  return /^(?:[a-z]+:|#)/i.test(target);
}

function repositoryTarget(slug, target, raw) {
  if (isExternalTarget(target)) {
    return normalizeRepositoryUrl(target);
  }

  const [fileTarget, fragment = ''] = target.split('#', 2);
  const repositoryPath = path.posix.normalize(
    path.posix.join('samples', slug, fileTarget.replaceAll('\\', '/')),
  );
  assert(
    repositoryPath !== '..' && !repositoryPath.startsWith('../') && !path.posix.isAbsolute(repositoryPath),
    `Unsafe README link in ${slug}: ${target}`,
  );
  const encodedPath = repositoryPath.split('/').map(encodeURIComponent).join('/');
  const base = raw
    ? 'https://raw.githubusercontent.com/pnp/spfx-spa-samples/main'
    : `${REPOSITORY_URL}/blob/main`;
  return `${base}/${encodedPath}${fragment ? `#${fragment}` : ''}`;
}

export function normalizeRepositoryUrl(value) {
  return typeof value === 'string' ? value.replace(OLD_REPOSITORY_SLUG, REPOSITORY_SLUG) : value;
}

export function validateVisitorStatsTracker(slug, markdown) {
  const expectedTracker = `<img src="${VISITOR_STATS_BASE_URL}/samples/${slug}" />`;
  const finalLine = markdown.trimEnd().split(/\r?\n/).at(-1);
  assert(finalLine === expectedTracker, `${slug}: README must end with ${expectedTracker}`);

  const trackerCount = (markdown.match(/m365-visitor-stats\.azurewebsites\.net/g) ?? []).length;
  assert(trackerCount === 1, `${slug}: README must contain exactly one visitor-stats tracker`);
}

export function selectPrimaryImage(thumbnails) {
  return [...(thumbnails ?? [])]
    .filter((thumbnail) => thumbnail.type === 'image')
    .sort((left, right) => left.order - right.order)[0];
}

export function resolveThumbnailPath(repositoryRoot, slug, thumbnail) {
  assert(thumbnail?.url, `Missing image URL for ${slug}`);
  const pathnameParts = decodeURIComponent(new URL(thumbnail.url).pathname).split('/').filter(Boolean);
  const samplesIndex = pathnameParts.indexOf('samples');
  assert(samplesIndex >= 0, `Image URL for ${slug} does not contain a samples path: ${thumbnail.url}`);
  assert(pathnameParts[samplesIndex + 1] === slug, `Image URL folder does not match ${slug}: ${thumbnail.url}`);

  const relativeParts = pathnameParts.slice(samplesIndex + 2);
  assert(relativeParts.length > 0, `Image URL for ${slug} does not reference a file: ${thumbnail.url}`);
  const sampleRoot = path.resolve(repositoryRoot, 'samples', slug);
  const imagePath = path.resolve(sampleRoot, ...relativeParts);
  assert(imagePath.startsWith(`${sampleRoot}${path.sep}`), `Unsafe image path for ${slug}: ${thumbnail.url}`);
  return imagePath;
}

export function renderReadme(slug, markdown) {
  const headingCounts = new Map();
  const renderer = new marked.Renderer();
  renderer.heading = function ({ depth, tokens, text }) {
    const slug = text.toLowerCase().replace(/<[^>]*>|[`*]/g, '')
      .replace(/[^\p{L}\p{N}_ -]/gu, '').replace(/ /g, '-');
    const count = headingCounts.get(slug) ?? 0;
    headingCounts.set(slug, count + 1);
    const id = count ? `${slug}-${count}` : slug;
    return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>`;
  };
  const withoutDuplicateHeader = markdown
    .replace(/^# .+\r?\n/, '')
    .replace(/<img[^>]+m365-visitor-stats[^>]*\/?>(?:\s*)/gi, '')
    .replace(/^!\[[^\]]*\]\([^)]*m365-visitor-stats[^)]*\)\s*$/gim, '');
  const linkedMarkdown = withoutDuplicateHeader.replace(
    /(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g,
    (_match, imageMarker, label, target) =>
      `${imageMarker}[${label}](${repositoryTarget(slug, target, imageMarker === '!')})`,
  );

  return sanitizeHtml(marked.parse(linkedMarkdown, { gfm: true, renderer }), {
    allowedTags: [
      ...sanitizeHtml.defaults.allowedTags,
      'img',
      'h1',
      'h2',
      'h3',
      'h4',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height'],
      code: ['class'],
      h1: ['id'], h2: ['id'], h3: ['id'], h4: ['id'], h5: ['id'], h6: ['id'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: (_tagName, attributes) => ({
        tagName: 'a',
        attribs: attributes.href?.startsWith('http')
          ? { ...attributes, target: '_blank', rel: 'noopener noreferrer' }
          : attributes,
      }),
    },
  });
}

function metadataValue(sample, key) {
  return sample.metadata.find((item) => item.key === key)?.value;
}

export function normalizeSample(slug, sample, readmeMarkdown, imageMetadata, application) {
  const primaryImage = selectPrimaryImage(sample.thumbnails);
  assert(primaryImage, `No image thumbnail is defined for ${slug}`);

  return {
    slug,
    name: sample.name,
    title: sample.title,
    shortDescription: sample.shortDescription,
    longDescription: sample.longDescription,
    createdAt: sample.creationDateTime,
    updatedAt: sample.updateDateTime,
    products: sample.products.map((product) => product === 'Copilot' ? 'Microsoft Copilot' : product),
    sampleType: metadataValue(sample, 'SAMPLE-TYPE'),
    clientTechnology: metadataValue(sample, 'CLIENT-SIDE-DEV'),
    spfxVersion: metadataValue(sample, 'SPFX-VERSION'),
    ...application,
    authors: sample.authors,
    references: sample.references,
    sourceUrl: normalizeRepositoryUrl(sample.url),
    downloadUrl: normalizeRepositoryUrl(sample.downloadUrl),
    preview: {
      alt: primaryImage.alt,
      width: imageMetadata.width,
      height: imageMetadata.height,
      src640: `generated/previews/${slug}-640.webp`,
      src960: `generated/previews/${slug}-960.webp`,
    },
    gallery: [...sample.thumbnails]
      .filter((thumbnail) => thumbnail.type === 'image')
      .sort((left, right) => left.order - right.order)
      .map((thumbnail) => ({
        alt: thumbnail.alt,
        url: normalizeRepositoryUrl(thumbnail.url),
      })),
    readmeHtml: renderReadme(slug, readmeMarkdown),
    searchText: [
      slug,
      sample.title,
      sample.shortDescription,
      ...sample.longDescription,
      ...sample.products,
      ...sample.authors.flatMap((author) => [author.name, author.gitHubAccount]),
    ].join(' ').toLocaleLowerCase('en-US'),
  };
}

function publicRecord(component) {
  const { readmeHtml: _readmeHtml, searchText: _searchText, ...record } = component;
  return record;
}

async function exists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

export async function readApplication(repositoryRoot, slug) {
  const sampleRoot = path.join(repositoryRoot, 'samples', slug);
  const config = JSON.parse(await readFile(path.join(sampleRoot, 'config', 'package-solution.json'), 'utf8'));
  const packagePath = config.paths?.zippedPackage;
  assert(/^solution\/[\w.-]+\.sppkg$/.test(packagePath), `${slug}: expected one production package under sharepoint/solution`);
  const fileName = path.posix.basename(packagePath);
  const localPath = path.join(sampleRoot, 'sharepoint', ...packagePath.split('/'));
  assert(await exists(localPath), `${slug}: production package is missing; build it before publishing`);
  const packageBytes = await readFile(localPath);
  const buildConfig = JSON.parse(await readFile(path.join(sampleRoot, 'config', 'config.json'), 'utf8'));
  const entries = Object.values(buildConfig.bundles).flatMap((bundle) => bundle.components);
  assert(entries.length === 1, `${slug}: expected one SPA per solution`);
  const manifestPath = path.resolve(sampleRoot, entries[0].manifest);
  assert(manifestPath.startsWith(`${sampleRoot}${path.sep}`), `${slug}: manifest escapes its sample`);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  assert(manifest.componentType === 'SinglePageApplication', `${slug}: manifest must declare SinglePageApplication`);
  assert(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(manifest.id), `${slug}: invalid SPA component ID`);
  return {
    componentId: manifest.id,
    launchPath: `/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=${manifest.id}&enableFeatures=SPFxStandaloneSinglePageApplications`,
    package: {
      fileName,
      version: config.solution.version,
      url: `generated/packages/${slug}/${fileName}`,
      bytes: packageBytes.length,
      sha256: createHash('sha256').update(packageBytes).digest('hex'),
    },
  };
}

export async function generateGallery({ repositoryRoot, siteRoot }) {
  const samplesRoot = path.join(repositoryRoot, 'samples');
  const schemaPath = path.join(repositoryRoot, '.github', 'schemas', 'sample.schema.json');
  const generatedRoot = path.join(siteRoot, 'src', 'generated');
  const publicRoot = path.join(siteRoot, 'public');
  const previewRoot = path.join(publicRoot, 'generated', 'previews');
  const brandRoot = path.join(publicRoot, 'generated', 'brand');
  const packagesRoot = path.join(publicRoot, 'generated', 'packages');
  const galleryRoot = path.join(publicRoot, 'generated', 'gallery');

  await Promise.all([
    rm(generatedRoot, { recursive: true, force: true }),
    rm(path.join(publicRoot, 'generated'), { recursive: true, force: true }),
  ]);
  await Promise.all([
    mkdir(generatedRoot, { recursive: true }),
    mkdir(previewRoot, { recursive: true }),
    mkdir(brandRoot, { recursive: true }),
    mkdir(packagesRoot, { recursive: true }),
    mkdir(galleryRoot, { recursive: true }),
  ]);

  const ajv = new Ajv2020({ allErrors: true });
  addFormats(ajv);
  const validateSample = ajv.compile(JSON.parse(await readFile(schemaPath, 'utf8')));
  const entries = await readdir(samplesRoot, { withFileTypes: true });
  const slugs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  const components = [];
  const excludedSamples = [];

  for (const slug of slugs) {
    const sampleRoot = path.join(samplesRoot, slug);
    const readmeMarkdown = await readFile(path.join(sampleRoot, 'README.md'), 'utf8');
    validateVisitorStatsTracker(slug, readmeMarkdown);
    const samplePath = path.join(sampleRoot, 'assets', 'sample.json');
    if (!(await exists(samplePath))) {
      throw new Error(`${slug}: mandatory assets/sample.json is missing`);
    }

    const sampleDocument = JSON.parse(await readFile(samplePath, 'utf8'));
    assert(
      validateSample(sampleDocument),
      `${slug} sample.json failed schema validation: ${ajv.errorsText(validateSample.errors)}`,
    );
    const sample = sampleDocument[0];
    assert(sample.metadata.some((item) => item.key === 'SAMPLE-TYPE' && item.value === 'SPFx-SinglePageApplication'),
      `${slug}: metadata must describe an SPFx SinglePageApplication`);
    assert(sample.updateDateTime >= sample.creationDateTime, `${slug}: updateDateTime precedes creationDateTime`);
    const primaryImage = selectPrimaryImage(sample.thumbnails);
    const sourceImage = resolveThumbnailPath(repositoryRoot, slug, primaryImage);
    assert(await exists(sourceImage), `${slug}: referenced image does not exist: ${sourceImage}`);
    const imageMetadata = await sharp(sourceImage).metadata();
    assert(imageMetadata.width && imageMetadata.height, `${slug}: referenced image cannot be decoded`);

    await Promise.all([
      sharp(sourceImage)
        .resize({ width: 640, withoutEnlargement: true })
        .webp({ quality: 78 })
        .toFile(path.join(previewRoot, `${slug}-640.webp`)),
      sharp(sourceImage)
        .resize({ width: 960, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(path.join(previewRoot, `${slug}-960.webp`)),
    ]);

    const application = await readApplication(repositoryRoot, slug);
    await mkdir(path.join(packagesRoot, slug), { recursive: true });
    await copyFile(
      path.join(sampleRoot, 'sharepoint', 'solution', application.package.fileName),
      path.join(packagesRoot, slug, application.package.fileName),
    );
    const component = normalizeSample(
      slug,
      sample,
      readmeMarkdown,
      imageMetadata,
      application,
    );
    component.gallery = await Promise.all([...sample.thumbnails]
      .filter((thumbnail) => thumbnail.type === 'image')
      .sort((left, right) => left.order - right.order)
      .map(async (thumbnail, index) => {
        const url = `generated/gallery/${slug}-${index}.webp`;
        await sharp(resolveThumbnailPath(repositoryRoot, slug, thumbnail))
          .resize({ width: 1440, withoutEnlargement: true })
          .webp({ quality: 85 })
          .toFile(path.join(publicRoot, ...url.split('/')));
        return { alt: thumbnail.alt, url };
      }));
    components.push(component);
  }

  components.sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt) || left.title.localeCompare(right.title),
  );
  const contributors = [...new Map(
    components.flatMap((component) => component.authors)
      .map((author) => [author.gitHubAccount.toLocaleLowerCase('en-US'), author]),
  ).values()].sort((left, right) => left.name.localeCompare(right.name));
  const products = [...new Set(components.flatMap((component) => component.products))].sort();
  const generatedAt = `${components.reduce(
    (latest, component) => component.updatedAt > latest ? component.updatedAt : latest,
    '1970-01-01',
  )}T00:00:00.000Z`;
  const internalCatalog = { version: 1, generatedAt, components, contributors, products, excludedSamples };
  const publicCatalog = {
    ...internalCatalog,
    components: components.map(publicRecord),
  };

  await Promise.all([
    writeFile(path.join(generatedRoot, 'catalog.json'), `${JSON.stringify(internalCatalog, null, 2)}\n`),
    writeFile(path.join(publicRoot, 'catalog.json'), `${JSON.stringify(publicCatalog, null, 2)}\n`),
    sharp(path.join(repositoryRoot, 'assets', 'microsoft-365-spas.svg'))
      .png().toFile(path.join(brandRoot, 'microsoft-365-spas.png')),
    sharp(path.join(repositoryRoot, 'assets', 'badge-contributor.png'))
      .resize({ width: 640, withoutEnlargement: true })
      .png({ compressionLevel: 9 })
      .toFile(path.join(brandRoot, 'contributor-badge.png')),
  ]);

  return {
    sampleFolderCount: slugs.length,
    componentCount: components.length,
    contributorCount: contributors.length,
    excludedSamples,
  };
}