# Menus, input and navigation

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#menus-and-input) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

A page owns its draft and return route. The activity checks ownership and costs again on submission so switching views cannot act on a different item or character. See [inventory](inventory.md), [SQL mastery](sql-mastery.md) and [combat](combat.md) for activity rules.

**Code**  [menu_manifest.js](../../src/interface/menu_manifest.js) · [menu_registry.js](../../src/interface/menu_registry.js) · [menu_navigation.js](../../src/interface/menu_navigation.js) · [menu_input.js](../../src/interface/menu_input.js) · [menu_components.js](../../src/interface/menu_components.js)

**Checks**  [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs) · [controls.cjs](../../qa/journey/controls.cjs) · [arrival.cjs](../../qa/journey/arrival.cjs)

## Universal menus and navigation

The menu project gives activities shared controls while keeping their own layouts.

- Open **Bag** for inventory and equipment. **Character** holds Attributes, Skills, SQL and Ledger. Under SQL, choose [household progress](sql-mastery.md#evidence-and-benefits), lessons with guided practice and submission history, daily drills, free practice with table reference or exams. Ledger collects quests, writings, discoveries and observed monster reactions. **Quests** opens the active and completed task lists directly, even if nothing is tracked. The opening voyage keeps its guided Ledger route.
- Back returns to the caller with its selected item, scroll position and work intact. Close normally dismisses the menu stack when safe. In the Bag’s item window, the top-right X closes just the details. Confirmations, active encounters and unsaved work retain their guards. The compact header and centered red seal keep the same touch targets in both orientations.

## Landscape play and character menus

The play surface centers the character during free movement. The joystick sits on the left and actions and their customizable slots sit on the right. In landscape, the three menu shortcuts sit beside or below the actions. The world camera starts at 115%. Under Settings, Character visibility, choose a starting zoom from 115% to 200%. Older lower values open at 115%. Pinching or using the trackpad stays within those limits and leaves the saved setting unchanged. The menus and controls keep their size. Tap the minimap to open the map. People and creatures are passable to the player. Walls, fixtures and locked encounter doors block movement. In open water, depth and footing determine whether you wade or swim.

**Inspecting a shop.** Tap a street emblem to see its [painted sign](../ARTWORK.md#shop-signs). The board gives the business, its local name when known and the services offered. A second tap anywhere on the board closes it. Escape and the accessible Close control follow the same path. Walk inside to transact. Zoom in on the map for shop pins and staff lists.

**Character details.** Tap a skill or attribute to see the rank and cap. A weapon skill shows current equipment. Expand a technique to see its requirements and cost. A rank that changes health, stamina, mana, power or defence shows its effect. Use the minus and plus controls to change the proposal one point at a time. The pair appears when a change or undo is possible. Retraining reverses the direction of spending. Review and confirm the draft on the existing Character page.

Startup shows a full-screen loading cover while the shell prepares the title. Title music loads in the background. The picker puts world choices above their roster and shows local saves before Ledger and regional art finish. World selection starts a quiet preparation strip. Character entry shows a full-screen progress bar and returns to the roster with Try again if scene preparation fails. Later regions load on approach. The picker also offers manual save, backup, restore and offline download.

Under Settings, Character visibility, **Door and stair guides** starts on. Green lines brighten as you approach an entrance. Inside a [walk-in building](../TOWN_DESIGN.md), lines mark exits and openings on the current floor. A green chevron at a stair landing points along the steps and disappears during the climb. The switch affects only the guides. The device remembers it alongside the camera settings.

Selecting a character or pressing **Begin** starts [enabled destination sounds](audio.md#entering-play) under the loading cover. If the browser requires another gesture, use **Tap to enter** there or press Enter on the focused button. Missing recordings and failed starts retry automatically. **Retry** tries immediately. When entering from the roster, **Back to characters** cancels the wait. A persistent drawing failure pauses play and offers **Resume** on the same cover. The game checks the display again before returning control.

On browsers without Web Audio, entry stays blocked while sound is required. The roster offers **Sound settings** on these browsers. It opens the Sound section of Settings. Turn off Music and Effects to enter in silence. The game keeps the chosen levels.

Tap an outlined creature nameplate to select it. A neutral name is white, a hostile name warm, a boss name violet and the selected target gold. The action rail shows when moves can be used. Pressing the equipped Attack or Spark runs toward the selected creature when positioning is the only missing condition. Once in range, a required query opens automatically. Manual movement cancels the approach. Area music continues through ordinary fights. Active boss fights use the boss theme.

Battle SQL fills the viewport. The question spans the top, Commands and Tables open from the left, the editor sits on the right and shortcuts stay below. Open the reference for SQL explanations and examples on unrelated tables. Reading it leaves readiness credit intact. Each activity sets the cost of any guided help. See [Query workspace](#query-workspace).

The Bag shows the paper doll, worn slots, item icons, supply counts and gold. Tap a carried item to preview it. Tap it again for [details and available actions](inventory.md). Character keeps development and statistics within reach from Attributes. Skills groups skill investments separately from monastery training. A usable skill such as Hide has a matching quickbar icon. A discipline such as Magery is a rank.

### Personal fleet

In **Character → Attributes**, Bag and Boats sit together when the player has no staged changes. Boats lists the current character’s purchases in this world. Choose a hull to see its waters and load, read the hold from anywhere, launch at a suitable dry edge or switch in calm water. A blocked launch explains why and suggests the closest checked bank among nearby edges and known seller slips when one fits. Chartered skiffs keep their original boarding controls and return terms.

The [seller and fleet](../../src/menu_activity_boats.js) share the existing merchant and inventory pages. Compare the painting, name and price in the seller’s list. Purchases run from the canoe to the offshore boat in ascending price order. Tap the boat to compare ten types of water, handling warning, base speed in tiles per second, hold capacity and cost. A green check means safe, including mild chop. A yellow exclamation gives 24 seconds to capsize from stable. A red cross gives six seconds. Both allow entry and share a two-second grace period. A gray dash means the hull cannot enter. Local depth, ice, river width and current still matter. Show river speed separately on the riverboat. Only the detail page can buy the selected boat. Recheck the dock, berth and quoted funds when confirming. The canoe uses the small skiff’s approved directional paint and masks at a shorter length. Its price is 250 gold with a 25 kg allowance. It uses the normal hold. The skiff, fishing lugger, riverboat and offshore boat keep their original IDs, prices, capacities and cargo.

[Navigation](../../src/boat_routes.js) checks water clearance, ice, traffic, turning room and a reversible way out. Canoes can paddle calm water wherever the hull fits. This includes stream end pools and quiet reaches in a gorge. The seller’s green check for a gorge pool describes the water inside it. Rapids on the approach remain hazardous and fishing in the five gorge basins requires a riverboat. Check [current and exposure](../world/movement.md#water-and-boats) before setting off. On narrow streams, tight banks can refuse a launch. The player can still wade through them. A recent voyage keeps the original dry launch and adjoining fallback in the boat record through a switch. The chart marks the active boat and its launch. Landing stows a purchased boat and ends that trip. Older voyages without this record keep their existing controls until they land.

**Aboard.** The water type and stability bar sit above the two painted buttons in the upper right. The anchor stays depressed with **Raise anchor** while it holds the boat still. You cannot lower the anchor in rapids. Tap the leather satchel to open **Hold**. Land remains a separate button where the shore allows.

[Cargo](../../src/boat_cargo.js) stays in an owned boat when you land or capsize. Tap Hold on that bank or go through Character → Boats to inspect any vessel. Transfer eligible items aboard between casts, at the landing or at a boat seller. The hold uses weight for capacity. The bank layout shows your Bag and the open hold together. Drag within either container to arrange it, or drag across to transfer. The same item can move between the Bag and a hold without carrying the position from one container into the other. Remember normalized positions per character and container using stable lot IDs. Never persist menu commands or give empty space a slot limit. Ordinary supplies stack while individual fish, gear, charter lots and claims keep their own identities. Take just part of a stack using Quantity. A fish market can buy a catch directly from a stowed personal boat. Selling requires a seller. A switch moves all the original boat’s cargo into the destination hold once. Fishing transactions must finish first. The destination must have room for both loads. The [fleet checks](../../qa/rules/fleet.test.cjs) cover owner and world identity, revisions, pending catches, return clearance and recovery.

### Quickbar and abilities

Field shortcuts show their paintings without permanent names, slot numbers or cost labels. Green marks skills, blue marks abilities and brown marks items and equipment. The fixed controls use neutral trim. A Bag count badge shows supply quantities, including zero when depleted. Accessible names keep slot, action, stock and readiness information.

Tap to use a filled shortcut. On the locked field bar, hold a painting for 450 ms to read its name, effect, cost and current restrictions or odds where applicable. Releasing dismisses the card without using the shortcut. Movement cancels inspection. Opening a compatible menu hides the padlock and permits assignment and dragging.

Inside an owned home, **Furnish** uses the tracked task's place next to the minimap. The current task remains selected and returns on leaving. Quests still opens from the field. The furnishing list uses the same gear paintings as the Bag, keeping the room's own artwork references unchanged.

Keep Attack and Recover fixed. The other eight slots accept any mix of learned abilities, active skills, eligible items and weapons. Attack follows the active hand. Assigning a weapon reserves a shortcut. Using it equips that exact weapon, subject to the same level and recovery checks as the Bag. A spellbook assigned for casting takes the active hand when used.

- In the field, tap an empty slot to choose a category and entry. To change a filled slot, tap the closed silver padlock between the fixed controls and the eight slots. The gold open padlock and **Editing** label mean you can replace, move, swap or remove assignments. Tap the open padlock to lock the bar again. A character change, combat entry or one minute without an edit also closes field editing. Only a deliberate padlock toggle plays the corresponding lock or unlock sound.
- In landscape, Bag and Character use the same rail as the field. Assignment mode keeps field actions inert. Choose **Add to quickbar** and a destination, or drag a usable entry onto a slot. Moving an existing binding onto another swaps them. In portrait, drop directly on the bottom bar. The numbered picker also supports taps and keyboard input. The button press must still match the character, page, binding and edit state on release.
- Skill tomes open to the learned index with requirement ranks. Available filters by training and Show all includes undiscovered techniques in this skill. Open the details with a tap. Drag a learned icon to assign it. Swipe the label to scroll the book. Use the normal slot picker for actions before a character owns the book. The basic attack stays fixed.
- Snoop, Steal and Tame have individual icons on the Skills page. Select a target and use an assigned slot. Fishing and gathering still begin at their locations. Brace, Hide and Backstab also stay on assigned slots. Encounter-specific orders stay contextual.

The ability grid, details and quickbar use the same painting for each action. The [character projection](../../src/interface/menu_quickbar.js) maps each ID to a fixed cell on one of four five-by-five [sheets](../../art/ability-icons/). Preserve the approved cells when sorting or changing slots. Register artwork in the [packed manifest](../../../arttools/packed_manifest.json). The radial shade clears from the center line toward every corner of a recovering button. It reads the combat controller's shared ability clock when active and the individual recovery otherwise. Reduced motion keeps a steady tint. The lock occupies its own row in landscape and a column in portrait.

[Layout](../../src/interface/menu_quickbar.css) · [Binding rules](../../src/player/quickbar.js) · [References and migration](saves.md#supported-formats) · [Rules checks](../../qa/rules/quickbar.test.cjs) · [Touch and reload checks](../../qa/journey/quickbar.cjs)

### Phone layout and touch alignment

Birdwatching uses the same touch handling as the Bag capacity panel. A single tap on Listen plays the recorded call once. Replay a missing click only for the same connected button on the active bird page. A swipe, a covered page or a second release cannot replay it.

Tap **Explain** on a missed poker read to compare the submitted query and the solution. This uses the same touch handling as the Attack review. The comparison closes with **Back to table**.

**Fishing review.** A completed cast reuses the combat feedback page and the post-action query comparison with power disabled. The cast's result timer cannot close an open review. Practice and waiting-catch pages use the same **Explain** touch control. A review never submits another answer. See [fishing](fishing.md).

Phone play supports portrait and landscape touch input, with 844×390 as the standard landscape test viewport. The installed game follows device orientation. The phone play surface uses document coordinates and resets a displaced page origin after the keyboard closes or the browser resumes. Long content scrolls in its own panel. The world camera centers the player in free exploration. World dialogue uses a consistent bottom panel. The camera stays centered while the player reads. The live battle SQL workspace fills the screen and pauses the encounter while the player edits.

Touch alignment can fail while the game window still looks correctly placed. After rotation, browser chrome changes, a keyboard dismissal or a return from the background, the joystick, world targets and map must respond at their displayed positions without reopening the game. Preserve the SQL draft and caret while the native keyboard pans the page. The phone scenarios exercise displacement with and without rotation. The intermittent offset on physical iPhone hardware remains unverified. [December 1 release evidence](../RELEASE_HISTORY.md#fixed-conversations-selected-steal-touch-recovery-and-dungeon-exteriors)

Editable action turns share the combat SQL layout. The active question owns the draft and grading. Its host owns the exit decision, including confirmation and any earlier commitments. Keep the confirmation above the editor. On a touch that ends without a native click, replay only a matching press and release on a direct button in that same active confirmation.

Opening the phone keyboard keeps the SQL editor and keyboard switch accessible. In phone landscape, the draft expands across the space used by commands and tables while the keyboard is visible. Run and the keyboard switch stay in reach. Close the keyboard to see the full question, references and symbol shortcuts. For a focused field in a sheet, the sheet uses the available height and scrolls the existing card to reveal the field.

**Phone HUD.** The canvas fills the landscape viewport. On phones with the cutout on the left, the action buttons sit farther right. Keep safe margins with a right or unknown cutout. Place the [Bag, Character and Quests shortcuts](../systems/menus.md#journal-task-tracking) above the actions in portrait and beside or below them in landscape. The action bar stays available in the Bag, Character and Quests menus. Add 24 CSS pixels above the installed iPhone portrait HUD. Keep the lower controls above the gesture area. The separate physical preview established the upper spacing. Production layout checks use emulation.

The phone shell uses a standalone manifest, viewport-fit, opaque status backing and safe-area padding. The offline inventory includes opaque 180px Apple touch icons and 192/512px manifest icons, including maskable versions. Physical iPhone Home Screen clarity remains unverified.

- **Query keyboard.** The [shared editor](../../src/menu_sql_workbench.js) offers `,` `*` `'` `+` `-` `=` `(` `)` directly. Tap a symbol to insert it at the caret or replace the selection. **Symbols** toggles additional operators and punctuation. Use the keyboard icon to type on the device. Computer keyboards work directly in the draft. The [Effects control](audio.md) governs key taps.

## Query workspace

The keyboard icon in [MenuSqlWorkbench](../../src/menu_sql_workbench.js) requests the device keyboard. If the caret is already in the draft with device typing off, save the selection and release that focus on finger down. Switch to text input and focus the draft during the original finger lift. A cancelled press leaves the selection in the draft with device typing off. The workbench owns this gesture in registered menus and standalone lessons. A later click must never toggle it again. Ignore cancelled touches, drags and inactive or read-only editors. Preserve the draft, selection and scroll when switching modes. Mouse and assistive activation still use click.

The [contract journey](../../qa/journey/index.cjs) checks focus during the touch, typing, selection and dismissal. After rotation it starts with a focused draft, cancels a press, then uses a real tap. A simulated 165 px visible height at 844 × 390 checks writing space and access to Run and the switch. The [poker journey](../../qa/journey/night.cjs) checks the same switch in a registered menu. For a physical iPhone check, place the caret in the draft first, tap the keyboard icon once, type with the visible keyboard, hide it, then repeat after rotating the phone. Verify the same draft, caret and working shortcuts. Emulated focus alone cannot establish whether the system keyboard appeared.

Action queries use the same writing area as Attack. Open the instructions to review the task, costs and risks. Scroll inside them for more. Choose Leave to exit foraging. If asked, choose Cancel to keep your draft or Leave to return. Leaving gives no reward and does not undo earlier actions.

The [Great Ledger](../systems/menus.md) opens on Progress. Choose Lessons to review examples. Quest links can open Lost tables directly. Sandbox shows examples and results with the editor closed. Choose **Write SQL** to type or **Hide editor** to return to reading. The draft, selection and latest result stay available when switching Ledger pages or rotating the device.

All SQL writing uses [MenuSqlWorkbench](../../src/menu_sql_workbench.js), including battle, fishing, crafting, field work, lessons, profession practice, minigames and the Sandbox. Pass the visible question as plain text, the source tables and commands, permitted help and callbacks for the draft, selection, submission and result. Each host keeps its clock, costs, permissions, grading and exit rules. Keep demonstrations read-only.

- Blue buttons in the question insert recognizable numbers, dates, quoted text and names. Values come from displayed wording. Plain words with uncertain meaning may still require typing. The reference panel also offers aliases entered with `AS` in the current draft.
- The [shortcut checks](../../qa/rules/workbench.test.cjs) cover spacing on both sides of selections, arithmetic, quotes, comments and compound comparisons. Backspace immediately after a tapped operator undoes its added spacing too. A paste leaves the submitted text intact.
- Where available, **Assist** previews its cost before use. Dots show the tier used. Tap an outlined field in the guided copy to select it. Gold shows the current selection. A completed column list can advance to the table. **Drafts** switches between copies without clearing the highest tier used.
- In **Tables**, open a table heading for its insert buttons and row preview. The buttons come first so the first row fits on a phone. For Northline tables, expand **Table details** below the buttons for the Business Central number, row description and key.
- Touching the draft places the caret. During a [free repair](combat.md), **Edit SQL** returns to the same draft. On a submitted query like `SELECT t * FROM orders t`, [feedback](../../qa/rules/sql.test.cjs) points to the star and explains the missing period. This check requires a matching table name or alias to avoid confusing an unfinished multiplication with a request for all columns. Notifications stay bounded and clear of SQL controls and resources.

- Battle, field and Practice queries open with the full instructions expanded. The chevron toggles those instructions while keeping the SQL draft, selection and Run control available.

### Journal task tracking

**Tracking controls.** Outside the guided start, each character chooses what to follow. In **Quests**, choose **Track** to put one task and its direction on the playfield. Entering a town or dungeon leaves the selection alone. Completing, losing or untracking a task leaves the preview empty until another choice. The translucent task preview aligns with the top of the minimap. Tournament dates use relative days here and calendar dates in the Journal. The geographic name appears under the minimap for ten seconds. Buildings and floors do not add location notices. Keep pursuit and danger cues independent. Single-line previews are 32 pixels tall with a 44-pixel tap area. The top bar has an unframed gray Settings gear. The clock immediately left of HP shows the time, local weather and season with two painted icons. Tap it to see season progress and the local forecast in the compact [Almanac](../world/calendar.md). The HP, Mana, Stamina and level labels sit above their meters. The gold bar shows XP earned this level against the amount needed to advance. It reads **MAX** at the current level cap. Tap it to open Character development. During exploration, Bag, Character and Quests sit at the lower right. In portrait, Bag, Character and Quests retain the action bar below the three shortcuts. You can tap Bag directly from the map. Each icon fills a single framed button. In portrait, they form a row above the actions so the top bar has room for all four meters. In landscape, they sit beside or below the actions according to the available height. The guided opening still names the highlighted button.

Tap the task preview to focus the selected row in the Journal. Choose **Track** to follow another task. The selection belongs to the character and persists through travel and reload. Check the competition board for the next eligible venue. The list separates accepted work from completed work. For tasks with counts, the completed step can display its checked count alongside the next instruction. A task arrow follows the selected destination or its entrance. The character keeps their separate map waypoint.

- Tap the tracked task to open its row in the Journal. **Untrack** clears the preview and leaves the task available in the Journal. A separately placed map waypoint continues to work.

- **Quests.** Active and Completed share the journal with Discoveries and a symbol-only tab. The maze appears faintly on the paper. The first owner’s scrawl stays at the bottom alongside the household’s earned markings.

**Task selection.** TaskTracking resolves an explicit character task ID against unfinished rows. Only an active guided start with no saved preference can supply a default first-day row. The Journal, task preview and direction use the same selection. Existing IDs and the explicit untrack value remain valid. The location appears briefly below the map. Keep building and floor labels off the field.

## Registered menus

**Bag and bank.** Open a carried profession kit from its Bag icon. Only equipment has slots. Drag goods anywhere in the open compartment. Items can overlap. Scroll at the edge to reach a long collection and choose **Organize** to spread the goods apart again. The weight bar shows the collection allowance, the contribution to the Bag and any excess. The collection has no slot counter. Shared recipes, bait and offerings can refer to stock in another kit. Use **Return to backpack** on packed supplies to carry them loose.

At the bank, the small portrait opens equipped items by slot. Open a kit to deposit a specific tool, catch or stack. **Whole kit** opens a separate confirmation that checks space for the kit and every contained stack. **‹ Bag** returns to the top level. The bank remembers its kit arrangements separately from the ones in the Bag. Opening a kit and selecting an item are navigation only.

Use the transfer picker to inspect an item, change quantity and review the projected load. **Unequip and deposit** and **Unassign and deposit** combine the changes in one save. Unavailable items explain the restriction. Keep quickbar references in place while the physical item is banked. A changed assignment, worn slot, count or kit manifest invalidates the old confirmation. See [inventory](inventory.md#bag-and-kits) for the custody rules.

**Retail shops.** Use [the shared stallkeeper](../guides/menus.md) for ordinary retail, including specialists, rural sellers and the Wayfarer. Keep the same counter when a seller changes stock or moves to another building. Show only supported sections in Buy, Sell, Services order. A single section opens directly. Keep Sell available to buyers even when the current bag contains nothing eligible.

Specialists handling other sellers’ goods offer **All**, **Shop Stock** and **Traded Goods** on Buy. The [source filter](economy.md#secondhand-counters) persists across an item review. A new visit starts with All. Each Bookseller lists all seven skill tomes at skill 45 for 500 gold apiece and offers a daily selection of regional research pages at 100 gold each. Gray covers indicate a rank, ownership or payment restriction. Open one to check terms. Ask the Bookseller for a field report under Services.

Use quantity controls for supplies. Inspect unique stock and compare gear through `shop.offer` from Buy. Review ordinary sales through `market.sale-review`. Catch and hide buyers keep their own settlement rules under Sell. Preserve service destinations, Back, Close, focus, prices and eligibility. Treatment, stabling and household trading retain their dedicated screens.

Verify the page behind the offer as well as the receipt. Enter through the actual NPC, inspect equipment, return to Buy and open Sell. At a mixed stall, select two hides and check all five dock controls. The final button reads Review with the accessible name Review sale. Confirm the named goods on the next page. Check portrait, landscape and desktop.

Sheets with choices use the available viewport height to decide whether the buttons need to scroll. Moving the buttons changes the sheet’s own height. Measuring that height again can move a different action under a player’s finger.

Game menus share a registry. Follow the [route checks](#route-coverage) when changing entry points and return paths.

- Declare each page and its owner in the menu manifest and registry. Route launchers through the navigation and input owners. The active entry owns the caller, selected section, focus identity and scroll state. Restore presentation only for the same valid session and destination. Discard stale actions on world, character and encounter changes.
- The shared shell and component renderer own the compact header, Back and Close, section selection, action sizing, focus handling, money display and disabled states. Use the inventory renderer for slots. Embedded editors, maps and activity boards keep their specialized input and drawing inside the shared frame.
- Domain hosts project live data and validate actions again before settlement. A row ID identifies the item or offer. Recheck ownership, quantities, currency, destination capacity and limits before changing state. A reopened view must reflect the committed result.
- Verify changes through actual player entry points in portrait, landscape and desktop. Preserve underlying gameplay assertions when changing browser locators. Account for every historic route and actor, review newly detected direct controls and prove removal of obsolete callers before retiring their test coverage.

## Route coverage

Check the [route manifest](../../src/interface/menu_manifest.js) alongside the SH interaction table in [game.js](../../src/game.js). Exercise first and repeat visits, direct reopen, eligibility changes and return guards.

## Named conversations

Painted named speakers use the shared brass frame in ship, story and repeat conversations. At 390 × 720 it measures 96 × 96 CSS pixels, at 844 × 390 it measures 80 × 80 and on desktop 128 × 128. The passage flows beneath the frame. Unavailable paintings leave no empty frame. Occupation-only counters, item previews, reports and the paper doll keep their own dimensions.

## Crash reports

Choose **Offline play → Copy crash report** at character selection or **Settings → Diagnostics → Copy crash report** during regular play. Recording starts automatically. After an interruption, reopen the same installation and copy the report before trying more launches. If clipboard access fails, select the report in the read-only text field and copy it manually. Copying leaves saves and offline downloads alone. The [local history](../01_ARCHITECTURE.md#local-crash-report) excludes character details and SQL.

## Crash testing

Choose **Crash testing** on the character screen. Use the same Home Screen icon throughout. No offline download is required. Leave the app visible, in one orientation. A temporary hero runs automatically. **Stop** ends a test. After a restart, return to this screen and choose **Continue**. A backgrounded run repeats. A possible interruption during movement advances to the next comparison. An unfinished load retries the same case. If the build changes, copy the old results before starting over.

**Start automatic testing** runs A for three minutes and repeats it once after a clean finish. Two clean runs stop the sequence with an inconclusive result. Choose **Run comparisons anyway** to continue, or wait for another reproduction. Each comparison also lasts three minutes plus loading. A–G use the same town and stadium circuit at 123% zoom. These switches affect only the test hero's session.

| Test | Workload |
| --- | --- |
| A | Normal field rendering and ambient simulation |
| B | Building footprints in place of detailed architecture and stadium art |
| C | Suppress ambient human sprites and associated warmup |
| D | Hold ambient NPC updates while keeping the artwork |
| E | Reduce building cache budgets |
| F | Use temporary terrain drawing without keeping chunks |
| G | Combine B through F |

**Performance tests** runs H–O for one minute each. H stands still in town, I runs tight circles outside the arena, J circles the stadium and K follows the town streets. L crosses wilderness, M approaches mountains, N and O use the longer mixed circuit at 115% and 200% zoom. The individual test picker can repeat any one case. Starting a new suite or individual test replaces the previous report.

The mixed circuit and J share the stadium turn. At (1033, 2063) the runner turns south one tile before the solid ridge, then follows the road east. A clear lap takes 282 steps on the mixed circuit or 110 on J. Pedestrian detours can add steps. The runner retries blocked paths and reports a route error after more than 12 seconds without progress in the foreground. Player collision rules still apply.

**Copy results** keeps the full report private until you share it. Select the text manually if the clipboard is unavailable. **Share publicly on GitHub** offers an optional summary of build, screen size, scenario results and counters. Opening the draft sends those values to GitHub. Submitting the issue publishes it under your GitHub account. The draft may omit older attempts for length. No save, player name, location history or private notes are included.

### Compare interiors

Choose **Compare interiors** for five two-minute walks on the same Tallyport route at 123% zoom. Allow extra time for loading. With earlier results, open **Start over** first. A new comparison replaces the earlier report and reverses the previous order. One copy or optional GitHub draft covers the sequence. **Continue** preserves the order after an interruption.

| Test | What changes on the street |
| --- | --- |
| P | Earlier full room previews and earlier character loading |
| S | Crop each preview while keeping earlier character loading |
| R | Current game with cropped views and updated character loading |
| T | Same as R with indoor figures omitted from openings |
| Q | Same as T with the lit or shaded backing in place of room details |

The first order is P, S, R, T, Q. Pick any one from **Performance tests** to isolate a case. These switches never apply to a personal save. In the draft, auto means the previous walk started this one. The final columns show the [last interval](../01_ARCHITECTURE.md#interior-comparison-and-last-interval), including repeated character images, building work and canvas requests.

## Tutorial controls

[The focus controller](../../src/interface/tutorial_focus.js) projects one step from game state. It attaches an outline to the live control or positions a marker over the projected world contact. Reduced motion keeps a steady outline. Each cue can identify allowed actions, a pause callback and an instruction. A target change clears the former marks and input restrictions. A missing target never traps input. The guard checks buttons before menu dispatch and leaves editing, settings and exits available. Rewards, destinations and saved progress belong to the gameplay owners. The marker follows movement only during an active world step.

A first skill tome purchase guides the player from Bag through Show all and the ability detail. A known ability can be assigned to the quickbar. An unknown ability explains how to use a matching scroll. End dismisses the coaching.

## Lesson presentation

Use the Ledger reader and the monastery lesson page for teaching. Keep the question and worked SQL beside the explanation on wide screens. Stack them in reading order on narrow screens. Keep the existing editor separate from the lesson layout. The result disclosure belongs to the current reader and must work with keyboard, mouse and touch.

### Lesson controls

Choose **Character → SQL → Lessons and guided practice** or visit the monastery. A concept opens its Quick Reference with an example, source rows, a prediction and two results the player can reveal. **Guided Lesson** opens the Learn surface. **Resume Lesson** restores an unfinished example for this character. Use Back, Restart or the close seal to reread or pause. **Run Example** reveals the result without submitting an answer.

At the matching monastery, **Practice** can open a fresh question early. On the last page, choose **Begin Practice** or **Finish for Now**. Both final choices complete the introduction. Away from the monastery, choose **Finish for Now** or **Finish & Track Monastery**. Tracking uses the named student’s existing Journal task. Keep a pending editor draft with its activity.

Keep disclosures inside their reader. Only open a teaching database for a source or result. Close it after the read, including on error. The current guided visit can reuse those rendered tables. No example runs on animation frames.

## Decision log

- 2027-01-02. Show the canoe’s calm pool access separately from the riverboat fishing requirement. Preserve rapid warnings and the normal clearance checks.

- 2027-01-01. Keep fleet selection next to Bag on Character and preserve the original launch and cargo through a switch. Show both containers for direct transfers. Keep steering, anchor and Hold distinct with a fixed water reading and stability meter. Retire the rental menu and preserve existing charter returns.
- 2027-01-01. Match the lesson controls to the Monastery label. Describe free placement, edge scrolling and separate bank arrangements for all five kits.

- 2027-01-01. Use the same inventory grid and kit art in the Bag and at the bank. Keep the bank quantity picker and explicit combined actions so a tap or drag cannot silently remove worn equipment or a rig. Check the counter through the protected banker journey and the bank counter rules.

- 2027-01-01. Include the Birdwatching Listen button in the panel touch controls. Verify one activation per tap and the recorded sample when Web Audio is available.

- 2027-01-01. Separate Quick Reference, guided reading and the handoff to the existing monastery question.
- 2027-01-01. Offer **Tap to enter** on the loading cover only when the browser blocks activation. Keep **Retry** and **Back to characters** there for recovery. Reuse Sound settings on unsupported browsers and apply the Effects checkbox’s touch handling to Music.

- 2027-01-01. Share one cue across creation, travel, purchases, equipment and learning.
- 2027-01-01. Keep clickable guard and creature names clear of projected shop signs. The entire painted shop sign dismisses on tap. Let its header fill the board so the standard short menu header cannot clip the Close target. Verify the emblem, text and corners in town trade.
- 2027-01-01. Separate the worked example from the SQL input controls.

- 2027-01-01. Give skills and attributes a shared point preview, let shop signs stand alone and keep one creature target label.

- 2027-01-01. Keep regular and traded stock in the same Buy list. Inspect a listed item to see who supplied it. Skill tome purchases use the same review.

- 2026-12-31. Use painted field shortcuts, Bag count badges and hold details while preserving field locking and menu assignment.

- 2026-12-31. Move the stadium test turn one tile west onto the road to avoid a solid ridge. Keep the 282-step mixed and 110-step stadium laps and ordinary player collision unchanged.

- 2026-12-31. Release the focused SQL field on press and request device typing on release. A single tap should work even with the caret already in the draft. Give the draft the reference panel’s width while typing in landscape.

- 2026-12-31. Reuse the existing query comparison on completed fishing actions.

- 2026-12-31. Put SQL insert buttons above optional table notes so they stay visible on a phone. Explain missing periods after submission and keep solutions out of free repairs.

- 2026-12-31. Use the approved action paintings for all 90 moves, including the six fixed attacks, plus the matching Recover icon. The full-button cooldown and inset silver and gold padlock keep state visible without adding a separate edit menu.

- 2026-12-31. Give the journal tab a 36 px maze with fewer lines. Place the first owner's transparent handwriting at the foot of the paper, beside the tracing in short landscape views. Retain the words for screen readers.

- 2026-12-31. Put the guide directly in its kit and place attribute point controls on each card. Use the existing seal as a faint ink mask on the journal paper and keep the first owner’s note at the bottom. Earned lines come from the household records.

- 2026-12-30. Show the [Bag preview](inventory.md#bag-and-kits) while its artwork loads. Preserve the Close seal, grid geometry and inspection flow.

- 2026-12-30. Planned for integration. Consolidate field navigation into Bag, Character and Quests. Reuse the registered list, detail and task templates. Keep eight hero shortcuts visible while browsing Bag and Character in landscape and retain a tap and keyboard route in every orientation.

- 2026-12-29. Add the five interior comparisons to the existing test screen. Keep automatic progress, interruption recovery and optional public sharing together.

- 2026-12-29. Offer Crash testing alongside Developer mode on the character screen. Keep public sharing optional and separate from local checkpoint recording.

- 2026-12-29. Allow copying recent crash observations directly from character selection through Offline play, even when world entry fails.

- 2026-12-29. Use the stallkeeper for retail and handle the SQL keyboard at touch release. Physical iPhone keyboard visibility still needs a device check.
- 2026-12-29. Accept taps on Explain inside the active poker SQL review. Keep betting controls on the table.

- 2026-12-29. Keep the existing loading screen in place through automatic sound recovery. Let players return to the roster without changing sound preferences.

- 2026-12-28. Project door and stair guides from walkable openings and the same stair mouths that accept movement. Keep the switch local to the device.

- 2026-12-28. Show audio choices and display recovery on the existing loading cover. Keep controls underneath inactive until recovery.

- 2026-12-28. Set the starting and minimum world zoom to 115%. Clamp older preferences on read and save changes only through Settings.

- 2026-12-28. Center the item sheet over the suspended Bag. Keep the Bag visible and inert so an action cannot pass through to the grid. Restore the original view on Close.

- 2026-12-27. Keep named speaker frames consistent across the story and registered menus.
- 2026-12-27. Fit all five sale controls on narrow screens while keeping the full accessible label.

- 2026-12-27. Centralize token insertion, alias shortcuts, native keyboard access and guided selection in the shared workbench. Keep each activity responsible for its own outcomes. Keyboard geometry is checked through emulation. Physical iPhone keyboard and rotation behavior remain unverified.

- 2026-12-27. Connect the route registry and interaction checks to the current field labels.

- 2026-12-27. Give the objective the top position and keep time and season in the existing resource bar. Separate calendar and map navigation.

- 2026-12-27. Keep arithmetic, equality and both parentheses within reach on the shared keyboard. Allow room for the Practice bar and the actual height of the folded battle prompt, including an Assist note. See the [battle and retry journeys](../../qa/journey/index.cjs).
- 2026-12-27. Keep the first tap in the Bag grid and open details on the second activation of the same item.

- 2026-12-27. Keep menu return behavior, phone layout and query drafts together. Follow the activity guide for the transaction. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.

- 2027-01-01. The Bookseller carries researched pages. Each profession kit supplies its own guide. Inspecting the Dock Cat offers a direct link to her entry.
