# Hosted Developer Mode activity catalogue

Planned for the Central Lake and Developer Mode release. This catalogue uses the ordinary player interfaces with a disposable local practice character. The presets supply eligible starting conditions. A task still comes from its game activity, and the submitted SQL goes through that activity’s own execution and settlement.

## Native editor inventory

The catalogue audit starts at [the shared SQL editor and Run dispatcher](../../src/game.js). Sub-options reach a representative activity that uses the corresponding native runner.

| Menu | Native editor or result | How to reach it |
| --- | --- | --- |
| Field and water → Shore fishing | Native cast, fishing grade and catch settlement | Begin at the dry Tallyport quay with the starter rod equipped. Choose Fishing 0, 45 or 100. Tap the water to continue through that build’s native cast. |
| Field and water → Reid’s outdoor lessons | Stable pier cast, teaching care sheet, wild harvest, supplied Draught recipe | Select the actual lesson with the [Reid progress adapter](../../src/reid_lessons.js). The fishing preset finds the generated f1-pier site and leaves the first cast to the player. The nursery offers the named row and the bench supplies the lesson’s materials. |
| Field and water → Farming and nursery work | Crop harvest and paid profession jobs | An owned farm plot has a ripe Oat crop or a row due for Water. Physical Water and Weed use normal care controls. The graded watering task is Reid’s nursery lesson. The paid nursery offers separate Farming, Foraging and Taming jobs. |
| Field and water → Wild foraging and Animal taming | Foraging and multi-step taming | A live region population supplies the specimen or pony. Taming starts with suitable feed and a free stall. The ordinary offer, patience, trust and settlement controls apply. |
| Field and water → Fishing mastery | Graded mastery study | Farm goods includes the required specimen. The preset meets the level, Fishing and prior rare-catch requirements. |
| Combat and covert work → Live combat and Ranked dojo bout | Graded enemy, technique and utility actions | Select a normal creature, Examiner or dojo master. The action bar handles equipped techniques and self actions such as heal, ward, bandage boosts and recover. Basic weapon actions and techniques are available according to the build. |
| Combat and covert work → Dojo training | Dummy, free teaching, advanced Circles IX and X, timed tournament and master | The actual dojo supplies each SQL runner and the bracket. A sparring demonstration is a replay with its editor inert. |
| Combat and covert work → Theft and stealth | Rival theft and duel; live Hide and rear approaches | The rival has the real generated purse and prize. A separate Hide preset opens the normal skill action. Fencing builds can hide and approach hostile targets to expose the normal Backstab action. |
| Combat and covert work → Optional treasure lock and Recover | Pick, Force and out-of-combat recovery | The actual optional lock has its normal conditions and results. Recover starts with room for mana and stamina restoration. |
| Contracts, crafts and lessons → Town contract, drill or rumor | Contract reads and writes, daily drill and rumor | Each sub-option uses a real authored or drawn task. Write contracts run against the native disposable Ledger copy. |
| Contracts, crafts and lessons → Make something at a workbench | Smithing, Alchemy, Carpentry and Inscription | A real Tallyport workbench starts with enough materials for the selected ordinary or profession recipe. |
| Contracts, crafts and lessons → Profession SQL desk and Advancement orders | Profession desk guided, practical and independent tasks; issued craft, delivery reconciliation and field inspection | Visit the Tallyport nursery for all professions. Accept the appropriate order in the preset, then use the native bench, water or animal action to answer. |
| Contracts, crafts and lessons → First Steps SQL | Scratch Marigold manifest, guided dummy, guided technique bout and phased First Ledger lesson | Native story checkpoints retain their own tasks, dialogue and outcomes. |
| Contracts, crafts and lessons → Dungeon and Great Truths | Local dungeon docket and field-record datasets, dungeon lock and combat, lost-table result | Start inside the authored dungeon or open Ilva’s first Great Truth with the required tables. Docket responses use their local answer condition. |
| Open SQL → Ledger sandbox and Casino reads | Open sandbox, Wheel study and bet, Blackjack counting, ordinary and Capital Poker reads | The game runs the actual queries and applies its own table rules. These routes do not have answer grades. Aldermoot opens the upstairs cash table on weekdays and the native Capital Open registration on weekends. |

MB-800 and MB-820 are multiple-choice Mastery games. Scroll displays, table previews, timed sparring demonstrations and automatic gear comparisons have no playable SQL submission.

## Development and verification

- Author the presets against 66fdd516. Validate character caps, selected options, stable starting prerequisites and the absence of settled outcomes before play.
- Exercise the module in the hosted practice shell. Verify that the activity opens its own controls and that the real grader settles representative field, workbench, story, combat and open-SQL requests. Retain the verified failures so the release candidate can reproduce the checks.
- Integrate above Central Lake. Reverify the actual Tallyport quay tap through hook timing and held-fish SQL on the integrated candidate. The shoreline preset knows only the dry starting square and casting reach. It does not create a cast.
- Run the selected release gates on the integrated source. Link exact runtime evidence from the release record when the feature ships.

From game/, run `node --test test/practice/practice-scenarios.test.cjs` for the preset gates. Run `node test/practice/native-outcomes.cjs` against the locally served integrated build, with `BW_PRACTICE_URL` set to the game URL when it differs from the test default. Both scripts use normal game rules. The browser script uses Chromium at 390×720 and checks the desktop sandbox at 1280×800.
The first farm placement probe followed six straight paths out of Tallyport. Two of ten fresh worlds found no valid ground along those paths. The revised search samples the full nearby outskirts and still requires a clear, reachable Home site and a valid plot in Tallyport’s region.
