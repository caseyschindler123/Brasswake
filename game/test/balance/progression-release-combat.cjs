'use strict';

const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {
  Levels, Progression, Rewards, random, invest, advancement, restore, elapsed, round, digest, runtimeFile
} = require('./progression-release-support.cjs');

const baseline = '1403f1828d5f14ad82438d8054791effbcf6ba45';
const baselineFiles = { 'previous-fencing': 'game/src/equipment_rules.js', 'previous-camps': 'game/src/wilderness_camps.js' };
const stageLevels = [2, 5, 10, 25, 40, 42, 45, 50, 55, 60, 65, 70];
const {cashOf} = require('./seasons-native-ledger.cjs');
const specs = {swords: 'warrior', fencing: 'thief', archery: 'warrior', magery: 'mage'};
const tactics = {swords: 'stand', fencing: 'stand', archery: 'kite', magery: 'kite'};
const time = {road: 120, hunt: 60, dungeon: 90, floor: 45, target: 15, dojo: 20, trial: 90, death: 180};
const gold = actor => actor.gold + actor.bank.gold;

function pinnedModule(file) {
  const container = {exports: {}};
  const body = execFileSync('git', ['show', baseline + ':' + file], {cwd: resolve(__dirname, '../../..'), encoding: 'utf8'});
  new Function('module', 'exports', body)(container, container.exports);
  return container.exports;
}

function loadFightRuntime(arm) {
  if (arm === 'previous-fencing') {
    const file = require.resolve('../../src/equipment_rules');
    const current = require(file);
    const prior = pinnedModule(baselineFiles[arm]);
    assert.equal(typeof prior.attack, 'function', 'No pinned fencing comparator');
    require.cache[file].exports = {...current, attack: input =>
      input.skillId === 'fencing' ? prior.attack(input) : current.attack(input)};
  }
  const Engine = require('./engine.cjs');
  const Catalog = require('./catalog.cjs');
  globalThis.DungeonDiagonal = require('../../src/dungeon_diagonal');
  globalThis.floorFurnitureReservation = (map, floor) => {
    assert(!floor && !map.estateRoom && !map.venueRoofs && !map.estates, 'Unsupported furnished combat map');
    return false;
  };
  globalThis.buildingFloorHit = (map, floor) => {
    assert(!floor && !map.estates, 'Unsupported furnished combat floor');
    return false;
  };
  return {Engine, Catalog};
}

function compareFormula(arm) {
  return baselineFiles[arm] ? {mode: arm, baseline, path: baselineFiles[arm]} : {mode: arm};
}

