# Interior collision

Published December 7, 2026 UTC. [Building Access release record](../RELEASE_HISTORY.md#building-access)

- [x] Reproduce Haverly upper dojo contact on baseline `3ccdbbb4`. A held joystick stopped about 0.16 tiles from the outer edge. The painted inner face is 0.13 tiles inside that edge.
- [x] Reproduce overlap at the upper dojo bookcase whose front is at local y = 0.753. A build with oriented collision stopped the hero's foot center at y = 0.914 from the front and x = 6.950 from the right.
- [x] Inventory 181 public buildings and 223 floors. Verify the Haverly wall and both faces of the bookcase in Chromium and WebKit. Cross the Haverly training mat under held joystick input.
- [x] Compare quarter-tile reachability with the baseline. All 223 candidate floors have a starting position accepted by the continuous collision query.
- [x] Replay the connected-floor scenarios in Haverly, Kell and Highwatch after resolving overlap from the departing deck.
- [x] Recover the Crucible and Warm Hearth keeper approaches with a quarter turn of each dining table. Confirm the eight wall charts and eight shopkeepers through the existing browser scenarios.
- [x] Audit the 223 public floors and check the occupied wall and mounted bookcase faces through ordinary controls in Haverly.
- [x] Reconcile fitting reservations with visible bases and verify that actual walking routes reach all 41 endpoints flagged in the earlier audit. The chart also opens from its painted face by touch.
- [x] Check the integrated public and estate flights and the scoped dungeon fixture cases. Verify the existing gallery and recovery ward restoration cases in the browser.

The floor query takes a room, its venue where applicable, successive foot centers in local tile units and a radius. World callers adapt their actor coordinates at the boundary. Painted regional walls and collision share the same thickness. Supported props and rugs have no floor-level polygon.

## December 7 implementation decisions

- Keep fitting reservations for room generation. Runtime callers use the painted ground footprint where the fitter recorded a mapped reservation. Fixed terrain, gallery wells and stair state retain their existing collision.
- Treat the two sides of an occupied wall as part of the same solid strip. Preserve the aperture and the original interior interaction treatment for service counters.
- Move the Harbour Workshop anvil to the south of the cart opening. Preserve aisle clearance at compact shop chests and the regional bank desk beside a cellar approach. Turn the Crucible and Warm Hearth dining tables to clear the aisle to the keeper.
- On a regional flight, use the departing deck up to the lip. Keep perimeter and partition collision active throughout the sweep and check the destination floor and furniture before completing the crossing. Clear the ground approaches at the Waystone, Glowworm and Blotted Page by refitting furniture.
- Use the legacy sprite anchor for isolated estate rooms. Keep player-placed objects on their transformed floor geometry and update the lookup when the household record changes.

The public inventory counted 208 mounted bookcases, 118 catalog desks and tables, 28 fitted beds, 297 other sprite fittings, 83 measured solid fittings, and 177 legacy chest substitutions. The flooring controls include 83 regional carpets and 14 training mats. Loose display items, supported props and hidden replacements have no separate solid footprint. The measured wall survey and stable gates retain their dedicated collision. Combined verification covers the stair transition and remaining visual occlusion.

A matched desktop browser sample at 120 identical Aldermoot gallery positions measured a baseline p95 of 36.1–36.5 ms and 18.2 ms in both runs at intermediate integration build `5dc1770a`. Other browser tests were active. The sample does not establish final-build or physical iPhone performance.

## Dungeon secondary fixtures

| Region | Anchors | Painted base |
| --- | --- | --- |
| Bilge Vaults | 5 solid | Ballast barrel, with loose rope around it |
| Sunken Sluice | 3 solid | Iron valve and stone plinth |
| Old Barrows | 4 solid | Burial urn |
| Tanglewarren | 4 passable | Low roots and shelf fungi |
| Slagdeep | 2 solid | Loaded bogie, with loose clinker around it |
| Crystal Vaults | 3 solid | Resonator and stone bearing |
| Ice Halls | 2 solid | Timber bollard, with a passable ice apron |
| Sealed Stacks | 3 solid | Book press and timber feet |

All 32 floors and 56 mouths were swept at five offsets per mouth. All 22 solid fixtures have a route around at least one side, and previously reachable item, reward, gate and stair approaches remain reachable in the open and closed gate checks. The entity placement comparison found zero coordinate changes. The separate Bilge shortcut coil follows its gate in both states.
