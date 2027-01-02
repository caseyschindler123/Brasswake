'use strict';
const {sourcePath} = require('../source.cjs');

const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const BlackwakePlan=require(sourcePath('blackwake_plan'));
const Geography=require('../../src/geography');
const Navigation=require(sourcePath('navigation'));
const TownWatch=require(sourcePath('town_watch'));
const BoatRoutes=require('../../src/boat_routes');

test('each lawful town has eight distinct level 70 watches and their placement preserves exclusions',()=>{
  const all=[];
  for(let region=1;region<=8;region++)for(let index=0;index<8;index++){
    const guard=TownWatch.record(region,index);
    assert.equal(guard.level,70);
    assert.equal(guard.circle,8);
    assert.equal(guard.region,region);
    all.push(guard);
  }
  assert.equal(new Set(all.map(guard=>guard.id)).size,64);
  assert.equal(new Set(all.map(guard=>guard.name)).size,64);
  assert.equal(TownWatch.record(9,0),null);
  const excluded=new Set(['10,10','11,10','10,11','9,10']);
  const at=TownWatch.nearest([10,10],(x,y)=>!excluded.has(x+','+y),2);
  assert.ok(at&&!excluded.has(at.join(',')));
  assert.equal(TownWatch.nearest([10,10],()=>false,2),null);
});

test('private suspicion differences follow the resident and visitor standing',()=>{
  const step=BlackwakePlan.suspicion;
  const stage=BlackwakePlan.suspicionStage;
  assert.equal(step(0,30,'murderer','innocent',true),1);
  assert.equal(step(0,30,'murderer','criminal',true),.5);
  assert.equal(step(0,20,'murderer','hunter',true),1);
  assert.equal(step(0,120,'merchant','murderer',true),0);
  assert.equal(step(0,120,'merchant','wanted',true),0);
  assert.equal(step(.5,20,'merchant','innocent',false),0);
  assert.deepEqual([.01,.25,.5,.75,1].map(stage),['Noticed','Watching','Approaching','Following','Hostile']);
});

function privateWorldFixture(){
  const [w,h]=Geography.size,size=w*h;
  const planes=Object.fromEntries(['t','b','reg','fo','o','solid','keep','surface','townPublic']
    .map(field=>[field,new Uint8Array(size)]));
  planes.t.fill(4);
  const m={w,h,...planes,ents:[],props:[],ferries:[],blds:[],occ:new Map(),
    doorApproaches:new Set(),stairApproaches:new Set()};
  for(const {x,y} of BlackwakePlan.terrain.values()){
    if(!Geography.land(x,y))continue;
    const i=y*w+x;
    m.t[i]=0;m.b[i]=m.reg[i]=Geography.region(x,y);
  }
  const chartRouteOpen=(m,x,y)=>x>0&&y>0&&x<w-1&&y<h-1&&m.t[y*w+x]!==4&&
    !m.solid[y*w+x]&&!m.occ.has(y*w+x);
  function worldGrownBuilding(m,x,y,w,h,slot,r,{name}){
    for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)
      assert.ok(chartRouteOpen(m,u,v),'building needs a dry footprint');
    const door={side:'south',outside:{x:Math.floor(w/2),y:h}},b={x,y,w,h,name,plan:{doors:[door]}};
    for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)m.solid[v*m.w+u]=1;
    m.doorApproaches.add((y+h)*m.w+x+door.outside.x);
    m.blds.push(b);
    return b;
  }
  let known=false;
  const ctx={BlackwakePlan,Geography,Navigation,TownWatch,chartRouteOpen,worldGrownBuilding,
    ServicePlaces:{typeFor:()=>null},
    BoatRoutes,PersonalBoats:{launchDocks:[],waters:[]},addEnt:(m,e)=>{m.ents.push(e);return e;},
    world:m,map:m,host:{blackwakeKnown:()=>known}};
  const src=fs.readFileSync(path.join(__dirname,'../../src/scene_blackwake.js'),'utf8');
  vm.runInNewContext(src,ctx);
  return {m,ctx,reveal:()=>{known=true;}};
}

