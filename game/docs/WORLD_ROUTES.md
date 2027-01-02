# Countryside roads and traveler camps

See the [verified release](RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) for the combined build. The public December 20 atlas supplies route intent. The final terrain, live settlement identities and ferry terminals determine the fitted endpoints.

## Route and crossing records

- Keep the 135 ledger IDs stable. A branch joins its stated parent. Households and landmarks use live IDs, including the Four Fords household on route 46. Ferry approaches resolve the cardinal boarding stands of the four existing services.
- Fit the route to live dry terrain. Follow the survey near useful bends and terrain openings, favor shared tread when finding a detour, and retain a checked link via the existing road if survey fitting fails. Each record exposes fitted distance and traversal failures for the travel study.
- [Hydrology](../src/hydrology.js) supplies freshwater classifications before bridge and road fitting. The route crossing functions accept a classification callback for the early survey stage. Legacy samples leave new crossing intents pending. The integrated route fits each resolved span as a required, continuous section. Plank decks reserve the walking surface while retaining the underlying water. Chart routing admits designated fords only when the shared movement rules allow wading on foot and mounted and leave the channel closed to hulls.
- Rerun the ledger and crossing audits after scenery and thaw or freeze. Check actual movement and vessel footprints against the same geometry. Do not count a disconnected ledger entry as a route.

