const assert = require('node:assert/strict');
const test = require('node:test');
const MenuRegistry = require('../src/menu_registry');
const MenuShell = require('../src/menu_shell');

const navigation = require('../src/menu_navigation');

function fixture({ guarded = false, workspace = false, input, command, inline = false, defaultSection, dock = false, duplicateReason = false, hideReason = false, roster = false, overflowPicker = false, dispatchSection, playActivation, nativeCallerSuspended, available = () => true } = {}) {
  const calls = [];
  const doc = { activeElement: null,
    defaultView: { getComputedStyle: node => ({ visibility: node.cssHidden ? 'hidden' : 'visible' }) } };
  const selectors = {
    'button[data-menu-action], select.menu-ui-picker': node => node.dataset.menuAction || node.className === 'menu-ui-picker',
    '[data-menu-row]': node => node.dataset.menuRow,
    '[data-menu-scroll-region]': node => node.dataset.menuScrollRegion,
    '[hidden], [inert]': node => node.hidden || node.inert,
    'button[aria-disabled="true"]': node => node.tag === 'button' && node.getAttribute('aria-disabled') === 'true',
    'button[aria-description]:not([aria-disabled="true"])': node => node.getAttribute('aria-description') && node.getAttribute('aria-disabled') !== 'true'
  };
  class Element {
    constructor(tag) {
      Object.assign(this, { tag, children: [], dataset: {}, listeners: {}, scrollTop: 0 });
    }
    append(node) { this.children.push(node); node.parent = this; }
    remove() {
      if (!this.parent) return;
      if (this.contains(doc.activeElement)) doc.activeElement = doc.body ?? null;
      this.parent.children = this.parent.children.filter(node => node !== this);
      this.parent = null;
    }
    setAttribute(key, value) { (this.attrs ||= {})[key] = value; }
    getAttribute(key) { return this.attrs?.[key] ?? null; }
    removeAttribute(key) { delete this.attrs?.[key]; }
    addEventListener(type, fn) { this.listeners[type] = fn; }
    contains(node) { return this === node || this.children.some(child => child.contains(node)); }
    matches(selector) { return selectors[selector]?.(this) || this.tag === selector || this.className === selector.slice(1); }
    closest(selector) { return this.matches(selector) ? this : this.parent?.closest(selector); }
    querySelectorAll(selector) {
      return this.children.flatMap(node => [...(node.matches(selector) ? [node] : []), ...node.querySelectorAll(selector)]);
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0]; }
    focus() { doc.activeElement = this; }
  }
  doc.createElement = tag => new Element(tag);
  const host = doc.createElement('div');
  let visible = true, enabled = true, actorId = roster ? undefined : 'actor', sceneLauncher;
  let inlineTarget = 'oats';
  let worldId = roster ? 'world-1' : 'town';
  let guard = { status: 'confirm', reason: '<Leave draft?>', key: 'draft:1' };
  const workspaceView = {
    id: 'editor',
    suspend: () => calls.push('workspace suspend'),
    resume: () => calls.push('workspace resume'),
    requestExit: () => ({ status: 'allow' })
  };
  const pages = [{
    id: roster ? 'start.world' : 'market', owner: 'D', family: 'merchant', title: 'Market',
    entryPoints: ['hud'], states: ['open'], fixtures: ['market'], defaultSection,
    sections: (roster ? ['world-1', 'world-2'] : ['sell', 'buy']).map(id =>
      ({ id, label: id, actionId: roster ? 'session.world' : 'section' })),
    availability: available, provider: () => { throw new Error('Use the provider binding'); },
    actions: [{ id: roster ? 'session.world' : 'section', label: 'Section', role: 'section', command: 'section' },
      { id: 'trade', label: 'Trade', role: 'primary', command: 'trade' }],
    inputMode: workspace ? 'workspace' : 'menu', slots: workspace ? ['workspace'] : [],
    exitPolicy: guarded ? { close: 'guarded', guard: () => guard } : { close: 'scene' }
  }];
  const registry = MenuRegistry.create();
  const components = {
    render(document, page, view, controls) {
      const root = document.createElement('section');
      const scroll = document.createElement('div');
      scroll.className = 'menu-ui-content';
      scroll.append(document.createElement('h2'));
      const button = document.createElement('button');
      Object.assign(button.dataset, { menuAction: 'trade', menuTarget: 'oats' });
      scroll.append(button);
      for (const key of ['gear', 'items']) {
        const region = document.createElement('div');
        region.dataset.menuScrollRegion = key;
        scroll.append(region);
      }
      root.append(scroll);
      if (roster) {
        for (const section of page.sections) {
          const tab = document.createElement('button');
          tab.cssHidden = overflowPicker;
          Object.assign(tab.dataset, { menuAction:section.actionId, menuTarget:section.id, menuSection:section.id });
          root.append(tab);
        }
        const picker = document.createElement('select');
        picker.className = 'menu-ui-picker';
        picker.value = view.section;
        picker.cssHidden = !overflowPicker;
        root.append(picker);
      }
      if (dock) {
        const footer = document.createElement('footer');
        footer.className = 'menu-ui-dock';
        const disabled = document.createElement('button');
        disabled.setAttribute('aria-disabled','true');
        disabled.setAttribute('title','Current limit reached.');
        footer.append(disabled);
        root.append(footer);
      }
      root.controls = controls;
      root.view = view;
      calls.push('render');
      return root;
    },
    update(root, view) {
      root.view = view;
      for (const region of root.querySelectorAll('[data-menu-scroll-region]')) region.scrollTop = 0;
      calls.push('update');
    },
    dispose(root) { root.remove(); calls.push('dispose'); }
  };
  const shell = MenuShell.create({
    document: doc, host, registry, components, navigation, input, playActivation, nativeCallerSuspended,
    providers: [{ create(providerHost) {
      assert.equal(providerHost, host);
      return {
        pages,
        dispatchSection,
        view: entry => ({
          returnOnClose: entry.params?.returnOnClose === true,
          actions: visible && !inline ? [{ id: 'trade', targetId: 'oats', enabled, reason: 'Sold out' }] : [],
          rows: inline ? [{ id: 'skill-row', inlineActions: visible
            ? [{ id: 'trade', targetId: inlineTarget, enabled, reason: 'Sold out' }] : [] }] : undefined,
          draftKey: entry.draftKey ?? 'draft-' + entry.section,
          workspace: workspace ? workspaceView : undefined,
          message: duplicateReason ? 'Current limit reached.' : undefined,
          dock: dock ? {
            summary: duplicateReason ? 'Current limit reached. · Tap the map to move the preview.' : undefined,
            actions: [{ id: 'trade', enabled, reason: 'Current limit reached.', showReason: !hideReason }]
          } : undefined
        }),
        dispatch: (id, target, entry) => {
          calls.push(['execute', id, target, entry.section]);
          return command ? command(entry) : { status: 'ok' };
        },
        discard: (entry, details) => calls.push(['discard', entry.instanceId, details])
      };
    } }],
    scope: () => ({ actorId, worldId, sessionId: 'save' }),
    captureScene: source => { sceneLauncher = source; return { sceneId: 'market-npc' }; },
    suspendLegacy: scene => calls.push(['suspend legacy', scene]),
    restoreScene: (scene, options) => calls.push(['restore scene', scene, options]),
    feedback: reason => calls.push(['feedback', reason])
  });
  return {
    shell, host, doc, calls, sceneLauncher: () => sceneLauncher,
    setVisible: value => { visible = value; },
    setEnabled: value => { enabled = value; },
    setInlineTarget: value => { inlineTarget = value; },
    setActor: value => { actorId = value; },
    setWorld: value => { worldId = value; }
  };
}

