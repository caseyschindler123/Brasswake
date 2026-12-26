# Murderer conversations

**Complex · Local implementation.** A temporary introduction and a persistent meeting receipt share the dungeon and registered conversation lifecycle. The same 48 identities appear in the painted world and in menus.

| Milestone | Acceptance | State |
|---|---|---|
| Casting | Each permanent murderer keeps one visual identity across saves, regions and lives. The Red Widow wears the Death Robe and both appearances use the same face and staff. | Source implemented. The coordinator reviewed the 48-actor renderer contact sheet and owns the paintings. |
| Arrival and exit | A level 70 visitor approaches or stages within view on ordinary Bilge Vaults Floor 1. The actor stays framed while speaking and leaves after completion. Blocked placement never reserves a player or dungeon cell. | Path, blocked staging, painted-frame requirement and departure passed focused rules. Browser framing pending. |
| Conversation | The normal portrait sheet shows one passage at a time. Closing leaves the introduction available. Finish and Skip save the meeting before she leaves. The next floor has its own warning. | Source implemented. Focused validation in progress. |
| Roaming and bounties | A nearby eligible named murderer can speak through the same sheet. Inspection, conversation and the dossier use one portrait key. Ambient taunts remain in the scene. | Roster and law rules passed. Integrated art and browser verification pending. |
| Verification and release | Verify a real actor, loaded art, desktop and 390 × 720 phone controls, a failed receipt and reload with a synthetic character. Review the owner guides and coordinate publication. | Pending isolated browser run and integrated paintings. |

## Scope

The visit uses the roster appearance without creating a second combat life. A live menu entry, the same character and run, and the current actor or warning floor must match to save a receipt. Ordinary monster combat, sanctuary, level 10 protection and campaign content retain their existing rules. See [Gameplay](../02_GAMEPLAY.md#crime-and-bounties), [Dungeon design](../DUNGEON_DESIGN.md#criminal-encounters) and [Architecture](../01_ARCHITECTURE.md).

## Local evidence

The focused murderer presentation, population, scene and criminal law suites passed 29 checks. The existing bounty, shakedown and lawful appearance assertions are included. The build-ordered scene and affected modules parse. Guide links resolve. The three extended browser cases are discoverable in the QA inventory. The warning uses a resumed deeper-floor fixture. The original sanctuary, thief warrant and low-level ambient taunt assertions remain in those cases.

An in-memory fault that allowed a nameplate to stand in for a drawn visitor failed the painted-frame assertion. All 48 named WebP files are present and distinct in the merged art. The Red Widow’s portrait shows her dark mantle, gold studs, red robe and gathered hair.

## Release review handoff

| Affected inputs | Guide and current excerpt | Review basis |
|---|---|---|
| `game/src/scene_red_widow.js`, `game/src/scene_b.js`, `game/src/game.js`, `game/src/menu_dialogue.js` | `DUNGEON_DESIGN.md`. “Closing the sheet leaves her available to talk. Finishing or skipping saves the introduction and sends her toward the stairs.” | The scene adapter validates real path steps, actor ownership, paint readiness and departure. The sanctuary journey exercises framing, pacing, close and return, failure recovery and the separately saved Floor 2 warning. The first-day and campaign entry paths retain their own controls. |
| `game/src/adventurers.js`, `game/src/npc_appearance.js`, `game/src/scene_red_widow.js` | `01_ARCHITECTURE.md`. “The Red Widow’s first-floor visitor uses that look without adding another roster life or claiming a collision cell.” | The appearance test compares all 48 identities across different worlds, palette regions and life generations. Blocked staging exercises a noncombat actor in the current scene. The existing roster and lawful appearance tests cover the other traveler types. |
| `game/src/menu_bounty.js`, `game/src/game.js`, `game/art/` | `02_GAMEPLAY.md`. “Their painting appears in that conversation, their inspection and their bounty dossier.” | The catalogue and dialogue use the existing named speaker paths. All 48 roster names have distinct files. The bounty and roaming browser journeys assert decoded named art and retain the earlier thief and ambient taunt checks. The art register owns the portrait set measurements. |
