const { test } = require('node:test');
const assert = require('node:assert/strict');
const FirstDay = require('../src/first_day');
const Companion = require('../src/companion');
const World = require('../src/world');
globalThis.World = World;
const Engine = require('../src/engine');
const init = require('sql.js/dist/sql-asm.js');

test('the first lesson accepts the current table and earlier drafts, and rejects writes', async () => {
  Engine.init(await init(), World);
  const db = Engine.scratch(FirstDay.script);
  assert.equal(FirstDay.grade(db, FirstDay.tasks[0], 'SELECT order_id FROM orders', Engine).ok, true);
  assert.equal(FirstDay.grade(db, FirstDay.tasks[0], '/* saved draft */ select m.name from manifest m;', Engine).ok, true);
  assert.equal(FirstDay.grade(db, FirstDay.tasks[0], 'SELECT quantity FROM manifest', Engine).ok, false);
  assert.equal(FirstDay.grade(db,FirstDay.tasks[0],'WITH supplies AS (SELECT name FROM manifest) SELECT name FROM supplies',Engine).ok,true);
  assert.ok(db.read('DELETE FROM manifest').err);
  assert.ok(db.read('WITH supplies AS (SELECT name FROM manifest) DELETE FROM manifest').err);
  assert.ok(db.read('SELECT name FROM manifest; DELETE FROM manifest').err);
  assert.equal(db.read('SELECT * FROM manifest').rows.length, 4);
  for (const t of FirstDay.tasks) assert.equal(t.practice ? FirstDay.grade(db,t,t.sql,Engine).ok : Engine.grade(t,t.sql).ok,true);
  db.close();
});
test('automatic conversations follow saved prerequisites and retire at the next step', () => {
  globalThis.ReidLessons=require('../src/reid_lessons');
  const player={path:'warrior',gd:3,seen:{},gk:'gift',inv:[{id:'old'},{id:'gift'}],
    firstDay:{stage:'dojo',oldWeapon:'old'}};
  const copy=() => JSON.parse(JSON.stringify(player));
  const ready=(guideStep) => FirstDay.conversation(copy(),guideStep)?.id ?? null;
  assert.equal(ready({id:'odalys',say:true}),'legacy-odalys');
  player.seen['guide.read.3']=1;
  assert.equal(ready({id:'odalys',say:true}),null);
  player.firstDay.stage='hunt';
  player.gd=4;
  assert.equal(ready(),'gull-hunt');
  player.firstDay.approachOffered=true;
  assert.equal(ready(),'gull-hunt');
  player.firstDay.approachOffered=false;
  player.firstDay.directions=true;
  assert.equal(ready(),null);
  player.firstDay.approachOffered=true;
  assert.equal(ready(),'gull-approach');
  player.firstDay.approach=true;
  assert.equal(ready(),null);
  player.firstDay.stage='reward';
  assert.equal(ready(),'gull-reward');
  player.firstDay.stage='equip';
  assert.equal(ready(),'equip-gift');
  player.firstDay.equipDirections=true;
  assert.equal(ready(),null);
  player.inv.pop();
  assert.equal(ready(),'gift-unavailable');
  player.firstDay.stage='sell';
  assert.equal(ready(),'sell-old-weapon');
  player.firstDay.saleDirections=true;
  assert.equal(ready(),null);
  player.inv.pop();
  assert.equal(ready(),'old-weapon-unavailable');
  player.firstDay.stage='introduction';
  assert.equal(ready(),'reid-introduction');
  player.firstDay.stage='activity';
  assert.equal(ready(),null);
  player.reidLessons={v:1,water:true};
  assert.equal(ready(),'vault-invitation-farewell');
  player.firstDay.stage='done';
  player.gd=15;
  assert.equal(ready(),null);
  player.seen['guide.farewell.pending']=1;
  assert.equal(ready(),'legacy-farewell');
  delete player.seen['guide.farewell.pending'];
  assert.equal(ready(),null);
});

