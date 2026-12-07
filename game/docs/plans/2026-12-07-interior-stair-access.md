# Interior stair placement and traversal

Published December 7, 2026 UTC. [Building Access release record](../RELEASE_HISTORY.md#building-access)

- [x] Audit the existing 223 public and stock-residence floors.
- [x] Implement floor-aware stair entry, rendering and landing checks.
- [x] Retain the 452 previously reachable service and stair approaches.
- [x] Add a routinely discovered Haverly regression for off-centre movement and walking past a mouth.
- [x] Complete integrated collision verification and record the published revision.

At Haverly the old flight exposed 0.86 tile of tread through a 0.88-tile opening. The rounded-cell check could strand a player when one edge of the foot entered the neighbouring tile. The new tread is 1.28 tiles wide. A 1.65-tile trial narrowed the existing route past the stairs and was revised to retain that aisle. The new mouth checks actual movement direction and fractional foot position, then checks the destination floor before completing the climb. It accepts up to 0.075 tile of centering at a directed mouth crossing. The tap route uses the projected flight and approaches along the same mouth as held movement.

Measured Tallyport flights widen within the existing stair halls. The curved dojo and the bank retain their existing landings and links. Public stairs use a wider fit where the existing side aisle and both landings have clearance. The shallow Highwatch bank retains its east flight and reserves the counter-side turn to its cellar mouth. The Aldermoot poker stair keeps a one-tile flight beside the gaming floor and preserves the fixed chairs. Seven public flights retain one-tile treads. The Sunken Reed has a stepped upper footprint, Wool Market has a weighhouse service aisle, and The Waystone and The Blotted Page have narrow guest approaches along their western runs. The Copper Counting House and the Watch Counting House use compact cellar rooms with a single open approach around the counter. The remaining one-tile flight is the Council Card Room. The 42 public flights all passed a centreline round trip.

Walk-in estates try a wider fit against the east or west wall of both decks. Fit checks include existing furniture and avoid relocating that furniture. The legacy one-tile route remains available when the wider footprint conflicts. The saved Manor shelf keeps its original transform. That Manor retains its one-tile first flight and widens the second to 1.60 tiles. The unfurnished Manor and Castle fit 1.60-tile flights. The tested Great House keeps its one-tile route. Existing split-map estates retain their up and down interactions.

## Verification

Compare the runtime register with [the furnishing audit](2026-12-07-interior-furnishing-pilot.md#worldwide-review). Use the [stair check](../../test/interior-stairs-check.cjs) for the public flight inventory, Haverly input and reversal cases, and traversal on all 17 multi-storey estate blueprints plus a furnished saved Manor. Use the [interior capture](../../test/capture-town-interiors.cjs) for complete floor and service inventory. Captures use Chromium at 390 × 720 and 1280 × 800 and WebKit emulating iPhone 14 landscape. Physical iPhone verification remains open.

On the final local integration, desktop and portrait Chromium passed all 84 directed crossings across the 42 public flights. Desktop also passed all 17 multi-storey estate blueprints and a saved furnished Manor with its placement data intact. Haverly checks covered held movement and direct taps, both rail margins, reversal, angled entry and passing the mouth sideways. Desktop Chromium and emulated phone WebKit passed the measured Tallyport west-rail round trip and recovery ward stair restoration and return. The audit used explicit saved fixtures for these restoration cases. Physical iPhone testing remains open.

[Town design](../TOWN_DESIGN.md)
