# Movement and travel

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#travel-and-maps) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

The position the player sees determines contact. Measure distance actually moved so pushing into a wall cannot earn steps or wages. Check [carried weight](../systems/inventory.md#item-weight), [surface routes](../WORLD_ROUTES.md) and [terrain](../MOUNTAINS_AND_CAVES.md) before changing speed or access.

**Code**  [movement.js](../../src/player/movement.js) · [scene_controls.js](../../src/scene_controls.js) · [interaction_rules.js](../../src/core/interaction_rules.js) · [scene_water_locomotion.js](../../src/scene_water_locomotion.js) · [cartography.js](../../src/cartography.js) · [personal_boats.js](../../src/personal_boats.js)

**Checks**  [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [travel.test.cjs](../../qa/rules/travel.test.cjs) · [wall-run.cjs](../../qa/journey/wall-run.cjs) · [shore.cjs](../../qa/journey/shore.cjs)

## Movement and reach

- Before [encumbrance](../systems/inventory.md#item-weight) and armor modifiers, walking speed is approximately 1.22845 tiles/s and running is 3.11909 tiles/s, controlled by joystick displacement (keyboard arrows or WASD walk). Manual motion is continuous, with immediate steering and stopping at the visible position. Swept body clearance prevents corner cutting and supports sliding. Tile ownership follows position; movement rewards and resources are metered by actual travelled distance; footfalls follow actual planted-foot contacts.
- **Painted human locomotion:** 24 [clock phases per cycle](../artwork/characters.md#painted-character-system), from the corrected restrained Mixamo motion on continuous fitted anatomy. Baked stride is 1.269399 walking / 2.183366 running tiles per two-foot cycle, at approximately 116.13 / 171.43 steps/min (1.22845 / 3.11909 tiles/s). Profile-specific stride lengths retain sole contacts on shorter bodies. Actual physical travel drives poses and contact sounds, including diagonals; pace changes preserve phase. Distance costs and relative pursuit speed ratios remain. The older 132/180 cadence release remains historical; records publication evidence.
- You can talk to people and select creatures from up to 2.5 tiles away across open ground. Walls, blocked corners and separate floors still matter. Labels, body taps and nearby actions use the same reach. Ordinary objects keep their 1.35-tile range. Attack and theft distances stay the same. Supported stairs expose their authored landing faces. A reachable body can take a tap beneath an overlapping out-of-reach label. Ferrymen and cartographers retain direct cardinal pier/counter approaches so an offered action agrees with the boarding or purchase guard.
- Teleport runes turn into house pads.

- The eight-direction joystick on the left controls touch movement. Inner displacement walks, outer displacement runs, and release/cancel stops. Empty ground taps do nothing; nearby object taps interact and distant ones ask the player to move closer. Keyboard arrows and house-plot selection remain available.
- **Movement and reach:** WASD also moves the character while the world has focus. Tap a nearby object or its name to interact within reach and line of sight. When you run diagonally into a wall, you can keep moving along it. Step through the opening to enter a building. On a raised bridge, aim along the steps. Your feet stay inside the sides of the staircase. Walk across the painted sill to enter or leave a dungeon. Touch movement remains on the joystick. Exposed flat rocky ground can be crossed on foot and can carry a chart route. Raised cliffs, mountain ranges and boulders block movement across their painted silhouettes. Mountain ranges and smaller peaks and ridges rise up to 40% taller from the same footprint width and base. Roads, entrances, reserved sites and established passages determine local height limits. The hero walks over small oasis pools and through soft bushes. Tall vegetation can overlap the hero, and barrel clusters block movement at their bases.

On foot, armor scales running travel once. Cloth and robes retain full pace, leather and studded sets use 93%, chain mail 85% and full plate variants 73%. These are balance targets from the plate study. Walking, stamina, mounted speed and NPC pace stay unchanged. The current outfit supplies the pictured gloves and boots. Existing gear slots, inventory, item statistics and save ownership remain intact. Engagement uses the registered ready pose and releases it on exit.

### Country roads and trails

Use the [final network](../WORLD_ROUTES.md#placement-roads-and-final-trails) for directions. Reclaim redundant placement cuts only during generation. Dry cuts stay walkable. For a return on a retired causeway, check nearby dry ground within 12 tiles and require a route from the healer. Cinderwick lava banks qualify here even without a water shoreline. Keep the ordinary recovery fallback if no such site exists. Kell’s boat road runs up the west stair and over the river and pond. A riverboat can follow the channel beneath it.

Keep the same town gates, ferries, camps and site approaches. On open ground [the route fitter](../../src/world/world_routes.js) rounds sharp bends and looks for a clear verge on long straight stretches. Straight cuts still make sense along a steep bank, on a bridge or between buildings. Follow the visible dirt for the road gallop.

The [scene survey](../../src/scene_routes.js) runs once after scenery and water placement, before the chart is drawn. It checks both travel directions and both sides of each diagonal. A bend can replace only dry ground clear of saved plots, reserved sites, stairs and other branches. It retires the old dirt beneath the turn without restoring a cliff or changing collision. If the ground is too tight, keep the existing walk. The new line cannot shift a ford or move a bridge. Keep major stream crossings on planks and minor trails at wadeable fords. River crossings retain their raised deck or opening span and the waterway below.

On a long intercity trip, a traveler whose direct search hits its limit can follow the surveyed roads and public ferry approaches in shorter sections. Only Blackwake travelers can include their private berths. Every section still checks live footing and boarding. Reaching an intermediate road point does not complete a job, pay a sale or advance a saved leg. Rebuild these directions from the current map after load. The local [travel tests](../../qa/rules/town-hours.test.cjs) cover this fallback.

### Riding horses

**Travel pace.** Walking and running on foot retain the usual armor and carried-load rules and skip riding checks. Farm riders and mounted horses check current terrain and danger each time. The road bonus still depends on the live road and horse.

**Regional stables.** Ask any Stablekeeper where the current visiting horse is for sale. The report lists its town, price, road speed and time remaining. The two outside stalls hold the local breed. A visitor occupies the middle stall at just one public stable. Blackwake sells only a Bay and never hosts a visitor.

| Grade | Gold | Road gallop relative to running |
| --- | ---: | ---: |
| Local horse or Bay | 650 | 1.70× |
| Prize local with [gold trim and wine saddle cloth](../character-assets/mount.md) | 15,000 | 1.85× |
| Redbank Spotted Horse | 45,000 | 2.00× |
| Lantern Courser | 90,000 | 2.10× |

[Mounts](../../src/mounts.js) counts 48-hour visits from 28 December 2026 at 00:00 UTC using the device clock. The eight towns take turns in Circle order. The first cycle offers Prize, Prize, Redbank, Prize, Prize, Lantern, Prize and Redbank. Move each grade forward one town each 16-day cycle. Sleeping in the game has no effect. A changed offer needs a new confirmation. Purchases apply only to the current character and never exhaust another character’s stock.

Confirm a horse to buy it. Your first horse becomes active. Further purchases stay boarded until you choose **Make active** at any accessible stable. Boarding and switching are free. A character can own each breed and grade once. `S.horse.collection` stores these pairs. The selected breed, grade, ownership and mounted flag stay on `S.horse`. Existing owners keep the horse and riding state where legal. A horse with no breed becomes a Bay. Existing Redbank and Lantern owners receive the new speed without paying again. Preserve unknown saved records for recovery and exclude them from the list of rideable horses.

Outdoors, use **Character → Statistics → Mount horse** or **Dismount**. A walk matches running speed. A gallop uses the table on roads, paving and bridge tiles and runs at 1.70× elsewhere. Mounted gait and hoof contacts follow actual distance. Keep load limits, existing collision checks, crossing rules and movement restrictions. Entering a building, dungeon, monastery, upper room, ship or combat dismounts the rider. Pursuit and skill questions prevent mounting. Mounting reveals concealment and hiding requires dismounting. A farm rider uses the animal’s speed alone.

## Water and boats

The [shoreline survey](../../src/world/water_depth.js) fits a bed after the map's channels, crossings and landing sites are in place. Low sandy or gravel approaches lead through a light shelf. Marshy water can stay shallow farther out. A steep rock edge can enter swimming water in one step. A dry bank's height and the depth just offshore are separate. Narrow streams and their small terminal pools remain wadeable up to the receiving river, lake or ocean. A marked ford remains a crossing. At a fixed raised bridge the deep channel continues across the first open water cell on either side where the surveyed bank distance exceeds two tiles. Keep stream, terminal pool and ford exceptions. Swimmers target the water surface even over a sloping bed. Current, ice, collision, boat clearance and the two levels of a bridge retain their own rules.

The game shares the fitted bed between the shore tint, wading contact, movement and [fishing](../systems/fishing.md). A light bottom is a guide to footing. It does not guarantee a bite, a safe current or a clear path. Use the landing tile for fishing. Natural terrain, stationary ice and built decks must remain distinct. See [channel surveys](living-channels.md), [island landings](living-islands.md) and [household maps](../systems/saves.md). The bed is derived on world load and adds no saved fields. Existing water reconciliation keeps a legal stance and recovers unsafe footing onto dry land.

Sample footing even when stationary. Only a settled, dry actor with no input or route can skip the water step's device check. Check ownership before changing movement or water state, including on ice and when existing wet footing clears.

**Water and travel.** On foot, you wade in shallows and swim automatically in deep water. Check the current before crossing or launching a boat. Treading water uses stamina at half the swimming rate. Once exhausted, you lose health until you reach safety. Selected cold ponds freeze first and larger lakes follow. Boats and swimmers can keep a body of water open. Stable ice supports travelers. Use an auger to make a fishing hole. Thaw checks saved characters as well as the current player. See the [route guide](../WORLD_ROUTES.md) for crossings and fixed fires and the [cave notes](../MOUNTAINS_AND_CAVES.md) for underground routes.

**Crossings.** Enter the river upstream or downstream of a high fixed span. Swim through the open channel under the deck. The stairs take walkers across on top. Depth, current, stamina, solid supports and the existing boat rules still apply.

Central Lake drains to the sea through three outlets. The [route guide](../WORLD_ROUTES.md) distinguishes marked fords from bridge crossings. Raised road bridges stay walkable above the river. At Tallyport Market Bridge, the two leaves wait for people on the deck to finish crossing, then lift for an approaching riverboat. Wait at the bank until the leaves meet again. Use a riverboat on the main network. Canoes can paddle calm open water wherever the hull fits, including small ponds, lakes, river reaches, streams and their end pools. Width and obstructions still matter. Rapids can swamp a canoe. Gorge fishing still requires a riverboat. [Wading and swimming](../world/calendar.md) have separate rules.

**Floating downstream.** Release the controls with the anchor up and no plotted course. The current turns the bow one bearing at a time and draws the hull away from the bank. Riverboats can drift down Highwatch to Central Lake and from the Four Fords outlet through Tallyport. Steer across the still lake yourself. Canoes follow rivers and streams. At a stream’s terminal pool the canoe slows and comes to rest. For a long canoe drift, follow Stream 20 into its pool. Watch the stability bar in rapids. Stream 16 feeds the Kell River, where a longer rapid can swamp a drifting canoe. A blocked passage, a closed bridge or the end of navigable water can stop the hull. Take the helm at any time.

Only a loose hull uses this correction. Follow the local downstream curve, with a shorter lead for the canoe. Probe up to five directions with the hull’s waterline, preserve the local speed and check the turn and the actual step against the full clearance rules. The drift does not select a destination, spend propulsion or change the current for other water users. See the [fleet checks](../../qa/rules/fleet.test.cjs).

Use the anchor button to stop outside rapids. Anchoring stops drift and steering but rough water can still capsize the boat. Casting holds the boat in place for the attempt and preserves the manual anchor setting. The [passage survey](../../src/world/water_passages.js) fits 31 rapid crests to the downstream courses and slows the flow in the following pools. Fifteen are wadeable stream steps. The upper and lower launch waypoints lead walkers to dry ground and pilots to the adjacent berth. For mountain fishing, take a riverboat through Slate Narrows, Split Tooth or White Stair on Highwatch, or Kell Gate or Shale Chute on Kell.

**Sea conditions.** Open Map layers and select Rapids and swell. Explored water shows exposed sea in blue, rough water in orange and heavy swell in red. Zoom in to distinguish rapids and bank pools from boat fishing. Conditions follow shelter, distance over open water and eight local breaks. Weather has no effect. The survey samples four-tile blocks once per map and shares one byte per block with navigation. Smooth the field before clipping to actual salt water. Keep the final approach to shore sheltered. Use [passage tests](../../qa/rules/water-passages.test.cjs) to check each hull and both sides of the banks.

A canoe is safest in sheltered water. It loses stability in fast currents or exposed water. A riverboat handles rapids but loses stability in rough seas. A skiff or fishing lugger can cross rough water and loses stability in heavy swell. Offshore boats handle all five bands. Read the water type and symbol above the boat controls. The stability bar drains toward zero when you risk capsizing. Turn back at the first warning. In dangerous water a small arrow retraces the course you just sailed. It disappears in safe water or if the route is unknown. After two seconds of grace, sustained danger takes 24 seconds to overturn a stable boat in yellow water or six in red. Both allow entry. Keep the same lost stability across bands, boat changes and reloads. Half a meter left at the red boundary gives about three seconds if grace has expired. A gray dash at the seller means the hull cannot enter. Steadier water restores a full meter in six seconds. Paused or offline time does not advance the hazard. A capsize returns you to the launch with your boats and cargo. A voyage saved before launch tracking began is protected until landing. A charter keeps its existing pier return rules.

- **Getting around:**
  - Nothing is locked by region. Roads connect the six mainland towns. Four free, on-demand, two-way ferry routes join Tallyport–Brackwater, Brackwater–Haverly, Four Fords–Cinderwick, and Cinderwick–Aldermoot. Approach a ferryman and choose the destination; a safe quay landing and return service are available with zero gold. World-map lines follow actual open sea around headlands. Regional maps permit travel within their own region; cross-region journeys use roads/ferries unless the household Grand Atlas is used from home.
  - All eight regions have a marked boat seller. The [boat register](../../src/personal_boats.js) lists the price and hold capacity for each hull. The seller shows how much comes from your purse and how much comes from your bank. Review the split before buying. A skiff costs 600 gold and carries 50 kg, a riverboat 2,400 gold and 100 kg, a fishing lugger 6,000 gold and 150 kg, and an offshore boat 14,000 gold and 800 kg. A canoe costs 250 gold and carries 25 kg. Open Boats beside Bag to choose a boat at a suitable launch. Use the marked landings at either end of a gorge. Approach straight for the last three tiles. The plotted route checks the turn as well as each straight leg. A narrow water warning means the channel ahead may not fit your hull. You cannot launch, change boats or land mid-passage. A stowed hull stays with its owner and does not occupy a berth. Steer with the usual movement controls, land on a reachable permanent shore, and use an equipped rod to fish the local water.
  - Buy a personal boat to fish offshore. For an older save with a [rental](../systems/fishing.md#timing-and-outcomes), finish the active cast, empty the hold, disembark and return the skiff at the issuing pier. Shore fishing and the starter rod are free.

At a marked fishing bank with a pole equipped, a quiet spot can show a short hint to move along the bank. The hint does not create fish or refresh spent water.

The [field controls](../../src/scene_personal_boats.js) use the fixed seller locations to skip a distant search. Within two tiles on both axes, check the current roster in order and apply the original reach and region rules. Boarding needs a cardinal neighbour of the hull. Keep hold access eligible for a player one step beyond the landing face. The [boat checks](../../qa/rules/traveler-boats.test.cjs) cover these different ranges.

### Vessel artwork

Open the [private passage](../../src/scene_blackwake.js) choices to start loading the ferry painting. The sailing screen uses the same cached image, including when resuming a saved crossing. Payment, saving and arrival never wait for the image. The [private journey](../../qa/journey/blackwake.cjs) checks the request at the wharf, the immediate save, a painted sailing frame and the resumed landing.

The [fleet renderer](../../src/scene_personal_boats.js) places complete paintings at the existing sailing or mooring pose. The boat register owns length and beam in 1.5 m tiles. A tile step projects to 16 logical pixels across and 8 down. Six views and two reflected headings give each player hull eight bearings. Keep the standing pilot and fishing grip together at the measured deck contact. The near rail and cabin pass in front of the pilot. Only the rendering moves the pilot. Boarding, drift, steering, wake direction, cargo and landing use the original boat and player positions.

The [harbour](../../src/scene_tallyport_harbour.js) and [opening deck](../../src/scene_ship.js) share the Marigold painting, its 26.33 by 8.04 tile envelope and three mast stations. Reserve the gap for the gangplank. Preserve the rescue, crew and interactive cargo as separate actors or props. The smugglers’ deck uses its 15 by 8 tile outline with tapered corners. Only that footprint hides the pier surface and edging. Both plank approaches, the hatch and mast obstacles remain in the movement grid.

Keep measured Tallyport rooms and stairs in the town movement recovery step during a slow frame, even outside the old town boundary. Leave wilderness towers and ruins on their existing timing.

Locate the cargo landing on a real pier cell after fitting the berth. On a wide pier extend it beyond the painted topsides. Check the gangway separately when the ship has scrolled offscreen. A painted rail can pass in front of a standing pilot. Keep boots on deck and the moving character visible through a turn. The ferry crossing screen shows the vessel in profile during a noninteractive transfer.

When changing art, check [fleet coverage](../../qa/rules/fleet.test.cjs) and inspect occupied boats in port, underway in all directions and on return. Check the mast bases, crew, rescue and gangplank crossing in play. Reuse one decoded master per large vessel across berths. Keep at most twelve small boat views split for foreground depth. Keep image processing out of the per-frame movement loop.

## Maps and waypoints

Both the packed overview and nearby chart mix mainland ground colors continuously near the closest regional boundaries. The mix uses world positions, so a band boundary, pinch or pan cannot move it. Islands remain separate. Central Lake shading follows bank distance. Keep fresh channels, roads, buildings, discovery and habitat ownership independent of this color calculation.

**Map Seller.** The Aldermoot seller shares the Cartographer’s regional surveys and Grand Atlas. Validate the current counter before purchase. A failed device write restores gold and the previous ownership record.

Regional surveys and local waypoints govern travel. The [release history](../RELEASE_HISTORY.md#cartography-travel-controls-and-towns) records the original cartography rollout.

- The minimap and local charts use the field’s fitted ground kind and ecological palette for each tile before edge feathering. A grassy inland bank stays green. Sandbars and beaches use sand ink. The water, ice, private land and exploration masks retain their own rules.
- Surface maps show the full terrain, roads and shoreline immediately. Walking records a permanent 14-tile discovery radius for map markers. Manual surface travel charts each entered tile, including when you stop just across the boundary. Exploration is per character, stored in compact four-tile cells. A survey grants travel rights. New towns, dungeon entrances and landmarks enter the map and its directory through exploration or a recorded discovery. Legacy recorded towns/discoveries remain known without inventing historical walked paths.
- Eight physical cartographers offer free local chart consultation, hunting recommendations based on active discipline and SQL readiness, and public destination waypoints. Regional maps cost 600, 900, 1200, 1500, 1800, 2100, 2400 and 2700 gold. A map grants repeat travel to public surface destinations while that character is in its region. Ferries stay free. Secret sites and dungeon interiors remain discoveries.
- The compass points straight to the destination. The distance beside it measures a straight line in tiles. You choose where to cross water, enter buildings and turn corners. A task arrow follows the person as they move, even in the same room. Physical road, ferry and capital district signs name the routes they serve.
- The Grand Atlas costs 30,000 gold and is sold only in Aldermoot after that character owns all eight regional maps. It is one shared household furnishing, installed through a house panel. Global destination travel requires interacting with it inside the installed house and owning all eight maps on the using character. It is never usable as a portable map-menu shortcut.
- **Surveys in the Bag.** Purchased regional surveys open their region from an item card. The household's unplaced Grand Atlas appears as a furnishing card. After installation the Bag displays the house that holds it. Tamsin’s coastal sketch stays in the starter map view.

- The [Town shop pins](settlements.md#finding-a-shop) identify public businesses for free on arrival. Tap a pin for the trade and the roles on duty. Enter a business to remember its picture on the minimap. These pins do not buy a survey, chart the intervening streets or unlock paid travel.
- Personal, dungeon, wall and Atlas charts support zoom and panning. Tapping a plotted place opens its name and waypoint action beside the marker. The card follows the pin through pan and zoom and fits inside the visible chart. Personal map directories search and sort discovered destinations. Recorded discoveries and owned homes can serve as walking waypoints. Dungeon waypoints follow surveyed passages on the current floor and end when the floor changes. Tamsin's arrival sketch supports zoom during onboarding. Survey ownership and Atlas installation still govern fast travel.

A player-set waypoint can be toggled from a map marker or a destination row. The personal map opens near the player. Pan, pinch or use the zoom controls from world scale to individual shop doors. The center control returns to the player. Search lists discovered destinations. A viewport-sized canvas uses one buffered neighborhood for street detail. The selected task has its own direct bearing to the person, object or entrance.

The field can skip a second pursuit search only after a complete roster scan finds no possible chase, engagement or combat chase. Offscreen flags count. Keep the normal badge check on partial rosters and venue floors. Ask about animal senses only for plants within eight tiles and wild animals or monsters within twelve. Still test sight, abilities and individual reveal ranges. See the [field checks](../../qa/rules/field-hud.test.cjs).

## Habitat layers

**Map layers** opens next to zoom and recenter on the personal map. Animals, Birds, Fish and Foraging offer searchable known entries, individual selections and All. Selecting an entry focuses its latest recorded area where available. Reports give lighter estimates marked **?**. Zoom out to group areas. Seasonal hints describe evidenced windows. A record says where the character learned of a species, without promising a current catch, spawn or harvest.

View map from the [guides](../systems/professions.md#field-guides-and-discovery) temporarily highlights a species. Pin to map keeps its areas visible across visits. Clear filters leaves those pins and the current waypoint in place. Unpin removes the species from the minimap immediately. A separate filter or temporary lookup can still display it on the main map. Nearby pinned areas appear beneath the player and other markers outdoors.

The character's optional `habitatMap.v=1` validates world, character and stable catalogue IDs on load. `FieldJournal` owns filters, selected categories, pins and bounded bird areas. Other overlays use dated current-world events or an explicitly reported region. Earlier counts do not become coordinates. Rebuild masked terrain in a single buffered section per viewport. Keep it independent of cartography's survey, travel and discovery permissions. The minimap refreshes its nearby selection on knowledge, pin and character changes. The [habitat-map journey](../../qa/journey/living-wilderness.cjs) exercises book return, lookup, route, reload and independent unpinning.

## Collision, reach and saved charts

Mark **both** endpoints of every raised rail in the grade index. Unmarked cells skip barrier key construction. The Market Bridge still checks walkers before raising for a request or hull. Without either, continue its hold and closing timers without scanning the town.

**Route planning.** Each navigator can reuse the obstacle-free distances between an identical sequence of valid ferry boarding tiles. Check current walkability and rebuild crossing identities and directions on every search. A shared pool retains up to 1 MiB of cleared search pages. No path, occupancy or actor data survives in the pool. Preserve cardinal order, preference ties, search limits and the enclosed-goal check.

Manual movement uses fractional visible coordinates with swept body clearance, sliding and immediate steering. Integer tile ownership follows position; resource/step events use travelled distance so rocking across a boundary cannot farm steps. The concealment adapter passes one metered unit to `Sneaking.move` per actual-distance tick; coordinate displacement still detects teleports, independently of rounded tile ownership. Stopping never rewinds the visible actor. Scripted tile paths retain their existing behavior. The painted actor uses per-heading head registration and the authored phase anchor through walk/run. Foreground shoulder masks protect the moving arm.

**Onboarding.** WASD matches arrow-key movement. Continuous reach checks for touch, contextual action buttons and qualifying automatic contact use visible feet or an authored fixture face, including dungeon gates and supported stairways. Blocked paths and corners prevent interaction through terrain. Paved walls use the same physical edges for routes and contact. A compact directional mask lets the world reachability search skip blocked edges. Interior stair entry/return use the same check. Ferry and cartographer offers retain the cardinal topology required by their transaction guards; a reachable body wins over an overlapping unreachable label.

The game-domain and coverage audit maps the runtime owners, build-time globals, shared fixtures and current verification layers. Cartography owns destination-directory ordering and search over display labels. Its screen adapter applies the model's row order and visibility to the live controls.

- **Movement and guidance.** A manual step that already grazes a wall may move parallel to it or away. Recheck every projected slide against solid edges, stair openings and occupied tiles. Raised bridge sides use the foot radius from the first painted tread through the last. Swimmers below the deck still use channel rules. Resolve the bearing from continuous actor positions in the same coordinate system. Keep route checks for access and arrival separate from the visible direction. Use the building name for display only. Combat and theft retain close contact checks independently of conversation distance.

- **Cartography state.** `S.cartography.v=2` owns compact four-tile exploration groups, eight boolean map entitlements and one stable-id waypoint. Active masks decode once. Walking batches a device save within 1.5 seconds. Snapshots encode before export, cloud and slot saves. Legacy saves seed known town anchors and recorded discoveries without granting purchased maps. Geography is public. Map icons and their interactive targets follow the character’s discoveries. Preview and current maps have independent cached canvases. Public destination IDs resolve against the live registry. `CartographyScreen` checks live shop and house sessions, active character and account, purse and location on each action. `A.atlas={owned:true,homeId}` is a shared installed furnishing. The using character still needs all eight maps.

- **World chart colours.** [World generation](../../src/scene_regional_towns.js) records the original terrain and roofs before later construction. Repeated colours along a row share one exact RGB value and a count of up to 256 tiles. The [chart reader](../../src/scene_cartography.js) expands only the strips it needs, then applies private discoveries and ice. A change to the exploration mask alone no longer repaints terrain. The walking minimap uses local terrain. Only an explicit `Scene.mini()` request or a host without cartography needs the full unmasked canvas. The compressed chart stays in memory for the current world and never enters a save.

**Walking minimap reuse.** The [local reader](../../src/scene_cartography.js) redraws the terrain and fog on the same private pair when a walking band changes at the same size. The HUD copies these pixels immediately. Keep town charts independent. A failed redraw, detected context loss or size change requires a fresh pair.

**Traveler gait.** Fast road and dungeon steps use the run cycle from departure through landing. Slow town steps use the walk cycle. Existing speeds, mounts and route search allowances stay in place. Pursuit checks a new pursuit record to start its warning time independently of the movement animation. [Movement checks](../../qa/rules/traveler-scene.test.cjs)

**Joystick release.** Keep one pointer owner. Release it on matching window up or cancellation, capture loss or the final touch ending. A second finger lifting during a held walk leaves the first contact active. Clear control state on blur. The [field motion journey](../../qa/journey/field-motion.cjs) exercises cancellation outside the control.

## Dry bridge passages

Enter the opening beneath the high fixed stairs from a dry bank. Continue straight to the other side or turn back. The stairs still lead onto the deck. The moving Market Bridge and river channels keep their existing rules. The movement check uses a separate ground route only between two open mouths. Restore a saved `waterFooting` of `underpass` only on the surveyed passage cells and clear it on departure. An older save on the same tile stays on the stairs.

## Decision log

- 2027-01-02. Load the ferry while choosing a destination and check its first sailing frame before the reload test.
- 2027-01-02. Consolidate redundant country roads, connect the lower weir path to the west stair and check saved positions against restored water.

- 2027-01-02. Register whole vessel paintings against existing boat poses and walkable decks. Keep the pilot contact visual and retain the navigation, collision and save rules.
- 2027-01-02. Let released boats turn downstream and glance off the bank. Use physical clearance for canoes on calm water regardless of a change in water type. Keep plotted travel, manual steering, fishing holds and rapid risk independent of the correction.

- 2027-01-01. Match the river current and static ocean risk to the chart. Give yellow and red warnings distinct rates of stability loss, one shared grace period and a recoverable launch. Keep boats available between bodies of water.
- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.
- 2027-01-02. Fit rural bends to both the early road surface and the final surveyed walk so the chart, footing and visible track agree. Keep seeded placement and crossings fixed. Check [rejected bends and protected approaches](../../qa/rules/travel.test.cjs) alongside the [assembled route audit](../../qa/journey/grounds.cjs).
- 2027-01-02. Use road points after a capped cross-country search. Keep the 25,000-expansion search limit, existing per-frame allowance and player navigation unchanged.

- 2027-01-01. Blend the mainland chart across adjoining regions and preserve surveyed navigation and private replacements.

- 2027-01-01. Check the full swept foot area between movement samples. Finish a water tap on land in short steps. For an automatic attack or pursuit starting beside a diagonal corner, step back to the current tile centre when the direct step clips a wall. Keep a clear route through the painted [dungeon sills](../DUNGEON_DESIGN.md#measured-surface-entrances).
- 2027-01-01. Use the personal camera for guide ranges and render nearby pinned habitats on the walking minimap. Keep the character's selections separate from exploration, sighting records and navigation.

- 2027-01-01. One camera follows the world and streets. Keep survey rights, markers and private areas distinct from terrain visibility.

- 2027-01-01. Separate terrain from discovered places across the surface map, local map, minimap and field guides. Keep dungeon exploration, secret islands, old discoveries and travel checks separate.

- 2027-01-01. Reject distant seller and vessel queries early, and preserve live reach, pursuit and minimap rules on every eligible frame.
- 2027-01-01. Recover an interrupted stick gesture without requiring a rotation or cancelling a second contact.

- 2027-01-01. Read local map colours from the field material resolver so the original desert and shore codes cannot override visible grass. Preserve the regional survey and saved exploration.

- 2026-12-31. Use the same surface for projecting water and interpreting swimmer taps. At North Street a one-pixel offset could otherwise redirect a swimmer to the next cell.
- 2026-12-31. Preserve the deep channel beside bridge decks even when a nearby bank stencil suggests wading. North Street combines a walkable deck with a two-way swim underneath. Use bank distance on the older atlas as well as explicitly named river types.

- 2027-01-01. Separate pedestrian bank passages from stair and channel movement on fixed bridges. Keep player visibility tied to the same obstruction setting as buildings.
- 2026-12-31. Skip unnecessary bridge and rail lookups and check the generated rail endpoints.

- 2026-12-31. Use a shared underwater profile for natural shores. Preserve authored water identities and the dry outline. Use the existing four-tile shore stencil to fit exposure, bed material and depth at generation. Reuse the near-shore byte grid for the fitted bed, about 6.8 MiB retained per surface world. The [shore tests](../../qa/rules/shore-bed.test.cjs) cover distinct beach and ledge footing, continuous immersion, ice, decks and lava.

- 2026-12-31. Match the traveler stride to actual pace.

- 2026-12-30. Reuse same-size minimap surfaces. Keep discovery, private areas, zoom, town charts and the four-tile exploration groups unchanged.

- 2026-12-30 · Preserve the original map snapshot with [lossless colour runs](../../qa/rules/chart-raster.test.cjs). On a generated 2176 × 3264 world the source uses about 3.6 MiB, down from 27.1 MiB of canvas pixels. This estimate excludes display canvases and browser overhead. Compare the full image, masked charts and clipped updates within each browser.

- 2026-12-28 · Skip unused mount queries and reuse only stable ferry distances and cleared scratch space. Verify [pace](../../qa/rules/travel.test.cjs) and [changing ferry access](../../qa/rules/gameplay.test.cjs).

- 2026-12-28. Skip the extra water ownership read on idle dry ground while retaining the check on every active water step.

- 2026-12-28. Separate public shop locations on the Town map from exploration, survey ownership, travel and private harbour discovery.

- 2026-12-27 · Planned. Reuse the registered Stablekeeper catalogue and Offer review for local purchases, rotating visitors and free selection. Keep each collection with its character and apply the grade bonus only to a road gallop.
- 2026-12-27. Use the same contact and ownership checks for both planned map counters.

- 2026-12-27. Connect movement speeds to the load and armor rules. Separate the stride clock from individual sheet lengths. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
