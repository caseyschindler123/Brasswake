# motion records

## First strike · December 26, 2026

[First strike](../../src/story/pilgrimage_cinema.js) uses the W34 character frames and their own origins. Check the player's unarmed east jab on row 13. Two light trails start at the hand. They suggest the release without replacing the painted fist. Odalys and Hesper duck on the way down through row 19. Check the fallen player facing east and Odalys kneeling beside them facing southeast. Keep the level SQL lines above the cast and the teachers in view during the warning. The source fit, bearing table, character paintings and approval revisions are unchanged. The [new practice props](../03_ART_STYLE.md#people) share the existing floor plane. The painted bullseye sits 54 scene units above the base on the 91-unit upright target.

## Pilgrimage performance · December 26, 2026

Use the existing W34 cast, distance gait, 12 strike slots and painted fall and recovery. The stage uses the same 72-unit source height, per-frame origin and eight bearings as the field. Suppress carried weapons for bare-hand contact without changing the equipped item. Keep Tamsin’s registered shoulder coil. Preserve the existing character paintings, skeleton and fit. Check contact, retreat, fall and return at both screen sizes. The records the portrait study against 1c65a254 and the remaining device checks after 976d4043. The study is a placement review only.

[Walk, run and one-hand slash · equipped field measurements](measurements/equipped-field-poses.md)

[Register and conventions](README.md)

