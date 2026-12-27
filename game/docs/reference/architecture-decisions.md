# Earlier architecture decisions

These dated entries record decisions in their original context. Use the [current guides](../README.md#current-game-references) for rules and [release history](../RELEASE_HISTORY.md) for delivery.

## Decision log

- 2026-12-26. Carry update. Reuse profession custody and bank payloads for timed piles. Preserve existing slot formats and run overload relief once per older character.
- 2026-12-26. Draw the inscription in screen coordinates while the camera moves. Preserve the ship, incident and waking cursors, including the older intermediate turns.
- 2026-12-26. Use the shared combat writer for action SQL. Check Leave, Cancel with a draft and confirmed exit on a short landscape screen. Derive the streak from the existing 20-answer window without extending saves.

- 2026-12-26. Document the existing character packaging filter and keep one [artwork index](../ARTWORK.md) for runtime routes, source banks and fitting evidence.

Shared November 22–25 decisions on artwork, movement, terrain and sound are recorded once in the [art decision log](../03_ART_STYLE.md#decision-log).

- 2026-12-26. Clarified the shipped account boundary, crossing checkpoints and reviewed package path. The converter’s older inputs remain outside live import.

- 2026-12-26. The [hourly sleep controls](../plans/2026-12-26-playfeedback.md) reuse the calendar transaction. A changed wake time or event list requires a fresh confirmation. Existing saves keep their rest limits.

- 2026-12-26. The [playtest follow-up](../plans/2026-12-26-playfeedback.md) keeps the active scene frame intact when a live bag closes. Retain the building cache check and the original failure evidence.

- 2026-12-26. Playtest follow-up. Separate the visible bearing from route validation, sliding from wall crossing, conversation from combat reach and question offers from scored attempts.

- 2026-12-26. [Departure on reload](../plans/2026-12-26-dialogue-and-sound.md#reload-repair). Prevent a duplicate write at departure. Keep the existing guard against conflicting storage notices, even when the latest bytes match.

- 2026-12-26. [Dialogue and field sounds](../plans/2026-12-26-dialogue-and-sound.md). Keep presentation separate from saved decisions. Use the existing bounded effects mixer for water and passing riders.

- 2026-12-26. [First strike](../plans/2026-12-26-first-strike.md). Save the waking conversation before the continuous performance. Keep sound, props and camera on the presentation side.

- 2026-12-26. Use canonical casting for all named murderers. Keep the Bilge visitor and the saved meeting receipt distinct from the roaming combat life.
- 2026-12-26 · Separate the performance clock from campaign transactions. Suspend it on hide, release it on redraw or exit and let reduced motion show the settled frame.

- 2026-12-25. Finish a deck menu visit on a matching close. Keep the return in memory and reuse the saved action checks.

- 2026-12-25. Defer optional sound loading when audio unlocks after the roster closes. The normal entry check still requires the click effect and offers recovery.

- 2026-12-25. Group the prompt and its reply for presentation and apply the selected steps in one transaction. Preserve older saves at intermediate lines and keep confirmation separate.

- 2026-12-25. Finish the entry fade when resuming a conversation so the player can see the ship. Reuse the lesson data when teaching on deck. Supply the missing noticeboard copy and distinguish the two saved readings. The writing update keeps the existing save format.

- 2026-12-25. Apply the criminal level floor to live targets and to saved encounters when their owner resumes play. Keep the existing save format and require the exact quote ID when answering a demand.

- 2026-12-25. Store criminal standing, incidents, warrants and bandit decisions in the affected world. Restore travelers and possessions under their original identity.

- 2026-12-25. Separate seeded wildlife homes, daily activity and per-member life identities from surveyed encounters. Bind the first sighting to the current character and a successful durable write.

- 2026-12-25. Use the Pilgrimage modules for current personal competition state. Preserve legacy data when reading existing characters and distinguish the old fee refund from current free entry. See [the release record](../RELEASE_HISTORY.md#pilgrimage).

- 2026-12-25. Planned for Pilgrimage. Keep the paused world visible behind conversations without a painted background. The [arrival journey](../../qa/journey/arrival.cjs) checks both the ship and the saved player before proceeding.
- 2026-12-25. Reject duplicate character IDs within one household at the existing save boundary. Preserve raw recovery and do not rewrite ambiguous identities. Apply the guarded touch completion path to character class choices so WebKit can advance after one tap. Publication evidence belongs in [release history](../RELEASE_HISTORY.md).
- 2026-12-24 · Planned Pilgrimage release. Give the level and action slot buttons stable IDs so closing the Character menu can return focus on touch browsers. These buttons live outside the navigation bar. The [player checks](../BROWSER_DEVELOPMENT.md) exercise the launchers after closing a page. Keep the existing guard when another control already has focus.

- 2026-12-23 · Planned Pilgrimage release. Version the town survey independently of campaign progress. Keep old positions readable until conversion and preserve pre-update device history. [Verification](../plans/pilgrimage/READINESS.md) remains open.

- 2026-12-23 · Planned [portal and notebook](../plans/pilgrimage/EXPEDITIONS.md). Surface placement reserves a walkable footprint after other fixed contacts. The controller presents a modal with no destination. The notebook derives its paths from household proofs on read. Never load geometry or an unlock decision from player input.

- 2026-12-23 · [Pilgrimage, local only](../plans/2026-12-22-pilgrimage-release.md). Keep the v10 era 1 envelope and separate private character state from shared household records. Revalidate older readers and stale-world rejection on the verified hotfix before release.

- **2026-12-24 · Shipped December 25.** Keep [world population](../plans/2026-12-23-living-wilderness.md) separate from authored territory generation. Key observations by species and encounter and validate the actual life before a wild offer. Rest cannot advance a kill, harvest or tame.

- 2026-12-24 · Shipped [first-action audio](../plans/2026-12-23-entry-audio.md). Keep prepared effects available when nearby creatures start loading sounds. Prefer other buffers for eviction during preparation and for three seconds after successful entry. The existing count and byte limits always apply.
- 2026-12-25. Shipped with Living Wilderness. Stop optional picker warming immediately and include the activating click in the bounded audio handoff after the loading screen paints. This catches input delivered after the picker closes. Other background sounds keep their existing deadlines.
- 2026-12-24 · Shipped [picker handoff](../plans/2026-12-23-tallyport-hotfix.md#picker-handoff-repair--24-december-2026-utc). Stop optional preloading when entry begins. Let up to two active picker effects settle within their original deadlines while the cover is visible. Recheck the character, world and device record before beginning world preparation.
- 2026-12-24 · Saved-character entry shares active effect requests. If building the world delayed an expired background request's timer, retire that request before preparing the character. Release its slot through normal cleanup. A failure during entry still requires the existing recovery controls.
- 2026-12-24 · Title warming prepares the menu click and title music. After a trusted gesture, a player who stays on the character picker for at least 800 ms can also warm common actions. Leaving the picker stops that queue from starting further requests. Immediate Play defers the world sounds to the restored scene. Both door directions belong to the 16 initial effects, protected during preparation and for three seconds after successful entry. The two loading slots, 24 decoded effects and 4 MiB limit remain in force. The first ambient sample queues behind the opening effect burst so it remains available at the next interval. A returning character also retires expired destination music requests under the existing deadline.
- 2026-12-23. Town crowd mix shipped December 25. The existing nearby actor scan samples visible townspeople within nine tiles every 0.75 seconds. Exclude the strongest contribution so one person is silent. Fade a single market loop toward the remaining distance-weighted total, capped at 40% before effects volume. Fade out on exit, combat or stale observations. Mute and hidden tabs stop it immediately. Keep the separate harbour, wilderness and cave cues.

- 2026-12-23 · [Fishing banks](../plans/2026-12-22-creature-loot-satchel.md#fishing-banks-and-live-checks). Reserve all fitted named fishing approaches before placing the first gathering nodes. Use the same protected cells for initial placement and respawn.

- 2026-12-23 · [Map persistence on entry](../plans/2026-12-22-creature-loot-satchel.md#arrival-and-save-ownership). Save a new landing reveal at the end of scene restoration, including reveals from the saved position. Leave ordinary movement on the existing delayed save. This closes one opportunity for competing writes without serializing independent tabs.

- 2026-12-23 · [Offline launch during satchel verification](../plans/2026-12-22-creature-loot-satchel.md#offline-launch-check). Require the exact manifest length and SHA-256 of the cached HTML before pinning a launch. If storage yields no usable launch and the navigation request rejects, check the complete active release once more. Preserve HTTP responses, cancellation and existing asset routing.
- 2026-12-23 · [Protect saved characters during entry](../plans/2026-12-23-tallyport-hotfix.md). Require a successful save before switching actors or worlds. Check device ownership again after asynchronous scene and audio preparation and before acting on a sound recovery choice. A superseded page offers export of its progress and cannot write over another world.

- 2026-12-23 · Gate character entry on the enabled destination track and a bounded set of first-action effects. Keep audio retry and the choice to continue on the startup cover. See the [entry audio plan](../plans/2026-12-23-entry-audio.md).

- 2026-12-23 · [Movement and audio](../RELEASE_HISTORY.md#movement-and-audio). Keep separate rendering paths for mounted travel, playable swimming and the rescue. The offline build contains 56 music tracks and 292 effects.

- 2026-12-22 · Keep the rider mounted during a cold gait change. Separate playable and scripted swimming. Use real footing to qualify a shallow cast and leave the visual transition independent of stamina and motion.
- 2026-12-22. The [released world](../RELEASE_HISTORY.md#seasons-world-travel-and-livelihoods) uses [shared water queries](../../src/hydrology.js) for [wading and swimming](../../src/player/water_locomotion.js) and [boat clearance](../../src/boat_routes.js). Keep [route crossings](../WORLD_ROUTES.md#route-and-crossing-records) consistent with the same surface after a freeze or thaw.

- 2026-12-22 — Keep the existing account and file formats. Preserve up to three original device generations before bundle updates. Export a dated copy for explicit restoration through the normal validated import.

- 2026-12-21. Keep wake, sleep and rest controls stable during a tap. A phone WebKit recording showed the camp buttons switching from a row to a stack and activating Rest during a tap on Until evening. The component test covers the two sheet sizes and a reduced viewport.

- 2026-12-21. Keep the calendar, productive time and combat simulation distinct. Commit a household transition once, preserve unresolved interactions and verify bank access before thaw. See the [shared verification record](../plans/2026-12-20-seasons-and-rebalance.md#evidence-register).

- 2026-12-21. Published [town performance work](../plans/2026-12-20-iphone-town-performance.md). Keep the visible interiors, 24 gait slots, draw order and simulation cadence. Reduce repeated pixel composition, distant prop work, charge scans, projection and label measurements. Compare complete walks against the published build before assessing gains.

- 2026-12-19. The [verified release](../RELEASE_HISTORY.md#shared-menus-and-exam-controls) uses shared navigation and input handling. Each activity owns its gameplay state and validates actions against the current character, world and interaction.

- 2026-12-16. Planned SQL consistency rule. Share the editing layout and input behavior wherever players compose SQL. Activity code owns task data, allowed help, clocks, state and grading. A new activity must satisfy the same editor checks.
- 2026-12-16. For planned menu migrations, compare the action, available choices, defaults, cancellation and resulting game state with the original. A successful render can still hide a choice, obscure a timed event or commit a purchase during inspection. Check the actual sequence and inspect controls at phone and desktop widths.
- 2026-12-16. Keep input, lifecycle and return handling shared. Allow an activity to retain its own composition, including an unobstructed casting scene or an editor with attached controls. Require gameplay comparison with the original alongside source and layout checks.
- 2026-12-16. Plan a single bank transaction across selected gold, gear and portable goods. Recheck live quantities, assignments, capacity, identity and ownership on a draft. Commit the whole selection together or leave both balances and inventories intact. Preserve unique rewards, packed contents and catch provenance across reload. Preserve world ownership of a stored Grand Atlas even if the depositing character is deleted.
- 2026-12-15. Centralize menu presentation and return behavior while retaining domain ownership of validation and settlement. The [planned migration](../plans/2026-12-15-universal-ui-framework.md) includes browser coverage and route checks.

- 2026-12-15 · Use the full phone viewport for the scene. Apply device insets to the controls and reserve room for a two-row menu before placing the SQL control. Combat.request handles manual repeat cancellation before readiness and approach. The stage border follows viewport dimensions so that activating touch leaves the joystick anchored. Cached 2× regional surfaces use a 1/64 backing-pixel offset at integer-aligned positions on the 3× canvas to keep WebKit sampling consistent through reveal compositing.

- 2026-12-15. The learning update uses disposable example databases and the existing task guide. A character can hold one optional SQL lesson ID. Dungeon progress can retain displaced pursuers and a return deadline. Absent fields preserve the original behavior of older saves. Profession data keys stay stable across display schema changes.

- 2026-12-14 · Reserve the tap areas of canvas labels when placing NPC conversation buttons. This keeps a passing traveler from intercepting taps on the Harbor Tower and other locations. Use the measured caption height when a label spans several lines.
- 2026-12-14 · Keep a guided gull sequence separate from mastery decisions. Persist the tutorial bite in FishingCast and settle the real catch, journal and Reid receipt in a single transaction. The private pier portion leaves shared water unchanged. FirstDay tracks the vault until its first seal.
- 2026-12-14 · Keep one physical item behind each profession reference, one save per committed transaction and a separate record of knowledge. Preserve the current save version and avoid generating coordinates from older area totals.

- 2026-12-13 (planned) · Introduced versioned world-owned SQL mastery for fresh activity. One accepted first submission contributes to one Circle before concept evidence fans out. Bounded accuracy, chart points and permanently earned dates stay on the world. Work snapshots freeze their own temporary decision while retaining the task’s individual profession gates. [SQL mastery plan](../plans/2026-12-12-sql-mastery-and-boost.md)


- 2026-12-12. Unify the walking view, chart color and weather through a cached northern terrain blend. Keep measured roads and shorelines outside the ground masks. [World expansion plan](../plans/2026-12-11-world-hunting-and-settlements.md#5-environments-that-change-over-a-journey)

- 2026-12-10. Include actual surface water and water beneath raised terrain in the estate restore check. Recover the existing estate and its contents through normal dry siting. Implemented in the [guided-play release](../RELEASE_HISTORY.md#guided-play-fishing-and-town-usability).

- 2026-12-10. Use Tallyport layout revision 2 for the Brass Anchor and Workshop river setbacks. Convert the two former parcel positions before the existing expansion conversion runs on older saves. Store new characters at the current measured layout revision. Implemented in the [guided-play release](../RELEASE_HISTORY.md#guided-play-fishing-and-town-usability).
- 2026-12-10. Clip fully offscreen measured apertures before building room rasters. The cold Tallyport trace identified raster work for windows beyond the canvas. Preserve visible aperture depth and interior actors. Implemented in the [guided-play release](../RELEASE_HISTORY.md#guided-play-fishing-and-town-usability).

- 2026-12-10. Use a bounded reverse reachability check for surface travelers after live Tallyport profiles exposed repeated expensive failures. Keep each route on live geometry and preserve paths and ferry choices. Implemented in the [guided-play release](../RELEASE_HISTORY.md#guided-play-fishing-and-town-usability).

- 2026-12-08. Fit the native SQL toolbar and focused sheet fields to the visible phone viewport, preserving focus and input across rotation. [Phone gameplay usability study](../plans/2026-12-08-phone-gameplay-usability.md)

- 2026-12-08. Approved five regional ambient birds, rare real-canopy perches, warm-region daylight butterflies and facing based on projected travel. Reduced flight scale and muted the plumage while preserving feather contrast. Canopy perches reuse painted standing wildlife from the creature atlas. Approved occasional close-range departures from trees for a lone raven or a small pigeon flock. Publication is pending.

- 2026-12-08. Planned fishing schools bind the original water patch and occupied hull to a paid cast. The cast freezes its final mass and ordinary first-sale price. Full-hold settlement and later sales use those saved values. [Fishing schools and trophy balance](../plans/2026-12-08-fishing-schools-and-trophy-balance.md)

- 2026-12-08. The planned eightfold surface uses 2,176 × 3,264 tiles with the existing 1.50 m tile scale. Raised crossings retain navigable water beneath their walking decks. The revision-4 fishing conversion validates old and current water and recomputes the receiving 2 × 2 portions. [Implementation and verification](../plans/2026-12-08-eightfold-world.md)

- 2026-12-08. Planned Central Lake revision. One offshore clearance query governs named fishing placement, highlights, inspection and paid casts. A timed landing stores its result on the original cast receipt before the reel. The remaining 1,500 ms animation is presentation only and cannot issue a second reward after reload. [Fishing design and checks](../plans/2026-12-08-central-lake-and-fishing-records.md#rod-motion-and-materials)

- 2026-12-08 (planned). Use world terrain and decoded water textures to show the sea, lake and shoreline immediately on cold overworld frames. Keep detailed terrain on the existing one-chunk-per-frame budget. Extend the baked chunk edges beneath their neighbors to close antialiasing seams in the projected world.

- 2026-12-08 (planned): Hosted Developer Mode uses a separate practice document on the existing index, an allowlisted scenario catalog and in-memory saves and preferences. Native activities retain their graders and settlement. The [implementation plan](../plans/2026-12-08-hosted-developer-mode.md) carries local and release evidence.

- 2026-12-08. Outdoor progression remains in the v10 account. Each character owns `reidLessons`, `fishingRod`, `fieldJournal`, `boats` and the active hull reference in that fleet. The world household owns `farm.books` and profession opportunities. Boat position and boarding state restore with the selected character, and legacy fish totals keep unknown locations. [Verified release](../RELEASE_HISTORY.md#reid-wagner-outdoor-lessons-and-coastal-exploration)

- 2026-12-08. The separate progression era and household learning history shipped. The public browser check retained five synthetic historical keys and restored the first XP award from the new save. [Verified release](../RELEASE_HISTORY.md#level-based-progression-and-illustrated-human-combat)

- 2026-12-07. Use an explicit progression era and new device and cloud namespaces for a fresh start. Keep household property and evidence independent of characters, and settle RPG rewards against the character responsible for a completed outcome. [Runtime and reset design](../plans/2026-12-07-progression-runtime-and-reset.md)

- 2026-12-07. New-house furnishing records use additive house-level versioning. Preserve old fitted floor plans and ownership. Recovery belongs to the world and can outlive its last home.

- 2026-12-07. Preserve the native overlay and the established world backing scale. Measure delivered frame intervals independently from simulation time, and offer an opt-in frame report in Character Settings. Implemented locally. [iPhone Home Screen frame timing](../plans/2026-12-07-iphone-home-screen-performance.md)
- 2026-12-06. Use the same paved wall edges for route clearance and contact. Budget overworld terrain composition by frame and preserve shared backing-pixel alignment for town layers. Implemented locally. [World placement plan](../plans/2026-12-06-first-steps-world-placement.md), [Town rendering plan](../plans/2026-12-06-first-steps-town-rendering.md)

- 2026-12-06. Build and till quotes inspect physical site claims. Historic land and gate fields are passive compatibility data, and legacy stable capacity is carried separately from physical stalls.

Dated decisions and earlier implementation records follow. Use the sections above for current behavior and [release history](../RELEASE_HISTORY.md) for publication evidence.

- 2026-12-05. Creation stores the entered name before the Marigold scene and still accepts legacy checkpoints awaiting a name. Optional title music gets a bounded preload. Required world/scene preparation uses a full-screen cover and leaves a retry after failure.
- 2026-12-06. Keep placement, farm claims and stable capacity compatible with saved physical estates as the property editor retires. The one-time Haverly migration translates the affected outdoor points and retains floor-local coordinates. [Verified release](../RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion)

- 2026-12-05. The first diagonal estate release projected the physical estate and its adjustable fence from the same placement quote.
- 2026-12-05. Ordinary creature attacks share physical sight masks and active world timing. Released attacks resolve where their geometry reaches the character.

- 2026-12-04 — Dungeon layout revision 6 owns measured geometry, full-radius reciprocal landings and safe relocation for older floor addresses. Asset and wall caches remain local rendering state. [Dungeon design](../DUNGEON_DESIGN.md)

- 2026-12-04. Tallyport’s personal chart and minimap rotate in their own top-down plane, with the same scale in both directions. Floor changes require a clear landing on the destination storey. Occupied-room surfaces retain separate depth and visibility in the measured building cache. NPC nameplate placement tries alternate positions before covering another painted body’s touch point. [Tallyport streets and interiors](../plans/2026-12-04-tallyport-streets-and-interiors.md)

- 2026-12-04. A pinch scales the world camera between its normal fit and twice that fit. World touch queries use the current zoom. World tile distance continues to set movement speed and stamina. Scene rendering reads the two device-local obstruction preferences from the host. [Camera and visibility plan](../plans/2026-12-04-tallyport-camera-polish.md)

- 2026-12-03. The Tallyport rebuild uses a measured register shared by world placement, collision, the 2:1 camera and architectural painting. Stored positions stay in world coordinates. The camera projects walking directions, touch targets, actors and floor elevations at render time. Each storey supplies its own occupied outline. Wall sections use their physical thickness at cutaways, and tree roots and crowns respect building footprints. See [measured town design](../TOWN_DESIGN.md).

- 2026-12-03. Player-built estates adopt layout version 2 and reuse physically registered foundations, surface cutaways and connected stair flights. Earlier estate saves convert safely in place or remain on their legacy layout until the household accepts a free relocation.

- 2026-12-02. Regional taming keeps the account and character versions and migrates legacy Trust attempts within the sighting record. The paid owner, turn, stall reservation and encounter art live in the shared world snapshot. [Taming build plan](../plans/2026-12-02-regional-taming-and-creature-guide.md)

- 2026-12-02: Added an optional version-1 world farm record and personal farm goods within the existing account and character envelopes. Mutations that transfer value save the household and character together. A failed device write rolls back farm commands and can be retried.

- 2026-11-30 playtest. The phone shell validates visual viewport measurements against the current layout during rotation. The scene observes its actual stage size so touch controls and painting use the same rectangle.

- 2026-11-30 — Give each town its own public ground and parcels. Reserve streets before filling secondary lots. Regional roads connect through the designated gates, and charts, signs and safe arrival use the assembled town geometry. The [eight-town plan](../plans/2026-11-30-eight-town-layouts.md) tracks verification and publication.

- 2026-11-30: Persist an optional adventurer roster v1 in each account-v9 world. NPC travel position, injury, cargo and pursuit survive saves. Character-specific dungeon progress still owns the monsters in that expedition. Preserve account-v9 compatibility with previously shipped readers.

- 2026-11-30 — Dojo galleries reuse their painted building's foundation, the connected venue stairs and the existing version-1 interior reference. Surface waypoints save stable destination IDs. A dungeon waypoint lives on the active floor and routes over its surveyed tiles.

- 2026-11-29 — Dungeon revision 5 keeps earned claims by their existing identifiers and reopens a moved creature’s retained corpse on safe ground. Dungeon and surface combat practice use a durable allowance keyed to a creature’s life. Deed confirmation and placement validate the active save and recheck ownership before committing.

- 2026-11-30 — Revision 5 separates story completion from daily dungeon objectives. Optional character fields track useful HP, training fractions, wildlife respawns and corpse contents. Existing account-v9 and character-v8 readers retain the save envelope. The combat and economy plan owns the migration and release checks.

- 2026-11-29: Persist the selected landmark survey per world. Existing browser engines produced different landmark types from the same legacy seed. Recording the choice keeps a returning player's landmark rewards and destinations consistent after a transfer.

- 2026-11-29: Casey approved one release for regions 2–8. A travel pair uses the same recognizable opening from both sides with dungeon-specific actions and safe reciprocal landings. Give those 25 floors layout revision 4 and keep stable reward and encounter IDs. Implementation and release evidence are tracked in the [seven-dungeon plan](../plans/2026-11-29-seven-dungeon-overhaul.md).

- 2026-11-29 — The startup follow-up introduces a lightweight hosted entry shell and versioned game script. The picker precedes scene preparation. Offline download and hosted verification retain integrity checks for both files. The artifact preview keeps its inline build option. [Build plan](../plans/2026-11-29-startup-combat-and-dialogue-polish.md)

- 2026-11-29: The Bilge Vaults uses explicit terrain, station, crossing and encounter anchors with the existing dungeon runtime contract. Layout revisions are selected per region. Bilge advances to 3 and resets its own stale tile discovery and active coordinates, retaining stable claims, lore, creatures and corpse loot. Other dungeon revisions remain 2.

- 2026-11-29 — The fitted appearance release retains character v8, adds optional `app.skinTone` and extends `app.hairstyle` with two IDs. The authored skull anchors control all headwear views and crown compression. Two packed atlases supply registered strands and quarter-view equipment. [Fitted appearance plan](../plans/2026-11-28-fitted-character-appearance.md)

- 2026-11-29: Give the 24 painted town landmarks one native-coordinate boundary for rendering, physical movement and route validation. Keep stable doorway addresses and existing save IDs.

- 2026-11-28: Casey approved a single eight-town rollout and walkable stairs with a continuous view. The candidate retains stable public service IDs and uses existing interior IDs for compatible saved upper rooms. The implementation and verification status are in the [town landmark plan](../plans/2026-11-28-town-landmarks-floors-and-combat-readability.md).

- 2026-11-28 — Store four full-figure hairstyles behind a body-specific optional field within character v8. Fitted art selects complete action and wardrobe frames and paper dolls. Existing palette fields and the equipped gear catalog are shared. [Character art rebuild](../plans/2026-11-28-standard-character-art.md)

- 2026-11-28 — The verified landscape workspace uses DOM creature nameplates with keyboard and touch selection. Nameplate placement reserves world fixture tap points. The startup gate waits for the packaged SQL engine and assets used by entry, including the active scene. [Release history](../RELEASE_HISTORY.md#landscape-battle-workspace-and-world-input)

- 2026-11-28: The landscape build gates entry on the SQL engine, required image loads and the active scene. Failures keep entry blocked and expose retry. Player movement and saved placement use the terrain and fixture mask while NPC occupancy, pursuit and encounter locks keep their existing checks. [Battle workspace and world input plan](../plans/2026-11-28-battle-workspace-and-world-input.md)

- 2026-11-28: Casey requested a local review of a centered play camera, fixed-height landscape shell and full-screen live battle SQL. The preview keeps the question across the top, reference tools left, the editor right and the keyboard centered. [Battle workspace and world input plan](../plans/2026-11-28-battle-workspace-and-world-input.md)

- 2026-11-27: Casey approved basic actions and configurable slots on the right, the upper-left minimap as the map entry point, and separate Bag and Skills views. The optional Hide shortcut uses an additive character field beside the existing ordered Technique IDs. [Landscape controls and Bag plan](../plans/2026-11-27-landscape-controls-and-bag.md)

- 2026-11-27: Casey chose landscape for phone play after dialogue and SQL hid the character and text was squeezed. Touch portrait displays a rotation prompt, the installed manifest requests landscape, and phone play tests use a landscape viewport with explicit portrait and rotation coverage. Dialogue and short-height SQL reserve space beside the scene.

- 2026-11-27: Completed the coordinated landscape/live-combat/Techniques and dungeon revision-2 release. Current module/save descriptions now describe shipped behavior; [release history](../RELEASE_HISTORY.md#landscape-techniques-live-combat-and-dungeon-redesign) owns exact UTC verification, identity and limitations. Verification distribution retains all required cases across four shards per profile, one worker each.

- 2026-11-27: The coordinated landscape candidate uses one shared available scene rectangle for camera framing under SQL. UI consumes reason-bearing Combat snapshots and mutations; it does not duplicate gameplay costs, clocks or eligibility. Rotation cancels held movement without moving either actor.

- 2026-11-27: Authorized live-combat/Technique candidate uses separate pure rules/controller/scene adapters and additive character-owned technique v1 inside the compatible account-v9/character-v8 envelope. Older-reader preservation is explicitly checked; UI coordinator owns full integration and publication.

- 2026-11-27: Casey authorized the full dungeon spatial redesign as part of the coordinated landscape/technique build. Use an independent dungeon layout revision for moved coordinates/discovery, retaining stable earned progress and live loot; expose separate movement and sight/fire masks. Implementation remains isolated until the sole release coordinator integrates and verifies the combined build.

- 2026-11-26: Published fitted painted profiles, complete equipment and source-driven actions without a save-version change. Keep model/motion processing offline and authored NPC casting explicit; the painted character plan and release history own exact verification and session limits.

- 2026-11-26: Casey authorized the accepted fitted-model approach across every gear identity through publication, with parallel art workers and no review stops. Replace the rejected part assembly; retain shared anatomy, native eight-facing equipment, frontal dolls, material/dye masks and authored NPC casting. Use a bounded, expiring release-session profile with all core checks, relevant Chromium integration, critical WebKit and full hosted verification; restore normal selection after the release. This supersedes the earlier pilot hold below.


- 2026-11-26: After rejecting the assembled paper doll and armor fit, Casey
  approved one shared fitted body/plate source first. Use distinct frontal and
  elevated gameplay cameras over the same anatomy; keep the comparison local
  and hold wardrobe expansion/publication. Surface masks preserve plate versus
  arming-cloth color control; precise linen masks and final glove/weapon fitting
  still need work before production acceptance.

- 2026-11-26: Casey authorized the complete painted character system through deployment, including paper dolls, purposeful NPC body casting and material/dye support. Keep the compatible character-v8 envelope with optional `app.build`; an attempted version bump failed immutable older-reader integrity checks. Use separately fitted painted parts, generated slots and bounded lazy state caches. The painted character plan owns release evidence.

- 2026-11-25: Casey authorized building and publishing the onboarding and dojo plan through the normal release gates. The released implementation keeps account v9 and character v8, adds an independently versioned household learning record and mirrors it into occupied slots for older-reader round trips. The learning module owns exercise metadata, bounded evidence and variety. Scene uses shared continuous reach for relevant action surfaces. The closed onboarding plan links verified release evidence.

- 2026-11-25: Published the coordinated equipment/horse/town release at `f8dc391` after full main CI and hosted verification. The compatible save envelope, curated artwork and live systems are now current; [release history](../RELEASE_HISTORY.md#equipment-horses-and-lived-in-towns) owns source/hash/checks/limits.

- 2026-11-25: Casey explicitly lifted the deployment hold and requested publication of the verified equipment/horse/town candidate. Integrate the validation branch with main and retain the canonical publishing and hosted-verification gates; the coordinated plan owns release progress.

- 2026-11-25: Completed the equipment/horse/town candidate’s full non-publishing verification and retained Casey’s explicit deployment hold. The coordinated plan owns the exact source, CI evidence, limits and future publication handoff; current hosted-release descriptions remain unchanged.

- 2026-11-25: Retain the character-v8 envelope for this additive equipment/horse expansion. Actual older account-v9 readers rejected the initial character-v9 draft and could autosave blank replacements after portable/cloud/old-code reingest. Write v8, accept v5–v9 (including development drafts), and preserve optional UID, horse, head style and item metadata. Regression-test the exact older load/save/cartography paths across worlds. A truly breaking format change needs an account-key/envelope and old-reader compatibility plan; a character tag bump alone is unsafe. This supersedes the initial candidate-v9 choice. Deployment remains held by Casey.

- 2026-11-25: Document the current helper-import coupling and the planned scope-based testing/Dev-mode rollout. Keep executable gating unchanged in this planning task; 05 owns the canonical target matrix, and the plan owns implementation/validation milestones. Correct blanket per-pass all-tests wording and distinguish docs from runner checks.

- 2026-11-25: Casey requested faster routine development while retaining risky-change safeguards. Separate profession journeys from focused first-day regressions, add reviewed landscape presentation mappings and select affected hosted flows from the validated CI plan. Preserve full unknown/shared/runtime fallback, all three required profiles, zero retries, cumulative live coverage and publication guards. The framework plan records checks and tooling-only non-publication.

- 2026-11-25: Investigated scheduled run 45685291318's three WebKit failures. Repair test navigation around the ship mast using rendered-time key holds, remove redundant movement-driver round trips and reveal the five farewell lines through normal clicks. Retain original progression/text/distance assertions, native input/collision, zero retries and existing deadlines; shared fixture changes still require the complete three-browser CI gate. No game source or asset change is intended. See cleanup and repair plan for actual validation status.

- 2026-11-25: Expand the unpublished Tallyport audio trial to the full music/effect inventory at Casey's request. Keep all destination IDs, routing, caches, preferences and saves; update only prepared assets/provenance and the metadata they require. Capture exact sampler role prompts before accepting packs. The classical-audio batch plan owns integration, verification and publication after the designated scenery release.

- 2026-11-25: Tallyport-only classical music trial: extend existing downloaded-source preparation with an explicit single-track mode and 3/4 phrase lengths. Retain the same audio ID/path, playback priority, volume settings and bounded caches. Archive the replaced entry, preserve all other assets and use focused music/sound plus smoke coverage; The trial was expanded into the complete released batch; see its plan and release history.

- 2026-11-25: Complete the living-landscape human-use details with managed fruit rows near suitable temperate farms/beekeepers. Reuse aligned existing blocked tree cells, keep their physical positions and clear only decorative undergrowth around the rows. No map, save or gameplay RNG change.

- 2026-11-25: Recovery release `359f497` preserves healthy background music downloads when combat/cues take priority, using a bounded second request instead of aborting the first. In-flight IDs deduplicate; late responses cannot clear a newer priority owner or play an obsolete context. The two-buffer cache, failure timeout/backoff and strict browser error checks remain. Visible-only rescue tests use public Deckhand/Tamsin labels to align around the mast and gangplank, with finite probes and a reduced-frame-throughput regression; production movement is unchanged. UI-click throttling follows monotonic input time so a temporarily stalled device audio clock cannot suppress later clicks; world-event timing is retained. Full 462-case CI, deployment and six CI hosted flows passed; independent source/hash and public-flow evidence are recorded in release history.

- 2026-11-25: Locomotion candidate `6d066cd` passed core and phone Chromium, but desktop's map-purchase reload probe cancelled a newly starting ambient fetch. Trace evidence shows the old `networkidle` event had already fired before navigation. Pause through the real Hero menu and drain current effect loads/queue before document teardown; retain every request/error and map/save assertion. Replacement `359f497` subsequently passed full exact-commit verification and publication.

- 2026-11-25: Implemented the anatomical locomotion rebuild, now released at `359f497` using pinned permitted sources and an offline sprite bake. Preserve original artwork, add new generated assets, keep runtime caches bounded and coordinate its combined deployment through the active town/dungeon publisher. No paid art generation or image settings changed.

- 2026-11-25: The preliminary timing-only candidate centralized stride/cadence/speed and contact audio, with shared silhouette profiles for the old painted motion. Casey's subsequent full rebuild supersedes those limb poses. The grounded-cadence plan records the replacement released at `359f497` and its integration/publication evidence.

- 2026-11-25: Casey authorized world-wide modular architecture and all dungeon themes through deployment after approving the one-building test. Use an isolated checkout because music/movement work is concurrent; integrate latest published/source changes before release without overwriting either. Add an independent generated art table, share storey/corner anchors and budget all building layers. Keep door motion, physical masks, house ownership, dungeon anchors and saves authoritative. Require full exact-commit CI and hosted SHA/hash/UI verification.

- 2026-11-24: Side-entrance collision verification observes actual approach and stopped motion under held native input, then exact stable fractional feet across three consecutive stopped frames. A fixed 280ms wall-clock sleep failed on slow WebKit frames because simulation dt is capped; production movement/collision and the original cell/cutaway assertions stay unchanged. The closed animation/world-polish plan retains the 449/450 result and subsequent clean full release gate.

- 2026-11-24: The animation sample must tolerate rAF timestamps preceding initialization within the same frame. Clamp its elapsed time and clock, exercise the earlier-timestamp case and retain live playback/pause checks. Candidate b06d786 passed all desktop cases but its mobile preview crashed; the plan preserves screenshot/trace evidence and the failed run. This is a test-artifact repair; the closed plan records the subsequent verified release.

- 2026-11-24: Visual-polish CI exposed the existing infirmary probe identifying a live door by retired canvas padding/dimensions. Identify the exact current leaf pixels painted at its structural threshold and intended scale, preserving the native movement, cutaway and opening/closing cue assertions. This is a browser-fixture correction; runtime art/geometry remain as implemented. The closed animation/world-polish plan retains the failed run and subsequent clean full release gate.

- 2026-11-24: Casey requested a deliberate intro character menu, fantasy-first SQL introduction and UO-inspired character/building/terrain corrections. The released presentation uses original packed art with measured skull placement, canonical run heads, contact/flight offsets, continuous roof planes and feathered material masks; generated coordinates, saves, collision and runtime dependencies are unchanged. The completed animation/world-polish plan records release verification.

- 2026-11-24: Full audio-release CI exposed saved-house recovery missing valid plots north/south of its search origin. Traverse all four sides of each bounded relocation ring, retaining region, collision, clearance, protection, reachability and occupant checks. Existing valid plots and house IDs/contents remain fixed. Actual-function tests first reproduced the missed north/south sites and cover all cardinal edges and protected candidates; release status remains in the audio replacement plan.

- 2026-11-24: Audio release CI exposed a visible-rescue fixture overshoot: held-key assertion polling moved beyond a reachable talk control. Use short native key presses and inspect the visible DOM while stopped, without changing gameplay or rescue assertions. The full WebKit profile also exceeded its 60-minute job allowance; browser jobs now allow 90 minutes with unchanged test deadlines, selected coverage and zero retries. The audio plan retains failure evidence and requires a fresh complete release gate.

- 2026-11-24: Tiered verification protocol: mapped module changes require smoke plus affected named suites in all three browsers; shared/unknown/save/movement/offline/build/runtime changes retain full coverage. Nightly full runs do not publish or block release queueing. Tooling/test-only validation is distinct from game publication, whose commit/hash/offline/live-flow checks remain required. Inventory/schema/CLI/gate tests protect the new automation; see 05_CODING_WORKFLOW.md and the tiered-verification plan.

- 2026-11-24: Audio-release verification exposed an intermittent surface respawn timeout. Preserve failed creature/resource placement requests and retry after one second rather than discarding the slot. Normal spawn delays, placement protection and rewards remain unchanged; pure and actual-world theft regressions cover unavailable placement and later recovery. Also stop old ambience across same-region town/wilderness transitions. This audio-release verification repair is shipped; exact checks and limitations are recorded in the replacement plan and release history.

- 2026-11-24: Casey authorized full Stable Audio integration and deployment after source capture. Add repeatable source preparation and complete music/effects catalogs, dedicated venue routes, distinct door transitions and bounded sample loading/cache/voices with immediate synthesis fallback. The build/offline inventory includes new effects automatically. Saves and settings keys are unchanged; the audio plan tracks exact release checks and limitations.

- 2026-11-24: Offline release verification exposed two prepared test assumptions. Comparison completion now uses reproducible combat rolls through real SQL exchanges and restores the caller RNG before loot; native escape fixtures prepare pointer input before actual Flee so automation setup does not consume the real chase lead. Preserve original query, victory/loot, chase/leash/wound/phase/reward assertions and production timings/stats. Offline coverage also checks full persistent-browser shutdown/relaunch with its test server stopped, file export while disconnected and restore from an empty main screen; Windows test profiles use short/extended filesystem paths. These are test-only repairs; the released battle rules are unchanged.

- 2026-11-24: Casey requested seamless airplane play with an understandable main-screen download and easy saving. Implement an opt-in, verified whole-game copy with atomic updates and original-tab asset isolation; show actual device-save results and portable file backups alongside existing codes. Preserve account v9/character v8. Released at `8b83e29` after all 429 CI browser cases and four independent hosted flows passed; the plan and release history preserve source/hash evidence and physical-device limitations.

- 2026-11-24: Worlds/living-places candidate introduces account v9/character v8, three canonical households and shared normalization across device/import/cloud/hot ingress. Existing five-slot accounts migrate to world one. New pure motion/rig/symbol/edging modules and Scene presentation fragments use existing art; no generated coordinates or art baseline changes. Exact-commit deployment waits for combined verification and Casey's separate battle audit. Actual iPhone Home Screen validation is unavailable to automation.

- 2026-11-24: SQL battle-feedback CI exposed a joystick-test timing assumption: a held direction can legitimately complete a tile before cancellation arrives. The fixture now establishes real movement, samples the delivered cancel/capture-loss/blur event, and requires exact unchanged position plus cleared movement after settling. No control/gameplay behavior or assertion tolerance changed. The SQL-feedback plan retains the failed run and correction evidence.

- 2026-11-24: Added a pure comparison/power presentation module, result-quality grading and write-baseline progress, independent attack accuracy and encounter-only comparison state. No save, art or runtime dependency change. See the SQL battle feedback plan for verification and release status.

- 2026-11-23: Casey requested truncated path playthroughs and primary stealth/Fencing Backstab. The implementation separates pure eligibility/damage/wound memory from real combat, gives stationary guardians bounded pursuit/return routing, preserves settled target HP/Examiner phase for 120 seconds of active world play and clears tactics on owner/death replacement. Questions/menus/loading/background pause the timer to avoid a typing race. It repairs busy-Flee, repeated living-target theft and shown/wrong training, and makes action feedback match the actual roll/response rules. Opt-in fresh-character campaigns complement prepared regressions; no save version, raster asset or dependency changed. Release `dab3b4a` passed all local and exact-commit browser checks, deployed and passed independent hosted verification; the closed plan and release history preserve evidence and limitations.

- 2026-11-23: Released `skills-attributes-and-directional-npcs` at aec11c0 separates pure progression/concealment/professional rules from game adapters, adds account v8/character v7 migration across all ingress paths, and reuses human body art for NPCs with a 160-frame LRU (approximately 3.9 MiB decoded composites). Named appearances remain stable; human wandering supports corner-safe diagonals and stationary interaction facing. Existing creature presentation remains. Local and exact-commit CI each passed all 243 browser cases; hosted verification and visual review are recorded in [release history](../RELEASE_HISTORY.md#skills-attributes-and-directional-npcs).


- 2026-11-23: Cartography/travel, manual controls and world-wide venues shipped as 17441a1 after complete local and exact-commit branch CI validation (210 cases), main deployment and independent hosted commit/HTML/player-flow verification. Tracked release history and the closed plan preserve the source identity; subsequent Markdown-only closure does not require another deployment.

- 2026-11-23: Cartography release CI found a regenerated wharf rat on a saved house-pad landing. Scene.load preserves otherwise valid preferred ground by relocating an idle wandering occupant within eight tiles, preserving the entity and occupancy index. Fixed characters, active pursuit and static terrain obstructions retain safe-position fallback. Browser coverage forces both movable and fixed blockers while retaining exact saved-arrival assertions.

- 2026-11-23: Candidate `cartography-travel-and-grand-atlas` implements compact surface exploration, validated local/regional/installed-Atlas navigation, eight physical map rooms, 24 signs, manual thumb movement and regional purposeful venues. Twenty-four saved upper floors use shared structural masks; modular doors animate with existing sound cues. Existing quests, staff identities, account/character versions and protected story anchors remain. Outstanding proportional-workflow/context updates are included in the same release line. Deployment evidence belongs in the plan and tracked release history after verification.

- 2026-11-23: Context cleanup records completed releases in tracked RELEASE_HISTORY.md, closes stale plans and makes the packed manifest authoritative for asset counts. Reused existing receipts and Actions evidence; no game tests or release were run for this documentation task. Edits remain local under Casey's no-deploy instruction.

- 2026-11-23: Casey requested task cost summaries and proportional verification. Docs/Codex instruction changes require review and a diff check; tooling requires focused checks; game changes retain release and relevant browser gates. Markdown-only pushes are excluded from Pages. Cost summaries use existing evidence and mark unavailable billing honestly; no cost collector or ledger is added. This update remains local with no deployment at Casey's request.

- 2026-11-22: Candidate `story-first-day-2026-11-22` adds an isolated read-only teaching manifest, bounded companion routing, task-specific narrative selection, historical continuity checks, and renderer-owned paper-doll grips. Guide indices, account v7 and character v6 remain stable; existing extensible `seen`/dojo state stores new teaching and encounter markers. Leaving a lesson resumes from completed checkpoints. Intro completion pays once per character. Normal dialogue preserves authored paragraph/array boundaries and all choices follow the final beat. Tests include an ordinary-speed unskipped opening and equipment composition matrices; release evidence is recorded in the implementation plan.

- 2026-11-22: Capacity review of the large dungeon maps found legacy index arrays could exceed device storage across five fully explored characters. Discovery now uses versioned `b1:` six-bit strings, reads previous arrays, compacts every account slot on save/export/cloud sync, and prunes expired corpse snapshots while retaining live loot. A five-slot browser reload regression and worst-case storage-size regression protect this format; account/character versions remain 7/6 because decoding accepts both representations.

- 2026-11-22: Release `dungeon-rebuild-2026-11-22` adds deterministic dungeon content, separate scene/rule/progress modules and three independent atlases. Account v7/character v6 preserve v6/v5 saves while adding persistent expedition state. Dungeon layout/controller tests join verification; rendered UI expeditions walk all eight dungeons with actual movement, combat, interactions, stair travel, loot and reload, using disposable prepared characters. Deployment is tracked by the exact Pages source commit and HTML hash.

- 2026-11-22: `soundtrack-2026-11-22` adds complete 28-context/cue coverage from existing Suno tracks and locally authored MIDI. Scene exposes music location facts through `musicContext`; Sound owns priority, short one-shots, serial loading, timeout/backoff, stale-response checks and a two-track cache. No save-format or SQL/balance change. The soundtrack work was isolated from unfinished dungeon changes and integrated with the completed magic/effects release before publication.

- 2026-11-22: Release `magic-and-sound-2026-11-22` adds shared `Effects`, eight code-native spell images/timbres and rare variants, deferred projectile impact presentation, contextual creature/activity/movement/currency cues, and sound regressions in the common verification gate. Fixed actual-weapon routing, duplicate post-fight healing and missing chase-death sound. Existing music, balance, saves and packed assets are unchanged. Pages release identity is its source commit in `release.json`.

- 2026-11-22: Removed the delayed `maybeDye` sheet mutation after a repeat WebKit run reproduced it replacing an active bank sheet. Dye discovery uses the existing notification system; the localhost-only debug surface exposes `maybeDye` for deterministic reward/UI regression coverage. No save change.
- 2026-11-22: Follow-up to `playability-audit-2026-11-22`: `Engine.uncomment` supplies shared comment removal for poker's count-only gate before its scratch query runs. A valid commented count now returns an answer and consumes exactly one read, with Chromium/WebKit/desktop regression coverage. The poker rules module remains independent of the SQL engine.
- 2026-11-22: Playability audit release `playability-audit-2026-11-22` (Pages source commit in release.json): repaired comment-aware SQL splitting, sandbox read detection, technique detection around quoted text, and formatting of block comments/quoted identifiers. Added browser regressions for major gameplay flows and combat/fishing readability. Save format and packed art unchanged; the artifact preview remains pass 29.

- 2026-11-22: Casey chose automatic Codex classification and release for both task classes, deliberate cost-effective delegation, and UI testing only when relevant. Root AGENTS.md and 05_CODING_WORKFLOW.md define the defaults. At that date local verification shared local/CI checks and selected UI coverage from actual game impact; release.json identifies the source commit and built HTML hash. This framework release preserves the existing game HTML/version; release success is tracked by its source commit and the post-deployment receipt.

- 2026-11-22: Casey authorized autonomous creation of the public GitHub repository and Pages hosting. Pushes to main now validate committed art, install locked dependencies, test and build before deploying game/dist through GitHub Actions. Pull requests validate without deployment; raw art remains local. Offline support remains planned.

- 2026-11-22: The local repository and `game/docs/` are the source of truth. Replaced cloud restore/backup instructions with clone, npm install, build and test; local packing writes committed `game/art/`. Pin Pillow 12.0.0 and accept the verified local packed baseline only after coordinate, geometry and phone-size visual checks. No existing art is regenerated.

- 2026-11-22: Pass 29 published (`1795364400-6a70`): walk-in rooms for Tallyport's tavern, shop and bank (`ROOMS`, `setRoom`, `roomArt`, `roomFade` in scene_b.js; `artkit.js` added to the build order after `artbody.js`; new atlas `art/kit/k1.webp`, 487 files now). Scenario verification checks each keeper can be reached through the door and screenshots each room outside and in. Save format unchanged.
- 2026-11-22: `1795356532-b223` was published by another session after the backup was taken; its backup refresh came later. Pass 29's session found the live version ahead of its restored backup, split the live `index.html` back into `src/` (rebuild byte-identical to live), and built on that. Always compare the live version with the backup header before publishing.
- 2026-11-21: Pass 23 published (`1795318673-4adf`): slow skill curve, gear drops on death, bless deeds and insurance, money sinks, creature scale table.
- 2026-11-21: Pass 24 published (`1795320187-13c5`). The account layer has five slots, with the first character made as the main. Houses and codex are shared; banks are separate. Save version 6, and all older saves are wiped. Casey asked for separate banks as an incentive to own a house.
- 2026-11-21: Pass 25 published (`1795321200-63af`): town names replaced across src/ and STYLE.md by an exact string map (see 02_GAMEPLAY.md). Save format unchanged.
- 2026-11-21: Pass 26 published (`1795324356-c3c6`): `src/audio.js` (Sound), music loops in `art/mu/`, sound toggles on the Hero tab. Save format unchanged; sound settings live in localStorage `brasswake.sound`. Music tools added to the backup under `arttools/music/`.
- 2026-11-22: Keyboard pass published (`1795327086-7c69`, labelled "Pass 26"): symbol strip above the letters, comma on the 123 layer, comma and star in the list panels' bottom row, lesson 3 result overlap fixed (chip row shrink plus the `.good` clash). verification closes the vault chest sheet before clicking the bag tab. Save format unchanged.
- 2026-11-22: Learned commands published (`1795327397-bfae`, labelled "Pass 27"): `A.cmds`, `CMDS` in quests.js, the Commands panel filter, the Hero tab list. No save version bump, since the new field is additive and backfilled; Casey's characters keep their progress.
- 2026-11-21: The workspace is not durable, and the repo, tools and tests had existed only in one session. They were packed into the project doc `dev/brasswake_dev_backup.txt` and verified: a fresh unpack rebuilds an `index.html` byte-identical to live `1795321200-63af`, and local checks passed. A "Starting a new session" section was added. The artifact could not hold the source because of its 512-file cap. Raised by a second agent that found no repo in a new session.
- 2026-11-22: Compact symbols published (`1795351648-e92c`, "Pass 28"). The 9-key symbol strip above the letters is gone; `,` `*` `'` sit in the bottom row. Commands panel: those three on top plus a Symbols toggle for the rest. Bug fix: `cmdBackfill()` now runs after a cloud load and a save-code import; before, a newer cloud save arrived after the boot backfill and left the Commands panel empty for existing characters. Save format unchanged.
- 2026-11-22: Planned a move to a public GitHub repo and a hosted static site that works offline (see "Planned, not built"). Casey chose public; he isn't concerned about the music being public. Multiplayer set aside for now.
- 2026-11-22: Casey chose to have his PC agent rebuild the packed art from his raw art instead of copying it out of the artifact ("start this the right way"). Repo starter zip sent: source matching live `1795364400-6a70` (built `index.html` byte-identical), fonts and music, `REBUILD_ART.md`, live hash list.
- 2026-11-22: Casey decided his local agent (which can generate images itself) takes over the repo, the packed-art rebuild and the context documents, so he doesn't have to relay between agents. The repo's `game/docs/` becomes the master copy of these documents.

- 2026-11-22: Release verification caught MP3 cue-duration differences on Linux WebKit. Victory/death now use lossless PCM WAV; loop formats and the strict one-frame cue-duration regression remain unchanged.

- 2026-11-22 (`story-first-day-2026-11-22`): Clamp resumed scene deltas to 0–50ms because a queued RAF can predate resume’s performance clock. Safe-practice recovery tests force this ordering before checking character-slot recovery.

- 2026-11-22 (`story-first-day-2026-11-22`): Expanded 135-case UI coverage reached 119 passing CI cases before the 30-minute build deadline. Raised that budget to 45 minutes. Validate the exact repair commit with forced UI coverage on a manual branch run before advancing main; verify the deployed source/hash and hosted UI independently.
- 2026-11-22: World rebuild release candidate adds geography, world-progress, building compiler/view and world-services modules plus scene_world inside Scene’s IIFE. World revision 3 retains account v7/character v6 data. Source-receipt world art packing and browser coverage check roads, all ferry directions, side-door input, courtyards, homes, market purchases and travel replay. Release identity comes from release.json; hosted verification remains the completion gate.

- 2026-11-23: Retain all browser coverage while splitting the three profiles into required parallel CI jobs. A stable aggregate `build` check preserves the validation context, rejects missing selection or incomplete profiles, and gates the core Pages artifact’s publication. Local verification still runs UI inline. The closed path audit plan records successful exact-commit verification and publication.

- 2026-11-23: Boat-intro/writing candidate: preserve optional arrival state and isolated scene coordinates; expose checkpoints through normal player controls. Release status is tracked in the boat-intro plan.

- 2026-11-24 (battle-risk implementation decision): isolate combat implementation in `codex/battle-risk-and-actions`; the worlds/living-places task owns combined integration and publication. Add pure BattleRules plus prepared runtime response/resource/escape/role/death/layout regressions. Preserve additive bandage migration, existing save versions, unchanged SQL thinking time and existing death penalties. Verified combined release evidence is recorded in RELEASE_HISTORY.md.

- 2026-11-24: Align legacy browser fixtures with continuous input and owned-scene saving: hold keyboard movement through the destination, drive fallback routes through complete joystick steps, position the live scene before quayside saves, and select the visible Save/Return recovery control. Preserve all fog, waypoint, household, cloud-ticket and save-recovery assertions; these fixture repairs do not alter game rules.

- 2026-11-24: First-day navigation fixtures give a selected roaming creature a stable test identity and follow its live position. A creature moving into the approach must not leave the driver pursuing a stale tile; no gameplay movement, combat or position is modified.

- 2026-11-24: CI candidate88f0003 failed before battle when the first ordinary rat lacked an adjacent free cell; the battle owner's fixture now chooses a reachable living nonelite b101, verifies its exact landing and tests obstructed-first fallback (54 focused profile cases passed). The separate navigation driver now recentres stopped fractional feet through real joystick input before tight turns and honours same-cell/fractional endpoints. Production collision, positions and timeouts stay unchanged; the exact repaired source must pass the complete automatic release gate.

- 2026-11-24: Boat reload fixtures await the title's actual network-idle state before deliberately unloading. This avoids WebKit's cancelled-media fetch error while retaining unfiltered browser-error and checkpoint persistence assertions; three repeated checkpoint flows passed. No runtime music or save behavior changes.

- 2026-11-24: Guided-day road fixtures must walk safely inside the farewell radius, allowing a full actual-distance callback after crossing its rounded-cell boundary. Native phase diagnostics reproduce the old outer stop's intermittent failure; preserve the strict story trigger and final progression/dialogue/reward assertions rather than bypassing completion.

- 2026-11-24: Published the combined worlds/living-places and battle-risk release, source `8602fa5`. Exact-commit core, all 411 browser cases, aggregate, deployment and three hosted flows passed in Actions 45434557202. Current rules are described above; release history preserves identity, independent verification and limitations. Documentation-only closure preserves the released source.

- 2026-11-25: Candidate equipment/town/horse release uses independent pure rules and bounded rendering caches; compatible character-v8 records add optional persistent identity, mount state and version-1 item metadata without changing the account-v9 structure. Deletion saves before scene rebuild, requests immediate serialized cloud writes, rejects stale targets and preserves newer device deletion over stale hot/startup snapshots. New item comparisons share the actual rounded strike function with combat. Scope and exact release evidence belong to the coordinated plan.

- 2026-12-10. Character saves retain rod ownership and use the weapon equipment slot for the active rod. A legacy equipped flag moves an owned rod into the weapon slot once and leaves the exact former weapon in the Bag. No character save version bump. Existing paid casts without a recorded hook-window duration keep their original 3,000 ms window. [Rod migration](../../src/learning/reid_lessons.js) · [Cast persistence](../../src/fishing_cast.js) Implemented in the [guided-play release](../RELEASE_HISTORY.md#guided-play-fishing-and-town-usability).

- 2026-12-21. Evaluate household placement before player creation using ground-floor collision rules. A saved castle landing must load with the correct floor and a working route back downstairs.

## Earlier source layout

This table describes the earlier flat layout. Use the [current source map](../01_ARCHITECTURE.md#source-layout-game-in-the-repo) for new work.

| Path | Role |
|---|---|
| `src/offline.js`, `src/service-worker.js` | Title/Hero download state and opt-in verified complete-release caching. See Offline play below. |
| `build.js` | Concatenates `src/*.js` in order into `shell.html` with `style.css` inlined, writes `dist/index.html` and `release.json` (source commit and HTML SHA-256), copies `art/` and local `vendor/` fonts, packages the locked SQL engine/license, and generates the hashed offline manifest and worker. `BW_DIST`, `BW_ART_JS` and `BW_WORLD_ART_JS` build isolated snapshots against stand-in or prototype art. |
| `src/battle_rules.js` | Shared health/accuracy and role/Examiner intent rules. Live attacks use independent timed enemy intents; legacy exchange/maneuver helpers remain for existing non-live consumers, not the live action menu. |
| `src/techniques.js`, `src/advanced_sql.js` | Live combat: named four-discipline Techniques, character-owned knowledge/four ordered slots, idempotent legacy conversion, dojo grants and real mixed Circle IX/X SQL pools. |
| `src/shell.html`, `src/style.css`, `src/game.js`, `src/scene_controls.js` | Landscape shell, resource HUD, four-slot/Technique Book presentation and SQL reference modes. `fitGameLayout` sizes activity panels and reserves camera space where needed. On rotation the shell rejects stale portrait measurements, fits again as browser chrome settles, and resizes the scene canvas to the stage. Resize releases held movement. The stage and prepared editor remain interactive in either orientation. |
| `src/live_combat.js`, `src/combat_controller.js`, `src/scene_combat.js` | Live combat: pure recovery/awareness/geometry, reason-bearing action snapshots and mutations, and scene-owned pursuit/ranged/targeting hooks. The scene fragment shares Scene's physical map; presentation consumes Combat snapshots. |
| `src/creature_loot.js` | Creature resources, carrier eligibility and independent hostile purse and equipment rolls. Victories resolve loot once. Corpse collection and vendor confirmation each commit their own receipts. |
| `src/progression.js`, `src/sneaking.js`, `src/skill_crafting.js` | Resource and combat calculations, skill definitions, temporary concealment and profession rules. CharacterLevels owns current progression allocations. Loaded before game.js; CommonJS exports support focused regression tests. |
| `src/equipment_rules.js`, `src/equipment_screen.js`, `src/equipment_view.js` | Pure material/workmanship/magic generation, non-destructive item migration, quoted enchanting and shared rounded combat comparison; live item screens and material tinting over existing painted pixels. |
| `src/mounts.js`, `src/mount_view.js`, `src/artmount.js` | Ownership, riding context and speed rules, distance-driven painted horse poses with customized rider composition. Scene retains swept movement/collision authority. |
| `src/painted_identity.js`, `src/artfittedidentities.js`, `src/painted_two_body.js` | Six fitted identities registered to the two body templates. Saved hairstyle and skin keys resolve to the appropriate painted layers. The same profile has separate doll and gameplay registrations. |
| `src/paper_hand.js`, `src/artpaperhand.js`, `src/painted_gear.js` | The frontal equipped arm resolves the actual primary item ID, body, outfit, hand, pivot and glove. Directional actions use their own sockets. [Character fit lookup](../character-assets/README.md#which-fit-to-use) |
| `src/deletion_rules.js` | Two-stage target-bound deletion tickets. Character UID permits a backup of the same target without invalidating verification. |
| `src/adventurers.js`, `src/scene_adventurers.js` | Versioned regional roster and economy, physical route and combat adapter, active-world offscreen simulation. |
| `src/reid_lessons.js`, `src/field_journal.js`, `src/outdoor_ecology.js` | The outdoor update adds character-owned lesson progress, rod equipment and personal discovery evidence to the current v10 world. Book entitlement stays in the household’s farm record. Prior catches retain their counts and unknown locations. |
| `src/personal_boats.js`, `src/boat_routes.js`, `src/scene_personal_boats.js` | Each character owns its fleet and occupied hull in its world. Persistent boat IDs connect water positions to chart markers. Shared water and shore queries govern landing, reboarding and fishing. |
| `src/boat_cargo.js` | Tracks hold mass in integer milligrams per character, world and hull ID. Keep a caught fish in the single fishing stock record and store its containing boat as a location. Other physical payloads live in that hull's hold. Cargo planning is read-only and mutations run inside the game's existing fishing save transaction. |
| `src/character_worlds.js`, `src/progression_reset.js`, `src/progression_snapshots.js` | Normalize three households, validate the progression save format and reconcile versioned snapshots across device and optional account storage. |
| `src/character_levels.js`, `src/advancement_rewards.js`, `src/advancement_orders.js` | Character-level schedules, whole-point allocation and retraining, outcome rewards, advancement items and finite profession orders. |
| `src/profession_curriculum.js`, `src/learning_history.js` | Construct and grade professional SQL tasks and retain household evidence by actor, concept and activity. |
| `src/movement.js`, `src/actor_rig.js` | Swept continuous manual motion over tile collision; immutable-source skull calibration, canonical walking heads in running frames, restored contact/flight offsets and distance-paced gait. |
| `src/terrain_edges.js`, `src/service_places.js`, `src/scene_services.js`, `src/scene_living.js` | Cached source-over material feathering and worn terrain edging, common sign/map symbol catalogue, visited services, fitted entrance decoration, purposeful generic residents and visible-only ambience. |
| `src/npc_appearance.js`, `src/character_profiles.js` | Stable named palettes, weighted town skin and hair choices, wardrobe recipes and authored builds and heights. Named identities keep their appearance across scenes. |
| `src/painted_two_body.js`, `src/painted_gaits.js`, `src/painted_character_view.js` | Registered painted movement and paper-doll bodies for all human builds, action rig finishes sampled from the same wardrobe, physical cadence and semantic equipment and dye composition. [Character rollout](../plans/2026-11-28-painted-character-rollout.md) |
| `src/backstab.js` | Pure covert rear-angle/readiness/multiplier rules; its legacy WeakMap remains for non-live consumers. Live wounds, player-query phase and enemy-attack phase belong to `entity.combat` with character UID ownership; full return/death/owner replacement resets them. Scene owns geometry, observation and paused tactical time; SQL preparation preserves actor facing/position. |
| `src/geography.js` | Pure deterministic mainland/island masks, regional anchors, city envelopes, mainland road links and ferry recommendations. |
| `src/world_atlas.js`, `src/world_expansion_save.js` | The 2,176 × 3,264 atlas supplies the surveyed settlements, rivers, roads and wildlife anchors. Revision 4 relocates stored surface positions and the fishing migration reads native water after generation. |
| `src/river_surface.js` | Compiles local wave blending, estuary silt and measured rapid crests from the final water grid. Publishes river class and downstream direction for boat navigation, separately from fishing habitat and bridge headroom. |
| `src/cartography.js`, `src/cartography_screen.js` | surface chart rules, compact exploration, entitlement/travel checks, map-shop/waypoint/Atlas screens and versioned save bridge. CartographyScreen receives game adapters; Scene receives plain mask/map/revision data. |
| `src/navigation.js`, `src/scene_cartography.js` | bounded actual-ground/ferry routing, masked map/minimap canvases, physical shops/signs, safe destination catalogue and installed household atlas. |
| `src/interiors.js`, `src/scene_venues.js` | regional frontages/civic premises and modular indoor floor plans, service staff placement, actual door animation, exact-footprint upper rooms and bounded indoor save references. |
| `src/scene_controls.js`, `src/water_depth.js` | Scene manual joystick/keyboard input and pure natural-shore shallow-water classification. Screen taps only interact nearby or explicitly choose a house plot. |
| `src/artcartography.js` | Generated CartographyArt rectangles for three new independently packed shop/sign/atlas/region sheets. |
| `src/world_progress.js` | In-place world revision 3 migration for all character slots, shared homes, surface corpses and dungeon return anchors. Floor-local dungeon data is unchanged. |
| `src/buildings.js`, `src/building_view.js`, `src/building_cache.js` | Pure blueprint compiler and canvas layer builder. Floor/roof masks, walls and real doors share one plan; rectangular, L and courtyard footprints are supported. Connected roof planes project a shared height field; roofLift anchors chimneys on the same slope. The reusable shaded door leaf is shared with venue animation. Generated building layers use a 32 MiB byte-budgeted LRU; views used by the current frame survive until drawing finishes, and evicted canvases release their backing surfaces. |
| `src/scene_world.js` | Scene IIFE fragment before scene_b: stamps modular structures, capital districts, working harbours, ferry landings and sea-only map paths; uses WorldArt through Scene’s loader. |
| `src/artworld.js` | Generated WorldArt rectangles and atlas file list, packed by arttools/world_art.py from recorded source hashes. |
| `src/world_services.js` | Pure ferry terminal/proximity validation and specialist stock definitions, loaded before game.js. |
| `src/regional_town_plans.js`, `src/regional_walks.js`, `src/scene_regional_grade.js`, `src/regional_save.js` | Surveyed parcels and street routes, measured public entrances and grades, and the one-time saved-position translation. |
| `src/scene_town_windows.js`, `src/scene_roof_weather.js` | Live aperture clipping and room views, plus climate-driven regional roof deposits. |
| `src/world.js` | `World`: the Ledger database, a fictional trading company. Schema (employees, customers, vendors, items, orders, order_lines, invoices, purchase_orders, po_lines, and more) and deterministic seed data. |
| `src/quests.js` | `Content`: every piece of static content. Regions, contracts (exercises), bounties, bosses, rumors, uniques, monsters, lairs, dungeons, rivals, recipes, pages and books, food, settlers, houses, paint, fish, folk and talk lines. It also runs under Node, which the tests use. |
| `src/dungeon_layouts.js`, `src/dungeons.js` | Three Bilge tile plans and the earlier room-footprint compiler. `Dungeons` owns the four-depth roster assignments, species ratings, stable spawn and reward identities and compiled travel. Both modules are deterministic. |
| `src/dungeon_diagonal_plans.js`, `src/scene_dungeon_diagonal.js`, `src/dungeon_expeditions.js` | Measured masks for 32 floors, connected named areas, paired openings, material and depth render, and expedition state. Optional SQL records remain isolated and read-only. |
| `src/native_creature_view.js`, `src/illustrated_creature_view.js` | Directional frame selection, ground registration and bounded motion-atlas decoding. [Creature Animation](../CREATURE_ANIMATION.md) owns pack and review practice. |
| `src/dungeon_progress.js`, `src/dungeon_play.js` | `DungeonProgress` owns pure save/reward/respawn rules; `DungeonPlay` owns dungeon interactions, combat profiles and travel through an explicit game adapter. |
| `src/scene_dungeon.js` | Scene part between `scene_a.js` and `scene_b.js` inside the same IIFE: builds dungeon maps, spawns inhabitants, paints textures, opens passages and maintains the explored minimap. |
| `src/artdungeon.js` | Generated `DungeonArt` atlas rectangles. Rebuild with `arttools/dungeon_art.py`; never edit coordinates by hand. |
| `src/engine.js` | `Engine`: runs SQL on a read-only copy plus a sandbox, grades a query against the answer (correct / close / partial / wrong, with row overlap), and detects which SQL techniques a query used. |
| `src/learning.js` | Shared concept catalog, SQL requirement metadata, authored question families and seeded variety, plus bounded household readiness. This browser IIFE and CommonJS module loads after the engine and content. `game.js` adapts it to Ledger lessons, safe dojo practice and ordinary queries. |
| `src/interaction_rules.js` | Continuous-coordinate interaction reach and obstruction rules. Scene supplies live positions, occupancy and authored fixture faces, and uses the result for targeting and action visibility. |
| `src/first_day.js` | First-day retail orders, six projection tasks, date and amount sorting, onboarding and objective tracking. Legacy views support earlier drafts. |
| `src/prologue.js`, `src/scene_ship.js`, `src/artship.js` | Optional saved boat-intro state, an isolated Scene fragment using normal actors/manual controls, and generated deck metadata. See the boat-intro implementation below. |
| `src/companion.js` | Bounded pure cardinal routing for Tamsin. Scene owns movement; game callbacks control when following and speech are appropriate. |
| `src/ilva_story.js`, `src/ilva_text.js` | Earlier narrative data and continuity support. For current campaign ownership see [Pilgrimage integration](../01_ARCHITECTURE.md#pilgrimage-integration). The first module owns character-specific progress and eligibility. The second owns protected story presentation. The normal quest and lesson inputs advance receipts. The regional story browser check verifies both routes without capturing endgame content. |
| `src/dojo.js` | `Dojo`: dojo masters, students, travellers, Sorrel Ashby, prizes, lines. |
| `src/sqled.js` | `SqlEd`: the SQL editor, syntax highlighting, and the custom phone keyboard helpers. |
| `src/artdata.js`, `artdojo.js`, `artbody.js`, `artkit.js` | Generated by the art packers: atlas coordinates and anchors. Never edit by hand. `artkit.js` (from `kit_pack.py`) holds the building-kit pieces in `art/kit/k1.webp`. |
| `src/scene_a.js` | Scene part 1: canvas setup, image loading, atlas cutting (`cut`), creature art (`artMob`, with per-creature scale `MSC`), fallback sprites. |
| `src/scene_b.js` | Scene part 2: world generation (`genWorld`), ground painting, props, mountains, towns, dojo halls (`genHall`), the hero paper doll (`dollSprite`, `recolor`, `dollFx`), movement, chase AI, respawn, corpses, the draw loop, fight effects. It exposes `Scene` and talks to the game only through the `host` (HOST) object. |
| `src/scene_towns.js` | Authored public courts, roads, entrances, venue parcels and settlement edges for all eight towns. Town coordinates are relative to the world anchors in Geography. |
| `src/exam_mastery.js`, `menu_ledger.js`, `exam_mb800.js`, `exam_mb820.js` | Casino study rules, area selection and Ledger review, with two bundled Microsoft Learn-referenced banks. Account-level exam history and quota use the v9 envelope, with a revisioned character mirror for recovery through older readers. The paying character stores its pending question and order. |
| `src/poker.js`, `capital_poker.js`, `casino.js` | Hold’em rules and opponents, the Capital Open field and account save, the Crooked Wheel and the Count. |
| `src/effects.js` | `Effects`: presentation definitions for the eight spell Circles, rare-page emphasis, species calls, injury and defeat families, distant wildlife by time and region, and bounded canvas cast/projectile/impact drawings. Loaded before the scene and audio; changes no combat rules. |
| `src/audio.js` | `Sound`: 56 music tracks and cues (one-shot locations, calendar variants and session-local visit history) and 294 PCM effects including three water loops. Selected one-shot effects support synthesis as a fallback. `MUSIC`/`SAMPLES` mirror tracked catalogs; source and footstep-mix policy are in 03_ART_STYLE.md. Title/combat/dungeon/venue/location priority, five-second outdoor settling, 1.6-second crossfades, at most two concurrent music requests and two decoded music buffers. The scene warms nearby voices without queuing old events. The picker waits for an in-flight activating click before building the world. Effects use a 24-entry/4 MiB LRU, two requests, a 16-item queue and 12 sample voices; completed cold loads never replay old events. Mute, zero volume and hidden tabs stop effects voices and cancel effect loads. Context changes stop ambient samples. The town crowd loop fades with nearby people and on town exit. The outdoor mixer uses the nearest water without solid ice of each type within nine tiles. It normalizes overlapping levels and fades a loop before retiring it. Check for fresh position updates after an asynchronous load. Keep passing riders on a separate contact timer so they cannot suppress the player’s next hoofbeat. The two buses feed a shared compressor and each has a device-local switch and integer percentage in `brasswake.sound`. Existing switch-only records take the default percentages. |
| `src/game.js` | Everything else, about 280 KB. `soundUp()` wires `Sound` in: the music source, query-grade cues, actual weapon/spell selection for `Scene.FX.swing`, successful currency-action cues, and clicks on `.btn`. Scene emits presentation cues through `HOST.sound`; it never reads game state. Spell and arrow hits attach to a pending projectile and present on arrival (0.26 s); scene transitions clear pending effects. Positive healing numbers never use damage flashes or repeat the healing cue.<ul><li>state `S` and the account `A`, save and cloud sync</li><li>combat, skills, items, the economy</li><li>the guided first day (`GD`), dojo tournaments and duels (`DU`), fishing</li><li>houses, banks, appearance, all sheets and menus</li><li>the action table `ACT`, interaction handlers `SH`, and `HOST` for the scene</li></ul> |
| `src/style.css`, `shell.html` | Styles (a painted-UI skin at the end) and the page shell. |
| qa/ | Node rules, browser journeys, recovery checks and package verification. |

| `STYLE.md` | Writing rules (= `docs/04_WRITING_STYLE.md`). |
| `PLAN_LIVING_WORLD.md` | Pass-by-pass engineering notes. |
| `docs/` | Master context documents and project memory, maintained in this repository. |

Art tools live in repo-root `arttools/`, including `build_art.py`, `slice.py`, the packers, `verify_art.py`, contact-sheet tools and stand-in generators. Music tools, editable original MIDI scores and the measured soundtrack catalog are in `arttools/music/`; the art rebuild does not run them. The audio preparers verify the recorded water, door and hoof sources separately from the generated effects and music. See the [reproduction steps](../../../arttools/music/README.md) for source hashes and packed metadata. The older Stable Audio preparer is historical. The Suno restoration helper recovers existing Git source bytes and exact historical prepared loops; historical MIDI tools remain available for archival authoring. Audio source and asset regressions run in the release gate. See 03_ART_STYLE.md for inputs and generation rules.
