'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../../src/dungeons');
const Progress = require('../../src/dungeon_progress');
const Estates = require('../../src/estates');
const Services = require(sourcePath('world_services'));
const Adventurers = require('../../src/adventurers');
const World = require('../../src/world');

test('generated orders refer to actual customers and line items', () => {
  const { orders, customers, items, order_lines } = World.generate();
  const people = new Set(customers.map(row => row[0]));
  const catalog = new Set(items.map(row => row[0]));
  const ids = new Set(orders.map(row => row[0]));
  assert.equal(ids.size, orders.length);
  assert.ok(ids.size >= 300);
  for (const [id, customer] of orders) assert.ok(people.has(customer), 'order ' + id);
  const lines = new Set();
  for (const [order, line, item, quantity, price, discount] of order_lines) {
    assert.ok(ids.has(order) && catalog.has(item), 'order ' + order + ' item ' + item);
    assert.ok(quantity > 0 && price >= 0 && discount >= 0 && discount <= 1);
    lines.add(order + ':' + line);
  }
  assert.equal(lines.size, order_lines.length);
  assert.deepEqual(new Set(order_lines.map(row => row[0])), ids);
});

test('eight regions receive distinct, stable adventurers with valid resources', () => {
  const names = new Set(), regions = new Set();
  for (let id = 0; id < Adventurers.count; id++) {
    const actor = Adventurers.fresh(id, 2718);
    const look = Adventurers.describe(actor);
    assert.deepEqual(Adventurers.fresh(id, 2718), actor);
    assert.equal(actor.id, id);
    assert.equal(look.region, actor.region);
    assert.ok(look.skill >= 30 && look.skill <= 120);
    assert.ok(actor.hp > 0 && (look.mage ? actor.mana > 0 : actor.mana === 0));
    names.add(look.name);
    regions.add(actor.region);
  }
  assert.equal(names.size, Adventurers.count);
  assert.deepEqual([...regions], [1,2,3,4,5,6,7,8]);
});

// Static topology only. The real-time controller and combat are exercised separately.
function area(map, closed) {
  const {w,h,tiles,entry} = map;
  const id = (x,y) => Math.round(y)*w + Math.round(x);
  const blocked = new Set(closed.flatMap(e => (e.cells || [[e.x,e.y]]).map(pair => id(...pair))));
  const queue = [entry.map(Math.round)];
  const seen = new Set([id(...entry)]);
  for (const [x,y] of queue) for (const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) {
    const index = id(nx,ny);
    if (nx<0 || nx>=w || ny<0 || ny>=h || seen.has(index) || blocked.has(index) || [D.WALL,D.WATER].includes(tiles[index])) continue;
    seen.add(index);
    queue.push([nx,ny]);
  }
  return (x,y) => seen.has(id(x,y));
}

test('each dungeon control is accessible before opening its gate and stairs lead back', t => {
  let floors = 0;
  for (let r = 1; r <= 8; r++) {
    const count = D.get(r).floors.length;
    assert.ok(count >= 4);
    const run = Progress.ensure({}, r, 1);
    const maps = Array.from({length:count}, (_, f) => D.build(r, f));
    const open = maps.map(map => area(map, []));
    for (const [f, map] of maps.entries()) {
      floors++;
      const label = 'region ' + r + ' floor ' + f;
      const gates = map.entities.filter(e => e.kind === 'dgate');
      assert.ok(gates.length, label);
      const closed = area(map, gates);
      for (const gate of gates) {
        const control = map.entities.find(e => e.kind === 'dlever' && e.target === gate.id);
        assert.ok(control && closed(control.x, control.y), label + ' ' + gate.id);
      }
      const stairs = map.entities.filter(e => e.kind === 'dtravel');
      const destinations = f === count-1 ? [f-1] : [f-1, f+1];
      assert.deepEqual(stairs.map(e => e.to).sort((a,b)=>a-b), destinations, label);
      for (const stair of stairs) {
        assert.ok(open[f](stair.x,stair.y), stair.id);
        if (stair.to >= 0) assert.ok(open[stair.to](...stair.arrival), stair.id + ' arrival');
      }
      const boss = map.entities.find(e => f === count-1 ? e.deepBoss : e.lieutenant);
      assert.ok(boss && open[f](boss.x,boss.y), label + ' boss');
      assert.equal(Progress.defeat(run, { ...boss, floor:f }, 1000 + f), true);
    }
    assert.ok(Progress.canVault(run, count), 'region ' + r + ' vault');
  }
  t.diagnostic(floors + ' dungeon floors');
});

test('estate prices, foundation limits and furnished interior access agree across towns', () => {
  const price = { cottage:4000, homestead:14000, 'great-house':32000, manor:60000, castle:150000 };
  assert.equal(Services.deedPrice(4000, 1.25), 5000);
  assert.equal(Services.deedPrice(4000, 1.001), 4000);
  assert.ok(Estates.catalog.length >= 33);
  for (const plan of Estates.catalog) {
    const {id, w, h} = plan;
    assert.equal(plan.price, price[plan.tier], id);
    const house = { blueprint:id, x:2, y:2, w, h };
    assert.equal(Estates.validHome(house, 32, 32), true, id);
    assert.equal(Estates.validHome({ ...house, x:32-w }, 32, 32), false, id);
    assert.equal(Estates.validHome({ ...house, stalls:[{ id:'stall', x:10, y:29 }] }, 32, 32), false, id);
    if (plan.tier === 'castle') continue; // Castles use a separate authored floor.
    for (let floor=0; floor<plan.floors; floor++) {
      const center = Math.floor(w/2);
      const layout = Estates.roomLayout(plan, w, h, floor, [[center,1]], [[1,1]]);
      const tiles = layout.flatMap((row,y) => Array.from(row, (cell,x) =>
        cell === '#' || x===0 || x===w-1 || y===0 || y===h-1 || (x===1 && y===1) ? D.WALL : D.FLOOR));
      const reachable = area({w,h,tiles,entry:[center,h-2]}, []);
      assert.ok(reachable(center,1), id + ' stairs');
      assert.ok(reachable(2,1) || reachable(1,2), id + ' furniture');
      tiles.forEach((tile,i) => {
        if (tile === D.FLOOR) assert.ok(reachable(i%w, Math.floor(i/w)), id + ' trapped cell ' + i);
      });
    }
  }
});

