const {registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage} = require('./menu-helpers');
const {test,expect}=require('@playwright/test');
const {screenshot,observeErrors}=require('./flow');
const {walk,liveFight,crossDoor,tapCreaturePlate,submitCombatQuery}=require('./dungeon-helper');
const {drivePath}=require('./movement');

async function holdFishingWater(f, target) {
  const stage=f.locator('#stage');
  const bounds=await stage.boundingBox();
  const point=await f.evaluate(({x,y})=>Scene.projectWater(x+.5,y+.5),target);
  const page=typeof f.page==='function'?f.page():f;
  await page.mouse.move(bounds.x+point[0],bounds.y+point[1]);
  await page.mouse.down();
  try { await expect(registeredPage(f,'fishing.water')).toBeVisible(); }
  finally { await page.mouse.up(); }
}

async function openPierFishing(f) {
  const spot=await f.evaluate(()=>{
    const spot=Scene.find(e=>e.fid==='f1-pier');
    if(!spot?.castAt)throw Error('The guided pier has no casting stance');
    Scene.hop(...spot.castAt);
    return {x:spot.x,y:spot.y};
  });
  await expect.poll(()=>f.evaluate(({x,y})=>!!Scene.fishingInspectableAt(x,y),spot)).toBe(true);
  await holdFishingWater(f,spot);
  await registeredPage(f,'fishing.water').getByRole('button',{name:'SQL practice and salvage',exact:true}).click();
}

async function prepareFishingKit(f, {poleId='starter-pole', equip=false}={}) {
  // Prepared encounters start with supplies. Tamsin's grant and UI equip are exercised in the guided journeys.
  await f.evaluate(({poleId,equip})=>{
    const {S:actor,A}=__bw, worldId=A.world;
    const context={actor,worldId};
    const mutate=intent=>{
      const quote=ProfessionInventory.quote(context,intent);
      if(!quote.ok)throw Error('Fishing fixture quote failed: '+quote.reason);
      const result=ProfessionInventory.apply(context,quote);
      if(!result.ok)throw Error('Fishing fixture setup failed: '+result.reason);
    };
    if(!ProfessionInventory.view(actor,worldId,'fishing').tier)mutate({kind:'grant',kitId:'fishing'});
    const pole={store:'tools',id:poleId};
    if(!ProfessionInventory.resolve(context,pole)){
      const definition=FishingTackle.get(poleId);
      if(!definition)throw Error('Unknown fixture pole: '+poleId);
      const spare={store:'tools',id:'starter-pole'};
      if(ProfessionInventory.resolve(context,spare))mutate({kind:'consume',ref:spare,count:1});
      mutate({kind:'add',ref:pole,item:{id:poleId,name:definition.name,group:'tools',kitId:'fishing'},count:1});
    }
    if(!ProfessionInventory.select(context,'fishing','lure',{store:'supplies',id:'plain'}).ok)
      throw Error('Could not select the fixture lure');
    if(equip){
      if(!ProfessionInventory.select(context,'fishing','pole',pole).ok)throw Error('Could not select the fixture pole');
      (actor.eq ??= {}).weapon='starter-rod';
    }
  },{poleId,equip});
}

async function prepareFishingRod(f) {
  // The stock and audio fixtures include fish that can exceed the starter pole's limit.
  await prepareFishingKit(f,{poleId:'hickory-pole',equip:true});
}

async function equipStarterPole(f) {
  const bag = registeredPage(f, 'bag.items');
  if (!await bag.isVisible()) await f.locator('#nav').getByRole('button', {name: 'Bag', exact: true}).click();
  const opener = registeredAction(bag, 'bag.openKit', 'fishing');
  await expect(opener).toHaveAccessibleName(/Tackle Box.*Tier 1/i);
  await opener.click();
  const tackle = registeredPage(f, 'bag.kit');
  await expect(tackle.getByRole('heading', {name: 'Tackle Box', exact: true})).toBeVisible();
  const pole = tackle.locator('[data-inventory-group="poles"]').getByRole('button', {name: /Split-cane Pole/i});
  await pole.click();
  const item = registeredPage(f, 'bag.item');
  await expect(item.getByRole('heading', {name: 'Split-cane Pole', exact: true})).toBeVisible();
  await registeredAction(item, 'bag.itemAction', JSON.stringify(['fishing-select-pole', 'tools:starter-pole'])).click();
  await expect.poll(()=>f.evaluate(()=>{
    const {S,A}=__bw, {selection}=ProfessionInventory.view(S,A.world,'fishing');
    return {pole:selection.pole?.id,lure:selection.lure?.id,weapon:S.eq.weapon,equipped:ReidLessons.hasEquippedRod(S)};
  })).toEqual({pole:'starter-pole',lure:'plain',weapon:'starter-rod',equipped:true});
  await item.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(pole).toBeFocused();
  await tackle.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(bag).toBeVisible();
  await expect(opener).toBeFocused();
}

const registeredSpeech = frame => frame.locator(
  ':is([data-menu-page="dialogue.story"], [data-menu-page="dialogue.town"], [data-menu-page="dialogue.resident"], [data-menu-page="dialogue.activity"], [data-menu-page="services.town"], [data-menu-page="dojo.training"], [data-menu-page="dojo.dialogue"], [data-menu-page="town.harbor"], [data-menu-page="town.rivals"]):visible:not([inert])'
);

