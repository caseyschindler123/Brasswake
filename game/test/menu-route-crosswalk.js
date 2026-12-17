'use strict';

const rolloutHistorical = require('./menu-route-rollout-crosswalk');

// Source crosswalk for the case and actor keys whose plan names are not
// registry IDs. A declaration is not proof that the player can reach it.
const command = (pageId, actionId, options = {}) => ({pageId, actionId, command: actionId, ...options});
const page = (pageId, options = {}) => ({kind: 'page', pageId, ...options});
const scene = (gesture, outcome) => ({kind: 'scene', gesture, outcome});

const journal = page('journal', {entryPoint: 'journal'});
const journalActive = page('journal.active', {entryPoint: 'hud.trackedTask'});
const dungeonMap = page('dungeon.map', {entryPoint: 'dungeon.minimap',
  commands: [command('dungeon.map', 'dungeon.mapReturn')]});
const dungeonSurfaceExit = scene('dungeon.leaveStairs', 'return to the saved surface entry and clear the dungeon run');
const dungeonMove = scene('dungeon.walk', 'position changed on the same floor');
const dungeonTransition = scene('dungeon.crossStairs', 'arrived on the selected floor');
const dojoControls = page('dojo.controls', {entryPoint: 'dojo',
  commands: [command('dojo.controls', 'dojo.readLessons')]});
const fishingKit = page('bag.kit', {entryPoint: 'bag.kit',
  commands: [command('bag.items', 'bag.openKit', {targetId: 'fishing'})]});

