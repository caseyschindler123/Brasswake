# Card rooms and exam study

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#card-rooms-and-exams) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

A selection can change until the player submits it. Charge for the round once and keep the study record separate from [household SQL mastery](sql-mastery.md).

**Code**  [casino.js](../../src/casino.js) · [poker.js](../../src/poker.js) · [capital_poker.js](../../src/capital_poker.js) · [exam_mastery.js](../../src/learning/exam_mastery.js) · [menu_activity_games.js](../../src/menu_activity_games.js)

**Checks**  [night.cjs](../../qa/journey/night.cjs)

The player journeys check the wheel and the poker table. Focused checks cover [playing styles](../../qa/rules/poker-behavior.test.cjs), [seating](../../qa/rules/poker-room.test.cjs), [chips](../../qa/rules/poker-chips.test.cjs) and [reads and visits](../../qa/rules/poker-session.test.cjs). Verify the dealer, scoring and saved review separately when changing exam study.

## Tables and dealers

The ground floor has separate dealers for poker, blackjack and the wheel. Walk to the dealer to play. At the poker station the Floor Manager also offers exam study. See [room layouts and schedules](../world/settlements.md) for the building and visitor rules.

### Joining and leaving

Each cash game has two to five opponents and a chair for you. Check names, stacks and blinds before buying 20, 50 or 100 big blinds. A changed quote requires another tap before any gold moves. Regional blinds run from 1/2 to 250/500. Aldermoot’s upstairs gallery offers 1/2, 5/10, 25/50 and 100/200 on weekdays. Its ten tables host the weekend Open.

The small games draw mostly recreational players. Many limp, chase a draw or call with one pair. A few raise far too often. Higher stakes attract more skilled opponents and still have some wealthy callers. The usual game sets a regular’s tendencies. A visitor’s combat level plays no part. The first twenty Open opponents also play weekday cash games and keep their identities when the blinds rise.

The lineup stays fixed during a hand. Between deals one chair at most changes occupant. Returning players keep their stacks and mood for that world day, with a fresh buy-in when below the minimum. A guest’s expedition funds only determine eligibility. Cashing out returns the player’s remaining stack. An interrupted cash game returns the last saved uncommitted stack once on load.

### Playing a hand

You sit at the bottom of the felt. Size a bet using the one-gold slider, blind steps, opening multiples, pot fractions or **All in**. Only the final bet or raise moves money. The pot label includes wagers in front of seats. The center stack holds the amount already collected. Tap a seat to count the chips in its stack and current wager. Inspect your seat to see the collected pile.

The betting engine owns every balance. [Chip counts](../../src/poker_chips.js) by denomination move the incremental amount, make change as needed and settle to the actual recipients. Racks are tidied at each deal. A raise from 10 to 45 moves 35. The [sound](audio.md) follows the chips moved. Displayed stack heights are compact and the numeric amounts are exact.

Easy decisions can take a fraction of a second. Difficult decisions, large commitments and later streets can take several seconds. Hesitation can accompany a bluff or a strong hand. Folding leaves play at normal speed. **Fast Play** shortens the remaining wait right away, stays on until switched off and leaves both your decisions and **Next hand** manual. It is a device preference. The action is chosen once before its delay. History keeps the public timing cues at either speed.

Tap an opponent for their portrait, usual hours, shared visits, public action counts and a private note of up to 160 characters. The current character owns the notebook. Losing a large pot or several hands can change someone’s play. Some players chase losses, target a rival, hurry or withdraw. Skill, composure and outward reactions vary independently. Watch their gestures and occasional remarks at settlement. History shows your cards, public cards, wagers, reactions and your own reads.

### Reading confidence

On your turn open a portrait or **Read the table**. Browse eligible players and their Circles freely. The latest eligible raiser is suggested first. You may read someone yet to act or someone who shoved on this street. Folded players and earlier all-ins are excluded. Choosing the named read locks the person, impression and mastery decision. **Back to table** keeps the question and draft until the street changes.

One submission spends the street’s read. The household’s [Circle 0–VIII policy](sql-mastery.md) can grant an automatic read. Otherwise solve an isolated Northline report. A correct answer reports apparent confidence, a partial answer gives a broader impression and an error or wrong answer reveals nothing. An eager beginner can be confident and wrong. Visible distress can make the next street easier to read. Reads give no mastery credit, reveal no hidden cards and never alter the pot.

Blackjack’s between-hand study shows rows from a company report. The Crooked Wheel offers an exploratory query and a graded report. These exercises use isolated business data. Players make their own decisions about cards, pockets and wagers. Exam study remains separate.

## Study rounds

- **MB-800 Mastery and MB-820 Mastery.** The poker dealer at each card room deals Business Central functional consultant and AL developer questions. Choose any exam area or a mixed draw weighted by its Microsoft outline. The account shares a 0–100 mastery score for each of four functional and six developer areas across all worlds and characters. The exam overview is a weighted average. These scores sit outside the 700-point character budget.
- **Rounds and progression.** The first round per device-local calendar day is free across both games. Later rounds cost 3 gold. Both games and all characters share five starts per town per day. Opening a round consumes its seat and saves its question and answer order on the paying character. A returning player can finish it at a casino. A correct easy/medium/hard answer adds 0.5/0.8/1.2 area points and awards 4–6/6–10/10–16 gold. An incorrect answer deducts 0.5/0.4/0.3 points, with a zero floor. Correct easy answers have a 10% bandage chance and medium answers a 10% regional-material chance. For correct hard answers at area mastery 70 or higher, the rare weapon chance is 0.1%, scaled to the highest equipment tier carried or banked. A full bag uses ordinary overflow resale.
- **Study and review.** Area scores below 20 deal easy cases. At 20, 40 and 70 the easy/medium/hard shares are 65/35/0, 30/50/20 and 20/40/40 percent. Eligible draws favor unseen questions and revisit missed material. Each answer explains the decision and links to Microsoft Learn. Ledger → Exams keeps first-answer accuracy by area and free review of past mistakes. Questions and explanations are packaged for offline play. Opening an external reference requires connectivity.

- MB-800 and MB-820 each offer four answers. Tap a row to select it. Choose a different row to change the selection. **Submit answer** becomes available after a selection and grades it once. Starting a paid round still costs the displayed fee. Changing the selection costs nothing and leaves progress and rewards untouched.

## Tournament settlement

The Capital Open accepts one entry per account on Saturday or Sunday for 500 gold. Sixty players start with 2,000 chips and 10/20 blinds. Six places share 30,000 gold. The owning character can resume after the weekend with the same hand, read and opponents. Offscreen tables resolve without animation or sound. Entrants carry mood through table changes.

The device-local Saturday identifies the weekend. Finish or forfeit an older entry before registering again. Resolve one hand at every table before rebalancing. Blinds advance every eight completed rounds. Rank simultaneous eliminations by starting stack, splitting tied places’ prizes with odd gold in entrant-ID order. Forfeiting redistributes chips to the remaining players and pays no prize. Settlement records the champion and clears the run once.

## Decision log

- 2026-12-29. Describe the report results available at blackjack and the wheel separately from poker confidence reads and Ledger exam review.

- 2026-12-29. Share table identity, timing, chip counts, visible reactions and targeted reads between cash games and the Open. Keep cash refunds and tournament checkpoints separate.

- 2026-12-28. Planned for Northline. Separate table play from SQL data and from certification study.

- 2026-12-27. Clarify tournament identity, elimination and forfeiture.

- 2026-12-27. Track exam study separately from SQL progress and state the limits of the wheel check. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
