# Pausing to choose a SQL Boost

Published and verified December 23, 2026. See the [release record](../RELEASE_HISTORY.md#sql-boost-and-optional-quest-tracking). Both handoffs completed December 22 after seasons 00cbe5f1, the workflow rollout, verified save protection 36ddc9bd and the final test repairs. Integration combined the seven original commits f066cd29 through e9597dc6 on 02417690 and preserved the released save reader, earlier save generations, camp fixes and test repairs. The original branch retains the individual gameplay, quest, control and art commits.

Complex because an automatic attack can consume a voluntary choice, duplicate a pending roll or spend an item while the SQL editor opens. Keep the choice transient, guard it in the controller, and use the existing world pause and SQL settlement paths.

## Milestones

- [x] Show the battlefield, freeze time and present a gold choice on the existing action bar. A second tap resumes without spending anything.
- [x] Open required questions directly. Retain the same draw and draft when cancelled. An armed selection must never trigger a competing prompt.
- [x] Offer actual bonuses for basic attacks, healing, recovery, theft and hiding where eligible. Preserve instant regular supplies, Assist rules, single costs and cooldowns.
- [x] Verify controller timing, stale actions, editor, cancellation, rewards and input on the phone and desktop. Inspect portrait 390×720, landscape and desktop captures including reduced motion.
- [x] Reconcile with released combat repairs, register separately after both holds clear and verify the exact published revision.

## Evidence

The scope selector requires full verification for shared runtime changes. The local build passed and 223 focused Node tests passed across controller, combat, techniques, SQL mastery and Assist, balance, calendar, learning, menu activities and SQL workbench behavior. Syntax checks passed for every changed script. Controller tests first caught assumptions about the old second tap. The balance test now uses explicit correct answers for the fifth-attack boundary.

The first Chromium phone pass showed that refreshing a stopped attack restarted it, immediately spending a retry. The controller now retains the existing repeat setting during refresh. The second pass preserved the full five-attack wait, exposing a separate issue. Recover was available but the old retry status assumed SQL was completely disabled. The status now specifies Attack and the test checks that Recover remains selectable while Attack is locked. The first combat tip starts timing when the bar becomes visible after the query.

Chromium phone, WebKit phone and Chromium desktop each passed the draught and Circle 0 cases. The draught consumed one item for 36 HP from a single answer. All three attack playback cases reached the old retry message assertion. After rebuilding, all six revised playback and support checks passed with their existing deadlines on those three profiles (`node test/run-ui.js --suites=live-combat -g "native SQL boost playback"`, one worker). The Circle 0 checks preceded the retry wording and cue timing changes. Reviewed 390×720, 720×390 and 1280×800 captures including the desktop reduced motion state. The battlefield stays visible with a pause label and gold highlights. These are emulated profiles without physical device coverage.

Reviewed changed documentation links and ran `git diff --check`. The full scope, including the broader dungeon, battle risk and query feedback browser suites, remains for integration. No publication from this worktree. See [gameplay](../02_GAMEPLAY.md) and the [verification workflow](../05_CODING_WORKFLOW.md).

## Optional quests and location layout

Casey added this work on December 21 after seeing a dojo offer on a secondary character and a vault objective on entry. It shares the gameplay release. The risk is losing saved tracking choices or obscuring the guided tutorial while removing automatic assignments.

- [x] Keep the guided start intact. Offer explicit vault tracking at farewell. A character outside the guide sees no task or arrow until choosing one. Preserve other characters, waypoints, dungeon progression, and explicit Track and Untrack.
- [x] Give the location its own line beside the minimap. Check a manually tracked task, town and dungeon on narrow landscape, portrait and desktop.
- [x] Verify selection, completion, invalid IDs, guide choices and Journal behavior.
- [x] Reconcile the shared game, scene, cartography, farm and level tests with the shipped seasons, save protection and test repairs. The changes apply to separate sections. Keep phone WebKit in the release review.

### Local quest checks

On December 21, the revised build and 452 focused Node checks passed. The first pass found a missing Boost state in the menu host fixture. The broader menu audit caught changed controls. The follow-up 886c53b2 uses the shared renderer, retires two legacy entries and retains exact matching for the remaining changed shell bindings. The compiled bundle including the joined scene passes syntax checking. The selector requires full verification before registration.

Five phone Chromium cases passed under cartography, dungeons and first-day, including both farewell choices, a supporting character in Tallyport and the Bilge Vaults, and selecting, saving and untracking a task alongside a separate waypoint. The initial dungeon capture exposed a floor label behind the calendar. The corrected floor label clears that button. After the shared control repair, desktop Chromium passed task selection and both Boost playback cases. Reviewed 390×720, 844×390, 720×320 and 1280×800 captures in browser emulation. The brief center-screen arrival title can still intersect a world nameplate on desktop. The persistent location and task occupy separate rows beside the map. No physical-device checks or deployment.

### Top bar and preview adjustment

On December 21 Casey requested a shorter task preview and a fixed forecast icon immediately left of HP. The 27-pixel calendar shows a sun and cloud in every phase. The accessible label still reports the current phase and season. The unframed gray Settings gear uses a 20-pixel glyph, up from 17 in the first preview. Both buttons and the shorter task preview retain a 44-pixel tap height. The initial preview used a second row below 370 pixels. The revised portrait layout below supersedes it. Leave publication under the two existing holds.

The build, 163 focused Node tests and five browser cases passed. Checked the task, location, resource counts and Settings on phone Chromium, phone WebKit and desktop Chromium. Phone Chromium also verified the forecast on both maps, an unchanged icon with a new accessible label at dusk, and dungeon floor clearance. Reviewed 360×640, 390×720, 720×320, 844×390 and 1280×800 captures. The desktop navigation area still showed a different background from the meters. The follow-up meter layout unifies the bar. No physical device or hosted checks. The selector calls for full verification at integration.

Casey then requested a shorter top bar with the resource labels above their meters and the level shown as a fourth meter. During exploration the top bar is 37 pixels high, down from 47. The XP count and fill use progress from the start of this level, with MAX at the current cap. Tapping the meter opens Character development. No progression, award or save rules change.

The first compact pass exposed the bottom of the gear to the scene and crowded Stamina at 375 pixels. The gear now retains its full hit area. At Casey’s request, Bag, Character, Journal and Ledger sit in a single row above the actions on the right in portrait. Both orientations use icons with tooltips and accessible names. Keep the guided opening labels. Below 356 pixels SQL Boost moves above the shortcuts. Wider phones leave room for it between the joystick and the shortcuts.

The build, syntax checks, diff check and 207 focused Node tests passed. A menu inventory failure exposed a duplicate placement selector. Both orientations now share the existing rule, with no inventory changes. The layout check passed on phone Chromium, phone WebKit and desktop Chromium. After consolidating the rules, phone Chromium passed the layout and boosted healing cases again, including level 49 progress, MAX at level 50, opening Character development and SQL Boost clearance at 320, 360 and 390 pixels. Reviewed 320×568, 360×640, 390×720, 720×320, 844×390 and 1280×800 captures in browser emulation. Full shared-game verification and release registration remain pending both handoffs. No physical-device tests or deployment.

The December 21 shortcut refinement uses the existing 44-pixel button as the only frame. The artwork is about 38 pixels tall, including the Journal sprite. The guided opening and house placement retain their own layout. The build, syntax check, diff check, 128 focused Node tests and the compact top bar test on phone Chromium, phone WebKit and desktop Chromium passed. The test checks artwork bounds and the absence of a second border, background or shadow. Reviewed 390×720, 720×320, 844×390 and 1280×800 captures. Physical devices remain untested. The shared stylesheet requires full verification after both handoffs.

On December 21 Casey requested a fresh Journal image. The standalone [wax-sealed scroll](../art/i/journal.webp) replaces the page sprite in the shortcut only. The button now uses the same image sizing as the bag, sword and book. Those three assets, the shared atlas and menu actions are unchanged.

The original 1254×1254 transparent PNG, generation receipt, local packing script and two-background proof are in the isolated worktree’s ignored `work/journal-scroll-review/` archive. The source SHA-256 is `a41d9dfe34d16d1c1d9b4c97ba3366870e916c4b1acca39960bbdc219e05a8b2`. Chromium 159.0.8154.6 reduced the whole image to 96×96 with high-quality smoothing and encoded WebP at quality 0.88. The packed SHA-256 is `b96035154a43b144c464a9e24c9512f34d8fa9ea63904ea30cdddf206c62e5f0`. The offline manifest includes the asset and the built copy matches. At native, enlarged, 38- and 23-pixel sizes the curls and seal read on cream and brown without the old rectangular glow. Fine ink strokes recede at small sizes. The raw source is a local recovery dependency.

Journal artwork checks passed locally on December 21. The build, syntax and diff checks, 139 focused menu and offline tests and the compact top bar test on phone Chromium, phone WebKit and desktop Chromium passed. The browser test checks the decoded Journal image and button bounds alongside its neighbors. Reviewed the 390×720, 844×390 and 1280×800 game captures. No physical-device test, artwork approval or deployment is claimed. Full verification and registration remain on hold.

## December 22 integration

The release owner confirmed the seasons closure, updated workflow and save recovery deployment. Start the integrated verification on a fresh child of 02417690 with only this feature. Retain both release decision logs. Preserve every current device save and its previous versions. The optional task uses the existing character field and the Boost selection is transient. Run the installed selector against live 36ddc9bd. The release checks must cover required and voluntary SQL, healing and recovery costs, the guide, secondary character, Journal, map, weather, level progress and both control layouts. Record actual results and timing when the review closes. No physical iPhone testing so far.

### First review and repair

[Review 51072769434](https://github.com/caseyschindler123/Brasswake/actions/runs/51072769434) on `5c1b4028` selected Comprehensive because save impact could not be excluded. The local run passed all six prerequisites. Phone Chromium exposed two outdated expectations. The unframed gear now has a 44-pixel touch area reaching the safe edge with the visible symbol inset. The dojo is available in View tasks and stays unchecked until selected. Both updated checks passed on all three profiles. The private browser copy changed during the original run, invalidating that receipt. Use a separate copy of the last release's engines with the Windows Chromium fallback log protected and full file verification enabled.

The GitHub art check found the new Journal scroll missing from the manifest. Append its reviewed hash, size and dimensions without changing existing entries. Check all 5,828 files. Check HP as the exact compact value and corresponding accessible values. A local reproduction of the query feedback timeout confirmed the editor could obscure Details on recovery after a failed required attack. Test zero and partial power, single cost, no repeat, available Details and a fresh attack, with no changes to voluntary sequencing or test deadlines. Preserve all failure evidence and verify a new candidate before publication.

### Second review and repair

[Review 51076800784](https://github.com/caseyschindler123/Brasswake/actions/runs/51076800784) on `eb4e2d4c` passed core. The four-worker local review ran all 213 browser cases. Both Chromium profiles lost Details after a correct syntax repair that granted no repeat. Phone WebKit and desktop Chromium read farm time after play resumed. Preserve the exact transaction check by reading the successful write immediately, then check the saved day, debt, purse and HP again. A required answer with no remaining automatic attacks leaves its feedback available. Verify ordinary fifth attacks separately.

GitHub also exposed portrait map switching, the retired extra SQL tap in the visual fixture, a healing notice superseded by mandatory SQL, a late clothing request during intentional reload and a world change that finished after the roster click deadline. Require the real Bag tap, a visible mandatory editor for the correct target, successful healing, completed image requests and a playable world owned by the selected character. Keep every deadline and use the freshly opened blank second character editor for the second draft.

[WebKit setup 157712234546](https://github.com/caseyschindler123/Brasswake/actions/runs/51076800784/job/157712234546) timed out installing Ubuntu dependencies. It has no browser receipt. Preserve both earlier reviews and request Comprehensive fallback. Include Casey’s separately verified release tooling child only after checking the direct parent and developer seal. Keep all 213 prior local cases plus every additional failure. No publication of either failed revision.

Focused follow-up on December 22. All 63 combat-controller tests passed. In isolated emulation, the syntax repair, sleep transaction, Dock Cat farewell and dungeon 6 and 7 cases passed on three profiles. A first portrait fix still left the combat bar above Bag. Hide the covered combat controls while a switchable sheet is open. The map switch, level meter, Bag and Ledger, dungeon 8 and visual fight checks then passed on all profiles. The WebKit character switch reached the final close after its original deadline. Use each newly opened editor for the next draft instead of reentering the hall twice. Verify the selected user ID and blank editor on entry. All three character switch checks then passed with two workers. Dungeon 5 and the exploration menu checks also passed on the three profiles. No device testing. The replacement requires a fresh combined receipt and remote verification.

### Third review and repair

[Review 51103735144](https://github.com/caseyschindler123/Brasswake/actions/runs/51103735144) on `f789e157` included the independently verified selector and retirement changes from `a0d70381` once. Core passed. Local checks passed the diff and 593 Node tests. The four-worker browser run completed 237 cases, with 235 passing. Both Chromium profiles stopped after a valid answer in the dungeon reload and partial loot check. GitHub also caught the missing Stop action in the exposure test and stalled fights in theft and victory XP checks.

Reproduced the first-lesson regression in a controller test before changing the condition. A correct first lesson can earn no bonus attacks and still leave auto-attack running. Stop on a failed required answer or syntax repair with no bonus attacks remaining so Details stays readable. Preserve ordinary fifth-hit behavior, mana spent once and the ability to press Stop. All 64 controller tests passed after the change.

Observe the actual dungeon projectile while capturing its windup because a short flight can finish during screenshot encoding. Keep the opacity, attack type, source and magic checks and the same timeout. Carry the earlier desktop world-reset timeout across all profiles and require cancellation and the exact cleared household after reload. No save handling changes. Reviewed the Journal and controls at 390×720, 844×390 and 1280×800 on the third build.

[WebKit setup 157806615489](https://github.com/caseyschindler123/Brasswake/actions/runs/51103735144/job/157806615489) exceeded its Ubuntu installation limit before WebKit 4/4 could run. Together with the earlier missing 3/4 receipt this requires Comprehensive verification. Preserve all 237 cases and every additional failure. No replay or publication of the known faulty build.

All 27 focused browser checks passed in 5.6 minutes with three workers. Phone Chromium, phone WebKit and desktop Chromium each passed exposure and Stop, the theft follow-up, the dungeon reload and partial claim, victory XP, both ranged attacks, syntax repair, graded attack damage and confirmed household reset. Browser emulation only. The next review required a fresh combined receipt and full remote verification.

### Fourth review and Tallyport repair

[Comprehensive review](https://github.com/caseyschindler123/Brasswake/actions/runs/51124361898/attempts/2) on `68ebabd7` followed 594 local Node tests, 258 local browser cases and nine additional checks. Ubuntu dependencies failed to install in [WebKit setup](https://github.com/caseyschindler123/Brasswake/actions/runs/51124361898/job/157879302851). One failed-jobs-only recovery ran the entire missing shard. The only remaining failure was turning east around the Tallyport cargo on phone WebKit.

Local traces showed the joystick delivered the input. The character could stand between the barrels but the east step from there would hit one. The test now uses the joystick to return to the approach before turning. It checks both the released distance and southward progress. The original collisions, clearances, controls, recovery and time limits remain. Only the body of that test changed in `f974a9d8`. It passed twice on each profile. Removing only the retreat in [the negative control](https://github.com/caseyschindler123/Brasswake/actions/runs/51167538013) triggered the new distance assertion on phone WebKit.

The independently reviewed verifier advanced to `c5581b6f` under one-time authorization. The branch was relocked and protection settings verified before the matching pin changed. [Protected comparison](https://github.com/caseyschindler123/Brasswake/actions/runs/51174183911) preserved 1,722 results from the parent and accounted for 150 on the repaired test suite, including 148 passes and two approved exclusions. The cargo case passed on all three profiles.

### Local recovery

The four-worker run on the repaired commit finished all 70 groups. Seven groups had timing failures under load and four desktop groups were interrupted during laptop sleep. The original receipt `7a1a0de6` and diagnoses were preserved. The separately verified local runner `19580e6a` checked the protected comparison and every case ID. It retained 223 successful cases from this revision, inherited none from the previous one and scheduled all 50 cases in the eleven affected groups with two workers and the original limits. The local runner was kept separate from the game release.

All eleven groups passed on their one recovery in 24 minutes 10 seconds. The combined receipt `1a7779c8` accounted for all 273 browser cases on phone Chromium, phone WebKit and desktop Chromium. No test limits changed. Captures of the same game at 390×720, 844×390 and 1280×800 were reviewed alongside the 320×568 layout. No physical iPhone was tested. See the [release record](../RELEASE_HISTORY.md#sql-boost-and-optional-quest-tracking) for the verified package, deployed hashes, hosted checks and elapsed time.
