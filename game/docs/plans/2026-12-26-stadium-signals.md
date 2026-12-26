# Stadium signals

Complex. Planned for the [outdoor meetings](../02_GAMEPLAY.md#11-dojos). A late or obscured start cue could mislead players during a live fight.

- [x] Trace entry, combat, settlement and gate return at source `209f0c38`. Check the [existing actor fits](../character-assets/motion.md#stadium-signals) and [painted style](../03_ART_STYLE.md#living-places-and-actor-readability).
- [x] Stage a visible caller, cloth signals and participants using the existing camera and simulation clock. Preserve the field controls, hit timing, result text, saved state and free practice.
- [x] [Renderer checks](../../qa/rules/stadium-signals.test.cjs) cover all eight grounds, an alternate parcel, interrupted and failed results, and the distinction between an ordinary bout and an award. Eleven checks passed including the [competition rules](../../qa/rules/pilgrimage.test.cjs). Forcing the award to appear on every signal in memory failed both new checks.
- [ ] Verify motion, legibility and access at phone and desktop sizes.
- [ ] Integrated review and publication by the project owner.
