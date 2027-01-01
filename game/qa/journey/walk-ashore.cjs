'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint,reloadField}=require('./player.cjs');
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
  await reloadField(page);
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

async function nursery(ctx) {
  const {page}=ctx;
  const {use,button}=controls(ctx);
  // Prepare a post-lesson character, then use Reid’s actual choices and passages.
  await enter(ctx,'Mira',{tut:1,gd:-1,firstDay:{stage:'done',version:1},
    prologue:{v:1,phase:'done',named:true}});
  const meet=async (id,reply='Got it')=>{
    ctx.log('Visit Reid for '+id);
    const moved=await page.evaluate(()=>{
      const reid=Scene.find(e=>e.lessonRole==='reid');
      if(Scene.farmReach(reid))return;
      for(const [dx,dy] of [[1,0],[0,-1],[0,1],[-1,0]]){
        Scene.hop(reid.x+dx,reid.y+dy);
        if(Scene.farmReach(reid))return true;
      }
      throw Error('No approach to Reid');
    });
    if(moved)await page.waitForFunction(()=>Scene.debug().viewSettled);
    const name=page.locator('.npc-nameplate').filter({hasText:'Reid Wagner'});
    // Opening dialogue clears selection. After closing it, the previous
    // pressed label may still be present until the next field paint.
    await use(name.and(page.locator('[aria-pressed="false"]')));
    await use(name.and(page.locator('[aria-pressed="true"]')));
    const next=button('Next passage');
    // On WebKit a completed tap can precede the menu repaint. Read each
    // turn exactly once and observe its replacement before looking ahead.
    const readTo=async reply=>{
      const lines=[];
      for(let i=0;i<10;i++){
        await next.or(reply).first().waitFor();
        lines.push(await page.locator('#registered-menu').innerText());
        if(await reply.isVisible())return lines;
        const turn=await next.getAttribute('data-menu-target');
        assert.ok(turn,'Next passage has a turn ID');
        const current=next.and(page.locator('[data-menu-target="'+turn+'"]'));
        await use(current);
        await current.waitFor({state:'hidden'});
      }
      assert.fail('Reid did not reach the expected choice');
    };
    await readTo(button('Choose an activity'));
    // protectChoices absorbs a second tap in the same spot for 320 ms after reading.
    await page.waitForTimeout(350);
    await use(button('Choose an activity'));
    await use('[data-menu-page="dialogue.activity"] [data-menu-action="activity"][data-menu-target="'+id+'"]');
    const lines=await readTo(button(reply));
    ctx.log('Reid passages '+lines.length+' for '+id);
    if (id==='fishing'||lines.length>2)await checkpoint(ctx,'reid-'+id);
    await page.waitForTimeout(350);
    await use(button(reply));
    await button(reply).waitFor({state:'hidden'});
    return lines.join('\n');
  };
  const first=await meet('tonic');
  assert.match(first,/Alchemist’s Case/);
  assert.match(first,/Artisan’s Toolbox/);
  assert.match(first,/kits are blessed/);
  assert.match(first,/grind the herbs/);
  const stock=()=>page.evaluate(()=>{
    const {kits,tools}=__bw.S.professionInventory;
    return ['alchemy','crafting'].map(key=>[kits[key].tier,tools[kits[key].selection.tool.id].count]);
  });
  assert.deepEqual(await stock(),[[1,1],[1,1]]);
  assert.doesNotMatch(await meet('tonic'),/kits are blessed|Here’s your Alchemist/);
  assert.deepEqual(await stock(),[[1,1],[1,1]]);
  assert.match(await meet('oats'), /Herbalist’s Atlas/);
  assert.doesNotMatch(await meet('oats'), /Here’s your Field Satchel/);
  assert.match(await meet('taming'), /Field Guide to Creatures/);
  await page.evaluate(()=>{__bw.S.fishingRod={id:'starter-rod',banked:true}});
  const recovery=await meet('fishing');
  assert.match(recovery,/pole at the bank/);
  assert.doesNotMatch(recovery,/end of the pier/);
  assert.deepEqual(await page.evaluate(()=>[__bw.S.reidLessons.active,__bw.S.reidLessons.atPier]),[null,false]);
  await page.evaluate(()=>{delete __bw.S.fishingRod;});
  assert.match(await meet('fishing','Open Tackle Box'), /Fishing Waters/);
  await page.locator('[data-menu-page="bag.kit"]:visible').waitFor();
}
module.exports=[{name:'walk-ashore',localOnly:true,run},{name:'reid-kits',localOnly:true,run:nursery}];
