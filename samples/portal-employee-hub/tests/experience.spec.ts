import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { FixtureTransport } from '../review/transport';

declare global { interface Window { fixture: FixtureTransport } }

test.describe('empty workspace', () => {
  test.use({hasTouch:true, viewport:{width:320,height:640}});
  test('all 16 destinations work without records and a first service survives rotation and editing', async ({page})=>{
    await page.goto('/?setup');
    await page.getByRole('button',{name:'Start provisioning'}).tap();
    const main=page.getByRole('main');
    const create=main.getByRole('button',{name:'Create a story'});
    await expect(create).toBeInViewport({ratio:1});
    const writes=await page.evaluate(()=>window.fixture.writes);
    let count=0;
    for(const workspace of ['Home','HRWeb','TechWeb']){
      await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:workspace,exact:true}).tap();
      const links=page.getByRole('navigation',{name:`${workspace} scenarios`}).getByRole('button');
      for(const link of await links.all()){
        await link.tap();
        await expect(main.getByRole('heading',{level:1})).toBeVisible();
        await expect(main).not.toContainText(/0\/0|NaN|undefined|Infinity/);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true);
        count++;
      }
    }
    expect(count).toBe(16);
    expect(await page.evaluate(()=>window.fixture.writes)).toBe(writes);
    await page.getByRole('button',{name:'Service health',exact:true}).tap();
    const add=main.getByRole('button',{name:'Add a service'});
    await expect(add).toBeInViewport({ratio:1});
    await add.tap();
    const dialog=page.getByRole('dialog'),title=dialog.getByRole('textbox',{name:'Title',exact:true});
    await title.fill('Campus network');
    await page.setViewportSize({width:844,height:390});
    await expect(title).toHaveValue('Campus network');
    await dialog.getByRole('textbox',{name:'Summary'}).fill('Network connectivity is available.');
    const review=dialog.getByRole('button',{name:'Review your details'});
    await expect(review).toBeInViewport({ratio:1});
    await review.tap();
    await dialog.getByRole('button',{name:'Publish to the site'}).tap();
    await dialog.getByRole('button',{name:'Open saved item'}).tap();
    await expect(dialog.getByRole('heading',{name:'Campus network'})).toBeVisible();
    await page.setViewportSize({width:768,height:1024});
    await dialog.getByRole('button',{name:'Edit details'}).tap();
    await dialog.getByRole('combobox',{name:'Status'}).selectOption('Maintenance');
    await review.tap();
    await dialog.getByRole('button',{name:'Save changes'}).tap();
    await dialog.getByRole('button',{name:'Done'}).tap();
    await expect(main.getByRole('button',{name:/Campus network.*Maintenance/})).toBeVisible();
  });
});

test('empty workspace publishes first workplace, device, equipment, price and learning guide', async ({page})=>{
  await page.goto('/?setup');
  await page.getByRole('button',{name:'Start provisioning'}).click();
  const dialog=page.getByRole('dialog');
  const publish=async (action:string, title:string, fields:Record<string,string>)=>{
    await page.getByRole('main').getByRole('button',{name:action,exact:true}).click();
    await dialog.getByRole('textbox',{name:'Title',exact:true}).fill(title);
    for(const [name,value] of Object.entries(fields)) await dialog.getByRole(Number.isFinite(Number(value)) ? 'spinbutton' : 'textbox',{name,exact:true}).fill(value);
    await dialog.getByRole('button',{name:'Review your details'}).click();
    await dialog.getByRole('button',{name:'Publish to the site'}).click();
    await dialog.getByRole('button',{name:'Open saved item'}).click();
    await expect(dialog.getByRole('heading',{name:title,exact:true})).toBeVisible();
    await dialog.getByRole('button',{name:'Done',exact:true}).click();
  };
  await publish('Add closing price','First close',{'Closing price':'213.75'});
  await page.getByRole('button',{name:'Around the world',exact:true}).click();
  await publish('Add a workplace','Oslo',{Country:'Norway',Summary:'Welcome to the Oslo office.','Map position from left (%)':'51','Map position from top (%)':'22'});
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'TechWeb'}).click();
  await publish('Add a device','Office phone',{'Asset tag':'PH-01','Battery health (%)':'80'});
  await page.getByRole('button',{name:'Devices & apps',exact:true}).click();
  await publish('Add catalog item','Office monitor',{Cost:'189.99'});
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'HRWeb'}).click();
  await publish('Create a resource','Team introduction',{Summary:'First steps for new teammates.',Body:'Arrange a welcome meeting and share your working hours.'});
  await expect(page.getByRole('main').getByText('Team introduction')).toBeVisible();
});

