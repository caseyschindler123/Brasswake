# Eight towns, eight street plans

**Status on November 30, 2026.** Implementation started from fresh `main` at `3e3bf9f`, the documentation closure for the verified regional adventurer release. The branch contains authored plans for all eight towns with fitted venue frontages, town approaches and existing painted boundary assets. Verification and gameplay publication are pending.

**Save scope.** Casey chose a fresh-game baseline because play has yet to begin and the game is unshared. Old save locations and saved waypoints are outside this build’s compatibility scope. Verify new saves and waypoints created in the redesigned towns.

## What the player should experience

Coming off the Marigold, a new player follows the working quay directly to Tallyport’s market. They can see where cargo is counted, find the card room where crews spend their pay, and continue to the training hall. At Brackwater, the same player disembarks onto narrow planks and follows them to a single broad deck outside Reedworkers’ Hall. Each town should have a similarly recognizable arrival, a reason its busiest buildings stand together, and a visible point where the countryside gives way to the settlement.

## Audit baseline

Walking distances below use the actual navigable ground from each town’s chart arrival on its square to the outdoor approach tile. The audit used release snapshot `3047ba2`. Refresh the measurements on the implementation branch before moving parcels.

| Observation | Consequence for the design |
| --- | --- |
| All eight dojo approaches were 19 walking tiles away. Seven banks were 18 tiles away and Four Fords’ bank was 31. Casinos ranged from 31 to 35. No bank or casino opened directly onto the paved square. | Give banks a door on the public space. Give each card room a visible door on that space or its first adjoining bend. Choose the dojo frontage for each town individually. |
| Seven regional squares repeated a crossroads, stalls, well and notice board. Aldermoot differed in scale and paving but retained a familiar center. | Give each town its own street geometry, open-space silhouette and first landmark. Place each fixture where a resident would use it. |
| Brackwater’s civic hall was 134 walking tiles from its square. Its ferry approaches were 107 and 111. | Put the town’s working hall at the meeting of the two ferry paths. Preserve the shorelines and usable landings. |

## The eight site briefs

The frontage descriptions specify which public space a door opens onto. Fix its compass bearing and tile coordinates on the measured drawing, using the existing artwork’s actual threshold and available dry ground.

