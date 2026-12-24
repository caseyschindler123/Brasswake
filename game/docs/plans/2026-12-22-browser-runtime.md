# WebKit setup and earlier failure diagnosis

## Verification outcome

Adopted December 24, 2026 in the [verified tooling release](../RELEASE_HISTORY.md#verification-tools-and-browser-setup). All four Linux WebKit groups passed the pinned browser check, including WAV and MP3 decode. No failure alert fired during this run. The next changed game still needs its own entry and offline checks.

## Original plan

Complex, planned for a separate tooling release. If the runner changes browser capabilities or loses a receipt, a successful test report could misrepresent the actual game. Keep the Gameplay owner, release queue, active workflows, current installation and production site undisturbed. Protect the subsequent save hotfix with Comprehensive review.

## Evidence and decision

Ubuntu dependencies exhausted the ten-minute setup step in [WebKit 1/4](https://github.com/caseyschindler123/Brasswake/actions/runs/51317980943/job/158534373250) and [WebKit 4/4](https://github.com/caseyschindler123/Brasswake/actions/runs/51357605669/job/158670316293). The first missing shard took about 101 minutes on the [recovery run](https://github.com/caseyschindler123/Brasswake/actions/runs/51317980943/attempts/2). Two individual case recoveries took under three minutes each. The release still required a code change.

Three independent reviews compared the setup failure with scheduling, test selection and repeated local checks. The earlier full review used roughly 1,262 browser minutes across all profiles. Even division among four jobs for each profile leaves more than 110 minutes for desktop alone. A container protects against the missing shard. It cannot remove that execution time. Keep the existing worker count and [capacity requirements](../05_CODING_WORKFLOW.md#commit-ci-and-publication). No paid runners or repository setting changes.

## Changes and checks

1. Keep native Chromium installation, package verification, existing selection, timings, worker counts, timeouts, approved skips, exact replay and coverage reconciliation. Pin [Playwright on Noble](https://playwright.dev/docs/docker) 1.65.1 to the reviewed Linux AMD64 manifest and image configuration. Bind the runner's Node 24.16.0 binary. Check all three Playwright package versions.
2. Use WebKit's preinstalled libraries. Permit at most one second pull on a transient transfer failure, before any tests start. Two 240-second pulls, ten seconds for inspection and a 60-second readiness probe fit inside the original ten-minute step. Stop on a second outage, configuration mismatch, authorization failure, missing capability or failed launch. Start the shard once. Never change engines to avoid a failure.
3. Isolate the container from external networks and credentials. Make the offline test's profile directory writable to the unprivileged user. Preserve review output, alert, retry and nightly observation paths. Use a real click, decode the packaged click WAV and Tallyport MP3 and verify that one disposable browser profile survives a cold reopen. Keep the complete stopped-server journey as a separate requirement.
4. Recover the failed operation and source location from nested Playwright steps when primary diagnostics are incomplete. Never put user input, assertion payloads, URLs, raw titles of steps or stack traces in the provisional detail. The terminal verification receipt remains authoritative.
5. On the first separate tooling review, check Linux probe output, WebKit offline launch and audio results, setup times and exact receipts for all selected jobs. Compare queue, local, browser, replay and publication time separately. Do not count overlap twice. Record the real integration-to-hosted elapsed time and all failures. Return to the last verified tooling revision if validation fails. Do not install an unverified queue or publish a game change to test the launcher.

## Adoption

Local simulations exercise both workflows, storage loss, missing audio, rejected manifests, setup timeouts, receipt paths, alert redaction and failure propagation. Docker Desktop was unavailable on the development PC. The image still requires a real Linux verification. The nightly workflow keeps the locked installer on older published sources. Existing reviews, protected comparisons, diagnostic probes, rollback and hosted checks retain their own environments. The first deployment after this change must reconcile the actual verified source and queue ownership.