const speechPanel = frame => frame.locator('#say:visible').or(registeredSpeech(frame));
const speechName = frame => frame.locator('#say:visible .say-name b').or(registeredSpeech(frame).getByRole('heading'));
const speechText = frame => frame.locator('#say-text:visible').or(registeredSpeech(frame).locator('.menu-ui-summary:visible'));
const contactName = (frame, name) => speechName(frame).and(frame.getByText(name, {exact:true}))
  .or(frame.locator('dialog[data-story-scene]').getByText(name,{exact:true}))
  .or(registeredSpeech(frame).locator('.menu-ui-subtitle').and(frame.getByText(name, {exact:true})));

async function waitForRegisteredPassage(panel) {
  const text = panel.getByRole('button', {name:'Conversation text', exact:true});
  await expect.poll(() => text.evaluateAll(nodes => nodes.every(node => {
    const normalize = value => value?.replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
    return normalize(node.textContent) === normalize(node.getAttribute('aria-description'));
  })), {timeout:15000, message:'Wait for the visible conversation passage to finish revealing'}).toBe(true);
}

async function registeredSpeechReply(panel, selector) {
  const criteria=[...selector.matchAll(/\[data-([\w-]+)=["']?([^\]"']+)["']?\]/g)]
    .map(([,key,value])=>[key,value]);
  if (!criteria.length) throw Error('Missing reply identity in '+selector);
  const replies=panel.locator('[data-menu-action="reply"][data-menu-target^="["]');
  const index=await replies.evaluateAll((controls,criteria)=>controls.findIndex(control=>{
    const [command,args]=JSON.parse(control.dataset.menuTarget);
    return criteria.every(([key,value])=>String(key==='a'?command:args?.[key])===value);
  }),criteria);
  if(index>=0)return replies.nth(index);
  const command=criteria.find(([key])=>key==='a')?.[1];
  const name={
    learnpractice:'Begin technique training',
    learninghub:'Learn and practice SQL',
    bankopen:'Open the bank',
    reidlesson:''
  }[command];
  if(name){
    const native=panel.getByRole('button',{name,exact:true});
    if(await native.isVisible())return native;
  }
  if(command==='reidlesson'){
    const lesson=criteria.find(([key])=>key==='id')?.[1];
    if(lesson){
      const choose=panel.getByRole('button',{name:'Choose an activity',exact:true});
      if(await choose.isVisible())await choose.click();
      const activity=registeredAction(panel,'activity',lesson);
      if(await activity.isVisible())return activity;
    }
  }
  return null;
}
async function speech(f, action, preserveDialogue) {
  const panel=registeredSpeech(f);
  let retryPractice=action?.endsWith('[data-a=intropractice]')===true;
  async function reopenPractice(){
    if(!retryPractice||!await f.evaluate(()=>Scene.inHall()===1))return false;
    retryPractice=false;
    await person(f,'odalys',{steps:0,queries:0,fights:0});
    return true;
  }
  if(action){
    const visible=speechPanel(f);
    if(retryPractice&&!await visible.isVisible())await reopenPractice();
    await expect(visible).toBeVisible();
  }
  for(let i=0;i<12;i++){
    if(await preserveDialogue?.())return;
    if(action&&await f.locator(action).isVisible()){await f.locator(action).click();return;}
    if(await panel.isVisible()){
      if(!action){await panel.getByRole('button',{name:'Close',exact:true}).click();return;}
      await waitForRegisteredPassage(panel);
      const reply=await registeredSpeechReply(panel,action);
      if(reply){await reply.click();return;}
      const primary=registeredAction(panel,'reply','primary');
      if(await primary.isVisible()){await primary.click();continue;}
      const next=panel.locator('[data-menu-action="continue"]');
      if(await next.isVisible()){await next.click();continue;}
      throw Error('Registered dialogue did not offer '+action);
    }
    const bye=f.locator('#say [data-a=closesheet]');
    if(!action&&await bye.isVisible()){await bye.click();return;}
    if(!await f.locator('#say-text').isVisible()){
      if(await reopenPractice())continue;
      if(action)throw Error('Dialogue closed before '+action);
      return;
    }
    await f.locator('#say-text').click();
  }
  if(await preserveDialogue?.())return;
  throw Error('Dialogue did not expose '+action);
}
async function watchOdalysStrike(frame, afterStrike) {
  await readOrders(frame);
  await frame.locator('#enc').getByRole('button',{name:'Watch Odalys',exact:true}).click();
  const panel = frame.locator('#fight.odalys-first-strike');
  const example = panel.locator('.spar-sql-example');
  const explanation = panel.getByText('SELECT chooses the receipt number column. FROM names the orders table.', {exact:true});
  await expect(example).toBeInViewport({ratio:1});
  await expect(example).toHaveText('SELECT order_id FROM orders');
  await expect(explanation).toBeVisible();
  await panel.getByRole('button', {name:'Watch strike', exact:true}).click();
  await expect(panel).toHaveAttribute('data-spar-phase', 'landed');
  await expect(panel.locator('th')).toHaveText('order_id');
  await expect(panel.locator('tbody tr')).toHaveCount(4);
  await expect(example).toBeInViewport({ratio:1});
  await expect(example).toHaveText('SELECT order_id FROM orders');
  await expect(explanation).toBeVisible();
  if (afterStrike) await afterStrike();
  await panel.getByRole('button', {name:'Continue', exact:true}).click();
}

async function expectSparringOrders(spar) {
  // Odalys opens Tables in the observed inspect step. Write returns to Commands.
  const tables = spar.locator('button[data-sql-reference="tables"]');
  await expect(tables).toBeVisible();
  await expect(tables).toHaveAttribute('aria-pressed', 'true');
  const schema = spar.locator('[aria-label="Tables and columns"]');
  await expect(schema).toBeVisible();
  await expect(schema.locator('summary')).toHaveText('orders · order_id, customer_id, order_total, order_date');
}

