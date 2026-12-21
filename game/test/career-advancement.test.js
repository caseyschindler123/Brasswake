'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const Contracts = require('../src/career_contracts');
const Orders = require('../src/advancement_orders');
const Work = require('../src/profession_work');
const Rewards = require('../src/advancement_rewards');
const {Levels, random, invest, farmAward, advancement} = require('./balance/progression-release-support.cjs');

const minute = 60000;

function replay(skill, seed, accuracy, responseSeconds, restMs = 0) {
  const actor = {uid:'career-actor', gold:30, inv:[], ...Levels.newProgression('crafter')};
  const state = Contracts.fresh();
  const answers = random(seed);
  const rolls = random(seed ^ 0x7452);
  const hours = ms => ms / (60 * minute);
  const milestones = {}, capClaims = [];
  let foreground = 0, farmTime = 0, productive = 0, sequence = 0, capped = 0, earned = 0, jobs = 0, failures = 0, cancelled = 0;
  while (Levels.view(actor).level < 70 && hours(foreground) < 480) {
    const index = Contracts.tiers.findLastIndex(([, minimum]) => (actor.sk[skill] || 0) >= minimum);
    let job = state.active[actor.uid];
    if(!job){
      foreground += 12000;
      job = Contracts.accept(state, actor, skill, index, 1, farmTime,
        {variant:'public',season:'spring',employer:'test-employer'});
    }
    if (!job) {
      farmTime += minute;
      foreground += minute;
      continue;
    }
    const prior = job.stage ? Contracts.required({...job, stage:job.stage - 1}) : 0;
    const work = Contracts.required(job) - prior;
    const remaining = Contracts.required(job) - job.credited;
    Contracts.credit(state, actor.uid, remaining);
    productive += remaining;
    const activity = remaining + Math.ceil(remaining / 30000) * restMs;
    farmTime += activity;
    foreground += activity;
    if (!Contracts.canWork(state, job, farmTime)) {
      farmTime += minute;
      foreground += minute;
      continue;
    }
    foreground += responseSeconds * 1000;
    if (answers() >= accuracy) continue;
    const terms = Contracts.termsFor(job);
    assert.equal(terms.kind,'issued');
    if (job.tier > 0) {
      const quote = Work.quote({skill:actor.sk[skill]||0,minimum:job.rank,difficulty:job.rank+8,
        available:job.escrow.stock,successCosts:{[terms.material]:terms.units},
        failureCosts:{[terms.material]:Math.ceil(terms.units/2)}});
      const outcome = Work.resolve(quote,{ok:true},rolls());
      if (outcome.result === 'failure') {
        assert(Contracts.spendStock(job,false));
        failures++;
        continue;
      }
      if (outcome.result === 'blocked') {
        assert(Contracts.cancel(state,actor.uid,job.id));
        cancelled++;
        continue;
      }
      assert.equal(outcome.result,'success');
    }
    const receipt = Contracts.settle(state, actor.uid, job.id, job.stage, 1, farmTime, {kind:'issued'});
    assert(receipt);
    actor.gold += receipt.amount;
    const priorLevel = Levels.view(actor).level;
    const award = farmAward(actor, 'career-stage', ++sequence, {activity:'career', tier:job.tier + 1, productiveMs:work});
    capped += award.overflowXp;
    earned += award.acceptedXp;
    jobs += Number(receipt.complete);
    let sheet = Levels.view(actor);
    for (let level = priorLevel + 1; level <= sheet.level; level++) milestones[level] = hours(foreground);
    const progress = Rewards.careerAdvancement(job, receipt, actor.sk[skill] || 0);
    if (progress) actor.advancementGuarantee = Rewards.creditGuarantee(actor.advancementGuarantee, sheet.unlockedCap, progress);
    if (sheet.atCap && sheet.nextUnlockedCap && Rewards.guaranteeView(actor.advancementGuarantee, sheet.unlockedCap)?.ready) {
      const view = Rewards.guaranteeView(actor.advancementGuarantee, sheet.unlockedCap);
      const claim = advancement(actor, 'level', (view.target - 50) / 5, undefined, false);
      assert(claim?.item === 'earned-cap:' + view.target);
      capClaims.push({cap:view.target, hours:hours(foreground), minutes:view.minutes});
      assert.equal(Levels.view(actor).level,sheet.level);
      sheet = Levels.view(actor);
    }
    if (sheet.level < 50 && (actor.sk[skill] || 0) === 0 && earned < Levels.table[1].totalXp) continue;
    invest(actor, [[skill, 100]]);
  }
  return {skill, seed, accuracy, responseSeconds, restMs, level:Levels.view(actor).level, rank:actor.sk[skill], milestones,
    capClaims, earned, capped, jobs, failures, cancelled, productive, foreground, gold:actor.gold};
}

