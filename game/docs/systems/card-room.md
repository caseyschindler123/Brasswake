# Card rooms and exam study

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#card-rooms-and-exams) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

A selection can change until the player submits it. Charge for the round once and keep the study record separate from [household SQL mastery](sql-mastery.md).

**Code**  [casino.js](../../src/casino.js) · [poker.js](../../src/poker.js) · [poker_playback.js](../../src/poker_playback.js) · [capital_poker.js](../../src/capital_poker.js) · [exam_mastery.js](../../src/learning/exam_mastery.js) · [menu_activity_games.js](../../src/menu_activity_games.js)

**Checks**  [night.cjs](../../qa/journey/night.cjs)

The player journeys check the wheel and the poker table. Focused checks cover [playing styles](../../qa/rules/poker-behavior.test.cjs), [starting ranges](../../qa/rules/poker-ranges.test.cjs), [playback](../../qa/rules/poker-playback.test.cjs), [seating](../../qa/rules/poker-room.test.cjs), [chips](../../qa/rules/poker-chips.test.cjs) and [reads and visits](../../qa/rules/poker-session.test.cjs). Verify the dealer, scoring and saved review separately when changing exam study.

## Tables and dealers

The ground floor has separate dealers for poker, blackjack and the wheel. Walk to the dealer to play. At the poker station the Floor Manager also offers exam study. See [room layouts and schedules](../world/settlements.md) for the building and visitor rules.

### Joining and leaving

Each cash game normally seats three to five opponents and keeps a chair for you. Check names, stacks and blinds before buying 20, 50 or 100 big blinds. Choose the purse or personal bank for the visit. The full buy-in must be available in the chosen account. A changed quote requires another tap before any gold moves. Regional blinds run from 1/2 to 250/500. Aldermoot’s upstairs gallery offers 1/2, 5/10, 25/50 and 100/200 on weekdays. Its ten tables host the weekend Open.

The small games draw mostly recreational players. Many limp, chase a draw or call with one pair. A few raise far too often. Higher stakes attract more skilled opponents and still have some wealthy callers. The usual game sets a regular’s tendencies. A visitor’s combat level plays no part. The first twenty Open opponents also play weekday cash games and keep their identities when the blinds rise.

Loose-passive players enter often and rarely raise. They favor particular pairs, suits, connected ranks, high cards or a personal favorite. Position, earlier callers, price, mood and the size of the game affect decisions. A rare opponent plays every unraised hand and can still fold to a raise. The five regulars at 1/2 have fixed tendencies. Visiting players vary.

The table below shows simulated tendencies for generated 1/2 opponents over 50,000 six-handed deals with fresh 100 BB stacks, a rotating button and one solid player. Entry counts a call or raise once per deal and excludes a free big-blind check. The mix describes new profiles. Actual seats depend on schedules and stakes.

| Style | Mix | Enter voluntarily | Raise preflop |
| --- | ---: | ---: | ---: |
| Tight amateur | 8% | 19% | 4% |
| Cautious | 15% | 30% | 6% |
| Loose passive | 30% | 45% | 6% |
| Calls too often | 25% | 61% | 4% |
| Plays any two | 8% | 87% | 4% |
| Loose aggressive | 8% | 52% | 25% |
| Reckless aggressor | 3% | 76% | 51% |
| Stronger regular | 3% | 26% | 18% |

The lineup stays fixed during a hand. Between deals, players can take a break. The schedule replaces missing seats between hands. The target chance of a full six-chair game is 65% after midnight, 50% from 5 AM, 75% from 9 AM, 90% from 5 PM and 95% from 8 PM. Quieter tables aim for four or five occupied seats before 9 AM and five after, including you. Each game has five original regulars and five distinct relief players. Visitor availability and breaks can reduce the actual count. A returning player keeps their stack, remaining reserve and mood for the world day.

