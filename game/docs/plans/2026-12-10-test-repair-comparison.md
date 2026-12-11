# Comparing an isolated browser test repair

## Scope

A completed full verification can supply earlier results when one existing test changes and the game package stays identical apart from its revision marker. The comparison runs the entire registered suite on the corrected revision, using three parallel browser jobs. Each result records the revision, run and attempt where the case actually executed. Original failures remain in the evidence.

The release owner uses the [repair procedure](2026-12-10-test-only-repair-evidence.md) after independent review. Ordinary minor and moderate changes use the existing impact selector. A confirmed environment failure on unchanged source can use GitHub's failed-job rerun.

## Starting the read-only comparison

1. Obtain the original full run, attempt and game source. Confirm the repaired source is a direct child with a single reviewed change in an existing browser test. Verify it reaches the intended behavior and fails when that action or outcome is deliberately removed.
2. Record the review as `game/test/release-reviews/<child>.json` on a separate direct child of the exact control revision. This commit adds only the review document. The operator independently checks the reviewer’s bytes, including their SHA-256, before sending the Git refs. Keep the game source and the review source distinct.
3. Push the review commit to `codex/repair-review-input/<control>/<child>`. Push the control revision to `codex/test-repair-compare/<parent-run>/<attempt>/<parent>/<child>/review/<review-commit>/<review-sha256>`. On Windows use `git -c core.longpaths=true push --atomic` when sending these two refs together. A comparison without the review suffix is a diagnostic observation. It cannot support promotion.
4. The preparation job authenticates the original GitHub results and rehashes the original archive. It compares actual Linux builds and the full test inventories. The child archive is built once and shared with the browser jobs. Each child job runs one worker. Preserve the failing job's trace if a required case fails.
5. The final job checks the independently reviewed action, its deliberately failing control, and the completed case records. Inspect `comparison.json` and `case-provenance.json` in `brasswake-test-repair-diagnostic-<attempt>`. They identify the original failure, the corrected source, the archive, the live baseline, and the exact earlier and fresh case counts. Only a separately installed protected verifier can accept this evidence in a final release review. Casey approves publication after that review.

## Eightfold rehearsal

The complete parent run accounted for 1,428 combinations on revision `6efaed15`. The saved-combat test failed because it looked for the corpse before the new world finished loading. A deliberate Close action showed the earlier draft `835baf0b` could pass without loading. The repaired case on `e409cfda` proves the active character state changed. It also checks corpse identity, loot and future respawn. [Original full verification](https://github.com/caseyschindler123/Brasswake/actions/runs/48642495579) · [Exact repair](https://github.com/caseyschindler123/Brasswake/actions/runs/48664210556) · [Deliberately canceled restore](https://github.com/caseyschindler123/Brasswake/actions/runs/48664434315)

Native discovery registers 27 tests from the edited file and three related creature-attack tests per profile. That gives 90 fresh executions and 1,338 earlier outcomes to reconcile. An early preparation attempt found a mismatch in the review-ref name. During its retry we identified the file-versus-suite counting error and stopped before browser execution. The revised rehearsal binds the complete registered suite. The completed comparison passed in 15m 46s, with 90 fresh passes and 1,338 retained outcomes. The protected verifier was activated after independent validation. The integrated bootstrap subsequently received full verification and Casey’s approval for publication. [Hosted comparison](https://github.com/caseyschindler123/Brasswake/actions/runs/48670695515)
