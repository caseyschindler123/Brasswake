# Shared dialogue format

Shipped on `d3018325`. Public Chromium checked the approved portrait, speaker, scroll cue, touch replies and dismissal. [Eightfold release record](../RELEASE_HISTORY.md#eightfold-first-play-and-release-verification)

## Scope and checks

This change is complex because spoken exchanges cross the world, introduction, encounter, activity, and story renderers. Their input and dismissal rules affect progression, save restoration, and rewards. Confirm that every speaker uses the shared heading, portrait treatment, passage layout, and reply behavior. Preserve the authored order, speaker identity, optional and returning branches, keyboard and touch controls, and the existing story and reward gates.

| Entry points | Source at intake | Treatment |
|---|---|---|
| Fresh arrival, resume aboard, skip, guided Tamsin, and deck demonstration | `game.js` ship renderer, guided dialogue, and lesson callbacks | Intro owner uses the shared presentation for speech. Rescue, movement and the SQL demonstration keep their controls. |
| Odalys on initial arrival, free exploration, returning visits, and lesson completion | `game.js` Odalys dispatch, guided lesson, and help | Venue owner owns these entry points, the shared renderer, portrait resolution, and overflow controls. |
| All eight towns, Circle greetings, Still Hand conversations, local quests, quest retries, and reward hand-ins | `game.js` town dispatch and quest lifecycle, `town_dialogue.js`, `town_quests.js` | Keep regular exchanges in the common conversation. Identify speaker replies embedded in a quest result while preserving the grade, payout, and task controls. |
| Eight dojos, specialist approaches, ranked and practice outcomes, Travelers, and rivals | `game.js` world and dojo dispatch, `dojo.js`, `learning.js` | Use the common conversation for spoken encounters and assistance. Bout readiness, combat choices and study instructions keep their existing function. |
| Eight Examiners, sponsorship and deferral, return visits, and Council requirements | `game.js` sponsorship dispatch and Examiner encounter, `town_dialogue.js` | Apply the shared format to speech. Keep threat information, disabled states, and combat entry in the encounter. |
| Public shops, taverns, peddlers, healers, stables, casino staff, guild stock, and stallholders | `game.js` `shopSheet` and related dispatch | Present speaker greetings consistently and preserve prices, quantities, transactions, and Chat. Activity headings remain functional. |
| Bark and repeat contact, local tasks, wilderness camps, enemies, and dungeon encounters | `game.js` folk and encounter dispatch, `scene_living.js` | Name the speaker when there is an exchange. Environmental narration, combat cues and opponent statistics keep their own controls. |
| Bank, farm and estate help, ferries, charter captions, Reedbank, and Reid's four outdoor lessons | `game.js` bank, farm, ferry and lesson paths, `farm_screen.js`, `boat_charters.js`, `reid_lessons.js` | Keep accounting, planting, navigation, and resource feedback in their activity panels. Route genuine voice and replies through the shared format wherever they appear. |
| Story narration, speaker passages, replies, and restore | `game.js` story card dispatch, `ilva_story.js`, `ilva_text.js` | Keep backgrounds, narration, choice order and callbacks. Apply the shared presentation to speech. Verify the protected sequences using state-only evidence. |

The world route already centralizes `SH.npc`, `SH.folk`, `SH.venuefolk`, `SH.master`, `SH.rival`, sponsorship, `townQuestDialogue`, `ferryOffer`, and Reid contact and landing in `dlg`. The dedicated speech producers use the same `conversationMarkup` helper in `shopSheet`, `specialistMenu`, `bossCard`, `runTownWork`, and `storyDraw`. The world supplies the identity for each of these producers.

All sixteen regional job paths carry the same result structure in both branches. A narration paragraph describes the physical result, then a quoted reply belongs to the worker. Keep those two paragraphs in order and leave SQL grading, chances, and the claim phase with the quest. Examiner introductions can alternate narration and speech, and some are entirely narration. Preserve that arrangement. A story card without a speaker remains narration. Journals and letters that are presented as written records keep their reading views.

## Milestones

- Map entry points and reserve shared renderer and intro files with the venue and intro owners.
- Convert the remaining speech-producing renderers. Reuse the common portrait resolver and preserve functional controls and state.
- Integrate the three owners' source revisions. Exercise representative native input across the renderer families and all eight regional data routes, including returning and restored saves.
- Review phone portrait at 390×720, phone landscape at 844×390, and desktop at 1280×800. Check long passages, reply reachability, supplied and absent portraits, keyboard operation, touch and protected state. Record the selected gate and unresolved coverage.
- The release owner verifies the exact integrated candidate. After deployment, update the writing rules and matching style copy, the story coverage register, and the release record with verified behavior and evidence.

## Local evidence

- The eight-town fixtures passed for both work routes, saved quest state, one-time claims, and both sponsorship sources.
- Both protected sequences passed their progression and saved-character assertions with state-only reporting. The native Examiner battle and the three First Circle specialist practices also passed. Use the venue owner's updated portrait fixture for the Odalys hall move when verifying the complete source set.
- Touch opened both the merchant and Examiner panels. Keyboard dismissal passed for the Examiner. Chromium captures were reviewed at 390×720, 844×390, and 1280×800 using emulated sizes. Examiner capture text is masked and the protected story has no captures.
- The scope selector retains the full release gate because the shared runtime and CSS changed.

## Writing rule adopted for this release

Use the same conversation format whenever a character speaks to the player. Show the speaker's name and their approved portrait when available. Keep passages readable and replies reachable with touch and keyboard at common phone and desktop sizes. Preserve the authored distinction between speech and narration. Keep prices, combat choices, task instructions and SQL results in the activity that owns them.
