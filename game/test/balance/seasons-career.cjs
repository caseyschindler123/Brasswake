'use strict';

const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const {join} = require('node:path');
const {recorder} = require('./seasons-native-ledger.cjs');
let sqlRuntime;

const skillFor = {farming: 'farming', foraging: 'harvesting', taming: 'taming',
  fishing: 'fishing', smithing: 'smith', carpentry: 'carpentry', alchemy: 'alchemy',
  inscription: 'inscription', locksmith: 'lockpicking', thief: 'stealing'};

function preparedActor(Levels, skill, rank) {
  const state = Levels.newProgression('crafter');
  const entry = Levels.table.find(row => row.individualSkill >= rank);
  if (!entry) return null;
  const actor = {uid: 'contract-study-actor', gold: 30, bank: {gold: 0}, inv: [], eq: {}, ...state};
  actor.sk = rank ? {[skill]: rank} : {};
  actor.progression.xp = entry.totalXp;
  actor.progression.unlockedCap = Math.max(50, Math.ceil(entry.level / 5) * 5);
  if (rank > 100) actor.progression.skillScrolls[skill] = Math.ceil(rank / 5) * 5;
  // Allocate the prepared budget so an earned allocation uses new points.
  let remaining = entry.ordinarySkills - rank;
  for (const [filler, cap] of Object.entries(Levels.view(actor).skill?.caps ?? {})) {
    if (filler === skill || remaining <= 0 || !Levels.skillEligible(filler)) continue;
    const points = Math.min(cap, remaining);
    actor.sk[filler] = points;
    remaining -= points;
  }
  return Levels.view(actor).ok ? actor : null;
}

