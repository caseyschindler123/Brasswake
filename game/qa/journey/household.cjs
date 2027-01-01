'use strict';
const assert = require('node:assert/strict');
const {account,key} = require('../continuity/data.cjs');
const {controls,checkpoint} = require('./player.cjs');

async function run(ctx) {
  const {page,url,log} = ctx;
  assert.equal(new URL(url).hostname,'localhost');
  const {use,button} = controls(ctx);
  const seed = account();
  seed.worlds[0].slots[4].progression.xp=1900;
  await page.addInitScript(({key,seed,origin})=>{
    if(window===top && location.origin===origin && !sessionStorage.householdCheck) {
      if(localStorage.length) throw Error('Require a disposable origin');
      localStorage.setItem(key,JSON.stringify(seed));
      sessionStorage.householdCheck='1';
    }
  },{key,seed,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const play=page.locator('[data-menu-action="session.play"][data-menu-target="c90005"]:visible');
  await use(play);
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  // Verify the actual idle cell in both supported decode paths. A bitmap
  // is already decoded and has no HTML image readiness properties.
  const stride=await page.waitForFunction(()=>MountView.preload());
  const {width,height,solid}=await stride.evaluate(async sheet=>{
    if(sheet instanceof HTMLImageElement){
      await sheet.decode();
      if(!sheet.complete||!sheet.naturalWidth||!sheet.naturalHeight)throw Error('Incomplete horse image');
    }else if(!(sheet instanceof ImageBitmap))throw Error('Unknown horse source');
    const tile=document.createElement('canvas');
    tile.width=336;tile.height=352;
    const g=tile.getContext('2d');
    g.drawImage(sheet,1344,0,336,352,0,0,336,352);
    const pixels=g.getImageData(0,0,336,352).data;
    let solid=0;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>128)solid++;
    return {width:sheet.width,height:sheet.height,solid};
  });
  await stride.dispose();
  assert.deepEqual([width,height],[1680,5072]);
  assert.ok(solid>1000,'a full-size source must actually paint the standing horse');
  const state=()=>page.evaluate(key=>{
    const a=JSON.parse(localStorage.getItem(key)),w=a.worlds[a.world],s=w.slots[w.cur];
    return [a.world,w.main,w.cur,s.uid,s.sk,s.attr,w.slots[0].uid,w.slots[0].progression.xp];
  },key);
  const original=await state();
  assert.deepEqual(original.slice(0,4),[0,0,4,'c90005']);
  assert.deepEqual(original.slice(-2),['c90000',10]);
  const hud=page.locator('#hud-progression.points-available');
  await use(hud);
  const section=id=>page.locator('[data-point-page="'+id+'"]:visible');
  const skills=section('skills');
  const combat=skills.locator('details.menu-ui-row-disclosure').filter({hasText:'Combat'});
  const group=combat.locator('summary');
  await group.waitFor();
  assert.ok(await skills.locator('details.menu-ui-row-disclosure').count()>1);
  const change=async area=>{
    const plus=area.locator('button[aria-label^="Add point"]:visible:not([aria-disabled=true]):not(:disabled)').first();
    await use(plus);
    await area.getByText('+1',{exact:true}).waitFor();
    await button('Review changes').waitFor();
    assert.deepEqual(await state(),original,'Staging cannot change saved ranks');
    await checkpoint(ctx,'staged-'+await area.getAttribute('data-point-page'));
    await use(button('Reset'));
    await area.getByText('+1',{exact:true}).waitFor({state:'hidden'});
  };
  if(await combat.evaluate(el=>el.open)) {
    await group.evaluate(node=>node.scrollIntoView({block:'start'}));
    const before=(await group.boundingBox()).y;
    await use(group);
    await skills.locator('details.menu-ui-row-disclosure[open]').filter({hasText:'Combat'}).waitFor({state:'hidden'});
    await skills.locator('[data-menu-row="swords"]').waitFor({state:'hidden'});
    assert.ok(Math.abs((await group.boundingBox()).y-before)<2,'Folding Combat keeps its heading in place');
  }
  await use(group);
  await skills.locator('details.menu-ui-row-disclosure[open]').filter({hasText:'Combat'}).waitFor();
  const detail=page.locator('[data-menu-page="character.detail"]:visible');
  const inspect=async(area,id)=>{
    await use(area.locator('[data-menu-row="'+id+'"] .menu-ui-row-label'));
    await detail.locator('.rank-guide progress').waitFor();
  };
  await inspect(skills,'swords');
  const cross=detail.locator('.rank-step button').filter({has:page.locator('[data-action-art="swords.cross-cut"]')});
  await use(cross);
  await detail.getByText(/Frequent burst/).waitFor();
  assert.ok(await detail.locator('[data-painted-book="tome:swords"]').count());
  await checkpoint(ctx,'sword-ranks');
  await use(button('Back'));
  await change(skills);
  await use(group);
  await skills.locator('details.menu-ui-row-disclosure[open]').filter({hasText:'Combat'}).waitFor({state:'hidden'});
  const theft=skills.locator('summary.menu-ui-group-heading').filter({hasText:'Thievery'});
  await use(theft);
  const shortcut=skills.locator('[data-skill-bind="hiding"]');
  await shortcut.waitFor();
  const name=skills.locator('[data-menu-row="hiding"] .menu-ui-row-label');
  assert.ok((await shortcut.boundingBox()).x>(await name.boundingBox()).x);
  await checkpoint(ctx,'skill-shortcut');
  await use(shortcut);
  await page.locator('[data-menu-page="character.loadout"]:visible').waitFor();
  await use(button('Back'));
  await page.locator('[data-menu-page="character.loadout"]').waitFor({state:'hidden'});
  await shortcut.waitFor();
  assert.equal(await skills.locator('[data-menu-target="book-shadow"]').count(),0);
  for (const key of ['stealing','snooping','taming']) {
    assert.equal(await skills.locator('[data-skill-bind="'+key+'"]').count(),1,key+' tile');
  }
  await use(skills.locator('[data-menu-section="attributes"]'));
  await inspect(section('attributes'),'str');
  await detail.getByText('Max health',{exact:true}).waitFor();
  await detail.getByText('Physical power',{exact:true}).waitFor();
  await checkpoint(ctx,'strength-preview');
  assert.equal(await detail.locator('input').count(),0);
  await use(detail.getByRole('button',{name:'Increase Strength',exact:true}));
  await detail.getByText('80 → 81',{exact:true}).waitFor();
  assert.deepEqual(await state(),original,'The preview must leave saved attributes intact');
  await use(detail.getByRole('button',{name:'Decrease Strength',exact:true}));
  await detail.getByText('80',{exact:true}).waitFor();
  await use(button('Back'));
  await change(section('attributes'));
  await use(section('attributes').getByRole('button',{name:'Close',exact:true}));
  await page.locator('[data-menu-page="character"]').waitFor({state:'hidden'});
  assert.deepEqual(await state(),original);
  log('Both previews reset without charging either character');

  // Exercise the actual threshold and dismissal without recording its location.
  await page.evaluate(()=>{
    if(Scene.pilgrimageSite('pw-portal'))throw Error('Reached the threshold remotely');
    const e=Scene.pilgrimageSite('pw-portal',false);
    if(!e?.portal)throw Error('Missing threshold');
    // Screen east follows (+x,-y) on the isometric surface.
    Scene.hop(e.x-1,e.y+1);
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const seal=page.locator('dialog.pilgrimage-seal[open]');
  assert.equal(await seal.count(),0);
  await page.keyboard.down('ArrowRight');
  try{await seal.waitFor();}finally{await page.keyboard.up('ArrowRight');}
  await page.waitForFunction(()=>document.querySelector('dialog.pilgrimage-seal img')?.naturalWidth>0);
  await use(button('Return to the arch'));
  await seal.waitFor({state:'hidden'});
  assert.ok(await page.evaluate(()=>{
    const {world,map,P}=Scene.debug(),e=world.pilgrimagePortal;
    return world===map && Math.abs(P.fx-e.x)<1 && Math.abs(P.fy-e.y)<1 &&
      __bw.S.uid==='c90005' && !__bw.S.pilgrimage.campaign.active;
  }));
  assert.deepEqual(await state(),original);
  assert.deepEqual(await page.evaluate(()=>['b101','b102','b304','l25','unknown'].map(tpl=>Effects.leavesMark({tpl}))),
    [true,false,false,false,false]);
  log('Closed threshold, unchanged world, personal owner and creature reactions verified');

  // Start at a safe public approach. Only the actual reply can record a finding.
  await page.evaluate(()=>{
    const e=Scene.pilgrimageSite('pw-site-beam',false);
    if(!e||e.solid)throw Error('No public approach');
    Scene.hop(e.x,e.y);
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const approach=()=>page.evaluate(()=>{
    const e=Scene.pilgrimageSite('pw-site-beam');
    if(!e)throw Error('The observation cannot be reached from its public approach');
    __bw.HOST.interact(e);
  });
  const finding=page.locator('dialog[open] canvas[data-finding="rubbing"]');
  await approach();
  await button('Copy the shelter beam').waitFor();
  assert.equal(await finding.count(),0);
  await use(button('Copy the shelter beam'));
  await finding.waitFor();
  assert.ok(await finding.evaluate(el=>{
    const box=el.getBoundingClientRect(),panel=el.parentElement.querySelector('.story-conversation');
    return box.width>=100 && box.bottom<=panel.getBoundingClientRect().top &&
      getComputedStyle(el).pointerEvents==='none' &&
      el.getContext('2d').getImageData(el.width/2,el.height/2,1,1).data[3]>0;
  }),'An illustrated result must appear above the replies and leave them usable');
  await use(button('Leave'));
  await finding.waitFor({state:'detached'});
  await approach();
  await button('Leave').waitFor();
  assert.equal(await button('Copy the shelter beam').count(),0);
  assert.equal(await finding.count(),0);
  await use(button('Leave'));
  assert.deepEqual(await state(),original);
  log('One signed finding showed its close-up once and left the reader in control');
}
module.exports=[{name:'household-progress',localOnly:true,run}];
