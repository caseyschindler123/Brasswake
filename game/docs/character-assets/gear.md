# gear records

[Spellbook, Glass Orb, shield and weapon attachment · equipped field measurements](measurements/equipped-field-poses.md)

[Register and conventions](README.md) · [Current doll, clothing, grip and icon procedure](SPRITE_PRODUCTION.md#people-and-equipment)

Use the [study checklist](W34_CHECKLIST.md) for the exact view and source behind each task. The [field renderer](../../src/character_field.js) shares base cuts for activities and fishing. Verify the final material, trim, headwear and grip on the [composed doll](../../src/character_portrait.js) and in motion. The [marked mantle](renderer-revisions.md) overrides the visible cloak. Keep the full habit concept separate.

**Planned forge variants.** Reuse the reviewed leather jerkin for coats and the travelling robe for scholar’s robes. Spellbooks and glass orbs retain off-hand attachments 24 and 23. Rapiers and halberds use weapon variants 29 and 31. Keep the measured palms, silhouettes, icons and poses above. Check [fixed offer identities](../../qa/rules/boundaries.test.cjs) and inspect a worn example against its shop preview. No new paint or fitting coordinates are required for these variants.

## Hoe

```json
{
 "id": "gear/farm-hoe",
 "group": "gear",
 "title": "Hoe",
 "spec": {"runtimeId": "farm-hoe", "slot": "weapon", "attachment": "right", "actions": "Held stance and working the soil"},
 "requires": ["Inventory icon", "Frontal equipped fit", "Directional held fit", "Soil contact motion"],
 "fits": [],
 "sources": ["w34Jobs"],
 "review": [],
 "gap": "Study views 2157, 4309 and 6119–6122 cover the icon, grip and movement. Individual soil contact measurements and personal review remain unlinked."
}
```

## Shepherd’s crook

```json
{
 "id": "gear/taming-crook",
 "group": "gear",
 "title": "Shepherd’s crook",
 "spec": {"runtimeId": "taming-crook", "slot": "weapon", "attachment": "right", "actions": "Held stance while offering food"},
 "requires": ["Inventory icon", "Frontal equipped fit", "Directional held fit"],
 "fits": [],
 "sources": ["w34Jobs"],
 "review": [],
 "gap": "Study views 2160, 4319 and 6127–6130 cover the icon, grip and movement. Individual grip measurements and personal review remain unlinked."
}
```

## Watchman’s Arming Sword

[grip-arming](measurements/grip-arming.md)

```json
{
 "id": "gear/arming",
 "group": "gear",
 "title": "Watchman’s Arming Sword",
 "spec": {
  "attachment": "right",
  "actions": "Check the relevant equipped movement",
  "design": "Watchman’s Arming Sword",
  "lengthCm": 96,
  "bladeCm": 77,
  "sourceArtPixels": [
   26,
   139
  ],
  "designNotes": "A square blue-steel guard and russet grip mark the city watch.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    1224,
    996,
    408,
    1022,
    1278,
    1023,
    408,
    1007
   ]
  },
  "runtimeId": "w28",
  "studyGrip": [
   0.5,
   0.901
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.49242424242424243,
    0.901
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-arming.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-watchmans-arming-sword",
   "revision": "d99ee3538ca691a6"
  },
  {
   "id": "equipment:arming-walk",
   "revision": "e51ef57b75b3b394"
  },
  {
   "id": "equipment:arming-run",
   "revision": "40a2ef7368f0c975"
  },
  {
   "id": "equipment:arming-slash",
   "revision": "ded5678a297ec592"
  },
  {
   "id": "equipment:arming-thrust",
   "revision": "16aa1ecde23e98f1"
  },
  {
   "id": "outfit-fit:weapons-watchmans-arming-sword",
   "revision": "a9cb01822a0f48ae"
  }
 ]
}
```

## Chain Shirt

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [bank-mail](measurements/bank-mail.md) · [pose-man-mail-run](measurements/pose-man-mail-run.md) · [pose-man-mail-walk](measurements/pose-man-mail-walk.md) · [pose-woman-mail-run](measurements/pose-woman-mail-run.md) · [pose-woman-mail-walk](measurements/pose-woman-mail-walk.md)

```json
{
 "id": "gear/armor-chain",
 "group": "gear",
 "title": "Chain Shirt",
 "spec": {
  "gameName": "Chain Shirt",
  "attachment": "full outfit",
  "surfaces": "metal and cloth, skin, fixed belt",
  "world": "full painted family",
  "paperDoll": "fitted frontal outfit",
  "actions": "all body states",
  "outfit": "mail",
  "socketKey": "mail"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/bank-mail.md",
  "measurements/pose-man-mail-run.md",
  "measurements/pose-man-mail-walk.md",
  "measurements/pose-woman-mail-run.md",
  "measurements/pose-woman-mail-walk.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "outfitBanks",
  "pose-man-mail-run",
  "pose-man-mail-walk",
  "pose-woman-mail-run",
  "pose-woman-mail-walk",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-chain-shirt",
   "revision": "63eab1b37eceb855"
  }
 ]
}
```

## Knight’s Plate

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [bank-knight](measurements/bank-knight.md)

```json
{
 "id": "gear/armor-knight",
 "group": "gear",
 "title": "Knight’s Plate",
 "spec": {
  "gameName": "Knight’s Plate",
  "attachment": "full outfit",
  "surfaces": "metal, skin, fixed decorated trim",
  "world": "full painted family",
  "paperDoll": "fitted frontal outfit",
  "actions": "all body states",
  "outfit": "knight",
  "fittedAlias": "armor-knights-plate",
  "socketKey": "knight"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/bank-knight.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "outfitBanks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-knight-s-plate",
   "revision": "e0063634112e156e"
  }
 ]
}
```

## Leather Jerkin

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [bank-leather](measurements/bank-leather.md)

```json
{
 "id": "gear/armor-leather",
 "group": "gear",
 "title": "Leather Jerkin",
 "spec": {
  "gameName": "Leather Jerkin",
  "attachment": "full outfit",
  "surfaces": "leather and cloth, skin, fixed buckles",
  "world": "full painted family",
  "paperDoll": "fitted frontal outfit",
  "actions": "all body states",
  "outfit": "leather",
  "socketKey": "leather"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/bank-leather.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "outfitBanks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-leather-jerkin",
   "revision": "63c37a955ff2c377"
  }
 ]
}
```

## Plate Cuirass

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [bank-plate](measurements/bank-plate.md) · [pose-man-plate-slash](measurements/pose-man-plate-slash.md) · [pose-man-plate-thrust](measurements/pose-man-plate-thrust.md) · [pose-man-plate-run](measurements/pose-man-plate-run.md) · [pose-man-plate-walk](measurements/pose-man-plate-walk.md) · [pose-woman-plate-slash](measurements/pose-woman-plate-slash.md) · [pose-woman-plate-thrust](measurements/pose-woman-plate-thrust.md) · [pose-woman-plate-run](measurements/pose-woman-plate-run.md) · [pose-woman-plate-walk](measurements/pose-woman-plate-walk.md)

```json
{
 "id": "gear/armor-plate",
 "group": "gear",
 "title": "Plate Cuirass",
 "spec": {
  "gameName": "Plate Cuirass",
  "attachment": "full outfit",
  "surfaces": "metal, skin, fixed trim and belt",
  "world": "full painted family",
  "paperDoll": "fitted frontal outfit",
  "actions": "all body states",
  "outfit": "plate",
  "socketKey": "plate"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/bank-plate.md",
  "measurements/pose-man-plate-slash.md",
  "measurements/pose-man-plate-thrust.md",
  "measurements/pose-man-plate-run.md",
  "measurements/pose-man-plate-walk.md",
  "measurements/pose-woman-plate-slash.md",
  "measurements/pose-woman-plate-thrust.md",
  "measurements/pose-woman-plate-run.md",
  "measurements/pose-woman-plate-walk.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "outfitBanks",
  "pose-man-plate-slash",
  "pose-man-plate-thrust",
  "pose-man-plate-run",
  "pose-man-plate-walk",
  "pose-woman-plate-slash",
  "pose-woman-plate-thrust",
  "pose-woman-plate-run",
  "pose-woman-plate-walk",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-plate-cuirass",
   "revision": "c770a5a62f988d64"
  }
 ]
}
```

## Travelling Robe

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [bank-robe](measurements/bank-robe.md) · [pose-man-robe-run](measurements/pose-man-robe-run.md) · [pose-man-robe-walk](measurements/pose-man-robe-walk.md) · [pose-woman-robe-run](measurements/pose-woman-robe-run.md) · [pose-woman-robe-walk](measurements/pose-woman-robe-walk.md)

```json
{
 "id": "gear/armor-robe",
 "group": "gear",
 "title": "Travelling Robe",
 "spec": {
  "gameName": "Travelling Robe",
  "attachment": "full outfit",
  "surfaces": "cloth, skin, fixed belt and footwear",
  "world": "full painted family",
  "paperDoll": "fitted frontal outfit",
  "actions": "all body states",
  "outfit": "robe",
  "socketKey": "robe"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/bank-robe.md",
  "measurements/pose-man-robe-run.md",
  "measurements/pose-man-robe-walk.md",
  "measurements/pose-woman-robe-run.md",
  "measurements/pose-woman-robe-walk.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "outfitBanks",
  "pose-man-robe-run",
  "pose-man-robe-walk",
  "pose-woman-robe-run",
  "pose-woman-robe-walk",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-split-robe",
   "revision": "ee8fe5ff2b09cfeb"
  }
 ]
}
```

## Tunic

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [bank-tunic](measurements/bank-tunic.md)

```json
{
 "id": "gear/armor-tunic",
 "group": "gear",
 "title": "Tunic",
 "spec": {
  "gameName": "Tunic",
  "attachment": "full outfit",
  "surfaces": "cloth, skin, fixed belt and footwear",
  "world": "full painted family",
  "paperDoll": "fitted frontal outfit",
  "actions": "all body states",
  "outfit": "tunic",
  "socketKey": "tunic"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/bank-tunic.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "outfitBanks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-tunic",
   "revision": "994c9e8e6949f01f"
  }
 ]
}
```

## Leaf Amulet

```json
{
 "id": "gear/charm-leaf",
 "group": "gear",
 "title": "Leaf Amulet",
 "spec": {
  "gameName": "Leaf Amulet",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "neck",
  "packedRectPx": [
   1161,
   629,
   104,
   205
  ],
  "nominalLengthMetres": 0.18
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/charm-leaf",
   "revision": "2395dc89be0e5bfd"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Moon Amulet

```json
{
 "id": "gear/charm-moon",
 "group": "gear",
 "title": "Moon Amulet",
 "spec": {
  "gameName": "Moon Amulet",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "neck",
  "packedRectPx": [
   2,
   838,
   132,
   205
  ],
  "nominalLengthMetres": 0.18
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/charm-moon",
   "revision": "d29fa736b9cc91ce"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Star Amulet

```json
{
 "id": "gear/charm-star",
 "group": "gear",
 "title": "Star Amulet",
 "spec": {
  "gameName": "Star Amulet",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "neck",
  "packedRectPx": [
   1000,
   629,
   157,
   205
  ],
  "nominalLengthMetres": 0.18
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/charm-star",
   "revision": "21adf7d0f85c3f34"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Sun Amulet

```json
{
 "id": "gear/charm-sun",
 "group": "gear",
 "title": "Sun Amulet",
 "spec": {
  "gameName": "Sun Amulet",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "neck",
  "packedRectPx": [
   838,
   629,
   158,
   205
  ],
  "nominalLengthMetres": 0.18
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/charm-sun",
   "revision": "31b94116aa5ca262"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Royal Cloak

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/cloak-royal",
 "group": "gear",
 "title": "Royal Cloak",
 "spec": {
  "gameName": "Royal Cloak",
  "attachment": "cloak",
  "surfaces": "cloth or leather, fixed trim",
  "world": "fitted cloak",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "cloak-royal"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-cloaks",
   "revision": "030f45a1153c719d"
  },
  {
   "id": "asset:gear/cloak-royal",
   "revision": "4fa29764c9d8917d"
  }
 ]
}
```

## Silk Cloak

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/cloak-silk",
 "group": "gear",
 "title": "Silk Cloak",
 "spec": {
  "gameName": "Silk Cloak",
  "attachment": "cloak",
  "surfaces": "cloth or leather, fixed trim",
  "world": "fitted cloak",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "cloak-silk"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-cloaks",
   "revision": "030f45a1153c719d"
  },
  {
   "id": "asset:gear/cloak-silk",
   "revision": "3c442448076f6705"
  }
 ]
}
```

## Travelling Cloak

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/cloak-travelling",
 "group": "gear",
 "title": "Travelling Cloak",
 "spec": {
  "gameName": "Travelling Cloak",
  "attachment": "cloak",
  "surfaces": "cloth or leather, fixed trim",
  "world": "fitted cloak",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "cloak-travelling"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-cloaks",
   "revision": "030f45a1153c719d"
  },
  {
   "id": "asset:gear/cloak-travelling",
   "revision": "7979c2b75dee4df2"
  }
 ]
}
```

## Wool Cloak

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/cloak-wool",
 "group": "gear",
 "title": "Wool Cloak",
 "spec": {
  "gameName": "Wool Cloak",
  "attachment": "cloak",
  "surfaces": "cloth or leather, fixed trim",
  "world": "fitted cloak",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "cloak-wool"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-cloaks",
   "revision": "030f45a1153c719d"
  },
  {
   "id": "asset:gear/cloak-wool",
   "revision": "306dd2621fb84618"
  }
 ]
}
```

## Coyle’s Anchor Belt

```json
{
 "id": "gear/dojo-1",
 "group": "gear",
 "title": "Coyle’s Anchor Belt",
 "spec": {
  "gameName": "Coyle’s Anchor Belt",
  "attachment": "waist",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "waist",
  "packedRectPx": [
   553,
   838,
   205,
   122
  ],
  "nominalLengthMetres": 0.35
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-dojo-accessory",
   "revision": "eaf9321d450f0773"
  },
  {
   "id": "asset:gear/dojo-1",
   "revision": "699f16e4c8ce4f69"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Reed-Woven Wraps

```json
{
 "id": "gear/dojo-2",
 "group": "gear",
 "title": "Reed-Woven Wraps",
 "spec": {
  "gameName": "Reed-Woven Wraps",
  "attachment": "left wrist",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "wrist",
  "packedRectPx": [
   762,
   838,
   205,
   132
  ],
  "nominalLengthMetres": 0.16
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-dojo-accessory",
   "revision": "eaf9321d450f0773"
  },
  {
   "id": "asset:gear/dojo-2",
   "revision": "6a4cc0b5acb9d905"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## The Counting Ring

```json
{
 "id": "gear/dojo-3",
 "group": "gear",
 "title": "The Counting Ring",
 "spec": {
  "gameName": "The Counting Ring",
  "attachment": "left hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "ring",
  "packedRectPx": [
   971,
   838,
   205,
   137
  ],
  "nominalLengthMetres": 0.05
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-dojo-accessory",
   "revision": "eaf9321d450f0773"
  },
  {
   "id": "asset:gear/dojo-3",
   "revision": "2ed5a478f6349282"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Harrow’s Red Sash

```json
{
 "id": "gear/dojo-4",
 "group": "gear",
 "title": "Harrow’s Red Sash",
 "spec": {
  "gameName": "Harrow’s Red Sash",
  "attachment": "waist",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "waist",
  "packedRectPx": [
   2,
   1047,
   164,
   205
  ],
  "nominalLengthMetres": 0.37
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-dojo-accessory",
   "revision": "eaf9321d450f0773"
  },
  {
   "id": "asset:gear/dojo-4",
   "revision": "bfc15145728381f1"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Corrigan’s Gauntlets

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/dojo-5",
 "group": "gear",
 "title": "Corrigan’s Gauntlets",
 "spec": {
  "gameName": "Corrigan’s Gauntlets",
  "attachment": "hands",
  "surfaces": "equipment material, fixed trim",
  "world": "fitted hands",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "dojo-5"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/worn-hand-foot-rows.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-dojo-accessory",
   "revision": "eaf9321d450f0773"
  },
  {
   "id": "asset:gear/dojo-5",
   "revision": "d19968bdac16228d"
  }
 ]
}
```

## Dunn’s Blue Crystal

```json
{
 "id": "gear/dojo-6",
 "group": "gear",
 "title": "Dunn’s Blue Crystal",
 "spec": {
  "gameName": "Dunn’s Blue Crystal",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "neck",
  "packedRectPx": [
   379,
   1047,
   83,
   205
  ],
  "nominalLengthMetres": 0.14
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-dojo-accessory",
   "revision": "eaf9321d450f0773"
  },
  {
   "id": "asset:gear/dojo-6",
   "revision": "173360763da17cf2"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## The Snowflake Clasp

```json
{
 "id": "gear/dojo-7",
 "group": "gear",
 "title": "The Snowflake Clasp",
 "spec": {
  "gameName": "The Snowflake Clasp",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "pin",
  "packedRectPx": [
   466,
   1047,
   205,
   162
  ],
  "nominalLengthMetres": 0.07
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-dojo-accessory",
   "revision": "eaf9321d450f0773"
  },
  {
   "id": "asset:gear/dojo-7",
   "revision": "577b978b1c4194c5"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Gale’s Laurel

[fit-dojo-8](measurements/fit-dojo-8.md)

```json
{
 "id": "gear/dojo-8",
 "group": "gear",
 "title": "Gale’s Laurel",
 "spec": {
  "gameName": "Gale’s Laurel",
  "attachment": "head",
  "surfaces": "item surface, fixed details",
  "world": "Five fitted world projections mapped across eight headings. Check the separate frontal doll.",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "hairState": "Free under open headwear"
 },
 "requires": [
  "Bare, loose and compressed hair",
  "Seat, brim, temples and far-side edge",
  "Paper doll, both quarters, sides and rear through walk/run"
 ],
 "fits": [
  "measurements/fit-dojo-8.md"
 ],
 "sources": [
  "gear",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "headwear-gale-s-laurel",
   "revision": "00170a11d158ffc6"
  }
 ]
}
```

## Orchard Falchion

[grip-falchion](measurements/grip-falchion.md)

```json
{
 "id": "gear/falchion",
 "group": "gear",
 "title": "Orchard Falchion",
 "spec": {
  "attachment": "right",
  "actions": "Check the relevant equipped movement",
  "design": "Orchard Falchion",
  "lengthCm": 84,
  "bladeCm": 0,
  "sourceArtPixels": [
   20,
   122
  ],
  "designNotes": "A broad single-edged blade and ochre, brass-pinned grip.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    1731,
    1372,
    714,
    1385,
    1748,
    1386,
    722,
    1375
   ]
  },
  "runtimeId": "w30",
  "studyGrip": [
   0.48,
   0.8988
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.45689655172413796,
    0.8988
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-falchion.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-orchard-falchion",
   "revision": "0a53312285e45f93"
  },
  {
   "id": "equipment:falchion-walk",
   "revision": "3a573b3ec0916e0a"
  },
  {
   "id": "equipment:falchion-run",
   "revision": "d5dfe0714bba1c46"
  },
  {
   "id": "equipment:falchion-slash",
   "revision": "a9d314dca9b72fbe"
  },
  {
   "id": "equipment:falchion-thrust",
   "revision": "48eca98ab6764b6b"
  },
  {
   "id": "outfit-fit:weapons-orchard-falchion",
   "revision": "f0ceb6090c5ece05"
  }
 ]
}
```

## Gilded Sabatons

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/feet-gilded",
 "group": "gear",
 "title": "Gilded Sabatons",
 "spec": {
  "gameName": "Gilded Sabatons",
  "attachment": "feet",
  "surfaces": "equipment material, fixed trim",
  "world": "fitted feet",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "feet-gilded"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/worn-hand-foot-rows.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-boots-and-footwear",
   "revision": "8c0e9a8d0cefc592"
  },
  {
   "id": "asset:gear/feet-gilded",
   "revision": "da35ef5c023069b0"
  }
 ]
}
```

## Leather Boots

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/feet-leather",
 "group": "gear",
 "title": "Leather Boots",
 "spec": {
  "gameName": "Leather Boots",
  "attachment": "feet",
  "surfaces": "equipment material, fixed trim",
  "world": "fitted feet",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "feet-leather"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-boots-and-footwear",
   "revision": "8c0e9a8d0cefc592"
  },
  {
   "id": "asset:gear/feet-leather",
   "revision": "9432acd9810a5f9c"
  }
 ]
}
```

## Riding Boots

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/feet-riding",
 "group": "gear",
 "title": "Riding Boots",
 "spec": {
  "gameName": "Riding Boots",
  "attachment": "feet",
  "surfaces": "equipment material, fixed trim",
  "world": "fitted feet",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "feet-riding"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-boots-and-footwear",
   "revision": "8c0e9a8d0cefc592"
  },
  {
   "id": "asset:gear/feet-riding",
   "revision": "680fa38aa4962d6f"
  }
 ]
}
```

