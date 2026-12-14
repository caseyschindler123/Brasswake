# SQL mastery, combat sequences, monster balance and player progression

14 December 2026 · **Complex · Published and verified**

This project combines SQL mastery, combat progression and the monster balance audit with the iPhone portrait menu and diagonal mountain corrections. Use existing identity, permission and movement contracts. The mountain audit covers all eight regions, including the road north of Tallyport, to align rendered rock with blocked ground. The portrait menu moves below the iPhone’s obscured top edge while preserving the gameplay viewport and touch targets.

**Why complex.** The same player action can involve an SQL grade, a skill roll, resource consumption, a cooldown, a quest, household learning and a permanently changed world. Skipping a prompt must never skip normal gameplay checks, grant unearned learning or settle the same action twice.

**Player outcome.** I encounter fewer interruptions as I demonstrate proficiency in each Circle. At mastery I never have to type SQL for an eligible ordinary action in that Circle. I can still choose SQL for extra power. Techniques always ask their own question and never take a boost. I can see progress, weak concepts and one household title in the Ledger.

## Scope and reference

Use [the gameplay owner](../02_GAMEPLAY.md), [architecture](../01_ARCHITECTURE.md), [SQL curriculum](2026-12-07-progression-sql-curriculum.md), [shared menus and field play](2026-12-11-shared-menus-and-gameplay.md) and [the progression release plan](2026-12-07-character-progression-and-sql-curriculum.md). The design study used `a7d1fcaa`. The verified combined project starts from main `aab45eb2d15699ee3d190c66e521dcc4e6f396ac` and live runtime `607eee041e0ce737c9fc8abf8f392aaf4132e7b1`. Reconcile the added world expansion encounters and tested routes against this baseline.

The early compact and landscape mockups illustrate size and placement only. Replace the sparkle with the actual percentage. The sequence and lock behavior below supersede the original one-action combat toggle. This is the finalized build direction for the next combined project. Start from the verified baseline after the current deployment closes. Include the queued portrait top-menu and mountain positioning/collision work in that next project, preserve its scope and run combined regressions. The coordinator owns engineering decisions, tuning, review, release selection and verification through deployment. Do not insert this work into the release already underway.

Use the values below as implementation defaults. Tune individual outliers against the stated checks and record the reason without reopening design intake. Keep the +20% ceiling, five commitments, unscaled failure rule, independent healing, first technique at 45, early XP floors, closer trial guidance, one title and supplied mastery matrix. Leave the wider XP multiplier off. No change to existing badge meanings or cosmetics. For assessed work use the same 20% ceiling on one explicitly bounded component. Preserve baseline behavior when no safe benefit exists.

## 1. Mastery rules

Use SQL Circle 0 through VIII, independently per household/world. Characters in one household contribute to the same nine records, including noncombat professions. Keep ordinary character XP, discipline skills, profession access, exam scores and SQL mastery separate. Circle mastery can be earned out of order. Permanent titles require consecutive mastery.

### Volume and recent accuracy

- **Lifetime qualifying attempts** count each distinct eligible first submission once in its assigned SQL Circle. Success, executable wrong and partial each add one. Only a fully correct result scores a success. A correct query followed by an RPG miss or failed catch is still correct SQL.
- **Accuracy** is successes divided by attempts in the latest 20 qualifying answers for that Circle, or all available if fewer. Compare as integers before rounding for display. Display no accuracy with zero attempts. For example, 18/20 reaches 90%, 19/20 reaches 95% and 17/19 stays below 90%.
- **Qualifying sources** include eligible required prompts, voluntary boosts, techniques within 0–VIII, independently scored dojo practice, professional work, field actions and direct independent practice launched from the Ledger. Preserve authored assessment exclusions. A question testing three clauses can support multiple concepts but counts once in one Circle.
- **Excluded** are automatic actions, hints or revealed answers, guided or first-teaching presentations, tutorial examples, syntax errors and repairs, second submissions, canceled drafts, duplicate events, unscored Sandbox queries, ranked competitions with isolated learning, certification exams and IX/X overflow. Preserve the existing free syntax repair. An initial executable mistake remains counted even if the player later requests help. No correctness credit from an answer shown by the game.
- Assign the tested Circle from the resolved task contract. Ordinary combat uses the target's actual SQL Circle, including traveler identity, beginner exceptions and authored overrides. A technique can earn evidence in its actual tested Circle after its offset. Never clamp IX/X into VIII. Give mixed tasks one declared primary Circle. For theft against a traveler, replace the location-only fallback with the same individual Circle shown on the nameplate. For professions use the assessed task's Circle. Do not infer it from the highest SQL keyword typed, the player's level or their map location.
- Preserve existing distinct-question readiness rules. Replaying or reopening the same presentation cannot add evidence. Prevent immediate farming of identical prompts by consulting the recent question fingerprints and rotating datasets. Count fresh attempts even on the same concept. Constrain duplicate prevention so small beginner pools remain completable. Audit every pool before enforcing stricter exclusions.
- **Concept gate.** Require every concept assigned to that Circle to be Ready. Reuse three correct independent first submissions in the last four distinct scored attempts, with successes across two structures and two datasets. Preserve previously earned readiness. Circle 0 must demonstrate named-column and all-column retrieval. Ensure its generator and practice path really expose both across two datasets. A high score cannot substitute for missing concepts.
- If a matrix yields 0% required before concepts are complete, use **20% required**, 80% automatic and +16% maximum bonus. Prioritize missing concepts in remaining prompts and offer direct practice. Award mastery immediately when all conditions become true. Latch that achievement permanently. Voluntary mistakes can change recent accuracy afterward, never the earned automatic rate or title. No decay, calendar reset or offline penalty.

### Full matrix for Circles 0–VIII

These two tables together give every lookup. Use the lifetime count to select a **column** A–F from the first table and recent accuracy to select a **row** from the second. All endpoints are inclusive in the count table. Values in the percentage table are **mandatory SQL probability**, not the percentage shown on the Ledger bars. Circle 0 has its own smaller table below.

| Circle and curriculum | A | B | C | D | E | F | Minimum at ≥95% / ≥90% |
|---|---|---|---|---|---|---|---|
| I · Sort, limit, distinct, arithmetic, column aliases | 0–4 | 5–9 | 10–14 | 15–19 | 20–24 | 25+ | 20 / 25 |
| II · WHERE, Boolean conditions, IN, BETWEEN, LIKE, NULL | 0–5 | 6–11 | 12–17 | 18–23 | 24–29 | 30+ | 24 / 30 |
| III · Aggregates, GROUP BY, HAVING | 0–4 | 5–9 | 10–14 | 15–19 | 20–24 | 25+ | 20 / 25 |
| IV · Inner, outer and self joins, table aliases | 0–5 | 6–11 | 12–17 | 18–23 | 24–29 | 30+ | 24 / 30 |
| V · CASE, COALESCE, text, rounding, safe math, dates | 0–6 | 7–13 | 14–20 | 21–27 | 28–34 | 35+ | 28 / 35 |
| VI · Subqueries, EXISTS, correlated queries, derived tables, CTEs | 0–6 | 7–13 | 14–20 | 21–27 | 28–34 | 35+ | 28 / 35 |
| VII · Windows, rank, partition, frames, adjacent rows | 0–7 | 8–15 | 16–23 | 24–31 | 32–39 | 40+ | 32 / 40 |
| VIII · INSERT, UPDATE, DELETE, tables, constraints, views, indexes, UNION, transactions | 0–9 | 10–19 | 20–29 | 30–39 | 40–49 | 50+ | 40 / 50 |

| Accuracy in I–VIII | A | B | C | D | E | F |
|---|---|---|---|---|---|---|
| Below 60% | 100% | 100% | 95% | 90% | 85% | 80% |
| 60 to <70% | 100% | 95% | 85% | 75% | 65% | 60% |
| 70 to <80% | 100% | 90% | 75% | 60% | 50% | 40% |
| 80 to <90% | 100% | 85% | 65% | 50% | 35% | 20% |
| 90 to <95% | 100% | 80% | 60% | 40% | 25% | 0% |
| 95 to 100% | 100% | 75% | 50% | 30% | 0% | 0% |

| Circle 0 · SELECT and FROM | 0–2 | 3–4 | 5–7 | 8–9 | 10+ |
|---|---|---|---|---|---|
| Below 60% | 100% | 100% | 95% | 90% | 80% |
| 60 to <70% | 100% | 90% | 80% | 70% | 60% |
| 70 to <80% | 100% | 85% | 70% | 55% | 40% |
| 80 to <90% | 100% | 80% | 65% | 45% | 20% |
| 90 to <95% | 100% | 80% | 60% | 40% | 0% |
| 95 to 100% | 100% | 75% | 50% | 30% | 0% |

- **Automatic execution** equals 100 minus required percentage. The bonus equals 20% of that automatic percentage. Use the effective rate after the concept gate. At 25%, 50%, 80% and 100% automatic the bonuses are +5%, +10%, +16% and +20%. Mastery removes all mandatory prompts for eligible ordinary actions in that Circle.
- **Worked example.** Circle IV with 19 attempts and 16 correct gives 84.21%, column D, 50% required, 50% automatic and +10%. With 24 attempts and 19/20 correct but a missing concept, cap at 80% automatic and +16%. With readiness, award permanent 100% and +20%. At 24 attempts and 18/20 before mastery, column E gives 75% automatic and +15%.
- Check the aggregate minimums of 226 exceptional or 280 standard qualifying attempts across 44 concepts, including 10 at 90% in Circle 0. These are mathematical floors. Time to mastery depends on question availability, proficiency and voluntary practice.

## 2. A fight from the player's perspective

Tap **Attack** once to engage the chosen target and repeat eligible basics at the current weapon or basic spell cadence. The first eligible commitment and every empty bar draw once for the target's SQL Circle. Use separate state for five action pips, the current damage bonus, a pending required task, the voluntary retry lock, the weapon clock and the healing clock.

| Situation | What the player sees and what settles |
|---|---|
| Automatic roll | Five blue attacks at ordinary strength. No question and no learning credit. |
| Required roll | Pause automatic attacks at a visible **SQL required** cue. Tap Attack or SQL to open one editor. Keep movement, defense, retreat and independent healing available. World time continues until the editor opens. |
| Required, independent first answer correct | Five gold attacks at the pre-answer bonus without arming anything. At zero benefit give five ordinary attacks. |
| Required, unsuccessful | Resolve one ordinary graded commitment with its costs and recovery. A wrong answer was modeled as zero damage. Preserve existing partial or assisted base grades without any bonus or banked attacks. Roll again at the next eligible opportunity. Free syntax repair never spends a commitment. |
| Voluntary SQL during combat | Open one optional question while active, including during weapon recovery. If chosen before attacking, arm the next eligible opening and combine with any required decision. A correct independent answer replaces the remainder with five boosted attacks, with no instant swing, time reset, additive stacking or carry above five. Suppress a redundant full-strength refill at five. |
| Voluntary, unsuccessful | No bonus, no extra action, no loss of existing pips or power. Lock voluntary retries for five committed basics. Auto-attack resumes at its old due time. No reduced bonus for partial or close answers. |
| Voluntary and mandatory coincide | Resolve the required question once with its normal consequences and full success benefit. An existing lock only prevents voluntary requests. |

