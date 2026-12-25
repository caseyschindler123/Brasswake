# Documentation for each release

Complex. A rule change can leave contradictory instructions in play, and a false alarm could block an urgent repair. Compare the exact published revision with the proposed build. Keep one current review per release and ordinary Git history. No snapshots of the game, permanent test output or extra browser worker.

- [x] Check the live baseline and release controls. Identify outdated descriptions in the current guides. Preserve historical decisions and prior release evidence.
- [x] Correct current instructions and their links. Require coverage of production changes, evidence of new and removed wording, and an explanation when existing documentation is still correct.
- [x] Exercise positive and negative examples, including a partial update, a stale statement, a broken link, unrelated churn, a restoration and a later repair. Check the same rule before browser jobs and before publication.
- [ ] Trial the exact tooling on a nonpublishing branch. Record timing, limitations and activation. Coordinate the updated base with Living Wilderness.

A release owner must read the affected sections and compare them with observed play. Automatic checks can establish changed text, quoted evidence, file coverage and links. They cannot infer an unwritten rule or establish that an explanation is truthful.

## Evidence and diagnosis

- The [initial nonpublishing review](https://github.com/caseyschindler123/Brasswake/actions/runs/51808137503) checked documentation in 310 ms. Both phone jobs exposed a reload race in town work. A walking resident requested a garment after five stable frames and before navigation. Chromium cancelled robe-w2.webp and WebKit cancelled work-turn.webp. A focused WebKit check found one pending layer when pausing after the five frames. Pause the local scene after the view settles, then drain pending layers, verify five stable frames and assert zero pending layers. A second check exposed a paused world behind Wex’s payment dialogue. Finish that conversation and compare the saved payment both before and after dismissal. Preserve both reloads, all request failures, payment, owner identity and the no-repeat check. No timeout, skip, asset baseline or production changes.
- Local controls cover additions, replacements, removal, unchanged rules, missed files, outdated reviews, planned sections, old wording in other guides and broken local links. A temporary staged tree using 22 actual Wilderness paths rejected missing evidence and an incomplete entry. A synthetic clock change verified both text versions, and a later code edit invalidated the review. A shallow checkout also exercised the production comparison. No edits to the Wilderness branch.
- The guide now follows the actual competition board and campaign state. The previous examination route, paid bracket and obsolete prizes are absent from current instructions. The manuscript and continuity index identify the released story. Prior decisions remain historical.

- In the [second trial](https://github.com/caseyschindler123/Brasswake/actions/runs/51810260279) the explicit pending check caught a false ready signal. An independent three-frame experiment on both installed engines returned false after one call to the asynchronous predicate. The pinned Playwright runner treats its promise as truthy. Count consecutive frames synchronously and verify the returned count. Any pending image, view change or unready effect resets the count. The test still requires both reloads and rejects failed requests.
