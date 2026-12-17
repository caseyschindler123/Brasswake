
const test = require('node:test');
const assert = require('node:assert/strict');
const PlayerHost = require('../src/menu_player_host');
const Bag = require('../src/menu_bag');
const Ledger = require('../src/menu_ledger');
const ProfessionInventory = require('../src/profession_inventory');
const ProfessionKitView = require('../src/profession_kit_view');
const FieldJournal = require('../src/field_journal');
const FieldKits = require('../src/field_kits');
const SqlMastery = require('../src/sql_mastery');
const Learning = require('../src/learning');
const ProfessionLearning = require('../src/profession_learning');

function fixture() {
  const state = { actor: { uid: 'gardener', gold: 0, inv: [], farmGoods: {} }, worldId: 0, ready: true };
  const world = { sqlMastery: SqlMastery.fresh() };
  const calls = [];
  const frames = [];
  const taskRows = [
    { taskId: 'plant', action: 'Plant oats', progress: { label: 'Plots', current: 1, total: 2 } },
    { taskId: 'harvest', action: 'Harvest oats', status: 'complete' }
  ];
  let selected;
  let sequence = 0;
  let player;
  function frame(entry) {
    const parent = frames.at(-1);
    return { ...entry, actorId: state.actor.uid, worldId: state.worldId, sessionId: 'save-1',
      callerInstanceId: parent?.instanceId, instanceId: ++sequence };
  }
  const ok = { status: 'ok' };
  const shell = {
    current: () => frames.at(-1),
    open: entry => {
      for (const previous of frames.splice(0)) player.disposeFrame(previous);
      frames.push(frame(entry));
      return ok;
    },
    push: entry => { frames.push(frame(entry)); return ok; },
    back: () => { player.disposeFrame(frames.pop()); return ok; },
    close: () => { for (const entry of frames.splice(0)) player.disposeFrame(entry); return ok; },
    selectSection: section => { frames.at(-1).section = section; return ok; },
    refresh: () => calls.push('refresh')
  };
  const kitContext = id => ({
    actor: state.actor, worldId: 0, farm: { books: {} }, kitId: id, inventory: ProfessionInventory,
    goodInfo: () => ({ name: 'Oat seed' })
  });
  const context = kitContext('field');
  assert.equal(ProfessionInventory.apply(context, ProfessionInventory.quote(context, {
    kind: 'grant', kitId: 'field', tool: { id: 'hoe', name: 'Hoe', kitId: 'field', group: 'tools' }
  })).ok, true);
  context.actor.farmGoods['seed:oats'] = 3;

  const game = {
    state: () => state,
    shell: () => shell,
    rules: { ProfessionInventory, ProfessionKitView, FieldJournal, SqlMastery, Learning, ProfessionLearning },
    bag: () => ({ items: [{ id: 'tonic', container: 'supplies', name: 'Tonic',
      inspect: { id: 'supply', ref: 'tonic' } }] }),
    kitContext,
    kitAdapter: id => id === 'field' ? { getKitView: FieldKits.getKitView, act: (...args) => calls.push(args[0]) } : null,
    masteryTopics: Array.from({ length: 9 }, (_, index) => 'Topic ' + index),
    masteryAllowed: () => !state.boat,
    learningWorld: () => world,
    command: (intent, context) => { calls.push({ intent, ...context }); return true; },
    focus: (actionId, targetId) => calls.push({ actionId, targetId }),
    tasks: () => ({ rows: taskRows, selected }),
    selectTask: id => { selected = taskRows.find(row => row.taskId === id); return true; },
    equipmentActivity: () => game.activity('equipment'),
    activity: kind => PlayerHost.retainActivity({
      editor: { text: '', start: 0, end: 0, direction: 'none' },
      remove() { this.parent = null; }
    }, { mount: () => calls.push('mount:' + kind), dispose: () => calls.push('dispose:' + kind) })
  };
  player = PlayerHost.create(game);
  return { player, shell, game, calls, state,
    bag: Bag.create(player.host), ledger: Ledger.create(player.host), journal: player.journal.create() };
}

