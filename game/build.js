const fs = require('fs'); const DIST = process.env.BW_DIST || 'dist', r = f => fs.readFileSync(f === 'artdata.js' && process.env.BW_ART_JS ? process.env.BW_ART_JS : f === 'artworld.js' && process.env.BW_WORLD_ART_JS ? process.env.BW_WORLD_ART_JS : 'src/' + f, 'utf8');
const js = [
  'world_calendar.js', 'world_weather.js', 'world_transitions.js', 'world_transaction.js', 'criminal_law.js', 'pilgrimage_state.js', 'calendar_screen.js',
  'farm_seasons.js', 'wildlife_seasons.js', 'wilderness_species.js', 'wilderness_population.js', 'wilderness_groups.js', 'rural_careers.js', 'wild_forage.js', 'mushroom_effects.js', 'mushroom_view.js', 'kell_archive.js', 'career_contracts.js', 'regional_markets.js', 'fishing_seasons.js', 'fishing_ice.js', 'fishing_encounter_data.js', 'fishing_encounters.js', 'fishing_supply.js', 'progression.js', 'advancement_rewards.js', 'advancement_orders.js', 'character_levels.js', 'techniques.js', 'creature_attacks.js', 'live_combat.js', 'combat_controller.js', 'battle_rules.js', 'slice_trials.js', 'creature_loot.js', 'equipment_rules.js', 'equipment_view.js', 'equipment_screen.js', 'menu_frame.js', 'menu_registry.js', 'menu_inventory.js', 'menu_components.js', 'menu_navigation.js', 'menu_shell.js', 'menu_input.js', 'menu_trade.js', 'menu_market.js', 'menu_bank.js', 'menu_shop.js', 'menu_shop_host.js', 'menu_farm.js', 'menu_profession.js', 'menu_market_host.js', 'menu_services.js', 'menu_housing.js', 'menu_dialogue.js', 'menu_guidance.js', 'menu_travel.js', 'menu_estate_storage.js', 'menu_places_host.js', 'menu_bag.js', 'menu_ledger.js', 'menu_character.js', 'menu_journal.js', 'menu_player_host.js', 'menu_session_views.js', 'menu_session_forms.js', 'menu_session.js', 'menu_session_host.js', 'menu_manifest.js', 'menu_bounty.js', 'inventory_presentation.js', 'horse_catalog.js', 'mounts.js', 'artmount.js', 'artvenues.js', 'artcharacterposes.js', 'character_poses.js', 'mount_view.js', 'attachment_fit.js', 'deletion_rules.js', 'sneaking.js', 'backstab.js', 'skill_crafting.js', 'taming_catalog.js', 'outdoor_ecology.js', 'forage_buyers.js', 'fishing_habitats.js', 'fishing_tackle.js', 'fishing_catalog.js', 'fishing_panels.js', 'fishing_rewards.js', 'fishing_records.js', 'fishing_cast.js', 'fishing_view.js', 'farm.js', 'estates.js', 'artestates.js', 'farm_tasks.js', 'world.js', 'practice_bank_data.js', 'practice_bank.js', 'town_dialogue.js', 'quests.js', 'town_quests.js', 'town_work_scene.js', 'dojo.js', 'pilgrimage_competition.js', 'pilgrimage_competition_fight.js', 'pilgrimage_competition_grounds.js', 'pilgrimage_campaign_text.js', 'pilgrimage_campaign_scenes.js', 'pilgrimage_performance.js', 'pilgrimage_cinema.js', 'pilgrimage_stage.js', 'pilgrimage_campaign_lessons.js', 'pilgrimage_campaign_towns.js', 'pilgrimage_campaign.js', 'pilgrimage_play.js', 'engine.js', 'learning_drills.js', 'learning.js', 'sql_mastery.js', 'profession_curriculum.js', 'learning_history.js', 'profession_learning.js', 'profession_work.js', 'development_presentation.js', 'sql_presentation.js', 'advanced_sql.js', 'query_feedback.js', 'sql_assist.js', 'first_day.js', 'task_tracking.js', 'reid_lessons.js', 'prologue.js', 'companion.js', 'ilva_story.js', 'ilva_text.js', 'sqled.js', 'effects.js', 'watershed_atlas.js', 'hydrology.js', 'seasonal_surface.js', 'world_atlas.js', 'world_route_atlas.js', 'world_routes.js', 'geography.js', 'mountain_terrain.js', 'cave_sites.js', 'pilgrimage_town_plan.js', 'regional_town_plans.js', 'regional_walks.js', 'regional_save.js', 'regional_building_forms.js', 'tallyport_plan.js', 'cartography.js', 'water_depth.js', 'landmark_footprints.js', 'dungeon_surface_entrances.js', 'interiors.js', 'furnishing_geometry.js', 'navigation.js', 'world_progress.js', 'legacy_fishing_water.js', 'world_expansion_fishing.js', 'world_expansion_save.js', 'buildings.js', 'measured_floor.js', 'building_cache.js', 'building_view.js', 'dungeon_layouts.js', 'dungeon_plans_marsh.js', 'dungeon_plans_forge.js', 'dungeon_plans_halls.js', 'dungeon_expeditions.js', 'dungeon_diagonal_plans.js', 'dungeon_diagonal.js', 'creature_combat_profiles.js', 'pilgrimage_expeditions_content.js', 'pilgrimage_finding_view.js', 'dungeons.js', 'pilgrimage_expeditions.js', 'dungeon_progress.js', 'hunt_charts.js', 'dungeon_play.js', 'artdungeon.js', 'artcreaturefacings.js', 'artmonsterfamilies.js', 'creature_gaits.js', 'creature_motion.js', 'artdata.js', 'artdojo.js', 'artbody.js', 'artpainted.js', 'artpaintedtwo.js', 'arthumanactions.js', 'arthumanfishing.js', 'artpaintedshoulders.js', 'artwornfits.js', 'artbodymaterials.js', 'artpaintedcuts.js', 'artactionfinishes.js', 'painted_two_body.js', 'artpaintedgear.js', 'artreviewedarmory.js', 'artpaperhand.js', 'artfittedheadwear.js', 'artfittedhair.js', 'artfittedidentities.js', 'human_gaits.js', 'painted_gaits.js', 'artkit.js', 'artworld.js', 'artlandscape.js', 'artlandmarks.js', 'artwilderness.js', 'wilderness_camps.js', 'artarchitecture.js', 'artcartography.js', 'character_profiles.js', 'npc_appearance.js', 'movement.js', 'water_locomotion.js', 'interaction_rules.js', 'actor_rig.js', 'painted_character_view.js', 'painted_cape.js', 'painted_identity.js', 'paper_hand.js', 'painted_gear.js', 'character_data.js', 'character_bank.js', 'character_sources.js', 'character_roster.js', 'character_identity.js', 'character_armed.js', 'character_portrait.js', 'character_field.js', 'terrain_edges.js', 'landscape.js', 'northern_biomes.js', 'seasonal_environment.js', 'service_places.js', 'adventurers.js', 'personal_boats.js', 'boat_charters.js', 'boat_routes.js', 'fishing_schools.js', 'river_surface.js', 'market_drawbridge.js', 'scene_a.js', 'scene_dungeon.js', 'scene_dungeon_diagonal.js', 'scene_world.js', 'scene_routes.js', 'scene_estates.js', 'scene_household_diagonal.js', 'scene_towns.js', 'scene_kell.js', 'scene_pilgrimage_depths.js', 'scene_regional_towns.js', 'scene_regional_forms.js', 'scene_regional_interiors.js', 'scene_regional_grade.js', 'scene_tallyport_layout.js', 'scene_tallyport_architecture.js', 'scene_tallyport_view.js', 'scene_tallyport_harbour.js', 'scene_regional_diagonal.js', 'scene_roof_weather.js', 'scene_environment.js', 'scene_town_windows.js', 'scene_cartography.js', 'scene_venues.js', 'scene_living.js', 'blackwake_plan.js', 'town_watch.js', 'scene_blackwake.js', 'scene_town_watch.js', 'scene_red_widow.js', 'scene_traveler_boats.js', 'scene_adventurers.js', 'scene_landscape.js', 'scene_services.js', 'scene_controls.js', 'scene_personal_boats.js', 'scene_water_locomotion.js', 'scene_ship.js', 'scene_pilgrimage_towns.js', 'scene_pilgrimage_stadium.js', 'scene_pilgrimage.js', 'scene_combat.js', 'scene_seasonal_surface.js', 'scene_caves.js', 'scene_wilderness_sites.js', 'scene_wilderness.js', 'scene_b.js', 'poker.js', 'capital_poker.js', 'casino.js', 'menu_roulette_wheel.js', 'menu_activity_dojo.js', 'menu_activity_dungeon.js', 'menu_activity_boats.js', 'menu_activity_fishing.js', 'menu_sql_workbench.js', 'menu_activity_games.js', 'menu_activity_loot.js', 'menu_activity_combat.js', 'menu_activity_host.js', 'exam_mb800.js', 'exam_mb820.js', 'exam_mastery.js', 'audio.js', 'world_services.js', 'cartography_screen.js', 'taming_habitats.js', 'artfarmplants.js', 'farm_art.js', 'farm_field.js', 'taming_view.js', 'field_journal.js', 'field_travelers.js', 'profession_inventory.js', 'profession_menu_navigation.js', 'profession_kit_view.js', 'profession_merchant_view.js', 'field_kits.js', 'dock_cat_practice.js', 'land_legend_art.js', 'workshop_kits.js', 'workshop_kit_panel.js', 'field_guide_view.js', 'field_guide_art.js', 'farm_screen.js', 'character_worlds.js', 'progression_reset.js', 'progression_snapshots.js', 'practice_scenarios.js', 'practice_answers.js', 'item_mass.js', 'boat_cargo.js', 'carry_load.js', 'game.js'].map(r).join('\n');
