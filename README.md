# Brasswake

Brasswake is a mobile fantasy RPG where players learn SQL through combat, trade, and exploration.

[Play Brasswake](https://caseyschindler123.github.io/Brasswake/) · [Documentation](game/docs/README.md) · [Release history](game/docs/RELEASE_HISTORY.md)

## Find the current files

| Task | Start here |
| --- | --- |
| Play or check a release | [Public game](https://caseyschindler123.github.io/Brasswake/) and [verified releases](game/docs/RELEASE_HISTORY.md) |
| Change play or dialogue | [Source](game/src/), [gameplay](game/docs/02_GAMEPLAY.md) and [story coverage](game/docs/STORY_COVERAGE.md) |
| Extend a character or fit a weapon | [Sprite handbook](game/docs/character-assets/SPRITE_PRODUCTION.md) and [template checks](game/docs/character-assets/template-recovery.md) |
| Test a change | [Checks](game/qa/) and [scope guide](game/docs/05_CODING_WORKFLOW.md#scope-based-criteria) |

Use the latest main as the source for a new working copy. The local `work/` directory can contain experiments, shared tools and older evidence. Check ownership and recovery records before moving files there.

## Build and test locally

From the repository root:

```powershell
cd game
npm ci
npm run build
npm run dev
```

The build writes game/dist. The local server listens on [loopback](http://localhost:4173/Brasswake/). Run npm test for developer feedback. The [coding workflow](game/docs/05_CODING_WORKFLOW.md) describes player checks, exact reviews and recovery.

## Automatic coding workflow

Read [AGENTS.md](AGENTS.md) and the [project instructions](game/docs/PROJECT_INSTRUCTIONS.md). Keep lasting decisions in the [owning reference](game/docs/README.md#which-document-to-use). Hand off the exact commit, reference and evidence. The owner [retires each registered workspace](game/docs/05_CODING_WORKFLOW.md#automatic-worktree-retirement) as part of verified completion. The [release skill](.agents/skills/brasswake-release/SKILL.md) owns publishing.

## Artwork

The packed art, fonts and music live in `game/art/`. Follow the [art rebuild instructions](REBUILD_ART.md) to rebuild from Casey's read-only raw archive. See the [character art register](game/docs/character-assets/README.md) for current fits and the [character studies](character-studies/README.md) for historical reference and replay.

## GitHub Pages deployment

[Examine](.github/workflows/examine.yml) verifies candidates and runs [nightly](game/docs/NIGHTLY.md). [Deliver](.github/workflows/deliver.yml) publishes a reviewed package after an explicit decision and checks player journeys on the public site. See [release history](game/docs/RELEASE_HISTORY.md) and [offline and saves](game/docs/01_ARCHITECTURE.md#github-pages-hosting-and-offline-play).
