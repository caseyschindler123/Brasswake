# Phone HUD and SQL boost

15 December 2026 · Complex · Published and verified

The main risk is treating an active repeating attack as a new order while the weapon recovers, or losing an unresolved SQL check. Keep the attack loop, targeting, mastery decisions, damage and costs authoritative in Combat. Only a player request can toggle repetition. Keep internal ticks and guided attacks on their existing settlement paths.

## Milestones

- [x] Put the world behind landscape safe areas. Keep the header controls, minimap, joystick and menus clear of the cutout. Reserve 24 extra pixels above the portrait HUD on installed iPhones, lower the action bar and joystick, and use two rows for Bag, Skills, Journal and Ledger when they fit. Preserve 44 px action targets, short viewport fallback, native keyboard handling and full-width scenery through rotation.
- [x] Depress Attack or Spark while repeating. A second tap, including during cooldown, stops repeat and preserves any charges. A required check raises the control and opens via Attack or SQL. Preserve guided gulls, resource exhaustion, target changes and manual approach.
- [x] Label optional SQL Boost, show metallic pressed feedback and sweep eligible actions only while armed. Use steady gold and counted diamonds for earned attacks. Keep retry and required messaging, reduced motion and eligible profession boosts. No bonus balance or eligibility changes.
- [x] Inspect 390×720, iPhone landscape, desktop, reduced motion and animation playback. Test actual taps, required query recovery, guided battles, earned and failed refresh, workshop actions, menus and rotation. Check scope and live comparison. Preserve failures and verify fixes with local receipts and full CI.
- [x] Record exact release approval, hosted verification and documentation closure. Keep physical device limits explicit. No changes to the separate HUD test site.

## Local review

The first Chromium run could not launch until the installed Playwright cache was selected. Chromium and WebKit then passed focused attack and SQL tests. Inspected the armed, earned, required, retry, desktop and simulated phone captures. Reduced the landscape rail height to make room for the menu above the home indicator. Rechecked rotation with both cutout positions and preserved the existing short-screen fallback. The standalone top padding uses the device signal. A physical phone established the 24 px setting on the separate preview. The integrated build still needs device confirmation.

## Release evidence

[First verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49454088548/attempts/1) exposed a one-pixel joystick shift when desktop Chromium enabled touch. The border now follows the viewport dimensions. The original bounds check passed. A separate trace showed a passing rival replacing Reid between contact selection and input. The pier case passed again without changes. Moving contacts can still switch during interaction.

[The next run](https://github.com/caseyschindler123/Brasswake/actions/runs/49469106491/attempts/1) reproduced 33 changed pixels beyond the Bookbinder roof reveal on Linux WebKit. At the wider viewport, the renderer sampled adjacent pixels differently on a cached building layer. The fix consistently resolves nearest-neighbor ties when drawing 2× surfaces on the 3× canvas. It leaves world and hit coordinates unchanged. [The assembled WebKit probe](https://github.com/caseyschindler123/Brasswake/actions/runs/49483571033/attempts/1) passed both original roof assertions and the phone layout test.

[Final verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49485048398/attempts/2) replayed two cases on the original package. In the pursuit case, one Violet Imp reached the player while the tracked imp stopped at two tiles. In the sheen case, the 1.4-second sample caught the end of the sweep and its pause. A separate WebKit measurement at that starting position covered 10.75 percentage points in the short sample and 97.47 over a complete cycle. Both original checks passed on retry.

Casey approved the exact verified package. [Publication and hosted checks](https://github.com/caseyschindler123/Brasswake/actions/runs/49525296165/attempts/1) passed. A separate disposable Chromium session on the public game verified the portrait bar at 390×720, an 844×390 full-width stage with a two-by-two menu, Bag open and close, and a return to portrait. Physical iPhone status-bar clarity remains unconfirmed on the integrated build. See the [verified release record](../RELEASE_HISTORY.md#phone-hud-and-sql-boost) for package identity and totals.
