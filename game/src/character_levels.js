/* Character-owned level, allocation, and advancement rules. */
const CharacterLevels = (() => {
  const rules = typeof Progression !== 'undefined' ? Progression : require('./progression');
  const rewards = typeof AdvancementRewards !== 'undefined' ? AdvancementRewards : require('./advancement_rewards');
  const ERA = 1;
  const MAX_SKILLS = 700;
  const TOME_POINTS = 10;
  const CORRECTION_ID = 'creation';
  const CAP_TIERS = [50, 55, 60, 65, 70];
  const SCROLL_TIERS = [105, 110, 115, 120];
  const RETRAIN_LIMIT = {skills: 10, stats: 2};
  const ITEM_KIND = {level: 'level-cap-tome', combined: 'combined-tome', mastery: 'skill-scroll', retrain: 'retraining-scroll'};
  const ITEM_FAMILY = Object.fromEntries(Object.entries(ITEM_KIND).map(([family, kind]) => [kind, family]));
  const START_SKILLS = {
    warrior: {swords: 40, healing: 30},
    thief: {fencing: 30, stealing: 25, hiding: 15},
    crafter: {smith: 40, carpentry: 30},
    mage: {magery: 40, alchemy: 30}
  };

  // Cumulative XP, ordinary skill and stat budgets, then individual skill and stat ceilings.
  const schedule = [
    [0, 70, 120, 45, 60],
    [52, 78, 122, 46, 60],
    [179, 87, 124, 47, 61],
    [384, 95, 126, 48, 62],
    [667, 104, 128, 50, 63],
    [1026, 112, 130, 51, 64],
    [1462, 121, 132, 53, 64],
    [1975, 130, 135, 55, 65],
    [2564, 138, 137, 58, 66],
    [3231, 147, 139, 60, 67],
    [3976, 155, 141, 61, 68],
    [4796, 164, 143, 62, 68],
    [5694, 172, 145, 63, 69],
    [6669, 181, 147, 64, 70],
    [7720, 190, 150, 65, 71],
    [8849, 198, 152, 66, 72],
    [10054, 207, 154, 67, 73],
    [11336, 215, 156, 68, 73],
    [12696, 224, 158, 69, 74],
    [14133, 232, 160, 70, 75],
    [15646, 241, 162, 71, 76],
    [17235, 250, 165, 72, 77],
    [18903, 258, 167, 73, 77],
    [20647, 267, 169, 74, 78],
    [22468, 275, 171, 75, 79],
    [24366, 284, 173, 76, 80],
    [26341, 292, 175, 77, 81],
    [28393, 301, 177, 78, 82],
    [30521, 310, 180, 79, 82],
    [32727, 318, 182, 80, 83],
    [35009, 327, 184, 81, 84],
    [37370, 335, 186, 82, 85],
    [39806, 344, 188, 83, 86],
    [42319, 352, 190, 84, 86],
    [44910, 361, 192, 85, 87],
    [47577, 370, 195, 86, 88],
    [50322, 378, 197, 87, 89],
    [53143, 387, 199, 88, 90],
    [56042, 395, 201, 90, 91],
    [59016, 404, 203, 91, 91],
    [62068, 412, 205, 93, 92],
    [65198, 421, 207, 95, 93],
    [68403, 430, 210, 96, 94],
    [71686, 438, 212, 97, 95],
    [75046, 447, 214, 98, 95],
    [78483, 455, 216, 98, 96],
    [81997, 464, 218, 98, 97],
    [85588, 472, 220, 99, 98],
    [89255, 481, 222, 99, 99],
    [93000, 490, 225, 100, 100],
    [97600, 494, 226, 101, 100],
    [102400, 498, 227, 102, 100],
    [107400, 502, 228, 103, 100],
    [112600, 506, 229, 104, 100],
    [118000, 510, 230, 105, 100],
    [123600, 514, 231, 106, 100],
    [129400, 518, 232, 107, 100],
    [135400, 522, 233, 108, 100],
    [141600, 526, 234, 109, 100],
    [148000, 530, 235, 110, 100],
    [155100, 534, 236, 111, 100],
    [162400, 538, 237, 112, 100],
    [169900, 542, 238, 113, 100],
    [177600, 546, 239, 114, 100],
    [185500, 550, 240, 115, 100],
    [195100, 554, 241, 116, 100],
    [204900, 558, 242, 117, 100],
    [214900, 562, 243, 118, 100],
    [225100, 566, 244, 119, 100],
    [235500, 570, 245, 120, 100],
  ];
  const table = Object.freeze(schedule.map(([totalXp, ordinarySkills, totalStats, individualSkill, individualStat], index) => {
    const previous = schedule[index - 1];
    return Object.freeze({
      level: index + 1, totalXp, xpCost: totalXp - (previous?.[0] ?? 0),
      ordinarySkills, skillAward: ordinarySkills - (previous?.[1] ?? 0),
      totalStats, statAward: totalStats - (previous?.[2] ?? 0), individualSkill, individualStat
    });
  }));

  const own = (object, key) => Object.hasOwn(object, key);
  const record = value => Object.prototype.toString.call(value) === '[object Object]';
  const integer = (value, min = 0, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= min && value <= max;
  const id = value => typeof value === 'string' && value.trim() === value && value.length > 0 && !own(Object.prototype, value);
  const refusal = (code, details = {}) => ({ok: false, code, ...details});
  const rowAt = level => table[level - 1];
  const budget = (row, tomes) => Math.min(MAX_SKILLS, row.ordinarySkills + tomes * TOME_POINTS);
  const rankTotal = ranks => Object.values(ranks).reduce((sum, value) => sum + value, 0);
  const skillEligible = key => rules.ids.includes(key);
  const recurringSource = source => source === 'kill' || source === 'profession';
  const isStat = mode => mode === 'stats';

  function newProgression(preset, weapon) {
    if (typeof preset !== 'string' || !own(START_SKILLS, preset)) throw new RangeError('Unknown character preset');
    return {
      weaponSplit:{v:1},
      sk: preset==='warrior'&&['archery','axes','maces'].includes(weapon) ? {[weapon]:START_SKILLS.warrior.swords,healing:START_SKILLS.warrior.healing} : {...START_SKILLS[preset]},
      attr: Object.fromEntries(rules.stats.map((key, index) => [key, rules.presets[preset][index]])),
      progression: {
        era: ERA, revision: 0, xp: 0, unlockedCap: 50, combinedTomes: 0, skillScrolls: {},
        correctionRemaining: RETRAIN_LIMIT.skills, retraining: {}, xpReceipts: {}, storyClaims: []
      }
    };
  }

  // Preserve pre-split handling until the owner chooses a point-neutral distribution.
  // No inferred ownership from shop stock, other world residents or a displayed preview.
  function migrateWeapons(s) {
    if (s.weaponSplit?.v===1) return;
    const roles=typeof Techniques!=='undefined'?Techniques:require('./techniques');
    const found=new Set(), seen=new WeakSet();
    function owned(value) {
      if (!value || typeof value!=='object' || seen.has(value)) return;
      seen.add(value);
      if (value.slot==='weapon') found.add(roles.family(value));
      else for(const child of Object.values(value)) owned(child);
    }
    owned(s.inv); owned(s.bank); owned(s.remains);
    s.weaponSplit={v:1};
    if ((found.has('axes')||found.has('maces')) && integer(s.sk?.swords,1,120))
      Object.assign(s.weaponSplit,{points:s.sk.swords,axes:found.has('axes'),maces:found.has('maces')});
  }
  function weaponReview(s) {
    const split=s.weaponSplit;
    if(split?.v!==1 || !integer(split.points,1,120) || !(split.axes===true || split.maces===true)) return null;
    // Never re-spend ranks already removed through a legal retrain.
    return {points:Math.min(split.points,s.sk?.swords||0),axes:split.axes===true,maces:split.maces===true};
  }
  function applyWeaponReview(s,draft) {
    const offer=weaponReview(s);
    if(!offer || !record(draft) || !view(s).ok) return false;
    const {swords,axes,maces}=draft;
    if (![swords,axes,maces].every(n=>integer(n,0,offer.points)) || swords+axes+maces!==offer.points ||
        axes&&!offer.axes || maces&&!offer.maces) return false;
    const sk={...s.sk,swords:(s.sk.swords||0)-offer.points+swords};
    if(axes) sk.axes=(sk.axes||0)+axes;
    if(maces) sk.maces=(sk.maces||0)+maces;
    if(!view({...s,sk}).ok) return false;
    s.sk=sk;
    s.progression.revision++;
    s.weaponSplit={v:1};
    return true;
  }

  function rowFor(xp, cap) {
    for (let level = cap; level > 1; level--) {
      if (xp >= rowAt(level).totalXp) return rowAt(level);
    }
    return rowAt(1);
  }

  function validReceiptStream(entry) {
    if (!record(entry) || !integer(entry.through) || !Array.isArray(entry.pending)) return false;
    let previous = entry.through + 1;
    for (const sequence of entry.pending) {
      if (!integer(sequence) || sequence <= previous) return false;
      previous = sequence;
    }
    return true;
  }

  function validProgression(state, actorId) {
    if (!record(state) || state.era !== ERA || !integer(state.revision) || !CAP_TIERS.includes(state.unlockedCap)) return false;
    const cap = rowAt(state.unlockedCap);
    const previousCap = CAP_TIERS[CAP_TIERS.indexOf(state.unlockedCap) - 1];
    if (previousCap && state.xp < rowAt(previousCap).totalXp) return false;
    if (!integer(state.xp, 0, cap.totalXp) || !integer(state.combinedTomes, 0, 63)) return false;
    if (!integer(state.correctionRemaining, 0, RETRAIN_LIMIT.skills) || !record(state.retraining)) return false;
    if (!Object.entries(state.retraining).every(([key, charge]) => (
      id(key) && key !== CORRECTION_ID && record(charge) && charge.ownerId === actorId && id(actorId)
      && (charge.mode === 'skills' || charge.mode === 'stats')
      && integer(charge.remaining, 1, RETRAIN_LIMIT[charge.mode] - 1)
    ))) return false;
    if (!record(state.skillScrolls) || !Object.entries(state.skillScrolls).every(([key, tier]) => (
      skillEligible(key) && SCROLL_TIERS.includes(tier) && tier <= cap.individualSkill
    ))) return false;
    if (!record(state.xpReceipts) || !Object.entries(state.xpReceipts).every(([key, entry]) => {
      const separator = key.indexOf(':');
      return recurringSource(key.slice(0, separator)) && id(key.slice(separator + 1)) && validReceiptStream(entry);
    })) return false;
    if (!Array.isArray(state.storyClaims)) return false;
    let previous = 0;
    for (const milestone of state.storyClaims) {
      if (!integer(milestone, previous + 1, 8)) return false;
      previous = milestone;
    }
    return true;
  }

  function copyRecords(records) {
    return Object.fromEntries(Object.entries(records).map(([key, value]) => [key, {...value}]));
  }

  function view(character) {
    if (!record(character) || !validProgression(character.progression, character.uid)) return refusal('invalid-progression');
    const {sk, attr, progression: state} = character;
    if (!record(sk) || !record(attr)) return refusal('invalid-investments');
    const row = rowFor(state.xp, state.unlockedCap);
    if (state.level !== undefined && state.level !== row.level) return refusal('invalid-progression');
    const caps = Object.fromEntries(rules.ids.map(key => [key, Math.min(row.individualSkill, state.skillScrolls[key] ?? 100)]));
    if (!Object.entries(sk).every(([key, rank]) => rules.ids.includes(key) && integer(rank, 0, caps[key]))) {
      return refusal('invalid-investments', {mode: 'skills'});
    }
    if (Object.keys(attr).length !== rules.stats.length || !rules.stats.every(key => (
      own(attr, key) && integer(attr[key], rules.STAT_MIN, row.individualStat)
    ))) return refusal('invalid-investments', {mode: 'stats'});

    const skillSpent = rankTotal(sk);
    const statSpent = rankTotal(attr);
    const entitlement = budget(row, state.combinedTomes);
    if (skillSpent > entitlement) return refusal('invalid-investments', {mode: 'skills'});
    if (statSpent > row.totalStats) return refusal('invalid-investments', {mode: 'stats'});
    const ultimate = rowAt(table.length);
    const projectedAt70 = budget(ultimate, state.combinedTomes);
    const next = row.level === state.unlockedCap ? null : rowAt(row.level + 1);
    return {
      ok: true, level: row.level, xp: state.xp, unlockedCap: state.unlockedCap, ultimateCap: ultimate.level,
      nextUnlockedCap: CAP_TIERS[CAP_TIERS.indexOf(state.unlockedCap) + 1] ?? null,
      atCap: next === null, levelStartXp: row.totalXp, nextLevelXp: next?.totalXp ?? null,
      xpToNext: next ? next.totalXp - state.xp : 0,
      skill: {
        ordinary: row.ordinarySkills, entitlement, spent: skillSpent, unspent: entitlement - skillSpent,
        levelCeiling: row.individualSkill, caps, scrollCaps: {...state.skillScrolls}, combinedTomes: state.combinedTomes,
        projectedAt70, futureOrdinaryReplaced: ultimate.ordinarySkills - row.ordinarySkills - (projectedAt70 - entitlement)
      },
      stat: {entitlement: row.totalStats, spent: statSpent, unspent: row.totalStats - statSpent, ceiling: row.individualStat, floor: rules.STAT_MIN},
      correctionRemaining: state.correctionRemaining, retraining: copyRecords(state.retraining)
    };
  }

  function copyProgression(state) {
    return {
      ...state, revision: state.revision + 1, skillScrolls: {...state.skillScrolls},
      retraining: copyRecords(state.retraining), storyClaims: [...state.storyClaims],
      xpReceipts: Object.fromEntries(Object.entries(state.xpReceipts).map(([key, entry]) => (
        [key, {through: entry.through, pending: [...entry.pending]}]
      )))
    };
  }

  function eligibleBonus(bonuses = {}) {
    if (!record(bonuses) || Object.keys(bonuses).some(key => !['learn', 'study', 'rested', 'libertyCap'].includes(key))) return null;
    const {learn = 0, study = false, rested = false, libertyCap = false} = bonuses;
    if (!Number.isFinite(learn) || learn < 0 || [study, rested, libertyCap].some(value => typeof value !== 'boolean')) return null;
    return rewards.outcomeBoost({rawLearn: learn, studyActive: study, restedActive: rested, libertyCap});
  }

  function xpAmount(operation, level) {
    const {source} = operation;
    const breakdown = eligibleBonus(operation.bonuses);
    if (!breakdown) return refusal('invalid-bonuses');
    if (source === 'story') {
      if (!integer(operation.milestone, 1, 8) || operation.isMain !== true) return refusal('invalid-story');
      const baseXp = rewards.storyXP(operation.milestone);
      return {baseXp, awardedXp: baseXp, bonus: eligibleBonus()};
    }
    let baseXp, family;
    if (source === 'kill') {
      if (!Number.isFinite(operation.danger) || operation.danger < 0) return refusal('invalid-danger');
      const danger = operation.danger;
      const earlyFloor = level <= 3 ? danger >= 20 ? 12 : danger >= 8 ? 8 : 0
        : level <= 9 ? danger >= 32 ? 18 : danger >= 20 ? 12 : 0 : 0;
      baseXp = Math.max(rewards.killXP(danger), earlyFloor);
    } else if (source === 'profession') {
      family = operation.activity === 'harvest' ? 'field' : operation.activity;
      if (typeof family !== 'string' || !integer(operation.tier, 1, 8)) return refusal('invalid-profession-outcome');
      baseXp = family === 'career'
        ? rewards.careerXP(level, operation.tier, operation.productiveMs)
        : rewards.professionXP(family, operation.tier);
      if (!baseXp) return refusal('invalid-profession-outcome');
    } else {
      return refusal('invalid-xp-source');
    }
    baseXp = rewards.pacedXP(baseXp, level, source, family, operation.tier);
    const share = operation.eligibleXpShare ?? 1;
    if (!Number.isFinite(share) || share < .55 || share > 1) return refusal('invalid-xp-share');
    const awardedXp = rewards.award(baseXp, breakdown.total, share);
    if (!integer(awardedXp, 1)) return refusal('invalid-xp');
    return {baseXp, awardedXp, bonus: breakdown, ...(share < 1 ? {eligibleXpShare:share} : {})};
  }

  function settleSequence(state, source, stream, sequence) {
    if (!recurringSource(source) || !id(stream) || !integer(sequence, 1)) return refusal('invalid-event');
    const key = source + ':' + stream;
    const entry = state.xpReceipts[key] ?? {through: 0, pending: []};
    if (sequence <= entry.through || entry.pending.includes(sequence)) return refusal('duplicate-event', {source, stream, sequence});
    entry.pending.push(sequence);
    entry.pending.sort((left, right) => left - right);
    let contiguous = 0;
    while (entry.pending[contiguous] === entry.through + 1) {
      contiguous++;
      entry.through++;
    }
    entry.pending = entry.pending.slice(contiguous);
    state.xpReceipts[key] = entry;
    return {source, stream, sequence};
  }

  function awardXp(character, operation, before, state) {
    if (operation.actorId !== undefined && operation.actorId !== character.uid) return refusal('wrong-actor');
    if (operation.type === 'retire-xp-event') {
      const event = settleSequence(state, operation.source, operation.stream, operation.sequence);
      if (event.ok === false) return event;
      return {receipt: {type: operation.type, actorId: character.uid, ...event}};
    }
    const award = xpAmount(operation, before.level);
    if (award.ok === false) return award;
    let event;
    if (operation.source === 'story') {
      const {milestone} = operation;
      if (state.storyClaims.includes(milestone)) return refusal('duplicate-event', {source: 'story', milestone});
      state.storyClaims.push(milestone);
      state.storyClaims.sort((left, right) => left - right);
      event = {source: 'story', milestone};
    } else {
      event = settleSequence(state, operation.source, operation.stream, operation.sequence);
      if (event.ok === false) return event;
    }
    const acceptedXp = Math.min(award.awardedXp, rowAt(before.unlockedCap).totalXp - before.xp);
    state.xp += acceptedXp;
    const after = rowFor(state.xp, before.unlockedCap);
    if (own(state, 'level')) state.level = after.level;
    const levelUps = [];
    for (let level = before.level + 1; level <= after.level; level++) {
      const row = rowAt(level);
      levelUps.push({
        level, ordinarySkillPoints: row.skillAward, statPoints: row.statAward,
        skillPoints: budget(row, state.combinedTomes) - budget(rowAt(level - 1), state.combinedTomes)
      });
    }
    const skillPoints = budget(after, state.combinedTomes) - before.skill.entitlement;
    const ordinarySkillPoints = after.ordinarySkills - before.skill.ordinary;
    return {
      receipt: {
        type: operation.type, actorId: character.uid, ...event, ...award, bonusXp: award.awardedXp - Math.round(award.baseXp * (award.eligibleXpShare ?? 1)), acceptedXp,
        overflowXp: award.awardedXp - acceptedXp, xpBefore: before.xp, xpAfter: state.xp,
        levelBefore: before.level, levelAfter: after.level, ordinarySkillPoints, skillPoints,
        replacedSkillPoints: ordinarySkillPoints - skillPoints, statPoints: after.totalStats - before.stat.entitlement, levelUps
      }
    };
  }

  function rankChanges(character, input, before, mode, direction) {
    const stat = isStat(mode);
    const ranks = stat ? character.attr : character.sk;
    const keys = stat ? rules.stats : rules.ids;
    const floor = stat ? rules.STAT_MIN : 0;
    if (!record(input) || !Object.keys(input).every(key => keys.includes(key))) return refusal('invalid-rank-id', {mode});
    const amounts = keys.filter(key => own(input, key)).map(key => [key, input[key]]);
    if (!amounts.every(([, points]) => integer(points, 1))) return refusal('invalid-points', {mode});
    const changes = {};
    const revised = {...ranks};
    let total = 0;
    for (const [key, points] of amounts) {
      const previous = own(ranks, key) ? ranks[key] : 0;
      const next = previous + direction * points;
      const ceiling = stat ? before.stat.ceiling : before.skill.caps[key];
      if (next < floor) return refusal('rank-floor', {mode, id: key, floor});
      if (next > ceiling) return refusal('rank-ceiling', {mode, id: key, ceiling});
      if (next || stat) revised[key] = next;
      else delete revised[key];
      total += points;
      changes[key] = {before: previous, after: next};
    }
    return {amounts, total, changes, revised};
  }

  function rankDelta(character, skills, stats) {
    const delta = {};
    if (skills?.total) delta.sk = skills.revised;
    if (stats?.total) {
      delta.attr = stats.revised;
      const candidate = {...character, attr: delta.attr, inv: Array.isArray(character.inv) ? character.inv : []};
      const maxima = {hp: rules.maxHp(candidate), mana: rules.maxMana(candidate), stamina: rules.maxStamina(candidate)};
      for (const [resource, max] of Object.entries(maxima)) {
        if (Number.isFinite(character[resource]) && character[resource] > max) delta[resource] = max;
      }
    }
    return delta;
  }

  function allocate(character, operation, before) {
    const skills = rankChanges(character, operation.skills === undefined ? {} : operation.skills, before, 'skills', 1);
    if (skills.ok === false) return skills;
    const stats = rankChanges(character, operation.stats === undefined ? {} : operation.stats, before, 'stats', 1);
    if (stats.ok === false) return stats;
    if (!skills.total && !stats.total) return refusal('empty-allocation');
    if (skills.total > before.skill.unspent) return refusal('insufficient-points', {mode: 'skills', available: before.skill.unspent});
    if (stats.total > before.stat.unspent) return refusal('insufficient-points', {mode: 'stats', available: before.stat.unspent});
    return {
      delta: rankDelta(character, skills, stats),
      receipt: {
        type: operation.type, skills: skills.changes, stats: stats.changes, skillPoints: skills.total, statPoints: stats.total
      },
      signature: [skills.amounts, stats.amounts]
    };
  }

  function itemFacts(item) {
    if (!record(item) || !id(item.id) || item.id === CORRECTION_ID) return refusal('invalid-item');
    const itemId = item.id;
    const native = item.advancement;
    if (native !== undefined && (!record(native) || typeof native.kind !== 'string' || !own(ITEM_KIND, native.kind))) return refusal('invalid-item', {itemId});
    const kind = native ? ITEM_KIND[native.kind] : item.kind;
    if (typeof kind !== 'string' || !own(ITEM_FAMILY, kind)) return refusal('invalid-item', {itemId});
    const tier = native ? native.cap : item.tier;
    const skillId = native ? native.skill : item.skillId;
    const facts = {id: itemId, kind};
    let tierIndex = 1;
    if (kind === 'level-cap-tome') {
      tierIndex = CAP_TIERS.indexOf(tier);
      if (tierIndex < 1 || skillId !== undefined) return refusal('invalid-item', {itemId});
      facts.tier = tier;
    } else if (kind === 'skill-scroll') {
      tierIndex = SCROLL_TIERS.indexOf(tier) + 1;
      if (!tierIndex || !skillEligible(skillId)) return refusal('invalid-item', {itemId});
      Object.assign(facts, {tier, skillId});
    } else if (tier !== undefined || skillId !== undefined) {
      return refusal('invalid-item', {itemId});
    }
    if (native && native.tier !== tierIndex) return refusal('invalid-item', {itemId});
    const family = ITEM_FAMILY[kind];
    return {facts, family, tierIndex, price: rewards.price(family, tierIndex)};
  }

  function reclaim(character, operation, before, state) {
    const hasSkills = operation.skills !== undefined;
    const hasStats = operation.stats !== undefined;
    if (hasSkills === hasStats) return refusal('invalid-retrain-mode');
    const mode = hasSkills ? 'skills' : 'stats';
    const ranks = rankChanges(character, operation[mode], before, mode, -1);
    if (ranks.ok === false) return ranks;
    if (!ranks.total) return refusal('empty-reclaim');
    const intact = operation.item !== undefined;
    if (intact === (operation.chargeId !== undefined)) return refusal('invalid-retrain-source');
    let chargeId = operation.chargeId;
    let item = null;
    let charge;
    if (intact) {
      const parsed = itemFacts(operation.item);
      if (parsed.ok === false) return parsed;
      if (parsed.facts.kind !== 'retraining-scroll') return refusal('wrong-item-kind', {expected: 'retraining-scroll'});
      item = parsed.facts;
      chargeId = item.id;
      if (own(state.retraining, chargeId)) return refusal('charge-already-bound', {chargeId});
      charge = {mode, ownerId: character.uid, remaining: RETRAIN_LIMIT[mode]};
    } else if (chargeId === CORRECTION_ID) {
      charge = {mode: 'skills', ownerId: character.uid, remaining: state.correctionRemaining};
    } else {
      if (!id(chargeId) || !own(state.retraining, chargeId)) return refusal('charge-not-found', {chargeId});
      charge = state.retraining[chargeId];
    }
    if (charge.mode !== mode) return refusal('retrain-mode-locked', {mode: charge.mode});
    if (ranks.total > charge.remaining) return refusal('insufficient-charge', {available: charge.remaining});
    const remaining = charge.remaining - ranks.total;
    if (chargeId === CORRECTION_ID) state.correctionRemaining = remaining;
    else if (remaining) state.retraining[chargeId] = {...charge, remaining};
    else delete state.retraining[chargeId];

    return {
      delta: isStat(mode) ? rankDelta(character, null, ranks) : rankDelta(character, ranks, null),
      receipt: {type: operation.type, mode, changes: ranks.changes, points: ranks.total, chargeId, remaining, item},
      removeItem: item,
      signature: [mode, ranks.amounts, chargeId, item]
    };
  }

  function purchase(operation) {
    const parsed = itemFacts(operation.item);
    if (parsed.ok === false) return parsed;
    const {facts, family, tierIndex, price} = parsed;
    if (!integer(operation.gold)) return refusal('invalid-gold');
    if (operation.gold < price) return refusal('insufficient-gold', {price, available: operation.gold});
    if (operation.canReceive !== undefined && typeof operation.canReceive !== 'boolean') return refusal('invalid-context');
    if (operation.canReceive === false) return refusal('inventory-full');
    const skillName = rules.skills.find(([key]) => key === facts.skillId)?.[1];
    const addItem = rewards.item(family, {id: facts.id, tier: tierIndex, skill: facts.skillId, skillName});
    return {
      receipt: {type: operation.type, item: facts, goldSpent: price, goldAfter: operation.gold - price},
      addItem, goldDebit: price, signature: [facts, operation.gold]
    };
  }

  function consume(operation, before, state) {
    const expected = {
      'unlock-cap': 'level-cap-tome', 'consume-combined': 'combined-tome', 'consume-skill-scroll': 'skill-scroll'
    }[operation.type];
    const parsed = itemFacts(operation.item);
    if (parsed.ok === false) return parsed;
    const {facts} = parsed;
    if (facts.kind !== expected) return refusal('wrong-item-kind', {expected});
    const result = {receipt: {type: operation.type, item: facts}, removeItem: facts, signature: [facts]};
    if (facts.kind === 'level-cap-tome') {
      if (facts.tier !== before.nextUnlockedCap) return refusal('cap-tier-order', {nextTier: before.nextUnlockedCap});
      if (!before.atCap) return refusal('level-cap-early', {requiredLevel: before.unlockedCap});
      state.unlockedCap = facts.tier;
      Object.assign(result.receipt, {capBefore: before.unlockedCap, capAfter: facts.tier, xp: state.xp});
    } else if (facts.kind === 'skill-scroll') {
      const previous = state.skillScrolls[facts.skillId] ?? 100;
      if (facts.tier !== previous + 5) return refusal('skill-scroll-tier-order', {nextTier: previous === 120 ? null : previous + 5});
      if (facts.tier > rowAt(before.unlockedCap).individualSkill) {
        return refusal('skill-scroll-cap-locked', {requiredCap: facts.tier - 50});
      }
      state.skillScrolls[facts.skillId] = facts.tier;
      Object.assign(result.receipt, {studiedBefore: previous, studiedAfter: facts.tier, effectiveCap: Math.min(before.skill.levelCeiling, facts.tier)});
    } else {
      const {entitlement, projectedAt70, futureOrdinaryReplaced} = before.skill;
      const headroom = MAX_SKILLS - entitlement;
      if (headroom < TOME_POINTS) return refusal('combined-tome-headroom', {headroom, required: TOME_POINTS});
      state.combinedTomes++;
      const laterEntitlement = budget(rowAt(table.length), state.combinedTomes);
      const currentEntitlement = entitlement + TOME_POINTS;
      const replacedByThisTome = TOME_POINTS - (laterEntitlement - projectedAt70);
      result.requiresConfirmation = replacedByThisTome > 0;
      Object.assign(result.receipt, {
        entitlementBefore: entitlement, entitlementAfter: currentEntitlement, skillPoints: TOME_POINTS,
        projectedAt70Before: projectedAt70, projectedAt70After: laterEntitlement,
        futureOrdinaryReplaced: futureOrdinaryReplaced + replacedByThisTome, replacedByThisTome
      });
    }
    return result;
  }

  function transactionFor(character, operation) {
    const context = operation.context;
    if (!record(context) || !id(context.actorId) || (!id(context.worldId) && !integer(context.worldId)) || !integer(context.inventoryRevision)) {
      return refusal('invalid-context');
    }
    if (context.actorId !== character.uid) return refusal('wrong-actor');
    return {actorId: context.actorId, worldId: context.worldId, inventoryRevision: context.inventoryRevision};
  }

  function evaluate(character, operation, preview) {
    const before = view(character);
    if (!before.ok) return before;
    if (!record(operation) || typeof operation.type !== 'string') return refusal('invalid-operation');
    if (character.progression.revision === Number.MAX_SAFE_INTEGER) return refusal('revision-exhausted');
    const state = copyProgression(character.progression);
    const {type} = operation;

    if (type === 'award-xp' || type === 'retire-xp-event') {
      const result = awardXp(character, operation, before, state);
      if (result.ok === false) return result;
      return {ok: true, delta: {progression: state}, receipt: result.receipt, transaction: null};
    }
    const context = transactionFor(character, operation);
    if (context.ok === false) return context;

    let plan;
    switch (type) {
      case 'allocate': plan = allocate(character, operation, before); break;
      case 'reclaim': plan = reclaim(character, operation, before, state); break;
      case 'purchase': plan = purchase(operation); break;
      case 'unlock-cap':
      case 'consume-combined':
      case 'consume-skill-scroll': plan = consume(operation, before, state); break;
      default: return refusal('invalid-operation');
    }
    if (plan.ok === false) return plan;
    const transaction = {
      ...context, removeItem: plan.removeItem ?? null, addItem: plan.addItem ?? null, goldDebit: plan.goldDebit ?? 0
    };
    const values = [
      type, ERA, character.progression.revision, before.xp, before.unlockedCap, before.skill.combinedTomes,
      rules.ids.map(key => character.sk[key] ?? 0), rules.stats.map(key => character.attr[key]),
      transaction, plan.signature, plan.receipt, plan.delta
    ];
    // Binds the preview to the actor, world, revisions, request and exact effect. Custody is revalidated by the caller.
    const quoteToken = JSON.stringify(values);
    const requiresConfirmation = plan.requiresConfirmation ?? false;
    const receipt = {...plan.receipt, ...context};
    const result = {ok: true, delta: {...plan.delta, progression: state}, receipt, transaction};

    if (preview) return {...result, quoteToken, requiresConfirmation};
    if (operation.quoteToken === undefined) return refusal('quote-required');
    if (operation.quoteToken !== quoteToken) return refusal('stale-quote');
    if (requiresConfirmation && operation.confirmEarlyCap !== true) return refusal('early-cap-confirmation-required', {preview: receipt});
    return result;
  }

  function readGuaranteedCap(character, target, context) {
    const earned = rewards.guaranteeView(character.advancementGuarantee, view(character).unlockedCap);
    if (!earned?.ready || earned.target !== target) return refusal('guarantee-unavailable');
    const sameTier = item => item?.advancement?.kind === 'level' && item.advancement.cap === target;
    if (character.inv.some(sameTier) || character.pendingAdvanceItems?.some(entry => sameTier(entry.item))) {
      return refusal('guarantee-tome-owned');
    }
    const item = rewards.item('level', {id: 'earned-cap:' + target, tier: (target - 50) / 5});
    const actor = {...character, inv: [...character.inv, item]};
    const request = {type: 'unlock-cap', item, context};
    const quote = evaluate(actor, request, true);
    if (!quote.ok) return quote;
    const result = evaluate(actor, {...request, quoteToken: quote.quoteToken}, false);
    // Only the cap unlock leaves this character-bound transaction.
    return result.ok ? {ok: true, delta: result.delta, receipt: result.receipt} : result;
  }

  return {
    ERA, MAX_SKILLS, CORRECTION_ID, table, newProgression, view, migrateWeapons, weaponReview, applyWeaponReview, skillEligible, readGuaranteedCap,
    quote: (character, operation) => evaluate(character, operation, true),
    apply: (character, operation) => evaluate(character, operation, false)
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = CharacterLevels;