test('dispatch authorizes only the live inline action and its exact target', () => {
  const { shell, host, calls, setEnabled, setVisible, setInlineTarget } = fixture({ inline: true });
  assert.equal(shell.open({ pageId: 'market' }).status, 'ok');
  const { onAction } = host.children[0].controls;
  assert.equal(onAction('trade', 'oats').status, 'ok');
  assert.equal(onAction('trade', 'skill-row').status, 'stale');
  assert.equal(onAction('trade', null).status, 'stale');
  assert.equal(onAction('missing', 'oats').status, 'unavailable');

  setEnabled(false);
  assert.deepEqual(onAction('trade', 'oats'), { status: 'blocked', reason: 'Sold out' });
  assert.ok(calls.some(call => Array.isArray(call) && call[0] === 'feedback' && call[1] === 'Sold out'));
  setEnabled(true);
  setInlineTarget('wheat');
  assert.equal(onAction('trade', 'oats').status, 'stale');

  setVisible(false);
  assert.equal(onAction('trade', 'wheat').status, 'stale');
  assert.deepEqual(calls.filter(call => Array.isArray(call) && call[0] === 'execute'),
    [['execute', 'trade', 'oats', 'sell']]);
});

test('a temporary review returns to its calling sheet while normal Close still exits the stack', () => {
  const {shell,host,calls}=fixture();
  shell.open({pageId:'market'});
  const caller=shell.current().instanceId;
  shell.push({pageId:'market',params:{returnOnClose:true}});
  const review=host.children[1];
  review.controls.onClose(review.querySelector('button'));
  assert.equal(shell.current().instanceId,caller);
  assert.equal(calls.some(row=>row[0]==='restore scene'),false);
  shell.push({pageId:'market'});
  const ordinary=host.children[1];
  ordinary.controls.onClose(ordinary.querySelector('button'));
  assert.ok(!shell.current());
  assert.equal(calls.filter(row=>row[0]==='restore scene').length,1);
});

