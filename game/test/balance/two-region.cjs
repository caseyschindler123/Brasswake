'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { itemRuntime, makeCharacter, runBattle, recoverBetween } = require('./engine.cjs');
const { entity } = require('./catalog.cjs');
const Content = require('../../src/quests.js');
const Dungeons = require('../../src/dungeons.js');
const DungeonProgress = require('../../src/dungeon_progress.js');
const Equipment = require('../../src/equipment_rules.js');
const Progression = require('../../src/progression.js');
const Dojo = require('../../src/dojo.js');
const LiveCombat = require('../../src/live_combat.js');
const SliceTrials = require('../../src/slice_trials.js');

const allDisciplines = ['swords', 'fencing', 'archery', 'magery'];
const tactics = { swords: 'stand', fencing: 'stand', archery: 'kite', magery: 'kite' };
const battlePolicy = { start: 'normal', heal: 'draught', healThreshold: .5, wrongRate: .1, querySeconds: 20 };
const trialKinds = ['keeper', 'dojo'];
const battlesPerOuting = 8;
const approachSeconds = { surface: 60, dungeon: 90, betweenFights: 15, keeper: 90, dojo: 20, afterDeath: 180, road: 120 };
const args = process.argv.slice(2);
const options = args.filter(arg => arg.startsWith('--'));
assert(options.every(arg => /^--start-skill=\d+(?:\.\d)?$/.test(arg) ||
  /^--hunt-style=(optimal|casual)$/.test(arg) || arg==='--estate-spending' ||
  /^--recovery=(previous|reserve|candidate)$/.test(arg) || /^--regions=[1-8]$/.test(arg) ||
  /^--build=(swords|fencing|archery|magery)$/.test(arg) || arg === '--workbench'), 'Unknown campaign option');
assert.equal(new Set(options.map(arg=>arg.split('=')[0])).size,options.length,'Duplicate campaign option');
const startingSkill = Number(options.find(arg=>arg.startsWith('--start-skill='))?.split('=')[1] ?? 40);
const recoveryPolicy = options.find(arg=>arg.startsWith('--recovery='))?.split('=')[1] ?? 'candidate';
const huntStyle=options.find(arg=>arg.startsWith('--hunt-style='))?.split('=')[1];
const estateSpending=options.includes('--estate-spending');
const regionCount = Number(options.find(arg => arg.startsWith('--regions='))?.split('=')[1] ?? 2);
const regionIds = Array.from({ length: regionCount }, (_, i) => i + 1);
const fullCampaign = regionCount > 2;
const onlyBuild = options.find(arg => arg.startsWith('--build='))?.split('=')[1];
const disciplines = onlyBuild ? [onlyBuild] : allDisciplines;
const useWorkbench = options.includes('--workbench');
assert(!useWorkbench || fullCampaign, 'The workbench policy is available for regional campaigns after Brackwater');
assert(startingSkill >= 0 && startingSkill <= 40, 'This campaign supports starting skill from 0 to 40');
const [samplesArg = '24', repeatsArg = '24', outingsArg = '12', seedArg = '150001', outputArg = 'work/two-region-campaign/results.json'] =
  args.filter(arg => !arg.startsWith('--'));
const [samples, repeats, maxOutings, firstSeed] = [samplesArg, repeatsArg, outingsArg, seedArg].map(Number);
assert([samples, repeats, maxOutings, firstSeed].every(x => Number.isSafeInteger(x) && x > 0), 'Expected positive numbers for samples, repeats, outings, seed');
const reliability = .8;
const threshold = Math.ceil(reliability * repeats);
const root = path.resolve(__dirname, '../../..');
const output = path.resolve(root, outputArg);
const round = (n, places = 2) => Number(n.toFixed(places));

function randomSeed(seed, region, step, purpose) {
  let v = seed ^ Math.imul(region, 0x9e3779b1) ^ Math.imul(step + 1, 0x85ebca77) ^ Math.imul(purpose, 0xc2b2ae3d);
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b);
  return (v ^ (v >>> 16)) >>> 0;
}

function nativeDungeonEnemy(e, floor) {
  const species = Dungeons.species[e.species];
  assert(species, 'Missing dungeon species ' + e.species);
  return { ...e, kind: e.kind === 'keeper' ? 'keeper' : 'mon', floor,
    inst: { dungeon: 1, tpl: species.tpl, art: species.art || species.id, role: e.role || species.role, elite: !!e.lieutenant } };
}

