# Saves and account recovery

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#saves-and-offline-updates) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Resolve the world and character before accepting a write. Keep the last readable account when a record is ambiguous or the device refuses storage. See [characters](characters.md) for household boundaries and [inventory](inventory.md) for item ownership.

**Code**  [character_worlds.js](../../src/character_worlds.js) · [progression_snapshots.js](../../src/progression_snapshots.js) · [progression_reset.js](../../src/progression_reset.js) · [world_transaction.js](../../src/world_transaction.js) · [offline.js](../../src/persistence/offline.js) · [service-worker.js](../../src/service-worker.js)

**Checks**  [saves.test.cjs](../../qa/continuity/saves.test.cjs) · [worker.test.cjs](../../qa/continuity/worker.test.cjs) · [offline.test.cjs](../../qa/continuity/offline.test.cjs) · [index.cjs](../../qa/continuity/index.cjs) · [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs)

[Backup and restore](#backups-and-restore) · [Delete](#deletion) · [Write protection](#write-protection) · [Formats](#supported-formats) · [Map migration](#map-migration) · [Offline play](#offline-play-saves-and-remaining-device-checks)

## Backups and restore

**Arrival and recovery.** The optional character records `walkAshore`, `starterWeapon` and `startingDiscipline` use the existing save format. The walk keeps the owner, stop, pause, gift, Armorer purchase, exact equipped item and defense change, skip and handoff apart from `firstDay`. The gift and purse commit together. A qualifying receipt records the exact purchased ID with the debit. Reopening a conversation or switching slots never repeats a payment. A paused post-monastery guide stores its stage and numeric checkpoint in `firstDay.paused`. Talking to Tamsin at the pier can resume it. Old resale checkpoints go to the next introduction.

`starterWeapon` stores owner, item ID, discipline and grant source. Migration checks the surviving first-day reference on a named arrival, including both body formats and the bank. A later guide can begin with a different weapon. Never infer ownership from equipped gear, rarity, name or a generic starter roll. The free replacement and its claim commit together.

**Guided lessons (planned).** The optional character field `sqlStudy` stores version 1 and a `steps` map from lesson ID to the last step shown. Keep only known concepts and valid step names. Missing, retired and unreadable steps start at the example’s source table. Export and restore the field with the character. Opening the example again reconstructs results on a fresh teaching copy. Closing a guide retains its place. Finishing clears that entry and introduces the demonstrated concept to this world in the same checked save. A refused write keeps the last step available. Earlier introductions, commands and successes remain valid.

**Northline progress.** Older mastery awards and earned work benefits survive the upgrade. Earlier direct component successes survive alongside historical totals. Family coverage needs new independent examples. Named learners start with their own evidence. Local learner names, recent results and check dates belong to the world and travel with its export. Attack allowances and offensive recovery belong to the acting character. The retired Auto Boost preference grants no actions. See [mastery](sql-mastery.md) and [combat](combat.md).

**Update recovery.** Choose **Your saves → Back up save → Save file** to export the current account. A dated **Before update** button downloads an earlier copy. Open **Your saves → Load save**, select the file and confirm the load to restore all worlds. Export current progress before restoring. Device copies can disappear if browser data is cleared. Keep an external file too.

- **Starting fresh with levels.** The level-based game opens a new save with three empty households on first use. Pre-update characters, household property, items and SQL history stay in their old storage. Later visits reopen the level-based save, including any new characters and shared household history.

### Deletion

The selection screen offers Delete a character and Delete this world. Both require an explicit warning/continue step and then typed target identification: the exact character name or `DELETE WORLD N`. Cancel/mismatch changes nothing. Verification binds account/world/character identity and survives an offered backup of the same character. Character deletion removes its personal bank, possessions, skills and horse, preserving shared homes/storage; removing the main leaves existing supporters in their roles and allows the next new character to be main. World deletion clears its complete household and retains an empty reusable slot among the three worlds. Device persistence precedes any scene rebuild. Linked-account writes are requested immediately and serialized after an older write; late startup reads cannot undo a deletion performed after the read began. Cloud availability and conflicts between independently played offline devices still follow the existing account-wide synchronization limits. A current-era backup can restore the state it contains.

## Write protection

Carry revision 2 keeps existing piles and enables one-time bank relief for a returning character above the new movement threshold. The backpack tier belongs to the character. Loose overrides remain on the same bag key. Preserve the measured catch ID, bank manifest, bindings and kit assignments across restore. Reconcile a pending cash visit to the bank once, excluding committed bets. Test a denied write before accepting the new balance.

On a failed growth checkpoint, restore the farm, slot, save revisions and timestamps. Undo any legacy skill gain on the same character. Replacing the character’s nested objects can detach shared homes and the codex and lose pending chart reveals. Verify those changes survive the next successful save.

### Secondhand custody

The optional world record `worldMarket` version 1 holds active milliseconds, next maturity, revision, serial, funds, stock, claims, cumulative totals and the latest 64 receipts. Existing saves open without it. First settlement creates it. Export, restore and character switches keep the same clock and serials. An invalid record blocks trading instead of replenishing reserves. No new save envelope or storage key is required.

Use the actor UID and world, never a display name. An active consignment, unclaimed payment or returned item blocks character deletion until collected. Allow up to eight unsettled consignments per character. A complete world deletion still clears the whole household. A house replacement never moves a counter's escrow. The personal `marketCosts` map tracks purchased stack units and their lowest paid basis through the bank or body. Placing them at home transfers that cost with the piece. Exact gear carries its own receipt and purchase basis. Keep legacy charter quantities separate.

The stall reviews a single serial and immutable terms. Confirmation reads that contact, actor, scope and quote again, then writes through the existing account authority. A rejected write restores all affected balances and inventory. Independently played offline devices still have separate copies. See [trading](economy.md#secondhand-counters) and the [interrupted purchase journey](../../qa/journey/secondhand.cjs).

Each save creates one fresh learning snapshot per populated world and serializes it with each of that world's characters. Treat those snapshots as read-only. Reuse a validated exploration string only on the same current-format chart object while the string is unchanged. Recheck map rights, waypoints, daily locks, dungeon progress and interiors each save. Ownership reads at writes, account transitions and entry checkpoints stay live. A motionless player on dry ground needs no extra water movement check.

Current-format slots require distinct character IDs within each world. An ambiguous device roster opens recovery and retains its original bytes. A malformed import cannot replace a working roster. Duplicate display names and IDs in separate worlds remain supported.

**Update protection.** Before the first account write by a new content-addressed game bundle, keep the original stored bytes in a separate device record under the account key plus `.before-update`. Keep the newest three distinct update generations. Confirm the history write and unchanged source before replacing the account. An interrupted migration retains a recoverable copy. On quota or read-back failure preserve the primary record and signal a failed save. Practice mode never accesses the device history. Inline previews without a bundle ID have no update detection.

**Device save ownership.** After a successful pagehide save, the following hidden event must not write a second revision. A tab that goes into the background still saves, and a failed departure save can be retried. A document may save only while the primary record matches the bytes it read at startup or last wrote. A failed read blocks writes, account replacement and character entry. A document that observes a different record loses write authority until reload. This includes a delayed local storage event that reports competing bytes even when the current record already matches this document again. A successful full account save includes the active farm, so its next periodic checkpoint comes due after another five seconds of farm time. A failed save cannot postpone that checkpoint. Refresh checks run when the page resumes, and entry checks run again after asynchronous preparation. A stale roster retires its old characters and offers a separate export of this tab’s progress when available. Explicit import and deletion commit before replacing the in-memory account or completing the action. Save formats and pre-update history retain their existing rules. These checks detect observed conflicts. Browser storage has no atomic compare-and-swap operation across tabs.

If another tab is still playing, a new save there can immediately retire a reloaded roster. Finish playing in the tab with the latest progress and close it before reloading the other tab. The [takeover check](../../qa/continuity/index.cjs) exercises both the competing write and the final handoff, including the selected character, inventory and spent bandage.

## Supported formats

The optional character field `bank.layout` remembers the [two bank counter arrangements](inventory.md#bank). Each side contains ordered triples of physical row ID and two fractions of available travel. Ignore missing, duplicate or invalid positions. Only the current inventory and bank records establish ownership and quantities. Old saves open with automatically spaced items. The field Bag keeps its own layout.

**Hero quickbar.** [Quickbar.normalize](../../src/player/quickbar.js) accepts the optional character record `quickbar` with `v: 1` and exactly eight `slots`. Each slot is null or a `kind` and `id` pair. Kinds are `action`, `skill`, `item` and `weapon`. Preserve the native gear ID type. The binding carries no copy of property, quantity, learning status or resource. Revalidate at use. A valid empty layout is authoritative. Keep the first duplicate reference and leave later copies empty. Preserve an unrecognized version or incompatible slot array unchanged and make editing unavailable.

When the record is absent, migrate the original four learned bindings in place. Fill the old Hide location if free. If occupied, keep the learned ability and show a one-time conflict notice until Hide is assigned. The former bandage or potion preference goes to the fifth position even at zero stock. Leave all other positions empty. Repeating the migration leaves assignments, intentional removals, learned records and recovery times alone. The field edit lock belongs to the current session. It starts locked. See [binding checks](../../qa/rules/quickbar.test.cjs).

**Trade records.** Character slots gain optional `tradeDays`, `tradeReceipt` and `harvestedCrops`. Gear carries `shopBasis` for paid cost and `shopPrice` for insurance. Household `farm.seedOrders` stores each replacement crop’s workday. Older slots may prove harvest from personal journal entries. A missing record starts empty. Test purchase, failed write, reload, export, import, multiple characters and date reversal. Deliberate clock changes and restoration of older exports remain outside the guarantee.

- **Account envelope.** Version 10 carries progression era 1, the selected world, three households, revision and save time. The plain JSON account lives under `brasswake.acct.v10`. The optional account adapter uses the separate `acct-progression-v1` document. The new game leaves earlier keys and the old remote document untouched.
- **World household:** each owns `slots[5]`, `cur`, `main`, `homes`, `codex`, `paid`, `djp`, `cmds`, optional `atlas` and geography migration `wv`. `CharacterWorlds` normalizes/clones every ingress and supplies nonenumerable active-world facade properties (`A.slots`, etc.) for game adapters. JSON contains only canonical worlds. A fresh progression account starts with three empty households. Shared reward/learning state never crosses worlds. `cmdBackfill()` reconciles the selected household after boot/cloud/import and on world activation.

- **Character `S`** (version 8): migrated through `migrate()`. `linkS` points houses/codex at the selected household, and `slotOut` strips those references before storage. Banks, exploration, visited `services` and story progress remain individual. The equipment release added stable `uid`, normalized per-character `horse={owned,mounted}` and item `equipment.v=1` metadata. Current-era portable saves retain item IDs, stats, banks, household stores and recovery possessions. Appearance stores body, skin, hair color, build and a body-specific optional `app.hairstyle`. A missing optional hairstyle uses the current default. Free creation uses the selected profile in its turning and walking preview. Hairstyle labels are stable across skin tones. The name input stays in view as the native keyboard changes the portrait viewport. The shared paper doll and directional sprite renderer use the refitted uncovered dark male hair at the same scalp anchor.

- **Fresh start and import.** [ProgressionSnapshots.accountFrom](../../src/progression_snapshots.js) requires account version 10 and era 1 before calling the converter. The device key is `brasswake.acct.v10`. The v6–9 branches in [ProgressionReset](../../src/progression_reset.js) model a historical reset option. They do not migrate an old roster or carry SQL credit into a new account. On first entry without a current-era save, initialize empty households and a fresh roster. Pre-update characters, SQL history and goods stay in old storage. A current-era backup restores its complete account. World switching and account replacement retire active scene entities before restoring the selected household.

- `save()` writes the device account and schedules a flush when the host provides the account adapter. A device companion key stores the last checkpoint identity and acknowledged parent. Independent branches require explicit whole-snapshot selection. GitHub Pages uses local saves and portable backups.
- **Changing the save format.** Keep an explicit reader for each supported envelope, test real historical fixtures and record changes in the decision log. Any breaking change requires a separate write namespace and verification that old clients cannot replace the new account.
- **Hot reload** (`window.claude.hot`) snapshots `{ acct: A, tab }`.

## Map migration

**Water survey.** Generate Living Waters for every household. A new or unused household starts at `watersRevision` 2. An older occupied household retains its previous terrain stamp (0 for the old coastline, 1 for the first Living Waters survey) until it enters the field. Recheck new water and cliff cells before moving the stamp to 2. Exclude stowed hulls from ice and placement checks. Preserve the original launch and partial exposure of an active voyage. A landed personal hull can remember its most recent dry bank for hold access. Keep cargo and catches with their owned hull when stowing. Revalidate the hold and the market quote in the same sale transaction. The first shore arrival also runs this check. Keep this separate from the coordinate scale in `wv` and the earlier `surfaceRevision` check. An older export follows the same path as a local save.

Before saving revision 2, fit the homes and update their occupied positions in a private household draft. Check all five slots against the final terrain, including hulls, remains and outdoor return points. Move a displaced walker to a reachable dry bank, preserve intentional swimming and wading where legal and retain legitimate bridge crossings. Keep the same character and world IDs, discoveries, possessions and fishing reservations. A paid cast retains its result and allowance. Only restore the original stance when the current bank or hull supports it. If a placement or device write fails, keep the prior household and try the upgrade on the next entry. A successful save installs the new coordinates and revision together. See the [transaction checks](../../qa/continuity/saves.test.cjs) and [world-slot-resume journey](../../qa/continuity/index.cjs).

A stair cutaway follows the projected feet. Save the home floor independently using the original 55% crossing point. Public rooms retain their existing landing and ground returns. If a new fitting blocks a saved arrival, the normal surface or room check finds a clear position on load. The [door and stair guides](menus.md) use the local visibility preference and do not travel with an exported character.

- **World revision.** [WorldProgress](../../src/world_progress.js) handles revision 3. After Tallyport and regional placement checks, [WorldExpansionSave](../../src/world_expansion_save.js) upgrades the world to revision 4. Geography revisions are independent of the progression era. `loadCur()` migrates every world’s raw slots and household homes before fresh defaults merge; per-slot `wv` and account `wv` prevent repeated translation. Old town-relative surface positions, death returns, surface bodies and dungeon `.back` move to the new geography. Dungeon-local positions, explored bits, loot and progress stay intact. `Scene.restoreHomes` validates actual generated collision before loading the hero, preserving IDs/contents/footprints/paint; a safe existing plot stays fixed. Invalid-plot recovery searches every edge of bounded rings within the saved region, retaining clearance, protection, reachability and occupant restrictions. `Scene.safePosition` resolves surface positions onto reachable dry cells and preserves the requested region for fallback. Import, cloud replacement and slot selection use the same restoration path. Travel records the actual snapped position before saving. Required homesteads, POIs and lairs use a deterministic reachable-plot fallback instead of disappearing when island space is tighter. Saved find/delivery errands retain their IDs, progress and rewards while their displayed target names and compass directions reconcile with the new sites.

`TownPosition` applies regional layout 2 after older regional and world translations, then layout 3 for the [refitted harbour shops](../TOWN_DESIGN.md#harbour-trade-approaches) and [six regional workshops](../TOWN_DESIGN.md#regional-workshops). Read each original location once, including when another building reuses that land. Preserve private interiors and active vessels. Resolve blocked arrivals against the loaded surface. Exercise all five slots and interrupted writes before publication.

**Regional layout 4.** New slots start at layout 4. The [surface translator](../../src/regional_save.js) checks the prior address before a new obstruction. Recover displaced characters at the corresponding public door, including the new south entrance to the Card Room. Keep the new basin and benches clear. Apply the same rules to public returns, bodies, remains and death positions. Skip active boat feet and estate interiors. Respect existing home plots. Preserve floor-local coordinates and the dungeon state. A later save inside a refitted building must stay inside when loaded again.

**Regional layout 3.** The workshops and provisioners keep their building IDs. Old feet inside an enlarged footprint, including newly covered ground, return to the public entrance. In Tallyport use (1012,2117) for the workshop or (1018,2120) for Provisioners. In regions 2–7 use the workshop’s original south approach at bay 3. Leave exposed corners such as the Brackwater deck turn in place. Apply the same recovery to surface remains and bodies, death returns, dungeon exits and public interior returns. Leave room-local feet, dungeon-local progress, private plots and all other layout 2 positions alone. Layout 4 follows these corrections. Once a character has walked inside on the new plan, loading that save again must keep the new position. [World checks](../../qa/rules/world.test.cjs) cover affected and unaffected records. [Walk ashore](../../qa/journey/walk-ashore.cjs) resumes the interrupted tour at the former cart doors.

**Tallyport riverfront compatibility.** Measured layout revision 2 shifts the saved outdoor coordinates within the previous Brass Anchor and Workshop parcels once. It also shifts the old door aprons used by saved interior returns and places saves from the newly occupied outdoor strip at the corresponding public entrance. The migration accepts both pre-expansion survey positions and expanded positions. Venue IDs and room-local coordinates remain valid. Characters saved in the newly solid harbor cargo use the normal nearby dry-position recovery.

**Regional compatibility.** `regional_save.js` translates obsolete outdoor positions of the moved Haverly Card Room once, including relevant saved return and recovery points. Ambiguous positions on the adjoining Wool Market stay put unless the saved venue identifies the Card Room. Room-local coordinates remain valid. Household normalization preserves existing home, farm and stall records, assigns unique IDs to legacy deeds without merging duplicates, and retains older paid stable capacity alongside physical stalls. Save compatibility tests

Each world stores an optional `landmarkSurvey` to keep landmark identities stable across town layout changes. Fresh worlds use one fixed survey. For an older world, discovery records, active errands and waypoints can identify the published survey. If that evidence is ambiguous the loader uses the legacy ordering of the current engine, then saves the selection. Older cross-engine saves do not always contain enough evidence to recover the original engine's choice.

For local records see [rooms](../world/settlements.md), [houses](housing.md), [dungeons](../world/dungeons.md) and [older ship saves](../story/arrival.md).

**Older writers.** Read device update history versions 1 and 2 and write version 2 before the first protected account write. Both formats hold the same full snapshots. A fresh version 1-only client refuses to replace either record. A rollback must retain the new history reader and writer. This guard cannot revoke permission already acquired by a running old tab or protect data before the first successful history write. Keep the device ownership check on every commit. A player who sees a save warning should export current progress before closing and reopen the current game while connected.

## Offline play, saves and remaining device checks

The active worker first checks for a verified offline shell. Otherwise a controlled online launch fetches a fresh HTML and release receipt pair before any game code runs. It checks the final HTML bytes against `release.json` and preserves the original address. Allow 15 seconds per pair and one fresh attempt for mismatched files or a server error. A persistent mismatch or HTTP error gives a script-free **Try again** screen. Only a transport failure can trigger a second check for a usable offline copy. An initial uncontrolled page, a page already in memory and a previous worker still handling navigation are outside this check. Matching old files at the server cannot prove the latest release.

- **Saves:** the hosted game has its own localStorage and no `window.claude` account sync. Title/Hero Save now, Back up save and Load save controls support device persistence and portable backups. Device writes report actual success/time or a persistent warning; backups serialize current in-memory progress even after a device-write failure. Native file sharing (including iPhone Save to Files) falls back to a `.txt` download. File/code loading requires the existing explicit Load action and replaces all three worlds. Current-era codes restore the roster and households. Accounts from before the fresh start stay in their original format. An old preview export must satisfy the same version and era checks as any other import.
- **Offline play** starts with an explicit download of the complete game, [packaged art and music](../ARTWORK.md#what-ships), local fonts and SQL. Launch, returning to the game and reconnecting check the published manifest. The roster and Settings show the running version. Offline play also shows the installed and latest versions when available. Without an installation, **Save and refresh** can open a newer online version without opting into a download.
- **Updates** prepare automatically for complete installations. The worker defers to a manual download when the changed files exceed 32 MiB before compression or the browser reports data saving, cellular service or a 3G or slower connection. Some browsers cannot report those limits. An older installed shell still sends its normal status check. Once the browser has replaced its worker, that check can prepare the new game for the next navigation. Older clients may need another launch or resume while connected.
- **Switching versions** happens on the next launch or refresh. Open tabs stay on their original assets. **Save and open update** switches immediately only after a successful device save. A failed write leaves the session open for backup. The `offline-installed-update` journey exercises a synthetic previous shell with the real runtime, failed and successful device writes, world and character selection and entry. The cold restart and phone refresh journeys exercise the complete package.
- **Verification** uses the content version, byte totals and per-file SHA-256 from `offline-manifest.json`. Up to three files transfer concurrently. The worker rechecks the bytes of reusable installed and partial files before copying them into a separate candidate cache. Temporary HTTP 502, 503 and 504 responses get up to two retries per file within its existing timeout. Automatic preparation rechecks the manifest and current installation before switching the active pointer. Missing files remove the ready claim. A failed or interrupted transfer keeps the previous installation. A successful transfer retires abandoned partial copies and preserves the previous release and versions used by open tabs.
- **Storage and recovery.** Staging needs space for a separate copy, even when unchanged files need no network transfer. No player data enters the asset cache. Release metadata and unrelated routes bypass the worker. Keep the worker and manifest compatible in rollback builds or explicitly retire the installed worker. Removing hosted files alone cannot update existing installations. Browser retention remains best effort. Clearing site data removes both downloads and local saves. Download from the Home Screen app if that is where you play. Physical iPhone airplane mode, installation and sharing remain unverified.
- **Artifact:** retain the preview and its patch-publish steps until the hosted build and save migration have been checked on the phone. Repository commits remain the development record.
- **Multiplayer:** discussed and set aside.

### Traveler encounters

[Roster normalization](../../src/adventurers.js) accepts older worlds without active fights. Check the world seed, scene, participants, life, unique ownership and clock bounds before restoring an encounter. Keep spent mana, stamina, valid cooldowns, wounds and eligible remote quarry state. Ignore serialized in-flight actions, transient poses and live creature links. Reload cannot deliver their effects. Leaving the camera during continuous play keeps a human fight running. Closing the game grants no extra combat time. [Restore and export checks](../../qa/continuity/traveler-combat.test.cjs)

## Decision log

- 2027-01-02. Recover surface positions on moved and newly occupied parcels once. Preserve active boats, private estates, interior coordinates and dungeon progress.

- 2027-01-01. Revalidate earlier households on the revised river and mountain survey. Save the new stamp with the recovered slots in one transaction.
- 2027-01-01. Preserve older inventory and recover uncommitted chips once when opening a character.

- 2027-01-01. Reconcile inherited positions on the completed Living Waters surface through the calendar restore transaction. Preserve the pre-update copy and keep an unfinished upgrade eligible for recovery.

- 2027-01-01. Keep the original gift ID across field guidance pauses, reloads and retired resale checkpoints.
- 2027-01-01. Save unfinished SQL lessons on the character and commit the last step with the household introduction.

- 2026-12-31. Keep separate terrain selection per household so additions cannot move an existing vessel or actor into new terrain.

- 2026-12-31. Keep both banker layouts on the character and save them through the existing account transaction. Rebuild visible rows from live holdings and check the quoted stack before a transfer.

- 2026-12-31. Validate traveler lives, recovery and encounter ownership during restore.

- 2026-12-31. Preserve world references and pending exploration across a failed farm write.

- 2026-12-30. Preserve world stock and actor claims on every ordinary save path. Block deletion of a consignor with pending property and verify purchase interruption with a failed device write.

- 2026-12-30. Planned for integration. Introduce optional v1 quickbar references on the hero and migrate legacy selections once. Preserve unsupported formats without rewriting them.

- 2026-12-29. Check the hosted shell before execution to prevent stale history navigation. Retain complete offline installations. Upgrade the backup envelope to fence older writers without changing the primary save, portable backup or cloud identity.

- 2026-12-29. Document how preserved household skill evidence contributes to component checks. The save format stays unchanged.

- 2026-12-28. Planned for Northline. Preserve household entitlements and keep each learner’s new evidence separate.

- 2026-12-28. Separate the camera’s stair opening from the saved household floor. Keep the existing world, character and regional layout versions.

- 2026-12-28. Apply the two harbour and six workshop refits after prior Pilgrimage moves. Recover old feet and remains at the public entrances once, without changing character, world or account versions.

- 2026-12-28. Reuse validated chart strings and per-save world learning snapshots. Preserve the serialized backup, full account writes, deadlines and conflict checks.

- 2026-12-27. Preserve one personal walk and starter grant across exports and restoration without changing the v10 envelope.
- 2026-12-27. Keep planned trade receipts and household seed limits inside the existing export and recovery boundaries.

- 2026-12-27. Save the optional Auto Boost preference on the character without changing the account format or sharing it across the household.

- 2026-12-27. Preserve explicit first downloads, bound automatic updates by changed bytes and reported connection limits, and retain the installed release until the new copy passes verification. Require a successful device save for an immediate switch.

- 2026-12-27. Verify a competing field save after reload separately from roster selection after the writer closes.

- 2026-12-27. Keep device write protection, supported formats and interrupted offline recovery together. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