async function advanceToPassage(f, words) {
  const panel=registeredSpeech(f);
  const passage=speechText(f);
  for(let i=0;i<8;i++){
    if(await panel.isVisible())await waitForRegisteredPassage(panel);
    if((await passage.textContent()).includes(words))return;
    if(await panel.isVisible())await panel.locator('[data-menu-action="continue"]').click();
    else await passage.click();
  }
  if(await panel.isVisible())await waitForRegisteredPassage(panel);
  await expect(passage).toContainText(words);
}
async function clickWorld(f,at,labelKind){
  for(let attempt=0;attempt<3;attempt++){
    await speech(f);
    const p=await f.evaluate(({at:[x,y],labelKind})=>{
      const d=Scene.debug(),label=labelKind&&d.labels.find(({e})=>e.kind===labelKind&&e.x===x&&e.y===y);
      const [px,py]=Scene.projectGround(x+.5,y+.5);
      return label?{x:label.x,y:label.y-4}:{x:px,y:py};
    },{at,labelKind});
    try{await f.locator('#stage').click({position:p,timeout:1500});return;}
    catch(error){if(attempt===2||!await f.locator('#say-text:visible').or(registeredSpeech(f)).isVisible())throw error;await speech(f);}
  }
}
async function learnMovement(f,stats){
  for(let attempt=0;attempt<6;attempt++){
    await speech(f);
    const step=await f.evaluate(()=>{
      const gd=__bw.S.gd;if(gd>=2)return {done:true};
      const {map:m,P,cam,zoom}=Scene.debug(),box=document.querySelector('#stage').getBoundingClientRect(),start=P.y*m.w+P.x,q=[start],seen=new Set(q),prev=new Map(),want=gd===0?2.5:6.1;
      for(let i=0;i<q.length&&i<1200;i++){
        const k=q[i],x=k%m.w,y=Math.floor(k/m.w),d=Math.hypot(x-P.x,y-P.y),[sx,sy]=Scene.projectGround(x+.5,y+.5);
        if(d>=want&&sx>28&&sx<box.width-28&&sy>115&&sy<box.height-70&&!m.ents.some(e=>!e.hidden&&Math.hypot(e.fx+.5-(x+.5),e.fy+.2-(y+.5))<1.12)){const path=[];for(let n=k;n!==start;n=prev.get(n))path.push([n%m.w,Math.floor(n/m.w)]);return {at:[x,y],path:path.reverse(),run:gd===1,from:[P.x,P.y]};}
        for(const [dx,dy]of[[1,0],[-1,0],[0,-1],[0,1]]){const X=x+dx,Y=y+dy,n=Y*m.w+X;if(X<0||Y<0||X>=m.w||Y>=m.h||seen.has(n)||m.solid[n]||m.occ.has(n)||m.t[n]===4)continue;seen.add(n);prev.set(n,k);q.push(n);}
      }
      throw Error('No visible ground for the walking/running lesson');
    });
    if(step.done)return;
    await drivePath(f,step.path,step.run);await f.waitForFunction(()=>!Scene.traveling(),null,{timeout:12000});
    const pos=await f.evaluate(()=>Scene.pos());stats.steps+=Math.abs(pos[0]-step.from[0])+Math.abs(pos[1]-step.from[1]);
    await f.waitForTimeout(400);
  }
  throw Error('Walking/running lesson did not complete');
}
async function person(f,kind,stats){
  if(kind==='dojo'){
    await speech(f);
    const doorway=await f.evaluate(()=>{
      const room=Scene.debug().world.blds.find(b=>b.r===1&&b.townLandmark==='dojo'), door=room.plan.doors[0];
      return [room.x+door.inside.x,room.y+door.inside.y];
    });
    await walk(f,doorway,stats,false);
    expect(await f.evaluate(()=>Scene.inHall())).toBe(1);
    return;
  }
  const target=()=>f.evaluate(kind=>{const p=Scene.pos(),list=Scene.ents().filter(e=>e.kind===kind&&e.r===1&&!e.hidden);list.sort((a,b)=>Math.hypot(a.x-p[0],a.y-p[1])-Math.hypot(b.x-p[0],b.y-p[1]));if(!list.length)throw Error('Missing '+kind);const e=list[0];return{at:[e.x,e.y],name:e.name,distance:Math.hypot(e.fx-p[0],e.fy-p[1])};},kind);
  for(let attempt=0;attempt<8;attempt++){
    await speech(f);const at=await target();await walk(f,at.at,stats,true);await speech(f);const live=await target();
    // A wandering porter can leave the destination while we approach it.
    if(live.distance>2.4)continue;
    const ctx=f.locator('#world-contact');
    try{
      if(await ctx.isVisible()&&(await ctx.innerText()).includes(live.name))await ctx.click({timeout:5000});
      else await clickWorld(f,live.at);
    }catch(error){
      if(await speechPanel(f).isVisible()){await speech(f);continue;}
      // A moving resident can leave reach before Playwright dispatches the click.
      if(kind==='folk'){
        const current=await target();
        if(current.name!==live.name||current.at.some((value,axis)=>value!==live.at[axis])||current.distance!==live.distance)continue;
      }
      throw error;
    }
    await f.waitForTimeout(400);
    const reached=kind==='dojo'?await f.evaluate(()=>!!Scene.inHall()):kind==='folk'?await f.evaluate(()=>__bw.S.gd>=3):await contactName(f,live.name).isVisible();
    if(reached)return;
  }
  throw Error('Could not finish the visible interaction with '+kind);
}
async function query(f,sql){
  const fishing=registeredPage(f,'fishing.practice.query');
  if(await registeredPage(f,'combat').isVisible())await submitCombatQuery(f,sql);
  else if(await fishing.isVisible()){
    await fishing.locator('textarea').fill(sql);
    await fishing.locator('[data-menu-action="fishing.submitPractice"]').click();
  }else{
    await f.locator('#sql').fill(sql);
    await f.locator('#kb [data-fn=run]').click();
  }
  await f.waitForTimeout(500);
}

