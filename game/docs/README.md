# Brasswake documentation

For development, start with the [repository instructions](../../AGENTS.md), then [Project Instructions](PROJECT_INSTRUCTIONS.md) and the [Coding Workflow](05_CODING_WORKFLOW.md). The references below own current rules. Use the [plans index](plans/README.md) for proposals and implementation evidence, and [Release History](RELEASE_HISTORY.md) for public versions, checks and limitations.

For parallel work, start with [Development](DEVELOPMENT.md). For a candidate or an interrupted delivery, use [Release](RELEASE.md). The [storage policy](NIGHTLY.md#storage) governs temporary output and deferred workspace checks.

## Which document to use

| Question | Authoritative record |
| --- | --- |
| What is available to players now? | Match the [public receipt](https://caseyschindler123.github.io/Brasswake/release.json) to [release history](RELEASE_HISTORY.md). Use the matching source and the topic guides below. |
| How should the next change work? | Start with the current guide, then read its dated decisions. A plan can explain intent or a rejected option. Check its delivery before treating it as a game rule. |
| What can an artist reuse? | Start with the [character register](character-assets/README.md). Check the body, action, view, revision and exact scope of approval. |
| Where does a new finding belong? | Update the owning guide and its decision log. Follow [completion and retirement](05_CODING_WORKFLOW.md#automatic-worktree-retirement). |
| What changed during reconciliation? | See the [deployed-game comparison](plans/2026-12-26-reference-consolidation.md). |

## Current game references

Start with [Gameplay](02_GAMEPLAY.md) by player action or [Architecture](01_ARCHITECTURE.md) by runtime boundary. Each topic below owns one set of current rules, its exceptions, implementation links and checks. Use the [actual inventory](05_CODING_WORKFLOW.md#commands-and-selection) to select verification across affected topics.

| Question | Current guide | Check or supporting reference |
| --- | --- | --- |
| Who owns a character, and how are points spent? | [Characters and progression](systems/characters.md) | [Levels and limits](../qa/rules/boundaries.test.cjs) |
| What survives a failed write, import or update? | [Saves and account recovery](systems/saves.md) | [Continuity](../qa/continuity/index.cjs) |
| What counts toward weight, drops or recovery? | [Inventory and recovery](systems/inventory.md) | [Load and timed piles](../qa/rules/carry_load.test.cjs) |
| What changes an item's stats? | [Equipment and crafting](systems/equipment.md) | [Actual bonuses](../src/equipment_rules.js) |
| How do attacks, SQL power and stealth interact? | [Combat and covert work](systems/combat.md) | [Boost](../qa/journey/boost.cjs) |
| When can a traveler be attacked or a bounty paid? | [Crime and bounties](systems/law.md) | [Law](../qa/rules/criminal-law.test.cjs) |
| How are loot, prices and sales calculated? | [Rewards, prices and trade](systems/economy.md) | [Transactions](../qa/rules/boundaries.test.cjs) |
| Which duties, costs and clocks apply to work? | [Professions and household work](systems/professions.md) | [Livelihoods](../qa/rules/livelihood.test.cjs) |
| Which water, tackle or vessel can I use? | [Fishing, tackle and catches](systems/fishing.md) | [Shore access](../qa/rules/travel.test.cjs) |
| How do homes and objects move safely? | [Housing and furnishings](systems/housing.md) | [Foundations and access](../qa/rules/world.test.cjs) |
| Which attempts count for learning or automatic checks? | [Household SQL mastery](systems/sql-mastery.md) | [SQL grading](../qa/rules/sql.test.cjs) |
| Where are exam study and gambling rules? | [Card rooms](systems/card-room.md) | [Wheel](../qa/journey/night.cjs) |
| Who owns keyboard, touch, back and task state? | [Menus and input](systems/menus.md) | [Controls](../qa/journey/controls.cjs) |
| What starts or stops a sound? | [Music and effects](systems/audio.md) and [birds and weather](systems/audio.md#birds-and-weather) | [Coast](../qa/journey/coast-sound.cjs) |
| How do movement, contact and maps work? | [Movement and travel](world/movement.md) | [Routes](WORLD_ROUTES.md) and [mountains](MOUNTAINS_AND_CAVES.md) |
| How do I read the clock and plan a day? | [Almanac, weather and sleep](world/calendar.md) | [Almanac](../qa/journey/almanac.cjs) and [sleep](../qa/rules/playfeedback.test.cjs) |
| Where do animals appear and respawn? | [Wildlife](world/wilderness.md) | [Outdoor journeys](../qa/journey/living-wilderness.cjs) |
| What belongs in each region and service? | [Towns and public buildings](world/settlements.md) | [Town Design](TOWN_DESIGN.md) and [Kell](TOWN_DESIGN.md#kell-and-the-crystal-archive) |
| What happens when entering or leaving a floor? | [Dungeon play and recovery](world/dungeons.md) | [Dungeon Design](DUNGEON_DESIGN.md) |
| What advances an opening conversation or an older save? | [Arrival](story/arrival.md) | [Marigold](../qa/journey/arrival.cjs) |
| What belongs to the main story or household? | [Pilgrimage](story/pilgrimage.md) | [Story Bible](STORY_BIBLE.md) and [campaign checks](../qa/rules/pilgrimage.test.cjs) |
| How does a lesson differ from an official meeting? | [Dojos and entry](story/dojos.md) | [Grounds](../qa/journey/grounds.cjs) |
| What determines a visible pose? | [Character rendering](artwork/characters.md) | [Character register](character-assets/README.md) |
| What can the renderer skip or cache? | [Field rendering](artwork/field.md) | [Art direction](03_ART_STYLE.md) |

For a release review, cite the guide containing the actual rule. If a rule moved since the published build, name its former owner in `beforeGuide` and its new owner in `guide`. Both are paths relative to this directory. Use [the review procedure](05_CODING_WORKFLOW.md#documentation-before-publication). The [checker](../qa/docs.cjs) accepts registered topics and existing guide paths. Keep the exact text, rationale and new dated decision for each changed rule.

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

- Read [earlier gameplay decisions](reference/gameplay-decisions.md) and [earlier engineering decisions](reference/architecture-decisions.md) for prior versions. The [level table](plans/2026-12-07-progression-level-table.md), [runtime study](plans/2026-12-07-progression-runtime-and-reset.md), [SQL curriculum](plans/2026-12-07-progression-sql-curriculum.md) and [career rewards](plans/2026-12-21-seasons-advancement.md#player-rules) explain the progression design.
- See the [story staging review](plans/2026-12-26-living-story.md), [first strike](plans/2026-12-26-first-strike.md), [criminal encounters](plans/2026-12-25-murderer-system.md) and [template checks](character-assets/template-recovery.md) for scope and verification.

- The [Seasons release](RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) shipped on December 22, 2026 UTC. The [project records](plans/README.md#seasons-world-travel-and-livelihoods) cover the world redesign, career and combat studies, and six equipped sprite corrections.
- [Release History](RELEASE_HISTORY.md) records exact public evidence. The [plans index](plans/README.md) links related build records, superseded studies and tooling changes.
- The [path playthrough audit](PATH_PLAYTHROUGH_AUDIT.md) preserves the pre-level, use-based skill campaigns and findings from its dated checkpoint. Use the [coding workflow](05_CODING_WORKFLOW.md) to choose current checks.
- [Living world passes](../PLAN_LIVING_WORLD.md) and [art delivery passes](../../arttools/WHEN_ART_ARRIVES.md) preserve earlier tooling, experiments and visual provenance.

## Decision log

- 2026-12-27. Index regional bird and weather rules alongside the coastal play check.

- 2026-12-27. Link current rules, implementation and verification from the same topic. Keep published evidence and earlier decisions separate. Preserve earlier links through the gameplay and architecture indexes.

- 2026-12-26. Separate current rules, design intent, proof and workspace completion in the topic index. Keep dated investigations at stable paths.
