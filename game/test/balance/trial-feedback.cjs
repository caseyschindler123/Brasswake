'use strict';

const fs = require('node:fs');
const assert = require('node:assert/strict');
const { runBattle } = require('./engine.cjs');
const { entity } = require('./catalog.cjs');
const Dojo = require('../../src/dojo');

const [input, output] = process.argv.slice(2);
assert(input, 'Provide an earned arrival/readiness saves JSONL');
const saves = fs.readFileSync(input, 'utf8').trim().split(/\r?\n/).map(JSON.parse);
const opponents = Object.fromEntries([1, 2].map(r => {
  const keeper = entity(`dungeon:${r}:k${r}`);
  assert(keeper.storyKeeper, 'Expected the regional story keeper');
  const dojo = { kind: 'master', r, name: Dojo.MASTERS[r - 1].name, id: 'ranked-dojo:' + r, rankedOpponent: true };
  return [r, { keeper, dojo }];
}));
function median(values) {
  if (!values.length) return null;
  const sorted = values.toSorted((a, b) => a - b);
  const low = Math.floor((sorted.length - 1) / 2), high = Math.ceil((sorted.length - 1) / 2);
  return (sorted[low] + sorted[high]) / 2;
}
const rows = [];
for (const { discipline, seed, r, stage, state } of saves) {
  assert(opponents[r] && ['arrival', 'ready'].includes(stage), 'Unknown snapshot group');
  for (const [kind, opponent] of Object.entries(opponents[r])) {
    const tactics = ['archery', 'magery'].includes(discipline) ? 'kite' : 'stand';
    const result = runBattle({ state, entity: opponent, seed, start: 'normal', tactics, heal: 'draught',
      healThreshold: .5, wrongRate: .1, querySeconds: 20, trace: true });
    const hint = result.events.find(event => event.guardFeedback);
    const secondsAfterHint = hint
      ? Math.round(result.activeSeconds + result.sqlSeconds - hint.activeSeconds - hint.sqlSeconds) : null;
    rows.push({ discipline, seed, r, stage, kind, status: result.status, totalQueries: result.queries,
      firstHintQuery: hint ? hint.sqlSeconds / 20 : null, secondsAfterHint });
  }
}
const report = [];
for (const r of [1, 2]) for (const stage of ['arrival', 'ready']) for (const kind of ['keeper', 'dojo']) {
  const group = rows.filter(row => row.r === r && row.stage === stage && row.kind === kind);
  const seen = group.filter(row => row.firstHintQuery !== null);
  const lossesWithHint = seen.filter(row => row.status !== 'win');
  report.push({ r, stage, kind, attempts: group.length, sawHint: seen.length,
    medianFirstHintQuery: median(seen.map(row => row.firstHintQuery)),
    hintOnFirstQuery: seen.filter(row => row.firstHintQuery === 1).length,
    medianSecondsBeforeLosingAttemptEnded: median(lossesWithHint.map(row => row.secondsAfterHint)),
    wins: group.filter(row => row.status === 'win').length, winsWithHint: seen.length - lossesWithHint.length });
}
if (output) fs.writeFileSync(output, JSON.stringify({ report, rows }, null, 2) + '\n');
console.table(report);
