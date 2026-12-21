const assert = require('node:assert/strict');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const CapitalPoker = require('../src/capital_poker');
const CharacterWorlds = require('../src/character_worlds');
const Reset = require('../src/progression_reset');
const legacyFlat = require('./fixtures/progression-reset/legacy-v6.json');
const legacyV9 = require('./fixtures/progression-reset/legacy-v9.json');

const convert = input => Reset.convert(input, { targetEra: 1 });
const freeze = value => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};
const emptyRoster = [null, null, null, null, null];

function v9Fixture() {
  const account = structuredClone(legacyV9);
  account.capitalPoker = CapitalPoker.enter(account.capitalPoker, new Date(2026, 11, 5, 12),
    '1:world-b-main', 'Bee', 1000, 2040);
  account.capitalPoker.run.hand = { open: true, acting: 0 };
  return account;
}

for (const version of [6, 7, 8]) {
  test('v' + version + ' moves the legacy household to world one and restores exactly the taught SQL concepts', () => {
    const input = freeze({ ...structuredClone(legacyFlat), v: version });
    const out = convert(input);
    assert.equal(out.ok, true);
    assert.equal(out.converted, true);
    assert.deepEqual(out.source, {
      version, era: null, layout: 'single-world', revision: 8, savedAt: input.at, selectedWorld: 0,
    });
    assert.deepEqual(out.account.progressionReset, { v: 1, sourceVersion: version, sourceRevision: 8 });
    assert.deepEqual(out.warnings, [{ code: 'legacy-single-world' }]);
    assert.deepEqual(out.worlds[0].removedSlots, [{ index: 1, uid: null }, { index: 3, uid: null }]);
    const { account } = out;
    const [world, second, third] = account.worlds;
    assert.equal(account.world, 0);
    assert.equal(account.rev, input.rev);
    assert.equal(account.at, input.at);
    assert.deepEqual(account.settings, input.settings);
    assert.deepEqual(account.otherAccountRecord, input.otherAccountRecord);
    assert.equal(Object.hasOwn(account, 'slots'), false);
    assert.equal(Object.hasOwn(account, 'homes'), false);
    assert.deepEqual(world.homes, input.homes);
    assert.equal(world.estateVersion, 1, 'the runtime legacy estate cleanup cannot erase the preserved household');
    assert.equal(world.landmarkSurvey, 2, 'the original survey can still be inferred from the removed slot');
    for (const key of ['codex', 'paid', 'djp', 'wv']) assert.deepEqual(world[key], input[key], key);
    assert.deepEqual(world.cmds, { intro: 2, c103: 2, c104: 1, c106: 1 });
    assert.deepEqual(world.learning, {
      v: 1, rev: 1, introduced: { select: true, sort: true, limit: true, arithmetic: true, alias: true, 'relation-alias': true },
      evidence: {}, ready: {}, recent: [],
    });
    const Calendar = require('../src/world_calendar');
    assert.deepEqual(second, { ...CharacterWorlds.freshWorld(), calendar: Calendar.fresh(0x9e3779b2) });
    assert.deepEqual(third, { ...CharacterWorlds.freshWorld(), calendar: Calendar.fresh(0x9e3779b3) });
    assert.deepEqual(convert(JSON.stringify(input)), out);
    assert.deepEqual(world.calendar, CharacterWorlds.normalize(input).worlds[0].calendar);
    for (const household of account.worlds) {
      assert.equal(household.cur, -1);
      assert.equal(household.main, -1);
      assert.deepEqual(household.slots, emptyRoster);
    }
  });
}

