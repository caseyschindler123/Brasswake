'use strict';

const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const Adventurers=require('../../src/adventurers');
const ActorRig=require('../../src/actor_rig');
const Clock=require('../../src/world_calendar');
const TownWatch=require('../../src/world/town_watch');
const Companion=require('../../src/player/companion');
const LiveCombat=require('../../src/combat/live_combat');
const read=name=>readFileSync(resolve(__dirname,'../../src/'+name+'.js'),'utf8');
test('regional streets begin at arrivals and do not double back across a lot or a dead branch',()=>{
  const plan=require('../../src/pilgrimage_town_plan'), geography=require('../../src/geography');
  const arrivals=[[1629,2700],[1394,1923],[1102,1665],[329,1308],[1524,1105],[1541,428],[922,741]];
  for(const [j,start] of arrivals.entries()){
    const r=j+2;
    assert.deepEqual(plan.streets[r][0][0],start,'arrival in region '+r);
    for(const line of plan.streets[r]){
      const seen=new Set();
      plan.walk(line,(x,y)=>{
        const k=x+','+y;
        assert.ok(!seen.has(k),'repeated step at '+k);
        seen.add(k);
      });
    }
  }
  for(const [r,x,y,u,v,w,h] of plan.revisionFour){
    if(r===9)continue;
    assert.deepEqual(plan.destination(r,x,y),[u,v]);
    assert.ok(geography.inTown(u,v,4)===r,'reserve urban frontage');
    for(const line of plan.streets[r])plan.walk(line,(a,b)=>{
      assert.ok(a<u||a>=u+w||b<v||b>=v+h,'lane inside the new room at '+a+','+b);
    });
  }
  assert.deepEqual(plan.destination(6,1525,1074),[1528,1116],'Kell care moved in both surveys');
});

test('A measured street view reuses its empty room, restores depth for a passerby and charges the same budget',()=>{
  const b={x:0,y:0,enter:true,plan:{id:3}},world={w:8,venueRoofs:new Map([[0,b]])};
  const noop=()=>{},painted=[],merged=[];
  let made=0,builds=0;
  const ctx={world,map:world,cam:{x:0,y:0},zoom:2,vw:90,vh:100,artVer:1,
    environmentLight:{night:0},buildingContainsPlayer:()=>false,revealedVenue:noop,
    regionalPath:noop,lw:()=>4,lh:()=>4,mk:()=>({id:++made,getContext:()=>({
      translate:noop,save:noop,restore:noop})})};
  const g={save:noop,restore:noop,beginPath:noop,clip:noop,fillRect:noop,translate:noop,
    drawImage:im=>painted.push(im.id)};
  const api=runInNewContext(read('scene_town_windows')+
    '\n({townWindowFrame,townWindowDraw,townWindowCapture,townWindowMaySee,bytes:()=>townWindowBytes})',ctx);
  const bytes=21*11*4;
  function frame(actor,id='tally-windowGround1'){
    api.townWindowFrame();painted.length=0;
    const view=api.townWindowDraw(b,id,(x,y,z)=>[10*x,15*y-5*z],
      {a:[1,1],e:[3,1],sill:0,head:2},()=>{
        builds++;
        return [[2,null,()=>merged.push(2)],[0,null,()=>merged.push(0)],[4,null,()=>merged.push(4)]];
      });
    if(actor)api.townWindowCapture({fx:0,fy:0,name:'Keeper'},[[1,{id:'coat'},12,6]],0);
    view.paint(g);
    return painted;
  }
  assert.deepEqual(frame(false),[1]);
  assert.deepEqual(frame(false),[1]);
  assert.deepEqual(merged,[0,2]);
  assert.equal(api.bytes(),bytes);
  assert.deepEqual(frame(true),[3,'coat',2]);
  assert.deepEqual(frame(false),[3,2]);
  assert.deepEqual(frame(true),[3,'coat',2]);
  assert.equal(api.bytes(),bytes*2);
  assert.equal(builds,2);
  assert.equal(made,3);
  assert.ok(api.townWindowMaySee(b,{},7,6,3,2,1),'keep just-touching support');
  assert.ok(api.townWindowMaySee(b,{},NaN,6,3,2,1),'keep uncertain poses');
  assert.equal(api.townWindowMaySee(b,{venueFloor:{floor:1}},11,6,3,2,1),false);
  assert.equal(api.townWindowMaySee(b,{},11,6,3,2,3),false);
  ctx.artVer++;
  assert.deepEqual(frame(false),[4]);
  assert.equal(api.bytes(),bytes);
  assert.deepEqual(frame(false,4),[6,5],'regional numeric ids keep original bands');
  assert.equal(api.bytes(),bytes*3);
});
const combat=read('scene_combat'),field=read('scene_b');
const streetStart=field.indexOf('    for (const e of map.ents)',field.indexOf('    stepAdventurers(dt);'));
const streetEnd=field.indexOf('    if (map.ents.some(e => e.dying',streetStart);
assert.ok(streetStart>0&&streetEnd>streetStart);
const scene=[read('scene_living'),read('scene_adventurers'),read('scene_traveler_encounters'),read('scene_town_watch'),
  combat.slice(combat.indexOf('function combatMove('),combat.indexOf('function offerEvasiveOpening(')),
  combat.slice(combat.indexOf('function stepWatchCombat('),combat.indexOf('function combatStep(dt)')),
  'function streetTick(dt){stepStreetHours(dt);'+field.slice(streetStart,streetEnd)+'}',
  '({streetResident,streetShift,stepStreetHours,streetTick,livingNpcStep,fitStreetHomes,livingStreetPlan,civilianAlarm,travelerFloor,travelerHomePoint,restAfterTimeSkip,travelerOut,travelerArrival,travelerWalk,stepTraveler,placeTownWatch,watchPatrolTurn,stepTownWatch,stepWatchCombat,combatMove})'].join('\n');