**Top up.** Tap your own stack in a cash game. You can request a refill for the end of the hand or opt into automatic refills for this visit. Both start off. After settlement, even at zero chips, the purchase takes exactly the difference to 100 big blinds from the same account as the buy-in. A short balance or failed save leaves the stack alone. The hand history still shows the settled pot. The next deal and cash-out use the updated balance and net winnings exclude all buy-ins.

**Cash visits.** Opponents start with 40–100 big blinds, subject to a visiting adventurer’s budget. Some bring no extra money. Others have up to three more 60-blind buy-ins. Below 20 big blinds they can leave or use their reserve to top up toward 60. They leave if they cannot reach 20. Some protect a lead of 40 big blinds. After six hands a player ahead by at least 60 big blinds may take the win and leave.

Breaks last 8–20 completed deals at that table or until the next world day. Reopening the menu leaves the break in place. When everyone else is unavailable, the regulars closest to returning can start a fresh visit early to keep two opponents seated. Cashing out banks the entire remaining stack. The receipt shows the deposit, cumulative buy-ins and net separately. An interrupted cash game banks the last saved uncommitted stack once on load. [Settlement checks](../../qa/rules/counter-settlement.test.cjs) cover a short balance, failed writes and duplicate recovery.

**Returning adventurers.** Some adventurers walk to their home card room after an outing. Meet them at the ground-floor poker dealer. An available regular has first choice, and visitors take the remaining opponent seats in arrival order before the ordinary draw. The same person appears in the chair, the buy-in list, the hand and your private notes. The [room](../../src/poker_room.js) checks the usual minimum of 20 big blinds across purse and bank. The [chairs](../../src/scene_venues.js) only replace a visitor’s street figure while seated. The guest’s purse and bank cap the initial poker budget and stay untouched by wagers. The regular draw can still include lodged guests. Aldermoot keeps its gallery players separate.

### Playing a hand

You sit at the bottom of the felt. A large white button marked D sits in front of the dealer. SB and BB mark the blinds. Size a bet using the one-gold slider, blind steps, opening multiples, pot fractions or **All in**. Before a raise preflop the small buttons size to 2, 2½ or 3 big blinds. Facing a raise or after the flop they size by thirds, halves and two thirds. Pot, 1.25× and 1.5× are available throughout. Add the call to the pot, multiply by the fraction, round up to whole chips and add the highest wager. Clamp to legal limits. With 1/2 blinds and two limpers, Pot from outside the blinds raises to 11. The gold Bet or Raise button shows the amount in dark text without a shadow. Only the final bet or raise moves money. The pot label includes wagers in front of seats. The center stack holds the amount already collected. Tap a seat to count the chips in its stack and current wager. Inspect your seat to see the collected pile.

The betting engine owns every balance. [Chip counts](../../src/poker_chips.js) by denomination move the incremental amount, make change as needed and settle to the actual recipients. Racks are tidied at each deal. A raise from 10 to 45 moves 35. A wager makes a short [clay chip sound](audio.md). A check sounds like a fingertip on felt. Folding makes a quiet brushing sound as the cards slide away. Displayed stack heights are compact and the numeric amounts are exact.

Easy decisions can take a fraction of a second. Difficult decisions, large commitments and later streets can take several seconds. Hesitation can accompany a bluff or a strong hand. Folding clears both of your cards from the felt immediately. You can follow the other players and find your cards in hand history. The felt and seats stay in place as actions change. At normal speed the closing call and its wager stay visible for one second before collection. An all-in runout shows the flop, turn and river separately. **Fast Play** shortens the remaining wait immediately. The action is chosen once before its delay. History keeps the public timing cues at either speed.

**Auto Deal** starts on. At showdown the cards stay face up for three seconds in both modes. **Next hand** deals sooner. If nobody shows, the next deal starts as the chips reach the winner. Turn off Auto Deal for manual play. Both settings stay on this device. History, a seat profile and a hidden tab pause the clock. A finished tournament or a cash stack below the big blind stops the deal.

