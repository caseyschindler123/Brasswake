'use strict';
const fs=require('node:fs');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {makeCharacter,runBattle}=require('./engine.cjs');
const {wilson}=require('./study-grades.cjs');
const L=require('../../src/live_combat.js');
const D=require('../../src/dungeons.js');
const Movement=require('../../src/movement.js');

const [input,output,count='32',first='805901',workers='4']=process.argv.slice(2);
const trials=Number(count),seed=Number(first),jobs=Number(workers);
assert(input&&output&&Number.isSafeInteger(trials)&&trials>0&&Number.isSafeInteger(seed)&&Number.isSafeInteger(jobs)&&jobs>=1&&jobs<=8,
  'Usage: node creature-routes.cjs <snapshot.json> <results.json> [trials] [first-seed] [workers]');
const source=fs.readFileSync(input),{scenes,release}=JSON.parse(source);
assert.ok([54,64].includes(scenes.length),'Expected the current 14-camp or archived 24-camp snapshot');
assert.equal(scenes.filter(scene=>scene.kind==='road').length,8);
assert.equal(scenes.filter(scene=>scene.kind==='dungeon').length,32);
assert.equal(new Set(scenes.map(scene=>scene.id)).size,scenes.length);
const point=e=>[e.x,e.y],near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
const quant=(values,p)=>values.length?values.toSorted((a,b)=>a-b)[Math.floor((values.length-1)*p)]:null;
const bitfield=(s,n)=>{const b=Buffer.from(s,'base64');return Uint8Array.from({length:n},(_,i)=>(b[i>>3]>>(i%8))&1);};

function arena(scene){
  const {w,h}=scene;
  const key=(x,y)=>y*w+x,inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h;
  const solid=bitfield(scene.solid,w*h),opaque=bitfield(scene.opaque,w*h);
  const occupied=new Set(scene.occupiers.map(p=>key(...p)));
  const enemyCells=new Set(scene.enemies.filter(e=>e.solid).map(e=>key(e.x,e.y)));
  const blocked=(x,y)=>!inside(x,y)||solid[key(x,y)]||occupied.has(key(x,y));
  const sight=(a,b)=>L.clearLine(...a,...b,(x,y)=>!inside(x,y)||opaque[key(x,y)]);
  const pass=(x,y,from)=>!enemyCells.has(key(x,y))&&Movement.clear(x,y,blocked)&&
    (!from||Movement.clear((from[0]+x)/2,(from[1]+y)/2,blocked));
  return {w,h,solid,opaque,occ:new Map(),occupied,separateActors:true,
    key,pass,sight,inside};
}

function paths(grid,start,limit=Infinity,allowed=()=>true){
  const queue=[{at:start,path:[]}],seen=new Set([grid.key(...start)]);
  for(let i=0;i<queue.length;i++){
    const {at,path}=queue[i];
    if(path.length>=limit)continue;
    for(const [dx,dy] of directions){
      const candidate=[at[0]+dx,at[1]+dy];
      if(!grid.inside(...candidate))continue;
      const key=grid.key(...candidate);
      if(seen.has(key)||!allowed(...candidate)||!grid.pass(...candidate,at))continue;
      seen.add(key);queue.push({at:candidate,path:[...path,candidate]});
    }
  }
  return queue;
}

function describeAttack(e){
  const opponent=D.combatProfile(e),profile=L.profile({role:opponent.role,name:e.name});
  const attack=L.attacks.select(e,opponent,profile);
  return {style:attack?.style,type:attack?.type??(profile.ranged?'legacy':'melee'),
    reach:attack?.range??L.cone(opponent.pattern)?.range??profile.range,opponent};
}
const launches=e=>['shot','line','mark'].includes(describeAttack(e).type);
function occupants(scene,at,primary,limit=3){
  return [primary,...scene.enemies.filter(e=>e!==primary&&e.agg)
    .sort((a,b)=>near(point(a),at)-near(point(b),at)).slice(0,limit-1)].filter(Boolean);
}
function endpoint(entries,target){
  return entries.filter(n=>near(n.at,target)<=2.1).sort((a,b)=>near(a.at,target)-near(b.at,target)||a.path.length-b.path.length)[0];
}

