'use strict';

const assert = require('node:assert/strict');
const Engine = require('./engine.cjs');
const Catalog = require('./catalog.cjs');
const Study = require('./study.cjs');
const Levels = require('../../src/character_levels');
const Rewards = require('../../src/advancement_rewards');
const Equipment = require('../../src/equipment_rules');
const Progression = require('../../src/progression');
const Mastery = require('../../src/sql_mastery');
const Camps = require('../../src/wilderness_camps');
const Dungeons = require('../../src/dungeons');
const Combat = require('../../src/live_combat');
const ActorRig = require('../../src/actor_rig');
const CharacterIdentity = require('../../src/character_identity');
const {invest} = require('./progression-release-support.cjs');

const defaults = {opponent:'b401', discipline:'swords', skill:40, kit:'leather', start:'normal',
  tactics:'stand', heal:'bandage', healThreshold:.5, bandages:4, wrongRate:.5, mistake:'wrong'};
const fields = new Set([...Object.keys(defaults), 'label', 'study', 'target', 'service', 'character', 'variant',
  'technique', 'tonics', 'gold', 'gearSeed', 'enchantment', 'startTiles', 'startSide', 'level',
  'reactionSeconds', 'missedWarnings', 'inputSeconds', 'stepSeconds', 'pairGroup', 'specialized', 'mastered', 'brace', 'camp',
  'routeSeconds','serviceSeconds','minRotation']);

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
  if(c.specialized) {
    const priorities=c.discipline==='magery'?[['eval',c.skill],['meditation',c.skill],['resisting',c.skill],['healing']]:
      [['tactics',c.skill],['parrying',c.skill],['anatomy',c.skill],['healing']];
    invest(actor,priorities,c.discipline==='magery'?['int','str','dex']:['str','dex','int']);
  }
  actor.hp = Progression.maxHp(actor);
  actor.mana = Progression.maxMana(actor);
  actor.stamina = Progression.maxStamina(actor);
  return validateActor(actor);
}

