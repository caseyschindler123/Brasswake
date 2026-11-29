# Eight-town landmarks, walkable floors, and combat readability

**Status** — Casey approved the full release, the regional materials and the eight bank cellars on November 28, 2026. The combined candidate is in local verification. One coordinated build and one game release cover all eight towns. The world and game name decision is deferred.

**Classification** — Planning is a documentation task. The future implementation is complex because movement, collision, rendering, interactions and saved positions currently assume a single active map. A partial conversion could show the correct floor while letting a player use a dealer downstairs or restoring them inside a wall.

## 1. Establish the starting revision

- At planning time remote main was `49c3ba6`, and its [landscape interaction release](https://github.com/caseyschindler123/Brasswake/actions/runs/46190361474) was in progress. The planning checkout was on an older feature branch. Neither revision is a pinned starting point for the build.
- After review and before **any** implementation, asset production or build, wait for the current release owners to finish their intended deployments, including any repair commits, hosted verification and release closure. Check release plans, branch/worktree handoffs, the main Actions queue and the hosted release receipt. A momentarily empty queue or a successful older run is insufficient if an owner still has a release pending.
- Fetch origin again. Create a clean implementation worktree from the newly fetched main tip. Record that SHA, each predecessor's final released SHA, Actions run and hosted HTML hash. Verify every expected predecessor is in the new base's ancestry. Account for any documentation-only commits after the hosted build. If a required change is missing, keep the build on hold until integrated by its owner.
- Reread instructions and inspect the actual diffs since this plan, particularly movement/input, hero rendering, landscape layering, combat layout, art packaging and browser fixtures. Carry this plan file forward by itself. Reconcile paths or affected checks against the integrated code. Recheck main ancestry and publisher ownership before the final push.

Landscape published at `49c3ba6f5febb93b0a7dc97c18310c1b4e910721` with hosted HTML SHA-256 `e083b88c134c574389fb8834b1deec8e5a085d1b66e1efade3db6776e89a7502`. Character art and town NPC palettes published at `b107dfb7b5300d76247701871f34194a28b3d2d5` after [CI and hosted checks](https://github.com/caseyschindler123/Brasswake/actions/runs/46205839493), with HTML SHA-256 `de87d4e76731b182a7e7aebeae7cea1b15636f7880c2fe7c48d9fe0dbc8a7788`. Both releases are ancestors of the fetched starting revision `7f0c1fd`, which also includes the final release record. Implementation uses the isolated `codex/town-landmarks-and-floors` branch.

## 2. Set the town plans and art specifications together

Lay out all eight town centers before producing any final landmark art. Place the dojo and bank on prominent approaches to the town square, with entrances easy to find from the main pedestrian route. Put the casino within a short walk of both. Give the remaining businesses, homes and civic buildings suitable street or yard frontage. Keep roads, bridges, ferries, story arrivals and accessible routes connected. Aldermoot's palace, walls and gates need their own layout. Use actual parcel surveys to settle dimensions and coordinates.

These are Casey's approved art directions. Each row represents three individually designed buildings.

| Town | Large dojo with three stacked cylindrical tiers | Bank | Casino |
| --- | --- | --- | --- |
| Tallyport | Shipyard timber and brass hoops echo the supplied wave emblem | Quayside counting house with a stone base and broad teller window | Sailcloth awning over a painted dockside card hall |
| Brackwater | Reed-clad drums on a raised timber foundation | Marsh counting house on pilings, with a broad landing | Low lantern-lit gaming pavilion on the boardwalk |
| Haverly | Pale plaster, oak rings and warm shingle caps | Wool-market stone bank with a weighing porch | Timber market hall with woven awnings |
| Four Fords | Riverstone drums with bridge-timber bands | Bridgehead bank with arched public entrance | Carters' gaming hall facing the crossing |
| Cinderwick | Dark masonry and hammered copper bands | Assay bank with a heavy stone vault wing | Copper-roofed gaming hall with warm-lit windows |
| Kell | Locally cut stone drums with restrained crystal inlay | Rock-cut bank with a recessed counting window | Faceted stone-front gaming gallery |
| Highwatch | Weathered stacked stone with snow-shedding tier caps | Thick-walled mountain treasury with a sheltered entrance | Warm timber lodge with a deep eave |
| Aldermoot | Formal dressed-stone drums and civic metalwork | Council treasury with a columned entry | Formal gaming salon opening onto the central district |

For each of the 24 landmarks, author one dimensioned plan with a town/venue ID, world anchor, occupied outline for each floor, usable tiles, walls, exact door widths and facing, stair runs and landings, staff positions, stations and furniture. Reserve room for the whole dojo roster and sparring activities. Fit the casino's poker, blackjack and wheel stations and seated patrons. Give the bank counter a clear customer approach. Check routes with closed/open doors, occupied staff positions and neighboring parcels. Set upper floors inside the visible tier they occupy.

Export matching guide images for the art batch at the game's projection and scale. Produce roof, foreground wall and other independently revealed pieces as needed from the same registered design. Keep ground contact, entrances, upper-floor edges and stairs aligned across layers. Use the supplied icon as a silhouette reference for the dojo. Include material references from each actual town. Review the full batch specification, requested outputs and paid generation scope with Casey under the project's existing art rules before incurring charges. Use the established packer/receipt workflow. Rework a mismatched image against its plan. No hand editing of generated coordinates.

Each bespoke exterior has a matched ImageGen open-door edit. Register the edited opening against the closed image's jambs and sill. Pack just the changed painted pixels, with the original exterior as the common base. At ordinary approach distance the door opens and a walkable sill leads into the actual floor cutaway. Verify the wall, roof, frame and ground contact stay fixed in both states.

**Acceptance** — Every town has three distinct landmark designs. Inspect all 24 exteriors and cutaways over their actual collision plans and assembled scenes. A player can identify the dojo from the street, walk through the depicted doorway, follow a painted aisle and reach the staff. The same inspection covers teller counters, dealers, corners of curved buildings and any apparent floor beyond a wall.

## 3. Move between floors in the same town view

- Extend the existing building diagrams in `buildings.js` and `interiors.js` with floor identity, elevation and connecting stair landings. Use the same geometry for drawing and movement. Anchor upper and basement levels to the building's world coordinates. Keep the town scene, street actors, controls, camera and world clock running throughout.
- Model a stair flight as a traversable run. Keyboard, joystick and supported destination input take the player onto the first tread, advance their drawn height along the steps, and deliver them to the corresponding landing. Let them stop, reverse and descend along the same run. Entering sideways through a wall or walking under an upper landing must not change floors.
- Place flights against the building's side walls and show individually shaded treads and risers, handrails, floor openings and flush landings. The [Ultima Online housing examples](https://uo.com/wiki/ultima-online-wiki/gameplay/crafting/craftable-walls-doors/) are a reference for the built-in support and walkable approach. Use Brasswake's own painted regional materials. Reserve visible space along the projected stairwell for the whole rise and ensure cellar steps fit behind the front wall before the floor reveals.
- Reveal only the relevant part of the building as the hero climbs or descends. Fade the obstructing roof, ceiling and foreground walls. Draw the floor, hero and railings in the correct order. Keep nearby streets and other buildings visible around the cutaway. At the top and bottom, camera position and held movement continue naturally. Reuse ordinary building doors on the ground floor.
- Make collision, path routing, proximity prompts, tap targets, line of sight and NPC occupancy respect floor identity even when two actors share world coordinates. Guide arrows, quest destinations, maps and music use the current building/floor context. Keep expensive floor visuals local to visible buildings and reuse cached art.
- Convert all existing town upper floors. The surveyed implementation has 24, above the tavern, healer and civic building in each town. Include descending runs and basement cutaways for the approved records cellar in each bank. Place the public teller on the ground floor. Dungeon expeditions keep their existing floor model.
- Replace the dojo's separate hall with its actual walk-in building. Convert hall-local positions to anchors inside the room for masters, pupils, Odalys, dummies, spectators and bouts. Replace map-based checks such as `Scene.inHall()` with a check for the character's physical dojo and town. Update movement, guide dialogue, compass and tournament reset paths that assume an entrance teleport or hard-coded compass direction.
- Save a stable building/floor ID and a valid position. Support old upper-floor saves via venue ID and local tile, and old hall/ground saves via a corresponding doorway or nearby walkable tile when layouts moved. Define a deterministic safe landing for a mid-stair save. Protect bank contents, discovered venues, quest steps, dojo rewards, learned techniques, loadouts and per-character/world ownership. Recheck schema/version policy on the integrated base.

**Acceptance** — With ordinary movement, cross a threshold, climb, reverse midway, reach the upper level, come down, descend into a cellar, and exit to the same street. The scene and camera remain continuous. A downstairs teller cannot be activated from directly above. Reload on both landings and from an older interior save. Walk from the street to a dojo master, complete a bout and walk outside again.

## 4. Make SQL progression and combat techniques legible

Use **SQL concepts** for what the player learns about queries, **combat techniques** for learned moves, and **skill** for character proficiency. Apply these terms across lessons, readiness, reward text, the guide, query help, the Technique Book and combat actions. Keep SQL keywords and exercise text precise.

| Circle | Teaching location | SQL difficulty shown to the player |
| --- | --- | --- |
| I | Tallyport | Read, project, sort and limit rows, remove duplicates, calculate and alias columns. Introductory SELECT is taught before the regional exercises. |
| II | Brackwater | Filter rows with conditions, ranges, lists, patterns and null checks. |
| III | Haverly | Summarize with aggregates, groups and group filters. |
| IV | Four Fords | Join tables and reason about matched and unmatched rows. |
| V | Cinderwick | Transform values using text, numeric, date and conditional expressions. |
| VI | Kell | Compose queries using subqueries, derived tables and named CTE steps. |
| VII | Highwatch | Apply window functions, partitions, ordering and frames. |
| VIII | Aldermoot | Work with writes, schema, sets and transactions in the exercise sandbox. |
| IX | Aldermoot advanced practice | Combine familiar operations across stages, such as grouping in a CTE and joining the summary back to records. |
| X | Aldermoot advanced practice | Build on intermediate results with joins and windows, such as comparing monthly totals to a previous month. |

- Keep the free regional mixed bout as the source of the dojo's techniques. After the Tallyport win, the reward shows what was learned, its skill requirement and where Brackwater teaches Circle II SQL concepts. A Circle I enemy can already give a Circle II question when using an ordinary technique. Moving to the next town remains the player's choice.
- A learned move appears immediately in the Technique Book. Below the threshold, dim it and show a legible lock and the current/required skill, for example **Cross Cut · Swordsmanship 40/50**. Explain its effect on inspection. Enable equipping and use when the applicable requirements are met. Revalidate on equip and action execution after skill loss, gear change, reload or stale input. Keep paid training's current cap of 45 and the first technique requirement of 50.
- The equipped weapon supplies the basic action. Physical weapons show **Attack**. A staff or wand shows **Spark**. Keep the existing empty-hand fallback and check it explicitly. Replacing the extra universal Spark also requires guarding direct or stale requests for it after switching weapons. Preserve a trained hybrid's eligible, deliberately slotted Magery techniques.
- Rename the Magery 60 spell **Mend** in player-facing text while retaining its stable technique ID. The bandage skill stays **Healing**. Keep shared effects across Swordsmanship, Fencing, Archery and Magery, together with their existing ranges, resource costs and recovery differences.
- Show the actual question Circle for the selected action. The basic uses the encounter Circle, an ordinary technique adds one, and a rare technique adds two. Use the existing self-target/support rules for their reference Circle. Exercise VIII, IX and X with their real question pools.

## 5. Make creatures readable before engagement

- Use the approved gull/crab comparison as the visual target. Measure the painted body from nontransparent sprite bounds against the standing hero at the same zoom. Exclude shadows, badges, effects, equipment extending above the hero and transparent padding. For each targetable creature, lift its scale only as far as needed to reach **50% of visible hero height**. Choose one stable scale across facings/animation so it never pulses. Preserve foot anchors, existing larger species hierarchy, attack range and collision. Align tap/selection bounds and nameplates to the resized artwork.
- Apply a very faint silhouette edge using the existing actor edge as a starting point. Inspect small creatures on sand, pale stone, dock timber, foliage and dark ground. Compare larger creatures as scale controls, including golem, giant and dragon. Keep the approved subtle edge distinct from selection and aggro signals.
- On approach, show a compact circle enclosing the monster's Roman numeral near its name, before targeting or combat. Read the baseline Circle from the same encounter rules as combat without starting an encounter, rolling rewards or changing AI state. Color the badge **green** below, **yellow** equal to, or **red** above the highest regional Circle this character has won in a free mixed teaching bout. Use a neutral badge until the first win. Keep the numeral readable in every color.
- Derive the comparison from recorded regional mixed wins (`techniques.dojo` on the surveyed revision). Tournament prizes, specialist sessions, shared lesson evidence and individual IX/X practice questions do not establish a regional mixed win. Handle missing history neutrally. Recompute after a qualifying win or character switch. Position badges above tall frames, keep them clear of HUD and health bars, and verify the name and numeral remain legible in crowded approaches.

**Acceptance** — With a Circle II dojo win, a Circle I gull shows green I, a Circle II opponent yellow II, and a Circle III opponent red III. The colors are visible before engaging. A normal technique against the gull previews Circle II while the gull retains its I badge. A fresh character sees neutral badges. The gull and shore crab both meet the measured size floor on the same dock backdrop as the approved comparison.

## 6. Package the supplied home-screen icon

Use the supplied square brass database-and-wave artwork for the existing Apple 180 px touch icon and the PWA 192 px and 512 px icons. Give the maskable version sufficient safe area for common launcher crops. Inspect rounded-square and circular masks at small displayed sizes. Verify shell and manifest references, install/offline asset inventory and update behavior for returning players. Keep current app/world naming until Casey chooses a replacement.

## 7. Verify the whole release

| Coverage | Required evidence before publication |
| --- | --- |
| All eight town layouts | Automated reachability from primary arrival/square to all 24 landmark doors, the master, teller and all three dealers per town. Check displaced services, signs, discoveries, guide waypoints, roads, ferries and capital gates. Open and inspect paired street/interior captures for every landmark. |
| Real traversal | Use normal inputs on every converted stair connection in both directions. Check reversal, same-position entities on different levels, occlusion, stair save/reload, guide paths and a full street-to-dojo lesson. Include controllable phone joystick, keyboard and supported tap routing. |
| Existing saves and services | Load fixtures from the predecessor release on a ground parcel, in an old upper room and with dojo/quest progress. Verify imports and normal reloads. Deposit/withdraw at a bank, reach and play each casino game, run mixed practice, specialist teaching and a tournament, and confirm rewards remain single-claim. |
| Combat and curriculum | Cover all four disciplines, unlearned/learned/under-threshold/at-threshold states, weapon swap, hybrid slots, Mend/bandages, normal and rare offsets, regional practice and character switching. Walk a first-day character through reward, lock, skill gain and equip through normal play. |
| Creature and badge rendering | Measure every targetable species against the standing hero. Inspect the dock before/after, larger controls, all badge colors plus neutral, overlapping names and selected/aggro states. Confirm that merely approaching changes no combat state. |
| Display, performance and offline | Check 390×720, actual gameplay landscape 844×390 and desktop 1280×800. Open the captures. Run supported Chromium/WebKit profiles, inspect busy squares and repeated floor transitions against the integrated baseline, and check atlas size, cache behavior, asset loading and offline restart. Report device emulation accurately. |

Use focused pure tests for geometry, eligibility and Circle comparison, direct scene captures for visual checks and normal player flows for earning, movement and persistence. Shared movement, save restoration and offline packaging warrant the repository's full-risk selection, including journeys. Preserve its assertions and exact-commit CI. Address any failed coverage before releasing the combined candidate.

Run a player-facing review on a clean character and a returning character. On the phone profiles, approach from a main street with the joystick held, find the landmark without a guide arrow, open the door, walk to the relevant service, close its UI and continue moving. Ascend and descend while the surrounding square is busy. Check that inputs, prompts and the camera recover naturally when a dialogue closes or the player reverses on the stairs. On desktop, repeat with keyboard and click routing. Check at the smallest supported layout that the floor cutaway maintains context, limbs and treads read against the background, and nameplates and buttons remain legible without covering the hero or the next step.

Capture the street, doorway, service position and floor transition from the actual game, with encounter and technique states captured at gameplay scale. Open those captures during review and record defects against the affected town, input mode and browser. Reproduce issues with the smallest ordinary movement or interaction sequence that reveals them. Fix them and repeat the relevant check before the exact-commit release gate.

## 8. Publish and close

- One release owner integrates all eight towns, 24 curated landmarks, floor traversal, player-facing learning/combat changes, creatures/badges and icon on top of the verified predecessors. No one-town pilot or intermediate feature publication.
- Reconcile the owning architecture, gameplay, art and writing docs and dated decisions with the implemented result. Review the final diff and coordinate the main push with other owners. Watch the exact candidate through Actions, Pages and hosted player-flow verification. Compare the served HTML hash and source SHA to the release receipt, and verify the live transitions, dojo learning, badges and icon assets.
- Record the released commit, Actions URL, date, available HTML hash, verified flows and device limits in release history, then close this plan. Until that evidence exists the build remains pending.

### Local verification

- One built-in ImageGen run per landmark produced all 24 exteriors. The raw PNG archive and exact prompts are under ignored `work/landmark-art/` in the implementation worktree. The tracked receipts contain each source hash and fitted grade and doorway registration. Opened the source contact sheet, phone and desktop street/cutaway captures, and the launcher mask previews.
- Verified the 24 packed open-door composites change pixels only inside their registered aperture. Opened the 96 paired doorway captures from the actual game at phone and desktop sizes. The edited sources and prompts are archived under ignored `work/landmark-art/doorways/`. The packed asset manifest matches all 3,035 files.
- Exercised all 32 stair connections in both directions with continuous keyboard input in both phone-sized and desktop Chromium sessions. Opened the revised stair captures and checked the clear stairwell, visible support, both landings and records cellar cutaway. Each transition kept the same world map. The browser suite checks normal joystick entrances, a reversed climb, scope of floor interactions, autosave and character switching.
- The final landmark art build completed the local public-control rescue, walk-in dojo and SQL lesson flow without Dev access. The full core gate passed with browser coverage selected for exact-commit CI.
- The [first exact-commit run](https://github.com/caseyschindler123/Brasswake/actions/runs/46217840079) held publication over browser fixtures. The joystick fixture derives its route from the dummy's world position and checks real pointer input, travelled distance and fractional endpoints. The Technique Book fixture checks that unlearned moves are hidden and a learned move unlocks at its displayed requirement. The character-art fixture waits for the standing frame to finish loading within its existing deadline before checking it. All three fixtures passed locally in every browser profile after repair.
- Measured standing adult silhouettes in the six body/build combinations from the actual painted frame pixels. Default bare heads and ordinary clothing ranged from about 24.7 to 27 scene pixels across facings. The smallest painted creature frames are scaled to at least 14 scene pixels with a stable scale across frames.
- Early local checks caught an obstructing doorstep lamp, the lack of a route from an upper landing into the rest of the ward, and a missing civic parcel in phone WebKit. Entrance paving protects the relevant approaches, the stairwell is reserved independently of walkable room geometry, and the same civic search now checks reachable dry shore parcels in both engines. Review the focused UI run and exact-commit CI for final evidence.

**Dojo tiers** — The three visible tiers define the exterior form. Every accessible tier has authored usable space and a physical stair connection.
