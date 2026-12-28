# role records

[Register and conventions](README.md)

Regional adventurers resolve through the [roster](../../src/adventurers.js) and [scene adapter](../../src/scene_adventurers.js). For a recurring adventurer, pass its persistent ID, life and home region to the appearance resolver at the actual location.

Architects use the painted human rig. Players see Architect or, in Blackwake, Builder. Keep personal names internal. The [appearance roster](../../src/npc_appearance.js) defines Mara Vane, Nessa Ward, Hugh Dale, Edith Ford, Bram Voss, Anwen Flint, Runa Pine and Iona Vale. When adding a service role, verify that its actual runtime kind uses the human rig and that the worker resolves to a painted look at their registered room. Service markers and training equipment carry their own prop art.

## miner

```json
{
 "id": "role/miner",
 "group": "role",
 "title": "miner",
 "spec": {
  "build": 1,
  "heightFactor": 1.02,
  "casting": "Mining is strenuous physical work.",
  "wardrobe": {
   "outfit": 3,
   "hat": 0,
   "gear": "hammer"
  }
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles",
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/miner",
   "revision": "77ffb229cdd9347c"
  }
 ]
}
```

## woodcutter

```json
{
 "id": "role/woodcutter",
 "group": "role",
 "title": "woodcutter",
 "spec": {
  "build": 1,
  "heightFactor": 1.04,
  "casting": "Regular axe work calls for a strong working silhouette.",
  "wardrobe": {
   "outfit": 3,
   "gear": "hammer"
  }
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles",
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/woodcutter",
   "revision": "4994c10b6a4c54fe"
  }
 ]
}
```

## smith

```json
{
 "id": "role/smith",
 "group": "role",
 "title": "smith",
 "spec": {
  "build": 1,
  "heightFactor": 1.02,
  "casting": "A forge worker has a muscular working build."
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "asset:role/smith",
   "revision": "9e8db1a3b9ad4690"
  }
 ]
}
```

## guard

```json
{
 "id": "role/guard",
 "group": "role",
 "title": "guard",
 "spec": {
  "build": 1,
  "heightFactor": 1.03,
  "casting": "A trained watch silhouette."
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "asset:role/guard",
   "revision": "5fca97c1315f88c5"
  }
 ]
}
```

## ferry

```json
{
 "id": "role/ferry",
 "group": "role",
 "title": "ferry",
 "spec": {
  "build": 1,
  "heightFactor": 1,
  "casting": "A working boat handler.",
  "wardrobe": {
   "outfit": 1,
   "color": "#596e90",
   "hat": 0,
   "gear": "staff"
  }
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles",
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/ferry",
   "revision": "b92c4313bbd1e7b0"
  }
 ]
}
```

## sailor

```json
{
 "id": "role/sailor",
 "group": "role",
 "title": "sailor",
 "spec": {
  "build": 1,
  "heightFactor": 1,
  "casting": "A working deckhand."
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "asset:role/sailor",
   "revision": "576ba26b17030a51"
  }
 ]
}
```

## tavern

```json
{
 "id": "role/tavern",
 "group": "role",
 "title": "tavern",
 "spec": {
  "build": 2,
  "heightFactor": 1,
  "casting": "A deliberately broad host silhouette, distinct from visiting patrons.",
  "wardrobe": {
   "outfit": 3,
   "color": "#b39a70"
  }
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles",
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/tavern",
   "revision": "16ff293e202dee1e"
  }
 ]
}
```

## fisher

```json
{
 "id": "role/fisher",
 "group": "role",
 "title": "fisher",
 "spec": {
  "build": 0,
  "heightFactor": 0.99,
  "casting": "A practical ordinary working body.",
  "wardrobe": {
   "outfit": 1,
   "color": "#647e88",
   "hat": 0
  }
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles",
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/fisher",
   "revision": "84ed818aeb181df3"
  }
 ]
}
```

## shepherd

```json
{
 "id": "role/shepherd",
 "group": "role",
 "title": "shepherd",
 "spec": {
  "build": 0,
  "heightFactor": 1.01,
  "casting": "An ordinary active countryside resident.",
  "wardrobe": {
   "outfit": 1,
   "gear": "staff"
  }
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles",
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/shepherd",
   "revision": "9d78c8277a468ee2"
  }
 ]
}
```

## herbalist

```json
{
 "id": "role/herbalist",
 "group": "role",
 "title": "herbalist",
 "spec": {
  "build": 0,
  "heightFactor": 0.98,
  "casting": "An ordinary mobile countryside resident.",
  "wardrobe": {
   "outfit": 2,
   "color": "#71916a"
  }
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles",
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/herbalist",
   "revision": "a6a3ce83f3fea40a"
  }
 ]
}
```

## hermit

```json
{
 "id": "role/hermit",
 "group": "role",
 "title": "hermit",
 "spec": {
  "build": 0,
  "heightFactor": 1,
  "casting": "An ordinary adult beneath travelling robes.",
  "wardrobe": {
   "outfit": 2,
   "hat": 3
  }
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles",
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/hermit",
   "revision": "88dac1724b853c64"
  }
 ]
}
```

## farmer

