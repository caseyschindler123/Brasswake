# Player checks

Start in `game/` with [locked dependencies](05_CODING_WORKFLOW.md#commands-and-selection). In a registered worktree use the [managed build and scratch tools](NIGHTLY.md#project-cleanup). Elsewhere run `npm run build`. Then run `npm run inventory` and `npm run play -- phone-chromium query-retry`. The case filter is a substring. Use `phone-webkit` or `desktop-chromium` for the other profiles. Inspect the actual plan printed before execution. Rebuild after source changes.

For local visual review set `BW_CAPTURES=1` for the command. Open the PNGs in the reported results directory, check controls and readability at 390×720 and 1280×800, then clear that setting. Phone emulation cannot establish physical iPhone performance, audio policy, browser chrome, or storage durability on a real device.

Use [journeys](../qa/journey/index.cjs) for player actions. Prefer named controls, an expected visible state, real inputs and assertions against the resulting inventory, balance, story state or stored identity. Keep stable prerequisites in the same journey when safe. Check unsuccessful actions as well as success. Seeded practice covers specific activities quickly. Preserve the unseeded character creation and load paths.

On Windows the [browser runner](../qa/browser.cjs) asks for the existing short name of its leased scratch folder when Chromium must reopen a persistent profile. Check the canonical directory before using it for either launch. Without a short name the normal directory stays in use. A long profile path can prevent Chromium from opening Cache Storage even when disk space is available. For an immediate offline download failure, check a small cache write in an isolated profile and keep the original failure evidence. Leave the real download, disconnection and restart checks intact.

Use [continuity](../qa/continuity/index.cjs) for synthetic storage. Avoid private saves. A claimed recovery must perform a real reload or restart and compare field values. Deliberate failure injection is limited to the named check. Scope expected network failures to the exact URL, cause and deliberate fault period.

A new scenario exports a unique name and an async function in its owner's case list. Standard checks run in the local and release inventories. A deep check runs in release and nightly. Set hosted only for production-safe journeys with isolated user data. A case limited to a specific engine must give its exact profiles. Never mark unexecuted evidence as passing. [Delivery and diagnosis](05_CODING_WORKFLOW.md#scope-based-criteria).

## Field motion

The [field motion journey](../qa/journey/field-motion.cjs) walks the same straight path in both directions and then crosses paving in Tallyport. Its two phone profiles request DPR 3 on a 390 × 720 viewport and rotate to 844 × 390. Desktop stays at DPR 1. Check the actual camera origin, canvas edges, progress through the chunk boundary, an opaque four-way tile junction, and replacement of a lost projected chunk. Use the joystick on the phone layout and arrows on desktop. The phone check holds the joystick with a pointer. The timing harness separately uses touch input.

Run all three locally on the same built commit from `game/`. The [placement guide](artwork/field.md#shared-camera-and-world-placement) identifies which layer to inspect.

```sh
npm run play -- desktop-chromium field-motion
npm run play -- phone-chromium field-motion
npm run play -- phone-webkit field-motion
```

Captures use CSS dimensions. The journey checks the canvas transform before capture. It cannot establish that every texture looks steady on an iPhone. Check actual movement as well.

1. At 115%, walk straight up and down through grass, then along a path and the Tallyport quay. Repeat diagonally and horizontally. Compare a rock against its contact with the ground and a tree trunk against a building edge. Watch the fine texture between them.
2. Walk past a town sign and an NPC. Look for lettering jumping relative to the owner. Tap the name and confirm the correct person responds. Walk behind a tree and a building with another person nearby. Check the reveal edge, boots and shadows.
3. Turn, zoom in, return to minimum zoom and enter and leave an interior. Check for a one-frame jump, double movement, exposed corners or offset targets. Repeat in portrait and landscape. Inspect a route with the new scenery or effect visible.
4. For a physical check, launch the installed Home Screen app. Use **Settings → Frame timing**. Note the device, route and direction alongside the report, which omits the route. Mark any missing hardware check explicitly. Keep [open device findings](OPEN_ISSUES.md#installed-iphone-field-motion) separate from browser results.

## Field timing

Use the [local benchmark](../qa/field-bench.cjs) from a registered checkout in `game/`. Build the exact commit with `node -e "require('./qa/package.cjs').build()"`. Keep another verified pre-change package in its own registered output until the comparison finishes. Set `$before` to that package’s absolute `dist` path in PowerShell. Run on a quiet machine, one benchmark at a time.

```powershell
node qa/temporary.cjs qa/field-bench.cjs --before "$before" --old-zoom 115 --runs 3
node qa/temporary.cjs qa/field-bench.cjs --before "$before" --old-zoom 115 --diagnose
node qa/temporary.cjs qa/field-bench.cjs --before "$before" --old-zoom 115 --directions --runs 3
```

The first command compares the same effective 115% on both builds. The candidate starts with a saved 110% and must clamp it to 115%. Only omit `--old-zoom` for historical packages that actually support 110%. Each walk must travel at least half a tile even at the shortest window. The candidate measurement is shared across both comparisons. Each profile reverses build order on even runs. For standalone sampling, use `--baseline` in the pre-change checkout when the script is available there, or no arguments in the candidate. Use `--profile desktop` or `--profile phone` to isolate one device. Each window lasts 1,600 ms by default. For longer observations set `--ms` up to 10,000. A changed street, blocked input, unexpected zoom or interrupted capture invalidates the run. Check the raw evidence and [controls](../qa/system/field-bench.test.cjs) before investigating a new route.

Each trial uses a fresh headless Chromium context with a synthetic account and seeded random stream. The desktop is 1280×800 at DPR 1 with ArrowRight. The 390×720 phone uses DPR 3 and holds a touch on the walking part of the joystick. Real time and ambient activity still vary. Navigation and Play durations end at a settled field. After idle at spawn, a prepared hop sets up each walk. The first pass and immediate repeat start on the same line through Tallyport, Aldermoot or woodland. The log separates entry and fade time from walking. First visits can share warm assets, especially near spawn.

The managed `logs` folder gets newline-delimited JSON with package identities, raw scene frame intervals, memory snapshots and results. The table reports medians across trials. Each trial pools its moving windows (six horizontal or eight directional) for frame p95 and counts over 50 and 100 ms per captured minute. Idle has its own p95. Compare raw counts and elapsed time as short samples can magnify a single stall. Movement uses tile displacement per elapsed second. Latency runs from the browser’s input timestamp to the first animation callback observing changed position. It excludes physical display latency. Heap and cache bytes are estimates and can overlap.

The second command runs a separate instrumented pass. Divide Canvas 2D call counts and synchronous scene loop milliseconds by `diagnostics.loops` in each sample. Overlay and corner map operations are subsets of the canvas totals. Terrain hits and misses count chunk reads, including a miss served by the fallback. Startup and movement windows include Chromium CPU samples by function name. Compare self counts and inclusive stack counts separately. For example, look under `draw`, `paintEnvironmentLight`, `paintEnvironmentWeather`, `localChart`, `stepAdventurers`, `combatStep` and `save`. Calls with the same name share a count. Unobserved functions may be too short to sample. The instrumentation adds work. Keep its timing separate from clean trials. Neither pass establishes physical phone behavior, GPU cost or release readiness.

Use the third command to isolate up and down travel through the woodland, a diagonal along the same clearing, and a vertical walk on Tallyport paving. These use the corresponding arrow keys or joystick headings. The two routes have different lengths on screen even at equal speed in world tiles. Compare each direction with its counterpart on the other build. Combine `--directions` with `--diagnose` to see `terrainPaint`, the number of new ground canvases entering the cache. Prewarming counts. Moving a previously seen canvas to the recent end does not.

### Read the comparison

Record both revisions, zoom, viewport, DPR, route, input and build order. Include first visits and repeats. Report FPS, 95th percentile frame time, frames over 100 ms with total walking time, entry time and retained terrain memory. For pooled FPS, divide total moving frames by their total measured seconds. Keep that separate from the table of trial medians.

Compare each route and direction before combining results. Fast diagonals can hide slow vertical walks. A town test can miss a slowdown that occurs only beside mountains. If the affected scene is outside the standard routes, add a matched sample there. Investigate drift, repeated stalls or a consistent loss before release. Preserve adverse runs and note competing load. Use the [published comparisons](RELEASE_HISTORY.md#field-equipment-and-actions) to understand past results. Absolute FPS depends on the hardware.

## Limits of prepared journeys

The shore-cottage journey starts with a deed. It leaves architect purchase, cross-region placement and saved pier reactions after a catch unverified. The night-alchemy journey opens the workbench to avoid overlapping Close and Leave controls in WebKit. That route leaves their disambiguation untested.

The [bounty board journey](../qa/journey/bounty.cjs) needs an open escape diagonal as well as a clear starting lane. A cautious traveler can flee southeast from a tile east of the player. Check both corners at each step. [Pursuit](systems/law.md) pauses behind cover, so a straight row alone cannot establish the movement check.

The level-nine protection journey must load a save with a legacy demand. Capture the stored bytes during the same browser operation that saves the synthetic demand. Load those bytes once before the game boots on reload. Check the demand ID at both boundaries. A live law tick can otherwise clear it before reload and leave the migration untested.

For the vertical camera check, inspect the crossing before placing the actor. Prefer (1023, 2040). Require a clear three by three area. If resources or actors block the nearest rows, search in order of distance up to seven rows on each side. Report the blocking tiles if none qualify. Both directions must cross x = 1024 with less than 0.05 tile lateral drift. Still sample the original junction of four cached diamonds.

The shakedown loss journey verifies the saved demand and death before each real reload. A saved quote or a quiet sound queue can precede the last character request. Require five consecutive animation frames at one art revision with no pending or failed character or equipment loads. Preserve the saved roll, purse, life, recovery and remains checks.

Use the same five stable art frames before loading the legacy level-nine demand. Keep its exact saved bytes and identity checks on both sides of the reload.

Use the [field exit checks](../qa/journey/player.cjs) for ordinary active-world reloads and leaving practice. A completed save, visible HUD or quiet sound queue does not imply that the outfit worker has finished. Check both art queues for five stable frames. Keep the actions, persistence assertions, error reporting and case deadlines. Leave deliberate interrupted updates on their own timing.

For ordinary scripted field reloads, [reloadField](../qa/journey/player.cjs) pauses the outgoing scene on the fifth stable frame before returning control to the browser driver. Otherwise a new pedestrian can request another outfit between the check and navigation. Standalone art checks leave play running. Keep the real reload, departure writes, request failures and delayed storage events observable.

The [continuity checks](../qa/continuity/index.cjs) also settle the outgoing field before closing the other owner or leaving shore practice. In the phone lab first require actual travel, frame samples and a walking capture. Then use the interaction lock to hold position while the renderer and watchdog keep running. Verify the position, drain the queues and click Stop. Keep the stopped report, privacy and save checks.

## Decision log

- 2026-12-30. The Stop control navigates directly. Keep the live lab rendering in place after the measured walk so an outfit cannot enter the camera between the stable reading and the click.

- 2026-12-30. Reproduced new leather requests after a quiet revision in the departure test. Pause in that same browser turn only when a scripted reload follows. Keep all existing deadlines and failure checks.

- 2026-12-30. Three occupied tiles can rule out all seven original starting rows before a walk begins. Check nearby rows along the same boundary and keep the junction, input and image checks unchanged.

- 2026-12-29. Pair the browser walk with visual checks of contacts, names and touch targets. Compare direction, stalls and memory before combining routes.

- 2026-12-29. Share the equipment readiness check across field journeys after observing unfinished requests on a world-slot reload and Practice Exit.

- 2026-12-29. Guard the legacy demand reload against active outfit requests and select an unobstructed camera crossing before starting the walk. A salt crystal on the original tile caused a genuine detour.

- 2026-12-29. Check both art queues before reloading the shakedown scene. WebKit canceled face and armor requests while the outfit painter was still active. Keep the original deadline and request checks.

- 2026-12-29. Use the same verified scratch directory for both launches of the Windows offline restart check. Long Windows paths can prevent Cache Storage from opening.

- 2026-12-29. Add a regular DPR 3 walking check for both phone engines and check the original desktop scale separately. Leave existing profiles, gestures and timings intact.

- 2026-12-29. Separate direction-sensitive walks from the original horizontal measurements and count new terrain canvases independently of cache lookups.

- 2026-12-28. Compare field rendering at equal zoom with separate old-default measurements, real movement inputs and isolated diagnostic counters. Keep timing outside the delivery inventory.

- 2026-12-28. Verify the legacy demand in storage and at reload before testing level-nine protection in play.

- 2026-12-28. Survey the escape path before the player starts pursuit. Keep the normal attack, movement and stop controls and the original time limits.

- 2026-12-27. Record the untested edges of the prepared shore and alchemy journeys.

- 2026-12-27. Use the registered output area for local player checks and custom diagnostic sessions. Keep the player and gameplay tester profiles separate.