function time(day,minuteOfDay){
  const minutes=phase=>Math.round((Clock.phaseStart(day,phase)/Clock.DAY-day)*1440);
  return {absoluteDay:day,minuteOfDay,sunrise:minutes('day'),sunset:minutes('dusk')};
}
function fixture(){
  const world={w:80,h:80,ents:[],solid:new Uint8Array(6400),occ:new Map()};
  const P={x:2,y:2,fx:2,fy:2};
  const host={townTime:()=>time(0,720),combatEnabled:()=>true,combatRunning:()=>true};
  const context={world,map:world,P,host,Adventurers,ActorRig,selectedNpc:null,advanceGait:ActorRig.advance,
    heroOverlaps:(x,y)=>x===P.x&&y===P.y,tallyView:null,T:16,vw:390,vh:720,cam:{x:0,y:0},
    chartRouteOpen:(m,x,y)=>!m.solid[y*m.w+x],landmarkStepClear:()=>true,TownWatch,townArrival:r=>[r*8,30],
    addEnt(m,e){m.ents.push(e);return e;},
    clearSight:(x,y)=>y!==12,faceActor(){},npcStepClear:()=>true,D4:[[1,0],[0,1],[-1,0],[0,-1]],
    sit(m,e,x,y){m.occ.delete(e.y*m.w+e.x);e.x=x;e.y=y;m.occ.set(y*m.w+x,e);}};
  return {world,P,host,context,functions:runInNewContext(scene,context)};
}

test('first street bearings follow the counter or a clear lane and preserve active poses',()=>{
  const {world,context,functions}=fixture();
  world.cartography={named:new Map([['town1',{at:[25,20]}]])};
  world.townPublic=new Uint8Array(6400).fill(1);
  const staff={kind:'specialist',tradeCustomer:[19,20],x:20,y:20,r:1,dir:'f',npcLook:{}};
  const watch={kind:'townwatch',watchId:'post',x:23,y:20,r:1,dir:'f',npcLook:{}};
  const busy={...staff,busy:true},seat={...staff,venueSeated:true},lesson={...staff,lessonRole:'reid'};
  world.ents.push(staff,watch,busy,seat,lesson);
  context.faceActor=(e,x,y)=>{e.look=[x,y];};
  functions.stepStreetHours(1);
  assert.deepEqual(staff.look,[-1,0]);
  assert.deepEqual(watch.look,[1,0]);
  for(const e of [busy,seat,lesson])assert.equal(e.look,undefined);
  delete staff.look;functions.stepStreetHours(2);assert.equal(staff.look,undefined);
});
test('street shifts are staggered around noon across every season and spare service and lesson contacts',()=>{
  const {functions:{streetShift,streetResident}}=fixture();
  const citizen={kind:'folk',sub:'Townsfolk',r:1,wander:2};
  for(const extra of [{lessonRole:'tamsin'},{i:0},{kind:'banker'},{kind:'townwatch'},{quest:1},{fieldId:'reid'},{sub:'On the road'}])
    assert.equal(streetResident({...citizen,...extra}),false);
  for(let day=0;day<40;day++){
    const noon=time(day,720);
    for(let r=1;r<=8;r++){
      const count=minute=>Array.from({length:8},(_,i)=>streetShift({...citizen,r},i,{...noon,minuteOfDay:minute})).filter(Boolean).length;
      assert.equal(count(720),8);
      assert.equal(count(0),1);
      assert.ok(count(noon.sunrise+60)>count(0)&&count(noon.sunrise+60)<count(720));
      assert.ok(count(noon.sunset)<count(720));
    }
    const early={...noon,minuteOfDay:noon.sunrise-45};
    assert.equal(streetShift({...citizen,sub:'Harbour crew'},0,early),true);
    assert.equal(streetShift(citizen,2,early),false);
  }
});

test('a rival pauses at a town post but stays clear of approaches and active combat',()=>{
  const {world,context,functions:{streetTick}}=fixture();
  world.doorApproaches=new Set([10*world.w+12]);
  const rivals=[8,12,16].map(x=>({kind:'rival',wander:1,x,y:10,fx:x,fy:10,home:[x,10],range:5,t:0}));
  rivals[2].engaged=true;
  world.ents.push(...rivals);
  Object.assign(context,{locked:false,hostile:()=>false,ACTOR_STEPS:[[1,0]],npcStepClear:()=>false});
  streetTick(.25);
  assert.ok(rivals[0].t>=15&&rivals[0].t<=45);
  assert.ok(rivals.slice(1).every(e=>e.t>=1.2&&e.t<=4.7));
});

function streetWalkers(){
  const f=fixture(),{context,world,P}=f;
  const faceActor=runInNewContext(field.slice(field.indexOf('  const FACING_D8 ='),field.indexOf(';',field.indexOf('  const FACING_D8 ='))+1)+
    field.slice(field.indexOf('  function faceActor('),field.indexOf('  function towardsSteps('))+';faceActor',{LiveCombat});
  const taken=(x,y)=>!!world.solid[y*world.w+x]||world.occ.has(y*world.w+x);
  const free=(e,dx,dy)=>Math.abs(dx)+Math.abs(dy)===1&&!taken(e.x+dx,e.y+dy)&&!context.heroOverlaps(e.x+dx,e.y+dy);
  world.blds=[];world.t=new Uint8Array(6400).fill(2);
  Object.assign(context,{Companion,LiveCombat,Geography:{inTown:()=>true},Movement:{radius:.16},
    blocked:taken,landmarkStepClear:()=>true,creatureEdgeClear:()=>true,buildingFloorHit:()=>false,
    combatStepClear:free,npcStepClear:free,locked:false,hostile:()=>false,WALK_SCALE:1,faceActor});
  const e={x:20,y:20,fx:20,fy:20,t:0,kind:'folk',sub:'Townsfolk',r:1,wander:2,name:'Lou',npcLook:{},solid:1};
  world.ents.push(e);world.occ.set(20*world.w+20,e);
  return {...f,e};
}

test('furnished streets give residents real stops and leave a road walker off solid ground',()=>{
  const {world,context,e,functions:{fitStreetHomes,livingStreetPlan}}=streetWalkers();
  const regional=read('scene_regional_forms');
  context.regionalMoveOccupant=runInNewContext(regional.slice(regional.indexOf('function regionalMoveOccupant('),
    regional.indexOf('function applyRegionalForms('))+';regionalMoveOccupant',context);
  const cell=(x,y)=>y*world.w+x;
  const reach=new Uint8Array(6400).fill(1);
  world.reg=new Uint8Array(6400).fill(1);
  world.t.fill(0);
  for(let x=12;x<=33;x++)world.t[cell(x,23)]=2;
  world.t[cell(20,20)]=2;
  world.shopCustomers=new Set([cell(20,23)]);
  world.stairApproaches=new Set([cell(19,23)]);
  world.doorApproaches=new Set([cell(21,23)]);
  const road={...e,wander:3,name:'Drover',sub:'On the road',x:28,fx:28};
  const quest={...e,i:2,x:15,fx:15};
  world.ents.push(road,quest);
  world.solid[cell(28,20)]=1;
  world.occ.set(cell(28,20),road);
  e.home=[20,20];
  assert.equal(livingStreetPlan(world,e),null);
  fitStreetHomes(world,reach);
  assert.ok(livingStreetPlan(world,e).stops.length>=2);
  assert.deepEqual(Array.from(e.home),[e.x,e.y]);
  assert.ok(Math.abs(e.x-20)>=2);
  for(const actor of [e,road]){
    assert.equal(actor.y,23);
    assert.equal(world.occ.get(cell(actor.x,actor.y)),actor);
    assert.deepEqual([actor.fx,actor.fy],[actor.x,actor.y]);
  }
  assert.ok(!world.occ.has(cell(28,20))&&!world.occ.has(cell(20,20)));
  assert.deepEqual([quest.x,quest.y],[15,20]);
});

