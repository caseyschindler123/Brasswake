# Brasswake • The Pilgrimage release plan

**24 December 2026 Pacific · full review in progress · publication blocked**

The verified Tallyport hotfix closed at `48d976cd` and the documentation tip was `824417ee`. Storyline is the next single game release. The towns, progression, skills and defeat changes and approved seventh mountain stack are together in the isolated branch. The [current handoff](pilgrimage/READINESS.md#december-24-2026-pacific--storyline-ownership-and-tooling-dependency) supersedes the earlier waiting instructions. The tooling review closed and verified main `839936a2` was merged locally. Keep [both WebKit failures](pilgrimage/READINESS.md#required-backup-and-stable-checks) as required local checks across all profiles. Follow the [verification order](pilgrimage/READINESS.md#handoff-and-verification-order). Casey approved all eight stadiums as presented on December 24. Proceed with a single Comprehensive release after verification.

The [integrated street survey](pilgrimage/TOWNS.md#integrated-survey-december-24) and local checkpoint reload pass on synthetic data. The [independent browser review](pilgrimage/READINESS.md#independent-browser-review-after-capacity-returned) covers real character entry in a synthetic world. The [personal stadium review](pilgrimage/TOWNS.md#stadium-review-december-24) is complete. The [production rehearsal](pilgrimage/READINESS.md#first-full-review) passed on the first submitted package. That review found failures. A corrected package needs fresh verification.

## December 24 local rehearsal

The first unsubmitted package passed 2,263 core tests. Four of eight local production journeys failed. The [repair record](pilgrimage/READINESS.md#first-production-rehearsal) covers the failures and the new checks. Keep all eight approved stadiums, the sealed portal, the original icon and household scope together. Fresh package verification, local browser coverage, full review and hosted confirmation remain open.

## December 24 full review

[First full review](pilgrimage/READINESS.md#first-full-review) covers source, local checks and blocking findings. Casey authorized autonomous deployment subject to the existing checks and approvals. Preserve all outcomes through the successor review.

## Original authorization

Casey authorized local implementation on December 23. Gameplay Updates goes first, followed by a separate urgent hotfix. Wait for explicit verified hotfix closure and handoff before any release activity. Keep the manuscript private. Paid assets and changes to generation settings need separate approval. [Integration checklist](pilgrimage/READINESS.md)

**Complex.** The same victory changes a personal competition, a story, a household entitlement and what the world may say. A partial write, an older reader dropping a household field, or a second character acting on stale information could undo a long campaign. A new stadium can also cut off an existing doorway or strand a saved character. The whole integrated game will need comprehensive verification.

Planning references are game source `ebe592d3` and manuscript `71685cb6`. Use the [spoiler-safe manuscript index](../pilgrimage/README.md) for the writing handoff. Future builders must read the private volumes for assigned work. Keep the title's consequences, puzzle answers, discoveries, location, unearned labels, screenshots and test fixture contents out of user-facing reports. No personal script review requested. A future owner must compare the then-current game and gameplay updates with these references before combining work.

## December 23, 2026 Pacific · One integrated world pass

Casey approved the eight revised blueprints, the entrance and water audit, stadium treatments and four small bridge proposals. All eight are in local source together. Check the 26 moved buildings, 189 entrances, eight official sites and four bridges after handoff. Keep the publication hold until verified hotfix closure and explicit resource handoff. Personal review of the eight in-game stadium views remains outstanding. No spoilers.

Track only f38d400d382e383bb5ea95e3f79e11ab454f2d5a for the two additional Gameplay changes. It replaces 34925caa. Fold in collapsible skills, attribute and skill previews, green count, HUD reminder, accessible Skills name, and unobtrusive defeat marks without affecting spending or loot. Builder reports 388 focused checks and lists 30 case/profile pairs in the local story-cases.json. Obtain formal proof and reconcile game.js, scene_b.js, menu_components.js, style.css and both 02_GAMEPLAY decisions after handoff. No merge or submission during this hold.

Include the seventh mountain redesign from `c138143b30307d6c397c5a7c7129e6d76f839105`, with visual approval recorded at `76e8edd265379a21f34b104309f6c4d70ceaaf9d`. This is part of the same planned release as the towns and the two additions at `f38d400d`. Preserve the urgent hotfix's travel and collision corrections. A material change in mountain appearance needs renewed review. The stadium review remains separate. See the [mountain integration checks](pilgrimage/READINESS.md#seventh-mountain-redesign).

[Eight towns, street works and checks](pilgrimage/TOWNS.md)

## Superseding scope · December 23, 2026 Pacific

Casey chose the original seal for both the portal and home-screen icons. This supersedes every prior reference to shipping a ninth dungeon, working lock, travel through the portal or rewards behind it. Treat the manuscript and prior locked-room designs as historical. [Current acceptance checks](pilgrimage/READINESS.md)

- Show only the approved seal on approach. Dismiss in place. No entry even after every discovery, no title gate and no directions that give away its location.
- Derive drawings from one world's saved receipts. Every slot contributes. Preserve names, duplicate safety and older discoveries. Verify the notebook, progression transactions, recovery, scene and icons after handoff.
- Defer the destination to a later, separately authorized project. The concept is a large island with advanced residents, level 50+ creatures and possibly two dungeons. Build no island, passage, enemies or encounters for it in this release.

## One release, three connected journeys

| Player promise | Implementation brief | Visible completion criterion |
|---|---|---|
| A personal reason to learn SQL, an evolving religious culture and a complete story in a world that continues | [Campaign and living towns](pilgrimage/CAMPAIGN.md) | All six performance books are accounted for. A player can finish without visiting a dungeon, leave a decision pending, return, and keep playing in every completed state. |
| One scheduled competitive pilgrimage, seven qualifying victories, a grand meeting at Aldermoot | [Monasteries and outdoor tournaments](pilgrimage/TOURNAMENTS.md) | A player can watch real fights, train, move, fight and recover. Winning the regional tournament earns its mark directly. Only the seven marks qualify the main for the championship. |
| A rewarding independent dungeon journey and a deeper household mystery | [Expeditions, homes and discoveries](pilgrimage/EXPEDITIONS.md) | Each deep victory matters. Every placed trophy opens its own journey. Discoveries by different members work together. The portal stays closed even with a complete notebook. |

Keep the distinctions clear. A starter activity, optional town job, loss, all lessons completed, estate or secret is never a condition for winning the title. Regional expeditions stay open outside the tournament order. The shared notebook connects the two journeys and the wider professions. It can take a household years of play. Never make its completion necessary for the main ending.

This scope follows the latest decisions. It retires separate Examiner fights, the separate rank ladder and a second compulsory bout after winning a tournament. The opening incident happens once. The personal goal is understanding and control. No recurring involuntary attacks, return-home mission or Recall spell. The trophy travels from home to the appropriate exterior entrance only. No generic return teleport. The release retains the rest of the open world, including the ability to set the story aside.

## Ownership and failure rules

The coordinator owns shared interfaces and integration.

| Owner | Single source of truth | Readers and boundary |
|---|---|---|
| Integration and saves | Household and character normalization, transactions, current identity, migration and shared controller seams | Own edits crossing game.js, packaging, registry and save formats. One reviewed integration point per operation. Feature owners supply bounded rules and fixtures. |
| Campaign | Main character’s introductions, privacy, knowledge, letters, decisions, bookmarks and scene completion. Settled physical consequences belong to the world. | Read earned progress from competition. Towns render only facts learned through the manuscript’s sources. No copied “has won” state in individual conversations. |
| Competition | Active draw, next bout, marks and championship by persistent character ID. Dates come from the existing household calendar. | Board, crowds, map, road book, officials and trainers read the same eligibility. Watching a fight and fighting an exhibition can never create an official result. |
| Expeditions | Individual dungeon runs and daily loot. Permanent trophy and discovery records belong to the household. | Housing owns placement and recovery. A packed trophy is still earned. The journal reads one durable discovery record with original author, date, place and drawing. |
| World and presentation | Terrain, approaches, entrances, navigable arenas, camera, character poses, crowd and sound | One owner reconciles all eight towns, dungeon approaches and changed public spaces with seasons, travel, saved locations and map knowledge. |
| Independent review | Coverage, dialogue continuity, earned journeys, old saves and outcome evidence | Check the complete integrated candidate, including how it looks and sounds. Authors fix findings. Re-read all affected paths before closing them. |

### Critical handoffs

1. **Check identity on every commit.** Keep the current three separate worlds and five slots per world. A slot number, character name or index alone cannot identify an actor. Capture world, character ID, active event and revision. Reject stale prompts after switching, deletion, reload or conflict. Use [WorldTransaction](../../src/world_transaction.js) for a staged durable write before installing changes or showing success. Validate [normalization](../../src/character_worlds.js), snapshots, recovery generations, import/export and optional account sync. An incompatible old reader must not replace a newer record with defaults.
2. **Settle a bout once.** Restore pre-bout resources and clear transient combat state on all exits. A victory commits its result, remaining draw or permanent mark, award, public report, next objective and any earned private handoff together. Grant the household entitlement with the championship even if every subsequent conversation is skipped. On failure keep the previous resumable state. Replay of the same result cannot mint a prize, reveal another scene or consume another date.
3. **Respect the calendar without rushing the reader.** Use [the played world clock](../01_ARCHITECTURE.md#shared-world-calendar-and-travel) and [ordered transitions](../../src/world_transitions.js). The calendar can move through ordinary menus, sleep or play by another slot. As a planned exception for the manuscript, suspend simulated time during modal scripted speech and reply selection in safe scenes. Resume without a catch-up jump. Never open these scenes over active danger or apply the pause to ordinary menus, queued world actions or combat. Show the real remaining window and recheck sign-up when accepted. Once entered the draw survives closing time. Never run deadlines on dialogue, consume an unread answer, or make a user leave the game open for a real-world date. The SQL Boost pause, combat pause and world clock retain their distinct rules.
4. **Record a discovery with its source.** A qualifying event persists the source receipt and household record before the presentation. If the player closes the page, the entry remains. When story, loot and a discovery coincide, finish the current scene, retain the reward and present the optional reading at the next quiet moment. No reward depends on viewing a cutscene. Repeated observations must not overwrite authorship. Failure leaves a safe retry.
5. **Separate characters from the world they share.** Keep ordinary promotions, professions and friendships personal. A support continuing a teammate's discovery can credit the writer without speaking as them. Preserve world records and signatures if the original author is removed. A new main earns their own road and title. In a settled household, present incompatible past-world scenes as an identified historical retelling, with no overwrite of a settled public consequence, redelivery of shared rewards or assumption of a former character’s private identity. Only actual world deletion removes that world’s record.
6. **Keep travel honest.** Revalidate placement, address, eligibility, safe approach and current season on the same action. Save the successful landing once. A rejected trip leaves the character at home. Respect encumbrance and occupied states, and keep unrelated fog, maps, mounts, routes, careers and outstanding orders intact. Scene changes cannot give simulated walking credit or free progress.

## Local integration sequence

The checkpoints below are internal integrations. None is a separate public release. Do not register a partly working feature as the finished batch.

| Step | Work and dependencies | Evidence needed before continuing |
|---|---|---|
| 0 · Reconcile | Inventory each manuscript cue and its current equivalent, including strings assembled in helpers, services and map overlays. Record replace, reuse or retire. Re-read current owner docs and actual selection. Survey all map footprints, current assets, budgets and legacy saves. | Complete coverage register, protected baseline cases, migration examples, art needs with approval state and one writer per shared file. |
| 1 · Establish state | Define the ownership above, conversion paths, timestamps, immutable award identities and privacy defaults. Reserve safe footprints and placements before committing to visual production. | Round trips of new, older and interrupted saves across every world. A failed write can be retried. No world leaks or lost names, inventory, marks or housing. |
| 2 · Prove one complete local journey | Integrate the opening, ordinary study, one outdoor ring, one witnessed result, date rollover, regional boss, household trophy, illustrated finding and second-slot travel in Tallyport. Use representative existing or approved art for internal work. | Earn the result through play on phone and desktop, deliberately lose and resume, switch slots, close and restore. No prerequisite loop, silent wait or broken return path. |
| 3 · Extend the proven rules | Adapt all remaining scenes, identities, town jobs, teachers, regional arenas, dungeon floors, builds, profession encounters and special discoveries. Integrate all art and audio with approved evidence. | Eight coherent towns in all seasons, all named speakers reachable, earned qualifications and regional victories, and a usable discovery trail without a public answer sheet. |
| 4 · Finish and keep playing | Combine the grand meeting, every conclusion, long returns, household notebook, repeat encounters, rematches, recovery and continued open play. | Completed and deferred playthroughs, independent discovery solution, designated old-save journeys, no abandoned legacy prompts or duplicate award paths. |
| 5 · Candidate review | Run the complete matrix below on the integrated source. Reconcile planned and current docs at the appropriate stage. | All evidence accepted, no unresolved blockers. Any later publication requires the applicable separate release workflow. |

## Decisions to validate during the first playable pass

- **Waiting time.** The existing 90-minute game day puts the proposed days 2, 5 and 8 openings 270, 270 and 360 played minutes apart before permitted sleep. That is the main pacing risk after a loss. Show both the calendar date and an estimated time in active play. Keep practice, spectating, training, towns and exploration usable. Measure the shortest and longest natural retry on an ordinary save, including a player who misses dusk by seconds and one who has just slept. If playtesting shows the dates force idle sessions, revise the frequency consistently across all boards, reminders, manuscript references and tests before locking balance. Keep scheduled entry and existing livelihood clocks.
- **Returning characters.** The proposed conversion retains prior accomplishments as history, protects paid rewards and refunds verified unfinished entry fees once. The new pilgrimage is played under its own rules. Preserve existing title records, household property and legacy discoveries without inventing scenes. Make the distinction clear on first return and leave free play available immediately.
- **Progression rewards.** Keep existing earned bonuses. Account explicitly for retired rank, bracket, examiner and boss payouts, XP, techniques and named drops. Transfer equivalent first-award value to the appropriate new local victory with shared claim checks. Never lock a previously available technique behind a retired interaction. Compare viable builds, recovery use, practice income, gear access and challenge at the start and end of each region against the pre-release journey. Ensure a dungeon-free character can qualify, and an adventurer can develop through expeditions without mandatory official contests.
- **No accidental disclosure.** Test blank journals, destination search, locked controls, speech accessibility, tooltips, unvisited areas, save previews, notifications and the map on a fresh world. A player encounters a clue through play. The ordinary interface never prints a list of missing secrets, a solution, a future scene title or a hidden destination before its intended discovery.

## Art, performance and presentation

Build the asset inventory from the census of speaking roles, crowds, all eight grounds, the playable lesson, arena reactions, rare wildlife, expedition fixtures, bosses, equipment, the physical trophy collection and journal illustrations. Count reuse, alterations and new work separately. Give a linked visual identity to the houses while retaining distinct faces, regional materials and local customs. Shaved heads and fitted robes identify professed monks. Preserve visitors, lay students, existing named character identities and the player's own appearance. Match portraits and world models. Show the opening's eye, hand, impact, debris and recovery beats once, with readable alternatives for reduced effects. Keep the visual event out of ordinary practice.

Before any future human, wearable, held-item or mount design, use the [character register](../character-assets/README.md), add missing requirements there, follow the measured profiles, and update the same records with evidence and review revision. Apply [world art direction](../03_ART_STYLE.md), [creature animation](../CREATURE_ANIMATION.md) and [the review protocol](../ART_REVIEW_PROTOCOL.md). Preserve settings, budgets and baselines. Paid image runs and generation setting changes require Casey’s explicit permission. No generated coordinates or hand edits to distribution files. In the future build, compare frame pacing, input latency, peak memory, asset size and offline startup with the same scenes or nearest equivalents before approving expanded crowds. Distant spectators may share animation. Active fighters must retain real positions and tactics.

## Acceptance journeys for the future release

| Route | What must be observed |
|---|---|
| New and returning learner | Each starting path can learn the first action with help or retries. Only the assigned main lesson advances the one-time scene. Early advanced study, returning practice and a supporting slot cannot trigger it. Read the later callback with and without prior study. Validate SQL exercises, drafts, neutral copies and actual results. |
| Competitive road | Walk an earned main through seven towns and the final, with all optional adventures skipped. Repeat key gates with melee, ranged and magic builds. Verify preparation, healing, targeting, guard, surrender, withdrawal, interrupted combat, simultaneous stop, preserved gear, alternate controls and success at expected skill. Observe a real match from the street and stands. |
| Clock and return | Compare sign-up immediately before and at dusk. Lose a deferred match on day 5 and see day 8. Miss winter day 8 and see spring day 2 of the next year. Change character, sleep, reload offline, return several game years later and confirm no awarded win, missed chance penalty or impossible objective. Keep existing real local-date dungeon claims separate from the played calendar. |
| Reputation and dialogue | Visit all eight towns in reverse, withhold identity, play every job route, then return after documented public wins. Compare a resident, a master, a witness, a stranger and a support. Nobody discloses an unread page, unplayed episode or another character’s confidence. Include long text, muted play and missed callbacks. |
| Independent expeditions | A support defeats a deep boss before earning all seals. Award one trophy, leave the chest locked, then open it legitimately. Check recovery before homeownership, across home moves and with full storage. Place, pack and replace all eight. Exercise all 40 trophy and household-member routes, including blocked landings. |
| Household mystery | With ordinary inputs, solve once with a single multi-skilled main and once with contributions across five characters. Include accidental early discovery, release of a catch, restricted visibility, profession access, repeat discoveries, lost items, an absent author and a different reader. Verify a new slot sees all household fragments while a different world sees none. The portal must never transport a character. Require a blind internal solve from player clues without consulting the solution. |
| Continued play | Stop before confirmation and during each closing visit. Return, finish every branch on separate saves and play through another season. Verify personal and shared consequences, home services, ordinary travel, exhibitions, town work, all further discoveries, expedition retries and rewards. Demonstrate that progress continues without a reset, credits lock, forced retirement or duplicated title. |
| Compatibility and resilience | Exercise each supported ingress, old wins, unresolved fights, prior purchases and rewards, blank or reused slots, backup recovery, conflicts, stale events, interrupted writes and simultaneous callbacks. Compare pre/post inventories, identity, achievements, story state, timers, claims and money. A second import or migration must be idempotent. |

### Evidence and release hold

- Register new scenarios and dependencies with actual selection. Extend existing save compatibility, worlds, story flow, journeys, calendar, bracket, combat, travel, dungeon, furnishings and profession checks. Preserve relevant failures and document replacement assertions for retired mechanics. Prepared states cover forks. Include earned journeys for the actual learning, combat, deduction and difficulty curves.
- Follow [Coding Workflow](../05_CODING_WORKFLOW.md#scope-based-criteria) against the complete live-to-candidate diff. The migration, shared ownership, physical world, action timing, input and offline effects require full core, complete browser inventory on all three profiles, and the relevant extended balance and expedition runs. Include pack integrity, offline restart and audio. Measure time on the actual candidate. No passing gameplay evidence is claimed today.
- Open representative 390×720 and 844×390 phone captures and 1280×800 desktop captures. Include Chromium and phone WebKit, keyboard and touch, short and long dialogue, overlays, weather, crowded combat and return states. Watch animations and listen to the mix. Distinguish emulation from a physical phone. Keep spoiler evidence within the team.
- Update the topic owners, decision log, reading coverage and verified release record at the appropriate future stages. The release owner must follow the then-current release rules, preserve all holds, and provide the exact source, CI, hosted evidence and limits before marking delivery complete. No unrelated work joins the release by implication.

## Status and decisions

- [x] 2026-12-22. Integrated manuscript and remaining design into a single future release scope. Drafted the three supporting plans and reconciled their interfaces.
- [x] Explicit instruction to begin game work, December 23. Isolated development from 777260f0 with manuscript and plan preserved at daaa15af.
- [x] 2026-12-23. Local checkpoint `fdc720f0` connects the three feature branches, staged saves, live controller adapters and focused tests. See [verification and outstanding work](pilgrimage/READINESS.md). No release registered.
- [ ] Complete steps 0–5 with the actual predecessor changes, full contact audit, earned play and device evidence, then repeat independent integrated review.
- [x] December 24. Autonomous deployment authorized after approvals and passing verification.
- [ ] Publish and verify the exact package on the hosted game.

The schedule, bracket size, migration treatment, physical layouts, combat tuning and optional equipment effects are proposed implementation decisions. Validate them against the manuscript and observed play. No milestone authorizes itself.
