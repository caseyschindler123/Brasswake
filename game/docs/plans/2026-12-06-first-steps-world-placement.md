# First Steps world placement and collision

Completed and published December 7, 2026 UTC. [First Steps release record](../RELEASE_HISTORY.md#first-steps)

## Scope

Use the projected tile center when checking surveyed foundations against the player’s feet. Keep each surveyed wall, door opening and angled recess in its existing outline. Check the Haverly bank wall from the street and walk through the registered door in both directions.

Place Odalys on Quay Street near the guildhall. Keep her outdoor chapter-master key `1.0` and her indoor `odalys` interaction. Keep one presentation active while the dojo is occupied. Show her indoor nameplate while the player is nearby, including after the normal label timeout.

Label Haverly’s bank Wool Bank. Identify bank service on the public signs and chart while retaining the other towns’ Counting House names and existing destination and venue keys.

## Verification

- Passed 37 focused movement, estate, town-plan, architecture and First Day unit checks.
- Passed native walking against Wool Bank’s wall and through its doorway in both directions. Passed opening practice from Odalys’s persistent nameplate. Reviewed the Quay Street, dojo, wall and doorway captures in Chromium at 390 × 720 and 1280 × 800.
- Passed the existing eight-town audit of 189 entrances and the Kell stairs in phone and desktop Chromium. A surface placement scan found a clear adjacent approach for the stationary chapter and service actors it checked.
- Passed the phone Chromium checks for Haverly’s walk-in landmarks, displaced saved-house recovery and dojo practice re-entry.

The phone captures use a browser viewport. Physical devices and the complete integrated first day remain outside this local verification.

## Full placement audit

Run `node test/audit-world-placement.cjs <report.json> [capture-directory]` from `game/` against a build served by `node test/server.js`. Use the same `BW_TEST_PORT` for both and set `BW_PLACEMENT_PHONE=1` for the 390 × 720 capture. Inspection hooks run exclusively in the script's disposable browser context.

The audit checks authored surface spawns, home points, named venues, available patrol steps, public routes, upper rooms, cellar rooms, all dungeon floors, both dojo rosters and visiting fighters, the guided training-hall approach, and Marigold crew placements. For patrols it enumerates the local legal graph and calls the public-walk route builder. Camp checks include authored candidate spawns as well as the live encounter sample.

The exterior sweep uses the rendered wall planes of all 272 seeded parcels. It also checks the shared renderer and collision trace for all 33 estate blueprints. It found 158 wall crossings in a first pass, chiefly at courtyards and tiled shared or recessed walls with usable paving on both sides. Collision now registers those rendered edges. Doorways use the existing apertures and the sweep leaves true open recesses intact.

Brackwater’s candidate now stands on the connected market walk. Town pedestrians and specialists with obstructed or isolated placements use nearby approaches. Cinderwick and Highwatch Map Room staff now stand beside reachable floor cells. Public walk routes honor the physical wall and grade checks, and the companion waits outside the dojo. Humanoid encounter spawn selection requires room for a patrol step.

The report lists ferry landings and seated residents separately. Four indoor staff members have usable approaches and no safe alternate patrol cell. The audit also tries gated dungeon approaches with their gate cells open. The live screenshots sample occlusion at flagged locations in both viewport sizes. The measurements cover one seeded world, bounded route graphs, and the listed quest and venue variants.

### Final counts

| Coverage | Result |
| --- | --- |
| Actor instances | 904 total, with 607 on the surface, 67 upstairs or in cellars, 134 in dungeons, 85 in dojo rosters and visitor variants, 10 across Marigold states, and one guide approach |
| Homes and patrols | 278 homes, 413 wandering actors, and 259 stops from 93 public walkers. Five camps supplied 73 authored spawn options for eight humanoid groups |
| Exceptions | 72 seated residents, eight ferry landings, four stationary indoor duties, and two dungeon approaches reachable after opening gates |
| Seeded building exteriors | 272 parcels and 6,016 wall segments. Of 13,563 samples, 484 starts already overlapped collision. The remaining 13,079 could start and zero crossed a wall |
| Estate outlines | 33 blueprints with 33 registered doors, 231 wall edges and 693 blocked crossing samples |

### Wall reachability follow-up

The local wall index records both directions of each blocked paved link. Surface and venue floods consult that index, and the audit seeds a room only from street approaches reached by the surface flood. Comparing the earlier and corrected surface floods identified 87 tiles that were reachable only through a wall. All 188 directed links agreed with actual movement. The repeated NPC and wall audit returned zero flags.

Contact checks the wall geometry along the line to each eligible interaction face. A browser regression compares tile-only contact, movement and conversation at the Reedworkers’ Hall courtyard, then checks a nearby open approach.

The release record above covers integrated verification.
