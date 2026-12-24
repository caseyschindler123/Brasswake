# Mountains and optional caves

## Mountain terrain and cave travel

Rock terrain is surveyed by cardinally connected formation. Outcrops are under 45 tiles, ridges are 45–499 tiles and ranges are at least 500 tiles. All eight regions select from the existing packed artwork. Tall range pieces concentrate in Highwatch, with lower relief in Brackwater and Four Fords. Existing silhouette clearance protects roads, destinations and dungeon doors. Each painting uses the same depth ordering as other foreground objects. The renderer looks up nearby range paintings by tile bucket.

The Highwatch saddle uses a curved corridor on the existing ground plane. Its narrow and wide sections reserve dry ground before scenery placement. Traversal remains subject to the ordinary movement rules.

**[Mountain alignment](RELEASE_HISTORY.md#movement-and-audio).** The fitted rock cells also locate the visible stone at the foot of each mountain. Both ground axes follow the diagonal camera. The raised painting ends at the nearest face along each line of sight. A traveler behind the crest gets the same local visibility treatment as someone behind a building. The approach road, exposed flat rock and dry cave landings keep their existing movement rules. See the [mountain alignment checks](plans/2026-12-22-movement-terrain.md).

**Road clearance.** Fit the raised face beside the finished road and its landings, including the north road from Tallyport. Where the road limits space, use a lower or narrower face on the rock footing. Keep low ledges and outlines by roads inside the same surveyed footprint as the painted ground and physical tile boundary. See the [Tallyport road checks](plans/2026-12-23-tallyport-mountain.md).

**Planned close-range relief.** Build local slopes and broken shelves from the solid rock footprint, using regional samples of the existing artwork. The renderer keeps the slope on the same ground plane as the path and keeps ground-level travel and cave approaches open. Chart imagery retains its existing presentation. See the [Option A prototype and checks](plans/option-a-mountain-relief.md).

Caves have ordinary interaction points at both ends of a passage or at the entrance of a pocket. Approach on foot and use the nearby contact. A two-ended passage requires a local surface alternative in the same region. No expedition or quest state is required. Discovery adds the entrance to the minimap after use. Surface positions and cave-local positions are saved separately. A recognized cave with an outdated layout returns the character to the entry landing. Death resolves the body on a dry surface recovery pad. Existing equipment protection and healer recovery apply.

Cave ecology anchors use stable local identities. The same anchor remains available to the ecology system when the scene is rebuilt. The ecology system owns species, opportunity, harvest and tame outcomes.

Entrance fitting runs against the completed permanent surface, including compiled water, camps and paths. It checks the physical step from the entrance to both dry pads. The shortcut survey considers permanent bridges for the surface alternative. Pads must stay on dry ground through a thaw. The survey tries nearby second mouths when the closest candidate would cut off the surface route.

See [world design](plans/2026-12-20-world-design.md#7-mountains-and-cave-exploration) for the acceptance checks and the [verified release](RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) for results.

## Decision log

- 2026-12-23. Fit raised rock against the projected permanent roads, saddle and entrance landings after the surface is settled. Preserve the existing movement boundaries.

- 2026-12-22. Preserve the fitted surface and saved positions. Project visible stone onto the existing footprint and order the raised rock separately so a traveler can follow the path around a large range.

- 2026-12-21. Use connected formations on the existing ground plane and keep optional cave state independent of formal dungeon expeditions.
- 2026-12-21. Fit cave mouths after the shared geography is compiled. Preserve the same site and entrance identities when a mouth needs to move.
