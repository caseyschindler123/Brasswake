'use strict';

const jobs = ['farming', 'foraging', 'taming', 'fishing', 'smithing', 'carpentry',
  'alchemy', 'inscription', 'locksmith', 'thief'];

function confirmationTemplate() {
  const {fingerprints} = require('./seasons-control-cases.json');
  const cases = jobs.flatMap(discipline => [
    ['hour', {rank: 0, minutes: 60, accuracy: .9, responseSeconds: 20, allocateEarned: true}],
    ['slow-hour', {rank: 0, minutes: 60, accuracy: .7, responseSeconds: 30, allocateEarned: true}],
    ['master-hour', {rank: 95, minutes: 60, accuracy: .9, responseSeconds: 20}]
  ].map(([name, config]) => ({
    id: 'issued-' + discipline + '-' + name, group: 'issued-' + discipline + '-' + name,
    discipline, routeId: 'scheduled-local-work', policy: {driver: 'career-contract', config}
  })));
  for (const [discipline, minutes, delay] of [
    ['farming', 3600, 20], ['foraging', 4200, 30], ['fishing', 4200, 30], ['smithing', 4200, 30]
  ]) {
    cases.push({id: 'issued-' + discipline + '-' + minutes, group: 'issued-' + discipline + '-' + minutes,
      discipline, routeId: 'scheduled-local-work', policy: {driver: 'career-contract',
        config: {minutes, responseSeconds: delay, accuracy: .9, allocateEarned: true, allowCap: true}}});
  }
  for (const [discipline, region, seasons, spans] of [
    ['foraging', 4, ['spring', 'winter'], [30, 60, 3600, 4200]],
    ['fishing', 1, ['spring', 'winter'], [30, 60]],
    ['taming', 1, ['spring', 'winter'], [30, 60]]
  ]) {
    for (const season of seasons) for (const sessionMinutes of spans) {
      if (sessionMinutes > 60 && season !== 'spring') continue;
      const id = 'specialist-' + discipline + '-' + season + '-' + sessionMinutes;
      cases.push({id, group: id, discipline, routeId: 'modeled-public-regional-route',
        policy: {driver: discipline === 'fishing' ? 'specialist-fishing' : 'specialist-field',
          config: {region, season, sessionMinutes, querySeconds: sessionMinutes > 60 ? 30 : 20, wrongRate: .1}}});
    }
  }
  return {
    fingerprints: {...fingerprints, geography: fingerprints.geography.filter(file => !file.endsWith('/boat_routes.js'))},
    caseSeeds: {confirmation: [73129, 90191, 30299]}, cases, routeLegs: []
  };
}

function browserConfirmationTemplate() {
  const {fingerprints} = confirmationTemplate();
  const menu = id => '[data-menu-page="' + id + '"]:visible';
  const action = (page, id, target) => ({kind: 'click', selector: menu(page) +
    ' [data-menu-action="' + id + '"][data-menu-target="' + target + '"]'});
  const nursery = {kind: 'contact', actorKind: 'farmnursery', region: 1, expect: {selector: menu('services.town')}};
  const openOrders = [
    nursery, {kind: 'click', selector: menu('services.town'), button: 'Visit nursery'},
    action('field.teaching', 'farm-service', 'career-orders')
  ];
  const walk = {
    id: 'independent-public-market-leg', seed: 73129, cohort: 'confirmation', group: 'observed-market-leg',
    discipline: 'travel', routeId: 'public-market-baker',
    policy: {driver: 'browser', steps: [{kind: 'contact', actorKind: 'farmmarket', region: 1,
      expect: {selector: menu('market')}, routeLeg: {routeId: 'public-market-baker', direction: 'outbound', mode: 'foot'}}]}
  };
  const work = {
    id: 'independent-earned-apprentice-wage', seed: 90191, cohort: 'confirmation', group: 'observed-issued-wage',
    discipline: 'alchemy', routeId: 'public-nursery-desk', policy: {driver: 'browser', steps: [
      ...openOrders, action('profession.orders', 'inspect', 'alchemy-0'), action('profession.order', 'run', 'alchemy-0'),
      {kind: 'close-public-menu'}, {kind: 'wait', ms: 1200, noWork: true},
      {kind: 'career-walk', productive: true}, ...openOrders,
      {kind: 'career-open-stage', expect: {selector: '#enc:visible'}},
      {kind: 'sql', answer: 'reference', responseMs: 20000, productive: true,
        cashCategory: 'wage', expect: {selector: '#enc:visible', text: 'Work paid'}}
    ]}
  };
  const forage = {
    id: 'independent-public-oat-harvest-sale', seed: 30299, cohort: 'confirmation', group: 'observed-field-sale',
    discipline: 'foraging', routeId: 'public-field-baker', policy: {driver: 'browser', fixture: 'prepared-open-field', steps: [
      {kind: 'contact', actorKind: 'farmplant', publicCrop: 'oats', region: 1, expect: {selector: '#enc:visible'}},
      {kind: 'sql', answer: 'reference', responseMs: 20000, productive: true, requireProduct: 'oat-bundles'},
      {kind: 'click', selector: '#enc:visible', button: 'Continue'},
      {kind: 'contact', actorKind: 'farmmarket', region: 1, expect: {selector: menu('market')}},
      action('market', 'toggle', 'oats'),
      {kind: 'click', selector: menu('market'), button: 'Sell', last: true,
        cashCategory: 'sale', expect: {selector: menu('market'), text: 'Baker paid your household'}}
    ]}
  };
  return {fingerprints, cases: [walk, work, forage],
    routeLegs: [{routeId: 'public-market-baker', direction: 'outbound', mode: 'foot'}]};
}

module.exports = {confirmationTemplate, browserConfirmationTemplate};
