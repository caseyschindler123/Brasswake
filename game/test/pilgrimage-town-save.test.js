const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { TownPosition } = require('../src/regional_save');
const plan = require('../src/pilgrimage_town_plan');
const grounds = require('../src/pilgrimage_competition_grounds');

test('each relocated lot preserves surface offsets, local floors and loot exactly once', () => {
  assert.equal(plan.moves.length, 26);
  for (const [r, x, y, u, v, w, h] of plan.moves) {
    const interior = { v:1, id:'dojo-'+r, r, f:1, x:2, y:1, back:[x+1,y+1] };
    const slot = {
      regionalLayout:1, pos:[x+1,y+1], interior:structuredClone(interior),
      dungeon:{ r, back:[x+2,y+1], x:1, y:2 },
      deathPending:{ r, at:[x+1,y+2] },
      remains:{ x:x+w-2, y:y+h-2, r, loot:{gold:37} },
      surfaceBodies:{ hunter:{ x:x+2, y:y+2, r, until:12345 } }
    };
    TownPosition.migrate(slot);
    assert.equal(slot.regionalLayout, 2);
    assert.deepEqual(slot.pos, [u+1,v+1]);
    assert.deepEqual(slot.interior, {...interior,back:[u+1,v+1]});
    assert.deepEqual(slot.dungeon, {r,back:[u+2,v+1],x:1,y:2});
    assert.deepEqual(slot.deathPending, {r,at:[u+1,v+2]});
    assert.deepEqual(slot.remains, {x:u+w-2,y:v+h-2,r,loot:{gold:37}});
    assert.deepEqual(slot.surfaceBodies.hunter, {x:u+2,y:v+2,r,until:12345});
    const once = structuredClone(slot);
    TownPosition.migrate(slot);
    assert.deepEqual(slot, once);
  }
});

test('an existing building wins over a new stadium or a different building at its old address', () => {
  const slot = {pos:[964,741],remains:{x:970,y:2090},deathPending:{at:[311,1318]}};
  TownPosition.migrate(slot);
  assert.deepEqual(slot.pos, [862,753]);
  assert.deepEqual(slot.remains, {x:969,y:2082});
  assert.deepEqual(slot.deathPending.at, [324,1315]);
});

test('old open ground under a new lot goes to the street and a new stadium goes to its approach', () => {
  const rider = {regionalLayout:1,pos:[1014,2108],horse:{owned:true,mounted:true}};
  TownPosition.migrate(rider);
  assert.deepEqual(rider.pos,[1014,2110]);
  assert.equal(rider.horse.mounted,true);
  for (let r=1;r<=8;r++) {
    const {parcel,approach} = grounds.surveyed(r);
    const pos = [parcel.x,parcel.y];
    const visitor = {regionalLayout:1,pos};
    TownPosition.migrate(visitor);
    assert.deepEqual(visitor.pos, approach);
    const recent = {regionalLayout:2,pos};
    TownPosition.migrate(recent);
    assert.deepEqual(recent.pos,pos);
  }
});

test('private homes and water travel retain their own coordinates', () => {
  const pos = [1020,2074], homes = [{x:1019,y:2073,w:5,h:4}];
  for (const extra of [{}, {interior:{v:1,id:'estate:old',r:1,f:2,x:1,y:1,back:pos}}]) {
    const slot = {regionalLayout:1,pos,...extra};
    const expected = structuredClone(slot);
    TownPosition.migrate(slot, homes);
    assert.deepEqual(slot,{...expected,regionalLayout:2});
  }
  const garden = {regionalLayout:1,pos:[1026,2075]};
  TownPosition.migrate(garden, homes);
  assert.deepEqual(garden.pos,[1026,2075]);
  const boat = {regionalLayout:1,pos,boats:{active:'barge',fleet:[{id:'barge',x:pos[0],y:pos[1]}]}};
  TownPosition.migrate(boat);
  assert.deepEqual(boat.pos,pos);
  assert.deepEqual(boat.boats.fleet,[{id:'barge',x:1020,y:2074}]);
});

test('cold restore uses an open approach or surveyed street while retaining valid outdoor positions', () => {
  const source = fs.readFileSync(path.join(__dirname,'../src/scene_b.js'),'utf8');
  const start = source.indexOf('  function safePosition('), end = source.indexOf('  function enterDungeon(',start);
  assert.ok(start >= 0 && end > start);
  const w = 2176, world = {w,solid:{},seen:{},t:{},occ:new Map(),pilgrimageCells:new Map()};
  const safe = Function('world','WW','WH','landmarkStepClear','pilgrimageGroundCover','TownPosition',
    source.slice(start,end)+'\nreturn safePosition;')(world,w,3264,()=>true,()=>false,TownPosition);
  const pitch = grounds.surveyed(1);
  const id = ([x,y]) => y*w+x;
  const open = p => {world.seen[id(p)] = 1;world.t[id(p)] = 3;};
  open(pitch.approach);
  open(pitch.center);
  const [x,y] = pitch.center;
  open([x-1,y-1]);
  world.pilgrimageCells.set(id(pitch.center),pitch);
  assert.deepEqual(safe(pitch.center,1,false,true),pitch.center);
  world.solid[id(pitch.center)] = 1;
  assert.deepEqual(safe(pitch.center,1,false,true),pitch.approach);
  open([1014,2110]);
  open([1013,2107]);
  assert.deepEqual(safe([1014,2108],1,false,true),[1014,2110]);
  assert.deepEqual(safe([1014,2108],1),[1013,2107]);
});
