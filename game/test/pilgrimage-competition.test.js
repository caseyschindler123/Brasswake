const test = require('node:test');
const assert = require('node:assert/strict');
const Competition = require('../src/pilgrimage_competition');
const Fight = require('../src/pilgrimage_competition_fight');
const Grounds = require('../src/pilgrimage_competition_grounds');
const Live = require('../src/live_combat');
const Clock = require('../src/world_calendar');
const Dojo = require('../src/dojo');

const at = (day, phase = 'day', offset = 0) => ({ elapsedMs: Clock.phaseStart(day, phase) + offset });
const context = (region = 1, calendar = at(1), overrides = {}) =>
  ({ region, calendar, main: true, openingLesson: true, accepted: true, entrantId: 'main', worldId: 0, ...overrides });

function household(calendar) {
  return { personal: Competition.normalize(), shared: Competition.normalizeWorld(), calendar, titlesGranted: 0 };
}
function commit(house, ctx, result, award) {
  assert.equal(Competition.readyBell(house.personal, ctx), true);
  return settle(house, ctx, Competition.ticket(house.personal, ctx), result, award);
}
function settle(house, ctx, ticket, result, award, write = () => {}, owner = () => Competition.identity(house.personal, ctx)) {
  return Competition.settle({ ticket, owner, result, award, write,
    draft: () => structuredClone(house), state: draft => draft, install: draft => Object.assign(house, draft) });
}

test('every seasonal daylight boundary decides registration and a missed winter meeting rolls to spring', () => {
  for (let year = 0; year < 3; year++) for (let season = 0; season < 4; season++) {
    const start = year * 40 + season * 10;
    for (const day of [1, 4, 7]) {
      const date = start + day;
      assert.equal(Competition.meeting(at(date, 'day', -1)).open, false);
      assert.equal(Competition.meeting(at(date)).open, true);
      assert.equal(Competition.meeting(at(date, 'day', 1)).open, true);
      assert.equal(Competition.meeting(at(date, 'dusk', -1)).eligible, true);
      assert.equal(Competition.meeting(at(date, 'dusk')).open, false);
      assert.equal(Competition.meeting(at(date, 'dusk', 1)).open, false);
      assert.equal(Competition.meeting(at(date), date).eligible, false);
      assert.equal(Competition.meeting(at(date + 1)).open, false);
    }
  }
  const { next, untilMs } = Competition.meeting(at(37, 'dusk'));
  assert.deepEqual([next.year, next.season, next.day], [2, 'spring', 2]);
  assert.equal(untilMs, Clock.phaseStart(41, 'day') - Clock.phaseStart(37, 'dusk'));
});

test('eligibility keeps support, award, resume, prerequisites and timing in priority order', () => {
  const h = household(at(1)), { personal } = h;
  const board = (r, calendar = at(1), overrides) => Competition.board(personal, context(r, calendar, overrides));
  assert.equal(board(1, at(1), { main: false, openingLesson: false }).status, 'support');
  assert.equal(board(8, at(1), { openingLesson: false, accepted: false }).status, 'lesson');
  assert.equal(board(8, at(1), { accepted: false }).status, 'invitation');
  assert.equal(board(8).status, 'qualification');
  assert.equal(board(1, at(1, 'dusk')).status, 'closed');
  assert.equal(Competition.enter(personal, context(1, at(1, 'dusk'))), false);
  assert.equal(Competition.enter(personal, context()), true);
  assert.equal(board(1, at(3, 'night'), { accepted: false }).status, 'resume');
  assert.equal(board(2).status, 'elsewhere');
  assert.equal(board(1, at(1), { entrantId: 'support' }).status, 'support');
  assert.equal(Competition.enter(personal, context(2)), false);
  const before = structuredClone(personal);
  assert.ok(Competition.exhibition(1));
  assert.deepEqual(personal, before);
  for (let round = 0; round < 3; round++) assert.equal(commit(h, context(), 'win').ok, true);
  assert.equal(Competition.markCount(h.personal), 1);
  assert.equal(Competition.board(h.personal, context()).status, 'award');
  assert.equal(Competition.board(h.personal, context(2)).status, 'eligible');
  assert.equal(Competition.finishAward(h.personal, context()), true);
  assert.equal(Competition.finishAward(h.personal, context()), false);
  assert.equal(Competition.board(h.personal, context()).status, 'complete');
});

