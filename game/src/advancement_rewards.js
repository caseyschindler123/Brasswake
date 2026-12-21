/* Progression policy for actual gameplay outcomes and authored rewards. */
const AdvancementRewards = (() => {
  const story = [0, 50, 100, 150, 200, 250, 300, 350, 600];
  const professionBase = [0, 5, 18, 36, 54, 78, 107, 133, 150];
  const familyScale = Object.freeze({
    field: 125, harvest: 125, nursery: 100, crop: 160, craft: 135, fish: 83,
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

  // Pacing applies to new repeatable outcomes. Existing XP, levels and the
  // approved level thresholds are independent of these rates.
  const lateCombatPercent = [14, 15, 15, 17];
  const lateProfessionPercent = [42, 44, 46, 45];
  function pacedXP(base, level, source, family, tier) {
    if (!base || family === 'career' || level >= 70) return base;
    let percent = 100;
    if (level >= 50) {
      const bands = source === 'kill' ? lateCombatPercent : lateProfessionPercent;
      percent = bands[Math.floor((level - 50) / 5)];
    } else if (source === 'kill' && level >= 32) {
      percent = level < 45 ? 66 : 72;
    } else if (source === 'profession' && level >= 10) {
      if (family === 'crop') percent = 150;
      if (family === 'field' && tier >= 2) percent = 145;
    }
    return Math.max(1, Math.round(base * percent / 100));
  }

  // Career contracts pay for the stage's locked productive interval. The
  // permit tier limits what repeatable introductory work can earn.
  const careerTierRates = Object.freeze([300, 850, 2150, 2800, 3000, 3000]);
  const careerLevelRates = Object.freeze([
    [1, 280], [5, 450], [10, 1125], [20, 1700], [30, 2250], [40, 2550],
    [50, 880], [55, 860], [60, 895], [65, 900],
  ]);
  function careerXP(level, tier, productiveMs) {
    if (!Number.isInteger(level) || level < 1 || level > 70 ||
        !Number.isInteger(tier) || !careerTierRates[tier - 1] ||
        !Number.isSafeInteger(productiveMs) || productiveMs < 60000 || productiveMs > 45 * 60000) return 0;
    const [, levelRate] = careerLevelRates.findLast(([at]) => level >= at);
    return Math.round(Math.min(levelRate, careerTierRates[tier - 1]) * productiveMs / 3600000);
  }

  function careerAdvancement(job, receipt, rank) {
    const serial = Number(/^career-(\d+)$/.exec(job?.id)?.[1]);
    if (!job || !receipt?.complete || receipt.id !== job.id + '-' + (job.stages - 1) ||
        job.stage !== job.stages || rank < 95 || !Number.isFinite(rank) ||
        (job.tier !== 4 || job.minutes !== 32) && (job.tier !== 5 || job.minutes !== 45)) return null;
    return Number.isSafeInteger(serial) && serial > 0 ? {source:'career', circle:8, serial, minutes:job.minutes} : null;
  }

  function outcomeBoost({ rawLearn, studyActive, restedActive, libertyCap }) {
    const equipment = Math.max(0, Math.min(.10, finiteNumber(rawLearn) / 400));
    const study = libertyCap ? .10 : studyActive ? .025 : 0;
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

  // Provisional productive receipt minutes. Calibrate with the W8 earned routes.
  const guaranteeMinutes = Object.freeze({55: 240, 60: 360, 65: 480, 70: 600});
  const receiptMinutes = Object.freeze({combat: 12, profession: 24});

  function guaranteeView(state, cap) {
    const target = cap + 5;
    const required = guaranteeMinutes[target];
    if (!required) return null;
    const saved = state?.version === 1 && state.target === target ? state.minutes : 0;
    const minutes = Number.isSafeInteger(saved) && saved >= 0 ? Math.min(saved, required) : 0;
    return {target, required, minutes, ready: minutes >= required};
  }

  function creditGuarantee(state, cap, {source, circle, serial, minutes}) {
    const view = guaranteeView(state, cap);
    const credit = source === 'career' && [32, 45].includes(minutes) ? minutes :
      Object.hasOwn(receiptMinutes, source) ? receiptMinutes[source] : 0;
    if (!view || circle !== 8 || !credit ||
        !Number.isSafeInteger(serial) || serial < 1) return state;
    const previous = state?.version === 1 ? state.last?.[source] || 0 : 0;
    if (serial <= previous) return state;
    return {
      version: 1, target: view.target, minutes: Math.min(view.required, view.minutes + credit),
      last: {...(state?.version === 1 ? state.last : undefined), [source]: serial}
    };
  }

  return Object.freeze({ killXP, storyXP, professionXP, outcomeBoost, boost, award, roll, price, item, equipLevel,
    careerXP, careerAdvancement, guaranteeView, creditGuarantee, pacedXP });
})();

if (typeof module !== 'undefined') module.exports = AdvancementRewards;
