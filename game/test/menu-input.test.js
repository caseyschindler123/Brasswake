const test = require('node:test');
const assert = require('node:assert/strict');
const MenuInput = require('../src/menu_input');
const MenuNavigation = require('../src/menu_navigation');

function node(parent, selectors = [], dataset = {}) {
  const listeners = [];
  const children = [];
  const element = {
    parent, listeners, dataset, selectors,
    getBoundingClientRect() {
      return {left: 0, right: 100, top: 0, bottom: 100};
    },
    addEventListener(type, callback, options) {
      listeners.push({type, callback, capture: options === true || Boolean(options?.capture)});
    },
    removeEventListener(type, callback, capture = false) {
      const index = listeners.findIndex(item => item.type === type &&
        item.callback === callback && item.capture === capture);
      if (index >= 0) listeners.splice(index, 1);
    },
    contains(target) {
      for (let current = target; current; current = current.parent) if (current === this) return true;
      return false;
    },
    closest(selector) {
      if (selector === '[hidden], [inert]' && (this.hidden || this.inert)) return this;
      return selector.split(', ').some(part => selectors.includes(part)) ? this : parent?.closest(selector);
    },
    querySelector(selector) {
      for (const child of children) {
        if (child.closest(selector) === child && !child.hidden) return child;
        const match = child.querySelector(selector);
        if (match) return match;
      }
    }
  };
  if (parent) parent.addChild(element);
  element.addChild = child => children.push(child);
  return element;
}

function fixture({fallback = false, guarded = false, externalActivity = false, nativeTouchControl, activityTouch = null, hudControl, workspaceInput} = {}) {
  const window = Object.assign(node(), {setTimeout, clearTimeout});
  if (!fallback) window.PointerEvent = function PointerEvent() {};
  const document = node(window);
  document.defaultView = window;
  const host = node(document);
  const menu = node(host);
  const button = node(menu, ['button'], {menuAction: 'confirm', menuTarget: 'item'});
  button.matches = selector => selector === 'button[data-menu-action]';
  button.getAttribute = () => null;
  button.focus = () => { document.activeElement = button; };
  button.click = () => send('click', button, {detail: 0, isTrusted: false});
  const picker = node(menu, ['select']);
  const editor = node(menu, ['textarea']);
  const legacy = node(document, ['button']);
  const preview = node(document);
  const practiceBar = Object.assign(node(document, ['#practice-bar']), {isConnected:true});
  function practiceButtonFor(id) {
    const control = Object.assign(node(practiceBar, ['button', 'button#' + id]), {isConnected: true});
    control.getAttribute = name => name === 'aria-disabled' && control.ariaDisabled ? 'true' : null;
    control.focus = () => { document.activeElement = control; };
    control.click = () => send('click', control, {detail: 0, isTrusted: false});
    return control;
  }
  const practiceButton = practiceButtonFor('practice-exit');
  const practiceActivities = practiceButtonFor('practice-activities');
  const practiceReset = practiceButtonFor('practice-reset');
  const practiceSibling = node(practiceBar, ['button']);
  let practiceActive = false;
  let placementId = 'preview-1';
  let hit;
  document.elementFromPoint = () => hit;
  const dialog = node(host, ['.menu-ui-confirmation']);
  const cancel = node(dialog, ['button']);
  dialog.hidden = true;
  let token;
  const preserve = event => event.nativeDefault ? {preserveDefault: true} : false;
  const shell = MenuNavigation.create({
    scope: () => ({worldId: 'world'}),
    input: {
      page: event => event.action === 'dismiss' ? false : preserve(event),
      editor: event => event.action === 'dismiss' ? false : preserve(event),
      modal: event => !dialog.hidden && event.action !== 'dismiss' && dialog.contains(event.target)
        ? preserve(event) : false
    },
    requestExit: () => guarded ? {status: 'confirm', reason: 'Leave?'} : undefined,
    showConfirmation: next => {
      token = next.token;
      menu.inert = true;
      dialog.hidden = false;
    },
    endConfirmation: () => {
      dialog.hidden = true;
      menu.inert = false;
    }
  });
  cancel.addEventListener('click', () => shell.resolveExit(token, 'cancel'));
  const attach = () => MenuInput.attach({document, host, shell, nativeTouchControl,
    activity: (entry, target) => {
      if (target) {
        const button = target.closest('button');
        return button && hudControl?.(button, entry) === button
          ? {surface: button, identity: button, input: 'native'} : null;
      }
      if (activityTouch && entry.pageId === 'bag') {
        return {surface: menu, identity: menu, input: 'native', replayTouchControl: activityTouch};
      }
      if (workspaceInput) return workspaceInput(entry);
      return externalActivity && entry.pageId === 'fishing.cast'
        ? {surface: preview, identity: placementId, input: 'native'} : null;
    },
    placement: () => ({surface: preview, identity: placementId}),
    practiceControl: button => {
      if (!practiceActive || ![practiceButton, practiceActivities, practiceReset].includes(button) ||
          !button.isConnected || button.disabled || button.ariaDisabled) return null;
      return button;
    }});
  const dispose = attach();
  shell.open({pageId: 'bag'});

  function send(type, target, extra = {}) {
    hit = Object.hasOwn(extra, 'hit') ? extra.hit : target;
    const event = {type, target, cancelable: true, clientX: 4, clientY: 4,
      preventDefault() { this.defaultPrevented = true; },
      stopPropagation() { this.stopped = true; },
      stopImmediatePropagation() { this.stopped = this.immediate = true; },
      ...extra};
    const path = [];
    for (let current = target; current; current = current.parent) path.push(current);
    for (const capture of [true, false]) {
      for (const current of capture ? path.slice().reverse() : path) {
        for (const listener of [...current.listeners]) {
          if (listener.type === type && listener.capture === capture) listener.callback(event);
          if (event.immediate) break;
        }
        if (event.stopped) return event;
      }
    }
    return event;
  }

  return {window, document, host, menu, button, picker, editor, legacy, preview, dialog, cancel, shell,
    practiceBar, practiceButton, practiceActivities, practiceReset, practiceSibling,
    setPracticeActive: value => { practiceActive = value; },
    send, dispose, attach, newPlacement: () => { placementId = 'preview-2'; }};
}