test('warm navigation is local, idle checks are grouped and only changed rows reload', async ({page}) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button',{name:'Follow a possibility'}).waitFor();
  const drain = () => page.evaluate(()=>window.fixture.calls.splice(0).map(url=>decodeURIComponent(url)));
  await drain();
  await page.getByRole('button',{name:'News & stories',exact:true}).click();
  await page.getByRole('button',{name:'Culture',exact:true}).click();
  await page.getByRole('button',{name:'Today',exact:true}).click();
  await page.getByRole('button',{name:'Follow a possibility'}).waitFor();
  expect(await drain()).toEqual([]);
  await page.clock.fastForward(60000);
  const idle = await drain();
  expect(idle).toHaveLength(1);
  expect(idle[0]).toContain('ItemCount');
  await page.evaluate(()=>{window.fixture.data.News.pop();});
  await page.clock.fastForward(60000);
  const changed = await drain();
  expect(changed.filter(c=>c.includes('/items?'))).toHaveLength(1);
  expect(changed.find(c=>c.includes('/items?'))).toContain('EH_News');
  expect(changed.filter(c=>c.includes('/fields'))).toHaveLength(0);
  await page.context().setOffline(true);
  await page.clock.fastForward(60000);
  expect(await drain()).toEqual([]);
  await page.context().setOffline(false);
  await page.evaluate(()=>{window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'));});
  expect((await drain()).filter(c=>c.includes('ItemCount'))).toHaveLength(1);
  await page.evaluate(()=>{window.fixture.unavailable='Requests';});
  await page.clock.fastForward(60000);
  await expect(page.getByText(/Cannot access EH_Requests/)).toBeVisible();
  await expect(page.getByRole('button',{name:'Follow a possibility'})).toHaveCount(0);
  await page.evaluate(()=>{window.fixture.unavailable=undefined;});
  await page.getByRole('button',{name:'Check again'}).click();
  await expect(page.getByRole('button',{name:'Follow a possibility'})).toBeVisible();
  expect(await page.evaluate(()=>window.fixture.writes)).toBe(0);
});

test('damaged installation and denied access never offer a new installation', async ({page})=>{
  for (const query of ['lostconfig','deniedmarket']) {
    await page.goto(`/?${query}`);
    await expect(page.getByRole('link',{name:'Open Recycle Bin'})).toBeVisible();
    await expect(page.getByRole('button',{name:/Start provisioning|Review re-provisioning/})).toHaveCount(0);
    expect(await page.evaluate(()=>window.fixture.writes)).toBe(0);
  }
});

test('only an acknowledged independent list can be rebuilt empty', async ({page})=>{
  await page.goto('/?lostmarket');
  const review=page.getByRole('button',{name:'Review re-provisioning'});
  await review.click();
  await expect(page.getByRole('button',{name:'Create empty list'})).toBeDisabled();
  await page.getByRole('button',{name:'Cancel'}).click();
  expect(await page.evaluate(()=>window.fixture.writes)).toBe(0);
  await review.click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Create empty list'}).click();
  await expect(page.getByText('No company-share illustration records yet.')).toBeVisible();
  expect(await page.evaluate(()=>window.fixture.data.News.length)).toBe(10);
});

test.describe('touch setup',()=>{
  test.use({hasTouch:true, viewport:{width:390,height:844}});
  test('clean setup and later sample preview, cancel and batch retry',async ({page})=>{
    await page.goto('/?setup');
    await expect(page.getByRole('checkbox')).not.toBeChecked();
    await page.getByRole('button',{name:'Start provisioning'}).tap();
    await page.getByRole('button',{name:'Data & lists'}).tap();
    expect(await page.evaluate(()=>window.fixture.data.News.length)).toBe(0);
    const writes=await page.evaluate(()=>window.fixture.writes);
    await page.getByRole('button',{name:'Generate sample content'}).tap();
    await page.getByRole('button',{name:'Shuffle assignments'}).tap();
    await page.getByRole('button',{name:'Cancel'}).tap();
    expect(await page.evaluate(()=>window.fixture.writes)).toBe(writes);
    await page.getByRole('button',{name:'Generate sample content'}).tap();
    await page.evaluate(()=>{window.fixture.failAfterCreates=5;});
    await page.getByRole('button',{name:'Add sample content'}).tap();
    await expect(page.getByRole('button',{name:'Retry batch'})).toBeVisible();
    const first=await page.evaluate(()=>{window.fixture.failAfterCreates=undefined;return window.fixture.data.News[0].SeedKey;});
    await page.getByRole('button',{name:'Retry batch'}).tap();
    await expect(page.getByText(/Verified 91 new examples/)).toBeVisible();
    expect(await page.evaluate(()=>[window.fixture.data.News.length,window.fixture.data.News[0].SeedKey])).toEqual([10,first]);
    await page.getByRole('button',{name:'Done',exact:true}).tap();
    await expect(page.getByRole('button',{name:'Follow a possibility'})).toBeEnabled();
  });
  test('submit, reopen and edit a support request by touch',async ({page})=>{
    await page.goto('/');
    await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'TechWeb'}).tap();
    await page.getByRole('button',{name:'Get technology help'}).tap();
    const dialog=page.getByRole('dialog');
    const title=dialog.getByRole('textbox',{name:'Title',exact:true});
    await title.tap();
    expect(await title.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
    await title.fill('Mobile display assistance');
    await dialog.getByRole('textbox',{name:'Description'}).fill('A fictional support request for a portable display.');
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    await dialog.getByRole('button',{name:'Review your details'}).tap();
    await dialog.getByRole('button',{name:'Submit request'}).tap();
    await dialog.getByRole('button',{name:'Done'}).tap();
    await page.getByRole('button',{name:'My requests',exact:true}).tap();
    await page.getByRole('button').filter({hasText:'Mobile display assistance'}).tap();
    await dialog.getByRole('button',{name:'Edit details'}).tap();
    await title.fill('Mobile display and dock assistance');
    await dialog.getByRole('button',{name:'Review your details'}).tap();
    await dialog.getByRole('button',{name:'Save changes'}).tap();
    await dialog.getByRole('button',{name:'Done'}).tap();
    await expect(page.getByRole('button').filter({hasText:'Mobile display and dock assistance'})).toBeVisible();
  });
});

