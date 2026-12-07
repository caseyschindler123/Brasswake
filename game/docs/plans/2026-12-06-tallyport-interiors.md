# Tallyport interior furnishing pilot

Completed and published December 7, 2026 UTC. [First Steps release record](../RELEASE_HISTORY.md#first-steps)

The scope covers 18 measured ground floors, five upper floors, the Counting House cellar, and Tallyport's architect. The named second-floor rooms and cellar keep their existing stair transitions. Unmeasured player-estate interiors use their saved furniture.

- [x] Register every enterable Tallyport floor.
- [x] Furnish the measured rooms using floor-specific wall placements, additions and existing service fittings. Add a mounted plan at the architect.
- [x] Paint tables and work furniture with visible diagonal depth. Fit occupied chairs to the casino patrons and bank record clerks.
- [x] Attach artwork to opaque bays and use cached floor light for hearths.
- [x] Capture all 25 floors at desktop size, with 13 portrait phone captures, street windows and occupied seats.
- [x] Compare walkable cells at the new fitting locations with the integrated base. Every previously reachable cell outside the new fitting footprints remains reachable in the measured floor audit.
- [x] Verify core tests, the bank and dojo tutorial scenarios, and the 32 MiB measured-building cache limit.
- [x] Capture the review revision from within the bank, pilots’ loft, inn and harbour workplaces. Pair all eight chair headings with an empty and occupied view.
- [ ] Coordinator review of the pilot and the live captures.
- [x] The [regional interiors plan](2026-12-06-world-interiors.md) records the wider rollout.

The review revision adds workstations and document storage in the bank and harbour buildings, a chart and instrument work area in the loft, cargo groupings in both stores, and occupied and empty seating at the tavern and card room. Sconces and rugs leave the physical footprint intact. Desk chairs share the existing reservation, and their backs sort separately.

The measured fitting grid reserves whole tiles for new blocking furniture. Wall art takes no floor space. The viewport-scaled atlas crops are reused by the room renderer and follow its art version and cache budget. The hearth spill is part of the cached floor plane. Review the eight screen headings with and without the same seated actor. The chair's back and foreground arm or apron use two depth layers where the pose shows them. The whole-world waterfront browser test reaches both cutaways and times out on the subsequent movement into the Capital Inn courtyard in Aldermoot. The same step times out against the `7b2a6fe` runtime. The review revision preserves the previously reachable floor cells outside the new footprints and keeps each surveyed doorway and stair approach clear. The bank deposit, dojo reload, dojo movement, and measured-cache browser checks passed on the revised pilot. The final build passed the 24-floor measured survey and the physical stair test, including recovery ward save restoration and descent.
