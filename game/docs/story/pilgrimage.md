# Pilgrimage progression and dialogue

[Quest creation guide](../guides/quests.md) · Start with the existing example before extending this system.

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#pilgrimage-and-dialogue) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Keep personal progress with the main character and discoveries with the household. The [story bible](../STORY_BIBLE.md) owns continuity. See [arrival](arrival.md) for the crossing and [monasteries](dojos.md) for official entry.

**Code**  [pilgrimage_state.js](../../src/pilgrimage_state.js) · [pilgrimage_campaign.js](../../src/pilgrimage_campaign.js) · [pilgrimage_performance.js](../../src/story/pilgrimage_performance.js) · [pilgrimage_stage.js](../../src/story/pilgrimage_stage.js) · [pilgrimage_cinema.js](../../src/story/pilgrimage_cinema.js)

**Checks**  [pilgrimage.test.cjs](../../qa/rules/pilgrimage.test.cjs) · [first-strike.test.cjs](../../qa/rules/first-strike.test.cjs) · [dialogue.cjs](../../qa/journey/dialogue.cjs) · [town-work-scene.cjs](../../qa/journey/town-work-scene.cjs)

## Marks and discoveries

A main character can follow the scheduled outdoor competition while household members explore, study and contribute discoveries. The **Quests** menu combines Active and Completed work with the symbol tab, **Unusual Findings**, and earned Discoveries. The symbol is also a faint watermark on the paper. Household proofs alone add dark strokes. The first owner's note, personal writings and signed household observations are readable below the paper. Discoveries lists only maps you own and marks you earned. A displayed trophy offers travel from home to a safe approach outside its dungeon. See [competition entry](../story/dojos.md) for the schedule and [the story guide](../STORY_BIBLE.md) for continuity.

### Optional town work

Active includes the opening guidance, ongoing pilgrimage and accepted tasks. Unaccepted offers stay with their givers. Open an active town job, resident errand, Reid lesson or selected SQL lesson and choose **Cancel quest**. Confirm to clear its progress and matching pin. Speak to the giver or choose the lesson again to restart. Daily offers can change. Canceling unpaid work never removes a completed receipt, grants another reward, takes away earned items or erases study history. Story objectives and commitments such as charter returns can be untracked.

In the town work scenes, each town offers two ways to help. After a query runs, the result shows what happened at the work site. A correct query can still fail the skill roll. Try either route again after a failed attempt. Success lets you report back and collect the payment once. Leaving early or correcting SQL syntax shows no outcome. Reduced effects or reduced motion shows the final scene immediately.

A copied noticeboard entry and a firsthand account have separate text in Unusual Findings. Both remain readable after a reload, with their recorded authors and sources.

**Field observations.** A brief close-up shows a new observation as it is recorded. Copies show the marks on the copy. A firsthand observation shows its own subject. The close-up leaves the controls available and disappears on its own. Reduced effects and the device’s reduced motion setting show the finished image. Revisiting a saved page keeps the usual journal view.

- **Story continuity.** The [story guide](../STORY_BIBLE.md) links the current script, cast, knowledge boundaries and the distinction between personal progress and household discoveries.

**Optional town work.** Each character owns the quest receipt. An absent receipt allows an offer. Completing the skilled act makes the job payable, and collection closes the receipt. The [town work check](../../qa/journey/shore.cjs) verifies both stages across reloads. For older sponsorship and story fields Current competition progress follows the [Pilgrimage rules](../story/pilgrimage.md).

## Dialogue

Use [the dialogue and scripted scenes guide](../guides/dialogue.md) for the Tallyport walk choice and M-07 reading example, companion checks and independent review.

In conversations, read your character’s scripted reply with the other speaker’s line. Tap the passage or its down arrow to read on. You can tap in the same spot to read the next passage. A quick second tap there cannot pick a newly displayed answer. When there’s more text below, read to the bottom first. On a keyboard, use Enter or Space on the reading control. Choose a reply when you have a decision to make. The other character responds without repeating your selection. Optional questions, actions and SQL exercises have their own controls. **Skip the crossing** and **Return later** sit to the side and keep a touch target at least 44 pixels high. Players can cancel a skip and keep their draft query. A choice that needs confirmation still has a separate screen with a way back.

Keep saved cursors stable or migrate retired ones to the next relevant turn. Present fixed speech in the reading panel. Bind the reading control to the turn that drew it. A reading gesture must never submit a newly displayed choice. Keep service offers, consent, lesson controls and actions explicit. Preserve the intermediate save positions when a lesson question and its answer are read together. The campaign builds each response from the current prompt, an optional choice and any consecutive player lines. A saved choice or player line can start the same process. On input, check the scene, cursor and revision again. Resolve the response ID against the saved scene and apply all its steps in one draft. Commit once through the usual transaction. Stop at actions, lessons, observations, exits and confirmations. The panel keeps the original option indices when moving secondary controls into the heading.

