'use strict';
const assert=require('node:assert/strict');
const {enter,checkpoint,controls,reloadField}=require('./player.cjs');
async function run(ctx){
  const {page}=ctx,{use}=controls(ctx);
  const play=await enter(ctx,'Briar',{gold:53,gd:999,bandages:0,tonics:0});
  const bandage=page.locator('#combat-bar .combat-action:visible').filter({hasText:'Bandage'});
  await bandage.waitFor();
  assert.ok(await bandage.isDisabled());
  assert.equal(await bandage.locator('.menu-inventory-count:visible').innerText(),'0');
  assert.match(await bandage.getAttribute('aria-label'),/0 left/);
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
  await bag.locator('[aria-pressed="true"]').waitFor();
  assert.equal(await page.evaluate(id=>__bw.S.inv.some(i=>i.id===id),id),false);
  await checkpoint(ctx,'personal-satchel');
  // Fail just this transfer, not an unrelated clock tick.
  await page.evaluate(({id,key})=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(name===key && JSON.parse(value).worlds[0].slots[0].inv.some(item=>item.id===id)){
        Storage.prototype.setItem=set;
        window.pickupDenied=true;
        throw new DOMException('Synthetic write failure','QuotaExceededError');
      }
      return set.call(this,name,value);
    };
  },{id,key:require('../continuity/data.cjs').key});
  await use(weapon);
  await bag.getByText(/save could not be written/).waitFor();
  assert.deepEqual(await page.evaluate(id=>[!!window.pickupDenied,__bw.S.inv.some(i=>i.id===id),
    __bw.S.remains.profession.entries.filter(p=>p.item?.id===id).length],id),[true,false,1]);
  assert.equal(await items.count(),count);
  await use(weapon);
  await page.waitForFunction(id=>__bw.S.inv.some(i=>i.id===id),id);
  assert.equal(await items.count(),count-1);
  assert.equal(await page.evaluate(()=>__bw.S.eq.weapon??null),null);
  const less=bag.locator('[data-menu-action="loot.less"]');
  const amount=bag.locator('[data-menu-action="loot.amount"]');
  const personalGold=await page.evaluate(()=>__bw.LB.L.filter(p=>!p.taken).findIndex(p=>p.ref?.store==='gold'));
  assert.ok(personalGold>=0);
  await use(items.nth(personalGold));
  await use(less);
  await amount.filter({hasText:/^Take 52$/}).waitFor();
  assert.equal(await amount.textContent(),'Take 52');
  await use(amount);
  await page.waitForFunction(()=>__bw.S.gold===52);
  assert.equal(await page.evaluate(()=>__bw.S.remains.profession.entries.find(i=>i.ref.store==='gold').count),1);
  await reloadField(page);
  await play();
  assert.deepEqual(await page.evaluate(id=>[__bw.S.inv.filter(i=>i.id===id).length,__bw.S.eq.weapon??null],id),[1,null]);
  await open();
  assert.equal(await items.count(),count-1);
  for(let n=count-1;n>0;n--){
    await use(items.first());
    await bag.locator('[aria-pressed="true"]').waitFor();
    await use(items.first());
    await page.waitForFunction(n=>document.querySelectorAll('[data-satchel] [data-menu-action="loot.take"]').length===n,n-1);
    assert.equal(await items.count(),n-1);
  }
  await bag.waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>[__bw.S.gold,!!__bw.S.remains,!!__bw.LB]),[53,false,false]);
  assert.equal(await page.getByText('This menu is no longer available.').count(),0);
  const before=await page.evaluate(()=>{
    const [x,y]=Scene.pos();
    const body={kind:'corpse',name:'Deer',x,y,fx:x,fy:y,r:1,dead:1,decay:300,loot:{hide:3}};
    Scene.debug().world.ents.push(body);
    __bw.HOST.interact(body);
    return __bw.S.mats.hide||0;
  });
  await use(items.first());
  await use(less);
  await amount.filter({hasText:/^Take 2$/}).waitFor();
  assert.equal(await amount.textContent(),'Take 2');
  await checkpoint(ctx,'partial-hides');
  await use(items.first());
  await page.waitForFunction(before=>__bw.S.mats.hide===before+2,before);
  assert.equal(await page.evaluate(()=>__bw.LB.e.loot.hide),1);
  await use(items.first());
  await bag.locator('[aria-pressed="true"]').waitFor();
  await use(items.first());
  await bag.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>__bw.S.mats.hide),before+3);
  await page.evaluate(()=>{
    const [x,y]=Scene.pos();
    const body={kind:'corpse',name:'Traveller',x,y,fx:x,fy:y,r:1,dead:1,decay:300,
      loot:{items:Array.from({length:17},()=>__bw.makeItem('common',1,'weapon','swords'))}};
    Scene.debug().world.ents.push(body);
    __bw.HOST.interact(body);
  });
  await bag.waitFor();
  await checkpoint(ctx,'large-satchel');
  await use(bag.getByRole('button',{name:'Next pile'}));
  await items.nth(1).waitFor({state:'hidden'});
  assert.equal(await items.count(),1);
  await use(bag.getByRole('button',{name:'Next pile'}));
  await items.nth(15).waitFor();
  assert.equal(await items.count(),16);
  if(ctx.profile==='desktop-chromium'){
    const at=await page.evaluate(()=>Scene.dungeonFoot());
    await page.keyboard.down('ArrowRight');
    try{await bag.waitFor({state:'hidden',timeout:4000});}
    finally{await page.keyboard.up('ArrowRight');}
    assert.ok(await page.evaluate(([x,y])=>{
      const [px,py]=Scene.dungeonFoot();
      return Math.hypot(px-x,py-y)>1 && Scene.find(e=>e.loot?.items?.length===17);
    },at));
  }
}
module.exports={name:'corpse-bag',localOnly:true,run,timeout:120000};
