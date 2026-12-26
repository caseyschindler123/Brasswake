# Approved sprite controls

Start with the [sprite production handbook](SPRITE_PRODUCTION.md). Use this table to select the controls for each affected family. The private study revision is `cb475e84`. Use the exact source and view first. For every extension record the difference, run the baseline control, inspect the new combination and retain failures. Reopen only the affected fit when a source changes.

| Owner | Source and decision | Observable invariant |
| --- | --- | --- |
| Motion | W9, W10 and W10.1 views 675 onward, accepted walk and run | Same complete body at the elevated camera, calibrated foot distance, original 12 and 14 step order, complementary phase on reflected views. No extra foot or torso animation. |
| Identity | W20 and W21 whole heads and headwear, W33 named appearances 9300–9319 | Same skull, one face and matching neck. Cap anchored to skull and center line. Preserve visible hair below the rim. Use the correct projection for each camera. Named actors take precedence over town defaults. |
| Clothing | W21 and W26 complete cloth, sleeves, rigid plate, robe and raised hood | A single clothed silhouette. Use painted hems. Protect hands and neck from material changes. No free-floating shoulder, detached fist or separately swinging head. |
| Portrait | W23 universal hands 1956–2099, W26 equipped views 4053–4064 | Maintain frontal pose, palm orientation, overlap through the fingers, left support and unarmed hand shape. Match inventory atlas resolution to its index. |
| Armed | W30 accepted 6193–6458 with retained W29 actions | Reuse original timing and bearing selection. Check 6194 S, SE and NW, 6220 strike, 6367 bow, 6402 shield. Finger occlusion, edge, wrist, free arm and two-handed grip stay attached. Verify the [equipped movement corrections](measurements/equipped-field-poses.md) on both bodies. |
| Fishing | W32 field shirt and W33 6459–7130 | Match the registered palm, rod axis, release and line through the game cast. |
| Activities | W33 8200–8271 and 8500–8691 | Retain complete bodies, contact and recovery. Inspect 8505 east frame 3. Keep [surface swimming and wading](measurements/playable-swim-fit.md) separate from rescue. |
| Mount | W25 Highwatch profile, W26 other mounts and W33 9000–9119 | Maintain quiet rider, seat, stirrups, correct horse and gait, separate tack, planted supporting shoe. Match the [released field scale and support intervals](measurements/mounted-field-fit.md). |

The [December 23 movement release](../RELEASE_HISTORY.md#movement-and-audio) and [approved comparisons](../plans/2026-12-22-world-movement.md) close the integrated clip review for riding and swimming. The W34 receipts describe the scope of their original trials. Physical handset profiling is still open.

The image database distinguishes decisions, source evidence, placement checks and runtime coverage. A study or sample alone never counts as a successful integration or review of its entire family.

## How the next coordinator checks a change

1. Start with the [generated checklist](W34_CHECKLIST.md). Find the exact design ID, step, body, camera and prior review. The [bank](character-bank.json) records all 279 jobs and 1,038 tasks at private revision cb475e84. It also records the scope of W30 and Highwatch acceptance separately. A combined outfit inherits movement timing only. It does not acquire a new approval.
2. Consult the table above, [locked inputs](method-lock.json) and [review receipts](w34-reviews.json). Assign work by method. Require a source and revision, control view, specific change, unmodified control test, altered combination test and limitations. The owner checks the result, a second reviewer checks it in a different setting, then the coordinator inspects the rendered integration. Preserve failing comparisons until the repair passes.
3. Follow the [source map and packing steps](SPRITE_PRODUCTION.md#files-and-reproducibility). Keep private media outside the game.
4. For a new asset, register its category, task and measurements first. Add its proof through the source ledger. Rebuild the affected category. Review its file hash and dimensions with the packed-art tooling. Keep the old proof accessible for comparison. A changed recipe must be explained in that family's receipt and independently reproduced before its source digest is advanced. Never update a digest simply to clear a failure.
5. Record integration checks in [W34 checks](w34-checks.json). Regenerate the bank and check for dropped tasks, missing or misplaced paintings, stale aliases, incorrect timing and modified method inputs. Include deliberate broken copies.
6. Build the game and run the project development server at localhost port 8934. From the repository root, run the scripts `visual.cjs`, `field-audit.cjs` and `runtime-check.cjs` under `game/tools/characters`. Open the phone and desktop scenes and affected comparison boards. Use the actual interaction suites for travel, contacts, equipment, opponents, fishing and mounts. Watch for blank first frames, abrupt changes when equipping or turning, and old asset requests.

## Later renderer changes

Both `1c65a254` and `71a31377` retain all 1,189 W34 paintings. Their [armed renderer](../../src/character_armed.js), [pose selection](../../src/character_field.js) and [identity compositor](../../src/character_identity.js) include the Murderer mantle added in `b2ce638f`. The [armed template](../../tools/character-armed/runtime.js) includes the same correction. Compare ordinary gait and armed movement, the standing jab and cast, seated bench and rider, and a swimming turn. Use the same camera, heading and body with and without the mark. Inspect the hem, near shoulder, grip and the point where the cloak meets the water.

The [original lock](method-lock.json) is the reference at `3944b8a5`. Preserve those historical checks. The [released input comparison](renderer-revisions.md) identifies the later bytes separately. Neither file grants approval to a new visual combination.

## W34 inventory and limits

The 40 files are immutable references. Production images occupy 12 folders under `game/art/characters`. There are 1,189 distinct images, 1,379 route names and 3,093 base review rows. The additional W33 ranges refer to study views. The exporter retains 1,014 task proofs, eight legacy hand and boot mappings into full outfits and sixteen integration tasks. The player still owns the original items and stats. Worn boots and gloves share the outfit silhouette. Individual masks remain for supported accessories. Archived sheets stay in source history for legacy measurements and regression checks. They are excluded from the offline inventory.

The fixed W23 hands keep their side, including bows carried in the right palm. Front-facing gear is cut by the actual glove mask. W10 uses 12 walk keys and 14 run keys with a western half-stride offset. The 24 time slots are samples. Foot clearance uses physical rig height and the painted sole edge. W26 combat-fit sheets have four cells read in eight slots. W30 action frames use weighted holds. The caster uses the field-shirt wrist angles, axial overrides, angular interpolation and a separate rod and line. W33 normalizes reel timing to the game action. Regular actions use six base garment cuts. Named actors retain authored conversation art where available.

The [integration measurements](../plans/2026-12-19-character-integration.md) cover a desktop Chromium session with a simulated phone. The sheet cache has its own 112 MiB budget, separate from 16 MiB of composed frames and 48 MiB of material cells. These budgets do not measure total browser memory. Neither a passing frame count nor the matching reference hash proves every possible combination is visually ideal.
