# Build plan for iPhone input, landmark footprints and poker

**Status — complete and verified on the public build.** This plan supersedes the proposal to open the native keyboard by tapping the SQL editor. The implementation is complex because landmark rendering, physical collision, routing and saved positions must agree on the new boundary.

## Findings

- Casey tapped below the menu item that activated, including on the opening menu in the Home Screen app. Reopening once restored the screen size. Menu hit accuracy and screen fit need independent checks.
- The title and character picker use HTML buttons in a scrollable card. The action dispatcher uses the button in the browser’s click event. The canvas and keyboard’s nearest-letter code do not calculate title-menu taps. The title can re-render, and its offline controls can change height after launch.
- At plan review, the hosted receipt identified source `f4a127d`. The separately authorized viewport fix `c8ae591` is now live. In an earlier simulated check the former build drew an 844 × 390 shell when 712 × 270 was visible. The viewport fix passed bounds tests. Neither result establishes where a physical iPhone delivers a tap. Record the installed offline version when reproducing.
- WebKit has a report of touch events shifting after rotation with fixed content. Brasswake uses a fixed landscape shell. A stale or duplicated viewport offset, retained zoom, and a menu row moving beneath a finger are leads to distinguish. [WebKit issue 235684](https://bugs.webkit.org/show_bug.cgi?id=235684)
- The battle keyboard delegates pointer events and its container uses `display:contents`. Apply double-tap suppression to visible key surfaces and gaps. WebKit documents an iOS difference in double-tap handling between touch-action values. [WebKit change 317443](https://commits.webkit.org/317443@main)
- The current landmarks combine a painted façade with a separate tiled floor and collision diagram. The draft shortens oversized rooms and traces portions of the dojo outline. Correct door alignment and walkable tile centers alone do not prove an exact match around 24 perimeters.

## 1. Menu hit accuracy and screen fit

1. Record build identity, display mode, orientation, zoom, page scroll, and layout and visual viewport sizes and offsets. Compare Home Screen cold launch, warm resume, rotation both ways, a scrolled character picker and returning from play. Include the opening menu before any SQL input. Use Safari as a comparison.
2. Use reversible choices in a disposable save. From a screenshot, select the center of each of several adjacent buttons, points just inside each shared edge and the visible gap. Send taps at those screen coordinates. Record the drawn bounds, element under the point, pointer-down and pointer-up targets, click target and resulting menu action. Repeat while the offline card changes state. Selector clicks alone could pass while the physical target is offset.
3. Fix the layer implicated by that trace. If rendering and hit testing disagree on the origin, give the shell one viewport origin and apply safe areas and scrolling once. If a row moves under a finger, stabilize that content and preserve scroll position across redraws. Reproduction: the offline-ready state shifted the picker’s buttons upward by 42 CSS pixels. On touch emulators, a narrow gap could also trigger a neighboring button. The picker now places changing status below the choices, preserves scroll across redraws, and requires menu activation to match the button under the finger at touch start and end. No physical-iPhone reproduction is available.
4. Accept when every center and inside-edge tap activates exactly its visible button once, gaps activate nothing, scrolling never selects a neighbor, and all four edges fit after launch, resume and rotation. Seek evidence from an installed physical iPhone when available. Record emulation and device results separately.

## 2. Game keyboard and table names

1. Remove the unpublished automatic native-keyboard behavior. Opening battle SQL presents the game keyboard by default. Tapping the query places the caret or selects text. The existing explicit phone-keyboard switch stays available.
2. Suppress double-tap zoom on the game keys, including symbols and gaps between letters. Preserve reference scrolling, intentional zoom elsewhere and held-backspace behavior.
3. Make each table name insert its identifier at the caret or replace selected text. A separate Fields control expands columns and row previews. Preserve the draft, selection and open reference when switching views or rotating.
4. Accept when fast same-key and neighboring-key taps produce the intended characters exactly once per tap with unchanged zoom. Exercise letters, punctuation and backspace, caret placement, table and column insertion, preview, query execution and the explicit keyboard switch.

## 3. Match all 24 landmark footprints, including round dojos

1. Trace a ground-plane mask for each town’s dojo, bank and casino in the façade’s native artwork coordinates. Anchor it to the painted threshold and world origin. Follow the actual visible foundation, curves and annexes. Exclude eaves, shadows and projecting steps from the indoor floor. Where the rear edge is hidden, author its continuation once using the visible side returns.
2. Derive the clipped floor, cutaway wall bases and detailed collision outline from the same mask. Keep the tile grid for coarse routes and check the detailed boundary for final foot-position and movement clearance. Account for the hero’s collision radius and the doorway opening.
3. Fit service NPCs, counters, practice dummies and stairs to the new interior. Keep entrance addresses stable and recover older saves on retired floor tiles to a reachable position. Verify entry, exits and bank cellar round trips.
4. Produce exterior/cutaway overlays with the same camera and scale for every façade. Compare the rendered ground edge with the registered mask at native resolution, including the whole front curve, jambs and visible sides. Inspect the authored rear edge separately. Walk along and against the boundary, including diagonal approaches to curved walls. Check street-to-service routes, training and furniture clearance on phone and desktop.

## 4. Tallyport and Blind Tally poker

- Remove the decorative pass-through lighthouse in Tallyport. Check the former location and adjacent routes on foot. Preserve other towns’ scenery.
- Arrange poker around six seats. Show private cards, concealed opponent cards, community cards, dealer and blind markers, chips committed by seat, stacks and total pot. Show the legal actions and their amounts for the current turn. Preserve wager sizing, SQL reads, hand history, showdown, split pots and cash-out.
- Play from buy-in to settlement and cash-out. Inspect short landscape and desktop for legible cards, current-turn feedback, accessible actions and chip totals that reconcile against the poker engine.

## 5. Circle 0 creatures

Casey added a beginner creature tier during implementation. Give ordinary town-area Harbor Gulls and Shore Crabs a Circle 0 SQL challenge. Questions usually ask for one named column from one table, such as `SELECT name FROM items`. An occasional question asks for all columns with `SELECT * FROM items`. Equivalent results retain normal grading. Render a visible 0 on approach and exercise the existing dojo-relative color rules. Verify the actual live encounter route, grading, rewards and a later-circle control creature. Dojo lessons and unlocks continue to start at Circle I.

## 6. Integration and release

Reconcile the local draft with this approved plan. Reuse portions that pass the revised criteria. Run focused input, navigation, save-recovery and poker checks. Inspect 390 × 720 portrait guidance, compact and full landscape phone layouts, phone WebKit and Chromium, and 1280 × 800 desktop. Open the screenshots and overlays. Run the repository’s selected release checks, verify the public commit and HTML hash, exercise the affected player flows, and record the evidence and any real-device limitations.

The character-design agent agreed that the viewport release and this follow-up precede their character release. Recheck main and publication status before integration and share the verified release commit with that agent.

Casey approved this plan and requested that the master project context document the footprint workflow for every future custom ImageGen building. The art guide will own the authoring rules, and the architecture guide will describe the shared rendering and movement geometry.

The first full CI attempt used source `5270c11`. It identified two test issues. The WebKit poker check sampled before the game inside its iframe finished rotation. The dojo sparring render check still required the previous three-mat floor. The poker check now waits for the interactive bounds at each size with the same screen hit-test assertion. The dojo check reads the actual dojo and asserts that both mats draw before its two fighters. Local reruns passed the corrected checks.

The first candidate also exposed a route blocked by a bench near Tallyport’s second dojo student. The bench now sits along the east wall and a new joystick check reaches the lesson through the cleared approach. The 32 MiB cache check now enters the landmarks to allocate their interior canvases, and it passed on all three browser profiles.

A local thief journey cleared the previously blocked dojo and earned all five readiness concepts. Its trace then showed a nearby herder intercepting a click intended for Tamsin at the separate fishing choice. The journey now targets the visible guide label and checks the speaker before using the original Skip it and progression assertions. The WebKit rescue stress check passed a focused rerun with its existing frame delay and deadline.

The released source is `9200232594b8818cd8dd509ee76663ecc2f31f73`. Core, the full browser matrix, Pages and six hosted checks passed. Independent public checks completed the arrival and dojo lesson and opened the poker and battle SQL interfaces. Device coverage was emulated. The [release record](../RELEASE_HISTORY.md#phone-controls-landmark-footprints-poker-and-circle-0) holds the Actions and HTML verification details.
