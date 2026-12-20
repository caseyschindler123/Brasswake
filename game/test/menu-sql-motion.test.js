'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/menu_sql_workbench.js'), 'utf8');
const motionSource = source.replace('return { create, touchInput', 'return { enterScroll, exitScroll, interruptScroll, touchInput');

test('the SQL highlighter treats each Assist slot as one escaped field without changing SQL tokens', () => {
  const sql = require('../src/sqled');
  const draft = "SELECT ⟦columns⟧ FROM ⟦table⟧ WHERE ⟦a < b⟧";
  assert.deepEqual(sql.hl(draft).match(/<span class="s-gap">.*?<\/span>/g), [
    '<span class="s-gap">⟦columns⟧</span>', '<span class="s-gap">⟦table⟧</span>',
    '<span class="s-gap">⟦a &lt; b⟧</span>'
  ]);
  assert.equal(sql.tokens(draft).some(([kind]) => kind === 'gap'), false);
  assert.doesNotMatch(sql.hl("SELECT '⟦table⟧'"), /s-gap/);
});

function fixture() {
  const jobs = [];
  const doc = new EventTarget();
  const win = doc.defaultView = new EventTarget();
  const preference = Object.assign(new EventTarget(), { matches: false });
  const pendingTimers = new Map();
  let timerId = 0;
  win.matchMedia = () => preference;
  win.visualViewport = new EventTarget();
  win.setTimeout = callback => {
    pendingTimers.set(++timerId, callback);
    return timerId;
  };
  win.clearTimeout = id => pendingTimers.delete(id);
  const layers = new Set();
  doc.body = { append: layer => layers.add(layer) };
  doc.createElement = tag => Object.assign(new EventTarget(), {
    tag, dataset: {}, style: {},
    children: [],
    append(child) { this.children.push(child); },
    setAttribute(name, value) { this[name] = value; },
    remove() { layers.delete(this); }
  });
  const createSurface = () => ({
    ownerDocument: doc, hidden: false, isConnected: true, classList: Object.assign(new Set(), {
      remove(value) { this.delete(value); }
    }),
    closest(selector) { return selector.includes('[hidden]') ? (this.hidden ? this : null) : this.surface; },
    getBoundingClientRect: () => ({ left: 4, top: 10, width: 382, height: 688 })
  });
  const surface = createSurface();
  const query = () => Object.assign(createSurface(), { surface });
  const motion = vm.runInNewContext(motionSource + '\nMenuSqlWorkbench', {
    SqlEd: {}, QueryFeedback: {}, queueMicrotask: callback => jobs.push(callback)
  });
  return {
    ...motion, doc, win, layers, preference, query, surface, pendingTimers,
    flush() { while (jobs.length) jobs.shift()(); },
    outcome() { return layers.values().next().value?.dataset.scrollMotion; }
  };
}

test('the live writer reveals once and ignores same-session repaint and resume', () => {
  const f = fixture();
  const key = {};
  const first = f.query();
  f.enterScroll(first, key);
  f.flush();
  assert.equal(f.outcome(), 'open');
  assert.equal(f.surface.classList.has('sql-scroll-opening'), true);
  first.isConnected = false;
  const replacement = f.query();
  f.enterScroll(replacement, key);
  f.flush();
  assert.equal(f.layers.size, 0);
  assert.equal(f.surface.classList.has('sql-scroll-opening'), false);
  f.interruptScroll(replacement);
  f.enterScroll(replacement, key, false);
  f.flush();
  assert.equal(f.layers.size, 0);
});

test('settled success and miss stay decorative and release their layers', () => {
  for (const result of ['success', 'partial', 'wrong', 'cancel']) {
    const f = fixture();
    const root = f.query();
    f.enterScroll(root, {});
    f.flush();
    f.exitScroll(root, result);
    assert.equal(f.outcome(), result);
    assert.equal(f.surface.classList.has('sql-scroll-opening'), false);
    const [layer] = f.layers;
    assert.equal(layer.inert, true);
    assert.equal(layer['aria-hidden'], 'true');
    assert.deepEqual(layer.children.map(edge => edge.children.map(stone => stone.tag)),
      [['i', 'i', 'i'], ['i', 'i', 'i']]);
    f.exitScroll(root, 'cancel');
    assert.equal(f.outcome(), result);
    layer.dispatchEvent(new Event('animationend'));
    assert.equal(f.layers.size, 0);
    assert.equal(f.pendingTimers.size, 0);
  }
});

test('switching writers does not flash or replay and an old root cannot close the new entry', () => {
  const f = fixture();
  const old = f.query(), replacement = f.query();
  f.enterScroll(old, {});
  f.flush();
  f.exitScroll(old, 'cancel');
  old.isConnected = false;
  f.enterScroll(replacement, {});
  f.exitScroll(old, 'wrong');
  f.flush();
  assert.equal(f.layers.size, 0);
  f.exitScroll(replacement, 'success');
  assert.equal(f.outcome(), 'success');
  f.flush();
  replacement.isConnected = false;
  f.enterScroll(f.query(), {});
  f.flush();
  assert.equal(f.outcome(), 'open');
});

test('input, viewport changes, reduced motion and timer fallback clean up synchronously', () => {
  for (const event of ['input', 'rotation', 'viewport', 'preference', 'timer']) {
    const f = fixture();
    f.enterScroll(f.query(), {});
    f.flush();
    assert.equal(f.outcome(), 'open');
    if (event === 'input') {
      const pointer = new Event('pointerdown', {cancelable: true});
      f.doc.dispatchEvent(pointer);
      assert.equal(pointer.defaultPrevented, false);
    }
    if (event === 'rotation') f.win.dispatchEvent(new Event('resize'));
    if (event === 'viewport') f.win.visualViewport.dispatchEvent(new Event('scroll'));
    if (event === 'preference') f.preference.dispatchEvent(new Event('change'));
    if (event === 'timer') f.pendingTimers.values().next().value();
    assert.equal(f.layers.size, 0, event);
    assert.equal(f.surface.classList.has('sql-scroll-opening'), false, event);
    assert.equal(f.pendingTimers.size, 0, event);
  }
  const f = fixture();
  f.preference.matches = true;
  const root = f.query();
  f.enterScroll(root, {});
  f.flush();
  f.exitScroll(root, 'wrong');
  assert.equal(f.layers.size, 0);
  assert.equal(f.surface.classList.size, 0);
});