test('v9 preview and conversion keep every household in its original world and close only active links', () => {
  const input = freeze(v9Fixture());
  const preview = Reset.inspect(input);
  assert.deepEqual(preview.source, {
    version: 9, era: null, layout: 'three-world', revision: 47, savedAt: input.at, selectedWorld: 2,
  });
  assert.deepEqual(preview.counts, {
    worlds: 3, characters: 4, homes: 3, sharedMounts: 2, personalCorpses: 1, personalLootCorpses: 1,
    ridersReleased: 1, tamingCancelled: 1, ownershipReleased: 3, pursuitsCleared: 1, tournamentCancelled: 1,
  });
  assert.deepEqual(preview.worlds.map(world => world.removedSlots), [
    [{ index: 1, uid: 'world-a-support' }, { index: 2, uid: 'world-a-main' }],
    [{ index: 4, uid: 'world-b-main' }],
    [{ index: 1, uid: 'world-c-main' }],
  ]);
  assert.equal(preview.worlds[1].tournamentCancelled, 1);
  assert.deepEqual(preview.warnings, [{ code: 'tournament-cancelled' }]);

  const { account, converted, ...receipt } = convert(input);
  assert.deepEqual(receipt, preview);
  assert.equal(converted, true);
  assert.equal(account.v, 10);
  assert.equal(account.era, 1);
  assert.equal(account.world, 2);
  assert.equal(account.rev, 47);
  assert.deepEqual(account.progressionReset, { v: 1, sourceVersion: 9, sourceRevision: 47 });
  assert.deepEqual(account.capitalPoker, { ...input.capitalPoker, run: null });
  assert.deepEqual(account.capitalPoker.results, input.capitalPoker.results);
  assert.deepEqual(account.settings, input.settings);
  assert.deepEqual(account.accountExtra, input.accountExtra);
  assert.deepEqual(account.worlds.map(world => [world.id, world.homes[0].id, world.farm.gold]), [
    ['household-a', 'home-a', 702],
    ['household-b', 'home-b', 98],
    ['household-c', 'home-c', 343],
  ]);

  for (const [index, world] of account.worlds.entries()) {
    const original = input.worlds[index];
    for (const key of ['atlas', 'wv', 'codex', 'paid', 'djp', 'unknownWorld']) assert.deepEqual(world[key], original[key], key);
    assert.equal(world.cur, -1);
    assert.equal(world.main, -1);
    assert.deepEqual(world.slots, emptyRoster);
    assert.equal(world.homes[0].chest[0].id, original.homes[0].chest[0].id);
  }

  const [world, second, third] = account.worlds;
  const original = input.worlds[0];
  const originalHome = original.homes[0];
  const { pieces } = originalHome.furnishings;
  const [shelf, mug, unlocked] = structuredClone(pieces);
  delete shelf.owner;
  delete mug.owner;
  assert.deepEqual(world.homes, [{ ...originalHome, furnishings: { v: 1, pieces: [shelf, mug, unlocked] } }]);
  assert.deepEqual(world.householdRecovery, [{ id: 'recovery-a', payload: original.householdRecovery[0].payload }]);
  const { pursuit, ...unrelatedAdventurer } = original.adventurers.people[0];
  assert.deepEqual(world.adventurers, {
    ...original.adventurers, people: [unrelatedAdventurer, original.adventurers.people[1]],
  });
  const { attempt, ...sighting } = original.farm.sightings.hart;
  assert.deepEqual(world.farm, {
    ...original.farm,
    stable: { ...original.farm.stable, animals: { 'horse-23': { ...original.farm.stable.animals['horse-23'], rider: null } } },
    sightings: { hart: sighting },
  });
  assert.deepEqual(second.homes, input.worlds[1].homes);
  assert.deepEqual(second.farm, input.worlds[1].farm);
  assert.deepEqual(third.homes, input.worlds[2].homes);
  assert.deepEqual(third.farm, input.worlds[2].farm);
  assert.match(JSON.stringify(account), /"carer":"world-a-main"/);
  for (const id of ['private-a', 'equipped-a', 'personal-drop']) assert.equal(JSON.stringify(account).includes(id), false);

  const mirror = original.slots[2].learningSnapshot;
  assert.equal(world.learning.rev, mirror.rev + 1);
  for (const key of ['evidence', 'ready', 'recent', 'legacyNotes']) assert.deepEqual(world.learning[key], mirror[key], key);
  assert.deepEqual(world.cmds, { c106: 1, intro: 2, c207: 1, c103: 2 });
  assert.equal(world.learning.introduced.null, true);
  assert.equal(world.learning.introduced.limit, undefined, 'old readiness alone does not backfill an introduction');
  assert.equal(second.learning.introduced.sort, undefined, 'the canonical world wins a tied mirror revision');
  assert.equal(third.learning.introduced.join, true);
  assert.deepEqual(preview.preserved.worlds.map(world => world.learning), [
    { source: 'slot', worldIndex: 0, slotIndex: 2, revision: 8 },
    { source: 'world', worldIndex: 1, revision: 11 },
    { source: 'slot', worldIndex: 2, slotIndex: 1, revision: 4 },
  ]);
  assert.deepEqual(preview.preserved.examMastery, { source: 'slot', worldIndex: 1, slotIndex: 4, revision: 17 });
  assert.deepEqual(account.examMastery, input.worlds[1].slots[4].examMasterySnapshot);
  assert.deepEqual(input.worlds[0].homes[0].furnishings.pieces, pieces);
  assert.equal(input.worlds[0].farm.stable.animals['horse-23'].rider, 'world-a-main');
});

test('conversion is deterministic for JSON and frozen snapshots and the second conversion retains new characters', () => {
  const fixture = freeze(v9Fixture());
  const first = convert(fixture);
  assert.deepEqual(convert(JSON.stringify(fixture)), first);
  assert.deepEqual(convert(runInNewContext('(' + JSON.stringify(fixture) + ')')), first);

  const again = convert(freeze(first.account));
  assert.equal(again.converted, false);
  assert.deepEqual(again.account, first.account);
  assert.equal(again.counts.characters, 0);
  assert.equal(again.counts.tournamentCancelled, 0);

  const input = structuredClone(again.account);
  input.worlds[2].slots[3] = { uid: 'new-actor', progression: { era: 1, xp: 14 }, name: 'Cleo', gold: 5 };
  input.worlds[2].main = input.worlds[2].cur = 3;
  input.worlds[2].farm.stable.animals['horse-2'].rider = 'new-actor';
  input.rev++;
  const current = convert(freeze(input));
  assert.equal(current.ok, true);
  assert.equal(current.converted, false);
  assert.deepEqual(current.account, input);
  assert.equal(current.counts.ridersReleased, 0);
  current.account.worlds[2].slots[3].gold++;
  assert.equal(input.worlds[2].slots[3].gold, 5);
});

