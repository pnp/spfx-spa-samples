import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

await mkdir('assets', { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 0, strictPort: false, open: false } });
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  if (!url) throw new Error('The isolated preview did not expose a loopback URL.');
  browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 }, locale: 'en-US', timezoneId: 'Europe/London',
    colorScheme: 'light', reducedMotion: 'reduce'
  });
  await page.clock.setFixedTime(new Date('2026-12-02T10:00:00Z'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const button = name => page.getByRole('button', { name, exact: true });
  async function capture(name) {
    const banner = page.getByText('UX REVIEW - ISOLATED FIXTURES. No SharePoint connection; changes reset on reload.', { exact: true });
    await banner.evaluate(element => element.style.setProperty('display', 'none', 'important'));
    await page.addStyleTag({ content: '[data-preview-only] { display: none !important; }' });
    await page.locator('main[aria-busy="false"]').waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(image => { image.loading = 'eager'; return image.decode(); }));
      window.scrollTo(0, 0);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) throw new Error('Horizontal overflow');
    });
    if (errors.length || await page.getByRole('alert').count()) throw new Error(`Capture failed: ${name}: ${errors.join('; ')}`);
    if (await banner.isVisible()) throw new Error('Preview-only banner must not appear in gallery exports.');
    const file = join('assets', `${name}.png`);
    await page.screenshot({ path: file, animations: 'disabled', caret: 'hide' });
    console.log(file);
  }
  await page.goto(url);
  await page.getByRole('heading', { name: 'North Depot', exact: true }).waitFor();
  await capture('preview');
  await page.goto(`${url}#match-lc-184`);
  await page.getByRole('radio', { name: 'R-412 · LC-184 / LN-728', exact: true }).check();
  await capture('receipt-match');
  await button('Save receipt match').click();
  await page.getByRole('status').filter({ hasText: 'Own handover match saved and verified' }).waitFor();
  await page.getByRole('link', { name: 'Return to shift queue', exact: true }).click();
  await capture('return-control');
  await page.evaluate(() => { location.hash = 'depots'; });
  await button('Use Quay Depot').click();
  await page.getByRole('heading', { name: 'Quay Depot', exact: true }).waitFor();
  await button('Switch to dark theme').click();
  await capture('quay-dark');
  await button('Prepare bench slip').click();
  await button('Print bench slip').waitFor();
  await capture('bench-slip');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await page.getByRole('heading', { name: 'North Depot', exact: true }).waitFor();
  await capture('phone');
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto(`${url}?setup=1`);
  await page.getByRole('checkbox', { name: 'Generate sample content' }).check();
  await button('Start provisioning').waitFor();
  await capture('setup');
} finally {
  await browser?.close();
  await server.close();
}
