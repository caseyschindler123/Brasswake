'use strict';

const jobs = ['farming', 'foraging', 'taming', 'fishing', 'smithing', 'carpentry',
  'alchemy', 'inscription', 'locksmith', 'thief'];
const standard = {region: 1, season: 'spring', minutes: 60, accuracy: .9, responseSeconds: 20};

function careerTemplate() {
  const {fingerprints} = require('./seasons-control-cases.json');
  const profiles = [
    ...[0, 25, 45, 70, 95, 100, 120].map(rank => [String(rank), {rank}]),
    ['slow-60', {rank: 0, accuracy: .6, responseSeconds: 30}],
    ['quick-75', {rank: 0, accuracy: .75, responseSeconds: 10}],
    ['expert-100', {rank: 0, accuracy: 1, responseSeconds: 10}],
    ['winter-70', {rank: 70, season: 'winter'}],
    ['earned-0', {rank: 0, allocateEarned: true}]
  ];
  const cases = jobs.flatMap(discipline => profiles.map(([profile, policy]) => {
    const id = discipline + '-' + profile;
    return {id, seed: 1729, discipline, routeId: 'local-' + discipline + '-employer',
      group: id, cohort: 'tuning', policy: {driver: 'career-contract', config: {...standard, ...policy}}};
  }));
  const geography = fingerprints.geography.filter(file => !file.endsWith('/boat_routes.js'));
  return {fingerprints: {...fingerprints, geography}, cases, routeLegs: []};
}

module.exports = {careerTemplate};