function exposure(scene,grid,candidates,preferred){
  let best;
  for(const e of candidates){
    const id=e.species||e.inst?.lk||e.inst?.tpl,profile=describeAttack(e);
    if(!launches(e)||!e.agg)continue;
    const reach=profile.reach;
    const starts=preferred.filter(n=>near(n.at,point(e))>=2.5&&near(n.at,point(e))<=reach-.25&&grid.sight(point(e),n.at))
      .sort((a,b)=>near(a.at,point(e))-near(b.at,point(e))).slice(0,24);
    for(const start of starts){
      const nodes=paths(grid,start.at,9);
      const choices=nodes.filter(n=>n.path.length>=5).map(n=>{
        const mask=n.path.map(p=>Number(grid.sight(point(e),p)));
        return {...n,covered:mask.reduce((t,v)=>t+1-v,0),firstCover:mask.indexOf(0)};
      });
      const coverByLength=new Map();
      for(const path of choices.filter(p=>p.covered>=3&&p.firstCover<=2)){
        const other=coverByLength.get(path.path.length);
        if(!other||path.covered>other.covered||path.covered===other.covered&&path.firstCover<other.firstCover)
          coverByLength.set(path.path.length,path);
      }
      for(const a of choices){
        if(a.covered>0||a.path.some(p=>near(p,point(e))>reach+1))continue;
        const b=coverByLength.get(a.path.length);
        if(!b)continue;
        const penalty=scene.kind==='road'&&!scene.road.some(p=>near(p,start.at)<2)?2:0;
        const score=b.covered+a.path.length*.12-penalty;
        if(!best||score>best.score)best={primary:e,start:start.at,exposed:a.path,cover:b.path,coveredSteps:b.covered,score,id};
      }
    }
  }
  return best;
}

function match(e,discipline,damaged=false){
  const base=D.combatProfile(e);
  const kit=discipline==='magery'?'robe':discipline==='archery'?'leather':'shield';
  const variant=discipline==='magery'?13:discipline==='swords'?1:undefined;
  const state=makeCharacter({discipline,kit,variant,skill:Math.max(0,Math.min(120,base.diff)),bandages:4,tonics:3});
  if(damaged)state.hp=Math.round(state.hp*.55);
  return state;
}
function exercise(grid,start,enemies,discipline,policy,path,engage,number,injured=false){
  const [entity,add,third]=enemies.map(e=>({...e,fx:e.x,fy:e.y,dir:'f'}));
  const state=match(entity,discipline,injured);
  const rows=[];
  for(let i=0;i<number;i++){
    const firstSeed=seed+i;
    const battle=runBattle({entity,state,seed:firstSeed,start:'normal',heal:path?'none':'draught',
      wrongRate:injured?.25:.1,querySeconds:20,remainingSeconds:path?path.length/2.2+3:420,
      pull:{terrain:grid,player:start,retreatAfter:path?0:Infinity,retreatPath:path??[],
        add,third,engage,engageOthers:policy==='committed pair',runOnly:!!path,fullRetreat:!!path,crossExit:false}});
    const attacks=Object.values(battle.incoming);
    rows.push({status:battle.status,reason:battle.reason,damage:battle.damageTaken,endingHp:battle.state.hp,
      end:battle.finalPosition,queries:battle.queries,seconds:battle.activeSeconds,heals:battle.heals,peak:battle.peakPursuers,
      overlap:battle.overlapSeconds,hits:battle.hits,totalAttacks:battle.enemyAttacks,
      launches:attacks.reduce((n,e)=>n+e.launches,0),contacts:attacks.reduce((n,e)=>n+e.contacts,0)});
  }
  const statuses=Object.fromEntries(['win','escape','death','timeout'].map(s=>[s,rows.filter(r=>r.status===s).length]));
  const deathInterval=wilson(statuses.death,number);
  const sum=field=>rows.reduce((n,r)=>n+r[field],0);
  const affected=rows.filter(r=>r.damage>0).length;
  return {discipline,policy,number,seed,startingHp:state.hp,startingSkill:state.sk[discipline],
    enemies:enemies.map(e=>({id:e.id,name:e.name,at:point(e),rating:D.combatProfile(e).diff})),
    start,path,ends:statuses,deathInterval,affected,damage:sum('damage'),heals:sum('heals'),queries:sum('queries'),
    launches:sum('launches'),contacts:sum('contacts'),hits:sum('hits'),totalAttacks:sum('totalAttacks'),
    maxPursuers:Math.max(...rows.map(r=>r.peak)),multi:rows.filter(r=>r.peak>=2).length,
    medianActive:quant(rows.map(r=>r.seconds),.5),medianEndingHp:quant(rows.map(r=>r.endingHp),.5)};
}

