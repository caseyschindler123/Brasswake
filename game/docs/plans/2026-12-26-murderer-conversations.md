# Murderer conversations

**Complex · Shipped.** A temporary introduction and a persistent meeting receipt share the dungeon and registered conversation lifecycle. The same 48 identities appear in the painted world and in menus.

| Milestone | Acceptance | State |
|---|---|---|
| Casting | Each permanent murderer keeps one visual identity across saves, regions and lives. The Red Widow wears the Death Robe and both appearances use the same face and staff. | The renderer contact sheet, 48 canonical files and focused identity rules passed. |
| Arrival and exit | A level 70 visitor approaches or stages within view on ordinary Bilge Vaults Floor 1. The actor stays framed while speaking and leaves after completion. Blocked placement uses a nonsolid visitor. | Path, blocked staging, painted-frame requirement, departure and browser framing passed. |
| Conversation | The normal portrait sheet shows one passage at a time. Closing leaves the introduction available. Finish and Skip save the meeting before she leaves. The next floor has its own warning. | Both browsers exercised the normal sheet, close and return, quota recovery, reload and the warning. The final phone capture shows the full name and visible **Skip** control. |
| Roaming and bounties | A nearby eligible named murderer can speak through the same sheet. Inspection, conversation and the dossier use one portrait key. Ambient taunts remain in the scene. | Both browsers loaded the named bounty, inspection and conversation portraits. |
| Verification and release | Verify a real actor, loaded art, desktop and 390 × 720 phone controls, a failed receipt and reload with a synthetic character. Review the owner guides and coordinate publication. | Local, integrated and hosted checks passed. |

## Scope

The visit uses the roster appearance without creating a second combat life. A live menu entry, the same character and run, and the current actor or warning floor must match to save a receipt. Ordinary monster combat, sanctuary, level 10 protection and campaign content retain their existing rules. See [Gameplay](../02_GAMEPLAY.md#crime-and-bounties), [Dungeon design](../DUNGEON_DESIGN.md#criminal-encounters) and [Architecture](../01_ARCHITECTURE.md).

## Local evidence

The focused murderer presentation, population, scene and criminal law suites passed 29 checks. The build-ordered scene and affected modules parse. Guide links and the three proposed review entries pass the local documentation validator. The browser cases exercise sanctuary, the thief warrant, bandit payment and the ambient level warning alongside the new dialogue. The descent-warning case loads a synthetic save at Floor 2.

An in-memory fault that allowed a nameplate to stand in for a drawn visitor failed the painted-frame assertion. All 48 named WebP files are present and distinct in the merged art. The Red Widow’s portrait shows her dark mantle, gold studs, red robe and gathered hair.

| Profile | Exact package source | Passing journeys |
|---|---|---|
| Desktop Chromium 1280 × 800 | `bb4afecf2b73ca85e72e3dfad0b417e11ed34c6d` | Bilge sanctuary, criminal bounty board, murder protection and roaming conversation |
| Phone WebKit 390 × 720 | `cbc61d47d2ab036e49210dab1f850eea1aede745` | Bilge sanctuary, criminal bounty board, murder protection and roaming conversation |

The phone review shortened the visible Skip label to fit the full NPC name and preserved the accessible label “Skip introduction”. The production diff since the passing desktop package contains this label change. The later phone package has HTML SHA-256 `c1460d781cd8a867f7e97bc57cb58f646fb36bbd913d6dc87ffcd92a5e844a87`. Both profiles are browser simulations. Blocked staging was exercised at scene level with the real path finder. The phone runner logged canceled image prefetches during the scripted murder-protection reload. All asserted portrait loads and journeys passed.

## Release review handoff

| Affected inputs | Guide and current excerpt | Review basis |
|---|---|---|
| `game/src/scene_red_widow.js`, `game/src/scene_b.js`, `game/src/game.js`, `game/src/menu_dialogue.js` | `DUNGEON_DESIGN.md`. “Closing the sheet leaves her available to talk. Finishing or skipping saves the introduction and sends her toward the stairs.” | The scene adapter validates real path steps, actor ownership, paint readiness and departure. The sanctuary journey exercises framing, pacing, close and return, failure recovery and the separately saved Floor 2 warning. The first-day and campaign entry paths retain their own controls. |
| `game/src/adventurers.js`, `game/src/npc_appearance.js`, `game/src/scene_red_widow.js` | `01_ARCHITECTURE.md`. “The Red Widow’s first-floor visitor uses that look without adding another roster life or claiming a collision cell.” | The appearance test compares all 48 identities across different worlds, palette regions and life generations. Blocked staging exercises a noncombat actor in the current scene. The existing roster and lawful appearance tests cover the other traveler types. |
| `game/src/menu_bounty.js`, `game/src/game.js`, `game/art/` | `02_GAMEPLAY.md`. “Their painting appears in that conversation, their inspection and their bounty dossier.” | The catalogue and dialogue use the existing named speaker paths. All 48 roster names have distinct files. The bounty and roaming browser journeys assert decoded named art and retain the earlier thief and ambient taunt checks. The art register owns the portrait set measurements. |

[Verified release and limits](../RELEASE_HISTORY.md#living-story-and-named-encounters) · December 26, 2026 UTC.
