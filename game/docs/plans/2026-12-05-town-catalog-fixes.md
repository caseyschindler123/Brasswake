# Town catalog fixes

**Released December 6, 2026.** See the [regional release](../RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion) for exact verification and the [town design guide](../TOWN_DESIGN.md) for current practice.

The town catalog pass starts from the integrated review build `cf3a16a`. The coordinator owns publication.

| Issue | Build decision | Acceptance |
| --- | --- | --- |
| T1-02 | Use a wall-mounted solid plaque west of a south door or north of an east door. Fit a clear bay. Relocate the obscured Tallyport board to an open street position. | Both orientations and every public service sign audited for the side, attachment, openings and common camera positions. Board remains reachable and visible. |
| T1-03 | Seed public shutter states by building, wall, floor and bay. Allow fully closed shops and partial opening. | Real closed leaves occlude the live aperture. Compare occupied and street views, roofs off and on. |
| T1-06 | Attach the dojo plaque to its wall below the eave, with an iron bracket and depth. | Compare the measured round frontage and ordinary service signs. |
| T2-04 | Replace the flat arrow assembly with complete projected signpost variants for all sets of cardinal directions. Put the north board below east. | Keep route directions and tap behavior. Inspect arrow order and visible post foot. |
| T4-05 | Select a clear signpost position away from the bookseller's projected space. | Portrait image shows both whole objects and distinct reachable targets. |
| T5-03 | Route architects through the existing painted human renderer and stable identities. | Bram Voss and all named architect sprites resolve. Audit other service humanoids for fallback art. |
| T6-01 | Move the lapidary bench to the level 2 × 1 bay at (615,433). | All supports sit at one elevation. Walk the stair both ways and verify service and nearby door access. |
| T6-03 | Fit a counter, rear drafting worktop with plans and scrolls, and visible wall drawings. Feather exposed cobbles into the adjacent trail material with a continuous world-coordinate mask. | Record the reachable vendor, route and visible fittings. Inspect both curb orientations. |
| T6-06 | Make the training hall's full floor readable from its occupied position. Move the neighboring roof obstruction with explicit safe remap if pose and depth cannot solve it. | Enter normally, inspect the whole round footprint, and preserve neighboring entry and stair routes. |
| T7-02 | Gate roof-hidden fittings with their owning venue and place distinct painted rock clusters. | Gongs and buckets stay inside the occupied outline from the street. Inspect bare and snow-sheltered clusters. |
| T7-03 | Apply the architect appearance and fitted drafting room to Runa Pine. | Native portrait and service access verified. |
| T7-05 | Review actual directional signpost silhouettes and consistent physical board thickness everywhere. | All heading-set combinations project from painted faces, with separated arrows and meaningful depth. |
| T8-03 | Apply the architect appearance and fit shelves and a drafting desk to Iona Vale's shop. | Native room, service interaction and stable sprite. |
| T8-08 | Furnish the Council Palace with a working reception, files, council table and seats around the ceremonial aisle. | Enter and exit by native controls. Inspect chairs, storage, paths and wall depth. |
| H6-02 | Add two distinct authored Kell giant mushroom silhouettes with exact foot anchors. | Side-by-side source, actual terrain and estate gameplay, alpha and offline integrity. |
| All towns | Review roof overhang and edge finish, shallow/deep windows, fittings by room purpose and service, walkable route transitions and supported props. | Inspect all eight towns and inventory every service interior and its staff. Record exceptions with specific proof. |

Capture the original and after views by catalog ID. Preserve raw generated image filenames in the evidence archive and record material sources and exact prompts. Run focused route, cache, aperture, sign and appearance checks on desktop Chromium and portrait WebKit with one worker. Update the town guide and source records. Keep runtime visuals, notes and local queue status verifiable individually.

## Decisions after visual review

Each architect retains a real accessible counter and gains a plank drafting worktop, rolled maps, a working reference chart and pinned floor drawings on the rear wall. Their projection fits within the perimeter row so the entrance and standing squares remain available. These surfaces participate in the bounded regional cache and clip through open apertures with the rest of the room. The cache verification now inspects the floor raster the diagonal renderer uses and independently checks the regional surface and roof budgets.

At Kell's Training Hall and the architect workrooms, the occupied cutaway clips neighboring roof strips at the registered outline of the room. The parcels and street approaches remain in place. At the Council Palace, the 13 added fixtures include a timber council table and paperwork, seating, reception counters, document storage and writing stations. The ceremonial route retains an open strip from the public entrance.

The shared landscape atlas adds an olive shelfcap and a russet inkcap in Kell and four boulder clusters in Highwatch. The estate comparison uses a matched legal site at (635,484). The original housing catalog shows a different estate parcel. [Scenery sources and replay](../reference/town-catalog-scenery-sources.md)

## Local review evidence

The native runtime sweep entered 181 rooms across the eight towns. It checked all 109 service mounts against their real door side and rendered all 15 direction sets for each regional post style. Every human in the final 594-actor sample resolved through the painted renderer. The unstaffed Haverly cottage at (571,788) retains its empty floor.

The gallery and issue checklist are archived in `work/regional-batch/world-evidence/catalog-fixes`. They include the eight architect interiors, a 390-pixel Council Palace capture, and an exact-position comparison of the Kell mushroom art. The Palace measurement recorded 30 warm draws with a 9.8 ms median and 18.9 ms 95th percentile on the local Chromium host. It is a draw-submission measurement. Regional surfaces are bounded at 8 MiB, roof rasters at 16 MiB, and window preview bands at 3 MiB.
