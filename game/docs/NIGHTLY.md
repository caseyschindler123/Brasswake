# Nightly regression and storage

[Examine](../../.github/workflows/examine.yml) runs at 10:07 UTC daily. To rehearse it manually use the Actions interface on main. A push to `soak/<revision>` runs the same procedure from a review branch. These paths have read access only. They cannot change main or Pages.

Each sweep reads the public release receipt once to choose production code. It checks out those exact assets, sources, dependency lock and build inputs with current tests. The jobs recheck the receipt, served HTML, service worker, offline manifest, runtime, SQL engine and app manifest against the build. A changed publication invalidates the sweep. Inspect the Actions log for the pinned SHA. The production revision and test revision can differ.

The sweep runs deep simulations, deliberate faults, real play, recovery and offline checks. Desktop Chromium and phone Chromium and WebKit use isolated browser profiles. No private saves, cookies or local account sessions are used. A browser failure is reported immediately. Remaining independent journeys run so that one problem cannot hide another.

## Incident response

Give releases priority. Cancel a competing nightly job if necessary. Never cancel a release for a sweep. Check the pinned public SHA and job start times before diagnosing. Separate product, fixture, runner, resource and service failures. Test the smallest reproducible case, retain expected versus observed behavior and add a permanent boundary check if missing. A superseded result is historical only. Review and publish any authorized repair as a new candidate, through the [ordinary controls](05_CODING_WORKFLOW.md#scope-based-criteria).

## Storage

The local runner creates a private `brasswake-qa-v1` directory under the OS temporary folder. `npm run storage` reports its path and reclaims expired output. The same collection runs before and after checks.

| Data | Policy |
|---|---|
| Disposable browser profiles, offline files and downloads | Remove on exit. Reclaim interrupted sessions at the next launch after verifying the owner PID is gone. Never follow directory links. |
| Local concurrent sessions | Up to three. Guard for 2 GiB free and a sampled 1.5 GiB scratch budget per worker. Use one worker on a constrained machine. |
| Successful checks | Keep a compact summary. Retain screenshots only for an explicitly requested capture review. |
| Diagnostic output | Maximum 8 MiB of images and 1 MiB of summary per run. Keep at most twelve completed runs, 48 MiB total and seven days, whichever limit comes first. Record essential unresolved failures separately before expiry. |
| GitHub | Ephemeral workers. Tested package and Pages archive expire in one day. Reports and failure screenshots expire in three days. GitHub manages its own log retention. |
| Release history | Commit compact identities and outcomes. Do not commit generated builds, profile snapshots or test media. |

Sampling has no effect while the machine is off. Cleanup runs on next use. A PID collision conservatively preserves the directory. The collector never targets browser installations, personal folders, project worktrees, existing historical storage or save backups. Reuse locked tools. Remove project-created temporary worktrees after verified integration, with clean status, ownership and retained source confirmed. No per-test clones or per-run dependency caches.

Use [automatic worktree retirement](05_CODING_WORKFLOW.md#automatic-worktree-retirement) for every registered source tree. Finish documentation or QA copies after integration and game copies after verified release closure. Keep QA scratch and required evidence separate.

## Decision log

- 2026-12-26. Separate workspace completion from the QA scratch retention policy.

- 2026-12-25. Planned worker safeguard. Keep temporary recordings under the worker's scratch directory. The worker checks its output directory during a run and before completion. It rejects unexpected files, directories and changes to screenshot sizes. Investigate the writer if this check fails. Preserve required diagnostics separately before the next cleanup. Historical evidence remains outside the collector.

- 2026-12-26. The [hosted restore check](https://github.com/caseyschindler123/Brasswake/actions/runs/51867612301/job/160357484678) interrupted an image download when it reloaded the character list. An image cancellation can also fail the service worker’s request. Before that deliberate reload, wait for both sets of art requests to finish and for half a second without new art activity. Keep the network failure checks, exact backup comparison, reload assertions and existing time limit.

- 2026-12-25. Before the warrant and shakedown checks reload a resolved fight, require the sound queue and active effects downloads to empty within 12 seconds. [Phone Chromium](https://github.com/caseyschindler123/Brasswake/actions/runs/51856350240/job/160320871355) reported a canceled hit sound even though the answer sound had finished. Keep the specific answer download, payment deadline and network failure checks.

- 2026-12-25. Leave worktree removal to verified release closure. The QA collector's scope stays unchanged.

- 2026-12-25. In the warrant settlement check, wait for the correct-answer sound to finish downloading before reloading the save. [Phone WebKit](https://github.com/caseyschindler123/Brasswake/actions/runs/51846275222/job/160288504042) reported a canceled request after the page had already loaded. Start listening before Run and check payment concurrently. A missing transfer fails after 12 seconds. Keep the existing payment deadline, reload assertions and network failure checks.

- 2026-12-25. One scheduled read-only sweep exercises the public version. The browser runner owns and bounds its scratch files. [Plan](plans/2026-12-25-quality-rebuild.md).
