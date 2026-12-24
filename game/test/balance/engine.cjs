'use strict';

// Compile the browser's own closure-private callbacks against disposable state. Markers
// must occur exactly once: a renamed callback fails the study before any rows are written.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../../src');
const read = name => fs.readFileSync(path.join(root, name + '.js'), 'utf8').replace(/\r/g, '');
const runtime = name => require(path.join(root, name + '.js'));
const LiveCombat = runtime('live_combat');
const Techniques = runtime('techniques');
const Progression = runtime('progression');
const CharacterLevels = runtime('character_levels');
const AdvancementRewards = runtime('advancement_rewards');
const AdvancementOrders = runtime('advancement_orders');
const Farm = runtime('farm');
const BattleRules = runtime('battle_rules');
const Movement = runtime('movement');
const ActorRig = runtime('actor_rig');
const CharacterIdentity = runtime('character_identity');
const InteractionRules = runtime('interaction_rules');
const EquipmentRules = runtime('equipment_rules');
const QueryFeedback = runtime('query_feedback');
const SqlMastery = runtime('sql_mastery');
const Content = runtime('quests');
const DungeonProgress = runtime('dungeon_progress');
const DungeonDiagonal = runtime('dungeon_diagonal');
const SliceTrials = runtime('slice_trials');
const Buildings = runtime('buildings');
const Interiors = runtime('interiors');
const Landmarks = runtime('landmark_footprints');
const game = read('game'), scene = read('scene_combat'), worldScene = read('scene_b');
const dungeonScene = read('scene_dungeon');
const surfaceRespawn=new Function('Math',worldScene.match(/const respT = .*?;/)[0]+'return respT;');
const noop = () => {}, yes = () => true, no = () => false;

function section(source, first, next) {
  const a = source.indexOf(first), b = source.indexOf(next, a + first.length);
  assert(a >= 0 && b > a && source.lastIndexOf(first) === a, 'Runtime section changed: ' + first);
  return source.slice(a, b);
}
const g = (a,b) => section(game,a,b);
const dependencies = { SqlAssist:runtime('sql_assist'), LiveCombat, Techniques, Progression, CharacterLevels, AdvancementRewards, AdvancementOrders, Farm, BattleRules, EquipmentRules,
  FirstDay:runtime('first_day'), CreatureLoot:runtime('creature_loot'), Dungeons:runtime('dungeons'), IlvaStory:runtime('ilva_story'), Dojo:runtime('dojo'),
  PracticeBank:runtime('practice_bank'), PracticeBoot:Object.freeze({active:false}),
  Backstab:runtime('backstab'), FieldJournal:runtime('field_journal'), Content, SliceTrials,
  QueryFeedback:{...QueryFeedback,prepare:noop}, noop, yes, no };
const controller = new Function('LiveCombat','Techniques','BattleRules',
  read('combat_controller')+'\nreturn CombatController;')(LiveCombat,Techniques,BattleRules);

