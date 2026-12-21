'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Rewards = require('../src/advancement_rewards');

test('experience matches the danger and profession bands, with capped modifiers', () => {
  assert.equal(Rewards.killXP(90), 98);
  assert.equal(Rewards.killXP(1), 1);
  assert.equal(Rewards.killXP(NaN), 0);
  assert.equal(Rewards.storyXP(8), 600);
  assert.equal(Rewards.professionXP('crop', 8), 240);
  assert.equal(Rewards.professionXP('tame', 8), 825);
  assert.equal(Rewards.professionXP('unrecognized', 8), 0);
  const equippedAndRested = Rewards.boost({rawLearn: 60, studyUntil: 500, restUntil: 500, now: 100});
  assert.equal(equippedAndRested.total, .125);
  assert.equal(Rewards.award(98, equippedAndRested.total), 110);
  assert.equal(Rewards.boost({studyUntil: 100, restUntil: 99, now: 100}).total, 0);
});

test('each level tome has a finite guarantee with source-specific receipt deduplication', () => {
  let state;
  for (const [cap, expected] of [[50, 240], [55, 360], [60, 480], [65, 600]]) {
    assert.deepEqual(Rewards.guaranteeView(state, cap), {target:cap+5, required:expected, minutes:0, ready:false});
    const source = cap % 10 === 0 ? 'combat' : 'profession';
    const step = source === 'combat' ? 12 : 24;
    for (let minutes = step; minutes <= expected; minutes += step) {
      const receipt = {source, circle:8, serial:cap*100+minutes};
      assert.equal(Rewards.creditGuarantee(state, cap, {...receipt, circle:7}), state);
      assert.equal(Rewards.creditGuarantee(state, cap, {...receipt, serial:NaN}), state);
      state = Rewards.creditGuarantee(state, cap, receipt);
      state = JSON.parse(JSON.stringify(state));
      assert.equal(Rewards.creditGuarantee(state, cap, receipt), state);
      assert.equal(Rewards.guaranteeView(state, cap).minutes, minutes);
      assert.equal(Rewards.guaranteeView(state, cap).ready, minutes === expected);
    }
    assert.equal(Rewards.creditGuarantee(state, cap+5, {source, circle:8, serial:cap*100+step}), state);
  }
  assert.equal(Rewards.guaranteeView(state, 70), null);
});

test('outcome pacing changes new activity awards at their intended levels only', () => {
  assert.equal(Rewards.pacedXP(100, 31, 'kill'), 100);
  assert.equal(Rewards.pacedXP(100, 32, 'kill'), 66);
  assert.equal(Rewards.pacedXP(100, 45, 'kill'), 72);
  assert.deepEqual([50,55,60,65,70].map(level=>Rewards.pacedXP(100,level,'kill')), [14,15,15,17,100]);
  assert.equal(Rewards.pacedXP(100, 9, 'profession','field'), 100);
  assert.equal(Rewards.pacedXP(100, 10, 'profession','field',1), 100);
  assert.equal(Rewards.pacedXP(100, 10, 'profession','field',2), 145);
  assert.equal(Rewards.pacedXP(100, 10, 'profession','crop',1), 150);
  assert.equal(Rewards.pacedXP(100, 10, 'profession','nursery'), 100);
  assert.deepEqual([50,55,60,65].map(level=>Rewards.pacedXP(100,level,'profession','craft')), [42,44,46,45]);
  assert.equal(Rewards.pacedXP(100, 65, 'profession','career'), 100);
});

test('rare categories use stable mutually exclusive bands even when Circle locks apply', () => {
  assert.equal(Rewards.roll('combat', 2, .01), null);
  assert.equal(Rewards.roll('combat', 3, .01), 'retrain');
  assert.equal(Rewards.roll('combat', 5, .09), 'combined');
  assert.equal(Rewards.roll('combat', 7, .105), 'mastery');
  assert.equal(Rewards.roll('combat', 7, .113), null);
  assert.equal(Rewards.roll('combat', 8, .113), 'level');
  assert.equal(Rewards.roll('profession', 8, .226), 'level');
  assert.equal(Rewards.roll('profession', 8, .24), null);
});

test('item metadata keeps the target across transfers and equip checks ignore workmanship', () => {
  const scroll = Rewards.item('mastery', {id: 'i1', tier: 3, skill: 'swords', skillName: 'Swordsmanship'});
  assert.deepEqual(scroll.advancement, {kind: 'mastery', tier: 3, cap: 115, skill: 'swords'});
  assert.equal(scroll.value, 36000);
  assert.equal(Rewards.item('mastery', {id: 'i1'}), null);
  assert.equal(Rewards.item('level', {id: 'i2', tier: 4}).advancement.cap, 70);
  assert.equal(Rewards.equipLevel({slot: 'weapon', tier: 6, rarity: 'common', quality: 1}), 20);
  assert.equal(Rewards.equipLevel({slot: 'weapon', tier: 6, rarity: 'legendary', quality: 5}), 20);
  assert.equal(Rewards.equipLevel({slot: 'tool', tier: 8}), 1);
});
