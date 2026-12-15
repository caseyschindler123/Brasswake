# Learn SQL through business questions

**Planned · December 15, 2026.** Complex. A lesson can affect command access and shared progress during a scored encounter. A dungeon exit can rebuild the floor, lose pursuit state or revive an already settled creature. The preceding HUD release has passed verification and awaits publication. Recheck the verified main and live revisions after that release closes.

## What a first session should feel like

The first screen shows a receipt from a modern online store. A customer placed an order on February 8 for $125. Match receipt 101 to one row of the orders table. Point out that the heading describes a field, each row is a purchase and the same customer can buy again. The player can tap any heading for its plain meaning and unit.

1. **Watch.** “Support needs the receipt numbers.” Tap Run on `SELECT order_id FROM orders`. Highlight the matching column. The four rows are still there. Label each view **Orders · 4 rows** and **Your result · 4 rows**. Let the player switch back and forth.
2. **Change one thing.** “Show the amount next to each receipt number.” Highlight the comma and explain it adds another column. Add a slot after the comma and tap order_total. Then practice replacing only this second field. Keep the active selection visible with **Tap a column to replace this one** and Undo. Explain that FROM chooses the source.
3. **Try alone.** Clear the editor and the worked example. “For each purchase, show the receipt number and then the purchase date.” Leave the field glossary available. Diagnose reversed columns, missing commas and wrong sources with one concrete correction each. **Show me** restores the example and marks this attempt assisted. A fresh question can still earn independent credit.
4. **Meet the sorting teacher.** Bring the same report to Tallyport. The teacher starts with “Which receipt came first?” Explain year, month and day. Add only `ORDER BY order_date`. Predict the first receipt, run the report, highlight 104 and its date moving together. Explain that a query without an ordering rule gives no guarantee. Try DESC and see 102 first. The table stays unchanged.
5. **Transfer.** “Show receipt numbers and totals, largest purchase first.” The result has to contain 104, 102, 101, 103 with the correct amounts. An earliest-first report also starts at 104. Compare all rows and use a second data set. Teach ties before using multiple sort keys. Teach LIMIT after sorting.
6. **Return.** Reopen the lesson, resume a paused step or go directly to an independent challenge. Mix a new retrieval problem into a later visit. Keep earned household readiness and per-character progress. A first-time player on a shared account can replay any explanation.

## A rule for every concept

Use the [worked examples and transfer questions](2026-12-15-business-lessons.md). The Dojo opens with a recommended lesson and a short reason. Separate Learn, Practice and Challenge. Make the same explanation reachable in Ledger → Lessons and from every SQL activity. Keep the fiction in world interactions. Use contemporary data and business language in SQL, prompts, tips, answer explanations and results.

- Define what one row means before and after the operation. Show only relevant tables first. Keep names, types, units, key relationships and a few example rows one tap away.
- A new operation gets one visible change at a time. Show the result of the actual SQL on its own fixture. Ask the player to predict a value or trace a row. Give a guided edit, then a different independent assignment with no solution visible. Offer optional practice and a route back after an error.
- Check prerequisites against the whole query. Teach SUM before grouping, matching keys and qualified names before outer joins, sort ties before ranking, and a recoverable write before transactions. Offer a short refresher when prior knowledge is missing. Prior exposure alone cannot waive the explanation.
- Keep stable concept IDs, command discovery, existing achievements, assisted flags, independent attempts and household boundaries. Opening a question, marking a teacher, inspecting the schema or watching a worked example earns no mastery. Preserve alternate correct SQL, distinguish result correctness from evidence for the target method and check ordered results only when requested.
- Use an isolated scratch copy for every example. Check writes and schema changes by their effect and reset on replay, failure and exit. Exclude exam material unrelated to SQL. Audit legacy prompts, hints, drills, profession questions, combat patterns, first-day guidance and every later application for stale vocabulary or leaked answer fragments.
- Audit the 44 catalog IDs plus mixed and advanced applications. Each needs a valid source, readable prompt, executable example, observable result, guided change, independent variant, misconception feedback, reachable teacher and retained-history check. Keep partially completed coverage visible.

## Small-screen controls and navigation

