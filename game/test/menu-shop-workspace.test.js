const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const MenuShop = require('../src/menu_shop');
const MenuShopHost = require('../src/menu_shop_host');
const MenuNavigation = require('../src/menu_navigation');
const Registry = require('../src/menu_registry');
const Mounts = require('../src/mounts');

function element(tag) {
  return {
    tagName: tag.toUpperCase(), children: [], handlers: {}, value: '',
    append(...nodes) { this.children.push(...nodes); },
    addEventListener(id, callback) { this.handlers[id] = callback; },
    remove() {},
    removeEventListener(id) { delete this.handlers[id]; },
    get valueAsNumber() { return this.value === '' ? NaN : Number(this.value); }
  };
}

function fixture(kind = 'banker', bankRows = []) {
  const source = readFileSync(require.resolve('../src/game'), 'utf8');
  const start = source.indexOf('  function createShopMenuHost(');
  const end = source.indexOf('  function openEquipmentFeature(', start);
  assert.ok(start >= 0 && end > start);
  const actor = { gold: 8, bank: { gold: 2, items: [] }, inv: [], eq: {} };
  const vendor = { kind };
  const scope = { actorId: 'a', worldId: 'w', sessionId: 's' };
  const registry = Registry.create(), providers = new Map(), workspaces = new Map();
  const encounter = { ...element('div'), style: {}, hidden: true, contains: child => child?.inside };
  const stage = { isConnected: true, insertBefore(node) { node.parentNode = this; } };
  encounter.parentNode = stage;
  let runs = 0;
  const navigation = MenuNavigation.create({
    scope: () => scope,
    validate: entry => registry.get(entry.pageId)?.availability(entry),
    show(entry) {
      const view = providers.get(entry.pageId).view(entry);
      if (!view.workspace || workspaces.has(entry.instanceId)) return;
      const slot = { ...element('div'), ownerDocument: { createElement: element },
        append(node) { this.children.push(node); node.parentNode = this; } };
      workspaces.set(entry.instanceId, { slot, workspace: view.workspace });
      view.workspace.mount(slot);
    },
    dispose(entry) {
      workspaces.get(entry.instanceId)?.workspace.dispose();
      workspaces.delete(entry.instanceId);
      providers.get(entry.pageId).discard?.(entry);
    },
    requestExit(entry, request) {
      return registry.get(entry.pageId).exitPolicy.guard(entry, request).status !== 'allow' ?
        registry.get(entry.pageId).exitPolicy.guard(entry, request) :
        workspaces.get(entry.instanceId)?.workspace.requestExit?.(request);
    }
  });
  const env = {
    MenuShop, MenuShopHost, Mounts, S: actor, CE: vendor, BANK_SLOTS: 60, BLESS_C: 1500,
    registeredMenus: navigation, menuScope: () => scope, registeredContactAllowed: () => true,
    registeredPlaces: { services: () => [], contactFields: () => ({}) },
    createWorldFarmMenuHost: hooks => hooks, createWorldProfessionMenuHost: hooks => hooks,
    MenuFarm: { create: () => ({ pages: [] }) }, MenuProfession: { create: () => ({ pages: [] }) },
    farmCommit: change => change(), commitShopSpecialSale: change => change(), insFee: () => 0,
    gid: () => null, gEnter() {}, staleDevice: () => false, shopActivityContact: () => false,
    ProfessionInventory: { listCarried: () => bankRows }, slotOut: actor => actor,
    matName: id => ({ hide: 'Hide', sigil: 'Brass Sigil' })[id],
    weightLabel(ref, count) {
      const mass = require('../src/item_mass');
      const mg = mass.measureMg(ref, count);
      return mg == null ? 'Weight unknown' : 'Weight ' + mass.formatMg(mg, 'metric');
    },
    A: { world: 'w', worlds: { w: {} } }, Q: null,
    $: selector => selector === '#enc' ? encounter : null,
    runQ: () => { runs++; },
    closeQ() {
      const prior = env.Q;
      env.Q = null;
      encounter.hidden = true;
      prior?.then?.();
    },
    fitPanel() {},
    beginFarmQuery(operation, frame) {
      assert.equal(operation, 'harvest');
      assert.equal(frame.view, 'wild');
      assert.equal(frame.entity, vendor);
      assert.equal(frame.owner, actor);
      assert.equal(frame.world, 'w');
      env.Q = { owner: actor, world: 'w', step: 'turn', tries: 0 };
      encounter.hidden = false;
    }
  };
  const workspaceStart = source.indexOf('  function mountShopQuestion(');
  const shop = runInNewContext('let shopQuestionWorkspace;\n' + source.slice(workspaceStart, end) +
    '\ncreateShopMenuHost();', env);
  for (const factory of shop.providers) {
    const provider = factory.create();
    for (const page of provider.pages) {
      registry.register(page);
      providers.set(page.id, provider);
    }
  }
  registry.validate();
  if (kind === 'banker') {
    shop.open(vendor, 'services.bank', { contactId: 'c', npcId: 'n' });
    navigation.selectSection('bag');
  }
  function act(id, target = null) {
    const active = navigation.current();
    return providers.get(active.pageId).dispatch(id, target, active);
  }
  const getInput = () => workspaces.get(navigation.current().instanceId).slot.children[0].children[0].children[1];
  return { shop, actor, vendor, navigation, scope, act, getInput, encounter, stage, runs: () => runs,
    launch() { env.Q = { owner: actor, world: 'w', step: 'turn', tries: 0 }; encounter.hidden = false; } };
}

