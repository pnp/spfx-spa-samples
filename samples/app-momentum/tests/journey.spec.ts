import { test,expect,type Locator,type Page } from '@playwright/test';

async function actionColors(button:Locator):Promise<{fill:string;ink:string}> {
  return button.evaluate(el=>{
    // Fluent transitions from disabled while the editor loads its item.
    for(const animation of el.getAnimations())if(animation instanceof CSSTransition)animation.finish();
    const style=getComputedStyle(el);
    const luminance=(color:string):number=>{
      const rgb=color.match(/\d+/g);
      if(!rgb || rgb.length!==3)throw new Error(`Expected an opaque button color: ${color}`);
      const [r,g,b]=rgb.map(channel=>{
        const v=Number(channel)/255;
        return v<=0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4;
      });
      return .2126*r+.7152*g+.0722*b;
    };
    const fill=style.backgroundColor, ink=style.color;
    const [a,b]=[luminance(fill),luminance(ink)].sort((x,y)=>x-y);
    if((b+.05)/(a+.05)<4.5)throw new Error(`Insufficient contrast on ${el.textContent}: ${ink} on ${fill}`);
    return {fill,ink};
  });
}

for (const role of ['member','no-manage','no-edit','unverified']) {
  test(`setup stays disabled for ${role}`,async({page})=>{
    await page.goto(`/?role=${role}`);
    await expect(page.getByText(/missing the lists Momentum needs/)).toBeVisible();
    await expect(page.getByText(/Ask a site owner/)).toBeVisible();
    const setup=page.getByRole('button',{name:'Set up project'});
    await expect(setup).toBeDisabled();
    await page.getByRole('button',{name:'Check again'}).click();
    await expect(setup).toBeDisabled();
    await expect(page.locator('#counter')).toBeEmpty();
  });
}
for(const resume of [false,true]){
  test(`setup, capture, move, read-back and progress ${resume?'after interruption':'on a clean site'}`,async({page},info)=>{
    const errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    if(!resume)await page.clock.install();
    await page.goto(resume?'/?interrupt=1':'/');
    const button=(name:string):Locator=>page.getByRole('button',{name,exact:true});
    const next=():Promise<void>=>button('Continue').click();
    await expect(page.getByText(/You have permission to set up Momentum/)).toBeVisible();
    await expect(button('Set up project')).toBeEnabled();
    await button('Set up project').click();
    await page.getByLabel('Start date').fill('2026-11-12');
    await page.getByLabel('End date').fill('2026-12-18');
    await page.getByLabel('Mission statement').fill('Good ideas need a way forward.');
    await page.getByLabel('What does success look like?').fill('Test a lighter knit with real runners before the first production run.');
    await next();
    await expect(page.locator('main img')).toHaveCount(4);
    await next();
    const search=page.getByRole('combobox');
    await search.fill('Bea');
    await page.getByRole('menuitemcheckbox',{name:/Bea Pilot/}).click();
    await next();
    if(!resume){
      await button('Add stage').click();
      await page.getByLabel('Stage 4',{exact:true}).fill('Paused');
    }
    await next();
    for(const [i,title] of ['Frame the opportunity','Review the prototype','Prepare the pilot','Tell the launch story'].entries()){
      if(i>=2)await button('Add milestone').click();
      await page.getByLabel(`Milestone ${i+1}`).fill(title);
      await page.getByLabel('Target date').nth(i).fill(['2026-11-12','2026-11-20','2026-12-04','2026-12-18'][i]);
    }
    await next();
    if(resume)await page.getByRole('switch',{name:'Enable announcements'}).click();
    await expect(page.getByText(resume?'7 lists':'6 lists',{exact:true})).toBeVisible();
    await expect(page.locator('#counter')).toBeEmpty();
    await button('Start provisioning').click();
    if(resume){
      await expect(page.getByRole('alert')).toContainText('403');
      await button('Retry').click();
      await button('Resume provisioning').click();
    }
    await button('Add work').click();
    await page.getByRole('textbox',{name:'Title',exact:true}).fill('Test the sample intake flow');
    if(!resume){
      await page.getByLabel('Priority').selectOption('High');
      await page.getByRole('checkbox',{name:'Blocked'}).check();
      await page.getByLabel('Due date').fill('2020-01-10');
    }
    await button('Save work').click();
    const card=page.getByRole('button',{name:/Test the sample intake flow/});
    await expect(card).toContainText('Unassigned');
    if(!resume){
      await expect(card.getByText('High',{exact:true})).toBeVisible();
      await expect(card.getByText('Blocked',{exact:true})).toBeVisible();
      await expect(card).toContainText('Overdue');
      const lanes=page.getByLabel('Work stages');
      await expect(lanes.locator('section')).toHaveCount(5);
      for(const width of [1280,1440,1861]){
        await page.setViewportSize({width,height:1000});
        expect(await lanes.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
      }
      await page.setViewportSize({width:1440,height:1000});
    }
    await page.screenshot({path:info.outputPath('board.png'),fullPage:true});
    const rowReads=():Promise<string[]>=>page.evaluate(()=>window.momentumReads.filter(name=>name!=='versions'));
    await page.evaluate(()=>{window.momentumReads=[];});
    if(!resume){
      await page.clock.fastForward(61000);
      await expect.poll(()=>page.evaluate(()=>window.momentumReads)).toEqual(['versions']);
      await expect(button('Refresh')).toHaveAttribute('aria-busy','false');
      expect(await rowReads()).toEqual([]);
    }
    await card.dragTo(page.getByRole('heading',{name:'In progress'}));
    await button('Save and move').click();
    await expect(page.getByRole('alert')).toContainText('owner');
    await page.getByRole('combobox',{name:'Owner'}).click();
    await page.getByRole('option',{name:'Bea Pilot'}).click();
    await page.getByLabel('Due date').fill('2026-11-21');
    if(!resume)await page.getByRole('checkbox',{name:'Blocked'}).uncheck();
    await button('Save and move').click();
    await expect(card).toContainText('21 Nov');
    await expect(card).not.toContainText('Blocked');
    expect(await rowReads()).toEqual(['Momentum Work']);
    await card.click();
    await expect(page.getByRole('combobox',{name:'Owner'})).toHaveValue('Bea Pilot');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const writes=await page.locator('#counter').innerText();
    await page.evaluate(()=>{window.momentumReads=[];});
    await button('Progress').click();
    await expect(page.getByRole('img',{name:'In progress: 1'}).locator('rect')).toHaveAttribute('width','100');
    await expect(page.getByRole('region')).toHaveCount(4);
    await expect(page.getByRole('img',{name:'0% complete'})).toBeVisible();
    await expect(button('Bea Pilot: 1 task')).toBeVisible();
    await expect(button('Alex Quinn: 0 tasks')).toBeVisible();
    await expect(page.locator('main[aria-busy=false]')).toBeVisible();
    if(!resume){
      await button('Project settings').click();
      const picker=page.getByRole('dialog',{name:'Project settings'});
      for(const mode of ['light','dark']){
        await picker.getByRole('combobox').selectOption(mode);
        const palettes=[];
        for(const theme of ['Relay','Forge','Form','Pulse']){
          await picker.getByRole('button',{name:theme}).click();
          await expect(page.locator('[data-preview=true]')).toHaveAttribute('data-brand',theme);
          const palette=await page.locator('main').evaluate(el=>{
            const style=(selector:string):CSSStyleDeclaration=>getComputedStyle(el.querySelector(selector)!);
            return {
              ring:style('circle:last-child').stroke,
              final:style('[data-tone=complete] rect').fill,
              active:style('[data-tone=action] rect').fill,
              headline:style('h1 em').color,
              owner:style('[aria-label="Open work by owner"] rect').fill,
              soon:style('[data-tone=soon] i').backgroundColor,
              later:style('[data-tone=later] i').backgroundColor
            };
          });
          expect(palette.ring).toBe(palette.final);
          expect(palette.active).toBe(palette.headline);
          expect(palette.soon).not.toBe(palette.later);
          palettes.push(palette);
        }
        for(const token of ['ring','active','owner','soon','later'] as const)
          expect(new Set(palettes.map(p=>p[token])).size).toBe(4);
      }
      await picker.getByRole('button',{name:'Cancel'}).click();
      await expect(page.locator('[data-preview=false]')).toHaveAttribute('data-brand','Relay');
    }
    await button('Bea Pilot: 1 task').click();
    const data=page.getByRole('dialog');
    await expect(data.getByRole('table',{name:'Matching tasks'})).toContainText('Test the sample intake flow');
    await expect(page.locator('main svg[aria-label="In progress: 1"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(data).toHaveCount(0);
    await button('View data: Open work by due date').click();
    await expect(data.getByText('Next 7 days',{exact:true})).toBeVisible();
    await button('Close data').click();
    await expect(data).toHaveCount(0);
    expect(await rowReads()).toEqual([]);
    await button('Refresh').click();
    await expect.poll(()=>page.evaluate(()=>window.momentumReads.filter(name=>name==='Momentum Work').length)).toBe(1);
    await expect(button('Refresh')).toHaveAttribute('aria-busy','false');
    await button('Use dark mode').click();
    await page.setViewportSize({width:375,height:812});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375);
    await page.setViewportSize({width:1440,height:1000});
    await button('Board').click();
    await button('Collapse').click();
    await expect(card).toContainText('21 Nov');
    await page.setViewportSize({width:375,height:812});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375);
    await expect(page.locator('#counter')).toHaveText(writes.trim());
    await expect(button('System')).toHaveCount(0);
    await button('Project settings').click();
    await button('Forge').click();
    const panel=page.getByRole('dialog',{name:'Project settings'});
    await expect.poll(()=>panel.evaluate(el=>el.getBoundingClientRect().top)).toBeGreaterThan(100);
    await expect(page.locator('[data-preview=true]')).toHaveAttribute('data-brand','Forge');
    await button('Cancel').click();
    await expect(page.locator('[data-preview=false]')).toHaveAttribute('data-brand','Relay');
    await page.setViewportSize({width:1440,height:1000});
    await button('Expand').click();
    const artwork=page.locator('main .poster img');
    const initialImage=await artwork.getAttribute('src');
    await button('Project settings').click();
    await expect.poll(()=>panel.evaluate(el=>el.getBoundingClientRect().left)).toBeGreaterThan(900);
    await button('Form').click();
    await expect(artwork).toHaveAttribute('src',/form\.jpg/);
    await artwork.evaluate((image:HTMLImageElement)=>image.decode());
    const area=await artwork.boundingBox();
    if(!area) throw new Error('Theme artwork is not in the preview.');
    // Sample the composited viewport: a covered image can still pass a DOM visibility check.
    const pixels=await page.screenshot({clip:area,animations:'disabled'});
    const visibleColors=await page.evaluate(async base64=>{
      const image=new Image();
      image.src=`data:image/png;base64,${base64}`;
      await image.decode();
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d')!;
      ctx.drawImage(image,0,0,32,24);
      const data=ctx.getImageData(0,0,32,24).data;
      const colors=new Set<number>();
      for(let i=0;i<data.length;i+=4) colors.add((data[i]>>4)*256+(data[i+1]>>4)*16+(data[i+2]>>4));
      return colors.size;
    },pixels.toString('base64'));
    expect(visibleColors).toBeGreaterThan(20);
    await panel.getByRole('combobox').selectOption('light');
    await expect(page.locator('[data-preview=true]')).toHaveAttribute('data-dark','false');
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(button('Project settings')).toBeFocused();
    await expect(artwork).toHaveAttribute('src',initialImage!);
    await expect(page.locator('[data-preview=false]')).toHaveAttribute('data-dark','true');
    await expect(page.locator('#counter')).toHaveText(writes.trim());
    const primary=await actionColors(button('Add work'));
    await button('Roadmap').click();
    await expect(button('Edit Frame the opportunity')).toBeVisible();
    expect(await actionColors(button('Add milestone'))).toEqual(primary);
    await button('Brief').click();
    await expect(button('Edit brief')).toBeVisible();
    const editBrief=page.locator('main button').filter({hasText:'Edit brief'});
    expect(await actionColors(editBrief)).toEqual(primary);
    await actionColors(button('Back to Board'));
    await editBrief.hover();
    await actionColors(editBrief);
    await page.mouse.down();
    await actionColors(editBrief);
    await page.mouse.move(1,1);
    await page.mouse.up();
    if(resume){
      await button('Project settings').click();
      const fills=new Set<string>();
      for(const mode of ['light','dark']){
        await panel.getByRole('combobox').selectOption(mode);
        for(const brand of ['Relay','Forge','Form','Pulse']){
          await panel.getByRole('button',{name:brand}).click();
          await expect(page.locator('[data-preview=true]')).toHaveAttribute('data-brand',brand);
          const colors=await actionColors(editBrief);
          fills.add(colors.fill);
          const save=panel.getByRole('button',{name:'Save settings'});
          if(await save.isEnabled())expect(await actionColors(save)).toEqual(colors);
        }
      }
      expect(fills.size).toBe(8);
      await button('Cancel').click();
      await expect(panel).toHaveCount(0);
    }
    await editBrief.click();
    await expect(button('Save changes')).toBeEnabled();
    expect(await actionColors(button('Save changes'))).toEqual(primary);
    await button('Cancel').click();
    if(!resume){
      await expect(button('Announcements')).toHaveCount(0);
      await button('Project settings').click();
      await button('Pulse').click();
      await page.getByRole('switch',{name:'Enable announcements'}).click();
      await expect(page.getByRole('dialog')).toContainText('Momentum Announcements is missing');
      await expect(page.locator('#counter')).toHaveText(writes.trim());
      await button('Create list and enable').click();
      await expect(page.locator('[data-preview=false]')).toHaveAttribute('data-brand','Pulse');
    }
    await button('Announcements').click();
    await expect(page.getByText('No announcements yet')).toBeVisible();
    if(resume)expect(await actionColors(button('New announcement'))).toEqual(primary);
    if(!resume)await expect(page.locator('[data-preview=false]')).toHaveAttribute('data-brand','Pulse');
    await button('New announcement').click();
    await page.getByRole('textbox',{name:'Headline'}).fill('We are ready');
    const message=page.getByRole('textbox',{name:'Message'});
    await message.fill('See you on Friday');
    expect(await message.evaluate(el=>el.clientHeight)).toBeGreaterThanOrEqual(300);
    await button('Publish').click();
    await expect(page.getByRole('article')).toContainText('See you on Friday');
    await expect(page.getByRole('navigation')).toContainText('Announcements1');
    await button('Edit announcement').click();
    await expect(message).toHaveValue('See you on Friday');
    expect(await message.evaluate(el=>el.clientHeight)).toBeGreaterThanOrEqual(300);
    await expect(message).toHaveCSS('resize','vertical');
    await page.setViewportSize({width:375,height:812});
    await expect(button('Save changes')).toBeInViewport();
    await expect(message).toBeInViewport();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
    expect(await page.getByRole('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await page.setViewportSize({width:1440,height:1000});
    await message.fill('See you on Monday');
    await button('Save changes').click();
    await expect(page.getByRole('article')).toContainText('See you on Monday');
    for(const enabled of [false,true]) {
      await button('Project settings').click();
      await page.getByRole('switch',{name:'Enable announcements'}).click();
      await button('Save settings').click();
      await expect(page.getByRole('navigation').getByRole('button',{name:/Announcements/})).toHaveCount(enabled?1:0);
    }
    await page.getByRole('navigation').getByRole('button',{name:/Announcements/}).click();
    await expect(page.getByRole('article')).toContainText('See you on Monday');
    if(!resume){
      await button('Board').click();
      await expect(page.locator('main[aria-busy=false]')).toBeVisible();
      await card.dragTo(page.getByRole('heading',{name:'Done',exact:true}));
      await expect(page.getByRole('status')).toContainText('in Done');
      await expect(page.locator('main[aria-busy=false]')).toBeVisible();
      await button('Progress').click();
      await expect(page.getByRole('img',{name:'100% complete'}).locator('circle').last()).toHaveAttribute('stroke-dasharray','100 100');
      await expect(page.getByRole('img',{name:'Done: 1'}).locator('rect')).toHaveAttribute('width','100');
      await expect(button('Bea Pilot: 0 tasks')).toBeVisible();
      await expect(page.getByText('No open work',{exact:true})).toBeVisible();
      await button('Board').click();
      await expect(card).not.toContainText('Overdue');
    }
    const priorWrites=await page.locator('#counter').innerText();
    const recovery=page.getByRole('region',{name:'List recovery'});
    const simulate=async (action:Parameters<Window['reviewLists']>[0]):Promise<void>=>{
      await page.evaluate(value=>window.reviewLists(value),action);
      await button('Refresh').click();
      await expect(button('Refresh')).toHaveAttribute('aria-busy','false');
    };
    if(resume){
      await simulate('hide-news');
      await expect(recovery).toContainText('Momentum Announcements');
      await expect(page.getByRole('navigation').getByRole('button',{name:/Announcements/})).toHaveCount(0);
      await expect(card).toBeVisible();
      await expect(button('Review re-provisioning')).toBeVisible();
      await page.evaluate(()=>window.reviewLists('restore'));
      await button('Check again').click();
      await page.getByRole('navigation').getByRole('button',{name:/Announcements/}).click();
      await expect(page.getByRole('article')).toContainText('See you on Monday');
      await page.evaluate(()=>window.reviewLists('hide-team'));
      await button('Refresh').click();
      await expect(recovery).toContainText('Momentum Team');
      await expect(button('Review re-provisioning')).toHaveCount(0);
      await expect(page.getByRole('link',{name:'Open Recycle Bin'})).toBeVisible();
      await expect(page.locator('#counter')).toHaveText(priorWrites.trim());
      await page.evaluate(()=>window.reviewLists('hide-work'));
      await button('Check again').click();
      await expect(recovery).toContainText('Momentum Work');
      await button('Review re-provisioning').click();
      await expect(button('Re-provision list')).toBeDisabled();
      await recovery.getByRole('checkbox').check();
      await button('Re-provision list').click();
      await expect(page.getByRole('article')).toContainText('See you on Monday');
      await button('Board').click();
      await expect(button('Add work')).toBeVisible();
      await expect(card).toHaveCount(0);
    }else{
      await page.evaluate(()=>window.reviewLists('member'));
      await simulate('hide-news');
      await expect(recovery).toBeVisible();
      await expect(button('Review re-provisioning')).toHaveCount(0);
      await page.evaluate(()=>window.reviewLists('owner'));
      await button('Check again').click();
      await button('Review re-provisioning').click();
      await expect(button('Re-provision list')).toBeDisabled();
      await expect(page.locator('#counter')).toHaveText(priorWrites.trim());
      await recovery.getByRole('checkbox').check();
      await button('Re-provision list').click();
      await expect(recovery).toHaveCount(0);
      await button('Announcements').click();
      await expect(page.getByText('No announcements yet')).toBeVisible();
      await button('Board').click();
      await expect(card).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}

async function setupLayoutBoard(page:Page):Promise<void> {
  const button=(name:string):Locator=>page.getByRole('button',{name,exact:true});
  await button('Set up project').click();
  await page.getByLabel('Start date').fill('2027-01-01');
  await page.getByLabel('End date').fill('2027-03-31');
  await page.getByLabel('Mission statement').fill('Remember the board layout.');
  for(let step=0;step<4;step++)await button('Continue').click();
  for(const [i,day] of ['2027-01-15','2027-03-01'].entries()){
    await page.getByLabel(`Milestone ${i+1}`).fill(`Checkpoint ${i+1}`);
    await page.getByLabel('Target date').nth(i).fill(day);
  }
  await button('Continue').click();
  await page.getByRole('switch',{name:'Enable announcements'}).click();
  await button('Start provisioning').click();
  await expect(button('Add work')).toBeVisible();
}

for(const storage of [true,false]){
  test(`board layout survives navigation ${storage?'and session reloads':'when session storage is unavailable'}`,async({page})=>{
    if(!storage)await page.addInitScript(()=>{
      Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('Storage is disabled.','SecurityError');}});
    });
    await page.goto('/');
    await setupLayoutBoard(page);
    const button=(name:string):Locator=>page.getByRole('button',{name,exact:true});
    const checkViews=async (toggle:string):Promise<void>=>{
      const nav=page.getByRole('navigation',{name:'Project'});
      for(const name of ['Roadmap','Brief','Progress','Announcements']){
        await nav.getByRole('button',{name,exact:true}).click();
        await nav.getByRole('button',{name:'Board',exact:true}).click();
        await expect(button(toggle)).toBeVisible();
      }
    };
    await expect(button('Collapse')).toBeVisible();
    await page.setViewportSize({width:390,height:844});
    await expect(button('Expand')).toBeVisible();
    await page.setViewportSize({width:1440,height:1000});
    await expect(button('Collapse')).toBeVisible();
    const writes=await page.locator('#counter').innerText();
    await button('Collapse').click();
    await checkViews('Expand');
    await button('Expand').click();
    await page.setViewportSize({width:390,height:844});
    await checkViews('Collapse');
    await expect(page.locator('#counter')).toHaveText(writes.trim());
    if(storage){
      await page.reload();
      await setupLayoutBoard(page);
      await expect(button('Collapse')).toBeVisible();
      await button('Collapse').click();
      await page.setViewportSize({width:1440,height:1000});
      await page.reload();
      await setupLayoutBoard(page);
      await expect(button('Expand')).toBeVisible();
    } else {
      await expect(page.getByText('Board layout applies until reload. Session storage is unavailable.',{exact:true})).toBeVisible();
    }
  });
}

for(const width of [1440,390]){
  test(`board status stays in place during updates at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:1000});
    await page.goto('/');
    await setupLayoutBoard(page);
    const button=(name:string):Locator=>page.getByRole('button',{name,exact:true});
    if(width>680)await button('Collapse').click();
    const status=page.locator('.boardStatus');
    const lanes=page.getByLabel('Work stages');
    await expect(status).toContainText('Board ready. No work items yet.');
    const top=await lanes.evaluate(el=>el.getBoundingClientRect().top+window.scrollY);
    const height=await status.evaluate(el=>el.getBoundingClientRect().height);
    const unchanged=async ():Promise<void>=>{
      expect(Math.abs(await lanes.evaluate(el=>el.getBoundingClientRect().top+window.scrollY)-top)).toBeLessThanOrEqual(1);
      expect(await status.evaluate(el=>el.getBoundingClientRect().height)).toBe(height);
    };
    const pause=():Promise<void>=>page.evaluate(()=>window.reviewRequests('pause'));
    const resume=():Promise<void>=>page.evaluate(()=>window.reviewRequests('resume'));
    const saving=async ():Promise<void>=>{
      await expect(status).toHaveAttribute('data-state','busy');
      await expect(status).toContainText('Saving your changes.');
      await expect(lanes).toHaveCSS('cursor','progress');
      await expect(page.getByRole('button',{name:'Add work',exact:true,includeHidden:true})).toBeDisabled();
      await unchanged();
    };
    const saved=async (stage:string):Promise<void>=>{
      await expect(status).toHaveAttribute('data-state','success');
      await expect(status).toContainText(`in ${stage}.`);
      await expect(lanes).toHaveAttribute('aria-busy','false');
      await unchanged();
    };
    await button('Add work').click();
    await page.getByRole('textbox',{name:'Title',exact:true}).fill('Keep the board still');
    await page.getByRole('combobox',{name:'Owner'}).click();
    await page.getByRole('option',{name:'Alex Quinn'}).click();
    await page.getByLabel('Due date').fill('2027-01-20');
    await pause();
    await button('Save work').click();
    await expect(button('Saving…')).toBeDisabled();
    await expect(button('Saving…')).toHaveCSS('cursor','progress');
    await saving();
    await resume();
    await saved('Backlog');
    const card=page.locator('.card').filter({hasText:'Keep the board still'});
    await card.click();
    await page.getByLabel('Details').fill('Edit without shifting the board.');
    await pause();
    await button('Save work').click();
    await saving();
    await resume();
    await saved('Backlog');
    if(width>680){
      await pause();
      await card.dragTo(page.getByRole('heading',{name:'In progress',exact:true}));
    }else{
      await card.click();
      await page.getByLabel('Status',{exact:true}).selectOption({label:'In progress'});
      await pause();
      await button('Save work').click();
    }
    await saving();
    await resume();
    await saved('In progress');
    await page.getByRole('textbox',{name:'Find work'}).fill('No matching title');
    await expect(status).toContainText('No matching work items.');
    await unchanged();
    await button('Clear filters').click();
    await unchanged();
    if(width<=680)await page.getByRole('combobox',{name:'Work stage'}).selectOption({label:'In progress (1)'});
    await card.click();
    await page.getByLabel('Details').fill('This edit will fail.');
    await page.evaluate(()=>window.reviewRequests('fail-next'));
    await button('Save work').click();
    await expect(status).toHaveAttribute('data-state','error');
    await expect(status).toContainText('Changes were not saved.');
    await unchanged();
    page.once('dialog',dialog=>dialog.accept());
    await button('Cancel').click();
    await page.evaluate(()=>window.reviewRequests('fail-next'));
    await button('Refresh').click();
    await expect(status).toHaveAttribute('data-state','error');
    await expect(status).toContainText('Refresh failed:');
    await unchanged();
    await pause();
    await button('Retry refresh').click();
    await expect(status).toContainText('Refreshing board items.');
    await expect(lanes).toHaveCSS('cursor','progress');
    await unchanged();
    await resume();
    await expect(status).toHaveAttribute('data-state','ready');
    await expect(status).toContainText('All board items are loaded.');
    await unchanged();
  });
}
