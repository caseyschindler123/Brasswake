'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{runInNewContext}=require('node:vm');
const Boats=require('../../src/personal_boats'), Cargo=require('../../src/boat_cargo'), Routes=require('../../src/boat_routes');

function basin(){
  const w=36,h=32,size=w*h;
  const m={w,h,t:new Uint8Array(size),b:new Uint8Array(size),solid:new Uint8Array(size),
    waterBed:new Uint8Array(size),boatWater:new Uint8Array(size),bridgeWater:new Map(),riverNavigation:new Map()};
  for(let y=3;y<29;y++)for(let x=6;x<31;x++)m.t[y*w+x]=4,m.boatWater[y*w+x]=1;
  return m;
}
test('sailing receives the arrival cell for each turn without keeping a second path index',()=>{
  const seen=[];
  const route=require('../../src/world/navigation').create(4,3,
    (x,y)=>!y||x===3,(x,y,u,v,prior)=>{seen.push([x,y,prior]);return true;},{withApproach:true});
  assert.deepEqual(route.route([0,0],[3,2]).path,[[0,0],[1,0],[2,0],[3,0],[3,1],[3,2]]);
  assert.deepEqual(seen,[[0,0,-1],[1,0,0],[2,0,1],[3,0,2],[3,1,3]]);
});

test('a narrowing warns before the bow reaches a closed channel and a plotted turn needs room',()=>{
  const m=basin(),boat={hull:'riverboat',x:12,y:16,heading:6,id:1,trip:{}};
  m.freshwater=new Set([16*m.w+17]);
  assert.equal(Routes.narrowing(m,boat,12,16,1,0,6),false);
  m.boatWater[16*m.w+17]=0;
  assert.ok(Routes.narrowing(m,boat,12,16,1,0,6));
  assert.equal(Routes.narrowing(m,boat,12,16,-1,0,2),false);
  const course=Routes.courseCheck(m,boat,[boat],[12,16],[17,16]);
  assert.equal(course(12,16,13,16,6),true);
  assert.equal(course(16,16,17,16,6),false);
});

function fleet(){
  const actor={uid:'fixture',gold:24000,bandages:1000};
  for(const [i,hull] of ['riverboat','canoe'].entries()){
    actor.boats=Boats.purchase(actor,2,Boats.docks[0],[6,8+i*3,5,8+i*3],hull);
    Boats.stow(actor.boats.fleet.at(-1));
  }
  const [a,b]=actor.boats.fleet;
  assert.ok(Boats.embark(a,{x:14,y:16,heading:6,land:[5,16],fallback:[4,16]}));
  a.land=null;actor.boats.active=a.id;
  return {actor,a,b};
}

