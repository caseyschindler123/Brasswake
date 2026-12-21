const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {before, test} = require('node:test');
const init = require('sql.js/dist/sql-asm.js');
const Engine = require('../src/engine');
const World = require('../src/world');
const Learning = require('../src/learning');
const FishingCatalog = require('../src/fishing_catalog');
const BattleRules = require('../src/battle_rules');
const BoatCargo = require('../src/boat_cargo');
const PersonalBoats = require('../src/personal_boats');

before(async () => Engine.init(await init(),World));

test('carried gold loads as weighed coins, and overflow leaves the purse and hold intact', () => {
  const actor = {uid:'angler',gold:PersonalBoats.price+6251};
  actor.boats = PersonalBoats.purchase(actor,0,PersonalBoats.docks[0],[240,949,240,950]);
  actor.gold -= PersonalBoats.price;
  const origin = {kind:BoatCargo.originKinds.pack};
  const coin = {store:'coinage',key:'gold'};
  const load = (current, ref, count, revision) =>
    BoatCargo.admitExact(current,0,1,{ref,count,revision,origin,cargoId:'coins'});

  assert.equal(load(actor,{store:'gold'},1,0).reason,'source');
  assert.equal(load(actor,coin,6250,0).freeMg,0);
  assert.equal(actor.gold,1);
  const saved = JSON.parse(JSON.stringify(actor));
  assert.equal(load(saved,coin,1,0).reason,'stale');
  assert.equal(load(saved,coin,1,1).reason,'full');
  assert.deepEqual(saved,actor);
  assert.deepEqual(BoatCargo.view(saved,0,1).entries.map(({ref,count,weightMg})=>({ref,count,weightMg})),
    [{ref:coin,count:6250,weightMg:50_000_000}]);
});

test('each species has a playable native query at its declared circle', () => {
  const state=Learning.fresh();
  for (const [index,row] of FishingCatalog.species.entries()) {
    const circle=row.sqlCircle;
    const task=Learning.next(state,{circle,seed:index+1,beginnerCreature:circle===0,exactCircle:true});
    assert.equal(task?.r,circle,row.name);
    assert.equal(Engine.grade(task,task.sql).grade,'correct',row.name);
  }
});

test('actual result rows distinguish wrong, partial, close and correct at matched skill', () => {
  const rows='SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4';
  const task={kind:'read',sql:rows+' ORDER BY n',order:[0]};
  for (const [query,expected,percent] of [
    ['SELECT 42','wrong',3],
    [rows+' LIMIT 3','partial',20],
    [rows+' ORDER BY n DESC','close',30],
    [rows+' ORDER BY n','correct',50],
  ]) {
    const result=Engine.grade(task,query);
    assert.equal(result.grade,expected);
    assert.equal(BattleRules.gradedOdds(50,50,result.grade,result.share).p,percent);
  }
});


const Cast = require('../src/fishing_cast');
const Records = require('../src/fishing_records');
const Orders = require('../src/advancement_orders');
const FieldJournal = require('../src/field_journal');
const OutdoorEcology = require('../src/outdoor_ecology');

function timedCatch(actor,world,{species='fish-harbor-sprat',skill=100,water='site',site='f1-0',orderSite=site,
  region=1,collectorOffer=false,success=true,offset=1,boatId,tackle='plain'}={}) {
  const now=1_000_000+offset*20_000, coord=2*offset, draw=0.001;
  const massMg=FishingCatalog.massMg(species,tackle,[.50,.5,.5]);
  const cast=Cast.reserve(actor,world,{target:{x:coord,y:2},
    patch:{id:'test-water',expires:now+54_000,cell:[coord,2]},
    candidate:{id:species,kind:'bite',tackle,massMg,day:'2026-12-08',collectorOffer},
    context:{region,fid:site,bodyId:'harbor',saleWater:water,orderSite,...(boatId?{access:'boat',boatId}:{})},
    skill,difficulty:8,draw},now,{});
  assert(cast);
  const ready=cast.readyAt;
  assert(Cast.activate(actor,world,cast.id,ready));
  assert.equal(Cast.resolve(actor,world,cast.id,{elapsed:500,now:ready+500}).status,'hooked');
  assert.equal(Cast.landedReceipt(actor,world,cast.id),null);
  const collectorOpportunity=success&&Records.collectorAvailable(actor,world,species,region,cast.candidate.day);
  assert(Cast.land(actor,world,cast.id,{landed:success,now:ready+1501,collectorOpportunity}));
  return cast.id;
}

