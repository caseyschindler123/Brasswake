# Progression redesign — combat and regional evidence

Planning evidence, December 7, 2026. Source reference `1403f182`. Times are simulated elapsed play hours.

## Campaign outcomes

| Build / route | L2 min | L5 h | L10 h | L25 h | L40 h | First Council h | L50 h | After Council h |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| swords / optimal | 12.0 | 7.3 | 11.8 | 26.9 | 46.2 | 51.1 | 57.1 | 5.9 |
| swords / casual | 12.0 | 7.4 | 12.4 | 32.9 | 52.5 | 57.8 | 63.6 | 6.0 |
| fencing / optimal | 9.8 | 3.9 | 7.7 | 19.5 | 33.5 | 38.8 | 43.8 | 5.0 |
| fencing / casual | 9.8 | 3.9 | 8.5 | 26.0 | 41.5 | 47.2 | 52.1 | 4.9 |
| archery / optimal | 13.5 | 2.5 | 7.3 | 24.9 | 46.1 | 52.6 | 59.0 | 6.4 |
| archery / casual | 13.5 | 3.4 | 9.5 | 32.8 | 56.0 | 63.1 | 69.7 | 6.4 |
| magery / optimal | 13.5 | 2.6 | 8.3 | 27.7 | 50.4 | 56.3 | 62.9 | 6.6 |
| magery / casual | 13.5 | 4.2 | 11.1 | 41.0 | 66.3 | 72.3 | 78.3 | 6.7 |
| thief30 / optimal | 13.7 | 3.0 | 6.3 | 18.2 | 32.4 | 38.6 | 43.2 | 4.6 |
| thief30 / casual | 13.7 | 1.9 | 6.7 | 25.2 | 40.8 | 48.6 | 53.2 | 4.7 |
| thief20 / optimal | 33.5 | 3.8 | 7.5 | 19.3 | 33.5 | 39.7 | 44.2 | 4.6 |
| thief20 / casual | 42.6 | 4.4 | 9.3 | 27.5 | 43.1 | 48.7 | 53.3 | 4.7 |
| mixed / optimal | 12.0 | 7.3 | 11.8 | 26.9 | 47.3 | 53.6 | 59.4 | 5.8 |
| mixed / casual | 12.0 | 7.4 | 12.7 | 32.6 | 52.3 | 58.6 | 64.1 | 5.9 |

Each cell is the median of seeds 1729–1731. Every one of the 42 journeys cleared all eight regions. Under this coached route, primary combat skill reaches 100 at L50 in these priority allocations. L5 is the first opportunity for a primary rank of 50 on the four specialist builds. Thief builds start lower and must also concentrate their new points in Fencing. Threshold, technique eligibility and first subsequent use are separate events. The study counts eligibility, without simulating technique acquisition or activation.

## XP bonuses across the whole journey

| Policy, two matched seeds per specialist | L5 h | L25 h | Council h | L50 h |
| --- | --- | --- | --- | --- |
| optimal / none | 2.6 | 26.6 | 54.6 | 61.4 |
| optimal / standard | 2.6 | 25.7 | 52.2 | 58.4 |
| optimal / max | 2.1 | 23.7 | 49.6 | 55.5 |
| casual / none | 3.9 | 36.3 | 66.1 | 72.8 |
| casual / standard | 3.9 | 34.0 | 62.3 | 68.4 |
| casual / max | 2.7 | 32.2 | 59.6 | 65.4 |

## Regional measurements

Focused specialist medians, twelve journeys, combining all four disciplines. Arrival captures follow the town visit. Clear captures follow the Examiner and restock. Kill counts and gross hunt gold cover regional hunts to departure, including the post-Council hunt in R8. XP/h is the median regional gain, including story bonuses, divided by elapsed regional hours. Gold/h counts gross hunt gold alone. Native counts are placed instances in one deterministic world, before any proposed changes, grouped as open field + wildlife / lairs / named hunting ground / dungeon.

