# Seasons economy and progression measurements

Use Node 24. Run the [existing progression replay](progression-release.md) on the pinned source for native controls. Its estimated travel and SQL timing and archived fishing fixtures belong in a separate evidence set. The observations consumed here require actual runtime outcomes. A fit failure or unavailable callback remains visible.

## Observation contract v1

Run each arm against its own frozen runtime. Keep the matching manifest for reproduction. Use opaque route and receipt IDs.

The manifest contains version 1, the SHA-256 of the harness in harness, cases, routeLegs and optional comparisons. A case contains id, positive integer seed, stable routeId, discipline, group, cohort (tuning or confirmation) and policy. Policy pins starting save/cohort, earnings and purchase objective, skills, equipment, region, assistance, SQL timing, execution, session length and sleep strategy. Group is a report stratum, such as winter-expert-fishing. Enumerate each required route leg with routeId, direction (outbound or return) and mode. Include four actual ferry services in addition to the eight landing approaches.

Each arm contains version 1, name (control, geography or final), exact Git revision, SHA-256 fields harness, bundle, geography and economics, sourceChangedDuringRun and runs. The builder measures digests and checks source stability before and after acquisition. Control and geography share the actual economics digest. Geography and final share the actual geography digest. Reject changed pair inputs. Record observed travel and settlement using each arm's runtime.

Each run contains caseId, input (the exact manifest case), status (completed, failed, censored or unavailable), reason for any noncompletion, opening and closing integer gold balances with keys purse, bank and household, and events. Failed and censored runs require real duration and balances. Unavailable runs carry an empty event array.

| Event type | Fields and semantics |
|---|---|
| time | Integer foreground, productive, danger, effect and skipped milliseconds. Split environmental skips from foreground intervals and split at season boundaries. Use season spring/summer/autumn/winter or unobserved. Count scheduled failed work, travel, menus and selling within foreground. |
| gold | Unique id, season, category and postings array of account and signed integer delta. Categories are sale, wage, repeatable, operating-cost, capital, one-time, financing and transfer. Settle one receipt per external cash movement. Transfers sum to zero. Capital includes actual paid investment. |
| outcome | Unique id, name and integer quantity. Record eligible opportunities, paid work, accepted and capped XP, skill allocations, catches, losses, tome credits and other counters independently of gold. |
| milestone | Unique id and name. Use level-2 through level-70 for level measurements and capture named story wins and purchases on their actual commitment. The elapsed foreground clock determines the timestamp. |
| route | Stable routeId, direction, mode, positive durationMs, arrived boolean and reason if blocked. Include a time event for that duration before recording the actual leg result. Supply season on the route event and in routeLegs when requiring proof of traversal in a specific season. |
| assets | Optional inventory checkpoint with debtGold, remainingConsumables, unsoldStock, unrecoveredGear and retainedCompanions as integer counts or gold as named. Supply explicit zero only when observed. |

The optional comparisons array defines matched same-arm comparisons such as sleep policy, hybrid earnings or expert movement. Each entry has id, arm, cohort, metric (net-per-hour, net-per-hour-winter or another season, level-50-hours, level-70-hours, calendar-acceleration), scale (difference or relative-change), bounds with min/max, minSeeds and pairs with reference/subject case IDs. Use vary to list differences allowed between paired cases, such as discipline, routeId or policy.sleep. All other inputs except display grouping and case ID must match. Relative comparisons need a positive reference. Open-ended bounds omit either limit. Report assumptions and any min/max gates chosen outside this harness alongside the manifest.

The optional risks array maps a report id to two outcome names, events and attempts. For example, use deaths and challenge-starts. Emit both counts explicitly, including observed zero deaths. The report lists missing counters and the Wilson interval over observed attempts.

## Adapter example

~~~js
const {calendarObservation, observeJourney} = require('./seasons-journeys.cjs');