test('a capped cross-country trip walks survey points without advancing the job or skipping the ferry',()=>{
  const {world,context,functions:{travelerWalk}}=fixture();
  const from=[10,10],to=[660,10],west=[310,10],east=[360,10];
  const track=(start,end)=>({path:Array.from({length:end[0]-start[0]+1},(_,i)=>[start[0]+i,10]),distance:end[0]-start[0]});
  const link={id:'crossing',from:west,to:east};
  world.w=700;world.h=20;world.reg=new Uint8Array(14000).fill(1);
  world.reg[to[1]*world.w+to[0]]=2;
  world.ferries=[{id:link.id,from:{r:1},to:{r:2}}];
  world.worldRouteLedger=new Map([[1,track(from,west)],[2,track(east,to)]]);
  world.worldRouteLedger.get(2).path.reverse();
  context.WorldRouteAtlas={routes:[[1,null,['ferry',link.id,'from']],[2,null,['ferry',link.id,'to']]]};
  world.cartography={ferryLinks:[link],navigator:require('../../src/world/navigation').create(700,20,
    (x,y)=>y===10&&(x<=310||x>=360))};
  const a={id:1,life:0,seed:7,trip:0,leg:0,at:from,wait:0,scene:0};
  const stop={scene:0,at:to,action:'look'};
  const rt={look:{role:'thief'},route:[stop]};
  const view={roster:{clock:0},routeStats:{searches:0,peakPages:0,expansions:0,checked:0}};
  travelerWalk(view,a,rt,stop,null,.1,{job:{reason:'cap',result:null}});
  assert.ok(stop.via?.length>2);
  assert.equal(a.leg,0);
  assert.equal(stop.at,to);
  let crossed=false;
  for(let tick=0;tick<300&&!a.leg;tick++){
    const before=a.at,credit=rt.credit||0;
    if(a.rb){assert.deepEqual([...a.at],west);assert.deepEqual(a.landing,east);}
    a.wait=0;
    travelerWalk(view,a,rt,stop,null,1);
    if(a.at[0]-before[0]>Math.floor(credit+3.25)){
      assert.deepEqual([...before],west);
      assert.deepEqual([...a.at],east);
      crossed=true;
    }
    if(a.leg)assert.deepEqual([...a.at],to);
  }
  assert.ok(crossed);
  assert.equal(a.leg,1);
  assert.ok(!JSON.stringify(a).includes('via'));
});

test('a blocked traveler keeps the bypass through the rejoin without stepping onto the hero or losing a ferry',()=>{
  const {e,P,context,functions:{travelerWalk,combatMove}}=streetWalkers();
  P.x=P.fx=21;P.y=P.fy=20;
  const path=Array.from({length:4},(_,i)=>[i+21,20]);
  const rt={look:{},path:path.slice(),landing:[70,60],sailingTime:5},a={at:[20,20],scene:0};
  const stop={at:[70,64],action:'sell'},visited=new Set(['20,20']);
  context.chartRouteOpen=(_,x,y)=>x!==20||y!==19;
  travelerWalk({},a,rt,stop,e,.5);
  assert.equal(e.tx,undefined);
  for(let step=0;step<10&&rt.path.length;step++){
    travelerWalk({},a,rt,stop,e,.1);
    assert.ok(e.tx!=null,'a free bypass must lead back to the planned walk');
    const key=[e.x,e.y].join(',');
    assert.notEqual(key,'21,20');
    assert.notEqual(key,'20,19','the bypass stays on legal chart cells');
    assert.ok(!visited.has(key),'must not reverse to the same blocked approach');
    visited.add(key);
    combatMove(e,null,1,ActorRig.speed(false),false);
    a.at=[e.x,e.y];
    assert.ok(rt.path,'keep the unwalked steps instead of immediately replanning');
  }
  assert.deepEqual(a.at,[24,20]);
  assert.deepEqual(rt.landing,[70,60]);
  assert.equal(rt.path.length,0);
});

test('a slowly drawn bypass retains its route and a newly obstructed optional visit eventually yields',()=>{
  const {e,P,world,functions:{travelerWalk}}=streetWalkers();
  const a={at:[20,20],scene:0,leg:3},rt={look:{},path:[[21,20],[22,20],[23,20]]};
  const stop={visit:'browse',host:{},action:'sell',originalAt:[25,20],at:[23,20]};
  P.x=P.fx=21;P.y=P.fy=20;
  travelerWalk({},a,rt,stop,e,1);
  assert.equal(e.tx,null);
  assert.deepEqual(Array.from(a.at),[e.x,e.y]);
  const next=rt.path[0];
  world.solid[next[1]*world.w+next[0]]=1;
  const here=[e.x,e.y];
  travelerWalk({},a,rt,stop,e,.5);
  assert.deepEqual([e.x,e.y],here,'recheck every queued bypass step');
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])world.solid[(e.y+dy)*world.w+e.x+dx]=1;
  for(let i=0;i<31&&rt.path;i++)travelerWalk({},a,rt,stop,e,.1);
  assert.equal(stop.visit,undefined);
  assert.equal(stop.host,undefined);
  assert.equal(stop.at,stop.originalAt);
  assert.equal(a.leg,3);
  assert.equal(a.wait,.75);
  assert.equal(rt.path,null);
});

