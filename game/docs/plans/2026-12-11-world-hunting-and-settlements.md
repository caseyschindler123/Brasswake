# Brasswake world redesign | Places worth returning to

**Completed release · 2026-12-13 UTC · Complex**

**Start condition.** Casey has authorized one coordinated expansion after the Next gameplay coordinator finishes its current deployment, confirms hosted behavior and completes all associated documentation. Record that closure and its exact source first. Do not mix work into the current batch or interrupt its owner. Survey baseline `af128f2a0bd07492fbf3b2c88d8eebbdaeab8770` is historical. Recheck the current verified source and reconcile this plan with intervening changes at kickoff.

## The player experience

A new character can follow the road to the Bilge Vaults, read the doorway, descend, fight one pack and get out. A veteran can pass that same landing, reach Leviathan Trench, find a defensible spot and hunt for an hour. The best reason to stay is a reliable group of useful enemies, room to pull and retreat, and a chance at a distinctive drop. Killing a boss is one possible end to the trip.

Above ground, sailing north from Tallyport leads under the raised spans of the Split Weir and into a fishing port at the lake outlet. There is quiet country between the 14 large camps. Farther north, the trees, soil and snow tell you where you are going before a place name appears.

**Scope** Retain eight dungeons and four floors each. Rework all 32 layouts, eight exterior entrances and 24 internal stair connections. Keep 14 expanded outdoor camps, retire ten, move Four Fords, and blend regions. Keep the current projection, world scale and broad land and water shapes. No global elevation rebuild. Bridges and existing dungeon drops use the current elevation system.

**Scope update · 12 December 2026.** Casey removed save compatibility, legacy data migration and save-upgrade testing from this expansion. Verify the new world and dungeon journeys with fresh characters.

**Provisional choices** Dimensions, populations, rare items, cooldowns, chest odds, pad rules and town parcels are design targets. Entrance coordinates below describe the observed build. They are not approved construction sites. The coordinator reviews a playable entrance, a complete dungeon and a navigable lakefront internally, then applies the findings throughout the expansion. These checks do not split the release.

### Review order

| First decision | Design test |
| --- | --- |
| Can I trust what I see at the door? | Walk around the Bilge arch, the civic facade at the Stacks and the ice mouth beside the bridge before changing the other five. |
| Is the new scale worth the extra walking? | Compare Rope Cellars and Leviathan Trench at normal iPhone zoom. Time both the first objective and the return trip with the pad disabled. |
| Does the wilderness feel open? | Walk and sail the Tallyport–Four Fords route. Check that players can pass each hunting ground without being pulled into it. |
| Does the north feel natural? | Walk from autumn woodland to snow and then into Kell. Compare the trip with its map and minimap. |

## 1. Start at the dungeon doors

### What the current build does

I inspected the eight generated stair entities, their nearby terrain and collision cells, and one rendered approach per dungeon in a 390 × 720 Chromium phone viewport. These are fresh in-memory worlds. I did not drive a character around each edge. The counts below identify where to investigate. Water can already be impassable and a paved approach can correctly be walkable.

- `scene_b.js` searches near a preferred site, stamps a 5 × 5 road apron, connects it to town and offsets the stair entity by one tile. An acceptable center does not guarantee a suitable site for the whole painting.
- `scene_dungeon.js` draws individually anchored paintings but tries to block the same 5 × 3 patch behind each stair. It skips roads, pavement, water, decks, occupied or protected cells and cells that would break a local bypass. The movement code allows the doorway occupant itself. The painting, the solid patch and the usable opening can therefore disagree.
- Seven patches had 10 of 15 cells marked solid. The Sealed Stacks had four. The row immediately behind each stair included five road, paving or deck cells. Simply filling every gap could close a road, block the sill or interfere with water.
- The old coordinates in [Measured dungeon design](../DUNGEON_DESIGN.md) predate this world layout. Reconcile the reference table with the final generated locations when implementation ships. Separate the stair entity, return point, route target and visible doorway.

| Entrance | Stair x,y | Approach x,y | Observed constraint and proposed treatment |
| --- | --- | --- | --- |
| Bilge Vaults | 969,2171 | 969,2173 | Ten rear cells are water and the apron touches decking. Move the arch onto a measured dry quay abutment. Leave the pier and boat lane continuous. |
| Sunken Sluice | 1692,2670 | 1692,2672 | Water just east of the headworks. Seat both masonry ends on one bank, face the grate toward dry ground and keep the spillway legible. |
| Old Barrows | 1467,1864 | 1467,1866 | Good candidate to stay. Wrap the burial mound around the stone opening and turn the track into a short processional path. Test both sloping shoulders. |
| Tanglewarren | 1027,1656 | 1027,1658 | At the west approach in the lakefront sketch. Preserve a separate road past the roots, with a recessed side trail. Move the mouth farther into woodland if the bypass fails. |
| Slagdeep | 339,1363 | 339,1365 | Lava close to the left rail. Anchor the furnace and rail stop in basalt, with a dry turnaround. The rail cannot pass through the walking lane. |
| Crystal Vaults | 1604,1108 | 1604,1110 | Inspect the rock lip and survey crates separately. Fit the cave into a continuous outcrop with clear sideways access to the steps. |
| Ice Halls | 1514,383 | 1514,385 | Water reaches the rear patch and a deck runs along the right. Set the ice face back onto snow-covered rock, leave the bridge landing clear and remove the hard white edge using the transition treatment below. |
| Sealed Stacks | 845,751 | 845,753 | Eleven rear cells are road, pavement or deck. Relocate the entrance to a purpose-built civic archive courtyard inside Aldermoot, away from the present quay and paved through lane. Give it a real building or retaining wall behind it. |

### Make each entrance belong to its site

Keep the successful artwork and silhouettes where they work. Ground every entrance with a believable approach, contact shadow, foundation or natural support and a continuous material transition across its edges. Match the local terrain, flora, light and architecture. Keep roads, bridge landings and water visible and open. Inspect the left, right, rear and front of all eight as the player approaches and passes them. An entrance fails review if it looks pasted on, cuts across a path or unsupported water, hides a walkable lane, floats, or changes abruptly at the edge of its artwork.

- **Ice Halls.** Feather packed snow into broken frost, exposed rock and local soil beyond the painted edge. Continue the ice shelf and rock shapes into the surrounding terrain. Check the bright threshold against ordinary ground in daylight and darkness, including the public bridge approach. No straight white cutoff or rectangular snow patch.
- **Sealed Stacks.** Select a new site with room for a substantial archive facade, a recessed stair, flanking retaining walls, matching town paving, lamps and planting. Connect the archive to a civic street and preserve a public bypass. Move the travel anchor, approach, map icon, NPC routes and return together. Restore the former quay and prove that no old collision or door trigger remains.
- **Bilge Vaults.** Continue harbor masonry, coping, timber and waterline into the build. Preserve the working quay, berthing clearance and uninterrupted access to the harbor office.
- **Remaining five.** Keep sound sites. Use individual bank, mound, root, basalt or crystal treatments from the table. Re-site any base that cannot meet both appearance and movement requirements.