| Region | Native instances | Arrive → clear L | Main rank at clear | Weapon material tier at clear | Hunt kills | XP/h | Hunt gold/h | Travel min |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 140/16/5/122 | 1 → 4.5 | 49 | 1 | 24 | 226 | 143 | 27 |
| 2 | 147/10/7/122 | 4.5 → 9 | 58 | 1 | 63.5 | 556 | 453 | 45 |
| 3 | 136/10/5/130 | 9 → 13 | 63 | 1 | 58 | 640 | 354 | 50 |
| 4 | 140/15/5/120 | 13 → 20.5 | 70.5 | 2 | 168 | 1241 | 884 | 103 |
| 5 | 139/18/12/126 | 20.5 → 28 | 78 | 2 | 163 | 1390 | 610 | 123 |
| 6 | 137/13/5/121 | 28 → 33.5 | 83.5 | 3 | 136 | 1700 | 848 | 97 |
| 7 | 137/12/5/119 | 33.5 → 39 | 90 | 3 | 140 | 2516 | 1209 | 96 |
| 8 | 138/18/6/125 | 39 → 42 | 95 | 3 | 280 | 2871 | 1056 | 151 |

## Regional encounters

Prior native study, three geometry-independent numbers for each named hunting ground. XP uses the revised formula. Q is mean submitted queries per start on a reset, prepared Candidate C arriving swords character. Expected rotation ceiling = awarded XP × wins/starts ÷ (mean native fight time + 30 s search per start), throttled by assumed mean outdoor cooldown 225 s divided by the available copies of each target. The table reports the best *single* species available within the named ground. This deliberately excludes supply trips and failed-attempt recovery. It measures why players might choose a quarry, separate from realized regional rates above.

| Ground | Slots | XP/kill range | Best rotation species | Q/start | XP/h ceiling | All other regional fights (distinct encounter groups) |
| --- | --- | --- | --- | --- | --- | --- |
| The Split Weir | 5 | 1–1 | Shore Crab | 3.2 | 37 | 42 |
| The Bog-Iron Wash | 7 | 3–14 | Reedback Leech | 3.2 | 448 | 42 |
| The Crooked Dovecote | 5 | 9–9 | Hill Gremlin | 2.3 | 413 | 43 |
| The Lantern Ferry | 5 | 18–19 | Lantern Ghost | 2.3 | 872 | 44 |
| The Cracked Kiln | 12 | 10–98 | Slag Ram | 5.4 | 1657 | 47 |
| The Bell Sink | 5 | 9–19 | Violet Shade | 1.4 | 912 | 38 |
| The Fallen Weather Spire | 5 | 74–74 | Frost Harpy | 2.6 | 3148 | 40 |
| The Spoiled Paper Mill | 6 | 103–114 | Ink Ooze | 2.7 | 4297 | 47 |

## Prepared fight repeatability and HP sensitivity

Each cell gives victories out of 48. Three revised focused campaign clear states per discipline, sixteen paired native fight seeds each. Resources start full with three draughts and ordinary earned equipment. Ranged disciplines kite. Reducing encounter HP by 10% is the sole sensitivity change. These are conditional rematches using first-win gear and skill, including any points earned on that victory.

| Fight (baseline → reduced HP) | Swords | Fencing | Archery | Magery |
| --- | --- | --- | --- | --- |
| The Drowned Knight / clear | 13 → 18 | 22 → 27 | 47 → 48 | 48 → 48 |
| The River Kraken / clear | 32 → 37 | 48 → 48 | 34 → 40 | 33 → 43 |
| The Frost Warden / clear | 39 → 45 | 48 → 48 | 25 → 36 | 43 → 47 |
| The Frost Sphinx / clear | 38 → 40 | 48 → 48 | 31 → 38 | 46 → 47 |
| The Council / clear | 48 | 48 | 48 | 48 |
| The Council / finish | 48 | 48 | 48 | 48 |

