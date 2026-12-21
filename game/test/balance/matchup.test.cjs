'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Levels = require('../../src/character_levels');
const {referenceGrades} = require('./sql-reference.cjs');
const {policy, runCases} = require('./run.cjs');
const Match = require('./matchup.cjs');
const Study = require('./study.cjs');
const Engine = require('./engine.cjs');
const Catalog = require('./catalog.cjs');
const Mastery = require('../../src/sql_mastery');
const options = {seed:1729, trials:2, querySeconds:20, policy:policy()};

test('a starter purse buys a bow without rerolls and bought gear cannot fund its own resale',()=>{
  for(const seed of [16381,74231,91019,1729,7919]){
    const hero={region:1,gold:30};
    const shop=Engine.itemRuntime(hero,seed),first=shop.stall();
    const bow=first.stock.find(item=>item.w==='archery'&&item.rarity==='common');
    assert.ok(bow&&shop.price(bow)===24&&shop.price(bow)<=hero.gold);
    for(const item of first.stock)assert.ok(shop.worth(structuredClone(item))<shop.price(item));
    const loot={...bow};delete loot.shopBasis;
    assert.equal(shop.worth(loot),4+3*Object.values(loot.stats).reduce((sum,n)=>sum+n,0));
    first.stock=first.stock.filter(item=>item!==bow);
    assert.equal(shop.stall(),first);
    assert.ok(!shop.stall().stock.includes(bow));
    first.n=6;
    assert.ok(shop.stall().stock.some(item=>item.w==='archery'&&shop.price(item)===24));
    hero.region=2;
    assert.equal(shop.stall().stock.length,4);
  }
});

test('recorded SQL examples run against the current grader', async () => {
  const grades = await referenceGrades();
  assert.deepEqual(Object.keys(grades), ['correct','close','partial','wrong']);
  assert(grades.correct.quality === 1 && grades.wrong.quality === 0);
  assert(grades.partial.quality > 0 && grades.partial.quality < grades.close.quality && grades.close.quality < 1);
  const c = {opponent:'b101', wrongRate:1, mistake:'partial'};
  const {sample} = runCases([c], 'replay', {...options, trials:1, gradeProfiles:grades});
  assert(sample.grades.partial >= 1);
  assert(sample.events.some(e => e.grade === 'partial'));
});

test('an earned duel snapshot uses current basic SQL without world concealment controls',()=>{
  const policy=Match.scenario({opponent:'b101',discipline:'swords',skill:40,wrongRate:0});
  const state=Match.character(policy),entity=Catalog.entity(policy.opponent);
  const fresh=Mastery.fresh(), mastered=Mastery.fresh();
  for(const circle of mastered.circles){
    circle.attempts=100;
    circle.recent=Array(20).fill(1);
    circle.masteredAt=1783926000000;
  }
  const replay=ledger=>Engine.runBattle({...policy,state,entity,seed:1729,
    world:{sqlMastery:ledger},useMastery:true});
  const untrained=replay(fresh), automatic=replay(mastered);
  assert.equal(untrained.status,'win');
  assert.equal(automatic.status,'win');
  assert.ok(untrained.queries>0);
  assert.equal(automatic.queries,0);
});

test('actual kill awards XP, capped win preserves XP, no passive investment', () => {
  // The current early kill floor grants eight XP at level one.
  for (const [level, xp] of [[1,8],[70,0]]) {
    const c = Match.scenario({opponent:'b101', skill:40, level, wrongRate:0});
    const {row,sample} = Match.encounter(c,{...options, trials:1},true);
    assert.equal(sample.status,'win');
    assert.equal(row.xp.mean,xp);
    assert.equal(row.skillPer100Queries,0);
    assert.equal(row.level,level);
  }
});

test('seed-matched replay reproduces the first encounter and identical cases tie', () => {
  const c = {opponent:'b101', wrongRate:.25};
  const a = runCases([c,c],'custom',options);
  assert.deepEqual(a.rows[0],a.rows[1]);
  assert.equal(a.comparisons[0].change,0);
  assert.deepEqual(runCases([c],'replay',{...options,trials:1}),runCases([c],'replay',{...options,trials:1}));
  assert.throws(()=>Study.gradeAdvantage([{seed:1,status:'win'}],[{seed:2,status:'win'}]),/seeds/);
});

