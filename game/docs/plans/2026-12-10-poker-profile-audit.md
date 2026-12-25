# Browser-profile audit for the poker diagnostic

This is a focused audit of selector revision `72babe443d803acb413fcd6229ebfad7c392c500` and diagnostic runtime `463acf2b53fa374315413dfa7af47be2a9e4e371`. The diagnostic changes only the straight-mask implementation in `game/src/poker.js`. The proposed matrix below is an engineering recommendation. This change leaves selector and workflow settings as they are.

## Inventory and overlap

Playwright discovery used the six suites and eight scene names in the saved plan. The command used `BW_UI_SUITES` directly because the convenience `--suites` flag adds the canary. The diagnostic changes no case definition or test registration compared with its base.

| Suite | Distinct cases | Listed registrations | After explicit skips | Extra executions beyond one per case |
| --- | ---: | ---: | ---: | ---: |
| Smoke | 1 | 3 | 3 | 2 |
| Scenes | 8 | 24 | 24 | 16 |
| Playability | 10 | 30 | 30 | 20 |
| Venues | 40 | 120 | 120 | 80 |
| Hosted practice | 7 | 21 | 19 | 12 |
| Settlements | 3 | 9 | 9 | 6 |
| Total | 69 | 207 | 205 | 136 |

The installed-package practice case is registered in all three profiles and explicitly skips the two phone profiles in its body. Effective counts assume the other cases reach their bodies. The 136 repetitions are matching titles with overlapping witnesses. Profile-dependent branches, input, rendering and lifecycle give many of them distinct coverage.

## Controls and distance

**C** is touch/mobile Chromium at 844×390 by default. **W** is touch/mobile WebKit at the same default size. **D** is Chromium desktop at 1280×800. C versus D changes emulated input and viewport under the same engine. W versus C compares engines under the same default touch viewport. Cases can override geometry or use a simulated keyboard viewport. None of these profiles is physical hardware.

- **I** covers live controls, accessible names or editor behavior. Match D mouse/keyboard and wider layout to C touch/short layout. W checks independent event, focus or viewport behavior. Case 6 deliberately has multiple phone sizes and a touch-only history action.
- **P** covers screen projection, real routes, contact or collision. D supplies the desktop camera and typical clicks. C supplies the mobile camera/input mapping. W covers the other compositor and event delivery under mobile geometry. Some cases use the same real input helper across all engines.
- **V** covers Canvas/DOM rendering or viewport bounds. D and C cover desktop and mobile size. W gives independent Canvas, layout and font behavior. When a case has an explicit Chromium-only capture, that branch is recorded.
- **J** is an actual multi-step game journey. D covers desktop entry and C mobile controls. W guards the independent editor, pointer events and game-to-browser transitions.
- **S** covers save or document lifecycle along with game UI. D supplies the same-engine desktop control. C and W cover mobile flows, with W providing distinct navigation, font, and storage behavior.
- **G** is an assembled-world data audit. Case 13 calls `measuredTownAudit` after real runtime entry. Its actual audited door, fitting, route and restore results come from in-page world state. It sends no pointer, movement or keyboard input and asserts no pixels, browser persistence or page history after the setup. This is the sole proposed routine reduction.
- **O** is the existing desktop-only installed-package download and offline practice navigation case.

Distance counts named module boundaries from the changed module to the witness, with the case adapter as the final boundary. `2/3 rank` identifies a minimum two-boundary live ranking path through `game.js` and a three-boundary Capital path through `capital_poker.js` where present. `2 room` uses a different Poker export through the UI, such as a room or blind definition. No ranking branch is witnessed. `3+ world†` marks representative scene/world routes that can construct or enter card-room spaces or read bundled poker metadata, such as `Poker.regulars` through `CapitalPoker.name` and `scene_venues`. It does not imply a rank call. A dash identifies no relevant poker witness in the test body. It still shares the ordered browser bundle and can fail on startup. These are code-path observations, not dynamic coverage counters for every statement.

The impact graph also expands whole suites. `cards` selects Smoke, Scenes, Playability, Venues and Settlements. `capitalTournament` selects Playability, Venues, Settlements and Hosted practice. That expansion explains the observed overlap. The poker playability case and the Capital Open journey are the two direct ranking consumers. The latter also integrates real save, resume and payout. Their three-profile witnesses stay.

## Proposed routine matrix

Decision for this iteration. Keep the existing three-profile selection. Two saved invocations do not justify a profile exception. The matrix below records the evaluated option.

For this known rank-only diagnostic, keep C/W/D on all currently three-profile cases except case 13. Keep D for case 13 and the existing desktop-only case 57. Effective executions become **67 C + 67 W + 69 D = 203**, two fewer than 205. Keep all three profiles under existing case applicability for major and nightly verification. Preserve current behavior for mixed, shared, unclassified, geometry, input, persistence or layout changes. Do not infer this exception from a filename alone. A future registered plan needs an explicit reviewed case ID and a fail-closed matrix check.

