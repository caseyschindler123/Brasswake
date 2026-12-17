'use strict';

const {plannedCases} = require('./menu-route-coverage');
const {historical, variants} = require('./menu-route-crosswalk');

const sizes = [[320, 640], [390, 720], [640, 320], [844, 390], [1280, 800]];
const laneOwners = Object.freeze({
  player: ['E', 'F'],
  places: ['G', 'I'],
  market: ['D', 'H'],
  activity: ['J'],
  session: ['K'],
  checks: ['C'],
});
const existing = Object.freeze(['M024', 'M036', 'M041', 'M046', 'M139', 'M147', 'M148']);
const caseKey = (id, variant = 'default') => variant === 'default' ? id : id + '.' + variant;

function plannedVariants() {
  return plannedCases().flatMap(plan => variants(historical[plan.id] ?? {kind: 'unmapped'})
    .map(([variant, expected]) => ({
      ...plan, variant, expected, key: caseKey(plan.id, variant),
      lane: existing.includes(plan.id) ? 'checks' :
        Object.keys(laneOwners).find(lane => laneOwners[lane].includes(plan.owner)),
    })));
}

function createDiscovery() {
  const planned = new Map(plannedVariants().map(row => [row.key, row]));
  const registered = new Map();
  return {
    add(lane, {id, variant = 'default', run}) {
      const key = caseKey(id, variant);
      const expected = planned.get(key);
      if (!expected || expected.id !== id || expected.variant !== variant)
        throw Error('Unknown gallery case or variant ' + key);
      if (expected.lane !== lane) throw Error(key + ' belongs to gallery lane ' + expected.lane);
      if (registered.has(key)) throw Error('Duplicate gallery fixture ' + key);
      if (typeof run !== 'function') throw Error('Missing gallery journey ' + key);
      registered.set(key, {...expected, run});
    },
    missing: () => [...planned.values()].filter(entry => !registered.has(entry.key)),
    unresolved: () => [...planned.values()].filter(({expected}) => !['page', 'scene'].includes(expected.kind)),
    cases: () => [...registered.values()].sort((a, b) => a.key.localeCompare(b.key)),
  };
}

module.exports = {sizes, laneOwners, existing, caseKey, plannedVariants, createDiscovery};
