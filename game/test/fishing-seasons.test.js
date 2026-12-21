const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const FishingSeasons = global.FishingSeasons = require('../src/fishing_seasons');
const FishingSupply = global.FishingSupply = require('../src/fishing_supply');
const FishingIce = require('../src/fishing_ice');
const FishingCast = require('../src/fishing_cast');
const FishingCatalog = require('../src/fishing_catalog');

const phase = (name, fraction=.5) => ({year:1,season:'spring',day:4,phase:name,fraction});
const activeMinutes = minutes => minutes*60_000;

test('dawn and dusk favor ordinary bites once while daylight has three rates', () => {
  const context = {region:1,skill:25};
  const base = FishingCatalog.biteChance(context);
  for (const [name,fraction,factor] of [
    ['dawn',.23,1.15], ['day',.4,1.05], ['day',.5,.95], ['day',.63,1],
    ['dusk',.75,1.15], ['night',.8,.9],
  ]) assert.equal(FishingCatalog.biteChance({...context,calendar:phase(name,fraction)}),base*factor);
});

test('runs are forecast by region and annual starts survive polling and skips', () => {
  const first = FishingSeasons.opportunities({...phase('night'),day:1},7);
  const at = first.find(run=>run.kind==='smelt');
  assert.ok(at);
  const day = at.startDay;
  assert.equal(at.endDay-day,1);
  assert.equal(FishingSeasons.opportunities({...phase('day'),day},7).find(run=>run.kind==='smelt').active,false);
  assert.equal(FishingSeasons.opportunities({...phase('night'),day},7).find(run=>run.kind==='smelt').active,true);
  assert.equal(FishingSeasons.opportunities({...phase('night'),day,year:2},7).find(run=>run.kind==='smelt').startDay,day+1);
  const start = (n,name) => n*FishingSeasons.DAY_MS + (name==='night' ? 4 : 1);
  const to = FishingSeasons.DAY_MS*40;
  const events = FishingSeasons.eventsBetween(0,to,start);
  assert.ok(events.length>0);
  assert.equal(new Set(events.map(event=>event.id)).size,events.length);
  const boundary=events[0].atMs;
  assert.ok(events.some(event=>event.atMs===boundary));
  assert.ok(FishingSeasons.eventsBetween(boundary,to,start).every(event=>event.atMs>boundary));
});

test('Ghost Eel uses a true night window with unchanged numeric legacy input', () => {
  const context = {profile:'estuary',access:'shore',region:2,skill:80,tackle:'plain',time:.5};
  const belongs = calendar => FishingCatalog.eligible({...context,calendar}).some(row=>row.key==='ghost-eel');
  assert.equal(belongs(),true);
  assert.equal(belongs(phase('dawn')),false);
  assert.equal(belongs(phase('day')),false);
  assert.equal(belongs(phase('dusk')),false);
  assert.equal(belongs(phase('night')),true);
});

test('old usage merges once and ordinary recovery requires play by the same actor', () => {
  const a={uid:'actor-a', fishd:{retired:{day:'D',n:2},merged:{day:'D',n:1},old:{day:'prior',n:4}}};
  const b={uid:'actor-b',fishd:{}};
  const world={fishingWater:{'8,8':1200}};
  FishingSupply.migrateWorld(world,[a,b],'D',1000,id=>id==='retired'?'merged':id);
  assert.equal(FishingSupply.left(world,a,'merged','D'),1);
  assert.equal(FishingSupply.left(world,a,'old','D'),4);
  assert.equal(FishingSupply.left(world,b,'merged','D'),4);
  assert.equal(FishingSupply.cellSpent(world,'8,8'),true);
  FishingSupply.spend(world,a,'merged','D');
  assert.equal(FishingSupply.left(world,a,'merged','later'),0);
  assert.equal(FishingSupply.spend(world,a,'merged','later'),null);
  FishingSupply.advance(world,b,activeMinutes(10));
  assert.equal(FishingSupply.left(world,a,'merged','later'),0);
  assert.equal(FishingSupply.cellSpent(world,'8,8'),false);
  assert.equal(FishingSupply.reserveCell(world,'8,8'),true);
  const restored={fishingSupply:FishingSupply.normalize(JSON.parse(JSON.stringify(world.fishingSupply)))};
  assert.equal(FishingSupply.reserveCell(restored,'8,8'),false);
  FishingSupply.migrateWorld(restored,[a,b],'later',8000);
  assert.equal(FishingSupply.left(restored,a,'merged','later'),0);
  FishingSupply.advance(restored,a,activeMinutes(6));
  assert.equal(FishingSupply.left(restored,a,'merged','later'),1);
});

