/* Portable physical items. Authors specify ordinary unit weights in grams. */
const ItemMass = (() => {
  const equipment = typeof EquipmentRules === 'undefined' ? require('./equipment_rules') : EquipmentRules;
  const fish = typeof FishingCatalog === 'undefined' ? require('./fishing_catalog') : FishingCatalog;
  const content = typeof Content === 'undefined' ? require('./quests') : Content;
  const techniques = typeof Techniques === 'undefined' ? require('./techniques') : Techniques;
  const awards = typeof AdvancementRewards === 'undefined' ? require('./advancement_rewards') : AdvancementRewards;
  const skills = typeof Progression === 'undefined' ? require('./progression') : Progression;
  const estates = typeof Estates === 'undefined' ? require('./estates') : Estates;
  const journal = typeof FieldJournal === 'undefined' ? require('./field_journal') : FieldJournal;
  const farm = typeof Farm === 'undefined' ? require('./farm') : Farm;

  const stores = {
    mats: {1:350, 2:900, 3:650, 4:430, 5:250, 6:180, 7:260, 8:150, sigil:35, hide:1400},
    food: {
      ration:350, 'retail-meat':350, 'retail-fish':180, 'retail-bigfish':750, 'retail-marshpike':1400,
      meat:350, fish:180, bigfish:750, marshpike:1400, cheese:230, pie:320, honey:360,
      cider:420, loaf:450, eggs:58, herbs:30, apple:165, chicken:1050,
    },
    dyes: {iri:65, pearl:65, ember:65, frost:65, witch:65, void:65, gold:75},
    furniture: {chest:14000, bed:36000, shelf:9800},
    houseGoods: {
      'marble-plinth':11000, 'stone-bench':18500, 'marble-fountain':25000,
      cup:140, 'p-exp-furnishing':140, stool:2900, chair:4600, rug:3200, chest:8600, shelf:7200,
      bench:11500, table:23000, desk:26000, bed:31000, frame:920,
      'tally-desk':29000, 'reed-basket':410, 'wool-rug':4900, 'ford-bench':15700,
      'copper-lamp':1100, bookstand:6400, 'weather-chart':830, 'seal-desk':34000,
    },
    fishingRod: {'starter-rod':520},
    tools: {
      'starter-pole':520, 'ash-pole':630, 'hickory-pole':750, 'ironwood-pole':890,
      'shelf-pole':1050, 'storm-pole':1170, 'bluewater-pole':1400,
      'farm-hoe':1100, 'taming-crook':720, 'brewing-mortar':1200, 'trade-hammer':950,
    },
    coinage: {gold:8},
    fishingFinds: {
      'old-boot':590, weed:120, 'waterlogged-hat':260, 'snapped-oar':1100,
      'sunken-chest':2700, 'pearl-oyster':110, 'old-coin':12, 'scroll-bottle':340,
    },
    books: {arms:850, spell:1120, shadow:680, craft:1050, creatures:820, plants:790, fishing:610},
    questDocuments: {'ilva-letter':18, 'shore-chart':85},
  };
  const loose = {
    meat:350, bandages:30, tonics:250, hints:28, runes:120, blessd:15, gscr:12, prepared:16,
  };
  const seed = {oats:6, clover:2, carrot:3, pear:8, barley:7, silverthorn:3, duskflower:1, glassbell:2};
  const crop = {oats:250, clover:25, carrot:105, pear:195, barley:220, silverthorn:35, duskflower:14, glassbell:18};
  const specimens = {
    plant: {
      ...crop, tidemirror:36, 'lantern-sedge':95, blackberry:55, 'sea-beet':100, 'rock-samphire':55, sorrel:28, 'wild-mint':25,
      'sea-lettuce':65, dulse:45, bladderwrack:100, 'sea-kale':115, reedmace:215, 'bog-myrtle':36,
      'water-mint':25, bilberry:50, hazelnut:54, 'wild-garlic':26, flax:110, madder:85, weld:55,
      nettle:40, 'wood-sorrel':22, juniper:60, crowberry:50, woad:65, 'sea-aster':30,
    },
    fungus: {
      dreamveil:12, ghostcap:18, starspore:14, 'dragons-eye':26,
      'amber-veils':42, cindershelf:210, oyster:105, 'shaggy-inkcap':120, chanterelle:48, hedgehog:65, 'lions-mane':345, 'hen-of-the-woods':510,
      'black-trumpet':28, morel:43, 'liberty-cap':2, 'wavy-cap':9, 'velvet-shank':62, 'wood-blewit':78,
      'turkey-tail':22, 'dryads-saddle':620, 'birch-polypore':420, 'artists-conk':770, 'saffron-milkcap':80,
      'penny-bun':190, 'cauliflower-fungus':580, 'scarlet-elfcup':24, 'fairy-ring-champignon':8,
      parasol:93, 'sulphur-tuft':45, 'violet-webcap':63,
    },
  };
  const tackleFamilies = {
    MI:[12,15,18], FL:[4,5,7], SP:[14,20,27], MJ:[12,20,32], JK:[20,32,44], GB:[8,11,14],
    WB:[10,13,17], FE:[18,25,33], CR:[16,24,34], SW:[24,34,48], BS:[13,19,26], DJ:[45,75,105], FB:[27,49,68],
  };
  const specialTackle = {plain:10, 'heavy-basic':210, 'heavy-advanced':340, survey:220, 'flooded-jerkbait':47, 'island-jig':120};

  // Stable weapon variant, its original combat skill and its base mass.
  const weapons = {
    0:['swords',940], 1:['swords',1430], 2:['swords',2900], 3:['swords',1370],
    4:['swords',2250], 5:['swords',1560], 6:['swords',2350], 7:['fencing',1950],
    8:['magery',1470], 9:['magery',1120], 10:['magery',1780], 11:['magery',1390],
    12:['magery',2750], 13:['magery',175], 14:['fencing',340], 15:['fencing',1060],
    16:['fencing',395], 25:['archery',620], 26:['archery',990], 27:['archery',3150],
    28:['swords',1190], 29:['fencing',950], 30:['swords',1280], 31:['fencing',2510],
  };
  const gearShapes = {
    weapon: {
      'short sword':940, 'iron sword':940, 'steel sword':1210, longsword:1430, greatsword:2900,
      'silvered blade':1060, rapier:950, 'broad axe':1370, 'battle axe':2250, 'flanged mace':1560,
      'war hammer':2350, spear:1950, quarterstaff:1470, 'oak staff':1120, 'ash staff':1050,
      'crystal staff':1780, 'bone staff':1390, 'iron staff':2750, staff:1120, wand:175,
      dagger:340, 'curved blade':1060, 'throwing knives':395, 'short bow':620, 'long bow':990,
      longbow:990, bow:620, crossbow:3150, "watchman's arming sword":1190, 'lantern court rapier':950,
      'orchard falchion':1280, 'beacon halberd':2510,
    },
    armor: {'leather jerkin':2200, 'chain shirt':6500, 'plate cuirass':4200, "knight's plate":12000, 'travelling robe':1150},
    shield: {'wooden shield':2200, 'iron shield':3700, 'kite shield':3400, 'tower shield':6300, 'glass orb':620, spellbook:980},
    head: {'leather cap':210, 'cloth hood':170, "wizard's hat":310, 'mail coif':1150, 'steel helm':1610, 'gilded helm':1610, 'silver circlet':99, 'gilded circlet':101},
    hands: {'leather gloves':170, "thief's gloves":135, 'plated gauntlets':960, 'gilded gauntlets':960},
    feet: {'leather boots':990, 'riding boots':1280, 'steel sabatons':1570, 'gilded sabatons':1570},
    cloak: {'wool cloak':1190, 'travelling cloak':950, 'silk cloak':390, 'royal cloak':1360},
    ring: {'garnet ring':8, 'sapphire ring':11, 'emerald ring':12, 'moonstone ring':15},
    charm: {'sun amulet':55, 'star amulet':61, 'leaf amulet':31, 'moon amulet':47},
  };
  // Relative to the construction's ordinary material. A magic affix or quality roll never changes mass.
  const materialPercent = {
    iron:100, steel:99, tempered:99, moonsteel:91, starsteel:95, silver:101, gilded:102,
    ash:100, yew:112, walnut:105, blackwood:120, ironwood:128, oak:113,
    hide:100, waxed:105, boiled:110, laminated:116, riveted:126,
    wool:100, linen:90, silk:79, brocade:115, quilted:108, bone:100, crystal:100, glass:100,
  };
  const named = {
    u_b1:72, u_b2:12, u_b3:130, u_b4:2150, u_b5:620, u_b6:66, u_b7:13, u_b8:384,
    u_r1:9, u_r2:46, u_r3:15, u_r4:1460, u_r5:1420, u_r6:125, u_r7:90, u_r8:1480,
    u_w1:425, u_w2:42, u_w3:130, u_w4:29, u_w5:153, u_w6:1530, u_w7:1700, u_w8:37,
  };
  const huntTrophies = {
    'hunt-1-keepsake':430, 'hunt-1-trophy':5250, 'hunt-2-keepsake':21, 'hunt-2-trophy':3120,
    'hunt-3-keepsake':210, 'hunt-3-trophy':1220, 'hunt-4-keepsake':150, 'hunt-4-trophy':580,
    'hunt-5-keepsake':460, 'hunt-5-trophy':5400, 'hunt-6-keepsake':180, 'hunt-6-trophy':630,
    'hunt-7-keepsake':260, 'hunt-7-trophy':1160, 'hunt-8-keepsake':17, 'hunt-8-trophy':1850,
  };
  const dojoPrizes = {
    "coyle's anchor belt":535, 'reed-woven wraps':125, 'the counting ring':21, "harrow's red sash":155,
    "corrigan's gauntlets":1110, "dunn's blue crystal":385, 'the snowflake clasp':45, "gale's laurel":90,
  };
  const advancement = {retrain:13, combined:1220, mastery:17, level:1520};

  const get = (catalog, key) => catalog && (typeof key === 'string' || typeof key === 'number') &&
    Object.hasOwn(catalog, key) ? catalog[key] : null;
  const nameKey = value => typeof value === 'string' ? value.toLowerCase().trim().replaceAll('’', "'") : '';
  const nonnegative = value => Number.isSafeInteger(value) && value >= 0;
  const positive = value => Number.isSafeInteger(value) && value > 0;

  function shapeGrams(item) {
    const shapes = get(gearShapes, item.slot);
    const base = nameKey(item.equipment?.baseName || item.name)
      .replace(/^(?:(?:fine|superior|exquisite|mythic|exceptional|masterwork) )+/, '')
      .replace(/ of .+$/, '');
    return get(shapes, base) || get(shapes, base.replace(
      /^(?:iron|steel|silvered|gilded|ash|yew|carved|runed) /, ''));
  }
  function gearGrams(item) {
    if (!item || typeof item !== 'object' || (item.name != null && typeof item.name !== 'string') ||
        (item.equipment?.material != null && typeof item.equipment.material !== 'string')) return null;
    if (item.fieldTool) return get(stores.tools, item.id);
    if (item.slot === 'advancement') {
      const {kind,tier} = item.advancement || {};
      return positive(tier) && awards.price(kind,tier) ? get(advancement,kind) : null;
    }
    if (item.slot === 'relic') return get(named,item.id) || get(huntTrophies,item.huntFind);
    const prize = get(dojoPrizes, nameKey(item.name));
    if (prize) return prize;
    const weapon = item.slot === 'weapon' && Number.isInteger(item.v) ? get(weapons,item.v) : null;
    const base = weapon && (!item.w || weapon[0] === item.w) ? weapon[1] : shapeGrams(item);
    if (!base) return null;
    if (item.slot === 'ring' || item.slot === 'charm') return base;
    const material = get(materialPercent,equipment.materialOf(item)?.id);
    return material ? Math.round(base * material / 100) : null;
  }

  // The center knot in the fishing catalog is its 50th percentile.
  function speciesReferenceMg(row) {
    if (!row) return null;
    const mg = Math.min(Math.floor(row.ceiling / row.resolution),
      Math.round(row.curve[2] / row.resolution)) * row.resolution;
    return fish.validMass(row.id, mg) ? mg : null;
  }
  function catchMass(item) {
    if (!item || typeof item.catchId !== 'string' || !/^catch-[1-9]\d*$/.test(item.catchId)) return null;
    const row = fish.get(item.id);
    if (item.massMg === null) {
      const mg = speciesReferenceMg(row);
      return mg === null ? null : {mg, estimated:true};
    }
    return row && fish.validMass(row.id, item.massMg) ? {mg:item.massMg, estimated:false} : null;
  }
  function specimenMass(key) {
    if (!farm.good(key)) return null;
    const [kind, id] = key.split(':');
    if (kind === 'seed') return grams(get(seed, id));
    if (kind === 'crop') return grams(get(crop, id));
    const row = fish.get(id);
    if (row) {
      const mg = speciesReferenceMg(row);
      return mg === null ? null : {mg, estimated:true};
    }
    const group = id.startsWith('plant-') ? 'plant' : 'fungus';
    return grams(get(specimens[group], id.slice(group.length + 1)));
  }
  function tackleGrams(id) {
    const row = fish.tackle(id);
    if (!row) return null;
    return get(specialTackle,id) || get(tackleFamilies,row.family)?.[['basic','standard','advanced'].indexOf(row.grade)];
  }
  function documentGrams(ref) {
    const {store, key, value} = ref;
    if (store === 'scr') {
      if (typeof key !== 'string') return null;
      if (key.startsWith('tech:')) return techniques.get(key.slice(5)) ? 12 : null;
      return content.PAGES.some(page => page.id === key) ? 9 : null;
    }
    if (store === 'journalPages') return Number.isInteger(key) && content.JOURNAL[key - 1] ? 11 : null;
    if (store === 'fieldLeaves') return journal.leaf(key) ? 8 : null;
    if (store === 'pscr') return skills.ids.includes(value?.id) && [105,110,115,120].includes(value.cap) ? 17 : null;
    if (store === 'blueprints') return estates.plan(key) ? 85 : null;
    const deed = value;
    if (estates.plan(deed?.blueprint)) return 85;
    return Number.isInteger(deed?.shape) && content.HOUSES[deed.shape] &&
      Number.isInteger(deed?.mat) && content.HMAT[deed.mat] ? 65 : null;
  }
  function grams(value) {
    return positive(value) && value <= Math.floor(Number.MAX_SAFE_INTEGER / 1000) ?
      {mg:value * 1000, estimated:false} : null;
  }
  function unit(ref) {
    if (!ref || typeof ref !== 'object') return null;
    if (ref.kind === 'catch') return catchMass(ref.item);
    const {store,key,value} = ref;
    switch (store) {
      case 'inv': return grams(gearGrams(value));
      case 'farmGoods': return specimenMass(key);
      case 'supplies':
      case 'rigs': return grams(tackleGrams(key));
      case 'scr':
      case 'deeds':
      case 'pscr':
      case 'blueprints':
      case 'journalPages':
      case 'fieldLeaves':
        return grams(documentGrams(ref));
      default:
        return grams(key === undefined || key === null ? get(loose, store) : get(get(stores, store), key));
    }
  }
  function measure(ref, count = 1) {
    if (!positive(count) || (count !== 1 && (ref?.kind === 'catch' || ['inv','deeds','pscr'].includes(ref?.store)))) return null;
    const mass = unit(ref);
    if (!mass || count > Math.floor(Number.MAX_SAFE_INTEGER / mass.mg)) return null;
    return {mg:mass.mg * count, estimated:mass.estimated};
  }
  const measureMg = (ref, count = 1) => measure(ref,count)?.mg ?? null;
  function sumMg(masses) {
    if (!Array.isArray(masses)) return null;
    let total = 0;
    for (const mg of masses) {
      if (!nonnegative(mg) || mg > Number.MAX_SAFE_INTEGER - total) return null;
      total += mg;
    }
    return total;
  }
  function fitsMg(usedMg, addedMg, capacityGrams) {
    if (!nonnegative(usedMg) || !nonnegative(addedMg) || !nonnegative(capacityGrams) ||
        capacityGrams > Math.floor(Number.MAX_SAFE_INTEGER / 1000)) return false;
    return addedMg <= capacityGrams * 1000 - usedMg;
  }
  const preferenceKey = 'brasswake.weightUnits';
  const defaultUnits = 'imperial';
  const milligramsPerPound = 453592.37;
  const milligramsPerOunce = milligramsPerPound / 16;

  function preferredUnits(stored) {
    if (typeof stored !== 'string') return null;
    let value = stored;
    try { value = JSON.parse(stored); } catch {}
    if (typeof value !== 'string') return null;
    switch (value.trim().toLowerCase()) {
      case 'metric': case 'kg': case 'g': return 'metric';
      case 'imperial': case 'lb': case 'lbs': case 'oz': case 'pounds': return 'imperial';
      default: return null;
    }
  }

  function preferences(storage, inherited = () => null) {
    const read = getValue => {
      try { return preferredUnits(getValue()); } catch { return null; }
    };
    let units = read(() => storage.getItem(preferenceKey)) || read(inherited) || defaultUnits;
    return Object.freeze({
      current: () => units,
      choose(value) {
        if (value !== 'imperial' && value !== 'metric') return false;
        units = value;
        try { storage.setItem(preferenceKey, value); } catch {}
        return true;
      },
    });
  }

  function formatMg(mg, units = defaultUnits, resolutionMg) {
    if (!nonnegative(mg)) return 'Weight unknown';
    const metric = units === 'metric';
    const inLargeUnit = metric ? mg >= 1000000 : mg === 0 || mg >= milligramsPerPound;
    const scale = metric ? (inLargeUnit ? 1000000 : 1000) :
      (inLargeUnit ? milligramsPerPound : milligramsPerOunce);
    const unit = metric ? (inLargeUnit ? 'kg' : 'g') : (inLargeUnit ? 'lb' : 'oz');
    const resolved = positive(resolutionMg);
    const precision = resolved ? Math.max(0, Math.ceil(Math.log10(scale / resolutionMg))) : metric ? 3 : 2;
    // Every recorded increment needs its own display, including a trace amount below one ounce.
    const positivePrecision = mg ? Math.ceil(Math.log10(scale / mg)) : 0;
    const text = (mg / scale).toFixed(Math.max(precision, positivePrecision));
    return (resolved && metric || !text.includes('.') ? text : text.replace(/\.?0+$/, '')) + ' ' + unit;
  }

  return Object.freeze({measure, measureMg, sumMg, fitsMg, formatMg, preferences, preferenceKey});
})();
if (typeof module !== 'undefined') module.exports = ItemMass;
