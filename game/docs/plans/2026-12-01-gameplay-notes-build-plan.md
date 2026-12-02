# December 1 gameplay build plan

**Status:** Planned. Casey accepted the eight entrance designs and the interaction proposals. This document authorizes planning only. Production assets, game implementation, verification and release are pending.

The documentation task is simple. The eventual build is complex because rare dyes change from a saved list of discoveries to consumable quantities, and because the visible entrance, collision and return landing must agree at eight existing travel points. Ship in independently verifiable increments. Begin with a playable Bilge Vaults entrance to settle the art and placement method before producing the other seven assets.

## 1. Curated dungeon entrances

Use each accepted screenshot as the visual target. Create **one large, self-contained world painting per site**, with its own structure, ground contact and irregular transparent perimeter. Recover clean artwork from the proof where practical or paint from it where the HUD, label, character or background obscures the subject. Keep the game's actual terrain, actors, water, labels and controls live. Match the camera, brush scale and opening size against an adult in the current scene.

| Site and accepted reference | What the player should recognize | Placement check |
| --- | --- | --- |
| [The Bilge Vaults](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/proofs/76306e9b29b24aedb7f8deee.webp) | A lantern under a low harbor arch, with a winch at the river | Dirt path meets the sill. Steps descend below grade. Remove the red roof and oversized cargo dressing. |
| [The Sunken Sluice](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/proofs/0a1ce2b9c4e16fea4b28d35c.webp) | A timber lock in reeds, with water on one side and a dry maintenance passage on the other | Put the travel point and return on the dry stair to the right. The character in the concept stands in the water. |
| [The Old Barrows](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/proofs/e390cae5634d9641f8daf116.webp) | A turf burial mound, broad capstone and kerbstones | The path passes between the uprights. Blend the rear into the grass. |
| [The Tanglewarren](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/proofs/143889249923ecbf0c2fa029.webp) | A passage under the root plate of a fallen tree | Keep the opening readable beside the foreground roof and canopy. |
| [Slagdeep](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/proofs/b33e02496fbce7b80b5d30e2.webp) | A furnace throat, soot-dark flues and a casting channel | The walking line reaches the furnace clear of the lava and runner. |
| [The Crystal Vaults](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/proofs/2b331c9d1178f51dda035bc5.webp) | A split violet geode in coastal shale | Keep the narrow dock, waterline and land approach usable. |
| [The Ice Halls](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/proofs/a400a81686962fc2751d3a6a.webp) | A cut blue-ice gallery with a sled by the trail | Follow the snow path from the crossing. Leave the foot of the stair clear. |
| [The Sealed Stacks](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/proofs/49609b551e412e5f6e86e61b.webp) | A recessed civic archive with a bronze grille and lit passage | Connect the threshold to the civic approach and retain the surrounding paving. |

- [ ] **Bilge pilot.** Trace the outdoor stairs, regional backing layers and foreground props in `scene_dungeon.js` and `scene_b.js`. Replace those exterior draws at Bilge with the curated image. Register its native dimensions, world scale, sill anchor, blocked footprint and dry return position together. Keep the existing dungeon ID, interior paired doorway, guide and waypoint destinations. Use foreground masking or depth ordering from the same painting where the player can walk beside it.
- [ ] **Seven-site rollout.** Once the pilot fits in the running game, repeat the method per site. Record raw sources, hashes and reproducible packing inputs through the existing art pipeline. Load the relevant packed WebP on demand and verify offline packaging. Keep reusable interior pieces and keeper landmarks.
- [ ] **Acceptance.** Walk up, enter the correct first floor and return to dry, reachable ground at all eight. Check waypoint arrival, Bilge's guided first visit, reload inside a dungeon and surface remains recovery. Inspect the actual game views for a second façade or stair, square ground patches, scale mismatch, obstructed paths and label/HUD overlap. Use direct images in chat for art feedback.

## 2. Rare dye as single-use loot

- [ ] Change the existing combat and starter/vault chest rolls in `game.js` and `dungeon_play.js` to produce a named vial in the reward. Keep the existing eligible sources and roll probabilities. Allow repeat colors because a second vial has a use. Show the vial at the source and offer explicit pickup into the bag. Reuse corpse **Take** and **Take all**. Chests currently grant before their “Take it” button closes the sheet, so make the dye claim real and recoverable on closing/reopening, without awarding the other chest contents twice.
- [ ] Store quantities per character and dye ID. Give each of the seven dyes a readable inventory icon and name. Start with a shared painted vial shape and distinct contents, using a clear visual cue for shimmer or glow. Show quantity and **Use** in the bag. Proposed application rule: one vial applies the color to this character's clothing until replaced. For a glow dye, offer clothing or the supported weapon-glow target and consume one for the chosen effect. Spend only after a valid application. No permanent palette unlock or extra gold charge for applying a looted vial.
- [ ] **Existing saves.** Proposed conversion: preserve the currently equipped appearance and grant one vial per distinct valid legacy `dyeU` entry. Version the conversion and apply it once across character load and save-code import. Keep quantities, active effects and pending claims consistent through reload and character switching.
- [ ] **Acceptance.** Force a drop from a creature and a chest. Observe zero bag change before pickup, then exactly one gain. Take one of two same-color vials, cancel a use, apply a vial, replace the color and reload. Check the last vial disappears, the effect persists, duplicate taps do not double-grant or overspend, and unrelated panels stay open. Follow the bag's capacity rules with no silent loss of the vial.

