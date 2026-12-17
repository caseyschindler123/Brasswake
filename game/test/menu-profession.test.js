const test = require('node:test');
const assert = require('node:assert/strict');
const MenuProfession = require('../src/menu_profession');
const Registry = require('../src/menu_registry');
const Merchant = require('../src/profession_merchant_view');
const WorkshopKits = require('../src/workshop_kits');

test('workbench details preserve the section and refuse changed recipe terms', async () => {
  const actor = {}, bench = { kind: 'bench' }, scope = { actorId: 'a', worldId: 'w', sessionId: 's' };
  let active, serial = 0, stock = 4, boostArmed = false, selection = ['weapon', null, 'ash'];
  const calls = [];
  const navigation = {
    current: () => ({ ...active }),
    open(value) { active = { ...value, instanceId: ++serial }; },
    push(value) { this.open(value); }
  };
  const host = MenuProfession.createHost({
    actor: () => actor, navigation: () => navigation, scope: () => scope, allowed: () => true,
    read(route, section, entity) {
      assert.equal(route, 'profession.workbench');
      assert.equal(section, 'alchemy');
      assert.equal(entity, bench);
      return { note: 'Brewing mortar · Workbench loan', boostAvailable: true, boostArmed,
        kit: { id: 'alchemy', name: 'Alchemist’s Case' },
        recipes: [{ recipe: { id: 'tonic', name: 'Healing Draught' }, sqlRate: 20,
        variant: 'bladderwrack', selection, quote: { eligible: stock >= 4, correctChance: 75,
          successCosts: { material: 4 }, failureCosts: { material: 2 } }, inputs: '4 material' }] };
    },
    command(entry, operation, subject) {
      if (operation === 'toggle-boost') boostArmed = !boostArmed;
      calls.push([entry.instanceId, operation, subject]);
      return { status: 'started' };
    }
  });
  const provider = MenuProfession.create(host);
  const registry = Registry.create();
  provider.pages.forEach(page => registry.register(page));
  registry.validate();
  const open = () => host.open('profession.workbench', bench, { contactId: 'c', npcId: 'n' }, 'alchemy');
  open();
  await provider.dispatch('inspect', 'tonic:bladderwrack', navigation.current());
  assert.equal(provider.view(navigation.current()).surface, 'crafting');
  assert.equal(provider.view(navigation.current()).dock.actions[0].label, 'Craft');
  stock = 3;
  assert.equal((await provider.dispatch('run', 'tonic:bladderwrack', navigation.current())).status, 'rejected');
  assert.equal(calls.length, 0);
  stock = 4;
  selection = ['weapon', null, 'yew'];
  assert.equal((await provider.dispatch('run', 'tonic:bladderwrack', navigation.current())).status, 'rejected');
  assert.equal(calls.length, 0);
  selection = ['weapon', null, 'ash'];
  assert.equal((await provider.dispatch('run', 'tonic:bladderwrack', navigation.current())).status, 'started');
  assert.deepEqual(calls[0].slice(1), ['craft', { recipe: 'tonic', variant: 'bladderwrack' }]);
  open();
  const workbench = provider.view(navigation.current());
  assert.equal(workbench.note, 'Brewing mortar · Workbench loan');
  assert.equal(workbench.rows[0].selected, false);
  assert.equal(workbench.actions.find(action => action.id === 'open-kit').label, 'Open Alchemist’s Case');
  assert.equal((await provider.dispatch('open-kit', 'crafting', navigation.current())).status, 'rejected');
  await provider.dispatch('open-kit', 'alchemy', navigation.current());
  assert.deepEqual(calls[1].slice(1), ['open-kit', 'alchemy']);
  await provider.dispatch('toggle-boost', 'workbench-boost', navigation.current());
  const boosted = provider.view(navigation.current());
  assert.equal(boosted.rows[0].selected, true);
  assert.equal(boosted.rows.find(row => row.id === 'tonic:bladderwrack').sqlBonus, 20);
  stock = 3;
  const shortfall = provider.view(navigation.current()).rows.find(row => row.id === 'tonic:bladderwrack');
  assert.equal(shortfall.sqlBonus, undefined);
  assert.equal(shortfall.accessibleLabel, undefined);
  stock = 4;
  await provider.dispatch('toggle-boost', 'workbench-boost', navigation.current());
  const disarmed = provider.view(navigation.current()).rows.find(row => row.id === 'tonic:bladderwrack');
  assert.equal(disarmed.sqlBonus, undefined);
  assert.equal(disarmed.accessibleLabel, undefined);
});

test('craft selection uses the highest eligible material or the explicit eligible choice', () => {
  const materials = ['tempered', 'iron', 'steel'].map(id => require('../src/equipment_rules').MATERIALS[id]);
  assert.equal(MenuProfession.chooseMaterial(materials, '').id, 'tempered');
  assert.equal(MenuProfession.chooseMaterial(materials, 'starsteel').id, 'tempered');
  assert.equal(MenuProfession.chooseMaterial(materials, 'iron').id, 'iron');
  assert.equal(MenuProfession.chooseMaterial([], 'iron'), undefined);
});

