# Worldwide interiors

Completed and published December 7, 2026 UTC. [First Steps release record](../RELEASE_HISTORY.md#first-steps)

The worldwide pass starts from the integrated First Steps revision `6a37ba9`. The Tallyport pilot covers 25 floors, and the second pass covers the other 198. Player-owned rooms stay governed by the player's saved placement and customization. Closed exteriors keep their exterior-only role.

| Scope | Furnishing direction |
| --- | --- |
| Brackwater | Reed looms and covered basket work, drying lofts, elevated chests and marsh paintings |
| Haverly | Fleece scales and sample books, wool factor and counting spaces, pastoral paintings |
| Four Fords | Wheel repairs and relay work, traveller seating, bunkrooms and crossing charts |
| Cinderwick | Copper assay benches, locked records and tool storage, furnace paintings |
| Kell | Lapidary benches, atlas and book storage, readers’ arrangements |
| Highwatch | Weather desks and contour charts, shelter hearths, pass paintings |
| Aldermoot | Seal presses and bookbinding, legal and trade desks, ceremonial and guest arrangements, furnished city homes |

A floor starts with its existing service and resident layout. Furnishings are selected from room-specific plans, then fitted to local space. Offices group working surfaces, ledgers and chairs. Guests get a bed and storage. Working halls retain clear transport lanes and training mats. Compact homes reuse reserved furniture space and use an opaque wall bay when placing a floor object would obstruct a route.

## Scale and placement

A follow-up tracks [painted-base collision and access verification](2026-12-07-interior-collision.md).

- The projection uses 16 logical pixels per tile and three backing pixels per logical pixel. Tallyport’s measured reference is 1.5 metres per tile.
- Regional ground pieces declare painted horizontal span, visible height, and physical width and depth. Typical desks reserve approximately 0.82 × 0.72 tiles and show 1.24 metres of desk and fittings. Case furniture is approximately 0.77 × 0.47 tiles and 1.62 metres tall. A blocked placement reserves its own tile at the existing movement clearance.
- Empty chairs and actor-centred occupied chairs keep distinct placements. The arm, apron or back may render in front of the actor according to direction. The actor and chair share depth at the same ground contact. Grouped chairs tuck into the desk's reserved tile.
- Framed art and sconces project onto inner wall faces outside openings and share the wall’s cutaway. Hearths occupy the solid perimeter strip and cast a floor glow. Rugs are clipped to the footprint.
- Native painted atlases supply the regional trades, frames and common furniture. The regional atlas is loaded when its art is first needed. The existing surface and window caches retain their budgets.

## Validation

- Compare ground and upper room approach graphs while reserving each fitting. Protect stairs, doors, existing fittings, and staff interaction cells.
- Enumerate every regional ground floor, loft and cellar. Record mounts, physical fittings, seats and contents in the review gallery.
- Review full-floor desktop images and close views of distinct workstations, stone and timber walls, furnished narrow homes, a cellar, and an occupied table. Include representative portrait images.
- Exercise regional routes, windows, cache limits, venue services, poker and saved homes through their existing entry points.
- Keep the world change queued with both approved Tallyport commits as prerequisites.
- Register both painted furnishing atlases in the packed-art manifest. The production build includes them in its offline manifest. Retired dojo art stays excluded.

The second review adds archive aisles, reading desks and maps to the civic lofts, raised council furnishings and benches on the sides of the ceremonial aisle, grouped strongboxes in the bank cellars, and table-facing chairs in the Aldermoot poker gallery. The Palace audience hall centers a raised seat on the original runner, with four matching benches flanking the aisle. Clerks and the wall-backed bookcase occupy the east wing. The stairs face toward the entrance and the runner ends at the dais. The eight Map Rooms each have one interactive chart mounted on a real wall bay with a reachable entrance-to-chart route. The Grand Atlas display retains its interaction on a diagonal table with a projected map surface. Larger stock homes gain a sitting or reading group where space allows. Wide or tall furniture checks its floor support and its clearance from partitions, including upstairs. Player-owned houses continue to use saved furnishings.

The live review inventory matched all 198 regional floors to the room register. Every floor had an art mount and placed, upgraded, or wall-mounted furniture. The audit found no blocked new furnishing approaches and counted 65 occupied chairs. Review captures cover all 198 regional floors, with eight close-ups and seven portrait views. The measured building cache, eight town routes, household and regional windows, Council Palace floor, venue services, and Aldermoot poker checks passed in desktop Chromium. All 3,149 packed art entries matched the bytes and hashes in the production offline manifest.
