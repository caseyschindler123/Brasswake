# Exact browser shard evidence

This release-integrity follow-up starts at d3cfa17f280a834db93e512b79516d9686b47457. A different or incomplete execution set must fail verification even when Playwright exits successfully.

## Milestones

- [x] Locate the current shard discovery, reports and candidate receipt. Establish the profile-specific skip baseline from passing shards and the current conditional skip rules.
- [x] Capture IDs and completion status alongside the existing Playwright reporters. Retain a partial candidate receipt when execution fails.
- [x] Compare each shard to pre-discovery and check the disjoint profile-wide union against unsharded discovery. Preserve timed allocation, native splits and legitimately empty shards.
- [x] Exercise passing, missing, overlapping, unexpected skip and duplicate execution cases locally.

## Local verification

- The approved profiles contain six phone Chromium skips, nine phone WebKit skips and nine desktop Chromium skips. Each ID matched current discovery, a source skip rule and an observed skip in the passing `cf86cb1d` or `c8425782` verification inventory.
- A normal WebKit one-way run and both sides of a desktop Chromium two-way run produced passing receipts. A legitimately empty WebKit shard produced an empty receipt. A separate launcher failure preserved its failing case ID, HTML report and trace.
- The full discover-only comparison matched all 474 IDs per profile with no overlap. Existing timing coverage selected native four-way allocation for this inventory. Focused protocol checks exercised modeled timed allocation and aggregate coverage.

Local implementation is ready for Coordinator review. Hosted verification and publication remain pending.