test('ice reservations lock the original hook and exhaust the shared cell on a separate clock', () => {
  const a = {uid:'a',fishd:{}}, b = {uid:'b',fishd:{}}, world = {};
  const at = 400_000, location = {x:12,y:12};
  const shape = {...location, iceHole:123, waterHabitat:'north-lake',bodyId:'test-lake',patchReachable:true};
  let patch, startedAt;
  for (let time=at;time<at+180_000;time+=1000) {
    patch=FishingCast.patches(a,'realm',[shape],()=>null,time,world)[0];
    if (patch) {startedAt=time;break;}
  }
  assert.ok(patch);
  const cast = FishingCast.reserve(a,'realm',{
    target:location,patch:{cell:patch.patchCell,id:patch.patchId,expires:patch.patchExpires},
    candidate:{kind:'bite',id:'fish-ice-smelt'},context:{productiveSupply:true,iceHole:123,stance:[12,13],
      waterTile:[12,12],calendar:phase('night')},skill:25,difficulty:5,draw:.12,
  },startedAt,world);
  assert.ok(cast);
  assert.equal(FishingCast.patches(b,'realm',[shape],()=>null,startedAt,world).length,0);
  assert.equal(FishingCast.patches(b,'realm',[shape],()=>null,startedAt+80_000,world).length,0);
  const locked = FishingCast.get(JSON.parse(JSON.stringify(a)),'realm');
  assert.equal(locked.context.iceHole,123);
  assert.deepEqual(locked.context.stance,[12,13]);
  assert.equal(locked.context.calendar.phase,'night');
  assert.equal(locked.draw,.12);
});

test('a hole needs stable, empty, adjacent standing water and saves once', () => {
  const map={w:50,h:50}, actor={x:3,y:3}, target={x:3,y:4};
  const sample = (_,x,y) => ({kind:'lake',bodyId:'test-lake',ice:y<=4?'stable':'open'});
  assert.equal(FishingIce.canAuger(map,actor,target,sample,()=>false),true);
  assert.equal(FishingIce.canAuger(map,actor,target,sample,()=>true),false);
  assert.equal(FishingIce.canAuger(map,{...actor,mounted:true},target,sample,()=>false),false);
  assert.equal(FishingIce.canAuger(map,actor,{x:4,y:4},sample,()=>false),false);
  const world={};
  const index=FishingIce.holeIndex(map,target.x,target.y);
  assert.equal(FishingIce.addHole(world,index),true);
  assert.equal(FishingIce.addHole(world,index),false);
  assert.deepEqual(world.iceHoles,[index]);
});

test('exclusive orientations use independent pools, strict phases and no fallback', () => {
  const rules=[['day','Fixture A',[3,4,3,4],2],['night','Fixture B',[5,6,5,6],2]];
  const FishingEncounterData=Buffer.from(JSON.stringify(rules)).reduce((memo,byte,index)=>
    memo+(byte^((53+index*17)%251)).toString(16).padStart(2,'0'),'');
  const source = fs.readFileSync(path.join(__dirname,'../src/fishing_encounters.js'),'utf8');
  const engine=vm.runInNewContext(source+'\nFishingEncounters;',{FishingEncounterData});
  const sample = (_,x,y) => ({kind:'pool',poolId:x===3&&y===4?'A':x===5&&y===6?'B':'C'});
  const map = {};
  for (const [index,[window,,[, , x,y],region]] of rules.entries()) {
    const encounter=engine.at(map,sample(map,x,y),sample);
    assert.equal(encounter,index);
    const context={encounter,profile:{region},access:'shore',method:'hook',calendar:phase(window)};
    assert.ok(engine.candidate(context,0));
    for (const time of ['day','night','dawn','dusk'].filter(name=>name!==window))
      assert.equal(engine.candidate({...context,calendar:phase(time)},0),undefined);
    assert.equal(engine.candidate({...context,encounter:1-index},0),undefined);
    assert.equal(engine.candidate({...context,encounter:undefined},0),undefined);
    assert.equal(engine.candidate({...context,access:'boat'},0),undefined);
    assert.equal(engine.candidate({...context,method:'survey'},0),undefined);
  }
  assert.equal(engine.at(map,sample(map,5,5),sample),undefined);
  assert.equal(engine.at({},sample(map,3,4),()=>({kind:'stream',poolId:'A'})),undefined);
  const pond={kind:'pond',underlyingWater:true,deck:false};
  const unnamed={};
  assert.equal(engine.at(unnamed,pond,()=>pond,3,4),0);
  assert.equal(engine.at(unnamed,pond,()=>pond,5,6),1);
  assert.equal(engine.at(unnamed,pond,()=>pond,3,5),undefined);
  assert.equal(engine.at(unnamed,{...pond,deck:true},()=>pond,3,4),undefined);
});

