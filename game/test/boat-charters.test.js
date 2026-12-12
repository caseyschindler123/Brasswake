const assert = require('node:assert/strict');
const {test} = require('node:test');
const Boats = require('../src/personal_boats');
const Charters = require('../src/boat_charters');
const Cargo = require('../src/boat_cargo');
const Records = require('../src/fishing_records');
const Cast = require('../src/fishing_cast');
const Catalog = require('../src/fishing_catalog');

const dock = Boats.docks[0], berth = [240,949,240,950];
const create = (uid='angler') => ({uid,gold:30,inv:[],eq:{},scr:{}});
const reload = actor => JSON.parse(JSON.stringify(actor));
function restoreLegacyCharter(actor, world=0) {
  const fleet = Boats.launch(actor,world,dock,berth,Boats.hull);
  const boat = fleet.fleet.at(-1);
  const id = boat.charterId = 'starter-charter:' + boat.id;
  actor.boats = {...fleet,starterCharters:{[world]:{version:1,id,owner:actor.uid,world,
    boatId:boat.id,dockId:dock.id,berth:[...berth],reservations:[],sales:[],remainder:0,returned:false}}};
  return boat;
}

test('only new purchases require the approved carried-gold amounts',()=>{
  assert.deepEqual(Object.fromEntries(Boats.classes.map(boat=>[boat.id,boat.price])),{
    'coastal-skiff':600,riverboat:2400,'fishing-lugger':6000,'offshore-boat':14000,
  });
  for(const cls of Boats.classes){
    const actor=create();
    actor.gold=cls.price-1;
    assert.equal(Boats.purchase(actor,0,dock,berth,cls.id),null);
    actor.gold++;
    assert.equal(Boats.purchase(actor,0,dock,berth,cls.id).fleet[0].hull,cls.id);
  }
  const actor=create();
  actor.boats=Boats.launch(actor,0,dock,berth,'riverboat');
  const boat=actor.boats.fleet[0];
  Object.assign(boat,{anchored:true,cargo:{serial:1,revision:1,entries:[{id:'cargo-1',ref:{store:'coinage',key:'gold'},count:2}]}});
  assert.equal(Charters.start(actor,0,dock,berth),null,'The occupied berth leaves the offer available');
  const rented=Charters.start(actor,0,dock,[241,949,241,950]);
  assert.equal(rented.id,2);
  assert.equal(actor.gold,15);
  assert.equal(Charters.start(actor,0,dock,[242,949,242,950]),null,'An active trip cannot be charged twice');
  assert.equal(actor.gold,15);
  assert(Charters.finish(actor,0,rented.id));
  const saved=reload(actor);
  assert.deepEqual(saved.boats.fleet,[boat]);
  assert.equal(saved.boats.serial,2);
  assert.equal(Charters.start(saved,0,dock,berth),null);
  assert.equal(Charters.start(saved,0,dock,[241,949,241,950]).id,3);
  assert.equal(saved.gold,0);
  assert.equal(Charters.start(saved,1,dock,berth),null,'An otherwise available trip still requires the fee');
  assert(Charters.start(create('another'),0,dock,berth));
});

test('timed and salvage entries spend a single four-attempt budget across reload',()=>{
  let actor=create();
  const boat=Charters.start(actor,0,dock,berth);
  const id=boat.id;
  assert.deepEqual(Charters.returnSlip(actor,0).land,berth.slice(2));
  for(const cast of ['angler:cast:1','salvage:angler:1','angler:cast:2','angler:cast:3']){
    const reserved=Charters.reserveCast(actor,0,id,cast);
    assert(reserved.ok);
    actor=reload(actor);
    assert.deepEqual(Charters.reserveCast(actor,0,id,cast),reserved);
  }
  assert.equal(Charters.remaining(actor,0,id),0);
  assert.equal(Charters.reserveCast(actor,0,id,'salvage:angler:2').reason,'expired');
  assert.equal(Charters.reserveCast(actor,0,undefined,'shore:1').origin,null);
  assert.deepEqual(Boats.owned(actor,0,id).land,berth.slice(2));
  assert.equal(Charters.reserveCast(actor,1,id,'other:1').origin,null);
  assert.equal(Cargo.admitExact(actor,0,id,{ref:{store:'coinage',key:'gold'},count:1,cargoId:'freight',
    origin:{kind:'pack'},revision:0}).ok,false);
});

