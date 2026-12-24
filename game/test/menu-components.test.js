const assert = require('node:assert/strict');
const test = require('node:test');
const MenuRegistry = require('../src/menu_registry');
const MenuComponents = require('../src/menu_components');

// Minimal DOM used by the production renderer. Moving a focused node simulates
// browsers that drop focus during DOM moves.
class Node {
  constructor(doc, tag) {
    Object.assign(this, {
      doc, tag, children: [], parent: null, dataset: {}, attributes: new Map(),
      listeners: new Map(), hidden: false, value: '', scrollTop: 0, copy: ''
    });
  }

  get textContent() { return this.copy + this.children.map(node => node.textContent).join(''); }
  set textContent(value) { this.replaceChildren(); this.copy = value; }
  set innerHTML(value) { assert.fail('Raw markup write: ' + value); }
  get firstElementChild() { return this.children[0]; }
  get parentNode() { return this.parent; }
  get selectedOptions() { return this.children.filter(option => option.value === this.value).slice(0, 1); }

  append(...nodes) { nodes.forEach(node => this.insertBefore(node, null)); }
  insertBefore(node, before) {
    if (node === before) return;
    assert.ok(!before || before.parentNode === this, 'insertBefore reference belongs to its parent');
    node.remove();
    const index = before ? this.children.indexOf(before) : this.children.length;
    this.children.splice(index, 0, node);
    node.parent = this;
  }

  replaceChildren() { for (const node of [...this.children]) node.remove(); }
  remove() {
    if (this.parent) {
      if (this.contains(this.doc.activeElement)) this.doc.activeElement = null;
      this.parent.children.splice(this.parent.children.indexOf(this), 1);
      this.parent = null;
    }
  }

  contains(node) { return !!node && (node === this || this.children.some(child => child.contains(node))); }
  querySelector(selector) {
    return walk(this).slice(1).find(node =>
      (selector === '.menu-session-form[data-session-layout="settings"]' &&
      node.className === 'menu-session-form' && node.dataset.sessionLayout === 'settings') ||
      (selector === '.sql-workbench[data-sql-submit]:not([hidden])' && node.className?.split(' ').includes('sql-workbench') &&
        node.dataset.sqlSubmit && !node.hidden) ||
      (selector === '[data-inventory-group="catch"]' && node.dataset.inventoryGroup === 'catch') ||
      (selector === '.tally-side' && node.className === 'tally-side'));
  }

  closest(selector) {
    const match = {
      'button[data-menu-action]': node => node.tag === 'button' && 'menuAction' in node.dataset,
      '[data-menu-row]': node => 'menuRow' in node.dataset,
      '[hidden]': node => node.hidden,
      '[hidden], [inert]': node => node.hidden || node.inert
    }[selector];
    return match(this) ? this : this.parent?.closest(selector);
  }

  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  addEventListener(name, listener) { this.listeners.set(name, listener); }
  removeEventListener(name, listener) {
    if (this.listeners.get(name) === listener) this.listeners.delete(name);
  }

  dispatch(name) {
    const event = { target: this, stopped: false, stopPropagation() { this.stopped = true; } };
    for (let node = this; node && !event.stopped; node = node.parent) node.listeners.get(name)?.(event);
  }

  focus() { this.doc.activeElement = this; }
}

function document() {
  const doc = { activeElement: null, createElement: tag => new Node(doc, tag) };
  doc.body = doc.createElement('body');
  return doc;
}

function walk(node) { return [node, ...node.children.flatMap(walk)]; }
function byAction(root, id, target = '') {
  return walk(root).find(node => node.tag === 'button' &&
    node.dataset.menuAction === id && node.dataset.menuTarget === target);
}
function row(id, overrides = {}) {
  return { id, label: id, actionId: 'choose', detailsActionId: 'details', ...overrides };
}
function fixture({ view = {}, navigation = {}, slots = ['details', 'dock'], count = 1 } = {}) {
  const doc = document();
  const actions = [
    ['choose', 'Choose', 'secondary'], ['details', 'Details', 'secondary'],
    ['section', 'Section', 'section'], ['confirm', 'Sell', 'primary']
  ].map(([id, label, role]) => ({ id, label, role, command: id }));
  const page = MenuRegistry.create().register({
    id: 'market.sell', owner: 'A', family: 'merchant', title: 'Sell',
    entryPoints: ['market'], sections: Array.from({ length: count }, (_, i) => ({
      id: 'goods' + i, label: 'Goods ' + i, actionId: 'section'
    })),
    availability: () => true, provider: () => ({}), actions, slots,
    inputMode: slots.includes('workspace') ? 'workspace' : 'menu', exitPolicy: { close: 'scene' },
    states: ['empty'], fixtures: ['emptyMarket']
  });
  const root = MenuComponents.render(doc, page, view, navigation);
  doc.body.append(root);
  return { root, doc };
}

test('Tamsin keeps navigation in the header and her actual reply in the dock', () => {
  const dialogue = require('../src/menu_dialogue');
  const definition = dialogue.create({ bind: (_, pages) => pages })[0];
  const page = { ...definition, sections: [], actions: definition.actions.map(([id, label]) => ({ id, label })) };
  const prompt = { speaker: { name: 'Tamsin' }, passages: ['Welcome', 'Look over there.'], passage: 1,
    turnId: 'turn-1', replies: dialogue.replies([
      { t: 'Show me the gulls', a: 'firstdayadvance' },
      { t: 'Skip the rest of the guide', a: 'gskip' }
    ]) };
  const doc = document(), calls = [];
  const root = MenuComponents.render(doc, page, definition.project(prompt), {
    onActivate: (id, target) => calls.push([id, target]), onClose() {}
  });
  doc.body.append(root);
  const previous = byAction(root, 'previous', 'turn-1');
  const skip = byAction(root, 'reply', prompt.replies[1].id);
  assert.equal(previous.getAttribute('aria-label'), 'Previous passage');
  assert.match(previous.className, /\bmenu-ui-reread\b/);
  assert.equal(previous.textContent, '↶');
  assert.equal(skip.textContent, 'Skip guide');
  assert.equal(skip.getAttribute('aria-label'), 'Skip the rest of the guide');
  assert.ok(root.firstElementChild.contains(previous) && root.firstElementChild.contains(skip));
  const dock = walk(root).find(node => node.className === 'menu-ui-dock');
  assert.equal(dock.textContent, 'Show me the gulls');
  skip.dispatch('click');
  const leave = dialogue.replies([{ t: 'Keep guiding me', a: 'gskip', d: { choice: 'stay', turn: 2 } },
    { t: 'End guide', a: 'gskip', d: { choice: 'leave', turn: 2 } }]);
  MenuComponents.update(root, definition.project({ passages: ['Ready?'], replies: leave }));
  assert.equal(root.contains(skip), false);
  assert.equal(root.contains(previous), false);
  assert.equal(dock.textContent, 'Keep guiding meEnd guide');
  skip.dispatch('click');
  assert.deepEqual(calls, [['reply', prompt.replies[1].id]]);
});