test('consent is read-only, provisioning is verified, and revisiting does not reseed', async ({ page }) => {
  await page.goto('/?setup');
  await expect(page.getByRole('button', { name: 'Start provisioning' })).toBeVisible();
  expect(await page.evaluate(() => (window as any).fixture.writes)).toBe(0);
  await page.getByRole('checkbox',{name:/Generate sample content/}).check();
  await page.getByRole('button', { name: 'Start provisioning' }).click();
  await expect(page.getByRole('heading', { name: 'A world of possibility. Made by us.' })).toBeVisible();
  const counts = await page.evaluate(() => Object.fromEntries(Object.entries((window as any).fixture.data).map(([name, rows]) => [name, (rows as any[]).length])));
  expect(Object.values(counts).reduce((a: number, b) => a + Number(b), 0)).toBe(92);
  expect(counts.Setup).toBe(1);
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: 'HRWeb', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hello, Alex.' })).toBeVisible();
  const after = await page.evaluate(() => (window as any).fixture.writes);
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'A world of possibility. Made by us.' })).toBeVisible();
  expect(await page.evaluate(() => (window as any).fixture.writes)).toBe(after);
});

test('persistent support create, edit, reply, resolve, reopen and unsaved draft guard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('button', { name: 'TechWeb', exact: true }).click();
  await page.getByRole('button', { name: 'Get technology help', exact: true }).click();
  let dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Title', exact: true }).fill('Help with a presentation display');
  await dialog.getByRole('textbox', { name: 'Description', exact: true }).fill('Fictional demo: the second screen does not wake after the meeting room dock reconnects.');
  await dialog.getByRole('button', { name: 'Review your details' }).click();
  await dialog.getByRole('button', { name: 'Submit request', exact: true }).click();
  await expect(dialog.getByText('VERIFIED IN SHAREPOINT')).toBeVisible();
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('navigation', { name: 'TechWeb scenarios' }).getByRole('button', { name: 'My requests', exact: true }).click();
  await page.getByRole('button').filter({ hasText: 'Help with a presentation display' }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Add an update', exact: true }).fill('Fictional follow-up: reconnecting the cable restored the display.');
  await dialog.getByRole('button', { name: 'Send update', exact: true }).click();
  await expect(dialog.getByText('Fictional follow-up: reconnecting the cable restored the display.', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Confirm resolution', exact: true }).click();
  await expect(dialog.getByRole('button', { name: 'Reopen request', exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Reopen request', exact: true }).click();
  await dialog.getByRole('button', { name: 'Edit details' }).click();
  await dialog.getByRole('textbox', { name: 'Title', exact: true }).fill('Help with the meeting room display');
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await expect(dialog.getByText('Leave your unsaved changes?')).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await dialog.getByRole('button', { name: 'Review your details' }).click();
  await dialog.getByRole('button', { name: 'Save changes', exact: true }).click();
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('button').filter({ hasText: 'Help with the meeting room display' })).toBeVisible();
  expect(await page.evaluate(() => (window as any).fixture.data.Requests.find((r: any) => r.Title === 'Help with the meeting room display').Status)).toBe('Open');
});

test('story detail stays independent, Escape restores focus and list edits change chart geometry', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Follow a possibility' });
  await trigger.click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'A small idea. A world of possibility.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'A world of possibility. Made by us.' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeVisible();
  await trigger.click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'A small idea. A world of possibility.' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
  const path = page.getByRole('img', { name: 'Illustrative closing-price history, USD; exact values below' }).locator('path');
  const before = await path.getAttribute('d');
  await page.evaluate(() => { const f=(window as any).fixture; f.data.Market[f.data.Market.length-1].Close += 40; });
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(path).not.toHaveAttribute('d', before!);
});

test('news creation, bookmark, learning review and calendar download', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Home scenarios' }).getByRole('button', { name: 'News & stories', exact: true }).click();
  await page.getByRole('button', { name: 'Create a story' }).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('textbox', {name:'Title',exact:true}).fill('A new perspective from the studio');
  await dialog.getByRole('textbox', {name:'Category',exact:true}).fill('Innovation');
  await dialog.getByRole('textbox', {name:'Summary',exact:true}).fill('An original fictional story for our shared working day.');
  await dialog.getByRole('textbox', {name:'Body',exact:true}).fill('A different perspective can begin a useful conversation. This is an editable demonstration article.');
  await dialog.getByRole('button',{name:'Review your details'}).click();
  await dialog.getByRole('button',{name:'Publish to the site'}).click();
  await dialog.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('button',{name:'Save A new perspective from the studio',exact:true}).click();
  await page.getByRole('navigation',{name:'Home scenarios'}).getByRole('button',{name:'Saved',exact:true}).click();
  await expect(page.getByRole('heading',{name:'A new perspective from the studio'})).toBeVisible();
  await page.getByRole('navigation',{name:'Home scenarios'}).getByRole('button',{name:'Events',exact:true}).click();
  await page.getByRole('button').filter({hasText:'The possibility exchange'}).click();
  const download=page.waitForEvent('download');
  await dialog.getByRole('button',{name:'Download calendar file'}).click();
  expect((await download).suggestedFilename()).toBe('employee-hub-event.ics');
  await dialog.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'HRWeb',exact:true}).click();
  await page.getByRole('button',{name:'Mark reviewed',exact:true}).first().click();
  await expect(page.getByRole('button',{name:'Undo review',exact:true})).toBeVisible();
});