Case 13’s desktop test retains the real assembled map and existing topology checks. The retained Tallyport arrival, town walk-in, survey landing, dojo study, civic route and canvas scene controls still exercise mobile setup, pointer paths and rendering. The single-case reduction has narrow expected benefit. Desktop can still be the wall-clock critical path. The current audit does not justify removing any entire venue, practice, settlement or general smoke suite by profile.

**Direct caller coverage.** The 69-case baseline had no public picker → poker preset → Run → exit journey. The added hosted-practice case exercises both **Poker · read the table** and **Capital Poker · read the table** through the public picker. It observes a private table being rejected, a correct Capital read on a fixed weekend, the one-read limit, and the ordinary save on return. The baseline inventory below remains the historical comparison. A seeded wheel or straight-flush showdown is still covered through the card Node group and the diagnostic's exhaustive comparison over 8,192 rank masks.

## Moved assertion

The civic venue case previously copied `Geography.roadLinks` verbatim into a browser result and compared all nine pairs. The named Geography Node test pins the same ordered edges and additionally checks immutability. The browser still asserts generated mainland roads, cell clearance, walls, crossings, ferry IDs, real movement and captures. At the audited selector, changes to `game/src/geography.js` select the full core, which includes this Node file. The poker-only six-suite plan does not include the world core group, since Geography is outside the diagnostic change. The audit executed that file explicitly. This moves three identical catalogue checks into one lower-layer execution and does not remove any browser case.

## Per-case witnesses

