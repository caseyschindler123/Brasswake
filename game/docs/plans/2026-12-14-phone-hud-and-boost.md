# Phone HUD and SQL boost

14 December 2026 · Complex · Implemented locally · Verification pending

The main risk is treating an active repeating attack as a new order while the weapon recovers, or losing an unresolved SQL check. Keep the attack loop, targeting, mastery decisions, damage and costs authoritative in Combat. Only a player request can toggle repetition. Keep internal ticks and guided attacks on their existing settlement paths.

## Milestones

- [x] Put the world behind landscape safe areas. Keep the header controls, minimap, joystick and menus clear of the cutout. Reserve 24 extra pixels above the portrait HUD on installed iPhones, lower the action bar and joystick, and use two rows for Bag, Skills, Journal and Ledger when they fit. Preserve 44 px action targets, short viewport fallback, native keyboard handling and full-width scenery through rotation.
- [x] Depress Attack or Spark while repeating. A second tap, including during cooldown, stops repeat and preserves any charges. A required check raises the control and opens via Attack or SQL. Preserve guided gulls, resource exhaustion, target changes and manual approach.
- [x] Label optional SQL Boost, show metallic pressed feedback and sweep eligible actions only while armed. Use steady gold and counted diamonds for earned attacks. Keep retry and required messaging, reduced motion and eligible profession boosts. No bonus balance or eligibility changes.
- [ ] Inspect 390×720, iPhone landscape, desktop, reduced motion and animation playback. Test actual taps, required query recovery, guided battles, earned and failed refresh, workshop actions, menus and rotation. Check scope and live comparison. Preserve failures and verify fixes with local receipts and full CI.
- [ ] Record exact release approval, hosted verification and documentation closure. Keep physical device limits explicit. No changes to the separate HUD test site.

## Local review

The first Chromium run could not launch until the installed Playwright cache was selected. Chromium and WebKit then passed focused attack and SQL tests. Inspected the armed, earned, required, retry, desktop and simulated phone captures. Reduced the landscape rail height to make room for the menu above the home indicator. Rechecked rotation with both cutout positions and preserved the existing short-screen fallback. The standalone top padding uses the device signal. A physical phone established the 24 px setting on the separate preview. The integrated build still needs device confirmation.

## Full verification follow-up

[First verification](https://github.com/caseyschindler123/Brasswake/actions/runs/49454088548/attempts/1) found a one-pixel joystick shift when desktop Chromium enabled touch for pinch zoom. Reproduced the shift and moved the border rule to a viewport query. The exact bounds and desktop HUD checks now pass with the original assertions. The phone Chromium trace also showed a moving rival replacing Reid on the contact button between selection and input. The unchanged pier case passed locally. Include that case again on the successor. Publication remains pending.
