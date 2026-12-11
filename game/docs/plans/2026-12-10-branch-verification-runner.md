# Branch verification runner

The Linux runner verified the integrated release in 75m 29s and supplied the archive used for publication. [Eightfold release record](../RELEASE_HISTORY.md#eightfold-first-play-and-release-verification)

## Acceptance

- [x] Verify branch pushes and pull requests to main in a read-only workflow. Pin the checked-out source to the exact event SHA.
- [x] Build the selected game once, share its archive, and verify the contents of the offline inventory in every consuming job. Keep the test-only server separate.
- [x] Pin Node and use the browser binaries selected by the Playwright lockfile on Ubuntu 24.04. Preserve the existing case assertions, deadlines, workers and retries.
- [x] Require matching source, plan, archive and test receipts before recording verified-only status. Exercise missing, cross-run, skipped and corrupt evidence in protocol tests.
- [ ] Confirm first GitHub execution and a same-SHA failed-job rerun. The release coordinator owns this verification.

## Entry points

Use the [verification workflow](../../../.github/workflows/verify.yml) on `codex/verify/**`. A pull request to main checks its GitHub merge commit and records diagnostic evidence. Manual dispatch is available on a matching verification branch once the workflow is on the default branch.

- `codex/verify/probe/**` records diagnostic evidence. A fast-forward push compares with the prior branch SHA. The first push can use the exact first parent. If neither is available or suitable, the run selects full coverage.
- Other verification branches compare with the game currently hosted, verified independently by release metadata and HTML hash. Use `codex/verify/full/**` or manual scope `full` for the complete inventory. A readable published revision with insufficient prior acceptance evidence selects full coverage. If the live revision cannot be identified or is unrelated to the candidate, scope selection stops before launching the matrix.
- Minor browser work uses one shard per profile, moderate work uses two, and full work uses four. An intentional docs-only run retains core protocol checks and has no package.
- For an unchanged infrastructure or test-runner failure, the coordinator can rerun only the failed jobs in the existing run. Successful siblings are reusable only with matching SHA, run, plan, package and archive. Artifacts are retained for 14 days. A source correction uses a new verification run. [GitHub rerun behavior](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs)
- A rollback candidate also runs the interrupted offline update and real save and reopen check. It reuses the recovery package and builds the historical outgoing game for comparison. The coordinator owns scheduled published-game verification and the existing verified tag.

## Hosted baseline health

Selective final verification requires two independent observations. The live Pages marker, HTML and content-addressed game script identify the deployed commit. Read-only Actions metadata must also show a successful hosted gameplay check for that exact commit on the official main-branch publication workflow. An approved minor publication qualifies through its own hosted check. For a legacy Pages push, the completed full playable recording supplies equivalent evidence. The hashed selection records the accepted workflow, run, attempt, job and timestamp.

A comprehensive nightly failure or cancellation after that acceptance forces full coverage. A later nightly can clear it by completing the full hosted recording for the same live SHA. A green run that skipped hosted gameplay after Pages moved leaves the failure outstanding. The scheduled workflow's main SHA identifies its code, while its recording job names the game commit actually tested. Missing, changing or incomplete Actions metadata also selects full coverage. Diagnostics keep their original comparison base.

Triage a failed nightly using its run and attempt, then reproduce the affected checks. A corrected candidate can proceed through the full inventory and normal approval and hosted checks. Its successful publication establishes the next baseline. Promotion of a selective candidate checks health again before staging the approved archive. A change in health calls for a new full verification run on that candidate. A run that only rechecks a candidate already live performs the hosted checks again. The read-only history lookup includes a 70-day lookback before publication to account for preexisting runs and retries. [Workflow execution limits](https://docs.github.com/en/actions/reference/limits) and [rerun limits](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs).

## Local parity

Use the root [Node lock](../../../.node-version) and run `npm ci` from `game`. CI uses the locked Playwright CLI to install the selected engine and its system packages on Ubuntu 24.04. Local Windows runs cover browser cases with the same Playwright revision. They leave Linux bootstrap, cold start and hosted behavior to Actions.

From `game` run `node test/impact-plan.js --base <base> --head <head> [--full]`, `npm run test:protocol` and `node test/browser-shard.js phone-webkit 1/2 --list` for impact, protocol and actual case discovery. Set `BW_UI_SUITES`, `BW_SCENES` and `BW_SCENE_PROFILES` from the selection. With `BW_DIST` set to a trusted matching package, the same browser runner serves that production package. A local diagnostic with older production bytes records both the harness and game SHAs and the original HTML, manifest and worker hashes. Its evidence is separate from the frozen release candidate. Fixture routes such as `/__dev` exist only on the localhost test process.

## Hosted exact-case diagnosis

Find a stable Playwright ID using `node game/test/browser-check.js list --profile phone-webkit`. On a candidate containing the diagnostic workflow and the Browser Check CLI, the release coordinator can push that same SHA to `codex/check/phone-webkit/<id>`. Append more IDs as separate ref segments to run up to six exact cases of the same profile. A different repair SHA can be checked on the same branch with a normal fast-forward push. This needs no change to the default branch.

For a candidate that predates the diagnostic workflow, use one child commit adding only its workflow, runner, Browser Check CLI and Node pin. The branch `codex/check/parent/phone-webkit/<id>` tests the child’s single exact parent. The workflow builds the tested SHA with its own lockfile. The diagnostic wrapper's SHA and browser-runner source are recorded separately. A source or fixture edit belongs on the tested side of that parent boundary.

The read-only [exact-case workflow](../../../.github/workflows/browser-check.yml) returns the real exit status and retains exact source, plan, outcome and failure traces in `exact-browser-diagnostic`. This workflow does not generate a verified-candidate receipt.

## Evidence for the approval gate

The workflow uploads `verified-game-package` as a root-level `game.tar` and `package-receipt.json`. Before extraction each consumer checks the archive digest. It then checks the source stamp, HTML, worker and full offline inventory. Package identity is the SHA-256 of the compact JSON identity object in the package receipt.

The aggregate uploads `verified-candidate` for final runs or `diagnostic-verification` for PRs and probe branches. Both contain `verified-candidate.json` and the original hashed `selection.json`. Together they record the exact SHA, run/attempt, complete plan, observed published baseline, package artifact ID, package and archive hashes, and selected successful job IDs. Publication requires Casey's separate approval.

A final run first verifies the live marker and bytes and checks ancestry. A failed live lookup or unrelated candidate stops in scope selection while its inexpensive job can be retried. A readable live revision with missing hosted acceptance evidence still requires full verification.
