# Fishing market economy, December 8, 2026

The approved first-sale quotes bring a traveling Fishing-100 specialist into range of a level-50 Swords-100 Warrior using a 280g kit. A two-hour fishing circuit clears about 2,600–2,900g before rare advancement rewards. The modest-kit Warrior controls return 2,972–3,168g. The sporting routes still have different costs, risks and repeat limits. The implementation is a local Central Lake candidate. [Fishing plan and pricing rules](../plans/2026-12-08-central-lake-and-fishing-records.md#fish-market-and-tackle-loss) · [Gameplay decisions](../02_GAMEPLAY.md#decision-log)

## Method and purse results

Use the whole 30- or 120-minute window, including movement, unproductive attempts, 20 seconds of SQL attention per submission, and completed market visits. Default accuracy is 90%. Fishing allows 4% hook timeouts and distributes the remaining presses from 1,000 to 2,000 ms. The weaker control uses 40% wrong SQL, 15% timeouts and 800–2,200 ms for remaining presses. Credit cash when a buyer or order pays. Deduct bought and lost tackle where relevant, supplies, and fines. Keep unsold inventory, food, gear, companion utility, XP and rare award items outside the cash totals. Skiff ownership is assumed in expert fishing. A first skiff costs 15g and a new character begins with 30g.

The primary fishing replay uses 512 seeds starting at 0x7dc4a5b1 with stride 8,471. It uses captured patch availability and legal route lengths from 64259add, with the 432-second offshore window from ff8cf5d1. Fishing input, attention, travel pace and market service are modeled. The short northern route has a 40-minute middle port limit in the two-hour window and budgets the return to the starting buyer. The independently evaluated order circuit uses 1,024 seeds starting at 0x7dc4a5b1 + 0x121a0 with the same stride and a different port schedule. The settlement reconciliation at `0ca619ce` reused the same seeds, route and attention assumptions. It replayed market trips, the eligible work clock and ledger review with the integrated catch-identity requirements.

| Fishing route and policy | 10 min | 30 min | 120 min |
| --- | ---: | ---: | ---: |
| Northern, rank 100, old ordinary retail | 8g | 19g | 42g |
| Northern, rank 100, approved prices | 418g | 979g | 2,897g |
| Northern in reverse, rank 100 | 120g | 582g | 2,861g |
| Northern, rank 100, weaker accuracy | 236g | 538g | 1,584g |
| Southern, rank 45 | 132g | 330g | 1,137g |
| Southern, rank 45, weaker accuracy | 66g | 198g | 609g |
| Southern, rank 0 | 0g | 5g | 20g |
| Highwatch only, expert Deep Strip | — | 1,079g | 1,103g |
| Independent northern circuit, sales only | — | 920g | 2,628g |
| Independent northern circuit, exact-catch Watershed | — | 776g | 2,679g |
| Earlier Watershed model, generic provisions | — | 731g | 2,737g |
| Independent northern circuit with inspection | — | 854g | 2,832g |
| Independent optimized three-port Deep Strip | — | 1,084g | 2,813g |

The primary expert 120-minute P10–P90 range was 2,328–3,460g. At 10, 20 and 30 seconds per SQL, its two-hour medians were 2,909g, 2,897g and 2,847g. Highwatch → Aldermoot → Kell → Highwatch follows 412, 511 and 385 walkable tiles between ports. The southern route starts in Tallyport, visits Four Fords and Haverly, then returns. One-site and pooled waters share the same quote schedule across buyers. The approved difference keeps a concentrated 30-minute school useful without allowing it to sustain the same hourly rate. A rejected species-only schedule produced 2,722g in 30 minutes at the focused Strip spot.

The cast fixes Fishing rank at reservation for the hook and SQL landing rolls. On landing, the receipt uses that rank, the water class, species and weight to fix the held quote. A catch eligible for a Collector offer can use the higher available amount as its single settlement. Changing skill or visiting a different buyer after landing leaves the held quote unchanged.

The exact-catch Watershed route had a two-hour P10–P90 of 2,101–3,230g. Sales only had a range of 2,091–3,170g. Watershed paid 381g in 89.45% of two-hour trials and in zero trials by 30 minutes. The 776g at 30 minutes came entirely from selling surplus catches while holding eligible fish for the order. Net inspection paid 375g in 66.4% of two-hour trials and never paid by 30 minutes.

Watershed opens at Fishing 95 and requires 24 minutes of eligible work, ledger review, and surrender of three exact held catches from at least two physical sites. A pooled offshore school counts as one site across quota buckets. The surrendered fish can no longer be sold. The earlier generic-provision model used packed food and treated separate quota buckets as separate sites. Only one order is active at a time.

A same-save repetition of the first northern circuit returned 0g at the median and 342g at P90. Crossing to unspent southern waters and returning yielded another 2,426g. With all 292 calendar-day attempts spent, no new fish sold. After a calendar rollover, the next northern window returned 2,880g. Held fish from earlier windows remain eligible for one sale. Rank zero is a slow route from an empty purse even though three 5g ordinary fish equal the skiff price. An illustrative three-site, 12-attempt starter sensitivity earned 7.10g on average and reached 15g in 16.2% of runs.

Named Deep salvage uses the same allowance system and has a separate projected 1,549g per hour on its legal three-port route. The Highwatch native pearl paid 280g after one attempt at the named contact. Models that mix salvage with timed catches debit that salvage allowance before fishing. They never count the same attempt twice.

## Other professions by wallet

The Warrior controls use 64 paired seeds from 1729 through 1792 and finite authored enemies or camps. The late land, workshop and rogue controls use 128 seeds from 608241 through 608368. Both use the same default SQL time and wrong-answer rate. The 30/120 columns are totals, including real modeled cash expenses. Only household sales affect the household column. Household-to-character transfers do not add gold.

| Route | Purse 30 / 120 min | Household 30 / 120 min |
| --- | ---: | ---: |
| Warrior, starting Swords 40, Rat Rocks | 297 / 1,266g | — |
| Warrior, Swords 100, modest-kit Paper Mill | 721 / 2,972g | — |
| Warrior, Swords 100, modest-kit Archive Wardens | 1,085 / 3,168g | — |
| Warrior, Swords 100, established-kit Paper Mill | 1,095 / 4,803g | — |
| Harvesting 100, Tallyport Wetland and wild oats | 774 / 3,096g | 67 / 314g |
| Farming and Harvesting 100, four Tallyport oat plots and Granary | 399 / 1,995g | −13 / 56g |
| Smith 100, self-funded fittings and surplus gear sales | 167 / 3,177g | — |
| Carpentry 100, self-funded Archive Shelving | 855 / 3,720g | — |
| Alchemy 100, self-funded Field Medical | 663 / 2,736g | — |
| Inscription 100, self-funded Sealed Wards | 567 / 2,448g | — |
| Taming 100, pony placement | 379 / 1,516g | — |
| Taming 100, companion welfare surveys | 375 / 1,500g | — |
| Stealing 100, Aldermoot rival, conditional model | 760 / 2,800g | — |

The established Warrior kit has a 5,324–9,392g retail equivalent before earned and unpriced items. The controls pull one enemy at a time. They omit the unknown frequency of unscripted adds. Farm plots need a legal cottage and four tills at 4,400g plus seeds. Growth uses foreground time apart from the active advancement clock. Four plot market-only farming paid 27/140g household in 30/120 minutes, and market-only Highwatch wild harvesting paid 139/608g. The late orders require rank 95. The self-funded workshop model starts with 100g, buys Circle I material at 6g a unit, and consumes the actual materials and products. Buying Circle VIII ingredients to sell Fine weapons lost 125g per attempt on average. Mythic lost 820g per attempt before the value of 12 sigils. Low-tier production used by mastery-gated work orders is the stronger measured craft route.

The ordinary stable pays nothing for release. Pony placements consume an eligible animal and require a 4,400g cottage and stall plus food. Welfare surveys need three actual sightings and no stall. A retained pony’s movement and cargo are utility. The Aldermoot rival model starts with 300g after obtaining the 300g Circle VIII Shadows page. It includes fines and cooldown actions and assumes the usual opening can be made. Its P10–P90 was 1,656–4,040g over two hours. The normal opening and repeated route still need browser verification.

## Play receipts and rerun

The independent audit at `0ca619ce` passed 42 focused checks, covered all 66 species, and exercised 54 quote combinations across water classes, rank points and weight boundaries. A rank-45 reservation still quoted 66g after the fixture advanced the actor to rank 100. The touch Chromium receipt at d4b94030 landed a Harbor Sprat after reloading its SQL draft and kept the purse at 30g. The integrated audit confirmed a stable 111g quote across buyers and one 111g credit through concurrent sale attempts. The sale removed the fish from Watershed evidence. Native ledger review paid 381g and consumed three prepared replacement receipts from two physical sites. The legacy order separately paid 381g for three generic provisions. The fixture advanced the qualification clock. Separately, a native Archive Shelving delivery bought 84g in materials, delivered the shelf and chest and paid 1,047g for a 963g gain.

Run from the repository root with Node 24. The first command uses the current game quote, catch catalog, landing odds and record rules with the checked-in sample of lawful approaches and bounded patch availability. It reruns the primary circuit, weak and slow/fast controls, focused tackle and the same-day/rollover sequence. The independent settlement replay and other profession measurements above are recorded comparisons. Use the normal game tests for exact transaction behavior.

~~~powershell
node game/test/balance/fishing-market.cjs --out work/fishing-market.json
npm ci --prefix game
node --test game/test/fishing-cast.test.js game/test/fishing-catalog.test.js game/test/fishing-landing.test.js game/test/advancement-orders.test.js game/test/save-compatibility.test.js
~~~

Omit --out to print medians and write no files. Use --samples 8 for a smoke run. Output includes source hashes and P10/P90. Recapture geometry after a change to buyer location, navigability or patch availability. Confirm normal and Developer Mode on the combined release candidate before publication. [Replay source](../../test/balance/fishing-market.cjs) · [Captured route inputs](../../test/balance/fishing-market-fixture.json) · [Sale and Watershed rule tests](../../test/fishing-landing.test.js)
