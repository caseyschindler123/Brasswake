const assert = require('node:assert/strict');
const {test} = require('node:test');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const C = require('../src/character_levels');
const Rewards = require('../src/advancement_rewards');
const approved = require('./fixtures/character-levels/approved-table.json');
const overlap = require('./fixtures/character-levels/level-46-overlap.json');

const hero = (path = 'warrior') => ({uid: 'character-A', ...C.newProgression(path)});
test('warrior bow training replaces sword points only for a new warrior who chose it',()=>{
  const blade=hero(),bow={uid:blade.uid,...C.newProgression('warrior','archery')};
  assert.deepEqual(bow.sk,{archery:40,healing:30});
  assert.deepEqual(blade.sk,{swords:40,healing:30});
  assert.deepEqual(bow.progression,blade.progression);
  assert.deepEqual(bow.attr,blade.attr);
  assert.equal(C.view(bow).ok,true);
  for(const path of ['mage','thief','crafter'])assert.deepEqual(C.newProgression(path,'archery'),C.newProgression(path));
});
const at = (level, progression = {}, fields = {}) => {
  const s = hero();
  return {...s, ...fields, progression: {...s.progression, xp: C.table[level - 1].totalXp, ...progression}};
};
const context = (character, inventoryRevision = 0) => ({actorId: character.uid, worldId: 0, inventoryRevision});
const manual = (character, operation, inventoryRevision) => ({context: context(character, inventoryRevision), ...operation});
const kill = (sequence, danger = 90, values = {}) => ({type: 'award-xp', source: 'kill', stream: 'hunt', sequence, danger, ...values});
const story = (milestone, values = {}) => ({type: 'award-xp', source: 'story', milestone, isMain: true, ...values});
const profession = (activity, tier, seq = 1) => ({type: 'award-xp', source: 'profession', stream: 'turn-ins', sequence: seq, activity, tier});
// Keep the scheduled-XP fixtures exact under outcome pacing. The tests still
// verify every original level threshold and point award.
const dangerFor = (xp, level = 1) => {
  const raw = Math.round(xp * 100 / Rewards.pacedXP(100, level, 'kill'));
  return 90 * (raw / 98) ** (1 / 2.35);
};
const levelTome = tier => ({type: 'unlock-cap', item: {id: 'cap-' + tier, kind: 'level-cap-tome', tier}});
const skillScroll = (tier, skillId = 'swords') => ({type: 'consume-skill-scroll', item: {id: skillId + '-' + tier, kind: 'skill-scroll', skillId, tier}});
const combinedTome = serial => ({type: 'consume-combined', item: {id: 'tome-' + serial, kind: 'combined-tome'}});

function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

function accepted(result) {
  assert.equal(result.ok, true, JSON.stringify(result));
  return result;
}

function commit(character, command, facts = {}) {
  const operation = manual(character, command);
  const {quoteToken, requiresConfirmation, ...previewed} = accepted(C.quote(character, operation));
  const actual = accepted(C.apply(character, {...operation, quoteToken, confirmEarlyCap: requiresConfirmation, ...facts}));
  assert.deepEqual(actual, previewed);
  return {...character, ...actual.delta};
}

function acceptXp(character, operation) {
  return {...character, ...accepted(C.apply(character, operation)).delta};
}

test('the 70 runtime table rows match the approved costs, cumulative XP, budgets and ceilings', () => {
  assert.equal(C.table.length, 70);
  assert.deepEqual(C.table.map(row => approved.columns.map(key => row[key])), approved.rows);
  assert.throws(() => C.table.push({}), TypeError);
  assert.equal(Object.isFrozen(C.table[0]), true);
});

test('all production presets have standalone investments and an owner-bound correction', () => {
  const expected = {
    warrior: [{swords: 40, healing: 30}, {str: 60, dex: 35, int: 25}],
    thief: [{fencing: 30, stealing: 25, hiding: 15}, {str: 35, dex: 60, int: 25}],
    crafter: [{smith: 40, carpentry: 30}, {str: 45, dex: 40, int: 35}],
    mage: [{magery: 40, alchemy: 30}, {str: 25, dex: 35, int: 60}]
  };
  for (const [path, [sk, attr]] of Object.entries(expected)) {
    const character = freeze(hero(path));
    assert.deepEqual(character.sk, sk);
    assert.deepEqual(character.attr, attr);
    const view = accepted(C.view(character));
    assert.equal(view.level, 1);
    assert.equal(view.xpToNext, 52);
    assert.equal(view.unlockedCap, 50);
    assert.equal(view.correctionRemaining, 10);
    assert.deepEqual([view.skill.spent, view.skill.unspent], [70, 0]);
    assert.deepEqual([view.stat.spent, view.stat.unspent], [120, 0]);
    assert.equal(view.skill.caps.swords, 45);
    assert.equal(view.stat.ceiling, 60);
    assert.notEqual(hero(path).sk, character.sk);
  }
  for (const preset of ['archer', 'constructor', ['warrior'], undefined]) {
    assert.throws(() => C.newProgression(preset), RangeError);
  }
});

