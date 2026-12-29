const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');

async function visit(page, route) {
  await page.evaluate(async hash => {
    location.hash = hash;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, route);
  await expect(page.locator('main h1').first()).toBeVisible();
}

test('every reachable navigation node has a real experience without render errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'North Depot', exact: true })).toBeVisible();
  const pending = ['home'];
  const visited = new Set();
  while (pending.length && visited.size < 120) {
    const route = pending.shift();
    if (visited.has(route)) continue;
    visited.add(route);
    await page.evaluate(async hash => {
      location.hash = hash;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, route);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/coming soon|page not found|this view needs attention/i);
    const links = await page.locator('main a[href^="#"], header a[href^="#"], footer a[href^="#"]')
      .evaluateAll(nodes => nodes.map(node => node.getAttribute('href').slice(1))
        .filter(route => route && !route.endsWith('-main')));
    for (const link of links) if (!visited.has(link)) pending.push(link);
  }
  expect(visited.size).toBeGreaterThanOrEqual(50);
  expect(pending.filter(route => !visited.has(route))).toEqual([]);
  console.log(`Verified ${visited.size} reachable navigation URLs.`);
  expect(errors).toEqual([]);
});

test('receipt matching rejects a distractor and never posts the opening tally', async ({ page }) => {
  await page.goto('/#match-lc-184');
  await expect(page.getByRole('heading', { name: /LC-184.*match the receipt/ })).toBeVisible();
  const save = page.getByRole('button', { name: 'Save receipt match', exact: true });
  await page.getByRole('radio', { name: 'R-412B · LC-184 / LN-728B', exact: true }).check();
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.getByRole('alert')).toContainText(/match|case|loan/i);
  const correct = page.getByRole('radio', { name: 'R-412 · LC-184 / LN-728', exact: true });
  await correct.check();
  await expect(correct).toBeChecked();
  await expect(save).toBeEnabled();
  await save.click();
  await expect(page.getByRole('status').filter({ hasText: 'Own handover match saved and verified' })).toBeVisible();
  await page.getByRole('link', { name: 'Return to shift queue', exact: true }).click();
  await expect(page).toHaveURL(/#return-control$/);
  await page.getByRole('link', { name: 'Depot desk', exact: true }).first().click();
  await expect(page.locator('main')).toContainText(/handover notebook \/ 2 open/i);
  await expect(page.getByRole('meter', { name: '38 of 41 receipts matched at opening' })).toBeVisible();
});

test('list-derived geometry, inspector focus and theme work together', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'North Depot', exact: true })).toBeVisible();
  const line = page.locator('figure[aria-label="ZCOR closing-price bulletin"] svg path').first();
  const before = await line.getAttribute('d');
  await page.getByRole('button', { name: 'Change fixture closing price', exact: true }).click();
  await page.getByRole('button', { name: /Refresh/, exact: false }).click();
  await expect(page.getByText('$68.83', { exact: true })).toBeVisible();
  await expect(line).not.toHaveAttribute('d', before);
  const inspect = page.getByRole('button', { name: 'Inspect data ↗', exact: true });
  await inspect.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('main h1')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(inspect).toBeFocused();
  await expect(page.locator('main')).not.toHaveAttribute('aria-hidden', 'true');
  await inspect.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Close source desk', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('main')).not.toHaveAttribute('aria-hidden', 'true');
  await page.getByRole('button', { name: 'Switch to dark theme', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Switch to light theme', exact: true })).toBeVisible();
  await expect(page.getByText('$68.83', { exact: true })).toBeVisible();
});

test('mobile navigation and the complete home fit the available width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'North Depot', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Toggle navigation', exact: true }).click();
  await page.getByRole('navigation', { name: 'Primary', exact: true })
    .getByRole('link', { name: 'Field manual', exact: true }).click();
  await expect(page).toHaveURL(/#manual$/);
  await expect(page.locator('main h1')).toContainText(/Service\s*manual/);
  const bounds = await page.evaluate(() => ({
    width: document.documentElement.clientWidth, content: document.documentElement.scrollWidth
  }));
  expect(bounds.content).toBeLessThanOrEqual(bounds.width);
});

