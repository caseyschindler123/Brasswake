'use strict';

const revision = 'f883015e992d892af0fdc29bfffbd10e7266f1f0';
const jobs = ['farming', 'foraging', 'taming', 'fishing', 'smithing', 'carpentry',
  'alchemy', 'inscription', 'locksmith', 'thief'];

function incomeTemplate(mode) {
  const {fingerprints} = require('./seasons-confirmation-cases.cjs').confirmationTemplate();
  const cases = [];
  const add = (discipline, name, driver, config) => {
    const id = discipline + '-' + name;
    cases.push({id, group: id, discipline, routeId: driver, policy: {
      driver, config, ...(driver === 'combat-replay' && {nativeRuntimeRevisions: [revision]})
    }});
  };
  const career = (discipline, name, config) => add(discipline, name, 'career-contract',
    {allocateEarned: true, allowCap: true, ...config});
  if (mode === 'sessions') {
    for (const discipline of jobs) career(discipline, 'issued-60m', {minutes: 60});
    for (const minutes of [5, 15, 30, 120]) career('alchemy', 'issued-' + minutes + 'm', {minutes});
    career('alchemy', 'slow-sql-60m', {responseSeconds: 30});
    career('alchemy', 'slow-sql-interrupted-60m', {responseSeconds: 30, interruptEvery: 3, interruptMs: 45000});
    for (const season of ['summer', 'winter']) {
      career('foraging', 'botanical-prepared-' + season, {rank: 70, fieldOrders: true, region: 6, season});
      for (const [rank, buyerRoute] of [[0, 'dedicated'], [95, 'dedicated'], [95, 'ordinary']]) {
        add('foraging', 'appraisal-' + season + '-' + rank + '-' + buyerRoute, 'specialist-field',
          {region: 6, rank, buyerRoute, season, sessionMinutes: 60, fixedRank: rank > 0});
      }
      add('fishing', 'coast-' + season, 'specialist-fishing', {region: 1, season, sessionMinutes: 120});
      add('taming', 'prepared-stall-' + season, 'specialist-field', {region: 1, season, sessionMinutes: 120});
    }
  } else if (mode === 'sustained') {
    career('farming', 'issued-60h', {minutes: 3600});
    career('smithing', 'issued-70h', {minutes: 4200});
    career('foraging', 'botanical-earned-60h', {minutes: 3600, fieldOrders: true, region: 6});
    for (const [name, config] of [['standard', {}], ['slower', {responseSeconds: 30}],
      ['interrupted', {responseSeconds: 30, interruptEvery: 3, interruptMs: 45000}]]) {
      career('alchemy', 'earned-level-70-' + name, {minutes: 19800, stopLevel: 70, ...config});
    }
    add('foraging', 'appraisals-earned-60h', 'specialist-field',
      {region: 6, buyerRoute: 'dedicated', sessionMinutes: 3600});
    add('foraging', 'appraisals-prepared-60h', 'specialist-field',
      {region: 6, buyerRoute: 'dedicated', sessionMinutes: 3600, rank: 95, fixedRank: true});
    for (const discipline of ['swords', 'fencing', 'archery', 'magery']) {
      add(discipline, 'earned-level-70', 'combat-replay', {endLevel: 70, endOutings: 450});
    }
  } else {
    throw Error('Choose income sessions or sustained');
  }
  return {fingerprints, cases, routeLegs: [], caseSeeds: {confirmation: [45107, 65309, 112129]}};
}

module.exports = {incomeTemplate};
