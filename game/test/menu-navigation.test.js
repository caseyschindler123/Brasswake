const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const MenuNavigation = require('../src/menu_navigation.js');

function fixture(overrides = {}) {
  const lifecycle = [];
  const messages = [];
  const guards = new Map();
  const scope = {actorId: 'actor', worldId: 'world', sessionId: 1};
  const entities = new Set(['npc']);
  const confirmation = {show: [], end: []};
  const router = MenuNavigation.create({
    scope: () => scope,
    validate: frame => !frame.entityId || entities.has(frame.entityId),
    captureScene: () => ({focusId: 'hud'}),
    restoreScene: (scene, details) => lifecycle.push(['scene', scene, details]),
    requestExit: frame => guards.get(frame.pageId),
    feedback: text => messages.push(text),
    showConfirmation: modal => confirmation.show.push(modal),
    endConfirmation: token => confirmation.end.push(token),
    ...Object.fromEntries(['enter', 'show', 'suspend', 'resume', 'exit', 'dispose', 'refresh']
      .map(name => [name, frame => lifecycle.push([name, frame.pageId, frame])])),
    ...overrides
  });
  return {router, lifecycle, messages, guards, scope, entities, confirmation};
}

function openPair(router) {
  assert.equal(router.open({pageId: 'bag', section: 'kits'}).status, 'ok');
  assert.equal(router.push({pageId: 'satchel', temporary: true}).status, 'ok');
}

test('browser global and CommonJS expose the same factory', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync(require.resolve('../src/menu_navigation.js'), 'utf8'), context);
  assert.equal(vm.runInContext('typeof MenuNavigation.create', context), 'function');
  assert.equal(typeof MenuNavigation.create, 'function');
});

test('Back resumes the actual parent and restores captured view data', () => {
  const view = {focusId: 'row-4', scroll: {contents: 185}, draftKey: 'draft',
    restoration: {neighborId: 'row-5'}};
  const {router, lifecycle} = fixture({capture: () => view});
  openPair(router);
  assert.equal(router.current().callerId, 'bag');
  view.scroll.contents = 0;
  assert.equal(router.back().status, 'ok');
  assert.equal(router.current().section, 'kits');
  assert.deepEqual(router.current().scroll, {contents: 185});
  assert.equal(router.current().focusId, 'row-4');
  assert.equal(router.current().draftKey, 'draft');
  assert.equal(router.current().restoration.neighborId, 'row-5');
  assert.deepEqual(lifecycle.map(([phase, id]) => [phase, id]), [
    ['enter', 'bag'], ['show', 'bag'], ['suspend', 'bag'], ['enter', 'satchel'],
    ['show', 'satchel'], ['exit', 'satchel'], ['dispose', 'satchel'], ['resume', 'bag']
  ]);
  assert.equal(router.back().status, 'unavailable');
  assert.equal(router.close().status, 'ok');
  assert.deepEqual(lifecycle.at(-1), ['scene', {focusId: 'hud'}, {reason: 'close', restoreFocus: true}]);
});

test('refresh and section selection preserve workspace identity', () => {
  const {router, lifecycle} = fixture({capture: () => ({draftKey: 'draft', focusId: 'sql'})});
  router.open({pageId: 'ledger', section: 'sandbox'});
  const instanceId = router.current().instanceId;
  router.refresh();
  router.refresh();
  assert.equal(router.current().draftKey, 'draft');
  assert.equal(router.current().instanceId, instanceId);
  assert.deepEqual(lifecycle.map(([phase]) => phase), ['enter', 'show', 'refresh', 'refresh']);
  router.selectSection('progress');
  assert.equal(router.current().section, 'progress');
  assert.equal(router.current().instanceId, instanceId);
  assert.equal(router.back().status, 'unavailable');
});

test('Close evaluates all affected guards before exiting any frame', () => {
  const {router, guards, lifecycle, messages} = fixture();
  openPair(router);
  guards.set('bag', {status: 'block', reason: 'Placement is active.'});
  assert.equal(router.close().status, 'blocked');
  assert.equal(router.current().pageId, 'satchel');
  assert.equal(messages.at(-1), 'Placement is active.');
  assert.ok(!lifecycle.some(([phase]) => phase === 'exit'));
  guards.clear();
  assert.equal(router.close().status, 'ok');
  assert.deepEqual(lifecycle.filter(([phase]) => phase === 'dispose').map(([, id]) => id),
    ['satchel', 'bag']);
});

