import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const output = resolve(import.meta.dirname, '..', 'ux-review', 'evidence');
await mkdir(resolve(output, 'screenshots'), { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const failures = [], observations = [], errors = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const context = await browser.newContext();
const page = await context.newPage();
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
const screenshot = async name => page.screenshot({ path: resolve(output, 'screenshots', `${name}.png`), fullPage: true, animations: 'disabled' });
const ready = async () => { await page.locator('.exec-panel').first().waitFor(); await page.evaluate(() => document.fonts.ready); };
const reference = process.argv.find(arg => arg.startsWith('--reference='))?.substring('--reference='.length);
try {
  if (reference) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(pathToFileURL(resolve(reference)).href);
    await page.evaluate(() => document.fonts.ready);
    await screenshot('reference-overview-dark');
    await page.getByRole('button', { name: 'Decision lab', exact: true }).click();
    await screenshot('reference-decision-dark');
    await page.getByRole('button', { name: 'Overview', exact: true }).click();
    await page.getByRole('button', { name: 'Cap sector at 25%', exact: true }).click();
    await page.getByRole('button', { name: 'Trace Cash, $7.74m' }).click();
    await screenshot('reference-capped-cash-trace');
    await page.getByRole('button', { name: 'Data', exact: true }).click();
    await screenshot('reference-data-definitions');
    for (const [width, height] of [[1920, 1080], [1366, 768], [1024, 768], [768, 1024], [390, 844], [320, 844], [2560, 1440]]) {
      await page.setViewportSize({ width, height });
      await page.goto(pathToFileURL(resolve(reference)).href);
      await page.evaluate(() => document.fonts.ready);
      await screenshot(`reference-overview-${width}x${height}`);
      await page.getByRole('button', { name: 'Decision lab', exact: true }).click();
      await screenshot(`reference-decision-${width}x${height}`);
    }
  }
  for (const [width, height] of [[1440, 900], [1920, 1080], [1366, 768], [1024, 768], [768, 1024], [390, 844], [320, 844], [2560, 1440]]) {
    await page.setViewportSize({ width, height });
    await page.goto('http://127.0.0.1:4317/');
    await ready();
    for (const theme of ['dark', 'light']) {
      if (theme === 'light') await page.getByRole('button', { name: 'Switch to light mode' }).click();
      for (const view of ['Overview', 'Decision lab']) {
        await page.getByRole('button', { name: view, exact: true }).click();
        await page.locator('main[aria-busy=false]').waitFor();
        const metrics = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          brokenImages: [...document.images].filter(i => !i.complete || i.naturalWidth === 0).length,
          unnamed: [...document.querySelectorAll('button')].filter(b => b.getClientRects().length && !b.getAttribute('aria-label') && !b.textContent.trim()).length,
          blankCharts: [...document.querySelectorAll('main svg[role=img]')].filter(s => s.getBoundingClientRect().width <= 0 || s.getBoundingClientRect().height <= 0).length
        }));
        const label = `${view}-${theme}-${width}x${height}`;
        check(!metrics.overflow && !metrics.brokenImages && !metrics.unnamed && !metrics.blankCharts, `${label}: ${JSON.stringify(metrics)}`);
        observations.push({ label, ...metrics });
        await screenshot(label.toLowerCase().replaceAll(' ', '-'));
      }
      await page.getByRole('button', { name: 'Overview', exact: true }).click();
      await ready();
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://127.0.0.1:4317/');
  await ready();
  await page.getByRole('button', { name: 'Cap sector at 25%', exact: true }).click();
  check((await page.locator('main').innerText()).includes('$7.74m'), 'Cap must produce $7.74m cash.');
  await page.getByRole('button', { name: 'Trace Cash, $7.74m' }).click();
  check(await page.locator('.capital-band.is-active').count() === 3, 'Cash trace must highlight three regional transfers.');
  await screenshot('capped-cash-trace');
  const inspectors = ['Inspect The quarter in motion', 'Inspect Capital footprint', 'Inspect Where capital flows', 'Inspect Capital allocation', 'Inspect Who earned the lead?', 'Inspect Where growth came from', 'Inspect Mandate stress test'];
  for (const name of inspectors) {
    await page.getByRole('button', { name, exact: true }).click();
    await page.locator('dialog table').first().waitFor();
    check(await page.locator('dialog').isVisible(), `${name}: dialog unavailable`);
    await page.keyboard.press('Escape');
    check(await page.getByRole('button', { name, exact: true }).evaluate(button => button === document.activeElement), `${name}: focus was not restored`);
  }
  for (const index of [0, 1, 2, 3]) {
    await page.locator('.score-tile').nth(index).click();
    await page.locator('dialog table').first().waitFor();
    await page.keyboard.press('Escape');
  }
  for (const index of [0, 1, 2]) {
    await page.locator('.signal-tape button').nth(index).click();
    await page.locator('dialog table').first().waitFor();
    await page.keyboard.press('Escape');
  }
  await page.getByRole('button', { name: 'Data', exact: true }).click();
  await page.locator('dialog table').nth(7).waitFor();
  await screenshot('data-definitions');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Current weights', exact: true }).click();
  const readGeometry = () => page.evaluate(() => ({
    performance: [...document.querySelectorAll('.price-figure path')].map(p => p.getAttribute('d')).join('|'),
    ribbons: [...document.querySelectorAll('.capital-band')].map(p => `${p.getAttribute('d')}:${p.getAttribute('stroke-width')}`).join('|'),
    ring: [...document.querySelectorAll('.ring-segment')].map(p => p.getAttribute('stroke-dasharray')).join('|'),
    map: [...document.querySelectorAll('.exposure-marker')].map(p => `${p.getAttribute('cx')}:${p.getAttribute('r')}`).join('|'),
    attribution: [...document.querySelectorAll('.alpha-row em')].map(p => p.getAttribute('style')).join('|'),
    risk: [...document.querySelectorAll('.rank-line em')].map(p => p.getAttribute('style')).join('|'),
    spark: [...document.querySelectorAll('.k-spark path')].map(p => p.getAttribute('d')).join('|')
  }));
  const before = await readGeometry();
  await page.evaluate(() => window.closingBellReview.editRecords());
  await page.getByRole('button', { name: 'Refresh SharePoint data' }).click();
  await ready(); await page.locator('main[aria-busy=false]').waitFor();
  const after = await readGeometry();
  for (const key of Object.keys(before)) check(before[key] !== after[key], `${key}: live-record mutation did not change chart geometry`);
  observations.push({ mutationGeometry: Object.keys(before), counts: await page.evaluate(() => window.closingBellReview.counts()) });
  await screenshot('changed-live-records');

  await page.goto('http://127.0.0.1:4317/');
  await ready();
  await page.locator('main[aria-busy=false]').waitFor();
  const warmBefore = await page.evaluate(() => window.closingBellReview.counts());
  await page.getByRole('button', { name: 'Decision lab', exact: true }).click();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('button', { name: 'Inspect The quarter in motion', exact: true }).click();
  await page.locator('dialog table').first().waitFor();
  await page.keyboard.press('Escape');
  const warmAfter = await page.evaluate(() => window.closingBellReview.counts());
  check(warmBefore.reads === 25 && warmBefore.writes === 0, 'Cold inspection/load exceeded the 25-request, zero-write budget.');
  check(warmBefore.reads === warmAfter.reads, 'Warm navigation and shared detail repeated network reads.');
  await page.evaluate(() => window.closingBellReview.failRead(503));
  await page.getByRole('button', { name: 'Refresh SharePoint data' }).click();
  await page.getByText('Showing the last verified data.', { exact: true }).waitFor();
  check(await page.locator('.exec-panel').first().isVisible(), 'Transient refresh failure hid the last verified dashboard.');
  check((await page.locator('.live-status').innerText()).includes('older data'), 'Transient failure retained a green Live claim.');
  await screenshot('older-data-refresh-failure');
  await page.evaluate(() => { window.closingBellReview.failRead(); window.closingBellReview.removeValuations(); });
  await page.getByRole('button', { name: 'Refresh SharePoint data' }).click();
  await page.getByRole('heading', { name: 'Restore your data connection', exact: true }).waitFor();
  check(await page.locator('.exec-panel').count() === 0, 'Missing required list left cached charts visible.');
  check(await page.getByRole('link', { name: 'Open Recycle Bin', exact: true }).count() === 1, 'Missing-list recovery link unavailable.');
  check((await page.evaluate(() => window.closingBellReview.counts())).writes === 0, 'Recovery detection wrote to SharePoint.');
  await screenshot('missing-required-list-recovery');
  await page.goto('http://127.0.0.1:4317/?missing=Setup');
  await page.getByRole('heading', { name: 'Restore your data connection', exact: true }).waitFor();
  check(await page.getByRole('button', { name: 'Start provisioning', exact: true }).count() === 0, 'Missing setup with surviving lists offered new provisioning.');
  observations.push({ cacheLifecycle: 'passed', coldRequests: warmBefore.reads, warmNavigationRequests: warmAfter.reads - warmBefore.reads,
    transientFailureKeepsView: true, requiredMissingHidesData: true, setupMissingDoesNotReseed: true });

  await page.goto('http://127.0.0.1:4317/?setup');
  await page.getByRole('button', { name: 'Start provisioning' }).waitFor();
  check((await page.evaluate(() => window.closingBellReview.counts())).writes === 0, 'First-use view wrote before consent.');
  await screenshot('first-use');
  await page.getByRole('button', { name: 'Start provisioning' }).click();
  await page.locator('progress').waitFor();
  await screenshot('provisioning');
  await ready();
  check(await page.locator('.exec-panel').count() === 7, 'Provisioned app did not open complete Overview.');
  observations.push({ setup: 'passed', counts: await page.evaluate(() => window.closingBellReview.counts()) });
  await page.goto('http://127.0.0.1:4317/?setup&denied');
  await page.getByText('Someone with Manage Lists and list-item write rights needs to complete setup.', { exact: false }).waitFor();
  check(await page.getByRole('button', { name: 'Start provisioning' }).count() === 0, 'Denied user can start provisioning.');
  await screenshot('permission-denied');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://127.0.0.1:4317/?setup');
  await page.getByRole('button', { name: 'Start provisioning' }).click();
  await page.locator('progress').waitFor();
  check(await page.locator('.motion-animation').isHidden() && await page.locator('.static-animation').isVisible(), 'Reduced motion must replace the GIF.');
  await ready();
  check(errors.length === 0, `Browser errors: ${errors.join('; ')}`);
} catch (error) {
  failures.push(error.stack || String(error));
} finally {
  await browser.close();
  const result = { createdAt: new Date().toISOString(), scope: 'LOCAL simulated REST; not authenticated SharePoint validation',
    observations, errors, failures, passed: failures.length === 0 && errors.length === 0 };
  await writeFile(resolve(output, 'browser-results.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ cases: observations.length, errors, failures }, null, 2));
}
assert.equal(failures.length + errors.length, 0, 'Browser validation failed; see ux-review/evidence/browser-results.json');
