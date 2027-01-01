# Source map

Find a filename here or choose a topic in the [guide index](README.md#current-game-references). Each source has one primary owner. Follow the guide for behavior and exceptions. The linked check is a starting point. Select the full scope from the [workflow](05_CODING_WORKFLOW.md#scope-based-criteria).

For a new module, use the suggested folder under `game/src`, register the load order in [bundle.json](../src/bundle.json) where needed and add the file below. Existing root files stay in place. Shared entry points often affect several guides. Check callers and update all affected rules.

## Runtime and build

The [effects budget](../effect-budget.cjs) checks the packaged audio inventory in [build.js](../build.js).

[Guide](01_ARCHITECTURE.md) · [Check](../qa/check.cjs) · New code in `core/`

**Root**  [bundle.json](../src/bundle.json) · [development_presentation.js](../src/development_presentation.js) · [engine.js](../src/engine.js) · [game.js](../src/game.js) · [shell.html](../src/shell.html) · [slice_trials.js](../src/slice_trials.js) · [style.css](../src/style.css)

**core**  [crash_lab.js](../src/core/crash_lab.js) · [crash_trials.js](../src/core/crash_trials.js) · [crash_recorder.js](../src/core/crash_recorder.js) · [interaction_rules.js](../src/core/interaction_rules.js) · [practice_boot.js](../src/core/practice_boot.js)

## Characters and progression

[Guide](systems/characters.md) · [Check](../qa/rules/boundaries.test.cjs) · New code in `player/`

**Root**  [advancement_orders.js](../src/advancement_orders.js) · [advancement_rewards.js](../src/advancement_rewards.js) · [character_data.js](../src/character_data.js) · [character_identity.js](../src/character_identity.js) · [character_levels.js](../src/character_levels.js) · [character_profiles.js](../src/character_profiles.js) · [character_roster.js](../src/character_roster.js) · [progression.js](../src/progression.js) · [progression_snapshots.js](../src/progression_snapshots.js)

**interface**  [menu_character.js](../src/interface/menu_character.js) · [menu_quickbar.css](../src/interface/menu_quickbar.css) · [menu_quickbar.js](../src/interface/menu_quickbar.js)

**player**  [companion.js](../src/player/companion.js) · [quickbar.js](../src/player/quickbar.js)

## Saves and offline updates

[Guide](systems/saves.md) · [Check](../qa/continuity/index.cjs) · New code in `persistence/`

**Root**  [character_worlds.js](../src/character_worlds.js) · [manifest.webmanifest](../src/manifest.webmanifest) · [progression_reset.js](../src/progression_reset.js) · [regional_save.js](../src/regional_save.js) · [service-worker.js](../src/service-worker.js) · [world_expansion_save.js](../src/world_expansion_save.js) · [world_progress.js](../src/world_progress.js) · [world_transaction.js](../src/world_transaction.js)

**persistence**  [deletion_rules.js](../src/persistence/deletion_rules.js) · [offline.js](../src/persistence/offline.js)

## Bag and item weight

[Guide](systems/inventory.md) · [Check](../qa/rules/carry_load.test.cjs) · New code in `inventory/`

**Root**  [carry_load.js](../src/carry_load.js) · [item_mass.js](../src/item_mass.js) · [menu_activity_loot.js](../src/menu_activity_loot.js) · [profession_inventory.js](../src/profession_inventory.js)

**interface**  [inventory_presentation.js](../src/interface/inventory_presentation.js) · [menu_bag.js](../src/interface/menu_bag.js) · [menu_bank.js](../src/interface/menu_bank.js) · [menu_inventory.css](../src/interface/menu_inventory.css) · [menu_inventory.js](../src/interface/menu_inventory.js)

**inventory**  [field_kits.js](../src/inventory/field_kits.js) · [quickbar_inventory.js](../src/inventory/quickbar_inventory.js) · [starter_weapon.js](../src/inventory/starter_weapon.js) · [workshop_kit_panel.js](../src/inventory/workshop_kit_panel.js) · [workshop_kits.js](../src/inventory/workshop_kits.js)

## Equipment and crafting

[Guide](systems/equipment.md) · [Check](../qa/rules/boundaries.test.cjs) · New code in `inventory/`

**Root**  [equipment_rules.js](../src/equipment_rules.js)

**economy**  [skill_crafting.js](../src/economy/skill_crafting.js)

**inventory**  [equipment_screen.js](../src/inventory/equipment_screen.js) · [equipment_view.js](../src/inventory/equipment_view.js)

## Combat and stealth

[Guide](systems/combat.md) · [Check](../qa/journey/boost.cjs) · New code in `combat/`

**Root**  [battle_rules.js](../src/battle_rules.js) · [creature_combat_profiles.js](../src/creature_combat_profiles.js) · [menu_activity_combat.js](../src/menu_activity_combat.js) · [scene_combat.js](../src/scene_combat.js) · [snooping.js](../src/snooping.js) · [techniques.js](../src/techniques.js)

**combat**  [backstab.js](../src/combat/backstab.js) · [combat_controller.js](../src/combat/combat_controller.js) · [traveler_encounters.js](../src/combat/traveler_encounters.js) · [traveler_quarry.js](../src/combat/traveler_quarry.js) · [traveler_tactics.js](../src/combat/traveler_tactics.js) · [creature_attacks.js](../src/combat/creature_attacks.js) · [creature_loot.js](../src/combat/creature_loot.js) · [live_combat.js](../src/combat/live_combat.js)

**player**  [sneaking.js](../src/player/sneaking.js)

## Crime and bounties

[Guide](systems/law.md) · [Check](../qa/rules/criminal-law.test.cjs) · New code in `world/`

**Root**  [criminal_law.js](../src/criminal_law.js) · [pickpockets.js](../src/pickpockets.js) · [scene_town_watch.js](../src/scene_town_watch.js)

**interface**  [menu_bounty.js](../src/interface/menu_bounty.js)

**world**  [town_watch.js](../src/world/town_watch.js)

## Trade and rewards

[Guide](systems/economy.md) · [Check](../qa/rules/boundaries.test.cjs) · New code in `economy/`

**economy**  [town_trade.js](../src/economy/town_trade.js) · [market_appraisal.js](../src/economy/market_appraisal.js) · [world_market.js](../src/economy/world_market.js) · [market_counter.js](../src/economy/market_counter.js)

**Root**  [forage_buyers.js](../src/forage_buyers.js) · [regional_markets.js](../src/regional_markets.js)

**interface**  [menu_market.js](../src/interface/menu_market.js) · [menu_market_host.js](../src/interface/menu_market_host.js) · [menu_shop.js](../src/interface/menu_shop.js) · [menu_shop_host.js](../src/interface/menu_shop_host.js) · [menu_trade.js](../src/interface/menu_trade.js)

## Work and farming

[Guide](systems/professions.md) · [Check](../qa/rules/livelihood.test.cjs) · New code in `economy/`

**Root**  [farm.js](../src/farm.js) · [farm_field.js](../src/farm_field.js) · [farm_seasons.js](../src/farm_seasons.js) · [farm_tasks.js](../src/farm_tasks.js) · [field_guide_art.js](../src/field_guide_art.js) · [field_journal.js](../src/field_journal.js) · [profession_curriculum.js](../src/profession_curriculum.js) · [profession_learning.js](../src/profession_learning.js) · [profession_work.js](../src/profession_work.js) · [rural_careers.js](../src/rural_careers.js) · [wild_forage.js](../src/wild_forage.js)

**economy**  [career_contracts.js](../src/economy/career_contracts.js)

**interface**  [farm_screen.js](../src/interface/farm_screen.js) · [field_guide_view.js](../src/interface/field_guide_view.js) · [menu_farm.js](../src/interface/menu_farm.js) · [menu_profession.js](../src/interface/menu_profession.js) · [mushroom_view.js](../src/interface/mushroom_view.js) · [profession_kit_view.js](../src/interface/profession_kit_view.js) · [profession_menu_navigation.js](../src/interface/profession_menu_navigation.js) · [profession_menus.css](../src/interface/profession_menus.css) · [profession_merchant_view.js](../src/interface/profession_merchant_view.js)

**player**  [mushroom_effects.js](../src/player/mushroom_effects.js)

## Fishing and tackle

[Guide](systems/fishing.md) · [Check](../qa/rules/travel.test.cjs) · New code in `economy/`

**Root**  [fishing_cast.js](../src/fishing_cast.js) · [fishing_catalog.js](../src/fishing_catalog.js) · [fishing_habitats.js](../src/fishing_habitats.js) · [fishing_records.js](../src/fishing_records.js) · [fishing_rewards.js](../src/fishing_rewards.js) · [fishing_schools.js](../src/fishing_schools.js) · [fishing_supply.js](../src/fishing_supply.js) · [legacy_fishing_water.js](../src/legacy_fishing_water.js) · [menu_activity_fishing.js](../src/menu_activity_fishing.js) · [world_expansion_fishing.js](../src/world_expansion_fishing.js)

**economy**  [fishing_encounter_data.js](../src/economy/fishing_encounter_data.js) · [fishing_encounters.js](../src/economy/fishing_encounters.js) · [fishing_ice.js](../src/economy/fishing_ice.js) · [fishing_seasons.js](../src/economy/fishing_seasons.js) · [fishing_tackle.js](../src/economy/fishing_tackle.js)

**interface**  [fishing.css](../src/interface/fishing.css) · [fishing_panels.js](../src/interface/fishing_panels.js) · [fishing_view.js](../src/interface/fishing_view.js)

## Housing and furnishings

[Guide](systems/housing.md) · [Check](../qa/rules/world.test.cjs) · New code in `world/`

**Root**  [estates.js](../src/estates.js) · [scene_estates.js](../src/scene_estates.js) · [scene_household_diagonal.js](../src/scene_household_diagonal.js)

**interface**  [menu_estate_storage.js](../src/interface/menu_estate_storage.js) · [menu_housing.js](../src/interface/menu_housing.js)

**world**  [furnishing_geometry.js](../src/world/furnishing_geometry.js) · [housing_furnishings.js](../src/world/housing_furnishings.js)

## SQL and practice

[Guide](systems/sql-mastery.md) · [Check](../qa/rules/sql.test.cjs) · New code in `learning/`

**Root**  [advanced_sql.js](../src/advanced_sql.js) · [learning.js](../src/learning.js) · [learning_drills.js](../src/learning_drills.js) · [learning_history.js](../src/learning_history.js) · [menu_sql_workbench.js](../src/menu_sql_workbench.js) · [practice_answers.js](../src/practice_answers.js) · [practice_bank.js](../src/practice_bank.js) · [practice_bank_data.js](../src/practice_bank_data.js) · [query_feedback.js](../src/query_feedback.js) · [sql_mastery.js](../src/sql_mastery.js) · [sql_presentation.js](../src/sql_presentation.js) · [sqled.js](../src/sqled.js)

**learning**  [dock_cat_practice.js](../src/learning/dock_cat_practice.js) · [northline.js](../src/learning/northline.js) · [northline_course.js](../src/learning/northline_course.js) · [northline_data.js](../src/learning/northline_data.js) · [practice_scenarios.js](../src/learning/practice_scenarios.js) · [reid_lessons.js](../src/learning/reid_lessons.js) · [sql_assist.js](../src/learning/sql_assist.js)

## Card rooms and exams

[Guide](systems/card-room.md) · [Check](../qa/journey/night.cjs) · New code in `learning/`

**Root**  [capital_poker.js](../src/capital_poker.js) · [casino.js](../src/casino.js) · [menu_activity_games.js](../src/menu_activity_games.js) · [menu_roulette_wheel.js](../src/menu_roulette_wheel.js) · [poker.js](../src/poker.js) · [poker_chips.js](../src/poker_chips.js) · [poker_playback.js](../src/poker_playback.js) · [poker_room.js](../src/poker_room.js) · [poker_session.js](../src/poker_session.js)

**interface**  [menu_roulette.css](../src/interface/menu_roulette.css)

**learning**  [exam_mastery.js](../src/learning/exam_mastery.js) · [exam_mb800.js](../src/learning/exam_mb800.js) · [exam_mb820.js](../src/learning/exam_mb820.js)

## Menus and input

[Guide](systems/menus.md) · [Check](../qa/journey/controls.cjs) · New code in `interface/`

**Root**  [menu_activity_host.js](../src/menu_activity_host.js) · [scene_controls.js](../src/scene_controls.js)

**interface**  [menu_components.css](../src/interface/menu_components.css) · [menu_components.js](../src/interface/menu_components.js) · [menu_dialogue.js](../src/interface/menu_dialogue.js) · [menu_frame.js](../src/interface/menu_frame.js) · [menu_guidance.js](../src/interface/menu_guidance.js) · [tutorial_focus.js](../src/interface/tutorial_focus.js) · [tutorial_focus.css](../src/interface/tutorial_focus.css) · [menu_input.js](../src/interface/menu_input.js) · [menu_journal.js](../src/interface/menu_journal.js) · [menu_ledger.js](../src/interface/menu_ledger.js) · [menu_manifest.js](../src/interface/menu_manifest.js) · [menu_navigation.js](../src/interface/menu_navigation.js) · [menu_places_host.js](../src/interface/menu_places_host.js) · [menu_player_host.js](../src/interface/menu_player_host.js) · [menu_registry.js](../src/interface/menu_registry.js) · [menu_services.js](../src/interface/menu_services.js) · [menu_session.js](../src/interface/menu_session.js) · [menu_session_forms.js](../src/interface/menu_session_forms.js) · [menu_session_host.js](../src/interface/menu_session_host.js) · [menu_session_views.js](../src/interface/menu_session_views.js) · [menu_shell.js](../src/interface/menu_shell.js) · [menu_travel.js](../src/interface/menu_travel.js)

**story**  [task_tracking.js](../src/story/task_tracking.js)

## Music and effects

[Guide](systems/audio.md) · [Check](../qa/journey/coast-sound.cjs) · New code in `audio/`

**audio**  [audio.js](../src/audio/audio.js) · [effect_files.js](../src/audio/effect_files.js) · [field_clips.js](../src/audio/field_clips.js) · [field_sound.js](../src/audio/field_sound.js)

## Living islands

[Guide](world/living-islands.md) · [Check](../qa/rules/living-islands.test.cjs) · New code in `world/`

**world**  [living_islands.js](../src/world/living_islands.js)

## Living channels

[Guide](world/living-channels.md) · [Check](../qa/rules/living-channels.test.cjs) · New code in `world/`

**world**  [living_channels.js](../src/world/living_channels.js)

## Living fisheries

[Guide](systems/living-fisheries.md) · [Check](../qa/rules/living-fisheries.test.cjs) · New code in `economy/`

**economy**  [living_fisheries.js](../src/economy/living_fisheries.js)

## Travel and maps

[Guide](world/movement.md) · [Check](../qa/rules/travel.test.cjs) · New code in `world/`

**Root**  [boat_cargo.js](../src/boat_cargo.js) · [boat_charters.js](../src/boat_charters.js) · [boat_routes.js](../src/boat_routes.js) · [cartography.js](../src/cartography.js) · [geography.js](../src/geography.js) · [horse_catalog.js](../src/horse_catalog.js) · [hydrology.js](../src/hydrology.js) · [menu_activity_boats.js](../src/menu_activity_boats.js) · [mounts.js](../src/mounts.js) · [personal_boats.js](../src/personal_boats.js) · [scene_cartography.js](../src/scene_cartography.js) · [scene_personal_boats.js](../src/scene_personal_boats.js) · [scene_routes.js](../src/scene_routes.js) · [scene_ship.js](../src/scene_ship.js) · [scene_traveler_boats.js](../src/scene_traveler_boats.js) · [scene_water_locomotion.js](../src/scene_water_locomotion.js) · [scene_world.js](../src/scene_world.js) · [watershed_atlas.js](../src/watershed_atlas.js) · [world.js](../src/world.js) · [world_atlas.js](../src/world_atlas.js)

**core**  [world_transitions.js](../src/core/world_transitions.js)

**interface**  [cartography_screen.js](../src/interface/cartography_screen.js)

**player**  [movement.js](../src/player/movement.js) · [water_locomotion.js](../src/player/water_locomotion.js)

**world**  [market_drawbridge.js](../src/world/market_drawbridge.js) · [habitat_atlas.js](../src/world/habitat_atlas.js) · [mountain_terrain.js](../src/world/mountain_terrain.js) · [navigation.js](../src/world/navigation.js) · [water_depth.js](../src/world/water_depth.js) · [water_passages.js](../src/world/water_passages.js) · [world_route_atlas.js](../src/world/world_route_atlas.js) · [world_routes.js](../src/world/world_routes.js)

## Almanac and weather

[Guide](world/calendar.md) · [Check](../qa/journey/almanac.cjs) · New code in `world/`

**Root**  [scene_environment.js](../src/scene_environment.js) · [scene_roof_weather.js](../src/scene_roof_weather.js) · [scene_seasonal_surface.js](../src/scene_seasonal_surface.js) · [world_calendar.js](../src/world_calendar.js) · [world_weather.js](../src/world_weather.js)

**interface**  [calendar_screen.js](../src/interface/calendar_screen.js)

**world**  [seasonal_environment.js](../src/world/seasonal_environment.js) · [seasonal_surface.js](../src/world/seasonal_surface.js)

## Wildlife and taming

[Guide](world/wilderness.md) · [Check](../qa/rules/wilderness.test.cjs) · New code in `creatures/`

**Root**  [hunt_charts.js](../src/hunt_charts.js) · [outdoor_ecology.js](../src/outdoor_ecology.js) · [scene_wilderness.js](../src/scene_wilderness.js) · [scene_wilderness_sites.js](../src/scene_wilderness_sites.js) · [taming_catalog.js](../src/taming_catalog.js) · [taming_habitats.js](../src/taming_habitats.js) · [wilderness_species.js](../src/wilderness_species.js) · [wildlife_seasons.js](../src/wildlife_seasons.js)

**creatures**  [creature_gaits.js](../src/creatures/creature_gaits.js) · [creature_motion.js](../src/creatures/creature_motion.js) · [taming_view.js](../src/creatures/taming_view.js) · [wilderness_camps.js](../src/creatures/wilderness_camps.js) · [wilderness_groups.js](../src/creatures/wilderness_groups.js) · [wilderness_population.js](../src/creatures/wilderness_population.js)

## Towns and services

[Guide](world/settlements.md) · [Check](../qa/rules/town-hours.test.cjs) · New code in `world/`

**Root**  [adventurers.js](../src/adventurers.js) · [field_travelers.js](../src/field_travelers.js) · [interiors.js](../src/interiors.js) · [landmark_footprints.js](../src/landmark_footprints.js) · [regional_walks.js](../src/regional_walks.js) · [scene_adventurers.js](../src/scene_adventurers.js) · [scene_traveler_combat.js](../src/scene_traveler_combat.js) · [scene_traveler_encounters.js](../src/scene_traveler_encounters.js) · [scene_traveler_hunts.js](../src/scene_traveler_hunts.js) · [scene_blackwake.js](../src/scene_blackwake.js) · [scene_kell.js](../src/scene_kell.js) · [scene_living.js](../src/scene_living.js) · [scene_regional_diagonal.js](../src/scene_regional_diagonal.js) · [scene_regional_forms.js](../src/scene_regional_forms.js) · [scene_regional_grade.js](../src/scene_regional_grade.js) · [scene_regional_interiors.js](../src/scene_regional_interiors.js) · [scene_regional_shops.js](../src/scene_regional_shops.js) · [scene_regional_towns.js](../src/scene_regional_towns.js) · [scene_services.js](../src/scene_services.js) · [scene_shop_fittings.js](../src/scene_shop_fittings.js) · [shop_paint.js](../src/shop_paint.js) · [scene_trade.js](../src/scene_trade.js) · [scene_tallyport_architecture.js](../src/scene_tallyport_architecture.js) · [scene_tallyport_harbour.js](../src/scene_tallyport_harbour.js) · [scene_tallyport_layout.js](../src/scene_tallyport_layout.js) · [scene_tallyport_view.js](../src/scene_tallyport_view.js) · [scene_town_windows.js](../src/scene_town_windows.js) · [scene_towns.js](../src/scene_towns.js) · [scene_venues.js](../src/scene_venues.js) · [tallyport_plan.js](../src/tallyport_plan.js) · [town_dialogue.js](../src/town_dialogue.js) · [town_quests.js](../src/town_quests.js)

**world**  [blackwake_plan.js](../src/world/blackwake_plan.js) · [buildings.js](../src/world/buildings.js) · [measured_floor.js](../src/world/measured_floor.js) · [regional_building_forms.js](../src/world/regional_building_forms.js) · [regional_town_plans.js](../src/world/regional_town_plans.js) · [service_places.js](../src/world/service_places.js) · [world_services.js](../src/world/world_services.js)

## Dungeons and entrances

[Guide](world/dungeons.md) · [Check](../qa/rules/world.test.cjs) · New code in `world/`

**Root**  [dungeon_diagonal.js](../src/dungeon_diagonal.js) · [dungeon_diagonal_plans.js](../src/dungeon_diagonal_plans.js) · [dungeon_expeditions.js](../src/dungeon_expeditions.js) · [dungeon_layouts.js](../src/dungeon_layouts.js) · [dungeon_plans_forge.js](../src/dungeon_plans_forge.js) · [dungeon_plans_halls.js](../src/dungeon_plans_halls.js) · [dungeon_plans_marsh.js](../src/dungeon_plans_marsh.js) · [dungeon_progress.js](../src/dungeon_progress.js) · [dungeons.js](../src/dungeons.js) · [menu_activity_dungeon.js](../src/menu_activity_dungeon.js) · [scene_caves.js](../src/scene_caves.js) · [scene_dungeon.js](../src/scene_dungeon.js) · [scene_dungeon_diagonal.js](../src/scene_dungeon_diagonal.js)

**world**  [cave_sites.js](../src/world/cave_sites.js) · [dungeon_movement.js](../src/world/dungeon_movement.js) · [dungeon_play.js](../src/world/dungeon_play.js) · [dungeon_surface_entrances.js](../src/world/dungeon_surface_entrances.js)

## Arrival and first lessons

[Guide](story/arrival.md) · [Check](../qa/journey/arrival.cjs) · New code in `story/`

**story**  [first_day.js](../src/story/first_day.js) · [harbour_walk.js](../src/story/harbour_walk.js) · [prologue.js](../src/story/prologue.js)

## Pilgrimage and dialogue

[Guide](story/pilgrimage.md) · [Check](../qa/rules/pilgrimage.test.cjs) · New code in `story/`

**Root**  [pilgrimage_campaign.js](../src/pilgrimage_campaign.js) · [pilgrimage_campaign_scenes.js](../src/pilgrimage_campaign_scenes.js) · [pilgrimage_campaign_text.js](../src/pilgrimage_campaign_text.js) · [pilgrimage_campaign_towns.js](../src/pilgrimage_campaign_towns.js) · [pilgrimage_expeditions.js](../src/pilgrimage_expeditions.js) · [pilgrimage_expeditions_content.js](../src/pilgrimage_expeditions_content.js) · [pilgrimage_expeditions_depths.js](../src/pilgrimage_expeditions_depths.js) · [pilgrimage_finding_view.js](../src/pilgrimage_finding_view.js) · [pilgrimage_play.js](../src/pilgrimage_play.js) · [pilgrimage_state.js](../src/pilgrimage_state.js) · [pilgrimage_town_plan.js](../src/pilgrimage_town_plan.js) · [quests.js](../src/quests.js) · [scene_pilgrimage.js](../src/scene_pilgrimage.js) · [scene_pilgrimage_depths.js](../src/scene_pilgrimage_depths.js) · [scene_pilgrimage_towns.js](../src/scene_pilgrimage_towns.js) · [scene_red_widow.js](../src/scene_red_widow.js)

**story**  [ilva_story.js](../src/story/ilva_story.js) · [ilva_text.js](../src/story/ilva_text.js) · [kell_archive.js](../src/story/kell_archive.js) · [pilgrimage_cinema.js](../src/story/pilgrimage_cinema.js) · [pilgrimage_performance.js](../src/story/pilgrimage_performance.js) · [pilgrimage_stage.js](../src/story/pilgrimage_stage.js) · [town_work_scene.js](../src/story/town_work_scene.js)

## Dojos and tournaments

[Guide](story/dojos.md) · [Check](../qa/journey/grounds.cjs) · New code in `story/`

**Root**  [dojo.js](../src/dojo.js) · [menu_activity_dojo.js](../src/menu_activity_dojo.js) · [pilgrimage_campaign_lessons.js](../src/pilgrimage_campaign_lessons.js) · [pilgrimage_competition.js](../src/pilgrimage_competition.js) · [pilgrimage_competition_grounds.js](../src/pilgrimage_competition_grounds.js) · [scene_pilgrimage_stadium.js](../src/scene_pilgrimage_stadium.js)

**combat**  [pilgrimage_competition_fight.js](../src/combat/pilgrimage_competition_fight.js)

## Character art and fitting

[Guide](artwork/characters.md) · [Check](../qa/rules/graphics.test.cjs) · New code in `rendering/`

**Root**  [actor_rig.js](../src/actor_rig.js) · [artactionfinishes.js](../src/artactionfinishes.js) · [artbody.js](../src/artbody.js) · [artbodymaterials.js](../src/artbodymaterials.js) · [artcharacterposes.js](../src/artcharacterposes.js) · [artfittedhair.js](../src/artfittedhair.js) · [artfittedheadwear.js](../src/artfittedheadwear.js) · [artfittedidentities.js](../src/artfittedidentities.js) · [artheads.js](../src/artheads.js) · [arthuman.js](../src/arthuman.js) · [arthumanactions.js](../src/arthumanactions.js) · [arthumanfishing.js](../src/arthumanfishing.js) · [artkit.js](../src/artkit.js) · [artmount.js](../src/artmount.js) · [artpainted.js](../src/artpainted.js) · [artpaintedcuts.js](../src/artpaintedcuts.js) · [artpaintedgear.js](../src/artpaintedgear.js) · [artpaintedheads.js](../src/artpaintedheads.js) · [artpaintedshoulders.js](../src/artpaintedshoulders.js) · [artpaintedtwo.js](../src/artpaintedtwo.js) · [artpaperhand.js](../src/artpaperhand.js) · [artreviewedarmory.js](../src/artreviewedarmory.js) · [artwornfits.js](../src/artwornfits.js) · [attachment_fit.js](../src/attachment_fit.js) · [character_armed.js](../src/character_armed.js) · [character_bank.js](../src/character_bank.js) · [character_field.js](../src/character_field.js) · [character_portrait.js](../src/character_portrait.js) · [character_poses.js](../src/character_poses.js) · [character_sources.js](../src/character_sources.js) · [human_gaits.js](../src/human_gaits.js) · [human_locomotion.js](../src/human_locomotion.js) · [human_motion_data.js](../src/human_motion_data.js) · [mount_view.js](../src/mount_view.js) · [npc_appearance.js](../src/npc_appearance.js) · [painted_cape.js](../src/painted_cape.js) · [painted_character_view.js](../src/painted_character_view.js) · [painted_gaits.js](../src/painted_gaits.js) · [painted_gear.js](../src/painted_gear.js) · [painted_identity.js](../src/painted_identity.js) · [painted_two_body.js](../src/painted_two_body.js) · [paper_hand.js](../src/paper_hand.js)

**rendering**  [field_intent.js](../src/rendering/field_intent.js) · [field_look.js](../src/rendering/field_look.js) · [field_motion.js](../src/rendering/field_motion.js) · [field_painter.js](../src/rendering/field_painter.js) · [field_strips.js](../src/rendering/field_strips.js)

## Scenery and rendering

[Guide](artwork/field.md) · [Check](../qa/rules/gameplay.test.cjs) · [Motion](../qa/journey/field-motion.cjs) · New code in `rendering/`

**Root**  [artarchitecture.js](../src/artarchitecture.js) · [artcartography.js](../src/artcartography.js) · [artcreaturefacings.js](../src/artcreaturefacings.js) · [artcreaturemotion.js](../src/artcreaturemotion.js) · [artdata.js](../src/artdata.js) · [artdojo.js](../src/artdojo.js) · [artdungeon.js](../src/artdungeon.js) · [artestates.js](../src/artestates.js) · [artfarmplants.js](../src/artfarmplants.js) · [artillustratedcreatures.js](../src/artillustratedcreatures.js) · [artlandmarks.js](../src/artlandmarks.js) · [artlandscape.js](../src/artlandscape.js) · [artmonsterfamilies.js](../src/artmonsterfamilies.js) · [artvenues.js](../src/artvenues.js) · [artwilderness.js](../src/artwilderness.js) · [artwildernessmotion.js](../src/artwildernessmotion.js) · [artworld.js](../src/artworld.js) · [scene_a.js](../src/scene_a.js) · [scene_b.js](../src/scene_b.js) · [scene_crash_route.js](../src/scene_crash_route.js) · [scene_landscape.js](../src/scene_landscape.js)

**rendering**  [building_cache.js](../src/rendering/building_cache.js) · [building_view.js](../src/rendering/building_view.js) · [effects.js](../src/rendering/effects.js) · [farm_art.js](../src/rendering/farm_art.js) · [field_captions.js](../src/rendering/field_captions.js) · [field_projection.js](../src/rendering/field_projection.js) · [illustrated_creature_view.js](../src/rendering/illustrated_creature_view.js) · [land_legend_art.js](../src/rendering/land_legend_art.js) · [landscape.js](../src/rendering/landscape.js) · [native_creature_view.js](../src/rendering/native_creature_view.js) · [northern_biomes.js](../src/rendering/northern_biomes.js) · [projected_terrain.js](../src/rendering/projected_terrain.js) · [river_surface.js](../src/rendering/river_surface.js) · [terrain_edges.js](../src/rendering/terrain_edges.js)
