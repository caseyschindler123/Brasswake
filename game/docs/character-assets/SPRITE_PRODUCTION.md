# Sprite production handbook

Use this procedure for new designs and corrections. The [register](README.md) identifies the subject. The [bank](character-bank.json) identifies the shipped painting, its aliases and recorded tasks. The [controls](w34-methods.md) identify the approved study. A dated viewing card proves only its listed combination. Check the composed actor at the current revision before inheriting any fit.

## Start with one control

1. Record the source commit, stable ID, action, body, profile, garment, equipment, camera, heading, key and review revision. Start from the same actor in the live renderer. Keep the original untouched for a side-by-side comparison. For a defect retain the first failing frame, its neighbors and a passing direction.
2. Look up the nearest **same-family** job in the [checklist](W34_CHECKLIST.md). From the repository root, inspect the job, its actual proof numbers and the images behind its views. Substitute the ID in this example.

   ```sh
   node -e "const b=require('./game/docs/character-assets/character-bank.json'),id='gear/w0'; console.log(b.jobs[id],b.sourceDecisions[id],b.baseViews.filter(([,ids])=>ids.includes(id)))"
   ```

   **Worked example.** For the Tidegate Short Sword the lookup returns the icon at 2161, doll grip at 4069, carry and clearance at 6193, walk at 6194, run at 6195 and the retained attack at 5930. The same item intentionally draws from multiple sheets. Use the proof revision for each step. A material-only variant can inherit those contacts. A longer blade needs fresh tip clearance in the doll and throughout the stroke.