test('the first mapped shore landing adds one catch beside any imported totals', () => {
  const source=readFileSync(require.resolve('../src/game'),'utf8');
  const [body]=source.match(/^  function settledLanding\b[\s\S]+?^  }$/m);
  const settle=new Function('S','A','FishingRecords','FieldJournal','OutdoorEcology',
    body+'\nreturn settledLanding;');
  const fish=FishingCatalog.get('fish-harbor-sprat');
  const context={fid:'f1-0',region:1,waterTile:[292,915]};
  for(const historical of [0,3]) {
    const actor={uid:'angler',fishlog:historical?{'Harbor Sprat':historical}:{}};
    const world=0, castId=timedCatch(actor,world);
    const receipt=Cast.landedReceipt(actor,world,castId);
    settle(actor,{world},Records,FieldJournal,OutdoorEcology)(fish,context,receipt,'keep');
    const restored=JSON.parse(JSON.stringify(actor));
    assert.equal(restored.fishlog['Harbor Sprat'],historical+1);
    assert.deepEqual(FieldJournal.page(restored,'fishing',fish.id),{
      status:'confirmed', total:historical+1,historical,reports:[],
      cells:[{space:'world',region:1,x:288,y:912,count:1}]
    });
  }
});

test('a completed native timed receipt is one owned catch across reload, rank changes and repeated settlement', () => {
  const actor={uid:'angle',gold:30,sk:{fishing:100},food:{fish:7},fishlog:{}};
  const id=timedCatch(actor,2);
  assert.equal(Cast.landedReceipt(actor,1,id),null);
  const reloaded=JSON.parse(JSON.stringify(actor));
  assert.equal(Records.recordTimed(reloaded,2,'a-forged-cast-id'),null);
  assert.equal(Records.recordTimed({...reloaded,uid:'other'},2,id),null);
  const paid=Records.recordTimed(reloaded,2,id);
  assert.equal(paid.catchId,'catch-1');
  assert.equal(reloaded.gold,30);
  assert.equal(reloaded.food.fish,7);
  assert.equal(Records.recordTimed(reloaded,2,id),null);
  const snapshot=JSON.parse(JSON.stringify(reloaded));
  snapshot.sk.fishing=5;
  const [item]=Records.stock(snapshot,2);
  assert.equal(item.timed.skill,100);
  assert.equal(item.quote,111);
  item.timed.skill=0;
  assert.equal(Records.stock(snapshot,2)[0].timed.skill,100);
  assert.equal(Records.sell(snapshot,1,paid.catchId),null);
  assert.equal(Records.sell(snapshot,2,paid.catchId).gold,111);
  assert.equal(Records.sell(snapshot,2,paid.catchId),null);
  assert.equal(Records.recordTimed(snapshot,2,id),null);
  assert.equal(snapshot.gold,141);
  assert.equal(Records.journal(snapshot,2).find(x=>x.id==='fish-harbor-sprat').landed,1);

  const failed=timedCatch(snapshot,2,{success:false,offset:2});
  assert.equal(Cast.landedReceipt(snapshot,2,failed),null);
  assert.equal(Records.recordTimed(snapshot,2,failed),null);
});

test('explicit release of a landed fish records the catch once without stock, coins or Collector redemption', () => {
  const actor={uid:'angle',gold:30,fishlog:{}}, species='fish-brass-scaled-wrasse';
  const castId=timedCatch(actor,0,{species,collectorOffer:true,region:1});
  const receipt=Cast.landedReceipt(actor,0,castId);
  assert.equal(Records.recordTimed(actor,0,castId,'collector'),null);
  const released=Records.recordTimed(actor,0,castId,'release');
  assert.equal(released.disposition,'release');
  assert.equal(released.catchId,null);
  assert.equal(released.paid,0);
  assert.equal(actor.gold,30);
  assert.equal(Records.page(actor,0,species).best.mg,receipt.massMg);
  assert.equal(Records.page(actor,0,species).landed,1);
  assert.equal(Records.collectorOffer(actor,0,species,1,receipt.day,0),true);
  const restored=JSON.parse(JSON.stringify(actor));
  assert.deepEqual(Records.stock(restored,0),[]);
  assert.equal(Records.recordTimed(restored,0,castId),null);
  assert.equal(Records.recordTimed(restored,0,castId,'release'),null);
});

