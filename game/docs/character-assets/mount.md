# mount records

**2026-12-27 · Planned prize tack.** Prize versions of the eight regional horses reuse the fitted W34 saddles, their existing angular poses and the same coat. The quilted panel is wine red with gold leather trim. Apply this finish to the two original tack layers. For the East and West moving Highwatch profiles, the approved sheet includes the saddle. Compare the fully fitted rider on the saddled and bare sheets and tint the visible tack where they differ. Keep the source silhouette, grip, gait phases, ground origins and [mounted field measurements](measurements/mounted-field-fit.md).

**Local review · Prize tack revision 2.** In the built package `6d79de63`, a Brine Coast Cob and Highwatch Destrier kept matching trim dimensions and ground origins across 48 pairs of ordinary and prize rider frames. The check sampled idle, walk and gallop in all eight directions at cycle 0.3. The Highwatch moving profiles initially lost the finish. The matched bare sheet restored it in both directions. In the Tallyport middle stall the wine panel and gold edge remain visible at 390 × 720. From directly ahead the neck obscures nearly all of the saddle while mounted. The existing approvals cover the original unmodified art.

**2026-12-26 · Field observation.** The brief close-up uses the existing free coat from region five, facing east with no tack or rider. Use the [field renderer](../../src/character_field.js) at its registered ground origin. Scale both dimensions by 0.9, placing the ground at y 99 in the 280 × 120 study. In the local review at `8f9f5591` the forefoot clears the impression while the nose stays inside the illustration. The existing stride and outfit measurements are unchanged.

**Field registration · 22 December 2026.** Compare each W34 free coat, tack and rider at the same phase against the ground grid. Preserve breed markings, near and far contact, saddle, stirrup, grip and bit. Check the separate ground origin and bareback fit on all four farm mounts. See the [field measurements](measurements/mounted-field-fit.md).

[Register and conventions](README.md)

