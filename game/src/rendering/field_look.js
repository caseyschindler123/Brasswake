// Translate the resolved field identity to the painted travel and attack stock.
// Inventory, combat timing, and the original fallback poses stay with their owners.
const CharacterFieldLook = (() => {
  'use strict';
  const identity = typeof CharacterIdentity !== 'undefined' ? CharacterIdentity : require('../character_identity');
  const techniques = typeof Techniques !== 'undefined' ? Techniques : require('../techniques');

  const suits = new Set(['plate', 'knight', 'sunburst', 'gothic', 'milanese', 'chain', 'leather',
    'studded', 'tunic', 'work', 'courier', 'embroidered', 'robe', 'hood', 'death']);
  const hats = new Set(['none', 'leather', 'wool', 'steel', 'head-1', 'head-3', 'head-4', 'head-5', 'dojo-8']);
  const cuts = { loose: 'Loose', bald: 'Bald', short: 'Short', gathered: 'Tied', shaggy: 'Shaggy', braid: 'Braid' };
  const gloves = { 'hands-leather': 'Leather', 'hands-thief': 'Thief', 'hands-plated': 'Plated',
    'hands-gilded': 'Gilded', 'dojo-5': 'Corrigan' };
  const armor = { iron: 'Iron', steel: 'Steel', tempered: 'Tempered Steel', moonsteel: 'Moonsteel',
    starsteel: 'Starsteel', silver: 'Silvered Steel', gilded: 'Gilded Steel' };
  const legacyMetal = { '#b8c8dc': 'Silvered Steel', '#d8b048': 'Gilded Steel', '#e0b84a': 'Gilded Steel' };
  const equipment = { iron: 'Iron', steel: 'Steel', tempered: 'Steel', moonsteel: 'Silvered',
    starsteel: 'Runed', silver: 'Silvered', gilded: 'Gilded', ash: 'Ash', yew: 'Yew',
    walnut: 'Carved', blackwood: 'Runed', ironwood: 'Yew', oak: 'Original' };
  const pick = (table, key, fallback) => Object.hasOwn(table, key) ? table[key] : fallback;

  // Identity uses the same seven highlight colors for the cast and player.
  const highlights = { '#5c4a3e': 'Black', '#8f5e34': 'Brown', '#c4602c': 'Auburn', '#ecd08a': 'Blond',
    '#cfcfcf': 'Silver', '#ffffff': 'White', '#bc8c56': 'Chestnut' };
  const dyes = {
    '#b23a2e': 'Wine', '#3a5aa8': 'Indigo', '#3e7a40': 'Moss', '#6a3e8a': 'Plum',
    '#3c3c40': 'Slate', '#7a5232': 'Ochre', '#c89a3a': 'Ochre', '#2a3a6a': 'Indigo',
    '#8657b3': 'Plum', '#d8d4f0': 'Ivory', '#f2eef8': 'Ivory', '#c8501e': 'Wine',
    '#5aa8d8': 'Indigo', '#3e9a4a': 'Moss', '#221a2c': 'Slate', '#e0b84a': 'Ochre'
  };
  const swatches = [['Indigo', 55, 85, 143], ['Moss', 84, 104, 57], ['Wine', 149, 48, 58],
    ['Ochre', 159, 100, 36], ['Plum', 117, 68, 130], ['Slate', 84, 103, 111], ['Ivory', 195, 171, 126]];
  const validColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
  function dye(value) {
    if (!validColor(value)) return 'Original';
    const hex = value.toLowerCase();
    if (Object.hasOwn(dyes, hex)) return dyes[hex];
    // Authored NPC colors are continuous. Choose the closest available cloth midtone.
    const rgb = parseInt(hex.slice(1), 16);
    let best = Infinity, name;
    for (const [key, r, g, b] of swatches) {
      const distance = ((rgb >> 16) - r) ** 2 + (((rgb >> 8) & 255) - g) ** 2 + ((rgb & 255) - b) ** 2;
      if (distance < best) { best = distance; name = key; }
    }
    return name;
  }

  const aliases = { w28: 'arming', w29: 'rapier', w30: 'falchion', w31: 'halberd',
    w20: 'shield-wooden', w21: 'shield-kite', w22: 'shield-iron', w23: 'off-orb', w24: 'off-book',
    'fishingRod/starter-rod': 'rod', 'motion/fishing-rod-cast': 'rod' };
  const actions = {
    w0: 'descent', w1: 'descent', w2: 'cleave', w3: 'descent', w4: 'cleave', w5: 'descent', w6: 'cleave',
    w7: 'spear', w8: 'polecut', w9: 'channel', w10: 'channel', w11: 'channel', w12: 'channel', w13: 'wand',
    w14: 'stab', w15: 'descent', w16: 'throw', w25: 'bow', w26: 'bow', w27: 'crossbow',
    arming: 'descent', rapier: 'thrust', falchion: 'descent', halberd: 'spear',
    'farm-hoe': 'hoe', 'taming-crook': 'offer', rod: 'fish', none: 'jab',
    'shield-wooden': 'block', 'shield-iron': 'block', 'shield-kite': 'block', 'shield-tower': 'block',
    'off-orb': 'orb', 'off-book': 'book'
  };
  const families = {
    swords: ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'arming', 'falchion'],
    axes: ['w3','w4'],
    maces: ['w5','w6'],
    fencing: ['w7', 'w14', 'w15', 'w16', 'rapier', 'halberd'],
    archery: ['w25', 'w26', 'w27'],
    magery: ['w8', 'w9', 'w10', 'w11', 'w12', 'w13', 'off-book', 'off-orb', 'none']
  };
  const secondary = ['shield-wooden', 'shield-iron', 'shield-kite', 'shield-tower', 'off-book', 'off-orb'];
  const tools = ['rod', 'farm-hoe', 'taming-crook'];
  const strip = id => typeof id === 'string' ? id.replace(/^gear\//, '') : '';
  function item(id) {
    const key = strip(id);
    return pick(aliases, key, Object.hasOwn(actions, key) ? key : 'none');
  }

  function stroke(key, discipline, technique) {
    const ordinary = actions[key];
    if (discipline === 'magery') return key === 'none' ? 'spell' : key === 'w8' ? 'channel' : ordinary;
    if (discipline === 'swords') {
      const heavy = ordinary === 'cleave';
      switch (technique) {
        case 'swords.cross-cut': case 'swords.hamstring': case 'swords.rending-cut':
          return heavy ? 'heavySweep' : 'sweep';
        case 'swords.iron-guard': case 'swords.guard-break': case 'swords.armor-shear':
          return heavy ? 'cleave' : 'short';
        case 'swords.pommel-strike':
          if (heavy) return key === 'w2' ? 'halfThrust' : 'cleave';
          return key === 'w3' || key === 'w5' ? 'short' : 'thrust';
      }
    }
    if (discipline === 'fencing') {
      if (ordinary === 'spear') return ordinary;
      if (key === 'w16') return 'stab';
      if (technique === 'fencing.drawn-point') return 'backhand';
      if (key === 'w14') return 'stab';
      if (key === 'w15') return technique === 'basic.fencing' ? 'descent' : 'thrust';
      if (['fencing.passata', 'fencing.redouble', 'fencing.backstab'].includes(technique)) return 'lunge';
    }
    return ordinary;
  }

  // Keep the combat id for intent and damage. The painter only accepts
  // authored body clips, even when warming an attack before a fight.
  const sharedClips = new Map([
    ['basic.axes','basic.swords'],['basic.maces','basic.swords'],
    ['swords.cleave','swords.cross-cut'],['fencing.impale','fencing.passata'],
    ['archery.volley','basic.archery'],
    ['axes.whirlwind','swords.cross-cut'],['axes.overrun','swords.long-cut'],
    ['maces.set-guard','swords.iron-guard'],['maces.judgment','swords.final-stroke'],
    ...'blink blizzard chain-lightning entangle flame-touch gust ice-lance life-drain lightning-bolt magic-barrage meteor poison poison-cloud regeneration scorch'
      .split(' ').map(key=>['magery.'+key,'basic.magery'])
  ]);
  function painted(look) {
    const id=look.technique;
    if (!id) return look;
    const clip=sharedClips.get(id) || (/^(axes|maces)\./.test(id) ? 'basic.swords' :
      id.startsWith('theft.') ? 'basic.fencing' : id);
    if (id===clip) return look;
    return {...look, technique:clip, action:stroke(look.item,techniques.get(clip).discipline,clip)};
  }

  function hands(id, a, attack, special) {
    const right = item(id.right), left = item(id.left);
    let primary = right === 'none' ? left : right;
    let off = right === 'none' ? 'none' : left;
    const key = attack?.technique;
    const backstab = key === 'backstab' || key === 'fencing.backstab';
    const def = techniques.get(key);
    const family = backstab || def?.discipline==='theft' ? 'fencing' : def?.discipline;
    const cast = (family || attack?.skill) === 'magery';
    if (key === 'brace' && actions[left] === 'block') {
      primary = left;
      off = 'none';
      if (right !== 'none') special.stowItem = right;
    } else if (cast && !families.magery.includes(primary)) {
      primary = families.magery.includes(left) ? left : 'none';
      off = 'none';
      if (right !== 'none') special.stowItem = right;
      if (left !== 'none' && left !== primary) special.stowOff = left;
    } else if (off !== 'none' && (tools.includes(primary) || secondary.includes(primary))) {
      // Paired two-hand weapons stow their shield in the painter. Standalone
      // tools cannot accept a second grip, so request a separate back layer.
      special.stowOff = off;
      off = 'none';
    }
    const compatible = family && families[family]?.includes(primary);
    const technique = compatible ? backstab ? 'fencing.backstab' : def.id : '';
    const discipline = cast ? 'magery' : compatible ? family : null;
    const held = primary === left && left !== 'none' ? a.shieldMaterial : a.weaponMaterial;
    return { item: primary, off, action: stroke(primary, discipline, technique), technique,
      material: pick(equipment, held?.id, 'Original') };
  }

  function fromIdentity(id, a, pose) {
    const intent = pose?.intent;
    if (!id || !a || !intent || pose.cinema || pose.drill || a.fishingPose ||
        !Number.isInteger(pose.source) || pose.source < 0 || pose.source > 7 ||
        [19, 20, 23].includes(pose.row)) return null;
    const { action, skill, technique } = intent;
    let mode = action;
    if (action === 'guard') mode = skill === 'archery' || technique === 'brace' ? 'attack' : 'hold';
    else if (action === 'idle') mode = 'hold';
    else if (!['walk', 'run', 'attack'].includes(action)) return null;
    const drawn = mode === 'attack' || action === 'guard' || intent.carry === 'drawn';
    const special = {};
    if (id.named) special.named = id.named;
    if (id.cloak) special.cloak = id.cloak;
    // Travel applies the shirt dye to exposed cloth only.
    const fabric = ['tunic', 'work', 'courier', 'robe', 'hood', 'embroidered'].includes(id.suit);
    const material = fabric || ['leather', 'studded', 'chain'].includes(id.suit);
    const hair = pick(cuts, id.cut, 'Loose');
    const look = {
      sex: id.sex, suit: suits.has(id.suit) ? id.suit : 'tunic',
      finish: pick(armor, a.armorMaterial?.id, pick(legacyMetal, id.metal, 'Original')),
      face: id.shade === 'dark' ? 'Dark' : id.shade === 'light' ? 'Light' : 'Standard',
      hair: id.sex === 'm' && hair === 'Braid' ? 'Tied' : hair,
      color: pick(highlights, String(id.colors?.[1]).toLowerCase(), 'Brown'),
      hat: hats.has(id.hat) ? id.hat : 'none',
      dye: dye(fabric && id.dye || material && id.armorPalette?.mid),
      gloves: pick(gloves, strip(id.gear?.hands), a.gl === 1 ? 'Thief' : 'Outfit'),
      power: true, ...hands(id, a, mode === 'attack' ? intent : null, special)
    };
    // The painter cache accepts flat scalar keys. Send either an exact
    // shirt dye or the three material stops in shadow, mid, light order.
    if (fabric && validColor(id.dye)) look.cloth = id.dye;
    else if (material && id.armorPalette) {
      const { shadow, mid, light } = id.armorPalette;
      if ([shadow, mid, light].every(validColor)) look.cloth = shadow + mid + light;
    }
    // The scene uses S, SW, ... while the painted banks use N, NE, ...
    const spec = { mode, d: (pose.source + 4) % 8, drawn, look };
    if (Object.keys(special).length) spec.special = special;
    return spec;
  }

  function resolve(a, entity, pose) {
    return a ? fromIdentity(identity.resolve(a, entity), a, pose) : null;
  }
  // The dedicated cast clock supplies its own progress. Equipped weapons and
  // off hands are temporarily absent, just as they are on the fishing turn.
  function fishing(id, a, source) {
    if (!id || !a) return null;
    return fromIdentity({ ...id, right: 'gear/rod', left: null },
      { ...a, fishingPose: false, weaponMaterial: null }, { source, intent: { action: 'attack' } });
  }

  return { resolve, fromIdentity, fishing, painted };
})();
if (typeof module !== 'undefined') module.exports = CharacterFieldLook;
