'use strict';

const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {createHash} = require('node:crypto');
const Levels = require('../../src/character_levels');
const Progression = require('../../src/progression');
const Rewards = require('../../src/advancement_rewards');

function random(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let mix = Math.imul(value ^ value >>> 15, 1 | value);
    mix = (mix + Math.imul(mix ^ mix >>> 7, 61 | mix)) ^ mix;
    return ((mix ^ mix >>> 14) >>> 0) / 4294967296;
  };
}

function invest(actor, priorities, stats = []) {
  const view = Levels.view(actor);
  assert(view.ok, view.code);
  let skillRoom = view.skill.unspent;
  let statRoom = view.stat.unspent;
  const skills = {}, attributes = {};
  for (const [key, limit = Infinity] of priorities) {
    const points = Math.max(0, Math.min(skillRoom, Math.min(view.skill.caps[key], limit) - (actor.sk[key] || 0)));
    if (points) skills[key] = points;
    skillRoom -= points;
  }
  for (const key of stats) {
    const points = Math.min(statRoom, view.stat.ceiling - actor.attr[key]);
    if (points) attributes[key] = points;
    statRoom -= points;
  }
  if (Object.keys(skills).length || Object.keys(attributes).length) {
    assert(command(actor, {type: 'allocate', skills, stats: attributes}).ok);
  }
}

function command(actor, operation) {
  const context = {actorId: actor.uid, worldId: 0, inventoryRevision: actor.progression.revision};
  const request = {...operation, context};
  const preview = Levels.quote(actor, request);
  if (!preview.ok) return preview;
  const result = Levels.apply(actor, {...request, quoteToken: preview.quoteToken, confirmEarlyCap: preview.requiresConfirmation});
  if (!result.ok) return result;
  const transaction = result.transaction;
  if (transaction?.removeItem) {
    assert.equal(actor.inv.filter(item => item.id === transaction.removeItem.id).length, 1);
    actor.inv = actor.inv.filter(item => item.id !== transaction.removeItem.id);
  }
  if (transaction?.addItem) {
    assert(actor.inv.length < 60);
    assert(!actor.inv.some(item => item.id === transaction.addItem.id));
    actor.inv.push(transaction.addItem);
  }
  if (transaction?.goldDebit) {
    if (actor.gold < transaction.goldDebit) {
      const transfer = transaction.goldDebit - actor.gold;
      assert(actor.bank.gold >= transfer);
      actor.bank.gold -= transfer;
      actor.gold += transfer;
    }
    actor.gold -= transaction.goldDebit;
  }
  Object.assign(actor, result.delta);
  return result;
}

function advancement(actor, kind, tier, skill, allowPurchase) {
  for (const entry of actor.pendingAdvanceItems || []) actor.inv.push(entry.item);
  delete actor.pendingAdvanceItems;
  const type = {level: 'unlock-cap', mastery: 'consume-skill-scroll', combined: 'consume-combined'}[kind];
  let item = actor.inv.find(item => item.advancement?.kind === kind && item.advancement.tier === tier && item.advancement.skill === skill);
  let purchase = 0;
  if (!item && kind === 'level') {
    const earned = Levels.readGuaranteedCap(actor, 50 + 5 * tier, {
      actorId: actor.uid, worldId: 0, inventoryRevision: actor.progression.revision
    });
    if (earned.ok) {
      Object.assign(actor, earned.delta);
      return {kind, tier, price:0, item:`earned-cap:${50 + 5 * tier}`};
    }
  }
  if (!item && allowPurchase && actor.inv.length < 60) {
    const price = Rewards.price(kind, tier);
    const gold = actor.gold + (actor.bank?.gold || 0);
    if (price > 0 && gold >= price) {
      item = Rewards.item(kind, {id: 'study-item-' + actor.progression.revision, tier, skill});
      const acquired = command(actor, {type: 'purchase', item, gold});
      assert(acquired.ok, acquired.code);
      purchase = acquired.transaction.goldDebit;
    }
  }
  if (!item) return null;
  const use = command(actor, {type, item});
  assert(use.ok, use.code);
  return {kind, tier, price: purchase, item: item.id};
}

function farmAward(actor, stream, sequence, facts, bonuses) {
  const result = Levels.apply(actor, {
    type: 'award-xp', source: 'profession', actorId: actor.uid, stream, sequence,
    activity: facts.activity, tier: facts.tier, productiveMs: facts.productiveMs, bonuses
  });
  assert(result.ok, result.code);
  Object.assign(actor, result.delta);
  return result.receipt;
}

function equippedLearn(actor) {
  return [...new Set(Object.values(actor.eq))].reduce(
    (total, id) => total + (actor.inv.find(item => item.id === id)?.stats.learn || 0), 0
  );
}

function restore(actor) {
  actor.hp = Progression.maxHp(actor);
  actor.mana = Progression.maxMana(actor);
  actor.stamina = Progression.maxStamina(actor);
}

const elapsed = clock => Object.values(clock).reduce((sum, duration) => sum + duration, 0);
const round = n => Math.round(n * 100) / 100;
function distribution(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const point = q => !sorted.length ? null : round(sorted[Math.ceil(q * sorted.length) - 1]);
  return {reached: sorted.length, censored: values.length - sorted.length, p10: point(.1), median: point(.5), p90: point(.9)};
}
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const runtimeFile = name => join(__dirname, '../../src', name + '.js');

module.exports = {Levels, Progression, Rewards, random, invest, command, advancement, farmAward, equippedLearn, restore, elapsed, round, distribution, digest, runtimeFile};
