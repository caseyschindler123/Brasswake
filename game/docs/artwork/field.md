# Field rendering and performance

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#scenery-and-rendering) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Keep background effects and cache work separate from movement, timing and contact. Consult [art direction](../03_ART_STYLE.md), [creature animation](../CREATURE_ANIMATION.md) and [character registration](../character-assets/README.md) for the approved visuals.

**Code**  [effects.js](../../src/rendering/effects.js) · [field_projection.js](../../src/rendering/field_projection.js) · [field_captions.js](../../src/rendering/field_captions.js) · [projected_terrain.js](../../src/rendering/projected_terrain.js) · [scene_landscape.js](../../src/scene_landscape.js) · [scene_town_windows.js](../../src/scene_town_windows.js) · [scene_environment.js](../../src/scene_environment.js) · [scene_b.js](../../src/scene_b.js)

**Checks**  [boost.cjs](../../qa/journey/boost.cjs) · [field-motion.cjs](../../qa/journey/field-motion.cjs) · [field-hud.test.cjs](../../qa/rules/field-hud.test.cjs) · [daylight.test.cjs](../../qa/rules/daylight.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [wildlife-motion.test.cjs](../../qa/rules/wildlife-motion.test.cjs) · [performance.cjs](../../qa/journey/performance.cjs)

Start with [shared camera and world placement](#shared-camera-and-world-placement) when adding a field layer, changing an anchor or investigating movement.

## Painted combat actions

**Directional actions.** [CombatVisuals](../../src/rendering/effects.js) assigns an effect to each of the 90 live attack and ability IDs. [The scene](../../src/scene_b.js) requests one [packed sheet](../ARTWORK.md#directional-combat-art) at field entry without invalidating the ground cache. Keep older lessons and battles on their existing route when there is no live action definition.

- Copy the world origin, target, phase and duration at the combat event. The painter owns temporary cues only. Combat owns mana, SQL, hit rolls, movement, delays and damage. A switch of scene clears the cues. A failed or interrupted cast must leave no travelling shot.
- Paint on the overlay above the people layer. Project both endpoints again on every frame through the same camera as the actor. Keep floor marks on the ground, overhead effects upright and trails behind the release. Scale Force Wave from the caster using both projected tile axes. Secondary hits and delayed ticks use the targets supplied by combat.
- Preserve the stock performance and one release. The live swing still carries sound. Skip its legacy slash or projectile when an action already has a painting. Ordinary contacts use a small steel fleck. Heavy sweeps and thrusts keep the landing angle as their accents fade. Throws turn in flight, stop on impact and pull away on retrieval. Reduced effects disable the spin and extra dust.
- A creature’s charge follows its head or registered jaw. Paint its arrows and spells at the collision system’s actual flight coordinates. Preserve line, cone, mark and visibility checks. Aim the return shot toward the player even on a rotated view.

**Checks.** Run `node --test qa/rules/field-hud.test.cjs` from the game directory for all action IDs, motion limits, eight bearings, missing art, interruption and duplicate shots. On a current managed package run `npm run play -- phone-webkit combat-cast-retrieve` for a real SQL answer, Fireball and Axe Hurl. Inspect the field and overlay together at 390 × 720, landscape and desktop. Repeat [field motion and paired timing](../BROWSER_DEVELOPMENT.md#field-motion) after a change to drawing cost.

## Wildlife

**First use on the coast.** Once the required sheets for region 1 are ready, start the optional [six-row copy](../ARTWORK.md) of the walking atlas. It adds 3,379,200 nominal RGBA bytes if loaded. The Tallyport route through the market and stadium uses rows 1, 3, 36, 2, 37 and 34 of the 57-row original. The copy stores them in ascending order. Keep each 100 × 88 crop at native scale and key it by the original coordinates. A late copy never replaces an existing frame or invalidates a building. Missing or malformed copies and other rows use the required original immediately.

The first uncached measurement of a creature can include a synchronous decode at the first silhouette read or draw. Measuring bounds in advance alone moved that pause to the next draw. Check both the first visit and the return. Keep a separate control away from the coast. [Mounted frames](characters.md#motion-and-cache-reuse) have a different source path.

**Regional wildlife.** [Outdoor bird opportunities](../../src/scene_landscape.js) are spaced 24–40 seconds apart, averaging 32 seconds. An encounter is at most three birds. A solo raven or pigeon can approach a visible canopy, land briefly and take off. Wingbeats and facing use each flyer's projected path, including its height changes. The smaller flight sprites retain the feather detail in the effects atlas. Landed ravens and pigeons use their existing painted creature facings. Some visible trees already hold a lone raven or two or three pigeons. At about two tiles from the trunk, the birds take off in staggered directions away from the player. Each occupied tree has a two-minute cooldown. Birds eventually leave on their own if nobody approaches.

| Region | Birds | Daylight butterflies |
|---|---|---|
| 1 Tallyport | Harbor Gull flocks near water | Open grass and coastal verges |
| 2 Brackwater | Mallard flocks near water | Open grass and marsh banks |
| 3 Haverly | Solo Fell Hawk | Meadows |
| 4 Four Fords | Solo Fell Hawk or Mallard flocks near water | Open pasture |
| 5 Cinderwick | Solo Raven | Excluded |
| 6 Kell | None | Excluded |
| 7 Highwatch | Solo Raven | Excluded |
| 8 Aldermoot | White Pigeon flocks, with occasional solo perches | Excluded |

Butterflies are ivory or sulphur-yellow and only appear on open grass in the four warmer regions, at intervals of 18–35 seconds when a sampled tile is suitable. They disappear on entry into Highwatch or Aldermoot, the two northernmost regions in the geography survey.

## Motion and labels

**Human depth.** Keep terrain on its world grid. The existing screen overlay draws the [higher-detail people](characters.md#motion-and-cache-reuse) at their registered size before it draws labels. After the first visible person, mirror scenery drawing operations onto the overlay as an alpha mask. Each operation hides only the people behind it. Preserve paths, patterned fills, floor clips and wall fades without reading back or copying a full canvas per person. Apply weather and lighting over the composed view. Map absolute transforms from terrain backing pixels to overlay pixels at the current zoom and device scale. Blend the reveal raster atop existing people so partially transparent leaves and walls retain their color and an opaque section still hides nearby people. The monastery performance check covers and uncovers the player with the actual stall pattern and checks the fade, boots and a bystander separately.

**Obstacles and sightlines.** The [visibility setting](../systems/menus.md) clears the area around the head and torso. A tall obstruction regains opacity near the boots to show its base. Keep low physical barriers visible at every setting, including the stair guards in the Harbour Training Hall, terrace rails, fences and low counters. Town walls and dividers up to 1.15 metres stay opaque. Set the height from the physical fitting. A long tabletop can occupy many pixels without hiding the player’s head.

The [Tallyport renderer](../../src/scene_tallyport_architecture.js) and [regional renderer](../../src/scene_regional_diagonal.js) share the low barrier rule. On entry the roof lifts. The foreground, including the moving door, drops to a solid 0.48 m sill. Interior screens and courts drop to 0.64 m. Full rear walls support the windows, lamps and [fitted shelves](../ARTWORK.md#fitted-shop-art). Keep separate caches for full-height previews and exposed occupied ends. Outdoor occlusion still uses the foreground mask. During the harbour walk, a separate roof hiding Tamsin as they round a corner uses the same visibility settings. Give the player priority if both are behind that roof. [Households](../../src/scene_household_diagonal.js) keep their terrace guards visible. Collision still comes from the original floor and doorway measurements. The [grounds journey](../../qa/journey/grounds.cjs) checks both the closed edge and the open passage beside the dojo stairs.

**Reveal centre.** In the diagonal camera, project the hero at the elevation of the current surface plus the body offset for standing, swimming or riding. Apply the camera snap correction once. Share that focus with the building cutaway even when a lesson moves the camera. A creature uses its interactive nameplate or stays unlabeled when obscured. Suppress the small red fallback caption to keep one visible target per creature.

**Field labels.** Align the tracked task with the top of the minimap. A short geographic name below the map fades after ten seconds. Preserve the same timer across floors and shop entrances. Keep pursuit, danger and recommended skill visible independently. Reserve the centre banner for creature territory. The [field checks](../../qa/rules/field-hud.test.cjs) cover expiry and tournament countdowns across a new year.

**Creature motion and attacks.** `creature_motion.js` and `creature_gaits.js` supply distance-driven directional gait and attack pose. `creature_attacks.js` assigns ordinary attacks by species or profile, with encounter-specific scripts retaining their authored behavior. `live_combat.js` owns attack timing and release. The scene advances released flights on active world time, using the same physical sight masks as the player. A flight can strike once, expire or stop at cover. Relocation clears flights. Use the visible movement and cover scenarios alongside the balance harness.

Rendered NPC head/silhouette geometry owns name placement (12 CSS px). Actor separation uses ground shadows plus a softened subpixel dark edge after Casey's capture feedback. Actor frame/head/body caches are bounded; creation transforms only needed head cuts rather than whole hair atlases. `previewHuman` renders actual directional avatars. Environment effects draw visible areas only; architecture decoration leaves compiled structural masks authoritative.

The [shop atlas](../ARTWORK.md#fitted-shop-art) replaces the old inventory clusters beside merchants. Anchor the counter at its nearest vertical edge. Project each face along its own floor axis and mirror the long edge for a side aisle. Keep the clickable workbench surface over the visible bench.

## Shared camera and world placement

While walking, a rock should stay on the same patch of grass, a name should stay over its owner and a tap should select the object under it. Use one camera calculation for each frame. A new layer can have its own drawing pass without choosing its own camera or rounding the position again.

| What moves | Where to start | What to preserve |
|---|---|---|
| Ground, paving and static detail | [Projected terrain](../../src/rendering/projected_terrain.js) and [terrain budgets](#terrain-and-frame-cost) | Project padded ground once. Move cached diamonds on the backing grid. Keep water and animated details separate. |
| Rocks, walls, stumps and signs | [Scene view](../../src/scene_tallyport_view.js) and [mountain surfaces](../MOUNTAINS_AND_CAVES.md#regional-ridge-faces-and-foothills) | Use the shared projected contact. Snap the anchor once with the layer helper. Preserve depth and the foreground mask. |
| People, shadows and reveal effects | [Motion and labels](#motion-and-labels) and [field equipment](characters.md#field-equipment-and-actions) | Keep pose offsets local. Apply camera compensation to the player, personal light and reveal together. Changing a sprite pivot to counter camera motion breaks other poses. |
| Names, loot and combat controls | [Field projection](../../src/rendering/field_projection.js) and [captions](../../src/rendering/field_captions.js) | Preserve fractional CSS positions. Move the clickable control with its text. Leave the HUD and minimap in screen space. |

[Field projection](../../src/rendering/field_projection.js) owns the grid of three backing pixels per logical unit, camera bounds and interactive anchors. Resolve half-pixel ties consistently even when subtracting large coordinates. On dense screens where a backing pixel covers several display pixels, align the world origin to the nearest display pixel and shift the canvas by the remaining fraction. Reserve one backing pixel at the far edges. Mirror the shift in overlay pixels for people, masks and lettering. Translate world controls by the same CSS distance and read taps against the canvas rectangle. Clear the display adjustment when leaving the overworld. Diagonal dungeons and estate rooms use the same backing grid. The rescue ship retains continuous deck motion. Keep movement, paths and saved positions continuous.

Use `FieldProjection.pixel` for backing-grid alignment and `FieldProjection.place` for world controls. The shared view already carries the dense-display adjustment. Applying it twice, dropping it from a mask or rounding each label to a whole CSS pixel makes layers move in different steps. Keep [world zoom](../systems/menus.md) between 115% and 200% and test the minimum first.

The [camera](../../src/scene_tallyport_view.js) records the difference between the continuous view and its rounded ground position. Use that difference for the player, shadow, transparency circle and [personal light](../../src/scene_environment.js). Keep pose offsets, camera lookahead and depth order. NPCs, lamps and fires stay aligned with the scenery. The [movement and lighting checks](../../qa/rules/daylight.test.cjs) cover fixed poses in all four screen directions, an off-center view and noon.

[Field captions](../../src/rendering/field_captions.js) reuse painted text for signs, interaction hints, floating numbers and world labels. Retain at most 32 captions and 3 MiB of estimated pixels. Clear them when fonts finish loading or the world resets. Use direct lettering if a surface is unavailable or over budget.

Before handoff, follow the [field motion checks](../BROWSER_DEVELOPMENT.md#field-motion) and [paired timing procedure](../BROWSER_DEVELOPMENT.md#field-timing). A still image can confirm a contact point but cannot show vibration.

## Outdoor sunlight

Morning light warms the field, clears at noon and turns amber in the afternoon. Rain, mist, ash and snow soften the color. The outdoor tint fades indoors. Dungeons retain their own light. Lamps and fires glow at night.

Partly cloudy skies also soften outdoor warmth. Regional leaf color and ground cover follow a smooth seasonal transition. Spring reaches the south earlier, and northern trees turn earlier in autumn. Snow on the ground can persist through a clear spell and thaws faster on exposed ground. Crop appearance uses weather at the plot. A snow overlay never authorizes a crossing. See [regional weather](../world/calendar.md#regional-weather).

Keep the original contact shadows beneath characters and creatures at every hour. The renderer projects no extra shadow from actors or trees. To check this, compare the same outdoor scene in morning and afternoon with reduced effects off. The light should change while the shadows stay close to the feet. See [field lighting](../../src/scene_environment.js) and [daylight checks](../../qa/rules/daylight.test.cjs).

## Terrain and frame cost

World construction samples only the noise layers that can still affect the terrain and biome. Keep the original seed, row order, yield points and exact thresholds. Compare every terrain, biome and region byte before changing this pass.

**Landscape.** [Vegetation](../../src/rendering/landscape.js) records tree choices by rooted cell and ground plants by 16-tile chunk. Assign a plant to its drawn chunk after applying its offset. Keep its original anchor for clearing trails and orchards. Apply the 110-plant cap before those clearings. Save the original habitat choices so a revisit never consults a changed field. Recompute fractional positions, sizes and grass patterns from the same coordinate hashes.

Drawing and habitat sounds share read-only lookups. Keep up to 64 expanded chunks and 1,024 expanded trees per world. Treat returned objects as temporary and identify a tree by its cell. The [landscape checks](../../qa/rules/landscape.test.cjs) exercise boundary crossings, traversal order, exact appearance after eviction and clearing at the density limit.

**Walking scenery.** The overworld keeps one ordered window of existing prop and building references per world. Extend the union of the camera margins and the 1,100-pixel artwork bounds by 12 tiles. Keep seven extra rows for the deepest building pass. Include lamps, berths, hulls and harbour vessels at any distance. Keep homes and walk-in estates eligible for transitions. The draw loop still checks each pass’s precise visibility and warming rules.

Rebuild on the first frame outside that window, on a replacement list or count change, and after placing or removing a home. Any new operation that moves or replaces static scenery in place must also clear `fieldScenery` before the next draw. Keep moving actors and interior maps on their own paths. The [field checks](../../qa/rules/field-hud.test.cjs) compare membership and order with a full scan, including the last eligible row at the reuse boundary.

Share each cell’s water classification between weather and open water during that pass. Check the live tree cell before looking up leaf litter. A stadium’s signal still expires offscreen. Read the match calendar once when a ground reaches its paint bounds. These choices retain the same water animation, ice and seasonal updates.

**Town rendering.** Overworld terrain prepares one missing chunk per frame, nearest the player first. The cache normally keeps 14 projected chunks on a stage with a short side up to 560 CSS pixels and 35 on larger stages. Each 772 × 386 diamond occupies the space of two 386 × 386 source squares. Always keep the full visible set when it exceeds that limit. A diagonal ground row spans only the projected screen plus a two-pixel gutter. Water keeps a ripple margin. Tall scenery and lights keep their own bounds. Once detail is ready, walking prepares only the nearest chunks within two tiles ahead that fit alongside visible ground. This keeps short changes in direction from replacing nearby detail with a distant row. Rank existing and missing entries together so a full cache cannot continually rebuild a hidden row. The [terrain renderer](../../src/scene_b.js) uses a temporary tile pass for visible chunks awaiting detail. It reads the actual land, water depth and built shoreline and anchors water textures to the world. When memory prevents projection, keep the raw square and its loss watcher. When the square itself is unavailable, use the temporary tile pass, release an offscreen entry and wait half a second before the next detail allocation. A lost surface leaves the cache only if it still owns its entry. The detailed overworld chunks extend their final row and column by two backing pixels so the diagonal projection cannot expose the backdrop between adjacent chunks. Static building layers share backing-pixel alignment. NPC composition skips offscreen figures where their registered art bounds allow it. Composed NPC frames use a 16 MiB budget and a 768-frame cap. Active input in town can recover part of a slow frame with a second simulation step of up to 50 ms.

Keep the last matching pose available while each person remains in view. Drop that fallback after a frame outside the view so visiting more people cannot pin a wardrobe per NPC. When discarding an entire world, release its minimap and ground canvases and clear traveler, fishing and road view references. Menu pauses preserve the world.

**Traveler actions.** Resolve the technique before requesting a pose. A provisional costume keeps the last complete matching frame alive while the person stays visible. Reuse identical painted recovery cells and a stationary waiting turn only within the same identity, bearing and motion key. Dojo drills and moving poses keep their original keys. A traveler entering sight mid-cast shows the elapsed pose and remaining cue. See [fallback checks](../../qa/rules/field-hud.test.cjs) and [traveler checks](../../qa/rules/traveler-scene.test.cjs).

The [overworld ground pass](../../src/rendering/projected_terrain.js) draws the padded square onto a diamond once. Reuse the diamond at integer backing pixels until terrain changes or the tile leaves the cache. An unavailable projection surface keeps the ordinary square draw available. Lost projected tiles expire independently. Keep moving water, weather, upright objects, ships and interior floors in their own passes.

**Ground reuse.** The [scene](../../src/scene_b.js) keeps one clean source square per active overworld after successful projection. Its 386 × 386 pixels cost 0.57 MiB at four bytes each. Release it on world reset. Never reuse a displayed fallback or a square with a failed paint. At capacity, clear and repaint only the oldest offscreen diamond when it would be trimmed anyway. If the oldest tile is visible or the new paint would replace an existing key, leave that tile alone. Loss follows the new owner. The [walking comparison](../../qa/field-bench.cjs) counts each new tile paint, even when it uses an old surface.

**Creature frames.** The [sprite reader](../../src/scene_a.js) assigns the original directional rows at world creation. It cuts walking frames or paints fallback people on first synchronous use. Keep all four creature directions, the original palette and the standing height check across all frames. A height measurement can request a whole row set when a creature first appears.

**Northern environments.** A lazily evaluated four-tile mesh supplies the Aldermoot, Highwatch and Kell influences. Ground chunks share interpolated masks across their boundaries. Established trunks choose a stable regional appearance, and the world chart and minimap use the same field before applying their normal fog and survey layers. The [habitat atlas](../MOUNTAINS_AND_CAVES.md#habitat-survey) supplies local weather at the player’s foot within the existing particle limit. The field consumes presentation coordinates and leaves region ownership, water, terrain codes and collision authoritative.

**Surface traveler routing.** A long surface traveler search checks whether the goal is enclosed before continuing A*. The reverse check uses current occupancy and directional movement rules. It falls back to A* when it finds the start or a ferry connection, or reaches its own small search limit.

**Town window rendering.** Measured windows skip interior raster work when the entire projected opening is above or below the canvas. Partly visible openings still paint in the same frame and at the same depth. Skip distant room occupants only beyond the aperture and doorway light margins.

**Phone frame timing.** The world canvas and native-resolution overlay retain their own backing scales. Scene rendering skips offscreen label work, resizes backing buffers only when their dimensions change, and limits sight traces to actors that can use them. [Settings → Diagnostics → Start recording](../BROWSER_DEVELOPMENT.md#field-motion) records up to 3,600 active scene intervals in memory. The clipboard report includes the build ID, viewport and canvas sizes, DPR, safe areas and standalone status. It excludes route, save and character fields. Local desktop WebKit timings do not establish physical iPhone performance.

### Memory and walking comparison on 30 December 2026

The [paired benchmark](../BROWSER_DEVELOPMENT.md#field-timing) compared `e0e844ab` with `da5998c5` in Chromium at 115% zoom. These rows pool three alternating trials per group, both first visits and repeats. Each profile includes horizontal and directional 1.6 s walks. The phone also includes 4 s horizontal walks. FPS uses the total frames divided by elapsed walk time. Long frames exceed 50 ms.

| View | Walks per build | FPS | Long frames | Frames above 100 ms |
| --- | ---: | ---: | ---: | ---: |
| 390 × 720 at DPR 3 | 60 | 49.70 → 50.21 | 56 → 55 | 3 → 0 |
| Tallyport subset of that phone sample | 18 | 44.62 → 44.77 | 22 → 20 | 1 → 0 |
| 1280 × 800 at DPR 1 | 42 | 53.50 → 54.02 | 24 → 22 | 0 → 0 |

Tallyport first walks on the phone went from 41.65 to 42.53 FPS and repeats from 47.59 to 47.02. The repeated diagonal path fell from 54.57 to 51.73 FPS. Median Play to settled field improved by 569–641 ms across the phone groups. Treat the frame rates as broadly similar. These runs cannot measure phone heat.

In a separate 123% camera circuit, both desktop Chromium and WebKit matched all 121 projected ground images and 64 walking map layers. Terrain used 15 projected targets and one source instead of 121 of each. The walking chart used two surfaces instead of 64. Scene canvas allocation counters fell from 291 to 74 MiB in Chromium and 294 to 77 MiB in WebKit. Those counters sum new scene canvases by dimensions over the route. They exclude character workspaces, browser allocations, GPU copies and several other costs.

After forced collection, one synthetic Chromium field sample showed 172.1 → 104.9 MiB of JavaScript heap in use. Separately, a constrained Chromium run with V8 old space set to 128 MiB lost the earlier renderer during entry. The candidate entered and traveled 96 tiles in 35 seconds. Both versions worked at 192 and 256 MiB. This comparison exercises JavaScript memory pressure. Physical iOS thresholds and the cause of the [Home Screen restart](../OPEN_ISSUES.md#home-screen-restart-and-frozen-field) are unresolved.

### Walking comparison on 29 December 2026

This table records an early comparison on a shared machine. For the later measurements against the pre-change game, see [the performance release](../RELEASE_HISTORY.md#stable-field-movement-and-terrain) and [the combined build](../RELEASE_HISTORY.md#field-equipment-and-actions). Compare only observations from the same paired run.

The [paired walking check](../BROWSER_DEVELOPMENT.md#field-timing) compared `d9bdf602` and `0f32871b` in local Chromium at 115% zoom. Alternate build order and include each repeat. Each row pools 100 walks per build over seven routes. FPS is the frame count divided by total walking time. Long frames exceed 100 ms. Ground memory estimates retained terrain pixels only.

| Viewport | FPS | 95th percentile frame | Long frames | Peak ground |
|---|---:|---:|---:|---:|
| 1280 × 800 at DPR 1 | 24.2 → 30.1 | 66.8 → 66.6 ms | 47 → 39 | 34.1 → 39.8 MiB |
| 390 × 720 at DPR 3 | 24.9 → 26.0 | 66.7 → 66.7 ms | 49 → 44 | 15.9 → 15.9 MiB |

The emulated phone lost about 2.5% going up. Walking down the quay produced 19 long frames, up from 13. Its median time to settle on entry rose by about 1.6–2.6 seconds across the two route groups. Other work shared the machine. Recheck those cases before extending the prediction distance or increasing cache sizes. On physical phones compare vertical motion on grass and paving, then check signs and overhead names while turning.

## Boat approvals

**Boat controls and wake.** Two built-in ImageGen sources from 2027-01-01 supply three transparent WebP crops, quality 92. The 2172 × 724 oak helm master (SHA-256 `05f60f3bbf1ef9cceb12286939665467f26c53752a368688f091354291601f81`) supplies `art/ui/boat-anchor.webp` (45,0,1008,724 at width 252) and `art/ui/boat-hold.webp` (1053,0,1080,724 at width 270). Keep the shared thwart at the two button edges. The anchor settles lower when pressed. The 1254 × 1254 foam master (`d4aa1fcfd0795aaff97047f1c9931886c58336fa315f4c011104f7a939c8d374`) supplies `art/g/boat-wake.webp` (70,0,1114,1150 at width 224). The three crops occupy 63,500 packed bytes.

[Boat rendering](../../src/scene_personal_boats.js) projects this wake along actual displacement under the occupied hull. Two earlier positions soften turns. Clip dry tiles, bridge decks and ice. Fade over 800 ms after motion stops. Disable the effect with reduced motion. Check a turn, a shoreline launch and a stationary anchor in play alongside the [fleet rules](../../qa/rules/fleet.test.cjs).

**Boat seller and cargo.** Reuse the directional hull paintings for the small seller portraits. The canoe shares the skiff painting at a reduced length. Pair `art/ui/pack-leather.webp` with the frame from `art/ui/bank-box.webp` and clip the existing `art/g/planks.webp` inside the hold. Leave both free placement surfaces visible in portrait and landscape.

**Layered hulls.** Copy the four color bytes of each hull pixel directly to its assigned layer. Compare the front and rear layers separately across all four hulls and eight headings, then check the recomposed boat without a passenger.

Casey approved the continuous blue 4.95 × 1.58 m skiff from a north-facing, occupied 390 × 720 capture. The screenshot SHA-256 is 768bcc6b8a36f358b9ee4e5655905568287c2aeaeb24270084864e53e509926c. The approved master hashes below refer to the actual images.

| Vessel | Heading | SHA-256 |
| --- | --- | --- |
| Textured lugger | 4 | 7b05386040df9e257b285ed8346d699215c6aa29125b1e1f25069c094a26b56b |
| Offshore boat | 4 | 1ce8b90c1d765a4c7048eb27a45a1f948ac75221e1cb67ac26f96cfa3414f79c |
| Green riverboat | 0 | b87a920b627f8c8e493d9a770eb9d60c2018c54f7ad03bf1fde297935173b084 |

For all eight bearings, split the same registered pixels between rear and near-rail passes. An empty recomposite must match the original pixel for pixel. Keep actor and rod bearings independent in the [renderer](../../src/scene_personal_boats.js). Preserve the [economy comparison](../atlas/boat-economy-comparison.png) and [five-tile comparison](../atlas/boat-five-tile-comparison.png) as historical visual references.

## Catch art approvals

Keep one authored image per rig, including all 45 named IDs and grades. The transparent Channel Herring, backpack and crook icons are separate crops. The five open kits have empty equipment and collection areas. Use the [source and packing register](../ARTWORK.md#open-kits-and-tackle) and keep the actual controls in the menu.

Casey approved the Sand Goby, Sun Carp and Ghost Eel transparent 128 × 128 PNGs after viewing the native phone catch panel on 2026-12-08. Casey subsequently approved the exact Bellwater Tench and Reed Perch PNGs for catch results after viewing them at game size over dark blue, parchment and blue-gray. The catch result uses the listed ID and image. Guide paintings retain their separate approval.

| Catch ID | Image | SHA-256 |
|---|---|---|
| `fish-sand-goby` | `art/fishing/sand-goby.png` | `3f8b2a728bf05668127133b3b277754a40239543877a3bb0a12f53af3dbc8474` |
| `fish-sun-carp` | `art/fishing/sun-carp.png` | `41716ae87c61f4df89aef02a9892bfd800764ae3f4f90622ab2a5d4f38b28411` |
| `fish-ghost-eel` | `art/fishing/ghost-eel.png` | `0eadb260bffe218e07cd54bcf8128622d5d0d608be4b318b6967079aedf73ec1` |
| `fish-bellwater-tench` | `art/fishing/bellwater-tench.png` | `bbff68f484197212be66263dde677b3de69ed3749dc7c55d6dacb849236a3fe7` |
| `fish-reed-perch` | `art/fishing/reed-perch.png` | `36faefaa76f6f5f86ceb81bf85d2a6d777ffd4bc82aed5e66d1f2e371905cd09` |

On December 8, Casey approved the 52 revised cutouts from the shipped species paintings. Those exact 256 × 160 RGBA files give all 56 original guide fish distinct catch art. Bellwater Tench keeps its separately approved image. The catch lookup accepts the canonical species ID and its dotted guide form. The static offline build inventories the same files under their game URLs. [Approval and source hashes](../../../arttools/central_lake_catch_sources.json) · [Replay packer](../../../arttools/pack_central_lake_catches.py)

See [offshore sources](../../../arttools/central_lake_offshore_sources.json) and [shared fish](../../../arttools/central_lake_shared_fish_sources.json).

## Field guide and crop registration

Use the authored transparent catch pictures for fishing entries, including Channel Herring. Resolve loose plants and fungi to their transparent mature crop or wild cell, leaving high-resolution botanical plates on book paper. The original 112 guide plates use 28 four-subject sheets, 352 × 352 output and stable catalog IDs. See the [row order](../../../arttools/field_guide_plate_plan.json), [cuts and overrides](../../../arttools/field_guide_plate_sources.json), [packer](../../../arttools/field_guide_plates.py) and [consumer](../../src/field_guide_art.js).

Root each 96 px plant cell at (48, 84) on bark or soil in both projections. Replay the [plant packer](../../../arttools/farm_plant_art.py) with Pillow 13 and the [source manifest](../../../arttools/farm_plant_art_sources.json).

## Painted water edges

[Terrain edges](../../src/rendering/terrain_edges.js) follows natural water contacts on the final projected terrain diamond. A six-cell survey margin gives both sides of a chunk join the same neighbouring corners. Draw the exposed face on the far side and low detail along the near side. Keep the beach narrow, place dark rock on sharp drops, and reserve partially submerged stones and lilies for shallows. Use the bed material and drop from the movement model. Water colour remains in the ground pass so it also works in the temporary view.

The [surveyed channel](../../src/hydrology.js) compares the chord on either side of the nearest river station with the direction toward the bank. The outside of a bend gets a cut face, the inside gets a gravel bar. A stream with fewer than five wet cells across gets a small grass or gravel lip. Broader streams can occasionally expose roots on outer bends, especially near trees. Pools, ponds and marshes use low turf or silt. Rocky tarns retain stone and gravel. Central Lake varies by cover and substrate, with short sandy beaches along open stretches and occasional exposed roots beside trees.

The scene image cache holds two 627 × 627 sheets and a 627 × 240 [inland painting](../ARTWORK.md#painted-shore-sheets), about 3.6 MiB of decoded pixels together. All three settle during scene preload. Missing artwork or a raw fallback square keeps the ground colour and skips detail. No overlay canvas survives the bake. The [field checks](../../qa/rules/field-hud.test.cjs) compare world-space samples across adjacent diamonds and repeat after eviction. Inspect both banks of a stream, a river, reeds and open sand beside the player on phone and desktop. Check oblique bends in both directions before any publication.

**Forest floor.** The field texture repeats its 512 pixels over about three tiles at 28% linear scale. In the north, soften the evergreen overlay across a one-tile radius in the existing chunk padding. Keep texture detail sharp and exclude water samples. Test both a narrow trail with water either side and a large clearing for repeated leaf groups.

**Ground scale.** Use [the field pattern table](../../src/scene_a.js) for the world and the tournament raster. Linear scales are 36% for beach, 48% for shingle, 66% for lush grass, 68% for marsh, 70% for meadow, 77% for trail and 52% for marble. Along the wet margin fit shell clusters to 4–6 field pixels. Retain the fitted cobbles and boards. A fallback swatch keeps its native scale. Test the large and small details against a standing player and watch for shimmer while moving. See the [second dungeon crop](../world/dungeons.md#decision-log).

**Boat seller.** Use the same transparent directional paintings as the field for the five small previews. Present the canoe in a shorter side view using the skiff painting. Keep capacity and water advice on the offer page.

**Water movement.** The [river surface](../../src/rendering/river_surface.js) follows the shared current, with foam concentrated on rapid crests. In exposed seas, mix in more of the same authored riffle and foam sheet at the existing calm cadence. Do not add per-frame surveys, change drift or bypass reduced effects. The optional chart uses the same [water bands](../world/movement.md#water-and-boats).

## Decision log

- 2027-01-01. Use separate painted helm buttons and a short, projected stern wake. Keep the wood-lined hold visually distinct from the leather Bag using the bank counter layout and current paintings.

- 2027-01-01. Read fixed ocean exposure once per cached surface sample. Keep the water animation and particle budgets unchanged.
- 2027-01-01. Use the authored kit interiors, Channel Herring and tackle crops on pale parchment and dark leather.

- 2027-01-01. Reuse catch cutouts and the mature farm atlas to prevent square backgrounds across inventory views. Cache each displayed plant crop once per source frame.

- 2027-01-01. Reuse ordered references while walking and share tile checks within a frame. Keep every existing surface budget and the original reveal, loading and paint boundaries.
- 2027-01-01. Anchor the reveal to the projected player and keep creature lettering with the interactive plate.

- 2027-01-01. Choose painted lips and aprons by water body and bend at terrain bake time. Keep the bank grade, bridge approaches and swimming contact independent of the selected artwork.

- 2026-12-31. Fit shells, gravel, herbs, trail stones and marble alongside the existing forest floor. Reuse the source paintings and the existing ground cache.

- 2026-12-31. In the planned water update, use wider, overlapping crops of the bank art and one accent per corner cell. Fit leaf size against a standing adult and smooth the evergreen transition across trail margins using the existing scratch space.

- 2026-12-31. Keep native walking crops on a small optional coastal sheet and time uncached creature measurements. Avoid a temporary typed array view per hull pixel while keeping the approved layers.

- 2026-12-31. Planned painted edges in the existing projected terrain cache. Adjacent segments share corner positions and directions to close the gaps seen when each bank face rotated independently.

- 2026-12-31. Use traveler action and gait selection from the shipped sheets. No source pixels, memory limits or art baselines change.

- 2026-12-31. Point phone testers to the recording controls in Diagnostics and the separate performance review.
- 2026-12-31. Draw the approved action paintings from committed combat events and keep creature shots on their physical paths. Check one projectile per release and an unchanged landing angle.

- 2026-12-31. Anchor the dropped item painting directly to its projected 44 px control. Changes in reach only switch interactivity. Keep the icon visible without a selection ring. The [pickup checks](../../qa/journey/carry.cjs) exercise the same marker across frames.

- 2026-12-30. Reuse clean ground surfaces. Cut creature and fallback frames on demand. Compare decoded pixels through repeated camera movement and keep visible tiles and terrain fallback checks intact.

- 2026-12-30. Store compact vegetation choices and expand nearby objects on demand. Keeping all the detailed plant objects alive used memory throughout play even when the camera showed only a few chunks.

- 2026-12-29. Group placement rules by layer and connect the walking checks to the final paired measurements. Independent rounding caused visible drift during travel.

- 2026-12-29. Share camera positioning and clickable anchors, reuse lettering, and project terrain once. The phone comparison favored preprojected ground on straight travel. Keep [motion checks](../../qa/rules/daylight.test.cjs) and device review together because desktop emulation missed that symptom.

- 2026-12-29. Align the player and reveal with the personal light, retain visible terrain and reduce memory held by old ground and offscreen actors.

- 2026-12-28. Double the visible height of lowered walls, doors and screens. Retain the full guard heights by stairs, stalls and balconies.

- 2026-12-28. Lower occupied room edges and use the measured returns for window and lamp mounts. Preserve the outdoor visibility mask.

- 2026-12-28. Skip unused terrain samples during entry. Preserve all initial cells and the order of later world generation.

- 2026-12-28. Align the foreground mask after an absolute transform. Reuse ordered local actors for labels and painting while keeping independent minimap bounds, distant charge effects and quest searches. Prepare only projected ground and preserve the nearest missing detail before prefetching.

- 2026-12-28. Keep the player’s night light steady during movement while preserving its radius, brightness and position relative to the character.

- 2026-12-28. Preserve painted foreground coverage for people at screen resolution while keeping terrain density unchanged.

- 2026-12-28. Regional seasons vary leaf timing, sky tint and settled snow without changing the contact shadows or movement rules.
- 2026-12-27. Removed the separate pass that stretched shadows under selected actors and trees. Keep ground contact consistent with the surrounding scenery.

- 2026-12-27. Preserve approved boat and catch evidence, crop anchors and plate sources with rendering guidance.

- 2026-12-27. Preserve the visible boundary at the dojo stairs and other low obstacles. Keep the field focused on the current task and show the location briefly on arrival.

- 2026-12-27. Reuse visible contact points and one light direction to keep outdoor shade independent of navigation, sight and combat.

- 2026-12-27. Check frame costs against the actual visible scene. Keep projection exceptions beside their terrain and window rules. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