const mouse = {pointerId: 1, pointerType: 'mouse', detail: 1};
const touch = {pointerId: 7, pointerType: 'touch', detail: 1};
const escape = {code: 'Escape', key: 'Escape'};
const enter = {code: 'Enter', key: 'Enter'};

test('approved HUD control has native activation, with stale gestures and world input blocked', () => {
  let control;
  const f = fixture({guarded: true,
    hudControl: (button, entry) => button === control && entry.pageId === 'bag' ? button : null});
  control = f.legacy;
  control.getAttribute = () => null;
  let activated = 0;
  control.addEventListener('click', () => activated++);
  assert.equal(f.send('click', control, {detail: 0}).defaultPrevented, undefined);
  assert.equal(activated, 1);
  assert.equal(f.send('click', f.preview, {detail: 0}).defaultPrevented, true);
  f.send('pointerdown', control, mouse);
  control = null;
  assert.equal(f.send('pointerup', f.legacy, mouse).defaultPrevented, true);
  assert.equal(f.send('click', f.legacy, mouse).defaultPrevented, true);
  control = f.legacy;
  f.shell.close();
  assert.equal(f.dialog.hidden, false);
  assert.equal(f.send('click', control, {detail: 0}).defaultPrevented, true);
  assert.equal(activated, 1);
});

test('native buttons, picker change and scroll keep their defaults and stop before legacy listeners', () => {
  const f = fixture();
  const seen = [];
  f.button.addEventListener('click', () => seen.push('button'));
  f.picker.addEventListener('change', () => seen.push('select'));
  f.window.addEventListener('click', () => seen.push('legacy'));
  f.document.addEventListener('wheel', () => seen.push('wheel'));
  assert.ok(!f.send('pointerdown', f.button, mouse).defaultPrevented);
  assert.ok(!f.send('pointerup', f.button, mouse).defaultPrevented);
  assert.ok(!f.send('click', f.button, mouse).defaultPrevented);
  assert.ok(f.send('click', f.button, mouse).defaultPrevented);
  assert.ok(!f.send('pointerdown', f.picker, mouse).defaultPrevented);
  assert.ok(!f.send('change', f.picker).defaultPrevented);
  assert.ok(!f.send('wheel', f.picker).defaultPrevented);
  assert.deepEqual(seen, ['button', 'select']);
});

test('the current Practice Exit reaches its direct handler and fences unrelated buttons', () => {
  const f = fixture();
  let exits = 0, leaks = 0;
  f.practiceButton.addEventListener('click', () => exits++);
  f.document.addEventListener('click', () => leaks++);
  assert.ok(f.send('pointerdown', f.practiceButton, mouse).defaultPrevented);
  assert.ok(f.send('click', f.practiceButton, mouse).defaultPrevented);

  f.setPracticeActive(true);
  assert.ok(f.send('pointerdown', f.practiceSibling, mouse).defaultPrevented);
  assert.ok(f.send('click', f.practiceSibling, mouse).defaultPrevented);
  assert.ok(!f.send('pointerdown', f.practiceButton, mouse).defaultPrevented);
  assert.ok(!f.send('pointerup', f.practiceButton, mouse).defaultPrevented);
  assert.ok(!f.send('click', f.practiceButton, mouse).defaultPrevented);
  assert.ok(!f.send('keydown', f.practiceButton, enter).defaultPrevented);
  assert.ok(f.send('keydown', f.practiceButton, {...enter, repeat:true}).defaultPrevented);
  assert.ok(!f.send('click', f.practiceButton, {detail:0}).defaultPrevented);
  assert.equal(exits, 2);
  assert.equal(leaks, 0);

  f.practiceButton.ariaDisabled = true;
  assert.ok(f.send('click', f.practiceButton, {detail:0}).defaultPrevented);
  f.practiceButton.ariaDisabled = false;
  f.practiceBar.hidden = true;
  assert.ok(f.send('click', f.practiceButton, {detail:0}).defaultPrevented);
  assert.equal(exits, 2);
});

