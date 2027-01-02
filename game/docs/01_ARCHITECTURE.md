# Brasswake: architecture and engineering practice

This guide covers the runtime, source layout, physical world, saves and build. The repository holds the source, packed assets, tools and master docs. [Release history](RELEASE_HISTORY.md) records published revisions and evidence.

[Module owners](MODULES.md) · [Setup](#starting-a-new-session) · [Source layout](#source-layout-game-in-the-repo) · [Runtime](#runtime-structure) · [World presentation](#continuous-motion-and-presentation) · [Saves](#state-and-saves) · [Verification](#build-test-publish) · [Offline play](#github-pages-hosting-and-offline-play) · [Boat intro](#boat-intro) · [Decision log](#decision-log)

Follow [the topic index](README.md#current-game-references) to the owning rules, code and tests. Update those guides with each behavior change.

## What it is

The game is one HTML page, `dist/index.html`, plus the [selected assets](ARTWORK.md#what-ships) copied to `dist/art/`. The build also packages local `dist/vendor/` dependencies/fonts, the service worker and generated offline manifest. `arttools/packed_manifest.json` is authoritative for asset paths, hashes, dimensions and count. GitHub Pages publishes them together. The separate retained Claude artifact preview is older:
- slug `3c61f5cf-5c3e-4ea3-92c3-8f59472dd858`
- https://claude.ai/artifact/8TU29g27SqEknG1MYuJB3u

There is no framework and no bundler. Plain browser JavaScript modules are written as IIFEs (`const Name = (() => {... return {...}; })();`) and concatenated in a fixed order. SQL runs in the browser through the locked npm sql.js asm build, copied to `vendor/sql-asm.js`, against a seeded in-memory SQLite database. All runtime fonts and dependencies are same-origin. Title/Hero download and save controls are released; release history records exact CI/hosted evidence.

## Starting a new session

Root `AGENTS.md` applies the [coding workflow](05_CODING_WORKFLOW.md). It covers local checks, source handoff, deployment authority, exact package review and verification on the live site.

Read these master docs before changing their topic: 01 architecture, 02 gameplay, 03 art, 04 writing, 05 coding workflow. `game/STYLE.md` is a byte-for-byte copy of `game/docs/04_WRITING_STYLE.md`; update the master first and copy it when writing rules change.

On a new machine, clone the repository using the URL Casey supplies, then install and run the developer checks:

```powershell
git clone https://github.com/caseyschindler123/Brasswake.git Brasswake
cd Brasswake/game
npm ci
npm test
```

Work in the [registered workspace](05_CODING_WORKFLOW.md#automatic-worktree-retirement) assigned to this project. Leave `game/dist/` to the build. Follow the [coding workflow](05_CODING_WORKFLOW.md#commit-ci-and-publication) for verification, source handoff and selection.

| What | Where | Notes |
|---|---|---|
| Game source, build, tests and context docs | `game/` in this repo | `game/docs/` is the project's memory. |
| Packed art, fonts and music | `game/art/`, committed | `node build.js` copies the [selected assets](ARTWORK.md#what-ships) to `game/dist/art/`. Historical character comparisons stay in source. Fonts and `mu/` are source assets; the art pipeline leaves them alone. |
| Art pipeline and accepted output hashes/dimensions | `arttools/`, `arttools/packed_manifest.json` | The old live manifest remains a comparison reference. |
| Recorded cuts and prompt snapshot | `art/sliced/manifest.json`, `art/base/art_prompts.json` | Only the manifest is stored here; no sliced pieces or raw sheets are committed. The prompt snapshot does not override Casey's master. |
| Raw art, master prompts and image script | `<raw-art-archive>` | Read-only during rebuilds. The master prompts and `make_art.py` are in `kit/`; current PNGs are in `kit/out/`. Never commit this folder. |
| Release completion summaries | `game/docs/RELEASE_HISTORY.md` | Tracked commit/run/hash evidence and limitations; local receipts are supplementary. |
| Sliced pieces, extracted ZIPs, local environments and logs | ignored `work/` | Disposable build inputs and diagnostics, not the sole source of release status. |
| Built site | ignored `game/dist/` | Build output, served locally for visual checks. |
| Hosted game | `https://caseyschindler123.github.io/Brasswake/` | GitHub Pages serves the reviewed package from [Delivery](../../.github/workflows/deliver.yml). Pushing main alone leaves the public game unchanged. |
| Artifact preview | Claude artifact `3c61f5cf-5c3e-4ea3-92c3-8f59472dd858` | Live reference `1795364400-6a70`; publishing is separate from committing. |

### Art rebuild and baseline

Install `arttools/requirements.txt` in a local Python environment, then run from the repo root:

```powershell
work/.venv-live/Scripts/python.exe -I arttools/build_art.py "<absolute path to raw art archive>"
work/.venv-live/Scripts/python.exe -I arttools/verify_art.py --manifest arttools/packed_manifest.json
```

The entry point runs slice, UI, main (including the later 64-creature extension), dojo, body and kit packs. Outputs go to `game/art/`; generated coordinate files go to `game/src/art*.js`. `work/sliced/` is reconstructed using the recorded boxes, foot points and cell indices. Whole-image processing is preserved. No image generation runs.

The accepted files, hashes and dimensions are recorded in `arttools/packed_manifest.json`. Use the pinned art environment and [art rebuild instructions](../../REBUILD_ART.md). Review changed dimensions or coordinate output against the original geometry and inspect the assembled scene before accepting rebuilt assets.

## Source layout (`game/` in the repo)

The [build](../build.js) consumes the explicit [bundle order](../src/bundle.json). Keep each script in dependency order and each stylesheet in cascade order. Add new modules under the system they serve and register them once. Use distinct JavaScript basenames. Keep the shared scene closure together. The generated banks, tightly coupled CommonJS inputs and entry points keep their stable paths until their readers can move as a group.

| Under `game/src/` | Responsibility |
| --- | --- |
| `core/`, `persistence/` | Initialization, transitions, offline state and recovery |
| `player/`, `inventory/`, `combat/` | Progression, items, attacks and action controls |
| `world/`, `creatures/`, `economy/` | Places, wildlife, trade and livelihoods |
| `story/`, `learning/` | Encounters, lesson presentation and SQL practice |
| `interface/`, `rendering/`, `audio/` | Shared controls, scenes and sound |

Keep state mutation and event ordering with their owning system. The [game adapter](../src/game.js) connects rules to the [scene](../src/scene_a.js) and [menus](systems/menus.md). The [QA entry point](../qa/check.cjs) selects rules, player journeys and recovery checks. Use the [workflow](05_CODING_WORKFLOW.md) for verification and delivery.

| Boundary | Read first |
| --- | --- |
| Account, world and player | [Saves](systems/saves.md), [character progression](systems/characters.md) |
| Action and settlement | [Combat](systems/combat.md), [gear](systems/equipment.md), [inventory](systems/inventory.md), [trade](systems/economy.md) |
| World simulation | [Time](world/calendar.md), [travel](world/movement.md), [towns](world/settlements.md), [dungeons](world/dungeons.md), [wildlife](world/wilderness.md) |
| Household and work | [Housing](systems/housing.md), [professions](systems/professions.md), [fishing](systems/fishing.md) |
| Teaching and story | [SQL](systems/sql-mastery.md), [lessons](story/dojos.md), [campaign](story/pilgrimage.md) |
| Presentation | [Characters](artwork/characters.md), [terrain](artwork/field.md), [sound](systems/audio.md), [interface](systems/menus.md) |

The [earlier file table](reference/architecture-decisions.md#earlier-source-layout) records previous responsibilities and naming.

## Runtime structure

- **Game ↔ Scene boundary.** `Scene` (scene_a/b) draws and moves things. It never reads game state directly; it asks the `host` (HOST in game.js) for things like `app()`, `tpls(r)`, `habitat(tpl)`, `mark(e)`, `interact(e)`, and `spawn(tpl)`. The game drives the scene through `Scene.load`, `Scene.FX.*`, `Scene.corpse`, `Scene.remains`, `Scene.emptied`, `Scene.enterHall`, and so on. Keep this boundary: new world behaviour goes in the scene behind a host callback, and new rules go in the game.
- **Entities** are plain objects in `map.ents`. `kind` is one of: mon, npc, folk, banker, boss, corpse, chest, node, home, master, student, dummy, and others. Tapping calls `SH[kind](e)`.
- **UI** is HTML strings rendered into fixed containers:
  - `#sheet`: bottom sheet
  - `#say`: dialogue
  - `#fight`: fight panel
  - `#enc`: exercise
  - `#title`: title and character select
  - `#artload` covers the shell, scene and enabled [destination sounds](systems/audio.md#entering-play). Activate the mixer during the character gesture. After restoring the character, warm the scene before starting timed destination audio loads. Verify both canvas sizes, a painted world pixel and enabled destination playback before committing the transition. A scene failure allows a retry. Sound retries keep the cover up. Missing Web Audio blocks character entry when the destination requires sound. Preserve intentional mute and direct Practice entry.
  - Use [field projection](../src/rendering/field_projection.js) for camera bounds, raster alignment and world controls. [Projected terrain](../src/rendering/projected_terrain.js) owns the reusable diamond and its low-memory fallback. [Field captions](../src/rendering/field_captions.js) owns reusable text images. Keep depth order in the scene and use the [shared camera rules](artwork/field.md#shared-camera-and-world-placement) for every new world layer. Reuse the current view for masks, text and input. Check [memory budgets](artwork/field.md#terrain-and-frame-cost) before adding a surface. Screen menus, maps and independent story cameras retain their own framing.
  - Opening combat SQL, resizing the stage and returning to a paused menu share the field animation callback. A return from the background replaces any stale callback and repaints the backdrop without advancing tactics, reopening the editor or submitting a draft. Check both contexts for loss even when no event arrived. A failed frame gets one redraw without repeating simulation. A failed redraw or another failure before a full frame succeeds pauses play. Wait up to 1.5 seconds for lost contexts before offering Resume. The recovery cover handles input even when SQL is open. Resume replaces a surface that never recovered and verifies the repaint before restarting movement. Touch and zoom follow the current canvas. Never repeat the landing transaction.
  - Outside Practice, `brasswake.diagnostics` holds up to twelve local records separate from saves. Page transitions, errors, audio problems, context loss and recovery record timings, visibility, dimensions, both canvas sizes, standalone and combat prompt flags, audio state and character image cache counters. Refresh a recent active sample every 30 seconds. A page kill can leave no final event. These counters do not measure process memory. No draft, stack, URL, player data or coordinates are sent or recorded by this log.
  - Load shared art and the starting and saved regions first. Four workers prepare the other regional landscape, architecture and roof sheets during construction and destination warmup. The first surface frame waits for every sheet because local scenery can borrow from another region. The ship can open earlier and landing checks the full set. A failed sheet leaves entry retryable. This changes request order only, with every file still in the offline install.
  - The progress bar updates independently of roster status. Prop sheets invalidate their region, creature sheets refresh entity sprites, and mountain painters check their own images on each draw. None of these arrivals needs to rebuild town architecture.
  - `#toast`, `#hud`, `#nav`

  Buttons carry `data-a="action"` plus `data-*` arguments. One delegated listener calls `ACT[a](dataset)`. Every new button is an `ACT` entry.

- **Curly quotes** are added to displayed text automatically by a MutationObserver. Code, SQL, tables and the editor are skipped.

## Pilgrimage integration

[Story transactions, staging and playback](story/pilgrimage.md)

[Town placement](world/settlements.md#exterior-and-interior-alignment) · [Sealed arch](world/dungeons.md#saved-floors-and-retired-entrances) · [Live satchel](systems/inventory.md#ownership-and-interrupted-actions)

## Shared world calendar and travel

The current scene owns [prepared crossings](world/settlements.md#daily-routines). Release pending work on scene changes and teardown. Water, bridge and river maps remain fixed for the life of the world. Future edits in place must invalidate crossing plans as ice changes do today.

The [secondhand market](systems/economy.md#secondhand-counters) stores a versioned ledger per world. The existing active field tick supplies elapsed milliseconds. The calendar, sleep, time offline, ordinary shop visits and simulated leisure leave that clock alone. Only settlement of a real traveler's marked loot or a confirmed hero offer creates a listing. The registered shop transaction restores player inventory, the ledger and any affected traveler bank on a rejected write. See [save compatibility](systems/saves.md#secondhand-custody).

**Traveler simulation.** The existing roster clock drives [human encounters](../src/scene_traveler_encounters.js) and [hunts](../src/scene_traveler_hunts.js). Each traveler belongs to one activity. The traveler owns costs, recovery and health. An encounter owns its participants, opponent selection and due times. Scene entities supply positions and effects while visible. The host retains criminal law, death, custody and player settlement. See [traveler combat](systems/combat.md#traveler-combat).

The scene samples the host’s town time for [street activity](world/settlements.md). Traveler itineraries and active encounter time stay separate. Law records hold victim protection while the [saved roster](systems/law.md) holds each thief’s day and targets. A transient observed position, approach or open backpack cannot authorize a transfer after reload.

[Calendar, sleep and surface changes](world/calendar.md#shared-world-calendar-and-travel)

## Character rendering · 19 December 2026 UTC

[Mounted gait and cache identity](artwork/characters.md#motion-and-cache-reuse)

### Phone layout and touch alignment

[Keyboard, rotation and alignment](systems/menus.md#phone-layout-and-touch-alignment)

## Continuous motion and presentation

[Motion, collision and cartography](world/movement.md#collision-reach-and-saved-charts)

[Field rendering](artwork/field.md) · [Settlements and windows](world/settlements.md) · [Movement through homes](systems/housing.md#entrance-and-recovery)

## Local crash report

The [recorder](../src/core/crash_recorder.js) keeps up to six page launches in `brasswake.crash.v1`, separate from saves and the existing fault log. Practice skips recording. Each launch keeps up to 18 entries including up to six recent two-second samples taken during visible loading and play. Read the shared column legend before comparing sessions. Start is epoch milliseconds, uptime is milliseconds since page creation. Flags are 0 or 1 and unavailable metrics are null. Only fixed events, coarse phases, a short build ID and numeric observations may cross the copy boundary. No report is uploaded. Storage denial leaves an in-memory report with `saved` false.

Compare callbacks, completed steps, finished draws, queued state and fade percentage with the lifecycle events. A visible running scene with flat counters while samples continue suggests a stalled loop. Draw counts cannot certify visible pixels. A title in the same launch differs from a new boot. Missing departure events cannot prove a process kill. The update event records explicit navigation intent. Image bytes cover the ready character bank, image pending includes motion jobs and strip bytes count ready and partial strips. Neither counter measures total device memory. Recording never requests a frame or modifies recovery. See [copy controls](systems/menus.md) and [failure tests](../qa/continuity/crash-recorder.test.cjs).

**Page transitions.** The optional `lifecycle` record keeps the latest trusted `hidden` and `visible` uptimes in milliseconds. It stores the last trusted `pagehide` and `pageshow` as `[uptimeMs, persisted]` pairs. Departure recording runs before the game saves. These observations bypass the fault log’s five-second throttle and survive ordinary row turnover. A persisted show indicates a cached page returned. A persisted hide alone cannot tell whether the page came back. The boot flag `discarded` reports `document.wasDiscarded` when available and null otherwise. A zero or missing value cannot rule out a process exit.

**Artwork samples.** Match each optional `art` row to its two-second sample by uptime. The recorder keeps the original 53 columns and up to six matching artwork rows per launch. Read `artColumns` for their order.

- `workerPeakBytes` is the largest simultaneous sum of `baseBytes + gait.resident + fits.bytes` observed at [painter job replies](../src/rendering/field_strips.js). It misses peaks between replies.
- `lastJobType` classifies the most recent dispatch (1 paint, 2 gait, 3 rack). `lastJobAgeMs` measures time since that dispatch, even if the job finished or the painter went to sleep.
- `transientBytes` adds decoded [CharacterBank](../src/character_bank.js) sources awaiting admission and reserved compact buffers. `peakTransientBytes` is the largest simultaneous sum since the renderer started.
- `peakCreatureMs` tracks the slowest of three synchronous operations on a cache miss, covering a walking cell cut, scale and bounds measurement or diagonal profile projection. `peakMountMs` tracks the slowest mounted frame composition once its sheets are ready, including registration. Both record rounded synchronous elapsed milliseconds and exclude network waits. A null means no measurement is available, including before first use and in older six-column samples. Zero is a measured time rounded to zero.

These estimates can overlap and omit browser allocations. They cannot establish the device’s memory use. The recorder drops whole older launches as needed to keep stored history within 32,768 characters. Older clients may omit these extra fields on their next write. The export flag `saved` reports whether the current export wrote to storage, even if observing the game failed.

Cold entry starts at most six direct scene sheet requests per preload batch. Fonts, crops, character sheets and the regional queue have separate work. The field still waits for all required art. The [character bank](artwork/characters.md) limits full sheet decodes separately.

Once per second an independent timer checks for a visible running field with a player, a ready map and a measurable stage. After two seconds without observed callback progress it clears movement, invalidates the old callback and requests a repaint without a simulation step. A late delivery does nothing. A second stall before normal play resumes opens the existing **Resume** cover without waiting for another animation frame. Hidden pages and intentional pauses stay paused. A stopped process or a blocked main thread cannot run this check.

In the report, `stall` marks a missed callback interval and `wake` a successful repair draw. Read cumulative stalls and wakes even if an event has aged out. `navigation` codes 0 through 3 mean navigate, reload, history and prerender. `controlled` indicates a service worker controller. It cannot prove the worker revision. Scene bytes estimate pixels in the loaded scene image table at four bytes per pixel. Character admissions, evictions, queued images, peak bytes and active decodes describe a separate cache. These estimates can overlap. Never add them to infer iOS memory usage. Older rows keep their original columns with nulls for new observations.

**Travel observations.** Use changes between the last two samples to see which work continued. The [field](../src/scene_b.js) counts completed terrain paints, temporary ground draws and regional roof and surface builds. Reusing an old canvas for a new tile still counts as a paint. The existing building counter covers town shells and rooms. The [entry and play sampler](../src/game.js) records painter starts, whether the painter is awake, strip requests, current failed strip keys and estimated bytes in composed frames and clothing cells. A painter can run in a worker or on the page. A sleeping painter keeps its earlier method. The original 53 columns exclude the painter’s internal surfaces. Older rows have nulls in the new columns. The sampler never starts a painter, loads an image or exports a failure message.

A new boot after uninterrupted drawing can show history navigation. [WebKit process recovery](https://github.com/WebKit/WebKit/blob/1e2590c04bd58c011178957a36e683b154e5d017/Source/WebKit/UIProcess/WebPageProxy.cpp#L1999-L2039) can restore a page through the current history entry. Several [termination reasons](https://github.com/WebKit/WebKit/blob/1e2590c04bd58c011178957a36e683b154e5d017/Source/WebKit/UIProcess/WebPageProxy.cpp#L18104-L18125) can lead to recovery. The navigation code alone cannot identify a crash or its cause.

### Repeating a phone test

Crash testing starts a fresh Practice document for each trial. The roster action and [test controls](systems/menus.md#crash-testing) use the normal hosted game. PracticeBoot routes all character and world writes to disposable memory. CrashLab reads a matching one-use session ticket before the scene is built, sets a repeatable random seed, disables hostile encounters and prepares an equipped practice hero on dry ground. A direct URL or a reload without a ticket only shows results. Each start consumes the ticket before world entry. Only an explicit start, continuation or a successful timed run can request the next trial. Different builds cannot continue the same sequence.

CrashTrials keeps up to 28 attempts in `brasswake.trials.v1`, capped at 49,000 JSON characters. It checks for conflicting writes, sanitizes known numeric fields and records the latest readings and maxima about every two seconds. The first positive movement sample matters. A lost document after movement is a possible interruption. Time spent loading, leaving the app, stopping, route errors and successful completion are distinct. One tab at a time is required. A vanished process and a second live tab may look alike. An interrupted trial does not establish why the browser stopped.

Compare like devices, orientation, power conditions, build, route and completed distance. The timer begins after field entry. FPS and frame percentiles measure delivered scene callback intervals during play. The histogram rounds to 0.1 ms and groups intervals above one second in the last bucket. Worst time is separate. Loading includes document startup. These synthetic runs use ordinary field movement with an automated path, no incoming fights, Practice audio activation behavior and a fresh world. They do not replay an exact save, input trace, browser cache or OS process state.

Cache sizes are nominal pixels. Scene canvas allocation counts include only calls through Scene.mk. Cumulative requested bytes, retained rasters, terrain chunks, visible NPC candidates, ambient ticks and image-bank counts can overlap and omit temporary browser surfaces. Never interpret them as a device memory total. The small-cache comparison reduces the aggregate building budget from 88 to 22 MiB. It does not cap every backing surface. Use the [protocol tests](../qa/continuity/crash-lab.test.cjs) and [trial state tests](../qa/continuity/crash-trials.test.cjs) alongside the phone-lab browser journey.

### Interior comparison and last interval

The local crash history now includes repeated character sheet admissions, Tallyport architecture builds and cumulative Scene canvas requests. Earlier rows keep their original columns with nulls for new readings. A page restart resets these counters. The separate Practice report counts building builds across all tracked architecture caches.

[Compare interiors](systems/menus.md#crash-testing) uses the same route, fixed seed, camera and two-minute duration for P, S, R, T and Q. The first comparison starts with P. Only a new comparison switches the saved order. A successful timed walk requests the next document automatically. Continue after a lost document advances only after positive movement. A new build cannot resume an old run. The public auto flag marks automatic handoff, not a device cold start.

Trial checkpoints retain the previous interval’s elapsed time and selected counters alongside the latest sample. Compare the last two readings for admitted and repeated image volume, evictions, building builds and requested canvas pixels. The GitHub draft rounds byte columns to MiB and labels final changes with a plus sign. Missing deltas appear as a dash. The interval can be shorter than two seconds at completion. Neither an interruption nor large counters identify a process termination.

## State and saves

**Guided SQL lessons (planned).** A character can keep one unfinished step per concept. [Lesson bookmarks](systems/saves.md#backups-and-restore) use the current account format. The shared lesson record still belongs to the world.

The [hero quickbar](../src/player/quickbar.js) owns eight references and session edit state. [Inventory lookup](../src/inventory/quickbar_inventory.js) checks current ownership. [Menu presentation](../src/interface/menu_quickbar.js) projects the live ability catalog and binding choices. Game integration passes actions to combat, inventory and equipment authorities. See [migration](systems/saves.md#supported-formats) and [interaction](systems/menus.md#quickbar-and-abilities).

[Poker](systems/card-room.md) keeps up to 192 daily cash visits with stacks, paid buy-ins, limited reserves, breaks and mood in world.cardRooms and private observations in the character’s pokerBook. Each opponent remembers a few recent public observations in their mood. Older saves can omit these fields. Seat identities survive changes in the order of play. A cash interruption refunds only the saved stack once. The account’s Capital Open hand uses the existing owner checkpoint. Version 1 adds stable opponents, moods, read reservations and denomination counts. Older snapshots retain cards and spent reads while rebuilding missing display state. Fast Play and Auto Deal are local preferences. Temporary playback frames hold the last action, board and visible chip counts outside saves. Settlement runs once before the reveal. Resuming a paid Open hand shows the result without repeating the transfer.

**Commerce.** [TownTrade](../src/economy/town_trade.js) derives offers from the live role, local date, region and town. The registered hosts recheck identity, stock and payment before applying a quote. [Trade records](systems/saves.md#supported-formats) remain optional on the existing slot and household. Leave legacy random previews inert.

[Account versions, save ownership, backup, import, device recovery and map migration](systems/saves.md)

Record compatibility changes here and update [supported formats](systems/saves.md#supported-formats). For domain-specific fields see [timed piles](systems/inventory.md#ownership-and-interrupted-actions), [work](systems/professions.md#saved-work-and-reservations), [law](systems/law.md#identity-and-eligibility) and [SQL evidence](systems/sql-mastery.md#evidence-and-benefits).

## Boat intro

[Ship adapter and earlier checkpoints](story/arrival.md)

## Painted character system

[Character composition and pose registration](artwork/characters.md#painted-character-system)

## Registered menus

[SQL entry](systems/sql-mastery.md#editing-and-grading) has one implementation in [MenuSqlWorkbench](../src/menu_sql_workbench.js). Register the activity with its own draft and settlement callbacks. The editor takes the available screen while active. Keep activity navigation outside it and verify the surface in a gameplay checkpoint. Shared touch, keyboard, question and Assist behavior belongs to the workbench. Use the [common course](systems/sql-mastery.md#practice-data) for authored SQL. Resolve saved question IDs through the local catalog. Only the host activity can settle a grade.

[Registry, navigation and settlement](systems/menus.md#registered-menus)

## Build, test, publish

Use the [coding workflow](05_CODING_WORKFLOW.md). Production rules run directly in Node. Isolated sessions exercise real controls and rendering. Practice routes speed up specific scenes. Always use the normal roster for player creation and recovery.

### Hosted package

The default hosted build loads the game from a compact HTML shell and a deferred `vendor/game-<sha256>.js`. The shell paints the loading screen while the runtime downloads. The offline manifest covers both files. Hosted verification checks the exact commit, the HTML hash and the script hash named by that HTML. World selection warms shared SQL and regional art without building a world map. The scene initializes when the current character enters. The save owner gates scene snapshots and entry completion ignores requests superseded by a world or character change.

## Coding conventions (learned the hard way)

- **Edit by exact replacement.** Use a Python patch with `assert s.count(old) == 1`, or the Edit tool, so a stale anchor fails loudly instead of patching the wrong place.
- **Never put a `//` comment in the middle of a long line.** Much of game.js has many statements per line, and a mid-line `//` silently disables everything after it. In pass 23 this broke all loot granting. Put comments on their own line or use `/* */`.
- **Keep new numbers in one place**, as named constants near their system (for example, `CharacterLevels` for per-level allocations and `AdvancementRewards` for XP bonuses), and document them in the [owning guide](README.md#current-game-references).
- **Keep each pass small enough to test.** End with the checks required for its actual scope passing and relevant visual captures opened. Documentation needs no game tests/screenshots. Use the current verified scope-based selection.
- **Don't trust the art packing for scale.** Packed art is normalised to fill its cell. Scale in code (for example `MSC` for creatures) and check against the hero, who is about 65 art px tall (≈ 21.7 world px).
- **Use the units consistently.** World units are 16 px per tile. The canvas draws art at K = 3× sprite resolution: `lw`/`lh` convert hi-res art to world px.
- **Performance target:** 60 fps headless in town. Chunks are painted lazily. Avoid offscreen-canvas composite tricks; one WebKit build showed only the base layer.
- **Scrolling screens must not shrink their children.** `.q-body > *`, `#q-out > *` and `#f-out > *` are `flex-shrink: 0`; a wrapped chip row was once squeezed over the result box. Generic class names are scoped (`li.good`, not `.good`) because `.verdict.good` and `h2.good` picked up the list-row grid.
- **Keep the debug export** (`window.__bw`) available on localhost/file only, and extend it when new systems need tests.

## Untrusted input and safety

- Art and other uploads are untrusted:
  - Extract each archive into a new empty directory.
  - Keep scripts elsewhere.
  - Run Python on the files with `-I`.
  - Pass paths as arguments.
- Never handle API keys in chat or files.

## GitHub Pages hosting and offline play

The public repository is `https://github.com/caseyschindler123/Brasswake` and GitHub Pages hosts `https://caseyschindler123.github.io/Brasswake/`. The repository is the source of truth. The older artifact preview is separate from the hosted game.

### Selected batch deployment

Review the combined game with [Examine](../../.github/workflows/examine.yml). [Delivery](../../.github/workflows/deliver.yml) requires a reviewed commit and package. The [release procedure](05_CODING_WORKFLOW.md#commit-ci-and-publication) covers the owner decision, actual hosted controls and recovery.

GitHub Pages uses the Actions publishing source. The publication payload includes the shell, hashed runtime, local dependencies, offline files, release metadata and selected packed art, fonts and music. Raw art, slices, environments and local test screenshots are not published. To change art, rebuild locally and update the accepted manifest deliberately after validation, then commit the packed files. A missing or changed committed asset makes CI fail.

`npm run build` and `npm test` are also available in `game/`. `node arttools/check_packed_art.js` checks assets without Python or raw art. Keep credentials outside the source tree.

### Field recordings and creature voices

The [build](../build.js) and player share [effect file paths](../src/audio/effect_files.js). The build omits eight retired distant calls and verifies that each deflated creature call, injury, defeat, cave ambience and market ambience file inflates to the exact source WAV. The browser uses DecompressionStream before decoding these files. The [published effects check](../effect-budget.cjs) requires the combined size of packaged effects, field MP3s and credits to stay below 10 MiB. The offline manifest identifies the actual shipped bytes.

### Offline play, saves and remaining device checks

The running version comes from the release ID in the loaded HTML. The roster and Settings show its first eight characters. Offline play distinguishes that running version from the verified installation and the latest release seen online. An installed game can prepare a new release while the current tab keeps its original files. Only a new navigation changes the running version.

[Verified assets, interrupted updates and device limits](systems/saves.md#offline-play-saves-and-remaining-device-checks)

### Fitted town floors

After seeded world construction, [measured plans](../src/tallyport_plan.js) and [regional parcels](../src/scene_regional_forms.js) establish doors and wall outlines. [Service placement](../src/scene_trade.js) then binds staff to their existing address. [Regional rooms](../src/scene_regional_shops.js) apply the local furniture and clear obsolete collision caches. Floor solids, contact and rendering read the same rectangles. Rebuild the rooms on entry to a world. Save owned furniture separately. [Layout 4 recovery](systems/saves.md) translates affected old locations once, independently of the account version. Keep rural site IDs separate from public services.

After room fitting, check staff access and fit resident stops against the completed solids. Fit country travel against the final crossings. The [whole-building renderer](../src/scene_regional_diagonal.js) looks up the stable plan ID on approach and transfers the decoded exterior into the usual bounded shell cache. On entry the existing local room and stairs take over. The painted vessel and rider contacts follow the boat’s position without changing the saved hull or the pilot’s collision point.

When building a doorway or window cache, skip a shop fitting only if its padded screen bounds miss the entire opening. Keep touching edges, unmeasured layers and the existing actor depth rules.

## Decision log

- 2027-01-02. Cull hidden shop fittings before preparing room surfaces on approach to a doorway.
- 2027-01-02. Use layout 4 for displaced surface positions and share the roof cache with painted exteriors.

- 2027-01-01. Start destination sound preparation after the last scene warmup and a current-character check. This preserves the activation gesture while keeping scene work outside the recording deadline.

- 2027-01-01. Keep each character’s guided reading position separate from household SQL evidence.
- 2027-01-01. Use one audio context from character activation through the first frame. Keep sound recovery and unsupported browser feedback on the loading cover.

- 2026-12-31. Preserve the latest page transitions independently of the fault throttle. Use the existing two-second samples for artwork pressure estimates and synchronous creature and mount timing peaks. Keep the original crash report columns and pad earlier artwork samples with null timings.

- 2026-12-31. Keep crash history within the existing 32,768-character read limit by dropping the oldest complete launches only when needed. Set `saved` from the current export attempt even if observing the game fails. Use the same crash route waypoints in the runner and the generated-world checks.

- 2026-12-31. Keep private crossing plans transient and share the ordinary traveler budget.

- 2026-12-31. Use one owner for traveler actions across camera changes.

- 2026-12-31. Save cash visits and short-lived impressions by opponent in each world. Keep the player’s private notes and the Capital Open checkpoint separate.

- 2026-12-30. Carry the original item through a single shared listing and durable settlement. Keep active-time stock separate from the local-date catalog and preserve the identities of existing travelers.

- 2026-12-30. Planned for integration. Separate quickbar persistence, live inventory resolution and Character menu presentation. Keep active cooldowns with their combat owner.

- 2026-12-30. Add local observations for interrupted travel. Keep all previous row formats, sampling cadence and manual copy controls.

- 2026-12-29. Compare room previews and character loading in both orders. Preserve previous crash history and distinguish repeat image work from the ready image total.

- 2026-12-29. Keep repetitive phone diagnostics in disposable Practice documents and require a fresh user action after an interruption. Runs preserve synthetic observations independently of normal saves and crash reports.

- 2026-12-29. Detect missing callbacks independently of the display loop, bound cold image requests and keep earlier crash reports readable. Gate controlled online entry on a verified shell. The device update history moves to version 2 to reject old first writes. Account version 10 and era 1 stay unchanged. See [save compatibility](systems/saves.md) and [device checks](OPEN_ISSUES.md#home-screen-restart-and-frozen-field).

- 2026-12-29. Route world-space additions through the shared view so overlays and hit areas follow the same movement.

- 2026-12-29. Share field projection across the ground, scenery and controls to prevent rounding the same camera movement differently.
- 2026-12-29. A draw exception during Attack could prevent the SQL editor opening. Schedule that draw in the protected loop, verify the first frame and recover a lost backdrop on return. Keep enabled audio under the entry cover until it starts.

- 2026-12-29. Separate the poker display clock from financial settlement and saved decisions. Cancel obsolete timers on leave and re-entry.

- 2026-12-29. Separate cash visits, character notes, device speed and saved Open hands by lifetime.

- 2026-12-28. Planned for Northline. Keep company fixtures, learner evidence and character combat allowances in separate owners.
- 2026-12-28. Double the build limit for sound effects to 10 MiB. Keep the same packaged paths and strict cutoff.

- 2026-12-29. Preserve coarse observations across interrupted launches without changing the field scheduler or save data.
- 2026-12-28. Protect first paint and the field loop, keep a bounded diagnostic history and coordinate sound recovery with the loading cover.

- 2026-12-28. Apply lossless compression to the longer market loop and verify its offline decode within the existing effects budget.

- 2026-12-28. Move the physical town layout to revision 3 with stable lot IDs, reconstructed floor fittings and rural yards.

- 2026-12-28. Start world construction earlier and narrow art invalidation. Preserve surface and audio readiness, the ship checkpoint and the full offline install.

- 2026-12-28. Keep the character loading cover until scene warmup and enabled destination audio settle. Leave gesture recovery with the mixer.

- 2026-12-27. Plan one catalog per role and town and preserve existing household and character save boundaries.

- 2026-12-28. Store cave ambience losslessly with the compressed voices so the expanded field library fits the existing 5 MiB limit.

- 2026-12-27. Route all SQL editing through the shared workbench and store Auto Boost per character. Existing save formats remain supported.

- 2026-12-27. Give each source file one primary guide in the source map. Check ownership when files move.

- 2026-12-27. Separate town schedules, active hunts and interrupted backpack interactions to preserve player control and inventory ownership across clock changes.

- 2026-12-27. Let the scene become interactive while optional sound requests continue.
- 2026-12-27. Keep running, installed and published content identities separate. Prepare updates for existing installations and never reload an active session automatically.

- 2026-12-27. Check the complete effects budget after packing creature voices and adding field recordings.

- 2026-12-27. Use a manifest for ordered JavaScript and CSS so a system can grow without adding its implementation to the central adapter. Preserve the existing bundle and offline identity across this move.

- 2026-12-27. Link each subsystem to its runtime rules and verification. Retain the [earlier architecture decisions](reference/architecture-decisions.md) and the original source map for historical work.