test('a resident on a doorstep steps clear without stopping on stairs, a customer or the lesson',()=>{
  const {e,world,functions:{livingNpcStep}}=streetWalkers();
  const cell=e.y*world.w+e.x;
  world.doorApproaches=new Set([cell]);world.stairApproaches=new Set([cell+1]);
  world.shopCustomers=new Set([cell-1]);world.teachingNursery={x:e.x,y:e.y+1};
  world.venueGroundLandings=new Set([cell-world.w]);
  livingNpcStep(e,.1);
  assert.ok(e.t>0&&e.t<2,'recheck a completely obstructed approach promptly');
  assert.equal(e.tx,undefined);
  e.t=0;world.venueGroundLandings.clear();
  livingNpcStep(e,.1);
  assert.deepEqual([e.tx,e.ty],[20,19]);
  assert.equal(world.occ.has(cell),false);
});

test('field residents start clear and cannot walk back onto a stair turn after loading',()=>{
  for(const blocked of ['venueGroundLandings','venueStairs','stairApproaches','shopCustomers','venueRoofs']){
    const {context,world,functions:{streetTick}}=fixture();
    const at=20*world.w+20;
    Object.assign(world,{reg:new Uint8Array(6400).fill(8),forageReach:new Uint8Array(6400).fill(1),
      t:new Uint8Array(6400).fill(3),doorApproaches:new Set(),[blocked]:new Set([at])});
    context.host.fieldTravel=()=>({key:'today',departed:false});
    Object.assign(context,{TOWN:Array.from({length:9},()=>[20,20]),D4:[[1,0]],hostile:()=>false,
      locked:false,dirOf:()=>'r',
      FieldTravelers:{residents:r=>r===8?[{fieldId:'wanderer:8:plants',r}]:[]},
      forageSearch:(_,radius,free)=>[[20,20],[19,20]].find(([x,y])=>free(x,y))});
    const sync=runInNewContext(field.slice(field.indexOf('function syncFieldTravelers('),field.indexOf('function fieldRange('))+'\nsyncFieldTravelers',context);
    sync();sync();
    assert.equal(world.fieldResidents.length,1);
    const visitor=world.fieldResidents[0];
    assert.deepEqual([visitor.x,visitor.y],[19,20],blocked+' at spawn');
    Object.assign(visitor,{fx:19,fy:20,t:0,mv:[1,0]});
    streetTick(.1);
    assert.deepEqual([visitor.x,visitor.y],[19,20],blocked+' during the walk');
    world[blocked].clear();
    visitor.t=0;
    streetTick(.1);
    assert.deepEqual([visitor.x,visitor.y],[20,20],blocked+' after clearance');
  }
});

function browsingResident(slot='market'){
  const f=streetWalkers(),{world,e,P,context,functions:{streetTick,stepStreetHours}}=f;
  P.x=P.fx=11;P.y=P.fy=17;context.cam={x:120,y:140};
  world.blds=[{r:1,x:17,y:14,w:8,h:3,slot,modular:true,plan:{
    doors:[{x:3,y:2,facing:{x:0,y:1},outside:{x:3,y:3}}]}}];
  world.doorApproaches=new Set([17*world.w+20]);
  world.stairApproaches=new Set([20*world.w+19,20*world.w+21]);
  stepStreetHours(1);
  e.t=0;
  function arrive(){
    for(let n=0;n<80;n++){
      streetTick(.25);
      const tile=e.y*world.w+e.x;
      assert.ok(!world.doorApproaches.has(tile)&&!world.stairApproaches.has(tile));
      if(e.tx==null&&e.streetDoor&&e.t>0)return;
    }
    assert.fail('resident never reached an open frontage');
  }
  arrive();
  return {...f,arrive};
}

test('a frontage pause faces its work, glances briefly and keeps varied walks and holds',()=>{
  const {e,arrive,functions:{streetTick}}=browsingResident();
  const stops=[],holds=[];
  for(let trip=0;trip<3;trip++){
    if(trip)arrive();
    assert.equal(e.livingActivity,'browse');
    assert.equal(e.dir,LiveCombat.heading(20-e.x,16-e.y));
    const base=e.npcFacing,x=e.x,y=e.y,t=e.t;
    stops.push(x);holds.push(t);
    assert.ok(t>=30&&t<=90);
    let looking=0;
    for(let n=0;n<100;n++){
      streetTick(.25);
      assert.deepEqual([e.x,e.y,e.t],[x,y,t-(n+1)*.25]);
      const delta=(e.npcFacing-base+8)%8;
      assert.ok([0,1,7].includes(delta));
      if(delta)looking++;
    }
    assert.equal(looking,8,'a single two-second glance');
    assert.equal(e.npcFacing,base);
    e.t=0;
  }
  assert.ok(Math.abs(stops[0]-stops[1])>=3);
  assert.equal(stops[0],stops[2]);
  assert.equal(new Set(holds).size,holds.length);
  assert.equal(browsingResident('warehouse').e.livingActivity,'unload');
  assert.equal(browsingResident('tavern').e.livingActivity,'rest');
});

test('a passive glance never takes control of an active or observed facing',()=>{
  for(const cause of ['selected','chase','combat','busy','near','alarm','talk','moving']){
    const {e,context,P,functions:{stepStreetHours}}=browsingResident();
    if(cause==='selected')context.selectedNpc=e;
    else if(cause==='near'){P.fx=e.x-1;P.fy=e.y;}
    else if(cause==='alarm')e.livingActivity='stand aside';
    else if(cause==='talk')e.npcFacing=(e.npcFacing+4)%8;
    else if(cause==='moving')e.tx=e.x+1;
    else e[cause]=1;
    const before=[e.dir,e.npcFacing];
    for(let n=0;n<25;n++){
      e.t--;stepStreetHours(1);
      assert.deepEqual([e.dir,e.npcFacing],before,cause);
    }
  }
});