function slot() {
  return { append(node) { this.node = node; node.parent = this; } };
}

test('fresh HUD Ledger opens Progress and contextual Journal returns to the same Sandbox editor', () => {
  const { player, shell, ledger, journal, calls } = fixture();
  player.openLedger();
  assert.equal(shell.current().section, 'progress');
  assert.equal(ledger.view(shell.current()).rows.length, 9);
  assert.deepEqual(calls, []);
  const before = shell.current();
  ledger.dispatch('ledger.section', 'sandbox', before);
  const workspace = ledger.view(shell.current()).workspace;
  const sandbox = slot();
  workspace.mount(sandbox);
  Object.assign(sandbox.node.editor, { text: 'SELECT name FROM oats', start: 7, end: 11, direction: 'backward' });
  workspace.suspend();
  player.openTasks('plant');
  assert.equal(shell.current().pageId, 'journal.active');
  assert.match(journal.view(shell.current()).rows[0].note, /Plots · 1\/2/);
  assert.equal(journal.dispatch('journal.inspect', 'plant', shell.current()).status, 'ok');
  assert.equal(journal.view(shell.current()).dock.actions[0].label, 'Track');
  assert.equal(journal.dispatch('journal.track', 'plant', shell.current()).status, 'ok');
  assert.equal(shell.current().instanceId, before.instanceId);
  assert.equal(shell.current().section, 'sandbox');
  workspace.resume();
  assert.equal(calls.filter(call => call === 'mount:sandbox').length, 1);
  assert.deepEqual(sandbox.node.editor, { text: 'SELECT name FROM oats', start: 7, end: 11, direction: 'backward' });
});

test('section changes detach and reattach the retained editor, then frame exit disposes it', () => {
  const { player, shell, ledger, calls } = fixture();
  player.openLedger('sandbox');
  const first = slot();
  const frame = shell.current();
  const workspace = ledger.view(frame).workspace;
  workspace.mount(first);
  workspace.dispose();
  assert.equal(first.node.parent, null);
  shell.selectSection('lessons');
  assert.equal(ledger.view(shell.current()).section, 'lessons');
  shell.selectSection('sandbox');
  const second = slot();
  const rebuilt = ledger.view(shell.current()).workspace;
  assert.equal(rebuilt.id, workspace.id);
  rebuilt.mount(second);
  assert.equal(second.node, first.node);
  assert.equal(calls.filter(call => call === 'mount:sandbox').length, 1);
  shell.close();
  assert.equal(calls.filter(call => call === 'dispose:sandbox').length, 1);
});

test('practice uses current mastery and restores the originating control only for its live frame', () => {
  const { player, shell, ledger, calls, state } = fixture();
  player.openLedger();
  const start = shell.current();
  const practice = ledger.view(start).dock.actions[0];
  ledger.dispatch(practice.id, practice.targetId, start);
  const command = calls.pop();
  assert.equal(command.intent.circle, 0);
  assert.equal(command.intent.conceptId, practice.targetId);
  command.onReturn();
  assert.deepEqual(calls.splice(0), ['refresh', { actionId: practice.id, targetId: practice.targetId }]);
  state.actor = { uid: 'someone-else' };
  command.onReturn();
  assert.deepEqual(calls, []);
  assert.equal(ledger.dispatch(practice.id, practice.targetId, start).status, 'rejected');
});

