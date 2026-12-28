'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint}=require('./player.cjs');
const plan=require('../../src/tallyport_plan');

async function run(ctx) {
  const {page}=ctx;
  const {use,button}=controls(ctx);
  // An interrupted walk at the former cart door must resume at the new one.
  const pos=[1009,2117];
  const resume=await enter(ctx,'Mira',{pos,wv:4,tallyportLayout:plan.layoutRevision,regionalLayout:2,
    gd:3,tut:0,firstDay:{stage:'dojo',version:1},prologue:{v:1,phase:'done',named:true},
    walkAshore:{owner:'c90000',version:1,stop:4,skipped:false,handoff:false}});
  const state=()=>page.evaluate(()=>{
    const a=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const actor=a.worlds[0].slots[0];
    return [actor.gold,actor.walkAshore.stop,actor.walkAshore.gift?.gold];
  });
  const gift=page.locator('[data-story-scene]').filter({hasText:'My aunt Edda'});
  await gift.waitFor({timeout:20000});
  assert.deepEqual(await page.evaluate(()=>[Scene.pos(),__bw.S.regionalLayout]),
    [plan.buildings.find(b=>b.id===7).doors[0].out,3]);
  assert.deepEqual(await state(),[120,4,10]);
  assert.doesNotMatch(await gift.innerText(),/after that rope/);
  await checkpoint(ctx,'eddas-gift');
  await use(button('I’ll keep the gold'));
  await gift.waitFor({state:'hidden'});
  assert.deepEqual(await state(),[120,5,10]);
  await page.waitForFunction(()=>Scene.guideEnt()?.road==='provisioner');
  await checkpoint(ctx,'lead-to-bakery');
  await page.reload({waitUntil:'domcontentloaded'});
  await resume();
  assert.deepEqual(await state(),[120,5,10]);
  assert.equal(await page.evaluate(()=>Scene.ents().filter(e=>e.kind==='guide').length),1);
  // Exercise actual loss accounting with no guidance immunity or spare gold.
  const losses=await page.evaluate(()=>{
    const {S,makeItem,dropBody}=__bw;
    S.gd=15;S.tut=3;S.firstDay.stage='done';S.gold=S.bank.gold=0;
    S.walkAshore.skipped=true;
    const original=StarterWeapon.bind(S,makeItem('common',1,'weapon','archery',{source:'starter'}),'creation');
    S.inv=[original];
    const outcomes=[];
    for(const mode of ['spare','worn','pole','bank']) {
      const ordinary=makeItem('common',1,'weapon','swords',{source:'starter'});
      S.inv.push(ordinary);
      S.eq.weapon=mode==='worn'?original.id:mode==='pole'?'fishingRod':ordinary.id;
      if (mode==='bank') S.bank.items.push(S.inv.splice(S.inv.indexOf(original),1)[0]);
      const ok=dropBody();
      outcomes.push([ok,S.inv.includes(original),S.bank.items.includes(original),
        S.remains?.profession.entries.some(e=>e.item?.id===ordinary.id),S.bank.gold]);
      S.remains.until=0;
      __bw.surfaceBodies();
      if (S.remains) throw Error('Expired remains still in play');
    }
    return outcomes;
  });
  assert.deepEqual(losses,[[true,true,false,true,0],[true,true,false,true,0],
    [true,true,false,true,0],[true,false,true,true,0]]);
  // A prepared, skipped crossing after the lesson, with no earlier cargo greeting.
  await page.evaluate(()=>{
    const {S}=__bw;
    S.gd=-1;S.firstDay.stage='done';S.walkAshore.skipped=true;
    S.seen['intro.practice']=true;
    delete S.met['intro.tamsin'];delete S.seen['intro.cargo'];
    Object.assign(S.pilgrimage.campaign,{active:null,completed:{'M-05':true,'M-06':true,'M-07':true}});
    Scene.guideOff();
    const dock=Scene.find(e=>e.lessonRole==='tamsin');
    for(const [dx,dy] of [[1,0],[0,-1],[0,1],[-1,0]]){
      Scene.hop(dock.x+dx,dock.y+dy);
      if(Scene.farmReach(dock))return;
    }
    throw Error('No approach to Tamsin');
  });
  const dock=page.locator('#world-contact[aria-label^="Tamsin"]');
  await dock.waitFor();
  await use(dock);
  await button('I’d rather talk about something else.').waitFor();
  await checkpoint(ctx,'post-lesson-visit');
  await use(button('I’d rather talk about something else.'));
  await use(button('Continue'));
  assert.equal(await page.evaluate(()=>__bw.S.walkAshore.reunion),3);
  await use(dock);
  const repeat=page.getByText(/Hey, it’s good to see you/).first();
  await repeat.waitFor();
  await checkpoint(ctx,'repeat-visit');
}
module.exports={name:'walk-ashore',localOnly:true,run};