test('the real cast geometry admits a hole from stable ice and rejects boats, swimmers and stream tiles', () => {
  const BoatRoutes=require('../src/boat_routes'), w=12, h=12;
  const t=new Uint8Array(w*h), b=new Uint8Array(w*h).fill(1);
  for (let y=3;y<=8;y++) for (let x=3;x<=8;x++) t[y*w+x]=4;
  const map={w,h,t,b,pal:[{},{}],reg:new Uint8Array(w*h).fill(7),
    solid:new Uint8Array(w*h),hydrology:{},seen:new Uint8Array(w*h)};
  const icing=(_,x,y)=>x===5&&y===5?'hole':x>=3&&x<=8&&y>=3&&y<=8?'stable':'open';
  global.Hydrology={
    iceAt:icing,
    sample:(m,x,y)=>({bodyId:'fixture-lake',kind:'lake',ice:icing(m,x,y)}),
  };
  try {
    const target={x:5,y:5};
    const fromIce={x:5,y:6};
    assert.equal(BoatRoutes.fishableWater(map,fromIce,target)?.iceHole,5*w+5);
    assert.equal(BoatRoutes.waterProfile(map,target.x,target.y)?.patchReachable,true);
    assert.equal(BoatRoutes.fishableWater(map,{x:5,y:7},target),null);
    assert.equal(BoatRoutes.fishableWater(map,{x:5,y:2},target),null);
    assert.equal(BoatRoutes.fishableWater(map,{...fromIce,boatId:'fixture-boat'},target),null);
    assert.equal(BoatRoutes.fishableWater(map,{...fromIce,swimming:true},target),null);
    assert.equal(BoatRoutes.fishableWater(map,fromIce,{x:6,y:6}),null);
    global.Hydrology={
      iceAt:()=> 'open',
      sample:(_,x,y)=>({kind:x===4&&y===4?'pool':'stream',poolId:x===4&&y===4?'fixture-pool':null}),
    };
    assert.equal(BoatRoutes.castWater(map,5,5),false);
    assert.equal(BoatRoutes.fishableWater(map,{x:4,y:2},{x:4,y:4})?.poolId,'fixture-pool');
  } finally { delete global.Hydrology; }
});

test('the spring run admits herring into brackish habitat only while the run is active', () => {
  const region=2, profile={waterHabitat:'estuary',salinity:'brackish',depth:'mid',region};
  const calendar={...phase('day'),day:1,seed:17};
  const run=FishingSeasons.opportunities(calendar,region).find(entry=>entry.kind==='herring');
  const water={profile,site:profile,access:'shore',tackle:'plain',skill:30};
  const catches=clock=>FishingCatalog.eligible({...water,calendar:clock}).some(row=>row.key==='channel-herring');
  assert.equal(catches({...calendar,day:run.startDay-1}),false);
  assert.equal(catches({...calendar,day:run.startDay}),true);
  assert.equal(catches({...calendar,day:run.endDay}),true);
  assert.equal(catches({...calendar,day:run.endDay+1}),false);
  assert.equal(catches({...calendar,season:'autumn',day:run.startDay}),false);
});

