require('./browser-path');
const {chromium,webkit}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {drivePath}=require('./browser/movement');
const engine=process.argv[2]==='webkit'?webkit:chromium, stdout=[];
const viewport=process.argv[3]==='desktop'?{width:1280,height:800}:{width:844,height:390};
const routes=process.argv.includes('--routes');
(async()=>{
 const browser=await engine.launch(),page=await browser.newPage({viewport,hasTouch:true,isMobile:viewport.width<1000});
 const errors=[];page.on('pageerror',e=>errors.push(e.stack));
 const base='http://localhost:'+(process.env.BW_TEST_PORT||31901);
 await page.goto(base+'/__visual?scene=dungeon');
 await page.locator('body[data-ready=dungeon]').waitFor({timeout:45000});
 let f=page.frames().find(f=>f.url().includes('visual_test=1'));
 async function move(f,heading,predicate,args){
  const stick=f.locator('#movement-joystick'),box=await stick.boundingBox();
  assert.ok(box,'normal joystick visible');
  const [x,y]=await f.evaluate(([x,y])=>Scene.projectHeading(x,y),heading);
  await page.mouse.move(box.x+box.width*(.5+.35*x),box.y+box.height*(.5+.35*y));
  await page.mouse.down();
  try{await f.waitForFunction(predicate,args,{timeout:6500});}
  finally{await page.mouse.up();}
 }
 const stage=async(r,from,to,offset,reset)=>f.evaluate(({r,from,to,offset,reset})=>{
  if(from<0){
   if(__bw.DG)__bw.DP.exit();
   const e=Scene.find(e=>e.kind==='stairs'&&e.r===r);
   Scene.hop(e.x,e.y+1);Scene.resume();
   return {heading:[0,-1],id:'surface-'+r};
  }
  if(reset||__bw.DG?.r!==r||__bw.DG?.f!==from){if(__bw.DG)__bw.DP.exit();__bw.DP.enter(r);if(from)__bw.DP.floor(from);}
  const {map}=Scene.debug();
  for(const e of map.ents)if(['mon','guard','keeper'].includes(e.kind))Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
  const e=map.ents.find(e=>e.flight&&e.to===to), at=DungeonDiagonal.arrival(e.flight,offset);
  if(reset) {
   Scene.hop(...at.map(Math.round));
   const {P}=Scene.debug();[P.fx,P.fy]=at;
   Scene.resume();
  }
  return {heading:e.flight.inward.map(v=>-v),id:e.id};
 },{r,from,to,offset,reset});
 async function cross(r,from,to,offset,reset=true){
  const fixture=await stage(r,from,to,offset,reset);
  await f.waitForFunction(()=>!Scene.debug().map.pending);
  try{await move(f,fixture.heading,to=>(__bw.DG?.f??-1)===to,to);}
  catch(e){const where=await f.evaluate(()=>({f:__bw.DG?.f,r:__bw.DG?.r,foot:Scene.dungeonFoot(),q:!!__bw.Q,say:!document.querySelector('#say').hidden}));throw Error(JSON.stringify({r,from,to,offset,...fixture,where}),{cause:e});}
  const fact=await f.evaluate(()=>({r:__bw.DG?.r??Scene.region(),f:__bw.DG?.f??-1,foot:Scene.dungeonFoot()}));
  assert.equal(fact.r,r);assert.equal(fact.f,to);stdout.push({r,from,to,offset,...fact});
 }
 async function signedRoute(r,floor){
  const query=async returning=>f.evaluate(({r,floor,returning})=>{
   if(!returning){
    if(__bw.DG)__bw.DP.exit();
    __bw.DP.enter(r);if(floor)__bw.DP.floor(floor);
   }
   const m=Scene.debug().map;
   for(const e of m.ents)if(['mon','guard','keeper'].includes(e.kind)){
    Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
   }
   const [x,y]=Scene.pos(),start=y*m.w+x;
   const exit=m.ents.find(e=>e.flight&&e.to>floor);
   const boss=m.ents.find(e=>e.kind==='keeper');
   const origin=returning||!exit&&!boss?m.entry:exit?exit.flight.landing.map(Math.round):[boss.x,boss.y];
   const targets=new Set(returning||exit?[origin.join()]:[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[origin[0]+dx,origin[1]+dy].join()));
   const queue=[start], previous=new Map([[start,-1]]);
   for(let i=0;i<queue.length;i++){
    const j=queue[i],px=j%m.w,py=Math.floor(j/m.w);
    if(targets.has([px,py].join())){
     const path=[];
     for(let at=j;at!==start;at=previous.get(at))path.push([at%m.w,Math.floor(at/m.w)]);
     return path.reverse();
    }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const nx=px+dx,ny=py+dy,n=ny*m.w+nx;
     const entity=m.occ.get(n);
     if(m.solid[n]||entity&&!['mon','guard','keeper'].includes(entity.kind)||previous.has(n)||
       m.layout.flights.some(step=>!DungeonDiagonal.flightClear(step,[px,py],[nx,ny])))continue;
     previous.set(n,j);queue.push(n);
    }
   }
   throw Error('No collision-clear route '+r+'/'+floor+' returning='+returning);
  },{r,floor,returning});
  for(const returning of [false,true]){
   const path=await query(returning);
   if(!path.length)continue;
   await drivePath(f,path,true);
   assert.deepEqual(await f.evaluate(()=>Scene.pos()),path.at(-1),r+'/'+floor);
   stdout.push({r,floor,returning,steps:path.length});
  }
 }
 const selected=process.argv[4]?.split(',').map(Number).filter(r=>r>=1&&r<=8);
 const regions=selected?.length?selected:[1,2,3,4,5,6,7,8];
 let reopened=false;
 for(const r of regions){
  if(routes){
   for(let floor=0;floor<4;floor++)await signedRoute(r,floor);
   console.log('Walked the required route and retreat on all four floors in region '+r);
   continue;
  }
  await cross(r,-1,0,0);await cross(r,0,-1,0);
  for(let z=0;z<3;z++)for(const side of [-.57,0,.57]){
   await cross(r,z,z+1,side);
   if(!reopened&&side===.57){
    const before=await f.evaluate(()=>{__bw.save();return {floor:__bw.DG.f,foot:Scene.dungeonFoot()};});
    await page.goto(base+'/index.html?visual_test=1');f=page.mainFrame();
    await f.locator('#artload').waitFor({state:'hidden',timeout:45000});
    await f.locator('[data-a=playslot]').first().click();
    await f.waitForFunction(()=>!!__bw.DG&&!Scene.debug().map.pending);
    const after=await f.evaluate(()=>({floor:__bw.DG.f,foot:Scene.dungeonFoot()}));
    assert.deepEqual(after,before,'save and reload preserve the fractional landing');
    reopened=true;
   }
   await cross(r,z+1,z,side,false);
  }
  console.log('Crossed both ways on all sampled edges in region '+r);
 }
 assert.deepEqual(errors,[]);
 fs.mkdirSync('work/diagonal-dungeons',{recursive:true});
 fs.writeFileSync('work/diagonal-dungeons/controls-'+process.argv.slice(2).join('-')+'.json',JSON.stringify(stdout,null,2));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
