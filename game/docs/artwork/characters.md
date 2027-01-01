# Character rendering

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#character-art-and-fitting) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Open the [character register](../character-assets/README.md) first. It owns measurements, revisions and approvals. This page covers runtime composition. A cached image must still match the actor’s appearance, equipment and mount. See the [artwork index](../ARTWORK.md) for sources.

**Code**  [character_identity.js](../../src/character_identity.js) · [character_field.js](../../src/character_field.js) · [character_armed.js](../../src/character_armed.js) · [character_portrait.js](../../src/character_portrait.js)

**Checks**  [graphics.test.cjs](../../qa/rules/graphics.test.cjs) · [performance.test.cjs](../../qa/rules/performance.test.cjs) · [performance.cjs](../../qa/journey/performance.cjs)

## Motion and cache reuse

**Field and cinematic detail.** The adult reference for gameplay is 108 pixels at every camera zoom. Keep the 72-pixel registration for dimensions, anchors, footsteps, waterlines and contact tests. Render the accompanying image directly from the fitted source, including the completed armed pose. The frame budget charges both images. Equivalent gait samples can share immutable detail, silhouettes and edge masks. Match both the costume raster and contact sample before reusing foot positions. Keep separate frame numbers and contact arrays. A rider or swimmer requests ordinary movement art only as a fallback. Scripted Marigold scenes, monastery performances and town work scenes use separate keys for native crops. A standing turn has a 330-pixel source reference and a walk has 182. The stage and screen still determine how many pixels are visible. Neither the Bag doll nor its equipment artwork changes.

**World movement.** The field rider can reuse the last cached mounted pose during a gait change only for a matching appearance and breed. Playable swimming has a distinct frame key so the scripted rescue keeps its original fit. Wading uses the projected foot origin for the waterline and the displayed foot contacts for splashes. The scene supplies a live wading stance on foot. Cast reservation checks that stance again using the actual surface beneath the actor. Dry ground, boat access, guide routes and saved locations retain their existing definitions.