A successful bar includes the first attack it funds. Two normal swings followed by a correct optional answer yield **five** gold swings, not eight. After a failed optional answer with two pips left, those two attacks leave three on the lock. If the next query is required and correct, it grants five gold even during lock. Its first attack leaves four gold and two locked. An automatic roll instead grants ordinary power. No lock reset on a required answer. Preserve a remaining gold bar after a failed voluntary refresh.

- Count one basic commitment even on an RPG miss, parry, multi-strike or projectile. Consume on commitment, never per hit or animation frame. Empty range, navigation, invalid targets, approach, interrupted preparation, canceled drafts, techniques, Recover and healing consume no pips or lock. Preserve hit, resistance, resource and recovery checks. Apply the bonus once to the ordinary damage component before final rounding. Do not amplify bleed, procs, rewards or follow-ups.
- The player can stop repeating. Never retarget automatically, initiate a protected action, chase across a boundary or queue surprise editors. Pause on lost reach, invalid line, insufficient resources or a required question. Preserve target controls. Freeze both clocks, incoming attacks and the world while the editor is actually open. Resume without catch-up bursts. Recheck on cancel, background, death and load.
- Bind the sequence to actor, combat and resolved Circle. Same-Circle changes during the same encounter retain it. A Circle change invalidates the bar, preserves the actor's lock and cannot reroll pending decisions by switching back. Stop and clear combat state on actual disengagement, death or encounter end. Stopping the loop or briefly losing range is not disengagement. Test anti-farming when players disengage to reset.
- Bandages, draughts and Mend share one **five-active-second healing cooldown** independent of weapon recovery. Supplies remain immediate and spend one item, with no follow-up question. Mend is a technique with its own mandatory SQL and normal costs, one settlement and one healing cooldown. Preserve the next attack due time. No double charge with simultaneous inputs. Audit other healing effects individually.
- Techniques always ask their own authored SQL and preserve the bar and retry lock. Honor Circle 0 and +1/+2 offsets including IX/X. Preserve each offensive technique's own timing and costs. Use basic recovery for successful burst moves and check the actual follow-up window. Protect a clear job for precision, piercing, control, interrupts, defense and positioning. Verify timing against a specific threat before changing damage.

### Other activities and exceptions

One policy should resolve the action class, tested Circle, eligibility, pre-answer rate, bonus component, prompt reason, cost owner and stable receipt. Outside the attack loop use one decision per eligible action. Keep a separate one-use work switch. When a required eligible ordinary task succeeds independently it also pays the displayed benefit. A purely voluntary miss falls back to the underlying action once. No five-action work bar. Verify supply, income and learning effects separately for each profession before enabling its bounded bonus.

| Activity | Automatic eligibility and bonus |
|---|---|
| Ordinary weapon attack and basic spell including Spark | Combat sequence above. Resolve existing traveler permissions and actual target Circle independently. |
| Recover | Independent ordinary roll when assessed. Restore normal bounded mana and stamina. No attack boost or passive regeneration. |
| Healing | Use the independent clock and explicit supply or technique classification above. Default other unclassified healing to existing rules until audited. |
| Routine gathering, mining, farming, harvesting, ordinary taming and fishing | Use matrix only for assessed routine steps. Apply bonus once to a defined ordinary yield or existing chance. Preserve timing, cast, ecology, ownership, rare tables, one-time items and encounter constraints. |
| Repeatable crafting or profession production | Use matrix for normal production. Boost a bounded quality or success roll. Preserve recipes, materials, profession minimums, station, output caps and failure possibilities. No bypass of independent assessments. |
| Stealing | Use matrix for ordinary theft once eligible. Boost the bounded success chance. Preserve real inventory, opening, risk, detection, retaliation, crime and once-per-life rules. |
| Techniques including healing techniques, rare techniques, special attacks such as Backstab | Always own SQL when authored. No boost, overlay, consumption of the armed switch or automatic resolution. Use catalog identity even if the effect heals. Keep Circle 0 and +1/+2 rules, including IX/X. |
| Examiners, ranked fights, actual boss phases, SQL puzzles, tutorial, required assessments, dojo instruction and tournaments | Keep authored prompts, scores and rewards. No boosts or automatic wins. Do not let skipped ordinary prompts advance mandatory SQL phases. |
| Navigation, pursue, talking, inventory, manual Sandbox, unrelated non-SQL actions | Unchanged. Never trigger or consume the toggle. |

**Economy defaults to validate.** Scale integer yield from the ordinary eligible amount with a bounded fractional roll for small stacks. Scale probability multiplicatively, so a 40% chance at +20% becomes 48%, preserving existing caps and any guaranteed failures. Never apply both quantity and chance bonuses on one action. Keep XP, rare rewards, hints, direct gold, bounties, progression points and finite quest payouts outside the multiplier. For every profession list the specific affected component, maximum and rounding test before enabling it. Hide bonuses with no applicable effect.

### Shared action lifecycle

1. **Offer.** Validate target, permissions, range, resources, cooldown, profession and stale-save state. Resolve Circle per action, including self actions using their existing reference opponent or local fallback. No random roll during render, approach, hover, selection or an invalid tap. The switch does not spend anything.
2. **Prepare.** At the first eligible execution request for a fresh bar or one-off task freeze the effective pre-action values. A mid-bar request is voluntary and does not roll again. Determine whether ordinary SQL was required once, even when the switch is armed. Use a dedicated reproducible roll independent of loot, hit and AI random streams. At 0% and 100% avoid randomness. Store the decision with stable owner, action, target life or operation, Circle and presentation. Reuse it on cancel/reopen, switching away and back, save/reload or a failed first parse. Do not allow fishing for automatic actions by cycling targets. Share one pending draw for the same unresolved action opportunity and release on actual commitment. Keep per-target tasks and drafts distinct.
3. **Present.** At a fresh decision a required or voluntary request means one question. Following pips reuse the bar without a draw or editor. Reuse the existing generator, pause, draft, hint, repair and comparison behavior. A required question enhanced by the player never creates a second prompt. Make the consequence of a wrong answer clear before submission. Never disclose a roll early in a way that allows rerolling.
4. **Commit.** Revalidate the exact target, lifetime, supplies and context. On invalidation abort without substitute target, charge, evidence or bonus use. A committed action consumes its costs, cooldown and applicable armed state once, even on a miss. Preserve the existing first free repair. Include all actual SQL in normal learning and analytics under their existing rules. Record mastery at most once. A threshold crossed during grading affects the next fresh decision. Never alter a bar's power retroactively.
5. **Resolve.** Use the common gameplay path with an explicit automatic origin and normal baseline power. No fake query text, fabricated SQL success, streak, lesson, Hint Key, independent application or readiness credit for automatic actions. Keep valid physical skill practice, equipment effects, training caps, world outcomes and level XP. Track ordinary action counts separately from SQL counts where phases or quest steps depend on them.

## 3. Player interface

### Compact SQL control

- Keep the compact **SQL** face about 48×32 logical pixels within a 48×44 tap area. In portrait place it just above the regular-action group beside the joystick. In phone landscape place it below the basic-action column of the right rail. Adapt to short heights, safe areas and desktop layout. Preserve all four technique slots, HUD, target controls, pursuit and navigation. No extra modal.
- Show five pips beside the attack button and keep weapon and healing readiness distinct. Ordinary pips are blue, boosted pips gold. Give shape and text equivalents. A pending mandatory question takes priority over any disabled voluntary state. Show the retry count and prompt reason with accessible labels. Keep the compact switch depressed while armed for work. A second tap cancels that choice. Never spend a work selection in combat. A pre-armed basic attack remains armed across techniques and can be canceled with the same control.
- Each eligible ready action gains a fine gold edge, gentle diagonal shimmer and **its own small gold percentage** in the upper-right in place of the sparkle. Use a dark stroke/backing. Check +1%, +5%, +10%, +16% and +20% at native scale. Keep artwork, names, costs and cooldowns readable even on 44-pixel-wide buttons. Never glow an empty, cooling, forbidden, zero-benefit or technique slot. Reduced motion keeps border, number and pressed state. Accessible labels state the actual bonus and effect.
- On query opening show action name, Circle, applicable bonus and whether the question is required. Preserve editor controls, landscape Run and paused status. On a successful boosted outcome flash the action and show the actual amount with gold feedback. No false extra damage on a miss. Clear the work switch after one eligible commitment. Keep combat feedback for the remaining sequence. Use equivalent compact enablement and feedback beside eligible noncombat actions, including work offered in a menu.
- Accept a pattern only after checking first tap, double tap, tap-drag cancellation, shift of the action rail, target switch, full HP, no supplies, no mana, blocked movement and orientation changes while armed. Keep a touch on the toggle from triggering movement or an attack underneath.

### Tamsin and the opening

Keep the rescue, name, home, walk, deck lessons, story, rewards and first-day order intact. Review [FirstDay](../../src/first_day.js) and the game host against the deployed version before editing. Limit changes to existing cues and routing. No new mandatory tutorial, forced practice, cutscene, dialog tree or art.

- The Marigold's authored examples, hint, repair, recovery and “Continue with Tamsin” handoff must still work for an empty household and a new character in a mastered household. Do not silently skip or credit guided SQL based on its keywords. Preserve the guided question count, completion receipts and task targets. Never auto-open combat SQL over her dialogue.
- Preserve three **Harbor Gulls** and existing guided exceptions exactly. No chaining to the next gull. Do not apply a hostile rank floor to introductory wildlife. Return to Tamsin once at 3/3. Confirm the reward, equip, old weapon sale, banked/missing fallback, introduction to Reid, activity and farewell. Confirm return from dojo and save/resume at each handoff. Existing supporting characters that bypass the introduction retain that behavior.
- At the first eligible ordinary fight, use one short contextual cue by the existing action bar explaining automatic attacks and the next SQL check. Introduce the optional gold control only when it has a positive benefit. Offer independent Circle 0 practice in the Ledger after guided content and a reminder when VII coverage is low. Use the existing text style. Keep instructions actionable with no motion or sound.
- Run [prologue](../../test/browser/prologue.js), [guided gulls](../../test/browser/guided-gulls.js), [first day](../../test/browser/first-day.js), [migration](../../test/browser/first-day-migration.js) and [Reid](../../test/browser/reid-lessons.js) with new, returning, interrupted and already-mastered households. Open real portrait and landscape captures. Verify no prompt dead end, duplicated credit or rewards, or hidden progress below shifted controls.

### Gold animation and input contract

**When a boost is active every affected action button must show a moving gold sheen.** Use a narrow soft diagonal highlight sweeping across the button artwork, clipped to its shape, behind the percentage and readable labels. Start immediately on activation, repeat gently while affected and stop on expiry, disarm, invalidation or loss of eligibility. Keep a thin gold border and the true bonus percentage visible. A static outline alone fails standard-motion review. Use a shared animation phase and avoid re-triggering a flash every frame.

- While armed before combat and during a gold sequence animate only affected basic attacks and spells. Keep gold on the bar across recovery, suppress the button animation while the button is unavailable and resume on readiness. A failed optional refresh preserves an existing gold bar. A blue bar, pending required question without a banked boost, unavailable slot, technique, unaffected heal or zero benefit gets no sheen. A required success triggers the same effect as voluntary success. For armed work, animate each eligible ready button until that one-use choice is spent or canceled.
- Use no extra input layer. Preserve pressed, focus, disabled and cooldown indicators. Reduced motion keeps the static gold edge, percentage and accessible status. Verify with actual playback of resting → active → cooling → ready → expired and a failed refresh on 390×720, 720×390 and desktop. Review 844×390 and short safe-area heights. Check the next release's iPhone portrait top-menu adjustment for overlap. Save before, middle and after frames plus the short recording. Keep keyboard, screen reader and touch behavior equivalent.

