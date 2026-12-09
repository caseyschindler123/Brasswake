/* Optional physical finds for a settled manual fishing cast. */
const FishingRewards = (() => {
  const catalog = typeof FishingCatalog === 'undefined' ? require('./fishing_catalog') : FishingCatalog;
  const range = 2 ** 32;
  const bands = [
    // Rank, coins, supplies, practical magic, rare or better (basis points).
    [0, 700, 300, 0, 0],
    [20, 900, 500, 50, 0],
    [45, 1000, 600, 150, 40],
    [70, 1100, 700, 300, 100],
    [95, 1200, 800, 500, 250],
    [100, 1200, 800, 600, 350],
  ];
  const kinds = ['coins', 'supply', 'magic', 'rare'];
  const slots = ['weapon', 'weapon', 'armor', 'shield', 'head', 'hands', 'feet', 'cloak'];
  const unit = value => Number.isFinite(value) && value >= 0 && value < 1;

  function validDraw(draw) {
    return draw?.version === 1 && unit(draw.roll) &&
      Number.isInteger(draw.seed) && draw.seed >= 0 && draw.seed < range;
  }

  function reserve(random) {
    const roll = random(), gear = random();
    return unit(roll) && unit(gear) ? Object.freeze({ version:1, roll, seed:Math.floor(gear * range) }) : null;
  }

  function seeded(seed) {
    let state = seed;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / range;
    };
  }

  function optionalKind(rank, roll, school) {
    const [, ...odds] = bands.findLast(([gate]) => rank >= gate);
    if (school === 'seam') odds[3] *= 1.25;
    else if (school === 'trophy' && rank >= 100) odds[3] = 450;
    let cutoff = 0;
    for (let i = 0; i < kinds.length; i++) {
      cutoff += odds[i];
      if (roll < cutoff / 10000) return kinds[i];
    }
    return null;
  }

  function rareGrade(rank, draw) {
    if (rank < 70 || (rank < 95 && draw < .80) || draw < .20) return 'rare';
    return rank < 95 || draw < .95 ? 'epic' : 'legendary';
  }

  function gearFind(id, kind, rank, danger, random, makeItem) {
    if (typeof makeItem !== 'function') return null;
    const magic = kind === 'magic';
    const rarity = magic ? 'uncommon' : rareGrade(rank, random());
    const cap = magic ? (rank < 45 ? 2 : rank < 70 ? 3 : rank < 95 ? 4 : 5)
      : (rank < 70 ? 4 : rank < 95 ? 6 : 8);
    const tier = Math.max(1, Math.min(danger, cap));
    const slot = slots[Math.floor(random() * slots.length)];
    const item = makeItem(rarity, tier, slot, null, { id, random, luck:0, source:'fishing', fishingMagic:magic });
    if (item?.id !== id || item.rarity !== rarity || (magic && !item.equipment?.enchantment)) return null;
    return { id, kind, count:1, ref:{ store:'inv', value:item }, name:item.name };
  }

  // The caller supplies the committed disposition and the original Collector window,
  // checked before recording the catch. Only the cast transaction may retain a find.
  function select(ended, settlement, makeItem) {
    if (ended?.status !== 'landed' || typeof ended.id !== 'string' || !/^.+:cast:[1-9]\d*$/.test(ended.id) ||
        settlement?.kept !== true || settlement.rareRigAwarded !== false ||
        settlement.collectorOpportunity !== false) return null;

    const { candidate, context, skill } = ended;
    const row = catalog.get(candidate?.id);
    if (candidate?.kind !== 'bite' || !validDraw(candidate.find) || row?.method !== 'hook' ||
        row.value === 'legendary' || row.denominator || !Number.isFinite(skill) || skill < 0 ||
        !Number.isInteger(context?.region) || context.region < 1 || context.region > 8) return null;

    const danger = Math.max(catalog.rewardTier(context.region, skill), row.sqlCircle);
    const rank = Math.min(skill, danger <= 2 ? 45 : danger <= 5 ? 70 : 100);
    const kind = optionalKind(rank, candidate.find.roll, catalog.schoolKind(context.school));
    if (!kind) return null;

    const id = 'fish-find:' + ended.id;
    const random = seeded(candidate.find.seed);
    if (kind === 'coins') {
      const count = 1 + Math.floor(random() * 4);
      return { id, kind, count, ref:{ store:'coinage', key:'gold' }, name:count === 1 ? 'Gold coin' : 'Gold coins' };
    }
    if (kind === 'supply') {
      const bandage = random() < .70;
      const ref = bandage ? { store:'bandages' } : { store:'food', key:'loaf' };
      return { id, kind, count:1, ref, name:bandage ? 'Bandage' : 'Dark bread' };
    }
    return gearFind(id, kind, rank, danger, random, makeItem);
  }

  return Object.freeze({ reserve, validDraw, select });
})();

if (typeof module !== 'undefined' && module.exports) module.exports = FishingRewards;
