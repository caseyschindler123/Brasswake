'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Rewards = require('../src/advancement_rewards');

test('experience matches the danger and profession bands, with capped modifiers', () => {
  assert.equal(Rewards.killXP(90), 98);
  assert.equal(Rewards.killXP(1), 1);
  assert.equal(Rewards.killXP(NaN), 0);
  assert.equal(Rewards.storyXP(8), 600);
  assert.equal(Rewards.professionXP('crop', 8), 180);
  assert.equal(Rewards.professionXP('tame', 8), 825);
  assert.equal(Rewards.professionXP('unrecognized', 8), 0);
  const equippedAndRested = Rewards.boost({rawLearn: 60, studyUntil: 500, restUntil: 500, now: 100});
  assert.equal(equippedAndRested.total, .125);
  assert.equal(Rewards.award(98, equippedAndRested.total), 110);
  assert.equal(Rewards.boost({studyUntil: 100, restUntil: 99, now: 100}).total, 0);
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
