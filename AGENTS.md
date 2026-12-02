# Brasswake coding workflow

## Investigate by default

Treat ideas, questions, investigation requests and requests for recommendations as read-only. Inspect the project as needed and report findings or recommendations. Agreement with a proposal is feedback. Start implementation only when Casey explicitly asks to build, fix or change something, or directly instructs you to proceed with a specific implementation. A request to update documentation or save a plan authorizes that artifact only.

Apply the workflow below to explicitly authorized implementation. No skill invocation is needed.

## Start every implementation task

For any human artwork, animation, wearable, held item, fit, portrait or mount, look up the stable asset ID in [the character art master register](game/docs/character-assets/README.md) before designing or generating. Add a missing requirement there first. Follow its applicable measurements, then update the same record with changed evidence and the review revision.

1. Read the relevant instructions before editing. For game implementation, read `game/docs/PROJECT_INSTRUCTIONS.md`, `game/docs/01_ARCHITECTURE.md` and required topic docs. For documentation/Codex rule edits, read the affected instructions and relevant sections of `game/docs/05_CODING_WORKFLOW.md`; do not reread unrelated game systems. Reuse context already read in this task.
2. Inspect the working tree and the affected code. Preserve unrelated work.
3. Default to **simple**. State the classification and one concrete reason in the first substantive update. Choose complex only for a named consequential risk or unresolved design decision. Casey can override it.
4. Proceed through the applicable workflow without routine approval stops. Casey has authorized automatic deployment for both classes when the published game needs to change. Documentation and Codex instruction changes do not need a game deployment. Explicit requests to discuss, plan only, leave edits local, hold deployment, or stop take precedence.

## Classification and planning

- **Simple (default):** understood fixes, presentation/content adjustments, isolated helpers/features, and ordinary docs/tooling changes. State a short approach and observable acceptance criteria in chat; no saved plan.
- **Complex:** identify the actual save/schema migration, changed shared contract, new persistent subsystem, consequential release-gate change, or unresolved design choice and its failure risk. Merely touching connected systems, adding a module, changing several files or needing browser tests does not qualify. Save an actionable plan in `game/docs/plans/` before complex implementation and keep its milestones, checks and release status current.
- Planning and verification are independent. Upgrade only when investigation establishes a concrete wider risk. Casey's override takes effect immediately. The canonical command, suite and release rules live in `game/docs/05_CODING_WORKFLOW.md`; keep this entry point concise.
- Scope-based criteria and local Dev scenarios are implemented; follow the canonical workflow and its verified mappings. Documentation/planning work stays simple and does not itself authorize executable changes or game checks.
- Choose the smallest relevant development method before running checks: pure runtime-rule tests for calculations, direct affected-scene captures for appearance, and disposable Dev commands for battle/gear/building setup. Use normal player flows when creation, earning/progression, movement, saves, audio or offline behavior is being tested. The Dev panel is optional; automation calls commands directly. See the environment-use guide in `game/docs/05_CODING_WORKFLOW.md`.

## Required completion gates

- Implement the requested behavior and review the diff against the acceptance criteria. Complexity determines planning; affected behavior determines testing. A simple gameplay fix can require browser coverage, while a complex documentation reorganization can require no executable tests.
- For documentation and Codex instructions, review wording, consistency and `git diff --check`. Do not install dependencies, run game tests, build, capture screenshots, or deploy for those changes. For tooling or CI changes, run focused checks for the affected automation; broaden only when its executable behavior warrants it.
- For game changes, add meaningful regressions where behavior or a failure mode needs coverage. Develop with selected core groups and affected checks; exact-commit CI is authoritative. The current tooling and reviewed-cosmetic paths use the short canary; other mapped feature paths can retain legacy smoke plus their affected suites. Do not assume every small edit already has a fast automatic mapping. Complete profession days belong to `journeys`: nightly/manual full and risky shared core/save/movement/offline/packaging/runtime/unknown selections retain them. Preserve full fallback for unknown impact and follow actual selection, including known relevant failures. Never weaken assertions or refresh an art baseline to obtain a pass. Do not repeat unchanged passing full local/CI or hosted checks without a specific unresolved concern.
- For player-facing or rendering changes, extend browser coverage as needed and actually open the relevant generated screenshots. Browser assertions and screenshot capture do not replace visual inspection. Check at 390×720 and desktop dimensions; WebKit emulation does not establish that a real iPhone was tested.
- Update the owning master doc and dated Decision log when documented behavior, a lasting decision or a current/planned description changes. Routine fixes that restore documented behavior need no master-doc or decision-log entry. Mark unshipped features as planned. Never edit `game/dist/` or generated art coordinates by hand.
- After game releases, keep a concise tracked record of released commit, Actions link, verification date, available HTML hash and limitations; close a plan only when one exists. Reconcile affected descriptions without duplicating the release narrative in every doc. Documentation-only closure needs no redeployment. Honor local-only requests; otherwise commit/push closure. Ignored receipts are supplementary.
- Unless Casey requests local-only work, commit only intended files and follow the main-branch and release coordination rules in [the coding workflow](game/docs/05_CODING_WORKFLOW.md#commit-ci-and-publication). Independent implementation tasks use separate checkouts, branches and any needed local ports. One release owner advances `main` during a game release. Each task agent owns follow-through through verified publication, including any handoff to that owner. For a game release, verify the exact GitHub Actions commit and the published commit and HTML hash. Verify the live player flow when game changes require UI testing. Documentation changes need their applicable checks and commit/push only. Tooling/test-only changes validate without deploying unchanged game output.
- Report the classification, outcome, checks actually run, commit or local-only status, deployment result when applicable, and limitations. Do not add routine cost attribution to completion reports. A requested game release with pending or failed deployment is not complete.

## Boundaries

Instructions guide the agent; `npm run verify` and GitHub Actions execute release checks. Never claim a check ran when it did not. Fix failures and retry while useful progress is possible; report a concrete blocker when external access or a design decision is genuinely required. Existing approval requirements for paid image runs and changes to art-generation settings still apply. Never expose credentials, overwrite unrelated changes, force-push, or bypass sandbox/administrator controls.

## Efficient delegation and token use

The main agent chooses whether delegation earns its cost. Prefer one agent for simple tasks and tightly coupled work. Complex does not automatically mean multiple agents. Delegate only a bounded, independent investigation, implementation area, or review that materially reduces elapsed time or reasoning cost.

- Before spawning, define the deliverable, owned files, relevant context, and stopping condition. Give narrow context instead of full history when practical. Do not duplicate an investigation already completed.
- Choose among models actually available in the session. When model overrides are supported, use `gpt-6.2-sol` at low/medium effort for routine searches, straightforward scoped edits, and checklist reviews. Use a more capable model or higher effort only for demonstrated architectural uncertainty, difficult debugging, or substantial correctness risk. Do not invent pricing or claim exact savings.
- Start with one worker; add another only for independent work whose benefit exceeds coordination overhead. Avoid overlapping file ownership. Workers do not spawn further agents unless the main agent explicitly assigns that structure.
- Review and integrate worker results. The main agent owns classification, acceptance criteria, the final diff and release follow-through under the single-publisher rule. Reuse results, stop redundant workers, and avoid repeated full-suite runs after a passing unchanged result.
- Read and report only the context needed. Summarize routine logs, use focused tests during development, and run the release gate only when the change requires it. UI tests and screenshots are required only when they provide relevant evidence. Report delegation briefly when used; no per-task token-budget negotiation is needed unless Casey asks.
