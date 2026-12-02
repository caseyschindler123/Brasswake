# Loose hair at the shoulder

A loose lock can follow a raised pauldron in the source painting and hang above a cloth sleeve on the fitted doll. Start with the lowest shoulder silhouette. Compare the existing garment with hair suppressed at the same body, scale and pose, then compare the isolated hair with the worn result. A diagonal strip of background directly under an outward-pointing lock identifies the floating tip. Preserve intentional gaps between individual strands.

For each affected style, inspect the six registered projections, both mirrored front quarters, and the free and compressed layers. Compare tunic, robe, leather, mail, plate and knight’s plate. Include a close-up of the cloth shoulder and a native town capture. Require the long foreground curl to follow the shoulder or fall across it while the outer tip points down. Preserve the eyes, hairline, collar and shoulder paint. Retain an unchanged hairstyle and the bald wearer as controls. Review the same shape after recoloring and under the cap and helm.

## December 2 review candidate

The standard woman’s frontal doll, elevated front and front quarter needed the outer locks refitted. The same type of notch was visible on the light woman’s frontal doll. Both the free and compressed tiles changed in those four projections. The remaining 556 registered layers retain their visible pixels. The underlying face, gear, garment and head anchors retain their existing registrations.

On the 300 × 450 standard frontal tunic, the old lock occupied column 113 above a band of transparent pixels before the sleeve began. The revised lock clears that outer column and falls onto the cloth farther inward. Use these coordinates only for this wearer and view. The light profile has a different cut. Compare its straight side sections against its own upper sleeve.

```json
{
 "surface": "300 × 450 frontal paper doll, origin upper left",
 "controls": ["bald wearer", "untouched style", "same outfit and camera"],
 "reportedTunicSample": {"x": 113, "oldHairY": 112, "oldBackgroundY": 114, "sleeveY": 120},
 "revisedTunicContact": {"y": 116, "columns": [124, 182]},
 "changedViews": {"woman-standard": ["doll", "south", "southeast"], "woman-light": ["doll"]},
 "states": ["loose-free", "loose-compressed"]
}
```

The lossless packer reuses the painted strands in premultiplied alpha, independently of hair color. It fits the outer locks on the head’s registered plane and keeps the existing atlas rectangles. Replay `character-studies/production/fit_loose_shoulders.py <reviewed-hood-packet> <new-output-packet>`, then use `node arttools/install_six_character_pack.cjs <new-output-packet> --check` in the character candidate.

Casey approved the standard woman’s revision `c46e2f53141bf6f3` and the light woman’s revision `610c57e4de0a58a1` in chat on December 2. The eight free and compressed tiles from `156ce4d` shipped with their measured registration in `9bd271c`. [Standard loose hair](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/review.html?item=asset%3Ahair%2Fwoman-standard-loose) · [Light loose hair](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/review.html?item=asset%3Ahair%2Fwoman-light-loose)