test('Poker places live actions by the felt and restores the normal dock for SQL', () => {
  const calls = [];
  let side;
  const workspace = {
    id: 'hand',
    mount(slot) {
      side = slot.doc.createElement('div');
      side.className = 'tally-side';
      slot.append(side);
    },
    dispose() { side.remove(); }
  };
  const actions = [
    { id: 'games.pokerHistory', label: 'Hand history' },
    { id: 'games.pokerLeave', label: 'Cash out' },
    { id: 'games.pokerAct', label: 'Call 2', targetId: 'call-target', tableAction: 'call' }
  ];
  const Activity = require('../src/menu_activity_host');
  const definition = Activity.create({}).providers[0].create().pages.find(page => page.id === 'games.poker');
  const doc = document();
  let rotate;
  const landscape = {
    matches: false,
    addEventListener(_type, callback) { rotate = callback; },
    removeEventListener() {}
  };
  doc.defaultView = { matchMedia: () => landscape };
  const root = MenuComponents.render(doc, definition,
    { surface: 'poker-table', tableHeader: ['Blinds 1/2'], details: 'Your turn', workspace, dock: { actions } },
    { onActivate: (id, target) => calls.push([id, target]) });
  doc.body.append(root);
  const history = byAction(root, 'games.pokerHistory');
  const call = byAction(root, 'games.pokerAct', 'call-target');
  assert.equal(history.parentNode.parentNode.className, 'menu-ui-table-buttons');
  assert.ok(side.contains(call));
  assert.equal(call.parentNode.className, 'menu-ui-action tally-call');
  landscape.matches = true;
  rotate();
  landscape.matches = false;
  rotate();
  assert.ok(side.contains(call));
  call.dispatch('click');
  history.dispatch('click');
  assert.deepEqual(calls, [['games.pokerAct', 'call-target'], ['games.pokerHistory', null]]);
  MenuComponents.update(root, { surface: 'workbench', dock: { actions: [{ id: 'games.pokerRun' }] } });
  assert.equal(byAction(root, 'games.pokerHistory'), undefined);
  const run = byAction(root, 'games.pokerRun');
  assert.equal(walk(root).find(node => node.className === 'menu-ui-dock').parentNode, root);
  run.dispatch('click');
  assert.deepEqual(calls.at(-1), ['games.pokerRun', null]);
});

test('original surfaces opt in to a validated class and keep the same chrome bindings', () => {
  const calls = [];
  const { root } = fixture({ navigation: {
    hasParent: true, onBack: () => calls.push('back'), onClose: () => calls.push('close')
  } });
  const back = byAction(root, 'back');
  const close = byAction(root, 'close');
  for (const surface of ['workbench', 'cast', 'landing', 'title', 'conversation', 'crafting', 'inventory']) {
    const layout = surface === 'conversation' ? 'sheet' : 'full';
    MenuComponents.update(root, { surface, layout });
    assert.equal(root.className, 'menu-ui-page menu-ui-layout-' + layout + ' menu-ui-surface-' + surface);
    assert.equal(byAction(root, 'back'), back);
    assert.equal(byAction(root, 'close'), close);
  }
  assert.throws(() => MenuComponents.update(root, { surface: 'title extra-class' }), /Unknown menu surface/);
  assert.equal(root.className, 'menu-ui-page menu-ui-layout-full menu-ui-surface-inventory');
  MenuComponents.update(root, {});
  assert.equal(root.className, 'menu-ui-page menu-ui-layout-sheet');
  back.dispatch('click');
  close.dispatch('click');
  assert.deepEqual(calls, ['back', 'close']);
});

test('camp choices stay in place when their sheet fits below the keyboard threshold', () => {
  const view = { layout: 'sheet', actionLayout: 'choices',
    actions: [{ id: 'choose', label: 'Until evening' }, { id: 'confirm', label: 'Sleep' },
      { id: 'details', label: 'Rest by the fire' }] };
  const { root, doc } = fixture({ view });
  doc.defaultView = { visualViewport: { height: 390 } };
  const choices = byAction(root, 'choose').parentNode.parentNode;
  // Model a short docked row and a tall stack inside the content.
  for (const height of [176, 354, 176]) {
    root.offsetHeight = height;
    MenuComponents.update(root, view);
    assert.equal(choices.parentNode === root, true, 'Wake choices must stay docked');
  }
  doc.defaultView.visualViewport.height = 160;
  MenuComponents.update(root, view);
  assert.equal(choices.parentNode.className, 'menu-ui-content');
  MenuComponents.dispose(root);
});

test('intrinsic conversations place choices using the available viewport', () => {
  const view = { surface: 'conversation', layout: 'sheet', actionLayout: 'choices',
    actions: [{ id: 'choose', label: 'Board for Tallyport' }, { id: 'details', label: 'Stay ashore' }] };
  let reflow, disconnected = false, nextFrame = 0;
  const frames = new Map();
  const flushFrame = () => {
    for (const [id, callback] of [...frames]) {
      frames.delete(id);
      callback();
    }
  };
  const { root, doc } = fixture({ view, navigation: {
    attachRoot(root) {
      root.doc.defaultView = {
        visualViewport: { height: 720 },
        requestAnimationFrame(callback) { frames.set(++nextFrame, callback); return nextFrame; },
        cancelAnimationFrame(id) { frames.delete(id); },
        ResizeObserver: class {
          constructor(callback) { reflow = callback; }
          observe() {}
          disconnect() { disconnected = true; }
        }
      };
      root.offsetHeight = 181;
    }
  } });
  const board = byAction(root, 'choose');
  const choices = board.parentNode.parentNode;
  assert.equal(choices.parentNode, root);
  root.offsetHeight = 259;
  reflow();
  root.offsetHeight = 181;
  board.focus();
  reflow();
  assert.equal(frames.size, 1);
  flushFrame();
  assert.equal(choices.parentNode, root);
  assert.equal(doc.activeElement, board);
  board.getBoundingClientRect = () => ({ top: 50, bottom: 98 });
  walk(root).find(node => node.className === 'menu-ui-content').getBoundingClientRect =
    () => ({ top: 44, bottom: 160 });
  doc.defaultView.visualViewport.height = 160;
  reflow();
  assert.equal(choices.parentNode, root);
  flushFrame();
  assert.equal(choices.parentNode.className, 'menu-ui-content');
  assert.equal(doc.activeElement, board);
  doc.defaultView.visualViewport.height = 390;
  reflow();
  root.inert = true;
  doc.activeElement = doc.body;
  flushFrame();
  assert.equal(choices.parentNode.className, 'menu-ui-content');
  assert.equal(doc.activeElement, doc.body);
  root.inert = false;
  reflow();
  flushFrame();
  assert.equal(choices.parentNode, root);
  reflow();
  MenuComponents.dispose(root);
  assert.equal(disconnected, true);
  assert.equal(frames.size, 0);
});

test('character balances describe stable section names and do not change the selected action', () => {
  const page = {
    id: 'character', title: 'Character', family: 'player', slots: [], actions: [{ id: 'section', label: 'Section' }],
    sections: ['Skills', 'Attributes'].map(label => ({ label, id: label.toLowerCase(), actionId: 'section' }))
  };
  const view = { section: 'skills', listKind: 'progress', pointBudget: { skills: 3, attributes: 2 } };
  const root = MenuComponents.render(document(), page, view);
  const tab = byAction(root, 'section', 'skills');
  assert.equal(tab.getAttribute('aria-description'), '3 skill points available');
  assert.equal(tab.firstElementChild.getAttribute('aria-hidden'), 'true');
  assert.equal(tab.firstElementChild.textContent, '3 available');
  assert.equal(tab.getAttribute('aria-current'), 'true');
  assert.equal(byAction(root, 'section', 'attributes').getAttribute('aria-description'), '2 attribute points available');
  assert.equal(walk(root).find(node => node.tag === 'select').selectedOptions[0].textContent, 'Skills · 3 available');
  assert.throws(() => MenuComponents.update(root, {...view, pointBudget: {skills: -1, attributes: 2}}), /budget/);
});

