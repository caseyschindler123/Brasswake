# World design, seasons, livelihoods, combat balance and player sprites

**Published 22 December 2026 UTC · [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods)**

See [Gameplay](../02_GAMEPLAY.md) for the current rules. The original study used `80891e88b4bca4631c6791d796ef602805019f17`. Implementation started on `d3a72cc5` after the prior release. The original design was complex because the same minutes drove sales, wages, fishing eligibility, contract credit and encounter supply in different ways. Reusing those minutes for seasons could drain an existing household, strand a boat or multiply its earnings.

## Player promise and decisions

Casey wants a skilled professional to reach the same wealth and character level as a warrior or mage without obligatory hunting. A perfectly played mage should out-earn an equally expert warrior. Bad positioning, including standing in danger, should be costly. Preserve a dependable warrior path. Reward expertise with better decisions and outcomes throughout the world.

One save-compatible update introduces the entire [world design chapter](2026-12-20-world-design.md), calendar, art, seasonal gameplay, profession economy, combat tuning, endgame progression and six sprite corrections together. All components shipped together.

**Development started 21 December 2026 UTC.** The [iPhone performance and town release](../RELEASE_HISTORY.md#town-rendering-and-casting-controls) shipped at `35fba632` and passed all eight hosted journeys on publication run 50736046427 attempt 4. The deployment recovery owner cleared the subsequent hold. All builders share verified main `d3a72cc519f8686426fb26cef30fd2bcb0a3b850`. The coordinator owns one combined verification and autonomous publication under the current workflow. Keep the separate paid-art approvals in force.

The agreed clock is 90 foreground minutes per day, ten days per season, four seasons per year. Menus advance time. Limit sleep to once per game day. Respect local climates with one light Tallyport snowfall each winter. Include nocturnal animals, scarce winter gathering, frozen lakes, migratory fish, night catches and dawn and evening fishing peaks.

All numerical tuning below, including the size of the mage advantage, is a starting hypothesis for the combined study. Record before and after measurements, confidence intervals, exceptions and any revised target here. Do not claim these targets as live rates.

## Milestones and ownership

| Step | Accountable work | Completion evidence | Status |
|---|---|---|---|
| 0 | Coordinator and study owner freeze a common source, inspect existing saves and capture current economics, visual cost and route failures | Matched control, model limitations, inventory of affected clocks, reviewed interfaces | Control preserved |
| 1 | World and persistence owner implements calendar, sleep, weather, deterministic events, migration and atomic saves | Boundary, time-skip, multi-slot, offline and rollback tests | Joint checks |
| 2 | Combat owner and progression owner tune earned builds, movement and advancement against the control | Class, movement, risk, assistance, XP and income comparisons | Compared with exceptions below |
| 3 | Economy owner adds contracts, market demand, household accounting and career starts. Profession owners implement each path | Fresh, financed and mixed routes with delivered goods and actual buyers | Joint checks |
| 4 | Environment owner delivers seasonal scenery and lighting. Wildlife and water owners integrate encounters, migration, ice and navigation | Four seasons in eight regions, opened captures, fishing and wildlife journeys, frame and memory evidence | Visual checks |
| 5 | Coordinator integrates all systems on one branch and resolves cross-feature regressions | Matched years, level 70 runs, short phone sessions, historical saves, full verification | Integrated with the study limits below |
| 6 | Release owner verifies one frozen candidate and records hosted evidence after approval | Exact green commit, verified package, release record and remaining device limits | Published and verified |

After step 0, work may overlap against the same contracts. One integrator owns changes to shared game orchestration, serialization and generated package inputs. Other owners supply bounded modules, fixtures and focused tests. Checkpoint the integrated result after each dependency lands. Do not publish individual milestones.

## World integration and joint acceptance

The [world milestones and verification checklist](2026-12-20-world-design.md#9-saves-economy-and-proof-of-the-combined-build) and [135 route records](2026-12-20-world-design.md#10-route-ledger-from-the-final-atlas) are part of this plan in full. Keep the chapter’s decisions, atlas targets, exclusions and tuning proposals distinct. Use the atlas for route intent. Reshape all three existing rivers in addition to building the northern drainage. Record planned counts and measured departures separately. Never use a concept rendering as gameplay proof.

| World step | Master step and owner | Required integration and proof |
|---|---|---|
| W0 | Intake, coordinator | Both chapters linked and local handoff preserved. No implementation. |
| W1 | 0, coordinator and study owner | After the start condition, pin one clean base and notify the existing sprite owner. Capture the released performance control, existing saves, earned routes, terrain, fisheries and career baselines. |
| W2 | 1, integration and persistence | Agree stable identity crosswalks, clocks, surface queries, save transactions and failure fixtures before consuming them. One geography and calendar migration must protect every slot, estate, body, vessel, claim, effect and current task. |
| W3 | 1 and 4, geography | Classify the ranges, fit the Highwatch watershed and its four mountain lakes, rework Kell, Haverly and Four Fords, author stream and pool networks, measure all regional water changes and prove bank, habitat and port access. |
| W4 | 1 and 4, route and interior owners | Fit roads and crossings to W3, then fixed camps, optional shortcuts and pockets. Traverse every route both ways, including landing approaches and the four real ferry services. Validate after final scenery and ice. |
| W5 | 1, 2 and 4, movement and fleet | Test one shared current, decks, mounts, automatic swimming, armor and stamina, active danger, normal death and reachable dry recovery. Test ice, steering, drift, berth and cargo through transitions and reload. |
| W6 | 1, 3 and 4, ecology and contracts | Integrate shared camp sleep, seasonal fishing, cave wildlife, forage quantities, timed effects, deliveries and private acceptance cases. Retain one claim and one opportunity per actual outcome. |
| W7 | 4 and 5, environment and sprite owners | Inspect complete motion through water, terrain passes, weather and vision transitions. Verify all six corrections under the same lighting. Compare frame time, memory, input and package size to W1. |
| W8 | 2, 3 and 5, study and combat owners | Rerun original geography and rates, revised geography with original rates, then the final game. Pair route, seasonal and mastery results before accepting tuning. |
| W9 | 5 and 6, sole combined coordinator | Complete both verification checklists, review all failures and freeze one candidate. Record the verified package, approval, hosted outcome and shared release history in both chapters. |

The coordinator owns shared orchestration, integration order and the final diff. Geography supplies the common surface and drainage queries to routes, interiors, movement, ice, fleet, habitats, art and chart. The persistence owner controls migration ordering. The existing sprite owner alone handles both free-arm corrections (W and NW), skin and grip matching, rear-arm hair cleanup, duplicate strike head and off-hand attachment. Follow the character register and route rig changes through that owner. Inspect both bodies, all eight headings and equipment transitions on foot, mounted and swimming. Preserve optimizations, approved gait and grips.

### Timing and travel

| State | Calendar | Safety, labor and timed effects |
|---|---|---|
| Active movement, including current, swim and mount | Foreground time | Integrate motion and danger only for the active fraction of the step. Use present eligibility for labor. Count actual qualifying travel once. |
| Menu or SQL | Continues | Pause current displacement, danger, combat and productive work. Preserve committed actions. Proposed character-effect time pauses here so reading does not spend the benefit. |
| Rest at a fixed camp | Ordinary foreground time | Preserve half-HP rest, pursuit rules and cooldown. Offer eligible sleep separately, even at full health. |
| Camp or lodging sleep | Skip to chosen phase, process intervening environmental changes | Morning and evening at camps use next dawn and dusk. One shared world debt. No danger ticks, work, replenishment, cooldown or effect advancement from skipped time. |
| Hidden, stale, loading, offline or explicit pause | Frozen | No catch-up. Only the active character spends an effect during eligible play. Persist the exact remainder. |

Measure the agreed 20–60 second full-stamina swim range at earned maximum stamina, current stamina fractions, still water and each current strength. Verify land exits, resource conservation, no movement through blocked or paid routes, no extra armor drain, no swim skill and no separate death penalty. Compare upstream and downstream freight, dry paths, ferry, cave, horse and swim using real return times. Validate the skilled mage premium with and without temporary benefits and terrain shortcuts. Keep a viable unassisted route.

Patch size persists until valid replenishment. Resolve capacity, units, discovery, advancement, depletion and retries atomically. Test chapter yields against winter scarcity, buyer limits and new travel times. Track timed benefits and visuals together, preserve the permanent mastery unlock and legacy study durations, and respect the combined XP ceiling. Only the designated implementation owner consumes the private local selection. Use anonymous checks and exclude identifying data from maps, guides, logs, fixtures, captures and reports.

## Baseline and comparison rules

Reproduce the [combat campaign](2026-12-07-progression-combat-study.md), [profession economy](2026-12-07-progression-profession-economy.md), [cross-profession routes](2026-12-08-fishing-progression-study.md), [boat study](2026-12-08-boat-economy-release-study.md) and [mastery study](2026-12-12-sql-mastery-and-boost.md) on the actual starting revision where supported. Update incompatible study adapters to exercise current callbacks, including [casting and assistance](2026-12-19-casting-learning-and-targets.md). Preserve historical runs separately. Use the [balance harness](../../test/balance/README.md), [matchups](../../test/balance/matchups.md) and [earned progression replay](../../test/balance/progression-release.md).

The older rank-100 two-hour comparison gave about 1,275g/h for swords, 1,297 for bows, 805 for magery, 1,465 for fishing, 304 for foraging and 118 for four-plot farming. Ordinary companion retention had no sale revenue. These routes predate later combat, fishing and assistance changes. They do not establish today's pay gaps. Earlier level 50 times mix coaching, spending, starting resources and different revisions. Do not force an already healthy path to take longer merely to hit a historical average.

Measure **real foreground hours** including travel, SQL, menus, purchases, deaths, retreat, repair, recovery, failed attempts, return to buyers and idle time on a scheduled route. A sleep jump adds no played time. Keep a separate productive-time diagnostic. Include failed runs in the denominator. Record unfinished milestones and the fraction reaching each one.

- Operating net equals repeatable cash received less incurred costs including materials, seed replacement, bait, licenses, wages, rent, supplies, insurance, fines and replacement. Track one-time rewards separately. Measure regional and seasonal price changes on actual transactions.
- Report purse, bank and household cash separately. Consolidate transfers once. Track investment, debt, remaining consumables, unrecovered gear, companion utility and unsold stock. Report realized wealth after startup as well as operating profit. No imputed sale for a retained sword, fish, mount or crop.
- Compare equal levels, earned equipment budgets, mastery, SQL accuracy, route access and time. Also compare unfunded starts and fully optimized builds. Use a common map and seed for pairs. Give each discipline a viable specialist route alongside shared targets. Do not make the only profitable route an isolated unlimited spawn.
- Report accepted character XP, skill allocation, XP lost at caps, rare rolls actually earned, tome scarcity, deaths, interrupted attempts and paid time to major purchases. Separate teaching progress from RPG XP.

## Earnings and advancement targets

Use the median of sustainable ordinary combat routes as the first reference at each stage. Check absolute affordability before revising this table. The same opportunity applies to each active profession over a full year. Noncombat paths can reach that benchmark independently.

| Skill | Stage | Working net gold per hour | Initial range |
|---|---|---:|---:|
| 0–24 | Apprentice | 250 | 200–300 |
| 25–44 | Developing | 425 | 350–500 |
| 45–69 | Journeyman | 650 | 550–750 |
| 70–89 | Expert | 950 | 800–1,100 |
| 90–100 | Master | 1,300 | 1,150–1,450 |
| 101–120 | Grandmaster | 1,650 | 1,450–1,850 |

Target annual specialist net within 10% of the comparable ordinary benchmark, early and middle progression within 15%, and comparable times to levels 50 and 70 within 15%. Compare like players. Expert execution can earn a premium. Report that premium separately. No class receives money for its label.

| Character level | 2 | 5 | 10 | 20 | 25 | 30 | 40 | 50 | 55 | 60 | 65 | 70 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Cumulative hours | 10–20 min | 2–4 | 6–10 | 16–22 | 23–30 | 30–37 | 43–53 | 55–70 | 85–110 | 120–160 | 165–215 | 220–300 |

Check level 42 separately because the current skill-95 order gate first opens there. Measure the Council story separately from character leveling. Test a roughly 70-hour adventure and continued endgame. A no-hunt character can earn level 70, advancement items and property without beating story bosses. Keep exclusive story, dungeon and trophy rewards.

Check a first useful upgrade in 30–60 minutes, a deliberately saved-for horse or skiff in 2–4 hours, a cottage in 10–15 hours and a developed homestead during the main adventure. Retain current prices initially. Test a manor near or after story completion and castle ownership as a sustained goal. Show returns after actual capital purchases.

## Combat and the Magery skill premium

Use [live recovery rules](../../src/live_combat.js) as the starting point. Moving recovery currently progresses at full speed for magic, 35% for bows and zero for melee. In 76 historical standing challenge rows, 12 mage rows exceeded 25% deaths compared with one archer row and none for swords or fencing. A separate dragon comparison went from 809 mage deaths in 1,300 stationary attempts to zero under precise sidesteps. These controlled fights measure movement sensitivity. They do not predict gold on a populated map.

| Player behavior | Required outcome |
|---|---|
| Stands in avoidable danger | Telegraphs resolve, damage interrupts a profitable route, and healing, retreat or death meaningfully reduce net. Preserve safe tutorial play. Do not confer a passive stand-and-cast advantage. |
| Ordinary phone play with late inputs and occasional missed warnings | A learnable mage route in every region with competitive ordinary earnings and progression. Keep a dependable warrior alternative. |
| Expert movement and casting | On equally optimized sustainable hunts, target 10–20% higher mage net than expert swords through positioning, spell choice, resource use and kill efficiency. Require a positive paired advantage with a 95% confidence interval above zero across the mature route mix. Report each region separately. |
| Poor execution compared with expert | On designated movement-sensitive hunts, test for at least a 20% net loss from standing versus skilled movement. Show where deaths, time and mana explain the difference. Avoid universal stationary penalties. |

Compare stationary, imperfect touch, expert human-feasible and perfect scripted play. Match SQL skill between movement policies. Include open routes, confined rooms, packs, bosses, terrain, low frame rate and delayed inputs. Test wisps, shades, golems, dragon sweeps, the Frost Giant and the Archivist. Verify a human can read the counter before a hit. Check high-skill dominance, infinite kiting and finite respawns. The premium should survive ordinary travel and selling. Never award extra loot for movement alone.

- Swords set a durable reference. Test blocking, healing and uptime. Recheck fencing cadence, defense and speed to level 50 on current equipment. Compare archery range, targeting, line of sight and moving recovery.
- For mages first isolate telegraph clarity, movement responsiveness, mana recovery, early defensive tools and encounter geometry. Change one cause at a time. Preserve mana and recovery costs. Avoid a blanket damage increase or automatic escape. Keep inn healing independent of sleeping.
- For thieves compare stealth-only income, legitimate locksmith work, covert recovery, attempted theft followed by combat, fines, exposure and fresh carrier availability. Preserve one reward per eligible opportunity.
- Keep the existing routine duel and challenge hypotheses of at most 1% and 5–25% deaths under intended tactics, plus at least 95% survival on ordinary two-hour grinding routes. Report risk by build and intent. Deliberate mistakes and perfect-counter trials are separate from ordinary safety thresholds. Protect authored optional encounters.
- Preserve required Assist tiers, damage-weighted combat XP and applicable work XP at 85/70/55%, optional practice rules and actual mastery checks. Record effective power separately. Test independent play, assistance, wrong answers, corrections, voluntary boosts and no optional boost. Do not buy SQL mastery through jobs or gold.

## Careers, trade and advancement

Open practical, paid, employer-supplied work during the first session. Current nursery practice grants progression without an ordinary wage. A new character should earn money and XP before owning land, a stable or a boat. Preserve free training. Provide starter contracts in town with safe access to buyers, consumables and the next skill opportunity. Prove that every path can fund its own operating capital, advancement and travel without a combat alt. Keep ordinary work distinct from the high-tier reward board.

| Minimum skill | Contract | Typical total duration |
|---:|---|---|
| 0 | Apprentice | 5–10 minutes |
| 25 | Local | 10–15 minutes |
| 45 | Regional | 15–20 minutes |
| 70 | Specialist | 20–30 minutes |
| 90 | Master | 25–40 minutes |
| 105 | Grandmaster | 30–60 minutes |

Make longer orders resumable with useful paid stages. Show inputs, destination, pay, season and ownership before acceptance. Lock terms on acceptance. Permit cancellation with unspent escrow returned and already paid work recorded. Provide seasonal substitutions if a saved order becomes impossible. Set total net by measured elapsed completion time and economic opportunity. At 1,300g/h a ten-minute activity has a total net budget near 217g. Deduct incidental sales from the design budget and account for supplied inputs. Do not attach a 375g endgame check or an advancement roll to every stage.

Keep one identity for each lot, tame, craft, caught fish, transfer and delivery. Consume or transfer exactly once. Test retries, stale screens and save failure. No second XP award for turning in completed work. No reward for standing against a wall with movement held, cycling menus, buying back a delivered animal, repeatedly moving goods between slots or selling a claimed catch. Compare legitimate shared travel across the farm and combat clocks before changing travel credit. Measure time once.

### Farming

1. Supply public plots and paid jobs. Offer rented land, owned plots, staffed estates, storage, preservation and greenhouse production. Retain the ability to tend adjacent plots. Keep a clear way to farm before the 4,000g cottage and 100g plot investment.
2. Use the [crop catalog](../../src/farm.js) and local climate. Favor oats in spring and summer, dusk clover on moist banks, hill carrots in cool spring and autumn, ember pears on warm terraces with blossom then fruit, frost barley on cold ground, silverthorn in sheltered dry regions, duskflower by shaded pools and glassbell in mountain conditions. Give each crop a sowing, care, yield and dormancy policy. Preview likely harvest, water, frost risk and seed recovery. Provide rain watering with a visible cause. Keep viable seed sources and preserve invested plants through dormancy.
3. Replace the fresh-oats-only evidence and delivery checks for both granary and wetland contracts with synchronized eligible species, lot, quantity and location choices. Include genuinely obtainable winter work. Allow stored inventory for the goods portion when stated. Require new work for fresh evidence. Support legacy oats commitments.
4. Treat paid workers, stalls and buyer demand as productive intervals. An 80g town budget less 8g rent every 12 eligible minutes caps one stall at 360g/h before materials, or 240g/h with two 12g hands. Expand active trade with deliveries and independent buyers. Avoid uniform price inflation. Benchmark passive garden, staffed farm and automated estate separately at roughly 25–60, 60–130 and 130–250g/h before calibrating with real costs. Investigate sustained hybrid advantage above 10–15% after labor and capital. Prevent unattended mastery or compounding while away.

### Foraging and taming

**Kell is the psychedelic capital.** Implement [Kell’s mushroom culture](2026-12-20-world-design.md#kell-and-the-crystal-archive) in this same pass. The town owner coordinates the archive expert, local dialogue and gathering with the ecology, art, guide and save owners. Preserve the crystal trade and giant mushroom groves. Someone who never uses a mushroom should still recognize what makes the town special.

| Joint milestone | Kell acceptance |
|---|---|
| W2–W4 | Survey grove, woodland and cave access, reserve the archive terrace and lower court, and preserve the cutter rescue, shops and navigation. |
| W6 | Verify four enriched species across Kell and elsewhere, before and after winter and reload. Prove expert identification, guide notes and shared vision accounts work without altering mastery or consuming a dose. |
| W7 | Open daylight, gathering, night and bad-weather views on phone and desktop. Compare art motifs with an optional vision outside Kell, including reduced effects. |
| W8–W9 | Compare matched gathering routes, prices, effect uptime and assisted and unassisted career earnings. Keep the annual balance and combined publication gates. |

- Keep wild gathering sparse in winter, initially around one quarter of summer opportunities in cold outdoor regions. Use local herbs, berries, fungi, roots, bark, evergreens and sheltered winter specimens. Include seed collection, processing, identification and botanical surveys for healers, innkeepers, alchemists and growers. Revisit the current 4g trade ceiling and single-species demand using actual downstream buyers. Keep poisonous plants, habitat rules, skill gates and guaranteed teaching specimens intact.
- Offer foster stalls, stable jobs, recovery, surveys, domestication, training, placement and commercial buyers. Supply food on starter jobs. Set recurring buyer offers by expected search, approach, food, failure and training cost. Add spring farm demand, summer transport, autumn hunting and winter cold-weather work. Preserve a keep option. Confirm permanent placements, check cargo and riders, settle once and free the correct stall.
- Wild barn owls, horseshoe bats and badgers are nocturnal. Favor foxes around dusk, deer and rabbits at twilight and hawks by day. Author exceptions for caves and regional climate. Include migration, spring young, reduced cold-weather activity and winter coats where appropriate. Do not despawn a tame attempt at sunrise or remove owned companions. Protect mandatory story, tutorial, survey and combat targets. Check encounter crowding, pity, replacement and roster limits.

### Fishing and ice

- Replace the six-minute eligibility loop with local calendar phases. Replace four ordinary casts per ground per real date with bounded replenishment earned through actual play, local school recovery and reachable alternative waters. A depleted area should direct players to another valid ground. Preserve spent casts during migration. Keep guided casts, charters, rare catches, treasures and unrelated date-limited systems individually scoped. No global replacement of the local-date helper.
- Begin with ordinary bite modifiers of +15% dawn, +5% morning, −5% midday, neutral afternoon, +15% dusk, −10% night. Scale once and respect tackle, exposure and final caps. Recalibrate by actual phase duration, active schools and observed net. Give some rare species such as Ghost Eel true night windows and allow dark cave exceptions for appropriate species. Preserve expensive legendary opportunities. Avoid stacking annual scarcity onto an existing 1-in-200 dusk roll.
- Model two spring nights of Ice Smelt near thawing tributaries, three spring days of herring near estuaries, four summer days of warm offshore schools, three autumn days of Frost Salmon moving into cold streams and five or more winter days of cold-water activity. Stagger by region. Signal runs ahead of time through visible fish, residents, map, guide and water hints. Distinguish spawning abundance from bite frequency. Use [Maine smelt](https://www.maine.gov/ifw/blogs/mdifw-blog/springtime-maine-means-smelts-are-running), [river herring](https://www.mass.gov/info-details/river-herring-viewing-guide), [kokanee](https://wildlife.ca.gov/Fishing/Inland/Kokanee) and [burbot](https://www.fws.gov/story/burbot-singsong-gadoid) as biological references for fictional fish.
- Freeze selected small northern ponds first, then approved lakes for roughly 5–8 days. Retain open channels, critical ferry links, flowing rivers, southern waters and accessible Tallyport sea routes. Author shore access, stable ice, marked holes and a buyable or craftable auger. Teach the player how to use it. Give winter specialists distinct species and offers.
- Use one freeze mask for chart, world, collision, rod eligibility, boats and routes. Reserve legal open water for occupied or stored boats and a route to a berth. Defer unsafe local transitions until landing or offer free recovery to a verified nearby berth with cargo, owner and chart marker intact. Move foot travelers to an adjacent reachable bank before a thaw invalidates footing. Resolve mounted players, offline slots, dropped goods, pending hooks and saved positions. Never duplicate boats, drown a returning character or strand an objective. Exercise freeze, thaw and reload from both sides.

### Workshop and covert careers

Offer supplied smithing, tool and equipment repairs, carpentry and estate fittings, medicinal and preservation work, inscription and archive orders, legitimate locksmith service, recovery contracts and fence buyers. Make at least one sustainable specialist route per discipline. Include materials, sigils, failed attempts, sponsor stock, escrow and buyer travel. Protect existing theft risk. Keep support abilities useful without requiring every supporting skill to become a separate cash profession. Cross-trade through NPC demand and household inventories. Test input resale, recipe loops and cross-town arbitrage.

### Prices, specialization and endgame

Use regional reference prices and quantities together. Existing oats range from 3g to 6g and demand drops to zero at twice reference. Show player estimates for the actual destination. Begin with these percentages of local reference. Blend over early, middle and late season, then apply finite purchasing budgets, transport, storage and demand. Publish actual season forecasts. Keep introductory essentials affordable. No blanket inventory spoilage.

| Product | Spring | Summer | Autumn | Winter |
|---|---:|---:|---:|---:|
| Grain | 110 | 100 | 80 | 135 |
| Fresh vegetables | 115 | 85 | 85 | 145 |
| Medicinal plants | 90 | 95 | 110 | 140 |
| Fish | 95 | 90 | 85 | 125 |
| Hides and pelts | 90 | 80 | 115 | 140 |
| Firewood | 90 | 80 | 110 | 140 |
| Seeds | 130 | 105 | 85 | 95 |

Use existing goods where available. Define supply, use and payout together for new goods. Limit rapid price cycling using paid demand budgets. A season change may alter quotes but cannot restore spent budgets. Check buy low, sleep, sell and repeat. Allow sensible storage, preservation and deliberate regional trade.

| Active master route, net g/h | Spring | Summer | Autumn | Winter | Annual mean |
|---|---:|---:|---:|---:|---:|
| Ordinary combat reference | 1,300 | 1,300 | 1,300 | 1,300 | 1,300 |
| Fishing | 1,365 | 1,300 | 1,430 | 1,105 | 1,300 |
| Farming | 1,235 | 1,430 | 1,495 | 1,040 | 1,300 |
| Foraging | 1,430 | 1,300 | 1,430 | 1,040 | 1,300 |
| Taming | 1,430 | 1,235 | 1,235 | 1,300 | 1,300 |

A specialist should retain an active route within their own profession earning at least 75% of normal potential in a weak season. The figures assume equal time per season. Check actual seasonal mix after sleep. Do not substitute a mixed character for a single-profession proof.

Extend Farming, Foraging and Taming through 105, 110, 115 and 120. Update eligibility, level checks, individual and combined limits, targeting, scroll creation, UI, training, saves and grandmaster work together. Preserve allocated points and the 700 total ceiling. Offer meaningful higher-tier varieties, botanical work and specialized training. Preserve the path to character level 70 separately from individual skill caps.

Retain purchases and random advancement. The four level tomes currently cost 350,000g total. Qualified Circle VIII rolls start at 0.5% for combat and 1% for orders. Count actual eligible rolls per hour, including order work credits and combat intervals. Add deterministic progress toward the next appropriate tome for qualifying endgame work. Set thresholds from measured time to each cap and the slowest 10% of players. Require an explicit finite guarantee per tier. Record progress once per qualifying receipt, reconcile purchases and drops, carry legitimate saved progress and prevent duplicate redemption, transfer loops or target switching to farm credit. Preserve previously owned items and avoid wasting a guaranteed reward on an already opened tier.

## Calendar, saves and sleep

Store a versioned world calendar alongside household state. Share year, season, elapsed position, weather seed, scheduled events, claimed event identities, sleep debt and last sleep departure day across characters in that world. Use separate state for each world. Treat the calendar as a single monotonic foreground timeline in integer units. Derive day index, season and year rather than incrementing independent counters. Display Year 1, Spring, Day 1 of 10 on a new morning. Use midnight as the date boundary. At 90 minutes per day a game hour takes 225 seconds. A season takes 15 played hours and a year takes 60 without skips. After 70 hours without skips the player is in the seventh day of the second spring for a morning start.

- Run while actively in the visible game including inventory, trade, dialogue, SQL and combat. Freeze on background, explicit pause, title, character selection, loading, stale ownership or closed app. Resume without wall-clock catch-up. Never advance combat danger or charge wages while a player reads a paused screen. Separate combat pause, calendar visibility and the existing eligible household clock.
- Keep crop maturation in explicit minutes. Preserve 12-minute productive settlements and six-minute patch replenishment initially. Separately account for travel, completed work, encounter credit and idle inputs. Keep clocks, costs and resets legible to the player. Do not let elapsed calendar time alone purchase progress.
- Choose the next dawn, daylight, dusk or night within one cycle. Display exact wake date, time, season change and next eligibility before committing. One voluntary sleep per absolute departure day per world. Require at least the greater of 45 genuinely played minutes or the minutes just skipped before reusing sleep. Grant the first sleep immediately. A 70-minute jump requires 70 played minutes of recovery. Never use skipped time, repeated idle input, reload or another slot to pay the debt. Keep ordinary restorative services available.
- Sleep only from safe, supported locations outside pending combat, task, vessel and transaction states. Advance environmental events in chronological order. Do not pay wages, mature crops, grant sales, refresh fishing quotas, refill buyers or advance contracts during a skip. Preview missed events. Check a sleep across midnight, season and year. Long-run acceleration is at most double. Optimized skipping should confer less than 10% sustainable income advantage.
- Lock eligibility, price, draw, resource reservation and owner at commitment for a pending cast, animal, challenge or transaction. On return, retain terms and settle once or safely cancel under existing rules. Refresh uncommitted previews. Save transitions, claims and inventory atomically. On write failure restore the previous state and allow the same action to retry.
- Initialize older worlds once at a known spring morning without resetting spent allowances, active crops, paid leases, advancement, customer budgets, personal discoveries, jobs, creatures, pending transactions, locations or boats. Map old timing to remaining productive duration. Test older saves, multiple slots, overlapping tabs, clock edits, interrupted upgrades, save failures, offline load, app suspension and cross-version recovery. Prove safe recovery with previous package and new saves before release. Keep historical inputs untouched.

## Seasonal presentation and play

Use these representative durations in played minutes. Interpolate phase boundaries continuously through the year and normalize the total to exactly 90 minutes. Keep solar noon stable. Author changes by local climate and surface exposure. Interior and underground light retain their own sources. Outdoor time continues.

| Phase | Spring | Summer | Autumn | Winter |
|---|---:|---:|---:|---:|
| Dawn | 10 | 10 | 10 | 10 |
| Daylight | 50 | 60 | 45 | 35 |
| Dusk | 10 | 10 | 10 | 10 |
| Night | 20 | 10 | 25 | 35 |

Days 1–3 show early changes, 4–7 the settled season and 8–10 the transition ahead. Blend ground, canopies, flowers, crops, roof deposits and weather without swapping the entire world on a single frame. Seed schedules by world, region and absolute year. Schedule one brief light snowfall in Tallyport each winter, with light accumulation on roofs and verges and thaw by the following morning. Prevent ordinary weather rolls or reloading from scheduling another. The event may pass during sleep. Let the player learn its forecast beforehand.

| Region | Spring and summer | Autumn and winter |
|---|---|---|
| Tallyport | Rain, harbor blossoms, bright coastal summer | Colored verges, wind, cold rain and one light snowfall |
| Brackwater | Wet banks, frogs, lush reeds | Mist, dormant reeds, frost and thin decorative ice |
| Haverly | Dry sandstone country with river pasture and pockets of wildflowers | Frost and snow at elevation, dry mesas and sheltered valleys |
| Four Fords | Thaw, growth, working fields | Harvest markets, stubble, frozen ponds and snow |
| Cinderwick | Warm volcanic terraces, dry heat | Cooler days, ash, rare frost away from heat |
| Kell | Giant mushroom groves and pale birches below fractured slate ridges | Crystal-lit evening gatherings, cool nights and sheltered winter fungi |
| Highwatch | Late thaw, alpine summer, snow at elevation | Early frost, heavy snow, frozen northern lakes |
| Aldermoot | Flowering woodland and dense canopy | Strong autumn color, bare branches and woodland snow |

### Art and performance

Start with the [architecture](../01_ARCHITECTURE.md), [art direction](../03_ART_STYLE.md), [town measurements](../TOWN_DESIGN.md) and [review protocol](../ART_REVIEW_PROTOCOL.md). Inventory reusable materials, regional tree variants, window clips, roof deposits, weather particles and lights. Record missing variants with source and review evidence. Follow the [character register](../character-assets/README.md) before any human, mounted or wearable work. Preserve Casey's separate approvals for paid runs and generation settings. Use the asset build tools for coordinates and packaging.

- Render warm sunrise, clear bright days, amber dusk and readable blue moonlight. Add fitted glowing windows, tavern thresholds, street lamps, torchlight, fireflies and restrained water reflections. Preserve entrances and visible actor separation. Keep text, SQL controls, health bars, aim warnings, loot, quest targets and HUD independent of world tint. Offer brighter nights and reduced motion without changing opportunities.
- Add blossoms, summer foliage, changing leaves, bare deciduous crowns, snowy evergreens, frost, footprints where supported, roof dusting, gradual snowmelt and seasonal market and farm dressing. Review real town and countryside views at actual play scale. Keep paths and interactable silhouettes clear. Keep static lighting fallback for restricted effects. Avoid expensive real-time shadow simulation.
- Cache reusable masks and variants, redraw only affected visible chunks, limit particles and lights, and evict stale assets. Compare cold transitions, repeated crossings, travel, combat, touch response, memory, frame times and offline package cost to the same control on the same profiles. Investigate sustained regressions or unbounded growth before signoff. Preserve separate iPhone improvements and track physical-device limits.

### What the player sees

A compact accessible phase and season icon opens details on the map. Show date, time, upcoming daylight, local weather, relevant fishing and wildlife windows, ice warnings, near-term events and the next sleep opportunity. Use text as well as color. Tell players what will happen before a planting, sail, market sale or sleep. Integrate seasonal notes and observed patterns into Fishing Waters, the Herbalist’s Atlas, the Field Guide to Creatures and local traveler reports. Preserve discovery and unlearned rare entries. Keep prices, quantities, deadlines, payroll and cargo visible at the point of decision. Preserve existing menu navigation, focus and touch targets.

Test a five-minute visit at every phase. Offer useful progress without waiting for a particular real-world hour. Keep a path to each career and compulsory objective in all seasons. Night-only specimens and annual trophies can remain optional discoveries. Keep calendar changes from interrupting SQL or invalidating a committed interaction.

## Integrated verification and release

1. Record actual source, seed, route, equipment, assistance policy, failure handling and hypothesis before comparing. Run matched controls and candidate with independent confirmation seeds. Use confidence intervals for paired differences, Wilson intervals for risk, median and 10th/90th percentiles, and counts reached, failed and censored. Use the existing encounter study sizes as a floor for representative risk checks, including 1,000 starts per encounter and 160 two-hour hunts per selected route. Increase samples where uncertainty crosses a decision threshold. Review all flagged placements. Preserve failures.
2. Compare new and existing characters across earned swords, fencing, archery, mage, thief, locksmith, farmer, forager, tamer, fisher, smith, carpenter, alchemist and scribe routes. Add mixed rural, warrior with farm and open contract, mage with alchemy, seasonal trading, charter and owned fleet. Include financed and unfunded cases. Exercise starting ranks and 25, 45, 70, 95, 100, 120 when legal. Test 60/75/90/100% SQL accuracy, historical 70% comparison, 10/20/30-second responses and help profiles. Preserve matched controls when varying one input.
3. Cover all regions, phases, seasons, 5/15/30/60/120-minute sessions, no sleep, casual sleep and optimized skips. Use a balanced scenario matrix plus boundary cases. Exercise ordinary-only, expert, high-risk and poor execution separately. Compare a 60-hour year, 70-hour campaign, multiple seasonal cycles and specialist level-70 runs. Report opportunity counts and pre-funded assumptions. Confirm usable travel and purchases in the actual game.
4. Validate save and clock invariants at every boundary including winter thaw, day 40 rollover, reload and wake, extreme skips, repeated offers, inventory full, failed payment, lost connection, offline update and competing tabs. Test direct and staged upgrades. Check guides, noncombat tutorial, first jobs, skill caps, old orders, boats on ice, rare trophies, map, payroll, price previews and death recovery.
5. Open and compare actual 390×720 portrait, 844×390 landscape and 1280×800 desktop captures. Include dawn, noon, dusk and night, seasonal transitions, all regional extremes, town lights, snow, ice access, animal behavior, combat warnings and the SQL editor. Exercise browser controls and offline return. Record physical phone coverage separately from emulation.
6. Follow [scope and release gates](../05_CODING_WORKFLOW.md). Shared persistence, progression, runtime and presentation require full core, browser scenarios and supported profiles including journeys, plus the affected balance campaigns. Review actual selection, packaging, offline compatibility, captures and retained failures. Update the gameplay, architecture, art and other affected owners and dated decisions as implementation lands. Keep this record current with exact revision, checks, measured outcomes and unresolved limits.
7. Casey delegates all development review and automatic selection of this complete project to the coordinator. No intermediate personal reviews. Respect independent holds and unrelated releases. Keep all sources together with dependencies, include necessary repairs, freeze one candidate, verify its combined local evidence and exact-commit CI. Record the coordinator’s decision for the exact verified archive under standing delegation. Promote only the verified artifact. Verify hosted startup, save migration and restart, seasonal presentation, representative paid work, combat and offline return. Record publication SHA, Actions link, HTML hash, date, limitations and recovery status in one [release record](../RELEASE_HISTORY.md). Link it here to close all milestones together.

### Evidence register

| Evidence | State |
|---|---|
| Source review and historical controls | Published control at `35fba632`, main closure at `d3a72cc5`. W1 and W8 comparisons use the [study harness](../../test/balance/seasons-study.md). |
| World integration | W0–W7 joined. The route audit, camp access, failed sleep save, retry, thaw and household reload passed on phone Chromium. Calendar ownership and one annual snowfall passed on phone and desktop Chromium. |
| Shared build | `980f9222` joined the first sources. `f883015e` includes regional buyers, catch pricing, employer deliveries and the revised advancement curve. All 1,683 checks in ten selected core groups passed there. Seven desktop cases passed, including the two equipped characters in three light states, both workshop handovers, Kell, winter display controls and the live seasonal transition. No candidate frozen. |
| Clock and work | Two actual first-stage payments took 81.2 and 81.7 foreground seconds. On a subsequent walk, 59.3 seconds of career credit repaid only 15.2 seconds of sleep debt. After `cc1f19f3`, two phone Chromium walks repaid 60.665 and 60.107 seconds of debt over 62 and 61.8 seconds. Blocked controls earned nothing. All seven joined rural checks passed at `68719c6c`, including rejected thaw, household ownership, crop and wild deliveries and placement. |
| Join regressions | At `60f7756a` two core groups flagged an unreviewed landscape consumer and raw combat buttons. `f6ac8f80` covers the consumer and preserves fallback for unknown dependencies. `1bd0dd29` moves two legacy controls into the shared renderer, keeps focus through recovery and removes both old exemptions. Sixty focused menu, wage and matched replay tests passed. Recheck the complete range. |
| Lighting | Four phone Chromium winter and actor checks passed at `8a8fd1ae`, with snowfall visible from the first frame. WebKit at `a0988383` passed the archive visit, evening court, lit night court and rain shelter. The equipped pose checks use the [registered samples](../character-assets/measurements/equipped-field-poses.md). |
| Cost | Two 20-second 390 × 720 Chromium control samples at `35fba632` had frame p95 of 50 and 33.4 ms and 131 MiB used JS heap after collection. At `7afb5165` spring, light snow, night and return to spring each had p95 33.4 ms and ended at 142, 144, 144 and 144 MiB. The additional heap merits tracking. This measures one emulated scene and excludes GPU and native memory. Physical iPhone behavior remains unverified. |
| Pacing | In the [level study](2026-12-21-seasons-advancement.md), modeled medians for swords and uninterrupted supplied employment reached level 50 in 55.4 and 58.7 hours, then level 70 in 249 and 228.5 hours. Frequent rest pushed employment to 85.6 and 323.6 hours. These are modeled times. |
| Income and risk | The [fishing replay](2026-12-21-fishing-specialist-income.md) and [wild buyer study](../../test/balance/seasons-study.md) use prepared ranks. Expert mages initially fell 1.4% and 1.1% behind swords. The joined phone checks at `60f7756a` passed a visible shield brace, a sidestep and countercast, and a concealed approach. Recheck sustained income against the best sword tactics. |
| Rural wages | Staffed and automated estates initially lost 10 and 160 gold per hour. The [revised operating comparisons](2026-12-21-rural-wage-overlap.md) include rent and labor. The revised nursery rejects overlapping work that formerly paid 2,040 gold per hour while idle. |
| Comparable starts | The [matched replay](../../test/balance/seasons-matched.md) used actual resale prices and calibrated travel for work. Through 60 hours smiths earned 944 gold per hour and swords 862 before capital costs. Gear costs widened the gap. One swords run with two-minute returns took 83.4 and 336.3 hours to reach levels 50 and 70. Check shorter routes, interruption effects and other disciplines before drawing conclusions. |
| Verified fixes | At `2a545fb8` all 225 tooling and 542 menu tests passed. Phone WebKit checked the actual market, stall and nursery against the archive court, waiting for nameplate separation. A separate touch trace inverted the projected water surface at pointer release. The boat’s route and arrival agreed with all four taps upstream and downstream at rapids and a confluence. Earlier probes used stale screen coordinates and a partly obscured long tap. |
| Combat outcomes | At `3b82ba1a`, 160 two-hour pairs per route per seed (1729 and 7919) compared mastered level-42, rank-95 robe and sword builds starting five tiles away. The mage earned 12.7% and 12.5% more net in Kell and 11.3% more on each Highwatch repeat. Paired 95% intervals excluded zero. Equal time on each route gave 12.2% and 12.1%. Both builds survived every run. At 2.5 tiles a Kell pilot yielded 6.9%. These are simulations with modeled travel. No gold bonus applies for class. |
| Movement and risk | Across four optional encounters, missed warnings and 350 ms reaction time produced 6.9–18.3% deaths with movement against 59.2–100% standing still. The Slag Golem killed 22 of 4,000 mages and 34 of 6,000 Warriors using Iron Guard with Brace. Brace alone lost 45 of 2,000. See the [matchup harness](../../test/balance/matchups.md). |
| Progression decision | Keep the earned curve after the [matched XP probe](2026-12-21-seasons-matched-xp.md). The probe failed the level-50 timing target on both swords seeds at 60 and 120 seconds of return travel. It reduced earnings on both two-minute return runs. Changing routine supply trips to every third outing with safety stops reached level 50 in 76.6–76.9 hours and 70 in 289.5–302.9. The shortfall remains visible. |
| New starts and wages | The [14-route comparison](../../test/balance/seasons-coverage.md) retains the bow stock failure, earlier wage overlap, slow SQL policies, and follow-ups. A fresh bow purchase with an occupied weapon slot on phone Chromium cost 24g and resold once for 18g. An empty slot had correctly equipped the bow and blocked its sale. WebKit passed the purchase and new 40-point Archery start. |
| Final local comparison | The [joined calibration](../../test/balance/seasons-coverage.md#joined-calibration) kept career wages, spaced paid XP from level 20, restored graded sample value to a quarter on paid shifts and offered bow training at creation. The 70-hour steady reference was 978g/h across the four trained combat starts. Four supplied starting bands earned 935–959g/h. A full-year checkpoint still varied by up to about 11%. Slower SQL, travel-heavy progression and independent harvesting remain less even. All 525 character and occupation checks passed again at `f61863b3`. Desktop Chromium passed the new choice, real stall purchase and resale, and the archive. |
| First combined verification | Developer source `4d5ddd09` passed all 23 groups. Candidate `aa6fa2e5` exposed scenery blocking northern paths. The isolated repair passed the unchanged three woodland walks, rotation, chart and return checks on phone Chromium, six route rules and the 135-route audit. [Route decision](../WORLD_ROUTES.md#decision-log). Complete the full range again after the repair. |
| Field checks after first combination | The early spring plot forecast now sits beside growing time, preserving the concise seed action. Rechecked the actual five-gold suggestion, four-gold sale, personal remainder, two-plot yield, 64 Atlas names, covered clover, tame and release, poison rollback and Nell’s first selection after arriving from a cave. Five phone Chromium journeys and 47 rule checks passed locally. The interrupted candidate’s browser installation changed during verification. Rerun all groups with a fresh isolated installation and the original integrity checks. |
| Second candidate | The replacement matched the verified source and passed the woodland, farm and cave checks on phone Chromium. Its entrance journey exposed a new ambush at the Sunken Sluice and a stale bank survey at the Crystal Vaults. Check the [public path rule](../WORLD_ROUTES.md#decision-log) and both banks. Windows Chromium also wrote diagnostics into the checkout. Explicitly route the browser log to the verifier’s per-check destination in ordinary and offline sessions. Keep the original clean tree and browser integrity checks and repeat every affected group. |
| Windows verification | All three profiles passed both entrance journeys and the offline restart. On the joined revision, the multi-tab practice check passed but the GPU process wrote a second diagnostic into the checkout. Disabling tracing for a diagnostic replay still reproduced an audio log. With normal tracing, the Windows worker now uses the verifier’s private temporary directory for child fallback logs. The focused replay reproduced both messages there and left source clean. Preserve all gates and repeat the invalidated run. |
| Motion and time credit | On WebKit, the held keyboard and joystick controls exposed late movement of 0.02088 and 0.01106 tiles after reaching a wall. Replay the recorded gaps and their mirrors, including 17 and 9 ms steps. The initial regression failed on the old code. Finishing the remaining legal distance on first contact passed both traces, including stricter building boundaries and existing overlaps. All 420 geography and movement group checks passed. Recheck the original calendar and both apprentice walks on all three profiles along with the full range. Previous standby interruptions also require the affected journeys again. |
| Nocturnal reservation | The desktop tamer fell before contact during an unrelated attack. The fixture now chooses a naturally generated perch away from roaming hostiles and checks the original night animal’s identity at payment and at dawn. Three desktop repeats passed. Keep daytime absence, native contact, supply cost, SQL and foster checks. |
| Stationary sampling | A subsequent WebKit trace showed identical feet and a 50 ms delayed posting of approach time. Keep the keyboard and stick held across two observed calendar ticks before sampling debt. Check position during settlement and immediate contract credit. Keep the full stationary observation intervals, strict zero-credit checks, real movement and original pay expectations. |
| First full review | [50912059503](https://github.com/caseyschindler123/Brasswake/actions/runs/50912059503) on `34d3e276`. The 300 local browser cases passed, including four desktop cases after a diagnosed character loading timeout. Scope, package and full core passed on GitHub. The broader browser inventory found failures. Keep all original results and require every affected journey on all three profiles before review of a replacement. |
| Gameplay repairs | Count bounded useful damage across reloads while awarding current XP at victory. Reserve the launch lane at the skiff seller. Prioritize an in-range caption above projected water. Use active time for shared fishing reservations in the display as well as at cast time. |
| Travel and season checks | Test marked fords on foot and in the saddle, actual wilderness outside stream banks, early spring snow on northern roofs, Farming requirements for glassbell, seasonal practice and catch availability. Check separate selectable labels in a crowd, a mounted crossing after the region loads and native camp controls after scrolling. Preserve inventory, damage, persistence and timing checks. |
| Second full review | [50945900444](https://github.com/caseyschindler123/Brasswake/actions/runs/50945900444) on `99d4cbee` had six failures across five jobs. Repairs covered saved castle entry, moving camp buttons, rain on crops, scene restoration and a reload during harbor audio. |
| Final review | All 89 local groups passed on `00cbe5f1`, including 384 browser cases. All 16 GitHub jobs passed after one exact replay. |
| Publication | The [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) records the approved archive, hosted checks and remaining limits. |
