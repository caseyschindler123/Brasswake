const test = require('node:test');
const assert = require('node:assert/strict');
const MountainTerrain = require('../src/mountain_terrain');
const CaveSites = require('../src/cave_sites');

function scan(map) {
  const job = MountainTerrain.plan(map);
  let step = job.next();
  while (!step.done) step = job.next();
  return step.value;
}

test('rock formations classify the whole ground mask without joining wrapped rows', () => {
  const w = 32, h = 36, t = new Uint8Array(w * h), reg = new Uint8Array(w * h).fill(7);
  for (let y = 3; y < 30; y++) t.fill(9, y * w + 2, y * w + 23);
  for (let y = 10; y < 21; y++) t.fill(9, y * w + 24, y * w + 30);
  t[31] = t[32] = 9;
  const { ids, formations } = scan({ w, h, t, reg });
  assert.notEqual(ids[31], ids[32]);
  assert.deepEqual(formations.slice(1).map(f => [f.size,f.category]), [
    [1,'outcrop'], [1,'outcrop'], [567,'range'], [66,'ridge']
  ]);
  assert.equal(formations[3].material, 'granite');
  assert.deepEqual(MountainTerrain.artFor(2, 64, formations[3]), []);
  assert.deepEqual(MountainTerrain.artFor(7, 64, formations[3]), [4]);
});

test('cave local restore falls back to the entry landing and recovery uses legal dry pads', () => {
  const end = { id: 'left', spawn: [1,1], returnPad: [10,11], recoveryPad: [10,12] };
  const other = { id: 'right', spawn: [2,1], returnPad: [90,92], recoveryPad: [91,92] };
  const site = { rows: ['####','#..#','####'], layoutRevision: 3, endpoints: [end, other] };
  const sites = new Map([['pass',site]]);
  const state = { v: 1, id: 'pass', end: 'left', layout: 3, x: 2, y: 1 };
  assert.deepEqual(CaveSites.restore(state,sites).position,[2,1]);
  assert.deepEqual(CaveSites.restore({...state,x:0},sites).position,end.spawn);
  assert.deepEqual(CaveSites.restore({...state,layout:2},sites).position,end.spawn);
  assert.equal(CaveSites.restore({...state,end:'missing'},sites),null);
  assert.deepEqual(CaveSites.resolveReturn(state,sites,()=>true,true),end.recoveryPad);
  assert.deepEqual(CaveSites.resolveReturn(state,sites,x=>x===90),other.returnPad);
  assert.equal(CaveSites.resolveReturn(state,sites,()=>false),null);
  assert.equal(CaveSites.resolveReturn(state,sites,x=>x===90,false,false),null);
});

test('a cave surface alternative must join the two ends without crossing water', () => {
  const w = 20, h = 12, count = w*h, reg = new Uint8Array(count).fill(7);
  const surface = { w, h, reg, t: new Uint8Array(count), solid: new Uint8Array(count),
    seen: new Uint8Array(count).fill(1), occ: new Map() };
  for (let y = 2; y < h-2; y++) surface.t[y*w+10] = 4;
  assert.equal(CaveSites.surfaceDistance(surface,[4,5],[15,5],7),null);
  surface.t[8*w+10] = 2;
  assert.equal(CaveSites.surfaceDistance(surface,[4,5],[15,5],7),17);
  const keepFromCrossing = (x,y,nx,ny) => x !== 10 && nx !== 10;
  assert.equal(CaveSites.surfaceDistance(surface,[4,5],[15,5],7,keepFromCrossing),null);
  surface.t[8*w+10] = 6;
  assert.equal(CaveSites.surfaceDistance(surface,[4,5],[15,5],7),17);
  assert.equal(CaveSites.dry(surface,10,8),false);
});