test('one real landed catch enters its original hold and cannot be sold remotely from the personal pack', () => {
  const actor={uid:'angle',gold:30,fishlog:{},boats:{active:42,fleet:[41,42].map(id=>({
    id,owner:'angle',world:0,hull:'coastal-skiff',x:230,y:930,
  }))}};
  const species='fish-harbor-sprat', castId=timedCatch(actor,0,{species,boatId:41});
  const caught=Records.recordTimed(actor,0,castId,'keep',true);
  const [item]=Records.stock(actor,0);
  assert.equal(caught.catchId,item.catchId);
  const data={ref:{kind:'catch',item},count:1,cargoId:item.catchId,revision:0,
    origin:{kind:BoatCargo.originKinds.timedFish,castId}};
  assert.equal(BoatCargo.admitExact(actor,0,42,data).ok,false);
  const placed=BoatCargo.admitExact(actor,0,41,data);
  assert.equal(placed.ok,true);
  assert.equal(placed.usedMg,item.massMg);
  const restored=JSON.parse(JSON.stringify(actor));
  assert.equal(BoatCargo.view(restored,0,42).usedMg,0);
  assert.deepEqual(BoatCargo.view(restored,0,41).entries.map(entry=>entry.id),[item.catchId]);
  assert.deepEqual(Records.stock(restored,0),[]);
  assert.equal(Records.sell(restored,0,item.catchId),null);
  assert.equal(Records.release(restored,0,item.catchId),null);
  assert.equal(Records.orderCatch(restored,0,item.catchId,castId,'f1-0'),null);
  assert.ok(Records.orderCatch(restored,0,item.catchId,castId,'f1-0',true));
  assert.equal(Records.recordTimed(restored,0,castId,'keep',true),null);
  assert.equal(BoatCargo.admitExact(restored,0,41,{...data,revision:placed.revision}).ok,false);
});

test('passive boat movement across the hook and saved query keeps the original portion and hold',()=>{
  const actor={uid:'angle',gold:30,fishlog:{},boats:{active:41,fleet:[41,42].map(id=>({
    id,owner:'angle',world:0,hull:PersonalBoats.hull,x:1003,y:2226,
  }))}};
  const water={}, start=1_000_000, target={x:1001,y:2226};
  const massMg=214_000, species='fish-reed-perch';
  const cast=Cast.reserve(actor,0,{target,
    patch:{id:'river-cast',expires:start+54_000,cell:[1000,2226]},
    candidate:{kind:'bite',id:species,massMg,tackle:'plain',rig:'float',day:'2026-12-08',landingDraw:.001},
    context:{access:'boat',boatId:41,bodyId:'four-fords',region:4,fid:'f4-0',saleWater:'site',
      waterTile:[target.x,target.y],stance:[1003,2226]},
    skill:0,difficulty:0,draw:.01},start,water);
  assert.ok(cast);
  const spent={...water.fishingWater};
  actor.boats.fleet[0].y++;
  assert.ok(Cast.activate(actor,0,cast.id,start+Cast.WAIT));
  assert.equal(Cast.resolve(actor,0,cast.id,{elapsed:500,now:start+Cast.WAIT+500}).status,'hooked');
  cast.task=Learning.next(Learning.fresh(),{circle:0,seed:1,beginnerCreature:true,exactCircle:true});
  cast.draft=cast.task.sql;
  const restored=JSON.parse(JSON.stringify(actor)), pending=Cast.get(restored,0);
  restored.boats.fleet[0].y++;
  assert.equal(pending.deadline,cast.deadline);
  assert.equal(pending.draft,cast.draft);
  assert.equal(pending.candidate.landingDraw,cast.candidate.landingDraw);
  assert.deepEqual(pending.target,target);
  assert.deepEqual(pending.context.stance,[1003,2226]);
  const grade=Engine.grade(Cast.landingTask(pending),pending.draft);
  assert.equal(grade.grade,'correct');
  const endedAt=start+11_000;
  const landed=Cast.land(restored,0,cast.id,{landed:true,now:endedAt,quality:grade.quality});
  assert.ok(Cast.rememberLanding(restored,0,landed));
  assert.equal(Cast.recentLanding(restored,0,endedAt+Cast.REEL).context.boatId,41);
  const caught=Records.recordTimed(restored,0,cast.id,'keep',true);
  const [item]=Records.stock(restored,0);
  const admission={ref:{kind:'catch',item},count:1,cargoId:caught.catchId,revision:0,
    origin:{kind:BoatCargo.originKinds.timedFish,castId:cast.id}};
  assert.equal(BoatCargo.admitExact(restored,0,42,admission).ok,false);
  assert.equal(BoatCargo.admitExact(restored,0,41,admission).ok,true);
  assert.equal(BoatCargo.view(restored,0,41).usedMg,massMg);
  assert.equal(BoatCargo.view(restored,0,42).usedMg,0);
  assert.deepEqual(Records.stock(restored,0),[]);
  assert.equal(Cast.land(restored,0,cast.id,{landed:true,now:endedAt+Cast.REEL}),null);
  assert.equal(Records.recordTimed(restored,0,cast.id,'keep',true),null);
  assert.deepEqual(water.fishingWater,spent);
  assert.equal(restored.gold,30);
});

