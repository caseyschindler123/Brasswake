# Interior furnishing pilot

Status is worldwide local review. The base is `a21c46e38fb094f3a4771a5a4beb0561d512550f`. The coordinator approved the amended three-room pilot before the wider pass.

The shared placement geometry gives an empty base a footprint, an oriented contact point and named support surfaces. A setting consists of individually positioned portable objects. The parent transforms both its surfaces and each supported object through quarter turns. Support checks use the whole prop footprint. Housing can supply its own item art and select one of four generic display footprints. All dimensions in this interface are in tiles. The world renderer converts elevation to metres for the town projection.

| Room | Runtime ID and floor | Purpose |
| --- | --- | --- |
| Tallyport Pilots’ chart loft | `civic-1`, `1` | Chart, instrument bench and solid-wall reference storage |
| Kell Crystal Archive Readers’ gallery | `civic-6`, `1` | Clear reading tables with open books, and a row of opaque-wall bookcases |
| Four Fords Waystone | `building-4-337-711`, `0` | Supper laid out beside the seated traveller, with a carpet around the table group |

- [x] Define the shared read-only geometry and use it from both town renderers.
- [x] Assemble the three pilot schemes with existing painted textures and prop cuts.
- [x] Obtain the Coordinator’s review of matched phone captures.
- [x] Reconcile worldwide scope and compare the entry and service routes against the approved pilot.
- [ ] Complete the final worldwide visual review before release selection.

The review revision gives the navigator a larger chart, a brass compass on the table and a compass rose on an opaque wall bay. In Kell, the center is a five-by-five courtyard. Its 25 cells are excluded from the upper-floor walking mask. The reachable gallery holds a copying station with a lantern, paired bookcases and separate scroll storage.

The pilot uses local Chromium screenshots at the default gameplay zoom in a 390 × 720 phone viewport. Desktop captures show more of each floor. Physical iPhone verification is pending. The rollout remains subject to the Coordinator’s review.

## Worldwide review

The runtime register contains 25 Tallyport floors, 21 in each of the six other regional towns, and 72 in Aldermoot. The register includes stock furnished homes, lofts and cellars. Player-owned homes and closed exterior lots are outside this register. Kell’s courtyard and other non-walkable openings are excluded from upper-floor fit.

The placement pass uses the existing room purpose, resident or service and only adds blocking fits where all pre-existing approaches survive outside their own reservations. The regional civic rooms distinguish reed sorting, fleece weighing, harness repair, ore intake, collections and weather records. In compact sleeping rooms a rug or a wall detail can occupy the available space without reserving a walking cell. Installed game stations, stall fixtures, scales and trade machines keep their dedicated art and interactions. Loose books, map rolls, meals, cups and work tools use named tabletop support. Generic cases face the aisle and attach to an opaque bay. Original storage that cannot attach becomes a low chest in the prior reservation. The register records every optional fitting skipped for space and every legacy tray without a suitable host.

The gallery review puts the guest bed and bedside light in the same visible sleeping area. Larger stock residences distinguish sleeping, sitting and reading areas. At the Wool weighhouse, storage gathers beside the work surface and above-floor cutaways hide ground-level street lamps underneath the slab. Measured Tallyport floor purposes come from the surveyed room names.

For evidence, the fixture enumerates the actual runtime floors and captures the game at 390 × 720 and 1280 × 800. The route report compares every registered indoor entrance or floor landing with the pilot revision and samples reachable service and stair approaches. It records new fixture reservations, uncovered disconnected cells, prop fit, and wall contact. The [capture script](../../test/capture-town-interiors.cjs) and [gallery indexer](../../test/index-town-interiors.cjs) reproduce the local evidence.

Local comparison covered 231 entry routes and 452 reachable service or stair approaches across 223 floors. The report found no newly disconnected walkable cells, lost approaches or unsupported props. All seven regional workshops place their hand tools on a supported surface within the existing layout.