### Replace the shared rectangle with a measured entrance

1. Give each entrance a stable ID, ground anchor, orientation, solid base polygons, open sill segment, interaction area, minimum landing, approach, exit facing and an art-only canopy. Draw the shape on a top-down plan and on the projected painting at native scale. Roots, overhangs and shadows do not all need the same collision.
2. Survey the entire lot **before** painting a road or clearing props. Check the actual base, return area, player-radius clearance, nearby walkways, docks, water, lava, terrain support, sightlines, roofs, public doors, house plots and other landmarks. Allow intentional overhang only above an unobstructed lane. Prefer a small move or a better orientation. Reject a bad site with a readable diagnostic.
3. Reserve the winning lot, author a short approach from a real path and rerun checks after props, homes and roads settle. Keep each existing bypass connected. Never make a structural wall porous to save a route. Route around it or reposition it.
4. Use the same measured base for joystick and keyboard movement, tap paths, NPC routing, sight and interaction. Test swept player-radius movement along the full step and stable sliding at each corner. Allow entry only through the exposed mouth from its approach. Keep existing entry controls and warnings. Tapping the roof or approaching through the rear cannot trigger travel through a wall.
5. Return to a clear outside landing, facing out, with space for a body and a following actor. Require leaving the activation strip before another automatic transition. Keep the chart pin, waypoint end, discovered name, quest guide and NPC destination in sync.

**Acceptance for every door.** Start with Bilge, Stacks and Ice Halls. Then cover all eight. Record before and after captures with and without collision outlines. Sweep every reachable side and diagonal, press and slide along both jambs, run across corners at high speed, and try rear taps, auto-path, an occupied landing, immediate reversal and death recovery. Check a full route from town into floor one and back. Zero penetrations into solid bases, invisible blockers on clear approaches, false transitions, blocked public lanes or unsafe returns. Review noon and night at normal and enlarged phone zoom. A route solver alone cannot verify the painting.

## 2. Give every dungeon a reason to go deep

### How to size the floors

The current build has **27–36 placed dungeon enemies and keepers per floor** on grids 28–54 tiles wide and 20–33 tiles high. Dry ground and crossings range from 292 to 945 cells before subtracting fixtures and closed gates. A room can be busy even when the outer rectangle looks generous.

The tables use **width × height in world tiles / hostile positions**, including fixed keepers. Current numbers come from `Dungeons.build` counting `dmon` and `keeper`. Rope Cellars includes the tutorial Cellar Rat, which the earlier 27-point map omitted. The proposed 41 positions are the concept budget. Reserve its tutorial encounter within that budget. Final population follows usable space and actual player pulls.

- Give each floor a recognizable arrival, a readable main route, a short return loop and two or more optional hunting areas. Give every deep floor at least two endgame hunting choices independent of boss availability. Avoid repeating a previous plan with rotated art.
- Initial targets are 2–4 ordinary enemies per pull, 1–2 dangerous enemies, and a clear recovery spot outside aggro range. Test for unplanned pulls from another group. Leave at least one quiet approach and a way out of every hunting destination. Keep stairs, pad landings and first steps safe from immediate aggro.
- Measure reachable walkable cells per ordinary spawn with shortcuts closed. Start around 70–130, then test the concentration inside individual pockets. Exclude walls, hazards, unreachable edges, deep water and large props. Shrink empty stretches or add landmarks before adding monsters. Show the projected iPhone play area over every proposed plan, with HUD exclusions, in portrait and landscape.
- Keep the existing story keeper on its current floor, with its expected difficulty and access. A player following the story can ignore farming branches. On floor four add a clearly signalled endgame circuit in every region. In the Stacks, keep the story Archivist approachable while making the surrounding optional wings demanding. Do not scale the entire dungeon to the entering character.

### Floor register

Read each row from arrival toward the primary destination. Names of new encounters and locations are working proposals. Keep the current story, seals, notes, controls, discoveries and required rewards.

| Bilge Vaults · Tallyport | Current | Proposed | Layout and hunting destination |
| --- | --- | --- | --- |
| 1 Rope Cellars | 32×26 / 28 | 94×66 / 41 | Straight ropewalk between two warehouse loops. Rats and crabs by the bins, scavengers at the crane, Drowned Knight at the watch post. |
| 2 Flooded Stores | 34×24 / 33 | 120×88 / 46 | Parallel quays around a channel. Cross early or work the long customs yard and Barnacle Guard chain locker loop. |
| 3 Drowned Court | 30×24 / 31 | 108×100 / 51 | Spoked courtroom and outer gallery. Pull Bell Wraiths from the crypt or work the bailiff’s rooms without crossing the dais. |
| 4 Keel Graveyard | 34×22 / 31 | 160×112 / 71 | Three broken hulls. Western wrecks, Siren Shoals and Leviathan Trench offer separate circuits. Isolate the Admiral of the Wrecks on his dock. |

**Bilge pilot.** Start with five, five, six and eight hunting areas respectively. On floor four allocate Anchor Beach 8, Riven Bow 9, Siren Shoals 10, Copper Hold 8, Broken Bell 9, Toll Wreck 7, Leviathan Trench 13 and Admiral’s Dock 7. In the trench, split nine proposed Keelbreaker Leviathans across staggered shores, with four Wreck Sirens on a separate approach. Test single pulls behind hull cover, a base with a visible retreat and a second approach if another hunter occupies the first. Nine leviathans must never wake as one pack.

| Sunken Sluice · Brackwater | Current | Proposed | Layout and hunting destination |
| --- | --- | --- | --- |
| 1 Gatehouse | 36×20 / 29 | 84×64 / 32 | Two crossing choices around the wheel. Goblin platforms and the Reed Guardian on the near route. |
| 2 Reed Channels | 32×22 / 31 | 126×76 / 43 | Braided waterways with occasional crosswalks. Separate leech banks and hexer islands. |
| 3 Root Reservoir | 34×24 / 31 | 110×108 / 48 | Broad perimeter with short island excursions. Witches at the submerged nursery, stalkers at the intake. |
| 4 Black Weir | 38×20 / 31 | 156×96 / 58 | Long spillway and three transverse locks. Veteran stalkers below the gates, elite hexers at the overflow, Keeper of the Black Weir beyond the piers. |