test('rank zero ordinary sale is 5g while historic hold, generic fish and unclassified pending casts keep their basic quotes', () => {
  const actor={uid:'angle',gold:30,food:{fish:2},fishlog:{'Harbor Sprat':5}};
  const old=Records.record(actor,0,{id:'fish-harbor-sprat',sequence:1,region:1,
    massMg:FishingCatalog.massMg('fish-harbor-sprat','plain',[.5,.5,.5])});
  assert.equal(Records.sell(actor,0,old.catchId).gold,1);
  assert.equal(Records.sellLegacy(actor,0,'fish').gold,1);
  const basic=timedCatch(actor,0,{skill:0});
  const stock=Records.recordTimed(actor,0,basic);
  assert.equal(Records.sell(actor,0,stock.catchId).gold,5);
  const noProfile=timedCatch(actor,0,{skill:100,water:null,offset:2});
  const reloaded=JSON.parse(JSON.stringify(actor));
  const unclassified=Records.recordTimed(reloaded,0,noProfile);
  assert.equal(Records.sell(reloaded,0,unclassified.catchId).gold,1);
  assert.equal(Records.page(reloaded,0,'fish-harbor-sprat').landed,8);
});

test('a native collector offers a single higher sale, preserving its region and date rule', () => {
  const actor={uid:'angle',gold:30,fishlog:{}};
  const species='fish-brass-scaled-wrasse';
  const noOffer=timedCatch(actor,0,{species,collectorOffer:false,region:1});
  const before=Cast.landedReceipt(JSON.parse(JSON.stringify(actor)),0,noOffer);
  assert.equal(before.collectorOffer,false);
  assert.equal(before.collectorOpportunity,true);
  const id=timedCatch(actor,0,{species,collectorOffer:true,region:1,offset:2});
  const first=Records.recordTimed(actor,0,id);
  const [value]=Records.stock(actor,0);
  const normal=FishingCatalog.firstSaleQuote(species,value.massMg,100,'site');
  assert.equal(value.quote,Math.max(34,normal));
  assert.equal(Records.sell(actor,0,first.catchId).gold,value.quote);
  assert.equal(Records.sell(actor,0,first.catchId),null);
  assert.equal(Records.collectorOffer(actor,0,species,1,'2026-12-08',0),false);
  assert.equal(Records.collectorOffer(actor,0,species,1,'2026-12-09',0),true);
  assert.equal(actor.gold,30+value.quote);
  const later=timedCatch(actor,0,{species,collectorOffer:false,region:1,offset:3});
  assert.equal(Cast.landedReceipt(actor,0,later).collectorOpportunity,false);
  assert.equal(before.collectorOpportunity,true);
});

