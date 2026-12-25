# Close-range mountain relief

## Casey’s visual approval

**Casey approved the matched in-game rendering on December 24, 2026 UTC.** The approval covers the seventh rebuild at `c138143b30307d6c397c5a7c7129e6d76f839105`, as shown at normal player scale on phone and desktop. The redesign can be considered for the release after the urgent hotfix once the coordinator has selected and verified the assembled source. The current hotfix retains its road and collision corrections and its existing verification scope.

The earlier study at `e910e3c2d1f7c8bff4d0c397e22b764442415356` retains its four local material samples, including both v6 controls. The approved comparison is the seventh in-game rebuild described in [the rebuild review](#in-game-rebuild-review).

The matched scenes cover the north Tallyport bend `(1013, 2005)` and nearby shoulder `(1026, 2013)`, plus the Highwatch gap `(1799, 352)` and saddle midpoint. The release check still covers the assembled source, including movement at the road and gap, cold arrivals, warm frame pacing, patch residency and the applicable browser profiles. Use a separate browser slot when the coordinator assigns it. Material changes to the approved appearance need a new visual review.

## Scope

Complex. A change to projected relief can obscure a walkable pass, lose regional character or add cold frames on phones. The prototype is on a separate child of `89a35fc844d6f8a21ae05d74ed8862d59efae8ca`. Visual parity and browser performance are pending. The coordinator owns visual review, integration and release.

## Method

Use the final stamped rock cells as the support for a shaded surface. Build the height and lighting from the footprint and stable world coordinates. Give each region a characteristic slope and use local samples of the existing stone paintings. Taper exposed edges at the same tile divisions that block movement. Keep low slopes and ledges off the finished road and its landings. Use the existing depth and reveal paths for a traveler behind rock. Whole-range art stays available to the map and art library.

Keep the height visual. Surface elevations, dry approaches, roads, collision, route data, cave placement and save data retain their current sources. Bound preparation and reuse of the rendered surface. Keep other scenery and gameplay systems under their current owners.

## Milestones and checks

1. Prototype the Tallyport bend at `(1013, 2005)` and full Highwatch saddle with the existing stone, vegetation and props.
2. Check the actual road pixels and the solid stop beside it, an open Highwatch gap and the Cinderwick run. Verify that collisions and all fitted route results match the hotfix.
3. Compare all eight regions against the original atlas at actual phone scale. Inspect seams, shoulder spacing, brown and green transitions, snow, volcanic contrast, cold arrival and frame pacing. Record any art gaps separately.
4. Preserve the original terrain, routes, entrances, cave and native movement cases. Coordinator coordinates browser verification across both phone engines and desktop, and owns inclusion in a release.

## Prototype evidence

- Twenty-two focused Node tests pass. The mesh shares vertices at tile edges in all eight regions and places exterior corners on grade, including both edges of a gap.
- The source replay found 205 ranges across the eight regions. The Tallyport model at `(1018, 2014)` fits beside the road at `x=1014, y=2003–2005`. The Highwatch model at `(1783, 377)` leaves the interior gap at `(1799, 352)` uncovered. The browser check samples the open gap and nearby painted rock separately.
- The Highwatch saddle's middle at `(1622, 742)` has only two fitted rock pieces within 20 cardinal steps. The five-cell boulder three tiles away matches the small island in the old frame. The prototype treats it as local relief and keeps its existing contact. The walkable map limits how densely this exact stretch can be framed with rock.
- The production prototype uses the already loaded stone atlases and the existing reveal scratch. It adds zero raster surfaces. Meshes are retained only for the current view, with a cap of 12 shapes and 18,000 triangles. The existing opt-in rock audit reports cold and warm mesh work, retained triangles and texture draws.

## Capture route

Record the Tallyport bend around `(1013, 2005)` from both travel directions. Keep the visible roadside shoulder and the fully open road in frame. Record the full Highwatch saddle between `(1598, 753)` and `(1646, 730)` in both directions and pause at `(1622, 742)`. Sample the open Highwatch gap at `(1799, 352)` separately. Measure the existing phone profiles and compare timing and visibility under the same settings. Open the daylight captures before claiming visual parity.

## Silhouette and material revision

Four phone Chromium probes passed on the first integrated prototype. The captures exposed pointed tile centers, mirrored texture diamonds and sharp transitions at the toe. Replace the tile fans with a continuous height field that shares edge samples. Ease the height into the ground and limit the rise beside a road so the projected face stays on its footing. Use the existing terrain materials without reflected samples. Add small, irregular scree inside the measured edge. Standalone peaks, ridges and boulders use the local surface too. Keep the authored arch aperture.

The visual test now masks the full range layer in the existing opt-in audit and compares composited pixels. It still requires zero stone pixels on the road and at the Highwatch gap center, and positive stone coverage on the adjacent flank. Twenty-three focused Node checks passed. Repeat the integrated captures at the saddle middle and far end, the Tallyport bend, the Highwatch gap and the adjacent road edge. Review softened boundaries, remaining hard edges, retained geometry and frame pacing before release.

## Side lighting and selective clearance

The second integrated preview kept the inner gap clear, but the faint outlines and similar ice or paving textures hid the difference between solid rock and the pass. Increase the slope rise, light the exposed stone from the side, darken the joints and toe, and use a tighter grain on the face. Use separate regional highlight and shadow colors and stronger scree shadows to show which rocks rise above the path.

Limit the raised surface along the projected road and walkable gap, using the final travel cells and their elevations. Merge the protected bands before clipping. This leaves room for the rest of the face to rise. The measured visual rise of the sampled Tallyport range increased from 24.2 to 39.7 logical pixels. The sampled Highwatch range increased from 52.2 to 75.9. The source replay found no projected relief at the three Tallyport road centers or the Highwatch gap center. Terrain and collision hashes still match the hotfix, and all 135 route audits passed.

The opt-in audit adds the number of retained clearance intervals to the existing mesh counters. The two sampled ranges needed 128 and 88 intervals. There is no new raster surface or bitmap cache. Phone frame pacing, the actual silhouette, and the pixel-level road and flank assertions await the next integrated capture. The fixed saddle still has sparse rock at its midpoint, and the full per-pixel lighting of the design mockup is outside this vector renderer.

## Raster relief and warm drawing

The third integrated preview restored height but exposed large triangle facets and hard dark bands. Its matched phone Chromium stationary medians rose from 16–17 ms on the road-clearance control to 31–34 ms at the dense range and gap samples. The saddle control stayed at 17 ms.

Replace the triangle-color overlays with a sampled relief surface. Interpolate terrain normals over the existing height field. Apply the design study's warped strata, broken cracks, directional light and small-scale shadow to the material. Snow favors the gentler Highwatch shelves. Moss, slate, dry sandstone and basalt use separate material behavior. Feather the toe into the existing ground and retain the scree at the surveyed base. The protected-road and gap masks still apply to both the warm image and the cold fallback.

Only camera-visible 64-unit patches are rasterized, in a bounded cold slice. The cache uses at most 48 canvases of 80 × 80 pixels and one reusable scratch allocation. The combined canvas and scratch backing limit is 1,410,592 bytes, about 1.35 MiB. Geometry is charged separately against the existing 18,000-triangle limit. The renderer blits the same patches at a stationary camera, including when it rebuilds the small reveal area. Offscreen patches age out and the free pool keeps at most four canvases.

The source-only comparison uses the exact material shader on the fitted Tallyport, Highwatch and Haverly footprints. It shows continuous highlights, erosion and feathering in place of the third preview's flat triangle bands. Matte backgrounds omit the game camera, vegetation, weather and character. The seeded source replay preserved the world and all 135 routes. In the canvas-stub replay, the last 36 stationary frames at each of the Tallyport bend, Tallyport flank and Highwatch gap had zero mesh construction, zero patch generation and zero pending patches. Neither replay measures browser paint time. Rerun the matched phone measurements and open the integrated captures before calling the revision visually ready.

## Grain, toes and patch borders

The fourth integrated preview recovered stationary pacing to 16–18 ms and kept the gap open. Its broad stone looked soft next to the game scenery, and the desktop Highwatch gap revealed hard horizontal joins. Keep the existing coarse relief solve and finish each patch once with high-frequency world-stable grain, small mineral highlights and a little of the existing ground material clipped to the stone alpha. Weathered streaks add color variation and soften the rock toe in short lengths.

Each finished patch includes a neighboring-sample gutter. The previous shader's actual range assembly matched a contiguous raster in a source comparison. The new finished assembly also matched, including the shared samples. For the remaining in-game joins, preserve that sampling margin through the scaled draw and ease the height cap near protected ground. A hard cap can put many tall vertices at the same projected height. The two legacy arches at `(1801, 346)` and `(1802, 347)` use one cooler texture in Highwatch and retain their authored openings.

The backing limit remains below the prior 1,410,592-byte allowance, including the shared 19,200-byte arch. Narrow views allow 36 canvases at 90 × 90 and use at most 1,408,928 bytes including scratch. Wide views allow 43 canvases at 82 × 82 and use at most 1,393,552 bytes including scratch. Warm drawing still uses one blit per visible patch. Confirm the finish and joints at the same phone region samples and desktop gap, then repeat the matched timing review.

## Dense camera patch residency

The fifth desktop capture had six permanently pending draws at the Highwatch gap and showed the flat fallback along the bottom. The logical viewport qualified for 36 canvases even though the visible rock needed more. Two further desktop sites in Kell and Highwatch also had pending draws after 36 frames.

Size patches against distinct visible mesh slots after each visible mesh has reported its demand. The reveal pass can visit the same slot an additional time. Keep the 1,410,592-byte backing ceiling, including the scratch storage and Highwatch arch, and reserve a full backing for the image upload. When detail falls below the coarse solve density, sample both layers at the lower density and keep the projected road clearance clip on the composited face. Compare split and continuous rasters at both equal and finer finish densities, including the outer samples. Recover fine detail after a viewport change settles or when relief leaves the view.

In the Node replay with actual fitted world shapes and canvas calls stubbed out, the prior revision left 14, 9 and 138 draws pending indefinitely at the Kell and Highwatch desktop sites and a deliberately wider Highwatch gap. The adaptive revision resolved all of them, with 47, 43 and 97 distinct slots. The wide view settled at frame 37 with a single resizing step. Its repeat draws reused the same 97 slots. The last 36 stationary frames of all nine source controls had zero pending patches and zero mesh or patch construction. The highest estimated backing use was 1,402,592 bytes. The desktop gap replay at the nominal viewport did not reproduce the reported in-browser count. Recheck the actual desktop captures for pending work, remaining joins, road coverage and pacing before release.

## Tallyport and Highwatch material studies

The integrated v6 desktop pass had zero pending patches at all eleven sites. The approved relief studies show pale fractured limestone and irregular moss at Tallyport, and overlapping sunlit snow shelves above blue-grey exposed faces at Highwatch. The v6 captures still show similar soft furrows in both places. Keep this follow-up separate from the urgent fix.

Try the reference's broad displaced stone plates, local fractures and uneven directional shading on Tallyport and Highwatch only. Keep the existing painted footprint, route protection, terrain and cache limit. Compare same-scale material samples at the Tallyport roadside and Highwatch gap before applying the approach to other regions. The sparse saddle midpoint is a traversal control. More flanking mountains at that exact point would require revisiting the fitted world layout. The controlled samples precede any integrated art approval.

The source samples center on `(1026, 2013)` and `(1799, 352)` with v6 controls on the same matte backgrounds. Limestone uses broad warm shoulders crossed by shallow fractures and green shelves. Highwatch uses interrupted snow shelves with exposed lee faces, with a second and third height step where the surveyed rock is deep enough. The sampled visual crests rise from 39.7 to 42.7 logical pixels at Tallyport and from 75.9 to 84.4 at Highwatch. Rock geometry retains the same triangle counts and uses the same backing ceiling and clearance masks.

The 26 focused checks pass, including padded split and continuous material samples at both resolutions in both regions. In the fitted world replay, all 135 routes passed, world hashes match the prior hotfix, and the sampled north road and center gap remain clear. The Highwatch range's 32,400 compared raster samples match the contiguous render exactly. Three stationary source probes report zero pending patches and zero warm rebuilds. The matte proofs omit scenery, final scene composition and browser timing. Review both sites in game before expanding the material or accepting it for release.

## In-game rebuild review

Casey rejected the first matched phone and desktop captures because the close-range faces looked blurry and the long, hard edges looked unnatural. The images remain review evidence. Rebuild the two material treatments before planning a regional rollout. Three independent reviews cover the reference art, rendering and projected terrain boundaries. Repeat the in-game comparison after each substantial design change and use the same road, gap, open-ground and blocked-ground controls. Keep the personal approval hold in force.

Review the surfaces at native gameplay scale alongside nearby ground and props. Look for varied overlapping shoulders, fine stone detail visible at the final render scale, interrupted ground contacts, readable road clearance and a believable depth transition between the player and the face. Preserve the existing fitted cells and backing-memory ceiling. Check the foreground with the reveal in use and distinguish aliasing at an image join from a straight silhouette near a route. Record timing and any remaining geometry or device limits with the next comparison.

- The first rebuild replaced the periodic veins with displaced plates. The routes remained clear, but the captured plates still looked like large rounded cobbles and the shoulder stayed soft.
- The second rebuild stretched the shelves, added native ground texture and stone dressing, and feathered the protected side of the fit. Highwatch looked more like a pass. The Tallyport face still read as a continuous wall. The long diagonal aligns with the projected terrain edge, and none of the warm patches were pending. This preview also recorded higher dense-view frame times and needed another pass before art review.
- The third and fourth rebuilds tried a few native face samples and then wider samples with stronger contrast. The pass remained visible and the small stone clusters read at player scale. The small number of samples left most of the visible Tallyport face soft. The 240-pixel desktop edge investigation found raised rock with full clearance coverage along most of the line. The later part of the line follows the fitted rock edge. The design can lower and recess that raised silhouette while respecting the same blocked ground and hard route mask.
- The fifth rebuild applied that inward-only setback and tried broad authored color in the resident patch backing. The scout pixels moved inward by up to 11.55 desktop pixels, with protected samples still fully transparent and the blocked controls fully painted. The wider material failed visual review because enlarging its backing also softened its stone detail, and the more obvious sample edges looked pasted. The next rebuild keeps the broad color faint and uses direct native rock structure near the visible front.
- The sixth rebuild drew sharper fragments directly from existing ridge paintings. The lower toe read more naturally, while isolated fragments above it still looked pasted onto the softer wall. The seventh rebuild reserved a denser backing only for settled, sparse Tallyport views and returned the stone material to the feathered surface. All eight settled samples finished without pending patches. The measured 1,410,592-byte backing ceiling and exact fitted route mask still apply. Highwatch retains its prior adaptive backing and narrower native detail treatment.
- The eighth comparison increased the limestone blend while keeping shape, camera and light matched. It emphasized vertical color bands and did not improve the form enough to keep. Retain the seventh rebuild for personal review. The Tallyport backing measured 144–160 pixels per patch on phone and 112–144 on desktop. The existing art still reads softer than the foreground pavers, the Tallyport back edge retains a straight stretch, and Highwatch keeps some repeated snow bands. Compare the in-game captures before considering further regional work.
