/* Job quotes and outcome previews. The owning activity commits costs and rewards. */
const ProfessionWork = (() => {
  const battle = typeof BattleRules === 'undefined' ? require('./battle_rules') : BattleRules;

  const validAmount = value => Number.isSafeInteger(value) && value >= 0;
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const validCosts = costs => record(costs) && Object.entries(costs).every(([id, count]) =>
    /^[a-z][a-z0-9-]*$/i.test(id) && validAmount(count));

  // Circle I difficulty is 8, also the number of skill points earned at level 2.
  // Callers supply the authored floor for tougher work and the requirements
  // for each activity. Guided, issued-supply work keeps its own entry rules.
  const standardForgeMinimum = 8;
  function quote({
    skill, minimum, difficulty, mode = 'rolled', commitment = 'correct', requirements = {},
    available = {}, successCosts = {}, failureCosts = {}
  } = {}) {
    if (!Number.isFinite(skill) || skill < 0 || !validAmount(minimum) ||
        !Number.isFinite(difficulty) || difficulty < 0 ||
        !['rolled', 'deterministic'].includes(mode) || !['correct', 'graded'].includes(commitment) ||
        !record(requirements) || !record(available) || !validCosts(successCosts) || !validCosts(failureCosts)) {
      return {eligible: false, code: 'invalid-job'};
    }
    const missing = Object.entries(requirements).filter(([, met]) => met !== true).map(([id]) => id);
    const requiredStock = {...successCosts};
    for (const [id, count] of Object.entries(failureCosts)) {
      requiredStock[id] = Math.max(Object.hasOwn(requiredStock, id) ? requiredStock[id] : 0, count);
    }
    const shortages = Object.entries(requiredStock).flatMap(([id, count]) => {
      const onHand = Object.hasOwn(available, id) && validAmount(available[id]) ? available[id] : 0;
      return count > onHand ? [{id, required: count, available: onHand}] : [];
    });
    const code = skill < minimum ? 'skill' : missing.length ? 'requirements' : shortages.length ? 'supplies' : null;
    const correctChance = mode === 'deterministic' ? 100 : battle.gradedOdds(skill, difficulty, 'correct').p;
    return {
      eligible: !code, code, skill, minimum, difficulty, mode, commitment, missing, shortages, correctChance,
      successCosts: {...successCosts}, failureCosts: {...failureCosts}
    };
  }

  // Resolve using a freshly validated quote inside the activity's receipt
  // transaction. Graded jobs retain their native commitment and odds rules.
  function resolve(job, grade, roll, {origin, bonusPercent=0} = {}) {
    const automatic=origin==='automatic';
    if (!job?.eligible) return {result: 'blocked', code: job?.code || 'invalid-job', costs: {}};
    if (!automatic && (!grade || grade.err || (!grade.ok && (job.commitment !== 'graded' || job.mode === 'deterministic' ||
        !['close', 'partial', 'wrong'].includes(grade.grade))))) return {result: 'pending', costs: {}};
    if (job.mode === 'rolled' && (!Number.isFinite(roll) || roll < 0 || roll >= 1)) {
      return {result: 'blocked', code: 'invalid-roll', costs: {}};
    }
    const baseChance = automatic || grade.ok ? job.correctChance : battle.gradedOdds(job.skill, job.difficulty, grade.grade, grade.share).p;
    const chance = grade?.ok&&job.mode==='rolled' ? Math.min(95,baseChance*(1+Math.min(20,Math.max(0,bonusPercent))/100)) : baseChance;
    const success = job.mode === 'deterministic' || roll * 100 < chance;
    return {
      result: success ? 'success' : 'failure',
      chance,
      ...(bonusPercent ? {baseChance} : {}),
      costs: {...(success ? job.successCosts : job.failureCosts)}
    };
  }

  return {standardForgeMinimum, quote, resolve};
})();
if (typeof module !== 'undefined') module.exports = ProfessionWork;