test('missed windups and delayed inputs use an explicit, reproducible study policy', () => {
  const c={opponent:'leader:L5a:l14',discipline:'magery',skill:95,level:42,
    tactics:'dodge',reactionSeconds:.35,missedWarnings:1,inputSeconds:.18,stepSeconds:.1};
  const replay=()=>runCases([c],'replay',{...options,trials:1}).sample;
  const sample=replay();
  assert.deepEqual(sample,replay());
  const warnings=sample.events.filter(event=>event.type==='warning');
  assert.ok(warnings.length>0);
  assert.ok(warnings.every(event=>event.missed&&event.windup>0));
  assert.throws(()=>runCases([{...c,stepSeconds:.2}],'replay',{...options,trials:1}),/Invalid input policy/);
});

test('snapshot selects the worn discipline, preserves resources and rejects conflicting configuration', () => {
  const c = Match.scenario({discipline:'archery', skill:105});
  const actor = Match.character(c);
  const saved = structuredClone(actor);
  assert(Levels.view(actor).ok);
  const snapshot = Match.scenario({opponent:'b101', character:actor, wrongRate:0});
  assert.equal(snapshot.discipline, 'archery');
  const result = Match.encounter(snapshot, {...options,trials:1});
  assert.equal(result.row.effectiveRank,105);
  assert.deepEqual(actor,saved);
  assert.throws(()=>Match.scenario({character:actor,discipline:'swords'}), /equipped weapon/);
  assert.throws(()=>Match.scenario({character:actor,skill:2}), /snapshot owns/);
  assert.throws(()=>Match.character(Match.scenario({skill:70,level:1})), /cannot support/);
});

test('town hunts carry money, wounds and earned XP through the two-hour boundary', () => {
  const c = Match.scenario({opponent:'b101',study:'hunt',service:'town',skill:70,wrongRate:.1});
  const result = Match.hunt(c,{...options,trials:1});
  const [session] = result.sessions;
  assert.equal(session.elapsedSeconds,7200);
  assert.equal(session.status,'survived');
  assert(session.kills > 5 && session.spent > 0);
  assert.equal(session.xp,session.kills);
  assert.equal(result.netGoldPerScheduledHour,(session.gold-session.spent)/2);
});

test('paired hunt net includes failed sessions and operating costs',()=>{
  const control=[{seed:1,gold:40,spent:10},{seed:2,gold:0,spent:10,status:'loss'}];
  const candidate=[{seed:1,gold:60,spent:10},{seed:2,gold:0,spent:20,status:'loss'}];
  const paired=Study.pairedHuntNet(control,candidate);
  assert.equal(paired.change,2.5);
  assert.equal(paired.relative,.5);
  assert.deepEqual(paired.interval,{low:-5,high:10});
  assert.throws(()=>Study.pairedHuntNet(control,[...candidate].reverse()),/seeds/);
});
test('a rounded travel boundary does not start an extra zero-time battle',()=>{
  let calls=0;
  const summary=Study.runHunt({initialState:{},seed:1729,seconds:7200,betweenSeconds:5,run(){
    calls++;
    return {status:'win',activeSeconds:7195-1e-11,sqlSeconds:0,
      damageTaken:0,heals:0,queries:0,gold:9,xp:0,state:{}};
  }});
  assert.equal(calls,1);
  assert.equal(summary.elapsedSeconds,7200);
  assert.equal(summary.gold,9);
});
test('a finite camp rotates native lives and does not send a healthy hunter on fixed healer trips',()=>{
  const c=Match.scenario({opponent:'lair:L5b:l13',camp:'L5b',study:'hunt',service:'as-needed',
    discipline:'magery',skill:95,level:42,specialized:true,mastered:true,kit:'robe',tactics:'counter',wrongRate:0});
  const [session]=Match.hunt(c,{...options,trials:1}).sessions;
  assert.equal(session.status,'survived');
  assert.equal(session.elapsedSeconds,7200);
  assert.ok(session.time.waiting>0);
  assert.ok(session.kills>0&&session.kills<=15*15);
  assert.equal(session.time.service,0);
  assert.ok(session.time.manaReclaimed>0);
});

test('invalid policy cannot silently change grades', () => {
  assert.equal(policy({challenge:{minDeath:.12}}).challenge.maxDeath,.25);
  assert.throws(()=>policy({hunt:{minSurvival:1.1}}), /target/);
  assert.throws(()=>policy({routine:{minDeath:.9}}), /interval/);
  assert.throws(()=>policy({arbitrary:{}}), /group/);
});
