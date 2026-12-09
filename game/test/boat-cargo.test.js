const assert=require('node:assert/strict');
const {test}=require('node:test');
const Boats=require('../src/personal_boats');
const Cargo=require('../src/boat_cargo');
const ItemMass=require('../src/item_mass');
const Cast=require('../src/fishing_cast');

const dock=Boats.docks[0], berth=[240,949,240,950];
function account(){
  return {uid:'sailor',gold:7000,inv:[],eq:{},food:{},mats:{},farmGoods:{},
    fishingRecords:{v:1,owner:'sailor',worlds:{0:{stock:{},gear:{}}}}};
}
const load=(actor,id,count,ref,cargoId='load')=>Cargo.admitExact(actor,0,id,{
  ref,count,cargoId,origin:{kind:'pack'},revision:Cargo.lookup(actor,0,id).revision,
});

test('the three hulls keep separate positions, revisable holds and purchasing history',()=>{
  const actor=account();
  actor.gold=20000;
  actor.boats=Boats.purchase(actor,0,dock,berth);
  actor.boats.cargoClaims=['a historic claim'];
  actor.boats=Boats.purchase(actor,1,dock,berth,'offshore-boat');
  actor.boats=Boats.purchase(actor,0,dock,[244,949,244,950],'fishing-lugger');
  const saved=JSON.parse(JSON.stringify(actor));
  assert.deepEqual(saved.boats.cargoClaims,['a historic claim']);
  assert.deepEqual(Boats.boats(saved,0).map(b=>[b.id,b.x,b.y]),[[1,240,949],[3,244,949]]);
  assert.deepEqual(Boats.boats(saved,1).map(b=>b.id),[2]);
  assert.deepEqual([1,2,3].map((id,i)=>Cargo.view(saved,i===1?1:0,id).capacityGrams),[50000,800000,150000]);
  assert.equal(Cargo.lookup(saved,0,2),null);
  assert.equal(Cargo.lookup({...saved,uid:'other'},0,1),null);
  assert.equal(Cargo.lookup(saved,0,'1'),null);
  saved.gold=13999;
  assert.equal(Boats.purchase(saved,0,dock,berth,'offshore-boat'),null);
});

test('a skiff admits exact capacity, then rejects more without losing any source cargo',()=>{
  const actor=account();
  actor.boats=Boats.purchase(actor,0,dock,berth);
  const gold={store:'coinage',key:'gold'};
  assert.equal(ItemMass.measureMg(gold,1),8000);
  const admitted=load(actor,1,6250,gold);
  assert.equal(admitted.ok,true);
  assert.equal(admitted.usedMg,50000000);
  assert.equal(admitted.freeMg,0);
  assert.equal(actor.gold,750);
  const before=JSON.stringify(actor);
  assert.equal(load(actor,1,1,gold).reason,'full');
  assert.equal(JSON.stringify(actor),before);
  const unload=Cargo.planTransfer(actor,0,{boatId:1,revision:1,from:'hold',to:'pack',selection:{id:admitted.entryId,count:2}});
  assert.equal(unload.ok,true);
  assert.equal(Cargo.applyTransfer(actor,0,unload).ok,true);
  assert.equal(actor.gold,752);
  assert.equal(Cargo.view(actor,0,1).usedMg,49984000);
  assert.equal(Cargo.applyTransfer(actor,0,unload).reason,'stale');
});

test('catch custody keeps one receipt, legacy estimate and exact tiny milligrams through reload',()=>{
  const actor=account();
  actor.boats=Boats.purchase(actor,0,dock,berth);
  const {stock}=actor.fishingRecords.worlds[0];
  stock['catch-1']={catchId:'catch-1',id:'fish-sand-goby',massMg:710,quote:4,consignment:false};
  stock['catch-2']={catchId:'catch-2',id:'fish-sand-goby',massMg:null,quote:3,consignment:false};
  for(const catchId of Object.keys(stock))
    assert.equal(load(actor,1,1,{kind:'catch',item:stock[catchId]},catchId).ok,true);
  const saved=JSON.parse(JSON.stringify(actor));
  const hold=Cargo.view(saved,0,1);
  assert.equal(hold.entries[0].weightMg,710);
  assert.equal(hold.entries[1].estimated,true);
  assert.equal(hold.entries[1].ref.item.massMg,null);
  assert.equal(saved.boats.fleet[0].cargo.entries.length,0,'stocks only carry a location pointer');
  assert.equal(Cargo.isHeldCatch(saved,0,'catch-1'),true);
  assert.equal(load(saved,1,1,{kind:'catch',item:stock['catch-1']},'catch-1').reason,'source');
  const unload={boatId:1,revision:hold.revision,from:'hold',to:'pack',selection:{id:'catch-1',count:1}};
  assert.equal(Cargo.applyTransfer(saved,0,unload).ok,true);
  assert.equal(Cargo.isHeldCatch(saved,0,'catch-1'),false);
  assert.equal(saved.fishingRecords.worlds[0].stock['catch-1'].quote,4);
  assert.equal(saved.fishingRecords.worlds[0].stock['catch-1'].massMg,710);
});

