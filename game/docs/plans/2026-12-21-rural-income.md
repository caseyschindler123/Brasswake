# Rural income and buyer validation

**Complex · Published 22 December 2026 UTC · [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods)**

The annual replay found that staffed farms and irrigated estates could spend more on payroll and rent than they realized at one stand. Winter dormancy also tied up beds that could produce a cold-season crop. The prepared taming replay in the combined study earned 35 gold per hour through commodity placement. This plan adds active rural sales to address those gaps. Commodity markets, employer wages, career-contract rewards, and wild-lot purchases continue to use their own existing rules.

## Player work and settlement

- **Crop buyer.** Finish a cared-for crop, then deliver its complete lot at the local farmers’ market. Show the quantity, current price, and buyer budget. A sale consumes the physical samples and the recent harvest record together. Bought stock, wild gathers, and employer work cannot create these records. Records are actor-specific, expire after 40 productive minutes and are capped at 24 per actor.
- **Estate care.** Workers and irrigation must actually tend the plant to earn a bulk price. A paid assignment alone grants no credit. Timely hand care can earn a local premium. Growers can lift a dormant crop for one seed and prepare the same bed for winter production. The action discards that crop’s growth and never pays its harvest.
- **Placement.** A companion obtained through an actual tame can earn a premium at a buyer in its capture region after two feed-consuming lessons. A 90-productive-second recovery interval separates lessons. Existing or untrained animals retain ordinary placement. Riders and cargo block placement. A sale frees the stall and removes the animal exactly once.
- **Budget.** The household shares a 260-gold purse each 12 productive minutes for documented crop lots and the premium above an animal’s ordinary placement price. The buyer can pay a smaller service premium near the limit while covering the crop’s commodity value. Traveling, changing characters, reopening a quote, and advancing the environmental calendar leave the purse intact. Regional ordinary buyers and Grove’s distinct wild-lot buyers still have their own limits.

## Verification and handoff

| Milestone | Verification | State |
|---|---|---|
| Comparison | Replay the same annual rural schedules against `9b767e886facb8ba5dcaa64d662abc287387443d` and the candidate. Separate realized cash, working costs, and startup decisions. | Scripted and measured during development |
| Settlement | Verify the produced lot, quantities, stale terms, rollback and retry, dormancy, training, placement, and the shared purse. Exercise actual menus on supported browser profiles. | Developer evidence pending |
| Review | Preserve the original failure or verified control. Review the full combined tests and annual economy before publication. | Coordinator review pending |

The annual study runs `game/test/balance/rural-income-study.cjs` against a supplied source tree. The comparison uses three seeds, paid feed and labor, 20-second SQL with errors, and explicit trips and cash transfers. It excludes employer wages and retained assets from operating income. Prepared routes and scheduled trips cannot establish human earnings or level-70 parity. The shared seasons study owns the final cross-career comparison and any further calibration.

## Annual replay findings

Each modeled year covers all four seasons. The results below are annual operating net gold per hour across three weather and SQL seeds. The two mature hybrid schedules used the same travel, paid feed, and source-specific rules as the specialists. The starter coastal tamer used rank zero, a rented foster stall, and no ownership grant.

| Route | Pinned control | Candidate |
|---|---:|---:|
| Passive garden | 34.7 | 60.6 |
| Staffed farm | −94.5 | 82.3 |
| Irrigated estate | −99.9 | 248.5 |
| Active farmer | 139.9 | 1,031.9 |
| Active tamer | 348.2 | 1,163.5 |
| Starter coastal tamer | 96.1 | 231.5 |
| Staffed farm and tame | 216.6 | 835.6 |
| Active farm and tame | 352.2 | 1,038.7 |

The staffed and irrigated annual averages meet their bands. The staffed winter route earned 38.8 gold per hour and the irrigated autumn route earned 331.3. Terms are finite even when a seasonal route peaks. The active farm result still falls short of the 1,300 gold per hour master hypothesis. The experiment held Farming and Taming skill fixed, so it has no bearing on time to advance. The Grove change at `c8529901` is a sibling of this baseline. Its customer spends a separate `wild:` balance for wild harvest receipts. Both kinds of sale recheck physical stock before committing.