test('replay earns every level through 70 using actual XP and sequential cap tome commits', () => {
  let character = hero();
  for (const [level, xpCost, totalXp, skillAward, statAward, skillTotal, statTotal] of approved.rows.slice(1)) {
    if ([51, 56, 61, 66].includes(level)) character = commit(character, levelTome(level + 4));
    const run = accepted(C.apply(freeze(character), kill(level - 1, dangerFor(xpCost, level - 1))));
    assert.equal(run.transaction, null);
    assert.deepEqual(
      [run.receipt.levelAfter, run.receipt.baseXp, run.receipt.xpAfter, run.receipt.skillPoints, run.receipt.statPoints],
      [level, xpCost, totalXp, skillAward, statAward]
    );
    character = {...character, ...run.delta};
    const sheet = accepted(C.view(character));
    assert.equal(sheet.skill.entitlement, skillTotal);
    assert.equal(sheet.stat.entitlement, statTotal);
    assert.equal(sheet.skill.unspent, skillTotal - 70);
    assert.equal(sheet.stat.unspent, statTotal - 120);
  }
  const final = accepted(C.view(character));
  assert.deepEqual([final.level, final.unlockedCap, final.skill.entitlement, final.stat.entitlement], [70, 70, 570, 245]);
  assert.equal(final.nextLevelXp, null);
  assert.equal(final.nextUnlockedCap, null);
  assert.equal(final.atCap, true);
  const capped = accepted(C.apply(character, kill(70)));
  assert.equal(capped.receipt.acceptedXp, 0);
  assert.equal(capped.receipt.overflowXp, 98);
  assert.deepEqual(capped.delta.progression.xpReceipts['kill:hunt'], {through: 70, pending: []});
});

test('eligible kills receive the early XP floor before bonuses and only once', () => {
  for (const [level, danger, floor] of [
    [1, 7, 0], [1, 8, 8], [3, 19, 8], [3, 20, 12],
    [4, 19, 0], [4, 20, 12], [9, 31, 12], [9, 32, 18], [9, 90, 18], [10, 32, 0]
  ]) {
    const actor = at(level);
    const command = kill(1, danger);
    const result = accepted(C.apply(actor, command));
    assert.equal(result.receipt.baseXp, Math.max(Rewards.killXP(danger), floor), level + '/' + danger);
    assert.equal(C.apply({...actor, ...result.delta}, command).code, 'duplicate-event');
  }
});

test('crossing several levels reports individually and in aggregate while preserving investments', () => {
  const character = freeze(hero());
  const {delta, receipt} = accepted(C.apply(character, kill(1, dangerFor(400))));
  assert.deepEqual(receipt.levelUps, [
    {level: 2, ordinarySkillPoints: 8, skillPoints: 8, statPoints: 2},
    {level: 3, ordinarySkillPoints: 9, skillPoints: 9, statPoints: 2},
    {level: 4, ordinarySkillPoints: 8, skillPoints: 8, statPoints: 2}
  ]);
  assert.deepEqual([receipt.skillPoints, receipt.statPoints], [25, 6]);
  assert.deepEqual(Object.keys(delta), ['progression']);
  assert.deepEqual([character.sk.swords, character.attr.str, character.progression.xp], [40, 60, 0]);
});

test('the canonical level-46 overlap returns five actual skill points from the scheduled nine', () => {
  const {character, operation, receipt} = freeze(overlap);
  const result = accepted(C.apply(character, {...operation,danger:dangerFor(receipt.baseXp,46)}));
  assert.deepEqual(result.receipt, receipt);
  const after = accepted(C.view({...character, ...result.delta}));
  assert.equal(after.skill.entitlement, 700);
  assert.equal(after.skill.ordinary, 464);
  assert.equal(after.stat.entitlement, 218);
  assert.equal(character.progression.xp, 81996);
  assert.equal(C.quote(character, manual(character, combinedTome(25))).code, 'combined-tome-headroom');
});