function regionSetup(r) {
  const { storyFloor, floors } = Dungeons.get(r);
  const keeper = Dungeons.build(r, storyFloor).entities.find(e => e.storyKeeper);
  assert(keeper, 'Missing keeper for region ' + r);
  assert(SliceTrials.profile(r, 'dojo'), 'Missing ranked opponent for region ' + r);
  const floorRoster = ({ f }) => Dungeons.build(r, f).entities
    .filter(e => e.kind === 'dmon' && !e.tutorial && !e.lieutenant && !e.deepBoss)
    .map(e => ({ entity: nativeDungeonEnemy(e, f), profile: Dungeons.combatProfile(e) }))
    .filter(({ profile }) => profile.hostile);
  const dungeon = floors.map(floorRoster);
  const earlyFloor = dungeon[0].filter(({ profile }) => profile.circle === r).slice(0, battlesPerOuting);
  if (r <= 2) assert.equal(earlyFloor.length, battlesPerOuting);
  const surfaceIds = r === 1 ? ['b101'] : r === 2 ? ['b201', 'b203']
    : Content.BOUNTIES.filter(bounty => bounty.r === r).map(bounty => bounty.id);
  const { name } = Dojo.MASTERS[r - 1];
  return { name: Content.REGIONS[r - 1].name, surface: surfaceIds.map(entity), dungeon, earlyFloor,
    examiner: entity('examiner:' + r),
    keeper: nativeDungeonEnemy(keeper, storyFloor), dojo: { id: 'ranked-dojo:' + r, name, kind: 'master', rankedOpponent: true, r } };
}

const regions = Object.fromEntries(regionIds.map(r => [r, regionSetup(r)]));
const totalSeconds = clock => Object.values(clock).reduce((sum, value) => sum + value, 0);
const elapsedBattle = result => result.activeSeconds + result.sqlSeconds;
const worn = s => s.inv.filter(it => s.eq[it.slot] === it.id);

function travel(journey, seconds) {
  const s = journey.state;
  journey.clock.travel += seconds;
  s.stamina = Math.min(Progression.maxStamina(s), s.stamina + seconds * LiveCombat.RULES.staminaRecovery);
}

function gearValue(items) {
  const stats = key => items.reduce((sum, it) => sum + (it.stats[key] || 0), 0);
  const def = Math.min(Equipment.MAX_ARMOR, stats('def'));
  const ward = Math.min(Equipment.MAX_ARMOR - def, stats('warding'));
  return 4 * (stats('dmg') + stats('xp')) + 3 * def + 2 * (stats('precision') + stats('vitality')) + 1.5 * ward +
    stats('embers') + stats('focus') + .5 * stats('slaying') + .5 * stats('learn') + .1 * (stats('luck') + stats('gold'));
}

function gearReceipt(s) {
  const items = worn(s);
  const weapon = items.find(it => it.slot === 'weapon');
  return { weapon: weapon?.name, weaponDamage: weapon?.stats.dmg || 0,
    armor: items.reduce((sum, it) => sum + (it.stats.def || 0), 0), slots: items.length, combatScore: round(gearValue(items)),
    items: items.map(({ name, slot, rarity, tier, stats, equipment }) => ({ name, slot, rarity, tier, stats,
      enchant: equipment?.enchantment?.level || 0 }))
  };
}

function equipIfBetter(s, discipline, item, rng) {
  if (item.trophy) {
    s.inv.push(item);
    return 0;
  }
  if (item.unique && s.codex[item.id]) return 0;
  if (item.unique) s.codex[item.id] = 1;
  const gear = worn(s);
  const old = gear.find(it => it.slot === item.slot);
  if ((item.slot === 'weapon' && item.w !== discipline) || old && gearValue([...gear.filter(it => it !== old), item]) <= gearValue(gear)) {
    return item.unique ? (s.inv.push(item), 0) : rng.worth(item);
  }
  s.inv.push(item);
  s.eq[item.slot] = item.id;
  if (old && !old.unique) {
    s.inv = s.inv.filter(it => it !== old);
    return rng.worth(old);
  }
  return 0;
}

function newCampaign(discipline, seed, control) {
  const state = makeCharacter({ discipline, skill: startingSkill, kit: 'bare', gold: 55, gearSeed: randomSeed(seed, 1, 0, 1) });
  const gifts = itemRuntime(state, randomSeed(seed, 1, 1, 1));
  const gift = gifts.makeItem('uncommon', 1, 'weapon', discipline, { source: 'loot' });
  const pendingSales = equipIfBetter(state, discipline, gift, gifts);
  state.tut = 3;
  state.done = { c101: true, c102: true };
  state.bank = { gold: 0, items: [] };
  return { discipline, seed, control, state, pendingSales, clock: { sql: 0, active: 0, travel: 0, recovery: 0, death: 0 }, regions: [] };
}

function trialPack(journey, r, checkpoint, block) {
  const pack = [];
  for (let i = 0; i < repeats; i++) {
    const seed = randomSeed(journey.seed, r, i, 100 + block);
    const results = trialKinds.map(kind => {
      const state = trialState(journey, kind, r);
      const result = runBattle({ ...battlePolicy, state, entity: regions[r][kind], seed,
        tactics: tactics[journey.discipline], elapsedStartSeconds: totalSeconds(journey.clock), generation: -1 });
      return fightReceipt(result);
    });
    pack.push({ seed, keeper: results[0], dojo: results[1] });
  }
  return { checkpoint, wins: Object.fromEntries(trialKinds.map(kind => [kind, pack.filter(row => row[kind].status === 'win').length])),
    bothWon: pack.filter(row => trialKinds.every(kind => row[kind].status === 'win')).length, pack };
}