### Ledger → Mastery

1. **Entry.** Add Mastery next to Lessons in the existing Ledger. In portrait use two rows of three tabs, Tasks / Sandbox / Tables then Lessons / Mastery / Exam practice. On wide layouts use the shared menu conventions. Preserve existing tabs, back/close, keyboard focus, scroll position and current character. Do not add another permanent world navigation icon.
2. **Overview.** One household seal, title, count such as **3 of 9 Circles mastered**, and next-title requirement. Render nine tappable horizontal bars from Circle 0 through VIII, with numeral, short topic, automatic percentage and an accessible completion indicator. Include unattempted and previously mastered states. No per-Circle title. A 0% unattempted bar differs visibly from a 0% started bar.
3. **Title detail.** Tap the title or footer for requirements and the current title. Use the sequence below. Count the longest uninterrupted prefix starting at 0. Skipping a Circle never revokes an individual benefit. Completing a gap can promote across several thresholds. Show the same title on the character sheet and distinguish it from RPG level and combat skill.
4. **Circle detail.** Back to the same overview row. Show subject, lifetime qualifying attempts, recent fraction and accuracy, automatic rate, available bonus, Ready count and next attainable milestone. Generate next-step guidance from the actual recent window including outgoing successes. Avoid promising that a fixed number of attempts guarantees promotion. At mastery show permanent status even if current practice accuracy falls.
5. **Grid.** Horizontal axis is lifetime volume increasing right. Vertical axis is accuracy increasing up. Each cell displays **automatic execution**. Use the same bands as the bars. Bronze diamond and a clear outline mark the current cell. Show mastery-eligible cells in purple with gold trim. Tapping a cell reveals exact attempt range, accuracy, required percentage, automatic percentage, bonus and remaining concept gate. If a gated cell promises 100% but the player has 80%, explicitly show the missing concepts. Offer a readable list equivalent.
6. **Show progression.** Off by default. Subdue the cells. Draw a contrasting line from a hollow start through real ordered samples to a bright current diamond, with a star at the first mastery event. Place points by their actual fraction within each bucket. Map the open-ended last bucket consistently across all plotted samples. Preserve reversals, avoid overshoot, keep the line within the plot and support one point, missing history and reduced motion. Toggle off for unobscured values. No invented historical path.
7. **Concepts and practice.** Show every concept for the Circle, qualifying successes, outstanding dataset/structure coverage and direct practice for weak areas. Use a genuinely independent presentation through the existing learning engine. A worked example is assisted. No repeated material prizes or RPG costs for isolated practice. After grading, update the chart, missing requirements and title immediately. Back returns to the same Circle and toggle state.

| Household title | Earned when |
|---|---|
| Untrained | No qualifying attempt yet |
| Novice | First qualifying attempt |
| Apprentice | Circle 0 mastered |
| Journeyman | Through Circle II |
| Adept | Through Circle IV |
| Expert | Through Circle VI |
| Sage | Through Circle VII |
| Master of the Ledger | All nine through Circle VIII |

**Automatic execution colors.** Unattempted stone grey. Started 0–20% crimson, above 20–40% burnt orange, above 40–60% amber, above 60–75% emerald, above 75–99% sapphire, 100% royal purple with gold trim. Keep labels, numerals and symbols legible without color. These are proficiency bands, independent of criminal status, badge readiness and the one title. Award a saved completion date and a single recognition message. Exclude new commemorative gear and Council rewards. Respect existing cosmetic priorities.

## 4. Creature identity and physical progression

### Individual combat profiles

Maintain an explicit row per species, placement and variant. Include a stable ID, physical rank, base hit range and damage type, HP, mana, armor, ward, movement speed, notice radius and time, initial delay, windup, interval, reach, attack pattern, leash, recovery, counter and expected danger. Keep SQL Circle, original practice ceiling, reward danger and quest identity separate. **No monster equipment, player inventory, copied equipment effects or scaling to the current player.** Player builds are reference opponents. Templates are authoring aids. Every final placement requires review.

| Reference tier | I | II | III | IV | V | VI | VII | VIII |
|---|---|---|---|---|---|---|---|---|
| Earned character level used for calibration | 1 | 5 | 10 | 15 | 21 | 28 | 34 | 40 |
| Physical rank anchor | 30 | 50 | 60 | 65 | 71 | 78 | 84 | 91 |
| HP reference before species tuning | 72 | 82 | 84 | 86 | 91 | 94 | 96 | 96 |
| Base damage reference | 24 | 36 | 48 | 62 | 65 | 68 | 72 | 76 |

Use actual danger tier and habitat. Preserve safer pockets, stronger side rooms and variant identities. Keep starter swords at 40. The Wharf Rat is rank 8. A Road Bandit uses **65** for combat, separate from the old difficulty of 44. Review rank gaps, practice and rewards independently. Never copy the new combat rank into every consumer of difficulty.

| Creature | Rank | HP / MP | Hit range | Armor / ward | Tiles/s | Notice s | Tell s | Interval s | Intended response |
|---|---|---|---|---|---|---|---|---|---|
| Road Bandit | 65 | 131 / 0 | 53–71 | 24 / 3 | 3.45 | 1.65 | 0.60 | 4.05 | Armor, early exit or heal between hits |
| Peddler Shade | 66 | 110 / 0 | 46–62 | 12 / 40 | 3.8 | 2.45 | 0.53 | 3.00 | Notice it first and exploit weak physical defense |
| Grey Wolf | 67 | 101 / 0 | 39–53 | 8 / 0 | 5 | 0.80 | 0.36 | 2.18 | Leave early, slow or create distance |
| Lantern Ghost | 65 | 74 / 18 | 57–77 | 4 / 19 | 2.05 | 2.20 | 1.04 | 4.10 | Move on the tell, punish low HP |
| Ashwing Dragon | 86 | 398 / 19 | 54–73 | 32 / 14 | 3.4 | 1.95 | 1.25 | 4.08 | Move across the sweep |
| Glacier Seer | 93 | 359 / 16 | 68–91 | 11 / 26 | 2 | 1.85 | 0.97 | 3.37 | Evade the cast, pressure on recovery |
| Tome Golem | 93 | 451 / 0 | 73–99 | 46 / 4 | 2.25 | 2.60 | 1.20 | 4.25 | Keep distance or pierce armor |

- Linearly interpolate defender minus attacker skill at −20 / 0 / 8 / 15 / 20 / 30 / 35 with 95 / 75 / 50 / 25 / 15 / 5 / 0 percent hit chance. Clamp endpoints. Minimum 50% in danger I, then apply authored modifiers. Keep intent and specific attack multipliers. Test gear effects, block, exposure, parry and resistance exactly once. Damage reduction is min(60%, V / (80 + V)), with armor for physical, 0.65 × armor + ward for spells. Test piercing separately.
- Keep the initial 0.35 s delay before the tell when engaged and in range. Interval includes the tell. Use existing range, sight, collision, leash, movement, safe areas and close notice near 0.45 s. Provide readable suspicion, attack direction, impact and recovery with visual and audio cues. A familiar tell must remain reliable across rotation, frame rates and SQL pauses. Expose recognizable cues before a dangerous creature can catch a new player.
- Modeled casters spend 3 MP per normal release and 10 above unit power. If short, replace that cast with visible recovery for three seconds and restore 40% of maximum rounded down, minimum ten and capped at maximum. Validate no impossible cast loop or phantom projectile. Tune mana, damage and defenses independently. Give a fragile caster room for high spell power and a distinct counter.
- Keep ranked, authored keeper, boss, mastery and exam rules isolated. Verify the Borrower's Wraith by its actual trial classification and its wall mechanic. Avoid inferring eligibility from a monster label. Test signature timing, coordinated packs, overlapping tells, exits and retreat corridors on real maps.

### Character and household progression

1. Make the first taught technique usable at skill 45. Keep later requirements unchanged. Apply the new unlock to characters created under this release. Compare time to first meaningful use by build. The revised route reached the first equip in a median 9.4 minutes at 90% accuracy.
2. Minimum kill XP uses the existing reward danger and existing eligibility before bonuses. At levels 1–3 use 8 at danger 8–19 and 12 at 20+. At levels 4–9 use 12 at 20–31 and 18 at 32+. Preserve any higher original value. Protect training caps, once-only receipts and anti-farming. Test easy-kill loops and parity with professions before adoption. Do not apply the wider 1.5× adjustment at levels 4–30.
3. Recommend dojo and keeper attempts at opposed skill minus 2 in I, equal in II, minus 2 in III–V and minus 4 in VI–VIII. Give equipment, healing and training guidance. Keep entry requirements unchanged. Let skilled players take risks. Test IV travel at the actual level of arrival.
4. Preserve a route for each build with normal supplies and no optional SQL. Test both unguided and coached play, no outside money, poor drops, repeated deaths, starter equipment and low healing. Review time in III–V, VIII and the road from Council to 50. Protect safe resupply, learning and recovery after a loss. Require independent beginner practice in the available content and visible access to underrepresented VII topics.

### Required complete monster audit

Assign a single audit owner. Inventory the final candidate's catalog and all runtime spawners, including named exceptions, shared species, alternate placements, rare and elite variants, summons, scripted and tutorial encounters. Compare the previous live roster and the combined build. Snapshot `a7d1fcaa` exposed 316 catalog entries. The field screen covers 229. Reconcile the other 87 individually, including 45 neutral entries, 15 keeper-class entries, 17 lieutenants, eight bosses, one guard and the Wraith. Confirm deliberately unchanged rules with a reason and evidence. Keep authored progression, neutral reactions, guards and other projects isolated. Require zero missing, duplicate or unclassified records. Use stable IDs and real scene identity, never display name alone.

1. For each row record purpose, habitat, expected level and gear, intended danger, damage types, HP/MP, range, armor, ward, attack/defense skills, movement, notice, tell and cooldown, pursuit, pack role, rewards, SQL policy, signal, counter, one likely mistake and a tested safe response. Compare raw and mitigated hits, first and second hit lethality, healing opportunities, time to kill, prompt burden, resource pressure and escape. Document changes and accepted exceptions per row. A family default cannot close an individual review.
2. Run every combat-capable row across all four builds at expected progression, below and above it, plus unarmored level 1, starter gear, earned gear and weak gear. Compare standing, learning the tell, late input, resource denial and immediate/delayed retreat. Include adjacent packs and terrain. Use deterministic independent SQL and combat streams, at least 1,000 starts per primary single-foe comparison, and a larger independent confirmation block for anomalies. For protected and noncombat cases verify intended eligibility, scripted results, prompts, invulnerability and reward constraints through their actual paths. Test techniques at their real unlock, including utility in the appropriate situation. Do not make all builds equally effective.
3. Repeat intended grinding routes for 160 two-hour sessions and compare low-skill, average and mastered households with realistic travel, missed warnings, stock, spawn timers and gold sinks. Check trial routes, losses, alternative trainers and recovery without outside funding. Verify critical encounters on the actual map. Recheck paths north of Tallyport against the queued mountain collision changes. Test phone input and replay real animation. Report evidence per encounter, outlier disposition and residual risk in the project record. Require an attainable route for each build without optional SQL.
4. Close the audit only after missing IDs, impossible counters, unintended one-shots on required routes, resource traps, unbounded reward loops and mandatory SQL bypasses are resolved. The coordinator owns final per-mob tuning within these rules. Keep intentional hard counters when players can recognize the threat and respond. Provide the complete audit, tested build sheets, coverage counts, before/after comparisons, revision and verification links with the release.