test('Practice Activities and Reset have distinct native gestures and remain behind confirmations', async () => {
  const f = fixture({guarded: true});
  const seen = [];
  f.practiceActivities.addEventListener('click', () => seen.push('Activities'));
  f.practiceReset.addEventListener('click', () => seen.push('Reset'));
  f.document.addEventListener('click', () => seen.push('document'));
  f.setPracticeActive(true);

  f.send('pointerdown', f.practiceActivities, mouse);
  assert.ok(f.send('pointerup', f.practiceReset, mouse).defaultPrevented);
  assert.ok(f.send('click', f.practiceReset, mouse).defaultPrevented);
  assert.deepEqual(seen, []);

  f.send('pointerdown', f.practiceActivities, touch);
  f.send('pointerup', f.practiceActivities, touch);
  assert.ok(!f.send('click', f.practiceActivities, touch).defaultPrevented);
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.deepEqual(seen, ['Activities']);

  assert.ok(!f.send('keydown', f.practiceReset, enter).defaultPrevented);
  assert.ok(!f.send('click', f.practiceReset, {detail: 0}).defaultPrevented);
  f.send('keyup', f.practiceReset, enter);
  assert.deepEqual(seen, ['Activities', 'Reset']);

  f.practiceReset.disabled = true;
  assert.ok(f.send('click', f.practiceReset, {detail: 0}).defaultPrevented);
  f.practiceReset.disabled = false;
  f.shell.close();
  assert.equal(f.dialog.hidden, false);
  for (const button of [f.practiceActivities, f.practiceReset]) {
    assert.ok(f.send('pointerdown', button, mouse).defaultPrevented);
    assert.ok(f.send('click', button, {detail: 0}).defaultPrevented);
  }
  assert.deepEqual(seen, ['Activities', 'Reset']);
});

test('Practice Exit rejects stale, obstructed and modal presses and recovers one valid touch', async () => {
  const f = fixture({guarded:true});
  f.setPracticeActive(true);
  let exits = 0;
  f.practiceButton.addEventListener('click', () => exits++);
  f.practiceButton.getBoundingClientRect = () => ({left:5, right:40, top:0, bottom:40});
  const inside = {...touch, clientX:10};
  const pause = () => new Promise(resolve => setTimeout(resolve,5));

  assert.ok(f.send('pointerdown', f.practiceButton, {...touch, clientX:4}).defaultPrevented);
  f.send('pointerup', f.practiceButton, inside);
  assert.ok(f.send('click', f.practiceButton, inside).defaultPrevented);
  f.send('pointerdown', f.practiceButton, inside);
  f.send('pointerup', f.practiceButton, {...inside, hit:f.practiceSibling});
  assert.ok(f.send('click', f.practiceButton, inside).defaultPrevented);
  f.send('pointerdown', f.practiceButton, inside);
  f.send('pointerup', f.practiceButton, inside);
  f.setPracticeActive(false);
  await pause();
  f.setPracticeActive(true);
  assert.equal(exits, 0);

  f.send('pointerdown', f.practiceButton, inside);
  f.send('pointerup', f.practiceButton, inside);
  await pause();
  assert.equal(exits, 1);
  assert.ok(f.send('click', f.practiceButton, inside).defaultPrevented);
  f.shell.close();
  assert.equal(f.dialog.hidden, false);
  assert.ok(f.send('pointerdown', f.practiceButton, inside).defaultPrevented);
  assert.ok(f.send('click', f.practiceButton, {detail:0}).defaultPrevented);
  assert.equal(exits, 1);
});

test('held Escape cancels a confirmation once and blocks window listeners', () => {
  const f = fixture({guarded: true});
  let leaks = 0;
  f.window.addEventListener('keydown', () => leaks++, true);
  assert.ok(f.send('keydown', f.button, escape).defaultPrevented);
  assert.equal(f.dialog.hidden, false);
  f.send('keydown', f.cancel, {...escape, repeat: true});
  assert.equal(f.dialog.hidden, false);
  f.send('keyup', f.cancel, escape);
  f.send('keydown', f.cancel, escape);
  assert.equal(f.dialog.hidden, true);
  assert.equal(f.shell.current().pageId, 'bag');
  assert.equal(leaks, 0);
});

test('native confirmation button cancels through one existing callback', () => {
  const f = fixture({guarded: true});
  f.shell.close();
  f.send('pointerdown', f.cancel, touch);
  f.send('pointerup', f.cancel, touch);
  assert.ok(!f.send('click', f.cancel, touch).defaultPrevented);
  assert.equal(f.dialog.hidden, true);
  assert.equal(f.shell.current().pageId, 'bag');
});

test('Enter repeats are suppressed while keyboard activation after a touch remains native', () => {
  const f = fixture();
  let count = 0;
  f.button.addEventListener('click', () => count++);
  f.send('pointerdown', f.button, touch);
  f.send('pointerup', f.button, touch);
  f.send('click', f.button, touch);
  assert.ok(!f.send('keydown', f.button, enter).defaultPrevented);
  assert.ok(f.send('keydown', f.button, {...enter, repeat: true}).defaultPrevented);
  f.send('click', f.button, {pointerId: -1, pointerType: '', detail: 0});
  assert.ok(!f.send('keyup', f.button, enter).defaultPrevented);
  assert.ok(!f.send('keydown', f.button, enter).defaultPrevented);
  assert.equal(count, 2);
});

test('editor IME Escape and native editing preserve defaults before ordinary Escape closes', () => {
  const f = fixture();
  f.send('compositionstart', f.editor);
  assert.ok(!f.send('keydown', f.editor, escape).defaultPrevented);
  f.send('compositionend', f.editor);
  assert.ok(!f.send('keydown', f.editor, {...enter, isComposing: true}).defaultPrevented);
  assert.ok(!f.send('keydown', f.editor, {key: 'a', code: 'KeyA', ctrlKey: true}).defaultPrevented);
  assert.equal(f.shell.current().pageId, 'bag');
  assert.ok(f.send('keydown', f.editor, escape).defaultPrevented);
  assert.equal(f.shell.current(), undefined);
});