## Post-50 reward and mastery exposure

Fixed L50 inventory from three focused journeys per discipline. At each bracket boundary raise primary skill one point per earned level with its sequential scroll, add up to ten to the primary stat, leave secondary skills at L50. Simulate sixteen fights per state and target with the same SQL settings. Rotation cycles Paper Wraith → Tome Golem → Redactor and averages their wins and elapsed time plus 35 seconds search per fight; then charges a further 20% of elapsed play time to travel, restock and recovery. This is a conditional opportunity estimate. Advanced purchases, loot hunting, travel between different maps, death recovery beyond that allowance and skill training in alternative builds change these totals. Use representative level at the start of each bracket. Compare to measured R8 campaigning before raising drop prices.

| Bracket start | Rotating XP/h S / F / A / M | Additional XP | Cumulative additional hours from L50 S / F / A / M | Borrower’s Wraith wins /48 S / F / A / M |
| --- | --- | --- | --- | --- |
| 50 | 2942 / 3483 / 2604 / 2677 | 25000 | 8.5 / 7.2 / 9.6 / 9.3 | 0 / 0 / 0 / 0 |
| 55 | 3268 / 3738 / 2901 / 2932 | 30000 | 17.7 / 15.2 / 19.9 / 19.6 | 0 / 0 / 0 / 0 |
| 60 | 3488 / 4067 / 3148 / 3202 | 37500 | 28.4 / 24.4 / 31.9 / 31.3 | 0 / 2 / 0 / 0 |
| 65 | 3769 / 4226 / 3384 / 3378 | 50000 | 41.7 / 36.3 / 46.6 / 46.1 | 42 / 48 / 26 / 35 |
| 70 | 3924 / 4245 / 3537 / 3433 | 0 | 41.7 / 36.3 / 46.6 / 46.1 | 48 / 48 / 48 / 48 |

## Experimental rules and interpretation

[The allocation schedule](2026-12-07-progression-level-table.md) gives the candidate cumulative thresholds. The first fifty levels cost 93,000 XP. For every credited creature death in this simulation the base award is `max(1, round(98 × (max(1, encounter.diff) / 90)^2.35))`. Read the resolved profile for the actual instance and floor. Award once for its defeated life. Apply bonuses to base awards and round once more. The first regional Examiner wins add fixed bonuses of 50, 100, 150, 200, 250, 300, 350 and 600 XP. R8's 600 is the Council reward. These awards total 2,000 and never multiply. The ranked dojo master gives zero repeatable kill XP. The pre-story-bonus level for a first Council victory was 42–43 in all 42 coached standard journeys. The native-prerequisite comparison below instruments both sides of the award. Supporting and profession characters can earn all 93,000 without a story clear.

The standard arm uses one quarter of the equipped learn percentage, capped at +10%. For example, 20 total learn gives +5% XP. Recommend the better of an active study scroll or a study furnishing for +2.5%, a rested reserve for +2.5%, and a combined ceiling of +12.5%. The maximum arm grants +12.5% on every kill from the first fight, an upper bound on sustained play. Reserve consumption should follow eligible unboosted XP and stop while logged out. Compare an equipped learning item against the damage, defense or supply economy it displaces. The unconditional maximum arm tests the bonus magnitude, not this gear trade or the price of uptime.

Character packages use 70 starting skills and 120 attributes. The warrior starts 40 Swords / 30 Healing, the mage 40 Magery / 30 Alchemy. Fencing and Archery specialists substitute their primary into the warrior package for comparison. The thief30 arm starts 30 Fencing / 25 Stealing / 15 Hiding; thief20 starts 20 Fencing / 20 Stealing / 20 Hiding / 10 Stealth. Both use 35 STR / 60 DEX / 25 INT. Recommend thief30 as the combat-accessible option. The hybrid diverts 23% of new points to Farming and 12% to Harvesting while still earning XP solely through the staged combat campaign. A funded hybrid receives +10 combined points immediately as a deliberately extreme hand-me-down scenario. Its median L50 times were 61.2 / 65.5 hours focused/casual against 59.4 / 64.1 without the gift. A bigger budget did not guarantee a faster trip in these seeds. That comparison measures neither affordability nor noncombat labour.