test('interrupted setup preserves user edits and the server seed anchor on retry', async ({ page }) => {
  await page.goto('/?setup');
  await page.getByRole('button',{name:'Start provisioning'}).waitFor();
  await page.evaluate(()=>{(window as any).fixture.failAfterCreates=13;});
  await page.getByRole('checkbox',{name:/Generate sample content/}).check();
  await page.getByRole('button',{name:'Start provisioning'}).click();
  await expect(page.getByText('Injected seed interruption',{exact:false})).toBeVisible();
  const before=await page.evaluate(()=>{
    const f=(window as any).fixture; const row=f.data.News[0]; row.Title='An editor’s preserved idea'; row.etag='"2"';
    const snapshot={id:row.Id,created:row.Created,setupCreated:f.data.Setup[0].Created};f.failAfterCreates=undefined;return snapshot;
  });
  await page.getByRole('button',{name:'Retry setup safely'}).click();
  await expect(page.getByRole('heading',{name:'A world of possibility. Made by us.'})).toBeVisible();
  const after=await page.evaluate(()=>{const f=(window as any).fixture;return {id:f.data.News[0].Id,created:f.data.News[0].Created,setupCreated:f.data.Setup[0].Created,title:f.data.News[0].Title,etag:f.data.News[0].etag,count:Object.values(f.data).reduce((n:number,rows:any)=>n+rows.length,0)};});
  expect(after).toMatchObject({...before,title:'An editor’s preserved idea',etag:'"2"',count:92});
});