const createRuntime = new Function('lib','S','rnd','io',[
  '"use strict";',
  'const {SqlAssist,LiveCombat,Techniques,Progression,CharacterLevels,AdvancementRewards,AdvancementOrders,Farm,BattleRules,EquipmentRules,FirstDay,CreatureLoot,Dungeons,IlvaStory,Dojo,PracticeBank,PracticeBoot,Backstab,FieldJournal,Content,SliceTrials,QueryFeedback,noop,yes,no}=lib;',
  'const {BOSSES,UNIQUES,CIRCLE,REGIONS}=Content; const tName=r=>REGIONS[r-1].name; let F=null,DG=null,CE=io.entity,rankedBout=null,combatSequenceCue=null; const ready=true,Q=null,DU=null;',
  'const now=()=>1+Math.round(io.elapsed()*1000), rid=()=>1+Math.floor(rnd()*2147483647), dayKey=()=>"day-"+Math.floor(now()/86400000);',
  'const SqlMastery=io.mastery;',
  'const Scene=io.scene, DP=io.dungeon, Engine={grade:()=>io.result}, $=()=>({value:"SELECT 1"});',
  'const A={world:0,worlds:[io.world||{}]}, farmState=()=>({time:io.farmTime?.()||0}), sceneUp=false, sceneOwner=null;',
  // The simulated save always succeeds. The browser checks rollback on write failure.
  'const farmCommit=change=>change(), here=()=>io.entity.r;',
  'const WOUNDS=Backstab.memory(), Sound={sfx:noop}, gid=noop, staleDevice=no, save=noop, toast=noop, renderHud=noop;',
  // Prepared balance characters fight after the starter guide.
  'const gOn=no;',
  'const Sneaking={reveal:noop},CONCEAL={};',
  'const activePursuit=()=>!!io.entity, isMain=()=>io.isMain!==false;',
  // Replays supply seeded grade results. A replay may opt in to a fixed household mastery ledger.
  'const esc=String,gainLine=noop,spoilsHTML=noop,barsF=noop,drawF=noop,tick=noop,drawFightRepair=noop,recordAttempt=noop,recordLearning=noop,trainSql=noop,curriculumPractical=noop;',
  'const farmSeedDrop=noop, grant=o=>{if(o.gold||o.items?.length)io.drop(o);return o;};',
  'const livePaused=no, retireLiveFight=()=>{F=null;}, openF=f=>{F=f;}, CombatController=io.factory;',
  g('const pick = a','function RNG('),
  g('const RPG = Progression.skills','function mountContext()'),
  g('const heal = (n, quiet)','const rankName'),
  g('function makePscr(t)','// the dojo masters'),
  g('const itemById = id','const doneIn'),
  g('const orderState =','function combatReceipt'),
  g('function combatReceipt','function professionOutcome').replace('function combatReceipt', 'function authoredCombatReceipt'),
  'const combatReceipt=(...args)=>CharacterLevels.view(S).ok ? authoredCombatReceipt(...args) : undefined;',
  g('function professionOutcome','function ordersBoard'),
  g('const SLOTS =','function give(it)'),
  g('function stall()','function tick()'),
  g('const guidedCombat=','function livePaused('),
  g('function wearingRelic(id)','function surfaceLife'),
  g('function monsterSpoils(f','function retireLiveFight'),
  g('const SPECIAL = [','const spec ='),
  g('function maybeDye(chance)','function dyeActions'),
  g('const Combat=CombatController.create','const combatUiState'),
  g('function fightDraft(', 'function activityFightPage('),
  g('function incompleteSql(', 'function resultExplanation('),
  g('function runLiveSQL(', 'function bossAccess'),
  g('function bossAccess(e)','function backstabReason'),
  g('function isCreatureVictory(f)','function finishCorpseVictory'),
  'const finishCorpseVictory=noop, activityFightResult=noop, activityVictoryReceipt=noop;',
  g('let settlingCreatureVictory = false','function loseF'),
  g('const DJ = r','const tName = r'),
  g('function rankedDojoEncounter(e)','function openRankedOffer'),
  g('function ilvaWork(actor, region)','function curriculumPractical'),
  g('function startRankedBout()','// the two students in the ring'),
  'return {Combat, encounter:liveEncounter, get fight(){return F;}, open:openF, retire:retireLiveFight,',
  '  get sequenceCueVisible(){return combatSequenceCue?.owner===S;}, submit:()=>runLiveSQL("SELECT 1"), win:winF, bossAccess, startRankedBout, clearRankedBout, bonus, makeItem, rollRarity, luck, worth, price, stall, random:rnd, variants:WV, paths:PATHS};'
].join('\n'));

// Use the browser's release, awareness, path pacing, push, lunge and bleed.
// Terrain, rendering and player controls are adapted for the study.
const createArena = new Function('LiveCombat','ActorRig','Movement','InteractionRules','DungeonDiagonal','map','P','host','geometry','noop',[
  '"use strict";',
  // These isolated encounters have no world stadium or simultaneous meeting.
  'const locked=false,document={hidden:false},world=null,pilgrimageBout=null,revealedVenue=()=>false;',
  'const clearSight=(...coords)=>LiveCombat.clearLine(...coords,combatOpaque);',
  'const creatureRelease=(actor,attack)=>host.creatureRelease?.(actor,attack);',
  'const clearSceneControls=()=>Movement.stop(P), onTile=noop, advanceGait=noop, landmarkStepClear=(_map,...step)=>geometry.clearStep?.(...step)??true;',
  // Prepared arenas model solid tiles and fixture edges directly. They contain no furnished building floors.
  'const floorFurnitureReservation=noop, buildingFloorHit=noop;',
  'const terrainBlocked=(x,y)=>x<0||y<0||x>=map.w||y>=map.h||!!map.solid[y*map.w+x]||!!geometry.occupied?.has(y*map.w+x);',
  `function blocked(x,y,ignore) {
    if(terrainBlocked(x,y))return true;
    if(!geometry.separateActors)return map.ents.some(e=>e!==ignore&&!e.dead&&e.x===x&&e.y===y);
    const occupant=map.occ.get(y*map.w+x);
    return !!occupant&&occupant!==ignore;
  }`,
  'const playerBlocked=geometry.separateActors?terrainBlocked:blocked;',
  'const interactionDistance=e=>InteractionRules.distance(P,e,map);',
  section(worldScene,'const sit = (m, e, x, y)','const addEnt'),
  section(worldScene,'const WALK = ActorRig.speed','const ACTOR_STEPS'),
  section(worldScene,'const heroOverlaps=','function faceActor'),
  section(dungeonScene,'function crossDungeonDoor(fromX,fromY)','const SURFACE_ART'),
  'const faceActor=(e,dx,dy)=>{e.dir=LiveCombat.heading(dx,dy,e.dir);};',
  section(scene,'const combatEntity =','let combatPlateLayer'),
  section(scene,'function combatState(e)','function combatFacts(e)'),
  section(scene,'function combatFacts(e)','function theftFacts'),
  section(scene,'function combatEngage(e)','function combatLabels'),
  'return {facts:combatFacts, sight:clearSight, step:combatStep, push:combatPush, engage:combatEngage, lunge:combatLunge, playerBlocked, crossDoor:crossDungeonDoor};'
].join('\n'));