test('authored dialogue retains SQL punctuation and full thoughts', () => {
  assert.deepEqual(FirstDay.dialogue('Use 100.0. Read the result.\n\nThen try it.'), ['Use 100.0. Read the result.','Then try it.']);
  assert.deepEqual(FirstDay.dialogue(['First thought.','Second thought.']), ['First thought.','Second thought.']);
});
test('companion takes a walkable detour, stops short, and bounds failed searches', () => {
  const free=(x,y)=>x>=0&&x<10&&y>=0&&y<7&&!(x===3&&y<5);
  const path=Companion.route([1,1],[7,1],free);
  assert.ok(path.some(p=>p[1]>=5));
  let prev=[1,1];for(const p of path){assert.ok(free(...p));assert.equal(Math.abs(p[0]-prev[0])+Math.abs(p[1]-prev[1]),1);prev=p;}
  assert.equal(Math.abs(prev[0]-7)+Math.abs(prev[1]-1),2);
  assert.deepEqual(Companion.route([1,1],[7,1],free,4096,0).at(-1),[7,1]);
  assert.deepEqual(Companion.route([1,1],[7,1],()=>false),[]);
  assert.deepEqual(Companion.route([1,1],[100,100],()=>true,5),[]);
});

test('required dojo rounds use one column, two columns, and one simple sort', async () => {
  Engine.init(await init(),World);
  const rounds = [0,1,2].map(FirstDay.techniqueRound);
  assert.deepEqual(rounds.map(t=>t.sql),[
    'SELECT order_id FROM orders',
    'SELECT order_id, order_date FROM orders',
    'SELECT order_id, order_total FROM orders ORDER BY order_total DESC'
  ]);
  for (const t of rounds) assert.equal(Engine.grade(t,t.sql).ok,true);
  assert.equal(Engine.grade(rounds[2],'SELECT order_id, order_total FROM orders ORDER BY order_total ASC').ok,false);
  assert.equal(Engine.grade(rounds[2],rounds[2].model).ok,false);
  assert.equal(FirstDay.techniqueRound(3),null);
});

test('three distinct qualified Harbor Gull victories credit the owning character once',()=>{
  globalThis.CreatureLoot=require('../src/creature_loot');
  const actor={path:'warrior',gd:4,eq:{weapon:'starter'},inv:[{id:'starter',name:'Iron Sword'}]};
  const day=FirstDay.begin(actor), bird={kind:'mon',r:1,inst:{tpl:'b102'}};
  assert.equal(day.oldWeapon,'starter');
  for(const wrong of [{kind:'ambient'},{kind:'corpse'},{hidden:true},{dying:0},{r:2},{dead:1},{inst:{tpl:'b102',art:'a10'}},{inst:{tpl:'b102',elite:true}},{inst:{tpl:'b102',dungeon:true}}]){
    assert.equal(FirstDay.victory(actor,{...bird,...wrong},{}),false);
  }
  for(let i=1;i<=3;i++){
    const life={};
    assert.equal(FirstDay.victory(actor,bird,life),true);
    assert.equal(FirstDay.victory(actor,bird,life),false);
    const restored=JSON.parse(JSON.stringify(actor));
    const {tasks}=FirstDay.trackedObjectives(restored);
    assert.deepEqual(tasks[0].progress,{label:'Harbor Gulls',current:i,total:3,complete:i===3});
  }
  assert.equal(FirstDay.victory(actor,bird,{}),false);
  assert.equal(day.stage,'reward');
  assert.equal(FirstDay.pending(actor),true);
  assert.deepEqual(FirstDay.begin(actor),day);
});

test('the guide, active lesson and independent ranked return follow saved character facts',()=>{
  globalThis.Content=require('../src/quests');
  globalThis.Dojo=require('../src/dojo');
  globalThis.ReidLessons=require('../src/reid_lessons');
  const actor={path:'warrior',gd:8,eq:{},seen:{},dj:{},firstDay:{stage:'activity',dojoReturn:true}};
  const list=()=>FirstDay.trackedObjectives(actor,{isMain:true});
  const snapshot=JSON.stringify(actor);
  assert.equal(list().tasks.length,2);
  assert.equal(list().tamsinPending,false);
  assert.match(list().tasks[1].action,/Hesper.*Tallyport/);
  assert.equal(JSON.stringify(actor),snapshot);
  actor.reidLessons={v:1,water:{row:2,care:1}};
  assert.equal(list().tasks[0].stepId,'farewell');
  assert.equal(list().tamsinPending,true);
  actor.firstDay.stage='done';actor.gd=15;actor.dj[1]={ranked:true};
  assert.equal(list().tamsinPending,false);
  assert.match(list().tasks[0].action,/the master.*Brackwater/);
  actor.been={2:1};
  assert.match(list().tasks[0].action,/Pell Rushing.*Brackwater/);
  for(const source of ['hesper','varrick']){
    actor.trialsSponsor=source;
    assert.match(list().tasks[0].action,/Brackwater/);
  }
  for(let r=2;r<=8;r++)actor.dj[r]={ranked:true};
  assert.deepEqual(list().tasks,[]);
});