test('only accepted activations from available menu controls request a click', async () => {
  const played = [];
  let reply = { status: 'ok' };
  const { shell, host, setEnabled, setVisible, setActor } = fixture({
    playActivation: control => played.push(control),
    command: () => Promise.resolve(reply)
  });
  shell.open({ pageId: 'market' });
  const first = host.children[0];
  const source = first.querySelector('button');
  const activate = first.controls.onActivate;
  assert.equal((await activate('trade', 'oats', source)).status, 'ok');
  assert.deepEqual(played, [source]);
  await activate('trade', 'oats');
  source.disabled = true;
  await activate('trade', 'oats', source);
  source.disabled = false;
  source.setAttribute('aria-disabled', 'true');
  await activate('trade', 'oats', source);
  source.removeAttribute('aria-disabled');
  setEnabled(false);
  assert.equal(activate('trade', 'oats', source).status, 'blocked');
  setEnabled(true);
  setVisible(false);
  assert.equal(activate('trade', 'oats', source).status, 'stale');
  setVisible(true);
  reply = { status: 'rejected' };
  assert.equal((await activate('trade', 'oats', source)).status, 'rejected');
  reply = { status: 'ok' };
  shell.push({ pageId: 'market' });
  const second = host.children[1];
  assert.equal(activate('trade', 'oats', source).status, 'stale');
  first.controls.onClose(source);
  const back = second.querySelector('button');
  second.controls.onBack(back);
  second.controls.onBack(back);
  assert.deepEqual(played, [source, back]);
  setActor('changed');
  assert.equal(activate('trade', 'oats', source).status, 'stale');
  assert.deepEqual(played, [source, back]);
});

test('physical guarded Close and confirmation decisions sound once each', () => {
  const played = [];
  const { shell, host } = fixture({ guarded: true, playActivation: control => played.push(control) });
  shell.open({ pageId: 'market' });
  const root = host.children[0];
  const close = root.querySelector('button');
  root.controls.onClose(close);
  const cancel = host.children[1].querySelector('button');
  root.controls.onClose(close);
  cancel.listeners.click();
  cancel.listeners.click();
  root.controls.onClose(close);
  const leave = host.children[1].querySelectorAll('button')[1];
  leave.listeners.click();
  assert.deepEqual(played, [close, cancel, close, leave]);
  assert.equal(shell.current(), undefined);
});