| Town | Arrival, street shape and boundary | Public frontage and secondary uses |
| --- | --- | --- |
| **Tallyport** | The Marigold landing and public ferry join a **long quay market**. The mainland road enters at its inland bend. A stone quay, mooring posts and worn cart tracks define the waterside edge. Store yards define the landward edge. | The Harbour Exchange and Counting House face the working quay. The Card Room fronts the inland bend, visible as the player leaves the market. Put the training hall on the next public frontage and keep its door in view along the guided walk. Place stores behind the cargo frontage and homes along the quieter return lane. |
| **Brackwater** | The two ferry boardwalks make a **fork that widens into one raised market deck**. Reeds, shore timbers and occasional rails trace the edge. Make both landings readable from the branching return walk. | Reedworkers’ Hall anchors the fork and the bank faces the deck. The Card Room opens at the mouth of a side pier. Give the dojo a dry approach off the deck. Group drying yards by the water and homes on shorter side walks. |
| **Haverly** | The field lanes open onto a **broad, irregular grazing green**. Bring the ferry track to the green through a break in a hedge bank. A change from worn dirt to trampled grass, low banks and pens marks the village edge. | The Wool Market and Counting House share the cart-worn side of the green. The Card Room faces the near corner by the market lane. Place the training hall along a quieter edge, pens toward the fields, and cottages around the remaining sides. Keep the middle open for livestock and carts. |
| **Four Fords** | The bridge approach opens into a **triangular toll market** where onward roads divide. Bridge parapets give way to posts at the bridgehead. Carry the ferry approach into the junction on a visible lane. | The bank faces traffic arriving across the bridge. Carters’ Rest and its turning yard take the broad side. The Card Room door faces the fork, with the dojo on an onward street. Keep the junction clear enough to see which road continues across the bridge. |
| **Cinderwick** | The two harbour approaches feed a **long industrial street with a widened weighing court**. Cinder shoulders and low masonry mark the settlement. Enclose individual forge yards and leave the through street clear. | Copper Assay House and Counting House face across the weighing court. The Card Room takes the first bend toward the docks. The dojo opens off a street outside the working yards. Keep furnace deliveries on side lanes and put homes behind the trade frontage. |
| **Kell** | The valley roads meet at a **lower trading court**. A visible, walkable ramp folds back to an upper terrace. Stepped retaining walls follow the hillside and end at actual openings. Build both terraces on the existing surface navigation unless a measured site proves a separate level essential. | The bank and Card Room open onto different sides of the lower court. The Crystal Archive terminates the upper walk. Put the dojo on the terrace route with a usable landing and homes along the quieter upper lane. A player below should see where the ascent starts. |
| **Highwatch** | The pass road bends through a windbreak into a **three-sided sheltered court**. The busy street ends at the lodge. Keep onward regional travel on a clearly joined outer lane. Low windbreak walls, rock and snow banks define the exposed edge. | The Watch Lodge closes the far side. Put the bank on the sheltered inner face, the Card Room at the near corner, and the dojo on the return lane. Cluster homes behind the windbreak. Keep the view toward the lodge open from the mouth of the court. |
| **Aldermoot** | Land routes enter real gates in the masonry circuit. The harbour road joins a gate approach. A **gate-to-palace avenue** meets a separate commercial square before the palace forecourt. Keep working gates recognizable from both sides. | The Council Palace terminates the civic axis. The bank and Card Room front the commercial square. Give the training hall its own public approach off the avenue. Keep residential lanes and service yards behind the principal frontages. A visitor arriving from the ferry should reach commerce before the palace. |

## Roads, gates and doors

Keep the existing nine land links. Tallyport connects to Four Fords and Haverly. Haverly also connects to Four Fords and Kell. Four Fords also connects to Aldermoot and Kell. Kell also connects to Highwatch and Aldermoot. Highwatch also connects to Aldermoot. Keep both terminals of all four ferries usable in both directions: Tallyport–Brackwater, Brackwater–Haverly, Four Fords–Cinderwick and Cinderwick–Aldermoot. Inventory the Marigold arrival separately.

1. Draw each incoming route on a common north-up tile grid from outside the town envelope. Mark its final turn, threshold, first indoor destination, onward connection and return view. Several roads can share one gate where terrain and traffic justify a common approach.
2. Reserve the crossing, bridge deck or ferry landing first. Carry the same walkable road surface and width through the opening and onto the intended street. At a shared gate, join the approaches outside the opening. Keep roofs, trees, wall ends, signs, market stalls and NPC gathering points clear of the sightline and movement corridor.
3. Reserve complete building footprints and the walkable tile outside every door before filling secondary parcels. Align the public space to the painted jamb even when the available façade only has one supported facing. A bank opens directly onto the public surface. A casino on a bend has a visible approach from the hub and can be reached with at most one turn off it. Check both using the final collision grid.
4. Trace the assembled result in both directions, including the join between the regional route and local street. Compare chart, waypoint destination, road paint and the physical walk. A navigator finding a shortcut across grass does not demonstrate the intended street is continuous.

## Build order and evidence

