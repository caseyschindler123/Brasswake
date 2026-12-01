/* Opposed combat skill for the two regional Dev trials. SQL and equipment use the ordinary combat pipeline. */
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
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  // Equipped damage and supplies let a prepared character overcome a stronger guard.
  const delta = (skill, bout) => (Number.isFinite(skill) ? skill : 0) - bout.guardSkill;
  const resourceKeys = ['hp', 'mana', 'stamina', 'prepared', 'bandages', 'tonics'];

  function profile(region, kind) {
    if (kind !== 'keeper' && kind !== 'dojo') return null;
    return profiles[region]?.[kind] || null;
  }

  function attack(skill, bout) {
    const gap = delta(skill, bout);
    return {
      accuracy: clamp(78 + gap * (gap < 0 ? 4.4 : 1.15), 18, 93),
      power: clamp(gap < 0 ? Math.exp(gap * bout.guard * 1.9) : 1 + gap * .016, .12, 1.45),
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
    return Object.fromEntries(resourceKeys.map(key => [key, state[key]]));
  }

  return Object.freeze({ profile, attack, guardLimited, enemyAccuracy, enemyDamage, boutResources });
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SliceTrials;