async function tapPerson(f,person,kind) {
  const guide=kind==='guide',resident=kind==='reidactor'||kind==='reidtamsin';
  const opened=guide||resident?contactName(f,person.name)
    :registeredPage(f,'shop.stallkeeper').or(f.locator('#sheet [data-a=sellcommon]:visible'));
  if(await opened.isVisible())return true;
  if(guide) {
    await f.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.traveling());
    if(await opened.isVisible())return true;
    const inReach=await f.evaluate(name=>{
      const actor=Scene.guideEnt();
      if(!actor||actor.name!==name||!Scene.ents().includes(actor))throw Error('Missing guide '+name);
      return Number.isFinite(Scene.debug().interactionDistance(actor));
    },person.name);
    if(!inReach)return false;
  }
  // A fresh response and the runtime's contact identity distinguish a genuine
  // loss of reach during the input from a click that never reached the guide.
  const priorToasts=guide?await f.evaluateHandle(()=>Array.from(document.querySelectorAll('#toast [role=status]'))):null;
  try {
    // A nameplate belongs to one actor. The nearest-contact button can
    // change actors while Playwright retries a covered click.
    const named=f.locator('#npc-nameplates button')
      .and(f.getByRole('button',{name:person.name,exact:true}));
    let clicked=false;
    if(await named.first().isVisible()) {
      try {
        await require('./menu-helpers').useWorldName(named.first(),false,1500);
        clicked=true;
      } catch(error) {
        if(error.name!=='TimeoutError')throw error;
      }
    }
    if(resident&&!clicked){
      const contact=f.locator('#world-contact').and(f.getByRole('button',{name:person.name,exact:true}));
      if(await contact.isVisible()){
        try{
          await contact.click({timeout:1500});
          clicked=true;
        }catch(error){
          if(error.name!=='TimeoutError')throw error;
        }
      }
    }
    if(!clicked) {
      await f.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.traveling());
      if(await opened.isVisible())return true;
      const visiblePoint=await f.waitForFunction(({person,kind})=>{
        const actor=kind==='guide'?Scene.guideEnt():Scene.ents().find(actor=>
          actor.kind===kind&&actor.name===person.name&&actor.x===person.at[0]&&actor.y===person.at[1]);
        if(!actor?.rendered)return false;
        const body=actor.rendered,{cam,zoom}=Scene.debug();
        const bottom=body.bottomY??body.bottom;
        const stage=document.querySelector('#stage'),box=stage.getBoundingClientRect();
        for(const fraction of [.5,.35,.65]) {
          const x=(body.headX-cam.x)*zoom,y=(body.topY+(bottom-body.topY)*fraction-cam.y)*zoom;
          const hit=document.elementFromPoint(box.left+x,box.top+y),button=hit?.closest('button');
          if(stage.contains(hit)&&(!button||button.getAttribute('aria-label')===person.name))return {x,y};
        }
        return false;
      },{person,kind},{timeout:15000});
      const point=await visiblePoint.jsonValue();await visiblePoint.dispose();
      await f.locator('#stage').click({position:point});
    }
    const choice=f.getByRole('region',{name:'Talk to whom?',exact:true})
      .getByRole('button',{name:person.name,exact:true});
    const lostReach=()=>guide&&f.evaluate(({name,priorToasts})=>{
      if(__bw.SB||!document.querySelector('#sheet').hidden)return false;
      const actor=Scene.guideEnt();
      return !!actor&&actor.name===name&&Scene.ents().includes(actor)&&__bw.Combat.contactIs(actor)&&
        !Number.isFinite(Scene.debug().interactionDistance(actor))&&
        Array.from(document.querySelectorAll('#toast [role=status]')).some(toast=>
          toast.textContent==='Move closer to interact.'&&!priorToasts.includes(toast));
    },{name:person.name,priorToasts});
    let reapproach=false;
    await expect.poll(async()=>await opened.isVisible()||await choice.isVisible()||(reapproach=await lostReach())).toBe(true);
    if(reapproach)return false;
    if(await choice.isVisible()) {
      await choice.click();
      if(guide) {
        await expect.poll(async()=>await opened.isVisible()||(reapproach=await lostReach())).toBe(true);
        if(reapproach)return false;
      }
    }
    if(guide||resident)await expect(opened).toHaveText(person.name);
    else await expect(opened).toBeVisible();
    return true;
  } finally {
    await priorToasts?.dispose();
  }
}