test('every employer discipline earns the level 70 ceiling without purchases, random drops or hunting', () => {
  for (const [, skill] of Contracts.disciplines) {
    const result = replay(skill, 1729, .75, 30);
    assert.equal(result.level, 70, skill);
    assert.equal(result.rank, 100, skill);
    assert.deepEqual(result.capClaims.map(claim => claim.cap), [55,60,65,70]);
    assert.equal(result.earned, Levels.table.at(-1).totalXp);
  }
});

test('scheduled interruptions use foreground time and do not credit a contract or award XP', () => {
  const uninterrupted=replay('smith',73129,.9,20);
  const interrupted=replay('smith',73129,.9,20,15000);
  assert.equal(interrupted.level,70);
  assert.equal(interrupted.earned,uninterrupted.earned);
  assert.deepEqual(interrupted.capClaims.map(({cap,minutes})=>[cap,minutes]),
    uninterrupted.capClaims.map(({cap,minutes})=>[cap,minutes]));
  assert(interrupted.milestones[70]>uninterrupted.milestones[70]);
  const state=Contracts.fresh(), actor={uid:'resting',sk:{}};
  const job=Contracts.accept(state,actor,'smith',0,1,0,{variant:'public',season:'spring'});
  Contracts.credit(state,actor.uid,30000);
  assert.equal(Contracts.settle(state,actor.uid,job.id,0,1,45000,{kind:'issued'}),null);
  assert.equal(job.credited,30000);
});

test('career XP pays the work in the stage and applies the combined bonus and Assist once', () => {
  assert.equal(Rewards.careerXP(1, 1, minute), 5);
  assert.equal(Rewards.careerXP(1, 1, 6 * minute), 28);
  assert.equal(Rewards.careerXP(40, 5, 0), 0);
  const actor = {uid:'apprentice', ...Levels.newProgression('crafter')};
  const facts = {activity:'career', tier:1, productiveMs:6 * minute};
  const bonus = {learn:100, libertyCap:true, study:true, rested:true};
  const request = {
    type:'award-xp', source:'profession', actorId:actor.uid, stream:'career-stage', sequence:1,
    ...facts, bonuses:bonus, eligibleXpShare:.55
  };
  const result = Levels.apply(actor, request);
  assert.equal(result.receipt.baseXp, 28);
  assert.equal(result.receipt.bonus.total, .125);
  assert.equal(result.receipt.acceptedXp, 17);
  assert.equal(Levels.apply({...actor,...result.delta},request).code, 'duplicate-event');
});

test('only the worker who completes all settled master stages receives career guarantee credit', () => {
  const worker = {uid:'worker', sk:{fishing:95}};
  const state = Contracts.fresh();
  const job = Contracts.accept(state, worker, 'fishing', 4, 1, 0);
  let award;
  for (let stage = 0; stage < job.stages; stage++) {
    const time = Contracts.required(job);
    Contracts.credit(state, worker.uid, time);
    assert.equal(Contracts.settle(state, 'other', job.id, stage, 1, time), null);
    const receipt = Contracts.settle(state, worker.uid, job.id, stage, 1, time);
    assert(receipt);
    assert.equal(Contracts.settle(state, worker.uid, job.id, stage, 1, time), null);
    assert.equal(Rewards.careerAdvancement(job, receipt, 94), null);
    award = Rewards.careerAdvancement(job, receipt, 95);
    if (!receipt.complete) assert.equal(award, null);
  }
  const progress = Rewards.creditGuarantee(undefined, 50, award);
  assert.equal(Rewards.guaranteeView(progress, 50).minutes, 32);
  assert.equal(Rewards.creditGuarantee(progress, 50, award), progress);
  assert.equal(Rewards.creditGuarantee(progress, 50, {...award, serial:8, minutes:900}), progress);
});

test('an inspection order keeps its committed recipient and random level tome roll', () => {
  const worker = {uid:'worker', sk:{fishing:95}};
  const target = {recipient:'other', skill:'fishing', skillTier:1, levelTier:1};
  const state = Orders.fresh();
  const active = Orders.accept(state,'watershed-inspection',worker,target,0,8,.226);
  for (const id of ['site-1','site-2','site-3']) {
    assert(Orders.recognize(state,worker.uid,{id,kind:'water-inspection',site:id},1));
  }
  Orders.credit(state,worker.uid,'profession',24 * minute);
  active.review = true;
  const receipt = Orders.settle(state,worker.uid,24 * minute,active.draw);
  assert.equal(receipt.reward,'level');
  assert.deepEqual(receipt.target,target);
  assert.equal(Orders.settle(state,'other',24 * minute,active.draw),null);
  assert.equal(Orders.settle(state,worker.uid,24 * minute,active.draw),null);
});

module.exports = {replay};
