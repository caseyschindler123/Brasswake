const test = require('node:test');
const assert = require('node:assert/strict');
const Clock = require('../src/world_calendar');
const Weather = require('../src/world_weather');
const Worlds = require('../src/character_worlds');
const Transitions = require('../src/world_transitions');
const Transaction = require('../src/world_transaction');

const minutes = amount => amount * Clock.MINUTE;
const day = (index, offset = 0) => index * Clock.DAY + minutes(offset);

test('spring morning, midnight and year derive from one integer timeline', () => {
  const start = Clock.fresh(50);
  assert.deepEqual(Clock.snapshot(), Clock.snapshot(start));
  assert.equal(Clock.snapshot(start).phase, 'dawn');
  assert.equal(Clock.snapshot({ elapsedMs: day(40) - 1 }).season, 'winter');
  assert.deepEqual(Clock.snapshot({ elapsedMs: day(40) }), {
    elapsedMs: day(40), absoluteDay: 40, year: 2, day: 1, season: 'spring',
    phase: 'night', fraction: 0, minuteOfDay: 0, sleepDebtMs: 0, lastSleepDay: null
  });
  const afterCampaign = Clock.snapshot({ elapsedMs: start.elapsedMs + minutes(70 * 60) });
  assert.deepEqual([afterCampaign.year, afterCampaign.season, afterCampaign.day], [2, 'spring', 7]);
});

test('phase starts are exact and daily light stays centered near noon', () => {
  for (let date = 0; date < 80; date++) {
    for (const [phase, previous] of [['dawn', 'night'], ['day', 'dawn'], ['dusk', 'day'], ['night', 'dusk']]) {
      const at = Clock.phaseStart(date, phase);
      assert.equal(Clock.snapshot({ elapsedMs: at }).phase, phase);
      assert.equal(Clock.snapshot({ elapsedMs: at - 1 }).phase, previous);
      assert.equal(Clock.nextPhase({ elapsedMs: at - 1 }, phase), at);
      assert.equal(Clock.nextPhase({ elapsedMs: at }, phase), Clock.phaseStart(date + 1, phase));
    }
    const noon = day(date, 45);
    assert.equal(Clock.snapshot({ elapsedMs: noon }).minuteOfDay, 720);
    assert.equal(Clock.snapshot({ elapsedMs: noon }).phase, 'day');
  }
});

test('sleep advances the calendar only and shares departure day and debt after normalization', () => {
  const account = Worlds.fresh(), world = account.worlds[0], state = world.calendar;
  state.elapsedMs = day(39, 50);
  const preview = Clock.sleepPreview(state, 'dawn');
  assert.equal(preview.ok, true);
  assert.equal(preview.wake.year, 2);
  assert.equal(state.elapsedMs, day(39, 50));
  assert.equal(Clock.sleepCommit(state, preview), true);
  const restored = Worlds.normalize(JSON.parse(JSON.stringify(account)));
  const calendar = restored.worlds[0].calendar;
  assert.equal(calendar.sleepDebtMs, Math.max(minutes(45), preview.skipMs));
  assert.equal(calendar.lastSleepDay, 39);
  assert.equal(calendar.elapsedMs, preview.wake.elapsedMs);
  assert.equal(Clock.sleepPreview(calendar, 'dusk').ok, false);
  Clock.advance(calendar, minutes(60), 0);
  assert.equal(Clock.sleepPreview(calendar, 'dusk').ok, false);
  Clock.advance(calendar, calendar.sleepDebtMs, calendar.sleepDebtMs);
  assert.equal(Clock.sleepPreview(calendar, 'dusk').ok, true);
  assert.equal(Clock.sleepPreview(restored.worlds[1].calendar, 'dusk').ok, true);

  const sameDay = Clock.fresh(0);
  const dawn = Clock.snapshot(sameDay);
  assert.equal(Clock.sleepCommit(sameDay, Clock.sleepPreview(sameDay, 'day')), true);
  assert.equal(sameDay.lastSleepDay, dawn.absoluteDay);
  assert.equal(Clock.sleepPreview(sameDay, 'dusk').ok, false);
});

