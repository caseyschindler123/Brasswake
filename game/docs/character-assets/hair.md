# hair records

[Female rear arm protection during hair cleanup · equipped field measurements](measurements/equipped-field-poses.md)

Use [CharacterIdentity](../../src/character_identity.js) to select the cut and bearing for the current actor. Follow [the fit procedure](SPRITE_PRODUCTION.md#people-and-equipment) and compare free and compressed hair against the same bare head.

[Register and conventions](README.md)

[Character creation](../../src/painted_two_body.js) offers Shoulder-length, Gathered, Short and Shaggy for men and Ponytail, Long and Low braid for women. Shoulder-length and Long use loose hair. Ponytail uses gathered hair. Bald heads provide the matching controls. The [roster](../../src/character_roster.js) can also call other painted cuts, including dark shaggy hair on Lune Farrow and Sorrel Ashby. See the [study views](W34_CHECKLIST.md) by stable ID. Compare each cut against its own skull in the doll and five source bearings before checking reflected views.

## man-standard · loose

[hair-man-standard-loose](measurements/hair-man-standard-loose.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-standard-loose",
 "group": "hair",
 "title": "man-standard · loose",
 "spec": {
  "profile": "body/man-standard",
  "style": "loose",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "shoulder"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-man-standard-loose.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-standard-hairstyles",
   "revision": "41db33d6efd509d8"
  },
  {
   "id": "asset:hair/man-standard-loose",
   "revision": "845bd6dc041cbd2b"
  }
 ]
}
```

## man-standard · gathered

[hair-man-standard-gathered](measurements/hair-man-standard-gathered.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-standard-gathered",
 "group": "hair",
 "title": "man-standard · gathered",
 "spec": {
  "profile": "body/man-standard",
  "style": "gathered",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "gathered"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-man-standard-gathered.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-standard-hairstyles",
   "revision": "41db33d6efd509d8"
  },
  {
   "id": "asset:hair/man-standard-gathered",
   "revision": "6a1323d02a5f9629"
  }
 ]
}
```

## man-standard · short

[hair-man-standard-short](measurements/hair-man-standard-short.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-standard-short",
 "group": "hair",
 "title": "man-standard · short",
 "spec": {
  "profile": "body/man-standard",
  "style": "short",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "short"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-man-standard-short.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-standard-hairstyles",
   "revision": "41db33d6efd509d8"
  },
  {
   "id": "asset:hair/man-standard-short",
   "revision": "328aab42e499ab0a"
  }
 ]
}
```

## man-standard · shaggy

[hair-man-standard-shaggy](measurements/hair-man-standard-shaggy.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-standard-shaggy",
 "group": "hair",
 "title": "man-standard · shaggy",
 "spec": {
  "profile": "body/man-standard",
  "style": "shaggy",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "shaggy"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-man-standard-shaggy.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-standard-hairstyles",
   "revision": "41db33d6efd509d8"
  },
  {
   "id": "asset:hair/man-standard-shaggy",
   "revision": "d515d5a89a8d797b"
  }
 ]
}
```

## man-dark · loose

[hair-man-dark-loose](measurements/hair-man-dark-loose.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-dark-loose",
 "group": "hair",
 "title": "man-dark · loose",
 "spec": {
  "profile": "body/man-dark",
  "style": "loose",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "shoulder"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/2026-12-06-dark-male-hair-fit.md",
  "measurements/hair-man-dark-loose.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-dark-hairstyles",
   "revision": "b1d2b4f853af8187"
  },
  {
   "id": "asset:hair/man-dark-loose",
   "revision": "d7d81798004d1aa5"
  }
 ]
}
```

## man-dark · gathered

[hair-man-dark-gathered](measurements/hair-man-dark-gathered.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-dark-gathered",
 "group": "hair",
 "title": "man-dark · gathered",
 "spec": {
  "profile": "body/man-dark",
  "style": "gathered",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "gathered"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/2026-12-06-dark-male-hair-fit.md",
  "measurements/hair-man-dark-gathered.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-dark-hairstyles",
   "revision": "b1d2b4f853af8187"
  },
  {
   "id": "asset:hair/man-dark-gathered",
   "revision": "65822e990a2837c8"
  }
 ]
}
```