test('awards clip at every locked threshold and a later unlock never replays overflow', () => {
  let character = freeze(at(49, {xp: 92997}));
  const earned = accepted(C.apply(character, kill(1,dangerFor(98,49))));
  assert.deepEqual([earned.receipt.levelAfter, earned.receipt.acceptedXp, earned.receipt.overflowXp], [50, 3, 95]);
  character = {...character, ...earned.delta};
  const blocked = C.quote(character, manual(character, levelTome(60)));
  assert.deepEqual(blocked, {ok: false, code: 'cap-tier-order', nextTier: 55});
  const claim = accepted(C.apply(character, story(8, {bonuses: {learn: 100, study: true, rested: true}})));
  assert.deepEqual([claim.receipt.baseXp, claim.receipt.bonusXp, claim.receipt.acceptedXp, claim.receipt.overflowXp], [600, 0, 0, 600]);
  character = {...character, ...claim.delta};
  assert.equal(C.apply(character, story(8)).code, 'duplicate-event');
  character = commit(character, levelTome(55));
  assert.deepEqual([C.view(character).level, C.view(character).xp, C.view(character).xpToNext], [50, 93000, 4600]);
  assert.equal(C.quote(character, manual(character, levelTome(60))).code, 'level-cap-early');
  assert.equal(C.apply(character, kill(1)).code, 'duplicate-event');
  const resumed = accepted(C.apply(character, kill(2, dangerFor(4600, 50))));
  assert.deepEqual([resumed.receipt.levelAfter, resumed.receipt.xpAfter], [51, 97600]);
});

test('noncontiguous reward receipts settle 2 then 1 then reject 2 after reload', () => {
  const s = freeze(hero());
  let character = acceptXp(s, kill(2));
  assert.deepEqual(character.progression.xpReceipts['kill:hunt'], {through: 0, pending: [2]});
  character = acceptXp(freeze(character), kill(1));
  assert.deepEqual(character.progression.xpReceipts['kill:hunt'], {through: 2, pending: []});
  character = JSON.parse(JSON.stringify(character));
  assert.deepEqual(C.apply(character, kill(2)), {ok: false, code: 'duplicate-event', source: 'kill', stream: 'hunt', sequence: 2});
  assert.equal(C.view(character).xp, 196);
  assert.deepEqual(s.progression.xpReceipts, {});

  // Defeat/expiry closes the old sequence after its source can no longer award it.
  character = acceptXp(character, kill(4));
  character = acceptXp(character, {type: 'retire-xp-event', source: 'kill', stream: 'hunt', sequence: 3});
  assert.equal(C.apply(character, kill(3)).code, 'duplicate-event');
  assert.deepEqual(character.progression.xpReceipts['kill:hunt'], {through: 4, pending: []});
  assert.equal(C.view(character).xp, 294);
  assert.equal(C.apply(character, kill(1, 90, {stream: 'different-life-source'})).ok, true);
  assert.equal(C.apply({...hero(), uid: 'character-B'}, kill(1, 90, {actorId: 'character-A'})).code, 'wrong-actor');
  assert.equal(C.apply({...hero(), uid: 'character-B'}, kill(1)).ok, true);
});

