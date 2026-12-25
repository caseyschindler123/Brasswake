# Replacement verification and delivery

Complex. A false pass can lose a character, ship the wrong game or expose incomplete assets. Casey authorized a replacement with independent design, retirement after validation, storage limits and ordered release. No player data is used. Storyline and Living Wilderness remain on hold.

## Milestones

- [x] Pin live, main, held sources and instructions. Isolate implementation. Leave unrelated work and accumulated files alone.
- [x] Separate first-principles design for rules, gameplay and continuity using production-only inputs. Review cross-team objections.
- [ ] Implement automated game checks, actual player journeys, state recovery, deterministic simulations, bounded output and release verification.
- [ ] Validate detection against historical failures after independent implementation. Check real browsers, offline use, exact package, interruptions and resource budgets.
- [ ] Trial candidate and nightly on GitHub with publishing disabled. Require complete results and inspect relevant captures.
- [ ] Retire superseded code, commands, instructions, schedules and active references. Verify the final revision before main. No game changes in the infrastructure cutover.
- [ ] Hand off Storyline first. Verify published identity, then release Living Wilderness. Record outcomes and limits.

## Acceptance

Developer feedback in seconds, standard checks in minutes. Aim for verified live in ten minutes for small fixes, thirty for ordinary work and sixty for complex changes. Record measured wall time, job costs, failures, and limits separately. No automatic pass after retry, weakened expectation, absent check, stale artifact, or changed baseline. Run all three browser profiles and use independent save oracles and real loads. Exercise nightly against a pinned public game. Cap bytes, count, age and interrupted-run debris without touching other folders. Preserve recoverability through Git snapshots and durable release records.