test('advancement order directions report active time, site progress and the delivery requirement', () => {
  const orders = require('../src/advancement_orders');
  const order = orders.catalog.find(row => row.id === 'watershed');
  const facts = MenuProfession.describeOrder(order, {}, {
    remaining: 60_001, sites: 1, tasks: [{ kind: 'fish', done: 3, count: 3 }], ready: false
  }, 60_000);
  assert.match(facts.summary, /2 active minutes .* Edible catches 3 \/ 3 · Distinct sites 1 \/ 2/);
  assert.match(facts.directions, /linked catches from your hold/);
  assert.match(facts.reason, /active shift/);
  assert.match(MenuProfession.orderDirections('granary'), /four household plots.*stagger.*six bundles/);
});

test('workshop kit upgrades and their replacement tools have distinct art', () => {
  const inventory = { view: () => ({ tier: 1 }) };
  const rows = Merchant.workshopProducts({ actor: {}, worldId: 0, inventory, workshop: WorkshopKits, context() {} });
  assert.deepEqual(rows.map(({ id, icon }) => [id, icon]), [
    ['alchemy-tier-2', 'workshop-alchemy-2'],
    ['brewing-mortar', 'mortar'],
    ['crafting-tier-2', 'workshop-crafting-2'],
    ['trade-hammer', 'hammer']
  ]);
});

test('profession catalogue carries live kit destination, comparison and shortfall', () => {
  let amount = 150;
  const live = { actor: { gold: 149 } };
  const source = { read: () => ({
    balance: { label: 'Purse', amount: live.actor.gold },
    products: [{ id: 'kit-2', name: 'Journeyman’s kit', icon: 'hammer', operation: 'workshop-upgrade',
      quote: () => ({ amount, available: true, destination: 'Crafting kit', comparison: [
        { label: 'Tool slots', current: 1, candidate: 2 }
      ] }), apply: quote => ({ status: 'committed', receipt: quote }) }]
  }) };
  const initial = Merchant.catalogue(source, live).offers[0];
  assert.equal(initial.reason, 'You need more gold.');
  assert.equal(initial.details, 'Tool slots 1 → 2');
  amount = 149;
  const changed = Merchant.catalogue(source, live).offers[0];
  assert.equal(changed.reason, null);
  assert.equal(Merchant.applyCatalogue(source, live, changed).receipt.destination, 'Crafting kit');
});

test('country trade uses current regional stock and preserves the dedicated hide-lot price', () => {
  const actor = { gold: 100, inv: [], mats: { hide: 2 }, hints: 0, tonics: 0 };
  const stock = { key: 1, items: [{ id: 'gear-1', name: 'Iron sword', ic: 'sword' }] };
  const options = {
    actor, vendor: { r: 2 }, role: { keys: true, hides: 4 }, stock,
    give: item => actor.inv.push(item), price: () => 36
  };
  const products = () => Merchant.countryProducts(options);
  const gear = products().find(item => item.id === 'gear-1');
  assert.equal(gear.apply(gear.quote()).status, 'committed');
  assert.equal(actor.gold, 64);
  assert.equal(stock.items.length, 0);
  const hides = products().find(item => item.id === 'hide-lot');
  assert.equal(hides.sign, '+');
  assert.equal(hides.apply(hides.quote()).receipt.amount, 16);
  assert.equal(actor.gold, 80);
  assert.equal(actor.mats.hide, 0);
  assert.equal(products().some(item => item.id === 'hide-lot'), false);
});
test('a field book charges the character purse and records household ownership', () => {
  const Farm = require('../src/farm');
  const FieldJournal = require('../src/field_journal');
  const farm = Farm.create();
  const actor = { gold: 99 };
  const source = Merchant.createCatalogueSource({ books: () => ({
    farm, journal: FieldJournal, icons: { fishing: 'book_spell' }, buy: id => FieldJournal.buy(actor, farm, id)
  }) });
  const live = { root: 'field.shop', actor };
  const offer = () => Merchant.catalogue(source, live).offers.find(row => row.id === 'fishing');
  assert.match(offer().reason, /more gold/);
  assert.equal(Merchant.catalogue(source, live).balance.amount, 99);
  assert.equal(farm.books.fishing, undefined);
  actor.gold++;
  assert.equal(offer().reason, null);
  const result = Merchant.applyCatalogue(source, live, offer());
  assert.equal(result.status, 'committed');
  assert.equal(actor.gold, 0);
  assert.equal(farm.gold, 0);
  assert.equal(farm.books.fishing, true);
  assert.equal(offer(), undefined);
});