| Stage | Implementation work | Evidence to advance |
| --- | --- | --- |
| 1. Survey and draw all eight | At one tile scale, overlay dry land, existing parcels, door masks, bridges, ferry terminals, dungeon approaches, safe arrivals and protected story points. Draft the new road centerlines, thresholds, public spaces, secondary plots and usable room entrances. Inventory services and story anchors that have to work when a new character arrives. | Eight named, dimensioned, north-up site plans and an approach register covering nine roads, four ferries and the first landing. Compare the eight shapes side by side with names hidden. Resolve any pair that reads as the same square. |
| 2. Prove two playable arrivals | Build Tallyport first for the guided day, then Brackwater for the two-ferry fork. Author each town’s geometry explicitly and reuse common stamping and validation helpers. Reserve routes before parcel placement and decoration. Keep this iteration on the integration branch. | Land from the Marigold, find the bank, card room and dojo, then sail to Brackwater and find the civic deck from either terminal. Open phone and desktop captures of both arrivals, their centers and bank doors. Record before/after walking distances and explain any longer principal approach. |
| 3. Finish the border art kit | Inventory shipped terrain and architectural art against the eight drawings. Review Haverly’s soft edge, Brackwater’s timber edge and Aldermoot’s gate at gameplay zoom. Reuse approved grass, dirt, timber and quay pieces. Fill proven gaps such as hedge ends, ditch crossings, retaining-wall corners and gate jambs. | A per-town reuse/gap list and assembled views from inside and outside. Check seams, depth order, collision alignment, clear openings and scale on both viewports. Obtain the existing approval before paid generation or a change of generation settings. Pack through the established art pipeline. |
| 4. Build the remaining streets | Implement Haverly and Four Fords to exercise soft boundaries and a bridge junction. Follow with Cinderwick and Kell for service yards and terraces. Finish Highwatch and Aldermoot with the pass and multi-gate approaches. Run the same parcel and endpoint checks after each pair. | Eight distinct centers, usable venue doors, logical back lanes, and a completed approach register. Observe a resident or regional adventurer reaching the public services in each town. |
| 5. Exercise fresh worlds and release | Start a new game on the combined candidate and complete the route, visual, story and service review. Save, relaunch and check that the game resumes on the new streets and in the new venues. Reconcile the gameplay, architecture and art documentation with what actually ships. | One coordinated release candidate, exact-commit verification and hosted player-flow evidence. Close this plan against the released commit. |

## Implementation ownership and compatibility

- **Regional geometry.** Start in `game/src/geography.js` for town anchors, envelopes, link identities and landmasses. In `scene_b.js` and `scene_world.js`, replace the repeated town-center stamp and center-directed road endpoints with the authored sites and approach points. Check the late Aldermoot road pass and harbour connectors against the same entry points. Preserve coastlines and ferry identities. Derive chart and walkable ground from the assembled world.
- **Buildings and services.** Use `scene_venues.js`, `interiors.js` and `landmark_footprints.js` for the existing venues, stable building IDs, native doorway and footprint registration. Move the building, threshold, map marker, sign, service actor and upstairs/cellar return as one parcel. Preserve the designed dojo outline and its usable levels. Keep the bank counter and casino interaction reachable from the new street. Resolve quest destinations and adventurer stops to the moved service or a verified approach tile.
- **Navigation.** Follow each named destination through `navigation.js`, `scene_cartography.js` and the ferry checks in `world_services.js`. Verify the zoomable chart, searchable directory and on-map waypoint all identify the same entrance or landing. Walk up to and tap a relocated NPC to verify the existing name/job label and interaction at the new position.
- **Shared routing.** Treat the game build as complex because the same street and entrance geometry feeds player movement, charts, ferry approaches and the regional adventurer’s service routes. A misplaced or blocked threshold can break all four. Keep a single registered approach for each destination and verify it after all building, terrain and decoration passes.
- **Coordination.** One integration owner owns world-generation order and the release. Town builders can own disjoint site data. Coordinate overlapping venue, art and NPC work before editing shared files. Integrate against the current release owner’s candidate, use the repo’s normal CI selection, and record the handoff and any unresolved visual or save issue.

## Acceptance and release checklist

