const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const Farm = require('../src/farm');
const FarmField = require('../src/farm_field');
const FieldJournal = require('../src/field_journal');
const OutdoorEcology = require('../src/outdoor_ecology');
const MenuFarm = require('../src/menu_farm');
const Registry = require('../src/menu_registry');

function fixture() {
  const farm = Farm.create();
  const actor = { uid: 'a', farmGoods: { 'crop:oats': 7 } };
  const entity = { kind: 'myhome', hid: 'farm' }, scope = { actorId: 'a', worldId: 'w', sessionId: 's' };
  farm.gold = 20;
  farm.parcels.farm = { tiles: { '0,0': { id: 'plot', soil: 'rough' } }, furrows: [] };
  const FarmScreen = runInNewContext(readFileSync(require.resolve('../src/farm_screen'), 'utf8') + '\nFarmScreen;', {
    Farm, FarmField, FieldJournal, OutdoorEcology
  });
  let current, reachable = true, commits = 0, serial = 0;
  const screen = FarmScreen.create({
    farm: () => farm, character: () => actor, world: () => 'w', reach: () => reachable,
    estate: () => ({ id: 'farm' }), bagLimit: 100, skill: () => 0,
    commit(change) { const result = change(); if (result === true) commits++; return result; }
  });
  const route = { current: () => ({ ...current }),
    open(entry) { current = { ...entry, instanceId: ++serial }; },
    push(entry) { this.open(entry); }
  };
  const host = MenuFarm.createHost({
    screen, actor: () => actor, scope: () => scope, navigation: () => route, canUse: () => reachable,
    form: (_entry, options, apply) => {
      assert.equal(options.type, 'quantity');
      return apply(3);
    }
  });
  const menu = MenuFarm.create(host), registry = Registry.create();
  menu.pages.forEach(page => registry.register(page));
  registry.validate();
  host.open(entity, 'home', { contactId: 'c', npcId: 'n' });
  return { menu, farm, actor, current: route.current, commits: () => commits, leave: () => { reachable = false; },
    act: (id, target = null) => menu.dispatch(id, target, route.current()) };
}

test('registered farm opens a real plot, preserves manual operations, and rejects lost reach', async () => {
  const f = fixture();
  assert.equal(f.menu.view(f.current()).rows[0].note, 'Needs clearing');
  f.act('open-farm', '0,0');
  assert.equal((await f.act('farm-command', 'clear')).status, 'committed');
  assert.equal(f.farm.parcels.farm.tiles['0,0'].soil, 'clear');
  f.leave();
  assert.equal((await f.act('farm-command', 'till')).status, 'rejected');
  assert.equal(f.farm.parcels.farm.tiles['0,0'].soil, 'clear');
  assert.equal(f.commits(), 1);
});

test('registered farm storage uses the actual selected crop and quantity', async () => {
  const f = fixture();
  f.act('open-farm', 'chest');
  assert.equal(f.menu.view(f.current()).rows[0].count, 7);
  const result = await f.act('farm-command', 'crop:oats');
  assert.equal(result.status, 'committed');
  assert.equal(f.actor.farmGoods['crop:oats'], 4);
  assert.equal(f.farm.chests.farm['crop:oats'], 3);
  f.act('open-farm', 'source');
  assert.equal(f.menu.view(f.current()).rows[0].count, 3);
});
