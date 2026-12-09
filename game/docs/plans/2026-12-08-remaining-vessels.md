# Remaining vessels · 8 December 2026

Planned for the Central Lake and Developer Mode package. Inspect locally from integrated source `21c73a5ca933f4580a76f49c438eb0f3a8de4640`. Complex because ships, ramps and actors overlap at different depths while the same berths must stay navigable.

1. Capture the placed rowboats, sailing tender, freight cogs, ferries, wreck and Marigold at normal zoom. Inventory actual placements and compare harbour dimensions with the walkable deck.
2. Reuse approved painted art where it fits. Keep one intact hull silhouette and cut occluding pixels from that same paint. Make each harbour gangway meet the opening on its own side.
3. Exercise actual ferry travel, prologue rescue and landing, and check legal approaches to stationary boats. Compare phone WebKit and desktop Chromium at the same berth on both sides of the camera. Record any simulated inputs and device limits.
4. Queue the checked change with the coordinator. Review any new original artwork with Casey before scaling or release. No paid generation is planned.

Keep the three purchasable fishing boats, hull IDs, saves, cargo, charts and playable routes intact. A decorative vessel stays decorative.

## Render decisions

| Vessel | Existing scale | Local change and retained role |
| --- | --- | --- |
| Placed rowboat | 4.95 × 1.58 m | The 39 fixed boats use the approved painted skiff at the same scale. A beached boat sorts the inside and the nearest side in depth using complementary pixels. Wet and dry placements remain scenery. |
| Tallyport sailing tender | 5.85 × 1.88 m | Scale the complete small-hull painting for the longer tender. Its original painted sail cloth and rig keep it distinct at the quay. |
| One-mast ferries | 20.10 × 5.03 m in Tallyport and 16.08 × 4.02 m elsewhere | Retain the eight painted hulls and their berths. Cut the rail at the actual near- or far-side ramp. Set the canvas shelter clear of the ramp aisle. The ferryman still owns the four public crossings. |
| Two-masted cargo cogs | 27.45 × 6.90 m in Tallyport and 28.82 × 7.25 m in Aldermoot | Keep the painted strakes, deck fittings and two-mast rig. Sort the hull against shore actors and align the rail to its ramp. |
| Harbour flagships and the walkable Marigold | 39.50 × 12.06 m | Tallyport's Marigold exterior and its walkable deck use the same measured hull. Aldermoot has a ship of the same class. The exterior receives the harbour layer and ramp correction. The walkable deck, quay, ramp and mast shafts use the same painted timber and flagship source as the harbour. Keep the existing rescue, deck rail, arrival and movement. |
| Wreckers' Beach fragment | Fragment at (338, 1059) | Preserve the original broken silhouette from the places atlas. Separate the upright side from the loose pieces on the ground and sort the side along its physical contact. |

The fitted ramp is 0.76 tiles wide (1.14 m). Art sources and real working vessel comparisons stay in the [hull scale review](2026-12-08-central-lake-boat-hulls.md#working-hull-dimensions-8-december-2026).

## Checks and handoff

The focused rules checks cover geography, boat purchases and routes, hold capacity, the prologue deck, measured town plans and historical saves. The native fixture keeps normal boat and ferry controls. It prepares the player near exterior vessels so the first and last piers, dry rowboat contacts and both approaches to the wreck can be inspected at normal zoom. The phone run emulates touch in WebKit at 390 × 720. The desktop run uses 1280 × 900 Chromium. These local checks are separate from the exact combined release's CI and hosted verification.

Forty focused checks passed. Both browser profiles rendered the twelve large-vessel placements, the tender, regional rowboats and the wreck. All twelve gangways reached pier tiles, each ferry had a clear ramp aisle, and 11,526 hull samples were over water. The player used the four native ferry boarding prompts and reached the mapped landings. Both browser profiles replayed the Marigold rescue and walked across the gangway with the matching painted materials in place.

The companion shore review recorded the Haverly Inflow, Four Fords Outlet, South Cove, Central Lake, Meadow Pond and Aldermoot Run. The transition directly from shallow water to grass is most obvious at Meadow Pond and the outlet. South Cove already has a distinct damp gravel edge at its landing. This plan records the shore evidence for the terrain owner.

## Connected lake arms feasibility

The current hull route check passed straight clear channels of one tile (skiff), two tiles (lugger) and three tiles (offshore boat). A square right-angle channel on the fixed centreline passed in both directions at five, five and nine tiles respectively. These synthetic clear-water fixtures contain neither another boat nor bridge supports. The map proposal needs its own route test through every bend and crossing.

The navigation grid marks ocean and lake water separately. Steering accepts both nonzero grid codes, but saved hull validation currently requires the code associated with the original dock. A connected network needs to recognize valid positions across the freshwater boundary so reloading there keeps the hull, owner and hold. Retain separate habitat labels for fishing. Existing covered water and bridge cells are excluded by the boat route survey. Author explicit clear water spans under bridges, with usable dry approaches at each end. Put low fallen logs where a boat can go around them, and keep walking and water clearance separate.