test('first street departures use the field timer once and preserve frontage, service and activity rules',()=>{
  const {world,context,functions:{streetTick,stepStreetHours}}=fixture();
  const person=(x,extra={})=>({x,y:8,fx:x,fy:8,kind:'folk',sub:'Townsfolk',r:1,wander:2,t:.2,...extra});
  const people=Array.from({length:8},(_,i)=>person(10+i,{t:i/3}));
  world.ents.push(...people);
  world.blds=[];world.t=new Uint8Array(6400).fill(2);
  Object.assign(context,{locked:false,hostile:()=>false,landmarkStepClear:()=>true,WALK_SCALE:1});
  streetTick(.25);
  const start=people.map(e=>e.t+.25);
  assert.equal(new Set(start).size,8);
  assert.ok(start.every(seconds=>seconds>=10&&seconds<=90));
  const first=people[start.indexOf(Math.min(...start))];
  streetTick(Math.min(...start)-.5);
  assert.ok(people.every(e=>e.tx==null));
  streetTick(.25);
  assert.equal(first.livingActivity,'walking');
  assert.equal(people.filter(e=>e.tx!=null).length,1);
  for(let n=0;n<100&&first.livingActivity==='walking';n++)streetTick(.25);
  assert.equal(first.livingActivity,'rest');
  assert.ok(first.t>=30&&first.t<=90);
  const hold=first.t;
  stepStreetHours(60);
  assert.equal(first.t,hold);

  const other=fixture(),m=other.world;
  const unchanged=[{busy:true},{tx:16},{livingActivity:'browse'},{i:0},{kind:'banker'},{venueId:'shop'},
    {lessonRole:'reid'},{t:110},{},{},{}].map((extra,i)=>person(i+10,extra));
  m.ents.push(...unchanged);
  m.doorApproaches=new Set([8*m.w+18]);m.stairApproaches=new Set([8*m.w+19]);
  m.teachingNursery={x:20,y:8};
  const before=unchanged.map(e=>e.t);
  other.functions.stepStreetHours(1);
  assert.deepEqual(unchanged.map(e=>e.t),before);
});

test('the large Aldermoot crowd and the harbour keep distinct, reproducible departure times after waking',()=>{
  function start(){
    const {world,host,functions:{stepStreetHours}}=fixture();
    for(const [sub,count] of [['Townsfolk',8],['Aldermoot',36],['Harbour crew',2]]){
      for(let i=0;i<count;i++){
        const x=10+world.ents.length;
        world.ents.push({x,y:10,fx:x,fy:10,t:0,kind:'folk',r:8,sub,wander:2});
      }
    }
    stepStreetHours(1);
    const times=world.ents.map(e=>e.t);
    assert.equal(new Set(times).size,world.ents.length);
    host.townTime=()=>time(1,0);stepStreetHours(1);
    const sleeping=world.ents.filter(e=>e.hidden);
    assert.ok(sleeping.length>30);
    for(const e of sleeping)e.t=0;
    host.townTime=()=>time(1,720);stepStreetHours(1);
    assert.ok(sleeping.every(e=>!e.hidden&&e.t>=10&&e.t<=90));
    assert.equal(new Set(sleeping.map(e=>e.t)).size,sleeping.length);
    return world.ents.map(e=>e.t);
  }
  assert.deepEqual(start(),start());
});

test('off-duty residents release occupancy and cannot wake on a player or another occupant',()=>{
  const {world,host,P,functions:{stepStreetHours}}=fixture();
  for(let i=0;i<8;i++){
    const e={kind:'folk',name:'Test '+i,sub:'Townsfolk',r:1,solid:1,wander:2,x:15+i,y:12,fx:15+i,fy:12};
    world.ents.push(e);
    world.occ.set(e.y*world.w+e.x,e);
  }
  const e=world.ents[1],key=e.y*world.w+e.x;
  stepStreetHours(1);
  assert.equal(world.occ.size,8);
  host.townTime=()=>time(1,0);
  stepStreetHours(1);
  assert.equal(world.occ.size,1);
  assert.equal(e.hidden,true);
  assert.equal(world.occ.has(key),false);
  world.occ.set(key,{kind:'stock'});
  host.townTime=()=>time(1,720);
  stepStreetHours(1);
  assert.equal(world.occ.get(key).kind,'stock');
  world.occ.delete(key);
  P.x=e.x;P.y=e.y;
  host.townTime=()=>time(2,720);
  stepStreetHours(1);
  assert.equal(e.hidden,true);
  P.x=P.y=65;
  stepStreetHours(1);
  assert.equal(e.hidden,false);
  assert.equal(world.occ.get(key),e);
});

test('rest follows local hours, survives reload and never turns a calendar jump into a free trip',()=>{
  const {functions:{travelerOut,travelerArrival,stepTraveler}}=fixture();
  const roster=Adventurers.normalize(null,1);
  const a=roster.people[1], look=Adventurers.describe(a);
  a.at=[20,20];
  const view={roster,runtime:new Map(),time:time(1,0)};
  const active=()=>roster.people.filter(a=>travelerOut(view,a,Adventurers.describe(a)));
  const late=active();
  travelerArrival(view,a,{look},{action:'rest'},null);
  assert.equal(a.lodged,true);
  const restored=Adventurers.normalize(roster,1).people[1];
  assert.equal(restored.lodged,true);
  const {trip,purse,wait}=restored;
  stepTraveler(view,restored,2,null);
  assert.equal(restored.wait,wait-2);
  assert.equal(view.runtime.size,0);
  view.time=time(1,720);
  const noon=active();
  const compare=(list,role)=>list.filter(a=>Adventurers.describe(a).role===role).length;
  assert.ok(compare(late,'murderer')>compare(noon,'murderer'));
  assert.ok(compare(noon,'adventurer')>compare(late,'adventurer'));
  view.runtime.set(1,{look,life:a.life,trip,route:[{action:'pass',scene:0}]});
  stepTraveler(view,restored,2,null);
  assert.equal(restored.lodged,undefined);
  assert.deepEqual([restored.trip,restored.purse,restored.wait],[trip,purse,wait-4]);
  const thief=roster.people[128];
  thief.layLow=roster.clock+20;
  assert.equal(travelerOut(view,thief,Adventurers.describe(thief)),false);
  for(const invalid of [{scene:1},{leg:1},{hunt:30},{pursuit:{uid:'x',until:4}},{hp:0}]){
    const bad=structuredClone(roster);
    Object.assign(bad.people[1],invalid);
    assert.equal(Adventurers.normalize(bad,1).people[1].lodged,undefined);
  }
});