test('Escape cancels the confirmation, then a fresh Escape requests Back', () => {
  const {router, guards, confirmation} = fixture();
  openPair(router);
  guards.set('satchel', {status: 'confirm', reason: 'Discard the selection?', key: 1});
  const first = router.close();
  assert.equal(first.status, 'confirm');
  assert.equal(router.dispatchInput({type: 'keydown', code: 'Escape', action: 'dismiss'}).owner, 'modal');
  router.dispatchInput({type: 'keydown', code: 'Escape', action: 'dismiss', repeat: true});
  assert.equal(router.current().pageId, 'satchel');
  assert.deepEqual(confirmation.end, [first.token]);
  assert.equal(router.resolveExit(first.token, 'confirm').status, 'stale');
  router.dispatchInput({type: 'keyup', code: 'Escape'});
  router.dispatchInput({type: 'keydown', code: 'Escape', action: 'dismiss'});
  assert.equal(confirmation.show.length, 2);
  const second = confirmation.show.at(-1).token;
  assert.equal(router.resolveExit(second, 'confirm').status, 'ok');
  assert.equal(router.current().pageId, 'bag');
  assert.equal(router.resolveExit(second, 'confirm').status, 'stale');
});

test('confirmation revalidates the destination and affected guards', () => {
  const {router, guards, entities} = fixture();
  openPair(router);
  guards.set('satchel', {status: 'confirm', reason: 'Discard?', key: 1});
  const first = router.open({pageId: 'merchant', entityId: 'npc'});
  entities.clear();
  assert.equal(router.resolveExit(first.token, 'confirm').status, 'stale');
  assert.equal(router.current().pageId, 'satchel');
  const second = router.close();
  guards.set('satchel', {status: 'confirm', reason: 'Discard?', key: 2});
  const third = router.resolveExit(second.token, 'confirm');
  assert.equal(third.status, 'confirm');
  assert.notEqual(third.token, second.token);
  guards.set('bag', {status: 'block', reason: 'Busy'});
  assert.equal(router.resolveExit(third.token, 'confirm').status, 'blocked');
  assert.equal(router.current().pageId, 'satchel');
});

test('entity loss restores nearest valid caller and invalidates confirmation', () => {
  const {router, entities, guards, lifecycle, confirmation} = fixture();
  router.open({pageId: 'hub'});
  router.push({pageId: 'merchant', entityId: 'npc'});
  router.push({pageId: 'offer'});
  guards.set('offer', {status: 'confirm', reason: 'Discard?'});
  const {token} = router.back();
  entities.clear();
  assert.equal(router.resolveExit(token, 'confirm').status, 'stale');
  assert.equal(router.current().pageId, 'hub');
  assert.equal(lifecycle.at(-1)[0], 'resume');
  assert.deepEqual(confirmation.end, [token]);
});

test('scope replacement invalidates the stack and consumes the triggering input', () => {
  let worldActions = 0;
  const {router, scope, lifecycle} = fixture({input: {world: () => ++worldActions}});
  openPair(router);
  scope.worldId = 'next';
  assert.equal(router.dispatchInput({type: 'keydown', action: 'dismiss'}).consumed, true);
  assert.equal(router.current(), undefined);
  assert.equal(worldActions, 0);
  assert.equal(lifecycle.at(-1)[2].restoreFocus, false);
});

test('input priority preserves editor composition and stops at the page boundary', () => {
  const seen = [];
  const input = Object.fromEntries(['modal', 'editor', 'page', 'activity', 'world']
    .map(owner => [owner, () => { seen.push(owner); return owner === 'world'; }]));
  const {router} = fixture({input});
  router.open({pageId: 'ledger'});
  const composing = router.dispatchInput({type: 'keydown', code: 'Escape', action: 'dismiss',
    editor: true, isComposing: true});
  assert.deepEqual(composing, {consumed: true, owner: 'editor', preserveDefault: true});
  assert.deepEqual(seen, ['modal']);
  assert.equal(router.current().pageId, 'ledger');
  seen.length = 0;
  assert.equal(router.dispatchInput({type: 'activate', source: 'keyboard'}).owner, 'page');
  assert.deepEqual(seen, ['modal', 'page', 'activity']);
  router.close();
  seen.length = 0;
  assert.equal(router.dispatchInput({type: 'activate', source: 'keyboard'}).owner, 'world');
  assert.deepEqual(seen, ['modal', 'activity', 'world']);
});

