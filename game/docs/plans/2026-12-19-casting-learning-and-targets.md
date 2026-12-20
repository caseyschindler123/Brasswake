# Casting, first lessons and world targeting

19 December 2026 · Complex · Complete · [verified release](../RELEASE_HISTORY.md#casting-first-lessons-and-world-targeting) on 2026-12-20 UTC

This is a single game release from main `85f22d1e` (published W34 game `f12c5f92`). Keep the isolated work through `816ef512`, including original artwork, phone reviews and corrections. Exclude the performance investigation, murder system, new sprite production and unrelated queue entries. The [learning specification](2026-12-19-sql-assist-and-first-lessons.md) owns the learning and reward details. The [world preview](2026-12-19-world-labels.md) owns camera and NPC rules. This plan replaces their preview-only holds for this batch.

**Risk.** A visual transition must never change who was tapped, consume an extra attempt, erase a draft, leak an answer or pay twice. One graded answer can power attacks across multiple creatures and award XP later. Keep game state authoritative. New visual effects are interruptible and decorative.

## 1. Learning and first day

- [x] Resolve the learning review against the full specification and the actual branch. Inventory all graded surfaces, voluntary and required checks, free lessons, retry paths and restricted exceptions. Prove the costs and advancement rules with independent, assisted, partial and failed results.
- [x] Keep SQL as magic. No character needs or interprets a practice report to perform an action. Marigold introduces Run. Odalys teaches rows, columns and repeats visually before a visible cast, then three free dummy exercises in the real editor. Teach SELECT, FROM, commas, repeats and * in Circle 0. Keep sorting and limits in I and WHERE in II. Leave the longer spar and replay available.
- [x] Confirm the next physical action and named button are obvious from arrival through the gulls, gift, equip, sale, Reid, outdoor lesson and farewell. Keep a short in-world invitation, Watch Odalys first, compact reread and confirmed skip, six identifiable activities, resume, legacy saves and one-time rewards. Maintain grouped Skills.
- [x] Use the same progressive Assist in one writer. Preserve both drafts, caret and scroll, focus the next gap, disclose costs immediately, restore reversibly and retain the maximum tier for the opportunity. A gap cannot spend a turn. Tables and concept help are free. Explain the submitted SQL locally using actual results and useful differences, including errors and partials. Distinguish worked solutions, charge reveals during scored retries and keep completed review free. Check alternate answers and unsupported constructs. Avoid runtime network dependencies.
- [x] Keep the mastery curve and independent evidence gates. For correct required attacks use XP 100/85/70/55% and assisted power 95/90/85%. Keep all five basic attacks, carry tiers through retargets and account for actual effective damage including delayed hits. Apply one final XP rounding. No assisted mastery, bonus or double penalty. Free practice and guided exclusions remain explicit. Ordinary work keeps its costs, caps, reserved goods and base chance. No combat modifier on work.

## 2. Editor and Boost

- [x] Match instruction, clauses, editor, symbols, Assist, Run and keyboard positions across combat, teaching and profession queries. Keep the editor usable at phone cutouts on either side. No unsolicited software keyboard on field tap. Preserve hardware typing, the game keyboard, the compact Run control, grouped symbols, side keys and readable instructions. Check rotation, keyboard open and closed and reduced motion.
- [x] Use the reviewed Scroll prototype as the default. Reveal from a gold center seam, close with gold light on success, ember fade on a settled miss and quiet dismissal on cancel. Retain editing for a free syntax correction. Trigger once per actual entry or exit, never on typing, reflow or ordinary repaint. No stale overlays, click blocking, animation waits or slowed gameplay. Cover all shared editor hosts.
- [x] Keep the compact square SQL control, a single sheen over eligible actions, an accessible armed state, and unmistakable required versus optional prompts. A required check wins. Voluntary independent success earns the available bonus (automatic percentage divided by five, cap 20%). Assisted or failed voluntary attempts preserve normal performance and XP with no bonus. Keep five-basic-attack retry and unused commitments. Verify eligibility and honest effect labels for healing, stealing, hiding, other techniques and work. Reflect actual caps, costs and restrictions without inventing damage for non-damage actions.

## 3. World and targeting

- [x] Keep a configurable 110% starting camera and pinch zoom, player-only tree reveal, pickup glimmers, ordinary doors without titles and quiet dummies. Use W34 art. No added world zoom during lessons.
- [x] Match creature and NPC selection. Light names directly overhead through overlaps, selected emphasis, ring behind feet, circle medallions, distinct friendly, neutral, hostile and boss cues with accessible identity. Show health in context. Keep one-tap target selection, Attack separate, first-gull guidance, automatic combat, drops, fixture access and the same live target under movement. Never attack on a new name tap alone.

## 4. Verification and publication order

1. Integrate changes locally. Audit the entire delta against main. Build the real offline game. Check unit, browser inventory, saves, progression, reward math, actual test selection, CI fixtures and affected player journeys. Inspect 390×720, 844×390, short landscape and desktop with keyboard, HUD, motion and focus. Use Chromium and WebKit. Record physical-device limits and all failures.
2. Only after internal testing, give two independent reviewers a fresh playable build before GitHub testing. The expert tests design, controls, progression and regressions. The beginner receives no code, hints or walkthrough, plays through the UI and reports the goal inferred, intended tap, actual outcome, stumbles and recovery. Capture both accounts, triage findings, fix and retest. Keep a record of unresolved limitations.
3. Update topic owners, character register and decisions. Preserve current GitHub test coverage and gameplay assertions. Seal the exact clean release source with developer evidence. Select only this project, verify the integrated candidate locally and record combined evidence before pushing for full review. Follow exact GitHub verification, handle failures by cause, publish only the verified package through the release workflow, verify deployed identity, offline and gameplay journeys, record release evidence and close this plan.

## Learning review decisions

Both passes from Learning system review were received before release assembly. They identified a disagreement between displayed and charged assistance, references on open retries, and a missing first-lesson cue. The same free-practice policy now drives XP and cost labels. Charge the highest reveal on the outstanding opportunity even if the player changes targets or restores their original draft. Save drafts only where the question itself resumes. A guided gull question lives in the current encounter. A new gull question cannot inherit another gull’s text.

| Play path | Assist | Explain SQL | Settlement |
| --- | --- | --- | --- |
| Marigold exercise, Odalys dummy, ordinary dojo practice and introductory lessons | Free where editable | Actual submitted query, optional worked example after completion | Free rehearsal, no independent mastery credit from assistance |
| Reid teaching bed, bench and guided pier | Free | Submitted work and eligible settled example | Identical success XP at tiers zero and III, no mastery |
| Guided gulls | I–III | Result or loot review | Normal required costs, no Boost or mastery |
| Ordinary required Attack or Spark | I–III | Result or loot review | Independent success gets the available bonus. Assisted success funds five basics at 95/90/85% power. Weight XP by effective damage using 85/70/55%, round once. |
| Optional Attack or Spark | I–III | Same review | Independent success gets the bonus. Failed or assisted attempts keep baseline performance and XP with a five-basic retry. |
| Timed hook, ordinary prompted crop, forage, tame, harvest batch and forge work | I–III for eligible work | Grade review, timed review lasts this session | Required assistance scales eligible XP only. Voluntary assistance gives no bonus. Keep native chance, inputs and caps. |
| Town lessons, ordinary eligible work and dungeon record exercises | Where authored help permits | Free submitted-query explanation. Keep solution closed while scored retry is possible. | Honor paid key restrictions and existing task receipts |
| Contracts, orders, sponsored and inspection items, protected trials, duels, ranked play and scripted demonstrations | Preserve exclusions | Withhold protected solutions. Preserve authored feedback. | No new scoring path |
| Mastery study and other explicit no-help cases | No | Only eligible submission feedback, no protected answer | Preserve exam restrictions |
| Sandbox and activities with their own rules such as cards | No general-purpose reveal | Keep their own result controls | Preserve existing costs |

One question covers armed and required SQL together. The combat bonus is automatic percentage divided by five, capped at 20% on eligible basics. Qualifying work uses the profession's own capped opportunity. Healing, stealing, hiding, recovery, consumables and other techniques keep their native costs and effects without a new prompt or damage bonus. In particular, asking to heal must never spend an armed basic attack. Only eligible actions get the sheen. The first matching field list teaches commas even after skipping the extended spar. The first dummy advertises free Assist and Tamsin explains the cost before the gulls.

## Progress

- The earlier preview includes the first-day route, editor, assistance and reward work, camera changes and W34 NPCs. Previous preview checks are evidence for the surfaces actually tested. They do not certify this integrated release.
- Learning review completed. Local integration includes the first-day, targeting, Boost, saved Assist, animation and result review changes. Both independent gameplay reviews are complete. The [verified release](../RELEASE_HISTORY.md#casting-first-lessons-and-world-targeting) records the protected checks and public verification.

## Independent play and corrections

The two fresh UI-only runs followed local core, browser and visual checks. Each reviewer used a separate save. Neither needed a walkthrough. These were agent playtests on emulated phone viewports, with no claim of a physical iPhone test.

- The beginner used only controller input and screenshots. A Warrior completed the longer match, three dummy exercises, three gulls, equipment, sale and Farming in about 18 minutes. The star example transferred to a new table. The comma cue worked without Assist. The door instruction, empty ship Ledger, unfamiliar field terminology and victory label caused hesitation.
- The game design reviewer rotated a Mage, skipped the optional match, checked wrong answers and draft recovery, changed gull targets, sold the old weapon and finished Farming in about 20 minutes. With Assist I, inserting the first of three columns incorrectly moved the caret to the table. The reviewer reproduced the syntax error, recovered and reached the Hint Key.
- Teach walking through the dojo door. Give the early Ledger useful text and explain independent mastery. Say columns in the template. Preserve the comma cue on teaching retries. Count the outer columns before advancing to the table. Test by tapping each column, punctuation and table button. Only the watered row reports Watered. Keep Continue in view.
- Preview the next paid tier, show the clue when it leaves the SQL unchanged, and scroll the high-contrast explanation into view. Preserve the answer on automatic follow-ups. Show assisted damage and effective eligible XP share in the receipt. The previous text incorrectly described a full grade as full strength. Chromium checks verified each tier over five swings, one query, exact HP and XP, no extra practice, review after the kill and no duplicate award after Take all.
- WebKit captures confirmed readable portrait correction and landscape results. The two players took the Farming branch. Other activities rely on automated coverage. The waypoint can still point across a fence. It is a bearing, not a route planner. Crowded contacts and demonstration pacing merit continued observation.

## Release rehearsal

The first assembly caught two clarity problems. Recover and the other self-directed support actions must never quote a damage price. A counterstrike only carries the XP adjustment on damage it contributes. A solution reveal blocks independent SQL credit. Ordinary skill practice still follows its own rules. The attack details panel separates the full SQL grade from the effective damage percentage.

Late phone timers also stretched the longest speech. Measure the two-character reveal against active elapsed time and restart that clock at the saved position on resume. Keep the original text, tap-to-finish, manual scrolling and reduced motion. The long WebKit passage is a regression case.

GitHub phone Chromium moved a canvas tap on Tamsin at (387, 217) to a click at (384, 224) on Dregan’s name beside the sign. Replaying the recorded geometry reproduced the wrong selection. Use the original canvas gesture for a touch outside a name. The same tap now opens Tamsin, and a fresh touch on the name remains a selection. Keep the full sign, name, overlap and zoom assertions.

The guided pier replay in phone Chromium crossed a school change between the result and Leave the water. The new patch invalidated the underlying inspection and raised a stale warning. Key a named station by its location, water body, boat and station. Recheck live patch offers separately. At the recorded clock boundary the original trusted click, result dismissal, guide stage and Tamsin passage now pass.

The initial local rehearsal used localhost, which intentionally enables the test interface. Hosted assertions caught that configuration. Use the same built bytes on the numeric loopback origin for the release rehearsal. The release checks exposed stale editor feedback, a failed harvest retry after a save error, hidden stair warnings and a clipped caret after rotation. The fixes preserve the pending work object during rollback and keep the caret in the active view. WebKit tests use the same draw operations for both pier images to isolate the effect of the timber. Removing the dry-ground mask still fails the comparison.
