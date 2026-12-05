# Tallyport camera and visibility

Requested December 4. The camera is shared by painting, interaction, navigation and touch input. An inconsistent transform can make a visible actor or door impossible to use. The later [streets and interiors release](2026-12-04-tallyport-streets-and-interiors.md) replaced this release’s map projection with a uniform top-down rotation and refined the door, stair and reveal rendering.

- [x] Reveal actual furnished space through opening doors. Keep occupied wall sections at full height and fade only foreground pixels around the hero. Check the adjustable radius and transparency, including the 80% default, and the dojo stair flight.
- [x] Align local map headings with movement. Pinch the camera from its existing baseline without resizing the HUD or leaking taps. Measure world and projected running distances.
- [x] Rebuild the Tallyport vessels against the harbour axes and check berths and access. Keep Steal in a stable slot for eligible thieves with reach-aware availability and accessible navigation.
- [x] Exercise real game touch, input, movement, settings and interactions. Inspect phone and desktop captures, run full verification and publish through the exact-commit gate.
- [x] Verify hosted identity, hash and live flows. Record release evidence.

Measured with eight joystick headings on clear Tallyport ground: 3.119 world tiles per second in every direction. At full projection this gives 70.6 logical pixels per second horizontally, 55.8 along either street axis and 35.3 vertically. The real-time route from the arrival pier to the dojo lesson passed in the production build with the camera pinched in. Device settings survived reloading. Steal retained its slot and Bag stayed tappable in portrait and short landscape layouts.

Stair review covers the approach, mid-flight and upper landing at phone and desktop sizes. The foreground reveal defaults to 32 logical pixels and 80% transparency. Settings accepts 16–64 pixels and 0–95%. Hulls, decks and spars were refitted for all five harbour vessels. The standing pier approaches serve the same arrival and ferry destinations.

Published and verified December 4, 2026 UTC. The public player pinched in at the pier, walked to the dojo and completed the lesson. The exact-source browser matrix and all hosted checks passed. [Release identity, hashes and device coverage](../RELEASE_HISTORY.md#tallyport-camera-visibility-and-harbour)