test('two initializers use one conditional lease and the losing run cannot mark setup failed', async ({ page }) => {
  await page.goto('/?setup');
  await page.getByRole('button',{name:'Start provisioning'}).waitFor();
  const result=await page.evaluate(async ()=>{
    const run=(window as any).runSetup;
    const outcomes=await Promise.allSettled([run(),run()]);
    const f=(window as any).fixture;
    return {results:outcomes.map(r=>r.status),status:f.data.Setup[0].Status,lease:f.data.Setup[0].RunId,total:Object.values(f.data).reduce((n:number,rows:any)=>n+rows.length,0)};
  });
  expect(result.results.sort()).toEqual(['fulfilled','rejected']);
  expect(result).toMatchObject({status:'Ready',lease:'',total:92});
});

test('equipment request, cancellation and protected owner decision', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'TechWeb',exact:true}).click();
  await page.getByRole('navigation',{name:'TechWeb scenarios'}).getByRole('button',{name:'Devices & apps',exact:true}).click();
  await page.getByRole('button',{name:'Explore & request',exact:true}).nth(1).click();
  await page.getByRole('button',{name:'Request this equipment'}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('textbox',{name:'Title',exact:true}).fill('A dock for the hybrid workspace');
  await dialog.getByRole('textbox',{name:'Description',exact:true}).fill('Fictional request for a dock to connect a presentation display and accessible keyboard.');
  await dialog.getByRole('button',{name:'Review your details'}).click();
  await dialog.getByRole('button',{name:'Submit request',exact:true}).click();
  await dialog.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('navigation',{name:'TechWeb scenarios'}).getByRole('button',{name:'My requests',exact:true}).click();
  await page.getByRole('button').filter({hasText:'A dock for the hybrid workspace'}).click();
  await dialog.getByRole('button',{name:'Cancel equipment request'}).click();
  await expect(dialog.getByText('Equipment request cancelled. No order was placed.')).toBeVisible();
  await dialog.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('navigation',{name:'TechWeb scenarios'}).getByRole('button',{name:'Manager view',exact:true}).click();
  await page.getByRole('button').filter({hasText:'Workspace display request'}).click();
  await dialog.getByRole('textbox',{name:'Decision note',exact:true}).fill('Fictional approval: the shared display supports the team’s accessible presentation space.');
  await dialog.getByRole('button',{name:'Save decision'}).click();
  await expect(dialog.getByText('Approved',{exact:true}).first()).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Save decision'})).toHaveCount(0);
  expect(await page.evaluate(()=>(window as any).fixture.data.Decisions.length)).toBe(1);
});

test('responsive light/dark routes have no page overflow or serious accessibility violations', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'A world of possibility. Made by us.' })).toBeVisible();
  for (const width of [1440,768,390]) {
    await page.setViewportSize({width,height:1000});
    for (const workspace of ['Home','HRWeb','TechWeb']) {
      await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:workspace,exact:true}).click();
      await expect(page.getByText('Refreshing from SharePoint…',{exact:true})).toHaveCount(0);
      if(width===390 && workspace==='TechWeb') {
        expect(await page.evaluate(()=>{const card=document.querySelector('[class*="floatCard"]')!,caption=document.querySelector('[class*="heroPortrait"] > span')!;return card.getBoundingClientRect().top-caption.getBoundingClientRect().bottom;})).toBeGreaterThanOrEqual(8);
      }
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
      if(width===1440) {
        const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
        expect(results.violations.filter(v=>['serious','critical'].includes(v.impact || ''))).toEqual([]);
      }
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:`test-results/${workspace}-${width}-light.png`,fullPage:true});
    }
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  for(const workspace of ['Home','HRWeb','TechWeb']) {
    await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:workspace,exact:true}).click();
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:`test-results/${workspace}-1440-dark.png`,fullPage:true});
    const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(results.violations.filter(v=>['serious','critical'].includes(v.impact || ''))).toEqual([]);
  }
});

