# Stadium signals

Complex. Shipped for the [outdoor meetings](../02_GAMEPLAY.md#11-dojos). A late or obscured start cue could mislead players during a live fight.

- [x] Trace entry, combat, settlement and gate return at source `209f0c38`. Check the [existing actor fits](../character-assets/motion.md#stadium-signals) and [painted style](../03_ART_STYLE.md#living-places-and-actor-readability).
- [x] Stage a visible caller, cloth signals and participants using the existing camera and simulation clock. Preserve the field controls, hit timing, result text, saved state and free practice.
- [x] [Renderer checks](../../qa/rules/stadium-signals.test.cjs) cover all eight grounds, an alternate parcel, interrupted and failed results, and the distinction between an ordinary bout and an award. Eleven checks passed including the [competition rules](../../qa/rules/pilgrimage.test.cjs). In-memory faults forced an unearned award, an early background bout, cropped flags, a signal hidden by desktop controls and a presentation behind the board. The checks detected each one.
- [x] Verify motion, legibility and access at phone and desktop sizes on `f3a9158e`.
- [x] Integrated review and publication by the project owner.

## Local review

The first WebKit pass showed a departing opponent twice when a background bout started immediately. The separate synthetic award probe also lacked combat preparation and stopped the loop. The corrected probe uses the normal opponent configuration. The scene now waits for the departure before restarting the background bout. An explicit spectator request takes priority.

Review of the revised staging found a cropped signal in a wide stadium, a gate facing the other way, and overlap with navigation. The first flag now fits beside the starting player on a phone. The signal moves along the rail as the viewport widens. The gate scene stays opposite the board and raises the book above the tracking arrow.

The local probe extended [grounds and crossings](../../qa/journey/grounds.cjs) in disposable browser contexts. On the final source it passed in 73.4 seconds on 390×720 WebKit and 59.4 seconds on 1280×800 Chromium. With lesson and calendar prerequisites prepared, the player used the real board, entered, took the field and conceded. A separate scene probe supplied synthetic result events to inspect the award. The character earned no marks in that probe. Some actor frames loaded late on immediate jumps between regions. A foreground roof briefly hides part of the departing opponent at the largest gate. The book and seal remain visible. Physical phones and alternate zoom levels remain unverified.

[Verified release and limits](../RELEASE_HISTORY.md#living-story-and-named-encounters) · December 26, 2026 UTC.
