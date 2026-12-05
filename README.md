# Brasswake

Brasswake is a mobile fantasy RPG where players learn SQL through combat, trade, and exploration.

[Play Brasswake](https://caseyschindler123.github.io/Brasswake/) · [Documentation](game/docs/README.md) · [Release history](game/docs/RELEASE_HISTORY.md)

## Build and test locally

From the repository root:

```powershell
cd game
npm ci
npm run build
npm run dev
```

The build writes `game/dist/` with the HTML, versioned game bundle, packed assets and release receipt. The local server hosts the game and the [disposable developer playground](http://localhost:8781/__dev). To choose tests or prepare a scenario, use the [coding workflow](game/docs/05_CODING_WORKFLOW.md#commands-and-selection).

## Automatic coding workflow

Start with [AGENTS.md](AGENTS.md) and the [project instructions](game/docs/PROJECT_INSTRUCTIONS.md). Development ends with local verification and a queued commit. Say **deploy** in a new Brasswake chat to inspect the queue and select the commits to publish. The [release procedure](.agents/skills/brasswake-release/SKILL.md) owns the commands and CI handoffs.

## Artwork

The packed art, fonts and music live in `game/art/`. Follow the [art rebuild instructions](REBUILD_ART.md) to rebuild from Casey's read-only raw archive. See the [character art register](game/docs/character-assets/README.md) for current fits and the [character studies](character-studies/README.md) for historical reference and replay.

## GitHub Pages deployment

[GitHub Actions](https://github.com/caseyschindler123/Brasswake/actions/workflows/pages.yml) checks the selected batch and verifies the exact published commit and served files. The [release history](game/docs/RELEASE_HISTORY.md) records verified releases and their limits. See the [offline and saves reference](game/docs/01_ARCHITECTURE.md#github-pages-hosting-and-offline-play) for browser-local saves, portable backups and offline play.
