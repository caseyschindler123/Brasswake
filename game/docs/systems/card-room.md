# Card rooms and exam study

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#card-rooms-and-exams) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

A selection can change until the player submits it. Charge for the round once and keep the study record separate from [household SQL mastery](sql-mastery.md).

**Code**  [casino.js](../../src/casino.js) · [poker.js](../../src/poker.js) · [capital_poker.js](../../src/capital_poker.js) · [exam_mastery.js](../../src/learning/exam_mastery.js) · [menu_activity_games.js](../../src/menu_activity_games.js)

**Checks**  [night.cjs](../../qa/journey/night.cjs)

The night journey checks the wheel. Verify the dealer, scoring and saved review separately when changing exam study.

## Tables and dealers

- **Card room:** each region has five seated patrons and separate dealers for poker, blackjack and the wheel on the ground floor. The casino footprint is 14×7 in the first seven towns and 28×15 in Aldermoot. Walk to the relevant table to join its game. A 12×8 stable adds stalls, two visible horses and a keeper. Taverns, banks, shops, infirmaries, guildhalls, workshops, dojos and civic rooms receive furnishings and residents suited to their work. Visible business signs have a minimum 44 CSS-pixel tap target and identify the premises and its services. Walk up to the staff or station to use a service. Casino discovery keeps its published ID. Stable discovery uses a region ID independent of parcel coordinates. Town maps include discovered outlying venues. The big blind in Brasswake Hold'em ranges from 2 to 500 gold across the eight rooms. Its six seats surround the felt, with the player's cards nearest the bottom, street wagers beside their owners, and shared cards and the pot in the middle. The action panel offers a one-gold slider and blind increments. Opening shortcuts use big blinds, then pot fractions apply after a raise or on later streets. Choosing a size previews the total until the player bets or raises. In the local Still Hand build, poker offers one synthetic SQL rehearsal per street on the player’s turn. Any submission spends that street’s read. A graded success earns an observation from publicly visible wagering behavior. The history retains public board and showdown cards, the player’s own cards, wagers and earned observations. Between blackjack hands, a synthetic counting form earns a running count derived from cards already shown. The Crooked Wheel still supports its spin study and pocket selection.
- **Aldermoot poker gallery.** The upstairs gallery has ten full-size tables, six chairs at each table and sixteen seated patrons across eight tables. The railing overlooks the games below. Weekday blinds are 1/2, 5/10, 25/50 and 100/200 gold. The Capital Open starts on demand on real Saturdays and Sundays with 60 entrants, a 500-gold entry, 2,000 chips and 10/20 blinds. Six places share 30,000 gold. An account can enter once per weekend. The owning character can resume a saved hand after the weekend.

- The card room contact is called Floor Manager.

**Table SQL.** The wheel, poker and blackjack offer company reporting exercises. A report cannot reveal a hidden hand or determine the cards. The dealer settles the game and wager under the existing rules. The exam decks below remain separate.

## Study rounds

- **MB-800 Mastery and MB-820 Mastery.** The poker dealer at each card room deals Business Central functional consultant and AL developer questions. Choose any exam area or a mixed draw weighted by its Microsoft outline. The account shares a 0–100 mastery score for each of four functional and six developer areas across all worlds and characters. The exam overview is a weighted average. These scores sit outside the 700-point character budget.
- **Rounds and progression.** The first round per device-local calendar day is free across both games. Later rounds cost 3 gold. Both games and all characters share five starts per town per day. Opening a round consumes its seat and saves its question and answer order on the paying character. A returning player can finish it at a casino. A correct easy/medium/hard answer adds 0.5/0.8/1.2 area points and awards 4–6/6–10/10–16 gold. An incorrect answer deducts 0.5/0.4/0.3 points, with a zero floor. Correct easy answers have a 10% bandage chance and medium answers a 10% regional-material chance. For correct hard answers at area mastery 70 or higher, the rare weapon chance is 0.1%, scaled to the highest equipment tier carried or banked. A full bag uses ordinary overflow resale.
- **Study and review.** Area scores below 20 deal easy cases. At 20, 40 and 70 the easy/medium/hard shares are 65/35/0, 30/50/20 and 20/40/40 percent. Eligible draws favor unseen questions and revisit missed material. Each answer explains the decision and links to Microsoft Learn. Ledger → Exam practice keeps first-answer accuracy by area and free review of past mistakes. Questions and explanations are packaged for offline play. Opening an external reference requires connectivity.

- MB-800 and MB-820 each offer four answers. Tap a row to select it. Choose a different row to change the selection. **Submit answer** becomes available after a selection and grades it once. Starting a paid round still costs the displayed fee. Changing the selection costs nothing and leaves progress and rewards untouched.

## Tournament settlement

The device-local Saturday identifies the weekend. Finish or forfeit an older entry before registering again. Resolve one hand at every table before rebalancing. Blinds advance every eight completed rounds. Rank simultaneous eliminations by starting stack, splitting tied places’ prizes with odd gold in entrant-ID order. Forfeiting redistributes chips to the remaining players and pays no prize. Settlement records the champion and clears the run once.

## Decision log

- 2026-12-28. Planned for Northline. Separate table play from SQL data and from certification study.

- 2026-12-27. Clarify tournament identity, elimination and forfeiture.

- 2026-12-27. Track exam study separately from SQL progress and state the limits of the wheel check. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
