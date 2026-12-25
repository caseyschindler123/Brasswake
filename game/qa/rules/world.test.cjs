'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../../src/dungeons');
const Progress = require('../../src/dungeon_progress');
const Estates = require('../../src/estates');
const Services = require('../../src/world_services');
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
