import { chromium, expect } from '@playwright/test';
import { createServer } from 'vite';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

// Local review only. Drive the actual wizard and UI, never a signed-in browser or an external web.
const server = await createServer({server:{host:'127.0.0.1',port:0,strictPort:false}});
let browser;
try {
  await server.listen();
  const origin = new URL(server.resolvedUrls.local[0]).origin;
  if (new URL(origin).hostname !== '127.0.0.1') throw new Error('Gallery capture requires loopback.');
  browser = await chromium.launch({channel:'chrome'});
  const page = await browser.newPage({
    viewport:{width:1440,height:1000}, colorScheme:'light', reducedMotion:'reduce', locale:'en-GB'
  });
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin ? route.continue() : route.abort());
  await page.clock.setFixedTime(new Date('2027-02-16T09:30:00Z'));
  await page.goto(origin);
  const button = name=>page.getByRole('button',{name,exact:true});
  const next = ()=>button('Continue').click();
  const app = page.locator('#app');
  await mkdir('assets',{recursive:true});
  const capture = async (file,overlay=false)=>{
    await page.mouse.move(0,0);
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all(Array.from(document.images,image=>image.decode()));
      for (const a of document.getAnimations()) if (a.effect?.getTiming().iterations!==Infinity) a.finish();
    });
    await expect(page.getByRole('alert')).toHaveCount(0);
    const path=join('assets',file+'.png');
    if(overlay) await page.screenshot({path,animations:'disabled'});
    else await app.screenshot({path,animations:'disabled'});
    console.log(path);
  };
  await button('Set up project').click();
  await page.getByLabel('Project name').fill('FlowPilot');
  await page.getByLabel('Start date').fill('2027-01-01');
  await page.getByLabel('End date').fill('2027-03-12');
  await page.getByLabel('Mission statement').fill('One request. One clear decision.');
  await page.getByLabel('What does success look like?').fill('Route purchase requests to the right approver without copying details between inboxes.');
  await next();
  await capture('themes');
  await next();
  await page.getByRole('combobox').fill('Bea');
  await page.getByRole('menuitemcheckbox',{name:/Bea Pilot/}).click();
  await next();
  await next();
  const milestones=[
    ['Map the handoffs','2027-01-08','Follow one request from the inbox to a purchase order.'],
    ['Review the workflow','2027-02-19','Test both approval routes and a duplicate request.'],
    ['Start the pilot','2027-03-03','Invite the first team and collect exceptions.'],
    ['Share the results','2027-03-12','Compare handling time and agree on the next workflow.']
  ];
  for(const [i,[title,date,detail]] of milestones.entries()){
    if(i>=2) await button('Add milestone').click();
    await page.getByLabel(`Milestone ${i+1}`).fill(title);
    await page.getByLabel('Target date').nth(i).fill(date);
    await page.getByLabel('Detail',{exact:true}).nth(i).fill(detail);
    await page.getByLabel('Status',{exact:true}).nth(i).selectOption({label:['Done','In review','Upcoming','Upcoming'][i]});
  }
  await next();
  await page.getByRole('switch',{name:'Enable announcements'}).click();
  await page.getByRole('switch',{name:'Generate sample content'}).click();
  await expect(page.locator('#counter')).toBeEmpty();
  await capture('setup');
  await button('Start provisioning').click();
  await expect(page.locator('.card')).toHaveCount(10);
  await expect(page.locator('nav')).toContainText('Announcements5');
  await capture('preview');
  await page.getByRole('button',{name:/Connect the shared request inbox/}).click();
  await expect(page.getByLabel('What’s in the way?')).toHaveValue(/test mailbox/);
  await capture('work-item',true);
  await button('Cancel').click();
  await button('Roadmap').click();
  await expect(page.locator('.moment')).toHaveCount(4);
  await capture('roadmap');
  await button('Brief').click();
  await expect(button('Edit brief')).toBeVisible();
  await capture('brief');
  await page.getByRole('navigation').getByRole('button',{name:/Announcements/}).click();
  await expect(page.locator('.newsRow')).toHaveCount(5);
  await page.locator('.newsRow').filter({hasText:'Two approval routes to try'}).click();
  await capture('announcements');
  await button('Progress').click();
  await button('Use dark mode').click();
  await expect(page.getByRole('img',{name:'20% complete'})).toBeVisible();
  await capture('progress');
  await button('Use light mode').click();
  await button('Board').click();
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('combobox',{name:'Work stage'}).selectOption({label:'In progress (3)'});
  await expect(page.locator('.card')).toHaveCount(3);
  await capture('phone');
  expect(errors).toEqual([]);
} finally {
  await browser?.close();
  await server.close();
}