Integration evidence covers the [verified release](../RELEASE_HISTORY.md#pilgrimage). `PilgrimageState` validates the world index, character identity, domain versions and matching award records. `PilgrimagePlay` adapts authored actions to game controls. `WorldTransaction` stages related changes together and installs them only after device storage accepts the account. The existing device history captures pre-update bytes. Field actions use the existing farm transaction and restore household discoveries if the action fails. Trophy geometry derives from the saved support address and the current floor plan.

## First strike and staging

In a staged conversation, the action plays alongside the dialogue. **Skip motion** shows the end of the movement. It leaves the current line and choices in place. Skipping the crossing is a separate decision. Reduced motion shows the settled view. Odalys demonstrates how to vary the force of a push. After the first assignment, choose **Push the dummy**. The next twenty seconds play without further input. Your hand writes SQL on its own. The statement appears line by line above the practice mat. The dummy bursts apart. Skip motion goes straight to Odalys. When you wake up, choose **Read the query** to inspect the whole statement. **Continue conversation** works even with the query open. Returning to the lesson keeps your answer open and does not repeat the strike or the reward.

The broken dummy remains beside a working practice target in the Tallyport monastery. You can still train there.

The performance reads the saved scene and cursor. The opening ship scenes M-01 through M-04 keep the native field visible. The rescue, deck tools and lesson editor keep their own surfaces. [PilgrimagePerformance](../../src/story/pilgrimage_performance.js) samples positions and props for the current view. [PilgrimageStage](../../src/story/pilgrimage_stage.js) renders them over a paused field with a disposable clock. Only a successful incident commit can start the impact. The push saves the waking conversation in one transaction. Earlier intermediate positions remain valid. [First strike](../../src/story/pilgrimage_cinema.js) samples the cast, camera, room and inscriptions from elapsed time for twenty seconds. The stage pauses on a hidden tab. Its only input during playback is Skip motion. Return, reload and reduced motion show the saved result. Neither a repaint nor a timer can write a save.

[Sound](../../src/audio/audio.js) gates a temporary mono effect on the displayed action. The ordinary room falls silent after two seconds. At twelve seconds even the inscription stops. Release and impact wait for the thirteen and fourteen second frames. Stop the effect and restore the room on exit. Respect effects volume, reduced motion and unavailable audio contexts. The sound uses the existing audio system. The [painted props](../03_ART_STYLE.md#people) ship with the offline package. The optional reference shows the same SQL that the performance wraps on word boundaries. At the waking line, route **Continue conversation** through the saved reading response. The button stays outside the scrolling query.

The field draws a broken practice dummy beside the replacement on its original mat. Require the main character’s own first-lesson record in the current world. Keep the prop out of interaction, targeting and collision. The lesson does not modify the town map. Close a live Odalys service contact before showing the story and recheck its owner and reach. Leave genuine invalidation warnings intact.

At the pier, [Tamsin offers a walk](arrival.md#walking-ashore-with-tamsin). Reading cannot pick a route. Save `choice:walk` once and commit the handoff only after Tamsin’s answer. M-05 ends an open walk. On a skipped crossing the 25 gold arrival allowance counts as the first lesson payment. The gull reward stays with the hunt.

M-06 saves the strike before playback. M-07 requires a fresh, assisted order-date query before the player can tip and stop the straw block. A saved assisted draft survives reopening. Finishing M-07 starts **The Pilgrimage** and immediately offers optional guidance from Tamsin in the practice room. The tournament board still checks the entrant, registration window and earned marks.

When retiring a line, test an interrupted save on both sides of the change. `PilgrimageCampaign.normalize` restores an earlier landing question at the walk choice, skips retired correspondence replies to the question about control and restores an unfinished invitation at the last tournament explanation. A completed M-07 starts the course even on a previously deferred save. Earlier anonymous mark visits continue at the reading. Teacher recognition belongs to the entrant alone. Keep the title, private visits, later letter replies and the final ring decision independent of this migration.

## SQL assignments

Use the [Northline question](../systems/sql-mastery.md) for each Circle assignment. Keep the task ID, **Try** text and example in the [lesson script](../pilgrimage/LESSONS.md) and [campaign text](../../src/pilgrimage_campaign_text.js) in sync with the [playable lesson](../../src/pilgrimage_campaign_lessons.js). The [campaign checks](../../qa/rules/pilgrimage.test.cjs) compare all eight prompts and examples. Preserve the teachers’ explanations and the player’s saved draft when editing the request. If the rows match but the assignment requires a different technique, identify that technique after submission. Keep the worked example optional.

## Decision log

- 2027-01-01. Use Monastery for the public venue and keep the existing building and lesson identifiers.

- 2027-01-01. Start The Pilgrimage on M-07 completion after the controlled push. Keep later tournaments optional and restore old saves without repeating the first strike or paying twice.

- 2026-12-31. Keep Circle assignments aligned with the [plain English SQL requests](../systems/sql-mastery.md#writing-a-sql-question). The teacher’s worked example and retry advice remain separate from the assigned question.

- 2026-12-31. Keep accepted work and personal writings in one Quests menu, reserve Discoveries for earned maps and marks, and allow confirmed restarts of optional jobs before payout.

- 2026-12-29. Match the eight Circle assignments to the business reports learners see in the editor. Keep story instructions separate from the SQL request.

- 2026-12-27. Keep the landing reply and walk invitation independent and retain M-05’s branch on deck practice.

- 2026-12-27. Connect playable scene work to the independent dialogue review.

- 2026-12-27. Connect the existing rules to the quest creation example and checks.

- 2026-12-27. Review fixed speech, choice confirmation and the presentation clock against the same saved cursor. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
