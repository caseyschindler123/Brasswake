'use strict';
const assert=require('node:assert/strict');
const {enter,checkpoint,controls}=require('./player.cjs');
async function run(ctx){
  const {page}=ctx,{use}=controls(ctx);
  const play=await enter(ctx,'Briar',{gold:53,gd:999,bandages:0,tonics:0});
  const bandage=page.locator('#combat-bar .combat-action:visible').filter({hasText:'Bandage'});
  await bandage.waitFor();
  assert.ok(await bandage.isDisabled());
  assert.match(await bandage.innerText(),/0 left/);
  const id=await page.evaluate(()=>{
    const {S,makeItem,dropBody,save,surfaceBodies}=__bw;
    const weapon=makeItem('common',1,'weapon','swords');
    S.inv.push(weapon);
    S.eq.weapon=weapon.id;
    S.gd=999;
    if(!dropBody())throw Error('Failed to prepare personal belongings');
    save();
    surfaceBodies();
    return weapon.id;
  });
  const bag=page.locator('[data-satchel]:visible');
  const items=bag.locator('[data-menu-action="loot.take"]');
  async function open() {
    await page.evaluate(()=>__bw.HOST.interact(Scene.find(e=>e.mine)));
    await bag.waitFor();
    assert.equal(await bag.getByText('Take all').count(),0);
  }
  await open();
  const index=await page.evaluate(id=>__bw.LB.L.findIndex(p=>p.it?.id===id),id);
  assert.ok(index>=0);
  const weapon=items.nth(index);
  const count=await items.count();
  assert.ok(count>1);
  await use(weapon);
  assert.equal(await page.evaluate(id=>__bw.S.inv.some(i=>i.id===id),id),false);
  await checkpoint(ctx,'personal-satchel');
  await use(weapon);
  await page.waitForFunction(id=>__bw.S.inv.some(i=>i.id===id),id);
  assert.equal(await items.count(),count-1);
  assert.equal(await page.evaluate(()=>__bw.S.eq.weapon??null),null);
  await page.reload({waitUntil:'domcontentloaded'});
  await play();
  assert.deepEqual(await page.evaluate(id=>[__bw.S.inv.filter(i=>i.id===id).length,__bw.S.eq.weapon??null],id),[1,null]);
  await open();
  assert.equal(await items.count(),count-1);
  for(let n=count-1;n>0;n--){
    await use(items.first());
    await use(items.first());
    assert.equal(await items.count(),n-1);
  }
  await bag.waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>[__bw.S.gold,!!__bw.S.remains,!!__bw.LB]),[53,false,false]);
  assert.equal(await page.getByText('This menu is no longer available.').count(),0);
}
module.exports={name:'corpse-bag',localOnly:true,run,timeout:120000};
