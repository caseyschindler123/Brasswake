# Faster opening, attack approach, mountain edges, NPC portraits and battle Help

**Status — complete. Published and independently verified on 2026-11-29.**

Casey requested an immediate loading screen, responsive world choices near the top of the picker, one-press attack approach, boss-only battle music, honest mountain boundaries, authored speaker portraits and useful battle Help. The work is complex because startup owns world and save selection, and attack approach shares movement, visibility and combat state. The other character release has the first Pages slot.

## 1. Show loading early and defer world setup

The current loading markup lives in the same HTML as the complete game. The local release build has about 9.76 MB of raw HTML and 1.44 MB of separate SQL JavaScript. Startup preloads the SQL engine and regional artwork, initializes the world and warms its first scene before releasing the picker. Measure first visible paint, actionable world selection and first playable scene independently on a cold load. Compare the public HTML response, first response bytes, parsing, the service worker and scene warm-up so the change addresses the initial white gap as well as the game’s own startup delay.

- Paint a small dark launch view with **Loading…** and inline styles before large game payloads or art. Choose the smallest packaging change that measurably improves first paint. If hosted HTML still blocks it, give Pages a lightweight entry shell and deferred game bundle. Update the offline worker, manifests, integrity checks and cache trimming together. Preserve the self-contained preview and test both outputs when packaging changes.
- Load the local account and minimal picker styles first. Put the world choices immediately under the header and make them usable before large art, SQL and world-map work. Place the character list immediately beneath the choices. After a tap, update the selection on the next paint and show a thin progress strip or a brief status where the layout stays stable.
- Begin preparation for the selected world after selection. Show locally saved characters as soon as their metadata is ready, and warm the map and needed assets while the player considers the choices. Enter only when the currently selected character’s scene is ready. Open the character creator with its own appearance status if its previews are still loading.
- Share identical in-flight loads. Give each selection a request ID so changing worlds, choosing a different slot or returning to the picker cannot open a stale scene. Preserve saves, creation, import, offline launch, error/retry, and title scroll position. Start background work only when it cannot delay the first useful controls.
- Verify first paint and interactive state with the large bundle and artwork held at the network layer. The launch screen must paint during the delay. World selection and the selected state must work before scene assets finish. Exercise rapid world switching, failure then retry, an existing character, a new world, and a cold start from a downloaded offline copy. Use address bar and Home Screen modes if a physical iPhone is available.

## 2. Run to a selected enemy when pressing Attack

Use the current selected entity, equipped basic action and existing scene navigation. Represent approach as a temporary intent. The same combat descriptor remains the authority for weapon range, valid line of fire, melee clearance, resources and readiness.

- If the current basic action is ready, open its SQL prompt immediately. If distance or positioning is the only obstacle that movement can solve, choose a reachable firing or melee position and run there. Show brief approach feedback. Recheck the same creature and action as it moves. Stop as soon as the action can begin and open one SQL prompt.
- Use the current movement engine, terrain, detailed landmark collision and route limits. Cap replanning and stop on a missing, dead, hidden, returning or unreachable target. Clear the intent for manual movement, target changes, menus, interruptions, travel, weapon changes and character switches. A repeated Attack press should reuse the active approach. Keep ordinary chase, boss interaction and confirmation, and weapon-specific actions on their existing paths.
- Verify a melee creature at range, a moving target, a ranged weapon that can stop farther away, an obstacle that can be routed around, an unreachable target and cancellation. Assert no attack, resource use or SQL prompt occurs for a stale intent.

## 3. Use boss music only

Resolve area music from the actual town, wilderness, dungeon or venue. Leave that track and playback position active during ordinary fights, including SQL pauses and recovery. Start the boss track when a boss encounter becomes active and return to the correct area music after the fight ends or the player retreats. Keep combat sounds and existing independent music/effect controls. Check both selection rules and real playback through a normal fight and a boss fight. Use the character release as the audio baseline.

## 4. Make mountain access legible

Find the gray terrain at the borders of mountain ranges and compare what it looks like against the terrain, collision and navigation data. Walk the approaches as a player and inspect a collision overlay in Dev. Include areas where a range painting fades out and exposes a gray floor.

- Make passable scree and rocky paths look continuous and traversable. On the blocking side, show a visibly raised rock face, broken ledge or a sufficiently solid boulder edge anchored to the actual collision boundary. Reuse accepted local art and regional materials where they fit.
- Repair genuine visual and collision mismatches with small authored changes. Preserve road connections, town access, mountain barriers, routing, encounter sites and save recovery. Review representative passes and blocked transitions across multiple mountain ranges at phone and desktop sizes. Test movement on foot with normal controls, including along and diagonally into the boundary.

## 5. Restore authored named-NPC dialogue portraits