test('warm offshore runs change target species odds and leave other fish at their original weight', () => {
  const region=1, calendar={...phase('day'),season:'summer',day:1};
  const run=FishingSeasons.opportunities(calendar,region).find(entry=>entry.kind==='offshore');
  const context={profile:'warm-shelf',access:'boat',region,calendar:{...calendar,day:run.startDay}};
  assert.equal(FishingSeasons.abundance({key:'yellowfin-tuna'},context),2);
  assert.equal(FishingSeasons.abundance({key:'copper-pollock'},context),1);
  assert.equal(FishingSeasons.abundance({key:'yellowfin-tuna'},{...context,access:'shore'}),1);
  assert.equal(FishingSeasons.abundance({key:'yellowfin-tuna'},
    {...context,calendar:{...calendar,day:run.endDay+1}}),1);
});

test('a committed ice cast defers thaw until settlement, while winter sales need actual buyer recovery time', () => {
  const WorldCalendar=require('../src/world_calendar'), SeasonalSurface=require('../src/seasonal_surface');
  const Markets=require('../src/regional_markets');
  const map={w:10,h:10,freshwater:new Set([55]),hydrology:{profileAt:()=>({
    bodyId:'fixture-lake',kind:'lake',region:7,salinity:'fresh',habitat:'north-lake'
  })}};
  const buyer=Markets.fresh(), opts={buyer:'fixture',product:'ordinary-fish',time:0,budget:100,max:10,base:50,group:'fish'};
  const summer=Markets.quote(buyer,{...opts,calendar:{season:'summer',day:5}});
  assert.equal(summer.price,45);
  assert.equal(Markets.charge(buyer,{...opts,calendar:{season:'summer',day:5}},2,summer),true);
  const winter=Markets.quote(buyer,{...opts,calendar:{season:'winter',day:5}});
  assert.equal(winter.price,63);
  assert.equal(winter.max,0);
  assert.equal(Markets.quote(buyer,{...opts,time:12*60_000,calendar:{season:'winter',day:5}}).max,1);

  const a={uid:'ice-angler'}, household={slots:[a],calendar:{elapsedMs:39*WorldCalendar.DAY},iceHoles:[55]};
  const hydro={sample:()=>({kind:'lake',bodyId:'fixture-lake'})};
  const lock={id:'fixture-cast',context:{iceHole:55,waterTile:[5,5],stance:[5,6]}};
  SeasonalSurface.reserveCasts(map,household,hydro,()=>lock);
  assert.deepEqual([...SeasonalSurface.mask(map,household,hydro,WorldCalendar.DAY).frozenBodyIds],['fixture-lake']);
  assert.deepEqual([...SeasonalSurface.mask(map,household,hydro,WorldCalendar.DAY).holes],[55]);
  SeasonalSurface.reserveCasts(map,household,hydro,()=>null);
  assert.equal(SeasonalSurface.mask(map,household,hydro,WorldCalendar.DAY).frozenBodyIds.size,0);
});

test('cold headwater casts follow the run window and the ordinary main river stays separate',()=>{
  const region=7, profile={waterHabitat:'river-run',salinity:'fresh',depth:'mid',region,reachId:'highwatch-north-lake-outlet'};
  const context={profile,site:profile,region,access:'shore',skill:50,tackle:'plain',calendar:{...phase('night'),day:1}};
  const run=FishingSeasons.opportunities(context.calendar,region).find(entry=>entry.kind==='smelt');
  const matching=clock=>FishingCatalog.eligible({...context,calendar:clock}).some(row=>row.key==='ice-smelt');
  assert.equal(matching({...context.calendar,day:run.startDay}),true);
  assert.equal(matching({...context.calendar,day:run.startDay,phase:'dawn'}),false);
  assert.equal(matching({...context.calendar,day:run.endDay+1}),false);
  assert.equal(FishingCatalog.eligible({...context,site:{...profile,reachId:'highwatch-trunk'},
    calendar:{...context.calendar,day:run.startDay}}).some(row=>row.key==='ice-smelt'),false);
  const cave={profile:'cave-pool',access:'shore',tackle:'plain',skill:50,calendar:phase('day')};
  assert.equal(FishingCatalog.eligible(cave).some(row=>row.key==='ghost-eel'),true);
});
