# First Steps Marigold and arrival

Completed and published December 7, 2026 UTC. [First Steps release record](../RELEASE_HISTORY.md#first-steps)

The December 8 follow-up restored the timber sides and rescue rope placement and replayed boarding and landfall through the gangplank. [Marigold timber sides release record](../RELEASE_HISTORY.md#marigold-timber-sides)

## Scope

The consequential risk is losing a ship checkpoint or landing twice. Keep local deck coordinates and the existing prepared-scene transaction. Reuse Tallyport’s projection with axes aligned to the North Pier. Use one tile footprint for deck collision, mast bases, rails and the gangplank.

- Add a steady reduced-motion outline to each orientation control and pulse it slowly by default.
- Introduce the manifest after the Ledger through the SQL builder’s `openCargoLesson(onComplete)`. The acknowledged result is stored in `S.seen['intro.cargo']`.
- Trigger landfall from the final gangplank cell. Use the existing dock anchor and transition into guide index 3. Saves already past the old stranger step retain their guide step.

## Acceptance

- Verify rescue through landfall with the movement control and inspect the ship, gangplank and control highlight in 390 × 720 and desktop captures.
- Verify failed and interrupted dock preparation preserves the arrival checkpoint. Reload at or before the gangplank and cross again.
- Verify older dock saves resume at Odalys, existing guide indices stay stable, and skipping the opening still works.
- Verify the combined game uses the acknowledged cargo result, and then continue into the first dojo lesson.

## Local verification

The three prologue rule tests cover legal deck cells, the saved gangplank endpoint, and the cargo phase transition. The browser scenarios cover the ordinary rescue and crossing, failed and interrupted dock preparation, skipping, older dock saves, and the reduced-motion outline. Review captures at 390 × 720 and 1280 × 800. Windows WebKit also completed the visible rescue and crossing in a focused run. Dock preparation timed out in other local WebKit runs, including the unchanged `cad86c7` skip scenario. The captures use browser emulation.

## Release

Queue locally with the SQL lesson commit as a prerequisite. The combined cargo and dojo check belongs to the First Steps integration playthrough.

## Harbor visual follow-up

The ship uses Tallyport’s painted deep-water texture on a continuous plane with a second, broader pass to vary the swell. Each timber surface has continuous board seams and staggered joints. The rebuilt hull follows a gentler taper, with furled sails, rigging and the rescue line tied into the scene. The playable hull and crossing remain the original tile layout. A geometry check verified the painted outline covers all 163 hull cells. The navy and gold trim matches the colors visible on the docked Marigold. Phone and desktop Chromium passed the ordinary crossing and the 120 ms frame-burst case. A local 390 × 720 Chromium draw probe measured median synchronous draw time of 2.4 ms before the follow-up and 1.1 ms after it. This sample does not measure device frame rate.

## Dock wayfinding follow-up

The dojo compass appears after Tamsin’s introduction closes, with a bearing along a walkable route and the remaining tile count. Its position clears the landscape action bar and the portrait location label. It hides during conversation, panels, active combat and pursuit. It uses a temporary route and leaves the saved map waypoint untouched. The old dock checkpoint and compass passed in phone and desktop Chromium. The final phone run verified both 844 × 390 and 390 × 720 placements, and both captures were inspected.