test('detail errors stay local, retry reads fresh, and unsent conversation text is guarded', async ({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Follow a possibility'}).waitFor();
  await page.evaluate(()=>{(window as any).fixture.failList='News';});
  await page.getByRole('button',{name:'Follow a possibility'}).click();
  await expect(page.getByRole('dialog').getByText('Injected detail read failure',{exact:false})).toBeVisible();
  await expect(page.getByRole('heading',{name:'A world of possibility. Made by us.'})).toBeVisible();
  await page.evaluate(()=>{(window as any).fixture.failList=undefined;});
  await page.getByRole('dialog').getByRole('button',{name:'Try again'}).click();
  await expect(page.getByRole('dialog').getByText('A small idea. A world of possibility.',{exact:true}).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'TechWeb',exact:true}).click();
  await page.getByRole('button').filter({hasText:'Display connection needs a hand'}).click();
  await page.getByRole('textbox',{name:'Add an update',exact:true}).fill('An unsent fictional update');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Leave this unsent update?')).toBeVisible();
  await page.getByRole('button',{name:'Keep composing'}).click();
  await expect(page.getByRole('textbox',{name:'Add an update',exact:true})).toHaveValue('An unsent fictional update');
});

test('the same application mounts twice with independent themes, navigation and cleanup', async ({page})=>{
  await page.goto('/?two');
  const first=page.locator('#root'),second=page.locator('#second-root');
  await expect(first.getByRole('heading',{name:'A world of possibility. Made by us.'})).toBeVisible();
  await expect(second.getByRole('heading',{name:'A world of possibility. Made by us.'})).toBeVisible();
  await first.getByRole('button',{name:'Switch to dark mode'}).click();
  await expect(second.getByRole('button',{name:'Switch to dark mode'})).toBeVisible();
  await second.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'HRWeb',exact:true}).click();
  await expect(second.getByRole('heading',{name:'Hello, Jordan.'})).toBeVisible();
  await expect(first.getByRole('heading',{name:'A world of possibility. Made by us.'})).toBeVisible();
  expect(await page.evaluate(()=>{const ids=[...document.querySelectorAll('main')].map(e=>e.id);return new Set(ids).size===ids.length;})).toBe(true);
  await page.evaluate(()=>(window as any).unmountFirst());
  await expect(first.getByRole('heading')).toHaveCount(0);
  await second.getByRole('navigation',{name:'HRWeb scenarios'}).getByRole('button',{name:'Career',exact:true}).click();
  await expect(second.getByRole('heading',{name:'Keep your curiosity. Build your next.'})).toBeVisible();
});

test('time-away planning persists weekdays and rejects a fresh overlap', async ({page})=>{
  await page.goto('/');
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'HRWeb',exact:true}).click();
  await page.getByRole('button',{name:'Plan time away',exact:true}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('textbox',{name:'Title',exact:true}).fill('A fictional week to recharge');
  await dialog.getByRole('textbox',{name:'Description',exact:true}).fill('Fictional time-away planning with a clear handover and no private reason.');
  const dates=await page.evaluate(()=>{const start=new Date();start.setDate(start.getDate()+14);const end=new Date(start);end.setDate(end.getDate()+4);return [start.toISOString().slice(0,10),end.toISOString().slice(0,10)];});
  await dialog.locator('input[type=date]').nth(0).fill(dates[0]);
  await dialog.locator('input[type=date]').nth(1).fill(dates[1]);
  await dialog.getByRole('button',{name:'Review your details'}).click();
  await dialog.getByRole('button',{name:'Submit request',exact:true}).click();
  await expect(dialog.getByText('VERIFIED IN SHAREPOINT')).toBeVisible();
  const result=await page.evaluate(()=>(window as any).fixture.data.Requests.find((r:any)=>r.Title==='A fictional week to recharge'));
  expect(result.Workspace).toBe('HRWeb'); expect(result.Days).toBeGreaterThan(0);
  await dialog.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('button',{name:'Plan time away',exact:true}).click();
  await dialog.getByRole('textbox',{name:'Title',exact:true}).fill('An overlapping fictional plan');
  await dialog.getByRole('textbox',{name:'Description',exact:true}).fill('Fictional overlapping planning example that must be rejected.');
  await dialog.locator('input[type=date]').nth(0).fill(dates[0]);
  await dialog.locator('input[type=date]').nth(1).fill(dates[1]);
  await dialog.getByRole('button',{name:'Review your details'}).click();
  await expect(dialog.getByText('This overlaps an existing time-away plan.',{exact:false})).toBeVisible();
});