test('a tagged sale after return splits only ordinary proceeds and never credits the same catch twice',()=>{
  const actor=create();
  const boat=restoreLegacyCharter(actor);
  const token=Charters.reserveCast(actor,0,boat.id,'angler:cast:1').origin;
  actor.fishingRecords={v:1,owner:actor.uid,worlds:{0:{stock:{
    'catch-1':{catchId:'catch-1',id:'fish-grayling',massMg:972000,quote:135,ordinaryGross:101,
      collector:true,consignment:true,charter:token,timed:{castId:token.castId,skill:100,water:'site'}},
    'catch-2':{catchId:'catch-2',id:'fish-grayling',massMg:972000,quote:3,
      charter:token,timed:{castId:token.castId,skill:100,water:'site'}},
  }}}};
  assert(Charters.finish(actor,0,boat.id));
  const saved=reload(actor);
  const first=Records.stock(saved,0)[0];
  assert.deepEqual(Records.saleParts(first),{ordinaryGross:101,collectorBonus:34,totalGross:135});
  assert.deepEqual(Records.saleQuote(saved,0,first),{gross:135,share:25,net:110,revision:0,collectorBonus:34});
  assert.equal(Records.sell(saved,0,'catch-1',0).gold,110);
  assert.equal(Records.sell(saved,0,'catch-1',0),null);
  assert.equal(Records.sell(saved,0,'catch-2',0),null,'A seller must refresh its stale charter split');
  assert.equal(Records.sell(saved,0,'catch-2',1).gold,2);
  assert.equal(saved.gold,142);
  assert.equal(Charters.contract(saved,0).remainder,0);
});

test('a charter sale uses the Fisheries amount locked to the paid cast',()=>{
  const actor=create(), boat=restoreLegacyCharter(actor), now=1_000_000;
  const species='fish-old-whiskers', massMg=Catalog.massMg(species,'worm-standard',[.995,.1,.9]);
  const paid=Cast.reserve(actor,0,{
    target:{x:971,y:1791},
    patch:{id:'river:72:14',cell:[970,1790],expires:now+54000},
    context:{region:4,fid:'f4-0',access:'boat',boatId:boat.id,waterTile:[971,1791],saleWater:'site'},
    candidate:{id:species,kind:'bite',massMg,tackle:'worm-standard',day:'2026-12-8',
      collectorOffer:true,landingDraw:.1,market:{version:2,ordinaryGross:101}},
    skill:45,difficulty:Catalog.get(species).difficulty,draw:0
  },now,{});
  const {origin}=Charters.reserveCast(actor,0,boat.id,paid.id);
  Cast.activate(actor,0,paid.id,paid.readyAt);
  assert.equal(Cast.resolve(actor,0,paid.id,{elapsed:500,now:paid.readyAt+500}).phase,'sql');
  assert.equal(Cast.land(actor,0,paid.id,{landed:true,now:now+9500,collectorOpportunity:true}).status,'landed');
  const {catchId}=Records.recordTimed(actor,0,paid.id,'keep',true);
  const item=Records.stock(actor,0).find(catchRow=>catchRow.catchId===catchId);
  assert.deepEqual(item.charter,origin);
  assert.deepEqual(Records.saleParts(item),{ordinaryGross:101,collectorBonus:35,totalGross:136});
  const admitted=Cargo.admitExact(actor,0,boat.id,{ref:{kind:'catch',item},count:1,cargoId:catchId,
    origin:{kind:Cargo.originKinds.timedFish,castId:paid.id},revision:0});
  assert.ok(admitted.ok);
  assert.ok(Cargo.applyTransfer(actor,0,{boatId:boat.id,revision:admitted.revision,from:'hold',to:'pack',
    selection:{id:catchId,count:1}}).ok);
  assert.ok(Charters.finish(actor,0,boat.id));

  const saved=reload(actor), packed=Records.stock(saved,0).find(catchRow=>catchRow.catchId===catchId);
  assert.equal(packed.massMg,massMg);
  assert.deepEqual(Records.saleQuote(saved,0,packed),{gross:136,share:25,net:111,revision:0,collectorBonus:35});
  assert.equal(Records.sell(saved,0,catchId,0).gold,111);
  assert.equal(Records.sell(saved,0,catchId,0),null);
  assert.equal(saved.gold,141);
  assert.equal(Charters.contract(saved,0).remainder,1);
});

