const {before,test}=require('node:test');
const assert=require('node:assert/strict');
const init=require('sql.js/dist/sql-wasm-inline.js');
const Engine=require('../src/engine');
const World=require('../src/world');
const TownQuests=require('../src/town_quests');
const KellArchive=require('../src/kell_archive');
const Progression=require('../src/progression');
const Trials=require('../src/slice_trials');

before(async()=>Engine.init(await init(),World));

test('every town has two executable, isolated SQL exercises using supported skills',()=>{
  assert.equal(TownQuests.towns.length,8);
  for(const quest of TownQuests.towns){
    assert.equal(TownQuests.forTown(quest.r),quest);
    assert.equal(quest.paths.length,2);
    assert.ok([1,2].includes(quest.giver));
    assert.ok([1,2].includes(quest.worker));
    assert.notEqual(quest.giver,quest.worker);
    assert.ok(quest.workerMenu.length&&quest.retry.length&&quest.return.length&&quest.done.length);
    for(const path of quest.paths){
      assert.ok(path.skills.every(skill=>Progression.ids.includes(skill)),path.id);
      const task=TownQuests.task(quest,path);
      assert.equal(task.schemaOnly,true);
      assert.equal(TownQuests.grade(task,task.sql,Engine).grade,'correct');
      if(task.rollback){
        const directWrite=task.sql.slice(task.sql.lastIndexOf('UPDATE'));
        assert.equal(Engine.grade(task,directWrite).grade,'correct');
        assert.equal(TownQuests.grade(task,directWrite,Engine).grade,'wrong');
        assert.equal(TownQuests.grade(task,task.sql.replace('ROLLBACK','COMMIT'),Engine).grade,'wrong');
        assert.equal(TownQuests.grade(task,task.sql.replace('sequence = 2','sequence = 3'),Engine).grade,'wrong');
        const equivalent=task.sql.replace('BEGIN','BEGIN IMMEDIATE TRANSACTION').replace('sequence = 2','sequence IN (2)')
          .replace('ROLLBACK;','ROLLBACK TRANSACTION; BEGIN;')+' COMMIT;';
        assert.equal(TownQuests.grade(task,equivalent,Engine).grade,'correct');
        assert.equal(TownQuests.grade(task,equivalent.replace('COMMIT;',''),Engine).grade,'wrong');
        assert.equal(TownQuests.grade(task,task.sql,Engine).grade,'correct','Each attempt has a fresh disposable form');
      }else{
        assert.equal(Engine.grade(task,'SELECT NULL').grade,'wrong');
        assert.ok(Engine.grade(task,'SELECT FROM').err);
        assert.ok(Engine.grade(task,'SELECT * FROM customers').err);
      }
    }
  }
});

test('each character can switch work route before success and claim once after restoring',()=>{
  const reload=character=>JSON.parse(JSON.stringify(character));
  for(const quest of TownQuests.towns){
    let actor={done:{c101:true}};
    const alternate={};
    const first=quest.paths[0].id,second=quest.paths[1].id;
    assert.equal(TownQuests.state(actor,quest).phase,'available');
    assert.equal(TownQuests.advance(actor,quest,'work',first),false);
    assert.equal(TownQuests.advance(actor,quest,'accept'),true);
    assert.equal(TownQuests.advance(actor,quest,'accept'),false);
    actor=reload(actor);
    assert.equal(TownQuests.state(actor,quest).phase,'accepted');
    assert.equal(TownQuests.advance(actor,quest,'work','invalid'),false);
    assert.equal(TownQuests.advance(actor,quest,'retry'),true);
    assert.equal(TownQuests.state(reload(actor),quest).retried,true);
    assert.equal(TownQuests.advance(actor,quest,'claim'),false);
    assert.equal(TownQuests.advance(actor,quest,'work',second),true);
    actor=reload(actor);
    assert.equal(TownQuests.advance(actor,quest,'work',first),false);
    assert.equal(TownQuests.state(actor,quest).path,second);
    assert.equal(TownQuests.advance(actor,quest,'claim'),true);
    assert.equal(TownQuests.advance(reload(actor),quest,'claim'),false);
    assert.equal(TownQuests.state(alternate,quest).phase,'available');
    assert.equal(TownQuests.advance(alternate,quest,'accept'),true);
    assert.equal(TownQuests.advance(alternate,quest,'retry'),true);
    assert.equal(TownQuests.advance(alternate,quest,'claim'),false);
    assert.equal(TownQuests.advance(alternate,quest,'work',first),true);
    const restoredAlternate=reload(alternate);
    assert.equal(TownQuests.state(restoredAlternate,quest).path,first);
    assert.equal(TownQuests.advance(restoredAlternate,quest,'claim'),true);
    assert.equal(TownQuests.advance(reload(restoredAlternate),quest,'claim'),false);
    assert.deepEqual(actor.done,{c101:true});
  }
});