async function sample(adapter, testCase) {
  const run = await observeJourney({
    readBalances: () => adapter.readLiveGoldAccounts(),
    async play(input) {
      const calendar = calendarObservation(adapter.host, input.policy.region);
      // Drive the actual input and read the resulting receipts, time and position.
      return adapter.driveAndRecord(input, calendar.observed ? calendar.season : 'unobserved');
    }
  }, testCase);
  return {...run, input: testCase};
}
~~~

Clock fallback supports legacy adapters. Use unobserved in the ledger until the runtime supplies a seasonal snapshot. Restart the arm on integrity failures. Keep failed, censored and unavailable cases in the report. A paired interval requires independent seed blocks. A declared gate also requires the planned sample floor and usable pairs. Wilson intervals describe observed failure risk, and milestone summaries retain incomplete counts alongside elapsed quantiles for reached cases.

For a complete arm, call `observeArm(name, manifest, builder)`. The builder's `fingerprint()` reads revision, harness, bundle, geography and economics before and after the run. Its `openCase(input)` prepares an isolated runtime for each case and supplies `readBalances()`, `play(input)` and optional `close()`. If a case has no valid adapter, return an object with a specific `unavailable` reason. Supply `recordCase(observation)` to retain each raw case immediately. An unexpected exception aborts collection with its original diagnostic.

~~~powershell
node --test --test-concurrency=1 game/test/balance/seasons-study.test.cjs
node game/test/balance/seasons-study.cjs manifest.json report.json control.json geography.json final.json
~~~

The CLI creates a fresh report and refuses to overwrite evidence. Connect W3–W9 builders through the documented adapter. Current fixture tests exercise the reporting contract. The existing baseline runners supply separate native callback evidence until runtime acquisition is connected.

## Acquire real observations from frozen revisions

Run from the study worktree. The acquisition runner accepts an exact commit available in the supplied checkout and extracts its tracked source into a new folder under this worktree's work directory. It never switches the supplying checkout. It overlays the study harness into the local snapshot while retaining the arm's own runtime, combat engine, data and browser helpers. For browser cases, install the study checkout's locked dependencies locally. The runner builds and serves that snapshot on localhost and uses installed Playwright Chromium. Outputs include one validated raw file per case, the frozen source snapshot, and the assembled arm. Use new output names for each rerun.

~~~powershell
node game/test/balance/seasons-acquire.cjs stamp game/test/balance/seasons-control-cases.json work/control-manifest.json
node game/test/balance/seasons-acquire.cjs run work/control-manifest.json control . d3a72cc519f8686426fb26cef30fd2bcb0a3b850 work/control-acquisition
node game/test/balance/seasons-study.cjs work/control-manifest.json work/control-acquisition/report.json work/control-acquisition/arm.json

node game/test/balance/seasons-acquire.cjs stamp game/test/balance/seasons-browser-cases.json work/browser-manifest.json
node game/test/balance/seasons-acquire.cjs run work/browser-manifest.json control . d3a72cc519f8686426fb26cef30fd2bcb0a3b850 work/browser-control

node game/test/balance/seasons-acquire.cjs run work/matched-manifest.json control $controlCheckout $controlSHA work/armed-control work/control-routes.json
node game/test/balance/seasons-acquire.cjs run work/matched-manifest.json geography $geographyCheckout $geographySHA work/armed-geography work/geography-routes.json
node game/test/balance/seasons-acquire.cjs run work/matched-manifest.json final $finalCheckout $finalSHA work/armed-final work/final-routes.json
node game/test/balance/seasons-study.cjs work/matched-manifest.json work/combined-report.json work/armed-control/arm.json work/armed-geography/arm.json work/armed-final/arm.json
~~~

The control template is a small acquisition check. Combat and farm drivers collect native replay callbacks with modeled movement and SQL. Fishing uses native reservation, hook, landing, sale and accepted XP with archived shore approaches. The field drivers use native population, work and finite stand sales or prepared household taming stock. Returned companion counts carry no gold value. The old schedulers do not automatically gain seasonal gameplay. They return unavailable on the later arms unless the manifest names the exact revision after its scheduler and callbacks have been reviewed for that comparison. The control template explicitly names the currently uncovered standalone careers.

