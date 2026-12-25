# Swimming below high river bridges

**Complex · December 23, 2026 · [Verified December 25 with Living Wilderness](../RELEASE_HISTORY.md#living-wilderness).** The same coordinates can mean a pedestrian on the deck or a swimmer in the channel. Losing that distinction on a movement step or character restore changes stamina, position and safety.

1. Reproduce the blocked approach on a generated fixed bridge. Check the [original bridge design](2026-12-08-fixed-river-bridges.md), current, depth, movement collision, camera and save paths.
2. Use the existing stepped wet cells and water footing to keep an unmounted traveler at river level. Apply normal depth and stamina. Preserve dry ramps, decks, other obstacles, boat clearance, the moving Market bridge and low crossings. Keep the save format.
3. Check upstream and downstream movement, both levels on reload, real input, water costs and deck approaches. Review 390×720 and desktop views, run focused tests and inspect the actual release selection. Retain failures and record the local handoff. Include this work in the Living Wilderness release.

## Verification and release

The original North Street approach failed at the deck edge in desktop Chromium. Its regional grade blocked the crossing and the ordinary deck sample returned a dry walk. The lower level now follows only the wet part of a fixed high span from the water. The existing swim and wade markers preserve depth during scene restoration. Walker, boat and default map queries keep their original level.

The generated map has 18 fixed crossings. Harbour bridge has shallow lips, so an initial survey looking for a fully deep straight path there failed. Check both directions over connected water at actual depth, including shallow transitions. The other 17 spans also have continuous deep lanes. The native tap regression checks one deep route both ways, stamina, same-position scene restoration and pedestrian edge protection. Focused checks cover mixed depth, current, saved footing, mount rules and the drawbridge. Reviewed desktop Chromium and 390×720 phone WebKit images at both levels. WebKit is emulated. This evidence does not include a physical phone, full account relaunch or hosted verification.

**December 25 · Integrated locally.** [Living Wilderness checks](2026-12-23-living-wilderness.md#december-25-local-verification) now cover the 18-span survey and North Street swimming both directions with desktop Chromium and emulated phone Chromium and WebKit. The integrated source passed local review, CI and hosted checks. Both water and deck levels were checked locally.

See [crossing rules](../WORLD_ROUTES.md). The [release record](../RELEASE_HISTORY.md#living-wilderness) links the shipped source and verification.
