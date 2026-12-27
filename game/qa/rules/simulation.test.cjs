'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const Levels = require('../../src/character_levels');
const Transaction = require('../../src/world_transaction');
const Markets = require('../../src/regional_markets');
const Farm = require('../../src/farm');
const Navigation = require(sourcePath('navigation'));

// Prefix-stable runs. A failing seed always has the same actions at every depth.
const rounds = process.env.BW_DEEP === '1' ? 512 : 4;
function simulate(name, scenario) {
  test(name + ' (' + rounds + ' seeds)', () => {
    for (let seed = 1; seed <= rounds; seed++) {
      let state = seed * 65537;
      const history = [];
      const random = limit => {
        state = state * 48271 % 2147483647;
        return Math.floor(state * limit / 2147483647);
      };
      const trace = action => {
        history.push(action);
        if (history.length > 5) history.shift();
      };
      try { scenario(random, trace); }
      catch (error) {
        error.message = 'seed ' + seed + ', recent actions ' + JSON.stringify(history) + '\n' + error.message;
        throw error;
      }
    }
  });
}

simulate('XP is credited once across out-of-order delivery, retirement and reload', (random, trace) => {
  let actor = { uid:'traveller', ...Levels.newProgression('warrior') };
  const events = Array.from({ length:14 }, (_, i) => ({
    type: random(4) === 0 ? 'retire-xp-event' : 'award-xp',
    source:'kill', danger:20, stream:'trail', sequence:i+1, actorId:actor.uid
  }));
  const pending = [...events, ...events];
  const seen = new Set();
  let expected = 0;
  while (pending.length) {
    const [action] = pending.splice(random(pending.length), 1);
    trace([action.type, action.sequence]);
    const result = Levels.apply(actor, action);
    if (seen.has(action.sequence)) {
      assert.equal(result.code, 'duplicate-event');
      assert.equal(result.ok, false);
    } else {
      assert.equal(result.ok, true);
      if (action.type === 'award-xp') expected += 12;
      seen.add(action.sequence);
      Object.assign(actor, result.delta);
    }
    if (random(3) === 0) actor = JSON.parse(JSON.stringify(actor));
    assert.equal(actor.progression.xp, expected);
    assert.equal(actor.progression.revision, seen.size);
    assert.equal(Levels.view(actor).level, expected < 52 ? 1 : 2);
  }
  assert.deepEqual(actor.progression.xpReceipts['kill:trail'], { through:14, pending:[] });
});

simulate('staged sales preserve stock and money across owner changes and write failures', (random, trace) => {
  const item = 'crop:oats';
  let live = { bag:{ [item]:80 }, sold:{}, cash:0, market:Markets.fresh() };
  let saved = structuredClone(live);
  const owner = { actor:'miller', world:1, revision:0 };
  let total = 0, bought = 0;
  for (let i = 0; i < 60; i++) {
    if (i % 6 === 0) bought = 0;
    const period = Math.floor(i / 6);
    const offer = { buyer:'mill', product:item, max:5, time:period * 720000,
      base:10, budget:45, group:'grain', calendar:{ season:'spring', day:5 } };
    const quantity = random(4) + 1;
    const fault = ['none','none','none','stale','write','switch'][random(6)];
    trace({ i, quantity, fault });
    const ticket = Transaction.prepare(owner, Markets.quote(live.market, offer), 'sale-' + i);
    if (fault === 'stale') owner.revision++;
    const result = Transaction.commit({
      ticket, owner:() => owner, draft:() => structuredClone(live),
      stage(draft, order) {
        if (fault === 'switch') owner.world++;
        if (!Farm.transfer(draft.bag, draft.sold, item, quantity)) return false;
        if (!Markets.charge(draft.market, offer, quantity, order.terms)) return false;
        draft.cash += order.terms.price * quantity;
      },
      write(draft) {
        if (fault === 'write') throw new Error('synthetic write failure');
        saved = structuredClone(draft);
      },
      install(draft) {
        assert.deepEqual(draft, saved);
        live = draft;
        owner.revision++;
      }
    });
    const expected = fault === 'stale' ? 'stale' : bought + quantity > 4 ? 'rejected'
      : fault === 'switch' ? 'stale' : fault === 'write' ? 'write' : null;
    assert.deepEqual(result, expected ? { ok:false, reason:expected } : { ok:true });
    if (!expected) {
      total += quantity;
      bought += quantity;
    }
    assert.equal(live.bag[item], 80 - total);
    assert.equal(live.sold[item] || 0, total);
    assert.equal(live.cash, total * 11);
    assert.equal(Markets.balance(live.market, 'mill', offer.time, 45).gold, 45 - bought * 11);
    assert.deepEqual(live, saved);
  }
});

// Independent unweighted flood fill for cardinal land paths on a synthetic map.
function shortest(rows) {
  const queue = [[0, 0, 0]];
  const visited = new Set([0]);
  const size = rows.length;
  for (const [x, y, steps] of queue) {
    if (x === size - 1 && y === size - 1) return steps;
    for (const [cx, cy] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) {
      const id = cy * size + cx;
      if (rows[cy]?.[cx] && !visited.has(id)) {
        queue.push([cx,cy,steps+1]);
        visited.add(id);
      }
    }
  }
  return null;
}

simulate('generated obstacle maps match shortest cardinal distance or no route', (random, trace) => {
  const n = 8 + random(48);
  const rows = Array.from({ length:n }, () => Array.from({ length:n }, () => random(100) >= 28));
  rows[0][0] = rows[n-1][n-1] = true;
  const start = [0,0], goal = [n-1,n-1];
  const route = Navigation.create(n, n, (x,y) => rows[y][x]).route(start, goal, [], n*n, {rejectEnclosedGoal:true});
  const expected = shortest(rows);
  trace({ n, expected });
  if (expected === null) return assert.equal(route, null);
  assert.ok(route, 'a traversable map must have a route');
  assert.equal(route.distance, expected);
  assert.equal(route.path.length, expected + 1);
  assert.deepEqual(route.path[0], start);
  assert.deepEqual(route.path.at(-1), goal);
  for (let i = 1; i < route.path.length; i++) {
    const [x, y] = route.path[i], [px, py] = route.path[i-1];
    assert.ok(rows[y][x], 'path crosses obstacle');
    assert.equal(Math.abs(px-x) + Math.abs(py-y), 1);
  }
});