| Old Barrows · Haverly | Current | Proposed | Layout and hunting destination |
| --- | --- | --- | --- |
| 1 Outer Tombs | 28×24 / 27 | 86×72 / 30 | Short heron avenue with family tombs on alternating sides. Soldiers at the outer graves. |
| 2 Kings’ Passage | 45×30 / 35 | 138×74 / 45 | A procession route folds back through a bearers’ corridor. Separate archer recesses from the Barrow King. |
| 3 Burial Court | 42×33 / 35 | 112×112 / 50 | Four burial houses around an open court, with a broken corner leading to the grave tenders. |
| 4 Ossuary | 42×30 / 33 | 126×104 / 54 | Interlocking bone galleries. Veteran honor guard in the banner tombs, liches in the reliquary, Pallbearer beside the bier. |

| Tanglewarren · Four Fords | Current | Proposed | Layout and hunting destination |
| --- | --- | --- | --- |
| 1 Rootways | 45×33 / 29 | 116×78 / 37 | Stream path or dry root trail. Crawler clearings alternate with wolf dens. |
| 2 Silk Galleries | 51×33 / 35 | 96×120 / 46 | A branching web with breaks in sight. Widow nests sit apart from the Tunnel Wyrm’s story route. |
| 3 Wyrm Hollow | 48×33 / 29 | 134×96 / 49 | Open clay bowl surrounded by burrows. Three entrances to the rim let players choose a brood pocket. |
| 4 Taproot Chasm | 48×33 / 27 | 168×120 / 65 | Opposite ledges joined by roots. Hunt veteran broodmothers or ghost groves independently of the Root-Eater. |

| Slagdeep · Cinderwick | Current | Proposed | Layout and hunting destination |
| --- | --- | --- | --- |
| 1 Cooling Works | 48×30 / 29 | 98×74 / 34 | Staggered quench tanks beside a hoist. Hunt beetles and hounds in short bays. |
| 2 Foundry | 51×30 / 36 | 144×88 / 48 | Long parallel casting lanes, broken by cross aisles. Slag Binders hold the mold loft. |
| 3 Ventworks | 45×30 / 34 | 104×108 / 44 | Bellows chambers along a horseshoe bend. Leave a cold approach to the Slag Golem. |
| 4 Crucible | 48×30 / 27 | 164×116 / 64 | Segmented furnace rim with radial cooling lanes. Elite constructs in the slag yards, veteran binders in the cold molds, Foundry Master at the pour. |

| Crystal Vaults · Kell | Current | Proposed | Layout and hunting destination |
| --- | --- | --- | --- |
| 1 Shard Caves | 51×33 / 30 | 106×80 / 35 | Two shores around a split geode, with small Shardling seams behind the survey camp. |
| 2 Resonant Galleries | 48×33 / 27 | 88×126 / 41 | A narrow fault opens into offset acoustic chambers. Seers and shades occupy separate ends. |
| 3 Mirror Wells | 48×33 / 31 | 126×104 / 51 | Three pools linked by a broken figure eight. Keep the Sentinel’s shelf independent of the optional golem bank. |
| 4 Crystal Heart | 54×33 / 33 | 158×126 / 67 | Nested prism courts with offset sightlines. Deep Shades in the dark seam, elder seers in the refraction hall, Glass Surveyor behind the prism bank. |

| Ice Halls · Highwatch | Current | Proposed | Layout and hunting destination |
| --- | --- | --- | --- |
| 1 Lower Galleries | 48×30 / 29 | 114×72 / 36 | Haul trail between sheltered alcoves, wolf packs and a disused sled yard. |
| 2 Frozen Cistern | 51×33 / 31 | 102×104 / 44 | One long central span and a safer shore route. Icebound Guards hold the pump house. |
| 3 Wind Passages | 51×33 / 28 | 156×76 / 46 | A zigzag ravine with alternating lee pockets. The Frost Warden faces the main path, yetis occupy the far shelters. |
| 4 Winter Court | 51×33 / 31 | 148×124 / 61 | Broken banquet courts open into a snowfield. Elite guards in the royal wing, ghosts at the frozen cascade, White Hart on the open run. |

| Sealed Stacks · Aldermoot | Current | Proposed | Layout and hunting destination |
| --- | --- | --- | --- |
| 1 Closed Reading Rooms | 30×20 / 27 | 80×68 / 29 | Catalogue court and small adjoining reading rooms. Ink Familiars and early automatons. |
| 2 Record Stores | 32×20 / 30 | 124×80 / 41 | Long offset stacks with side doors into loading courts. Ink Hounds work the returns loop. |
| 3 Restricted Wing | 28×22 / 34 | 106×90 / 43 | The red desk splits the permit hall from a staff corridor. Hunt cloaked archivists around locked desks. |
| 4 Old Archive | 30×20 / 34 | 136×110 / 58 | The Clockwork Archivist holds the story court. Independent stacks beyond it contain veteran wardens and a repeatable Tome Golem press hall. |

### Hunting, restocking and rewards

- Start with the existing five-minute ordinary and fifteen-minute important dungeon timers in `dungeon_progress.js`. Measure kill speed before changing them. Treat early, mid and endgame groups separately. A player moving at the intended difficulty should find the first ordinary pocket recovering by the end of a circuit. Never require a full clear, relog, floor change or boss reset.
- For every floor, record the quickest route to the next objective, a route to one repeatable destination and an escape from that destination. A regular circuit should support at least three distinct pulls and a safe moment to loot. Prefer short shortcuts home after discovery. Preserve existing progression rules for gates and stairs.
- Keep gold and ordinary drops useful. Give each deep destination a different reason to revisit it, such as a salvage cosmetic at the trench or a rare craft component at the press hall. Keep rare rolls on eligible enemies independent of story rewards. Before tuning odds, compare kills, consumables, net gold, rare attempts and deaths per hour with existing high-value hunts. Check whether one unattended loop or chest route dominates.
- Put **two optional repeatable chests on each floor**. Reuse a suitable ordinary cache for the first where possible. Keep one accessible without a thief and put a superior locked chest on a separate guarded detour. Never convert tutorial, story, seal or final vault claims into these chests. Budget 64 positions and track which reuse existing caches.
- Locked chests use **Stealing**. Pilot difficulty targets of 20, 40, 60 and 80 by floor, with displayed odds from the existing skill system. No extra skill or mandatory thief path. A failed attempt consumes time, may alert the local group and applies a short retry delay. Avoid town crime flags on abandoned dungeon property. Start with a 30-minute per-character, per-chest restock. Retain open, retry and reward state during ordinary play, including travel, death and clock boundaries. Test inventory-full and interrupted claims for loss or duplication.
- Pilot **one optional one-way town return pad per floor** in a small refuge away from the best spawn and chest. State the destination and require a deliberate use. Preserve ordinary stairs. Use a short uninterrupted channel, disabled in combat and cancelled by movement or damage. Resolve the closest safely reachable town from the exterior entrance after relocation, show the name, and place the player on a verified public arrival. Do not unlock a downward shortcut, reset monsters, award a clear or transport a boat or corpse. Check existing travel restrictions, active quests, mounts and return rules. Check banking frequency and tune risk and placement across all 32 floors.

