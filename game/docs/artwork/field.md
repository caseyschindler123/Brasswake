# Field rendering and performance

[All topics](../README.md#current-game-references) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Keep background effects and cache work separate from movement, timing and contact. Consult [art direction](../03_ART_STYLE.md), [creature animation](../CREATURE_ANIMATION.md) and [character registration](../character-assets/README.md) for the approved visuals.

**Code**  [scene_landscape.js](../../src/scene_landscape.js) · [scene_town_windows.js](../../src/scene_town_windows.js) · [scene_environment.js](../../src/scene_environment.js) · [scene_b.js](../../src/scene_b.js)

**Checks**  [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [wildlife-motion.test.cjs](../../qa/rules/wildlife-motion.test.cjs) · [performance.cjs](../../qa/journey/performance.cjs)

## Wildlife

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

**Obstacles and sightlines.** The [visibility setting](../systems/menus.md) clears the area around the head and torso. A tall obstruction regains opacity near the boots to show its base. Keep low physical barriers visible at every setting, including the stair guards in the Harbour Training Hall, terrace rails, fences and low counters. Town walls and dividers up to 1.15 metres stay opaque. Set the height from the physical fitting. A long tabletop can occupy many pixels without hiding the player’s head.

The [Tallyport renderer](../../src/scene_tallyport_architecture.js) and [regional renderer](../../src/scene_regional_diagonal.js) share the low barrier rule. [Households](../../src/scene_household_diagonal.js) keep their terrace guards visible. Collision still comes from the original floor and doorway measurements. The [grounds journey](../../qa/journey/grounds.cjs) checks both the closed edge and the open passage beside the dojo stairs.

**Field labels.** Align the tracked task with the top of the minimap. A short geographic name below the map fades after ten seconds. Preserve the same timer across floors and shop entrances. Keep pursuit, danger and recommended skill visible independently. Reserve the centre banner for creature territory. The [field checks](../../qa/rules/field-hud.test.cjs) cover expiry and meeting countdowns across a new year.

**Creature motion and attacks.** `creature_motion.js` and `creature_gaits.js` supply distance-driven directional gait and attack pose. `creature_attacks.js` assigns ordinary attacks by species or profile, with encounter-specific scripts retaining their authored behavior. `live_combat.js` owns attack timing and release. The scene advances released flights on active world time, using the same physical sight masks as the player. A flight can strike once, expire or stop at cover. Relocation clears flights. Use the visible movement and cover scenarios alongside the balance harness.

Rendered NPC head/silhouette geometry owns name placement (12 CSS px). Actor separation uses ground shadows plus a softened subpixel dark edge after Casey's capture feedback. Actor frame/head/body caches are bounded; creation transforms only needed head cuts rather than whole hair atlases. `previewHuman` renders actual directional avatars. Environment effects draw visible areas only; architecture decoration leaves compiled structural masks authoritative.

## Outdoor sunlight

A single sun follows the seasonal sunrise and sunset. Shadows point west in the morning, shorten at noon and stretch east late in the day. Rain, mist, ash and snow soften them. Reduced visual effects leaves the close ground shadows in place and skips the longer ones. The outdoor tint and directional shade fade indoors. Dungeons retain their own light.

Use the projected tree roots and actor contact shadows already in the scene. The ground pass stretches one cached soft mark beneath those layers. Keep it below the actors, walls, labels and combat warnings. The same limited set of outdoor lamps and fires casts a warmer glow at night.

## Terrain and frame cost

**Town rendering.** Overworld terrain creates at most one cold chunk per frame and keeps up to 70 recently used chunks. The [terrain renderer](../../src/scene_b.js) uses a temporary tile pass for visible chunks awaiting detail. It reads the actual land, water depth and built shoreline and anchors water textures to the world. The detailed overworld chunks extend their final row and column by two backing pixels so the diagonal projection cannot expose the backdrop between adjacent chunks. Static building layers share backing-pixel alignment. NPC composition skips offscreen figures where their registered art bounds allow it. Composed NPC frames use a 16 MiB budget and a 768-frame cap. Active input in town can recover part of a slow frame with a second simulation step of up to 50 ms. [Town rendering plan](../plans/2026-12-06-first-steps-town-rendering.md), [Terrain and actor follow-up](../plans/2026-12-06-first-steps-town-performance-followup.md)

**Northern environments.** A lazily evaluated four-tile mesh supplies the Aldermoot, Highwatch and Kell influences. Ground chunks share interpolated masks across their boundaries. Established trunks choose a stable regional appearance, and the world chart and minimap use the same field before applying their normal fog and survey layers. Weather samples the field at the player’s foot, within the existing particle limit. The field consumes presentation coordinates and leaves region ownership, water, terrain codes and collision authoritative.

**Surface traveler routing.** A long surface traveler search checks whether the goal is enclosed before continuing A*. The reverse check uses current occupancy and directional movement rules. It falls back to A* when it finds the start or a ferry connection, or reaches its own small search limit.

**Town window rendering.** Measured windows skip interior raster work when the entire projected opening is above or below the canvas. Partly visible openings still paint in the same frame and at the same depth.

**Phone frame timing.** The world canvas and native-resolution overlay retain their own backing scales. Scene rendering skips offscreen label work, resizes backing buffers only when their dimensions change, and limits sight traces to actors that can use them. Settings → Frame timing records up to 3,600 active scene intervals in memory. The clipboard report includes the build ID, viewport and canvas sizes, DPR, safe areas and standalone status. It excludes route, save and character fields. Local desktop WebKit timings do not establish physical iPhone performance. [iPhone Home Screen frame timing](../plans/2026-12-07-iphone-home-screen-performance.md)

## Decision log

- 2026-12-27. Preserve the visible boundary at the dojo stairs and other low obstacles. Keep the field focused on the current task and show the location briefly on arrival.

- 2026-12-27. Reuse visible contact points and one light direction to keep outdoor shade independent of navigation, sight and combat.

- 2026-12-27. Check frame costs against the actual visible scene. Keep projection exceptions beside their terrain and window rules. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
