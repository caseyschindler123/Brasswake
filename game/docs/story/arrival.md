# Arrival and earlier saves

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#arrival-and-first-lessons) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

Bind each conversation to the saved step. Resuming an older crossing must leave rewards and earlier acknowledgements intact. New arrivals continue to [Odalys and the tournament](dojos.md).

**Code**  [prologue.js](../../src/story/prologue.js) · [scene_ship.js](../../src/scene_ship.js) · [first_day.js](../../src/story/first_day.js) · [harbour_walk.js](../../src/story/harbour_walk.js) · [pilgrimage_campaign.js](../../src/pilgrimage_campaign.js)

**Checks**  [arrival.cjs](../../qa/journey/arrival.cjs) · [walk-ashore.cjs](../../qa/journey/walk-ashore.cjs) · [dialogue.cjs](../../qa/journey/dialogue.cjs) · [pilgrimage.test.cjs](../../qa/rules/pilgrimage.test.cjs)

## Boat intro

A new main character starts aboard the Marigold after [character creation](../systems/characters.md). Tamsin hears the name you chose. A saved arrival still awaiting a name offers a text field. New arrivals come from Sunspire. Returning characters keep their established homeland.

Follow [Opening conversations and lesson notes](../story/arrival.md#opening-conversations-and-lesson-notes) for the deck tour and orders exercise. The minimap opens Tamsin’s coastal sketch. Reduced motion gives highlighted controls a steady outline. Cross the gangplank to meet Tamsin on the pier and head to Odalys at the monastery. **Skip the crossing** goes straight to land once the dock is ready. If loading fails, the last ship checkpoint remains available. Earlier saves can still resume the [cargo lesson](../story/arrival.md).

Tamsin stays on the Marigold’s deck while you talk about the sleeve and try to pull the rope tight. You can still choose **Pull the rope tight** and practice the query on the ship.

### Walking ashore with Tamsin

Tamsin checks each crossing against the player's walking rules. On the way to the infirmary, follow her around the foot of the bridge stairs.

**Planned for integration.** On the pier, choose the walk or go straight to Odalys. Skipping the crossing takes you straight to land. Visiting Odalys early ends the walk. Tamsin returns to the ship before the lesson.

Follow Tamsin past the fish and tackle sellers, Carpenter and tools, Bookseller and bank to the Harbour Workshop. She waits if you fall behind. Talk to her to resume after pausing or to leave the walk. The remaining stops are the Provisioner, Infirmary, Stables, Jeweler and monastery.

At the anvil, Tamsin passes on Edda’s kindness with a single gift covering the Armorer’s price. Visit the Armorer on the right. In **Buy**, inspect the leather gloves, confirm the purchase, close the shop and open **Bag**. Tap the purchased pair twice, then **Equip**. Tamsin shows the defense change. Existing suitable gloves avoid a duplicate gift. The Tallyport Armorer stays available during this stop. The first monastery exercise has its own reward.

### Opening conversations and lesson notes

In the writing revision, a new arrival gives their name and homeland aboard the Marigold. Tamsin recognizes the player’s class and hears when they left home. The next conversation introduces Edda’s name before the player asks about it. Open Map, Bag, Character and Ledger in turn. Loading a save during a conversation brings back the ship and the current line. The crossing can still be skipped.

Closing the requested menu takes you straight to Tamsin’s next line. You can look in a different menu without losing your place. If you reload after opening a menu but before closing it, you can use **Continue** to finish that step.

In the SQL dialogue, Tamsin uses SQL to tighten a rope. A player who skips the crossing first hears about the magical language from Odalys. Both routes use the same practice data. The teachers can explain how to control a push and what each part of the query does. Nobody knows why the magic works.

Tamsin shows the four practice orders before asking for the first order number. She shows `SELECT order_id FROM orders` before the player uses **Run query**. In the monastery Odalys demonstrates selecting order numbers, asks which order has the highest total and has the player select the dates. You identify order 104, choose `order_date` and write the dates query. The first success shows the dates and pays 25 gold once. The next scene is a story event, separate from grading. A player arriving without the deck lesson gets the introductory explanation.

On a 390-pixel phone, all four practice columns fit across the screen. **Scroll for more** appears while there is more lesson content below. Each regional Circle exercise has expandable **Lesson notes** with the teachers’ explanations and SQL examples. Reading a note leaves the current draft, result and progress alone. The editor’s **Show example** action still opens the example for the assigned query.

In the writing update, the ship hands off to the campaign after the player gives their name and homeland. On the marked deck lines, `PilgrimageCampaign.view` reads the practice orders and example from the same lesson the player will run. Only the lesson action starts the editor. If a conversation opens over a newly loaded ship or pier, finish the entry fade before pausing the world. Leave the loading screen in place while scene assets are pending. Keep saved scene IDs, choice keys, cursors and lesson actions stable. The two noticeboard copies have their own text so the journal can reopen either saved entry without changing the original record.

During the deck tour, a successful visit to the requested menu records a temporary return for the current session, character, world, saved position and revision. Closing the menu consumes that return once. Recheck the current step before using the existing ship transaction. Opening another menu alone, invalidating the session or restoring an old list of visited tools cannot advance the conversation. Preserve an explicit way to continue an interrupted visit.

`src/story/prologue.js` owns the pure optional v1 arrival checkpoint, identity choices and legal deck cells. Characters without an active arrival checkpoint enter ashore. `src/scene_ship.js` is a Scene IIFE fragment after manual controls and before scene_b. It draws the hull, deck, raised timber sides and gangplank against the tile footprint that governs movement. Hull sections sort alongside actors in the town projection, and the shared top cap registers the rescue rope. The docked hull has a single opening at the gangplank. Ship positions stay separate from surface and dungeon progress. The built-in rescue animates the selected avatar. Dialogue checkpoints, deck movement and arrival resume after reload or character switching. The previous overhead painting remains in the art archive. The name entered during creation is stored in the existing character name field and the arrival checkpoint records it as supplied. This preserves the name-entry prompt for older checkpoints still waiting for a name. Landfall keeps the last ship checkpoint throughout preparation and saves the completed prologue, dock position, and guided or skipped progress together. Browser scenarios cover saved arrivals, checkpoint reloads and the guided day. The [previous arrival release record](../RELEASE_HISTORY.md#diagonal-world-and-character-entry) documents the earlier entry flow.

**Current crossing.** [Pilgrimage integration](../story/pilgrimage.md) owns conversation progress and the deck orders lesson. [The ship adapter](../../src/game.js) rechecks the M-03 tool before advancing and commits the M-04 landing action before leaving the ship. The Character menu remains available during rescue. New arrivals use Sunspire. Read existing origins and pending name entries from the saved checkpoint.

**Earlier checkpoints.** Preserve the separate cargo editor, its draft and result, and the acknowledgement that unlocks arrival. An endpoint save resumes one step short of the gangplank exit. See [earlier first-day routes](../story/arrival.md#earlier-first-day-routes) for the guide and reward receipts.

## Automatic first-day conversations

For a new character, follow [Opening conversations and lesson notes](../story/arrival.md#opening-conversations-and-lesson-notes). After the crossing, meet Odalys at the monastery. If you decide to wait, return to Odalys and choose **Discuss the invitation**.

### Earlier first-day routes

After Odalys’s lesson, Tamsin offers to lead you to the gulls from the monastery. You can also explore and find her at the pier later. The Pilgrimage progresses independently of these optional lessons. Earlier saves keep their recorded checkpoints.

The existing prologue phase and first-day facts identify eligible conversations. A conversation stays pending across a save or interrupted presentation until its reply or completion is committed. Deliver after the prerequisite at the first controllable moment for the owning character. Reconcile after landing, scene restore, returning to the world, closing an activity and visibility recovery. Defer while a scene transition, lesson, menu, pursuit, battle, defeat or dialogue owns input. Closing an interrupted line, changing character or leaving the page does not acknowledge it. On skip or committed stage change, discard obsolete dialogue. Manual talk can repeat available guidance without paying a second reward.

| Conversation | Prerequisite and delivery | Acknowledgement |
| --- | --- | --- |
| Rescue, identity, home, recognition and voyage | Saved ship phase. The introductory panel opens at that phase. | Existing reply advances only from its matching phase. |
| Deck greeting | Three recorded movement steps on deck. Tamsin starts the talk when the scene is ready. | Existing `spoke` advance, followed by the saved feeling reply and rest action. |
| Chart, bag, skills and Ledger | Present the line for the saved phase. Opening the corresponding tool enables Continue. | Existing tool receipt plus Continue. |
| Cargo and arrival | Cargo opens its existing lesson. The accepted cargo acknowledgement exposes the gangplank. | Correct cargo receipt and existing acknowledgement, then actual landing. |
| Odalys and the gull hunt | The monastery offer leads to three Harbor Gulls at the crate. | Follow Tamsin, select a gull by name and choose Attack. Combat and loot use the ordinary controls. |
| Gull reward and equipment | Three distinct qualifying gull lives unlock the gift. Issuing it unlocks the Bag instruction or the existing unavailable-gift recovery. | The existing gift ID guards the award. Equip the exact gift or use the recovery response when it is absent. |
| Reid introduction | Equipping the gift unlocks the invitation. A saved resale checkpoint resumes here. | Keep the blessed starter. Follow Tamsin to the town square and talk to Reid. |
| Vault invitation and farewell | Any one of Reid’s lessons unlocks the invitation and goodbye. | Both farewell replies award one Hint Key and reveal the entrance. Only **Track the first seal** pins the Floor 1 task. **Goodbye, Tamsin** leaves any other choice intact. The practice cellar and official draw are optional for this farewell. |
| Earlier saves on the numbered guide | Retain authored walk, run, dock, dojo, fight, loot, equipment, training, bank, tower, fishing, vault and road gates. A completed road approach can leave a pending farewell even though the numbered guide is complete. | Record completion of the matching line with its existing progression action. Record the terminal Hint Key and farewell eligibility together, then clear only the pending line on acknowledgement. Previously completed saves stay complete. |

**Released 12 December 2026 UTC.** Saved prerequisites and stable dialogue identities govern automatic delivery. Guide progress, rewards and legacy checkpoint recovery use their existing records. [Verified release](../RELEASE_HISTORY.md#shared-menus-sql-learning-and-field-play)

- **Guided first day.** The arrow points to the quay. A correct unaided query covers five basic attacks, including the first. The **Next SQL** counter shows how many are left. On a new gull select Attack again to spend the remainder. This practice does not score household mastery. Close or empty the satchel before collecting Tamsin’s weapon and bread. One activity with Reid is enough for Tamsin’s farewell. The others remain available.

**Guided-play state.** The character’s optional `firstDay` record tracks its current task, gull count and conversation receipts, the original weapon’s identity and any paused stage. A creature life records its own guided victory. The existing gift ID records issuance even after a weapon leaves the Bag. On loading an early guide save, the new task begins before the first wild victory. Historic late stages continue on their original numeric guide and terminal saves stay closed. The account and character envelope versions are unchanged. The selected task preview is restored synchronously when live combat retires, before scene movement unlocks. This keeps the landscape joystick in its final position for the next press and drag. Native canvas taps on painted human bodies resolve through the reachable contact selector before nearby fixture distances. A named fixture control retains its explicit target before nearby-person selection. When Chromium redirects a canvas touch to a nearby contact button, the original pointer-down pixel and coordinates preserve the canvas target. Overlapping people use the contact chooser, and explicit sign labels remain usable.

## Reid’s outdoor lessons

The [older first-day route](../story/arrival.md#earlier-first-day-routes) introduces Reid Wagner at the Tallyport nursery. Reid gives the free starter Tackle Box, pole and lures when the player chooses fishing, even after skipping the guide. He checks for banked equipment and missing tackle before leaving for the pier. Foraging and watering share the Field Satchel. Taming supplies the Tamer’s Kit. Alchemy supplies the Alchemist’s Case and Artisan’s Toolbox together. The first grant explains which tools or supplies can still be lost. Prior grants are respected, and the workshop lends tools at the bench. Reid offers five lessons in any order. Gather wild oats beyond the Haverly gate, equip a pole in the Tackle Box and cast from the pier, water the teaching row, brew a Healing Draught at the Harbour Workshop and earn the Dock Cat’s trust on the quay. Reid runs to keep up. At the pier he points out green water. The marker waits at the center for Set the hook. One tap lands a Harbor Sprat even at zero skill or with ordinary casts exhausted. Only a confirmed landing completes this lesson. The cat exercise uses practice food and needs neither a stall nor a purchased book. Unfinished lessons remain available. After all five, say farewell to Reid. He leaves town for that character and may turn up in remote places with rare knowledge. The earlier four-lesson route describes the preceding design.

- Reid leads the player to the fenced teaching garden for the Water lesson. Use the garden beds for the same farming action taught in the lesson. Chandler’s house occupies a dry parcel with a street approach.
- 2026-12-12. Casey requested the query, Ledger and garden changes during the world expansion.

## Decision log

- 2027-01-01. Planned for integration. Follow live shop and Bag actions through a required purchase within the optional tour. Begin the optional hunt at the monastery and lead to Reid in the square. Retire further sale instructions.

- 2026-12-31. Introduce the five blessed profession kits through Reid’s lessons. Inspect existing kits before granting tools or setting an escort destination.

- 2026-12-28. Use **How do tournaments work?** to ask Odalys about entry days and the three fights. The invitation remains a separate choice.

- 2026-12-28. Tamsin checks each crossing against the player's walking rules. A clear destination beyond a stair rail still needs a legal approach.

- 2026-12-27. Separate the optional Tallyport walk and glove purchase from the earlier hunt. Preserve the landing question and the direct route to Odalys.

- 2026-12-27. Keep the earlier first-day table for old saves and identify where the current route diverges. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