## 3. Fourteen outdoor destinations

Use the reviewed 14-site world sketch as a starting survey. Centers and bounding spans are in Eightfold tiles. Bounds include water and empty margins. Use irregular playable edges, never a rectangular wall around the camp. The proposed positions are deliberately varied. The design overlay found no overlap between these camp footprints and existing buildings, but new routes, personal estates, creature leashes and final art still need checking.

| Region and site | ID · center · span | Approach, repeatable hunting areas and exit |
| --- | --- | --- |
| Tallyport · Split Weir | H1 · 952,1938 · 96×76 | Gentle southern net sheds, gulls and crabs, sluice patrols, Warden’s mill. Circle either bank or arrive by riverboat. Start with 36 positions and three chests. |
| Tallyport · Smugglers’ Cove | L1a · 1248,2264 · 136×100 | Ocean landing or forest trail to a wreck strand, beach market, warehouses, guarded customs yard and captain’s ship. Give the flagship two gangways and leave an open sailing approach. Start with 70 positions and five chests. |
| Brackwater · Bog Witch’s Circle | L2a · 1482,2540 · 132×122 | Reed huts and charm posts around the swamp. Hags at the altar, with two independent boardwalk exits. |
| Brackwater · Leech Pools | L2b · 1530,2876 · 152×98 | Follow the dry margins between separate feeding pools. Hunt the spawning beds or push to the brood bank. Exit upstream. |
| Haverly · Bandit Fort | L3a · 1248,2082 · 144×118 | A small fortified town with stock pens, stores, smithy, market, barracks and command hall. Front gate, rear postern and a yard worth holding. |
| Haverly · Hill Raiders | L3b · 1715,1640 · 138×90 | Scouts on a dry saddle, raiders at the trophy yard, chief’s lodge beyond the rocks. A narrow side track rejoins open country. |
| Four Fords · Marauder War Camp | L4a · 754,1536 · 184×148 | Forest pickets, mess tents, several drill grounds, officers and war council. Choose a company to hunt, with a rear approach between ponds. |
| Cinderwick · Dragon Roost | L5a · 366,1739 · 186×164 | Outer drakes, molting ground, wyvern shelves and an inner dragon lair. Two paths around lava with rock gates and nest silhouettes suggesting an ascent. No global height system. |
| Cinderwick · Wyvern Cliffs | L5b · 200,1520 · 104×158 | Long coastwise approach through a lookout and hatcheries, with the matriarch at the far nest. An inland return avoids the lava shore. |
| Kell · Spider Nest | L6a · 1637,1345 · 148×122 | Silk trails split around a pool. Cocoon grove and brood nest offer separate circuits. Keep one clear escape through the trees. |
| Kell · Troll Hollow | L6b · 1330,1070 · 132×106 | Two rocky pockets, bone piles, cook fires and a great hall. Pull groups independently and loop out around the back. |
| Highwatch · Frost Giant Camp | L7a · 1280,320 · 178×142 | Sled yard, frozen pools, hearth compounds and giant hall. A service route skirts the central court. |
| Highwatch · Winter Den | L7b · 1803,475 · 116×114 | Tracks through snow lead to a feeding clearing and two sheltered dens. Wolves and the pack leader have different territories. |
| Aldermoot · Brass Barracks | L8a · 956,504 · 166×130 | A forest garrison with guardhouse, parade ground, armory, record room and officers’ hall. Allow a second approach through the woods. |

**Retire ten standalone camp markers.** Fold Wreckers’ Beach (L1b) into the Cove and Archive Wardens (L8b) into the Barracks’ records wing. Raiders’ Ford (L4b) gives way to the town. Retire Bog-Iron Wash, Crooked Dovecote, Lantern Ferry, Cracked Kiln, Bell Sink, Fallen Weather Spire and Spoiled Paper Mill (H2–H8). Preserve useful props as quiet landmarks only where they fit. Keep public ferries operational. Removing a similarly named camp must never remove a travel service.

Audit every retired ID for quests, unique species, loot, first-day hunts, charts, achievements and active targets. Keep required low-level creatures in accessible roaming territories or the easiest perimeter. Record a replacement for each dependency before removing old spawns. Do not repopulate all the newly quiet countryside.

**Build by district.** Start compact sites with 3–4 hunting pockets, medium sites with 4–6 and major settlements with 6–8. Each needs a recognizable approach, several separate structures or natural formations, a deeper valuable target, optional loot and a second way out. Camps are open terrain with no automatic town pad. Keep the road safe to pass and the first pull visible. Test whether a player can work one district or rotate for 60 minutes without clearing an entire site, waiting in an empty area or being forced into the strongest group. Use the existing outdoor respawn rules as the baseline, independent of dungeon timers.

**Water first.** Split Weir’s proposed raised decks run from (944,1920) to (964,1920) and from (967,1950) to (987,1950). The surveyed endpoints are dry. Check actual under-deck clearance with the riverboat and keep the weir itself off the navigation channel. In the Cove, test berthing and disembarking beside the market, the deeper sea approach, the ferry track and room to turn and leave. Keep a land route to every essential encounter.

## 4. Move Four Fords to the southern outlet

**Town identity.** Tallyport handles the saltwater trade. Four Fords becomes the freshwater fishing town at the outlet of the lake. The sketch shifts the town reference from (1030,1740) to (1107,1622), roughly 141 tiles northeast. This point locates the town on a map. Use separate confirmed dry arrival, respawn and travel positions.

**Important dependency.** `geography.js` derives parts of the mainland region assignment from distance to town centers. Moving the coordinate directly can change faraway snow, trees, spawn ownership and route choices. Separate the historic region reference from the new settlement location and arrival points. Keep the old reference for region boundaries unless an explicit review accepts a wider change. Compare complete generated maps and list every changed parcel and unrelated change before shipping.

| District | Proposed location and use |
| --- | --- |
| West waterfront | Fishing guild near (1087,1605), public fish market near (1065,1620), bait sellers, specialist equipment, smokehouses, drying racks and a weigh station. |
| East bank | Boatyard near (1146,1625), repair and charter frontage, supply sheds, small workshops and upland homes. Keep boat ownership and holds functional in the new port. |
| South bank | Riverside inn near (1100,1657), civic services, quieter homes, stables and a road south. Protect Corwin’s home at (1106,1646), the standing stones and fishing grounds. |
| Lake and outlet | Eight proposed fishing piers, five west and three east. Keep a clear center lane and maneuvering space between moorings. Lake craft keep their current water permissions. Use the riverboat for river travel. |
| Western woodland | Keep the Tanglewarren approach distinct from shops, fishing traffic and bridge arrivals. Reserve its final lot before committing the west road. |