A browser case uses policy.driver browser and an authored synthetic starting scenario. Define steps using contact, walk, click, sql, fill and wait. The actual runtime accepts or rejects each action. Set expect to a selector and optional confirmation text. For native business transactions set cashCategory on the committing step and assert the resulting confirmation. Any uncategorized balance change aborts the observation. Use armSteps for version-specific controls under the same declared logical case, and review them for equivalent player intent. SQL can use an explicit answer or the authored reference with a stated response delay. The reference policy describes a scripted player. Browser cases retain native XP, skill and cap changes. The native calendar supplies foreground time and sleep commits when present. The original runtime uses foreground browser time and reports season as unobserved.

For larger studies, omit seed from case templates and provide caseSeeds by tuning and confirmation cohort to stamp. Stamp can also expand routeSeeds over routeLegs into measured-route import cases. Cover all supplied stable IDs, both directions, four ferry services, and required seasonal variants. Use policy.captureRoute in a browser case for a complete leg with mode, direction, region and a reachable public endpoint entity ID. Include the actual boarding, payment, movement and disembark actions in steps where applicable. Export a browser arm with the routes command below. Physical-device observations use the same documented JSON fields.

~~~powershell
node game/test/balance/seasons-acquire.cjs routes work/route-browser/arm.json work/measured-routes.json
~~~

A route document has version 1, revision, geography, captureBundle, method (browser or physical-device) and cases. Each case has caseId, seed, routeId, direction, mode, season, elapsedMs, dangerMs, effectMs, arrived, interactionReached, opening, closing and an explicit fees array with receipt, account and gold. Failed legs carry a public reason code. The importer enforces exact revision, geography, case seed, route and mode. Use stable public identifiers and omit positions, player names and catch identities from evidence.

Fingerprint paths in a matched manifest must cover the intended component rules. Review the shared callbacks and any new scope when assigning the file lists. These component hashes supplement the exact revision and bundle fingerprint. They do not replace the three-arm source and behavior review. Preserve failed browser runs and unsupported cases as evidence and avoid treating the sample templates as annual or specialist balance acceptance.

The provisional employer matrix is generated with `node game/test/balance/seasons-acquire.cjs careers work/career-manifest.json`. It covers all ten employer disciplines at prepared ranks 0, 25, 45, 70, 95, 100 and 120, three response profiles, a winter counterpart and a session that allocates only earned skill points. The driver runs the arm's contract acceptance, work credit, budget, stage settlement, SQL task builder and grader, and character XP callbacks. It uses explicit modeled eligible-travel and response time. Issued inputs are represented by the native stage counters. It records actual awarded wages and accepted XP, plus capped XP and earned skill points. Running a contract profile against an older source without the CareerContracts module records an unavailable case. The prepared higher ranks cannot establish time to earn those ranks.

For provisional map comparisons, the career template fingerprints core map files separately from navigation, current, freeze and gameplay callbacks in the exact source. A matching core map digest does not isolate those runtime effects. Report the changed movement or water rules alongside observed travel and fees.

The provisional land combat manifest can request landSceneAdapter for explicitly listed nativeRuntimeRevisions. In those combat-only snapshots, the replay scene supplies a default dry-land isSwimming result when the engine lacks it. The source's own callback remains active when present. The arm records both original and bound engine digests. This binding supplies the prepared land fixture to native combat and recovery. It supplies no swimming, bank, cave, ferry or actual traversal evidence.

## Independent confirmation on the integrated source

Use a single worker and one frozen harness for the three arms. Generate a new manifest if the harness changes. Keep provisional manifests and outputs as separate observations.

~~~powershell
node game/test/balance/seasons-acquire.cjs confirm work/confirmation.json
node game/test/balance/seasons-acquire.cjs confirm-browser work/observed-confirmation.json
~~~

