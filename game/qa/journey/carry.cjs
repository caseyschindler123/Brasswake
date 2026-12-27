'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint}=require('./player.cjs');

async function run(ctx){
  const {page,profile}=ctx,{use,button}=controls(ctx);
  const play=await enter(ctx,'Rowan',{gd:999,mats:{hide:42}});
  const status=()=>page.evaluate(()=>[__bw.S.mats.hide,__bw.S.carryStore?.piles[0]?.items[0]?.payload.count??0,
    __bw.HOST.travelSpeed(false,1)]);
  assert.deepEqual(await status(),[42,0,0]);
  if(profile==='desktop-chromium'){
    const at=await page.evaluate(()=>Scene.dungeonFoot());
    await page.keyboard.down('ArrowRight');
    try{await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
    finally{await page.keyboard.up('ArrowRight');}
    assert.deepEqual(await page.evaluate(()=>Scene.dungeonFoot()),at);
  }
  await use(button('Bag'));
  const bag=page.locator('[data-menu-page="bag.items"]:visible');
  await bag.waitFor();
  await checkpoint(ctx,'loaded-pack');
  assert.equal(await bag.locator('[data-inventory-group="gear"]').count(),0);
  assert.equal(await bag.locator('.menu-inventory-doll [data-inventory-group="kits"]').count(),1);
  assert.match(await bag.locator('.menu-ui-capacity').innerText(),/Cannot move/);
  if(profile.startsWith('phone')){
    await page.setViewportSize({width:844,height:390});
    await checkpoint(ctx,'wide-pack');
    const relic=await bag.locator('[data-gear-slot="relic"]').boundingBox();
    assert.ok(relic.y+relic.height<=390,'Visible accessory controls');
  }
  await use(bag.locator('[data-menu-action="bag.inspect"][data-menu-target*="hides"]'));
  await use(page.locator('[data-menu-action="bag.drop"]:visible'));
  const qty=page.getByRole('spinbutton',{name:'Quantity'});
  await qty.fill('20');
  await checkpoint(ctx,'drop-quantity');
  await use(page.locator('.carry-panel .carry-confirm'));
  await page.waitForFunction(()=>__bw.S.mats.hide===22);
  assert.deepEqual(await status(),[22,20,1]);
  await page.reload({waitUntil:'domcontentloaded'});
  await play();
  assert.deepEqual(await status(),[22,20,1]);
  await checkpoint(ctx,'ground-after-load');
  if(profile==='phone-chromium'){
    await use(button('Bag'));
    await use(bag.locator('.menu-ui-capacity'));
    await use(page.getByRole('button',{name:/Pick up nearby/}));
  }else{
    const {x,y}=await page.evaluate(()=>{
      const stage=document.getElementById('stage').getBoundingClientRect();
      const [target]=Scene.debug().groundTargets;
      return {x:target.x+stage.left,y:target.y+stage.top};
    });
    if(profile==='phone-webkit')await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
  }
  const pile=page.locator('[data-satchel]:visible [data-menu-action="loot.take"]');
  await use(pile);
  await checkpoint(ctx,'dropped-stack');
  await use(pile);
  await page.waitForFunction(()=>__bw.S.mats.hide===42);
  assert.deepEqual(await status(),[42,0,0]);
}
module.exports={name:'carry-ground',run,localOnly:true,timeout:120000};
