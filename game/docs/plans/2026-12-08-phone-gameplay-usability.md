# Phone gameplay usability study

Status: local keyboard repair `f5e8e6d3` verified on combined preview `4fbdb79a` and queued for integration. The full phone matrix remains open.

The target is iPhone 14, with 390×844 portrait, 844×390 landscape and a 390×720 browser-chrome case. Check phone WebKit and Chromium touch. Preserve gameplay, saved state and active drafts during rotation. The study is complex because the keyboard can obscure controls while the layout viewport and media queries retain their original size.

1. Reproduce the journeys from playable entry points, record keyboard pan and visible bounds, and retain native-scale captures.
2. Repair reproducible access failures within the relevant menu or viewport behavior. Add regression coverage at the production entry point.
3. Verify creation and onboarding, town dialogue, battle and query reference, fishing, workshop, foraging, taming, farming, commerce, equipment and optional developer tools. Record the matched checks and residuals before submitting the local source SHA.

Playwright exercises real browser hit testing, focus, input and rotation. The keyboard overlay, safe-area fallback and standalone presentation require separate emulation. Physical Safari keyboard animations, device system gestures and Home Screen browser behavior require a real iPhone.

## Reproduced defects

| Layout viewport | Visible height and top with simulated keyboard | Baseline SQL reference height in CSS pixels, Commands / Tables / Help |
|---|---:|---:|
| 390×844 | 320 at 35 | 43 / 37 / 0 |
| 844×390 | 138 at 17 | 37 / 0 / 0 |
| 390×720 | 265 at 0 | 43 / 9 / 0 |

These Chromium measurements include clipping by scroll containers and the visible rectangle. The compact layout puts all three reference tools on the same row. The regression taps Tables and Help without losing focus, then checks the original SQL and selection after every rotation. The separate table browser regression opens column lists and rows and verifies both insertion paths against the active exercise schema.

In both engines, the household farm Gold input lost visible space in all three tested viewports while retaining focus and its draft. At 844×390 with 138 pixels visible, the screenshot showed only a clipped Household Farm heading. The repaired sheet uses the available safe-area height, scrolls the focused field into view and keeps the HUD clear of the card. The regression types 23, rotates through all three sizes, dismisses the modeled keyboard and checks one persisted deposit result through the normal button.

Before captures live under `game/test-results/mobile-baseline` and `game/test-results/mobile-funds`. Follow-up captures include `game/test-results/mobile-ship-sql`, `game/test-results/mobile-funds-scroll`, `game/test-results/mobile-funds-webkit` and the 1280×800 fight in `game/test-results/mobile-shell`. These are local CSS-scale captures. The separate DPR 3 and standalone test verifies native backing size, rotation, resume and a zero-inset browser profile. Landscape sheet scrolling uses a browser wheel event in Chromium and panel scrolling followed by real hit testing in WebKit, where Playwright has no phone wheel input.

## Journey coverage and residuals

| Journey | Observed |
|---|---|
| Creation and arrival | Both engines retained the name and selection through modeled viewport changes, displayed Tamsin’s name choice in landscape and completed the Marigold rescue through the gangplank with visible controls. The arrival test now checks the current dialogue wording. |
| Combat and SQL | Chromium completed the damaging technique. The existing Tables test exercised real column and table insertions and opened row previews in both engines. It uses the real recovery action from a prepared saved roster, since the expanded task pool can offer different tables. |
| Fishing | Both engines passed the guided cast and post-hook SQL/result scenario. The separate free-fishing progression scenario failed before completing its selected fishing approach. |
| Foraging | Both engines passed the exterior plant and old saved plant coverage. |
| Workshop, taming and farm | Both engines passed equipment fabrication and progressed through taming SQL, a simulated write failure and the successful retry. The taming journey timed out on map readiness after reload. Chromium passed the workbench practical assignment on the scoped rerun. WebKit timed out at character entry. Both engines passed the household funds keyboard regression. |
| Commerce, equipment and tools | Chromium passed nearby vendor cancellation and settlement, shop item weights, bag equip, and the developer panel. WebKit had additional entry and journey failures in the broad pass. |

The broad exploratory sweep returned 18 passes and 16 failures. It overlapped the local rebuild late in its WebKit pass. The pinned repair regressions use an isolated build output. Full journeys in both orientations, nonzero hardware safe areas and a physical Home Screen run remain open.

## Farmers’ market fixture follow-up

At Tallyport’s Farmers’ market (981, 2115), the shared farm scenario picked the dry southern tile (981, 2116). That tile is across a casino wall. `Scene.farmReach` rejected the southern tile and accepted the east, north and west approaches. The fixture now uses production reach to pick a valid market approach. The existing player-facing contact and transaction assertions still run.

Both engines completed the farm journey through crop quantities, sale and reload on the final fixture. The earlier WebKit attempt reached the sale and timed out waiting for map readiness during reload. WebKit also completed the full guide, clover growing and tame-and-release journey. The Chromium attempt progressed beyond the market, then a Marsh Goblin entered combat before the clover query could open. The separate taming turn scenario retains the save and retry evidence above.

## Independent combined verification

The independent snapshot at `c89020d1` passed all six phone cases. Each engine repeated the native SQL and household funds scenarios, then created a character, ran SQL, navigated the bag, exported and imported a save, and reopened it. The combined release plan records this result. The ordinary save replay covers character persistence. The separate taming reload and WebKit practical workbench entry remain open. [Combined integration record](2026-12-08-combined-release-integration.md)
