import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

await mkdir('assets', { recursive: true });
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
let browser;
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 }, locale: 'en-US', timezoneId: 'Etc/UTC',
    colorScheme: 'light', reducedMotion: 'reduce'
  });
  await page.clock.setFixedTime(new Date('2026-12-29T10:00:00Z'));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const button = name => page.getByRole('button', { name, exact: true });
  const workspace = name => page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name, exact: true }).click();
  async function capture(name) {
    await page.addStyleTag({ content: '#review-label { display: none !important; }' });
    await page.getByText('Refreshing from SharePoint…', { exact: true }).waitFor({ state: 'hidden' });
    await page.locator('#root [aria-busy=true]').first().waitFor({ state: 'hidden' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(image => { image.loading = 'eager'; return image.decode(); }));
      window.scrollTo(0, 0);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) throw new Error('Horizontal overflow');
    });
    if (errors.length || await page.getByRole('alert').count()) throw new Error(`Capture failed: ${name} ${errors.join('; ')}`);
    if (await page.locator('#review-label').isVisible()) throw new Error('Preview-only banner must not appear in gallery exports.');
    const path = join('assets', `${name}.png`);
    await page.screenshot({ path, animations: 'disabled', caret: 'hide' });
    console.log(path);
  }
  await page.goto(`${url}?setup`);
  await button('Start provisioning').waitFor();
  await capture('setup');
  await button('Start provisioning').click();
  await button('Create a story').waitFor();
  await capture('empty-home');
  await page.goto(url);
  await button('Follow a possibility').waitFor();
  await capture('preview');
  await workspace('HRWeb');
  await button('See what’s next').or(button("See what's next")).first().waitFor();
  await capture('hrweb');
  await workspace('TechWeb');
  await button('Get technology help').waitFor();
  await capture('techweb');
  await button('Get technology help').click();
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Second screen stays dark after docking');
  await page.getByRole('textbox', { name: 'Description', exact: true }).fill('The presentation display stays dark after reconnecting the dock. The laptop screen works and the cable is connected.');
  await button('Review your details').click();
  await button('Submit request').waitFor();
  await capture('request-review');
  await button('Submit request').click();
  await button('Open saved item').click();
  await button('Confirm resolution').waitFor();
  await capture('conversation');
  await button('Done').click();
  await button('Manager view').click();
  await button('Download this report').waitFor();
  await button('Switch to dark mode').click();
  await capture('manager-dark');
  await page.setViewportSize({ width: 390, height: 844 });
  await button('Switch to light mode').click();
  await button('My requests').click();
  await button('New support request').waitFor();
  await capture('requests-phone');
} finally {
  await browser?.close();
  await server.close();
}