test('event creation and editing use real dates and list-backed read-back', async ({page})=>{
  await page.goto('/');
  await page.getByRole('navigation',{name:'Home scenarios'}).getByRole('button',{name:'Events',exact:true}).click();
  await page.getByRole('button',{name:'Create an event'}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('textbox',{name:'Title',exact:true}).fill('An exchange of useful perspectives');
  await dialog.getByRole('textbox',{name:'Summary',exact:true}).fill('A fictional gathering to share practical ideas across teams.');
  await dialog.getByRole('textbox',{name:'Body',exact:true}).fill('Bring one useful question and a little curiosity. This is a fictional event for local review.');
  const day=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+5);return d.toISOString().slice(0,10);});
  await dialog.locator('input[type=datetime-local]').nth(0).fill(`${day}T14:00`);
  await dialog.locator('input[type=datetime-local]').nth(1).fill(`${day}T15:00`);
  await dialog.getByRole('button',{name:'Review your details'}).click();
  await dialog.getByRole('button',{name:'Publish to the site'}).click();
  await dialog.getByRole('button',{name:'Done',exact:true}).click();
  await page.getByRole('button').filter({hasText:'An exchange of useful perspectives'}).click();
  await dialog.getByRole('button',{name:'Edit details'}).click();
  await dialog.getByRole('textbox',{name:'Title',exact:true}).fill('A wider exchange of perspectives');
  await dialog.getByRole('button',{name:'Review your details'}).click();
  await dialog.getByRole('button',{name:'Save changes',exact:true}).click();
  await dialog.getByRole('button',{name:'Done',exact:true}).click();
  await expect(page.getByRole('button').filter({hasText:'A wider exchange of perspectives'})).toBeVisible();
});

test('read-only setup has no write route and reduced-motion art decodes', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?setup&readonly');
  await expect(page.getByText('A site owner with Manage Lists and Manage Permissions needs to complete setup.',{exact:false})).toBeVisible();
  await expect(page.getByRole('button',{name:'Start provisioning'})).toHaveCount(0);
  expect(await page.evaluate(()=>(window as any).fixture.writes)).toBe(0);
  expect(await page.locator('picture img').evaluate(async (img:HTMLImageElement)=>{await img.decode();return img.naturalWidth>0 && (img.currentSrc.includes('.svg') || img.currentSrc.startsWith('data:image/svg+xml'));})).toBe(true);
});

test('manager reporting changes with source facts, period and exact export', async ({page})=>{
  await page.goto('/');
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'TechWeb',exact:true}).click();
  await page.getByRole('navigation',{name:'TechWeb scenarios'}).getByRole('button',{name:'Manager view',exact:true}).click();
  const chart=page.getByRole('img',{name:'Requests received by week; exact values in the table below'}).locator('path');
  const before=await chart.getAttribute('d');
  await page.evaluate(()=>{const rows=(window as any).fixture.data.Requests; rows.find((r:any)=>r.Workspace==='TechWeb').Requested=new Date().toISOString();});
  await page.getByRole('button',{name:'Refresh',exact:true}).click();
  await expect(chart).not.toHaveAttribute('d',before!);
  await page.getByRole('button',{name:'8 weeks',exact:true}).click();
  await expect(page.getByRole('table').getByRole('row')).toHaveCount(9);
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download this report'}).click();
  expect((await download).suggestedFilename()).toBe('employee-hub-support.csv');
});

