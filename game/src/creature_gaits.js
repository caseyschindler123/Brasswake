// Gaits describe the visible anatomy in CreatureFacingArt, including catalog-only creatures.
const CreatureGaits = { at: {
  // Grounded birds keep their painted wings folded and step on their two feet.
  s2: 'stride',    // Hen
  s6: 'stride',    // Duck
  s7: 'stride',    // Crow
  a10: 'stride',   // Pelican
  a12: 'stride',   // Oystercatcher
  a13: 'stride',   // Grey Heron
  a16: 'stride',   // Mallard
  a19: 'stride',   // Grey Partridge
  a22: 'stride',   // Barn Owl
  a23: 'stride',   // Greylag Goose
  a26: 'stride',   // Raven
  a36: 'stride',   // Ptarmigan
  a37: 'stride',   // White Pigeon
  a38: 'stride',   // Peacock
  a39: 'stride',   // Swan
  b105: 'stride',  // Name-Tag Parrot
  b206: 'stride',  // Shortlist Magpie
  b405: 'stride',  // Looking-Glass Twins, two standing birds

  // Upright creatures, including robed figures with visible feet.
  b505: 'stride',  // Stopgap Tinker
  b805: 'stride',  // Table-Builder Beaver, forepaws occupied by carpentry
  boss5: 'stride', // The Brass Warden
  boss6: 'stride', // The Lich of Kell, boots below the robe and spectral entourage
  d11: 'stride',   // Bilge Scavenger
  d12: 'stride',   // Barnacle Guard
  d31: 'stride',   // Barrow Soldier
  d32: 'stride',   // Grave Tender
  d81: 'stride',   // Index Automaton
  d82: 'stride',   // Ink Familiar, two clawed feet below its trailing plumes
  k1: 'stride',    // The Drowned Knight
  k2: 'stride',    // The Reed Guardian
  k3: 'stride',    // The Barrow King
  k5: 'stride',    // The Slag Golem
  k6: 'stride',    // The Crystal Sentinel
  k7: 'stride',    // The Frost Warden
  k8: 'stride',    // The Clockwork Archivist, many arms and two feet
  l17: 'stride',   // Goblin Miner
  l18: 'stride',   // Goblin Slinger
  l19: 'stride',   // Rock Troll
  l20: 'stride',   // Troll Warchief
  l23: 'stride',   // Yeti
  l25: 'stride',   // Animated Armor
  l26: 'stride',   // Brass Crossbow Automaton
  l27: 'stride',   // Marble Sentinel
  l28: 'stride',   // Brass Marshal

  // Four grounded limbs, including articulated forelimbs on the Shardling.
  'cinder-drake': 'trot',
  'ashwing-dragon': 'trot',
  s1: 'trot',      // Cow
  s3: 'trot',      // Pig
  s5: 'trot',      // Sheepdog
  s8: 'trot',      // Donkey
  a11: 'trot',     // Dock Cat
  a14: 'trot',     // River Otter
  a17: 'trot',     // Hill Ram
  a18: 'trot',     // Badger
  a20: 'trot',     // Stoat
  a21: 'trot',     // Hedgehog
  a25: 'trot',     // Fire Salamander
  a27: 'trot',     // Rock Lizard
  a28: 'trot',     // Mouflon
  a32: 'trot',     // Cave Mole
  a33: 'trot',     // Arctic Fox
  a35: 'trot',     // Elk
  a40: 'trot',     // Stray Terrier
  b507: 'trot',    // Zero Tortoise
  boss3: 'trot',   // The Fell Hydra, four feet under the three necks
  boss7: 'trot',   // The Frost Sphinx, standing on four paws with folded wings
  d21: 'trot',     // Sluice Stalker
  d51: 'trot',     // Furnace Hound
  d61: 'trot',     // Shardling, knuckles and hind feet
  d71: 'trot',     // Rime Wolf
  l21: 'trot',     // Winter Wolf
  l22: 'trot',     // Snow Lynx
  l24: 'trot',     // Great White Wolf
  l29: 'trot',     // Ink Hound

  // Multiple pairs of independently planted legs.
  b506: 'scuttle', // Trimming Mantis
  b605: 'scuttle', // Borrowed-Shell Hermit
  d41: 'scuttle',  // Root Crawler
  d42: 'scuttle',  // Silk Widow

  // Hind limbs propel these compact bodies together.
  a15: 'hop',      // Bullfrog
  a24: 'hop',      // Brown Hare
  a31: 'hop',      // Cave Cricket
  a34: 'hop',      // Snow Hare

  // Body or tentacle undulation, with short flippers or vestigial legs.
  a09: 'paddle',   // Harbour Seal, foreflippers and trailing hind flippers
  a30: 'slither',  // Olm
  boss4: 'pulse',   // The River Kraken moves the tentacles beneath its mantle.
  k4: 'slither',   // The Tunnel Wyrm

  a29: 'flap',     // Horseshoe Bat, compact wing membranes
  boss2: 'float',  // The Marsh Wraith, trailing cloth with no feet
} };

