# Measured dungeon design

[Dungeons](../src/dungeons.js) owns the dungeon names, seals, story keepers, deep bosses and creature rosters. The [measured floor register](../src/dungeon_diagonal_plans.js) owns the walkable geography in local coordinates. The [expanded register](../src/dungeon_diagonal.js) selects revision 7 for every region with four expanded plans. All eight qualify. The layout includes four floors per dungeon, 24 measured interior connections and eight painted outdoor entrances.

## Design the places people used

| Dungeon | Working place, route and lighting | Visual vocabulary at game size |
| --- | --- | --- |
| Bilge Vaults | The ropewalk fronts the suspended loading cradle. Bonded quays and a shorter gangway wrap the flooded stores. The hearing court takes a central crossing and the keel graveyard opens around the bell platform. | Salt line on masonry, tarred timber, small warm lamp pools and a rope barrel at the bank. The high locker uses the dockhand’s blue coil clue. |
| Sunken Sluice | A wheel and two crossings lead across the gatehouse channel. Bank galleries tighten around the reed channels, widen at the root reservoir and open again at the black weir. | A large water wheel, iron control, mineral streaks and stone piers. Read the deck edge and moving water separately. |
| Old Barrows | The short heron avenue reaches a gathering chamber. Family recesses and a roof fall branch away. The deeper floors expose the royal niche, the burial court and a low ossuary around the bier. | Worn pale stone, carved herons, a painted oak niche and a warm opening in the roof fall. Small niches lead to distinct landmarks. |
| Tanglewarren | Follow the stream or the exposed roots through broad clearings. The silk galleries tighten the spacing, the throat releases into the clay bowl and dry ledges slip below the taproot. | An exposed root crown, undercut clay bank, pale shelf fungi and clay wear where feet use the stream crossing. |
| Slagdeep | Quench tanks and the hoist stand near the entrance. Decks meet over the furnace, then narrow beside the bellows before opening around the crucible. | Burnt masonry, localized orange and dark iron. Give the lowest rim visible contact and keep the walking path lighter than the pit. |
| Crystal Vaults | The first survey shelf reaches the split geode along either shore. A fault pinches the resonance halls, wet rims narrow at the sentinel’s shelf and deep shale opens around the prism bank. | Dark shale in broad faces, short natural fractures and quiet pool light. Concentrate crystal highlights at the main formations. |
| Ice Halls | Haulage and sheltered rock lead around a shelf. A deck crosses the cistern, the wind cuts a route along the ravine and the last fissure opens onto the winter court. | Matte pale paths, darker drops, frozen cascade, and a rope marker on an exposed stone shoulder. |
| Sealed Stacks | A catalogue court gives access to public wings. Short deed aisles feed a cross aisle, then supervised permits separate the deeper shelves from the charter court and the borrower’s collection. | Worn slate, warm ashlar, bronze index fittings and distinct silhouettes for catalogue, desk and press. |

The mandatory path should remain visible from its preceding junction and passable with every optional gate closed. Use the place’s work, materials, branches and silhouettes to convey where to go. Read an ordinary creature’s attack from its motion, gathered magic and release. Keep predictive ground markings and tactical coaching out of the scene. Keep room and action labels plain. Keep environmental records, side caches and return passages optional. Preserve required story and vault rewards without adding mandatory puzzles or tutorial paragraphs.

## Measure once and render both views

Use the Tallyport 2:1 ground projection and 1.50 m tile module. At the 64 × 32 reference scale a corner projects to (32(x−y), 16(x+y)). Project height vertically against the 1.75 m adult. Use 2.40 m clear for ordinary built rooms and register taller courts, workshops and caverns individually. A glyph is a 3.00 m planning bay in the close interiors or a 4.50 m bay in the larger courts and works. Use individual tile coordinates for collision, encounters, art and stair openings.

Review 32 top-down and diagonal floor pairs with the [generated dungeon assertions](../qa/rules/world.test.cjs). Inspect wall positions, sightlines, elevations and routes with optional gates closed and open.