test('cancel, capture loss, drag, repurposed control and hit mismatch suppress activation', () => {
  const f = fixture();
  let count = 0;
  f.button.addEventListener('click', () => count++);
  for (const type of ['pointercancel', 'lostpointercapture', 'pointermove']) {
    f.send('pointerdown', f.button, mouse);
    f.send(type, f.button, {...mouse, clientX: 30});
    f.send('pointerup', f.button, mouse);
    assert.ok(f.send('click', f.button, mouse).defaultPrevented);
  }
  f.send('pointerdown', f.button, mouse);
  f.send('pointerup', f.button, {...mouse, hit: f.legacy});
  assert.ok(f.send('click', f.button, mouse).defaultPrevented);
  f.send('pointerdown', f.button, mouse);
  f.send('pointerup', f.button, mouse);
  f.button.dataset.menuTarget = 'new-item';
  assert.ok(f.send('click', f.button, mouse).defaultPrevented);
  f.send('pointerdown', f.button, mouse);
  f.send('pointerup', f.button, mouse);
  f.send('lostpointercapture', f.button, mouse);
  f.send('click', f.button, mouse);
  assert.equal(count, 1);
});

test('closing blocks the old pointer gesture and preserves the next world click', () => {
  const f = fixture();
  let count = 0;
  f.legacy.addEventListener('click', () => count++);
  f.send('pointerdown', f.button, touch);
  f.send('keydown', f.button, escape);
  assert.equal(f.shell.current(), undefined);
  f.send('pointerup', f.legacy, touch);
  assert.ok(f.send('click', f.legacy, touch).defaultPrevented);
  f.send('pointerdown', f.legacy, touch);
  f.send('pointerup', f.legacy, touch);
  assert.ok(!f.send('click', f.legacy, touch).defaultPrevented);
  f.send('click', f.legacy, {detail: 0});
  assert.equal(count, 2);
});

test('placement allows live pointer gestures only on the authorized surface', () => {
  const f = fixture();
  f.shell.open({pageId: 'estate.placement'});
  let moves = 0;
  f.preview.addEventListener('pointermove', () => moves++);
  assert.ok(!f.send('pointerdown', f.preview, mouse).defaultPrevented);
  assert.ok(!f.send('pointermove', f.preview, {...mouse, clientX: 20}).defaultPrevented);
  f.newPlacement();
  assert.ok(f.send('pointermove', f.preview, mouse).defaultPrevented);
  assert.ok(f.send('pointerdown', f.legacy, mouse).defaultPrevented);
  assert.equal(moves, 1);
});

test('the mounted Effects checkbox accepts one trusted compatibility click from its own touch', () => {
  const f = fixture();
  const page = Object.assign(node(f.host, ['[data-menu-page]'], {menuPage: 'settings'}),
    {parentElement: f.host});
  const checkbox = Object.assign(node(page, ['input']), {
    isConnected: true,
    matches: selector => selector === 'input[type="checkbox"][data-session-field="fx"]'
  });
  let clicks = 0;
  checkbox.addEventListener('click', () => { clicks++; });
  f.shell.open({pageId: 'settings'});
  const release = () => {
    f.send('pointerdown', checkbox, {...touch, timeStamp: 100});
    f.send('pointerup', checkbox, {...touch, timeStamp: 110});
  };
  const click = {...mouse, isTrusted: true, timeStamp: 120};
  assert.ok(f.send('click', checkbox, click).defaultPrevented);
  release();
  assert.ok(f.send('click', checkbox, {...click, isTrusted: false}).defaultPrevented);
  assert.ok(!f.send('click', checkbox, click).defaultPrevented);
  assert.ok(f.send('click', checkbox, click).defaultPrevented);
  release();
  assert.ok(f.send('click', checkbox, {...click, clientX: 35}).defaultPrevented);
  assert.ok(f.send('click', checkbox, {...click, timeStamp: 1000}).defaultPrevented);
  checkbox.disabled = true;
  assert.ok(f.send('click', checkbox, click).defaultPrevented);
  checkbox.disabled = false;
  f.shell.open({pageId: 'bag'});
  assert.ok(f.send('click', checkbox, click).defaultPrevented);
  assert.equal(clicks, 1);
});

test('legacy touch fallback recognizes its compatibility click and keeps keyboard independent', () => {
  const f = fixture({fallback: true});
  let count = 0;
  f.button.addEventListener('click', () => count++);
  const changedTouches = [{identifier: 7, clientX: 4, clientY: 4}];
  f.send('touchstart', f.button, {changedTouches});
  f.send('touchend', f.button, {changedTouches});
  f.send('mousedown', f.button, {detail: 1});
  f.send('mouseup', f.button, {detail: 1});
  f.send('click', f.button, {detail: 1});
  f.send('click', f.button, {detail: 0});
  assert.equal(count, 2);
});

