'use strict';
const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls}=require('./player.cjs');

async function run(ctx){
  const {page,url,capture}=ctx;
  assert.equal(new URL(url).hostname,'localhost');
  const seed=account();
  const {use}=controls(ctx);
  await page.addInitScript(({seed,key,origin})=>{
    if(window!==top||location.origin!==origin||sessionStorage.stageSeed)return;
    if(localStorage.length)throw Error('Expected disposable origin');
    sessionStorage.stageSeed='1';
    localStorage.setItem(key,JSON.stringify(seed));
  },{seed,key,origin:new URL(url).origin});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  // Isolate one already earned lesson at the moment before the reveal.
  // The contact, every subsequent choice, commit and resume use the game.
  await page.evaluate(()=>{
    if(!Scene.enterHall(1))throw Error('Missing training hall');
    const e=Scene.find(a=>a.kind==='odalys');
    if(!e)throw Error('Missing teacher');
    for(const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]]){
      Scene.hop(e.x+dx,e.y+dy);
      if(Scene.farmReach(e))break;
    }
    if(!Scene.farmReach(e))throw Error('No reachable teacher');
    const p=__bw.S.pilgrimage.campaign;
    Object.assign(p,{v:1,owner:__bw.S.uid,worldId:0,incident:'pending',active:'M-06',
      completed:{'M-05':true},scenes:{'M-06':{cursor:'action:182',answers:{},variant:{}}}});
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const visit=async()=>{
    await page.evaluate(()=>{__bw.HOST.interact(Scene.find(e=>e.kind==='odalys'));});
    const talk=page.getByRole('button',{name:'Talk to Odalys',exact:true});
    await talk.waitFor();
    await use(talk);
    await dialog.waitFor();
    assert.equal(await page.locator('#registered-menu').isVisible(),false);
    assert.doesNotMatch(await page.locator('#toast').innerText(),/This menu is no longer available/);
  };
  const dialog=page.locator('dialog[data-story-scene][open]');
  const view=cursor=>dialog.locator('canvas[data-cursor="'+cursor+'"]');
  const snapshot=()=>page.evaluate(()=>[__bw.S.uid,__bw.S.gold,Scene.pos(),JSON.stringify(__bw.A.worlds[0].calendar)]);
  const cursor=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).worlds[0].slots[0].pilgrimage.campaign,key);
  await visit();
  const start=view('action:182');
  await start.waitFor();
  const before=await snapshot();
  await dialog.locator('[data-cursor="action:182"][data-phase="settled"]').waitFor();
  assert.ok((await start.getAttribute('data-cast')).includes('Hesper Coyle'));
  assert.match(await dialog.innerText(),/Your hand is still pointing at the dummy/);
  await capture('warning');
  await use(dialog.locator('summary'));
  assert.match(await dialog.locator('details pre').innerText(),/SELECT/i);
  await use(dialog.locator('summary'));
  await use(dialog.getByRole('button',{name:'Continue',exact:true}));
  await dialog.locator('[data-cursor="line:184"][data-phase="impact"]').waitFor();
  await capture('impact');
  const saved=await cursor();
  assert.equal(saved.incident,'shown');
  assert.equal(saved.scenes['M-06'].cursor,'line:184');
  await dialog.locator('[data-cursor="line:184"][data-phase="settled"]').waitFor();
  assert.deepEqual(await snapshot(),before);
  await capture('after');
  await use(dialog.getByRole('button',{name:'Return later'}));
  await dialog.waitFor({state:'hidden'});
  await page.emulateMedia({reducedMotion:'reduce'});
  await visit();
  await dialog.locator('[data-cursor="line:184"][data-phase="settled"]').waitFor();
  assert.equal((await cursor()).incident,'shown');
  assert.equal((await snapshot())[1],before[1]);
  await use(dialog.getByRole('button',{name:'Return later'}));
  assert.equal(await page.locator('.pilgrimage-stage').count(),0);
}
module.exports=[{name:'monastery-performance',localOnly:true,run}];
