# Living islands

[All topics](../README.md) · [Modules](../MODULES.md#living-islands) · [Movement](movement.md) · [Fishing](../systems/fishing.md)

Land on the shallow side of a key and walk inland from the boat. Follow the gravel trail to a lookout, sheltered inlet or cold lake. The same trail leads back to the boat. Check a green patch before fishing. The shallows by the boat and the water beneath a cliff may have different fish.

**Code** [Living Islands](../../src/world/living_islands.js) · [Boat routes](../../src/boat_routes.js) · [Water depth](../../src/world/water_depth.js)

**Checks** [Landing, return, slope and specialty water](../../qa/rules/living-islands.test.cjs)

## Routes

| Departure | Offshore outing | Remote expedition |
| --- | --- | --- |
| Tallyport | Lantern Key | Compass Crag |
| Brackwater | Crooked Spit | The Drowned Ring |
| Haverly | Pale Steps | |
| Four Fords | Split Shingle | |
| Cinderwick | Kiln Rock | |
| Kell | Kettle Reef | Sounding Spire |
| Highwatch | Seal Stair | |
| Aldermoot | Quill Bank | The Last Cairn |

Haverly, Highwatch, Cinderwick and Brackwater also have small three-island groups. A group shares one fishing allowance. Each offshore or remote destination has its own allowance across its banks and specialty waters. These sites keep their assigned regional identity even where the existing open-ocean cell belongs to a different region.

On the map, visit the offshore lead in the same region to reveal its remote destination. The island compass points to a suitable berth. It checks the current basin, ice, the hull and nearby boats at the beach. The player steers around intervening land and shoals. A blocked beach can lose its bearing until space opens up. Test a loaded boat at the landing and check that the player can return aboard.

## Terrain and fish

- Call `LivingIslands.prepare` for every generated world after fixed offshore sites and before hydrology and boat navigation. [Restore older households](../systems/saves.md) against those same 24 landings. Static survey controls define the shape. No per-frame terrain scan or stored copy of the world is required.
- Nearshore lobes extend into open ocean and leave pre-existing land in place. The creek channels keep their gaps. Respect occupied cells, ferries, bridges and earlier protected waters. The solid crest and the stone renderer share the same footprint. Register the prepared ridges with the existing ridge pass after ordinary ridge fitting so the path stays open.
- Apply `fitBed` after the base bed and shore field are ready. A broader shelf leads to a landing. The steep edge of the mountain lake and the outer wall at Sounding Spire drop quickly. Release the temporary distance field immediately. The fitted depth and tint use the same level. Include island landing points in the dry reach survey whenever the chart rebuilds it. Otherwise the isolated lake has a clear cast lane but no reachable patch publisher.
- Use `profile` after checking the actual water cell, ice and cast lane. Resolve eligibility, hull requirements and reservations through the normal fishing rules. An island label alone cannot unlock a catch. A sheltered bank has ordinary fishing even when a specialized site requires training. The cold freshwater lake at the Last Cairn is disconnected from the surrounding sea.
- A boat-water flood checks connectivity only. Check approach and departure using the hull at both ends of the voyage, then reboard after walking the bank. Repeat with a saved position and the full integrated terrain. A reachable cell can still have no active patch in a particular window.

## Decision log

- 2027-01-01. Planned for integration. Verify all 24 landing and return pairs on the generated surface and keep Split Shingle's dry route open beside the ridge.

- 2026-12-31. Keep island bearings local to the landing to avoid a long ocean route search. Bind new island terrain, fishing grounds, landings and painted ridge contacts to one map revision. Keep original land intact when adding coastal relief. Use a short sheltered shelf for boarding and distinct specialty water outside the landing.
