const { test } = require('node:test');
const assert = require('node:assert/strict');
const MenuServices = require('../src/menu_services');

const contact = {
  worldId: 'world', characterId: 'player', actorId: 'actor', contactId: 'visit-1',
  actorName: 'The baker', reachable: true, serviceOpen: true
};

const offers = [
  ['fishcounteroffer', { kind: 'farmmarket' }, { kind: 'bench' }, 'services'],
  ['reidbrew', { kind: 'bench', lessonBench: true, reid: { active: 'tonic' } },
    { reid: { active: 'oats' } }, 'quest'],
  ['reidoats', { kind: 'farmmarket', region: 1, reid: { active: 'oats', gathered: true } },
    { reid: { active: 'oats', gathered: false } }, 'quest'],
  ['ordersponsorbench', { kind: 'bench', sponsoredOrderId: 'order-1' },
    { sponsoredOrderId: null }, 'jobs'],
  ['curriculum', { kind: 'farmmarket', curriculumEligible: true },
    { curriculumEligible: false }, 'learn'],
  ['orderinspect', { kind: 'healer', inspectionId: 'order-1.site' },
    { inspectionId: null }, 'jobs']
];

for (const [id, on, off, sectionId] of offers) {
  test(id + ' tracks current eligibility across redraw and return', () => {
    let live = { ...contact, ...on };
    const entry = { ...live };
    const commands = [];
    const menu = MenuServices.create({
      serviceContext: () => live,
      runService: (...args) => { commands.push(args); return { status: 'ok' }; }
    });
    const find = state => menu.collect(state).filter(item => item.action.id === id);
    const [first, duplicate] = find(live);
    assert.equal(duplicate, undefined);
    assert.equal(first.sectionId, sectionId);
    const targetId = first.action.targetId;
    live = { ...live, actorName: 'Updated label' };
    assert.equal(find(live)[0].action.targetId, targetId);
    assert.equal(menu.activate(entry, targetId).status, 'ok');
    assert.equal(commands[0][0], id);
    if (id === 'fishcounteroffer') assert.equal(commands[0][2], 'catch');
    live = { ...live, ...off };
    assert.deepEqual(find(live), []);
    assert.equal(menu.activate(entry, targetId).status, 'rejected');
    live = { ...entry };
    for (const patch of [{ reachable: false }, { serviceOpen: false }, { actorId: 'other' },
      { characterId: 'other' }, { worldId: 'other' }, { contactId: 'return-2' }]) {
      live = { ...entry, ...patch };
      assert.equal(menu.activate(entry, targetId).status, 'rejected');
    }
    live = { ...entry, contactId: 'return-2' };
    const returned = find(live)[0].action.targetId;
    assert.notEqual(returned, targetId);
    assert.equal(menu.activate(live, returned).status, 'ok');
    assert.equal(commands.length, 2);
  });
}

test('market keeps lesson, fish, curriculum and job distinct after trade and lesson completion', () => {
  const market = {
    ...contact, kind: 'farmmarket', region: 1, curriculumEligible: true,
    reid: { active: 'oats', gathered: true }, inspectionId: 'site'
  };
  const ids = snapshot => MenuServices.collect(snapshot).map(item => item.action.id);
  assert.deepEqual(ids(market), ['reidoats', 'fishcounteroffer', 'curriculum', 'orderinspect']);
  assert.deepEqual(ids({ ...market, oatBundles: 2 }), ids(market));
  assert.deepEqual(ids({ ...market, reid: { active: null } }), ids(market).slice(1));
  assert.deepEqual(ids({ ...market, region: 2 }), ids(market).slice(1));
});

test('town redraw reuses first encounter dialogue and deduplicates conversation options', () => {
  const option = { id: 'place', label: 'This place' };
  let live = {
    ...contact, kind: 'npc', actorName: 'Town local', dialogue: 'First encounter',
    townQuest: { id: 'local-task', phase: 'ready', title: 'Local task', label: 'Optional town quest' },
    talkOptions: [option, { ...option, label: 'Duplicate' }]
  };
  const entry = { ...live };
  const commands = [];
  const menu = MenuServices.create({
    serviceContext: () => live,
    runService: (id, context, subject) => {
      commands.push([id, subject]);
      if (id === 'townquest') live = { ...context, townQuest: null };
      return { status: 'ok' };
    }
  });
  Object.freeze(live);
  const first = menu.view(entry);
  assert.equal(first.summary, 'First encounter');
  assert.equal(first.actions[0].label, 'Local task');
  assert.deepEqual(first.actions.map(action => action.id), ['townquest', 'town-talk']);
  assert.deepEqual(menu.view(entry), first);
  assert.deepEqual(commands, []);
  const targetId = first.actions[0].targetId;
  assert.equal(menu.dispatch('town-talk', targetId, entry).status, 'rejected');
  assert.equal(menu.dispatch('townquest', targetId, entry).status, 'ok');
  assert.deepEqual(menu.view(entry).actions.map(action => action.id), ['town-talk']);
  assert.equal(menu.dispatch('townquest', targetId, entry).status, 'rejected');
  assert.deepEqual(commands, [['townquest', ['local-task', 'ready']]]);
  live = { ...live, townQuest: { id: 'local-task', phase: 'worked', title: 'Local task', label: 'Report back' } };
  assert.notEqual(menu.view(entry).actions[0].targetId, targetId);
  assert.equal(menu.view(entry).actions[0].label, 'Report back · Local task');
});

test('standalone activation requires a live adapter and forwards the opaque contribution ID', () => {
  const entry = { ...contact, kind: 'shopkeep' };
  const id = MenuServices.collect(entry)[0].action.targetId;
  const context = {
    ...entry, serviceContext: () => entry,
    runService: (command, live, subject) => ({ status: 'ok', receipt: [command, live.actorId, subject] })
  };
  assert.deepEqual(MenuServices.activate(context, id), {
    status: 'ok', receipt: ['fishcounteroffer', 'actor', 'catch']
  });
});

test('fish and curriculum use only their supported hosts', () => {
  const fish = ['boatseller', 'farmmarket', 'stallkeep', 'shopkeep'];
  const curriculum = ['farmnursery', 'stallkeep', 'farmmarket', 'bench', 'healer',
    'specialist', 'cartographer', 'master', 'student', 'odalys'];
  for (const kind of new Set([...fish, ...curriculum, 'npc'])) {
    const actions = MenuServices.collect({ ...contact, kind, curriculumEligible: true });
    const ids = actions.map(item => item.action.id);
    assert.equal(ids.includes('fishcounteroffer'), fish.includes(kind), kind);
    assert.equal(ids.includes('curriculum'), curriculum.includes(kind), kind);
  }
});