```json
{
 "id": "role/farmer",
 "group": "role",
 "title": "farmer",
 "spec": {
  "build": 1,
  "heightFactor": 1.01,
  "casting": "A practical physical farm-worker silhouette."
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "asset:role/farmer",
   "revision": "ca710031ca8cb058"
  }
 ]
}
```

## baker

```json
{
 "id": "role/baker",
 "group": "role",
 "title": "baker",
 "spec": {
  "build": 2,
  "heightFactor": 0.99,
  "casting": "An individually broad working-town silhouette."
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "asset:role/baker",
   "revision": "c3f3c337194cc944"
  }
 ]
}
```

## student

```json
{
 "id": "role/student",
 "group": "role",
 "title": "student",
 "spec": {
  "build": 0,
  "heightFactor": 1,
  "casting": "An ordinary learner; tournament rank does not imply muscle mass."
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "asset:role/student",
   "revision": "14b06bf7d341c7c8"
  }
 ]
}
```

## rival

```json
{
 "id": "role/rival",
 "group": "role",
 "title": "rival",
 "spec": {
  "build": 1,
  "heightFactor": 1.01,
  "casting": "A dedicated trained competitor."
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "asset:role/rival",
   "revision": "aaaca585ea7c1c00"
  }
 ]
}
```

## foe

```json
{
 "id": "role/foe",
 "group": "role",
 "title": "foe",
 "spec": {
  "build": 1,
  "heightFactor": 1.01,
  "casting": "A physically trained human opponent."
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "asset:role/foe",
   "revision": "6d3d9e9bdc33d694"
  }
 ]
}
```

## resident

```json
{
 "id": "role/resident",
 "group": "role",
 "title": "resident",
 "spec": {
  "build": 0,
  "heightFactor": 1,
  "casting": "The authored default is an ordinary adult, never a random build."
 },
 "requires": [
  "Check applicable outfit and activity",
  "Sample actual town or scene placement"
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "asset:role/resident",
   "revision": "f6e5c2406b2ff523"
  }
 ]
}
```

## adventurer

```json
{
 "id": "role/adventurer",
 "group": "role",
 "title": "adventurer",
 "spec": {
  "wardrobe": {
   "gear": "sword"
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/adventurer",
   "revision": "06612fda3a0e5c78"
  }
 ]
}
```

## banker

```json
{
 "id": "role/banker",
 "group": "role",
 "title": "banker",
 "spec": {
  "wardrobe": {
   "outfit": 2,
   "color": "#486557",
   "hat": 0
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/banker",
   "revision": "0817e9c221fc54d0"
  }
 ]
}
```

## registrar

```json
{
 "id": "role/registrar",
 "group": "role",
 "title": "registrar",
 "spec": {
  "wardrobe": {
   "outfit": 2,
   "color": "#555776",
   "gear": "book"
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/registrar",
   "revision": "5b388c16cadfea70"
  }
 ]
}
```

## casino

```json
{
 "id": "role/casino",
 "group": "role",
 "title": "casino",
 "spec": {
  "wardrobe": {
   "outfit": 2,
   "color": "#784e83",
   "hat": 5
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/casino",
   "revision": "3a3c7aff72cfe857"
  }
 ]
}
```

## healer

```json
{
 "id": "role/healer",
 "group": "role",
 "title": "healer",
 "spec": {
  "wardrobe": {
   "outfit": 2,
   "color": "#c4b88a",
   "gear": "book"
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/healer",
   "revision": "c3c5103d03b2ed39"
  }
 ]
}
```

## stallkeep

```json
{
 "id": "role/stallkeep",
 "group": "role",
 "title": "stallkeep",
 "spec": {
  "wardrobe": {
   "outfit": 3
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/stallkeep",
   "revision": "712a9998ba54bfbb"
  }
 ]
}
```

## shopkeep

```json
{
 "id": "role/shopkeep",
 "group": "role",
 "title": "shopkeep",
 "spec": {
  "wardrobe": {
   "outfit": 3
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/shopkeep",
   "revision": "390b69cbad9e6819"
  }
 ]
}
```

## specialist

```json
{
 "id": "role/specialist",
 "group": "role",
 "title": "specialist",
 "spec": {
  "wardrobe": {
   "outfit": 3
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/specialist",
   "revision": "20412761ca21e1f5"
  }
 ]
}
```

## cartographer

```json
{
 "id": "role/cartographer",
 "group": "role",
 "title": "cartographer",
 "spec": {
  "wardrobe": {
   "outfit": 2,
   "color": "#537d81",
   "gear": "book"
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/cartographer",
   "revision": "014dd143facea2fb"
  }
 ]
}
```

## peddler

```json
{
 "id": "role/peddler",
 "group": "role",
 "title": "peddler",
 "spec": {
  "wardrobe": {
   "outfit": 3,
   "hat": 0
  }
 },
 "requires": [
  "Check the role in its actual trading, service or activity scene"
 ],
 "fits": [],
 "sources": [
  "casting"
 ],
 "review": [
  {
   "id": "asset:role/peddler",
   "revision": "0ccbe28fd39e4dec"
  }
 ]
}
```

## Decision log

- 2026-12-28. Separate the visible service title from the appearance roster.
