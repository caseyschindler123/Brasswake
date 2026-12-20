# First lessons, progressive Assist and SQL Boost

**19 December 2026 · Complete · Published 2026-12-20 UTC**

Casey authorized a local build after the initial hold. The starting revision is 6bdc7db2. Keep the character deployment separate. Before presenting a private phone gallery, review the real intro, compare lesson and battle geometry at 390×720 and 844×390, have three reviewers challenge the design and recheck corrections. This preview phase ended when Casey requested the [integrated release](2026-12-19-casting-learning-and-targets.md), including independent play and full deployment.

**Complex.** One SQL answer can affect the player's draft, learning history, five attacks across several targets, a profession outcome and XP awarded later. A lost or replayed assistance level could silently grant mastery, erase work or charge twice.

## Design decision — SQL is magic

**The words of a query have no functional meaning in the game world.** Speaking SQL powers an action. Nobody consumes the returned data to decide how to tie a rope, attack, fish, brew, water a bed or treat an animal. The reason it works remains a mystery. The SQL itself is real, so a lesson can explain what the statement returns on a practice database. Keep that separate from what the spell does in Brasswake.

For example, Reid shows the player how to water a bed. The player can cast by selecting two unrelated columns from a practice table. Reid sees wet soil and responds to that outcome. He never asks for a seed report, stock check, patient record or supply calculation. A different valid exercise can power the identical action without changing his dialogue. Apply this test to every teacher, profession, instruction and explanation.

**Outcome for a beginner.** A player with no SQL experience can read a table, construct a query in the real writer, get help without losing a draft, understand a result and attempt a new table independently. Keep instruction short, interactive and skippable where it is already optional. Preserve existing skip, review, replay and resume paths.

## 1. Teach one thing at a time

Use the existing guided route as the starting point. The exact dialogue and number of taps are proposed. Whether to move between teaching stations remains open. The sequence below requires no new locations.

| Moment | What the player does | What the game teaches or checks |
|---|---|---|
| Marigold | Watch Tamsin work the rope, then tap Run. | SQL can power an action. No database lecture or implication that receipt numbers describe the rope. |
| Odalys and the table | Inspect the four existing purchases. Tap the largest total, the date heading, then the customer who appears twice. | One purchase per row, one fact per column. Accept either occurrence of customer 8. Give a clue on a miss. Let players read the data before revealing answers. |
| Demonstration | See the source column, query and returned receipt numbers while Odalys strikes. | “SELECT tells us what we want. FROM tells us where to find it.” Retain visible SQL during the strike and alongside results. Keep the extended student match optional and replayable. |
| Dummy | Use Attack or Spark. Complete a date query with Assist, try totals independently, then use `*` for every column. | Teach in the real writer. Show how to insert a field and table, run, then optionally open Explain SQL. Free rehearsal, no penalty or mastery. Preserve the first reward exactly once and avoid repeating the demonstration on resume. |
| First Harbor Gull | Tamsin reminds the player that help is available and independent answers hit harder and earn more XP. | First normal assistance costs. Use named columns and `*` on unfamiliar tables. Keep three gulls and shared attacks. Never require one SQL prompt per kill. Keep guided gulls outside mastery and Boost. |
| Equipment and sale | Equip a gift and sell the old weapon. | Give the player a break from new SQL. |
| Reid | Choose any activity. Where a query first needs multiple columns, introduce the comma with a short example and a chance to try. | “A comma lets you choose two columns. Try it with these.” Show SQL as the spell. React to the action itself. Keep non-query activities intact. If this route skips commas, teach them at the first later multi-column prompt. |
| First dungeon and beyond | Reuse one column, all columns, comma-separated fields and repeated values. | Keep starter practice within taught concepts. Preserve existing encounter tiers, story gates, optional cellar and old-save routes. Offer instruction before a new concept first becomes necessary. |

