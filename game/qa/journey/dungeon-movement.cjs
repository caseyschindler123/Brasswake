'use strict';
const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls,scene,checkpoint,muteUnsupported}=require('./player.cjs');
const Adventurers=require('../../src/adventurers');
const Dungeons=require('../../src/dungeons');

async function run(ctx){
  const {page,url,log}=ctx, {use}=controls(ctx);
  const owner=account(), world=owner.worlds[0];
  world.adventurers=Adventurers.normalize(null,1);
  const floor=Adventurers.scene(1,0);
  Object.assign(world.slots[0],{gd:-1,metRedWidow:true,
    dungeon:{layout:Dungeons.revision(1),r:1,f:0,x:13,y:11,tutorial:false}});
  // Two saved lawful hunters on the first leg inside the Bilge Vaults.
  for(const [id,x] of [[3,11],[14,14]]){
    Object.assign(world.adventurers.people[id],{at:[x,10],scene:floor,leg:2,wait:90});
  }
  await page.addInitScript(({owner,key,origin})=>{
    if(window!==top||location.origin!==origin)return;
    if(localStorage.length)throw Error('Expected a disposable origin');
    localStorage.setItem(key,JSON.stringify(owner));
  },{owner,key,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await muteUnsupported(ctx);
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await scene(page);
  await page.waitForFunction(()=>{
    const {adventurers,viewSettled}=Scene.debug();
    return viewSettled&&[3,14].every(id=>adventurers?.actors.get(id)?.rendered);
  });
  const repeated=await page.evaluate(async()=>{
    const overlay=document.querySelector('canvas.over').getContext('2d');
    const original=overlay.fillText, clear=overlay.clearRect, labels=[];
    let draws=0;
    try {
      overlay.clearRect=function(...args){draws++;return clear.apply(this,args);};
      overlay.fillText=function(text,...args){
        if(/^Combat Circle /.test(text))labels.push(text);
        return original.call(this,text,...args);
      };
      await new Promise(resolve=>{
        function observe(){if(draws>=2)resolve();else requestAnimationFrame(observe);}
        requestAnimationFrame(observe);
      });
      return {draws,labels};
    } finally {delete overlay.fillText;delete overlay.clearRect;}
  });
  assert.ok(repeated.draws>0,'Observed painted dungeon frames');
  assert.deepEqual(repeated.labels,[],'The floor warning belongs on stairs and the map');
  const initial=await page.evaluate(()=>{
    const {adventurers}=Scene.debug();
    return [3,14].map(id=>{
      const e=adventurers.actors.get(id), rt=adventurers.runtime.get(id);
      e.adventurer.wait=0;
      return {id,x:e.fx,y:e.fy,pace:rt.style.speed,action:rt.route[e.adventurer.leg].action,
        hunt:rt.route.find(stop=>stop.action==='hunt')?.scene};
    });
  });
  assert.deepEqual(initial.map(row=>row.action),['hunt','stairs']);
  assert.deepEqual(initial.map(row=>row.hunt),[Adventurers.scene(1,0),Adventurers.scene(1,3)]);
  assert.ok(initial[0].pace<initial[1].pace);
  await page.waitForFunction(rows=>rows.every(({id,x,y})=>{
    const e=Scene.debug().adventurers.actors.get(id);
    return e?.rendered&&Math.hypot(e.fx-x,e.fy-y)>1;
  }),initial);
  log(JSON.stringify({initial,steps:await page.evaluate(()=>[3,14].map(id=>{
    const e=Scene.debug().adventurers.actors.get(id);
    return [e.fx,e.fy];
  }))}));
  await checkpoint(ctx,'dungeon-hunters');
  // Walk deeper with the ordinary stick while both routes are live.
  const box=await page.locator('#movement-joystick').boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  const {from,heading}=await page.evaluate(()=>({from:Scene.dungeonFoot(),heading:Scene.projectHeading(0,1)}));
  await page.mouse.move(x,y);
  await page.mouse.down();
  try{
    await page.mouse.move(x+box.width*.45*heading[0],y+box.height*.45*heading[1]);
    await page.waitForFunction(start=>Scene.dungeonFoot()[1]>start+1,from[1]);
  }finally{await page.mouse.up();}
  assert.equal(await page.evaluate(()=>Scene.inDungeonMap()),true);
  // The nearest packs are inside the 26-tile simulation radius. Observe an
  // actual idle step, leaving the character out of their attack range.
  await page.waitForFunction(()=>Scene.ents().some(e=>e.kind==='mon'&&e.huntDistrict&&
    e.idleStep&&Math.hypot(e.fx-e.home[0],e.fy-e.home[1])>.2));
}
module.exports={name:'dungeon-movement',localOnly:true,run};
