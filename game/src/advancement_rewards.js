/* Progression policy for actual gameplay outcomes and authored rewards. */
const AdvancementRewards = (() => {
  const story = [0, 50, 100, 150, 200, 250, 300, 350, 600];
  const professionBase = [0, 5, 18, 36, 54, 78, 107, 133, 150];
  const familyScale = Object.freeze({
    field: 100, harvest: 100, nursery: 100, crop: 120, craft: 135, fish: 83,
    theft: 145, recovery: 145, tame: 550,
  });
  const kinds = Object.freeze([
    { id: 'retrain', name: 'Retraining Scroll', circle: 3, probability: .08, prices: [1500] },
    { id: 'combined', name: 'Combined Skill-Cap Tome', circle: 5, probability: .02, prices: [15000] },
    { id: 'mastery', name: 'Power Scroll', circle: 7, probability: .01, prices: [12000, 24000, 36000, 48000] },
    { id: 'level', name: 'Level-Cap Tome', circle: 8, probability: .005, prices: [50000, 75000, 100000, 125000] },
  ]);
  const finiteNumber = value => Number.isFinite(value) ? value : 0;
  const rows = new Map(kinds.map(row => [row.id, row]));
  const killXP = danger => Number.isFinite(danger) ? Math.max(1, Math.round(98 * (Math.max(1, danger) / 90) ** 2.35)) : 0;
  const storyXP = circle => story[circle] || 0;
  const professionXP = (family, circle) =>
    Object.hasOwn(familyScale, family) ? Math.floor(((professionBase[circle] || 0) * familyScale[family] + 50) / 100) : 0;

  function outcomeBoost({ rawLearn, studyActive, restedActive }) {
    const equipment = Math.max(0, Math.min(.10, finiteNumber(rawLearn) / 400));
    const study = studyActive ? .025 : 0;
    const rested = restedActive ? .025 : 0;
    return { equipment, study, rested, total: Math.min(.125, equipment + study + rested) };
  }
  const boost = ({ rawLearn, studyUntil, restUntil, now }) =>
    outcomeBoost({ rawLearn, studyActive: studyUntil > now, restedActive: restUntil > now });

  function award(base, bonus = 0, eligibleShare = 1) {
    if (!Number.isSafeInteger(base) || base < 1) return 0;
    return Math.round(base * (1 + Math.max(0, Math.min(.125, finiteNumber(bonus)))) * eligibleShare);
  }

  function roll(source, circle, draw) {
    if (!['combat', 'profession'].includes(source) || !(draw >= 0 && draw < 1)) return null;
    const multiplier = source === 'combat' ? 1 : 2;
    let left = 0;
    for (const row of kinds) {
      const right = left + row.probability * multiplier;
      if (draw >= left && draw < right) return circle >= row.circle ? row.id : null;
      left = right;
    }
    return null;
  }

  function price(kind, tier = 1) {
    return rows.get(kind)?.prices[tier - 1] || 0;
  }

  function item(kind, { id, tier = 1, skill, skillName = skill } = {}) {
    if (typeof id !== 'string' || !id || !price(kind, tier) || (kind === 'mastery' && !skill)) return null;
    const cap = kind === 'level' ? 50 + 5 * tier : kind === 'mastery' ? 100 + 5 * tier : null;
    let name = rows.get(kind).name;
    if (kind === 'mastery') name += ' · ' + skillName + ' ' + cap;
    if (kind === 'level') name += ' · ' + cap;
    const advancement = { kind, tier };
    if (cap) advancement.cap = cap;
    if (kind === 'mastery') advancement.skill = skill;
    return { id, slot: 'advancement', tier, name, rarity: 'rare', ic: 'scroll', stats: {}, advancement, value: price(kind, tier) };
  }

  function equipLevel(item, material) {
    if (!item || !['weapon', 'shield', 'armor', 'head', 'hands', 'feet', 'cloak'].includes(item.slot) || item.trophy) return 1;
    if (Number.isSafeInteger(item.equipLevel)) return item.equipLevel;
    const tier = material?.tier || item.tier || 1;
    return tier >= 8 ? 32 : tier >= 6 ? 20 : 1;
  }

  return Object.freeze({ killXP, storyXP, professionXP, outcomeBoost, boost, award, roll, price, item, equipLevel });
})();

if (typeof module !== 'undefined') module.exports = AdvancementRewards;
