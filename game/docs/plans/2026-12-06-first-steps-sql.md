# First Steps SQL and combat training

Status: planned for the coordinated First Steps release.

The change spans ship progression, dojo animation, the combat query interface, and recovery of older saves. Missing practice progress can block the guide.

- Tamsin asks for cargo destinations. Inspect the manifest, run a real query against its practice copy, and acknowledge the result before the boat continues.
- Watch Odalys strike the dummy and two students run three queries. Show the source table and the editor before each result and strike. Allow pausing, replay, and skipping.
- Select the path’s guaranteed starter action before writing the first independent query. Resume an unfinished draft and use existing lesson and practice flags to recover older saves.
- Keep lesson explanations in the Ledger. Preserve guide indices and pay the existing 25 gold once.

The boat calls openCargoLesson after the Ledger phase. The animation integration supplies playSparStrike and pauseSparring. The coordinator checks the combined playthrough and owns release verification.

## Local verification

- Core verification and packaging passed with npm run verify -- --defer-ui.
- Eight focused Chromium checks passed across phone and desktop. The checks covered actual cargo SQL and acknowledgment, the three-turn replayable match, unfinished quiz recovery, and Ledger review through the standard player flow.
- Reviewed the 390 × 720 and 1280 × 800 sparring captures. The combined boat progression, painted sparring motion, and earned profession journeys remain integration checks.

## Decision log

- 2026-12-06. Move the manifest query aboard and teach the three SELECT forms through the same editor used in combat. Save the dummy action and draft per character.