function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function itemRuntime(s, seed) {
  return createRuntime(dependencies,s,randomStream(seed),{factory:{create:noop},elapsed:()=>0});
}
const itemDefinitions=itemRuntime({},0);
const weaponVariants=()=>structuredClone(itemDefinitions.variants);
const professionPresets=()=>structuredClone(itemDefinitions.paths);
function makeCharacter(config={}) {
  const catalog=require('./catalog.cjs'), s=catalog.createCharacter(config);
  catalog.equipCharacter(s,config,itemRuntime(s,config.gearSeed??328).makeItem);
  return s;
}
const round = n => Math.round(n*1e6)/1e6;
const credit = (s,id) => (s.sk[id]||0)+(s.combatFractions?.[id]||0);
const ground = {w:65,h:65,solid:new Uint8Array(65*65),occ:new Map()};
const hallGrounds = new Map();
function dojoGround(r) {
  if (hallGrounds.has(r)) return hallGrounds.get(r);
  const { w, h, diagram, foundation } = Interiors.landmarkPlan('dojo', r);
  const plan = Buildings.compile({ id: 'dojo-' + r, w, h, diagram, doors: ['south'] });
  const solid = Uint8Array.from(plan.tiles, tile => Number(tile < Buildings.FLOOR));
  for (const [x, y] of [...Interiors.dojo.props, [9, 5]]) {
    if (Buildings.walkable(plan, x, y)) solid[y * w + x] = 1;
  }
  // Ground-floor props stay fixed. The three live students' poses and gallery
  // transition are excluded from the ranked movement model.
  const occupied = new Set([[3, 4], [2, 2], [2, 3], [2, 4]].map(([x, y]) => y * w + x));
  const clearStep = (...coords) => Landmarks.footClear(foundation, ...coords, Movement.radius, true);
  const slideStep = (...coords) => Landmarks.footSlide(foundation, ...coords, Movement.radius, true);
  const arena = { w, h, solid, opaque: solid, occ: new Map(), occupied, clearStep, slideStep, home: [6, 1] };
  assert(!solid[arena.home[1] * w + arena.home[0]], 'Ranked master lies outside the authored hall');
  hallGrounds.set(r, arena);
  return arena;
}
function runBattle(config) {
  const {start='contact', tactics='stand', heal='none', healThreshold=.5, wrongRate=.5,
    mistake='wrong', querySeconds=20, seed=1, remainingSeconds=Infinity, trace=false, technique, pull,
    reactionSeconds=0, missedWarnings=0, inputSeconds=0, stepSeconds=.05}=config;
  assert(['contact','normal','edge'].includes(start) && ['stand','kite','dodge','counter'].includes(tactics),'Unknown position or tactic');
  assert([reactionSeconds,missedWarnings,inputSeconds,stepSeconds].every(Number.isFinite) &&
    reactionSeconds>=0 && inputSeconds>=0 && missedWarnings>=0 && missedWarnings<=1 &&
    stepSeconds>0 && stepSeconds<=.1,'Invalid input policy');
  assert(['none','bandage','spell','draught'].includes(heal),'Unknown healing policy');
  assert(['wrong','partial','close','syntax','repairFailed','hint','shape','shown','streak'].includes(mistake),'Unknown SQL mistake policy');
  assert(Number.isInteger(seed) && Number.isFinite(querySeconds) && querySeconds>=0 && wrongRate>=0 && wrongRate<=1
    && remainingSeconds>=0 && healThreshold>=0 && healThreshold<=1,'Invalid trial settings');
  const s=structuredClone(config.state??config.character??makeCharacter(config));
  const armor=s.inv?.find(item=>item.id===s.eq?.armor);
  const runSpeed=ActorRig.speed(true)*(config.specialized?ActorRig.armorRunScale(CharacterIdentity.item(armor)):1);
  let e=structuredClone(config.entity??require('./catalog.cjs').entity(config.opponent));
  const ranked=!!e.rankedOpponent;
  assert(!pull||!ranked&&!config.keepDungeonProgress,'Prepared pulls use disposable non-ranked lives');
  // Historical earned-character receipts omit unrelated quest and tutorial UI state.
  s.er??={a:{}};s.boss??={};s.stats??={};
  for(const key of ['q','ok','kills'])s.stats[key]??=0;
  assert(!e.dead&&!e.combat&&s.hp>0,'A trial needs a living character and a fresh opponent');
  const weapon=s.inv.find(it=>it.id===s.eq.weapon);
  const discipline=weapon?.w||'swords', basic=Techniques.basic(discipline);
  assert(basic,'Unregistered weapon discipline '+discipline);
  const requested=technique&&Techniques.get(technique);
  if(technique)assert(requested && s.techniques?.equipped?.includes(technique),'Unequipped or unknown technique '+technique);
  if(requested)assert(['burst','expose','slow','interrupt','defend','lunge','pierce','bleed','precision','riposte','heal','push','ward','siphon','disrupt'].includes(requested.effect),'Policy missing for technique effect '+requested.effect);
  if(heal==='spell')assert(s.techniques?.equipped?.includes('magery.healing'),'Mend must be equipped');
  const reach=basic.range<=1.5?Math.min(basic.range,InteractionRules.reach):basic.range;
  const openingRange=config.startTiles??(ranked||start==='contact'?1:start==='normal'?Math.floor(reach):reach);
  assert(Number.isFinite(openingRange)&&openingRange>=1&&openingRange<=LiveCombat.RULES.trackRange,'Invalid opening distance');
  const rankedResources=ranked&&Object.fromEntries(['hp','mana','stamina','prepared','tonics','bandages','gold'].map(k=>[k,s[k]]));
  const geometry=pull?.terrain??(ranked&&config.dojoFloor!=='open'?dojoGround(e.r):ground);
  const side=config.startSide??(geometry.home?'south':'west');
  assert(['east','west','south','north'].includes(side),'Unknown opening direction');
  // Keep exact half-tile positions. The native pathfinder rounds them to a tile.
  const [homeX,homeY]=pull?[e.x,e.y]:geometry.home||[32,32];
  const [px,py]=pull?.player??[homeX+(side==='west'?-openingRange:side==='east'?openingRange:0),
    homeY+(side==='north'?-openingRange:side==='south'?openingRange:0)];
  const player={fx:px,fy:py,x:Math.round(px),y:Math.round(py),path:[],moving:false};
  if(!pull)Object.assign(e,{x:homeX,y:homeY,fx:homeX,fy:homeY,home:[homeX,homeY],dir:'s'});
  const primary=e;
  const enemies=[e,...[pull?.add,pull?.third].filter(Boolean).map(foe=>structuredClone(foe))];
  const map={...geometry,ents:[...enemies,...(geometry.doors||[])],occ:new Map(geometry.occ)};
  if(pull)for(const foe of enemies)map.occ.set(foe.y*map.w+foe.x,foe);
  const entities=()=>enemies;
  const incoming=pull&&Object.fromEntries(enemies.map(foe=>[foe.id,{
    chasedAt:null,noticedPosition:null,returnedAt:null,attacks:0,hits:0,damage:0,overlapAttacks:0,overlapDamage:0,
    launches:0,contacts:0,
  }]));
  const falls=[];
  let overlapSeconds=0,peakPursuers=0,retreatAt=null,retreatStep=0,exit=null,killer=null,firstDamageAt=null;
  const chasing=()=>enemies.filter(foe=>!foe.dead&&foe.combat?.phase==='chase');
  const initial=Object.fromEntries(Progression.ids.map(id=>[id,credit(s,id)]));
  const sql=randomStream(seed^0xd99a101), warnings=randomStream(seed^0x63d923a), events=[], actionCounts={}, grades={};
  let activeSeconds=0,sqlSeconds=0,queries=0,mistakes=0,heals=0,hpRestored=0,damageTaken=0,gold=0,grossGold=0;
  const timedAttacks={countercasts:0,stopThrusts:0,aimedShots:0,shieldBraces:0};
  let swings=0,hits=0,manaSpent=0,manaReclaimed=0,wrong=0,commits=0,defeated=false,dropped=null,lastTechnique=-Infinity,lastBlock,wrongBlock;
  let status='timeout',reason='active-time limit',api,arena,combat,es;
  const record=(type,details)=>{if(trace)events.push({type,activeSeconds:round(activeSeconds),sqlSeconds,hp:s.hp,mana:s.mana,stamina:s.stamina,bandages:s.bandages,foeHp:es?.hp,...details});};
  const finishVictory=(target=e)=>{
    if(target.dead)return;
    // A finishing bleed or counter may occur while the last active panel is a heal.
    const won=target===e?encounter:combat.enemy(target).config;
    dropped=null;
    api.open({...won,live:true,ent:target,foe:{...won.foe,hp:0}});
    api.win({grade:'correct'},[]);
    if(ranked)dropped={gold:0,mats:{},items:[]};
    assert(dropped,'The runtime did not produce victory loot');
    const coins=Math.round((dropped.gold||0)*(1+api.bonus('gold')/100));
    grossGold+=Math.round(dropped.gold||0);
    gold+=coins;
    s.gold=(s.gold||0)+coins;
    target.dead=true;
    if(pull){
      const tile=target.y*map.w+target.x;
      if(map.occ.get(tile)===target)map.occ.delete(tile);
      falls.push({id:target.id,activeSeconds:round(activeSeconds),sqlSeconds,loot:dropped,at:[target.x,target.y]});
      record('kill',{foeId:target.id});
    }
    defeated=!pull||!chasing().length;
    if(defeated){status='win';reason=pull?'defeated engaged foes':'defeated opponent';}
  };
  const worldHost={combatEnabled:yes,combatRunning:()=>!defeated&&s.hp>0,aggro:yes,
    combatEnemy:target=>combat.enemy(target),combatTick:(dt,moving)=>combat.tick(dt,moving),
    combatOpening:target=>combat.combatOpening(target),
    combatHit:(target,enemy,flight)=>{
      if(pull&&flight?.at)incoming[target.id].contacts++;
      return combat.hit(target,enemy,flight);
    },
    creatureRelease:(target,attack)=>{
      if(pull)incoming[target.id].launches++;
      record('release',{foeId:target.id,attackType:attack.type});
    },
    crossDungeonDoor:door=>{exit=door.id;record('exit',{door:door.id});},
    combatBleed:(target,n)=>combat.bleed(target,n),
    combatSelect:pull?(target,automatic)=>{
      const ledger=incoming[target.id];
      if(ledger.chasedAt===null){
        ledger.chasedAt=round(activeSeconds);
        ledger.noticedPosition=[round(player.fx),round(player.fy)];
      }
      record('chase',{foeId:target.id,position:[player.fx,player.fy]});
      return combat.selectTarget(target,automatic);
    }:undefined,
    combatReset:target=>{
      if(pull){
        incoming[target.id].returnedAt??=round(activeSeconds);
        record('return',{foeId:target.id});
      }
      combat.reset(target);
    }};
  arena=createArena(LiveCombat,ActorRig,Movement,InteractionRules,DungeonDiagonal,map,player,worldHost,geometry,noop);
  // The challenge and guide gates are intentionally satisfied by encounter setup.
  const elapsed=()=>((config.elapsedStartSeconds||0)+activeSeconds+sqlSeconds);
  const dungeon=config.keepDungeonProgress&&e.inst?.dungeon
    ? ()=>DungeonProgress.ensure(s,e.r,'day-'+Math.floor(elapsed()/86400)) : null;
  if(dungeon)assert(DungeonProgress.alive(dungeon(),e,1+Math.round(elapsed()*1000)),'Encounter still respawning: '+e.id);
  const world=structuredClone(config.world||{});
  const creditCombat=!!config.world&&s.progression?.era===1;
  const farmTime=()=>Math.round(((config.foregroundStartSeconds??config.elapsedStartSeconds??0)+activeSeconds)*1000);
  const io={entity:e,elapsed,world,farmTime,isMain:config.isMain,mastery:config.useMastery?SqlMastery:undefined,result:null,drop:o=>{dropped=o;},
    dungeon:{interrupt(){},current:dungeon||(()=>({kills:{[e.id]:config.generation??0}})),
      victory:dungeon?(target=>DungeonProgress.defeat(dungeon(),target,1+Math.round(elapsed()*1000))):yes},
    scene:{isSwimming:()=>false,swimSeconds:()=>0,inCave:()=>false,
      FX:{hit:noop,swing:noop,heal:noop},endChase:noop,corpse:(_e,o)=>{dropped=o;},combatLunge:arena.lunge,
      inHall:()=>ranked?e.r:null,ents:entities,theftFacts:()=>arena.facts(e),combatEngage:arena.engage},
    factory:{create:host=>controller.create({...host,entities,facts:arena.facts,
      paused:no,pausedForLoadout:no,resume:noop,changed:noop,retire:()=>api.retire(),task:circle=>({r:circle,sql:'SELECT 1'}),
      open:f=>api.open(f),targetReason:()=>'',lungeClear:arena.lunge,engage:arena.engage,reveal:noop,push:arena.push,
      hideUnlocked:no,theftUnlocked:no,offersTheft:no,
      manaCommitted:amount=>{manaSpent+=amount;},
      counterRecovered:amount=>{manaReclaimed+=amount;},
      attack:(definition,target,quality,action)=>{
        if(action.countercast>0)timedAttacks.countercasts++;
        if(action.stopThrust)timedAttacks.stopThrusts++;
        if(action.aimedShot)timedAttacks.aimedShots++;
        return host.attack(definition,target,quality,action);
      },
      sequenceCue:()=>{
        host.sequenceCue();
        record('sequence-cue',{visible:api.sequenceCueVisible});
      },
      automaticResult:action=>record('automatic-action',{action:action.actionId}),
      enemyDamage:(...args)=>{
        swings++;
        const before=s.hp,amount=host.enemyDamage(...args),loss=before-s.hp;
        if(loss>0){damageTaken+=loss;hits++;}
        if(pull){
          const ledger=incoming[args[0].id], bothChasing=chasing().length>=2;
          ledger.attacks++;ledger.hits+=Number(loss>0);ledger.damage+=loss;
          if(loss>0){
            firstDamageAt??=round(activeSeconds);
            if(s.hp===0)killer=args[0].id;
          }
          if(bothChasing){ledger.overlapAttacks++;ledger.overlapDamage+=loss;}
          record('enemy',{foeId:args[0].id,damage:loss,rolledDamage:amount,bothChasing,position:[round(player.fx),round(player.fy)]});
        }else record('enemy',{damage:loss,rolledDamage:amount});
        return amount;
      },
      settled:noop,present:noop,finish:noop,backstab:()=> 'Front approach',circle:()=>encounter.r,
      defeat:(...args)=>{
        if(ranked)host.defeat(...args);
        status=ranked?'loss':'death';reason=ranked?'lost ranked bout':'lethal damage';
      },victory:(_result,_gains,action)=>finishVictory((action||api.fight).ent),effectVictory:finishVictory})}};
  let cappedXP=0;
  const observed={...dependencies,CharacterLevels:{...CharacterLevels, apply(actor,operation) {
    const result=CharacterLevels.apply(actor,operation);
    if(result.ok)cappedXP+=result.receipt?.overflowXp||0;
    return result;
  }}};
  api=createRuntime(observed,s,randomStream(seed^0xca572ad),io);
  if(config.requireBossAccess&&e.kind==='boss')assert.equal(api.bossAccess(e),null);
  let encounter=api.encounter(e);
  combat=api.Combat;
  if(heal==='bandage'||heal==='draught')assert(combat.setSupply(heal),'Could not set supply');
  if(ranked)api.startRankedBout();
  else assert(combat.prepare(encounter));
  es=combat.enemy(e);
  if(ranked)assert(e.engaged&&s.hp===Progression.maxHp(s),'Native ranked bout did not start');
  if(pull&&pull.engage!==false){
    assert(arena.engage(primary),'Could not open the primary pull');
    incoming[primary.id].chasedAt=0;
    incoming[primary.id].noticedPosition=[px,py];
    record('chase',{foeId:primary.id,position:[px,py]});
    if(pull.engageOthers)for(const foe of enemies.slice(1)){
      assert(arena.engage(foe),'Could not open the additional pull');
      incoming[foe.id].chasedAt=0;
      incoming[foe.id].noticedPosition=[px,py];
      record('chase',{foeId:foe.id,position:[px,py]});
    }
  }
  const startingHp=s.hp, startingMana=s.mana, startingEnemyHp=es.max;
  let nextCheck=pull?.runOnly?Infinity:inputSeconds;
  let warningEnemy, warningRemaining=0, warningAt=0, missed=false, healAt=null;
  // Characters get first use of the selected, ready weapon. No world time passes
  // while answering. The clock advances even on failed attempts and free repairs.
  function submit(result) {
    const available=Math.max(0,remainingSeconds-activeSeconds-sqlSeconds);
    if(available<querySeconds){sqlSeconds+=available;reason='horizon';return false;}
    sqlSeconds+=querySeconds;queries++;io.result=result;api.submit();
    if(!result.ok)mistakes++;
    const label=result.err?'syntax':result.grade;
    grades[label]=(grades[label]||0)+1;
    return true;
  }
  function answer(action) {
    let imperfect;
    if(mistake==='streak'){
      const block=Math.floor(queries/4);
      if(lastBlock!==block){lastBlock=block;wrongBlock=sql()<wrongRate;}
      imperfect=wrongBlock;
    }else imperfect=sql()<wrongRate;
    let grade=imperfect?mistake:'correct';
    if(grade==='syntax'||grade==='repairFailed'){
      if(!submit({ok:false,err:'Synthetic parse error',grade:'wrong',quality:0}))return false;
      grade=grade==='syntax'?'correct':'wrong';
    }else if(['hint','shape','shown'].includes(grade)){
      if(api.fight.noHint)grade='wrong';
      else{if(grade==='shown')api.fight.shown=1;else api.fight.hint=grade==='hint'?1:2;grade='correct';}
    }else if(grade==='streak')grade='wrong';
    const quality=config.gradeProfiles?.[grade]?.quality??{correct:1,close:.6,partial:.4,wrong:0}[grade];
    if(!submit({ok:grade==='correct',grade,quality,used:[]}))return false;
    commits++;if(grade==='wrong')wrong++;
    const damage=(api.fight?.strikes||[]).reduce((total,amount)=>total+amount,0);
    record('action',{action,grade,damage,distance:round(LiveCombat.distance(player,e)),
      ...(api.fight?.guardFeedback?{guardFeedback:true}:{}),...(pull?{foeId:e.id}:{})});
    return true;
  }
  const healAction=heal==='spell'?'magery.healing':'supply';
  const readyHeal=()=>heal!=='none'&&s.hp/Progression.maxHp(s)<=healThreshold&&combat.descriptor(healAction).ready;
  function chooseAction(shouldHeal) {
    const hpFraction=s.hp/Progression.maxHp(s);
    if(shouldHeal)return healAction;
    const fitsTechnique=requested&&(requested.effect==='heal'?hpFraction<=healThreshold:
      config.specialized&&['defend','riposte'].includes(requested.effect)?es.windup>0&&activeSeconds-lastTechnique>=5:
      config.specialized&&requested.id==='fencing.stop-thrust'?es.windup>0:
      config.specialized&&requested.discipline==='archery'&&requested.effect==='precision'?
        !player.moving&&LiveCombat.distance(player,e)>=3.25:
      requested.target==='enemy'||activeSeconds-lastTechnique>=5);
    if(fitsTechnique&&combat.descriptor(technique).ready)return technique;
    if(discipline==='magery'&&s.mana<combat.descriptor(basic.id).mana&&!s.prepared
      &&combat.descriptor('recover').ready)return 'recover';
    return basic.id;
  }
  function movePlayer(dt) {
    const distance=LiveCombat.distance(player,e),dx=player.fx-e.fx,dy=player.fy-e.fy;
    let vx=0,vy=0;
    if(retreatAt!==null){
      let next=pull.retreatPath[retreatStep];
      if(next&&Math.hypot(player.fx-next[0],player.fy-next[1])<.02)next=pull.retreatPath[++retreatStep];
      if(!next){player.moving=false;return;}
      vx=next[0]-player.fx;vy=next[1]-player.fy;
    }else if(pull&&(distance>basic.range||!arena.sight(player.fx,player.fy,e.fx,e.fy)
      ||basic.range<=1.5&&!arena.facts(e)?.melee)){
      const melee=basic.range<=1.5;
      const range=melee?Math.min(basic.range,LiveCombat.RULES.meleeRange):basic.range;
      const blocked=(x,y)=>arena.playerBlocked(x,y)||x===e.x&&y===e.y;
      const canStrike=(x,y)=>Math.hypot(x-e.fx,y-e.fy)<=range&&arena.sight(x,y,e.fx,e.fy)
        &&(!melee||InteractionRules.distance({fx:x,fy:y},e,map)<Infinity);
      const center=[player.x,player.y];
      const next=!blocked(...center)&&canStrike(...center)?center:LiveCombat.pathStep(
        [player.fx,player.fy],[e.fx,e.fy],blocked,{range:range+.72,maxNodes:280,visible:canStrike});
      if(next){vx=next[0]-player.fx;vy=next[1]-player.fy;}
    }else if(distance>basic.range+.00001||geometry.home&&!arena.sight(player.fx,player.fy,e.fx,e.fy)){vx=-dx;vy=-dy;}
    else if((tactics==='dodge'||tactics==='counter')&&es.windup>0&&!missed&&activeSeconds-warningAt>=reactionSeconds){
      if(tactics==='counter'&&es.profile.range<=1.5){vx=dx;vy=dy;}
      else{vx=-dy;vy=dx;}
    }
    else if(tactics==='kite'&&basic.range>1.5&&distance<basic.range-.5){
      // Follow a circle around the creature's home to keep a running player in its territory.
      const ox=player.fx-homeX,oy=player.fy-homeY;
      if(Math.hypot(ox,oy)>6){vx=-oy-ox*.6;vy=ox-oy*.6;}
      else{vx=dx;vy=dy;}
    }
    const step=pull?Math.min(runSpeed*dt,Math.hypot(vx,vy)):runSpeed*dt;
    const fromX=player.fx,fromY=player.fy;
    player.moving=(vx||vy)?Movement.advance(player,vx,vy,step,arena.playerBlocked,
      undefined,geometry.clearStep,geometry.slideStep)>0:false;
    if(retreatAt!==null&&pull.crossExit!==false)arena.crossDoor(fromX,fromY);
  }
  while(activeSeconds<300 && activeSeconds+sqlSeconds<remainingSeconds){
    if(pull&&retreatAt===null&&activeSeconds+1e-7>=pull.retreatAfter){
      retreatAt=round(activeSeconds);
      record('retreat',{position:[player.fx,player.fy]});
    }
    if(pull){
      const active=chasing();
      const priority=active.find(foe=>foe.id===pull.priority);
      if(!active.length&&!(pull.fullRetreat&&retreatAt!==null)){
        status='escape';reason='all pursuers returned home';break;
      }
      const next=priority||(!active.includes(e)?active[0]:e);
      if(next&&next!==e){
        api.retire();
        assert(combat.selectTarget(next),'Could not select the remaining pursuer');
        e=next;es=combat.enemy(e);encounter=es.config;
      }
    }
    if(es.windup>0 && (warningEnemy!==e || es.windup>warningRemaining || warningRemaining===0)){
      warningAt=activeSeconds;
      // Use a separate stream so missing a warning never consumes combat or SQL rolls.
      missed=warnings()<missedWarnings;
      if(reactionSeconds||missedWarnings)record('warning',{windup:round(es.windup),missed});
    }
    warningEnemy=e;
    warningRemaining=es.windup;
    const canHeal=readyHeal();
    healAt=canHeal?(healAt??activeSeconds+inputSeconds):null;
    const shouldHeal=canHeal&&activeSeconds+1e-7>=healAt;
    if(config.brace&&!missed&&es.windup>0&&activeSeconds-warningAt>=reactionSeconds&&
      combat.descriptor('brace').ready&&combat.request('brace'))timedAttacks.shieldBraces++;
    if(shouldHeal||activeSeconds+1e-7>=nextCheck){
      const id=chooseAction(shouldHeal), view=combat.descriptor(id);
      const sequence=io.mastery&&id===basic.id?combat.snapshot().sequence:null;
      const controlsBasic=!sequence?.repeating||sequence.pending;
      if(controlsBasic&&view.ready&&(retreatAt===null||id==='supply'||id==='magery.healing')){
        const before=s.hp;
        assert(combat.begin(id),'Ready action failed '+id);
        if(id===technique)lastTechnique=activeSeconds;
        actionCounts[id]=(actionCounts[id]||0)+1;
        if(api.fight?.st==='prompt'){if(!answer(id))break;}
        else if(!api.fight?.instant&&!io.mastery)throw Error('Unexpected action state '+id);
        if(id==='supply'||view.effect==='heal'){
          const restored=s.hp-before;
          if(restored>0){heals++;hpRestored+=restored;record('heal',{action:id,restored});}
        }
        if(defeated)break;
        nextCheck=activeSeconds+combat.descriptor(basic.id).remaining+inputSeconds;
      }else if(view.remaining>0)nextCheck=activeSeconds+view.remaining+inputSeconds;
    }
    const dt=Math.min(stepSeconds,remainingSeconds-activeSeconds-sqlSeconds);
    if(dt<1e-9){reason='horizon';break;}
    activeSeconds+=dt;
    if(!e.dead||retreatAt!==null)movePlayer(dt);
    if(creditCombat&&(player.moving||api.fight?.busy)) {
      AdvancementOrders.credit(world.advancementOrders ||= AdvancementOrders.fresh(),s.uid,'combat',dt*1000);
    }
    if(exit){status='escape';reason='crossed dungeon exit';break;}
    if(pull?.runOnly&&retreatStep>=pull.retreatPath.length){status='escape';reason='reached route endpoint';break;}
    arena.step(dt);
    // A repeating basic can open a required question directly inside the scene step.
    if(api.fight?.st==='prompt'){
      const id=api.fight.actionId;
      actionCounts[id]=(actionCounts[id]||0)+1;
      if(!answer(id))break;
      nextCheck=activeSeconds+combat.descriptor(basic.id).remaining+inputSeconds;
    }
    if(defeated||s.hp<=0||status==='loss')break;
    if(pull){
      const pursuers=chasing().length;
      peakPursuers=Math.max(peakPursuers,pursuers);
      if(pursuers>=2)overlapSeconds+=dt;
      if(!pursuers&&!(pull.fullRetreat&&retreatAt!==null)){
        status='escape';reason='all pursuers returned home';break;
      }
    }else if(es.phase==='return'){status='escape';reason='creature returned home';break;}
  }
  if(status==='timeout'&&activeSeconds+sqlSeconds>=remainingSeconds-1e-7)reason='horizon';
  if(ranked){
    api.clearRankedBout();
    for(const [key,value] of Object.entries(rankedResources))assert.equal(s[key],value,'Ranked bout changed '+key);
  }
  const skillGains=Object.fromEntries(Progression.ids.map(id=>[id,round(credit(s,id)-initial[id])]).filter(([,gain])=>gain!==0));
  if(ranked)assert.deepEqual(skillGains,{},'Ranked bout granted RPG training');
  return {status,reason,activeSeconds:round(activeSeconds),sqlSeconds:round(sqlSeconds),damageTaken,heals,hpRestored,
    queries,commits,wrong,mistakes,grades,actionCounts,timedAttacks,manaSpent,manaReclaimed,gold,grossGold,skillGain:skillGains[discipline]||0,skillGains,
    startingHp,startingEnemyHp,openingRange:pull?round(Math.hypot(px-homeX,py-homeY)):openingRange,finalDistance:round(LiveCombat.distance(player,e)),
    hits,enemyAttacks:swings,loot:dropped,state:s,cappedXP,
    ...(config.world && {world}),
    ...(pull?{startingMana,incoming,falls,overlapSeconds:round(overlapSeconds),peakPursuers,killer,firstDamageAt,retreatAt,exit,
      finalPosition:[round(player.fx),round(player.fy)]}:{}),
    ...(trace?{events}:{})};
}