test('native query settlement keeps its caller until scene guards can be checked again', async () => {
  let nativeOpen = false, reached = true;
  const { shell, host, calls } = fixture({
    available: entry => entry.section !== 'sell' || !nativeOpen && reached,
    nativeCallerSuspended: entry => entry.section === 'buy' && nativeOpen,
    command() {
      nativeOpen = true;
      return Promise.resolve({ status: 'ok' });
    }
  });
  shell.open({ pageId: 'market', section: 'sell' });
  shell.push({ pageId: 'market', section: 'buy' });
  const parent = host.children[0], caller = host.children[1];
  const trade = caller.querySelector('button');
  assert.equal((await caller.controls.onActivate('trade', 'oats', trade)).status, 'ok');
  assert.equal(shell.current().section, 'buy');
  assert.equal(host.children[0], parent);
  assert.equal(host.children[1], caller);
  nativeOpen = false;
  assert.equal(shell.invalidate(), false);
  assert.equal(host.children[1], caller);
  reached = false;
  assert.equal(shell.invalidate(), true);
  assert.equal(shell.current(), undefined);
  assert.equal(host.children.length, 0);
  assert.deepEqual(calls.filter(call => call[0] === 'discard').map(call => call[2].reason),
    ['invalidate', 'invalidate']);
});

test('an editor mounted in the menu still checks parent reach after action settlement', () => {
  let reached = true;
  const { shell, host } = fixture({
    workspace: true,
    available: entry => entry.section !== 'sell' || reached,
    command() {
      reached = false;
      return { status: 'ok' };
    }
  });
  shell.open({ pageId: 'market', section: 'sell' });
  shell.push({ pageId: 'market', section: 'buy' });
  const caller = host.children[1];
  assert.equal(caller.controls.onActivate('trade', 'oats', caller.querySelector('button')).status, 'ok');
  assert.equal(shell.current(), undefined);
  assert.equal(host.children.length, 0);
});

test('same-page push has a distinct mount and restores the suspended workspace and legacy scene', () => {
  const { shell, host, doc, calls } = fixture({ workspace: true });
  assert.equal(shell.open({ pageId: 'market' }).status, 'ok');
  const first = host.children[0];
  const control = first.querySelector('button');
  control.focus();
  first.querySelector('.menu-ui-content').scrollTop = 72;
  assert.equal(shell.push({ pageId: 'market' }).status, 'ok');
  const second = host.children[1];
  assert.notEqual(second, first);
  assert.equal(second.controls.hasParent, true);
  assert.equal(first.inert, true);
  assert.equal(first.controls.onAction('trade', 'oats').status, 'stale');
  assert.equal(shell.back().status, 'ok');
  assert.equal(first.inert, false);
  assert.equal(doc.activeElement, control);
  assert.equal(first.querySelector('.menu-ui-content').scrollTop, 72);
  assert.equal(shell.close().status, 'ok');
  assert.deepEqual(calls.filter(item => typeof item === 'string'),
    ['render', 'workspace suspend', 'render', 'dispose', 'workspace resume', 'update', 'dispose']);
  assert.deepEqual(calls[0], ['suspend legacy', { sceneId: 'market-npc' }]);
  assert.deepEqual(calls.at(-1), ['restore scene', { sceneId: 'market-npc' }, { reason: 'close', restoreFocus: true }]);
});

test('section changes preserve each view position and redraw does not execute commands', () => {
  const { shell, host, calls } = fixture();
  shell.open({ pageId: 'market' });
  const root = host.children[0];
  const content = root.querySelector('.menu-ui-content');
  content.scrollTop = 91;
  const stale = root.controls.onAction;
  assert.equal(stale('section', 'buy').status, 'ok');
  assert.equal(stale('trade', 'oats').status, 'stale');
  assert.equal(content.scrollTop, 0);
  content.scrollTop = 23;
  assert.equal(root.controls.onAction('section', 'sell').status, 'ok');
  assert.equal(root.view.draftKey, 'draft-sell');
  assert.equal(content.scrollTop, 91);
  shell.refresh();
  assert.ok(!calls.some(call => call[0] === 'execute'));
  assert.equal(root.controls.onAction('trade', 'oats').status, 'ok');
  assert.deepEqual(calls.slice(-2), [['execute', 'trade', 'oats', 'sell'], 'update']);
});

