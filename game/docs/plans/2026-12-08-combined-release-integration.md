# Combined release integration

**Local and held.** Casey requested one release for the active projects. This integration is complex because the updated world, introductory routes, progression, SQL tasks, fishing and Developer Mode share state and entry points. The release coordinator owns the final candidate, CI and hosted verification.

## Release gate

Casey delivered the **full approved rewritten script** to the SQL story chat on December 8. The combined source includes the approved manuscript overlay from `209fe29d` (SHA-256 `038ea56ca81d676000296fbeca509bc47284766453b6ffb8b79557f6c520f48d`). The integration preserves the latest terrain and markerless fishing. Reports use spoiler-free counts and IDs. The coordinator verifies a fresh playthrough on the exact combined build and completes hosted verification.

## Source inventory

The [Eightfold first-play follow-up](2026-12-09-eightfold-first-play-follow-up.md) records the source intake and checks for the separately approved post-publication work.

| Scope | State |
| --- | --- |
| Published base and Aldermoot casino | Fetched `origin/main` at `8dd738fbfa79995019d067e85037f03540470d3c`, with its verified game build previously recorded at `66fdd516`. Aldermoot poker and the Capital Open are already in this base. |
| Central Lake, Developer Mode, fishing gestures, holds, optional finds, weight preference and studies | The tested local checkpoint `fc706baf702a98e1ed83043b3d6e64b65ca36041` is the common source. Preserve its historical saves and disposable practice isolation. See the [cargo and weight plan](2026-12-08-item-mass-boat-cargo-and-fishing-rewards.md). |
| New gameplay and SQL structure | Source `7c7f95147e918632a62d677f6925dcff25a57f0d` delivered tested mechanics. Its parent tree matched the existing integration tree. The local application at `eb383f8e` matched the source tree byte for byte. |
| Harbour and Marigold vessels | Tested source `cbc41448989515bed8cf78651de2badb2e57c64f` applied once at `614fa78c`. The alternate world-QA revision stays with its own bridge and shoreline prerequisites. |
| Ready documentation and existing art retirements | Progression documentation `add7eded` and `6414f3eb` and the coordinator workflow `abc55385` are included. The prior checkpoint already contains the approved skiff, larger hulls, town forage, fishing studies and the four Marigold asset retirements. |
| Geography, ecology and human fits | The local preview reconciles ecology `75740ffc`, expanded-world base and harbour fixes through `813a6150`, and offshore named placement `76c2a366`. Exact combined routes and fitting sources still need final acceptance. |
| River mouths and current | `21e98f3a` adds the three deltas, submerged silt, sandbars, calm reaches, rapids and river boundaries. `ee68c524` adds physical transitions and estuary blending. `f354e2e2` and `ff121fe0` add and taper the whitecaps. Fishing quota update `5a2ff0c3` maps the navigable stretch to existing daily allowances. |
| Riverboat | `37be8a13` adds the approved hull, grounding, drift, anchor, cargo and migration. The integrated manifest includes all eight hull views and matching masks. Developer Mode offers current and nearly full starts with ordinary anchor, hold and fishing controls. See the [riverboat plan](2026-12-08-riverboat.md). |
| Foraging | The local preview includes `0ee2e0ab`. Existing characters retain their ranks and stored progression keys. Wild gathering uses Foraging in the interface, and crops still use Harvest. |
| Approved catch and guide art | The cumulative build at `16900c9d` verified all 66 catch and 66 guide routes against the packed and offline manifests. |
| Fishing animation review | Casey returned the staged 288-animation set `37963cac` on December 8 because the strike read as combat and the rod was absent in idle. The staged set is superseded and excluded. Casey approved the corrected casting pilot's style. The accepted production registry and art are integrated through `09f46ad6`, with final review evidence at `6a24dd49`. The exact combined package still needs final gameplay and packed-art verification. |
| Completed manuscript | Integrated locally from the approved overlay. The source and packed script audit on `18e9af64` found zero retired-copy matches. The current scope still needs the full combined first-play and restore sign-off and hosted verification. |

## Local checks and final replay

Run focused rules and browser checks after each source lands. Exercise real fishing and cargo ownership, normal casino settlement, onboarding transitions, native SQL and Developer Mode routes. Confirm new scene art and navigation on 390×720 and desktop. Before the candidate is frozen, replay the approved progression study on its exact source, verify the completed narrative and older saves, and run the authoritative release verification. The published record belongs in [Release History](../RELEASE_HISTORY.md).

