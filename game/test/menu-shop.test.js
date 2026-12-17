const test = require('node:test');
const assert = require('node:assert/strict');
const MenuShop = require('../src/menu_shop');
const Host = require('../src/menu_shop_host');
const Registry = require('../src/menu_registry');
const Mounts = require('../src/mounts');

function fixture(kind, route, catalogues, bankCustody) {
  const actor = { gold: 10000, bank: { gold: 7, items: [] }, inv: [
    { id: 'sword', name: 'Sword', ic: 'sword' }, { id: 'boots', name: 'Boots', ic: 'boots' }
  ], eq: { weapon: 'sword' }, gd: 3 };
  const vendor = { kind, name: 'Merchant', r: 1 };
  const scope = { actorId: 'a', worldId: 'w', sessionId: 's' }, fields = { contactId: 'c', npcId: 'p' };
  let active, parents = [], sequence = 0, saves = 0, refused = false, reached = true;
  const offer = { id: 'tonic', label: 'Healing Draught', price: 8, terms: 'peddler', count: 1 };
  const nav = {
    current: () => active && { ...active },
    open(entry) { active = { ...entry, section: route === 'services.bank' ? 'bank' : undefined, instanceId: ++sequence }; },
    push(entry) { parents.push(active); active = { ...entry, instanceId: ++sequence }; },
    back() { active = parents.pop(); }
  };
  const host = Host.create({
    actor: () => actor, vendor: () => vendor, scope: () => scope, navigation: () => nav, canUse: () => reached,
    catalogues, catalog: () => ({ offers: [{ ...offer }], services: [] }), mounts: Mounts, bankSlots: 60, guideStep: () => 'bank',
    bankCustody, insuranceFee: () => 5,
    gearFacts: () => ({ weight: '2.5 kg', details: 'Weight 2.5 kg\n+3% defence' }),
    commit(change) {
      const backup = structuredClone(actor);
      const result = change();
      if (result === true && !refused) {
        saves++;
        return true;
      }
      for (const key of Object.keys(actor)) delete actor[key];
      Object.assign(actor, backup);
      return refused ? 'Save refused.' : result;
    },
    applyOffer(live, row) {
      live.actor.gold -= row.price;
      live.actor.tonics = (live.actor.tonics ?? 0) + 1;
      return Host.committed(['gold', 'tonics'], { amount: row.price });
    }
  });
  const shop = MenuShop.create(host);
  const registry = Registry.create();
  for (const page of shop.pages) registry.register(page);
  registry.validate();
  host.open(vendor, route, fields);
  return { actor, offer, vendor, host, shop, nav, saves: () => saves,
    refuse: () => { refused = true; }, leave: () => { reached = false; },
    section: section => { active.section = section; },
    act(id, target = null) {
      const outcome = shop.dispatch(id, target, nav.current());
      if (!outcome?.then) return outcome;
      return outcome.then(result => {
        if (result.route === 'back') nav.back();
        return result;
      });
    } };
}

test('Circle pages separate profession services and review a learned page without another charge', async () => {
  const f = fixture('odalys', 'shop.circle-pages', {
    services: () => [{ id: 'curriculum', label: 'Profession lessons and jobs' }],
    circlePages({ actor }) {
      return { title: 'Pages for sale', products: [{
        id: 'h1', name: 'Lift', icon: 'scroll_shadow', operation: 'learn-page',
        details: 'Tricks for Stealing',
        quote: () => ({ amount: actor.lift ? undefined : 10, available: !actor.lift,
          reason: actor.lift ? 'You already know this page.' : undefined, destination: 'Book of Shadows' }),
        apply({ amount }) {
          actor.gold -= amount;
          actor.lift = true;
          return Host.committed(['gold', 'pages'], { item: 'h1', amount });
        }
      }] };
    }
  });
  const shop = f.shop.view(f.nav.current());
  assert.equal(shop.title, 'Pages for sale');
  assert.equal(shop.listKind, 'trade');
  assert.deepEqual(shop.rows.map(row => [row.label, row.price]), [['Lift', 10]]);
  assert.deepEqual(shop.actions.map(action => action.label), ['Profession lessons and jobs']);
  f.act('inspect', 'h1');
  const review = f.shop.view(f.nav.current());
  assert.equal(review.details, 'Tricks for Stealing');
  assert.equal(review.note, 'Book of Shadows');
  assert.deepEqual(review.dock.amount, { amount: 10, sign: '−' });
  assert.equal((await f.act('confirm')).status, 'committed');
  assert.equal(f.nav.current().pageId, 'shop.circle-pages');
  f.act('inspect', 'h1');
  assert.equal(f.shop.view(f.nav.current()).dock.actions[0].enabled, false);
  assert.equal((await f.act('confirm')).status, 'rejected');
  assert.equal(f.actor.gold, 9990);
  assert.equal(f.saves(), 1);
});