## man-dark · short

[hair-man-dark-short](measurements/hair-man-dark-short.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-dark-short",
 "group": "hair",
 "title": "man-dark · short",
 "spec": {
  "profile": "body/man-dark",
  "style": "short",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "short"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/2026-12-06-dark-male-hair-fit.md",
  "measurements/hair-man-dark-short.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-dark-hairstyles",
   "revision": "b1d2b4f853af8187"
  },
  {
   "id": "asset:hair/man-dark-short",
   "revision": "c873230ad547ecc2"
  }
 ]
}
```

## man-dark · shaggy

[hair-man-dark-shaggy](measurements/hair-man-dark-shaggy.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-dark-shaggy",
 "group": "hair",
 "title": "man-dark · shaggy",
 "spec": {
  "profile": "body/man-dark",
  "style": "shaggy",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "shaggy"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/2026-12-06-dark-male-hair-fit.md",
  "measurements/hair-man-dark-shaggy.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-dark-hairstyles",
   "revision": "b1d2b4f853af8187"
  },
  {
   "id": "asset:hair/man-dark-shaggy",
   "revision": "9193514e2cca7cb8"
  }
 ]
}
```

## man-light · loose

[hair-man-light-loose](measurements/hair-man-light-loose.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-light-loose",
 "group": "hair",
 "title": "man-light · loose",
 "spec": {
  "profile": "body/man-light",
  "style": "loose",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "shoulder"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-man-light-loose.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-light-hairstyles",
   "revision": "b6f35877dbb782ab"
  },
  {
   "id": "asset:hair/man-light-loose",
   "revision": "7eca35cd145c8ea4"
  }
 ]
}
```

## man-light · gathered

[hair-man-light-gathered](measurements/hair-man-light-gathered.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-light-gathered",
 "group": "hair",
 "title": "man-light · gathered",
 "spec": {
  "profile": "body/man-light",
  "style": "gathered",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "gathered"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-man-light-gathered.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-light-hairstyles",
   "revision": "b6f35877dbb782ab"
  },
  {
   "id": "asset:hair/man-light-gathered",
   "revision": "cd8c11ddc6d5a728"
  }
 ]
}
```

## man-light · short

[hair-man-light-short](measurements/hair-man-light-short.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-light-short",
 "group": "hair",
 "title": "man-light · short",
 "spec": {
  "profile": "body/man-light",
  "style": "short",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "short"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-man-light-short.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-light-hairstyles",
   "revision": "b6f35877dbb782ab"
  },
  {
   "id": "asset:hair/man-light-short",
   "revision": "fc013563b35ae17b"
  }
 ]
}
```

## man-light · shaggy

[hair-man-light-shaggy](measurements/hair-man-light-shaggy.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-light-shaggy",
 "group": "hair",
 "title": "man-light · shaggy",
 "spec": {
  "profile": "body/man-light",
  "style": "shaggy",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "shaggy"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-man-light-shaggy.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-man-light-hairstyles",
   "revision": "b6f35877dbb782ab"
  },
  {
   "id": "asset:hair/man-light-shaggy",
   "revision": "fa5ab7be995a8f14"
  }
 ]
}
```

## woman-standard · loose