async function visit(f,kind,stats,extra={}){
  if(kind==='hallexit'){
    await speech(f);
    const door=await f.evaluate(()=>Scene.spots()['dojo'+Scene.inHall()]);
    if(!door)throw Error('Missing dojo exit');
    await walk(f,door,stats,false);
    expect(await f.evaluate(()=>Scene.inHall())).toBe(0);
    return;
  }
  let adjacent=true;
  const speaker=speechName(f);
  const guideSpeaking=()=>kind==='guide'&&speaker.filter({hasText:/^Tamsin$/}).isVisible();
  const preserveGuide=kind==='guide'?guideSpeaking:undefined;
  for(let attempt=0;attempt<12;attempt++){
  if(await guideSpeaking())return;
  if(stats.onConversation && await speechPanel(f).isVisible())await stats.onConversation();
  // Tamsin may open a lesson while the player is approaching, before its
  // reply has rendered. Leave that passage for the caller to acknowledge.
  await speech(f,undefined,preserveGuide);
  if(await guideSpeaking())return;
  const e=await f.evaluate(({kind,extra})=>{const {template,species,...fields}=extra,p=Scene.pos(),a=Scene.ents().filter(e=>e.kind===kind&&!e.dead&&!e.dying&&!e.hidden&&!(kind==='mon'&&e.inst.elite)&&(!template||e.inst?.tpl===template)&&(!species||CreatureLoot.identity(e)===species)&&Object.entries(fields).every(([k,v])=>e[k]===v));a.sort((a,b)=>Math.hypot(a.x-p[0],a.y-p[1])-Math.hypot(b.x-p[0],b.y-p[1]));if(!a.length)throw Error('Missing '+kind);
    // Follow the actual roaming creature, rather than its now-stale cell.
    // This fixture identity changes no position, movement or combat rules.
    if(['mon','guard'].includes(kind)&&!a[0].id)a[0].id='firstday-approach-'+Scene.ents().indexOf(a[0]);
    return {id:a[0].id,at:[a[0].x,a[0].y],name:a[0].name};},{kind,extra});
  if(kind==='master'){
    // The master shares the practice floor with pupils and Odalys. Approach
    // from the clear side that gives the master the most space to speak.
    const sides=await f.evaluate(([x,y])=>{
      const {map}=Scene.debug();
      const people=Scene.ents().filter(actor=>!actor.hidden&&!actor.dead&&actor.kind!=='master'&&Math.hypot(actor.x-x,actor.y-y)<4);
      const room=([cx,cy])=>Math.min(Infinity,...people.map(actor=>Math.hypot(actor.fx-cx,actor.fy-cy)));
      return [[x-1,y],[x+1,y],[x,y+1],[x,y-1]]
        .filter(([cx,cy])=>!map.solid[cy*map.w+cx]&&!map.occ.has(cy*map.w+cx)&&Scene.debug().movementClear(cx,cy,x,y))
        .sort((a,b)=>room(b)-room(a));
    },e.at);
    const contact=f.locator('#world-contact');
    for(const side of sides){
      await walk(f,side,stats,false);
      if(await contact.getAttribute('aria-label')===e.name)break;
    }
    await expect(contact).toHaveAccessibleName(e.name);
    await contact.click();
    await expect(speaker).toHaveText(e.name);
    return;
  }
  const reached=await walk(f,kind==='mon'?e.id:e.at,stats,adjacent,false,preserveGuide);if(kind==='mon'&&reached)e.at=[reached.x,reached.y];
  if(await guideSpeaking())return;
  if(stats.onConversation && await speechPanel(f).isVisible())await stats.onConversation();
  await speech(f,undefined,preserveGuide);
  if(await guideSpeaking())return;
  await f.waitForTimeout(500);
  await speech(f,undefined,preserveGuide);
  if(await guideSpeaking())return;
  const plate=e.id&&f.locator('.creature-plate[data-creature-id="'+e.id+'"]');
  if(kind==='guide'||kind==='stallkeep'||kind==='reidactor'||kind==='reidtamsin'){
    if(!await tapPerson(f,e,kind)){
      // A blocked guide step can leave her feet beyond the adjacent grid cell.
      adjacent=false;
      continue;
    }
  }
  else if(extra.species){if(!await tapCreaturePlate(f,e.id))continue;}
  else if(plate&&await plate.isVisible())await plate.click();
  else if(await f.locator('#world-contact').isVisible()&&(await f.locator('#world-contact').innerText()).includes(e.name))await f.locator('#world-contact').click();
  else await clickWorld(f,e.at,kind==='banker'?kind:undefined);
  await f.waitForTimeout(500);
  if(kind==='guide'){if(await guideSpeaking())return;continue;}
  if(kind==='banker'){
    if(await contactName(f,e.name).isVisible()||await registeredPage(f,'services.bank').isVisible())return;
    continue;
  }
  if(!['mon','guard'].includes(kind)||await f.locator('#fight').isVisible()||await f.evaluate(id=>__bw.Combat?.snapshot().target?.id===id,e.id))return e.id;
  }
  throw Error('Could not approach and engage '+kind);
}
function beginnerAnswer(ask){
  const forms=[
    [/^Show the name of every supplier\./,'name','suppliers'],
    [/stock quantities for every item/,'stock_qty','inventory_items'],
    [/city of every account/,'city','customer_accounts'],
    [/role of every employee/,'role','sales_staff'],
    [/everything in the items table/,'*','inventory_items'],
    [/everything in the customer accounts table/,'*','customer_accounts'],
    [/each account’s name followed by its city/,'name, city','customer_accounts'],
    [/hire date followed by the name for every employee/,'hire_date, name','sales_staff'],
    [/order number, date and status for every order/,'order_id, order_date, status','sales_orders'],
    [/market, rating and name of every supplier/,'market, rating, name','suppliers'],
    [/every row and column of the sales staff table/,'*','sales_staff'],
    [/each item’s category, name, stock quantities and unit price/,'category, name, stock_qty, unit_price','inventory_items'],
  ];
  for(const [pattern,fields,table] of forms)if(pattern.test(ask))return 'SELECT '+fields+' FROM '+table;
  throw Error('Unexpected untaught first-day query: '+ask);
}
async function beginnerFight(f,stats,options={}){
  if(await f.evaluate(()=>!!__bw.Combat&&(!__bw.F||__bw.F.live)))return liveFight(f,stats,beginnerAnswer,30,options);
  for(let n=0;n<30;n++){
    const coach=f.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
    if(await f.locator('#sheet.corpse-loot-sheet .lootbox').isVisible())break;
    const choose=f.locator('[data-a=fchoose]');if(await choose.isVisible())await choose.click();
    const heal=f.locator('#fight [data-a=tonic]:not([disabled])');
    if(await heal.isVisible()&&await f.evaluate(()=>__bw.S.hp<=__bw.maxHp()-30)){await heal.click();await f.waitForFunction(()=>__bw.F&&!__bw.F.busy);continue;}
    const page=f.locator('[data-a=fpage]').first();if(await page.isVisible())await page.click();
    if(await coach.isVisible())await coach.click();
    await expect(f.locator('#sql')).toBeVisible();
    // Solve the rendered instruction, without reading the game's reference answer.
    await query(f,beginnerAnswer(await f.locator('#fight .ask').innerText()));stats.queries++;
    await f.waitForFunction(()=>!__bw.F?.busy,null,{timeout:15000});
  }
  await expect(f.locator('#sheet.corpse-loot-sheet .lootbox')).toBeVisible();
  const coach=f.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  await expect(f.locator('[data-a=lootall]')).toBeVisible();await f.locator('[data-a=lootall]').click();
  if(!options.preserveDialogue){await f.waitForTimeout(300);await speech(f);}
}
async function roadFarewell(f,stats){
  const ring=await f.evaluate(()=>Scene.spots().boss1);
  // Progress is checked on actual-distance ticks. Continue far enough inside
  // the six-cell radius for a tick after rounded ownership enters that radius.
  stats.stopWhenGuideEnds=true;
  try{await walk(f,[ring[0],ring[1]+4],stats,false);}
  finally{delete stats.stopWhenGuideEnds;}
}
async function earnedDojoReadiness(f,info,stats){
  const dojo=registeredPage(f,'ledger.lessons.dojo');
  const specialist=registeredPage(f,'ledger.lessons.specialist');
  const reader=registeredPage(f,'ledger.lessons.reader');
  const practice=registeredPage(f,'ledger.lessons.practice');
  const directory=registeredPage(f,'services.town');
  const training=registeredPage(f,'dojo.training');
  const practise=async id=>{
    await registeredAction(dojo.or(specialist),'open.ledger.lessons.reader',id).click();
    await registeredAction(reader,'open.ledger.lessons.practice','practice').click();
    await registeredAction(practice,'ledger.command','practice').click();
    const example=f.locator('#enc [data-lesson-example]');
    if(await example.isVisible())await f.locator('#enc [data-a=qturn]').click();
    await expect(f.locator('#enc #sql')).toBeVisible();
    for(let attempt=0;attempt<8;attempt++){
      // Submit the fixture SQL via the exercise and verify earned readiness.
      await query(f,await f.evaluate(()=>__bw.Q.task.sql));stats.queries++;
      if(await f.evaluate(id=>Learning.ready(__bw.A.learning,id),id))break;
      await f.locator('#enc [data-a=learnnext]').click();
    }
    expect(await f.evaluate(id=>Learning.ready(__bw.A.learning,id),id)).toBe(true);
    await f.locator('#enc .q-head [data-a=qleave]').click();
    await expect(f.locator('#enc')).toBeHidden();
    const restored=practice.or(reader).or(dojo).or(specialist);
    if(await restored.isVisible())await closeRegisteredPage(restored);
  };
  for (const [i,id] of [[0,'sort'],[1,'limit'],[2,'distinct']]) {
    const teacher = await f.evaluate(i => {
      const actor = Scene.ents().find(entity => entity.kind === 'student' && entity.i === i);
      if (!actor) throw Error('Missing dojo student ' + i);
      const lesson = Learning.specialists(actor.r)[actor.i % 3];
      return {name: actor.name, title: lesson.title, concepts: lesson.concepts};
    }, i);
    expect(teacher.concepts).toContain(id);
    await visit(f,'student',stats,{i});
    await expect(directory.or(specialist).or(f.locator('dialog[data-story-scene]'))).toBeVisible();
    if (await directory.isVisible()) {
      await expect(directory.getByRole('heading',{name:teacher.name,exact:true})).toBeVisible();
      await directory.getByRole('button',{name:'Talk to the student',exact:true}).click();
    }
    await studentGreeting(f,teacher.name);
    await expect(specialist.getByRole('heading',{name:teacher.title,exact:true})).toBeVisible();
    await practise(id);
  }
  for (const id of ['arithmetic','alias']) {
    await visit(f,'master',stats);
    await expect(directory.or(training)).toBeVisible();
    if (await directory.isVisible()) {
      await expect(directory.getByRole('heading',{name:'Hesper Coyle',exact:true})).toBeVisible();
      await directory.getByRole('button',{name:'Talk to the master',exact:true}).click();
    }
    await expect(training.getByRole('heading',{name:'Hesper Coyle',exact:true})).toBeVisible();
    await training.locator('button[data-menu-action="dojo.learn"]').click();
    await practise(id);
  }
  expect(await f.evaluate(()=>Learning.regionConcepts(1).every(id=>Learning.ready(__bw.A.learning,id)))).toBe(true);
  await f.locator('#nav [data-t=ledger]').click();
  const coach=f.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  const ledger=registeredPage(f,'ledger.progress');
  await selectRegisteredSection(ledger,'lessons','ledger.section');
  await registeredAction(ledger,'open.ledger.lessons.dojo','dojo').click();
  const taught=await f.evaluate(()=>Learning.regionConcepts(1));
  for(const id of taught)await expect(registeredAction(dojo,'open.ledger.lessons.reader',id)).toBeVisible();
  await expect(dojo.locator('.menu-ui-summary')).toContainText(/of \d+ concepts ready/);
  await screenshot(f,info,'earned-dojo-readiness-and-review');
  await closeRegisteredPage(dojo);
}
async function finishLegacyGuide(f,info,stats,fish){
  await person(f,'dojo',stats);await person(f,'odalys',stats);await speech(f,'#say [data-a=learnpractice]');
  const trainingBefore=await f.evaluate(()=>({gold:__bw.S.gold,hp:__bw.S.hp,mana:__bw.S.mana,skills:JSON.stringify(__bw.S.sk)}));
  const guidedAnswers=['SELECT order_id FROM orders','SELECT order_id, order_date FROM orders','SELECT order_id, order_total FROM orders ORDER BY order_total DESC'];
  for(let i=0;i<3;i++){
    if(i===2){await f.locator('#enc [data-a=qturn]').click();await expect(f.locator('#enc [data-lesson-example]')).toBeInViewport({ratio:1});await screenshot(f.page(),info,'guided-technique-sort-example');}
    await query(f,guidedAnswers[i]);stats.queries++;
    await expect(f.locator('#enc')).toContainText('Your query gives the requested result.');
    expect(await f.evaluate(()=>__bw.Q.practiceScore[0])).toBe(i+1);
    if(i<2)await f.locator('#enc [data-a=learnnext]').click();
  }
  await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(9);
  expect(await f.evaluate(()=>Object.keys(__bw.S.techniques.learned))).toEqual(expect.arrayContaining(['swords.cross-cut','fencing.stop-thrust','archery.true-shot','magery.frost-dart']));
  expect(await f.evaluate(()=>({gold:__bw.S.gold,hp:__bw.S.hp,mana:__bw.S.mana,skills:JSON.stringify(__bw.S.sk)}))).toEqual(trainingBefore);
  await screenshot(f.page(),info,'earned-first-techniques');await f.locator('#enc .q-head [data-a=qleave]').click();
  await visit(f,'hallexit',stats);await speech(f);
  await visit(f,'banker',stats,{r:1});
  const bank=registeredPage(f,'services.bank');
  if(!await bank.isVisible())await speech(f,'[data-a=bankopen]');
  const bankCoach=f.locator('[data-a=coachok]');
  if(await bankCoach.isVisible())await bankCoach.click();
  await registeredAction(bank,'section','bag').click();
  await registeredAction(bank,'bank-select','gold').click();
  await registeredAction(bank,'all','gold').click();
  await registeredAction(bank,'deposit').click();
  await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(10);
  await closeRegisteredPage(bank);
  await speech(f);
  await visit(f,'lookout',stats);await speech(f);await screenshot(f.page(),info,'harbour-tower-and-road');
  if(fish){
    await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(11);
    const pier=await f.evaluate(()=>{
      const spot=Scene.sites().find(site=>site.id==='f1-pier');
      return {x:spot.x,y:spot.y,stance:spot.castAt};
    });
    await walk(f,pier.stance,stats,false);
    await speech(f);
    expect(await f.evaluate(()=>ProfessionInventory.view(__bw.S,__bw.A.world,'fishing').tier)).toBeGreaterThan(0);
    await equipStarterPole(f);
    await closeRegisteredPage(registeredPage(f, 'bag.items'));
    await speech(f);
    await walk(f,pier.stance,stats,false);
    await expect.poll(()=>f.evaluate(()=>Scene.pos())).toEqual(pier.stance);
    await expect.poll(()=>f.evaluate(({x,y})=>!!Scene.fishingInspectableAt(x,y),pier)).toBe(true);
    await holdFishingWater(f,pier);
    await f.getByRole('button',{name:'SQL practice and salvage',exact:true}).click();
    const practice=registeredPage(f,'fishing.practice');
    await practice.locator('[data-menu-action="fishing.practiceCast"]').first().click();
    const cast=registeredPage(f,'fishing.practice.query');
    const prompt=cast.locator('.combat-query-instructions > p');
    await expect(prompt).toBeVisible();
    await query(f,beginnerAnswer(await prompt.innerText()));
    stats.queries++;
    await expect(cast).toContainText('A clean cast');
    await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(12);
    await expect(speechPanel(f)).toBeHidden();
    await screenshot(f.page(),info,'guided-first-cast-result');
    await cast.locator('[data-menu-action="fishing.leavePractice"]').click();
    await speech(f);
  }else{
    // Fishing is explicitly optional. Follow the offered Skip it choice.
    await visit(f,'guide',stats);await speech(f,'[data-a=gnext]');await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(12);await speech(f);
  }
  await crossDoor(f,1,stats);await expect.poll(()=>f.evaluate(()=>!!Scene.inDungeon())).toBe(true);await speech(f);
  await visit(f,'guard',stats,{tutorial:true});await beginnerFight(f,stats);
  await visit(f,'chest',stats,{tutorial:true});
  const chest=registeredPage(f,'dungeon.reward');
  await expect(chest.getByRole('heading',{name:'Starter chest',exact:true})).toBeVisible();
  await screenshot(f.page(),info,'first-cellar-chest');
  await closeRegisteredPage(chest);
  await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(14);
  await crossDoor(f,'r1f0-up',stats);await speech(f);
  await roadFarewell(f,stats);await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(15);
  await expect(speechPanel(f)).toBeVisible();
  await expect(speechName(f)).toHaveText('Tamsin');
  await advanceToPassage(f,'Marigold');
  await screenshot(f.page(),info,'tamsin-farewell-at-the-road');
  await speech(f,'#say [data-a=guidefarewell][data-reply=thanks]');
  await speech(f);
  await expect.poll(()=>f.evaluate(()=>!!__bw.S.seen['guide.farewell.pending'])).toBe(false);
  expect(await f.evaluate(()=>({tut:__bw.S.tut,practice:!!__bw.S.seen['intro.practice'],bank:__bw.S.bank.gold>0}))).toEqual({tut:3,practice:true,bank:true});
}