test('keynote and short-height form layouts retain readable content and keyboard focus', async ({page})=>{
  await page.setViewportSize({width:1920,height:1080});
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'A world of possibility. Made by us.'})).toBeVisible();
  await page.screenshot({path:'test-results/Home-1920-keynote.png',fullPage:true});
  await page.setViewportSize({width:1024,height:600});
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'TechWeb',exact:true}).click();
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  const trigger=page.getByRole('button',{name:'Get technology help',exact:true});
  await trigger.click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.getByRole('textbox',{name:'Title',exact:true})).toBeVisible();
  for(let i=0;i<15;i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate(el=>el.contains(el.ownerDocument.activeElement))).toBe(true);
  }
  const a11y=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(a11y.violations.filter(v=>['serious','critical'].includes(v.impact || ''))).toEqual([]);
  await page.screenshot({path:'test-results/TechWeb-short-height-form-dark.png'});
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('data directory exposes source lists and packaged third-party attributions', async ({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Data & lists',exact:true}).click();
  const dialog=page.getByRole('dialog');
  await expect(dialog.getByRole('link')).toHaveCount(13);
  await dialog.getByText('Third-party software notices',{exact:true}).click();
  await expect(dialog.locator('pre')).toContainText('Mike Bostock');
  await expect(dialog.locator('pre')).toContainText('Permission is hereby granted');
  await dialog.getByRole('button',{name:'Done',exact:true}).click();
  await expect(dialog).toHaveCount(0);
});

test('stalled readiness aborts with a useful retry and no provisioning writes', async ({page})=>{
  await page.clock.install();
  await page.goto('/?setup&stall');
  await expect(page.getByText('Checking this site without making changes…', {exact:true})).toBeVisible();
  await page.clock.fastForward(30001);
  await expect(page.getByText('Site readiness checks exceeded 30 seconds.', {exact:false})).toBeVisible();
  expect(await page.evaluate(()=>(window as any).fixture.writes)).toBe(0);
  await page.evaluate(()=>{(window as any).fixture.stallInspection=false;});
  await page.getByRole('button', {name:'Try again',exact:true}).click();
  await expect(page.getByRole('button', {name:'Start provisioning',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>(window as any).fixture.writes)).toBe(0);
});

test('every scenario renders real content and all referenced images decode', async ({page})=>{
  const errors: string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', {name:'A world of possibility. Made by us.',level:1})).toBeVisible();
  let scenarios=0;
  const images=new Set<string>();
  const destinations:Record<string,Record<string,string>>={
    Home:{
      Today:'A world of possibility. Made by us.',
      'News & stories':'A wider view. A closer connection.',
      'Around the world':'The world feels a little closer.',
      Events:'Make a little room for possibility.',
      Saved:'Good things. Kept close.'
    },
    HRWeb:{
      'For you':'Hello, Alex.',
      Benefits:'Big moments. Human support.',
      Career:'Keep your curiosity. Build your next.',
      'Workplace resources':'Less looking around. More getting on.',
      'Pay, stock, & rewards':'See the whole picture. Keep the detail clear.',
      'My HR requests':'A human question. A clearer next step.'
    },
    TechWeb:{
      'My day':'More flow. Less friction.',
      'My requests':'Less chasing. More clarity.',
      'Devices & apps':'Tools for your kind of work.',
      'Service health':'See the picture. Plan your next step.',
      'Manager view':'See the friction. Help the flow.'
    }
  };
  for(const [workspace,pages] of Object.entries(destinations)) {
    await page.getByRole('navigation', {name:'Primary navigation'}).getByRole('button', {name:workspace,exact:true}).click();
    const nav=page.getByRole('navigation', {name:`${workspace} scenarios`});
    expect(await nav.getByRole('button').allTextContents()).toEqual(Object.keys(pages));
    for(const [name,title] of Object.entries(pages)) {
      await nav.getByRole('button', {name,exact:true}).click();
      await expect(page.getByText('Refreshing from SharePoint…', {exact:true})).toHaveCount(0);
      await expect(page.getByRole('main').getByRole('heading', {name:title,level:1,exact:true})).toBeVisible();
      await expect(page.getByRole('alert')).toHaveCount(0);
      const decoded=await page.locator('img,svg image').evaluateAll(async pictures=>Promise.all(pictures.map(async element=>{
        let image:HTMLImageElement;
        if(element instanceof HTMLImageElement) { image=element; image.loading='eager'; }
        else if(element instanceof SVGImageElement) { image=new Image(); image.src=element.href.baseVal; }
        else throw new Error('Unexpected image element');
        await image.decode(); return {src:image.currentSrc,valid:image.naturalWidth>0};
      })));
      for(const image of decoded) { expect(image.valid).toBe(true); images.add(image.src); }
      scenarios++;
    }
  }
  expect(scenarios).toBe(16);
  expect(images.size).toBeGreaterThanOrEqual(10);
  expect(errors).toEqual([]);
});