test('dispose detaches exactly once and allows a fresh attach', () => {
  const f = fixture();
  assert.throws(f.attach, /already attached/);
  f.dispose();
  f.dispose();
  assert.ok(!f.send('keydown', f.button, escape).defaultPrevented);
  const next = f.attach();
  assert.ok(f.send('keydown', f.button, escape).defaultPrevented);
  next();
});

test('device Back dismisses one layer and approved pointer events suppress compatibility handlers', () => {
  const f = fixture();
  f.shell.push({pageId: 'detail'});
  let legacyTouches = 0;
  f.document.addEventListener('touchstart', () => legacyTouches++, true);
  const compat = f.send('touchstart', f.button);
  assert.equal(legacyTouches, 0);
  assert.ok(!compat.defaultPrevented);
  assert.ok(f.send('keydown', f.button, {code: 'BrowserBack', key: 'BrowserBack'}).defaultPrevented);
  assert.equal(f.shell.current().pageId, 'bag');
});

test('a guard suspends an active placement gesture before legacy window capture can see it', () => {
  const f = fixture({guarded: true});
  f.shell.push({pageId: 'estate.placement'});
  let legacyMoves = 0;
  f.window.addEventListener('pointermove', () => legacyMoves++, true);
  f.send('pointerdown', f.preview, mouse);
  f.shell.close();
  assert.equal(f.dialog.hidden, false);
  assert.ok(f.send('pointermove', f.preview, mouse).defaultPrevented);
  assert.equal(legacyMoves, 0);
  assert.equal(f.shell.current().pageId, 'estate.placement');
});

test('external activity keeps native events local and disallows underlying controls', () => {
  const f = fixture({externalActivity: true});
  f.shell.open({pageId: 'fishing.cast'});
  const reel = node(f.preview, ['button']);
  let reels = 0;
  let leaked = 0;
  reel.addEventListener('click', () => reels++);
  f.document.addEventListener('click', () => leaked++);
  f.window.addEventListener('keydown', () => leaked++);
  assert.ok(!f.send('keydown', reel, enter).defaultPrevented);
  f.send('click', reel, {detail: 0});
  f.send('keyup', reel, enter);
  f.send('pointerdown', reel, mouse);
  f.send('pointerup', reel, mouse);
  f.send('click', reel, mouse);
  assert.ok(f.send('click', f.legacy, {detail: 0}).defaultPrevented);
  assert.equal(reels, 2);
  assert.equal(leaked, 0);
  f.dispose();
  assert.equal(f.preview.listeners.length, 0);
});

test('a child visit invalidates pointer movement even when the same activity resumes', () => {
  const f = fixture({externalActivity: true});
  f.shell.open({pageId: 'fishing.cast'});
  f.send('pointerdown', f.preview, mouse);
  f.shell.push({pageId: 'fishing.help'});
  f.shell.back();
  assert.ok(f.send('pointermove', f.preview, mouse).defaultPrevented);
  assert.ok(f.send('pointerup', f.preview, mouse).defaultPrevented);
  assert.ok(f.send('click', f.preview, mouse).defaultPrevented);
  assert.ok(!f.send('pointerdown', f.preview, mouse).defaultPrevented);
});

test('a secondary touch keeps native movement but cannot activate a menu command', () => {
  const f = fixture();
  let activations = 0;
  f.button.addEventListener('click', () => activations++);
  const secondary = {...touch, isPrimary: false};
  assert.ok(!f.send('pointerdown', f.button, secondary).defaultPrevented);
  assert.ok(!f.send('pointermove', f.button, secondary).defaultPrevented);
  f.send('pointerup', f.button, secondary);
  assert.ok(f.send('click', f.button, secondary).defaultPrevented);
  assert.equal(activations, 0);
});

test('touch pointerup without a native click activates a registered button once', async () => {
  const f = fixture();
  let count = 0;
  f.button.addEventListener('click', () => {
    count++;
    f.shell.push({pageId: 'bag.capacity'});
  });
  f.send('pointerdown', f.button, touch);
  f.send('pointerup', f.button, touch);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(f.shell.current().pageId, 'bag.capacity');
  assert.equal(count, 1);
  assert.ok(f.send('click', f.button, touch).defaultPrevented);
  assert.equal(count, 1);
  f.dispose();
});

test('touch replay reaches only an opted-in native control and preserves editor focus', async () => {
  let allowed = false;
  const f = fixture({ nativeTouchControl: (entry, target) => allowed && entry.pageId === 'bag' && target === f.button });
  const hits = [];
  f.button.matches = () => false;
  f.document.activeElement = f.editor;
  f.button.addEventListener('click', event => hits.push(MenuInput.isTouchReplay(event)));
  const tap = async () => {
    f.send('pointerdown', f.button, touch);
    f.send('pointerup', f.button, touch);
    await new Promise(resolve => setTimeout(resolve, 0));
  };

  await tap();
  assert.deepEqual(hits, []);
  allowed = true;
  await tap();
  assert.deepEqual(hits, [true]);
  assert.equal(f.document.activeElement, f.editor);
  assert.ok(f.send('mousedown', f.button, {detail: 1}).defaultPrevented);
  assert.ok(!f.send('mousedown', f.picker, {detail: 1}).defaultPrevented);
  assert.ok(f.send('click', f.button, touch).defaultPrevented);
  assert.deepEqual(hits, [true]);
  f.send('pointerdown', f.button, touch);
  f.send('pointerup', f.button, touch);
  allowed = false;
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.deepEqual(hits, [true]);
});