test('a saved bell, failed write, tie and replay all preserve the appropriate round', () => {
  const h = household(at(1)), ctx = context();
  Competition.enter(h.personal, ctx);
  const fighter = Competition.slate(h.personal).opponent.id;
  assert.equal(Competition.noteAppearance(h.personal, ctx, fighter), true);
  Competition.readyBell(h.personal, ctx);
  const ticket = Competition.ticket(h.personal, ctx);
  h.personal = Competition.normalize(JSON.parse(JSON.stringify(h.personal)));
  assert.equal(Competition.noteAppearance(h.personal, ctx, fighter), false);
  assert.deepEqual(Competition.ticket(h.personal, ctx), ticket);
  assert.equal(settle(h, ctx, ticket, 'win', null, () => { throw new Error('storage failed'); }).reason, 'write');
  assert.equal(Competition.slate(h.personal).round, 0);
  assert.equal(settle(h, ctx, ticket, 'tie').ok, true);
  assert.equal(Competition.slate(h.personal).round, 0);
  assert.equal(Competition.slate(h.personal).opponent.id, fighter);
  assert.equal(settle(h, ctx, ticket, 'win').reason, 'stale');
  assert.equal(commit(h, ctx, 'win').ok, true);
  assert.equal(Competition.slate(h.personal).round, 1);
  assert.equal(settle(h, ctx, ticket, 'loss').reason, 'stale');
});

test('cross-date settlement holds the venue for that date and rotates the next draw', () => {
  for (const result of ['loss', 'yield', 'withdraw']) {
    const h = household(at(1)), ctx = context();
    Competition.enter(h.personal, ctx);
    const first = Competition.slate(h.personal).opponent.id;
    h.calendar = at(4, 'dusk');
    if (result === 'withdraw') {
      assert.equal(Competition.withdraw(h.personal, context(2, h.calendar), h.shared), false);
      assert.equal(Competition.withdraw(h.personal, context(2, h.calendar, { confirm: true }), h.shared), true);
    } else assert.equal(commit(h, context(1, h.calendar), result).ok, true);
    const blocked = Competition.board(h.personal, context(1, at(4)));
    assert.equal(blocked.status, 'settlement');
    assert.equal(blocked.meeting.next.absoluteDay, 7);
    assert.equal(blocked.latest.day, 4);
    assert.equal(blocked.latest.opponentId, first);
    assert.equal(Competition.remind(h.personal, context(1, at(4))), true);
    assert.equal(Competition.board(h.personal, context(2, at(7, 'dusk'))).reminder.meeting.next.absoluteDay, 11);
    assert.equal(Competition.enter(h.personal, context(1, at(7))), true);
    assert.notEqual(Competition.slate(h.personal).opponent.id, first);
  }
});

test('title requires the earned seven marks and records the award once with the advancement', () => {
  const h = household(at(4));
  const qualification = context(8, h.calendar);
  assert.equal(Competition.enter(h.personal, qualification), false);
  for (let region = 1; region <= 8; region++) {
    const ctx = context(region, h.calendar);
    assert.equal(Competition.enter(h.personal, ctx), true);
    if (region === 8) {
      const { bracket, order } = Competition.slate(h.personal);
      assert.equal(order.length, 1);
      assert.equal(bracket.rounds[2][0][1], 'Winner of Ashby and Vane');
    }
    for (let round = 0; round < 3; round++) {
      if (round < 2) {
        assert.equal(commit(h, ctx, 'win').event.kind, 'bout');
        if (region === 8 && round === 1) assert.equal(Competition.slate(h.personal).order.length, 3);
        continue;
      }
      Competition.readyBell(h.personal, ctx);
      const stamp = Competition.ticket(h.personal, ctx);
      const award = (draft, event) => {
        assert.equal(event.characterId, ctx.entrantId);
        assert.equal(event.kind, region === 8 ? 'title' : 'mark');
        draft.titlesGranted++;
      };
      assert.equal(settle(h, ctx, stamp, 'win', award, () => { throw new Error('storage failed'); }).ok, false);
      assert.equal(h.titlesGranted, region - 1);
      assert.equal(settle(h, ctx, stamp, 'win', award, undefined,
        () => ({ ...stamp.owner, worldId: 1 })).reason, 'stale');
      assert.equal(settle(h, ctx, stamp, 'win', award).ok, true);
      assert.equal(h.titlesGranted, region);
      assert.equal(settle(h, ctx, stamp, 'win', award).reason, 'stale');
    }
  }
  assert.equal(Competition.markCount(h.personal), 7);
  assert.equal(Competition.nextVenue(h.personal), null);
  assert.deepEqual(h.shared.titles.main, h.personal.title);
  assert.deepEqual(Competition.normalizeWorld(JSON.parse(JSON.stringify(h.shared))), h.shared);
  assert.deepEqual(Competition.normalize(JSON.parse(JSON.stringify(h.personal))), h.personal);
});