The sketch includes 28 building envelopes, eight piers ending in water and four raised crossings with dry endpoints. Check the full width, bank stairs, support placement, collision, shore fishing casts, under-deck sight and vessel turning space. Use the following preliminary bridge centerlines.

| Crossing | Endpoints |
| --- | --- |
| Lake gate | (1106,1622) to (1124,1622) |
| Market | (1090,1631) to (1090,1647) |
| Guild | (1072,1637) to (1072,1653) |
| West road | (1054,1641) to (1054,1661) |

Inventory every existing service, interior, NPC, quest contact, vendor, tutor, bank, stable, housing restriction, sign, route, atlas entry and destination ID. Move each deliberately. Keep existing fishing lessons and prices working before adding proposed guild contracts, specialist goods and trophy displays. Test the shore economy before creating new currency sources.

Reconnect the new town to the road network. Remove obsolete town geometry, vendors and guard coverage from the old site. Restore meadows and a traversable junction there. Preserve public travel and nearby homes. Test first arrival from every connecting road, navigating from a map waypoint, docking, buying and boarding a riverboat, fishing off both banks and traveling both ways between Tallyport and Central Lake through the Weir and all four crossings.

## 5. Environments that change over a journey

The current map assigns one regional color per tile. The walking view already varies the edge and blends ground textures locally. In three sampled crossings there is still an abrupt change from autumn or sand to snow, or from snowy spruce to Kell’s mushroom forest. Ground, vegetation, surface accents, light and weather need a common transition.

1. **Start with a visual layer.** Generate a deterministic, irregular 30–50-tile-wide transition around the three northern seams. Treat this as total width, adjusted for cliffs, shorelines and settlements. Use the same stable world coordinates across chunk edges. Keep paths, movement costs, terrain collision, regional ownership, quests and fishing habitats unchanged.
2. **Aldermoot.** Keep beech and lime, gold leaves and open meadows to the south. Mix them with clusters of unsnowed Scots pine and mountain spruce around the outskirts. Build darker evergreen groves and clearings north toward the Barracks. Keep sightlines at gates, bridges and camps. Review existing conifer art for snow baked into the canopy before reusing it in warm terrain.
3. **Aldermoot to Highwatch.** Transition through green conifers, darker soil, frost, broken patches of snow and finally continuous snow. Fade exposed sand out before snow dominates. Introduce snow-laden branches and snowfall gradually.
4. **Highwatch to Kell.** Let snow linger in pockets among rock and damp soil. Thin the pine cover, introduce pale birch, then scattered fungi and finally Kell’s deep blue ground and large mushroom canopy.
5. **Aldermoot to Kell.** Gold woodland gives way to leaf litter, a dark understory, pale trunks and larger fungi. At the three-region meeting point mix all relevant influences together so one straight line does not replace another.
6. **World review.** Inspect every other land seam, especially grass to stony foothills, wetland and volcanic ground. Keep a distinct shore, lava edge and other dangerous terrain readable. Reflect the same woodland mixture in the world map and minimap. Use cached regional weights, local sprite choices and existing visibility budgets. No per-frame world scan.

Review each seam on a continuous walk in both directions, at a chunk crossing, and on the two map scales. Compare day and night on phone and desktop. The visual target is several screens of gradual change, no map ruler lines and no tree popping, vanishing roads or collision changes. Any new art runs remain subject to Casey’s existing approval requirements.

## 5A. Keep every moved place connected to the rest of the game

**One owner for the world coordinates.** Before changing generation, export the current runtime destinations and associations from the verified post-deployment build. Create a versioned crosswalk keyed by stable IDs for towns, services, buildings, NPCs, doors, camps, floors, fishing spots, travel points and quest targets. For every move, removal or merger record the old and new region, coordinate space, exterior anchor, occupied base, usable approach, destination ID, return point, route links, dependent IDs and replacement behavior. Compare generated results against the crosswalk on a fresh character. Retain the comparison in review evidence.

Do not substitute the new town center for every destination. The map label can sit over the harbor. The bank needs a walkable counter, the guild a reachable instructor, a boat a valid wet berth and its owner a dry landing. Legacy survey coordinates, overview artwork coordinates, indoor local positions and world tiles are different spaces. Trace each consumer before transforming it.

| Owner and affected systems | Work required | Observable acceptance |
| --- | --- | --- |
| Atlas, minimap and charts | Update the world map, regional maps, town plans, minimap, dungeon floor charts, map room and home atlases, map previews, labels, icons, hit targets, borders and zoom transforms. Rebuild roads, bridges, town extents, water, forests and camp symbols from final geometry. Check fixed art and authored labels separately. Refresh cached charts and offline resources with the new revision. | At all available zooms, the displayed and tappable feature agree with the final location. Eight towns, eight exterior dungeon entrances and 14 unique wilderness camps resolve correctly in the complete catalogue. Discovered-only views respect fog. No old Four Fords buildings, duplicate pins, phantom stairs or retired hunt markers. |
| Directions and navigation | Rebuild destination catalogues, road signs, junctions, waypoint graphs, route costs, nearest-service and nearest-town lookups, destination search, minimap indicators, tracked objectives and any written directions. Use a legal approach on the correct level. Recompute pending trips and invalidate stale path caches. | Start from each adjacent road and the dock. Route to each public service, Tanglewarren and the next town, then back. Select the destination using the map and follow the guidance on foot. Check the route ends within interaction range without crossing walls or water. |
| Named NPCs, merchants and townsfolk | Bind every resident and visitor to the new venue or exterior location by ID. Move spawn, home, job, seat, interaction point, facing, patrol, wander limits, schedule, departure and return locations. Include instructors, vendors, bank staff, ferrymen, stable staff, guards, quest contacts, specialists and traveling adventurers. Keep identity, stock, dialogue, relationships, prices and quest state. | Compare the full before/after roster by ID, allowing recorded additions and retirements. Visit opening, busy and quiet periods and watch a complete mid-route transition. Each required actor is present exactly once when expected, can path to work and home, and can be spoken to from a clear tile. No guard patrol, vendor or aggro zone lingers in the old settlement. |
| Story, tutorial, field guide and hunt content | Check town selection, quest starts, turn-ins, area triggers, training, unlocks, dungeon seals, daily tasks, achievements, rumor text, guide hints, map descriptions and region-specific dialogue. Search numeric coordinates and aliases as well as names and IDs. Resolve removed hunt objectives to suitable accessible targets and preserve credit. | Complete the Fourth Circle with Tobin Ash, train with Gus, reach the River Kraken encounter and resume a partly completed quest. Follow clues to every moved dungeon. Finish one in-progress objective per retired camp or verify a documented alternative when there is no such objective. No quest requires a deleted ID. |
| Town services, housing and travel | Rebuild parcels, interior door pairs, stairs, shops, safe zones, law and guard boundaries, spawn and recovery sites, rune and recall destinations, return pads, mount behavior, travel menus, ferry endpoints and player property protection. Keep private homes, storage, deeds and access rights functional in the expansion. | Enter and leave each relocated interior. Test death outside, a public return, a personal home, rune travel and a failed arrival with a blocked landing. Verify there is one working copy of each service and no obsolete town rules at the old site. |
| Ecology and water | Reconcile wildlife, monster territories, spawn/leash homes, camp leaders, resource nodes, farm boundaries, fishing grounds, casting reach, fish schools, depth, salinity, boat classes, vendors, berths and public ferry routes. Check fishing records alongside changed map coordinates. | No hostile spawn on a town landing or public bypass. Fish from both shores and the new piers, complete a fishing lesson and sell the catch. Route the legal boat class in both directions, dock with cargo. No ferry or player hull intersects a support. |