function trialState(journey, kind, r) {
  if (!journey.control || kind !== 'dojo' || r === 1) return journey.state;
  // The sightseeing control cannot win earlier ranks. Offer its isolated copy the
  // preceding bout receipt so that its combat ability, rather than access, is measured.
  const state = structuredClone(journey.state);
  state.dj ||= {};
  for (let prior = 1; prior < r; prior++) state.dj[prior] = { ...state.dj[prior], ranked: true };
  return state;
}

function fightReceipt(result) {
  return { status: result.status, reason: result.reason, damage: result.damageTaken, heals: result.heals,
    queries: result.queries, wrong: result.wrong, timeSeconds: round(elapsedBattle(result)), gold: result.gold, skillGain: result.skillGain };
}

function runRegion(journey, r, saves) {
  const { seed, discipline, clock } = journey;
  const region = regions[r];
  const goldAtEntry = journey.state.gold;
  const bankAtEntry = journey.state.bank.gold;
  const timeAtEntry = { ...clock };
  const earned = { huntGold: 0, trialGold: 0, lessonGold: 0, sales: 0, draughtCost: 0, restCost: 0, gearCost: 0, estateCost:0,
    ...(fullCampaign && { enchantCost: 0 }) };
  const stages = { firstKeeper: null, firstDojo: null, ready: null };
  const checkpoints = [];
  const hunts = [];
  const firstBattleWins = new Set();
  let serial = 0, trips = 0, killCount = 0, deathCount = 0, lessons = 0, questMistakes = 0, huntSeconds = 0, serviceVisits = 0;
  const recovery = { queries: 0, wrong: 0, activeSeconds: 0, sqlSeconds: 0 };
  const finds = Object.fromEntries(['hunt', 'lesson', 'keeper', 'store', ...(fullCampaign ? ['examiner'] : [])].map(source => [source, {
    rarity: {}, baseRarity: {}, enchantmentLevel: {}, matchingMagic:{}, ordinaryRarePlus:0, ...(fullCampaign && { named: {} }),
  }]));
  journey.state.region = r;

  function spend(amount, kind) {
    const s = journey.state;
    assert(s.gold + s.bank.gold >= amount);
    if (s.gold < amount) {
      const shortfall = amount - s.gold;
      s.bank.gold -= shortfall;
      s.gold += shortfall;
    }
    s.gold -= amount;
    earned[kind] += amount;
  }

  function restock() {
    const s = journey.state;
    s.gold += journey.pendingSales;
    earned.sales += journey.pendingSales;
    journey.pendingSales = 0;
    if (s.hp < Progression.maxHp(s) && s.gold + s.bank.gold >= 3 * r) {
      spend(3 * r, 'restCost');
      s.hp = Progression.maxHp(s);
    }
    while (s.tonics < 3 && s.gold + s.bank.gold >= 10 * r) {
      spend(10 * r, 'draughtCost');
      s.tonics++;
    }
    recoverMana();
  }

  function recoverMana(fieldPull = false) {
    const s = journey.state;
    const maximum = Progression.maxMana(s);
    const threshold = fieldPull && recoveryPolicy !== 'previous' ? maximum / 2 : maximum;
    if (s.mana < threshold) {
      const result = recoverBetween(s, { ...battlePolicy, seed: randomSeed(seed, r, serviceVisits++, 8),
        elapsedStartSeconds: totalSeconds(clock), previousRecovery: recoveryPolicy !== 'candidate' });
      for (const key of Object.keys(recovery)) recovery[key] += result[key];
      clock.sql += result.sqlSeconds;
      clock.recovery += result.activeSeconds;
    }
    const staminaWait = (Progression.maxStamina(s) - s.stamina) / LiveCombat.RULES.staminaRecovery;
    if (staminaWait > 0) {
      clock.recovery += staminaWait;
      s.stamina = Progression.maxStamina(s);
    }
  }

  function collect(it, rng, source) {
    const bag = finds[source];
    bag.rarity[it.rarity] = (bag.rarity[it.rarity] || 0) + 1;
    const base=it.equipment?.baseRarity||it.rarity;
    bag.baseRarity[base]=(bag.baseRarity[base]||0)+1;
    if(!it.huntFind&&it.slot!=='relic'&&['rare','epic','legendary'].includes(it.rarity))bag.ordinaryRarePlus++;
    const magic = it.equipment?.enchantment?.level;
    if(magic&&it.slot==='weapon'&&!it.huntFind){
      const key=it.w===discipline?'own'+magic:'other'+magic;
      bag.matchingMagic[key]=(bag.matchingMagic[key]||0)+1;
    }
    if (magic) bag.enchantmentLevel[magic] = (bag.enchantmentLevel[magic] || 0) + 1;
    if (fullCampaign && it.huntFind) bag.named[it.huntFind] = (bag.named[it.huntFind] || 0) + 1;
    journey.pendingSales += equipIfBetter(journey.state, discipline, it, rng);
  }

  function townLessons() {
    const s = journey.state;
    const allLessons = Content.CONTRACTS.filter(x => x.r === r);
    const planned = allLessons.slice(0, Math.ceil(allLessons.length / 2));
    for (const [index, contract] of planned.entries()) {
      if (s.done[contract.id]) continue;
      const rng = itemRuntime(s, randomSeed(seed, r, index, 2));
      let submits = 1;
      while (rng.random() < battlePolicy.wrongRate) submits++;
      clock.sql += battlePolicy.querySeconds * submits;
      questMistakes += submits - 1;
      const gold = Math.round((15 * r + 10) * (submits === 1 ? 1.2 : 1) * (1 + rng.bonus('gold') / 100));
      s.gold += gold;
      earned.lessonGold += gold;
      s.done[contract.id] = true;
      s.mats[r] = (s.mats[r] || 0) + 1;
      if (rng.random() < .3) collect(rng.makeItem(rng.rollRarity(rng.luck()), r), rng, 'lesson');
      lessons++;
    }
  }

  function shop() {
    const s = journey.state;
    const rng = itemRuntime(s, randomSeed(seed, r, 0, 3));
    for (const it of rng.stall().stock) {
      if (it.slot === 'weapon' && it.w !== discipline) continue;
      const gear = worn(s);
      const cost = rng.price(it);
      if (s.gold + s.bank.gold - cost >= 26 * r && gearValue([...gear.filter(w => w.slot !== it.slot), it]) > gearValue(gear)) {
        spend(cost, 'gearCost');
        collect(it, rng, 'store');
      }
    }
  }

  function workbench() {
    if (r <= 2 || !useWorkbench || journey.control) return;
    const s = journey.state;
    for (const [slot, preferred] of [['weapon', 'power'], ['armor', 'protection']]) {
      let item = s.inv.find(candidate => s.eq[slot] === candidate.id);
      if (!item || item.unique) continue;
      const effect = item.equipment?.enchantment?.id ?? preferred;
      const options = () => ({ circle: r, gold: Math.max(0, s.gold + s.bank.gold - 33 * r), mats: s.mats });
      for (let result = Equipment.applyEnchantment(item, effect, options()); result.ok;
        result = Equipment.applyEnchantment(item, effect, options())) {
        spend(result.quote.gold, 'enchantCost');
        s.mats = result.mats;
        s.inv = s.inv.map(candidate => candidate.id === item.id ? result.item : candidate);
        item = result.item;
      }
    }
  }

  function fight(target, kind, rngStep) {
    recoverMana(kind === 'hunt');
    const startSeconds = totalSeconds(clock);
    const field = kind === 'hunt';
    const id = ++serial;
    const previousRanks = journey.state.dj;
    const result = runBattle({ ...battlePolicy, state: trialState(journey, kind, r), entity: target,
      seed: randomSeed(seed, r, rngStep, { hunt: 4, keeper: 6, dojo: 7, examiner: 9 }[kind]),
      tactics: tactics[discipline], elapsedStartSeconds: startSeconds, keepDungeonProgress: true,
      requireBossAccess: target.kind === 'boss' });
    journey.state = result.state;
    if (journey.control && kind === 'dojo' && r > 1) {
      const localRank = result.state.dj?.[r];
      journey.state.dj = { ...previousRanks, ...(localRank && { [r]: localRank }) };
    }
    clock.active += result.activeSeconds;
    clock.sql += result.sqlSeconds;
    const s = journey.state;
    if (result.status === 'win') {
      earned[field ? 'huntGold' : 'trialGold'] += result.gold;
      const rng = itemRuntime(s, randomSeed(seed, r, id, 5));
      for (const [key, n] of Object.entries(result.loot.mats || {})) s.mats[key] = (s.mats[key] || 0) + n;
      if (result.loot.sigils) s.mats.sigil = (s.mats.sigil || 0) + result.loot.sigils;
      for (const item of result.loot.items || []) collect(item, rng, kind);
    } else if (result.status === 'death') {
      // This model recovers the corpse before expiry. It keeps the inventory and purse.
      deathCount++;
      clock.death += approachSeconds.afterDeath;
      s.hp = Math.min(20, Progression.maxHp(s));
      restock();
    }
    return result;
  }

  function snapshot() {
    const s = journey.state;
    const spendable = s.gold + s.bank.gold;
    assert.equal(spendable, goldAtEntry + bankAtEntry + earned.huntGold + earned.trialGold + earned.lessonGold + earned.sales -
      earned.draughtCost - earned.restCost - earned.gearCost - earned.estateCost - (earned.enchantCost ?? 0));
    const scopedClock = Object.fromEntries(Object.entries(clock).map(([key, value]) => [key, round(value - timeAtEntry[key])]));
    return { trips, kills: killCount, gold: spendable, ...(fullCampaign && { purse: s.gold, bankGold: s.bank.gold }),
      netGold: spendable - goldAtEntry - bankAtEntry, ...earned, deaths: deathCount,
      minutes: round(totalSeconds(scopedClock) / 60), huntMinutes: round(huntSeconds / 60),
      campaignMinutes: round(totalSeconds(clock) / 60), clock: scopedClock, skill: s.sk[discipline], hp: s.hp,
      tonics: s.tonics, gear: gearReceipt(s), recovery: { ...recovery }, finds: structuredClone(finds) };
  }

  const catalog=require('./catalog.cjs');
  const groups=[region.surface.concat(catalog.opponents().filter(a=>a.region===r&&a.place==='lair'&&!a.special&&a.hostile).map(a=>catalog.entity(a.id))),...region.dungeon.map(pool=>pool.filter(o=>!o.entity.mastery).map(o=>o.entity))];
  const setbacks=new Map();
  let lastDeepLoss=-2;
  function chooseTargets(){
    if(huntStyle==='casual'){
      const roll=randomSeed(seed,r,trips,804)/4294967296;
      const choice=roll<.25?'outdoors':roll<.4 && trips-lastDeepLoss>1?'deep':'guided';
      const alternatives=choice==='outdoors'?groups[0]:choice==='deep'?groups.at(-1):[];
      const pool=alternatives.filter(e=>Dungeons.combatProfile(e).hostile && (!e.inst?.dungeon||DungeonProgress.alive(DungeonProgress.ensure(journey.state,r,'day-'+Math.floor(totalSeconds(clock)/86400)),e,1+Math.round(1000*totalSeconds(clock)))));
      if(pool.length)return {place:choice==='deep'?'dungeon':'surface',pool,choice};
    }
    const skill=journey.state.sk[discipline], preferred=trips%2===0?'surface':'dungeon';
    const compare=(e)=>{
      const p=Dungeons.combatProfile(e), gap=p.trainingDifficulty-skill, phase=(gap-8)/(gap<8?28:12);
      // Same route policy for both curves. Withdraw from repeatedly losing matchups.
      return Math.abs(phase)>=1||!p.hostile?0:Progression.practiceMatch(skill,p.trainingDifficulty??p.diff).weight/(1+(setbacks.get(e.name)||0)*2);
    };
    const pools=groups.map((g,i)=>{
      const ready=g.filter(e=>!e.inst?.dungeon||DungeonProgress.alive(DungeonProgress.ensure(journey.state,r,'day-'+Math.floor(totalSeconds(clock)/86400)),e,1+Math.round(1000*totalSeconds(clock))));
      const best=Math.max(0,...ready.map(compare));
      const place=i?'dungeon':'surface';
      return {place,rank:best*(place===preferred?1:.8),pool:ready.filter(e=>compare(e)>0&&compare(e)>=best*.7)};
    }).filter(g=>g.pool.length).sort((a,b)=>b.rank-a.rank);
    return pools[0]??{place:'surface',pool:region.surface};
  }
  function dungeonPool() {
    if (r <= 2) return region.earlyFloor;
    const skill = journey.state.sk[discipline];
    const eligible = ({ profile }) => profile.circle >= Math.max(1, r - 1) &&
      (profile.ceiling ?? Progression.combatCeilings[profile.circle]) > skill;
    const onTier = region.dungeon.map(roster => roster.filter(eligible));
    return onTier.find(roster => roster.length >= battlesPerOuting)
      ?? onTier.find(roster => roster.length) ?? region.dungeon.find(roster => roster.length);
  }

  const lastPoint={starts:0,kills:0};
  function outing() {
    const started = totalSeconds(clock);
    const legacyPlace=trips%2===0?'surface':'dungeon';
    const {place,pool,choice}=huntStyle?chooseTargets():{place:legacyPlace,pool:legacyPlace==='surface'?region.surface:dungeonPool().map(row=>row.entity)};
    trips++;
    travel(journey, approachSeconds[place] + (place === 'dungeon' ? 45 * pool[0].floor : 0));
    for (let i = 0; i < battlesPerOuting; i++) {
      travel(journey, approachSeconds.betweenFights);
      const seedStep = (trips - 1) * battlesPerOuting + i;
      const target = pool[(i+(huntStyle?trips-1:0)) % pool.length];
      if (target.inst?.dungeon) {
        const t = totalSeconds(clock);
        const progress = DungeonProgress.ensure(journey.state, r, 'day-' + Math.floor(t / 86400));
        if (!DungeonProgress.alive(progress, target, 1 + Math.round(t * 1000))) continue;
      }
      const beforeHunt=journey.state.sk[discipline];
      const result = fight(target, 'hunt', seedStep);
      if(beforeHunt>=99&&beforeHunt<100){
        lastPoint.starts++;
        if(result.status==='win')lastPoint.kills++;
      }
      if(choice==='deep'&&result.status!=='win')lastDeepLoss=trips-1;
      if(result.status!=='win')setbacks.set(target.name,1+(setbacks.get(target.name)||0));
      hunts.push({ trips, place, name: target.name, ...(fullCampaign && { floor: target.floor }), ...fightReceipt(result) });
      if (result.status !== 'win') break;
      killCount++;
      if (journey.state.hp < Progression.maxHp(journey.state) * .55 && !journey.state.tonics) break;
    }
    restock();
    workbench();
    huntSeconds += totalSeconds(clock) - started;
  }

  townLessons();
  restock();
  shop();
  restock();
  workbench();
  for (let index = 0; index <= (journey.control ? 0 : maxOutings); index++) {
    if (index) outing();
    const checkpoint = snapshot();
    const before = huntStyle ? {bothWon:0} : trialPack(journey, r, index, 0);
    const confirmation = before.bothWon >= threshold ? trialPack(journey, r, index, 1) : null;
    const readyNow = confirmation?.bothWon >= threshold && !stages.ready;
    if (readyNow) stages.ready = checkpoint;
    for (const [label, capture] of [['arrival', index === 0], ['ready', readyNow]]) {
      if (!journey.control && capture) saves.push({ discipline, seed, r, stage: label, state: structuredClone(journey.state),
        snapshot: checkpoint, elapsedSeconds: totalSeconds(clock) });
    }
    const actual = {};
    for (const kind of trialKinds) {
      if(firstBattleWins.has(kind)||huntStyle&&journey.state.sk[discipline]<SliceTrials.profile(r,kind).opposed-6)continue;
      restock();
      travel(journey, approachSeconds[kind]);
      const ready = snapshot();
      const result = fight(region[kind], kind, index);
      actual[kind] = { ...fightReceipt(result), before: ready, after: snapshot() };
      if (result.status === 'win') {
        firstBattleWins.add(kind);
        stages[kind === 'keeper' ? 'firstKeeper' : 'firstDojo'] = { ...ready,
          afterMinutes: actual[kind].after.minutes, battle: fightReceipt(result) };
      }
    }
    restock();
    checkpoints.push({ index, ...checkpoint, before, confirmation, actual });
    if ((huntStyle||stages.ready) && firstBattleWins.size === trialKinds.length) break;
  }
  let examiner = null;
  if (fullCampaign && !journey.control && firstBattleWins.size === trialKinds.length &&
    (r < 8 || regionIds.slice(0, 7).every(prior => journey.state.boss[prior]))) {
    const attempts = [];
    const before = snapshot();
    for(let attempt=0;attempt<(huntStyle?maxOutings+1:5)&&(!huntStyle||attempt===0||trips<maxOutings);attempt++){
      if(huntStyle&&attempt)outing();
      restock();
      travel(journey, approachSeconds.keeper);
      const result = fight(region.examiner, 'examiner', attempt);
      attempts.push(fightReceipt(result));
      if (result.status === 'win') break;
    }
    restock();
    examiner = { attempts, before, after: snapshot(), won: !!journey.state.boss[r] };
  }
  const story=snapshot();
  if(huntStyle&&r===8&&examiner?.won)
    while(journey.state.sk[discipline]<100&&trips<maxOutings)outing();
  if(estateSpending&&r>=2&&examiner?.won){
    const purchase=[4400,500,10000,18000,28000,90000][journey.estateTier||0];
    if(purchase&&journey.state.gold+journey.state.bank.gold>=purchase+80*r) {
      spend(purchase,'estateCost');
      journey.estateTier=(journey.estateTier||0)+1;
      journey.estateSpent=(journey.estateSpent||0)+purchase;
    }
  }
  if (fullCampaign && !journey.control) {
    const reserve = 33 * Math.min(8, r + 1);
    const deposit = Math.max(0, journey.state.gold - reserve);
    journey.state.gold -= deposit;
    journey.state.bank.gold += deposit;
  }
  journey.regions.push({ lastPoint,story,estateSpent:journey.estateSpent||0,r,goldAtEntry, lessons, questMistakes, stages, checkpoints, hunts, exit: snapshot(),
    keeperDefeated: !!journey.state.dungeons?.[r]?.storyKeeper, ...(fullCampaign && { bankAtEntry, examiner }) });
}