Mark both return routes and the optional stops the player can see from the important turns. The in-game charts rotate the top-down plane uniformly with movement headings. Keep unseen destinations off the minimap and route guides on discovered, walkable ground.

### Measured surface entrances

The register follows the solid slopes behind all eight openings. The barred right bay at the Sealed Stacks blocks walking and taps. Enter through the left stair opening. The public approach, dry return and path behind each formation remain available. Check the [fitted surface](../qa/rules/field.cjs) alongside the [footprint checks](../qa/rules/world.test.cjs).

The [entrance register](../src/world/dungeon_surface_entrances.js) traces the painted ground contacts in packed pixels and projects them back into world tiles. The open sill shares these measurements. An inward crossing through it enters floor one. The context control works from the approach side and reaches only the open mouth. The chart pin marks the doorway, while route guidance and adventurers use the public approach. Returning places the character outside the activation strip on the measured landing or an adjacent dry position if occupied.

The world builder surveys support, frontage and connections after roads, bridges and fixed buildings have been fitted. It keeps the standing area and the short approach available for movement. Bilge uses a dry dockside abutment. Ice Halls sits clear of the bridge and feathers into surrounding frost. The Stacks opens on an Aldermoot street away from the old quay. Tanglewarren takes a separate route from the west road. The table records the measured results with Four Fords and the fourteen camps in the same generated world.

| Surface entrance | Doorway sill | Ordinary return | Public approach |
| --- | --- | --- | --- |
| Bilge Vaults | (967, 2177) | (967, 2178) | (967, 2179) |
| Sunken Sluice | (1692, 2670) | (1692, 2671) | (1692, 2672) |
| Old Barrows | (1467, 1864) | (1467, 1865) | (1467, 1866) |
| Tanglewarren | (1030, 1655) | (1030, 1656) | (1030, 1657) |
| Slagdeep | (336, 1357) | (336, 1358) | (336, 1359) |
| Crystal Vaults | (1604, 1108) | (1604, 1109) | (1604, 1110) |
| Ice Halls | (1512, 385) | (1512, 386) | (1512, 387) |
| Sealed Stacks | (885, 676) | (885, 677) | (885, 678) |

Let the render geometry own the aperture, the treads, the returns and the contact planes. Reuse packed materials across walls, stair nosing and risers. Run bonded masonry courses across adjoining cells and vary the joins and texture samples along long faces. Sample fractured stone in broader irregular faces. Vary stairs, deck approaches and retaining walls with room purpose, material and elevation. Shade the wall by orientation and the treads by run and depth. Let wear follow water, feet and heat. Cache fixed material faces and ground separately. Keep moving actors, lighting, interactions and foreground reveals live.

