# Household SQL mastery

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#sql-and-practice) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Each world learns together. A character’s RPG level stays separate. Check [monasteries](../story/dojos.md) for readiness and [combat](combat.md) for how a graded answer refills offensive actions.

**Code**  [sql_mastery.js](../../src/sql_mastery.js) · [learning_history.js](../../src/learning_history.js) · [profession_curriculum.js](../../src/profession_curriculum.js) · [engine.js](../../src/engine.js) · [menu_ledger.js](../../src/interface/menu_ledger.js)

**Checks**  [mastery.test.cjs](../../qa/rules/mastery.test.cjs) · [sql.test.cjs](../../qa/rules/sql.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [boost.test.cjs](../../qa/rules/boost.test.cjs) · [boost.cjs](../../qa/journey/boost.cjs)

## Evidence and benefits

Choose **Character → SQL → Household progress**. Choose a Circle to see the next practice requirement. Character SQL skills still track character training and learned commands. The title on Progress uses consecutively mastered household Circles starting at 0.

The household keeps its benefits across characters. The optional local learner selector tracks an individual in this world only. A selected learner contributes to both records. With no selection, only the household progresses. Each learner has a separate four-observation skill window, qualifying attempts, help history, recommendations, checks and retention dates. Switching learners never copies household history. The selector supports eight names per world, each up to 24 characters. The save and export include the records. Local names identify learners within this save and provide no access control.

### Offensive actions

| Stage | Independent evidence | Next refill |
|---|---|---|
| Learning | Initial state | 5 |
| Practicing | One qualifying attempt in Circle 0 or three elsewhere | 10 |
| Developing | Three qualifying attempts in Circle 0 or six elsewhere | 15 |
| Proficient | Six attempts in 0 or twelve elsewhere, at least 80% recent accuracy and two successes per family across different contexts and forms, with a demonstrated success for each component | 60 |
| Ready for a check | Proficient with at least 85% recent accuracy and three successes in the latest four distinct examples for every family | 60 |
| Mastered | Independent transfer and verification passed | 120 |

Keep the last 20 eligible problem outcomes per Circle. Use exact fractions and the available observations, so three successes in three distinct examples can qualify. Each presentation adds one problem result at its tested Circle. A verified decision can add evidence to earlier Circles without changing their accuracy. A filtered inner join can demonstrate named projection, a join and a filter. A wrong status can establish an error in the filter alone. Changing only `LIMIT 5` to `LIMIT 0` on an overdue invoice report leaves the filter intact. A failed report never earns new successes.

**What advances.** A qualifying answer affects accuracy once in the tested Circle. A correct filtered join in IV can give practice evidence for projection and filtering without adding attempts in 0 or I. Some activities, including dungeon records, accept independent skill evidence but exclude the problem from Circle attempts. Poker reads give neither. A lesson milestone records past success with a concept. Ledger and monastery practice suggestions use the current family evidence for the selected learner, or the household when no learner is selected. A topic can need more practice after a milestone. Earned action stages persist if accuracy later drops.

Only deliberate, independent first submissions qualify. Execution errors count. Empty input, unavailable fixtures, guided exercises, assistance, retries, rehearsals and assessments earn no ordinary first-answer success. A repeated question matching either of the last two credited fingerprints in its Circle cannot add another attempt. Changes to constants alone preserve the fingerprint. Each decision ignores duplicates within its four-example window. Circle 0 needs two reporting contexts for each of named projections and whole records. The two forms have separate family windows.

The gap before a transfer check is twelve intervening credited problems or the next UTC day. Recheck readiness before opening an invitation and retain an opened invitation. A check uses two held-out reports and a short interpretation or explanation choice in a final SQL comment. Score interpretation, production, verification and explanation out of two each. Passing requires at least seven points including full production and verification. The write grader enforces transaction safety. Failure rotates to another task. A named learner’s transfer success also grants the household award. A household award gives every character the benefit. Each learner separately demonstrates retention seven days after their own transfer, followed by a changed request after passing retention and reaching day thirty from transfer. Ordinary play stays available throughout. Earned allowances apply on the next combat refill. The tested Circle determines evidence and the encounter Circle owns its balance.

### Work and noncombat checks

The established [work tables](../../src/sql_mastery.js) remain separate. Five correct answers out of five in Circle I give 25% automatic work. Before mastery, automatic work tops out at 80% and the maximum eligible bonus is 16%. The transfer award grants 100% automatic work and up to a 20% bonus permanently. The marked cell shows the effective household rate, including retained benefits, even if accuracy later falls. Authored challenges may still require a query. Character level and profession skill continue to govern access, resources and baseline outcomes.

| Assessed activity | Ordinary benefit and cap |
|---|---|
| Standard Blacksmithing, Alchemy, Carpentry and Inscription | One multiplication of the native success percentage, up to the existing 95% cap. Recipes still make the ordinary quantity and roll the ordinary quality. Issued work, independent assessment and Hint Key production retain their authored rules. |
| Common crops and low-risk foraging | One bounded roll on ordinary samples only, with the bag limit applied. Seeds and rare, poisonous and introductory specimens retain their normal rules. A household batch still uses one assessment and settles each eligible plot separately. |
| Common taming | One bounded boost to the turn’s ordinary trust gain. Food, reservations, patience and maximum trust use the native encounter. |
| Ordinary timed fishing | One multiplication of the landing chance, up to 95%. Reserve the catch before the decision, and leave timing, bite odds, species, size and catch handling to the existing cast. A catch gained only from the landing boost cannot add collector bonus or a reserved extra find. |
| Paid nursery and work recovery | One automatic decision if ready. No multiplied component. [Live combat](combat.md#choosing-an-action) has its own recovery controls. |

A canceled editor preserves its pending draw. An unsuccessful purely optional question settles once using the native ordinary baseline and no boost. A successful required or optional first answer can apply its prior bonus. Render work buttons and the one-use switch only where the ready action can benefit. Record SQL and physical settlement separately through the existing save authority.

**Upgrade.** The version 2 world record keeps prior Circle awards, their dates and work rates. It stores prior totals and recent results separately because the old Circle numbers no longer identify the same course. Existing introductions, lesson milestones and direct component evidence remain available. Earlier component successes can satisfy that part of the new check. Each family still needs current-course examples. The new family assessments start from recorded decisions in the current course. An old award never supplies an individual credential.

## Practice and commands

A [poker read](card-room.md#reading-confidence) uses the chosen opponent’s visible Circle. Starting SQL Read in the opponent’s profile fixes the prompt decision for that street. Either an automatic read or one submission spends the hand’s only read. An automatic success reports apparent confidence. A prompted read uses a Northline report in isolation. Neither result changes household evidence, voluntary bonuses, wagers or winnings.

- **SQL practice.** For the first exercise see [opening conversations](../story/arrival.md#opening-conversations-and-lesson-notes). The [lesson register](../pilgrimage/LESSONS.md) covers the other entry points.

- **Question variety:** guided Tallyport combat, skillwork and the earlier fishing station use simple SELECT/FROM projections. Reid’s guided pier landing skips SQL. Ordinary timed catches use the catch’s Circle. Regional activities can select different authored problems within the original Circle and question family, with a preference for structures and datasets the player saw less recently. Before an unfamiliar required technique can affect a committed action, the prompt offers a short explanation and a route to safe practice.

- **Learned commands** (`CMDS` in quests.js, `A.cmds`, shared within each world):
  - Lessons add commands to the shared Commands list. The activity may offer additional shortcuts. The device keyboard accepts any command.
  - When an activity trains SQL commands, the first successful use of a lesson’s tokens marks it learned and gives the active character one Hint Key, once per world. An unassisted monastery solution can train commands, including after a repair. Ledger practice and assessments record study progress separately and award no command keys. The [game adapter](../../src/game.js) checks tokens outside comments. It restores prior taught and learned entries from the household’s lesson records.
  - Under Character SQL skills, **SQL commands learned** shows a count from the command catalog. Open it to see learned, taught and unknown entries.

- **Practice selection.** Keep the most recent 48 offered SQL statements in memory per world. Prefer a topic’s specialist, rotate eligible offers and avoid recently credited questions when alternatives exist. The household and each learner have separate two-question exclusions. Prefer a problem fresh for both, then one fresh for the selected learner. A learner and the household can receive different credit for the same submission. The practice result names the record it reports. Only submission handling can award evidence. Reloading clears the offer list while the saved attempt history remains.

## Editing and grading

**One SQL editor.** [MenuSqlWorkbench](../../src/menu_sql_workbench.js) owns question buttons, keyboard mode, insertions, selection, Assist controls and highlighting. Activities supply visible instructions, the allowed commands and tables, the draft, grading and commit or exit rules. Use its create function directly or through the activity adapter. Never mount another SQL textarea or supply a replacement edit function. See [touch controls](menus.md#phone-layout-and-touch-alignment) and the [editor ownership check](../../qa/system/sql-editor.test.cjs).

**Tables.** The table and column buttons come first. Expand **Table details** for source notes and keys. After submission, a missing period before the wildcard can trigger an explanation of how it connects the source table to its columns.

**Writing space.** Open editable SQL in the full safe area left by the device keyboard and any Practice controls. Use the registered workbench surface, the full lesson surface or the full story dialog. The outer menu yields its tabs and world shortcuts until the player leaves the editor. Keep the prompt and supporting material separately scrollable. Run opens free practice results. Results can be folded and reopened, and editing folds the previous result. Hide editor restores SQL navigation. Write SQL restores the draft and selection. Use the [shared journey checkpoint](../../qa/journey/player.cjs) for every new caller. Check phone rotation, the first line, keyboard dismissal and the actual writing height as well as the outside panel. The [Sandbox journey](../../qa/journey/index.cjs) checks at least 120 pixels of writing height at 844 × 390 even after reopening.

Use the same controls for lessons, Pilgrimage, combat, monastery practice, the sandbox, professions and crafting, fishing, dungeon records and card room queries. Prompts can only offer values already visible. In crafting practice, Open workbench closes the directory before mounting the selected recipe. An empty sandbox has no prompt. Demonstrations remain read-only. Entry through the shared editor never grants access to hints, changes a catch deadline, submits a craft, or advances a lesson on its own.

**Assist.** Check the cost before applying a tier. Cancel keeps both the SQL and the tier. Switching between drafts preserves the highest cost used for the attempt. Free practice stays free. Eligible XP shares are 85%, 70% and 55% of the normal award. Assisted answers earn no mastery or SQL bonus. [Ordinary attacks](combat.md#choosing-an-action) use the assisted damage rules and never gain a combat SQL bonus. Optional work retains its own baseline effects.

**Guided copy.** [Assist](../../src/learning/sql_assist.js) starts with the SQL visible when you accept help. On a single SELECT, the first two hints keep matching columns, expressions, table aliases and comments. They add missing clauses, mark unfinished fields and repair isolated name or value errors. If the query asks for columns and the draft selects just a constant, Assist reopens that field while keeping nearby comments. Fill an outlined field or continue typing before the next hint. An empty editor still gets a progressive example. For a draft it cannot safely combine with that example, Assist leaves your text in place and offers a clue. Restore my SQL returns to the original draft. Only a confirmed Reveal answer opens the complete reference solution.

Assist compares tokens locally when you take a hint. It never runs your draft, decides whether an alternative is equivalent, or alters the grader. Check [draft recovery and repairs](../../qa/rules/sql-assist.test.cjs) and the [attack editor](../../qa/journey/boost.cjs) when changing tier behavior.

- **SQL editing:** queries may include line (`--`) and block (`/* ... */`) comments. Format retains comments and quoted names; comment punctuation does not create extra statements. The sandbox shows SELECT results even when the query starts with a comment. Combat controls wrap below the title when needed, and feedback/fishing controls use readable colors on dark panels.

**Onboarding.** Execution-error feedback highlights the relevant part of the submitted query when it can identify one and keeps the editable draft. The explicit Show me flow discloses costs before showing an answer during execution-error repair. Result feedback distinguishes unexecuted SQL from executed results with the wrong columns, rows or order. The shared learning adapter attaches relevant lesson definitions before the first committed attempt at unfamiliar syntax. The existing result grader remains authoritative.

Engine splits SQL outside quoted strings and comments. Comments cannot count as statements or hide later techniques. SqlEd preserves quoted identifiers and comments. Northline reports run on both the displayed sample and an independent dataset. The grader checks ordered columns, named labels when requested, duplicate multiplicity, NULL, numeric precision and required ordering. The write grader compares statements, changed row counts, transaction outcomes, schema and every table or view in a disposable database. It checks constraint probes and the reopened copy. A missing exercise binding stops evaluation before recording an attempt.

## Writing a SQL question

Start with a request someone could make at work. The first Customer exercise asks, “List all customer names, including duplicates.” The table preview shows the available data. Keep sample introductions, activity instructions, stakes, opponent names and character dialogue outside the request. For writes, identify the practice table or database before asking the learner to make changes.

Keep the answer out of the request. Describe required techniques in everyday language. A request for all columns can ask the learner to name the source table without showing how to write the wildcard. A request for a grouped filter can specify which totals to keep. Save syntax for demonstrations, requested hints and feedback after submission. Apply this rule to ordinary and withheld forms, resumed drills, profession exercises and advanced reports.

Make the request complete on its own. Name the output columns in order once, including required labels. Specify the filters, date boundaries, grouping, tie rules, missing rows, sort directions, rounding and required techniques that matter for that result. For example, the highest quantity across all locations and the highest quantity at each location are different reports. Preserve letters, punctuation and capitalization in quoted text values so a tap inserts the correct SQL literal.

Read every generated variant beside its reference query, including withheld checks and full reports. Test singular units, names from both purchasing and sales, date ties, and inserted text and numeric values. Verify the final wording in the workbench, including when the same question opens from a different activity. Keep matching Pilgrimage exercises in sync with the [lesson text](../pilgrimage/LESSONS.md). Check that wording-only edits preserve exercise IDs, fingerprints, SQL, fixtures and grading. See the [course checks](../../qa/rules/northline.test.cjs).

## Practice data

Reuse column descriptions and row counts only for the fixed Northline reporting extract. Give each caller independent tables and columns. Build the reference on first use after each engine initialization and close the previous reporting database when replacing it. Keep mutable sandbox data separate and close scratch databases when setup fails.

Open Character → SQL → Household progress → a Circle to choose a local learner, inspect a gap, practice a topic or take a due check. End an assessment with the requested choice in a SQL comment. Guided study and worked answers are separate from the two independent reports. The household grid displays work automation, while the Actions column shows the next combat refill.

The common business catalog uses Northline Office Supply, a synthetic hard-goods distributor. The training database models Business Central reporting fields and includes no tenant data or game records. Each exercise declares its own set of tables and its visible and verification snapshots. The sandbox uses a disposable full-company copy. Reset discards all local changes. Creating a table from a query reports the number of rows copied. Creating an empty table or keeping an existing one reports zero.

[Northline data](../../src/learning/northline_data.js) and the [course](../../src/learning/northline_course.js) share a Business Central reporting model. The SQLite extract has 33 tables and 225 fields. Use bracketed names, document and line numbers, posting dates and location codes. The fixtures include item movements, customer and vendor entries, posted sales and G/L entries. They teach reporting relationships with invented values. They cannot perform an ERP posting or connect to a tenant.

| Circle | Decisions to practice |
|---|---|
| 0 | Select particular columns or every field of a record |
| I | Filter queues, handle missing values, order and limit results |
| II | Combine lists and ranges, clean text, deduplicate and calculate dates and amounts |
| III | Measure, group and filter summaries |
| IV | Match keys, preserve missing matches and distinguish repeated roles |
| V | Use scalar and correlated comparisons and check existence |
| VI | Reconcile sources and explain exceptions in named steps |
| VII | Rank within partitions and compare successive or cumulative values |
| VIII | Enforce keys and constraints, verify safe changes, build views and indexes |
| IX–X | Combine earlier decisions in advanced reports |

The [bank](../../src/learning/northline.js) contains 459 ordinary forms, 15 advanced forms and 138 withheld forms. A prerequisite can appear again in a later report. Only demonstrated decisions count. Use [the course checks](../../qa/rules/northline.test.cjs) when changing fixtures, identities or reserved examples.

## Pilot evidence

In 100 synthetic sword campaigns with improving learners, all reached proficiency through VII by level 50. Seventy-four mastered 0–VII and four mastered VIII. The median journey used 514 combat questions, 49 optional exercises and nine check attempts. Across 32 matched starts, 24 mastered through VII with optional practice and five did without it. Among 16 learners revisiting mastered enemies, 44,280 actions required 389 questions at 120 actions per refill and 773 at 60.

The study modeled level-by-level practice on successive days, 88% success on cross-checks, improving wrong-answer and help rates, full rest and replenished supplies. It used the course, grading, combat and experience rules before the final sword upgrade adjustment. Movement and kiting were excluded. The study measures opportunities under those assumptions. It cannot establish player proficiency or retention. About 45% of presented reference solutions exceeded 120 characters. Measure actual entry time on phones before increasing question frequency.

## Teaching a new query

State the result the player needs. Name one operation, explain it against visible data and show a working query. Ask the player to change one part and compare the returned columns, rows and values with the request. Follow with a new independent task. In the crossing and monastery this means running a complete query, editing the selected column, then filling Assist gaps on the block. Skipping the crossing keeps the demonstration. Read the checked result before continuing into the story.

Practice and battle use the same query workspace. Keep the current instruction beside the disclosure arrow and the task below it. The first two exercises omit Assist. Later, preview the help and confirm before marking assistance. In ordinary Ledger practice reading concepts alone leaves the attempt independent. Showing the answer counts as assistance. Keep assessment restrictions and existing mastery scoring.

## Worked examples

Use [Learning.notes](../../src/learning.js) for the question, syntax explanation, prediction, answer, changed request and explanation of the difference. Pair each note with the matching concept’s executable example and single change. Keep new syntax in the demonstration and leave the independent prompt free of the solution. See the [writing standard](../04_WRITING_STYLE.md#writing-a-sql-lesson).

Use the teaching order for explanations only. Show foundational ideas before the lessons that depend on them. A reader can open review material without completing an exercise. Keep the practice pool, question selection, assistance and credit rules independent. Validate each town’s assignment against the concepts available through its Circle.

### Guided course

The 44 examples use one source for Quick Reference and Guided Lesson. Browsing a reference, looking at earlier lessons, running either example or opening a question grants no introduction, Hint Key, assessment or mastery attempt. Finish the guide to introduce that concept to the household. Preserve earlier introductions and commands. Shared tokens such as AS cannot establish that a second lesson was taught. Actual submissions continue through the existing practice checker.

When a selected practice question combines topics, offer a review of the extra syntax before entering the editor. For instance, the sorting exercises can also require LIMIT. Work out the extra topics from this exercise, excluding what its lesson already covered. The learner can go straight to practice. The first topic in Tallyport uses four orders. The other reporting examples use Northline’s teaching extracts. Aldermoot uses fresh local tables to demonstrate writes.

For every example, run both versions against a fresh setup. When an exercise changes data, read the inspection result too. [Course checks](../../qa/rules/northline.test.cjs) verify the explanations against concrete values. The [reader journey](../../qa/journey/learner.cjs) checks a real lesson, reads the changed result and enters independent practice.

## Decision log

- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.

- 2027-01-01. Give credit for finishing the demonstrated introduction once. Preserve the existing checker and independent evidence rules.

- 2027-01-01. Document the presentation sequence and checks for teaching examples.
- 2027-01-01. Put the next step in the shared query header and keep the player's working area available.

- 2026-12-31. Build the first two Assist hints around the active draft so a learner can finish a partial query without retyping the parts already in place. Keep the original copy, tier prices and confirmed full reveal.

- 2026-12-31. Describe the result and any required method in plain English so the learner chooses the SQL. Keep the table and field buttons above optional details. Explain a missing wildcard separator after submission. Verify prompts with the [course checks](../../qa/rules/northline.test.cjs) and [SQL tests](../../qa/rules/sql.test.cjs).

- 2026-12-31. Reuse fixed reporting metadata and release superseded database handles.

- 2026-12-30. Planned for integration. Open household progress, drills, guided lessons, free practice and exams from Character → SQL. Keep the workbench, history, learner selection and assessment rules in their existing owners.

- 2026-12-29. Give each Northline exercise a standalone business request. Keep sample context and game instructions outside the question, and keep each required result column, filter and method clear.

- 2026-12-29. Show the required Circle on the profile action. Count automatic and submitted poker reads against the same hand limit.

- 2026-12-29. Show effective household work benefits separately from the active learner’s practice record. Use current family coverage for study suggestions. Isolate a wrong clause before recording a skill error and preserve historical achievements.

- 2026-12-29. Apply automatic checks to the chosen player’s Circle and keep practice outside the evidence ledger.

- 2026-12-28. Count newly materialized rows directly because SQLite retains the previous write count across table creation.

- 2026-12-28. Planned for Northline. Use a shared Business Central reporting extract across ordinary, advanced and assessment questions. Keep introductory four-order examples small.

- 2026-12-28. Planned for the Northline release. Separate offensive allowances from work benefits, require independent transfer for new permanent awards and keep optional individual evidence in each world. Validate both report and write outcomes on changed data.

- 2026-12-27. Use one editor across activities so typing, question shortcuts, Assist and the available writing area stay consistent. A shared input still needs a full surface when called from a smaller menu. Keep earned combat bonuses independent of the Auto Boost preference.

- 2026-12-27. Keep learning examples and independent proof data separate.

- 2026-12-27. Use the Ledger’s current command records and derive the available count from the catalog. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