Tap an opponent for their portrait, usual hours, shared visits, public action counts and a private note of up to 160 characters. The current character owns the notebook. Losing a large pot or several hands can change someone’s play. Some players chase losses, target a rival, hurry or withdraw. Skill, composure and outward reactions vary independently. Watch their gestures and occasional remarks at settlement. History shows your cards, public cards, wagers, reactions and your own reads. The hand record lists departures before new arrivals and top-ups. A player leaving for a break can show frustration without asking for another deal.

### How opponents judge a hand

In cash games and the Open, even a loose caller recognises a big hand. A player with private quads or a straight flush bets or raises on the river when possible. Quads on the board with a weak kicker don’t earn that treatment. A beginner can still call too much with one pair in a crowded pot.

Attentive players weigh position, the price, players still to act, draws, earlier raises, repeated bets and check-raises. They estimate likely starting hands from public betting. A regular might release pocket tens to a bet and a raise on an 8–5–3 flop after seeing a usually passive opponent raise. A recent bluff can persuade the same regular to pay, especially at a better price.

An attentive opponent remembers at most one impression per person and two to four people in total. The impression fades each hand and expires after six to ten more deals, depending on skill. A fresh observation can replace it. Only exposed hands can leave an impression of a bluff or a strong showdown. Folded cards, mucked cards and the future board stay private. The game stores one short betting summary per seat for the current hand and carries these impressions in the player's existing mood record. Earlier saves build impressions from subsequent actions.

Winning at least 15 big blinds can widen a player’s range for the next three hands. A player protecting a lead passes on more marginal hands instead. Drinking, fatigue and tilt can erode attention until even an expert focuses on their own cards. Drinking, fatigue and visible distress can also lower the SQL Circle, down to zero. Someone who conceals their temper can make worse decisions without becoming easier to read.

### Reading confidence

On your turn, tap an opponent’s seat and choose **SQL Read** in their profile. The button shows the required SQL Circle from 0 to VIII. You can browse profiles freely. Players yet to act and opponents who shoved on this street are eligible. Folded players and earlier all-ins are excluded.

The query header identifies the opponent, Circle and one-submission limit. Only the company report belongs in the question. This keeps poker details out of the tappable SQL values. The table and hand history retain the betting information.

You get one read per hand in cash games and the Capital Open. Opening a question fixes the opponent, impression and mastery decision for that street. **Back to table** keeps the question and draft until the street changes. Leaving a question unanswered preserves your chance to read later.

A submission or automatic read uses the hand’s opportunity, even after saving and resuming. The household’s [Circle 0–VIII policy](sql-mastery.md) can grant an automatic read. Otherwise solve an isolated Northline report. A correct answer reports apparent confidence, a partial answer gives a broader impression and an error or wrong answer reveals nothing. After an incorrect or partial query, the SQL Read result shows a solution. Choose **Explain** to compare your query with the solution and see what went wrong. **Back to table** resumes the same turn. The review gives no extra attempt. History records the street of the read. An eager beginner can be confident and wrong. Visible distress can make the next street easier to read. Reads give no mastery credit, reveal no hidden cards and never alter the pot.

Blackjack’s between-hand study shows rows from a company report. The Crooked Wheel offers an exploratory query and a graded report. These exercises use isolated business data. Players make their own decisions about cards, pockets and wagers. Exam study remains separate.

## Study rounds