## Steel Sabatons

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/feet-steel",
 "group": "gear",
 "title": "Steel Sabatons",
 "spec": {
  "gameName": "Steel Sabatons",
  "attachment": "feet",
  "surfaces": "equipment material, fixed trim",
  "world": "fitted feet",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "feet-steel"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/worn-hand-foot-rows.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-boots-and-footwear",
   "revision": "8c0e9a8d0cefc592"
  },
  {
   "id": "asset:gear/feet-steel",
   "revision": "be780b9b992494d4"
  }
 ]
}
```

## Beacon Halberd

[grip-halberd](measurements/grip-halberd.md)

```json
{
 "id": "gear/halberd",
 "group": "gear",
 "title": "Beacon Halberd",
 "spec": {
  "attachment": "pole",
  "actions": "Check the relevant equipped movement",
  "design": "Beacon Halberd",
  "lengthCm": 218,
  "bladeCm": 0,
  "sourceArtPixels": [
   29,
   200
  ],
  "designNotes": "A crescent and a hook flank the beacon-shaped point.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    739,
    679,
    488,
    687,
    756,
    685,
    490,
    678
   ]
  },
  "runtimeId": "w31",
  "studyGrip": [
   0.5521,
   0.6513761467889908
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5490196078431373,
    0.6082
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-halberd.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-beacon-halberd",
   "revision": "3fc6f28f26be4aa7"
  },
  {
   "id": "equipment:halberd-walk",
   "revision": "43305994948124f5"
  },
  {
   "id": "equipment:halberd-run",
   "revision": "c14a318439a1f440"
  },
  {
   "id": "outfit-fit:weapons-beacon-halberd",
   "revision": "86acce099d732098"
  }
 ]
}
```

## Gilded Gauntlets

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/hands-gilded",
 "group": "gear",
 "title": "Gilded Gauntlets",
 "spec": {
  "gameName": "Gilded Gauntlets",
  "attachment": "hands",
  "surfaces": "equipment material, fixed trim",
  "world": "fitted hands",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "hands-gilded"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/worn-hand-foot-rows.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-gloves-and-gauntlets",
   "revision": "a9835c609bef74be"
  },
  {
   "id": "asset:gear/hands-gilded",
   "revision": "1f3c57c4fd918d4f"
  }
 ]
}
```

