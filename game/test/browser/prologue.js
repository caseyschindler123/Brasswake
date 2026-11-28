const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {nameAboard,shipApproach}=require('./intro-helper');

async function visibleRescue(page,info,railApproachOffset){
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});await page.locator('[data-a=newslot]').first().click();await page.locator('[data-a=pick][data-look="3"]').click();await page.locator('[data-a=begin]').click();
  await require('./intro-helper').fullArrival(page,info,screenshot,{name:'Sea Traveller',origin:'dwarrowdeep',visibleOnly:true,railApproachOffset});
}
test('visible controls carry the rescued character all the way ashore',async({page},info)=>{
  const errors=observeErrors(page);await page.goto('/index.html?visual_test=1');await visibleRescue(page,info);expect(errors).toEqual([]);
});

test('visible rescue clears the mast at reduced frame throughput',async({page},info)=>{
  await page.addInitScript(()=>{
    const native=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>native(()=>setTimeout(()=>callback(performance.now()),64));
  });
  const errors=observeErrors(page);await page.goto('/index.html?visual_test=1');
  await visibleRescue(page,info,{tamsin:-.28,gangplank:.28});expect(errors).toEqual([]);
});

test('visible rescue clears the mast when frames arrive in 120 ms bursts',async({page},info)=>{
  await page.addInitScript(()=>{
    const native=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>native(()=>{
      const phase=document.querySelector('#onboard')?.dataset.phase;
      setTimeout(()=>callback(performance.now()),['walk','arrival'].includes(phase)?120:0);
    });
  });
  const errors=observeErrors(page);await page.goto('/index.html?visual_test=1');
  await visibleRescue(page,info,{tamsin:.31,gangplank:-.40});expect(errors).toEqual([]);
});

test('a failed startup SQL download keeps character selection hidden and can retry',async({page})=>{
  await page.route('**/__sql.js',route=>route.abort('failed'));
  await page.route('**/sql-asm.js',route=>route.abort('failed'));
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toContainText('could not be downloaded');
  await expect(page.locator('#title')).toBeHidden();
  expect(await page.evaluate(()=>localStorage.getItem('brasswake.acct.v9'))).toBeNull();
  await page.unroute('**/sql-asm.js');
  await page.getByRole('button',{name:'Try again',exact:true}).click();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().click();await page.locator('[data-a=pick][data-look="0"]').click();await page.locator('[data-a=begin]').click();
  await expect(page.locator('#onboard')).toBeVisible();
  expect(await page.evaluate(()=>{
    const account=JSON.parse(localStorage.getItem('brasswake.acct.v9'));
    return ['rescue','name'].includes(account.worlds[account.world].slots[0].prologue.phase);
  })).toBe(true);
});

test('cold startup retries and waits for the painted standing atlas before showing character selection',async({page},info)=>{
  const atlas='tunic-idle-0-0.webp';
  let release;
  const delayed=new Promise(resolve=>{release=resolve;});
  let requests=0;
  await page.route('**/art/painted-cuts/shoulder/'+atlas,async route=>{
    if(++requests===1)return route.abort('failed');
    await delayed;await route.continue();
  });
  try {
    await page.goto('/index.html?visual_test=1',{waitUntil:'domcontentloaded'});
    await expect(page.locator('#artload')).toContainText(atlas+' could not be loaded');
    await expect(page.locator('#title')).toBeHidden();
    await page.getByRole('button',{name:'Try again',exact:true}).click();
    await expect.poll(()=>requests).toBe(2);
    await expect(page.locator('#artload')).toBeVisible();
    await expect(page.locator('#title')).toBeHidden();
    await expect.poll(()=>page.locator('#startup-progress').evaluate(el=>el.value)).toBeGreaterThan(0);
    expect(await page.locator('#startup-progress').evaluate(el=>el.value)).toBeLessThan(100);
    if(info.project.name!=='phone-webkit')await screenshot(page,info,'startup-progress');
  } finally { release(); }
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().click();await page.locator('[data-a=pick][data-look="0"]').click();
  await expect.poll(()=>page.locator('#cr-preview').evaluate(el=>el.getContext('2d').getImageData(120,120,1,1).data[3])).toBeGreaterThan(0);
});
module.exports={visibleRescue};