test('legacy paid brackets refund once and preserve old achievements without new marks', () => {
  for (let region = 1; region <= 8; region++) {
    const actor = { v: 8, name: 'Merchant', gold: 240, dj: { 1: { ranked: true } }, boss: { 1: 100 }, won: 200 };
    assert.ok(Dojo.enterBracket(actor, region, () => .5));
    actor.djb.round = 3;
    const paid = structuredClone(actor);
    const migrated = Competition.normalize(null, paid);
    assert.equal(Competition.applyLegacyRefund(migrated, paid), Dojo.bracketFee(region));
    assert.equal(paid.gold, 240);
    assert.equal(Competition.applyLegacyRefund(Competition.normalize(migrated, paid), paid), 0);
    assert.equal(migrated.legacy.bracket.round, 3);
    assert.deepEqual(migrated.legacy.marks, { 1: 100 });
    assert.equal(migrated.legacy.title, 200);
    assert.equal(Competition.markCount(migrated), 0);
    assert.equal(migrated.title, null);
    for (const invalidate of [
      a => { a.djb.out = 1; }, a => { a.djb.round = 4; }, a => { delete a.v; },
      a => { a.djb.wins[1][0][0] = 7; }, a => { a.djb.wins[0][0][2] = 0; },
      a => { a.djb.wins[3][0][1] = 14; }
    ]) {
      const ambiguous = structuredClone(actor);
      invalidate(ambiguous);
      const output = Competition.normalize(null, ambiguous);
      assert.equal(Competition.applyLegacyRefund(output, ambiguous), 0);
      assert.deepEqual(output.legacy.bracket, ambiguous.djb);
    }
  }
});

test('each ground has a complete lap, clear starts and a route around cover', () => {
  for (let region = 1; region <= 8; region++) {
    const anchor = [75, 76];
    const free = (x, y) => x > 50 && y > 45 && x < 100 && y < 90;
    const pitch = Grounds.findField(region, anchor, { free, approach: (x, y) => x === 75 && y === 76, limit: 5 });
    assert.ok(pitch);
    assert.equal(Grounds.blocked(pitch, ...pitch.gate), true);
    assert.equal(Grounds.blocked(pitch, ...pitch.starts[0]), false);
    assert.equal(Grounds.blocked(pitch, ...pitch.starts[1]), false);
    for (const corner of pitch.corners) assert.equal(Grounds.blocked(pitch, ...corner), false);
    const blocked = (x, y) => Grounds.blocked(pitch, x, y);
    const a = pitch.starts[0], b = pitch.starts[1];
    assert.ok(Live.pathStep(a, b, blocked, { range: 0, diagonals: true }));
    let tile = a;
    for (const corner of [...pitch.corners, a]) {
      let turns = 0;
      while (tile[0] !== corner[0] || tile[1] !== corner[1]) {
        assert.ok(turns++ < 30);
        tile = Live.pathStep(tile, corner, blocked, { range: 0, diagonals: true });
        assert.ok(tile);
      }
    }
    for (const cover of pitch.covers) assert.equal(Grounds.opaque(pitch, ...cover), true);
    const practice = Grounds.field(region, [10, 10], 'practice');
    assert.equal(practice.covers.length, 0);
    assert.equal(practice.tiers, 0);
  }
});

