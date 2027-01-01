/* Authored catch profiles. The world assigns a water cell to one of these profiles. */
const FishingCatalog = (() => {
  const sites = typeof FishingHabitats === 'undefined' ? require('./fishing_habitats') : FishingHabitats;
  const living = typeof LivingFisheries==='undefined' ? require('./economy/living_fisheries') : LivingFisheries;
  const seasons = typeof FishingSeasons==='undefined' ? require('./economy/fishing_seasons') : FishingSeasons;
  const habitatRows = [
    ['meadow-pond', 'fresh', 'shallow', 'silt', 'weeds', 'still'],
    ['reed-pond', 'fresh', 'shallow', 'silt', 'reeds', 'still'],
    ['freshwater-pocket', 'fresh', 'shallow', 'mud', 'reeds', 'slow'],
    ['spring-pond', 'fresh', 'shallow', 'gravel', 'weeds', 'slow'],
    ['lake-cove', 'fresh', 'shallow', 'silt', 'reeds', 'still'],
    ['lake-weed', 'fresh', 'middle', 'silt', 'weeds', 'still'],
    ['lake-rock', 'fresh', 'middle', 'rock', 'boulders', 'still'],
    ['lake-channel', 'fresh', 'deep', 'gravel', 'open', 'slow'],
    ['lake-basin', 'fresh', 'deep', 'silt', 'timber', 'still'],
    ['lake-cold-drop', 'fresh', 'deep', 'gravel', 'open', 'slow'],
    ['gravel-inflow', 'fresh', 'shallow', 'gravel', 'open', 'fast'],
    ['cold-inflow', 'fresh', 'middle', 'gravel', 'boulders', 'fast'],
    ['river-riffle', 'fresh', 'shallow', 'cobble', 'boulders', 'fast'],
    ['river-run', 'fresh', 'middle', 'gravel', 'weeds', 'moderate'],
    ['river-pool', 'fresh', 'deep', 'silt', 'timber', 'slow'],
    ['silt-outlet', 'fresh', 'middle', 'silt', 'reeds', 'slow'],
    ['cave-pool', 'fresh', 'deep', 'rock', 'cave', 'still'],
    ['cave-outflow', 'fresh', 'shallow', 'cobble', 'cave', 'moderate'],
    ['north-lake', 'fresh', 'deep', 'rock', 'open', 'still'],
    ['north-estuary', 'brackish', 'middle', 'gravel', 'open', 'tidal'],
    ['salt-harbor', 'salt', 'middle', 'rock', 'pilings', 'tidal'],
    ['salt-cove', 'salt', 'middle', 'sand', 'open', 'slow'],
    ['estuary', 'brackish', 'middle', 'mud', 'open', 'tidal'],
    ['reed-estuary', 'brackish', 'shallow', 'mud', 'reeds', 'tidal'],
    ['sand-shore', 'salt', 'shallow', 'sand', 'open', 'moderate'],
    ['salt-reef', 'salt', 'middle', 'rock', 'kelp', 'moderate'],
    ['salt-shoal', 'salt', 'middle', 'sand', 'baitfish', 'moderate'],
    ['cold-shelf', 'salt', 'deep', 'gravel', 'baitfish', 'moderate', true],
    ['shelf-break', 'salt', 'deep', 'sand', 'baitfish', 'moderate', true],
    ['deep-slope', 'salt', 'deep', 'mud', 'open', 'moderate', true],
    ['warm-current', 'salt', 'deep', 'sand', 'baitfish', 'fast', true],
    ['outer-bank', 'salt', 'deep', 'sand', 'baitfish', 'moderate', true],
    ['weed-line', 'salt', 'deep', 'sand', 'floating weeds', 'moderate', true],
    ['warm-shelf', 'salt', 'deep', 'gravel', 'open', 'moderate', true],
    ['canyon', 'salt', 'deep', 'rock', 'open', 'moderate', true],
  ];
  const habitats = Object.freeze(Object.fromEntries(habitatRows.map(
    ([id, salinity, depth, substrate, cover, current, openWater = false]) =>
      [id, Object.freeze({id, salinity, depth, substrate, cover, current, openWater})]
  )));
  const geography = {
    ponds: 'meadow-pond reed-pond freshwater-pocket',
    coves: 'lake-cove lake-weed',
    river: 'river-run river-pool silt-outlet',
    streams: 'gravel-inflow cold-inflow river-riffle cave-outflow',
    basins: 'lake-channel lake-basin lake-cold-drop north-lake',
  };
  const profiles = names => Object.freeze(names.split(' ').flatMap(name => (geography[name] || name).split(' ')));
  const layers = code => Object.freeze([...code].map(c => ({s:'surface',m:'middle',b:'bottom',d:'deep'})[c]));

  // Historical rows stay in the same order as OutdoorEcology and keep their display names and skill gates.
  // Typical masses are P10 and P90 in grams. The third mass is the game population ceiling.
  // S/M/B/D in the profile below are captured as surface, middle, bottom and deep.
  function legacyCircle(gate, difficulty) {
    if (gate === 0) return difficulty >= 6 ? 1 : 0;
    return (gate >= 45 ? 4 : 2) + Math.min(2, Math.floor(difficulty / 5));
  }
  const legacyRows = [
    ['harbor-sprat','salt-harbor salt-cove salt-shoal','sm',5,35,80,'FE',2],
    ['dock-perch','salt-harbor salt-reef','mb',180,900,2500,'MJ SW',5],
    ['sea-bass','salt-harbor salt-cove sand-shore salt-reef estuary','smb',550,3500,8500,'SW SP',7],
    ['brass-scaled-wrasse','salt-reef salt-harbor','mb',450,2300,3900,'MJ CR',9],
    ['mud-minnow','reed-estuary estuary freshwater-pocket','sm',3,25,65,'MI',0],
    ['reed-perch','reed-estuary freshwater-pocket coves river-pool','mb',80,620,2200,'MJ MI',5],
    ['marsh-pike','reed-estuary freshwater-pocket lake-weed','sm',900,5500,12500,'JK SW',10],
    ['ghost-eel','estuary reed-estuary river cave-pool','bd',200,950,2800,'WB',9],
    ['stream-dace','gravel-inflow river-riffle river-run reed-pond','sm',25,160,400,'FL MI',3],
    ['golden-rudd','ponds coves','sm',80,500,1300,'FL GB',0],
    ['fell-trout','gravel-inflow river-riffle cold-inflow river-pool','smb',180,1200,2800,'FL SP',5],
    ['sun-carp','coves meadow-pond reed-pond','b',1500,6300,18000,'GB WB',0],
    ['river-roach','river-run silt-outlet lake-weed freshwater-pocket','mb',35,250,1600,'MI GB',2],
    ['ferry-bream','river lake-cove lake-basin','mb',450,2000,4200,'GB WB',3],
    ['great-pike','lake-weed lake-rock lake-channel','smb',1400,6300,16000,'JK SW',10],
    ['old-whiskers','river-pool lake-basin','bd',2200,15000,50000,'FB',12],
    ['ash-loach','spring-pond gravel-inflow river-riffle','b',8,42,100,'MI WB',2],
    ['cinder-perch','spring-pond lake-rock','mb',120,720,2400,'MJ MI',5],
    ['furnace-trout','spring-pond cold-inflow river-riffle river-pool','smb',250,1450,3200,'SP FL',5],
    ['ember-koi','spring-pond','mb',650,4500,9000,'GB',0],
    ['blind-cavefish','cave-pool cave-outflow','smb',3,18,45,'MI',2],
    ['pale-loach','cave-pool cave-outflow cold-inflow','b',7,35,85,'MI WB',2],
    ['lantern-eel','cave-pool cave-outflow','bd',250,1300,3500,'WB FB',9],
    ['glimmerfin','lake-cold-drop north-lake','md',300,1150,2800,'DJ MJ',8],
    ['ice-smelt','north-lake lake-cold-drop cold-inflow','sm',18,95,220,'FE MJ',3],
    ['snow-char','north-lake lake-cold-drop cold-inflow','mbd',400,2300,6500,'SP DJ',7],
    ['frost-salmon','north-lake cold-inflow','sm',650,3300,7000,'SP SW',9],
    ['glacier-ghostfish','north-lake lake-cold-drop','md',1600,6300,14500,'DJ SW',12],
    ['ink-minnow','river-run silt-outlet gravel-inflow','sm',4,22,55,'MI FL',1],
    ['paper-carp','silt-outlet river-pool lake-cove','b',850,4600,11000,'GB WB',0],
    ['scholars-sturgeon','lake-channel lake-basin river-pool','bd',3500,22000,65000,'WB FB',12],
    ['the-footnote','river-pool silt-outlet','bd',450,1350,3200,'WB FB',9],
    ['three-spined-stickleback','ponds reed-estuary lake-cove','sm',1,7,12,'MI',1],
    ['tench','ponds coves','b',450,1800,3600,'GB WB',0],
    ['crucian-carp','ponds spring-pond lake-cove','mb',100,650,1800,'GB MI',0],
    ['channel-herring','salt-harbor salt-cove salt-shoal shelf-break cold-shelf','sm',70,250,550,'FE SP',4],
    ['sand-goby','salt-cove sand-shore estuary','b',0.3,1.7,2.8,'MI WB',1],
    ['common-dab','salt-cove sand-shore shelf-break','b',80,330,850,'WB FB',3],
    ['atlantic-mackerel','salt-cove salt-shoal shelf-break cold-shelf','sm',200,650,1500,'FE SP',6],
    ['blue-whiting','shelf-break cold-shelf deep-slope','md',90,370,750,'DJ FE',8],
    ['porbeagle','cold-shelf shelf-break','sm',18000,90000,180000,'HG',15,'heavy'],
    ['european-flounder','estuary reed-estuary salt-cove sand-shore silt-outlet','b',110,650,1800,'WB FB',4],
    ['thinlip-mullet','estuary reed-estuary salt-cove silt-outlet','sm',210,1150,2400,'BS',6],
    ['shoal-smelt','estuary north-estuary salt-shoal salt-cove silt-outlet','sm',12,75,170,'MJ FE',3],
    ['brown-trout','gravel-inflow cold-inflow river-riffle river-pool','smb',180,1500,3800,'FL SP',5],
    ['bullhead','gravel-inflow cold-inflow river-riffle cave-outflow','b',5,28,65,'MI WB',2],
    ['barbel','river-run gravel-inflow cold-inflow','b',500,3200,7500,'GB WB',7],
    ['grayling','river-run gravel-inflow cold-inflow','sm',180,900,1700,'FL',7],
    ['brook-lamprey','gravel-inflow river-riffle silt-outlet','b',4,22,35,'SR',0,'survey'],
    ['copper-pollock','salt-reef salt-shoal cold-shelf','mb',480,3400,9000,'SW DJ',9],
    ['ballan-wrasse','salt-reef salt-harbor','mb',260,1650,3300,'CR MJ',8],
    ['dragonet','salt-reef sand-shore salt-cove','b',14,80,150,'MI WB',5],
    ['arctic-cisco','north-estuary north-lake cold-inflow cold-shelf','sm',110,470,900,'MJ FE',5],
    ['lake-whitefish','lake-cold-drop north-lake','bmd',300,1800,3500,'MJ DJ',8],
    ['lantern-halibut','cold-shelf shelf-break','bd',4500,32000,95000,'DJ FB',13],
    ['black-scabbardfish','deep-slope canyon','d',450,1900,3500,'FB',9],
  ];
  // Explicit weights for the ten additions are P0/P10/P50/P90/P99/P100 in kilograms.
  const bluewaterCircles = Object.freeze({
    'atlantic-sailfish':6,'blackfin-tuna':5,'yellowfin-tuna':7,'common-dolphinfish':5,'wahoo':6,
    'atlantic-blue-marlin':8,'north-atlantic-swordfish':8,
    'bellwater-tench':5,'lamplight-char':7,'starwake-sail':8,
  });
  const newRows = [
    ['atlantic-sailfish','Atlantic Sailfish','warm-current','sm',[3,9,18,31,43,52],'SW FB',15,70,'sport'],
    ['blackfin-tuna','Blackfin Tuna','outer-bank','sm',[1.5,3,6,10,15,20],'FE FB',12,45,'sport','twilight'],
    ['yellowfin-tuna','Yellowfin Tuna','warm-current outer-bank','sm',[6,12,28,60,105,165],'SW DJ',15,70,'sport'],
    ['common-dolphinfish','Mahi-mahi','weed-line','sm',[0.8,1.6,4,11,23,36],'SW FB',10,45,'sport'],
    ['wahoo','Wahoo','warm-shelf','mb',[3,6,13,24,40,58],'SW',13,45,'sport'],
    ['atlantic-blue-marlin','Atlantic Blue Marlin','warm-current','sm',[18,38,85,210,360,520],'SW',17,70,'sport'],
    ['north-atlantic-swordfish','North Atlantic Swordfish','canyon','sd',[8,18,44,100,205,340],'FB',16,70,'sport','swordfish'],
    ['bellwater-tench','Bellwater Tench','lake-cove','b',[0.35,0.6,1.15,2.1,3.1,3.6],'GB',3,20,'legendary','twilight',100],
    ['lamplight-char','Lamplight Char','cold-inflow lake-cold-drop north-lake','mbd',[0.3,0.55,1.2,2.8,4.9,6.2],'SP DJ',9,45,'legendary',null,150],
    ['starwake-sail','Starwake Sail','warm-current','sm',[4,10,19,32,44,52],'SW FB',16,70,'legendary','dusk',200],
    ['needleback','Needleback','meadow-pond','sm',[.002,.004,.008,.013,.016,.020],'MI',5,20,'legendary',null,130],
    ['silt-crown','Silt Crown','river-run','mb',[.3,.7,1.5,2.5,3.3,3.8],'WB GB',9,45,'legendary',null,150],
    ['cinder-veil','Cinder Veil','spring-pond','mb',[.1,.4,1.2,2.8,5,6],'GB SP',7,30,'legendary','dusk',130],
    ['lantern-thread','Lantern Thread','cave-pool','b',[.010,.020,.035,.075,.12,.18],'MI WB',11,45,'legendary',null,150],
    ['north-glass','North Glass','north-lake','mb',[.2,.6,1.2,2.8,3.5,4.1],'DJ MJ',12,55,'legendary',null,175],
    ['islet-ribbon','Islet Ribbon','sand-shore','sm',[.2,.6,1.1,2,3,4],'SP FE',8,35,'legendary','twilight',150],
    ['frost-shelf-ray','Frost Shelf Ray','cold-shelf','bd',[5,12,25,45,58,68],'DJ FB',14,65,'legendary',null,190],
    ['shingle-crown','Shingle Crown','salt-reef','mb',[.4,1,2.5,4,5,6.2],'CR MJ',12,50,'legendary',null,160],
    ['reedfire-pike','Reedfire Pike','freshwater-pocket reed-pond','sm',[.5,1.2,3,6,9,12],'JK SW',9,30,'legendary',null,140],
  ];
  const ecology = typeof OutdoorEcology === 'undefined' ? require('./outdoor_ecology') : OutdoorEcology;
  const fishId = suffix => 'fish-' + suffix;
  const scientificCurves = (low, high, cap) =>
    [low / 2, low, Math.sqrt(low * high), high, Math.sqrt(high * cap), cap].map(g => g * 1000);
  const scientificPercentiles = [0, 0.1, 0.5, 0.9, 0.99, 1];
  const makeRow = (suffix, name, range, layer, curve, tackle, difficulty, gate, value, flags = {}) => {
    const grounds = profiles(range);
    const ceiling = curve.at(-1);
    const resolution = ceiling <= 100000 ? 10 : ceiling <= 2500000 ? 1000 : ceiling <= 50000000 ? 10000 : 100000;
    return Object.freeze({
      id:fishId(suffix), key:suffix, name, grounds, layers:layers(layer), ceiling, resolution,
      salinities:Object.freeze([...new Set(grounds.map(id => habitats[id].salinity))]),
      curve:Object.freeze(curve), families:Object.freeze(tackle.split(' ')), difficulty, gate, value,
      band:gate >= 45 ? 2 : gate >= 20 ? 1 : 0, sqlCircle:legacyCircle(gate,difficulty), method:'hook', art:fishId(suffix),
      ...flags,
    });
  };
  const species = Object.freeze([
    ...legacyRows.map(([suffix, range, layer, low, high, cap, tackle, difficulty, special]) => {
      const old = ecology.species(fishId(suffix));
      return makeRow(suffix, old.name, range, layer, scientificCurves(low, high, cap), tackle, difficulty, old.gate,
        old.band > 0 ? 'fine' : 'ordinary',
        {native:old.native, use:old.use, legacy:true, method:special === 'survey' ? 'survey' : 'hook',
          specialist:special === 'heavy' ? 'HG' : undefined, regions:old.regions});
    }),
    ...newRows.map(([suffix, name, range, layer, kg, tackle, difficulty, gate, value, time, denominator]) =>
      makeRow(suffix, name, range, layer, kg.map(mass => Math.round(mass * 1000000)), tackle, difficulty, gate, value,
        {use:denominator ? 'Meal' : 'Fine fish', time, denominator,
          sqlCircle:bluewaterCircles[suffix] ?? legacyCircle(gate,difficulty),
          regions:Object.freeze(sites.entry(suffix)?.regions || [1])})),
    ...living.discoveries.map(d=>makeRow(d.key,d.name,d.habitat,d.layer,d.kg.map(m=>Math.round(m*1000000)),
      d.family,d.difficulty,d.gate,'legendary',{discovery:d,denominator:d.denominator,
        art:fishId(d.art),regions:Object.freeze([d.region]),use:'Fine fish'})),
  ]);
  // Keep original catalog order (including migrants) while evaluating only
  // the small candidate list for this profile during repeated patch checks.
  const residents = new Map(Object.keys(habitats).map(profile=>[profile,
    species.filter(row=>row.grounds.includes(profile)||seasons.canMigrate(row))]));
  const availableCatchArt = new Set([
    'atlantic-blue-marlin', 'atlantic-sailfish', 'blackfin-tuna', 'common-dolphinfish',
    'lamplight-char', 'north-atlantic-swordfish', 'starwake-sail', 'wahoo', 'yellowfin-tuna',
    'arctic-cisco', 'ash-loach', 'atlantic-mackerel', 'ballan-wrasse', 'barbel',
    'bellwater-tench', 'black-scabbardfish', 'blind-cavefish', 'blue-whiting', 'brass-scaled-wrasse',
    'brook-lamprey', 'brown-trout', 'bullhead', 'channel-herring', 'cinder-perch',
    'common-dab', 'copper-pollock', 'crucian-carp', 'dock-perch', 'dragonet',
    'ember-koi', 'european-flounder', 'fell-trout', 'ferry-bream', 'frost-salmon',
    'furnace-trout', 'ghost-eel', 'glacier-ghostfish', 'glimmerfin', 'golden-rudd',
    'grayling', 'great-pike', 'harbor-sprat', 'ice-smelt', 'ink-minnow',
    'lake-whitefish', 'lantern-eel', 'lantern-halibut', 'marsh-pike', 'mud-minnow',
    'old-whiskers', 'pale-loach', 'paper-carp', 'porbeagle', 'reed-perch',
    'river-roach', 'sand-goby', 'scholars-sturgeon', 'sea-bass', 'shoal-smelt',
    'snow-char', 'stream-dace', 'sun-carp', 'tench', 'the-footnote',
    'thinlip-mullet', 'three-spined-stickleback',
  ]);
  const availableNewArt = new Set(newRows.filter(row=>row[10] && !availableCatchArt.has(row[0])).map(row=>row[0]));
  const byId = new Map(species.map(row => [row.id, row]));
  const oldNames = new Map(species.map(row => [row.name.toLowerCase().replaceAll('’', "'"), row]));
  function secludedRow(id) {
    const entry = typeof FishingEncounters !== 'undefined' && FishingEncounters.entry(id);
    return entry ? Object.freeze({
      ...makeRow(id.slice(5),entry.name,'river-pool','sm',[90000,130000,200000,330000,500000,660000],
        'FL MI',4,0,'fine',{use:'Fine fish'}),
      privateCatch:true,
    }) : undefined;
  }

  function get(id) {
    if (typeof id !== 'string') return undefined;
    const key = id.replace(/^fish\./, 'fish-');
    return byId.get(key) ?? (key.startsWith('fish-secluded-') ? secludedRow(key) : undefined);
  }
  function catchImage(id) {
    const name = get(id)?.art.slice(5);
    if (name && availableNewArt.has(name)) return 'art/fishing/legends/' + name + '.png';
    return availableCatchArt.has(name) ? 'art/fishing/' + name + '.png' : undefined;
  }
  const fromName = name => typeof name === 'string' ? oldNames.get(name.trim().toLowerCase().replaceAll('’', "'")) : undefined;

  const familyRows = [
    ['float','MI','Fine Float Rig','smb','float',3,[1,2,3,5,6,7,8]],
    ['fly','FL','Fly Set','sm','fly',5,[1,3,4]],
    ['spinner','SP','Spinner','smb','jig',6,[1,3,7]],
    ['jig','MJ','Minnow Jig','mbd','jig',6,[1,6,7]],
    ['jerkbait','JK','Pike Jerkbait','smb','jig',8,[4,8]],
    ['grain','GB','Grain Rig','smb','float',4,[1,4,8]],
    ['worm','WB','Worm Rig','smbd','float',4,[1,2,3,4,5,6,7,8]],
    ['feather','FE','Feather Rig','smd','troll',6,[1,7]],
    ['shell','CR','Shellfish Rig','mb','jig',7,[1,5]],
    ['baitfish','SW','Sandeel Plug','smbd','troll',8,[1,5,7]],
    ['brackish','BS','Ragworm Spinner','smb','jig',6,[2]],
    ['vertical','DJ','Vertical Jig','mbd','deep',10,[6,7]],
    ['strip','FB','Bait Strip Rig','smbd','deep',5,[1,2,4,6,7,8]],
  ];
  const tackles = Object.freeze([
    Object.freeze({id:'plain', name:'Hand-tied Rig', family:null, grade:'basic', rig:'float', layers:layers('smbd'), price:0}),
    ...familyRows.flatMap(([id,family,name,depth,rig,price,regions]) =>
      ['basic','standard','advanced'].map((grade,index) => Object.freeze({
        id:id + '-' + grade, family, name:index === 0 ? name : (index === 1 ? 'Fitted ' : 'Masterwork ') + name,
        grade, rig, layers:layers(depth), price:price + [0,5,9][index], regions:Object.freeze(regions),
      }))),
    Object.freeze({id:'heavy-basic', name:'Loaned Heavy Rig', family:'HG', grade:'basic', rig:'troll', layers:layers('sm'), price:0, specialist:true}),
    Object.freeze({id:'heavy-advanced', name:'Heavy Wreck Rig', family:'HG', grade:'advanced', rig:'troll', layers:layers('smd'), price:0, cache:'offshore-wreck'}),
    Object.freeze({id:'survey', name:'Live Stream Survey', family:'SR', grade:'standard', rig:'float', layers:layers('b'), price:0, specialist:true}),
    Object.freeze({id:'flooded-jerkbait', name:'Flooded-cache Jerkbait', family:'JK', grade:'advanced', rig:'jig', layers:layers('smb'), price:0, cache:'flooded-river'}),
    Object.freeze({id:'island-jig', name:'Island-wreck Jig', family:'DJ', grade:'advanced', rig:'deep', layers:layers('mbd'), price:0, cache:'island-wreck'}),
  ]);
  const tackleById = new Map(tackles.map(row => [row.id, row]));
  const tackle = id => tackleById.get(id);
  const lossSkills = [0,20,45,70,100];
  const breakOffs = {
    basic:[0.04,0.03,0.02,0.015,0.01],
    standard:[0.20,0.09,0.04,0.025,0.015],
    advanced:[0.65,0.45,0.16,0.06,0.02],
  };
  const skillValue = skill => Math.min(100, Math.max(0, Number.isFinite(skill) ? skill : 0));
  function lossChance(id, skill) {
    const rig = tackle(id);
    if (!rig || id === 'survey') return 0;
    const s = skillValue(skill);
    const upper = lossSkills.findIndex(value => value >= s);
    const row = breakOffs[rig.grade];
    if (upper === 0) return row[0];
    const fraction = (s - lossSkills[upper - 1]) / (lossSkills[upper] - lossSkills[upper - 1]);
    return row[upper - 1] + fraction * (row[upper] - row[upper - 1]);
  }
  function timeMatches(window, time, layer) {
    if (!window) return true;
    if (!Number.isFinite(time) || time < 0 || time >= 1) return false;
    const hour = time * 24;
    const dawn = hour >= 4 && hour < 7;
    const dusk = hour >= 17 && hour < 20;
    if (window === 'dusk') return dusk;
    if (window === 'twilight') return dawn || dusk;
    return layer === 'deep' ? hour >= 6 && hour < 18 : hour < 6 || hour >= 18;
  }
  const matches = (row, rig) => row.families.includes(rig.family);
  const profileId = context => typeof context.profile === 'string' ? context.profile :
    context.profile?.waterHabitat ?? context.profile?.habitat ?? context.waterHabitat;
  const bandLayers = {
    shallow:['surface','middle','bottom'],
    middle:['surface','middle','bottom'],
    deep:['surface','middle','bottom','deep'],
  };
  const selectedRig = context => tackle(context.tackle === undefined ? 'plain' : context.tackle);
  function waterFacts(context) {
    const id = profileId(context);
    const profile = Object.hasOwn(habitats,id) ? habitats[id] : null;
    const rig = selectedRig(context);
    const layer = context.layer === 'auto' ? undefined : context.layer;
    const actualDepth = context.depth ?? context.profile?.depth ?? profile?.depth;
    const band = actualDepth === 'mid' ? 'middle' : actualDepth;
    const depths = Object.hasOwn(bandLayers,band) ? bandLayers[band] : null;
    const salinity = context.salinity ?? context.profile?.salinity;
    if (!profile || !depths || (salinity && salinity !== profile.salinity)) return {reason:'water'};
    if (profile.openWater && context.access !== 'boat') return {reason:'boat'};
    if (context.site?.gorge && (context.access!=='boat'||context.hull!=='riverboat')) return {reason:'boat'};
    if (layer && !depths.includes(layer)) return {reason:'depth'};
    return {
      profile, rig, layers:layer ? [layer] : depths, method:context.method ?? 'hook',
      site:context.site, access:context.access, hull:context.hull, depth:band,
      skill:skillValue(context.skill), time:context.time, calendar:context.calendar,
      region:context.region ?? context.profile?.region, darkWater:id === 'cave-pool',
      reason:!rig || (layer && !rig.layers.includes(layer)) ? 'tackle' : null,
    };
  }
  const gearMatches = (row, rig) => !!rig && (row.method === 'survey' ? rig.family === 'SR' :
    rig.family !== 'SR' && (!(row.specialist || row.denominator) || matches(row,rig)));
  function assess(row, water) {
    const d=row.discovery;
    if(d && (!water.site || water.access!==d.access || water.depth!==d.depth ||
       (d.access==='boat' && water.hull!=='offshore-boat')))return null;
    if ((!row.grounds.includes(water.profile.id) && !seasons.migratoryHabitat(row,water)) ||
        (water.site && row.denominator && !sites.waterMatches(row.key,water.site))) return null;
    const layers = row.layers.filter(layer => water.layers.includes(layer));
    if (!layers.length) return null;
    const rigFit = row.method === water.method && gearMatches(row,water.rig);
    const rigLayers = rigFit ? layers.filter(layer => water.rig.layers.includes(layer)) : [];
    const timeLayers = rigLayers.length ? rigLayers : layers;
    const reasons = [];
    if (water.skill < row.gate) reasons.push('skill');
    if (!rigLayers.length) reasons.push('tackle');
    const seasonal = seasons.active(water.calendar);
    if (d ? !timeLayers.some(layer=>living.inWindow(d,water.calendar,layer)) :
      seasonal ? !seasons.speciesWindow(row,water.calendar,water) ||
      !timeLayers.some(layer => seasons.timeMatches(row.time,water.calendar,layer))
      : !timeLayers.some(layer => timeMatches(row.time,water.time,layer))) reasons.push('time');
    return {layers,reasons};
  }
  function eligible(context) {
    const water = waterFacts(context);
    if (water.reason) return [];
    return residents.get(water.profile.id).filter(row => assess(row,water)?.reasons.length === 0);
  }
  function entryFacts(id, {seasonal=false}={}) {
    const row=get(id);
    if(!row)return [];
    if (row.privateCatch) return [];
    const area=sites.entry(row.key);
    const seasonHint=row.discovery?living.timeHint(row.discovery):seasonal&&seasons.windowHint(row);
    return [
      ['Habitat',row.grounds.map(habitat=>habitat.replaceAll('-',' ')).join(' / ')],
      ['Access',row.discovery?(row.discovery.access==='boat'?'Offshore boat':'Shore'):area?.access==='shore'?'Shore':area?.access==='boat' ||
        row.grounds.every(id=>habitats[id].openWater)?'Boat':'Accessible bank or boat where available'],
      ['Effective lures',requiredTackle(row,row.layers).join(', ')],
      ['Fishing skill',row.gate],
      ['Time',seasonHint || timeHints[row.time] || 'Any time'],
    ];
  }
  const timeHints = {
    dawn:'Dawn', dusk:'Dusk', twilight:'Dawn or dusk',
    swordfish:'Active by day and at night with suitable tackle',
  };
  function requiredTackle(row, layers) {
    const rigs = tackles.filter(rig => gearMatches(row,rig) && layers.some(layer => rig.layers.includes(layer)) &&
      (rig.grade === 'basic' || rig.family === 'SR'));
    const preferred = rigs.filter(rig => matches(row,rig));
    return [...new Set((preferred.length ? preferred : rigs).map(rig => rig.name))];
  }
  function preview(context, {knownLegends = []} = {}) {
    const water = waterFacts(context);
    const visible = new Set(knownLegends.map(name => get(name)?.id));
    const result = {canCast:false,unidentified:false,reason:water.reason,available:[],locked:[],unavailable:[]};
    if (!water.profile) return result;
    for (const row of residents.get(water.profile.id)) {
      const fit = assess(row,water);
      if (!fit) continue;
      const {layers,reasons} = fit;
      const ready = !reasons.length;
      if (ready) result.canCast = true;
      if (row.denominator && !visible.has(row.id)) {
        result.unidentified ||= ready;
        continue;
      }
      const entry = {
        id:row.id,name:row.name,gate:row.gate,sqlCircle:row.sqlCircle,legendary:!!row.denominator,
        matched:!!water.rig && matches(row,water.rig),reasons,
        requiredTackle:reasons.includes('tackle') ? requiredTackle(row,layers) : [],
        timeHint:row.discovery?living.timeHint(row.discovery):(water.calendar && seasons.windowHint(row)) || timeHints[row.time] || null,
      };
      if (ready) result.available.push(entry);
      else if (reasons.length === 1 && reasons[0] === 'skill') result.locked.push(entry);
      else result.unavailable.push(entry);
    }
    return result;
  }
  function waterClue(context) {
    const d=living.at(context.site);
    if(!d){
      const pool=context.site?.quietPool,hint=seasons.locationHint(context);
      if(!pool)return hint;
      const clue=fishingBasin(context)?'Larger fish hold in the sheltered water.':'Look for still water below the steps.';
      return pool+' · '+(hint||clue);
    }
    const rig=tackles.find(t=>t.family===d.family && t.grade==='basic');
    return living.clue(d,context,rig.name);
  }
  // Store only the qualifying pursuit id alongside the immutable candidate.
  function pursuit(context,row) {
    if(!row || row.privateCatch || row.denominator&&!row.discovery)return null;
    const d=living.at(context.site);
    if(!d)return null;
    const water=waterFacts(context);
    return !water.reason && assess(get(d.id),water)?.reasons.length===0 ? d.id : null;
  }
  const drawValid = draw => Number.isFinite(draw) && draw >= 0 && draw < 1;
  // School descriptors are stamped after the scene verifies the active patch and hull.
  const schoolText = (value, max) => typeof value === 'string' && value.length > 0 && value.length <= max &&
    value.trim().length > 0 && !/[\x00-\x1f\x7f]/.test(value);
  function schoolKind(school) {
    return schoolText(school?.id,96) && schoolText(school.generation,384) &&
      ['seam','shelf','trophy'].includes(school.kind) ? school.kind : null;
  }
  const shelfSpecies = {
    1:{
      'shelf-break':['atlantic-mackerel','blue-whiting'],
      'outer-bank':['blackfin-tuna'],
      'warm-shelf':['wahoo'],
    },
    7:{
      'cold-shelf':['atlantic-mackerel','blue-whiting','copper-pollock'],
      'deep-slope':['blue-whiting'],
    },
  };
  const trophySpecies = {
    'warm-current':['yellowfin-tuna','atlantic-sailfish','atlantic-blue-marlin'],
    'outer-bank':['yellowfin-tuna','blackfin-tuna'],
    canyon:['north-atlantic-swordfish'],
  };
  const seamProfiles = {
    3:['river-run','river-pool','gravel-inflow'],
    4:['river-run','river-pool'],
    6:['river-run','river-pool','cold-inflow'],
  };
  function schoolSelection(context, kind) {
    const profile = profileId(context);
    const region = context.region ?? context.profile?.region;
    const depth = context.depth ?? context.profile?.depth ?? habitats[profile]?.depth;
    if (context.access !== 'boat') return () => 1;
    if (kind === 'seam' && seamProfiles[region]?.includes(profile))
      return row => row.method === 'hook' && row.band === 2 ? 1.5 : 1;
    if (depth !== 'deep' || context.profile?.openWater === false || context.openWater === false)
      return () => 1;
    const favored = kind === 'trophy' && region === 1 ? trophySpecies[profile] :
      kind === 'shelf' ? shelfSpecies[region]?.[profile] : null;
    return favored ? row => favored.includes(row.key) ? 2 : 1 : () => 1;
  }
  // These names come only from BoatRoutes after checking both ends of the
  // cast. A basin changes relative weights after all ordinary species gates.
  const gorgeTargets = new Map([
    ['Slate Narrows','snow-char'], ['White Stair','snow-char'],
    ['Split Tooth','fell-trout'], ['Kell Gate','furnace-trout'], ['Shale Chute','fell-trout'],
  ]);
  function fishingBasin(context) {
    const site=context?.site;
    return site?.gorge && site.salinity==='fresh' && context.access==='boat' && context.hull==='riverboat' &&
      gorgeTargets.has(site.quietPool) ? site.quietPool : null;
  }
  function basinWeight(row,basin) {
    if(!basin)return 1;
    if(row.key===gorgeTargets.get(basin))return 1.5;
    return row.band===2 && (basin==='Split Tooth'||basin==='Kell Gate') ? 1.15 : 1;
  }
  function candidate(context, rolls) {
    if (!drawValid(rolls?.species) || !drawValid(rolls?.legendary)) return null;
    const pool = eligible(context);
    // A specialist points to a particular cove. Tackle, skill, time and the actual landing retain their ordinary rules.
    if(context.fieldVisit==='fish-bellwater-tench' && context.access==='shore' && profileId(context)==='lake-cove'){
      const guided=pool.find(row=>row.id===context.fieldVisit);
      if(guided)return guided;
    }
    if (typeof FishingEncounters !== 'undefined' && selectedRig(context)?.layers.some(layer => layer === 'surface' || layer === 'middle')) {
      const encounter = FishingEncounters.candidate({...context,method:context.method ?? 'hook'},rolls.species);
      if (encounter) return get(encounter);
    }
    const rig = selectedRig(context);
    let legendDraw = rolls.legendary;
    for (const row of pool) {
      if(row.discovery){
        if(legendDraw<living.odds(row.discovery,context))return row;
      }else if (row.denominator && (legendDraw -= 1 / row.denominator) < 0) return row;
    }
    const ordinary = pool.filter(row => !row.denominator);
    const schoolFactor = schoolSelection(context,schoolKind(context.school)), basin=fishingBasin(context);
    const weights = ordinary.map(row => (row.band === 2 ? 1 : row.band === 1 ? 3 : 7) *
      (matches(row, rig) ? {basic:2,standard:3,advanced:4}[rig.grade] : 1) *
      (row.id === context.baitTarget ? 4 : 1) * schoolFactor(row) *
      seasons.abundance(row,context) * basinWeight(row,basin));
    let draw = rolls.species * weights.reduce((sum,n) => sum + n, 0);
    return ordinary.find((row,index) => (draw -= weights[index]) < 0) || null;
  }
  // Region supplies the encounter difficulty; rank limits value obtainable with a single timed input.
  const rewardTier = (region, skill) => Math.min(Math.max(1,Math.min(8,region)), 1 + Math.floor(skillValue(skill) / 12));
  function biteChance(context) {
    const skill = skillValue(context.skill);
    const region = context.region ?? context.profile?.region ?? 1;
    const difference = region - rewardTier(region,skill);
    const exposure = difference >= 3 ? 0.50 : difference > 0 ? 0.85 : 1;
    const phaseFactor = seasons.biteFactor(context.calendar);
    return (0.52 + 0.0015 * skill) * exposure * phaseFactor;
  }
  function massAt(row, percentile) {
    const upper = scientificPercentiles.findIndex(value => value >= percentile);
    if (upper <= 0) return row.curve[0];
    if (scientificPercentiles[upper] === percentile) return row.curve[upper];
    const lower = upper - 1;
    const ratio = (percentile - scientificPercentiles[lower]) /
      (scientificPercentiles[upper] - scientificPercentiles[lower]);
    return row.curve[lower] * Math.pow(row.curve[upper] / row.curve[lower], ratio);
  }
  function boundedMass(row, mass) {
    return Math.max(row.resolution, Math.min(Math.floor(row.ceiling / row.resolution) * row.resolution,
      Math.round(mass / row.resolution) * row.resolution));
  }
  // Reweight P90+ by 1.25 without a fourth draw. Work in the rig's own
  // cumulative distribution so the basic ceiling and masterwork mix survive.
  function basinSize(p,limited,advanced) {
    const cumulative = v => limited ? v/.97 : advanced ? .8*v+.2*v*v : v;
    const cut=cumulative(.9), draw=cumulative(p)*(1+.25*(1-cut));
    const rank=Math.min(1,draw<=cut ? draw : cut+(draw-cut)/1.25);
    return limited ? .97*rank : advanced ? Math.sqrt(4+5*rank)-2 : rank;
  }
  function massMg(id, tackleId, draws, context) {
    const row = get(id);
    const rig = tackle(tackleId);
    if (!row || !rig || !Array.isArray(draws) || draws.length !== 3 || !draws.every(drawValid)) return null;
    let [percentile,second,bonus] = draws;
    if (row.method !== 'survey') {
      const limited=rig.grade==='basic'||!matches(row,rig), advanced=rig.grade==='advanced';
      if (limited) percentile *= 0.97;
      else if (advanced && bonus < 0.2) percentile = Math.max(percentile, second);
      if (!row.denominator && !row.privateCatch && fishingBasin(context))
        percentile=basinSize(percentile,limited,advanced);
    }
    return boundedMass(row, massAt(row, percentile));
  }
  function schoolMass(id, tackleId, first, school, random) {
    const kind = schoolKind(school);
    const chance = kind === 'seam' ? .25 : kind === 'trophy' ? .50 : 0;
    if (!chance || !validMass(id,first) || get(id).method !== 'hook' ||
        !tackle(tackleId) || typeof random !== 'function') return first;
    const roll = random();
    if (!drawValid(roll) || roll >= chance) return first;
    const second = massMg(id,tackleId,[random(),random(),random()]);
    return second === null ? first : Math.max(first,second);
  }
  function validMass(id, mg) {
    const row = get(id);
    return !!row && Number.isSafeInteger(mg) && mg >= boundedMass(row, row.curve[0]) &&
      mg <= row.ceiling && mg % row.resolution === 0;
  }
  function formatMass(id, mg) {
    const row = get(id);
    if (!validMass(id, mg)) return '';
    if (mg < 1000000) return (mg / 1000).toFixed(row.resolution === 10 ? 2 : 0) + ' g';
    const digits = row.resolution === 1000 ? 3 : row.resolution === 10000 ? 2 : 1;
    return (mg / 1000000).toFixed(digits) + ' kg';
  }
  const retail = Object.freeze({ordinary:1,fine:2,sport:4,legendary:8});
  function saleQuote(id) {
    const row = get(id);
    return row ? retail[row.value] : 0;
  }
  const firstSaleBases = Object.freeze({site:[5,66,111],pooled:[5,38,59]});
  const specialistBases = Object.freeze({
    site:[[0,50],[45,50],[70,59],[90,71],[100,91],[120,109]],
    pooled:[[0,36],[45,48],[70,62],[95,65],[100,74],[110,93],[120,110]],
  });
  function specialistBase(rank, water) {
    const points=specialistBases[water];
    const i=points.findIndex(([at])=>rank<=at);
    if (i===0) return points[0][1];
    const [low, start]=points[i-1], [high, end]=points[i];
    return start+(end-start)*(rank-low)/(high-low);
  }
  const bluewaterPrices = {
    'atlantic-blue-marlin': [0.75,240], 'atlantic-sailfish': [0.75,240],
    'north-atlantic-swordfish': [0.75,240], 'yellowfin-tuna': [0.45,85], 'blackfin-tuna': [0.45,22],
  };
  function firstSaleQuote(id, massMg, skill, water, version = 1, school = null, specialist = false) {
    const row = get(id), normal = saleQuote(id);
    if (!row || row.method !== 'hook' || row.value === 'legendary' || !validMass(id,massMg) ||
        !Number.isFinite(skill) || !Object.hasOwn(firstSaleBases,water)) return normal;
    const newBasis = specialist && version === 2 && !row.privateCatch && row.use !== 'Collector';
    const rank = Math.max(0,Math.min(newBasis ? 120 : 100,skill));
    const [starter, trained, expert] = firstSaleBases[water];
    const base = newBasis ? specialistBase(rank,water) : rank <= 45 ? starter + (trained - starter) * (rank / 45) :
      trained + (expert - trained) * ((rank - 45) / 55);
    const bandPercent = 100 + Math.min(row.band,2) * 8;
    if (version === 2) {
      const qualityPercent = massMg >= boundedMass(row,row.curve[4]) ? 135 :
        massMg >= boundedMass(row,row.curve[3]) ? 115 : 100;
      // The reservation already identified the active patch and its occupied hull.
      // Historical stock carries its own locked gross and never enters this path.
      let demand = 0;
      if (water === 'pooled' && schoolKind(school) === 'trophy' && rank >= row.gate) {
        const habitat = school.id.startsWith('western-') ? school.id.slice(8) : '';
        const price = bluewaterPrices[row.key];
        if (price && Object.hasOwn(trophySpecies,habitat) && trophySpecies[habitat].includes(row.key)) {
          const [goldPerKg,limit] = price;
          demand = Math.min(limit,massMg / 1000000 * goldPerKg);
        }
      }
      return Math.max(normal,Math.round((base * bandPercent / 100 + demand) * qualityPercent / 100));
    }
    const legacyPercent = bandPercent + (massMg >= row.curve[3] ? 6 : 0);
    return Math.max(normal,Math.round(base * legacyPercent / 100));
  }
  const alongside = (id, mg) => id === 'fish-porbeagle' || mg >= 20000000;
  function rareLureDrop(water, skill, draw) {
    if (!water || !Number.isFinite(skill) || skill < 70 || !drawValid(draw) || draw >= 1 / 40) return null;
    const habitat = water.waterHabitat;
    const cache = water.access === 'boat' && water.salinity === 'salt' && water.depth === 'deep' && water.openWater
      ? 'offshore-wreck' : water.salinity !== 'fresh' ? null
      : ['lake-rock','lake-cold-drop'].includes(habitat) ? 'island-wreck'
      : ['river-pool','river-run','silt-outlet'].includes(habitat) ? 'flooded-river' : null;
    return cache ? tackles.find(rig => rig.cache === cache) : null;
  }
  return Object.freeze({species, habitats, get, fromName, catchImage, entryFacts, tackles, tackle, lossChance, eligible, preview, candidate, pursuit, waterClue, schoolKind, schoolMass,
    biteChance, rewardTier, massMg, validMass, formatMass, saleQuote, firstSaleQuote, alongside, rareLureDrop});
})();
if (typeof module !== 'undefined') module.exports = FishingCatalog;
