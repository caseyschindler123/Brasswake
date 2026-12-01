'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sqlBench } = require('./sql-bench.cjs');
const { earnedCharacters } = require('./earned-characters.cjs');

test('SQL evidence covers each battle circle and the live repair and assistance paths', async () => {
  const { circles, profiles } = await sqlBench();
  assert.deepEqual(circles.map(c => c.circle), Array.from({ length: 11 }, (_, i) => i));
  for (const c of circles) {
    for (const name of ['wrong', 'partial', 'close', 'correct']) {
      assert.equal(c.observed[name].grade, name, 'Circle ' + c.circle);
      assert.ok(c.observed[name].sql);
    }
    assert.equal(c.observed.correct.quality, 1);
    assert.equal(c.observed.wrong.quality, 0);
  }
  for (const key of ['repaired', 'repairFailed']) {
    assert.equal(profiles[key].submissions, 2);
    assert.equal(profiles[key].commits, 1);
    assert.equal(profiles[key].repairs, 1);
  }
  assert.equal(profiles.repaired.grade, 'correct');
  assert.equal(profiles.repairFailed.grade, 'wrong');
  assert.equal(profiles.hint.attackPower, 1);
  assert.equal(profiles.hint.selfPower, .6);
  assert.equal(profiles.shape.attackPower, .6);
  assert.equal(profiles.shown.attackPower, .05);
  assert.equal(profiles.shown.selfPower, 0);
  assert.equal(profiles.shown.boostPower, 0);
});

test('earned snapshots preserve each equipped item, recorded resources and isolated copies', () => {
  const [warrior, mage] = earnedCharacters();
  for (const { discipline, source, character } of [warrior, mage]) {
    assert.match(source.reportSha256, /^[a-f0-9]{64}$/);
    for (const [slot, id] of Object.entries(character.eq)) {
      assert.equal(character.inv.find(it => it.id === id)?.slot, slot);
    }
    assert.equal(character.sk[discipline], 70);
    assert.equal(character.inv.find(it => it.id === character.eq.weapon).w, discipline);
  }
  assert.equal(mage.character.bandages, 0);
  assert.equal(mage.character.mana, 12);
  assert.equal(warrior.character.bandages, 4);
  mage.character.inv.length = 0;
  assert.equal(earnedCharacters()[1].character.inv.length, 10);
});
