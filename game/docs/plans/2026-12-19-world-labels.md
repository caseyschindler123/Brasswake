# World names and camera · 19 December 2026

Complex, isolated on codex/sql-intro after bd472d3b. The [verified release](../RELEASE_HISTORY.md#casting-first-lessons-and-world-targeting) covers the work in the [combined release plan](2026-12-19-casting-learning-and-targets.md). A moving label can send an action to the wrong actor.

1. Store starting zoom on this device, initially 110%. Pinching keeps the current session adjustable from 100% to 200%. Leave the lesson camera independent.
2. Anchor names above NPCs. Select an individual before using a nameplate for interaction. Preserve direct body, guided call and overlapping contact paths. Protect creature targets, fixture taps and HUD.
3. Reveal the player through trees, leaving canopies opaque over other people and objects, mark resources and unclaimed loot, hide ordinary door captions and show a dummy title only in reach. Preserve building visibility settings.
4. Check a town, the dojo, wild resources and combat at phone and desktop sizes. Exercise zoom, contact identity and selection, then provide the private comparison for Casey. The original preview hold ended with Casey’s integrated release request.

## Private review checkpoint

All four implementation steps are ready for visual review. The game remains local. The private gallery uses matched 390×720 and 844×390 views, plus the previous Odalys call for comparison. The two canopy shots place the player and then Pim at the same tree. The dropped body is a staged loot fixture. Some other actors walk between shots. The initial preview omitted obstructed names. The W34 revision below supersedes that behavior. Direct taps on people and the nearby contact remain available.

The local package passed 757 focused Node checks. Chromium passed the two-finger zoom and stored preference, persistent NPC selection, Tamsin beside a sign and Odalys lesson cases. WebKit passed selection, zoom and the lesson on the final package. The sign case passed on the preceding build. The first WebKit zoom measurement ran before the camera redraw. Waiting for the rendered projection preserved the five-pixel tolerance. WebKit uses simulated pointer events for pinch. Chromium uses touch emulation. No physical iPhone or full release suite was used. Inspected phone and desktop captures, including the 1280×800 touch viewport. This early preview preceded the combined release.

## W34 names and calls

19 December, private follow-up. Both sides of the comparison use the published character art from main at 85f22d1e. The earlier interface was recaptured at 5b70981e. The preview had reserved up to 17 pixels for a mark and could retain a raised row after a collision cleared. Keep the mark by the name and anchor the bottom of each label to the head every frame. Clamp only at the horizontal screen edges. Light text becomes bold gold on selection. The ring shares the actor’s ground position and the legs cover the back arc.

Casey’s rule supersedes the trial side pointer. Names and speech always remain overhead through overlaps. The caller draws above a selected name, then the other names. An invitation can cover part of a person standing behind the speaker. That person’s own name stays anchored. Where fixture or combat controls overlap, leave their hit area available. No character artwork changed.

The final preview passed 796 focused Node checks and three WebKit phone journeys covering Tamsin beside a sign, Pim’s name and selection, and Odalys teaching. Checked exact alignment in the browser tests. Chromium touch selected the pupil behind Odalys through the pupil’s own name and confirmed the two taps on Pim. Inspected 390 × 720, 844 × 390 and 1280 × 800 [W34 captures](../character-assets/surface.md). Browser emulation only. The subsequent implementation includes selectable monster names, Circle and allegiance cues, validated target identity and a reachable fixture control when a person overlaps the nursery. See the [verified release](../RELEASE_HISTORY.md#casting-first-lessons-and-world-targeting) for integration and live checks.
