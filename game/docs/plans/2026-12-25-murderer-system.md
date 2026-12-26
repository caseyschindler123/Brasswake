# Murderer System

**Complex · [Verified live December 25, 2026 UTC](../RELEASE_HISTORY.md#murderer-system).** [PR #7](https://github.com/caseyschindler123/Brasswake/pull/7) integrated the development branch at `70e5ed89`. Criminal encounters share combat and save state with ordinary play. Duplicate claims or incorrect targeting at protected boundaries can affect progression and recovery. Development base `4ea78c19`. Previous public game `bf72f52f`.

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
| M8 | Developer checks, player journeys, save recovery, visual inspection and documentation review support clean handoff. | Verified live |

## Build evidence

The preview at `18670141` and the final integration share the same HTML hash. The [release record](../RELEASE_HISTORY.md#murderer-system) identifies the deployed archive, exact source, 120 browser cases, 24 public checks and one hosted infrastructure replay. The local handoff at `1bcbfc3b` precedes the merge.

- Developer checks passed 154 cases across 25 files. Focused rules cover identity retention, capacity, legal attribution, partial-offer boundaries, death, guard protection and physical routes. A deliberate change to the offer comparison exposed the incorrect exact-boundary acceptance.
- On `18670141`, desktop Chromium and phone WebKit passed the sanctuary, mandatory banking at murderer standing, and an NPC's approach to share a real sighting. The credited current-life defeat used the combat and SQL controls and paid once. Reentry kept the corpse and retired warrant.
- On both browsers, the bandit retained the original pending quote after reload. Rejection of a short offer left the purse unchanged, and the subsequent player defeat saved a new life and recoverable remains.
- Both browsers also exercised a one-shot quota error during real full payment. The first write left the player's gold, the bandit's purse, the demand, the claim, the property warrant and the stored bytes unchanged. Retrying the same payment moved the gold once, created the property warrant and matched the saved state.
- The `cf5c8d2c` package passed private discovery and near-arrival charter recovery on desktop Chromium and phone Chromium, ordinary arrival on phone WebKit, and the wilderness crowd and interrupted initial write cases on desktop Chromium.
- Desktop Chromium passed household resume and stale-tab export on `18670141`. The delayed Cartography fixture pauses its old scene and flushes an authoritative save before opening the second tab. Its real timer still runs and must preserve the second tab's newer inventory. The test lets both tabs finish their audio requests before closing after an earlier run canceled a click sound at teardown. A separate desktop journey opened the new tab while the old field scene remained active. The new tab committed a sword and spent a bandage. The old tab's save was refused, and its next load showed the newer inventory.
- The pursuit journey exposed travelers trying to navigate toward a home stop beyond their local path search. Travelers now favor a reachable nearby refuge or move away using clear local steps. Desktop Chromium and phone WebKit both passed the playable pursuit on `54352cc8` and `18670141`. On `18670141`, the full-payment and pending-quote reload checks assert that the scene is visible when the shakedown opens.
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

Local browser work uses emulated phones. The bounty dossier and bandit choices were inspected at 390×720 and 1280×800. The 844×390 shakedown was a layout fixture. The live desktop standing capture shows the painted red robe and the distinct murderer, traveler and town watch nameplates. The 48-pose mounted check uses one mount. See the [W34 fit record](../character-assets/W34_CHECKLIST.md). Physical-device behavior and additional mounts remain unmeasured.

The charter test boards at a real wharf and restores a disposable save near arrival. It checks both ends of the voyage without timing the full route. The desktop crowd journey observed 26 nearby actors at its busy stop. It is a short regression check. Sustained frame performance, long-run criminal contact and travel patterns, and average bounty earnings remain unmeasured.

## Level 10 follow-up

**Simple.** See the [verified release](../RELEASE_HISTORY.md#spoken-replies-and-level-protection). The same floor applies to players and travelers. Before level 10, deliberate criminal attacks and bandit demands are unavailable. Level 10 is eligible. Lawful defense, warrants, enforcement, theft, creatures and existing sanctuaries keep their rules.

Base `492bf9e5`. The feature worktree reuses the locked browser engines and rebuilds one local package. The development owner retains the source branch and local evidence. The deployment coordinator owns the combined documentation fingerprint, integrated review and publication.

Local acceptance covers level 9, level 10 and level 11, varied murderer profiles, NPC target selection, older save references, exact quote IDs, lawful exceptions and the normal browser controls. The two positive bandit fixtures use a level 10 player. They retain payment, rejected writes, short offers, reload and death recovery assertions.

- Gameplay source `25656756cf9582c2c95741b60733ef2d21e2cf14`. Local HTML SHA-256 `2700973c99e5205d255baf6f8488121677770714ad8ffd57ea7c4aff2e3db119`. Local package SHA-256 `972082330bf67f24342ddcdc459c8edd78fad684b359ea39f02753cd78b0c926`.
- The developer suite passed 159 checks. Reducing the floor to level 9 made the boundary, theft escalation and saved-incident checks fail. Reintroducing a missing-ID fallback made the quote check report an unauthorized five-gold payment. Both controls ran in memory.
- A temporary staged review validated the four changed gameplay files against live `70e5ed89` and checked the documentation links. The combined release owns the rolling review file.
- Desktop Chromium passed all six criminal journeys. Local phone WebKit passed five, including the new level 9 save-and-contact case and both level 10 bandit cases. Its warrant run paid 118 gold and saved the correct corpse before timing out on the existing correct-answer audio transfer requirement.
- The Windows WebKit audio diagnostic recorded `Sound.state() === 'none'`, an empty decoded effect cache and zero grade-correct resource transfers. A standalone trusted touch reported both `AudioContext` and `webkitAudioContext` as undefined. Desktop Chromium completed and decoded that 18,788-byte effect on the same package. Phone Chromium completed the payout, correct-answer transfer and reload assertions. The existing request watcher then reported a canceled `s_hit.wav`. The combined branch waits for pending audio before the scripted reload. The warrant sound listener and reload gate remain as they were.
- Inspected the protection notice and Leave control in the live 1280×800 desktop and 390×720 emulated phone captures. Physical phone playback remains unmeasured.

## Encounter taunts

**Simple.** See the [verified release](../RELEASE_HISTORY.md#spoken-replies-and-level-protection). A murderer who sees a player below level 10 within five tiles can display a brief line in their own voice. A player can hear that murderer again after spending eight active seconds out of earshot. Scenes with existing human combat protection defer the line. The caption leaves movement and combat input available and clears after 6.5 seconds.

Gameplay source `9c4ec92895972bbbbcfde13e005fd068d2cc11ea` follows the level-floor handoff `e2a47247`. Local HTML SHA-256 `035d754bfb6cfebaec697b93dc2085e8f6b2b6684505a3a51010df6a6553c376`. The combined review covered both changes.

- The 160 developer checks passed. The focused perception case covers level 9 and 10, distance, blocked sight, sheltered scenes, personality, and repeated proximity. A control without the encounter cooldown caused three captions instead of one and failed the repeated-proximity assertion.
- Desktop Chromium and emulated phone WebKit passed `criminal-murder-floor` on the exact gameplay package. The existing legacy quote, damage and inspection assertions were retained. The extended case verifies speaker and wording, noninteractive status, continued play and automatic dismissal.
- Inspected `Murderer-Taunt-Desktop.png` at 1280×800 and `Murderer-Taunt-390x720.png` at 390×720. Both show the caption above the speaker and retain the controls. Physical-device and screen-reader checks remain open. The temporary documentation review covered six cumulative gameplay inputs against the live release and verified links.

## Decision log

- 2026-12-25. Casey added the encounter taunts to the combined level-floor and script rewrite release. They use existing murderer attitudes, first nearby sight and one brief world caption per encounter.
- 2026-12-25. Casey chose a hard level floor for murder. Bandits skip protected targets. An older pending demand against a protected character cannot collect gold or trigger a fight.
- 2026-12-25. Casey authorized the approved M0–M8 scope through the deployment coordinator. The development owner integrates locally on the feature branch. The coordinator owns the PR, integrated review and publication.