test('the real no-argument host opens a labelled bank amount form and applies an exact saved transfer', async () => {
  const f = fixture();
  f.act('bank-select', 'gold');
  assert.equal(f.act('amount', 'gold').status, 'ok');
  const input = f.getInput();
  assert.equal(input.type, 'number');
  input.value = '-3';
  assert.equal((await f.act('form-save')).status, 'rejected');
  input.value = '3';
  assert.equal((await f.act('form-save')).status, 'updated');
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(f.navigation.current().pageId, 'services.bank');
  assert.equal((await f.act('deposit')).status, 'committed');
  assert.deepEqual([f.actor.gold, f.actor.bank.gold], [5, 5]);
});

test('the actual bank projection uses trusted material art and count-aware medicine weights', () => {
  const f = fixture('banker', [
    { ref: { store: 'mats', id: 'hide' }, count: 3 },
    { ref: { store: 'mats', id: 'sigil' }, count: 2 },
    { ref: { store: 'tonics', id: 'tonics' }, count: 1 },
    { ref: { store: 'bandages', id: 'bandages' }, count: 5 }
  ]);
  const rows = f.shop.context(f.navigation.current()).bank.rows;
  assert.deepEqual(rows.filter(row => row.ref).map(row => [row.label, row.icon]), [
    ['Hide', 'pelt'], ['Brass Sigil', 'sigil'], ['Healing Draught', 'draught'], ['Bandages', 'bandage']
  ]);
  assert.equal(rows.find(row => row.ref?.store === 'tonics').weight, 'Weight 250 g');
  assert.equal(rows.find(row => row.ref?.store === 'bandages').weight, 'Weight 150 g');
});

test('the real no-argument host mounts its activity workspace and restores the exact caller', async () => {
  const f = fixture();
  const parent = f.navigation.current();
  let starts = 0;
  assert.equal(f.shop.profession.activity(parent, () => { starts++; f.launch(); }).status, 'ok');
  assert.equal(starts, 1);
  assert.equal(f.navigation.current().pageId, 'profession.activity');
  assert.notEqual(f.encounter.parentNode, f.stage);
  const click = (fn, detail) => f.encounter.handlers.click({
    target: { closest: () => ({ inside: true, dataset: { fn } }) }, detail, stopPropagation() {}
  });
  click('run', 1);
  assert.equal(f.runs(), 0);
  click('run', 0);
  assert.equal(f.runs(), 1);
  f.encounter.handlers.click({
    target: { closest: () => ({ inside: true, dataset: { a: 'qleave' } }) }, stopPropagation() {}
  });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(f.navigation.current().instanceId, parent.instanceId);
  assert.equal(f.encounter.parentNode, f.stage);
  assert.equal(f.encounter.hidden, true);
  assert.equal(f.encounter.handlers.click, undefined);
});

test('the wild plant opens a registered root workspace in one interaction and returns to the scene', async () => {
  const f = fixture('farmplant');
  assert.equal(f.shop.harvest(f.vendor).status, 'ok');
  assert.equal(f.navigation.current().pageId, 'field.harvest');
  assert.equal(f.navigation.current().callerInstanceId, undefined);
  assert.notEqual(f.encounter.parentNode, f.stage);
  assert.equal(f.shop.harvest(f.vendor).status, 'rejected');
  const closing = f.navigation.close();
  assert.equal(closing.status, 'confirm');
  assert.equal(f.navigation.resolveExit(closing.token, 'cancel').status, 'cancelled');
  f.encounter.handlers.click({
    target: { closest: () => ({ inside: true, dataset: { a: 'qleave' } }) }, stopPropagation() {}
  });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(f.navigation.current(), undefined);
  assert.equal(f.encounter.parentNode, f.stage);
  assert.equal(f.encounter.hidden, true);
});

test('editing a registered form prompts before discarding its native input', () => {
  const f = fixture();
  f.act('bank-select', 'gold');
  f.act('amount', 'gold');
  const input = f.getInput();
  input.value = '4';
  input.handlers.input();
  const pending = f.navigation.back();
  assert.equal(pending.status, 'confirm');
  assert.equal(f.navigation.resolveExit(pending.token, 'cancel').status, 'cancelled');
  assert.equal(f.getInput().value, '4');
  const discard = f.navigation.back();
  assert.equal(f.navigation.resolveExit(discard.token, 'confirm').status, 'ok');
  assert.equal(f.navigation.current().pageId, 'services.bank');
  assert.deepEqual([f.actor.gold, f.actor.bank.gold], [8, 2]);
});

test('a stale session cannot apply a pending native form', async () => {
  const f = fixture();
  f.act('bank-select', 'gold');
  f.act('amount', 'gold');
  f.getInput().value = '3';
  f.scope.sessionId = 'replacement';
  assert.equal((await f.act('form-save')).status, 'rejected');
  assert.deepEqual([f.actor.gold, f.actor.bank.gold], [8, 2]);
});