function disclosureFixture(pageId = 'journal.active', kind = 'journal') {
  let owner, input = 'native', mounted = true;
  const f = fixture({workspaceInput: () => kind === 'modern' && mounted
    ? {surface: owner, identity: owner, input} : null});
  f.shell.open({pageId});
  f.menu.dataset.menuPage = pageId;
  f.menu.parentElement = f.host;
  f.menu.selectors.push('[data-menu-page]');
  const slot = kind === 'journal' ? f.menu : node(f.menu, ['.menu-ui-workspace']);
  if (kind === 'legacy') owner = node(slot, ['.battle-workspace']);
  if (kind === 'modern') owner = node(slot, ['.sql-workbench']);
  if (owner) {
    owner.matches = selector => owner.selectors.includes(selector);
    owner.isConnected = true;
  }
  const wrapper = {journal: 'details.menu-ui-row-disclosure', legacy: 'details.query-instructions',
    modern: 'details.combat-query-instructions', loot: 'details.loot-sql-review',
    worked: 'details.sql-worked', explanation: 'details.sql-explain', comparison: 'details.query-disclosure'}[kind];
  const details = node(kind === 'legacy' ? owner : slot, [wrapper]);
  details.isConnected = true;
  details.matches = selector => selector === wrapper;
  if (kind === 'modern') details.nextElementSibling = owner;
  details.open = kind !== 'journal';
  const summary = node(details, ['summary', ...(kind === 'journal' ? ['summary.menu-ui-group-heading'] : [])]);
  Object.assign(summary, {parentElement: details, isConnected: true, textContent: 'Town work · 4'});
  details.firstElementChild = summary;
  summary.getAttribute = name => name === 'aria-disabled' && summary.ariaDisabled ? 'true' : null;
  summary.getClientRects = () => summary.hasBox === false ? [] : [summary.getBoundingClientRect()];
  summary.click = () => f.send('click', summary, {detail: 0, isTrusted: false});
  const label = node(summary);
  const clicks = [];
  summary.addEventListener('click', event => {
    details.open = !details.open;
    clicks.push(MenuInput.isTouchReplay(event));
  });
  const press = {...touch, pointerId: 0};
  return {f, summary, details, label, clicks, press, owner,
    suspend: () => { mounted = false; }, setInput: value => { input = value; }};
}

test('character skill disclosure toggles once on touch and ignores the compatibility click', async () => {
  const {f, summary, details, clicks, press} = disclosureFixture('character');
  f.send('pointerdown', summary, press);
  f.send('pointerup', summary, press);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(details.open, true);
  f.send('click', summary, {...mouse, pointerId: 1, isTrusted: true});
  assert.deepEqual(clicks, [true]);
});

test('a current Journal summary replays WebKit’s touch once, even on a child of the summary', async () => {
  const {f, summary, details, label, clicks, press} = disclosureFixture();
  f.send('pointerdown', label, press);
  f.send('pointerup', summary, {...press, hit: label});
  const compatibilityClick = {...mouse, pointerId: 1, isTrusted: true};
  assert.ok(f.send('click', label, compatibilityClick).defaultPrevented);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(details.open, true);
  assert.deepEqual(clicks, [true]);
  assert.ok(f.send('click', label, compatibilityClick).defaultPrevented);
  assert.deepEqual(clicks, [true]);

  f.send('pointerdown', summary, press);
  f.send('pointerup', summary, press);
  assert.ok(!f.send('click', summary, {...press, isTrusted: true}).defaultPrevented);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(details.open, false);
  assert.deepEqual(clicks, [true, false]);
});

test('Journal summary replay rejects drag, cancellation, stale, hidden, disabled and rebound controls', async () => {
  for (const scenario of ['drag', 'cancel', 'outside', 'other-target', 'new-route', 'hidden',
    'disabled', 'aria-disabled', 'detached', 'rebound', 'no-box', 'non-Journal']) {
    const {f, summary, label, clicks, press} = disclosureFixture(
      scenario === 'non-Journal' ? 'bag.items' : 'journal.active');
    f.send('pointerdown', label, press);
    if (scenario === 'drag') f.send('pointermove', label, {...press, clientX: 24});
    f.send(scenario === 'cancel' ? 'pointercancel' : 'pointerup', label, {
      ...press, clientX: scenario === 'outside' ? 100 : 4,
      hit: scenario === 'other-target' ? f.button : label
    });
    if (scenario === 'new-route') f.shell.open({pageId:'journal.active'});
    if (scenario === 'hidden') summary.hidden = true;
    if (scenario === 'no-box') summary.hasBox = false;
    if (scenario === 'disabled') summary.disabled = true;
    if (scenario === 'aria-disabled') summary.ariaDisabled = true;
    if (scenario === 'detached') summary.isConnected = false;
    if (scenario === 'rebound') summary.textContent = 'Other work · 4';
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(clicks, [], scenario);
  }
});

test('native instructions collapse and reopen once in both mounted SQL workbench layouts', async () => {
  for (const [pageId, kind] of [['field.harvest', 'legacy'], ['combat', 'modern']]) {
    const {f, details, label, clicks, press} = disclosureFixture(pageId, kind);
    for (const open of [false, true]) {
      f.send('pointerdown', label, press);
      f.send('pointerup', label, press);
      const lateClick = {...mouse, pointerId: 1, isTrusted: true};
      assert.ok(f.send('click', label, lateClick).defaultPrevented);
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(details.open, open, kind);
      assert.ok(f.send('click', label, lateClick).defaultPrevented);
    }
    assert.deepEqual(clicks, [true, true], kind);
  }
});

