# cast records

[Register and conventions](README.md)

## Regional actor placements

[placements](measurements/placements.md)

```json
{
 "id": "cast/placements",
 "group": "cast",
 "title": "Regional actor placements",
 "spec": {
  "placements": 571,
  "regions": [
   "1",
   "2",
   "3",
   "4",
   "5",
   "6",
   "7",
   "8",
   "Marigold"
  ],
  "scope": "Dated inventory snapshot. Current placement and travel follow the active town layout and regional adventurer simulation."
 },
 "requires": [
  "Identify named, procedural, profession and encounter consumers before deciding which artwork to reuse"
 ],
 "fits": [
  "measurements/placements.md"
 ],
 "sources": [
  "rosterSnapshot"
 ],
 "review": [
  {
   "id": "world-characters-tallyport-npc-roster",
   "revision": "1924fa293f89defc"
  },
  {
   "id": "world-characters-brackwater-npc-roster",
   "revision": "92e976039ca92824"
  },
  {
   "id": "world-characters-haverly-npc-roster",
   "revision": "2604694859ad0fac"
  },
  {
   "id": "world-characters-four-fords-npc-roster",
   "revision": "c934a897d8073e18"
  },
  {
   "id": "world-characters-cinderwick-npc-roster",
   "revision": "7abb84e4e1ab1475"
  },
  {
   "id": "world-characters-kell-npc-roster",
   "revision": "87c7d6048bc34315"
  },
  {
   "id": "world-characters-highwatch-npc-roster",
   "revision": "aa9e6157b8134216"
  },
  {
   "id": "world-characters-aldermoot-npc-roster",
   "revision": "cb42941e262d680c"
  }
 ],
 "gap": "The placement census needs a labeled visual comparison."
}
```

## Varrick Stone

```json
{
 "id": "cast/varrick-stone",
 "group": "cast",
 "title": "Varrick Stone",
 "spec": {
  "bodyProfile": [
   1,
   1.04,
   "An experienced regional examiner; physically substantial and trained."
  ],
  "context": "Additional authored body profile outside the 71 named dialogue portrait requirements.",
  "encounterCard": {
   "region": 1,
   "historicalFigure": "art/f/F09_1.webp",
   "target": "square painted encounter illustration",
   "destinationPx": [
    170,
    170
   ],
   "sourcePx": [
    512,
    512
   ],
   "scene": "First Circle examination",
   "actorPlacement": [
    351,
    924
   ],
   "webpSha256": "bcd571362561adee6017e71cefacf3c92ed049f0ed4075ec80f28f2abfe0b29f",
   "placementSource": "Recorded review scene coordinates. Resolve the examiner in the current town for a new capture."
  }
 },
 "requires": [
  "Compare the archival encounter art, new encounter-card illustration and current ground actor.",
  "Check the 170 px portrait on desktop and phone and preserve the encounter text and controls."
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "examiner-cards:varrick-stone",
   "revision": "cb5c46e1d4e7d80d"
  }
 ],
 "gap": "Individual actor motion is outside this encounter-card review. Look up the exact image revision in the approval ledger for its visual decision."
}
```

## The Council

```json
{
 "id": "cast/the-council",
 "group": "cast",
 "title": "The Council",
 "spec": {
  "bodyProfile": [
   2,
   1.02,
   "A broad ceremonial representative silhouette."
  ],
  "context": "Additional authored body profile outside the 71 named dialogue portrait requirements.",
  "encounterCard": {
   "region": 8,
   "historicalFigure": "art/f/F10_4.webp",
   "target": "square painted encounter illustration",
   "destinationPx": [
    170,
    170
   ],
   "sourcePx": [
    512,
    512
   ],
   "scene": "Grand Audit, three council members together",
   "actorPlacement": [
    336,
    175
   ],
   "webpSha256": "c8a736f2c024bea05219d5886b02b51525a248b5a4f13ee920402b3b8f153613",
   "placementSource": "Recorded review scene coordinates. Resolve the examiner in the current town for a new capture."
  }
 },
 "requires": [
  "Compare the archival encounter art, new encounter-card illustration and current ground actor.",
  "Check the 170 px portrait on desktop and phone and preserve the encounter text and controls."
 ],
 "fits": [],
 "sources": [
  "runtimeProfiles"
 ],
 "review": [
  {
   "id": "examiner-cards:the-council",
   "revision": "762862ea7b003882"
  }
 ],
 "gap": "Individual actor motion is outside this encounter-card review. Look up the exact image revision in the approval ledger for its visual decision."
}
```