Default to a short query editor with Commands, Fields, Values for quoted text, numbers and dates, common punctuation, Undo, backspace, Run and **Keyboard**. Hide the letter and number rows. Toggling either keyboard retains the draft, caret and selection. Check switching fields, hardware typing, shortcuts, native dismissal, rotation, long queries, error recovery and the next question. At 390×720, keep the current instruction and primary actions reachable without typing. Verify landscape 844×390 and desktop too.

**Need help?** translates a request like “largest first” into **Sorting rows**. Show a one-line reminder, the teacher's actual name, town and a **Mark teacher** action. Resolve a real specialist for every concept, including reading a table, arithmetic and aliases. Offer one choice per missing concept. Explain a replaced waypoint. Keep the encounter and draft intact. Show the next exit when underground and route onward through the Dojo door to the teacher. On interaction offer the selected lesson and a way back to ordinary dialogue. Never start travel or a scored action from help.

## Field and inventory acceptance cases

| Change | Check |
| --- | --- |
| Dungeon pursuit | Exit during pursuit, reenter at 15 and 89 seconds and find that same creature near its last valid position. At 90 seconds it begins a walkable path home. Reenter during the walk and after it finishes. A renewed pursuit interrupts the return. Keep the landing passable. Check a second floor, another character, reload, simultaneous pursuers, ordinary patrols, defeated lives and respawns. No duplicate drops or XP. |
| Bilge Vaults | Trace the painted ground contact from both sides and behind. Probe diagonal and straight crossings along both shoulders and rear. Only the sill admits entry. Keep the whole entrance present when the player walks behind it. Use a local reveal for the player where needed. Compare zoom levels, touch targets, exit landing and other entrances. |
| Creature loot | Open an overlay at the right edge on death, including automatic and delayed damage. Compare hero screen coordinates and viewport bounds before and after. Check close, take one, take all, full bag, two quick kills, another live attacker and manual reopening. Preserve ownership, range, decay, normal kill rewards and recovery of personal remains. |
| Music | Skip the victory music on creature death. Monitor the playing track and cue events around the kill. Preserve ordinary movement between areas, hit sounds, player death, tournament outcomes and mute state. |
| Profession bags | Put small icon-only profession containers after ordinary items. Retain accessible names, touch targets and focus on return. Equip a rod and immediately see the selected rod marked, the action change to Unequip and a short status announcement. Check switching, reopening, save and reload, and a failed equip without false success. |

## Review and delivery

- [x] Trace the first-day, catalog and specialist paths. The existing third guided round sorts already alphabetical names. The catalog's first sorting example uses two keys.
- [x] Run three independent novice design walkthroughs. Replace ambiguous ID language and arbitrary column picking, check full rows, illustrate grouping with 4 purchases becoming 3 customers, and show why an outer join can return 5 rows for 4 customers. These are scenario reviews.
- [x] Review the full written draft with the novice reviewer. Add a field slot before practicing replacement, preview new operators, separate counting from measuring and supply examples where shortcuts fail.
- [x] Match all 44 catalog IDs and execute all 44 worked examples in fresh in-memory SQLite databases. Run each of 44 independent reference solutions on both the original and alternate records. Check specific results including the aggregate, grouping, joins, rank ties, window frame, constraints and rollback. These checks cover the written examples. Game grading, interaction and save behavior still need browser coverage.
- [ ] Reconcile the prior release and intervening main changes. Use a fresh implementation baseline. Keep the project independent from all other queue entries.
- [ ] Validate teaching, mobile controls and navigation in the playable game. Repeat the novice walkthrough with actual output and controls. Verify the field cases in the same build.
- [ ] Update [gameplay](../02_GAMEPLAY.md), [architecture](../01_ARCHITECTURE.md) and the relevant dated decisions. Preserve existing tests, saves and art evidence. Inspect phone Chromium, WebKit and desktop captures and document hardware limits.
- [ ] Run [scope selection](../05_CODING_WORKFLOW.md#scope-based-criteria), full core, packaging and browser coverage. Record exact developer and combined evidence with regressions and resolution checks. Verify only this project's selected sources and publish the approved artifact through the release owner. Record hosted identity, checks and limitations in [release history](../RELEASE_HISTORY.md).
