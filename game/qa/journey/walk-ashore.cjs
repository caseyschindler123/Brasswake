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
  const focus=id=>page.locator('[data-tutorial-focus="'+id+'"]');
  const act=async id=>{ctx.log('Walk '+id);await use(focus(id));};
  await use(button('I’ll ask the Armorer'));
  await gift.waitFor({state:'hidden'});
  await page.evaluate(()=>{
    const vendor=Scene.find(e=>e.tradeRole==='armorer'&&e.tradeTown===1);
    Scene.hop(...vendor.tradeCustomer);
    if(!Scene.farmReach(vendor))throw Error('Armorer out of reach');
  });
  await act('armorer-contact');
  await focus('gloves-offer').waitFor();
  await use('[data-menu-section="sell"]');
  assert.ok(await focus('gloves-offer').isVisible(),'A wrong section must not displace Buy');
  await act('gloves-offer');
  assert.deepEqual(await state(),[120,4,10]);
  await act('gloves-confirm');
  await act('gloves-paid');
  await page.locator('[data-menu-page="shop.stallkeeper"] [data-tutorial-focus="gloves-paid"]').waitFor();
  await act('gloves-paid');
  await focus('gloves-bag').waitFor();
  assert.deepEqual(await state(),[112,4,10]);
  // town-trade separately reloads after the purchase, before equipping.
  await act('gloves-bag');
  await act('gloves-select');
  await act('gloves-details');
  await focus('gloves-equip').waitFor();
  await checkpoint(ctx,'glove-details');
  await act('gloves-equip');
  if(await page.locator('[data-menu-page="bag.items"]:visible').count())await act('gloves-worn');
  await page.getByText(/Those look good on you!/).first().waitFor();
  assert.ok(await page.evaluate(()=>__bw.S.eq.hands===__bw.S.walkAshore.purchase.id));
  await checkpoint(ctx,'defense-change');
  await use(button('Let’s keep walking'));
  assert.deepEqual(await state(),[112,5,10]);
  // Tamsin waits outside. Put the customer back at the original cart door.
  await page.evaluate(at=>Scene.hop(...at),plan.buildings.find(b=>b.id===7).doors[0].out);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await page.waitForFunction(()=>Scene.guideEnt()?.road==='provisioner');
  await checkpoint(ctx,'lead-to-bakery');
  await reloadField(page);
  await resume();
  assert.deepEqual(await state(),[112,5,10]);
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
  const repeat=page.getByText(/Hey, it’s good to see you/).first();
  await repeat.waitFor();
  await checkpoint(ctx,'post-lesson-visit');
  assert.equal(await page.evaluate(()=>__bw.S.walkAshore.reunion),undefined);
  await use(button('Finish conversation'));
  await use(dock);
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
  const tapStep=async (id,step)=>{
    const key='reid-'+id+'-'+step;
    const target=page.locator('[data-tutorial-focus="'+key+'"]');
    await target.waitFor({state:'visible'});
    assert.equal(await page.locator('[data-tutorial-focus]').count(),1);
    await use(target);
  };
  const equip=async (id,tool='tool')=>{
    await tapStep(id,'bag');
    await tapStep(id,'kit');
    await tapStep(id,'choose-'+tool);
    await tapStep(id,'equip-'+tool);
  };
  const pause=async id=>{
    ctx.log('Pause '+id);
    await use('[data-tutorial-pause]:visible');
    await page.waitForFunction(()=>!__bw.S.reidLessons.active&&!document.querySelector('[data-tutorial-focus],[data-tutorial-blocked]'));
    await page.waitForFunction(()=>Scene.debug().viewSettled);
  };
  const first=await meet('tonic');
  assert.match(first,/Alchemist’s Case/);
  assert.doesNotMatch(first,/Artisan’s Toolbox/);
  assert.match(first,/kit is blessed/);
  const stock=()=>page.evaluate(()=>{
    const {kits,tools}=__bw.S.professionInventory;
    return ['alchemy','crafting'].map(key=>kits[key]?
      [kits[key].tier,tools[kits[key].selection.tool?.id]?.count||0]:null);
  });
  assert.deepEqual(await stock(),[[1,0],null]);
  await equip('tonic');
  await tapStep('tonic','close');
  await page.locator('[data-tutorial-step="reid-tonic-world"]').waitFor();
  assert.deepEqual(await stock(),[[1,1],null]);
  await pause('tonic');
  assert.doesNotMatch(await meet('tonic'),/kit is blessed|Here’s your Alchemist/);
  assert.deepEqual(await stock(),[[1,1],null]);
  await pause('tonic');
  assert.match(await meet('crafting'),/Artisan’s Toolbox/);
  await equip('crafting');
  await page.locator('[data-tutorial-focus="reid-crafting-close"]').waitFor();
  assert.deepEqual(await stock(),[[1,1],[1,1]]);
  await pause('crafting');
  assert.match(await meet('oats'),/Herbalist’s Atlas/);
  await pause('oats');
  assert.doesNotMatch(await meet('oats'),/Here’s your Field Satchel/);
  await pause('oats');
  assert.match(await meet('taming'),/Field Guide to Creatures/);
  await pause('taming');
  await page.locator('#registered-menu').waitFor({state:'hidden'});
  await page.evaluate(()=>{__bw.S.fishingRod={id:'starter-rod',banked:true}});
  const recovery=await meet('fishing');
  assert.match(recovery,/pole at the bank/);
  assert.doesNotMatch(recovery,/end of the pier/);
  assert.deepEqual(await page.evaluate(()=>[__bw.S.reidLessons.active,__bw.S.reidLessons.atPier]),[null,false]);
  await page.evaluate(()=>{delete __bw.S.fishingRod;});
  assert.match(await meet('fishing'), /Fishing Waters/);
  await tapStep('fishing','bag');
  await tapStep('fishing','kit');
  await page.locator('[data-menu-page="bag.kit"]:visible').waitFor();
}
// A prepared character has two qualifying victories. Only real world selection,
// combat SQL and a third distinct victory can trigger Tamsin's offer.
async function gullTraining(ctx) {
  const {page}=ctx,{use,button}=controls(ctx);
  if(ctx.profile.startsWith('phone'))await page.setViewportSize({width:844,height:390});
  await enter(ctx,'Mira',{tut:3,gd:4,firstDay:{version:1,stage:'hunt',gulls:2,directions:true,approach:true},
    prologue:{v:1,phase:'done',named:true}});
  const starter=await page.evaluate(()=>{
    const {S,makeItem}=__bw;
    const sword=StarterWeapon.bind(S,makeItem('common',1,'weapon','swords',{source:'starter',variant:0}),'creation');
    S.inv.push(sword);
    S.eq.weapon=sword.id;
    const {world}=Scene.debug();
    for(const e of world.ents) {
      if(!e.terr?.starterGulls || e.kind!=='mon' || e.npcHunter || e.dead || e.dying!=null || e.tx!=null)continue;
      for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
        const x=e.x+dx,y=e.y+dy,i=y*world.w+x;
        if(!world.seen[i] || world.solid[i] || world.occ.has(i) || world.t[i]===4)continue;
        Scene.hop(x,y);
        if(Scene.combatFacts(e)?.melee){
          Scene.guidePut(x+1,y);
          return sword.id;
        }
      }
    }
    throw Error('No quay bird beside a clear tile');
  });
  const act=async id=>{
    ctx.log('Gull '+id);
    await use('[data-tutorial-focus="'+id+'"]');
  };
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const cue=page.locator('[data-tutorial-focus="gull-select"]');
  await cue.waitFor();
  assert.match(await cue.getAttribute('aria-label'),/Harbor Gull/);
  await checkpoint(ctx,'select-gull');
  await act('gull-select');
  await page.locator('[data-tutorial-focus="gull-attack"]').waitFor();
  assert.equal(await cue.count(),0);
  assert.equal(await page.locator('#combat-target .next-sql').innerText(),'Next SQL: 0');
  await checkpoint(ctx,'gull-attack');
  await act('gull-attack');
  const editor=page.getByRole('textbox',{name:'SQL query'});
  await editor.waitFor();
  const sql=await page.evaluate(()=>{
    const {F}=__bw;
    if(!F.guidedGull)throw Error('Missed the guided combat target');
    return F.task.sql;
  });
  await checkpoint(ctx,'gull-query');
  await editor.fill(sql);
  await use(button('Run'));
  await page.waitForFunction(()=>__bw.S.firstDay.gulls===3);
  const take=button('Take the weapon and bread');
  await page.locator('[data-menu-page="loot"]').or(take).first().waitFor();
  const drops=page.locator('[data-satchel] [data-menu-action="loot.take"]');
  for(let left=await drops.count();left>0;left--){
    await act('gull-loot');
    await drops.and(page.locator('[aria-pressed="true"]')).waitFor();
    await act('gull-loot');
    await page.waitForFunction(n=>document.querySelectorAll('[data-satchel] [data-menu-action="loot.take"]').length===n,left-1);
  }
  await take.waitFor();
  await checkpoint(ctx,'gull-reward');
  await use(take);
  await act('weapon-bag');
  await act('weapon-select');
  await act('weapon-details');
  await act('weapon-equip');
  await page.getByText(/Keep your first weapon/).first().waitFor();
  await checkpoint(ctx,'starter-protection');
  assert.deepEqual(await page.evaluate(id=>{
    const {S}=__bw;
    return [S.firstDay.stage,S.eq.weapon===S.gk,S.inv.filter(it=>it.id===S.gk).length,
      S.inv.some(it=>it.id===id&&it.bound&&it.bless)];
  },starter),['introduction',true,1,true]);
  await use(button('Next passage'));
  // Dialogue protects a new choice for 320ms after advancing.
  await page.waitForTimeout(350);
  await use(button('Let’s meet Reid'));
  await page.waitForFunction(()=>Scene.guideEnt()?.road==='reid');
  await checkpoint(ctx,'meet-reid');
}
module.exports=[{name:'gull-training',localOnly:true,run:gullTraining},{name:'walk-ashore',localOnly:true,run},{name:'reid-kits',localOnly:true,run:nursery}];