function recoverBetween(state, { seed, wrongRate, querySeconds, elapsedStartSeconds, previousRecovery = false }) {
  const sql = randomStream(seed ^ 0xd99a101);
  state.stats ??= {};
  state.stats.q ??= 0;
  state.stats.ok ??= 0;
  let queries = 0, wrong = 0, activeSeconds = 0;
  let api;
  const io = {
    elapsed: () => elapsedStartSeconds + activeSeconds + queries * querySeconds,
    scene: { isSwimming:()=>false, swimSeconds:()=>0, inCave:()=>false, FX: { heal: noop } },
    factory: { create: host => controller.create({
      ...host,
      recover: previousRecovery ? () => Progression.recover(state) : host.recover,
      entities: () => [],
      paused: no,
      pausedForLoadout: no,
      resume: noop,
      changed: noop,
      retire: () => api.retire(),
      open: f => api.open(f),
      circle: () => state.region,
      finish: noop,
      task: circle => ({ r: circle, sql: 'SELECT 1' }),
    }) },
  };
  api = createRuntime(dependencies, state, randomStream(seed ^ 0xca572ad), io);
  while (state.mana < Progression.maxMana(state)) {
    const recovery = api.Combat.descriptor('recover');
    assert(recovery.ready && api.Combat.begin('recover'), 'Native recovery could not start');
    const ok = sql() >= wrongRate;
    queries++;
    if (!ok) wrong++;
    io.result = { ok, grade: ok ? 'correct' : 'wrong', quality: Number(ok), used: [] };
    api.submit();
    assert.equal(api.fight.st, 'after', 'Native recovery did not settle');
    activeSeconds += recovery.recovery;
    api.Combat.tick(recovery.recovery, false);
  }
  return { queries, wrong, activeSeconds, sqlSeconds: querySeconds * queries };
}

module.exports={runBattle,makeCharacter,professionPresets,weaponVariants,itemRuntime,recoverBetween,
  surfaceRespawn:(terrain,random)=>surfaceRespawn({random})(terrain)};
