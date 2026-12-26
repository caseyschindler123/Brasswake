# Pilgrimage performance

**Planned, December 26. Complex.** The saved response and the frame on screen must agree after a failed write, a switch or an interruption. The original scene paused the world and left most actions off screen. Keep that pause and give only the performance its own clock.

- [x] Audit main and return cursors, including player speech folded into a response.
- [x] Mount a close view above the existing choices. Reuse CharacterField, the existing roster, ground anchors and painted equipment. Scene supplies the player appearance and regional assets. The presentation owns no world entities.
- [x] Exercise both outcomes, saved re-entry, canceled animation and reduced motion in focused rules.
- [ ] Review portrait, short landscape and desktop, failure recovery and the real service transition in the assigned verification checkout.
- [ ] Integrate with the combined project. No independent publication.

## Interface for integration

PilgrimageStage.mount(dialog, beat, cast, sound) returns a disposable presentation. It receives the saved campaign view with sceneId, cursor, speaker and optional cue, plus the current player appearance. The stage exposes data-performance, data-cursor and data-phase on its canvas for inspection. Dispose on every story redraw and close. Movement never calls a game action. Keep the existing submit, response and return controls. A motion shortcut only shows the last frame. Map performers by stable scene and line IDs, keeping the writing data independent. M-01 and M-03 keep the physical rescue and tools. M-02 opens a sleeve and letter close view. M-04 shows the slip and tightens the line on the saved L1 success. Landing brings both crew members into frame. The native ship and practice editor retain their own layouts. M-05 through M-24, invitation and all R1 and R4 campaign tracks use the stage. Other scenes can pass a separate beat with its own stable sceneId, cursor and speaker. Do not mount the stage in a running scene.

See [motion](../character-assets/motion.md), [architecture](../01_ARCHITECTURE.md) and [story coverage](../STORY_COVERAGE.md).

## Review inventory

| Saved scene | Visible business |
|---|---|
| M-01, M-03 | Existing deck rescue and tool tour retain their own camera and controls. |
| M-02, M-04, landing | Sleeve, folded letter, cleat slip, tension after the accepted lesson, landing with both crew members. |
| M-05 | Approach, two contacts with unequal recoil and room for the player to step forward. The editor retains the full space. |
| M-06 | Approach, first push, moving hand, desaturation, authored query, warning, retreat and one committed strike. Wood and straw persist through the fall, return and departure. Full query remains readable. |
| M-07, invitation | Return with a page, second arrival with a coil, tip, stop and withdraw. The block stays put. |
| M-08 through M-11 | Gate, practice fragment, handcart, notes, sleeve and held cloth. |
| M-12 through M-15 | Loaded offcut, letters, iron fitting, cups and a book. |
| M-16 through M-20 including M-17-private | Basket, desk, private reading, letter, rack and moving stool line. |
| M-21 | Page inspection, additional listeners, two separate model casts after their own commands, helping hand, boat righted and departure before the private response. |
| M-22, M-23 and both returns | Different rope tensions, release, watch station, ring, cups, belt and crew. |
| M-24 | Pupil and fresh target, held gate and control exercise. |
| R1, R1-belief, R1-garden | Practice room, bowl and garden. |
| R4-title, R4-A, R4-B, R4-support, R4-bunkhouse | Listeners and local work including the supporting character visit. R2 and R3 use the existing greetings and road book outside the saved campaign cursor list. |

## Local evidence and remaining gates

The source checkpoint at 3d985520 passed twelve focused tests. At 976d4043 the movement and directory changes passed twenty-one. All 23 focused tests passed with no skips. The expanded rules exercise over 300 authored positions under two variants and drive a controlled presentation clock. The first fixture omitted the campaign version and the expanded fixture omitted the completion map. Both were corrected before rerunning. No player data was used.

Portrait study at 390 by 720 in Chromium used the local 1c65a254 painted assets, a synthetic character and isolated stage crops. It exposed contact, occlusion and line-wrap issues. Reviewed the revised query clearance, first contact, aftermath, entrance and block. Subsequent cue, hand placement and wrapping changes still need integrated review. No desktop or physical device claim. The reference receipt changed to 8f9f5d02 before the contact probe and that probe stopped before opening the browser.

Run the registered monastery-performance case with the verified combined build on phone Chromium, phone WebKit and desktop Chromium. Open captures, exercise skip and the scrollable query, check the short landscape layout, compare both arrival routes and check the first real service visit after skipping. Check the later model casts and both returns visually as well. Preserve a failed write and a stale input in the combined save coverage. This worktree has no release or shared verification authority.

## Integration review entries

For the new rules the previous excerpt is empty. Keep the existing pause and fade rules.

- 01_ARCHITECTURE.md covers game/build.js, game/src/game.js, game/src/pilgrimage_performance.js and game/src/pilgrimage_stage.js. Use the excerpt “Keep the saved campaign cursor authoritative while a separate camera plays the action.” Checked campaign views, ship and lesson handoffs, service contacts and menu invalidation. The rules cover saved results, skip and reduced motion. The monastery journey covers the real menu transition.
- 03_ART_STYLE.md covers game/src/scene_b.js, game/src/style.css and game/src/pilgrimage_stage.js. Use the excerpt “Anchor each painted performer at the same contact point used in the field.” Checked the field renderer, gait register, existing prop atlas and conversation panel. Review the staged contacts and query clearance with the three browser profiles.
