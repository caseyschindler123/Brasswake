'use strict';
const assert=require('node:assert/strict');
const {enter,scene}=require('./player.cjs');

// Independent ceilings for the ordinary field. A larger runtime setting
// must not silently raise its own test limit. Do no timing work in CI.
function checkBudgets({npc,bank,buildings,town,region,windows,view,world,overlay,zoom,scale}){
  const MiB=1024*1024;
  function within(name,value,limit){
    assert.ok(Number.isSafeInteger(value)&&value>=0&&value<=limit,
      name+' measured '+value+' with maximum '+limit);
  }
  function retained(name,limit,max,...parts){
    within(name+' setting',limit,max);
    assert.ok(limit>0,name+' disabled');
    for(const n of parts)within(name,n,limit);
    if(parts.length>1)within(name+' combined',parts.reduce((a,b)=>a+b,0),limit);
  }
  retained('NPC frames',npc.limit,768,npc.frames);
  retained('NPC frame bytes',npc.budgetBytes,16*MiB,npc.bytes);
  retained('clothing cells',npc.materialLimit,32,npc.materials);
  retained('clothing bytes',npc.assetLimit,48*MiB,npc.assetBytes);
  const strips=npc.motion;
  retained('motion bytes',strips.limit,16*MiB,strips.bytes,strips.partialBytes);
  within('motion peak',strips.high,strips.limit);
  within('pending motion',strips.pending,24);
  within('concurrent decodes',bank.peakDecoding,2);
  within('character images',bank.used,112*MiB);
  within('reserved clothing',bank.reserved,112*MiB);
  within('character bank',bank.used+bank.reserved,112*MiB);
  // Buildings used by the current frame can exceed their soft target.
  retained('building target',buildings.budgetBytes,32*MiB);
  retained('Tallyport bytes',town.budgetBytes,32*MiB,town.bytes,town.temporaryBytes);
  retained('regional roofs',region.budgetBytes,16*MiB,region.bytes);
  retained('regional surfaces',region.surfaceBudget,8*MiB,region.surfaces);
  retained('window bytes',windows.budget,3*MiB,windows.bytes);
  for(const axis of [0,1]){
    const length=view[axis],pad=scale>=2&&zoom*scale>3?1/3:0;
    assert.equal(world[axis],3*Math.ceil(length/zoom+pad),'world backing axis '+axis);
    assert.equal(overlay[axis],Math.round(length*scale),'overlay backing axis '+axis);
  }
}

// The path crosses a chunk boundary at 1024. Use ordinary walking controls
// on both passes. A still screenshot cannot witness camera movement.
async function walk(page,phone,sign){
  const key=sign>0?'ArrowDown':'ArrowUp';
  const from=await page.evaluate(()=>Scene.debug().P.fx);
  if(phone){
    const {x,y,width,height}=await page.locator('#movement-joystick:visible').boundingBox();
    await page.mouse.move(x+width/2,y+height/2);
    await page.mouse.down();
  }else await page.keyboard.down(key);
  try{
    if(phone){
      const {x,y,width,height}=await page.locator('#movement-joystick:visible').boundingBox();
      await page.mouse.move(x+width/2,y+height*(.5+.25*sign));
    }
    return await page.evaluate(async({from,sign})=>{
      const canvas=document.querySelector('#stage canvas.game'),stage=canvas.parentElement;
      const overlay=stage.querySelector('canvas.over');
      const t=performance.now(),steps=new Set();
      const close=(a,b)=>Math.abs(a-b)<.01;
      const scale=Math.min(3,devicePixelRatio);
      let previous;
      for(;;){
        await new Promise(requestAnimationFrame);
        const d=Scene.debug(),{P,zoom}=d,rect=canvas.getBoundingClientRect(),view=stage.getBoundingClientRect();
        const over=overlay.getBoundingClientRect();
        if(!['left','right','top','bottom'].every(k=>close(over[k],view[k])))throw Error('Detached overlay');
        if(rect.left>view.left+.01||rect.top>view.top+.01||rect.right<view.right-.01||rect.bottom<view.bottom-.01)
          throw Error('Exposed field edge '+JSON.stringify({rect,view}));
        // A static point away from the world origin may have a fractional
        // phase of its own at 115%. The common translation must be integral.
        const point=Scene.projectWater(0,0);
        const [x,y]=point.map((v,i)=>scale*(v+(i?rect.top-view.top:rect.left-view.left)));
        for(const v of (scale===1?point.map(n=>n*3/zoom):[x,y]))
          if(!close(v,Math.round(v)))throw Error('Unaligned field origin '+v);
        if(previous!=null&&(y-previous)*sign>.01)throw Error('Field moved backward');
        steps.add(Math.round(y*10));
        previous=y;
        // Reuse this browser response once at the end of each walk.
        if((P.fx-from)*sign>=1.2){
          const {used,reserved,peakDecoding}=CharacterBank.status();
          const {bytes,budgetBytes,surfaces,surfaceBudget}=d.regionalBuildingCache();
          const windows=d.regionalWindows();
          // The totals-only form omits the reusable reveal buffer. Keep the
          // actual canvas references in the page and send only counters.
          const town=d.measuredBuildingCache();
          return {steps:steps.size,scale,zoom,fx:P.fx,fy:P.fy,
            view:[stage.clientWidth,stage.clientHeight],world:[canvas.width,canvas.height],
            overlay:[overlay.width,overlay.height],npc:d.npcCache(),bank:{used,reserved,peakDecoding},
            buildings:d.buildingCache(),
            town:{bytes:town.bytes,temporaryBytes:town.temporaryBytes,budgetBytes:town.budgetBytes},
            windows:{bytes:windows.bytes,budget:windows.budget},
            region:{bytes,budgetBytes,surfaces,surfaceBudget}};
        }
        if(performance.now()-t>6000)throw Error('No clear vertical walk');
      }
    },{from,sign});
  }finally{
    if(phone)await page.mouse.up();
    else await page.keyboard.up(key);
  }
}

