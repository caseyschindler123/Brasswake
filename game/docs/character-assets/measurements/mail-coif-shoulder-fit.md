# Mail Coif shoulder fit

The approved head and ear fit is the upper anchor. Casey’s December 1 review identified a separate error at the shoulders. Earlier fits measured ear coverage and narrowed the skirt at its original depth. In the frontal paper dolls the center of the mail still hung 45–53 registration pixels below the painted collar. Vertically compressing the existing skirt also flattened the ring pattern and left pointed ends hovering above the pauldrons.

## Fit requirements

1. Use the 192 × 176 registration plane of the six-profile identity atlas. The bald-head measurements use a 164 × 160 plane. Translate those measurements by (+14, +16). Preserve each tile's packed source rectangle, registration offset and rendered size. Keep all rows through the crown, face opening at the eyes and the lower ear anchor unchanged.
2. Read each profile’s chin (when visible), collar, both neck roots and measured shoulder silhouette. Measure shoulder contact separately on the near and far slopes. The shoulder check samples points 13% and 28% of crown-to-collar height outboard from each neck root. Write those edge coordinates and the actual lower-hem extent into the replay receipt.
3. Keep the ring texture at its original pitch. Cut a gently rounded hem from the painted lower material. On the five town projections use the collar height plus 10% of crown-to-collar height as the central depth limit. Limit the lateral material to 7.5% below the local shoulder silhouette. Account for a half-size native tile’s pixel quantization.
4. Register a second silhouette from the **actual worn composition**. Keep the same compressed hair, helmet equipment slot, body and plate selection, and suppress just the coif tile. Compare a coordinate-gradient replacement of that same tile to the bare-body alpha to put the worn shoulders back in registration coordinates. The visual review fixture captures the paper doll at 300 × 450 and the other five directions from unscaled town sprites. The checked horizontal extents for every registration row from y=62 to 145 live in `character-studies/production/guides/coif-worn-shoulder-edges.json`.
5. On the frontal doll, measure the inner pauldron faces directly on the unscaled painted body. Record both neck roots, inner pauldron apex and shoulder tips independently for each body. The native 300 x 450 contact ranges are x=114-124 and 175-186 on the woman and x=109-123 and 179-194 on the man. Include both shoulder surfaces visibly. Use 31% of crown-to-collar height as a central drape target. Sample full-size rings from the existing lower mail and land each lateral tip directly on the traced slope, with at least eight adjacent supported columns per side. The per-profile contact ridges are in `character-studies/production/guides/coif-paper-shoulder-contacts.json`. A collar that clears the shoulder test by ending at the neck fails this minimum coverage check.
6. For the town views, ease the exterior to these worn bounds below the ear. Include the neighboring texel’s fractional coverage at the edge. Inspect the enlarged and actual-size results, especially the outermost skirt columns against the background. A short center with unsupported, pointed lateral ends fails this check.
7. For verification, render the normal, suppressed and diagnostic-color coif in separate browser contexts. The diagnostic color marks only pixels actually drawn by the coif. In the bottom 24% of the visible coif, the last occupied pixel of each column must meet opaque underlying body within one output pixel. Review the plate collar’s positive central overlap as well as the lateral endpoints. Recheck these worn guides if the body registration, camera, plate silhouette or projection changes.

## Reproduce the fitted packet

Run the existing `refit-wearable-identities.py` recipe into a fresh interim packet to establish the previously reviewed head and ear fit. Then run the following from the repository root with the approved bareheaded study directory's parent as REVIEW.

```text
python character-studies/production/refit_coif_shoulders.py REVIEW INTERIM_PACKET FINAL_PACKET
node arttools/install_six_character_pack.cjs FINAL_PACKET
node arttools/install_six_character_pack.cjs FINAL_PACKET --check
```

The second fitting step writes the six texture pages, their SHA-256/size metadata, and a per-view `coif-shoulders.json` receipt. The 522 other atlas tiles and their registration coordinates are identical, including transparent pixel data. The released game and player saves use no extra assets for this correction.

## December 1 review measurements

```json
{
 "frontalPaperDoll": {
  "registrationPx": [192, 176],
  "hemBelowCollarPx": [21, 24],
  "nativeSurfacePx": [300, 450],
  "nativeAxes": "Top-left origin, x right, y down; bounds inclusive",
  "womanPauldronContactX": [[114,124],[175,186]],
  "manPauldronContactX": [[109,123],[179,194]],
  "womanContactColumnsPerSide": [11,12],
  "manContactColumnsPerSide": [14,15],
  "scope": "Frontal mail mantle only. Use the projection-specific study for world views."
 }
}
```

All distances below are signed registration pixels relative to the collar, measured across all six characters and rounded to the nearest integer. Positive numbers are below the collar.

| Projection | Prior deepest hem | Candidate deepest hem |
|---|---:|---:|
| Frontal paper doll | +45 to +53 | +21 to +24 |
| Elevated front | +43 to +52 | +9 |
| Front quarter | +48 to +58 | +8 to +10 |
| Side | −10 to −4 | −10 to −4 |
| Rear quarter | +6 to +19 | +6 to +9 |
| Back | +1 to +10 | +1 to +9 |

The side correction pulls the projecting lower side edges back onto the body. Its deepest center pixel remains level with the previous painting. The 18 paired phone cards cover a woman and man in each of six views for standard, dark and light profiles. The rejected intermediate paper doll ended 6-7 registration pixels below the collar and failed the minimum shoulder-coverage check. The corrected woman contacts 11-12 native canvas columns per side on the measured inner pauldron bands. The man contacts 14-15. At the shallowest occupied contact column at least two painted shoulder pixels carry mail.

The other four outfit families use the same coif painting. The lower material draws onto the existing actor alpha at the neck seam, so the skirt follows that particular garment silhouette. The crown and ears continue to draw normally. The final browser check covered all 180 stationary combinations of five outfit families, six characters and six projections. Walking and running use the live body silhouette in the same compositor.

## Idle shoulder underlay

The neutral controls exposed another fault behind the helmet. On the woman's stationary rear-quarter tunic and leather frames, the old hair mask included visible painted shoulder and sleeve pixels. Removing the baked ponytail cleared authentic garment with it. The same holes appeared bareheaded, bald, and with the coif. With the actor origin at (150, 200), the dark profile lost 25 interior pixels on rows 141–145 in the tunic and 48 in leather.

The owning frames are entry 67 in the female standing tunic and leather atlases. Both rear-quarter headings use that same source. Review the native source, its material mask, and the result after head removal together. Retain visible garment color, outer alpha and the sleeve seam. Where the original ponytail covered a narrow strip of fabric, sample the adjacent painted fabric from that exact row. Give the resulting shoulder pixels their correct material mask. The two repairs change 42 and 55 painted color pixels respectively. Idle, seated and moving frames share the renderer but use distinct source rectangles.

Regenerate the two atlas pages from the original packed art directory with `python character-studies/production/restore_idle_rear_shoulders.py game/src/artpaintedtwo.js ORIGINAL_ART_DIR OUTPUT_ART_DIR`. The browser regression checks five contiguous shoulder rows on each outfit, on standard, dark and light profiles and in both mirrored headings. All twelve corrected native silhouettes have zero interior gaps in the sampled rows. The retained coif test separately exercises the upper and lower draw paths for all ten body/outfit combinations.