test('an exhibition advances both fighters, remains still when paused and finishes without a clock jump', () => {
  for (let region = 1; region <= 8; region++) {
    const field = Grounds.field(region, [0, 0]);
    const fighters = [Competition.exhibition(region, 0), Competition.exhibition(region, 1)];
    const match = Fight.watch(fighters, field.starts);
    const blocked = (x, y) => Grounds.blocked(field, x, y);
    const facts = { blocked, paused: true, clearSight: (...points) =>
      Live.clearLine(...points, (x, y) => Grounds.opaque(field, x, y)) };
    Fight.stepWatch(match, 5, field, facts);
    assert.equal(match.actors[0].combat.tactics, undefined);
    let moved = 0, hits = 0;
    facts.paused = false;
    facts.moved = (_, amount) => moved += amount;
    facts.hit = () => hits++;
    for (let frame = 0; frame < 4_800 && !match.result; frame++) Fight.stepWatch(match, 1 / 30, field, facts);
    assert.ok(moved > 1);
    assert.ok(hits > 2);
    assert.ok(match.result, 'Exhibition should finish at venue ' + region);
    assert.equal(match.flights.length, 0);
  }
});

test('bout resources and absence of optional mutable fields survive temporary rest and consumption', () => {
  const actor = { hp: 26, mana: 0, stamina: 5, bandages: 2, healingRecovery: { remaining: 2 } };
  const resources = Fight.snapshotResources(actor);
  Fight.rest(actor, { hp: 50, mana: 30, stamina: 40 });
  actor.bandages--;
  actor.tonics = 1;
  actor.prepared = { extra: true };
  Fight.restore(actor, resources);
  assert.deepEqual(actor, resources);
  assert.equal(Fight.result(0, 0), 'tie');
  assert.equal(Fight.result(1, 0), 'win');
  assert.equal(Fight.result(0, 1), 'loss');
  assert.equal(Fight.result(20, 0, true), 'tie');
  assert.equal(Fight.result(20, 20, true), 'yield');
});

test('the live adapter uses visible movement, pauses a windup and leaves room for evasion', () => {
  const field = Grounds.field(1, [0, 0]);
  const [actor] = Fight.watch([Competition.exhibition(1)], field.starts).actors;
  let hits = 0, misses = 0, steps = 0, visible = true;
  const facts = {
    center: field.center, target: [actor.x + 1, actor.y], targetHp: 80,
    blocked: (x, y) => Grounds.blocked(field, x, y), clearSight: () => visible,
    hit: () => hits++, miss: () => misses++,
    launch: () => assert.fail('A swordsman must use contact attacks.'), move: () => steps++
  };
  Fight.stepLive(.1, actor, facts);
  assert.ok(actor.combat.windup > 1);
  const windup = actor.combat.windup;
  Fight.stepLive(20, actor, { ...facts, paused: true });
  assert.equal(actor.combat.windup, windup);
  facts.target = [actor.x + 1, actor.y + 2];
  Fight.stepLive(windup, actor, facts);
  assert.equal(hits, 0);
  assert.equal(misses, 1);
  assert.equal(actor.combat.round, 1);
  assert.deepEqual(actor.combat.tactics.lastSeen, facts.target);
  visible = false;
  facts.target = [10,9];
  Fight.stepLive(.3, actor, facts);
  assert.deepEqual(actor.combat.tactics.lastSeen, [actor.x + 1, actor.y + 2]);
  assert.ok(steps > 0);
});

test('a guarded style telegraphs a defensive interval after a committed strike', () => {
  const p = Grounds.field(4, [0, 0]);
  const [actor] = Fight.watch([Competition.exhibition(4)], p.starts).actors;
  const facts = { center: p.center, target: [actor.x + 1, actor.y], targetHp: 80,
    blocked: (x, y) => Grounds.blocked(p, x, y), clearSight: () => true,
    hit: () => {}, move: () => {} };
  Fight.stepLive(.1, actor, facts);
  assert.ok(actor.combat.windup);
  assert.equal(actor.combat.guard, false);
  Fight.stepLive(actor.combat.windup, actor, facts);
  Fight.stepLive(.1, actor, facts);
  assert.equal(actor.combat.guard, true);
  assert.equal(actor.combat.windup, 0);
});
