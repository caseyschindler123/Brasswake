# Pilgrimage • Eight towns on foot

**December 23, 2026 Pacific · complex · approved design in local implementation · unpublished**

One pass with the [whole campaign](../2026-12-22-pilgrimage-release.md). Use the [coordinate register](../../../src/pilgrimage_town_plan.js) with the [grounds](../../../src/pilgrimage_competition_grounds.js). One tile is 1.5 m. Preserve building identities, entrance wall, span and footprint when moving a lot. Keep the river, banks, major spans, market greens and ferry sites. Protect housing and existing saves.

| Town | Moves | Stadium NW and footprint | Gate approach | Everyday journeys |
|---|---:|---|---|---|
| Tallyport | 10 | 1016,2067 · 18×17 | 1025,2084 south | Quay to bank, north to Maps opposite bank, three clear tiles, new garden by healer, stable yard, homes north. Plans by hall. Cards near inn. Move quay warehouse west. Workshop and shop on eastern trade lane. Monastery off river. Both stream links open. |
| Brackwater | 1 | 1668,2672 · 18×18 | 1677,2690 south | Keep 14 raised lots. Extend walks around bank to Maps and along southern health and guild services. Form a dry queue and perimeter road. |
| Haverly | 1 | 1426,1892 · 20×20 | 1436,1912 south | Move stable north for turning room. Share yard with Maps. Keep green clear and send crowds east. |
| Four Fords | 0 | 1113,1680 · 18×20 | 1122,1679 north | Connect both markets via ramp feet. Keep West, Guild, Market and Lake Gate open. Reach southern ground from stable road. |
| Cinderwick | 4 | 299,1307 · 21×21 | 320,1317 east | Protect weighing yard, hall passage and farm walk. Three-tile approach across from monastery. Move shop off water, shift Plans and rehouse one family. Move lamps and cairn. |
| Kell | 4 | 1543,1068 · 24×22 | 1555,1090 south | Rail 2.16 m hall edge, keep side stairs clear. Northwest healer and homes, Maps near stable. Lower street bypass. |
| Highwatch | 3 | 1508,394 · 21×21 | 1515,415 south | Stable north, Plans west of workshop and inn northeast. West approach avoids narrow strip behind healer. |
| Aldermoot | 3 | 962,737 · 29×24 | 976,761 south | Keep 20×16 field and both city axes. School west, two homes on southwest street, clear arrival of lamp and keep east return. |

## Integrated survey, December 24

On the hotfix base the first generated world used an alternate Four Fords site and lacked the Kell deck. Keep the authored rural sites in place. When the incidental Four Fords find already fell back into the official pitch, rehouse it with its marker and clear approach. Turn the Kell trail one tile later to retain the rock and the crossing.

The seeded local world (196417) now has eight surveyed stadiums, eight practice rings and four plank bridges. Running the [street assertions](../../../test/browser/regional-towns.js) on generated data found zero errors across 189 doors, the marker, crossings, and two-way routes to all 16 gates. This checks coordinates and routes. Still walk the streets on loaded characters, inspect movement and art at game scale and show Casey the stadiums during play before release.

## Stadium review, December 24

Casey approved all eight stadiums as shown in the 40-image in-game gallery on December 24. The approved set includes the revised gate sightlines. Retain personal review for any material visual revision. No physical iPhone review is implied.

In the first scheduled matches the player's feet overlapped the gate canopy. Use a separate rail position, three tiles along the fence or five at Aldermoot. Keep the entrance aisle available. The three-profile board and return check passed before the final tree adjustments. Seed 196417 passed again with the six dry sightline positions checked. The town survey checks both positions and verifies the one beside the rail is free. Reserve the dry [gate sightlines](../../../src/pilgrimage_town_plan.js) at Tallyport, Brackwater and Highwatch where the camera projected foliage over players and boards. Preserve water, property, occupied sites and landmarks.

For Casey's review, the local Chromium gallery uses disposable characters, a scheduled meeting day and the actual board action at each site. The fixture positions the character at each approach. It does not establish that an unassisted player can walk the entire route, qualify, compete and win. Show the gate, spectator view at desktop and two phone sizes, and a wider view. Record personal approval separately. No actual iPhone evidence.

## Local source, December 23

Town generation, entrance and stair registration, boardwalks, Kell rail, Tallyport garden, tournament seating and boards, four plank spans and regional position revision 2 are in the isolated worktree. The placement rules reserve an alternate site for property conflicts. Verify the final terrain and population order against the hotfix handoff.

New coverage awaits execution. [Survey geometry](../../../test/pilgrimage-town-layout.test.js), [position conversion](../../../test/pilgrimage-town-save.test.js), [plank crossings](../../../test/plank-crossings.test.js) and [loaded towns](../../../test/browser/regional-towns.js) supplement the existing save, route and measured building suites. The browser case compares the generated streets to an independent [189-door survey](../../../test/browser/pilgrimage-doors.json). Capture the active bouts separately. No loaded-world, device or performance result yet.

## Acceptance and evidence

- Survey 1 at 63819bab gives 181 entered buildings, 189 doors. Nine face another lot within three tiles. Two face water. Maps at 993,2096 has one dry step, water east and a bridge 3.75 m up. Proposed Maps is at 967,2089 with door at 971,2095. Check all openings and both leaves in generated worlds with player radius, service routes, signs, stair returns, chart travel, wandering workers, ferry access and no solid scenery blocking the walk. Keep Kell's planned turn.
- Fit the four plank decks at 1027,2106 (3×2), 1035,2088 (5×2), 1452,1449 (5×2) and 1497,1203 (3×2). Join both approaches on dry sills, keep water visible below, rails at the sides and no middle pier. Preserve the raised boardwalk span and fords.
- Check official and practice pitches in both directions. Walk the gates with and without a crowd. Check cover, sight lines, rails, tier depth, returning after a bout and scheduled exhibitions. Show Casey actual 390×720 and desktop views for every town without story or discovery spoilers.
- Restore old street, interior, upper floor, estate and mounted positions, including overlaps, interrupted writes, repeated loads and all five slots. Verify street and arena exemptions for existing property, backup and downgrade safety before release. Storage and identity changes require full verification.
- The desktop planning grid connected all doors and gates. This is design evidence only. Repeat the old and new controls, generated-world, browser, device and performance checks after resource handoff. Preserve any failures. Keep formal evidence, registration, assembly and publication behind the existing hold.