test('only a four by three homestead fits the short rural parcel', () => {
  const Buildings=require(sourcePath('buildings'));
  const lot={id:'cabin',w:4,h:3};
  assert.throws(()=>Buildings.compile(lot),RangeError);
  assert.throws(()=>Buildings.compile({...lot,homestead:true,h:2}),RangeError);
  assert.throws(()=>Buildings.compile({...lot,homestead:true,w:5}),RangeError);
  const room=Buildings.compile({...lot,homestead:true});
  assert.equal(room.doors.length,1);
  assert.deepEqual(room.doors[0].outside,{x:2,y:3});
  assert.deepEqual(room.doors[0].inside,{x:2,y:1});
  assert.equal(Buildings.walkable(room,2,1),true);
  assert.equal(Buildings.walkable(room,2,0),false);
});

test('continuous movement respects a furnished entry, solid walls and a newly occupied cell', () => {
  const Buildings = require(sourcePath('buildings'));
  const Movement = require(sourcePath('movement'));
  const Interaction = require(sourcePath('interaction_rules'));
  const plan = Buildings.compile({id:'test-house',w:7,h:6});
  const occupant = new Map([[2*7+3,{kind:'desk'}]]);
  const blocked = (x,y) => Buildings.contains(plan,x,y) &&
    (!Buildings.walkable(plan,x,y) || occupant.has(7*y+x));
  const walk = x => {
    const actor = {x,y:6,fx:x,fy:6};
    Movement.advanceOnFoot(actor,0,-1,5,blocked);
    return actor;
  };
  assert.equal(walk(2).y,6);
  const actor = walk(3);
  assert.equal(actor.y,3);
  assert.ok(actor.fy-Movement.radius>2.5);
  const map = {w:7,h:7,solid:[],occ:occupant};
  const chest = {kind:'chest',fx:4,fy:2};
  assert.equal(Interaction.distance(actor,chest,map,null,1.75),Infinity);
  occupant.clear();
  assert.ok(Interaction.distance(actor,chest,map,null,1.75)<1.75);
  // NPC reserves a tile the player already overlaps. The exit must remain open.
  occupant.set(2*7+3,{kind:'npc'});
  actor.fy = 2.6;
  assert.equal(Movement.advanceOnFoot(actor,0,-1,.5,blocked),0);
  assert.ok(Movement.advanceOnFoot(actor,0,1,.5,blocked)>.49);
  assert.ok(actor.fy>3);
});

test('mountain art stays behind a road across the entire projected frontage', () => {
  const Terrain = require(sourcePath('mountain_terrain'));
  const cells = [];
  for (let x=10;x<=14;x++) for (let y=10;y<=14;y++) cells.push(y*32+x);
  const shape = Terrain.contact(cells,32);
  const original = Terrain.fitCrest(shape,32,300,()=>null);
  assert.ok(original.top < -100);
  for (const raised of [0,16,32]) {
    const fit = Terrain.fitCrest(shape,32,300,(x,y)=>x+y===17 ? raised : null);
    // Road lower edge is one 16px half-tile above the back of the mountain.
    assert.ok(fit && fit.top > -16-raised);
    assert.ok(fit.width>0 && fit.height>0 && fit.top>original.top);
  }
});

test('a paid cottage keeps its deed, chest and recovery assets through normalization', () => {
  const Worlds = require('../../src/character_worlds');
  const Farm = require('../../src/farm');
  const account = Worlds.fresh();
  Worlds.select(account,1);
  const world = account.worlds[1];
  world.slots[0] = { uid:'anne', deeds:[{uid:'deed',blueprint:'1-cottage'}] };
  world.cur = world.main = 0;
  world.homes = [{id:'house',x:20,y:20,w:5,h:5,blueprint:'1-cottage',chest:[{id:'pole'}]}];
  world.householdRecovery = [{id:'loose-chair',owner:'anne'}];
  world.farm = Farm.create();
  world.farm.gold = 101;
  assert.ok(Farm.claimTile(world.farm,'house','2,3'));
  assert.ok(Farm.sow(world.farm,world.farm.parcels.house.tiles['2,3'],{'seed:oats':1},'oats',100));
  delete world.estateVersion;
  const loaded = Worlds.normalize(JSON.parse(JSON.stringify(account)));
  const restored = loaded.worlds[1];
  Estates.preservePaidEstates(restored);
  assert.deepEqual(restored.homes,world.homes);
  assert.deepEqual(restored.householdRecovery,world.householdRecovery);
  assert.deepEqual(restored.slots[0].deeds,world.slots[0].deeds);
  assert.equal(restored.farm.parcels.house.tiles['2,3'].crop.id,'oats');
  assert.deepEqual(loaded.worlds[0].homes,[]);
});

test('only a public farm supplier receives a service marker', () => {
  const places = require('../../src/world/service_places');
  assert.equal(places.typeFor({slot:'farm',homesteadId:'h5-2'}),null);
  assert.equal(places.typeFor({slot:'farm'}),'farm');
});