**Specific dependency traps.** Audit `world_atlas.js`, `geography.js`, `regional_town_plans.js`, `scene_towns.js`, `world_services.js`, `scene_cartography.js`, `cartography_screen.js`, `scene_adventurers.js`, `quests.js`, `town_quests.js`, `town_dialogue.js`, `dojo.js` plus their consumers on the refreshed base. Raiders’ Ford appears in both the atlas and quest roster. The Four Fords river reach, fishing stations and outlet are water identities shared with other areas. Retiring the camp and moving the town must not rename or translate the river. Check the service and world maps added or changed by the preceding release.

**Reconciliation gate.** Generate differences for all eight regions before and after integration. Fail on an unaccounted move, duplicate identity, missing map or quest reference, unresolved NPC endpoint, invalid floor, obstructed destination, or unapproved coverage change outside the design. Check that all surviving locations and every replacement have routes. Review an overlay of old and new geometry and a normal player view on both phone and desktop. Resolve every exception with its owner before the final candidate.

## Follow-up improvements for this release · 12 December 2026

Casey added these requirements while the world pilots were in progress. Include each in the same expansion candidate.

- **Query instructions.** Show the full instruction panel expanded when a new battle or field query opens. A visible chevron control expands and contracts it, with a clear accessible name and state. Collapsing gives the editor more space. Expanding keeps the complete prompt and answer requirements scrollable. Verify a long combat query and a real foraging or comparable field action in both phone orientations with the native keyboard. Preserve draft text, selection and the ability to run the query across toggles.
- **Tracked task.** Make the next-task waypoint preview a button. Tapping it opens Ledger Tasks with the exact selected task visible and focused. Provide an Untrack action on that row. Untrack leaves the task incomplete and clears the chosen highlight, HUD preview and directional arrow until the player deliberately tracks another task. Automatic guide conversations continue to follow their actual gameplay conditions. Verify the flow by tap and keyboard.
- **Reid’s teaching nursery.** Give the nursery a recognizable physical location with garden beds and a usable fixture or entrance made from existing art. Route Reid and the water task to that place. Follow him on foot, reach the teaching site from the street, and complete the existing Water activity there.
- **Tallyport riverfront houses.** Audit measured footprints against the active river and navigation channel. Move an affected house to a clear dry parcel when its identity or role matters. Retire a redundant background shell if that is simpler. Confirm the water lane, bank, retained doorways and normal approach routes work and the original wet overlap is gone.

## 6. Performance and rollout

Preserve stable IDs for dungeons, floors, keepers, towns, services and quests that survive the redesign. Record the replacement for each moved or retired destination used during play. Check that a live chest claim, pad use, defeat or floor transition resolves once and leaves the player at a valid location.

**Mobile performance.** Compare with the same build profile on a town walk, the largest camp, a 60-minute hunt, full fog reveal and repeated floor changes. Track frame times and long stalls, memory, live AI count, pathfinding work, and map-load time. Draw nearby chunks, keep dormant groups inexpensive and calculate elapsed restocks on activation. Check targeting, pathing, labels, corpse recovery, doorway visibility and touch reach at 390 × 720, 390 × 844, landscape 844 × 390 and desktop. Treat emulated WebKit separately from physical iPhone evidence. Stop expansion if the representative pilot cannot stay within existing performance budgets.

### Integrated delivery sequence

These are internal milestones under one coordinator. Run independent work in parallel after shared interfaces are agreed. The coordinator corrects deficiencies and proceeds through the complete scope without waiting for Casey between milestones.

| Phase | Work and dependency | Evidence needed to proceed |
| --- | --- | --- |
| 0 · Baseline | **Survey complete for this plan only.** Recheck current revision at kickoff. Freeze before maps, route timings, existing rewards and performance. Reserve new town, forest, all 14 sites and protected entrance corridors together. Start the relocation crosswalk and testing-protocol update. | Affected IDs and map differences accounted for. No unexplained displaced home, road or waterway. |
| 1 · Entrances | Build the measured entrance rule. Pilot Bilge, Stacks and Ice Halls. Survey the new Tanglewarren approach with the lakefront. Finish the remaining four. | Eight passing exterior collision and round-trip records. Defer final Tanglewarren coordinates until the town fits. |
| 2 · Bilge pilot | Build Rope Cellars at full proposed scale and a playable Trench pocket first. Check navigation, pack separation, loot and return. Complete all four floors, one chest pair and pad per floor. | The coordinator verifies room scale, a straightforward story visit and an hour of deep farming. Revise population and economy targets before making 28 more floors. |
| 3 · Lake and coastal pilot | Separate the region anchor, move Four Fords, retire Raiders’ Ford, finish Tanglewarren frontage, build Split Weir and Smugglers’ Cove. Retire Wreckers’ Beach with its replacement. | Full service parity, safe town arrivals, both sailing directions and working land approaches. Test small and large outdoor hunting circuits. |
| 4 · Northern woods and extremes | Pilot three northern boundaries, Brass Barracks, Dragon Roost and Frost Giant Camp. Retire Archive Wardens after content transfer. | Walked seams, map comparison, full-size mobile stress sample and readable forest fights. |
| 5 · Remaining sites | Deliver Sluice and Barrows, then Tanglewarren and Slagdeep, then Crystal Vaults and Ice Halls, then Stacks. Finish the remaining nine outdoor camps and retire H2–H8 with their dependency checks. | Review each group before starting the next. All 32 floor sheets, 24 two-way connections, eight entrances, 14 camps, 64 optional chest positions and 32 return pads reconciled. |
| 6 · Integrated review | Run the full journey, economy, mobility and visual checks on one candidate. Reopen unresolved review points rather than silently changing the design. | No trapped character, uncollectable story item, duplicated claim, broken navigation channel or unresolved input regression. Confirm the testing and publication requirements below. |

