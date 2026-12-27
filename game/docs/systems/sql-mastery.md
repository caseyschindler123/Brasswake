# Household SQL mastery

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#sql-and-practice) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Each world learns together. A character’s RPG level stays separate. Check [dojos](../story/dojos.md) for readiness and [combat](combat.md) for how a graded answer affects one action.

**Code**  [sql_mastery.js](../../src/sql_mastery.js) · [learning_history.js](../../src/learning_history.js) · [profession_curriculum.js](../../src/profession_curriculum.js) · [engine.js](../../src/engine.js) · [menu_ledger.js](../../src/interface/menu_ledger.js)

**Checks**  [sql.test.cjs](../../qa/rules/sql.test.cjs) · [gameplay.test.cjs](../../qa/rules/gameplay.test.cjs) · [boost.test.cjs](../../qa/rules/boost.test.cjs) · [boost.cjs](../../qa/journey/boost.cjs)

## Evidence and benefits

Ledger opens on Progress. Open Character SQL skills there to inspect personal proficiency, training bonuses and learned commands. Choose ? on Progress for your household rank, next title and column guide.

A fresh Circle I asks for SQL every time. Five qualifying correct answers out of five bring the automatic chance to 25%. Use the [mastery tables](../../src/sql_mastery.js) for each Circle’s thresholds and the [Boost check](../../qa/rules/boost.test.cjs) for the first change.

[SQL mastery](../../src/sql_mastery.js) uses the number of eligible attempts and the last 20 answers in each Circle from 0 to VIII. Until every required concept is [ready](../story/dojos.md), even a player with enough successful attempts still faces a check at least 20% of the time. Circle 0 also needs correct answers on two distinct datasets for each form, selecting named columns and selecting all columns. A question matching either of the last two credited questions in that Circle cannot add another attempt. A mastered Circle keeps its award. Authored challenges can still require a query. The Ledger tracks independent first answers for the whole household. Each Circle shows qualifying tries, accuracy over the last 20 tries, the current correct streak and automatic power. A streak of 20+ means at least 20. Select a row for its requirements and practice options. Its title follows consecutively mastered Circles starting at 0. Character levels and profession skills still control job access, resources, practice gain and the baseline result. After the opening lessons, open Ledger → Progress and choose a Circle to practice a specific topic. Practice rotates through questions for that topic, even if you asked for help or left the previous one. Opening a question earns no credit. Help and retries still count as assisted practice.