The equipment experiment enforced material tiers VI–VII at L20 and VIII+ at L32 on ordinary combat weapons, armor and shields. Ownership was retained on loot. This model skipped vendor consideration of ineligible gear and exempted unique/trophy items. Production should still permit purchase and craft, preflight restoration of loadouts, and classify exceptional items individually. Median earned material ranks 1–3 explain why a high-tier gate alone cannot repair an early difficulty spike. Use seeded twink, low-income and crafted-gear cases as well as natural inventories during integration.

Time includes SQL, travel, active movement/combat, simulated death recovery and supplies. Native campaign policy uses 20 seconds per submission, a 10% error rate, eight encounters per outing, 60/90 seconds to surface/dungeon, 45 extra seconds per dungeon depth, 15 seconds between fights, 180 seconds after death and 120 seconds between regions. Focused routes select skill-matched foes and back off after setbacks. Casual routes divert about 25% of outings outdoors and try deeper fights about 15% of outings when available. They use the same answer speed. These are route policies, not labels for SQL aptitude. Campaigns model ordinary dungeon cooldowns, a stocked starting weapon, native gold/loot, native restocking and a basic combat policy. Surface opportunities are sampled more freely than the map allows. The scheduler checks trials from six skill ranks below their opposed rating and repeats loss-making attempts. Those choices explain part of the observed time. The regional availability variant adds Deep Shade and Barrow Golem to the outdoor target pool in R6 as a proxy for two Bell Sink replacements. It does not physically move those instances. Three creation seeds cannot establish tails for real players.

## Skill-based control, Fencing and first techniques

Historical practice-based controls used the same native campaign policy, with primary skill 100 as the terminal milestone. On matched seeds 1729 and 1730, old-system median hours to 100 for Swords/Fencing/Archery/Magery were 55.6/41.7/57.9/57.7 focused and 66.0/56.7/72.8/88.4 casual. The old system already had a large discipline spread. The proposed common progression makes it visible through character levels and rewards. The broader earlier study estimated 56.9h focused and 74.4h casual with 1,065 and 1,327 median kills respectively under its control policy. Keep cohort definitions attached to those figures. A specialized player can clear much faster than a pooled target suggests.

Fencing receives three 6–10 base strikes per exchange. Swords receives two 9–13 strikes. The damage formula adds skill/8 to **each** strike and basic recoveries are 1.15s and 1.5s respectively. At skill 100 and equal accuracy, equipment and modifiers, the two exchanges average 61.5 and 47 damage before rounding. Shorter fights also save SQL submissions, draughts and failed trial attempts. In seed 1729, a focused fencer killed 1,038 hunt targets, spent 29.0h answering SQL and died five times. The swordsman killed 1,029, spent 41.2h answering and died 29 times. More analysis should discriminate recovery and attack math from gear and routing. [Weapon rolls](../../src/battle_rules.js) · [Damage calculation](../../src/equipment_rules.js) · [Recovery and techniques](../../src/techniques.js)

Matched Fencing-only tests changed its damage term from skill/8 to two-thirds of that term, then half of it, without changing displayed rank, accuracy, third strike, attack recovery, XP rewards or timings. The two-thirds version produced 50.7 / 57.9h to L50 focused/casual. The half version produced 56.9 / 65.4h, all six campaigns cleared and all six reached their first Council win at L43. Use the half-scale candidate in the next full matrix. Audit backstab, fixed-thrust/technique multipliers, light/heavy variants, unarmed substitutions, PvP and the existing .62 specific Fencing modifier on Aldermoot ranked bouts before approving the change. Ensure the quick three-strike feel survives. Revalidate the basic/technique mix and retained non-level-system fights before applying a shared damage-rule change. An XP penalty based on the killer's weapon would also punish undergeared rogues and invites weapon swaps on the last hit.

