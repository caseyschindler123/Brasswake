# Painted characters in eight directions

The original [side walk and run recipe](PAINTED_MOVEMENT_REFERENCE.md) establishes the elevated camera, approved proportions and timing. Casey accepted the paired tunic gaits, sword carry and plate fit. The side wardrobe study extends the same two bodies to leather, a dyed split robe and Tempered Steel. The November 28 studies below establish the template method for faces, hair and headwear. The [art master](03_ART_STYLE.md#people) describes the shipped fitted actor and its consumers.

The measurements below belong to the named studies. For shipped gameplay use the [gait register](character-assets/gait.md) and for the equipped doll use the [frontal arm profile](character-assets/measurements/frontal-equipped-grip.md). Source palm coordinates in the side-carry viewer describe that viewer.

## Start with the movement and the character

Use the approved front drawing for identity, build and clothing. Use the motion guide for direction, perspective, limb order and foot contacts. The male and female fronts share a floor in the source drawing. In the paired preview their nominal town heights are 43 and 41 pixels, respectively. Keep each character's scale fixed across the stride so flight and weight transfer survive extraction.

Sample eight phases at 0/8 through 7/8. The elevated orthographic guide headings in radians are 0 for south, 0.68 for southeast, π/2 for east, π − 0.68 for northeast and π for north. South shows the face. North shows the back. Northeast shows the back and the rightward component of travel. The northwest mirror retains that rear view. The original Mixamo guide is an offline pose reference. The preview displays painted raster frames.

| Gait | Frame delays in milliseconds | Full stride |
| --- | --- | --- |
| Walk | 130, 130, 130, 130, 130, 130, 120, 130 | 1.03 s |
| Run | 90, 90, 80, 90, 90, 80, 90, 90 | 0.70 s |

## Store 64 poses per character and outfit

Each row in the following table counts one character across **both** gaits. The engine-independent mapping stores one pair per displayed frame, consisting of an atlas index and a horizontal flip flag.

| Heading to paint | Original poses | Playback rule |
| --- | ---: | --- |
| East | 16 | Eight walk and eight run phases |
| Southeast | 16 | Eight walk and eight run phases, showing the front quarter |
| Northeast | 16 | Eight walk and eight run phases, showing the rear quarter |
| South | 8 | Paint four walk and four run phases. For phases 4–7 mirror phases 0–3 |
| North | 8 | Use the same half-stride rule on separately painted rear poses |
| West, southwest, northwest | 0 | For phase `i`, read phase `(i + 4) % 8` from east, southeast or northeast respectively, then mirror |

One outfit gives 128 original cells and 256 displayed character/gait/heading/phase combinations. For the tunics, 48 cells already existed from the east walk/run and southeast run studies of both characters. The remaining 80 cells completed the atlas. The local atlas has 16 columns and eight rows of 176 × 176 pixels. In each cell the reference ground anchor is (88, 155). Within each character's 64 cells, the banks are east walk, east run, southeast run, south walk/run halves, north walk/run halves, southeast walk, northeast walk and northeast run. The first 64 cells hold the man.

Keep the phase when changing facing or outfit. The half-cycle offset prevents a mirrored turn from silently exchanging the supporting anatomical leg. Symmetric tunics make this reuse economical. A shoulder badge, side pouch or handed weapon needs an explicit side or separate artwork.

## Travel and foot contact

The east traveling proof places both characters on the same street crop with fixed scenery. Mark a point on the supporting forefoot in two groups of three successive contact frames, one group per boot. Record its position relative to the sheet cell and the elapsed time from the true GIF delays. Within each contact group, subtract the mean time and mean position. Fit one speed per actor and gait using `speed = -sum(t*x) / sum(t*t)` on the centered samples. The remaining horizontal displacement during each contact supplies a small per-phase travel correction. Interpolate the two unsampled phases and check that travel advances in every frame. Apply the correction only to the traveling actor's position. Keep the enlarged in-place paintings intact.

This test found several pixels of running-foot drift before correction. The eight-direction and wardrobe viewers show movement in place. Turning through those viewers checks facing and continuity. Verification of world travel in the published game is a separate task.

## Attach one longsword to the anatomical right hand

1. Measure both palms on each original cell. Save x, y and whether the palm is visible. A hidden palm still needs a position to drive a partly occluded blade. The tunic measurement boards use red for anatomical right and blue for left.
2. Resolve the body frame and flip first. With the unflipped body, read its right palm. With the flipped body, read its left palm and reflect x around the cell center using `cellWidth - x` in continuous canvas coordinates. The displayed grip is now anatomical right in both cases.
3. Read the game's `w1` longsword from the painted gear atlas. Use its recorded 0.86 m length and normalized hilt pivot (0.491, 0.84). The preview scales length to the character using a 1.8 m reference height. Apply the transform around the grip each frame. The side run supplied pitch samples of −42, −81, −91, −68, −29, −16, −20 and −27 degrees. The lower walking carry uses 5, −5, −14, −9, 8, 23, 30 and 23 degrees. Project the blade into each heading using the elevated camera. These are authored values for this longsword carry.
4. Composite the blade behind the body when the palm is hidden. West and northwest use the far-hand layer. Southwest and north also use phase-dependent occlusion. For a visible tunic hand, draw the small painted finger grip over the hilt. For plate, restore the painted gauntlet at the grip. Test east-to-west turns mid-stride and inspect back-facing frames where only part of the blade should emerge.

## Fit a complete plate set

Use the corresponding tunic poses as the first painting reference and the existing frontal plate study as the second. Change the outfit around the same actor. Preserve head, shoulder joint, wrist, knee and foot locations, limb overlap and camera. Ask for bare heads, both gloves closed, a breastplate, aligned shoulder caps, tassets, greaves and sabatons. The sword is a separate item. The original side pilot needed a second hand pass because several frames had open bare fingers. That corrected eight-frame male side run was reused for the full set.

The full plate study adds 120 movement paintings and reuses those eight. Six new motion sheets group the remaining poses by character and view. A seventh sheet contains both inventory figures. For packing, take the median ratio of matching tunic and plate silhouette heights over each sheet. Use that one scale for the sheet. In each phase, align the top of the head and the mean x of opaque pixels in its first seven rows with the registered tunic head. This lets shoulder and hip armor add width without moving the character's head when the outfit changes. Carry over the two palm landmarks, bring exposed pins inside the gauntlet silhouette, then inspect both color-coded hand boards. The far-side return swing has a lower blade angle in plate to keep the tip clear of the neck.

Draw inventory figures directly from the approved **frontal standing pair** and the plate reference. Preserve the shared floor and height difference. In the wardrobe viewer, switch between tunic and plate while paused, then inspect the same characters in the frontal paper-doll view. The original wardrobe covers fixed steel in eight directions. The [side proof](../../character-studies/outfit-material-study/README.md) applies the game’s Tempered Steel palette to those approved side frames and dolls. It fits separate painted leather and split-robe poses to the original crown and gait phases, with frontal dolls and ivory and indigo cloth. The new looks are available in preview for east-facing walk and run. Other headings, attacks, seating and in-game equipment behavior require their own passes.

## Generate faces, headwear and hair from fitted templates

These local studies start with the [approved plate paper dolls](../../character-studies/plate-set-study/paper-dolls.png) and the [painted right-facing run poses](../../character-studies/plate-set-study/woman-forward.png). Keep a clean reference crop for the image editor and a separate annotated guide for measurements and review. Save both at their working dimensions. Record landmark coordinates in pixels from the image's upper-left corner. Keep the original full figure available for checking head scale, neck length and posture.

### Measure the face on the approved drawing

1. For a front view, mark the pupils, brows, nose, mouth, jaw edges, chin, both sides of the neck and the collar opening. Use the pupil line for tilt and the distance between the pupils for scale. Record neck width and chin-to-collar distance from the same painting. Trace the collar edge so the original armor can naturally cover the bottom of the neck. In the approved male plate image, the pupils are 45.5 pixels apart horizontally, the chin is at y = 248, and the center of the collar opening is at y = 309.5. Measure new bodies and views on their own approved artwork.
2. Give the image editor the complete approved pose and a clean crop at its measured scale. Retain the camera, natural face outline, head size, chin-to-collar distance and collar edge. For a true side view, use a figure facing the exact travel direction. Mark the visible eye, ear, nose, mouth, chin and collar. Keep a single skull scale across the gait and follow each original pose's head movement. The early transparent face studies establish the geometry. Production edits happen on the figure with its shoulders in view.
3. Compare with the original at full-figure and enlarged sizes. The frontal test fitted two faces after aligning the pupils and correcting the vertical positions of the nose, mouth, chin and neck. The side test used one idle pose, four walk poses and four run poses.

### Use one headwear guide per view

1. Trace the skull, crown, rear seat, forehead and face opening. Set a front rim guide slightly ahead of the forehead. The right-facing study used 29 pixels of clearance on a 1536 × 1024 working canvas, about 5.7% of the 513-pixel rear-seat-to-forehead span. Scale that clearance with the head. The guide belongs to the view and is shared by items and hairstyles.
2. Give the editor the fit guide and the item reference. Ask for the item alone in transparent RGBA, seated on the guide. The fit guide sets the view and placement, and the item reference sets construction and material. The right-facing Steel Helm needed a true side painting with one visible cheek plate and a transparent opening below the brow. The original three-quarter helmet exposed the wrong surfaces when fitted to the profile.
3. Place the aligned item using the same skull landmarks that travel with each pose. Check that the rim clears the forehead, the opening leaves the intended face visible, and hair emerges from the edges where it would physically sit. The cloth cap used the same side skull guide on both hairstyles and both sampled run poses.

### Paint hair on the registered figure

1. Assemble a small edit sheet with the approved head and shoulders at their existing positions. Use a front paper doll and two side poses where the shoulder and arm overlap the hair differently. Ask for two edits of the same sheet. One paints the new hairstyle in place, rooted at the original part, temples and nape. The other reconstructs the scalp, ears, nape and any hidden collar or shoulder paint where the original hair will be removed. Specify the desired overlap for each pose and request transparent edges.
2. Keep the approved face and exposed armor pixels. Use the underpainting only where the old style hid anatomy or clothing. Trace the loose hair on the fitted painting. Put trailing hair behind the near shoulder and put any lock that crosses the collar on a foreground layer. Carry the hair slightly under the ears at the temples so its edge meets the face. The raised-arm frame also has locks crossing in front of the far arm.
3. Export a hair-only tint mask and preserve the strand shading with tonal ramps. Review brown, near-black, sandy blond and gray. The gray pass makes dye spill onto the ear, neck or armor easier to spot. For an unchanged-color round trip, separate and reassemble the original hairstyle and compare it pixel for pixel with the source.
4. Review the front doll and both run frames enlarged and at about 43 pixels tall on a town backdrop. Repeat with a fitted cap. Check the hairline, ear, nape and collar for gaps, and the shoulder and far arm for the right overlap. The detached-hair trial produced gaps at the roots and damaged the neckline when it tried to recover hidden paint from nearby pixels. Painting directly on each registered pose supplied the missing anatomy and coverage.

### Long hair under closed headwear

**Approved local reference, November 29, 2026.** The rows show loose hair and a low ponytail on the Standard woman in plate. Read the pairs from left to right for profile, rear quarter and back. Each pair shows the leather cap followed by the Steel Helm. Use this painting to judge the shape and the lossless layers for pixel checks.

![Approved fits for both hairstyles under the cap and Steel Helm in three views](reference/approved-long-hair-under-headwear.jpg)

1. **Register the pose.** Start with the approved full figure, its bare head and its headwear guide. Record the source dimensions, crop origin, scale, visible eye and ear, temple, collar center, near shoulder, rear rim and nape exit. Paint hair directly on the registered head and shoulders. Follow the sloping band around the skull. A horizontal crop across the temple left a bald patch in the rejected side view.
2. **Make one under-headwear version per style and pose.** Compress the crown to the common skull seat. In profile, taper a short lock from beneath the rim into the opening ahead of the ear, keeping the eye and cheek clear. In rear quarter, hold the roots inside the rear guard down to the nape. Let the loose lengths broaden over the backplate below the rim. Gather a ponytail toward the collar center and let the tail fall along the back. The near shoulder can hide the lengths as the arm rises.
3. **Switch items on the same hair.** Composite the same registered hair input beneath each fitted item. The cap can reveal the tie and the shell can conceal it. If both need a hair correction, edit the shared strands. If the bareheaded equipment check also shows a misplaced rim, correct the item against the skull guide. Retest both items after either correction.
4. **Check the lossless pixels.** For a fixed style, pose and dye, verify the hair-layer hash is identical across the item switch and the composites match everywhere outside both item masks. Sample the visible temple opening for hair and the eye, nose and mouth for preserved face color. Check for strands escaping the upper rear guard and for continuous visible contact immediately below the rear rim. Measure these regions on each new head and view. Record their coordinates, alpha thresholds and results with the crop.
5. **Inspect before expanding the batch.** Compare cap and helm side by side in profile, rear quarter and back at enlarged and native town scale (41 pixels for this woman). Compare the nape and collar to the approved board. Play the eight-phase side run at speed, pause at raised and lowered shoulders and step through the last-to-first transition. The roots follow the head, the free lengths move and the near shoulder occludes them in the correct order. A visible scalp gap, detached lock, high rear exit or sliding root reopens the fit even when sampled pixels pass. Repeat on the affected identity, item or pose when extending coverage.

**Replay the approved example.** The local study (archive `work/review/shared-under-hair/review.html`) uses 212 × 234 pixel working crops. Its side check samples hair at (127, 56), (128, 56), (125, 59), (123, 62) and (124, 63), where item alpha is below 8 and hair alpha exceeds 245 on a 0–255 scale. Its rear-quarter check scans rows 65–84 for opaque strands beyond the back of the shell. These measurements apply to this registered crop. The exact checks (archive `work/review/shared-under-hair/checks.py`) and revised strand extraction (archive `work/review/shared-under-hair/revised_hair.py`) show how to measure a new one.

In the character rollout checkout, keep the original paintings and prompts, the bareheaded measurements, the fitted gear, the shared strand layers and the pose transforms together. From `work/review/shared-under-hair/`, replay the saved inputs with `compose.py`, `motion.py`, `checks.py`, then `board.py` (Python with Pillow and NumPy), followed by `node check.cjs` for browser review. Preserve the inputs, hashes, lossless results and accepted comparison with the production art archive when promoting a fit. The local study files live in ignored review folders. The approved comparison above lives with this guide.

### Take an accepted fit into production

1. Keep a matched set for each body and camera angle consisting of the approved full pose, a clean crop for editing, a measured guide and the source-to-atlas transform. Start with a doll and two poses with opposite shoulder heights. Keep their ground anchors, face scale, phase and timing. Inspect them before filling the other phases.
2. Reassemble the original uncovered style in its original brown. For the source controls, compare the unscaled, lossless composite to the approved pixels. Check face landmarks, exposed neck, collar, feet and hands outside the intended edit. A rectangular cut edge, changed face size or extra neck length calls for correcting the source fit.
3. For long hairstyles, use the [shared under-headwear fitting protocol](#long-hair-under-closed-headwear). Keep the item and its skull seat fixed when changing styles or dyes. A thin circlet only presses the strands it touches.
4. Lock the crown relative to the measured head. Let the loose ends move relative to the shoulders. Check the last-to-first transition at gait speed, then step through the same loop at town size and enlarged. When transferring a cut to another outfit, trace the new near shoulder, far arm, collar and cloak. Recover any fabric or skin exposed by the change from the matching pose.
5. Keep the hair-color mask on strands, including compressed hair at the temple. Use separate skin coverage for face, ears, neck and exposed limbs. Preserve skin highlights, lips, eyelids and warm shadows when developing the three planned complexion palettes. Compare dark and light skin with the approved source under the same light. Inspect the boundary at the scalp, hands, cuffs, leather and bare neck. The skin palettes need their own visual acceptance.
6. Record the source painting and hash, exact edit prompt, landmarks, masks, packer inputs and expected attachment/occlusion for each accepted sheet. Preserve the review controls beside the inputs. A clean checkout plus the documented painting archive must reproduce the packed pages. The local proof links below locate the original experiments.

The [earlier fitted appearance release](plans/2026-11-28-fitted-character-appearance.md) records the shipped assets. The [six-character production plan](plans/2026-11-29-six-character-production.md) and [visual asset ledger](plans/2026-11-29-six-character-production-assets.md) govern the proposed build from the approved bareheaded templates. The first hair proof covers the frontal doll, the elevated south view and the front quarter on all six identities.

### Local evidence and scope

The five-character local extension tests both long hairstyles under the leather cap and Steel Helm on the Standard, Dark and Light men and the Dark and Light women. Each character has its own registered strands, skull fit, exposed temple samples and rear-guard measurements. The side and rear-quarter board pairs the enlarged fits with town-size figures. The replay also covers straight back and the eight-phase side run. Casey’s approval of the preceding Standard woman is the comparison reference. This was the evidence available at that study stage. Use the [current per-item fit records](character-assets/gear.md) and the exact review revision for a later decision. Local comparison (archive `work/review/five-character-headwear/review.html`) · Still measurements (archive `work/review/five-character-headwear/measurements.json`) · Motion checks (archive `work/review/five-character-headwear/motion-audit.json`)

The first woman-in-plate proof compared the original ponytail and loose hair across three poses, four colors and two headwear states. All 48 combinations passed the sampled landmark and seam checks, and the original brown ponytail round-tripped exactly in all three poses.

The plate follow-up covers all eight right-facing run phases in the original 700 ms stride. It reuses the two fitted poses, paints six additional poses in place and applies the local hair edits to the corresponding original atlas cells. All 128 frames in the appearance matrix kept the sampled eye and mouth pixels and the pixels below the edited region. The original brown ponytail matched each atlas frame exactly. Both studies were reviewed in desktop and 390 × 720 Chromium.

The leather transfer reuses each loose-hair painting and the cap. Fit them from the leather eye and head scale, then trace the leather collar and near shoulder to hide the trailing hair. In the raised-arm phases, recover the small patch of sleeve under the ponytail from the adjacent linen in the same pose. Inspect the two anchor poses first, then review the eight-frame loop with brown and gray hair, bareheaded and capped. All 32 leather combinations preserved the tested face region and the pixels below the edit. Walking, other headings and bodies, and additional outfits remain outside the full-stride proof.

For a steadier loop, measure the fitted hair crown against the original head in each frame. Bring the crown to a consistent offset and taper that correction before the hair reaches the ear. Smooth the loose ends against their adjacent phases, including the transition from frame eight to one. Seat the cap on the same measured crown. This keeps the original head bob and retains movement at the ends of the hair.

The color proof applies one set of tonal ramps to the frontal plate doll and the steadier leather run. Keep the original warm brown as a control. Retain visible strands in near-black, darker roots in sandy blond and warm-neutral highlights in gray. Feather the dye mask around the near ear so the leather animation keeps the original ear pixels. Review the eight paper-doll combinations and the 64 leather run frames capped and bareheaded. The color checks compare sampled skin and clothing pixels and confirm that dye leaves the run silhouette intact.

For the cloth cap, use a separate compressed hair state with the same painted strands and dye mask. Fit a lower crown against the skull, compress the hair near the band, and soften the contact shadow on the hair below the rim. Match the inner edge of the strands around the ears to the approved face. Taper the compression out along the loose lengths. The local proof covers the woman's loose hair in the front plate doll and all eight leather run frames. More hairstyles and headwear shapes need their own fit review.

For a rigid shell, keep the item at one scale across the gait and seat it from the forehead guide. The woman's right-facing Steel Helm proof used the existing side painting and about one native sprite pixel of nominal clearance ahead of the forehead. Tuck the hair under the crown and cheek plate. Keep a narrow strip of the original hairline emerging between the brow band and cheek plate, tapered back toward the ear so it stops clear of the eye. Let the loose lengths exit below the rear guard at the nape, with their own shadow and the original shoulder overlap. Check the eye, nose and mouth opening on the helmet layer itself and compare the opaque steel across hair dyes. This proof covers the woman's loose hair in the right-facing plate run.

For the ponytail, reuse the same fitted cap and helmet layers. Trim the crown fringe at the cap's band, hide the knot in the helmet's rear-guard shadow, and preserve the painted tail below the tie. Check both raised and lowered shoulders before comparing all eight phases. The right-facing plate run proof shows both items in brown and gray, with the bareheaded brown ponytail as the source comparison.

These review files live in the ignored `work/review/` directory of the character rollout worktree. Keep the saved paint outputs, the exact prompts, the measured guide, the crop coordinates and the verification together. The saved paintings are the inputs for exact replay.

| Study | Local files |
| --- | --- |
| Frontal face | Comparison (archive `work/review/paper-doll-face-landmarks/study.html`), measurements (archive `work/review/paper-doll-face-landmarks/measurements.json`), generation prompts (archive `work/review/paper-doll-head-template/prompts.txt`) |
| Side profile and headwear | Preview (archive `work/review/side-profile-fit/preview.html`), pose landmarks (archive `work/review/side-profile-fit/landmarks.json`), headwear guide (archive `work/review/side-profile-fit/headwear-fit-guide.png`), template values (archive `work/review/side-profile-fit/headwear-template.json`), side head prompt (archive `work/review/side-profile-fit/image-prompt.txt`), Steel Helm prompt (archive `work/review/side-profile-fit/steel-helm-side-prompt.txt`) |
| Hair painted in place | Preview (archive `work/review/woman-hair-in-place/preview.html`), edit reference (archive `work/review/woman-hair-in-place/painting-reference.png`), generation prompts (archive `work/review/woman-hair-in-place/image-prompts.txt`), fit masks (archive `work/review/woman-hair-in-place/fit.cjs`), verification (archive `work/review/woman-hair-in-place/verification.json`) |
| Eight-frame side run | Animated preview (archive `work/review/woman-hair-side-run/preview.html`), edit reference (archive `work/review/woman-hair-side-run/pose-reference.png`), generation prompts (archive `work/review/woman-hair-side-run/image-prompts.txt`), scalp correction prompt (archive `work/review/woman-hair-side-run/bare-correction-prompt.txt`), fit masks (archive `work/review/woman-hair-side-run/fit.cjs`), verification (archive `work/review/woman-hair-side-run/verification.json`) |
| Leather hair transfer | Earlier and steadier leather fit (archive `work/review/woman-hair-leather-run/preview.html`), leather landmarks and fit masks (archive `work/review/woman-hair-leather-run/fit.cjs`), verification (archive `work/review/woman-hair-leather-run/verification.json`) |
| Hair colors | Palette preview (archive `work/review/woman-hair-color-proof/preview.html`), tonal ramps (archive `work/review/woman-hair-color-proof/palette.cjs`), verification (archive `work/review/woman-hair-color-proof/verification.json`) |
| Compressed hair under the cloth cap | Earlier and closer fit (archive `work/review/woman-hair-under-cap/preview.html`), verification (archive `work/review/woman-hair-under-cap/verification.json`) |
| Loose hair under the Steel Helm | Temple fit before and after (archive `work/review/woman-hair-steel-helm/preview.html`), verification (archive `work/review/woman-hair-steel-helm/verification.json`) |
| Ponytail under headwear | Bareheaded, cloth cap and Steel Helm (archive `work/review/woman-ponytail-headwear/preview.html`), verification (archive `work/review/woman-ponytail-headwear/verification.json`) |

## Replay and verification

The [two-body production packet](../../character-studies/production/README.md) extends this reference to six complete outfits, standing and sitting, frontal dolls, separate finish masks and the active appearance and equipment catalog. The [production plan](plans/2026-11-27-two-body-painted-character-production.md) records in-game checks and publication.

The [character handoff](../../character-studies/README.md) is tracked on main and opens directly from a clone. The preview folders contain the saved paintings, inputs, scripts and prompt records. Exact replay uses the saved paintings. Generating again from the same prompts can yield different art.

| Folder under `character-studies/` | Contents |
| --- | --- |
| `simple-female-gaits/`, `paired-side-gaits/` | Original female loops, approved male side sheet, source timing, travel and three-quarter proof |
| `painted-equipment-proof/` | Female three-quarter run, original male plate side run, corrected gauntlets and sword fit |
| `eight-way-painted/` | Pose guides, prompts, `pack.py`, `tunics.webp`, `mapping.json` and directional viewer |
| `eight-way-carry/` | Both palm coordinates in `sockets.py`, projection and layering in `carry.js`, interactive and GIF reviews |
| `plate-set-study/` | `layout.py`, `prompts.txt`, saved sheets, registration in `pack.py`, local `wardrobe.html`, and browser checks in `check.cjs` |

To rebuild both atlases and all three viewers from a clone, run `python character-studies/rebuild.py`. For the plate browser check, install the game browser-test dependencies as described in the handoff and run `node character-studies/plate-set-study/check.cjs` from the repository root. Open the screenshots and inspect the front, side and rear views with the sword raised and lowered. The browser check exercises all 64 combinations of outfit, gait, heading and sword visibility with both characters on screen. It checks that switching controls while paused preserves phase and that both paper-doll images load. Phone-size Chromium and desktop Chromium were checked. The run and walk GIFs each contain 64 frames, one stride per heading.

| Local reference | SHA-256 |
| --- | --- |
| Tunic atlas | `108f19e50cf13f7eaacd82e6e5c0bbe9d7f023ea98eaaaaef4638a001a7ddffa` |
| Direction mapping and timing (tracked LF text) | `c5fe9c49852d0d418a77bbc36456413e391a68e69259018df8a3106b3a18ec0d` |
| Plate atlas | `945a0f93b837df2e36e8b1f9f0ada5594b9e1bf65e5281c24de4c01d3e00b187` |
| Frontal plate pair | `1547bf25b1c6a3cd183763bd86a9c686a974a2edcbcd6d8d59de301606478bd4` |