function runCampaign(discipline, seed, control, saves) {
  const journey = newCampaign(discipline, seed, control);
  for (const r of regionIds) {
    if (r > 1) travel(journey, approachSeconds.road);
    runRegion(journey, r, saves);
    for (const row of journey.regions) {
      assert.equal(!!journey.state.dungeons?.[row.r]?.storyKeeper, !!row.stages.firstKeeper,
        'Keeper result differs from dungeon save after region ' + r);
      assert.equal(!!journey.state.dj?.[row.r]?.ranked, !!row.stages.firstDojo,
        'Ranked result differs from dojo save after region ' + r);
    }
    const { stages } = journey.regions.at(-1);
    if(!control&&(!stages.firstKeeper||!stages.firstDojo||huntStyle&&!journey.regions.at(-1).examiner?.won))break;
  }
  if (fullCampaign && journey.regions.at(-1)?.r === 8 && !control) {
    const last = journey.regions.at(-1);
    assert.equal(!!last.examiner?.won, !!journey.state.won, 'Council result differs from the earned ending flag');
  }
  return journey.regions;
}

function percentile(values, p) {
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)] ?? null;
}

function distribution(values) {
  return { ...(fullCampaign && { p10: percentile(values, .1), p90: percentile(values, .9) }),
    p25: percentile(values, .25), median: percentile(values, .50), p75: percentile(values, .75) };
}

