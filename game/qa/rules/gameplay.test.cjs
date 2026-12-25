'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Levels = require('../../src/character_levels');
const Battle = require('../../src/battle_rules');
const Combat = require('../../src/live_combat');
const Dungeon = require('../../src/dungeon_progress');
const Story = require('../../src/ilva_story');
const Transitions = require('../../src/world_transitions');
const Farm = require('../../src/farm');
const Markets = require('../../src/regional_markets');
const Calendar = require('../../src/world_calendar');
const Cast = require('../../src/fishing_cast');
const Find = require('../../src/fishing_rewards');
const Navigation = require('../../src/navigation');
const Movement = require('../../src/movement');

test('starting characters, level thresholds, capped XP and story rewards', () => {
  for (const preset of ['warrior', 'thief', 'mage', 'crafter']) {
    const player = { uid: 'a', ...Levels.newProgression(preset) };
    assert.equal(Levels.view(player).level, 1);
    for (const [xp, level] of [[51,1],[52,2],[178,2],[179,3],[92999,49],[93000,50]]) {
      player.progression.xp = xp;
      assert.equal(Levels.view(player).level, level);
    }
    player.progression.xp = 92999;
    const award = { type:'award-xp', actorId:'a', source:'story', isMain:true, milestone:1 };
    assert.equal(Levels.apply(player, { ...award, actorId:'b' }).code, 'wrong-actor');
    const result = Levels.apply(player, award);
    assert.equal(result.receipt.acceptedXp, 1);
    assert.ok(result.receipt.overflowXp > 0);
    assert.equal(player.progression.xp, 92999);
    Object.assign(player, result.delta);
    assert.equal(player.progression.xp, 93000);
    assert.equal(Levels.apply(player, award).code, 'duplicate-event');
  }
});

test('skill spending binds the quote to player, world, inventory and requested effect', () => {
  const player = { uid:'a', ...Levels.newProgression('warrior') };
  const context = { actorId:'a', worldId:1, inventoryRevision:2 };
  const request = { type:'allocate', context, skills:{ swords:2 } };
  assert.equal(Levels.quote(player, request).code, 'insufficient-points');
  player.progression.xp = 52;
  const { quoteToken } = Levels.quote(player, request);
  const operation = { ...request, quoteToken };
  for (const change of [{ worldId:2 }, { inventoryRevision:3 }]) {
    assert.equal(Levels.apply(player, { ...operation, context:{ ...context, ...change } }).code, 'stale-quote');
  }
  assert.equal(Levels.apply(player, { ...operation, skills:{ swords:1 } }).code, 'stale-quote');
  assert.equal(Levels.apply(player, { ...operation, context:{ ...context, actorId:'b' } }).code, 'wrong-actor');
  const applied = Levels.apply(player, operation);
  assert.equal(player.sk.swords, 40);
  Object.assign(player, applied.delta);
  assert.equal(player.sk.swords, 42);
  assert.equal(Levels.view(player).skill.unspent, 6);
  assert.equal(Levels.apply(player, operation).code, 'stale-quote');
});

test('SQL bonuses expire after five committed attacks or changing circles', () => {
  const sequence = Combat.basicSequence();
  Combat.bindSequence(sequence, 1);
  Combat.fillSequence(sequence, 25);
  assert.deepEqual(Array.from({ length:6 }, () => Combat.commitBasic(sequence)), [25,25,25,25,25,0]);
  Combat.fillSequence(sequence, 25);
  Combat.bindSequence(sequence, 2);
  assert.equal(Combat.commitBasic(sequence), 0);
  const grades = ['wrong', 'partial', 'close', 'correct'];
  assert.deepEqual(grades.map(g => Battle.gradedOdds(50, 50, g, .75).p), [3,20,30,50]);
  assert.equal(Battle.rankAccuracy(0, 100, 1), 50);
  assert.equal(Battle.rankAccuracy(0, 100, 2), 0);
  assert.equal(Battle.intent({role:'brute'}, 0).swings, 0);
  assert.equal(Battle.intent({role:'brute'}, 1).id, 'crushing-blow');
});

