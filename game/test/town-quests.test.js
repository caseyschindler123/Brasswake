const {before,test}=require('node:test');
const assert=require('node:assert/strict');
const init=require('sql.js/dist/sql-wasm-inline.js');
const Engine=require('../src/engine');
const World=require('../src/world');
const TownQuests=require('../src/town_quests');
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