test('guarded Close keeps the page mounted and cancellation restores focus', () => {
  const { shell, host, doc, calls } = fixture({ guarded: true });
  shell.open({ pageId: 'market' });
  const root = host.children[0];
  const button = root.querySelector('button');
  button.focus();
  const result = shell.close();
  assert.equal(result.status, 'confirm');
  assert.equal(host.children[1].querySelector('p').textContent, '<Leave draft?>');
  assert.equal(root.inert, true);
  assert.equal(root.controls.onAction('trade', 'oats').status, 'busy');
  assert.equal(shell.resolveExit(result.token + 1, 'cancel').status, 'stale');
  assert.equal(shell.resolveExit(result.token, 'cancel').status, 'cancelled');
  assert.equal(doc.activeElement, button);
  assert.equal(root.inert, false);
  assert.ok(!calls.includes('dispose'));
});

test('activation rechecks live targets, availability and actor scope', () => {
  const { shell, host, calls, setVisible, setEnabled, setActor } = fixture();
  shell.open({ pageId: 'market' });
  const controls = host.children[0].controls;
  setVisible(false);
  assert.equal(controls.onAction('trade', 'oats').status, 'stale');
  setVisible(true);
  setEnabled(false);
  assert.equal(controls.onAction('trade', 'oats').status, 'blocked');
  setEnabled(true);
  setActor('other');
  assert.equal(controls.onAction('trade', 'oats').status, 'stale');
  assert.equal(host.children.length, 0);
  assert.ok(!calls.some(call => call[0] === 'execute'));
});

test('normalized editor input preserves defaults and a confirmation takes priority', () => {
  const seen = [];
  const { shell } = fixture({
    guarded: true,
    input: { editor: () => { seen.push('editor'); return { preserveDefault: true }; } }
  });
  shell.open({ pageId: 'market' });
  assert.equal(shell.dispatchInput({ type: 'keydown', editor: true }).preserveDefault, true);
  shell.close();
  const modal = shell.dispatchInput({ type: 'keydown', code: 'KeyA', editor: true });
  assert.equal(modal.owner, 'modal');
  assert.equal(modal.preserveDefault, false);
  assert.deepEqual(seen, ['editor']);
});

test('pending commands refresh once, block a second submit and refresh settlement', async () => {
  let finish;
  const { shell, host, calls } = fixture({
    defaultSection: 'buy', command: () => new Promise(resolve => { finish = resolve; })
  });
  shell.open({ pageId: 'market' });
  assert.equal(shell.current().section, 'buy');
  const root = host.children[0];
  const result = root.controls.onAction('trade', 'oats');
  assert.equal(calls.at(-1), 'update');
  assert.equal(root.controls.onAction('trade', 'oats').status, 'busy');
  assert.equal(shell.close().status, 'blocked');
  finish({ status: 'committed', nextFocusId: 'oats' });
  assert.equal((await result).status, 'committed');
  assert.equal(calls.at(-1), 'update');
  assert.equal(calls.filter(call => call[0] === 'execute').length, 1);
  assert.equal(shell.close().status, 'ok');
});

test('completion after actor replacement cannot refresh a new instance', async () => {
  let finish;
  const { shell, host, calls, setActor } = fixture({
    command: () => new Promise(resolve => { finish = resolve; })
  });
  shell.open({ pageId: 'market' });
  const result = host.children[0].controls.onAction('trade', 'oats');
  setActor('other');
  shell.invalidate();
  shell.open({ pageId: 'market' });
  const before = calls.length;
  finish({ status: 'rejected', reason: 'Old receipt' });
  await result;
  assert.equal(calls.length, before);
});

test('only approved discard or disposal notifies the provider', () => {
  const { shell, calls } = fixture({ guarded: true });
  shell.open({ pageId: 'market' });
  const { instanceId } = shell.current();
  const first = shell.close();
  shell.resolveExit(first.token, 'cancel');
  assert.equal(calls.filter(call => call[0] === 'discard').length, 0);
  const second = shell.close();
  shell.resolveExit(second.token, 'confirm');
  assert.deepEqual(calls.filter(call => call[0] === 'discard'),
    [['discard', instanceId, { reason: 'close', approved: true }]]);
});