test('authored source classes apply approved XP, integer family rates and bounded bonus snapshots', () => {
  const awards = {
    field: [6, 23, 45, 68, 98, 134, 166, 188],
    nursery: [5, 18, 36, 54, 78, 107, 133, 150],
    crop: [8, 29, 58, 86, 125, 171, 213, 240],
    craft: [7, 24, 49, 73, 105, 144, 180, 203],
    fish: [4, 15, 30, 45, 65, 89, 110, 125],
    theft: [7, 26, 52, 78, 113, 155, 193, 218],
    recovery: [7, 26, 52, 78, 113, 155, 193, 218],
    tame: [28, 99, 198, 297, 429, 589, 732, 825]
  };
  for (const [family, tiers] of Object.entries(awards)) {
    tiers.forEach((xp, index) => {
      const result = accepted(C.apply(hero(), profession(family, index + 1)));
      assert.equal(result.receipt.acceptedXp, xp, family + ' tier ' + (index + 1));
    });
  }
  const totalStory = [50, 100, 150, 200, 250, 300, 350, 600];
  for (const [index, xp] of totalStory.entries()) {
    const result = accepted(C.apply(hero(), story(index + 1, {bonuses: {learn: 200, study: true, rested: true}})));
    assert.equal(result.receipt.awardedXp, xp);
    assert.equal(result.receipt.bonusXp, 0);
  }
  const boosted = accepted(C.apply(hero(), kill(1, 90, {bonuses: {learn: 200, study: true, rested: true}}))).receipt;
  assert.deepEqual(boosted.bonus, {equipment: .1, study: .025, rested: .025, total: .125});
  assert.deepEqual([boosted.baseXp, boosted.awardedXp, boosted.bonusXp], [98, 110, 12]);
  const liberty = accepted(C.apply(hero(), kill(1, 90, {
    bonuses: {learn:200, study:true, rested:true, libertyCap:true}, eligibleXpShare:.55
  }))).receipt;
  assert.deepEqual(liberty.bonus, {equipment:.1, study:.10, rested:.025, total:.125});
  assert.equal(liberty.awardedXp, 61);
  assert.equal(accepted(C.apply(hero(), kill(1, 90, {bonuses: {learn: 20}}))).receipt.bonus.equipment, .05);
  assert.equal(C.apply(hero(), kill(1, -1)).code, 'invalid-danger');
  assert.equal(C.apply(hero(), kill(1, Infinity)).code, 'invalid-danger');
  assert.equal(C.apply(hero(), kill(1, 90, {bonuses: {learn: -1}})).code, 'invalid-bonuses');
  assert.equal(C.apply(hero(), kill(1, 90, {bonuses: {study: 2}})).code, 'invalid-bonuses');
  assert.equal(C.apply(hero(), kill(1, 90, {bonuses: {multiplier: 100}})).code, 'invalid-bonuses');
  assert.equal(C.apply(hero(), profession('sql', 8)).code, 'invalid-profession-outcome');
  assert.equal(C.apply(hero(), profession('crop', 9)).code, 'invalid-profession-outcome');
  assert.equal(C.apply(hero(), story(8, {isMain: false})).code, 'invalid-story');
  assert.equal(C.apply(hero(), {type: 'award-xp', source: 'story', milestone: 8}).code, 'invalid-story');
  assert.equal(C.apply(hero(), story(9)).code, 'invalid-story');
  assert.equal(C.apply(hero(), {...kill(1), source: 'practice'}).code, 'invalid-xp-source');
  for (const sequence of [0, NaN, 1.5, Infinity, '1']) {
    assert.equal(C.apply(hero(), kill(sequence)).code, 'invalid-event');
  }
});

test('combined tomes exact-fill at 50/70 and disclose the future points an early consumption replaces', () => {
  let early = at(50);
  const first = accepted(C.quote(early, manual(early, combinedTome(1))));
  assert.equal(first.requiresConfirmation, false);
  assert.deepEqual([first.receipt.entitlementAfter, first.receipt.projectedAt70After], [500, 580]);
  for (let serial = 1; serial <= 13; serial++) early = commit(early, combinedTome(serial));
  const op = manual(early, combinedTome(14));
  const quote = accepted(C.quote(early, op));
  assert.equal(quote.requiresConfirmation, true);
  assert.deepEqual(
    [quote.receipt.entitlementBefore, quote.receipt.entitlementAfter, quote.receipt.projectedAt70After, quote.receipt.futureOrdinaryReplaced],
    [620, 630, 700, 10]
  );
  assert.equal(C.apply(early, {...op, quoteToken: quote.quoteToken}).code, 'early-cap-confirmation-required');
  assert.equal(C.view(early).skill.entitlement, 620);

  for (let serial = 14; serial <= 21; serial++) early = commit(early, combinedTome(serial));
  const earlyView = accepted(C.view(early));
  assert.deepEqual([earlyView.skill.entitlement, earlyView.skill.projectedAt70, earlyView.skill.futureOrdinaryReplaced], [700, 700, 80]);
  assert.equal(C.quote(early, manual(early, combinedTome(22))).code, 'combined-tome-headroom');
  early = commit(early, levelTome(55));
  const next = accepted(C.apply(early, kill(1, dangerFor(4600, 50)))).receipt;
  assert.deepEqual([next.ordinarySkillPoints, next.skillPoints, next.statPoints], [4, 0, 1]);

  let late = at(70, {unlockedCap: 70});
  for (let serial = 1; serial <= 13; serial++) {
    assert.equal(accepted(C.quote(late, manual(late, combinedTome(serial)))).requiresConfirmation, false);
    late = commit(late, combinedTome(serial));
  }
  assert.equal(C.view(late).skill.entitlement, 700);
  assert.equal(C.quote(late, manual(late, combinedTome(14))).code, 'combined-tome-headroom');
});

test('a combined tome needs all ten points and a level award can fill an odd remainder', () => {
  const at694 = freeze(at(40, {combinedTomes: 29}));
  const refusal = C.quote(at694, manual(at694, combinedTome(30)));
  assert.deepEqual(refusal, {ok: false, code: 'combined-tome-headroom', headroom: 6, required: 10});
  assert.equal(C.view(at694).skill.entitlement, 694);

  const at698 = freeze(at(52, {combinedTomes: 20, unlockedCap: 55}));
  const result = accepted(C.apply(at698, kill(1, dangerFor(5000, 52))));
  assert.deepEqual([result.receipt.ordinarySkillPoints, result.receipt.skillPoints, result.receipt.replacedSkillPoints], [4, 2, 2]);
  assert.equal(C.view({...at698, ...result.delta}).skill.entitlement, 700);
});

