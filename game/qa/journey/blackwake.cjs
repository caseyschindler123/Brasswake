'use strict';

const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls,scene}=require('./player.cjs');

async function run(ctx){
  const {page,profile,url}=ctx, {use}=controls(ctx);
  const local=new URL(url);
  assert.equal(local.hostname,'localhost');
  await page.addInitScript(({owner,origin,key})=>{
    if(window!==top||location.origin!==origin||sessionStorage.getItem('private-check'))return;
    if(localStorage.length)throw Error('A fresh synthetic origin is required to test discovery.');
    localStorage.setItem(key,JSON.stringify(owner));
    // The charter fixture tests world assembly and recovery. Audio has its own journeys.
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
    sessionStorage.setItem('private-check','1');
  },{owner:account(),origin:local.origin,key});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await scene(page);
  ctx.log('Synthetic traveler entered the live surface');
  await page.evaluate(()=>{
    const world=Scene.debug().world;
    Scene.hop(...world.blackwakeTraveler.approach);
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await use('#world-contact[aria-label="Warning sign"]');
  const warning=page.locator('[data-menu-page="map.location"]');
  await warning.getByText('The guards can’t help you past this sign. Turn back now if you want their protection.').waitFor();
  assert.equal(await page.evaluate(()=>!!__bw.S.blackwakeKnown),false);
  await use(warning.getByRole('button',{name:'Close',exact:true}));
  ctx.log('The warning sign can be read before discovering the settlement');
  const initial=await page.evaluate(()=>{
    const world=Scene.debug().world,b=world.blackwake;
    const route=world.cartography.navigator.route(world.blackwakeTraveler.approach,world.blackwakeTraveler.home,[]);
    if(!route)throw Error('No footpath to the private settlement.');
    const first=route.path.findIndex(([x,y])=>b.townCells.has(y*world.w+x));
    if(first<2)throw Error('No physical approach before the private settlement.');
    const [x,y]=route.path[first-1];
    Scene.hop(x,y);
    const ports=b.passages.length;
    const legal=Array.from(world.townWatch.values(),e=>e.watchRegion);
    return {
      ports, secret:Scene.cartographyCatalogue().every(site=>!site.id.startsWith('blackwake')),
      lawful:Array.from({length:8},(_,index)=>legal.filter(r=>r===index+1).length),
      onFoot:!Scene.inBlackwake(), seen:!!__bw.S.blackwakeKnown
    };
  });
  assert.ok(initial.ports>0);
  assert.deepEqual(initial.lawful,[8,8,8,8,8,8,8,8]);
  assert.ok(initial.secret&&initial.onFoot&&!initial.seen);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  ctx.log('Private foothill and lawful posts verified');
  const target=await page.evaluate(()=>{
    const {world,P}=Scene.debug();
    const route=world.cartography.navigator.route([P.x,P.y],world.blackwakeTraveler.home,[]);
    const to=route?.path[1];
    if(!to)throw Error('No reachable private arrival.');
    const [x,y]=Scene.projectWater(to[0]+.5,to[1]+.5),[beforeX,beforeY]=Scene.projectWater(P.x+.5,P.y+.5);
    const dx=x-beforeX,dy=y-beforeY,n=Math.hypot(dx,dy);
    return {dx:dx/n,dy:dy/n,key:Math.abs(dx)>Math.abs(dy)?(dx>0?'ArrowRight':'ArrowLeft'):
      (dy>0?'ArrowDown':'ArrowUp')};
  });
  if(profile.startsWith('phone')){
    const stick=page.locator('#movement-joystick');
    await stick.waitFor();
    const {x,y,width,height}=await stick.boundingBox();
    const cx=x+width/2,cy=y+height/2,span=.27*Math.min(width,height);
    await page.mouse.move(cx,cy);
    await page.mouse.down();
    try{
      await page.mouse.move(cx+target.dx*span,cy+target.dy*span);
      await page.waitForFunction(()=>Scene.inBlackwake()&&!!__bw.S.blackwakeKnown,{},{timeout:7000});
    }finally{await page.mouse.up();}
  }else{
    await page.keyboard.down(target.key);
    try{await page.waitForFunction(()=>Scene.inBlackwake()&&!!__bw.S.blackwakeKnown,{},{timeout:7000});}
    finally{await page.keyboard.up(target.key);}
  }
  ctx.log('Walked into the settlement and earned personal discovery');
  const town=await page.evaluate(()=>{
    const world=Scene.debug().world;
    return {
      discovered:Scene.cartographyCatalogue().some(site=>site.id==='blackwake'),
      guards:Scene.watchActors().filter(e=>world.blackwake.townCells.has(e.y*world.w+e.x)).length,
      recorded:JSON.parse(localStorage.getItem('brasswake.acct.v10')).worlds[0].slots[0].blackwakeKnown
    };
  });
  assert.deepEqual(town,{discovered:true,guards:0,recorded:true});

  await page.evaluate(()=>{
    const m=Scene.debug().world, wharf=m.blackwake.services.get('wharf');
    const stand=Scene.safePosition([wharf.e.x,wharf.e.y+1],m.blackwake.region);
    if(!stand)throw Error('No approach to the private wharf.');
    Scene.hop(...stand);
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await Promise.all([
    page.waitForRequest('**/fleet/crossing.webp'),
    use('#world-contact[aria-label="Boatman"]')
  ]);
  const sailing=page.getByRole('dialog').filter({hasText:'Private passage'});
  await sailing.waitFor();
  await page.evaluate(()=>{
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
    proto.drawImage=function(source,...args){
      const result=draw.call(this,source,...args);
      if(source instanceof HTMLImageElement&&source.src.endsWith('/fleet/crossing.webp')&&source.naturalWidth){
        window.crossingPainted=true;
        proto.drawImage=draw;
      }
      return result;
    };
  });
  await use(sailing.getByRole('button',{name:/^Sail to /}).first());
  await page.waitForFunction(()=>__bw.S.blackwakeVoyage?.remaining>0);
  const departure=await page.evaluate(()=>{
    const saved=JSON.parse(localStorage.getItem('brasswake.acct.v10')).worlds[0].slots[0];
    const voyage=saved.blackwakeVoyage;
    return !!voyage?.remaining&&voyage.remaining<=voyage.duration&&Scene.inBlackwake();
  });
  assert.ok(departure,'Boarding must persist the crossing before changing the player position');
  ctx.log('Private wharf contact began a saved voyage');
  await page.waitForFunction(()=>window.crossingPainted&&__bw.S.blackwakeVoyage?.remaining>0);
  ctx.log('The chosen ferry appeared on the sailing screen before reload');

  // Set up an already-boarded disposable traveler near the end of the same
  // voyage. Runtime countdown, arrival validation and saving still run.
  await page.addInitScript(({key,origin})=>{
    if(window!==top||location.origin!==origin||sessionStorage.getItem('private-arrival-check'))return;
    const snapshot=JSON.parse(localStorage.getItem(key));
    const voyage=snapshot.worlds[0].slots[0].blackwakeVoyage;
    if(!voyage)return;
    sessionStorage.setItem('private-arrival-check','1');
    sessionStorage.setItem('private-expected-landing',JSON.stringify(voyage.at));
    voyage.remaining=.5;
    localStorage.setItem(key,JSON.stringify(snapshot));
  },{key,origin:local.origin});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await page.waitForFunction(()=>{
    const current=__bw.S,saved=JSON.parse(localStorage.getItem('brasswake.acct.v10')).worlds[0].slots[0];
    const destination=JSON.parse(sessionStorage.getItem('private-expected-landing'));
    return !!Scene.debug().map&&current.blackwakeKnown&&saved.blackwakeKnown&&!current.blackwakeVoyage&&
      !saved.blackwakeVoyage&&!Scene.inBlackwake()&&Array.isArray(destination)&&
      Scene.pos().every((value,index)=>value===destination[index])&&saved.pos.every((value,index)=>value===destination[index]);
  },{},{timeout:12000});
  ctx.log('A resumed private voyage ended at its lawful landing');
}

module.exports=[{name:'private-settlement-discovery',localOnly:true,run,timeout:150000}];
