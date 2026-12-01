'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { makeCharacter } = require('./engine.cjs');
const { scenarios, reactionSeconds, runPull } = require('./pack-scenarios.cjs');

const brackwater = scenarios.find(route => route.key === 'brackwater-keeper');
const camp = scenarios.find(route => route.key === 'brackwater-camp');
const policy = { profile: 'injured', response: 'fight', seed: 1729, trace: true };
function save(discipline = 'swords', skill = 40) {
  const state = makeCharacter({ discipline, skill, kit: 'bare' });
  state.tonics = 3;
  return { state, elapsedSeconds: 0 };
}

test('a live add notices the player later and both foes attack the same resources', () => {
  const character = save();
  const original = structuredClone(character);
  const one = runPull(character, brackwater, { ...policy, extra: false });
  const two = runPull(character, brackwater, { ...policy, extra: true });
  const add = two.incoming[brackwater.add.id];
  const main = two.incoming[brackwater.primary.id];
  assert.equal(main.chasedAt, 0);
  assert(add.chasedAt > 2 && add.chasedAt < 2.5);
  assert.deepEqual(two.events.filter(event => event.activeSeconds < add.chasedAt),
    one.events.filter(event => event.activeSeconds < add.chasedAt));
  assert(two.overlapSeconds > 10 && main.overlapAttacks > 0 && add.overlapAttacks > 0);
  assert(main.damage > 0 && add.damage > 0);
  assert.equal(main.damage + add.damage, two.damageTaken);
  assert.equal(two.status, 'death');
  assert.equal(two.state.hp, 0);
  assert.deepEqual(character, original);
  assert.deepEqual(runPull(character, brackwater, { ...policy, extra: true }), two);
});

test('SQL reading time never advances either creature or the player action cooldown', () => {
  const character = save('magery');
  const timed = runPull(character, brackwater, { ...policy, extra: true });
  const instant = runPull(character, brackwater, { ...policy, extra: true, questionSeconds: 0 });
  assert(timed.queries > 0);
  assert.equal(timed.sqlSeconds, timed.queries * 20);
  assert.equal(instant.sqlSeconds, 0);
  assert.deepEqual(timed.incoming, instant.incoming);
  assert.equal(timed.damageTaken, instant.damageTaken);
  assert.equal(timed.activeSeconds, instant.activeSeconds);
  const eventsWithoutReading = events => events.map(({ sqlSeconds, ...event }) => event);
  assert.deepEqual(eventsWithoutReading(timed.events), eventsWithoutReading(instant.events));
});

test('the surviving pursuer retains its existing life after the primary falls', () => {
  const result = runPull(save('swords', 60), camp, { ...policy, extra: true, profile: 'prepared' });
  assert.equal(result.status, 'win');
  assert.deepEqual(result.falls.map(fall => fall.id), [camp.primary.id, camp.add.id]);
  const add = result.incoming[camp.add.id];
  assert(add.chasedAt < result.falls[0].activeSeconds);
  assert(result.events.some(event => event.type === 'action' && event.foeId === camp.add.id));
  assert.equal(result.events.filter(event => event.type === 'chase' && event.foeId === camp.add.id).length, 1);
});

test('running leaves a live pair through native return or the entrance sill', () => {
  const character = save();
  const retreat = runPull(character, brackwater, { ...policy, extra: true, response: 'retreat' });
  assert.equal(retreat.status, 'escape');
  assert.equal(retreat.retreatAt, reactionSeconds.retreat);
  assert(retreat.state.hp > 0 && retreat.falls.length === 0 && retreat.overlapSeconds > 0);
  assert(Object.values(retreat.incoming).every(foe => foe.returnedAt > retreat.retreatAt));
  assert(!retreat.events.some(event => event.type === 'action' && event.activeSeconds >= retreat.retreatAt));

  const stairs = runPull(character, camp, { ...policy, extra: true, response: 'retreat' });
  assert.equal(stairs.status, 'escape');
  assert.equal(stairs.exit, camp.exit);
  assert.equal(stairs.events.at(-1).type, 'exit');
});

test('goblin-first prioritizes the goblin only after notice, using the same live keeper', () => {
  const character = save('magery', 58);
  const common = { ...policy, extra: true, opening: 'normal', profile: 'woundedAccurate' };
  const keeperFirst = runPull(character, brackwater, common);
  const goblinFirst = runPull(character, brackwater, { ...common, focus: 'add' });
  assert.equal(goblinFirst.openingRange, 4);
  const notice = goblinFirst.incoming[brackwater.add.id].chasedAt;
  assert(notice > 0);
  const beforeNotice = result => result.events.filter(event => event.activeSeconds < notice);
  assert.deepEqual(beforeNotice(keeperFirst), beforeNotice(goblinFirst));
  const attackAfterNotice = result => result.events.find(event => event.type === 'action'
    && event.activeSeconds >= notice && event.action.startsWith('basic.'));
  assert.equal(attackAfterNotice(keeperFirst)?.foeId, brackwater.primary.id);
  assert.equal(attackAfterNotice(goblinFirst)?.foeId, brackwater.add.id);
});

test('melee closes a fractional-tile gap to re-engage the keeper after killing the goblin', () => {
  const result = runPull(save('swords', 60), brackwater, { ...policy, profile: 'prepared', extra: true, focus: 'add' });
  assert.equal(result.status, 'win');
  assert.deepEqual(result.falls.map(foe => foe.id), [brackwater.add.id, brackwater.primary.id]);
  assert(result.events.some(event => event.type === 'action' && event.foeId === brackwater.primary.id
    && event.activeSeconds > result.falls[0].activeSeconds));
});

test('the third authored patrol joins during movement while both original enemies still chase', () => {
  const options = { ...policy, extra: true, response: 'retreat', fullRetreat: true };
  const clear = runPull(save(), brackwater, options);
  const crossed = runPull(save(), brackwater, { ...options, crossingPatrol: true });
  const third = crossed.incoming[brackwater.third.id];
  assert(third.chasedAt > crossed.retreatAt);
  assert.equal(crossed.peakPursuers, 3);
  assert([brackwater.primary, brackwater.add].every(enemy => crossed.incoming[enemy.id].returnedAt > third.chasedAt));
  const beforeNotice = result => result.events.filter(event => event.activeSeconds < third.chasedAt);
  assert.deepEqual(beforeNotice(clear), beforeNotice(crossed));
  assert.equal(clear.exit, brackwater.exit);
  assert.equal(crossed.exit, brackwater.exit);
});