if (/<\/script/i.test(js)) throw new Error('script close in js');
const creatureArt = ['artcreaturemotion.js','artwildernessmotion.js','native_creature_view.js','artillustratedcreatures.js','illustrated_creature_view.js'].map(r).join('\n');
if (/<\/script/i.test(creatureArt)) throw new Error('script close in creature art');
const runtime = ['practice_boot.js', 'offline.js', 'housing_furnishings.js'].map(r).join('\n') + '\n' + creatureArt + '\n' + js;
const { execFileSync } = require('node:child_process'), { createHash } = require('node:crypto');
const path = require('node:path');
const hash = data => createHash('sha256').update(data).digest('hex');
const inline = process.env.BW_INLINE === '1';
const bundle = 'vendor/game-' + hash(runtime) + '.js';
const script = inline ? '<script>\n' + runtime + '\n</script>' : '<script defer src="' + bundle + '"></script>';
const raw = r('shell.html').replace('/*CSS*/', () => r('style.css') + '\n' + r('fishing.css') + '\n' + r('profession_menus.css') + '\n' + r('menu_components.css') + '\n' + r('menu_inventory.css') + '\n' + r('menu_roulette.css')).replace('<!--GAME-->', () => script);
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name, 'en')).flatMap(e => {
    const file = dir + '/' + e.name;
    return e.isDirectory() ? walk(file) : [file];
  });
}
// Keep the historical source banks for regression comparison only. Neither the
// downloadable package nor the served game can select one of their images.
const {characterAsset}=require('./character-package.cjs');
const publishedArt = walk('art').filter(characterAsset);

