# Testing architecture and pending release verification

Casey authorized implementation on December 10, 2026. Publication requires a new explicit approval after independent verification. The pending game source is `c04fedc671a775585520cd46a49d42ccada383ad`. The live game is `7cebdabe64accabe1f149ac5724a3d71f2bfe5ba`.

## Release hold

The [previous verification](https://github.com/caseyschindler123/Brasswake/actions/runs/48586246202) concluded canceled. The existing Pages publishing workflow was disabled while its replacement is built. The selected candidate, pending source queue, prior passing results and failed assertions are preserved. The subsequent gameplay project continues in isolation.

## Implementation and acceptance

| Work | Evidence required | Verification status |
| --- | --- | --- |
| Baseline and visibility | Job, setup and case timings, failure classes, prior runner costs and player-facing status, with incomplete runs labeled | Measured all fourteen rounds and reconciled reporter totals |
| Game domains and test layers | Consumer map, a behavior-preserving extraction, deterministic lower-layer tests and representative actual input | Cartography extraction passed the domain and native controls |
| Selective verification | Versioned auditable impact plan, transitive coverage, deletion and unknown fallback, minor artwork, isolated rule and high-risk fixtures | Exact range selector and mixed/per-profile inventory controls verified locally |
| Fixtures and local reproduction | Shared deterministic setup, explicit readiness, exact case/profile commands and preserved failure evidence, including Middle pier control | Exact local runner and hosted red/green diagnostic exercised |
| Workflow and publication | Nonpublishing verification, shared verified artifact, eligible profile matrix, checks for incomplete results, no automatic release retries | Minor in-world art and per-case receipts passed on GitHub. The moderate diagnostic exposed three WebKit floor checks. Promotion is held |
| Builder and coordinator contracts | Revision-bound executed evidence and combined checks, negative cases for unsupported claims, migration rules for older queue entries | Five real developer receipts validated. Independent single-run and held-migration controls passed. Independent operator review confirmed a single dispatch under concurrent requests, recovery after a rejected request, and a hold after an ambiguous response |
| Independent validation | Fault controls and a targeted repair exercise followed by an actual integrated candidate run, retained failures and assurance limits | Independent checks covered selection, exact outcomes, skips, archive identity, held migration and diagnostic failure recovery. The original three floor checks passed in the [targeted GitHub run](https://github.com/caseyschindler123/Brasswake/actions/runs/48608630067). Final verification requires successful combined preflight on the corrected Git integration |
| Final decision | Measured outcomes, operating guide and exact candidate for Casey to approve | Publication held |

The local preflight also identified a repository isolation defect. Git supplied its linked-worktree context to a child test that initialized a disposable repository. That child changed the shared clone’s bare setting and local test identity. The coordinator stopped the test, restored the intended settings and checked the held refs. All 4,214 tracked status records in the primary checkout matched the earlier inventory. The canceled local preflight supplied no passing combined receipt. The new acceptance check must exercise the installed Git command in a disposable linked checkout and verify its parent, sibling and child repositories.

A new repair receives only the targeted verification needed to establish it is ready for another final decision. Ordinary development and diagnosis use separate worktrees. Every status report distinguishes the source under test, production artifact identity, tests actually executed, existing evidence and any unexecuted coverage. The coordinator reconciles the exact combined tree and preserves observability of all planned cases and approved skips.

[Engineering findings and measured trials](../TESTING_AND_RELEASE_REPORT.md)