const historical = {
  M001: {source: 'menu_session.js: registered session routes',
    ...page('start.world', {fixture: 'roster.empty'})},
  M002: {source: 'menu_session.js: registered session routes',
    ...page('start.world', {fixture: 'roster.populated'})},
  M003: {source: 'menu_session.js: registered session routes',
    ...page('start.character', {entryPoint: 'start.new'})},
  M004: {source: 'menu_session.js: registered session routes',
    ...page('start.appearance', {entryPoint: 'start.appearance'})},
  M005: {source: 'menu_session.js: registered session routes',
    ...page('start.delete', {entryPoint: 'start.deleteCharacter'})},
  M006: {source: 'menu_session.js: registered session routes',
    ...page('start.delete.warning', {fixture: 'delete.character'})},
  M007: {source: 'menu_session.js: registered session routes',
    ...page('start.delete.warning', {fixture: 'delete.world'})},
  M008: {source: 'menu_session.js: registered session routes',
    ...page('start.delete.verify', {entryPoint: 'start.deleteVerify'})},
  M022: {
    source: 'scene_controls.js:initSceneControls; browser/joystick.js',
    variants: {
      walk: scene('world.joystick', 'walk or run, then stop on release'),
      keyboard: scene('world.directionKeys', 'move with the direction keys and stop on key release'),
      pinch: scene('world.pinch', 'zoom without contact or movement'),
      trackpad: scene('world.modifiedWheel', 'zoom around the pointer without moving the actor'),
      contact: scene('world.contact', 'only a reachable target activates'),
      cancel: scene('world.cancelInput', 'clear held input on cancellation or focus loss'),
    },
  },
  M023: {source: 'game.js:trackedtask; menu_journal.js:records', ...journalActive},
  M024: {source: 'game.js:SH.journal; menu_player_host.js:openJournal', ...journal},
  M026: {source: 'game.js:inspectMapLandmark; menu_travel.js:map.location',
    ...page('map.location', {entryPoint: 'map-location'})},
  M030: {source: 'game.js:inspectMapLandmark roadsign; menu_travel.js:map.location',
    ...page('map.location', {entryPoint: 'roadsign'})},
  M036: {source: 'menu_character.js: Character skills from the HUD',
    ...page('character', {entryPoint: 'hud.character', section: 'skills'})},
  M041: {source: 'menu_character.js: Character Techniques section',
    ...page('character', {entryPoint: 'hud.character', section: 'techniques'})},
  M046: {source: 'menu_bag.js: fixed kits and separate worn gear and item groups',
    ...page('bag.items', {entryPoint: 'hud.bag', section: null})},
  M052: {source: 'game.js:registeredBagFinds named collection',
    ...page('bag.finds', {entryPoint: 'bag.namedRares', callerPageId: 'bag.items', params: {collection: 'named'},
      commands: [command('bag.items', 'bag.inspect')]})},
  M053: {source: 'game.js:registeredBagFinds inspect command',
    ...page('bag.finds.entry', {entryPoint: 'bag.finds.inspect', callerPageId: 'bag.finds', params: {collection: 'named'},
      commands: [command('bag.finds', 'bag.finds.inspect')]})},
  M054: {source: 'game.js:registeredBagFinds dungeon collection',
    ...page('bag.finds', {entryPoint: 'bag.dungeonFinds', callerPageId: 'bag.items', params: {collection: 'dungeon'},
      commands: [command('bag.items', 'bag.inspect')]})},
  M058: {source: 'game.js:registeredKitGuide and kit.guide',
    ...page('bag.guides', {entryPoint: 'bag.readGuide', callerPageId: 'bag.kit',
      commands: [command('bag.kit', 'bag.readGuide')]})},
  M081: {source: 'game.js:SH.dojo; menu_activity_dojo.js:dojo.controls', ...dojoControls},
  M082: {source: 'game.js:placesPrimaryServices and presentDojoMaster', ...page('dojo.training', {entryPoint: 'master'})},
  M083: {source: 'game.js:dojo.openRank and openRankedOffer',
    ...page('dojo.rank', {entryPoint: 'dojo.openRank', callerPageId: 'dojo.training',
      commands: [command('dojo.training', 'dojo.openRank'), command('dojo.rank', 'dojo.beginRanked')]})},
  M084: {source: 'game.js:presentDojoStudent and presentOdalys', ...page('ledger.lessons.specialist', {entryPoint: 'student'})},
  M085: {source: 'game.js:openDojoAdvancement and dojoAdvancementFacts',
    ...page('dojo.advancement', {entryPoint: 'dojo.advancement', callerPageId: 'dojo.training',
      commands: [command('dojo.training', 'dojo.advancement')]})},
  M104: {source: 'dungeon_play.js:floor and moved', ...dungeonMove},
  M105: {source: 'menu_activity_dungeon.js:readMap', ...dungeonMap},
  M106: {source: 'd2798d41 and current dungeon_play.js: travel to an outward stair and exit', ...dungeonSurfaceExit},
  M107: {source: 'game.js:openEquipmentFeature; menu_market.js:SHOP',
    ...page('shop.stallkeeper', {section: 'buy', entryPoint: 'stallkeep'})},
  M108: {source: 'menu_market.js:details; menu_market_host.js:openDetails',
    ...page('market.details', {entryPoint: 'market-details', callerPageId: 'shop.stallkeeper', commands: [command('shop.stallkeeper', 'details')]})},
  M109: {source: 'menu_market.js:SHOP and common',
    ...page('shop.stallkeeper', {section: 'sell', commands: [command('shop.stallkeeper', 'toggle')]})},
  M110: {source: 'menu_market.js:submit; menu_trade.js:submit',
    ...page('shop.stallkeeper', {section: 'sell', commands: [command('shop.stallkeeper', 'submit')]})},
  M135: {
    source: 'game.js:openBoatHold; menu_activity_boats.js:cargo pages',
    variants: {
      docked: page('boats.cargo', {section: 'hold', entryPoint: 'boathold'}),
      aboard: page('boats.hold', {entryPoint: 'boathold'}),
    },
  },
  M136: {source: 'menu_activity_boats.js:cargoInspect; game.js:boats.cargoCommit',
    ...page('boats.cargo.item', {entryPoint: 'boats.cargoInspect', callerPageId: 'boats.cargo', commands: [
      command('boats.cargo', 'boats.cargoInspect'), command('boats.cargo.item', 'boats.cargoCommit')]})},
  M137: {source: 'game.js:presentFishingPractice', ...page('fishing.practice', {entryPoint: 'fish', commands: [command('fishing.practice', 'fishing.practiceCast')]})},
  M138: {source: 'menu_bag.js:bag.kit and Catches compartment; profession_inventory.js:carriedCatch',
    ...fishingKit, state: 'empty'},
  M139: {source: 'menu_bag.js:bag.kit; profession_inventory.js:fishing compartments',
    ...fishingKit, commands: [...fishingKit.commands, command('bag.kit', 'bag.inspect')]},
  M141: {source: 'game.js:openFishingCounter; menu_activity_fishing.js:fishing.counter',
    ...page('fishing.counter', {entryPoint: 'fishcounteroffer', section: 'catch',
      commands: [command('fishing.counter', 'fishing.reviewCatch')]})},
  M142: {source: 'game.js:inspectFishingWater; menu_activity_fishing.js:fishing.water',
    ...page('fishing.water', {entryPoint: 'fishing.inspectWater'})},
  M146: {source: 'menu_activity_fishing.js:readCast; game.js:fishing result workspace',
    ...page('fishing.cast', {entryPoint: 'fishing.cast', state: 'result'})},
  M147: {source: 'menu_market.js: Farmers’ Market root with funds closed',
    ...page('market', {entryPoint: 'farmmarket'})},
  M148: {source: 'menu_market.js: household funds child and Back',
    ...page('market.services.funds', {entryPoint: 'market-funds', callerPageId: 'market',
      commands: [command('market', 'funds')]})},
  M186: {source: 'game.js:SH.casino', ...page('games.directory', {entryPoint: 'casino', commands: [command('games.directory', 'games.directoryPoker')]})},
  M199: {source: 'menu_session.js: registered session routes',
    ...page('settings', {entryPoint: 'hud.settings'})},
  M200: {source: 'menu_session.js: registered session routes',
    ...page('settings.offline')},
  M201: {source: 'menu_session.js: registered session routes',
    ...page('settings.saves.backup', {entryPoint: 'settings.backup'})},
  M202: {source: 'menu_session.js: registered session routes',
    ...page('settings.saves.code', {entryPoint: 'settings.saveCode'})},
  M203: {source: 'menu_session.js: registered session routes',
    ...page('settings.saves.import', {entryPoint: 'settings.load'})},
  M204: {source: 'menu_session.js: registered session routes',
    ...page('settings.saves.conflict', {entryPoint: 'settings.conflict'})},
  M205: {source: 'menu_session.js: registered session routes',
    ...page('settings.saves.recovery', {entryPoint: 'start.recovery'})},
  M206: {source: 'menu_session.js: registered session routes',
    ...page('dev.practice', {entryPoint: 'dev.start'})},
  M207: {source: 'menu_session.js: registered session routes',
    ...page('dev.practice.options', {entryPoint: 'dev.options'})},
  P02: {source: 'menu_bag.js:bag.items and its fixed kit group',
    ...page('bag.items', {section: null, entryPoint: 'bag.kits'})},
  P05: {
    source: 'd2798d41 physical stairs and modal input protection; current dungeon.map and scene input guards',
    variants: {
      floor: dungeonMove,
      overlay: dungeonMap,
      transition: dungeonTransition,
      protectedExit: {...dungeonMap, exitProtection: true},
    },
  },
  ...rolloutHistorical,
};