test('boat checkpoints resume and character switching keeps ship coordinates out of the world',async({page},info)=>{
  test.setTimeout(180000);const errors=observeErrors(page);
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().click();await page.locator('[data-a=pick][data-look="3"]').click();await page.locator('[data-a=begin]').click();
  await page.locator('[data-a=boatskiprescue]').click();await page.locator('#boat-name').fill('Mara');await require('./intro-helper').returnToCharacters(page);await page.locator('[data-a=playslot][data-i="0"]').click();await expect(page.locator('#boat-name')).toHaveValue('Mara');await nameAboard(page,'Mara');
  await page.locator('[data-a=boathome]').click();
  async function reopen(phase){
    await require('./intro-helper').returnToCharacters(page);await expect(page.locator('#title')).toBeVisible();
    await page.reload();await expect(page.locator('#artload')).toBeHidden({timeout:45000});await require('./intro-helper').settleTitle(page);await page.locator('[data-a=playslot][data-i="0"]').click();
    await expect(page.locator('#onboard')).toHaveAttribute('data-phase',phase);expect(await page.evaluate(()=>__bw.S.pos)).toBe(null);
  }
  await reopen('recognition');await expect(page.locator('#onboard')).toContainText('lockpicker');await expect(page.locator('#onboard')).toContainText('Mara');
  await page.locator('[data-a=boatnext]').click();await page.locator('[data-a=boatnext]').click();await page.locator('[data-a=boatnext]').click();await page.waitForTimeout(4000);
  await shipApproach(page,'shipPerson');const deck=await page.evaluate(()=>Scene.pos());await reopen('walk');expect(await page.evaluate(()=>Scene.pos())).toEqual(deck);
  await require('./intro-helper').returnToCharacters(page);await page.locator('[data-a=newslot]').first().click();await page.locator('[data-a=pick][data-look="6"]').click();await page.locator('#cr-name').fill('Supporting');await page.locator('[data-a=begin]').click();
  expect(await page.evaluate(()=>Scene.inShip())).toBe(false);expect(await page.evaluate(()=>__bw.S.pos===null||__bw.S.pos[0]>18)).toBe(true);
  await page.locator('#nav [data-t=hero]').click();const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();await page.locator('[data-a=charactersettings]').click();await page.locator('[data-a=reset]').click();await require('./intro-helper').settleTitle(page);await page.locator('[data-a=playslot][data-i="0"]').click();
  await expect(page.locator('#onboard')).toHaveAttribute('data-phase','walk');expect(await page.evaluate(()=>Scene.pos())).toEqual(deck);expect(await page.evaluate(()=>__bw.S.pos)).toBe(null);await expect(page.locator('#toast')).toBeEmpty();
  if(info.project.use.hasTouch)await page.locator('#ctx').tap();else await page.locator('#ctx').click();await page.locator('[data-a=boatnext]').click();await require('./intro-helper').orientAboard(page,info,screenshot,reopen);await reopen('arrival');await shipApproach(page,'shipExit');await expect(page.locator('#ctx')).toHaveText('Step ashore');
  if(info.project.use.hasTouch)await page.locator('#ctx').tap();else await page.locator('#ctx').click();
  await expect(page.locator('#onboard')).toBeHidden();await expect.poll(()=>page.evaluate(()=>({done:__bw.S.prologue.phase,gd:__bw.S.gd,ship:Scene.inShip()}))).toEqual({done:'done',gd:1,ship:false});await screenshot(page,info,'resumed-arrival-ashore');expect(errors).toEqual([]);
});
