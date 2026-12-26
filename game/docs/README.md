# Brasswake documentation

For development, start with the [repository instructions](../../AGENTS.md), then [Project Instructions](PROJECT_INSTRUCTIONS.md) and the [Coding Workflow](05_CODING_WORKFLOW.md). The references below own current rules. Use the [plans index](plans/README.md) for proposals and implementation evidence, and [Release History](RELEASE_HISTORY.md) for public versions, checks and limitations.

## Which document to use

| Question | Authoritative record |
| --- | --- |
| What is available to players now? | Match the [public receipt](https://caseyschindler123.github.io/Brasswake/release.json) to [release history](RELEASE_HISTORY.md). Use the matching source and the topic guides below. |
| How should the next change work? | Start with the current guide, then read its dated decisions. A plan can explain intent or a rejected option. Check its delivery before treating it as a game rule. |
| What can an artist reuse? | Start with the [character register](character-assets/README.md). Check the body, action, view, revision and exact scope of approval. |
| Where does a new finding belong? | Update the owning guide and its decision log. Follow [completion and retirement](05_CODING_WORKFLOW.md#automatic-worktree-retirement). |
| What changed during reconciliation? | See the [deployed-game comparison](plans/2026-12-26-reference-consolidation.md). |

## Current game references

See the [story coverage register](STORY_COVERAGE.md) for the dialogue, physical action and teaching reviews. See the [original staging review](plans/2026-12-26-living-story.md), the [first strike](plans/2026-12-26-first-strike.md) and the [character template checks](character-assets/template-recovery.md).

| Topic | Rules and implementation | Related checks |
| --- | --- | --- |
| Pilgrimage, marks and household discoveries | [Progression](02_GAMEPLAY.md#pilgrimage-progression), [entry schedule](02_GAMEPLAY.md#11-dojos), [story guide](STORY_BIBLE.md) | [Related checks](../qa/rules/pilgrimage.test.cjs) |
| Runtime, saves and offline play | [Architecture](01_ARCHITECTURE.md) | [Related checks](../qa/continuity/index.cjs) |
| Seasons, weather and sleep | [Time and rest](02_GAMEPLAY.md#seasons-and-livelihoods), [shared world calendar](01_ARCHITECTURE.md#shared-world-calendar-and-travel) | [Related checks](../qa/rules/travel.test.cjs) |
| Living Wilderness | [Finding, studying and taming animals](02_GAMEPLAY.md#3-world), [painted motion](CREATURE_ANIMATION.md) | [Outdoor journeys](../qa/journey/living-wilderness.cjs), [habitats and taming](../qa/rules/wilderness.test.cjs), [combat](../qa/rules/wilderness-combat.test.cjs) |
| Water, roads and camps | [Crossings and fires](WORLD_ROUTES.md), [mountains and caves](MOUNTAINS_AND_CAVES.md), [boats and ferries](02_GAMEPLAY.md#3-world) | [Related checks](../qa/rules/field.cjs) |
| Careers and seasonal work | [Pay and progression](02_GAMEPLAY.md#seasons-and-livelihoods), [Kell and the Crystal Archive](TOWN_DESIGN.md#kell-and-the-crystal-archive), [Power Scrolls and earned tomes](plans/2026-12-21-seasons-advancement.md#player-rules) | [Related checks](../qa/rules/livelihood.test.cjs) |
| Characters and the Marigold | [Accounts and characters](02_GAMEPLAY.md#2-accounts-and-characters), [Boat intro](02_GAMEPLAY.md#boat-intro) | [Related checks](../qa/journey/arrival.cjs) |
| Levels, allocation and advancement | [Character development](02_GAMEPLAY.md#4-characters-skills-and-paths), [level and ceiling table](plans/2026-12-07-progression-level-table.md), [runtime and save rules](plans/2026-12-07-progression-runtime-and-reset.md) | [Related checks](../qa/rules/boundaries.test.cjs) |
| SQL learning across professions | [Household mastery](02_GAMEPLAY.md#household-sql-mastery), [Curriculum and Ledger](plans/2026-12-07-progression-sql-curriculum.md) | [Related checks](../qa/rules/sql.test.cjs) |
| Towns, workshops, routes and dialogue | [World interactions](02_GAMEPLAY.md#cartography-manual-movement-and-lived-in-towns), [Town Design](TOWN_DESIGN.md) | [Related checks](../qa/rules/world.test.cjs) |
| Houses, farms, stables and taming | [Houses](02_GAMEPLAY.md#10-houses), [Farming, foraging and taming](02_GAMEPLAY.md#household-farming-foraging-and-taming) | [Related checks](../qa/rules/livelihood.test.cjs) |
| Eight dungeons | [Dungeon gameplay](02_GAMEPLAY.md#dungeons), [Dungeon Design](DUNGEON_DESIGN.md) | [Related checks](../qa/rules/world.test.cjs) |
| Combat, stealth and technique teaching | [Combat and covert work](02_GAMEPLAY.md#5-combat-and-covert-work), [Dojos](02_GAMEPLAY.md#11-dojos) | [Related checks](../qa/rules/gameplay.test.cjs) |
| Crime, town watch and bounty hunting | [Player rules](02_GAMEPLAY.md#crime-and-bounties), [implementation and release status](plans/2026-12-25-murderer-system.md) | [Browser cases](../qa/journey/bounty.cjs), [law rules](../qa/rules/criminal-law.test.cjs) |
| Phone input, rotation and keyboard | [Phone layout and touch alignment](01_ARCHITECTURE.md#phone-layout-and-touch-alignment) | [Related checks](../qa/journey/arrival.cjs) |

## Art, audio and writing

- For the look, curation and asset families see [Art Style](03_ART_STYLE.md). Start sprite work in the [production handbook](character-assets/SPRITE_PRODUCTION.md). Use the [character art register](character-assets/README.md) for current fits and [Art Review Protocol](ART_REVIEW_PROTOCOL.md) for approval scope and evidence. Follow the [art rebuild guide](../../REBUILD_ART.md) for the raw-to-packed workflow.
- [Creature Animation](CREATURE_ANIMATION.md) covers native render and illustrated motion, contact registration, packing and runtime verification.
- [Human motion records](character-assets/motion.md) cover the illustrated weapon, casting, defense and dojo actions.
- [Dialogue and field sounds](plans/2026-12-26-dialogue-and-sound.md) covers reading, decisions, quiet loot, passing mounts and water. Browser checks include `dialogue-consent`, `coast-sound` and offline restart.
- [Audio preparation](../../arttools/music/README.md) covers the soundtrack and effects catalog.
- Use [Writing Style](04_WRITING_STYLE.md) for prose and menus, [examples](WRITING_EXAMPLES.md) for tone, [character personalities](CHARACTER_PERSONALITIES.md) for speakers and the [Story Bible](STORY_BIBLE.md) for continuity. [Story Coverage](STORY_COVERAGE.md) records dated editorial review scope. [The game writing guide](../STYLE.md) mirrors the writing master.

## Development and verification

- [Workflow](05_CODING_WORKFLOW.md) owns integration, release gates and retirement. [Player checks](BROWSER_DEVELOPMENT.md) owns local browser work. [Nightly](NIGHTLY.md) owns scheduled regression, trial evidence and storage.
- [Pilgrimage](pilgrimage/README.md) separates authored material from implemented rules. [Story coverage](STORY_COVERAGE.md) records what was reviewed.
- For world art, use the [housing](reference/housing-catalog-art-sources.md), [scenery](reference/town-catalog-scenery-sources.md), [roof deposits](reference/roof-deposit-art-sources.md) and [roof materials](reference/roof-material-art-sources.md) source records.

## Historical records

- The [Seasons release](RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) shipped on December 22, 2026 UTC. The [project records](plans/README.md#seasons-world-travel-and-livelihoods) cover the world redesign, career and combat studies, and six equipped sprite corrections.
- [Release History](RELEASE_HISTORY.md) records exact public evidence. The [plans index](plans/README.md) links related build records, superseded studies and tooling changes.
- The [path playthrough audit](PATH_PLAYTHROUGH_AUDIT.md) preserves the pre-level, use-based skill campaigns and findings from its dated checkpoint. Use the [coding workflow](05_CODING_WORKFLOW.md) to choose current checks.
- [Living world passes](../PLAN_LIVING_WORLD.md) and [art delivery passes](../../arttools/WHEN_ART_ARRIVES.md) preserve earlier tooling, experiments and visual provenance.

## Decision log

- 2026-12-26. Separate current rules, design intent, proof and workspace completion in the topic index. Keep dated investigations at stable paths.