// Use the actual four cached diamonds and the production blit. A missing
// neighbor must expose pixels so this witness cannot pass on opaque filler.
async function junction(page){
  const result=await page.waitForFunction(()=>{
    const {world,CS}=Scene.debug(),x=1024/CS,y=2040/CS;
    const tiles=[[-1,-1],[0,-1],[-1,0],[0,0]].map(([dx,dy])=>
      [world.chunks.get((y+dy)*1000+x+dx),dx*CS,dy*CS]);
    if(tiles.some(([tile])=>!tile))return false;
    if(tiles.some(([tile])=>!tile.projected))throw Error('Missing projected ground');
    const c=document.createElement('canvas');
    c.width=c.height=96;
    const pen=c.getContext('2d');
    const view={project:(x,y)=>[16+(x-y)*16,16+(x+y)*8]};
    const gaps=()=>{
      const data=pen.getImageData(0,0,96,96).data;
      let count=0;
      for(let i=3;i<data.length;i+=4)if(data[i]!==255)count++;
      return count;
    };
    let missing;
    for(const [tile,x,y] of tiles){
      if(!x&&!y)missing=gaps();
      ProjectedTerrain.draw(pen,tile,view,x,y,3);
    }
    const complete=gaps();
    c.width=c.height=0;
    return {missing,complete};
  });
  const {missing,complete}=await result.jsonValue();
  await result.dispose();
  assert.ok(missing>0);
  assert.equal(complete,0,'No transparent seam across four adjacent chunks');
  assert.ok(await page.evaluate(checkFieldDraw),'The active scene must blit cached diamonds');
}

// Observe the existing synchronous draw only. Private masks and pose fitting
// can read their own pixels. Recovery may probe one display pixel.
function checkFieldDraw(scene=Scene,terrain=ProjectedTerrain,stage=document.querySelector('#stage')){
  const draw=terrain.draw,field=stage.querySelector('canvas.game');
  const contexts=[field,stage.querySelector('canvas.over')].map(c=>c.getContext('2d'));
  const originals=contexts.map(g=>Object.getOwnPropertyDescriptor(g,'getImageData'));
  let count=0,readback;
  try{
    for(const g of contexts){
      const read=g.getImageData;
      g.getImageData=function(x,y,w,h,...args){
        if(Math.abs(w)>1||Math.abs(h)>1)readback=[w,h];
        return read.call(this,x,y,w,h,...args);
      };
    }
    terrain.draw=(pen,tile,...args)=>{
      if(pen.canvas===field&&tile.projected)count++;
      return draw(pen,tile,...args);
    };
    scene.debug().draw();
    if(readback)throw Error('Display readback during field draw '+readback.join('x'));
    return count;
  }finally{
    terrain.draw=draw;
    contexts.forEach((g,i)=>{
      if(originals[i])Object.defineProperty(g,'getImageData',originals[i]);
      else delete g.getImageData;
    });
  }
}

