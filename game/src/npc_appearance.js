// Appearance descriptors use the same body combinations and layer indices as the hero.
const NpcAppearance = (() => {
  const profiles=typeof CharacterProfiles!=='undefined'?CharacterProfiles:require('./character_profiles');
  const HAIR = [
    ['#1a1412', '#5c4a3e'], ['#2e1c10', '#8f5e34'], ['#3c1608', '#c4602c'],
    ['#5c4418', '#ecd08a'], ['#3e3e3e', '#cfcfcf'], ['#8c8c8c', '#ffffff'],
  ];
  const CLOTH = ['#56657b', '#6e7854', '#8c5b48', '#826d8e', '#a4894a', '#648078', '#ac9985', '#934f4d'];
  const SKIN = [
    [1.03, 1.05, 1.08], [1, 1, 1], [.84, .81, .77], [.65, .58, .51], [.49, .41, .35],
  ];
  // Entries are the weights for Light, Standard and Dark. Adult hair weights
  // are black, brown, auburn and blond.
  const TOWN_SKIN = [0, 1, 3];
  // Each town has a local mix while named characters keep one authored palette across scenes.
  const TOWN_PALETTES = [
    null,
    [[4, 11, 7], [5, 7, 3, 3]],    // Tallyport
    [[1, 2, 27], [8, 7, 3, 1]],    // Brackwater
    [[6, 13, 5], [2, 6, 5, 4]],    // Haverly
    [[5, 12, 8], [4, 7, 4, 3]],    // Four Fords
    [[3, 11, 11], [6, 7, 4, 2]],   // Cinderwick
    [[15, 8, 5], [3, 5, 3, 9]],    // Kell
    [[18, 6, 3], [2, 4, 2, 12]],   // Highwatch
    [[8, 8, 8], [5, 5, 5, 5]],     // Aldermoot
  ];
  function weightedIndex(weights, seed) {
    let roll = seed % weights.reduce((total, weight) => total + weight, 0);
    return weights.findIndex(weight => (roll -= weight) < 0);
  }
  // Outfit, hair colour, skin, cloth, hat, carried equipment.
  const NAMED = {
    'Reid Wagner': [1, 1, 1, '#666b46'],
    'Mara Vane': [7, 1, 1, '#4f746f'],
    'Nessa Ward': [8, 0, 3, '#7d604d'],
    'Hugh Dale': [3, 1, 1, '#766347'],
    'Edith Ford': [7, 2, 1, '#636052'],
    'Bram Voss': [3, 0, 3, '#785c44'],
    'Anwen Flint': [7, 4, 1, '#665979'],
    'Runa Pine': [7, 3, 0, '#48645c'],
    'Iona Vale': [8, 0, 3, '#725663'],
    'Tamsin': [6, 1, 0, '#48677b'],
    'Bram Tull': [1, 4, 2, '#4d5b69', 0],
    'Ilva Thorne': [7, 5, 1, '#61697b'],
    'Odalys Brine': [7, 4, 0, '#a69075'],
    'Pim Underhill': [3, 1, 0, '#a08563', 0],
    'Wex Carrow': [4, 4, 3, '#405b7e', 0],
    'Ilse Fenn': [7, 1, 3, '#59794c'],
    'Hob Sedge': [1, 1, 3, '#997655'],
    'Tam Osk': [1, 4, 4, '#92804f', 0, 'staff'],
    'Maud Tallow': [7, 4, 1, '#80544f'],
    'Abbot Fenwright': [2, 0, 2, '#b08938', -1, 'book'],
    'Tessaly Roe': [6, 2, 0, '#4c6587'],
    'Tobin Ash': [2, 1, 2, '#8e7155'],
    'Corwin Dale': [1, 2, 3, '#8e6254'],
    'Bly Hobb': [8, 1, 2, '#aa6a48', 0],
    'Brannoch Reeve': [2, 0, 3, '#787c71'],
    'Ysolt Karn': [8, 2, 1, '#bc824f', -1, 'hammer'],
    'Sefa Lund': [6, 1, 3, '#59754d'],
    'Nym Sable': [2, 5, 0, '#7b6856', -1, 'book'],
    'Orrin Dusk': [3, 3, 1, '#807477'],
    'Marrow Pike': [2, 1, 2, '#7d6553', 3],
    'Maren Holt': [7, 5, 0, '#895e57'],
    'Calla Vane': [7, 1, 1, '#465fb1', 3],
    'Bryn Okoro': [2, 0, 4, '#425a85', -1, 'book'],
    'Lune Farrow': [6, 2, 3, '#68857d'],
    'Petra Voss': [7, 4, 1, '#8c6390', -1, 'book'],
    'Dregan Vosk': [3, 0, 2, '#a55848', 0, 'dagger'],
    'Sister Calloway': [7, 1, 3, '#8c8e97', 3, 'book'],
    'Old Pell Marrow': [2, 5, 1, '#677752', -1, 'staff'],
    'Jessamy Crane': [9, 3, 0, '#516ba4', 0, 'sword'],
    'Master Ilgrave': [4, 3, 1, '#5a5480', -1, 'sword'],
    'The Archivist Under': [7, 3, 0, '#b5a788', 3, 'book'],
    'Lady Oriel Vant': [7, 3, 0, '#886993', 5],
    'Scrivener Hale Quarto': [2, 0, 1, '#814457', 4, 'book'],
    'Varrick Stone': [2, 4, 1, '#737b84', -1, 'book'],
    'The Council': [2, 5, 1, '#79504f', -1, 'book'],
    'Hesper Coyle': [6, 4, 0, '#455675'],
    'Pell Rushing': [1, 4, 3, '#7f8a60', 0, 'staff'],
    'Sela Marrow': [7, 0, 3, '#b78643'],
    'Gus Harrow': [1, 4, 2, '#a9584f', -1, 'staff'],
    'Ness Corrigan': [8, 0, 1, '#88624f'],
    'Aurel Dunn': [2, 4, 0, '#74727d', -1, 'staff'],
    'Signe Vale': [9, 5, 0, '#c1b09d', -1, 'sword'],
    'Oswin Gale': [2, 5, 1, '#a28a60', -1, 'staff'],
    'Sorrel Ashby': [6, 2, 3, '#667753', -1, 'sword'],
    'Brick Dorran': [3, 0, 2, '#586786'],
    'Granny Wick': [7, 5, 1, '#984f4b', -1, 'staff'],
    'Pip Lowell': [1, 1, 0, '#a4967e'],
  };
  const NAMED_HAIR = {
    'Reid Wagner':'short',
    'Brick Dorran':'bald', 'Abbot Fenwright':'bald', 'Pip Lowell':'short', 'Pim Underhill':'short',
    'Bo Kettering':'short', 'Davy Pruitt':'short', 'Lew Cattail':'short',
    'Tad Mossop':'short', 'Hob Sedge':'short', 'Edmund Sallow':'short',
    'Dunstan Cole':'short', 'Jory Long':'shaggy',
    'Ash Mott':'short', 'Percy Nib':'short', 'Bryn Okoro':'short',
    'Clara Penn':'ponytail', 'Tilde Rask':'braid', 'Ines Marlowe':'braid',
    'Lune Farrow':'long', 'Sela Marrow':'braid', 'Sorrel Ashby':'long',
  };
  // Brackwater students retain their home-town casting while travelling.
  const STUDENT_SKIN = {'Fen Abbot':3, 'Lew Cattail':3};
  // The portrait sequence corresponds to the 24 students, three in each town.
  const STUDENT_OUTFITS = [1,6,1,6,1,1,6,1,6,1,6,1,6,1,6,1,6,1,6,1,6,1,6,1];
  const STUDENT_COLOUR = [1,0,3,1,0,3,1,3,2,3,1,1,2,0,1,3,5,1,3,1,1,1,0,1];
  const UNIFORM = ['#455a83','#617a51','#a98439','#a35449','#86624e','#777982','#b2a58e','#a98b52'];
  const EQUIPMENT = {
    staff: [8, 'staff', 'thrust'], book: [24, 'book', 'cast'],
    hammer: [6, 'sword', 'swing'], sword: [1, 'sword', 'swing'], dagger: [14, 'dagger', 'thrust'],
    axe: [3,'sword','swing'], bow: [25,'bow','thrust'], crossbow: [27,'crossbow','thrust'],
    crystalStaff: [10,'staff','cast'],
  };
  const ENCOUNTERS = {
    'cove-sentry':[2, 0, 2, '#554a62', 0, 'sword'],
    'wreck-hook':[3, 1, 2, '#7d5537', -1, 'axe'],
    'vent-custodian':[2, 0, 2, '#704039', 3, 'staff'],
    b401:[3, 1, 2, '#656a4b', 3, 'dagger'],
    l01:[3, 1, 2, '#795441', -1, 'axe', 20],
    l02:[3, 0, 1, '#6f583a', 3, 'bow'],
    l03:[4, 0, 2, '#974843', 0, 'axe', 21],
    l04:[4, 1, 2, '#8c4340', 0, 'sword'],
    l05:[4, 0, 1, '#4e536d', 4, 'sword'],
    l06:[3, 1, 2, '#766045', 3, 'crossbow'],
    l07:[4, 1, 2, '#854e43', -1, 'sword'],
    l08:[7, 4, 2, '#627654', 3, 'staff'],
    d22:[7, 3, 1, '#666d4a', 3, 'staff'],
    d52:[2, 0, 2, '#924a3c', 3, 'staff'],
    d62:[7, 5, 0, '#76568f', 0, 'crystalStaff'],
    d72:[5, 4, 1, '#5b7196', 2, 'axe', 22, '#94abc5'],
    l30:[7, 4, 1, '#b5ac92', 3, 'book'],
    l31:[4, 0, 2, '#57637d', 0, 'staff', 20],
    l32:[2, 5, 1, '#4f5579', 3, 'book'],
  };
  const ROLES = {
    adventurer: { gear: 'sword' },
    banker: { outfit: 2, color: '#486557', hat: 0 },
    tavern: { outfit: 3, color: '#b39a70' },
    registrar: { outfit: 2, color: '#555776', gear: 'book' },
    casino: { outfit: 2, color: '#784e83', hat: 5 },
    healer: { outfit: 2, color: '#c4b88a', gear: 'book' },
    stallkeep: { outfit: 3 }, shopkeep: { outfit: 3 }, specialist: { outfit: 3 },
    cartographer: { outfit: 2, color: '#537d81', gear: 'book' },
    ferry: { outfit: 1, color: '#596e90', hat: 0, gear: 'staff' },
    peddler: { outfit: 3, hat: 0 },
    fisher: { outfit: 1, color: '#647e88', hat: 0 },
    miner: { outfit: 3, hat: 0, gear: 'hammer' },
    woodcutter: { outfit: 3, gear: 'hammer' },
    shepherd: { outfit: 1, gear: 'staff' },
    hermit: { outfit: 2, hat: 3 },
    herbalist: { outfit: 2, color: '#71916a' },
  };
  const HUMAN = new Set([
    'npc', 'folk', 'banker', 'tavern', 'registrar', 'stallkeep', 'healer', 'shopkeep', 'casino', 'rival', 'architect',
    'home', 'peddler', 'ferry', 'specialist', 'guide', 'master', 'student', 'sorrel', 'traveler', 'odalys',
    'foe', 'cartographer', 'boatseller', 'stablekeep', 'venuefolk', 'adventurer', 'townwatch',
  ]);
  function encounter(e){
    if(e.kind==='keeper'&&e.deepBoss&&['deep2','deep6'].includes(e.species))return ENCOUNTERS[e.inst?.art];
    if(!['mon','guard','corpse'].includes(e.kind))return null;
    return ENCOUNTERS[e.inst?.art||e.inst?.lk||e.species||e.inst?.tpl||e.tpl]||null;
  }
  const isHuman = e => HUMAN.has(e.kind) || (e.kind === 'boss' && (e.r === 1 || e.r === 8)) ||
    (!e.kind&&Boolean(named(e.name))) || Boolean(encounter(e));
  const named = name => Object.prototype.hasOwnProperty.call(NAMED, name) && NAMED[name];

  function stableIdentity(e, murderer) {
    if (e.adventurer) {
      const {id, life, identityLife} = e.adventurer;
      return ['adventurer', id, murderer ? 0 : identityLife ?? life].join('|');
    }
    if (named(e.name) || (Number.isInteger(e.dojoStudentIndex))) return e.name;
    // Repeated occupation labels identify distinct extras by their original placements.
    const place = e.hid || e.venueId || e.route || (e.kind === 'folk' || e.kind === 'peddler' ? [e.x, e.y].join(',') : '');
    return [e.kind, e.r, e.name, place, e.side].join('|');
  }

  function hash(input) {
    let value = 2166136261;
    for (const letter of input) value = Math.imul(value ^ letter.codePointAt(0), 16777619);
    value = Math.imul(value ^ value >>> 16, 0x7feb352d);
    value = Math.imul(value ^ value >>> 15, 0x846ca68b);
    return (value ^ value >>> 16) >>> 0;
  }

  // Resolve the same items and finishes as the hero. Keep the numbered slots
  // for legacy poses, with the exact plate and tower shield in the painted kit.
  function watchAppearance(kit,woman) {
    const gear=typeof PaintedGear==='undefined'?require('./painted_gear'):PaintedGear;
    const identity=typeof CharacterIdentity==='undefined'?require('./character_identity'):CharacterIdentity;
    const {materialOf}=typeof EquipmentRules==='undefined'?require('./equipment_rules'):EquipmentRules;
    const {weapon,armor,shield,head,hands,feet}=kit;
    return {combo:woman?10:5,wpn:weapon.v,wkind:'sword',style:'swing',hat:2,shield:21,
      gear:gear.resolve(kit),armorGear:identity.item(armor),
      armorMaterial:materialOf(armor),headMaterial:materialOf(head),
      handMaterial:materialOf(hands),footMaterial:materialOf(feet),
      weaponMaterial:materialOf(weapon),shieldMaterial:materialOf(shield)};
  }

  function describe(e) {
    if (!isHuman(e)) return null;
    // The public label is shared, but the original watch names seed individual faces.
    if(e.kind==='townwatch'&&e.watchIdentity)e={...e,name:e.watchIdentity};
    const murderer = e.adventurer && (typeof Adventurers==='undefined'?require('./adventurers'):Adventurers)
      .murdererProfile(e.adventurer.id);
    const widow=murderer?.name==='The Red Widow';
    const identity = stableIdentity(e,murderer);
    const seed = index => hash(identity + ':' + index);
    let parts = named(e.name) || encounter(e);
    let generated = false;
    if (!parts && Number.isInteger(e.dojoStudentIndex)) {
      const index = e.dojoStudentIndex;
      parts = [STUDENT_OUTFITS[index], STUDENT_COLOUR[index], STUDENT_SKIN[e.name] ?? TOWN_SKIN[seed(3) % 3], UNIFORM[(index / 3) | 0]];
    }
    if (!parts) {
      generated = true;
      const body = widow ? 1 : seed(0) % 2, role = ROLES[e.role] || ROLES[e.kind] || {};
      const [skinWeights, hairWeights] = TOWN_PALETTES[murderer?.region||e.adventurer?.region||e.r] || TOWN_PALETTES[8];
      const older = seed(6) % 6 === 0;
      const colour = older ? 4 + seed(7) % 2 : weightedIndex(hairWeights, seed(3));
      const skin = TOWN_SKIN[weightedIndex(skinWeights, seed(4))];
      parts = [body * 5 + (e.outfit || role.outfit || 1 + seed(1) % 3), colour, skin,
        role.color || CLOTH[seed(5) % CLOTH.length],
        role.hat ?? (seed(8) % 9 === 0 ? 0 : -1), e.carried || role.gear];
    }
    const [combo,colour,skin,cloth,hat=-1,carried,shield=-1,metal=null] = parts;
    const [wpn, wkind, style] = EQUIPMENT[carried] || [-1, '', 'swing'];
    const profile=profiles.npc(e);
    const view = typeof PaintedCharacterView === 'undefined' ? require('./painted_character_view') : PaintedCharacterView;
    const woman = combo > 5;
    const alternate = generated && seed(9) % 3 === 0;
    const hairstyle = widow ? 'gathered' : NAMED_HAIR[e.name] || (woman ? (alternate ? 'long' : 'ponytail') : (alternate ? 'gathered' : 'shoulder'));
    const wardrobe = e.name === 'Sorrel Ashby' ? {gear:{cloak:'cloak-travelling',weapon:'w'+wpn}} : {};
    const finish = encounter(e) || e.kind==='boss' ? {enemyFinish:true} : {};
    return {...wardrobe,...finish,combo,build:profile.build,height:profile.height,hair:woman?9:5,hairstyle,hc:HAIR[colour],skin,skinTone:view.skinTone(null, skin),cloth,beard:-1,hat,wpn,wkind,style,shield,metal,
      ...(murderer&&{murderer:true}),...(e.kind==='townwatch'&&e.watchKit&&watchAppearance(e.watchKit,woman))};
  }

  // Screen coordinates, clockwise from south through west. The legacy cardinal
  // direction is still used by creature AI and unchanged fallback sprites.
  const DIRECTION = [[3, 4, 5], [2, 0, 6], [1, 0, 7]];
  function direction(dx, dy, fallback = 0) {
    if (!dx && !dy) return fallback;
    return DIRECTION[Math.sign(dy) + 1][Math.sign(dx) + 1];
  }

  // The packed body sheets have warm skin, pale cloth and brown leather.
  // Face anchors bound the head/neck. Arm colour only gets sampled at the
  // sides of unarmoured torsos, where sleeves end and hands can be visible.
  function tintBody(pixels, width, anchor, combo, cloth, tone) {
    const [top, center, head] = anchor, factors = SKIN[tone];
    const outfit = (combo - 1) % 5;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 8) continue;
      const x = (i / 4) % width, y = Math.floor(i / 4 / width);
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2], red = r - g, gold = g - b;
      const offset = Math.abs(x - center), down = y - top;
      const face = down >= -1 && down <= head * 1.45 && offset <= head * .76;
      const arms = outfit !== 4 && down > head * 1.5 && down < head * 4.05 && offset > head * .78;
      const skin = (face || arms) && red >= (face ? 24 : 38) && gold >= 12 && r > 91;
      if (skin) {
        for (let c = 0; c < 3; c++) pixels[i + c] *= factors[c];
      } else if (cloth && !face && down > head * 1.16 && down < head * (outfit === 1 ? 6.6 : 4.9) &&
        (outfit < 3 || red > 9) && r > 105 && red >= -6 && red < 40 && gold >= -6 && gold < 43) {
        const light = (r + g + b) / 765, shade = .28 + light;
        const weight = .88 * Math.min(1, (r - 105) / 30, (40 - red) / 9, (43 - gold) / 12);
        for (let c = 0; c < 3; c++) pixels[i + c] = pixels[i + c] * (1 - weight) + cloth[c] * shade * weight;
      }
    }
  }

  return { describe, isHuman, direction, tintBody };
})();

if (typeof module !== 'undefined') module.exports = NpcAppearance;