Use the [production handbook](SPRITE_PRODUCTION.md#gait-riding-and-water) for gait, casting, mounted poses and swimming. For armed combat select the matching [action and bearing controls](w34-methods.md). The catalog entries below retain the evidence for each named view.

## Stadium signals

2026-12-26. Staging reuses [standing](#standing-idle) and [walking](#walk) at the existing town camera. Resolve the caller from a town appearance and the other participant from the actual field opponent. Keep the fitted origin at the feet and use the current profile, height and distance for walking. The signals belong to the stadium. No new hand positions, outfit, grip or painting. Source reference `209f0c38`.

Local review `f3a9158e` used the existing elevated camera and 24 walking slots. The caller travels 17 logical pixels in 0.68 seconds. The opponent retreats 12 pixels across and 6 down. Reviewed the entry, raised signals, gate, seal and release in 390×720 WebKit and 1280×800 Chromium. The [review limits](#tournament-review-limits) record coverage and visibility limits. No new character approval claimed.

## Surface swimming

**Field fit · 22 December 2026.** Match playable swim head and exposed torso to the same running actor at equal zoom. On the way in, register the wading line against projected ground through idle, gait, long robes, rod carry and cast. Keep the scripted rescue independent. See [water measurements](measurements/playable-swim-fit.md) and [mounted gait measurements](measurements/mounted-field-fit.md) for the adjacent riding transition.

Surface locomotion reuses the rescue swim poses in all eight directions, with four frames per direction. Check both bodies and supported outfits, including near and far arm overlap, hair, waterline, hidden held equipment and return to the normal rig on shore. Check stationary treading and the scripted Marigold rescue separately. No source artwork was regenerated for the movement work.

- 2026-12-22. Surface swimming shipped in the [Seasons release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods). The [field measurements](measurements/equipped-field-poses.md) cover mounted, swimming and return sequences. The mount journeys check dismount, saved water position and bank recovery. Keep the [swimming and rescue register](#swimming-and-rescue) as the source for the art review revision.
- 2026-12-21. Added the surface swimming requirement. The public motion studies show the target contact and directions.

## Standing idle

```json
{
 "id": "motion/idle",
 "group": "motion",
 "title": "Standing idle",
 "spec": {
  "catalogViews": 1511,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "asset:motion/idle",
   "revision": "659d911c29419e82"
  },
  {
   "id": "world-characters-standing-and-seated-people",
   "revision": "09a0bcb6fa92f9e9"
  }
 ]
}
```

## Walk

[man-walk-e](measurements/man-walk-e.md) · [man-walk-s](measurements/man-walk-s.md) · [man-walk-n](measurements/man-walk-n.md) · [man-walk-se](measurements/man-walk-se.md) · [man-walk-ne](measurements/man-walk-ne.md) · [man-walk-w](measurements/man-walk-w.md) · [man-walk-nw](measurements/man-walk-nw.md) · [man-walk-sw](measurements/man-walk-sw.md) · [woman-walk-e](measurements/woman-walk-e.md) · [woman-walk-s](measurements/woman-walk-s.md) · [woman-walk-n](measurements/woman-walk-n.md) · [woman-walk-se](measurements/woman-walk-se.md) · [woman-walk-ne](measurements/woman-walk-ne.md) · [woman-walk-w](measurements/woman-walk-w.md) · [woman-walk-nw](measurements/woman-walk-nw.md) · [woman-walk-sw](measurements/woman-walk-sw.md) · [pose-man-mail-walk](measurements/pose-man-mail-walk.md) · [pose-man-plate-walk](measurements/pose-man-plate-walk.md) · [pose-man-robe-walk](measurements/pose-man-robe-walk.md) · [pose-woman-mail-walk](measurements/pose-woman-mail-walk.md) · [pose-woman-plate-walk](measurements/pose-woman-plate-walk.md) · [pose-woman-robe-walk](measurements/pose-woman-robe-walk.md)

```json
{
 "id": "motion/walk",
 "group": "motion",
 "title": "Walk",
 "spec": {
  "catalogViews": 2192,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [
  "measurements/equipped-field-poses.md",
  "measurements/man-walk-e.md",
  "measurements/man-walk-s.md",
  "measurements/man-walk-n.md",
  "measurements/man-walk-se.md",
  "measurements/man-walk-ne.md",
  "measurements/man-walk-w.md",
  "measurements/man-walk-nw.md",
  "measurements/man-walk-sw.md",
  "measurements/woman-walk-e.md",
  "measurements/woman-walk-s.md",
  "measurements/woman-walk-n.md",
  "measurements/woman-walk-se.md",
  "measurements/woman-walk-ne.md",
  "measurements/woman-walk-w.md",
  "measurements/woman-walk-nw.md",
  "measurements/woman-walk-sw.md",
  "measurements/pose-man-mail-walk.md",
  "measurements/pose-man-plate-walk.md",
  "measurements/pose-man-robe-walk.md",
  "measurements/pose-woman-mail-walk.md",
  "measurements/pose-woman-plate-walk.md",
  "measurements/pose-woman-robe-walk.md"
 ],
 "sources": [
  "views",
  "pose-man-mail-walk",
  "pose-man-plate-walk",
  "pose-man-robe-walk",
  "pose-woman-mail-walk",
  "pose-woman-plate-walk",
  "pose-woman-robe-walk"
 ],
 "review": [
  {
   "id": "asset:motion/walk",
   "revision": "9116f931599d44fb"
  }
 ]
}
```

## Run

[man-run-e](measurements/man-run-e.md) · [man-run-se](measurements/man-run-se.md) · [man-run-s](measurements/man-run-s.md) · [man-run-n](measurements/man-run-n.md) · [man-run-ne](measurements/man-run-ne.md) · [man-run-w](measurements/man-run-w.md) · [man-run-nw](measurements/man-run-nw.md) · [man-run-sw](measurements/man-run-sw.md) · [woman-run-e](measurements/woman-run-e.md) · [woman-run-se](measurements/woman-run-se.md) · [woman-run-s](measurements/woman-run-s.md) · [woman-run-n](measurements/woman-run-n.md) · [woman-run-ne](measurements/woman-run-ne.md) · [woman-run-w](measurements/woman-run-w.md) · [woman-run-nw](measurements/woman-run-nw.md) · [woman-run-sw](measurements/woman-run-sw.md) · [front-run](measurements/front-run.md) · [pose-man-mail-run](measurements/pose-man-mail-run.md) · [pose-man-plate-run](measurements/pose-man-plate-run.md) · [pose-man-robe-run](measurements/pose-man-robe-run.md) · [pose-woman-mail-run](measurements/pose-woman-mail-run.md) · [pose-woman-plate-run](measurements/pose-woman-plate-run.md) · [pose-woman-robe-run](measurements/pose-woman-robe-run.md)

```json
{
 "id": "motion/run",
 "group": "motion",
 "title": "Run",
 "spec": {
  "catalogViews": 2192,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [
  "measurements/equipped-field-poses.md",
  "measurements/man-run-e.md",
  "measurements/man-run-se.md",
  "measurements/man-run-s.md",
  "measurements/man-run-n.md",
  "measurements/man-run-ne.md",
  "measurements/man-run-w.md",
  "measurements/man-run-nw.md",
  "measurements/man-run-sw.md",
  "measurements/woman-run-e.md",
  "measurements/woman-run-se.md",
  "measurements/woman-run-s.md",
  "measurements/woman-run-n.md",
  "measurements/woman-run-ne.md",
  "measurements/woman-run-w.md",
  "measurements/woman-run-nw.md",
  "measurements/woman-run-sw.md",
  "measurements/front-run.md",
  "measurements/pose-man-mail-run.md",
  "measurements/pose-man-plate-run.md",
  "measurements/pose-man-robe-run.md",
  "measurements/pose-woman-mail-run.md",
  "measurements/pose-woman-plate-run.md",
  "measurements/pose-woman-robe-run.md"
 ],
 "sources": [
  "views",
  "pose-man-mail-run",
  "pose-man-plate-run",
  "pose-man-robe-run",
  "pose-woman-mail-run",
  "pose-woman-plate-run",
  "pose-woman-robe-run"
 ],
 "review": [
  {
   "id": "asset:motion/run",
   "revision": "baab9ed385325e4b"
  }
 ]
}
```

## Seated

```json
{
 "id": "motion/sit",
 "group": "motion",
 "title": "Seated",
 "spec": {
  "catalogViews": 577,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "asset:motion/sit",
   "revision": "f0da119fc11f5522"
  },
  {
   "id": "world-characters-standing-and-seated-people",
   "revision": "09a0bcb6fa92f9e9"
  }
 ]
}
```

## Mounted idle

```json
{
 "id": "motion/mounted",
 "group": "motion",
 "title": "Mounted idle",
 "spec": {
  "catalogViews": 6,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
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
   "id": "asset:motion/mounted",
   "revision": "347f957e047acef7"
  }
 ]
}
```

## Mounted walk

```json
{
 "id": "motion/ride",
 "group": "motion",
 "title": "Mounted walk",
 "spec": {
  "catalogViews": 6,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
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
   "id": "asset:motion/ride",
   "revision": "704322d93b10295b"
  }
 ]
}
```

## Mounted gallop

```json
{
 "id": "motion/gallop",
 "group": "motion",
 "title": "Mounted gallop",
 "spec": {
  "catalogViews": 6,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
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
   "id": "asset:motion/gallop",
   "revision": "b6f68e60dc7bf26d"
  }
 ]
}
```

## Swimming and rescue

```json
{
 "id": "motion/water",
 "group": "motion",
 "title": "Swimming and rescue",
 "spec": {
  "catalogViews": 6,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Elevated field camera at the running actor scale"
 },
 "requires": [
  "Shared water pivot and four stroke keys per second",
  "Independent scripted rescue poses and clock",
  "Hidden equipment in the water and correct restoration ashore",
  "Projected wading line and foot contact in shallows"
 ],
 "fits": [
  "measurements/playable-swim-fit.md"
 ],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "asset:motion/water",
   "revision": "6edfc56e027e3c5e"
  }
 ]
}
```

## One-hand slash

[pose-man-plate-slash](measurements/pose-man-plate-slash.md) · [pose-woman-plate-slash](measurements/pose-woman-plate-slash.md)

```json
{
 "id": "motion/slash",
 "group": "motion",
 "title": "One-hand slash",
 "spec": {
  "catalogViews": 35,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [
  "measurements/equipped-field-poses.md",
  "measurements/pose-man-plate-slash.md",
  "measurements/pose-woman-plate-slash.md"
 ],
 "sources": [
  "views",
  "pose-man-plate-slash",
  "pose-woman-plate-slash"
 ],
 "review": [
  {
   "id": "painted-actions-one-hand-slash-plate-study",
   "revision": "134c6c2cc5ed717c"
  }
 ]
}
```

## One-hand thrust

[pose-man-plate-thrust](measurements/pose-man-plate-thrust.md) · [pose-woman-plate-thrust](measurements/pose-woman-plate-thrust.md)

```json
{
 "id": "motion/thrust",
 "group": "motion",
 "title": "One-hand thrust",
 "spec": {
  "catalogViews": 35,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [
  "measurements/pose-man-plate-thrust.md",
  "measurements/pose-woman-plate-thrust.md"
 ],
 "sources": [
  "views",
  "pose-man-plate-thrust",
  "pose-woman-plate-thrust"
 ],
 "review": [
  {
   "id": "painted-actions-one-hand-thrust-plate-study",
   "revision": "3f7791468b35dc35"
  }
 ]
}
```

## Ambient dojo partner contact

Ambient dojo partners use the shared one-hand thrust and hit poses for an unarmed drill. The first upper-body contact is on zero-based thrust frame 3, when the partner starts the hit pose. Both sprites settle back to guard as the hand retracts. The planted floor cells remain occupied throughout, and the rendered position carries the shadow and pick bounds.

## Polearm attack

```json
{
 "id": "motion/polearm",
 "group": "motion",
 "title": "Polearm attack",
 "spec": {
  "catalogViews": 1,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "painted-actions-beacon-halberd-cycle-plate-study",
   "revision": "25993bc18f556e1b"
  }
 ]
}
```

## Shield block

[shield-pose](measurements/shield-pose.md) · [sword-grip](measurements/sword-grip.md) · [crossings](measurements/crossings.md)

```json
{
 "id": "motion/block",
 "group": "motion",
 "title": "Shield block",
 "spec": {
  "catalogViews": 15,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [
  "measurements/shield-pose.md",
  "measurements/sword-grip.md",
  "measurements/crossings.md"
 ],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "painted-actions-four-key-shield-block-plate-study",
   "revision": "1c19a33b2135f05c"
  },
  {
   "id": "shields-sword-and-shield-overlap",
   "revision": "a51f106f31945c7c"
  }
 ]
}
```

## Read open book

```json
{
 "id": "motion/read",
 "group": "motion",
 "title": "Read open book",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [
  {
   "id": "painted-actions-open-book-reading-study",
   "revision": "0456db61dfd30e43"
  }
 ]
}
```

## Two-hand sword swing and thrust

```json
{
 "id": "motion/two-hand",
 "group": "motion",
 "title": "Two-hand sword swing and thrust",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Production coverage needs evidence. No matching action entry in the indexed view catalog."
}
```

## Bow draw and release

```json
{
 "id": "motion/bow",
 "group": "motion",
 "title": "Bow draw and release",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Production coverage needs evidence. No matching action entry in the indexed view catalog."
}
```

## Crossbow aim and shoot

```json
{
 "id": "motion/crossbow",
 "group": "motion",
 "title": "Crossbow aim and shoot",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Production coverage needs evidence. No matching action entry in the indexed view catalog."
}
```

## Staff and wand cast

```json
{
 "id": "motion/cast",
 "group": "motion",
 "title": "Staff and wand cast",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Production coverage needs evidence. No matching action entry in the indexed view catalog."
}
```

## Spellbook cast

```json
{
 "id": "motion/spellbook",
 "group": "motion",
 "title": "Spellbook cast",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Production coverage needs evidence. No matching action entry in the indexed view catalog."
}
```

## Thrown release

```json
{
 "id": "motion/throw",
 "group": "motion",
 "title": "Thrown release",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Production coverage needs evidence. No matching action entry in the indexed view catalog."
}
```

## Hit reaction

```json
{
 "id": "motion/hit",
 "group": "motion",
 "title": "Hit reaction",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Production coverage needs evidence. No matching action entry in the indexed view catalog."
}
```

## Fall and defeat

```json
{
 "id": "motion/fall",
 "group": "motion",
 "title": "Fall and defeat",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Production coverage needs evidence. No matching action entry in the indexed view catalog."
}
```

## Profession tools and activity poses

```json
{
 "id": "motion/work",
 "group": "motion",
 "title": "Profession tools and activity poses",
 "spec": {
  "catalogViews": 0,
  "viewScope": "View records can include technical or historical studies. Check the actual packed sprite and current review revision.",
  "camera": "Approved elevated town camera for gameplay; separately framed frontal paper doll."
 },
 "requires": [
  "Frame order, cadence and facing",
  "Planted foot or other contact, body anchor, shoulder/elbow motion",
  "Relevant held item and clothing overlap"
 ],
 "fits": [],
 "sources": [
  "views"
 ],
 "review": [],
 "gap": "Production coverage needs evidence. No matching action entry in the indexed view catalog."
}
```


## Fishing rod cast and set

Use the [current cast and earlier evidence](measurements/2026-12-08-fishing-cast-fit.md) to distinguish the pilot timing samples below from the [runtime clock](../../src/character_field.js). The combined December study covered all eight bearings. Accessory phase checks covered S, W, NW and E. Casey’s personal approvals cover only the recorded N, NE and S examples.

```json
{
 "id": "motion/fishing-rod-cast",
 "group": "motion",
 "title": "Fishing rod cast and set",
 "spec": {
  "camera": "Native elevated world and occupied-skiff camera",
  "timingMs": [0, 350, 850, 5000, 6000],
  "grip": "Visible painted world palm from the current directional figure and sleeve; canvas-local position after fitted crop and scene projection",
  "contact": "Ground tile center or occupied skiff deck; the line endpoint is the center of the selected water cell at water height"
 },
 "requires": [
  "Show the rod turning toward the target, backswing, spring forward, water entry, wait, bite, set, quiet retrieve and break",
  "Measure both body templates and their fitted extremes, arm/hand/sleeve material, all supported bearings, palm side and occlusion against clothes and near gunwale",
  "Verify carried rod grip on the fitted walk and run frames across both bodies, six outfits and eight bearings, including gloved hands and cloak crossings",
  "Inspect shore and occupied boat at 390 by 720 and desktop, including bright shallows, dark open water, reeds and reduced motion"
 ],
 "fits": ["measurements/2026-12-08-fishing-cast-fit.md"],
 "sources": ["views"],
 "review": [],
 "gap": "Keep the requested per-frame contact and pose deltas for each new fit. Exhaustive six-profile bearing coverage and broader personal approval are unverified."
}
```

## Tournament review limits

At f3a9158e, board entry and concession used real controls with prepared prerequisites. The award used a synthetic event and earned no mark. At the largest gate a roof briefly obscured the departing opponent, leaving book and seal visible. Alternate zoom levels and physical phones were untested.

## Decision log

- 2026-12-27. Preserve limits on what the tournament motion review established.

- 2026-12-26. Keep the character fit independent of the practice props. Inspect the hand, the dummy’s target and the two witnesses during the strike.

- 2026-12-26. The first strike uses W34 grip and fall frames. Two trails convey the release at play size. This presentation does not certify a new finger pose.
- 2026-12-26. Use the current cast clock for production and preserve the pilot samples with their original scope.