const {isRetiredArt} = require('./retired-art');
const retiredArt = publishedArt.filter(isRetiredArt);
if (retiredArt.length) throw new Error('Superseded game artwork in build: '+retiredArt.join(', '));
const inputs = ['src/manifest.webmanifest', 'src/service-worker.js', ...publishedArt, ...walk('vendor'), require.resolve('sql.js/dist/sql-asm.js')];
const version = hash(raw + inputs.map(f => f.replaceAll('\\', '/').split('/node_modules/').pop() + ':' + hash(fs.readFileSync(f))).join('\n'));
const html = raw.replace('/*RELEASE*/', version);
fs.mkdirSync(DIST, { recursive: true });
fs.copyFileSync('src/manifest.webmanifest', DIST + '/manifest.webmanifest');
fs.writeFileSync(DIST + '/index.html', html);
console.log('built', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB HTML');
const commit = process.env.GITHUB_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { cwd: __dirname, encoding: 'utf8' }).trim();
if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Expected a full git commit for release metadata');
fs.writeFileSync(DIST + '/release.json', JSON.stringify({ commit, htmlSha256: createHash('sha256').update(html).digest('hex') }, null, 2) + '\n');
const outputArt = path.join(DIST, 'art');
if (fs.existsSync(outputArt)) {
  const current = new Set(publishedArt);
  for (const file of walk(outputArt)) {
    const url = path.relative(DIST, file).split(path.sep).join('/');
    if (!current.has(url)) fs.unlinkSync(file);
  }
}
fs.cpSync('art', outputArt, { recursive: true, filter: name=>characterAsset(name.split(path.sep).join('/')) });
console.log('copied art/ to ' + DIST + '/art');
fs.cpSync('vendor', DIST + '/vendor', { recursive: true });
for (const name of fs.readdirSync(path.join(DIST, 'vendor'))) {
  if (/^game-[a-f0-9]{64}\.js$/.test(name) && (inline || 'vendor/' + name !== bundle)) fs.unlinkSync(path.join(DIST, 'vendor', name));
}
if (!inline) fs.writeFileSync(path.join(DIST, bundle), runtime);
fs.copyFileSync(require.resolve('sql.js/dist/sql-asm.js'), DIST + '/vendor/sql-asm.js');
fs.copyFileSync(path.join(path.dirname(require.resolve('sql.js/dist/sql-asm.js')), '../LICENSE'), DIST + '/vendor/SQL-LICENSE');
fs.copyFileSync('src/service-worker.js', DIST + '/service-worker.js');
const files = ['index.html', 'manifest.webmanifest', ...publishedArt, ...walk('vendor'), 'vendor/sql-asm.js', 'vendor/SQL-LICENSE', ...(inline ? [] : [bundle])]
  .map(url => { const data=fs.readFileSync(DIST + '/' + url); return {url, bytes:data.length, sha256:hash(data)}; });
fs.writeFileSync(DIST + '/offline-manifest.json', JSON.stringify({version, bytes:files.reduce((n,f)=>n+f.bytes,0), files}) + '\n');
console.log('Offline copy: ' + files.length + ' files, ' + (files.reduce((n,f)=>n+f.bytes,0)/1e6).toFixed(1) + ' MB');