async function readOrders(page) {
  const lesson=page.locator('#enc');
  const next=()=>lesson.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(lesson.getByRole('heading',{name:'Tables',exact:true})).toBeVisible();
  await next();
  await lesson.getByRole('button',{name:'125',exact:true}).click();
  await expect(lesson.getByRole('button',{name:'Continue',exact:true})).toBeDisabled();
  await lesson.getByRole('button',{name:'850',exact:true}).click();
  await next();
  await lesson.getByRole('button',{name:'order_date',exact:true}).click();
  await next();
  await lesson.getByRole('button',{name:'8',exact:true}).last().click();
}
async function readFirstSql(page) {
  const lesson=page.locator('#enc');
  if(await lesson.getByRole('heading',{name:'Tables',exact:true}).isVisible()){
    await readOrders(page);
    await lesson.getByRole('button',{name:'Continue',exact:true}).click();
  }
  await expect(lesson.locator('pre')).toContainText('SELECT order_id FROM orders');
  await lesson.getByRole('button',{name:'Write your query',exact:true}).click();
  await expect(lesson.locator('#sql')).toBeEditable();
}

async function finishFirstSql(page) {
  const lesson=page.locator('#enc');
  for(const [field,heading] of [['order_date','Purchase dates'],['order_total','Purchase totals'],['*','Your first ability']]){
    await expect(lesson.locator('#sql')).toBeEditable();
    await lesson.locator('#sql').fill('SELECT '+field+' FROM orders');
    await lesson.getByRole('button',{name:'Run',exact:true}).click();
    await expect(lesson.getByRole('heading',{name:heading,exact:true})).toBeVisible();
    if(field!=='*')await lesson.getByRole('button',{name:'Continue',exact:true}).click();
  }
}
async function studentGreeting(frame,name) {
  const story=frame.locator('dialog[data-story-scene]');
  const lessons=registeredPage(frame,'ledger.lessons.specialist');
  await expect(story.or(lessons)).toBeVisible();
  for(let i=0;i<8 && await story.isVisible();i++) {
    if(name)await expect(story).toContainText(name);
    await story.getByRole('button',{name:/^(Continue|Close)$/}).click();
  }
  await expect(lessons).toBeVisible();
}