### Evidence and release criteria · 12 December 2026

Offline study against `a7d1fcaa`, [battle suite](../../test/balance/README.md), grading v1, 20 seconds per answer. The wrapper matched 18 current-rule controls of 1,000 starts each on outcomes and mean queries, damage, elapsed time and gold. Two passes covered 229 eligible placements × four earned builds, 120 then 160 starts per matchup (seeds 42031 and 52031). Fifty placements changed on the second pass. Independent checks used 310031 and 410031. The local study package **Learning the fight** includes Profiles.csv, Encounters.csv, Campaigns.csv, Regions.csv, Mastery.csv, Hunts.csv, reference cases and a lock trace. Regenerate the roster against current content before implementation.

| Question | Evidence | Design implication |
|---|---|---|
| Does an unarmored starter fear IV? | The current starter sword build beat the Bandit 1,000/1,000. Revised, it died 1,300/1,300 fighting, taking about 62 of 80 HP on the first hit. An idle 63 HP mage died to the first hit 748/1,500. Waiting three seconds to flee the Wolf killed 1,317/1,500. | Keep a clear warning and a chance to leave early. Avoid uniform unavoidable one-shots. |
| Does learning change results? | Revised level-34 mage vs Dragon, 809 deaths in 1,300 standing and zero with 0.4 s sidesteps. Against the Golem, level-40 mage deaths stayed at 351/1,300 sidestepping and dropped to zero kiting. | Different counters matter. Test imperfect decisions and map constraints. Perfect bots exaggerate reliability. |
| Is healing independent? | Revised sword level 40 vs Golem, 556 deaths per 1,000 without healing, 48 with shared recovery and 7 with separate healing. | Balance enemy pressure around independent healing. Keep consumption and timing observable. |
| Why five and +20%? | Initial Golem, sword 40, 90% accuracy. Mean queries per fight were 13.59 / 4.99 / 3.25 / 2.34 at 1 / 3 / 5 / 7. Mastered mage deaths against the revised Golem fell from 254 to 154 per 1,000 using +20%. | Start at five. Reserve optional effort for meaningful risk. Reject a whole weak bar after an error. Test actual input burden at every tier. |
| Are techniques useful? | Against the revised Golem, Bodkin alone took 12.4 active seconds and one question, boosted basics 12.15 seconds and 2.29 questions. Guard Break and Drawn Point had no clear solo payoff. | Measure each move’s job, including defense and control. Review weak options individually. Keep no technique multiplier. |
| Is a hunt safe? | 149/160 fresh two-hour Bandit hunts survived. A mage against Lantern Ghosts survived 1/160 standing and 160/160 with perfect repeated sidesteps. Mastered dodging against the Seer earned about 8,058 net gold/hour in an uninterrupted route. | A duel cannot certify a grind. Retest real spawn density, pressure, resource costs, mixed terrain and net income. |

Revised coached routes used three seeds per build from 93021, four disciplines, natural drops and shop supply. All 24 reached 50. Medians include estimated travel and paused SQL. These are pacing estimates from a small sample.

| First-answer accuracy | Council hours | Hours to 50 | Deaths | Field questions | Total questions | Mastered Circles |
|---|---|---|---|---|---|---|
| 90% | 37.4 | 40.8 | 5.5 | 244 | 1,802.5 | 7 |
| 70% | 47.9 | 52.0 | 16 | 822.5 | 3,336 | 3.5 |

| Region | I | II | III | IV | V | VI | VII | VIII |
|---|---|---|---|---|---|---|---|---|
| Median level at clear, 90% | 4 | 10 | 16 | 24 | 31 | 35 | 40 | 42 |
| Median primary skill at clear | 48 | 60 | 66 | 74 | 81 | 85 | 91 | 95 |
| Median hours in region to clear | 1.2 | 3.1 | 6.7 | 5.7 | 4.9 | 2.8 | 2.3 | 8.4 |

Earlier trial advice produced 34.5 median deaths versus 6.5 with closer skill recommendations in the first profiles. The revised 90% route still spent 23.2 median hours traveling and 418 hunts in III. Field evidence alone yielded no Circle 0 mastery and VII in only two of twelve stronger runs. The model rotates a single weak concept across two structures and three datasets. Actual authored tasks, multi-concept coverage, historical worlds, IV travelers, jobs, physical controls and post-50 play remain unverified. Automatic action power was simulated. No live learning or save path has been validated.

Use ≤1% deaths on routine duels, 5–25% on intended challenges, ≥95% two-hour survival on intended grind routes and five percentage points of paired win improvement as review thresholds. Use Wilson bounds, paired intervals, active and elapsed time, consumables, escape rates and income. Zero deaths in 160 trials is insufficient to establish ≤1%. Review nine flagged routine placements first, particularly mage matchups with wisps and shades. Record intentional disadvantages alongside readable counterplay and a viable progression route. Require fresh-seed confirmation and human checks for outliers.

## 5. Data and code changes

| Current owner | Required integration |
|---|---|
| [Learning](../../src/learning.js), [profession learning](../../src/profession_learning.js), [learning history](../../src/learning_history.js) | Reuse the concept dictionary, question fingerprints and earned readiness. Add one pure mastery evaluator and one accepted-presentation recorder. Keep analytics, readiness and mastery related but separately auditable. |
| [Game host](../../src/game.js) | Trace recordAttempt, recordLearning, runQ, runLiveSQL, resolveF, independent specialists, profession submissions, recovery, theft, farm, landing and batch jobs. Define the actual source inventory before enabling automation. Extend world normalization, saves, cloud ownership, portable files and UI refresh. |
| [Combat controller](../../src/combat_controller.js), [live combat](../../src/live_combat.js), [techniques](../../src/techniques.js), [battle rules](../../src/battle_rules.js) | Integrate policy into descriptors, begin, prepared-action reuse, validation, commitment, recovery and final settlement. Preserve existing approach and retreat. Keep the grade separate from action power. |
| [Profession curriculum](../../src/profession_curriculum.js), [fishing](../../src/fishing_cast.js), [farm](../../src/farm.js) | Ensure tasks retain their declared Circle and ordinary activities use the same decision at the correct phase. Preserve independent work, daily limits, cast identity, recipes, reservations, partial failures and skill eligibility. |
| [Shared menu frame](../../src/menu_frame.js), [styles](../../src/style.css), [game host](../../src/game.js) | Build Ledger overview and detail views, accessible chart, percentage overlay and pressed toggle. Keep styles scoped. Reuse fonts, HUD and current menu controls. Register new modules in [build order](../../build.js). |
| [Dungeon profiles](../../src/dungeons.js), [scene combat](../../src/scene_combat.js), [character levels](../../src/character_levels.js), [progression](../../src/progression.js) | Own explicit per-placement values, enemy mana, movement, intent and damage. Keep authored trials distinct. Validate reward and practice consumers. |

### Existing implementation traps

- The game host's recordAttempt can emit a separate row for each focused concept. ProfessionLearning.recordSubmission also accepts presentations with its own sequence and retry handling. Record **one** Circle event at the accepted presentation boundary before concept fan-out, or using the same durable acceptance receipt. Audit dedicated combat, dojo, professions, legacy fights and special editors. Never reconstruct the count by summing concept totals.
- Replace the instant healing branch that currently groups supplies and Mend and offers a fixed boostHeal follow-up. Classify by catalog first. Implement actual Mend grading, one cost and one cooldown. Protect prepared scrolls and caps. Compare novice recovery against the existing optional follow-up.
- The controller currently increments enemy query counts during resolution. Separate attack progress, actual graded SQL count and boss phase requirements. Preserve existing prepared task, draft, assistance, question selection budget and free-repair behavior. Avoid manufacturing a correct grade just to enter the resolver. Preserve the normal controller's feedback for weak equipment versus guards.
- Current history retains only 256 recent events. It cannot reconstruct every lifetime question, chronology or assignment. Add a versioned world-owned record with per-Circle qualifying totals, last 20 success bits in order, last accepted presentation/sequence protection, permanent mastery revision/date, beginner variant evidence and bounded progression points. Reuse existing authoritative readiness flags. Store the first, latest and mastery points plus a bounded set of meaningful changes, for example 96 samples per Circle. Compact old samples while preserving endpoints and important turns. Test that compaction does not change the score. Exclude raw SQL and names from chart data.
- Casey excluded migration and preservation of saves and character progression from earlier releases. Begin mastery tracking with the new recorder. Keep normal persistence and ownership boundaries for progress earned under this release. Do not award item or XP credit for historical events.
- Keep progression on the household, not each mirrored character snapshot. Preserve it on an ordinary character reset or replacement. Keep worlds isolated. Respect whole-world resets. Use existing save authority on import and cloud conflicts. Reject stale writes, cap malformed data and avoid double counting or adding parallel totals. Persist action acceptance, effects and evidence together. A repeated read, rerender, resume or import must not move the chart.
- Keep monster and traveler Circle badges consistent. They currently compare against dojo progress. Keep that meaning. Use separate language for SQL comfort and physical danger. Do not silently recolor enemies with the mastery bar palette.

## 6. Milestones, acceptance and checks

| Milestone | Deliverable and exit evidence | State |
|---|---|---|
| S1 | Review Tamsin’s opening and preserve guided behavior. Inventory every SQL entry and current bypass, map classes and Circles, add pure matrix, accuracy, title, readiness and boost tests. No live changes. | Implemented. Opening and shared worksheet checks passed in all three native browser profiles. |
| S2 | One recorder across combat, work and practice. Verify ownership and normalization of newly created worlds. Compare sample event traces against hand-counted results across two characters and worlds. | Implemented. The household, profession, device ownership and reload controls passed. |
| S3 | Ledger overview, titles, grid, history, concepts and targeted practice fed by actual records. Prove every concept has a reachable practice path and a complete mastery route. | Implemented. Native Ledger and Circle 0 checks passed on all three profiles. All 44 independently graded concepts reached Ready. |
| S4 | Attack loop, five-pip state, independent timers, input priority, mandatory success, voluntary refresh, lock, Recover and technique isolation. Replay deterministic event traces, including reload. | Implemented. Native action, no-spend, expiry and saved-slot checks passed. Full candidate gate pending. |
| S5 | Play and verify moving gold sheen on affected buttons and its reduced-motion fallback. Compact switch, actual bonus numbers, distinct clocks, required cue, lock feedback, reduced motion and keyboard. Open phone and desktop captures. | Implemented. Reviewed 390×720, 720×390, 844×390 and desktop layouts, actual sweep and reduced motion in emulation. |
| S6 | Complete the full monster audit, including protected actors and authored fights. Prototype the four Circle IV foes first. Verify tells, awareness, finite mana, terrain, armor, packs, flight and ordinary vs authored routing before broad tuning. | Implemented. Complete roster census, paired balance trials and native route controls passed. |
| S7 | Integrate early XP, trial advice, first technique and weak-concept practice independently. Repeat coached, struggling, unguided and profession-only routes. Check solvency, receipts and household progression. | Implemented. All four builds reached level 50 in the native callback model, and the coached and alternate opening routes passed. |
| S8 | Integrate assessed work per activity. Establish safe production and income, permissions, success caps and anti-farming before enabling each bonus. | Implemented. Forge, automatic work and independent recovery retained their genuine rolls, caps and receipts. |
| S9 | Rerun every placement and technique with paired seeds, two-hour hunts, fresh save and reload, human sessions and full scope selection. Record unresolved risks, docs, release evidence and verified closure. | Shipped. Local checks, full verification and hosted checks passed. Balance sessions were modeled. Physical iPhone validation remains outstanding. |