The R1 scheduler tried story trials prematurely. In a paired model delaying the warrior's first keeper/dojo attempts until combat skill 50, Swords hit L5 at 2.11/2.33/2.19 hours, versus 7.26/6.35/8.4 under the eager route. L50 medians became 53.1 vs 57.1h. Use this as evidence for directions, efficient starter quarry and trial messaging; avoid a new mandatory rank gate. R1's skill-based guard makes a 10% blanket HP reduction ineffective for many melee characters while already successful ranged builds win almost every time.

In a separate onboarding experiment the first safe restock after L5 and rank 50 teaches and equips the signature via native Techniques.learn and Techniques.equip, and the next battle requests it through the native controller. All 24 specialist journeys completed the first action at L5. Median hours to first actual use for Swords / Fencing / Archery / Magery were 7.43 / 4.18 / 2.86 / 2.83 focused and 7.59 / 4.09 / 3.68 / 4.57 casual. These use Cross Cut, Stop Thrust, True Shot and Frost Dart respectively. Safe restock is a proxy for finding and visiting the teacher, so include a phone playthrough measuring the actual route, cost and reading time. Separate learned, equipped, submitted and successfully resolved timestamps in telemetry. Tutorial direction and optional new guidance must be tested in the same campaign as the damage adjustment before freezing budgets.

## Eight regional decisions

The actual cartographer navigator on a fresh developer world returned the following route distances in steps, measured from each regional cartographer. An em dash means no registered destination of that named camp ID in the catalog. Every registered destination here returned a route. The three outdoor columns correspond to the regional named ground and two lairs from the census, in catalog order.

| Region | Dungeon stair | Named ground | Lair A | Lair B |
| --- | ---: | ---: | ---: | ---: |
| Tallyport | 92 | — | 164 | 161 |
| Brackwater | 48 | 98 | — | — |
| Haverly | 97 | — | — | — |
| Four Fords | 76 | — | 201 | — |
| Cinderwick | 85 | 45 | 77 | 104 |
| Kell | 85 | — | — | — |
| Highwatch | 50 | — | — | — |
| Aldermoot | 58 | — | 241 | 231 |

Fifteen of 24 named camps did not register. The cartography loop selects territories with a truthy species value and skips the camp if that list is empty, while the census includes placed creatures identified by template. Resolve canonical species from both representations, keep stand-off approaches, then test the navigator for all 24, each accessible floor entrance and a safe fallback when live occupancy blocks the last tile. Do not publish estimated map-path distances for unresolved destinations. NPCs can give a place name, nearby landmark and difficulty evidence even before a map is purchased. [Hunting destinations and route resolver](../../src/scene_cartography.js)

