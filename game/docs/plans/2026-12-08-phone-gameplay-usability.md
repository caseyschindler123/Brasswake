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
| Workshop, taming and farm | Both engines passed equipment fabrication and the household funds keyboard regression. Chromium passed the practical workbench scenario. WebKit passed the practical workbench and exact taming-turn recovery on the final bundle. The earlier runs exposed entry and map-readiness timeouts. |
| Commerce and equipment | Chromium passed nearby vendor cancellation and settlement, shop item weights, and bag equip. An independent WebKit run verified buy, cancel and confirm sale, unequip and re-equip, and restoration of the purse, equipment and dialogue choice at 390×720 and 844×390. |
| Developer tools | The older localhost `/__dev` playground ran an equipment command without changing the ordinary save. The production character-list Developer Mode opened the practice picker, ran real SQL in a temporary character, exited to the title, and preserved ordinary saves and preferences in WebKit. |

The broad exploratory sweep returned 18 passes and 16 failures. It overlapped the local rebuild late in its WebKit pass. The pinned repair regressions use an isolated build output. Full journeys in both orientations, nonzero hardware safe areas and a physical Home Screen run remain open.

## Farmers’ market fixture follow-up

At Tallyport’s Farmers’ market (981, 2115), the shared farm scenario picked the dry southern tile (981, 2116). That tile is across a casino wall. `Scene.farmReach` rejected the southern tile and accepted the east, north and west approaches. The fixture now uses production reach to pick a valid market approach. The existing player-facing contact and transaction assertions still run.

Both engines completed the farm journey through crop quantities, sale and reload on the final fixture. The earlier WebKit attempt reached the sale and timed out waiting for map readiness during reload. WebKit also completed the full guide, clover growing and tame-and-release journey. The Chromium attempt progressed beyond the market, then a Marsh Goblin entered combat before the clover query could open. The separate taming turn scenario retains the save and retry evidence above.

## Independent combined verification

The independent snapshot at `c89020d1` passed all six phone cases. Each engine repeated the native SQL and household funds scenarios, then created a character, ran SQL, navigated the bag, exported and imported a save, and reopened it. [Combined integration record](2026-12-08-combined-release-integration.md)

At `5243e001`, the independent WebKit receipt records a 72g purchase from a 500g purse. Cancelling preserved the purse and inventory. Confirming a 10g spare ring sale left 438g. The bought item was unequipped and re-equipped through Bag, then the exact item and purse survived reopening. Tamsin’s name and hometown choices survived reload to the recognition checkpoint. The reviewer used the localhost `/__dev` playground and Playwright-assisted scrolling.

## Serial WebKit rerun on the final asset bundle

The immutable `4da98c1d` build matched the independent production HTML SHA-256 `7469977bd1e918e6824a6d21011bea098fcf67e15b4efd57b00ee78bbe98246a`. The subsequent integration at `a90a6474` changed this study only. Playwright ran the three existing cases with one worker and zero retries. All passed in 4.2 minutes.

| Case | Prior failure | Final rerun |
|---|---|---|
| Practical workbench | The 15-second `#title` hidden assertion expired during character entry before the contact. | Passed in 50.5 seconds total. The bench accepted the SQL, left the assignment open on the craft failure, and awarded 7 XP and one crafted item after success. |
| Marsh hart reload | The 15-second `Scene.pos() && !Scene.debug().map.pending` assertion expired after reopening the saved character. | Passed in 1.2 minutes total. The case retained the failed-write guard, successful retry, ordinary reload, exact pending exercise and taming-state assertions. |
| Public Developer Mode | The independent `/__dev` replay exercised a different entry point. | Passed in 2.2 minutes total at 390×720. The production character-list button opened practice. The player ran SQL, reset and exited, and ordinary save and preference fingerprints were preserved. A separate DPR 3 WebKit touch probe tapped the title entry, opened Open SQL, ran the sandbox query for result 5, and exited at 390×720, 844×390 and 390×844. Ordinary local-storage keys and values matched exactly after every exit. |

The earlier workbench and taming failures came from readiness deadlines on the `4fbdb79a` preview and its local keyboard-repair build. Their unchanged assertions passed on the final bundle, with working ordinary entry and restore. The earlier startup delays remain intermittent. Physical keyboard behavior, device safe areas and Home Screen presentation remain unverified.
