# Character rendering

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#character-art-and-fitting) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Open the [character register](../character-assets/README.md) first. It owns measurements, revisions and approvals. This page covers runtime composition. A cached image must still match the actor’s appearance, equipment and mount. See the [artwork index](../ARTWORK.md) for sources.

**Code**  [character_identity.js](../../src/character_identity.js) · [character_field.js](../../src/character_field.js) · [character_armed.js](../../src/character_armed.js) · [character_portrait.js](../../src/character_portrait.js)

**Checks**  [graphics.test.cjs](../../qa/rules/graphics.test.cjs) · [performance.test.cjs](../../qa/rules/performance.test.cjs) · [performance.cjs](../../qa/journey/performance.cjs)

## Motion and cache reuse

**Field and cinematic detail.** The adult reference for gameplay is 108 pixels at every camera zoom. Keep the 72-pixel registration for dimensions, anchors, footsteps, waterlines and contact tests. Render the accompanying image directly from the fitted source, including the completed armed pose. The FIFO budget charges both images. Equivalent gait samples can share immutable detail, silhouettes and edge masks. Match both the costume raster and contact sample before reusing foot positions. Keep separate frame numbers and contact arrays. A rider or swimmer requests ordinary movement art only as a fallback. Scripted Marigold scenes, monastery performances and town work scenes use separate keys for native crops. A standing turn has a 330-pixel source reference and a walk has 182. The stage and screen still determine how many pixels are visible. Neither the Bag doll nor its equipment artwork changes.

**World movement.** The field rider can reuse the last cached mounted pose during a gait change only for a matching appearance and breed. Playable swimming has a distinct frame key so the scripted rescue keeps its original fit. Wading uses the projected foot origin for the waterline and the displayed foot contacts for splashes. The scene supplies a live wading stance on foot. Cast reservation checks that stance again using the actual surface beneath the actor. Dry ground, boat access, guide routes and saved locations retain their existing definitions.

The W34 pipeline connects CharacterIdentity, CharacterField, CharacterArmed and CharacterPortrait through a shared bounded CharacterBank. The offline packer filters retired paths before hashing, copying and manifest generation. W10 gait uses collision-limited distance and physical sole heights. The browser still uses 24 timing slots. Weighted attack keys are resolved continuously. The [method register](../character-assets/w34-methods.md) owns regeneration, custody and comparison instructions. See the [W34 release](../RELEASE_HISTORY.md#w34-player-and-npc-art) for verified package details. Complete verification plans retain all paths and reasons using level 9 deflate under the existing size limits.

The town rendering changes let CharacterField copy pixels from the newest equivalent walking or running frame in its existing FIFO cache. The key includes appearance, activity, direction and both cloth and identity steps. The destination owns a distinct canvas, anchor and gait metadata. Evicting the indexed canvas removes the lookup. The scene keeps the wider sprite loading bounds when rejecting distant props and preserves harbour and upper-floor exceptions.

## Painted character system

The [character register](../character-assets/README.md) owns the fits. The underlying two-body wardrobe has six outfit families. Six fitted identities have their own skull, face, hair and headwear registrations for the doll and five world projections. Three build widths and the named actor’s height are separate appearance inputs. Named illustrations and fitted portrait crops serve different surfaces.

The [gait clock](../../src/actor_rig.js) samples 24 phases per stride. The [field compositor](../../src/character_field.js) resolves the cloth sheet and identity separately. Identity uses 12 walking steps or 14 running steps. An armed pose uses its own bearing lookup. Check the [gait records](../character-assets/gait.md) before comparing a study to a current pose. Distance travelled, stride and wearer scale control the phase. Inspect shoulders and feet in the actual authored pose for the requested heading. Actions have separate pose registrations for attacks, bow, crossbow, casting, book, block, hit and fall. Directional weapon and shield projections preserve the correct hand and foreground order.

The 300 × 450 frontal doll uses the registered raised arm for an equipped primary. The item supplies its physical length and fitted pivot. Outfits, build width, glove finish and front fingers follow the selected arm. Removing the primary restores the resting figure. The shield and the book or orb resolve through their own attachment rules. [Exact dimensions and draw order](../character-assets/measurements/frontal-equipped-grip.md)

World and doll composition use bounded caches, lazy atlas decoding and semantic material masks. CharacterField evicts the oldest composed frame when it exceeds 768 entries or 16 MiB. It allows 32 material cells and 48 MiB of decoded assets. Preserve verified skin, hair, trim and garment boundaries. For cache or readiness changes consult the current [scene compositor](../../src/scene_b.js) and [two-body source selection](../../src/painted_two_body.js).

Dojo students use the shared painted human attack, recoil and recovery poses. The roster still owns names and appearances. Lessons pause ambient sparring and frame the active participants. The packed fighter sheet was retired.

## Decision log

- 2026-12-28. Read the painted silhouette and foot contacts together and avoid composing unused travel poses. Keep both field registration and cinematic crops unchanged.

- 2026-12-28. Separate displayed detail from pose registration to preserve contact, identity and the existing frame budget at every zoom.

- 2026-12-27. Use the current travel frame keys and cache limits when comparing captures. Keep authored sheet counts separate from the gait clock. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