A vertical drop can extend below a nearer walkable surface in screen space even when its foot stands in water. Use the face’s projected quadrilateral and subtract the nearer top-plane diamonds before drawing its fascia. Include adjacent banks, bridges and solid platforms with a continuous top surface. Keep the visible depth on the water side. Use the same projector for the face and the clipping path. Check each orientation at re-entrant corners and several zooms. The Ice Halls Bucket Winch and the [Tallyport quay rule](TOWN_DESIGN.md#piers-crossings-and-coastal-edges) cover this class of join.

Keep the mouth of a descent visible across its full traversable width. At a foreground perimeter, lower the overlapping retaining faces to a low rim and keep the collision boundary. Keep story and reward contacts clear of the stair activation strip. Same-floor waypoint routes stop at landings and exclude the crossing edge. Confirm a separate route leaves each arrival without sending the player back up.

Use the full collision radius for both sides of every change of floor. Check offset at the crossing line and transfer it only if the destination geometry clears the landing. Save fractional foot coordinates. Test immediate reversal and reloading on the landing. The Tallyport west-rail dojo case stays in the venue regression suite.

#### Planned longer approaches in the local Tallyport pilot

The earlier layout records the released survey. The comparison below starts from the previous local layout at `74677a6ab`. In the pilot, follow the trail south from the warehouse freight apron at (993, 2160), alongside the estuary and then east. The harbour office stays on the opposite bank. Seven entrances lie outside town. The Sealed Stacks remains inside Aldermoot, on the northwest edge. The [field survey](../qa/rules/field.cjs) compares cardinal steps from the chart’s town arrival to the public approach, without ferries. These are route lengths, not elapsed travel times.

| Entrance | Pilot sill | Previous steps | Pilot steps |
| --- | --- | ---: | ---: |
| Bilge Vaults | (1017, 2232) | 98 | 175 |
| Sunken Sluice | (1669, 2572) | 91 | 166 |
| Old Barrows | (1302, 1837) | 130 | 176 |
| Tanglewarren | (983, 1609) | 114 | 241 |
| Slagdeep | (390, 1417) | 64 | 176 |
| Crystal Vaults | (1453, 1007) | 85 | 167 |
| Ice Halls | (1428, 483) | 74 | 170 |
| Sealed Stacks | (864, 676) | 99 | 120 |

Treat the coordinates as observations from a synthetic world. Fit against existing homes, stables and farm tiles before paving a trail. Use the fitted entrance for the map and return. The landing is one tile south of the sill and the approach is two tiles south. Keep the expedition identity and floor revision unchanged.

## Water frontage, stair portals and captions

Seat a wheel or crane with both feet on the same measured bearing. Use the actual water surface below the frame. Match a root crown, outcrop or glacial block to a shallow eroded collar and continue its contact face below the waterline. Keep the support inside the authored solid footprint and keep the adjoining route clear. Across natural boundaries, share vertex heights and carry material sampling around turns and along both exposed face orientations.

Build the ascent portal as a dark recess in the backing wall above the upper landing, with readable returns and a sill joined to the stair. An exposed descent keeps the walking lip and the open width of the flight. Use vault furniture that fits the dungeon's materials and retain the saved claim state.

Fit warning plates around actual HUD, player and viewport bounds, using the drawn plate as its tap target. Keep the area status clear of nearby actor nameplates. Verify the ascent and return, the plate and its target, and the area status with a named actor present at normal and magnified portrait, rotated phone and desktop sizes. Pair the browser dungeon scenarios with opened captures of the relevant water, portal and vault views.

## Save and terrain contract

Expanded layouts retain each entity ID, encounter identity, hunt placement group, surface approach, arrival flag, gate state, daily seal, reward and story record. Terrain values remain wall 0, dry 1, water or drop 2, hazard 3 and crossing 4. Closed gates add both movement and sight barriers. Territorial placements use the same tile system for collision, targeting, AI spawn homes and charts.

An older in-progress character resumes at the safe entry on the same floor. Regional adventurers route to the measured landing and use an integer tile for their path after crossing. Old fog coordinates clear while visits remain. Still-recoverable enemy corpses move to that floor’s landing with their original loot, expiry and collection state. Dropped player items remain tied to the existing recoverable surface body. Deliberate save or reload at a current landing retains fractional coordinates that pass the physical clearance check.

[DungeonDiagonal.fixtureClear](../src/dungeon_diagonal.js) checks the swept path and destination against small footprints at the painted bases of substantial secondary fittings. Ground roots, loose rope and the ice apron remain passable. Dungeon terrain cells continue to represent the original surveyed floors.

## Expanded floors and deep hunts

The eight regional dungeons have 32 expanded floors. The compiled layouts contain 64 repeatable salvage chests and 32 one-way town return pads. Keep stable IDs for keepers, seals, final vaults, tutorial encounters and clues. The [scene adapter](../src/scene_dungeon.js) skips the legacy `ltable` pedestal on ordinary Pilgrimage floors. It supplies the regional reading on the lore fixture. Check the [player rules](02_GAMEPLAY.md#dungeons) for the separate trophy, daily vault and fourth-floor note. Separate deep districts offer rare finds such as the Leviathan’s Copper Tag in the Trench, the Dark Seam Veilstone in the Crystal Vaults and the Blind Press Die in the Old Archive. These rolls are independent of keeper and vault claims.

Author expanded plans after the base [floor register](../src/dungeon_diagonal_plans.js) and before the [compiler](../src/dungeon_diagonal.js). A regional owner can keep its four entries in one source file and register them under region and zero-based floor keys such as `2:0`. Use the dimensions and landmarks in the approved plan. Draw the real dry route, optional passages, banks and solid cover in tile coordinates. Shape ranges use origin, width and height. Later ranges can cut water, lay timber over it or mask a sightline. Leave a wall margin around the floor.

- Mark both flights on 2 × 2 bays with space for both reciprocal landings and a safe clear step inward. Mark the keeper or boss court and seal bearer separately from the doorway. Use the existing clue, gates, lore, cache and record keys.
- Give each hunting district a stable ID with an authored anchor, a clear retreat, spaced packs and a second way out where required. Enter each spawn’s species and tile. Include every species shown in that floor’s earlier encounter catalog so existing progression and the region’s expected difficulty are exercisable. Reserve special and story actors for their existing roles.
- Put the free and locked salvage chest on separate branches. Reuse an ordinary cache where reaching it fits the new floor. Keep secret caches when their existing clue depends on the cache being behind a closed gate. Leave the return pad in a refuge away from aggro. Its confirmation names the closest public town by dry route from the exterior entrance. The short return channel breaks on movement, combat or damage.
- Use the reachability and reciprocal flight checks, then drive the real entrances and stairs. Compare projected sheets and normal phone and desktop captures. Keep the allocated ground cache to 35 chunks while traversing floors that contain more than 35 chunks.

## Criminal encounters

Bilge Vaults Floor 1 allows ordinary monster fights and protects travelers against human attack and theft. Criminal visits to deeper floors share capacity across the dungeon and a cooldown after departure.

The Red Widow conversation stages a visible, nonsolid level 70 visitor in the sanctuary. An open route lets her approach on foot. When the route is blocked she appears within speaking distance. The normal portrait sheet keeps the visitor in view while the player reads. Closing the sheet leaves her available to talk. Finishing or skipping saves the introduction and sends her toward the stairs. Floor 2’s warning has its own receipt.

## Crossing and furniture checks

Test reciprocal crossings for the player and a traveling adventurer. Check the left edge, centre and right edge of landings and save and reload before reversing. For captions and furniture see the [inputs](../../arttools/dungeon_furnishings_inputs.json) and [packer](../../arttools/dungeon_furnishings_pack.cjs).

## Decision log

- 2027-01-01. Planned a longer walk to each regional entrance in the local pilot. Keep the Sealed Stacks inside the capital and the Bilge Vaults south of Tallyport.

- 2027-01-01. Extend the measured rear faces to the rock and masonry shoulders and exclude the Sealed Stacks grille from the usable stair width. Keep the foreground paving and the open stair clear.

- 2026-12-27. Connect traversal checks to landing coverage and furniture sources.

- 2026-12-26. Recorded the live fixture checks and distinguished the Pilgrimage readings from the retired pedestal route.

- 2026-12-26 · Show the visitor even when the approach from the stairs is blocked. Check the same speaker and run when closing the introduction and preserve the separate descent warning.

- 2026-12-25. Keep the first Bilge floor safe from human hostility and limit hostile visitors elsewhere.

- 2026-12-15 — Preserve a living pursuer’s last position when the player leaves a dungeon. It waits 90 seconds before walking home along passable floor. Resume the same wait or return on re-entry, and clear it on defeat. Fit the Bilge Vaults entrance collision to its painted base and keep the entrance visible from behind.
- 2026-12-12 — The expansion adds authored district packs, paired salvage claims and one-way town pads to all 32 floors. The stairs and daily story rewards keep their existing rules. Expanded floors reuse the 35-chunk ground cache budget.
- 2026-12-12 — Share the measured ground contacts between the packed entrance paintings, swept collision, line of sight and mouth-side interaction. Survey the footprint and route before reserving the lot. Keep a separate approach, sill and return for every entrance. Verify them with the all-eight browser case.

- 2026-12-07 — Register solid portions of the eight regional fixture cuts with the same placement anchor used by the renderer. Player movement, creature paths and saved-position checks use the resulting base. Keep the Bilge shortcut coil under the existing gate rules.

- 2026-12-05 — Seat water landmarks at their measured contact height. Render one bearing under both supports of a crane or wheel, and a shallow eroded collar for a root crown or glacial formation. Replace the painted ground under isolated art with the actual liquid and keep submerged construction within its authored solid footprint. The backing wall of every ascent has a dark recess above the upper landing. Use real HUD bounds for stair warning plates, including a matched tap area. Vault chest art follows the local material and the current saved claim.

- 2026-12-05 — Shape the silhouette across the whole slate or ice boundary. Share relief heights at turns and inset the exposed cap between vertices. Follow a common mineral sample along the run so ridge highlights have texture. Leave stair surrounds and the registered wall foot intact. Tanglewarren's silt shelf varies in width on the wet side of the measured shoreline. Keep its clay grain beneath a water glaze and mask the vertical face against nearer dry ground.

- 2026-12-05 — Break conspicuous natural silhouettes at a few surveyed bank and crest vertices. Root, reed and stone groups sit in rounded shallows on the water side of Tanglewarren corners. Low crystal clusters grow into solid slate at varied heights and leave stair approaches clear. Preserve the measured walkable lip and the exact depth mask. Each regional sheet has three distinct painted cutouts. [Built-in art source and prompts](../../arttools/dungeon_silhouette_inputs.json) and [alpha crop and packing tool](../../arttools/dungeon_silhouette_pack.cjs).

- 2026-12-05 — Match water-edge detail to the rock that feeds it. Tanglewarren crossings carry the surrounding clay through the whole pad and expose roots and submerged scree at irregular intervals. Ice crossing light feathers into the shelf, with shallow fractures and broken ice along the water. Both stay on their measured top planes and keep the existing drop-face clip in both directions. Lift Crystal slate through broad reflected light and carry that value into the risers and stringer. At Sealed Stacks stair apertures, the visible upper landing and recessed returns sit inside the measured opening. Close masonry joins through the base and the texture.

- 2026-12-05 — Regional depth pass. Derive rock crests from shared room-scale vertex heights. Set upper shoulders back into solid cells and meet both normals at the same crest level. Treat plinths and flight apertures as local structural changes. Keep straight courses in built walls and break their surface rhythm at recesses, joins and repaired sections. Bank and stair contacts use the location’s stone or timber palette, with roofed shade above, visible light at the sill and texture under ascending flights. Paint the gate frame independently of its leaf so the open threshold stays legible.

The clay, shale and glacial faces use the [regional geology sheet receipt](../../arttools/dungeon_geology_inputs.json). Repack the three materials with [the crop script](../../arttools/dungeon_geology_pack.cjs) and the archived ImageGen source. Keep the material grain continuous through long runs. At isolated submerged landmarks, paint the surrounding water under an asymmetric outcrop and carry the rock face below the waterline. At a stair beside a cut plinth, lower both the cap and the wall endpoints at the aperture.

Trace each exposed natural boundary as a connected run. Advance the texture by distance along the run and measure its height from the same ground plane. A lower crest clips the strata at the new line. Use a feathered atlas wrap and shared corner vertices so walls stay continuous across depth slices and fractional zoom. Preserve deliberate masonry joints, and vary banks and ordinary ground in world coordinates so chunk boundaries do not reset them. Keep roots on the same wall coordinates across adjoining faces and mask them to the rock profile. Check straight reaches, bends, corner silhouettes and both water-edge axes while the camera follows the player.

Keep source aspect and sampling scale close to the installed surface. A taller crop enlarged along a long run smears natural details into bands. Use broad landscape samples for exposed clay, varied slate and compressed ice, and snap raster pivots to a shared pixel lattice. Tanglewarren's two wall cuts preserve embedded twists and cavities at gameplay scale. Its separately packed ground cut keeps the walking field readable.

When a wall face actually obscures the character, apply the reveal circle across adjoining slices on the same plane. A depth-sort boundary within one plane should not leave a straight opaque join through the circle.

- 2026-12-04 — Adopt measured diagonal dungeon geography, regional textured surfaces and paired terrain-aware stair landings. Teach the route through place and landmarks with sparse labels. Preserve optional SQL interactions and the separation between story completion and vault access.
