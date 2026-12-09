'use strict';

const assert = require('node:assert/strict');
const Engine = require('./engine.cjs');
const Catalog = require('./catalog.cjs');
const Study = require('./study.cjs');
const Levels = require('../../src/character_levels');
const Rewards = require('../../src/advancement_rewards');
const Equipment = require('../../src/equipment_rules');
const Progression = require('../../src/progression');

const defaults = {opponent:'b401', discipline:'swords', skill:40, kit:'leather', start:'normal',
  tactics:'stand', heal:'bandage', healThreshold:.5, bandages:4, wrongRate:.5, mistake:'wrong'};
const fields = new Set([...Object.keys(defaults), 'label', 'study', 'target', 'service', 'character', 'variant',
  'technique', 'tonics', 'gold', 'gearSeed', 'enchantment', 'startTiles', 'startSide', 'level']);

function validateActor(actor) {
  const sheet = Levels.view(actor);
  assert(sheet.ok, 'Invalid current-era character: ' + sheet.code);
  assert(actor.hp > 0, 'Supply a living character');
  for (const [slot, id] of Object.entries(actor.eq)) {
    if (!id) continue;
    const item = actor.inv.find(it => it.id === id && it.slot === slot);
    assert(item && Rewards.equipLevel(item, Equipment.materialOf(item)) <= sheet.level, 'Ineligible equipped ' + slot);
  }
  return actor;
}

function character(c) {
  if (c.character) return validateActor(structuredClone(c.character));
  assert(Number.isInteger(c.skill) && c.skill >= 0 && c.skill <= 120, 'Use a whole rank from 0 to 120');
  const actor = Engine.makeCharacter(c);
  const preset = c.discipline === 'magery' ? 'mage' : c.discipline === 'fencing' ? 'thief' : 'warrior';
  const era = Levels.newProgression(preset);
  if (c.discipline === 'archery') delete era.sk.swords;
  era.sk[c.discipline] = c.skill;
  const gearFloor = Math.max(1,...actor.inv.map(item => Rewards.equipLevel(item,Equipment.materialOf(item))));
  const row = Levels.table.find(r => r.individualSkill >= c.skill && r.level >= gearFloor &&
    r.ordinarySkills >= Object.values(era.sk).reduce((sum,n) => sum+n,0) && (c.level === undefined || c.level === r.level));
  assert(row, 'Requested level cannot support this loadout');
  era.progression.xp = row.totalXp;
  era.progression.unlockedCap = Math.max(50, Math.ceil(row.level/5)*5);
  if (c.skill > 100) era.progression.skillScrolls[c.discipline] = Math.ceil(c.skill/5)*5;
  Object.assign(actor, era, {path:preset, region:1, tut:3, done:{}, seen:{}, bank:{gold:0,items:[]}});
  actor.hp = Progression.maxHp(actor);
  actor.mana = Progression.maxMana(actor);
  actor.stamina = Progression.maxStamina(actor);
  return validateActor(actor);
}

function scenario(input) {
  assert(input && typeof input === 'object' && !Array.isArray(input), 'Expected scenario object');
  for (const key of Object.keys(input)) assert(fields.has(key),'Unknown scenario field: '+key);
  const c = {...defaults, ...input};
  if (c.character) {
    for (const key of ['skill','kit','variant','enchantment','gearSeed','gold','bandages','tonics','level']) {
      assert(!Object.hasOwn(input,key), 'Character snapshot owns ' + key);
    }
    const actor = validateActor(c.character);
    const weapon = actor.inv.find(it => it.id === actor.eq.weapon);
    const discipline = weapon?.w || 'swords';
    assert(!input.discipline || input.discipline === discipline, 'Discipline differs from equipped weapon');
    Object.assign(c, {discipline, skill:actor.sk[discipline] || 0, kit:'character', bandages:actor.bandages});
  }
  assert(['encounter','hunt'].includes(c.study || 'encounter'), 'Unknown study');
  assert(['routine','challenge'].includes(c.target || 'challenge'), 'Unknown encounter target');
  assert(['field','town'].includes(c.service || 'field'), 'Unknown service');
  Catalog.entity(c.opponent);
  return c;
}

