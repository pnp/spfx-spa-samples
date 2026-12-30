import { test, expect } from '@playwright/test';

test('empty SharePoint gutter follows both themes without resizing or global styling', async ({ page }) => {
  await page.goto('/?hostgutter');
  await expect(page.getByRole('heading', { name: 'A world of possibility. Made by us.' })).toBeVisible();
  const measure = () => page.evaluate(() => {
    const app = document.querySelector<HTMLElement>('#root > .fui-FluentProvider');
    const gutter = document.getElementById('sp-appBar');
    if (!app || !gutter) throw new Error('The review host is missing its app or gutter.');
    const a=app.getBoundingClientRect(),g=gutter.getBoundingClientRect();
    return { background:getComputedStyle(app).backgroundColor,gutterBackground:getComputedStyle(gutter).backgroundColor,x:a.x,width:a.width,height:a.height,gutterX:g.x,gutterWidth:g.width,scrollHeight:app.scrollHeight,scrollTop:app.scrollTop,bodyStyle:document.body.getAttribute('style') };
  });
  const light=await measure();
  expect(light.gutterBackground).toBe(light.background);
  expect(light.x).toBe(light.gutterWidth);
  expect(light.scrollHeight).toBeGreaterThan(light.height);
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  const dark=await measure();
  expect(dark.gutterBackground).toBe(dark.background);
  expect(dark.gutterBackground).not.toBe(light.gutterBackground);
  expect({x:dark.x,width:dark.width,gutterWidth:dark.gutterWidth,bodyStyle:dark.bodyStyle}).toEqual({x:light.x,width:light.width,gutterWidth:light.gutterWidth,bodyStyle:light.bodyStyle});
  await page.locator('#root > .fui-FluentProvider').evaluate(el=>el.scrollTo(0,600));
  const scrolled=await measure();
  expect(scrolled.scrollTop).toBeGreaterThan(0);
  expect(scrolled.gutterBackground).toBe(dark.background);
  await page.screenshot({path:'test-results/sharepoint-gutter-dark.png'});
  await page.getByRole('button',{name:'Switch to light mode'}).click();
  expect((await measure()).gutterBackground).toBe(light.background);
  await page.evaluate(() => {
    const state=window as Window & {unmountFirst:()=>void};
    state.unmountFirst();
  });
  await expect(page.locator('#sp-appBar')).toHaveCSS('background-color','rgb(243, 242, 241)');
});

test('container applications do not theme an enclosing SharePoint gutter', async ({page})=>{
  await page.goto('/?hostgutter&container');
  await expect(page.getByRole('heading',{name:'A world of possibility. Made by us.'})).toBeVisible();
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  await expect(page.locator('#sp-appBar')).toHaveCSS('background-color','rgb(243, 242, 241)');
});

test('SPA tab title follows workspaces, scenarios and search and restores on disposal', async ({page})=>{
  await page.goto('/?hostgutter');
  await expect(page).toHaveTitle('Home | Microsoft Employee Hub');
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'HRWeb',exact:true}).click();
  await expect(page).toHaveTitle('HRWeb | Microsoft Employee Hub');
  await page.getByRole('navigation',{name:'HRWeb scenarios'}).getByRole('button',{name:'Benefits',exact:true}).click();
  await expect(page).toHaveTitle('Benefits | HRWeb | Microsoft Employee Hub');
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'TechWeb',exact:true}).click();
  await expect(page).toHaveTitle('TechWeb | Microsoft Employee Hub');
  await page.getByRole('navigation',{name:'TechWeb scenarios'}).getByRole('button',{name:'My requests',exact:true}).click();
  await expect(page).toHaveTitle('My requests | TechWeb | Microsoft Employee Hub');
  await page.getByRole('textbox',{name:'Search TechWeb'}).fill('access');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await expect(page).toHaveTitle('Search | TechWeb | Microsoft Employee Hub');
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  await expect(page).toHaveTitle('Search | TechWeb | Microsoft Employee Hub');
  await page.getByRole('button',{name:'Clear search'}).click();
  await expect(page).toHaveTitle('My requests | TechWeb | Microsoft Employee Hub');
  await page.evaluate(() => (window as Window & {unmountFirst:()=>void}).unmountFirst());
  await expect(page).toHaveTitle('Employee Hub - isolated visual review');
});

test('container navigation leaves the owning browser tab title unchanged', async ({page})=>{
  await page.goto('/');
  await page.getByRole('navigation',{name:'Primary navigation'}).getByRole('button',{name:'HRWeb',exact:true}).click();
  await page.getByRole('navigation',{name:'HRWeb scenarios'}).getByRole('button',{name:'Career',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Keep your curiosity. Build your next.'})).toBeVisible();
  await expect(page).toHaveTitle('Employee Hub - isolated visual review');
});

test('SPA setup and setup errors have descriptive tab titles', async ({page})=>{
  await page.goto('/?setup&hostgutter');
  await expect(page).toHaveTitle('Set up | Microsoft Employee Hub');
  await page.getByRole('checkbox',{name:/Generate sample content/}).check();
  await page.evaluate(()=>{const state=window as Window & {fixture:{failAfterCreates?:number}};state.fixture.failAfterCreates=0;});
  await page.getByRole('button',{name:'Start provisioning'}).click();
  await expect(page.getByText('Injected seed interruption',{exact:false})).toBeVisible();
  await expect(page).toHaveTitle('Setup needs attention | Microsoft Employee Hub');
});