Inventory the verified character release’s portrait data alongside the existing authored named-NPC paintings. Route dialogue and scripted speaker panels through a named-character resolver keyed to stable NPC identities, including aliases used by the guided arrival. Display the authored portrait where one exists. For a speaker without one, render the name, role, dialogue and choices without a picture, picture ring or empty space for either. Use the existing art, and scope this decision to speaking views. Verify Tamsin in the opening and town guidance, a named dojo NPC with a custom painting, and a townsfolk speaker without one on compact phone and desktop.

## 6. Repair battle Help

The reproduced phone WebKit panel had two problems. When the concepts were already introduced, the initial panel had only action buttons. Revealed hints inherited light text intended for a dark battle surface and drew it on cream. Opening Help also marked readiness evidence as assisted.

- Give the Help panel its own high-contrast text and button styles. Use dark ink on the light surface for explanations, SQL, hint labels and disclosures. Keep a useful first sentence visible above the keyboard at compact landscape heights.
- Show one or two relevant SQL concepts immediately, with a short explanation and a worked example that uses a different table or data. Use existing task concept metadata and reviewed lesson examples. Circle 0 uses straightforward projection guidance. Questions with several clauses should explain what each required clause contributes. Keep task and opponent hint restrictions in the optional assistance controls.
- Treat reading the general explanation as reference. Count explicit Hint, Shape or Show answer as assistance and use the existing effect and practice rules. State the impact on the control before the player selects it. Continue to honor encounter rules that withhold those actions. Keep draft, caret, rotation and the keyboard stable.
- Verify Circle 0, an ordinary multiclause prompt on a save that already knows the concepts, and a no-hints encounter. Check contrast on the rendered page, visible first lines, the effect of help and hint on readiness, and controlled transitions among Commands, Tables and Help.

## 7. Integration and release

The character-design task published first. Casey authorized independent local development during that run. Character source `13259036d6ccf227bc0be88f9423c3192fb08aa8` passed [Actions run 46279493266](https://github.com/caseyschindler123/Brasswake/actions/runs/46279493266), including Pages and six hosted checks. Its public HTML hash was `a25541e30b1dd79d0d76b200b800b8962b5377f027c438465aab88c9e2679cd2`. The character agent handed over the next Pages slot, and the follow-up rebased onto closure `78746d3aaf68b3335e2ff5385458aba0068db4be`.

The fitted NPC descriptors retain the numeric skin field for older saves and can carry a skin tone preset. Dialogue resolves authored portraits independently while the fitted appearance descriptor remains available to its other consumers.

Develop with focused rules, cold-load and offline checks, real movement flows, and reviewed phone/desktop captures. Exercise a compact landscape phone, the standard landscape phone, 390 × 720 portrait guidance and desktop. Run the repository’s selected full gate for shared startup, packaging and movement. Verify the published commit and HTML hash, then retest the key flows on the public build. Update the owning project documents and dated decisions. Close with timings, release evidence and any physical-device limitations.

- The first focused pass covered boss music, SQL Help, melee approach and cancellation, and the authored and text-only speaker flows.
- The hosted entry now builds as roughly 147 KiB of HTML with a content-addressed game script. The existing inline format is available with `BW_INLINE=1`. World and character choices render before SQL initialization or scene warm-up. The delayed-download, save isolation, cold offline and mountain checks belong to the integrated verification.
- Phone Chromium, phone WebKit and desktop Chromium passed delayed startup, cold offline reopen, the two mountain boundaries, Spark routing around cover, boat checkpoints, world switching and save/cloud continuity. The inline preview passed the phone Chromium release canary. The full local core gate passed with UI deferred to exact-commit CI.
- A cold local Chromium launch at 1.5 MiB/s and 55 ms simulated latency painted the loading view at 212 ms. The world picker became actionable at 6.7 s. A subsequent world tap updated its selected state in about 0.18 s, and first character entry finished in about 23 s with the same throttle. These timings describe a simulated connection and device.
- The first exact-commit run, [46285463389](https://github.com/caseyschindler123/Brasswake/actions/runs/46285463389), blocked publication. Character-creation and cartography checks now wait for the selected character's visible entry. The heavy armor check uses unenchanted equipment to keep the expected odds fixed. Entry now warms the italic interface font that a WebKit combat transition interrupted. The character-art check expects Tamsin's restored painting during the arrival and continues to reject requests for the retired sprite assets. The corrected scenarios passed locally on all three profiles.
- [Actions run 46290355790](https://github.com/caseyschindler123/Brasswake/actions/runs/46290355790) passed full exact-commit core, all twelve browser jobs, Pages and six hosted checks. Released source `9bad574e68753f4625f5d6f4c7b422afeda4a817` independently matched the HTML and referenced runtime hashes at 18:39:02 UTC. The public startup check reached the arrival after exercising delayed downloads. [Release record](../RELEASE_HISTORY.md#startup-combat-and-dialogue)
