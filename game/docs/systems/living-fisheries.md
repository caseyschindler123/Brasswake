# Living Waters fishing

[All topics](../README.md#current-game-references) · [Modules](../MODULES.md#living-fisheries) · [Fishing](fishing.md) · [Calendar](../world/calendar.md) · [Saves](saves.md)

**Planned for revised worlds.** Hold a fishing patch to look for a local sign. Use the suggested rig at that site and time. An anonymous sign can help you prepare even if you lack the required skill. The patch inspection reveals a discovery name only after personal evidence identifies it.

**Code**  [living_fisheries.js](../../src/economy/living_fisheries.js) · [Selection](../../src/fishing_catalog.js) · [Seasonal runs](../../src/economy/fishing_seasons.js)

**Checks**  [Location and settlement](../../qa/rules/living-fisheries.test.cjs)

## Locations and movement

A matched profile defines the ordinary pool. Skill, method, lure, depth and time still apply. Seasonal preferences change selection within that pool. On an eligible secondary margin the weight is 0.75, and at a preferred habitat it is 1.5. In summer look for trout beside a cold inflow or the shaded root pool, and mackerel over a shoal. Winter favors shelf mackerel and colder lake water. A stream side pocket can hold resident fish without connecting an isolated pool to a spawning run.

The original run dates remain in [FishingSeasons](../../src/economy/fishing_seasons.js). Over a run, the favored location moves between compatible habitat types. Spring herring concentrate in salt coves, then estuary seams and then the harbor. Ice Smelt and Frost Salmon can use the existing Highwatch outlets. Their closed-season rules and the spring night restriction still apply. The ordinary run multiplier is two. Apply the location multiplier once. The cue describes a preference, with green water, access, gear and supply still determining a cast.

## Site discoveries

[LivingFisheries](../../src/economy/living_fisheries.js) owns each discovery's surveyed location, rig, swimming layer, phase and sign. [FishingHabitats](../../src/fishing_habitats.js) checks the site. [FishingCatalog](../../src/fishing_catalog.js) applies the same eligibility checks for inspection and the paid roll. Existing guided visits, private pools and legend draws keep precedence. These fish reuse painted illustrations from related catalog entries and have distinct records. They give no extra equipment draw.

| Water | What to try |
| --- | --- |
| Stream 18 grass lip | Fly Set in midwater |
| Stream 26 root fork | Worm Rig on the bottom at dawn or dusk |
| East Tarn rock steps | Spinner in midwater |
| Four Fords pool tail | Worm Rig on the bottom |
| Kiln Rock basalt slot | Spinner at dusk |
| Compass Crag warm seam | Offshore boat with a Sandeel Plug by day |
| The Drowned Ring inner cut | Fine Float Rig at night |
| Sounding Spire canyon | Offshore boat with a Vertical Jig, deep by day or midwater at night |
| The Last Cairn lake | Spinner at dawn |
| Western canyon | Offshore boat with a deep Vertical Jig by day |

Other rigs, the wrong hull and casts outside the exact habitat do not advance the pursuit. The seven shore discoveries require bank access. Boat targets require deep, open water. A cold lake, a generic reef or a swimming tile alone is insufficient.

## Attempts and recovery

At the correct water, conditional species draws start at 1 in 12, 18 or 30. The listed best season increases the base chance by half. Six qualifying ordinary misses double the odds. After twelve, the targeted fish is selected until a real bite is offered. The player must still hook and land it. A broken line or quiet result on that selection preserves focus. A playable encounter resets progress for that fish even if it escapes.

Save the target ID on the [paid cast](../../src/fishing_cast.js) before spending supply. Commit the outcome through the character's fishing transaction. The latest terminal receipt must match the actor, world and cast sequence. Replays, previews, practice, unresolved casts and another character cannot consume or advance the pursuit. The character field `fishingPursuits` stores the owner, world, latest applied sequence and bounded miss counts for known discovery IDs. No field is required on existing saves. Stock and household reservations keep their existing clocks.

[Tests for selection, seasons and settlement](../../qa/rules/living-fisheries.test.cjs)

## Decision log

- 2026-12-31. Planned site-bound discoveries and seasonal habitat preferences for revised waters. Use a stronger clue after six misses and a focused encounter after twelve to keep a distant fish within reach across four-cast trips. Preserve the hook, landing, private encounter and older water rules.
