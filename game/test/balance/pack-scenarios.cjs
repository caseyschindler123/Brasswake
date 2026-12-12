'use strict';

const assert = require('node:assert/strict');
const Dungeons = require('../../src/dungeons.js');
const DungeonDiagonal = require('../../src/dungeon_diagonal.js');
const LiveCombat = require('../../src/live_combat.js');
const Movement = require('../../src/movement.js');
const Progression = require('../../src/progression.js');
const Techniques = require('../../src/techniques.js');
const { runBattle } = require('./engine.cjs');

const profiles = {
  prepared: { hpFraction: 1, wrongRate: .1 },
  restedErrors: { hpFraction: 1, wrongRate: .25 },
  woundedAccurate: { hpFraction: .55, wrongRate: .1 },
  injured: { hpFraction: .55, wrongRate: .25 },
};

const templates = [
  { key: 'tallyport-camp', r: 1, primary: 'r1f0-B-1', add: 'r1f0-B-2', player: [18, 30],
    primaryPatrol: [18, 29], addPatrol: [16, 30] },
  { key: 'tallyport-keeper', r: 1, primary: 'r1f2-keeper', add: 'r1f0-H-2', player: [77, 13], addPatrol: [75, 18] },
  { key: 'brackwater-camp', r: 2, primary: 'r2f0-B-1', add: 'r2f0-I-1', player: [20, 26], addPatrol: [21, 27] },
  { key: 'brackwater-keeper', r: 2, primary: 'r2f2-keeper', add: 'r2f0-D-2', player: [85, 13],
    rangedPlayer: [81, 12], third: 'r2f0-z-1' },
];

function arenaFromLayout(layout) {
  const { w, h, tiles } = layout;
  const opaque = layout.opaque.slice();
  const solid = Uint8Array.from(tiles, tile => Number(tile !== Dungeons.FLOOR && tile !== Dungeons.BRIDGE));
  const occ = new Map();
  const occupied = new Set();
  for (const prop of layout.expedition?.props || []) {
    const [maskX, maskY, kind] = prop;
    if (kind === 'dock_3') solid[(maskY * 4 + 2) * w + maskX * 4 + 2] = 1;
  }
  for (const e of layout.entities) {
    if (['dmon', 'keeper'].includes(e.kind) || e.tutorial) continue;
    const index = e.y * w + e.x;
    occ.set(index, e);
    if (e.kind !== 'dtravel') occupied.add(index);
    if (!['dgate', 'dsecret'].includes(e.kind)) continue;
    for (const [x, y] of e.cells || []) solid[y * w + x] = opaque[y * w + x] = 1;
  }
  const terrain = { w, h, solid, opaque, occ, occupied, separateActors: true };
  if (layout.diagonal) {
    terrain.layout = layout;
    terrain.doors = layout.entities.filter(e => e.kind === 'dtravel');
    terrain.clearStep = (x, y, nx, ny) => DungeonDiagonal.fixtureClear(layout, x, y, nx, ny) &&
      layout.flights.every(stair => DungeonDiagonal.flightClear(stair, [x, y], [nx, ny]));
  }
  return terrain;
}

function retreatRoute(terrain, start, end) {
  const { w, h, solid, occupied } = terrain;
  const blocked = (x, y) => x < 0 || y < 0 || x >= w || y >= h || solid[y * w + x] || occupied.has(y * w + x);
  assert(Movement.clear(...start, blocked) && Movement.clear(...end, blocked), 'Retreat starts or ends on blocked terrain');
  const startIndex = start[1] * w + start[0];
  const endIndex = end[1] * w + end[0];
  const previous = new Int32Array(w * h).fill(-1);
  const queue = [startIndex];
  previous[startIndex] = startIndex;
  for (let cursor = 0; cursor < queue.length && previous[endIndex] === -1; cursor++) {
    const index = queue[cursor], x = index % w, y = Math.floor(index / w);
    for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) {
      const nx = x + dx, ny = y + dy, next = ny * w + nx;
      if (blocked(nx, ny) || previous[next] !== -1) continue;
      if (!Movement.clear(x + dx / 2, y + dy / 2, blocked)) continue;
      if (terrain.clearStep && !terrain.clearStep(x, y, nx, ny)) continue;
      queue.push(next);
      previous[next] = index;
    }
  }
  assert(previous[endIndex] !== -1, 'No route back to the dungeon entrance');
  const path = [];
  for (let index = endIndex; index !== startIndex; index = previous[index]) {
    path.push([index % w, Math.floor(index / w)]);
  }
  return path.reverse();
}

