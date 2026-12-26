'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint}=require('./player.cjs');
async function run(ctx){
  const {page}=ctx,{use,button}=controls(ctx);
  await enter(ctx,'Flynn',{gold:80});
  const visit=kind=>page.evaluate(kind=>{
    const actor=Scene.find(e=>e.kind===kind && e.r===1);
    if(!actor)throw Error('Missing '+kind);
    for(const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1],[1,1],[-1,1]]) {
      Scene.hop(actor.x+dx,actor.y+dy);
      if(Scene.farmReach(actor)){ __bw.HOST.interact(actor);return; }
    }
    throw Error('No nearby ground at '+kind);
  },kind);
  const panel=page.locator('#registered-menu [data-menu-page]:visible');
  const action=id=>panel.locator('[data-menu-action="calendar.'+id+'"]');
  const openSleep=async()=>{
    await visit('tavern');
    await use(button('Sleep'));
    await panel.locator('.menu-ui-stepper-value').waitFor();
  };
  // Start just after 9 PM. The clock keeps advancing while reading the menu.
  const start=await page.evaluate(()=>{
    const clock=__bw.A.worlds[0].calendar;
    clock.elapsedMs=WorldCalendar.DAY*21/24;
    return clock.elapsedMs;
  });
  await openSleep();
  const preview=await panel.innerText();
  assert.match(preview,/Current time · 9:\d\d PM/);
  assert.match(preview,/8 hours/);
  assert.match(preview,/Wake up at 5:\d\d AM tomorrow/);
  assert.doesNotMatch(preview,/active play|Until morning|Skip .*play time/);
  await use(action('more'));
  await panel.filter({hasText:'9 hours'}).waitFor();
  assert.match(await panel.innerText(),/9 hours.*Wake up at 6:\d\d AM tomorrow/s);
  await use(action('less'));
  await panel.filter({hasText:'8 hours'}).waitFor();
  assert.match(await panel.innerText(),/8 hours.*Wake up at 5:\d\d AM tomorrow/s);
  await checkpoint(ctx,'lodging');
  await use(action('commit'));
  await panel.waitFor({state:'hidden'});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.acct.v10')).worlds[0].calendar);
  const skipped=8*225000;
  assert.ok(saved.elapsedMs>=start+skipped && saved.elapsedMs<start+skipped+60000);
  assert.equal(saved.lastSleepDay,0);
  assert.equal(saved.sleepDebtMs,45*60000);
  await openSleep();
  assert.equal(await action('commit').getAttribute('aria-disabled'),'true');
  assert.match(await panel.innerText(),/\d+m \d\ds of active play left/);
  assert.doesNotMatch(await panel.innerText(),/Waiting and practice/);
  await checkpoint(ctx,'sleep-blocked');
  await use(action('why'));
  await panel.filter({hasText:'Hide details'}).waitFor();
  assert.match(await panel.innerText(),/45 minutes of active play.*Waiting and practice/s);
  await use(action('why'));
  await panel.filter({hasText:'Why?'}).waitFor();
  assert.doesNotMatch(await panel.innerText(),/Waiting and practice/);
  await use(panel.getByRole('button',{name:'Close',exact:true}));
  await panel.waitFor({state:'hidden'});
  await visit('bench');
  await panel.waitFor();
  if(await button('Open workbench').isVisible())await use(button('Open workbench'));
  await use(page.locator('[data-menu-page="profession.workbench"] [data-menu-action="inspect"]:visible').first());
  await page.locator('[data-menu-page="profession.recipe"]:visible').waitFor();
  assert.match(await panel.innerText(),/% with correct SQL.*Failure costs/s);
  await checkpoint(ctx,'workbench-costs');
  await use(panel.getByRole('button',{name:'Back',exact:true}));
  await use(button('Work orders'));
  await use(page.locator('[data-menu-page="profession.orders"] [data-menu-action="inspect"]:visible').first());
  await use(button('Accept paid work'));
  await panel.getByText(/Stage 1 of/).first().waitFor();
  assert.doesNotMatch(await panel.innerText(),/no longer available|requirements changed/i);
  await checkpoint(ctx,'active-order');
}
module.exports={name:'workday',localOnly:true,run,timeout:120000};
