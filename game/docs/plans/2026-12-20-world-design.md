# Brasswake world design for the combined seasons build

20 December 2026 · Complex · Integrated comparisons · Published 22 December 2026 UTC · [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods)

W3–W7 are in the shared build. After two passes on broken connections, the phone Chromium audit passed all 135 route entries. A separate check passed a failed thaw, retry and household reload. Desktop Chromium at `f883015e` passed the Kell consultation and terrace routes, winter controls, and both equipped actors in sunlight, snow and moonlight. W8 includes [14 career routes](../../test/balance/seasons-coverage.md), [merchant travel](2026-12-21-seasons-matched-xp.md) and [rural wage limits](2026-12-21-rural-wage-overlap.md). W9 closed with the combined publication. See the [shared evidence register](2026-12-20-seasons-and-rebalance.md#evidence-register).

Part of the [combined master plan](2026-12-20-seasons-and-rebalance.md). Follow its [joint milestones, timing and acceptance matrix](2026-12-20-seasons-and-rebalance.md#world-integration-and-joint-acceptance) alongside the detailed requirements here.

**Development started 21 December 2026 UTC.** The [iPhone performance and town release](../RELEASE_HISTORY.md#town-rendering-and-casting-controls) shipped at `35fba632` and passed all eight hosted journeys on publication run 50736046427 attempt 4. The deployment recovery owner cleared the subsequent hold. All builders share verified main `d3a72cc519f8686426fb26cef30fd2bcb0a3b850`. The coordinator owns one combined verification and autonomous publication under the current workflow. Keep the separate paid-art approvals in force.

The planning reference is `80891e88b4bca4631c6791d796ef602805019f17`. Master plan `game/docs/plans/2026-12-20-seasons-and-rebalance.md` at `febb3a5aff77715eecbd757da5bd3c9d0bbc9b0c` on `codex/seasons-economy-plan`. Reconcile newer instructions and both plan revisions at intake. Carry both plans forward together. This chapter adds world scope without removing careers, combat, economy, calendar, animal, fleet or character work. Only the combined coordinator selects and verifies the eventual candidate. No separate world rollout.

**Player promise.** A traveler can follow a mountain stream into the main river, recognize a safe crossing from the water, walk or ride the long way round, take a discovered tunnel, sleep by a fire and fish the next morning. Each route should make geographical sense, cost the right amount of time and remain useful as the light, ice and economy change.

## 1. How to read this plan

- **Decisions** carry Casey’s choices forward. Include automatic swimming, endurance and normal death, mounted crossings, variable flow, shallow streams with fishing pools, two secret catches, a northern watershed, region-specific water reductions, meaningful routes, fixed camps, terrain-scale ranges, small caves, visible forage patches and restrained mushroom effects.
- **Design targets** preserve the last map and the preferred visual studies. Use the counts, courses and distribution as the starting design. Record and justify any necessary relocation, replacement or count change against the final world. Hand-authored bends and functional destinations take precedence over exact pixels from a study.
- **Tuning proposals** include rates beyond the agreed 20–60 second endurance range, yield distributions, mushroom names and numbers, channel widths and presentation budgets. Test them in the combined game. Distinguish an initial value from a player-approved rule in reports. The coordinator can settle routine tuning against the evidence.
- **Outside this scope** are breaking ocean waves, a swimming skill, collision damage and boat repair, stream waterfalls, player-made camps, climbing or stacked elevations, a second magical world, mandatory cave progression and forage growth stages. Do not extrapolate a new quest, crafting, survival or equipment system from a visual example.

### Reference material and limits

In the local visual archive use the landscapes folder for the atlas, river and mountain examples. Its parent holds the early swimming and grove studies. The local handoff includes the interactive **Brasswake-World-Atlas.html**, **World-overview.png**, **Highwatch-watershed.png** and **ways/ways.json**. The route ledger at the end preserves the intent if those files become unavailable. The atlas has the latest roads, streams and northern river. **The original three rivers still use their old lines in that image. Redesign all three.** Use the final water levels below over older surveys. The study uses an isolated rendering of the 2,176 × 3,264 world. Its road graph, water masks and cloned cast checks establish feasibility only.

Use **Four-Fords-light.gif** and **River-phone.gif** for the preferred calm–rapids–calm resolution, **Haverly-join.gif** for merging flow, **Swim-headings.gif** and **swimming.gif** for poses and transitions, **Mountain-regions.png** and **Highwatch-saddle.gif** for terrain and travel, and **Grove-vision.png** or **Grove-vision.webm** for restraint. The walk used a temporarily opened passage. Replace it with real collision and travel. Earlier streaky water, the ruler-straight pass and small peak paintings were rejected. Verify active gameplay separately.

### Shared ownership and dependencies

| One accountable owner per concern | Deliverable to the other owners | Required agreement before integration |
|---|---|---|
| Combined coordinator | Pin revision, assign shared files and merge order, preserve six sprite tasks and every master milestone | One authoritative entry point for shared scene, save, UI and time changes. Resolve conflicting writes before work starts |
| Calendar and persistence | World date, phase, foreground durations, sleep eligibility, transaction, freeze state and save version | Environment, safety, reward and character-effect clocks have explicit rules for menu, pause, skip, background and reload |
| Geography and routes | Stable water and site identities, centerlines, depth, flow, road graph, crossings, mountain footprints and legal banks | Renderer, map, movement, fleet, guide, habitat and recovery sample the same finalized geometry |
| Movement and vessels | Foot, mount, swim and hull movement, hazard drain, shore recovery and collision | Boat, rescue, death, ferry and ice transitions are mutually exclusive and commit once |
| Art and environment | Regional terrain, seasonal masks, water animation, camps, patch silhouettes and subtle visions | Share lighting, visibility, quality controls and cache limits with the seasons work. Coordinate with the sprite owner on existing swim assets |
| Ecology and economy | Cast eligibility, discovery, rare windows, forage sizes, item effects, cave animals, market values and route studies | Same identity and payout for every catch and harvest across inventory, SQL, trade, guides, mastery and saves |
| Existing sprite coordinator | Retain all six assigned fixes exclusively, including free arms, skin, hair, duplicate head and off-hand alignment | Check both bodies and all eight headings during movement transitions, daylight, weather and night. Route shared rig edits through this owner |
| Integration and QA | Exact candidate evidence, failure ledger, visual inspection, long campaigns and hosted probes | One release decision covering all work. No partial world acceptance based on the atlas |

These are responsibilities for the existing coordinator to assign. Existing assignments stay in place. Read [project instructions](../PROJECT_INSTRUCTIONS.md), [architecture](../01_ARCHITECTURE.md), [gameplay](../02_GAMEPLAY.md), [art style](../03_ART_STYLE.md), [character register](../character-assets/README.md) and [workflow](../05_CODING_WORKFLOW.md) at the pinned revision. Respect image generation approvals and generated-file ownership.

## 2. Establish one geography before adding seasonal behavior

### Inspect and measure first

1. Reproduce the current seed and generation order. Trace `world_atlas.js`, `geography.js`, `scene_b.js`, `scene_world.js`, `water_depth.js`, `river_surface.js` and `boat_routes.js` under `game/src`. Cache a baseline report of every named water, protected tile, bridge, ferry, harbor, usable berth, building door, home approach, boss and story site, teaching specimen, cast target, road end, spawn dependency where present. Include legacy saves and all supported seeds or layouts.
2. Assign durable identities to surveyed waters, pools, reaches, crossing decks, camps, cave ends, harvest nodes and destination entrances. Coordinates may move. Avoid making a tile index, translated label or flood-filled area the sole saved identity. Keep unrelated procedural placement stable by separating random draws or authoring deterministic records.
3. Author a directed drainage network. Each reach needs a source, receiver, ordered points, width and current profiles, shallow or deep sections, hazards, crossing exceptions, navigation limits, habitat and freeze policy. Derive bank footprints and a compact lookup for nearby segments. In a tight bend, preserve along-channel continuity instead of snapping to an adjacent meander. Keep connected systems distinct for fishing and discovery.
4. Use relative drainage heights at sources, junctions, lake outlets and coast sinks. Existing terrain lacks a continuous elevation model. A small authored ordering plus local terrain checks is sufficient. Require a lower downstream rank on each flowing connection, a common level within a standing lake and no closed flow loops. Check ridges visually and with masks. Reject water cutting a divide without a real valley, flowing inland from a beach or crossing solid homes.
5. Reserve required ports, towns, protected interiors, approaches, existing named destinations and story routes. Compose water and ranges together, then route roads, crossings and camp clearings, then populate details, seasonal states and encounters. Validate the **final** masks after decoration. A road painter must never fill a working river, a tree must never close a pass, and a bank overlay must never grant water access by itself.
6. Expose the same physical facts to world, chart, minimap, autowalk, mounted routing, hull clearance, targeting, fishing, ice, NPCs, drops and corpse placement. Keep surface and underlying water separate at decks. A character standing on a deck stays dry while the channel below remains available where clearance allows. Keep legacy flags only as projections of these facts.

### Northern drainage and existing rivers

- **Highwatch** is the highest, most extensive range. Collect multiple headwater streams through four mountain lakes, with tributaries joining a large river through valleys between Highwatch, Aldermoot and Kell. It runs generally south into the **north shore of Central Lake**. Grow from visibly shallow upper reaches into the broadest freshwater mouth. Retain riverboat access through most of the course and show a clear shallow limit with turning room before the sources.
- The atlas trunk runs approximately from (1355, 351) to (1163, 1389). Two branches connect on the upper course. Treat world coordinates as guidance. Design the mouth wider than the existing roughly 9–11 tile channels. Try a gradual expansion to 16–20 tiles in suitable terrain, subject to the lowest-endurance crossing test, fishing, mobile view and navigability. Preserve the four lake contacts, three road crossings and one camp footbridge.
- **Kell** runs northeast from the lake toward the coast. Break up abrupt changes around the roughly 160-tile straight, leave room for long open stretches and sweep round slate shoulders. **Haverly** runs southeast through dry country. Give its lower valley broad meanders with short rocky constrictions. **Four Fords** flows southwest and then south through Tallyport. Use gentler lowland arcs and wider bends where markets, shores and approaches leave room.
- Confirm each direction against actual waypoint order and boat drift. Resolve conflicting habitat labels such as “Inflow” without reversing flow or breaking identifiers. Preserve Central Lake as the receiving basin for the northern river and the origin of the three existing outgoing channels.
- Set bends with long tangents, varied radii and asymmetric banks. Straight runs belong where terrain constrains them. Avoid repetitive sine waves, sharp elbows, parallel banks at constant distance and uniformly rounded corners. Fit smoothed lines back to legal terrain and check full swept widths. Keep inside banks shallow where appropriate and show outside-bank erosion. At confluences turn tributaries with the receiving current. At a lake, broaden and dissipate the tongue of moving water into the basin.
- Trace from every source to a receiver, through every connected outlet to its terminal water. Check center and both banks through bends, joints, rapids, bridges and mouths. Verify both boat directions with full hull footprints and real turning radius. Revisit every dock, school, ferry, cast position and route affected by reshaping old channels.

### Streams, ponds and lakes

Use **45** authored streams as the reference, including nine long runs of about 257–400 tiles. The final route study contains 26 short and 10 medium runs. Allow short local branches. Favor upland springs, wooded gullies, lake outlets and merging tributaries. End at the first plausible receiver and remove any tail along the coast. Ensure each stream has a coherent source and flow even when it joins another stream. A dry wash can be illustrated in arid country without creating permanent freshwater.

Ordinary streams are **1–3 tiles wide**, visibly flowing and runnable in either direction. Horses cross without dismounting. Give small contact splashes. Exclude all hulls and cargo routes. Widen selected natural hollows into quiet fishable pools with clear standing banks. Keep the runnable line around deeper pocket water. Treat a genuinely deep pocket by depth if present. Avoid turning every stream tile into a fishing destination. Keep flow visible through inlets and outlets, weakening toward the quiet bank.

| Region | Baseline water | Atlas target | What to preserve and what to remove |
|---|---:|---:|---|
| Tallyport | 11.6% | 8.9% | Coastal harbor access, estuary and sea routes. Thin inland speckling |
| Brackwater | 24.7% | 24.9% | Marsh channels, low wet islands and connected wetlands. Protect its contrast with dry regions |
| Haverly | 13.7% | 9.9% | Strongest desert concentration. Keep the principal river, scarce credible waterholes and dry sandstone interiors |
| Four Fords | 25.0% | 23.7% | Central Lake influence, floodplain and farm access. Remove distracting isolated pockets |
| Cinderwick | 0.1% | 0.2% | Volcanic landscape, exceptional freshwater. Keep lava out of every swim, freeze and fish query |
| Kell | 25.9% | 16.6% | Concentrate drainage in slate valleys and connected channels. Thin scattered standing water |
| Highwatch | 20.6% | 10.0% | Keep headwater lakes and mountain drainage. Open broad expanses of rock, snow and pass terrain |
| Aldermoot | 24.6% | 13.1% | Wooded valleys and selective tarns. Thin isolated pools throughout |

Measure freshwater tiles against regional land footprints including inland water and excluding ocean and lava. The atlas removed **4,186 of 5,878 isolated patches** in the studied population. This supersedes 3,390. Do not delete an arbitrary equivalent count. Recalculate shares after widening, old-river shaping, stream edits and habitat repairs. Report counts, area, contiguous sizes, reachable banks and distribution in the driest and wettest subregions separately. Protect named, inhabited, tutorial, quest and functionally unique water first.

## 3. Flow, boats and rendering

### Shared physical current

At the study revision the riverboat has river speed 3.8, sea speed 3.4 and unpowered drift 0.42 tiles per second. `scene_personal_boats.js` applies drift when stopped under appropriate input and focus conditions. `RiverSurface` currently draws local details. Move toward one sampled vector in world units per second used for active steering, idle drift, swimming, visible advection and debris. Apply current once per step. Sample independently of camera, visual quality and frame rate.

| Prototype reach | Flow | Against current | With current | Idle, unanchored |
|---|---:|---:|---:|---:|
| Still reference at river rowing speed | 0 | 3.80 | 3.80 | 0 |
| Slow bend | 0.20 | 3.60 | 4.00 | 0.20 |
| Ordinary | 0.42 | 3.38 | 4.22 | 0.42 |
| Fast | 0.75 | 3.05 | 4.55 | 0.75 |
| Rapids | 1.80 | 2.00 | 5.60 | 1.80 |

The straight-line reference uses a 3.8 riverboat, normalized input and no obstacles. Retain existing hull-specific rules elsewhere. Keep the appropriate lake and sea speed on still water. Preserve anchoring, legal mooring, grounded recovery, boarding and unloading. No damage or repair loop.

- Blend direction along the tangent and speed over a stretch of water. Narrow rocky reaches accelerate. Broader reaches decelerate. Make a lateral crossing drift downstream and allow steering into the flow. Integrate with bounded travel substeps so a fast hull cannot jump a bank, blocker or landing. Preserve legal backing out and hull orientation. An anchored boat remains still with water moving beneath.
- Plot river journeys with steering correction for crosscurrent, recalculation following displacement, bounded arrival tolerances and real upstream costs. Prevent endless overshoot at bends. Drift only while simulation is running and inputs permit. Keep locked casts, docking interactions, pauses and hidden tabs safe. Validate other hull classes, cargo, charter schedules, ferry movement and existing sea restrictions separately.
- Test straight cases above over measured foreground time at multiple frame rates. Compare tracked drift and debris heading, direction at both sides of each bend, cross-stream displacement, resistance through rapids, anchoring at each speed, course correction, long upstream return, narrow bridge clearance and recovery at a bank. Report actual round-trip times and effect on trade before tuning prices.

### What water should look like

Use coherent moving surface texture and irregular ripples. The earlier Kell study resembled rain from flickering white reflections and long independent streaks. Suppress those cues. Keep weather rain visually separable. Show calmer edges, broken foam, occasional leaves or twigs, subtle eddies around rock and a split wake behind bridge supports. Keep shoreline detail stable as the camera moves.

Build an uninterrupted example in each direction through **calm → accelerating riffles → whitewater → dispersing foam → calm**. Begin turbulence upstream of the narrowest point and trail it downstream. Transition across connected water even where navigation or fishing identifiers change. Blend into pools and the lake gradually. Never draw a fast opaque ribbon past an adjoining body of water. Still basins have local surface motion with no global downstream pull. Ocean swimming is in scope. Breaking surf is deferred.

- Start with a small shared atlas of three reusable texture tiles, visible masks, roughly 1/3.5 linear resolution for moving detail and about 12 animation updates per second. Preserve full-resolution shorelines, actors, deck edges, targets and interface. Keep phase anchored in world space. Interpolate direction without rotating a rectangular patch against its neighbor.
- Reuse buffers, cull off-screen sections and invalidate local masks on ice, bridge or terrain changes. Bound cache bytes and eviction. Avoid full-screen frame caches, per-frame global scans, unbounded particles and repeated mask allocation on camera steps. Degrade foam density and secondary motion first. Retain readable current direction, hazards and identical physics on reduced motion and low quality.
- The 390 × 720 desktop Chromium study at DPR 1 measured roughly 3.4 ms median for the warm lighter water layer. The detailed prototype took about 45 ms and caching a whole view consumed roughly 15 MiB. These are different experiments and exclude parts of the final frame. They establish a direction only. Measure cold entry, steady movement, p50/p95/p99 frame time, dropped frames, memory growth, cache churn, input latency and sustained thermal behavior against the **verified performance release** on matching scenarios. Compare open ground with the widest river, rapids, confluence, boat, snowfall, night lights and visions together. Capture WebKit and physical iPhone evidence where available. State device and remaining limits explicitly. Do not claim measured iPhone performance from emulation.

## 4. Walking, riding, swimming and recovery

### Player rules

No trainable swimming skill, unlock, mode button or repeated confirmation. Resolve contact from the feet and the legal path, including diagonals. Movement input stays consistent across boundaries. A person walking into deep water automatically swims and walks on reaching land. An automatic land destination should prefer a dry route, bridge or ferry over an unexpected dangerous swim. Support deliberate entry without sending a distant land click through deep water by default.

| Surface | On foot | Mounted | Hull or interaction |
|---|---|---|---|
| Dry ground, deck, legal stable ice | Normal supported travel | Normal where allowed | Preserve clearance below a bridge and seasonal ice mask |
| Wadeable edge, ford or ordinary stream | Cross without swim drain, runnable stream | Stay mounted | No stream navigation or blanket casts |
| Ordinary deep river away from a mouth | Swim with the flow | Wade anywhere, no gallop, start at half walk speed, no swim charge | Eligible riverboats use current |
| Rapids or deep river mouth | Swim with strong current or dispersing mouth flow | No mounted entry. Stop at the last legal footing, allow ordinary dismount and entry on foot | Keep approved channel navigable |
| Deep lake and ocean | Swim | Automatically dismount and swim when entering | Preserve boat rights, ocean limits and legal boarding |
| Solid obstruction, lava or closed story boundary | Preserve existing restriction | Same | No bypass through a water flag |

The exact refusal behavior at dangerous river segments is the recommended interpretation of the horse exception. Ensure a rider cannot get trapped midway if a hazard boundary is reached diagonally. Dismount exactly once, retain ownership, saddle and inventory, and allow ordinary remount or summon on shore. Keep companions and followers recoverable. Do not convert a mount to a swimming actor. Wading should visibly disturb the water.

1. Reuse the rescue swim poses, **eight headings and four frames per heading**. Check both bodies, supported armor variants, fallback, head, hair, skin, hidden held gear, waterline, shadows, idle treading and transition back to equipment. Preserve rescue scripting and the six sprite fixes. Inspect the register before any human, wearable or mount work.
2. Feed held controls, touch, keyboard, gamepad where supported, tap paths and manual overrides through the same resolved movement. Keep ship, ferry, rescue, forced travel, interior, death and swim states mutually exclusive. No oscillation at a diagonal bank. Stop shore drain at the actual transition, including within a simulation step. Preserve boats as the safer route for distance and cargo. Jumping overboard as a new action was only floated as an idea and is unnecessary for the agreed automatic entry.
3. Fishing is restricted to legal land or boat positions, with standing ice handled by the master plan’s designated hole interaction. No casts, catches, harvesting, camp sleep or crafting from a swim pose. Keep pending transaction rules authoritative. Avoid free attacks or an invulnerability exploit by crossing a bank. Prefer disabling active fighting while swimming, preserve existing pursuit and incoming danger semantics, and test re-entry, escape and cast interruption with the combat owner.
4. Separate visuals from simulation. Use current plus self-propelled motion before collision. Do not reduce the current for armor. A 1.5 swimmer cannot beat a 1.8 rapid head-on. Provide readable warning water, lateral escape and an accessible bank downstream. Check narrow shores for snagging, indefinite pinning and inability to exit. No forced teleport or special rescue reward for swimming too far.

### Endurance and drowning

**Agreed rule.** Full stamina gives 20–60 seconds of active swimming based on maximum stamina. Spending stamina on land reduces remaining swim time. Once exhausted, HP drains. Armor follows the movement rule once. There is no additional armor drain multiplier.

- Read `Progression.maxStamina`, currently rounded Dexterity plus equipped endurance. Before choosing endpoints measure legal starter, median and endgame builds across the master rebalance. Start with a clamped linear interpolation between a low and a high representative maximum. Record both chosen anchors. At maximum M and full duration T, drain M/T per active second. Starting at fraction f gives f × T. Clamp at both ends. Re-evaluate if equipment changes without refilling either pool.
- Proposed swim speed is 1.5 tiles/s times `ActorRig.armorRunScale`. Unarmored, robe and tunic give 1.50, leather or studded 1.395, chain 1.275 and plate or knight 1.095. Use the actual outfit helper, including aliases. Other equipment does not add another speed penalty. A still 11-tile crossing takes about 7.3–10.0 s. A 20-tile crossing in plate takes about 18.3 s before drift and bank geometry. Measure it in the real widened river and keep bridges useful.
- Initial tuning for idle treading is half drain. Intent against an obstacle counts as effort. Suppress passive stamina restoration during swimming, including combat regeneration. Resume normal recovery on safe ground. Start a clear non-flashing warning near 25% and show a distinct exhausted state. Use text or shape as well as color. Show actual loss in the existing HUD.
- Start HP loss at **10% of maximum HP per second** once empty, about ten seconds from full health. At half health expect about five seconds. Fractional accounting must preserve leftover time when a tick crosses exhaustion. Prevent rounding exploits and double application. Test zero stamina on entry, fractional final HP, low frame rate, lost input, menu, foreground pause, app suspend, reload, shore arrival and death on the same tick. Charge only active danger time. Never apply wall-clock catch-up.
- At zero HP reuse the normal death, equipment protection, insurance, blessing, regional healer resurrection, existing ten-minute player-body window and replacement on subsequent death. No added penalty. Move the **body and its recoverable contents** to the nearest accessible stable bank. Order candidate banks deterministically by distance, then legal access and a stable tie-break. Check a dry recovery route from the healer or reachable ferry network, actual interaction footprint and season-safe stand. Exclude unreachable islands, cliff tops, sealed areas, lava, temporary ice and occupied tiles. Fall back to the nearest verified recoverable coast if local candidates fail. Keep any existing recovery indicator accurate. Prove recovery without another swim, including open sea, rapids, cave water, winter, two deaths and save/reload.

## 5. Fish, seasonal water and access

### Preserve the fishery while removing water

The first removal sample found shore casting possible at **2,213 of 3,401** candidate patches. Repeat this audit against the final set before estimating lost access. The latest cloned map simulation retained **73 existing marked cast pairs and 27 candidate streamside pairs** with tested footing, target, water identity and habitat when streams have their own classification. The simulation did not prove species coverage, schools, economic capacity or full traversal.

1. Census pre-change and final shore stands, cast footprint, legal reachable banks, pier and boat casts, habitat, depth, eligible species, school supply and travel time by region, phase, season and skill. Include unmarked everyday sites. Audit `BoatRoutes.fishableWater`, `fishing_habitats.js`, `fishing_cast.js`, `fishing_catalog.js`, `fishing_schools.js`, `fishing_records.js`, `world_expansion_fishing.js` and `legacy_fishing_water.js`. Check actual targeting and landing in the client.
2. Retain named waters, lesson casts, quest catches, legendary opportunities, charters, discoveries, records, previously spent casts and mastery paths. Where geography removes a functional ground, author an ecological replacement and durable remap before retiring it. Never multiply school stock by splitting a pond, reset effort through migration or lose earned records by merging bodies. Match ordinary opportunity within reasonable travel costs and compare new, rural and boat-owning careers.
3. Give a stream and each pocket pool explicit identity independent of water flood fill. Avoid joining the lake and its tributaries into one enormous school. Preserve legal stands for the 27 reference candidates or document functionally equivalent replacements. Give some pools rare fish and enough ordinary appeal to make exploring rewarding. A shallow crossing must never admit a vessel simply because a neighboring pool is fishable.
4. **Exactly two unique stream fish.** Reuse the two privately selected, distinct pool assignments. One exclusive fish is available in its own pool only by day, the other in its own pool only by night. Use the shared phase predicates, with explicit twilight boundary tests. No rotating locations, pooled regional fallback, substitution in migrations, global rare table, merchant source or unrelated guide hint. Keep them out of mandatory progression. Preserve the surprise in maps, guides, public fixtures, screenshots, logs, guides to depletion alternatives and reports. Use opaque test identities. Verify positive eligibility in each correct window and negatives everywhere else, including the other pool, adjacent water, wrong phase, ordinary rare rolls and unrelated channels. Privately check actual successful landings. Recheck after any geography adjustment.
5. Replace the old six-minute eligibility loop only through the master calendar work. Use ordinary bite weights from that plan, dawn and dusk peaks, migration events, playable recovery, daily exceptions and tackle caps once. Sample eligibility at a single defined cast commitment and preserve pending outcomes through phase transitions. Distinguish eligible rolls, successful bites, landed catches and realized sales. Test seasonal Frost Salmon, Ice Smelt, herring and nocturnal catches without revealing or displacing the two stream secrets.
6. Use one freeze state for rendering, footing, boats, chart, auger holes, targeting and recovery. Keep river current, through channels, ferry routes, working ports and designated southern waters open. Check every newly retained lake against freeze eligibility. Keep the two special windows obtainable. Reconcile stored boats, crew, cargo, characters, mounts, bodies and pending hooks at thaw, freeze, wake, switch and load. Prefer safe local deferral or the master plan’s verified berth recovery. Preserve ownership, hull condition, cargo, balances and markers exactly once.

## 6. Routes, bridges and fixed camps

### Design each journey from its destination

The current `worldRoad` search uses four directions, which explains long runs interrupted by right angles. Keep structured town streets where they suit the settlement. Rework the entire countryside. Give every road or trail a reason, a starting connection and a reachable endpoint. A line that stops in scenery fails unless a recognizable destination is there.

- Build from the nine intertown corridors, eight landing approaches serving four ferry links, 56 household approaches, 22 well, shrine and watchtower visits, and 40 campsite connectors. The 135 entries below are route records, so shared trunks may carry multiple journeys. Avoid parallel duplicates. Retain realistic empty wilderness. For every later branch, record the resident, practical use, viewpoint, pass or discovery it serves.
- Link gates and working landings with broad worn trade roads. Give farm lanes softer shoulders, visible wagon wear and bends along field boundaries. Branch narrow paths to homes, wells and fire clearings. Let isolated tracks fade at the verges but retain a legible tread. Route mountain travel through valleys, contour bends, uneven saddles and believable switchbacks. Respect doors, pasture fences, sight lines, shore drops and sight of the destination on arrival.
- Select corridors using terrain costs, diagonal movement, a turn cost, existing-trunk preference and protected-geometry constraints. Smooth long spans, then fit to legal space and validate again. Keep an occasional straight where the ground supports it. Avoid geometric zigzags, repeated waves, 90-degree elbows in open country, diagonal corner cutting and identical road widths. Taper junctions into the dominant path and vary surface wear at gameplay scale.
- Land ferries at the real embarked and disembarked tiles for Tallyport–Brackwater, Brackwater–Haverly, Four Fords–Cinderwick and Cinderwick–Aldermoot. Preserve travel fees, requirements, signs and return access. Include both walking links and actual ferry service in connectivity checks. Do not infer an unbroken dry link across sea.
- Preserve existing large bridges and add suitable spans as geometry moves. The atlas marks stream plank bridges on routes 2, 4, 18 and 19, shallow fords on 21, 54, 61 and 91, plus northern river road crossings on 8 and twice on 9, with a footbridge on 120. Refit after widening. Approach generally square to flowing water where sensible without forcing the whole approach onto a grid. Align deck ends, supports, rail collision, actors, shadows and the water underneath. Small stream bridges are deliberately simpler than river spans.
- Prove the whole usable width, corners, collision radius and approach to the actual interaction point. The atlas checked a connected graph and sampled centerlines. It did not prove every character, horse, cart where supported, NPC, camera or hull could traverse the rendered path. Re-run after final decor, freeze and seasonal swaps. For every failure record the route ID and broken segment. Verify out-and-back travel, map display, route selection and an unobstructed legal stop.

### Forty fixed traveler camps

Retain nine existing safe fires and add about 31 to target **40 total**. Plan 12 roadside, six riverside, six lakeside, six streamside, five mountain and five remote wilderness sites. Space by actual travel time and safe access. Leave remote stretches without convenient services. Vary a fire ring, log, bedroll, tent or occasional traveler within existing systems. Leave hostile wilderness camps distinct. No bedroll placement, personal campsite inventory, portable shelter or new merchant requirement.

**Rest** keeps the existing half-max-HP heal, 120-second cooldown, health checks and pursuit lock. **Sleep until morning** and **Sleep until evening** call the shared clock at a fixed safe camp. Map these two buttons to the master morning and evening boundaries, preferably next dawn and dusk. Use the next occurrence, show exact wake time, date, weather or season change, missed events and next eligibility. Keep other supported sleep destinations and choices from the master plan. A full-health character can still sleep if eligible. Healing and skipping time remain independent.

- Apply the master world’s single voluntary sleep per absolute departure day and recovery of at least the greater of 45 genuinely played minutes or minutes skipped. First sleep is available immediately under the master rules. One debt across camps, other lodging and character slots in that world. No second sleep via a different fire, switch or reload. Never spend the allowance for cancellation or failed save.
- The reference calendar is 90 visible foreground minutes per day, ten days per season and four seasons per year. Menus advance calendar time. Pause, background, stale ownership, loading and closed-app time follow the master freeze rules. Keep danger simulation, paid labor, crop maturation, contract advancement, resource recovery and effect duration separately defined.
- Reject sleep during pursuit, combat, pending SQL, task, vessel, unsupported terrain or unresolved transactions. Revalidate after open and before commit. Execute seasonal events chronologically, including freeze and thaw, moving wildlife and fish windows. No automatic wages, sales, crop growth, stock refill, school replenishment, patch respawn, cooldown farming, effect renewal or contract credit from skipped time. Preserve ordinary rest if sleep is unavailable.
- Test full health, depleted health, cooldown, pursuit, exact dawn, exact dusk, midnight, last day of winter, overlapping event, changed phase while reading, next-day debt, two slots, another world, failure rollback and safe return to the same clearing. Reject placements threatened by routine ice or blocked by seasonal scenery.

## 7. Mountains and cave exploration

**Option A is settled.** Keep the existing ground plane. Create height through scale, connected mass, vegetation, occlusion and routes around and through the rock. A person standing at a mountain should see its local shoulder, slope and rock texture. Use whole-range paintings on the chart where appropriate. Avoid a series of little summit icons beside the player or endless cliff walls.

At the study revision there were 1,065 contiguous rocky areas, 433 large range placements, 5,003 individual peaks and ridges and 723 cliff props. About 175 areas over 500 tiles accounted for roughly two thirds of rocky terrain. Recount on the development base. Classify **all** areas and review all major formations. Small areas become boulders, knolls and outcrops. Medium ones become wooded flanks and broken ridges. Concentrate visible summits, stepped shoulders, folds, scree, saddles, valleys, passes and caves in large connected masses.

| Region | Silhouette and ground-level treatment |
|---|---|
| Highwatch | Tallest and most extensive alpine granite ranges, staggered crests, snow pockets, headwater valleys, exposed upper slopes and the most passes |
| Kell | Dark fractured slate, tilted shelves, broken talus fans, fissures, mineral seams and recessed cave mouths. Alternate steep faces with sloping ground |
| Aldermoot | Rounded wooded shoulders, pale marble breaks, forested valleys and sparse quarry faces transitioning toward Highwatch |
| Haverly | Warm sandstone, broad eroded mesas, rounded desert slopes, dry channels, ledges, ravines and restrained arches |
| Four Fords | Low grassy folds, limestone outcrops and soft foothills with occasional river cuts, open sight lines over farmland |
| Tallyport | Weathered limestone headlands, sea shelves and selective coastal bluffs, with readable beach and harbor access |
| Brackwater | Very little vertical relief. Mossy outcrops, low rocky islands and vegetated transitions into marsh |
| Cinderwick | Asymmetric basalt ridges, volcanic cones, fractured black slopes and caldera edges. Break repeated walls and keep lava distinct |

- Blend rock into soil, scree, trees, grass and broken stone. Vary erosion, slope length, shade direction consistent with lighting, interrupted ledges and shoulder spacing. Use cliffs selectively at steep drops, canyon cuts and entrances. A summit can extend offscreen. Keep feet, exits, hazards and approach silhouettes readable. Avoid identical clear cuts, ruler-straight pass edges, mirrored slopes or tiled gray underlay showing through.
- Use the revised Highwatch saddle as the moving reference. Widen and pinch unevenly, offset opposing faces, round a blind shoulder into a lake or valley reveal and include a quiet stretch before the next turn. A player must be able to walk it in both directions on the final map without debug clearance. Check camera edges, overhead ordering and foreground occlusion on foot and horseback. Capture the entire traversal as motion.
- Blend seasonal snow, shadows, vegetation and melt by exposure and regional climate. Do not bury an entrance or cross the playable lane with collision-free painted rock. Inspect every region at actual scale and compare world silhouettes, local close-ups, daylight, dusk, night and adverse weather.

### Small optional interiors

Create a mix of **two-ended shortcuts** and **exploration-only pockets**. Use a simple entrance, short playable passage or chamber, return anchor and a readable exit. No level, formal quest, mandatory boss, seal, climbing, mushroom or dungeon completion requirement. Let some caves be quiet. A grotto can offer fungi, a den can support unusual taming, and a passage can reward learning the terrain simply by shortening a journey.

1. Author entrance and exit pairs, regional style, legal spawn pads, safe return and discovery identity. Preserve existing dungeon entrances and saves. Make discovery possible by sight. Prefer revealing optional cave icons after discovery. Do not route every public road directly to secrets.
2. Measure outside travel against the tunnel in both directions. Keep the surface alternative usable. Check that shortcuts avoid bypassing mandatory story, region, ferry or paid gates. Verify entering at either end, reversing partway, loading inside, death, companion following, mount restrictions and full inventory.
3. Use the existing ecology and taming catalogue first. Horseshoe bats, olms, cave crickets and cave moles are candidates, subject to existing availability and skill rules. Place rare tameables in some dens and consumable mushroom patches in some grottoes. Keep ordinary taming, food, roster, spawn, replacement and reward rules. Respect nocturnal species and the master plan’s cave exceptions. Preserve a tame in progress through a phase change. Avoid adding a second creature progression or a mandatory collection.

## 8. Wild foraging and mushroom effects

### Kell and the Crystal Archive

**Design decision, 20 December.** Make Kell the psychedelic capital of Brasswake. Grow several varieties here more frequently while keeping them discoverable elsewhere. Give the town an expert, a distinctive evening life and a tradition of recording visions. Preserve the giant mushroom and pale birch landscape, slate, mineral seams, crystal cutters, existing lessons and the rescue in the workings. Keep the giant scenic caps distinct from collectible clusters at their feet.

**Arrival and evening.** A traveler sees patterned shawls and murals on the climb from the lower court to the archive terrace. At dusk, violet and amber light from cut-crystal lamps falls across the steps. Residents bring out cushions and instruments, play music and compare sketches and stories. Shelter the gathering in poor weather. Use the shared local phase, weather and lighting rules. Leave clear routes to doors, benches, services and the incline. Restore the correct scene after sleep, re-entry or a phase change without duplicating props or people.

**Voices.** Write relaxed, curious locals with individual trades and opinions. A weaver works images from neighbors’ visions into cloth. A cutter says a vision taught him to find a flaw in stone. His apprentice credits the new glasses. Give existing speakers situational lines without displacing lessons, active quests or service prompts. Let the recurring question be whether two independent descriptions of the same vision belong in the archive. A visitor can enjoy the community without taking anything.

**Nell Vesper, archive mycologist.** Give Nell a recognizable station on the archive terrace and a reliable way to consult her in short sessions at any hour. Offer a free conversation, identification of a carried specimen and a look at local accounts. For identification show the eligible samples, verify current inventory, then add a sketch, effect, duration, restrictions and a short account to the matching Herbalist’s Atlas entry. Respect existing book ownership and discovery rules. Preserve knowledge gained before buying the Atlas. Examination leaves the item intact and separate from Study or Use. Unknown specimens, a full bag, changing characters and interrupted saves must never spend or duplicate items, XP, gold or permanent mastery.

**A recurring image.** Let Nell compare an optional account of a vision the character has experienced with an earlier archive entry. For example, she might ask, “You saw the white stag too? Interesting. Did yours have a bell?” Repeat the motif in a local textile or mural and in a corresponding vision elsewhere in the world. Use authored dialogue choices. Keep the account with the correct character through reload. Offer the same narrative cues through text with reduced effects. Keep visions decorative, with no false targets, mandatory quest, extra payout or hidden encounter guidance.

**Distribution.** Begin with Dreamveil, Ghostcap, Starspore and Dragon’s Eye. Place them across Kell’s suitable sheltered groves, damp woodland and cave pockets, with viable habitats for each outside Kell. Preserve Liberty Cap’s established range and Wavy Cap’s Aldermoot source and unlock. Keep town streets and protected interiors clear of wild nodes. Favor encounter frequency, leaving the yield bands below unchanged. Start near twice the encounter rate per comparable eligible search hour in Kell. Treat that ratio as a tuning trial. Apply regional weighting once when a legitimate patch spawns, preserving the resulting species, size and depletion across sleep, retries and reload. Respect winter scarcity outdoors and report cave supply separately.

**Verification.** Compare each species inside and outside Kell at matched rank, access, season and effort. Record qualifying sites, successful finds, time to first find, repeat supply, patch sizes, travel to buyer, stock, realized net and effect uptime. Check ordinary forage and beginner routes for displacement. Compare stealth, mana and XP with and without effects, including the expert mage comparison. Tune frequency or demand if the supply undermines career parity or makes a dose essential. Verify all four varieties remain obtainable elsewhere. Exercise first and repeated consultations with and without the book, a real harvest, leaving Kell, the recurring image, returning to Nell, effect expiry and save recovery. Include the gathering in combined lighting, crowd, input and performance checks.

### Patches for all wild forage

Apply to wild forageable field plants, herbs, berries, roots and fungi, including caves. Cultivated crops, one-off scripted items and other resource systems retain their own rules. The study baseline usually gave one specimen and ordinary nodes recovered after about six active minutes. Keep this as a comparison, then retune supply under the master economy. A patch’s **small, medium or large** size is rolled once on spawn, persists until harvest and rolls anew only on legitimate replenishment. No growth stages. Show a few distinct plants, a noticeable cluster or a dense spread. Keep the same reliable interaction anchor and legible silhouette under snow, moonlight and glow.

| Initial specimen count on success | Small | Medium | Large |
|---|---:|---:|---:|
| Common | 5–8 | 9–14 | 15–20 |
| Uncommon | 3–5 | 6–9 | 10–15 |
| Rare | 2–3 | 4–6 | 7–10 |
| Legendary | 1 | 2 | 3 |
| Psychedelic consumable | 1–2 | 3–4 | 5–6 |

This is the **revised** table. The original 5–20 per psychedelic find would grant up to twenty hours of Liberty Cap coverage. Preserve regular opportunities to actually use consumables without making a single large find supply an entire career. Handle Wavy Cap as a special mastery specimen. Keep its existing scarcity and one-time unlock. Start the common size mix at 40/40/20 percent and rare at 70/25/5. Tune intermediate bands and consumable frequency using actual search time, repeat use and sale value. Keep winter outdoor availability sparse, initially around a quarter of summer opportunities in cold regions, and measure cave supply separately.

- Store size with node identity and spawn generation or derive it from stable persisted inputs. Prevent rerolls by reopening the prompt, crossing a scene boundary, changing character, sleeping, reloading or retrying a failed query. No free inventory from migrating old depleted nodes. Keep teaching specimens, guaranteed encounters and poisonous or skill-gated resources valid.
- Use Foraging rank and SQL quality to place yield inside the chosen inclusive band. One successful query collects the patch once. Grant XP, skill progress and completion once per patch. Show quantity, weight and value before irreversible handling where appropriate. Check total capacity before consuming the node. Prefer an atomic all-or-nothing harvest with clear feedback and retry if full. Persist goods, discovery, study state, reward and depletion together.
- Trace `outdoor_ecology.js`, item mass, specimen storage, bag actions, botanical guide, illustrations, collection objectives, processing, seeds, recipes, buyers, household stock and orders. Verify that “collect specimens” counts units while “discover plants” or “complete gathers” uses identities or actions. Rebalance 4g ceiling and demand with the economy owner. Track processed sales, spoilage if applicable, transport, market saturation, resale and use versus hoarding. Test repeat loops across cold seasons, slot changes and shortcuts.

### One effect at a time

Use the familiar bag and Study actions. Enforce one active psychedelic effect per character. Recommended behavior is to show time remaining and reject another use without consuming a specimen, refreshing the duration or stacking bonuses. Revalidate on commitment, including duplicate taps and SQL completion. Cancel cleanly. Tie the visuals to precisely the same active interval as the benefit. Use eligible foreground duration, pause offline and do not translate sleep jumps into elapsed benefit or fresh doses. Record the clock policy in the combined timing table.

| Item | Study baseline or role | Starting design for the combined build |
|---|---|---|
| Liberty Cap | Existing +2.5% study XP for five minutes | +10% eligible XP for 60 played minutes with the same duration of visuals |
| Wavy Cap | Existing one-time Fishing cap 100 → 105 | Preserve mastery exactly. Only the accompanying vision is temporary, proposed 30 minutes |
| Dreamveil | Proposed violet translucent cave fungus | Highlight nearby existing forageable plants and fungi for 30 minutes |
| Ghostcap | Proposed pale blue cave fungus | Improve existing stealth for 30 minutes through its normal checks |
| Starspore | Proposed dark cap with pale speckles | Reveal nearby existing animal traces for 30 minutes without tracking secret locations globally |
| Dragon’s Eye | Proposed deep red cap with amber rings | Improve mana recovery for 30 minutes using bounded existing recovery rules |

- Preserve Liberty Cap’s existing outdoor habitats and Wavy Cap’s Aldermoot source. The four proposed cave varieties use simple existing mechanics. Prefer localized decorative traces tied to nearby real animals over a new tracking simulation. Check actual stealth and mana hooks. If baseline recovery is zero, a pure multiplier has no effect. Measure a bounded meaningful gain without bypassing the mage economy.
- Preserve Wavy Cap’s eligible same-world, same-actor rare catch, level and unlocked cap of at least 55, Fishing rank at least 100 and cap exactly 100, unused first tier, correct specimen, SQL grade and one successful mastery transaction. Never revoke a permanent unlock when the temporary vision ends. Once a vision expires the permanent mastery must never block future mushrooms.
- Keep the existing **12.5% combined eligible XP ceiling** as the starting constraint. Trace `advancement_rewards.js`, other study sources, equipment, rest, SQL help, rounding and actual grants. Keep ordinary bookshelf study distinct from the larger Liberty Cap dose. Respect active study conflicts, show effective gain at the cap and update Reid’s old five-minute prompt, bag text, timers, guide, expiry and tutorials. Preserve legitimate legacy study remainders without silently converting them into hour-long boosts.
- Visuals are real but restrained. Soft local color shifts, small halos, drifting spores, plant glints and an occasional peripheral apparition can reveal something normally unseen. Vary the motif by mushroom. A hallucination has no collision, target, reward, NPC dialogue, alternate world, required quest or new enemy. No spinning, camera shake, zoom, blur, sustained distortion, deceptive danger telegraphs or control changes. Keep HUD, dialogue, menu, SQL editor, loot, targets, paths and enemies readable. Fade gently through expiry and support reduced effects without removing utility. Check bright days, blue nights, snow, caves, heavy combat, death, transitions, reload and switching actors.

## 9. Saves, economy and proof of the combined build

### Migration and failure safety

- Pin a pre-change save corpus. Include brand-new and advanced worlds, different characters sharing a world, a second world, old chart discoveries, active school and spent casts, mastery used and untouched, existing study, camp cooldown, uncollected body, depleted forage, occupied and stored vessels, high-value cargo and a player on a tile that will change. Include saves before the world expansion where supported.
- Version geography and calendar together at the integration boundary. Inspect `world_expansion_save.js`, `character_worlds.js` and existing recovery tools. Remap old IDs to explicit successors before validating coordinates. Preserve discovery, map pins, dwellings, contracts, inventory, farm goods, kills, courses, charges, records, one-time claims and reward history. Only move invalid placements. Document how ties resolve. Do not spawn a formerly dry character into deep water on an old save.
- Validate all actors and off-screen slots against final footing and ice. Keep a legal saved swimmer’s position, current resources and danger state without offline drain. On invalid placement choose a verified accessible bank. Recover each affected vessel with its proper owner and cargo at a safe reachable berth. Reconcile path targets, pending SQL, guides and map markers. Keep a legal return from a saved cave.
- Stage changes, validate references and counts, then commit one durable world update. Simulate a rejected write, interrupted migration, duplicate event, stale tab and repeated load. Restore the prior usable state on failure. A second migration must be a no-op. Reconcile legacy study and depletion timing once. Pause, save and resume across a phase boundary without consuming, duplicating or silently dropping a reward.

### Balance with the new map in place

Use the master plan’s current benchmark and earned-play harness. Keep matched controls for original geography, changed geography with original economics and the final tuned build. Measure actual foreground minutes including pathfinding, walking, loading where counted by the harness, detours, SQL, menus, failed trips, recovery, waiting for a legal opportunity, return travel and finding a buyer. Keep skipped environmental time separate. Avoid treating retained gear, companions or unsold goods as cash.

| Comparison | Measure | Reject or correct |
|---|---|---|
| Dry road, bridge, horse, swim, cave and ferry | Outbound and return minutes, danger, endurance, fees, cargo, recovery and destination access | Forced swimming for routine journeys, trivial bypass of protected gates or a useless paid route |
| Upstream, downstream and round-trip river freight | Sail, steer, berth, load and unload time, earnings, feasible hulls | Free money through current, stuck automated travel, replacement cargo or new collision costs |
| Shore, stream, lake, ice and boat fishers | Reachable grounds, eligible windows, casts, landings, depletion, missed windows and realized sales | Lost baseline species, depleted regions with no reachable alternative, exposed secrets or multiplied quotas |
| Outdoor and cave gathering, processing and sale | Patches/hour, units/hour, rank and SQL distribution, availability, travel, carry limit, buyer fill and consumption | Guaranteed infinite trade loops, barren teaching regions or excessive buff uptime from one find |
| Mushroom-assisted and unassisted careers | Bonus actually granted, cap suppression, mana and stealth value, rare access and time to milestones | Per-unit XP multiplication, permanent temporary effects or a mandatory dose to remain competitive |
| Camps and sleep | Consecutive rests, sleep debt, event changes, world switches, catch supply, opportunity gain and seasonal throughput | Calendar skips granting economic credit, reset exploits or unsustainable stacking with travel shortcuts |

At the master planning baseline compare ordinary annual specialist net within 10% of matched combat, early and middle progression within 15%, comparable times to levels 50 and 70 within 15%, optimized sleep advantage below 10% and long-run calendar acceleration no more than double. Use the current master figures if revised. Compare short sessions, one 60-hour unskipped year, the 70-hour campaign and repeated seasonal cycles. Keep failure counts and denominators. Run real player journeys beyond the simulator.

### Milestones in the one combined project

| ID | Work and dependency | Acceptance and evidence to record | State |
|---|---|---|---|
| W0 | Merge planning scope and preserve performance owner | Master references this plan, existing hold and owners, all six sprite fixes, private selection retained | Integrated into planning only |
| W1 | After verified deployment, pin the common source | Published commit, hosted verification, fresh baseline, actual assignments, baseline saves, routes, studies and phone comparison | In progress |
| W2 | Agree shared geography, clock, transaction and migration contracts | Every consumer and overlap assigned, ID crosswalk, time policies, failure and restore fixtures | In progress |
| W3 | Shape ranges, drainage, river courses and final water | Graph and bank audits, region deltas, all stream outlets, four mountain lakes, boat feasibility and protected locations | Planned |
| W4 | Fit roads, bridges, camps and caves to that terrain | All 135 route intents, four ferry links, full footprints, safe camp distribution, shortcut travel and working entrances | Planned |
| W5 | Integrate currents, movement, mount, recovery and ice | Speeds, endurance, death, collision, skiff travel, freeze/thaw, boarding, all headings and save matrix pass | Planned |
| W6 | Bind seasonal fish, forage, mushroom effects, taming and sleep | Anonymous exclusive-window tests, field access, reward conservation, foreground timers and boundary cases | Planned |
| W7 | Finish shared rendering and presentation | Opened captures and played motion, six sprite fixes preserved, visual and performance comparison to new baseline | Planned |
| W8 | Tune the combined economy and progression | Matched earned journeys, annual and specialist results, all regressions diagnosed and rerun | Planned |
| W9 | Verify and release one integrated candidate under the existing coordinator | Exact source and evidence, final checks, applicable approval, publication and hosted outcome recorded together | Unreleased |

The order expresses dependencies within one project. Owners can work concurrently on agreed interfaces after W1. Avoid separate calendar, world and balance releases. Keep one person responsible for shared integration points. If a prerequisite fails, preserve the failing example and fix it before accepting its dependent result.

### Verification checklist for the build owner

- [ ] Run the selector for the actual combined range. Shared movement, saves, progression, presentation and world generation require the conservative full core and browser suites on all supported profiles, including journeys. Use [browser development](../BROWSER_DEVELOPMENT.md) and [scope checks](../05_CODING_WORKFLOW.md#scope-based-criteria). Retain the [balance harness](../../test/balance/README.md) and [earned progression evidence](../../test/balance/progression-release.md). Reconfirm exact commands on the post-deployment revision.
- [ ] Extend the boat channel audit, personal boats, mounts, world expansion, outdoor ecology, fishing cast, landing, habitat, school, records, traversal and reward tests. Include real browser cases for controlled swimming, horse refusal, returning for a body, riverboat casting, rapid-to-lake travel, a dry novice trip, a night fishing trip, winter shore rescue, cave entry, successful forage and failed inventory commit. Recheck rescue, Reid, initial lessons, SQL assistance, tapping through effects, map backup and legacy world restoration.
- [ ] Run graph and collision audits after final terrain, scenery and ice. Check every route, paired landing, functional stop, usable berth, northern bridge, approach, named water, rare eligibility rule, new cave, supported legacy identity and all eight regions. Record exceptions and equivalent replacements explicitly. Compare chart, minimap, guide and actual scene.
- [ ] Open the relevant **390 × 720** and desktop captures, plus landscape phone and WebKit profiles required by the current workflow. Play motion examples of both directions through a pass, bank entry and exit, idle drift versus anchor, a confluence, a calm–rapid–calm sequence and a complete vision fade. Compare before and after at the same scale and pose. Record device, viewport, weather, phase, season, quality, frame and memory limits. Inspect the six sprite corrections on the same characters under the combined lighting. Use anonymized evidence for secret catches.
- [ ] Review the full selected diff, old saves, package, offline behavior, startup size, checks and retained failures. Update the owning gameplay, architecture, art and testing references and dated decisions as the build lands. Use exact clean developer evidence, one combined verification and the release process current at that time. Never weaken tests, substitute a mockup for a passing case, refresh unrelated baselines or include unrelated work.
- [ ] Preserve exact-package authorization under the current workflow. Record approved candidate, reviewed archive, actual checks, CI run and attempt, hosted commit, verification date, HTML hash when available, limitations and [release history](../RELEASE_HISTORY.md). Keep the performance release distinct as the prerequisite. Mark this plan complete only after the combined outcome is verified.

## 10. Route ledger from the final atlas

The two coordinates of a main corridor or ferry approach identify its study endpoints. Other entries list the destination and the parent route it joins. Coordinates use world tiles (x, y). Length is approximate study distance in tiles for the individual segment. Recalculate on the final geometry. Names identify the reference inhabitants and intended use. Resolve the actual stable household or service ID on the pinned build. Display no hidden encounter or fish assignment in this directory.

### Intertown roads

| ID | Destination | World tiles | Joins | Length | Reason for travel |
|---:|---|---|---:|---:|---|
| 1 | Tallyport – Four Fords | (987, 2110) to (1107, 1622) | — | 559 | Move cargo between the harbor and the lake markets. |
| 2 | Tallyport – Haverly | (987, 2110) to (1399, 1920) | — | 492 | Bring wool and supplies down to the harbor. |
| 3 | Haverly – Four Fords | (1399, 1920) to (1107, 1622) | 1 | 484 | Connect the grazing country to the lake market. |
| 4 | Haverly – Kell | (1399, 1920) to (1529, 1099) | — | 952 | Carry wool and ore across the Haverly River. |
| 5 | Four Fords – Aldermoot | (1107, 1622) to (930, 735) | — | 1245 | Link farm country to the northern woodland settlements. |
| 6 | Four Fords – Kell | (1107, 1622) to (1529, 1099) | 4 | 810 | Bring ore down from Kell to the lake markets. |
| 7 | Kell – Highwatch | (1529, 1099) to (1545, 425) | — | 733 | Supply the high passes from the foothills. |
| 8 | Kell – Aldermoot | (1529, 1099) to (930, 735) | 5 | 769 | Trade timber for ore between the two towns. |
| 9 | Highwatch – Aldermoot | (1545, 425) to (930, 735) | 5 | 791 | Reach the mountain town from the western woods. |

### Ferry approaches

| ID | Destination | World tiles | Joins | Length | Reason for travel |
|---:|---|---|---:|---:|---|
| 10 | Tallyport landing for Brackwater | (987, 2110) to (955, 2153) | — | 61 | Meet the ferryman to continue across the water. |
| 11 | Brackwater landing for Tallyport | (1639, 2700) to (1343, 2381) | — | 508 | Meet the ferryman to continue across the water. |
| 12 | Brackwater landing for Haverly | (1639, 2700) to (1619, 2286) | — | 441 | Meet the ferryman to continue across the water. |
| 13 | Haverly landing for Brackwater | (1399, 1920) to (1404, 2068) | — | 151 | Meet the ferryman to continue across the water. |
| 14 | Four Fords landing for Cinderwick | (1107, 1622) to (606, 1750) | — | 596 | Meet the ferryman to continue across the water. |
| 15 | Cinderwick landing for Four Fords | (335, 1309) to (533, 1610) | — | 414 | Meet the ferryman to continue across the water. |
| 16 | Cinderwick landing for Aldermoot | (335, 1309) to (496, 1153) | — | 249 | Meet the ferryman to continue across the water. |
| 17 | Aldermoot landing for Cinderwick | (930, 735) to (829, 735) | — | 101 | Meet the ferryman to continue across the water. |

### Rural homes

| ID | Destination | World tiles | Joins | Length | Reason for travel |
|---:|---|---|---:|---:|---|
| 18 | Ysolde the Hermit | (1034, 2105) | 1 | 28 | A faint track reaches an isolated home. |
| 19 | Ysolde the Farmer | (1501, 1204) | 4 | 24 | Bring produce out to market and take supplies home. |
| 20 | Mabb the Fisher | (935, 2178) | 10 | 41 | Carry the catch and nets between home and the nearest road. |
| 21 | Oswin the Beekeeper | (974, 2006) | 1 | 89 | Collect honey from a beekeeper’s cottage. |
| 22 | Petra the Farmer | (1052, 2155) | 18 | 56 | Bring produce out to market and take supplies home. |
| 23 | Garrick the Hunter | (977, 2082) | 10 | 29 | A worn footpath leads back to a hunter’s house. |
| 24 | Linnet the Woodcutter | (1081, 2158) | 22 | 29 | A hauling track connects the cottage to a market road. |
| 25 | Dunstan the Shepherd | (963, 2032) | 21 | 30 | Drive the flock between the household and the lane. |
| 26 | Oswin the Herbalist | (1618, 2726) | 11 | 37 | Visit the herbalist for gathered plants. |
| 27 | Petra the Trapper | (1753, 2701) | 11 | 121 | A footpath connects the trapper’s shelter with a trade route. |
| 28 | Garrick the Fisher | (1649, 2740) | 26 | 28 | Carry the catch and nets between home and the nearest road. |
| 29 | Linnet the Beekeeper | (1573, 2727) | 26 | 53 | Collect honey from a beekeeper’s cottage. |
| 30 | Dunstan the Farmer | (1669, 2764) | 28 | 34 | Bring produce out to market and take supplies home. |
| 31 | Ysolde the Hunter | (1633, 2671) | 11 | 1 | A worn footpath leads back to a hunter’s house. |
| 32 | Corwin the Woodcutter | (1572, 2694) | 29 | 32 | A hauling track connects the cottage to a market road. |
| 33 | Petra the Miner | (1428, 1855) | 4 | 3 | Carry tools home from the road. |
| 34 | Garrick the Miller | (1448, 1881) | 4 | 29 | Move grain in and flour out along a cart track. |
| 35 | Linnet the Herbalist | (1373, 1842) | 4 | 53 | Visit the herbalist for gathered plants. |
| 36 | Dunstan the Trapper | (1364, 1997) | 13 | 32 | A footpath connects the trapper’s shelter with a trade route. |
| 37 | Ysolde the Fisher | (1457, 1928) | 34 | 54 | Carry the catch and nets between home and the nearest road. |
| 38 | Corwin the Beekeeper | (1505, 1925) | 37 | 44 | Collect honey from a beekeeper’s cottage. |
| 39 | Bryony the Farmer | (1507, 1893) | 38 | 32 | Bring produce out to market and take supplies home. |
| 40 | Garrick the Shepherd | (1108, 1801) | 1 | 28 | Drive the flock between the household and the lane. |
| 41 | Linnet the Hermit | (1115, 1832) | 40 | 34 | A faint track reaches an isolated home. |
| 42 | Dunstan the Miner | (1040, 1835) | 1 | 25 | Carry tools home from the road. |
| 43 | Ysolde the Miller | (971, 1758) | 14 | 15 | Move grain in and flour out along a cart track. |
| 44 | Corwin the Herbalist | (1106, 1647) | 1 | 17 | Visit the herbalist for gathered plants. |
| 45 | Bryony the Trapper | (942, 1653) | 5 | 12 | A footpath connects the trapper’s shelter with a trade route. |
| 46 | Wat the Fisher | (978, 1662) | 5 | 16 | Carry the catch and nets between home and the nearest road. |
| 47 | Linnet the Hunter | (455, 1342) | 16 | 99 | A worn footpath leads back to a hunter’s house. |
| 48 | Dunstan the Woodcutter | (410, 1349) | 47 | 45 | A hauling track connects the cottage to a market road. |
| 49 | Ysolde the Shepherd | (310, 1342) | 15 | 40 | Drive the flock between the household and the lane. |
| 50 | Corwin the Hermit | (295, 1313) | 49 | 36 | A faint track reaches an isolated home. |
| 51 | Bryony the Miner | (294, 1414) | 15 | 73 | Carry tools home from the road. |
| 52 | Wat the Miller | (360, 1211) | 16 | 78 | Move grain in and flour out along a cart track. |
| 53 | Marigold the Herbalist | (400, 1267) | 16 | 1 | Visit the herbalist for gathered plants. |
| 54 | Dunstan the Beekeeper | (1637, 1140) | 4 | 128 | Collect honey from a beekeeper’s cottage. |
| 55 | Corwin the Hunter | (1630, 1064) | 54 | 65 | A worn footpath leads back to a hunter’s house. |
| 56 | Bryony the Woodcutter | (1531, 1141) | 4 | 30 | A hauling track connects the cottage to a market road. |
| 57 | Wat the Shepherd | (1542, 1063) | 7 | 11 | Drive the flock between the household and the lane. |
| 58 | Marigold the Hermit | (1425, 1158) | 4 | 71 | A faint track reaches an isolated home. |
| 59 | Tobias the Miner | (1501, 1068) | 8 | 0 | Carry tools home from the road. |
| 60 | Ysolde the Trapper | (1438, 436) | 9 | 64 | A footpath connects the trapper’s shelter with a trade route. |
| 61 | Corwin the Fisher | (1638, 472) | 7 | 113 | Carry the catch and nets between home and the nearest road. |
| 62 | Bryony the Beekeeper | (1605, 375) | 61 | 76 | Collect honey from a beekeeper’s cottage. |
| 63 | Wat the Farmer | (1556, 396) | 7 | 36 | Bring produce out to market and take supplies home. |
| 64 | Marigold the Hunter | (1514, 472) | 9 | 8 | A worn footpath leads back to a hunter’s house. |
| 65 | Tobias the Woodcutter | (1551, 360) | 63 | 39 | A hauling track connects the cottage to a market road. |
| 66 | Hazel the Shepherd | (1647, 411) | 62 | 35 | Drive the flock between the household and the lane. |
| 67 | Corwin the Miller | (910, 845) | 5 | 21 | Move grain in and flour out along a cart track. |
| 68 | Bryony the Herbalist | (896, 806) | 5 | 36 | Visit the herbalist for gathered plants. |
| 69 | Wat the Trapper | (1004, 636) | 9 | 73 | A footpath connects the trapper’s shelter with a trade route. |
| 70 | Marigold the Fisher | (1003, 809) | 8 | 77 | Carry the catch and nets between home and the nearest road. |
| 71 | Tobias the Beekeeper | (969, 808) | 70 | 34 | Collect honey from a beekeeper’s cottage. |
| 72 | Hazel the Farmer | (1049, 783) | 8 | 31 | Bring produce out to market and take supplies home. |
| 73 | Ned the Hunter | (848, 663) | 17 | 72 | A worn footpath leads back to a hunter’s house. |

### Wells, shrines and towers

| ID | Destination | World tiles | Joins | Length | Reason for travel |
|---:|---|---|---:|---:|---|
| 74 | Tallyport · an old well | (982, 2045) | 25 | 22 | Bring water back to nearby homes. |
| 75 | Tallyport · a watchtower | (1010, 2222) | 22 | 92 | A lookout path for the watch patrol. |
| 76 | Tallyport · a wayside shrine | (893, 2032) | 25 | 70 | A short walking route for visitors to the shrine. |
| 77 | Brackwater · an old well | (1691, 2625) | 27 | 64 | Bring water back to nearby homes. |
| 78 | Brackwater · a watchtower | (1552, 2621) | 11 | 57 | A lookout path for the watch patrol. |
| 79 | Brackwater · a wayside shrine | (1746, 2634) | 77 | 58 | A short walking route for visitors to the shrine. |
| 80 | Haverly · an old well | (1409, 1815) | 4 | 32 | Bring water back to nearby homes. |
| 81 | Haverly · a watchtower | (1295, 1904) | 3 | 9 | A lookout path for the watch patrol. |
| 82 | Haverly · a wayside shrine | (1306, 1877) | 3 | 16 | A short walking route for visitors to the shrine. |
| 83 | Four Fords · an old well | (1008, 1817) | 42 | 48 | Bring water back to nearby homes. |
| 84 | Four Fords · a watchtower | (1068, 1699) | 5 | 20 | A lookout path for the watch patrol. |
| 85 | Four Fords · a wayside shrine | (979, 1686) | 5 | 10 | A short walking route for visitors to the shrine. |
| 86 | Cinderwick · a watchtower | (321, 1269) | 16 | 39 | A lookout path for the watch patrol. |
| 87 | Cinderwick · a wayside shrine | (379, 1412) | 15 | 13 | A short walking route for visitors to the shrine. |
| 88 | Kell · a watchtower | (1584, 1007) | 7 | 61 | A lookout path for the watch patrol. |
| 89 | Kell · a wayside shrine | (1492, 1129) | 4 | 11 | A short walking route for visitors to the shrine. |
| 90 | Highwatch · an old well | (1569, 498) | 7 | 37 | Bring water back to nearby homes. |
| 91 | Highwatch · a watchtower | (1416, 403) | 60 | 42 | A lookout path for the watch patrol. |
| 92 | Highwatch · a wayside shrine | (1504, 436) | 9 | 31 | A short walking route for visitors to the shrine. |
| 93 | Aldermoot · an old well | (885, 840) | 67 | 26 | Bring water back to nearby homes. |
| 94 | Aldermoot · a watchtower | (1025, 758) | 70 | 14 | A lookout path for the watch patrol. |
| 95 | Aldermoot · a wayside shrine | (1018, 719) | 8 | 16 | A short walking route for visitors to the shrine. |

### Fixed camp approaches

| ID | Destination | World tiles | Joins | Length | Reason for travel |
|---:|---|---|---:|---:|---|
| 96 | Tallyport · roadside fire 1 | (1005, 1948) | 1 | 7 | Rest beside the existing wayfarer fire. |
| 97 | Four Fords · roadside fire 2 | (1067, 1791) | 1 | 10 | Rest beside the existing wayfarer fire. |
| 98 | Tallyport · roadside fire 3 | (1142, 2031) | 2 | 6 | Rest beside the existing wayfarer fire. |
| 99 | Haverly · roadside fire 4 | (1239, 1965) | 2 | 3 | Rest beside the existing wayfarer fire. |
| 100 | Haverly · roadside fire 5 | (1301, 1851) | 82 | 28 | Rest beside the existing wayfarer fire. |
| 101 | Four Fords · roadside fire 6 | (1177, 1698) | 3 | 24 | Rest beside the existing wayfarer fire. |
| 102 | Haverly · roadside fire 7 | (1473, 1673) | 4 | 8 | Rest beside the existing wayfarer fire. |
| 103 | Kell · roadside fire 8 | (1514, 1373) | 4 | 63 | Rest beside the existing wayfarer fire. |
| 104 | Highwatch · roadside fire 9 | (1567, 650) | 7 | 1 | Rest beside the existing wayfarer fire. |
| 105 | Kell · river fire 10 | (1435, 1270) | 4 | 1 | Step off the main travel route to rest on dry ground near water. |
| 106 | Highwatch · lake fire 11 | (1334, 277) | 91 | 165 | Step off the main travel route to rest on dry ground near water. |
| 107 | Four Fords · stream fire 12 | (959, 1489) | 5 | 24 | Step off the main travel route to rest on dry ground near water. |
| 108 | Brackwater · stream fire 13 | (1640, 2912) | 30 | 169 | Step off the main travel route to rest on dry ground near water. |
| 109 | Four Fords · river fire 14 | (1361, 1505) | 6 | 8 | Step off the main travel route to rest on dry ground near water. |
| 110 | Aldermoot · lake fire 15 | (924, 1184) | 5 | 0 | Step off the main travel route to rest on dry ground near water. |
| 111 | Kell · bridge fire 16 | (1367, 1319) | 6 | 53 | Cross the old river bridge to reach a sheltered stop on the far bank. |
| 112 | Tallyport · river fire 17 | (963, 2187) | 20 | 21 | A dry bank for travelers to rest before continuing beside the river. |
| 113 | Aldermoot · lake fire 18 | (1194, 826) | 8 | 12 | A short approach to a lakeside clearing, set back from the water. |
| 114 | Cinderwick · stream fire 19 | (377, 1379) | 15 | 12 | Follow a small path from the road to a clearing beside the run. |
| 115 | Cinderwick · mountain fire 20 | (506, 1626) | 15 | 25 | A resting place near the foot of the ridge for travelers approaching the pass. |
| 116 | Brackwater · wilderness fire 21 | (1659, 2568) | 12 | 57 | A faint trail branches from the road to a secluded clearing for an overnight stop. |
| 117 | Aldermoot · roadside fire 22 | (919, 884) | 5 | 14 | An easy stop for a cart crew on a long stretch between settlements. |
| 118 | Four Fords · river fire 23 | (868, 1782) | 14 | 36 | A dry bank for travelers to rest before continuing beside the river. |
| 119 | Brackwater · lake fire 24 | (1423, 2369) | 11 | 13 | A short approach to a lakeside clearing, set back from the water. |
| 120 | Highwatch · stream fire 25 | (1335, 515) | 9 | 40 | Follow a small path from the road to a clearing beside the run. |
| 121 | Kell · mountain fire 26 | (1530, 946) | 7 | 23 | A resting place near the foot of the ridge for travelers approaching the pass. |
| 122 | Cinderwick · wilderness fire 27 | (460, 1131) | 16 | 50 | A faint trail branches from the road to a secluded clearing for an overnight stop. |
| 123 | Aldermoot · roadside fire 28 | (1093, 595) | 9 | 15 | An easy stop for a cart crew on a long stretch between settlements. |
| 124 | Haverly · river fire 29 | (1491, 1558) | 4 | 20 | A dry bank for travelers to rest before continuing beside the river. |
| 125 | Four Fords · lake fire 30 | (699, 1740) | 14 | 10 | A short approach to a lakeside clearing, set back from the water. |
| 126 | Haverly · stream fire 31 | (1380, 2028) | 13 | 16 | Follow a small path from the road to a clearing beside the run. |
| 127 | Brackwater · mountain fire 32 | (1643, 2279) | 12 | 29 | A resting place near the foot of the ridge for travelers approaching the pass. |
| 128 | Aldermoot · wilderness fire 33 | (820, 689) | 73 | 34 | A faint trail branches from the road to a secluded clearing for an overnight stop. |
| 129 | Kell · roadside fire 34 | (1341, 954) | 8 | 15 | An easy stop for a cart crew on a long stretch between settlements. |
| 130 | Highwatch · lake fire 35 | (1574, 763) | 7 | 17 | A short approach to a lakeside clearing, set back from the water. |
| 131 | Highwatch · stream fire 36 | (1471, 503) | 9 | 16 | Follow a small path from the road to a clearing beside the run. |
| 132 | Cinderwick · mountain fire 37 | (467, 1256) | 16 | 25 | A resting place near the foot of the ridge for travelers approaching the pass. |
| 133 | Haverly · wilderness fire 38 | (1489, 1863) | 39 | 36 | A faint trail branches from the road to a secluded clearing for an overnight stop. |
| 134 | Aldermoot · mountain fire 39 | (959, 1039) | 5 | 23 | A resting place near the foot of the ridge for travelers approaching the pass. |
| 135 | Cinderwick · wilderness fire 40 | (332, 1522) | 15 | 55 | A faint trail branches from the road to a secluded clearing for an overnight stop. |
