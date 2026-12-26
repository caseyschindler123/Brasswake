# Retaining small test results

This is a complex storage change because browser tests may share the machine with other workers. The current runner already keeps downloads and profiles in disposable scratch. Historical recordings and their recovery records are outside this change.

## Acceptance

- During a check and at completion, reject unexpected persistent output, including a trace ZIP or unregistered attachment directory.
- Keep existing summary and image budgets. A failed run must still support a bounded screenshot. Normal cleanup must leave unrelated workers alone.
- Verify the failure on the previous implementation and run isolated storage tests and the inventory command.

## Status

[Integration review](2026-12-26-current-workspace.md) covers the current runner. The new synthetic ZIP case failed on the original worker. Eight focused storage and documentation tests passed with the existing YAML dependency. The inventory command passed. The integration owner verifies the browser journeys separately. No publication or historical cleanup by the runner.