test('sponsorship is explicit, reload-safe and independent of tournament wins',()=>{
  const state={dj:{1:{champ:true,master:true}}};
  assert.equal(Trials.sponsored(state),false);
  assert.equal(Trials.sponsor(state,'hesper'),false);
  state.dj[1].ranked=true;
  assert.equal(Trials.sponsored(state),false);
  assert.equal(Trials.sponsor(state,'hesper'),true);
  assert.equal(Trials.sponsored(JSON.parse(JSON.stringify(state))),true);
  assert.equal(Trials.sponsor(state,'varrick'),false);
  assert.equal(state.trialsSponsor,'hesper');
  const early={};
  assert.equal(Trials.sponsor(early,'varrick'),true);
  assert.equal(early.trialsSponsor,'varrick');
  const prior={boss:{4:1}};
  assert.equal(Trials.sponsored(prior),true);
  assert.equal(Trials.sponsor(prior,'varrick'),false);
  assert.equal(prior.trialsSponsor,undefined);
  assert.equal(Trials.sponsored({won:true}),true);
  assert.equal(Trials.sponsored({boss:{1:0}}),false);
});

const Tasks = require('../src/task_tracking');
const regions = TownQuests.towns.map(q=>({name:'Region '+q.r}));
const context = {
  main:true, towns:TownQuests, trials:Trials, regions, masters:regions, bosses:regions,
  folk:regions.map(()=>[['Circle master'],['Worker one'],['Worker two']]),
  rumors:regions.map((_,i)=>({id:'rumor'+i,title:'Tavern work'})),
  rumorReady:()=>false
};
test('regional tasks honor discovery, remote accepted work and role gates',()=>{
  const actor={region:1,been:{1:1}};
  const before=JSON.stringify(actor);
  const start=Tasks.regional(actor,context);
  assert.equal(JSON.stringify(actor),before);
  assert.ok(start.length>0 && start.every(row=>row.target.region===1));
  const remote=TownQuests.forTown(5), id='town.'+remote.id;
  TownQuests.advance(actor,remote,'accept');
  const rows=Tasks.regional(actor,context);
  const accepted=rows.find(row=>row.taskId===id);
  const nextAction='Speak to '+context.folk[4][remote.worker][0];
  assert.equal(accepted.target.i,remote.worker);
  assert.equal(accepted.preview,nextAction);
  assert.equal(accepted.action,remote.title+' · '+nextAction);
  assert.equal(rows.filter(row=>row.target.region===5).length,1);
  assert.equal(Tasks.selected(rows,id).taskId,id);
  TownQuests.advance(actor,remote,'work',remote.paths[0].id);
  assert.equal(Tasks.selected(Tasks.regional(actor,context),id).target.i,remote.giver);
  TownQuests.advance(actor,remote,'claim',remote.paths[0].id);
  const finished=Tasks.regional(actor,{...context,main:false});
  assert.equal(finished.find(row=>row.taskId===id).status,'complete');
  assert.notEqual(Tasks.selected(finished,id)?.taskId,id);
  assert.ok(finished.every(x=>x.group!=='Trials'));
});
test('tracking retains the task through a checked step and ignores stale selections',()=>{
  const hunt={taskId:'intro.gulls',stepId:'report',action:'Talk to Tamsin',status:'active',
    progress:{label:'Gulls',current:3,total:3,complete:true}};
  assert.equal(Tasks.selected([hunt],'intro.gulls'),hunt);
  assert.equal(Tasks.selected([hunt],'expired'),null);
  assert.equal(Tasks.selected([hunt],false),null);
  assert.equal(hunt.status,'active');
  assert.equal(Tasks.selected([{...hunt,status:'complete'}],hunt.taskId),null);
  assert.equal(Tasks.selected([],null),null);
});

