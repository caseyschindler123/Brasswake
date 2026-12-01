'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { REGIONS } = require('../../src/quests.js');

function percentile(values, fraction) {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(fraction * sorted.length) - 1)] ?? '—';
}

const median = values => percentile(values, .5);
const rate = (wins, starts) => starts ? `${wins}/${starts}` : '—';
const magic = (gear, slot) => gear.items.find(item => item.slot === slot)?.enchant ?? 0;
const cases = process.argv.slice(2);
assert(cases.length, 'Provide one or more eight-region JSON summary files');
const journeys = [];
const receipts = new Set();
let referencePolicy;
for (const file of cases) {
  const summary = JSON.parse(fs.readFileSync(file, 'utf8'));
  const { meta } = summary;
  assert.equal(meta.regionCount, 8, 'This report needs an eight-region result');
  assert(!meta.sourceChangedDuringRun, 'The source changed during ' + file);
  const { runtimeSha256, repeatsPerBlock, maxOutings, recoveryPolicy, policy, readiness, model } = meta;
  const policyKey = JSON.stringify({ runtimeSha256, repeatsPerBlock, maxOutings, recoveryPolicy, policy, readiness, model });
  referencePolicy ??= policyKey;
  assert.equal(policyKey, referencePolicy, 'Cannot pool receipts from different source or study settings');
  const raw = fs.readFileSync(file.replace(/\.json$/, '.jsonl'), 'utf8').trim().split(/\r?\n/).map(JSON.parse);
  for (const journey of raw) {
    const receipt = journey.discipline + ':' + journey.seed;
    assert(!receipts.has(receipt), 'Duplicate journey ' + receipt);
    receipts.add(receipt);
    journeys.push(journey);
  }
}

function summarize(played, region) {
  const reached = played.filter(journey => journey.earned[region - 1]);
  const rows = reached.map(journey => journey.earned[region - 1]);
  const readyJourneys = reached.filter(journey => journey.earned[region - 1].stages.ready);
  const ready = readyJourneys.map(journey => journey.earned[region - 1].stages.ready);
  const rare = ({ finds }) => ['rare', 'epic', 'legendary'].reduce((count, grade) => count + (finds.hunt.rarity[grade] || 0), 0);
  const cumulativeRare = readyJourneys.map(journey => {
    const cleared = journey.earned.slice(0, region - 1);
    return cleared.reduce((total, row) => total + rare(row.exit), 0) + rare(journey.earned[region - 1].stages.ready);
  });
  const named = rows.reduce((total, row) => total + Object.values(row.exit.finds).reduce((finds, source) =>
    finds + Object.values(source.named ?? {}).reduce((count, value) => count + value, 0), 0), 0);
  const total = key => median(ready.map(row => row[key]));
  const first = key => median(rows.flatMap(row => row.stages[key]?.trips ?? []));
  return [
    rate(ready.length, reached.length), rate(reached.length, played.length), first('firstKeeper'), first('firstDojo'),
    total('trips'), total('kills'), total('skill'), total('huntMinutes'), percentile(ready.map(row => row.huntMinutes), .9),
    total('gold'), total('bankGold'), total('draughtCost'), total('gearCost'), total('enchantCost'),
    median(ready.map(rare)), median(cumulativeRare), named,
    median(ready.map(row => magic(row.gear, 'weapon'))) + '/' + median(ready.map(row => magic(row.gear, 'armor'))),
    rate(rows.filter(row => row.examiner?.won).length, rows.filter(row => row.examiner).length),
  ];
}

const columns = ['Region', 'Build', 'Ready / entered', 'Entered / cohort', 'First keeper trips', 'First dojo trips',
  'Ready trips', 'Kills', 'Skill', 'Hunt min p50', 'p90', 'Spendable gold', 'Bank', 'Draughts gold', 'Gear gold',
  'Enchanting gold', 'Local rare-grade hunt finds', 'Cumulative rare-grade hunt finds', 'Named finds across cohort',
  'Equipped enchantment weapon/body', 'Examiner wins / qualified'];
const line = values => '| ' + values.join(' | ') + ' |';
console.log(line(columns));
console.log(line(columns.map(() => '---')));
for (const { id, name } of REGIONS) {
  console.log(line([name, 'All', ...summarize(journeys, id)]));
  const byBuild = Map.groupBy(journeys, journey => journey.discipline);
  for (const [build, cohort] of byBuild) console.log(line([name, build, ...summarize(cohort, id)]));
}
const finishers = journeys.filter(journey => journey.earned[7]?.examiner?.won);
const sum = (journey, key) => journey.earned.reduce((total, row) => total + row.exit[key], 0);
console.log('');
console.log(`Council wins ${rate(finishers.length, journeys.length)} from the original cohort.`);
console.log(`Finishers spent median ${median(finishers.map(journey => sum(journey, 'huntMinutes')))} hunting minutes across ${median(finishers.map(journey => sum(journey, 'trips')))} outings, with ${median(finishers.map(journey => journey.earned[7].exit.skill))} ending skill.`);