3. Choose the smallest correct change. A named actor can reuse an existing look. A dye can reuse an existing silhouette and material mask. A new outline, grip, hem, joint or bearing needs a fitted painting or a measured change to its registration. Check inventory, bank, creation, portrait, field, combat and mounted uses before deciding which outputs apply.
4. Register the requirement **before drawing**. In the relevant [subject file](README.md#which-fit-to-use) copy the structure of one sibling JSON record. Give the underlying design one stable ID, retain aliases and specify requirements, fit files, sources and review scope. Leave unmeasured points open. Describe the gap. Never borrow a sibling's approval.
5. Make one demanding example at production scale. Compare the original, new frame and a neighboring frame against the same guide. Have a second reviewer check a different outfit, body or angle. If a defect recurs, change the source guide, placement rule or mask shared by the failures. Rebuild the control and affected set before expanding. The coordinator reviews the composed result.

## Painting and fitting

Author a complete figure at the elevated gameplay angle for each required pose. A skeleton supplies joint positions and timing. The finished painting supplies anatomy, depth, edges and light. Keep both feet, skull, neck, shoulder seam, elbows, cuffs, knuckles and contact points on the pose guide. Draw visible fingers and their connection through the wrist. Avoid isolated hand stamps, floating shoulders, procedural cloth sway and portrait art skewed into a world bearing.

For a new painting, open the appropriate private packet below. Pair the accepted whole figure with its **same-view** guide and a close crop of the changing contact. Preserve the original cell order, transparent margins, palette and light. In the family prompt change only the requested design and listed contact constraints. Record the exact prompt, reference hashes, model, settings, original output and chosen cells in the private receipt. Honor Casey’s generation and paid-run instructions. Replaying a verified pack uses existing pixels. A fresh generation needs a fresh comparison even with identical instructions.

**Example brief for an outfit sheet.** “Keep the supplied tunic figure’s body, head size, elevated camera, cell order, foot contacts and hand positions in every frame. Replace the tunic with the referenced fitted coat. Paint the collar into the shoulder, preserve the cuff and knuckle contacts and keep the near sleeve in front where the guide shows it. Keep the far arm on the far side. Paint each complete silhouette on a transparent background with the same light, margins and scale.” Adapt this wording to the family receipt and actual guide.

| Design | Private source under `character-studies/` at `cb475e84` | Compare first |
| --- | --- | --- |
| Body and gait | `gait-w10/README.md` and its pose guides | W10 and W10.1 from 675, stance beside the same moving figure |
| Head, hair, hood, crown | `heads-w20/hair.md`, `hair-art.json`, `mantle-prompts.json` and `crowns-prompts.json` in that folder | Bald skull, free cut, compressed cut, covered head and neck |
| Clothing and armor | `outfits-w21/cloth-prompts.json`, `armor-prompts.json`, `motion-prompt.json` in that folder and `production-w26/cloth/prompts.json` | Same body, frame and grip in the tunic |
| Frontal equipment | `doll-w23/prompts.json` and `doll-w23/armory-prompts.json` | Empty and equipped hands, views 1956–2099 and 4053–4064 |
| Carry and attack | `handheld-w30/REVIEW.md`, `handheld-w30/guard/prompts.md` and the matching retained `handheld-w29/` action | Use the W30 bearing and [equipped field controls](measurements/equipped-field-poses.md) |
| Fishing and other actions | `fishing-w32/README.md`, `library-w33/activity/` and `library-w33/combat/` | Field shirt, 6540 at release, 8505 E frame 3 |
| Horse, rider and tack | `mounted-w25/horse-prompts.json`, `rider-prompts.json` and `tack-prompts.json` in that folder, then `library-w33/horses/README.md` | Highwatch E, free, saddled and ridden at one phase, W33 views 9000–9119 |

## People and equipment

Use the [registered equipment controls](measurements/registered-equipment-controls.md) for pupil scale, cap and hood clearances, strand reconstruction, shoulder overlap and the measured front run. Recheck the exact wearer before extending a fit.

**New named character.** Start with [person](person.md), [role](role.md) and [cast](cast.md). Match the authored illustration first. Resolve the body, complexion, hair, visible age, job, clothing, equipment and regional defaults in [the roster](../../src/character_roster.js) and [identity resolver](../../src/character_identity.js). Keep named overrides ahead of town variation. Compare the actual speaking portrait and town actor. A new face needs a whole head and neck on the common skull for its body. Recheck the exposed chest, arms, hands and fingers under the item. Never paste a new face onto an old skull.

**New hair or hat.** Start with `body/woman-standard` or the matching [profile](body.md), then [hair](hair.md) and `gear/head-0`. Author the frontal doll separately from elevated S, SE, E, NE and N. Inspect SW, W and NW after reflection. Register crown, center line, brow, temples, ears, jaw and nape. Fit headwear to the skull with slight clearance. Compress enclosed hair and preserve only plausible exits at temples, nape or fastening. Open bands follow free hair. For the circlet, wrap a front and rear strip around the skull. Track the stone at the brow and clasp at the nape. For a laurel, join two halves at the temples. Keep a hat’s brim anchored independently of hair volume and turn the peak toward the nape. Check frontal width, top-down pitch, sideburns, rear volume and the neckline on both bodies.

**New outfit.** Copy the task list for `gear/armor-tunic`. Paint a frontal doll, turns, walk, run, combat, material masks and an inventory icon. Match the six existing cuts by their bank IDs (`tunic`, `leather`, `chain`, `plate`, `knight`, `robe`). A suit owns worn gloves and boots. Preserve independent item IDs and stats. Keep rigid plate thickness through the turn, articulate sleeves at the shoulders, and draw robe hems in each pose. A raised hood belongs to the robe silhouette. A separate cloak needs near and far coverage and a collar fastening. Test light and dark dyes against skin, seams, metal, trim and hair. Check [finishes](finish.md), [dyes](dye.md) and the [actual garment compositor](../../src/character_sources.js).

**New weapon.** Start with `gear/w0`. Provide icon, grip, carry, walk, run, attack and clearance. Use the [frontal portrait](../../src/character_portrait.js) with the same relaxed bent arms empty and equipped. The 300 × 450 fitting is a display size. The W26 half sheet is 424 × 768. Its central 384 pixels span 627 W23 units. Use `plan` and `hand` in the portrait renderer to resolve the outfit mask, side, palm offset, body width and per-item angle. Apply the same scale to glove, strap and item. Register the handle through the anatomical right palm with rear palm behind and fingers in front. The left supports the shield, book or orb. Test the bag and bank icon separately. Inspect the silhouette with the item hidden. For S and SE measure guard and pommel on the painted short sword and transfer that line to the replacement. For NW the carrier is on the far shoulder side. Keep the nearer arm free. In the world, derive the axis from the moving wrist, preserve hand ownership through turns and carry the item behind the torso when the arm passes behind it. Two-handed grips stack along one haft. Check both palms, blade edge, string, shield strap and depth. Bow and crossbow strikes require an athletic stance, draw or brace, release and recovery at the gameplay camera.

**Regression strip.** Use the [armed template](../../tools/character-armed/runtime.js) and [equipped field controls](measurements/equipped-field-poses.md). Compare the two bodies over eight directions. Include W 6195 and NW 6294 through both reversals, E 6199 for rear sleeve and wrist tone, SW 6196 key 4 (frame 5) for a single head beneath the raised fist, N 6195 with orb and NW 6198 with book. Verify the free arm moves relative to the waist, secondary items stay in contact, and stowed items stay hidden. Retest the [other armed controls](w34-methods.md) after an outfit change.

## Gait, riding and water

Compare the **same actor running** at the same zoom, camera, appearance and ground position. Use a short-haired standard tunic first, then repeat in a robe and with equipment. Check both bodies. Keep the original paint and timing fixed while measuring contact. The field order is S, SW, W, NW, N, NE, E, SE. Match by name when a study row begins S, SE, E. The [approved movement clips](../plans/2026-12-22-world-movement.md) and [release](../RELEASE_HISTORY.md#movement-and-audio) establish the field scale.

| State | Production rule | Acceptance check |
| --- | --- | --- |
| Walk and run | Use distance travelled and W10 foot contacts. Keep 12 walk and 14 run keys in 24 playback slots. Apply the western phase once. Use [CharacterField](../../src/character_field.js) and [ActorRig](../../src/actor_rig.js). | Compare heel, ball and toe during support, flight, reversal, wrap and pace change. Preserve speed and stride when adding clothes. |
| Mounted | Use the [ground table](measurements/mounted-field-fit.md#ground-and-rider). Draw the 564 × 516 composite at one third on the 188 × 172 grid. Register X at 94. Select Y by species and scene heading. | On Highwatch E keep each planted shoe within 2 px over its support interval. Exclude suspension. On the controlled S and E strips expect median head widths of 10 px running and 11 px riding. |
| Wading | Apply the [projected water plane](measurements/playable-swim-fit.md#wading-in-the-scene) to the whole layer. At depth 1 the knee is 18 native pixels above registered ground. | Keep contact at rest, hide the dry shadow, splash on moving foot contact, cover robe and legs, and preserve rod casting. |
| Surface swimming | W33 pivot (192,229) on 384 × 376. Scale to 12.6 / 53 for man and 12.6 / 49 for woman. Four keys per second. | [Swim fit](measurements/playable-swim-fit.md) gives 10 px S and 11 px E on the same control. Hide carried equipment. Preserve the separate scripted rescue clock, cache and waterline. |

**New mount.** Start with `mount/highwatch-black` for a horse. Match breed markings, build, ears, tail and tack across the five painted views. For the four other species use their own body and common ground Y of 136. Compare free, saddled where supported and ridden at matching phases. Register the quiet rider by pelvis, then verify the near sole at the stirrup and the hands at the reins through walk, gallop, turns, stops and changes of pace. Check [loading transitions](measurements/mounted-field-fit.md#fit-and-loading) without sharing a cached pose across breeds or appearances. Test the animal in pasture, stable and field.

**Water transition.** Ride to a clear bank, dismount, wade, swim, tread for two cycles, turn and return to land. Repeat on foot. At 0.125, 0.375, 0.625 and 0.875 seconds inspect reach, collar, head scale and wake in each direction. Restore gear ashore. Replay the Marigold rescue separately. See the [water controls](measurements/playable-swim-fit.md) and [mounted comparison](measurements/mounted-field-fit.md).

**Fishing.** Use the W32 field-shirt body or its corresponding clothed keys, five source bearings and three mirrored bearings. Track the palm and rod axis through release and retrieval. Use eight keys per painted bearing and body. Blue reuses shirt geometry and Knight uses plate geometry. Keep line and rod separate. Check both wrists, reel direction, line departure, splash and return from the bank and knee-deep water. Run the same cast on the opposite side. Use [the cast clock and axis](../../src/character_field.js).

**New monster.** Start with the [creature pipeline](../CREATURE_ANIMATION.md). Match a registered family, choose its native or illustrated authoring route and assign a unique art ID. For illustrated motion freeze the counts and measurements, paint distinct directional walk and attack cells, supply anchors and a receipt, and pack with the documented creature tool. Verify scale against the player, ground contact, attack reach, silhouette, shadows and target selection. A rideable species also needs the mounted checks above.

## Files and reproducibility

| Location | What to change |
| --- | --- |
| `game/docs/character-assets/` | Subject records, measured contacts and scoped evidence. [W34 checks](w34-checks.json) supply integration results. [Review receipts](w34-reviews.json) preserve the scope at the time of each trial. For the shipped clip decision use the [movement review](../plans/2026-12-22-world-movement.md). |
| Private study | Keep guides, prompts, full paintings, masks, source inventory, review assignments and revision receipts together. Keep unapproved work outside the runtime tree. |
| `game/art/characters/` | Packer output only. Body and identity go in `bodies`, `faces`, `hair`, `headwear`. Wardrobe and items use `clothing`, `armor`, `weapons`, `accessories`, `icons`. Other outputs use `animations`, `portraits`, `mounts`. Shared bytes can serve many route names. |
| `game/src/` | The [bank loader](../../src/character_bank.js) resolves routes. Edit the owning renderer or generator. Regenerate `character_data.js`, `character_sources.js` and `character_armed.js` through their respective tools. Distribution files belong to the game build. |

**Reproduce before extending.** A regular checkout can verify the packed bank and run the game. To repack, obtain the private study and its matching media. Verify `git -C "$STUDY" rev-parse HEAD` against the study revision in the bank for a baseline replay. The private Git index alone omits working media. Use the [reviewed sources](w34-methods.md) and restore ignored assets from the corresponding private store. Use these three directory variables in PowerShell from the repository root.

| Variable | Required content relative to that directory |
| --- | --- |
| `$STUDY` | `character-studies/approved/references/` and inventory, `character-studies/in-progress/` with assets, inventory, sources, updates and new paintings, `character-studies/library-w33/review-files.json`, `art-archive/retired-characters/inventory.json` and `game/docs/character-assets/player.cjs` plus `player-evidence.json` |
| `$W32_DIST` | Verified viewer output including `folio.json`, `bearing.json` and `folio/` with the cloth and armed renderers plus all dependencies in the study’s `sources.json` |
| `$W33_WORK` | Parent of `review/` containing `combat/combat.js`, `activity/views.json`, `horses/horses.js` and the `fishing/fish/` shirt and suit inputs. The approved private motion source `Soldier.glb` must sit one directory above `$W33_WORK`. The study supplies the readers in `anatomy-a`, `run-j` and `skeleton-walk` under `character-studies/`. |

```powershell
node game/tools/characters/pack.cjs "$STUDY" "$W32_DIST" "$W33_WORK"
node game/tools/character-armed/build.cjs "$W32_DIST"
node --test game/qa/rules/graphics.test.cjs
```

Run one command at a time in an isolated full checkout. Stop on missing input, hash mismatch or unexplained diff. Compare an unchanged replay with the checked-in bytes before accepting new outputs. The [packer](../../tools/characters/pack.cjs) rejects retired hashes and conflicting destinations. Keep the historical controls intact. Reuse an existing file only if the selected bytes match.

**Extend the database.** Add the job and applicable steps to the private requirement source `player.cjs` and its scoped proof through `player-evidence.json`. Register image paths and hashes in the source inventory and routing tables. For changed final images reconcile path, bytes, dimensions and SHA-256 against the [packed manifest](../../../arttools/packed_manifest.json) before the bank check. Review the intended inventory delta independently. Update the actual runtime consumer and item or actor catalog. For a new study revision, record its real provenance in the exporter. Do not label a new study with the baseline revision. Regenerate the bank and checklist. Compare the previous and new ID sets, steps, aliases, images and proofs. Verify each prior assignment survives or has an explicit reviewed replacement.

Compare the [exporter](../../tools/characters/pack.cjs) output against the [bank](character-bank.json) and the [packed files](../../../arttools/packed_manifest.json). Verify the exact path set, file sizes and hashes of the paintings independently of the [graphics checks](../../qa/rules/graphics.test.cjs). A real addition requires an explained delta and matching tests. Keep tests for missing jobs, wrong paths and changed timing. The checklist is generated. A checked study entry means evidence exists. A personal decision, a combined renderer check and a physical handset test are separate facts.

## Retain a reproducible fit

The private study folder named `in-progress` contains the production source. Keep its assets, new paintings and route maps together. Keep the retired hash inventory so an old painting cannot quietly return.

| Record | What to keep |
| --- | --- |
| Current game | The bank, paintings, shared motion and equipment code, and the tests that verify them in the current developer checkout. |
| Source | Original paintings, masks, prompts, licenses, study and private dependencies. Record the exact revision and how to locate each input without copying personal paths into Git. |
| Decisions | One entry per design and task linking the accepted view, exact revision, contact measurements and scope. Keep the original and corrected examples for documented exceptions and any unresolved problem. |
| Temporary comparisons | Isolate trial renders and builds by task. After handoff, verify that the final proof still opens and any proposed duplicate can be restored. Retain required QA evidence and referenced files. Follow [storage and recovery](../NIGHTLY.md#storage) and [project closure](../05_CODING_WORKFLOW.md#automatic-worktree-retirement). |

**Which version wins?** Use the subject record for the specific body, camera and action. The [Leather Cap decision](pilots/leather-cap.md) retains an earlier frontal silhouette. The [corrected bent elbow](measurements/frontal-equipped-grip.md) applies to the stationary doll. For the Red Tower Shield the icon uses W24, grip W26, carry and travel W30, and action W29. Keep each task’s selected input. A checked study box alone carries no personal approval.

**Later changes to poses.** The Murderer release adds the marked mantle to standing actions, seated riders and water poses. Inspect the cloak against the shoulder, neck, hands and waterline through each transition. Compare the same actor without the mark. Consult the [release-specific record](w34-methods.md#later-renderer-changes) before replaying the earlier builder.

## Acceptance and handoff

- Recheck the [locked methods](method-lock.json). Reproduce the original control and explain any approved input change before advancing a digest. Record filtered comparisons, affected combinations, failures and device limits.
- From the repository root run `node --test game/qa/rules/graphics.test.cjs` in a full checkout. Use the [fit records](README.md) to check the actual pose. Use the [verification procedure](../05_CODING_WORKFLOW.md#scope-based-criteria) for the affected consumers. Check inventory art and the [packed artwork](../../../arttools/check_packed_art.js) when images change.
- Build and inspect the real consumer with [the review protocol](../ART_REVIEW_PROTOCOL.md). Compare phone 390 × 720, landscape 844 × 390 and desktop at equal zoom. Open the images, inspect a full-speed loop and step through contacts. Verify daylight, darkness, weather, first load, cache reuse and equipment swaps as applicable.
- Record ID, source and output hashes, prompt receipt, body, outfit, view, heading, one-based frame, limitations and reviewer decision. Update the same subject record. Link publication once through [release history](../RELEASE_HISTORY.md). Keep pending physical-device evidence explicit.

## Decision log

- 2026-12-26. Consolidated the November equipment fitting measurements in [one control record](measurements/registered-equipment-controls.md). Measurements stay bound to their source poses.
