'use strict';

const assert = require('node:assert/strict');
const Farm = require('../../src/farm');
const Field = require('../../src/farm_field');
const {Levels, Progression, random, invest, farmAward} = require('./progression-release-support.cjs');
const {recorder, farmGross} = require('./seasons-native-ledger.cjs');
const {studyClock, nativeGrader} = require('./seasons-play-clock.cjs');
const {existsSync} = require('node:fs');
const {join} = require('node:path');

const buyerFile = join(__dirname, '../../src/forage_buyers.js');
const buyerKinds = ['farmmarket', 'stallkeep'];
const position = (region, id, old) => old ?? [region * 2, 2];
const ordinarySite = (region, key, old, legend) => legend ? null : position(region, key, old);

function gradeHarvest(task, grade, right) {
  const result = grade(task, right ? task.sql : 'SELECT NULL AS study_miss');
  if (result?.err?.startsWith('Internal:')) throw Error('Native field SQL target failed');
  return {accepted: result.ok === true, quality: result.err ? 0 : require('../../src/query_feedback').power(result)};
}

function fieldReward(actor, farm, region, field, award, stream, serial) {
  const Ecology = require('../../src/outdoor_ecology');
  return !Ecology.species(field.specimen) || Ecology.claimFieldXP(farm, region) ? award(actor, stream, serial, field) : null;
}