[hair-woman-standard-loose](measurements/hair-woman-standard-loose.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-standard-loose",
 "group": "hair",
 "title": "woman-standard · loose",
 "spec": {
  "profile": "body/woman-standard",
  "style": "loose",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "long"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale",
  "Check the free and compressed outer locks on the lowest cloth shoulder and on raised plate."
 ],
 "fits": [
  "measurements/hair-woman-standard-loose.md",
  "measurements/buzz-roots.md",
  "measurements/loose-shoulder-contact.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-woman-standard-hairstyles",
   "revision": "20a918311d205f10"
  },
  {
   "id": "asset:hair/woman-standard-loose",
   "revision": "c46e2f53141bf6f3"
  }
 ]
}
```

## woman-standard · gathered

[hair-woman-standard-gathered](measurements/hair-woman-standard-gathered.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-standard-gathered",
 "group": "hair",
 "title": "woman-standard · gathered",
 "spec": {
  "profile": "body/woman-standard",
  "style": "gathered",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "ponytail"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-woman-standard-gathered.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-woman-standard-hairstyles",
   "revision": "20a918311d205f10"
  },
  {
   "id": "asset:hair/woman-standard-gathered",
   "revision": "ceaf4507bf7072be"
  }
 ]
}
```

## woman-standard · braid

[hair-woman-standard-braid](measurements/hair-woman-standard-braid.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-standard-braid",
 "group": "hair",
 "title": "woman-standard · braid",
 "spec": {
  "profile": "body/woman-standard",
  "style": "braid",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "braid"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-woman-standard-braid.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-woman-standard-hairstyles",
   "revision": "20a918311d205f10"
  },
  {
   "id": "asset:hair/woman-standard-braid",
   "revision": "05c75b03eb492db8"
  }
 ]
}
```

## woman-dark · loose

[hair-woman-dark-loose](measurements/hair-woman-dark-loose.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-dark-loose",
 "group": "hair",
 "title": "woman-dark · loose",
 "spec": {
  "profile": "body/woman-dark",
  "style": "loose",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "long"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-woman-dark-loose.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-woman-dark-hairstyles",
   "revision": "0497a8150a3b7390"
  },
  {
   "id": "asset:hair/woman-dark-loose",
   "revision": "64e6a6c501f82471"
  }
 ]
}
```

## woman-dark · gathered

[hair-woman-dark-gathered](measurements/hair-woman-dark-gathered.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-dark-gathered",
 "group": "hair",
 "title": "woman-dark · gathered",
 "spec": {
  "profile": "body/woman-dark",
  "style": "gathered",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "ponytail"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-woman-dark-gathered.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-woman-dark-hairstyles",
   "revision": "0497a8150a3b7390"
  },
  {
   "id": "asset:hair/woman-dark-gathered",
   "revision": "7bf0d23c3454cacd"
  }
 ]
}
```

## woman-dark · braid

[hair-woman-dark-braid](measurements/hair-woman-dark-braid.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-dark-braid",
 "group": "hair",
 "title": "woman-dark · braid",
 "spec": {
  "profile": "body/woman-dark",
  "style": "braid",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "braid"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-woman-dark-braid.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-woman-dark-hairstyles",
   "revision": "0497a8150a3b7390"
  },
  {
   "id": "asset:hair/woman-dark-braid",
   "revision": "11fecd36b36d8177"
  }
 ]
}
```

## woman-light · loose

[hair-woman-light-loose](measurements/hair-woman-light-loose.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-light-loose",
 "group": "hair",
 "title": "woman-light · loose",
 "spec": {
  "profile": "body/woman-light",
  "style": "loose",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "long"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale",
  "Check the free and compressed outer locks on the lowest cloth shoulder and on raised plate."
 ],
 "fits": [
  "measurements/hair-woman-light-loose.md",
  "measurements/buzz-roots.md",
  "measurements/loose-shoulder-contact.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-woman-light-hairstyles",
   "revision": "f342aa7a4447ee81"
  },
  {
   "id": "asset:hair/woman-light-loose",
   "revision": "610c57e4de0a58a1"
  }
 ]
}
```

## woman-light · gathered

[hair-woman-light-gathered](measurements/hair-woman-light-gathered.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-light-gathered",
 "group": "hair",
 "title": "woman-light · gathered",
 "spec": {
  "profile": "body/woman-light",
  "style": "gathered",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "ponytail"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-woman-light-gathered.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-woman-light-hairstyles",
   "revision": "f342aa7a4447ee81"
  },
  {
   "id": "asset:hair/woman-light-gathered",
   "revision": "c32e8b656f54708c"
  }
 ]
}
```