1. **Tallyport.** Keep the five Split Weir crabs/gulls and guaranteed first credit. Each gives one XP, the best single-species estimated ceiling is just 37 XP/h, and five local creatures supply a safe place to learn targeting. Point players next to the three Cove Sentries (diff 35, 11 XP) and two Hookmen (39, 14 XP) in Smugglers' Cove. The Cove is 164 route steps away. A Sentry and Hookman rotation has several times the beginner yield, while the Drowned Knight remains riskier for melee. Offer the directions after the first verified kill and when rank plateaus, with supply/retreat advice at the dungeon stair. Retain the Admiral as an explicit return trip.
2. **Brackwater.** Bog-Iron Wash has seven placed creatures, a marked improvement over the Weir. Show Marsh Goblin/Fen Toad → Reedback Leech → dungeon guard progression, and the 48-step dungeon alternative. Leave the optional deep Keeper of the Black Weir at current strength. Lair leaders are viable first-arrival fights, but an eight/fifteen-minute guard/leader reset cannot support a single-target recommended loop.
3. **Haverly.** Crooked Dovecote offers five creatures at nine XP each and little progression within the ground. Guide players through the Bandit Fort or Hill Raiders to Barrow Soldiers near the dungeon entrance. Expose the Dovecote as a safe hunt and populate missing hunt routes before changing density. Reserve an optional replacement of one ground creature with a stronger native local species for a separate tested variant if telemetry shows poor alternatives after navigation works. The Pallbearer is later mastery content for an arriving build.
4. **Four Fords.** The Lantern Ferry's five local enemies give 18–19 XP. Signpost the Marauder War Camp, 201 route steps, and the much nearer dungeon. Against the River Kraken a prepared clear-state archer won 34/48, warrior 32/48 and mage 33/48, versus 48/48 for Fencing. A 10% HP cut moved these to 40/37/43 and 48. Keep base numbers for first integration, then reconsider a narrow Kraken reduction if a broader prepared cohort remains below its target and the journey cost makes retries onerous.
5. **Cinderwick.** Preserve the Cracked Kiln's twelve-slot ladder of Beetle/Spider, Golem, Slag Ram, Kiln Sentinel and Foundry Juggernaut. Its diff rises from 34 to 90, with 10–98 XP. The Ram, not the Juggernaut, was the stronger expected hour for an arriving sword specialist. The Juggernaut won only 14 player victories per 24 attempts, while the Ram/Sentinel were 24/24. Keep the Dragon Roost signposted as a return challenge, with Red Dragon 0/24 across each arriving discipline in the older matched matrix. Mark Wyvern Cliffs as the accessible step; preserve the Foundry Master as optional content.
6. **Kell.** Keep Bell Sink at five slots. Replace one of two Cave Ghouls and one of three Violet Shades with a single Deep Shade and a single Barrow Golem at the far side. Preserve one Ghoul/two Violet Shades on entry. Diffs 32,45,69,72 produce 9,19,52,58 XP respectively. Both new choices were 24/24 for arriving swords in the prior surface matrix. Publish the map approach, indicate the deeper pair's range, preserve Troll Warchief and Spider Broodmother challenge/rewards, and test two simultaneously active melee enemies and safe exits on the fitted terrain. No general mob-density increase is supported.
7. **Highwatch.** Five Weather Spire targets give 74 XP and dungeons are only 50 steps from the cartographer. The first-clear archer's Warden/Sphinx rematches were 25/48 and 31/48; Fencing passed 48/48 for each. Cutting both HP totals by 10% raised Archery to 36/48 and 38/48. Keep the Sphinx fight and warning; test archer positioning, room geometry, retreat and supplies against the Warden first. Frost Giant/Great White Wolf and the White Hart can be goals for a prepared returning player.
8. **Aldermoot.** Keep the six Paper Mill enemies, the expensive longer Barracks/Archive routes and short 58-step dungeon route. Prepared players can rotate between Ink Ooze, Paper Wraith, Tome Golem and Redactor instead of cycling a single leader. Current first-clear Council rematches are very reliable for prepared specialists. Repetition must award ordinary eligible kill rewards and zero additional story bonus. Keep the Clockwork Archivist, Borrower’s Wraith and post-100 encounters visibly optional. The latter becomes viable around L65/rank115 with an earned L50 equipment set. It took zero wins at rank100 across four disciplines and three states each.