test('live field rows, equipment workspace and bag inspect retain their owners', () => {
  const { player, shell, bag, calls } = fixture();
  player.openBag();
  const item = bag.view(shell.current()).rows[0];
  bag.dispatch(item.actionId, item.id, shell.current());
  assert.deepEqual(calls.pop().intent, {
    type: 'bag.inspect', operation: 'supply', ref: 'tonic', itemId: 'tonic', container: 'supplies', returnFocusId: item.id
  });
  shell.selectSection('equipment');
  const equipment = slot();
  bag.view(shell.current()).workspace.mount(equipment);
  assert.equal(calls.pop(), 'mount:equipment');
  player.openKit('field');
  const groups = bag.view(shell.current()).inventory.groups;
  assert.deepEqual(groups.find(group => group.id === 'tools').capacity, { used: 1, max: 1 });
  assert.deepEqual(groups.find(group => group.id === 'supplies').capacity, { used: 1, max: 4 });
  const hoe = bag.view(shell.current()).rows.find(row => row.label === 'Hoe' && row.group === 'Tools');
  const kitFrame = shell.current();
  assert.equal(bag.dispatch(hoe.detailsActionId, hoe.id, kitFrame).status, 'ok');
  assert.equal(shell.current().pageId, 'bag.item');
  const detail = bag.view(shell.current());
  assert.equal(detail.detailIcon, 'hammer');
  const equip = detail.dock.actions[0];
  bag.dispatch(equip.id, equip.targetId, shell.current());
  assert.equal(calls.find(call => call.id === 'field-select-tool')?.id, 'field-select-tool');
  shell.back();
  assert.equal(shell.current().instanceId, kitFrame.instanceId);
  assert.ok(bag.view(shell.current()).rows.some(row => row.id === hoe.id));
  shell.back();
  assert.equal(shell.current().section, 'equipment');
});

test('committed drag equipment changes refresh the mounted paper doll', () => {
  const { player, game, shell, bag, calls, state } = fixture();
  const boots={id:'boots',slot:'feet'};
  state.actor.eq={feet:boots.id};
  const painted=[];
  game.equipmentActivity=()=>PlayerHost.retainActivity({remove(){}},{
    mount:()=>painted.push(state.actor.eq.feet),
    resume:()=>painted.push(state.actor.eq.feet)
  });
  game.command=()=>{
    delete state.actor.eq.feet;
    return {status:'ok'};
  };
  player.openBag();
  const entry=shell.current();
  bag.view(entry).workspace.mount(slot());
  assert.equal(painted.at(-1),boots.id);
  player.host.execute({type:'bag.action',operation:'unequip',ref:{id:boots.id,s:'feet'}},entry);
  assert.equal(painted.at(-1),undefined);
  assert.deepEqual(calls.slice(-2),['refresh',{actionId:'bag.itemAction',targetId:'["unequip",{"id":"boots","s":"feet"}]'}]);
});

test('ashore section policy, combat entry and duplicate asynchronous commands are guarded', async () => {
  const { player, shell, ledger, game, state } = fixture();
  state.boat = true;
  player.openLedger();
  assert.equal(ledger.dispatch('ledger.section', 'sandbox', shell.current()).status, 'rejected');
  state.boat = false;
  state.fighting = true;
  assert.equal(player.openBag().status, 'rejected');
  state.fighting = false;
  shell.selectSection('sandbox');
  const sandbox = shell.current();
  assert.equal(player.openSandboxReference('ledger.help').status, 'ok');
  assert.equal(shell.current().pageId, 'ledger.help');
  assert.equal(shell.current().callerInstanceId, sandbox.instanceId);
  shell.back();
  assert.equal(shell.current(), sandbox);
  assert.equal(player.openSandboxReference('ledger.lessons.reader').status, 'rejected');
  assert.equal(player.openJournal().status, 'ok');
  assert.equal(shell.current().pageId, 'journal');
  assert.equal(shell.current().callerInstanceId, sandbox.instanceId);
  game.journalRecords = section => section === 'story' ? [{ id: 'ilva-page-1', details: 'Travel note' }] : [];
  assert.equal(player.readStoryRecord('unknown-page').status, 'rejected');
  assert.equal(player.readStoryRecord('ilva-page-1').status, 'ok');
  assert.equal(shell.current().pageId, 'journal.detail');
  assert.equal(shell.current().params.sourceSection, 'story');
  assert.equal(player.openDailyDrills().status, 'ok');
  assert.equal(shell.current().pageId, 'ledger.lessons.drillList');
  game.ledger = pageId => pageId === 'ledger.lessons.practice' ? { commands: [
    { id: 'begin', operation: 'lesson.practice', ref: { id: 'select' } }
  ] } : undefined;
  player.openDojoLessons(1, '1.0');
  assert.equal(shell.current().pageId, 'ledger.lessons.specialist');
  shell.push({ pageId: 'ledger.lessons.practice', params: { recordId: 'select' } });
  let settle;
  game.command = () => new Promise(resolve => { settle = resolve; });
  const action = ledger.dispatch('ledger.command', 'begin', shell.current());
  assert.equal(ledger.dispatch('ledger.command', 'begin', shell.current()).status, 'busy');
  settle(true);
  assert.equal((await action).status, 'ok');
});