## woman-light · braid

[hair-woman-light-braid](measurements/hair-woman-light-braid.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-light-braid",
 "group": "hair",
 "title": "woman-light · braid",
 "spec": {
  "profile": "body/woman-light",
  "style": "braid",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "dye": "Keep value detail, roots, hair mask and surrounding skin independent.",
  "runtimeStyle": "braid"
 },
 "requires": [
  "Check temples, ear edges, nape and rear exit",
  "Compare open and covered hair at town and doll scale"
 ],
 "fits": [
  "measurements/hair-woman-light-braid.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "hair",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "body-appearance-woman-light-hairstyles",
   "revision": "f342aa7a4447ee81"
  },
  {
   "id": "asset:hair/woman-light-braid",
   "revision": "3ba6c4ff32d64e83"
  }
 ]
}
```

## man · standard · bald

[head-man-standard](measurements/head-man-standard.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-standard-bald",
 "group": "hair",
 "title": "man · standard · bald",
 "spec": {
  "profile": "body/man-standard",
  "style": "bald",
  "states": [
   "Bare head",
   "Under headwear"
  ],
  "runtimeStyle": "bald"
 },
 "requires": [
  "Preserve eyes and expression",
  "Use the buzz root guide when adding future hair"
 ],
 "fits": [
  "measurements/head-man-standard.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "bald",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "asset:hair/man-standard-bald",
   "revision": "5c34b0cdcf040b8c"
  }
 ]
}
```

## man · light · bald

[head-man-light](measurements/head-man-light.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-light-bald",
 "group": "hair",
 "title": "man · light · bald",
 "spec": {
  "profile": "body/man-light",
  "style": "bald",
  "states": [
   "Bare head",
   "Under headwear"
  ],
  "runtimeStyle": "bald"
 },
 "requires": [
  "Preserve eyes and expression",
  "Use the buzz root guide when adding future hair"
 ],
 "fits": [
  "measurements/head-man-light.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "bald",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "asset:hair/man-light-bald",
   "revision": "a7393cf31e69215c"
  }
 ]
}
```

## man · dark · bald

[head-man-dark](measurements/head-man-dark.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/man-dark-bald",
 "group": "hair",
 "title": "man · dark · bald",
 "spec": {
  "profile": "body/man-dark",
  "style": "bald",
  "states": [
   "Bare head",
   "Under headwear"
  ],
  "runtimeStyle": "bald"
 },
 "requires": [
  "Preserve eyes and expression",
  "Use the buzz root guide when adding future hair"
 ],
 "fits": [
  "measurements/head-man-dark.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "bald",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "asset:hair/man-dark-bald",
   "revision": "30472b9863e108cb"
  }
 ]
}
```

## woman · standard · bald

[head-woman-standard](measurements/head-woman-standard.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-standard-bald",
 "group": "hair",
 "title": "woman · standard · bald",
 "spec": {
  "profile": "body/woman-standard",
  "style": "bald",
  "states": [
   "Bare head",
   "Under headwear"
  ],
  "runtimeStyle": "bald"
 },
 "requires": [
  "Preserve eyes and expression",
  "Use the buzz root guide when adding future hair"
 ],
 "fits": [
  "measurements/head-woman-standard.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "bald",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "asset:hair/woman-standard-bald",
   "revision": "c2c0faa11ccc4ad3"
  }
 ]
}
```

## woman · light · bald

[head-woman-light](measurements/head-woman-light.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-light-bald",
 "group": "hair",
 "title": "woman · light · bald",
 "spec": {
  "profile": "body/woman-light",
  "style": "bald",
  "states": [
   "Bare head",
   "Under headwear"
  ],
  "runtimeStyle": "bald"
 },
 "requires": [
  "Preserve eyes and expression",
  "Use the buzz root guide when adding future hair"
 ],
 "fits": [
  "measurements/head-woman-light.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "bald",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "asset:hair/woman-light-bald",
   "revision": "7ee26c1fe0b97b96"
  }
 ]
}
```