test('legacy world introduces one clock while preserving slots, household and spent receipts', () => {
  const legacy = { v: 10, era: 1, worlds: [{ cur: 0, slots: [{ uid: 'old', claims: { first: true } }],
    paid: { workshop: 1 }, farm: { v: 1, time: 69000, gold: 45 }, fishingWater: { '10,10': 99999999 } }] };
  const original = JSON.stringify(legacy);
  const restored = Worlds.normalize(legacy);
  const world = restored.worlds[0];
  assert.equal(JSON.stringify(legacy), original);
  assert.deepEqual(world.slots[0], legacy.worlds[0].slots[0]);
  assert.equal(world.farm.time, 69000);
  assert.equal(world.farm.gold, 45);
  assert.deepEqual(world.fishingWater, legacy.worlds[0].fishingWater);
  assert.deepEqual(world.paid, { workshop: 1 });
  assert.deepEqual(Clock.snapshot(world.calendar), Clock.snapshot());
  assert.equal(Worlds.normalize(legacy).worlds[0].calendar.seed, world.calendar.seed);
  assert.deepEqual(Worlds.normalize(JSON.parse(JSON.stringify(restored))).worlds[0].calendar, world.calendar);
});

test('regional forecasts replay from the world seed and Tallyport has one short winter snow', () => {
  const calendar = Clock.fresh(16460);
  for (let year = 0; year < 5; year++) {
    const from = day(year * 40), to = day((year + 1) * 40);
    const events = Weather.eventsBetween(calendar, 1, from, to);
    const snow = events.filter(event => event.kind === 'snow');
    assert.equal(snow.length, 1);
    const [event] = snow;
    const winter = Clock.snapshot({ elapsedMs: event.atMs });
    assert.equal(winter.season, 'winter');
    assert.equal(winter.year, year + 1);
    assert.equal(Weather.at({ ...calendar, elapsedMs: event.atMs }, 1).kind, 'snow');
    assert.equal(Weather.at({ ...calendar, elapsedMs: event.atMs }, 1).intensity, 0.24);
    assert.equal(Weather.at({ ...calendar, elapsedMs: event.thawMs - 1 }, 1).accumulation, 0.24);
    assert.equal(Weather.at({ ...calendar, elapsedMs: event.thawMs }, 1).accumulation, 0);
    assert.deepEqual(events, Weather.eventsBetween(JSON.parse(JSON.stringify(calendar)), 1, from, to));
  }
  assert.notDeepEqual(Weather.eventsBetween(calendar, 1, 0, day(40)),
    Weather.eventsBetween(Clock.fresh(7271), 1, 0, day(40)));
});

test('environmental events stage in order and failed transactions restore the retry opportunity', () => {
  let world = { calendar: Clock.fresh(1), farm: { gold: 55 }, cargo: [] };
  const copy = structuredClone(world), from = world.calendar.elapsedMs, to = from + minutes(50);
  const provider = () => [{ id: 'thaw', atMs: to }, { id: 'freeze', atMs: from + 1 }, { id: 'freeze', atMs: from + 1 }];
  const events = Transitions.between(world, from, to, [provider]);
  assert.deepEqual(events.map(e => e.id), ['freeze', 'thaw']);
  const owner = { world, slot: 0 };
  const terms = { price: 12 };
  const ticket = Transaction.prepare(owner, terms, 'sleep');
  terms.price = 0;
  const commit = (write, current = owner) => Transaction.commit({
    ticket, owner: () => current, draft: () => structuredClone(world),
    stage: draft => Transitions.stage(draft, events, (w,e) => {
      assert.equal(w.calendar.elapsedMs, e.atMs);
      w.cargo.push(e.id);
    }),
    write: w => { assert.equal(ticket.terms.price, 12); write(w); },
    install: w => { world = w; }
  });
  assert.deepEqual(commit(() => { throw Error('rejected write'); }), { ok: false, reason: 'write' });
  assert.deepEqual(structuredClone(world), copy);
  assert.deepEqual(commit(() => assert.fail('wrote for a stale slot'), { world, slot: 1 }), { ok: false, reason: 'stale' });
  assert.deepEqual(commit(() => {}), { ok: true });
  assert.equal(world.farm.gold, 55);
  assert.deepEqual(world.cargo, ['freeze', 'thaw']);
  assert.deepEqual(Transitions.between(world, from, to, [provider]), []);
});

test('confirming an old sleep choice cannot rewind play after its wake time has passed', () => {
  const state = Clock.fresh(17);
  const stale = Clock.sleepPreview(state, 'day');
  assert.equal(stale.ok, true);
  Clock.advance(state, Clock.DAY);
  assert.ok(state.elapsedMs > stale.wake.elapsedMs);
  const current = structuredClone(state);
  assert.equal(Clock.sleepCommit(state, stale), false);
  assert.deepEqual(state, current);
  const fresh = Clock.sleepPreview(state, 'day');
  assert.equal(fresh.ok, true);
  assert.equal(Clock.sleepCommit(state, fresh), true);
  assert.equal(state.elapsedMs, fresh.wake.elapsedMs);
  assert.equal(state.revision, current.revision + 1);
});
