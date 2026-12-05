# Diagonal world and character entry release

Released on December 5, 2026 UTC in [the diagonal world update](../RELEASE_HISTORY.md#diagonal-world-and-character-entry). The build plan and local observations below are historical.

Four teams started from `e29cdb599f3b42bdb1e069f57aad4fe9890edd17`. The coordinator handled integration, art retirement, the combined release and the documentation review after publication.

## Ownership and acceptance

| Area | Owner and dependencies | Acceptance evidence |
|---|---|---|
| Household | Housing team owns property placement, building geometry, farms and stable animals. It uses the shared Tallyport camera and obstacle queries. | Connected house, gate, crop, stall, wild encounter and save pilot, then 33 blueprints, all tiers and regional species. Quotes and previously paid encounters survive reload. |
| Dungeons | Dungeon team owns floor geometry, terrain, stairs, encounters and safe relocation. | Playable open and enclosed pilots, all 32 floor plans, preserved identities, routes, rewards, corpses and working returns. |
| Creature combat | Creature team owns movement, telegraphs, damage and projectile lifetime. It consumes the dungeon and surface sight and movement rules. | Representative encounters, balance and escape evidence across regions and floors. Passive and stabled animals stay safe. |
| Character entry | Creation team owns loading, character transitions, name and class, appearance, and existing-save entry. | New and returning players can enter each redesigned area. Names survive the ship introduction and reload. |
| Art retirement | Integration team reviews building and object use after all four implementations. | Each removal has a demonstrated replacement or no remaining consumer. Rebuild affected atlases from inputs and verify offline integrity. |

## Milestones

Review the artwork at play scale. Walls should vary across long spans. Stair treads, risers, wear and lighting should match their surroundings. Players learn an incoming attack from the creature's pose and the attack itself. Keep predictive ground markings and tactical coaching out of ordinary encounters. Dungeon routes should be legible, with optional discoveries and few required interactions.

1. Agree on the world-space geometry, character scale, obstacle queries, saved IDs and overlapping file ownership. Open pilot captures on phone and desktop.
2. Integrate verified local commits in an isolated checkout. Review every overlapping change. Exercise creation into gameplay, farm and stable persistence, dungeon traversal, varied combat and offline recovery.
3. Retire proven obsolete art in a separate reversible commit. Review the resulting pack, source register, runtime consumers and representative screenshots.
4. Publish only the selected projects, retirement and necessary repairs. Require passing checks for the exact combined commit and verified hosted gameplay and HTML hash.
5. After publication reconcile the project guides and historical records with the released code. Check navigation, references, examples and future design guidance. Push the documentation closure.

## Published scope

The integrated batch covers 33 household blueprints, 59 furnished levels, 32 dungeon floors, creature combat and the standard-build character flow. Art retirement removes 85 obsolete files and two atlas entries. Existing estate dimensions and door anchors remain available to saved games.

Tests at the Ice Halls Bucket Winch and Tallyport quay check both exposed edge directions. Nearer dry ground must hide the vertical drop while the portion above water remains visible. The [town](../TOWN_DESIGN.md) and [dungeon](../DUNGEON_DESIGN.md) guides describe the scene rules.

See [release history](../RELEASE_HISTORY.md) for the publication result and verification limits.
