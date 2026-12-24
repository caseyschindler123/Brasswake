'use strict';
// Only deterministic, disposable game state. The driver never receives an
// account, selector, JS expression, filesystem path or expected answer from a plan.
const assert = require('node:assert/strict');
const Clock = require('../../src/world_calendar');
const Worlds = require('../../src/character_worlds');
const Learn = require('../../src/profession_learning');
const Engine = require('../../src/engine');
const Learning = require('../../src/learning');
const fresh = value => JSON.parse(JSON.stringify(value));
const outcome = (condition, code) => {
  if (!condition) throw Object.assign(new Error(code),{finding:code});
};
let sql;
async function init() {
  sql ??= require('sql.js/dist/sql-wasm-inline.js')().then(lib=>Engine.init(lib,require('../../src/world')));
  await sql;
}
const actions = {
  ownership:['prepare','write','switch','delete','replace','race','reject','quota','reload'],
  economy:['buy','quote','sell','winter','sow','reload'],
  battle:['engage','tick','dodge','pause','kill','duplicate','loot','reload'],
  learning:['answer','repeat','wrong','assisted','reload'],
  movement:['rush','slide','retreat','creep','turn','reload'],
  time:['day','season','sleep','repeat','reload']
};
// Each scenario returns only a small observable state to the exploration policy.
// The driver can replace one production module in an isolated calibration.
function create(domain, seed, load = name=>require('../../src/'+name)) {
  if (domain==='movement') {
    // An infinite straight rock face bounds a clear lane. Compute the
    // endpoint geometrically, independently of the production substeps.
    const motion=load('movement'), axis=seed%2===0, sign=seed%4<2?1:-1;
    const origin=100+seed%32;
    const world=(normal,tangent)=>axis?[origin+normal*sign,origin+tangent]:[origin+tangent,origin+normal*sign];
    const blocked=(x,y)=>((axis?x:y)-origin)*sign>=2;
    let hero={x:origin,y:origin,fx:origin,fy:origin},normal=0,tangent=0;
    const commands={rush:[6,0],slide:[0,2],retreat:[-1,0],creep:[.13,0],turn:[0,-1]};
    return command=>{
      if(command==='reload') hero=fresh(hero);
      else {
        const [n,t]=commands[command], [x,y]=world(n,t);
        normal=Math.min(1.5-.16,normal+n);
        tangent+=t;
        motion.advanceOnFoot(hero,x-origin,y-origin,Math.abs(n||t),blocked,
          (tx,ty)=>{outcome(!blocked(tx,ty),'rock-entry');return true;});
      }
      const [x,y]=world(normal,tangent);
      outcome(Math.abs(hero.fx-x)<1e-5 && Math.abs(hero.fy-y)<1e-5,'lane-displacement');
      outcome(hero.x===Math.round(hero.fx) && hero.y===Math.round(hero.fy),'lane-position');
      return [normal>1.33?'edge':'open',hero.fx,hero.fy,hero.x,hero.y];
    };
  }
  if (domain==='ownership') {
    const tx=load('world_transaction');
    let current={world:1,slot:0,actor:'ash',revision:7}, stored={...current,coins:5};
    let ticket, installed, writes=0;
    const move=change=>{current={...current,...change,revision:current.revision+1};stored={...current,coins:0};};
    return command=>{
      if (command==='prepare') ticket=tx.prepare(current,{cost:1},'one-coin');
      else if (command==='switch') move({slot:1,actor:'rowan'});
      else if (command==='delete') move({actor:null});
      else if (command==='replace') move({actor:'new'});
      else if (command==='reload') { current=fresh(current);stored=fresh(stored); }
      else if (ticket && current.actor) {
        const authorized = ticket.owner.world===current.world && ticket.owner.slot===current.slot &&
          ticket.owner.actor===current.actor && ticket.owner.revision===current.revision;
        const before=writes;
        installed=null;
        const result=tx.commit({ticket, owner:()=>current,draft:()=>fresh(stored),
          stage:draft=>{
            draft.coins++; draft.revision++;
            if (command==='race') move({actor:'sibling'});
            return command!=='reject';
          },
          write:draft=>{if(command==='quota') throw Error('synthetic quota'); writes++;stored=fresh(draft);},
          install:draft=>{installed=draft;}
        });
        const want=authorized && command==='write';
        outcome(writes-before===Number(want),'transaction-write');
        outcome(Boolean(installed)===want && result.ok===want,'transaction-install');
        if (want) {
          outcome(stored.actor===current.actor && stored.revision===current.revision+1 &&
            installed.coins===stored.coins,'transaction-identity');
          current={...current,revision:stored.revision};
        }
      }
      return [current.actor,current.slot,current.revision,stored.coins,writes,!!ticket];
    };
  }
  if (domain==='economy') {
    const Books=load('field_journal'), Markets=load('regional_markets'), Farm=load('farm');
    let state={farm:Farm.create(),buyer:Markets.fresh(),hero:{gold:100},bag:{'seed:oats':1},
      tile:{id:Farm.tileId('home','0,0'),soil:'tilled',crop:null}};
    state.farm.gold=1;
    const options={buyer:'produce:1',product:'carrot',time:0,budget:20,max:3,base:6,group:'vegetables',
      calendar:{season:'summer',day:5}};
    let planted=false,book=false,sold=0,units=0,review;
    return command=>{
      if (command==='reload') state=fresh(state);
      if (command==='buy') {
        outcome(Books.buy(state.hero,state.farm,'plants')===!book,'double-book');
        book=true;
      }
      if (command==='sow') {
        outcome(Farm.sow(state.farm,state.tile,state.bag,'oats',0)===!planted,'double-plant');
        planted=true;
      }
      if (command==='winter') options.calendar.season='winter';
      if (command==='quote') review=Markets.quote(state.buyer,options);
      if (command==='sell' && review) {
        const price=options.calendar.season==='summer'?5:9;
        const ok=price===review.price && sold+price<=20 && units<3;
        outcome(Markets.charge(state.buyer,options,1,review)===ok,'reviewed-price');
        if(ok){sold+=price;units++;}
      }
      outcome(state.hero.gold===(book?0:100) && !!state.farm.books.plants===book,'purchase-cost');
      outcome((state.buyer.buyers['produce:1']?.gold||0)===sold && (state.buyer.buyers['produce:1']?.units.carrot||0)===units,'sale-budget');
      outcome((state.bag['seed:oats']||0)===Number(!planted) && state.farm.gold===Number(!planted) &&
        !!state.tile.crop===planted,'seed-balance');
      return [book,planted,sold,review?.price||0,options.calendar.season];
    };
  }
  if (domain==='battle') {
    const Live=load('live_combat'), Levels=load('character_levels'), Loot=load('creature_loot');
    let foe=Live.enemy(),hero={uid:'isolated',...Levels.newProgression('warrior')},kills=0,credited=0;
    return command=>{
      if (command==='reload') hero=fresh(hero);
      if (command==='engage') Live.engage(foe);
      if (['tick','dodge','pause'].includes(command)) {
        const before=fresh(foe);
        const hit=Live.advanceEnemy(foe,.25,{canAttack:command!=='dodge',paused:command==='pause'});
        if (command==='pause') outcome(JSON.stringify(before)===JSON.stringify(foe) && !hit,'paused-combat');
        if (hit) outcome(command==='tick' && before.windup>0 && foe.round===before.round+1,'unsafe-hit');
      }
      if (command==='kill' || command==='duplicate' && kills) {
        const duplicate=command==='duplicate';
        if (!duplicate) kills++;
        const event={type:'award-xp',source:'kill',stream:'hunt',sequence:kills,danger:90};
        const r=Levels.apply(hero,event);
        if (duplicate) outcome(r.code==='duplicate-event' && !r.ok,'duplicate-xp');
        else {
          outcome(r.ok,'missing-xp');
          hero={...hero,...r.delta};
          outcome(hero.progression.xp>credited,'xp-progress');
          credited=hero.progression.xp;
        }
      }
      if (command==='loot') {
        const rich={gold:50,items:['sword'],scrolls:['a'],mats:{1:4}};
        const animal=Loot.filter(rich,{inst:{tpl:'b101'}},()=>.5);
        outcome(animal.gold===0 && animal.items.length===0 && animal.hide===1,'animal-loot');
        const drop=Loot.hostileRoll(4,false,false,()=>.5);
        outcome(drop.gold===28 && !drop.slot,'hostile-purse');
      }
      return [foe.phase,foe.round,foe.windup,hero.progression.xp,kills];
    };
  }
  if (domain==='learning') {
    const recorder=load('profession_learning');
    let world=Worlds.freshWorld(), sequence=0, credits=0, last;
    const scope={worldId:0,actorId:'learner'};
    const task=Learning.next(Learning.fresh(),{circle:0,beginnerCreature:true,seed:1+seed%20});
    return command=>{
      if (command==='reload') world=fresh(world);
      else if (command!=='repeat' || last) {
        if (command!=='repeat') {
          const text=command==='wrong'?'SELECT 0 WHERE 0':task.sql;
          const grade=Engine.grade(task,text);
          outcome(grade.ok===(command!=='wrong'),'sql-verdict');
          const id=++sequence;
          last={scope,identity:{...scope,sequence:id,presentationId:'lesson-'+id,attempt:1},
            task,sql:text,grade,assisted:command==='assisted',at:1700000000000+id};
        }
        const previous=world.sqlMastery.circles[0].attempts;
        const r=recorder.recordSubmission(world,fresh(last));
        if (command==='repeat') outcome(!r.accepted,'duplicate-sql');
        else outcome(r.accepted,'lost-submission');
        if (command==='repeat'||command==='assisted') outcome(world.sqlMastery.circles[0].attempts===previous,'unearned-credit');
        // Only the first unassisted presentation can count for this task.
        if (command==='answer'||command==='wrong') credits=1;
        outcome(world.sqlMastery.circles[0].attempts===credits,'sql-count');
      }
      return [sequence,credits,world.learningHistory?.history?.length||0];
    };
  }
  assert.equal(domain,'time');
  const calendar=load('world_calendar');
  let c=calendar.fresh(seed), preview, elapsed=c.elapsedMs;
  return command=>{
    if (command==='reload') c=calendar.normalize(fresh(c));
    if (command==='day'||command==='season') {
      const days=command==='day'?1:10;
      for(let i=0;i<days;i++) calendar.advance(c,Clock.DAY,Clock.DAY);
      elapsed+=days*Clock.DAY;
    }
    if (command==='sleep') preview=calendar.sleepPreview(c,'day');
    if ((command==='sleep'||command==='repeat') && preview) {
      const expected=preview.ok && elapsed===preview.before.elapsedMs;
      outcome(calendar.sleepCommit(c,preview)===expected,'sleep-replay');
      if (expected) elapsed=preview.wake.elapsedMs;
    }
    const now=calendar.snapshot(c);
    outcome(c.elapsedMs===elapsed && c.seed===seed,'calendar-progress');
    outcome(now.season===['spring','summer','autumn','winter'][Math.floor(elapsed/(10*Clock.DAY))%4],'season-boundary');
    return [now.season,now.absoluteDay,c.revision,elapsed];
  };
}
module.exports={actions,create,init};
