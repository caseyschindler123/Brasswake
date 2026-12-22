# Advancement in the combined seasons build

**Published 22 December 2026 UTC · [verified release](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods)**

The advancement developer owns the reward policy and character cap transactions. The coordinator owns integration, final tuning and publication.

## Player rules

- All skills use sequential 105, 110, 115 and 120 Power Scrolls. The current level sets the effective cap within the ceiling opened by the scroll. Spending still requires available points within the 700 combined skill limit.
- Each Circle VIII combat or profession receipt advances the earning character's next Level-Cap Tome. Combat receipts earn 12 minutes and delivered advancement orders earn 24. A completed master or grandmaster employer contract earns its 32 or 45 qualifying minutes when the worker holds rank 95 in that discipline. Interim stages, waiting, sleep and inventory transfers grant no receipt credit. Ordinary contracts give no random advancement roll.
- The starting thresholds are 240, 360, 480 and 600 credited minutes for caps 55, 60, 65 and 70. The character can read the earned tome at a dojo after reaching their current cap. An ordinary tome in the bag or waiting at a dojo takes precedence. Reading either source advances to the next tier at zero credit.
- Purchased and random advancement items retain their item identity and can move through the household. Circle VIII combat draws and rewards addressed to another character can wait at a dojo. The earned entitlement stays with the earning character.
- Crops and wild gathering start at 160% and 125% of base profession XP, up from 120% and 100%. XP still settles once per qualifying outcome. A new Liberty Cap effect supplies a 10% study bonus within the existing 12.5% total ceiling. Legacy study retains its 2.5% rate.
- Employer stages award XP for their committed work interval after a qualifying query and successful settlement. The first apprentice stage covers one minute. Character level and the accepted job tier both limit the rate. Equipment, study, rest and Assist use the existing award calculation.

## Verification and tuning

The earlier W8 study at `80051931` reproduced the 105-XP rank-zero control over one hour at 90% SQL accuracy and 20 seconds per answer. Applying productive-stage XP in the same native study gave 236 accepted XP and reached level 2 in 15⅓–15⅔ modeled minutes.

The first employer projection allocated earned points and read all four guaranteed tomes through the existing cap rules. Twelve seeds across ten disciplines reached level 70 in all 120 runs per response policy. The times below predate the integrated job and endgame calibration.

| SQL policy | Level 50 median / p90 hours | Level 70 median / p90 hours |
|---|---:|---:|
| 90%, 20 seconds | 58.4 / 58.4 | 147.8 / 148.0 |
| 75%, 30 seconds | 60.3 / 60.5 | 151.9 / 152.2 |
| 60%, 30 seconds | 61.4 / 61.7 | 154.2 / 154.5 |

The three-seed swords replay on the integration base reached level 50 in 51.0–53.8 hours and level 70 in 121.8–147.4 hours. The typical-response medians are within 15% at both milestones. These replays model travel, route scheduling and SQL execution. Final comparisons still require observed journeys, independent confirmation seeds and measured receipt opportunities after the geography and economy are frozen. [Progression release balance replay](../../test/balance/progression-release.md)

## W8 calibration on the integrated runtime

New repeatable combat outcomes use 66% of the prior base XP at levels 32–44 and 72% at 45–49. At levels 10–49, mature crop outcomes use 150% and Circle II or higher field outcomes use 145%. Circle I field outcomes retain their existing rate through level 49. Endgame combat uses 14%, 15%, 15% and 17% for the four five-level bands starting at 50. Repeatable non-employer profession outcomes in those bands use 42%, 44%, 46% and 45%. Employer jobs use the stage's locked productive minutes with earned level and job tier limits. Previously earned XP, the level table and story awards keep their original rules.

For a contract using the worker's own goods, production earns the normal outcome XP. The handover pays the locked wage, consumes the verified output and credits the guarantee if it completes the contract. It pays zero additional XP. A native forge and handover earned 7 XP from production and 231g and 32 qualifying minutes from the final delivery.

The supplied-work replay used the career methods in `991d6128` with separate uninterrupted and 30-second work and 15-second rest policies. The uninterrupted one-hour apprentice runs earned 236 XP. The interrupted runs earned 170. At 70 hours the uninterrupted continuation reached level 51 and the interrupted continuation reached levels 41–43. Rest advanced the foreground observation without paying stage XP or increasing credited work. The updated employer projection at 90% accuracy gave medians of 58.7 and 228.5 hours at levels 50 and 70 without scheduled rest, and 85.6 and 323.6 hours with scheduled rest.

The 70-hour ordinary field control harvested Circle I crops and remained below level 25 during tuning. A separate modeled route spent 12 minutes on a regional leg after earning Foraging 30, then gathered native Circle III crops. It reached level 50 in its 70-hour horizon across three seeds. This tests access to harder gathering through earned skill and native outcomes. The estimated road time still needs a played journey.

## Decision log

- 2026-12-21. Use a character-bound deterministic entitlement through the existing sequential cap transaction. Use final settled advancement orders for profession credit and retain the existing Circle VIII combat pacing. The thresholds and XP values are starting values for W8 calibration.
- 2026-12-21. Credit full, settled master and grandmaster employer contracts toward the character-bound guarantee so every employer discipline can advance past level 50. Base career XP on the minutes of the settled stage.
- 2026-12-21. Apply W8 pacing only to new repeatable XP. Count either issued work or player-supplied delivery toward the completed contract guarantee, using one award per native receipt.
