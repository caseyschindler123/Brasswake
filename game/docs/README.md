# Brasswake documentation

For development, start with the [repository instructions](../../AGENTS.md), then [Project Instructions](PROJECT_INSTRUCTIONS.md) and the [Coding Workflow](05_CODING_WORKFLOW.md). The references below own current rules. Use the [plans index](plans/README.md) for proposals and implementation evidence, and [Release History](RELEASE_HISTORY.md) for public versions, checks and limitations.

## Current game references

| Topic | Rules and implementation | Related checks |
| --- | --- | --- |
| Runtime, saves and offline play | [Architecture](01_ARCHITECTURE.md) | [Save compatibility](../test/save-compatibility.test.js), [offline flow](../test/browser/offline-flow.js) |
| Seasons, weather and sleep | [Time and rest](02_GAMEPLAY.md#seasons-and-livelihoods), [shared world calendar](01_ARCHITECTURE.md#shared-world-calendar-and-travel) | [Calendar](../test/world-calendar.test.js), [light and weather](../test/seasonal-environment.test.js) |
| Water, roads and camps | [Crossings and fires](WORLD_ROUTES.md), [mountains and caves](MOUNTAINS_AND_CAVES.md), [boats and ferries](02_GAMEPLAY.md#3-world) | [Routes](../test/world-routes.test.js), [ice and thaw](../test/seasonal-surface.test.js), [travel](../test/browser/world-travel.js) |
| Careers and seasonal work | [Pay and progression](02_GAMEPLAY.md#seasons-and-livelihoods), [Kell and the Crystal Archive](TOWN_DESIGN.md#kell-and-the-crystal-archive), [Power Scrolls and earned tomes](plans/2026-12-21-seasons-advancement.md#player-rules) | [Fishing](../test/fishing-seasons.test.js), [career advancement](../test/career-advancement.test.js), [skill ceilings](../test/character-levels.test.js) |
| Characters and the Marigold | [Accounts and characters](02_GAMEPLAY.md#2-accounts-and-characters), [Boat intro](02_GAMEPLAY.md#boat-intro) | [Creation and boarding](../test/browser/prologue.js) |
| Levels, allocation and advancement | [Character development](02_GAMEPLAY.md#4-characters-skills-and-paths), [level and ceiling table](plans/2026-12-07-progression-level-table.md), [runtime and save rules](plans/2026-12-07-progression-runtime-and-reset.md) | [Level progression](../test/browser/level-progression.js), [balance replay](../test/balance/progression-release.md), [save-era isolation](../test/progression-reset.test.js) |
| SQL learning across professions | [Curriculum and Ledger](plans/2026-12-07-progression-sql-curriculum.md) | [Professional SQL and the Ledger](../test/browser/profession-curriculum.js) |
| Towns, workshops, routes and dialogue | [World interactions](02_GAMEPLAY.md#cartography-manual-movement-and-lived-in-towns), [Town Design](TOWN_DESIGN.md) | [Regional town routes](../test/browser/regional-towns.js), [buildings and walking](../test/browser/world-buildings.js), [NPC interactions](../test/browser/npc-appearance.js) |
| Houses, farms, stables and taming | [Houses](02_GAMEPLAY.md#10-houses), [Farming, foraging and taming](02_GAMEPLAY.md#household-farming-foraging-and-taming) | [Estates](../test/browser/world-buildings.js), [farm journeys](../test/browser/farm.js), [household rules](../test/farm.test.js) |
| Eight dungeons | [Dungeon gameplay](02_GAMEPLAY.md#dungeons), [Dungeon Design](DUNGEON_DESIGN.md) | [Dungeon scenarios](../test/browser/dungeons.js), [expedition runner](../test/dungeon-expeditions.js) |
| Combat, stealth and technique teaching | [Combat and covert work](02_GAMEPLAY.md#5-combat-and-covert-work), [Dojos](02_GAMEPLAY.md#11-dojos) | [Live combat](../test/browser/live-combat.js), [SQL practice boundaries](../test/browser/learning-boundaries.js) |
| Phone input, rotation and keyboard | [Phone layout and touch alignment](01_ARCHITECTURE.md#phone-layout-and-touch-alignment) | [Landscape and portrait controls](../test/browser/landscape-ui.js) |

## Art, audio and writing

- Start with [Art Style](03_ART_STYLE.md) for the look, curation and asset families. Use the [character art register](character-assets/README.md) for current fits and [Art Review Protocol](ART_REVIEW_PROTOCOL.md) for approval scope and evidence. Follow the [art rebuild guide](../../REBUILD_ART.md) for the raw-to-packed workflow.
- [Creature Animation](CREATURE_ANIMATION.md) covers native render and illustrated motion, contact registration, packing and runtime verification.
- [Human motion records](character-assets/motion.md) cover the illustrated weapon, casting, defense and dojo actions.
- [Audio preparation](../../arttools/music/README.md) covers the soundtrack and effects catalog.
- Use [Writing Style](04_WRITING_STYLE.md) for prose and menus and the [Story Bible](STORY_BIBLE.md) for continuity. [Story Coverage](STORY_COVERAGE.md) records dated editorial review scope. [The game writing guide](../STYLE.md) mirrors the writing master.

## Historical records

- The [Seasons release](RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) shipped on December 22, 2026 UTC. The [project records](plans/README.md#seasons-world-travel-and-livelihoods) cover the world redesign, career and combat studies, and six equipped sprite corrections.
- [Release History](RELEASE_HISTORY.md) records exact public evidence. The [plans index](plans/README.md) links related build records, superseded studies and tooling changes.
- The [path playthrough audit](PATH_PLAYTHROUGH_AUDIT.md) preserves the pre-level, use-based skill campaigns and findings from its dated checkpoint. Use the [coding workflow](05_CODING_WORKFLOW.md#choose-the-development-environment) to choose current checks.
- [Living world passes](../PLAN_LIVING_WORLD.md), [art delivery passes](../../arttools/WHEN_ART_ARRIVES.md), [painted-character pipeline replay](../../arttools/PAINTED_CHARACTERS.md) and [character studies](../../character-studies/README.md) preserve earlier tooling, experiments and visual provenance.
