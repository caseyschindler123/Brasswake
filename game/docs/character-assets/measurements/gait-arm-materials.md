# Skin and sleeve registration in walk and run

Both town gaits use the native movement paintings. The [eight indexed guides](../../../../character-studies/production/guides/gait-materials/) own the material boundaries for the tunic, split robe, leather jerkin and mail shirt on both bodies. Each guide uses the coordinates of its own color atlas. Each has 64 native poses. The gait bank selects the pose and mirror for each of the eight screen headings and eight displayed phases.

## What failed

```json
{
 "Material guide": {
  "coordinates": "Source atlas pixels, origin upper left. Crop to the active frame rectangle before mirroring.",
  "0": "Retain default handling",
  "1": "Dyeable fabric",
  "2": "Exposed skin",
  "3": "Protected paint"
 },
 "Regression sample": {
  "pose": "Man in tunic running southeast, authored phase 3 of 8",
  "coordinates": "Native unmirrored crop pixels, origin upper left",
  "x": 47,
  "y": 31,
  "expectedMaterial": 2
 }
}
```

In southeast run frame 3, the reaching hand on the dark man in a tunic still showed the underlying pale painting. At native crop coordinate (47,31) the old material guide marked the pixel as protected. The shirt dye also crossed part of the forearm. The former guide estimated an arm from another pose and followed nearby paint edges. Its outline could miss a swinging hand entirely. The woman's leather wrist and several robe and mail hands showed the same error. A full suit of plate can legitimately show bright gauntlets.

## How to register a changed painting

1. Resolve the outfit, body, authored frame and mirror in `ArtData.twoBodyMovement`. Use the frame's original color rectangle. Inspect each source wrist against its own sleeve edge and palm location. A turned-away hand can be hidden by the robe cuff even when its equipment socket is present.
2. Edit the corresponding grayscale guide at native size. A value of 2 assigns exposed skin, 1 assigns dyeable fabric, 3 protects the original material, and 0 leaves the original identity/material handling in place. Follow the sleeve, elbow, wrist and fingers to their painted edges. Preserve the neck, shirt, belt and transparency. Distinguish the jerkin's woven undersleeve from its leather shell and the robe's long sleeve from its bare hand.
3. After a source painting changes, review the guide against its new crop and record the source WebP digest in `sources.json`. Repack with `python character-studies/production/body-materials.py --gait-only` from the repository root. This uses the same guide reader as a full material bake and preserves the stationary and paper-doll records. Check a second pack produces identical output.
4. Run `node --test game/test/painted-character.test.js`. It checks exposed palms, occluded robe cuffs and the southeast hand, forearm and sleeve controls in the packed game data. Separately inspect the actual actor from `Scene.debug().npcFrame` at the midpoint of each authored duration. Hold the outfit, lighting, hairstyle, dye, camera and phase fixed while switching between dark, standard and light. Check both directions of mirrored poses, the complete silhouette and a contrasting shirt dye at native and enlarged scale.
5. Compare plates against their previous rendered frames as covered-arm controls. Check each exposed skin patch takes the selected tone through the swing while the cuff and garment keep their own finish. Record the heading, one-based phase, outfit, body and native pixel for any recurrence. Attach new proofs to the existing gait card and retain its previous revision and reviewer notes.

## Verified walk and run correction

The correction in `d6a86d7` shipped with the Tallyport streets and interiors release at `25bd260` on December 5, 2026 UTC. [Release checks](https://github.com/caseyschindler123/Brasswake/actions/runs/47473069771) · [Compare southeast run frame 3 in the phone ledger](https://brasswake-character-review.bronze-pond-5587.chatgpt.site/review.html?item=asset%3Agait%2Fman-run-se&sample=Tunic%20%C2%B7%20SE&frame=3)

- **Source poses.** The regression covered 512 native poses across the eight guides. It failed with the previous packed data and passed with the corrected data. Repeating the pack produced identical bytes. All 88 stationary and paper-doll records retained their original data.
- **Local renders.** At each browser size (390 × 720 and 1280 × 800), 4,608 frames covered two bodies, three skin tones, six outfits, two gaits, eight headings and eight phases. Silhouettes matched the previous render at the game's alpha threshold. Plate and Knight’s Plate matched pixel for pixel, including their gauntlets.
- **Public game.** At 04:52 UTC the public HTML digest matched the published build. In a 390 × 720 Chromium viewport, all 96 player/NPC pairs matched the corrected local pixels. Sample the midpoint of authored phase 3 on both front diagonals for each gait, body, tone and affected outfit. Use a bald head, uncovered hands and the same blue shirt dye (`#48677b`) to expose the boundaries. The previous public build differed in 87 of these pairs.

The phone ledger has before-and-after views on 32 gait cards. Visual approval belongs to each card revision. The mobile checks used browser emulation.