- **MB-800 Mastery and MB-820 Mastery.** The poker dealer at each card room deals Business Central functional consultant and AL developer questions. Choose any exam area or a mixed draw weighted by its Microsoft outline. The account shares a 0–100 mastery score for each of four functional and six developer areas across all worlds and characters. The exam overview is a weighted average. These scores sit outside the 700-point character budget.
- **Rounds and progression.** The first round per device-local calendar day is free across both games. Later rounds cost 3 gold. Both games and all characters share five starts per town per day. Opening a round consumes its seat and saves its question and answer order on the paying character. A returning player can finish it at a casino. A correct easy/medium/hard answer adds 0.5/0.8/1.2 area points and awards 4–6/6–10/10–16 gold. An incorrect answer deducts 0.5/0.4/0.3 points, with a zero floor. Correct easy answers have a 10% bandage chance and medium answers a 10% regional-material chance. For correct hard answers at area mastery 70 or higher, the rare weapon chance is 0.1%, scaled to the highest equipment tier carried or banked. A full bag uses ordinary overflow resale.
- **Study and review.** Area scores below 20 deal easy cases. At 20, 40 and 70 the easy/medium/hard shares are 65/35/0, 30/50/20 and 20/40/40 percent. Eligible draws favor unseen questions and revisit missed material. Each answer explains the decision and links to Microsoft Learn. Ledger → Exams keeps first-answer accuracy by area and free review of past mistakes. Questions and explanations are packaged for offline play. Opening an external reference requires connectivity.

- MB-800 and MB-820 each offer four answers. Tap a row to select it. Choose a different row to change the selection. **Submit answer** becomes available after a selection and grades it once. Starting a paid round still costs the displayed fee. Changing the selection costs nothing and leaves progress and rewards untouched.

## Tournament settlement

The Capital Open accepts one entry per account on Saturday or Sunday for 500 gold. Sixty players start with 2,000 chips and 10/20 blinds. Six places share 30,000 gold. The owning character can resume after the weekend with the same hand, read and opponents. Each new hand keeps the tournament table open, clears the previous read and draft and retains the last hand in history. Offscreen tables resolve without animation or sound. Entrants carry mood through table changes.

The device-local Saturday identifies the weekend. Finish or forfeit an older entry before registering again. Resolve one hand at every table before rebalancing. Blinds advance every eight completed rounds. Rank simultaneous eliminations by starting stack, splitting tied places’ prizes with odd gold in entrant-ID order. Forfeiting redistributes chips to the remaining players and pays no prize. Settlement records the champion and clears the run once.

## Decision log

- 2027-01-01. Let the player choose a purse or personal bank for the visit. Pay out to the personal bank on exit or recovery. Keep Capital Open and opponent budgets separate.

- 2027-01-01. Use pot-after-call sizes on every street. Top-ups settle against carried gold between hands. Keep relief seats distinct from visitors and tournament entries.

- 2026-12-31. Cap each cash visit, let winners and short stacks leave between hands and keep breaks across menu visits. Play one card sound on each accepted fold.
- 2026-12-31. Give cash and Open players a limited memory of public actions, changing attention and a common understanding of strong river hands. Keep each SQL Read about apparent confidence.

- 2026-12-30. Give priority to adventurers who reach the cash table during a town break. Keep the regular, player chair, minimum buy-in, private notes and existing hand settlement.

- 2026-12-29. Move the opponent, Circle and submission limit into the SQL header so the prompt contains just the business task.
- 2026-12-29. Clear the player’s folded cards with the other folded hands. Use Attack’s solution and Explain view for missed reads, with no combat power meter or extra attempt. Use a soft tap for checks and a short clay sound for wagers.

- 2026-12-29. Remove the inherited text shadow from the gold Bet and Raise controls to keep the amount legible.

- 2026-12-29. Mark the dealer with a white button on the felt. Use the opponent’s profile for SQL Read and keep the one-read limit through the entire hand and tournament resume.

- 2026-12-29. Keep seats in place, show the closing action, then collect, reveal and push. Default to automatic deals with a manual control. Give low-stakes players distinct starting hands and betting habits.

- 2026-12-29. Describe the report results available at blackjack and the wheel separately from poker confidence reads and Ledger exam review.

- 2026-12-29. Share table identity, timing, chip counts, visible reactions and targeted reads between cash games and the Open. Keep cash refunds and tournament checkpoints separate.

- 2026-12-28. Planned for Northline. Separate table play from SQL data and from certification study.

- 2026-12-27. Clarify tournament identity, elimination and forfeiture.

- 2026-12-27. Track exam study separately from SQL progress and state the limits of the wheel check. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
