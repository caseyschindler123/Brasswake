const test = require('node:test');
const assert = require('node:assert/strict');
const Bank = require('../src/menu_bank');

function fixture() {
  return { worldId: 1, actor: { uid: 'owner', gd: 3, gold: 12, bank: { gold: 2, items: [] },
    inv: [{ id: 'sword', name: 'Sword', ins: 1 }, { id: 'boots', name: 'Boots' }],
    eq: { feet: 'boots' }, goods: 9 } };
}

const custody = {
  listCarried({ actor }) {
    return actor.goods > 0 ? [{ ref: { store: 'goods', id: 'seed' },
      count: actor.goods, item: { name: 'Seed' } }] : [];
  },
  extract({ actor }, ref, count) {
    actor.goods -= count;
    return { ok: true, payload: { ref, count } };
  },
  restore({ actor }, _payload, count) {
    if (actor.goods + count > 100) return { ok: false, reason: 'No room.' };
    actor.goods += count;
    Object.assign(actor, structuredClone(actor));
    return { ok: true };
  }
};
const chosen = (context, side, name, count) => {
  const row = Bank.rows(context, side, custody).find(row => row.item.name === name);
  return { id: row.id, count, quote: Bank.quote(row) };
};

test('legacy bank moves gold, gear and a partial stack together and restores their exact custody', () => {
  const context = fixture();
  const { actor } = context;
  const selection = [['Gold', 10], ['Sword', 1], ['Seed', 5]].map(([name, count]) => chosen(context, 'bag', name, count));
  assert.deepEqual(Bank.transfer(context, 'bag', selection, custody, 60, true), {
    ok: true, receipt: { direction: 'deposit', gold: 10, items: 2, advance: true }
  });
  assert.deepEqual([actor.gold, actor.bank.gold, actor.goods, actor.gd, Bank.slotsUsed(actor.bank)], [2, 12, 4, 4, 2]);
  const reloaded = JSON.parse(JSON.stringify(context));
  const withdraw = [['Gold', 6], ['Sword', 1], ['Seed', 2]].map(([name, count]) => chosen(reloaded, 'bank', name, count));
  assert.equal(Bank.transfer(reloaded, 'bank', withdraw, custody).ok, true);
  assert.deepEqual([reloaded.actor.gold, reloaded.actor.bank.gold, reloaded.actor.goods], [8, 6, 6]);
  assert.equal(reloaded.actor.inv.find(item => item.id === 'sword').ins, 1);
  assert.equal(reloaded.actor.bank.storage.entries[0].count, 3);
  assert.equal(reloaded.actor.bank.storage.entries[0].payload.count, 3);
});

test('worn, stale and repeated selections fail before modifying a draft', () => {
  const context = fixture();
  const gold = chosen(context, 'bag', 'Gold', 4);
  const boots = chosen(context, 'bag', 'Boots', 1);
  let before = structuredClone(context);
  assert.match(Bank.transfer(context, 'bag', [gold, boots], custody).reason, /Unequip/);
  assert.match(Bank.transfer(context, 'bag', [gold, gold], custody).reason, /duplicate/);
  assert.deepEqual(context, before);
  context.actor.gold--;
  before = structuredClone(context);
  assert.match(Bank.transfer(context, 'bag', [gold], custody).reason, /changed/);
  assert.deepEqual(context, before);
});

test('packed contents reserve slots and gold does not consume capacity', () => {
  const context = fixture();
  const source = { ...custody, extract(...args) {
    const result = custody.extract(...args);
    return { ...result, payload: { ...result.payload, bankSlots: 2 } };
  } };
  const seed = chosen(context, 'bag', 'Seed', 3);
  assert.match(Bank.transfer(structuredClone(context), 'bag', [seed], source, 1).reason, /full/);
  assert.equal(Bank.transfer(context, 'bag', [seed], source, 2).ok, true);
  assert.equal(Bank.transfer(context, 'bag', [chosen(context, 'bag', 'Seed', 2)], source, 2).ok, true);
  assert.equal(Bank.transfer(context, 'bag', [chosen(context, 'bag', 'Gold', 1)], source, 2).ok, true);
  assert.equal(Bank.slotsUsed(context.actor.bank), 2);
  assert.equal(context.actor.bank.storage.entries[0].payload.count, 5);
});

test('a shared Atlas consumes a slot for the depositor and another character can withdraw after reload', () => {
  const first = fixture();
  first.world = { atlas: { owned: true, homeId: null } };
  const atlasCustody = {
    listCarried({ actor, world }) {
      return world.atlas.owned && !world.atlas.bankedBy ? [{
        ref: { store: 'atlas', id: 'grand-atlas', owner: actor.uid }, item: { name: 'Grand Atlas' }, count: 1
      }] : [];
    },
    extract({ actor, world }, ref, count) {
      world.atlas.bankedBy = actor.uid;
      return { ok: true, payload: { ref, count } };
    },
    restore({ world }, payload) {
      assert.equal(world.atlas.bankedBy, payload.ref.owner);
      delete world.atlas.bankedBy;
      return { ok: true };
    }
  };
  const atlas = Bank.rows(first, 'bag', atlasCustody).find(item => item.ref?.store === 'atlas');
  const selection = [{ id: atlas.id, count: 1, quote: Bank.quote(atlas) }];
  assert.equal(Bank.transfer(first, 'bag', selection, atlasCustody).ok, true);
  assert.equal(Bank.slotsUsed(first.actor.bank, first.world.atlas, first.actor.uid), 1);
  assert.deepEqual(first.actor.bank.storage.entries, []);
  const next = fixture();
  next.actor.uid = 'second';
  next.actor.bank.items = Array.from({ length: 60 }, (_, index) => ({ id: 'stored-' + index }));
  next.world = JSON.parse(JSON.stringify(first.world));
  assert.equal(Bank.slotsUsed(next.actor.bank, next.world.atlas, next.actor.uid), 60);
  assert.equal(Bank.rows({ ...next, worldId: 2 }, 'bank', atlasCustody).some(item => item.id === atlas.id), false);
  const stored = Bank.rows(next, 'bank', atlasCustody).find(item => item.id === atlas.id);
  const withdrawal = [{ id: stored.id, count: 1, quote: Bank.quote(stored) }];
  assert.equal(Bank.transfer(next, 'bank', withdrawal, atlasCustody).ok, true);
  assert.deepEqual(next.world.atlas, { owned: true, homeId: null });
  assert.equal(Bank.transfer(next, 'bank', withdrawal, atlasCustody).ok, false);
});