function survey(scene){
  const grid=arena(scene),passable=paths(grid,scene.entry);
  const inCamp=scene.enemies.filter(e=>e.terr?.camp===scene.id);
  const roster=inCamp.length?inCamp:scene.enemies;
  const choices=roster.filter(e=>e.agg).sort((a,b)=>near(point(a),scene.entry)-near(point(b),scene.entry));
  let objective;
  if(scene.forward)objective=endpoint(passable,scene.forward);
  else if(scene.kind==='road'){
    const roads=new Set(scene.road.map(p=>grid.key(...p)));
    objective=paths(grid,scene.entry,18,(x,y)=>roads.has(grid.key(x,y))).at(-1);
    if(objective.path.length<4)objective=paths(grid,scene.entry,12).at(-1);
  }else if(roster.length)objective=endpoint(passable,point(roster[0]));
  if(!objective)objective=paths(grid,scene.entry,8).at(-1);
  const outbound=objective.path.slice();
  const home=[...outbound.slice(0,-1)].reverse().concat([scene.entry]);
  const nearRoute=choices.slice().sort((a,b)=>{
    const distance=e=>Math.min(...[scene.entry,...outbound].map(p=>near(p,point(e))));
    return distance(a)-distance(b);
  });
  const results=[];
  if(outbound.length&&nearRoute.length){
    for(const discipline of ['magery','swords']){
      results.push(exercise(grid,scene.entry,nearRoute.slice(0,3),discipline,'outbound',outbound,false,trials));
      results.push(exercise(grid,objective.at,occupants(scene,objective.at,nearRoute[0]),discipline,'return',home,false,trials));
    }
  }
  const pair=exposure(scene,grid,nearRoute.slice(0,10),passable);
  if(pair)for(const discipline of ['magery','swords']){
    results.push(exercise(grid,pair.start,[pair.primary],discipline,'exposed',pair.exposed,true,trials));
    results.push(exercise(grid,pair.start,[pair.primary],discipline,'cover',pair.cover,true,trials));
  }
  const covers=pair?{start:pair.start,exposed:pair.exposed,cover:pair.cover,coveredSteps:pair.coveredSteps,
    species:pair.id,id:pair.primary.id}:null;
  const combatants=pair?occupants(scene,pair.start,pair.primary,2):[];
  const candidates=scene.enemies.filter(e=>e.agg&&!e.mastery&&!e.deepBoss&&!e.lieutenant&&e.kind==='mon');
  return {scene:{id:scene.id,r:scene.r,f:scene.f,kind:scene.kind,origin:scene.origin,entry:scene.entry,forward:scene.forward},
    route:{endpoint:objective.at,steps:outbound.length,foundForward:scene.forward?near(objective.at,scene.forward)<=2.1:null,
      path:outbound,occupiedEnemyCells:scene.enemies.length,nearestPursuer:nearRoute[0]?.name,coveredComparison:covers},
    results, fixture:pair&&combatants.length>1?{grid,start:pair.start,primary:pair.primary,add:combatants[1],
      quality:pair.score,ordinary:candidates.length}:null};
}