async function careerCase(input, modules) {
  const absent = reason => ({status: 'unavailable', reason, events: [], method: 'native-issuer-stage-replay'});
  if (!existsSync(join(__dirname, '../../src/career_contracts.js'))) {
    return absent('This source has no employer-supplied career contract runtime');
  }
  const skill = skillFor[input.discipline];
  if (!skill) return absent('No employer contract for this combat discipline');
  const {rank = 0, region = 1, season = 'spring', minutes = 60, responseSeconds = 20, accuracy = .9,
    allocateEarned = false, walkMs = 30000, deskMs = 12000, restMs = 15000, allowCap = false,
    fieldOrders = false, interruptEvery = 0, interruptMs = 0, stopLevel, calibrated = false,
    returnDeskMs = 0, startPreset, creationStart = false, harvestPlan, autoMastery = false} =
    input.policy.config ?? {};
  assert(Number.isInteger(rank) && rank >= 0 && rank <= 120 && Number.isInteger(minutes) && minutes > 0 &&
    Number.isInteger(responseSeconds) && responseSeconds > 0 && Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= 1);
  const Contracts = require('../../src/career_contracts');
  const Farm = require('../../src/farm');
  const Clock = require('../../src/world_calendar');
  const Learning = require('../../src/learning');
  const ProfessionLearning = require('../../src/profession_learning');
  const Progression = require('../../src/progression');
  const Work = require('../../src/profession_work');
  const Rewards = require('../../src/advancement_rewards');
  const {Levels, random, farmAward, invest, advancement} = require('./progression-release-support.cjs');
  const integrated = typeof Rewards.careerXP === 'function' && typeof Contracts.termsFor === 'function';
  assert([walkMs, deskMs].every(ms => Number.isSafeInteger(ms) && ms > 0));
  assert([restMs, returnDeskMs, interruptEvery, interruptMs].every(n => Number.isSafeInteger(n) && n >= 0));
  const harvest = fieldOrders || !!harvestPlan;
  const survey = harvestPlan === 'mastery-survey';
  const fieldContracts = fieldOrders || harvestPlan === 'delivery-hybrid';
  assert(!harvestPlan || ['sale-only', 'issued-hybrid', 'delivery-hybrid', 'mastery-survey'].includes(harvestPlan));
  if (harvest && (skill !== 'harvesting' || !integrated || !existsSync(join(__dirname, '../../src/forage_buyers.js')))) {
    return absent('Source has no botanical delivery and field provenance route');
  }
  const actor = preparedActor(Levels, skill, rank);
  if (!actor) return absent('The source rejects this prepared skill and cap profile');
  if (startPreset || creationStart) Object.assign(actor, Levels.newProgression(startPreset || 'crafter'));
  else if (calibrated && rank === 0) actor.sk = {};
  const startingRank = actor.sk[skill] || 0;
  const startDay = ['spring', 'summer', 'autumn', 'winter'].indexOf(season) * 10;
  assert(startDay >= 0, 'Unknown starting season');
  const init = require(require.resolve('sql.js/dist/sql-asm.js', {paths: [join(modules, '..')]}));
  const SQL = await (sqlRuntime ??= init());
  const grading = harvest ? await require('./seasons-play-clock.cjs').nativeGrader(modules) : null;
  const calendar = Clock.fresh(input.seed);
  calendar.elapsedMs = Clock.phaseStart(startDay, 'dawn');
  const native = Contracts.fresh();
  const Orders = survey ? require('../../src/advancement_orders') : null;
  const orders = Orders?.fresh();
  const farm = Farm.create();
  const trace = recorder(harvest ? 'native-botanical-and-issued-replay-modeled-travel-and-response'
    : 'native-issuer-stage-replay-with-modeled-travel-and-response-time');
  const fortune = random(input.seed);
  const answer = random(input.seed ^ 0x7942);
  const start = Levels.view(actor);
  trace.open(actor, farm);
  trace.initialLevel(start.level);
  if (calibrated) trace.profile(start.level, startingRank, start.xp, start.unlockedCap);
  const horizon = minutes * 60000;
  let elapsed = 0, sequence = 0, sqlAttempts = 0, unsupported, walkCarry = 0, creditedMs = 0, deskStage;
  const activities = {walk: 0, sql: 0, desk: 0, rest: 0, wait: 0, interruption: 0};
  function advance(ms, activity) {
    const duration = Math.max(0, Math.min(ms, horizon - elapsed));
    const walking = activity === 'walk';
    const active = walking || activity === 'sql';
    activities[activity] += duration;
    let left = duration;
    while (left > 0) {
      const before = Clock.snapshot(calendar);
      const boundary = (Math.floor(before.elapsedMs / (Clock.DAY * 10)) + 1) * Clock.DAY * 10;
      const segment = Math.min(left, Clock.DAY, boundary - before.elapsedMs);
      elapsed += segment;
      left -= segment;
      Clock.advance(calendar, segment, walking ? segment : 0);
      if (activity !== 'sql' && activity !== 'desk' && activity !== 'interruption') Farm.advance(farm, segment, () => {});
      if (walking) {
        // Preserve the fractional credit across segmented walks.
        const numerator = calibrated ? segment * 30 + walkCarry : segment;
        const credit = calibrated ? Math.floor(numerator / 31) : numerator;
        walkCarry = calibrated ? numerator % 31 : 0;
        const activeJob = native.active[actor.uid];
        const beforeCredit = activeJob?.credited ?? 0;
        Contracts.credit(native, actor.uid, credit);
        if (Orders) Orders.credit(orders, actor.uid, 'profession', credit);
        creditedMs += (activeJob?.credited ?? 0) - beforeCredit;
      }
      trace.clock(elapsed / 1000, active, false, before.season);
    }
  }

  function response() {
    if (sqlAttempts && interruptEvery && sqlAttempts % interruptEvery === 0) advance(interruptMs, 'interruption');
    if (elapsed + responseSeconds * 1000 > horizon) {
      advance(horizon - elapsed, 'wait');
      return false;
    }
    advance(responseSeconds * 1000, 'sql');
    sqlAttempts++;
    trace.outcome('sql-attempts', 1);
    return true;
  }

  function earned(xp) {
    trace.outcome('accepted-xp', xp?.acceptedXp ?? 0);
    trace.outcome('capped-xp', xp?.overflowXp ?? 0);
    trace.outcome('earned-skill-points', xp?.ordinarySkillPoints ?? 0);
  }

  function settle(job, evidence, delivery) {
    const allowance = job.allowances?.[job.stage] ?? 0;
    const receipt = Contracts.settle(native, actor.uid, job.id, job.stage, region, farm.time, evidence);
    assert(receipt, 'A native eligible contract stage refused settlement');
    actor.gold += receipt.amount;
    trace.gold('wage', 'purse', receipt.amount, Clock.snapshot(calendar).season);
    trace.outcome('stages-paid', 1);
    if (creationStart && !delivery && job.variant === 'public') {
      trace.mark('first-public-wage');
      trace.mark('public-wage-tier-' + (job.tier + 1));
      trace.outcome('public-wage-tier-' + (job.tier + 1) + '-gold', receipt.amount);
    }
    trace.outcome('contracts-completed', Number(receipt.complete));
    trace.outcome(delivery ? 'field-delivery-gold' : 'issued-wage-gold', receipt.amount);
    if (allowance) trace.outcome('delivery-allowance-gold', allowance);
    if (!delivery) {
      const stage = job.stage - 1;
      const prior = stage ? Contracts.required(job, stage - 1) : 0;
      const productiveMs = Contracts.required(job, stage) - prior;
      earned(farmAward(actor, 'career-stage', ++sequence, {activity: integrated ? 'career' : 'craft',
        tier: job.tier + 1, productiveMs}));
    }
    if (integrated) {
      const qualified = Rewards.careerAdvancement(job, receipt, actor.sk[skill] || 0);
      if (qualified) {
        actor.advancementGuarantee = Rewards.creditGuarantee(actor.advancementGuarantee, Levels.view(actor).unlockedCap, qualified);
        trace.outcome('qualified-advancement-minutes', qualified.minutes);
      }
      const level = Levels.view(actor);
      if (allowCap && level.atCap && level.unlockedCap < 70 &&
          advancement(actor, 'level', (level.unlockedCap - 45) / 5, undefined, false)) trace.outcome('level-caps-earned', 1);
    }
  }

  function allocate() {
    if (allocateEarned) {
      const before = actor.sk[skill] || 0;
      const reserved = calibrated && !creationStart && startingRank === 0 ? Levels.table[0].ordinarySkills : 0;
      const available = Math.max(0, Levels.view(actor).skill.unspent - reserved);
      invest(actor, [[skill, before + available]]);
      trace.outcome('allocated-skill-points', (actor.sk[skill] || 0) - before);
      for (const gate of [25, 45, 70, 90, 95, 100, 105, 120]) {
        if (gate > startingRank && actor.sk[skill] >= gate) trace.mark('skill-' + gate);
      }
    }
    const view = Levels.view(actor);
    trace.levels(view.level);
    if (calibrated) trace.profile(view.level, actor.sk[skill] || 0, view.xp, view.unlockedCap);
  }

  const Field = harvest ? require('../../src/farm_field') : null;
  const FieldTasks = harvest ? require('../../src/farm_tasks') : null;
  const Weather = harvest ? require('../../src/world_weather') : null;
  const Buyers = harvest ? require('../../src/forage_buyers') : null;
  const {fieldReward, gradeHarvest, position, ordinarySite} = require('./seasons-field.cjs');
  const viewCalendar = () => ({...Clock.snapshot(calendar), seed: calendar.seed});
  const context = () => ({region, time: farm.time, calendar: viewCalendar()});
  const left = () => horizon - elapsed;
  const sales = harvestPlan ? require('./seasons-botanical.cjs').botanicalSales(actor, farm, Farm, trace, context, advance, left) : null;
  if (harvest) {
    actor.farmGoods = {};
    actor.hp = Progression.maxHp(actor);
  }
  function attemptMastery() {
    if (!autoMastery || left() < 53000) return;
    const view = Levels.view(actor);
    const scrollCap = view.skill.scrollCaps[skill] || 100;
    const tier = (scrollCap - 100) / 5 + 1;
    if (scrollCap >= 120 || scrollCap + 5 > Levels.table[view.unlockedCap - 1].individualSkill) return;
    const held = actor.inv.some(item => item.advancement?.kind === 'mastery' &&
      item.advancement.skill === skill && item.advancement.tier === tier);
    if (!held && ((actor.sk[skill] || 0) < scrollCap || actor.gold < Rewards.price('mastery', tier))) return;
    advance(45000, 'walk');
    advance(8000, 'desk');
    const opening = {purse: actor.gold, bank: actor.bank.gold};
    const result = advancement(actor, 'mastery', tier, skill, !held);
    assert(result, 'Qualified botanical mastery purchase or use was refused');
    trace.expense(opening, {purse: actor.gold, bank: actor.bank.gold}, 'capital');
    trace.outcome(result.price ? 'botanical-mastery-bought' : 'botanical-mastery-earned', 1);
    trace.mark('mastery-cap-' + (scrollCap + 5));
    allocate();
  }

  function trySurvey() {
    let order = orders.active[actor.uid];
    if (!order) {
      if (left() < 12000) return false;
      const view = Levels.view(actor);
      const scrollCap = view.skill.scrollCaps[skill] || 100;
      if ((actor.sk[skill] || 0) < 95) return false;
      const species = require('../../src/farm_seasons').orderCrops(Farm.crops, actor.sk[skill], context(), {wild: true});
      if (!species.length) return false;
      advance(deskMs, 'desk');
      order = Orders.accept(orders, 'wetland', actor, {skill, skillTier: scrollCap < 120 ? (scrollCap - 100) / 5 + 1 : null,
        levelTier: view.nextUnlockedCap ? (view.nextUnlockedCap - 50) / 5 : null},
      farm.time, 8, fortune(), false, species);
      assert(order, 'Qualified native wetland survey was refused');
      trace.outcome('botanical-surveys-accepted', 1);
      return true;
    }
    const goods = Orders.goodsFor(order, key => actor.farmGoods[key]);
    if (!goods || !Orders.progress(order, farm.time).ready ||
        (orders.nextReceipt.profession || 0) > orders.work.profession || left() < 53000 + responseSeconds * 1000) return false;
    advance(45000, 'walk');
    advance(8000, 'desk');
    if (!order.review) {
      const concepts = Learning.regionConcepts(8);
      const conceptId = concepts[orders.serial % concepts.length];
      const task = ProfessionLearning.buildTask({conceptId, profession: 'harvesting', presentation: 'ordinary',
        seed: Math.floor(fortune() * 4294967296)});
      if (!response()) return true;
      const grade = ProfessionLearning.grade({...task, schemaOnly: true}, answer() < accuracy ? task.sql : 'SELECT 0 AS study_miss', {SQL});
      if (!grade.demonstratedConceptIds?.includes(conceptId)) {
        trace.outcome('botanical-survey-review-rejected', 1);
        return true;
      }
      order.review = true;
    }
    const receipt = Orders.settle(orders, actor.uid, farm.time, order.draw);
    if (!receipt) return false;
    for (const [key, quantity] of Object.entries(goods)) assert(Farm.change(actor.farmGoods, key, -quantity));
    actor.gold += receipt.payout;
    trace.gold('repeatable', 'purse', receipt.payout, viewCalendar().season);
    trace.outcome('botanical-surveys-paid', 1);
    const serial = Number(receipt.id.slice('order-'.length));
    const view = Levels.view(actor);
    actor.advancementGuarantee = Rewards.creditGuarantee(actor.advancementGuarantee, view.unlockedCap,
      {source: 'profession', circle: receipt.rank, serial});
    if (receipt.reward) {
      const tier = receipt.reward === 'mastery' ? receipt.target.skillTier
        : receipt.reward === 'level' ? receipt.target.levelTier : 1;
      const item = Rewards.item(receipt.reward, {id: 'survey-reward-' + receipt.id, tier, skill});
      if (item) actor.inv.push(item);
      trace.outcome('botanical-survey-' + receipt.reward + '-draw', 1);
    }
    delete orders.ready[actor.uid];
    if (allowCap && view.atCap && view.nextUnlockedCap &&
        advancement(actor, 'level', (view.nextUnlockedCap - 50) / 5, undefined, false)) trace.outcome('level-caps-earned', 1);
    allocate();
    return true;
  }

  function fieldWork(job) {
    const calendarView = viewCalendar();
    const entries = Field.populate(farm, region, position, fortune, undefined, ordinarySite,
      {calendar: calendarView, region, weather: Weather.at(calendarView, region)});
    const target = entries.find(entity => entity.kind === 'farmplant' && Buyers.product(entity.crop) &&
      Field.taskRequest(farm, actor, 'harvest', {view: 'wild', entity})?.op === 'harvest');
    if (!target) {
      trace.outcome('field-searches-empty', 1);
      if (!sales?.visit(true)) advance(walkMs, 'walk');
      return;
    }
    advance(20000, 'walk');
    const request = Field.taskRequest(farm, actor, 'harvest', {view: 'wild', entity: target});
    if (!request?.op || !response()) return;
    const task = FieldTasks.at(request.circle, request.variant);
    const harvestRank = actor.sk[skill] || 0;
    const {accepted, quality} = gradeHarvest(task, grading, answer() < accuracy);
    trace.outcome('field-sql-accepted', Number(accepted));
    const result = Field.resolve(farm, actor, request, quality, fortune(), (player, id, gate, strength) => {
      const difficulty = Math.min(100, gate + 8);
      if ((player.sk[id] || 0) < difficulty + 25) Progression.gain(player, id, difficulty, strength, {random: fortune});
    });
    if (result?.hit) {
      trace.outcome('forage-poison-damage', result.hit);
      actor.hp = Math.max(0, actor.hp - result.hit);
      if (!actor.hp) unsupported = 'Native botanical harvest exhausted health';
    }
    if (!result?.progress) return;
    const progress = result.progress;
    const xp = fieldReward(actor, farm, region, progress, farmAward, 'field-work', ++sequence);
    earned(xp);
    trace.outcome('field-production-xp', xp?.acceptedXp ?? 0);
    allocate();
    if (!xp) trace.outcome('field-xp-budget-denied', 1);
    if (sales) {
      const event = {id: String(progress.lot), kind: 'field', region, species: progress.specimen,
        site: target.farmKey, quantity: progress.samples};
      const order = orders?.active[actor.uid];
      const orderReserved = Orders?.recognize(orders, actor.uid, event, farm.time);
      if (!orderReserved && job && Contracts.observe(native, actor.uid, event)) trace.outcome('genuine-field-lots', 1);
      sales.route(progress, target.farmKey, quality, harvestRank, job, order);
      sales.clearBag(job, order);
      return;
    }
    if (!xp && !calibrated) return;
    assert(Contracts.observe(native, actor.uid, {id: String(progress.lot), kind: 'field', region,
      species: progress.specimen, site: target.farmKey}), 'Genuine harvested lot was refused');
    trace.outcome('genuine-field-lots', 1);
    advance(45000, 'walk');
    advance(deskMs, 'desk');
  }

  while (elapsed < horizon && !unsupported && (!stopLevel || Levels.view(actor).level < stopLevel)) {
    attemptMastery();
    if (elapsed >= horizon) break;
    if (survey && trySurvey()) continue;
    if (sales?.visit(Farm.size(actor.farmGoods) > 70)) continue;
    if (harvestPlan === 'sale-only' || survey) {
      fieldWork();
      continue;
    }
    const earnedRank = actor.sk[skill] || 0;
    const index = Contracts.tiers.findLastIndex(([, minimum]) => earnedRank >= minimum);
    let job = native.active[actor.uid];
    if (!job) {
      advance(deskMs, 'desk');
      if (elapsed >= horizon) break;
      const options = integrated ? {season: Clock.snapshot(calendar).season,
        variant: fieldContracts ? 'specialty' : 'public', employer: 'study-public-desk'} : undefined;
      job = Contracts.accept(native, actor, skill, index, region, farm.time, options);
    }
    if (!job) {
      trace.outcome('employer-budget-wait', 1);
      advance(60000, 'wait');
      continue;
    }
    const credit = Contracts.required(job) - job.credited;
    if (credit > 0) {
      if (sales) {
        fieldWork(job);
        continue;
      }
      const movement = calibrated ? Math.ceil((credit * 31 - walkCarry) / 30) : credit;
      advance(Math.min(movement, walkMs), 'walk');
      advance(restMs, 'rest');
      if (job.credited >= Contracts.required(job)) advance(returnDeskMs, 'desk');
      continue;
    }
    if (elapsed >= horizon) break;
    if (!Contracts.canWork(native, job, farm.time)) {
      trace.outcome('employer-budget-wait', 1);
      advance(60000, 'wait');
      continue;
    }
    const terms = integrated ? Contracts.termsFor(job) : null;
    if (terms?.kind === 'field') {
      if (!job.evidence) {
        fieldWork(job);
        if (sales) continue;
        // Clear surplus without monetizing it. Preserve the reviewed sample.
        if (Farm.size(actor.farmGoods) > 70 && elapsed + 8000 <= horizon) {
          const keep = job.evidence && Buyers.product(job.evidence.species).key;
          let cleared = 0;
          for (const [key, quantity] of Object.entries(actor.farmGoods)) {
            const excess = quantity - Number(keep === key);
            if (excess <= 0) continue;
            assert(Farm.change(actor.farmGoods, key, -excess));
            cleared += excess;
          }
          advance(8000, 'desk');
          trace.outcome('unsold-units-cleared', cleared);
        }
        continue;
      }
      if (sales) {
        if (left() < 45000 + returnDeskMs) {
          advance(left(), 'wait');
          continue;
        }
        advance(45000, 'walk');
        advance(returnDeskMs, 'desk');
        sales.delivered(job.evidence.id);
      }
      const key = Buyers.product(job.evidence.species).key;
      assert(Farm.change(actor.farmGoods, key, -1), 'Botanical delivery lost its actual sample');
      settle(job, job.evidence, true);
      trace.outcome('actual-field-samples-delivered', 1);
      continue;
    }
    if (terms && terms.kind !== 'issued') throw Error('Unsupported delivery kind in study route');
    if (sales && deskStage !== job.id + ':' + job.stage) {
      advance(returnDeskMs, 'desk');
      deskStage = job.id + ':' + job.stage;
    }
    const targets = Learning.regionConcepts(Math.min(8, job.tier + 1));
    const conceptId = targets[job.stage % targets.length];
    const task = ProfessionLearning.buildTask({conceptId, profession: job.profession, presentation: 'ordinary',
      seed: Math.floor(fortune() * 4294967296)});
    if (!task?.sql) {
      unsupported = 'Employer had no native SQL task for the quoted stage';
      break;
    }
    if (!response()) break;
    const grade = ProfessionLearning.grade({...task, schemaOnly: true}, answer() < accuracy ? task.sql : 'SELECT 0 AS study_miss', {SQL});
    if (!grade.demonstratedConceptIds?.includes(conceptId)) {
      trace.outcome('sql-rejected', 1);
      continue;
    }
    if (terms && job.tier > 0) {
      const quote = Work.quote({skill: earnedRank, minimum: job.rank, difficulty: job.rank + 8,
        available: job.escrow.stock, successCosts: {[terms.material]: terms.units},
        failureCosts: {[terms.material]: Math.ceil(terms.units / 2)}});
      const result = Work.resolve(quote, grade, fortune());
      if (result.result !== 'success') {
        trace.outcome('issued-work-rejected', 1);
        if (result.result !== 'failure' || !Contracts.spendStock(job, false)) {
          assert(Contracts.cancel(native, actor.uid, job.id));
          trace.outcome('contracts-cancelled', 1);
        }
        continue;
      }
    }
    settle(job, terms ? {kind: 'issued'} : undefined, false);
    const difficulty = Math.min(100, Math.min(100, job.rank + 24) + 8);
    if ((actor.sk[skill] || 0) < difficulty + 25) Progression.gain(actor, skill, difficulty, 1, {random: fortune});
    allocate();
  }
  trace.close(actor, farm);
  const finish = Levels.view(actor);
  const censored = stopLevel && finish.level < stopLevel;
  const result = trace.result(unsupported ? 'failed' : censored ? 'censored' : 'completed',
    unsupported ?? (censored ? 'Sustained replay reached the time limit before level ' + stopLevel : undefined));
  return {...result, diagnostics: {startingLevel: start.level, finalLevel: finish.level, startingRank,
    finalRank: actor.sk[skill] || 0, startingSeason: season, endingSeason: Clock.snapshot(calendar).season,
    activities, simulatedEligibleTravelMs: calibrated ? creditedMs : activities.walk}};
}

module.exports = {careerCase, preparedActor};