test('a guarded section change discards the previous section only after approval', () => {
  const { shell, calls } = fixture({ guarded: true });
  shell.open({ pageId: 'market' });
  const { instanceId } = shell.current();
  const first = shell.selectSection('buy');
  assert.equal(first.status, 'confirm');
  assert.equal(shell.current().section, 'sell');
  shell.resolveExit(first.token, 'cancel');
  assert.equal(calls.some(call => call[0] === 'discard'), false);
  const second = shell.selectSection('buy');
  assert.equal(shell.resolveExit(second.token, 'confirm').status, 'ok');
  assert.equal(shell.current().section, 'buy');
  assert.deepEqual(calls.filter(call => call[0] === 'discard'),
    [['discard', instanceId, { reason: 'section', approved: true }]]);
});


test('dock displays a single reason outside the action grid and describes the disabled control', () => {
  const { shell, host, setEnabled } = fixture({ dock: true });
  setEnabled(false);
  shell.open({ pageId: 'market' });
  const root = host.children[0];
  const footer = root.querySelector('.menu-ui-dock');
  const status = footer.querySelector('.menu-ui-dock-reason');
  assert.equal(status.textContent, 'Current limit reached.');
  assert.equal(status.getAttribute('role'), 'status');
  assert.equal(footer.querySelector('button').getAttribute('aria-description'), 'Current limit reached.');
  setEnabled(true);
  shell.refresh();
  assert.equal(status.hidden, true);
});

test('a dock summary keeps one visible placement reason and the control remains described', () => {
  const { shell, host, setEnabled } = fixture({ dock:true, duplicateReason:true });
  setEnabled(false);
  shell.open({ pageId:'market' });
  const root = host.children[0];
  assert.equal(root.view.message,undefined);
  assert.match(root.view.dock.summary,/Current limit reached/);
  assert.equal(root.querySelector('.menu-ui-dock-reason'),undefined);
  const button = root.querySelector('.menu-ui-dock').querySelector('button');
  assert.equal(button.getAttribute('aria-description'),'Current limit reached.');
});


test('dock keeps an adjustment limit accessible without adding a visible duplicate', () => {
  const { shell, host, setEnabled } = fixture({ dock: true, hideReason: true });
  setEnabled(false);
  shell.open({ pageId: 'market' });
  const footer = host.children[0].querySelector('.menu-ui-dock');
  assert.equal(footer.querySelector('.menu-ui-dock-reason'), undefined);
  assert.equal(footer.querySelector('button').getAttribute('aria-description'), 'Current limit reached.');
});


test('keyed scroll regions survive independent scrolling, refresh and Back', () => {
  const { shell, host } = fixture();
  shell.open({ pageId: 'market', section: 'sell' });
  const [gear, items] = host.children[0].querySelectorAll('[data-menu-scroll-region]');
  gear.scrollTop = 72;
  items.scrollTop = 16;
  shell.refresh();
  assert.deepEqual([gear.scrollTop, items.scrollTop], [72, 16]);
  shell.push({ pageId: 'market', section: 'buy' });
  shell.back();
  assert.deepEqual([gear.scrollTop, items.scrollTop], [72, 16]);
});


test('Back restores a clamped grid after HUD layout without overriding later scrolling', async () => {
  const { shell, host } = fixture();
  shell.open({ pageId: 'market', section: 'sell' });
  const [gear, items] = host.children[0].querySelectorAll('[data-menu-scroll-region]');
  let limit = 236;
  for (const grid of [gear, items]) {
    let top = limit;
    Object.defineProperty(grid, 'scrollTop', { get: () => top, set: value => { top = Math.min(limit, value); } });
  }
  shell.push({ pageId: 'market', section: 'buy' });
  limit = 187;
  queueMicrotask(() => { limit = 236; });
  shell.back();
  assert.equal(gear.scrollTop, 187);
  items.scrollTop = 20;
  await Promise.resolve();
  assert.deepEqual([gear.scrollTop, items.scrollTop], [236, 20]);
});

test('Close restores the pressed scene launcher when a touch leaves focus on the body', () => {
  const { shell, doc, sceneLauncher } = fixture();
  doc.body = doc.createElement('body');
  doc.activeElement = doc.body;
  const launcher = doc.createElement('button');
  doc.body.append(launcher);
  assert.equal(shell.withLauncher(launcher, () => shell.open({ pageId: 'market' })).status, 'ok');
  assert.equal(sceneLauncher(), launcher);
  assert.equal(shell.close().status, 'ok');
  assert.equal(doc.activeElement, launcher);
});

