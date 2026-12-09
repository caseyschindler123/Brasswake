'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Levels = require('../../src/character_levels');
const {referenceGrades} = require('./sql-reference.cjs');
const {policy, runCases} = require('./run.cjs');
const Match = require('./matchup.cjs');
const Study = require('./study.cjs');
const options = {seed:1729, trials:2, querySeconds:20, policy:policy()};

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

test('actual kill awards XP, capped win preserves XP, no passive investment', () => {
  for (const [level, xp] of [[1,1],[70,0]]) {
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

test('invalid policy cannot silently change grades', () => {
  assert.equal(policy({challenge:{minDeath:.12}}).challenge.maxDeath,.25);
  assert.throws(()=>policy({hunt:{minSurvival:1.1}}), /target/);
  assert.throws(()=>policy({routine:{minDeath:.9}}), /interval/);
  assert.throws(()=>policy({arbitrary:{}}), /group/);
});
