# Towns and public buildings

[NPC creation guide](../guides/npcs.md) · Start with the existing example before extending this system.

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#towns-and-services) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Keep each door, room, sign and return position on the same building. Use [Town Design](../TOWN_DESIGN.md) for surveyed placement and [travel](movement.md) for reach and map controls.

**Code**  [world_atlas.js](../../src/world_atlas.js) · [scene_world.js](../../src/scene_world.js) · [regional_town_plans.js](../../src/world/regional_town_plans.js) · [scene_venues.js](../../src/scene_venues.js) · [scene_pilgrimage_towns.js](../../src/scene_pilgrimage_towns.js)

**Checks**  [world.test.cjs](../../qa/rules/world.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [arrival.cjs](../../qa/journey/arrival.cjs)

## Tallyport street views

The [fitted exteriors](../TOWN_DESIGN.md#fitted-exteriors-and-occupancy) keep each roof attached. Windows in the finished exterior are opaque. The live opening rules below apply to doors and to open windows in the modular fallback. Going upstairs keeps the lower wall closed behind the gallery.

Until a person overlaps a Tallyport opening, draw its static view on one surface. At the first overlap replace that view with individual depth bands within the same 3 MiB window budget. Keep those bands until eviction or an art change, even after the person leaves. The door, clip and night lighting still update independently. Check a keeper crossing behind furniture, then leaving the opening, in [town hours](../../qa/rules/town-hours.test.cjs).

The [measured building renderer](../../src/scene_tallyport_architecture.js) paints the parts visible through each opening while the player is outside. Entering builds the reusable room layers. [Town windows](../../src/scene_town_windows.js) still place people between the correct furnishings and retain the night lighting. Verify a moving keeper through an open door and a window, then cross the threshold in both directions. See the [cache rules](../TOWN_DESIGN.md#plan-the-interior-render-cache) and [graphics checks](../../qa/rules/graphics.test.cjs).

In Tallyport and regional towns, a public room with no visible opening can skip the [resident’s costume request](../../src/scene_b.js) after updating the pose. Use the same room and floor checks that remove hidden actors from the street. Keep earlier layers subject to that check, including chairs and signs. Occupied rooms, revealed floors, household windows and selected people keep their usual drawing path. Check that people reappear as an opening comes into view.

## Regions and lessons

- **Size:** The [world atlas](../../src/world_atlas.js) covers 2,176 × 3,264 tiles. The mainland has estuaries, headlands and coves. Brackwater lies on a marsh island to the southeast and Cinderwick on a volcanic island to the west. Each has countryside and a dungeon. Six smaller offshore skerries complete the silhouette. Circle order remains a teaching sequence. Each region has a town with:
  - guildhall, shop and stall, tavern, healer, bank, workbench, notice board
  - monastery, card room, registrar
  - a competition ground with a public board
  - a dungeon entrance

All eight towns use the diagonal surface camera and measured street approaches. Open doors and shutters reveal the furnished room. On entry, the roof lifts and the near walls and doors drop to a low sill. From the street, foreground sections still fade locally where they obscure the player. Business signs hang beside the entrance and use the same symbols as the map. Tap the sign to see the premises name and services, then walk to the relevant staff member or station. Trees fade their canopy around characters and doorways, keeping the trunk and roots readable where they stop movement. [Town Design](../TOWN_DESIGN.md)

| # | Region | Circle teaches | Dungeon |
|---|---|---|---|
| 1 | Tallyport (harbour) | SELECT, ORDER BY, LIMIT, DISTINCT | The Bilge Vaults |
| 2 | Brackwater (marsh) | WHERE, AND/OR, IN, BETWEEN, LIKE, NULL | The Sunken Sluice |
| 3 | Haverly (hills) | COUNT, SUM, AVG, GROUP BY, HAVING | The Old Barrows |
| 4 | Four Fords (farmland) | JOIN, LEFT JOIN, anti-joins, self-joins | The Tanglewarren |
| 5 | Cinderwick (forge) | CASE, COALESCE, text, dates, safe division | Slagdeep |
| 6 | Kell (caverns) | Subqueries, EXISTS, derived tables, CTEs | The Crystal Vaults |
| 7 | Highwatch (snow) | OVER, PARTITION BY, RANK, LAG, running totals | The Ice Halls |
| 8 | Aldermoot (marble city) | INSERT, UPDATE, DELETE, CREATE, UNION | The Sealed Stacks |

## Daily routines

Once customer positions, the watch and the [country roads](../WORLD_ROUTES.md#placement-roads-and-final-trails) are fixed, place roadside folk on reachable tread with an open adjoining tile. When retiring a road removes all nearby options, use the nearest suitable fitted walk in that region. Preserve the person and appearance, move the contact and home together, and leave venue residents on their existing schedules.

Blackwake visitors still meet in the square. At the start or end of their shift they use separate stances in the cove, clear of shop staff, buildings and berths. Keep Blackwake separate from Highwatch when checking the crowd.

Fit each street resident after furnishing, with two reachable stops inside the eight-tile home radius. Reserve open ground for a passing road walker. Keep both ends of a patrol within eight public steps of each other in both directions. This fits the existing 150-node search even in an open square. For indoor visits, check the walk from the public door to the visitor’s side of the counter and back. A free tile behind the desk can still be cut off.

For [private boats](../../src/scene_traveler_boats.js), a distant traveler walking to the wharf can prepare a water route. Keep at most four plans with one active sea search. Land searches go first. A sea search takes at most 512 of the remaining 2,048 steps and one of the two jobs per ordinary update. Check the traveler, life, trip, leg, crossing, endpoints, map and ice before reuse. Recheck traffic and both berths at departure. A completed search that ran out of its 50,000 steps has the same fallback as before. Missing or unfinished plans still use the immediate search at boarding.

Street activity peaks around noon. The harbour crew starts before sunrise, Brackwater stirs early and Aldermoot gets going later. Most residents retire in the evening, leaving a few people outside overnight. Shopkeepers, bankers, story contacts and the town watch keep their usual availability. Residents can finish a visible walk before leaving. Off-duty residents free their place on the street and wait for room before rejoining it.

On open ground, townspeople stagger their first walks over 10 to 90 seconds. They spend 30 to 90 seconds browsing, unloading or resting at later stops. The local rival waits 15 to 45 seconds between ordinary steps near their post. Travelers walk on errands and [guards wait at their posts](../systems/law.md#watch-and-witnesses). Running signals urgency, such as pursuit or flight. Some adventurers work through the night. Blackwake sees more of its residents out after dark. The [calendar](calendar.md#shared-world-calendar-and-travel) controls departure times.

[Adventurers](../../src/scene_adventurers.js) can spend 20 to 40 seconds selling and 8 to 18 seconds at the bank. The transaction happens once on arrival. A save during the wait already points to the next leg. Healthy hunters returning to an active public town can use their existing rest to visit the tavern for two to five minutes, browse armor for 30 to 90 seconds, linger at market for 30 to 60 seconds, pause near other travelers for 30 to 90 seconds or sit at the square bench for one to three minutes. Nearby idle travelers can turn to face each other. No purchase or new conversation is required. Ordinary home rests still vary around lunchtime.

At dawn the first market visitor can already leave while night travelers are still out. Each adventurer has a regular shift with a small daily variation. First expeditions start at different points in the hunt. At rest, adventurers look toward a host, the square or someone nearby. Other residents can glance along the street during a pause. Attendants face their customer position where one is fitted. Keep authored poses and active interactions intact.

While the player is on a separate venue floor, long walks on the street use the usual distant search allowance. Returning to street level restores approach deadlines before actors appear. An offscreen walker receives immediate service within 40 tiles or whenever its earned step could enter the 28-tile retention band. These distances overlap. Use the larger bound so a 42-tile separation and a short step do not force a full search. An ongoing fight interrupts the route. A traveler cannot also take a poker seat, deliver a sale or bank from the road. Walking through town uses the ordinary walk animation. A pursuit can switch to running with the same opening delay even if it begins on a fast road step.

Some returning adventurers prefer a particular pastime. Foragers stop beside a wild plant for 20 to 48 seconds. Anglers face open water from a dock for 90 to 195 seconds, leaving the marked casting spots clear. The [field renderer](../../src/scene_b.js) uses the existing two-handed hold and float. Neither pastime takes a resource, awards loot or starts a player action. The saved wait preserves the break on reload. The particular activity and chair are temporary.

Visits use free places away from entrances and stairs. A traveler who encounters an obstruction gives way for a moment, then follows a short detour back to the route. A blocked optional visit falls back to the original stop after 3.5 seconds of failed bypass attempts. Residents step away from reserved approaches before waiting. An alarm or fight can interrupt a pause. Thieves and Blackwake retain their own routines. See the [traveler checks](../../qa/rules/traveler-scene.test.cjs).

The watch prefers posts with space around nearby stalls and other guards. When guards hear an alarm, up to two nearby pedestrians who can see the trouble take one safe step away and stand aside for 12 seconds. They keep doorways and stairs clear. A second alarm during that pause cannot scatter another group.

See the [street schedules](../../src/scene_living.js), [traveler routines](../../src/scene_adventurers.js), [watch patrols](../../src/scene_town_watch.js), [seasonal checks](../../qa/rules/town-hours.test.cjs) and [Almanac walk-through](../../qa/journey/almanac.cjs).

**Card rooms.** The [cash tables](../systems/card-room.md) use [local hours](../../src/poker_room.js). The 7 a.m. draw targets three to five opponents. From 8 p.m. to midnight the draw targets a full table 95% of the time. One chair stays available to the player. The table preview, seated actors and deal use the same people. A hand holds its seats through clock changes. Between deals, players taking breaks leave first. Fill vacancies together up to the scheduled count. If only resting regulars remain, recall enough to seat two opponents. The gallery uses its four cash tables on weekdays and follows the Capital Open's real weekend schedule.

Each of the eight regional games and four weekday gallery games has five familiar players and five dedicated relief players with distinct identities. Four disjoint groups of five familiar Capital entrants cover the gallery even when every traveler is away. Off-duty street residents can take places while hidden from the street. Eligible lawful adventurers can play while lodged or walk into their home card room after an outing. They need enough in their purse and bank for the smallest buy-in. A visiting player stays for 150 to 300 seconds if seated. Their route, funds and rest clock stay with the adventurer system. The table uses their current life and appearance. A new life has its own poker record. Service and story contacts remain available. See the [card room](../systems/card-room.md) and the [seating checks](../../qa/rules/poker-room.test.cjs).

The six ground-floor poker chairs surround the existing table and leave the dealer in the front aisle. The measured Tallyport room leaves the wheel and poker table in one open hall. Keep the two rear chairs clear of the through walk. Brackwater, Four Fords, Cinderwick and Highwatch use the shorter left wing arrangement where cell (1, 2) falls on a wall. The [placement register](../character-assets/measurements/placements.md) records the arrangement.

**Traveler scheduling.** The [scene](../../src/scene_adventurers.js) still visits eight roster entries per 75 ms group. Nearby travelers, active hunts, pursuit, dungeons and ferry boarding keep immediate service. A distant surface walk of at least 40 tiles can queue, including a retry or a return to sell, bank or rest. Keep the original elapsed movement for that turn and spend it once. A queued traveler never advances through a market transaction or sails early.

Only the first pending walk holds a live [navigation search](../../src/world/navigation.js). Ordinary frames share 512 to 2,048 search or verification steps across at most two queued jobs. Spread the remaining work through each traveler's turn over the estimated frames before that traveler is due again. Allow two roster groups for uneven frames. Finish any outstanding walks through that traveler in order before the next turn, when the player approaches or before a map change. These deadlines may exceed the ordinary budget. Discard stale work if the traveler, life, outing, stop, position or activity changed. When a traveler leaves the screen or an encounter ends, reuse the remaining route only from the same position with the same destination and crossing conditions. Check each step against live terrain.

The navigator distinguishes a blocked endpoint, a small sealed destination, an exhausted search and the 25,000-step search limit. Reaching the limit leaves reachability unknown. For the first retry of a substantial failure, recheck the same start, goal, ferry access, ice revision and earlier tile and edge decisions. A changed decision starts a new search. The final retry is fresh. Three earlier results and one active record use up to 400,000 bytes. Each search uses 32 × 32 tile pages, and the shared pool holds at most 1 MiB of cleared pages. Player navigation still runs synchronously.

Searches, retry records and movement credit stay in the scene and never enter a save. Reloading during a search or retry starts a fresh route from the saved position on the same leg. The traveler must reach the stop to sell or deposit goods. Available places at the counter can change as other visitors move.

## Public services

### Finding a shop

**Town trade release.** The [counter register](../../src/scene_trade.js) pairs each surveyed building ID with its [picture sign](../../src/world/service_places.js), merchant roles and stock display. Use the building’s live public door. Walk inside a staffed building and stand on the customer side of the counter. The service button favors that seller over a nearby apprentice or repair bench when contact is clear. Walls and other people still block contact. Outdoor stalls keep their market signs. The counter layout retires the duplicate field book boards. Old Tallyport field book directions lead to the Exchange Bookseller. Aldermoot keeps both staffed Booksellers. Signs use the same symbols at every town, even if the house has a different name. Tap a street sign for services or a shop pin at street scale for the people inside. Paired symbols share a single pin. Nearby pins separate on resize with a line back to the door. A star marks the current [rare horse](movement.md). Zooming in grants no travel or survey credit. The private harbour requires discovery.

**Street layout.** Keep a clear customer tile and an unobstructed diagonal view of each open counter. Center the awning on the Stallkeeper. Tallyport’s Farm Supplier and Stallkeeper stand north of the Exchange. In Aldermoot the two rows of Grand Market counters face the plaza, clear of the avenue and the townhouses. Route customers to the counter or the public door. Put direction posts on dry verges wherever possible. Exclude even the level steps of bridge ramps, doorways, stairs and customer spaces. Tallyport’s carpenter directions begin on dry ground west of the crossing.

Use the [harbour cargo contacts](../../src/scene_tallyport_harbour.js) in Tallyport and Aldermoot. The obstacle follows the base of a sack, timber, bollard, crate or other fixture. Preserve room beside the cargo and leave the quay ladder clear.

Each public town has a Blacksmith with a Weaponsmith and Armorer, a Jeweler, Bookseller, Provisioner, Carpenter, Tool Merchant, Fishmonger, Tackle Dealer and Apothecary. Ask the Healer for treatment, the Innkeeper for food, the Banker for storage, the Architect for plans, the Cartographer for maps, and the Stablekeeper for horses. Sell eligible goods to a Stallkeeper at market. The Farm Supplier and Nursery Keeper work there too. Services stay available when residents retire for the night. Story speakers keep their identities and quest duties. See the [stock and resale rules](../systems/economy.md#buying-and-selling).

| Town | Sales counters and shared addresses |
| --- | --- |
| Tallyport | The Harbour Workshop’s two bays flank the cart doors. The Exchange has books, Marigold Stores has fish and tackle, the warehouse has furniture and tools and Chandler’s Jewels has a display case and sales desk. |
| Brackwater | The Guildhall has books. Find furniture and tools together at the civic hall. The stable follows its actual door. |
| Haverly | The green has fish and tackle. The civic hall has books. |
| Four Fords | The Map Room shares its address with the Bookseller. The launch remains at the lake. |
| Cinderwick | The weighing court has books. The Jeweler and Stonemason share the civic hall. |
| Kell | The lower market court has fish and tackle. The civic hall has books. |
| Highwatch | Follow the sheltered market to the local suppliers. Books are in the civic hall. |
| Aldermoot | The forge has two indoor counters. Tools have a separate shop. The Grand Market has twelve specialists plus tackle. The northern shops include the Stationer, Printer, Dye Merchant, Clothier, Bookseller and Map Seller. |
| Blackwake | The private smithy has both basic counters. The market has a Fence and Provisioner. The Healer shares the infirmary with an Apothecary. Bank, tavern, builder, stable, guild and passage contacts stay local. |

The [town-trade journey](../../qa/journey/town-trade.cjs) starts at a prepared workshop visit and uses real map and shop controls. For layout changes check actual route and return to the customer’s side, including the service hatches at Four Fords, Kell and Aldermoot. Avoid occupying a door, a lesson contact or the room’s only accessible approach.

- **Human residents:** named teachers, services, rivals, Tamsin, countryfolk and monastery fighters share the painted character system. They use each body's default hairstyle with regional skin and hair color palettes, role clothing and job accessories. Older residents can have gray or white hair. `CharacterProfiles` assigns average, muscular or heavy builds and modest authored height variation by identity or occupation. These choices affect presentation. Residents face eight directions, wander diagonally where corner clearance permits, and turn toward the player during nearby interaction. Creatures use their own artwork.

- Across all eight regions, service premises have staff labelled by trade, purpose-built furnishings and varied regional frontages. Doors visibly open and close with sound. Public stairs connect useful upper rooms with persistent positions and safe return. Graded streets and covered walks run through the same terrain the player walks on.
- Each town has a three-tier walk-in monastery, a counting house with a records cellar and a shallow card room. The upstairs monastery gallery overlooks training. Painted foundations and physical stairs define their navigable floors.
- Each town has a distinct public layout and settlement edge. Tallyport has a quay market, Brackwater a raised boardwalk market, Haverly a village green, and Four Fords a widening bridgehead. Cinderwick has a weighing court, Kell has two courts connected by a lane, Highwatch has a sheltered court, and Aldermoot has a commercial square linked to the palace avenue. Banks face the public ground and card rooms open onto it or an adjoining street. Regional roads and ferry walks lead through signed entrances to the same streets shown on town charts. [Regional streets and grades](../TOWN_DESIGN.md#regional-streets-grades-and-windows)
- Business picture signs and the Town map share one symbol catalogue. On arrival the Town map shows public counters before the character enters. Entering records the symbol for that character’s minimap and larger maps. Symbols identify the business, with existing public waypoint/travel rules. The personal chart starts at the top of its panel, with Town, Region and World controls on the left. The personal charts and minimap stay top-down and rotate together as you enter Tallyport. North points up-right in town, aligning the chart with the direction you see the character move. The Town map and minimap draw streets, roof outlines, doorways, bridges and shorelines at local scale. Explored ground and purchased surveys retain their existing visibility rules.

- In town, the short location label shows the town name. Stairs and room changes stay quiet. **Being chased** appears separately while a pursuer is active. A town name alone does not promise safety. In the world view, visible NPCs have light names anchored immediately above their heads. Visible creature labels include Circle and hostility. Select a name and then choose an action. A touch just outside a name still acts on the person or ground under your finger, even if the phone moves the click onto that name. The starting camera defaults to 115% on this device and supports pinch adjustment between 115% and 200%. Tap a name to see it in bold gold, reveal the occupation and put a ring around that person’s feet. Tap the selected name again within reach to interact. A direct tap on the person or on a spoken invitation still works in one step. Overlapping contacts can offer a choice. Odalys calls from the floor before the lesson. The gold invitation shares her name’s tap target. Names and spoken invitations stay above their own characters even when another person stands behind them. Full conversations use the lower reading panel. Longer passages have previous and next controls, and replies and services appear together after the last passage. The camera holds still while the player reads. Select a name or tap the character, then choose Steal on the side action bar. Steal keeps that exact target even if another creature moves closer. The action names its target and shows the reason when a theft is unavailable. Players can page forward and back through long sets of replies. Inspecting a rival’s prize and returning keeps the same rival selected.
- Doors use painted timber, restrained iron fittings and fill structural frames throughout their inward swing. Connected pitched roof planes share ridges, hips and valleys with the footprint; chimneys sit on those slopes. Fitted regional door surrounds replace entrance awnings and artificial approach steps, preserving clear ground-level apertures. Regional window caps, frontage stock and chimneys add depth. Structural collision remains authoritative; the verified world architecture rollout records publication.
- Natural material edges feather the actual textures across irregular boundaries such as paths meeting grass and rock meeting grass. Constructed paving has fitted perimeter courses and corners with restrained edge relief. Dirt footpaths blend into the adjoining ground. Generic town residents follow short bounded public routes and pause facing activity. The original croupiers receive visitors at the poker tables in the relocated card rooms.
- After a geographic change, show the destination briefly under the minimap. Keep the pursuit warning visible for the whole chase.
- Pale shallows along natural banks blend continuously into deeper water with distance from shore. Working harbour basins retain their deep-water textures. Piers and ordinary timber floors retain their exposed rims. Long road boardwalks use transverse boards on stringers with braced pairs of piles. Leave water and the shadow of the deck visible between supports. Follow the [crossing survey](../WORLD_ROUTES.md#long-boardwalks) at each bank. Paved waterfronts have fitted stone coping above textured retaining faces.

- **Modular walk-in buildings** (`Buildings`, `BuildingView`, `scene_world.js`): all eight regional families use painted structural fronts, posts, corners, side walls, matching upper storeys and joined roof sections. Rectangles, L wings and courtyard plans share their real floor cells and front door openings with collision. Roofs and obstructing walls fade while inside; central courtyards remain open. Regional floors and furniture preserve each town's materials. Tavern, shop and bank keepers stand indoors in all eight towns. Public warehouses, the capital inn, palace and temple have explicit entrances. Small countryside facades and monastery halls use the regional component renderer. The diagonal household build fits regional wall and roof materials to the existing estate foundations and shares the physical door, cutaway and stair systems. Indoor and dungeon stairs use painted regional ascent/descent pieces at existing travel points. All 32 dungeon floors retain authored paving, passages, gates, rewards, expeditions and saves beneath painted masonry, coping and recesses.
- **Aldermoot, the capital:** a walled 160×130-tile city envelope with a ceremonial palace, temple garden, gate, harbour, dense houses and workshops. Six districts are Council Terrace, Temple & Gardens, Grand Market, Merchants’ Quarter, Harbour and Residential Wards. Twelve Grand Market specialists sell distinct existing goods/services at existing prices: Weaponsmith, Armourer, Fletcher, Bookseller, Apothecary, Baker, Fishmonger, Clothier, Carpenter, Stonemason, Jeweller and Provisioner. Additional residents, visitors, messengers and dockworkers populate the streets. The council remains the political authority.
- **Tallyport Harbour:** a working waterfront west of the existing novice town core, with a sea-connected basin, stone quays, three substantial wooden piers, warehouses, cargo props and a separate ferry berth. The Marigold is the large three-masted ship beside the arrival pier; a cog and passenger ferry are also visibly moored. Inspecting the Marigold identifies it. The first-day route and guide identities remain intact.

## Exterior and interior alignment

**Landmark and prop checks.** The [point test](../../src/landmark_footprints.js) reads coordinate pairs directly. Keep the strict edge comparison, fractional coordinates and existing foot offsets. Do not round queries to the nearest tile or reject them against a nominal building rectangle. The [street pass](../../src/scene_b.js) scans props in their original order and checks measured venue ownership only for relevant props. It still visits distant harbour fixtures and upper-floor lamps.

Town placement uses `pilgrimage_town_plan.js` for original and new addresses and `pilgrimage_competition_grounds.js` for stadium parcels. The measured harbour and architects consume the new addresses directly. Other lots move together after forms compile. `scene_pilgrimage_towns.js` transfers stair, staff and doorway records, fits the public walks after grading, and reserves the grounds before town population. The stadium renderer, movement and map pins consume the same pitch. Keep a fallback site for occupied legacy parcels.

**Town landmark floors.** The frontal landmark renderer uses a native-pixel foundation and jamb segment in `src/landmark_footprints.js`. The registered polygon clips its ground and cellar floors, positions the cutaway walls, and supplies radius-aware movement and route-edge clearance. The tile diagram is a coarse routing and furnishing aid. A retired ground position on a rebuilt wall recovers to the entrance, and unavailable cellar coordinates recover to the current landing. See the [custom building footprint workflow](../03_ART_STYLE.md#custom-building-footprints). A shared town scene anchors ground, upper and cellar positions to the same tiles. Walkable side-wall stairs preserve held input, camera and town state as the hero moves to a connected floor. The painted treads and floor opening use the same landings and elevation as movement. Collision and interaction use the active interior floor, while the renderer reveals the room locally alongside nearby streets. Bespoke landmark doors composite a registered open aperture against the original closed façade before the cutaway fade. The existing interior record keeps its building ID, floor-local position, and ground landing. Its floor member accepts `-1` for a cellar in addition to `1` for an upper floor.

**Measured Tallyport.** The register in [tallyport_plan.js](../../src/tallyport_plan.js) owns the geometry of the 18 parcels, 24 floors and 26 openings. Exterior shells omit the measured apertures. Separate clips composite furnished previews behind the leaf and keep the sill on the threshold plane. Signs use the same projected panel and depth for rendering and hit testing. Floor transitions validate the fractional foot position and full collision radius against the destination footprint and fixed occupancy before updating floor and position. The measured cache keeps projected shell, preview, floor, wall and fitting layers in a shared 32 MiB budget with reveal scratch space. It rebuilds layers when the instance, floor, layout or source artwork changes. It composites partial foreground transparency over only the intersection of the occluder and player circle. Doors, actors and changing light update with the scene. The personal charts and minimap use the Tallyport transition weight to rotate a uniform top-down projection by up to 45°. [Town design methodology](../TOWN_DESIGN.md)

- **Upper-room state:** `S.interior` is a bounded version-1 `{id,r,f,x,y,back}` reference. Venue floors, including the monastery study galleries, match their supporting structure. Stairs share a local tile between levels. Scene exposes `inInterior`, `venueState` and validated restoration. Physical-world position remains in `S.pos`; upstairs movement autosaves local coordinates. `sceneOwner` prevents saving an old scene into a newly selected slot. New-character arrival rebinds ownership. Death recovery places indoor belongings at the ground stair. Cartography, surface corpses, birds, outdoor lighting and music distinguish upper rooms from the world and real dungeon expeditions.

### Fitted interiors

The [harbour service plan](../../src/scene_shop_fittings.js) assigns 15 positions in Tallyport. In the Workshop, enter from Trade Lane between the two counters. The Armorer stands on your right as you enter and the Weaponsmith on your left. The repair bench sits across the open floor by the tools. Enter the Provisioners from the south for purchases. The east door serves deliveries. The baking and wrapping tables sit across the aisle from the fresh stock.

[Regional plans](../../src/scene_regional_shops.js) assign 124 staffed positions in 95 premises, including Blackwake. They also locate furniture in 49 houses and cottages, three additional workshops, 56 rural homes and 11 outbuildings. Homesteaders retain their original outdoor roles. The barns and stables belong to their yards and have no public service pin. The four closed Blackwake cottages and hostile camps stay closed. [Player homes](../systems/housing.md) keep their owners’ furniture.

**Regional halls.** The [regional floor plans](../../src/scene_regional_interiors.js) cover 29 upper rooms and seven bank cellars. The 267 ground floors outside the measured survey include Tallyport’s architect. Each monastery retains the targets, tournament board, gong and two mats. Its gallery keeps an open view down to the training floor, with books and a copying desk beside the scribe. The civic lofts follow the work of their halls, from wool weighing in Haverly to weather records at Highwatch. In the capital poker room, keep registration and all ten dealers reachable with all sixty seats occupied. In camps and Blackwake cottages check the return from each bed or cargo fitting to the door.

Fit the active room in local floor coordinates. Use the same footprint for [projected furniture](../../src/scene_regional_diagonal.js) and collision. Skip generic reservations when a regional plan supplies the room. Verify the door and customer approaches, then restore each landing and walk to the attendant and back. Keep furniture off stair openings, gallery wells and occupied cells.

Check the physical approaches with the [town trade journey](../../qa/journey/town-trade.cjs) and its [floor survey](../../qa/journey/regional-shops.cjs). The merchant still controls the same inventory, price and quest action. Tamsin’s tour uses the current public entrances.

## Decision log

- 2027-01-02. Return wandering roadside contacts to the final routes after retiring interim placement roads. Check the Tinker and Carter in Cinderwick.

- 2027-01-02. Recheck street homes against the fitted stops, use bounded public patrols and keep service visits on the connected floor. See [town hours and movement](../../qa/rules/town-hours.test.cjs).

- 2027-01-02. Retain p1-1 as an abandoned camp beyond the warehouse at (1010,2153) clear of the inn entrance. Use the market through aisle and existing bridges. See [harbour walks](../TOWN_DESIGN.md#harbour-walks-and-market) and the [longer dungeon approaches](../DUNGEON_DESIGN.md#longer-dungeon-approaches).

- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.

- 2027-01-01. Increase the cash game attendance targets and provide a separate relief pool per table. Keep visitors and off-duty residents on their usual schedules.

- 2027-01-01. The personal map reveals visited towns’ shop pins at street scale.

- 2026-12-31. Check each public door and outdoor counter in the generated world, move market staff into view, route field book customers to staffed shops, reserve dry sign sites and give dock cargo physical contact.

- 2026-12-31. Spread expensive sea searches across the walk to the pier while preserving boarding times and fallback decisions.

- 2026-12-31. Separate combat, ordinary visits and paid activities.

- 2026-12-31. Respect cash breaks when seating the next hand and when showing the table in town. Keep two opponents available even after several players go broke.

- 2026-12-31. Use existing timber and post textures for the open spans. Omit the solid timber rim under these boards and protect occupied plots during fitting.

- 2026-12-30. Spread long background walks over frames and preserve the existing retry and arrival rules. Check [paused travel, banking and changed crossings](../../qa/rules/traveler-scene.test.cjs) and [route order, independent searches and changed edges](../../qa/rules/gameplay.test.cjs).

- 2026-12-30. Keep a traveler's detour through the obstruction and separate early departures and returns. Let residents turn toward their work. Use existing rests for fishing, foraging and visiting the card room without adding a saved itinerary step.

- 2026-12-30. Reduce temporary allocations during building and scenery checks. Compared 1,816,860 results across all 24 registered outlines against the original, including fractional positions beside every edge. Retain the authored openings and the identity of each venue.

- 2026-12-30. Stagger street departures and spread adventurer breaks across existing destinations. Reuse the saved wait and route position so a returning player does not repeat a sale or deposit.

- 2026-12-30. Reuse the unoccupied view through each measured opening. Check the resident’s projected bounds against openings on the same floor before preparing their appearance. Keep ambiguous poses and intersecting layers on the existing path.

- 2026-12-29. Share the exterior room visibility check with the costume renderer so a hidden keeper can keep their schedule without requesting an unseen pose.

- 2026-12-29. Keep Tallyport’s street previews separate from the occupied room cache. The phone comparisons can use the earlier full previews, hide only people seen through openings or retain just the backing and lights. These controls leave other towns and the entered room unchanged.

- 2026-12-28. Move the Four Fords refreshment table one tile west to keep the approach in front of the poker dealer open. Walk from the public doorway when checking access. Starting beside the dealer can conceal an obstruction.

- 2026-12-28. Schedule card-room visits by local hour, keep one player opening and use the same identity at the table and in the street. Refit the existing buildings without moving their entrances, stairs or discovery addresses.

- 2026-12-28. Fitted individual furnishings for regional halls, galleries and cellars. Keep approaches open to each attendant, training target and dealer.

- 2026-12-28. Give staffed premises an indoor service position, reserve the customer approach and fit the countryside yards.

- 2026-12-28. Keep the free camera between 115% and 200% while retaining independent lesson framing and chart controls.

- 2026-12-28 · Spread only distant surface travel that can wait safely between roster updates. The [traveler tests](../../qa/rules/traveler-scene.test.cjs) cover approach, stale trips, slow frames, blocking and ferry changes.

- 2026-12-28. Reserve route clearance before moving an Innkeeper. Separate the Guard and Bookseller touch targets. Check the Boatman at the private wharf by trade.

- 2026-12-28. Fit trade displays to existing town lots and doors. Identify sellers by occupation and show public shops on first arrival. Preserve the street schedule and discovery limits.

- 2026-12-27. Connect the existing rules to the npc creation example and checks.

- 2026-12-27. Stagger outdoor routines around noon and local daylight. Use the walking gait for ordinary trips and patrols. Keep services available and leave a resident's collision cell free during their absence.

- 2026-12-27. Keep the geographic label temporary and preserve warnings after it fades.

- 2026-12-27. Keep the regional catalog, public services and interior restore rules with their physical addresses. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
