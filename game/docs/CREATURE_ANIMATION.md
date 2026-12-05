# Native creature animation

Grey Wolf (b403), Winter Wolf (l21), Rime Wolf (d71), Great White Wolf (l24), Ink Hound (l29), Furnace Hound (d51), fox (a4), deer (a2) and the small drake (l13) use original geometry authored in `arttools/render_creatures.py`. The geometry, procedural material and lighting belong to Brasswake with the same terms as the surrounding repository. The renderer uses no stock model, texture or external visual reference.

## Rebuild the images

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