test('paused combat never spends recovery time and moving only slows certain weapons', () => {
  for (const [weapon, remaining] of [['swords',2], ['magery',1], ['archery',1.65]]) {
    const state = Combat.recovery(2, weapon);
    Combat.advanceRecovery(state, 60, false, true);
    assert.equal(state.remaining, 2);
    Combat.advanceRecovery(state, 1, true);
    assert.equal(state.remaining, remaining);
    Combat.advanceRecovery(state, 3, false);
    assert.equal(state.remaining, 0);
  }
});

test('dungeon requires seals and boss, grants one claim per day and remembers the story keeper', () => {
  const player = {};
  const run = Dungeon.ensure(player, 1, 4);
  const lieutenant = { id:'turnkey', lieutenant:true, floor:0 };
  assert.equal(Dungeon.defeat(run, lieutenant, 100), true);
  assert.equal(Dungeon.defeat(run, lieutenant, 101), false);
  assert.equal(Dungeon.canVault(run, 2), false);
  assert.equal(Dungeon.defeat(run, { id:'keeper', kind:'keeper', deepBoss:true, storyKeeper:true }, 110), true);
  assert.equal(Dungeon.canVault(run, 2), true);
  assert.equal(Dungeon.canVault(run, 3), false);
  assert.equal(Dungeon.claim(run, 'vault'), true);
  assert.equal(Dungeon.claim(Dungeon.ensure(player, 1, 4), 'vault'), false);
  const tomorrow = Dungeon.ensure(player, 1, 5);
  assert.equal(Dungeon.canVault(tomorrow, 2), false);
  assert.equal(tomorrow.storyKeeper, true);
  assert.equal(Dungeon.alive(tomorrow, lieutenant, 100 + Dungeon.IMPORTANT_RESPAWN), true);
});

test('farm sowing, crop care and harvest cannot spend a seed twice', () => {
  const farm = Farm.create(), bag = { 'seed:oats':2 }, plot = { soil:'tilled' };
  farm.gold = 2;
  assert.equal(Farm.sow(farm, plot, bag, 'oats', 100), true);
  assert.equal(Farm.sow(farm, plot, bag, 'oats', 100), false);
  assert.equal(farm.gold, 1);
  assert.deepEqual(bag, { 'seed:oats':1 });
  assert.equal(Farm.tend(plot.crop, 'gardener'), true);
  assert.equal(Farm.tend(plot.crop, 'gardener'), false);
  assert.deepEqual(Farm.harvest('oats', 1, .2), { seeds:2, samples:3, hit:0 });
  assert.equal(Farm.harvest('oats', .5, .2).samples, 0);
});

test('season and productive-time changes invalidate old offers and preserve buyer budgets', () => {
  const state = Markets.fresh();
  const offer = { buyer:'mill', product:'crop:oats', time:0, budget:45, max:5,
    base:10, group:'grain', calendar:{ season:'spring', day:5 } };
  const quote = Markets.quote(state, offer);
  assert.equal(quote.price, 11);
  assert.equal(quote.max, 4);
  const winter = { ...offer, calendar:{ season:'winter', day:5 } };
  const later = { ...offer, time:720000 };
  for (const other of [winter, later, { ...offer, buyer:'bakery' }]) {
    assert.equal(Markets.charge(state, other, 1, quote), false);
  }
  assert.deepEqual(state.buyers, {});
  assert.equal(Markets.charge(state, offer, 4, quote), true);
  assert.equal(Markets.charge(state, offer, 1, quote), false);
  assert.equal(Markets.balance(state, 'mill', 719999, 45).gold, 1);
  assert.equal(Markets.balance(state, 'mill', 720000, 45).gold, 45);
});

test('sleep cannot be replayed or repay itself, and ten played days change the season', () => {
  const calendar = Calendar.fresh(37);
  const preview = Calendar.sleepPreview(calendar, 'night');
  assert.equal(Calendar.sleepCommit(calendar, preview), true);
  assert.equal(Calendar.sleepCommit(calendar, preview), false);
  assert.equal(Calendar.snapshot(calendar).phase, 'night');
  const debt = calendar.sleepDebtMs;
  Calendar.advance(calendar, Calendar.DAY, 0);
  assert.equal(calendar.sleepDebtMs, debt);
  assert.equal(Calendar.sleepPreview(calendar, 'dawn').ok, false);
  for (let i = 1; i < 10; i++) Calendar.advance(calendar, Calendar.DAY, Calendar.DAY);
  assert.equal(Calendar.snapshot(calendar).season, 'summer');
  assert.equal(Calendar.sleepPreview(calendar, 'dawn').ok, true);
});

