# Add a town NPC

[All guides](README.md) · [Towns and services](../world/settlements.md) · [Character register](../character-assets/README.md) · [Dialogue](../story/pilgrimage.md#dialogue)

## Choose a starting point

For speech, responses and scripted scenes also use [the dialogue checklist](dialogue.md). Include alternate visits, an independent reading and in-game verification.

Start with what happens when the player taps the person. Check the [speaker brief](../CHARACTER_PERSONALITIES.md) and [writing rules](../04_WRITING_STYLE.md) before drafting dialogue.

| Role | Starting point |
| --- | --- |
| Resident with a line or a local service | Use `kind:'folk'` with `venueLine` for a simple greeting or an explicit role flag for a custom interaction. Check first-day and campaign greetings in `presentTownFolk`. |
| Regional teacher or [quest contact](quests.md) | Match `FOLK[r-1][i]` in [quests.js](../../src/quests.js) to `kind:'npc'`. The [scene](../../src/scene_b.js) gives each region three starting positions. Slot 0 is the teacher. Slots 1 and 2 have [venue assignments](../../src/scene_venues.js). Appending a fourth row alone would index a missing position. Preserve saved `S.met` keys and existing speaker indices. |
| Existing business | Reuse its kind and [building](buildings.md) placement. In [game.js](../../src/game.js), `interactWithSceneEntity` tries the service directory for kinds in `placesPrimaryServices` such as `shopkeep`. A `banker` goes directly to `presentBanker`. Keep the [menu](menus.md) bound to the current [contact](../../src/interface/menu_places_host.js). |

## Worked example

At the [Crystal Archive](../TOWN_DESIGN.md#kell-and-the-crystal-archive), Nell Vesper remains available while three neighbours gather in the evening.

1. [placeKellArchive](../../src/scene_kell.js) reserves a reachable terrace clear of doors, lanes and props. Its local helper calls `addEnt` with region 6, `kind:'folk'`, `solid:0` and the job as a subtitle.

   ```js
   actor(terrace,'Nell Vesper','Archive mycologist',{kellArchive:true});
   ```

2. `addEnt` captures the look from [NpcAppearance.describe](../../src/npc_appearance.js). Check [body profiles](../../src/character_profiles.js) and [CharacterIdentity](../../src/character_identity.js) against the [roster](../../src/character_roster.js). Generated extras can depend on spawn coordinates. For a fixed likeness, trace [Pim Underhill](../character-assets/person.md) through the name lookup to `person/pim-underhill`. Record missing fits and approved views before adding [assets](assets.md).
3. In [game.js](../../src/game.js), `presentTownFolk` routes the flag to `kellArchiveReply`. Follow `kell-identify` through `registeredStoryActions` and `registeredPlacesReply`. On selection the handler checks reach and [available specimens](../../src/story/kell_archive.js) again, then records identification through `farmCommit`. The player keeps the specimen.
4. `updateKellGathering` moves the same three neighbours between day posts, court and shelter. Nell stays put. For ordinary pedestrians use [streetResident and streetShift](../../src/scene_living.js) with the [world clock](../world/calendar.md). Only eligible wandering extras follow those hours. Keep required contacts accessible.

## Template

Copy one checklist per person. Use the same identity for every scheduled location.

```text
[ ] Person <name> / job <label> / region <r> / kind <kind> / role flag or slot <key>
[ ] Placement <scene helper> / venue and floor <id> / approach <cell> / occupied fallback <cell>
[ ] Look <roster ID or generated seed inputs> / build <profile> / outfit <fit> / evidence <register entry>
[ ] Schedule <fixed, street shift or custom> / departure <trigger> / return <free cell> / re-entry <mode>
[ ] Dialogue <first, repeat, gated, refusal> / reply {t:'<label>', a:'<action>', d:{id:'<id>'}}
[ ] Service <handler> / current contact and reach <guard> / eligibility <rule> / save owner <actor or world>
[ ] Proof <journey> / stale reply <expected refusal> / saved result <expected after reload>
```

## Verification

Extend [town hours](../../qa/rules/town-hours.test.cjs) for schedule boundaries and blocked returns. Use [dialogue consent](../../qa/journey/dialogue.cjs) as a pattern for a real interaction with the new actor. Check the name, occupation, facing, approach, Back and repeat visit at 390×720 and desktop. Try a stale reply after losing eligibility. Verify no charge or grant and check the same character after reload. For Nell, test removing the offered specimen before selection.

## Decision log

- 2026-12-27. Apply the dialogue review to new and changed conversations.

- 2026-12-27. Use Kell to show how placement, appearance, dialogue and availability work together. Keep the regional speaker slots explicit.
