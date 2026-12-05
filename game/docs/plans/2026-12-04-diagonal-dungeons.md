# Diagonal dungeon rebuild

Released on December 5, 2026 UTC in [the diagonal world update](../RELEASE_HISTORY.md#diagonal-world-and-character-entry). The build plan and local observations below are historical. See [Dungeon design](../DUNGEON_DESIGN.md) for current geometry and palette rules.
## Scope and dependencies
- Baseline e29cdb599f3b42bdb1e069f57aad4fe9890edd17. Runtime defines four floors in each of eight dungeons. The revision 5 survey enumerates surface records, arrival points and every actor and interaction before the redesign.
- Risk: layout addresses are part of live and offline character saves. Resolve stable encounters by ID and validate layout-dependent state on migration. Retain chapter, reward, encounter, surface and death rules.
- Coordinate with creature work through the existing tile, opacity, spawn and encounter fields. Dungeon owns placements; other workstreams own creature behavior, housing and publication.
## Milestones
1. Record the old runtime, author eight floor briefs and measured plan data, and derive both plan views from runtime tiles.
2. Assemble Crystal Survey Caves and the first family tombs. Capture the entrance, a branch, crowd, occlusion and reciprocal landings on phone and desktop; post paths in the coordinator note and continue.
3. Complete the other floors, portable saves and bounded rendering. Run focused rules, travel journeys and browser captures before queuing.
## Pilot scale
- Survey caves: two rough chambers around a split geode. The central landmark occupies a 3 × 2 tile island and rises 4.2 m. The main view opens from a 3-tile shelf. A bypass hugs a still survey pool.
- Family tombs: a 3-tile avenue leads from the west into an 8-tile gathering chamber. A 1.5 m opening feeds a blue heron family niche. Wall height 2.4 m, lintel height 2.05 m, thickness 0.30 m. The exposed roof fall shows the court from the tomb wing.
- Both assets use 64 × 32 diamonds at reference scale and a 1.75 m adult.

## Implemented corrections

- Joined wall courses across individual tile bays and surfaced solid cover. Natural walls use offset samples, regional cut heights and darker shale in the Crystal Vaults. Raised planes and shoreline edges are drawn from registered tile sides.
- Replaced floating descents with clipped stair openings, textured treads and risers, a shaded lower cheek and a walkable threshold. Moved the pilot descents into their chambers. The flight centre, trigger line and destination offset come from the same geometry. Short labels keep the avatar and the flight visible.
- Separated dense encounter approaches with longer bays, line-of-sight cover and wider spawn spacing in the large works and deeper Old Barrows after early live-route healing stalls. The separate creature workstream owns behavior and damage.
- Relocated optional gates to shorter routes. Their closed masks leave the main path and controls reachable. Restored the original blue coil beside the Bilge’s optional docket route.
- Revision 6 keeps the save envelope and earned progress. Legacy player addresses and recoverable enemy loot resolve to the same-floor arrival. Current landings preserve fractional feet. The outdoor recovery point for player belongings stays in the original footprint.

## Reproduce the local evidence

Start the built local copy with `BW_TEST_PORT=31901`. Run the [plan exporter](../../test/dungeon-diagonal-plans.cjs) for the 32 paired drawings and full JSON coordinate register. Run [the capture script](../../test/capture-dungeon-diagonal.cjs) for the two pilots or pass `--all` for every floor at desktop and landscape phone sizes in Chromium and WebKit. Pass `--profile=portrait` for the 390 × 720 pilot captures. The [native controls script](../../test/dungeon-diagonal-controls.cjs) crosses the stair pairs and the eight surface thresholds with the ordinary movement stick. It checks left, centre and right landings, immediate reversal and a saved fractional landing. Its `--routes` mode walks from arrival to the floor objective or staircase and back with inactive hostiles in a prepared scene.

The [art inputs](../../../arttools/dungeon_diagonal_inputs.json) preserve the original built-in ImageGen prompts and source hashes. Repack with [the art script](../../../arttools/dungeon_diagonal_art.cjs) and the archived source directory. The offline manifest includes the new packed assets.

Use the focused dungeon, progression, save, architecture and packed-art tests. Keep the independent Tallyport west-rail regression. Treat browser emulation and the synthetic timing probe as local evidence. Physical devices and exact-commit hosted verification are separate.

## Local results

- The 50 focused core tests passed. The packed-art audit matched 3,180 files. The local build includes 33 new WebP assets.
- Checked all 32 floors at 844 × 390 and 1280 × 800 in both Chromium and WebKit. The four runs captured 128 scenes with zero page exceptions. Opened representative shots of all eight themes and the close and open pilots, including 390 × 720.
- Native controls crossed all eight surface thresholds and 24 interior pairs in both directions, 160 crossings per browser. The walk-and-retreat checks covered 64 legs and 2,650 tiles across all 32 floors with hostiles inactive. Landings were checked at the left edge, centre and right edge with immediate reversal and an actual save/reload.
- The prepared Old Barrows and Crystal Vaults play-throughs covered all four floors, earned combat wins, SQL, optional caches, keeper progression, vault loot, return and reload. The same-life corpse claim, old-layout recovery, dungeon death and surface retrieval, dojo stair and cold offline reopen regressions passed.
- On the 844 × 390 Windows benchmark with concurrent local checks, the face and ground caches reached about 22.1 MiB in a crowded view under a 27.7 MiB cap. Settled entry took 3.45–4.92 seconds cold and 3.21–3.99 seconds warm, including the 3.2-second transition banner. Crowded median frame intervals were about 33 ms in Chromium and 49–83 ms in WebKit. The WebKit 95th percentile reached 113 ms in the enclosed sample.

## Uninterrupted local expeditions

Each passing phone Chromium run walked from the surface through four floors, claimed the vault, reloaded, retreated and re-entered. Counts include retreat. These built snapshots predate the final release. GitHub ran separate component and progression checks on the published commit.

| Dungeon | Game build | Duration | Steps | Fights | SQL submissions |
|---|---|---:|---:|---:|---:|
| The Bilge Vaults | `081c906` | 33m 11s | 622 | 151 | 715 |
| The Sunken Sluice | `081c906` | 28m 11s | 614 | 159 | 532 |
| The Old Barrows | `081c906` | 26m 47s | 679 | 118 | 448 |
| The Tanglewarren | `7b5ec9f` | 22m 17s | 810 | 139 | 333 |
| Slagdeep | `7b5ec9f` | 21m 49s | 878 | 129 | 311 |
| The Crystal Vaults | `7b5ec9f` | 16m 39s | 800 | 87 | 241 |
| The Ice Halls | `7b5ec9f` | 19m 33s | 874 | 130 | 342 |
| The Sealed Stacks | `081c906` | 22m 25s | 545 | 157 | 500 |

The fixtures started at the 700-point skill and 225-point attribute limits, with legendary regional gear and 50 draughts. The test supplied correct SQL through the editor and shortened presentation delays. Combat cooldowns and enemy attacks stayed active. These runs establish route completion for prepared characters. They do not measure typical human survival.

Several builds died on Floor III of the Sealed Stacks during overlapping pursuits. The passing archer used enchantments available before entry. No enemies were removed for this run. Watch that approach when testing less experienced characters.

Keep same-floor waypoints off crossing thresholds. Space interactive objects away from stair approaches. Inspect both orientations of each drop, including inside corners, at gameplay zoom. Test reciprocal crossings with a player and a traveling adventurer.
