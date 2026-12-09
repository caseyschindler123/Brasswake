const { test } = require('node:test');
const assert = require('node:assert/strict');
const { layers, shallows, shoreField, sample, shoreFreshness, fishingPool, surfaceWater, deckShadow } = require('../src/water_depth');
test('natural banks have a narrow shallow fringe while open water remains deep', () => {
  const map = { w: 12, h: 10, t: new Uint8Array(120).fill(4) };
  for (let y = 0; y < 10; y++) map.t[y * 12] = 5;
  const mask = shallows(map);
  assert.equal(mask[5 * 12 + 1], 1);
  assert.equal(mask[5 * 12 + 2], 1);
  assert.equal(mask[5 * 12 + 3], 0);
  assert.equal(mask[5 * 12], 0);
});
test('plank piers, paved quays and artificial surfaces preserve deep harbour water', () => {
  const map = { w: 12, h: 10, t: new Uint8Array(120).fill(4), surface: new Uint8Array(120) };
  for (let y = 2; y < 8; y++) { map.t[y * 12 + 5] = 6; map.t[y * 12 + 8] = 3; }
  map.t[3 * 12 + 1] = 0; map.surface[3 * 12 + 1] = 1;
  assert.equal(shallows(map).some(Boolean), false);
  assert.equal(shoreField(map).some(Boolean), false);
  map.surface[3 * 12 + 1] = 0;
  const shore = shallows(map);
  assert.equal(shore[3 * 12 + 2], 1);
  assert.equal(shore[5 * 12 + 6], 0);
});

test('the inland bank treatment covers natural and surveyed water without moving collision', () => {
  const w=12,h=10,at=(x,y)=>y*w+x,t=new Uint8Array(w*h),b=new Uint8Array(w*h);
  const map={w,h,t,b,pal:[{},{},{liquid:'lava'}],freshwater:new Set([at(5,3)])};
  const expected=[];
  for(const [x,y,biome] of [[5,3,1],[9,7,1],[2,2,0],[2,7,2]]){
    t[at(x,y)]=4;b[at(x,y)]=biome;
    if(biome===1)expected.push(at(x-1,y),at(x+1,y),at(x,y-1),at(x,y+1));
  }
  t[at(9,6)]=6;
  const collision=t.slice();
  assert.deepEqual(layers(map).inlandBanks,new Set(expected.filter(i=>i!==at(9,6))));
  assert.deepEqual(t,collision);
});

test('the painted depth changes continuously across the natural shallow boundary', () => {
  const w=12,h=10,map={w,h,t:new Uint8Array(w*h).fill(4)};
  for(let y=0;y<h;y++)map.t[y*w]=5;
  const field=shoreField(map);
  const values=Array.from({length:13},(_,i)=>sample(field,w,h,1.5+i/4,5.2));
  assert.ok(values[0]>230);
  assert.ok(values.slice(1).every((value,i)=>value<values[i]));
  assert.ok(values[12]>0);
  assert.equal(sample(field,w,h,5.5,5.2),0);
  assert.equal(shallows(map)[5*w+3],0,'the wider visual fade preserves the existing shallow tiles');
});

test('a bank borrows its water palette and the estuary fades between palettes',()=>{
  const w=10,h=10,t=new Uint8Array(w*h),freshwater=new Set(),map={w,h,t,freshwater};
  for(let y=4;y<h;y++)for(let x=0;x<w;x++){
    t[y*w+x]=4;
    if(x<5)freshwater.add(y*w+x);
  }
  assert.equal(shoreFreshness(map,2.5,3.5),1);
  assert.equal(shoreFreshness(map,7.5,3.5),0);
  const west=shoreFreshness(map,4.95,3.85),east=shoreFreshness(map,5.05,3.85);
  assert.ok(west>east&&west-east<.1);
  assert.equal(shoreFreshness(map,5,3.85),.5);
});

test('casting uses connected water far enough offshore for every animation frame',()=>{
  const map={w:10,h:10,t:new Uint8Array(100)};
  for(let y=0;y<10;y++)for(let x=4;x<10;x++)map.t[y*10+x]=4;
  assert.deepEqual(fishingPool(map,4,5),{x:5.5,y:5.5});
  map.t[52]=4;
  assert.equal(fishingPool(map,2,5),null,'a separate inlet cannot cast across the bank');
});

test('covered channel water shares the shore field with its neighbors and never adds a fishing tile',()=>{
  for(const horizontal of [false,true]){
    const w=9,h=9,t=new Uint8Array(w*h).fill(4),cell=(u,v)=>horizontal?v+u*w:u+v*w;
    for(let j=0;j<h;j++)t[cell(1,j)]=5;
    const i=cell(2,4),map={w,h,t,regionalWaterUnder:new Set([i])};
    t[i]=6;
    const shadow=(u,v)=>horizontal?deckShadow(map,v,u):deckShadow(map,u,v);
    assert.equal(surfaceWater(map,i),true);
    assert.equal(fishingPool(map,i%w,Math.floor(i/w)),null);
    assert.equal(shallows(map)[i],1);
    assert.ok(shoreField(map)[cell(3,4)]>0);
    assert.equal(shadow(2.5,4.5),48);
    assert.ok(shadow(2.95,4.5)>shadow(3.05,4.5));
    assert.ok(shadow(2.95,4.5)-shadow(3.05,4.5)<8);
    assert.equal(shadow(1.5,4.5),0);
    assert.equal(shadow(3.6,4.5),0);
  }
});