test('Fleet retains purchase IDs, cargo, unique fish and recovery when changing hull and reloading',()=>{
  const {actor,a,b}=fleet();
  const fish={id:'fish-dock-perch',massMg:900000,catchId:'catch-1',boatId:a.id};
  actor.fishingRecords={v:1,owner:actor.uid,worlds:{2:{stock:{'catch-1':fish}}}};
  for(const boat of [a,b])assert.ok(Cargo.applyTransfer(actor,2,{boatId:boat.id,revision:0,from:'pack',to:'hold',
    selection:{id:'bandages',count:5}}).ok);
  assert.equal(Cargo.switchCargo(actor,2,a,b,0,1),false);
  assert.equal(Cargo.switchCargo(actor,2,a,b,1,1),true);
  a.instability=.25;a.chopTime=1.5;
  assert.ok(Boats.embark(b,{x:14,y:16,heading:6,land:null},a));
  actor.boats.active=b.id;
  assert.equal(Cargo.switchCargo(actor,2,a,b,1,1),false);
  assert.equal(fish.boatId,b.id);
  assert.equal(Cargo.view(actor,2,a.id).usedMg,0);
  const held=Cargo.view(actor,2,b.id);
  assert.equal(held.usedMg,1200000);
  assert.equal(new Set(held.entries.map(e=>e.id)).size,3);
  const restored=Boats.active(JSON.parse(JSON.stringify(actor)),2);
  assert.deepEqual(restored.trip.launch,[5,16]);
  assert.deepEqual([restored.instability,restored.chopTime],[.25,1.5]);
  assert.ok(Routes.boatPosition(basin(),restored));
  for(const forged of [{owner:'wrong'},{id:15},{world:1},{revision:-1},{fallback:[5,25]}])
    assert.equal(Boats.validTrip({...restored,trip:{...restored.trip,...forged}}),false);
  assert.equal(Routes.boatPosition(basin(),{...restored,trip:{...restored.trip,launch:[40,45],fallback:[41,45]}}),false);
  assert.equal(Boats.embark(a,{x:12,y:12,heading:5},{...b,trip:null}),false);
  assert.equal(Boats.active(actor,1),undefined);
  assert.equal(Boats.active({...actor,uid:'other'},2),undefined);
  assert.equal(Routes.repairFleet(basin(),actor.boats.fleet),false);
  assert.ok(a.stowed);
});
test('Fleet refuses active or pending catches, charters, overload and stale switches without touching the holds',()=>{
  const {actor,a,b}=fleet();
  actor.fishingCast={world:2,actor:actor.uid,active:{id:'cast-1',phase:'bite',readyAt:100}};
  assert.match(Cargo.switchProblem(actor,2,a,b),/fishing/);
  actor.fishingCast.salvage={destination:{world:2,owner:actor.uid,boatId:1},entries:[{id:'salvage'}]};
  delete actor.fishingCast.active;
  assert.equal(Cargo.switchCargo(actor,2,a,b,0,0),false);
  delete actor.fishingCast;
  b.charterId='lease';
  assert.equal(Cargo.switchCargo(actor,2,a,b,0,0),false);
  delete b.charterId;
  assert.ok(Cargo.applyTransfer(actor,2,{boatId:a.id,revision:0,from:'pack',to:'hold',
    selection:{id:'bandages',count:900}}).ok);
  const saved=structuredClone(actor);
  assert.match(Cargo.switchProblem(actor,2,a,b),/heavy/);
  assert.equal(Cargo.switchCargo(actor,2,a,b,1,0),false);
  assert.deepEqual(actor,saved);
});
test('A bank needs reversible clearance, beam, draft, free slip, open ice and overhead room',()=>{
  const m=basin(),launch=(hull,fleet=[])=>Routes.bankLaunch(m,{id:1,hull},[5,16],fleet);
  for(const model of Boats.classes)assert.equal(launch(model.id).reason,undefined,model.id);
  const i=m.w*16+6;
  assert.match(launch('canoe',[{id:5,x:6,y:16,hull:'canoe'}]).reason,/occupied/);
  m.waterBed[i]=1;
  assert.match(launch('offshore-boat').reason,/deeper/);
  assert.equal(Routes.skiffRouteStep(m,{id:1,hull:'offshore-boat',x:6,y:16,trip:{}},6,16,7,16,6,[]),false);
  assert.ok(launch('canoe').land);
  m.hydrology={ice:new Map([[i,'stable']])};
  assert.match(launch('canoe').reason,/frozen/);
  delete m.hydrology;
  m.bridgeWater.set(i,1);
  assert.equal(Routes.passable(m,6,16,'canoe'),false);
  m.bridgeWater.clear();
  m.riverNavigation.set(i,{riverboatOnly:true});
  assert.equal(Routes.passable(m,6,16,'canoe'),false);
  assert.equal(Routes.passable(m,6,16,'riverboat'),true);
  m.riverNavigation.get(i).paddling=true;
  assert.equal(Routes.passable(m,6,16,'canoe'),true);
  assert.equal(Routes.passable(m,6,16,'fishing-lugger'),false);
  m.riverNavigation.clear();
  m.boatWater.fill(0);
  m.boatWater.fill(1,i,i+6);
  assert.match(launch('canoe').reason,/passage/);
  m.canoeWater=new Set([i+20]);
  assert.ok(Routes.passable(m,26,16,'canoe'));
  assert.equal(Routes.passable(m,26,16,'riverboat'),false);
});
test('Capsize ends a trip once, stows with cargo and uses the dry fallback if the launch is occupied',()=>{
  const {actor,a}=fleet(),m=basin();
  assert.ok(Cargo.applyTransfer(actor,2,{boatId:a.id,revision:0,from:'pack',to:'hold',
    selection:{id:'bandages',count:11}}).ok);
  const source=readFileSync(require.resolve('../../src/scene_personal_boats'),'utf8');
  let saved=0,where;
  const {recover}=runInNewContext(source.slice(source.indexOf('  function bankSafe'),source.indexOf('  function fleetOffer'))+
    '\n({recover:recoverCapsizedBoat})',{world:m,BoatRoutes:Routes,PersonalBoats:Boats,playerBlocked:x=>x===5,
      landmarkStepClear:()=>true,playerMovementClear:()=>true,ownedHull:()=>Boats.active(actor,2),boatPlace:(x,y)=>where=[x,y],
      P:{},boatGuide:null,host:{boatOccupy:id=>actor.boats.active=id,boatSave:()=>saved++}});
  assert.ok(recover(a));
  assert.equal(recover(a),false);
  assert.deepEqual(where,[4,16]);assert.equal(saved,1);
  assert.equal(Cargo.view(actor,2,a.id).usedMg,330000);
  assert.equal(actor.gold,24000);
  assert.ok(a.stowed&&!a.trip);
});