test('the builder and homes have unobstructed doorways below the projected roofline',()=>{
  const Buildings=require(sourcePath('buildings'));
  const world=fs.readFileSync(path.join(__dirname,'../../src/scene_world.js'),'utf8');
  const fits=vm.runInNewContext(world.slice(world.indexOf('function townEntrancePoints('),
    world.indexOf('function townEntrances('))+'\ntownBuildingFits',{T:16});
  const survey=require('../../src/pilgrimage_town_plan');
  const placed=[];
  for(const {id,at:[x,y],slot='cottage',w,h} of [...BlackwakePlan.lots,...BlackwakePlan.cottages]){
    const plan=Buildings.compile({id,x,y,w,h,doors:['south']});
    const b={x,y,w,h,slot,r:7,plan,by:(y+h)*16-1};
    assert.ok(fits(b,placed),id+' sightline');
    if(id==='builder')assert.ok(!fits({...b,y:y+1,by:b.by+16},placed),'smithy obscures a nearer door');
    const moved=survey.revisionFour.find(([r,,,u,v])=>r===9&&u===x&&v===y);
    if(['builder','broker','cottage-3'].includes(id))assert.deepEqual(moved?.slice(5),[w,h]);
    const d=plan.doors[0].outside;
    assert.ok(BlackwakePlan.terrain.get([x+d.x,y+d.y].join(','))?.ward,id+' opens onto its lane');
    placed.push(b);
  }
});

test('the cove has a named walk to each staffed entrance, clear of the housing plots',()=>{
  const {m,ctx}=privateWorldFixture();
  ctx.fitBlackwake(m);
  const {ward,services,housingCells}=m.blackwake;
  for(const [id,{at,e}] of services){
    if(id==='wharf')continue;
    const i=at[1]*m.w+at[0];
    assert.ok(ward.has(i),id+' opens on a walk');
    assert.ok([2,3].includes(m.t[i])&&!m.solid[i],id+' has a dry clear turn');
    assert.ok(!m.doorApproaches.has(e.y*m.w+e.x),id+' staff clear of threshold');
  }
  for(const i of ward.keys()){
    assert.ok(!housingCells.has(i),'do not designate a saved home as a public street');
    assert.equal(m.solid[i],0,'street does not cut a building');
  }
});

test('private physical approach, staffed services and wharf fit without publishing map marks',()=>{
  const {m,ctx,reveal}=privateWorldFixture();
  ctx.fitBlackwake(m);
  assert.equal(m.blackwake.services.size,10);
  assert.equal(m.blds.filter(b=>b.blackwake).length,13);
  assert.equal(m.ents.filter(e=>e.blackwakeAction==='warning').length,1);
  assert.equal(ctx.blackwakeMarks().length,0);
  reveal();
  assert.equal(ctx.blackwakeMarks().length,11);
  const privatePosition=BlackwakePlan.lots[0].at[1]*m.w+BlackwakePlan.lots[0].at[0];
  const coast=BlackwakePlan.water;
  assert.equal(m.t[coast[1]*m.w+coast[0]],4);
  assert.ok(BoatRoutes.landings(m,...coast).some(([x,y])=>m.blackwake.landingCells.has(y*m.w+x)));
  assert.ok(!m.blackwake.landingCells.has(privatePosition));
  assert.ok(m.blackwake.original.size>0);
  assert.ok(m.blackwake.housingCells.size>200);
  assert.ok(m.blackwakeTraveler.home.every(Number.isInteger));
});

test('resuming a private passage revalidates discovery, destination and time',()=>{
  const {m,ctx,reveal}=privateWorldFixture();
  ctx.fitBlackwake(m);
  const route={id:'private:fixture',region:1,duration:60,from:BlackwakePlan.dock,to:[10,10]};
  m.blackwake.passages.push(route);
  const voyage={id:route.id,remaining:.5,duration:60,exit:true,region:1,at:[10,10]};
  assert.equal(ctx.blackwakeVoyageValid(voyage),false);
  reveal();
  assert.equal(ctx.blackwakeVoyageValid(voyage),true);
  assert.equal(ctx.blackwakeVoyageValid({...voyage,at:[11,10]}),false);
  assert.equal(ctx.blackwakeVoyageValid({...voyage,region:2}),false);
  assert.equal(ctx.blackwakeVoyageValid({...voyage,remaining:61}),false);
  assert.equal(ctx.blackwakeVoyageValid({...voyage,exit:false}),false);
  assert.equal(ctx.blackwakeVoyageValid({...voyage,id:'obsolete'}),false);
});
