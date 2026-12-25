/* Field-guide catalog and selection rules for catches and wild specimens. */
const OutdoorEcology = (() => {
  const routes = Object.freeze({
    p: Object.freeze({ region: 1, habitat: "salt harbor" }),
    h: Object.freeze({ region: 1, habitat: "verge beyond the Haverly gate" }),
    c: Object.freeze({ region: 1, habitat: "salt cove and wrack line" }),
    l: Object.freeze({ region: 1, habitat: "sheltered lake" }),
    b: Object.freeze({ region: 2, habitat: "brackish marsh" }),
    i: Object.freeze({ region: 2, habitat: "brackish inlet and wooded landing" }),
    v: Object.freeze({ region: 3, habitat: "river and woodland" }),
    f: Object.freeze({ region: 4, habitat: "river and floodplain" }),
    k: Object.freeze({ region: 5, habitat: "fresh cooling channel" }),
    r: Object.freeze({ region: 5, habitat: "salt reef" }),
    q: Object.freeze({ region: 6, habitat: "sheltered lake and damp woodland" }),
    w: Object.freeze({ region: 7, habitat: "cold lake and foothill" }),
    d: Object.freeze({ region: 7, habitat: "deep offshore" }),
    a: Object.freeze({ region: 8, habitat: "fields beyond the south gate" }),
    o: Object.freeze({ region: 1, habitat: "deep offshore" }),
  });
  const rows = [
    ["fish", "harbor-sprat", "Harbor Sprat", "p", "C", "Fish", true],
    ["fish", "dock-perch", "Dock Perch", "p", "C", "Fish", true],
    ["fish", "sea-bass", "Sea Bass", "p", "U", "Fine fish", true],
    ["fish", "brass-scaled-wrasse", "Brass-scaled Wrasse", "p", "R", "Collector", true],
    ["fish", "mud-minnow", "Mud Minnow", "b", "C", "Fish", true],
    ["fish", "reed-perch", "Reed Perch", "b", "C", "Fish", true],
    ["fish", "marsh-pike", "Marsh Pike", "b", "U", "Marsh pike", true],
    ["fish", "ghost-eel", "Ghost Eel", "b", "R", "Collector", true],
    ["fish", "stream-dace", "Stream Dace", "v", "C", "Fish", true],
    ["fish", "golden-rudd", "Golden Rudd", "v", "C", "Fish", true],
    ["fish", "fell-trout", "Fell Trout", "v", "U", "Fine fish", true],
    ["fish", "sun-carp", "Sun Carp", "v", "R", "Collector", true],
    ["fish", "river-roach", "River Roach", "f", "C", "Fish", true],
    ["fish", "ferry-bream", "Ferry Bream", "f", "C", "Fish", true],
    ["fish", "great-pike", "Great Pike", "f", "U", "Fine fish", true],
    ["fish", "old-whiskers", "Old Whiskers", "f", "R", "Collector", true],
    ["fish", "ash-loach", "Ash Loach", "k", "C", "Fish", true],
    ["fish", "cinder-perch", "Cinder Perch", "k", "C", "Fish", true],
    ["fish", "furnace-trout", "Furnace Trout", "k", "U", "Fine fish", true],
    ["fish", "ember-koi", "Ember Koi", "k", "R", "Collector", true],
    ["fish", "blind-cavefish", "Blind Cavefish", "q", "C", "Fish", true],
    ["fish", "pale-loach", "Pale Loach", "q", "C", "Fish", true],
    ["fish", "lantern-eel", "Lantern Eel", "q", "U", "Fine fish", true],
    ["fish", "glimmerfin", "Glimmerfin", "q", "R", "Collector", true],
    ["fish", "ice-smelt", "Ice Smelt", "w", "C", "Fish", true],
    ["fish", "snow-char", "Snow Char", "w", "C", "Fish", true],
    ["fish", "frost-salmon", "Frost Salmon", "w", "U", "Fine fish", true],
    ["fish", "glacier-ghostfish", "Glacier Ghostfish", "w", "R", "Collector", true],
    ["fish", "ink-minnow", "Ink Minnow", "a", "C", "Fish", true],
    ["fish", "paper-carp", "Paper Carp", "a", "C", "Fish", true],
    ["fish", "scholars-sturgeon", "Scholar’s Sturgeon", "a", "U", "Fine fish", true],
    ["fish", "the-footnote", "The Footnote", "a", "R", "Collector", true],
    ["fish", "three-spined-stickleback", "Three-spined Stickleback", "l,b", "C", "Bait"],
    ["fish", "tench", "Tench", "l,q", "U", "Fine fish"],
    ["fish", "crucian-carp", "Crucian Carp", "l,q", "C", "Fish"],
    ["fish", "channel-herring", "Channel Herring", "c,o", "C", "Fish"],
    ["fish", "sand-goby", "Sand Goby", "c,p", "C", "Bait"],
    ["fish", "common-dab", "Common Dab", "c,p", "C", "Cook"],
    ["fish", "atlantic-mackerel", "Atlantic Mackerel", "o,i", "C", "Cook"],
    ["fish", "blue-whiting", "Blue Whiting", "o,d", "U", "Fine fish"],
    ["fish", "porbeagle", "Porbeagle", "o,d", "R", "Collector"],
    ["fish", "european-flounder", "European Flounder", "b,i", "C", "Cook"],
    ["fish", "thinlip-mullet", "Thinlip Mullet", "b,i", "U", "Fine fish"],
    ["fish", "shoal-smelt", "Shoal Smelt", "i,c", "C", "Bait"],
    ["fish", "brown-trout", "Brown Trout", "v,f", "U", "Cook"],
    ["fish", "bullhead", "Bullhead", "v,f", "C", "Bait"],
    ["fish", "barbel", "Barbel", "f,a", "U", "Fine fish"],
    ["fish", "grayling", "Grayling", "v,a", "R", "Trade"],
    ["fish", "brook-lamprey", "Brook Lamprey", "v", "C", "Bait"],
    ["fish", "copper-pollock", "Copper Pollock", "r,o", "U", "Fine fish"],
    ["fish", "ballan-wrasse", "Ballan Wrasse", "r,c", "U", "Cook"],
    ["fish", "dragonet", "Dragonet", "r,c", "R", "Trade"],
    ["fish", "arctic-cisco", "Arctic Cisco", "w,q", "C", "Cook"],
    ["fish", "lake-whitefish", "Lake Whitefish", "w,q", "U", "Fine fish"],
    ["fish", "lantern-halibut", "Lantern Halibut", "d,o", "R", "Collector"],
    ["fish", "black-scabbardfish", "Black Scabbardfish", "d,o", "U", "Cook"],
    ["fungus", "oyster", "Oyster", "h,c", "C", "Cook"],
    ["fungus", "shaggy-inkcap", "Shaggy Inkcap", "h,f", "C", "Dye"],
    ["fungus", "chanterelle", "Chanterelle", "v,f", "C", "Cook"],
    ["fungus", "hedgehog", "Hedgehog", "v,q", "U", "Cook"],
    ["fungus", "lions-mane", "Lion’s Mane", "q,h", "R", "Trade"],
    ["fungus", "hen-of-the-woods", "Hen of the Woods", "f,v", "U", "Cook"],
    ["fungus", "black-trumpet", "Black Trumpet", "w,q", "R", "Dye"],
    ["fungus", "morel", "Morel", "k,f", "U", "Cook"],
    ["fungus", "liberty-cap", "Liberty Cap", "b,v", "R", "Study XP"],
    ["fungus", "dreamveil", "Dreamveil", "q,v", "R", "Vision"],
    ["fungus", "ghostcap", "Ghostcap", "q,a", "R", "Vision"],
    ["fungus", "starspore", "Starspore", "q,w", "R", "Vision"],
    ["fungus", "dragons-eye", "Dragon’s Eye", "q,k", "R", "Vision"],
    ["fungus", "wavy-cap", "Wavy Cap", "a", "R", "Mastery"],
    ["fungus", "velvet-shank", "Velvet Shank", "c,i", "C", "Cook"],
    ["fungus", "wood-blewit", "Wood Blewit", "i,q", "U", "Dye"],
    ["fungus", "turkey-tail", "Turkey Tail", "h,c,i,q,w", "C", "Dye"],
    ["fungus", "dryads-saddle", "Dryad’s Saddle", "f,a", "C", "Craft"],
    ["fungus", "birch-polypore", "Birch Polypore", "w,q", "U", "Craft"],
    ["fungus", "artists-conk", "Artist’s Conk", "q,f", "R", "Craft"],
    ["fungus", "saffron-milkcap", "Saffron Milkcap", "k,w", "U", "Dye"],
    ["fungus", "penny-bun", "Penny Bun", "v,w", "U", "Cook"],
    ["fungus", "cauliflower-fungus", "Cauliflower Fungus", "w,v", "R", "Trade"],
    ["fungus", "scarlet-elfcup", "Scarlet Elfcup", "b,i", "U", "Dye"],
    ["fungus", "fairy-ring-champignon", "Fairy Ring Champignon", "h,a", "C", "Cook"],
    ["fungus", "parasol", "Parasol", "f,a", "U", "Trade"],
    ["fungus", "sulphur-tuft", "Sulphur Tuft", "c,i", "U", "Dye"],
    ["fungus", "violet-webcap", "Violet Webcap", "q,a", "R", "Dye"],
    ["plant", "oats", "Oats", "h,b,f,k,q,w,a", "C", "Eat, seed, baker, market, pony", true],
    ["plant", "clover", "Dusk clover", "b", "U", "Seed, hart offering", true],
    ["plant", "carrot", "Hill carrot", "v", "C", "Eat, seed, ram offering", true],
    ["plant", "pear", "Ember pear", "k", "U", "Seed, courser offering", true],
    ["plant", "barley", "Frost barley", "w", "U", "Eat, seed, elk offering", true],
    ["plant", "silverthorn", "Silverthorn", "q", "R", "Seed, equipment protection", true],
    ["plant", "duskflower", "Duskflower", "b", "X", "Seed, violet dye", true],
    ["plant", "glassbell", "Glassbell", "w", "X", "Seed, tracks or glasshorn", true],
    ["plant", "blackberry", "Blackberry", "h,f", "C", "Cook"],
    ["plant", "sea-beet", "Sea beet", "c,i", "C", "Cook"],
    ["plant", "rock-samphire", "Rock samphire", "r,c", "U", "Trade"],
    ["plant", "sorrel", "Sorrel", "h,v", "C", "Cook"],
    ["plant", "wild-mint", "Wild mint", "h,f", "C", "Cook"],
    ["plant", "sea-lettuce", "Sea lettuce", "c,i", "C", "Bait"],
    ["plant", "dulse", "Dulse", "c,r", "C", "Dye"],
    ["plant", "bladderwrack", "Bladderwrack", "c,r", "C", "Craft"],
    ["plant", "sea-kale", "Sea kale", "c,i", "U", "Cook"],
    ["plant", "reedmace", "Reedmace", "b,f", "C", "Craft"],
    ["plant", "bog-myrtle", "Bog myrtle", "b,i", "U", "Dye"],
    ["plant", "water-mint", "Water mint", "b,f", "C", "Bait"],
    ["plant", "bilberry", "Bilberry", "v,w", "C", "Dye"],
    ["plant", "hazelnut", "Hazelnut", "v,h", "U", "Cook"],
    ["plant", "wild-garlic", "Wild garlic", "f,v", "C", "Cook"],
    ["plant", "flax", "Flax", "f,a", "U", "Craft"],
    ["plant", "madder", "Madder", "k,a", "R", "Dye"],
    ["plant", "weld", "Weld", "k,f", "U", "Dye"],
    ["plant", "nettle", "Nettle", "q,h", "C", "Craft"],
    ["plant", "wood-sorrel", "Wood sorrel", "q,v", "C", "Cook"],
    ["plant", "juniper", "Juniper", "w,k", "U", "Trade"],
    ["plant", "crowberry", "Crowberry", "w,q", "U", "Dye"],
    ["plant", "woad", "Woad", "a,f", "R", "Dye"],
    ["plant", "sea-aster", "Sea aster", "i,r", "U", "Trade"],
  ];
  const landLegends = Object.freeze({
    'plant-duskflower': {ground:'b', terrain:'bank', hint:'Look for shaded banks outside Brackwater.', native:true},
    'plant-glassbell': {ground:'w', terrain:'snow', hint:'Search the snowy slopes outside Highwatch.', native:true},
    'plant-tidemirror': {ground:'c', terrain:'bank', hint:'Land on Pier Skerry and look just above the line of seaweed left by the tide.', art:'tidemirror'},
    'plant-lantern-sedge': {ground:'b', terrain:'bank', hint:'Look along the sheltered marsh banks outside Brackwater.', art:'lantern-sedge'},
    'fungus-artists-conk': {ground:'q', terrain:'hollow', hint:'Search the damp ground by the sheltered lake.'},
    'fungus-black-trumpet': {ground:'w', terrain:'snow', hint:'Search the cold ground near the Highwatch lake.'},
    'fungus-amber-veils': {ground:'i', terrain:'bank', hint:'Land at Reed Cove and search the banks.', art:'amber-veils'},
    'fungus-cindershelf': {ground:'k', terrain:'rock', hint:'Search stony ground above the Cinderwick cooling channel.', art:'cindershelf'},
  });
  rows.push(
    ['plant','tidemirror','Tidemirror','c','X','Trade'],
    ['plant','lantern-sedge','Lantern sedge','b','X','Trade'],
    ['fungus','amber-veils','Amber veils','i','X','Trade'],
    ['fungus','cindershelf','Cindershelf','k','X','Trade'],
  );
  const rank = {C:0,U:1,R:2,X:3};
  const cropGates={oats:0,clover:15,carrot:30,pear:45,barley:60,silverthorn:75,duskflower:85,glassbell:95};
  const baitTargets={
    'fish-three-spined-stickleback':'fish-crucian-carp','fish-sand-goby':'fish-common-dab',
    'fish-shoal-smelt':'fish-channel-herring','fish-bullhead':'fish-brook-lamprey',
    'fish-brook-lamprey':'fish-bullhead','plant-sea-lettuce':'fish-sand-goby',
    'plant-water-mint':'fish-european-flounder',
  };
  const catalog = new Map(rows.map(([category, key, name, sources, rarity, use, native = false]) => {
    const id = category + '-' + key;
    const grounds = Object.freeze(sources.split(','));
    const regions = Object.freeze([...new Set(grounds.map(source => routes[source].region))]);
    return [id, Object.freeze({ id, key, name, category, grounds, regions, native, use,
      legend:landLegends[id], band:rank[rarity], gate:category==='fish'?[0,20,45][rank[rarity]]:
        native?cropGates[key]:[0,15,45,85][rank[rarity]], baitTarget:baitTargets[id], circle:[1,2,4,7][rank[rarity]],
      habitat:grounds.map(source => routes[source].habitat).join(' / '), art:id })];
  }));
  const entries = Object.freeze([...catalog.values()]);
  const species = id => catalog.get(id);
  const forRegion = (region, category) => entries.filter(row => row.category === category && row.regions.includes(region));
  const land = entries.filter(row => !row.native && row.category !== 'fish');
  const fish = entries.filter(row => row.category === 'fish');
  const specimen = id => 'specimen:' + id;
  const item = key => typeof key === 'string' && key.startsWith('specimen:') ? species(key.slice(9)) : undefined;
  const bound = key => ['Study XP','Mastery'].includes(item(key)?.use);
  function fishingIndex(depth,skill,roll,needs){
    if(depth===2&&skill>=needs.treasure&&roll<.24)return -1;
    if(depth>=1&&skill>=needs.rare&&roll<.2)return 3;
    if(depth>=1&&skill>=needs.good&&roll<.62)return 2;
    return roll<.5?0:1;
  }
  const choose = (pool, draw) => pool[Math.floor(pool.length * draw)];
  function catchForGrade(region, ground, band, legacyIndex, substitute, draw, baitId) {
    const native = forRegion(region, 'fish').filter(row => row.native);
    const local = fish.filter(row => !row.native && row.band === band && row.grounds.includes(ground));
    const baitChoice = band === 0 && local.find(row => row.id === baitId);
    if (baitChoice) return baitChoice;
    if (substitute < .5 && local.length) return choose(local, draw);
    return native[legacyIndex];
  }
  function regionalWater(context,target={},sites=[]){
    if(!context)return null;
    const named=target.fid&&sites.find(site=>site.kind==='fish'&&site.id===target.fid&&
      site.x===context.waterTile[0]&&site.y===context.waterTile[1]);
    if(named?.r===5)return {...context,region:5,habitat:'cinderwick-cooling-inlet'};
    if(context.habitat!=='coast')return context;
    const [x,y]=context.waterTile;
    // The sheltered sea inlet by the Cinderwick quay lies outside the island land mask.
    const dock=typeof Geography==='undefined'?[38,504]:Geography.fromTownSurvey(5,38,504);
    if(Math.hypot(x-dock[0],y-dock[1])<=4)return {...context,region:5,habitat:'cinderwick-cooling-inlet'};
    return context;
  }
  function fishingGround(context, target) {
    if(target.fid==='f1-pier'&&!target.boatWater)return 'p';
    const local = {'pier-skerry':'c','reed-cove':'i','black-sand-islet':'r','offshore-rocks':'d','highwatch-outer-shelf':'d','west-tallyport-shelf':'o'};
    const localGround=local[context.habitat];
    if(localGround)return ['d','o'].includes(localGround)&&context.access!=='boat'?null:localGround;
    if(context.habitat==='cinderwick-cooling-inlet')return 'k';
    if(context.region===1){
      if(context.habitat==='inland')return 'l';
      return context.openSea?'o':'p';
    }
    return context.habitat==='inland'?[null,'p','b','v','f','k','q','w','a'][context.region]:null;
  }
  function quota(context, target, sites) {
    const [x,y]=context.waterTile;
    const waters=sites.filter(site=>site.kind==='fish'&&site.r===context.region);
    const named=waters.find(site=>site.id===target.fid&&site.x===x&&site.y===y);
    if(named)return named.id;
    const ground=fishingGround(context,{});
    const index={p:0,l:1,c:2,o:3,i:2,r:2,d:2}[ground]??0;
    const fid='f'+context.region+'-'+index;
    return waters.find(site=>site.id===fid)?.id;
  }
  const starters = {
    h:['fungus-oyster','fungus-shaggy-inkcap','plant-blackberry','plant-sorrel'],
    c:['fungus-velvet-shank','fungus-turkey-tail','plant-sea-beet','plant-sea-lettuce'],
  };
  function patchSpecies(ground, category, slot, first, roll, draw) {
    const start = first && starters[ground]?.[(category === 'fungus' ? 0 : 2) + slot];
    if (start) return species(start);
    const pool = land.filter(row => row.category === category && row.grounds.includes(ground) && row.band<3);
    if(slot===0&&(ground==='h'||ground==='c'))return choose(pool.filter(row=>row.band===0),draw)||null;
    if (roll >= .99) return null;
    if (ground === 'a' && category === 'fungus' && roll >= .98) return species('fungus-wavy-cap');
    const band = roll < .70 ? 0 : roll < .94 ? 1 : 2;
    const eligible = pool.filter(row => row.band === band && row.id !== 'fungus-wavy-cap');
    if (band === 2 && category === 'fungus') {
      const visions = eligible.filter(row => row.use === 'Vision');
      // Reserve the same opportunity for each species, doubled in Kell.
      const share = (ground === 'q' ? .14 : .07) * (ground === 'a' ? 1.25 : 1);
      if (draw < share * visions.length) return visions[Math.floor(draw / share)];
      const ordinary = eligible.filter(row => row.use !== 'Vision');
      const threshold=share * visions.length;
      return choose(ordinary.length ? ordinary : pool.filter(row=>row.band===0),
        (draw-threshold)/(1-threshold)) || null;
    }
    return choose(eligible.length ? eligible : pool.filter(row => row.band === 0), draw) || null;
  }

  function claimFieldXP(farm,region){
    if(!Number.isInteger(region)||region<1||region>8)return false;
    const window=Math.floor(farm.time/360000);
    const awards=farm.ecologyFieldAwards ||= {};
    if(awards[region]===window)return false;
    awards[region]=window;
    return true;
  }

  return { routes, landLegends, claimFieldXP, regionalWater, entries, species, forRegion, land:Object.freeze(land), fish:Object.freeze(fish),
    specimen, item, bound, fishingIndex, catchForGrade, patchSpecies, fishingGround, quota };
})();
if (typeof module !== 'undefined') module.exports = OutdoorEcology;
