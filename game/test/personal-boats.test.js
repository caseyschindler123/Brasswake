const assert = require('node:assert/strict');
const { test } = require('node:test');
const Boats = require('../src/personal_boats');
const Routes = require('../src/boat_routes');

test('two purchases survive save round trip and are scoped to one owner and world', () => {
  const actor={uid:'c17',gold:30}, dock=Boats.docks[0];
  assert.deepEqual(Boats.boats(actor,0),[]);
  assert.equal(Boats.price,15);
  actor.boats=Boats.purchase(actor,0,dock,[240,949,240,950]);
  actor.gold-=Boats.price;
  actor.boats.active=1;
  actor.boats=Boats.purchase(actor,0,dock,[239,949,239,950]);
  actor.gold-=Boats.price;
  const saved=JSON.parse(JSON.stringify(actor));
  assert.deepEqual(Boats.boats(saved,0).map(({id,x,y})=>[id,x,y]),[[1,240,949],[2,239,949]]);
  assert.equal(Boats.active(saved,0).id,1);
  assert.deepEqual(Boats.boats(saved,1),[]);
  assert.deepEqual(Boats.boats({...saved,uid:'c18'},0),[]);
  assert.equal(Boats.purchase(saved,0,dock,[241,949,241,950]),null);
});

test('fishing reads actual stance and excludes covered and tidal water', () => {
  const w=9,h=9,n=w*h, i=(x,y)=>y*w+x;
  const map={w,h,t:new Uint8Array(n),solid:new Uint8Array(n),b:new Uint8Array(n),
    reg:new Uint8Array(n).fill(1),pal:[{}],o:new Uint8Array(n),surface:new Uint8Array(n),
    boatWater:new Uint8Array(n),regionalWaterUnder:new Set()};
  const target={x:4,y:4,fid:'estuary'};
  map.t[i(4,4)]=4;
  map.boatWater[i(4,4)]=1;
  map.solid[i(4,4)]=1;
  assert.deepEqual(Routes.fishableWater(map,{x:4,y:5},target),{
    region:1,groundId:'estuary',habitat:'coast',access:'shore',waterTile:[4,4],stance:[4,5]});
  assert.equal(Routes.fishableWater(map,{x:4,y:4,boatId:9},target).boatId,9);
  assert.equal(Routes.fishableWater(map,{x:4,y:6},target),null);
  assert.equal(Routes.clear(map,4,4,[{id:9,x:4,y:4}],10),false);
  map.regionalWaterUnder.add(i(4,4));
  assert.equal(Routes.fishableWater(map,{x:4,y:5},target),null);
  map.regionalWaterUnder.clear();
  map.surface[i(4,4)]=6;
  assert.equal(Routes.fishableWater(map,{x:4,y:5},target),null);
});
