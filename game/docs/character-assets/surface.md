# surface records

**Field and cinematic detail · 28 December 2026 UTC.** Renderer `8f47b096` uses the same fitted W34 paintings, poses and anchors. No new source, grips or fit measurements required. A sample adult frame of 31 × 74 registration pixels produced 47 × 111 display pixels at the 108 reference. An armed guard at 67 × 73 produced 101 × 110. Native cinematic crops measured 143 × 340 standing and 76 × 182 walking. Checked the market cover, guard and wall on desktop Chromium and emulated 390 × 720 WebKit, the M-06 strike on desktop and the M-06 query scene with touch. The 300 × 450 frontal doll is unchanged. These are browser observations, without physical device measurements.

**Town work results · 26 December 2026.** Work site scenes reuse the field frames from `209f0c38`. The 360 × 134 stage uses each sprite’s registered foot origin, the 72-pixel adult reference height and the existing 12 walking phases. The crossing uses the regional Tideglass grey with the free coat. No source paintings, gait measurements, grips or fits change. Inspected both result states on emulated 390 × 720 WebKit and Chromium and desktop Chromium, plus all 32 settled frames at desktop size on `1cb8b28f`. Hand contact uses existing field poses. No new fit or animation source.

**Equivalent walking and running poses · 20 December 2026 UTC.** The town performance trial keeps the same 24 timing slots and W34 paintings. The character builder and coordinator independently compared travel against 80891e88. The coordinator reviewed the two travel boards at 390 × 720 and 1280 × 800, field samples, mantle, mounted and activity controls, and integrated Tallyport views. The [method receipt](w34-reviews.json) records the local renderer revision and limits. See the [verified joint release](../RELEASE_HISTORY.md#town-rendering-and-casting-controls).

**Armed NPC loading · 2026-12-20 UTC.** During a character change, keep the last usable sprite until a new armed pose contains body pixels. An empty read must leave the pose uncached. In WebKit and Chromium a controlled empty W34 body read reproduced a negative grip radius before the guard. With the guard the first draw stayed pending and the same pose painted with the original positive radius on the next draw. The source change is in `game/tools/character-armed/runtime.js` and its generated runtime. An interrupted painter discards its temporary canvas. All W30 painter code, images, measurements and registration points remain unchanged. The [armed method review](w34-reviews.json) records the successful frame comparisons with the prior locked runtime and the independent checks.

**Casting and selection · 19 December 2026.** The combined build retains W34 player and NPC sprites, head anchors and the ground ring. Creature labels identify a target without starting an attack. Inspected battle and selected target captures at 390 and 1280 pixels and phone play at 844 × 390. Emulated viewports only. No generated frames changed. The [verified release](../RELEASE_HISTORY.md#casting-first-lessons-and-world-targeting) includes the armed pose retry and the selection changes.

**W34 names and calls · 19 December 2026.** Local world preview with unchanged W34 art. Checked the idle and selected labels, the ground ring behind Pim’s boots and the invitation directly above Odalys in front of a pupil. Inspected 390 × 720, 844 × 390 and 1280 × 800 Chromium captures. Phone checks use emulation. Review revision `game/src` tree `72599ff77f570eae266a23bf2667a7acff1f31ce`.

**Traveling speakers · 14 December 2026.** NPC nameplates avoid interactive location labels as well as combat plates. The current art and poses are unchanged. Verified the Harbor Tower tap while Ada Vale passes behind the tower. Reviewed 390 × 720 speaker placement, both landscape phone profiles and the desktop tower capture on `game/src` tree `613049f992b98139473007a21320133bcec5e92b`. The phone checks use emulation.

**Profession update · 14 December 2026.** The lesson retains the existing pole poses and angling animation. Inspected green water, the centered hook cue and resumed pier presentation at 390 × 720. The interface hides nearby nameplates during the hook cue. The character sheets remain unchanged. Review revision `game/src` tree `57e43fa0c3e44d16614b6318a694638519e1624b`. Phone checks use emulation.

[Register and conventions](README.md)

## Paper doll

```json
{
 "id": "surface/paper-doll",
 "group": "surface",
 "title": "Paper doll",
 "spec": {
  "requirements": "Native 300 × 450 frontal doll. Empty hand at rest, bent elbow and closed foreground fingers on registered primary items."
 },
 "requires": [
  "Native 300 × 450 frontal doll. Empty hand at rest, bent elbow and closed foreground fingers on registered primary items.",
  "Verify equip, swap, reload and unequip. Retain shield, closed book and cradled orb registrations."
 ],
 "fits": [
  "measurements/frontal-equipped-grip.md"
 ],
 "sources": [
  "views",
  "equippedPaperHand"
 ],
 "review": [
  {
   "id": "world-characters-equipment-paper-doll",
   "revision": "724d1b3c76b11431"
  },
  {
   "id": "outfit-fit:empty-hands",
   "revision": "93d4030f97533662"
  }
 ]
}
```

## Character creation and return

The live creation canvas uses the fitted frontal doll for the still front view. Turns and walking use the fitted directional actor. Check standing, turning and walking against the saved appearance on the Marigold and after returning to the character. The listed review revision covers the earlier appearance comparison.

```json
{
 "id": "surface/creation",
 "group": "surface",
 "title": "Character creation and return",
 "spec": {
  "requirements": "Body, build, head, hair, clothing, original save selection"
 },
 "requires": [
  "Body, build, head, hair, clothing, original save selection"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "world-characters-creation-and-returning-appearances",
   "revision": "504067ebec3edad5"
  }
 ]
}
```

## Dialogue and story

```json
{
 "id": "surface/dialogue",
 "group": "surface",
 "title": "Dialogue and story",
 "spec": {
  "requirements": "Original archived painting, individual new illustration and actual matching town sprite"
 },
 "requires": [
  "Original archived painting, individual new illustration and actual matching town sprite"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "world-characters-named-dialogue-portraits",
   "revision": "c345caec886661a1"
  }
 ]
}
```

## Human encounter art

```json
{
 "id": "surface/enemy",
 "group": "surface",
 "title": "Human encounter art",
 "spec": {
  "requirements": "Named and generic human enemies, dungeon and town movement and encounter picture"
 },
 "requires": [
  "Named and generic human enemies, dungeon and town movement and encounter picture"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Per-activity and per-enemy coverage still needs to be reconciled."
}
```

## Ship and rescue

The deck uses the saved fitted appearance for the player across the rescue, aboard movement and resumed checkpoints. Check the player separately from the crew and from mast, rope, hull and gangplank layers.

```json
{
 "id": "surface/ship",
 "group": "surface",
 "title": "Ship and rescue",
 "spec": {
  "requirements": "Deckhand, captain and rescued actor, waterline and seated or ship context"
 },
 "requires": [
  "Deckhand, captain and rescued actor, waterline and seated or ship context"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "world-characters-ship-crew-and-rescue-appearance",
   "revision": "c72fc3e768c08135"
  }
 ]
}
```

## Seated rider

**Field fit · 22 December 2026.** Compare the [seated rider](measurements/mounted-field-fit.md) to the same running actor at equal zoom through turns, pace changes and dismount. Inspect visible skin, equipment, rein grip and seat together.

```json
{
 "id": "surface/rider",
 "group": "surface",
 "title": "Seated rider",
 "spec": {
  "requirements": "Both bodies, build, wardrobe, reins, far boot, stirrup and saddle",
  "camera": "Elevated field camera at the running actor scale"
 },
 "requires": [
  "Same actor on foot and riding at equal zoom",
  "Ground, seat, rein, stirrup or bareback registration",
  "Correct bearing, gait and appearance through turns and loading"
 ],
 "fits": [
  "measurements/mounted-field-fit.md"
 ],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "mounts-seated-riders-and-wardrobe",
   "revision": "2e9e1d9082a76e46"
  }
 ]
}
```

## Profession tools

```json
{
 "id": "surface/profession",
 "group": "surface",
 "title": "Profession tools",
 "spec": {
  "requirements": "Fishing, gathering and other work poses; verify the equipped tool and contact"
 },
 "requires": [
  "Fishing, gathering and other work poses; verify the equipped tool and contact"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Per-activity and per-enemy coverage still needs to be reconciled."
}
```
