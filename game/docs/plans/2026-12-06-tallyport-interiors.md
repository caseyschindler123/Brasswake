# Tallyport interior furnishing pilot

Status: local pilot for Coordinator review. Integrated base: `7b2a6fe`.

The scope covers 18 measured ground floors, five upper floors, the Counting House cellar, and Tallyport's architect. The named second-floor rooms and cellar keep their existing stair transitions. Unmeasured player-estate interiors use their saved furniture.

- [x] Register every enterable Tallyport floor.
- [x] Furnish the measured rooms using floor-specific wall placements, additions and existing service fittings. Add a mounted plan at the architect.
- [x] Paint tables and work furniture with visible diagonal depth. Fit occupied chairs to the casino patrons and bank record clerks.
- [x] Attach artwork to opaque bays and use cached floor light for hearths.
- [x] Capture all 25 floors at desktop size, with 13 portrait phone captures, street windows and occupied seats.
- [x] Compare walkable cells at the new fitting locations with the integrated base. Every previously reachable cell outside the new fitting footprints remains reachable in the measured floor audit.
- [x] Verify core tests, the bank and dojo tutorial scenarios, and the 32 MiB measured-building cache limit.
- [ ] Coordinator review of the pilot and the live captures.
- [ ] All-world expansion, after approval.

The measured fitting grid reserves whole tiles for new blocking furniture. Wall art takes no floor space. The viewport-scaled atlas crops are reused by the room renderer and follow its art version and cache budget. The hearth spill is part of the cached floor plane. Review chairs with the player nearby and through the street-facing window render. The whole-world waterfront browser test reaches both cutaways and times out on the subsequent movement into the Capital Inn courtyard in Aldermoot. The same step times out against the `7b2a6fe` runtime.

