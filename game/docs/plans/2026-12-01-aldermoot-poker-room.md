# Aldermoot poker room and Capital Open

**Status — implementation in progress.** Rebuild the capital casino with a walkable poker-only second floor. Offer four weekday cash tables and the Capital Open on real weekends. The figures below are the starting balance for implementation. The future game change is complex because it must save a multi-table tournament and settle character gold exactly once.

## A visit to the capital casino

Give the enlarged facade a visible second story with lit upper windows. From the walkable gallery, look down through the railed opening at the actual ground-floor card room. Beside the downstairs staircase, post the upstairs games, buy-ins and weekend prizes. Put the final table in sight of the landing. Downstairs, the existing poker dealer, blackjack, wheel and both exam games continue throughout the week.

Aldermoot is region 8. Its downstairs cash game already has 250/500 blinds. Post the actual blinds on both floors so visitors can compare that game with the four upstairs choices.

| Weekday table | Small / big blind in gold | Buy-in range in gold |
| --- | ---: | ---: |
| Low stakes | 1 / 2 | 40–200 |
| Mid stakes | 5 / 10 | 200–1,000 |
| High stakes | 25 / 50 | 1,000–5,000 |
| High roller | 100 / 200 | 4,000–20,000 |

Offer the existing 20, 50 and 100 big-blind buy-in buttons at each stake. A cash sitting already underway can finish or cash out after midnight. The schedule controls new admissions.

## Capital Open rules

- Registration opens Saturday at local midnight and closes Monday at local midnight. Use the device-local calendar as in the casino quizzes. Start on demand with the player and 59 named opponents at ten six-seat tables.
- One entry per account per weekend. Key it to that weekend’s Saturday and bind it to the paying character. The 500-gold buy-in grants 2,000 tournament chips. All sixty entrants start equally, for 120,000 chips in play. Tournament chips have no cash-out value. Busting or explicitly forfeiting consumes the entry.
- Start at 10/20 blinds. Trial pace is eight completed hands at the player’s table per level. Trial ladder in small/big blinds is 10/20, 15/30, 25/50, 50/100, 75/150, 100/200, 150/300, 250/500, 400/800, 600/1,200 and 1,000/2,000, increasing further if needed. Advance other tables one hand per tournament round. Reading, writing SQL and time away from the game never advance blinds.
- Resolve each round before moving seats. Keep each table at six or fewer, balance short tables and consolidate at six remaining. For simultaneous busts, rank by stack at the start of the hand. Split prizes across tied places with a deterministic rule for leftover gold.
- The 60 entries fund a 30,000-gold purse. Proposed prizes from first through sixth are **12,000 / 7,200 / 4,500 / 3,000 / 2,100 / 1,200 gold**. Show the payout board before charging. Between hands show players remaining, tables in play, places paid and the next blinds. Announce reaching the money, the final-table move and the player’s finish.
- Offer **Resume** to the owning character after leaving, reloading or crossing into Monday. Weekday cash games can coexist with that saved entry. Finish or forfeit an older entry before registering for another weekend. Record the champion and the player’s finish on the upstairs board. If the player busts early, resolve the remaining field to establish the champion. On confirmed forfeiture, divide the abandoned chips equally among the remaining entrants and resolve the field.

## Build order and acceptance

| Milestone | Work | Acceptance check |
| --- | --- | --- |
| 1. Room and art | Start from the closed and cutaway Aldermoot art in `game/art/landmarks/casino-8.webp` and `casino-8-open.webp`. Sketch the facade, stair, landing and aisles together. Reuse the upper-floor and venue routing in `interiors.js` and `scene_venues.js`. Lay out ten table positions, with four open for weekday play. Expand the footprint to 28×15 and extend the stone and lit bays around the original painted door. Register the new facade, opening and floor masks together. Place the larger parcel farther east along its existing frontage so the dojo roof leaves the casino entrance visible and both can render within the world’s 32 MiB building-canvas budget. Use ten full-size tables with six chairs apiece and seated patrons at most tables. Set them on a wood gallery around a 12×4 railed overlook to the stone floor and downstairs games. | Both exterior states align to the door and footprint. Walk from the street to every active table and back. Reload on the upper floor. Inspect sightlines, collision and tap targets on phone and desktop. |
| 2. Weekday play | Give each upstairs table an ID and blind amount independent of the region default. Reuse the current buy-in, wager controls, regional SQL reads, hand recap and gold settlement. | Play a hand and cash out at each stake. Check all three buy-ins, insufficient funds, a sitting crossing Friday midnight, and downstairs service during the changeover. |
| 3. Tournament engine | Reuse dealing, legal actions, side pots, showdown and bot decisions from `poker.js`. Add tournament stacks, seat rotation, eliminations and a hand-based blind clock. Disable cash-game bot buy-backs. Resolve off-screen tables in bounded batches between hands. | Seeded fields finish with one champion, exactly 120,000 chips and six paid places before tie adjustments. Cover short all-ins, split pots, simultaneous busts, seven-to-six consolidation and heads-up blinds. Measure phone latency between hands. |
| 4. Entry and saved games | Save weekend registration and fee together at account scope, with the owning world and character. Checkpoint stacks, seats, blinds, deal state, player decisions and settlement. Keep this balance separate from the cash-game stack. | Interrupt and retry registration, a hand, a table move, a payout and a board update. A backup restored into a fresh profile resumes the same deal. Verify one debit and prize, character switching, two tabs, backward clock changes, both weekend boundaries and daylight-saving transitions. |
| 5. Balance and release | Measure active play time to the money and to the title, including time to write SQL. Compare profits at several skill levels with capital earnings and major purchases. Tune the entry, payout curve and blind pace from those results. Rehearse a full event on a disposable save and update gameplay and art records when shipped. | Review frontage, stairs, table selection, registration, final table and winners’ board. Run focused rules and browser checks and the exact-commit release gate. Verify the public venue flow and deployed commit/hash. Exercise both schedules with a controlled local clock. |

## Balance measurements

A 36-run seeded model split twelve entries each among a fold/check policy, a call/check policy, and a capital regular’s betting policy. The simulated field reached six seats after 80–98 rounds. Fold/check never earned a prize and lasted 57–76 rounds. Call/check never earned a prize and lasted 1–57 rounds. The regular earned three prizes in twelve entries, with an average net of +1,350 gold. That small sample moves sharply with a single win. It measures these policies without player SQL reads.

At an assumed 25–60 seconds of active play per round, reaching the money takes roughly 35–100 minutes. The slowest measured off-screen round took 68 ms on the development machine. The published campaign study reported median Aldermoot funds of 12,328 gold including the bank, and 12,923 after the Council. A 500-gold entry is about 4% of that capital, a 4,000-gold high-roller buy-in is about one third, and first prize is close to a second endgame bankroll. Keep the listed values for the initial release and compare actual weekend results against this baseline. [Regional economy study](2026-12-01-eight-region-hunting-release.md#carried-campaign)
