# person records

**Profession update · 14 December 2026.** Existing speaker paintings render at 56 px, or 46 px in compact layouts. Reviewed the Tamsin deck introduction on desktop and Reid’s free pole dialogue at 390 × 720. Odalys’s plate follows her painted head at the dojo in phone and desktop captures. The portraits and identity descriptors are unchanged. Review revision `game/src` tree `57e43fa0c3e44d16614b6318a694638519e1624b`. See the [first-day checks](../plans/2026-12-14-profession-containers.md#arrival-and-first-day-revision--14-december). Phone checks use emulation.

[Register and conventions](README.md)

The 71 illustrated speaker files on the released branch match the [named portrait hash receipt](sources.md). Each measures 352 × 352 px. For a new comparison resolve the actor in its current scene using [NPC appearance](../../src/npc_appearance.js) and the [actual portrait consumer](../../src/game.js). All 71 registered profiles match the runtime descriptors for complexion, hairstyle, hair palette, cloth, hat, build and height at the December 4 audit. Student identities use their assigned dojo row and region.

## Brick Dorran

```json
{
 "id": "person/brick-dorran",
 "group": "person",
 "title": "Brick Dorran",
 "spec": {
  "legacyPortraitId": "DG03_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "bald",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#586786",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.05
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:brick-dorran",
   "revision": "fb771bc2c169ed82"
  }
 ]
}
```

## Granny Wick

```json
{
 "id": "person/granny-wick",
 "group": "person",
 "title": "Granny Wick",
 "spec": {
  "legacyPortraitId": "DG03_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#8c8c8c",
   "#ffffff"
  ],
  "cloth": "#984f4b",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 0.97
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:granny-wick",
   "revision": "07024c9025b8b6a4"
  }
 ]
}
```

## Ilva Thorne

```json
{
 "id": "person/ilva-thorne",
 "group": "person",
 "title": "Ilva Thorne",
 "spec": {
  "legacyPortraitId": "G18_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "story",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#8c8c8c",
   "#ffffff"
  ],
  "cloth": "#61697b",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:ilva-thorne",
   "revision": "9704e77609f0988e"
  }
 ]
}
```

## Pip Lowell

```json
{
 "id": "person/pip-lowell",
 "group": "person",
 "title": "Pip Lowell",
 "spec": {
  "legacyPortraitId": "DG03_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "short",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#a4967e",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.95
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:pip-lowell",
   "revision": "8ed3b473cb01d4f4"
  }
 ]
}
```

## Sorrel Ashby

```json
{
 "id": "person/sorrel-ashby",
 "group": "person",
 "title": "Sorrel Ashby",
 "spec": {
  "legacyPortraitId": "DG03_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "long",
  "hairPalette": [
   "#3c1608",
   "#c4602c"
  ],
  "cloth": "#667753",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1,
  "gear": {
   "cloak": "cloak-travelling",
   "weapon": "w1"
  }
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:sorrel-ashby",
   "revision": "5e0d609dffe0c1fa"
  }
 ]
}
```

## Bo Kettering

```json
{
 "id": "person/bo-kettering",
 "group": "person",
 "title": "Bo Kettering",
 "spec": {
  "legacyPortraitId": "DG04_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "short",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#455a83",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:bo-kettering",
   "revision": "526c13acbd86fc1d"
  }
 ]
}
```

## Bram Tull

```json
{
 "id": "person/bram-tull",
 "group": "person",
 "title": "Bram Tull",
 "spec": {
  "legacyPortraitId": "G18_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#4d5b69",
  "headwearIndex": 0,
  "build": 0,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:bram-tull",
   "revision": "5117abb51ce6173d"
  }
 ]
}
```

## Davy Pruitt

```json
{
 "id": "person/davy-pruitt",
 "group": "person",
 "title": "Davy Pruitt",
 "spec": {
  "legacyPortraitId": "DG04_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "short",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#455a83",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.01
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:davy-pruitt",
   "revision": "b315677d6714517a"
  }
 ]
}
```

## Dregan Vosk

```json
{
 "id": "person/dregan-vosk",
 "group": "person",
 "title": "Dregan Vosk",
 "spec": {
  "legacyPortraitId": "G01_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#a55848",
  "headwearIndex": 0,
  "build": 1,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:dregan-vosk",
   "revision": "d22e5981077e0be2"
  }
 ]
}
```

## Hesper Coyle

```json
{
 "id": "person/hesper-coyle",
 "group": "person",
 "title": "Hesper Coyle",
 "spec": {
  "legacyPortraitId": "DG01_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#455675",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:hesper-coyle",
   "revision": "19516b29984a9331"
  }
 ]
}
```

## Ines Marlowe

```json
{
 "id": "person/ines-marlowe",
 "group": "person",
 "title": "Ines Marlowe",
 "spec": {
  "legacyPortraitId": "DG04_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "braid",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#455a83",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:ines-marlowe",
   "revision": "b3dec6f24d20f600"
  }
 ]
}
```

## Odalys Brine

```json
{
 "id": "person/odalys-brine",
 "group": "person",
 "title": "Odalys Brine",
 "spec": {
  "legacyPortraitId": "G01_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#a69075",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:odalys-brine",
   "revision": "d6deacebcf11cd14"
  }
 ]
}
```

## Pim Underhill

```json
{
 "id": "person/pim-underhill",
 "group": "person",
 "title": "Pim Underhill",
 "spec": {
  "legacyPortraitId": "G01_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "short",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#a08563",
  "headwearIndex": 0,
  "build": 0,
  "heightFactor": 0.97
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:pim-underhill",
   "revision": "c5579c6955f6087b"
  }
 ]
}
```

## Tamsin

```json
{
 "id": "person/tamsin",
 "group": "person",
 "title": "Tamsin",
 "spec": {
  "legacyPortraitId": "G14_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#48677b",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:tamsin",
   "revision": "4a940c6291c9489e"
  }
 ]
}
```

## Wex Carrow

```json
{
 "id": "person/wex-carrow",
 "group": "person",
 "title": "Wex Carrow",
 "spec": {
  "legacyPortraitId": "G01_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "shoulder",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#405b7e",
  "headwearIndex": 0,
  "build": 2,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:wex-carrow",
   "revision": "17674e1e6c813292"
  }
 ]
}
```

## Fen Abbot

```json
{
 "id": "person/fen-abbot",
 "group": "person",
 "title": "Fen Abbot",
 "spec": {
  "legacyPortraitId": "DG04_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#617a51",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:fen-abbot",
   "revision": "7add9ce0919c091b"
  }
 ]
}
```

## Hob Sedge

```json
{
 "id": "person/hob-sedge",
 "group": "person",
 "title": "Hob Sedge",
 "spec": {
  "legacyPortraitId": "G02_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "short",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#997655",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:hob-sedge",
   "revision": "d102e7de81cbf3de"
  }
 ]
}
```

## Ilse Fenn

```json
{
 "id": "person/ilse-fenn",
 "group": "person",
 "title": "Ilse Fenn",
 "spec": {
  "legacyPortraitId": "G02_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#59794c",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.99
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:ilse-fenn",
   "revision": "f64da49ddd24e062"
  }
 ]
}
```

## Lew Cattail

```json
{
 "id": "person/lew-cattail",
 "group": "person",
 "title": "Lew Cattail",
 "spec": {
  "legacyPortraitId": "DG05_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "short",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#617a51",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:lew-cattail",
   "revision": "39427a0e3de94182"
  }
 ]
}
```

## Pell Rushing

```json
{
 "id": "person/pell-rushing",
 "group": "person",
 "title": "Pell Rushing",
 "spec": {
  "legacyPortraitId": "DG01_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "shoulder",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#7f8a60",
  "headwearIndex": 0,
  "build": 0,
  "heightFactor": 1.01
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:pell-rushing",
   "revision": "256f3138ad5f3171"
  }
 ]
}
```

## Sister Calloway

```json
{
 "id": "person/sister-calloway",
 "group": "person",
 "title": "Sister Calloway",
 "spec": {
  "legacyPortraitId": "G02_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#8c8e97",
  "headwearIndex": 3,
  "build": 0,
  "heightFactor": 0.99
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:sister-calloway",
   "revision": "d6477c344e663919"
  }
 ]
}
```

## Tad Mossop

```json
{
 "id": "person/tad-mossop",
 "group": "person",
 "title": "Tad Mossop",
 "spec": {
  "legacyPortraitId": "DG05_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "short",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#617a51",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:tad-mossop",
   "revision": "10dccc50afaaf2af"
  }
 ]
}
```

## Tam Osk

```json
{
 "id": "person/tam-osk",
 "group": "person",
 "title": "Tam Osk",
 "spec": {
  "legacyPortraitId": "G02_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "shoulder",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#92804f",
  "headwearIndex": 0,
  "build": 0,
  "heightFactor": 1.03
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:tam-osk",
   "revision": "b4a45492da1b1d7e"
  }
 ]
}
```

## Abbot Fenwright

```json
{
 "id": "person/abbot-fenwright",
 "group": "person",
 "title": "Abbot Fenwright",
 "spec": {
  "legacyPortraitId": "G03_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "bald",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#b08938",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:abbot-fenwright",
   "revision": "07ddf47f1e6e6129"
  }
 ]
}
```

## Ambrose Tull

```json
{
 "id": "person/ambrose-tull",
 "group": "person",
 "title": "Ambrose Tull",
 "spec": {
  "legacyPortraitId": "DG05_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "shoulder",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#a98439",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.03
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:ambrose-tull",
   "revision": "ea6551ab6ff19369"
  }
 ]
}
```

## Clara Penn

```json
{
 "id": "person/clara-penn",
 "group": "person",
 "title": "Clara Penn",
 "spec": {
  "legacyPortraitId": "DG05_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#a98439",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.99
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:clara-penn",
   "revision": "a7149c1070c3916f"
  }
 ]
}
```

## Maud Tallow

```json
{
 "id": "person/maud-tallow",
 "group": "person",
 "title": "Maud Tallow",
 "spec": {
  "legacyPortraitId": "G03_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#80544f",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:maud-tallow",
   "revision": "4bf0291b01864cf8"
  }
 ]
}
```

## Old Pell Marrow

```json
{
 "id": "person/old-pell-marrow",
 "group": "person",
 "title": "Old Pell Marrow",
 "spec": {
  "legacyPortraitId": "G03_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#8c8c8c",
   "#ffffff"
  ],
  "cloth": "#677752",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:old-pell-marrow",
   "revision": "6b2fa0c80b345b0e"
  }
 ]
}
```

## Polly Fairweather

```json
{
 "id": "person/polly-fairweather",
 "group": "person",
 "title": "Polly Fairweather",
 "spec": {
  "legacyPortraitId": "DG06_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#3c1608",
   "#c4602c"
  ],
  "cloth": "#a98439",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:polly-fairweather",
   "revision": "faafe1d821aa44a6"
  }
 ]
}
```

## Sela Marrow

```json
{
 "id": "person/sela-marrow",
 "group": "person",
 "title": "Sela Marrow",
 "spec": {
  "legacyPortraitId": "DG01_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "braid",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#b78643",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:sela-marrow",
   "revision": "a96e016bd18bce74"
  }
 ]
}
```

## Tessaly Roe

```json
{
 "id": "person/tessaly-roe",
 "group": "person",
 "title": "Tessaly Roe",
 "spec": {
  "legacyPortraitId": "G03_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#3c1608",
   "#c4602c"
  ],
  "cloth": "#4c6587",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.99
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:tessaly-roe",
   "revision": "0486f17cd842911b"
  }
 ]
}
```

## Bly Hobb

```json
{
 "id": "person/bly-hobb",
 "group": "person",
 "title": "Bly Hobb",
 "spec": {
  "legacyPortraitId": "G04_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#aa6a48",
  "headwearIndex": 0,
  "build": 2,
  "heightFactor": 1.01
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:bly-hobb",
   "revision": "2f8e0e4e6ab651fe"
  }
 ]
}
```

## Corwin Dale

```json
{
 "id": "person/corwin-dale",
 "group": "person",
 "title": "Corwin Dale",
 "spec": {
  "legacyPortraitId": "G04_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "shoulder",
  "hairPalette": [
   "#3c1608",
   "#c4602c"
  ],
  "cloth": "#8e6254",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:corwin-dale",
   "revision": "5f33572e1b644829"
  }
 ]
}
```

## Gus Harrow

```json
{
 "id": "person/gus-harrow",
 "group": "person",
 "title": "Gus Harrow",
 "spec": {
  "legacyPortraitId": "DG01_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#a9584f",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:gus-harrow",
   "revision": "30c7859caa2c3a4a"
  }
 ]
}
```

## Hob Wheatley

```json
{
 "id": "person/hob-wheatley",
 "group": "person",
 "title": "Hob Wheatley",
 "spec": {
  "legacyPortraitId": "DG06_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "shoulder",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#a35449",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:hob-wheatley",
   "revision": "284a7c7d6722457d"
  }
 ]
}
```

## Jessamy Crane

```json
{
 "id": "person/jessamy-crane",
 "group": "person",
 "title": "Jessamy Crane",
 "spec": {
  "legacyPortraitId": "G04_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#516ba4",
  "headwearIndex": 0,
  "build": 1,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:jessamy-crane",
   "revision": "5bdd3ff18f310dd6"
  }
 ]
}
```

## Jory Long

```json
{
 "id": "person/jory-long",
 "group": "person",
 "title": "Jory Long",
 "spec": {
  "legacyPortraitId": "DG06_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shaggy",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#a35449",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.05
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:jory-long",
   "revision": "2a0928c5c8670152"
  }
 ]
}
```

## Rosa Benn

```json
{
 "id": "person/rosa-benn",
 "group": "person",
 "title": "Rosa Benn",
 "spec": {
  "legacyPortraitId": "DG06_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#a35449",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:rosa-benn",
   "revision": "07647a8bbc72d6c8"
  }
 ]
}
```

## Tobin Ash

```json
{
 "id": "person/tobin-ash",
 "group": "person",
 "title": "Tobin Ash",
 "spec": {
  "legacyPortraitId": "G04_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#8e7155",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:tobin-ash",
   "revision": "10b5e07ba8e26af7"
  }
 ]
}
```

## Brannoch Reeve

```json
{
 "id": "person/brannoch-reeve",
 "group": "person",
 "title": "Brannoch Reeve",
 "spec": {
  "legacyPortraitId": "G05_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "shoulder",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#787c71",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.03
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:brannoch-reeve",
   "revision": "f7aa8a694a63b1f5"
  }
 ]
}
```

## Cass Ferrow

```json
{
 "id": "person/cass-ferrow",
 "group": "person",
 "title": "Cass Ferrow",
 "spec": {
  "legacyPortraitId": "DG07_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#3c1608",
   "#c4602c"
  ],
  "cloth": "#86624e",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.01
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:cass-ferrow",
   "revision": "0533ad79151fce02"
  }
 ]
}
```

## Dunstan Cole

```json
{
 "id": "person/dunstan-cole",
 "group": "person",
 "title": "Dunstan Cole",
 "spec": {
  "legacyPortraitId": "DG07_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "short",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#86624e",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:dunstan-cole",
   "revision": "b2e8cd6c922c3988"
  }
 ]
}
```

## Kit Spindle

```json
{
 "id": "person/kit-spindle",
 "group": "person",
 "title": "Kit Spindle",
 "spec": {
  "legacyPortraitId": "DG07_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#86624e",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.96
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:kit-spindle",
   "revision": "ae5522a8d5146311"
  }
 ]
}
```

## Master Ilgrave

```json
{
 "id": "person/master-ilgrave",
 "group": "person",
 "title": "Master Ilgrave",
 "spec": {
  "legacyPortraitId": "G05_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#5a5480",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.03
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:master-ilgrave",
   "revision": "b3d961678fa5e7fd"
  }
 ]
}
```

## Ness Corrigan

```json
{
 "id": "person/ness-corrigan",
 "group": "person",
 "title": "Ness Corrigan",
 "spec": {
  "legacyPortraitId": "DG02_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#88624f",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 0.99
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:ness-corrigan",
   "revision": "484b271d5b82dffa"
  }
 ]
}
```

## Sefa Lund

```json
{
 "id": "person/sefa-lund",
 "group": "person",
 "title": "Sefa Lund",
 "spec": {
  "legacyPortraitId": "G05_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#59754d",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:sefa-lund",
   "revision": "fa81147149bdb5dd"
  }
 ]
}
```

## Ysolt Karn

```json
{
 "id": "person/ysolt-karn",
 "group": "person",
 "title": "Ysolt Karn",
 "spec": {
  "legacyPortraitId": "G05_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#3c1608",
   "#c4602c"
  ],
  "cloth": "#bc824f",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:ysolt-karn",
   "revision": "3b32c97894ca9751"
  }
 ]
}
```

## Ash Mott

```json
{
 "id": "person/ash-mott",
 "group": "person",
 "title": "Ash Mott",
 "spec": {
  "legacyPortraitId": "DG08_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "short",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#777982",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.01
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:ash-mott",
   "revision": "fb28571f2fa80269"
  }
 ]
}
```

## Aurel Dunn

```json
{
 "id": "person/aurel-dunn",
 "group": "person",
 "title": "Aurel Dunn",
 "spec": {
  "legacyPortraitId": "DG02_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "shoulder",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#74727d",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.03
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:aurel-dunn",
   "revision": "7931a341761a17c2"
  }
 ]
}
```

## Lorne Vey

```json
{
 "id": "person/lorne-vey",
 "group": "person",
 "title": "Lorne Vey",
 "spec": {
  "legacyPortraitId": "DG07_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "shoulder",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#777982",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.03
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:lorne-vey",
   "revision": "397276e54adf5605"
  }
 ]
}
```

## Marrow Pike

```json
{
 "id": "person/marrow-pike",
 "group": "person",
 "title": "Marrow Pike",
 "spec": {
  "legacyPortraitId": "G06_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#7d6553",
  "headwearIndex": 3,
  "build": 2,
  "heightFactor": 1.01
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:marrow-pike",
   "revision": "27bb9ced315c6033"
  }
 ]
}
```

## Nym Sable

```json
{
 "id": "person/nym-sable",
 "group": "person",
 "title": "Nym Sable",
 "spec": {
  "legacyPortraitId": "G02_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "shoulder",
  "hairPalette": [
   "#8c8c8c",
   "#ffffff"
  ],
  "cloth": "#7b6856",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.01
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:nym-sable",
   "revision": "79f07b2c069d9732"
  }
 ]
}
```

## Orrin Dusk

```json
{
 "id": "person/orrin-dusk",
 "group": "person",
 "title": "Orrin Dusk",
 "spec": {
  "legacyPortraitId": "G06_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#807477",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:orrin-dusk",
   "revision": "23a1e93343525101"
  }
 ]
}
```

## Silla Grey

```json
{
 "id": "person/silla-grey",
 "group": "person",
 "title": "Silla Grey",
 "spec": {
  "legacyPortraitId": "DG08_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#8c8c8c",
   "#ffffff"
  ],
  "cloth": "#777982",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 0.99
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:silla-grey",
   "revision": "28b1669b3851efb4"
  }
 ]
}
```

## The Archivist Under

```json
{
 "id": "person/the-archivist-under",
 "group": "person",
 "title": "The Archivist Under",
 "spec": {
  "legacyPortraitId": "G06_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#b5a788",
  "headwearIndex": 3,
  "build": 0,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:the-archivist-under",
   "revision": "94a0d5fa02c04b45"
  }
 ]
}
```

## Britta Lund

```json
{
 "id": "person/britta-lund",
 "group": "person",
 "title": "Britta Lund",
 "spec": {
  "legacyPortraitId": "DG08_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#b2a58e",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:britta-lund",
   "revision": "1d39bae58034ccd6"
  }
 ]
}
```

## Calla Vane

```json
{
 "id": "person/calla-vane",
 "group": "person",
 "title": "Calla Vane",
 "spec": {
  "legacyPortraitId": "G07_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#465fb1",
  "headwearIndex": 3,
  "build": 1,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:calla-vane",
   "revision": "f2fee03051bb0eeb"
  }
 ]
}
```

## Hale Verity

```json
{
 "id": "person/hale-verity",
 "group": "person",
 "title": "Hale Verity",
 "spec": {
  "legacyPortraitId": "G07_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "short",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#577559",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.99
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:hale-verity",
   "revision": "313baad8a82e35bd"
  }
 ]
}
```

## Ivo Strand

```json
{
 "id": "person/ivo-strand",
 "group": "person",
 "title": "Ivo Strand",
 "spec": {
  "legacyPortraitId": "DG08_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "shoulder",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#b2a58e",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.04
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:ivo-strand",
   "revision": "bfbec402ac1c11aa"
  }
 ]
}
```

## Lady Oriel Vant

```json
{
 "id": "person/lady-oriel-vant",
 "group": "person",
 "title": "Lady Oriel Vant",
 "spec": {
  "legacyPortraitId": "G07_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#5c4418",
   "#ecd08a"
  ],
  "cloth": "#886993",
  "headwearIndex": 5,
  "build": 2,
  "heightFactor": 1.01
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:lady-oriel-vant",
   "revision": "13ea1c67b9919a2e"
  }
 ]
}
```

## Maren Holt

```json
{
 "id": "person/maren-holt",
 "group": "person",
 "title": "Maren Holt",
 "spec": {
  "legacyPortraitId": "G07_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#8c8c8c",
   "#ffffff"
  ],
  "cloth": "#895e57",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:maren-holt",
   "revision": "b2d5465854516405"
  }
 ]
}
```

## Signe Vale

```json
{
 "id": "person/signe-vale",
 "group": "person",
 "title": "Signe Vale",
 "spec": {
  "legacyPortraitId": "DG02_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "ponytail",
  "hairPalette": [
   "#8c8c8c",
   "#ffffff"
  ],
  "cloth": "#c1b09d",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:signe-vale",
   "revision": "cc51802418b87718"
  }
 ]
}
```

## Tilde Rask

```json
{
 "id": "person/tilde-rask",
 "group": "person",
 "title": "Tilde Rask",
 "spec": {
  "legacyPortraitId": "DG09_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "braid",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#b2a58e",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:tilde-rask",
   "revision": "3fce26917e1d2d68"
  }
 ]
}
```

## Bryn Okoro

```json
{
 "id": "person/bryn-okoro",
 "group": "person",
 "title": "Bryn Okoro",
 "spec": {
  "legacyPortraitId": "G08_1",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "short",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#425a85",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.03
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:bryn-okoro",
   "revision": "b406e203be9ebb59"
  }
 ]
}
```

## Edmund Sallow

```json
{
 "id": "person/edmund-sallow",
 "group": "person",
 "title": "Edmund Sallow",
 "spec": {
  "legacyPortraitId": "DG09_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "short",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#a98b52",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.02
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:edmund-sallow",
   "revision": "f60477b38fd3098f"
  }
 ]
}
```

## Lavinia Stroud

```json
{
 "id": "person/lavinia-stroud",
 "group": "person",
 "title": "Lavinia Stroud",
 "spec": {
  "legacyPortraitId": "DG09_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#a98b52",
  "headwearIndex": -1,
  "build": 1,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:lavinia-stroud",
   "revision": "7de3bf6e7c50cf77"
  }
 ]
}
```

## Lune Farrow

```json
{
 "id": "person/lune-farrow",
 "group": "person",
 "title": "Lune Farrow",
 "spec": {
  "legacyPortraitId": "G08_2",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "dark",
  "hair": "long",
  "hairPalette": [
   "#3c1608",
   "#c4602c"
  ],
  "cloth": "#68857d",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 0.98
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:lune-farrow",
   "revision": "9b6337372ed7c579"
  }
 ]
}
```

## Oswin Gale

```json
{
 "id": "person/oswin-gale",
 "group": "person",
 "title": "Oswin Gale",
 "spec": {
  "legacyPortraitId": "DG02_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#8c8c8c",
   "#ffffff"
  ],
  "cloth": "#a28a60",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:oswin-gale",
   "revision": "558ff13c290b1a05"
  }
 ]
}
```

## Percy Nib

```json
{
 "id": "person/percy-nib",
 "group": "person",
 "title": "Percy Nib",
 "spec": {
  "legacyPortraitId": "DG09_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "light",
  "hair": "short",
  "hairPalette": [
   "#2e1c10",
   "#8f5e34"
  ],
  "cloth": "#a98b52",
  "headwearIndex": -1,
  "build": 2,
  "heightFactor": 0.97
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:percy-nib",
   "revision": "31d91d07eb0b23c7"
  }
 ]
}
```

## Petra Voss

```json
{
 "id": "person/petra-voss",
 "group": "person",
 "title": "Petra Voss",
 "spec": {
  "legacyPortraitId": "G08_3",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "ponytail",
  "hairPalette": [
   "#3e3e3e",
   "#cfcfcf"
  ],
  "cloth": "#8c6390",
  "headwearIndex": -1,
  "build": 0,
  "heightFactor": 1.01
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:petra-voss",
   "revision": "8592bfbe6dc77d36"
  }
 ]
}
```

## Scrivener Hale Quarto

```json
{
 "id": "person/scrivener-hale-quarto",
 "group": "person",
 "title": "Scrivener Hale Quarto",
 "spec": {
  "legacyPortraitId": "G08_4",
  "history": "Archive ID identifies the original illustration. Appearance fields describe the cited roster sample. Image size is the packed named illustration.",
  "presentation": "dialogue",
  "observedPortraitPx": [
   352,
   352
  ],
  "complexion": "standard",
  "hair": "shoulder",
  "hairPalette": [
   "#1a1412",
   "#5c4a3e"
  ],
  "cloth": "#814457",
  "headwearIndex": 4,
  "build": 0,
  "heightFactor": 0.99
 },
 "requires": [
  "Original painting · new illustration · same town actor",
  "Readable at dialogue size",
  "Recurring appearances use the same named identity"
 ],
 "fits": [],
 "sources": [
  "castProfiles",
  "namedPortraitFiles",
  "portraits"
 ],
 "review": [
  {
   "id": "named-portraits:scrivener-hale-quarto",
   "revision": "d7cccd6096f13f4d"
  }
 ]
}
```

## Reid Wagner

```json
{
  "id": "person/reid-wagner",
  "group": "person",
  "title": "Reid Wagner",
  "spec": {
    "presentation": "dialogue and Tallyport nursery actor",
    "observedPortraitPx": [352, 352],
    "dialogueChecksPx": [34, 70],
    "complexion": "standard",
    "hair": "short",
    "hairPalette": ["#2e1c10", "#8f5e34"],
    "cloth": "#666b46",
    "headwearIndex": -1,
    "outfit": 1
  },
  "requires": [
    "Original drawn likeness from the authorized private reference",
    "Recognizable eyes, smile and dark brown hair at dialogue scale",
    "One consistent identity in dialogue and the resolved town actor",
    "Review of actual phone and desktop consumers"
  ],
  "fits": [],
  "sources": ["castProfiles", "reidPortraitFile", "portraits"],
  "review": [],
  "gap": "Casey approved the private likeness on December 8, 2026. The packed 352 px portrait passed the nursery conversation in 390 × 720 and desktop browser captures. The hosted game portrait matched Casey’s approved private drawing. The separate phone art ledger still displayed revision v29 after its update timed out. The hosted dialogue portrait was inspected in desktop Chromium and 390×720 WebKit emulation."
}
```

## Named murderer portraits · planned 26 December 2026 UTC

The [encounter review](../plans/2026-12-26-living-story.md) covers the 48 permanent murderer identities. Each needs an individual 352 × 352 head and shoulders painting in the existing named speaker series. Compare the resolved person in the world, the dialogue crop at 56 px and 46 px and the bounty portrait. Check the hair silhouette, skin, build, age cues, robe and role against the current appearance. An identity must remain recognizable across meetings. Keep the reviewed original speaker files intact. New portraits, measurements and approval status are pending.
