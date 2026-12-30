import { createHash } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('https://m365-visitor-stats.azurewebsites.net/**', (route) => route.abort());
});

async function fetchCatalog(request: APIRequestContext) {
  const response = await request.get('./catalog.json');
  expect(response.ok()).toBeTruthy();
  return response.json();
}

test('catalog searches, clears, sorts, and preserves shareable filter state', async ({ page, request }) => {
  const catalog = await fetchCatalog(request);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: /Your next big idea/ })).toBeVisible();
  const platforms = page.getByRole('region', { name: 'Microsoft 365 foundations' });
  for (const product of ['SharePoint', 'Microsoft Copilot', 'Teams', 'Outlook', 'Microsoft 365']) {
    await expect(platforms).toContainText(product);
  }
  await expect(page.locator('[data-component-card]')).toHaveCount(catalog.components.length);
  const heroSamples = [...catalog.components].sort((left: {updatedAt: string; title: string}, right: {updatedAt: string; title: string}) =>
    right.updatedAt.localeCompare(left.updatedAt) || left.title.localeCompare(right.title)).slice(0, 4);
  await expect(page.locator('[data-hero-preview]')).toHaveCount(heroSamples.length);
  for (const sample of heroSamples) {
    await expect(page.locator(`[data-hero-preview="${sample.slug}"]`)).toHaveAttribute('href', `/spfx-spa-samples/samples/${sample.slug}/`);
  }
  await expect(page.locator('.stage-powered')).toContainText(`${catalog.components.length} ready-built ${catalog.components.length === 1 ? 'SPA' : 'SPAs'}`);
  await expect(page.locator('.catalog-stat strong')).toHaveText(String(catalog.components.length));
  await expect(page.getByRole('heading', { name: 'Agentic by design.', exact: true })).toBeVisible();
  await expect(page.locator('.benefit-grid')).toContainText('industry-standard');
  await expect(page.locator('.benefit-grid')).toContainText('natural language');
  await expect(page.locator('body')).not.toContainText(String.fromCodePoint(0x2014));
  await page.getByRole('searchbox', { name: 'Search SPAs' }).fill('receipt');
  await expect(page.locator('[data-component-card]:visible').filter({ hasText: 'Depot Dispatch' })).toBeVisible();
  await expect(page.locator('[data-component-card]:visible').filter({ hasText: 'Closing Bell' })).toHaveCount(0);
  await expect(page).toHaveURL(/\?q=receipt$/);
  await page.reload();
  await expect(page.locator('[data-component-card]:visible').filter({ hasText: 'Depot Dispatch' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search', exact: true }).click();
  await page.getByRole('combobox', { name: 'Sort SPAs' }).selectOption('name');
  const titles = catalog.components.map((component: { title: string }) => component.title)
    .sort((left: string, right: string) => left.localeCompare(right));
  await expect(page.locator('[data-component-card] h3')).toHaveText(titles);
  await page.getByRole('searchbox', { name: 'Search SPAs' }).fill('no-such-scenario-xyz');
  await expect(page.getByRole('heading', { name: 'No SPAs found' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('[data-component-card]:visible')).toHaveCount(catalog.components.length);
});

test('contributor filtering and recognition use catalog metadata', async ({ page, request }) => {
  const catalog = await fetchCatalog(request);
  const author = catalog.contributors[0];
  const count = catalog.components.filter((component: { authors: Array<{ gitHubAccount: string }> }) =>
    component.authors.some(candidate => candidate.gitHubAccount === author.gitHubAccount)).length;
  await page.goto('./');
  await page.getByRole('combobox', { name: 'Contributor' }).selectOption(author.gitHubAccount);
  await expect(page.locator('[data-component-card]:visible')).toHaveCount(count);
  await page.goto('./contributors/');
  await expect(page.locator('.contributor-card').filter({ hasText: author.name })).toContainText(`${count} SPA ${count === 1 ? 'sample' : 'samples'}`);
  await expect(page.getByRole('img', { name: 'Microsoft 365 and Power Platform Community contributor badge' })).toBeVisible();
});

test('every SPA exposes a verified package, launch URL, demo flows and documentation', async ({ page, request }) => {
  test.setTimeout(90_000);
  const catalog = await fetchCatalog(request);
  for (const sample of catalog.components) {
    await test.step(sample.slug, async () => {
      await page.goto(`./samples/${sample.slug}/`);
      await expect(page.getByRole('heading', { level: 1, name: sample.title })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Download package', exact: true })).toHaveAttribute('href', `/spfx-spa-samples/${sample.package.url}`);
      const response = await request.get(`./${sample.package.url}`);
      expect(response.ok()).toBeTruthy();
      const binary = await response.body();
      expect(binary.subarray(0, 2).toString()).toBe('PK');
      expect(binary.length).toBe(sample.package.bytes);
      expect(createHash('sha256').update(binary).digest('hex')).toBe(sample.package.sha256);
      await expect(page.locator('.launch-url')).toContainText(`componentId=${sample.componentId}`);
      await expect(page.locator('.launch-url')).toContainText('enableFeatures=SPFxStandaloneSinglePageApplications');
      await expect(page.getByRole('link', { name: /View source/ })).toHaveAttribute('href', new RegExp(`spfx-spa-samples/tree/main/samples/${sample.slug}`));
      const demos = sample.references.filter((reference: { name: string }) => /minute|demo|walkthrough/i.test(reference.name));
      expect(demos.length).toBeGreaterThanOrEqual(2);
      const demoRegion = page.getByRole('region', { name: 'Demo flows', exact: true });
      for (const demo of demos) {
        await expect(demoRegion.getByRole('link', { name: demo.name, exact: true })).toHaveAttribute('href', demo.url);
      }
      await expect(page.getByRole('heading', { name: 'Setup and implementation', exact: true })).toBeVisible();
      await expect(page.locator('body')).not.toContainText(String.fromCodePoint(0x2014));
      await expect(page.locator('.detail-preview img')).toBeVisible();
      await expect(page.locator('.media-gallery img')).toHaveCount(sample.gallery.length > 1 ? sample.gallery.length : 0);
      const screenshots = page.locator('.detail-preview img, .media-gallery img, .readme-content img');
      await screenshots.evaluateAll((images) => images.forEach((image) => {
        if (image instanceof HTMLImageElement) image.loading = 'eager';
      }));
      await expect.poll(() => screenshots.evaluateAll((images) => images
        .filter((image) => image instanceof HTMLImageElement && (!image.complete || image.naturalWidth === 0))
        .map((image) => image.getAttribute('src'))), { timeout: 15_000 }).toEqual([]);
    });
  }
});

test('navigation retains the reference community-first structure', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name.startsWith('mobile');
  for (const route of ['./', './samples/portal-depot/']) {
    await page.goto(route);
    if (mobile) await page.locator('.mobile-nav summary').click();
    const navigation = page.getByRole('navigation', { name: mobile ? 'Mobile navigation' : 'Primary navigation', exact: true });
    await expect(navigation.getByRole('link').first()).toHaveText('Community');
    await expect(navigation.getByRole('link').first()).toHaveAttribute('href', 'https://aka.ms/community/home');
    await expect(navigation.getByRole('link', { name: 'Samples', exact: true })).toHaveAttribute('href', '/spfx-spa-samples/');
    for (const name of ['Getting started', 'Contributors', 'Contributing', "What's new", 'GitHub']) {
      await expect(navigation.getByRole('link', { name, exact: true })).toBeVisible();
    }
  }
});

test('all informational routes render and video placeholders never impersonate a published video', async ({ page }) => {
  for (const [route, title] of [
    ['getting-started/', 'A little setup. A lot of possibility.'],
    ['contributors/', 'Contributors'],
    ['contributing/', 'Your ideas belong here.'],
    ['whats-new/', "What's new"],
  ]) {
    const response = await page.goto(`./${route}`);
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
  }
  await page.goto('./getting-started/');
  await expect(page.getByRole('heading', { name: 'A first look is on its way.' })).toBeVisible();
  await expect(page.locator('iframe, a[href*="youtube.com/watch"]')).toHaveCount(0);
  await expect(page.getByText(/Server-side features roll out in early 2027/)).toBeVisible();
});

test('defaults to light and persists an accessible dark-mode preference', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('switch', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('switch', { name: 'Switch to light mode' })).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('light and dark experiences pass automated accessibility checks', async ({ page, request }) => {
  test.setTimeout(90_000);
  const catalog = await fetchCatalog(request);
  const routes = ['./', ...catalog.components.map((sample: { slug: string }) => `./samples/${sample.slug}/`), './getting-started/', './contributing/'];
  for (const theme of ['light', 'dark']) {
    await page.addInitScript(value => localStorage.setItem('microsoft-365-spas-theme', value), theme);
    for (const route of routes) {
      await page.goto(route);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, `${theme}: ${route}`).toEqual([]);
    }
  }
});

test('responsive layouts avoid overflow from small phones to wide desktops', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.startsWith('mobile'), 'Desktop project checks all viewport widths');
  for (const width of [320, 390, 720, 1050, 1200, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const header = await page.locator('.site-header__inner').boundingBox();
    const actions = await page.locator('.site-header__actions').boundingBox();
    expect(actions!.x + actions!.width).toBeLessThanOrEqual(header!.x + header!.width + 1);
    if (width > 1200) await expect(page.getByRole('navigation', { name: 'Primary navigation', exact: true })).toBeVisible();
    else await expect(page.locator('.mobile-nav summary')).toBeVisible();
  }
});

test('visitor statistics remain scoped to this repository and current route', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('[data-visitor-stats]')).toHaveAttribute('src', 'https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/');
  await page.goto('./samples/portal-depot/');
  await expect(page.locator('[data-visitor-stats]')).toHaveAttribute('src', 'https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/samples/portal-depot');
});

test('sample feedback and generic platform issues have distinct support routes', async ({ page }) => {
  await page.goto('./');
  const footer = page.getByRole('navigation', { name: 'Footer navigation' });
  await expect(footer.getByRole('link', { name: 'Sample issues & feedback', exact: true }))
    .toHaveAttribute('href', 'https://github.com/pnp/spfx-spa-samples/issues/new/choose');
  await expect(footer.getByRole('link', { name: 'SPFx / SPA platform issues', exact: true }))
    .toHaveAttribute('href', 'https://aka.ms/spfx/issues');
});