test('individual scroll tiers preserve earned skill potential and unlock ranks at each actual level', () => {
  let character = at(50, {}, {sk: {swords: 100, farming: 100}});
  assert.equal(C.quote(character, manual(character, skillScroll(105))).code, 'skill-scroll-cap-locked');
  character = commit(character, levelTome(55));
  assert.equal(C.quote(character, manual(character, skillScroll(110))).code, 'skill-scroll-tier-order');
  character = commit(character, skillScroll(105));
  assert.equal(C.view(character).skill.scrollCaps.swords, 105);
  assert.equal(C.view(character).skill.caps.swords, 100);
  assert.equal(character.sk.swords, 100);
  assert.equal(C.quote(character, manual(character, skillScroll(105))).code, 'skill-scroll-tier-order');
  character = acceptXp(character, kill(1, dangerFor(4600, 50)));
  assert.equal(C.view(character).skill.caps.swords, 101);
  character = commit(character, {type: 'allocate', skills: {swords: 1}});
  assert.equal(character.sk.swords, 101);
  assert.equal(C.quote(character, manual(character, {type: 'allocate', skills: {swords: 1}})).code, 'rank-ceiling');

  let veteran = at(70, {unlockedCap: 70}, {sk: {swords: 100, healing: 100, farming: 100}});
  assert.equal(C.quote(veteran, manual(veteran, skillScroll(105, 'wrong-skill'))).code, 'invalid-item');
  for (const skill of ['farming', 'harvesting', 'taming']) {
    assert.equal(C.quote(veteran, manual(veteran, skillScroll(110, skill))).code, 'skill-scroll-tier-order');
    for (const tier of [105, 110, 115, 120]) veteran = commit(veteran, skillScroll(tier, skill));
    assert.equal(C.view(veteran).skill.caps[skill], 120);
  }
  for (const tier of [105, 110, 115, 120]) veteran = commit(veteran, skillScroll(tier));
  assert.deepEqual([C.view(veteran).skill.caps.swords, C.view(veteran).skill.caps.farming], [120, 120]);
  veteran = commit(veteran, {type: 'allocate', skills: {swords: 20}});
  assert.equal(veteran.sk.swords, 120);
  veteran = commit(veteran, {type: 'reclaim', chargeId: C.CORRECTION_ID, skills: {swords: 10}});
  assert.deepEqual([veteran.sk.swords, C.view(veteran).skill.scrollCaps.swords], [110, 120]);
});

test('every registered skill can use all four sequential Power Scrolls and allocate rank 120', () => {
  const {ids} = require('../src/progression');
  for (const skill of ids) {
    let actor = at(70, {unlockedCap:70}, {sk:{[skill]:100}});
    for (const tier of [105,110,115,120]) {
      actor=commit(actor,skillScroll(tier,skill));
      assert.equal(C.view(actor).skill.caps[skill],tier);
    }
    actor=commit(actor,{type:'allocate',skills:{[skill]:20}});
    assert.equal(actor.sk[skill],120);
    assert.equal(C.quote(actor,manual(actor,{type:'allocate',skills:{[skill]:1}})).ok,false);
  }
});

test('a ready guarantee is used at the current cap and leaves no transferable item', () => {
  const earned = {version:1,target:55,minutes:240,last:{profession:21}};
  const capped = at(50, {}, {inv:[], advancementGuarantee:earned});
  const immature = at(49, {}, {inv:[], advancementGuarantee:earned});
  assert.equal(C.readGuaranteedCap(immature, 55, context(immature)).code, 'level-cap-early');
  assert.equal(C.readGuaranteedCap(capped, 60, context(capped)).code, 'guarantee-unavailable');
  const tome = Rewards.item('level', {id:'purchased-55'});
  const owned = {...capped, inv:[tome]};
  const waiting = {...capped, pendingAdvanceItems:[{region:1,item:tome}]};
  for(const actor of [owned,waiting])
    assert.equal(C.readGuaranteedCap(actor, 55, context(actor)).code, 'guarantee-tome-owned');
  const result = accepted(C.readGuaranteedCap(freeze(capped), 55, context(capped)));
  const current = {...capped, ...result.delta};
  assert.equal(C.view(current).unlockedCap, 55);
  assert.equal(C.view(current).xp, C.view(capped).xp);
  assert.deepEqual(current.inv, []);
  assert.equal(C.readGuaranteedCap(current, 55, context(current)).code, 'guarantee-unavailable');
  assert.equal(Rewards.guaranteeView(current.advancementGuarantee, 55).minutes, 0);
});

