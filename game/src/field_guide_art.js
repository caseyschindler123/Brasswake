// Guide art resolves by catalog identity, including entries with only a report.
const FieldGuideArt = (() => {
  // The guide and first-sighting card share the same hand-drawn study.
  // World, stable and mounted art stay with their separate renderers.
  const studies = new Set([
    'b102', 'a2', 'a11', 'a16', 'a14', 'a22', 'a4', 'a15', 'a21',
    'pony', 'hart', 'ram', 'courser', 'elk', 'glasshorn', 'a6', 'a7', 'a28',
    'a09', 'a10', 'a12', 'a13', 'a23', 'a39', 'a19', 'a26', 'a38',
    'a18', 'a20', 'a24', 'a33', 'a34', 'a36', 'a37', 'a40', 'a1',
    'a25', 'a27', 'a29', 'a30', 'a31', 'a32', 'marsh-boar', 'terrace-fox', 'a3',
    'a5', 'b101', 'b103', 'b202', 'b203', 'b204', 'b205', 'b302', 'b303',
    'b403', 'b502', 'b503', 'b504', 'b801',
  ]);
  const plates = Object.freeze({
    fishing: Object.freeze({
      'fish.atlantic-sailfish': 'art/fishing/atlantic-sailfish.png',
      'fish.bellwater-tench': 'art/fishing/bellwater-tench.png',
      'fish.yellowfin-tuna': 'art/fishing/yellowfin-tuna.png',
    }),
  });

  // Each listed ID has its own packed, source-traced guide plate.
  const catalogPlates = Object.freeze({
    fishing: new Set([
      'fish.atlantic-blue-marlin', 'fish.blackfin-tuna', 'fish.common-dolphinfish', 'fish.lamplight-char',
      'fish.north-atlantic-swordfish', 'fish.starwake-sail', 'fish.wahoo',
      'fish.channel-herring', 'fish.sand-goby', 'fish.common-dab', 'fish.shoal-smelt',
      'fish.harbor-sprat', 'fish.dock-perch', 'fish.sea-bass', 'fish.brass-scaled-wrasse',
      'fish.mud-minnow', 'fish.reed-perch', 'fish.marsh-pike', 'fish.ghost-eel',
      'fish.stream-dace', 'fish.golden-rudd', 'fish.fell-trout', 'fish.sun-carp',
      'fish.river-roach', 'fish.ferry-bream', 'fish.great-pike', 'fish.old-whiskers',
      'fish.ash-loach', 'fish.cinder-perch', 'fish.furnace-trout', 'fish.ember-koi',
      'fish.blind-cavefish', 'fish.pale-loach', 'fish.lantern-eel', 'fish.glimmerfin',
      'fish.ice-smelt', 'fish.snow-char', 'fish.frost-salmon', 'fish.glacier-ghostfish',
      'fish.ink-minnow', 'fish.paper-carp', 'fish.scholars-sturgeon', 'fish.the-footnote',
      'fish.three-spined-stickleback', 'fish.tench', 'fish.crucian-carp', 'fish.atlantic-mackerel',
      'fish.blue-whiting', 'fish.porbeagle', 'fish.european-flounder', 'fish.thinlip-mullet',
      'fish.brown-trout', 'fish.bullhead', 'fish.barbel', 'fish.grayling',
      'fish.brook-lamprey', 'fish.copper-pollock', 'fish.ballan-wrasse', 'fish.dragonet',
      'fish.arctic-cisco', 'fish.lake-whitefish', 'fish.lantern-halibut', 'fish.black-scabbardfish',
    ]),
    plants: new Set([
      'fungus.velvet-shank', 'fungus.turkey-tail', 'fungus.oyster', 'fungus.shaggy-inkcap',
      'fungus.chanterelle', 'fungus.hedgehog', 'fungus.lions-mane', 'fungus.hen-of-the-woods',
      'fungus.black-trumpet', 'fungus.morel', 'fungus.liberty-cap', 'fungus.wavy-cap',
      'fungus.wood-blewit', 'fungus.dryads-saddle', 'fungus.birch-polypore', 'fungus.artists-conk',
      'fungus.saffron-milkcap', 'fungus.penny-bun', 'fungus.cauliflower-fungus', 'fungus.scarlet-elfcup',
      'fungus.fairy-ring-champignon', 'fungus.parasol', 'fungus.sulphur-tuft', 'fungus.violet-webcap',
      'plant.sea-beet', 'plant.sea-lettuce', 'plant.oats', 'plant.blackberry',
      'plant.clover', 'plant.carrot', 'plant.pear', 'plant.barley',
      'plant.silverthorn', 'plant.duskflower', 'plant.glassbell', 'plant.rock-samphire',
      'plant.sorrel', 'plant.wild-mint', 'plant.dulse', 'plant.bladderwrack',
      'plant.sea-kale', 'plant.reedmace', 'plant.bog-myrtle', 'plant.water-mint',
      'plant.bilberry', 'plant.hazelnut', 'plant.wild-garlic', 'plant.flax',
      'plant.madder', 'plant.weld', 'plant.nettle', 'plant.wood-sorrel',
      'plant.juniper', 'plant.crowberry', 'plant.woad', 'plant.sea-aster',
    ]),
  });

  function illustration(book, id) {
    if (Object.hasOwn(catalogPlates, book) && catalogPlates[book].has(id)) {
      return {image: `art/field-guide/${id}.webp`};
    }
    const entries = Object.hasOwn(plates, book) ? plates[book] : null;
    if (entries && Object.hasOwn(entries, id)) return {image: entries[id]};
    if (book !== 'creatures') return null;
    const catalog = typeof WildernessSpecies === 'undefined' ? require('./wilderness_species') : WildernessSpecies;
    const key = catalog.canonical(id) || id;
    return studies.has(key) ? {image: `art/creature-sketches/${key}.webp`} : null;
  }

  return {illustration};
})();

if (typeof module !== 'undefined') module.exports = FieldGuideArt;
