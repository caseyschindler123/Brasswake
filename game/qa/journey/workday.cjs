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
  await visit('tavern');
  await use(button('Sleep until a time'));
  await use('[data-menu-action="calendar.day"]:visible');
  const preview=await panel.innerText();
  assert.match(preview,/Skip [0-9]+m [0-9]+s/);
  assert.match(preview,/Next rest.*active play/s);
  assert.match(preview,/Waiting and practice/);
  await checkpoint(ctx,'lodging');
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