**First implementation session.** Start with executable examples for Circle 0, the Circle IV worked case and VIII. Add a negative test for a three-concept answer counted three times. Verify the exact real action and learning call paths before generalizing. Keep data collection and prompt changes independently testable. Do not ship a mixed state that awards mastery but ignores it in an advertised action.

### Test plan

- **Rules.** Generate boundary checks for all 318 cells (30 beginner and 288 across I–VIII), count transitions, 0/1/19/20/21 answers, every percentage cutoff and both sides of the random threshold. Test all-correct, recovery after early mistakes, gate at 80%, out-of-order mastery, level-independent progression, permanent mastery after later errors and all titles. Cross-check grid values against independent fixtures, not the same implementation twice.
- **Submission.** One multi-concept answer, syntax repair, free retry, late hint, shown solution, partial, wrong executable query, alternative correct method, RPG failure, canceled task, stale save, repeated cast, age-out after 20 answers, duplicate receipts and beyond 256 historical events. Test Circle 0 single-column and star across datasets, every concept through independent practice and IX/X isolation.
- **Combat.** Test every sequence transition above. Replay seed 1749 as a deterministic fixture with the specified skip, optional failure after three attacks and required success. Assert the next two remaining pips, lock 5→4→3, then four gold and lock 2 after the first enhanced attack. Force parry, miss, multi-hit, blocked line, cooldown, stop, movement, combat end, restart, changing Circles, no supply, healing at the same tick, low mana, preexisting boost, partial answer and repeated optional tap. Verify cancellation, no double settlement and no fabricated learning.
- **Monster balance.** Reconfirm aim knots, armor, resource costs, aggression separately from an already engaged opening, close warning, exit availability, group pursuit, cadence and counter timing. Compare real gear, off-discipline builds, basic spells, technique costs, low-healing characters and novice arrivals. Include a cover map for the Wraith, a late dodge, a missed warning and a low-frame-rate phone. Log excluded trials.
- **Economy and learning.** Compare baseline and proposed interruptions per ten actions, active time to proficiency, voluntary rate, loot and XP per active hour, healing uptime, outcomes by discipline and weakest concept. Simulate strong and struggling learners, repeatable easy jobs, absent voluntary play and a character who uses only a profession. Compare mandatory practice exposure before lowering thresholds further. Distinguish simulation from human playtest evidence.
- **Visual and interaction.** Open actual captures at 390×720, 720×390, 844×390 and desktop. Include resting/armed states, +1%, +10% and +20%, five pips, healing, required cue and retry countdown, no available boost, full technique bar, target in pursuit, wrong/correct queries, nine bars, long text, titles, gated and earned mastery, graph on/off, concept practice, reduced motion and navigation after rotation. Record emulation limits and any physical-device results honestly.
- **Existing coverage.** Extend [learning](../../test/learning.test.js), [history](../../test/learning-history.test.js), [profession learning](../../test/profession-learning.test.js), [techniques](../../test/techniques.test.js), [controller](../../test/combat-controller.test.js), [save compatibility](../../test/save-compatibility.test.js) and relevant progression checks. Extend [shared SQL progression](../../test/browser/shared-sql-progression.js), [learning boundaries](../../test/browser/learning-boundaries.js), [profession curriculum](../../test/browser/profession-curriculum.js), [live combat](../../test/browser/live-combat.js), [living world](../../test/browser/living-world.js), [fishing](../../test/browser/riverboat-fishing.js), worlds and journeys. Add new tests to actual discovery and selection. Preserve existing failure evidence and assertions.
- **Combined journey.** Earn IV progress across two characters. Fight a IV opponent outside its usual zone. Use a technique between basics, switch target and retreat. Confirm one question and one chart step for one required success, normal checks and loot once, and zero new evidence on a mastered automatic action. Keep practice available to all eligible households.

## Verification and release review

The complete creature census covered 3,752 placements and exceptions, including 2,965 ordinary and elite spawners. The primary paired trial used 2,048,000 starts. The independent balance and mastery pass used 530,400 starts and the sensitivity pass used 98,304. All four earned builds reached level 50 in the callback model. The two-hour modeled route check found a viable route for all 96 build, region and mastery combinations checked. Hard optional encounters retain their telegraphed counters. Human playtest evidence remains open.

The measured terrain audit covered 433 mountain ranges and 8,010 individual rocks across all eight regions. It includes 16 native keyboard and joystick approach and collision checks and 74,183 reconstructed range-mask cells. In Highwatch, 234 wilderness boulders previously drew as small town props. Their terrain drawings now match their wider collision footprints. The nine intentionally small town boulders keep their one-cell behavior.

Active fishing hints now stay visible through shoreline bends and obstructed immediate approaches while their patch is active. The water-only cast arc follows continuously while moving. Native desktop and 390×720 Chromium and WebKit phone checks covered real runs, marker depletion and expiry, and both fixed and drifting boat casts. Device checks used emulated browsers. Physical iPhone behavior remains unmeasured.

The earlier browser review passed setup and 1,122 core checks. The browser jobs exposed gameplay regressions and expectations tied to old control states and combat tuning. The local recovery exercised assisted theft, compact combat controls, alchemy sounds, surface charting and both fishing display fixes. It verified 171 applicable browser cases across three profiles, covering all 77 previously failing official executions. The complete selected local core passed 1,125 checks and eight bridge-free release-mode rehearsals passed on identical playable bytes. [Earlier browser verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49139876385/attempts/1)

