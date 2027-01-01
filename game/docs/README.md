# Brasswake documentation

**[Choose an existing template](guides/README.md)** before adding a vendor, screen, item, NPC, creature, building, quest, [scripted scene or conversation](guides/dialogue.md) or artwork. Each guide links the working example, reusable checklist and tests.

For development, start with the [repository instructions](../../AGENTS.md), then [Project Instructions](PROJECT_INSTRUCTIONS.md) and the [Coding Workflow](05_CODING_WORKFLOW.md). The references below own current rules. Use the [source map](MODULES.md) for module owners, the [open issues](OPEN_ISSUES.md) for unresolved findings and [Release History](RELEASE_HISTORY.md) for public versions, checks and limitations.

For parallel work, start with [Development](DEVELOPMENT.md). For a candidate or an interrupted delivery, use [Release](RELEASE.md). The [storage policy](NIGHTLY.md#storage) governs temporary output and deferred workspace checks.

## Which document to use

| Question | Authoritative record |
| --- | --- |
| What is available to players now? | Match the [public receipt](https://caseyschindler123.github.io/Brasswake/release.json) to [release history](RELEASE_HISTORY.md). Use the matching source and the topic guides below. |
| How should the next change work? | Start with the current guide, then read its dated decisions. Check open issues and confirm what has shipped. |
| What can an artist reuse? | Start with the [character register](character-assets/README.md). Check the body, action, view, revision and exact scope of approval. |
| Where does a new finding belong? | Update the owning guide and its decision log. Follow [completion and retirement](05_CODING_WORKFLOW.md#automatic-worktree-retirement). |
| Where should a file go? | Find the [module owner](MODULES.md), follow the [development guide](DEVELOPMENT.md) and keep [temporary plans](05_CODING_WORKFLOW.md#temporary-plans) in the assigned output. |

## Current game references

Start with [Gameplay](02_GAMEPLAY.md) by player action or [Architecture](01_ARCHITECTURE.md) by runtime boundary. Each topic below owns one set of current rules, its exceptions, implementation links and checks. Use the [actual inventory](05_CODING_WORKFLOW.md#commands-and-selection) to select verification across affected topics.

| Question | Current guide | Check or supporting reference |
| --- | --- | --- |
| How do I prevent performance regressions? | [Performance review](BROWSER_DEVELOPMENT.md#performance-review) | [Automatic limits](BROWSER_DEVELOPMENT.md#automatic-checks) · [Paired timing](BROWSER_DEVELOPMENT.md#field-timing) |
| How do I compare phone performance across builds? | [Crash testing](systems/menus.md#crash-testing) · [Compare interiors](systems/menus.md#compare-interiors) | [Protocol and limits](01_ARCHITECTURE.md#repeating-a-phone-test) · [Trial state](../src/core/crash_trials.js) |
| How do I copy a crash report? | [Crash reports](systems/menus.md#crash-reports) | [Local history](01_ARCHITECTURE.md#local-crash-report) · [Recorder checks](../qa/continuity/crash-recorder.test.cjs) |
| Who owns a character, and how are points spent? | [Characters and progression](systems/characters.md) | [Levels and limits](../qa/rules/boundaries.test.cjs) · [Modules](MODULES.md#characters-and-progression) |
| What survives a failed write, import or update? | [Saves and account recovery](systems/saves.md) | [Continuity](../qa/continuity/index.cjs) · [Modules](MODULES.md#saves-and-offline-updates) |
| What counts toward weight, drops or recovery? | [Inventory and recovery](systems/inventory.md) | [Load and timed piles](../qa/rules/carry_load.test.cjs) · [Modules](MODULES.md#bag-and-item-weight) |
| What changes an item's stats? | [Equipment and crafting](systems/equipment.md) | [Actual bonuses](../src/equipment_rules.js) · [Modules](MODULES.md#equipment-and-crafting) |
| How do attacks, SQL power and stealth interact? | [Combat and covert work](systems/combat.md) | [Offensive actions](../qa/journey/boost.cjs) · [Modules](MODULES.md#combat-and-stealth) |
| When can a traveler be attacked or a bounty paid? | [Crime and bounties](systems/law.md) | [Law](../qa/rules/criminal-law.test.cjs) · [Modules](MODULES.md#crime-and-bounties) |
| How do NPCs choose attacks and continue a fight out of sight? | [Traveler combat](systems/combat.md#traveler-combat) | [Tactics](../qa/rules/traveler-tactics.test.cjs) · [Encounters](../qa/rules/traveler-encounters.test.cjs) · [Hunts](../qa/rules/traveler-hunts.test.cjs) · [Restore](../qa/continuity/traveler-combat.test.cjs) |
| How are loot, prices and sales calculated? | [Rewards, prices and trade](systems/economy.md) | [Town catalog](../src/economy/town_trade.js) · [Secondhand stock](../src/economy/world_market.js) · [Transactions](../qa/rules/world-market.test.cjs) · [Modules](MODULES.md#trade-and-rewards) |
| Which duties, costs and clocks apply to work? | [Professions and household work](systems/professions.md) | [Livelihoods](../qa/rules/livelihood.test.cjs) · [Modules](MODULES.md#work-and-farming) |
| Where are the island landing paths? | [Island landings and fishing](world/living-islands.md) | [Checks](../qa/rules/living-islands.test.cjs) · [Modules](MODULES.md#living-islands) |
| Which streams have protected pockets? | [Channel shape and depth](world/living-channels.md) | [Checks](../qa/rules/living-channels.test.cjs) · [Modules](MODULES.md#living-channels) |
| How do the seasons and discoveries work? | [Fish movement and discoveries](systems/living-fisheries.md) | [Checks](../qa/rules/living-fisheries.test.cjs) · [Modules](MODULES.md#living-fisheries) |
| Which water, tackle or vessel can I use? | [Fishing, tackle and catches](systems/fishing.md) | [Shore access](../qa/rules/travel.test.cjs) · [Modules](MODULES.md#fishing-and-tackle) |
| How do homes and objects move safely? | [Housing and furnishings](systems/housing.md) | [Foundations and access](../qa/rules/world.test.cjs) · [Modules](MODULES.md#housing-and-furnishings) |
| How do Northline lessons, transfer checks and household benefits work? | [Household SQL mastery](systems/sql-mastery.md) | [Company fixtures](../qa/rules/northline.test.cjs) · [SQL grading](../qa/rules/sql.test.cjs) · [Modules](MODULES.md#sql-and-practice) |
| Where are exam study and gambling rules? | [Card rooms](systems/card-room.md) | [Wheel](../qa/journey/night.cjs) · [Modules](MODULES.md#card-rooms-and-exams) |
| How do I assign an ability, skill, weapon or item? | [Quickbar and abilities](systems/menus.md#quickbar-and-abilities) · [Inventory identity](systems/inventory.md#bag-and-kits) | [Binding checks](../qa/rules/quickbar.test.cjs) · [Save formats](systems/saves.md#supported-formats) |
| Who owns keyboard, touch, back and task state? | [Menus and input](systems/menus.md) | [Controls](../qa/journey/controls.cjs) · [Modules](MODULES.md#menus-and-input) |
| What starts or stops a sound? | [Music and effects](systems/audio.md) and [birds and weather](systems/audio.md#birds-and-weather) | [Coast](../qa/journey/coast-sound.cjs) · [Modules](MODULES.md#music-and-effects) |
| How do movement, contact and maps work? | [Movement and travel](world/movement.md) | [Routes](WORLD_ROUTES.md) and [mountains](MOUNTAINS_AND_CAVES.md) · [Modules](MODULES.md#travel-and-maps) |
| How do I read the clock and plan a day? | [Almanac, weather and sleep](world/calendar.md) | [Almanac](../qa/journey/almanac.cjs) and [sleep](../qa/rules/playfeedback.test.cjs) · [Modules](MODULES.md#almanac-and-weather) |
| Where do animals appear and respawn? | [Wildlife](world/wilderness.md) | [Outdoor journeys](../qa/journey/living-wilderness.cjs) · [Modules](MODULES.md#wildlife-and-taming) |
| What belongs in each region and service? | [Towns and public buildings](world/settlements.md) | [Town Design](TOWN_DESIGN.md), [floor survey](../qa/town-survey.cjs), [fitted counters](ARTWORK.md#fitted-shop-art) and [Kell](TOWN_DESIGN.md#kell-and-the-crystal-archive) · [Modules](MODULES.md#towns-and-services) |
| What happens when entering or leaving a floor? | [Dungeon play and recovery](world/dungeons.md) | [Dungeon Design](DUNGEON_DESIGN.md) · [Modules](MODULES.md#dungeons-and-entrances) |
| What advances an opening conversation or an older save? | [Arrival](story/arrival.md) | [Marigold](../qa/journey/arrival.cjs) · [Modules](MODULES.md#arrival-and-first-lessons) |
| What belongs to the main story or household? | [Pilgrimage](story/pilgrimage.md) | [Story Bible](STORY_BIBLE.md) and [campaign checks](../qa/rules/pilgrimage.test.cjs) · [Modules](MODULES.md#pilgrimage-and-dialogue) |
| How does a lesson differ from a tournament? | [Monasteries and entry](story/dojos.md) | [Grounds](../qa/journey/grounds.cjs) · [Modules](MODULES.md#dojos-and-tournaments) |
| What determines a visible pose? | [Character rendering](artwork/characters.md) | [Character register](character-assets/README.md) · [Field movement](character-assets/field-movement.md) · [Modules](MODULES.md#character-art-and-fitting) |
| How do terrain, moving objects and labels stay aligned? | [Field rendering](artwork/field.md) | [Shared camera](artwork/field.md#shared-camera-and-world-placement) · [Walking checks](BROWSER_DEVELOPMENT.md#field-motion) · [Frame timing](BROWSER_DEVELOPMENT.md#field-timing) · [Motion tests](../qa/rules/daylight.test.cjs) · [Art direction](03_ART_STYLE.md) · [Modules](MODULES.md#scenery-and-rendering) |

For a release review, cite the guide containing the actual rule. If a rule moved since the published build, name its former owner in `beforeGuide` and its new owner in `guide`. Both are paths relative to this directory. Use [the review procedure](05_CODING_WORKFLOW.md#documentation-before-publication). The [checker](../qa/docs.cjs) accepts registered topics and existing guide paths. Keep the exact text, rationale and new dated decision for each changed rule.

## Art, audio and writing

- For the look, curation and asset families see [Art Style](03_ART_STYLE.md). Start sprite work in the [production handbook](character-assets/SPRITE_PRODUCTION.md). Use the [character art register](character-assets/README.md) for current fits and [Art Review Protocol](ART_REVIEW_PROTOCOL.md) for approval scope and evidence. Follow the [art rebuild guide](../../REBUILD_ART.md) for the raw-to-packed workflow.
- See [mount production](PAINTED_HORSES.md) for riding controls and the [dark male hair projection](character-assets/measurements/2026-12-06-dark-male-hair-fit.md) for the December 6 measurements and review scope.
- [Creature Animation](CREATURE_ANIMATION.md) covers native render and illustrated motion, contact registration, packing and runtime verification.
- [Human motion records](character-assets/motion.md) cover the illustrated weapon, casting, defense and monastery actions.
- [Dialogue](story/pilgrimage.md) and [field sounds](systems/audio.md) cover reading, decisions, quiet loot, passing mounts and water. Browser checks include `dialogue-consent`, `coast-sound` and offline restart.
- [Audio preparation](../../arttools/music/README.md) covers the soundtrack and effects catalog.
- Use [Writing Style](04_WRITING_STYLE.md) for prose and menus, [examples](WRITING_EXAMPLES.md) for tone, [character personalities](CHARACTER_PERSONALITIES.md) for speakers and the [Story Bible](STORY_BIBLE.md) for continuity. [Story Coverage](STORY_COVERAGE.md) records dated editorial review scope. [The game writing guide](../STYLE.md) mirrors the writing master.

## Development and verification

- [Workflow](05_CODING_WORKFLOW.md) owns integration, release gates and retirement. [Player checks](BROWSER_DEVELOPMENT.md) owns local browser work. [Nightly](NIGHTLY.md) owns scheduled regression, trial evidence and storage.
- [Pilgrimage](pilgrimage/README.md) separates authored material from implemented rules. [Story coverage](STORY_COVERAGE.md) records what was reviewed.
- For world art, use the [housing](reference/housing-catalog-art-sources.md), [scenery](reference/town-catalog-scenery-sources.md), [roof deposits](reference/roof-deposit-art-sources.md) and [roof materials](reference/roof-material-art-sources.md) source records.

## Historical records

- Read [earlier gameplay decisions](reference/gameplay-decisions.md) and [earlier engineering decisions](reference/architecture-decisions.md) for prior versions.
- [Release history](RELEASE_HISTORY.md) records public evidence. The [template register](character-assets/template-recovery.md) records fitting coverage and gaps.
- The [path playthrough audit](PATH_PLAYTHROUGH_AUDIT.md) preserves the pre-level, use-based skill campaigns and findings from its dated checkpoint. Use the [coding workflow](05_CODING_WORKFLOW.md) to choose current checks.
- [Art delivery passes](../../arttools/WHEN_ART_ARRIVES.md) preserve earlier tooling, experiments and visual provenance.

## Decision log

- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.

- 2026-12-31. Use a single reference for traveler abilities, remote encounters and checks.

- 2026-12-31. Index performance review and automated limits alongside phone testing.

- 2026-12-29. Link field alignment directly to the camera rules, movement checks and paired timing procedure.

- 2026-12-29. Indexed the planned travel, guard, attack and cast paintings with the character rendering guide.

- 2026-12-28. Index the planned Northline reporting course and the revised offensive controls.

- 2026-12-28. Index the measured service floors, countryside buildings and counter art.

- 2026-12-27. Index planned town stock under trade and rewards.

- 2026-12-27. Add dialogue as the eighth development guide and require independent reading.

- 2026-12-27. Index seven development guides by task.

- 2026-12-27. Connect every topic to its source owner and check. Use current guides, open issues and release evidence after task closure.

- 2026-12-27. Index regional bird and weather rules alongside the coastal play check.

- 2026-12-27. Link current rules, implementation and verification from the same topic. Keep published evidence and earlier decisions separate. Preserve earlier links through the gameplay and architecture indexes.

- 2026-12-26. Separate current rules, design intent, proof and workspace completion in the topic index. Keep dated investigations at stable paths.