The [sprite handbook](SPRITE_PRODUCTION.md#gait-riding-and-water) uses the [field renderer](../../src/character_field.js) for size and the [mount rules](../../src/mounts.js) for travel. The mounted source rows live in [CharacterData](../../src/character_data.js). Read row numbers by species, gait and mode. The composite dimensions refer to the complete drawing before trimming. Resolve ground by heading. Compare the rider with the same actor running at equal zoom.

## Farm horse artwork

Farm and riding horses share the same painted herd files. Pasture and wild horses use the free coat and distance-driven walk. The stable card, taming screen and published field guide show the free coat. The [Living Wilderness guide](../03_ART_STYLE.md#creature-field-studies) uses a separate sketch for each creature. On mounting, render the matching saddled coat with the seated player. Ordinary regional livestock uses its regional mount breed. The pack pony uses Tideglass Grey and the Cinder courser uses Cinder Draft. Keep the retired livestock horse cell empty when repacking the creature atlas. The farm browser suite follows a pony from its visible field frame through taming, its stall and the mounted frame.

**2026-12-24 · Local guide review.** Source reference `f4d3db47` supplies the free coats. Compare the pony’s dappled grey and dark mane with the courser’s chestnut and flaxen mane. The new [guide studies](../../../arttools/creature_sketches.json) retain those markings. The guide uses a square image without tack, rider, seat coordinates or stride. Mounted frames and fit measurements are unchanged.

## Hart, ram, elk and Glasshorn

Use the bareback rider rows for these four species. Match the resting back, leg overlap and ground through turns and transitions. A saddle study in the catalog does not add wearable tack to a bareback rider.

The ten breed review IDs retain their original scope. The [movement release](../RELEASE_HISTORY.md#movement-and-audio) establishes current field scale. Each ID below matches a job in the [bank](character-bank.json). Its field row numbers come from the generated mount table.

## Brine Coast Cob

```json
{
 "id": "mount/brine-coast-cob",
 "group": "mount",
 "title": "Brine Coast Cob",
 "spec": {
  "appearance": "compact deep-barreled piebald cob, irregular deep seal-black and warm ivory large patches, thick black-and-cream mane, light feathering at the fetlocks",
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9000,
   9001,
   9002,
   9003,
   9004,
   9005,
   9006,
   9007,
   9008,
   9009,
   9010,
   9011
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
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
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9012,
   9013,
   9014,
   9015,
   9016,
   9017,
   9018,
   9019,
   9020,
   9021,
   9022,
   9023
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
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
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9024,
   9025,
   9026,
   9027,
   9028,
   9029,
   9030,
   9031,
   9032,
   9033,
   9034,
   9035
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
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
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9036,
   9037,
   9038,
   9039,
   9040,
   9041,
   9042,
   9043,
   9044,
   9045,
   9046,
   9047
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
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
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9048,
   9049,
   9050,
   9051,
   9052,
   9053,
   9054,
   9055,
   9056,
   9057,
   9058,
   9059
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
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
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9060,
   9061,
   9062,
   9063,
   9064,
   9065,
   9066,
   9067,
   9068,
   9069,
   9070,
   9071
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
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
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9072,
   9073,
   9074,
   9075,
   9076,
   9077,
   9078,
   9079,
   9080,
   9081,
   9082,
   9083
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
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
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9084,
   9085,
   9086,
   9087,
   9088,
   9089,
   9090,
   9091,
   9092,
   9093,
   9094,
   9095
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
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
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9096,
   9097,
   9098,
   9099,
   9100,
   9101,
   9102,
   9103,
   9104,
   9105,
   9106,
   9107
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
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
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   9108,
   9109,
   9110,
   9111,
   9112,
   9113,
   9114,
   9115,
   9116,
   9117,
   9118,
   9119
  ],
  "samplesPerCycle": {
   "walk": 32,
   "gallop": 32
  },
  "rider": "saddled"
 },
 "requires": [
  "Hoof contacts and ground travel",
  "Saddle, reins, rider seat and far boot",
  "Wild and saddled compared at the same phase"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
 ],
 "review": [
  {
   "id": "mounts-orchard-hackney",
   "revision": "68a8f54c076a7c2b"
  }
 ]
}
```

## Marsh hart

```json
{
 "id": "mount/marsh-hart",
 "group": "mount",
 "title": "Marsh hart",
 "spec": {
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   4521,
   4522,
   4523,
   4524,
   4525,
   4526,
   4527,
   4528,
   4529,
   4530,
   4531,
   4532
  ],
  "samplesPerCycle": {
   "walk": 8,
   "gallop": 8
  },
  "rider": "bareback"
 },
 "requires": [
  "Bareback registration and ground contact",
  "Rider seat, rein hand where visible and far boot",
  "Free and ridden at matching phase on both bodies"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
 ],
 "review": [],
 "gap": "Field control covers placement. No separate personal approval recorded here for this species."
}
```

## Hill ram

```json
{
 "id": "mount/hill-ram",
 "group": "mount",
 "title": "Hill ram",
 "spec": {
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   4533,
   4534,
   4535,
   4536,
   4537,
   4538,
   4539,
   4540,
   4541,
   4542,
   4543,
   4544
  ],
  "samplesPerCycle": {
   "walk": 8,
   "gallop": 8
  },
  "rider": "bareback"
 },
 "requires": [
  "Bareback registration and ground contact",
  "Rider seat, rein hand where visible and far boot",
  "Free and ridden at matching phase on both bodies"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
 ],
 "review": [],
 "gap": "Field control covers placement. No separate personal approval recorded here for this species."
}
```

## Snow elk

```json
{
 "id": "mount/snow-elk",
 "group": "mount",
 "title": "Snow elk",
 "spec": {
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   4545,
   4546,
   4547,
   4548,
   4549,
   4550,
   4551,
   4552,
   4553,
   4554,
   4555,
   4556
  ],
  "samplesPerCycle": {
   "walk": 4,
   "gallop": 4
  },
  "rider": "bareback"
 },
 "requires": [
  "Bareback registration and ground contact",
  "Rider seat, rein hand where visible and far boot",
  "Free and ridden at matching phase on both bodies"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
 ],
 "review": [],
 "gap": "Field control covers placement. No separate personal approval recorded here for this species."
}
```

## Glasshorn

```json
{
 "id": "mount/glasshorn",
 "group": "mount",
 "title": "Glasshorn",
 "spec": {
  "fieldCompositePx": [
   564,
   516
  ],
  "fieldGridPx": [
   188,
   172
  ],
  "groundOrigin": "Use the mounted field fit table by species and scene heading",
  "worldFacings": 8,
  "fieldRows": [
   4557,
   4558,
   4559,
   4560,
   4561,
   4562,
   4563,
   4564,
   4565,
   4566,
   4567,
   4568
  ],
  "samplesPerCycle": {
   "walk": 4,
   "gallop": 4
  },
  "rider": "bareback"
 },
 "requires": [
  "Bareback registration and ground contact",
  "Rider seat, rein hand where visible and far boot",
  "Free and ridden at matching phase on both bodies"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "fieldMounts"
 ],
 "review": [],
 "gap": "Field control covers placement. No separate personal approval recorded here for this species."
}
```
