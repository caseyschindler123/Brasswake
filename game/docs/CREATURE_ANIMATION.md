# Creature animation

Use the native render pipeline for the registered wolf family, fox, deer and drake. Use the painted pipeline for illustration-led bodies approved as directional motion sets. [Verified regional release](RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion)

## Native directional render

Grey Wolf (b403), Winter Wolf (l21), Rime Wolf (d71), Great White Wolf (l24), Ink Hound (l29), Furnace Hound (d51), fox (a4), deer (a2) and the small drake (l13) use original geometry authored in `arttools/render_creatures.py`. The geometry, procedural material and lighting belong to Brasswake with the same terms as the surrounding repository. The renderer uses no stock model, texture or external visual reference.

### Rebuild the images

Use Blender 4.5.3 and Python with Pillow. Create a fresh temporary frames directory for each revision. The render script skips complete frame files so an interrupted render can resume.

```powershell
foreach ($id in 'b403','l21','d71','l24','l29','d51','a4','a2','l13') {
    blender -b -t 5 -P arttools/render_creatures.py -- /path/to/frames $id
}
python arttools/pack_creature_motion.py /path/to/frames
node arttools/check_packed_art.js
```

The camera is orthographic at 30° elevation. Each row rotates the body by another 45° under fixed lighting, starting with the south view. The ground pivot is centered horizontally and 24 pixels below the render center. Larger silhouettes have extra camera padding at the same density. The packer rejects empty images and silhouettes that touch the render margin, then uses a common crop and pivot for each species. Catalogue portraits retain their existing larger illustrations when available.

Wolves use a dark saddle and lighter fur at the muzzle, throat and feet. Tapered guard hairs follow the coat direction across the saddle, cheeks, neck and hocks. The fox keeps a brush tail and dark feet, the deer has a higher neck and narrower hooves, and the drake has articulated wing membranes with raised ribs and curved trailing edges. Furnace Hound's overlapping metal plates carry warm ember seams.

Motion columns 0–7 sample the trot. Columns 8–11 sample anticipation. Columns 12–15 sample release and recovery. Fox and deer have eight movement columns. The framerate is distance driven. The creature attack configuration owns windup and strike timing. Special attacks retain their existing presentation path.

The runtime holds small, persistent neutral pages. Motion pages load on demand, share a 20 MiB decoded atlas budget and expire after ten idle seconds. Per-page canvas cuts are capped at 96. The decoded atlas cap accounts for pixel dimensions, with cuts and neutral pages budgeted separately. At a cold start while the motion file loads, the creature shows its neutral bearing. The older art remains available until a neutral page decodes. The offline manifest hashes both pages.

Review movement beside insects and a standing adult in Tanglewarren, snow, archive and woodlands. Save normal-HUD phone and desktop captures together with a moving sequence in the affected area.

## Illustrated directional motion

Commission against the approved in-game body, its measured standing height, body parts, coat, worn equipment and attack type. Give the illustrator the eight screen bearings and the phase brief. Separate movement, anticipation, contact or release, and recovery. Review only paid runs and revisions Casey has authorized. Track each body, reused gait and variant in the [creature guide](world/wilderness.md) and archive raw sources, review outputs and signed-off frame receipts together.

Register an origin on the ground under the body, or its projected contact surface for a swimmer or flyer. Keep that origin fixed across each bearing and movement cycle. Scale every phase of a bearing from its walking baseline, including lunges and raised weapons. Use the approved cardinal gait where the roster calls for it. Verify travel phase wrap, opposite bearings and turns during attacks at ordinary and enlarged gameplay scale. Keep identity, coat, equipment handedness and grounded contact readable between movement and attacks. Check that the action’s visible contact or projectile release agrees with the real hit clock. Include at least one nearby player and overlapping actor in the depth review. For a farm mount, also check riding fit and transitions among pasture, physical stall and saddle.

### Pack approved drawings

Install Python with Pillow. The [packer](../../arttools/pack_illustrated_creatures.py) reads a frozen audit folder with `counts.json` and `measurements.json`. Each input directory is named for its registered art ID and contains distinct RGBA frames named `walk-DIRECTION-N.png` or `attack-DIRECTION-N.png`, `anchors.json` and `receipt.json`. Use `scales.json` for approved scale overrides. Keep the phase count and bearing order from the audit. Save this material in the source archive and run in an isolated checkout.

```powershell
python arttools/pack_illustrated_creatures.py <audit-folder> <evidence-folder> <source-folder> [<more-source-folders>]
node arttools/check_packed_art.js
cd game
node --test qa/rules/graphics.test.cjs
```

The build emits action atlases, a generated runtime register and updated inventory records. The evidence folder records the approved inputs and source hashes. The regional release has 2,724 packed cels and 92 retained walking slots across 43 effective illustrated bodies. Six bodies retain some legacy walking slots. The eight-direction Guard uses four walking and eight attack cels per bearing. Ashwing uses six walking and six attack cels per bearing. Species aliases and finish variants resolve through the [runtime adapter](../src/rendering/illustrated_creature_view.js).

The packer caps each decoded page at 8 MiB. Illustrated and native motion share a 20 MiB decoded budget. Until a page loads or when many actors compete for the cache, the runtime can use a neutral or legacy draw. Check eight bearings, repeated attack and turn transitions, busy crowds, phone WebKit cold start and offline reopen against real packed assets. Keep the scope and fallback observations with the

## Living Wilderness paintings

The [review samples](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/wildlife.html) establish the camera, body proportions and painted finish. The production sheets use a five-by-five grid. A row runs south, southeast, east, northeast, north. The three reflected directions complete the turn. A column runs rest, reach, pass, opposite reach and defense. Wings rise and fall, tails turn or a body bends in place of a footfall. Four traveling poses play with distance. The preparation pose holds during windup, the defensive pose lands at contact and the body settles back to neutral.

Each [source receipt](../../arttools/wilderness_paintings.json) pins an original transparent painting by SHA-256. Keep the original files as `<species>.png`. The [offline packer](../../arttools/pack_wilderness.cjs) isolates connected silhouettes, checks the pose count and mirrors marked directions. It measures the median moving height per view and keeps the same scale for the strike. Long bodies and flyers use the larger dimension. Frames keep a fixed ground or center origin. The standing traveler measures about 64 pixels in the review projection. The production set adds 107 regional bodies and 30 for special encounters. All 137 have a separate neutral strip and a five-column movement page. No per-frame asset download is required.

Run `node arttools/pack_wilderness.cjs <original-folder>` with sharp 0.34.5 available to Node. Verify both WebP pages against the generated registry and packed manifest. Check movement on actual terrain, including open water and a smaller member of a group. The new pages share the existing native motion budget.

## Approved wilderness studies

Review site v30 at ded54ff88aff8902aa88e836b328c0f741cdda14. In player units, the bison measures 1.1 high × 1.7 long, the capybara 0.56 high and the green anaconda at least 0.5 visible × 3.25 long. Approval covered those three studies.

## Decision log

- 2026-12-27. Preserve the measured wilderness studies and their approval limits.

- 2026-12-25. Casey approved the bison, capybara and green anaconda studies beside the traveler. Keep the projected camera and separate color-pencil guide drawings. Store each production facing as a painted body and preserve eight travel directions.