test.describe('Touch workspace', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('a touch save survives navigation and refresh without losing a draft', async ({ page }) => {
    await page.goto('/#equipment');
    const label = page.getByLabel('Asset or case label', { exact: true });
    await label.fill('TOUCH-042');
    await page.getByRole('button', { name: /Refresh/ }).tap();
    await expect(label).toHaveValue('TOUCH-042');
    await page.getByLabel('What needs attention?', { exact: true }).fill('Illustrative tablet handover inspection.');
    await page.getByRole('button', { name: 'Prepare issue record' }).tap();
    await expect(page.locator('main')).toContainText('TOUCH-042');
    await visit(page, 'rota');
    await visit(page, 'equipment');
    await expect(page.locator('main')).toContainText('TOUCH-042');
  });
});

test('equipment, help and leave preparation are working personal-list journeys', async ({ page }) => {
  await page.goto('/#equipment');
  await page.getByLabel('Asset or case label', { exact: true }).fill('LC-UX-009');
  await page.getByLabel('What needs attention?', { exact: true }).fill('Illustrative latch inspection for the next handover.');
  await page.getByRole('button', { name: 'Prepare issue record', exact: true }).click();
  await expect(page.locator('main')).toContainText('LC-UX-009');
  await visit(page, 'desk-1');
  await page.getByLabel('Subject', { exact: true }).fill('UX review printer alignment');
  await page.getByLabel(/^Details/).fill('Illustrative workstation reference: BENCH-02.');
  await page.getByRole('button', { name: 'Save preparation note', exact: true }).click();
  await expect(page.locator('main')).toContainText('UX review printer alignment');
  await visit(page, 'leave');
  await page.getByLabel('First day', { exact: true }).fill('2026-12-03');
  await page.getByLabel('Last day', { exact: true }).fill('2026-12-04');
  await page.getByRole('button', { name: 'Save leave plan', exact: true }).click();
  await expect(page.locator('main')).toContainText(/2\s*weekdays in own plans/);
  await page.getByLabel('First day', { exact: true }).fill('2026-12-03');
  await page.getByLabel('Last day', { exact: true }).fill('2026-12-04');
  await page.getByRole('button', { name: 'Save leave plan', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText(/overlap/i);
  await page.getByRole('button', { name: /Remove plan/, exact: false }).click();
  await expect(page.locator('main')).toContainText(/0\s*weekdays in own plans/);
});

test('tool pins, saved reading and cross-depot calendar invitations persist through navigation', async ({ page }) => {
  await page.goto('/#my-tools');
  const rota = page.locator('main article').filter({
    has: page.getByRole('link', { name: 'My rota ↗', exact: true })
  });
  await rota.getByRole('button', { name: 'Unpin tool', exact: true }).click();
  await expect(rota.getByRole('button', { name: 'Pin to my counter', exact: true })).toBeVisible();
  await visit(page, 'home');
  await expect(page.getByRole('link', { name: 'My rota Next three assignments', exact: true })).toHaveCount(0);
  await visit(page, 'news-early-crew');
  await page.getByRole('button', { name: /Save.*reading/i }).click();
  await expect(page.getByRole('button', { name: /Remove.*reading/i })).toBeVisible();
  await visit(page, 'events');
  await page.getByRole('button', { name: 'Save North Depot crew briefing to my agenda', exact: true }).click();
  await expect(page.getByRole('heading', { name: /My agenda \/ 1/ })).toBeVisible();
  await visit(page, 'depots');
  await page.getByRole('button', { name: 'Use Quay Depot', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Quay Depot', exact: true })).toBeVisible();
  await visit(page, 'events');
  await expect(page.getByRole('heading', { name: /My agenda \/ 1/ })).toBeVisible();
  await page.getByRole('link', { name: /North Depot crew briefing/ }).click();
  await expect(page.getByRole('heading', { name: 'North Depot crew briefing', exact: true })).toBeVisible();
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download.*(invite|invitation|\.ics|calendar)/i }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toMatch(/\.ics$/);
  const invitation = await fs.readFile(await download.path(), 'utf8');
  expect(invitation).toContain('BEGIN:VCALENDAR');
  expect(invitation).toContain('SUMMARY:North Depot crew briefing');
  expect(invitation).toContain('DTSTART:20261202T133000Z');
  expect(invitation).toContain('DTEND:20261202T134500Z');
});

test('pay statements require explicit viewing and clear on period change and hide', async ({ page }) => {
  await page.goto('/#my-pay');
  await expect(page.locator('main')).not.toContainText('2,792.90');
  await page.getByRole('button', { name: 'View statement', exact: true }).click();
  await expect(page.locator('main')).toContainText('2,792.90');
  await expect(page.locator('main')).toContainText('3,604.50');
  await page.getByRole('combobox', { name: 'Completed sample period', exact: true }).selectOption({ label: 'October 2026' });
  await expect(page.locator('main')).not.toContainText('2,792.90');
  await page.getByRole('button', { name: 'View statement', exact: true }).click();
  await expect(page.locator('main')).toContainText('2,772.45');
  await page.getByRole('button', { name: 'Hide statement', exact: true }).click();
  await expect(page.locator('main')).not.toContainText('2,772.45');
});

test('setup consent, explicit failed refresh and safe retry are usable', async ({ page }) => {
  await page.goto('/?setup=1');
  await expect(page.getByRole('checkbox', { name: 'Generate sample content' })).not.toBeChecked();
  await page.getByRole('button', { name: 'Start provisioning', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your lists are ready.' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add sample content' })).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Generate sample content' }).check();
  await page.getByRole('button', { name: 'Add sample content' }).click();
  await expect(page.getByRole('heading', { name: 'North Depot', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Fail next fixture read', exact: true }).click();
  await page.getByRole('button', { name: /Refresh/ }).click();
  await expect(page.getByRole('alert')).toContainText('Injected preview read failure');
  await expect(page.getByRole('heading', { name: 'North Depot', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /Retry/ }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'North Depot', exact: true })).toBeVisible();
});

test('prepared slips retain their depot and search opens real content', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Prepare bench slip', exact: true }).click();
  await expect(page).toHaveURL(/#slip-north$/);
  await expect(page.locator('main h1')).toContainText('Service Stores');
  await expect(page.getByRole('button', { name: 'Print bench slip', exact: true })).toBeVisible();
  await visit(page, 'depots');
  await page.getByRole('button', { name: 'Use Quay Depot', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Quay Depot', exact: true })).toBeVisible();
  await visit(page, 'slip-north');
  await expect(page.getByRole('button', { name: 'Print bench slip', exact: true })).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Search all ZavaCore', exact: true }).fill('handover');
  await page.getByRole('banner').getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/#search\?q=handover$/);
  await expect(page.locator('main')).toContainText(/handover/i);
  await expect(page.locator('main a[href="#handover"]')).toBeVisible();
});

test('a read-only first visit explains the owner handoff without offering an enabled setup action', async ({ page }) => {
  await page.goto('/?role=reader&setup=1');
  await expect(page.locator('body')).toContainText(/site owner|Manage Lists/i);
  const start = page.getByRole('button', { name: 'Start provisioning', exact: true });
  if (await start.count()) await expect(start).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'North Depot', exact: true })).toHaveCount(0);
});

test('desktop, dark, mobile and reduced-motion visual review artifacts are captured', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'North Depot', exact: true })).toBeVisible();
  await info.attach('Desktop light', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  await page.getByRole('button', { name: 'Switch to dark theme', exact: true }).click();
  await info.attach('Desktop dark', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  await page.getByRole('button', { name: 'Switch to light theme', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await info.attach('Mobile light', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?setup=1');
  await expect(page.getByRole('button', { name: 'Start provisioning', exact: true })).toBeVisible();
  await info.attach('Reduced-motion setup', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
});