The native multi-enemy corridor control (two arrival states × twelve trials per discipline) found a Barnacle Guard with an additional Cove Sentry could turn 3/24 isolated prior-candidate Fencing wins into 0/24. The other R1 disciplines already struggled in that single geometry. One tested first-floor pair in each of R2–R8 yielded 24/24 across all four prior-candidate disciplines in isolated and paired starts. These are specific pulls with prepared state. Recheck patrol intersections, kiting sightlines, doorway blockers and withdrawals under final rules in more rooms, particularly near the proposed Kell replacement. Fitted-world live scene respawns are 150–300 seconds for ordinary surface camps, 480 for lair guards, 900 for leaders, 300 for ordinary dungeon, and 900 for important dungeon kills. Treat travel, competition and available fresh lives as supply constraints when pricing XP and drops. [Surface respawns](../../src/scene_b.js) · [Persistent dungeon cooldowns](../../src/dungeon_progress.js)

## Coordinator acceptance and repeatability

Start the next campaign matrix with this table of XP, early guard guidance, actual learned/equipped first moves, the half-scale Fencing damage term, the two physical Kell replacements and fitted-world chart routing together. Re-run native skill-based control and proposed rules on at least 30 common seeds per discipline/style. Separate Iron-class creation, normal earned inventory, optimized learning gear and handed-down best gear. Sweep query submission at 12/20/35 seconds, SQL mistakes at 0%/10%/25% and at least one support-first and underfunded build. Report completed/attempted journeys and censored attempts, median and 10th/90th percentiles, first Council arrival/win, rematch, L50, after-Council time, action submissions, deaths, net gold, actual signed-in time and kill counts. Preserve the readiness/technique policy in the control comparison and include the historical production policy in a separate arm. Pair outcomes per campaign seed and cluster uncertainty by seed, since many fights reuse one earned inventory. Test a profession-only cohort without story bonuses and a casual returning player who has yet to do any dojo.

Suggested launch conditions for Casey's review: specialist cohort median 57–62h focused / 70–75h casual; median first Council L41–43; median Council-to-L50 gap 6–8h; no discipline's median elapsed time differs from the cohort median by over 15% without an explicit design exception. All starters need a viable combat or profession path. Verify the four signature actions are taught/equipped/used at first eligible safe visit and that novice paths to L5 do not repeatedly strand players in failed trials. Record time spent at the teacher/dojo and three real first-time SQL players' observed wall-clock onboarding before setting a first-use hour gate. Test 8 staircase and 24 named chart routes end to end, including navigation after scene reload and optional danger labels independent of color. No mass enemy HP adjustment has met this gate. Review optional bosses separately from story progression. Compare trade-offs at equivalent earned inventory and skill as well as equivalent level and elapsed time.

The scout cohorts pass the Council-level target. Some disciplines and the pooled casual cohort miss the time target, and the first clear-to-L50 tail is closer to five hours for Fencing than seven. Try regional routing, Fencing damage and final-bracket pacing first. Preserve the 93,000 budget until a matched integrated run measures the trade. Item availability and access to a reliable high-tier activity also bound post-50 time; the bracket table grants access and separates XP-limited time from time spent seeking a tome or funding a purchase. At levels 55/60/65/70, 105/110/115/120 requires the eligible skill's matching sequential scroll, full investment and enough combined budget.

Reproduction uses the walkable world and fitted map navigator, [native campaign runner](../../test/balance/two-region.cjs), [battle engine](../../test/balance/engine.cjs), [opponent catalog](../../test/balance/catalog.cjs), [trial profiles](../../src/slice_trials.js) and existing deterministic prior-control census and fights. The study adapters, seeded campaign JSONL, earned states, prepared replays and navigator output reside locally under `work/progression-final-combat-20261207/`; prior cohort inputs are in `work/progression-design-study-20261207/` and `work/regional-battle-comparison-20261207/`. These ignored research artifacts are not part of a release. Promote a small maintained regression harness and reviewed fixed fixtures during implementation, including all reward sources and the true production UI path.

## Native-prerequisite Council challenge sensitivity