Circle 0 covers tables, rows, columns, SELECT, FROM, `*`, commas and repeats. Keep sorting, LIMIT, DISTINCT, arithmetic and aliases in Circle I and WHERE in Circle II. Teach automatic actions when first earned and voluntary Boost when first available. Don't front-load the mastery rules.

## 2. One writer, two drafts

Use the shared SQL editor for supported graded SQL exercises across combat, dojo, Ledger practice, professions, fishing, farming, taming and dungeon activities. Inventory every entry point, including legacy ones. Keep non-SQL exams, open sandbox, demonstration scripts and prohibited-help encounters under their existing rules. Handle authored hints, Hint Keys and paid content explicitly before changing an existing entitlement.

1. **Before reveal**, show what the next Assist press gives and its cost. Keep ordinary typing, table inspection and Run available. No automatic pregrading, correctness signal or execution of draft SQL on Assist.
2. **On first reveal**, preserve the original SQL exactly, including whitespace, selection, cursor and scroll. Open the assisted copy in the same writer. Make Restore my SQL reversible. Keep subsequent edits to each draft separately. Restoring, clearing, changing keyboard or returning to the question cannot erase a reveal.
3. **Build from a known solution.** Use a local SQLite-aware parser and reviewed templates by exercise family. Map meaningful choices such as fields, source, predicate or join relationship. Keep the current teaching decision open. Preserve compatible work only when its boundaries and dependencies are unambiguous. Keep aliases with their sources. Avoid splicing text onto comments, unfinished strings, additional statements or unfamiliar clauses. Fall back to an editable guided example with the original intact. Never describe an omitted clause as wrong solely because it differs from the reference.
4. **Reveal progressively.** Aim for roughly half, three quarters and finally a complete solution. For a fresh dummy query use `SELECT [field] FROM [table]`, then `SELECT [field] FROM orders`, then the full query. With a nearly complete draft, offer the next useful clue. Do not charge for a redundant stage, signal correctness by silently checking answers, or auto-reveal the full answer. Identify full reveal and its cost explicitly.
5. **Edit and run.** Focus the next gap. Support word buttons, touch and hardware keyboards, free typing and accessible gap names. Keep placeholders outside executable SQL. Unfilled guided gaps must not spend an attempt, item or turn. Use the usual grader only on Run. Preserve valid alternative solutions and required techniques.
6. **Save consistently.** Bind the maximum disclosed tier and the versioned assisted state to the same actor, world and question opportunity as the existing prompt. Persist before exposing paid help. Respect session-only drafts where the activity ends on exit. For resumable prompts survive cancel, re-entry, save/load and target changes without lost work, free rerolls or cross-character leakage. Preserve legacy pending obligations. Settle each opportunity once.

Keep all reveal paths consistent. Existing hints, skeletons, direct Show Answer, comparisons and retry feedback must not bypass the assistance rules. Keep table data available without an assistance charge. Preserve a way to read concept help. The Menus coordinator owns placement and presentation.

## 3. Explain SQL after Run

Offer a short optional explanation for success, partial results and errors. No penalty for reading it. Keep the query, result and way back available. Never imply that a practice row explains a world event.

- Share parsed structure, concept metadata and a small dictionary of table and field meanings with Assist. Use local templates populated from the query and actual results. No runtime LLM, network dependency or per-question generation fee.
- Explain the player's recognized statement in plain language. Start with the useful difference, such as “You returned dates. The question asks for receipt numbers. Check the column after SELECT.” For longer queries, expand clause by clause in logical processing order.
- Separate **Explain my SQL** from a clearly labeled worked solution. While a scored retry remains, explaining an error is free. Revealing the complete answer uses the full tier. Once the outcome is final, review is free and cannot alter that outcome.
- For uncertain syntax or nested logic, give verified result facts or the engine's error and a reviewed explanation of the reference approach. Never infer intent or a technique from matching output alone. Provide authored exceptions for unusual methods, window scopes and multi-statement practice changes. Execute changes only in the existing disposable grading database on Run.

## 4. Reward rules and Boost

