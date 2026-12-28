# Dojo practice and tournaments

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#dojos-and-tournaments) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Practice teaches the character while the household builds [SQL evidence](../systems/sql-mastery.md). Only the main entrant advances the official route. Meet the [seasonal clock](../world/calendar.md) and check eligibility again at entry.

**Code**  [dojo.js](../../src/dojo.js) · [pilgrimage_competition.js](../../src/pilgrimage_competition.js) · [techniques.js](../../src/techniques.js)

**Checks**  [pilgrimage.test.cjs](../../qa/rules/pilgrimage.test.cjs) · [grounds.cjs](../../qa/journey/grounds.cjs) · [arrival.cjs](../../qa/journey/arrival.cjs)

## 11. Dojos

**Learning in the Dojo.** The separate practice lesson previews two sample purchases and runs a report on all four orders. The teacher explains what a row means, demonstrates the query and lets the player add a second column. Build together walks through the four taps for a purchase date report. Practice opens a fresh question. Later towns revisit the same customers, tickets and invoices. Specialists recommend a lesson and allow review or direct practice. Battle Help can mark a named teacher as the tracked task. The route leads out of a dungeon and on to the teacher. Choosing the marked lesson clears the marker.

Follow [Opening conversations and lesson notes](../story/arrival.md#opening-conversations-and-lesson-notes) for Odalys’s current assignment. The earlier practice sequence covers rows, columns, repeated values and three casts at a dummy. Battle, the dummy and watering share one editor layout. Run sits at the lower right. Tap Assist beneath Tables to create a guided draft immediately. The header shows the cost or marks the exercise free. Switching back preserves the original text and any assistance already used. During instruction, a query casts a spell. Its results are for the learner, never a practical report for an NPC.

## Entry and marks

**Official competition.** Take the opening lesson and discuss the invitation with Odalys at the Tallyport monastery. Accept it to start the official route. Entry is free. The main character registers at the outdoor grounds on days 2, 5 and 8 of each season from sunrise until dusk begins. The board shows the next eligible venue and window. A reminder does not reserve a place. Approach on foot and choose **Enter the tournament**. Choose **Take the field** for each of the three bouts. Your place is saved between bouts. Resume an unfinished draw at its venue. After a loss, yield or withdrawal, wait for a later tournament before entering there again.

Choose **Collect the report** after a win. Earn a mark at each of the first seven venues to qualify for the Grand Tournament in Aldermoot. The tournament determines the title. Practice, watching from the rail, optional town jobs and regional expeditions remain available separately. See the [competition rules](dojos.md) and [entry checks](../../src/pilgrimage_competition.js).

**Older saves.** If your character had a valid, unfinished paid bracket when the Pilgrimage arrived, the game closes that bracket and refunds the original fee to that character once. Completed and lost brackets receive no refund. See [how older entries are checked](../story/pilgrimage.md).

The [official draw](../../src/pilgrimage_competition.js) records entry without spending gold. On first [conversion](../../src/pilgrimage_state.js), a valid unfinished paid bracket from a version 8 character qualifies for a single refund to its owner. The old fee was 25 gold in region 1 and 15 times the region number elsewhere. Check the roster, recorded rounds and outstanding status before crediting the purse. The old bracket is archived separately from current marks and the active draw.

## Practice and training

- **Earlier dummy practice.** Odalys shows the SQL behind her first hit. Each student’s example stays visible through the result and strike so the player can compare the columns with the explanation. The first dummy uses the battle query controls. In landscape, the lesson keeps text and actions clear of the screen cutout on either side.
- **In every town:** sparring students, practice dummies, bouts you can watch, and lessons. Ambient partners face one another on adjacent tiles and trade controlled jabs. The defender recoils when the hand reaches the upper body, and both return to guard.
- **Tournament board.** Check **Tournament** indoors (**Grand Tournament** in Aldermoot) for dates and eligibility. At the outdoor grounds, use **Watch a bout** during a tournament or **Practise on the field** to try an opponent. After winning at a venue, return for an exhibition. Entering the official draw costs no gold. [Board and actions](../../src/menu_activity_dojo.js) · [Registration and settlement](../../src/pilgrimage_competition.js)

**Onboarding.** Each town's three named students now explain their Circle's techniques, show a worked example and offer repeatable practice. Masters offer mixed reviews. In Tallyport, Davy teaches sorting and ties, Ines teaches top and bottom lists, and Bo teaches duplicate removal. Hesper covers calculations and output names. Ledger → Lessons keeps introduced techniques available for review, with links to practice. Regional practice forms introduce the techniques they teach.

All eight dojos follow the foundations and doorways of their painted exteriors. The ground level has a central sparring ring, a practice lane with dummies and the tournament board, and seating by the side. An interior stair leads to a study gallery with shelves, a reading table and a named scribe who opens the Ledger to Lessons for review. Use the downstairs training area for lessons and sparring. Official Pilgrimage registration is outdoors.

Teaching bouts are free and untimed. The first to three scored exchanges wins. Independent correct first submissions win a player's exchange, and executable wrong first submissions win the specialist's exchange. Hints, shown answers and syntax retries are available for practice and do not score. Teaching bouts preserve your gear, supplies, gold, health, mana, stamina, RPG skills and attributes, including when you lose or leave. Correct independent queries can build the existing SQL technique records and earn a first-time command reward that the household has yet to receive.

Readiness advises the player when to try the same techniques in the wilderness or dungeons. A technique becomes ready after three unassisted correct first submissions among its latest four distinct scored attempts, covering at least two structures and two datasets. Independent executable mistakes occupy the window. Exact repeats cannot earn duplicate evidence within the window, and later fresh questions can replace early mistakes. Query correctness supplies power while character skills still govern accuracy and other RPG outcomes.

## Techniques

- Win an untimed technique-training bout with three independent scored successes to learn that dojo’s Techniques for swords, fencing, archery and Magery, regardless of current build. The older guided return asks for stance names, then footwork names and feet, then stance names sorted from A to Z. The third round shows a worked example using the preceding table. Three wins teach the four initial techniques and advance the guide. Guided rounds do not count toward mastery readiness. Optional specialist practice and tournaments have their own rules. Requirements are 45/60/70/80/90/92/95/98/100. Dojos 1–7 teach the first seven thresholds and dojo 8 teaches 98 and 100.

- Common surface Harbor Gulls and Shore Crabs around Tallyport have SQL Circle 0. When a check is due, the question for an attack or a learned or rare technique asks for data from one table using only `SELECT` and `FROM`. Three quarters of questions ask for one named column. The rest ask for all columns with `*`. Their health and meat drops follow the ordinary regional rules. Gilded creatures, lair inhabitants and dungeon encounters use their regular Circles.
- Against foes of Circle I and above, ordinary techniques ask opponent SQL Circle +1; exceptional rare techniques require skill 95 and ask +2. Increasing technique tier never increases that offset. Real Circle IX/X questions combine CTEs, joins, grouping and windows; free advanced practice is available at Aldermoot's dojo. Self support uses the highest engaged opponent's Circle or the local Circle when safe, preventing a harmless selected creature from discounting its SQL.

- Legacy owned/bag combat pages convert once to ordinary technique knowledge. They never grant the new rare techniques. Vendors/general finds retain crafting/covert notes; dangerous live victories in Circles V–VIII have a .3% chance of a rare teaching document. Guaranteed old rare spell pages are removed from new starter/vault rewards by the dungeon adapter. Named gear, gold, seals, story and household prize rules remain. Current saves retain each character’s learned Techniques and loadout.

- **Technique teaching.** Dojo bouts teach combat Techniques. Character development shows which skill and equipment each Technique needs. Optional professional lessons use real SQL and keep a separate record of independent attempts.

## Tournament re-entry

The settlement day controls re-entry at that venue. Enter on day 2 and lose on day 5, then return on day 8. A tie keeps the same round.

## Decision log

- 2026-12-28. Use **Tournament** for the first seven venues and **Grand Tournament** for Aldermoot. The stadium board, Journal, Road book and marked calendar reminder follow the venue. Practice, entry rules, saved draws and the Grand Champion title stay the same.

- 2026-12-27. Document tournament re-entry relative to the settlement day.

- 2026-12-27. Distinguish lesson practice, Technique learning and the official meeting when checking an entry or award. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
