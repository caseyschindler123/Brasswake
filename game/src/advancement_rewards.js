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
  // The same creature and depth always award the same base, even after a cap unlock.
  // Most sites share a row. Dungeon leeches and outdoor elites have distinct bodies.
  const creatureXP = new Map();
  // Match the exact keys from CreatureCombatProfiles, including lairs and leaders.
  for (const [xp,keys] of [
    [6, ['b101@1','b203@2','b204@2','b502@2','b702@2','dungeon:1:b101@1','dungeon:1:d11@1','dungeon:2:b202@2']],
    [7, ['b104@1','b202@2','b205@2','dungeon:1:b104@1','dungeon:1:b104@2','dungeon:1:l04@2','dungeon:2:b205@2','dungeon:3:tomb-beetle@2','dungeon:4:burrow-bat@3','dungeon:4:d41@3','lair:L1a:l04@2','lair:L2a:b205@2','lair:L2b:b205@2','lair:L7b:l21@2','leader:L1a:l05@2','leader:L2a:l08@2']],
    [8, ['b201@2','dungeon:2:b201@2','dungeon:2:b201@3','elite:b101@1','lair:L2a:b201@2','lair:L2b:b201@2']],
    [9, ['elite:b104@1','elite:b202@2','elite:b203@2','elite:b204@2','elite:b205@2','elite:b502@2','elite:b702@2']],
    [10, ['b303@3','b304@3','b601@3','b704@3','camp:L1a:cove-sentry@3','camp:L2b:reedback-leech@3','dungeon:1:cove-sentry@3','dungeon:2:d21@3','dungeon:2:reedback-leech@3','dungeon:3:b304@3','dungeon:3:l16@3','dungeon:4:d41@4','dungeon:5:cinder-mouse@4','lair:L1a:l06@3','lair:L3a:l06@3','lair:L3b:b303@3','lair:L4a:l06@3','lair:L6a:b601@3','lair:L8a:l29@3']],
    [11, ['b301@3','b302@3','b503@3','camp:L1a:wreck-hook@3','dungeon:1:d12@3','dungeon:2:l09@3','dungeon:3:b302@3','dungeon:3:d31@3','dungeon:5:b502@4','elite:b201@2','lair:L1a:l07@3','lair:L2a:l09@3','lair:L2b:l09@3','leader:L2b:l09@3','leader:L3a:l07@3']],
    [13, ['b404@4','dungeon:2:d22@4','dungeon:2:l08@5','dungeon:3:d32@4','dungeon:4:b404@4','dungeon:6:cave-moth@5','lair:L3b:l02@4','lair:L4a:l02@4','lair:L7a:l02@4']],
    [15, ['elite:b301@3','elite:b302@3','elite:b303@3','elite:b304@3','elite:b503@3','elite:b601@3','elite:b704@3']],
    [16, ['b401@4','b402@4','b403@4','b602@4','dungeon:1:barnacle-warden@4','dungeon:2:sluice-maw@4','dungeon:3:barrow-champion@5','dungeon:4:b403@4','dungeon:4:d42@4','dungeon:4:l10@4','dungeon:5:b503@4','dungeon:5:d51@4','lair:L3a:l01@4','lair:L3b:l01@4','lair:L4a:l01@4','lair:L6a:b602@4','lair:L6a:l10@4','lair:L8a:l31@4','leader:L3b:l03@4','leader:L4a:l03@4']],
    [17, ['b504@5','dungeon:1:wreck-diver@5','dungeon:2:mire-crocodile@5','dungeon:3:cairn-hound@5','dungeon:3:d32@5','dungeon:5:b503@5','dungeon:5:b504@5','dungeon:5:d51@5','dungeon:5:rivet-thrower@5','dungeon:6:d61@5','dungeon:6:quartz-beetle@5','lair:L5a:l13@5','lair:L5b:l13@5','leader:L5b:l13@5']],
    [18, ['dungeon:4:d42@5','dungeon:5:d52@5']],
    [19, ['dungeon:3:great-cairn-hound@5','dungeon:4:blind-burrower@5','dungeon:4:silk-weaver@5']],
    [22, ['dungeon:7:l21@6','dungeon:7:snow-rat@6','elite:b401@4','elite:b402@4','elite:b403@4','elite:b404@4','elite:b602@4']],
    [23, ['camp:L4a:hedge-stalker@6','dungeon:4:hedge-stalker@6','dungeon:6:b601@6','dungeon:7:b702@6','elite:b504@5']],
    [24, ['dungeon:5:d51@6','dungeon:6:chime-bat@6','dungeon:7:b704@6','dungeon:7:d71@6']],
    [25, ['dungeon:4:silk-hunter@6','dungeon:5:bellows-drake@6','dungeon:5:d52@6','dungeon:6:b602@6','dungeon:7:d72@6','lair:L6b:l17@6','lair:L6b:l18@6','lair:L6b:l19@6','leader:L6b:l20@6']],
    [26, ['b501@5','b603@6','dungeon:1:bell-wraith@6','dungeon:3:l15@6','dungeon:6:b603@6','dungeon:6:d62@6']],
    [27, ['dungeon:3:oathbound-knight@6','dungeon:5:iron-ram@6']],
    [28, ['dungeon:2:root-strangler@6','dungeon:4:l11@6','leader:L6a:l11@6']],
    [29, ['camp:L5a:cinder-drake@6','camp:L5b:cinder-drake@6']],
    [32, ['b604@6','camp:L5a:slag-ram@6','dungeon:6:b604@6','dungeon:8:bookworm@7','dungeon:8:l29@7']],
    [33, ['dungeon:5:vent-custodian@6','dungeon:8:d82@7','dungeon:8:paper-moth@7']],
    [34, ['camp:L5a:ashwing-wyvern@7','camp:L5b:ashwing-wyvern@7','dungeon:8:d81@7','dungeon:8:l31@7']],
    [35, ['b701@7','dungeon:7:shelf-stalker@7','elite:b501@5','elite:b603@6','lair:L7b:l22@7','leader:L7b:l24@7']],
    [36, ['dungeon:8:l30@7','dungeon:8:redactor@7','lair:L8a:l30@7']],
    [37, ['camp:L5a:kiln-sentinel@7','dungeon:1:drowned-bailiff@7']],
    [39, ['b703@7','dungeon:7:l12@7','dungeon:7:l23@7','lair:L7a:b703@7','lair:L7a:l12@7','lair:L7b:l23@7','leader:L7a:l12@7']],
    [40, ['dungeon:5:dross-breaker@7']],
    [41, ['camp:L5a:ashwing-dragon@7']],
    [43, ['elite:b604@6']],
    [45, ['camp:L5a:foundry-juggernaut@8','dungeon:5:foundry-juggernaut@8']],
    [47, ['b801@8','b802@8','b803@8','dungeon:2:flood-eel@8','dungeon:3:marrow-stalker@8','dungeon:5:iron-mantis@8','dungeon:6:echo-hunter@8','dungeon:7:whiteout-stalker@8','elite:b701@7','lair:L8a:l25@8','lair:L8a:l26@8','lair:L8a:l27@8','lair:L8a:l32@8','leader:L5a:l14@8','leader:L8a:l28@8']],
    [49, ['dungeon:1:wreck-siren@8','dungeon:3:funeral-bellringer@8','dungeon:4:spore-shepherd@8','dungeon:5:crucible-tender@8','dungeon:6:deep-seam-shade@8','dungeon:6:prism-weaver@8','dungeon:7:glacier-seer@8','dungeon:8:charter-wraith@8']],
    [50, ['dungeon:1:anchor-crab@8','dungeon:2:drowned-colossus@8','dungeon:4:hollowback@8','dungeon:8:brass-bailiff@8']],
    [52, ['dungeon:1:keelbreaker@8','dungeon:2:weir-hydra@8','dungeon:3:ossuary-giant@8','dungeon:4:root-dragon@8','dungeon:5:walking-furnace@8','dungeon:6:geode-wyrm@8','dungeon:7:rime-mammoth@8','dungeon:8:iron-librarian@8']],
    [53, ['elite:b703@7']],
    [54, ['camp:L8a:charter-enforcer@8']],
    [56, ['camp:L8a:vault-tome-golem@8','dungeon:8:vault-tome-golem@8']],
    [57, ['dungeon:8:registry-automaton@8']],
    [63, ['elite:b801@8','elite:b802@8','elite:b803@8']],
    [70, ['b804@8','dungeon:8:b804@8']],
    [94, ['elite:b804@8']],
  ]) for (const key of keys) {
    // Pay the return trip through a dungeon. The premium is tied to that
    // encounter, and never depends on the hero, level, or party.
    const rate=key.startsWith('dungeon:')?1.5:xp>=10?1.06:1;
    creatureXP.set(key,Math.round(xp*rate));
  }
  function killXP(danger, key) {
    if(!Number.isFinite(danger)||danger<0)return 0;
    if(creatureXP.has(key))return creatureXP.get(key);
    // Legacy events, wildlife, trials and other foes without a species entry.
    const raw=Math.round(98*(Math.max(1,danger)/90)**2.35);
    return danger<8?1:danger<20?8:danger<32?12:Math.max(13,Math.round(4+raw*.42));
  }
  const storyXP = circle => story[circle] || 0;
  const professionXP = (family, circle) =>
    Object.hasOwn(familyScale, family) ? Math.floor(((professionBase[circle] || 0) * familyScale[family] + 50) / 100) : 0;

  // Pacing applies to new repeatable outcomes. Existing XP, levels and the
  // approved level thresholds are independent of these rates.
  const lateProfessionPercent = [42, 44, 46, 45];
  function pacedXP(base, level, source, family, tier) {
    if (!base || source === 'kill' || family === 'career' || level >= 70) return base;
    let percent = 100;
    if (level >= 50) {
      percent = lateProfessionPercent[Math.floor((level - 50) / 5)];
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
