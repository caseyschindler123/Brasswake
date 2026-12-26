# Pilgrimage performance

**Planned, December 26. Complex.** The saved response and the frame on screen must agree after a failed write, a switch or an interruption. The original scene paused the world and left most actions off screen. Keep that pause and give only the performance its own clock.

- [x] Audit main and return cursors, including player speech folded into a response.
- [ ] Mount a close view above the existing choices. Reuse CharacterField, the existing roster, ground anchors and painted equipment. Scene supplies the player appearance and regional assets. The presentation owns no world entities.
- [ ] Exercise the cues, including both outcomes, early exit and reduced motion. Review narrow portrait and desktop sizing in the shared verification checkout.
- [ ] Integrate with the combined project. No independent publication.

## Interface for integration

PilgrimageStage.mount(dialog, beat, cast, sound) returns a disposable presentation. It receives the saved campaign view with sceneId, cursor, speaker and optional cue, plus the current player appearance. The stage exposes data-performance, data-cursor and data-phase on its canvas for inspection. Dispose on every story redraw and close. Movement never calls a game action. Keep the existing submit, response and return controls. A motion shortcut only shows the last frame. Map performers by stable scene and line IDs, keeping the writing data independent. M-01 and M-03 keep the physical rescue and tools. M-02 opens a sleeve and letter close view. M-04 shows the slip and tightens the line on the saved L1 success. Landing brings both crew members into frame. The native ship and practice editor retain their own layouts. M-05 through M-24, invitation and all R1 and R4 campaign tracks use the stage. Other scenes can pass a separate beat with its own stable sceneId, cursor and speaker. Do not mount the stage in a running scene.

See [motion](../character-assets/motion.md), [architecture](../01_ARCHITECTURE.md) and [story coverage](../STORY_COVERAGE.md).