function runShard({index,jobs}) {
  const regions=Array.from({length:8},(_,i)=>i+1).filter(r=>(r-1)%jobs===index);
  const surveyed=scenes.filter(s=>regions.includes(s.r)).map(survey);
  const packs=[];
  for(const r of regions){
    const selected=surveyed.filter(s=>s.scene.r===r&&s.fixture).sort((a,b)=>
      b.fixture.quality-a.fixture.quality||Number(b.scene.kind==='dungeon')-Number(a.scene.kind==='dungeon'))[0];
    if(!selected)continue;
    const {grid,start,primary,add}=selected.fixture,number=Math.max(trials,64);
    const rows=[];
    for(const discipline of ['magery','swords','archery'])for(const policy of ['single','natural add','committed pair'])
      for(const injured of [false,true])rows.push({...exercise(grid,start,policy==='single'?[primary]:[primary,add],
        discipline,policy,null,true,number,injured),injured});
    packs.push({scene:selected.scene,results:rows});
}
return {packs,surveyed:surveyed.map(({fixture,...s})=>s)};
}
async function runWorkers(jobs) {
  return Promise.all(Array.from({length:jobs},(_,index)=>new Promise((resolve,reject)=>{
    const worker=new Worker(__filename,{argv:process.argv.slice(2),workerData:{index,jobs}});
    worker.once('message',resolve);
    worker.once('error',reject);
    worker.once('exit',code=>{if(code)reject(new Error('Study worker exited '+code));});
  })));
}

async function main() {
  const complete=jobs===1?[runShard({index:0,jobs})]:await runWorkers(jobs);
  const packs=complete.flatMap(row=>row.packs).sort((a,b)=>a.scene.r-b.scene.r);
  const surveyed=complete.flatMap(row=>row.surveyed).sort((a,b)=>a.scene.r-b.scene.r||a.scene.id.localeCompare(b.scene.id));
  const regional=Array.from({length:8},(_,i)=>{
    const r=i+1,local=surveyed.filter(s=>s.scene.r===r);
    const summary=(policy)=>local.flatMap(x=>x.results).filter(x=>x.policy===policy)
      .reduce((t,v)=>({runs:t.runs+v.number,affected:t.affected+v.affected,deaths:t.deaths+v.ends.death,
        stalled:t.stalled+v.ends.timeout,shots:t.shots+v.launches,contacts:t.contacts+v.contacts,damage:t.damage+v.damage}),
      {runs:0,affected:0,deaths:0,stalled:0,shots:0,contacts:0,damage:0});
    return {r,sceneCount:local.length,coveragePairs:local.filter(s=>s.route.coveredComparison).length,
      inbound:summary('outbound'),return:summary('return'),exposed:summary('exposed'),cover:summary('cover')};
});
  assert(regional.some(r=>r.exposed.shots>0&&r.exposed.contacts>0),
    'Exposure replays produced no ranged contact. Check live actor placement and simulation.');
  assert(packs.some(p=>p.results.some(r=>r.maxPursuers>=2&&r.totalAttacks>0)),
    'Pack replays produced no combat with two pursuers.');
fs.writeFileSync(output,JSON.stringify({sourceHash:createHash('sha256').update(source).digest('hex'),release,
  seed,trials,regional,packs,scenes:surveyed,
  assumptions:['Routes use actual form of the live passable and opaque tiles, with optional gates left in their exported state. Endpoints are within two tiles of the stairs or major objective. A floor route is a sampled lane through the layout, not a simulated quest unlock.',
    'Natural travel draws only the three nearest authored enemies for each direction. Character skill matches the selected primary enemy, so an add can outlevel that character. Comparing exposed and covered movement starts one actual ranged enemy engaged from the same tile and uses equal-length clear paths. Starts with no suitable ranged sightline are reported without paired exposure.',
    'The movement-only route stops on reaching its endpoint or after a short active-time limit. Replay uses fixed running speed and omits body blocking, other players and display input lag. Results separate geometric projectile contact from landed damage.',
    'Pack evidence compares the same opponents and route with one engaged, an additional natural pursuer, and two pre-engaged. Injured arms start at 55% HP and answer 75% correctly. Fresh arms start at full HP and answer 90% correctly.']
},null,1)+'\n');
console.table(regional.map(r=>({region:r.r,scenes:r.sceneCount,coverPairs:r.coveragePairs,
  exposedHits:r.exposed.contacts,coverHits:r.cover.contacts,inboundDeaths:r.inbound.deaths,returnDeaths:r.return.deaths})));
console.log(packs.length+' regions with real two-enemy pull samples');
}
if(isMainThread)main().catch(error=>{console.error(error);process.exitCode=1;});
else parentPort.postMessage(runShard(workerData));