test('a named physical reward cannot be admitted twice after unload or redirected to a different boat',()=>{
  const actor=account();
  actor.boats=Boats.purchase(actor,0,dock,berth);
  actor.boats=Boats.launch(actor,0,dock,[244,949,244,950],'offshore-boat');
  const origin={kind:'named-salvage',receiptId:'salvage-1',sourceId:'lake-wreck',boatId:1};
  const prize={ref:{store:'coinage',key:'gold'},count:2,cargoId:'two-coins',origin,revision:0};
  assert.equal(Cargo.admitExact(actor,0,2,prize).reason,'source');
  assert.equal(Cargo.admitExact(actor,0,1,prize).ok,true);
  assert.equal(actor.gold,7000,'physical cargo does not mint a cash receipt');
  const out={boatId:1,revision:1,from:'hold',to:'pack',selection:{id:'cargo-1',count:2}};
  assert.equal(Cargo.applyTransfer(actor,0,out).ok,true);
  assert.equal(actor.gold,7002);
  assert.equal(Cargo.admitExact(actor,0,1,{...prize,revision:2}).reason,'source');
});

test('one paid salvage decision retains the measured oyster and pays its fixed dock quote once',()=>{
  const actor=account();
  actor.boats=Boats.purchase(actor,0,dock,berth);
  actor.boats=Boats.launch(actor,0,dock,[244,949,244,950],'offshore-boat');
  const ref={store:'fishingFinds',key:'pearl-oyster',quote:160}, castId='salvage:0:sailor:f1-0:today:1';
  const reward={id:castId+':0',kind:'salvage',name:'Pearl oyster',ref,count:1};
  assert.ok(Cast.deferSalvage(actor,0,castId,'f1-0','boat',1,[reward]));
  const saved=JSON.parse(JSON.stringify(actor));
  assert.equal(Cargo.view(saved,0,2).pending,null);
  assert.deepEqual(Cargo.view(saved,0,1).pending.extra,reward);
  assert.equal(Cargo.resolvePending(saved,0,{boatId:1,castId,revision:0,decision:'keep',stage:'extra'}).ok,false);
  const plan=Cargo.resolvePending(saved,0,{boatId:1,castId,revision:0,decision:'keep',stage:'salvage'});
  assert.ok(plan.ok);
  assert.ok(Cargo.applyReleasePlan(saved,0,plan).ok);
  const admitted=Cargo.admitExact(saved,0,1,{
    ref,count:1,cargoId:reward.id,origin:{kind:'named-salvage',receiptId:castId,sourceId:'f1-0',boatId:1},revision:0,
  });
  assert.equal(admitted.usedMg,110000);
  assert.ok(Cast.resolvePendingLanding(saved,0,castId,'kept','salvage'));
  assert.equal(Cast.pendingLanding(saved,0),null);
  assert.equal(saved.gold,7000);
  const sale={boatId:1,revision:admitted.revision,from:'hold',to:'market',selection:{id:admitted.entryId,count:1}};
  assert.equal(Cargo.planTransfer(saved,0,{...sale,boatId:2}).ok,false);
  assert.equal(Cargo.applyTransfer(saved,0,sale).gold,160);
  assert.equal(Cargo.applyTransfer(saved,0,sale).ok,false);
  assert.equal(saved.gold,7160);
  assert.equal(Cargo.view(saved,0,1).usedMg,0);
});

test('recovered bandages and physical scrolls unload into their normal usable stores',()=>{
  const actor=account(), source={kind:'named-salvage',receiptId:'salvage-2',sourceId:'old-pier',boatId:1};
  actor.boats=Boats.purchase(actor,0,dock,berth);
  for(const ref of [{store:'bandages'},{store:'scr',key:'c1'}]){
    const loaded=Cargo.admitExact(actor,0,1,{ref,count:1,cargoId:ref.store,origin:source,revision:Cargo.lookup(actor,0,1).revision});
    assert.ok(loaded.ok);
    assert.ok(Cargo.applyTransfer(actor,0,{boatId:1,revision:loaded.revision,from:'hold',to:'pack',
      selection:{id:loaded.entryId,count:1}}).ok);
  }
  assert.equal(actor.bandages,1);
  assert.equal(actor.scr.c1,1);
  assert.equal(Cargo.view(actor,0,1).usedMg,0);
});
