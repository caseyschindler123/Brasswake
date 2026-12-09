# Hosted Developer Mode

Locally verified for the coordinated Central Lake release. Full candidate CI and publication are pending.

Casey can open Developer mode from the character list on desktop or from the installed phone PWA. Each activity starts a temporary character in the real game. The preset can select a build, opponent, lesson, fishing skill or other bounded starting option. Activity rules, randomness, costs and settlement use the normal gameplay path.

## Design

- Selecting Developer mode starts a separate document at the same index. Saved games and preferences use a disposable in-memory adapter from the start of that document. Neither saved characters nor any earlier practice run supply its initial data.
- Only catalog choices enter an activity. Unknown IDs, unknown choices and ambiguous route parameters open the activity picker. Reset and reload create a fresh attempt. Activities returns to the picker and Exit to title opens the ordinary character menu. Restored history documents discard the departed session.
- The selector groups field work and fishing, combat and theft, contracts and teaching, and open SQL. The selected activity and its finite options determine the genuine native starting state. The existing game editor and action controls run the activity.
- Fill buttons write SQL into the current editor. The native grader must verify the requested result first. Binary tasks provide correct and incorrect examples. A graded task can decline a partial example when its real grader will not produce one. Open SQL offers a read-only example to edit. Players run the query themselves.
- Cloud initialization and Claude hot-state callbacks stay disabled in a practice document. Account files, save codes, clipboard export, deletion and offline-download controls are unavailable there. The installed worker can serve the same verified index and dependencies offline. Browsing an ordinary game in another tab continues to use its usual persisted state and concurrency checks.
- Hosted practice has no loopback Dev bridge. Its catalog can only set up the finite menu activities. Runtime code continues to enforce the native actions and ownership rules.

## Milestones and checks

- [x] Pin the work to `66fdd516c1f1567a266e970bd5fbfb7294b2f2b9` in isolated `codex/hosted-practice`.
- [x] Integrate the title picker, disposable startup and native editor adapters.
- [x] Exercise the [native activity catalog](2026-12-08-developer-mode-activity-catalogue.md). Fifteen native outcomes and twelve fresh-world farm starts passed.
- [x] Verify ordinary saves and preferences byte-for-byte, including a concurrent live tab and an active cloud and hot adapter. Tested invalid routes, reset, reload, Back, Forward and exit. A full Chromium back-forward-cache restore reopened practice with cleared preferences.
- [x] Open 390×720 and 1280×800 captures. Browser regression passed all ten configured cases across phone Chromium, phone WebKit and desktop Chromium. Desktop verified the complete 4,331-file offline package and ran Sandbox SQL with networking disabled.
- [ ] Integrate with Central Lake, register the combined source, and follow exact-candidate CI and hosted verification. Add the published commit, Actions run, hosted hash and limits to [Release History](../RELEASE_HISTORY.md) when verified.
