const assert = require('node:assert/strict');
const {test} = require('node:test');
const Housing = require('../src/housing_furnishings');
const Worlds = require('../src/character_worlds');

test('regional stock has eight distinct local pieces at fixed prices',()=>{
  const local=new Set();
  for(let r=1;r<=8;r++){
    const rows=Housing.stock(r);
    assert.equal(rows.find(row=>row.key==='cup').price,8);
    assert.equal(rows.find(row=>row.key==='table').price,90);
    local.add(rows.at(-1).key);
    assert.equal(new Set(rows.map(row=>row.key)).size,rows.length);
    for(const row of rows)assert.equal(Housing.catalogItem(row.key),row);
  }
  assert.equal(local.size,8);
});

test('every eligible inventory store transfers its own records or stack quantities',()=>{
  for(const store of Housing.stackMaps){
    const key=({farmGoods:'crop:oats',houseGoods:'cup'})[store]||'test';
    const slot={[store]:{[key]:5}};
    const payload=Housing.take(slot,{store,key},2);
    assert.equal(slot[store][key],3,store);
    assert.ok(Housing.receive(slot,payload,100),store);
    assert.equal(slot[store][key],5,store);
  }
  for(const store of Housing.counters){
    const slot={[store]:5};
    assert.ok(Housing.receive(slot,Housing.take(slot,{store},2),100),store);
    assert.equal(slot[store],5,store);
  }
  const value={id:'sword',slot:'weapon',w:'swords',stats:{damage:23},bless:1,ins:1,wear:18,
    material:'copper',roll:{quality:'good'},origin:{r:3},legacy:['field',11]};
  const sword={store:'inv',key:'sword'}, slot={inv:[structuredClone(value)],eq:{weapon:'sword'}};
  assert.equal(Housing.take(slot,sword,1),null);
  slot.eq={};
  const payload=Housing.take(slot,sword,1);
  assert.deepEqual(payload.value,value);
  assert.equal(slot.inv.length,0);
  assert.equal(Housing.take(slot,sword,1),null);
  assert.ok(Housing.receive(slot,payload,100));
  assert.deepEqual(slot.inv[0],value);
  assert.equal(Housing.receive(slot,payload,100),false);
  const deed={uid:'deed1',blueprint:'1-cottage',variant:'old'}, pscr={id:'swords',cap:115,wear:3};
  slot.deeds=[deed];slot.pscr=[pscr];
  assert.ok(Housing.receive(slot,Housing.take(slot,{store:'deeds',key:deed.uid},1),100));
  assert.equal(Housing.take(slot,{store:'pscr',index:0,signature:'stale selection'},1),null);
  assert.ok(Housing.receive(slot,Housing.take(slot,{store:'pscr',index:0,signature:JSON.stringify(pscr)},1),100));
  assert.deepEqual(slot.deeds,[deed]);
  assert.deepEqual(slot.pscr,[pscr]);
});

test('full bags and invalid quantities reject transfers without overwriting inventory',()=>{
  const slot={inv:Array.from({length:60},(_,i)=>({id:'other'+i})),houseGoods:{cup:60},farmGoods:{'crop:oats':100}};
  const snapshot=structuredClone(slot);
  assert.equal(Housing.receive(slot,{store:'inv',value:{id:'blade'}},100),false);
  assert.equal(Housing.receive(slot,{store:'houseGoods',key:'table',quantity:1},100),false);
  assert.equal(Housing.receive(slot,{store:'farmGoods',key:'crop:oats',quantity:1},100),false);
  for(const quantity of [-1,0,1.25,61])assert.equal(Housing.take(slot,{store:'houseGoods',key:'cup'},quantity),null);
  assert.deepEqual(slot,snapshot);
});

test('supported account formats preserve paid homes and authored inventories, including recovery without a house',()=>{
  const original={id:'house',blueprint:'1-cottage',layout:2,householdLayout:1,paint:3,chest:[{id:'stored'}],fbed:1,shelf:1,xch:2};
  const sword={id:'placed',owner:'author',shape:'weapon',payload:{store:'inv',value:{id:'weapon',wear:17,stats:{def:4}}},
    transform:{floor:1,kind:'surface',parent:'support',surface:'top',x:.2,y:0,turn:2}};
  const support={id:'support',owner:'author',shape:'table',payload:{store:'houseGoods',key:'table',quantity:1},
    transform:{floor:1,kind:'floor',x:4,y:2,turn:1}};
  const list=[sword,support],custom=Housing.withPieces(original,list);
  assert.equal(custom.furnishings.legacyFit,true);
  assert.deepEqual(Housing.linked(list,'support'),[sword,support]);
  assert.equal(Housing.editableBy(sword,'other'),false);
  assert.equal(Housing.editableBy(sword,'author'),true);
  assert.deepEqual(Housing.withPieces({...original,furnishings:Housing.newHouse()},[]).furnishings,{v:1,legacyFit:false,pieces:[]});
  for(const v of [6,7,8,9]){
    const world={homes:[original,custom],slots:[{uid:'author',v:8}],cur:0,householdRecovery:[sword]};
    const normalized=Worlds.normalize(v===9?{v,worlds:[world,{homes:[],householdRecovery:[support]}]}:{v,...world});
    assert.deepEqual(normalized.worlds[0].homes,[original,custom]);
    assert.deepEqual(normalized.worlds[0].householdRecovery,[sword]);
    const reopened=Worlds.normalize(JSON.parse(JSON.stringify(normalized)));
    assert.deepEqual(reopened.worlds[0].homes,[original,custom]);
    assert.deepEqual(reopened.worlds[0].householdRecovery,[sword]);
    if(v===9)assert.deepEqual(reopened.worlds[1].householdRecovery,[support]);
  }
});