## Leather Gloves

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/hands-leather",
 "group": "gear",
 "title": "Leather Gloves",
 "spec": {
  "gameName": "Leather Gloves",
  "attachment": "hands",
  "surfaces": "equipment material, fixed trim",
  "world": "fitted hands",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "hands-leather"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-gloves-and-gauntlets",
   "revision": "a9835c609bef74be"
  },
  {
   "id": "asset:gear/hands-leather",
   "revision": "7a9d8349ca5e55f3"
  }
 ]
}
```

## Plated Gauntlets

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/hands-plated",
 "group": "gear",
 "title": "Plated Gauntlets",
 "spec": {
  "gameName": "Plated Gauntlets",
  "attachment": "hands",
  "surfaces": "equipment material, fixed trim",
  "world": "fitted hands",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "hands-plated"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/worn-hand-foot-rows.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-gloves-and-gauntlets",
   "revision": "a9835c609bef74be"
  },
  {
   "id": "asset:gear/hands-plated",
   "revision": "c6705846f9b52eae"
  }
 ]
}
```

## Thief’s Gloves

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/hands-thief",
 "group": "gear",
 "title": "Thief’s Gloves",
 "spec": {
  "gameName": "Thief’s Gloves",
  "attachment": "hands",
  "surfaces": "equipment material, fixed trim",
  "world": "fitted hands",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "hands-thief"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "wardrobe-gloves-and-gauntlets",
   "revision": "a9835c609bef74be"
  },
  {
   "id": "asset:gear/hands-thief",
   "revision": "72467021b3e46066"
  }
 ]
}
```

## Leather Cap

[fit-cap](measurements/fit-cap.md) · [Preferred ear-covering silhouette and fit checks](pilots/leather-cap.md)

```json
{
 "id": "gear/head-0",
 "group": "gear",
 "title": "Leather Cap",
 "spec": {
  "gameName": "Leather Cap",
  "attachment": "head",
  "surfaces": "item surface, fixed details",
  "world": "Five fitted world projections mapped across eight headings. Check the separate frontal doll.",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "historicalFitScope": "Use the historical dark man's frontal paper-doll cap. Casey selected its broader, ear-covering silhouette and rejected the cut-away band. Other projections have separate fit evidence.",
  "fitPilot": "pilots/leather-cap.md",
  "hairState": "Compressed under enclosing headwear"
 },
 "requires": [
  "Bare, loose and compressed hair",
  "Seat, brim, temples and far-side edge",
  "The band covers the ears with enough room to keep their contours inside the cap. Check the outer rims against the worn silhouette for the applicable profile and projection.",
  "Paper doll, both quarters, sides and rear through walk/run"
 ],
 "fits": [
  "measurements/fit-cap.md"
 ],
 "sources": [
  "gear",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "asset:gear/head-0",
   "revision": "6bff9c286cc18226"
  }
 ]
}
```

## Mail Coif

[fit-head-1](measurements/fit-head-1.md) · [Worn coif drape and contact](measurements/mail-coif-shoulder-fit.md)

```json
{
 "id": "gear/head-1",
 "group": "gear",
 "title": "Mail Coif",
 "spec": {
  "gameName": "Mail Coif",
  "attachment": "head",
  "surfaces": "item surface, fixed details",
  "world": "Five fitted world projections mapped across eight headings. Check the separate frontal doll.",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "hairState": "Compressed under enclosing headwear"
 },
 "requires": [
  "Bare, loose and compressed hair",
  "Seat, brim, temples and far-side edge",
  "Paper doll, both quarters, sides and rear through walk/run"
 ],
 "fits": [
  "measurements/fit-head-1.md",
  "measurements/mail-coif-shoulder-fit.md"
 ],
 "sources": [
  "gear",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "headwear-mail-coif",
   "revision": "0c025569b76e9044"
  }
 ]
}
```

## Steel Helm

[fit-helm](measurements/fit-helm.md)

```json
{
 "id": "gear/head-2",
 "group": "gear",
 "title": "Steel Helm",
 "spec": {
  "gameName": "Steel Helm",
  "attachment": "head",
  "surfaces": "item surface, fixed details",
  "world": "Five fitted world projections mapped across eight headings. Check the separate frontal doll.",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "historicalFitScope": "Casey accepted the profile fit on the six heads; shoulder clearance in locomotion was a separate correction.",
  "hairState": "Compressed under enclosing headwear"
 },
 "requires": [
  "Bare, loose and compressed hair",
  "Seat, brim, temples and far-side edge",
  "Paper doll, both quarters, sides and rear through walk/run"
 ],
 "fits": [
  "measurements/fit-helm.md"
 ],
 "sources": [
  "gear",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "asset:gear/head-2",
   "revision": "132780377b49db6d"
  }
 ]
}
```

## Cloth Hood

[fit-head-3](measurements/fit-head-3.md) · [Restore and rear-quarter exception](pilots/framework-audit-2026-12-01.md)

```json
{
 "id": "gear/head-3",
 "group": "gear",
 "title": "Cloth Hood",
 "spec": {
  "gameName": "Cloth Hood",
  "attachment": "head",
  "surfaces": "item surface, fixed details",
  "world": "Five fitted world projections mapped across eight headings. Check the separate frontal doll.",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "fitScope": "Restore the archived front and front-quarter far-cheek lining behind the face, with the outer hood in front. Retain the side and straight-back registration. For rear quarter preserve the upper hood and fit the lower folds to the shoulder. Check both mirrored rear headings through walk and run. The revised drape requires its own review.",
  "hairState": "Compressed under enclosing headwear"
 },
 "requires": [
  "Bare, loose and compressed hair",
  "Seat, brim, temples and far-side edge",
  "Paper doll, both quarters, sides and rear through walk/run"
 ],
 "fits": [
  "measurements/fit-head-3.md",
  "measurements/cloth-hood-shoulder-fit.md"
 ],
 "sources": [
  "gear",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "headwear-cloth-hood",
   "revision": "307d34ab8bcf7d0e"
  }
 ]
}
```

## Wizard’s Hat

[fit-wizard](measurements/fit-wizard.md)

```json
{
 "id": "gear/head-4",
 "group": "gear",
 "title": "Wizard’s Hat",
 "spec": {
  "gameName": "Wizard’s Hat",
  "attachment": "head",
  "surfaces": "item surface, fixed details",
  "world": "Five fitted world projections mapped across eight headings. Check the separate frontal doll.",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "historicalFitScope": "Casey accepted the lowered hat on all six characters across the reviewed angles.",
  "hairState": "Compressed under enclosing headwear"
 },
 "requires": [
  "Bare, loose and compressed hair",
  "Seat, brim, temples and far-side edge",
  "Paper doll, both quarters, sides and rear through walk/run"
 ],
 "fits": [
  "measurements/fit-wizard.md"
 ],
 "sources": [
  "gear",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "asset:gear/head-4",
   "revision": "5eaa281b5201c6d9"
  }
 ]
}
```

## Silver Circlet

[fit-head-5](measurements/fit-head-5.md)

```json
{
 "id": "gear/head-5",
 "group": "gear",
 "title": "Silver Circlet",
 "spec": {
  "gameName": "Silver Circlet",
  "attachment": "head",
  "surfaces": "item surface, fixed details",
  "world": "Five fitted world projections mapped across eight headings. Check the separate frontal doll.",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "hairState": "Free under open headwear"
 },
 "requires": [
  "Bare, loose and compressed hair",
  "Seat, brim, temples and far-side edge",
  "Paper doll, both quarters, sides and rear through walk/run"
 ],
 "fits": [
  "measurements/fit-head-5.md"
 ],
 "sources": [
  "gear",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "headwear-silver-circlet",
   "revision": "d8878dee723bcb49"
  }
 ]
}
```

## Spellbook

```json
{
 "id": "gear/off-book",
 "group": "gear",
 "title": "Spellbook",
 "spec": {
  "gameName": "Spellbook",
  "attachment": "left palm or both palms while reading",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "Closed carry under the arm. The reading pose uses open pages.",
  "actions": "carry and reading/casting",
  "packedKind": "book",
  "packedRectPx": [
   344,
   838,
   205,
   144
  ],
  "nominalLengthMetres": 0.31,
  "closedCoverMetres": 0.32
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/off-book",
   "revision": "6f6850218111cf0f"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Glass Orb

[Frontal plate cradle](measurements/frontal-equipped-grip.md#plate-glass-orb)

```json
{
 "id": "gear/off-orb",
 "group": "gear",
 "title": "Glass Orb",
 "spec": {
  "gameName": "Glass Orb",
  "attachment": "left palm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "Cradled at its own socket.",
  "actions": "carry and cast",
  "packedKind": "orb",
  "packedRectPx": [
   138,
   838,
   202,
   205
  ],
  "nominalLengthMetres": 0.22
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/off-orb",
   "revision": "d6925c284bdeeed9"
  }
 ],
 "gap": "The new frontal Plate composition awaits review. Individual worn fits across the other outfits and action views remain open."
}
```

## Lantern Court Rapier

[grip-rapier](measurements/grip-rapier.md)

```json
{
 "id": "gear/rapier",
 "group": "gear",
 "title": "Lantern Court Rapier",
 "spec": {
  "attachment": "right",
  "actions": "Check the relevant equipped movement",
  "design": "Lantern Court Rapier",
  "lengthCm": 112,
  "bladeCm": 93,
  "sourceArtPixels": [
   20,
   162
  ],
  "designNotes": "An open brass finger guard sets off a slender silver blade.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    722,
    692,
    359,
    700,
    734,
    702,
    360,
    690
   ]
  },
  "runtimeId": "w29",
  "studyGrip": [
   0.5,
   0.895
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.4883720930232558,
    0.895
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-rapier.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-lantern-court-rapier",
   "revision": "9379e7156ce1d062"
  },
  {
   "id": "equipment:rapier-walk",
   "revision": "6bd77352de72ec6f"
  },
  {
   "id": "equipment:rapier-run",
   "revision": "25427038417ca084"
  },
  {
   "id": "equipment:rapier-slash",
   "revision": "8ce20789559440ab"
  },
  {
   "id": "equipment:rapier-thrust",
   "revision": "f9dce916128b5c35"
  },
  {
   "id": "outfit-fit:weapons-lantern-court-rapier",
   "revision": "2f8f76e0b8dcef6f"
  }
 ]
}
```

## Examiner's Monocle

```json
{
 "id": "gear/relic-u_b1",
 "group": "gear",
 "title": "Examiner's Monocle",
 "spec": {
  "gameName": "Examiner's Monocle",
  "attachment": "face",
  "surfaces": "item surface, fixed details",
  "world": "Face-visible headings only. The front quarters share a mirrored canonical projection.",
  "paperDoll": "Registered eye piece from the fitted identity.",
  "actions": "visible when equipped",
  "packedKind": "monocle",
  "packedRectPx": [
   884,
   1047,
   203,
   205
  ],
  "nominalLengthMetres": 0.055,
  "fittedLayer": "monocle"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "headwear-examiner-s-monocle",
   "revision": "54e5ad132bcf38d4"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Wraithbane Ring

```json
{
 "id": "gear/relic-u_b2",
 "group": "gear",
 "title": "Wraithbane Ring",
 "spec": {
  "gameName": "Wraithbane Ring",
  "attachment": "left hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "ring",
  "packedRectPx": [
   2,
   1256,
   205,
   127
  ],
  "nominalLengthMetres": 0.04
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_b2",
   "revision": "84bb1bca3af82559"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Hydra-Tooth Charm

```json
{
 "id": "gear/relic-u_b3",
 "group": "gear",
 "title": "Hydra-Tooth Charm",
 "spec": {
  "gameName": "Hydra-Tooth Charm",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "neck",
  "packedRectPx": [
   211,
   1256,
   108,
   205
  ],
  "nominalLengthMetres": 0.14
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_b3",
   "revision": "011ec714aae6e7ae"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Kraken-Hide Cloak

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/relic-u_b4",
 "group": "gear",
 "title": "Kraken-Hide Cloak",
 "spec": {
  "gameName": "Kraken-Hide Cloak",
  "attachment": "cloak",
  "surfaces": "cloth or leather, fixed trim",
  "world": "fitted cloak",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "relic-u_b4"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_b4",
   "revision": "f0c56b3fbff9bbb7"
  }
 ]
}
```

## Warden's Mainspring

```json
{
 "id": "gear/relic-u_b5",
 "group": "gear",
 "title": "Warden's Mainspring",
 "spec": {
  "gameName": "Warden's Mainspring",
  "attachment": "hip",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "hip",
  "packedRectPx": [
   482,
   1256,
   97,
   205
  ],
  "nominalLengthMetres": 0.12
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_b5",
   "revision": "25d0b95fe97ca1fc"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## The Lich's Phylactery

```json
{
 "id": "gear/relic-u_b6",
 "group": "gear",
 "title": "The Lich's Phylactery",
 "spec": {
  "gameName": "The Lich's Phylactery",
  "attachment": "left hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "ring",
  "packedRectPx": [
   583,
   1256,
   205,
   186
  ],
  "nominalLengthMetres": 0.05
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_b6",
   "revision": "caa2e79c92f75315"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Sphinx-Feather Quill

```json
{
 "id": "gear/relic-u_b7",
 "group": "gear",
 "title": "Sphinx-Feather Quill",
 "spec": {
  "gameName": "Sphinx-Feather Quill",
  "attachment": "inventory",
  "surfaces": "icon finish",
  "world": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "paperDoll": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "actions": "visible when equipped",
  "packedKind": "icon",
  "packedRectPx": [
   792,
   1256,
   184,
   205
  ]
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  }
 ],
 "gap": "No independent worn fit exists for this icon entry."
}
```

## The Council's Seal

```json
{
 "id": "gear/relic-u_b8",
 "group": "gear",
 "title": "The Council's Seal",
 "spec": {
  "gameName": "The Council's Seal",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "pin",
  "packedRectPx": [
   980,
   1256,
   205,
   202
  ],
  "nominalLengthMetres": 0.13
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_b8",
   "revision": "850bc5f459de706a"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Tidewater Quill

```json
{
 "id": "gear/relic-u_r1",
 "group": "gear",
 "title": "Tidewater Quill",
 "spec": {
  "gameName": "Tidewater Quill",
  "attachment": "inventory",
  "surfaces": "icon finish",
  "world": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "paperDoll": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "actions": "visible when equipped",
  "packedKind": "icon",
  "packedRectPx": [
   2,
   1465,
   189,
   205
  ]
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  }
 ],
 "gap": "No independent worn fit exists for this icon entry."
}
```

## Fenlight Charm

```json
{
 "id": "gear/relic-u_r2",
 "group": "gear",
 "title": "Fenlight Charm",
 "spec": {
  "gameName": "Fenlight Charm",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "neck",
  "packedRectPx": [
   195,
   1465,
   107,
   205
  ],
  "nominalLengthMetres": 0.13
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_r2",
   "revision": "8b3be97da1902d0b"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Shepherd's Ring

```json
{
 "id": "gear/relic-u_r3",
 "group": "gear",
 "title": "Shepherd's Ring",
 "spec": {
  "gameName": "Shepherd's Ring",
  "attachment": "left hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "ring",
  "packedRectPx": [
   306,
   1465,
   205,
   123
  ],
  "nominalLengthMetres": 0.05
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_r3",
   "revision": "e2d948ea426609b7"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Roadwarden's Mantle

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/relic-u_r4",
 "group": "gear",
 "title": "Roadwarden's Mantle",
 "spec": {
  "gameName": "Roadwarden's Mantle",
  "attachment": "cloak",
  "surfaces": "cloth or leather, fixed trim",
  "world": "fitted cloak",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "relic-u_r4"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_r4",
   "revision": "61632436b8da6ece"
  }
 ]
}
```

## Tome of True Measures

```json
{
 "id": "gear/relic-u_r5",
 "group": "gear",
 "title": "Tome of True Measures",
 "spec": {
  "gameName": "Tome of True Measures",
  "attachment": "inventory",
  "surfaces": "icon finish",
  "world": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "paperDoll": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "actions": "visible when equipped",
  "packedKind": "icon",
  "packedRectPx": [
   693,
   1465,
   187,
   205
  ],
  "sharedUse": "Its cover painting also supplies the stowed book at 0.32 metres."
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  }
 ],
 "gap": "No independent worn fit exists for this icon entry."
}
```

## Kell Key Ring

```json
{
 "id": "gear/relic-u_r6",
 "group": "gear",
 "title": "Kell Key Ring",
 "spec": {
  "gameName": "Kell Key Ring",
  "attachment": "hip",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "hip",
  "packedRectPx": [
   884,
   1465,
   158,
   205
  ],
  "nominalLengthMetres": 0.16
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_r6",
   "revision": "c6e26e133e077b6c"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Spire-Glass Lens

```json
{
 "id": "gear/relic-u_r7",
 "group": "gear",
 "title": "Spire-Glass Lens",
 "spec": {
  "gameName": "Spire-Glass Lens",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "neck",
  "packedRectPx": [
   1046,
   1465,
   205,
   198
  ],
  "nominalLengthMetres": 0.13
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_r7",
   "revision": "1bc69265cdc272e6"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Scrivener's Mantle

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/relic-u_r8",
 "group": "gear",
 "title": "Scrivener's Mantle",
 "spec": {
  "gameName": "Scrivener's Mantle",
  "attachment": "cloak",
  "surfaces": "cloth or leather, fixed trim",
  "world": "fitted cloak",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "relic-u_r8"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_r8",
   "revision": "8c02910f9693b9dd"
  }
 ]
}
```

## Barnacled Inkwell

```json
{
 "id": "gear/relic-u_w1",
 "group": "gear",
 "title": "Barnacled Inkwell",
 "spec": {
  "gameName": "Barnacled Inkwell",
  "attachment": "inventory",
  "surfaces": "icon finish",
  "world": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "paperDoll": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "actions": "visible when equipped",
  "packedKind": "icon",
  "packedRectPx": [
   172,
   1674,
   188,
   205
  ]
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  }
 ],
 "gap": "No independent worn fit exists for this icon entry."
}
```

## Bog-Iron Signet

```json
{
 "id": "gear/relic-u_w2",
 "group": "gear",
 "title": "Bog-Iron Signet",
 "spec": {
  "gameName": "Bog-Iron Signet",
  "attachment": "left hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "ring",
  "packedRectPx": [
   364,
   1674,
   205,
   193
  ],
  "nominalLengthMetres": 0.05
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_w2",
   "revision": "4ff0d35cd87b3afc"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Tallowlight Candle

```json
{
 "id": "gear/relic-u_w3",
 "group": "gear",
 "title": "Tallowlight Candle",
 "spec": {
  "gameName": "Tallowlight Candle",
  "attachment": "inventory",
  "surfaces": "icon finish",
  "world": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "paperDoll": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "actions": "visible when equipped",
  "packedKind": "icon",
  "packedRectPx": [
   573,
   1674,
   131,
   205
  ]
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  }
 ],
 "gap": "No independent worn fit exists for this icon entry."
}
```

## Waystone Quill

```json
{
 "id": "gear/relic-u_w4",
 "group": "gear",
 "title": "Waystone Quill",
 "spec": {
  "gameName": "Waystone Quill",
  "attachment": "inventory",
  "surfaces": "icon finish",
  "world": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "paperDoll": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "actions": "visible when equipped",
  "packedKind": "icon",
  "packedRectPx": [
   708,
   1674,
   183,
   205
  ]
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  }
 ],
 "gap": "No independent worn fit exists for this icon entry."
}
```

## Cinderglass Lens

```json
{
 "id": "gear/relic-u_w5",
 "group": "gear",
 "title": "Cinderglass Lens",
 "spec": {
  "gameName": "Cinderglass Lens",
  "attachment": "collar",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "neck",
  "packedRectPx": [
   895,
   1674,
   205,
   195
  ],
  "nominalLengthMetres": 0.13
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_w5",
   "revision": "17296cfc1db56275"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Gravedust Tome

```json
{
 "id": "gear/relic-u_w6",
 "group": "gear",
 "title": "Gravedust Tome",
 "spec": {
  "gameName": "Gravedust Tome",
  "attachment": "inventory",
  "surfaces": "icon finish",
  "world": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "paperDoll": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "actions": "visible when equipped",
  "packedKind": "icon",
  "packedRectPx": [
   2,
   1883,
   204,
   205
  ]
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  }
 ],
 "gap": "No independent worn fit exists for this icon entry."
}
```

## Stormcaller's Cloak

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md)

```json
{
 "id": "gear/relic-u_w7",
 "group": "gear",
 "title": "Stormcaller's Cloak",
 "spec": {
  "gameName": "Stormcaller's Cloak",
  "attachment": "cloak",
  "surfaces": "cloth or leather, fixed trim",
  "world": "fitted cloak",
  "paperDoll": "fitted frontal slot",
  "actions": "all body states",
  "socketKey": "relic-u_w7"
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md"
 ],
 "sources": [
  "gear",
  "manSockets",
  "womanSockets"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  },
  {
   "id": "asset:gear/relic-u_w7",
   "revision": "0dfd5e8717346773"
  }
 ]
}
```

## Quill of the First Scribe

```json
{
 "id": "gear/relic-u_w8",
 "group": "gear",
 "title": "Quill of the First Scribe",
 "spec": {
  "gameName": "Quill of the First Scribe",
  "attachment": "inventory",
  "surfaces": "icon finish",
  "world": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "paperDoll": "This catalog entry supplies an icon. Check the resolved equipment slot for any separately worn design.",
  "actions": "visible when equipped",
  "packedKind": "icon",
  "packedRectPx": [
   406,
   1883,
   191,
   205
  ]
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "wardrobe-relic-accessories",
   "revision": "d76b972e31492bfe"
  }
 ],
 "gap": "No independent worn fit exists for this icon entry."
}
```

## Emerald Ring

```json
{
 "id": "gear/ring-emerald",
 "group": "gear",
 "title": "Emerald Ring",
 "spec": {
  "gameName": "Emerald Ring",
  "attachment": "left hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "ring",
  "packedRectPx": [
   420,
   629,
   205,
   155
  ],
  "nominalLengthMetres": 0.04
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/ring-emerald",
   "revision": "c8d499e4be233796"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Garnet Ring

```json
{
 "id": "gear/ring-garnet",
 "group": "gear",
 "title": "Garnet Ring",
 "spec": {
  "gameName": "Garnet Ring",
  "attachment": "left hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "ring",
  "packedRectPx": [
   2,
   629,
   205,
   155
  ],
  "nominalLengthMetres": 0.04
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/ring-garnet",
   "revision": "7451c260b115b2a4"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Moonstone Ring

```json
{
 "id": "gear/ring-moonstone",
 "group": "gear",
 "title": "Moonstone Ring",
 "spec": {
  "gameName": "Moonstone Ring",
  "attachment": "left hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "ring",
  "packedRectPx": [
   629,
   629,
   205,
   152
  ],
  "nominalLengthMetres": 0.04
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/ring-moonstone",
   "revision": "95cbb3fc9a225b54"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Sapphire Ring

```json
{
 "id": "gear/ring-sapphire",
 "group": "gear",
 "title": "Sapphire Ring",
 "spec": {
  "gameName": "Sapphire Ring",
  "attachment": "left hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "visible when equipped",
  "packedKind": "ring",
  "packedRectPx": [
   211,
   629,
   205,
   155
  ],
  "nominalLengthMetres": 0.04
 },
 "requires": [
  "Inventory and paper doll",
  "Worn views and applicable motions",
  "Dye and material boundaries"
 ],
 "fits": [],
 "sources": [
  "gear",
  "packedGear"
 ],
 "review": [
  {
   "id": "asset:gear/ring-sapphire",
   "revision": "552ded94544ff058"
  }
 ],
 "gap": "Packed dimensions and attachment family are recorded. An individual worn fit across applicable views has not been linked here."
}
```

## Fluted Iron Shield

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [shield-pose](measurements/shield-pose.md) · [sword-grip](measurements/sword-grip.md) · [crossings](measurements/crossings.md)

```json
{
 "id": "gear/shield-iron",
 "group": "gear",
 "title": "Fluted Iron Shield",
 "spec": {
  "gameName": "Iron Shield",
  "attachment": "left forearm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, block and stow",
  "design": "Fluted Iron Shield",
  "lengthCm": 44,
  "sourceArtPixels": [
   63,
   64
  ],
  "normalizedGrip": [
   0.5,
   0.45
  ],
  "socketKey": "shield-iron",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    17789,
    13227,
    3030,
    13296,
    17742,
    13173,
    3065,
    13349
   ]
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/shield-pose.md",
  "measurements/sword-grip.md",
  "measurements/crossings.md"
 ],
 "sources": [
  "gear",
  "directional",
  "manSockets",
  "womanSockets",
  "directionChecks"
 ],
 "review": [
  {
   "id": "shields-iron-shield",
   "revision": "70f3052e177e13cf"
  },
  {
   "id": "shields-sword-and-shield-overlap",
   "revision": "a51f106f31945c7c"
  },
  {
   "id": "equipment:shield-iron-walk",
   "revision": "df9d262fa7a4d611"
  },
  {
   "id": "equipment:shield-iron-run",
   "revision": "f8205c1b18602407"
  }
 ]
}
```

## Beacon Kite Shield

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [shield-pose](measurements/shield-pose.md) · [sword-grip](measurements/sword-grip.md) · [crossings](measurements/crossings.md)

```json
{
 "id": "gear/shield-kite",
 "group": "gear",
 "title": "Beacon Kite Shield",
 "spec": {
  "gameName": "Kite Shield",
  "attachment": "left forearm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, block and stow",
  "design": "Beacon Kite Shield",
  "lengthCm": 87,
  "sourceArtPixels": [
   71,
   126
  ],
  "normalizedGrip": [
   0.5,
   0.45
  ],
  "socketKey": "shield-kite",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    9094,
    6814,
    1205,
    6773,
    8998,
    6727,
    1219,
    6843
   ]
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/shield-pose.md",
  "measurements/sword-grip.md",
  "measurements/crossings.md"
 ],
 "sources": [
  "gear",
  "directional",
  "manSockets",
  "womanSockets",
  "directionChecks"
 ],
 "review": [
  {
   "id": "shields-kite-shield",
   "revision": "163aa9086a982d41"
  },
  {
   "id": "shields-sword-and-shield-overlap",
   "revision": "a51f106f31945c7c"
  },
  {
   "id": "equipment:shield-kite-walk",
   "revision": "3fe64a7c5be6fe89"
  },
  {
   "id": "equipment:shield-kite-run",
   "revision": "1f8e6fa18524ae41"
  }
 ]
}
```

## Red Tower Shield

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [shield-pose](measurements/shield-pose.md) · [sword-grip](measurements/sword-grip.md) · [crossings](measurements/crossings.md)

```json
{
 "id": "gear/shield-tower",
 "group": "gear",
 "title": "Red Tower Shield",
 "spec": {
  "gameName": "Tower Shield",
  "attachment": "left forearm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, block and stow",
  "design": "Red Tower Shield",
  "lengthCm": 112,
  "sourceArtPixels": [
   88,
   162
  ],
  "normalizedGrip": [
   0.5,
   0.45
  ],
  "socketKey": "shield-tower",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    12031,
    8641,
    1317,
    8668,
    12033,
    8641,
    1316,
    8666
   ]
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/shield-pose.md",
  "measurements/sword-grip.md",
  "measurements/crossings.md"
 ],
 "sources": [
  "gear",
  "directional",
  "manSockets",
  "womanSockets",
  "directionChecks"
 ],
 "review": [
  {
   "id": "shields-red-tower-shield",
   "revision": "e73b7cd649f53745"
  },
  {
   "id": "shields-sword-and-shield-overlap",
   "revision": "a51f106f31945c7c"
  },
  {
   "id": "equipment:shield-tower-walk",
   "revision": "ef1d059c2a55cfcc"
  },
  {
   "id": "equipment:shield-tower-run",
   "revision": "5c5fe3aecd40211b"
  }
 ]
}
```

## Tidewood Round Shield

[man-sockets](measurements/man-sockets.md) · [woman-sockets](measurements/woman-sockets.md) · [shield-pose](measurements/shield-pose.md) · [sword-grip](measurements/sword-grip.md) · [crossings](measurements/crossings.md)

```json
{
 "id": "gear/shield-wooden",
 "group": "gear",
 "title": "Tidewood Round Shield",
 "spec": {
  "gameName": "Wooden Shield",
  "attachment": "left forearm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, block and stow",
  "design": "Tidewood Round Shield",
  "lengthCm": 60,
  "sourceArtPixels": [
   84,
   87
  ],
  "normalizedGrip": [
   0.5,
   0.45
  ],
  "socketKey": "shield-wooden",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    17304,
    12721,
    2111,
    12733,
    17289,
    12706,
    2161,
    12773
   ]
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/man-sockets.md",
  "measurements/woman-sockets.md",
  "measurements/shield-pose.md",
  "measurements/sword-grip.md",
  "measurements/crossings.md"
 ],
 "sources": [
  "gear",
  "directional",
  "manSockets",
  "womanSockets",
  "directionChecks"
 ],
 "review": [
  {
   "id": "shields-wooden-shield",
   "revision": "baa2f9df8ce6e99f"
  },
  {
   "id": "shields-sword-and-shield-overlap",
   "revision": "a51f106f31945c7c"
  },
  {
   "id": "equipment:shield-wooden-walk",
   "revision": "5cbb9fad6262546d"
  },
  {
   "id": "equipment:shield-wooden-run",
   "revision": "aeaf083d625b1eea"
  }
 ]
}
```

## Tidegate Short Sword

[grip-w0](measurements/grip-w0.md) · [shield-pose](measurements/shield-pose.md) · [sword-grip](measurements/sword-grip.md) · [crossings](measurements/crossings.md)

```json
{
 "id": "gear/w0",
 "group": "gear",
 "title": "Tidegate Short Sword",
 "spec": {
  "gameName": "Short Sword",
  "attachment": "right palm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, one-hand swing, thrust or cast",
  "design": "Tidegate Short Sword",
  "lengthCm": 61,
  "bladeCm": 45,
  "sourceArtPixels": [
   23,
   88
  ],
  "designNotes": "A broad leaf-shaped blade, bronze wheel pommel and navy grip.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    2436,
    1878,
    784,
    1904,
    2467,
    1902,
    782,
    1875
   ]
  },
  "runtimeId": "w0",
  "studyGrip": [
   0.5,
   0.8689
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5,
    0.8689
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w0.md",
  "measurements/shield-pose.md",
  "measurements/sword-grip.md",
  "measurements/crossings.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-tidegate-short-sword",
   "revision": "def3e9fd9863ed30"
  },
  {
   "id": "shields-sword-and-shield-overlap",
   "revision": "a51f106f31945c7c"
  },
  {
   "id": "equipment:w0-walk",
   "revision": "5a15c28c67ea30d6"
  },
  {
   "id": "equipment:w0-run",
   "revision": "df64ffa74dcff27f"
  },
  {
   "id": "equipment:w0-slash",
   "revision": "9cfe8bc8b663c4b8"
  },
  {
   "id": "equipment:w0-thrust",
   "revision": "ec00081f54b5ab9a"
  },
  {
   "id": "outfit-fit:weapons-tidegate-short-sword",
   "revision": "6f34a4959a450e55"
  }
 ]
}
```

## Bellwarden Longsword

[grip-w1](measurements/grip-w1.md) · [shield-pose](measurements/shield-pose.md) · [sword-grip](measurements/sword-grip.md) · [crossings](measurements/crossings.md)

```json
{
 "id": "gear/w1",
 "group": "gear",
 "title": "Bellwarden Longsword",
 "spec": {
  "gameName": "Longsword",
  "attachment": "right palm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, one-hand swing, thrust or cast",
  "design": "Bellwarden Longsword",
  "lengthCm": 122,
  "bladeCm": 98,
  "sourceArtPixels": [
   32,
   177
  ],
  "designNotes": "A pale tapered blade with downturned brass quillons and a dark grip.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    1052,
    825,
    396,
    849,
    1092,
    848,
    393,
    824
   ]
  },
  "runtimeId": "w1",
  "studyGrip": [
   0.5,
   0.9016
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.49206349206349204,
    0.9016
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w1.md",
  "measurements/shield-pose.md",
  "measurements/sword-grip.md",
  "measurements/crossings.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-bellwarden-longsword",
   "revision": "04288f6ed56f78b3"
  },
  {
   "id": "shields-sword-and-shield-overlap",
   "revision": "a51f106f31945c7c"
  },
  {
   "id": "equipment:w1-walk",
   "revision": "9778de41f02d4814"
  },
  {
   "id": "equipment:w1-run",
   "revision": "fdea560e7460520f"
  },
  {
   "id": "equipment:w1-slash",
   "revision": "e89139484b070e26"
  },
  {
   "id": "equipment:w1-thrust",
   "revision": "5ec873aa7214c4bd"
  },
  {
   "id": "outfit-fit:weapons-bellwarden-longsword",
   "revision": "edc832f955b6835f"
  }
 ]
}
```

## Prism Sounding Staff

[grip-w10](measurements/grip-w10.md)

```json
{
 "id": "gear/w10",
 "group": "gear",
 "title": "Prism Sounding Staff",
 "spec": {
  "gameName": "Crystal Staff",
  "attachment": "both palms",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, two-hand swing/thrust or cast",
  "design": "Prism Sounding Staff",
  "lengthCm": 171,
  "bladeCm": 0,
  "sourceArtPixels": [
   18,
   200
  ],
  "designNotes": "Brass calipers cradle a smoky violet crystal.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    911,
    731,
    650,
    735,
    966,
    735,
    650,
    732
   ]
  },
  "runtimeId": "w10",
  "studyGrip": [
   0.5,
   0.5555555555555556
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5,
    0.5005
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w10.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-prism-sounding-staff",
   "revision": "30065347865ab1f1"
  },
  {
   "id": "equipment:w10-walk",
   "revision": "3f85981f1b603f7b"
  },
  {
   "id": "equipment:w10-run",
   "revision": "a07b56d97fe322dc"
  },
  {
   "id": "outfit-fit:weapons-prism-sounding-staff",
   "revision": "97b7f5ae2717ab16"
  }
 ]
}
```

## Whitecap Bone Staff

[grip-w11](measurements/grip-w11.md)

```json
{
 "id": "gear/w11",
 "group": "gear",
 "title": "Whitecap Bone Staff",
 "spec": {
  "gameName": "Bone Staff",
  "attachment": "both palms",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, two-hand swing/thrust or cast",
  "design": "Whitecap Bone Staff",
  "lengthCm": 162,
  "bladeCm": 0,
  "sourceArtPixels": [
   26,
   200
  ],
  "designNotes": "An ivory crescent over a driftwood shaft.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    1053,
    912,
    680,
    919,
    1069,
    921,
    664,
    911
   ]
  },
  "runtimeId": "w11",
  "studyGrip": [
   0.496,
   0.5308641975308642
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5,
    0.4728
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w11.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-whitecap-bone-staff",
   "revision": "85874cd05d4ed462"
  },
  {
   "id": "equipment:w11-walk",
   "revision": "b58f96edd4892a64"
  },
  {
   "id": "equipment:w11-run",
   "revision": "26de6ee480c1afe8"
  },
  {
   "id": "outfit-fit:weapons-whitecap-bone-staff",
   "revision": "7fcc5796f86e45f7"
  }
 ]
}
```

## Furnace Iron Staff

[grip-w12](measurements/grip-w12.md)

```json
{
 "id": "gear/w12",
 "group": "gear",
 "title": "Furnace Iron Staff",
 "spec": {
  "gameName": "Iron Staff",
  "attachment": "both palms",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, two-hand swing/thrust or cast",
  "design": "Furnace Iron Staff",
  "lengthCm": 169,
  "bladeCm": 0,
  "sourceArtPixels": [
   15,
   200
  ],
  "designNotes": "A tiny amber lantern warms the black iron silhouette.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    803,
    840,
    700,
    851,
    918,
    851,
    700,
    769
   ]
  },
  "runtimeId": "w12",
  "studyGrip": [
   0.4936,
   0.5502958579881656
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5,
    0.4946
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w12.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-furnace-iron-staff",
   "revision": "60b13acf9e02374c"
  },
  {
   "id": "equipment:w12-walk",
   "revision": "ba6eee30d418745a"
  },
  {
   "id": "equipment:w12-run",
   "revision": "4363e2ed49d4db7b"
  },
  {
   "id": "outfit-fit:weapons-furnace-iron-staff",
   "revision": "db43f7de17b50f1b"
  }
 ]
}
```

## Starling Wand

[grip-w13](measurements/grip-w13.md)

```json
{
 "id": "gear/w13",
 "group": "gear",
 "title": "Starling Wand",
 "spec": {
  "gameName": "Wand",
  "attachment": "right palm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, one-hand swing, thrust or cast",
  "design": "Starling Wand",
  "lengthCm": 34,
  "bladeCm": 0,
  "sourceArtPixels": [
   5,
   62
  ],
  "designNotes": "Rosewood, a silver spiral and a midnight-blue bead.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    1505,
    1562,
    1476,
    1563,
    1516,
    1560,
    1480,
    1558
   ]
  },
  "runtimeId": "w13",
  "studyGrip": [
   0.5,
   0.79
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5277777777777778,
    0.79
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w13.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-starling-wand",
   "revision": "cf20af0ea761f221"
  },
  {
   "id": "equipment:w13-walk",
   "revision": "9972af7fa91b1edb"
  },
  {
   "id": "equipment:w13-run",
   "revision": "0e465fcd1e2d8895"
  },
  {
   "id": "outfit-fit:weapons-starling-wand",
   "revision": "be46f36ce7c6d794"
  }
 ]
}
```

## Saltglass Dagger

[grip-w14](measurements/grip-w14.md)

```json
{
 "id": "gear/w14",
 "group": "gear",
 "title": "Saltglass Dagger",
 "spec": {
  "gameName": "Dagger",
  "attachment": "right palm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, one-hand swing, thrust or cast",
  "design": "Saltglass Dagger",
  "lengthCm": 35,
  "bladeCm": 0,
  "sourceArtPixels": [
   18,
   62
  ],
  "designNotes": "Sea-green leather beneath a small, pale-metal crossguard.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    2679,
    2164,
    1166,
    2192,
    2704,
    2188,
    1162,
    2166
   ]
  },
  "runtimeId": "w14",
  "studyGrip": [
   0.4918,
   0.81
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5,
    0.81
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w14.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-saltglass-dagger",
   "revision": "28c785c47b695227"
  },
  {
   "id": "equipment:w14-walk",
   "revision": "76d43f6b3c76d4f0"
  },
  {
   "id": "equipment:w14-run",
   "revision": "c691c8723808dc3e"
  },
  {
   "id": "equipment:w14-slash",
   "revision": "9efacd606fa3368e"
  },
  {
   "id": "equipment:w14-thrust",
   "revision": "a6cf64c4de877e2e"
  },
  {
   "id": "outfit-fit:weapons-saltglass-dagger",
   "revision": "e1407dfe9ea47c7e"
  }
 ]
}
```

## Keelhook Cutlass

[grip-w15](measurements/grip-w15.md)

```json
{
 "id": "gear/w15",
 "group": "gear",
 "title": "Keelhook Cutlass",
 "spec": {
  "gameName": "Curved Blade",
  "attachment": "right palm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, one-hand swing, thrust or cast",
  "design": "Keelhook Cutlass",
  "lengthCm": 75,
  "bladeCm": 0,
  "sourceArtPixels": [
   19,
   109
  ],
  "designNotes": "A tide-worn blue blade with a warm copper knuckle bow.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    2032,
    1642,
    724,
    1663,
    2055,
    1662,
    740,
    1646
   ]
  },
  "runtimeId": "w15",
  "studyGrip": [
   0.48,
   0.8933
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.4672131147540984,
    0.8933
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w15.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-keelhook-cutlass",
   "revision": "6be70c87ebbcd029"
  },
  {
   "id": "equipment:w15-walk",
   "revision": "28b5029f96dad837"
  },
  {
   "id": "equipment:w15-run",
   "revision": "19220fb24b857e39"
  },
  {
   "id": "equipment:w15-slash",
   "revision": "d7173be228509d92"
  },
  {
   "id": "equipment:w15-thrust",
   "revision": "7b747a3d65dd290c"
  },
  {
   "id": "outfit-fit:weapons-keelhook-cutlass",
   "revision": "b1bb101bfb1e3f4d"
  }
 ]
}
```

## Redfin Throwing Knives

[grip-w16](measurements/grip-w16.md)

```json
{
 "id": "gear/w16",
 "group": "gear",
 "title": "Redfin Throwing Knives",
 "spec": {
  "gameName": "Throwing Knives",
  "attachment": "right palm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, one-hand swing, thrust or cast",
  "design": "Redfin Throwing Knives",
  "lengthCm": 24,
  "bladeCm": 0,
  "sourceArtPixels": [
   14,
   62
  ],
  "designNotes": "A matched set with red-wrapped grips and ring pommels. One shown.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    3339,
    2633,
    1534,
    2653,
    3361,
    2647,
    1532,
    2631
   ]
  },
  "runtimeId": "w16",
  "studyGrip": [
   0.4787,
   0.79
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.48936170212765956,
    0.79
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w16.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-redfin-throwing-knives",
   "revision": "1704275313b4db9c"
  },
  {
   "id": "equipment:w16-walk",
   "revision": "a0aab541d6419c2c"
  },
  {
   "id": "equipment:w16-run",
   "revision": "e3892b34916daf29"
  },
  {
   "id": "outfit-fit:weapons-redfin-throwing-knives",
   "revision": "6a3a15bb7b6b4667"
  }
 ]
}
```

## Breakwater Greatsword

[grip-w2](measurements/grip-w2.md)

```json
{
 "id": "gear/w2",
 "group": "gear",
 "title": "Breakwater Greatsword",
 "spec": {
  "gameName": "Greatsword",
  "attachment": "both palms",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, two-hand swing and thrust",
  "design": "Breakwater Greatsword",
  "lengthCm": 154,
  "bladeCm": 116,
  "sourceArtPixels": [
   38,
   200
  ],
  "designNotes": "Dark indigo binding and twin crescent lugs frame the long blade.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    902,
    725,
    366,
    742,
    934,
    743,
    366,
    724
   ]
  },
  "runtimeId": "w2",
  "studyGrip": [
   0.5,
   0.97
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.49242424242424243,
    0.7857
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w2.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-breakwater-greatsword",
   "revision": "8f4bd9be5daa8885"
  },
  {
   "id": "equipment:w2-walk",
   "revision": "5091280a877b3ab3"
  },
  {
   "id": "equipment:w2-run",
   "revision": "a26aeac49bfbecbf"
  },
  {
   "id": "outfit-fit:weapons-breakwater-greatsword",
   "revision": "16fc370b7cc08400"
  }
 ]
}
```

## Reedbank Short Bow

[grip-w25](measurements/grip-w25.md)

```json
{
 "id": "gear/w25",
 "group": "gear",
 "title": "Reedbank Short Bow",
 "spec": {
  "gameName": "Short Bow",
  "attachment": "left bow grip and right draw hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, draw, release and recovery",
  "design": "Reedbank Short Bow",
  "lengthCm": 121,
  "bladeCm": 0,
  "sourceArtPixels": [
   40,
   175
  ],
  "designNotes": "A recurved golden-ash stave with a dark central wrap.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    632,
    827,
    877,
    827,
    633,
    849,
    910,
    843
   ]
  },
  "runtimeId": "w25",
  "studyGrip": [
   0.266,
   0.5
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.2765957446808511,
    0.5
   ],
   "anatomicalHand": "left",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w25.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-reedbank-short-bow",
   "revision": "ba00efcc376e6d88"
  },
  {
   "id": "equipment:w25-walk",
   "revision": "f3f2e4ea0dfe4c95"
  },
  {
   "id": "equipment:w25-run",
   "revision": "7d3d17f13985d2b1"
  },
  {
   "id": "outfit-fit:weapons-reedbank-short-bow",
   "revision": "24e61982a6297573"
  }
 ]
}
```

## Northwind Longbow

[grip-w26](measurements/grip-w26.md)

```json
{
 "id": "gear/w26",
 "group": "gear",
 "title": "Northwind Longbow",
 "spec": {
  "gameName": "Longbow",
  "attachment": "left bow grip and right draw hand",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, draw, release and recovery",
  "design": "Northwind Longbow",
  "lengthCm": 176,
  "bladeCm": 0,
  "sourceArtPixels": [
   36,
   200
  ],
  "designNotes": "A tall yew arc with a wine-colored grip.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    482,
    707,
    684,
    697,
    486,
    713,
    710,
    711
   ]
  },
  "runtimeId": "w26",
  "studyGrip": [
   0.1486,
   0.54
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.16216216216216217,
    0.54
   ],
   "anatomicalHand": "left",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w26.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-northwind-longbow",
   "revision": "0962e9bce57c5638"
  },
  {
   "id": "equipment:w26-walk",
   "revision": "ec3bfce804775a2b"
  },
  {
   "id": "equipment:w26-run",
   "revision": "c147352aaed5b07c"
  },
  {
   "id": "outfit-fit:weapons-northwind-longbow",
   "revision": "b58c876e548b0435"
  }
 ]
}
```

## Gatelock Crossbow

[grip-w27](measurements/grip-w27.md)

```json
{
 "id": "gear/w27",
 "group": "gear",
 "title": "Gatelock Crossbow",
 "spec": {
  "gameName": "Crossbow",
  "attachment": "right trigger and left support",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, aim, release and recovery",
  "design": "Gatelock Crossbow",
  "lengthCm": 78,
  "bladeCm": 0,
  "sourceArtPixels": [
   105,
   113
  ],
  "designNotes": "Steel limbs span a walnut stock with aged brass details.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    1981,
    2059,
    1943,
    2064,
    1979,
    2058,
    1941,
    2064
   ]
  },
  "runtimeId": "w27",
  "studyGrip": [
   0.497,
   0.86
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5,
    0.88
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w27.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-gatelock-crossbow",
   "revision": "f351b676fb9fc08e"
  },
  {
   "id": "equipment:w27-walk",
   "revision": "5ff4b13216f9b46b"
  },
  {
   "id": "equipment:w27-run",
   "revision": "d9acc0039137746d"
  },
  {
   "id": "outfit-fit:weapons-gatelock-crossbow",
   "revision": "56cd626998a351c2"
  }
 ]
}
```

## Cooper’s Broad Axe

[grip-w3](measurements/grip-w3.md)

```json
{
 "id": "gear/w3",
 "group": "gear",
 "title": "Cooper’s Broad Axe",
 "spec": {
  "gameName": "Broad Axe",
  "attachment": "right palm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, one-hand swing, thrust or cast",
  "design": "Cooper’s Broad Axe",
  "lengthCm": 64,
  "bladeCm": 0,
  "sourceArtPixels": [
   29,
   93
  ],
  "designNotes": "A broad iron crescent on a short, cooper-brown haft.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    3075,
    2588,
    1200,
    2603,
    3092,
    2621,
    1332,
    2609
   ]
  },
  "runtimeId": "w3",
  "studyGrip": [
   0.1719,
   0.72
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.1796875,
    0.72
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w3.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-coopers-broad-axe",
   "revision": "d15dff89f6b6ea4f"
  },
  {
   "id": "equipment:w3-walk",
   "revision": "570b13702db8e9f1"
  },
  {
   "id": "equipment:w3-run",
   "revision": "13a979154ca18305"
  },
  {
   "id": "outfit-fit:weapons-coopers-broad-axe",
   "revision": "55c0abfcad8038e3"
  }
 ]
}
```

## Northpass Battle Axe

[grip-w4](measurements/grip-w4.md)

```json
{
 "id": "gear/w4",
 "group": "gear",
 "title": "Northpass Battle Axe",
 "spec": {
  "gameName": "Battle Axe",
  "attachment": "both palms",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, two-hand swing and thrust",
  "design": "Northpass Battle Axe",
  "lengthCm": 108,
  "bladeCm": 0,
  "sourceArtPixels": [
   35,
   157
  ],
  "designNotes": "Frost-dark steel and a long haft with oxblood binding.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    1571,
    1329,
    793,
    1341,
    1602,
    1338,
    758,
    1327
   ]
  },
  "runtimeId": "w4",
  "studyGrip": [
   0.7717,
   0.91
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.782608695652174,
    0.48
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w4.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-northpass-battle-axe",
   "revision": "914165e0db86f6fa"
  },
  {
   "id": "equipment:w4-walk",
   "revision": "29fc7a75883a82df"
  },
  {
   "id": "equipment:w4-run",
   "revision": "168155c43f921956"
  },
  {
   "id": "outfit-fit:weapons-northpass-battle-axe",
   "revision": "53222f452e0eaf56"
  }
 ]
}
```

## Belfry Flanged Mace

[grip-w5](measurements/grip-w5.md)

```json
{
 "id": "gear/w5",
 "group": "gear",
 "title": "Belfry Flanged Mace",
 "spec": {
  "gameName": "Flanged Mace",
  "attachment": "right palm",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, one-hand swing, thrust or cast",
  "design": "Belfry Flanged Mace",
  "lengthCm": 62,
  "bladeCm": 0,
  "sourceArtPixels": [
   16,
   90
  ],
  "designNotes": "A bell-shaped steel crown and warm ochre grip.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    1742,
    1545,
    1472,
    1580,
    1759,
    1587,
    1470,
    1531
   ]
  },
  "runtimeId": "w5",
  "studyGrip": [
   0.4861,
   0.75
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5,
    0.75
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w5.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-belfry-flanged-mace",
   "revision": "91ed0f32aacfc34a"
  },
  {
   "id": "equipment:w5-walk",
   "revision": "6112b9c5d7312097"
  },
  {
   "id": "equipment:w5-run",
   "revision": "9ca3cab4fdb651b0"
  },
  {
   "id": "outfit-fit:weapons-belfry-flanged-mace",
   "revision": "f63ab2de3555661d"
  }
 ]
}
```

## Lockkeeper’s War Hammer

[grip-w6](measurements/grip-w6.md)

```json
{
 "id": "gear/w6",
 "group": "gear",
 "title": "Lockkeeper’s War Hammer",
 "spec": {
  "gameName": "War Hammer",
  "attachment": "both palms",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, two-hand swing and thrust",
  "design": "Lockkeeper’s War Hammer",
  "lengthCm": 90,
  "bladeCm": 0,
  "sourceArtPixels": [
   23,
   130
  ],
  "designNotes": "A squared iron head with brass fittings on blackened timber.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    1397,
    1266,
    1050,
    1271,
    1401,
    1272,
    1054,
    1265
   ]
  },
  "runtimeId": "w6",
  "studyGrip": [
   0.4861,
   0.95
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5,
    0.36
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w6.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-lockkeepers-war-hammer",
   "revision": "041e2fae4a1391bb"
  },
  {
   "id": "equipment:w6-walk",
   "revision": "f000c58cc1197ca9"
  },
  {
   "id": "equipment:w6-run",
   "revision": "6aa3bfc845109b09"
  },
  {
   "id": "outfit-fit:weapons-lockkeepers-war-hammer",
   "revision": "4afd7487c108eb5f"
  }
 ]
}
```

## Ferryman’s Spear

[grip-w7](measurements/grip-w7.md)

```json
{
 "id": "gear/w7",
 "group": "gear",
 "title": "Ferryman’s Spear",
 "spec": {
  "gameName": "Spear",
  "attachment": "both palms",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, two-hand swing and thrust",
  "design": "Ferryman’s Spear",
  "lengthCm": 205,
  "bladeCm": 0,
  "sourceArtPixels": [
   8,
   200
  ],
  "designNotes": "A narrow silver leaf and dark ash shaft.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    606,
    596,
    576,
    597,
    614,
    597,
    576,
    596
   ]
  },
  "runtimeId": "w7",
  "studyGrip": [
   0.5312,
   0.6292682926829268
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5357142857142857,
    0.5834
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w7.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-ferrymans-spear",
   "revision": "ffa9e59f0391e205"
  },
  {
   "id": "equipment:w7-walk",
   "revision": "8087b26e10d666c3"
  },
  {
   "id": "equipment:w7-run",
   "revision": "2d367f6b4bfdd276"
  },
  {
   "id": "outfit-fit:weapons-ferrymans-spear",
   "revision": "fdb565ee481092d1"
  }
 ]
}
```

## Wayfarer’s Quarterstaff

[grip-w8](measurements/grip-w8.md)

```json
{
 "id": "gear/w8",
 "group": "gear",
 "title": "Wayfarer’s Quarterstaff",
 "spec": {
  "gameName": "Quarterstaff",
  "attachment": "both palms",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, two-hand swing/thrust or cast",
  "design": "Wayfarer’s Quarterstaff",
  "lengthCm": 177,
  "bladeCm": 0,
  "sourceArtPixels": [
   5,
   200
  ],
  "designNotes": "Honey ash, dark ferrules and a single blue band.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    584,
    588,
    584,
    588,
    584,
    587,
    584,
    587
   ]
  },
  "runtimeId": "w8",
  "studyGrip": [
   0.4828,
   0.5706214689265536
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.5,
    0.5175
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w8.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-wayfarers-quarterstaff",
   "revision": "bbd2361dea5cccb3"
  },
  {
   "id": "equipment:w8-walk",
   "revision": "7489d1f461ace38b"
  },
  {
   "id": "equipment:w8-run",
   "revision": "07411562ac65ffcc"
  },
  {
   "id": "outfit-fit:weapons-wayfarers-quarterstaff",
   "revision": "2e44c1ac520f5bd6"
  }
 ]
}
```

## Rootwake Oak Staff

[grip-w9](measurements/grip-w9.md)

```json
{
 "id": "gear/w9",
 "group": "gear",
 "title": "Rootwake Oak Staff",
 "spec": {
  "gameName": "Oak Staff",
  "attachment": "both palms",
  "surfaces": "item surface, fixed details",
  "world": "equipment sprite at attachment",
  "paperDoll": "frontal attachment",
  "actions": "carry, two-hand swing/thrust or cast",
  "design": "Rootwake Oak Staff",
  "lengthCm": 168,
  "bladeCm": 0,
  "sourceArtPixels": [
   25,
   200
  ],
  "designNotes": "Twisting oak encloses a green glass bead.",
  "directionStudy": {
   "distinctImages": 8,
   "occupiedPixelsBySample": [
    778,
    758,
    644,
    787,
    815,
    790,
    638,
    776
   ]
  },
  "runtimeId": "w9",
  "studyGrip": [
   0.4762,
   0.5476190476190477
  ],
  "frontalGrip": {
   "normalizedPivot": [
    0.4772727272727273,
    0.4916
   ],
   "anatomicalHand": "right",
   "angleRadians": 0
  }
 },
 "requires": [
  "Paper doll grip and profile",
  "Directional carry and action",
  "Near/far hand occlusion; shield, knee and blade crossings"
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md",
  "measurements/grip-w9.md"
 ],
 "sources": [
  "gear",
  "directional",
  "grip",
  "directionChecks",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "weapons-rootwake-oak-staff",
   "revision": "ef49c78cda1fdd5b"
  },
  {
   "id": "equipment:w9-walk",
   "revision": "1efa57758dc6f855"
  },
  {
   "id": "equipment:w9-run",
   "revision": "51055d8bc0f5d314"
  },
  {
   "id": "outfit-fit:weapons-rootwake-oak-staff",
   "revision": "1810c9ddeb64cc01"
  }
 ]
}
```

## Wool cap

```json
{
 "id": "gear/wool-cap",
 "group": "gear",
 "title": "Wool cap",
 "spec": {
  "hat": "wool",
  "attachment": "skull",
  "control": "Check the rim and hair exits against the matching bald head.",
  "studyRevision": "bc96c05acb8cf53c"
 },
 "requires": ["doll", "turn", "walk", "run", "exits", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "Individual cap measurements and review links remain unrecorded here."
}
```

## Death Robe

```json
{
 "id": "gear/death-robe",
 "group": "gear",
 "title": "Death Robe",
 "spec": {
  "cloak": "mark",
  "attachment": "shoulders",
  "control": "Keep actual equipment and dye. Compare standing, seated, riding and water poses with and without the visible mark.",
  "studyRevision": "211729688b7a637c"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "See the checklist for reviewed examples. Additional mounts and physical-device review remain open."
}
```

## Work shirt

```json
{
 "id": "gear/ensemble-work",
 "group": "gear",
 "title": "Work shirt",
 "spec": {
  "fieldFamily": "tunic",
  "control": "gear/armor-tunic",
  "studyRevision": "db3cd65a105915e6"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "material", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "The base cut supplies a comparison. Individual measurements and review links for this design remain unrecorded here."
}
```

## Courier clothes

```json
{
 "id": "gear/ensemble-courier",
 "group": "gear",
 "title": "Courier clothes",
 "spec": {
  "fieldFamily": "tunic",
  "control": "gear/armor-tunic",
  "studyRevision": "272c73e3a79c4f36"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "material", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "The base cut supplies a comparison. Individual measurements and review links for this design remain unrecorded here."
}
```

## Embroidered blue

```json
{
 "id": "gear/ensemble-embroidered",
 "group": "gear",
 "title": "Embroidered blue",
 "spec": {
  "fieldFamily": "tunic",
  "control": "gear/armor-tunic",
  "studyRevision": "e3ab3644796f9d73"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "material", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "The base cut supplies a comparison. Individual measurements and review links for this design remain unrecorded here."
}
```

## Studded leather

```json
{
 "id": "gear/ensemble-studded",
 "group": "gear",
 "title": "Studded leather",
 "spec": {
  "fieldFamily": "leather",
  "control": "gear/armor-leather",
  "studyRevision": "1f3a5dd59d4ed23f"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "material", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "The base cut supplies a comparison. Individual measurements and review links for this design remain unrecorded here."
}
```

## Sunburst plate

```json
{
 "id": "gear/ensemble-sunburst",
 "group": "gear",
 "title": "Sunburst plate",
 "spec": {
  "fieldFamily": "plate",
  "control": "gear/armor-plate",
  "studyRevision": "b2c4f68003208658"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "material", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "The base cut supplies a comparison. Individual measurements and review links for this design remain unrecorded here."
}
```

## Gothic plate

```json
{
 "id": "gear/ensemble-gothic",
 "group": "gear",
 "title": "Gothic plate",
 "spec": {
  "fieldFamily": "plate",
  "control": "gear/armor-plate",
  "studyRevision": "3fbcfa6bd8f23056"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "material", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "The base cut supplies a comparison. Individual measurements and review links for this design remain unrecorded here."
}
```

## Milanese plate

```json
{
 "id": "gear/ensemble-milanese",
 "group": "gear",
 "title": "Milanese plate",
 "spec": {
  "fieldFamily": "plate",
  "control": "gear/armor-plate",
  "studyRevision": "a28e18b8780d96ab"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "material", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "The base cut supplies a comparison. Individual measurements and review links for this design remain unrecorded here."
}
```

## Robe with hood up

```json
{
 "id": "gear/ensemble-raised-hood",
 "group": "gear",
 "title": "Robe with hood up",
 "spec": {
  "fieldFamily": "robe",
  "control": "gear/armor-robe",
  "studyRevision": "1323ecf2643005c1"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "material", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "The base cut supplies a comparison. Individual measurements and review links for this design remain unrecorded here."
}
```

## Death Robe · full habit concept

```json
{
 "id": "gear/ensemble-death",
 "group": "gear",
 "title": "Death Robe · full habit concept",
 "spec": {
  "fieldFamily": "robe",
  "control": "gear/armor-robe",
  "studyRevision": "622a3ed192d80ee4"
 },
 "requires": ["doll", "turn", "walk", "run", "combat", "material", "icon"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "The base cut supplies a comparison. Individual measurements and review links for this design remain unrecorded here."
}
```

## Decision log

- 2026-12-27. Reuse reviewed fits and attachment measurements for the planned regional catalog.

- 2026-12-26. Match the wool cap, mantle and nine outfit studies to their bank IDs. Retain the distinct hoe and crook studies and their outstanding evidence needs.
