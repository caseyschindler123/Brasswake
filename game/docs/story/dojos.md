# Monastery practice and tournaments

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#dojos-and-tournaments) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Practice teaches the character while the household builds [SQL evidence](../systems/sql-mastery.md). Only the main entrant advances the official route. Meet the [seasonal clock](../world/calendar.md) and check eligibility again at entry.

**Code**  [dojo.js](../../src/dojo.js) · [pilgrimage_competition.js](../../src/pilgrimage_competition.js) · [techniques.js](../../src/techniques.js)

**Checks**  [pilgrimage.test.cjs](../../qa/rules/pilgrimage.test.cjs) · [grounds.cjs](../../qa/journey/grounds.cjs) · [arrival.cjs](../../qa/journey/arrival.cjs)

## 11. Monasteries

**Learning in the Monastery.** The separate practice lesson previews two orders and runs a report on all four. The teacher explains what a row means, demonstrates the query and lets the player add a second column. Build together walks through the four taps for an order date report. Practice opens a fresh question. Later towns revisit the same company through its sales, invoices and item movements. Specialists recommend a lesson and allow review or direct practice. Battle Help can mark a named teacher as the tracked task. The route leads out of a dungeon and on to the teacher. Choosing the marked lesson clears the marker.

Follow [Opening conversations and lesson notes](../story/arrival.md#opening-conversations-and-lesson-notes) for Odalys’s current assignment. The earlier practice sequence covers rows, columns, repeated values and three casts at a dummy. Battle, the dummy and watering share one editor layout. Run sits at the lower right. Tap Assist beneath Tables to create a guided draft immediately. The header shows the cost or marks the exercise free. Switching back preserves the original text and any assistance already used. During instruction, a query casts a spell. Its results are for the learner, never a practical report for an NPC.

## Entry and marks

Use **Monastery** in every town, from the street and map to the teacher, ledger, scribe and training result. **Finish & Track Monastery** follows the same student. The indoor board gives information. Enter a tournament at the outdoor stadium board. The legacy ranked invitation only belongs to the old route. Keep the original save keys, action names and building IDs.

**Official competition.** Finish the opening lesson with Odalys at the Tallyport monastery to start [The Pilgrimage](pilgrimage.md#first-strike-and-staging). Enter tournaments at your own pace. Entry is free. The main character registers at the outdoor grounds on days 2, 5 and 8 of each season from sunrise until dusk begins. The board shows the next eligible venue and window. A reminder does not reserve a place. Approach on foot and choose **Enter the tournament**. Choose **Take the field** for each of the three bouts. Your place is saved between bouts. Resume an unfinished draw at its venue. After a loss, yield or withdrawal, wait for a later tournament before entering there again.

Choose **Collect the report** after a win. Earn a mark at each of the first seven venues to qualify for the Grand Tournament in Aldermoot. The tournament determines the title. Practice, watching from the rail, optional town jobs and regional expeditions remain available separately. See the [competition rules](dojos.md) and [entry checks](../../src/pilgrimage_competition.js).

**Older saves.** If your character had a valid, unfinished paid bracket when the Pilgrimage arrived, the game closes that bracket and refunds the original fee to that character once. Completed and lost brackets receive no refund. See [how older entries are checked](../story/pilgrimage.md).

The [official draw](../../src/pilgrimage_competition.js) records entry without spending gold. On first [conversion](../../src/pilgrimage_state.js), a valid unfinished paid bracket from a version 8 character qualifies for a single refund to its owner. The old fee was 25 gold in region 1 and 15 times the region number elsewhere. Check the roster, recorded rounds and outstanding status before crediting the purse. The old bracket is archived separately from current marks and the active draw.

## Practice and training

- **Earlier dummy practice.** Odalys shows the SQL behind her first hit. Each student’s example stays visible through the result and strike so the player can compare the columns with the explanation. The first dummy uses the battle query controls. In landscape, the lesson keeps text and actions clear of the screen cutout on either side.
- **In every town:** sparring students, practice dummies, bouts you can watch, and lessons. Ambient partners face one another on adjacent tiles and trade controlled jabs. The defender recoils when the hand reaches the upper body, and both return to guard.
- **Tournament board.** Check **Tournament** indoors (**Grand Tournament** in Aldermoot) for dates and eligibility. At the outdoor grounds, use **Watch a bout** during a tournament or **Practise on the field** to try an opponent. After winning at a venue, return for an exhibition. Entering the official draw costs no gold. [Board and actions](../../src/menu_activity_dojo.js) · [Registration and settlement](../../src/pilgrimage_competition.js)

**Onboarding.** Each town's three named students now explain their Circle's techniques, show a worked example and offer repeatable practice. Masters offer mixed reviews. The three Tallyport topics are queues and missing values, combining conditions, and sorting with limits. The next region adds lists and ranges, text and distinct values, calculations and dates. Ledger → Lessons keeps introduced techniques available for review, with links to practice. A correct practice query can demonstrate the techniques the player used.

All eight monasteries follow the foundations and doorways of their painted exteriors. The ground level has a central sparring ring, a practice lane with dummies and the tournament board, and seating by the side. An interior stair leads to a study gallery with shelves, a reading table and a named scribe who opens the Ledger to Lessons for review. Use the downstairs training area for lessons and sparring. Official Pilgrimage registration is outdoors.

Teaching bouts are free and untimed. The first to three scored exchanges wins. A correct first submission without Assist wins a player’s exchange. An executable wrong first submission without Assist wins the specialist’s exchange. Hints, shown answers and syntax retries are available for practice and do not score. Teaching bouts preserve your gear, supplies, gold, health, mana, stamina, RPG skills and attributes, including when you lose or leave. Correct independent queries can build the existing SQL technique records and earn a first-time command reward that the household has yet to receive.

**Three separate outcomes.** A guided question can score the bout. A correct monastery answer without Assist can train character SQL skills, even on a retry. Only a qualifying independent first attempt adds a Circle result. A syntax error on such an attempt can count against accuracy even though it earns no bout point. The correction earns no second attempt.

**Practice topics.** The monastery and Ledger → Progress use the same current family evidence for each topic. Tallyport also teaches Circle 0. A marked lesson takes priority over a suggested gap. Selecting a learner changes whose practice gaps the teacher recommends. Household awards and character combat skills remain separate. Consult [family evidence](../systems/sql-mastery.md#evidence-and-benefits) to distinguish guided work, independent attempts and transfer. Visit the named student for focused practice or the master for a mixed review. A new lesson can introduce commands without awarding independent success.

## Techniques

Buy a [skill tome](../systems/inventory.md) from the Bookseller for 500 gold at skill rank 45. This is separate from winning a training bout. Monastery advancement still offers cap increases, scrolls and commissions.

- Win an untimed training bout with three scored successes without Assist to learn that monastery’s [combat abilities](../../src/techniques.js) across disciplines. A Tallyport win teaches Cross Cut, Stop Thrust, True Shot, Split, Knock, Flame Touch and Frost Dart. Guided returns use separate business examples. Guided rounds do not count toward mastery readiness. Optional specialist practice and tournaments have separate rules.
- Rank is an activation requirement. Keep learned abilities through retraining and restore the full lessons for previously completed monasteries. Training covers sword, fencing, bow, axe, mace, Magery and Thievery. New ranks vary by ability. Fireball, for example, is available from Haverly at Magery 60. Backstab requires a Shadows page and Stealth 10. See [combat](../systems/combat.md#backstab-and-repeat-approaches) for live requirements.

- Common surface Harbor Gulls and Shore Crabs around Tallyport have SQL Circle 0. When a check is due, the question for an attack or a learned or rare technique asks for data from one table using only `SELECT` and `FROM`. Ordinary checks can ask for one column, a pair of columns, `*` or a table-qualified wildcard. The guided beginner selection uses one named column on three of four seed values and `*` on the fourth. Their health and meat drops follow the ordinary regional rules. Gilded creatures, lair inhabitants and dungeon encounters use their regular Circles.
- Ordinary offensive Techniques use the same question distribution and allowance as Attack. Defensive and healing actions have their own costs. Aldermoot offers free advanced practice beyond the nine progression Circles. See [combat](../systems/combat.md#choosing-an-action) for special encounters.

- Legacy owned/bag combat pages convert once to ordinary technique knowledge. They never grant the new rare techniques. Vendors/general finds retain crafting/covert notes; live victories against eligible carriers in Circles V–VIII roll 0.3% for a rare teaching document. Duplicate copies can be sold. Guaranteed old rare spell pages are removed from new starter/vault rewards by the dungeon adapter. Named gear, gold, seals, story and household prize rules remain. Current saves retain each character’s learned Techniques and loadout.

- **Optional discoveries.** A qualifying named enemy has one 5% roll across its eligible unknown discoveries. Cleave, Impale, Volley, Poison Cloud, Blizzard, Whirlwind, Earthshock, False Footfall and Hooked Blade also have guaranteed monastery lessons. The [catalog](../../src/techniques.js) ties each lesson to named enemies. For example, a Wreck Diver can teach Cleave, Impale or False Footfall. Already learned discoveries leave this pool. Holding a scroll and learning its contents are distinct. Physical copies remain inventory for [trade](../systems/economy.md).
- **Technique teaching.** Monastery bouts teach combat abilities. Character development shows which skill and equipment each Technique needs. Optional professional lessons use real SQL and keep a separate record of independent attempts.

## Tournament re-entry

The settlement day controls re-entry at that venue. Enter on day 2 and lose on day 5, then return on day 8. A tie keeps the same round.

## Official bout limits

The field target shows **attacks left** and seconds. Each of the seven local tournament bouts gives 14 attacks and 60 seconds of active play. At Aldermoot the Grand gives **eight attacks and 45 seconds** per bout. The clock pauses while answering SQL. Committing an offensive action spends an attack even on a miss or wrong answer. A cast or projectile already committed can finish. Exhausting either allowance without defeating the opponent loses the bout. Practice and spectator bouts have no such limit.

The local masters have ranks 54, 61, 69, 76, 83, 89 and 96. Other entrants in those draws are four ranks lower. Train the discipline in hand before entering. Effective damage falls when it trails a master’s guard of 51, 56, 62, 69, 76, 83 or 91 (three lower for other entrants). Entry still follows the tournament calendar and prior marks. Each Grand opponent has rank 100, 270 health and the strongest trial guard. There is no minimum character level for victory.

[Official encounter rules](../../src/combat/pilgrimage_competition_fight.js) · [Clock and settlement checks](../../qa/rules/stadium-signals.test.cjs)

**Tournament flooring.** The [stadium renderer](../../src/scene_pilgrimage_stadium.js) fits its repeating pitch and rim to the [outdoor material scales](../artwork/field.md#painted-water-edges) when baking the ground. Keep the entrance apron fitted to the gate. Existing sightlines and fight boundaries remain unchanged.

### Planned lesson review

The guided lessons use the current eight towns and their existing assignments. Read the worked examples in prerequisite order within each town. Earlier explanations are available on the lesson page. Free travel and direct practice stay available.

| Town | Teaching sequence and assignment |
| --- | --- |
| Tallyport | Read rows and select columns. Explain brackets, comparisons and missing values. Sort before limiting the sales lines. |
| Brackwater | Compare lists, ranges and patterns. Distinguish whole result rows. Extract a year and month before listing distinct shipment months. |
| Haverly | Measure rows, group them and filter the groups. Show how to test a location’s total units after adding the lines. |
| Four Fords | Give tables short names, identify matching keys and keep unmatched items. Check a receipt number for NULL. |
| Cinderwick | Use an inner result, refer to the current outer row and test for a match. Identify items with no qualifying purchase. |
| Kell | Name the calculations and combine sources. Count purchases and sales separately before joining by location. |
| Highwatch | Start with a calculation across rows. Rank invoice lines and explain how ties affect the next position. |
| Aldermoot | Use practice copies for table rules and changes. Compare undoing a correction with saving it before the transaction assignment. |

The advanced reports revisit earlier skills. Keep their existing placement and assessment rules.

## Decision log

- 2027-01-01. Follow the Pilgrimage terminology, distinguish indoor practice from stadium registration and keep legacy rank invitations out of current practice results.

- 2027-01-01. Use the completed first lesson for competition eligibility. Only registration at the board starts a draw.
- 2027-01-01. Offer lessons from the Ledger and practice at the local monastery. Review missing topics before the first question.

- 2027-01-01. Match the Bookseller’s skill gate to the first rank 45 techniques. Quiet Step still uses Stealth 25.
- 2027-01-01. Map each town’s worked examples to its existing assignment.

- 2027-01-01. Move skill tome acquisition to the Bookseller. Keep prior grants, learned techniques and advancement orders.

- 2026-12-31. Use the field texture dimensions in the tournament ground cache. Verify first draw and cache reuse in all eight venues.

- 2026-12-31. Offer skill tomes through monastery advancement and preserve existing earned moves even for characters who have not collected a tome.

- 2026-12-30. Limit committed attacks as well as active time in official draws. Leave the teaching bouts and their SQL scoring alone.

- 2026-12-30. Expand training to seven groups and keep exact legacy page identities. Separate guaranteed lessons and named discoveries from the four older rare scrolls.

- 2026-12-29. Use order number, order date and order total consistently in the four-order lesson, including the earlier guided route. Keep the same data and answers when players resume an exercise.

- 2026-12-29. Separate bout points, character training and mastery in result feedback. Match the selected learner’s practice gaps to the Ledger and distinguish ordinary shore questions from guided projections.

- 2026-12-28. Planned for Northline. Use one cumulative course across monastery specialists, master review, regional lessons and the Ledger.

- 2026-12-28. Use **Tournament** for the first seven venues and **Grand Tournament** for Aldermoot. The stadium board, Journal, Road book and marked calendar reminder follow the venue. Practice, entry rules, saved draws and the Grand Champion title stay the same.

- 2026-12-27. Document tournament re-entry relative to the settlement day.

- 2026-12-27. Distinguish lesson practice, Technique learning and the official meeting when checking an entry or award. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