function aggregate(rows) {
  function fightStats(fights) {
    const wins = fights.filter(row => row.status === 'win');
    return { starts: fights.length, wins: wins.length,
      deaths: fights.filter(row => row.status === 'death').length,
      losses: fights.filter(row => row.status === 'loss').length,
      escapes: fights.filter(row => row.status === 'escape').length,
      timeouts: fights.filter(row => row.status === 'timeout').length,
      meanDamage: fights.length ? round(fights.reduce((sum, row) => sum + row.damage, 0) / fights.length) : null,
      meanHealsOnWin: wins.length ? round(wins.reduce((sum, row) => sum + row.heals, 0) / wins.length) : null,
      medianQueries: percentile(fights.map(row => row.queries), .5),
      medianSeconds: percentile(fights.map(row => row.timeSeconds), .5) };
  }
  function probeStats(packs) {
    return { starts: packs.length, both: packs.filter(row => trialKinds.every(kind => row[kind].status === 'win')).length,
      ...Object.fromEntries(trialKinds.map(kind => [kind, fightStats(packs.map(row => row[kind]))])) };
  }
  function milestone(name) {
    const reached = rows.flatMap(region => region.stages[name] ? [region.stages[name]] : []);
    return { reached: reached.length, censored: rows.length - reached.length, ...Object.fromEntries(
      ['trips', 'kills', 'minutes', 'huntMinutes', 'campaignMinutes', 'skill', 'netGold', 'gold', 'huntGold', 'sales', 'draughtCost', 'deathCount',
        ...(fullCampaign ? ['gearCost', 'enchantCost', 'restCost'] : [])]
        .map(k => [k, distribution(reached.map(row => row[k === 'deathCount' ? 'deaths' : k]))])),
      weaponDamage: distribution(reached.map(row => row.gear.weaponDamage)), armor: distribution(reached.map(row => row.gear.armor)),
      ...(fullCampaign && {
        bankGold: distribution(reached.map(row => row.bankGold)),
        weaponMagic: distribution(reached.map(row => row.gear.items.find(item => item.slot === 'weapon')?.enchant ?? 0)),
        bodyMagic: distribution(reached.map(row => row.gear.items.find(item => item.slot === 'armor')?.enchant ?? 0)),
      }),
      gearSlots: distribution(reached.map(row => row.gear.slots)), completedMinutes: distribution(reached.flatMap(row => row.afterMinutes == null ? [] : [row.afterMinutes])),
      recoveryQueries: distribution(reached.map(row => row.recovery.queries)), recoveryWrong: distribution(reached.map(row => row.recovery.wrong)),
      finds: Object.fromEntries(['hunt','lesson','keeper','store', ...(fullCampaign ? ['examiner'] : [])].map(source => [source,
        Object.fromEntries(['rarity','enchantmentLevel', ...(fullCampaign ? ['named'] : [])].map(key => [key, reached.reduce((bag, row) => {
          for (const [value, count] of Object.entries(row.finds[source][key])) bag[value] = (bag[value] || 0) + count;
          return bag;
        }, {})]))])) };
  }
  const ready = rows.filter(region => region.stages.ready);
  const arrival = rows.flatMap(region => region.checkpoints[0].before.pack);
  const confirmation = ready.flatMap(region => region.checkpoints[region.stages.ready.trips].confirmation.pack);
  return { campaigns: rows.length, arrival: probeStats(arrival), hunt: fightStats(rows.flatMap(region => region.hunts)),
    allActual: Object.fromEntries(trialKinds.map(kind => [kind, fightStats(rows.flatMap(region =>
      region.checkpoints.flatMap(checkpoint => checkpoint.actual[kind] ? [checkpoint.actual[kind]] : [])))])),
    reachedBothActual: rows.filter(r => r.stages.firstKeeper && r.stages.firstDojo).length,
    firstKeeper: milestone('firstKeeper'), firstDojo: milestone('firstDojo'), ready: milestone('ready'),
    ...(fullCampaign && {
      examiner: { qualified: rows.filter(row => row.examiner).length, won: rows.filter(row => row.examiner?.won).length,
        ...fightStats(rows.flatMap(row => row.examiner?.attempts ?? [])) },
    }),
    readinessConfirmation: confirmation.length ? probeStats(confirmation) : null,
    end: Object.fromEntries(['kills', 'trips', 'minutes', 'huntMinutes', 'campaignMinutes', 'skill', 'gold'].map(k =>
      [k, distribution(rows.map(row => row.exit[k]))])) };
}