test('only an explicitly empty roster can be converted as an empty legacy save', () => {
  const world = () => ({ ...CharacterWorlds.freshWorld() });
  const empty = { v: 9, world: 0, worlds: [world(), world(), world()] };
  const converted = convert(empty);
  assert.equal(converted.ok, true);
  assert.equal(converted.counts.characters, 0);
  assert.deepEqual(converted.account.worlds, empty.worlds);

  const fresh = { ...empty, v: 10, era: 1 };
  assert.deepEqual(convert(fresh).account, fresh, 'a fresh v10 account does not require a legacy reset marker');
});

test('invalid versions, malformed account layouts, and mixed-era rosters receive a refusal', () => {
  const fixture = v9Fixture();
  const current = convert(fixture).account;
  const tests = [
    ['{x', 'invalid-snapshot', '$'],
    ['{"v":9,"elsewhere":1e999}', 'invalid-snapshot', '$'],
    [null, 'invalid-snapshot', '$'],
    [[9], 'invalid-snapshot', '$'],
    [{ v: 5 }, 'unsupported-version', 'v'],
    [{ v: 11 }, 'unsupported-version', 'v'],
    [{ v: 8 }, 'invalid-world', '$.slots'],
    [{ v: 8, slots: emptyRoster, worlds: [] }, 'invalid-layout', 'worlds'],
    [{ ...fixture, slots: emptyRoster }, 'invalid-layout', 'worlds'],
    [{ ...fixture, worlds: fixture.worlds.slice(0, 2) }, 'invalid-layout', 'worlds'],
    [{ ...fixture, world: 3 }, 'invalid-layout', 'world'],
    [{ ...fixture, rev: -1 }, 'invalid-revision', 'rev'],
    [{ ...fixture, at: 'now' }, 'invalid-time', 'at'],
    [{ ...fixture, worlds: [fixture.worlds[0], null, fixture.worlds[2]] }, 'invalid-world', 'worlds.1.slots'],
    [{ ...fixture, worlds: [fixture.worlds[0], { slots: [] }, fixture.worlds[2]] }, 'invalid-world', 'worlds.1.slots'],
    [{ ...current, era: 2 }, 'unsupported-era', 'era'],
    [{ ...current, progressionReset: { v: 2 } }, 'invalid-reset-marker', 'progressionReset'],
    [{ ...current, worlds: fixture.worlds }, 'mixed-era-slot', 'worlds.0.slots.1.progression'],
    [{ ...legacyFlat, slots: [null, null, null, null, 7] }, 'invalid-world', '$.slots.4'],
    [{ ...legacyFlat, slots: [null, null, null, null, {}] }, 'invalid-world', '$.slots.4'],
    [{ ...legacyFlat, slots: [null, null, null, null, { uid: 'old', learningSnapshot: { v: 2 } }] },
      'invalid-learning', 'worlds.0.learning'],
    [{ ...legacyFlat, examMastery: { rev: 'invalid' } }, 'invalid-exam-mastery', 'examMastery'],
  ];
  for (const [input, reason, field] of tests) {
    const refusal = { ok: false, version: 1, reason, field };
    assert.deepEqual(Reset.inspect(input), refusal);
    assert.deepEqual(convert(input), refusal);
  }
  for (const options of [undefined, null, {}, { targetEra: 2 }, { targetEra: '1' }]) {
    assert.deepEqual(Reset.convert(fixture, options), {
      ok: false, version: 1, reason: 'unsupported-target-era', field: 'targetEra',
    });
  }
});

test('non-data properties and cycles are rejected without invoking getters', () => {
  const cyclic = { ...legacyFlat };
  cyclic.accountExtra = cyclic;
  assert.equal(convert(cyclic).reason, 'invalid-snapshot');
  const withGetter = { ...legacyFlat };
  Object.defineProperty(withGetter, 'settings', { enumerable: true, get: () => assert.fail('save getter was called') });
  assert.equal(convert(withGetter).reason, 'invalid-snapshot');
  const sparse = { ...legacyFlat, slots: Array(5) };
  assert.equal(convert(sparse).reason, 'invalid-snapshot');
  const clean = JSON.parse(JSON.stringify(legacyFlat).replace('"otherAccountRecord"', '"__proto__"'));
  const output = convert(clean);
  assert.equal(output.ok, true);
  assert.equal(Object.hasOwn(output.account, '__proto__'), true);
  assert.deepEqual(output.account.__proto__, { flag: true });
  assert.equal(Object.getPrototypeOf(output.account), Object.prototype);
});