test('a visible pedestrian finishes walking before leaving and a watched traveler lingers',()=>{
  const {world,host,functions:{stepStreetHours,streetShift,travelerArrival}}=fixture();
  const e={kind:'folk',sub:'Townsfolk',r:1,x:10,y:8,fx:9.5,fy:8,tx:10,ty:8,wander:2,solid:1};
  world.ents.push({...e,x:14},e);
  const key=e.y*world.w+e.x;
  world.occ.set(key,e);
  let minute=720;
  while(minute<1440&&streetShift(e,1,time(1,minute)))minute++;
  assert.ok(minute<1440);
  host.townTime=()=>time(1,minute-1);
  stepStreetHours(1);
  host.townTime=()=>time(1,minute);
  stepStreetHours(1);
  assert.equal(world.occ.get(key),e);
  assert.equal(e.tx,10);
  Object.assign(e,{tx:null,ty:null,fx:10,streetDoor:true});
  stepStreetHours(1);
  assert.equal(e.hidden,true);
  assert.equal(world.occ.has(key),false);
  const a=Adventurers.fresh(1,1);
  a.at=[10,8];
  const view={time:time(1,0),roster:{clock:100}};
  const traveler={x:10,y:8,fx:10,fy:8};
  travelerArrival(view,a,{look:Adventurers.describe(a)},{action:'rest'},traveler);
  assert.equal(traveler.rest,2);
  assert.equal(a.trip,0);
  assert.equal(a.lodged,undefined);
});

test('home sites keep travelers clear of the watch and of each other in a new town',()=>{
  const {world,functions:{travelerHomePoint}}=fixture();
  world.townPublic=new Uint8Array(world.w*world.h).fill(1);
  const guard=[47,40];
  world.ents.push({npcLook:{},watchPost:guard,r:1});
  const places=[guard];
  for(const id of [...Array(16).keys(),128,136,144,152,208]){
    const a=Adventurers.fresh(id,1),look=Adventurers.describe(a);
    const home=travelerHomePoint(a,look,[40,40]);
    assert.ok(places.every(p=>Math.abs(p[0]-home[0])+Math.abs(p[1]-home[1])>=4));
    assert.deepEqual(home,travelerHomePoint(a,look,[40,40]));
    places.push(home);
  }
});

test('the night crowd has a separate open place for every Blackwake return',()=>{
  const {world,functions:{travelerHomePoint}}=fixture();
  const square=[40,40],cell=(x,y)=>y*world.w+x;
  const cove=world.blackwake={townCells:new Set(),landingCells:new Set()};
  for(let y=20;y<=60;y++)for(let x=20;x<=60;x++)cove.townCells.add(cell(x,y));
  for(let x=20;x<=60;x++)cove.landingCells.add(cell(x,55));
  world.venueRoofs=new Map();
  for(let x=35;x<=44;x++)for(let y=26;y<=34;y++)world.venueRoofs.set(cell(x,y),{});
  const people=Adventurers.normalize(null,1).people.filter(a=>Adventurers.describe(a).homeSite==='blackwake');
  const used=new Set([cell(...square),cell(48,40)]);
  world.ents.push({npcLook:{},r:7,x:48,y:40,blackwakeResident:true});
  for(const person of people){
    const end=travelerHomePoint(person,Adventurers.describe(person),square);
    const i=cell(...end);
    assert.ok(cove.townCells.has(i)&&!used.has(i)&&!world.venueRoofs.has(i)&&!cove.landingCells.has(i));
    used.add(i);
  }
  assert.equal(people.length,48);
  assert.deepEqual(square,[40,40]);
});

test('a jump to night puts idle travelers indoors without taking away combatants, quarry or expeditions',()=>{
  const {world,host,functions:{restAfterTimeSkip}}=fixture();
  const roster=Adventurers.normalize(null,1);
  const view={roster,map:world,runtime:new Map(),actors:new Map(),time:time(4,0)};
  host.humanContract=()=>({target:{id:'n:9'}});
  host.humanLaw=()=>({clock:5,incidents:[{attacker:{id:'n:6'},victim:{id:'n:8'},until:30}]});
  for(let id=0;id<10;id++){
    const a=roster.people[id];
    a.at=[20,20];
    view.runtime.set(id,{look:Adventurers.describe(a),homeAt:a.at.slice()});
    const e={adventurer:a,x:20,y:20};
    view.actors.set(id,e);
    world.ents.push(e);
  }
  roster.people[1].scene=1;
  roster.people[2].hunt=100;
  roster.people[3].leg=1;
  view.runtime.get(4).engagement={target:null};
  roster.people[5].at=[20,50];
  restAfterTimeSkip(view);
  assert.equal(roster.people[0].lodged,true);
  assert.equal(view.actors.has(0),false);
  assert.equal(world.ents.length,9);
  for(let id=1;id<10;id++){
    assert.equal(roster.people[id].lodged,undefined);
    assert.ok(view.actors.has(id));
  }
});

test('a free cell behind the counter is not a traveler stop, nor is an exit-only alcove',()=>{
  const {world,functions:{travelerFloor}}=fixture();
  const room={x:6,y:6,plan:{doors:[{outside:{x:1,y:3}}]}};
  const cell=(x,y)=>y*world.w+x;
  world.venueRoofs=new Map([[7,8],[7,7],[7,6],[8,7]].map(p=>[cell(...p),room]));
  world.cartography={navigator:{walkable:()=>true,canStep:(x,y,u,v)=>x!==8&&!(u===7&&v===6)}};
  const reachable=travelerFloor(room);
  assert.equal(reachable,travelerFloor(room));
  assert.ok(reachable.has(cell(7,8))&&reachable.has(cell(7,7)));
  assert.ok(!reachable.has(cell(7,6))&&!reachable.has(cell(8,7)));
});

test('a patrol turns on its own side of a wall and finds both legs under the live budget',()=>{
  const {world,context,functions:{watchPatrolTurn}}=fixture();
  world.townPublic=new Uint8Array(world.w*world.h).fill(1);
  const post=[20,20],open=(x,y)=>x!==20||y!==20;
  const edgeClear=(x,y,u,v)=>x<22||u>=22;
  context.landmarkStepClear=(map,...args)=>edgeClear(...args);
  const end=watchPatrolTurn(world,post,open,open);
  assert.ok(end&&end[0]<22);
  for(const [from,to] of [[post,end],[end,post]]){
    const step=LiveCombat.pathStep(from,to,()=>false,{range:.2,maxNodes:150,edgeClear});
    assert.ok(step);
  }
});

