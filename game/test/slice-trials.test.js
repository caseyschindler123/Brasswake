const { test } = require('node:test');
const assert = require('node:assert/strict');
const Trials = require('../src/slice_trials');
const Battle = require('../src/battle_rules');
const Equipment = require('../src/equipment_rules');
const Dungeons = require('../src/dungeons');

test('the native local story keepers have opposed profiles at their authored locations', () => {
  for (const [region, rating] of [[1, 50], [2, 60], [3, null]]) {
    const dungeon = Dungeons.get(region);
    const floor = Dungeons.build(region, dungeon.storyFloor);
    const keeper = floor.entities.find(e => e.storyKeeper);
    assert.equal(keeper.species, dungeon.keeper);
    const opponent = Dungeons.combatProfile(keeper);
    const trial = Trials.profile(region, 'keeper');
    assert.equal(opponent.sql, region);
    assert.equal(opponent.trial ?? null, trial);
    assert.equal(trial?.opposed ?? null, rating);
    if (!trial) continue;
    assert.equal(opponent.fixedHealth, trial.health);
    const config = Dungeons.encounter(keeper, () => assert.fail('Specified trial health should be used'));
    assert.deepEqual(config.foe, {hp:trial.health, max:trial.health, diff:rating, swings:region === 1 ? 2 : 3});
    assert.equal(config.drole, opponent.role);
    assert.deepEqual(config.opponent, opponent);
    assert.equal(Dungeons.combatProfile({...keeper, storyKeeper: false}).trial, undefined);
    assert.equal(Trials.profile(region, 'dojo').opposed, rating);
    const deepBoss = Dungeons.build(region, 3).entities.find(e => e.deepBoss);
    assert.equal(Dungeons.combatProfile(deepBoss).trial, undefined);
  }
  assert.equal(Trials.profile(3, 'dojo'), null);
});

test('all four disciplines can deal damage below the recommendation and benefit from skill and gear', () => {
  for (const region of [1, 2]) for (const matchup of ['keeper', 'dojo']) {
    const profile = Trials.profile(region, matchup);
    for (const [skillId, weapon] of Object.entries(Battle.WEAPONS)) {
      function expectedDamage(skill, stats, queryPower = 1) {
        const {accuracy, power} = Trials.attack(skill, profile);
        return Equipment.attack({
          weapon: {w: skillId, stats}, skillId, skill, accuracy, queryPower,
          range: weapon.dmg, swings: weapon.swings, physicalFactor: power,
        }).expectedDamage;
      }
      const lower = profile.opposed - 15;
      const at = expectedDamage(profile.opposed, {});
      assert.ok(expectedDamage(lower, {}) > 0);
      assert.ok(at > expectedDamage(lower, {}));
      assert.ok(expectedDamage(profile.opposed - 10, {}) < expectedDamage(profile.opposed - 2, {}) * .6);
      assert.ok(expectedDamage(profile.opposed, {dmg:20, precision:8}) > at);
      assert.ok(expectedDamage(profile.opposed, {}, .55) < at);
      assert.equal(expectedDamage(profile.opposed, {}, 0), 0);
    }
    assert.ok(Trials.enemyAccuracy(profile.opposed - 10, profile) > Trials.enemyAccuracy(profile.opposed, profile));
    assert.ok(Trials.enemyDamage(profile.opposed + 10, profile) < Trials.enemyDamage(profile.opposed, profile));
  }
});

test('a ranked bout resource snapshot restores supplies without writing gold or progression', () => {
  const state = {hp:23, mana:5, stamina:14, prepared:2, bandages:3, tonics:1, gold:72, sk:{archery:40}};
  const before = Trials.boutResources(state);
  Object.assign(state, {hp:0, mana:0, prepared:0, bandages:0, tonics:0});
  assert.deepEqual({...state, ...before}, {...state, hp:23, mana:5, prepared:2, bandages:3, tonics:1});
  assert.deepEqual(Object.keys(before).sort(), ['bandages','hp','mana','prepared','stamina','tonics']);
});
