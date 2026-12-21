'use strict';

const assert = require('node:assert/strict');
const Catalog = require('../../src/fishing_catalog');
const Cast = require('../../src/fishing_cast');
const Records = require('../../src/fishing_records');
const {gradedOdds} = require('../../src/battle_rules');
const {Levels, random, farmAward, invest} = require('./progression-release-support.cjs');
const {recorder} = require('./seasons-native-ledger.cjs');
const {studyClock, nativeGrader} = require('./seasons-play-clock.cjs');
const {existsSync} = require('node:fs');
const {join} = require('node:path');
const route = require('./fishing-progression-route-fixture.json');

function fishingCase(input, runtime) {
  const {region = 1, sessionMinutes = 30, querySeconds = 20, wrongRate = .1, season = 'spring'} = input.policy.config ?? {};
  const sites = route.shore[region]?.filter(([key, habitat, , , availability]) => key !== 'f1-pier' && availability > 0 &&
    (!runtime || Catalog.habitats[habitat]?.salinity === 'salt'));
  assert(sites?.length && Number.isSafeInteger(sessionMinutes) && sessionMinutes > 0 && sessionMinutes <= 70 * 60);
  assert(Number.isFinite(querySeconds) && querySeconds > 0 && wrongRate >= 0 && wrongRate < 1);
  const actor = {uid: 'study-angler', gold: 30, inv: [], eq: {}, fishlog: {}, bank: {gold: 0},
    ...Levels.newProgression('crafter')};
  const world = {};
  const {Supply, Markets, grade, Learning} = runtime ?? {};
  const calendar = studyClock(input.seed, season, !!Supply);
  if (Supply) {
    Supply.migrateActor(world, actor, '2026-12-20');
    world.regionalMarkets = Markets.fresh();
  }
  const rng = random(input.seed);
  const sql = random(input.seed ^ 0x7adb);
  const trace = recorder('native-shore-cast-and-sale-archived-approaches');
  trace.open(actor);
  let clock = 0, oldDay = -1, attempts = new Map(), sequence = 0;
  const now = () => 1_000_000 + clock;
  const horizon = sessionMinutes * 60000;
  let activeMarketMs = 0, cellSequence = 0;
  function spend(ms, active = false, walking = false) {
    calendar.advance(ms, walking, (segment, before) => {
      clock += segment;
      if (walking) {
        Supply?.advance(world, actor, segment);
        activeMarketMs += segment;
      }
      trace.clock(clock / 1000, active, false, before?.season);
    });
  }
  while (clock < horizon) {
    const day = Math.floor(clock / 86_400_000);
    if (day !== oldDay) {
      attempts = new Map();
      oldDay = day;
    }
    const date = new Date(Date.UTC(2026, 11, 20 + day)).toISOString().slice(0, 10);
    const option = sites.findIndex(([key]) => Supply ? Supply.left(world, actor, key, date) > 0 : (attempts.get(key) ?? 0) < 4);
    if (option < 0) {
      trace.outcome('quota-exhausted', 1);
      // Another route search spends foreground movement. Standing idle does not replenish supply.
      if (Supply) spend(Math.min(horizon - clock, 60000), false, true);
      else spend(Math.min(horizon, (day + 1) * 86_400_000) - clock);
      continue;
    }
    const [key, profile, depth, approach, availability] = sites[option];
    if (clock + 2 * approach * 1000 + Cast.WAIT + Cast.SWEEP + querySeconds * 1000 + Cast.REEL > horizon) {
      spend(horizon - clock);
      break;
    }
    const skill = actor.sk.fishing || 0;
    const openClock = clock;
    spend(approach * 1000, false, true);
    const local = calendar.snapshot();
    const context = {profile, depth, region, access: 'shore', bodyId: key, saleWater: key, fid: key,
      skill, tackle: 'plain', time: local?.fraction ?? (openClock / 360000 % 1 + .25) % 1,
      ...(Supply && {calendar: local, productiveSupply: true})};
    if (!Supply) attempts.set(key, (attempts.get(key) ?? 0) + 1);
    trace.outcome('site-visits', 1);
    if (rng() > availability) {
      spend(approach * 1000, false, true);
      continue;
    }
    const possible = Catalog.candidate(context, {species: rng(), legendary: rng()});
    const row = possible && !possible.privateCatch && !possible.denominator ? possible : null;
    const kind = rng() < Catalog.lossChance('plain', skill) ? 'break'
      : row && rng() < Catalog.biteChance(context) ? 'bite' : 'quiet';
    const candidate = {kind, tackle: 'plain', day: date};
    if (row && kind === 'bite') {
      Object.assign(candidate, {id: row.id, massMg: Catalog.massMg(row.id, 'plain', [rng(), rng(), rng()]), collectorOffer: false});
      candidate.market = {version: 2,
        ordinaryGross: Catalog.firstSaleQuote(row.id, candidate.massMg, skill, key, 2, null, !!Supply)};
    }
    const cell = [Supply ? 2 * (++cellSequence % 24000) : option * 16 + 2 * attempts.get(key), 2];
    const cast = Cast.reserve(actor, 0, {
      target: {x: cell[0], y: cell[1]}, patch: {id: 'public-fixture', cell, expires: now() + 54_000},
      candidate, context, skill, difficulty: row?.difficulty ?? 0, draw: rng()
    }, now(), world);
    assert(cast, 'Legacy shore fixture rejected by native reservation');
    if (Supply) assert(Supply.spend(world, actor, key, date), 'Productive cast slot refused at commitment');
    trace.outcome('casts', 1);
    if (local) trace.outcome('casts-' + local.season + '-' + local.phase, 1);
    spend(Cast.WAIT, true);
    if (kind === 'bite') {
      assert(Cast.activate(actor, 0, cast.id, now()));
      trace.outcome('bites', 1);
      if (local) trace.outcome('bites-' + local.season + '-' + local.phase, 1);
      spend(Math.floor(Cast.SWEEP / 2), true);
    }
    const hook = Cast.resolve(actor, 0, cast.id, {elapsed: Math.floor(Cast.SWEEP / 2), now: now()});
    assert(hook, 'Native hook did not resolve');
    if (hook.status === 'break') {
      assert(Records.lose(actor, 0, 'plain') && Records.retie(actor, 0));
    } else if (hook.status === 'hooked') {
      trace.outcome('hooks', 1);
      spend(Math.round(querySeconds * 1000), true);
      const correct = sql() >= wrongRate;
      let verdict = {grade: correct ? 'correct' : 'wrong', quality: Number(correct)};
      if (grade) {
        const task = Learning.next(Learning.fresh(), {circle: row.sqlCircle, beginnerCreature: row.sqlCircle === 0,
          exactCircle: true, seed: Math.floor(rng() * 4294967296)});
        assert(task?.sql, 'No native landing SQL for public catch');
        verdict = grade(task, correct ? task.sql : 'SELECT NULL AS study_miss');
        if (verdict.err?.startsWith('Internal:')) throw Error('Native landing SQL target failed');
        trace.outcome('sql-accepted', Number(verdict.ok === true));
      }
      const landed = rng() * 100 < gradedOdds(skill, grade ? Math.min(100, (Math.max(1, row.sqlCircle) - 1) * 12 + 8) : row.difficulty,
        verdict.grade, verdict.share).p;
      assert(Cast.land(actor, 0, cast.id, {landed, now: now(), quality: verdict.quality ?? 0}));
      spend(Cast.REEL, true);
      if (landed) {
        const caught = Records.recordTimed(actor, 0, cast.id, 'keep');
        assert(caught?.catchId, 'Native landing did not create a held catch');
        trace.outcome('landings', 1);
        if (local) trace.outcome('landings-' + local.season + '-' + local.phase, 1);
        const award = farmAward(actor, 'fishing-work', ++sequence, {activity: 'fish', tier: Catalog.rewardTier(region, skill)});
        trace.outcome('accepted-xp', award.acceptedXp);
        invest(actor, [['fishing', 100]]);
        trace.levels(Levels.view(actor).level);
        spend(approach * 1000, false, true);
        const known = Records.stock(actor, 0).find(item => item.catchId === caught.catchId);
        const base = Records.saleQuote(actor, 0, known);
        let market;
        if (Markets && known?.timed && !known.consignment) {
          const options = {buyer: 'fish-market:' + region, product: known.id, time: activeMarketMs,
            budget: Records.buyerBudget?.(region) ?? 360 + 30 * region, max: 12, base: base.gross - base.collectorBonus,
            group: 'fish', calendar: calendar.snapshot()};
          market = Markets.quote(world.regionalMarkets, options);
          if (!Markets.charge(world.regionalMarkets, options, 1, market)) {
            trace.outcome('buyer-refusals', 1);
            continue;
          }
        }
        const sale = Records.sell(actor, 0, caught.catchId, base?.revision, market?.price);
        assert(sale, 'Native collected catch did not settle at buyer');
        trace.gold('sale', 'purse', sale.gold, calendar.snapshot()?.season);
        trace.outcome('sales', 1);
        continue;
      }
    }
    spend(approach * 1000, false, true);
  }
  trace.close(actor);
  return {...trace.result('completed'), diagnostics: {finalLevel: Levels.view(actor).level,
    finalRank: actor.sk.fishing || 0, endingSeason: calendar.snapshot()?.season,
    retainedCatchCount: Records.stock(actor, 0).length, activeMarketMs}};
}

async function specialistFishing(input, modules) {
  const grade = await nativeGrader(modules);
  const Learning = require('../../src/learning');
  const root = join(__dirname, '../../src');
  if (!existsSync(join(root, 'fishing_supply.js'))) return fishingCase(input, {grade, Learning});
  const Supply = require('../../src/fishing_supply');
  const Markets = require('../../src/regional_markets');
  const bindings = {FishingSupply: Supply, FishingSeasons: require('../../src/fishing_seasons')};
  const outside = Object.fromEntries(Object.keys(bindings).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  Object.assign(globalThis, bindings);
  try {
    return fishingCase(input, {grade, Learning, Supply, Markets});
  } finally {
    for (const [key, descriptor] of Object.entries(outside)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
}

module.exports = {fishingCase, specialistFishing};
