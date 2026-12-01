'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const { runBattle } = require('./engine.cjs');
const { entity } = require('./catalog.cjs');
const { wilson } = require('./study-grades.cjs');
const Dojo = require('../../src/dojo.js');

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  trials: { type: 'string', default: '128' },
  seed: { type: 'string', default: '204220' },
} });
const trials = Number(values.trials), seed = Number(values.seed);
assert(positionals.length && Number.isSafeInteger(trials) && trials > 0 && Number.isSafeInteger(seed) && seed > 0,
  'Provide one or more earned *-saves.jsonl files and positive --trials and --seed');

const rows = positionals.flatMap(file => fs.readFileSync(file, 'utf8').trim().split(/\r?\n/).map(JSON.parse))
  .filter(save => save.r === 8 && save.stage === 'ready');
assert(rows.length, 'Aldermoot readiness saves are required');
const dojo = { id: 'ranked-dojo:8', name: Dojo.MASTERS[7].name, kind: 'master', rankedOpponent: true, r: 8 };
const council = entity('examiner:8');
const cases = [85, 90, 93, 95, 98, 100].map(skill => ({ skill, opponent: dojo, wrongRate: skill === 85 ? 0 : .1 }));
cases.push({ skill: 45, opponent: council, wrongRate: 0 });
const rounded = value => Number(value.toFixed(2));
const results = [];

for (const [discipline, cohort] of Map.groupBy(rows, row => row.discipline)) {
  const ordered = cohort.toSorted((a, b) => a.snapshot.gear.combatScore - b.snapshot.gear.combatScore || a.seed - b.seed);
  for (const [gearBand, fraction] of [['median', .5], ['upper quartile', .75]]) {
    const source = ordered[Math.ceil(fraction * ordered.length) - 1];
    assert(source.state.dj?.[7]?.ranked, 'Earned fixture is missing the preceding rank');
    for (const { skill, opponent, wrongRate } of cases) {
      const state = structuredClone(source.state);
      for (const skillId of ['swords', 'fencing', 'archery', 'magery']) {
        state.sk[skillId] = skillId === discipline ? skill : Math.min(state.sk[skillId] || 0, skill);
      }
      // These are strength controls. The Council's access path is exercised in the campaign.
      const total = { win: 0, loss: 0, death: 0, escape: 0, timeout: 0 };
      let damage = 0, healsOnWin = 0, queries = 0;
      const elapsed = [];
      for (let i = 0; i < trials; i++) {
        const result = runBattle({ state, entity: opponent, seed: seed + i, wrongRate, querySeconds: 20,
          heal: 'draught', healThreshold: .5, tactics: ['archery', 'magery'].includes(discipline) ? 'kite' : 'stand' });
        total[result.status]++;
        queries += result.queries;
        damage += result.damageTaken;
        if (result.status === 'win') healsOnWin += result.heals;
        elapsed.push(result.activeSeconds + result.sqlSeconds);
      }
      elapsed.sort((a, b) => a - b);
      results.push({ discipline, gearBand, sourceSeed: source.seed, gear: source.snapshot.gear, skill,
        opponent: opponent.name, wrongRate, total, winInterval: wilson(total.win, trials),
        meanDamage: rounded(damage / trials), meanQueries: rounded(queries / trials),
        meanHealsOnWin: total.win ? rounded(healsOnWin / total.win) : null,
        medianSeconds: rounded(elapsed[Math.ceil(elapsed.length / 2) - 1]) });
    }
  }
}
console.log(JSON.stringify({ trials, seed, results }, null, 2));