test('the old guide step and Tamsin dialogue receipt survive independent task selection',()=>{
  const actor={gd:9,tut:2,path:'mage',seen:{}};
  const guideStep={id:'bank',action:'Deposit gold at the bank',target:{kind:'entity',id:'banker'}};
  const tasks=()=>FirstDay.trackedObjectives(actor,{guideStep});
  assert.equal(tasks().tasks[0].target,guideStep.target);
  assert.equal(tasks().tamsinPending,true);
  actor.seen['guide.read.9']=1;
  assert.equal(tasks().tamsinPending,false);
  actor.gd=15;
  assert.deepEqual(tasks(),{tasks:[],tamsinPending:false});
});


test('any one Reid completion hands off to the real Floor 1 seal, independently of ranked practice',()=>{
  globalThis.ReidLessons=require('../src/reid_lessons');
  globalThis.Dojo=require('../src/dojo');
  globalThis.Content=require('../src/quests');
  const actor={path:'warrior',gd:8,dj:{},firstDay:{stage:'activity',dojoReturn:true}};
  assert.equal(FirstDay.finishGuide(actor,{trackVault:true}),false);
  actor.reidLessons={v:1,water:{row:2,care:1}};
  assert.equal(ReidLessons.graduated(actor),false);
  assert.equal(FirstDay.step(actor),'farewell');
  for(const trackedTask of [undefined,false,'first-day','dojo-return','town.chosen']){
    const other=structuredClone({...actor,trackedTask});
    assert.equal(FirstDay.finishGuide(other),true);
    assert.equal(other.firstDay.stage,'done');
    assert.equal(other.firstDay.vaultIntro,undefined);
    assert.equal(other.trackedTask,trackedTask==='first-day'?undefined:trackedTask);
    assert.equal(FirstDay.trackedObjectives(other).tasks.some(row=>row.taskId==='first-day'),false);
  }
  const completed=structuredClone({...actor,trackedTask:'town.chosen'});
  assert.equal(FirstDay.finishGuide(completed,{alreadySealed:true}),true);
  assert.equal(completed.firstDay.vaultIntro,'complete');
  assert.equal(completed.trackedTask,'town.chosen');
  assert.equal(FirstDay.finishGuide(actor,{trackVault:true}),true);
  assert.equal(actor.trackedTask,'first-day');
  assert.equal(FirstDay.finishGuide(actor,{trackVault:true}),false);
  actor.gd=15;
  const first=(dungeon)=>FirstDay.trackedObjectives(actor,{dungeon}).tasks[0];
  assert.deepEqual(first().target,{kind:'stairs',region:1});
  assert.deepEqual(first({r:1,f:0,tutorial:true}).target,{kind:'stairs',region:1});
  assert.deepEqual(first({r:1,f:0,tutorial:false}).target,{kind:'seal',region:1,floor:0});
  assert.equal(FirstDay.trackedObjectives(actor).tasks[1].status,'available');
  for(const [run,enemy] of [
    [{r:1,f:0,tutorial:true},{lieutenant:true}],
    [{r:1,f:0},{tutorial:true,lieutenant:true}],
    [{r:1,f:0},{lieutenant:false}],
    [{r:1,f:1},{lieutenant:true}],
    [{r:2,f:0},{lieutenant:true}]
  ])assert.equal(FirstDay.recordVaultSeal(actor,run,enemy),false);
  assert.equal(FirstDay.recordVaultSeal(actor,{r:1,f:0},{lieutenant:true}),true);
  assert.equal(FirstDay.recordVaultSeal(actor,{r:1,f:0},{lieutenant:true}),false);
  const restored=JSON.parse(JSON.stringify(actor));
  assert.equal(FirstDay.trackedObjectives(restored).tasks[0].status,'complete');
  assert.equal(FirstDay.conversation(restored),null);
});