test('Watershed consumes exact timed catches and preserves old order evidence without generic substitution', () => {
  const actor={uid:'angle',gold:30,sk:{fishing:100},food:{fish:9},fishlog:{}}, orders=Orders.fresh();
  const active=Orders.accept(orders,'watershed',actor,{recipient:actor.uid},100,8,.9);
  assert(active);
  function add(offset,site) {
    const castId=timedCatch(actor,0,{offset,site});
    const caught=Records.recordTimed(actor,0,castId);
    assert(Orders.linkWatershed(orders,actor.uid,{id:castId,payload:caught.catchId,site,kind:'fish'},100+offset));
    return {castId,caught,site};
  }
  const a=add(1,'f1-0'), b=add(2,'f1-0'), c=add(3,'f1-1');
  const holds=entry=>Records.orderCatch(actor,0,entry.payload,entry.id,entry.site);
  assert(Records.packForOrder(actor,0,a.caught.catchId,a.castId,a.site,active.id));
  assert.equal(Records.packForOrder(actor,0,a.caught.catchId,a.castId,a.site,active.id),false);
  assert.equal(actor.food.fish,9);
  assert.equal(Records.stock(actor,0).find(x=>x.catchId===a.caught.catchId).packedFor,active.id);
  assert.equal(Records.unpackForOrder(actor,0,a.caught.catchId,'order-99'),false);
  assert(Records.unpackForOrder(actor,0,a.caught.catchId,active.id));
  assert.equal(Records.sell(actor,0,c.caught.catchId).gold,111);
  assert.equal(Orders.watershedShipment(active,holds,9),null);
  Orders.forgetWatershedCatch(orders,actor.uid,c.caught.catchId);
  assert.equal(active.evidence.length,2);
  const replacement=add(4,'f1-1');
  assert(Records.packForOrder(actor,0,replacement.caught.catchId,replacement.castId,replacement.site,active.id));
  const selection=Orders.watershedShipment(active,holds,9);
  assert.deepEqual(selection,{catches:[replacement.caught.catchId,a.caught.catchId,b.caught.catchId],legacyCount:0});
  for(const catchId of selection.catches)assert(Records.release(actor,0,catchId));
  assert.equal(Records.sell(actor,0,replacement.caught.catchId),null);
  assert.equal(actor.food.fish,9);
  assert.equal(Orders.watershedShipment(active,holds,9),null);
  const old={order:'watershed',evidence:['f1-0','f1-1','f1-1'].map((site,i)=>({id:'legacy-'+i,site,kind:'fish'}))};
  assert.deepEqual(Orders.watershedShipment(old,holds,3),{catches:[],legacyCount:3});
  assert.equal(Orders.watershedShipment(old,holds,2),null);
});

test('a rolled trophy settles once for its owner and cannot be delivered as an ordinary catch', () => {
  const tackle='grain-basic';
  const water={profile:'lake-cove',skill:100,layer:'bottom',tackle,time:.75,access:'shore',method:'hook'};
  const row=FishingCatalog.candidate(water,{species:0,legendary:.00999});
  assert.equal(row.value,'legendary');
  assert.notEqual(FishingCatalog.candidate(water,{species:0,legendary:.01}),row);
  const owner={uid:'trophy-owner',gold:30}, other={uid:'other',gold:30};
  const id=timedCatch(owner,0,{species:row.id,tackle});
  const saved=structuredClone(owner);
  assert.equal(Records.recordTimed(other,0,id),null);
  assert.equal(Records.recordTimed(saved,1,id),null);
  const landed=Records.recordTimed(saved,0,id);
  assert(landed.catchId);
  assert.equal(Records.recordTimed(saved,0,id),null);
  assert.equal(Records.orderCatch(saved,0,landed.catchId,id,'f1-0'),null);
  assert.equal(Records.stock(saved,0).length,1);
  assert(Records.sell(saved,0,landed.catchId).gold>0);
  assert.equal(Records.sell(saved,0,landed.catchId),null);
});


test('fishing the same pooled school across allowance buckets remains one watershed spot', () => {
  const actor={uid:'angle',gold:30,sk:{fishing:100},fishlog:{}}, orders=Orders.fresh();
  const active=Orders.accept(orders,'watershed',actor,{recipient:actor.uid},100,8,.9);
  const site='7:outer-sea:cold-shelf';
  for (let i=1;i<=3;i++) {
    const castId=timedCatch(actor,0,{offset:i,water:'pooled',region:7,site:'f7-'+i,orderSite:site});
    const landing=Records.recordTimed(actor,0,castId);
    assert(Records.orderCatch(actor,0,landing.catchId,castId,site));
    assert.equal(Records.orderCatch(actor,0,landing.catchId,castId,'f7-'+i),null);
    assert(Orders.linkWatershed(orders,actor.uid,{id:castId,payload:landing.catchId,site,kind:'fish'},100+i));
  }
  assert.equal(Orders.progress(active,110).sites,1);
  assert.equal(Orders.watershedShipment(active,entry=>Records.orderCatch(actor,0,entry.payload,entry.id,entry.site),0),null);
});
