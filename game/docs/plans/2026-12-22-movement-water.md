# Shallow water and fishing on foot

**[Published and verified December 23, 2026 UTC](../RELEASE_HISTORY.md#movement-and-audio).** The player can stand and fish in open shallows. Wading hides the lower legs and adds splashes before the transition to swimming.

22 December 2026 · **Complex · Shallow water and shore fishing**

Base `02417690d77264d317e38b87fff0d97f61639a55`. Implementation approved on an isolated branch. Casey must approve side-by-side clips before any deployment.

The player should see the water rise to the knees while walking in from a beach, stand in it without a dry shadow, and fish from that stance. The main risk is that a broader definition of shore could silently change chart routes, fishing patches, legacy cast recovery or boat access. Visual blending must never grant footing or postpone stamina cost.

## Findings at the base

- [Water movement](../../src/scene_water_locomotion.js) samples fractional feet through [WaterLocomotion](../../src/water_locomotion.js). Scene tile centers are integers. The adapter adds half a tile for Hydrology. Mounted shallows also return `wade`. The flag `P.wading` includes `ride-water`, and paused input can skip updates.
- [Scene drawing](../../src/scene_b.js) around lines 4382–4443 and 4508–4539 draws a moving ellipse behind the actor. Idle legs have no water treatment. Check both the registered and doll shadow paths. The rod reads the last hero layer and its palm after projection. [Tallyport projection](../../src/scene_tallyport_view.js) treats layer coordinates as numbers, so a contact callback inserted before projection can lose its function.
- [Fishing origin](../../src/scene_personal_boats.js) rejects swimming but supplies no on-foot shallow stance. [Cast opportunity](../../src/boat_routes.js) requires dry land for ordinary non-boat casts. Its other callers include world generation and paid cast migration. Chart routing and patch reach use `shoreCastClear`. [Cast reservation](../../src/game.js) asks the scene again inside the transaction for ordinary shore casts. The control on the Central Lake route showed dry legs and a shadow in the shallows. The five-tile wading control returned no opportunity.

## Implementation and controls

- **Footing and depth.** The player keeps the ordinary movement rules. Only the wading layer interpolates depth across the last half tile of shore and the first half tile of open water. It lowers the layer on approach to the swimming anchor. Dry movement, currents, swim time, stamina, mounts, combat, recovery and serialization keep their existing rules.
- **Drawing.** The final projected actor pass clips the lower legs, outline and equipment effects together. Both ground shadow paths exclude on-foot water. The image and palm metadata stay available to the rod layer. Two short contact effects follow the projected supporting soles. Flight, idle, reduced effects and reduced motion retain a quiet waterline. There are no extra image reads, sprite copies or full-screen buffers.
- **Fishing.** Only the active world scene supplies the new on-foot wade origin. It checks position, movement clearance, mount and swim state. The casting branch checks the actual open surface, obstacles, distinct target, lane and range. It returns ordinary shore access without a boat ID. Existing dry, hull and ice-hole paths remain independent. Chart, patch generator and legacy stance callers do not opt in.
- **Cost and safety.** The display adds at most three neighboring samples while wading. A deep target still needs normal shore eligibility. A deep stance cannot initiate a cast. The same scene check runs again inside the ordinary cast transaction.

### Sprite fit dependency

Reuse [registered motion](../character-assets/motion.md) IDs `motion/idle`, `motion/walk`, `motion/run`, `motion/water` and `motion/fishing-rod-cast`. Follow [gait](../character-assets/gait.md), [W34](../character-assets/w34-methods.md) and [rod fit](../character-assets/measurements/2026-12-08-fishing-cast-fit.md). W10 has 12 walk and 14 run keys across 24 timing slots. Use the actual image's `feet`, `supports`, `flight` and origin where present. Do not mirror a western phase twice.

The sprite specialist measured 736 poses. Use 18 native pixels above the registered origin, or six scene units above ground, for both bodies, robes and rods. The moving silhouette varies by 15 pixels at the bottom. Keep sole positions separate from the waterline. No new pose, sprite, generated coordinate or art change.

## Verification and registration handoff

The coordinator owns registration and integrated execution.

| File | Case or coverage |
| --- | --- |
| `game/test/movement-water.test.js` | Fractional crossings, mirrored support, stationary repeats, flight, idle and reduced motion. |
| `game/test/wade-casting.test.js` | Live stance at 5 and beyond 5, diagonal corner, self, obstructed and stale origins, invalid maps, stable ice and holes, swim, mount and hull rejection. Anonymous route and patch queries stay unchanged. |
| `game/test/browser/movement-water.js` | `water movement · feet meet the shallows and return from swimming` |
| Same browser file | `water movement · a wading angler aims and lands one shore catch` |
| Same browser file | `water movement · lost footing cannot reserve a cast` |

Focused Node checks cover both new files and the existing `game/test/` files `water-locomotion.test.js`, `water-depth.test.js`, `hydrology.test.js`, `movement.test.js`, `human-locomotion.test.js`, `personal-boats.test.js`, `fishing-cast.test.js`, `fishing-landing.test.js`, `fishing-seasons.test.js`, `seasonal-surface.test.js` and `world-expansion-fishing.test.js`.

Register the browser file through an existing suite such as `world-travel`. Include all new cases on `phone-chromium`, `phone-webkit` and `desktop-chromium`. Retain [mounts](../../test/browser/mounts.js) dismount, lake stamina, reload and recovery, [world travel](../../test/browser/world-travel.js) current, thaw and bridge, [cartography](../../test/browser/cartography.js) ford, joystick and [riverboat fishing](../../test/browser/riverboat-fishing.js) anchored, drifting, shore receipt, moving range and winter hole cases. The latter file loads through `reid-lessons`. Existing tests protect neighboring behavior but do not prove visible immersion or a successful wading cast.

For integration, reconcile [verification jobs](../../../.github/workflows/verify.yml) and actual selected case IDs with the [workflow](../05_CODING_WORKFLOW.md#deployment-test-review). The everyday planning range is 30–60 minutes before additions. Shared movement may broaden coverage. Escalate uncertain save, migration or identity effects to full review. No candidate selection or timing measurement in this phase.

## Coordinator clip fixture

1. In a fresh isolated local Playwright page, call `lakeBank(page)` from [movement-water-fixture.js](../../test/browser/movement-water-fixture.js). The fixture uses a disposable region 4 angler with Fishing 35. It stages the bank at (1100,1603). With [drivePath](../../test/browser/movement.js), move east along y = 1603. Tiles 1100–1101 are dry, 1102–1105 are shallow and 1106 is deep. Stop at 1104 for the clear standing view. The reeds partly cover 1102. Continue into swimming, reverse and emerge. Match the baseline camera and travel speed.
2. For a cast, start a separate fresh page and call `const {target,id,name}=await aimFromLake(page)` from the same helper. It handles the bank, pole, walking and active portion selection. It advances only the disposable page's wall clock when necessary to find an unspent patch with over 20 seconds remaining. The helper checks projected tap clearance before choosing a portion and again after the scene highlights it. The live scene must independently return the patch. Record the tile, patch ID, stance and fish. On the baseline, use the same bank, equip the pole and walk to 1104 manually to record the refusal.
3. Follow [the angler case](../../test/browser/movement-water.js). Start recording before the tap, hold aim briefly, then call `hookNativeFish(page,page,target,{id,name,touch})` from [fishing-fixture.js](../../test/browser/fishing-fixture.js). This selects an eligible draw, taps the patch, sets the hook and returns the landing form. Submit the current task with `submitHookedFish(landing,await page.evaluate(()=>__bw.FI.task.sql))`. Record continuously through the first 1.5 seconds after submission and return to idle. The reel starts as the answer settles. Keep the rendered line, right hand, near sleeve and water contact in frame.
4. Align captures at first water contact and tap. Review 390 × 720 and 1280 × 800 side by side. Include both bodies, glove, cloak and robe coverage, reversals, reduced effects and the integrated swimming pose. Record revision, bearing, frame and device limits. Browser emulation cannot establish physical phone performance.

## Status and boundaries

The local build and 128 focused Node tests passed with no skips. The three dedicated 1280 × 800 Chromium cases passed serially. The angler earned one catch. When the angler entered deep water before the queued reservation, no cast or spent portion remained. Walking back restored dry footing. A 390 × 720 touch run with the added visibility filter landed one Reed Perch from (1104,1603) at (1106,1600). The fixture controls the draw. Rod, timing, SQL and settlement use the live game.

The first desktop setup missed a patch within its search window. A forecast followed by a browser clock change then timed out waiting for the live target list. The fixture now forecasts against the game and shifts only the disposable page's wall clock. A separate portrait attempt encountered an off-screen target at (1108,1600), prompting the extra hit tests. Preserve those failures with the passing captures. Desktop cases ran before the added portrait visibility filter.

On the short eastbound 1102–1106 route with a rod, the baseline median and 95th percentile frame intervals were 33.4 and 50 ms. The candidate measured 33.3 and 50 ms over 116 intervals in emulated portrait Chromium. This is a spot check. The integrated release covered WebKit and both Chromium profiles. No physical device measurements were taken.

The coordinator integrated the swimming pose and registered the tests. Combat restrictions remain in place. Casey approved the clips before release.
