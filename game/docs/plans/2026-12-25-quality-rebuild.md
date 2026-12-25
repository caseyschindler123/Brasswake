# Replacement verification and delivery

Complex. A false pass can lose a character, ship the wrong game or expose incomplete assets. Casey authorized a replacement with independent design, retirement after validation, storage limits and ordered release. No player data is used. Storyline precedes Living Wilderness once the reviewed system is active.

## Milestones

- [x] Pin live, main, held sources and instructions. Isolate implementation. Leave unrelated work and accumulated files alone.
- [x] Separate first-principles design for rules, gameplay and continuity using production-only inputs. Review cross-team objections.
- [x] Implement automated game checks, actual player journeys, state recovery, deterministic simulations, bounded output and release verification.
- [x] Validate detection against historical failures after independent implementation. Check real browsers, offline use, exact package, interruptions and resource budgets.
- [x] Trial candidate and nightly on GitHub with publishing disabled. Require complete results and inspect relevant captures.
- [x] Retire superseded code, commands, instructions, schedules and active references. Verify the final revision before main. Carry both verified safety repairs forward into Storyline. Do not publish separately.
- [ ] Hand off Storyline first. Verify published identity, then release Living Wilderness. Record outcomes and limits.

## Acceptance

Developer feedback in seconds, standard checks in minutes. Aim for verified live in ten minutes for small fixes, thirty for ordinary work and sixty for complex changes. Record measured wall time, job costs, failures, and limits separately. No automatic pass after retry, weakened expectation, absent check, stale artifact, or changed baseline. Run all three browser profiles and use independent save oracles and real loads. Exercise nightly against a pinned public game. Cap bytes, count, age and interrupted-run debris without touching other folders. Preserve recoverability through Git snapshots and durable release records.

## Trial evidence, 25 December

- [Nightly rehearsal](https://github.com/caseyschindler123/Brasswake/actions/runs/51786286447) matched the live build at 48d976cd. It exposed a real WebKit class selection failure on first play. [Follow-up](https://github.com/caseyschindler123/Brasswake/actions/runs/51786453056) proved the repair. Waiting for a click sound to settle in two tabs removed an unrelated reload race.
- [First complete review](https://github.com/caseyschindler123/Brasswake/actions/runs/51787195149) took 8m10s including setup, 65 browser journeys across three profiles and reconciliation. No publication. Further checks cover generated routes, alchemy and duplicate slot IDs. A synthetic duplicate in one world previously selected the wrong record. Recovery now preserves raw export and rejects ambiguous ownership. Equal IDs across independent worlds remain valid.
- Independent teams challenged SQL execution versus correct results, earned versus seeded state and single versus competing writers. Fault controls include 19 seeded rules and 11 historical save cases. Browser checks also challenge hidden controls, animation and drawing. Actual offline storage is exercised by disposable browsers. Visual review included Tallyport on both sizes. No physical phone or personal data was used.
- The practice alchemy shortcut displays two overlapping controls. The journey selects Open workbench, verifies a correct brew and item count and closes the bag. The separate Close versus Leave ambiguity remains open. Four painted overlaps in the field survey require visual judgment. This inventory cannot establish one-for-one parity across all earlier scenarios.

## Verification and rollout

See the [verified review record](../RELEASE_HISTORY.md#verification-rebuild-25-december-2026-utc). The final candidate took 512 seconds including setup, three parallel profiles (24, 25 and 25 cases) and archive comparison. The 67 local Node checks ran in seconds. Local recovery checks covered thirty consecutive runs, interruption, concurrent ownership, disk refusal, invalid paths and expiry. No release-time claim follows from these measurements. The first joint deployment is recorded in the Pilgrimage [verified release](../RELEASE_HISTORY.md#pilgrimage). Scheduled sweep results are tracked separately.