const actors = {
  farmplant: {source: 'game.js:SH.farmplant and shop.harvest; menu_shop.js:createWorkspaceHost',
    ...page('field.harvest', {entryPoint: 'farmplant'})},
  fieldcat: {source: 'game.js:reidCat; menu_farm.js:field.lesson',
    ...page('field.lesson', {entryPoint: 'fieldcat'})},
  estateinterior: {
    source: 'game.js:SH.estateinterior and homeSheet',
    variants: {
      manage: page('estate.manage', {entryPoint: 'manage-home'}),
      stairs: scene('estate.changeFloor', 'arrive on the adjacent floor or leave at ground level'),
    },
  },
  landmark: {source: 'game.js:inspectMapLandmark Marigold; menu_travel.js:map.location',
    ...page('map.location', {entryPoint: 'landmark'})},
  poi: {source: 'game.js:inspectRuralLandmark and inspectMapLandmark',
    ...page('map.location', {entryPoint: 'poi'})},
  shipcargo: {source: 'game.js:boatCargo', ...page('boats.shipCrate', {entryPoint: 'shipcargo'})},
  fish: {source: 'game.js:placesPrimaryServices and presentFishingPractice', ...page('fishing.practice', {entryPoint: 'fish'})},
  board: {source: 'game.js:SH.board and registeredLedgerBoard', ...page('ledger.lessons.drillList', {entryPoint: 'board'})},
  ltable: {
    source: 'dungeon_play.js:table',
    variants: {
      claim: scene('dungeon.claimTravelNote', 'the claim is saved after the keeper is defeated'),
      guarded: page('dungeon.interaction', {entryPoint: 'ltable'}),
    },
  },
  page: {source: 'game.js:SH.page and registeredJournalRecords',
    ...page('journal.detail', {entryPoint: 'page', params: {sourceSection: 'story'}})},
  journal: {source: 'game.js:SH.journal; menu_player_host.js:openJournal', ...journal},
  dojo: {source: 'game.js:SH.dojo and scene interaction doorway', variants: {
    controls: dojoControls,
    doorway: scene('dojo.walkThroughDoor', 'enter the hall by walking through its doorway'),
  }},
  traveler: {source: 'game.js:SH.traveler; menu_activity_dojo.js:dojo.dialogue', ...page('dojo.dialogue', {entryPoint: 'traveler'})},
  sorrel: {source: 'game.js:SH.sorrel; menu_activity_dojo.js:dojo.dialogue', ...page('dojo.dialogue', {entryPoint: 'sorrel'})},
  foe: {source: 'game.js:SH.foe; menu_activity_dojo.js:dojo.dialogue', ...page('dojo.dialogue', {entryPoint: 'foe'})},
  casino: {
    source: 'game.js:SH.casino; menu_activity_games.js:pages',
    variants: {
      directory: page('games.directory', {entryPoint: 'casino'}),
      blackjack: page('games.blackjack', {entryPoint: 'casino.blackjack', commands: [command('games.blackjack', 'games.blackjackBet')]}),
      roulette: page('games.wheel', {entryPoint: 'casino.roulette', commands: [command('games.wheel', 'games.wheelSpin')]}),
      pokerRules: page('games.poker.rules', {entryPoint: 'casino.poker.rules', commands: [command('games.poker.rules', 'games.pokerSit')]}),
    },
  },
  cache: {source: 'game.js:SH.cache, lockOffer and readSurfaceCache', variants: {
    locked: page('loot.lock', {entryPoint: 'cache', commands: [command('loot.lock', 'loot.unlock')]}),
    collected: page('loot.cache', {entryPoint: 'cache', state: 'collected'}),
    empty: scene('world.inspectEmptyCache', 'show the already collected message without another reward'),
  }},
  keeper: {source: 'game.js:SH.keeper and readCombatReadiness', variants: {
    firstDay: page('combat.readiness', {entryPoint: 'keeper', state: 'first-day'}),
    starterCellar: page('combat.readiness', {entryPoint: 'keeper', state: 'starter-cellar'}),
  }},
  stairs: {
    source: 'game.js:SH.stairs; dungeon_play.js:enter',
    variants: {
      enter: scene('dungeon.enterStairs', 'enter the default floor with no alternate arrival'),
      choices: page('dungeon.entrance', {entryPoint: 'stairs', commands: [command('dungeon.entrance', 'dungeon.enter')]}),
    },
  },
  mon: {
    source: 'game.js:SH.mon and START.monster; menu_activity_combat.js:pages',
    variants: {
      select: scene('combat.selectTarget', 'select a reachable creature before choosing a combat action'),
      tutorial: page('combat.readiness', {entryPoint: 'mon', state: 'dojo-lesson'}),
    },
  },
  dtravel: {
    source: 'dungeon_play.js:interact and travel',
    variants: {
      transition: dungeonTransition,
      exit: dungeonSurfaceExit,
    },
  },
  dlore: {source: 'dungeon_play.js:interact and readActivity', variants: {
    note: page('dungeon.interaction', {entryPoint: 'dlore'}),
    docket: page('dungeon.record', {entryPoint: 'dlore',
      commands: [command('dungeon.record', 'dungeon.submitRecord')]})
  }},
  stock: {source: 'game.js:SH.stock', ...scene('world.stockFeedback', 'show local creature feedback without opening a page')},
  node: {source: 'game.js:SH.node', ...scene('world.gatherNode', 'add one regional material, remove the node and save')},
};