test('settled SQL reviews toggle once and ignore drags, stale views and unrelated pages', async () => {
  for (const [pageId, kind] of [['loot', 'loot'], ['loot', 'comparison'], ['combat.details', 'comparison'],
    ['combat.details','worked'], ['combat.details','explanation']]) {
    for (const scenario of ['tap', 'native', 'drag', 'cancel', 'stale', 'detached']) {
      const {f, label, details, clicks, press} = disclosureFixture(pageId, kind);
      f.send('pointerdown', label, press);
      if (scenario === 'drag') f.send('pointermove', label, {...press, clientX: 24});
      f.send(scenario === 'cancel' ? 'pointercancel' : 'pointerup', label, press);
      if (scenario === 'native') f.send('click', label, {...press, detail: 1, isTrusted: true});
      if (scenario === 'stale') f.shell.open({pageId});
      if (scenario === 'detached') details.isConnected = false;
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.deepEqual(clicks, scenario === 'tap' ? [true] : scenario === 'native' ? [false] : [], scenario);
      assert.ok(f.send('click', label, {...mouse, pointerId: 1, isTrusted: true}).defaultPrevented);
    }
  }
  for (const [pageId, kind] of [['combat.details', 'loot'], ['ledger.progress', 'comparison'],
    ['loot','worked'], ['combat','explanation']]) {
    const {f, label, press, clicks} = disclosureFixture(pageId, kind);
    f.send('pointerdown', label, press);
    f.send('pointerup', label, press);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(clicks, []);
  }
});

test('SQL disclosure replay requires a live mounted owner on the current page', async () => {
  for (const scenario of ['unmounted', 'pointer-owned', 'foreign-page', 'hidden-owner', 'replaced']) {
    const {f, owner, details, label, clicks, press, suspend, setInput} = disclosureFixture('combat', 'modern');
    f.send('pointerdown', label, press);
    f.send('pointerup', label, press);
    if (scenario === 'unmounted') suspend();
    if (scenario === 'pointer-owned') setInput('pointer');
    if (scenario === 'foreign-page') f.menu.dataset.menuPage = 'ledger.progress';
    if (scenario === 'hidden-owner') owner.hidden = true;
    if (scenario === 'replaced') details.nextElementSibling = undefined;
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(clicks, [], scenario);
    assert.equal(details.open, true, scenario);
  }
});

test('field harvest admits only the active mounted Run control and replays it once', async () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../src/game.js'), 'utf8');
  const start = source.indexOf('  function fieldHarvestRunInput(');
  const end = source.indexOf('\n  }', start);
  let input;
  const f = fixture({workspaceInput: entry => input?.(entry)});
  f.shell.open({pageId: 'field.harvest'});
  f.button.matches = () => false;
  f.button.isConnected = true;
  const entry = f.shell.current();
  const editor = {};
  const workbenches = new Map([[editor, {run: f.button}]]);
  const surface = f.menu;
  surface.isConnected = true;
  surface.parentElement = f.host;
  const contains = surface.contains.bind(surface);
  surface.contains = target => target === editor || contains(target);
  const closest = f.button.closest.bind(f.button);
  f.button.closest = selector => selector === '.legacy-sql-workbench' ? editor : closest(selector);
  const question = {step: 'turn'};
  const active = {pageId: entry.pageId, question, runMount: {slot: f.host, surface}};
  const env = {
    shopQuestionWorkspace: active, Q: question, registeredHost: f.document,
    currentMenuEntry: value => value?.instanceId === entry.instanceId,
    shopActivityContact: () => true, nativeWorkbenchBySlot: workbenches
  };
  input = vm.runInNewContext(source.slice(start, end + 4) + '\nfieldHarvestRunInput', env);
  const clicks = [];
  f.button.addEventListener('click', event => {
    if (event.detail === 0) clicks.push(MenuInput.isTouchReplay(event));
  });
  const press = {...touch, pointerId: 0};
  const late = {...mouse, pointerId: 1, isTrusted: true};
  const tap = () => {
    f.send('pointerdown', f.button, press);
    f.send('pointerup', f.button, press);
  };
  tap();
  assert.ok(f.send('click', f.button, late).defaultPrevented);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.ok(f.send('click', f.button, late).defaultPrevented);
  assert.deepEqual(clicks, [true]);

  for (const change of [
    () => { f.button.disabled = true; },
    () => { workbenches.set(editor, {run: f.picker}); },
    () => { env.Q = {step: 'turn'}; },
    () => { surface.parentElement = f.preview; },
    () => { env.shopQuestionWorkspace = {...active}; }
  ]) {
    tap();
    change();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(clicks, [true]);
    f.button.disabled = false;
    workbenches.set(editor, {run: f.button});
    env.Q = question;
    surface.parentElement = f.host;
    env.shopQuestionWorkspace = active;
  }
});

