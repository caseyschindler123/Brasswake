const assert = require('node:assert/strict');
const { test } = require('node:test');
const E = require('../src/estates');

test('every town offers four unique house designs and Aldermoot offers the castle',()=>{
  assert.equal(new Set(E.catalog.map(p=>p.id)).size,33);
  for(let r=1;r<=8;r++)assert.equal(E.stock(r).length,r===8?5:4);
  assert.equal(E.plan('8-castle').price,150000);
  assert.equal(E.starter(E.plan('2-cottage'),5,5).length,49);
});

test('placement deduplicates large trees, preserves the yard and uses an accessible gate',()=>{
  const request=E.rect(2,2,7,7),footprint=E.rect(4,4,3,3);
  const moved=new Set(['4,4','4,5','7,4']);
  const options={kind:'house',request,footprint,door:'5,7',
    read:(key,construction)=>moved.has(key)?{object:{id:'tree',key},impassable:true}:{},
    exit:()=>true};
  const q=E.quote(options);
  assert.equal(q.why,null);
  assert.equal(q.price,100);
  assert.equal(q.objects.length,1);
  assert.equal(q.edges.length,28);
  assert.deepEqual(q.gate,{from:'5,8',to:'5,9',side:2});
  assert.equal(E.quote({...options,exit:()=>false}).why,'path');
  assert.equal(E.quote({...options,read:key=>key==='8,8'?{why:'ground'}:{}}).why,'ground');
});

test('extensions buy only new edge-connected owned tiles',()=>{
  const owned=E.rect(2,2,3,3);
  const fixed={kind:'land',owned,door:'3,3',read:()=>({}),exit:()=>true};
  const q=E.quote({...fixed,request:E.rect(4,2,2,3)});
  assert.equal(q.added,3);
  assert.equal(q.price,75);
  assert.equal(q.edges.length,14);
  assert.equal(E.quote({...fixed,request:['5,5']}).why,'disconnected');
});

test('the estate reset removes physical possessions once and retains balances and progress',()=>{
  const world={homes:[{id:'h1',chest:[42]}],slots:[{gold:10,bank:{gold:20},sk:{magery:40},deeds:[{}],
    interior:{id:'estate:h1'},cartography:{waypoint:{id:'h1'}}},null,{gold:1000,deeds:[{}]}],
    farm:{gold:60,parcels:{h1:{}},stable:{capacity:1,animals:{a:{}}},discoveries:{pony:true},stands:{1:{}}},
    atlas:{owned:true,homeId:'h1'}};
  E.resetLegacy(world,()=>[25,24]);
  assert.deepEqual(world.homes,[]);
  assert.deepEqual(world.slots[0],{gold:10,bank:{gold:20},sk:{magery:40},interior:null,cartography:{},pos:[25,24]});
  assert.deepEqual(world.slots[2],{gold:1000});
  assert.equal(world.farm.gold,60);
  assert.deepEqual(world.farm.discoveries,{pony:true});
  assert.equal(world.farm.stable.capacity,0);
  assert.deepEqual(world.atlas,{owned:true,homeId:null});
  world.homes.push({id:'h2'});
  assert.deepEqual(E.resetLegacy(world).homes,[{id:'h2'}]);
});