test('title section counts describe the existing tabs and picker without changing the action', () => {
  const calls = [];
  const view = { surface: 'title', section: 'goods1', sectionCounts: {
    goods0: { used: 0, limit: 4 }, goods1: { used: 2, limit: 4 }
  } };
  const { root } = fixture({ count: 2, view, navigation: { onAction: (...args) => calls.push(args) } });
  const tab = byAction(root, 'section', 'goods1');
  const picker = walk(root).find(node => node.tag === 'select');
  const option = picker.selectedOptions[0];
  assert.equal(tab.getAttribute('aria-description'), '2 of 4 slots used');
  assert.equal(tab.getAttribute('aria-current'), 'true');
  assert.equal(tab.firstElementChild.textContent, '2 / 4');
  assert.equal(tab.firstElementChild.getAttribute('aria-hidden'), 'true');
  assert.equal(option.textContent, 'Goods 1');
  assert.equal(option.getAttribute('aria-description'), '2 of 4 slots used');
  tab.dispatch('click');
  assert.deepEqual(calls, [['section', 'goods1']]);
  assert.throws(() => MenuComponents.update(root, { ...view, sectionCounts: {
    unregistered: { used: 0, limit: 4 }
  } }), /Invalid title section counts/);
  assert.throws(() => MenuComponents.update(root, { ...view, sectionCounts: {
    goods1: { used: 5, limit: 4 }
  } }), /Invalid title section counts/);
  MenuComponents.update(root, { section: 'goods1' });
  assert.equal(byAction(root, 'section', 'goods1'), tab);
  assert.equal(tab.getAttribute('aria-description'), null);
  assert.equal(tab.textContent, 'Goods 1');
  assert.equal(option.getAttribute('aria-description'), null);
});

test('renders literal text, selection, price, details and a separate dock', () => {
  const label = '<img src=x onerror="alert(1)">';
  const { root } = fixture({ view: {
    rows: [row('oats', { label, count: 7, price: 2, selected: true })], details: '<strong>Details</strong>',
    dock: { summary: '1 item · 2 gold', actions: [{ id: 'confirm' }] }
  } });
  const main = byAction(root, 'choose', 'oats');
  assert.match(main.getAttribute('aria-label'), /7 owned.*2 gold/);
  assert.ok(main.textContent.includes(label));
  assert.equal(main.getAttribute('aria-pressed'), 'true');
  assert.equal(byAction(root, 'details', 'oats').getAttribute('aria-label'), 'Details · ' + label);
  assert.ok(root.textContent.includes('<strong>Details</strong>'));
  assert.equal(byAction(root, 'confirm').parent.parent.dataset.menuGroup, 'dock');
  assert.equal(walk(root).filter(node => node.tag === 'h2').length, 1);
});

test('dispatches stable IDs once and routes chrome to separate callbacks', () => {
  const calls = [];
  const { root } = fixture({
    view: { rows: [row('oats'), row('reserved', { enabled: false, reason: 'Reserved for a task' })] },
    navigation: {
      hasParent: true, onBack: () => calls.push('back'), onClose: () => calls.push('close'),
      onAction: (...args) => calls.push(args)
    }
  });
  byAction(root, 'choose', 'oats').firstElementChild.dispatch('click');
  byAction(root, 'choose', 'reserved').dispatch('click');
  byAction(root, 'details', 'reserved').dispatch('click');
  byAction(root, 'back').dispatch('click');
  byAction(root, 'close').dispatch('click');
  assert.deepEqual(calls, [['choose', 'oats'], ['details', 'reserved'], 'back', 'close']);
  assert.match(root.textContent, /Reserved for a task/);
  MenuComponents.dispose(root);
  byAction(root, 'choose', 'oats').dispatch('click');
  assert.equal(calls.length, 4);
});

test('shows an exact row note and disabled reason once while preserving distinct reasons', () => {
  const reason = 'Ask a traveler or explore the world.';
  const calls = [];
  const { root } = fixture({
    view: { rows: [
      row('sealed', { label: 'Missing page', note: reason, reason, enabled: false }),
      row('reserved', { label: 'Oats', note: 'Discovered', reason, enabled: false }),
      row('quiet', { label: 'Hare', note: 'Discovered', reason, showReason: false, enabled: false })
    ] },
    navigation: { onAction: (...args) => calls.push(args) }
  });
  for (const [id, label, displayed] of [
    ['sealed', 'Missing page · ' + reason, reason],
    ['reserved', 'Oats · Discovered · ' + reason, 'Discovered · ' + reason],
    ['quiet', 'Hare · Discovered · ' + reason, 'Discovered']
  ]) {
    const main = byAction(root, 'choose', id);
    assert.equal(walk(main).find(node => node.className === 'menu-ui-row-note').textContent, displayed);
    assert.equal(main.getAttribute('aria-label'), label);
    assert.equal(main.getAttribute('aria-disabled'), 'true');
    main.dispatch('click');
  }
  assert.deepEqual(calls, []);
});

test('restores focus after reorder and chooses nearest row when the target disappears', () => {
  const { root, doc } = fixture({ view: { rows: [row('oats'), row('peas'), row('barley')] } });
  const focused = byAction(root, 'details', 'peas');
  const content = root.children[2];
  content.scrollTop = 80;
  focused.focus();
  MenuComponents.update(root, { rows: [row('peas', { label: 'Fresh peas' }), row('oats'), row('barley')] });
  assert.equal(doc.activeElement, focused);
  assert.equal(byAction(root, 'details', 'peas'), focused);
  assert.equal(content.scrollTop, 80);
  MenuComponents.update(root, { rows: [row('oats'), row('barley')] });
  assert.equal(doc.activeElement, byAction(root, 'choose', 'oats'));
  MenuComponents.update(root, {});
  assert.equal(doc.activeElement.tag, 'h2');
});

test('overflow picker identifies the current section and submits a stable section ID', () => {
  const calls = [];
  const { root } = fixture({
    count: 6, view: { section: 'goods3' }, navigation: { onAction: (...args) => calls.push(args) }
  });
  const nav = root.children[1];
  const picker = nav.children[1];
  assert.equal(nav.dataset.menuOverflow, 'always');
  assert.equal(picker.tag, 'select');
  assert.equal(picker.getAttribute('aria-label'), 'Section');
  assert.equal(picker.selectedOptions[0].textContent, 'Goods 3');
  assert.equal(picker.value, 'goods3');
  assert.equal(byAction(root, 'section', 'goods3').getAttribute('aria-current'), 'true');
  picker.value = 'goods4';
  picker.dispatch('change');
  assert.deepEqual(calls, [['section', 'goods4']]);
  assert.equal(byAction(root, 'back'), undefined);
});

test('keeps the mounted workspace and editor focus through refresh, then disposes once', () => {
  const calls = [];
  let editor;
  const workspace = {
    id: 'query',
    mount(node) { calls.push('mount'); editor = node.doc.createElement('textarea'); node.append(editor); },
    dispose() { calls.push('dispose'); }
  };
  const { doc, root } = fixture({ slots: ['workspace'], view: { workspace } });
  editor.value = 'SELECT';
  editor.focus();
  MenuComponents.update(root, { workspace: { ...workspace }, rows: [row('oats')] });
  assert.deepEqual(calls, ['mount']);
  assert.equal(doc.activeElement, editor);
  assert.equal(editor.value, 'SELECT');
  MenuComponents.dispose(root);
  MenuComponents.dispose(root);
  assert.deepEqual(calls, ['mount', 'dispose']);
});

test('places a mounted search before the rows and preserves it when results change', () => {
  let search;
  const workspace = {
    id: 'species-search',
    mount(slot) {
      search = slot.doc.createElement('input');
      search.type = 'search';
      slot.append(search);
    },
    dispose() { search.remove(); }
  };
  const { root, doc } = fixture({ slots: ['workspace'], view: { workspace, rows: [row('oats')] } });
  const disclosure = search.parentNode.parentNode;
  const rows = walk(root).find(node => node.className === 'menu-ui-rows');
  assert.equal(disclosure.parentNode, rows.parentNode);
  const children = rows.parentNode.children;
  assert(children.indexOf(disclosure) < children.indexOf(rows));
  search.value = 'oats';
  search.focus();
  MenuComponents.update(root, { workspace, rows: [] });
  assert.equal(doc.activeElement, search);
  assert.equal(search.value, 'oats');
  assert(children.indexOf(disclosure) < children.indexOf(rows));
});