async function acceptOptionalGuide(page,stats){
  await visit(page,'hallexit',stats);
  await visit(page,'reidtamsin',stats);
  const offer=page.locator('dialog[data-story-scene]');
  await expect(offer).toContainText('Tamsin');
  await offer.getByRole('button',{name:'Show me.',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.firstDay.stage)).toBe('hunt');
}

async function completeMonasteryLesson(page,tryMistake=false){
  const lessonPanel=page.locator('dialog[data-story-scene]');
  const reply=name=>lessonPanel.getByRole('button',{name,exact:true});
  const next=reply('Continue');
  await expect(lessonPanel).toBeVisible();
  for(let i=0;i<8&&await next.isVisible();i++)await next.click();
  await reply('Watch the query').click();
  await reply('104').click();
  await reply('order_date').click();
  const query=lessonPanel.locator('textarea');
  await expect(query).toBeEditable();
  if(tryMistake){
    await query.fill('SELECT order_total FROM orders');
    await reply('Run query').click();
    await expect(query).toBeEditable();
    expect(await page.evaluate(()=>!!__bw.S.seen['intro.practice'])).toBe(false);
  }
  await query.fill('SELECT order_date FROM orders');
  await reply('Run query').click();
  await expect(query).toHaveCount(0);
  // Choose the first offered response on this disposable character.
  for(let step=0;step<72 && await lessonPanel.isVisible();step++){
    const answer=lessonPanel.locator('.conversation-replies button:visible').filter({hasNotText:'Return later'}).first();
    await expect(answer).toBeVisible();
    await answer.click();
  }
  await expect(lessonPanel).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem('brasswake.acct.v10')||localStorage.getItem('brasswake.acct.v9'));
    const world=data.worlds[data.world],actor=world.slots[world.cur];
    return [actor.pilgrimage.campaign.incident,actor.pilgrimage.campaign.firstPractice,
      !!actor.seen['intro.practice'],!!world.learning.introduced.select];
  })).toEqual(['shown',true,true,true]);
}

module.exports={studentGreeting,acceptOptionalGuide,completeMonasteryLesson,finishFirstSql,watchOdalysStrike,expectSparringOrders,registeredSpeech,speechPanel,speechName,speechText,advanceToPassage,readFirstSql,openPierFishing,holdFishingWater,prepareFishingKit,prepareFishingRod,equipStarterPole,speech,clickWorld,learnMovement,person,query,visit,beginnerFight,roadFarewell,finishLegacyGuide,earnedDojoReadiness,beginnerAnswer};
