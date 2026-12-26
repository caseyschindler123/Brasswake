# mount records

**2026-12-26 · Planned field observation.** The brief close-up uses the existing free coat from region five, facing east with no tack or rider. Use the [field renderer](../../src/character_field.js) at its registered ground origin. Scale both dimensions by 0.9, placing the ground at y 99 in the 280 × 120 study. In the local review at `8f9f5591` the forefoot clears the impression while the nose stays inside the illustration. The existing stride and outfit measurements are unchanged. [Review record](../plans/2026-12-26-field-observations.md)

**Field registration · 22 December 2026.** Compare each W34 free coat, tack and rider at the same phase against the ground grid. Preserve breed markings, near and far contact, saddle, stirrup, grip and bit. Check the separate ground origin and bareback fit on all four farm mounts. See the [field measurements](measurements/mounted-field-fit.md).

[Register and conventions](README.md)

The base bay supplies the common 168 × 152 frame and (84,117) origin. Its [packed gait registration](../../src/artmount.js) records distance per full cycle, bit, rider seat and near/far mask placement. The ten named breed records below inherit that frame. Walk speed follows the regular character run speed and gallop scales it by 1.7 at full pace in [the riding rules](../../src/mounts.js).

## Farm horse artwork

Farm and riding horses share the same painted herd files. Pasture and wild horses use the free coat and distance-driven walk. The stable card, taming screen and published field guide show the free coat. The planned [Living Wilderness guide](../03_ART_STYLE.md#creature-field-studies) uses a separate sketch for each creature. On mounting, render the matching saddled coat with the seated player. Ordinary regional livestock uses its regional mount breed. The pack pony uses Tideglass Grey and the Cinder courser uses Cinder Draft. Keep the retired livestock horse cell empty when repacking the creature atlas. The farm browser suite follows a pony from its visible field frame through taming, its stall and the mounted frame.

**2026-12-24 · Local guide review.** Source reference `f4d3db47` supplies the free coats. Compare the pony’s dappled grey and dark mane with the courser’s chestnut and flaxen mane. The new [guide studies](../../../arttools/creature_sketches.json) retain those markings. The guide uses a square image without tack, rider, seat coordinates or stride. Mounted frames and fit measurements are unchanged.

## Hart, ram, elk and Glasshorn

These animals reuse the world body and its travel phases. The rider uses the existing seated outfit with its directional leg overlap. Register the seat from the resting body's back and use the same ground origin as the unmounted animal. Compare all eight headings through the full distance-driven cycle, including transitions to standing. The [illustrated creature motion plan](../plans/2026-12-05-illustrated-creature-motion.md) tracks local review of this fit.

## Brine Coast Cob

```json
{
 "id": "mount/brine-coast-cob",
 "group": "mount",
 "title": "Brine Coast Cob",
 "spec": {
  "appearance": "compact deep-barreled piebald cob, irregular deep seal-black and warm ivory large patches, thick black-and-cream mane, light feathering at the fetlocks",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "3f9e0efa6810c7160056e64eca64b6fd5a33f284152cce48db6ff792cb547bcc",
  "sourceSHA256": "7e3f589a75ab25346f6e4fc9d89c3b8fab473c4a33191f4d2690a51c6310e10e"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-brine-coast-cob",
   "revision": "7111194e641f9b20"
  }
 ]
}
```

## Cinder Draft

```json
{
 "id": "mount/cinder-draft",
 "group": "mount",
 "title": "Cinder Draft",
 "spec": {
  "appearance": "broad and muscular copper chestnut draught horse, broad ivory blaze, flaxen mane and pale feathered fetlocks",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "1252f2438622fbc0e8ab96bbd0806c6ea61250a55e8051a4775f3e648bc664bf",
  "sourceSHA256": "e69ceb51e9da9cece0efe0e5cebe3205472cbf0f6edf173b9cb6efc80909c481"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-cinder-draft",
   "revision": "5b4a4ae6a4b7e3e3"
  }
 ]
}
```

## Northpass Fjord

```json
{
 "id": "mount/northpass-fjord",
 "group": "mount",
 "title": "Northpass Fjord",
 "spec": {
  "appearance": "stocky golden dun mountain pony with upright two-tone cream and dark upright hogged mane, dark dorsal stripe and striped dark lower legs",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "07d5879938e44e338fbe8a985c0f2b9924e907c4d7f799d66a3bd3517038644b",
  "sourceSHA256": "bdccdca29465cd7789b69d99d9e3a782f0df47b4cb02c74136eb0aaff44f5a11"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-northpass-fjord",
   "revision": "c069ba891aaf48ea"
  }
 ]
}
```

## Lantern Courser

```json
{
 "id": "mount/lantern-palomino",
 "group": "mount",
 "title": "Lantern Courser",
 "spec": {
  "appearance": "fine, leggy golden palomino, long flowing pale ivory mane and tail, small star, fine clean legs",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "81644698bb6f5830a5738a14b0690ae2e5565a57a3f78b7ec45bbe970b06ea8e",
  "sourceSHA256": "82f565cc2eb77cb2c0cc64cdafdcaec7856c3d5ba1cc9cd3a703d2c254c75d67"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-lantern-courser",
   "revision": "fac514316800c5a9"
  }
 ]
}
```

## Tideglass Grey

```json
{
 "id": "mount/tideglass-grey",
 "group": "mount",
 "title": "Tideglass Grey",
 "spec": {
  "appearance": "elegant dapple-grey horse, charcoal dapple rings on silver coat, darker steel mane and legs, white face, substantial curved neck",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "580cc1e2da871450379b491fce616480b330a39d27988bfb609392a38163f954",
  "sourceSHA256": "e95dbc22c46c162e81d62a1169fc8aa146ec5a612f7ec1e32e7dd25b5502b1ed"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-tideglass-grey",
   "revision": "c0d0fa37b196326e"
  }
 ]
}
```

## Fenland Roan

```json
{
 "id": "mount/fenland-roan",
 "group": "mount",
 "title": "Fenland Roan",
 "spec": {
  "appearance": "sturdy blue-roan pony with cool salt-and-pepper torso, black head, ears and legs, shaggy black mane and tail",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "a88935334080c2c343d1f761dc31f9a05bd57b8272f6782cafad38dfd4ef70f7",
  "sourceSHA256": "b20674baf1394e6a8ee2c721c7aafa5f71e0d3c1486ae7ff3e87ea1622f5fa0b"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-fenland-roan",
   "revision": "45f0a755dffcd611"
  }
 ]
}
```

## Redbank Spotted Horse

```json
{
 "id": "mount/redbank-appaloosa",
 "group": "mount",
 "title": "Redbank Spotted Horse",
 "spec": {
  "appearance": "rust-red stock horse, bold ivory blanket across croup with dark rust spots, ginger mane and dark auburn tail",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "c05bf01d9e1b440122ec3fb6ce72f6adebef1dc371ba0476bf7b3dca8caddad3",
  "sourceSHA256": "1a2b7ede3a3bec99ddc7920c2498d2f28c7851643bbd90417cb9f11299efe7a5"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-redbank-spotted-horse",
   "revision": "b76f48278ea4bca2"
  }
 ]
}
```

## Highwatch Destrier

```json
{
 "id": "mount/highwatch-black",
 "group": "mount",
 "title": "Highwatch Destrier",
 "spec": {
  "appearance": "powerful arched-neck jet-black warhorse with blue-black highlights, long wavy black mane, small white forehead star and one rear white sock",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "a49573a3610684082f96d39ab00edead791f174bd10f324095786def6f426215",
  "sourceSHA256": "ac30a2d6d92648988996f11e06ae711fe261901745d47f740bdf58ac67baa659"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-highwatch-destrier",
   "revision": "f957e88ba8252559"
  }
 ]
}
```

## Sunglass Runner

```json
{
 "id": "mount/dune-runner",
 "group": "mount",
 "title": "Sunglass Runner",
 "spec": {
  "appearance": "slender desert horse, delicately dished head, warm sand buckskin coat, charcoal mane and points, fine black tail, light elegant neck",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "012eee28ed99f2a3739ae4e544f026a223081ceead42417afc593762c410472f",
  "sourceSHA256": "a02345c034135d3e231a1d60a7deb95ba53c1f078fef3aba2b4a283d02e52c8d"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-sunglass-runner",
   "revision": "619e289f30043de4"
  }
 ]
}
```

## Orchard Hackney

```json
{
 "id": "mount/orchard-chestnut",
 "group": "mount",
 "title": "Orchard Hackney",
 "spec": {
  "appearance": "refined upright liver-chestnut carriage horse, rich red-brown glossy coat, red mane and tail, broad white blaze and four clean white stockings",
  "sourceFramePx": [
   168,
   152
  ],
  "groundOriginPx": [
   84,
   117
  ],
  "atlasPx": [
   2856,
   3990
  ],
  "versions": [
   "Wild",
   "Saddled"
  ],
  "states": [
   "Idle",
   "Walk",
   "Gallop"
  ],
  "paintedFacings": [
   "S",
   "SE",
   "E",
   "NE",
   "N"
  ],
  "worldFacings": 8,
  "walk": {
   "tilesPerSecond": 3.119,
   "secondsPerCycle": 1.064
  },
  "gallop": {
   "tilesPerSecond": 5.302,
   "secondsPerCycle": 0.5833333333333334
  },
  "hoofContactsPerCycle": 4,
  "supportTolerancePx": 2,
  "packedSHA256": "aff396ed7e343fc12fd9dd4d18841ab1715c927c61ca28deca368ae49baf1bdd",
  "sourceSHA256": "e1711a9a6c072f616775ecad7ee049813bcb1d93d6e9f89223369667e2d73d20"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [],
 "sources": [
  "horseAtlas",
  "breeds",
  "horseMethod"
 ],
 "review": [
  {
   "id": "mounts-orchard-hackney",
   "revision": "68a8f54c076a7c2b"
  }
 ]
}
```
