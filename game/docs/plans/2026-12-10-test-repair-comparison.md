# Read-only test repair comparison

A diagnostic run compares a failed, completed full verification with its direct child when the child changes one registered browser fixture. It records new execution for both revisions separately. It does not issue a verification or publication receipt.

## Milestones

- [x] Confirm the 6efaed15 to 835baf0b checkout pair and retrieve the authenticated parent run inventory.
- [x] Bind the diagnostic ref, exact source checkouts, published baseline, verified parent artifact digests and fresh package builds.
- [x] Compare complete Playwright discovery for all three profiles and select the affected registered suite plus every original failed ID on both revisions.
- [ ] Run the comparative browser jobs on Linux after Coordinator approval.

## Runner interface

The ref adapter writes a request containing the control SHA, both source SHAs, and the official parent run and attempt. Collection verifies the terminal Actions run and selects its unique per-job and package artifacts by ID. Preparation consumes exact checkouts and packages. Replay consumes the resulting suite and case IDs. These commands remain separate so a future caller can use them without adopting the diagnostic branch naming convention.

The diagnostic ref is `codex/test-repair-compare/<parent-run>/<parent-attempt>/<parent-sha>/<child-sha>`. The replay checks out the independently pinned harness and both exact game sources separately. The compared child must be a direct one-file fixture repair of the named parent.

The workflow uploads `brasswake-test-repair-diagnostic-<attempt>`. `comparison.json` binds the harness, both sources, original and comparison runs, published baseline, canonical archive and package identities, original failed IDs and counts by provenance. `case-provenance.json` retains every case and the source of its recorded outcome. `parent/` contains the original browser outcomes and fresh parent observations. `child/` contains fresh child observations. Missing observations remain visible in an incomplete report.

After authenticating the workflow and immutable control revision, a separate caller can use `publicationSummary(report, provenanceBytes)` to validate and project the compact envelope. The optional `admit` command hands exact Git facts and an independent review to the pure fixture reuse verifier. It does not convert this diagnostic artifact into verification evidence.

## First study

Full run 48642495579 attempt 1 on `6efaed15` recorded one failing case on phone WebKit shard 1. Native discovery matched all 476 IDs per profile on the parent, `835baf0b` and the stronger direct child `e409cfda`. The comparison selects 30 cases from the owning suite on each profile and source.

Keep `835baf0b` as an adverse control. The prospective comparison uses the stronger child with an explicit restored-state witness, independently exercised by the positive diagnostic run 48664210556 and the deliberate no-op diagnostic run 48664434315. The comparison report carries both fresh source observations and keeps fixture evidence admission pending an independent review of those controls.
