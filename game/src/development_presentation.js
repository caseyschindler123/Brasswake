/* Read-only presentation data for character development and item details. */
const DevelopmentPresentation = (() => {
  const levels = typeof CharacterLevels === 'undefined' ? require('./character_levels') : CharacterLevels;
  const tabs = Object.freeze(['Skills', 'Attributes', 'Techniques', 'Stats']);
  const reasons = Object.freeze({
    'combined-tome-headroom': 'Your skill budget has room for fewer than ten points.',
    'level-cap-early': 'Reach your current level cap first.',
    'cap-tier-order': 'Read the next level-cap tome in order.',
    'skill-scroll-tier-order': 'Study the next scroll for this skill first.',
    'skill-scroll-cap-locked': 'Raise your character level cap first.',
    'insufficient-charge': 'This scroll has fewer points remaining.',
    'retrain-mode-locked': 'This scroll is already assigned to another kind of point.',
    'charge-not-found': 'This scroll has no remaining charges.'
  });

  function points(character, {context, mode = 'skills', changes = {}, retrain} = {}) {
    const before = levels.view(character);
    if (!before.ok) return before;
    if (!['skills', 'stats'].includes(mode)) return {ok: false, code: 'invalid-mode'};
    const isSkill = mode === 'skills';
    const budget = isSkill ? before.skill : before.stat;
    const ranks = isSkill ? character.sk : character.attr;
    const additions = Object.entries(changes).filter(([, count]) => count !== 0);
    const bound = retrain?.chargeId === levels.CORRECTION_ID ? {mode: 'skills', remaining: before.correctionRemaining} :
      retrain?.chargeId && Object.hasOwn(before.retraining, retrain.chargeId) ? before.retraining[retrain.chargeId] : null;
    const modeLocked = Boolean(bound && mode !== bound.mode);
    const operation = {
      type: retrain ? 'reclaim' : 'allocate', context, [mode]: Object.fromEntries(additions),
      ...(retrain?.item ? {item: retrain.item} : retrain ? {chargeId: retrain.chargeId} : {})
    };
    const quote = additions.length ? levels.quote(character, operation) : null;
    const projected = quote?.ok ? levels.view({...character, ...quote.delta}) : before;
    const pending = new Map(additions);
    const chargeBefore = !retrain ? null : retrain.item ? (isSkill ? 10 : 2) : bound?.remaining ?? 0;
    const chargeAfter = quote?.ok && retrain ? quote.receipt.remaining : chargeBefore;
    const nextBudget = isSkill ? projected.skill : projected.stat;
    const rows = (isSkill ? Object.keys(budget.caps) : Object.keys(ranks)).map(id => {
      const staged = pending.get(id) || 0;
      const current = ranks[id] || 0;
      const ceiling = isSkill ? budget.caps[id] : budget.ceiling;
      const floor = isSkill ? 0 : budget.floor;
      return {
        id, current, ceiling, staged, proposed: current + (retrain ? -staged : staged),
        canUndo: staged > 0,
        canStage: retrain ? !modeLocked && chargeAfter > 0 && current - staged > floor :
          nextBudget.unspent > 0 && current + staged < ceiling
      };
    });
    return {
      ok: true, mode, rows, hasDraft: additions.length > 0, canApply: quote?.ok === true,
      remaining: nextBudget.unspent, entitlement: budget.entitlement, chargeBefore, chargeAfter,
      chargedItem: quote?.ok && retrain ? quote.transaction?.removeItem ?? null : null,
      changes: operation[mode], operation, quote, lockedMode: bound?.mode ?? null,
      reason: modeLocked ? reasons['retrain-mode-locked'] :
        quote?.ok === false ? reasons[quote.code] || 'Those points are unavailable.' : null
    };
  }

  function stage(character, options, id, delta) {
    const current = points(character, options);
    const row = current.rows?.find(candidate => candidate.id === id);
    if (!row || (delta !== 1 && delta !== -1) || (delta === 1 ? !row.canStage : !row.canUndo)) return current;
    return points(character, {...options, changes: {...options.changes, [id]: row.staged + delta}});
  }

  function tome(character, {context, item} = {}) {
    const before = levels.view(character);
    if (!before.ok) return before;
    const type = {combined: 'consume-combined', level: 'unlock-cap', mastery: 'consume-skill-scroll'}[item?.advancement?.kind];
    if (typeof type !== 'string') return {ok: false, code: 'invalid-item'};
    const operation = {type, context, item};
    const quote = levels.quote(character, operation);
    const after = quote.ok ? levels.view({...character, ...quote.delta}) : before;
    return {
      ok: quote.ok, code: quote.code, operation, quote,
      reason: quote.ok ? null : reasons[quote.code] || 'This item is unavailable.',
      ordinary: before.skill.ordinary, current: before.skill.entitlement, proposed: after.skill.entitlement,
      increase: after.skill.entitlement - before.skill.entitlement,
      ceiling: levels.MAX_SKILLS, headroom: levels.MAX_SKILLS - before.skill.entitlement,
      capBefore: before.unlockedCap, capAfter: after.unlockedCap,
      futureOrdinaryReplaced: after.skill.futureOrdinaryReplaced
    };
  }

  function draught({count, health, maxHealth, busy} = {}) {
    const reason = health >= maxHealth ? 'Health is full.' : busy ? 'Wait for the current combat action.' :
      count > 0 ? null : 'You have none left.';
    return {count, action: 'Drink', disabled: Boolean(reason), reason};
  }

  return {tabs, points, stage, tome, draught};
})();
if (typeof module !== 'undefined') module.exports = DevelopmentPresentation;
