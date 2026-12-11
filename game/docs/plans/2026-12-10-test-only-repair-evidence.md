# Reusing evidence for an isolated browser-test repair

## Problem and scope

The second full Eightfold review accounted for 1,428 cases on revision `6efaed15`. Eleven jobs passed. The only failed case inspected the defeated Roost drake before character import had completed. The team corrected the test in direct child `e409cfda`. A deliberately canceled import exposed a missing assertion in the earlier draft `835baf0b`. The final test proves that loading the save replaces the active character state before checking the restored corpse, loot and respawn. The later timing-table commit `1cd55583` is separate. GitHub has not run another full verification on it. The live revision remains under a separate publication hold.

This is a complex release-control change. Its consequential risk is attributing a pass to code that never ran. The team will keep original and new observations distinguishable throughout selection, execution and approval.

## Acceptance

1. Use the completed official full run as the source for the original package, core result, inventory, errors, approved skips and per-case outcomes. Record repository, workflow, commit, run, attempt, plan, baseline and artifact identities. Preserve the original failure.
2. Admit one direct child with one reviewed repair in an existing browser test. Unknown dependencies, registration changes, shared fixtures, altered allowances, and changes to game, build, tests outside scope or release machinery require a broader path. Independently review any helper import and the meaningful action and assertion contract.
3. Compare the actual Linux-built package contents before and after. Permit only the expected commit field in the release marker. Discover the entire native inventory on both sources across all profiles. Require the same cases, owner relationships and approved skip policy.
4. Execute the complete owning suite on the successor across the three supported profiles. Require every prior failure to execute and pass. Account for every remaining case exactly once using an eligible prior passing result or a specific authorized skip. Identify the revision and run that actually executed each result.
5. Diagnose or reject missing evidence, incomplete or canceled runs, ambiguous ownership, altered runtime bytes, mismatched clocks or environment identities, stale live baselines, missing/duplicate IDs, changed package and any unsupported source transition. An ordinary rerun of an unchanged commit remains a separate, simpler workflow.
6. Validate the verifier independently with controls that should fail and a hosted replay of the real repair. Make diagnostic reports unmistakable. A release must still have a trusted verification authority and explicit approval naming the exact game, verifier, archive and evidence before publication.

The narrow comparison passed on the actual saved-combat repair. Casey approved activating the protected verifier after independent validation, and the subsequent integrated release included the operator commands. [Hosted comparison](https://github.com/caseyschindler123/Brasswake/actions/runs/48670695515) · [Eightfold release record](../RELEASE_HISTORY.md#eightfold-first-play-and-release-verification)

## Milestones at implementation

- The full parent run took 91m 57s. It accounted for 1,403 passes, 24 authorized profile skips and one failure. Its two previous repairs both passed. The public game at the time was `7cebdabe`.
- The repaired case passed on all three local browser profiles. The exact Linux WebKit diagnostic passed the repaired case and its neighbor. Replacing Load with Close caused the expected failure at the new state assertion on Linux, while the neighbor passed. These observations cover the case and its control. The complete owning-suite comparison is a separate milestone.
- Implement pure admission and aggregation; exercise its positive and negative examples.
- Run a nonpublishing Linux comparison using real artifacts and actual native suite execution.
- Independently reconcile case IDs, outcomes, archives and authority. Resolve the release-control bootstrap before marking any package eligible for promotion. Retain the existing release hold throughout the transition.
- Document actual elapsed times and dispositions separately from projected savings, update the release handoff, and obtain Casey’s release approval.

[Full parent run](https://github.com/caseyschindler123/Brasswake/actions/runs/48642495579) · [Exact repair diagnostic](https://github.com/caseyschindler123/Brasswake/actions/runs/48664210556) · [Deliberately canceled import](https://github.com/caseyschindler123/Brasswake/actions/runs/48664434315)