test('Back restores the activated record when touch never focuses it', () => {
  let shell;
  const fixtureState = fixture({ command: () => shell.push({ pageId: 'market', section: 'buy' }) });
  ({ shell } = fixtureState);
  const { host, doc } = fixtureState;
  doc.body = doc.createElement('body');
  shell.open({ pageId: 'market', section: 'sell' });
  const parent = host.children[0];
  const record = parent.querySelector('button');
  doc.activeElement = doc.body;
  parent.controls.onActivate('trade', 'oats', record);
  assert.equal(shell.current().section, 'buy');
  shell.back();
  assert.equal(doc.activeElement, record);
});


for (const overflowPicker of [false, true]) {
  test('a fresh actorless roster restores 111px and the ' + (overflowPicker ? 'native picker' : 'world tab'), () => {
    const { shell, host, doc, setWorld } = fixture({ roster: true, overflowPicker });
    assert.equal(shell.open({ pageId:'start.world', section:'world-1' }).status, 'ok');
    const entry = shell.current();
    const root = host.children[0];
    const first = overflowPicker ? root.querySelector('.menu-ui-picker') :
      root.children.find(node => node.dataset.menuSection === 'world-1');
    first.focus();
    root.querySelector('.menu-ui-content').scrollTop = 111;
    root.querySelectorAll('[data-menu-scroll-region]')[0].scrollTop = 37;
    const snapshot = shell.capturePresentation(entry);
    assert.deepEqual(snapshot.focusId, ['session.world', 'world-1']);
    assert.equal(snapshot.scroll, 111);
    assert.equal(snapshot.restoration.regions.gear, 37);
    assert.equal(Object.hasOwn(snapshot, 'node'), false);
    assert.deepEqual(structuredClone(snapshot), snapshot);
    assert.equal(shell.capturePresentation({ ...entry, instanceId: -1 }), undefined);
    setWorld('world-2');
    assert.equal(shell.capturePresentation(entry), undefined);
    shell.invalidate();
    assert.equal(shell.open({
      pageId:'start.world', section:'world-2', scroll:snapshot.scroll,
      restoration:snapshot.restoration, focusId:['session.world','world-2']
    }).status, 'ok');
    const next = host.children[0];
    assert.notEqual(root, next);
    const picker = next.querySelector('.menu-ui-picker');
    assert.equal(picker.value, 'world-2');
    assert.equal(doc.activeElement, overflowPicker ? picker :
      next.children.find(node => node.dataset.menuSection === 'world-2'));
    assert.equal(next.querySelector('.menu-ui-content').scrollTop, 111);
    assert.equal(next.querySelectorAll('[data-menu-scroll-region]')[0].scrollTop, 37);
    assert.equal(shell.current().worldId, 'world-2');
    assert.equal(shell.current().actorId, undefined);
  });
}


test('a roster tab invokes the scoped world owner before opening the replacement frame', () => {
  let setup;
  const sections = [];
  setup = fixture({ roster: true, dispatchSection(section, source) {
    const { shell, setWorld } = setup;
    sections.push([section, source.worldId]);
    const state = shell.capturePresentation(source);
    setWorld(section);
    shell.invalidate();
    return shell.open({ pageId:'start.world', section, scroll:state.scroll,
      focusId:['session.world', section] });
  } });
  const { shell, host, doc } = setup;
  shell.open({ pageId:'start.world', section:'world-1' });
  const first = host.children[0];
  first.querySelector('.menu-ui-content').scrollTop = 111;
  const secondTab = first.children.find(node => node.dataset.menuSection === 'world-2');
  assert.equal(first.controls.onActivate('session.world', 'invalid', secondTab).status, 'unavailable');
  assert.deepEqual(sections, []);
  assert.equal(first.controls.onActivate('session.world', 'world-2', secondTab).status, 'ok');
  const next = host.children[0];
  assert.deepEqual(sections, [['world-2', 'world-1']]);
  assert.notEqual(next, first);
  assert.equal(shell.current().worldId, 'world-2');
  assert.equal(next.querySelector('.menu-ui-content').scrollTop, 111);
  assert.equal(doc.activeElement, next.children.find(node => node.dataset.menuSection === 'world-2'));
});
