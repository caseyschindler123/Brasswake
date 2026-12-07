# First Steps character creation and hair

Completed and published December 7, 2026 UTC. [First Steps release record](../RELEASE_HISTORY.md#first-steps)

Simple change using the existing phone viewport, appearance options, and fitted identity renderer. Implemented locally on the Character Creation and Hair builder branch from `cad86c7`. The First Steps Coordinator owns integration, combined playthrough and release.

- Follow the visible viewport with the creation panel while the name field has focus. Preserve the input node, text and selection through keystrokes, panning, resize and rotation. Use the existing phone restore behavior after dismissal.
- Use one set of hairstyle labels per body. Preserve the saved IDs and selection across tone changes.
- Reduce the uncovered dark male hair around the scalp anchor in the shared paperdoll and sprite renderer. Record the [projection values and proof scope](../character-assets/measurements/2026-12-06-dark-male-hair-fit.md).

## Local evidence

- Chromium and WebKit phone emulation exercise keyboard-size viewport changes, panning, name limits, caret edits, rotation, dismissal and refocus. These tests emulate the reported viewport geometry. Native iPhone keyboard and installed Home Screen behavior still need device verification.
- The existing creation flow covers the real changing preview and persistence on phone Chromium, phone WebKit and desktop Chromium. The builder inspected 390×720 and 1280×800 captures.
- The desktop hair fixture exercises 42 paperdoll variants and 912 directional pose samples across six body and tone combinations. It captures the paperdolls and eight idle directions with and without a Steel Helm. Local before-and-after images are in the builder's `work/first-steps-creation-hair/` folder. The existing wardrobe fixture covers equipment and actions.
