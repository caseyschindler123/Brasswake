# Crime and bounties

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#crime-and-bounties) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

A warrant follows a particular life. Track that identity through pursuit and settlement so a replacement cannot inherit an earlier reward. See [combat](combat.md) for attack timing.

**Code**  [criminal_law.js](../../src/criminal_law.js) · [adventurers.js](../../src/adventurers.js) · [scene_adventurers.js](../../src/scene_adventurers.js) · [menu_bounty.js](../../src/interface/menu_bounty.js)

**Checks**  [criminal-law.test.cjs](../../qa/rules/criminal-law.test.cjs) · [murderer-presentation.test.cjs](../../qa/rules/murderer-presentation.test.cjs) · [bounty.cjs](../../qa/journey/bounty.cjs)

- **Regional adventurers.** Each world has 128 lawful adventurers, with 16 based in each lawful town. Thieves, bandits, murderers and bounty hunters travel in the same world. Most outings stay near home. Travelers can walk around town, ride on outdoor routes, explore landmarks or hunt ordinary creatures. Warriors and mages wear different gear and use different fighting ranges. Beginners can hunt on the first floor of a dungeon. Only Grandmasters hunt on floor 4. A hunter can return with wounds and a full bag, sell hides or spare gear at a stall, and bank the proceeds and other supplies. Travelers leave guided encounters, seals, keepers and vault bosses to players. The player’s selected or engaged creature is reserved for the player. A creature already fighting an adventurer is unavailable to the player until the adventurer lets it go. Their activity advances during active play. [Snoop](combat.md#hiding-stealth-and-stealing) to inspect real cargo before deciding what to take. Only detection alerts the victim. A traveler who catches you can sprint after you and attack within reach for up to 150 seconds of active world time. A fallen traveler’s body can hold eligible belongings for three active minutes. The same individual returns after ten active minutes with their permanent identity and bank intact.

## Recognizing a pickpocket

A thief can watch a stationary traveler for 5–15 seconds, approach on foot and stop beside them. Opening a backpack and taking a single item or partial stack each require another 2–4 uninterrupted seconds. Moving away or turning to face the thief interrupts the attempt. Nearby watch patrols, a crowd or an approaching murderer can send them away. A thief may leave empty-handed. There is no overhead theft prompt.

The sixteen thieves divide their outings between town errands, time at home, the roads and dungeon visits. A thief on a dungeon trip can search different chambers. The first ordinary floor of the Bilge Vaults remains safe. Each thief gets at most two to five snoops per calendar day and cannot open the same person's backpack twice that day. Opening attempts protect a player against all pickpockets for 20–30 active minutes. A successful theft makes that 30 minutes. A detected thief flees and lies low for 15 active minutes. Saving retains the day's targets, limits and remaining protection. [Thief decisions](../../src/pickpockets.js) · [Interruption checks](../../qa/rules/pickpockets.test.cjs)

## Watch and witnesses

**Planned local audit.** When a watch assignment ends, clear the guard’s engagement, pursuit and alert state together. If other guards took the assignments, let the struck guard resume duty once any incoming attack resolves. Preserve wounds and recovery timers. Check for pending demands before searching the whole roster for a pursuit.

The [watch](../../src/scene_town_watch.js) keeps posts and patrol endpoints off the town arrival and named square markers and their four immediate neighbours. Guards can still cross these places while on duty.

Each town keeps six regular posts and two [patrols](../../src/scene_town_watch.js). Patrols wait two to five minutes at each end of their route. The first departures are roughly ninety seconds apart when both guards are active together. A guard’s wait advances during nearby active street play, within 22 tiles. Leaving the area, going upstairs or pausing does not spend the wait. A guard can still detect and pursue an offender during a stop. The usual sight, jurisdiction and protection checks apply. A blocked patrol retries its route.

Ordinary [street residents](../../src/scene_living.js) stagger their first walks after arrival or waking. They can still step aside immediately when alarmed. [Town timing checks](../../qa/rules/town-hours.test.cjs) exercise a wanted player during a guard’s wait, patrol recovery and pedestrian movement.

Every town watch member appears as **Guard**. Their Circle VIII legendary masterwork Starsteel uniform includes a longsword, Knight’s Plate, tower shield, helm, gauntlets and sabatons. Inspect a guard to see the main pieces. Sword damage varies from 80% to 100% of the weapon rating. Armor uses the normal 60% mitigation cap. Piercing attacks can bypass it. Guards keep their own identities and posts. Their duty gear stays out of loot.

The watch challenges visible murderers and wanted travelers, including players, within eight tiles. A grey name alone does not trigger an attack. A failed snoop or a noticed theft can draw up to two guards within fourteen tiles. An unsuccessful attempt starts a temporary alarm. A noticed successful theft can also create a property warrant. A watch pursuit of another traveler leaves your own controls available.

An adventurer who sees a crime can report it. During an assault, up to two NPCs may help defend the victim, depending on their courage, level and willingness to help. Thieves avoid nearby violence. A murderer hunting people can occasionally target a thief or bandit. Combat between travelers uses variable attack power and a separate hit chance. Their actions run without a SQL prompt or an extra pause. Only the named life can be pursued on the resulting warrant. [Watch combat](../../src/scene_combat.js) · [Guard encounter](../../qa/journey/bounty.cjs)

Travelers can meet out of sight on a shared traversable route. The same protections, demands, victim lives and incident checks apply at a distance. A helper joins the existing defense. Protected contacts, blocked paths and expired claims cannot start another assault. The watch acts through its existing patrols. Walking into an ongoing fight leaves you free to watch or use ordinary legal actions. [Encounter checks](../../qa/rules/traveler-encounters.test.cjs)

### Crime and bounties

Players and travelers below level 10 are protected from unprovoked human attacks and bandit shakedowns. Level 10 is the first level at risk. Theft, lawful self-defense, guard enforcement, accepted bounty combat, and fights with creatures still follow their usual rules.

If you’re below level 10, a nearby murderer may warn you that you’ll be fair game at level 10. The warning lasts up to 6.5 seconds. It stays at its last visible position if the murderer briefly passes out of view. You can keep moving. A murderer speaks once while you stay nearby.

Speak to a town guard to open the bounty board. You can follow one criminal warrant at a time. Guards can share crimes reported in their region and known hunting grounds. Adventurers who saw your quarry may walk up and tell you where they saw them. A gold parchment marks a person with new information. Learn habits across repeated hunts. Sightings may already be out of date.

A bandit’s demand follows the victim’s level. Pay the full amount to get safe passage from that bandit for 150 active seconds measured from the start of the encounter. If you are short, the share of the demand you can pay is your chance of acceptance. You get one offer and keep the gold if they reject it. You can also refuse, flee or fight.

Select a fleeing traveler and choose **Pursue** beside your combat actions. You move faster while closing the distance, spend additional stamina and stop at attack range. Tapping **Stop pursuit**, taking over movement or losing sight can end the chase. You choose when to strike.

The Circle badge still shows the encounter’s SQL difficulty. The name and adjacent symbol show standing. Blue marks an innocent traveler. Grey marks a criminal such as a thief or bandit. Orange and scales mark a wanted target. Red and a skull identify a murderer. A gold name and shield identify the town watch. Inspect the traveler for combat details and legal consequences.

In the murderer conversation update, a nearby murderer you can safely approach has a **Talk** action in their inspection. Their painting appears in that conversation, their inspection and their bounty dossier.

A deliberate assault can draw the watch even when the attack misses. Three active murders make you wanted. Five require the Death Robe and draw the watch on sight. One active murder clears after two hours of eligible play without another murder. At four, the robe clears. At two, the murder warrant closes. Death does not clear criminal standing.

A criminal reward pays when you defeat the current life named in your accepted warrant and the defeat is credited to your lawful attack. It pays once. The wanted person’s eligible carried belongings go to the body separately. An incidental death closes the warrant without paying you.

## Identity and eligibility

The criminal law record belongs to the world. Character-owned warrants and knowledge follow the current player. Incidents and warrants bind to an actor and life generation. The roster keeps a separate identity seed so a death cannot change a named traveler’s appearance.

The murderer conversation update casts each murderer by canonical roster ID and palette region, including older saves. The Red Widow’s first-floor visitor uses that look without adding another roster life or claiming a collision cell. The meeting and descent warning reuse the registered conversation and save transaction. Each receipt checks the current character, dungeon run, floor and menu entry. The meeting also checks the actual visitor. If another activity interrupts the introduction, it can open again when play resumes safely. Closing it yourself leaves the visitor available to talk to.

Criminal attack and shakedown eligibility use the target’s current level. Target selection, attack resolution, delayed damage and saved quote handling respect the level 10 floor. Saved incidents still bind to the same lives. A refused or pending quote against a protected player expires on their first active criminal-law tick.

## Stolen equipment

Taking an item invalidates its lawful market origin. The stolen flag follows that item into storage, household displays and recovery. Ordinary dealers refuse it. A protected starting item, reserved stock or named hunt find cannot become a new pickpocket prize through a different listing. [Snooping](../../src/snooping.js) and [taking property](../../src/pickpockets.js) both check exclusions. See the [custody checks](../../qa/rules/pickpockets.test.cjs).

## Decision log

- 2026-12-31. Planned local audit. Release dismissed and unassigned watch pursuits and skip idle demand scans.

- 2026-12-31. Use the same victim and incident checks for travelers out of view.

- 2026-12-30. Carry theft status through physical transfers and remove protected items from the possible prizes.

- 2026-12-30. Reserve the player's arrival space even when the market post needs a fallback. Keep all eight watch assignments and the same response timing.

- 2026-12-30. Separate the two patrol departures and vary their stops without changing the six regular posts or the law response clock. Leave staff schedules and visible witness reactions independent of the new pedestrian delays.

- 2026-12-27. Give bystanders time to react to stationary theft, persist victim protection across thieves and keep watch enforcement local to the offender. Apply the same detection consequences to both sides of a backpack encounter.

- 2026-12-27. Keep a passing warning readable across missed frames. Distinguish a displaced introduction from a deliberate close.

- 2026-12-27. Keep attack protection, persistent identity and warrant settlement together so the same conditions apply across a save. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
