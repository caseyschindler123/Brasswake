# Murderer System

**Complex · Implemented locally, release pending.** Criminal encounters share combat and save state with ordinary play. Duplicate claims or incorrect targeting at protected boundaries can affect progression and recovery. Development base `4ea78c19`. Verified gameplay baseline `bf72f52f`.

The December 12 plan at `f33f4473` and the approved Astra compatibility audit define the scope. The audit adds 216 permanent travelers, dungeon capacity limits, witness approaches, higher rewards, thief warrants and bandit shakedowns. The main storyline is outside this project.

| Milestone | Acceptance | State |
|---|---|---|
| M0 | Current source, workflow, QA and art register audited. Private terrain survey checked separately. | Audit complete |
| M1 | Legacy travelers retain identity and assets. Law distinguishes initiation, defense, reward and redemption by character and current life. | Implemented |
| M2 | Live combat resolves human attacks, effects, death and inventory with one authoritative owner. | Implemented |
| M3 | Pursuit and escape use routes, stamina and existing SQL pause rules. | Implemented |
| M4 | All 216 travelers retain personalities and habits. Dungeon capacity and nearby AI stay bounded. | Implemented |
| M5 | Bandit demands use victim level. Short offers resolve once at offered gold divided by demand. Witnesses and the Bilge Vaults introduction use real scenes. | Implemented |
| M6 | Lawful town watches, Death Robe, warrants and clues work on real controls. | Implemented |
| M7 | Blackwake supports physical arrival, services, housing, suspicion and private passage. Keep discovery character owned. | Implemented |
| M8 | Developer checks, player journeys, save recovery, visual inspection and documentation review support clean handoff. | Local verification in progress |

## Build evidence

The last gameplay source built locally is `cf5c8d2cc209768b0dbc3c693ddd0adf132d0a5a`. The local HTML SHA-256 was `376a57da4e5cfb5dacb6b77ee6413cbe3415150e7f413ae0c5a276772131d70e`. The active release baseline remains `bf72f52f`. Final integrated review and publication belong to the deployment coordinator.

- Developer checks passed 154 cases across 25 files. Focused rules cover identity retention, capacity, legal attribution, partial-offer boundaries, death, guard protection and physical routes. A deliberate change to the offer comparison exposed the incorrect exact-boundary acceptance.
- Desktop Chromium and phone WebKit passed Bilge Vaults sanctuary, mandatory banking at murderer standing and a lawful NPC's physical approach and delivery of a real sighting. The credited current-life defeat used the normal combat and SQL controls and paid exactly once in the save. Reentry kept the corpse and retired warrant.
- Desktop Chromium and phone Chromium passed private discovery and the near-arrival charter recovery. Phone WebKit passed ordinary arrival. Desktop Chromium passed the wilderness crowd case.
- Early cases exposed a tree obstructing the warning sign, a prerequisite mandatory bank conversation, a deliberately invalid synthetic skill value that correctly tripped save validation, wildlife killing disposable encounter subjects, and audio cancellation on immediate reload. The feature fixes the obstructed approach. Revised fixtures complete the original bank dialogue, keep legal progression, use clear areas and mute only the disposable shakedown-loss and charter contexts. Existing arrival and crowd audio checks run with the ordinary settings.

Current tuning starts one historical warrant per populated murderer level band without a sighting. The usual territory for a thief or bandit comes from the same region as their outing profile.

## Release scope and tuning

- The permanent roster has 128 lawful adventurers, 16 thieves, 16 bandits, 48 murderers and 8 hunters. The 64 level 70 guards are separate. The murderer activity target is 26 at home, 5 traveling, 6 gathering or resting outside town, 6 fighting monsters and 5 hunting people. Treat these as averages to measure in play.
- A traveler leaves eligible possessions on their corpse for three active minutes. The same person returns after ten. The 150-second offense alarm and the two-hour reduction of an active player murder count use eligible play time. The household calendar has its own clock.
- Bilge Vaults Floor 1 carries a human-combat sanctuary. The Red Widow introduces it on an eligible normal visit. The existing starter-cellar entrance and story objectives keep their original rules. The dungeon-wide hostile ceilings for beginner, intermediate, advanced and endgame dungeons are 1, 2, 2 and 3. Limit normal hostile occupancy to one criminal on a floor.
- One criminal bounty can be active per character. Three categories of information cover habits, personal sightings and reported crimes. Witnesses can approach the hunter. The parchment marks information worth asking about. Learning a habit persists across warrants. Sightings decay. The target remains unmarked.
- Murderer base rewards span 500 to 15,000 gold. Each additional qualifying murder raises the current warrant by five percent of base, up to three times base. Property bounties span 100 to 5,000. A recent paid claim requires both a cooldown and a fresh offense before the same NPC funds another warrant.
- A bandit asks for an amount based on the victim’s level. Full payment buys passage. Acceptance of a single short offer uses the fraction of the demand offered. Rejection leaves the gold with the victim. The accepted gold moves to the bandit’s purse. These rules also apply between NPCs.
- The world owns permanent law and travel state. The player owns their investigation, introduction and settlement discovery. Private routes and survey details stay out of public documentation and clues before discovery.

## Checks

Use the current rules, journeys and continuity suites in [QA](../../qa/check.cjs). Use disposable profiles and synthetic saves. Inspect phone, desktop and landscape captures. Keep the private survey and sensitive captures separate. Maintain the 2 GiB free space limit for browser QA.

The empty synthetic traveler roster grew from 21,160 bytes to 53,815 bytes after migration and eight historical warrants. This sample contains all 216 profiles. It does not represent a fully occupied household with inventories and active investigations.

Local browser work uses emulated phones. The charter test boards at a real wharf and restores a disposable save near arrival. It checks both ends of the voyage without timing the full route. Long-run criminal contact rates, bounty earnings and physical phone play remain balance and device checks.

## Decision log

- 2026-12-25. Casey authorized the approved M0–M8 scope through the deployment coordinator. The development owner integrates locally on the feature branch. The coordinator owns the PR, integrated review and publication.
