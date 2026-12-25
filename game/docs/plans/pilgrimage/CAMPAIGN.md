# Pilgrimage campaign adaptation

[Integrated plan and release hold](../2026-12-22-pilgrimage-release.md)

**Complex · local implementation in progress · one future release.** A saved win, a reported result and a private conversation give different people different knowledge. Confusing them can expose a confidence across slots, replay a payment or strand a returning player. This plan proposes the campaign rules and migration for the combined release. Nothing here has shipped.

## 1. Account for every scene

Use [the manuscript index](../../pilgrimage/README.md) and its continuity volume as authority. Keep a private adaptation register keyed by volume, scene, beat and variant. Include every direction, selectable line, interruption, repeat, fallback, performance cue and written page. Distinguish player choices, spoken responses, physical actions and editorial instructions. For each record identify the speaker and audience, live trigger, prerequisites, changes on completion, next control, possible interruptions, return line, evidence and owner. Cross-references point to the same encounter. Reconcile counts and play each variant before sign-off. Keep scripts, answers, images and identifying test evidence out of public summaries.

| Owner | Scope and handoff |
| --- | --- |
| Campaign | M-01–24, L1–5 and P-SQL, R1–4, V-00 and every town entry. Own narrative state, teaching, town speech, personal journal, chapter cues, legacy conversion and closing presentations. |
| [Competition](TOURNAMENTS.md) | P0–9, entrants, calendar eligibility, fights, witnessed combat facts, awards and exhibitions. Supply authoritative public results, reminder dates and actor availability. |
| [Expeditions](EXPEDITIONS.md) | D in full, discovery conditions, household Unusual Findings, world objects and physical rewards. Receive authorized milestone events. Return only knowledge appropriate to the current reader. |

Assign one integrator for shared edits to `game.js`, save normalization, scene registration and package ordering. Each owner supplies its own data, rules, handlers and fixtures. Agree event fields, permission checks, reward keys and refusal reasons before connecting scenes. Milestones below are integration checkpoints within one release.

## 2. Replace the old route completely

At `71685cb6`, [game.js](../../../src/game.js) coordinates separate guide, sponsorship, examiner, rank, paid bracket, archive and champion flows. [TaskTracking.regional](../../../src/task_tracking.js) still derives destinations from old victories. Replace those reads and writers together. Remove old campaign startup, compulsory correspondence, work counters, separate trials, extra challenges, competing boards, obsolete ending routes and any return-home objective. Keep old data readable only for conversion and history. Preserve independently used combat calculations, educational exams, services, professions, contracts and field play.

Audit prologue, first-day, guide and automatic contact callbacks, dialogue dispatch, `quests.js`, `town_dialogue.js`, `dojo.js`, legacy archive modules, actor spawns, collision and interaction targets. Trace menu manifests, session and character summaries, tutorial locks, HUD, map, signs, travel prompts, objective pins, help, journal, ledger, accessibility text and saved navigation. Remove stale actions, aliases and dead targets. Use Monastery, Practice, Circle, Official meeting, Exhibition, Marks, Grand Champion, Road book and Unusual Findings consistently. Reopen obsolete links at the nearest valid page. No Recall, repeat episode selector or second progression path.

## 3. Own state and convert existing saves

Extend [CharacterWorlds](../../../src/character_worlds.js) explicitly. Key personal records by world and character UID across three worlds of five slots. Keep beat cursors, introductions, disclosures, correspondence, practice drafts, relationships, job routes and journal entries personal. Only the designated main enters the campaign. The world holds its calendar, shared physical changes, attributable public reports and household claims. Switching slots changes the reader. Deletion never promotes a support or transfers private history.

For each transition revalidate the current world, owner, revision, speaker, context and unanswered beat. Use [WorldTransaction](../../../src/world_transaction.js) to persist a draft containing effects, next beat and unique receipt together before presenting success. Reject stale inputs and repeated clicks. Failed storage leaves the action retryable. Resume unanswered dialogue or the pending physical action after interruption. Reading, closing, reopening and rendering cannot settle rewards.

**Proposed migration rules**

- Keep the existing storage boundary, progression era, identity, location, equipment, learning, homes, jobs and independent exploration. Preserve a recoverable pre-conversion snapshot. Version conversion per world and owner, including inactive slots. Never rerun the roster reset. Leave earlier archived saves intact.
- Carry verified intro control visits, naming, origin and compatible drafts to matching steps. Resume an interrupted arrival at its earliest unresolved equivalent. Use M-05’s alternate entry for established characters, available voluntarily without relocation. A previous practice pass protects payment. Only a fresh assigned L2 success triggers the new event.
- Archive ranks, marks, bracket rounds, master wins, titles and earlier decisions with their actual provenance. Preserve available dates without translating wall time into a fictional world date. The old contests have different conditions. Require new official wins for new marks and title. Never infer a witness, disclosure, friendship, new discovery or branch. Explain retained achievements and the new entry point once.
- For a validated active paid `djb`, archive rounds and close the draw. Refund its owner once using the proven entry cost, historically 25 for region 1 and 15 times the region number elsewhere. Validate the source version, region, seats, rounds and outstanding status. Never refund settled or lost brackets. Preserve ambiguous records for recovery without inventing a debit. Retain world `djp` purse and prize flags, equivalent claim keys, existing items and first-practice receipts. An earned result can advance even when an equivalent reward was already paid.
- Preserve accepted, worked and claimed local jobs. Resume from phase, using neutral acknowledgement when the successful route is unknown. Retire incompatible guidance while keeping unrelated tracking. Compare before and after twice, including failed writes, stale sessions, slot reuse and world deletion.

## 4. Teach through play