In the [revised network](world/living-channels.md#riverfleet-survey), route 19 reaches the restored h6-1 household from the south. Cross Stream 03 at (1498, 1204) and walk east to the door apron. Keep the owner and the house immediately north of the apron clear. Verify the return walk over the same deck.

### Placement roads and final trails

The early [town and ferry survey](../src/scene_world.js) reserves ground before population. Its centre and shoulder keep their former terrain in generation scratch space. A later launch or service road takes ownership of any shared tread. Never delete all dirt, all planks or a whole rectangle of map tiles.

Before fitting decks, [bank surveys](../src/scene_regional_grade.js) can return a disused causeway to water or lava. An empty replacement walk means the through road already uses another crossing. Check the original flooded count, provisional ownership, occupants, property and liquid first. A mismatch leaves that survey in place. Protect fixed spans, the drawbridge, ford walks and working launches. Retain the exact retired cells for safe recovery on load.

After placement the [route ledger](../src/scene_routes.js) has three-tile town roads, two-tile ferry approaches and single-file trails, narrowing at obstacles. A repeated walk can be shortened only if every compulsory crossing remains intact. The last pass traces a single approach back from each retained bank or stair to the fitted network, then restores unused dry cuts without replacing graded cliffs. Keep the Highwatch and Aldermoot bank walks connected. Use the west stair at Lower Split Weir. In Cinderwick follow route 15 diagonally between the lava beds and keep the two camp branches. Discard the placement survey before play.

Kell harbour bridge joins the boat road across the river and its east pond. Its two lanes share the existing fixed high bridge profile. On the town side, turn west at (1524, 1235) and use the stair at (1521, 1236). Test the riverboat envelope both ways beneath the deck and walk from stair to stair. The fixed bridge inventory is 19, plus the moving Market bridge. The standard terrain has 29 separate trestles. Eighteen old trestles returned to water and the former harbour trestle now lies in the high span.

Review the actual chart and the ground on both sides of every junction. Include the early survey calls, worn paths, woodland clearings, camp exits, landings, dungeon approaches and every road or deck cell outside the ledger. Compare independent inventories and resolve cut ends and long parallel alternatives. [The movement journey](../qa/journey/grounds.cjs) checks Central Lake, Haverly, Brackwater, Split Weir and both directions across the surviving structures. A successful route search alone cannot detect a redundant painted road.

### Long boardwalks

A pedestrian standing on a retained dry road does not displace a surveyed bank walk. The Four Fords lane at x=1089 remains on shore even if someone is standing at the existing north entrance. Occupied new roadwork, wet cells, buildings, protected grades and saved plots still take priority.

Track where an outdoor road covered water during placement. Survey straight runs of at least seven flooded tiles and pair adjoining lanes across their common width. Both ends need a level approach. Shorten the ramp on a staggered bank and finish any remaining wet end board level with the path. The ramp grade carries the planks and the traveler's feet. Keep the sides open to the bank and ordinary water entry. The low walks have no separate navigation level beneath them.

Prefer a dry bank or narrower crossing where a road follows the water unnecessarily. Check the short Tallyport crossing at (1130, 2032), the Four Fords bank at (1255, 1639), the Brackwater bend at (1652, 2304) and both lanes in Kell at (1512, 1298). Match the original flooded footprint and check the whole alternative before moving a road. Leave a changed site or saved property clear. Preserve working docks, dry marsh paths, lava, high bridges and short creek planks.

### Pilgrimage plank crossings

The town review covers four two-row timber spans. The [route atlas](../src/world/world_route_atlas.js) records their dry ends and connecting trails. Coordinates include both end tiles.

| Route | Deck columns | Deck rows | Connection |
|---|---|---|---|
| 18 · Tallyport east stream | 1027–1029 | 2106–2107 | Align the offset roads on opposite banks. |
| 2 · Tallyport northeast road | 1035–1039 | 2088–2089 | Carry both lanes over the diagonal stream. |
| 4 · Pool bend | 1452–1456 | 1449–1450 | Turn the eastern approach south before the pool. |
| 19 · South of Kell | 1497–1499 | 1203–1204 | Reach the household from the south along row 1204. |

One timber deck spans the two rows. A dry tile on each bank carries a stone sill and a short slope to the walking surface. Each rail blocks sideways passage along its edge, leaving both lanes open at the ends. The original stream remains below the deck with no central pier or boat clearance. The four marked fords, raised bridges and Brackwater boardwalk keep their separate rules.

### High bridge passage

On a fixed high river bridge, approach by the stairs to cross on foot. Approach through the channel to swim or wade beneath the same deck. Depth, current and stamina still apply. The saved water footing distinguishes a swimmer or wader from someone standing on the deck. Low planks, the moving Market drawbridge and vessel clearance retain their existing rules.

### Travel between towns

Supplementary forage, roaming animals and threats use seeded patches beside the route. Keep camp approaches, reserved land and doorways free. A fixed home can be resting, depleted or out of season. Tallyport and Four Fords use the same country survey in either direction.

## Fixed fires

- Fit 40 fixed traveler fires to dry clearings off the main tread. Retain the legacy fire positions and Wayfarers where legal. Keep the nearest safe contact pads open and exclude regular wild creature spawning from each clearing. Existing pursuit continues to govern restoration.
- Rest keeps the half-max-HP heal, the health check, the pursuit lock and the 120-second cooldown. Eligible sleep is available independently of current health. Use the shared [sleep selector](02_GAMEPLAY.md#seasons-and-livelihoods) to choose 1–24 hours. Check the proposed wake time and missed events before confirming.
- The camp supplies its current site ID through the Scene contact check. The shared calendar owns sleep guards, the preview receipt, event staging, world debt and durable commitment. The camp view requires a public preview summary or a structured wake date and rejects a commitment if the actor leaves the fire.

## Private voyages

A discovered private wharf offers passage to known lawful coastal ports. The player boards from the wharf and arrives at a checked landing after active sailing time. A saved passage must still match the route before arrival. Some roaming criminals sail eligible routes in their own skiffs. Private vessels and destinations are excluded from public chart guidance.

## Decision log

- 2027-01-02. Separate placement cuts from final travel, restore redundant flooded crossings before fitting decks and test actual road material alongside the route ledger.

- 2027-01-01. Keep the existing dry approach under a passing pedestrian during [boardwalk fitting](../src/scene_regional_grade.js). Check the former wet line and both directions along the bank.

- 2027-01-01. End the route 19 plank at the southern approach. The former north turn would enter the restored farmhouse.

- 2026-12-31. Fit long walks after seeded placement and before travel surveys. Test both directions on every lane, including the level approaches and water beneath the planks.

- 2026-12-26. Reconciled fixed fires with the shared hourly sleep selector.

- 2026-12-25. Add private voyages, restore their trip state and preserve existing public crossings.

- 2026-12-25. Preserve pedestrian bridge access above connected wet cells, including saved footing. Use the finished road ledger for the countryside survey.

- 2026-12-23. Planned Pilgrimage change. Casey approved the four measured plank crossings. Fit each surveyed pair of dry landings before changing any water tiles and reserve the approaches for the road ledger. Recheck both walking lanes, rail collision and the retained stream under each span.

- 2026-12-23. High bridge swimming shipped December 25. Restrict water passage to connected wet cells of fixed high spans. Keep the stairs, dry approaches and pedestrian collision on the upper level.

- 2026-12-21. The eight public stairways use their fitted path, landing and sill for passage. Ordinary free-roaming creatures cannot begin a new ambush on these cells. A traveler can still provoke a fight. An existing chase or attack continues, and hostile camps and ranked opponents keep their normal detection. Off the marked path, detection works as before. The eastern Crystal Vaults survey now checks the reshaped three-cell channel and both banks.

- 2026-12-21. Keep three existing northern woodland walks clear independently of procedural scenery. The first combined build placed eight trees and a loose stone on the walks. Clear these obstructions after fitting the travel ledger. Retain the underlying vegetation zone and unpaved ground, structures, resident reservations and water. The original phone Chromium crossing, rotation, chart and return checks passed in all three directions after the repair, along with the 135-route surface audit.

- 2026-12-21. Use ledger IDs and live destination identities for stable routes. Preserve measured ferry services and the legacy camp aliases during geography changes. Reuse the painted fire and roadside furnishings from the existing art catalog. Verify camp approaches and crossings with the final shared surface before release.
- 2026-12-21. Tie the camp footbridge to its fitted camp approach. Keep approved ford cells open for chart routing, and round survey hints before routing on the tile grid. Audit every span, town gate and ferry boarding stand before accepting a route.
