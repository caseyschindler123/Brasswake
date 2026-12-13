const { test } = require('node:test');
const assert = require('node:assert/strict');
const Trials = require('../src/slice_trials');
const Battle = require('../src/battle_rules');
const Equipment = require('../src/equipment_rules');
const Dungeons = require('../src/dungeons');

test('story keepers and ranked masters share the regional opposition ladder', () => {
  for (const [i, rating] of [50,60,68,76,83,89,95,97].entries()) {
    const region = i + 1;
    const dungeon = Dungeons.get(region);
    const floor = Dungeons.build(region, dungeon.storyFloor);
    const keeper = floor.entities.find(e => e.storyKeeper);
    assert.equal(keeper.species, dungeon.keeper);
    const opponent = Dungeons.combatProfile(keeper);
    const trial = Trials.profile(region, 'keeper');
    assert.equal(opponent.sql, region);
    assert.equal(opponent.trial ?? null, trial);
    assert.equal(trial?.opposed ?? null, rating);
    assert.equal(opponent.fixedHealth, trial.health);
    const config = Dungeons.encounter(keeper, () => assert.fail('Specified trial health should be used'));
    assert.deepEqual(config.foe, {hp:trial.health, max:trial.health, diff:rating, swings:opponent.role === 'caster' ? 3 : 2});
    assert.equal(config.drole, opponent.role);
    assert.deepEqual(config.opponent, opponent);
    assert.equal(Trials.profile(region, 'dojo').opposed, rating);
  }
});

test('ranked advancement is personal and prior Council winners keep their qualification', () => {
  const state = { boss: Object.fromEntries([1,2,3,4,5,6,7].map(r => [r, 1])), dj: { 1:{ champ:true, master:1 } } };
  assert.equal(Trials.rankAvailable(state,1),true);
  assert.equal(Trials.rankAvailable(state,2),false);
  assert.equal(Trials.councilRequirement(state),'dojo');
  assert.equal(Trials.councilRequirement({dj:{8:{ranked:true}}}),'marks');
  for (let region = 1; region <= 8; region++) {
    assert.equal(Trials.rankAvailable(state,region),true);
    state.dj[region]={ranked:true};
  }
  assert.equal(Trials.councilRequirement(state),null);
  assert.equal(Trials.councilRequirement({boss:{...state.boss,8:1}}),null);
  assert.equal(Trials.rankAvailable(state,9),false);
});

test('the two endgame guards close below their combat bounds', () => {
  for (const [kind, bound] of [['dojo',85],['examiner',45]]) {
    const trial = Trials.profile(8,kind);
    assert.equal(Trials.guardHolds(0,trial),true);
    assert.equal(Trials.guardHolds(undefined,trial),true);
    assert.equal(Trials.guardHolds(bound,trial),true);
    assert.equal(Trials.guardHolds(bound+.1,trial),false);
    assert.equal(Trials.guardHolds(bound,Trials.profile(7,kind)),false);
  }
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

test('a ranked resource snapshot retains an active field healing timer when one exists', () => {
  const healingRecovery={remaining:2,total:5,discipline:'support'};
  const state={hp:23,mana:5,stamina:14,prepared:2,bandages:3,tonics:1,healingRecovery};
  const before=Trials.boutResources(state);
  state.healingRecovery={remaining:5,total:5,discipline:'support'};
  Object.assign(state,before);
  assert.deepEqual(state.healingRecovery,healingRecovery);
});