test('specialist stock keeps weight and comparison on the live equipment review', async () => {
  const bow = { id: 'ash-bow', name: 'Ash Bow', ic: 'bow' };
  const stock = { items: [bow] };
  const comparison = { title: 'Combat comparison',
    rows: [{ label: 'Weapon damage', current: '12.0', proposed: '15.0', change: '+3.0' }] };
  const f = fixture('specialist', 'shop.specialist', {
    country: ({ actor }) => ({ role: {}, stock, price: () => 175,
      give: item => actor.inv.push(item), gearReview: () => ({ weight: 'Weight · 1.6 kg', comparison }) })
  });

  assert.deepEqual(f.shop.view(f.nav.current()).rows.map(({ id, price, note }) => ({ id, price, note })),
    [{ id: bow.id, price: 175, note: undefined }]);
  f.act('inspect', bow.id);
  const offer = f.host.context(f.nav.current()).offers[0];
  assert.equal(offer.weight, 'Weight · 1.6 kg');
  assert.deepEqual(offer.equipmentComparison, comparison);
  const review = f.shop.view(f.nav.current());
  assert.match(review.workspace.id, /^merchant-equipment-/);
  assert.equal(review.dock.actions[0].enabled, true);
  assert.deepEqual(review.dock.amount, { amount: 175, sign: '−' });

  assert.equal((await f.act('confirm')).status, 'committed');
  assert.deepEqual(stock.items, []);
  assert.equal(f.actor.gold, 9825);
  assert.deepEqual(f.actor.inv.at(-1), bow);
  assert.equal(f.saves(), 1);
});

test('merchant reviews live price and settles once before returning to the shelf', async () => {
  const f = fixture('peddler', 'shop.travel');
  const caller = f.nav.current();
  const catalogue = f.shop.view(caller);
  assert.equal(catalogue.layout, 'full');
  const product = catalogue.rows.find(row => row.id === 'tonic');
  f.act(product.actionId, product.id);
  assert.equal(f.nav.current().offerId, product.id);
  assert.equal(f.shop.view(f.nav.current()).layout, undefined);
  f.nav.back();
  assert.equal(f.nav.current().instanceId, caller.instanceId);
  assert.deepEqual(f.shop.view(f.nav.current()).rows.find(row => row.id === product.id), product);
  assert.equal(f.saves(), 0);
  f.act(product.actionId, product.id);
  assert.equal(f.shop.view(f.nav.current()).dock.amount.amount, 8);
  f.vendor.r = 2;
  assert.equal((await f.act('confirm')).status, 'rejected');
  assert.equal(f.actor.gold, 10000);
  f.nav.back();
  f.act('inspect', 'tonic');
  const order = f.shop.dispatch('confirm', null, f.nav.current());
  assert.equal(f.act('confirm').status, 'rejected');
  const result = await order;
  assert.equal(result.status, 'committed');
  assert.equal(result.route, 'back');
  assert.equal(f.shop.view(f.nav.current()).message, 'Bought Healing Draught for 16 gold.');
  assert.equal(f.shop.view(f.nav.current()).dock, undefined);
  f.nav.back();
  assert.equal(f.nav.current().pageId, 'shop.travel');
  assert.deepEqual([f.actor.gold, f.actor.tonics, f.saves()], [9984, 1, 1]);
});