function scenario(template, fitted = false) {
  const { r, player, primaryPatrol, addPatrol } = template;
  const f = Dungeons.get(r).storyFloor;
  assert.equal(f, 0, 'The camp and keeper fixtures use the same entrance floor');
  // The original timings were measured on the previous authored floor plan.
  const layout = fitted ? Dungeons.build(r, f) : Dungeons.previousBuild(r, f);
  const terrain = arenaFromLayout(layout);
  const nativeEnemy = (id, position) => {
    const e = layout.entities.find(entity => entity.id === id);
    assert(e && ['dmon', 'keeper'].includes(e.kind) && !e.tutorial && !e.deepBoss);
    const sp = Dungeons.species[e.species];
    const [x, y] = position || [e.x, e.y];
    const range = e.territoryRange ?? (e.lieutenant || e.kind === 'keeper' ? 2 : 4);
    assert(Math.hypot(x - e.x, y - e.y) <= range, 'Prepared patrol lies beyond its authored roam range');
    assert(!terrain.solid[y * terrain.w + x] && !terrain.occupied.has(y * terrain.w + x));
    if (fitted) assert(terrain.clearStep(x, y, x, y), 'The authored patrol footprint must clear fitted fixtures');
    if (position) {
      const path = retreatRoute(terrain, [e.x, e.y], position);
      assert(path.every(([px, py]) => Math.hypot(px - e.x, py - e.y) <= range));
    }
    return { ...e, x, y, fx: x, fy: y, kind: e.kind === 'keeper' ? 'keeper' : 'mon', floor: f,
      home: [e.x, e.y], agg: e.kind !== 'keeper' && Dungeons.combatProfile(e).hostile, dir: 'l', solid: 1,
      inst: { dungeon: 1, tpl: sp.tpl, art: sp.art || e.species, role: e.role || sp.role, elite: !!e.lieutenant } };
  };
  const primary = nativeEnemy(template.primary, primaryPatrol);
  const add = nativeEnemy(template.add, addPatrol);
  const third = template.third && nativeEnemy(template.third);
  const opaque = (x, y) => x < 0 || y < 0 || x >= terrain.w || y >= terrain.h || terrain.opaque[y * terrain.w + x];
  const exit = layout.entities.find(e => e.kind === 'dtravel' && e.to === -1);
  if (fitted) assert.equal(exit.flight, layout.up);
  else {
    assert.equal(exit.x, layout.entry[0]);
    assert.equal(exit.y + 2, layout.entry[1]);
  }
  function approach(point) {
    const distance = Math.hypot(point[0] - add.x, point[1] - add.y);
    assert(distance > 1 && distance <= LiveCombat.RULES.noticeRange);
    assert(LiveCombat.clearLine(...point, add.x, add.y, opaque), 'Extra attacker must be visible from the pull point');
    const retreatPath = [...retreatRoute(terrain, point, layout.entry)];
    if (fitted) {
      const landing = DungeonDiagonal.arrival(exit.flight);
      assert(terrain.clearStep(...layout.entry, ...landing));
      assert(terrain.clearStep(...landing, ...exit.flight.center));
      assert.notEqual(DungeonDiagonal.flightCrossing(exit.flight, landing, exit.flight.center), null);
      retreatPath.push(landing, exit.flight.center);
    } else retreatPath.push([exit.x, exit.y]);
    if (third) {
      assert(Math.hypot(point[0] - third.x, point[1] - third.y) > LiveCombat.RULES.noticeRange,
        'The third patrol starts outside notice range');
      assert(retreatPath.some(([x,y]) => x === third.x && y === third.y), 'The retreat crosses the authored patrol');
    }
    return { player: point, retreatPath };
  }
  if (fitted) assert(LiveCombat.clearLine(...player, primary.x, primary.y, opaque), 'Primary must be visible from the fitted pull point');
  const contact = approach(player), ranged = template.rangedPlayer && approach(template.rangedPlayer);
  if (ranged) assert(LiveCombat.clearLine(...ranged.player, primary.x, primary.y, opaque), 'Ranged start needs a clear shot');
  return { key: template.key, r, f, dungeon: layout.dungeon, location: layout.name,
    primary, add, third, ...contact, ranged, terrain, exit: exit.id };
}

const scenarios = templates.map(template => scenario(template));
const fittedCamp = scenario({
  key: 'fitted-brackwater-camp', r: 2, primary: 'r2f0-C-1', add: 'r2f0-B-2', player: [13, 19]
}, true);
const reactionSeconds = { fight: Infinity, retreat: 2.75, 'late-retreat': 18 };
const querySeconds = 20;

function runPull(save, route, { profile, extra, response, seed, trace = false, tactics = 'stand',
  manaFraction, opening = 'contact', focus = 'primary', fullRetreat = false, crossingPatrol = false,
  questionSeconds = querySeconds }) {
  const { hpFraction, wrongRate } = profiles[profile];
  const state = structuredClone(save.state);
  if (hpFraction !== 1) state.hp = Math.min(state.hp, Math.round(Progression.maxHp(state) * hpFraction));
  if (manaFraction !== undefined) state.mana = Math.round(Progression.maxMana(state) * manaFraction);
  const reach = Techniques.basic(save.discipline || state.inv.find(item => item.id === state.eq.weapon)?.w || 'swords').range;
  const position = opening === 'normal' && reach >= 4 ? route.ranged : route;
  assert(position, 'Selected route has no ranged opening');
  assert(!crossingPatrol || (extra && fullRetreat && route.third && response !== 'fight'),
    'A third patrol requires a full retreat from the paired encounter');
  return runBattle({
    state, entity: route.primary, seed, trace, start: opening, tactics,
    heal: 'draught', healThreshold: .5, wrongRate, querySeconds: questionSeconds,
    elapsedStartSeconds: save.elapsedSeconds,
    pull: { terrain: route.terrain, player: position.player, retreatPath: position.retreatPath,
      retreatAfter: reactionSeconds[response], add: extra ? route.add : null,
      third: crossingPatrol ? route.third : null, priority: focus === 'add' ? route.add.id : null, fullRetreat },
  });
}

module.exports = { scenarios, fittedCamp, profiles, reactionSeconds, querySeconds, runPull };
