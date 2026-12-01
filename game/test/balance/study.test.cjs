'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { summarize, wilson, gradeDifficulty, gradeBalance, gradeAdvantage, runHunt, summarizeHunts } = require('./study.cjs');

function trial(status, fields = {}) {
  return { status, activeSeconds: 10, sqlSeconds: 20, gold: 0, queries: 2, heals: 0,
    damageTaken: 0, skillGain: 0, ...fields };
}

test('a rounded end-of-hunt timestamp retains partial fight costs and counts survival', () => {
  const h=runHunt({seconds:7200,seed:1,run:()=>trial('timeout',{
    activeSeconds:10,sqlSeconds:7189.999999999,heals:2
  })});
  assert.equal(h.elapsedSeconds,7200);assert.equal(h.status,'survived');
  assert.equal(h.partialBattle,true);assert.equal(h.heals,2);
});

test('reports elapsed time, winner healing and gold including zero-drop wins', () => {
  const s = summarize([
    trial('win', { heals: 2, gold: 10, sqlSeconds: 30 }),
    trial('win'), trial('death', { heals: 4 }), trial('escape'), trial('timeout'),
  ]);
  assert.equal(s.deathRate, .2);
  assert.equal(s.timeouts, 1);
  assert.equal(s.escapes, 1);
  assert.deepEqual(s.healCountsOnWins, { 0: 1, 2: 1 });
  assert.equal(s.healsOnWins.mean, 1);
  assert.equal(s.gold.mean, 2);
  assert.equal(s.goldOnWins.mean, 5);
  assert.equal(s.goldDropRateOnWins, .5);
  assert.equal(s.elapsedSeconds.p50, 30);
  assert.equal(s.elapsedOnWins.p50, 35);
  assert.ok(s.riskInterval.high > s.deathInterval.high);
  assert.equal(summarize([trial('death')]).healsOnWins, null);
  assert.throws(() => summarize([trial('death', { sqlSeconds: -2 })]), /sqlSeconds/);
});

test('zero deaths still has uncertainty and observed difficulty is independent of the requested target', () => {
  const ten = summarize(Array(10).fill(trial('win')));
  assert.equal(wilson(0, 10).low, 0);
  assert.ok(wilson(0, 10).high > .27);
  assert.equal(wilson(10, 10).high, 1);
  assert.equal(gradeDifficulty(ten).label, 'routine');
  assert.equal(gradeDifficulty(ten).confidence, 'crosses bands');
  assert.equal(gradeBalance(ten).label, 'uncertain');
  const many = summarize(Array(500).fill(trial('win')));
  assert.equal(gradeBalance(many).label, 'within target');
  assert.equal(gradeDifficulty(many).confidence, 'resolved');
  assert.equal(gradeBalance(many, { minDeath: .05, maxDeath: .25 }).label, 'below target');
  assert.equal(gradeBalance(summarize(Array(500).fill(trial('timeout')))).label, 'uncertain');
});

test('paired grading checks both directional improvements and degraded wins', () => {
  const base = Array.from({ length: 500 }, (_, seed) => trial('death', { seed }));
  const improvement = base.map(t => ({ ...t, status: t.seed < 100 ? 'win' : 'death' }));
  const g = gradeAdvantage(base, improvement);
  assert.equal(g.change, .2);
  assert.equal(g.label, 'within target');
  assert.ok(g.interval.low < g.change && g.interval.high > g.change);
  assert.equal(gradeAdvantage(improvement, base).label, 'below target');
  assert.equal(gradeAdvantage(base, base).label, 'below target');
  assert.equal(gradeAdvantage(base.slice(0, 5), base.slice(0, 5)).label, 'uncertain');
  assert.equal(gradeAdvantage(base.map(t => ({ ...t, status: 'timeout' })), improvement).label, 'uncertain');
  assert.throws(() => gradeAdvantage(base, [...base].reverse()), /seeds/);
});

test('a hunt carries remaining HP and supplies, counts the lethal encounter, and stops there', () => {
  const initialState = { hp: 20, bandages: 2 }, seeds = [];
  function run({ state, seed }) {
    seeds.push(seed);
    state.hp -= 9;
    const heals = Number(state.bandages > 0);
    state.bandages -= heals;
    return trial(state.hp > 0 ? 'win' : 'death', { state, heals, gold: state.hp > 0 ? 5 : 0 });
  }
  const result = runHunt({ run, initialState, seed: 12, betweenSeconds: 3 });
  assert.equal(result.status, 'death');
  assert.equal(result.kills, 2);
  assert.equal(result.heals, 2);
  assert.equal(result.elapsedSeconds, 96);
  assert.equal(result.gold, 10);
  assert.equal(new Set(seeds).size, 3);
  assert.deepEqual(initialState, { hp: 20, bandages: 2 });
  assert.deepEqual(runHunt({ run, initialState, seed: 12, betweenSeconds: 3 }), result);
  assert.deepEqual(seeds.slice(0, 3), seeds.slice(3));
});

test('censors a battle that would finish after the horizon, including its terminal payout', () => {
  const run = ({ state }) => trial('win', { gold: 10, state });
  const hunt = runHunt({ run, initialState: {}, seed: 0, seconds: 45, betweenSeconds: 10 });
  assert.equal(hunt.elapsedSeconds, 45);
  assert.equal(hunt.status, 'survived');
  assert.equal(hunt.kills, 1);
  assert.equal(hunt.gold, 10);
  assert.equal(hunt.partialBattle, true);
  const expired = runHunt({ run: () => trial('timeout'), initialState: {}, seed: 1, seconds: 60 });
  const mixed = summarizeHunts([hunt, { ...hunt, status: 'timeout' }]);
  assert.equal(expired.status, 'timeout');
  assert.equal(mixed.timeouts, 1);
  assert.equal(mixed.interval.high, 1);
  assert.equal(mixed.survivalRate, .5);
  assert.equal(mixed.label, 'uncertain');
  assert.throws(() => summarizeHunts([hunt, expired]), /horizons/);
  assert.throws(() => runHunt({ run: () => trial('win'), seed: 12, seconds: 7200 }), /carry state/);
});
