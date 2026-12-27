# Add a quest

[All guides](README.md) · [Optional town work](../story/pilgrimage.md#optional-town-work) · [Dialogue](../story/pilgrimage.md#dialogue) · [Saves](../systems/saves.md) · [SQL mastery](../systems/sql-mastery.md)

## Choose a starting point

For speech, responses and scripted scenes also use [the dialogue checklist](dialogue.md). Include alternate visits, an independent reading and in-game verification.

Choose who owns the result and when the player can earn it again.

- **One job per character in a town.** [TownQuests](../../src/town_quests.js) indexes one job per region and builds SQL data for two routes. Every current region has a job. A second job in one town needs explicit selection by ID throughout the offer, contact, task and claim flow. Appending a row would assign a new region.
- **Daily errands.** Follow `homeErrandOffer` and `acceptResidentErrand` in [game.js](../../src/game.js). Check the day and household resident ID again at acceptance.
- **Main story.** Follow [PilgrimageState](../../src/pilgrimage_state.js) and [PilgrimagePlay](../../src/pilgrimage_play.js). Preserve scene cursors, personal progress and shared discoveries through the [world transaction](../../src/world_transaction.js).

## Worked example

In Tallyport, Wex Carrow offers **Secure the landing stage** at the Harbour Exchange. Pim Underhill supervises the work at the Guildhall. The [NPC](npcs.md) indices in this [town job](../../src/town_quests.js) refer to [FOLK](../../src/quests.js) for region 1.

```js
{id:'landing-stage', giver:2, worker:1, title:'Secure the landing stage', paths:[
  route('brace',['carpentry','smith']),
  route('line',['fishing','fencing','tactics'])
]}
```

1. **Offer.** In [game.js](../../src/game.js), `townQuestOption` picks the right speaker for the phase. [MenuServices](../../src/interface/menu_services.js) binds the offer to the contact, quest ID and phase. `townContact` rechecks the live NPC and distance. Accepting writes `{phase:'accepted'}` to `S.townQuests['landing-stage']`.
2. **Work.** Pim offers a cleat or rope. [TownDialogue](../../src/town_dialogue.js) supplies labels and narration by route order. Match the same order in [jobCopy](../../src/pilgrimage_campaign_towns.js) and verify the [speaker lines](../../src/pilgrimage_campaign_text.js) it selects. The first job starts at voice 98. Its two reports use 138 and 142.
3. **Result.** Both routes ask for `SELECT sample FROM examples ORDER BY sequence`. `runTownWork` checks the acting character, world and phase. A syntax error allows editing. A correct query still needs a skill roll using the strongest listed skill. Failure sets `retried:true` and permits either route. Success records `{phase:'worked',path:'line'}` for the rope and calls `ilvaWork`. The [work scene](../../src/story/town_work_scene.js) illustrates the settled result.
4. **Collect.** [TaskTracking.regional](../../src/story/task_tracking.js) points back to Wex. `townClaim` requires a successful `advance(...,'claim')` before adding 25 gold and saving. The completed receipt retains the route. Renaming a route without migrating old receipts can reopen a paid job because `state` treats an unknown path as available.

## Template

Copy into the brief. Fill in both route rows in display order.

```text
[ ] Quest <stable ID> / title <objective> / owner <character or household> / repeat rule <when>
[ ] Region <r> / giver FOLK[r-1][<i>] at <place> / worker FOLK[r-1][<i>] at <place>
[ ] Route 1 route('<id>', [<skills>]) / label <action> / success and retry <narration, reply, scene>
[ ] Route 2 route('<id>', [<skills>]) / label <action> / success and retry <narration, reply, scene>
[ ] Dialogue <offer, accept, defer, workerMenu, retry, return, done> / jobCopy <voices and paths>
[ ] SQL <form, examples, expected columns and order> / wrong input <query> / skill roll <boundary>
[ ] Journal town.<id> / target {kind:'npc', region:<r>, i:<slot>} / next action per phase <text>
[ ] Receipt <key> / accept → work → claim <guards> / reward <amount, recipient> / old IDs <migration>
[ ] Proof <journey> / interrupted write <recovery> / duplicate claim <unchanged balance>
```

## Verification

Use the local [shore-town-work](../../qa/journey/shore.cjs) journey as a model. It controls the work roll, submits real SQL, switches routes after failure and reloads before and after collection. Extend the [scene checks](../../qa/rules/town-work-scene.test.cjs) for each new route. Inspect [both outcomes](../../qa/journey/town-work-scene.cjs) with motion enabled and reduced at 390×720 and desktop. Add cases for an unknown route, a stale speaker and a second claim. Use [synthetic saves](../../qa/continuity/saves.test.cjs) to verify restore, failed writes and isolation across characters and worlds.

## Decision log

- 2026-12-27. Apply the dialogue review to new and changed conversations.

- 2026-12-27. Trace a town job from offer to collection and keep route IDs stable across saved receipts, dialogue and work scenes.
