'use strict';

const assert = require('node:assert/strict');
const {readFileSync, writeFileSync} = require('node:fs');
const {summarize} = require('./seasons-matched-summary.cjs');
const {compareCases, distribution} = require('./seasons-compare.cjs');

const checkpoints = [.5, 1, 2, 5, 10, 20, 40, 60, 70];

function coverageSummary(arm) {
  const result = summarize(arm, checkpoints);
  const pairs = {};
  for (const [group, report] of Object.entries(result.groups)) {
    report.wageHours = Object.fromEntries(['first-public-wage', ...Array.from({length: 6}, (_, i) => 'public-wage-tier-' + (i + 1))]
      .map(mark => [mark, distribution(report.runs.map(run => run.milestones?.[mark]).filter(Number.isFinite))]));
    if (group.startsWith('coverage-archery-legal-')) {
      const bowHour = run => run.milestones?.['first-bow-equipped'];
      report.bowAcquisitionHours = distribution(report.runs.map(bowHour).filter(Number.isFinite));
      report.bowNotAcquired = report.runs.filter(run => !Number.isFinite(bowHour(run))).map(run => run.seed);
      report.bowAcquiredWindows = Object.fromEntries(checkpoints.map(hours => {
        const windows = report.runs.filter(run => bowHour(run) <= hours).map(run => run.windows[hours]).filter(Boolean);
        return [hours, {n: windows.length, netPerHour: distribution(windows.map(row => row.netPerHour)),
          afterCapitalPerHour: distribution(windows.map(row => row.afterCapitalPerHour)),
          xpPerHour: distribution(windows.map(row => row.xpPerHour))}];
      }));
    }
    if (!group.endsWith('-steady')) continue;
    const slower = result.groups[group.replace(/-steady$/, '-slower')];
    if (!slower) continue;
    const ids = report.runs.map(({seed}) => ({seed, id: seed}));
    const value = (rows, horizon, field) => Object.fromEntries(rows.map(run => [run.seed, run.windows?.[horizon]?.[field]]));
    pairs[group] = Object.fromEntries([.5, 1, 2, 60, 70].map(horizon => [horizon,
      Object.fromEntries(['netPerHour', 'afterCapitalPerHour', 'xpPerHour'].map(field => {
        const left = value(report.runs, horizon, field), right = value(slower.runs, horizon, field);
        return [field, compareCases(ids, left, right, x => x, undefined, 3)];
      }))]));
  }
  return {...result, pairedSlowerMinusSteady: pairs};
}

if (require.main === module) {
  const [output, ...files] = process.argv.slice(2);
  assert(output && files.length, 'Use seasons-coverage-summary.cjs output.json arm.json [arm.json...]');
  const result = files.map(file => coverageSummary(JSON.parse(readFileSync(file, 'utf8'))));
  writeFileSync(output, JSON.stringify(result, null, 2) + '\n', {flag: 'wx'});
}

module.exports = {coverageSummary};