## woman · dark · bald

[head-woman-dark](measurements/head-woman-dark.md) · [buzz-roots](measurements/buzz-roots.md)

```json
{
 "id": "hair/woman-dark-bald",
 "group": "hair",
 "title": "woman · dark · bald",
 "spec": {
  "profile": "body/woman-dark",
  "style": "bald",
  "states": [
   "Bare head",
   "Under headwear"
  ],
  "runtimeStyle": "bald"
 },
 "requires": [
  "Preserve eyes and expression",
  "Use the buzz root guide when adding future hair"
 ],
 "fits": [
  "measurements/head-woman-dark.md",
  "measurements/buzz-roots.md"
 ],
 "sources": [
  "bald",
  "buzz",
  "fittedIdentity"
 ],
 "review": [
  {
   "id": "asset:hair/woman-dark-bald",
   "revision": "9d2e828c88fae99f"
  }
 ]
}
```

## woman-standard · short

```json
{
 "id": "hair/woman-standard-short",
 "group": "hair",
 "title": "woman-standard · short",
 "spec": {
  "profile": "body/woman-standard",
  "style": "short",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "studyRevision": "82954291c3776834"
 },
 "requires": ["doll", "turn", "walk", "run", "compressed"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "Individual landmark measurements and review links for this cut remain unrecorded here."
}
```

## woman-standard · shaggy

```json
{
 "id": "hair/woman-standard-shaggy",
 "group": "hair",
 "title": "woman-standard · shaggy",
 "spec": {
  "profile": "body/woman-standard",
  "style": "shaggy",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "studyRevision": "0b9c11163425329a"
 },
 "requires": ["doll", "turn", "walk", "run", "compressed"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "Individual landmark measurements and review links for this cut remain unrecorded here."
}
```

## woman-dark · short

```json
{
 "id": "hair/woman-dark-short",
 "group": "hair",
 "title": "woman-dark · short",
 "spec": {
  "profile": "body/woman-dark",
  "style": "short",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "studyRevision": "a019183c2c116495"
 },
 "requires": ["doll", "turn", "walk", "run", "compressed"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "Individual landmark measurements and review links for this cut remain unrecorded here."
}
```

## woman-dark · shaggy

```json
{
 "id": "hair/woman-dark-shaggy",
 "group": "hair",
 "title": "woman-dark · shaggy",
 "spec": {
  "profile": "body/woman-dark",
  "style": "shaggy",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "studyRevision": "1d944f1da309e7f6"
 },
 "requires": ["doll", "turn", "walk", "run", "compressed"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "Individual landmark measurements and review links for this cut remain unrecorded here."
}
```

## woman-light · short

```json
{
 "id": "hair/woman-light-short",
 "group": "hair",
 "title": "woman-light · short",
 "spec": {
  "profile": "body/woman-light",
  "style": "short",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "studyRevision": "510e560a72e5bfa8"
 },
 "requires": ["doll", "turn", "walk", "run", "compressed"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "Individual landmark measurements and review links for this cut remain unrecorded here."
}
```

## woman-light · shaggy

```json
{
 "id": "hair/woman-light-shaggy",
 "group": "hair",
 "title": "woman-light · shaggy",
 "spec": {
  "profile": "body/woman-light",
  "style": "shaggy",
  "states": [
   "Free",
   "Compressed under headwear"
  ],
  "studyRevision": "68564f12890f0ac7"
 },
 "requires": ["doll", "turn", "walk", "run", "compressed"],
 "fits": [],
 "sources": [
  "w34Jobs"
 ],
 "review": [],
 "gap": "Individual landmark measurements and review links for this cut remain unrecorded here."
}
```

## Decision log

- 2026-12-26. Record the six additional short and shaggy studies separately from the selectable hairstyles. Keep their study IDs independent of personal review.
