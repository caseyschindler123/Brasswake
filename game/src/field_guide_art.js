// Guide art resolves by catalog identity, including entries with only a report.
const FieldGuideArt = (() => {
  // Species documented in arttools/creature_manifest.json. These use painted game frames.
  const wildlife = new Set([
    'a09', // Harbour Seal
    'a10', // Pelican
    'a11', // Dock Cat
    'a12', // Oystercatcher
    'a13', // Grey Heron
    'a14', // River Otter
    'a15', // Bullfrog
    'a16', // Mallard
    'a18', // Badger
    'a19', // Grey Partridge
    'a20', // Stoat
    'a21', // Hedgehog
    'a22', // Barn Owl
    'a23', // Greylag Goose
    'a24', // Brown Hare
    'a25', // Fire Salamander
    'a26', // Raven
    'a27', // Rock Lizard
    'a28', // Mouflon
    'a29', // Horseshoe Bat
    'a30', // Olm
    'a31', // Cave Cricket
    'a32', // Cave Mole
    'a33', // Arctic Fox
    'a34', // Snow Hare
    'a36', // Ptarmigan
    'a37', // White Pigeon
    'a38', // Peacock
    'a39', // Swan
    'a40', // Stray Terrier
  ]);
  const plates = Object.freeze({
    fishing: Object.freeze({
      'fish.atlantic-sailfish': 'art/fishing/atlantic-sailfish.png',
      'fish.bellwater-tench': 'art/fishing/bellwater-tench.png',
      'fish.yellowfin-tuna': 'art/fishing/yellowfin-tuna.png',
    }),
    creatures: Object.freeze({
      hart: 'art/taming/marsh-hart.webp',
    }),
  });
  // The existing herd adapter selects Tideglass Grey and Cinder Draft by region.
  // Snow elk and Glasshorn use their own released encounter sprites.
  const legacyWildlife = Object.freeze({
    pony: 's4',
    ram: 'a17',
    courser: 's4',
    elk: 'a35',
    glasshorn: 'a6',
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
    if (Object.hasOwn(legacyWildlife, id)) return {sprite: legacyWildlife[id]};
    return wildlife.has(id) ? {sprite: id} : null;
  }

  return {illustration};
})();

if (typeof module !== 'undefined') module.exports = FieldGuideArt;
