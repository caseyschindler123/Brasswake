# Five profession containers

14 December 2026 · Complex · [Published and verified](../RELEASE_HISTORY.md#profession-containers-and-the-guided-first-day) · Closed

## Outcome

The Bag gives a player one place to find fishing, field work, taming, alchemy and crafting. A first-time player can take Reid’s free box, equip a pole, choose a lure, cast at the pier with Reid, and find the resulting fish and personal record. The same controls carry over to the four other professions. The highest risk is losing or duplicating goods when an item can be used from several menus, especially across death, reload and interrupted transfers.

The preceding gameplay deployment, hosted tests, documentation and separate browser retry workflow are complete. The [verified release history](../RELEASE_HISTORY.md#exact-browser-retries) records both deliveries. The shared starting revision is 06c902a6ddd3b6daf11aec96a2839039df9d8bae. It includes live gameplay 11409ee0 and workflow revision 155edf81.

## Decisions and boundaries

- Five permanent, dedicated slots below spare equipment and above ordinary Bag items. In landscape, keep spare equipment beside the paper doll for dragging. Tackle Box, Field Satchel, Tamer’s Kit, Alchemist’s Case and Artisan’s Toolbox occupy no regular gear slots. Unowned silhouettes explain how to acquire each container. Every profession has three visibly distinct tiers. Buying an upgrade transfers its contents and current selection, then replaces the old container.
- Each container, its tier, owned profession books and bound pages are blessed. Carried supplies, loose pages and selected tools fall on the player’s lootable corpse. Permanent knowledge, guide discoveries, learned recipes, records and skill survive. The ordinary protected introduction and the death rules for unrelated equipment continue to apply.
- Reid gives the first box free when the player chooses fishing. He teaches actual use. No 100-gold charge. A pole includes its reel, line and bobber. A player can change the pole, lure or optional bait independently. No separate reel, line or bobber inventory. The bobber is permanent and cannot be lost.
- Field covers both farming and foraging. Keep caught fish in the Tackle Box ashore, outside ordinary Bag slots, with separate cargo capacity aboard. Keep world plots, workers, stables, ownership, boat cargo, household funds, existing SQL teaching and profession requirements. Preserve ordinary access to vendors and lessons. No new hunting, cartography, inscription or thieving system, dungeon minimap, riverside construction, character reset or unrelated balance work. Existing-character conversion is outside the goal. Never erase an existing save to make a new flow work.
- The release used no paid generation or changes to generation settings.

## What the player sees

The full-screen view uses the Bag’s visual language and the same close, back, inspect, compare, equip and use behavior across all five containers. Show the active setup at the top, a grid with counts and remaining capacity, then relevant collection and progress views. Keep frequently used actions reachable on a phone. Closing returns to the previous item, tab and scroll position. At water, provide direct access to tackle without another trip through the rod sheet. Use named controls, keyboard focus and text or shapes alongside color. Prevent overlapping controls in portrait and landscape.

Use the normal merchant product list, coin display, price, details and comparison against the currently equipped item. Show missing gold, full storage and prerequisites before purchase. A buyer can inspect unaffordable items. Buying and equipping remain explicit, with an immediate equip option for a purchase. Keep owned items separate from items for sale. Preserve the same selection after returning from details.

| Container | Active setup and supplies | Collection and progress |
| --- | --- | --- |
| Tackle Box | Pole, complete lure, optional bait, catch inventory and quick access from water | One illustrated fish journal with species, hints, habitat, shore or boat access, effective gear, requirements, catches, best weight, place and date, filters and completion |
| Field Satchel | Hoe and gathering tools, seeds, harvested crops, wild plants and fungi | Herbalist’s Atlas, firsthand discoveries, known uses, gathered totals and farming progress |
| Tamer’s Kit | Crook, available offerings and soothing supplies with counts and preferred food | Creature guide, animal roster, skill needs and free or reserved stalls. Animals remain in the stable system |
| Alchemist’s Case | Brewing tools, eligible ingredients and finished potions, including the Healing Draught | Known recipes, requirements, available batches and results at the real workshop. Keep combat and quick-use potion access |
| Artisan’s Toolbox | Trade tools, regional materials, patterns and previews for equipment and carpentry | Known patterns, requirements, output destination and crafting progress. Keep other bench operations accessible |

### Profession books and loose pages

The only way to open a profession book is through its corresponding kit. Put Fishing Waters in the Tackle Box, the Herbalist’s Atlas in the Field Satchel and the Field Guide to Creatures in the Tamer’s Kit. Omit the prototype bookshelf from the game. Remove direct Bag book shortcuts and any route from a vendor, NPC, map or HUD that bypasses the kit. Keep general cartography available. A species entry opens the existing world map with View Map and returns to that same entry and scroll position. A player without a purchased book can still inspect their own catch and collect knowledge. Keep reports saved until the relevant guide is available. Preserve the free Dock Cat introduction.

Make the whole illustrated book a touch and keyboard target with a readable name. Use three realistic, distinct, game-quality book images at actual menu size. Show leather grain, a bound spine, page edges, worn corners, lighting consistent with the inventory and embossed details. Use a blue fishing book with a fish, a green botanical atlas with leaves and a brown creature guide with a paw. Review both the cover and its small inventory-scale rendition on phone and desktop. The existing private study uses placeholder covers and sample illustrations. Do not carry those into production as final artwork.

Fishing Waters, the Herbalist’s Atlas and the Field Guide to Creatures each cost **100 gold** at a bookseller. This is the agreed price for each title. Charge the buyer’s carried gold once per title per household. All three together cost 300 gold. Ownership is permanent, blessed and shared across the household. Purchases take place only at the bookseller. A locked cover in the kit may show the price and where to buy it.

Before purchase, let characters practice each profession, complete the introductory lessons, receive leads and discover species. Save this knowledge as it is earned. Once the household owns the guide, each character sees their own accumulated knowledge when opening it in the kit. Give immediate access to illustrated common and uncommon species, basic facts, uses and requirements. Keep personal reports, newly bound discoveries, observations, progress and map history per character and world. Access to a book alone does not reveal geographic intelligence. Merge the guide and the personal record on one species page. Keep earlier catches without a precise location unmarked.

Expand sealed drops with missing species pages and supplementary reports. Include rare finds in regional encounters, chests, wrecks and suitable exploration rewards. A loose page can be inspected before ownership and remains lootable until bound. Use Add to Book inside the matching kit. A successful binding consumes exactly one loose page, updates completion once and preserves the discovery on death. Retain reports and observations that predate a book or page. Handle duplicate pages, direct discoveries, failed saves, double taps, reloads and character switches without repeat progress or loss.

Give players many legendary finds across fish, plants, fungi and creatures. Rarity can come from habitat isolation even for tiny fish. Include a small fish restricted to a particular wilderness pond, a species living in only two lakes and an offshore species near a named island. Use the mockup’s 12 fish, eight botanical and four creature legends as design examples. Confirm the final roster, real spawn rules, legal approaches, hints and distinct illustrations against the verified build. Do not turn example map pins into claims about existing spawns.

## Reid Wagner in Tallyport and beyond

### Five introductory lessons

Keep Reid based at Tallyport’s nursery, available for lessons and escorts until the character finishes all five activities in that world. Keep the player free to choose the order, pause, resume or skip the guided day. Tamsin’s first-day activity requirement is satisfied by any one completed lesson, including the new taming lesson. Preserve her introduction, farewell, vault invitation and Hint Key. Track the actual first floor of the Bilge Vaults through the first seal. Dojo competition remains optional. The other four activities remain optional for first-day progression. Neither meeting the cat nor skipping the guide counts as completing a lesson.

| Activity | Proof of completion |
| --- | --- |
| Foraging | Finish the wild oats lesson through the existing collection and market steps |
| Fishing | Equip a valid pole, cast on the green water at the pier and land the guided Harbor Sprat. Require the saved landing for credit. |
| Farming | Water the teaching bed using the real care action |
| Alchemy | Brew the Healing Draught at the teaching bench |
| Taming | Complete a guided offering and taming interaction with the Dock Cat on the quay |

For the Dock Cat, introduce the Tamer’s Kit and its free cat entry. Inspecting the cat still records a sighting. Show a prompt to look inside the kit and remove the current automatic guide opening. The bookseller’s free introduction must also respect kit-only access. A paid book, owned house or permanent stall must never block the starter lesson.

Proposed beginner flow for playtesting. Reid supplies a practice offering of fish if needed. Show the cat’s food, demonstrate the ordinary offering and patience controls, teach when to use Soothe and complete a first-circle taming activity. Keep the tutorial cat on the quay for others. This practice cannot grant a permanent companion, consume a stall, add a false successful tame to the map or generate repeatable supplies. Keep ordinary wild taming, food costs, SQL requirements and ownership rules intact. Test a resource-poor new player, missed attempts, an earlier cat sighting and a character who already owns a cat. Save this lesson separately from the existing cat sighting.

### Departure and rare reunions

Give Reid a brief farewell when the last lesson is complete. Save completion and departure once, finish any open lesson dialogue and escort, then let him leave town without disappearing mid-interaction. Replace four-lesson graduation text, stale nursery objectives and directions from other characters. Keep reviews and instructions available through the relevant kits or lesson records. A skipped, interrupted or failed lesson remains available in town. Check transitions on reload and character switches. No character can see town and wandering versions of Reid at the same time.

After departure, Reid is a legendary fisher, forager, farmer and tamer. Make him a very rare, recognizable wanderer in reachable remote places across the eight regions, including isolated waters, wooded trails, farms and island destinations. No permanent route marker, published schedule, guaranteed reunion or progression dependency. Use a persistent encounter identity so reloading or reopening dialogue cannot reroll rewards. Confirm rarity and route safety against the actual world before balancing.

When eligible knowledge remains, a reunion always gives the character something genuinely new. Prefer an unknown legendary species, then an unknown rare species, then a useful refinement to an incomplete entry. Use the character’s existing evidence, including discoveries made without a book. An occasional missing page can accompany that lead, following normal loose-page and binding rules. Avoid spoilers for sealed subjects, duplicate rewards and fabricated observations. If all eligible knowledge is complete, acknowledge a real accomplishment without inventing another reward. Save the encounter and reward together. Use the overhead field-note feedback for a saved lead and a distinct receipt for a physical page. Keep Reid’s reunion separate from commerce.

### Reid acceptance checks

The coordinator owns the lesson progression, Tamsin handoff, dialogue, objective tracking, departure and reunion logic. The field and taming builder supplies the guided cat interaction. Fishing, inventory and workshop builders provide their lesson actions and recovery checks. Test every lesson as the first and last, a guide skip, failed saves around the fifth completion, returns after death, and two characters at different stages in the same household. Walk both the short and complete routes, including the first-day Oats approach on desktop and phone. Exercise forced encounters in test fixtures across regions, partial and complete journals, exhausted leads, duplicate interactions, handoff without a guide, recovery of a dropped page and an ordinary playthrough that never meets Reid again. Preserve normal traveler populations and frame budgets.

## Finding species and meeting people

The Bag, five kits, journals, field reports, map, catch details and recovery menus are for managing belongings and knowledge. Remove all market, buy, sell, remote loan and paid upgrade actions there, including shortcuts through an inspection or comparison. Keep a noncommercial action such as inspecting a fish or setting a waypoint separate from a transaction. The player must approach an eligible merchant, talk to them and open their stock. Check the active vendor, character, world, distance, item, quantity, price, funds and capacity again at confirmation. Leaving, dying, changing characters or reopening an inventory invalidates old offers. Preserve ordinary vendor services and household operations.

### Roaming specialists

Populate the eight regions with identifiable fishers, foragers and tamers. Reuse the adventurer travel and interaction system. Plan routes around reachable shores, docks, rivers, appropriate plant and mushroom habitats, pastures and creature territories. Give each traveler a name, home region and profession, a recognizable activity and an optional conversation. Avoid blocking walking routes, merchants, fishing access, lessons and other encounters. Preserve existing adventurers, their saves, population and frame budgets. Use the art register before adding any new held tools, poses or outfits.

When approached, a traveler may share a brief, locally accurate observation about a fish, herb, mushroom or animal. Let a character ask what has been biting, growing or passing through. A traveler who has no news can say so. Record useful news immediately in the corresponding character journal with speaker, region and clue. Tell the player which book recorded the lead. Keep any book access inside the corresponding kit. Keep these encounters free of commerce and separate from shops. Pick real habitats, respect shore versus boat access and avoid unreachable map pins. Prefer a lead the character does not have. Repeating the same clue, reopening a conversation or reloading cannot award more knowledge.

### Learning from an NPC

When a conversation with a roaming specialist, bookseller or other NPC successfully saves new knowledge, show a small book icon and brief text above the player. Use “New lead · Channel Herring” for a first tip, “Range narrowed · Channel Herring” only when the search area shrinks and “Field note added · Channel Herring” for another useful fact. Use the actual species name or a spoiler-safe subject for unidentified species. Match the wording to what the player learned.

Reuse the rhythm of the existing two-second experience notification. Wait until the dialogue no longer hides the character. Queue distinct updates when needed, prevent overlaps with XP or combat text and keep long names legible on phones. Provide equivalent accessible status text and a reduced-motion presentation. No modal or extra tap. The saved journal keeps the detail. Never award XP, a catch, a sighting or a tame for a report. Suppress the notification for repeated information, no-news dialogue, cancelled or failed saves, reopening or replaying a conversation, reloads and stale character or world events.

### Discovery and map progression

| Knowledge | What the player learns | Map behavior |
| --- | --- | --- |
| Undiscovered | Basic illustrated facts for included pages. Use a missing-page outline for unrevealed species | No geographic overlay |
| Reported | A credible lead or bound report adds a region and habitat | Show broad gold shading. Independent leads may narrow the range before firsthand discovery |
| Discovered | Personally land the fish or see the plant, fungus or creature. Direct exploration may skip the report | Show the recorded area and allow a waypoint to a reachable approach |
| Well studied | Multiple independent observations reveal more precise patterns and useful species details | Show stronger shading, refined habitat boundaries and personal encounter history |

View Map opens one pannable, zoomable world map with two independently visible layers. Draw translucent gold ranges that follow actual eligible terrain, water and habitat boundaries. Use stronger shading as confidence improves. Preserve separate patches, coastlines, lake outlines, island waters and woodland. Respect discovery limits, withhold exact secret locations from broad hints and avoid generic circles or a whole region when only a portion is suitable. Preserve the blue player marker. Use a legend, text and shapes alongside color. Allow a waypoint to a reachable known approach, with no guarantee of a current spawn.

Overlay green markers for personal landings, harvests and successful tames. Use white markers for personal sightings. Store new events at the actual encounter site with a stable identity and date. Cluster repeated encounters into numbered markers that open a list of individual records. Retain the date, location, weight, pole, lure and personal-best indication for each landing, the quantity for harvests, and sighting or tame outcome and food used for creatures. Preserve earlier area records as approximate, with no invented coordinates or equipment. Keep knowledge after death and reload. Tune the repeat threshold against encounter frequency.

### Fishing directions

Fishing has no player-selected depth. Give the actual location, habitat, access, useful tackle and applicable time windows. Distinguish coastal and offshore habitats using the species and water at that site. Use the same wording in the gear picker, merchant comparisons, traveler reports, species entries and map. Recheck the Highwatch outer shelf against the actual reachable water tiles. Exclude unverified locations from tips and shading. Check that no screen asks players to choose a fishing layer or recommends a depth. Verify the available sites and tackle against the post-release baseline.

### Scope and checks for this addition

The coordinator owns traveler routes, dialogue, field journal, map and XP-style notification integration and will review the change on Astra 6.3. The Bag and merchants builder owns the three covers and kit-only navigation. The inventory builder owns loose-page custody and binding transactions. Fishing and field builders provide validated habitat data and entry views. The same Bag and merchants builder owns the inventory versus vendor boundary. Before implementation agree on one owner per shared file. Check all three professions across regions, including an herb and a mushroom, no-news dialogue, duplicate and independent clues, direct discovery, rare species, known-area navigation, cross-region travel, interrupted saves, character isolation and unchanged combat and route performance. Verify the three exclusive book paths, realistic covers and missing-page flow. Capture a first NPC report, a narrower range, a duplicate, a failed save and concurrent XP. Check both map layers together, isolated areas, distinct event details, clusters, legacy accuracy and round-trip focus. Confirm that no inventory or rumor path can trade, even with a stale vendor interaction, and verify actual purchases and sales at a valid counter.

## Starting values for playtesting

Reid’s free box comes with a basic pole and two starter lures. Start with room for one pole and two lure stacks. Upgrade prices, capacities, tool bonuses, source availability and rarity curves are proposed balancing inputs. Test early acquisition, session length, upgrade cost, replacement after death and high-level rewards before locking them.

| Fishing tier | Price | Poles | Tackle stacks | Personal catches |
| --- | ---: | ---: | ---: | ---: |
| Starter | Gift | 1 | 2 | 10 |
| Angler’s | 750 gold | 2 | 8 | 30 |
| Master Angler’s | 5,000 gold | 4 | 15 | 60 |

- Give a basic pole and two simple lures once, including a spinner. Let a player use eligible bait from shared supplies even with both starter lure slots occupied. Identical consumables stack within one slot. Distinct bonuses or grades stay separate. Count selected gear toward its capacity. Never charge twice for a shared stack.
- Test replacement and storage before selling another pole to someone with one slot. Offer a clear swap, sale or storage route. Prevent a full box from silently discarding rewards. Retain a cheap or free basic rig recovery path and an affordable way to replace lost tools without repeating a starter gift.
- Prototype pole limits around 5, 15, 40, 100, 300, 600 and 1,200 lb. Verify against actual fish distributions in every region, including the largest potential catch. Material sets base strength. Show the effective maximum and effects on timing, attraction, loss or rarity. Include magical poles and lures with bounded effects and meaningful alternatives. Keep guaranteed lesson and mandatory progression catches attainable. A fish exceeding the effective limit gives explicit feedback and cannot be kept. Keep incompatible water, over-limit fish, failed hooks and tackle loss distinguishable.
- Use counts ashore and weight aboard. Show remaining capacity before a cast. On a full personal catch list, keep a caught fish pending while the player chooses whether to release it or swap it for a stored fish. Preserve individual weight, sale rights, charter shares, personal records, collector and consignment rules. Count a landed fish once, including a voluntary release. Reload must resume a pending choice.
- For the other four kits, start with a free basic tool or container through the relevant lesson, workshop or supplier. Support starting classes and skipped lessons. Make upgrades buyable and useful through more tool or supply space. Size the first tier against real lesson quantities, common recipes, drops and stall requirements. Confirm no loss of an essential action or dead end when a starter kit is missing, full or empty. Validate capacities and economics in the builder plans.

## Implementation milestones and ownership

Five builders cover inventory and recovery, Bag and merchants, fishing, field and taming, and alchemy and crafting. Astra 6.3 reviews designs, plans, code, integrated behavior and release evidence. Builders draft plans on Astra 6.2 and implement approved work and fixes on Sol 6.2. All builder plans use the same verified starting revision. Review dependencies and accept one owner per interface before implementation. Builders work in separate worktrees with scoped files and tests. The coordinator owns the only integrated changes to shared entry points, global navigation, build registration, cross-feature fixtures, shared CSS and documentation. Commit dependencies in order and recheck the combined result.

| Stage | Owner and deliverable | Check before moving on | Status |
| --- | --- | --- | --- |
| 0 | Coordinator verifies prior release, fetches main, records the exact branch point and checks scope against current source | Published identity, passing live checks and documentation closure and subsequent workflow verification all match the explicit handoff. Reconcile later changes and preserve all existing work | Verified on 14 December |
| 1 | Inventory and recovery builder defines storage, item references, transfer rules, upgrades and death. Coordinator integrates save and gameplay hooks | Test round trips, cross-use and recovery with mixed contents and no normal Bag loot | Verified and shipped |
| 2 | Bag and merchants builder owns shared container views, product details, inspection and scoped styles. Fishing builder delivers the first complete trip | Review actual Bag, seller, tackle, records and recovery captures. Play Tamsin through Reid, an upgrade and a full-box decision before repeating the controls | Verified and shipped |
| 3 | Fishing builder completes pole and lure catalog, loss, catch decisions, rewards and boat transfers. Field and taming builder connects both kits and the Dock Cat lesson. Coordinator integrates all five lessons, Reid’s departure and reunions, roaming specialists, overhead messages, knowledge ranks, encounter history and map layers. Alchemy and crafting builder connects the two workshop kits | Verify each profession from acquisition to use to upgrade. Check cross-use, both first-day milestones, rare encounters and every new asset | Verified and shipped |
| 4 | Coordinator integrates the accepted commits, shared game handlers, SQL and tutorial changes, tests, balance and documentation | Whole project diff, all five phone and desktop flows, complete test selection, developer receipts and integrated regression checks | Integrated and verified |
| 5 | Coordinator selects this project’s reviewed sources, verifies one frozen candidate, obtains approval and publishes | Successful exact run, approved package, hosted identity, live checks and documentation on main | Published and verified |

### Arrival and first-day revision · 14 December

Casey included the following changes in this build. Check the actual player controls in both orientations and review 390 × 720 and desktop captures. Use disposable saves for deletion.

- Keep the exact world deletion phrase, edit field, caret and status visible between keystrokes and through rotation. Preserve both confirmations and account fencing.
- After Tamsin writes the cleat query on the Marigold, have her tell the player to tap Run. Keep the control highlighted until they do. Enlarge existing named dialogue portraits, center Odalys’s plate over her head and stack Tables, Commands and Help vertically in battle SQL.
- Put three targetable gulls in an open waterfront clearing. Keep their saved life identities. Have Tamsin explain tapping a gull and then Attack before the hunt. One independent correct query earns five basic attacks including the first. Repeat on the selected live target at weapon speed. Let the player spend the remaining dots on the next selected lesson gull. No voluntary boost, household mastery score or unlock from practice.
- Reid gives the free box, pole and lures directly. Let players open it from his dialogue. Match Tamsin’s running pace while catching up. At the pier tell the player to tap green water. Offer a reachable patch even after depletion and pause the marker exactly at center until Set the hook is pressed. Save through interruption. Land one ordinary Harbor Sprat regardless of skill or luck, using real catch, capacity and journal rules. Leave ordinary fishing and previously completed lessons intact.
- After any one lesson, Tamsin directs the player to Bilge Vaults Floor 1 and its first seal. The practice cellar and dojo remain optional. Reid stays until all five lessons and his own farewell.

### Implementation decisions on 14 December

Astra 6.3 reviewed the five plans. The builders confirmed Sol 6.2 implementation from the shared starting revision. Keep one authoritative physical item for each shared reference. A landed fish awaiting a full-box choice is a single pending claim. On an unprotected death, move it to the corpse and clear the choice in the same save. Keep its original journal event. Releasing it preserves that event. The Dock Cat offers a practice serving and requires no stall. Only an explicit selection may spend an ordinary personal fish. Exclude charter, legendary, pending and reserved catches.

For playtesting, start the Field Satchel with one tool and four supply stacks and the Tamer’s Kit with one tool and three stacks. Double those stack counts at each upgrade, adding one tool place each time. Start both workshop kits with one tool and four stacks, then two tools and eight stacks, then four tools and twelve stacks. Test all four nonfishing upgrades at 150 and 750 carried gold. Check access after skipping the introduction, the existing five-material draught and a four-material alternative that spends one harvested bladderwrack. Keep practice stock separate. Confirm affordability and recipe balance before acceptance.

### Inventory contract

Give every physical item or stack one authoritative location. A menu may show a reference to it elsewhere. Keep instance-specific properties, count, weight, origin, ownership and equipment state. Resolve actions by current identity and quantity. Verify the selected character, world, activity, capacity and cost before committing a change. Handle shop double taps, failed saves, stale tabs and reloads without granting goods or charging twice. Character goods, shared household property and cargo retain their actual owners. Existing item quantities must not appear as extra stock just because the same goods can be used as bait, feed or ingredients.

Integrate the Bag, equipment slot and world-action checks, including casting, swapping tools and returning to combat. Remember the prior combat weapon when it is still owned and legal to equip. Clear stale selections on consumption, sale, deposit or death. Keep actions blocked during unresolved casts, paid encounters or pending transactions as appropriate. Access to unrelated books, combat shortcuts and required SQL remains functional. Open profession guides only in their kits. Check all sources and sinks including vendors, rewards, house and bank storage where supported, crafting, farm stands, gifts and boat transfers.

### Death and recovery contract

Move each eligible carried item exactly once to personal remains, even when only kit goods are carried. Cover gear, spare and equipped tools, tackle, bait, seeds, produce, specimens, offerings, ingredients, potions, materials, unbound pages and physical patterns. Books, bound pages and learned information stay. Remove links to dropped items from other views. Never duplicate spent bait, a committed offering, pending catch, insured ordinary gear, stored supplies or cargo. Integrate existing death protection during the guide, healer return, body placement and timer, indoor and dungeon exits, second-death replacement and offline reload.

Single take and Take all restore items to the correct destination up to capacity. Leave overflow recoverable on the corpse with a visible explanation. Preserve exact stacks, catches, magical properties and unique IDs through partial recovery and reconnect. Keep newly equipped replacements in place. Recovery must not award a second discovery, reward, stat gain, insurance charge or skill increase.

### Art and review

Use existing approved imagery first. Inventory illustrated icons by tier and family, missing references, source ownership and acceptance evidence. Follow the character art register for new held equipment, inspect grip, scale and cast alignment across supported poses, preserve baselines and never edit generated coordinates or distribution files by hand. Obtain separate approval for paid runs or changed generation settings. Continue independent work while an art decision is pending. Review first-use, empty, full, equipped, blocked, selected, upgraded and recovered states on real captures.

### Book purchase checks

Check each title at 99 and 100 carried gold. At 99, show the one-gold shortfall and leave the balance and ownership unchanged. At 100, deduct exactly 100 and unlock that title only. Verify the same price in the shop list, confirmation and transaction. Check repeat taps, a failed save, a second household character, death and reload. Confirm that prior discoveries and reports appear for the correct character without new rewards. Test all five Reid lessons without buying a book. Keep Reid’s starter box and the introductory Dock Cat entry free.

## Verification and publication

1. Establish actual scope and preserve relevant failures. Cover boundary counts, upgrade rollback, one-time gifts, character and world isolation, reload, export and import, stale actions and duplicate clicks. Record before and after quantities for every transfer and recovery. Test the first, last and over-limit item, especially a death with no ordinary inventory or gold.
2. Run real player journeys in addition to targeted fixtures. Prove the new-player path with Tamsin and Reid, skip and revisit, gear inspection while poor, equip and change lure or bait, native cast, release or keep, journal, sale, cargo and loss. Include ordinary foraging, planting and harvest, feeding, Soothe and reserved stalls, workshop success and failure, potion quick use, equipment and furniture output. Confirm that field goods used by two professions decrease exactly once.
3. Test one combined death with five loaded kits, active tools and cross-listed supplies. Reload before and after partial looting, fill a destination, recover the remainder and verify expiry and replacement separately. Test normal gear, guide protection and existing SQL progression as controls. Verify that bank, property, stable and boat goods remain outside personal corpse contents.
4. Inspect 390×720 and desktop captures, phone landscape, touch and keyboard use, focus restoration, clipping, equipment art and animation. Record real device limitations. Use the project’s full shared-save gate, including selected core, journeys, phone Chromium, phone WebKit, desktop Chromium and offline behavior. Keep assertions, art baselines and conservative unknown-scope selection. Inspect actual case discovery, trace failures and recheck corrections.
5. Update gameplay and architecture owners and dated decisions, relevant art evidence and this status table. Keep future behavior marked planned. Review wording and links and run git diff --check. Each clean source commit needs its exact developer receipt and ready registration with prerequisites. Review the combined changes against verified live and current main. Exclude unrelated queue entries. Confirm interaction checks and combined evidence for the frozen revision before review CI.
6. Track the exact commit through full verification and any required hosted probes. Diagnose each failure before another run. Preserve failed evidence and verify direct-child fixes. Follow the verified retry workflow at handoff. Claim earlier cases only with its proof of eligibility and complete coverage. Present the green commit, run and attempt, archive digest, outcomes and limitations for explicit final publication approval. Promote only the approved package through the guarded workflow.
7. Verify the hosted marker, HTML hash, source bundle, manifest, worker and required live scenarios using disposable state. Cover the new Bag, gift, fishing, linked storage, kit-only book and map access, saved leads, Dock Cat lesson, Reid’s departure, death recovery, reload and unchanged journeys. Use controlled test fixtures for rare reunions and document any limits on observing them live. Record actual runtime, Actions links, date, hashes, results and limits in a single release history record. Link it here, close the plan and push only the verified documentation closure. Keep the project open if any required hosted check or documentation step remains.

## Release evidence

The previous coordinator closed gameplay and workflow verification. The branch point is `06c902a6ddd3b6daf11aec96a2839039df9d8bae` and the live baseline is `11409ee012691af4bbd0a6afd30f60499fb79e1e`. The five source commits in integration order are `01e608bc39c9`, `b1ccf891d521`, `efdb6b62dd81`, `94d53dac9917`, `d9be84c0d0d9`.

Local review on 14 December covered 145 focused rules tests, the integrated core groups, a fresh warrior’s full guided day, early foraging, the original three quay gulls, saved hunt and sale, the interrupted pier bite at zero skill and depleted quota, the actual vault entrance, local vendors, the guide map, Dock Cat practice and rare reunions. Phone Chromium and WebKit both passed the quay sequence and resumed bite. Inspected phone and desktop captures, including deletion, the vertical SQL controls and existing speaker portraits. No physical phone or native iOS keyboard was available.

Fixed an inland target after the quay move, a hidden hook instruction and a short-screen SQL rail. The vault entrance test now starts on its actual landing. The teaching-bed journey reads Reid’s instructions and closes his expanded replies with the visible close control. All 12 class and browser combinations completed the first day on the original candidate. The local release rehearsal passed eight cases. [Full verification of the first candidate](https://github.com/caseyschindler123/Brasswake/actions/runs/49317002687/attempts/1) passed scope, package and core but failed browser checks.

The correction keeps spare equipment within dragging distance of the paper doll, grants a starter Field Satchel on opening a household farm and restores recovered worn gear only to an empty former slot. The browser checks now follow actual body placement, stored gold, the equipped starter pole and both sizes of expanded stall catalogs. The focused tests passed 146 cases including an occupied-slot and duplicate-claim check. Reviewed the corrected Bag at 390×720, phone landscape and desktop. The change affects runtime behavior and multiple suites, so it required another full verification.

[The second full run](https://github.com/caseyschindler123/Brasswake/actions/runs/49345391815/attempts/1) exposed two project issues and the previously observed hostile-pack sprint timeout. The harbor trace showed a fisher’s conversation button covering the tower. Holding Ada mid-step reproduced the missed tap. Reserving the location label’s tap area fixed it on all three profiles. The oats walkthrough could advance past Pause while Reid finished speaking. It now waits for visible choices before paging. The sprint test now starts the joystick and enemies on the same browser frame. The original course, two moving-hit assertions, damage threshold and ten-second check remain in place. No gameplay timing changed. This correction required fresh full verification.

The final candidate passed all 16 verification jobs. Casey approved the exact archive. The eight hosted checks and supplemental profession journeys passed. The [verified release record](../RELEASE_HISTORY.md#profession-containers-and-the-guided-first-day) includes the shipped revision, run links, hashes, coverage and device limits. The release queue is closed.