The independent seeds are 73129, 90191 and 30299. The native confirmation runs 30/60-minute sessions, a 60-hour year and 70-hour continuations. It includes 20-second and 30-second SQL profiles, prepared rank-95 checks and unspent point allocation earned from level XP. Unavailable jobs on the original and geography arms stay unavailable. Compare the field and fishing controls by the same sampled public region and archive protocol. Those specialist traces measure the native work, stock, XP and sales under stated movement schedules. They do not establish that all sites in that schedule remain reachable in the revised map.

The supplied-work adapter accepts current public terms. It runs the native reference or deliberately wrong SQL, the native higher-tier work roll, success or failure stock debits, the stage wage transaction, productive-minute XP and earned advancement credits. Only modeled walking earns contract credit. Scheduled rest, menu review, SQL and budget waits enter the foreground denominator separately. A browser stage exercises actual walking and SQL independently. A clipped or blocked browser action remains a failed observation.

The field model uses native crop harvest quantities, ordinary population, represented weather, finite stands and real SQL grading. At a buyer visit it lists both earned seeds and samples. They earn gold only as the native stall records sales. This avoids a replay stall caused by continuously carrying every earned seed in a finite bag. A prepared companion placement uses the current regional buyer and removes the accepted animal through the native callback. Its prepared food and stall are disclosed as opening resources. The coastal fishing model uses only the ordinary archived public shoreline fixture. It exercises native eligibility, productive quota, cast, hook, SQL, landing, and buyer rules. It does not represent newly discovered grounds, ice approaches, charter work, bonus catches or an optimized fleet.

The browser confirmation template observes a public market approach, an apprentice stage that earns actual walking credit, and an attempt to harvest and sell an ordinary public crop. Use the exported route to calibrate a modeled walk only when it is a completed foot leg for the arm's exact revision and geography. Reference that case with policy.walkSampleCase and supply the route document when acquiring the arm. A reused short leg supplies a cadence observation. It does not confer complete travel coverage.

### Confirmation results on 20 December 2026

The integrated runtime was `46b71b187a0f6731844f93d04a4a8f5c68713322`. The matched preserved controls were original `d3a72cc519f8686426fb26cef30fd2bcb0a3b850` and geography `c8a797ad4977f4d4b9b101707b654fddfc30276b`. Rates below are medians over seeds 73129, 90191 and 30299. The matched replay used the same manifest, Clock and SQL acquisition rules where the runtime supported them. The native contract rules were unavailable on both earlier arms. The supplied-work cadence uses 30 seconds walking and 15 seconds rest per work segment with separate desk and SQL time. This is a model of a session with interruptions.

| Confirmed scenario | Result on integrated source |
|---|---|
| Ten rank-zero issued careers, 60 minutes, 90%/20-second SQL | 149g and 170 XP per modeled hour, level 2 at 22.7 minutes, skill rank 8 after earned allocation |
| Ten slower rank-zero issued careers, 60 minutes, 70%/30-second SQL | 145g and 165 XP per modeled hour, level 2 at 23.9 minutes, skill rank 8 after earned allocation |
| Rank 95 issued hour | 693g and 1,359 XP per modeled hour, 32 minutes of qualified advancement credit, prepared level 42 stayed level 42 |
| Issued farm year, 60h | Level 34, Farming 84 and 25,188g closing cash. 419g/h and 712 XP/h |
| Issued foraging, fishing and smithing continuations, 70h | Level 38, working rank 88 and 30,113g closing cash. 430g/h and 783 XP/h |
| Unissued foraging year, 60h | Level 17, 84g/h and 172 XP/h |
| Unissued foraging continuation, 70h | Level 18, 84g/h and 175 XP/h |

None of the long journeys reached level 42, 50 or 70. The prepared rank-95 hour checks the advancement rule after unlocking access. It does not establish time to reach that gate from a new character. The measured public alchemy wage stage paid 4g and 5 XP. It earned 60,000ms of walking credit in 99,241ms foreground, with zero work credit from the idle interval. The observed foot approach to the public market took 6,158ms.

