'use strict';

function matchedTemplate(mode, revision) {
  if (!['early', 'windows', 'gates'].includes(mode) || !/^[a-f0-9]{40}$/.test(revision || '')) {
    throw Error('Use matched early|windows|gates exact-sha output.json');
  }
  const {fingerprints} = require('./seasons-confirmation-cases.cjs').confirmationTemplate();
  const cases = [];
  const early = mode === 'early', gates = mode === 'gates';
  const hours = early ? 5 : gates ? 330 : 71;
  const add = (discipline, route, config, combat = false) => {
    const id = discipline + '-' + route;
    cases.push({id, group: id, discipline, routeId: route, policy: {
      driver: combat ? 'combat-replay' : 'career-contract', config,
      ...(combat && {nativeRuntimeRevisions: [revision]})
    }});
  };
  for (const interrupted of gates ? [false] : [false, true]) {
    const suffix = interrupted ? 'interrupted' : 'uninterrupted';
    const interrupt = interrupted ? {interruptEvery: 3, interruptMs: 45000} : {};
    for (const start of gates ? ['preset'] : ['preset', 'zero']) {
      const label = start + '-' + suffix;
      add('smithing', label, {calibrated: true, allocateEarned: true, allowCap: true,
        restMs: 0, deskMs: 12000, returnDeskMs: 8000, minutes: hours * 60, stopLevel: 70,
        ...(start === 'preset' && {startPreset: 'crafter'}), ...interrupt});
      add('swords', label, {marketPolicy: 'physical-stall', startProfile: start, maxHours: hours, endLevel: 70,
        outings: gates ? 750 : 320, endOutings: gates ? 2600 : 650,
        ...(interrupted && {interruptEvery: 3, interruptSeconds: 45})}, true);
    }
    if (gates) continue;
    add('foraging', 'botanical-zero-' + suffix, {calibrated: true, allocateEarned: true, allowCap: true,
      restMs: 0, deskMs: 12000, returnDeskMs: 8000, minutes: hours * 60, region: 6, fieldOrders: true,
      ...interrupt});
  }
  if (early) {
    add('swords', 'post-intro-control', {maxHours: hours, endLevel: 70, outings: 320, endOutings: 650}, true);
    add('swords', 'preset-legacy-market', {startProfile: 'preset', maxHours: hours, endLevel: 70, outings: 320, endOutings: 650}, true);
    add('swords', 'preset-near-market', {startProfile: 'preset', marketPolicy: 'physical-stall',
      matchedTime: {returnTown: 0}, maxHours: hours, endLevel: 70, outings: 320, endOutings: 650}, true);
    add('smithing', 'preset-rest-control', {startPreset: 'crafter', calibrated: true, restMs: 15000,
      returnDeskMs: 8000, allocateEarned: true, minutes: hours * 60});
  }
  return {fingerprints, cases, routeLegs: [],
    caseSeeds: {confirmation: gates ? [16381] : [16381, 74231, 91019]}};
}

module.exports = {matchedTemplate};
