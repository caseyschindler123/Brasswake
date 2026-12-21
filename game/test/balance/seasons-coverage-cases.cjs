'use strict';

const careers = {
  farming: null, foraging: null, taming: null, fishing: null, smithing: 'crafter', carpentry: 'crafter',
  alchemy: 'mage', inscription: null, locksmith: null, thief: 'thief'
};
const combat = ['swords', 'fencing', 'archery', 'magery'];
const seeds = [20113, 69073, 118409];

function coverageTemplate(mode, revision) {
  if (!['sessions', 'annual', 'botanical', 'hybrid', 'bow', 'bow-audit', 'trained'].includes(mode) || !/^[0-9a-f]{40}$/.test(revision || '')) {
    throw Error('Use coverage sessions|annual|botanical|hybrid|bow|bow-audit|trained exact-sha output.json');
  }
  const {fingerprints} = require('./seasons-confirmation-cases.cjs').confirmationTemplate();
  const cases = [];
  const add = (discipline, label, driver, config) => {
    const id = 'coverage-' + discipline + '-' + label;
    cases.push({id, group: id, discipline, routeId: label, policy: {driver, config,
      ...(driver === 'combat-replay' && {nativeRuntimeRevisions: [revision]})}});
  };
  const hours = mode === 'sessions' ? 2 : 71;
  const bowOnly = mode === 'bow' || mode === 'bow-audit' || mode === 'trained';
  const work = {calibrated: true, allocateEarned: true, allowCap: true, restMs: 0,
    deskMs: 12000, returnDeskMs: 8000, minutes: hours * 60};
  for (const [speed, seconds] of [['steady', 20], ['slower', 35]]) {
    if (mode === 'botanical' || mode === 'hybrid') {
      for (const harvestPlan of ['sale-only', 'issued-hybrid', 'delivery-hybrid']) {
        add('foraging', harvestPlan + '-' + speed, 'career-contract',
          {...work, responseSeconds: seconds, harvestPlan, region: 6, creationStart: true});
      }
      if (mode === 'botanical') add('foraging', 'mastery-survey-' + speed, 'career-contract',
        {...work, responseSeconds: seconds, harvestPlan: 'mastery-survey', region: 6, rank: 95, autoMastery: true});
      continue;
    }
    for (const discipline of bowOnly ? ['archery'] : combat) add(discipline, (mode === 'trained' ? 'trained-' : 'legal-') + speed, 'combat-replay',
      {marketPolicy: 'physical-stall', startProfile: 'preset', legalStart: true,
        querySeconds: seconds, maxHours: hours, endLevel: 70, outings: 450, endOutings: 800,
        ...(mode === 'trained' ? {startingWeapon: 'archery'} : bowOnly && {traceBowShop: true})});
    if (bowOnly) continue;
    for (const [discipline, startPreset] of Object.entries(careers)) {
      add(discipline, 'public-' + speed, 'career-contract',
        {...work, responseSeconds: seconds, startPreset, creationStart: true});
    }
  }
  return {fingerprints, cases, routeLegs: [], caseSeeds: {confirmation: mode === 'bow-audit' ? [118409] : seeds}};
}

module.exports = {coverageTemplate};