test('bank transfers preserve exact balances and block equipped deposits', async () => {
  const f = fixture('banker', 'services.bank');
  const page = f.shop.pages.find(item => item.id === 'services.bank');
  assert.deepEqual(page.sections.map(section => [section.id, section.label]), [['bank', 'Bank'], ['bag', 'Bag']]);
  assert.equal(f.nav.current().section, 'bank');
  const bankGroup = () => f.shop.view(f.nav.current()).inventory.groups[0].label;
  assert.equal(bankGroup(), '0 / 60 slots');
  f.section('bag');
  assert.equal(bankGroup(), 'Carried items');
  assert.equal(f.act('bank-select', 'gear:sword').status, 'rejected');
  f.act('bank-select', 'gold');
  f.act('all', 'gold');
  f.act('bank-select', 'gear:boots');
  const boots = f.shop.view(f.nav.current()).rows.find(row => row.id === 'gear:boots');
  assert.match(boots.accessibleLabel, /2.5 kg/);
  assert.equal(boots.selected, true);
  assert.equal(page.exitPolicy.guard(f.nav.current()).status, 'confirm');
  f.act('inspect-bank-gear', boots.id);
  assert.equal(f.nav.current().pageId, 'bank.gear');
  assert.equal(f.shop.view(f.nav.current()).details, 'Weight 2.5 kg\n+3% defence');
  assert.equal(f.saves(), 0);
  f.nav.back();
  assert.equal((await f.act('deposit')).status, 'committed');
  assert.deepEqual([f.actor.gold, f.actor.bank.gold, f.actor.gd, f.saves()], [0, 10007, 4, 1]);
  assert.deepEqual(f.actor.bank.items.map(item => item.id), ['boots']);
  f.section('bank');
  assert.equal(bankGroup(), '1 / 60 slots');
  f.act('bank-select', 'gear:boots');
  assert.equal((await f.act('withdraw')).status, 'committed');
  assert.deepEqual(f.actor.inv.map(item => item.id), ['sword', 'boots']);
});

test('bank summaries count selected units and announce the selected and available stack amounts', async () => {
  const f = stockBank();
  f.actor.bandages = 5;
  f.section('bag');
  const view = () => f.shop.view(f.nav.current());
  const stackId = () => view().rows.find(row => row.label === 'Bandages').id;
  const bandages = stackId();
  f.act('bank-select', 'gear:boots');
  f.act('bank-select', 'gold');
  f.act('more', 'gold');
  f.act('bank-select', bandages);
  f.act('more', bandages);
  assert.equal(view().dock.summary, '2 gold · 3 items');
  assert.match(view().rows.find(row => row.id === bandages).accessibleLabel, /2 selected · 5 available/);
  assert.match(view().rows.find(row => row.id === 'gold').accessibleLabel, /2 gold selected · 10000 gold available/);
  const deposited = await f.act('deposit');
  assert.equal(deposited.receipt.items, 2);
  assert.equal(f.actor.bandages, 3);
  assert.equal(view().message, 'Deposited 2 gold and 3 items.');

  f.section('bank');
  f.act('bank-select', 'gear:boots');
  f.act('bank-select', stackId());
  assert.equal(view().dock.summary, '2 items');
  const withdrawn = await f.act('withdraw');
  assert.equal(withdrawn.receipt.items, 2);
  assert.equal(f.actor.bandages, 4);
  assert.equal(view().message, 'Withdrew 2 items.');
});

