'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Saves = require('../src/progression_snapshots');

test('two dirty descendants of the same acknowledged snapshot require explicit selection', () => {
  const base = { id: 'verified-base-1', json: 'saved' };
  const left = { id: 'local-device-2', json: 'spent one item' };
  const right = { id: 'remote-device-2', json: 'sent item to alt' };
  assert.equal(Saves.transition({ local: left, remote: right, baseId: base.id }), 'conflict');
  assert.equal(Saves.transition({ local: left, remote: base, baseId: base.id }), 'upload');
  assert.equal(Saves.transition({ local: base, remote: Saves.descendant(right, base), baseId: base.id }), 'download');
  assert.equal(Saves.transition({ local: right, remote: right, baseId: base.id }), 'same');
  assert.equal(Saves.transition({ local: left, remote: null, baseId: base.id }), 'conflict');
});

test('a writer that verified before a racing sibling still detects divergence on its next read', () => {
  const base = { id: 'shared-base-01', json: 'before' };
  const left = Saves.descendant({ id: 'saved-device-a', json: 'claimed on A' }, base);
  const right = Saves.descendant({ id: 'saved-device-b', json: 'claimed on B' }, base);
  let cloudHead = base;
  const aRead = cloudHead;
  const bRead = cloudHead;
  const retained = new Map();
  retained.set(left.id, left); cloudHead = left;
  assert.equal(cloudHead.id,left.id);
  retained.set(right.id, right); cloudHead = right;
  assert.equal(cloudHead.id,right.id);
  assert.equal(aRead.id,bRead.id);
  assert.equal(Saves.transition({local: left, remote: cloudHead, baseId:left.id}), 'conflict');
  assert.deepEqual([retained.get(left.id).json, retained.get(right.id).json], ['claimed on A','claimed on B']);
});

test('only progression-era accounts enter the current snapshot reader',()=>{
  assert.equal(Saves.accountFrom({v:9,worlds:[]}),null);
  assert.equal(Saves.accountFrom({v:10,era:0}),null);
  assert.equal(Saves.accountFrom({v:10,era:1,worlds:[]}),null);
});