On source revision `1403f182`, regional Examiners 1–7 admit the main character directly. First Council entry requires seven marks and an Aldermoot ranked dojo victory. Regional ranked progression makes the preceding dojo ranks relevant. No character level or story keeper is a Council admission requirement. Compare identical focused specialist packages and seeds 1729–1731 under three deterministic routes. The coached arm is the earlier standard matrix, with optional keepers, the opposed-minus-six preparation threshold and earned supplies. The eager arm visits the regions in numerical order, attempts the local dojo and any legally available Examiner before the first hunt and after every outing, and moves on after obtaining both. It skips all keepers and applies no readiness threshold. It calls the native boss-access and dojo checks, hunts between attempts, and censors at 80 outings per region. The third arm uses the eager route with 15,000 bank gold plus five rolled, level-legal rare tier-four item candidates at creation. The household supplies neither XP nor skill points.

| Route / build | Eligible L, h | First Council attempt L, h | Before victory XP → after XP (median) | L before → after (range) | Failed dojo / Examiner / keeper attempts, across 3 journeys | Council failures / censored journeys |
| --- | --- | --- | --- | --- | --- | --- |
| coached / swords | 42–42, 51.0 | 42–42, 51.1 | 65724 → 66450 | 42–42 → 42–42 | 66 / 14 / 60 | 0 / 0 |
| coached / fencing | 42–42, 38.7 | 42–42, 38.7 | 66494 → 67220 | 42–42 → 42–43 | 34 / 1 / 21 | 0 / 0 |
| coached / archery | 42–43, 52.5 | 42–43, 52.6 | 68469 → 69194 | 42–43 → 42–43 | 76 / 7 / 38 | 0 / 0 |
| coached / magery | 42–42, 56.3 | 42–42, 56.3 | 65849 → 66574 | 42–42 → 42–42 | 63 / 18 / 40 | 0 / 0 |
| early / swords | 42–42, 111.6 | 42–42, 111.6 | 65566 → 66290 | 42–42 → 42–42 | 407 / 378 / 0 | 0 / 0 |
| early / fencing | 42–42, 108.5 | 42–42, 108.5 | 66313 → 67036 | 42–42 → 42–42 | 356 / 348 / 0 | 0 / 0 |
| early / archery | 42–43, 108.5 | 42–43, 108.5 | 67789 → 68512 | 42–43 → 42–43 | 366 / 351 / 0 | 0 / 0 |
| early / magery | 42–42, 109.7 | 42–42, 109.8 | 67061 → 67786 | 42–42 → 42–42 | 357 / 341 / 0 | 0 / 0 |
| earlyfunded / swords | 42–42, 104.4 | 42–42, 104.5 | 65416 → 66140 | 42–42 → 42–42 | 367 / 338 / 0 | 0 / 0 |
| earlyfunded / fencing | 42–43, 112.0 | 42–43, 112.0 | 65900 → 66627 | 42–43 → 42–43 | 378 / 346 / 0 | 0 / 0 |
| earlyfunded / archery | 42–43, 107.8 | 42–43, 107.8 | 66884 → 67611 | 42–43 → 42–43 | 363 / 340 / 0 | 0 / 0 |
| earlyfunded / magery | 42–42, 111.6 | 42–42, 111.6 | 65663 → 66389 | 42–42 → 42–42 | 359 / 335 / 0 | 0 / 0 |

The trip from eligibility to first Council attempt includes travel and restocking with no intervening XP in these seeds. All 36 eligible characters won their first Council attempt. One character in the coached group and one in the unfunded eager group crossed a level when the kill and story reward settled. The greater elapsed time in the eager arms is real within this scheduling model. Their willingness to fight early increased preceding failed attempts and consumed many SQL submissions. The funded sample did not change the observed eligibility span of L42–43. These tests compare bounded pursuit policies; they do not establish a minimum possible character level, fastest speedrun, or minimum elapsed time. Purpose-built equipment, non-numerical region order, death avoidance, a different frequency of returning to trials or a more tactical player can change all three. Keep story gates native.
