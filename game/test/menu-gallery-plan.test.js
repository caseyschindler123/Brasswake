'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {sizes, existing, plannedVariants, createDiscovery} = require('./menu-gallery-plan');
const {registerGalleryTests, checkEvidence} = require('./browser/menu-gallery-lanes');
const {register} = require('./menu-gallery-register');

const fixtures = plannedVariants();
const run = () => {};
const own = fixtures.filter(row => row.lane === 'checks').map(row => ({...row, run}));
const lanes = ['player', 'places', 'market', 'activity', 'session'];
function loaders() {
  return Object.fromEntries(lanes.map(lane => [lane, () => ({
    register({addCase}) {
      for (const row of fixtures.filter(row => row.lane === lane)) addCase({...row, run});
    },
  })]));
}

test('gallery discovery covers every planned variant once at every size', () => {
  const titles = [];
  const unmapped = fixtures.filter(({expected}) => !['page', 'scene'].includes(expected.kind));
  if (unmapped.length) {
    assert.throws(() => registerGalleryTests(run, own, {}, {loaders: loaders()}), /Unverified gallery mappings/);
  }
  const warnings = [];
  registerGalleryTests(title => titles.push(title), own, {}, {
    loaders: loaders(), partial: Boolean(unmapped.length), warn: message => warnings.push(message),
  });
  for (const {key} of unmapped) assert.ok(warnings[0].includes(key));
  assert.equal(fixtures.length, 223);
  assert.equal(titles.length, fixtures.length * sizes.length);
  assert.equal(new Set(titles).size, titles.length);
  assert.ok(titles.includes('menu matrix M135.docked 390x720'));
  assert.ok(titles.includes('menu matrix P05.protectedExit 844x390'));
  assert.ok(titles.includes('menu matrix M022.trackpad 1280x800'));
  assert.ok(existing.every(id => titles.includes('menu matrix ' + id + ' 390x720')));
});

test('gallery discovery rejects missing, duplicate, unknown and cross-lane fixtures', () => {
  const discovery = createDiscovery();
  discovery.add('checks', {id: 'M024', run});
  assert.throws(() => discovery.add('checks', {id: 'M024', run}), /Duplicate/);
  assert.throws(() => discovery.add('player', {id: 'M001', run}), /belongs to gallery lane session/);
  assert.throws(() => discovery.add('activity', {id: 'P05', run}), /Unknown gallery case or variant/);
  assert.throws(() => discovery.add('session', {id: 'M001'}), /Missing gallery journey/);
  const missing = loaders();
  missing.session = () => { throw Error('required module absent'); };
  assert.throws(() => registerGalleryTests(run, own, {}, {loaders: missing, partial: true}), /required module absent/);
  missing.session = () => ({register({addCase}) { addCase({id: 'M001', run}); }});
  assert.throws(() => registerGalleryTests(run, own, {}, {loaders: missing}), /session \(16\)/);
});

test('grouped fixtures must produce all their exact observations', t => {
  const providers = loaders();
  providers.session = () => ({register({addGroup}) {
    addGroup({cases: [{id: 'M001'},{id: 'M002'}], run});
  }});
  const titles = [], warnings = [];
  registerGalleryTests(title => titles.push(title), own, {}, {
    loaders: providers, partial: true, warn: message => warnings.push(message),
  });
  assert.ok(titles.includes('menu matrix M001+M002 390x720'));
  assert.match(warnings.join('\n'), /session \(15\)/);

  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-gallery-test-'));
  const cases = [{id: 'M135', variant: 'docked'}, {id: 'M135', variant: 'aboard'}];
  const created = [];
  t.after(() => {
    for (const file of created) fs.unlinkSync(file);
    for (const item of ['docked', 'aboard']) if (fs.existsSync(path.join(output,item))) fs.rmdirSync(path.join(output,item));
    fs.rmdirSync(output);
  });
  function write(folder, variant) {
    const dir = path.join(output, folder);
    fs.mkdirSync(dir, {recursive: true});
    const filename = path.join(dir, 'menu-gallery-observation.json');
    if (!created.includes(filename)) created.push(filename);
    fs.writeFileSync(filename, JSON.stringify({id: 'M135', variant}));
  }
  write('docked', 'docked');
  assert.throws(() => checkEvidence(output, cases), /Expected M135.aboard, M135.docked/);
  write('aboard', 'docked');
  assert.throws(() => checkEvidence(output, cases), /Recorded M135.docked, M135.docked/);
  write('aboard', 'aboard');
  assert.doesNotThrow(() => checkEvidence(output, cases));
});

test('the register accepts honest startup and scene outcomes and rejects substitutions', () => {
  const revision = 'a'.repeat(40);
  const shared = {revision, profile: 'phone-chromium', width: 390, height: 720, reviewer: 'Playwright', fixture: 'fixture'};
  const startup = {...shared, id: 'M001', variant: 'default', capture: 'roster.png',
    inspection: {pageId: 'start.world', viewport: {width: 390, height: 720}, controls: [{}], findings: []},
    observation: {entry: {pageId: 'start.world'}, state: 'roster.empty', startupResult: 'guarded'}};
  const world = {...shared, id: 'M022', variant: 'walk',
    sceneObservation: {gesture: 'world.joystick', outcome: 'walk or run, then stop on release', noVisibleRegisteredPage: true}};
  const report = register(revision, [startup, world]);
  assert.equal(report.observed, 2);
  assert.equal(report.rows.find(row => row.reachability === 'observed' && row.id === 'M001').exitEvidence, 'guarded');
  assert.equal(report.rows.find(row => row.reachability === 'observed' && row.id === 'M022').geometry, 'not-applicable');
  assert.throws(() => register(revision, [{...startup, id: 'M002'}]), /Invalid or duplicate/);
  assert.throws(() => register(revision, [{...world, variant: 'contact'}]), /Invalid or duplicate/);
  assert.throws(() => register(revision, [{...world, sceneObservation: {
    ...world.sceneObservation, noVisibleRegisteredPage: false}}]), /Invalid or duplicate/);
});