// Run in the page so the occupancy check and placement share one tick.
function placeCrossing(scene=Scene){
  const {world}=scene.debug(),blocked=[];
  for(const offset of [0,-1,1,-2,2,-3,3,-4,4,-5,5,-6,6,-7,7]){
    const y=2040+offset;
    let reason;
    for(let dx=0;dx<=2&&!reason;dx++)for(let dy=0;dy<=2;dy++){
      const i=(y+dy)*world.w+1023+dx;
      reason=!world.seen[i]?'unseen':world.solid[i]?'solid':world.occ.has(i)?'occupied':world.t[i]===4?'water':null;
      if(reason){blocked.push([1023+dx,y+dy,reason]);break;}
    }
    if(!reason){
      scene.hop(1023,y);
      return y;
    }
  }
  throw Error('No clear crossing beside the four-chunk junction '+JSON.stringify(blocked));
}

async function run(ctx){
  const {page,profile,log,capture}=ctx,phone=profile.startsWith('phone');
  await enter(ctx,'Shea');
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Salt crystals and other resources can occupy the requested tile.
  // Check the same x=1024 crossing before moving. The game otherwise
  // relocates the actor and slides around the obstacle on the way back.
  const pathY=await page.evaluate(placeCrossing);
  log('Vertical crossing from 1023,'+pathY);
  await page.waitForFunction(()=>Scene.viewSettled());
  assert.deepEqual(await page.evaluate(()=>Scene.pos()),[1023,pathY]);
  await junction(page);
  if(phone){
    // A release can be redirected after another overlay acquires capture.
    const stick=page.locator('#movement-joystick');
    const r=await stick.boundingBox();
    await page.mouse.move(r.x+r.width*.76,r.y+r.height/2);
    await page.mouse.down();
    try{
      assert.notEqual(await stick.getAttribute('data-mode'),'rest');
      await page.evaluate(()=>window.dispatchEvent(new PointerEvent('pointercancel',{pointerId:98765})));
      assert.notEqual(await stick.getAttribute('data-mode'),'rest','unrelated contact');
      await stick.evaluate(el=>{
        el.addEventListener('pointermove',e=>document.body.dispatchEvent(
          new PointerEvent('pointercancel',{pointerId:e.pointerId,bubbles:true})),{once:true});
      });
      await page.mouse.move(r.x+r.width*.78,r.y+r.height/2);
      assert.equal(await stick.getAttribute('data-mode'),'rest','cancel outside the joystick');
    }finally{await page.mouse.up();}
  }
  for(const sign of [1,-1]){
    const sample=await walk(page,phone,sign);
    checkBudgets(sample);
    log(JSON.stringify(summary(sample)));
    assert.equal(sample.scale,phone?3:1);
    assert.equal(Math.round(sample.zoom*100/(phone?2:3)),115);
    assert.ok(sample.steps>=3);
    assert.ok(Math.abs(sample.fx-sample.fy+pathY-1023)<.05);
    assert.ok((sample.fx-1024)*sign>0,'Walk across the 1024 boundary in each direction');
  }
  await capture('field-path');
  // Lose one cached surface. The visible hole must refill on a later frame
  // with the same detail, without having to leave and re-enter the world.
  const key=await page.evaluate(()=>{
    const {world,CS,P}=Scene.debug();
    const key=Math.floor(P.fy/CS)*1000+Math.floor(P.fx/CS);
    const tile=world.chunks.get(key);
    if(!tile?.projected||tile.width!==772||tile.height!==386)throw Error('Missing projected ground');
    tile.dispatchEvent(new Event('contextlost'));
    if(world.chunks.has(key)||tile.width||tile.height)throw Error('Stale tile after loss');
    return key;
  });
  await page.waitForFunction(key=>Scene.debug().world.chunks.get(key)?.projected,key);
  await scene(page);
  if(phone)await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>Scene.hop(963,2106));
  await page.waitForFunction(()=>Scene.viewSettled());
  const town=await walk(page,phone,1);
  checkBudgets(town);
  log('Town '+JSON.stringify(summary(town)));
  assert.ok(town.steps>=3&&Math.abs(town.fx-town.fy+1143)<.05);
  await scene(page);
  await capture('field-town');
}

function summary({steps,scale,zoom,fx,fy,world,overlay,bank,npc,town}){
  return {steps,scale,zoom,fx,fy,world,overlay,decoded:bank.used+bank.reserved,
    frames:npc.bytes,stripPeak:npc.motion.high,town:town.bytes+town.temporaryBytes};
}

module.exports=[{name:'field-motion',localOnly:true,phoneDpr:3,run}];
module.exports.placeCrossing=placeCrossing;
module.exports.checkBudgets=checkBudgets;
module.exports.checkFieldDraw=checkFieldDraw;
