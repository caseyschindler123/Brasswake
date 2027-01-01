# Mountains and optional caves

## Mountain terrain and cave travel

Sweep the traveler’s footprint over the full step. On a shore tap, check the last dry steps past the bank as well as the water crossing. A combat approach that clips a corner can return to the current tile centre and try the open route around it.

Rock terrain is surveyed by cardinally connected formation. Outcrops are under 45 tiles, ridges are 45–499 tiles and ranges are at least 500 tiles. All eight regions select from the existing packed artwork. Tall range pieces concentrate in Highwatch, with lower relief in Brackwater and Four Fords. Existing silhouette clearance protects roads, destinations and dungeon doors. Neighbouring faces in one region share a fixed depth order and a single solid footprint. Group nearby anchors by contact on the grid, keeping large ranges in bounded sections. Look up visible groups by tile bucket. Walking across the edge of a bucket must leave the crest in place.

The Highwatch saddle uses a curved corridor on the existing ground plane. Its narrow and wide sections reserve dry ground before scenery placement. Traversal remains subject to the ordinary movement rules.

**[Mountain alignment](RELEASE_HISTORY.md#movement-and-audio).** The fitted rock cells also locate the visible stone at the foot of each mountain. Both ground axes follow the diagonal camera. The raised painting ends at the nearest face along each line of sight. Fit a solid back slope where the adjacent walkable cells can still reach one another around its edge. Reserve both side cells of every diagonal step on the fitted route, even outside the painted road. Keep arches, the saddle, travel landings, encounters, forage and the setbacks around saved property clear. A traveler on a legitimate path behind a ridge remains visible in front of the stone. The approach road, exposed flat rock and dry cave landings keep their existing movement rules.

**Road clearance.** Fit the raised face beside the finished road and its landings, including the north road from Tallyport. Where the road limits space, use a lower or narrower face on the rock footing. Keep low ledges and outlines by roads inside the same surveyed footprint as the painted ground and physical tile boundary.

**Close-range relief.** Build local slopes and broken shelves from the solid rock footprint, using regional samples of the existing artwork. The renderer keeps the slope on the same ground plane as the path and keeps ground-level travel and cave approaches open. Chart imagery retains its existing presentation.

Caves have ordinary interaction points at both ends of a passage or at the entrance of a pocket. Approach on foot and use the nearby contact. A two-ended passage requires a local surface alternative in the same region. No expedition or quest state is required. Discovery adds the entrance to the minimap after use. Surface positions and cave-local positions are saved separately. A recognized cave with an outdated layout returns the character to the entry landing. Death resolves the body on a dry surface recovery pad. Existing equipment protection and healer recovery apply.

Cave ecology anchors use stable local identities. The same anchor remains available to the ecology system when the scene is rebuilt. The ecology system owns species, opportunity, harvest and tame outcomes.

Entrance fitting runs against the completed permanent surface, including compiled water, camps and paths. It checks the physical step from the entrance to both dry pads. The shortcut survey considers permanent bridges for the surface alternative. Pads must stay on dry ground through a thaw. The survey tries nearby second mouths when the closest candidate would cut off the surface route.

See [relief checkpoints](#approved-relief-checkpoints) for the acceptance checks and the [verified release](RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) for results.

## Mountain rivers

[Highwatch and Kell](world/living-channels.md#riverfleet-survey) use paired shoulders along the rebuilt water. Fit them on natural ground after regional roads and before surface entrances. Reserve the saddle, crossings, homes, doorways, settlement lanes, camps and both corners of diagonal travel. Open the broadest gaps on Highwatch so both ends of a passage connect to ordinary foot travel.

The physical footprint in `m.gorgeCliffs` also supplies the relief stamps. Group them with the mainland renderer, keeping the fitted edge unchanged. Recheck blocked saved positions against this footprint, including characters outside the current party. A river launch needs room to step back onto a connected bank.

## Habitat survey

The [habitat atlas](../src/world/habitat_atlas.js) follows the Highwatch granite into the Kell slate shoulders, the Haverly sandstone divide and the long Cinderwick basalt spine. Elevation falls toward fresh water. Salt exposure, tree density, shelter and the Haverly rain shadow determine ground colour and cover. The dry basin stops at rivers and the coast. Relief guides local weather and planting. Preserve every surveyed rock face, cave pad, road, bridge, monster camp and saddle landing. These remain the authority for movement.

Sample broad climate and land cover in eight-tile squares. Resolve exact water, lava, beach and rock on the underlying tile for [wildlife](world/wilderness.md#following-the-terrain), sound and plants. Four one-byte fields occupy 443,904 bytes on the current map. The chart uses the same palette with the existing private terrain mask. Save data contains no atlas. Rebuild it from the world survey at load.

## Approved relief checkpoints

On 24 December 2026 UTC Casey approved the seventh rebuild c138143b30307d6c397c5a7c7129e6d76f839105 at normal phone and desktop scale. Decision 76e8edd265379a21f34b104309f6c4d70ceaaf9d. Recheck the north Tallyport bend (1013, 2005), shoulder (1026, 2013), Highwatch gap (1799, 352) and saddle midpoint. Material visual changes need renewed review.

## Regional ridge faces and foothills

The [mountain renderer](../src/scene_b.js) uses the connected natural faces in [diagonal dungeons](DUNGEON_DESIGN.md) as a guide. It projects the existing solid rock cells into strips and fits overlapping courses of painted stone to their exposed edges. All eight field regions use the same fitting rules. The scenery sheet supplies the painted faces and rubble. Keep the road mask and the original collision survey. Open arches retain their separate foreground treatment. No saved data or camera settings change.

The renderer varies the height of adjacent faces together. It fits low banks of regional ground along the front and on occasional sheltered shelves. The central strip of each bank must rest on solid stone. Its feathered edge and planted details stay decorative. Two shaded profiles per region reuse packed ground and vegetation. No additional art files are required.

The map keeps the reviewed Tallyport limestone, Highwatch granite and Cinderwick basalt. Check the five other regions at the same 115% zoom on phone and desktop.

Reuse a full-resolution window of each visible formation while walking. Paint a margin of 32 field pixels and refresh before the view reaches its last 10 pixels. A joined ridge stays opaque during approach. Retain up to 8 MiB of these windows on narrow stages and 14 MiB on larger ones. Use direct painting if a window would exceed the budget or the device refuses it. Discard windows when the formation leaves view or the world closes.

[Mountain terrain](../src/world/mountain_terrain.js) fits each course to the surveyed cells. Keep placement on the [shared field grid](artwork/field.md#motion-and-labels). If the browser cannot allocate an optional tint surface, draw the original stone. Skip an unavailable foothill texture and wait half a second before trying another allocation. A lost canvas leaves the cache only if it still owns the entry.

| Region | View | Terrain |
| --- | --- | --- |
| Brackwater | 1496, 2811 | Low mossy shelves and reed banks |
| Haverly | 1294, 1793 | Layered sandstone with broken ochre edges and scrub |
| Four Fords | 689, 1492 | Broad limestone benches with grassy shoulders |
| Kell | 1684, 1249 | Leaning slate outcrops with fern banks |
| Aldermoot | 1108, 1070 | Pale veined marble above lush slopes |

Check the approved views above and the cliff approaches at (1117, 2355), (1244, 489) and (383, 1539) in daylight at default zoom. Inspect both approaches for exposed ground between modules, repeated shapes, road clearance and legibility beside the player.

At Highwatch’s coastal arch (1220, 71), both the arch face and the base use the full 129 × 150 opening from the existing frosted ridge sheet. If the sheet cannot supply that rectangle, use the original arch. Preserve the silhouette, protected opening and foreground order. The renderer no longer needs a separate 64 × 75 canvas. The relief cache budget stays fixed. Check [region coverage and fallback](../qa/rules/field-hud.test.cjs) and both narrow and wide views.

## Decision log

- 2027-01-01. Skip broken first rows before trying range widths. Keep width, row and column order so the selected paintings and their collision stay fixed.

- 2027-01-01. Extend the northern mountain passages around Split Tooth and White Stair. Reserve their overland approaches before painting and use the collision cells for the visible slope.

- 2027-01-01. Sweep the traveler’s footprint past corners on a long shore tap and during automatic approach. At Split Shingle, check the solid ridge near (548, 1745) and the open path one tile south. Preserve the existing mountain art, passes, cave landings and behind-ridge paths.

- 2026-12-31. Stop reducing Highwatch arches before display. Retain the original paintings and survey geometry across regions.

- 2026-12-31. Extend the approved Tallyport, Highwatch and Cinderwick approach to all eight regions. Share the painted and solid back slope, reserve live routes first and retain the existing window budget.

- 2026-12-29. Adopt the reviewed fitted stone and low foothills across eight regions, keeping original road clearance and camera placement. Reuse the existing art when optional tint canvases are unavailable.

- 2026-12-28. Use the existing formation survey for relief, regional ground and the Haverly rain shadow. Keep protected routes and approved rock geometry fixed.

- 2026-12-27. Keep the approved relief revision and viewing checkpoints together.

- 2026-12-23. Fit raised rock against the projected permanent roads, saddle and entrance landings after the surface is settled. Preserve the existing movement boundaries.

- 2026-12-22. Preserve the fitted surface and saved positions. Project visible stone onto the existing footprint and order the raised rock separately so a traveler can follow the path around a large range.

- 2026-12-21. Use connected formations on the existing ground plane and keep optional cave state independent of formal dungeon expeditions.
- 2026-12-21. Fit cave mouths after the shared geography is compiled. Preserve the same site and entrance identities when a mouth needs to move.