test('pointer gestures cannot cross navigation or repeat, and keyboard remains independent', () => {
  let activations = 0;
  const {router} = fixture({input: {page: event => {
    if (event.type === 'activate') activations++;
    return true;
  }}});
  const pointer = (type, extra) => router.dispatchInput({type, source: 'pointer', pointerId: 1, ...extra});
  router.open({pageId: 'bag'});
  pointer('pointerdown');
  router.push({pageId: 'item'});
  pointer('pointerup');
  pointer('activate');
  assert.equal(activations, 0);
  for (const type of ['pointercancel', 'lostpointercapture']) {
    pointer('pointerdown');
    pointer(type);
    pointer('pointerup');
    pointer('activate');
  }
  pointer('pointerdown');
  pointer('pointerup', {sameTarget: false});
  pointer('activate');
  assert.equal(activations, 0);
  pointer('pointerdown');
  pointer('pointerup');
  pointer('lostpointercapture'); // Normal release of capture after pointerup.
  pointer('activate');
  pointer('activate');
  router.dispatchInput({type: 'activate', source: 'keyboard'});
  assert.equal(activations, 2);
});

test('dismiss gives a transient its own Back before Close and supports a fresh keypress', () => {
  const {router} = fixture();
  openPair(router);
  router.dispatchInput({type: 'keydown', code: 'Escape', action: 'dismiss'});
  router.dispatchInput({type: 'keydown', code: 'Escape', action: 'dismiss', repeat: true});
  assert.equal(router.current().pageId, 'bag');
  router.dispatchInput({type: 'keyup', code: 'Escape'});
  router.dispatchInput({type: 'keydown', code: 'Escape', action: 'dismiss'});
  assert.equal(router.current(), undefined);
});

test('generic navigation has no implicit gameplay dispatch and hooks cannot reenter', () => {
  let nested;
  let transactions = 0;
  const {router} = fixture({
    dispose: () => { nested = router.open({pageId: 'other'}); },
    input: {world: () => ++transactions}
  });
  openPair(router);
  router.close();
  assert.equal(nested.status, 'busy');
  assert.equal(transactions, 0);
  assert.equal(router.current(), undefined);
});

test('fresh guarded exits capture current independent region state before checking draft policy', () => {
  const views = {gear: 85, items: 20};
  const {router} = fixture({
    capture: () => ({scroll: views, draftKey: 'live-draft', restoration: {region: 'gear'}}),
    requestExit: entry => entry.draftKey ? {status: 'confirm', reason: 'Discard draft?', key: 1} : undefined
  });
  openPair(router);
  assert.equal(router.resolveExit(router.back().token, 'confirm').status, 'ok');
  assert.deepEqual(router.current().scroll, {gear: 85, items: 20});
  assert.equal(router.current().restoration.region, 'gear');
  assert.equal(router.selectSection('items').status, 'confirm');
  assert.equal(router.current().section, 'kits');
});

test('a lower blocked frame prevents a higher confirmation from opening', () => {
  const {router, guards, confirmation} = fixture();
  openPair(router);
  guards.set('satchel', {status: 'confirm', reason: 'Discard?', key: 1});
  guards.set('bag', {status: 'block', reason: 'Busy'});
  assert.equal(router.open({pageId: 'ledger'}).status, 'blocked');
  assert.equal(confirmation.show.length, 0);
  assert.equal(router.current().pageId, 'satchel');
});

test('input revision changes when a child or confirmation interrupts the same frame', () => {
  const {router, guards} = fixture();
  router.open({pageId: 'bag'});
  const first = router.current();
  router.push({pageId: 'item'});
  router.back();
  const resumed = router.current();
  assert.equal(resumed.instanceId, first.instanceId);
  assert.notEqual(resumed.inputRevision, first.inputRevision);
  guards.set('bag', {status: 'confirm', reason: 'Discard?', key: 1});
  const prompt = router.close();
  router.resolveExit(prompt.token, 'cancel');
  assert.notEqual(router.current().inputRevision, resumed.inputRevision);
});

test('actorless startup preserves its form and expires approvals when a session starts', () => {
  const {router, scope, lifecycle, guards} = fixture({
    capture: entry => entry.pageId === 'session.create' ? {draftKey: 'roster-form', focusId: 'name'} : {}
  });
  scope.actorId = undefined;
  scope.worldId = undefined;
  assert.equal(router.open({pageId: 'session.create'}).status, 'ok');
  assert.equal(router.push({pageId: 'session.help'}).status, 'ok');
  assert.equal(router.back().status, 'ok');
  assert.equal(router.current().draftKey, 'roster-form');
  assert.equal(router.current().focusId, 'name');
  guards.set('session.create', {status: 'confirm', reason: 'Discard your form?', key: 'form-v1'});
  const {token} = router.close();
  scope.actorId = 'new-actor';
  scope.worldId = 'new-world';
  scope.sessionId++;
  assert.equal(router.resolveExit(token, 'confirm').status, 'stale');
  assert.equal(router.current(), undefined);
  assert.deepEqual(lifecycle.at(-1)[2], {reason: 'invalidate', restoreFocus: false});
  assert.equal(router.open({pageId: 'onboarding'}).status, 'ok');
  assert.equal(router.current().actorId, 'new-actor');
});