function campaigns(config, observe) {
  const {Engine, Catalog} = loadFightRuntime(config.arm);
  const Content = require('../../src/quests');
  const Dojo = require('../../src/dojo');
  const Dungeons = require('../../src/dungeons');
  const DungeonProgress = require('../../src/dungeon_progress');
  const Orders = require('../../src/advancement_orders');
  const Camps = config.arm === 'previous-camps' ? pinnedModule(baselineFiles[config.arm]) : require('../../src/wilderness_camps');
  const Equipment = require('../../src/equipment_rules');
  const LiveCombat = require('../../src/live_combat');
  const Trials = require('../../src/slice_trials');
  const Techniques = require('../../src/techniques');
  const gameSource = readFileSync(runtimeFile('game'), 'utf8');
  const teacher = /Q\.practiceScore\.some\(n=>n>=(\d+)\)/.exec(gameSource);
  assert(teacher, 'Teaching score rule changed. Recheck the modeled instructor visit.');
  const exchanges = Number(teacher[1]);
  const build = config.discipline;
  const firstMove = Techniques.catalog.find(move => move.source?.dojo === 1 && move.discipline === build);
  assert(firstMove, 'No first Circle technique for ' + build);
  const matched = config.marketPolicy === 'physical-stall';
  const trainedBow = build === 'archery' && config.startingWeapon === 'archery';
  const legalBowStart = !trainedBow && build === 'archery' && config.legalStart === true;
  const matchedTime = {returnTown: 120, trade: 12, loot: 8, ...config.matchedTime};
  const Markets = matched ? require('../../src/regional_markets') : null;

  function dungeonEntity(source, floor) {
    const species = Dungeons.species[source.species];
    assert(species, 'Missing dungeon species: ' + source.species);
    return {
      ...source, kind: source.kind === 'keeper' ? 'keeper' : 'mon', floor,
      inst: {dungeon: 1, tpl: species.tpl, art: species.art || species.id, role: source.role || species.role, elite: !!source.lieutenant}
    };
  }

  function region(r) {
    const dungeon = Dungeons.get(r);
    const pools = [];
    const missing = [];
    for (const [site, spec] of Object.entries(Camps.sites)) {
      if (Number(site[1]) !== r) continue;
      const {slots, missing: unavailable}=Catalog.ordinaryCampSlots(site,spec);
      const entities=slots.map(Catalog.liveCampOpponent);
      missing.push(...unavailable);
      if (entities.length) pools.push({kind: 'surface', site, entities});
    }
    for (const {f} of dungeon.floors) {
      const entries = Dungeons.build(r, f).entities;
      const entities = entries.filter(e => e.kind === 'dmon' && !e.tutorial && !e.lieutenant && !e.deepBoss)
        .map(entity => dungeonEntity(entity, f))
        .filter(entity => Dungeons.combatProfile(entity).hostile);
      if (entities.length) pools.push({kind: 'dungeon', site: 'floor:' + f, floor: f, entities});
    }
    assert(pools.length, 'No modeled hunts in region ' + r);
    const keeper = Dungeons.build(r, dungeon.storyFloor).entities.find(entity => entity.storyKeeper);
    assert(keeper, 'Missing region keeper ' + r);
    return {
      r, name: Content.REGIONS[r - 1].name, pools, missing,
      keeper: dungeonEntity(keeper, dungeon.storyFloor),
      ranked: {id: 'ranked-dojo:' + r, kind: 'master', r, name: Dojo.MASTERS[r - 1].name, rankedOpponent: true},
      examiner: Catalog.entity('examiner:' + r)
    };
  }

  const regions = Array.from({length: 8}, (_, index) => region(index + 1));
  const fieldManifest = regions.map(area => ({
    r: area.r, sites: area.pools.map(pool => [pool.site, pool.entities.length]), unavailableCatalogSlots: area.missing
  }));

  function run(seed) {
    const evidence = observe?.(seed);
    const rng = random(seed);
    const instructorRng = random(seed ^ 0xa01c9);
    const cooldownRng = random(seed ^ 0xc915);
    const gearRng = random(seed ^ 0xf12a8);
    const clock = {fight: 0, sql: 0, travel: 0, recovery: 0, respawnWait: 0, instruction: 0};
    if (matched) Object.assign(clock, {interruption: 0, commerce: 0, loot: 0});
    const market = matched ? require('./seasons-combat-market.cjs').combatMarket(Markets) : null;
    const checkedDrops = new Set();
    let queryCount = 0;
    const cooled = new Map();
    const estimatedKillXP = new Map();
    const records = [];
    const milestones = {};
    const signature = {id: firstMove.id, minRank: firstMove.requirement, exchangesToWin: exchanges, questions: 0, losses: 0};
    const counters = {starts: 0, wins: 0, deaths: 0, escapes: 0, timeouts: 0, lootSold: 0, shopSpend: 0, restSpend: 0, recoveredCoins: 0, advancementReceipts: 0, advancementLoot: 0};
    const bowAudit = config.traceBowShop ? {
      stockScans: 0, affordable: 0, priceBlocked: 0, levelBlocked: 0,
      noBowInStock: 0, lowestQuote: null, highestCashWithBowInStock: 0,
      largestPriceGap: 0, smallestPriceGap: null, rankedWins: 0, huntWinsWithCoins: 0, huntWinsWithoutCoins: 0
    } : null;
    const bowItemsSeen = new Set();
    counters.cappedXP = 0;
    const purchases = [];
    let world = {advancementOrders: Orders.fresh()};
    const slots = new Map(regions.flatMap(area => area.pools.flatMap(pool => pool.entities.map(entity => [entity.id, pool]))));
    let actor = Engine.makeCharacter({discipline: legalBowStart ? 'swords' : build,
      skill: build === 'fencing' ? 30 : 40, kit: 'bare',
      gold: config.startProfile ? 30 : 55, gearSeed: seed});
    Object.assign(actor, Levels.newProgression(specs[build], config.startingWeapon), {uid: 'study-' + build + '-' + seed, bank: {gold: config.funded ? 15000 : 0, items: []},
      region: 1, tut: 3, done: {c101: true, c102: true}, seen: {}});
    evidence?.open(actor);
    if (legalBowStart) actor.sk.archery = 0;
    else if (build === 'archery' && !trainedBow) {
      actor.sk.archery = actor.sk.swords;
      delete actor.sk.swords;
    }
    if (config.startProfile === 'zero') actor.sk = {[build]: 0};
    if (!config.startProfile) {
      const gifts = Engine.itemRuntime(actor, seed ^ 0x971a);
      equip(gifts.makeItem('uncommon', 1, 'weapon', build, {source: 'loot'}), gifts);
    }
    restore(actor);
    profile();

    function profile() {
      if (!matched) return;
      const p = Levels.view(actor);
      evidence?.profile(p.level, actor.sk[build] || 0, p.xp, p.unlockedCap);
    }
    function stamp() {
      const p = Levels.view(actor);
      assert(p.ok, p.code);
      return {level: p.level, skill: actor.sk[build] || 0, xp: p.xp, seconds: round(elapsed(clock)), purse: gold(actor), wins: counters.wins, receipts: counters.advancementReceipts};
    }
    function needsBow() {
      return legalBowStart && actor.inv.find(item => item.id === actor.eq.weapon)?.w !== 'archery';
    }
    function travel(seconds, category = 'travel') {
      clock[category] += seconds;
      evidence?.clock(elapsed(clock));
      if (category === 'travel') Orders.credit(world.advancementOrders, actor.uid, 'combat', seconds * 1000);
      actor.stamina = Math.min(Progression.maxStamina(actor), actor.stamina + seconds * LiveCombat.RULES.staminaRecovery);
    }
    const activeWorldTime = () => elapsed(clock) - clock.sql - (clock.interruption ?? 0) - (clock.commerce ?? 0);
    const horizonReached = () => config.maxHours && elapsed(clock) >= config.maxHours * 3600;
    function interruptions(queries) {
      if (!matched) return;
      const every = config.interruptEvery;
      const before = queryCount;
      queryCount += queries;
      if (!every || !queries) return;
      const pauses = n => Math.floor(Math.max(0, n - 1) / every);
      clock.interruption += (pauses(queryCount) - pauses(before)) * config.interruptSeconds;
      evidence?.clock(elapsed(clock));
    }
    function spend(price, category = 'operating-cost') {
      assert(gold(actor) >= price);
      if (actor.gold < price) {
        const transfer = price - actor.gold;
        actor.bank.gold -= transfer;
        actor.gold += transfer;
        evidence?.transfer('bank', 'purse', transfer);
      }
      actor.gold -= price;
      evidence?.gold(category, 'purse', -price);
    }
    function value(item) {
      const s = item?.stats || {};
      return 4 * ((s.dmg || 0) + (s.xp || 0)) + 3 * (s.def || 0)
        + 2 * ((s.precision || 0) + (s.vitality || 0)) + (s.warding || 0)
        + (s.embers || 0) + (s.focus || 0) + .5 * (s.learn || 0);
    }
    function equip(item, store, buy = false) {
      if (actor.inv.some(it => it.id === item.id)) return;
      if (item.trophy || item.advancement) {
        if (!buy && actor.inv.length < 60) actor.inv.push(item);
        return;
      }
      const allowed = item.slot !== 'weapon' || item.w === build;
      const minimum = Rewards.equipLevel(item, Equipment.materialOf(item));
      const worn = actor.inv.find(it => it.id === actor.eq[item.slot]);
      const firstBow = needsBow() && item.slot === 'weapon' && item.w === 'archery';
      if (!allowed || minimum > Levels.view(actor).level || !firstBow && value(item) <= value(worn) || actor.inv.length >= 60) {
        if (!buy) {
          if (matched) {
            if (actor.inv.length < 60) actor.inv.push(item);
            else evidence?.outcome('gear-left-for-bag-capacity', 1);
          } else if ((item.unique || minimum > Levels.view(actor).level) && actor.inv.length < 60) actor.inv.push(item);
          else if (!item.unique) sale(item, store);
        }
        return;
      }
      if (buy) {
        const price = store.price(item);
        if (gold(actor) < price + (firstBow ? 0 : 26 * actor.region)) return;
        spend(price, 'capital');
        if (firstBow) evidence?.outcome('first-bow-price-gold', price);
        evidence?.mark('gear-purchased');
        counters.shopSpend += price;
      }
      actor.inv.push(item);
      actor.eq[item.slot] = item.id;
      if (firstBow) {
        evidence?.mark('first-bow-equipped');
        evidence?.outcome(buy ? 'first-bow-purchased' : 'first-bow-earned', 1);
      }
      if (worn && !worn.unique && !matched) {
        actor.inv = actor.inv.filter(it => it !== worn);
        sale(worn, store);
      }
    }
    function sale(item, store) {
      const value = store.worth(item);
      actor.gold += value;
      evidence?.gold('sale', 'purse', value);
      counters.lootSold += value;
    }
    function townSupply(buyEquipment = false, alreadyInTown = false) {
      const held = matched ? actor.inv.filter(item => market.sellable(actor, item)) : [];
      const inspectBowStock = needsBow() && (!actor.stall || actor.stall.r !== actor.region ||
        actor.stall.n >= 6 || actor.stall.stock.some(item => item.w === 'archery' &&
          gold(actor) >= Engine.itemRuntime(actor, 0).price(item)));
      if (matched) {
        const needsHealing = actor.hp < Progression.maxHp(actor) && gold(actor) >= 3 * actor.region;
        const needsPotion = !needsBow() && actor.tonics < 3 && gold(actor) >= 10 * actor.region;
        if (!buyEquipment && !held.length && !needsHealing && !needsPotion && !inspectBowStock) return;
        if (!alreadyInTown) {
          travel(matchedTime.returnTown);
          hunt.previous = null;
        }
        travel(matchedTime.trade, 'commerce');
        evidence?.outcome('town-visits', 1);
      }
      const store = Engine.itemRuntime(actor, Math.floor(gearRng() * 0xffffffff));
      for (const item of held) {
        const value = market.sell(actor, item, store, Math.floor(activeWorldTime() * 1000));
        if (value === null) {
          evidence?.outcome('gear-buyer-denials', 1);
          continue;
        }
        evidence?.gold('sale', 'purse', value);
        evidence?.outcome('gear-sold-once', 1);
        counters.lootSold += value;
      }
      const buyStock = buyEquipment || inspectBowStock;
      const availableStock = buyStock ? store.stall() : actor.stall;
      if (bowAudit && needsBow()) {
        bowAudit.stockScans++;
        const bows = availableStock?.stock.filter(item => item.w === 'archery') ?? [];
        if (!bows.length) bowAudit.noBowInStock++;
        for (const item of bows) {
          const price = store.price(item), gap = price - gold(actor);
          const minimum = Rewards.equipLevel(item, Equipment.materialOf(item));
          bowItemsSeen.add(item.id);
          bowAudit.lowestQuote = Math.min(bowAudit.lowestQuote ?? price, price);
          bowAudit.highestCashWithBowInStock = Math.max(bowAudit.highestCashWithBowInStock, gold(actor));
          if (minimum > Levels.view(actor).level) bowAudit.levelBlocked++;
          else if (gap > 0) {
            bowAudit.priceBlocked++;
            bowAudit.largestPriceGap = Math.max(bowAudit.largestPriceGap, gap);
            bowAudit.smallestPriceGap = Math.min(bowAudit.smallestPriceGap ?? gap, gap);
          } else bowAudit.affordable++;
        }
      }
      if (buyStock) {
        const stall = availableStock;
        const stock = buyEquipment && !needsBow() ? stall.stock : stall.stock.filter(item => item.w === 'archery');
        for (const item of stock) equip(item, store, true);
        if (config.legalStart) stall.stock = stall.stock.filter(item => !actor.inv.some(held => held.id === item.id));
      }
      const healing = 3 * actor.region;
      if (actor.hp < Progression.maxHp(actor) && gold(actor) >= healing) {
        spend(healing);
        counters.restSpend += healing;
        actor.hp = Progression.maxHp(actor);
      }
      const draught = 10 * actor.region;
      while (!needsBow() && actor.tonics < 3 && gold(actor) >= draught) {
        spend(draught);
        counters.restSpend += draught;
        actor.tonics++;
      }
    }
    function allocate() {
      const priority = build === 'magery' ? [build, 'eval', 'meditation', 'resisting', 'healing', 'inscription']
        : [build, 'tactics', 'healing', 'anatomy', 'parrying', 'resisting'];
      const stats = build === 'magery' ? ['int', 'str', 'dex'] : ['str', 'dex', 'int'];
      if (config.startProfile === 'zero') {
        const earnable = Math.max(0, Levels.view(actor).skill.unspent - Levels.table[0].ordinarySkills);
        invest(actor, [[build, (actor.sk[build] || 0) + earnable]], stats);
      } else invest(actor, priority.map(id => [id]), stats);
    }
    function instructor() {
      if (needsBow()) return;
      if (!signature.offer) {
        signature.offer = stamp();
        travel(time.dojo);
      }
      if (!signature.learned) {
        let gained = 0, lost = 0;
        while (gained < exchanges && lost < exchanges) {
          clock.sql += config.querySeconds;
          evidence?.clock(elapsed(clock), true);
          interruptions(1);
          signature.questions++;
          if (instructorRng() >= config.wrongRate) gained++;
          else lost++;
        }
        if (gained !== exchanges) {
          signature.losses++;
          return;
        }
        assert(Techniques.teach(actor, 1).includes(firstMove.id), 'First technique teaching changed');
        signature.learned = stamp();
      }
      if (!signature.eligible && actor.sk[build] >= firstMove.requirement) signature.eligible = stamp();
      if (signature.eligible && !signature.equipped) {
        const result = Techniques.equip(actor, firstMove.id, 0, {weapon: actor.inv.find(it => it.id === actor.eq.weapon)?.w});
        if (result.ok) signature.equipped = stamp();
        else signature.lastEquipRefusal = result.reason;
      }
    }
    function advancementShop() {
      if (config.endLevel <= 50) return;
      const sheet = Levels.view(actor);
      let traveledToDojo = false;
      function visitDojo() {
        if (!matched || traveledToDojo) return;
        travel(matchedTime.returnTown);
        travel(time.dojo);
        hunt.previous = null;
        traveledToDojo = true;
      }
      if (sheet.atCap && sheet.unlockedCap < config.endLevel) {
        const before = evidence && cashOf(actor);
        const cap = advancement(actor, 'level', (sheet.unlockedCap - 45) / 5, undefined, true);
        if (cap) {
          visitDojo();
          if (before) evidence.expense(before, cashOf(actor), 'capital');
          evidence?.outcome(cap.price ? 'level-tomes-purchased' : 'level-tomes-used', 1);
          if (!matched) travel(time.dojo);
          purchases.push({...cap, seconds: round(elapsed(clock)), level: sheet.level});
        }
      }
      const updated = Levels.view(actor);
      const studied = updated.skill.scrollCaps[build] ?? 100;
      if (studied < updated.skill.levelCeiling) {
        const before = evidence && cashOf(actor);
        const scroll = advancement(actor, 'mastery', (studied - 95) / 5, build, updated.level >= config.endLevel);
        if (scroll) {
          visitDojo();
          if (before) evidence.expense(before, cashOf(actor), 'capital');
          purchases.push({...scroll, seconds: round(elapsed(clock)), level: updated.level});
        }
      }
      allocate();
      profile();
    }
    function restoreForPull() {
      if (actor.mana < Progression.maxMana(actor) / 2) {
        const recovery = Engine.recoverBetween(actor, {seed: Math.floor(rng() * 0xffffffff), querySeconds: config.querySeconds,
          wrongRate: config.wrongRate, elapsedStartSeconds: elapsed(clock)});
        clock.sql += recovery.sqlSeconds;
        clock.recovery += recovery.activeSeconds;
        evidence?.clock(elapsed(clock));
        interruptions(recovery.queries);
      }
      const deficit = (Progression.maxStamina(actor) - actor.stamina) / LiveCombat.RULES.staminaRecovery;
      if (deficit > 0) travel(deficit, 'recovery');
    }
    function fight(target, type) {
      restoreForPull();
      const fallback = needsBow();
      const watched = signature.equipped && !signature.used && type !== 'ranked';
      const oldState = actor;
      const staged = structuredClone(actor);
      const changes = new Map();
      if (config.bonuses !== 'gear') {
        for (const item of staged.inv.filter(it => Object.values(staged.eq).includes(it.id))) {
          changes.set(item.id, item.stats.learn);
          item.stats.learn = config.bonuses === 'max' && item.slot === 'weapon' ? 40 : 0;
        }
        staged.boost = staged.rest = config.bonuses === 'max' ? Number.MAX_SAFE_INTEGER : 0;
      }
      const pool = slots.get(target.id);
      const surface = pool?.kind === 'surface';
      const opposing = surface ? {...target, lifeKey: 'route:' + target.id, lifeGeneration: cooled.get(target.id)?.generation || 0} : target;
      const result = Engine.runBattle({
        seed: Math.floor(rng() * 0xffffffff), state: staged, entity: opposing, start: 'normal',
        tactics: needsBow() ? tactics.swords : tactics[build], heal: 'draught', healThreshold: .5,
        wrongRate: config.wrongRate, querySeconds: config.querySeconds,
        elapsedStartSeconds: elapsed(clock), foregroundStartSeconds: activeWorldTime(), world,
        technique: watched ? firstMove.id : undefined, trace: !!watched,
        keepDungeonProgress: true, requireBossAccess: type === 'examiner'
      });
      const priorReceipts = world.advancementOrders?.serial || 0;
      world = result.world;
      counters.advancementReceipts += (world.advancementOrders?.serial || 0) - priorReceipts;
      counters.cappedXP += result.cappedXP || 0;
      const start = elapsed(clock);
      clock.fight += result.activeSeconds;
      evidence?.clock(elapsed(clock), true, true);
      clock.sql += result.sqlSeconds;
      evidence?.clock(elapsed(clock), true);
      interruptions(result.queries);
      actor = result.state;
      if (matched && result.status === 'win' && type !== 'ranked') travel(matchedTime.loot, 'loot');
      if (evidence) {
        const change = actor.gold - oldState.gold;
        evidence.gold(change < 0 ? 'operating-cost' : 'repeatable', 'purse', change);
        evidence.outcome('combat-starts', 1);
        if (matched) {
          evidence.outcome('combat-coins', result.gold);
          evidence.outcome('combat-wins', Number(result.status === 'win'));
          evidence.outcome('combat-sql-attempts', result.queries);
        }
        evidence.outcome('combat-deaths', Number(result.status === 'death'));
        evidence.outcome('accepted-xp', actor.progression.xp - oldState.progression.xp);
        evidence.outcome('capped-xp', result.cappedXP || 0);
        evidence.outcome('advancement-receipts', (world.advancementOrders?.serial || 0) - priorReceipts);
      }
      if (config.bonuses !== 'gear') {
        for (const item of actor.inv.filter(it => changes.has(it.id))) {
          const value = changes.get(item.id);
          if (value === undefined) delete item.stats.learn;
          else item.stats.learn = value;
        }
        actor.rest = oldState.rest;
        actor.boost = oldState.boost;
      }
      if (watched) {
        const use = result.events?.find(event => event.action === firstMove.id && event.grade === 'correct' && event.damage > 0);
        const firstAttempt = result.events?.find(event => event.action === firstMove.id);
        if (firstAttempt) signature.attempted ??= {
          seconds: round(start + firstAttempt.activeSeconds + firstAttempt.sqlSeconds),
          level: Levels.view(oldState).level, target: target.name, modeledGrade: firstAttempt.grade
        };
        if (use) signature.used = {
          seconds: round(start + use.activeSeconds + use.sqlSeconds), level: Levels.view(oldState).level,
          skill: oldState.sk[build], damage: use.damage,
          target: target.name, battleStatus: result.status, modeledQuery: 'correct'
        };
      }
      counters.starts++;
      if (result.status === 'win') {
        if (bowAudit && fallback) {
          if (type === 'ranked') bowAudit.rankedWins++;
          if (type === 'hunt') bowAudit[result.gold ? 'huntWinsWithCoins' : 'huntWinsWithoutCoins']++;
        }
        if (surface) {
          const cooldown = pool.site.startsWith('L') ? 480 : 150 + 150 * cooldownRng();
          cooled.set(target.id, {until: activeWorldTime() + cooldown, generation: opposing.lifeGeneration + 1});
        }
        counters.wins++;
        counters.recoveredCoins += result.gold;
        const store = Engine.itemRuntime(actor, Math.floor(gearRng() * 0xffffffff));
        for (const item of result.loot.items || []) {
          if (matched) {
            assert(!checkedDrops.has(item.id), 'One combat drop appeared twice in the same campaign');
            checkedDrops.add(item.id);
            evidence?.outcome('combat-gear-dropped', 1);
          }
          if (item.advancement) {
            counters.advancementLoot++;
            if (item.advancement.kind === 'level') evidence?.outcome('level-tomes-earned', 1);
          }
          equip(item, store);
        }
        allocate();
        profile();
        const current = stamp();
        evidence?.levels(current.level);
        for (const level of stageLevels) if (current.level >= level) milestones[level] ??= current;
      } else if (result.status === 'death') {
        counters.deaths++;
        travel(time.death);
        actor.hp = Math.min(20, Progression.maxHp(actor));
        townSupply(false, true);
      } else if (result.status === 'escape') counters.escapes++;
      else if (result.status === 'timeout') counters.timeouts++;
      return result;
    }
    function available(pool, target) {
      if (pool.kind === 'surface') return (cooled.get(target.id)?.until || 0) <= activeWorldTime();
      const calendar = elapsed(clock);
      return DungeonProgress.alive(DungeonProgress.ensure(actor, target.r, 'day-' + Math.floor(calendar / 86400)), target, 1 + Math.round(calendar * 1000));
    }
    function killEstimate(level,danger) {
      const key=level+':'+danger;
      if(!estimatedKillXP.has(key)){
        const quote=Levels.apply(actor,{type:'award-xp',source:'kill',danger,stream:'campaign-estimate',sequence:1});
        assert(quote.ok,'An ordinary hunt should be eligible for an XP estimate');
        estimatedKillXP.set(key,quote.receipt.baseXp);
      }
      return estimatedKillXP.get(key);
    }
    function hunt(area, setbacks, turns) {
      const rank=actor.sk[needsBow() ? 'swords' : build] || 0,level=Levels.view(actor).level,maxHp=Progression.maxHp(actor);
      const candidates=area.pools.flatMap(pool=>pool.entities.filter(target=>available(pool,target)).map(target=>{
        const profile=Dungeons.combatProfile(target),combat=profile.combat;
        const skillGap=Math.max(0,(combat?.rank??profile.trainingDifficulty)-rank);
        const pressure=(combat?.high??9)/maxHp,body=(combat?.hp??55)/maxHp;
        const identity=combat?.key||target.id,prior=setbacks.get(identity)||0;
        const xp=killEstimate(level,profile.diff);
        // Favor repeatable earned rewards within current danger. Keep exposed
        // health, floor travel and experienced setbacks in the route choice.
        const score=xp**.85/(1+skillGap**2/50)/(1+pressure**2*10)/(1+.45*body)/
          (1+prior*prior)/(1+(pool.floor||0)*.25);
        return {target,pool,identity,score};
      })).sort((left,right)=>right.score-left.score);
      if (!candidates.length) {
        travel(30, 'respawnWait');
        return;
      }
      const casual = config.style === 'casual' && rng() < .25;
      const {pool} = candidates[casual ? Math.floor(rng() * Math.min(8, candidates.length)) : 0];
      if (pool.site !== hunt.previous) {
        travel(pool.kind === 'dungeon' ? time.dungeon + time.floor * pool.floor : time.hunt);
        hunt.previous = pool.site;
      }
      for (const {target,identity} of candidates.filter(row=>row.pool===pool).slice(0,8)) {
        if (horizonReached()) break;
        travel(time.target);
        if (!available(pool, target)) continue;
        const result = fight(target, 'hunt');
        turns.hunts++;
        const record = turns.quarry[target.name] ??= {starts: 0, wins: 0};
        record.starts++;
        if (result.status === 'win') record.wins++;
        if (result.status !== 'win') {
          setbacks.set(identity,1+(setbacks.get(identity)||0));
          hunt.previous = null;
          break;
        }
        if (actor.hp < Progression.maxHp(actor) * .55 && !actor.tonics) break;
      }
    }

    for (const area of regions) {
      if (horizonReached()) break;
      if (records.length) travel(time.road);
      actor.region = area.r;
      townSupply(true, true);
      const row = {region: area.r, name: area.name, arrival: stamp(), attempts: 0, losses: 0, hunts: 0, dojoAttempts: 0, keeperAttempts: 0, quarry: {}};
      records.push(row);
      const setbacks = new Map();
      const qualified = () => Engine.itemRuntime(actor, 0).bossAccess(area.examiner) === null;
      const coached = config.policy === 'coached';
      const dojoSkill=Trials.recommendedSkill(area.r,Trials.profile(area.r,'dojo'));
      const keeperSkill=Trials.recommendedSkill(area.r,Trials.profile(area.r,'keeper'));
      if (area.r === 1) instructor();
      for (let turn = 0; turn <= config.outings; turn++) {
        if (horizonReached()) break;
        if (qualified()) row.eligible ??= stamp();
        const dojoReady=!coached||actor.sk[build]>=dojoSkill;
        if (!actor.dj?.[area.r]?.ranked && dojoReady) {
          row.dojoAttempts++;
          travel(time.dojo);
          fight(area.ranked, 'ranked');
          if (actor.dj?.[area.r]?.ranked) {
            row.rankedWin = stamp();
            if (area.r === 1) Trials.sponsor(actor, 'hesper');
          }
          hunt.previous = null;
        }
        if (qualified()) row.eligible ??= stamp();
        if(coached&&!row.keeperWin&&actor.sk[build]>=keeperSkill){
          row.keeperAttempts++;
          travel(time.trial);
          if (fight(area.keeper, 'keeper').status === 'win') row.keeperWin = stamp();
          hunt.previous = null;
        }
        if (qualified() && !row.win && (!coached || row.rankedWin && row.keeperWin)) {
          townSupply();
          travel(time.trial);
          const before = stamp();
          row.attempt ??= before;
          row.attempts++;
          const result = fight(area.examiner, 'examiner');
          if (result.status === 'win') {
            row.winBeforeXp = before;
            row.win = stamp();
          } else row.losses++;
          hunt.previous = null;
        }
        if (row.win && row.rankedWin) break;
        if (turn === config.outings) break;
        hunt(area, setbacks, row);
        townSupply();
        if (!signature.equipped && (area.r === 1 || signature.learned)) instructor();
      }
      row.departure = stamp();
      if (!row.win || !row.rankedWin) break;
      if (area.r === 8 && !horizonReached()) {
        if (!matched) {
          const control = structuredClone(actor);
          restore(control);
          const repeat = Engine.runBattle({
            seed: seed ^ 0xee89, state: control, entity: area.examiner, start: 'normal', tactics: tactics[build],
            heal: 'draught', querySeconds: config.querySeconds, wrongRate: config.wrongRate,
            elapsedStartSeconds: elapsed(clock) + 1, requireBossAccess: true
          });
          row.preparedRematch = {status: repeat.status, queries: repeat.queries, xp: repeat.state.progression.xp - control.progression.xp};
        }
        for (let turn = 0; turn < config.endOutings && Levels.view(actor).level < config.endLevel && !horizonReached(); turn++) {
          advancementShop();
          const ready = world.advancementOrders.nextReceipt.combat <= world.advancementOrders.work.combat;
          if (config.endLevel > 50 && ready && turn % 2 === 0) {
            townSupply();
            travel(time.trial);
            row.lateRematches ??= {starts: 0, wins: 0};
            row.lateRematches.starts++;
            if (fight(area.examiner, 'examiner').status === 'win') row.lateRematches.wins++;
            hunt.previous = null;
          } else hunt(area, setbacks, row);
          townSupply();
        }
        if (!horizonReached()) advancementShop();
        row.finish = stamp();
      }
    }

    evidence?.clock(elapsed(clock));
    evidence?.close(actor);
    if (matched) {
      counters.marketGearSold = market.count();
      counters.gearLeftInBag = actor.inv.filter(item => market.sellable(actor, item)).length;
      counters.bagItems = actor.inv.length;
    }
    if (bowAudit) counters.bowAudit = {...bowAudit, distinctBows: bowItemsSeen.size};
    return {seed, regions: records, milestones, signature, purchases, counters, clock, final: stamp()};
  }
  return {
    policy: config, source: {
      combat: digest(runtimeFile('game')), combatEquipment: digest(runtimeFile('equipment_rules')),
      dungeons: digest(runtimeFile('dungeons')), surfaceSpawns: digest(runtimeFile('wilderness_camps')),
      characterLevels: digest(runtimeFile('character_levels')), rewardPolicy: digest(runtimeFile('advancement_rewards')),
      comparison: compareFormula(config.arm), modeledClockSeconds: time,
      notes: [
        'Combat, gear prices, defeat and XP settlement execute the current game callbacks. SQL grades are seeded.',
        'Single-target field movement and travel time are modeled. Hunts use live camp and dungeon identities, then weigh actual base XP, combat rank, hit pressure, health, floor travel and observed losses.',
        'Town supply costs follow the prior campaign scheduler. The starting checkpoint is after the 25-gold introduction and uncommon weapon.',
        'The first teaching bout uses the runtime score threshold and technique grant/equip rules with modeled grades and travel. A prepared Council rematch uses a disposable, replenished copy. Browser interaction and SQL teaching content are separate.',
        'Only tangible advancement loot from native qualified victories and priced dojo purchases unlock caps. The endgame models optional Council rematches and regular hunts; profession income is measured separately.'
      ]
    },
    fieldManifest, runs: Array.from({length: config.samples}, (_, i) => run(config.seed + i))
  };
}

module.exports = {campaigns};