test('only a landed, kept catch can use its reserved find', () => {
  assert.equal(Cast.hookChance(100, 0, Cast.SWEEP), 0);
  assert.ok(Cast.hookChance(100, 0, Cast.SWEEP / 2) > .9);
  const candidate = { id:'fish-harbor-sprat', kind:'bite', find:Find.reserve(() => 0) };
  const cast = { status:'landed', id:'angler:cast:1', skill:10, candidate, context:{region:1} };
  const receipt = { kept:true, rareRigAwarded:false, collectorOpportunity:false };
  const loot = Find.select(cast, receipt);
  assert.equal(loot.kind, 'coins');
  assert.equal(loot.count, 1);
  assert.deepEqual(Find.select(structuredClone(cast), receipt), loot);
  assert.equal(Find.select({ ...cast, status:'lost' }, receipt), null);
  assert.equal(Find.select(cast, { ...receipt, kept:false }), null);
  assert.equal(Find.select(cast, { ...receipt, collectorOpportunity:true }), null);
});

test('route ends at ferry boarding and neither walking nor diagonal paths bypass walls', () => {
  const island = Navigation.create(5, 3, x => x !== 2);
  assert.equal(island.route([0,1], [4,1]), null);
  const ferry = { id:'crossing', from:[1,1], to:[3,1] };
  assert.deepEqual(island.route([0,1], [4,1], [ferry]), {
    path:[[0,1],[1,1]], distance:3, boarding:{route:'crossing', side:'from'}
  });
  const corner = Navigation.create(2, 2, (x, y) => x === y, null, { diagonal:true });
  assert.equal(corner.route([0,0], [1,1]), null);
  const actor = { x:0, y:1, fx:0, fy:1 }, visits = [];
  Movement.advanceOnFoot(actor, 1, 0, 8, x => x === 2, x => visits.push(x));
  assert.deepEqual(visits, [1]);
  assert.ok(actor.fx > 1 && actor.fx + Movement.radius < 1.5);
});

test('the main story needs every trial and distinct memories before one irreversible choice', () => {
  const hero = { letter:true, boss:{} };
  assert.equal(Story.stage(hero), 'archive');
  assert.equal(Story.claim(hero, 8, false), false);
  assert.equal(Story.claim(hero, 8, true), true);
  assert.equal(Story.claim(hero, 8, true), false);
  for (let region = 1; region <= 8; region++) {
    assert.equal(Story.stage(hero), 'trials');
    hero.boss[region] = 1;
  }
  assert.equal(Story.stage(hero), 'work');
  for (const region of [3,5,3]) Story.observe(hero, region, true);
  assert.equal(Story.observe(hero, 7, false), false);
  assert.equal(Story.choose(hero, 'stay', true), false);
  assert.equal(Story.observe(hero, 7, true), true);
  assert.deepEqual(Story.memories(hero), [3,5,7]);
  assert.equal(Story.choose(hero, 'stay', false), false);
  assert.equal(Story.choose(hero, 'home', true), true);
  assert.equal(Story.choose(hero, 'stay', true), false);
  assert.equal(hero.ending, 'home');
  assert.equal(Story.stage(hero), 'complete');
});

test('overlapping world event sources process a crossed boundary only once', () => {
  const world = { calendar:Calendar.fresh(1) };
  const at = world.calendar.elapsedMs;
  const sources = [
    () => [{id:'late',atMs:at+20}, {id:'early',atMs:at+1}],
    () => [{id:'early',atMs:at+1}, {id:'past',atMs:at}, {id:'future',atMs:at+21}]
  ];
  const events = Transitions.between(world, at, at+20, sources);
  const log = [];
  assert.equal(Transitions.stage(world, events, (w, e) => log.push([e.id,w.calendar.elapsedMs])), true);
  assert.deepEqual(log, [['early',at+1],['late',at+20]]);
  assert.deepEqual(Transitions.between(world, at, at+20, sources), []);
});
