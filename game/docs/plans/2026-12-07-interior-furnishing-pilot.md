# Interior furnishing pilot

Status is local pilot review. The base is `a21c46e38fb094f3a4771a5a4beb0561d512550f`.

The shared placement geometry gives an empty base a footprint, an oriented contact point and named support surfaces. A setting consists of individually positioned portable objects. The parent transforms both its surfaces and each supported object through quarter turns. Support checks use the whole prop footprint. Housing can supply its own item art and select one of four generic display footprints. All dimensions in this interface are in tiles. The world renderer converts elevation to metres for the town projection.

| Room | Runtime ID and floor | Purpose |
| --- | --- | --- |
| Tallyport Pilots’ chart loft | `civic-1`, `1` | Chart, instrument bench and solid-wall reference storage |
| Kell Crystal Archive Readers’ gallery | `civic-6`, `1` | Clear reading tables with open books, and a row of opaque-wall bookcases |
| Four Fords Waystone | `building-4-337-711`, `0` | Supper laid out beside the seated traveller, with a carpet around the table group |

- [x] Define the shared read-only geometry and use it from both town renderers.
- [x] Assemble the three pilot schemes with existing painted textures and prop cuts.
- [ ] Obtain the Coordinator’s review of matched phone captures.
- [ ] Complete the remaining furnished floors. Reconcile the runtime inventory with the existing 223-floor register, audit every catalog variant and capture the final gallery.

The review revision gives the navigator a larger chart, a brass compass on the table and a compass rose on an opaque wall bay. In Kell, the center is a five-by-five courtyard. Its 25 cells are excluded from the upper-floor walking mask. The reachable gallery holds a copying station with a lantern, paired bookcases and separate scroll storage.

The pilot uses local Chromium screenshots at the default gameplay zoom in a 390 × 720 phone viewport. Desktop captures show more of each floor. Physical iPhone verification is pending. The rollout remains subject to the Coordinator’s review.
