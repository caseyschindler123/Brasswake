# Release documentation workspaces

**Complex · tooling only.** A release record follows the source it describes. Attaching that later commit to the game project prevents automatic retirement. The [release runbook](../RELEASE.md#close) now uses a separate documentation key. The same owner finishes that key before closing the game batch.

## Verification

- The original registration accepted an extra workspace after the game commit was pinned. The new check rejects the same request before allocating a branch or workspace. A separate key finishes successfully while the game remains pinned.
- The [worktree checks](../../qa/system/worktrees.test.cjs) reproduce a held release record. Ordinary game retirement still refuses it. Explicit [record recovery](../NIGHTLY.md#storage) requires the original release receipt, owner handoff and exact merged documentation. The tests retain unexpected files and reject a different tip, a mixed change or damaged evidence.
- All 357 developer checks passed. The recorded player journey inventory stayed the same. A separate comparison matched every file in the duplicate dependency installation. Before and after its removal, builds using the retained installation matched the public HTML and reviewed package hashes.

The coordinator uses the installed recovery command after integration and records each local retirement, branch, hold and deferred expiry in the private receipts. This change requires no game publication.
