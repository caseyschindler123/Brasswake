# Battle workspace and world input

Complex because changing actor collision can affect movement, enemy approach and mandatory encounters. Startup readiness also spans the asset loader, saved locations and offline reopening. Casey reviewed the local menus and intro and authorized the complete build and coordinated publication on 2026-11-28.

## Local layout review

- [x] Center the player in the visible play area during ordinary movement. Keep the joystick and action rail at the edges. Check open ground, movement and existing dialogue framing.
- [x] Fit the landscape shell to the visible viewport. Keep the play screen fixed and confine long content to the pane that owns it. Check touch and browser chrome on a physical phone during the release pass.
- [x] Put the live battle query in a full-screen workspace. Span the question across the top, give reference tools the left column and SQL the larger right column, and center the keyboard beneath both. Keep Run beside the keyboard at the right edge. Verify cursor insertion and draft recovery after closing and reopening.
- [x] Preview a pale outlined creature nameplate with a translucent red selected state. Reuse the current target and action checks and remove the ordinary creature prompt in free roam. Review the walk view, selected target, query, short landscape, portrait prompt and desktop captures.

The local preview passed a local build and focused browser checks at 844×390 with Chromium touch, 740×320 with WebKit touch, 390×720 for the rotate prompt and 1280×800 with desktop Chromium. The phone WebKit arrival case passed. The preview exercised target taps, a battle query syntax error, command references, field insertion and draft recovery. The full build adds overlap handling and scripted interaction coverage.

## Compact menus preview

Casey approved a narrow icon rail for battle references and asked for a full copy review of the character menus. The local preview puts × in the question panel and moves the action beside Run. The rail shows Commands, Tables and Help, with the selected icon highlighted. The pane opens directly to its contents. Tables expands each table to show insertable columns, a separate table-name insertion control and an optional row preview. A question with one source table opens that table automatically.

| Screen | At a glance | On tap |
| --- | --- | --- |
| Bag | Worn gear slots, item icons, stack counts, capacity and gold | Gear comparisons and equip actions, supply effects, scrolls, materials, deeds and collection details |
| Skills | Combat, Magic, Crafting & Gathering and Thievery, with scores, training directions and total points | What the skill does, its cap, training mode and stop target |
| Stats | Character rank and attribute scores | Attribute details, combat modifiers, record and horse information |
| Techniques | Action slots, discipline tabs, move names, skill requirements and learned or equipped status | Effect, exact skill requirement, learning source, cost, SQL difficulty and equip action |

The preview removes the Appearance editor from the Bag. The character rollout's creation choices and saved-look mappings remain available. Headwear and clothing use worn gear slots.

The local build and focused browser checks passed in phone Chromium, short-landscape WebKit and desktop Chromium. The preview covered opening item and skill details, equipping and swapping gear, editing a skill training target, assigning a Technique and using the battle references. The Bag and paper doll visual scenes passed in phone Chromium. The changes remain local for review.

The grouping pass uses four skill columns from 800 CSS pixels and two on narrower screens. Techniques open to the equipped discipline, put learned moves ahead of locked moves and group Hide under Utility. Local browser checks cover all 20 skill rows, skill requirements and ordering, cross-discipline slot assignments, and Columns insertion with the centered keyboard. Screenshots were reviewed at 844×390, 740×320 and 1280×800. The 390×720 emulation shows the rotate prompt.

Focused checks for the combined Tables tool cover column and table-name insertion, row previews, centered keyboard placement and draft selection through rotation. The teaching query still has a working Return key in its Commands and Columns lists. The preview remains local.

Comma, star and single quote have their own rail left of the centered battle keyboard. The bottom rail control switches between letters and numbers and symbols. The Commands pane shows the learned SQL commands, and Tables and Help remain available in either keyboard mode. Six focused checks passed across phone Chromium, phone WebKit and desktop Chromium. Local captures were reviewed at 844×390, 740×320 and 1280×800, with the rotate prompt at 390×720.

## Intro preview