| ID and baseline location | Discovered case | Distinguishing witness | Poker distance | Routine proposal |
| --- | --- | --- | --- | --- |
| 1 · playability checks:50 | commented queries survive Format, grading, and sandbox execution | I · Editor focus, Format, commented SQL through the encounter and sandbox adapters. | — | C/W/D |
| 2 · playability checks:132 | combat errors remain readable, correct attacks win, and loot can be banked | J · Readable combat errors, real actions, victory, loot and bank settlement. | — | C/W/D |
| 3 · playability checks:247 | death protects insured and blessed gear and dropped equipment can be recovered | J · Death settlement, protected gear and recovery using game controls. | — | C/W/D |
| 4 · playability checks:271 | fishing, dungeon keys and chest, and dojo practice remain playable | J · Fishing, real dungeon entry/key/chest, then a teaching encounter. | — | C/W/D |
| 5 · playability checks:344 | blackjack grades the count query without reading the shoe or changing the wager | I · Blackjack’s wager, public count editor and result panel; touch uses a narrow viewport. | 2 room | C/W/D |
| 6 · playability checks:409 | poker grades a commented rehearsal and keeps private cards outside SQL | I · Poker wager controls, focus, portrait/short landscape hit checks, SQL privacy, showdown and hand history. | 2/3 rank | C/W/D |
| 7 · playability checks:543 | optional town work retries, switches route, reloads and pays once | S · Retry and switch a real work route; restore and receive the payment once. | — | C/W/D |
| 8 · playability checks:614 | quest notices reach the named workers in the eight town layouts | J · Eight ordinary contact prompts resolve to their correct workers. | — | C/W/D |
| 9 · playability checks:644 | Tallyport sponsorship through varrick can be deferred and accepted once | J · First sponsorship route exposes a choice and accepts it exactly once. | — | C/W/D |
| 10 · playability checks:644 | Tallyport sponsorship through hesper can be deferred and accepted once | J · Alternate sponsorship route exposes the corresponding choice and accepts once. | — | C/W/D |
| 11 · venues checks:14 | venues · the dojo west stair rail clears the gallery wall in both directions | P · Collision and real walking on both sides of the west stair rail. | — | C/W/D |
| 12 · venues checks:136 | venues · the regional gallery floor and Aldermoot apartment clear foreground geometry | P · Gallery and apartment visual geometry, floor transitions and foreground occlusion. | 3+ world† | C/W/D |
| 13 · venues checks:288 | venues · Tallyport survey registers every door bay, landing, working fitting and attendant | G · Generated lots, door bays, installed fittings, staffed collision, floor restoration and path reach. | — | D proposed |
| 14 · venues checks:294 | venues · all eight towns have correctly staffed and furnished public buildings | P · 56 public roles, real approaches and fittings; Chromium also captures all regional infirmaries. | 3+ world† | C/W/D |
| 15 · venues checks:357 | venues · civic layouts have real open space and preserve existing roads and site IDs | P · Generated civic open space, real road paths, court and wall crossing, physical round trip; Chromium also captures street views. | 3+ world† | C/W/D |
| 16 · venues checks:442 | venues · the joystick opens a real door, reveals the infirmary and triggers one cue each way | P · Real joystick reaches the door and returns, with one audio cue each way and visible infirmary. | — | C/W/D |
| 17 · venues checks:512 | venues · old gallery saves recover inside the inset dojo and the upper wall stops real input | S · Historical room restoration from saved coordinates and actual upper-wall collision. | — | C/W/D |
| 18 · venues checks:543 | venues · the rounded dojo flank stops and deflects diagonal input on both sides | P · Real diagonal stepping deflects at both sides of a rounded wall. | — | C/W/D |
| 19 · venues checks:571 | venues · a returning player can walk from a former dojo floor tile to the painted entrance | P · The old dojo floor tile can reach the new painted entrance through movement. | — | C/W/D |
| 20 · venues checks:588 | venues · the second beginner student has an open teaching approach beside the dojo stair | P · Occupied approach to the second student by the stairs remains open in the real map. | — | C/W/D |
| 21 · venues checks:616 | venues · the first dojo uses modular construction and Odalys still teaches | I · Modular room and first student lesson, including actual prompt and controls. | — | C/W/D |
| 22 · venues checks:665 | venues · a physical stair restores its upper room and returns to the same town view | S · Physical stairs lead to the saved upper room and return to its original town view. | — | C/W/D |
| 23 · venues checks:732 | venues · Wool Bank blocks its drawn wall and admits players through the doorway | P · At narrow phone size, the drawn bank wall blocks walking and its door admits the actor. | — | C/W/D |
| 24 · venues checks:758 | venues · Odalys teaches from one place inside the dojo | I · One actual teaching station and its selection/input affordances. | — | C/W/D |
| 25 · venues checks:842 | venues · town 1 has walk-in landmarks and connected floors | P · Tallyport landmark entrances, actual connected landing/floor routes and return. | 3+ world† | C/W/D |
| 26 · venues checks:842 | venues · town 2 has walk-in landmarks | P · Brackwater landmark entrances, contact and real walking. | 3+ world† | C/W/D |
| 27 · venues checks:842 | venues · town 2 has connected floors | P · Brackwater landing and floor connections via the engine. | 3+ world† | C/W/D |
| 28 · venues checks:842 | venues · town 3 has walk-in landmarks | P · Haverly landmark entrances, contact and real walking. | 3+ world† | C/W/D |
| 29 · venues checks:842 | venues · town 3 has connected floors | P · Haverly landing and floor connections via the engine. | 3+ world† | C/W/D |
| 30 · venues checks:842 | venues · town 4 has walk-in landmarks | P · Four Fords landmark entrances, contact and real walking. | 3+ world† | C/W/D |
| 31 · venues checks:842 | venues · town 4 has connected floors | P · Four Fords landing and floor connections via the engine. | 3+ world† | C/W/D |
| 32 · venues checks:842 | venues · town 5 has walk-in landmarks | P · Cinderwick landmark entrances, contact and real walking. | 3+ world† | C/W/D |
| 33 · venues checks:842 | venues · town 5 has connected floors | P · Cinderwick landing and floor connections via the engine. | 3+ world† | C/W/D |
| 34 · venues checks:842 | venues · town 6 has walk-in landmarks | P · Region 6 landmark entrances, contact and real walking. | 3+ world† | C/W/D |
| 35 · venues checks:842 | venues · town 6 has connected floors | P · Region 6 landing and floor connections via the engine. | 3+ world† | C/W/D |
| 36 · venues checks:842 | venues · town 7 has walk-in landmarks | P · Region 7 landmark entrances, contact and real walking. | 3+ world† | C/W/D |
| 37 · venues checks:842 | venues · town 7 has connected floors | P · Region 7 landing and floor connections via the engine. | 3+ world† | C/W/D |
| 38 · venues checks:842 | venues · town 8 has walk-in landmarks | P · Aldermoot landmark entrances, contact and real walking. | 3+ world† | C/W/D |
| 39 · venues checks:842 | venues · town 8 has connected floors | P · Aldermoot landing and floor connections via the engine. | 3+ world† | C/W/D |
| 40 · venues checks:835 | venues · Tallyport dojo study is reachable from the street and back | P · Native walking to the Tallyport study, nameplate, lesson entry and exit. | — | C/W/D |
| 41 · venues checks:842 | venues · Tallyport service floors connect to their surveyed landings | P · Actual Tallyport service-floor routes match surveyed landings. | 3+ world† | C/W/D |
| 42 · venues checks:1110 | world scenery · shrubs and shallow ponds admit the hero while the Bilge landmark stops the feet | P · Continuous movement through shrubs/shallow ponds and collision against exterior masonry. | — | C/W/D |
| 43 · venues checks:1176 | venues · named waters are offshore and the pier opens through water alone | P · Named offshore waters, wet pier route and separation from walking terrain. | — | C/W/D |
| 44 · venues checks:1203 | venues · the north pier fascia follows the deck and descends vertically to the water | V · Deck and fascia pixel geometry at the north pier. | — | C/W/D |
| 45 · venues checks:1232 | venues · measured vessels have painted decks, upright masts and registered quay landings | V · Measured deck, mast projection and registered quay landings. | 3+ world† | C/W/D |
| 46 · venues checks:1310 | venues · public quay reaches Chandlers’ Lane beside the Netmaker | P · Public quay path reaches the lane next to the correct building. | — | C/W/D |
| 47 · venues checks:1320 | venues · rendered harbor basins are deep while neighboring natural coast is shallow | V · Rendered harbor depth/shore distinctions and their sampled geometry. | — | C/W/D |
| 48 · venues checks:1395 | venues · casino exam areas, a resumed paid round and free Ledger review | S · Dealer menu, paid and free exam selections, reload, balance, review and narrow-layout check. | 2 room | C/W/D |
| 49 · venues checks:1457 | venues · Aldermoot poker floor, weekday buy-in and weekend hand resume | S · Native casino floor access, four cash stakes, Capital hands/SQL, resume, entry fees and terminal payout. | 2/3 rank | C/W/D |
| 50 · venues checks:1621 | venues · lit measured doorways and a full-height foreground wall respond to the circular reveal | V · Measured entry lighting and exterior wall cutaway/reveal. | 3+ world† | C/W/D |
| 51 · hosted practice checks:97 | hosted practice picker, valid routes and two volatile characters preserve live save and preferences | S · Two practice documents, native picker, history and saved preferences; sandbox fonts and real error checks. | — | C/W/D |
| 52 · hosted practice checks:216 | hosted practice uses the real contract grader and leaves the receipt until the player runs SQL | I · Real practice contract entries, SQL grader controls and a paid result only after Run. | — | C/W/D |
| 53 · hosted practice checks:260 | hosted practice shares a readable SQL workspace across phone rotation | I · Named editor, real text/caret, keyboard occlusion, rotation, scroll and exit. | — | C/W/D |
| 54 · hosted practice checks:364 | hosted practice opens the ropewalk form with a physical direction | P · Native directional input reaches a specific practice workbench and opens its form. | — | C/W/D |
| 55 · hosted practice checks:381 | hosted practice switches from an open contract to live combat through Activities | I · Activities switches from an active contract to live combat, including its real UI. | — | C/W/D |
| 56 · hosted practice checks:426 | hosted practice ignores an active cloud and hot adapter | S · Volatile practice ignores live account adapters while normal controls remain available. | — | C/W/D |
| 57 · hosted practice checks:458 | installed package navigates into practice with networking disabled | O · Installed service-worker package enters sandbox with the network disabled and retains saved identity. | — | D existing |
| 58 · settlements checks:93 | settlements · all eight towns connect three independent dealers and an actual stable to their public streets | P · All eight active venue street routes, live tile occupancy and real walks to hand-picked dealer approaches. | 3+ world† | C/W/D |
| 59 · settlements checks:145 | settlements · a street sign identifies its games and a player walks to each table | P · Canvas-sign hit testing, actual walking to each dealer, and correct game sheet and exit. | 2 room | C/W/D |
| 60 · settlements checks:215 | settlements · the working stable and town paving are visible from their registered positions | V · Working stable and road paving from registered positions. | — | C/W/D |
| 61 · ui checks:67 | a player can create, query, navigate, export, import, and reload | S · Normal creation, editor, map, movement, export, import and character reload. | — | C/W/D |
| 62 · ui checks:79 | visual scene: title | V · Title shell, complete image loads and viewport overflow. | — | C/W/D |
| 63 · ui checks:79 | visual scene: tallyport | V · Tallyport canvas, images and viewport boundaries. | 3+ world† | C/W/D |
| 64 · ui checks:79 | visual scene: fight | I · Visible combat panel and viewport bounds. | — | C/W/D |
| 65 · ui checks:79 | visual scene: bag | I · Bag open/close/reopen, correct active state and no coach overlay. | — | C/W/D |
| 66 · ui checks:79 | visual scene: paperdoll | V · Rendered equipment paperdoll canvas and viewport boundaries. | — | C/W/D |
| 67 · ui checks:79 | visual scene: dungeon | V · Dungeon canvas boot, images, active level and viewport bounds. | — | C/W/D |
| 68 · ui checks:79 | visual scene: dojo | V · Dojo canvas boot, images, hall state and viewport bounds. | — | C/W/D |
| 69 · ui checks:79 | visual scene: interior | P · Interior capture, character arrival, visible geometry and secondary Aldermoot palace entry. | 3+ world† | C/W/D |
