# Illustrated creature motion

**Released December 6, 2026.** See the [verified regional release](../RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion) for public evidence and the [animation guide](../CREATURE_ANIMATION.md#illustrated-directional-motion) for current production practice.

Complex because each of 41 essential drawing sets has directional gait, attack and contact evidence. The release must also fit the offline inventory and share decode memory with native wolves and the human renderer.

The frozen baseline is `cf3a16ab655aef188f8219655d3f30a2a702f327`. Casey authorized the 2,480 essential drawings, the 192 approved Guard and Ashwing cels, two identity bindings and shared rendering corrections. The roster audit owns the individual scope. Asset receipts record each authored cel and reused cardinal gait.

- Pack the approved drawings and opt individual creature identities into the runtime.
- Produce and register the essential drawings in anatomy batches. After every delivery, compare it to the frozen body at both play zooms.
- Preserve directional anatomy, planted contact, coat and gear. Match attack release to the gameplay event. Keep the presentation review outside the combat interface.
- Verify travel seams, attack and turn samples, mount fit, browser regressions and the cold offline inventory before local release selection.

## First implementation and local review

- `111c8db` integrates the approved Guard and Ashwing drawings and the Weir Hydra and Iron Mantis bindings. The exact local build passed 18 phone Chromium checks across live creature attacks, Backstab and cold offline play.
- The first essential pass added 2,480 drawn cels across 41 bodies, alongside the 192 approved Guard and Ashwing cels. Nine bodies initially retained 16 cardinal walking slots each. Raw source receipts and per-phase proofs remain in the local art review folder.
- The two action pages for a body share the existing native creature page budget. Attack pages can replace recently used walking pages while protecting another active attack. The packer rejects a decoded page above 8 MiB.
- The White Hart and Bookworm use finishes of their shared bodies. Icebound Guard and Sledmaster Arn share the approved shield and axe sequence. The ordinary elk gait also serves the Snow Elk mount.
- Enemy action clothing retains stronger material shading. The idle and attack equipment sockets follow the handedness of the current walking bank. Nonhorse farm mounts use their moving body and the existing fitted seated outfit.

## Verified regional release

The deployed register at `cd398a2` contains 43 effective illustrated bodies with 2,724 packed cels and 92 legacy walking slots, covering 2,816 runtime slots. Six bodies retain some legacy walking slots. The transition review added 48 matching cardinal poses for the Frost Giant, Tome Golem and Spire Gargoyle and packed four previously retained Frost Harpy south poses after alpha cleanup. Fourteen replacement drawings addressed aim, hand continuity and gait. The largest decoded page is 7,463,424 bytes, within the 8 MiB page ceiling and the shared 20 MiB runtime budget.

Phase-controlled phone and desktop captures sampled travel, rest, preparation, release, recovery and return for all 43 bodies and eight screen bearings. Targeted Chromium and WebKit tests exercised live travel, turns, attacks and cold reopen. Ashwing's projectile still hit on arrival and missed after a real sidestep. Phone results use browser emulation. [Exact release and checks](../RELEASE_HISTORY.md#regional-towns-households-dungeons-and-creature-motion)