Keep the existing mastery curve. The available bonus is the Circle's automatic-action percentage divided by five, up to 20%. A required check stays required even with Boost armed. Classify the opportunity before showing the query and keep that decision through retries.

| Correct required basic attack | Eligible kill XP share | Damage per attack | SQL mastery | SQL Boost |
|---|---:|---:|---|---|
| Independent | 100% | 100% plus available bonus | Existing eligibility | Available bonus |
| Assist I | 85% | 95% | None | None |
| Assist II | 70% | 90% | None | None |
| Assist III | 55% | 85% | None | None |

- **Required combat.** A correct assisted answer still supplies five basic attacks including the first. Carry the tier across their remaining charges and eligible retargets. Replace legacy hint accuracy, power and sequence penalties on these actions. Apply the damage percentage once, preserving misses and ordinary armor rules. Keep ordinary wrong and partial outcomes. Never increase a poor grade to the assisted maximum.
- **XP.** Weight the deduction by the share of effective damage on each defeated creature attributable to each tier. Use actual damage up to remaining HP. Include delayed damage under its originating action. Settle once per creature with final rounding. A finishing blow cannot erase earlier assistance. Half independent and half Assist II yields 85 XP on a 100 XP kill. Do not penalize unrelated loot, gold or quest rewards.
- **Voluntary Boost.** Independent correct SQL earns the available bonus. Assisted or unsuccessful attempts keep ordinary baseline performance and XP, gain no boost and retain the existing five-basic-attack retry interval in combat. Preserve unused commitments according to existing rules. Do not award bonus charges or an extra action for declining or missing a voluntary challenge.
- **Work.** Preserve ordinary chances, caps, quantities, reservations and costs. A 70% crafting chance with a 20% earned boost becomes 84%. Voluntary assisted or failed SQL leaves it at 70%. On required work, retain ordinary grading and resource rules, apply the assisted XP schedule to eligible earned XP and forfeit the bonus. No combat damage factor on work. Reconcile exceptional support, ranked, authored and no-help rules with the coordinator before extending these defaults.
- **Learning.** Record attempts and assistance separately from the RPG result. No assisted readiness or mastery evidence, no loss of previously earned mastery. Keep existing independent first-answer and distinctness gates. Odalys's free demonstration and guided gull exclusions remain explicit. Explain SQL never changes the grade.

## 5. Implementation order and acceptance

Implementation is underway. Acceptance and release gates remain open. The Menus coordinator integrates it with the existing project, reconciles the plans at the chosen baseline and maintains status and evidence here.

| Milestone | Existing owners under `game/src/` | Evidence to collect |
|---|---|---|
| 1. Inventory graded routes and costs | `game.js`, `engine.js`, `learning.js`, `profession_learning.js` | A route list covering required, voluntary, guided, safe practice and restricted paths. Identify every answer reveal, retry, save and settlement. Confirm unresolved exceptions before coding those paths. |
| 2. Shared local Assist and explanations | `sqled.js`, `query_feedback.js`, `learning.js`, `advanced_sql.js`, `engine.js` | Validate every exercise family against its own setup. Full reveals pass the existing grader. Earlier stages keep meaningful choices. Alternative correct SQL still passes. |
| 3. Writer and lesson integration | `menu_sql_workbench.js`, `menu_activity_combat.js`, `menu_ledger.js`, `first_day.js`, `reid_lessons.js`, `game.js` | Play the watch-first introduction and returning practice routes, skip, resume, old saves and each Reid activity. Preserve query visibility during demonstrations. Check magic-only dialogue and real editor input. |
| 4. Rewards and persistence | `combat_controller.js`, `live_combat.js`, `sql_mastery.js`, `learning_history.js`, `character_levels.js`, `game.js` | Exercise all tiers, five hits across targets, mixed XP, voluntary failure, required plus armed, existing charges, partial grades, restore, reload, double taps, stale saves and profession caps. No duplicate spending, reward or credit. |
| 5. Integrated verification and documentation | Menus coordinator | Review actual test selection and all relevant failures, captures, story copy, progression and compatibility. Update topic owners and dated decision log when implemented. Track publication in the integrated plan. |