test('bank summaries remain exact beyond the maximum safe integer', () => {
  const f = stockBank();
  f.actor.bandages = Number.MAX_SAFE_INTEGER;
  f.section('bag');
  const view = () => f.shop.view(f.nav.current());
  const bandages = view().rows.find(row => row.label === 'Bandages').id;
  f.act('bank-select', bandages);
  f.act('all', bandages);
  f.act('bank-select', 'gear:boots');
  assert.equal(view().dock.summary, '9007199254740992 items');
});

function stockBank() {
  return fixture('banker', 'services.bank', undefined, {
    listCarried: ({ actor }) => [{ ref: { store: 'bandages', id: 'bandages' }, count: actor.bandages,
      item: { name: 'Bandages', icon: 'bandage' } }],
    extract({ actor }, ref, count) {
      actor.bandages -= count;
      return { ok: true, payload: { ref, count } };
    },
    restore({ actor }, _payload, count) {
      actor.bandages += count;
      return { ok: true };
    }
  });
}

test('bank rejects a duplicate submit and preserves a mixed selection after persistence fails', async () => {
  const f = fixture('banker', 'services.bank');
  f.section('bag');
  f.act('bank-select', 'gold');
  f.act('bank-select', 'gear:boots');
  const before = structuredClone(f.actor);
  f.refuse();
  const pending = f.act('deposit');
  assert.equal(f.act('deposit').status, 'rejected');
  assert.equal((await pending).status, 'rejected');
  assert.deepEqual(f.actor, before);
  assert.equal(f.shop.view(f.nav.current()).rows.filter(row => row.selected).length, 2);
});

test('stable uses Mounts rules and restores the entire transaction if save fails', async () => {
  const f = fixture('stablekeep', 'services.stable');
  const id = f.shop.view(f.nav.current()).rows[0].id;
  assert.equal(f.shop.view(f.nav.current()).rows[0].icon, 'horse-' + id);
  assert.match(f.shop.view(f.nav.current()).note, /running speed.*Gallop.*stays yours/);
  f.act('inspect', id);
  assert.match(f.shop.view(f.nav.current()).details, /running speed.*Gallop/);
  f.refuse();
  assert.match((await f.act('confirm')).reason, /Save refused/);
  assert.equal(f.actor.horse, undefined);
  assert.equal(f.actor.gold, 10000);
  const success = fixture('stablekeep', 'services.stable');
  success.act('inspect', id);
  assert.equal((await success.act('confirm')).status, 'committed');
  assert.equal(success.actor.horse.owned, true);
  assert.equal(success.shop.view(success.nav.current()).rows[0].note, 'Owned');
  assert.equal(success.actor.gold, 10000 - Mounts.PRICE);
  assert.deepEqual(success.shop.view(success.nav.current()).actions.map(row => row.targetId), ['mount']);
});

test('bank protects equipped gear and keeps the price of a deed in its owning balance', async () => {
  const f = fixture('banker', 'services.bank');
  f.actor.gold = 1495;
  f.act('bank-protection');
  assert.equal(f.nav.current().pageId, 'bank.protection');
  f.act('inspect', 'bless-deed');
  assert.equal((await f.act('confirm')).status, 'committed');
  assert.deepEqual([f.actor.gold, f.actor.bank.gold, f.actor.blessd], [0, 2, 1]);
  f.act('inspect', 'insure:sword');
  assert.equal((await f.act('confirm')).status, 'committed');
  assert.equal(f.actor.inv[0].ins, 1);
  assert.match(f.shop.view(f.nav.current()).note, /Insurance costs 5 gold per fall/);
  f.act('inspect', 'bless:sword');
  assert.equal((await f.act('confirm')).status, 'committed');
  assert.deepEqual([f.actor.inv[0].bless, f.actor.inv[0].ins, f.actor.blessd], [1, undefined, 0]);
  assert.match(f.shop.view(f.nav.current()).note, /Insurance costs 0 gold per fall/);
  assert.equal(f.shop.view(f.nav.current()).rows.find(row => row.id === 'protected:sword').note, 'Protected');
});