test('six fixed watch posts and two staggered patrols wait at each endpoint in every town',()=>{
  const {world,P,functions:{placeTownWatch,stepTownWatch}}=fixture();
  world.ferries=[];world.cartography={named:new Map()};
  world.townPublic=new Uint8Array(world.w*world.h).fill(1);
  placeTownWatch(world);
  const guards=world.townWatch;
  for(let region=1;region<=8;region++){
    const waits=[];
    for(let i=0;i<8;i++){
      const guard=guards.get('watch:'+region+':'+i);
      world.townWatch=new Map([[guard.watchId,guard]]);
      assert.equal(guard.watchBeat.length,i<6?1:2);
      if(i<6){
        guard.fx=P.fx=guard.x;guard.fy=P.fy=guard.y;
        stepTownWatch(360);
        assert.equal(guard.watchPhase,0);
        assert.equal(guard.tx,undefined);
        continue;
      }
      const legs=[];
      for(let leg=0;leg<4;leg++){
        const phase=guard.watchPhase;
        [guard.x,guard.y]=guard.watchBeat[phase];
        guard.fx=P.fx=guard.x;guard.fy=P.fy=guard.y;
        let elapsed=0;
        while(guard.watchPhase===phase&&elapsed<301){stepTownWatch(1);elapsed++;}
        assert.ok(elapsed>=120&&elapsed<=300);
        assert.equal(guard.watchPhase,1-phase);
        legs.push(elapsed);
      }
      assert.equal(new Set(legs).size,4);
      waits.push(legs);
    }
    for(let i=0;i<4;i++)assert.ok(Math.abs(waits[0][i]-waits[1][i])>=90);
  }
});

test('an idle patrol responds to a wanted player immediately and resumes after pause, pursuit and a blocked leg',()=>{
  const {world,P,host,context,functions:{stepWatchCombat,stepTownWatch}}=fixture();
  const guard={x:3,y:2,fx:3,fy:2,npcLook:{},watchKit:{weapon:{stats:{dmg:100}}},
    watchRegion:1,watchDuty:'patrol',watchPost:[3,2],watchBeat:[[3,2],[4,2]],watchPhase:0};
  world.townWatch=new Map([['guard',guard]]);
  const player={id:'player',standing:'wanted'},watch={id:'guard'},law={clock:1};
  let attacks=0,open=false,paths=0;
  Object.assign(host,{humanLaw:()=>law,humanFacts:()=>({watch:true}),humanRef:e=>e?watch:player,
    humanIntent(source,target,action){
      assert.equal(source,guard);assert.equal(target,null);assert.equal(action,'attack');attacks++;
    }});
  Object.assign(context,{sight:()=>true,CriminalLaw:{same:(a,b)=>a===b,eligibility:()=>({lawful:true})},
    creatureEdgeClear:()=>true,combatStepClear:()=>true,LiveCombat:{pathStep:()=>{paths++;return open?[4,2]:null;}}});
  stepTownWatch(5);
  assert.equal(guard.watchWait,5);
  host.combatRunning=()=>false;stepTownWatch(300);host.combatRunning=()=>true;
  P.venueFloor={};stepTownWatch(300);P.venueFloor=null;
  P.fx=38;stepTownWatch(300);P.fx=2;
  assert.equal(guard.watchWait,5);
  stepWatchCombat(.02);
  assert.equal(attacks,1);
  assert.equal(guard.watchEngaged.victim,player);
  stepTownWatch(300);
  assert.equal(guard.watchWait,5);
  law.clock+=36;stepWatchCombat(.02);
  assert.equal(guard.watchEngaged,null);
  stepTownWatch(300);
  assert.equal(guard.watchPhase,1);
  stepTownWatch(.05);
  assert.equal(paths,1);assert.equal(guard.x,3);
  open=true;stepTownWatch(.35);
  assert.equal(paths,2);assert.equal(guard.x,4);assert.equal(guard.npcRun,false);
  stepTownWatch(1);
  assert.equal(guard.fx,4);assert.equal(guard.tx,null);
});

test('ending a player-initiated guard chase releases pursuit without healing or resetting the next strike',()=>{
  for(const reason of ['expired','outside','floor','protected','replaced','revived']){
    const {world,P,host,context,functions:{stepWatchCombat}}=fixture();
    const player={id:'p:test'},law={clock:40},watch={id:'guard'};
    const guard={watchId:1,watchPost:[3,2],x:3,y:2,fx:3,fy:2,engaged:true,chase:2,scanAt:90,
      combat:{hp:17,max:455,phase:'chase',bleed:4,awareness:100,lost:.2},nextWatchStrike:45,
      watchEngaged:{victim:player,until:reason==='expired'?39:60}};
    const wounds=guard.combat;
    world.townWatch=new Map([[1,guard]]);
    if(reason==='outside'){P.fx=38;guard.watchEngaged=null;}
    if(reason==='floor')P.venueFloor={};
    if(reason==='replaced')guard.watchEngaged.victim={id:'n:12'};
    if(reason==='revived'){guard.dead=true;guard.watchEngaged=null;}
    Object.assign(host,{humanLaw:()=>law,humanRef:e=>e?watch:player,
      humanFacts:()=>({watch:true,protected:reason==='protected'})});
    Object.assign(context,{CriminalLaw:{same:(a,b)=>a===b,eligibility:()=>({lawful:true})}});
    stepWatchCombat(.02);
    assert(!guard.watchEngaged&&!guard.chase&&!guard.engaged&&guard.combat?.phase!=='chase',reason);
    assert.equal(guard.nextWatchStrike,45);
    if(reason==='revived')assert.equal(guard.combat,null);
    else{
      assert.equal(guard.combat,wounds);
      assert.deepEqual([wounds.hp,wounds.bleed,wounds.awareness,wounds.lost],[17,4,0,0]);
    }
  }
});

test('a struck guard without a watch assignment can resume patrol after an incoming spell',()=>{
  const {world,host,functions:{stepWatchCombat,stepTownWatch}}=fixture();
  const player={id:'p:test',standing:'criminal'},law={clock:40},watch={id:'guard'};
  const wounds={hp:17,max:455,phase:'chase',bleed:4,awareness:100,lost:.2};
  const guard={watchId:1,watchPost:[3,2],x:3,y:2,fx:3,fy:2,engaged:true,chase:2,
    watchRegion:1,watchDuty:'patrol',watchBeat:[[3,2],[4,2]],watchPhase:0,
    combat:wounds,nextWatchStrike:45,npcLook:{},watchEngaged:null};
  world.townWatch=new Map([[1,guard]]);
  let pending=true;
  Object.assign(host,{humanLaw:()=>law,humanRef:e=>e?watch:player,humanFacts:()=>({watch:true}),
    combatSelected:e=>e===guard,combatInFlight:e=>pending&&e===guard});
  stepWatchCombat(.02);
  assert.equal(wounds.phase,'chase');
  pending=false;
  stepWatchCombat(.02);
  assert.equal(wounds.phase,'idle');
  assert(!guard.engaged&&!guard.chase&&!guard.watchEngaged);
  assert.equal(guard.combat,wounds);
  assert.deepEqual([wounds.hp,wounds.bleed,guard.nextWatchStrike],[17,4,45]);
  stepTownWatch(1);
  assert.equal(guard.watchWait,1);
});

