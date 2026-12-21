'use strict';

const assert = require('node:assert/strict');
const Farm = require('../../src/farm');
const Field = require('../../src/farm_field');
const Estates = require('../../src/estates');
const Orders = require('../../src/advancement_orders');
const {Levels, Progression, Rewards, random, invest, advancement, farmAward, restore, round, digest, runtimeFile} = require('./progression-release-support.cjs');
const {cashOf, farmGross} = require('./seasons-native-ledger.cjs');

const crops = Object.entries(Farm.crops);
const cottage = Estates.plan('1-cottage');
const plotCount = 4;
const yardOrder = ['0,0', '0,1', '1,0', '1,1'];
const time = {road: 120, plot: 15, patch: 20, buyer: 45, nursery: 20, toQuarry: 35, corpseRecovery: 180};
const trackedLevels = [2, 5, 10, 25, 40, 50, 55, 60, 65, 70];
const huntLevels = [1, 5, 10, 15, 21, 28, 34, 40];
const baseWallet = 30;

function professions(config, observe) {
  const isHybrid = config.route === 'hybrid';
  const financed = config.route !== 'founder';
  const Engine = isHybrid || config.orders ? require('./engine.cjs') : null;
  const Dungeons = isHybrid ? require('../../src/dungeons') : null;
  const Catalog = isHybrid ? require('./catalog.cjs') : null;
  const Camps = isHybrid ? require('../../src/wilderness_camps') : null;
  const byRegion = {};
  const Equipment = isHybrid ? require('../../src/equipment_rules') : null;
  if (isHybrid) for (const [site, camp] of Object.entries(Camps.sites)) {
    const region = Number(site[1]);
    const targets = byRegion[region] ??= [];
    targets.push(...Catalog.ordinaryCampSlots(site,camp).slots.map(Catalog.liveCampOpponent));
  }
  const practiceQuota = 2;
  const cottageGold = cottage.price + Farm.tillPrice * plotCount;
  const startingGold = financed ? cottageGold + 16 : baseWallet;

  function run(seed) {
    const evidence = observe?.(seed);
    const fieldRandom = random(seed);
    const sqlRandom = random(seed ^ 0xdd20);
    const riskRandom = random(seed ^ 0x22ef);
    const combatRandom = random(seed ^ 0x95ac);
    const orderRandom = random(seed ^ 0x312f);
    const farm = Farm.create();
    let world = {advancementOrders: Orders.fresh()};
    const starter = isHybrid ? 'warrior' : 'crafter';
    let actor = isHybrid ? Engine.makeCharacter({discipline: 'swords', skill: 40, kit: 'bare', gold: baseWallet, gearSeed: seed})
      : {inv: [], eq: {}, gold: baseWallet};
    Object.assign(actor, Levels.newProgression(starter), {
      uid: config.route + '-' + seed, tut: 3, bank: {gold: 0, items: []}, region: 1, farmGoods: {}
    });
    restore(actor);
    farm.gold = startingGold;
    actor.gold = 0;
    const market = farm.stands[1] = Farm.stand();
    evidence?.open(actor, farm);
    assert(Farm.rent(farm, market));
    evidence?.gold('operating-cost', 'household', farm.gold - startingGold);
    const householdStorage = {};
    if (financed && config.seedReserve) for (const [id] of crops) Farm.change(householdStorage, Farm.seed(id), config.seedReserve);
    const log = {initialCombatPurse:isHybrid?actor.gold:undefined, firstHunt:null, nativeLots: 0, successfulLots: 0, wildPatches: 0, successfulPatches: 0, nurseryAttempts: 0, nurserySuccesses: 0,
      harvestSpoil: 0, seedsBought: 0, seedTrips: 0, marketUnits: 0, bakerUnits: 0, groveOrdinaryKills: 0, combatStarts: 0,
      combatDeaths: 0, cropRPGXP: 0, fieldRPGXP: 0, nurseryRPGXP: 0, combatRPGXP: 0,
      ordersStarted: 0, ordersDelivered: 0, ordersPaidGold: 0, ordersReviewed: 0, ordersGoodsConsumed: 0,
      bagBlocked: 0, ordersWaitingForGoods: 0, ordersWaitingForWork: 0, ordersWaitingForOutcomes: 0, surplusSales: 0, hybridGearSpend: 0,
      advancementLoot: {}, lateCapPurchases: []};
    const firstSeeds = {};
    const payout = {sequence: 0, nurseryDay: -1, nurseryCredits: 0};
    const clocks = {foreground: 0, sql: 0, profession: 0, combat: 0};
    const timings = {};
    let orderFirstAt = null;
    const retireAt = new Map();
    const milestones = {};
    let dwelling = null;
    let next = 0;
    let act = 0;
    let lastWanted = 'oats', excursion = null, lastShop = null;

    function wall() { return clocks.foreground + clocks.sql; }
    function advance(seconds, category, reason = 'waiting') {
      const query = reason === 'sql';
      const moving = reason.endsWith('walk');
      const timer = category + ':' + reason;
      timings[timer] = (timings[timer] || 0) + seconds;
      if (query) clocks.sql += seconds;
      else {
        clocks.foreground += seconds;
        const ms = Math.round(seconds * 1000);
        const before = evidence && {gold: farm.gold, gross: farmGross(farm)};
        Farm.advance(farm, ms, () => {});
        if (before) {
          const sales = farmGross(farm) - before.gross;
          const costs = farm.gold - before.gold - sales;
          assert(sales >= 0 && costs <= 0, 'Unclassified farm clock settlement');
          evidence.gold('sale', 'household', sales);
          evidence.gold('operating-cost', 'household', costs);
        }
        if (moving) {
          if (config.orders) Orders.credit(world.advancementOrders, actor.uid, 'profession', ms * (config.orderWorkScale || 1));
          if (isHybrid) Orders.credit(world.advancementOrders, actor.uid, 'combat', ms);
        }
      }
      clocks[category] += seconds;
      evidence?.clock(wall(), query || reason === 'fight', reason === 'fight');
    }
    function road(region, category, type = 'region-walk') {
      if (region !== actor.region) {
        advance(Math.abs(actor.region - region) * time.road, category, type);
        actor.region = region;
        if (category === 'profession' && region !== 1) log.seedTrips++;
      }
    }
    function sample() { return {level: Levels.view(actor).level, xp: actor.progression.xp, wallSeconds: round(wall()), foregroundSeconds: round(clocks.foreground), householdGold: farm.gold, purseGold: actor.gold}; }
    function allocate() {
      const model = Levels.view(actor);
      const extra = model.skill.entitlement - 70;
      const fightPoints = isHybrid ? Math.round(extra * .45) : 0;
      const agriculture = extra - fightPoints;
      const farming = Math.floor(agriculture / 2);
      invest(actor, [
        ['farming', farming], ['harvesting', agriculture - farming],
        ...(isHybrid ? [['swords', 40 + fightPoints], ['tactics', fightPoints]] : [])
      ]);
    }
    function checkpoint() {
      allocate();
      const sampleNow = sample();
      evidence?.levels(sampleNow.level);
      for (const level of trackedLevels) if (sampleNow.level >= level) milestones[level] ??= sampleNow;
    }
    function outcome(fact, site) {
      if (!fact) return;
      const {activity} = fact;
      if (activity === 'nursery') {
        const day = Farm.currentDay(farm);
        if (payout.nurseryDay !== day) {
          payout.nurseryCredits = 0;
          payout.nurseryDay = day;
        }
        if (payout.nurseryCredits >= practiceQuota) return;
        payout.nurseryCredits++;
      }
      const receipt = farmAward(actor, 'farm-work', ++payout.sequence, fact, config.study ? {study: true} : undefined);
      const bucket = {crop: 'cropRPGXP', field: 'fieldRPGXP', nursery: 'nurseryRPGXP'}[activity];
      log[bucket] += receipt.acceptedXp;
      evidence?.outcome('accepted-xp', receipt.acceptedXp);
      log.cappedXP = (log.cappedXP || 0) + receipt.overflowXp;
      evidence?.outcome('capped-xp', receipt.overflowXp);
      if (fact.lot && config.orders) {
        const orders = world.advancementOrders;
        const recognized = Orders.recognize(orders, actor.uid, {id: String(fact.lot), kind: activity, site}, farm.time);
        if (recognized && config.orderActionMinutes) Orders.credit(orders, actor.uid, 'profession', config.orderActionMinutes * Farm.minute);
      }
      checkpoint();
    }
    function grade() { return Number(sqlRandom() >= config.wrongRate); }
    function resolve(op, page, key) {
      const req = Field.taskRequest(farm, actor, op, page, key);
      if (!req || typeof req === 'string') return null;
      advance(config.querySeconds, 'profession', 'sql');
      evidence?.outcome('work-attempts', 1);
      const result = Field.resolve(farm, actor, req, grade(), riskRandom(), () => {});
      evidence?.outcome('work-successes', Number(!!result?.progress));
      if (result?.hit) {
        actor.hp = Math.max(0, actor.hp - result.hit);
        if (!actor.hp) {
          advance(time.corpseRecovery, 'profession');
          restore(actor);
        }
      }
      outcome(result?.progress, page.entity?.farmKey || page.key);
      return result;
    }
    function cottageWhenFunded() {
      if (dwelling || farm.gold < cottageGold + 8) return;
      road(1, 'profession');
      const before = farm.gold;
      farm.gold -= cottage.price;
      for (const key of yardOrder) assert(Farm.claimTile(farm, 'home', key));
      evidence?.gold('capital', 'household', farm.gold - before);
      evidence?.mark('cottage-purchased');
      dwelling = sample();
    }
    function seedsFrom(native) {
      for (const [id] of crops) {
        const key = Farm.seed(id);
        const pulled = Math.max(0, Math.min((native[key] || 0), plotCount - (actor.farmGoods[key] || 0)));
        if (pulled) assert(Farm.transfer(native, actor.farmGoods, key, pulled));
      }
    }
    function sell() {
      road(1, 'profession');
      advance(time.buyer, 'profession', 'buyer-walk');
      const day = Farm.currentDay(farm);
      if (farm.baker.day !== day) farm.baker = {day, sold: 0};
      const oats = Farm.sample('oats');
      const active = world.advancementOrders.active[actor.uid];
      const order = Orders.catalog.find(row => row.id === active?.order);
      const reserved = order?.goods?.[oats] || 0;
      const availableOats = Math.max(0, (actor.farmGoods[oats] || 0) - reserved);
      const bakersOrder = Math.min(availableOats, 5 - farm.baker.sold);
      if (bakersOrder > 0) {
        assert(Farm.change(actor.farmGoods, oats, -bakersOrder));
        farm.baker.sold += bakersOrder;
        farm.gold += bakersOrder * 2;
        evidence?.gold('sale', 'household', bakersOrder * 2);
        log.bakerUnits += bakersOrder;
      }
      for (const [id] of crops) {
        const cropKey = Farm.sample(id);
        const qty = Math.max(0, (actor.farmGoods[cropKey] || 0) - (order?.goods?.[cropKey] || 0));
        if (qty) {
          const shelf = market.listings[cropKey] ??= Farm.shelf();
          shelf.price ||= Math.max(1, Math.round(Farm.reference(1, cropKey)));
          shelf.stock += qty;
          assert(Farm.change(actor.farmGoods, cropKey, -qty));
        }
        const seedKey = Farm.seed(id);
        const excess = (actor.farmGoods[seedKey] || 0) - plotCount;
        if (excess > 0) assert(Farm.transfer(actor.farmGoods, householdStorage, seedKey, excess));
      }
    }
    function nursery() {
      road(1, 'profession');
      const skill = 'farming';
      const index = Farm.bands.findLastIndex(gate => (actor.sk[skill] || 0) >= gate);
      if (payout.nurseryDay === Farm.currentDay(farm) && payout.nurseryCredits >= practiceQuota) return;
      advance(time.nursery, 'profession', 'nursery-walk');
      const result = resolve('job', {}, skill + ':' + index);
      if (result) log.nurseryAttempts++;
      if (result?.progress) log.nurserySuccesses++;
    }
    function gather(wanted) {
      const crop = Farm.crops[wanted];
      const active = world.advancementOrders.active[actor.uid];
      if (active?.order === 'wetland') wanted = 'oats';
      const region = wanted === 'oats' ? 1 : crop.regions[0];
      road(region, 'profession', 'seed-walk');
      const patches = Field.populate(farm, region, () => [1, 1], fieldRandom).filter(e => e.kind === 'farmplant');
      const activeSites = new Set(active?.evidence.map(event => event.site));
      const eligible = patches.filter(e => (actor.sk.harvesting || 0) >= Farm.crops[e.crop].gate);
      const target = eligible.find(e => e.crop === wanted && !activeSites.has(e.farmKey)) ||
        eligible.find(e => e.crop === wanted) || eligible[next++ % eligible.length];
      advance(time.patch, 'profession', 'patch-walk');
      if (!target) return;
      const result = resolve('harvest', {view: 'wild', entity: target});
      if (!result) return;
      log.wildPatches++;
      if (result.progress) {
        log.successfulPatches++;
        firstSeeds[target.crop] ??= round(wall());
      }
    }
    function plots() {
      const tiles = dwelling && farm.parcels.home.tiles;
      if (!tiles) return false;
      let serviced = false;
      for (const [key, tile] of Object.entries(tiles)) {
        if (tile.crop && Farm.ripe(tile.crop)) {
          const id = tile.crop.id;
          road(1, 'profession');
          advance(time.plot, 'profession', 'plot-walk');
          const result = resolve('harvest', {view: 'plot', entity: {hid: 'home'}, key});
          if (result) {
            log.nativeLots++;
            if (result.progress) log.successfulLots++;
            else log.harvestSpoil++;
            serviced = true;
          }
          if (!result && actor.farmGoods[Farm.sample(id)]) sell();
        }
        if (tile.crop && Farm.chore(tile.crop)?.at <= tile.crop.elapsed) {
          road(1, 'profession');
          advance(time.plot, 'profession', 'plot-walk');
          if (Farm.tend(tile.crop, actor.uid)) serviced = true;
        }
        if (!tile.crop) {
          const order = world.advancementOrders.active[actor.uid];
          const dedicated = config.orderRoute === 'granary' && actor.sk.farming >= 95 && yardOrder.indexOf(key) < config.granaryPlots;
          const wantOats = dedicated || (order?.order === 'granary' && (actor.farmGoods[Farm.sample('oats')] || 0) < 6
            && Object.values(tiles).filter(t => t.crop?.id === 'oats').length < 2);
          const eligible = crops.findLast(([id, crop]) => (!wantOats || id === 'oats') && crop.gate <= (actor.sk.farming || 0)
            && crop.gate <= (actor.sk.harvesting || 0) && actor.farmGoods[Farm.seed(id)]);
          if (eligible) {
            road(1, 'profession');
            advance(time.plot, 'profession', 'plot-walk');
            const before = farm.gold;
            if (Farm.sow(farm, tile, actor.farmGoods, eligible[0], actor.sk.farming || 0)) {
              serviced = true;
              evidence?.gold('operating-cost', 'household', farm.gold - before);
            }
          }
        }
      }
      if (config.staff && farm.gold >= 72 && Object.values(tiles).filter(t => t.crop).length >= 2) {
        const workers = Object.values(farm.workers).filter(worker => worker.paid > farm.time);
        for (const [id, worker] of Object.entries(farm.workers)) {
          if (worker.paid > farm.time) continue;
          for (const assigned of [...worker.tiles]) Farm.assign(farm, id, assigned);
        }
        const before = farm.gold;
        if (workers.length < 2 && Farm.hire(farm)) {
          evidence?.gold('operating-cost', 'household', farm.gold - before);
          const id = String(farm.serial), worker = farm.workers[id];
          for (const tile of Object.values(tiles).filter(t => !workers.some(w => w.tiles.includes(t.id))).slice(0, 2)) {
            assert(Farm.assign(farm, id, tile.id) && worker.tiles.includes(tile.id));
          }
        }
      }
      return serviced;
    }
    function buyOats() {
      if ((actor.farmGoods[Farm.seed('oats')] || 0) || farm.gold < 16) return;
      road(1, 'profession');
      advance(time.buyer, 'profession', 'buyer-walk');
      if (farm.gold >= 3 && Farm.size(actor.farmGoods) < 96) {
        assert(Farm.change(actor.farmGoods, Farm.seed('oats'), 1));
        farm.gold -= 3;
        evidence?.gold('operating-cost', 'household', -3);
        log.seedsBought++;
      }
    }
    function orderDesk() {
      if (!config.orders) return;
      const orders = world.advancementOrders;
      let active = orders.active[actor.uid];
      if (!active && (actor.sk.harvesting || 0) >= 95) {
        const sheet = Levels.view(actor);
        const skill = isHybrid ? 'swords' : 'smith';
        const target = {
          skill, skillTier: Math.min(4, 1 + ((actor.progression.skillScrolls[skill] || 100) - 100) / 5),
          levelTier: Math.min(4, 1 + (sheet.unlockedCap - 50) / 5)
        };
        const useGranary = config.orderRoute === 'granary' && dwelling && actor.sk.farming >= 95;
        road(1, 'profession');
        advance(time.nursery, 'profession', 'nursery-walk');
        active = Orders.accept(orders, useGranary ? 'granary' : 'wetland', actor, target, farm.time, 8, orderRandom());
        if (active) {
          log.ordersStarted++;
          orderFirstAt ??= sample();
        }
      }
      if (!active) return;
      const progress = Orders.progress(active, farm.time);
      if (progress.remaining > 0 || orders.nextReceipt.profession > orders.work.profession) {
        log.ordersWaitingForWork++;
        return;
      }
      if (!progress.ready) {
        log.ordersWaitingForOutcomes++;
        return;
      }
      const row = Orders.catalog.find(item => item.id === active.order);
      if (Object.entries(row.goods ?? {}).some(([key, qty]) => (actor.farmGoods[key] || 0) < qty)) {
        log.ordersWaitingForGoods++;
        return;
      }
      if (actor.inv.length >= 60) {
        log.bagBlocked++;
        return;
      }
      road(1, 'profession');
      advance(time.nursery, 'profession', 'nursery-walk');
      if (!active.review) {
        advance(config.querySeconds, 'profession', 'sql');
        log.ordersReviewed++;
        if (grade() !== 1) return;
        active.review = true;
      }
      const receipt = Orders.settle(orders, actor.uid, farm.time, active.draw);
      if (!receipt) return;
      for (const [key, qty] of Object.entries(row.goods ?? {})) {
        assert(Farm.change(actor.farmGoods, key, -qty));
        log.ordersGoodsConsumed += qty;
      }
      actor.gold += receipt.payout;
      const guarantee = Rewards.creditGuarantee(actor.advancementGuarantee, Levels.view(actor).unlockedCap, {
        source:'profession', circle:receipt.rank, serial:Number(receipt.id.slice('order-'.length))
      });
      if (guarantee) actor.advancementGuarantee = guarantee;
      evidence?.gold('repeatable', 'purse', receipt.payout);
      evidence?.outcome('advancement-receipts', 1);
      if (receipt.reward === 'level') evidence?.outcome('level-tomes-earned', 1);
      log.ordersPaidGold += receipt.payout;
      log.ordersDelivered++;
      if (receipt.reward) {
        const {reward, target} = receipt;
        const tier = reward === 'mastery' ? target.skillTier : reward === 'level' ? target.levelTier : 1;
        actor.inv.push(Rewards.item(reward, {id: 'order-item-' + receipt.id, tier, skill: target.skill}));
        log.advancementLoot[reward] = (log.advancementLoot[reward] || 0) + 1;
      }
      delete orders.ready[actor.uid];
    }
    function sellSurplus() {
      if (!config.orders || !config.sellSurplus) return;
      const expected = (Levels.view(actor).unlockedCap - 45) / 5;
      const owned = new Set();
      const market = Engine.itemRuntime(actor, seed);
      actor.inv = actor.inv.filter(item => {
        const a = item.advancement;
        if (!a) return true;
        if (a.kind === 'level' && a.tier >= expected && !owned.has(a.tier)) {
          owned.add(a.tier);
          return true;
        }
        const sale = market.worth(item);
        actor.gold += sale;
        evidence?.gold('sale', 'purse', sale);
        log.surplusSales++;
        return false;
      });
    }
    function lateLevel() {
      const view = Levels.view(actor);
      if (config.endLevel <= 50 || !view.atCap || view.unlockedCap >= config.endLevel) return;
      const before = evidence && cashOf(actor);
      const result = advancement(actor, 'level', (view.unlockedCap - 45) / 5, undefined, true);
      if (result) {
        if (before) evidence.expense(before, cashOf(actor), 'capital');
        evidence?.outcome(result.price ? 'level-tomes-purchased' : 'level-tomes-used', 1);
        road(1, 'profession');
        advance(time.nursery, 'profession', 'nursery-walk');
        log.lateCapPurchases.push({cap: view.unlockedCap + 5, price: result.price, wallSeconds: round(wall())});
      }
    }
    function fieldMinute() {
      const siteBand = crops.findLast(([, crop]) => crop.gate <= (actor.sk.farming || 0)
        && crop.gate <= (actor.sk.harvesting || 0));
      if (dwelling && siteBand[0] !== lastWanted) lastWanted = siteBand[0];
      const slot = act++ % 12;
      const elapsedBefore = wall();
      const active = world.advancementOrders.active[actor.uid];
      const remoteSeeds = lastWanted !== 'oats' && !active && dwelling && (actor.farmGoods[Farm.seed(lastWanted)] || 0) < 2;
      if (!excursion && remoteSeeds && slot === 0) {
        const region = Farm.crops[lastWanted].regions[0];
        road(region, 'profession', 'seed-walk');
        excursion = {crop:lastWanted, until:clocks.foreground + 12 * 60};
      }
      if (excursion) {
        gather(excursion.crop);
        if ((actor.farmGoods[Farm.seed(excursion.crop)] || 0) >= 6 || clocks.foreground >= excursion.until || Farm.size(actor.farmGoods) > 86) {
          road(1, 'profession');
          excursion = null;
        }
        if (wall() - elapsedBefore < 60) advance(60 - (wall() - elapsedBefore), 'profession');
        return;
      }
      cottageWhenFunded();
      if (dwelling) {
        seedsFrom(householdStorage);
        plots();
      }
      if (slot === 9 || Farm.size(actor.farmGoods) > 86) sell();
      else if (slot >= 10) nursery();
      else if (!dwelling || active?.order === 'wetland' || (config.activeDispatch && active) ||
        (actor.farmGoods[Farm.seed('oats')] || 0) < plotCount) gather('oats');
      if (dwelling && slot === 8 && (lastWanted === 'oats' || world.advancementOrders.active[actor.uid]?.order === 'granary')) buyOats();
      if (slot === 9) {
        sellSurplus();
        orderDesk();
        lateLevel();
      } else if (config.activeDispatch && active && Orders.progress(active, farm.time).ready
        && world.advancementOrders.nextReceipt.profession <= world.advancementOrders.work.profession) {
        orderDesk();
      }
      if (wall() - elapsedBefore < 60) advance(60 - (wall() - elapsedBefore), 'profession');
    }
    function buyHybridGear() {
      if (!config.gearUpgrades) return;
      const tag = actor.region + ':' + Farm.currentDay(farm);
      if (lastShop === tag) return;
      lastShop = tag;
      const market = Engine.itemRuntime(actor, Math.floor(combatRandom() * 0xffffffff));
      for (const item of market.stall().stock) {
        if (!['weapon', 'armor', 'shield'].includes(item.slot) || (item.slot === 'weapon' && item.w !== 'swords')) continue;
        if (Rewards.equipLevel(item, Equipment.materialOf(item)) > Levels.view(actor).level) continue;
        const old = actor.inv.find(it => it.id === actor.eq[item.slot]);
        const score = it => (it?.stats?.dmg || 0) * 4 + (it?.stats?.def || 0) * 3 + (it?.stats?.precision || 0);
        const price = market.price(item);
        if (score(item) <= score(old) || actor.gold < price + 26 * actor.region || actor.inv.length >= 60) continue;
        advance(time.buyer, 'combat', 'buyer-walk');
        actor.gold -= price;
        evidence?.gold('capital', 'purse', -price);
        log.hybridGearSpend += price;
        actor.inv.push(item);
        actor.eq[item.slot] = item.id;
        if (old) {
          actor.inv = actor.inv.filter(it => it.id !== old.id);
          const sale = market.worth(old);
          actor.gold += sale;
          evidence?.gold('sale', 'purse', sale);
        }
      }
    }
    function availableQuarry(region, arrival) {
      const level=Levels.view(actor).level;
      const tier=huntLevels.findLastIndex(minimum=>level>=minimum)+1;
      if(region>tier)return [];
      const rank=actor.sk.swords||0;
      const kit=Object.values(actor.eq).map(id=>actor.inv.find(item=>item.id===id));
      const armor=kit.reduce((total,item)=>total+(item?.stats?.def||0),0);
      const ward=kit.reduce((total,item)=>total+(item?.stats?.warding||0),0);
      const maxHit=Progression.maxHp(actor)*.5;
      return (byRegion[region]||[]).filter(entity=>(retireAt.get(entity.id)?.until||0)<=arrival)
        .map(entity=>{
          const profile=Dungeons.combatProfile(entity), combat=profile.combat;
          if(!profile.hostile||!combat||combat.danger!=='routine'||profile.dangerCircle>tier||combat.rank>rank+8)return null;
          const hit=combat.high*(1-Equipment.mitigation(armor,ward,combat.magic)/100);
          if(hit>maxHit)return null;
          const risk=Math.max(0,combat.rank-rank+4);
          return {entity,combat,score:Rewards.killXP(profile.diff)/(1+risk*risk/100)};
        }).filter(Boolean).sort((a,b)=>b.score-a.score);
    }
    function combatRegion(budget) {
      const options = Object.keys(byRegion).map(Number).flatMap(region => {
        const outbound=Math.abs(actor.region-region)*time.road;
        const returnHome=config.hybridPath==='nearby'?Math.abs(region-1)*time.road:0;
        const remaining=budget-outbound-returnHome-time.toQuarry-config.querySeconds;
        if(remaining<=0)return [];
        const best=availableQuarry(region,clocks.foreground+outbound)[0];
        return best?[{region,score:remaining*best.score}]:[];
      });
      return options.sort((a,b)=>b.score-a.score)[0]?.region;
    }
    function huntWindow(budget) {
      const finish = wall() + budget;
      const region = combatRegion(budget);
      if(!region){advance(budget,'combat');return;}
      road(region, 'combat');
      buyHybridGear();
      const returnTime = config.hybridPath === 'nearby' ? Math.abs(region - 1) * time.road : 0;
      const huntEnd = finish - returnTime;
      while (wall() < huntEnd) {
        const now = clocks.foreground;
        const quarry=availableQuarry(region,now)[0];
        if (!quarry || huntEnd - wall() <= time.toQuarry + config.querySeconds) {
          if (huntEnd > wall()) advance(huntEnd - wall(), 'combat');
          break;
        }
        const {entity:target,combat}=quarry;
        advance(time.toQuarry, 'combat', 'quarry-walk');
        const remembered = retireAt.get(target.id);
        const lifeGeneration = remembered?.generation || 0;
        const before = actor.progression.xp;
        const first=!log.firstHunt?{level:Levels.view(actor).level,skill:actor.sk.swords,region,site:target.site,
          profile:combat.key,rank:combat.rank,bandages:actor.bandages,purse:actor.gold}:null;
        const beforeCash = evidence && actor.gold;
        const result = Engine.runBattle({
          entity: {...target, lifeKey: 'hybrid:' + target.id, lifeGeneration}, state: actor, seed: Math.floor(combatRandom() * 0xffffffff),
          start: 'normal', tactics: 'stand', heal: 'bandage', wrongRate: config.wrongRate, querySeconds: config.querySeconds,
          elapsedStartSeconds: wall(), foregroundStartSeconds: clocks.foreground, world, remainingSeconds: huntEnd - wall()
        });
        world = result.world;
        actor = result.state;
        if(first)log.firstHunt={...first,outcome:result.status,xp:actor.progression.xp-before};
        log.combatStarts++;
        advance(result.activeSeconds, 'combat', 'fight');
        advance(result.sqlSeconds, 'combat', 'sql');
        if (evidence) {
          const change = actor.gold - beforeCash;
          evidence.gold(change >= 0 ? 'repeatable' : 'operating-cost', 'purse', change);
          evidence.outcome('combat-starts', 1);
          evidence.outcome('combat-deaths', Number(result.status === 'death'));
          evidence.outcome('accepted-xp', actor.progression.xp - before);
        }
        if (result.status === 'win') {
          log.groveOrdinaryKills++;
          log.combatRPGXP += actor.progression.xp - before;
          retireAt.set(target.id, {until: clocks.foreground + (target.site.startsWith('L') ? 480 : 150 + 150 * combatRandom()), generation: lifeGeneration + 1});
          checkpoint();
        } else if (result.status === 'death') {
          log.combatDeaths++;
          advance(time.corpseRecovery, 'combat');
          actor.hp = Math.min(20, Progression.maxHp(actor));
        }
        if (actor.hp < Progression.maxHp(actor) * .55 && actor.gold >= 3 * region) {
          actor.gold -= 3 * region;
          evidence?.gold('operating-cost', 'purse', -3 * region);
          actor.hp = Progression.maxHp(actor);
        }
      }
      if (config.hybridPath === 'nearby') road(1, 'combat');
    }

    if (financed) {
      cottageWhenFunded();
      // Four transferred starter seeds from the established household, stated as a starting fact.
      assert(Farm.change(actor.farmGoods, Farm.seed('oats'), plotCount));
    }
    while (Levels.view(actor).level < config.endLevel && wall() < config.maxHours * 3600) {
      if (isHybrid) {
        const end = wall() + 1800;
        while (wall() < end && Levels.view(actor).level < config.endLevel) fieldMinute();
        if (Levels.view(actor).level < config.endLevel) huntWindow(1800);
      } else fieldMinute();
    }
    log.marketUnits = Object.values(market.listings).reduce((sum, row) => sum + row.sold, 0);
    evidence?.close(actor, farm);
    return {seed, dwelling, firstSeeds, milestones, clocks, timings, log, orderFirstAt, orderWorkMs: world.advancementOrders.work.profession, final: sample()};
  }

  return {
    policy: config,
    sources: {
      farm: digest(runtimeFile('farm')), farmField: digest(runtimeFile('farm_field')), estates: digest(runtimeFile('estates')),
      characterLevels: digest(runtimeFile('character_levels')), rewards: digest(runtimeFile('advancement_rewards')),
      orders: digest(runtimeFile('advancement_orders')), qualifiedWorkCounterfactualScale: config.orderWorkScale || 1,
      authoredOutcomeCreditCounterfactualMinutes: config.orderActionMinutes || 0,
      startingHouseholdGold: startingGold, transferredSeedsPerCrop: financed ? config.seedReserve || 0 : 0, plots: plotCount, constructionCost: cottageGold, nurseryXpSuccessesPerWorkday: practiceQuota,
      notes: [
        'Native field population, harvest outcomes, crop seed conservation, plant care, growth, rent, buyer demand and nursery depletion run against seeded SQL grades.',
        'The founding route starts with 30 gold total, zero seeds and no home. The financed route buys the same cottage and plots and receives four oats seeds.',
        'Baker quotas and prices follow the current stall interaction. A valid cottage yard is a stated scenario assumption. Remote seed searches batch up to one foreground workday per trip. Travel and task cadence are modeled, and a second region costs two minutes per road step in region order.',
        'The hybrid schedules separate 30-minute profession and combat windows. It earns actual XP from seeded live combat at authored hunting grounds with finite respawns. It retains earned coin for treatment.',
        'Optional advancement orders use native acceptance, opportunity identities, foreground credit, review check, delivery rules, payout and reward roll. Review outcomes are seeded. Only harvested or gathered goods can fill the order; the replay never restocks rare seeds for free.',
        'The profession model covers native field and farm work with the nursery. Other commissioned professions require their own settlement traces.'
      ]
    },
    runs: Array.from({length: config.samples}, (_, offset) => run(config.seed + offset))
  };
}

module.exports = {professions};