test('purchases quote actual prices and native inventory credit with no partial debit on refusal', () => {
  const cases = [
    [{id: 'retrain-a', kind: 'retraining-scroll'}, 1500, {kind: 'retrain', tier: 1}],
    [{id: 'tome-a', kind: 'combined-tome'}, 15000, {kind: 'combined', tier: 1}],
    [{id: 'unlock-a', kind: 'level-cap-tome', tier: 65}, 100000, {kind: 'level', tier: 3, cap: 65}],
    [{id: 'mastery-a', kind: 'skill-scroll', skillId: 'swords', tier: 120}, 48000, {kind: 'mastery', tier: 4, cap: 120, skill: 'swords'}]
  ];
  const character = freeze({...hero(), gold: 300000, inv: [{id: 'other'}]});
  for (const [item, price, native] of cases) {
    const action = {type: 'purchase', item, gold: price + 100};
    const op = freeze(manual(character, action, 7));
    const {quoteToken, requiresConfirmation, ...rest} = accepted(C.quote(character, op));
    const transaction = rest.transaction;
    assert.deepEqual(accepted(C.apply(character, {...op, quoteToken})), rest);
    assert.equal(requiresConfirmation, false);
    assert.equal(transaction.removeItem, null);
    assert.equal(transaction.goldDebit, price);
    assert.equal(transaction.inventoryRevision, 7);
    assert.equal(transaction.addItem.id, item.id);
    assert.equal(transaction.addItem.slot, 'advancement');
    assert.deepEqual(transaction.addItem.advancement, native);
    assert.equal(rest.receipt.goldAfter, 100);
    assert.deepEqual(C.quote(character, {...op, gold: price - 1}), {ok: false, code: 'insufficient-gold', price, available: price - 1});
    assert.equal(C.quote(character, {...op, gold: NaN}).code, 'invalid-gold');
    assert.equal(C.apply(character, {...op, quoteToken, gold: price}).code, 'stale-quote');
    assert.equal(C.apply(character, {...op, quoteToken, canReceive: false}).code, 'inventory-full');
    assert.equal(character.gold, 300000);
    assert.deepEqual(character.inv, [{id: 'other'}]);
  }
  const item = Rewards.item('level', {id: 'bag-tome', tier: 1});
  const ready = at(50);
  const equal = accepted(C.quote(ready, manual(ready, {type: 'unlock-cap', item})));
  assert.deepEqual(equal.transaction.removeItem, {id: 'bag-tome', kind: 'level-cap-tome', tier: 55});
  assert.equal(equal.transaction.goldDebit, 0);
  assert.equal(C.quote(ready, manual(ready, {type: 'unlock-cap', item: {...item, advancement: {...item.advancement, tier: 2}}})).code, 'invalid-item');
});

test('manual operations bind preview to actor, world, inventory revision, item and changed investments', () => {
  const character = freeze(at(50));
  const action = combinedTome(1);
  const op = freeze(manual(character, action, 8));
  const {quoteToken} = accepted(C.quote(character, op));
  assert.equal(C.apply(character, op).code, 'quote-required');
  for (const modified of [
    {...op, context: {...op.context, worldId: 2}},
    {...op, context: {...op.context, inventoryRevision: 9}},
    {...op, item: {...op.item, id: 'different'}},
  ]) assert.equal(C.apply(character, {...modified, quoteToken}).code, 'stale-quote');

  assert.equal(C.apply(character, {...op, context: {...op.context, actorId: 'other'}, quoteToken}).code, 'wrong-actor');
  const changed = commit(character, {type: 'allocate', skills: {alchemy: 2}});
  assert.equal(C.apply(changed, {...op, quoteToken}).code, 'stale-quote');
  const firstUse = accepted(C.apply(character, {...op, quoteToken}));
  const after = {...character, ...firstUse.delta};
  assert.equal(C.apply(after, {...op, quoteToken}).code, 'stale-quote');
  const allocation = manual(character, {type: 'allocate', skills: {anatomy: 4, magery: 3}, stats: {int: 3, dex: 5}});
  const preview = accepted(C.quote(character, allocation));
  const reversed = {...allocation, skills: {magery: 3, anatomy: 4}, stats: {dex: 5, int: 3}, quoteToken: preview.quoteToken};
  assert.deepEqual(accepted(C.apply(character, reversed)).delta, preview.delta);
});