function sourceFingerprint() {
  const dir = path.join(root, 'game/src');
  const hashes = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(file => {
    return [file, createHash('sha256').update(fs.readFileSync(path.join(dir, file))).digest('hex')];
  });
  return createHash('sha256').update(JSON.stringify(hashes)).digest('hex');
}

if(huntStyle){
  const receipt=[];
  for(const discipline of disciplines)for(let i=0;i<samples;i++){
    const seed=firstSeed+i;
    const regions=runCampaign(discipline,seed,false,[]);
    const rows=regions.map(x=>({r:x.r,clear:!!x.examiner?.won,lastPoint:x.lastPoint,exit:x.exit,
      story:x.story,estateSpent:x.estateSpent,quarry:Object.fromEntries(
        Object.entries(Object.groupBy(x.hunts,h=>h.name)).map(([name,hunts])=>[name,
          {starts:hunts.length,wins:hunts.filter(h=>h.status==='win').length}]))}));
    receipt.push({discipline,seed,rows});
    console.log(huntStyle,discipline,seed,rows.map(r=>[r.exit.trips,r.exit.skill,r.clear].join('/')).join(' '));
  }
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,receipt.map(row=>JSON.stringify(row)).join('\n')+'\n');
  fs.writeFileSync(output+'.meta.json',JSON.stringify({revision:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
    source:sourceFingerprint(),huntStyle,estateSpending,firstSeed,samples,disciplines,startingSkill,regionCount,battlePolicy,battlesPerOuting})+'\n');
  process.exit(0);
}
const started = process.hrtime.bigint();
const runtimeSha256 = sourceFingerprint();
const raw = [];
const saves = [];
const summary = {};
for (const discipline of disciplines) {
  const rows = [];
  for (let i = 0; i < samples; i++) {
    const seed = firstSeed + i;
    const earned = runCampaign(discipline, seed, false, saves);
    const control = runCampaign(discipline, seed, true, saves);
    rows.push({ discipline, seed, earned, control });
  }
  raw.push(...rows);
  summary[discipline] = Object.fromEntries(regionIds.map(r => [r, {
    allStarts: samples,
    earned: aggregate(rows.flatMap(row => row.earned.slice(r - 1, r))), control: aggregate(rows.map(row => row.control[r - 1]))
  }]));
  console.log(discipline, 'readiness', regionIds.map(r => summary[discipline][r].earned.ready.reached + '/' + samples).join(', '));
}
const meta = {
  revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  runtimeSha256, sourceChangedDuringRun: sourceFingerprint() !== runtimeSha256,
  seed: firstSeed, regionCount, campaignsPerBuild: samples, repeatsPerBlock: repeats, maxOutings, recoveryPolicy,
  battlesPerOuting, policy: battlePolicy, tactics, readiness: { winFraction: reliability, threshold, confirmation: 'independent seed block' },
  approachSeconds, elapsedSeconds: round(Number(process.hrtime.bigint() - started) / 1e9),
  model: { huntMinutes: 'Time in ordinary hunting outings, including their travel, between pulls, recovery and replenishment.',
    minutes: 'Elapsed in the current region before the milestone; first-win completedMinutes also includes the winning fight.',
    campaignMinutes: 'Elapsed from the post-intro Tallyport fixture through this milestone, including the road.',
    dojo: 'Authored ground-floor footprint, walls and solid props, starting one tile south of the master. Students and upper floor omitted.',
    fields: 'One encounter at a time in open dry ground. Dungeon targets and death/respawn ledger come from authored floors. Later dungeon outings seek the earliest useful floor.',
    earnedTravel: 'Continue only after the actual keeper and dojo wins. The zero-hunt control can still walk onward and uses disposable prior rank fixtures for combat probes.',
    startingSkill, startingState: '55 gold (30 plus 25 from the introductory lesson), Tamsin uncommon weapon; fencing/archery are warrior specialist substitutions.',
    preparation: 'First half of regional exercise catalogue (including two already-paid intro exercises), one real stall stock, no paid lessons or techniques.',
    workbench: useWorkbench ? 'From region III, quote and apply affordable weapon and body enchants with earned materials while protecting the service reserve.'
      : 'Enchantments come from drops and purchased gear. No workbench crafting.',
    culling: 'Eight fights per outing with early return on loss or depleted healing. Keeper and dojo retry once per checkpoint until first wins.',
    town: 'Restore health for 3×Circle when needed; replenish up to three draughts at 10×Circle each. Weak gear is sold at the next vendor visit.',
    recovery: 'Safe mana recovery runs the native recovery action with the usual SQL question time and independent mistake draws. Stamina regenerates during walking and waits.',
    finds: 'Regional item finds are counted at pickup even when the item is later sold. Purchases are separate, and the Tamsin gift is excluded.',
    corpseRecovery: 'An ordinary death adds three modeled minutes and preserves gold and inventory on successful body retrieval.',
    bank: fullCampaign ? 'Deposit excess over the next region service reserve at departure. Withdraw for purchases and supplies as needed.' : 'No bank transfers in the two-region comparison.',
    examiner: fullCampaign ? 'After beating both local challenges, make up to five attempts on the live Examiner. Council requires all seven earned marks and the last rank.' : 'Examiners excluded.' },
  keeperFloors: Object.fromEntries(regionIds.map(r => [r, regions[r].keeper.floor + 1])),
  route: Object.fromEntries(regionIds.map(r => [r, {
    surface: [...new Set(regions[r].surface.map(e => e.name))],
    dungeon: [...new Set((r <= 2 ? regions[r].earlyFloor : regions[r].dungeon.flat()).map(row => row.entity.name))],
  }])),
};
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify({ meta, summary }, null, 2) + '\n');
fs.writeFileSync(output.replace(/\.json$/, '') + '.jsonl', raw.map(row => JSON.stringify(row)).join('\n') + '\n');
fs.writeFileSync(output.replace(/\.json$/, '') + '-saves.jsonl', saves.map(row => JSON.stringify(row)).join('\n') + '\n');
console.log('Wrote', raw.length, 'earned and control campaign pairs to', output, 'in', meta.elapsedSeconds, 'seconds.');