The first corrected full review exposed a native Highwatch fixture failure when a random Frost Shard occupied its fixed approach. In a reproduced world, the approach terrain was open and the painted rock still blocked. The corrected fixture clears a wild gathering node from the two surveyed approach cells and preserves every existing movement, footprint and painted edge check. The original native case passed on all three profiles after that change. The protected comparison could not reuse this type of in-test world setup change, so the exact successor runs the full verification. [Prior full review](https://github.com/caseyschindler123/Brasswake/actions/runs/49157734009/attempts/1)

The following review passed core and found four unstable observations across the initial run and same-source retry. The checks now select the actual Oats caption and Reid nameplate, drive forage regrowth with a fixed roll, and measure the mana cost at native commitment before any live enemy strike. The prior run showed the intended Oats route could be blocked by an overlapping nameplate when the older fixture used the nearest-target button, and that the caster attack could legitimately drain the remaining mana after payment. The playable package is byte-identical. [First verification attempt](https://github.com/caseyschindler123/Brasswake/actions/runs/49169257149/attempts/1) · [Failed-job retry](https://github.com/caseyschindler123/Brasswake/actions/runs/49169257149/attempts/2)

The independent local review reproduced the nearest-person race at a later Reid conversation. A separate WebKit trial showed Reid’s nameplate could expire during a slow view update. All five Reid conversations now use the same guided route as normal first-day play. It approaches Reid, uses an available named control or his visible character, and verifies who spoke.

[GitHub verification 49195000086](https://github.com/caseyschindler123/Brasswake/actions/runs/49195000086) passed 1,125 core checks. The phone crafter and desktop sprint checks passed on [the same build’s retry](https://github.com/caseyschindler123/Brasswake/actions/runs/49195000086/attempts/2). The early Oats route failed both times. In each recording the automated player deliberately fought a wild boar on its way to the crop. The game correctly added a kill. The early lesson now uses the existing walk mode that leaves neutral wildlife alone. It still requires the actual trip, a reachable crop, a successful query, the award and zero kills. The ordinary lesson route and player combat rules are unchanged.

A separate phone Chromium rehearsal showed that a tap on the crop caption close to Tamsin could select her nameplate. The lesson test now checks that the actual Oats control is unobstructed or chooses a clear point on the visible crop label. It still verifies physical reach, the query and the awarded harvest.

[Final verification, attempt 3](https://github.com/caseyschindler123/Brasswake/actions/runs/49223274061/attempts/3) passed for `11409ee012691af4bbd0a6afd30f60499fb79e1e`. The first attempt passed all 1,125 core checks. The sprint and phone mage groups passed on the second attempt. The WebKit group passed its three initial failures on that attempt and exposed two other intermittent checks involving a clover patch and the stallkeeper. Both passed locally and the complete group passed on the third attempt. All attempts used one package and unchanged assertions. The release scope excludes a character reset and custom migration of earlier saves. Ordinary saving, reload and offline controls were exercised. [Verified publication and limitations](../RELEASE_HISTORY.md#sql-mastery-combat-and-world-balance) [Release workflow](../05_CODING_WORKFLOW.md#commit-ci-and-publication)

## Appendix A. Complete field tuning baseline

Use the individual starting values below for the implementation and audit. The last column gives observed deaths out of 160 **per build** on the revised standing screen, in swords / fencing / archery / magery order. Danger and SQL may differ. Notice is seconds at ordinary range. Tell and interval are seconds, movement is tiles per second. Review actual authored attack multipliers, type, terrain and elite behavior before accepting a row. Keep historical results as the comparison baseline when tuning.

| Encounter ID | Name | Danger/SQL | Rank | HP/MP | Hit | Armor/ward | Move/notice | Tell/interval | Target | Deaths S/F/A/M |
|---|---|---|---|---|---|---|---|---|---|---|
| b101 | Wharf Rat | 1/1 | 8 | 55/0 | 10–13 | 1/0 | 3.6/2.2 | 0.53/2.8 | routine | 0/0/0/0 |
| elite:b101 | Wharf Rat | 1/1 | 10 | 91/0 | 10–14 | 1/0 | 3.6/2.2 | 0.53/2.8 | challenge | 0/0/0/0 |
| b104 | Violet Imp | 1/1 | 28 | 65/12 | 17–23 | 1/3 | 2.35/2.4 | 0.85/3.6 | routine | 0/0/0/0 |
| elite:b104 | Violet Imp | 1/1 | 30 | 107/20 | 18–25 | 1/3 | 2.35/2.4 | 0.85/3.6 | challenge | 0/0/0/0 |
| b201 | Marsh Goblin | 2/2 | 52 | 94/0 | 22–29 | 5/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| elite:b201 | Marsh Goblin | 2/2 | 54 | 156/0 | 23–31 | 5/0 | 4.65/0.95 | 0.38/2.4 | challenge | 4/0/5/38 |
| b202 | Bog Leech | 2/2 | 52 | 94/0 | 22–29 | 5/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| elite:b202 | Bog Leech | 2/2 | 54 | 156/0 | 23–31 | 5/0 | 4.65/0.95 | 0.38/2.4 | challenge | 4/0/5/38 |
| b203 | Pale Mite | 2/2 | 45 | 65/0 | 15–21 | 2/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| elite:b203 | Pale Mite | 2/2 | 47 | 107/0 | 16–22 | 2/0 | 3.35/2.15 | 0.55/2.9 | challenge | 0/0/0/0 |
| b204 | Dusk Moth | 2/2 | 45 | 65/0 | 15–21 | 2/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| elite:b204 | Dusk Moth | 2/2 | 47 | 107/0 | 16–22 | 2/0 | 3.35/2.15 | 0.55/2.9 | challenge | 0/0/0/0 |
| b205 | Fen Toad | 2/2 | 48 | 145/0 | 35–46 | 13/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/0 |
| elite:b205 | Fen Toad | 2/2 | 50 | 212/0 | 36–49 | 13/1 | 2.6/2.6 | 1.1/4.91 | challenge | 0/1/11/28 |
| b301 | Hill Gremlin | 3/3 | 60 | 122/0 | 40–54 | 17/3 | 3.3/1.7 | 0.62/3.65 | routine | 0/0/0/0 |
| elite:b301 | Hill Gremlin | 3/3 | 62 | 201/0 | 42–57 | 17/3 | 3.3/1.7 | 0.62/3.65 | challenge | 3/15/13/20 |
| b302 | Gold Slug | 3/3 | 58 | 149/0 | 45–62 | 20/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/1 |
| elite:b302 | Gold Slug | 3/3 | 60 | 218/0 | 48–64 | 20/1 | 2.6/2.6 | 1.1/4.91 | challenge | 0/0/4/23 |
| b303 | Fell Hawk | 3/3 | 62 | 97/0 | 29–39 | 8/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| elite:b303 | Fell Hawk | 3/3 | 64 | 159/0 | 31–42 | 8/0 | 4.65/0.95 | 0.38/2.4 | challenge | 1/6/9/11 |
| b304 | Hill Wisp | 3/3 | 61 | 98/18 | 37–50 | 8/35 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/3 |
| elite:b304 | Hill Wisp | 3/3 | 63 | 147/30 | 37–50 | 8/35 | 2.65/1.4 | 0.75/3.32 | challenge | 0/1/3/56 |
| b401 | Road Bandit | 4/4 | 65 | 131/0 | 53–71 | 24/3 | 3.45/1.65 | 0.6/4.05 | routine | 0/0/0/0 |
| elite:b401 | Road Bandit | 4/4 | 67 | 216/0 | 56–76 | 24/3 | 3.45/1.65 | 0.6/3.7 | challenge | 18/13/8/19 |
| b402 | Peddler Shade | 4/4 | 66 | 110/0 | 46–62 | 12/40 | 3.8/2.45 | 0.53/3 | routine | 0/0/0/0 |
| elite:b402 | Peddler Shade | 4/4 | 68 | 166/0 | 46–62 | 12/40 | 3.8/2.45 | 0.53/3.22 | challenge | 0/0/0/31 |
| b403 | Grey Wolf | 4/4 | 67 | 101/0 | 39–53 | 8/0 | 5/0.8 | 0.36/2.18 | routine | 0/0/0/0 |
| elite:b403 | Grey Wolf | 4/4 | 69 | 166/0 | 42–56 | 8/0 | 5/0.8 | 0.36/2.18 | challenge | 10/2/4/18 |
| b404 | Lantern Ghost | 4/4 | 65 | 74/18 | 57–77 | 4/19 | 2.05/2.2 | 1.04/4.1 | routine | 0/0/0/1 |
| elite:b404 | Lantern Ghost | 4/4 | 67 | 108/30 | 58–79 | 4/36 | 2.05/2.2 | 1.04/4.21 | challenge | 0/0/0/21 |
| b501 | Slag Golem | 5/5 | 69 | 191/0 | 70–95 | 38/2 | 2.15/2.9 | 1.18/4.8 | routine | 0/0/0/0 |
| elite:b501 | Slag Golem | 5/5 | 71 | 287/0 | 71–96 | 38/2 | 2.15/2.9 | 1.18/5.02 | challenge | 12/0/12/3 |
| b502 | Ember Moth | 2/2 | 45 | 65/0 | 15–21 | 2/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| elite:b502 | Ember Moth | 2/2 | 47 | 107/0 | 16–22 | 2/0 | 3.35/2.15 | 0.55/2.9 | challenge | 0/0/0/0 |
| b503 | Brass Beetle | 3/3 | 58 | 139/0 | 31–43 | 63/0 | 2.2/1.9 | 0.82/3.95 | routine | 0/0/1/0 |
| elite:b503 | Brass Beetle | 3/3 | 60 | 203/0 | 33–44 | 63/0 | 2.2/1.9 | 0.82/4.06 | challenge | 4/28/18/14 |
| b504 | Cinder Spider | 5/5 | 73 | 105/0 | 39–53 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| elite:b504 | Cinder Spider | 5/5 | 75 | 173/0 | 42–57 | 10/0 | 4.65/0.95 | 0.38/2.4 | challenge | 0/0/0/2 |
| b601 | Cave Ghoul | 3/3 | 62 | 97/0 | 29–39 | 8/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| elite:b601 | Cave Ghoul | 3/3 | 64 | 159/0 | 31–42 | 8/0 | 4.65/0.95 | 0.38/2.4 | challenge | 1/6/9/11 |
| b602 | Violet Shade | 4/4 | 66 | 101/18 | 47–64 | 10/47 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/4 |
| elite:b602 | Violet Shade | 4/4 | 68 | 151/30 | 48–65 | 10/47 | 2.65/1.4 | 0.75/3.32 | challenge | 2/0/0/57 |
| b603 | Deep Shade | 6/6 | 79 | 110/18 | 52–70 | 10/47 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/0 |
| elite:b603 | Deep Shade | 6/6 | 81 | 181/30 | 56–75 | 10/47 | 2.65/1.4 | 0.75/3.1 | challenge | 0/0/0/9 |
| b604 | Barrow Golem | 6/6 | 76 | 184/0 | 73–99 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| elite:b604 | Barrow Golem | 6/6 | 78 | 304/0 | 78–105 | 26/1 | 2.6/2.6 | 1.1/4.55 | challenge | 0/0/0/9 |
| b701 | Frost Harpy | 7/7 | 86 | 110/0 | 43–59 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| elite:b701 | Frost Harpy | 7/7 | 88 | 182/0 | 46–63 | 10/0 | 4.65/0.95 | 0.38/2.4 | challenge | 0/0/0/1 |
| b702 | Ice Wisp | 2/2 | 51 | 86/18 | 25–33 | 5/24 | 2.65/1.4 | 0.75/3.35 | routine | 0/0/0/4 |
| elite:b702 | Ice Wisp | 2/2 | 53 | 126/30 | 25–35 | 5/24 | 2.65/1.4 | 0.75/3.46 | challenge | 0/0/0/38 |
| b703 | Spire Gargoyle | 7/7 | 82 | 165/0 | 56–76 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| elite:b703 | Spire Gargoyle | 7/7 | 84 | 272/0 | 60–82 | 64/0 | 2.45/2.5 | 0.8/4 | challenge | 0/0/0/8 |
| b704 | Snow Ghost | 3/3 | 60 | 81/24 | 45–61 | 4/22 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/4 |
| elite:b704 | Snow Ghost | 3/3 | 62 | 121/40 | 45–62 | 4/22 | 2/2.1 | 0.94/3.82 | challenge | 0/0/1/41 |
| b801 | Ink Ooze | 8/8 | 89 | 188/0 | 81–110 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| elite:b801 | Ink Ooze | 8/8 | 91 | 310/0 | 87–118 | 26/1 | 2.6/2.6 | 1.1/4.55 | challenge | 7/0/1/4 |
| b802 | Paper Wraith | 8/8 | 92 | 112/18 | 58–79 | 10/47 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/0 |
| elite:b802 | Paper Wraith | 8/8 | 94 | 185/30 | 62–84 | 10/47 | 2.65/1.4 | 0.75/3.1 | challenge | 0/0/0/6 |
| b803 | Gilt Sprite | 8/8 | 91 | 139/0 | 63–85 | 23/4 | 3.3/1.7 | 0.62/3.65 | routine | 0/0/0/0 |
| elite:b803 | Gilt Sprite | 8/8 | 93 | 230/0 | 67–91 | 23/4 | 3.3/1.7 | 0.62/3.65 | challenge | 0/0/0/0 |
| b804 | Tome Golem | 8/8 | 93 | 451/0 | 73–99 | 46/4 | 2.25/2.6 | 1.2/4.25 | challenge | 1/0/1/49 |
| elite:b804 | Tome Golem | 8/8 | 95 | 570/0 | 74–100 | 46/4 | 2.25/2.6 | 1.2/4.4 | challenge | 29/0/19/80 |
| lair:L1a:l04 | Smuggler | 2/2 | 48 | 145/0 | 35–46 | 13/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/0 |
| lair:L1a:l06 | Bandit Crossbowman | 3/3 | 61 | 96/0 | 35–47 | 9/1 | 3/1.5 | 0.75/3.25 | routine | 0/0/0/0 |
| leader:L1a:l05 | Smuggler Captain | 2/2 | 52 | 196/0 | 32–43 | 12/2 | 3.3/1.7 | 0.62/3.65 | challenge | 5/12/24/45 |
| lair:L1b:l04 | Smuggler | 2/2 | 48 | 145/0 | 35–46 | 13/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/0 |
| leader:L1b:l07 | Bandit Chief | 3/3 | 62 | 201/0 | 42–57 | 17/3 | 3.3/1.7 | 0.62/3.65 | challenge | 3/15/13/20 |
| lair:L2a:l09 | Giant Leech | 3/3 | 58 | 149/0 | 45–62 | 20/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/1 |
| leader:L2a:l08 | Bog Witch | 2/2 | 52 | 118/40 | 34–46 | 3/15 | 2/2.1 | 0.94/3.82 | challenge | 0/0/4/17 |
| lair:L2b:l09 | Giant Leech | 3/3 | 58 | 149/0 | 45–62 | 20/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/1 |
| leader:L2b:l09 | Giant Leech | 3/3 | 60 | 248/0 | 52–70 | 20/1 | 2.6/2.6 | 1.1/4.77 | challenge | 14/3/16/70 |
| lair:L3a:l06 | Bandit Crossbowman | 3/3 | 61 | 96/0 | 35–47 | 9/1 | 3/1.5 | 0.75/3.25 | routine | 0/0/0/0 |
| lair:L3a:l01 | Marauder | 4/4 | 65 | 125/0 | 51–69 | 23/4 | 3.3/1.7 | 0.62/3.65 | routine | 0/0/0/0 |
| leader:L3a:l07 | Bandit Chief | 3/3 | 62 | 201/0 | 42–57 | 17/3 | 3.3/1.7 | 0.62/3.65 | challenge | 3/15/13/20 |
| lair:L3b:l01 | Marauder | 4/4 | 65 | 125/0 | 51–69 | 23/4 | 3.3/1.7 | 0.62/3.65 | routine | 0/0/0/0 |
| lair:L3b:l02 | Marauder Archer | 4/4 | 66 | 98/0 | 45–61 | 12/1 | 3/1.5 | 0.75/3.25 | routine | 0/0/0/0 |
| leader:L3b:l03 | Marauder Warchief | 4/4 | 67 | 206/0 | 55–74 | 23/4 | 3.3/1.7 | 0.62/3.65 | challenge | 10/10/5/14 |
| lair:L4a:l01 | Marauder | 4/4 | 65 | 125/0 | 51–69 | 23/4 | 3.3/1.7 | 0.62/3.65 | routine | 0/0/0/0 |
| lair:L4a:l02 | Marauder Archer | 4/4 | 66 | 98/0 | 45–61 | 12/1 | 3/1.5 | 0.75/3.25 | routine | 0/0/0/0 |
| leader:L4a:l03 | Marauder Warchief | 4/4 | 67 | 206/0 | 55–74 | 23/4 | 3.3/1.7 | 0.62/3.65 | challenge | 10/10/5/14 |
| lair:L4b:l01 | Marauder | 4/4 | 65 | 125/0 | 51–69 | 23/4 | 3.3/1.7 | 0.62/3.65 | routine | 0/0/0/0 |
| lair:L4b:l06 | Bandit Crossbowman | 3/3 | 61 | 96/0 | 35–47 | 9/1 | 3/1.5 | 0.75/3.25 | routine | 0/0/0/0 |
| leader:L4b:l07 | Bandit Chief | 3/3 | 62 | 201/0 | 42–57 | 17/3 | 3.3/1.7 | 0.62/3.65 | challenge | 3/15/13/20 |
| lair:L5a:l13 | Wyvern | 5/5 | 71 | 132/0 | 54–73 | 23/4 | 3.3/1.7 | 0.62/3.65 | routine | 0/0/0/0 |
| leader:L5a:l14 | Red Dragon | 8/8 | 91 | 310/0 | 87–118 | 26/1 | 2.6/2.6 | 1.1/4.55 | challenge | 0/0/0/0 |
| lair:L5b:l13 | Wyvern | 5/5 | 71 | 132/0 | 54–73 | 23/4 | 3.3/1.7 | 0.62/3.65 | routine | 0/0/0/0 |
| leader:L5b:l13 | Wyvern | 5/5 | 73 | 218/0 | 57–78 | 23/4 | 3.3/1.7 | 0.62/3.65 | challenge | 0/0/0/11 |
| lair:L6a:l10 | Giant Spider | 4/4 | 63 | 152/0 | 59–80 | 26/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/1 |
| leader:L6a:l11 | Spider Broodmother | 6/6 | 75 | 123/0 | 31–42 | 4/0 | 3.35/2.15 | 0.55/2.9 | challenge | 0/0/0/0 |
| lair:L6b:l17 | Goblin Miner | 6/6 | 78 | 136/0 | 56–76 | 23/4 | 3.3/1.7 | 0.62/3.65 | routine | 0/0/0/0 |
| lair:L6b:l18 | Goblin Slinger | 6/6 | 79 | 107/0 | 49–66 | 12/1 | 3/1.5 | 0.75/3.25 | routine | 0/0/0/0 |
| lair:L6b:l19 | Rock Troll | 6/6 | 76 | 184/0 | 73–99 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| leader:L6b:l20 | Troll Warchief | 6/6 | 78 | 304/0 | 78–105 | 26/1 | 2.6/2.6 | 1.1/4.55 | challenge | 4/0/5/37 |
| lair:L7a:l12 | Frost Giant | 7/7 | 84 | 317/0 | 82–111 | 26/0 | 2.5/2.7 | 1.2/4.25 | challenge | 0/0/0/8 |
| lair:L7a:l02 | Marauder Archer | 4/4 | 66 | 98/0 | 45–61 | 12/1 | 3/1.5 | 0.75/3.25 | routine | 0/0/0/0 |
| leader:L7a:l12 | Frost Giant | 7/7 | 86 | 418/0 | 77–104 | 26/0 | 2.5/2.7 | 1.2/4.61 | challenge | 0/0/0/76 |
| lair:L7b:l21 | Winter Wolf | 2/2 | 52 | 94/0 | 22–29 | 5/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| lair:L7b:l22 | Snow Lynx | 7/7 | 86 | 110/0 | 43–59 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| lair:L7b:l23 | Yeti | 7/7 | 82 | 188/0 | 77–104 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| leader:L7b:l24 | Great White Wolf | 7/7 | 88 | 182/0 | 46–63 | 10/0 | 4.65/0.95 | 0.38/2.4 | challenge | 0/0/0/1 |
| lair:L8a:l25 | Animated Armor | 8/8 | 89 | 165/0 | 59–80 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| lair:L8a:l26 | Brass Crossbow Automaton | 8/8 | 92 | 109/0 | 55–74 | 12/1 | 3/1.5 | 0.75/3.25 | routine | 0/0/0/0 |
| lair:L8a:l27 | Marble Sentinel | 8/8 | 89 | 165/0 | 59–80 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| leader:L8a:l28 | Brass Marshal | 8/8 | 93 | 230/0 | 67–91 | 23/4 | 3.3/1.7 | 0.62/3.65 | challenge | 0/0/0/0 |
| lair:L8b:l29 | Ink Hound | 3/3 | 62 | 97/0 | 29–39 | 8/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| lair:L8b:l30 | Cloaked Archivist | 7/7 | 85 | 228/18 | 65–87 | 8/38 | 2.3/2 | 1/3.77 | challenge | 0/0/0/60 |
| lair:L8b:l31 | Archivist Guard | 4/4 | 63 | 133/0 | 43–59 | 64/0 | 2.45/2.5 | 0.8/4.25 | routine | 0/0/0/0 |
| leader:L8b:l32 | Chief Archivist | 8/8 | 93 | 230/0 | 67–91 | 23/4 | 3.3/1.7 | 0.62/3.65 | challenge | 0/0/0/0 |
| camp:L1a:cove-sentry | Cove Sentry | 3/3 | 62 | 97/0 | 29–39 | 8/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| camp:L1a:wreck-hook | Wrecker Hookman | 3/3 | 58 | 149/0 | 45–62 | 20/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/1 |
| camp:L1b:wreck-hook | Wrecker Hookman | 3/3 | 58 | 149/0 | 45–62 | 20/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/1 |
| camp:L4a:hedge-stalker | Hedge Stalker | 6/6 | 80 | 274/0 | 45–61 | 14/0 | 4.9/0.9 | 0.45/2.27 | challenge | 0/0/0/30 |
| camp:L5a:cinder-drake | Cinder Drake | 6/6 | 78 | 90/24 | 64–87 | 5/29 | 2/2.1 | 0.94/3.6 | challenge | 0/0/0/0 |
| camp:L5a:ashwing-wyvern | Ashwing Wyvern | 7/7 | 86 | 110/0 | 43–59 | 10/0 | 4.65/0.95 | 0.38/2.4 | challenge | 0/0/0/0 |
| camp:L5a:ashwing-dragon | Ashwing Dragon | 7/7 | 86 | 398/19 | 54–73 | 32/14 | 3.4/1.95 | 1.25/4.08 | challenge | 0/0/76/104 |
| camp:L5b:cinder-drake | Cinder Drake | 6/6 | 78 | 90/24 | 64–87 | 5/29 | 2/2.1 | 0.94/3.6 | challenge | 0/0/0/0 |
| camp:L5b:ashwing-wyvern | Ashwing Wyvern | 7/7 | 86 | 110/0 | 43–59 | 10/0 | 4.65/0.95 | 0.38/2.4 | challenge | 0/0/0/0 |
| camp:L8a:charter-enforcer | Charter Enforcer | 8/8 | 89 | 165/0 | 59–80 | 64/0 | 2.45/2.5 | 0.8/4 | challenge | 0/0/0/0 |
| camp:L8b:vault-tome-golem | Vault Tome Golem | 8/8 | 89 | 188/0 | 81–110 | 26/1 | 2.6/2.6 | 1.1/4.55 | challenge | 0/0/0/0 |
| camp:H2:reedback-leech | Reedback Leech | 3/3 | 62 | 97/0 | 29–39 | 8/0 | 4.65/0.95 | 0.38/2.4 | challenge | 0/0/0/0 |
| camp:H5:slag-ram | Slag Ram | 6/6 | 79 | 233/0 | 52–70 | 76/0 | 3.25/1.45 | 0.98/3.91 | challenge | 0/0/0/27 |
| camp:H5:kiln-sentinel | Kiln Sentinel | 7/7 | 82 | 165/0 | 56–76 | 64/0 | 2.45/2.5 | 0.8/4 | challenge | 0/0/0/0 |
| camp:H5:foundry-juggernaut | Foundry Juggernaut | 8/8 | 92 | 373/0 | 72–97 | 54/3 | 2/2.8 | 1.16/4.71 | challenge | 0/0/0/19 |
| dungeon:1:b101 | Wharf Rat | 1/1 | 8 | 55/0 | 10–13 | 1/0 | 3.6/2.2 | 0.53/2.8 | routine | 0/0/0/0 |
| dungeon:1:d11 | Bilge Scavenger | 1/1 | 32 | 83/0 | 14–20 | 3/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:1:b104 | Violet Imp | 2/1 | 48 | 74/12 | 26–35 | 2/6 | 2.35/2.4 | 0.85/3.6 | routine | 0/0/0/0 |
| dungeon:1:l04 | Smuggler | 2/2 | 48 | 145/0 | 35–46 | 13/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/0 |
| dungeon:1:d12 | Barnacle Guard | 3/3 | 58 | 130/0 | 34–45 | 48/0 | 2.45/2.5 | 0.8/4.25 | routine | 0/0/0/0 |
| dungeon:1:barnacle-warden | Barnacle Warden | 4/4 | 63 | 148/0 | 48–66 | 64/0 | 2.45/2.5 | 0.8/4 | challenge | 18/2/5/0 |
| dungeon:1:cove-sentry | Cove Sentry | 3/3 | 62 | 97/0 | 29–39 | 8/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:1:bell-wraith | Bell Wraith | 6/6 | 79 | 110/18 | 52–70 | 10/47 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/3 |
| dungeon:1:wreck-diver | Wreck Diver | 5/5 | 73 | 105/0 | 39–53 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:1:drowned-bailiff | Drowned Bailiff | 7/7 | 82 | 165/0 | 56–76 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:1:wreck-siren | Wreck Siren | 8/8 | 91 | 92/24 | 72–97 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:1:anchor-crab | Anchor Crab | 8/8 | 89 | 165/0 | 59–80 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:1:keelbreaker | Keelbreaker Leviathan | 8/8 | 89 | 188/0 | 81–110 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| dungeon:2:b202 | Bog Leech | 2/2 | 52 | 94/0 | 22–29 | 5/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:2:b205 | Fen Toad | 2/2 | 48 | 145/0 | 35–46 | 13/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/0 |
| dungeon:2:b201 | Marsh Goblin | 2/2 | 52 | 94/0 | 22–29 | 5/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:2:l09 | Giant Leech | 3/3 | 58 | 149/0 | 45–62 | 20/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/1 |
| dungeon:2:d21 | Sluice Stalker | 3/3 | 62 | 97/0 | 29–39 | 8/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:2:d22 | Reed Hexer | 4/4 | 65 | 83/24 | 58–79 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/3 |
| dungeon:2:sluice-maw | Sluice Maw | 4/4 | 63 | 169/0 | 66–90 | 26/1 | 2.6/2.6 | 1.1/4.55 | challenge | 4/0/7/17 |
| dungeon:2:reedback-leech | Reedback Leech | 3/3 | 62 | 97/0 | 29–39 | 8/0 | 4.65/0.95 | 0.38/2.4 | challenge | 0/0/0/0 |
| dungeon:2:l08 | Bog Witch | 5/2 | 71 | 87/24 | 61–83 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:2:mire-crocodile | Mire Crocodile | 5/5 | 73 | 105/0 | 39–53 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:2:root-strangler | Root Strangler | 6/6 | 76 | 184/0 | 73–99 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| dungeon:2:weir-hydra | Weir Hydra | 8/8 | 89 | 188/0 | 81–110 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| dungeon:2:flood-eel | Flood Eel | 8/8 | 93 | 110/0 | 46–62 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:2:drowned-colossus | Drowned Colossus | 8/8 | 89 | 165/0 | 59–80 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:3:tomb-beetle | Tomb Beetle | 2/2 | 48 | 127/0 | 25–34 | 32/0 | 2.45/2.5 | 0.8/4.25 | routine | 0/0/1/0 |
| dungeon:3:b302 | Gold Slug | 3/3 | 58 | 149/0 | 45–62 | 20/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/1 |
| dungeon:3:b304 | Hill Wisp | 3/3 | 61 | 98/18 | 37–50 | 8/35 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/3 |
| dungeon:3:d31 | Barrow Soldier | 3/3 | 58 | 130/0 | 34–45 | 48/0 | 2.45/2.5 | 0.8/4.25 | routine | 0/0/0/0 |
| dungeon:3:l16 | Skeleton Archer | 3/3 | 61 | 96/0 | 35–47 | 9/1 | 3/1.5 | 0.75/3.25 | routine | 0/0/0/0 |
| dungeon:3:d32 | Grave Tender | 4/4 | 65 | 75/24 | 52–70 | 5/29 | 2/2.1 | 0.94/3.85 | routine | 0/0/0/0 |
| dungeon:3:barrow-champion | Barrow Champion | 5/5 | 69 | 157/0 | 51–69 | 64/0 | 2.45/2.5 | 0.8/4 | challenge | 0/0/1/0 |
| dungeon:3:great-cairn-hound | Great Cairn Hound | 5/5 | 73 | 105/0 | 39–53 | 10/0 | 4.65/0.95 | 0.38/2.4 | challenge | 0/0/0/0 |
| dungeon:3:oathbound-knight | Oathbound Knight | 6/6 | 76 | 162/0 | 53–72 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:3:cairn-hound | Cairn Hound | 5/5 | 73 | 105/0 | 39–53 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:3:l15 | Lich | 6/6 | 78 | 90/24 | 64–87 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:3:funeral-bellringer | Funeral Bellringer | 8/8 | 91 | 92/24 | 72–97 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:3:marrow-stalker | Marrow Stalker | 8/8 | 93 | 110/0 | 46–62 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:3:ossuary-giant | Ossuary Giant | 8/8 | 89 | 188/0 | 81–110 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| dungeon:4:burrow-bat | Burrow Bat | 3/2 | 55 | 66/0 | 20–28 | 3/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| dungeon:4:d41 | Root Crawler | 3/1 | 62 | 97/0 | 29–39 | 8/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:4:b403 | Grey Wolf | 4/4 | 67 | 101/0 | 39–53 | 8/0 | 5/0.8 | 0.36/2.18 | routine | 0/0/0/0 |
| dungeon:4:b404 | Lantern Ghost | 4/4 | 65 | 74/18 | 57–77 | 4/19 | 2.05/2.2 | 1.04/4.1 | routine | 0/0/0/1 |
| dungeon:4:l10 | Giant Spider | 4/4 | 63 | 152/0 | 59–80 | 26/1 | 2.6/2.6 | 1.1/4.8 | routine | 0/0/0/1 |
| dungeon:4:d42 | Silk Widow | 4/4 | 63 | 133/0 | 43–59 | 64/0 | 2.45/2.5 | 0.8/4.25 | routine | 0/0/0/0 |
| dungeon:4:silk-weaver | Silk Weaver | 5/5 | 71 | 87/24 | 61–83 | 5/29 | 2/2.1 | 0.94/3.6 | challenge | 0/0/0/0 |
| dungeon:4:hedge-stalker | Hedge Stalker | 6/6 | 80 | 274/0 | 45–61 | 14/0 | 4.9/0.9 | 0.45/2.27 | challenge | 0/0/0/30 |
| dungeon:4:silk-hunter | Silk Hunter | 6/6 | 80 | 108/0 | 41–56 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:4:blind-burrower | Blind Burrower | 5/5 | 69 | 157/0 | 51–69 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/1/0 |
| dungeon:4:l11 | Spider Broodmother | 6/6 | 73 | 74/0 | 29–39 | 4/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| dungeon:4:hollowback | Hollowback Centipede | 8/8 | 89 | 165/0 | 59–80 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:4:spore-shepherd | Spore Shepherd | 8/8 | 91 | 92/24 | 72–97 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:4:root-dragon | Root Dragon | 8/8 | 89 | 188/0 | 81–110 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| dungeon:5:b502 | Ember Moth | 4/2 | 60 | 68/0 | 26–36 | 4/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| dungeon:5:cinder-mouse | Cinder Mouse | 4/1 | 60 | 68/0 | 26–36 | 4/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| dungeon:5:b503 | Brass Beetle | 4/3 | 63 | 141/0 | 41–55 | 84/0 | 2.2/1.9 | 0.82/3.95 | routine | 0/0/0/0 |
| dungeon:5:d51 | Furnace Hound | 5/4 | 73 | 105/0 | 39–53 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:5:b504 | Cinder Spider | 5/5 | 73 | 105/0 | 39–53 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:5:rivet-thrower | Rivet Thrower | 5/4 | 73 | 105/0 | 39–53 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:5:vent-custodian | Vent Custodian | 6/6 | 78 | 90/24 | 64–87 | 5/29 | 2/2.1 | 0.94/3.6 | challenge | 0/0/0/0 |
| dungeon:5:dross-breaker | Dross Breaker | 7/7 | 82 | 188/0 | 77–104 | 26/1 | 2.6/2.6 | 1.1/4.55 | challenge | 0/0/0/0 |
| dungeon:5:bellows-drake | Bellows Drake | 6/5 | 78 | 90/24 | 64–87 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:5:d52 | Slag Binder | 6/5 | 78 | 90/24 | 64–87 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:5:iron-ram | Iron Ram | 6/6 | 76 | 162/0 | 53–72 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:5:iron-mantis | Iron Mantis | 8/8 | 93 | 110/0 | 46–62 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:5:crucible-tender | Crucible Tender | 8/8 | 91 | 92/24 | 72–97 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:5:walking-furnace | Walking Furnace | 8/8 | 89 | 188/0 | 81–110 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| dungeon:6:quartz-beetle | Quartz Beetle | 5/2 | 69 | 157/0 | 51–69 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/1/0 |
| dungeon:6:cave-moth | Cave Moth | 5/1 | 66 | 72/0 | 28–37 | 4/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| dungeon:6:d61 | Shardling | 5/2 | 69 | 157/0 | 51–69 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/1/0 |
| dungeon:6:b602 | Violet Shade | 6/4 | 79 | 110/18 | 52–70 | 10/47 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/3 |
| dungeon:6:b601 | Cave Ghoul | 6/3 | 80 | 108/0 | 41–56 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:6:chime-bat | Chime Bat | 6/4 | 73 | 74/0 | 29–39 | 4/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| dungeon:6:b603 | Deep Shade | 6/6 | 79 | 110/18 | 52–70 | 10/47 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/0 |
| dungeon:6:d62 | Crystal Seer | 6/6 | 78 | 90/24 | 64–87 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:6:b604 | Barrow Golem | 6/6 | 76 | 184/0 | 73–99 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| dungeon:6:prism-weaver | Prism Weaver | 8/8 | 91 | 92/24 | 72–97 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:6:echo-hunter | Echo Hunter | 8/8 | 93 | 110/0 | 46–62 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:6:geode-wyrm | Geode Wyrm | 8/8 | 89 | 188/0 | 81–110 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| dungeon:7:b702 | Ice Wisp | 6/2 | 79 | 110/18 | 52–70 | 10/47 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/3 |
| dungeon:7:snow-rat | Snow Rat | 6/1 | 73 | 74/0 | 29–39 | 4/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| dungeon:7:l21 | Winter Wolf | 6/2 | 80 | 108/0 | 41–56 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:7:b704 | Snow Ghost | 6/3 | 78 | 90/24 | 64–87 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:7:d71 | Rime Wolf | 6/4 | 80 | 108/0 | 41–56 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:7:d72 | Icebound Guard | 6/4 | 76 | 162/0 | 53–72 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:7:l23 | Yeti | 7/7 | 82 | 188/0 | 77–104 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
| dungeon:7:shelf-stalker | Shelf Stalker | 7/7 | 86 | 110/0 | 43–59 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:7:l12 | Frost Giant | 7/7 | 84 | 317/0 | 82–111 | 26/0 | 2.5/2.7 | 1.2/4.25 | challenge | 0/0/0/8 |
| dungeon:7:glacier-seer | Glacier Seer | 8/8 | 93 | 359/16 | 68–91 | 11/26 | 2/1.85 | 0.97/3.37 | challenge | 0/0/1/37 |
| dungeon:7:whiteout-stalker | Whiteout Stalker | 8/8 | 93 | 110/0 | 46–62 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:7:rime-mammoth | Rime Mammoth | 8/8 | 86 | 76/0 | 32–44 | 4/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| dungeon:8:paper-moth | Paper Moth | 7/2 | 84 | 92/24 | 68–92 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:8:bookworm | Bookworm | 7/1 | 79 | 76/0 | 31–41 | 4/0 | 3.35/2.15 | 0.55/2.9 | routine | 0/0/0/0 |
| dungeon:8:d82 | Ink Familiar | 7/2 | 85 | 112/18 | 55–75 | 10/47 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/0 |
| dungeon:8:d81 | Index Automaton | 7/4 | 82 | 165/0 | 56–76 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:8:l29 | Ink Hound | 7/3 | 86 | 110/0 | 43–59 | 10/0 | 4.65/0.95 | 0.38/2.4 | routine | 0/0/0/0 |
| dungeon:8:l31 | Archivist Guard | 7/4 | 82 | 165/0 | 56–76 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:8:redactor | Redactor | 7/7 | 84 | 92/24 | 68–92 | 5/29 | 2/2.1 | 0.94/3.6 | routine | 0/0/0/0 |
| dungeon:8:l30 | Cloaked Archivist | 7/7 | 85 | 228/18 | 65–87 | 8/38 | 2.3/2 | 1/3.77 | challenge | 0/0/0/60 |
| dungeon:8:b804 | Tome Golem | 8/8 | 93 | 451/0 | 73–99 | 46/4 | 2.25/2.6 | 1.2/4.25 | challenge | 1/0/1/49 |
| dungeon:8:registry-automaton | Registry Automaton | 8/8 | 89 | 165/0 | 59–80 | 64/0 | 2.45/2.5 | 0.8/4 | challenge | 0/0/0/0 |
| dungeon:8:charter-wraith | Charter Wraith | 8/8 | 92 | 112/18 | 58–79 | 10/47 | 2.65/1.4 | 0.75/3.1 | routine | 0/0/0/0 |
| dungeon:8:brass-bailiff | Brass Bailiff | 8/8 | 89 | 165/0 | 59–80 | 64/0 | 2.45/2.5 | 0.8/4 | routine | 0/0/0/0 |
| dungeon:8:iron-librarian | Iron Librarian | 8/8 | 89 | 188/0 | 81–110 | 26/1 | 2.6/2.6 | 1.1/4.55 | routine | 0/0/0/0 |
