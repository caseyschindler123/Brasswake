const assert = require('node:assert/strict');
const test = require('node:test');
const MenuRegistry = require('../src/menu_registry');

function page(overrides = {}) {
  return {
    id: 'bag', owner: 'E', family: 'inventory', title: 'Bag',
    entryPoints: ['hud.bag'], sections: [{ id: 'items', label: 'Items', actionId: 'switch' }],
    availability: () => true, provider: () => ({}),
    actions: [{ id: 'switch', label: 'Section', role: 'section', command: 'selectSection' }],
    inputMode: 'menu', exitPolicy: { close: 'scene' }, states: ['empty'], fixtures: ['emptyBag'],
    ...overrides
  };
}

test('registry resolves forward destinations and keeps declaration identity immutable', () => {
  const registry = MenuRegistry.create();
  const bag = page();
  bag.actions.push({ id: 'open', label: 'Open journal', role: 'secondary', command: 'open', destination: 'journal' });
  const record = registry.register(bag);
  assert.throws(() => registry.validate(), /unknown page journal/);
  registry.register(page({ id: 'journal', family: 'report' }));
  assert.doesNotThrow(() => registry.validate());
  bag.actions[1].destination = 'bag';
  assert.equal(record.actions[1].destination, 'journal');
  assert.equal(registry.get('bag'), record);
  assert.deepEqual(registry.list().map(({ id }) => id), ['bag', 'journal']);
  assert.throws(() => registry.register(bag), /already registered/);
});

test('registry rejects invalid page fields, identity and exit contracts', () => {
  for (const [overrides, message] of [
    [{ html: '<div>' }, /Unknown page field/],
    [{ family: 'other' }, /family and title/],
    [{ title: ' ' }, /family and title/],
    [{ provider: 'bag' }, /provider and availability/],
    [{ exitPolicy: {} }, /requires a scene or guarded exit/],
    [{ exitPolicy: { close: 'guarded' } }, /requires a scene or guarded exit/],
    [{ states: ['empty', 'empty'] }, /duplicate IDs/],
    [{ fixtures: [] }, /requires entries, states and fixtures/],
    [{ slots: ['html'] }, /unknown slot/],
    [{ slots: ['workspace'] }, /workspace slot and input mode/]
  ]) {
    assert.throws(() => MenuRegistry.create().register(page(overrides)), message);
  }
});

test('registry rejects missing section actions, duplicate actions and blank labels', () => {
  const action = page().actions[0];
  for (const [actions, message] of [
    [[], /missing section action/],
    [[action, action], /duplicate IDs/],
    [[{ ...action, label: '' }], /label, role and command ID/]
  ]) {
    assert.throws(() => MenuRegistry.create().register(page({ actions })), message);
  }
});

test('protected activity declares its workspace and explicit exit guard', () => {
  const requestExit = () => ({ status: 'blocked', reason: 'Finish placement' });
  const registry = MenuRegistry.create();
  const record = registry.register(page({
    family: 'activity', inputMode: 'workspace', slots: ['workspace', 'details', 'dock'],
    exitPolicy: { close: 'guarded', guard: requestExit }
  }));
  assert.equal(record.exitPolicy.guard, requestExit);
  assert.doesNotThrow(() => registry.validate());
});

test('page defaults may name a declared section only', () => {
  assert.equal(MenuRegistry.create().register(page({ defaultSection: 'items' })).defaultSection, 'items');
  assert.throws(() => MenuRegistry.create().register(page({ defaultSection: 'unknown' })), /unknown section/);
});
