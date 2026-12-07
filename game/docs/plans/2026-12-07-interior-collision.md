# Interior collision

Status on December 7, 2026 — planned for the Building Access release.

- [x] Reproduce Haverly upper dojo contact on baseline `3ccdbbb4`. A held joystick stopped about 0.16 tiles from the outer edge. The painted inner face is 0.13 tiles inside that edge.
- [x] Reproduce overlap at the upper dojo bookcase whose front is at local y = 0.753. A build with oriented collision stopped the hero's foot center at y = 0.914 from the front and x = 6.950 from the right.
- [x] Inventory 181 public buildings and 223 floors. Verify the Haverly wall and both faces of the bookcase in Chromium and WebKit. Cross the Haverly training mat under held joystick input.
- [x] Compare quarter-tile reachability with the baseline. All 223 candidate floors have a starting position accepted by the continuous collision query.
- [x] Replay the connected-floor scenarios in Haverly, Kell and Highwatch after resolving overlap from the departing deck.
- [x] Recover the Crucible and Warm Hearth keeper approaches with a quarter turn of each dining table. Confirm the eight wall charts and eight shopkeepers through the existing browser scenarios.
- [ ] Verify occupied-floor wall and mounted case collision, including the 223 public floors and normal controls.
- [ ] Reconcile floor furniture and legacy placement reservations with the painted footprint. The first trial identified approach losses in the Harbour Workshop, regional guildhalls and shops, Kell Map Room and Aldermoot's poker gallery. Preserve stairs, service reach and tight routes while correcting visible base contacts.
- [ ] Verify estate and dungeon routes, old-position restore, frame cost and the integrated stair and rendering changes.
- [ ] Link the verified publication in [Release history](../RELEASE_HISTORY.md).

The floor query takes a room, its venue where applicable, successive foot centers in local tile units and a radius. World callers adapt their actor coordinates at the boundary. Painted regional walls and collision share the same thickness. Supported props and rugs have no floor-level polygon. The release owner verifies the combined candidate.

## December 7 implementation decisions

- Keep fitting reservations for room generation. Runtime callers use the painted ground footprint where the fitter recorded a mapped reservation. Fixed terrain, gallery wells and stair state retain their existing collision.
- Treat the two sides of an occupied wall as part of the same solid strip. Preserve the aperture and the original interior interaction treatment for service counters.
- Move the Harbour Workshop anvil to the south of the cart opening. Preserve aisle clearance at compact shop chests and the regional bank desk beside a cellar approach. Turn the Crucible and Warm Hearth dining tables to clear the aisle to the keeper.
- On a regional flight, ignore furniture on the departing deck only while the foot circle is inside the painted opening. Keep perimeter and partition collision active. Tallyport's measured west stair uses the stair owner's mouth adjustment.
- Use the legacy sprite anchor for isolated estate rooms. Keep player-placed objects on their transformed floor geometry and update the lookup when the household record changes.

The public inventory counted 208 mounted bookcases, 118 catalog desks and tables, 28 fitted beds, 297 other sprite fittings, 83 measured solid fittings, and 177 legacy chest substitutions. The flooring controls include 83 regional carpets and 14 training mats. Loose display items, supported props and hidden replacements have no separate solid footprint. The measured wall survey and stable gates retain their dedicated collision. Combined verification covers the stair transition and remaining visual occlusion.
