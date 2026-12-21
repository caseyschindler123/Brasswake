'use strict';

const assert = require('node:assert/strict');

const modes = ['foot', 'horse', 'swim', 'ferry', 'riverboat', 'skiff', 'lugger', 'offshore', 'cave'];
const seasons = ['unobserved', 'spring', 'summer', 'autumn', 'winter'];

function openRoutes(document, source) {
  assert.equal(document.version, 1, 'Unknown measured-route format');
  assert.equal(document.revision, source.revision, 'Route capture is for another source');
  assert.equal(document.geography, source.geography, 'Route capture is for another geography');
  assert.match(document.captureBundle, /^[0-9a-f]{64}$/, 'Missing captured build digest');
  assert(['browser', 'physical-device'].includes(document.method), 'Expected actual runtime travel observations');
  const captures = new Map();
  for (const row of document.cases) {
    assert(typeof row.caseId === 'string' && !captures.has(row.caseId), 'Duplicate or missing route observation ID');
    captures.set(row.caseId, row);
  }
  return input => {
    const row = captures.get(input.id);
    if (!row) return {status: 'unavailable', reason: 'No measured route leg for case', events: []};
    assert.equal(row.seed, input.seed, 'Unmatched route seed');
    assert.equal(row.routeId, input.routeId, 'Unmatched stable route identity');
    assert.equal(row.direction, input.policy.direction, 'Unmatched route direction');
    assert.equal(row.mode, input.policy.mode, 'Unmatched route mode');
    assert(modes.includes(row.mode) && ['outbound', 'return'].includes(row.direction), 'Unknown route leg');
    assert(seasons.includes(row.season), 'Unknown route season');
    if (input.policy.season !== undefined) assert.equal(row.season, input.policy.season, 'Unmatched route season');
    assert(Number.isSafeInteger(row.elapsedMs) && row.elapsedMs > 0, 'Missing measured leg duration');
    assert(typeof row.arrived === 'boolean' && typeof row.interactionReached === 'boolean', 'Missing route endpoint result');
    const arrived = row.arrived && row.interactionReached;
    if (!arrived) assert(['blocked', 'refused', 'timeout', 'death', 'endpoint-unreachable', 'missed-service'].includes(row.reason),
      'Missing public route failure code');
    assert(Array.isArray(row.fees), 'Missing measured fees');
    const events = [
      {type: 'time', foreground: row.elapsedMs, productive: 0, skipped: 0,
        danger: row.dangerMs, effect: row.effectMs, season: row.season},
      {type: 'route', routeId: row.routeId, direction: row.direction, mode: row.mode, arrived,
        durationMs: row.elapsedMs, season: row.season, reason: arrived ? undefined : row.reason}
    ];
    row.fees.forEach(({receipt, account, gold}) => {
      assert(/^[a-zA-Z0-9_-]+$/.test(receipt ?? '') && Number.isSafeInteger(gold) && gold > 0, 'Invalid measured fee');
      events.push({type: 'gold', id: 'fee-' + receipt, season: row.season, category: 'operating-cost',
        postings: [{account, delta: -gold}]});
    });
    return {status: arrived ? 'completed' : 'failed', reason: arrived ? undefined : row.reason,
      opening: row.opening, closing: row.closing, events, method: document.method, captureBundle: document.captureBundle};
  };
}

function exportRoutes(arm) {
  assert.equal(arm.sourceChangedDuringRun, false, 'Unstable arm cannot export route captures');
  const cases = [];
  for (const run of arm.runs) {
    const legs = run.events.filter(event => event.type === 'route');
    if (!legs.length) continue;
    assert.equal(run.method, 'local-browser-actions', 'Use actual local browser route captures');
    assert.equal(legs.length, 1, 'Export each measured leg as a separate case');
    const [leg] = legs;
    const time = run.events.filter(event => event.type === 'time');
    const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
    assert.equal(sum(time, 'skipped'), 0, 'Route capture includes an environmental skip');
    assert.equal(sum(time, 'foreground'), leg.durationMs, 'Route duration must cover the whole measured case');
    const fees = run.events.filter(event => event.type === 'gold').flatMap(event => {
      assert.equal(event.category, 'operating-cost', 'Isolate route fees from earnings before export');
      return event.postings.map(({account, delta}) => ({receipt: event.id + '-' + account, account, gold: -delta}));
    });
    cases.push({caseId: run.caseId, seed: run.input.seed, routeId: leg.routeId,
      season: leg.season, mode: leg.mode, direction: leg.direction, arrived: leg.arrived,
      interactionReached: leg.arrived, reason: leg.reason, elapsedMs: leg.durationMs, fees,
      dangerMs: sum(time, 'danger'), effectMs: sum(time, 'effect'), opening: run.opening, closing: run.closing});
  }
  assert(cases.length > 0, 'The arm contains no exportable measured legs');
  return {version: 1, revision: arm.revision, geography: arm.geography, method: 'browser',
    captureBundle: arm.bundle, cases};
}

module.exports = {openRoutes, exportRoutes};
