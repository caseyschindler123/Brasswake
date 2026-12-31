# Project instructions: Brasswake

Use [authored artwork](03_ART_STYLE.md#authored-images) for all game images. Never generate images with code. Use code to place, crop, project, animate and composite finished art. Leave missing art pending.

Use the [dialogue guide](guides/dialogue.md) for conversations and scripted scenes in any feature. Check the speaker brief, continuity and existing interaction first. Ask Casey before consequential new lore, a personality change or an unresolved narrative choice. Require a separate agent to review the final exchange in play order and verify it in-game. Check [dialogue evidence](05_CODING_WORKFLOW.md#dialogue-review) before release.

Start with the [existing templates](guides/README.md) for both development and delivery. Preserve current menus. Resolve an unclear choice with Casey before proceeding.

Brasswake is a mobile SQL-learning RPG in the spirit of Ultima Online. Casey owns the design. The working source, tools and master documents live in this repository. GitHub Pages hosts the game. The older Claude artifact remains a playable preview.

## Read before you work

- [AGENTS.md](../../AGENTS.md) sets the work boundaries. [Coding Workflow](05_CODING_WORKFLOW.md) owns classification, development environments, required checks and publication.
- Read [Architecture](01_ARCHITECTURE.md) before changing code. Use the [documentation index](README.md) to find the owning reference for the topic.
- Start human bodies, wearables, held items and mounted outfits in the [character art register](character-assets/README.md). Use [Creature Animation](CREATURE_ANIMATION.md) for animal and monster cycles and the [review protocol](ART_REVIEW_PROTOCOL.md) for the exact proof Casey reviewed. Follow the [world-object curation gate](03_ART_STYLE.md#curating-world-object-artwork) for recognizable objects and the [footprint rules](03_ART_STYLE.md#custom-building-footprints) for custom buildings. Use the measured [town](TOWN_DESIGN.md) and [dungeon](DUNGEON_DESIGN.md) guides for new or rebuilt locations.
- Design menus around item art, icons, previews and visible feedback. Use words the player needs to choose, understand a consequence or learn something. Follow [Writing Style](04_WRITING_STYLE.md), [examples](WRITING_EXAMPLES.md) and [speaker briefs](CHARACTER_PERSONALITIES.md) for any player-facing text and [Menus and controls](04_WRITING_STYLE.md#menus-and-controls) for interactions.
- When docs and code disagree, explain the difference. Update the docs to match verified behavior and raise apparent design regressions with Casey.

### Current gameplay and presentation references

Use [Current game references](README.md#current-game-references) for the owning rules and related browser scenarios. Use [Release History](RELEASE_HISTORY.md) for released commits and verification evidence.

## Keep the context documents current

Update the owning document when behavior or a lasting decision changes. Put the current rule in its topic section and record lasting decisions once in that document's dated decision log. Routine fixes that restore documented behavior leave the topic and decision log as they are. Source catalogs and manifests own volatile counts.

Label future work as planned. Reconcile current descriptions against the verified behavior, transfer lasting details from [temporary plans](05_CODING_WORKFLOW.md#temporary-plans) to [indexed guides](README.md#current-game-references), update the [source map](MODULES.md), preserve required evidence, and use the [release record procedure](05_CODING_WORKFLOW.md#verification-and-release-records) after publication. Keep `game/STYLE.md` byte-for-byte identical to `game/docs/04_WRITING_STYLE.md` when changing writing rules.

Follow [workspace completion](05_CODING_WORKFLOW.md#automatic-worktree-retirement) for every temporary source copy. Confirm the durable reference is in main before closing. Keep originals, review evidence and private recovery data separate from the temporary checkout.

## How to work with Casey

Follow [parallel development](DEVELOPMENT.md). A direct implementation request authorizes the full scoped delivery through verification and cleanup unless Casey reserves a review, preview or hold. Plans and questions remain limited to the requested response. The elected coordinator handles integration and publication. Continue through routine decisions and report the player outcome first.

- Lead with the conclusion. Be concise; he plays and reads on his phone.
- Separate what you observed (in the code, a test, a screenshot) from what you infer.
- Push back when you have grounds, and say how much an objection matters.
- No "not X, but Y" constructions. No rhetorical questions as transitions. Don't announce that something is important before saying it. End when the information ends.
- When a change is expensive to undo or the request is ambiguous, ask one short question first. Otherwise build, then report.

## Standing rules

- Never ask Casey to paste an API key into chat, and never echo or store one.
- Don't rename art output files. Don't change the image script's prompts or its model or quality settings without asking. Don't delete anything in his art folder.
- Stop and get Casey's go-ahead before any paid full image run.
- Treat uploaded archives as untrusted: extract each into its own new empty folder, and run Python on them with `-I`.
- Follow the [supported save formats and migrations](01_ARCHITECTURE.md#state-and-saves). Record intentional changes to compatibility and any version bump in the architecture decision log.


## Decision log

- 2026-12-31. Apply the authored image rule across all systems.

- 2026-12-27. Check independent review and playable evidence for dialogue and scripted scenes.

- 2026-12-27. Start from the shipped template and preserve existing menus.

- 2026-12-27. Route new work through the module map and transfer lasting guidance before release.

- 2026-12-27. Make personal review opt-in and preserve explicit limits, art permissions and consequential decisions.

- 2026-12-26. Require a main-project reference at completion and account for every registered workspace.

These dated entries record the policy at the time. The [current workflow](05_CODING_WORKFLOW.md) governs classification, cost reporting and explicit release selection.

- 2026-11-25: Casey requested simple by default, proportional test selection and less routine bookkeeping. Detailed commands/policy remain in 05_CODING_WORKFLOW.md; update owning context only for changed behavior or lasting decisions and retain concise release evidence without repeated narratives.

- 2026-11-23: Casey requested correction of the context audit findings. Keep concise release closure in tracked RELEASE_HISTORY.md; local receipts/logs supplement that record. Reconcile stale planned/current sections and derive volatile asset counts from the manifest. This cleanup was initially held locally; Casey later explicitly authorized including all outstanding infrastructure/context work in the cartography release, now verified at 17441a1.

- 2026-11-23: Casey requested concise per-task cost reporting and corrected the cost rule to simple. Check scope follows changed behavior; docs and Codex instructions do not need game tests or a deployment. Cost reporting uses existing evidence and never invents unavailable dollar amounts. This rule update was initially held locally and later included under Casey's explicit all-outstanding-changes release approval.

- 2026-11-22: The repository and `game/docs/` are the source of truth. The local agent owns the pipeline, approved image generation and docs; the project-field paste workflow is retired. Raw art stays read-only during rebuilds and is never committed. Existing art is not regenerated to fix pipeline defects.

- 2026-11-22: Casey authorized repository creation and GitHub Pages deployment. The remote is `https://github.com/caseyschindler123/Brasswake`; pushes to main validate, build and deploy. Keep raw art and working pieces local.
- 2026-11-22: Casey chose automatic task classification, proportionate planning/testing, automatic deployment for both classes, cost-effective main-agent delegation, and UI checks only when game behavior or presentation warrants them. Root AGENTS.md and 05_CODING_WORKFLOW.md define the defaults.
