import { test, expect, type Locator } from '@playwright/test';
import { launchSamples } from '../src/data/samples';
import { type Board, validateWork } from '../src/data/model';

test('launch tasks adapt to the project, not English stage names or sequential IDs',()=>{
  for(const count of [2,3,5,10,14]){
    const board:Board={
      name:'Test',context:'',mission:'Test',brand:'Form',newsEnabled:true,hasAnnouncementList:true,
      today:'2027-01-15',readAt:new Date(),start:'2027-01-01',end:'2027-03-01',canAdd:true,canEdit:true,tasks:[],
      team:[1,2,3,4].map(n=>({id:10*n,principal:n,key:`site:${n}`,name:`Person ${n}`,active:n!==4})),
      stages:Array.from({length:count},(_,i)=>({id:20-i,title:`Phase ${i}`})),
      dates:['2027-01-01','2027-01-19','2027-03-01'].map((day,i)=>({day,title:`Date ${i}`,key:`date-${i}`,id:51+i,state:'Upcoming',detail:''}))
    };
    const batch=launchSamples(board,true,'12345678-0000-4000-8000-000000000000');
    expect(batch.tasks).toHaveLength(10);
    expect(batch.announcements).toHaveLength(5);
    expect(new Set(batch.tasks.map(t=>t.stage)).size).toBe(Math.min(count,10));
    expect(new Set(batch.tasks.map(t=>t.milestone)).size).toBe(3);
    expect(batch.tasks.filter(t=>!t.owner)).toHaveLength(1);
    for(const id of [10,20,30])expect(batch.tasks.filter(t=>t.owner===id)).toHaveLength(3);
    for(const task of batch.tasks){
      expect(validateWork(task,board)).toBe('');
      expect(task.details).toContain('Fictional sample task');
      if(task.due)expect(task.due>=board.start && task.due<=board.end).toBe(true);
    }
    expect(launchSamples({...board,dates:[],newsEnabled:false},false).announcements).toHaveLength(0);
    expect(()=>launchSamples({...board,team:[]},false)).toThrow(/active teammate/);
  }
});

for(const scenario of ['wizard','settings','tasks-only']){
  test(`FlowPilot samples: ${scenario}`,async({page})=>{
    await page.goto(scenario==='tasks-only'?'/':'/?pauseSamples=1');
    const button=(name:string):Locator=>page.getByRole('button',{name,exact:true});
    const next=():Promise<void>=>button('Continue').click();
    await button('Set up project').click();
    await page.getByLabel('Start date').fill('2027-01-01');
    await page.getByLabel('End date').fill('2027-03-12');
    await page.getByLabel('Mission statement').fill('Launch a simpler way to approve orders.');
    await next();await next();
    if(scenario==='settings'){
      await page.getByRole('combobox').fill('Bea');
      await page.getByRole('menuitemcheckbox',{name:/Bea Pilot/}).click();
    }
    await next();await next();
    for(const [i,day] of ['2027-01-30','2027-02-19'].entries()){
      await page.getByLabel(`Milestone ${i+1}`).fill(`Checkpoint ${i+1}`);
      await page.getByLabel('Target date').nth(i).fill(day);
    }
    await next();
    const news=page.getByRole('switch',{name:'Enable announcements'});
    const samples=page.getByRole('switch',{name:'Generate sample content'});
    await expect(news).not.toBeChecked();
    await expect(samples).not.toBeChecked();
    if(scenario!=='tasks-only')await news.click();
    if(scenario!=='settings')await samples.click();
    if(scenario==='wizard'){
      await expect(page.getByRole('checkbox',{name:'Include 5 sample announcements'})).toBeChecked();
      await expect(page.getByText('23 project records + 1 setup record')).toBeVisible();
    }
    if(scenario==='tasks-only')await expect(page.getByText('10 tasks · 0 announcements')).toBeVisible();
    await expect(page.locator('#counter')).toBeEmpty();
    await button('Start provisioning').click();
    if(scenario==='wizard'){
      await expect(page.getByRole('alert')).toContainText('403');
      await button('Retry').click();
      await button('Resume provisioning').click();
    }
    if(scenario==='settings'){
      await button('Add work').click();
      await page.getByRole('textbox',{name:'Title'}).fill('Existing work');
      await button('Save work').click();
      await expect(page.getByText('Existing work',{exact:true})).toBeVisible();
      const before=await page.locator('#counter').innerText();
      await button('Project settings').click();
      await button('Generate sample content').click();
      await expect(page.locator('.samplePreview li')).toHaveCount(15);
      const assignment=page.locator('.samplePreview li').nth(1);
      const first=await assignment.innerText();
      await button('Shuffle assignments').click();
      await expect(assignment).not.toHaveText(first);
      await button('Cancel').click();
      await expect(page.locator('#counter')).toHaveText(before.trim());
      await button('Generate sample content').click();
      await button('Add sample content').click();
      await expect(page.getByRole('alert')).toContainText('4 items verified');
      await button('Retry batch').click();
      await expect(page.getByRole('status')).toContainText('Added 10 tasks and 5 announcements');
      await button('Done').click();
      await expect(page.getByText('Existing work',{exact:true})).toBeVisible();
    }
    await expect(page.locator('.card')).toHaveCount(scenario==='settings'?11:10);
    await expect(page.getByText('Choose the first pilot workflow',{exact:true})).toHaveCount(1);
    await button('Refresh').click();
    await expect(button('Refresh')).toHaveAttribute('aria-busy','false');
    await expect(page.locator('.card')).toHaveCount(scenario==='settings'?11:10);
    const tab=page.getByRole('navigation').getByRole('button',{name:/Announcements/});
    if(scenario==='tasks-only')await expect(tab).toHaveCount(0);
    else{
      await expect(tab).toContainText('5');
      await tab.click();
      await expect(page.locator('.newsRow')).toHaveCount(5);
      await expect(page.getByRole('article')).toContainText('Fictional sample announcement');
    }
  });
}