test('rejects rogue actions, duplicate rows, missing lock reasons and undeclared slots', () => {
  assert.throws(() => fixture({ view: { actions: [{ id: 'rogue' }] } }), /Undeclared menu action/);
  assert.throws(() => fixture({ view: { rows: [row('oats'), row('oats')] } }), /unique stable keys/);
  assert.throws(() => fixture({ view: { rows: [row('oats', { enabled: false })] } }), /requires a reason/);
  assert.throws(() => fixture({ slots: [], view: { details: 'Unexpected details' } }), /Undeclared menu slot/);
});


test('workspace controls stay outside shared action delegation', () => {
  const calls = [];
  let control;
  const { root } = fixture({
    slots: ['workspace'],
    navigation: { onAction: (...args) => calls.push(args) },
    view: {
      workspace: {
        id: 'editor',
        mount(node) {
          control = node.doc.createElement('button');
          control.dataset.menuAction = 'confirm';
          node.append(control);
        },
        dispose() {}
      },
      actions: [{ id: 'confirm' }]
    }
  });
  control.dispatch('click');
  byAction(root, 'confirm').dispatch('click');
  assert.deepEqual(calls, [['confirm', null]]);
});

test('renders distinct quantities, trusted row art and all coin thresholds', () => {
  const calls = [];
  const { root } = fixture({
    view: {
      rows: [row('oats', { label: 'Oats', owned: 7, available: 5, price: 2, priceUnit: 'bundle', icon: 'item.oats' })],
      balance: { amount: 120, label: 'Household wallet' },
      detailAmount: { amount: 1 },
      dock: { amount: { amount: 0 } }
    },
    navigation: {
      hasParent: true, onBack() {}, onClose() {},
      renderArt(slot, key) { calls.push(key); slot.append(slot.doc.createElement('img')); }
    }
  });
  const control = byAction(root, 'choose', 'oats');
  assert.match(control.textContent, /7 owned · 5 available/);
  assert.match(control.textContent, /2 \/ bundle/);
  assert.match(control.getAttribute('aria-label'), /2 gold per bundle/);
  assert.deepEqual(calls, ['item.oats']);
  assert.equal(byAction(root, 'back').getAttribute('aria-label'), 'Back');
  assert.equal(byAction(root, 'close').getAttribute('aria-label'), 'Close');
  assert.equal(byAction(root, 'close').textContent, '');
  assert.deepEqual(walk(root).filter(node => 'menuCoin' in node.dataset)
    .map(node => [node.dataset.menuCoin, !!node.hidden]), [[5, false], [2, false], [1, false], [0, true]]);
  assert.deepEqual([0, 1, 2, 9, 10, 39, 40, 99, 100, 999999].map(MenuComponents.coinTier),
    [0, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
});

test('boosted rows reuse the existing sheen marker and clear it on retained controls', () => {
  const boosted = row('forge', { sqlBonus: 20, accessibleLabel: 'Forge · SQL boost +20% success chance' });
  const { root } = fixture({ view: { rows: [boosted, row('shelf')] } });
  const forge = byAction(root, 'choose', 'forge');
  const shelf = byAction(root, 'choose', 'shelf');
  assert.equal(forge.dataset.sqlBonus, '20');
  assert.match(forge.className, /\bsql-boost-ready\b/);
  assert.match(forge.getAttribute('aria-label'), /SQL boost \+20%/);
  assert.equal(shelf.dataset.sqlBonus, undefined);
  forge.focus();
  MenuComponents.update(root, { rows: [row('shelf', { sqlBonus: 12.5 }), row('forge')] });
  assert.equal(byAction(root, 'choose', 'forge'), forge);
  assert.equal(root.doc.activeElement, forge);
  assert.equal(forge.dataset.sqlBonus, undefined);
  assert.doesNotMatch(forge.className, /\bsql-boost-ready\b/);
  assert.doesNotMatch(forge.getAttribute('aria-label'), /SQL boost/);
  assert.equal(byAction(root, 'choose', 'shelf'), shelf);
  assert.equal(shelf.dataset.sqlBonus, '12.5');
  MenuComponents.update(root, { rows: [row('shelf', { sqlBonus: 12.5, enabled: false, reason: 'Tool required' })] });
  assert.equal(shelf.dataset.sqlBonus, undefined);
  assert.doesNotMatch(shelf.className, /\bsql-boost-ready\b/);
});

test('invalid updates leave the existing view intact and mutated data attributes cannot redirect actions', () => {
  const calls = [];
  const { root } = fixture({
    view: { title: 'Original', rows: [row('oats')] },
    navigation: { onAction: (...args) => calls.push(args) }
  });
  assert.throws(() => MenuComponents.update(root, { title: 'Invalid', rows: [row('peas', { price: -1 })] }),
    /Invalid gold amount/);
  assert.equal(root.getAttribute('aria-label'), 'Original');
  const oats = byAction(root, 'choose', 'oats');
  oats.dataset.menuTarget = 'peas';
  oats.dispatch('click');
  assert.deepEqual(calls, [['choose', 'oats']]);
  MenuComponents.update(root, { rows: [row('oats', { detailsActionId: null })] });
  assert.equal(byAction(root, 'details', 'oats'), undefined);
});

test('places portrait art beside the summary and keeps a compact unit price accessible', () => {
  const calls = [];
  const { root } = fixture({
    view:{ portrait:'speaker-1', summary:'Welcome.', rows:[row('oats',{ price:2,priceUnit:'each',count:7 })] },
    navigation:{ renderArt(slot,key) { calls.push(key); slot.append(slot.doc.createElement('img')); } }
  });
  const intro = walk(root).find(node => node.className === 'menu-ui-introduction');
  assert.equal(intro.firstElementChild.firstElementChild.tag, 'img');
  assert.ok(intro.textContent.includes('Welcome.'));
  const oats = byAction(root,'choose','oats');
  assert.match(oats.textContent,/2 each/);
  assert.match(oats.getAttribute('aria-label'),/7 owned.*2 gold each/);
  assert.deepEqual(calls,['speaker-1']);
});

test('stepper pairs keep a named value and focus in the scroll region', () => {
  const calls = [];
  const view = value => ({
    actionLayout: 'steppers',
    actions: [
      { id: 'choose', targetId: 'down', label: '−', accessibleLabel: 'Fewer units', enabled: value > 1,
        reason: 'Minimum one unit.', stepper: { id: 'units', label: 'Units', value: String(value), side: 'decrease' } },
      { id: 'choose', targetId: 'up', label: '+', accessibleLabel: 'More units',
        stepper: { id: 'units', label: 'Units', value: String(value), side: 'increase' } }
    ],
    dock: { actions: [{ id: 'confirm' }] }
  });
  const { root, doc } = fixture({ view: view(1), navigation: { onAction: (...args) => calls.push(args) } });
  const more = byAction(root, 'choose', 'up');
  const fewer = byAction(root, 'choose', 'down');
  const group = more.parentNode;
  assert.equal(group.getAttribute('role'), 'group');
  assert.equal(group.getAttribute('aria-label'), 'Units');
  assert.equal(group.parentNode.dataset.menuActionLayout, 'steppers');
  assert.equal(group.parentNode.parentNode.className, 'menu-ui-content');
  assert.equal(byAction(root, 'confirm').parentNode.parentNode.parentNode.className, 'menu-ui-dock');
  const value = walk(group).find(node => node.tag === 'output');
  assert.equal(value.getAttribute('aria-live'), 'polite');
  assert.equal(value.textContent, '1');
  assert.equal(more.getAttribute('aria-label'), 'More units');
  assert.equal(fewer.getAttribute('aria-disabled'), 'true');
  fewer.dispatch('click');
  assert.deepEqual(calls, []);
  more.focus();
  more.dispatch('click');
  assert.deepEqual(calls, [['choose','up']]);
  MenuComponents.update(root, view(2));
  assert.equal(byAction(root, 'choose', 'up'), more);
  assert.equal(doc.activeElement, more);
  assert.equal(value.textContent, '2');
  assert.equal(fewer.getAttribute('aria-disabled'), null);
  const invalid = view(2);
  invalid.actions.pop();
  assert.throws(() => MenuComponents.update(root, invalid), /require two actions/);
  assert.equal(value.textContent, '2');
});

test('long service groups stay in the scroll region while the dock remains outside it', () => {
  const actions = Array.from({length: 10}, (_, index) => ({
    id:'details', targetId:'service-' + index, label:'Available service ' + index
  }));
  const { root } = fixture({ view:{ actions, dock:{ actions:[{id:'confirm'}] } } });
  const service = byAction(root,'details','service-9');
  assert.equal(service.parent.parent.dataset.menuActionLayout,'list');
  assert.equal(service.parent.parent.parent.className,'menu-ui-content');
  const dock = byAction(root,'confirm').parent.parent.parent;
  assert.equal(dock.className,'menu-ui-dock');
  MenuComponents.update(root, { actions:actions.slice(0,2) });
  assert.equal(byAction(root,'details','service-1').parent.parent.parent,root);
});

test('mounts a workspace after the shell has attached the root', () => {
  const doc = document();
  const page = {
    id:'ledger.circle', title:'Circle', family:'report', sections:[], actions:[], slots:['workspace']
  };
  const workspace = {
    id:'query', mount:slot=>assert.ok(doc.body.contains(slot)), dispose() {}
  };
  MenuComponents.render(doc,page,{workspace},{attachRoot:root=>doc.body.append(root)});
});

test('the champion portrait resolves only the registered artwork key', () => {
  const delegated = [];
  const { root } = fixture({
    view: { portrait: 'session-champion' },
    navigation: { renderArt(_slot, key) { delegated.push(key); } }
  });
  const portrait = walk(root).find(node => node.className === 'menu-ui-portrait');
  const image = portrait.firstElementChild;
  assert.equal(image.tag, 'img');
  assert.equal(image.src, 'art/t/J03.jpg');
  assert.equal(image.alt, '');
  assert.deepEqual(delegated, []);

  MenuComponents.update(root, { portrait: 'session-champion-other' });
  assert.equal(portrait.children.length, 0);
  assert.deepEqual(delegated, ['session-champion-other']);
});

test('shared rows and detail art use the trusted inventory painter', () => {
  const cover = 'art/profession-books/fishing-waters.png';
  const fallbacks = [];
  const { root } = fixture({
    view: { rows: [row('Fishing Waters', { detailsActionId: undefined, icon: cover })], detailIcon: cover },
    navigation: {
      inventory: {
        paintKitArt(slot, key) {
          if (key !== cover) return false;
          const image = slot.doc.createElement('img');
          image.src = key;
          slot.append(image);
          return true;
        }
      },
      renderArt(_slot, key) { fallbacks.push(key); }
    }
  });
  assert.equal(walk(root).filter(node => node.tag === 'img' && node.src === cover).length, 2);
  assert.equal(byAction(root, 'choose', 'Fishing Waters').getAttribute('aria-label'), 'Fishing Waters');
  assert.deepEqual(fallbacks, []);
  MenuComponents.update(root, { detailIcon: 'ordinary-icon' });
  assert.deepEqual(fallbacks, ['ordinary-icon']);
});

test('a kit reference follows the final Catches group and restores its ordinary placement when covered', () => {
  const catches = { id: 'catch', rowIds: [] };
  const view = {
    inventory: { layout: 'kit', groups: [catches] },
    rows: [row('Fishing Waters', { group: 'Guide', detailsActionId: undefined })]
  };
  const { root, doc } = fixture({
    view,
    navigation: {
      inventory: {
        mount(host) {
          const group = host.doc.createElement('section');
          group.dataset.inventoryGroup = 'catch';
          host.append(group);
          return { update() {}, dispose() { group.remove(); } };
        }
      }
    }
  });
  const main = byAction(root, 'choose', 'Fishing Waters');
  const rows = walk(root).find(node => node.className === 'menu-ui-rows');
  assert.equal(rows.parentNode.dataset.inventoryGroup, 'catch');

  main.focus();
  MenuComponents.update(root, { ...view, inventory: {
    layout: 'kit', groups: [catches, { id: 'pages', rowIds: [] }]
  } });
  assert.equal(rows.parentNode.className, 'menu-ui-content');
  assert.equal(byAction(root, 'choose', 'Fishing Waters'), main);
  assert.equal(doc.activeElement, main);
});

test('layout and thumbnails use shared variants independent of page identity', () => {
  const { root } = fixture({
    view:{ layout:'map-preview', rows:[row('blueprint',{ icon:'thumb', thumbnail:true })] },
    navigation:{ renderArt(slot){slot.append(slot.doc.createElement('canvas'));} }
  });
  assert.match(root.className,/menu-ui-layout-map-preview/);
  const thumbnail = walk(root).find(node=>node.className?.includes('menu-ui-thumbnail'));
  assert.equal(thumbnail.firstElementChild.tag,'canvas');
  MenuComponents.update(root,{layout:'side-sheet'});
  assert.match(root.className,/menu-ui-layout-side-sheet/);
  assert.doesNotMatch(root.className,/menu-ui-layout-map-preview/);
  assert.throws(()=>MenuComponents.update(root,{layout:'estate'}),/Unknown menu layout/);
});

test('trade records keep compact columns, accessible art inspection and signed settlement', () => {
  const calls = [];
  const { root } = fixture({
    view: {
      listKind: 'trade', countLabel: 'In bag', balance: { amount: 29160, label: 'Purse' },
      rows: [row('gauntlets', {
        label: 'Iron Plated Gauntlets', count: 1, quantity: 2, selected: true,
        icon: 'gauntlets', price: 24, priceUnit: 'each'
      })],
      dock: { summary: '2 selected', amount: { amount: 48, sign: '+' },
        actions: [{ id: 'choose', label: 'Sell', primary: true }] }
    },
    navigation: {
      onAction: (...args) => calls.push(args),
      renderArt(slot) { slot.append(slot.doc.createElement('img')); }
    }
  });
  const main = byAction(root, 'choose', 'gauntlets');
  const inspect = byAction(root, 'details', 'gauntlets');
  assert.equal(main.parent.parent.dataset.menuListKind, 'trade');
  assert.equal(main.parent.dataset.menuRowSelected, 'true');
  assert.equal(inspect.textContent, '');
  assert.equal(inspect.firstElementChild.firstElementChild.tag, 'img');
  assert.match(main.getAttribute('aria-label'), /24 gold each/);
  assert.equal(walk(root).find(node => node.className === 'menu-ui-count').textContent, '1');
  assert.ok(root.children[0].contains(walk(root).find(node => node.className === 'menu-ui-balance')));
  assert.match(root.textContent, /\+48/);
  assert.match(byAction(root, 'choose').className, /menu-ui-leather/);
  inspect.firstElementChild.firstElementChild.dispatch('click');
  main.dispatch('click');
  assert.deepEqual(calls, [['details', 'gauntlets'], ['choose', 'gauntlets']]);
});

test('dialogue choices stay outside the content scroller while grouped rows keep stable targets', () => {
  const { root, doc } = fixture({ view: {
    listKind: 'catalogue', actionLayout: 'choices', subtitle: 'Architect',
    rows: [row('cottage', { group: 'Blueprints', note: 'One floor' }), row('manor', { group: 'Blueprints' })],
    actions: [{ id: 'choose', targetId: 'question', icon: 'scroll' }]
  }, navigation: { renderArt(slot) { slot.append(slot.doc.createElement('img')); } } });
  const action = byAction(root, 'choose', 'question');
  assert.equal(action.firstElementChild.firstElementChild.tag, 'img');
  assert.equal(action.parent.parent.dataset.menuActionLayout, 'choices');
  assert.equal(action.parent.parent.parent, root);
  assert.equal(walk(root).filter(node => node.tag === 'h3').length, 1);
  action.focus();
  MenuComponents.update(root, { actionLayout: 'list', actions: [{ id: 'choose', targetId: 'question' }],
    rows: [row('cottage', { group: 'Blueprints' }), row('manor', { group: 'Blueprints' })] });
  assert.equal(action.parent.parent.parent.className, 'menu-ui-content');
  assert.equal(doc.activeElement, action);
  byAction(root, 'details', 'cottage').focus();
  MenuComponents.update(root, { rows: [row('manor', { group: 'Blueprints' })] });
  assert.equal(doc.activeElement, byAction(root, 'choose', 'manor'));
});


test('a named workspace starts collapsed and stays open across a refresh of the same activity', () => {
  const workspace = {
    id: 'calculations', mount() {}, dispose() {}
  };
  const view = { workspace, workspaceLabel: 'Mastery calculations' };
  const { root } = fixture({ slots: ['workspace'], view });
  const disclosure = walk(root).find(node => node.className === 'menu-ui-workspace-disclosure');
  assert.equal(disclosure.getAttribute('open'), null);
  disclosure.setAttribute('open', '');
  MenuComponents.update(root, { ...view, workspace: { ...workspace } });
  assert.equal(disclosure.getAttribute('open'), '');
  MenuComponents.update(root, { ...view, workspace: { ...workspace, id: 'next-calculations' } });
  assert.equal(disclosure.getAttribute('open'), null);
});


test('an unset Ask shows the provider marker and refreshes to a numeric price in place', () => {
  const crop = row('crop:carrot', { label: 'Hill carrot', count: 0, pricePlaceholder: '\u2014' });
  const view = { listKind: 'trade', priceLabel: 'Ask', rows: [crop] };
  const { root } = fixture({ view });
  const carrot = byAction(root, 'choose', crop.id);
  const price = walk(carrot).find(node => node.className === 'menu-ui-price');
  assert.equal(price.textContent, '\u2014');
  assert.match(carrot.getAttribute('aria-label'), /No price set/);
  MenuComponents.update(root, { ...view, rows: [{ ...crop, count: 3, price: 12, pricePlaceholder: undefined }] });
  assert.equal(walk(carrot).find(node => node.className === 'menu-ui-price'), price);
  assert.equal(price.textContent, '12');
  assert.match(carrot.getAttribute('aria-label'), /12 gold/);
  MenuComponents.update(root, view);
  assert.equal(price.textContent, '\u2014');
  assert.equal(walk(price).find(node => node.className === 'menu-ui-coin').hidden, true);
});


test('tabbed merchant sheets use the same panel with one row, many rows or services', () => {
  const { root } = fixture({ count: 3, view: { rows: [row('oats')] } });
  assert.match(root.className, /menu-ui-fixed-panel/);
  MenuComponents.update(root, { rows: [row('oats'), row('peas')] });
  assert.match(root.className, /menu-ui-fixed-panel/);
  MenuComponents.update(root, { section: 'goods2', actionLayout: 'list', actions: [{ id: 'choose' }] });
  assert.match(root.className, /menu-ui-fixed-panel/);
});


test('inventory consumes assigned records once and delegates a real inventory control', () => {
  const calls = [];
  let mounts = 0;
  let slot;
  const inventory = {
    mount(root, { bindSlot }) {
      mounts++;
      slot = root.doc.createElement('button');
      root.append(slot);
      return {
        update(model, rows) {
          const item = rows.find(row => row.id === model.groups[0].rowIds[0]);
          // The module cannot turn a disabled record into an enabled command.
          bindSlot(slot, item.detailsActionId, item.id, true);
        },
        dispose() { slot.remove(); }
      };
    }
  };
  const view = {
    rows: [row('oats'), row('book')],
    actions: [{ id: 'details', label: 'Gear capacity' }],
    inventory: { layout: 'bag', capacity: { used: 8, max: 60 }, capacityActionId: 'details',
      groups: [{ id: 'gear', rowIds: ['oats'] }] }
  };
  const { root } = fixture({ count: 3, view, navigation: { inventory, onAction: (...args) => calls.push(args) } });
  assert.equal(byAction(root, 'choose', 'oats'), undefined);
  assert.equal(byAction(root, 'details', 'oats'), slot);
  assert.ok(byAction(root, 'choose', 'book'));
  assert.equal(root.children[1].hidden, true);
  assert.match(root.children[0].textContent, /8\/60/);
  const capacity = walk(root).find(node => node.className === 'menu-ui-capacity');
  assert.match(capacity.getAttribute('aria-label'), /8 of 60 inventory slots used/);
  assert.equal(walk(root).filter(node => node.dataset.menuAction === 'details' &&
    node.dataset.menuTarget === '').length, 1);
  capacity.dispatch('click');
  slot.dispatch('click');
  MenuComponents.update(root, { ...view, rows: [row('oats', { enabled: false, reason: 'Reserved' }), row('book')] });
  slot.dispatch('click');
  assert.deepEqual(calls, [['details', null], ['details', 'oats']]);
  assert.equal(mounts, 1);
  assert.throws(() => MenuComponents.update(root, { ...view, rows: [row('book')] }), /Unknown inventory row/);
  assert.throws(() => MenuComponents.update(root, {
    ...view, inventory: { ...view.inventory, capacity: { used: 8, max: -1 } }
  }), /Invalid inventory capacity/);
});


test('inventory grid keeps tabs, quantity controls and a single contextual command', () => {
  const calls = [];
  let mounts = 0;
  let current;
  let slot;
  let art;
  const inventory = {
    mount(root, { paintArt, bindSlot, doll }) {
      assert.equal(doll, undefined);
      mounts++;
      slot = root.doc.createElement('button');
      art = root.doc.createElement('span');
      slot.append(art);
      root.append(slot);
      return {
        update(model, rows) {
          current = rows.find(item => item.id === model.groups[0].rowIds[0]);
          paintArt(art, current.icon, current.count);
          bindSlot(slot, current.actionId, current.id);
        },
        dispose() { slot.remove(); }
      };
    }
  };
  const view = {
    section: 'goods0',
    rows: [{ id: 'purse-gold', label: 'Gold', icon: 'gold', count: 124, actionId: 'choose',
      selected: true, selectedQuantity: 15, accessibleLabel: 'Gold, 124 available, 15 selected' }],
    inventory: { layout: 'grid', groups: [{ id: 'purse', label: 'Bag', rowIds: ['purse-gold'], fillVisible: true }] },
    actionLayout: 'steppers',
    actions: [
      { id: 'choose', targetId: 'purse-gold', label: '−',
        stepper: { id: 'purse-gold', label: 'Gold', value: '15', side: 'decrease' } },
      { id: 'choose', targetId: 'all', label: 'All' },
      { id: 'details', targetId: 'purse-gold', label: '+',
        stepper: { id: 'purse-gold', label: 'Gold', value: '15', side: 'increase' } },
      { id: 'details', targetId: 'amount', label: 'Enter amount', enabled: false, reason: 'Select gold first' }
    ],
    dock: { actions: [{ id: 'confirm', label: 'Deposit' }] }
  };
  const { root, doc } = fixture({ count: 2, view,
    navigation: { inventory, onAction: (...args) => calls.push(args) } });
  const content = walk(root).find(node => node.className === 'menu-ui-content');
  assert.equal(root.children[1].hidden, false);
  assert.equal(byAction(root, 'section', 'goods0').getAttribute('aria-current'), 'true');
  assert.equal(art.firstElementChild.dataset.menuCoin, 5);
  assert.equal(art.firstElementChild.getAttribute('aria-hidden'), 'true');
  assert.equal(current.selectedQuantity, 15);
  assert.equal(current.accessibleLabel, 'Gold, 124 available, 15 selected');
  assert.ok(content.contains(byAction(root, 'details', 'purse-gold')));
  assert.equal(byAction(root, 'confirm').parent.parent.dataset.menuGroup, 'dock');
  const all = byAction(root, 'choose', 'all');
  const amount = byAction(root, 'details', 'amount');
  assert.ok(content.contains(all) && content.contains(amount));
  assert.equal(amount.getAttribute('aria-disabled'), 'true');
  assert.match(amount.parentNode.textContent, /Select gold first/);
  all.focus();
  MenuComponents.update(root, { ...view, actions: view.actions.slice().reverse() });
  assert.equal(byAction(root, 'choose', 'all'), all);
  assert.equal(doc.activeElement, all);
  slot.dispatch('click');
  byAction(root, 'details', 'purse-gold').dispatch('click');
  all.dispatch('click');
  amount.dispatch('click');
  byAction(root, 'confirm').dispatch('click');
  slot.focus();
  content.scrollTop = 111;
  MenuComponents.update(root, {
    ...view, section: 'goods1', actions: [], rows: [{ ...view.rows[0], count: 0, selected: false,
      selectedQuantity: 0, enabled: false, reason: 'No gold to withdraw' }],
    dock: { actions: [{ id: 'confirm', label: 'Withdraw', enabled: false, reason: 'Select a stack' }] }
  });
  assert.equal(mounts, 1);
  assert.equal(byAction(root, 'section', 'goods1').getAttribute('aria-current'), 'true');
  assert.equal(art.firstElementChild.dataset.menuCoin, 1);
  assert.equal(slot.getAttribute('aria-disabled'), 'true');
  assert.equal(slot.getAttribute('title'), 'No gold to withdraw');
  assert.equal(doc.activeElement, slot);
  assert.equal(content.scrollTop, 111);
  slot.dispatch('click');
  byAction(root, 'confirm').dispatch('click');
  assert.deepEqual(calls, [
    ['choose', 'purse-gold'], ['details', 'purse-gold'], ['choose', 'all'], ['confirm', null]
  ]);
  for (const [rowChanges, expected] of [
    [{ count: '124' }, /Invalid inventory count/],
    [{ selected: 'true' }, /Invalid inventory selection/],
    [{ selectedQuantity: 125 }, /Invalid selected quantity/]
  ]) {
    assert.throws(() => MenuComponents.update(root, { ...view, rows: [{ ...view.rows[0], ...rowChanges }] }), expected);
  }
  assert.throws(() => MenuComponents.update(root, { ...view, dock: {
    actions: [view.dock.actions[0], { id: 'details', label: 'Withdraw' }]
  } }), /single dock action/);
  assert.throws(() => MenuComponents.update(root, { ...view, actions: view.actions.slice(0, 1) }),
    /steppers require two actions/);
});


test('activity report records stay readable without adding fake controls', () => {
  const { root } = fixture({ view: { listKind: 'progress', rows: [
    { id: 'round-0', label: 'Round of sixteen', note: 'Your next bout' }
  ] } });
  const record = walk(root).find(node => node.dataset.menuRow === 'round-0');
  assert.equal(record.firstElementChild.tag, 'div');
  assert.match(record.textContent, /Round of sixteen.*Your next bout/);
  assert.equal(walk(record).some(node => node.dataset.menuAction), false);
  MenuComponents.update(root, { rows: [row('round-0')] });
  assert.equal(byAction(root, 'choose', 'round-0').tag, 'button');
});


test('kit tier is in the shared header beside the seal', () => {
  const inventory = { mount: () => ({ update() {}, dispose() {} }) };
  const view = { subtitle: 'Tier II', inventory: { layout: 'kit', groups: [] } };
  const { root } = fixture({ view, navigation: { inventory } });
  assert.match(root.children[0].textContent, /Tier II/);
  assert.doesNotMatch(root.children[2].textContent, /Tier II/);
  MenuComponents.update(root, { subtitle: 'Context' });
  assert.doesNotMatch(root.children[0].textContent, /Context/);
  assert.match(root.children[2].textContent, /Context/);
});


test('shared activation sends the pressed control even when it never received focus', () => {
  const events = [];
  const { root, doc } = fixture({
    view: { rows: [row('pole')] },
    navigation: { onActivate: (...args) => events.push(args) }
  });
  const inspect = byAction(root, 'details', 'pole');
  assert.equal(doc.activeElement, null);
  inspect.dispatch('click');
  assert.deepEqual(events, [['details', 'pole', inspect]]);
});


test('Settings fields precede catalogue records in native focus order', () => {
  let field;
  const workspace = {
    id: 'settings-fields',
    mount(slot) {
      const form = slot.doc.createElement('div');
      form.className = 'menu-session-form';
      form.dataset.sessionLayout = 'settings';
      field = slot.doc.createElement('input');
      form.append(field);
      slot.append(form);
    },
    dispose() {}
  };
  const view = { workspace, rows: [row('session')] };
  const { root, doc } = fixture({ slots: ['workspace'], view });
  assert.ok(walk(root).indexOf(field) < walk(root).indexOf(byAction(root, 'choose', 'session')));
  field.focus();
  MenuComponents.update(root, view);
  assert.equal(doc.activeElement, field);
});

test('registered SQL submit stays at the end of the dock without changing the focused binding', () => {
  const calls = [];
  const { root, doc } = fixture({
    slots: ['details', 'dock', 'workspace'],
    navigation: { onAction: (id, target) => calls.push([id, target]) }
  });
  const workspace = {
    id: 'active-query',
    mount(slot) {
      const wrapper = doc.createElement('section');
      const editor = doc.createElement('section');
      editor.className = 'sql-workbench';
      editor.dataset.sqlSubmit = 'confirm';
      wrapper.append(editor);
      slot.append(wrapper);
    },
    dispose() {}
  };
  const actions = [
    { id: 'confirm', label: 'Complete', targetId: 'current-query' },
    { id: 'details', label: 'Details' },
    { id: 'choose', label: 'Release' }
  ];
  const order = () => walk(root).filter(node => node.tag === 'button' &&
    ['confirm', 'details', 'choose'].includes(node.dataset.menuAction)).map(node => node.dataset.menuAction);
  const view = { surface: 'workbench', dock: { actions } };
  MenuComponents.update(root, view);
  assert.deepEqual(order(), ['confirm', 'details', 'choose']);
  MenuComponents.update(root, { ...view, workspace });
  assert.deepEqual(order(), ['details', 'choose', 'confirm']);
  const run = byAction(root, 'confirm', 'current-query');
  run.focus();
  MenuComponents.update(root, { ...view, workspace });
  assert.equal(doc.activeElement, run);
  assert.deepEqual(order(), ['details', 'choose', 'confirm']);
  run.dispatch('click');
  assert.deepEqual(calls, [['confirm', 'current-query']]);
  const blocked = [{ ...actions[0], enabled: false, reason: 'Query in progress.' }, ...actions.slice(1)];
  MenuComponents.update(root, { ...view, workspace, dock: { actions: blocked } });
  assert.deepEqual(order(), ['details', 'choose', 'confirm']);
  run.dispatch('click');
  assert.deepEqual(calls, [['confirm', 'current-query']]);
  MenuComponents.update(root, view);
  assert.deepEqual(order(), ['confirm', 'details', 'choose']);
});

test('battle and practice use the same SQL workbench and retain activity-owned feedback', () => {
  const combat = require('../src/menu_activity_combat');
  const games = require('../src/menu_activity_games');
  const doc = document();
  class SqlNode extends Node {
    get ownerDocument() { return this.doc; }
    get childElementCount() { return this.children.length; }
    closest(selector) {
      if (selector === '.menu-ui-surface-workbench') {
        return this.className?.split(' ').includes('menu-ui-surface-workbench') ? this : this.parent?.closest(selector);
      }
      return super.closest(selector);
    }
    set innerHTML(value) { assert.equal(this.className, 'combat-query-highlight'); this.copy = value; }
    replaceChildren(...children) { super.replaceChildren(); this.append(...children); }
    setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
    setRangeText(value, start, end) {
      this.value = this.value.slice(0, start) + value + this.value.slice(end);
      this.setSelectionRange(start + value.length, start + value.length);
    }
    createTHead() { const head = doc.createElement('thead'); this.append(head); return head; }
    createTBody() { const body = doc.createElement('tbody'); this.append(body); return body; }
    insertRow() { const row = doc.createElement('tr'); this.append(row); return row; }
    insertCell() { const cell = doc.createElement('td'); this.append(cell); return cell; }
  }
  doc.createElement = tag => new SqlNode(doc, tag);
  doc.createElementNS = (namespaceURI, tag) => Object.assign(doc.createElement(tag), { namespaceURI });
  let draft = 'FROM tides', selection = { start: 0, end: 0 }, error = 'One repair.', result = null;
  const practiceSession = {
    columns: {tides: ['height']}, commands: ['SELECT'], draft: () => draft, edit: value => { draft = value; },
    selection: () => selection, remember: value => { selection = value; },
    preview: () => ({cols: ['height'], rows: [[1]]}), error: () => error, result: () => result,
    example: {sql: 'SELECT height FROM tides', read: () => null}, resultLabel: 'Query results', submitAction: 'fishing.land',
    ability: () => 'Fishing · 1 Circle SQL · Required'
  };
  const practice = games.sqlPracticeWorkspace('landing', practiceSession);
  const battle = combat.queryWorkspace('round', {
    columns: {}, commands: [['Read', ['SELECT']]], draft: () => '', edit() {}, instructions: () => 'Read the foe.'
  });
  const surface = doc.createElement('section');
  surface.className = 'menu-ui-surface-workbench';
  const slots = [doc.createElement('main'), doc.createElement('main')];
  surface.append(...slots);
  assert.equal(practice.id, 'game-sql-practice:landing');
  assert.equal(battle.id, 'combat-query:round');
  practice.mount(slots[0]);
  battle.mount(slots[1]);
  const nodes = index => walk(slots[index]);
  assert.ok(nodes(0).some(node => node.getAttribute('aria-label') === 'SQL workbench' && node.dataset.sqlSubmit === 'fishing.land'));
  assert.ok(nodes(1).some(node => node.getAttribute('aria-label') === 'Combat SQL workbench'));
  assert.ok(nodes(1).some(node => node.textContent === 'Read the foe.'));
  const instructions = nodes(0).find(node => node.className === 'combat-query-instructions');
  assert.equal(instructions.hidden, false);
  assert.equal(instructions.children[1].hidden, true);
  assert.ok(walk(instructions.children[0]).some(node => node.textContent === 'Fishing · 1 Circle SQL · Required'));
  assert.ok(nodes(0).some(node => node.getAttribute('role') === 'alert' && node.textContent === 'One repair.'));
  const button = (name, index = 0) => nodes(index).find(node => node.tag === 'button' &&
    (node.getAttribute('aria-label') ?? node.textContent) === name);
  const pane = (name, index = 0) => nodes(index).find(node => node.getAttribute('aria-label') === name);
  for (const index of [0, 1]) {
    assert.equal(pane('SQL commands', index).hidden, false);
    assert.equal(pane('Tables and columns', index).hidden, true);
  }
  button('Tables').dispatch('click');
  assert.equal(pane('Tables and columns').hidden, false);
  assert.equal(pane('SQL commands').hidden, true);
  assert.ok(walk(pane('Tables and columns')).some(node => node.tag === 'td' && node.textContent === '1'));
  button('Commands').dispatch('click');
  const select = button('SELECT');
  select.dispatch('click');
  assert.equal(draft, 'SELECT FROM tides');
  assert.equal(selection.start, 7);
  const input = nodes(0).find(node => node.tag === 'textarea');
  input.focus();
  input.setSelectionRange(4, 4);
  input.dispatch('keyup');
  const highlight = nodes(0).find(node => node.className === 'combat-query-highlight');
  assert.match(highlight.textContent, /SELE<\/span><span class="caret"><\/span><span class="s-kw">CT/);
  assert.equal(selection.start, 4);
  assert.ok(nodes(0).some(node => node.getAttribute('role') === 'alert' && node.textContent === 'One repair.'));
  button('Use example query').dispatch('click');
  assert.equal(draft, 'SELECT height FROM tides');
  error = '';
  result = {cols: ['height'], rows: [[3]]};
  practice.update();
  assert.ok(nodes(0).some(node => node.getAttribute('aria-label') === 'Query results'));
  assert.ok(nodes(0).some(node => node.tag === 'td' && node.textContent === '3'));
  button('Tables').dispatch('click');
  assert.equal(selection.reference, 'tables');
  practice.suspend();
  select.dispatch('click');
  assert.equal(draft, 'SELECT height FROM tides');
  practice.dispose();
  select.dispatch('click');
  assert.equal(draft, 'SELECT height FROM tides');
  assert.deepEqual(slots[0].children, []);
  const restored = games.sqlPracticeWorkspace('landing', practiceSession);
  restored.mount(slots[0]);
  assert.equal(pane('Tables and columns').hidden, false);
  assert.equal(pane('SQL commands').hidden, true);
  restored.dispose();
  battle.dispose();
});

test('single select uses persistent native radios and guards disabled and detached options', () => {
  const calls = [];
  const group = { key: 'round-one', label: 'Choose one answer', actionId: 'choose',
    options: [{ id: 'a', label: 'A. First' }, { id: 'b', label: 'B. Second', disabled: true }] };
  const { root } = fixture({ view: { singleSelect: group },
    navigation: { onActivate: (id, target) => { calls.push([id, target]); return { status: 'ok' }; } } });
  const fieldset = walk(root).find(node => node.tag === 'fieldset');
  const [first, second] = walk(fieldset).filter(node => node.type === 'radio');
  assert.equal(fieldset.firstElementChild.textContent, 'Choose one answer');
  assert.equal(first.parent.tag, 'label');
  assert.equal(first.name, second.name);
  assert.equal(first.checked, false);
  second.checked = true;
  second.dispatch('change');
  first.checked = true;
  first.dispatch('change');
  assert.deepEqual(calls, [['choose', 'a']]);
  first.focus();
  MenuComponents.update(root, { singleSelect: { ...group, selected: 'a' } });
  assert.equal(walk(root).find(node => node.type === 'radio'), first);
  assert.equal(first.doc.activeElement, first);
  assert.equal(first.checked, true);
  MenuComponents.update(root, {});
  first.dispatch('change');
  assert.deepEqual(calls, [['choose', 'a']]);
});
