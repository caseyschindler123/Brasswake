/* Opposed combat skill for regional trials. SQL and equipment use the ordinary combat pipeline. */
const SliceTrials = (() => {
  const profiles = {
    1: {
      keeper: Object.freeze({ opposed: 50, guardSkill: 52.5, health: 145, damage: 1.60, range: 8, guard: .142 }),
      dojo: Object.freeze({ opposed: 50, guardSkill: 52.5, health: 128, damage: 1.76, range: 8, guard: .142 }),
    },
    2: {
      keeper: Object.freeze({ opposed: 60, guardSkill: 66, health: 124, damage: 1.23, range: 8, guard: .084 }),
      dojo: Object.freeze({ opposed: 60, guardSkill: 66, health: 114, damage: 1.41, range: 8, guard: .084 }),
    },
  };
  const ratings = [0, 50, 60, 68, 76, 83, 89, 95, 97];
  const keeperHealth = [0, 145, 124, 132, 142, 154, 166, 176, 190];
  const dojoHealth = [0, 128, 114, 132, 148, 166, 184, 206, 220];
  const dojoDamage = [0, 1.76, 1.41, 1.22, 1.18, 1.15, 1.12, 1.1, 1.19];
  const finalGuard = {
    guardSkill: 103.6,
    unyieldingThrough: 85,
    // Fencing’s shorter recovery gives it more strikes per live second.
    disciplinePower: Object.freeze({ swords: 1.035, fencing: .62, archery: 1.15, magery: .96 }),
  };
  for (let region = 1; region <= 8; region++) {
    const opposed = ratings[region];
    const common = { opposed, guardSkill: opposed + 4, range: 8, guard: .105 };
    const trials = profiles[region] ||= {
      keeper: Object.freeze({ ...common, health: keeperHealth[region], damage: 1.06, crushing: region >= 5,
        ...(region === 8 && { guardSkill: 103.5 }) }),
      dojo: Object.freeze({ ...common, health: dojoHealth[region], damage: dojoDamage[region],
        crushing: region >= 5, ...(region === 8 && finalGuard) }),
    };
    trials.examiner = Object.freeze({ ...common, health: keeperHealth[region] + 10, damage: 1.02,
      crushing: region >= 5, ...(region === 8 && { unyieldingThrough: 45 }) });
    const mastery = 104 + Math.floor((region - 1) / 2) * 5;
    trials.mastery = Object.freeze({ opposed: mastery, guardSkill: region === 8 ? 124 : mastery, health: 190 + region * 12,
      damage: 1.18, range: 8, guard: .12, crushing: region >= 5,
      ...(region === 8 && { disciplinePower: Object.freeze({ swords: .94, fencing: .8, archery: .96 }) }) });
    Object.freeze(trials);
  }
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  // Equipped damage and supplies let a prepared character overcome a stronger guard.
  const delta = (skill, bout) => (Number.isFinite(skill) ? skill : 0) - bout.guardSkill;
  const resourceKeys = ['hp', 'mana', 'stamina', 'prepared', 'bandages', 'tonics'];

  function profile(region, kind) {
    const trials = profiles[region];
    return trials && Object.hasOwn(trials, kind) ? trials[kind] : null;
  }

  function recommendedSkill(region, trial) {
    if(!trial)return null;
    return trial.opposed - (region===2?0:region>=6?4:2);
  }

  function rankAvailable(state, region) {
    return region === 1 || (region >= 2 && region <= 8 &&
      !!(state.dj?.[region]?.ranked || state.dj?.[region - 1]?.ranked));
  }

  const sponsored = state => !!(state.trialsSponsor==='hesper'||state.trialsSponsor==='varrick'||
    state.won||Object.values(state.boss||{}).some(Boolean));

  function sponsor(state,source) {
    if (sponsored(state)) return false;
    if (source!=='varrick'&&(source!=='hesper'||!state.dj?.[1]?.ranked)) return false;
    state.trialsSponsor=source;
    return true;
  }

  function councilRequirement(state) {
    if ([1, 2, 3, 4, 5, 6, 7].some(region => !state.boss?.[region])) return 'marks';
    if (!state.won && !state.boss?.[8] && !state.dj?.[8]?.ranked) return 'dojo';
    return null;
  }

  const guardHolds = (skill, trial) => !!trial && trial.unyieldingThrough !== undefined &&
    (Number.isFinite(skill) ? skill : 0) <= trial.unyieldingThrough;

  const deepNovice = (enemy, opponent, skill, defense) => enemy.inst?.dungeon && enemy.floor > 0 &&
    opponent?.hostile && skill <= 40 && defense <= 12;

  function attack(skill, bout, discipline) {
    const gap = delta(skill, bout);
    return {
      accuracy: clamp(78 + gap * (gap < 0 ? 4.4 : 1.15), 18, 93),
      power: clamp(gap < 0 ? Math.exp(gap * bout.guard * 1.9) : 1 + gap * .016, .12, 1.45) *
        (bout.disciplinePower?.[discipline] ?? 1),
    };
  }

  function guardLimited(power, damage, maxHp) {
    return power <= .2 && damage > 0 && damage <= maxHp * .1;
  }

  function enemyAccuracy(skill, bout, modifier = 0) {
    return clamp(55 - delta(skill, bout) * 1.7 + modifier, 30, 88);
  }

  function enemyDamage(skill, bout) {
    return bout.damage * clamp(1 - delta(skill, bout) * .026, .75, 1.6);
  }

  function boutResources(state) {
    const snapshot=Object.fromEntries(resourceKeys.map(key=>[key,state[key]]));
    if(Object.hasOwn(state,'healingRecovery'))snapshot.healingRecovery=state.healingRecovery;
    return snapshot;
  }

  return Object.freeze({ profile, recommendedSkill, rankAvailable, sponsored, sponsor, councilRequirement, guardHolds, deepNovice, attack, guardLimited, enemyAccuracy, enemyDamage, boutResources });
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SliceTrials;