On desktop Chromium, a paired entry probe measured fresh entry at 18.8 s and saved-slot restore at 20.5 s on `317996ad`. Indexed lake obstructions and additional world-generation yields on `ab35863d` measured 16.6 s and 17.8 s. All 73 named waters and 297 place coordinates matched. `18e9af64` further splits scenery placement and indexes decoration occupancy. The ordinary restore test follows the existing 45-second loading panel and continues through the saved-character assertions.

An independent public-input replay on `18e9af64` passed fresh arrival, real console SQL, progression, backup export/import and saved-slot reopening in desktop Chromium and 390×720 WebKit at the repository's action and expectation limits. `67e5b021` changes the disposable riverboat preset and its tests. It passed 106 focused checks and the built retired-copy audit.

### Planned fishing acceptance

- On combined terrain, ordinary shore and pier play and an occupied boat must each be able to cast on a visible natural highlight. Verify that target water is at least two tiles out from land. Developer Mode starts should use the same eligible highlights and native cast action. Check a fresh Tallyport beginner on the quay, Reid's pier lesson and a starter skiff.
- Verify that both play modes omit the old fishing water medallion in the scene. Tap to cast and hold to inspect a visible ripple. Replay pier lesson credit, the water-inspection order and the Fishing Waters field guide.
- After a successful set, submit the ordinary landing SQL. Verify that the gameplay camera shows the rod bent during roughly 1.5 seconds of reeling before the catch appears. Record timing and visual evidence on 390×720 and desktop. The SQL result must govern landing and its receipt must settle once.

In local preview testing, WebKit at 390×720 rendered 38 rod frames across 1,477 ms before a landed catch on `f973374c`. Desktop Chromium rendered 34 rod frames across 1,432 ms on `f67b252b`. The Highwatch skiff sailed five tiles out and back through ordinary input on `f973374c`, landed at its original public berth and opened the dock seller. The updated Foraging and inland-bank source at `209fe29d` passed 62 focused checks, including legacy ranks, and native Wild Foraging, harvested oats and planted-row care.

### Planned river acceptance

- On the final generated surface, take the riverboat through all three river mouths in both directions using normal controls. Verify dry foot approaches, connected water and hull clearance across branches, sandbars and bridges. Check that rapids occur at actual narrows and calm water reads clearly in wide reaches on 390×720 and desktop.
- Check that other hulls ground safely at the river boundaries and that their ordinary coastal destinations and lake launches remain reachable. Verify downstream drift with the riverboat unanchored, a stable legal cast and real SQL while anchored, a usable cargo hold, and the reduced speed at sea.
- Extend the existing Developer Mode fishing and boat setup to offer an owned riverboat and a nearly full riverboat hold. Exercise anchoring, casting, settlement and unloading through the same live controls in the disposable world. Rerun the combined economy and leveling replay with the measured sea speed, cargo capacity and reachable routes.
- Compare legal named waters, dry casting stances, stock quotas and reachable fish habitat across the changes. Verify the Tallyport starter waters and their distinct allowances through ordinary play and Developer Mode. Reopen an owned boat with a paid cast and a pending landing to verify the original hull, receipt, expiry and single settlement if the changes move any of those coordinates.
- Replay the fresh arrival and teaching routes on the exact combined build with the implemented manuscript. Report only spoiler-free route and result counts.

## Release intake and source freeze

The local branch includes schools, the one-trip skiff charter, prospective trophy prices, and the quiet-day beginner delivery. The final economy study at `c4f302d5` reviewed 18 positions across 96 time phases using existing quota keys. See [the fishing and vessel plan](2026-12-08-central-lake-and-fishing-records.md). Native boundary checks cover shore and boats, including an exactly five-tile paid cast delivered to the original drifting riverboat and a distant attempted cast that spent nothing.

The accepted fixed crossings include a continuous dry road from both banks. Market Bridge still opens for eligible vessels. The late corrected approaches were integrated at `3997060d`. The painted wildlife and canopy flyaways, and [the approved wild plants and crop stages](2026-12-08-painted-world-plants.md), are included. The current-engine battle study adds a focused CLI and paired replay without changing combat rules.

The combined branch includes the phone keyboard visibility repair and the verified farm-market browser approach. Local phone-sized Chromium and WebKit passed the keyboard, farm input and ordinary save-restore checks. The final package and hosted gates remain open. The release will use one parent on fetched main with a tree matching the tested combination. The original and composed sources remain traceable in the package inventory. Earlier release history remains in [Release History](../RELEASE_HISTORY.md).