test('a secondary character gets no route from a dojo offer, dungeon visit or another active job',()=>{
  const actor={region:1,been:{1:1}};
  const offers=Tasks.regional(actor,{...context,main:false});
  assert.equal(offers[0].taskId,'dojo-return');
  assert.equal(Tasks.selected(offers),null);
  const vault={taskId:'vault.1.today',status:'active',target:{kind:'keeper'}};
  const done={taskId:'town.done',status:'complete'};
  const rows=[...offers,vault,done];
  for(const id of [undefined,null,false,'town.done','vault.1.yesterday'])
    assert.equal(Tasks.selected(rows,id),null);
  assert.equal(Tasks.selected(rows,vault.taskId),vault);
  assert.equal(Tasks.selected(rows,'dojo-return'),offers[0]);
});

test('one rank selection advances independently of either sponsorship route',()=>{
  const actor={region:1,been:{1:1},dj:{1:{ranked:true}}};
  const rows=Tasks.regional(actor,context);
  assert.equal(Tasks.selected(rows,'dojo-return').target.region,2);
  assert.equal(rows.filter(row=>row.taskId==='dojo-return').length,1);
  assert.deepEqual(rows.filter(row=>row.taskId.startsWith('sponsor.')).map(row=>row.target.region),[1,1]);
  assert.ok(Tasks.regional(actor,{...context,hasRankTask:true}).every(row=>row.taskId!=='dojo-return'));
  assert.equal(Trials.sponsor(actor,'varrick'),true);
  const entered=Tasks.regional(actor,context);
  assert.equal(Tasks.selected(entered,'dojo-return').target.region,2);
  assert.ok(entered.every(row=>!row.taskId.startsWith('sponsor.')));
  for(let r=2;r<=8;r++)actor.dj[r]={ranked:true};
  const done=Tasks.regional(actor,context).find(row=>row.taskId==='dojo-return');
  assert.equal(done.status,'complete');assert.equal(done.progress.current,8);
});

test('Kell offers only recognized carried specimens at current quantity', () => {
  const effects = {info:id => id === 'dreamveil' || id === 'ghostcap' ? {name:id} : null};
  const goods = {'specimen:fungus-dreamveil':2,'specimen:fungus-ghostcap':0,
    'specimen:fungus-starspore':1,'specimen:fungus-unknown':3};
  const actor = {farmGoods:goods};
  assert.deepEqual(KellArchive.available(actor,effects),['dreamveil']);
  goods['specimen:fungus-dreamveil'] = 0;
  assert.deepEqual(KellArchive.available(actor,effects),[]);
  assert.deepEqual(KellArchive.available(actor,null),[]);
});

test('Kell records an authored account only after the same character experiences its motif', () => {
  const effects = {experienced:(actor,motif) => actor.seen === motif};
  const actor = {seen:KellArchive.motif,gold:4,xp:6,mastery:true};
  const other = {gold:4};
  assert.equal(KellArchive.account(other,effects,'bell'),false);
  assert.equal(KellArchive.account(actor,effects,'unlisted'),false);
  assert.equal(KellArchive.account(actor,effects,'bell'),true);
  assert.deepEqual(JSON.parse(JSON.stringify(actor)),{...actor,kellVisionAccount:'bell'});
  assert.equal(KellArchive.account(actor,effects,'silent'),false);
  assert.equal(actor.kellVisionAccount,'bell');
  assert.deepEqual([actor.gold,actor.xp,actor.mastery],[4,6,true]);
  assert.equal(other.kellVisionAccount,undefined);
});

test('Kell gathering follows phase and current weather without elapsed-time state', () => {
  assert.equal(KellArchive.gathering('day',{kind:'rain',intensity:.5}),'day');
  assert.equal(KellArchive.gathering('dusk',{kind:'rain',intensity:.5}),'shelter');
  assert.equal(KellArchive.gathering('night',{kind:'snow',intensity:.2}),'shelter');
  assert.equal(KellArchive.gathering('night',{kind:'mist',intensity:.2}),'court');
  assert.equal(KellArchive.gathering('night',{kind:'rain',intensity:0}),'court');
  assert.equal(KellArchive.gathering('dawn',null),'day');
});
