# Run targeted browser checks locally

Run these commands from the repository root with the locked Playwright dependencies and browsers already installed. The runner uses the existing game build and loopback browser configuration. Set `BW_DIST` to use an existing verified package and `BW_TEST_PORT` for an available loopback port.

```sh
node game/test/browser-check.js list --profile phone-webkit --suite venues
node game/test/browser-check.js run --profile phone-webkit --suite settlements
node game/test/browser-check.js run --profile phone-webkit --case "venues.js › venues · rendered harbor basins are deep while neighboring natural coast is shallow"
node game/test/browser-check.js run --profile phone-webkit --failed "./work/retained-webkit-job.log"
```

Copy a case ID from `list` and run it with `--id`, or use the full filename and title displayed beside that ID with `--case`. Repeat either flag to select several cases. Use the same profile and any desired suite restrictions when replaying IDs. An explicit suite uses its registered tests and dependencies. With no suite restriction, exact identity and failure selection use the full inventory for the profile.

`--failed` accepts a single-profile Playwright JSON report or a complete Playwright list-reporter job log. The runner rejects incomplete failure summaries, stale identities and ambiguous matches. Reruns use exact identities, one worker and zero retries.

Each execution creates a directory under `work/browser-checks/`. Use `--output` to create a new directory elsewhere. The directory contains the resolved case list, Playwright report and `result.json` with the invocation and outcome. Failure screenshots and traces use the usual browser settings. Selected surface fixtures can add a small readiness snapshot with the current tile, region and loading or controls status. The snapshot contains no character names, save contents or dialogue.

For Tallyport tests, `openTallyport` defaults to the fixture's visual-entry timing. Use `readyForInput` when a generated surface and enabled controls are sufficient. When a test captures a transition or final scene appearance, keep its rendering and settling assertions. `waitForSurfaceControls` checks loading and the actual joystick state after a relocation. The [coding workflow](05_CODING_WORKFLOW.md) covers release scope and evidence.