## 3. Expand the map viewport on zoom

- [ ] Extend `CartographyScreen.zoomChart` and its existing zoom, pan and anchor handling. On the first zoom-in by pinch, **+** or wheel, expand the map area to the available game viewport in the device's current orientation. Preserve the map point under the pinch midpoint or cursor across the resize. Use the map center for the button. Keep map proportions, allow panning to each edge, and expose **Done** plus usable zoom controls inside the safe area.
- [ ] Apply the same viewer to world, region, town and dungeon maps, the cartographer's consultation, the Grand Atlas and the zoomable coastal sketch. Keep the corner minimap as navigation HUD. Return to the originating view with its region, floor, selection and consultation context intact. A pan or pinch must not select a destination, start a waypoint or buy a chart.
- [ ] **Acceptance.** Follow a road from the center to the edge in landscape and portrait. Check pinch, drag, wheel, buttons, rotation and dismissal. A cartographer preview returns to the same chart. Exploration coverage, owned maps and valid waypoint actions still work.

## 4. Equip by dropping on the paperdoll

- [ ] Make the whole worn-gear panel a valid target for equippable bag items. Resolve the slot from the item, highlight it during a drag, and call the same equip action used by the item sheet. Retain the existing slot picker, tap-to-equip, swap and take-off flows, and support dropping directly onto the matching slot. A drop onto a specific incompatible slot gives feedback and leaves the loadout intact.
- [ ] Give the slots a dark leather finish, fine stitching and faint stamped silhouettes. Keep labels, equipped icons and focus/selection highlights legible at phone size. Use mouse and touch pointer handling that distinguishes a drag from scrolling the bag. Handle cancellation and release outside the panel.
- [ ] **Acceptance.** Equip boots by dropping them over the torso, swap a weapon, try a trophy and a dye, cancel a drag, scroll the bag, then use the old slot picker. Verify the correct item, stats, world appearance and saved loadout. This UI treatment gets a direct preview.

## 5. Directional road signs

- [ ] In `scene_cartography.js`, identify each physical junction and its outgoing road branches before placing a sign. Consolidate posts belonging to the same junction and preserve distinct nearby junctions and journal-page interactions. Assign each reachable destination to the branch a traveler actually follows out of the junction. Inspect the local road segment beyond the junction footprint so a roadside post's first sideways step or a town's compass bearing cannot reverse a board.
- [ ] Paint signpost image variants for the actual surveyed layouts, including turns, forks, T-junctions and four-way crossings in their required orientations. Choose one matching multi-board post per junction. Feed the post image, existing directions text and temporary path arrows from the same branch/destination data. Group town names that share the same exit and retain relevant local directions such as ferries.
- [ ] On tap, open the familiar text box and draw a labeled arrow on each indicated road, aligned with its first visible stretch. Place the box clear of the paths. Keep markers anchored as the camera moves. Fade arrows and names out by ten seconds, restart that interval on another tap, and clear them on scene change. Keep active waypoint guidance independent.
- [ ] **Acceptance.** Inspect a bend where the road initially leads away from the town's compass bearing, a fork, a four-way junction and nearby separate intersections. Walk the indicated branches. Check one post per junction, board orientation, legible town names, agreement with the text, expiry and retap.

## 6. Conversation reach

- [ ] Use **1.75 tiles** for talking to a person, measured from visible feet. Apply it to the nearby-candidate filter in `scene_b.js` and the final contact check in `interaction_rules.js`, including tap and interact controls. Keep the clear-line and blocked-corner rules. Scope by action so combat, object use, boarding and counter-only transactions retain their current requirements.
- [ ] **Acceptance.** Talk across an open one-tile diagonal, check just inside and outside 1.75 tiles, and try the same exchange through a wall and a blocked corner. In a crowd, tapping the intended person opens their dialogue. Exercise a guide, a moving NPC and a counter service.

## Verification and release when implementation is authorized

Use focused rule checks for loot, migration, route branches and interaction distance. Reuse the cartography, equipment and dungeon browser scenarios for the affected controls and player journeys. Inspect representative gameplay captures at 390×720, landscape phone and desktop sizes, with WebKit emulation for touch/layout risk. These are implementation checks. Standalone art previews go directly in chat under the [art review rule](../03_ART_STYLE.md#art-previews).

For each increment, reconcile the owning gameplay/art descriptions, run the checks selected by the [coding workflow](../05_CODING_WORKFLOW.md), and let exact-commit CI determine release coverage. Shared save, movement, input or packaging changes may select the full gate. Verify the published commit, HTML hash and affected live flow. Record release evidence and close milestones only after verification.