test('retraining commits a bounded owner-bound skill or stat charge and permits gradual reuse', () => {
  const character = freeze({...hero(), hp: 80, mana: 25, stamina: 35, techniques: {learned: {test: true}}});
  const pair = {type: 'reclaim', skills: {swords: 3, healing: 1}, item: {id: 'scroll-1', kind: 'retraining-scroll'}};
  const op = manual(character, pair, 4);
  const preview = accepted(C.quote(character, op));
  assert.deepEqual(preview.transaction.removeItem, pair.item);
  assert.equal(preview.transaction.goldDebit, 0);
  assert.deepEqual(preview.delta.sk, {swords: 37, healing: 29});
  assert.deepEqual(preview.delta.progression.retraining['scroll-1'], {mode: 'skills', ownerId: character.uid, remaining: 6});
  assert.equal(preview.delta.techniques, undefined);
  assert.equal(character.progression.retraining['scroll-1'], undefined);
  const first = commit(character, pair);
  assert.equal(C.quote(first, manual(first, {...pair, skills: {swords: 1}})).code, 'charge-already-bound');
  assert.equal(C.quote(first, manual(first, {type: 'reclaim', stats: {str: 1}, chargeId: 'scroll-1'})).code, 'retrain-mode-locked');
  assert.equal(C.quote(first, manual(first, {type: 'reclaim', skills: {swords: 7}, chargeId: 'scroll-1'})).code, 'insufficient-charge');
  const exhausted = commit(first, {type: 'reclaim', skills: {swords: 6}, chargeId: 'scroll-1'});
  assert.deepEqual(C.view(exhausted).retraining, {});
  assert.equal(C.quote(exhausted, manual(exhausted, {type: 'reclaim', skills: {swords: 1}, chargeId: 'scroll-1'})).code, 'charge-not-found');
  assert.equal(C.view(exhausted).skill.unspent, 10);
  const reallocated = commit(exhausted, {type: 'allocate', skills: {anatomy: 10}});
  assert.equal(C.view(reallocated).skill.unspent, 0);
  assert.equal(C.view(reallocated).stat.unspent, 0);

  const statCharge = {type: 'reclaim', stats: {int: 1}, item: {id: 'scroll-2', kind: 'retraining-scroll'}};
  const partial = commit(character, statCharge);
  assert.deepEqual(partial.progression.retraining['scroll-2'], {mode: 'stats', ownerId: character.uid, remaining: 1});
  assert.equal(partial.mana, 24);
  const second = commit(partial, {type: 'reclaim', stats: {str: 1}, chargeId: 'scroll-2'});
  assert.deepEqual(C.view(second).retraining, {});
  assert.equal(C.view(second).stat.unspent, 2);
  assert.equal(C.view(second).skill.unspent, 0);

  const correction = commit(character, {type: 'reclaim', skills: {swords: 4}, chargeId: C.CORRECTION_ID});
  assert.equal(correction.progression.correctionRemaining, 6);
  assert.equal(C.quote(correction, manual(correction, {type: 'reclaim', stats: {str: 1}, chargeId: C.CORRECTION_ID})).code, 'retrain-mode-locked');
  const finished = commit(correction, {type: 'reclaim', skills: {healing: 6}, chargeId: C.CORRECTION_ID});
  assert.equal(finished.progression.correctionRemaining, 0);
  assert.equal(C.quote(finished, manual(finished, {type: 'reclaim', skills: {healing: 1}, chargeId: C.CORRECTION_ID})).code, 'insufficient-charge');
});

test('allocation and reclaim validate whole-point batches, budgets, floors, modes and exact resource changes', () => {
  const character = freeze(at(15, {}, {
    sk: {swords: 40, healing: 30}, attr: {str: 37, dex: 10, int: 41},
    hp: 77, mana: 41, stamina: 10,
    inv: [{id: 'worn', stats: {vitality: 8, endurance: 4}}], eq: {weapon: 'worn', shield: 'worn'}
  }));
  const action = {type: 'reclaim', stats: {str: 1, int: 1}, item: {id: 'retrain-safe', kind: 'retraining-scroll'}};
  const lowered = commit(character, action);
  assert.deepEqual([lowered.hp, lowered.mana, lowered.stamina], [76, 40, 10]);
  const restored = commit(lowered, {type: 'allocate', stats: {str: 1, int: 1}});
  assert.deepEqual([restored.hp, restored.mana, restored.stamina], [76, 40, 10]);
  assert.deepEqual(character.attr, {str: 37, dex: 10, int: 41});

  const assertRefusal = (actor, op, code) => {
    const before = structuredClone(actor);
    assert.equal(C.quote(freeze(actor), freeze(manual(actor, op))).code, code);
    assert.deepEqual(actor, before);
  };
  for (const points of [0, -1, 1.25, NaN, Infinity, '3']) {
    assertRefusal(character, {...action, stats: {str: points}}, 'invalid-points');
    assertRefusal(character, {type: 'allocate', skills: {swords: points}}, 'invalid-points');
  }
  assertRefusal(character, {type: 'allocate', skills: {foreign: 1}}, 'invalid-rank-id');
  assertRefusal(character, {type: 'allocate', skills: {swords: 100}}, 'rank-ceiling');
  assertRefusal(hero(), {type: 'allocate', skills: {anatomy: 1}}, 'insufficient-points');
  assertRefusal(hero(), {type: 'allocate', stats: {dex: 1}}, 'insufficient-points');
  assertRefusal(character, {...action, stats: {dex: 1}}, 'rank-floor');
  assertRefusal(character, {...action, stats: {}}, 'empty-reclaim');
  assertRefusal(character, {...action, skills: {swords: 1}}, 'invalid-retrain-mode');
  assertRefusal(character, {...action, chargeId: 'creation'}, 'invalid-retrain-source');
});