### Update Git and CI testing before the first CI run for this expansion

The coordinator assigns one testing owner after the preceding deployment closes. Start from the current testing protocol, including any intervening release-reliability work. Land and locally validate the revision in the project integration branch **before any expansion CI trigger**, including an early review-branch push. Keep it separate from the deployment already in flight. Document the updated rule, checked commands, changed tests and expected jobs in the workflow guide and project record.

1. Trace the actual change selector, protocol, suite registration, browser shard planning, verification entry points and GitHub workflows. At the survey revision these include `game/test/scope-policy.js`, `select-tests.js`, `ci-verify.js`, `browser-shard.js` and `.github/workflows/verify.yml`. Check their current equivalents first. Coordinate overlapping owners and use the repository’s trusted path for changes to verification itself.
2. Add regression coverage for the relocation crosswalk, map and NPC destinations, entrance geometry, dungeon travel, environment seams, water and retired references. Map changed shared helpers and fixtures to every affected consumer. Shared movement, world ownership and progression require the full high-risk gate, including journeys and supported browser profiles. Unknown impact keeps the full fallback.
3. Save time by identifying repeated setup, eliminating provably duplicate execution, balancing independent shards using measured durations and reusing immutable build outputs only with matching source and package identity. Keep required profiles, test permutations, fixtures, assertions, failure reporting and approval checks intact. Do not edit a verification rule to excuse a failure or reuse results across changed inputs without an admitted equivalence proof.
4. Run focused local protocol, selection, workflow and sharding tests. Compare before/after job manifests for representative map-only, NPC, movement, fixture, tooling, unknown and combined diffs. Reconcile by case, profile and fixture. Verify no omissions, unexpected repeats or lost failure signals. Include a negative test for a missing case. Record timings or estimates separately and explain any remaining repeats.
5. Before remote CI, record the tested protocol SHA, local outcomes, exact intended suite and job manifest, trusted workflow source, combined candidate SHA and the coordinator’s review. Run one integrated final verification under the updated protocol. Diagnose failures, make narrow repairs and reverify as the current release rules require. Keep the previous deployment’s verification and documentation separate.

### One coordinator and one release

- The **Next gameplay coordinator** owns integration, agent recruitment, test protocol, selection, remediation, release and closure. Use isolated worktrees from the verified post-deployment source. All development and fixes use **Sol 6.2 Medium** (`gpt-6.2-sol`, reasoning `medium`). Verify the settings. Keep current-project assignments separate.
- Split work along shared boundaries. Assign one owner for world geometry and relocation IDs, one for map and NPC consumers, one for collision and entrance art, one for dungeon systems and persistence, regional content owners for floors and camps, and owners for town/water, environment and verification as capacity allows. One person may own multiple areas. Agree on shared interfaces and file ownership before overlapping edits. Integrate dependent changes together.
- Complete the entire scope as one expansion. Use internal reviews and playable milestones to correct problems while other work continues. The coordinator makes routine decisions, recruits replacements as necessary and follows checks through completion without waiting for a personal checkpoint. No partial releases. Existing separate permission requirements for paid generation and protected actions remain in force.
- Follow the release rules in force after the current deployment. Select only this project’s reviewed changes and necessary fixes, preserve unrelated work and give one owner custody of the release. Carry the green candidate through promotion, publication, hosted verification and documentation closure wherever authorized. If the exact verified candidate and package require fresh approval, present the exact source, run and attempt, artifact digest, evidence and limits, then wait at that boundary. Do not bypass it or treat silence as approval.
- On publication verify live identity, offline refresh, player travel, both map scales, at least one service and one NPC route at Four Fords, water passage and entrance round trips. Record the published commit, run link, verification date, available HTML hash, device limits and outstanding issues in the verified release history. Close this plan and update the dated decisions and owning documents only when supported by evidence.