Tamsin's spoken ship checkpoints share the named NPC dialogue frame and choice renderer. The name form and voyage responses remain reachable under the text. Rescue, walking and landing still have their scene prompts. The deck tour uses the real minimap, Bag, Skills and Ledger controls. Ashore, the walkthrough introduces the Journal and shows how to select a creature by its name and use the right-hand action rail, Tables and SQL keyboard.

Local browser checks passed the visible rescue-to-dock flow and opening layout in phone Chromium, phone WebKit and desktop Chromium. The shared dialogue also passed saved boat checkpoint and character switching coverage. Reviewed the 740×320 and 1280×800 dialogue and the 844×390 map introduction. A 390×720 Chromium rotation check preserved the name draft and let the player submit it after turning back.

## Full build and release

- [x] Integrate current main and preserve the character rollout's art and fit corrections. Keep its in-flight Pages run isolated. Publish the landscape build from the subsequently verified main baseline with a single publisher.

- [x] Use one startup loading screen with progress based on assets ready to draw. Prepare both starting bodies, title and initial scene art, and the relevant resume scene before revealing each entry point. Reuse the existing boot and offline cache paths. Show progress and a retry when a required asset fails. Preload later areas as the player approaches.
- [x] Complete the nameplate interaction across ordinary creatures, guided encounters, guards and bosses. A tap selects the creature and the action rail reports readiness. Check handoffs to scripted dialogue or prerequisites, overlap, target loss, range, sight and keyboard access.
- [x] Let the player cross NPC and monster footprints, including during combat. Keep solid checks for terrain and fixtures, maintain the player's visual readability during overlap, and verify attack reach, enemy chase, doorway access and mandatory room gates. Keep occupancy bookkeeping consistent on travel, save/reload and defeat.
- [x] Verify cold and warm startup, failed assets, offline reopen, existing saves, touch and keyboard movement, deliberate and automatic targeting, query feedback and draft handling in each browser profile. Review short phone landscape, portrait rotation and desktop captures. Attempt device-specific Safari checks when an iPhone is available.
- [x] Run the exact-commit gate, verify the served commit and HTML hash and record hosted player evidence. Push the documentation closure after verification.

The integrated candidate retains the character rollout’s creation choices and fitted art while removing the Bag’s appearance editor. Local captures were opened at 844×390, 740×320, 390×720 and 1280×800. They cover ordinary walking, combat selection, rotation and the full SQL workspace. Targeting tests use the real nameplate and verify that nearby people and creatures retain their occupancy while the player crosses them. The character agent verified its release and handed off Pages after its documentation reached main at `ac81f77`.

Full local core verification passed, including build, protocol, packaged SQL, asset integrity and offline storage. Focused phone Chromium, phone WebKit and desktop Chromium checks covered startup, rotation, combat SQL and drafts, movement through actors, saved arrivals, gear, skill targets, save import and browser restart offline. The complete phone Chromium thief journey passed from Tamsin’s rescue through the first cellar clear and farewell. Physical iPhone and Home Screen behavior remain unverified.

The first exact-commit gate reported stale expectations for the battle Help toggle, Run label, supply counters and first-day copy. It also caught native nameplates covering dungeon fixture taps. The repair reserves the fixture’s projected interaction points when placing nameplates and removes the old canvas hit area for a native nameplate. The 15 focused battle checks and 27 focused dungeon, targeting and onboarding checks passed across all three browser profiles after the repair.

The WebKit warrior journey also caught a wandering porter leaving reach between the approach and the tested click. The journey now reapproaches when it observes actual resident movement during that attempt. It still requires a successful talk and completion of the original guided day.

Released and verified on 2026-11-28 at `49c3ba6f5febb93b0a7dc97c18310c1b4e910721`. The repaired WebKit warrior journey passed locally, then full core, 732 CI browser cases, Pages, and all six hosted flows passed. The independent live HTML digest matched the exact-source build. [Release history](../RELEASE_HISTORY.md#landscape-battle-workspace-and-world-input) · [Actions 46190361474](https://github.com/caseyschindler123/Brasswake/actions/runs/46190361474)