test('mastery calculations maintain one mounted session and dispose with the Circle frame', () => {
  const { player, shell, ledger, calls } = fixture();
  player.openLedger();
  ledger.dispatch('ledger.circle', 'circle-0', shell.current());
  const circle = shell.current();
  const data = ledger.view(circle);
  assert.equal(data.workspaceLabel, 'Mastery calculations');
  const first = slot();
  data.workspace.mount(first);
  first.node.editor.text = 'matrix cell 2';
  const refreshed = ledger.view(circle);
  assert.equal(refreshed.workspace.id, data.workspace.id);
  refreshed.workspace.suspend();
  refreshed.workspace.resume();
  assert.equal(first.node.editor.text, 'matrix cell 2');
  assert.equal(calls.filter(call => call === 'mount:mastery').length, 1);
  shell.back();
  assert.equal(calls.filter(call => call === 'dispose:mastery').length, 1);
});

test('equipment remains an illustrated inventory without a dedicated activity binding', () => {
  const { player, shell, bag, game } = fixture();
  delete game.equipmentActivity;
  game.bag = () => ({ equipment: [{ id: 'steel', name: 'Steel helm', container: 'gear', icon: 'helm' }] });
  player.openBag();
  shell.selectSection('equipment');
  const data = bag.view(shell.current());
  assert.equal(data.listKind, 'inventory');
  assert.equal(data.workspace, undefined);
  assert.equal(data.rows[0].icon, 'helm');
  assert.equal(data.rows[0].detailsActionId, 'bag.inspect');
});

test('every live Bag and Ledger view declares its renderer slots', () => {
  const { player, shell, game, bag, ledger } = fixture();
  const checked = new Set();
  function check(provider) {
    const entry = shell.current();
    const page = provider.pages.find(candidate => candidate.id === entry.pageId);
    const view = provider.view(entry);
    for (const name of ['details', 'dock', 'workspace']) {
      if (view[name] != null) {
        assert.ok(page.slots.includes(name), page.id + ' uses undeclared slot ' + name);
        checked.add(page.id + ':' + name);
      }
    }
    return view;
  }

  player.openBag();
  check(bag);
  shell.selectSection('equipment');
  check(bag);
  shell.selectSection('kits');
  check(bag);
  const field = game.kitAdapter('field');
  game.kitAdapter = () => ({
    ...field,
    getKitView: (id, context) => ({
      ...field.getKitView(id, context),
      actions: [{ id: 'review-kit', label: 'Review kit' }]
    })
  });
  player.openKit('field');
  const kit = check(bag);
  const hoe = kit.rows.find(row => row.label === 'Hoe');
  bag.dispatch(hoe.detailsActionId, hoe.id, shell.current());
  check(bag);
  shell.back();
  check(bag);

  player.openLedger();
  const progress = check(ledger);
  const titles = progress.actions.find(action => action.id === 'ledger.titles');
  ledger.dispatch(titles.id, null, shell.current());
  check(ledger);
  shell.back();
  const circle = progress.rows[0];
  ledger.dispatch(circle.actionId, circle.id, shell.current());
  check(ledger);
  shell.back();
  for (const section of ['lessons', 'sandbox', 'exams']) {
    shell.selectSection(section);
    check(ledger);
  }

  for (const key of ['bag.kit:dock', 'bag.item:dock', 'ledger.progress:dock', 'ledger.circle:dock']) {
    assert.ok(checked.has(key), key + ' regression was exercised');
  }
});

