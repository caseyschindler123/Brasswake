# role records

[Register and conventions](README.md)

Regional adventurers resolve through the [roster](../../src/adventurers.js) and [scene adapter](../../src/scene_adventurers.js). For a recurring adventurer, pass its persistent ID, life and home region to the appearance resolver at the actual location.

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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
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
 "review": []
}
```
