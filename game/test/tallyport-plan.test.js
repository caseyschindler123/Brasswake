const test = require('node:test');
const assert = require('node:assert/strict');
const town = require('../src/tallyport_plan');
const geography = require('../src/geography');
const regional = require('../src/regional_town_plans');
const geometry = require('../src/landmark_footprints');
const measured = require('../src/measured_floor');
const steps = [[1,0],[0,1],[-1,0],[0,-1]];
const key = (x,y) => x+','+y;

function* tiles(x,y,w,h) {
  for (let row=y; row<y+h; row++) {
    for (let col=x; col<x+w; col++) yield [col,row];
  }
}

test('18 surveyed lots, 24 measured floors and 26 exact door spans fit the occupied town and harbour', () => {
  const tile=(x,y)=>geography.fromTownSurvey(1,x,y);
  assert.deepEqual(geography.city(1),[...tile(294,909),...tile(346,944)]);
  const expected = [
    [300,922,10,6],[313,923,7,5],[336,923,13,7],[300,935,12,9],[336,952,14,7],
    [325,951,7,7],[336,936,6,4],[349,935,6,5],[314,911,7,5],[300,909,8,7],
    [315,899,12,8],[299,901,5,4],[306,902,5,4],[338,903,5,4],[341,910,5,4],
    [299,953,13,9],[320,970,12,9],[284,989,11,8]
  ];
  assert.deepEqual(town.buildings.map(b=>[b.x,b.y,b.w,b.h]),expected.map(([x,y,w,h])=>[...tile(x,y),w,h]));
  assert.equal(town.buildings.flatMap(b=>b.doors).length,26);
  assert.equal(town.buildings.flatMap(b=>b.levels).length,24);
  const occupied = new Set(), streets = new Set();
  for (const b of town.buildings) {
    for (const [x,y] of tiles(b.x,b.y,b.w,b.h)) {
      assert.ok(!occupied.has(key(x,y)),b.name+' overlaps at '+key(x,y));
      assert.equal(geography.inlandWater(x,y),false,b.name+" intersects the river");
      occupied.add(key(x,y));
    }
  }
  for(const [x,y] of tiles(...tile(335,910),5,4)){
    assert.equal(geography.inlandWater(x,y),false,'former Chandler lot stays dry at '+key(x,y));
    assert.ok(!occupied.has(key(x,y)),'former Chandler lot has no building at '+key(x,y));
  }
  for (const [,x,y,w,h] of town.roads) for (const [col,row] of tiles(x,y,w,h)) streets.add(key(col,row));
  for (const {path} of town.spurs) for (const point of path) streets.add(key(...point));
  for (const point of streets) assert.ok(!occupied.has(point),'Street enters lot at '+point);
  for (const [,x,y] of town.fixtures) streets.delete(key(x,y));
  const queue = [tile(310,931)], reached = new Set([key(...queue[0])]);
  for (let i=0; i<queue.length; i++) for (const [dx,dy] of steps) {
    const x=queue[i][0]+dx, y=queue[i][1]+dy, next=key(x,y);
    if (!streets.has(next) || reached.has(next)) continue;
    reached.add(next);
    queue.push([x,y]);
  }
  for (const [place,x,y] of town.anchors) assert.ok(reached.has(key(x,y)),place);
  for (const b of town.buildings) for (const d of b.doors) {
    for (let i=0; i<d.span; i++) {
      assert.ok(reached.has(key(d.out[0]+(d.side==='S'?i:0),d.out[1]+(d.side==='E'?i:0))),b.name+' '+d.use);
    }
  }
  for (const [x,y] of [[994,2121],[995,2121],[980,2134],[981,2134]]) {
    assert.equal(geography.inlandWater(x,y),false,`grounded riverfront apron at ${x},${y}`);
  }
});

test('the teaching nursery keeps Quay Street and registered entrances open', () => {
  const {nursery}=town;
  const [,shopX,shopY]=town.fixtures.find(([name])=>name==='Town nursery');
  const garden=[...nursery.fence,...nursery.beds.map(({at})=>at),[shopX,shopY],nursery.reid,nursery.stand];
  assert.equal(new Set(garden.map(([x,y])=>key(x,y))).size,garden.length);
  assert.deepEqual(nursery.beds.map(({row})=>row),[1,2,3,1,2,3]);
  const streets=new Set(town.roads.filter(([name])=>name!=='Town square').flatMap(([,x,y,w,h])=>[...tiles(x,y,w,h)].map(([x,y])=>key(x,y))));
  const footpaths=new Set(town.spurs.flatMap(({path})=>path.map(([x,y])=>key(x,y))));
  const [ax,ay,aw,ah,side,offset]=regional.architects[1];
  const [architectX,architectY]=require('../src/pilgrimage_town_plan').destination(1,...geography.fromTownSurvey(1,ax,ay));
  assert.deepEqual([architectX,architectY,side],[982,2116,'south']);
  const architectArea=new Set([...tiles(architectX,architectY,aw,ah),
    [architectX+offset,architectY+ah]].map(([x,y])=>key(x,y)));
  const otherFixtures=new Set(town.fixtures.filter(([name])=>name!=='Town nursery').map(([,x,y])=>key(x,y)));
  for(const [x,y] of garden){
    const point=key(x,y);
    assert.ok(!streets.has(point)&&!footpaths.has(point),'Nursery blocks a street or approach at '+point);
    assert.ok(!otherFixtures.has(point),'Nursery overlaps another town fixture at '+point);
    assert.ok(!architectArea.has(point),'Nursery overlaps the architect parcel or approach at '+point);
    assert.ok(!town.buildings.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h),'Nursery enters a building at '+point);
    assert.equal(geography.inlandWater(x,y),false,'Nursery stays on dry ground at '+point);
  }
  const [,streetX,streetY,streetWidth,streetDepth]=town.roads.find(([name])=>name==='Quay Street');
  assert.equal(shopY,streetY+streetDepth,'The nursery shop sits immediately off Quay Street');
  assert.ok(shopX>=streetX&&shopX<streetX+streetWidth,'Quay Street gives the nursery a public approach');
});