| Assessed activity | Ordinary benefit and cap |
|---|---|
| Standard Blacksmithing, Alchemy, Carpentry and Inscription | One multiplication of the native success percentage, up to the existing 95% cap. Recipes still make the ordinary quantity and roll the ordinary quality. Issued work, independent assessment and Hint Key production retain their authored rules. |
| Common crops and low-risk foraging | One bounded roll on ordinary samples only, with the bag limit applied. Seeds and rare, poisonous and introductory specimens retain their normal rules. A household batch still uses one assessment and settles each eligible plot separately. |
| Common taming | One bounded boost to the turn’s ordinary trust gain. Food, reservations, patience and maximum trust use the native encounter. |
| Ordinary timed fishing | One multiplication of the landing chance, up to 95%. Reserve the catch before the decision, and leave timing, bite odds, species, size and catch handling to the existing cast. A catch gained only from the landing boost cannot add collector bonus or a reserved extra find. |
| Paid nursery and work recovery | One automatic decision if ready. No multiplied component. [Live combat recovery](combat.md#choosing-an-action) checks for a useful one-time bonus separately. |

A canceled editor preserves its pending draw. An unsuccessful purely optional question settles once using the native ordinary baseline and no boost. A successful required or optional first answer can apply its prior bonus. Render work buttons and the one-use switch only where the ready action can benefit. Record SQL and physical settlement separately through the existing save authority.

- **Learning state.** Each household owns its SQL introductions, readiness window and Ledger history. Readiness uses the latest four distinct scored attempts per concept. LearningHistory keeps recent activity and long-term aggregate counts. Imported command flags can establish prior introductions. Detailed attempt history starts with recorded evidence. Active SQL drafts and dojo bouts are session state. Mastery uses a versioned `world.sqlMastery` with one Circle count per accepted eligible presentation, a 20-answer window, bounded actual progression points and a permanent award date. Mastery is stored once per world and starts from recorded activity.

## Practice and commands

- **SQL practice.** For the first exercise see [opening conversations](../story/arrival.md#opening-conversations-and-lesson-notes). The [lesson register](../pilgrimage/LESSONS.md) covers the other entry points.

- **Question variety:** guided Tallyport combat, skillwork and fishing choose among basic SELECT/FROM projections. Regional activities can select different authored problems within the original Circle and question family, with a preference for structures and datasets the player saw less recently. Before an unfamiliar required technique can affect a committed action, the prompt offers a short explanation and a route to safe practice.

- **Learned commands** (`CMDS` in quests.js, `A.cmds`, shared within each world):
  - Lessons add commands to the shared Commands list. The activity may offer additional shortcuts. The device keyboard accepts any command.
  - The first qualifying query using the lesson’s tokens marks it learned and gives the active character one Hint Key, once per world. The [game adapter](../../src/game.js) checks tokens outside comments. It restores prior taught and learned entries from the household’s lesson records.
  - Under Character SQL skills, **SQL commands learned** shows a count from the command catalog. Open it to see learned, taught and unknown entries.

- **Practice selection.** Keep the most recent 48 offered SQL statements in memory per world. Prefer a topic’s specialist, rotate eligible offers and avoid recently credited questions when alternatives exist. Only submission handling can award evidence. Reloading clears the offer list while the saved attempt history remains.

## Editing and grading

**One SQL editor.** [MenuSqlWorkbench](../../src/menu_sql_workbench.js) owns question buttons, keyboard mode, insertions, selection, Assist controls and highlighting. Activities supply visible instructions, the allowed commands and tables, the draft, grading and commit or exit rules. Use its create function directly or through the activity adapter. Never mount another SQL textarea or supply a replacement edit function. See [touch controls](menus.md#phone-layout-and-touch-alignment) and the [editor ownership check](../../qa/system/sql-editor.test.cjs).

**Writing space.** Open editable SQL in the full safe area left by the device keyboard and any Practice controls. Use the registered workbench surface, the full lesson surface or the full story dialog. The outer menu yields its tabs and world shortcuts until the player leaves the editor. Keep the prompt and supporting material separately scrollable. Run opens Sandbox results. Results can be folded and reopened, and editing folds the previous result. Hide editor restores Ledger navigation. Write SQL restores the draft and selection. Use the [shared journey checkpoint](../../qa/journey/player.cjs) for every new caller. Check phone rotation, the first line, keyboard dismissal and the actual writing height as well as the outside panel. The [Sandbox journey](../../qa/journey/index.cjs) checks at least 120 pixels of writing height at 844 × 390 even after reopening.

Use the same controls for lessons, Pilgrimage, combat, dojo practice, the sandbox, professions and crafting, fishing, dungeon records and card room queries. Prompts can only offer values already visible. In crafting practice, Open workbench closes the directory before mounting the selected recipe. An empty sandbox has no prompt. Demonstrations remain read-only. Entry through the shared editor never grants access to hints, changes a catch deadline, submits a craft, or advances a lesson on its own.

**Assist.** Check the cost before applying a tier. Cancel keeps both the SQL and the tier. Switching between drafts preserves the highest cost used for the attempt. Free practice stays free. Eligible XP shares are 85%, 70% and 55% of the normal award. Assisted answers earn no mastery or SQL bonus. [Ordinary attacks](combat.md#choosing-an-action) keep normal damage on a correct assisted answer. Revealing the solution limits the sequence to one attack. The ordinary mastery roll and Auto Boost both use the same first-answer test. Optional support and work retain their own baseline effects.

- **SQL editing:** queries may include line (`--`) and block (`/* ... */`) comments. Format retains comments and quoted names; comment punctuation does not create extra statements. The sandbox shows SELECT results even when the query starts with a comment. Combat controls wrap below the title when needed, and feedback/fishing controls use readable colors on dark panels.

**Onboarding.** Execution-error feedback highlights the relevant part of the submitted query when it can identify one and keeps the editable draft. The explicit Show me flow discloses costs before showing an answer during execution-error repair. Result feedback distinguishes unexecuted SQL from executed results with the wrong columns, rows or order. The shared learning adapter attaches relevant lesson definitions before the first committed attempt at unfamiliar syntax. The existing result grader remains authoritative.

Engine splits SQL outside quoted strings and comments. Comments cannot count as statements or hide later techniques. SqlEd preserves quoted identifiers and comments.

## Practice data

[Instructor examples](../../src/learning.js) run on a disposable retail database. Execute both the example and the guided change on fresh data. In [profession tasks](../../src/profession_curriculum.js) distinguish guided instruction, practical work and independent variants. Use both dataset families, keep the proof fixture separate and preserve concept, variant and dataset identities.

## Decision log

- 2026-12-27. Use one editor across activities so typing, question shortcuts, Assist and the available writing area stay consistent. A shared input still needs a full surface when called from a smaller menu. Keep earned combat bonuses independent of the Auto Boost preference.

- 2026-12-27. Keep learning examples and independent proof data separate.

- 2026-12-27. Use the Ledger’s current command records and derive the available count from the catalog. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
