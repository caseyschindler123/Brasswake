# Fitting controls from the directional equipment studies

These working measurements come from the November 2026 directional equipment studies, including the Standard heads working notes based on `b9496907`. Use the [production handbook](../SPRITE_PRODUCTION.md) and [register](../README.md) for the current actor. Repeat the measurements when the source, wearer, outfit, scale or camera changes. An approval covers only its recorded view and revision.

## Face and rim

Use the complete approved pose and a clean crop with the same origin and scale. In front view, draw the pupil line for tilt and measure the distance between pupils for scale. Mark both brows, jaw edges, neck edges, nose, mouth, chin and collar opening. Keep the painted collar edge in front of the neck. In one male plate source the horizontal pupil spacing was 45.5 pixels, the chin y was 248 and the collar center y was 309.5. In profile use the visible eye, ear, nose, mouth, chin and collar. Retain the skull scale as the shoulders move.

Fit the isolated RGBA shell over the bald head first. Record the crown, rear seat, forehead and face aperture. One right-facing study left 29 working pixels in front of a 513-pixel skull span. The [Leather Cap check](fit-cap.md) measures the first and last half-opaque pixels separately on each of four consecutive rows ending at the higher brow or last available cranium row. Allow each edge the larger of 2.4 working pixels and 5.7% of skull span, rounded up. Cover the scalp landmark within the same crown allowance. Keep both eyes, nose and lips clear. Inspect the far temple and nape through the turn.

For a quarter-view hood or coif, paint the rear lining, then the head and hair, then the near rim. Test alpha without hair or the proof background. Inspect the far half from crown to seven source pixels below the chin, including the pocket above the far brow. In the study the longest horizontal run below 85% combined head, lining and rim coverage had to be zero. Mirror the finished layers together.

## Hair, ears and shoulders

Use one edit sheet with a frontal doll and two side poses that differ in arm overlap. Make a replacement sheet rooted at part, temples and nape, and a separate reconstruction of the scalp, ears, collar and shoulder hidden by the old hair. Keep free and compressed hair separate. Switch cap and helm over an identical compressed strand layer. At fixed dye and pose, compare the strand hash and pixels outside the two gear masks. See the [approved long-hair reference](../../reference/approved-long-hair-under-headwear.jpg).

Inspect neutral alpha at both ears before dye and equipment. A pale interior hole bordered by the head and a substantial lock needs backing from a nearby opaque strand. Feather and dye the backing with the hair. Preserve the ear, exterior openings and gaps between locks. The local audit found 32 corrections in 252 hair states. A coif can hide this defect. Check gray for spill and the original dye for a lossless round trip.

Keep the foreground shoulder mask separate from source-head removal. Recover any damaged shoulder edge from that frame. Restore missing strands behind the near arm and let the arm occlude them. Check the full swing in walk and run, eight phases in every affected direction. Register each frame at the same ground point and measure horizontal skull center across four crown rows. Apply a lateral correction once to the fitted face, hair and headwear together. Reflect the first four placements over the second half of the stride. Preserve vertical stride and hand sockets.

## Hands and shield

Lock the anatomical hand contacts before fitting a blade, shield or reins. Mark thumb and index opening, little-finger exit and wrist plate to set the hilt line. Trace the other wrist and elbow on the unobstructed arm through the turn. Check which side of the rim is visible. The outward face obscures the covered blade and knees. On an inside view, restore the nearer forearm, gauntlet and leg in front. Compare [shield pose measurements](shield-pose.md) and the current handheld register.

## Review limits

The Leather Cap approval covered the twelve frontal combinations and the subsequent turn. The [Wizard’s Hat reference](fit-wizard.md) is specific to the Standard woman. The approved [straight-on run](front-run.md) was the Standard woman in plate with the Steel Helm. The largest visible step dropped from 4 to 1 actor pixel on desktop Chromium and from 4.5 to 0.75 on phone WebKit. These are fixture results. Check other bodies and new items independently.

## Decision log

- 2026-12-26. Recovered these controls from the separate directional equipment notes. The current register continues to own approvals and source revisions.
