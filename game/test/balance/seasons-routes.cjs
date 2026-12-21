'use strict';

const assert = require('node:assert/strict');

function summarizeRoutes(cases, runs, expected) {
  const coverage = new Map();
  const dimensions = [undefined, 'spring', 'summer', 'autumn', 'winter', 'unobserved'];
  for (const {routeId, direction, mode, season} of expected) {
    assert(typeof routeId === 'string' && routeId.length, 'Missing planned route identity');
    assert(['outbound', 'return'].includes(direction) && typeof mode === 'string' && mode.length, 'Invalid planned leg');
    assert(dimensions.includes(season), 'Invalid planned route season');
    const key = JSON.stringify([routeId, direction, mode, season]);
    assert(!coverage.has(key), 'Duplicate planned route leg');
    coverage.set(key, {routeId, direction, mode, season, arrived: 0, failed: 0, attempts: []});
  }
  for (const testCase of cases) {
    for (const result of runs[testCase.id]?.routes ?? []) {
      const seasons = result.season === undefined ? [undefined] : [undefined, result.season];
      for (const season of seasons) {
        const entry = coverage.get(JSON.stringify([result.routeId, result.direction, result.mode, season]));
        if (!entry) continue;
        entry[result.arrived ? 'arrived' : 'failed']++;
        entry.attempts.push({
          caseId: testCase.id, seed: testCase.seed, durationMs: result.durationMs, season: result.season,
          reason: result.reason
        });
      }
    }
  }
  return [...coverage.values()].map(entry => ({
    ...entry,
    status: entry.failed ? 'failed' : entry.arrived ? 'observed' : 'missing'
  }));
}

module.exports = {summarizeRoutes};
