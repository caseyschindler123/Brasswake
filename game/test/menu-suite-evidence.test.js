'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {observedSample, indexSuiteObservations} = require('./menu-suite-evidence');
const {observerOptions} = require('./browser/menu-suite-observer');

test('suite observation is local opt-in and viewport overrides are geometry only', () => {
  assert.equal(observerOptions({}), null);
  assert.deepEqual(observerOptions({BW_MENU_OBSERVE: 'routes'}), {mode: 'routes', viewport: undefined});
  assert.deepEqual(observerOptions({BW_MENU_OBSERVE: 'geometry', BW_MENU_OBSERVE_SIZE: '640x320'}),
    {mode: 'geometry', viewport: [640, 320]});
  assert.throws(() => observerOptions({BW_MENU_OBSERVE: 'routes', BW_MENU_OBSERVE_SIZE: '390x720'}));
  assert.throws(() => observerOptions({BW_MENU_OBSERVE: 'geometry', BW_MENU_OBSERVE_SIZE: '1x12'}));
});

test('observation records have no target, input, URL, text, or saved state fields', () => {
  const sample = {
    pageId: 'bag.item', width: 390, height: 720,
    family: 'inventory', section: null,
    url: '/restore?token=secret', text: 'private text', targetId: 'actor-123',
    input: 'SELECT private_data', private: {saved: 'all player data'},
  };
  for (const mode of ['routes', 'geometry']) {
    const withMetrics = mode === 'geometry' ? {...sample,
      geometry: {panel: [1, 2, 10, 20], header: null, controls: 3, enabled: 2, under44: 1,
        overflowRegions: 0, arbitrary: 'secret'}} : sample;
    const observed = observedSample(withMetrics, mode);
    assert.deepEqual(Object.keys(observed), ['pageId', 'width', 'height', 'family', 'section',
      ...(mode === 'geometry' ? ['geometry'] : [])]);
    assert.equal(observed.geometry?.arbitrary, undefined);
  }
  assert.equal(observedSample({...sample, pageId: '<private query>'}, 'routes'), null);
});

test('observed routes and geometry retain their independent fixture and outcome', () => {
  const revision = 'a'.repeat(40);
  const event = {pageId: 'market', width: 390, height: 720, family: 'merchant', section: 'buy'};
  const run = {revision, htmlSha256: 'b'.repeat(64), profile: 'phone-chromium', file: 'ui.spec.js',
    fixture: ['market flow'], status: 'failed'};
  const navigation = {...run, mode: 'routes', events: [event]};
  const geometry = {...run, status: 'passed', mode: 'geometry', events: [{...event,
    geometry: {panel: [0, 0, 390, 720], header: [0, 0, 390, 44], controls: 2, enabled: 1,
      under44: 0, overflowRegions: 0}}]};
  const report = indexSuiteObservations(revision, [navigation, geometry]);
  assert.equal(report.runs[0].status, 'failed');
  assert.equal(report.routes[0].navigation.length, 1);
  assert.equal(report.routes[0].geometry.length, 1);
  assert.equal(report.historicalCredit, 0);
  assert.throws(() => indexSuiteObservations(revision, [navigation, {...geometry, htmlSha256: 'c'.repeat(64)}]));
  assert.throws(() => indexSuiteObservations(revision, [{...navigation, revision: 'f'.repeat(40)}]));
});