test('the floor register preserves usable room shapes, uniquely adjacent openings and fitted dimensions', () => {
  for (const b of town.buildings) for (const floor of b.levels) {
    const cellRoom = new Map();
    for (const room of floor.rooms) for (const [x,y] of tiles(room.x,room.y,room.w,room.h)) {
      assert.ok(x>=0 && y>=0 && x<b.w && y<b.h && !cellRoom.has(key(x,y)), b.name+' '+room.n);
      cellRoom.set(key(x,y),room);
    }
    if(floor.drum){
      const perimeter=measured.outline(b,floor);
      for(const point of perimeter)assert.ok(geometry.contains(measured.outline(b,b.levels[0]),...point),'upper fits inside lower drum');
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
        if(geometry.contains(perimeter,x+.5,y+.5))
          assert.ok(cellRoom.has(key(x,y)),b.name+' unassigned occupied module');
      }
      assert.ok(cellRoom.size<b.w*b.h);
    }else assert.equal(cellRoom.size,b.w*b.h);
    for (const link of floor.links) {
      assert.equal(cellRoom.get(key(link.x,link.y)),link.b);
      assert.equal(cellRoom.get(key(link.x-Number(link.side==='E'),link.y-Number(link.side==='S'))),link.a);
    }
    const occupied=new Set();
    for (const [name,x,y,w,h] of floor.fit) {
      const room=cellRoom.get(key(x,y));
      assert.ok(room && room.n!=='Open court',name);
      for (const [col,row] of tiles(x,y,w,h)) {
        const cell=key(col,row);
        assert.equal(cellRoom.get(cell),room,b.name+' '+name);
        assert.ok(!occupied.has(cell),b.name+' overlapping furnishings');
        occupied.add(cell);
      }
    }
  }
  const dojo=town.buildings.find(b=>b.id===3);
  assert.deepEqual(dojo.doors.map(d=>[d.side,d.k,d.span]),[['S',6,2],['E',4,1]]);
  assert.deepEqual(dojo.levels[0].fit.find(f=>f[0]==='Equipment rack').slice(1),[10,1,2,1]);
});

test('loading older characters relocates surface coordinates once and preserves their indoor and dungeon coordinates', () => {
  const slot = {pos:[300,925], interior:{r:1,x:2,y:4,back:[300,925]},
    dungeon:{r:1,x:4,y:2,back:[300,925]}, remains:{r:1,x:300,y:925,loot:['deed']},
    deathPending:{r:1,at:[300,925]}};
  town.migrateSlot(slot);
  assert.deepEqual(slot.pos,[302,925]);
  assert.deepEqual(slot.interior,{r:1,x:2,y:4,back:[302,925]});
  assert.deepEqual(slot.dungeon,{r:1,x:4,y:2,back:[302,925]});
  assert.deepEqual(slot.remains,{r:1,x:302,y:925,loot:['deed']});
  assert.deepEqual(slot.deathPending.at,[302,925]);
  const once=structuredClone(slot);
  town.migrateSlot(slot);
  assert.deepEqual(slot,once);
  const away={pos:[640,1020]};
  town.migrateSlot(away);
  assert.deepEqual(away.pos,[640,1020]);
});

test('riverfront setbacks preserve local room coordinates and move older exterior points once', () => {
  const tile = (x, y) => geography.fromTownSurvey(1, x, y);
  const slot = {
    tallyportLayout: 1,
    pos: tile(323, 951),
    interior: { x: 2, y: 4, back: tile(330, 953) },
    dungeon: { x: 4, y: 2, back: tile(333, 937) },
    remains: { x: tile(334, 938)[0], y: tile(334, 938)[1], loot: ['deed'] },
    deathPending: { r: 1, at: tile(322, 951) },
  };
  town.migrateSlot(slot,true);
  assert.equal(slot.tallyportLayout, town.layoutRevision);
  assert.deepEqual(slot.pos, tile(325, 953));
  assert.deepEqual(slot.interior, { x: 2, y: 4, back: tile(332, 955) });
  assert.deepEqual(slot.dungeon, { x: 4, y: 2, back: tile(334, 939) });
  assert.deepEqual([slot.remains.x, slot.remains.y], tile(335, 940));
  assert.deepEqual(slot.remains.loot, ['deed']);
  assert.deepEqual(slot.deathPending.at, tile(322, 951));
  const once = structuredClone(slot);
  town.migrateSlot(slot,true);
  assert.deepEqual(slot, once);

  const preExpansion = { tallyportLayout: 1, pos: [323, 951] };
  town.migrateSlot(preExpansion);
  assert.deepEqual(preExpansion.pos, [325, 953]);
  const sameNumbersInExpandedWorld = { tallyportLayout:1, pos:[323, 951] };
  town.migrateSlot(sameNumbersInExpandedWorld,true);
  assert.deepEqual(sameNumbersInExpandedWorld.pos,[323,951]);
});
