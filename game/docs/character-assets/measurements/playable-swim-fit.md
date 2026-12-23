# Playable swimming and wading

[Released field fit](../../RELEASE_HISTORY.md#movement-and-audio), measured 22 December 2026, for [motion/water](../motion.md#surface-swimming). The [method review](../w34-reviews.json) identifies the field source. The coordinator owns scene integration. Review on the water geometry and personal clip approval are pending.

## Surface stroke

Use x right and y down in the W33 384 × 376 cell. Across 240 cells (five source headings, four phases, six cuts, two bodies) the bottom at alpha 52 or above ranged from row 229 through 234. Keep the water pivot at (192,229), three rows above the usual wake bottom. Crop on the destination grid. Preserve intentional lift and reach in the paintings. The three western mirrors receive the same registration.

The reference is the side run head, 72 × 0.175 = 12.6 native pixels. Use a fixed scale of 12.6 / 53 for the male stroke and 12.6 / 49 for the female stroke. The original 72 / 220 scale produced nominal 17.35 and 16.04 px respectively. On the [short-haired tunic controls](mounted-field-fit.md#fit-and-loading), the median fifth-row head span was 10 px S and 11 px E on both swimmers, compared to 10 px running. Keep arm extension and the front collar visible. The submerged waist has no measurable belt reference.

Call `CharacterField.swim(a,d,t)` with the playable clock. Keys repeat at one second, four paintings at quarter-second intervals. The scripted `rescue` call has separate cache entries even during the first 2.2 seconds. The [method comparison](../../../test/movement-sprites.cjs) compared 960 ship frames and the W33 8505 E frame 3 control to the original. It also checked 384 swimming poses with and without a sword and orb. No held items enter the water pose.

## Wading recommendation for the scene

For knee depth use the actor's projected ground datum minus **18 native pixels**, or six scene units at K = 3 and unit sprite scale. With a scaled image, use its drawn top plus `(originY - 18) × scale / K`. If the origin is unavailable, use the projected actor ground and the same vertical offset. Preserve the layer translation and camera scale once. Apply the water surface to robe fabric as well as legs. A robe conceals the anatomical knee. Use the paired tunic control. Keep the line independent of the changing support, hem, rod tip and flight phase.

Measured on the unmodified field renderer at `02417690`, both bodies, tunic and robe, all eight headings. The 736 frames cover idle, walk, run and walking rod carry at slots 1, 5, 9, 13, 17, 21 for moving poses, plus cast cells 1, 4, 7, 8. The front and profile boards put the 18 px line through the standing knee and below the lifted knee in flight. This is a projected plane, not a tracked joint.

| Pose | Lowest opaque center relative to originY, native px |
| --- | --- |
| Idle | 0.0 to +1.1 |
| Walk | −3.1 to +9.8 |
| Run | −5.4 to +6.8 |
| Walking with rod | −3.5 to +9.5 |
| Cast | −1.3 to +0.5 |

The edge threshold is alpha above 128. Do not anchor a wading surface to that edge. A moving actor can change its lowest visible row by more than ten pixels without a change in depth.
