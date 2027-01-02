# Measured town design

[Building creation guide](guides/buildings.md) · Start with the existing example before extending this system.

## Eight-town revision

A street counter occupies its own cell even when the attendant uses a human sprite. Reserve the footprint before choosing a customer square. Check all eight towns from the public side and keep that square clear of roofs, doors and stair approaches. In Tallyport the Harbour Workshop sign hangs on the jamb of the double cart doors. The Dock Cat strolls around a two-by-two patch on the public quay, pauses near a visitor and keeps the boarding contact open. Keep her lesson identity and guide entry together.

The [approved town survey](../src/pilgrimage_town_plan.js) gives new addresses and public walks for the [verified release](RELEASE_HISTORY.md#pilgrimage). Use the original measured lots for identity and the destination register for placement. Survey both leaves of wide doors, the walking space beyond each threshold and the return trip from upper floors. The turn above the Kell hall drop leads to side stairs. Keep all three steps outside Tallyport Maps clear. Set the street approach, board and rail opening together at each stadium. Check both the daily street and a tournament in progress before accepting a site.

## Released survey

Use this method for new or rebuilt towns. The surface uses a shared 2:1 projection, with separate registered layouts for owned estates and dungeon interiors. Start with the [Tallyport register](../src/tallyport_plan.js) and [regional plans](../src/world/regional_town_plans.js). Check each address against the [lot moves](../src/pilgrimage_town_plan.js) and [competition grounds](../src/pilgrimage_competition_grounds.js) before placing doors, stairs, actors or markers. The [measured walks](../src/regional_walks.js) supply public grade, entrance and floor data.

## Survey the working settlement

Read the released world and record its source revision. Enumerate actual generated buildings, services and floor identities, including lots outside the city rectangle. Survey shore, water, rock, docks, bridges, ferry routes, landmarks, arrival, regional road junctions and dungeon returns. Record a northwest world coordinate and width × depth for every lot. Check each street and foundation against individual terrain cells.

## Establish the grid and scale

World X increases east and Y south. A W × D lot beginning at (x,y) occupies x through x+W−1 and y through y+D−1. Draw the same register north-up and from the game camera. At a 64 × 32 reference scale, a ground corner projects to (32(x−y),16(x+y)). Project height vertically from that point. Apply zoom, translation and inverse projection consistently to the scene, sign faces, touch targets and actors’ feet. Paths may curve and furniture may turn within a room. Their placement still follows the shared world axes. Draw the personal charts and minimap in a separate top-down plane. In Tallyport, rotate that plane by 45° with north up-right and use a uniform scale for terrain, routes, pins and the compass.

Allow 1.50 m per horizontal tile. Review with a 1.75 m adult. Ordinary rooms start at 2.40 m clear and civic halls at 2.70 m. Working warehouses, stables and training floors can use 3.00 m. Allow 0.25 m for structure between occupied levels. Register floor elevations before choosing roof pitch.

## Lay out streets, doors and rooms together

Plan a clear walk from arrival to the square. Put quieter homes and patient rooms on side streets. Map cargo movements to working yards. For each opening record its wall, zero-based bay, span, threshold, first exterior tile, interior destination, purpose and sign bay. Count south-wall bays eastward and east-wall bays southward. Center each opening in its span. A single door is 1.00 m wide × 2.05 m high. Double doors are 2.40 × 2.40 m.

Draw every level in parcel-local tile coordinates. Record each room’s width, depth, origin, clear height and connecting openings. Subtract open courts from walls, upper floors and roofs. Keep furniture width, depth and occupied cells with the room plan. Leave space to use each object. Register the stair footprint, uphill heading, foot, landing and corresponding opening. Fit its flight into every linked level. Room dimensions describe gross planning modules where a curved perimeter cuts their corners.

### Projecting building signs

Anchor a short rail in a solid pier or timber beside the entrance and hang a double-sided sign beneath it. In plan, the rail extends outward and the board stands at 90° to its supporting wall. A south-wall rail extends south and an east-wall rail extends east. On a curved frontage use the local wall segment at the mounting point.

Mount the rail west of a south-facing door or north of an east-facing door, below the eave on the wall. Include the wall plate, support, hangers, board edge and reverse face. Leave a blank bay where the complete board would otherwise project over an opening. Place directions on a grounded timber post. Compose each set of headings as one projected post with thick arrow boards. Where both north and east pointers are needed, hang the north board below the east one. Give noticeboards and other interaction targets their own visible street space on a standing surface.

Use the same 0.96 m square [painted face](ARTWORK.md#shop-signs) for each trade. Project the full tile onto the hanging board. Keep lettering and pictograms upright on either wall. A shared door has two adjacent full faces. The market uses the direction of the counter. Keep the projected corners as the tap boundary and leave the door free for entry.

Reserve the bracket, board width, thickness and hanging height when laying out the door and windows. Leave clearance for the open door, shutters and passing characters. Check the projected silhouette from the street at playing scale so the sign reads from either approach and leaves the window and doorway legible. Use the same board vertices and depth for painting and tapping. Check sign, door and two-finger input separately at normal and pinched zoom.

### Stair transitions

Use the same surveyed run, width, deck height and rise for walking and drawing. Register the high landing at the north lip. Keep the whole tread surface and far rail behind the climber, with the near rail in front. Frame the opening at the higher floor, shade its lining and steps with depth, and clip only the descending flight. Switch the cutaway once the boots project inside the opening on that floor. The bank has two flights in one shaft. Hold the chosen flight through a reversal. Preserve the existing landing checks and save positions independently of the visible floor.

At the floor-change line, sweep the character’s full collision radius along the centre and both usable edges of the flight. Use each storey’s actual wall outline, including bevels, rails and fixed obstacles. Switch floors only when the fractional foot position fits within the destination footprint and the approach to the landing is clear of walls and fixed obstacles. Commit the floor and position together. If the landing narrows, guide the approach into that clearance while the player can still back down.

Reserve each surveyed landing on its own floor from fixed furniture and from the standing and walking routes of public-room workers. Check that a worker can keep moving and the player can still return down the stair.

Keep the Tallyport monastery’s west rail as a regression case. A climb roughly one third of a tile west of centre cleared the lower wall but placed the player inside the upper gallery bevel. For each new or changed stair, walk up and down along both rails and the centre with ordinary movement controls. Pause or reverse at the last tread and walk away from both landings. Check save and resume near the transition, including recovery from a previously invalid landing position.

## Author from the ground outline

Register a footprint for each storey. Use its outline for the exterior walls, interior floor, collision and occlusion at that elevation. Where an upper storey steps inward, the exposed lower roof ends at the upper wall. Include the stair enclosure in the occupied footprint. Register curved walls and door jambs first. Project the front, side and top of each surface independently. Register door leaves, lintels, sign faces, treads, risers, rails, furniture feet, piles and deck planks to their physical planes. Lift the occupied roof. Keep the rear elevation and lower foreground walls and moving leaves to a solid 0.48 m sill. Use 0.13 tile returns and 0.64 m room, screen and courtyard dividers. Preserve the 0.93 m training guard, 1.02 m stall rail and terrace guards. Attach lights and window fittings to intact backing. Separate the full-height preview and occupied corner caches. When a foreground surface overlaps the character, fade its pixels inside a feathered circle around the character. Preserve wall detail beyond the circle and keep surfaces behind the character solid. Use a single aperture for the preview, the shell cut and the moving leaf. Paint the room and its furnishings behind the opening, then the threshold and leaves in depth order. Keep the masonry sill below the leaf. Along the east wall, align planks, rails and hardware with its projected plane. Preserve collision through the threshold.

Use regional painted materials and daylight. Add wear where it has a cause, such as polished thresholds, replaced boards or damp masonry at grade. Check the finish at the actual play scale.

Keep roof axes and measured eave endpoints fixed. Older or maintained roofs normally show visible but localized wear. Mix them with new roofs and small runs of replacement tiles. Tie dirt, shifted courses and rain runs to the slope, eave, valley or chimney that caused them. Use stable lot and roof coordinates so placement, movement, zoom and saved houses keep the same marks. Brackwater catches moss and grass or reed seedlings against damp eaves. Harbor roofs pick up salt, Cinderwick roofs catch soot below exhaust, and Highwatch holds irregular snow and ice in sheltered joints. Keep the marble avenue and civic Aldermoot roofs generally well maintained and let the old quarter show some longer use. A house built abroad takes roof material and geometry from its blueprint and surface weather from the local climate. The placement preview and completed estate use the same weather coordinates and rendering path. Reuse the static roof raster for town buildings and keep the estate weather face cache bounded at 2 MiB.

Project authored snow and moss sprites onto the measured roof plane. Group the deposits where a lee eave, ridge or valley catches them, with thinner coverage on sunlit slopes. Root reed sprouts and hanging ivy at visible eaves and keep them behind any nearer face. Use the lot and face coordinates to repeat each deposit's location and silhouette at every zoom. The base material carries its own aging, repairs, soot and discoloration. Roof weather adds snow and living growth. The [roof deposit source record](reference/roof-deposit-art-sources.md) owns the atlas and its packing receipt.

Sort a roof and its exposed lower shoulder against actor and fixture feet using the local projected edge of each surface. Where a roof folds around a court or recess, nearer slopes cover the farther gable and its trim. Cap each shared wall at the eave of the building that owns that face. A roof in front of an outdoor player uses the configured transparency only when it covers the player. Extend the feather toward the approaching ground so the feet and adjacent paving read together. Leave foreground approaches, distant roof pixels and the open courtyard visible at their own depths. Verify the two sides of a re-entrant corner, a tree rooted behind a roof, a sign in front, an upper setback and an empty courtyard at normal and fractional zoom.

Keep the occupied roof raster bounds available for culling. The cached regional roofs use 1.5 backing pixels per logical pixel within a 16 MiB budget. At a dense street, warm the view and check that drawing the same frame does not rebuild roof textures. Measure frame intervals separately from visual proof.

Give exterior walls and interior partitions a physical thickness. Draw the inner face, outer face, top and exposed ends from shared corners. Return the jambs and sills into openings. Keep the wall cap and the thickness of the jamb visible during an interior reveal. Check both elevations of a room with an example containing a single, recognizable furnishing. Window glass can show that furnishing only where the actual room places it.

Register each upper floor against its own exterior outline. Include stair enclosures and roof shoulders in the section drawing. Compare the closed exterior, exposed floor edge, collision boundary and standing room at the stair landing. Treat projecting items as solids too. A chimney needs a roof intersection, rising sides and a cap. A quay needs a vertical face between its deck and the water.

Check trees at both root and crown. Walk around the intact building and inspect each occupied floor from the nearest tree. Apply the same check after placing or restoring an owned home.

Count the assembled sites by stable ID. The regional hall survey now visits 267 ground sites outside the measured harbour and rural landmarks, including the 24 camp buildings and four newly accessible Blackwake cottages. Count the 18 measured harbour buildings and the 24 rural landmarks separately. The architect belongs to the regional survey. Keep player-owned homes, closed exterior lots and non-walkable openings out of this register. Fit portable objects to named supports and place wall-backed cases against opaque bays.

For new or revised interior stairs, measure both mouths against their destination floors and tie the visible tread, floor opening and accepted foot positions to the same flight. Prefer a continuous wall, or guard the exposed side where a short flight shares an aisle. Preserve the routes to the stair mouths when fitting furniture.

## Plan the interior render cache

For each occupied floor, identify stationary work reused every frame. Start with the floor finish, fixed rugs, threshold wear and other painted floor details. Wall faces and caps, fixed counters, shelves, stair treads and rails are also candidates. Keep separate pieces wherever a character can pass behind or in front, or where a wall can fade. Composite those pieces in scene depth order. Keep people, moving doors, changing contents, animated light and the player’s transparency circle live.

At a measured exterior, compare the player’s feet with the nearest facade on the same diagonal sightline. A character standing in front must stay visible across a wall seam, open door or threshold. Preserve the order of the preview, trim and door. Check both sides of the Harbour Monastery entrance, including the final fraction of a tile.

Reuse completed layers in the measured building cache. In Tallyport its normal 32 MiB budget covers exterior shells, their doorway backings, occupied floor layers and the temporary reveal buffer. Open doors and windows share a separate 3 MiB town cache for static depth bands. Identify occupied-floor entries by building instance, floor and the layout and artwork they represent. Reuse cached geometry at each zoom. Composite the reveal only where a foreground face intersects the player’s circle so the rest of the cached surface keeps its full opacity. Refresh affected pieces when furnishings move, a layout changes or final art replaces a temporary image. Save persistent gameplay facts such as furniture placement through their owning system. Recreate rendered layers from those facts on load.

In Tallyport, when painting from the street, intersect each stationary room part with the doorway or window canvas in the room’s original coordinates. Keep the same 2× source grid with a five-unit filter margin at cropped edges. Skip empty intersections and release each temporary surface after compositing. If a scratch context is unavailable, paint directly into the clipped destination. Build full reusable parts only on room entry. Keep the moving door leaf, people, shutters and night light in their original drawing order. See [measured rooms](../src/scene_tallyport_architecture.js), [town windows](../src/scene_town_windows.js) and the [graphics checks](../qa/rules/graphics.test.cjs).

**Tallyport street views.** [The camera](../src/scene_tallyport_view.js) gives the [exterior painter](../src/scene_tallyport_architecture.js) a viewport padded by the 22 CSS pixel sign reach and 12 CSS pixel touch tolerance, plus two logical units for the reveal. Reject fully outside strips before computing depth and sorting. Keep each remaining strip’s original source rectangle, including the short final column. A sign near the edge can still test a centre just outside the screen. Check the player and companion through the same wall at fractional camera positions.

Profile a furnished room before choosing more layers. Compare frame times at the same camera position, then walk past a foreground wall and between furnishings with NPCs present. Check slow frames, cache memory across floor changes, and the view through an open door.

## Check the assembled town

Sight the staircase from the foot, midpoint and upper landing with a standing character. Project and sort each tread, riser and rail along the run. Keep the near rail open enough to read the ascent and check that the rear walls of the stair tower paint behind the character at the landing.

For moored vessels, register the bow, stern, beam and deck height against the pier. Fit one painted hull, deck and rig to the measured stations. Check the mast feet against the walkable deck. Fit cargo gangways to a real pier tile after resolving the berth. Keep a ramp visible when its hull leaves the phone viewport. Check the waterline and deck planking at playing scale. Seat ladders at the actual water lip and leave the walking surface clear.

### Piers, crossings and coastal edges

At Four Fords the two lake walks follow straight timber runs with level corners. Net, North Market, Guild, Willow and West Outlet serve the western bank. East Lake and Boatyard serve the eastern bank. Keep the boatyard launch clear. Use the original dry survey until the scenery roll finishes, then fit the public walks with a flat lane and the existing pier edges. Preserve an older household claim by retaining the prior walk where the new alignment would conflict.

The local skiffs and sailing tenders use surveyed wet berths. A nearby working boat takes visual priority. Scenic boats give no travel, cargo or boarding rights. Test both walking directions and tap routes with [the generated settlement survey](../qa/journey/grounds.cjs).

Register the walking surface and the drop separately. Build the visible south- and east-facing drops from the exposed edge of that same surface outline, descending vertically to water or lower terrain. A continuous deck, landing or crossing shares a walking surface at its join. Match the waterline to the actual coast.

At an inside corner a face can project over foreground ground even when its immediate neighbour is water. Subtract the projected top surfaces of nearby same-height or foreground walkable ground from the visible drop face. Include timber decks, stone quays, crossings and natural banks. Use the same camera transform and surface vertices for the mask and the floor at every zoom. Leave exposed faces visible over the drop and apply the mask to the face layer so it leaves the floor texture, props and actor feet intact.

Check both visible orientations, inside and outside corners, deck and quay joins, crossings and the natural shore at normal and increased zoom. Compare the ground pixels with the face layer enabled and disabled. Use a standing or walking character to verify the joins read as continuous and inspect the exposed faces over water for intact depth.

Water beneath a stilt building or boardwalk belongs to the same continuous ground layer as the adjacent channel. Use the same material scale, waterline and ripple phase. Apply a soft shadow on that shared surface, then draw piles and deck edges at their actual depths. Keep dry ground and the accessible upper deck on their own planes. Water below a walkable deck leaves movement and fishing eligibility on the upper tile as registered. Verify the shared texture and exposed piles along both visible channel edges.

Compare the registered lots, door bays, routes and stair landings to the generated world. Walk from arrival through the square, approach doors on both orientations, turn a corner, use each service and walk each linked stair both ways. Include staff and actual furnishings. Check an upstairs save, an old surface save inside a moved parcel, dungeon return, regional gates and ferry. Check screen-direction controls and taps near the view edges. Open phone and desktop captures for the quay, street, cutaway, doorway, stair and furnished room. Record the released commit, verification and device limitations.

## Owned estate geometry

Use the blueprint’s measured foundation, opening and floor plans for the placement preview and the built house. Town material and roof profiles determine the roof shape, pitch and wall finish. Tier determines the storeys and window rows. Fit eaves, hip and gable returns, sills and roof intersections to those planes. On the Aldermoot castle, register the terrace and each crenellated tower against its standing-level footprint.

Lay each new foundation out with a dry, buildable one-tile setback on every side and corner and a clear route to its door. Keep the grounds open. Site farm squares and stall footprints through their own placement previews. Keep physical pen rails, crop rows and their approaches on the measured terrain plane. Preview, commit and reload should agree on collision, clearance and placement. Review the coastal setback, open approach, occupied pen and adjacent crops at play zoom. Use [household gameplay](02_GAMEPLAY.md#10-houses) for fees and legacy property rules.

Set the eave beyond the wall where the form supports it. Model the edge thickness and seat the fascia, brackets and gable under the roof. Vary silhouette, window bays and shutter states by roof run and storey. Project furnishings with the actual floor. At private eaves, sort nearby trees by rooted contact and the occupied roof plane. Verify trees on either side of the house from the street and from the cutaway.

## Tallyport

World coordinates run east and south from the northwest. The 53 × 36 core runs from (961,2089) through (1013,2124), equivalent to survey (294,909) through (346,944). Keep the stable, tavern and three detached harbour premises on their surveyed outer lots. The square is 20 × 15. The three 57 × 3 piers meet the 7 × 77 quay. Preserve the world anchors for Marigold arrival (955,2111), ferry (956,2153) and fishing stance (905,2112). The westward piers read up-left with the 2:1 camera.

Keep the round Monastery inside the 13 × 7 world parcel at (1003,2103). Interior coordinates below are local to the parcel. The south pupil opening occupies bays 6–7 and the east exit uses bay 4. The 2 × 1 equipment rack occupies local (10,1). The 1 × 3 flight begins at local (0,2) inside its 2-tile-wide stair hall, clear of the curved shoulder. The bank has a records cellar and an occupied clerks’ floor.

The monastery gallery has 2.40 m of clear height. Its main drum measures 10 × 5 modules (15.0 × 7.5 m), starting at local (1.5,1), with rounded corner radii of 2.5 × 1.5 modules. The west stair enclosure meets the drum at local x=2.611, between y=1.253 and 5.747. It returns to x=0.35 at those two ends and x=0.05 along the flight between y=2 and 5. The resulting upper outline includes 55 tile centres, compared with 87 downstairs. The lower roof shoulders remain outside the gallery.

Within that outline the stair hall uses the 2 × 5 planning rectangle at (0,1), the study gallery uses 7 × 5 at (2,1), and the practice room uses 3 × 5 at (9,1). The curved shell trims each rectangle. The flight rises north from the ground approach at (0,5) to the upper landing at (0,1). The study desks occupy (4,1) through (7,1). The guarded 4 × 2 opening at (4,3) overlooks the mats. A save on the former upper rim restores to the nearest clear gallery module.

## Regional street and building rollout

Register through streets, market courts, secondary lanes and doorstep walks together. Preserve ferry berths, town gate cells and route joins. Place built districts over measured terrain and protect old positions and paid property. Review each doorway from a walking approach and against the overhead plan. Use the [eight-town atlas](atlas/2026-12-05-eight-walks.html) for the measured design and check current coordinates against the runtime registers.

Large parcels normally use actual wings, courts, transepts, recessed bays or a setback occupied floor. Register each footprint with its openings, furniture, stair landings, roof and collision. Existing floor coordinates continue to refer to the same parcel. A retired legal position recovers to a safe point on the same connected floor.

Map uninterrupted building materials using a continuous coordinate along the wall, floor or developed roof slope. A depth-sorted bay samples the same coordinate it would on a single undivided face. Crop out panel borders from repeating materials. Carry paving, masonry, plaster, shingles and trim through separately drawn slices. Use small overlaps only between collinear faces. Keep visible joints where a wall turns, a structural bay changes or a repair begins. Test both axes across actual split pixels at native and fractional zoom. Inspect the face while scrolling.

## Tallyport parcel and street schedule

Use world tiles for both tables. [Geography.fromTownSurvey](../src/geography.js) adds (667,1180) to Tallyport survey points. [TallyportPlan](../src/tallyport_plan.js) also applies setbacks, shifts and the Pilgrimage destinations to buildings. For example, Monastery survey (329,922) translates to (996,2102), shifts east three tiles to (999,2102), then moves to (1003,2103). The [scene](../src/scene_tallyport_layout.js) uses the exported coordinates directly. Applying the translation again would displace the building. Preserve earlier addresses for [save translation](01_ARCHITECTURE.md#pilgrimage-integration).

Each module measures 1.50 m. Entrance codes give the face and zero-based bay. S6–7 spans two adjacent bays on the south face. Check room boundaries, openings, fittings and elevations in the register. When updating this schedule, read the exported buildings and roads together. The road rectangles describe base paving before the [additional public walks](../src/scene_pilgrimage_towns.js).

| Premises | World northwest | Width × depth | Floors | Exterior entrances |
| --- | --- | --- | --- | --- |
| Harbour Counting House | (975, 2101) | 10 × 6 | cellar, ground, upper | S4 customers · E1 staff |
| Harbour Guildhall | (986, 2102) | 7 × 5 | ground | S3 guild entrance |
| Harbour Monastery | (1003, 2103) | 13 × 7 | ground, upper | S6–7 pupils · E4 court exit |
| Harbour Exchange | (966, 2127) | 12 × 9 | ground, upper | E4 public counter · S1–2 cargo entry |
| Harbour Card Room | (1003, 2132) | 14 × 7 | ground | S7–8 evening entrance |
| The Brass Anchor | (990, 2133) | 7 × 7 | ground, upper | E4 guests · S3 kitchen delivery |
| Harbour Workshop | (1002, 2115) | 9 × 6 | ground | E1–2 cart doors |
| Harbour Provisioners | (966, 2101) | 8 × 6 | ground | S3 customers · E2 stock |
| Harbour Infirmary | (980, 2091) | 7 × 5 | ground, upper | E3 patients |
| Tallyport Map Room | (968, 2089) | 8 × 7 | ground | S4 cartographer |
| Harbour Stables | (982, 2079) | 12 × 8 | ground | S5–6 horse doors · E6 keeper |
| Netmaker’s house | (967, 2080) | 5 × 4 | ground | S1 home |
| Pilot’s cottage | (973, 2082) | 5 × 4 | ground | E2 home |
| Chandler’s Jewels | (1015, 2114) | 5 × 4 | ground | S3 customers |
| Ferryman’s cottage | (1007, 2089) | 5 × 4 | ground | E2 home |
| Marigold Stores | (966, 2142) | 13 × 9 | ground | S6–7 cargo · E1 tally clerk |
| Harbour Warehouse | (987, 2149) | 12 × 9 | ground | S4–5 freight · E6 dispatch |
| Harbour Office | (951, 2169) | 11 × 8 | ground | S6 port business |

| Public space | World northwest | Width × depth |
| --- | --- | --- |
| Quayside | (959, 2088) | 7 × 77 |
| North pier | (905, 2111) | 57 × 3 |
| Cargo apron | (945, 2111) | 17 × 11 |
| Middle pier | (905, 2130) | 57 × 3 |
| Ferry pier | (905, 2152) | 57 × 3 |
| Town square | (973, 2107) | 20 × 15 |
| Market floor | (975, 2109) | 16 × 11 |
| Landing | (966, 2107) | 7 × 6 |
| Portico | (971, 2113) | 2 × 9 |
| Architect walk | (966, 2120) | 6 × 2 |
| Market bridge | (993, 2109) | 10 × 3 |
| School walk | (1003, 2110) | 16 × 2 |
| Monastery court | (1016, 2101) | 6 × 7 |
| School Lane | (1016, 2098) | 2 × 12 |
| East Road | (1013, 2089) | 2 × 11 |
| Gate turn | (1013, 2087) | 4 × 3 |
| Ferry steps | (1012, 2091) | 1 × 2 |
| North bridge | (982, 2098) | 36 × 2 |
| Map Room steps | (970, 2096) | 5 × 1 |
| Stock lane | (974, 2099) | 1 × 8 |
| Clerks’ alley | (985, 2100) | 1 × 7 |
| Pilot walk | (978, 2084) | 2 × 2 |
| Mews | (980, 2087) | 15 × 2 |
| Horse yard | (984, 2089) | 7 × 2 |
| Keeper path | (994, 2085) | 1 × 2 |
| Cart lane | (1011, 2112) | 3 × 12 |
| Jeweller walk | (1014, 2118) | 6 × 2 |
| Smithy apron | (1014, 2120) | 4 × 3 |
| Market exit | (976, 2122) | 3 × 2 |
| Harbour Bridge | (975, 2124) | 41 × 2 |
| Public counter | (978, 2126) | 2 × 12 |
| Exchange wharf | (966, 2136) | 12 × 3 |
| Stores access | (979, 2138) | 2 × 14 |
| Marigold loading | (966, 2151) | 14 × 2 |
| Inn stoop | (997, 2136) | 1 × 4 |
| Evening walk | (1005, 2139) | 11 × 2 |
| Evening court | (1006, 2139) | 9 × 5 |
| Freight apron | (990, 2158) | 6 × 3 |

Curved lane reservations follow the individual walk cells in the register. Preserve their approach, paving and width when moving a frontage.

### Harbour room plans

The monastery keeps the central sparring floor open. Put practice weapons along the back behind the dummies. Keep the master’s desk and tunics beyond the east partition. The gallery’s study desk, notes and reading stand face the central well. Reserve the west landing and the path to the east meditation alcove. The Harbour Exchange separates weighed goods from manifests and sales downstairs. Upstairs, instruments belong by the court and the large navigator’s chart sits on the pilots’ side of the stair.

At the stables, a passage at local (8,7) connects the main aisle to the customer side of the tack counter. Leave it open when moving stock. The [floor checks](../qa/rules/world.test.cjs) walk the compiled plan from a threshold or landing to both sides of every room link. Also check the staffed room using ordinary controls.

### Harbour trade approaches

The workshop’s east cart bays face (1011,2116) and (1011,2117). Keep both clear of the jeweller’s walk. Provisioners faces south at (969,2107), with delivery access at (974,2103). Leave the stockroom link at local (4,2) open. The Card Room’s two south bays meet the evening court at (1010,2139) and (1011,2139). Leave the hall open for play and keep the return to the inn clear.

Translate the original workshop and provisioner by plan identity before fitting the finished lot. The original 6 × 4 and 6 × 5 sites still identify seeded buildings for [save translation](systems/saves.md#map-migration). Preserve the shop, staff and home identities. Refit the public walk around the actual finished frontage.

### Regional workshops

After seeding the original 6 × 4 workshops, the [regional refit](../src/scene_regional_grade.js) reads the [six workshop masks](../src/pilgrimage_town_plan.js) in world coordinates. All retain the original south door at bay 3 and the same service and plan IDs. Keep the workbench, apprentice, smiths and customer stances within the finished footprint. The inside cell on the entry axis stays clear.

| Workshop | World northwest | Width × depth | Public approach | Constraint |
| --- | --- | --- | --- | --- |
| Reed | (1614,2707) | 6 × 6 | (1617,2713) | The northwest corner leaves two cells for the 0.45 m deck turn. Retain the 0.75 m raised floor and its original two treads. |
| Wool | (1425,1914) | 8 × 5 | (1428,1919) | The rear walk follows row 1913 below the grounds. |
| Ford | (1146,1624) | 8 × 5 | (1149,1629) | Keep the tapered southwest frontage below the main crossing route. |
| Copper | (356,1299) | 8 × 6 | (359,1305) | Keep the west passage and south street. |
| Crystal | (1540,1109) | 6 × 5 | (1543,1114) | Preserve the side lane by Provisioners and the setback from the architect. Move the street lamp and its light outside. |
| Watch | (1516,423) | 8 × 5 | (1519,428) | The rear walk follows row 422. |

### Reproduce a town survey

From a registered checkout with a [managed build](NIGHTLY.md#project-cleanup), run `node qa/temporary.cjs qa/town-survey.cjs <output.html> [earlier.html]` in `game`. Use a fresh output name in the review folder. A single run records the built revision. Pass its HTML file as the optional last argument on the later build to compare maps and floor plans by stable ID. The [survey](../qa/town-survey.cjs) reads generated buildings, public paving, route areas, entrances, service positions and the actual rooms loaded for each upper floor and cellar. Camp and country footprints appear separately. The report uses a synthetic household with no personal homes.

The December survey covers 194 town lots, 236 floors and 198 exterior door records, including 13 Blackwake lots with four closed cottages. A door can have two leaves. Check each leaf in play even when the first apron is dry and connected. Existing projected sightlines at Copper Counting House, Crystal Infirmary, Council Workshop and the Aldermoot townhouse at (860,739) require a two-way walking check. Keep those sightlines separate from route failures. A clear strip is only a first estimate of expansion space. Check loading turns, street traffic, stairs, adjacent walls and protected sites on the generated surface before changing a footprint.

## Regional streets, grades and windows

### Regional walks and occupied lots

Start a tournament walk at the actual arrival. Four Fords uses the lakefront arrival at (1102,1665). Keep the northern mapping lane independent. At Brackwater follow the raised bank turn and landing circuit without filling the water. At Haverly lead north travellers past the infirmary and around the common. At Cinderwick join recovery to the weigh court without taking the road through the ward. In Kell keep the clinic near the lower south entrance, with two clear archive stair mouths. Preserve Highwatch’s eastbound supply stop and bend the return through the southern pass.

In Aldermoot retain the civic axis. Keep provisions at the tournament market and smithing beside the freight yard. The [town plan](../src/pilgrimage_town_plan.js) records each survey separately. Combine each original lot with its final destination before placing lights, workers and both floors. Apply a given survey once. The new shop occupies most of the old workshop, and the Kell infirmary has moved twice. Check the whole footprint and its door apron against previously claimable ground, including stalls and field cells. Keep new streets clear of saved claims.

In [Blackwake](../src/world/blackwake_plan.js) follow the same curved tile raster for the actual walk and its named ward. Keep housing plots outside the freight street, give the broker a short turn off the quay and leave four rows between the builder’s south wall and the smithy. Each of the four cottages uses an open central south door, a bed and a small table. Register those doors and roofs with the private shops while retaining the existing service count and discovery rules.

After furnishing, check visited and restored room positions against both stair landings and reserved customer squares. Check visiting workers at spawn, on departure and after their daily schedules resume. The Blotted Page’s stair turn is a useful regression case.

### Street details

The Reedworkers’ Hall has an open framed passage from its south aisle to the drying courtyard. Keep the floor clear on both sides of the passage and retain solid jambs and courtyard walls.

Lay out each settlement from its public routes and use the region's building vocabulary. Draw the actual floor, upper setbacks, passages, stair runs and protected approaches before editing terrain. The [eight-town atlas](atlas/2026-12-05-eight-walks.html) gives the cell register, each doorway and the elevation profile. Keep the original building and service IDs as save keys. When a parcel moves, map its old coordinates once and preserve both room-local coordinates and adjoining buildings.

Connect each flight to real terrain heights. Use one grade sampler for movement, camera, signs, actors and taps. Keep steep side edges closed. Reserve both landings and the full width of the flight. Before shipping, traverse at both edges and the centre, reverse on the run, reload at each landing and repeat at fractional zoom. Check both wet edge orientations, including the nearer dry side of an inside corner. Make overhead shelter locally transparent where it obstructs the player.

Painted exteriors use closed glazing on both storeys. A moving door reveals its actual room. Upstairs, the lower wall has an opaque backing so the street never shows through the ground-floor glass. For the modular fallback, retain the clipped interior at an open window. Use a deep reveal, finite sill and hinged wood shutter. Brackwater can use propped shutters for rain. Small leaded panes suit wealthy Aldermoot and exposed Highwatch. A shared party wall stays solid and has no windows. Clip to the surveyed aperture before drawing the room. Use the room's own static paint and moving actors in depth order. Keep interaction and navigation gated by the real opening. Verify east and south windows, an empty room, the room with a moving actor, and the matching indoor view. Retain a visible physical jamb and threshold regardless of the reveal setting.

Doorway rendering adds a recessed jamb shadow, a contrasting sill edge and a latch on the moving leaf. When the player’s reveal fades a usable opening, a green inner line with a dark edge follows its jambs and lintel. Apply the door’s depth and aperture clip, preserve the actor silhouette and leave the sill free of the colored line.

Build shutter leaves as solid timber with a distinct outside face and braced reverse, dark end grain, a lit top bevel and visible hinge pins. A typical leaf is about 6 cm thick. Rotate the complete leaf about its hinge for partly open shutters. Project Brackwater's rain hood with a visible underside, support stays and a narrow shadow at the opening head. Fit the full swing within the painted bounds. At play zoom inspect an edge-on leaf on both east and south walls and a propped hood. The original window outline still controls the clipped room view and reach.

For modular walls, choose public shutter states from stable building, bay and floor coordinates. Mix open, partly open and closed leaves and let some lots close all of their shutters. An opaque closed leaf consumes the entire aperture. Give successive floors their own opening schedule. Draw the room's fixtures and named people only inside its cutaway or clipped open bays. Give each gong, bucket and fixed furnishing one owning room so it can be drawn at the right level without appearing over its roof from the street. Register public staff under a stable service identity and use their assigned painted appearance in the room and window. Walk to the interaction point and verify the portrait, sprite, name and service for each new keeper.

Cache only immutable painted layers. The window preview can reuse depth bands of floors, walls, partitions and fittings. Render live actors, doors, reveal and changing light separately. Bound the preview raster cache and invalidate it when art changes. Record frame submission time and retained bytes on a busy phone scene. Pan across long material joins at native and fractional zoom. Texture coordinates start at the actual structure, so slicing a wall for depth does not restart a paint strip.

Cache the actual diagonal floor, including its stair opening. Broad rooms may lower the floor's backing density to fit the per-surface limit while nearby trim and fixed fittings retain their original backing scale. Check the complete surface and roof caches after visiting the largest rooms.

Roof modules are measured in metres. Use clay tiles or split shingles around 0.20–0.35 m wide. Paint courses from one surface coordinate field and use separate beam and eave pieces. Use reeds or split shingles in Brackwater. Keep town pavers in staggered courses with low-contrast joints. Reserve patterned marble for public trim and ceremonial accents. [Regional roof material sources](reference/roof-material-art-sources.md)

Large civic halls use quiet stone courses and a readable aisle from the public door. At the Council Palace, restrained stone veining, a woven runner and wall-hung council banners distinguish the processional route. Furnish the adjoining areas for reception, waiting, writing, records and council meetings. Fit smaller rooms for their job too. An architect needs a mapped counter, a working surface with plans and paper, and visibly mounted reference drawings. Put recognisable work surfaces and storage where the inside view can see them from the doorway. In narrow shops, fit a bracketed worktop inside the rear wall's reserved depth. Test the physical footprint of every fitting against door and stair approaches, reachable standing cells and staff interaction. Keep the aisle, threshold and stair approaches clear.

Carry stone courses across neighbouring retaining faces. Keep the taller joins at actual construction breaks, and give treads, risers and landings separate lighting while sampling uninterrupted stone along each course. Keep fixed props on level ground with the complete footprint supported. Feather exposed paving into snow in Highwatch and gravel or dirt in Kell. Paint the projecting roof, rake, fascia and bracket separately on covered walks. Give ordinary roofs a supported projection and material thickness at slope changes and party-wall returns. Set each bracket back on the post or wall and leave clear room for the survey's walking route.

### Kell and the Crystal Archive

Nell Vesper keeps an all-hours consultation station on the archive terrace. Identification checks a specimen in the current character’s bag and leaves it intact. Her illustrated notes appear in the Herbalist’s Atlas when that character can open the written entry. Archive notes and vision accounts belong to the character. Field finds and map locations still come from the ordinary guide rules.

Keep the lower court, turning incline, terrace, services and rescue approaches open. Place the white stag and bell in local textiles and murals, with a text account for players using reduced effects. The evening gathering uses the east court away from the market. Amber and violet crystal lamps mark the gathering, with woven cushions, a cittern and a frame drum in front of the group. The residents move to a shelter in poor weather. Use the household clock and regional weather to restore the same group on re-entry.

## Four Fords lakefront pilot

Four Fords occupies the southern lake outlet. The [surface register](../src/world_atlas.js) records the town marker (1107,1622), public arrival (1102,1665) and historical region origin (1030,1740). It lists the service foundations, retained identifiers, former approaches, protected homestead, standing stones and western woodland access. Furniture, doors, staff roles and upstairs destinations stay attached to their venues.

The western market and guild use a bank walk to the fishing piers. The lake boatyard uses the existing Central Lake ramp on the east bank. The south bank contains the inn, civic hall, bank and training services. The bank, card room and monastery each meet the public street at their surveyed exterior threshold. The four raised lakefront crossings and both Split Weir spans share the measured bridge rules. Walking approaches meet dry ground. Riverboats use the existing Central Lake and Tallyport River identities. The Cinderwick ferry retains its two public terminals.

## Outdoor camps in the world expansion

The fourteen active camps use the approved Eightfold envelopes in the [surface register](../src/world_atlas.js). The [district plans](../src/creatures/wilderness_camps.js) assign separate approach trails, habitat, structures, encounter packs and optional caches. Each exit belongs to the permanently walkable network. Pack homes stay away from the checked bypasses. Split Weir retains both river crossings. Wharf rats at the Net Sheds and Warden’s Mill give hunters two optional pulls away from the crossing routes. Shore crabs and harbor gulls remain available for early hunts. Smugglers’ Cove has a navigable ocean frontage, a dry route and two gangways to the captain’s deck. All 24 enclosed camp buildings have usable thresholds and solid furniture. A bed, supply table or cargo stack belongs on the walkable floor and must leave the door approach and escape open.

- 2026-12-12 — Trade three Split Weir Net Sheds crab slots for ordinary Wharf Rats. Keep the existing camp population, three caches, and dry and water routes.

- 2026-12-12 — Consolidate the ten retired outdoor sites into the published replacement destinations and existing regional wildlife. Move the Archive Wardens into the Brass Barracks records wing and the Wreckers’ Beach crews into Smugglers’ Cove. Keep public ferry identities and travel endpoints.

### Seasonal town presentation

**Seasonal roofs.** Keep roof material, age and damp-climate wear anchored to the lot. Draw light snow on the registered roof slopes. Reuse bounded roof layers with discrete deposit levels during accumulation and melt. Tallyport uses the shared snowfall event. The same roof geometry and local climate apply to the estate preview and finished building.

Keep window and threshold glow within the measured aperture. Shutters, jambs and moving people retain their normal depth. A lifted roof and connected stair retain their existing movement and collision. Under cover, weather particles recede and local light keeps the active room readable. Night brightness and reduced visual effects are device settings.

## Criminal encounters and services

Eight named watches serve each lawful town. Their posts cover the road, market, bank and harbour. The private criminal settlement uses an independent settlement identity and character discovery. Its reserved lane, lots and mooring fit against existing surface terrain.

## Stadium sightlines and building style

Casey approved all eight stadiums and the corrected gate sightlines in the 40-image in-game gallery on 24 December 2026. Material changes need personal review. The Chromium fixtures covered presentation only. Keep the entrance aisle free by standing three tiles down the rail, five in Aldermoot. Protect sightlines at Tallyport, Brackwater and Highwatch.

For a home built outside its region use the blueprint style in both preview and completed house. Local climate still determines snow.

The [approved survey](atlas/2026-12-05-eight-walks.html) supersedes the [earlier atlas](atlas/2026-12-05-town-atlas.html). Validate the survey with the [reviewer](atlas/review-eight-walks.cjs) and run the [compiler](atlas/compile-eight-walks.cjs) with --check from any directory. The generated header preserves the compiler’s original path for byte compatibility. Historical source labels in art manifests refer to their original revisions. Use Git at 00855c2d for original provenance and [field art](artwork/field.md) for current references.

## Rural landmarks

Keep the original survey IDs and coordinates for the ruined tower, watchtower and wayside shrine in each region. Route the player to a clear exterior door, then to the appropriate stair or furnishing. Match the Monastery’s doorway, cutaway, stair passage and local floor restore. Reuse the regional wall, chart desk, altar and seat artwork and the existing closed and open chest. A landmark does not need a sign to perform its action. Keep open watch decks, landmark landings and chest access when the painted exterior lifts.

- Enter the ruined tower through the broken shell. Descend to its cellar to search the chest. A character who searched the old site already owns its reward. Keep the chest open on their return.
- Follow the watchtower stairs to a walkable open deck. The wider camera shows the actual surroundings. Surveying the chart reveals regional places, including homesteads and fishing sites. It supplies no species sightings.
- Rest on the bench by the altar. Sit again on later visits. Healing is limited to once per game day at that shrine and requires escaping pursuit first. Preserve access behind the Cinderwick shrine.
- A lost item can still be found at the relevant fixture even after the ordinary benefit was used. Save the item and the benefit together. Recovery from a cellar or deck uses the ground stair landing.

The eight weathered journal posts are retired. Both journal routes list the current character’s saved pages under Unusual Findings in page order. The Minstrel no longer points to loose pages or retired Book of Arms drops. The vault tip names the three seals and deep boss. The victory summary makes no promise of missing roadside pages. Keep directional signs, the Marigold and the separate harbor lookout.

## Fitted exteriors and occupancy

The assembled outdoor world has 309 fixed buildings with 317 public or residential thresholds and 58 secondary floors. Owned estates have their own construction rules. Give each fixed address one painted exterior with an attached roof, static panes and measured rectangular door cutouts. Keep doors, signs, stairs, cutaways, furniture and people live. At snow levels above zero, composite the existing roof deposits onto each cached exterior once per weather change. A pending or failed decode keeps the modular building usable. Limit decodes to two at a time. Trim the transfer queue to 6 MiB, allowing a lone oversized painting until transfer. Retain the 16 MiB regional shell budget and 32 MiB measured harbour budget.

Plan from terrain, river crossings, transport arrivals and the town’s working centre. Test moving or turning each address from the last street bend. Use a diagonal walk when it shortens a real trip and reserve straight hard surfaces for carts, piers, counters, bridges and deliberate civic approaches. Banks, monasteries and card rooms need recognizable silhouettes. Keep ordinary homes simpler. Use brick and thatch in Four Fords, desert terraces in Haverly, dark masonry and copper in Cinderwick, pale stone and restrained violet roofs in Kell, alpine timber in Highwatch, raised reedland timber in Brackwater, cream masonry and green copper in Aldermoot, salvaged timber in Blackwake and warm tile in Tallyport.

Fit the interior before placing people. Give a partition a purpose. Aldermoot reserves a 28 × 15 tournament gallery with ten tables, sixty chairs and a 12 × 2 well. Leave a route to registration and all ten dealers with every chair taken. Test the reverse walk to the stair. Check the same contacts in ordinary play. The [hall survey](../qa/journey/regional-shops.cjs) treats each chair as occupied during this walk.

After the final furniture pass, reconcile every resident, vendor, visitor, guard, companion, adventurer and conditional story actor by stable identity and role. Verify stance, facing, floor, access to the counter and the player’s interaction square. Walk departures, stops, alternate shifts, closed hours, tournament crowds, quest arrivals, returns and restored schedules. Check restored positions against the finished furniture as well as the wall. After moving any lot, door or furnishing, reopen those checks.

Compare the generated town against its footprint before painting. Apply a fitted projection at asset preparation time. Keep ground and roof axes parallel at one up for two across. Centre a ridge between the actual eaves. Check the far face, junctions and return walls separately. Use the local floor datum on every storey. Deliver one registered image with a fully transparent opening for the working leaf. Keep a copy of the approved baseline and review each revision independently.

A reviewer independent of generation and fitting must examine each new or revised building against a dimensioned plot and elevation grid at the actual game scale. Record revision, reviewer, target, observed error and evidence for every opening, wall, floor and roof. Show the player and adult NPCs at the threshold and beside each floor's glass. Measure clear glazing separately from shutters. Check walking in both directions, headwear, hand reach, occlusion and signage from the last turn on both desktop and phone. A working door does not guarantee a plausible window. At 2× use the local basis (32, 16), (−32, 16) and 26.128 vertical pixels per metre. A 1.75 m figure is 45.7 px. Ordinary glazing targets about 22–53 px above its own floor. Give every recess and wing a separate guide. Leave unresolved pieces out of production and repeat independent review when a fit changes.

The final review covers the 19 harbour paintings and 290 regional, rural and camp paintings. A shallow rear return at the Haverly Guildhall needed a separate roof projection. Check that corner from behind. Check the west upper light at Cinderwick’s assay house against its own setback. A narrow view can crowd visitor labels near the Blackwake objective. Include a winter pass, a failed decode and repeated departures and returns when checking the caches.

### Harbour market

Tallyport has a 20 × 15 square at (973, 2107). The two-tile border surrounds a cobbled market. Provisioners, Counting House and Guildhall line the northern approach. The architect stands west of the stalls and the nursery occupies the river corner. The Exchange and Marigold Stores load at the piers. Keep heavy traffic on its own bank up to the harbour bridge. The workshop faces the jeweller’s walk. The inn and gaming hall share an evening court. Keep the three raised spans, pier heads and tournament path. Check the assembled ground after river fitting.

### Harbour walks and market

Compare packed exterior hashes with the independently reviewed fit. Keep the Harbour Card Room’s sixth fit (SHA-256 prefix `b5522d57d82c`). The double opening uses the same approach on both halves. Check ordinary windows against standing eyes on each level, including the Infirmary’s upper room and the Monastery drum. Leave high ventilation slots on the stables and warehouse. The architect’s rear wall steps back one tile across two rows. Keep the corresponding return in the exterior, including its recessed east window. Recheck the final packed file after a projection change.

A ship fountain centred on (984,2114) occupies a 4.35-tile diameter on concentric rings of quay stone and cobble. Use its measured solid contacts, additional benches and existing street lamps. The north aisle carries through traffic. The revised market, residential walks and cart approaches share their centreline with the tile reservation. Cache bends with ground chunks using existing painted textures. Bridge grades, thresholds, straight service fronts and engineered piers remain fixed. The Bilge Vaults now have a separate shore approach from the freight apron. See [dungeon approaches](DUNGEON_DESIGN.md#longer-dungeon-approaches).

Marigold Stores and the Exchange use whole roofed exteriors in the same cache. Check the door, occupied upstairs view and return to street on both devices. Compare cold and warm play separately from capture.

## Decision log

- 2027-01-02. Refit harbour glazing and the architect’s recessed wall against occupied elevations. Preserve the Card Room revision that passed the human-scale check.
- 2027-01-02. Fit whole exteriors to all fixed lots. Reconcile staffing after furniture, reserve tournament circulation and retain the painted silhouette through winter. Check doors and flights in both directions.

- 2027-01-01 — Apply regional revision four. Fit the lower approaches, open Blackwake’s four cottage interiors and reserve the landings against visiting workers. Test the private lanes against the projected roofline before approving an address.

- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.

- 2027-01-01. Keep the pier heads fixed. Replace shore zigzags with straight deck runs after seeded placement. Use the existing hull, gangway fittings and pier edge art.

- 2027-01-01 — Replace the 24 rural interaction signs with walkable rooms. Keep original discovery and reward keys and check door approaches, interior contacts and return landings across all eight regions.

- 2027-01-01. Place solid counters beside the actual roads fitted for this world. A reserved route includes both shoulders and the two corner cells of each diagonal step. If an existing pitch conflicts, refit it locally before recording directions and keep its awning, sign and customer approach together. Verify all 135 routes and every street counter in the same world.

- 2027-01-01. Block market stands independently of ordinary passersby, anchor the workshop sign to its refitted door and move the Dock Cat to the open quay.

- 2027-01-01. Give each business one complete square painting and share its emblem with the map.

- 2026-12-30. Skip distant Tallyport exterior strips and retain the 16-unit cuts. Combining neighboring cuts changed nearest-neighbor sampling in WebKit and Chromium on high-contrast test patterns. Check both the field and actor overlay against individual draws at ⅓-unit camera phases and several viewport widths.

- 2026-12-29. A small doorway could allocate and retain a whole room’s painted floor and wall sections before entry. Limit street work to the opening and keep full layers for occupied rooms. Compare the same exterior, open door, occupied floor and return to the street. A lower retained byte count alone cannot establish the cause of a phone interruption.

- 2026-12-28. Raise occupied walls without widening the returns, fit the two harbour floors to their activities and connect the stable counter to both entrances.

- 2026-12-28. Share the stair and landing renderer between Tallyport, the regions and homes. Use projected boot clearance for the visible floor so the stair stays underfoot through a reversal.

- 2026-12-28. Keep full rear elevations and legible low foreground cutaways. Align both painted faces with walkable room geometry.

- 2026-12-28. Give six regional workshops more floor space behind their existing doors. Preserve the Reed boardwalk, Ford bevel, Crystal side lane and all old service keys.

- 2026-12-28. Expand the two harbour shops for indoor services. Keep the original customer approach, open both cart bays onto Trade lane and reroute deliveries around the larger sales floor. Survey all nine towns from the generated surface.

- 2026-12-27. Connect the existing rules to the building creation example and checks.

- 2026-12-27. Keep the approved atlas, compiler and stadium sightlines together. Verify the last two points of each door grade against the actual approach and door.

- 2026-12-26. Place overlapping exterior pieces behind a player standing in front of the facade. Keep rear cutaways and collision boundaries unchanged.

- 2026-12-26. Reconciled the Tallyport schedule with exported world positions and road dimensions. Preserve the original survey, parcel shifts and Pilgrimage destinations for migration.

- 2026-12-25. Add eight town watches and a guardless private settlement. Keep private routes out of the public chart until discovery.

- 2026-12-23 · Planned Pilgrimage release. Apply the eight town layouts together. Preserve the measured footprints, watercourses, private property, ferry access and public routes. Review all venues in play with Casey.

- 2026-12-21 — Give Kell’s evening gathering its own space in the east court. Keep the market and incline approaches open, and spread the residents so each conversation has a clear nameplate.

- 2026-12-21 — The seasons release uses calendar-driven roof deposits and window light using existing measured surfaces and cache budgets. Review snow, shutters and room transitions both at rest and in motion.
- 2026-12-21 — Keep a permanent consultation station on Kell’s terrace and one group of residents who gather in the court or shelter by phase and weather. Keep identified specimens and narrated visions as character knowledge alongside the field guide’s independent discoveries.

- 2026-12-12 — Keep region ownership and the historic survey transform independent of the Four Fords settlement. Keep the shoreline approach, arrival and each service threshold as separate audited coordinates.

- 2026-12-09 — Keep each public town arrival clear when placing the Field bookseller. Place the bookseller on nearby dry public ground with at least three walkable approaches.

- 2026-12-09 — The closed Tallyport Market drawbridge draws planks below pedestrians, with each rail at its own depth and the northwest hinge bearing behind the walking surface.

- 2026-12-09 — Keep wilderness camp footprints, encounter pockets and retreat routes in their owning region. Expanded camps retain their authored exit and encounter counts.

- 2026-12-10 — Seat the Brass Anchor at survey (325,951) and the Harbour Workshop at (333,938) to give the river a visible margin when the roofs are on. Keep their east and south approaches connected through the surveyed lanes. Verify the water margin from both banks. Match the quay crates and barrels to swept ground contacts and sort their painted pieces against the walking actor. Implemented in the [guided-play release](RELEASE_HISTORY.md#guided-play-fishing-and-town-usability).

- 2026-12-09 — Mount the Tallyport Map Room sign near the southwest corner, where it remains visible and usable from the dry frontage beside the raised North Street Bridge.

- 2026-12-08 — The planned Tallyport riverfront keeps ground parcels, doorstep aprons and pedestrian approaches on dry support. Surveyed turning water stays clear of occupied parcels, and the street spans retain continuous navigation below.
- 2026-12-08 — The planned Market drawbridge seats both hinges on dry banks. Its short cobbled approaches connect the street to the timber leaves, which lift clear of the channel and nearby buildings. The other Tallyport street crossings retain their fixed spans.
- 2026-12-08 — The Four Fords–Cinderwick review example uses stone stairs and flush landings on both banks. Timber braces rise from the abutments to the flat deck. The exposed railing shows grain and wear, dirt gathers on the treads, and moss spreads in patches across the stone sides. The central channel keeps its 3.5 tiles of clearance, with two-way riverboat passage. Review this crossing before applying the design elsewhere.
- 2026-12-08 — Casey approved the weathered Four Fords crossing for the Eightfold release and requested the same stone stairs, flush landings, timber braces and level decks on the seven other fixed river bridges.
- 2026-12-08 — Seat fixed river bridge stairs beyond both the surveyed river and any older side channels. Fit each stair toe to a dry road on its own bank. Keep older water beneath the deck, and preserve the identity of any legacy cache moved out of the stair lane.

- 2026-12-08 — See [approved hulls](artwork/field.md#boat-approvals). Use the 1.50 m tile for each vessel's length, beam and usable wet berth. The 4.95 × 1.58 m fishing skiff uses a tapered waterline and a separate boarding anchor. Match the harbour Marigold envelope to its walkable deck. Fit hulls offshore with separate pier ramps.
- 2026-12-08 — Remaining vessels, planned for Central Lake. At a public berth, the rail opening follows the side and width of the ramp, and the ferry shelter leaves that aisle clear. Sort the long hull across its footprint at the quay. Use the painted small hull and its own near-wall coverage at beached rowboats.

- 2026-12-07 — Doorway readability covers measured entrances, regional passages and household exits. Physical trim and the reveal cue follow the opening’s geometry. [Building Access release](RELEASE_HISTORY.md#building-access)

- 2026-12-07 — Interior stairs use directional mouth crossings, a shared tread and collision width, and a separate clearance check at arrival. The Haverly tread is 1.28 tiles wide with a retained service aisle. Touch can target the visible flight.

- 2026-12-07 — The worldwide furnishing review registers 223 public and stock-residence floors. Modular settings follow room use and keep service approaches open. Cases require a solid wall bay and backed storage that cannot fit becomes a low chest in the existing reservation.

- 2026-12-07 — The three-room furnishing pilot uses opaque wall faces for bookcase attachment, named support surfaces for portable props and the floor paint pass for regional textiles. The approved pilot preceded the worldwide rollout.

- 2026-12-06 — The Reedworkers’ Hall courtyard keeps its public walking route through one framed interior opening. The south street door keeps its original address and service key.

- 2026-12-06 — First Steps placement audit, pending release. Physical courtyard and shared walls use the rendered wall edge where adjacent paving remains usable. Town placements and public walk routes account for walls, grades and connected approaches.

- 2026-12-06 — First Steps, pending release. Surveyed surface foundations use the projected tile center for collision. Public bank signs and chart entries identify bank service, including Wool Bank in Haverly. Odalys meets townsfolk on Quay Street and has a persistent nearby nameplate in the training hall.

- 2026-12-06 — Worldwide room furnishing pending release. Regional trade benches, paintings, wall charts, storage and seating follow the purpose of each room. The fitting pass reserves ground space only when public approaches and prior circulation stay available.
- 2026-12-06 — Tallyport furnishing pilot approved for the First Steps release. Painted furniture uses the measured plan's fitting footprints. Framed work attaches to a solid interior wall bay and shares its cutaway. Occupied chairs follow the direction and depth of the seated actor. Hearths cast a warm pool onto the room floor. Player estates retain their saved furnishings.
- 2026-12-06 — The regional release ships the eight measured towns and updates architects, roofs, windows, rooms and street signs. Owned grounds stay open, and old paid house, farm and stable records remain readable. [Verified release](RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion)

- 2026-12-05 — The first diagonal estate release added the shared camera, measured shells and a boundary editor for all 33 blueprints. The December 6 release superseded the boundary editor.

- 2026-12-04 — Keep projected pier and coastal drop faces off adjoining walkable tops in both visible orientations. Check exposed water and foreground ground separately at normal and increased zoom.
- 2026-12-04 — Adopt projecting building signs, full-body clearance checks at stair transitions and a bounded interior render cache as town design rules. The records their implementation and verified release.
- 2026-12-05 — Specify regional grade geometry, independent party-wall interiors, live window apertures, architectural scale and material continuity for the coordinated rollout.
- 2026-12-05 — Sort cutaway roof segments by the local eave and limit farther gable paint at roof returns. Use a feathered exterior reveal over grounded actors and paths at the Bookbinder lane and other regional roof overlaps.
- 2026-12-05 — Assign visible roof condition by lot and exposure. Highwatch keeps snow and ice, Brackwater grows moss and reeds, and formal and historic Aldermoot follow distinct maintenance patterns. Estate roof weather follows the placement site's climate.
- 2026-12-05 — Replace temporary roof paint patches with authored snow, moss, reeds and ivy. Public roofs and estates use the same climate-driven deposits. Keep the roof's material condition in the base texture and keep the estate weather face cache within its 2 MiB limit.
- 2026-12-05 — Paint the covered part of Brackwater's channel in the continuous water pass. Shade gently below piles and retain the existing deck and shoreline depth.
- 2026-12-05 — Give the Council Palace a clear ceremonial aisle, preserve continuous masonry at Kell's public grades, feather exposed Highwatch paving and strengthen the eaves and braces on covered walks and rain shutters.

- 2026-12-05 — Mount service signs below the eaves, vary public shutters, fit service rooms to their uses and assign fixed props to their physical rooms. Tallyport's noticeboard is at (324,932). Kell's lower lapidary bench occupies the level 2 × 1 bay at (615,433). The catalog fixes record the review.