test('full hold and pending results preserve the original saleable salvage through charter expiry',()=>{
  const actor=create();
  const boat=restoreLegacyCharter(actor);
  const claim={kind:'named-salvage',receiptId:'salvage:angler:1',sourceId:'pier',boatId:boat.id};
  const ref={store:'fishingFinds',key:'pearl-oyster',quote:42};
  const item={id:'oyster',name:'Pearl oyster',ref,count:1};
  assert(Charters.reserveCast(actor,0,boat.id,claim.receiptId).ok);
  for(let i=0;i<3;i++)assert(Charters.reserveCast(actor,0,boat.id,'angler:cast:'+i).ok);
  assert.equal(Cargo.quoteLoad(actor,0,boat.id,{store:'coinage',key:'gold'},6251).reason,'oversized');
  assert(Cast.deferSalvage(actor,0,claim.receiptId,claim.sourceId,'boat',boat.id,[item]));
  const saved=reload(actor);
  assert.equal(Cargo.pending(saved,0,boat.id).extra.id,item.id);
  const admitted=Cargo.admitExact(saved,0,boat.id,{ref,count:1,cargoId:item.id,origin:claim,revision:0});
  assert(admitted.ok);
  assert(Cast.resolvePendingLanding(saved,0,claim.receiptId,'kept','salvage'));
  const sale={boatId:boat.id,revision:admitted.revision,from:'hold',to:'market',
    selection:{id:admitted.entryId,count:1},saleRevision:0};
  assert.equal(Cargo.applyTransfer(saved,0,sale).gold,32);
  assert.equal(Cargo.applyTransfer(saved,0,sale).ok,false);
  assert.equal(saved.gold,62);
  assert.equal(Charters.contract(saved,0).remainder,2);
});

test('one recovered scroll stays a distinct sale lot through another hold and inscribing an ordinary scroll',()=>{
  const actor=create(), rented=restoreLegacyCharter(actor);
  const castId='salvage:angler:scroll';
  assert(Charters.reserveCast(actor,0,rented.id,castId).ok);
  const first=Cargo.admitExact(actor,0,rented.id,{ref:{store:'scr',key:'c1'},cargoId:'salvage-scroll',count:1,
    origin:{kind:'named-salvage',receiptId:castId,sourceId:'old-pier',boatId:rented.id},revision:0});
  const transfer=(boatId,revision,id,from,to)=>Cargo.applyTransfer(actor,0,{boatId,revision,from,to,selection:{id,count:1}});
  assert(transfer(rented.id,first.revision,first.entryId,'hold','pack').ok);
  assert(Charters.finish(actor,0,rented.id));
  actor.boats=Boats.launch(actor,0,dock,berth,Boats.hull);
  actor.scr.c1++;
  Charters.useScroll(actor,0,'c1');
  actor.scr.c1--;
  const [lot]=Charters.scrollLots(actor,0,'c1');
  assert(lot);
  const moved=transfer(2,0,'charter-scroll:'+lot.id,'pack','hold');
  assert(moved.ok);
  assert.equal(Charters.scrollLots(actor,0,'c1').length,0);
  const cargo=Cargo.view(actor,0,2).entries[0];
  assert.deepEqual(cargo.charter,lot.source);
  assert(transfer(2,moved.revision,cargo.id,'hold','pack').ok);
  assert.deepEqual(Charters.scrollLots(reload(actor),0,'c1'),[lot]);
});

test('new trips charge a fixed fee and preserve the unpaid balance on a previous share trip',()=>{
  const actor=create(), old=restoreLegacyCharter(actor);
  assert.equal(Charters.start(actor,0,dock,berth),null);
  assert.equal(actor.gold,30);
  const oldOrigin=Charters.reserveCast(actor,0,old.id,'old:1').origin;
  assert(Charters.finish(actor,0,old.id));
  const current=Charters.start(actor,0,dock,berth);
  const saved=reload(actor);
  assert.equal(saved.gold,15);
  assert.equal(Charters.contract(saved,0).fee,15);
  assert.equal(Charters.settleSale(saved,0,oldOrigin,'legacy:lot',42,0).net,32);
  assert.equal(Charters.settleSale(saved,0,oldOrigin,'legacy:lot',42,1),null);

  const origin={kind:'named-salvage',receiptId:'salvage:flat:1',sourceId:'pier',boatId:current.id};
  const ref={store:'fishingFinds',key:'pearl-oyster',quote:42};
  const request={ref,count:1,cargoId:'flat-oyster',origin,revision:0};
  assert.equal(Cargo.admitExact(saved,0,current.id,request).ok,false);
  assert.deepEqual(Charters.reserveCast(saved,0,current.id,origin.receiptId),{ok:true,origin:null});
  const adm=Cargo.admitExact(saved,0,current.id,request);
  assert.equal(adm.ok,true);
  const sale={boatId:current.id,revision:adm.revision,from:'hold',to:'market',
    selection:{id:adm.entryId,count:1},saleRevision:0};
  assert.equal(Cargo.applyTransfer(saved,0,sale).gold,42);
  assert.equal(Cargo.applyTransfer(saved,0,sale).ok,false);
  assert.equal(saved.gold,57);
  assert(Charters.finish(saved,0,current.id));
  const subsequent=Charters.start(saved,0,dock,berth);
  assert.equal(subsequent.id,current.id+1);
  assert.equal(saved.gold,42);
});