test('the same watch actor walks a patrol step and runs on pursuit',()=>{
  const {world,functions:{stepTownWatch,combatMove}}=fixture();
  const guard={x:3,y:2,fx:2,fy:2,tx:3,ty:2,npcLook:{},walk:0};
  world.townWatch=new Map([['guard',guard]]);
  stepTownWatch(.02);
  assert.ok(guard.fx>2);
  assert.equal(guard.npcRun,false);
  guard.watchEngaged={};
  const last=guard.fx;
  stepTownWatch(.02);
  assert.equal(guard.fx,last);
  combatMove(guard,null,.02,ActorRig.speed(true));
  assert.equal(guard.npcRun,true);
  assert.ok(guard.fx-last>last-2);
});

test('watch posts and patrol stops leave the spawn and named square clear',()=>{
  const {world,functions:{placeTownWatch}}=fixture();
  world.ferries=[];world.cartography={named:new Map([['town1',{at:[11,19]}]])};
  world.townPublic=new Uint8Array(world.w*world.h).fill(1);
  placeTownWatch(world);
  assert.equal(world.townWatch.size,64);
  for(const e of world.townWatch.values())for(const [x,y] of e.watchBeat){
    assert.ok(Math.abs(x-e.r*8)+Math.abs(y-30)>1);
    if(e.r===1)assert.ok(Math.abs(x-11)+Math.abs(y-19)>1);
  }
});
test('a watch post leaves room for a seller while covering the market',()=>{
  const {world,functions:{placeTownWatch}}=fixture();
  world.ferries=[];
  world.cartography={named:new Map()};
  world.townPublic=new Uint8Array(world.w*world.h).fill(1);
  world.ents.push({kind:'stallkeep',npcLook:{},r:1,x:12,y:14});
  placeTownWatch(world);
  const guard=world.townWatch.get('watch:1:4');
  assert.equal(world.townWatch.size,64);
  assert.ok(Math.abs(guard.x-12)+Math.abs(guard.y-14)>=4);
  assert.ok(Math.abs(guard.x-12)+Math.abs(guard.y-14)<=5);
});

test('the shared Guard label preserves individual faces and shows the issued plate and arms in the field',()=>{
  const game=read('game');
  const kit=game.slice(game.indexOf('const SLOTS ='),game.indexOf('function watchProtection('));
  const modules=['artpaintedgear','artreviewedarmory','painted_gear','character_data','character_bank',
    'character_armed','character_identity','npc_appearance'].map(read);
  const {watchKit,NpcAppearance,CharacterIdentity,CharacterArmed,CharacterBank}=runInNewContext(
    [...modules,kit,'({watchKit,NpcAppearance,CharacterIdentity,CharacterArmed,CharacterBank})'].join('\n'),{
      ArtData:{},EquipmentRules:require('../../src/equipment_rules'),
      CharacterProfiles:require('../../src/character_profiles'),CharacterRoster:require('../../src/character_roster'),
      PaintedCharacterView:require('../../src/painted_character_view')
    });
  const {world,host,functions:{placeTownWatch}}=fixture();
  host.watchKit=watchKit;
  world.ferries=[];
  world.cartography={named:new Map()};
  world.townPublic=new Uint8Array(world.w*world.h).fill(1);
  placeTownWatch(world);
  const bodies=new Set();
  for(const guard of world.townWatch.values()){
    const original=TownWatch.record(guard.r,Number(guard.watchId.split(':')[2]));
    const before=NpcAppearance.describe({...guard,watchIdentity:null,name:original.name,watchKit:null});
    const a=NpcAppearance.describe(guard);
    assert.equal(guard.name,'Guard');
    assert.equal(guard.watchIdentity,original.name);
    for(const key of ['skin','hc','hairstyle','build','height'])assert.deepEqual(a[key],before[key]);
    assert.equal(a.combo>5,before.combo>5);
    for(const slot of ['armor','head','hand','foot','weapon','shield'])assert.equal(a[slot+'Material'].id,'starsteel');
    const look=CharacterIdentity.resolve(a,guard);
    bodies.add(look.sex);
    assert.equal(look.hat,'steel');
    assert.equal(look.suit,'knight');
    assert.equal(look.right,'gear/w1');
    assert.equal(look.left,'gear/shield-tower');
    assert.equal(look.gear.hands,'hands-gilded');
    assert.equal(look.gear.feet,'feet-gilded');
    for(const pose of ['hold','walk','run','attack'])assert.ok(CharacterArmed.lookup(look,pose),pose);
  }
  assert.equal(bodies.size,2);
  for(const dir of ['S','SW','W','NW','N','NE','E','SE'])assert.ok(CharacterBank.url('folio/shield29/tower-'+dir+'.webp'));
});

test('at most two street witnesses step away from an alarm while walls, services and doorways are respected',()=>{
  const {world,functions:{civilianAlarm,stepStreetHours}}=fixture();
  world.t=new Uint8Array(6400).fill(2);
  const cell=(x,y)=>y*world.w+x;
  world.doorApproaches=new Set([cell(12,10)]);
  for(const [x,y] of [[11,10],[10,9],[10,12],[13,10],[14,10]]){
    const e={kind:'folk',sub:'Townsfolk',r:1,wander:2,x,y,fx:x,fy:y,solid:1,t:90};
    world.ents.push(e);
    world.occ.set(cell(x,y),e);
  }
  stepStreetHours(1);
  civilianAlarm(10,10);
  const [first,second,behindWall,far]=world.ents;
  assert.equal(world.ents.filter(e=>e.tx!=null).length,2);
  assert.equal(first.t,12);
  assert.equal(world.occ.has(cell(12,10)),false);
  assert.equal(world.occ.has(cell(11,10)),false);
  assert.equal(second.y,8);
  assert.equal(behindWall.t,90);
  civilianAlarm(10,10);
  assert.equal(far.t,90);
  world.wildernessClock=13;
  world.solid.fill(1);
  civilianAlarm(10,10);
  assert.equal(far.t,90);
});
