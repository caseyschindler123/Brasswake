'use strict';
const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls,checkpoint}=require('./player.cjs');
const mastery=require('../../src/sql_mastery');

async function learner(ctx){
  const {page,url,profile}=ctx;
  const {use,button}=controls(ctx);
  assert.equal(new URL(url).hostname,'localhost');
  if(profile.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const seed=account(), world=seed.worlds[0];
  world.slots[0].gd=-1;
  world.slots[0].firstDay=null;
  world.sqlMastery=mastery.fresh();
  const learning=require('../../src/learning');
  world.learning=learning.fresh();
  const rows=Array.from({length:3},(_,i)=>({key:String(i).padStart(16,'0'),ok:true,data:'ledger'+i,variant:'report'+i}));
  for(const family of learning.FAMILIES.filter(f=>f.circle===1)){
    world.sqlMastery.families[family.id]=rows;
    for(const id of family.concepts)world.learning.evidence[id]={attempts:rows};
  }
  Object.assign(world.sqlMastery.circles[1],{stage:4,attempts:25,recent:Array(20).fill(1)});
  assert.ok(mastery.summary(world,1).ready);
  await page.addInitScript(({seed,key,origin})=>{
    if(window===top&&location.origin===origin&&!localStorage.length)localStorage.setItem(key,JSON.stringify(seed));
  },{seed,key,origin:new URL(url).origin});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await use(button('Character'));
  const sql=page.locator('#registered-menu select:visible, #registered-menu button[data-menu-section="sql"]:visible').first();
  await sql.waitFor();
  if(await sql.evaluate(el=>el.tagName==='SELECT'))await sql.selectOption('sql');
  else await use(sql);
  await use('[data-menu-action="character.inspect"][data-menu-target="progress"]:visible');
  await use('[data-menu-target="circle-1"]:visible');
  const select='.sql-study summary', check='[data-a="studycheck"]';
  await page.locator(check).waitFor();
  await page.locator('.sql-study').filter({hasText:'5/5 topics covered'}).waitFor();
  const current=page.locator('.mastery-current');
  assert.match(await current.innerText(),/^80%/);
  await use(current);
  assert.match(await page.locator('.mastery-cell-detail').innerText(),/80% automatic.*\+16% bonus/);
  await checkpoint(ctx,'before-transfer');
  await use(select);
  await page.locator('[data-learner]').fill('Alex');
  await use('[data-a="studyadd"]');
  await page.locator('.sql-study h3').filter({hasText:'Alex'}).waitFor();
  await page.locator('.sql-study').filter({hasText:'0/5 topics covered'}).waitFor();
  assert.equal(await page.locator(check).count(),0,'A new learner cannot inherit a household invitation');
  await use(select);
  await use('[data-a="studyswitch"][data-name=""]');
  for(const step of [0,1]){
    const task=mastery.checkTask(world,1);
    assert.equal(task.assessment.step,step);
    await use(check);
    const editor=page.locator('#sql:visible');
    await editor.waitFor();
    assert.equal(await button('Assist').count(),0);
    const sql=task.sql+' -- choice: '+task.assessment.answer;
    await editor.fill(sql);
    await use(button('Run'));
    const result=step?'Circle mastered.':'Production and interpretation passed.';
    await page.getByText(result,{exact:false}).first().waitFor();
    mastery.assess(world,task,{sql,correct:true,assisted:false,at:Date.now()});
    await use(button('Continue'));
  }
  await page.locator('.sql-study h3').filter({hasText:'Mastered'}).waitFor();
  assert.equal(await page.locator(check).count(),0);
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).worlds[0],key);
  assert.equal(mastery.summary(saved,1).allowance,120);
  assert.match(await current.innerText(),/^100%/);
  assert.equal(saved.sqlMastery.learners[0].sqlMastery.circles[1].masteredAt,null);
  await checkpoint(ctx,'household-progress');
  await use(select);
  await use('[data-a="studyswitch"][data-name="Alex"]');
  await page.locator('.sql-study h3').filter({hasText:'Alex'}).waitFor();
  await use('[data-menu-action="ledger.practice"][data-menu-target="filter"]:visible');
  await page.locator('#sql:visible').fill('SELECT 1');
  await use(button('Run'));
  await page.getByText('Alex · Attempt counted toward mastery. 1 qualifying attempt in Circle I.').waitFor();
  const practiced=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).worlds[0],key);
  assert.equal(mastery.personal(practiced,1).attempts,1);
  assert.equal(mastery.summary(practiced,1).attempts,26);
  await checkpoint(ctx,'personal-practice');
}
async function conceptReader(ctx){
  const {page,profile}=ctx,{use}=controls(ctx);
  const {enter}=require('./player.cjs');
  if(profile.startsWith('phone'))await page.setViewportSize({width:740,height:360});
  await enter(ctx,'Nova',{gd:-1,tut:3,firstDay:null,prologue:{v:1,phase:'done',named:true}});
  await page.evaluate(()=>{
    if(!Scene.enterHall(1))throw Error('Missing training hall');
    const e=Scene.find(actor=>actor.kind==='master'&&actor.r===1);
    for(const [x,y]of [[0,1],[0,-1],[1,0],[-1,0]]){
      Scene.hop(e.x+x,e.y+y);
      if(Scene.farmReach(e))break;
    }
    if(!Scene.farmReach(e))throw Error('Cannot approach the teacher');
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await page.evaluate(()=>__bw.HOST.interact(Scene.find(actor=>actor.kind==='master'&&actor.r===1)));
  const target=id=>page.locator('[data-menu-target="'+id+'"]:visible').first();
  await use(target('primary'));
  await use('[data-menu-action="dojo.learn"]:visible');
  const score=()=>page.evaluate(()=>JSON.stringify(__bw.A.worlds[0].sqlMastery));
  const before=await score();
  await use(target('filter'));
  const reader=page.locator('.study-reference .lesson-demo[data-demo="filter"]:visible');
  await reader.waitFor();
  assert.match(await target('practice').innerText(),/Practice here in Tallyport/);
  const read=async box=>{
    assert.equal(await box.locator('.study-answer table').isVisible(),false);
    assert.match(await box.locator('.study-predict').innerText(),/Blocked/);
    await use(box.locator('.study-answer > summary'));
    const result=box.locator('.study-answer table');
    await result.waitFor();
    assert.equal(await result.locator('tbody tr').count(),1);
    assert.match(await result.innerText(),/IT0018/);
    assert.ok(await box.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  };
  await read(reader);
  await use(reader.locator('.study-variation > summary'));
  await reader.locator('.study-variation[open]').waitFor();
  assert.match(await reader.locator('.study-variation pre').textContent(),/Blocked\s*=\s*0/);
  assert.equal(await score(),before);
  await checkpoint(ctx,'read-filter');
  await use(target('practice'));
  await page.locator('[data-menu-page="ledger.lessons.practice"]:visible').waitFor();
  await use(target('practice'));
  const demo=page.locator('#enc .lesson-demo[data-demo="filter"]');
  await demo.waitFor();
  await read(demo);
  await use(demo.locator('.study-example button'));
  await page.locator('#enc [data-variation="true"]').waitFor();
  assert.equal(await demo.locator('.study-answer tbody tr').count(),17);
  assert.ok(!await demo.getByText('IT0018',{exact:true}).isVisible());
  await checkpoint(ctx,'unblocked');
  await use(demo.locator('.study-example button'));
  await page.locator('#enc [data-variation="false"]').waitFor();
  assert.equal(await demo.locator('.study-answer[open]').count(),0);
  await use('#enc [data-a="qturn"]');
  await page.getByRole('textbox',{name:'SQL query'}).waitFor();
  assert.equal(await page.locator('.lesson-demo:visible').count(),0);
}
module.exports={name:'ledger-learner',run:learner,localOnly:true,timeout:120000,conceptReader};