### Local review checkpoint · 19 December

The first lesson, shared writer, local Assist engine and reward calculations are integrated for review on `codex/sql-intro`. The three design reviewers, a first-time SQL player and a game UX tester evaluated the draft. Odalys calls from the floor. The first encounter offers Watch Odalys and a small reread arrow. Skip guide asks for confirmation. The gull prompt highlights the next action. Reid offers six illustrated lessons separately from conversation. Run occupies the lower right of the SQL writer. Assist under Tables applies a guided draft in one tap. The header shows its cost, and Drafts preserves the original text.

Focused local suite passed 672 checks, including the SQL mount inventory, Assist, save compatibility, menus, combat, rewards and learning. Both 390×720 and 844×390 Chromium Warrior journeys reached the final Tamsin handoff via the student match, dummy, gulls, equipment sale and nursery watering. This is one route. Verify legibility in the private gallery. Desktop-size screenshots use a touch browser. No physical iPhone or screen-reader evidence yet.

The second review passed 706 focused checks and a complete WebKit Warrior journey. In Chromium and WebKit, the measured instructions, controls, editor and Run geometry matched across battle, dummy and watering at 390×720, 844×390 and 1280×800 with the keyboard open and closed. A real WebKit test tap now waters the teaching row. The private seven-view review passed navigation, image loading, enlargement and feedback checks at three sizes. Touch browser emulation only. Physical iPhone checks remain open.

Before release, review remaining routes, all Reid choices, return and migration cases, old combat Help and Answer automation, long prompts, blocked sight lines near the fenced path and the visibility of remaining attacks after looting. Run the complete selected regression plan on a reconciled candidate. The gallery is a review artifact only. The integrated plan supersedes the earlier preview hold.

### Regression cases from the investigation

Reference baseline [482abce](https://github.com/caseyschindler123/Brasswake/commit/482abce08ab14651701aa58109c0e28dde93fded). In-memory checks of the existing grader passed 229 Circle 0–VIII reference statements and 12 advanced reference statements. These are baseline observations only. Re-enumerate the candidate bank and exercise generated variants separately.

- All 12 introductory solutions still passed with `ORDER BY 1 LIMIT 999999`. Preserve unrelated text in the original. Test wrong city plus extra column, sort and limit, empty drafts, malformed SQL, comments, unfinished quotes, reordered predicates and valid aliases.
- `SELECT c.name FROM customers AS c WHERE c.city =` needs the binding for `c`. Dropping the alias breaks the query. Keep complete compatible sections or use a separate example.
- In the four-customer lesson, `email IS NOT NULL` happens to return the same names as the Seattle filter. An extra Seattle customer without email separates them. Explain the actual predicate. Treat any grading redesign as separate scope.
- Test inner versus outer sorting in `practice.7.rank-number-all`, required LEFT JOIN versus equivalent output, CTEs, transactions, rollback and multiple statements. Never expose the solution through previews of partial stages.

Start with the existing learning, query-feedback, SQL mastery, combat-controller, character-levels, first-day and Reid tests. Include browser first-day migration, guided gulls, learning boundaries, shared SQL progression, query feedback and level progression. Check the [scope matrix](../05_CODING_WORKFLOW.md#scope-based-criteria) and actual selection. Shared progression and save changes require the full conservative coverage. Review 390×720 portrait, 844×390 landscape and desktop captures, WebKit, reduced motion, keyboard focus and screen reader labels. Record emulation and physical-device limits.

**Release record.** Implemented locally and reviewed with the learning coordinator. The [combined plan](2026-12-19-casting-learning-and-targets.md#learning-review-decisions) records coverage, exceptions and playtest corrections. See the [verified release](../RELEASE_HISTORY.md#casting-first-lessons-and-world-targeting) for final checks and limitations. See [architecture](../01_ARCHITECTURE.md) and [gameplay](../02_GAMEPLAY.md) for current system ownership.
