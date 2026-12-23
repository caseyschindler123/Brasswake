# Mountain approaches, riding and shallow water

**[Published and verified December 23, 2026 UTC](../RELEASE_HISTORY.md#movement-and-audio).** Casey approved seven movement comparisons. The combined release preserved the Gameplay Updates controls and shipped the movement changes with the complete audio catalog.

**Complex · Clips approved December 22 · Released December 23, 2026 UTC**

The player needs to be able to read a safe path from the terrain, recognize the same person on foot, in the saddle and in deep water, and cast a rod with both feet planted in the shallows. A change to mountain collision can strand existing characters. A broader definition of dry ground can admit boats or open fishing from deep water. Keep those changes separate.

## Ownership and boundaries

The study used `02417690`. Casey approved seven side-by-side clips on `c91fe0f9` and requested automatic Everyday deployment after Gameplay Updates. Integration preserved the minimap, labels, combat and pause changes from that release.

| Step | Owner and work | Observable checks | Status |
|---|---|---|---|
| 1 | Coordinator records unchanged controls at a fixed camera and viewport. | Use the same actor, route and input on both revisions. Keep ordinary running visible for scale. | Control captured |
| 2 | [Terrain specialist](2026-12-22-movement-terrain.md) compares projected ranges to blocked ground. | Walk into faces from several directions, pass behind peaks where appropriate, check slopes and exits. Verify routes, stairways, caves, water and saved positions. | Integrated and tested locally |
| 3 | [Player sprite specialist](2026-12-22-movement-sprites.md) measures the horse, rider and swimmer against the running character. | Check cadence, planted hooves, rider contact, head and torso sizes, both bodies and all headings. Preserve speed, equipment, other mounts and scripted rescue. | Integrated and tested locally |
| 4 | [Water specialist](2026-12-22-movement-water.md) fits the waterline, splashes and rod access to legal wading. | A stationary character stays immersed. Footfalls disturb the water. Aim, cast, reel and leave normally. Check swimming, stamina, current, ice, boat and bridge boundaries and reduced effects. | Integrated and tested locally |
| 5 | Coordinator connects playable swimming and shared test registration, integrates the three edits and checks crossovers. | Compare a dry run with riding, a bank crossing with a cast, and mountain contacts with intended paths. Check phone and desktop, WebKit, performance and save compatibility. | Seven comparisons completed |
| 6 | Casey reviews before and after clips. | Record review revision and requested corrections. Repeat affected comparisons after changes. | Approved on 22 December |
| 7 | Coordinator checks final scope against the preceding release, selects tests, verifies the candidate and checks hosted play. | Record exact selection, local results, Actions runs and published identity in [release history](../RELEASE_HISTORY.md). | Rechecking the combined release on the verified Gameplay build |

## References

Follow [world travel](../01_ARCHITECTURE.md#shared-world-calendar-and-travel), [mount registration](../character-assets/mount.md), [the gait register](../character-assets/gait.md), [mountain terrain](../MOUNTAINS_AND_CAVES.md) and [gameplay](../02_GAMEPLAY.md). The visual review uses gameplay captures and separate performance measurements. A controlled frame sequence alone cannot establish real device performance.

## Reproductions on the unchanged game

The control runs used a synthetic character with a held joystick in 390 × 720 Chromium at default zoom. A fixed 30 Hz step schedule makes route comparisons reproducible. Suppressing unrelated creature pursuit keeps the actor on the same route. These captures show visual behavior and simulated movement. Use ordinary clocks separately for frame cost and asset readiness.

- The camera projects the horizontal base of a range along the world x axis. The collision profile also extends in world y, while the painted relief rises vertically on the screen. The difference grows with distance from the base. Inspect the walkable face separately from the height of the peak.
- At Highwatch, starting at (1591, 447) and walking north stops at y = 445.66 beside a boulder. A larger approach from (1815, 355) stops at y = 351.66 with the player hidden. In the volcanic region a run east from (252, 1372) reached x = 278.93 while crossing the visible face of a range. Midway through the run the player disappeared behind solid-looking crags. Preserve the open route and make the footing legible.
- On the same open route near the lake, running and riding gave different apparent body sizes. In one cold walk-to-gallop transition the horse disappeared on samples 47–49 of the recording. The rider was visibly running on foot. The comparison must check every transition sample as well as steady state. The number of affected frames depends on load time.
- The eastbound lake approach from (1100, 1603) showed a dry shadow under a standing player in the shallows. Crossing into deeper water changed the pose. The return path reached wading again. Check both directions, stopped poses and an actual cast from a planted stance.

The field comparison uses existing assets. Source registration and projected ground contact must agree across both bodies, idle and movement, rod, cloak and robe. Use the foot origin as the waterline reference. The visible edge can move as a foot lifts. Keep scripted rescue timing separate from gameplay swimming.

## Local review · 22 December

- Sprite source `2d3b842c` integrated as `45d2003f`. Independent Chromium comparisons covered 768 motion, 96 clothing, 768 fishing, 961 activity, 384 swim and 1,344 mount checks. The 390 × 720 and 1280 × 800 comparison boards were opened. On the two controlled riding routes the original character reverted to a runner for 3 of 172 and 9 of 190 frames. The mounted pose remained visible in all 362 preview frames. The controls use a matching prior mounted pose. The first mount without any matching cached pose remains dependent on image availability.
- Water source `8e800a63` integrated as `3b1a39f5`. Two focused Node runs passed all 64 and 128 checks respectively. All six combined movement cases passed in emulated phone WebKit. One earlier capture selected a patch off the edge of the portrait viewport. The fixture now filters candidate points using the visible canvas and checks the final tap again. A fresh portrait catch awarded one fish after a correct answer. Stepping into deep water before reservation spent nothing. The fishing footage records the world layer with a controlled eligible draw. The query panel is outside the canvas.
- The first rock preview restored player visibility but repeated grey stones and showed abrupt seams. The updated surface uses regional material on both original routes. Keep the earlier controls. The full scene includes foreground branches at the small Highwatch boulder. At the stop both stone draws precede the player. A plant still covers part of the character.
- Automatic scope on `3b1a39f5` selects Comprehensive. The source scan includes identity references in the field renderer even though the persistence and identity implementations are unchanged. The release tooling owner is reviewing how to recognize purely visual lookups. Use the verified selector after handoff and repeat the automatic check on the actual combined change after Gameplay Updates ships. Register the new feature tests and retain every existing safeguard. Physical phone testing remains open.
- Compared frame coordinates on 281 Cinderwick, 110 snowy slope, 106 boulder, 172 riding, 190 gallop and 214 water frames. Both builds had exactly the same world position at all 1,073 samples. The seven local clips include a separate fishing demonstration in real time. They show visual movement in the relevant feature builds at 390 × 720. A 30 Hz playback schedule cannot measure performance on a phone.
- The combined build passed 44 focused Node checks, including the edge projection, movement, stance, compatible saves and automatic selection. Reviewed desktop standing and swimming captures at 1280 × 800. A comparison viewer allows full speed, half speed, cue points and individual frame steps.
- Terrain source `d3a41889` has the same renderer as the three terrain comparisons. Five phone Chromium checks passed. The geometry inventory sampled 71,610 exposed edges and found no mismatches. The original 205 ranges and all retained rock props still use their fitted ground cells. Checked the desktop volcanic approach and snowy stop. The older travel tests passed on three selected desktop routes.
- On the Highwatch west approach two emulated phone WebKit measurements had median frame intervals of 81 and 79 ms on the control and 94 and 95 ms on the revision. The host was running other work. The matched follow-up found that reducing the reveal canvas improved three of four laps. See the [terrain timing record](2026-12-22-movement-terrain.md#local-implementation-and-evidence).
- All seven video files decoded completely. Verified clip selection, cue points, half speed and frame steps in Edge at phone and desktop sizes. Casey approved the seven comparisons without changes. Keep the prior release and this work separate.
- The three new browser files register 11 scenarios on each of the three profiles. All 11 passed in desktop Chromium with one worker across the initial ten and the added boulder order check. The release matrix included all 33 combinations.

## Combined release · 23 December 2026 UTC

Gameplay Updates shipped at `f974a9d8`. Integration followed its documentation closure `ea8e6c9e`. The release included the approved movement work from `408a7f8d` and the [Highwatch reveal](2026-12-22-movement-terrain.md) from `a94b35e4`. The reveal used 182,280 bytes of scratch space on arrival, down from 1,883,736. Three of four matched laps improved by 2–3 ms. One was slower. The comparison showed rounding at the crop boundary of up to three RGB levels and no visible seam. The original endpoints were preserved.

All five audio changes shipped together, including the inventory transport and stock interaction fixes. The production audio and isolated WebKit mute checks passed. A desktop fishing input missed the second hook window under parallel load. The entire five-case group passed on a single unchanged replay.
