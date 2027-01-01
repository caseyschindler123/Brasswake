'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {sourcePath}=require('../source.cjs');
const Companion=require(sourcePath('companion'));
const Movement=require(sourcePath('movement'));
const ActorRig=require(sourcePath('actor_rig'));

// Exercise the shipped path branch and gait clock, without a renderer or saves.
const scene=readFileSync(sourcePath('scene_b'),'utf8');
const pathStart=scene.indexOf('if (P.path.length) {',scene.indexOf('  function step(dt)'));
const pathEnd=scene.indexOf('    if (stepPilgrimagePortal(',pathStart);
assert.ok(pathStart>0 && pathEnd>pathStart);
const routeSource=readFileSync(join(__dirname,'../../src/scene_crash_route.js'),'utf8');
const create=new Function('Companion','Movement','ActorRig','mode',`
  const world={w:3000,t:{},pilgrimageCells:new Set(),landmarkCells:new Set(),venueRoofs:new Set()};
  for(let y=2067;y<2084;y++)for(let x=1016;x<1034;x++)world.pilgrimageCells.add(y*world.w+x);
  let map=world,now=0,allowed=true;
  const performance={now:()=>now},document={hidden:false},inputAvailable=()=>allowed;
  // Solid ridge along the north side of Tallyport's stadium. The painted
  // road below it remains clear. A blocked destination cannot be bypassed.
  const blocked=new Set([1034,1035,1036].map(x=>2063*world.w+x)),walls=new Set(),visits=[];
  const playerBlocked=(x,y)=>blocked.has(y*world.w+x);
  const playerMovementClear=(x,y,nx,ny)=>!walls.has(ny*world.w+nx);
  const playerMovementTile=playerBlocked;
  ${scene.slice(scene.indexOf('function playerPathClear('),scene.indexOf('function playerMovementSlide('))}
  const host={},activeHumanPath=false,RUN=ActorRig.speed(true),WALK=ActorRig.speed(false);
  const crossDungeonDoor=()=>false,moveOnStairs=()=>{},D8=()=>0,advanceGait=ActorRig.advance;
  const stopManualStep=()=>Movement.stop(P),onTile=()=>visits.push([P.x,P.y]);
  ${routeSource}
  const [x,y]=crashStart(mode),P={x,y,fx:x,fy:y,path:[],wd:19,walk:0};
  function step(dt=.05){
    now+=dt*1000;
    const fromX=P.fx,fromY=P.fy;
    ${scene.slice(pathStart,pathEnd)}
  }
  return {world,P,step,blocked,walls,visits,route:crashRoute(mode),start:crashStart,
    wait:ms=>now+=ms,leave:()=>map={},pause:value=>allowed=!value};
`);
const fixture=mode=>create(Companion,Movement,ActorRig,mode);

function walk(f,laps=1){
  for(let i=0;i<2400;i++){
    const before=[f.P.fx,f.P.fy];
    const state=f.route.tick();
    assert.deepEqual([f.P.fx,f.P.fy],before,'The controller cannot reposition the actor');
    if(state.laps===laps)return state;
    assert.ok(f.P.path.length && f.P.run);
    for(let j=0;j<3;j++){
      const x=f.P.fx,y=f.P.fy;
      f.step();
      assert.ok(Math.hypot(f.P.fx-x,f.P.fy-y)<=ActorRig.speed(true)*.05+1e-8);
    }
  }
  assert.fail('No complete circuit');
}

test('Comparison modes run the same populated streets and all four sides of the stadium twice',()=>{
  const f=fixture('A');
  const result=walk(f,2);
  assert.equal(result.laps,2);
  assert.ok(Math.abs(result.distance-f.visits.length)<.51);
  assert.equal(f.visits.length,564);
  const first=f.visits.slice(0,282);
  const bend=first.findIndex(([x,y])=>x===1033&&y===2063);
  assert.ok(bend>=0);
  assert.deepEqual(first.slice(bend,bend+3),[[1033,2063],[1033,2064],[1034,2064]]);
  assert.deepEqual(first,f.visits.slice(282));
  for(const [x,y] of [[966,2099],[1014,2076],[1026,2063],[1044,2076],[1025,2085],[984,2111]])
    assert.ok(first.some(([u,v])=>u===x && v===y));
  assert.ok(first.every(([x,y])=>!f.world.pilgrimageCells.has(y*f.world.w+x)));
  for(const mode of 'BCDEFG'){
    const g=fixture(mode);
    walk(g);
    assert.deepEqual(g.visits,first);
  }
  for(const mode of 'AHNO'){
    const point=f.start(mode);point[0]=0;
    assert.deepEqual(f.start(mode),[984,2111]);
  }
});

test('Short stadium, wide stadium, town, wilderness and ridge runs use distinct closed paths',()=>{
  for(const [mode,start,n] of [['I',[1025,2085],20],['J',[1025,2085],110],
    ['K',[984,2111],152],['L',[1004,2015],72],['M',[1023,2040],106]]){
    const f=fixture(mode);
    assert.deepEqual(f.start(mode),start);
    const state=walk(f);
    assert.equal(f.visits.length,n,mode);
    assert.deepEqual(f.visits.at(-1),start);
    assert.ok(Math.abs(state.distance-n)<.51);
    f.route.stop();
    assert.deepEqual(f.P.path,[]);
    assert.equal(f.P.run,false);
  }
});

test('A newly occupied step replans from live footing and avoids adjacent walls, roofs and water',()=>{
  const f=fixture('A'),at=(x,y)=>y*f.world.w+x;
  f.route.tick();
  f.step();
  f.blocked.add(at(983,2111));
  f.walls.add(at(983,2112));
  f.world.venueRoofs.add(at(982,2110));
  f.world.landmarkCells.add(at(982,2112));
  f.world.t[at(981,2110)]=4;
  f.step();
  assert.equal(f.P.path.length,0);
  walk(f);
  for(const [x,y] of f.visits){
    const k=at(x,y);
    assert.ok(!f.walls.has(k)&&!f.blocked.has(k)&&!f.world.venueRoofs.has(k)&&
      !f.world.landmarkCells.has(k)&&f.world.t[k]!==4);
  }
});

test('A pause does not issue movement. A stall, unrelated controls or a scene change ends the trial',()=>{
  const f=fixture('A');
  f.pause(true);f.route.tick();
  assert.equal(f.P.path.length,0);
  f.pause(false);f.route.tick();
  f.wait(12001);
  assert.throws(()=>f.route.tick(),/stopped moving/);
  f.P.path=[[984,2110]];
  f.route.stop();
  assert.deepEqual(f.P.path,[[984,2110]]);
  const h=fixture('K');
  h.P.path=[[984,2110]];
  assert.throws(()=>h.route.tick(),/lost movement control/);
  const g=fixture('J');
  g.leave();
  assert.throws(()=>g.route.tick(),/left the route/);
});
