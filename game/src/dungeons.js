const Dungeons = (() => {
  const Layouts = typeof DungeonLayouts !== 'undefined' ? DungeonLayouts : require('./dungeon_layouts.js');
  const Expeditions = typeof DungeonExpeditions !== 'undefined' ? DungeonExpeditions : require('./dungeon_expeditions.js');
  const Diagonal = typeof DungeonDiagonal !== 'undefined' ? DungeonDiagonal : require('./dungeon_diagonal.js');
  const Trials = typeof SliceTrials !== 'undefined' ? SliceTrials : require('./slice_trials.js');
  const CombatProfiles = typeof CreatureCombatProfiles !== 'undefined' ? CreatureCombatProfiles : require('./creature_combat_profiles.js');
  const Depths = typeof PilgrimageExpeditionDepths === 'undefined'
    ? (typeof require === 'function' ? require('./pilgrimage_expeditions_depths') : null) : PilgrimageExpeditionDepths;
  const WALL = 0, FLOOR = 1, WATER = 2, HAZARD = 3, BRIDGE = 4;
  const W = 124, H = 109;

  const themes = {
    1: { id: 'bilge', floor: '#374043', alternate: '#404845', wall: '#171f24', water: '#184850', hazard: '#6d6a38', bridge: '#675647', accent: '#dcac6c', gate: 'Iron floodgate', control: 'Pump handle', secret: 'Loose mooring ring', cache: 'Dockhand’s strongbox', hazardText: 'Brine spills over the stones.' },
    2: { id: 'sluice', floor: '#394741', alternate: '#454d38', wall: '#192622', water: '#234d42', hazard: '#697442', bridge: '#716049', accent: '#b4c273', gate: 'Sluice gate', control: 'Sluice wheel', secret: 'Hollow reed screen', cache: 'Lockkeeper’s box', hazardText: 'The green shallows burn through leather.' },
    3: { id: 'barrows', floor: '#48433f', alternate: '#514943', wall: '#241f22', water: '#40565f', hazard: '#785161', bridge: '#6e6356', accent: '#d4a779', gate: 'Burial seal', control: 'Stone clasp', secret: 'Loose offering slab', cache: 'Offering coffer', hazardText: 'Violet dust rises from the cracked tiles.' },
    4: { id: 'tangle', floor: '#484638', alternate: '#514832', wall: '#222621', water: '#3b4a48', hazard: '#76683e', bridge: '#746153', accent: '#b6a96f', gate: 'Webbed passage', control: 'Taut silk cord', secret: 'Hollow root wall', cache: 'Silk-wrapped chest', hazardText: 'The yellow mushrooms sting when crushed.' },
    5: { id: 'slag', floor: '#4c3a34', alternate: '#574239', wall: '#261c20', water: '#683a2a', hazard: '#bc5229', bridge: '#756252', accent: '#ec9d58', gate: 'Vent shutter', control: 'Forge valve', secret: 'Counterweighted plate', cache: 'Tool chest', hazardText: 'Heat shimmers over the red stone.' },
    6: { id: 'crystal', floor: '#394353', alternate: '#464969', wall: '#222136', water: '#214c66', hazard: '#775598', bridge: '#61738a', accent: '#b1b7f3', gate: 'Crystal barrier', control: 'Prism switch', secret: 'Clouded mirror', cache: 'Surveyor’s case', hazardText: 'The sharp violet crystals cut on contact.' },
    7: { id: 'ice', floor: '#425363', alternate: '#4e6372', wall: '#202e40', water: '#244b66', hazard: '#58899a', bridge: '#637688', accent: '#bde4f4', gate: 'Ice barrier', control: 'Iron wedge', secret: 'Cracked ice panel', cache: 'Climber’s chest', hazardText: 'The thin blue ice breaks underfoot.' },
    8: { id: 'archive', floor: '#4d403a', alternate: '#554844', wall: '#2b2030', water: '#453a59', hazard: '#744260', bridge: '#796457', accent: '#d5ae78', gate: 'Archive grille', control: 'Brass release', secret: 'Hinged shelf', cache: 'Records chest', hazardText: 'The spilled ink eats through cloth.' }
  };

  const species = {};
  function roster(r, entries) {
    return entries.map(([id, name, role, scale, bounty, description]) => {
      species[id] = { id, art: id, name, role, scale, tpl: `b${r}0${bounty}`, description };
      return id;
    });
  }
  const rosters = {
    1: roster(1, [
      ['d11', 'Bilge Scavenger', 'skirmisher', .63, 1, 'A long-legged rat that gnaws through tarred rope.'],
      ['d12', 'Barnacle Guard', 'armored', .95, 3, 'A drowned dock guard in a coat of barnacles.'],
      ['b101', 'Wharf Rat', 'skirmisher', .32, 1, 'A grey rat from the rope piles.'],
      ['b103', 'Shore Crab', 'armored', .34, 3, 'A slow crab with a hard red shell.'],
      ['b104', 'Violet Imp', 'caster', .5, 4, 'An imp that throws sparks from the rafters.'],
      ['l04', 'Smuggler', 'brute', .83, 2, 'A smuggler with a knife and a cellar key.']
    ]),
    2: roster(2, [
      ['d21', 'Sluice Stalker', 'skirmisher', .76, 1, 'A marsh hunter with wide feet that run over the mud.'],
      ['d22', 'Reed Hexer', 'caster', .89, 4, 'A fen witch with dried reeds tied to her staff.'],
      ['b201', 'Marsh Goblin', 'skirmisher', .62, 1, 'A goblin that digs in the mud for coins.'],
      ['b202', 'Bog Leech', 'skirmisher', .38, 2, 'A fat leech that hides under wet planks.'],
      ['l08', 'Bog Witch', 'caster', .83, 4, 'A witch who lives in the marsh.'],
      ['b205', 'Fen Toad', 'brute', .32, 5, 'A stubborn toad from the reed beds.']
    ]),
    3: roster(3, [
      ['d31', 'Barrow Soldier', 'armored', .93, 1, 'A skeleton wearing the brass plates it was buried in.'],
      ['d32', 'Grave Tender', 'caster', .85, 4, 'A robed skeleton with a lamp full of burial ash.'],
      ['l16', 'Skeleton Archer', 'skirmisher', .83, 3, 'A skeleton that shoots from between the tombs.'],
      ['l15', 'Lich', 'caster', .93, 4, 'A mage buried with its spellbook.'],
      ['b302', 'Gold Slug', 'brute', .34, 2, 'A heavy slug that eats the gold from funeral wreaths.'],
      ['b304', 'Hill Wisp', 'caster', .38, 4, 'A point of cold light above the grave earth.']
    ]),
    4: roster(4, [
      ['d41', 'Root Crawler', 'skirmisher', .78, 3, 'A pale burrowing insect with jaws that chew through roots.'],
      ['d42', 'Silk Widow', 'armored', .98, 4, 'A black spider wrapped in layers of hardened silk.'],
      ['l10', 'Giant Spider', 'skirmisher', .85, 3, 'A hunting spider that waits at tunnel mouths.'],
      ['l11', 'Spider Broodmother', 'brute', 1.18, 4, 'A large spider that guards the egg sacs.'],
      ['b403', 'Grey Wolf', 'skirmisher', .59, 3, 'A grey wolf hunting underground for prey.'],
      ['b404', 'Lantern Ghost', 'caster', .75, 4, 'A lost runner carrying a lit hand lamp.']
    ]),
    5: roster(5, [
      ['d51', 'Furnace Hound', 'skirmisher', .82, 2, 'A lean hound with furnace sparks in its teeth.'],
      ['d52', 'Slag Binder', 'caster', .93, 1, 'A furnace worker holding a ladle of liquid slag.'],
      ['b501', 'Slag Golem', 'brute', 1.12, 1, 'A heavy block of forge waste that walks.'],
      ['b502', 'Ember Moth', 'skirmisher', .42, 2, 'A moth that drops hot sparks from its wings.'],
      ['b503', 'Brass Beetle', 'armored', .42, 3, 'A beetle with a brass shell.'],
      ['b504', 'Cinder Spider', 'skirmisher', .58, 4, 'A spider that spins over warm vents.']
    ]),
    6: roster(6, [
      ['d61', 'Shardling', 'armored', .71, 4, 'A small creature with bright crystals growing through its hide.'],
      ['d62', 'Crystal Seer', 'caster', .93, 2, 'A pale cave dweller carrying a lantern made of crystal.'],
      ['b601', 'Cave Ghoul', 'skirmisher', .83, 1, 'A cave hunter with keen hearing.'],
      ['b602', 'Violet Shade', 'caster', .83, 2, 'A violet shadow in the reflected light.'],
      ['b603', 'Deep Shade', 'caster', .88, 3, 'A shadow from the lowest tunnels.'],
      ['b604', 'Barrow Golem', 'brute', 1.17, 4, 'A slow creature made of stone and cave moss.']
    ]),
    7: roster(7, [
      ['d71', 'Rime Wolf', 'skirmisher', .83, 1, 'A snow-white wolf with frost packed between its claws.'],
      ['d72', 'Icebound Guard', 'armored', 1.03, 3, 'A guard with its armor frozen shut.'],
      ['l21', 'Winter Wolf', 'skirmisher', .7, 1, 'A thick-coated wolf from the mountain pass.'],
      ['l23', 'Yeti', 'brute', 1.3, 3, 'A large cave dweller with white fur.'],
      ['b702', 'Ice Wisp', 'caster', .42, 2, 'A blue-white light that drifts above the frozen floor.'],
      ['b704', 'Snow Ghost', 'caster', .83, 4, 'A ghost in the clothes of a mountain runner.']
    ]),
    8: roster(8, [
      ['d81', 'Index Automaton', 'armored', .96, 4, 'A brass clerk with a bundle of index cards in its chest.'],
      ['d82', 'Ink Familiar', 'caster', .68, 1, 'A small creature made from a spell and a bottle of ink.'],
      ['l29', 'Ink Hound', 'skirmisher', .6, 1, 'A hound that leaves wet footprints across the shelves.'],
      ['l30', 'Cloaked Archivist', 'caster', .83, 2, 'An archivist who still guards the restricted shelves.'],
      ['l31', 'Archivist Guard', 'armored', .83, 3, 'A guard in a coat lined with plates.'],
      ['b804', 'Tome Golem', 'brute', 1.08, 4, 'A large creature built from heavy books.']
    ])
  };
  const keepers = [
    ['The Drowned Knight', 'armored', .88], ['The Reed Guardian', 'caster', 1],
    ['The Barrow King', 'armored', .92], ['The Tunnel Wyrm', 'brute', 1.5],
    ['The Slag Golem', 'brute', 1.33], ['The Crystal Sentinel', 'caster', 1.17],
    ['The Frost Warden', 'armored', 1.08], ['The Clockwork Archivist', 'armored', 1]
  ];
  keepers.forEach(([name, role, scale], i) => {
    const id = `k${i + 1}`;
    species[id] = { id, art: id, name, role, scale, tpl: `b${i + 1}03`, description: 'Guards the vault and the travel note inside.' };
  });

  const floorRosters = [
    ['b101 b103 d11'.split(' '), 'l04 b104 d12'.split(' '), 'wreck-diver bell-wraith drowned-bailiff'.split(' '), 'anchor-crab wreck-siren keelbreaker'.split(' ')],
    ['b205 b202 b201'.split(' '), 'd21 l09 d22'.split(' '), 'mire-crocodile l08 root-strangler'.split(' '), 'flood-eel weir-hydra drowned-colossus'.split(' ')],
    ['b302 tomb-beetle b304'.split(' '), 'l16 d31 d32'.split(' '), 'cairn-hound oathbound-knight l15'.split(' '), 'marrow-stalker funeral-bellringer ossuary-giant'.split(' ')],
    ['d41 burrow-bat b403'.split(' '), 'l10 b404 d42'.split(' '), 'blind-burrower silk-hunter l11'.split(' '), 'spore-shepherd hollowback root-dragon'.split(' ')],
    ['cinder-mouse b502 b503'.split(' '), 'b504 d51 rivet-thrower'.split(' '), 'd52 bellows-drake iron-ram'.split(' '), 'crucible-tender iron-mantis walking-furnace'.split(' ')],
    ['cave-moth quartz-beetle d61'.split(' '), 'b601 b602 chime-bat'.split(' '), 'd62 b603 b604'.split(' '), 'echo-hunter prism-weaver geode-wyrm'.split(' ')],
    ['snow-rat b702 l21'.split(' '), 'd71 b704 d72'.split(' '), 'shelf-stalker l23 l12'.split(' '), 'whiteout-stalker glacier-seer rime-mammoth'.split(' ')],
    ['bookworm paper-moth d82'.split(' '), 'l29 d81 l31'.split(' '), 'l30 redactor b804'.split(' '), 'brass-bailiff charter-wraith iron-librarian'.split(' ')],
  ];
  const authoredSpecies = [
    ["wreck-diver","Wreck Diver","l04","skirmisher",0.82,5],
    ["bell-wraith","Bell Wraith","b404","caster",0.86,6],
    ["drowned-bailiff","Drowned Bailiff","d12","armored",1,7],
    ["anchor-crab","Anchor Crab","b103","armored",0.95,8],
    ["wreck-siren","Wreck Siren","d62","caster",0.96,8,105],
    ["keelbreaker","Keelbreaker Leviathan","l14","brute",1.5,8],
    ["mire-crocodile","Mire Crocodile","a15","skirmisher",0.93,5],
    ["root-strangler","Root Strangler","d41","brute",1.15,6],
    ["flood-eel","Flood Eel","b202","skirmisher",0.85,8],
    ["weir-hydra","Weir Hydra","l14","brute",1.4,8,105],
    ["drowned-colossus","Drowned Colossus","b604","armored",1.35,8],
    ["tomb-beetle","Tomb Beetle","b503","armored",0.5,2],
    ["cairn-hound","Cairn Hound","d51","skirmisher",0.88,5],
    ["oathbound-knight","Oathbound Knight","d31","armored",0.95,6],
    ["marrow-stalker","Marrow Stalker","l16","skirmisher",0.9,8],
    ["funeral-bellringer","Funeral Bellringer","d32","caster",0.96,8,110],
    ["ossuary-giant","Ossuary Giant","l12","brute",1.4,8],
    ["burrow-bat","Burrow Bat","a29","skirmisher",0.55,2],
    ["blind-burrower","Blind Burrower","d41","armored",1.05,5],
    ["silk-hunter","Silk Hunter","l10","skirmisher",0.95,6],
    ["spore-shepherd","Spore Shepherd","d22","caster",0.89,8],
    ["hollowback","Hollowback Centipede","d41","armored",1.24,8,110],
    ["root-dragon","Root Dragon","l13","brute",1.4,8],
    ["cinder-mouse","Cinder Mouse","b101","skirmisher",0.32,1],
    ["rivet-thrower","Rivet Thrower","l26","skirmisher",0.93,4],
    ["bellows-drake","Bellows Drake","l13","caster",1.11,5],
    ["iron-ram","Iron Ram","b501","armored",1.22,6],
    ["crucible-tender","Crucible Tender","d52","caster",0.93,8],
    ["iron-mantis","Iron Mantis","d41","skirmisher",1.1,8,115],
    ["walking-furnace","Walking Furnace","k5","brute",1.5,8],
    ["cave-moth","Cave Moth","b502","skirmisher",0.42,1],
    ["quartz-beetle","Quartz Beetle","b503","armored",0.52,2],
    ["chime-bat","Chime Bat","a29","skirmisher",0.58,4],
    ["echo-hunter","Echo Hunter","b601","skirmisher",0.95,8],
    ["prism-weaver","Prism Weaver","d62","caster",1,8,115],
    ["deep-seam-shade","Deep Seam Shade","b603","caster",.93,8,115],
    ["geode-wyrm","Geode Wyrm","k4","brute",1.4,8],
    ["snow-rat","Snow Rat","b101","skirmisher",0.32,1],
    ["shelf-stalker","Shelf Stalker","l22","skirmisher",0.9,7],
    ["whiteout-stalker","Whiteout Stalker","b704","skirmisher",0.96,8],
    ["glacier-seer","Glacier Seer","k6","caster",1.12,8,120],
    ["rime-mammoth","Rime Mammoth","l12","brute",1.5,8],
    ["bookworm","Bookworm","b202","skirmisher",0.4,1],
    ["paper-moth","Paper Moth","b502","caster",0.48,2],
    ["redactor","Redactor","d82","caster",1,7],
    ["brass-bailiff","Brass Bailiff","l28","armored",1.22,8],
    ["charter-wraith","Charter Wraith","b802","caster",1.02,8,120],
    ["iron-librarian","Iron Librarian","d81","brute",1.26,8],
  ];
  const deepBosses = [
    ["Admiral of the Wrecks","d12","caster","The admiral rings the bell. Get behind the keel or interrupt him."],
    ["Keeper of the Black Weir","d22","brute","The sluice arm rises. Move to the bank or behind a pier."],
    ["The Pallbearer","d31","brute","The Pallbearer lifts the bier. Leave the aisle in front of it."],
    ["The Root-Eater","k4","brute","Soil falls from the roots. Retreat across the next bridge."],
    ["The Foundry Master","k5","caster","The ladle glows. Fall back along the cold casting lane."],
    ["The Glass Surveyor","d62","caster","A prism lights up. Break sight behind an unlit pillar."],
    ["The White Hart of Winter","a35","skirmisher","The hart lowers its antlers. Step out of the lane."],
  ];
  const storyFloors = [0,0,1,1,2,2,2,3];
  const lairCircles = [4,4,4,2,2,3,3,2,3,4,6,7,5,8,6,3,6,6,6,6,2,7,7,7,8,8,8,8,3,7,4,8];
  const circles = {
    d11:1, d12:3, l04:2, b104:1, d21:3, l09:3, d22:4,
    l08:2, d31:3, d32:4, l16:3, l15:6, d41:1, d42:4,
    l10:4, l11:6, b502:2, b503:3, b504:5, d51:4, d52:5,
    d61:2, b601:3, b602:4, d62:6, d71:4, b704:3, d72:4,
    l21:2, l23:7, l12:7, d82:2, l29:3, d81:4, l31:4,
    l30:7, b804:8, b702:2,
  };
  function addSpecies(id,name,art,role,scale,circle,ceiling,extra={}) {
    species[id] = {id,name,art,role,scale,circle,ceiling,tpl:'b'+Math.max(1,circle)+'01',...extra};
  }
  for (const row of authoredSpecies) addSpecies(...row);
  // Training ratings name the useful practice band independently of the SQL lesson.
  // Existing paintings supply the related forms unless the species has its own cut.
  const families = [
    ['cove-sentry', 'Cove Sentry', 'l04', 'skirmisher', .95, 3, 35],
    ['wreck-hook', 'Wrecker Hookman', 'l06', 'brute', 1.06, 3, 39],
    ['barnacle-warden', 'Barnacle Warden', 'd12', 'armored', 1.10, 4, 44, 'front', 'The warden braces. Step around the shield before it strikes.'],
    ['reedback-leech', 'Reedback Leech', 'l09', 'skirmisher', .93, 3, 39, 'charge', 'The leech coils. Step to the side before it lunges.'],
    ['sluice-maw', 'Sluice Maw', 'l09', 'brute', 1.18, 4, 45, 'charge', 'The maw draws back. Leave the channel before it lunges.'],
    ['barrow-champion', 'Barrow Champion', 'd31', 'armored', 1.16, 5, 52, 'front', 'The champion raises its shield. Get to its side.'],
    ['great-cairn-hound', 'Great Cairn Hound', 'd51', 'skirmisher', 1.12, 5, 59, 'charge', 'The hound lowers its head. Step clear of its charge.'],
    ['silk-weaver', 'Silk Weaver', 'd42', 'caster', .91, 5, 59, 'emergence', 'The weaver aims at the ground beneath you. Keep moving.'],
    ['hedge-stalker', 'Hedge Stalker', 'l10', 'skirmisher', 1.07, 6, 65, 'charge', 'The stalker gathers its legs. Step away from its leap.'],
    ['cinder-drake', 'Cinder Drake', 'cinder-drake', 'caster', 1.15, 6, 73, 'breath', 'The drake draws a breath. Step out of the cone.'],
    ['slag-ram', 'Slag Ram', 'b501', 'armored', 1.02, 6, 76, 'charge', 'The ram digs in. Sidestep the charge.'],
    ['vent-custodian', 'Vent Custodian', 'd52', 'caster', 1.08, 6, 77, 'lane', 'The custodian raises a hot ladle. Leave the lane.'],
    ['ashwing-wyvern', 'Ashwing Wyvern', 'l13', 'skirmisher', 1.48, 7, 79, 'charge', 'The wyvern dips its head. Leave its flight line.'],
    ['kiln-sentinel', 'Kiln Sentinel', 'd81', 'armored', 1.21, 7, 82, 'front', 'The sentinel locks its feet. Step aside from the hammer.'],
    ['dross-breaker', 'Dross Breaker', 'b501', 'brute', 1.35, 7, 85, 'front', 'The breaker raises both arms. Move to its side.'],
    ['ashwing-dragon', 'Ashwing Dragon', 'ashwing-dragon', 'caster', 1.76, 7, 86, 'sweep', 'The dragon turns its throat toward you. Leave the wide cone or break sight.'],
    ['foundry-juggernaut', 'Foundry Juggernaut', 'k5', 'brute', 1.58, 8, 90, 'lane', 'The juggernaut lifts its furnace arm. Clear the lane.'],
    ['charter-enforcer', 'Charter Enforcer', 'l28', 'armored', 1.24, 8, 98, 'front', 'The enforcer plants its feet. Move around its guard.'],
    ['vault-tome-golem', 'Vault Tome Golem', 'b804', 'brute', 1.32, 8, 99, 'lane', 'The golem pulls back its arm. Leave the aisle.'],
    ['registry-automaton', 'Registry Automaton', 'd81', 'armored', 1.24, 8, 100, 'charge', 'The automaton winds its spring. Step clear of the charge.'],
  ];
  for (const [id,name,art,role,scale,circle,rating,pattern,tell] of families) {
    addSpecies(id,name,art,role,scale,circle,100,{rating,pattern,tell,description:tell});
  }

  // Add mixed pockets without changing the meaning or position of an existing
  // spawn key. The room is an exact legacy chamber or an authored station.
  const huntPockets = {
    '1:1': [['barnacle-warden','x'],['cove-sentry','C'],['d11','y']],
    '2:1': [['sluice-maw','2'],['reedback-leech','4'],['b201','6']],
    '3:1': [['barrow-champion','2'],['great-cairn-hound','5'],['b304','7']],
    '3:2': [['barrow-champion','4'],['d32','6']],
    '4:1': [['silk-weaver','2'],['hedge-stalker','5'],['d41','7']],
    '4:2': [['silk-weaver','4'],['d42','6']],
    '5:1': [['vent-custodian','3'],['dross-breaker','7'],['b503','5']],
    '5:2': [['vent-custodian','4'],['dross-breaker','7'],['d51','6']],
    '8:2': [['registry-automaton','8'],['d81','4'],['l31','6']],
  };
  addSpecies('l09','Giant Leech','l09','skirmisher',.7,3);
  addSpecies('l12','Frost Giant','l12','brute',1.48,7);
  addSpecies('l31','Archivist Guard','l31','armored',.83,4);
  addSpecies('cellar-rat','Cellar Rat','b101','skirmisher',.32,1,undefined,{starter:true});
  const bossPatterns=['lane','lane','front','emergence','lane','line-of-sight','charge','lane'];
  deepBosses.forEach(([name,art,role,tell],i)=>{
    addSpecies('deep'+(i+1),name,art,role,1.15,8,105+5*Math.floor(i/2),{tell,pattern:bossPatterns[i],mult:2.4});
  });
  species.k8.ceiling=120;
  species.k8.tell='The Archivist raises its seal. Move out of the aisle before it strikes.';
  species.k8.pattern=bossPatterns[7];
  addSpecies('borrowers-wraith', 'The Borrower’s Wraith', 'b802', 'caster', 1.14, 8, 120, {
    pattern:'line-of-sight', tell:'Silver ink gathers around the wraith. Break sight behind a wall before it strikes.',
  });

  if (Depths) {
    addSpecies('pw-depths-shade', 'Deep Seam Shade', 'b603', 'caster', 1.09, 8, 120,
      { tell:'Light gathers around the shade.', pattern:'line-of-sight', mult:1.65 });
    addSpecies(Depths.BOSS_ID, 'Keeper of the Measure', 'k8', 'caster', 1.22, 8, 120,
      { tell:'The keeper’s bell lifts as the rail gathers light.', pattern:'lane', mult:3.2, fixedHealth:345 });
  }

  // Common approaches become more dangerous by depth. Species retain their SQL
  // and training profiles, and the old side rooms still provide gentler pockets.
  const routeCircles = [
    [1, 2, 5, 8], [2, 3, 5, 8], [2, 3, 5, 8], [3, 4, 5, 8],
    [4, 5, 6, 8], [5, 6, 6, 8], [6, 6, 7, 8], [7, 7, 7, 8],
  ];
  const dangerSkills = [0, 32, 45, 54, 62, 70, 77, 83, 88];

  const wildlifeCatalog = typeof WildernessSpecies === 'undefined' ? require('./wilderness_species') : WildernessSpecies;
  function wildOpponent(enemy,row) {
    const large=row.height>=1 || row.length>=1.7;
    // Small aerial hunters pursue prey, not people. Long ambush predators
    // can still be dangerous even when they lie low on the water.
    const hunter=row.temperament==='predatory' && (large || row.pose!=='overhead' && (row.height>.55 || row.social==='pack'));
    const hostile=hunter || row.temperament==='aggressive' || row.temperament==='territorial';
    // Large defensive animals can put up a fight but do not hunt the player.
    const fights=hostile || (large && row.temperament==='defensive');
    const area=Number.isInteger(enemy.r) && enemy.r>=1 && enemy.r<=8 ? enemy.r : row.region;
    const circle=fights ? Math.min(8,area+(row.tier>=5?1:0)) : 0;
    const combat=fights ? CombatProfiles.wild(row,circle,large) : null;
    const diff=fights ? 8+12*(circle-1)+(large?4:0) : 4;
    return {id:row.id,wildlife:true,circle,sql:circle,dangerCircle:circle,dangerSkill:dangerSkills[circle],
      overwhelmingDamage:false,combat,diff,trainingDifficulty:diff,mult:1,role:large?'brute':'',
      special:false,hostile,tutorial:false,animal:!fights,fixedHealth:combat?.hp??Math.round(36*row.height)};
  }

  function combatProfile(enemy) {
    const inst=enemy?.inst || {}, id=enemy?.species || inst.lk || inst.art || inst.tpl || '';
    const wild=wildlifeCatalog.get(inst.tpl);
    if((wild?.surface||wild?.site) && (!enemy.kind || enemy.kind==='mon') && !enemy.tutorial && !enemy.rankedOpponent &&
       !enemy.mastery && !enemy.deepBoss && !enemy.lieutenant && !enemy.challengeBoss &&
       !inst.lair && !inst.dungeon && !inst.elite && !inst.lead && !enemy.species &&
       (inst.wilderness || enemy.terr?.type==='animal' && enemy.terr.wilderness ||
        wild.surface && wild.kind!=='monster' && !/^a\d+$/.test(inst.tpl)))return wildOpponent(enemy,wild);
    const record=species[id] || {};
    const examiner=enemy?.kind==='boss', keeper=/^k[1-8]$/.test(id);
    const wildlife=/^a\d+/.test(id);
    const harmless=!examiner&&(wildlife||id==='b102'||id==='b103');
    const fallbackCircle = /^b[1-8]0\d/.test(id) ? Number(id[1])
      : /^l\d+/.test(id) ? lairCircles[Number(id.slice(1))-1] : 1;
    const circle=Depths && enemy?.expedition===Depths.ID ? Depths.CIRCLE : harmless ? 0 : examiner ? enemy.r : record.circle ?? circles[id] ?? (keeper ? Number(id[1]) : fallbackCircle);
    const role=record.role || (examiner?'caster':'');
    const special=examiner||keeper||enemy?.mastery||enemy?.deepBoss||enemy?.challengeBoss||enemy?.lieutenant||!!inst.elite;
    const adjustment=examiner?14:record.mult||keeper?6:role==='brute'?4:role==='armored'?2:role==='caster'?1:0;
    const region=enemy?.r||circle, floor=enemy?.floor??enemy?.f;
    const throughRoute=Number.isInteger(floor)&&!enemy?.tutorial&&(
      !enemy?.room||/^[A-Z0-9]$/.test(enemy.room));
    const routeCircle=throughRoute?routeCircles[region-1]?.[floor]||0:0;
    const dangerCircle=Math.max(circle,harmless?0:routeCircle);
    const trial=examiner?Trials.profile(region,'examiner'):
      enemy?.mastery?Trials.profile(region,'mastery'):
      keeper&&enemy?.storyKeeper?Trials.profile(region,'keeper'):null;
    const dangerSkill=trial?.opposed??dangerSkills[dangerCircle];
    const overwhelmingDamage=throughRoute&&floor>0&&dangerCircle>=4;
    const baseDiff=record.rating??8+12*(circle-1)+adjustment;
    const diff=trial?.opposed??(harmless?4:Math.min(100,baseDiff+12*(dangerCircle-circle)-Math.min(4,dangerCircle-circle)));
    const mult=examiner?3.5:keeper?2.4:record.mult||({armored:1.35,caster:.95,brute:1.6,skirmisher:1.1}[role]||1);
    const known=record.id||examiner||/^b[1-8]0[1-4]$/.test(id)||id==='b205'||/^l(?:0[1-9]|[12][0-9]|3[0-2])$/.test(id);
    const trainingDifficulty=trial?.opposed??(harmless?4:Math.min(100,baseDiff));
    const authored = examiner||keeper||enemy?.mastery||enemy?.deepBoss||enemy?.lieutenant||enemy?.tutorial||enemy?.rankedOpponent;
    const combat = authored||trial||harmless ? null : CombatProfiles.get(enemy,id,region,floor,dangerCircle);
    return {id,circle,sql:circle,dangerCircle,dangerSkill,overwhelmingDamage,combat,ceiling:record.ceiling,diff,mult,role,special:!!special,hostile:!harmless&&!!known,
      trainingDifficulty,tutorial:!!enemy?.tutorial,
      tell:record.tell,pattern:record.pattern,animal:harmless,fixedHealth:record.fixedHealth??trial?.health??(record.starter||wildlife?18:harmless?58:null),...(trial&&{trial})};
  }

  function encounter(enemy, makeFoe) {
    const opponent=combatProfile(enemy);
    const {circle,dangerCircle,diff,mult,role,fixedHealth,trial}=opponent;
    const r=Math.max(1,circle), tpl=species[enemy.species]?.tpl, inst=enemy.inst||{tpl};
    const foe=fixedHealth?{hp:fixedHealth,max:fixedHealth,diff,swings:trial?2:1}:makeFoe(Math.max(1,dangerCircle),diff,mult);
    if(role==='caster')foe.swings=3;
    return {kind:'dungeon',act:'fight',r,diff,opponent,ent:enemy,sig:inst.tpl||tpl,inst,title:enemy.name,
      keeper:enemy.kind==='keeper'?1:0,noHint:opponent.special,drole:role,foe,animal:opponent.animal,tutorialSafe:!!enemy.tutorial};
  }

  // Uppercase rooms form the stairs route in alphabetical order. Lowercase
  // rooms have explicit links. The first w-link is the gated shortcut, z is
  // reached through a hidden door, and the optional v room extends y.
  // Room names follow route order and then w, x, y, z, v. Terrain is marked
  // with a link and a tile letter (w for water, h for hazard).
  function level(name, diagram, branches, rooms, terrain, lieutenant, note, territory) {
    return { name, diagram: diagram.split(' '), branches: branches.split(' '), names: rooms.split('|'), terrain: terrain.split(' '), lieutenant, note, territory };
  }

  const definitions = [
    ['The Bilge Vaults', [
      level('Rope Cellars', 'IJKL. HGF.. zwE.. .xDy. ABC..', 'Ew wG Bx xD Dy Hz',
        'Dock Stair|Rope Bins|Tar Bench|Salt Landing|Pump Room|Cooper’s Walk|Sodden Berths|Watch Post|Oar Shed|Crane Footing|Rope Walk|Lower Hatch|Overflow Walk|Barrel Run|Broken Winch|Corin’s Niche',
        'EFw FGw IJh', 'Bosun Marr', 'Corin Hale borrowed a lamp from the watch. His name is still on the slate beside the empty hook.', '223335510011'),
      level('Flooded Stores', '.MLKz ..wJ. BCDIH AxEFG .vy..', 'Jw wL Cx xE Ey Kz yv',
        'High Landing|Sack Store|Loading Bay|Chain Room|Lamp Store|Hoist Pit|Empty Bunks|Flood Line|Tallow Run|Pump Steps|Sluice Landing|Anchor Room|Court Hatch|Hoist Walk|Coal Store|Tackle Box|Dry Locker|Crate Well',
        'CDw GHw IJh', 'Quartermaster Crewe', 'We hung the rope above the black line on the wall because the stores flooded on the spring tide.', '2331451501131'),
      level('Drowned Court', 'HGz.. IFx.. JEDCy K.wB. LMNA.', 'Bw wD Dx xF Cy Gz',
        'Salt Stair|Chain Bay|Outer Rails|Bell Stand|Flag Walk|Empty Dais|Harbor Seats|Portcullis Foot|Blackwater Walk|Tide Gauge|Bailiff’s Room|Flood Court|Seal Walk|Knight’s Court|Grating Walk|Bell Passage|Oath Shelf|Scribe’s Bench',
        'DEw IJw MNh', 'First Mate Vale', 'Corin marked the floor by the inner court. His chalk line ends at the keeper’s door.', '23511144015511')
    ]],
    ['The Sunken Sluice', [
      level('Gatehouse', '..M.. ..LKz ABCJx .wDIH .yEFG', 'Bw wD Hx xJ Ey Kz',
        'Causeway|Gate Bench|Reed Bed|Silt Run|Wheel Room|Stone Weir|Miller’s Ramp|East Channel|Lower Walk|Chain Bridge|Lock Desk|Keeper’s Porch|Water Stair|Bywash|Reed Island|Float Shed|Flood Mark',
        'CDw FGw HIh', 'Lockmaster Fen', 'The sluice wheel opens the side gate. We kept the main weir shut while we repaired the boards.', '2232031500112'),
      level('Reed Channels', 'yHIJK vGFxL CDE.. Bwz.. A....', 'Bw wD Fx xJ Hy Ez yv',
        'Mooring Step|Wader’s Landing|Reed Cut|Long Channel|Pole Rack|Clay Bank|Toad Pool|Net Bridge|Willow Bank|Silt Trap|Lower Pier|Reservoir Stair|Catch Ditch|Dry Cut|Old Jetty|Pole Hole|Eel Rack',
        'DEw FGh IJw', 'Reedwife Sena', 'The rack held twelve poles the last time we counted them. We tied up here before going on to the next channel.', '230300500114'),
      level('Root Reservoir', 'FGHy. EDI.. xCJw. .BKLz .ANM.', 'Jw wL Cx xE Hy Lz',
        'Reservoir Rim|Outlet|Wet Steps|Barrow Bank|Stump Weir|Outer Pool|Split Ash|Chain Island|Stone Arch|Deep Channel|Leaf Bank|Root Walk|Keeper’s Landing|Root Basin|Overfall|Shallow Bend|Ash Store|Flood Bench',
        'EFw IJw KLh', 'Silt Captain Orr', 'The builders left the ash roots in place. The roots hold both banks together.', '24550301151143')
    ]],
    ['The Old Barrows', [
      level('Outer Tombs', '...y. ...GF .xIHE LKJCD .zABw', 'Bw wD Ix xK Gy Kz',
        'Mound Steps|Stone Lintel|Brass Slabs|Spearmen’s Tomb|Taper Room|Clay Passage|Mourner’s Seat|Broken Steps|Ash Floor|Family Vault|Stone Screen|Inner Stair|Burial Walk|Wreath Store|Potter’s Tomb|Offering Niche',
        'CDh HIh JKw', 'Tomb Captain Ader', 'We wrapped the bowl in linen because the black dust burned our hands.', '224050113311'),
      level('Kings’ Passage', 'ABCN. .xDMw vyELK ..F.J .zGHI', 'Kw wM Bx xD Ey Gz yv',
        'King’s Stair|Mason’s Yard|Candle Vault|Grey King|Hewn Walk|Bronze King|Bear Tomb|Stag Tomb|Well Steps|Procession Way|Red King|Queen’s Walk|Ash Stair|Court Steps|Kingmaker’s Room|Family Passage|Bronze Shelf|Seal Cupboard|Fig Tree Tomb',
        'DEh GHw JKh', 'Shieldbearer Orlen', 'The masons cut the side doors so the bearers would not have to take the long way round during a procession.', '25013033110115'),
      level('Burial Court', '.yA.O DCBMN E.zLw Fx.K. GHIJ.', 'Lw wN Fx xH Cy Lz',
        'Burial Stair|Outer Tomb|Chalk Beam|King’s Gate|Drum Room|Stone Boats|War Vault|Banner Wall|Oath Passage|Court Well|Crown Passage|Burial Pit|Censer Walk|Guardstones|King’s Seat|Seal Walk|Lamp Walk|Gravedigger’s Bench|Unmarked Tomb',
        'EFh IJw MNh', 'Marshaler Cenn', 'The king asked to be buried beside his soldiers. The crown was left on the chair above him.', '230131341034111')
    ]],
    ['The Tanglewarren', [
      level('Rootways', '..MLz xIJK. GHCBA FEDw. ..y..', 'Bw wD Gx xI Dy Lz',
        'Bank Mouth|Beetle Run|Elm Roots|Soft Earth|Spore Bed|Burrow Pool|Woodcutter’s Walk|Fox Den|Hairpin|Low Tunnel|Root Fork|Web Bed|Silk Stair|Runner’s Way|Split Burrow|Spore Cup|Spade Hollow',
        'DEh FGw IJh', 'Old Hookjaw', 'One of the woodcutters left his spade by the elm roots. He was halfway back to the surface before he noticed.', '2024405053012'),
      level('Silk Galleries', '..NMz ABCLK .wDEJ ..xFI .vyGH', 'Bw wD Dx xF Gy Mz yv',
        'Dry Mouth|Rope Gallery|White Floor|Oak Belly|Husk Run|Brood Arch|Egg Bed|Wrapped Bough|Bat Gap|Sticky Walk|Fallen Plane|Thread Bridge|Spider Vault|Hollow Stair|Silk Run|Mushroom Shelf|Dropped Lantern|Web Pocket|Quiet Den',
        'EFh HIw LMh', 'Whiteback Widow', 'We tied a thread between the lantern and the floor peg because the hanging silk hid the peg from the arch.', '23012033511131'),
      level('Wyrm Hollow', '..IJz .wHKL EFG.. Dxy.. CBA..', 'Fw wH Dx xF Gy Jz',
        'Low Stair|Split Trunk|Stone Roots|Outer Burrow|Clay Bowl|Old Nest|Limestone Walk|Shed Skins|Wyrm Track|Bone Bank|Split Jaw|Wyrm’s Bed|Skin Passage|Buried Oak|Bat Alcove|Runner’s Rest',
        'CDw FGh JKh', 'Silk Keeper Rusk', 'The young wyrm shed here every winter. The last skin was wider than the clay bowl.', '204312350111')
    ]],
    ['Slagdeep', [
      level('Cooling Works', '.yFGH .wExI .CDKJ .B.LM .A.z.', 'Cw wE Gx xI Fy Lz',
        'Works Stair|Coal Bay|Coke Bins|Pump Floor|Lime Tank|Wet Hearth|Cooling Bed|Skim Pit|Grit Hopper|Quench Bay|Drum Room|Drain Ramp|Foundry Lift|Waste Chute|Water Return|Locker Room|Foreman’s Store',
        'DEw FGh IJh', 'Pumpman Garet', 'The crew cooled castings in the lime tank before lowering them. A red-hot casting once burned straight through a lift sling.', '2344052301151'),
      level('Foundry', 'OJIH. NKxG. MLEF. z.Dw. .yCBA', 'Dw wF Gx xI Cy Mz',
        'Lift Landing|Sand Bins|Pattern Shop|Cast Floor|Mold Rack|Cinder Run|Flask Arch|Furnace Doors|Iron Trough|Pouring Crane|Sand Walk|Shakeout Floor|Coal Pocket|Hammer Steps|Vent Lift|Ladle Rail|Slag Return|Lost Wages|Pay Box',
        'EFh GHh HIw', 'Pourmaster Kett', 'The south crane brake kept sticking. We hauled on the hand chain to stop the ladle before it reached the iron trough.', '203330252215211'),
      level('Ventworks', '.wDEF ABCxG LKJIH M.z.y N....', 'Bw wD Ex xG Hy Jz',
        'Vent Stair|Fan Footing|Ash Cleanout|Draft Room|Coal Duct|Hot Damper|Rivet Walk|Steam Drum|Bellows Pit|Soot Ledge|Flue Bend|Exhaust Ramp|Pressure Landing|Crucible Lift|Bypass Duct|Cold Return|Rivet Locker|Safety Niche',
        'DEh FGh IJw', 'Damper Keeper Judd', 'The forge valve opens the vent shutter. The crew used the iron walkway when the flue grew too hot.', '24052353011121'),
      level('Crucible', '..zy. .FED. wGxC. IH.BA JKL..', 'Gw wI Cx xE Dy Ez',
        'Furnace Landing|Iron Rack|Charge Gate|Crucible Steps|Casting Dais|Ash Arch|Runner’s Trough|Melt Walk|Black Hearth|Casting Pit|Bellows Gate|Golem’s Hearth|Inspection Rail|Foundry Walk|Empty Mold|Wage Locker',
        'BCw EFh JKh', 'Furnace Captain Corve', 'There is no chain on the last gate. The keeper dragged it into the fire when the last shift left.', '213355410122')
    ]],
    ['The Crystal Vaults', [
      level('Shard Caves', '.A.Mz .BCLK .xDEJ ..wFI .vyGH', 'Dw wF Bx xD Gy Kz yv',
        'Cave Mouth|Flint Seat|Blue Shelf|Shard Bend|Drip Roof|Stone Fan|Rough Causeway|Lantern Nook|Flecked Rock|Survey Peg|North Prism|Split Chimney|Gallery Stair|Quartz Tread|Pale Passage|Miner’s Shelf|Surveyor’s Slot|Lamp Socket',
        'CDh FGw IJh', 'Surveyor Rell', 'The iron peg marks the place where we split into two survey parties. We left a lamp there so either group could find its way back.', '2200345521151'),
      level('Resonant Galleries', 'JKL.. IHGz. xEF.. yDC.. .wBA.', 'Bw wD Ex xI Dy Gz',
        'Echo Stair|Copper Post|Still Arch|Tuning Bench|Blue Pipes|Hollow Ledge|Bell Arch|Shell Basin|Eardrum Cave|Violet Chime|Long Echo|Well Stair|Quartz Throat|Silent Walk|Padded Seat|Chime Niche',
        'DEw FGh IJh', 'Bellkeeper Sorn', 'I wrapped the copper post in linen, but it still hummed whenever the bells rang.', '254123500111'),
      level('Mirror Wells', 'IHGx. J.FEw Kz.DC L..yB MN..A', 'Cw wE Ex xG Dy Kz',
        'Mirror Stair|Twin Pillars|Clear Shelf|Reflected Pool|Prism Arch|Green Well|Falling Water|Cut Quartz|Glint Run|White Mirror|Lower Well|Stone Rungs|Survey Room|Heart Stair|Silver Passage|Pool Rim|Clear Nook|Map Cleft',
        'CDw HIh KLw', 'Prism Keeper Neris', 'There’s a dry path along the edge of the lower well. The water makes the far wall look like a door.', '23034111435011'),
      level('Crystal Heart', '..FGy ..EHI .CDwJ ABxzK .ONML', 'Hw wJ Bx xD Gy Kz',
        'Crystal Stair|Glass Steps|Blue Arch|Quartz Vein|Cut Slab|Shale Walk|Amethyst Shelf|Light Shaft|Bright Ford|Prism Bend|Mirror Foot|Stone Teeth|Lantern Well|Gem Steps|Sentinel’s Stand|Lamp Run|Dark Cut|Glass Niche|Tool Cleft',
        'DEh IJw MNh', 'Lampwright Del', 'The keeper can see across the glass. The shale walk on the far side was cut for the lampwrights.', '225103334115111')
    ]],
    ['The Ice Halls', [
      level('Lower Galleries', '.z... xEDw. GFCBA HIJKL y...M', 'Bw wD Ex xG Hy Ez',
        'Peak Stair|Packed Snow|Rope Pegs|Leeward Bay|Blue Arch|Sled Bank|Stone Hearth|Thaw Run|Fur Store|Old Campsite|Drop Ledge|Narrow Shelf|Cistern Stair|Wind Cut|Sled Track|Snow Nook|Climber’s Cache',
        'CDh FGw IJh', 'Sledmaster Arn', 'The sleds jammed where the roof had fallen. We drove pegs into the wall so we could haul the loads through by hand.', '0203045521141'),
      level('Frozen Cistern', 'GHIJz F.wK. EDxL. .CBMN .yA..', 'Iw wK Bx xD Cy Jz',
        'Cistern Rim|Tin Pail|Ice Spout|Water Marks|Bucket Winch|Stove Steps|South Basin|Ice Dock|Frozen Lid|Glacier Shelf|Cold Grille|Cistern Neck|Deep Landing|Wind Stair|Drain Lip|Dry Steps|Stove Nook|Dipper’s Cupboard',
        'DEw FGh KLh', 'Cistern Watch Edda', 'We drew water from the spout while the rest of the basin was frozen. The ice in the south corner would not hold anyone carrying a full pail.', '02530415341111'),
      level('Wind Passages', '..... .vyz. .xEFw BCDGH ALKJI', 'Fw wH Cx xE Ey Fz yv',
        'Windbreak|Rime Walk|Stone Wall|Bell Rope|Sheltered Bend|Narrow Gap|Frozen Turn|Old Handrail|Drift Bank|Wind Scoop|Upper Steps|Court Stair|Outer Cut|Dead Air|Survey Flag|Ice Box|Roper’s Shelf',
        'DEh GHw IJh', 'Rope Keeper Voss', 'We used the sheltered bend to wait out the worst gusts. Someone had to fetch the bell rope after it snapped last winter.', '052340555111'),
      level('Winter Court', '..CBA y.Dw. GFE.. HIJKN z.xLM', 'Bw wD Jx xL Gy Hz',
        'Court Stair|Melt Trough|Stone Cots|Guard Arch|Folded Blankets|Ice Chisel|Light Well|Winter Porch|Warden’s Gate|Coat Rack|Glacier Walk|Frost Dais|Crown Seat|Warden’s Court|Covered Way|Drift Cut|Lantern Hook|Snow Locker',
        'DEh GHw KLh', 'Court Guard Sval', 'The warden slept with his boots facing the court. His old ice chisel is still in the wall.', '02033504511111')
    ]],
    ['The Sealed Stacks', [
      level('Closed Reading Rooms', '..AB. ..yCx ...DE LKJIF .zwHG', 'Hw wJ Cx xE Cy Kz',
        'Reading Stair|Return Desk|Lamp Tables|Reference Room|Map Racks|Green Desks|Paper Bench|Ink Store|Reader’s Walk|Folio Room|Lock Desk|Records Stair|Service Walk|Returns Passage|Copyist’s Booth|Closed Catalogue',
        'DEh GHw IJh', 'Head Clerk Pellin', 'The return slot tore the cover off a damaged book. We started carrying loose volumes straight to the paper bench.', '511325235110'),
      level('Record Stores', '.GHIJ zFwxK .EDyL ABCvM .....', 'Fw wH Ix xK Dy Fz yv',
        'Records Stair|Entry Shelf|Tall Racks|Deed Store|Tax Bench|Restoration Desk|Seal Fund|Birth Rolls|Loan Jackets|Ledger Shelves|East Locks|Record Cage|Restricted Stair|Service Gate|Press Passage|Index Desk|Sealed Drawer|Copy Stand',
        'CDh GHw KLh', 'Rollkeeper Mett', 'The bottom drawers were sealed on council orders. We had to send each deed number upstairs and wait for a clerk to bring down a copy.', '5351142131010'),
      level('Restricted Wing', '..N.. .zM.A .xLyB IJKDC HGFEw', 'Cw wE Jx xL Dy Mz',
        'Restricted Stair|Clerk’s Gate|Permit Desk|Narrow Stacks|Chains Locker|Binding Stand|Permit Shelf|Private Letters|Red Desk|Locked Folios|Records Walk|Clock Room|Keeper’s Ramp|Archive Stair|Access Gate|Binding Passage|Forgotten Request|Locked Niche',
        'DEh HIw LMh', 'Seal Clerk Vos', 'We kept the borrowed books on the red desk and left the key in the clock room when the shift ended.', '35403255110010'),
      level('Old Archive', '...HG .zwIF MLKJE NxBCD O.Ay.', 'Iw wK Lx xN Cy Lz',
        'Archive Stair|Intake Desk|Closed Register|Brass Rails|Ink Runnel|Survey Shelves|Thin Parchment|Council Orders|Locked Index|Old Dates|Iron Racks|Charter Store|Clerk’s Rail|Seal Desk|Archivist’s Hall|Index Run|Service Alley|Borrower’s Shelf|Blank Register',
        'EFw IJh MNh', 'Deputy Keeper Dehn', 'The borrower’s register was too brittle to keep by the outer desk. We moved it to the charter store, behind the index.', '303151241110000')
    ]]
  ];

  const dungeons = definitions.map(([name, levels], i) => {
    const r=i+1;
    if(levels.length===3)levels.push({...levels[2],name:Expeditions.plan(r,3).title});
    const storyFloor=storyFloors[i];
    levels.forEach((spec,f)=>{
      if(f<3&&f!==storyFloor){
        const id='seal'+r+'-'+f, baseId=rosters[r][f===1?0:1], base=species[baseId];
        const circle=Math.max(1,Math.min(8,r+f-storyFloor));
        addSpecies(id,spec.lieutenant,base.art,base.role,base.scale,circle,undefined,{seal:true,mult:1.8});
      }
    });
    return {r,name,theme:themes[r],species:rosters[r],keeper:'k'+r,storyFloor,deepBoss:r===8?'k8':'deep'+r,
      floorRosters:floorRosters[i].map((base,f)=>base.concat((huntPockets[r+':'+f]||[]).map(([id])=>id))),
      floors:levels.map((level,f)=>{
        const plan=Expeditions.plan(r,f);
        const [oldW,oldH]=plan?Expeditions.size(plan):Layouts.size(r,f)||[W,H];
        const {w,h}=Diagonal.measure(r,f);
        return {...level,id:Diagonal.floorId(r,f),r,f,w,h,oldW,oldH,revision:Diagonal.revisionFor(r)};
      })};
  });
  const docket = {
    title:'Ropewalk cleat',
    visible:'A blue coil is painted beside the high locker passage at the far end of the ropewalk.',
    outcome:'The line holds fast to the cleat.',
    task:{kind:'read',learningPrepared:true,schemaOnly:true,ask:'Show the inspection and result columns from equipment_checks.',
      ret:'inspection, result',sql:'SELECT inspection, result FROM equipment_checks',tables:['equipment_checks'],kw:['SELECT','FROM'],
      practiceSetup:"CREATE TABLE equipment_checks (inspection TEXT, result TEXT); INSERT INTO equipment_checks VALUES ('Brake','Pass'),('Harness','Pass'),('Anchor','Review');"}
  };
  // Regional layouts store their authored map object under expedition.
  // Only an explicit alternate dungeon ID can override the surface region.
  const specialLayout=layout=>!!Depths && layout?.expedition===Depths.ID;
  const mapRegion=map=>specialLayout(map.layout) ? Depths.ID : map.r;
  const get=r=>Depths && r===Depths.ID ? Depths.definition : dungeons[r-1], floor=(r,f=0)=>get(r)?.floors[f];
  const geometry=spec=>Layouts.compile({...spec,w:spec.r===1?spec.oldW:W,h:spec.r===1?spec.oldH:H});
  const routeOf=spec=>[...spec.diagram.join('')].filter(c=>/[A-Z]/.test(c)).sort();
  const arrivalAt=(spec,code)=>{
    const g=geometry(spec);
    if(code==='A')return [g.up.x,g.up.y+2];
    const width=spec.r===1?spec.oldW:W;
    const room=g.byId[code], [x,y]=legacyDeparture({...spec,w:width},g,room);
    return room.cells.map(i=>[i%width,Math.floor(i/width)])
      .filter(([xx,yy])=>g.tiles[yy*width+xx]===FLOOR&&Math.abs(xx-x)+Math.abs(yy-y)===3)
      .sort(([ax,ay],[bx,by])=>Math.hypot(ax-x-1,ay-y-2)-Math.hypot(bx-x-1,by-y-2))[0]||[x,y+1];
  };
  function legacyDeparture(spec,g,end) {
    const terminal=g.authored?.terminal||[end.cx,end.cy];
    if(spec.r!==1||spec.f!==get(spec.r).storyFloor)return terminal;
    const support=(x,y)=>[-2,-1,0].every(dy=>[-1,0,1].every(dx=>g.tiles[(y+dy)*spec.w+x+dx]===FLOOR));
    return end.cells.map(i=>[i%spec.w,Math.floor(i/spec.w)])
      .filter(([x,y])=>support(x,y)&&Math.abs(x-terminal[0])+Math.abs(y-terminal[1])>=3)
      .sort(([ax,ay],[bx,by])=>Math.hypot(ax-terminal[0]-4,ay-terminal[1]-3)-Math.hypot(bx-terminal[0]-4,by-terminal[1]-3))[0];
  }
  const position=(room,dx=0,dy=0)=>[room.cx+dx,room.cy+dy];
  const oldFinal = r => r<=4?2:3;
  const storyId = r => 'r'+r+'f'+oldFinal(r)+'-keeper';
  function objectiveTemplates(dungeon, f) {
    const {r,storyFloor,keeper,deepBoss}=dungeon, result=[];
    const mob=(id, data)=>{
      const sp=species[id];
      return {kind:'keeper',species:id,tpl:sp.tpl,role:sp.role,name:sp.name,...data};
    };
    if(f===storyFloor) {
      result.push(mob(keeper,{id:storyId(r),storyKeeper:true,lieutenant:f<3,deepBoss:f===3}));
      result.push({id:'r'+r+'f'+oldFinal(r)+'-table',kind:'ltable',name:'Sealed scroll'});
    }
    if(f===3){
      if(f!==storyFloor)result.push(mob(deepBoss,{id:'r'+r+'-deep-boss',deepBoss:true}));
      result.push({id:'r'+r+'f'+oldFinal(r)+'-vault',kind:'chest',name:'Vault chest'});
      if(r===8)result.push(mob('borrowers-wraith',{id:'r8-mastery-wraith',kind:'dmon',mastery:true}));
    }
    return result;
  }

  function buildLegacy(r, f = 0) {
    const dungeon=get(r),source=floor(r,f);if(!source||(r<=4&&f===3))return undefined;
    const spec={...source,w:r===1?source.oldW:W,h:r===1?source.oldH:H};
    const {theme}=dungeon,{w,h}=spec,g=geometry(spec),{tiles,rooms,byId,route,routeLinks,links,up,landingAdded}=g,entities=[];
    const codes=route.concat([...'wxyzv'].filter(code=>byId[code]));
    const reserved=new Set([[up.x,up.y+2],arrivalAt(spec,route.at(-1))].map(([x,y])=>y*w+x));
    const anchor=(key,kind,[x,y],name,data={})=>{
      if(kind!=='dtravel'&&kind!=='dgate'&&kind!=='dsecret'){
        const valid=(xx,yy)=>tiles[yy*w+xx]===FLOOR&&!reserved.has(yy*w+xx)&&!entities.some(e=>e.x===xx&&e.y===yy);
        if(!valid(x,y)){
          const room=byId[data.room];
          const choices=(room?.cells||[]).map(i=>[i%w,Math.floor(i/w)]).filter(([xx,yy])=>valid(xx,yy));
          choices.sort((a,b)=>(a[0]-x)**2+(a[1]-y)**2-((b[0]-x)**2+(b[1]-y)**2)||a[1]-b[1]||a[0]-b[0]);
          if(!choices.length)throw Error('No safe anchor '+r+'/'+f+'/'+key);
          [x,y]=choices[0];
        }
      }
      entities.push({id:`r${r}f${f}-${key}`,kind,x,y,r,f,name,...data});return entities[entities.length-1];
    };
    const first = byId.A, end = byId[route[route.length - 1]];
    const previous = floor(r, f - 1), next = floor(r, f + 1);
    const entry = [up.x,up.y+2], terminal = g.authored?.terminal || position(end);
    const previousRoute = previous && routeOf(previous);
    anchor('up', 'dtravel', [up.x,up.y], previous ? `Stairs to ${previous.name}` : 'Exit to the surface', {
      to: f - 1, arrival: previous ? arrivalAt(previous, previousRoute[previousRoute.length - 1]) : null, room: first.id, support:up.support, side:up.side
    });
    if (next) {
      const portal=r===1&&f===2?Expeditions.connection(r,3,'front'):undefined;
      const departure=legacyDeparture(spec,g,end);
      anchor('down', 'dtravel', departure, `Stairs to ${next.name}`, { to: f + 1, arrival: Expeditions.plan(r,f+1)?Expeditions.entry(r,f+1):arrivalAt(next, 'A'), room: end.id,portal });
    }
    for(const objective of objectiveTemplates(dungeon,f)){
      const point=objective.kind==='keeper'?terminal:[terminal[0]+(objective.kind==='chest'?2:-2),terminal[1]-3];
      anchor(objective.kind,objective.kind,point,objective.name,{...objective,room:end.id});
    }

    const gateLink = links.find(link=>link.kind==='return'), gateCenter = gateLink.point;
    const gate = anchor('gate', 'dgate', gateCenter, theme.gate, { cells: gateLink.cells, type: theme.id });
    const controlRoom = byId[g.controlRoom];
    anchor('lever', 'dlever', position(controlRoom, 2, -1), (r===1&&f===1?'Hoist release':theme.control), { target: gate.id, type: theme.id, room: controlRoom.id, text:r===1&&f===1?'The release opens the old gangway across the head of the hold.':undefined });
    const secretLink = links.find(link => link.to === 'z');
    const revealAt = g.secretReveal;
    anchor('secret', 'dsecret', revealAt, theme.secret, { cells: secretLink.cells, type: theme.id, room: secretLink.from });
    anchor('cache', 'dcache', position(byId.z, 2, 1), theme.cache, { room: 'z' });
    const loreRoom = byId.v || byId.y;
    anchor('lore', 'dlore', position(loreRoom, 2, -1), `Note in ${loreRoom.name}`, { text: spec.note, room: loreRoom.id });

    if(g.authored?.docket)anchor('docket','dlore',g.authored.docket,docket.title,{room:'y',docket:true,text:docket.visible});

    const mob = (key, point, room, id, data = {}) => {
      const sp = species[id];
      anchor(key, 'dmon', point, sp.name, { species: id, tpl: sp.tpl, role: sp.role, room: room.id, lieutenant: false, ...data });
    };
    const roster = floorRosters[r-1][f];
    const encounterPoint=(room,id,side)=>{
      const incoming=links.find(l=>l.kind==='main'&&l.to===room.id),origin=incoming&&byId[incoming.from]||first;
      const dx=room.cx-origin.cx,dy=room.cy-origin.cy,v=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx)||1,0]:[0,Math.sign(dy)||1];
      const role=species[id].role,depth=role==='caster'?4:role==='armored'?-4:1,flank=role==='brute'?2:3;
      return position(room,v[0]*depth-v[1]*flank*side,v[1]*depth+v[0]*flank*side);
    };
    route.slice(1).forEach((code, i) => {
      const room = byId[code];
      const primary = (i+1)%roster.length, secondary = i%roster.length;
      const territory=g.authored&&room===end?byId.F:room;
      mob(`${code}-1`, encounterPoint(territory,roster[primary],-1), territory, roster[primary]);
      mob(`${code}-2`, encounterPoint(territory,roster[secondary],1), territory, roster[secondary]);
    });
    codes.slice(route.length).forEach((code, i) => {
      const room = byId[code];
      mob(`${code}-1`, position(room, -3, 2), room, roster[(i + 2 + f) % roster.length]);
    });
    if (next&&f!==dungeon.storyFloor) {
      const leaderRoom = byId[route[route.length - 2]];
      mob('lieutenant', g.authored?.lieutenant||position(leaderRoom, -1, 2), leaderRoom, 'seal'+r+'-'+f, { lieutenant: true });
    }
    if (r === 1 && f === 0) {
      mob('tutorial-guard', position(first, -2, -1), first, 'cellar-rat', {tutorial:true});
      anchor('tutorial-chest', 'dcache', position(first, -3, -3), 'Starter chest', { room: first.id, tutorial: true });
    }
    if(!Expeditions.plan(r,f)){
      for(const [id,code] of huntPockets[r+':'+f]||[]){
        const room=byId[code];
        mob('hunt-'+id,position(room,4,2),room,id,{huntPocket:true});
      }
    }

    return { ...g, w, h, entry, entities, theme, name: spec.name, dungeon: dungeon.name, r, f,revision:spec.revision };
  }

  const roomAt=(layout,x,y)=>{
    if(layout.tiles&&layout.tiles[y*layout.w+x]!==FLOOR&&layout.tiles[y*layout.w+x]!==BRIDGE)return undefined;
    return layout.roomIndex ? layout.rooms[layout.roomIndex[y*layout.w+x]] : layout.rooms.find(R=>x>=R.x&&y>=R.y&&x<R.x+R.w&&y<R.y+R.h);
  };
  // Existing rewards and bodies use these stable keys. Their catalog follows
  // the original content definitions without relying on its retired geometry.
  function expeditionCatalog(r,f){
    const dungeon=get(r),spec=floor(r,f),{theme}=dungeon,next=floor(r,f+1);
    const entries=[];
    const add=(key,kind,name,data={})=>entries.push({id:'r'+r+'f'+f+'-'+key,r,f,kind,name,...data});
    const makeMob=(key,id,data={})=>{
      const sp=species[id];
      add(key,'dmon',sp.name,{species:id,tpl:sp.tpl,role:sp.role,lieutenant:false,...data});
    };
    entries.push(...objectiveTemplates(dungeon,f).map(e=>({r,f,...e})));
    add('gate','dgate',theme.gate,{type:theme.id});
    add('lever','dlever',theme.control,{target:'r'+r+'f'+f+'-gate',type:theme.id});
    add('secret','dsecret',theme.secret,{type:theme.id});
    add('cache','dcache',theme.cache);
    add('lore','dlore','Local note',{text:spec.note});
    const roster=floorRosters[r-1][f],route=routeOf(spec);
    route.slice(1).forEach((code,i)=>{
      makeMob(code+'-1',roster[(i+1)%roster.length]);
      makeMob(code+'-2',roster[i%roster.length]);
    });
    [...'wxyzv'].filter(code=>spec.diagram.some(row=>row.includes(code))).forEach((code,i)=>{
      makeMob(code+'-1',roster[(i+2+f)%roster.length]);
    });
    if(next&&f!==dungeon.storyFloor)makeMob('lieutenant','seal'+r+'-'+f,{lieutenant:true});
    for(const [id,huntRoom] of huntPockets[r+':'+f]||[])makeMob('hunt-'+id,id,{huntRoom,huntPocket:true});
    return entries;
  }
  function previousBuild(r,f=0){
    const spec=floor(r,f);
    if(!spec)return undefined;
    if(!Expeditions.plan(r,f))return buildLegacy(r,f);
    const previous=r===1?floor(r,2):null;
    return {...Expeditions.build(spec,get(r),expeditionCatalog(r,f),previous&&arrivalAt(previous,routeOf(previous).at(-1))),revision:spec.revision};
  }
  const compiled=new Map();
  function build(r,f=0){
    if(Depths && r===Depths.ID)return Depths.build(f,Diagonal);
    const key=r+':'+f;
    if(!compiled.has(key)){
      const old=previousBuild(r,f);
      if(!old)return undefined;
      const layout=Diagonal.rehouse(old);
      for(const e of layout.entities){
        const creature=species[e.species];
        if(creature&&e.kind==='dmon')Object.assign(e,{name:creature.name,tpl:creature.tpl,role:creature.role});
      }
      compiled.set(key,layout);
    }
    return compiled.get(key);
  }
  return { get, floor, build, roomAt, specialLayout, mapRegion, REVISION:Diagonal.revision, districtFinds:Diagonal.districtFinds, revision:r=>floor(r)?.revision, surface:Expeditions.surface, docket, recordFor:Expeditions.recordFor, species, combatProfile, encounter, themes, WALL, FLOOR, WATER, HAZARD, BRIDGE,
    ...(typeof module!=='undefined'?{legacyBuild:buildLegacy,previousBuild}:{}) };
})();

if (typeof module !== 'undefined') module.exports = Dungeons;
