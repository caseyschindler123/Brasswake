# Read CI execution metrics

Run these commands from the repository root. The reader neither starts workflows nor publishes. Reports emit test file names, profile names and opaque case IDs. They omit story-bearing test titles, logs, trace contents and assertion values.

```powershell
node game/test/ci-metrics.js status 48586246202
node game/test/ci-metrics.js status 48586246202 --metadata-only
node game/test/ci-metrics.js status ./evidence/c04fedc6-ci --snapshot > c04-metrics.json
node game/test/ci-metrics.js summary ./evidence/c8425782-ci ./c04-metrics.json
node --test game/test/ci-metrics.test.js
```

A numeric run ID uses authenticated `gh` read APIs for the repository. `--metadata-only` reads status and job timings without requesting completed browser logs. The default reads available browser logs in memory and keeps no log or ZIP. `--json` emits the report as structured output. `--snapshot` exports the anonymized observations so a later summary can run offline. Keep one snapshot per run attempt. When a run was retried, use separate archived snapshots for the original and the retry.

A local run directory contains `run.json` in `gh run view --json attempt,databaseId,headSha,status,conclusion,startedAt,jobs` format and optional `job-<id>.log` or `raw-job-logs/<id>.log` files. The older paired `raw-jobs.json` and `failure-intake.json` archive is accepted too. Optional `planned-browser-totals.json` contains the exact candidate and profile shard inventories from discovery. The older archive reports its official workflow conclusion as unknown if that conclusion was not saved with the job evidence. [Historical baseline](ci-metrics-baseline.md)

## Interpret the report

- Wall time spans run start to the last completed job, or the first recorded job start when the archive lacks run start. For active runs or missing job events it is a lower bound. Runner time sums completed job intervals, including concurrent jobs. The browser breakdown shows checkout and dependency setup, build, engine install, verification and evidence uploads. Rounded timing steps and gaps can prevent their sum from matching runner occupancy exactly. Verification includes Playwright setup and teardown. Case durations come from reporter lines and can be rounded.
- A skip is a Playwright terminal skip. An unreported case is part of a known plan with no retained terminal result. A canceled job can still contain valid earlier passes and failures. An unavailable log or unknown case count prevents a complete coverage claim. A failure before Playwright has its own failed-step entry rather than an invented test failure. A trace-only failure may lack a terminal marker.
- Slow cases rank by observed p90 case duration. Failure counts group by source file and by case ID plus browser profile. Repeated exposure counts observed passes beyond the first, with the number of cases that passed in multiple run attempts. That value measures time spent observing repeated passes across these inputs. It does not identify removable coverage.
- A case with both outcomes can have several kinds of comparison evidence. `sameSha` groups identical Git source. A cross-SHA runtime match requires exact HTML, offline manifest and service worker hashes in each candidate's `core-build-receipt.json`. The fixture fingerprint covers the local Git object IDs for the test tree, lockfile and Playwright config. A changed fixture-tree fingerprint does not say which exact test changed. Unknown fingerprints remain unknown. None of these comparisons alone establishes the cause of a pass/fail change.
