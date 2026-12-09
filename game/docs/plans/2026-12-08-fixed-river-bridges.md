# Fixed river bridge rollout

Casey approved the weathered Four Fords–Cinderwick example at `62cd78e8` and requested the same design at the other seven fixed spans. Applies to the [eightfold world](2026-12-08-eightfold-world.md). Coordinator owns the combined release.

**Classification.** Complex. Tallyport's North Street and Harbour approach grades share constrained street and parcel space. A brace that fits the banks also needs to leave a clear swept hull below it.

1. Survey all eight fixed spans on the approved runtime. Record each bridge's shore, route, dry approaches, water width and nearby town footprints.
2. Reuse Four Fords' braced timber span, weathered stone stairs and flush landings. Keep the existing road alignment where the survey fits. Seat the stairs beyond any older pools at the riverbank and connect both feet to existing dry roads. Check approaches and support footprints against the actual dry ground. Keep a level deck and 3.5 tiles of clearance along the central channel. Place the timber braces near the banks and register their lower clearance where they project over water.
3. Verify each generated crossing from bank to bank and both ways by riverboat. Check the timed Market Bridge on the same build, ordinary pedestrian and boat input, known fishing eligibility, parcel access and boundary rendering. Open 390×720 WebKit and desktop screenshots of all eight fixed spans.
4. Register the approved sample and the checked rollout in the local queue, then give Coordinator the exact source, dependencies and evidence. Combined CI and publication remain with Coordinator.

## Status

The approved example and seven remaining spans are integrated and queued. The combined source `0b13455e` passed the all-span dry approach regression in desktop Chromium and the matching generated map audit in 390 × 720 WebKit. Both profiles found 16 dry approaches and a two-way full-hull passage at every fixed span. Native controls confirmed the repaired Four Fords–Aldermoot crossing on foot and by riverboat in both profiles. The Market drawbridge also passed through play on the same package in WebKit. Nearby Harbour Bridge foundations and approaches passed the parcel survey.

The predecessor `e995e29b` passed 90 focused tests and native desktop crossing in both directions on foot and by riverboat at all eight fixed spans. Its ancestor `26f70e52` passed the full local core and packaging check. The later bridge bank fitting was checked against the local build. Phone-sized WebKit ran on the workstation. Coordinator owns exact combined CI and hosted verification before closing this plan.
