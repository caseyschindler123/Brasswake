# Estate façades and the enclosed Aldermoot keep

Rechecked main at 1ae1454 before development. The catalog has 33 walk-in designs. The first Tallyport cottage and revised single-roof castle are the selected camera references. The surface and upper-floor estate builders currently contain separate castle floor decisions. Existing layout-2 saves resolve art by blueprint ID.

## Implementation

1. Use the selected paintings for the first cottage and keep. Repaint the other 31 sellable designs in their town materials with the same raised, south-facing camera. Retain separate reviewed houses per tier. Inspect the contact sheet of all styles, fronts and entry apertures.
2. Register each façade and its opened entrance to its existing blueprint door tile and dimensions. Preserve the property, stairs, fence, stall assignments and economic rules on saved parcels. Use the existing art packer or a reproducible derivative with source receipts.
3. Make the 18×14 keep an enclosed furnished three-floor building. Check ground-floor central floor cells, all stair landings and the normal door cutaway. Preserve non-estate courtyard buildings.
4. Place a house through the normal purchase and placement actions. Set up multiple occupied physical stalls and a perimeter fence. Walk through the door, reload the occupied estate and capture the same property inside and outside at 390×720 and desktop. Open screenshots and check animal visibility, sill alignment and fence edges.
5. Run affected core and browser regressions, review final diff, reconcile gameplay and art guidance. Push the intended changes, monitor the exact-commit gate and verify the public build and a hosted estate visit. Record commit, run, date, HTML hash and verification limits.

## Status

All 33 closed paintings and refitted open doors were packed. The approved cottage and keep were reused. Each other house was repainted with built-in ImageGen. The first Aldermoot great house showed half-timbering. A second painting restored the regional pale limestone and blue banners. Reviewed all closed and open designs at reduced game scale and enlarged apertures.

The receipt in `arttools/walk_in_estate_sources.json` records original filenames, both SHA-256 values, foundation, aperture and the existing door tile. The 33 individual open-leaf inputs come from the packed walk-in doors in main at 1ae1454. The raw input archive is local at `C:/Users/CaseySchindler/.codex/visualizations/2026/11/30/01a22af0-d277-77b3-a2c5-9cbecd6bbe95/estate-camera-review/production/sources`. This path is a recovery dependency. Repack from the repository root with `node arttools/walk_in_estate_art.cjs <archive> <sharp module directory>`.

Local verification passed 40 estate, farm, building and interior tests, the complete packed-art check and the game build. The normal architect, pack, placement, land expansion, stall purchase and tilling flow was exercised. The fixture supplied a pony and marsh hart. Both persisted in separate stalls after reload. The surface castle entrance, enclosed central floor, two stair flights and restore passed. All six focused cases passed at 390×720 Chromium/WebKit and desktop Chromium. Opened both cottage views and the castle captures. Phone coverage is emulated. Released and independently verified at 02:35 UTC on December 4. The public walk restored both animals on the same 86-tile parcel, showed the furnished inside and outside, and crossed the painted threshold with the native joystick. [Release record](../RELEASE_HISTORY.md#square-on-estate-façades-and-aldermoot-keep)
