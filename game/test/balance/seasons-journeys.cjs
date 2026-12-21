'use strict';

const assert = require('node:assert/strict');
const {isDeepStrictEqual} = require('node:util');

const seasons = ['spring', 'summer', 'autumn', 'winter'];
const phases = ['dawn', 'day', 'dusk', 'night'];
const disciplines = [
  'swords', 'fencing', 'archery', 'magery', 'thief', 'locksmith', 'farming',
  'foraging', 'taming', 'fishing', 'smithing', 'carpentry', 'alchemy', 'inscription'
];

function calendarObservation(host, region) {
  const snapshot = host.calendar?.();
  if (snapshot == null) return {season: 'spring', phase: 'day', observed: false};
  assert(seasons.includes(snapshot.season) && phases.includes(snapshot.phase), 'Invalid calendar state');
  for (const key of ['elapsedMs', 'absoluteDay', 'year', 'day']) {
    assert(Number.isSafeInteger(snapshot[key]) && snapshot[key] >= 0, 'Invalid calendar ' + key);
  }
  assert(snapshot.year >= 1 && snapshot.day >= 1 && snapshot.day <= 10, 'Invalid calendar date');
  assert(snapshot.fraction >= 0 && snapshot.fraction < 1, 'Invalid fraction of day');
  const weather = host.weather?.(region);
  if (weather != null) {
    assert(typeof weather.kind === 'string' && weather.intensity >= 0 && weather.intensity <= 1, 'Invalid weather state');
  }
  return {...snapshot, observed: true, weather};
}

async function observeJourney(adapter, testCase) {
  // The adapter supplies observations from the runtime after committing actions.
  const opening = await adapter.readBalances();
  const outcome = await adapter.play(testCase);
  assert(Array.isArray(outcome.events), 'Adapter did not supply an event trace');
  const closing = await adapter.readBalances();
  return {...outcome, caseId: testCase.id, opening, closing};
}

async function observeArm(name, manifest, builder) {
  const before = structuredClone(await builder.fingerprint());
  const runs = [];
  for (const input of manifest.cases) {
    const adapter = await builder.openCase(structuredClone(input));
    let run;
    try {
      run = typeof adapter.unavailable === 'string' && adapter.unavailable.trim()
        ? {caseId: input.id, status: 'unavailable', reason: adapter.unavailable, events: []}
        : await observeJourney(adapter, structuredClone(input));
    } finally {
      await adapter.close?.();
    }
    const observation = {...run, input};
    await builder.recordCase?.(structuredClone(observation));
    runs.push(observation);
  }
  const after = await builder.fingerprint();
  return {...before, version: 1, name, sourceChangedDuringRun: !isDeepStrictEqual(before, after), runs};
}

module.exports = {calendarObservation, observeJourney, observeArm, disciplines};
