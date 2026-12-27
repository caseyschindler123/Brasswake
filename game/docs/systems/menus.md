# Menus, input and navigation

[All topics](../README.md#current-game-references) · [Gameplay](../02_GAMEPLAY.md) · [Architecture](../01_ARCHITECTURE.md)

A page owns its draft and return route. The activity checks ownership and costs again on submission so switching views cannot act on a different item or character. See [inventory](inventory.md), [SQL mastery](sql-mastery.md) and [combat](combat.md) for activity rules.

**Code**  [menu_manifest.js](../../src/interface/menu_manifest.js) · [menu_registry.js](../../src/interface/menu_registry.js) · [menu_navigation.js](../../src/interface/menu_navigation.js) · [menu_input.js](../../src/interface/menu_input.js) · [menu_components.js](../../src/interface/menu_components.js)

**Checks**  [boundaries.test.cjs](../../qa/rules/boundaries.test.cjs) · [controls.cjs](../../qa/journey/controls.cjs) · [arrival.cjs](../../qa/journey/arrival.cjs)

## Universal menus and navigation

The [menu project](../plans/2026-12-15-universal-ui-framework.md) gives activities shared controls while keeping their own layouts.

- Open Bag for possessions, Character for skills and attributes, Journal for tasks and Ledger for household SQL mastery. See [Ledger progress](sql-mastery.md#evidence-and-benefits) for household and character records. Lessons, Sandbox with table reference, and Exams share the same navigation. A specific task or practice link opens its destination directly.
- Back returns to the caller with its selected item, scroll position and work intact. Close dismisses the menu stack when safe. Confirmations, active encounters and unsaved work retain their guards. The compact header and centered red seal keep the same touch targets in both orientations.

## Landscape play and character menus

The play surface centers the character during free movement. The joystick sits on the left and actions and their customizable slots sit on the right. In landscape, the four menu shortcuts sit beside or below the actions. Pinch the world camera from normal view up to twice its normal scale. The local preview starts at 110% and saves the preferred starting zoom under Settings, Character visibility. Pinching leaves that setting unchanged. The menus and controls keep their size. Tap the minimap to open the map. People and creatures are passable to the player. Walls, fixtures and locked encounter doors block movement. In open water, depth and footing determine whether you wade or swim.

Startup shows a full-screen loading cover while the shell prepares the title. Optional title music can finish loading in the background. The picker puts world choices above their roster and shows local saves before Ledger and regional art finish. World selection starts a quiet preparation strip. Character entry shows a full-screen progress bar and returns to the roster with Try again if a required load fails. Later regions load on approach. The picker also offers manual save, backup, restore and offline download.

Tap an outlined creature nameplate to select it. Selection shades the nameplate red. The action rail shows when moves can be used. Pressing the equipped Attack or Spark runs toward the selected creature when positioning is the only missing condition. Once in range, a required query opens automatically. Manual movement cancels the approach. Area music continues through ordinary fights. Active boss fights use the boss theme.

Battle SQL fills the viewport. The question spans the top, Commands, Tables and Help open from the left, the editor sits on the right, and the shortcuts stay below. The game keyboard starts collapsed. In Tables, tap a name to insert it or tap Fields to browse its columns and preview rows. Help opens with relevant SQL explanations and examples on unrelated tables. Reading that reference leaves readiness credit intact. Requesting the question tip, query shape or answer counts as assistance where the encounter offers those controls. Common punctuation and Symbols sit beside the keyboard. Run and the action name share the lower right.

The Bag shows the paper doll, worn slots, item icons, supply counts and gold. Tap a carried item to preview it. Tap it again for [details and available actions](inventory.md). Open Character to review your skills and attributes. Skills are grouped into Combat, Magic, Crafting & Gathering, and Thievery. Techniques are grouped by discipline and display their training requirements. Hide is under Utility and can be assigned to an action slot.

### Phone layout and touch alignment

Phone play supports portrait and landscape touch input, with 844×390 as the standard landscape test viewport. The installed game follows device orientation. The phone play surface uses document coordinates and resets a displaced page origin after the keyboard closes or the browser resumes. Long content scrolls in its own panel. The world camera centers the player in free exploration. World dialogue uses a consistent bottom panel. The camera stays centered while the player reads. The live battle SQL workspace fills the screen and pauses the encounter while the player edits.

Touch alignment can fail while the game window still looks correctly placed. After rotation, browser chrome changes, a keyboard dismissal or a return from the background, the joystick, world targets and map must respond at their displayed positions without reopening the game. Preserve the SQL draft and caret while the native keyboard pans the page. The phone scenarios exercise displacement with and without rotation. The intermittent offset on physical iPhone hardware remains unverified. [December 1 release evidence](../RELEASE_HISTORY.md#fixed-conversations-selected-steal-touch-recovery-and-dungeon-exteriors)

Editable action turns share the combat SQL layout. The active question owns the draft and grading. Its host owns the exit decision, including confirmation and any earlier commitments. Keep the confirmation above the editor. On a touch that ends without a native click, replay only a matching press and release on a direct button in that same active confirmation.

An open phone keyboard puts SQL reference buttons on one row. Touching a reference control keeps focus in the SQL editor. For a focused field in a sheet, the sheet uses the available height and scrolls the existing card to reveal the field. [Phone gameplay usability study](../plans/2026-12-08-phone-gameplay-usability.md)

**[Phone HUD](../plans/2026-12-14-phone-hud-and-boost.md).** The canvas fills the landscape viewport. On phones with the cutout on the left, the action buttons sit farther right. Keep safe margins with a right or unknown cutout. Place the [Bag, Character, Journal and Ledger shortcuts](../systems/menus.md#journal-task-tracking) above the actions in portrait and beside or below them in landscape. When a portrait menu supports switching, the shortcuts replace the action bar. Add 24 CSS pixels above the installed iPhone portrait HUD. Keep the lower controls above the gesture area. The separate physical preview established the upper spacing. Production layout checks use emulation.

The phone shell uses a standalone manifest, viewport-fit, opaque status backing and safe-area padding. The offline inventory includes opaque 180px Apple touch icons and 192/512px manifest icons, including maskable versions. Physical iPhone Home Screen clarity remains unverified.

- **Query keyboard** (`kbDraw`/`kbPress` in game.js, helpers in sqled.js). Query shortcuts appear first. Show keys opens the optional letter rows. The bottom row contains 123, ⌨, `,` `*` `'`, space, return, Run (the three symbol keys are hidden on the 123 layer, which has them, and on the phone keyboard); a 123 layer with the full symbol set. The Commands panel opens with a top row `,` `*` `'` and a Symbols ▾ button (`KB.lsym`) that shows the rest of the Symbols group, then only the commands the account has been taught (see 02_GAMEPLAY.md, Learned commands). Both Commands and Fields have a fixed bottom row with Done, `,`, `*`, Return, backspace and Run; newline insertion preserves the open list and editor selection.

## Query workspace

Action queries use the same writing area as Attack. Open the instructions to review the task, costs and risks. Scroll inside them for more. Choose Leave to exit foraging. If asked, choose Cancel to keep your draft or Leave to return. Leaving gives no reward and does not undo earlier actions.

The [Great Ledger](../systems/menus.md) opens on Progress. Choose Lessons to review examples. Quest links can open Lost tables directly. Sandbox shows examples and results with the editor closed. Choose **Write SQL** to type or **Hide editor** to return to reading. The draft, selection and latest result stay available when switching Ledger pages or rotating the device.

When an attack or support action such as Mend calls for SQL, the question opens in a full-screen workspace. The question spans the top. Commands, Tables and Help share the reference panel beside the query, with shortcut controls below. The keyboard icon opens the game keys. Touching the draft places the caret. Arrival instructions remain visible beside the world. World conversations use the fixed reading panel. Draft, caret/selection, formatting and assistance remain tied to the prepared action across view changes, Back/reopen and rotation. Movement and live combat work in both portrait and landscape. Battle SQL uses the game keyboard. Tap the query to place the caret. The keyboard switch explicitly opens the phone keyboard or restores the game keys. Tapping a table name inserts it at the selection, and Fields opens its columns and row preview. Notifications stay bounded and clear of SQL controls and resources.

- Battle, field and Practice queries open with the full instructions expanded. The chevron toggles those instructions while keeping the SQL draft, selection and Run control available.

### Journal task tracking

**[Tracking controls](../plans/2026-12-21-sql-boost-pause.md#optional-quests-and-location-layout).** Outside the guided start, each character chooses what to follow. In **Journal → View tasks**, choose **Track** to put one task and its direction on the playfield. Entering a town or dungeon leaves the selection alone. Completing, losing or untracking a task leaves the preview empty until another choice. The location appears to the right of the minimap, above a compact task preview. Single-line previews are 32 pixels tall with a 44-pixel tap area. The top bar has an unframed gray Settings gear. The calendar immediately left of HP opens the local forecast in town or a dungeon. Its sun and cloud stay the same all day while the accessible label follows the time and season. The HP, Mana, Stamina and level labels sit above their meters. The gold bar shows XP earned this level against the amount needed to advance. It reads **MAX** at the current level cap. Tap it to open Character development. During exploration, Bag, Character, Journal and Ledger sit at the lower right. In portrait, a menu that supports switching replaces the action bar with these shortcuts. You can tap Bag directly from the map. Each icon fills a single framed button. In portrait, they form a row above the actions so the top bar has room for all four meters. In landscape, they sit beside or below the actions according to the available height. The guided opening still names the highlighted button.

Tap the task preview to focus the selected row in the Journal. Choose **Track** to follow another task. The selection belongs to the character and persists through travel and reload. Check the competition board for the next eligible venue. The list groups current work, known opportunities and completed work. For tasks with counts, the completed step can display its checked count alongside the next instruction. A task arrow follows the selected destination or its entrance. The character keeps their separate map waypoint.

- Tap the tracked task to open its row in the Journal. **Untrack** clears the preview and leaves the task available in the Journal. A separately placed map waypoint continues to work.

- **Journal.** Your next step appears first. The Road book opens with the Brasswake mark. Select the mark to read the original note in Unusual Findings. Your entries and the marks your household sketches appear as you find them. Named exercise givers, completed work and optional practice remain separate from competition entry.

**[Task selection](../plans/2026-12-21-sql-boost-pause.md#optional-quests-and-location-layout).** TaskTracking resolves an explicit character task ID against unfinished rows. Only an active guided start with no saved preference can supply a default first-day row. The Journal, task preview and direction use the same selection. Existing IDs and the explicit untrack value remain valid. The scene places the location above world nameplates and aligns floor information with the map inset.

## Registered menus

Sheets with choices use the available viewport height to decide whether the buttons need to scroll. Moving the buttons changes the sheet’s own height. Measuring that height again can move a different action under a player’s finger.

The [universal menu project](../plans/2026-12-15-universal-ui-framework.md) moved game menus into a shared registry. Follow the [route inventory](../plans/2026-12-15-ui-routes.md) when changing an entry point or a return path.

- Declare each page and its owner in the menu manifest and registry. Route launchers through the navigation and input owners. The active entry owns the caller, selected section, focus identity and scroll state. Restore presentation only for the same valid session and destination. Discard stale actions on world, character and encounter changes.
- The shared shell and component renderer own the compact header, Back and Close, section selection, action sizing, focus handling, money display and disabled states. Use the inventory renderer for slots. Embedded editors, maps and activity boards keep their specialized input and drawing inside the shared frame.
- Domain hosts project live data and validate actions again before settlement. A row ID identifies the item or offer. Recheck ownership, quantities, currency, destination capacity and limits before changing state. A reopened view must reflect the committed result.
- Verify changes through actual player entry points in portrait, landscape and desktop. Preserve underlying gameplay assertions when changing browser locators. Account for every historic route and actor, review newly detected direct controls and prove removal of obsolete callers before retiring their test coverage.

## Decision log

- 2026-12-27. Keep the first tap in the Bag grid and open details on the second activation of the same item.

- 2026-12-27. Keep menu return behavior, phone layout and query drafts together. Follow the activity guide for the transaction. See the earlier [gameplay](../reference/gameplay-decisions.md) and [engineering](../reference/architecture-decisions.md) decisions.
