# Nightly regression and storage

[Examine](../../.github/workflows/examine.yml) runs at 10:07 UTC daily. To rehearse it manually use the Actions interface on main. A push to `soak/<revision>` runs the same procedure from a review branch. These paths have read access only. They cannot change main or Pages.

Each sweep reads the public release receipt once to choose production code. It checks out those exact assets, sources, dependency lock and build inputs with current tests. The jobs recheck the receipt, served HTML, service worker, offline manifest, runtime, SQL engine and app manifest against the build. A changed publication invalidates the sweep. Inspect the Actions log for the pinned SHA. The production revision and test revision can differ.

The sweep runs deep simulations, deliberate faults, real play, recovery and offline checks. Desktop Chromium and phone Chromium and WebKit use isolated browser profiles. No private saves, cookies or local account sessions are used. A browser failure is reported immediately. Remaining independent journeys run so that one problem cannot hide another.

## Incident response

Give releases priority. Cancel a competing nightly job if necessary. Never cancel a release for a sweep. Check the pinned public SHA and job start times before diagnosing. Separate product, fixture, runner, resource and service failures. Test the smallest reproducible case, retain expected versus observed behavior and add a permanent boundary check if missing. A superseded result is historical only. Review and publish any authorized repair as a new candidate, through the [ordinary controls](05_CODING_WORKFLOW.md#scope-based-criteria).

## Storage

### Project cleanup

Each new registered checkout owns a separate output folder under `work/bw-qa/<id>`. Its receipts bind the project and the exact folder to that checkout. The release command prints the path as `output`. Route every builder and custom check through its own registration. Never put personal work, approvals, saves, artwork sources or gameplay studies there. Keep project decisions and durable evidence outside disposable storage. Do not create extra test directories under the private Git project record.

| Output | How to create it | When it leaves |
|---|---|---|
| Local game package | Run `node -e "require('./qa/package.cjs').build()"` from game. Standard QA builds use managed dist. A direct npm build uses game/dist. Handoff can move that package only when it verifies against the checkout tip. | After verified retirement and a complete package check |
| Profiles, temporary copies, downloads | Run custom Node checks from game with `node qa/temporary.cjs <script>`. Use `process.env.BW_SCRATCH` for disposable files. The wrapper also sets temporary directory variables. | On worker exit. Eligible abandoned scratch is reclaimed on the next check or closure. |
| One-off Node, Python and PowerShell scripts | Save plain files directly in `scripts` under the assigned output. | After verified retirement |
| Reviewed disposable captures | Use `shots` for PNG, JPEG (.jpg) or WebP. The browser runner uses its own managed cache. | After verified retirement. Ordinary passing browser screenshots already expire at test completion. |
| Unflagged diagnostic images and detailed logs | Put images directly in `failures` and .log or .txt files in `logs`. The browser runner records failed captures with its report. | Retain up to 72 hours before collection. Promote unresolved evidence or protect it first. |
| Managed previews | Release through the preview command below. | At verified retirement if unchanged, otherwise subject to the ordinary cache rules. |

Custom checks can use `process.env.BW_OUTPUT` for these folders. Use simple distinct filenames. Stop every writer before handoff. A hold, changed output, unexpected file, alternate tree or live process requires investigation. Do not clear a hold to obtain a clean receipt. The automatic scope excludes historical folders, unregistered projects and all tester data.

At handoff the owner declares the disposable material complete. The tool binds a file inventory to the owner record. After the checkout has retired, cleanup checks identity, contents, links, local main and registered refs again. It reports logical bytes removed, separate worker totals, pending expiry dates and held items. Logical size differs from free disk space. Inspect each held item with its owner. Record the reason and next review at handoff or within 72 hours. Keep existing proof if recovery is uncertain.

The next `release.cjs open` resumes eligible deferred work before starting the new checkout. Run `node game/qa/release.cjs cleanup` from the clean control checkout for an earlier pass. Recovery uses the original proof. It never republishes. There is no timer while agents are idle.

### Ordinary worker limits

Outside registered checkouts the v2 runner uses a private `brasswake-qa-v2` directory under the OS temporary folder. From `game/`, use `node qa/storage.cjs report` to forecast cleanup without creating a cache or changing any files. The JSON lists eligible names and logical bytes under `candidates`. Projected `count` and `size` cover retained ordinary completed runs only. `busy` and `held` count active workers and protected runs. `previews` counts eligible previews and `heldPreviews` counts all other recognized previews. These figures exclude unknown folders and do not measure free space. `reviewDue` uses [registration receipts](05_CODING_WORKFLOW.md#automatic-worktree-retirement) for owner follow-up only.

`npm run storage` rechecks the cache and deletes eligible files. Checks and inventory also collect on startup, and browser workers collect again when they finish. No background task runs. The report is a snapshot. Install holds before running checks or allowing another worker to start. Deletion is irreversible.

Older checkouts use `brasswake-qa-v1` and can delete even flagged material in that directory. V2 never adopts v1 or searches it for work. Preserve essential v1 evidence separately before using an older runner. Never rename, link or merge the two caches. Worker limits apply per cache. Coordinate across versions and temporary roots to keep the total at three or fewer.

| Data | Policy |
|---|---|
| Disposable browser profiles, offline files and downloads | Remove on exit. Reclaim interrupted sessions at the next launch after verifying the owner PID is gone. Never follow directory links. |
| Local concurrent sessions | Up to three. Guard for 2 GiB free and a sampled 1.5 GiB scratch budget per worker. Use one worker on a constrained machine. |
| Successful checks | Remove ordinary screenshots on completion. An explicit capture request keeps its images under the diagnostic limits. |
| Diagnostic output | Expire unflagged screenshots after 72 hours. Keep the compact result for up to 30 days. Use the newest creation or write time among remaining files in the completed run. The existing limits of twelve completed runs and 48 MiB can shorten either period. Each run allows 8 MiB of images and a 1 MiB summary. |
| Disposable previews | Use `npm run storage -- preview` from the game folder for a temporary build. When the last consumer finishes, run `npm run storage -- release-preview <preview-directory-name>`. Only an unchanged, explicitly released preview is eligible after 72 hours. Never register a current build or a playtest this way. |
| GitHub | Ephemeral workers. Tested package and Pages archive expire in one day. Reports and failure screenshots expire in three days. GitHub manages its own log retention. |
| Release history | Commit compact identities and outcomes. Do not commit generated builds, profile snapshots or test media. |

A live or reused process ID holds the directory unless its own worker has finished and released it. The collector skips completed runs with unknown files, incomplete metadata or holds. Place a `.keep` file in a finished run directory to flag an investigation. The worker also honors `hold`, `keep`, `flagged`, `investigation`, `approved`, `preserve` and `tester` flags in the result. Keep required proof and approved references outside the cache before closing the job. Held runs and preview builds are outside the 48 MiB limit. Record their owner, reason and next review in the project record. Revisit at handoff or within 72 hours, whichever comes first. The owner clears a hold only after resolving the issue.

Keep the gameplay tester's entire workspace, profiles, notes, screenshots, inputs, reports and checkpoints separate from disposable output. They remain protected at every age. The collector never searches personal folders, browser installations, historical checkouts or save backups. Existing historical test results require a separate inventory of known synthetic jobs under the same time rule. A failed outcome alone does not preserve a recording. Keep flagged cases, human approvals, recovery sources and compact outcomes. Never apply a date filter to a whole project.

### Registered source trees

Use [automatic worktree retirement](05_CODING_WORKFLOW.md#automatic-worktree-retirement) for every registered source tree. Finish documentation or QA copies after integration and game copies after verified release closure. Keep QA scratch and required evidence separate.

Both storage commands include a read-only `registrations` list from the local receipt directory. A source archive without Git metadata reports `registrationState: unavailable`. Treat that as an unknown inventory. The list omits completed IDs and protected study projects. It never opens the assigned checkout. At `reviewAt`, 72 hours after the newest registration receipt, the ID also appears in `reviewDue`. Age only prompts a check with the project owner.

| Status | Owner action |
|---|---|
| `owner-active` | Confirm whether the owner and readers still need the path. Keep all work until an explicit handoff. |
| `released` | Confirm the original integration and complete its matching closure. Keep the path closed to readers. |
| `verified` | A delivery receipt and an ID receipt are present. Resolve the hold and run the individual retirement command below. The command checks both receipts again. |
| `busy`, `interrupted`, `incomplete`, `review` | Check the project record and receipts with the owner. Preserve the path, lock and recovery branch pending review. |

After a verified game close, the private project ledger in the common Git directory pins the original delivery, source, HTML hash, main revision and registered IDs. A separate receipt ties each eligible handoff to its exact registration before checking for transient blockers such as a Git lock. Use a fresh project key for subsequent work. If the live game has moved on, the release owner can resolve a hold and run `node game/qa/release.cjs retire <project> <id>` from a clean checkout of current remote main. This checks the original proof and current ancestry, references, source and recovery checks again. It neither publishes nor needs the old game to be live. A later release cannot replace the recorded proof.

For an earlier release record mistakenly registered with the game, first inspect the original handoff and sealed closure. Only after explicit cleanup authorization, from current remote main run `node game/qa/release.cjs finish-record <project> <id> <record-tip>`. It requires one direct child of the game commit, an exact second parent and identical tree at the recorded merge, and only release history and plan documents. The original handoff must precede closure. The tool checks the registered inventory, checkout, current public HTML and unchanged game inputs. It preserves the game receipt and records separate retirement evidence. An interrupted removal, changed proof or missing registration still requires manual review. Future records follow [separate documentation completion](RELEASE.md#close).

Keep missing, damaged, interrupted or late handoffs for manual review. Never reconstruct a receipt from a newer deployment. Private checksums detect accidental damage. Keep write access to the ledger restricted to trusted owners. For recovery use the recorded commit on main at a fresh path. Older copies may also retain their branches. Reopening a released path can race removal.

### Temporary work records

Keep the [temporary plan](05_CODING_WORKFLOW.md#temporary-plans) in its registered output root. It expires with verified workspace retirement. Record each cleanup operation separately. If a completion entry is missing, reconcile the inventory with surviving files before acting again. Logical bytes removed can exceed disk space recovered when other hard links remain.

## Decision log

- 2026-12-27. Count retired plans separately. Preserve changed files and active work.

- 2026-12-27. Restrict explicit release record recovery to the exact merged documents. Ordinary deferred cleanup still requires the original verified game handoff.

- 2026-12-27. Assign local test outputs at checkout creation. Bind cleanup to verified retirement and resume due collections on the next project. Keep protected material, historical data and active owners outside automatic removal.

- 2026-12-27. Report registration state on use. Preserve an exact verified game delivery for later owner-directed retirement of a single held checkout. Keep expired assignments under owner review.

- 2026-12-26. Isolate v2 evidence from older collectors. Add a read-only forecast and limit ordinary images and released previews to 72 hours and compact results to 30 days. Gameplay testing remains exempt.

- 2026-12-26. Separate workspace completion from the QA scratch retention policy.

- 2026-12-25. Worker safeguard. Keep temporary recordings under the worker's scratch directory. The worker checks its output directory during a run and before completion. It rejects unexpected files, directories and changes to screenshot sizes. Investigate the writer if this check fails. Preserve required diagnostics separately before the next cleanup. Historical evidence remains outside the collector.

- 2026-12-26. The [hosted restore check](https://github.com/caseyschindler123/Brasswake/actions/runs/51867612301/job/160357484678) interrupted an image download when it reloaded the character list. An image cancellation can also fail the service worker’s request. Before that deliberate reload, wait for both sets of art requests to finish and for half a second without new art activity. Keep the network failure checks, exact backup comparison, reload assertions and existing time limit.

- 2026-12-25. Before the warrant and shakedown checks reload a resolved fight, require the sound queue and active effects downloads to empty within 12 seconds. [Phone Chromium](https://github.com/caseyschindler123/Brasswake/actions/runs/51856350240/job/160320871355) reported a canceled hit sound even though the answer sound had finished. Keep the specific answer download, payment deadline and network failure checks.

- 2026-12-25. Leave worktree removal to verified release closure. The QA collector's scope stays unchanged.

- 2026-12-25. In the warrant settlement check, wait for the correct-answer sound to finish downloading before reloading the save. [Phone WebKit](https://github.com/caseyschindler123/Brasswake/actions/runs/51846275222/job/160288504042) reported a canceled request after the page had already loaded. Start listening before Run and check payment concurrently. A missing transfer fails after 12 seconds. Keep the existing payment deadline, reload assertions and network failure checks.

- 2026-12-25. One scheduled read-only sweep exercises the public version. The browser runner owns and bounds its scratch files.
