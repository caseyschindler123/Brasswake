'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint,reloadField}=require('./player.cjs');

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
  const bag=page.locator('[data-menu-page="bag.items"]:visible');
  // Keep just the first item sheet pending. The shell remains usable without
  // showing partially populated controls, including on a warm browser cache.
  await page.evaluate(()=>{
    const proto=HTMLImageElement.prototype,decode=proto.decode;
    let release;
    const gate=new Promise(resolve=>release=resolve);
    window.releaseBagSheet=()=>{proto.decode=decode;release();delete window.releaseBagSheet;};
    proto.decode=function(){
      const ready=decode.call(this);
      if(!this.src.includes('art/characters/icons/goods/items-'))return ready;
      proto.decode=decode;
      document.querySelector('.menu-inventory').dataset.heldSheet='true';
      return Promise.all([ready,gate]);
    };
  });
  try{
    await use(button('Bag'));
    await bag.waitFor();
    const opening=bag.locator('.menu-inventory[data-held-sheet="true"][aria-busy="true"]');
    await opening.locator('.menu-inventory-opening').waitFor();
    assert.ok(await bag.getByRole('button',{name:'Close',exact:true}).isVisible());
    assert.ok(await opening.locator('.menu-inventory-grid[inert]:visible').count()>0);
    assert.equal(await opening.locator('.menu-inventory-art:visible, .menu-inventory-count:visible, .bag-worn-art:visible, #doll:visible').count(),0);
  }finally{await page.evaluate(()=>window.releaseBagSheet());}
  await bag.locator('.menu-inventory:not([aria-busy]) #doll').waitFor();
  assert.ok(await bag.locator('.menu-inventory-slot:visible').count()>0);
  assert.equal(await bag.locator('.menu-inventory-grid[inert], .bag-paperdoll[inert]').count(),0);
  assert.ok(await bag.locator('.menu-inventory-art:visible').count()>0);
  await checkpoint(ctx,'loaded-pack');
  assert.equal(await bag.locator('[data-inventory-group="gear"]').count(),0);
  assert.equal(await bag.locator('.menu-ui-header [data-inventory-group="kits"]').count(),1);
  assert.match(await bag.locator('.menu-ui-capacity').innerText(),/Cannot move/);
  const hides=bag.locator('[data-menu-action="bag.inspect"][data-menu-target*="hides"]');
  const preview=bag.locator('.menu-inventory-preview');
  // Touch activation may finish after pointer release. Observe the selected
  // cell before checking its text, rotating the screen or sending another tap.
  const select=async item=>{
    await use(item);
    await item.and(bag.locator('[data-bag-inspected]')).waitFor();
  };
  const before=await hides.boundingBox();
  await select(hides);
  assert.ok(await bag.isVisible(),'First tap on a carried item must keep the Bag open');
  assert.match(await preview.innerText(),/Hides ×42[\s\S]*Sell hides/);
  assert.deepEqual(await hides.boundingBox(),before,'Preview moved the second tap target');
  assert.deepEqual(await status(),[42,0,0]);
  await checkpoint(ctx,'bag-preview');
  const bandages=button('Bandages · Quantity 2');
  await select(bandages);
  assert.match(await preview.innerText(),/Bandages ×2[\s\S]*recover health/);
  assert.equal(await hides.getAttribute('data-bag-inspected'),null);
  const detail=page.locator('[data-menu-page="bag.item"]:visible');
  const close=detail.getByRole('button',{name:'Close',exact:true});
  const returned=async()=>{
    await detail.waitFor({state:'hidden'});
    await bag.waitFor();
    assert.equal(await bag.evaluate(node=>node.inert),false);
  };
  const checkDetail=async label=>{
    await detail.waitFor();
    assert.ok(await bag.isVisible(),'Keep the Bag visible behind item details');
    assert.ok(await bag.evaluate(node=>node.inert),'Only item details accept input');
    assert.equal(await detail.getByRole('button',{name:'Back',exact:true}).count(),0);
    assert.ok(await detail.locator('h2').first().evaluate(node=>node.scrollWidth<=node.clientWidth &&
      node.scrollHeight<=node.clientHeight),'Show the entire item name');
    const frame=await bag.boundingBox(),box=await detail.boundingBox(),x=await close.boundingBox();
    assert.ok(box.x>frame.x && box.y>frame.y && box.x+box.width<frame.x+frame.width &&
      box.y+box.height<frame.y+frame.height,'The item window fits inside the Bag');
    assert.ok(x.width>=44 && x.height>=44 && x.y<box.y+32 && x.x+x.width>box.x+box.width-32,
      'Full-size Close at the top right');
    // Keep desktop captures within the screenshot budget for the whole journey.
    if(profile.startsWith('phone') || label==='gear-detail')await checkpoint(ctx,label);
  };
  if(profile==='desktop-chromium')await bandages.press('Enter');
  else await use(bandages);
  await checkDetail('bandages-detail');
  assert.match(await detail.innerText(),/Bandages/);
  await use(close);
  await returned();
  if(profile==='desktop-chromium')assert.ok(await bandages.evaluate(node=>node===document.activeElement));
  assert.match(await preview.innerText(),/Bandages ×2/);
  await select(hides);
  if(profile.startsWith('phone')){
    await page.setViewportSize({width:844,height:390});
    await checkpoint(ctx,'wide-pack');
    const relic=await bag.locator('[data-gear-slot="relic"]').boundingBox();
    assert.ok(relic.y+relic.height<=390,'Visible accessory controls');
  }
  assert.match(await preview.innerText(),/Hides ×42/);
  await use(hides);
  await checkDetail('hides-detail');
  await use(page.locator('[data-menu-action="bag.drop"]:visible'));
  const qty=page.getByRole('spinbutton',{name:'Quantity'});
  await qty.fill('20');
  await checkpoint(ctx,'drop-quantity');
  await use(page.locator('.carry-panel .carry-confirm'));
  await page.waitForFunction(()=>__bw.S.mats.hide===22);
  assert.deepEqual(await status(),[22,20,1]);
  await reloadField(page);
  await play();
  assert.deepEqual(await status(),[22,20,1]);
  const marker=page.locator('#stage .ground-loot');
  await marker.locator('.ico').waitFor();
  assert.equal(await marker.evaluate(async el=>{
    const icon=el.querySelector('.ico');
    for(let i=0;i<12;i++){
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(!el.isConnected||el.querySelector('.ico')!==icon||icon.getBoundingClientRect().height<10||
          getComputedStyle(icon).backgroundImage==='none'||getComputedStyle(icon).visibility!=='visible')return false;
    }
    return true;
  }),true,'One steady projected item while standing beside it');
  await checkpoint(ctx,'ground-after-load');
  if(profile==='phone-chromium'){
    await use(button('Bag'));
    await use(bag.locator('.menu-ui-capacity'));
    await use(page.getByRole('button',{name:/Pick up nearby/}));
  }else{
    await use(page.getByRole('button',{name:'Pick up dropped items',exact:true}));
  }
  const drop=page.locator('[data-menu-page="loot"]:visible');
  await drop.locator('.ground-preview .ico').waitFor();
  assert.equal(await drop.locator('.satchel-leather').count(),0);
  assert.match(await drop.innerText(),/Hide/i);
  assert.deepEqual(await status(),[22,20,1]);
  await use(drop.locator('[data-menu-action="loot.less"]'));
  assert.match(await drop.innerText(),/Pick up 19/);
  await use(drop.locator('[data-menu-action="loot.extra"]'));
  await checkpoint(ctx,'dropped-stack');
  await use(drop.getByRole('button',{name:'Pick up 20',exact:true}));
  await page.waitForFunction(()=>__bw.S.mats.hide===42);
  assert.deepEqual(await status(),[42,0,0]);
  // A crowded Bag can scroll. Preparing it must not bypass the actual taps or drag.
  await page.evaluate(()=>{
    __bw.S.inv.push(...Array.from({length:33},()=>__bw.makeItem('common',1,'weapon','swords')));
  });
  if(profile.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  await use(button('Bag'));
  const grid=bag.locator('[data-inventory-group="items"] .menu-inventory-grid');
  const weapon=grid.locator('[data-equip-drag="weapon"]').first();
  const id=await weapon.getAttribute('data-id');
  await select(weapon);
  assert.match(await preview.innerText(),/Weapon/);
  await checkpoint(ctx,'gear-preview');
  await use(weapon);
  await checkDetail('gear-detail');
  if(profile==='desktop-chromium'){
    await use(close);
    await returned();
    const hand=bag.locator('[data-gear-slot="weapon"]');
    await weapon.dragTo(hand);
    assert.equal(await page.evaluate(()=>__bw.S.eq.weapon),id);
    await use(hand);
    await checkDetail('worn-detail');
    await use(close);
    await returned();
    assert.equal(await page.evaluate(()=>__bw.S.eq.weapon),id);
    await hand.dragTo(grid);
    assert.ok(!await page.evaluate(()=>__bw.S.eq.weapon));
    assert.equal(await page.evaluate(()=>__bw.Combat.swapLeft()),.75,'Removing a weapon in the paused Bag still owes full field recovery');
  } else {
    // Reproduce WebKit pointer releases without a native click. The first
    // contact leaves the button and returns. The second stays inside it.
    const drift=async (id,dx)=>close.evaluate((b,{id,dx})=>{
      const box=b.getBoundingClientRect();
      for (const [type,x] of [['pointerdown',0],['pointermove',dx],['pointerup',13]]) {
        b.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,
          isPrimary:true,pointerType:'touch',pointerId:id,
          clientX:box.x+box.width/2+x,clientY:box.y+box.height/2}));
      }
      return new Promise(resolve=>setTimeout(resolve,0));
    },{id,dx});
    await drift(981,35);
    assert.ok(await detail.isVisible());
    await drift(982,13);
    await returned();
    await use(weapon);
    await detail.waitFor();
    await use(close);
    await returned();
    assert.ok(!await page.evaluate(()=>__bw.S.eq.weapon));
  }
  await page.setViewportSize({width:320,height:568});
  const spare=grid.locator('[data-equip-drag="weapon"]').last();
  await select(spare);
  const scrolled=await grid.evaluate(node=>node.scrollTop);
  assert.ok(scrolled>0);
  if(profile==='desktop-chromium')await spare.press('Space');
  else await use(spare);
  await checkDetail('scrolled-detail');
  assert.equal(await grid.evaluate(node=>node.scrollTop),scrolled);
  await use(close);
  await returned();
  assert.ok(await spare.evaluate(node=>node.hasAttribute('data-bag-inspected')));
  assert.equal(await grid.evaluate(node=>node.scrollTop),scrolled);
  // The Named Rares book opens its own page, which still uses Back.
  const last=grid.locator('[data-menu-action="bag.inspect"]').last();
  await select(last);
  const where=await grid.evaluate(node=>node.scrollTop);
  assert.ok(where>0);
  if(profile==='desktop-chromium')await last.press('Space');
  else await use(last);
  await use(button('Back'));
  assert.ok(await last.evaluate(node=>node.hasAttribute('data-bag-inspected')));
  assert.equal(await grid.evaluate(node=>node.scrollTop),where);
  await checkpoint(ctx,'scrolled-back');
}
module.exports={name:'carry-ground',run,localOnly:true,timeout:120000};