**Verification coverage.** Use [Coding workflow](../05_CODING_WORKFLOW.md#scope-based-criteria) for actual scope. Movement, world generation and progression entail the full shared-risk selection. Focused checks below help diagnose regressions and do not replace the full gate.

- Generate all projected and top-down floor sheets with `game/test/dungeon-diagonal-plans.cjs`. Extend dungeon, architecture, progression, play and browser dungeon tests to cover reachable areas, safe landings, chest and pad rules, boss resets, story completion and hidden side routes.
- Extend movement, browser world travel, cartography, regional town, landscape, outdoor ecology, Eightfold sailing, boat channel and riverboat fishing tests. Include fresh characters, active quests, both input styles, real approach routes and repeated entry.
- Run timed novice, mid-tier and veteran sessions. At least one 60-minute solo session in each dungeon’s deep destination and each major camp type. Record the route, pull sizes, idle time, deaths, potion costs, gold, loot and return path. If a destination requires a boss reset, a full clear or standing idle between pulls, adjust the route and spawn grouping.
- During implementation reconcile [Gameplay](../02_GAMEPLAY.md), [Dungeon design](../DUNGEON_DESIGN.md), [Town design](../TOWN_DESIGN.md), [Architecture](../01_ARCHITECTURE.md) and [Art style](../03_ART_STYLE.md) with each verified behavior. Track reference changes and test evidence before any release consideration.

### Planning record · 11 December 2026

Reviewed current floor geometry and populations through the read-only dungeon builder, the live entrance construction rules, eight generated exterior neighborhoods and phone-scale approach captures. Reused the previous Bilge, 14-site, water, town and forest surveys. The map mockups illustrate concepts. No proposed layout is currently playable. Collision sweeps, reward balance, navigation, physical device testing and all implementation gates remain open. **Casey’s follow-up authorization supersedes the original design hold.** Work begins under the named coordinator only after the preceding project closes. Track implementation, testing, publication and hosted evidence here as they occur.

### Kickoff record · 12 December 2026 UTC

The prior menus, SQL and field-play project is published and closed. The public build `9ec3f7d3` passed all eight hosted checks. This project starts from main after documentation closure `a7d1fcaaf9b4c5c11060f30628ed14f57ac81aa3`. [Prior release](../RELEASE_HISTORY.md#shared-menus-sql-learning-and-field-play)

The consequential risk is keeping generated player routes, public arrivals and story progression reachable when places, dungeon layouts and their dependencies move. Begin with the relocation register, measured sites and the Bilge and lakefront pilots. Apply the section 6 testing protocol before the first expansion CI trigger. Published scope remains separate until complete verification.

### Local implementation record · 12 December 2026 UTC

The published expansion includes all eight dungeon networks. They have 32 distinct authored floors, 24 reciprocal internal links, 64 repeatable salvage chests and 32 optional town return pads. Reviewed floor sheets and native movement receipts cover each region. The final cross-profile browser checks use the measured entrances and live thresholds. [Dungeon design](../DUNGEON_DESIGN.md)

Four Fords uses the southern lake outlet and historic region ownership. The measured outdoor cohort includes 14 active camps, 516 positions, 46 optional caches and ten retirements or mergers. The Cove has two approaches to its playable flagship deck. Both named ferry terminals and fishing references were compared against the generated baseline. [Town design](../TOWN_DESIGN.md)

The three northern seams share the visual biome field with the two map scales. The original terrain and regional ownership still govern physical movement, quests and fishing. [Architecture](../01_ARCHITECTURE.md) and [environment art](../03_ART_STYLE.md)

Controlled one-hour solo simulations covered all eight deep dungeon sites and all 14 camps with natural gameplay clocks, measured travel and seeded combat. The bounded run recorded 913 pulls, 1,113 kills, 690 kills after repopulation and no deaths. Every circuit found a second route and left ordinary slots alive. Split Weir gained an optional Wharf Rat pull near the Net Sheds and kept both dry exits, both boat directions, 36 positions and three caches.

Short native tests separately exercised SQL and movement in the Net Sheds and a 61-tile veteran retreat under live pursuit to the Keel Graveyard town pad. The underprepared novice route failed and its evidence was retained. The simulated hour uses accelerated test execution while preserving the model’s elapsed travel, combat and restock times.

The northern renderer reuses its ground composition raster. Repeated settled Highwatch–Kell measurements were 18.1 ms p95 against 18.5 ms on the baseline. Forced-cold repeats were 72.0 and 54.1 ms against 71.1 and 54.0 ms. The same visual walks and native map checks are part of candidate verification.

The four follow-up controls shipped with the expansion. The replacement also keeps Practice prompts and controls usable in both phone orientations, connects the three Four Fords civic thresholds to the public street, and presents Tamsin’s pending first gull tip when manual movement settles.


### Verification and publication · 2026-12-13 UTC

The first full run completed 1,539 registered executions across 12 shards. It exposed 86 failed executions across 31 cases and retained 24 registered skips. The project preserved those results and fixed the core assertions, shared browser fixtures and affected gameplay. The replacement passed every selected local core group and 25 combined native checks. The exact fixture audit recorded 513 registered cases per profile. [First full review](https://github.com/caseyschindler123/Brasswake/actions/runs/48973710467)

The second full run recorded four failed executions across three browser cases. A route-clearing victory could earn a Harbor Gull credit before the test’s explicit fight. The revised check verifies each original encounter and its Ledger credit. The saved third-gull case now starts with the two prior life receipts and verifies the automatic reward before reload. The paid-deed fixture searches all sides of Tallyport for a legal plot. The local audit requires the affected fresh professions, saved receipt and paid placement cases. [Second full review](https://github.com/caseyschindler123/Brasswake/actions/runs/48990345190)

The third full run recorded 1,514 browser passes, 24 registered skips and one entrance fixture failure. Its original roof coordinate activated the visible Sunken Sluice label on WebKit. The repaired test uses opaque facade paint clear of labels and HUD controls, checks that movement remains available, and completes all eight native round trips. The new fixture preserved the previous playable package bytes. [Third full review](https://github.com/caseyschindler123/Brasswake/actions/runs/49018222131)

The next two Chromium attempts completed every native entrance assertion slightly beyond the previous overall test deadline. The case now allows six minutes for the full eight-site route. Every individual movement, interaction and return check remains in force. [Fourth full review and retry](https://github.com/caseyschindler123/Brasswake/actions/runs/49031729961)

The fifth full review caught a separate test race. Closing a query prompt resumed nearby monsters, and a real hit changed player health during a theft-blocking check. The revised check keeps the refusal and full selected exchange assertions and accounts for only the observed HP and mana losses from unrelated enemies during the open-world interval. Deliberate theft, foe-state and unobserved damage regressions still fail. The complete affected suite passed locally on all three profiles. [Fifth full review](https://github.com/caseyschindler123/Brasswake/actions/runs/49052393799)

The first approved package reached Pages and passed all five independent expansion checks. Two official hosted checks failed. The nursery fence blocked the Quay Street center lane on the route to the dojo. The saved-slot keyboard action opened the world, while its browser automation timed out waiting for the action to finish. The correction moves the nursery clear of the public road, retains Reid’s physical lesson and the original dojo route, and checks keyboard entry directly against the existing world readiness and save assertions. The original failed results are retained. [Initial publication and hosted checks](https://github.com/caseyschindler123/Brasswake/actions/runs/49079183863/attempts/1)

The first review of that correction recorded 1,499 browser passes, 16 failures across 10 cases and 24 registered skips. The fixture update retained the corrected playable package. It verified real movement edges, chose the intended visible contacts among moving residents, and sampled the same window before and after a resident moved. Both previously failing fresh journeys reached Reid’s lesson and completed Tamsin’s farewell using native controls. [First review of the Quay Street correction](https://github.com/caseyschindler123/Brasswake/actions/runs/49083541252/attempts/1)

The next full review recorded 1,512 browser passes, three failures and 24 skips. In two fresh journeys, Tamsin’s nameplate intercepted the input meant for the nursery. The revised journeys use the nursery’s reachable site and named native action. The Grand Atlas test completed all its checks shortly after its original overall deadline. Only that scenario received a larger overall budget. The native purchase, travel and saved-world checks remain in force. [Subsequent contact and Atlas review](https://github.com/caseyschindler123/Brasswake/actions/runs/49095781164/attempts/1)

Final source `607eee041e0ce737c9fc8abf8f392aaf4132e7b1` passed full verification with 1515 native passes and 24 registered skips. The run verified the archive SHA-256 `35bad7dbe192a642f6ca034988398b8cfb1400679a4aa8f883cea8e6fda50262`. [Final verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49108634546/attempts/1)

The public game reported the expected source and served HTML SHA-256 `b0fde9f80f5047d0a502f6cde5d7d13884278cace6168370d154abf1ac3c7fb5`, independently checked at `2026-12-13T14:46:31.763Z`. All eight standard hosted checks and five public expansion probes passed. Coverage includes offline reopening, both map scales, Four Fords service and NPC routes, the Cinderwick ferry and a native dungeon entrance round trip. [Publication run](https://github.com/caseyschindler123/Brasswake/actions/runs/49123299231/attempts/1)

On a 390×720 emulated phone the one-hour Split Weir trip collected loot from 31 kills, with zero deaths and 25 repeat acquisitions. Two target selections used a fallback. Frame gaps in that run could not be attributed to the game, automation or the shared host. The paired town repeat had no one-second frame gaps. Physical-phone performance remains unmeasured.

The legacy migration work was excluded at Casey’s direction. [Verified release history](../RELEASE_HISTORY.md#world-hunting-and-settlements)