function scenario(input) {
  assert(input && typeof input === 'object' && !Array.isArray(input), 'Expected scenario object');
  for (const key of Object.keys(input)) assert(fields.has(key),'Unknown scenario field: '+key);
  const c = {...defaults, ...input};
  assert([c.specialized,c.mastered,c.brace].every(value=>value===undefined||typeof value==='boolean'),'Expected boolean study policies');
  assert(c.pairGroup===undefined || typeof c.pairGroup==='string'&&c.pairGroup.trim(), 'Expected a nonempty pair group');
  if (c.character) {
    for (const key of ['skill','kit','variant','enchantment','gearSeed','gold','bandages','tonics','level','specialized']) {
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
  assert(['field','town','as-needed'].includes(c.service || 'field'), 'Unknown service');
  const camps=Array.isArray(c.camp)?c.camp:[c.camp];
  assert(c.camp===undefined||c.study==='hunt'&&camps.length>=1&&camps.length<=2&&
    new Set(camps).size===camps.length&&camps.every(site=>Object.hasOwn(Camps.sites,site)),'Unknown combat camp');
  assert(camps.length<2 || Number.isFinite(c.routeSeconds)&&c.routeSeconds>0,'A camp pair needs its travel time');
  assert(c.minRotation===undefined||Number.isInteger(c.minRotation)&&c.minRotation>=1,'Invalid camp rotation threshold');
  const duration=value=>Number.isFinite(value)&&value>0;
  assert(c.serviceSeconds===undefined||duration(c.serviceSeconds)||
    c.serviceSeconds&&camps.every(site=>duration(c.serviceSeconds[site])),'Invalid town travel time');
  Catalog.entity(c.opponent);
  return c;
}

function battle(c, state, world, seed, options, extra={}) {
  const entity = Catalog.entity(c.opponent);
  const result = Engine.runBattle({...c,...extra, entity, state, world, seed, useMastery:c.mastered,
    gradeProfiles:options.gradeProfiles, querySeconds:options.querySeconds});
  result.xp = result.state.progression.xp - state.progression.xp;
  return result;
}
function studyWorld(c) {
  if(!c.mastered)return {};
  const sqlMastery=Mastery.fresh();
  for(const circle of sqlMastery.circles){
    circle.attempts=100;
    circle.recent=Array(20).fill(1);
    circle.masteredAt=1783926000000;
  }
  return {sqlMastery};
}

function encounter(c, options, trace=false) {
  const actor = character(c);
  const trials = [], pairs = [];
  let sample, skillGain = 0;
  const drops = {items:0, scrolls:0, materials:0};
  const grades = {}, actions = {}, timedAttacks={countercasts:0,stopThrusts:0,aimedShots:0,shieldBraces:0};
  let mistakes = 0, commits = 0;
  for (let i=0;i<(options.trials ?? 1000);i++) {
    const seed = options.seed+i;
    const {state, world, loot, events, ...t} = battle(c, actor, studyWorld(c), seed, options, {trace:trace && i===0});
    if (events) sample = {seed, ...t, events, loot};
    skillGain += t.skillGain;
    mistakes += t.mistakes;
    commits += t.commits;
    for (const [key, count] of Object.entries(t.grades)) grades[key] = (grades[key] || 0) + count;
    for (const [key, count] of Object.entries(t.actionCounts)) actions[key] = (actions[key] || 0) + count;
    for (const [key, count] of Object.entries(t.timedAttacks)) timedAttacks[key]+=count;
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
    winsWithDrops:drops, grades, actions, timedAttacks, mistakes, commits, openingRange:trials[0].openingRange, ...stats, difficulty:Study.gradeDifficulty(stats), balance:Study.gradeBalance(stats,options.policy[c.target || 'challenge'])}};
}

function hunt(c, options) {
  const actor = character(c);
  const sessions = [];
  const region = Catalog.opponents().find(e => e.id === c.opponent).region;
  const camps=Array.isArray(c.camp)?c.camp:c.camp?[c.camp]:[];
  const finite=camps.length?camps.flatMap(site=>Catalog.ordinaryCampSlots(site,Camps.sites[site]).slots)
    .map(Catalog.liveCampOpponent).filter(e=>e.r===region&&Dungeons.combatProfile(e).combat?.danger==='routine'):null;
  assert(!finite||finite.length,'No ordinary opportunities in the selected camp and region');
  assert(!finite||camps.every(site=>finite.some(entity=>entity.site===site)),'Every camp needs an eligible ordinary encounter');
  if(finite)actor.region=region;
  const armor=actor.inv.find(item=>item.id===actor.eq.armor);
  const travelScale=ActorRig.armorRunScale(CharacterIdentity.item(armor));
  for (let trial=0;trial<(options.trials ?? 160);trial++) {
    let world = studyWorld(c), spent = 0, foreground = 0, initialBandages=actor.bandages, previousStock=actor.bandages;
    const slots=finite?.map(entity=>({entity,readyAt:0,generation:0}));
    let cursor=0,site=camps[0];
    const time={combat:0,sql:0,service:0,travel:0,waiting:0,fieldHealing:0,manaSpent:0,manaReclaimed:0,recoveries:0,shieldBraces:0,injury:0};
    const horizon=(state,activeSeconds)=>({status:'timeout',activeSeconds,sqlSeconds:0,queries:0,gold:0,heals:0,damageTaken:0,xp:0,state});
    const result = Study.runHunt({seed:options.seed+trial,initialState:actor,betweenSeconds:5,
      run({state,seed,index,remainingSeconds}) {
        let travel=0,wait=0,fieldHealing=0,slot=null;
        const maximum=Progression.maxHp(state);
        if(index>0&&c.service==='as-needed'){
          const fieldStock=c.heal==='draught'?'tonics':'bandages';
          const canHeal=c.heal==='bandage'||c.heal==='draught';
          if(canHeal&&state[fieldStock]>0&&state.hp<maximum*.65){
            const normalRest=Combat.HEALING_RECOVERY;
            if(remainingSeconds<=normalRest){
              time.fieldHealing+=remainingSeconds;
              return horizon(state,remainingSeconds);
            }
            state[fieldStock]--;
            if(fieldStock==='bandages')initialBandages=Math.max(0,initialBandages-1);
            state.hp=Math.min(maximum,state.hp+(c.heal==='draught'?30:Progression.bandage(state)));
            fieldHealing=normalRest;
            time.fieldHealing+=fieldHealing;
            state.healingRecovery=Combat.recovery(0,'support');
          }
        }
        const needsService=state.hp<maximum*.55||state.bandages<1;
        if (index>0&&(c.service==='town'&&index%5===0||c.service==='as-needed'&&needsService&&state.gold>=3*region)) {
          const service=c.serviceSeconds?.[site]??c.serviceSeconds;
          travel=Math.min(service?service/travelScale:60,remainingSeconds-fieldHealing);
          time.service+=travel;
          if (travel+fieldHealing>=remainingSeconds-1e-7) return horizon(state,remainingSeconds);
          const price=3*region;
          if (state.hp<Progression.maxHp(state) && state.gold>=price) {
            state.hp=Progression.maxHp(state); state.gold-=price; spent+=price;
          }
          if(c.service==='as-needed'){
            const units=Math.min(Math.max(0,c.bandages-state.bandages),Math.floor(state.gold*5/price));
            const supplyCost=Math.ceil(price*units/5);
            state.bandages+=units;state.gold-=supplyCost;spent+=supplyCost;
          }else if (state.bandages<4 && state.gold>=price) {
            state.bandages+=5; state.gold-=price; spent+=price;
          }
        }
        if(slots){
          for(let i=0;i<slots.length;i++){
            const choice=slots[(cursor+i)%slots.length];
            if(choice.entity.site===site&&choice.readyAt<=foreground+travel+fieldHealing){slot=choice;cursor=(cursor+i+1)%slots.length;break;}
          }
          if(!slot){
            const departure=foreground+travel+fieldHealing;
            const local=slots.filter(choice=>choice.entity.site===site);
            slot=local.reduce((a,b)=>a.readyAt<=b.readyAt?a:b);
            if(camps.length>1){
              const arrival=departure+c.routeSeconds/travelScale;
              const alternate=slots.filter(choice=>choice.entity.site!==site&&choice.readyAt<=arrival);
              const nearLocal=local.filter(choice=>choice.readyAt<=arrival);
              const minimum=c.minRotation??6;
              if(alternate.length>=minimum&&nearLocal.length<minimum)slot=alternate[0];
            }
            const transfer=slot.entity.site===site?0:Math.min(c.routeSeconds/travelScale,remainingSeconds-travel-fieldHealing);
            site=slot.entity.site;
            travel+=transfer;
            time.travel+=transfer;
            if(travel+fieldHealing>=remainingSeconds-1e-7)return horizon(state,remainingSeconds);
            wait=Math.min(slot.readyAt-foreground-travel-fieldHealing,remainingSeconds-travel-fieldHealing);
            wait=Math.max(0,wait);
            time.waiting+=wait;
            if(wait>=remainingSeconds-travel-fieldHealing-1e-7)return horizon(state,remainingSeconds);
            cursor=(slots.indexOf(slot)+1)%slots.length;
          }
        }
        const offset=travel+wait+fieldHealing;
        if(c.service==='as-needed'){
          const activeNoncombat=offset+(index?5:0);
          state.stamina=Math.min(Progression.maxStamina(state),state.stamina+activeNoncombat*Combat.RULES.staminaRecovery);
          if(state.healingRecovery)Combat.advanceRecovery(state.healingRecovery,activeNoncombat,false);
        }
        const entity=slot&&{...slot.entity,lifeKey:'study:'+slot.entity.id,lifeGeneration:slot.generation};
        previousStock=state.bandages;
        const fight=battle(c,state,world,seed,options,{remainingSeconds:remainingSeconds-offset,
          ...(entity&&{entity}),generation:index, foregroundStartSeconds:foreground+offset,elapsedStartSeconds:7200-remainingSeconds+offset});
        world=fight.world;
        foreground+=fight.activeSeconds+offset;
        time.combat+=fight.activeSeconds;
        time.sql+=fight.sqlSeconds;
        time.manaSpent+=fight.manaSpent;
        time.manaReclaimed+=fight.manaReclaimed;
        time.recoveries+=fight.actionCounts.recover||0;
        time.shieldBraces+=fight.timedAttacks.shieldBraces;
        time.injury+=fight.damageTaken;
        if(c.service==='as-needed'){
          initialBandages=Math.max(0,initialBandages-Math.max(0,previousStock-fight.state.bandages));
          previousStock=fight.state.bandages;
        }
        if(fight.status==='win'){
          if(slot){
            slot.readyAt=foreground+Engine.surfaceRespawn({lair:slot.entity.site==='H1'?null:slot.entity.site},()=>seed/2**32);
            slot.generation++;
          }
          time.travel+=Math.max(0,Math.min(5,remainingSeconds-offset-fight.activeSeconds-fight.sqlSeconds));
          foreground+=5;
        }
        fight.activeSeconds+=offset;
        return fight;
      }});
    const initialSupplyCost=c.service==='as-needed'?Math.ceil(3*region*(actor.bandages-initialBandages)/5):0;
    sessions.push({...result,spent:spent+initialSupplyCost,initialSupplyCost,time,seed:options.seed+trial});
  }
  const summary=Study.summarizeHunts(sessions,options.policy.hunt);
  const time=Object.fromEntries(Object.keys(sessions[0].time).map(key=>[
    key,sessions.reduce((sum,session)=>sum+session.time[key],0)/sessions.length
  ]));
  const loadout=actor.inv.filter(item=>actor.eq[item.slot]===item.id);
  return {case:c,loadout,time,slotCount:finite?.length??null, ...summary, netGoldPerScheduledHour:summary.goldPerScheduledHour-
    sessions.reduce((sum,s)=>sum+s.spent,0)/(2*sessions.length),sessions};
}

module.exports={scenario,character,encounter,hunt};
