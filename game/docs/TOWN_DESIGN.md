# Measured town design

Use this method for new or rebuilt towns. Tallyport is the first 2:1 design. The [Tallyport register](../src/tallyport_plan.js) owns the coordinates, dimensions, floor partitions, furniture, streets and entrances. The [implementation plan](plans/2026-12-03-tallyport-measured-rebuild.md) tracks release status.

## Survey the working settlement

Read the released world and record its source revision. Enumerate actual generated buildings, services and floor identities, including lots outside the city rectangle. Survey shore, water, rock, docks, bridges, ferry routes, landmarks, arrival, regional road junctions and dungeon returns. Record a northwest world coordinate and width × depth for every lot. Check each street and foundation against individual terrain cells.

## Establish the grid and scale

World X increases east and Y south. A W × D lot beginning at (x,y) occupies x through x+W−1 and y through y+D−1. Draw the same register north-up and from the game camera. At a 64 × 32 reference scale, a ground corner projects to (32(x−y),16(x+y)). Project height vertically from that point. Apply zoom, translation and inverse projection consistently to the scene, sign faces, touch targets and actors’ feet. Paths may curve and furniture may turn within a room. Their placement still follows the shared world axes.

Allow 1.50 m per horizontal tile. Review with a 1.75 m adult. Ordinary rooms start at 2.40 m clear and civic halls at 2.70 m. Working warehouses, stables and training floors can use 3.00 m. Allow 0.25 m for structure between occupied levels. Register floor elevations before choosing roof pitch.

## Lay out streets, doors and rooms together

Plan a clear walk from arrival to the square. Put quieter homes and patient rooms on side streets. Map cargo movements to working yards. For each opening record its wall, zero-based bay, span, threshold, first exterior tile, interior destination, purpose and sign bay. Count south-wall bays eastward and east-wall bays southward. Center each opening in its span. A single door is 1.00 m wide × 2.05 m high. Double doors are 2.40 × 2.40 m.

Draw every level in parcel-local tile coordinates. Record each room’s width, depth, origin, clear height and connecting openings. Subtract open courts from walls, upper floors and roofs. Keep furniture width, depth and occupied cells with the room plan. Leave space to use each object. Register the stair footprint, uphill heading, foot, landing and corresponding opening. Fit its flight into every linked level. Room dimensions describe gross planning modules where a curved perimeter cuts their corners.

## Author from the ground outline

Use one outline for foundation, exterior, interior, collision and occlusion. Register curved walls and door jambs first. Project the front, side and top of each surface independently. Register door leaves, lintels, sign faces, treads, risers, rails, furniture feet, piles and deck planks to their physical planes. Lift the occupied roof and lower foreground bays where they cover the character and nearby walking surface. At the southeast corner both faces can lower. Preserve collision through the transition.

Use regional painted materials and daylight. Add wear where it has a cause, such as polished thresholds, replaced boards or damp masonry at grade. Check the finish at the actual play scale.

## Check the assembled town

Compare the registered lots, door bays, routes and stair landings to the generated world. Walk from arrival through the square, approach doors on both orientations, turn a corner, use each service and walk each linked stair both ways. Include staff and actual furnishings. Check an upstairs save, an old surface save inside a moved parcel, dungeon return, regional gates and ferry. Check screen-direction controls and taps near the view edges. Open phone and desktop captures for the quay, street, cutaway, doorway, stair and furnished room. Record the released commit, verification and device limitations.

## Tallyport

The formal core is 53 × 36 tiles from (294,909) through (346,944). Keep the stable, tavern and three detached harbour premises on their surveyed outer lots. The square is 17 × 6. The three 57 × 3 piers meet the 8 × 77 quay. Preserve the Marigold arrival (288,931), ferry (289,973) and fishing stance (238,932). The westward piers read up-left with the 2:1 camera.

Keep the round Training Hall inside the 13 × 7 parcel at (329,922). The south pupil opening occupies bays 6–7 and the east exit uses bay 4. The 2 × 1 equipment rack moves to local (10,1). The 1 × 3 flight begins at local (0,2) inside its 2-tile-wide stair hall, clear of the curved shoulder. Keep its upstairs study gallery. The bank keeps its records cellar and gains an occupied clerks’ floor.