function variants(record) {
  return Object.entries(record.variants ?? {default: record});
}

function auditDeclarations(registry, records) {
  const pages = new Map(registry.list().map(definition => [definition.id, definition]));
  const failures = [];
  for (const [name, record] of Object.entries(records)) {
    for (const [variant, expected] of variants(record)) {
      const key = variant === 'default' ? name : name + '.' + variant;
      if (expected.kind === 'gap') {
        failures.push(key + ': ' + expected.reason);
        continue;
      }
      if (expected.kind !== 'page') continue;
      const definition = pages.get(expected.pageId);
      if (!definition) {
        failures.push(key + ': missing page ' + expected.pageId);
        continue;
      }
      if (expected.section === null && definition.sections.length) {
        failures.push(key + ': expected a page without sections');
      } else if (expected.section && !definition.sections.some(section => section.id === expected.section)) {
        failures.push(key + ': missing section ' + expected.section);
      }
      if (expected.entryPoint && !definition.entryPoints.includes(expected.entryPoint)) {
        failures.push(key + ': missing entry point ' + expected.entryPoint);
      }
      if (expected.fixture && !definition.fixtures?.includes(expected.fixture)) {
        failures.push(key + ': missing fixture ' + expected.fixture);
      }
      if (expected.state && !definition.states.includes(expected.state)) {
        failures.push(key + ': missing state ' + expected.state);
      }
      for (const step of expected.commands ?? []) {
        if (!pages.get(step.pageId)?.actions.some(action => action.id === step.actionId && action.command === step.command)) {
          failures.push(key + ': missing command ' + step.pageId + '/' + step.command);
        }
      }
    }
  }
  return failures;
}

module.exports = {historical, actors, variants, auditDeclarations};