The W34 pipeline connects CharacterIdentity, CharacterField, CharacterArmed and CharacterPortrait through a shared bounded CharacterBank. The offline packer filters retired paths before hashing, copying and manifest generation. W10 gait uses collision-limited distance and physical sole heights. The browser still uses 24 timing slots. Weighted attack keys are resolved continuously. The [method register](../character-assets/w34-methods.md) owns regeneration, custody and comparison instructions. See the [W34 release](../RELEASE_HISTORY.md#w34-player-and-npc-art) for verified package details. Complete verification plans retain all paths and reasons using level 9 deflate under the existing size limits.

CharacterField can copy pixels from the newest equivalent walking or running frame in its existing cache. The key includes appearance, activity, direction and both cloth and identity steps. The destination owns a distinct canvas, anchor and gait metadata. Evicting the indexed canvas removes the lookup. The scene keeps the wider sprite loading bounds when rejecting distant props and preserves harbour and upper-floor exceptions.

### Character loading safeguards

**Selected appearance.** The [region preload](../../src/scene_a.js) no longer fits a placeholder hero while preparing the roster. The [entry gate](../../src/scene_b.js) still requires the selected character on ship and land, the same nearby residents and the same foot contacts. A missing required layer must keep the gate closed. The two decode slots and 112 MiB image cache are unchanged. Skipping the placeholder avoids warming 35.96 MiB of generic sources when unused. Reordering first use can cause more repeat sheet requests in crowded areas. Check total admissions and the time to a playable field separately.

**Private fitting canvases.** [Field movement](../../src/character_field.js) fits a copy of a cloth cell. Once the finished frame and detail have their own pixels, the copy or an evicted material cell can become the next spare. Keep one spare per native size. The [head renderer](../../src/character_identity.js) can reuse an evicted projection and a separate hair comparison cell. Reset each surface before drawing, including the transform and transparent background. Source sheets, completed frames and shared detail stay with their original owners.

The [cloak template](../../tools/character-armed/runtime.js) keeps one donor canvas and three masks with a shared work queue. Clear the active mask area for each synchronous fitting. Read only the queue entries written during that fit. These workspaces sit outside the image and frame counters. Replace a spare if its 2D context is unavailable or explicitly reports a loss. [Graphics tests](../../qa/rules/graphics.test.cjs) cover turnover, missing inputs, lost contexts and an empty body following a fitted cloak.

An image request that never settles releases its slot after 60 seconds. A late result cannot overwrite the retry or update the ready cache.

**Mounted frames.** For stride, turning and seated rider sheets, request the original WebP and decode its blob to a bitmap in the existing character bank slot. Copy native pixels to the usual tile or identity canvas before scaling. Keep the HTML image decoder for direct scaling such as tack. A rejected or wrong-size bitmap uses that same fallback within the original deadline. Close late, invalid and evicted field-only bitmaps. Allow an asynchronous composition to finish with a borrowed source after eviction. Portraits, hoof corrections, tack tint, pose clocks and the previous mounted pose all keep their existing rules.

Measure the largest synchronous composition of a new mounted frame separately from its network and decode time. Painter high-water readings combine base, gait and fitting stores from a single reply. Temporary image bytes include pending decoded sources and reserved fitting space. See the [local recorder](../01_ARCHITECTURE.md) for the limits of these measurements.

The [character bank](../../src/character_bank.js) starts at most two source images at once, from the initial request through decoding. A visible miss can promote an existing queued sheet. Alternate that priority with the oldest waiting request so entry and portrait composition can finish. Aliases for the same file share one promise. A failed decode frees its slot and keeps the existing four-second retry delay. Entry still requires the selected body and identity.

**Gait storage.** Walking and running use the same original files. For registered sheets, store only the [native clothing bounds](../character-assets/renderer-revisions.md#compact-w26-movement-sources) and restore the offsets before fitting. The worker uses the same bounds and a separate 20 MiB gait cache. If the dimensions differ or the browser cannot pack the image, keep the decoded original. Whole turn sheets preserve transformed cloak sampling. [Equipment fitting](../character-assets/field-movement.md) also reuses native hand and cut samples.

Read `decoding`, `queued` and `peakDecoding` separately from `pending`, which includes motion jobs. The bank counts admissions, evictions, bytes admitted and evicted, and decode failures for the lifetime of the page. The retained budget includes space reserved for the compact bitmap and for an extra canvas when transfer is unavailable. `sourceBytes` counts the original nominal pixels admitted, in bytes. `admittedBytes` measures the images that entered the cache after packing. `peakBytes` estimates retained and reserved bytes plus one incoming original. All estimates use width × height × 4. They exclude other concurrent decodes, borrowed references, worker surfaces and browser overhead. The [queue tests](../../qa/rules/graphics.test.cjs) also exercise a portrait-sized composition that deliberately exceeds the retained cache.

**Phone comparison.** A named field face uses its own turn sheet. The [identity renderer](../../src/character_identity.js) can skip generic hair and dye sources for that projection. Reusing an exact, complete standing or seated NPC pose refreshes its place in the [frame cache](../../src/character_field.js). It remains evictable within the same 768-frame and 16 MiB limits. Cinematic poses and incomplete equipment keep their original order.

**NPC warmup.** When a resident has a dedicated turn sheet for the equipped headwear, [field entry](../../src/character_field.js) requests that sheet and the fitted clothing. Missing required art still blocks entry. A different hat can restore the generic face and hair requirements. Player warmup and portraits keep their full file lists. Trials P and S retain the earlier NPC warmup for comparison.

Compare trials R and S at matched distances. P and S retain the earlier character requests and eviction order. S and R share the same room renderer. `readmissions` counts successful admissions of a file previously admitted on this page. `readmittedBytes` is their nominal pixel cost, already included in `admittedBytes`. Aliases share the same history. A cache hit, an in-flight request and a failed decode add nothing. These counters cannot establish how much data the browser fetched or retained.

**Exterior views.** For a public room seen from the street, [the scene](../../src/scene_b.js) updates the resident’s pose before deciding whether to request costume artwork. Check every visible opening on the same floor against the full registered cell, allowing for clothing, facing, scale, offsets, the shadow and any wider previous pose. Compare the earliest layer depth with [the opening](../../src/scene_town_windows.js). Keep the usual drawing path whenever the pose might appear. Attacks, drawn guards, mounts and sparring retain their existing checks. Chairs and trade displays still pass through the window renderer independently. The [field checks](../../qa/rules/field-hud.test.cjs) compare the resulting layers with the original requests in P and S.

## Field equipment and actions

**Field equipment.** Follow the [field movement register](../character-assets/field-movement.md) for templates and recovery. Keep the original unarmed walking and running paintings. Attach the packed gear to the back during travel. While a hostile pursues the player, or a fight is live, show guard at rest and draw the weapon and shield on the moving stride. Selecting a target can prepare the artwork without changing the stance. When a pursuit ends and no fight is active the gear returns to the back.

The scene passes a [temporary cue](../../src/rendering/field_intent.js) and the [resolved appearance](../../src/rendering/field_look.js) to the [motion selector](../../src/rendering/field_motion.js). A committed Technique selects the stroke, bearing and release clock. The player and NPC use the same camera convention. Keep the [shared world anchor](field.md#shared-camera-and-world-placement) when fitting a new pose. Check the feet, shadow and name while the camera moves. The [painter](../../src/rendering/field_painter.js) projects the rigid item from the grip in the current pose. It compares body depth with the shield rim and blade before reducing the finished sprite. A two-handed hold may put a shield or other item back on its sling. The [casting line](../systems/fishing.md#two-handed-cast) uses both registered palms and the projected tip of the fishing pose. A bite preserves the settled hold.

The [strip cache](../../src/rendering/field_strips.js) keeps up to 16 MiB of completed, cropped field and detail cells. It is shared by equivalent outfits. Original field frames, decoded sources and scratch space are separate. Prepare only the requested appearance and direction. Reuse the guard when the first moving pose is still loading. A completely new loadout may briefly show the ordinary body until a fitted pose arrives. Never advance combat, play a hit again or change actor identity to cover a late frame. Equipment and identity changes select a new key. Missing source requests can be attempted again after the failure delay. A worker without the required canvas support falls back to small batches on the page.

Scripted scenes, the doll, training, injuries, seating, swimming and mounted poses retain their own artwork. Verify the [bank and excluded sheets](../../qa/rules/field-art.test.cjs), [appearance mapping](../../qa/rules/field-look.test.cjs), [combat cues](../../qa/rules/field-intent.test.cjs), [surface and fishing poses](../../qa/rules/field.cjs) and [live Technique controls](../../qa/journey/boost.cjs) together.

Visible strikes can interrupt preparation between keys. Start the active gait at its requested phase and prepare the other speed on the same bearing when capacity permits. The cache charges incomplete strips as each cell arrives. If necessary it can discard a paused prefix and resume from its original start. A new direction or equipment change can still cause a short hold on the first step. The [cache tests](../../qa/rules/field-art.test.cjs) cover pressure, interruption, invalid cells and missing frames.

## Painted character system

The [character register](../character-assets/README.md) owns the fits. The underlying two-body wardrobe has six outfit families. Six fitted identities have their own skull, face, hair and headwear registrations for the doll and five world projections. Three build widths and the named actor’s height are separate appearance inputs. Named illustrations and fitted portrait crops serve different surfaces.

The [gait clock](../../src/actor_rig.js) samples 24 phases per stride. The [field compositor](../../src/character_field.js) resolves the cloth sheet and identity separately. Identity uses 12 walking steps or 14 running steps. An armed pose uses its own bearing lookup. Check the [gait records](../character-assets/gait.md) before comparing a study to a current pose. Distance travelled, stride and wearer scale control the phase. Inspect shoulders and feet in the actual authored pose for the requested heading. Actions have separate pose registrations for attacks, bow, crossbow, casting, book, block, hit and fall. Directional weapon and shield projections preserve the correct hand and foreground order.

The 300 × 450 frontal doll uses the registered raised arm for an equipped primary. The item supplies its physical length and fitted pivot. Outfits, build width, glove finish and front fingers follow the selected arm. Removing the primary restores the resting figure. The shield and the book or orb resolve through their own attachment rules. [Exact dimensions and draw order](../character-assets/measurements/frontal-equipped-grip.md)

World and doll composition use bounded caches, lazy atlas decoding and semantic material masks. CharacterField evicts the oldest composed frame when it exceeds 768 entries or 16 MiB. It allows 32 material cells and 48 MiB of decoded assets. Preserve verified skin, hair, trim and garment boundaries. For cache or readiness changes consult the current [scene compositor](../../src/scene_b.js) and [two-body source selection](../../src/painted_two_body.js).

Dojo students use the shared painted human attack, recoil and recovery poses. The roster still owns names and appearances. Lessons pause ambient sparring and frame the active participants. The packed fighter sheet was retired.

## Fitting a new pose

Both character renderers [measure the crown](../character-assets/renderer-revisions.md#clothing-measurements-and-dye) through the end of the first qualifying run. A registered body height lets them skip the scan for the feet. With no height, measure the full silhouette. During garment tinting, test each row against the original inclusive dye limits before reading pixels. Keep fractional offsets and each renderer’s metal coverage. The [fitting checks](../../qa/rules/field-look.test.cjs) exercise both paths, including plate and chain hems. Cache sizes and eviction order stay unchanged.

## Companion appearance

Tamsin’s portrait and turn sheet follow the world’s main character, even while a supporting character is active. Use the mariner pair for a female main character. A male main character keeps the original pair. Keep one actor identity and one script across the deck, town and story scenes. See [Tamsin](../character-assets/person.md#tamsin) for packing measurements and review evidence.

## Decision log

- 2027-01-01. Select both authored views from the same main character when creating the actor or opening the portrait.

- 2026-12-31. Decode large mounted sheets before their first crop without expanding the bank or the two decode slots. Preserve native intermediate canvases and observe painter memory from existing replies.

- 2026-12-30. Skip redundant height and dye reads on a new fit while preserving garment masks, registration and cache limits.

- 2026-12-30. Keep compact gait storage under the existing image budget. Preserve original pixels when copying fails and keep scaled turns whole.

- 2026-12-30. Fit the selected hero during entry. Keep failed layers retryable, including on the ship.

- 2026-12-30. Reuse private cloth, head and cloak workspaces to reduce temporary allocations during movement and entry. Preserve the original crop, dye, registration and completed poses.

- 2026-12-30. Match NPC warmup to the face used in the field so generic portrait sheets do not displace active costumes before a portrait opens.

- 2026-12-30. Avoid preparing a resident’s costume when no visible opening can show it. Keep the original actor depth, artwork and pose timing.

- 2026-12-29. Skip unused sources for named field faces and refresh complete standing and seated resident poses. Compare repeated sheet admissions without changing the image budget, entry checks or artwork.

- 2026-12-29. Planned a two-request limit on character sheet decoding. The retained cache budget alone did not bound simultaneous decodes. Keep the original sheet detail and [exact stowed pose recovery](../character-assets/field-movement.md#appearance-continuity).

- 2026-12-29. Confirm field equipment is live and check new fittings against the shared world anchor.

- 2026-12-29. Used both hand positions for the cane and corrected the color of the plate exposed by a shorter haircut.

- 2026-12-29. Planned separate travel and combat carries on the existing stride. Kept hand and shield projection independent of the painted body and registered the field package exclusions.

- 2026-12-28. Read the painted silhouette and foot contacts together and avoid composing unused travel poses. Keep both field registration and cinematic crops unchanged.

- 2026-12-28. Separate displayed detail from pose registration to preserve contact, identity and the existing frame budget at every zoom.

- 2026-12-27. Use the current travel frame keys and cache limits when comparing captures. Keep authored sheet counts separate from the gait clock. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
