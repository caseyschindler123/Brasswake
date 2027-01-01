'use strict';

const assert=require('node:assert/strict');
const {account,key}=require('../continuity/data.cjs');
const {controls,checkpoint,muteUnsupported}=require('./player.cjs');
const Cast=require('../../src/fishing_cast');
const Catalog=require('../../src/fishing_catalog');
const Learning=require('../../src/learning');
const Atlas=require('../../src/world_atlas');
const Expansion=require('../../src/world_expansion_save');

// Resume a paid hook at its saved question. Neither the SQL grader nor
// settlement is mocked. Opposite draws force an escape and a landing.
function seedHooks(){
  const owner=account(), world=owner.worlds[0];
  const fish=Catalog.get('fish-harbor-sprat'),task=Learning.business(fish.sqlCircle,2);
  const {water:[x,y],approach}=Atlas.fishingDestinations.get('f1-pier');
  world.fishingLayout=Expansion.revision;
  for(const i of [0,4]){
    const s=world.slots[i],at=Date.now()-(i?10000:90000);
    s.fishingLayout=Expansion.revision;
    s.wv=Expansion.revision;
    s.region=1;
    s.pos=[...approach];
    s.gd=-1;
    s.progression.xp=1462; // Level seven supports the added fishing points.
    s.sk.fishing=45;
    const cast=Cast.reserve(s,0,{
      target:{x,y},patch:{id:'pier-'+i,cell:[x-x%2,y-y%2],expires:at+45000},
      context:{access:'shore',fid:'f1-pier',region:1,bodyId:'outer-sea',waterTile:[x,y],stance:approach},
      candidate:{kind:'bite',id:fish.id,massMg:10000,day:1,landingDraw:i?0:.999},
      skill:45,difficulty:fish.difficulty,draw:0
    },at,world);
    Cast.activate(s,0,cast.id,cast.readyAt);
    assert.equal(Cast.resolve(s,0,cast.id,{elapsed:750,now:cast.readyAt+750}).phase,'sql');
    cast.task={id:task.id,manuscriptCopy:1};
  }
  return {owner,fish,task};
}

async function run(ctx){
  const {page,url}=ctx,{use,button,see}=controls(ctx),{owner,fish,task}=seedHooks();
  assert.equal(new URL(url).hostname,'localhost');
  await page.addInitScript(({origin,key,owner})=>{
    if(window!==top||location.origin!==origin||sessionStorage.fishingReview)return;
    if(localStorage.length)throw Error('Expected disposable origin');
    localStorage.setItem(key,JSON.stringify(owner));
    sessionStorage.fishingReview='seeded';
  },{origin:new URL(url).origin,key,owner});
  const editor=page.getByRole('textbox',{name:'SQL query'});
  const invitation=page.locator('#combat-sql-feedback');
  const review=page.locator('.post-action-sql');
  const compact=text=>text.replace(/\s+/g,' ').trim().toLowerCase();
  const saved=index=>page.evaluate(({key,index})=>{
    const s=JSON.parse(localStorage.getItem(key)).worlds[0].slots[index];
    const book=s.fishingRecords?.worlds?.[0];
    return {active:s.fishingCast.active?.id,last:s.fishingCast.last,stock:book?.stock||{},
      count:book?.sequence||0,stats:s.stats?.q,skill:s.sk.fishing,gold:s.gold,xp:s.progression.xp};
  },{key,index});
  for(const index of [0,4]){
    const correct=index===4, grade=correct?'correct':'wrong', actor=owner.worlds[0].slots[index];
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
    await muteUnsupported(ctx);
    await use('[data-menu-action="session.play"][data-menu-target="'+actor.uid+'"]:visible');
    await editor.waitFor({timeout:65000});
    assert.equal(await invitation.isVisible(),false);
    if(!correct){
      await editor.fill('SELEC 1');
      await use(button('Run'));
      await see('#registered-menu',/One repair/);
      assert.equal(await editor.inputValue(),'SELEC 1');
      assert.equal(await page.locator('.query-solution,.post-action-sql').count(),0);
      assert.equal(await invitation.isVisible(),false);
      assert.equal((await saved(index)).active,actor.fishingCast.active.id);
      await checkpoint(ctx,'fishing-repair');
    }
    await editor.fill(correct?task.sql:'SELECT 1');
    await use(button('Run'));
    await invitation.waitFor();
    assert.equal(await invitation.getAttribute('aria-label'),'Review SQL · '+grade);
    assert.doesNotMatch(await invitation.innerText(),/%|power/i);
    const before=await saved(index);
    await checkpoint(ctx,'fishing-'+grade+'-review');
    await use(invitation);
    const solution=review.locator('> .query-pair .query-solution pre');
    await solution.waitFor();
    assert.equal(before.last.id,actor.fishingCast.active.id);
    assert.equal(before.stats,1,'Exactly one final SQL attempt');
    assert.equal(before.last.grade,grade);
    assert.equal(before.last.status,correct?'landed':'escaped');
    assert.equal(before.active,undefined);
    assert.equal(before.count,correct?1:0);
    assert.equal(Object.keys(before.stock).length,before.count);
    if(correct)assert.equal(Object.values(before.stock)[0].id,fish.id);
    assert.equal(compact(await solution.textContent()),compact(task.sql));
    assert.equal(await review.locator('.query-yours:visible,.query-power,meter').count(),0);
    assert.equal(await button('Run').count(),0);
    await checkpoint(ctx,'fishing-'+grade+'-solution');
    await use(review.getByText('Explain',{exact:true}));
    const details=review.locator('details[open]');
    await details.locator('.query-solution pre').waitFor();
    assert.ok((await details.innerText()).includes(task.ask));
    if(correct){
      assert.equal(await details.locator('.query-yours').count(),0);
      assert.equal(compact(await details.locator('.query-solution pre').textContent()),compact(task.sql));
    }else{
      assert.equal(await details.locator('.query-yours pre').textContent(),'SELECT 1');
      assert.equal(compact(await details.locator('.query-solution pre').textContent()),compact(task.sql));
      assert.match(await details.innerText(),/1 row returned/);
    }
    assert.doesNotMatch(await review.innerText(),/query power|% damage|kill XP/i);
    await checkpoint(ctx,'fishing-'+grade+'-explained');
    await use(button('Close'));
    await review.waitFor({state:'hidden'});
    assert.equal(await invitation.isVisible(),false);
    assert.deepEqual(await saved(index),before,'Review must not regrade SQL, award XP or deliver a second catch');
  }
}
module.exports=[{name:'fishing-feedback',run,localOnly:true,timeout:120000}];