test('a Circle can restore chart presentation when reopened from the same Ledger frame', () => {
  const { player, shell, ledger, game } = fixture();
  const seen = [];
  game.activity = (kind, entry, presentation) => {
    seen.push([kind, entry.params?.circle, presentation]);
    return PlayerHost.retainActivity({ remove() {} }, { snapshot: () => ({ chart: true, cell: 'current' }) });
  };
  player.openLedger();

  ledger.dispatch('ledger.circle', 'circle-0', shell.current());
  ledger.view(shell.current()).workspace.mount(slot());
  shell.back();
  ledger.dispatch('ledger.circle', 'circle-0', shell.current());
  ledger.view(shell.current()).workspace.mount(slot());
  assert.deepEqual(seen.filter(([kind]) => kind === 'mastery'), [
    ['mastery', 0, undefined], ['mastery', 0, { chart: true, cell: 'current' }]
  ]);
});

test('Bag header opens the live 42-slot breakdown and Back restores the same Bag frame', () => {
  const { player, shell, state, bag } = fixture();
  state.actor.inv = Array.from({ length: 42 }, (_, index) => ({
    id: 'gear-' + index, trophy: index >= 40
  }));
  state.actor.eq = { feet: 'gear-0', weapon: 'gear-1', shield: 'lost-gear' };
  assert.equal(player.openBag().status, 'ok');
  const root = shell.current();
  const view = bag.view(root);
  assert.equal(view.inventory.capacityActionId, 'bag.capacity');
  assert.deepEqual(view.inventory.capacity, { used: 42, max: 60 });
  assert.equal(view.inventory.groups[0].label, 'Gear');
  assert.equal(view.inventory.groups[1].label, 'Items');
  const headerAction = view.actions.find(action => action.id === view.inventory.capacityActionId);
  assert.ok(headerAction);
  assert.notEqual(headerAction.enabled, false);
  assert.equal(view.dock, undefined);
  assert.equal(bag.dispatch(headerAction.id, null, root).status, 'ok');
  const detail = shell.current();
  assert.equal(detail.pageId, 'bag.capacity');
  assert.equal(bag.view(detail).summary, '42 of 60 slots used');
  assert.match(bag.view(detail).details, /Worn 2 · Unworn 38 · Trophies 2/);
  assert.match(bag.view(detail).details, /Items and profession kits use separate storage/);
  shell.back();
  assert.equal(shell.current().instanceId, root.instanceId);
  assert.equal(bag.view(shell.current()).inventory.capacityActionId, headerAction.id);
});

test('assembled production manifest registers the Bag capacity action and destination', () => {
  const registry = require('../src/menu_registry').create();
  const MenuManifest = require('../src/menu_manifest');
  const providers = MenuManifest.create({
    market: require('../src/menu_market_host').create({}),
    places: require('../src/menu_places_host').create({}),
    player: PlayerHost.create({ rules: {} })
  }, {
    MenuMarket: require('../src/menu_market'),
    MenuBag: Bag,
    MenuLedger: Ledger
  });
  for (const provider of providers) {
    for (const page of provider.create().pages) registry.register(page);
  }
  registry.validate();
  const capacity = registry.get('bag.items').actions.find(action => action.id === 'bag.capacity');
  assert.deepEqual(capacity, {
    id: 'bag.capacity', label: 'Inventory capacity', command: 'bag.capacity', role: 'secondary',
    destination: 'bag.capacity'
  });
  assert.equal(registry.get(capacity.destination).title, 'Inventory capacity');
});

test('Ledger native handoff restores command focus only on the host return', () => {
  const { player, shell, calls, game } = fixture();
  player.openLedger('lessons');
  const entry = shell.current();
  let returnToCommand;
  game.command = (_intent, hooks) => {
    returnToCommand = hooks.onReturn;
    return { status:'ok', deferFocus:true };
  };
  const result = player.host.execute({
    type:'ledger.command', operation:'lesson.practice', ref:'select', returnFocusId:'practice'
  },entry);
  assert.equal(result.status,'ok');
  assert.deepEqual(calls,[]);
  returnToCommand();
  assert.deepEqual(calls,['refresh',{actionId:'ledger.command',targetId:'practice'}]);
});
