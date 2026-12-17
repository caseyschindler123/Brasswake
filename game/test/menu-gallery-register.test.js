'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {register} = require('./menu-gallery-register');

const revision = 'a'.repeat(40);

test('the gallery register includes all historical and provisional states at five sizes per profile', () => {
  const report = register(revision, []);
  assert.equal(report.plannedStates, 214);
  assert.equal(report.rows.filter(row => row.id === 'M024').length, 15);
  assert.equal(report.observed, 0);
  assert.equal(new Set(report.rows.map(row =>
    [row.id, row.variant, row.profile, row.width, row.height].join('/'))).size, report.rows.length);
  const gestures = report.rows.filter(row => row.id === 'M022');
  assert.ok(gestures.length);
  assert.ok(gestures.every(row => row.exclusion && row.geometry === 'not-applicable' &&
    row.reachability === 'unresolved'));
});

test('mismatched or duplicate evidence cannot claim adjacent states or viewports', () => {
  const witness = {
    id: 'M024', variant: 'default', profile: 'phone-webkit', width: 390, height: 720, revision,
    reviewer: 'Playwright (automated)', capture: 'fixture.png', fixture: 'dev-hud-journal',
    inspection: {pageId: 'journal', viewport: {width: 390, height: 720}, controls: [{}], findings: []},
    observation: {entry: {pageId: 'journal'}, scene: 'scene', close: 'scene'},
  };
  const report = register(revision, [witness]);
  assert.equal(report.observed, 1);
  const row = report.rows.find(row => row.reachability === 'observed');
  assert.equal(row.profile, 'phone-webkit');
  assert.equal(row.disposition, 'awaiting visual review');
  assert.equal(register(revision, [{...witness, inspection: {...witness.inspection, findings: ['Clipped']}}])
    .rows.find(row => row.reachability === 'observed').geometry, 'findings');
  for (const sample of [{...witness, width: 320}, {...witness, revision: 'b'.repeat(40)},
    {...witness, id: 'M139'}, {...witness, id: 'M022', variant: 'walk'},
    {...witness, observation: {...witness.observation, close: 'other scene'}}]) {
    assert.throws(() => register(revision, [sample]), /Invalid or duplicate gallery (?:scene )?observation/);
  }
  assert.throws(() => register(revision, [witness, witness]), /Invalid or duplicate gallery (?:scene )?observation/);
});

test('native panel reachability and captures do not waive viewport geometry', () => {
  const witness = {
    id: 'M009', variant: 'default', profile: 'phone-chromium', width: 390, height: 720, revision,
    reviewer: 'Playwright', fixture: 'fresh-marigold-boat.rescue', capture: 'panel.png',
    sceneObservation: {gesture: 'boat.rescue', noVisibleRegisteredPage: true,
      outcome: 'The rescue advances to Tamsin’s naming prompt.'},
  };
  const report = register(revision, [witness]);
  const row = report.rows.find(row => row.reachability === 'observed');
  assert.equal(row.capture, 'panel.png');
  assert.equal(row.geometry, 'unresolved');
  assert.equal(row.exclusion, undefined);
  assert.ok(report.byOwner.G.geometryUnresolved >= 1);
  const viewport = {width: 390, height: 720};
  const panel = {left: 10, top: 10, width: 370, height: 600, right: 380, bottom: 610};
  const measured = {...witness, inspection: {id: 'onboard', phase: 'rescue', viewport, panel, controls: [], findings: []}};
  const geometry = evidence => register(revision, [evidence]).rows.find(row => row.reachability === 'observed').geometry;
  assert.equal(geometry(measured), 'observed');
  assert.equal(geometry({...measured, inspection: {...measured.inspection, findings: ['Clipped']}}), 'findings');
  const name = {...measured, id: 'M010',
    sceneObservation: {...witness.sceneObservation, gesture: 'boat.name', outcome: 'Tamsin uses the chosen name in her next question.'},
    inspection: {...measured.inspection, phase: 'name', controls: [{box: {width: 44, height: 44}}]}};
  assert.equal(geometry(name), 'observed');
  for (const inspection of [
    {...name.inspection, phase: 'rescue'},
    {...name.inspection, viewport: {width: 844, height: 390}},
    {...name.inspection, controls: []},
  ]) assert.throws(() => geometry({...name, inspection}), /Invalid.*scene/);
  assert.throws(() => geometry({...name, capture: null}), /Invalid.*scene/);
  assert.throws(() => register(revision, [{...witness, inspection: {findings: []}}]), /Invalid.*scene/);
  assert.throws(() => register(revision, [{...witness, id: 'M010'}]), /Invalid.*scene/);
  assert.throws(() => register(revision, [{...witness, observation: {entry: {pageId: 'dialogue.story'}}}]),
    /Invalid.*scene/);
});

test('battle overlays require their own measured visible content on the combat route', () => {
  const witness = {
    id: 'M095', variant: 'default', profile: 'phone-chromium', width: 390, height: 720, revision,
    reviewer: 'Playwright', capture: 'fixture.png', fixture: 'wharf-rat',
    inspection: {pageId: 'combat', viewport: {width: 390, height: 720}, controls: [{}], findings: []},
    observation: {entry: {pageId: 'combat'}, restoredScene: true},
  };
  assert.throws(() => register(revision, [witness]), /Invalid or duplicate/);
  for (const [id, workspaceEvidence] of [['M095', 'battle-tables'], ['M097', 'shown-answer']]) {
    const evidence = {...witness, id, inspection: {...witness.inspection, workspaceEvidence}};
    assert.equal(register(revision, [evidence]).observed, 1);
    assert.throws(() => register(revision, [{...evidence, id: id === 'M095' ? 'M097' : 'M095'}]), /Invalid or duplicate/);
  }
});

test('a dungeon map capture needs observed exit protection to credit the protected exit', () => {
  const mark = {tile: [2, 3], floor: 0, instanceId: 7};
  const exitProtection = {before: mark, after: {...mark}, savedDungeonUnchanged: true};
  const witness = {
    id: 'P05', variant: 'protectedExit', profile: 'phone-chromium', width: 390, height: 720, revision,
    reviewer: 'Playwright', capture: 'protected-exit.png', fixture: 'bilge-outward-stairs',
    inspection: {pageId: 'dungeon.map', viewport: {width: 390, height: 720}, controls: [{}], findings: []},
    observation: {entry: {pageId: 'dungeon.map', instanceId: 7}, exitProtection, restoredScene: true},
  };
  const report = register(revision, [witness]);
  assert.equal(report.observed, 1);
  assert.equal(report.rows.find(row => row.reachability === 'observed').exitEvidence, 'outward input blocked under the modal');
  for (const proof of [undefined, {...exitProtection, after: {...mark, floor: 1}},
    {...exitProtection, savedDungeonUnchanged: false}]) {
    const observation = {...witness.observation, exitProtection: proof};
    assert.throws(() => register(revision, [{...witness, observation}]), /Invalid or duplicate/);
  }
});