- [ ] **Town identity.** Review eight overhead plans and eight walking-height center captures together with labels hidden. Record how to distinguish each by street shape, entrance sequence and first landmark. Rework ambiguous pairs. In every town, show the bank threshold touching the public space and the casino door or its first turn visible from that space.
- [ ] **Continuous travel.** Check both endpoints of all nine roads and both directions of all four ferries. Trace road or boardwalk surfaces through every intended entrance with the final collision mask and player clearance. Walk each distinct entrance in both directions with ordinary controls. Check chart waypoints at gates, bridges, docks and bank doors. Verify free return ferry service and the Marigold’s separate first arrival.
- [ ] **Playable towns.** Enter and leave every moved public venue. Use each bank and card room, enter and return from the dojo gallery, and check access to the civic buildings, homes, dungeon approaches and outlying services. Exercise the normal first-day path, crowded door movement and a regional adventurer’s service visit. Check occupied doorways for path stalls.
- [ ] **Fresh-game persistence.** With newly created characters, save and relaunch in a town and in an upstairs room. Set a waypoint to a venue and confirm the restored route reaches the correct threshold. Verify a dungeon exit lands on the intended surface approach.
- [ ] **Visual evidence.** Open 390×720 and desktop captures at gameplay zoom of every center and representative approaches for all edge materials. Inspect both sides of the three border prototypes, doorway overlap, physical openings and sightlines. Record browser/device coverage accurately.
- [ ] **Release evidence.** Exercise the affected navigation, cartography, world-services and world-progress checks and the world-travel, buildings and living-world browser coverage. Add regressions for uncovered route joins and relocated service entrances. Follow the actual verification selector and its shared-world fallback. The release owner verifies the exact Actions commit, published HTML hash, hosted arrival, town-to-town travel and affected offline restore. Record commit, run, date, hash and limitations in the tracked release record.

## Candidate measurements

The assembled plans are in `src/scene_towns.js`. The project’s painted paving, planks, fences, boulders, masonry and quay edges supply the first release. Kell’s streets stay on the surface navigation grid. The upper court and lower market are connected by a winding lane edged with stone.

| Town | Walk from chart arrival to bank | Walk to card room |
| --- | ---: | ---: |
| Tallyport | 10 | 24 |
| Brackwater | 18 | 23 |
| Haverly | 14 | 31 |
| Four Fords | 9 | 27 |
| Cinderwick | 5 | 36 |
| Kell | 9 | 31 |
| Highwatch | 12 | 28 |
| Aldermoot | 17 | 32 |

Brackwater’s civic walk is 8 tiles from the market arrival, down from 134. All banks open directly onto their authored public ground. Aldermoot’s palace retains its separate civic approach, so its court is farther from the new commercial arrival.

## Verification and release progress

- The local core and build checks passed. The first focused browser run on the integrated layout passed 18 cases across desktop Chromium, phone Chromium and phone WebKit. It covered the mainland street network, all eight ferry directions and adventurer combat. The separate walking audit crossed the 17 distinct mainland road endpoints in both directions using normal movement keys.
- The first exact-commit Actions run confirmed the core build and exposed an overlap at the Tallyport Examiner. Reserve each outdoor Examiner court before placing buildings and verify the center and all four approaches against the final collision grid. [Initial release run](https://github.com/caseyschindler123/Brasswake/actions/runs/46568700664)
- The follow-up browser checks passed on all three profiles. They exercised the public battle entry, Examiner defeat and recovery, movement during and after the Examiner prompt, and a walk across the river bridge. The bridge fixture now finds the built river span, and the monster fixture selects a creature available to the player.
- The cottage reload check also passed on all three profiles after the fixture let pending ambient audio finish before navigation. It still checks the placed house, payment and restored save.
- The next Actions run exposed scenery in front of the creature-art fixture. The fixture now selects a clearing with room around its wings and keeps the same visibility and eight-direction assertions. Nine local checks passed across the three profiles, and the contact sheets were reviewed. [Second release run](https://github.com/caseyschindler123/Brasswake/actions/runs/46573189776)