// A robe hem, folded wing or low belly can sit well below the usual leg joint.
// Measure down from the top of the visible paint, with the ground at 1.
CreatureGaits.hinge = {
  boss6: .79, d32: .79, k1: .66, k7: .67,
  s2: .68, s6: .69, a10: .74, a16: .71, a19: .72, a22: .76,
  a36: .72, a37: .70, a38: .72, a39: .76,
  a21: .73, a32: .66, b507: .69,
};

// Rigid parts below the leg joint, measured separately on each painted bearing.
// [x / painted width, y / painted height, radius / painted height].
CreatureGaits.pins = {
  boss5: { // Bell forearm
    f: [[.13,.63,.105]], ur: [[.91,.61,.085]], dr: [[.13,.62,.10]],
  },
  d11: { // Billhook
    f: [[.04,.69,.074]], dl: [[.03,.63,.064]], dr: [[.52,.71,.057]],
  },
  d12: { // Low end of the forward-right sword
    dr: [[.68,.67,.074],[.88,.70,.075]],
  },
  d31: { // Sword points
    f: [[.17,.67,.077],[.065,.76,.075]], ul: [[.87,.67,.075]],
    b: [[.94,.71,.084]], dr: [[.78,.66,.09]],
  },
  d32: { // Staff ends below the robe hem
    f: [[.13,.85,.065],[.13,.92,.055]], dl: [[.21,.85,.05]],
    l: [[.15,.85,.055]], b: [[.90,.85,.055],[.90,.92,.052]],
    ur: [[.74,.85,.07],[.72,.95,.056]], s: [[.78,.85,.066],[.78,.95,.056]],
    dr: [[.30,.84,.05],[.27,.94,.045]],
  },
  d81: { // Lower projecting spear butt
    f: [[.93,.65,.073]], dl: [[.94,.66,.074]], ul: [[.07,.65,.07]],
    b: [[.075,.65,.071]], ur: [[.08,.65,.072]],
  },
  k1: { // Anchor flukes and the low curved chain
    f: [[.11,.78,.11],[.16,.88,.065]], dl: [[.085,.74,.08],[.23,.81,.065],[.32,.90,.06]],
    l: [[.06,.67,.073],[.23,.75,.074],[.37,.84,.072]],
    b: [[.90,.70,.071]], ur: [[.93,.74,.065],[.77,.80,.065],[.69,.88,.06]],
    s: [[.88,.76,.068],[.69,.77,.065],[.59,.86,.066]],
    dr: [[.90,.66,.063],[.74,.74,.068],[.59,.85,.067]],
  },
  k2: { // Reed staff shafts beside the feet
    f: [[.27,.69,.067],[.29,.80,.057],[.30,.88,.045]],
    dl: [[.31,.74,.065],[.33,.84,.046]], l: [[.28,.75,.062],[.31,.84,.049]],
    b: [[.72,.70,.063],[.67,.82,.052]], ur: [[.70,.73,.072],[.67,.84,.055]],
    s: [[.72,.71,.07],[.69,.82,.061],[.67,.91,.049]], dr: [[.33,.75,.041]],
  },
  k3: { // Exposed low sword tips
    dl: [[.11,.68,.075]], dr: [[.87,.67,.079]],
  },
  k7: { // Ice spear shafts
    f: [[.16,.78,.072],[.17,.88,.054]], dl: [[.22,.75,.069],[.25,.84,.052]],
    l: [[.20,.75,.068],[.23,.85,.052]], b: [[.83,.76,.067],[.82,.85,.053]],
    ur: [[.70,.75,.055],[.66,.84,.044]], s: [[.77,.76,.07],[.74,.87,.061]],
    dr: [[.54,.75,.046],[.57,.83,.042]],
  },
  l20: { // Mace heads
    f: [[.105,.83,.13]], dl: [[.105,.71,.12]], l: [[.14,.64,.13]],
    ul: [[.16,.62,.105]], b: [[.90,.68,.10]], ur: [[.89,.655,.11]],
    s: [[.85,.69,.13]], dr: [[.10,.83,.11]],
  },
  l25: { // Axe haft
    f: [[.25,.66,.06]], dl: [[.38,.74,.055],[.40,.84,.047]],
    l: [[.48,.74,.065],[.50,.83,.052]], b: [[.81,.73,.063],[.79,.84,.044]],
    ur: [[.72,.66,.055]], s: [[.60,.68,.069],[.57,.76,.049]],
  },
  l28: { // Sceptre handles
    f: [[.14,.66,.057]], dl: [[.22,.63,.05]],
  },
};