Adapt M-01–05 through `prologue.js`, `scene_ship.js`, `first_day.js` and registered menus. Preserve identity and class variants, actual movement, ordered visits to Map, Bag, Character and Ledger, deck interaction, L1, landing and the alternative entry. Show the manuscript’s four rows beside the editor. Examples fill the draft. The player presses Run. Grade actual SQL, show returned rows in order and offer specific corrections without losing input.

L2 requires the demonstration, row and heading choices and independent attempt. On the main’s first assigned L2 success, record ordinary feedback once, then stage M-06 with P-SQL exactly once. Persist the transition before playback and distinguish pending action from completed action. Reopen the remembered text and result safely without rerunning the event. M-07 has two separately resumable physical inputs without another grade or reward. Keep invitation, consent, acceptance and actual entry distinct. Deferral leaves a reachable return conversation. Supports use the ordinary teaching copy and L3.

Offer L3, technique practice with real skill requirements and the optional guided outing independently. Retain earned equipment, victories and activities on exit. Recheck bag state, available work and destinations on return. Never sell automatically. Remove guide locks on progression. Adapt all eight L4 Circles with three introductions each, worked examples, independent exercises, earlier examples available locally, disposable tables, specific retries and L5 resume, restart or postpone. Preserve specialist drills, accessible controls, keyboard focus and late help.

## 5. Connect public awards to personal arcs

After M-07 acceptance expose P0. Registration remains explicit. P1–7 awards immediately open eligibility for the next meeting and enqueue M-09–15 respectively. P8 requires seven marks. Competition settles the verified title. In that same save Campaign records a durable title event, unlocks M-19 and M-20 independently and passes the event to Expeditions. Expeditions records its pending observation for quiet delivery even if the personal visit is deferred. Finish an interrupted public award before other greetings. No optional encounter, loss, religion, profession, lesson beyond the opening, expedition or personal visit gates entry.

Handle M-08 and M-16 encounter windows, alternate first meetings, independent progress, early and qualified M-17 variants, M-18 delivery and the appropriate M-19 return. Track delivered, opened, answered and received separately. Offer one reply until M-20 starts. A sealed letter supplies no knowledge. Missing a visit must leave a credible introduction and a route to earlier facts.

Use the shared played calendar. Read competition’s active draw and next eligible full date, including daylight openings on days 2, 5 and 8, settlement after a long pause and year rollover. A reminder reserves nothing. Another slot can advance the date through play or sleep. Offline time cannot. Dialogue never expires or consumes a meeting.

## 6. Make recognition credible

Show a distinctive contemplative religion in which SQL governs reality. Use scripture, reverence, disagreement, prayer, study, hospitality, accounts, repairs and physical discipline in daily encounters. Make robes and shaven heads legible through the [character art register](../../character-assets/README.md) and reviewed fittings. Respect private observance and refusal. Belief never affects instruction, results or access.

Inventory every speaking NPC, including unnamed workers, roving contacts, vendors, instructors, spectators, substitutes, service greetings, idle remarks and procedural alternatives. Map every casual line to a V scene, another volume or a reviewed ordinary fallback. Check first and repeat visits, paired availability, seasons, weather, dates, role and reputation. Keep services reachable during absences. Adapt all eight jobs and both routes each through [TownQuests](../../../src/town_quests.js), preserving supplies, odds, SQL handling, failure, route switching and one claim.

Record each relevant observed action with actor, observer, event, world date and source. Only a present witness can describe a precise action. A public report permits its stated facts. Most monastery residents recognize a named visitor through the outer introduction. A private link stays with its authorized recipient. Anonymous visitors can disclose to one teacher or continue entirely through sealed accounts. Only some townsfolk hear imperfect accounts. Hearsay alone never identifies the listener. Choose one fitting greeting per visit. Missing evidence selects ordinary speech.

## 7. Return and continue indefinitely

Use `menu_journal.js`, `menu_ledger.js`, `menu_guidance.js` and task tracking for first-person entries in the acting character’s voice. R3 keeps **Next meeting** and **People I meant to see** independent. Track either without losing the other. Date one slip per award, mark read on opening and upgrade the same entry after a visit. Offer prior facts in order before dependent replies. Distinguish report, memory and personal response. Historical reading cannot change delivered mail, relationships, rewards or outcomes. Keep the household roll separate.

M-20–21 supply a private recap, reviewable evidence, both demonstrations, consequence previews, Back, indefinite deferral and explicit confirmation. Save branch A or B once. Resume the selected M-22/23 sequence at the first unread beat. Change shared scenery only at the scripted handoff. Require the follow-up encounter before M-24 and branch-specific R4 reactions. Keep independent R4 cues available on their own conditions. Keep the title, travel, lessons, relationships, exhibitions, work and discoveries playable indefinitely in every state.

A replacement main earns a personal title independently. Preserve the household’s settled scenery. Present incompatible earlier scenes as clearly dated historical retellings with personal progress only. Never rewrite the shared outcome or duplicate household effects.

## 8. Acceptance before integration closes

- Earn a direct route with every starting class. Exercise wrong SQL, skip, late return, repeated practice and interruption on either side of each one-time event. Compare the complete optional route.
- Visit in reverse order, miss several meetings, lose, resume across winter, switch slots mid-letter and finish with no private disclosures. Check all personal variants, NPC coverage, both job routes, refunds and absence of retired prompts.
- Reopen each branch before and after confirmation, change slots during handoffs, defer for years and create a replacement main. Verify dates, scenery, journal, access and rewards across all fifteen slots.
- Require full save and progression review under the [workflow](../../05_CODING_WORKFLOW.md), earned journeys, actual browser controls and opened 390×720 and 844×390 phone and 1280×800 desktop captures. Update gameplay, architecture, story coverage, continuity and dated decisions with the future implementation. Record limitations and release evidence only after verification.