| 60-minute independent specialist profile | Original | Geography | Integrated |
|---|---:|---:|---:|
| Ordinary spring foraging, region 4, operating g/h | 84 | 84 | 102 |
| Ordinary spring coastal fishing, region 1, operating g/h | 1 | 1 | 6 |
| Prepared spring taming, region 1, operating g/h | 0 | 0 | 35 |

Winter foraging exposed a median 16 unique ordinary patches versus 42 in spring. The study gathered 185 versus 417 units, with 90 versus 216 accepted XP. Net winter sales were 115g/h versus 102g/h in this route, where prices and inventory mix also vary. The bulk sale figures follow the finite native buyer. The first exploratory annual replay left seeds in the pack until harvest capacity stopped further work. Listing earned seeds at visits corrected that accounting path and raised the annual forager from level 4 to 17. The original obstructed browser fixture and the initial replay outputs remain available for review.

The issued pay bands and early pace warrant further study, especially the rank-95 income and the 55–70 hour level-50 target. Difference in route conditions prevents using the coastal or prepared tamer results as universal career rates. This pass does not close actual delivery contracts, sustained animal resupply, the 135-route audit, open-water and ice fishing, sleep optimization, every locale's buyers, or complete specialist and mixed level-70 journeys. Combat tuning and its independent comparison are separate. The native cohort is evidence of drift and limits for this integrated source.

The observed browser forage run initially timed out on legacy result text after the runtime had already awarded 6 XP and 18 oat bundles. The corrected observation checked the product increase and continued to the actual baker. The same frozen HTML then recorded 18 harvested bundles, 6 XP and a 2g household sale in 117,430 foreground milliseconds. The unpaid bundled stock is excluded from cash. The separate pinned browser test that expected a nearby blocking wall still failed before its blocked-input check. Its original assertion and trace were preserved.

### Dedicated wild-forage buyers, W8

The original Kell control yielded about 170g/h in summer and 109g/h in winter with a prepared stall. The new route revisits the preserver at the market and the herbal buyer at the shop. Both require one sample and a recently recorded local wild harvest. They charge for preparation or identification and buy no more than three lots each per 12 productive minutes. A bought or farmed sample alone creates no appraisal. In cold regions, one of the existing winter patch slots supplies a sheltered bracket fungus on replenishment. The number of winter slots stays at a quarter of the candidate pool.

Run the matched native-rule control with:

~~~powershell
node game/test/balance/grove-buyer-study.cjs
node --test --test-concurrency=1 game/test/forage-buyers.test.js
~~~

| Kell route | Spring net g/h | Summer | Autumn | Winter |
|---|---:|---:|---:|---:|
| Rank 10, dedicated buyers | 268 | 284 | 300 | 305 |
| Rank 70, dedicated buyers | 1,025 | 1,046 | 1,109 | 1,066 |
| Rank 95, dedicated buyers | 1,181 | 1,199 | 1,253 | 1,522 |
| Rank 70, same build with stand only | — | 113 | — | 104 |

These are six-seed means from 60-minute sessions. The rank-95 60-hour year averaged 1,301g/h over three independently seeded runs, approximately equal to the 1,300g/h master target. Winter sustained 102% of summer net at rank 70 and 127% at rank 95, even as mean successful harvests dropped from 44.7 to 18.8 and from 50.5 to 20.7 respectively. The tested winter rank-95 premium overshoots summer, and the control does not establish that a real route can maintain that appraisal mix.

The model uses real harvest and buyer transactions with prepared ranks, eligible placement, 20 seconds each for search and SQL, 90% accuracy, 45 seconds for each market visit, and eight seconds per appraisal. Native caps, inventory consumed in appraisals, unsold stock and paid stand rent enter the calculation. Harvest cycles and visits include simulated travel. Unappraised surplus cleared to free the Bag receives zero income. The stand-only comparison uses a different visit cadence and the same revised weather and shelter. This is conditional specialist earning capacity. It does not replace the original 84g/h earned progression observation, measure player travel to every site, or establish annual rates for other regions.

The [independent earned-income study](seasons-income.md) covers the newer integrated source, actual work handovers, and level-70 progression.