function battle(c, state, world, seed, options, extra={}) {
  const entity = Catalog.entity(c.opponent);
  const result = Engine.runBattle({...c,...extra, entity, state, world, seed, gradeProfiles:options.gradeProfiles, querySeconds:options.querySeconds});
  result.xp = result.state.progression.xp - state.progression.xp;
  return result;
}

function encounter(c, options, trace=false) {
  const actor = character(c);
  const trials = [], pairs = [];
  let sample, skillGain = 0;
  const drops = {items:0, scrolls:0, materials:0};
  const grades = {}, actions = {};
  let mistakes = 0, commits = 0;
  for (let i=0;i<(options.trials ?? 1000);i++) {
    const seed = options.seed+i;
    const {state, world, loot, events, ...t} = battle(c, actor, {}, seed, options, {trace:trace && i===0});
    if (events) sample = {seed, ...t, events, loot};
    skillGain += t.skillGain;
    mistakes += t.mistakes;
    commits += t.commits;
    for (const [key, count] of Object.entries(t.grades)) grades[key] = (grades[key] || 0) + count;
    for (const [key, count] of Object.entries(t.actionCounts)) actions[key] = (actions[key] || 0) + count;
    if (loot?.items?.length) drops.items++;
    if (loot?.scrolls?.length) drops.scrolls++;
    if (loot && Object.values(loot.mats || {}).some(n => n > 0)) drops.materials++;
    trials.push(t);
    pairs.push({seed,status:t.status});
  }
  const stats = Study.summarize(trials);
  return {pairs, sample, row:{case:c, level:Levels.view(actor).level, effectiveRank:actor.sk[c.discipline] || 0,
    loadout:actor.inv.filter(item => actor.eq[item.slot] === item.id),
    xpPer100Queries:stats.queries.mean ? 100 * stats.xp.mean / stats.queries.mean : null,
    skillPer100Queries:stats.queries.mean ? 100 * skillGain / (stats.n * stats.queries.mean) : null,
    winsWithDrops:drops, grades, actions, mistakes, commits, openingRange:trials[0].openingRange, ...stats, difficulty:Study.gradeDifficulty(stats), balance:Study.gradeBalance(stats,options.policy[c.target || 'challenge'])}};
}

function hunt(c, options) {
  const actor = character(c);
  const sessions = [];
  const region = Catalog.opponents().find(e => e.id === c.opponent).region;
  for (let trial=0;trial<(options.trials ?? 160);trial++) {
    let world = {}, spent = 0, foreground = 0;
    const result = Study.runHunt({seed:options.seed+trial,initialState:actor,betweenSeconds:5,
      run({state,seed,index,remainingSeconds}) {
        let travel = 0;
        if (c.service==='town' && index>0 && index%5===0) {
          travel=Math.min(60,remainingSeconds);
          if (travel===remainingSeconds) return {status:'timeout',activeSeconds:travel,sqlSeconds:0,queries:0,gold:0,heals:0,damageTaken:0,xp:0,state};
          const price=3*region;
          if (state.hp<Progression.maxHp(state) && state.gold>=price) {
            state.hp=Progression.maxHp(state); state.gold-=price; spent+=price;
          }
          if (state.bandages<4 && state.gold>=price) {
            state.bandages+=5; state.gold-=price; spent+=price;
          }
        }
        const fight=battle(c,state,world,seed,options,{remainingSeconds:remainingSeconds-travel,
          generation:index, foregroundStartSeconds:foreground+travel,elapsedStartSeconds:7200-remainingSeconds+travel});
        world=fight.world;
        foreground+=fight.activeSeconds+travel+5;
        fight.activeSeconds+=travel;
        return fight;
      }});
    sessions.push({...result,spent});
  }
  const summary=Study.summarizeHunts(sessions,options.policy.hunt);
  return {case:c, ...summary, netGoldPerScheduledHour:summary.goldPerScheduledHour-
    sessions.reduce((sum,s)=>sum+s.spent,0)/(2*sessions.length),sessions};
}

module.exports={scenario,character,encounter,hunt};