test('an activity touch replay excludes WebKit’s delayed mouse click with a different pointer id', async () => {
  let valid = true;
  const f = fixture({activityTouch: (entry, target) => valid && entry.pageId === 'bag' && target === f.button});
  f.button.matches = () => false;
  const hits = [];
  f.button.addEventListener('click', event => hits.push(MenuInput.isTouchReplay(event)));
  f.send('pointerdown', f.button, {...touch, pointerId: 0});
  f.send('pointerup', f.button, {...touch, pointerId: 0});
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.deepEqual(hits, [true]);
  const late = f.send('click', f.button, {...mouse, pointerId: 1, detail: 1, isTrusted: true});
  assert.ok(late.defaultPrevented);
  assert.deepEqual(hits, [true]);
  f.send('pointerdown', f.button, {...touch, pointerId: 0});
  f.send('pointerup', f.button, {...touch, pointerId: 0});
  valid = false;
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.deepEqual(hits, [true]);
  f.dispose();
});

test('deferred touch activation yields to native click and drops drag or cancelled taps', async () => {
  const f = fixture();
  let count = 0;
  f.button.addEventListener('click', () => count++);
  f.send('pointerdown', f.button, touch);
  f.send('pointerup', f.button, touch);
  f.send('click', f.button, touch);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(count, 1);
  for (const type of ['pointercancel', 'pointermove']) {
    f.send('pointerdown', f.button, touch);
    f.send(type, f.button, {...touch, clientX: 20});
    f.send('pointerup', f.button, touch);
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  assert.equal(count, 1);
  f.dispose();
});

test('a retargeted touch press in the gap cannot focus or activate a menu control', async () => {
  const f = fixture();
  let clicks = 0;
  f.button.addEventListener('click', () => clicks++);
  f.button.getBoundingClientRect = () => ({left: 5.5, right: 105.5, top: 0, bottom: 60});
  const gap = {...touch, clientX: 5};
  assert.ok(f.send('pointerdown', f.button, gap).defaultPrevented);
  assert.ok(!f.send('pointermove', f.button, touch).defaultPrevented);
  f.send('pointerup', f.button, {...touch, clientX: 6});
  assert.ok(f.send('mousedown', f.button, {clientX: 6}).defaultPrevented);
  assert.ok(f.send('click', f.button, touch).defaultPrevented);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(clicks, 0);
  assert.ok(!f.send('click', f.button, {detail: 0}).defaultPrevented);
  assert.equal(clicks, 1);
});

test('a captured release at the outer boundary cannot activate the pressed control', async () => {
  const f = fixture();
  let clicks = 0;
  f.button.addEventListener('click', () => clicks++);
  f.button.getBoundingClientRect = () => ({left: 0, right: 10.5, top: 0, bottom: 60});
  for (const pointer of [touch, mouse]) {
    f.send('pointerdown', f.button, {...pointer, clientX: 9});
    f.send('pointerup', f.button, {...pointer, clientX: 10.5});
    assert.ok(f.send('click', f.button, pointer).defaultPrevented);
  }
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(clicks, 0);
  f.send('pointerdown', f.button, {...touch, clientX: 9});
  f.send('pointerup', f.button, {...touch, clientX: 10});
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(clicks, 1);
});

test('a valid touch focuses its launcher before native activation captures it', () => {
  const f = fixture();
  let launcher;
  f.button.addEventListener('click', () => { launcher = f.document.activeElement; });
  f.send('pointerdown', f.button, touch);
  assert.equal(f.document.activeElement, undefined);
  f.send('pointerup', f.button, touch);
  f.send('click', f.button, touch);
  assert.equal(launcher, f.button);
});

test('touch recovery focuses the launcher and a delayed press preserves restored focus', async () => {
  const f = fixture();
  let launcher;
  f.button.addEventListener('click', () => {
    launcher = f.document.activeElement;
    f.shell.close();
    f.document.activeElement = f.legacy;
  });
  f.send('pointerdown', f.button, touch);
  f.send('pointerup', f.button, touch);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(launcher, f.button);
  assert.ok(f.send('mousedown', f.legacy).defaultPrevented);
  assert.equal(f.document.activeElement, f.legacy);
  f.send('pointerdown', f.legacy, mouse);
  assert.ok(!f.send('mousedown', f.legacy).defaultPrevented);
});

test('exam radio touch replay requires the live page and the original enabled option', async () => {
  const f = fixture();
  f.shell.open({pageId: 'ledger.exams.practice'});
  const page = node(f.host, ['[data-menu-page]'], {menuPage: 'ledger.exams.practice'});
  page.parentElement = f.host;
  const radio = node(page, ['input']);
  Object.assign(radio, {name: 'round-1', value: 'option-a', isConnected: true,
    matches: selector => selector === 'input.menu-ui-single-select-radio[type="radio"]',
    getAttribute: () => null,
    click: () => f.send('click', radio, {detail: 0, isTrusted: false})});
  const replayed = [];
  radio.addEventListener('click', event => replayed.push(MenuInput.isTouchReplay(event)));
  async function tap(afterRelease = () => {}) {
    const touch = {pointerId: 7, pointerType: 'touch'};
    f.send('pointerdown', radio, touch);
    f.send('pointerup', radio, touch);
    afterRelease();
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  await tap();
  await tap(() => { radio.value = 'option-b'; });
  await tap(() => { radio.disabled = true; });
  radio.disabled = false;
  await tap(() => f.shell.open({pageId: 'bag'}));
  assert.deepEqual(replayed, [true]);
  f.dispose();
});