test('invalid saved values are refused without normalization or loss of the original investment', () => {
  const tests = [
    [at(1, {era: 0}), 'invalid-progression'],
    [at(1, {revision: -1}), 'invalid-progression'],
    [at(1, {xp: 93001}), 'invalid-progression'],
    [at(1, {unlockedCap: 52}), 'invalid-progression'],
    [at(1, {unlockedCap: 55}), 'invalid-progression'],
    [at(1, {level: 7}), 'invalid-progression'],
    [at(1, {combinedTomes: 64}), 'invalid-progression'],
    [at(1, {correctionRemaining: 11}), 'invalid-progression'],
    [at(1, {skillScrolls: {taming: 105}}), 'invalid-progression'],
    [at(1, {skillScrolls: {swords: 107}}), 'invalid-progression'],
    [at(1, {retraining: {bad: {mode: 'stats', ownerId: 'character-B', remaining: 1}}}), 'invalid-progression'],
    [at(1, {retraining: {bad: {mode: 'stats', ownerId: 'character-A', remaining: 2}}}), 'invalid-progression'],
    [at(1, {storyClaims: [1, 1]}), 'invalid-progression'],
    [at(1, {xpReceipts: {'kill:hunt': {through: 2, pending: [3]}}}), 'invalid-progression'],
    [at(1, {}, {sk: {swords: 41.5, healing: 30}}), 'invalid-investments'],
    [at(1, {}, {sk: {swords: 46}}), 'invalid-investments'],
    [at(1, {}, {sk: {swords: 41, healing: 30}}), 'invalid-investments'],
    [at(1, {}, {attr: {str: 58, dex: 34, int: 29}}), 'invalid-investments'],
    [at(1, {}, {attr: {str: 59, dex: 50, int: 8}}), 'invalid-investments'],
    [at(1, {}, {attr: {str: 60, dex: 35, int: 25, luck: 0}}), 'invalid-investments']
  ];
  for (const [character, code] of tests) {
    const before = structuredClone(character);
    assert.equal(C.view(freeze(character)).code, code);
    assert.equal(C.apply(character, kill(1)).code, code);
    assert.deepEqual(character, before);
  }
});

test('browser concatenation uses the same policies without CommonJS, DOM or a clock', () => {
  const modules = ['progression.js', 'advancement_rewards.js', 'character_levels.js']
    .map(file => readFileSync(join(__dirname, '../src', file), 'utf8'));
  const model = runInNewContext([...modules, 'CharacterLevels;'].join('\n'), {});
  const character = {uid: 'browser-fixture', ...model.newProgression('mage')};
  assert.equal(model.view(character).level, 1);
  assert.equal(model.apply(character, kill(1)).receipt.acceptedXp, 98);
});

test('eligible kill and work XP apply one final rounding without touching story awards',()=>{
  const actor=hero();
  const first=accepted(C.apply(actor,kill(1,dangerFor(100),{eligibleXpShare:.85})));
  assert.equal(first.receipt.acceptedXp,85);
  const settled={...actor,...first.delta};
  assert.equal(C.apply(settled,kill(1,dangerFor(100),{eligibleXpShare:1})).ok,false);
  const operation=profession('craft',2);
  const baseline=accepted(C.apply(actor,operation)).receipt.baseXp;
  const partial=accepted(C.apply(actor,{...operation,eligibleXpShare:.7,bonuses:{rested:true}}));
  assert.equal(partial.receipt.acceptedXp,Math.round(baseline*1.025*.7));
  assert.equal(accepted(C.apply(actor,story(1,{eligibleXpShare:.55}))).receipt.acceptedXp,50);
});