function fieldCase(input, grade) {
  const {discipline, seed} = input;
  assert(['foraging', 'taming'].includes(discipline), 'Expected field specialist');
  const {region = 1, sessionMinutes = 30, querySeconds = 20, wrongRate = .1, season = 'spring',
    buyerRoute = 'ordinary', rank = 0, fixedRank = false} = input.policy.config ?? {};
  assert(Number.isInteger(region) && region >= 1 && region <= 8 &&
    Number.isInteger(sessionMinutes) && sessionMinutes > 0 && Number.isInteger(querySeconds) && querySeconds > 0 &&
    wrongRate >= 0 && wrongRate < 1);
  const taming = discipline === 'taming';
  const dedicated = buyerRoute === 'dedicated';
  if (dedicated && (!grade || !existsSync(buyerFile))) return {status: 'unavailable',
    reason: 'Source has no native wild-forage appraisal replay', events: []};
  const Appraisals = dedicated ? require(buyerFile) : null;
  const markets = dedicated ? require('../../src/regional_markets').fresh() : null;
  const clock = studyClock(seed, season, !!grade);
  const seasonal = clock.snapshot() != null;
  const Weather = seasonal ? require('../../src/world_weather') : null;
  const buyerPath = join(__dirname, '../../src/rural_careers.js');
  const Buyer = grade && taming && existsSync(buyerPath) ? require(buyerPath) : null;
  const Tasks = grade ? require('../../src/farm_tasks') : null;
  const actor = rank ? require('./seasons-career.cjs').preparedActor(Levels, 'harvesting', rank)
    : {uid: 'field-study-actor', gold: 0, inv: [], eq: {}, bank: {gold: 0}, ...Levels.newProgression('crafter')};
  assert(actor, 'Source rejects prepared field rank');
  actor.farmGoods = {};
  if (grade) actor.hp = Progression.maxHp(actor);
  const farm = Farm.create();
  farm.gold = 30;
  if (taming) {
    // Pinned control relies on a prepared household stall and starter food.
    Farm.recordStall(farm, 'loaned-space', 'baseline-yard');
    Farm.change(actor.farmGoods, Farm.sample('oats'), 3);
    actor.food = {fish: 3};
  }
  const trace = recorder(dedicated ? 'native-forage-appraisals-modeled-travel-and-response'
    : taming ? 'native-taming-prepared-stall-and-feed' : 'native-foraging-modeled-search-and-buyer');
  trace.open(actor, farm);
  const startingLevel = Levels.view(actor).level;
  trace.initialLevel(startingLevel);
  const market = taming || dedicated ? null : (farm.stands[region] = Farm.stand());
  if (market) {
    const before = farm.gold;
    assert(Farm.rent(farm, market));
    trace.gold('operating-cost', 'household', farm.gold - before, clock.snapshot()?.season);
  }
  const rng = random(seed);
  const sql = random(seed ^ 0x8812);
  let serial = 0, elapsed = 0, fatal = false;
  const duration = sessionMinutes * 60000;
  const environment = calendar => calendar && {calendar, region, weather: Weather.at(calendar, region)};
  const seen = new Set();
  function play(ms, productive = false, walking = false) {
    clock.advance(ms, walking, (segment, calendar) => {
      elapsed += segment;
      trace.clock(elapsed / 1000, productive, false, calendar?.season);
      const before = farm.gold;
      const gross = farmGross(farm);
      if (!productive) Farm.advance(farm, segment, () => {}, environment(calendar));
      const earned = farmGross(farm) - gross;
      const cost = farm.gold - before - earned;
      assert(earned >= 0 && cost <= 0, 'Unclassified field cash activity');
      trace.gold('sale', 'household', earned, calendar?.season);
      trace.gold('operating-cost', 'household', cost, calendar?.season);
    });
  }

  const context = () => ({region, time: farm.time, calendar: clock.snapshot()});
  const offers = kind => Appraisals.offers(actor, markets, kind, context());
  const available = kind => offers(kind).filter(row => row.available);
  function visit(kind) {
    if (!kind || elapsed + 53000 > duration) return false;
    play(45000, false, true);
    trace.outcome('buyer-visits', 1);
    for (const quote of offers(kind)) {
      if (elapsed + 8000 > duration) break;
      const fresh = Appraisals.quote(actor, markets, kind, context(), quote.lot.life);
      if (!fresh?.available) {
        trace.outcome('appraisals-denied', 1);
        continue;
      }
      play(8000, true);
      const paid = Appraisals.settle(actor, markets, kind, context(),
        {life: fresh.lot.life, price: fresh.market.price, period: fresh.market.period}, Farm.change);
      if (!paid) {
        trace.outcome('appraisals-denied', 1);
        continue;
      }
      trace.gold('sale', 'purse', paid.cash, clock.snapshot()?.season);
      trace.outcome('appraisals-paid', 1);
    }
    return true;
  }

  while (elapsed < duration) {
    if (dedicated) {
      const candidates = buyerKinds.map(kind => [kind, available(kind).length]).sort((a, b) => b[1] - a[1]);
      const [kind, lots] = candidates[0];
      if ((lots >= 3 || lots && Farm.size(actor.farmGoods) > 78) && visit(kind)) continue;
      if (Farm.size(actor.farmGoods) > 78 && elapsed + 8000 <= duration) {
        const reserved = new Map();
        for (const lot of Appraisals.lots(actor, farm.time)) {
          const key = Appraisals.product(lot.species).key;
          reserved.set(key, (reserved.get(key) ?? 0) + 1);
        }
        let cleared = 0;
        for (const [key, quantity] of Object.entries(actor.farmGoods)) {
          const excess = quantity - (reserved.get(key) ?? 0);
          if (excess <= 0) continue;
          assert(Farm.change(actor.farmGoods, key, -excess));
          cleared += excess;
        }
        if (cleared) {
          play(8000);
          trace.outcome('unsold-units-cleared', cleared);
        }
      }
    }
    const local = environment(clock.snapshot());
    const entries = Field.populate(farm, region, position, rng, undefined, dedicated ? ordinarySite : undefined, local)
      .filter(row => !dedicated || row.kind === 'farmplant' && Appraisals.product(row.crop));
    if (grade) {
      const opportunity = taming ? 'sightings-seen' : 'public-patches-seen';
      const count = entries.filter(row => row.kind === (taming ? 'farmwild' : 'farmplant')).length;
      trace.outcome(opportunity, count);
      if (local) trace.outcome(opportunity + '-' + local.calendar.season, count);
      for (const row of entries.filter(entity => entity.kind === (taming ? 'farmwild' : 'farmplant'))) {
        const identity = row.life;
        if (identity == null || seen.has(identity)) continue;
        seen.add(identity);
        trace.outcome(taming ? 'unique-sightings' : 'unique-public-patches', 1);
      }
    }
    if (taming) trace.outcome('animal-searches', 1);
    const target = entries.find(entity => {
      if (taming) {
        if (entity.kind !== 'farmwild') return false;
        const food = Farm.foodKey(Farm.animals[entity.species]);
        const offer = Field.taskRequest(farm, actor, 'offer', {entity}, food);
        return offer && typeof offer === 'object';
      }
      return entity.kind === 'farmplant' && Field.taskRequest(farm, actor, 'harvest', {view: 'wild', entity})?.op === 'harvest';
    });
    const workMs = (dedicated ? 20 : 65) * 1000 + querySeconds * 1000;
    if (!target || elapsed + workMs > duration) {
      if (dedicated && visit(buyerKinds.find(kind => available(kind).length))) continue;
      play(Math.min(duration - elapsed, 60000));
      continue;
    }
    play(20000, false, true);
    const page = {view: 'wild', entity: target};
    const food = taming ? Farm.foodKey(Farm.animals[target.species]) : undefined;
    const attempt = Field.taskRequest(farm, actor, taming ? 'offer' : 'harvest', page, food);
    if (!attempt?.op) {
      trace.outcome('opportunities-lost', 1);
      continue;
    }
    play(querySeconds * 1000, true);
    trace.outcome('field-attempts', 1);
    let quality;
    const right = sql() >= wrongRate;
    if (grade) {
      const task = taming ? Tasks.taming(target.species, attempt.circle, attempt.variant)
        : Tasks.at(attempt.circle, attempt.variant);
      const reviewed = gradeHarvest(task, grade, right);
      quality = reviewed.quality;
      trace.outcome('sql-accepted', Number(reviewed.accepted));
    } else quality = Number(right);
    const forageRank = actor.sk.harvesting || 0;
    const gain = dedicated && !fixedRank ? (player, skill, gate, strength) => {
      const difficulty = Math.min(100, gate + 8);
      if ((player.sk[skill] || 0) < difficulty + 25) Progression.gain(player, skill, difficulty, strength, {random: rng});
    } : () => {};
    const result = Field.resolve(farm, actor, attempt, quality, rng(), gain);
    if (grade && result?.hit) {
      trace.outcome('forage-poison-damage', result.hit);
      actor.hp = Math.max(0, actor.hp - result.hit);
      if (!actor.hp) {
        trace.outcome('forage-deaths', 1);
        fatal = true;
        break;
      }
    }
    if (!result?.progress) continue;
    trace.outcome(taming ? 'companions-earned' : 'harvests', 1);
    const reward = dedicated ? fieldReward(actor, farm, region, result.progress, farmAward, 'field-work', ++serial)
      : farmAward(actor, 'field-work', ++serial, result.progress);
    trace.outcome('accepted-xp', reward?.acceptedXp ?? 0);
    if (dedicated && !reward) trace.outcome('field-xp-budget-denied', 1);
    if (!fixedRank) invest(actor, [[taming ? 'taming' : 'harvesting', 100]]);
    trace.levels(Levels.view(actor).level);
    if (taming) {
      if (Buyer) {
        play(45000, false, true);
        const id = result.progress.animal;
        const animal = farm.stable.animals[id];
        const species = Farm.animals[animal?.species];
        const calendar = clock.snapshot();
        const quote = animal && Buyer.quote(farm, region, animal, calendar, species);
        if (quote && Buyer.place(farm, region, id, quote, calendar, species, Farm.day)) {
          trace.gold('sale', 'household', quote, calendar?.season);
          trace.outcome('companions-placed', 1);
          continue;
        }
      }
      trace.outcome('companions-retained', 1);
    }
    if (!taming) {
      if (grade) {
        trace.outcome('gathered-units', result.progress.samples);
        if (local) trace.outcome('gathered-units-' + local.calendar.season, result.progress.samples);
      }
      if (dedicated) {
        const recorded = Appraisals.record(actor, result.progress, target.farmKey,
          {region, time: farm.time, rank: forageRank, quality});
        trace.outcome('documented-lots', Number(recorded));
        continue;
      }
      play(45000, false, true);
      // A specialist clears both products from the pack on each buyer visit.
      // They remain unsold until native market demand actually buys them.
      const keys = grade ? [Farm.sample(target.crop), Farm.seed(target.crop)] : [Farm.sample(target.crop)];
      for (const key of keys) {
        const quantity = actor.farmGoods[key] ?? 0;
        if (quantity && market.paid > farm.time) {
          const bin = market.listings[key] ??= Farm.shelf();
          bin.price ||= Math.max(1, Math.round(Farm.reference(region, key, clock.snapshot())));
          bin.stock += quantity;
          assert(Farm.change(actor.farmGoods, key, -quantity));
        }
      }
    }
  }

  trace.close(actor, farm);
  const observation = trace.result(fatal ? 'failed' : 'completed', fatal ? 'Native forage outcome exhausted health' : undefined);
  return {...observation, diagnostics: {
    startingLevel,
    finalLevel: Levels.view(actor).level,
    finalRank: actor.sk[taming ? 'taming' : 'harvesting'] || 0,
    calendar: clock.snapshot()?.season,
    remainingFeedOrGoods: Farm.size(actor.farmGoods),
    unsoldAtStand: Object.values(market?.listings ?? {}).reduce((sum, listing) => sum + listing.stock, 0)
  }};
}

const specialistCase = async (input, modules) => fieldCase(input, await nativeGrader(modules));
module.exports = {fieldCase, specialistCase, gradeHarvest, fieldReward, position, ordinarySite};
