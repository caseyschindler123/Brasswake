'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {campaigns} = require('./progression-release-combat.cjs');
const {professions} = require('./progression-release-professions.cjs');
const {surveyEconomy, combatSummary} = require('./progression-release.cjs');

const base = {seed: 1729, samples: 1, querySeconds: 20, wrongRate: .1, endLevel: 50};

test('the seeded native campaign observes all gates and the first useful technique', () => {
  const result = campaigns({
    ...base, discipline: 'swords', arm: 'candidate', policy: 'coached', style: 'optimal', bonuses: 'gear',
    funded: false, outings: 140, endOutings: 150
  });
  const [run] = result.runs;
  assert.equal(result.fieldManifest.length, 8);
  assert.deepEqual(result.fieldManifest[5].sites.filter(([name]) => /^[HL]/.test(name)), [['L6a', 30], ['L6b', 26]]);
  assert(result.fieldManifest.every(region => region.unavailableCatalogSlots.length === 0));
  assert(result.fieldManifest.every(region => region.sites.every(([name]) => !/^H[2-8]$/.test(name))));
  assert.equal(run.regions.length, 8);
  for (const row of run.regions) {
    assert(row.win, row.name);
    assert(row.eligible.seconds <= row.attempt.seconds && row.attempt.seconds <= row.win.seconds);
    assert(row.winBeforeXp.xp <= row.win.xp, row.name);
  }
  const council = run.regions[7];
  assert(council.eligible.seconds >= council.arrival.seconds);
  assert(council.preparedRematch);
  // The level-5 milestone belonged to the former skill-50 threshold.
  // This seeded native route first allocates up to 46 at level 2.
  assert.equal(run.signature.minRank, 45);
  assert.deepEqual([run.signature.eligible.level, run.signature.eligible.skill], [2, 46]);
  assert.deepEqual([run.signature.equipped.level, run.signature.equipped.skill], [2, 46]);
  assert.deepEqual([run.signature.used.level, run.signature.used.skill], [2, 46]);
  assert(run.signature.used.damage > 0);
  assert(run.signature.used.seconds >= run.signature.equipped.seconds);
  assert(run.signature.equipped.seconds >= run.signature.learned.seconds);
  assert.equal(run.milestones[50].xp, 93000);
  const summary = combatSummary(result.runs);
  assert.equal(summary.levels[50].reached, 1);
  assert.equal(summary.levels[70].censored, 1);
});

test('finite founder and financed routes consume native work, and the hybrid also settles actual kills', () => {
  const scenarios = Object.fromEntries(['founder', 'financed', 'hybrid'].map(route => [
    route, professions({...base, route, maxHours: 3}).runs[0]
  ]));
  assert.equal(scenarios.founder.dwelling, null);
  assert(scenarios.founder.log.successfulPatches > 0);
  assert(scenarios.founder.log.nurserySuccesses > 0);
  assert(scenarios.founder.log.marketUnits > 0);
  assert.equal(scenarios.financed.dwelling.level, 1);
  assert(scenarios.financed.log.successfulLots > 0);
  assert(scenarios.hybrid.log.groveOrdinaryKills > 0);
  assert(scenarios.hybrid.log.combatRPGXP > 0);
  assert(scenarios.hybrid.log.cropRPGXP > 0);
  assert.equal(scenarios.hybrid.log.initialCombatPurse,0);
  assert.deepEqual(scenarios.hybrid.log.firstHunt,{
    level:2,skill:44,region:1,site:'H1',profile:'b101@1',rank:8,bandages:4,purse:0,outcome:'win',xp:8
  });
  assert.equal(scenarios.hybrid.log.combatDeaths,0);
  for (const run of Object.values(scenarios)) {
    assert.equal(run.final.xp, run.log.cropRPGXP + run.log.fieldRPGXP + run.log.nurseryRPGXP + run.log.combatRPGXP);
  }
});

test('rare opportunity sampling preserves native eligibility gates and the falling dry tail', () => {
  const result = surveyEconomy({seed: 1729, histories: 100, rolls: 200});
  for (const source of ['combat', 'profession']) {
    const rates = result.rates[source];
    assert.equal(rates.length, 8);
    assert.equal(rates[0].counts.blank, rates[0].rolls);
    assert.equal(rates[5].counts.mastery, 0);
    assert.equal(rates[6].counts.level, 0);
    for (const row of rates) assert.equal(Object.values(row.counts).reduce((a, b) => a + b, 0), row.rolls);
    const [first, second, third] = result.dryTail[source];
    assert(first.noLevelTome >= second.noLevelTome && second.noLevelTome >= third.noLevelTome);
  }
  assert.deepEqual(result.purchasePrices.level, [50000, 75000, 100000, 125000]);
});
