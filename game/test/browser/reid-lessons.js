const {sessionAction}=require('./session-ui');
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {registeredPage,registeredAction,closeRegisteredPage,advanceDialogueUntil}=require('./menu-helpers');
const {registeredSpeech,advanceToPassage,speech,query,visit}=require('./first-day-helper');
const {walk}=require('./dungeon-helper');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
require('./riverboat-fishing');

async function contactOats(f,info,pos,gate,stats,{avoidRouteCombat=false}={}){
  const retreat=await f.evaluate(({pos:[x,y],gate})=>{
    const {map,movementClear,movementTile}=Scene.debug();
    return [[0,1],[0,-1],[1,0],[-1,0]].map(([dx,dy])=>[x+2*dx,y+2*dy])
      .filter(([a,b])=>!movementTile(a,b)&&!map.occ.has(b*map.w+a)&&
        movementClear(a,b,(a+x)/2,(b+y)/2))
      .sort((a,b)=>Math.hypot(a[0]-gate[0],a[1]-gate[1])-Math.hypot(b[0]-gate[0],b[1]-gate[1]))[0]||gate;
  },{pos,gate});
  const blocker=()=>f.evaluate(([x,y])=>{
    const {map}=Scene.debug(), occupant=map.occ.get(y*map.w+x);
    return occupant?.kind==='mon'&&occupant.wander?occupant.name:null;
  },pos);
  // Wildlife on the crop occupies the interaction endpoint. It may stop
  // wandering while the player stands next to it, so make room for it first.
  for(let attempt=0;attempt<3;attempt++){
    if(await blocker()){
      await walk(f,retreat,stats,false,avoidRouteCombat);
      await expect.poll(blocker,{message:'Wildlife leaves the Oats patch'}).toBeNull();
    }
    await walk(f,pos,stats,false,avoidRouteCombat);
    await f.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.traveling());
    if(!await blocker())break;
  }
  expect(await blocker(),'Oats are clear of roaming wildlife').toBeNull();
  expect(await f.evaluate(()=>Scene.pos())).toEqual(pos);
  const entry=await f.waitForFunction(()=>{
    const target=Scene.find(e=>e.farmKey===FarmField.lessonOatsKey);
    if(!target||!Scene.farmReach(target)||__bw.HOST.inputBlocked())return false;
    const {interactionTarget,labels}=Scene.debug();
    const contact=document.querySelector('#world-contact');
    if(interactionTarget===target&&!contact.hidden&&!contact.disabled&&
       contact.getAttribute('aria-label')===target.name){
      const {left,top,width,height}=contact.getBoundingClientRect();
      if(width&&height&&contact.contains(document.elementFromPoint(left+width/2,top+height/2)))
        return {name:target.name};
    }
    // Another actor may own the nearest button. Leave room around a canvas tap
    // so touch adjustment cannot redirect it to that actor's nameplate.
    const label=labels.find(entry=>entry.e===target&&!entry.plate);
    if(!label)return false;
    const stage=document.querySelector('#stage'), box=stage.getBoundingClientRect();
    const plates=[...stage.querySelectorAll('.npc-nameplate,.combat-nameplate,#world-contact:not([hidden])')]
      .map(button=>button.getBoundingClientRect()).filter(rect=>rect.width&&rect.height);
    const inset=Math.min(8,label.width/4);
    for(const dy of [0,-4,4])for(const dx of [0,inset,-inset]){
      const point={x:label.x+dx,y:label.y-4+dy};
      const x=box.left+point.x,y=box.top+point.y;
      const hit=document.elementFromPoint(x,y);
      if(hit?.matches('canvas')&&stage.contains(hit)&&
         plates.every(rect=>x<rect.left-10||x>rect.right+10||y<rect.top-10||y>rect.bottom+10))
        return {point};
    }
    return false;
  });
  const {name,point}=await entry.jsonValue();await entry.dispose();
  const stage=f.locator('#stage');
  const control=name?f.locator('#world-contact').and(f.getByRole('button',{name,exact:true})):stage;
  const options=point?{position:point}:{};
  if(info.project.use.hasTouch)await control.tap(options);
  else await control.click(options);
}

test('Reid reacts once when a saved pier landing finishes reeling',async({page},info)=>{
  test.setTimeout(220000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const at=Date.now();
  await page.clock.setFixedTime(at);
  const account=fixtureAccount(),world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=fixtureCharacter({uid:'reid-reel',name:'Ada',path:'crafter',gold:700});
  await page.addInitScript(account=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },account);
  const enter=async()=>{
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    await sessionAction(page,'play').first().click();
    await page.waitForFunction(()=>Scene.pos()&&!Scene.debug().map.pending,null,{timeout:35000});
  };
  await page.goto('/index.html?visual_test=1');
  await test.step('Open the first slot',enter);
  const seeded=await page.evaluate(()=>{
    const {S,A}=__bw,world=A.world;
    const pier=Scene.find(e=>e.fid==='f1-pier');
    if(!pier?.castAt)throw Error('The lesson pier needs an accessible stance');
    Scene.hop(...pier.castAt);
    S.pos=[...pier.castAt];
    ReidLessons.accompany(S,true);
    // Seed a settled receipt to test feedback and reload independently from the cast and skill roll.
    const castId=world+':'+S.uid+':cast:1';
    S.fishingCast={actor:S.uid,world,sequence:1,last:{
      id:castId,status:'landed',endedAt:Date.now(),
      landing:{sequence:1,species:'fish-sand-goby',massMg:1000,region:1,
        fid:pier.fid,waterTile:[pier.x,pier.y],destination:{access:'shore',owner:S.uid,world}}
    }};
    if(!FishingCast.rememberLanding(S,world,{id:castId,candidate:{rig:'float'},text:'Fish landed.'}))throw Error('Invalid receipt fixture');
    __bw.save();
    return {castId,reel:FishingCast.REEL,gold:S.gold,food:S.food};
  });
  expect(seeded.reel).toBe(1500);
  await test.step('Reopen the slot with the saved landing',async()=>{
    await page.reload();
    await enter();
  });
  const line=registeredSpeech(page).locator('.menu-ui-summary').filter({hasText:'absolutely GORKED it'});
  await expect(line).toBeHidden();
  expect(await page.evaluate(()=>ReidLessons.state(__bw.S).lastPierReaction)).toBeUndefined();
  await page.clock.setFixedTime(at+seeded.reel);
  await expect(line).toBeVisible();
  const reaction=()=>page.evaluate(()=>({seen:ReidLessons.state(__bw.S).lastPierReaction?.castId,gold:__bw.S.gold,food:__bw.S.food}));
  await expect.poll(reaction).toEqual({seen:seeded.castId,gold:seeded.gold,food:seeded.food});
  await test.step('Reopen the slot after the reaction',async()=>{
    await page.reload();
    await enter();
  });
  await expect(registeredPage(page,'fishing.cast').locator('.fishing-cast-panel.landed')).toBeVisible();
  await expect(line).toBeHidden();
  await page.evaluate(()=>{
    const {S,A}=__bw;
    S.fishingCast.sequence=2;
    S.fishingCast.last={id:A.world+':'+S.uid+':cast:2',status:'escaped',endedAt:Date.now()};
    __bw.save();
  });
  await test.step('Reopen the slot after an escape',async()=>{
    await page.reload();
    await enter();
  });
  await expect(line).toBeHidden();
  expect(await reaction()).toEqual({seen:seeded.castId,gold:seeded.gold,food:seeded.food});
});

test('Reid lessons settle through town contacts and ordinary job controls',async({page},info)=>{
  test.setTimeout(300000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  // Install before the scene stores deadlines based on performance.now().
  await page.clock.install();
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:90000});
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  const registeredDialogue=registeredSpeech(f).or(registeredPage(f,'dialogue.activity'));
  const bag=registeredPage(f,'bag.items'), kit=registeredPage(f,'bag.kit');
  const back=panel=>panel.getByRole('button',{name:'Back',exact:true});
  async function select(id){
    await expect(registeredDialogue).toBeVisible();
    const story=registeredPage(f,'dialogue.story');
    if(await story.isVisible())await expect(story.getByRole('heading',{name:'Reid Wagner',exact:true})).toBeVisible();
    const prefix=JSON.stringify(['reidlesson',{id}]).slice(0,-1)+',';
    const reply=registeredAction(registeredDialogue,'activity',id)
      .or(registeredDialogue.locator("button[data-menu-action='reply'][data-menu-target^='"+prefix+"']"));
    const next=registeredDialogue.getByRole('button',{name:/^(Continue|Choose an activity)$/});
    const press=button=>info.project.use.hasTouch?button.tap():button.click();
    await advanceDialogueUntil(registeredDialogue,reply,next,async control=>{
      const turn=await control.getAttribute('data-menu-target');
      const action=await control.getAttribute('data-menu-action');
      try {
        await press(control);
        // Observe this precise turn before requesting the next. A replacement
        // of the same control during the text reveal does not count as progress.
        if(action==='continue'){
          const same=registeredAction(registeredDialogue,'continue',turn);
          await expect(same).toHaveCount(0);
        }else{
          await expect(registeredPage(f,'dialogue.activity')).toBeVisible();
        }
      } catch(error) {
        const match=/^(.*:)(\d+)$/.exec(turn??'');
        if(!match||!/not attached to the DOM/.test(error.message)||await control.evaluate(node=>node.isConnected))throw error;
        // A Continue tap can advance and replace its button before WebKit
        // reports the action. A different control on the same turn is a redraw.
        const replacement=registeredAction(registeredDialogue,'continue',turn);
        const advanced=registeredAction(registeredDialogue,'previous',match[1]+(Number(match[2])+1));
        await expect(replacement.or(advanced).or(reply).first()).toBeVisible();
        if(!await advanced.isVisible()&&!await reply.isVisible())await press(replacement);
      }
    },12);
    const picker=registeredPage(f,'dialogue.activity');
    await expect(picker).toBeVisible();
    const choices=picker.locator('button[data-menu-action="activity"]');
    await expect(choices).toHaveCount(6);
    await expect(choices.locator('.menu-ui-icon:not([hidden])')).toHaveCount(6);
    const sizes=await choices.evaluateAll(buttons=>buttons.map(button=>{
      const {width,height}=button.getBoundingClientRect();
      return {width,height};
    }));
    for(const size of sizes){
      expect(size.height).toBeGreaterThanOrEqual(44);
      expect(size.width).toBeGreaterThanOrEqual(44);
      expect(Math.abs(size.width-sizes[0].width)).toBeLessThanOrEqual(1);
      expect(Math.abs(size.height-sizes[0].height)).toBeLessThanOrEqual(1);
    }
    await expect(registeredAction(picker,'activity','talk')).toHaveAccessibleName('Talk to Reid');
    await press(reply);
    await expect.poll(()=>f.evaluate(()=>ReidLessons.state(__bw.S).active)).toBe(id);
  }
  const dismiss=async()=>{
    if(await registeredDialogue.isVisible()){
      const close=registeredDialogue.getByRole('button',{name:'Close',exact:true});
      if(info.project.use.hasTouch)await close.tap();else await close.click();
      await expect(registeredDialogue,'close the conversation before using the world controls').toBeHidden();
      return;
    }
    const active=f.locator('#registered-menu [data-menu-page]:visible:not([inert])');
    if(await active.isVisible())await closeRegisteredPage(active);
  };
  async function contact(kind, fields={}, walking=false){
    await dismiss();
    if(kind==='reidactor')return visit(f,kind,{fixture:false,steps:0,fullSurfaceJourney:true},fields);
    if(walking){
      const at=await f.evaluate(({kind,fields})=>{
        const e=Scene.find(e=>e.kind===kind&&Object.entries(fields).every(([key,value])=>e[key]===value));
        if(!e)throw Error('Missing walking destination '+kind);
        return {pos:[e.x,e.y],name:e.name};
      },{kind,fields});
      await walk(f,at.pos,{fixture:false,steps:0,fullSurfaceJourney:true});
      const context=f.locator('#world-contact');
      await expect(context).toHaveAccessibleName(at.name);
      if(info.project.use.hasTouch)await context.tap();
      else await context.click();
      return;
    }
    const target=await f.evaluate(({kind,fields})=>{
      const e=Scene.ents().find(e=>e.kind===kind&&Object.entries(fields).every(([key,value])=>e[key]===value));
      if(!e)throw Error('Missing lesson target '+kind);
      const {map,interactionDistance}=Scene.debug();
      const contacts=Scene.ents().filter(other=>other!==e&&other.kind!=='dojo');
      const approaches=[];
      for(let y=e.y-3;y<=e.y+3;y++)for(let x=e.x-3;x<=e.x+3;x++)approaches.push([x,y]);
      const distance=([x,y])=>Math.hypot(x-e.x,y-e.y);
      approaches.sort((a,b)=>distance(a)-distance(b));
      for(const [x,y] of approaches){
        const i=y*map.w+x;
        if(map.solid[i]||map.occ.has(i)||map.t[i]===4)continue;
        Scene.hop(x,y);
        const reach=interactionDistance(e);
        if(Number.isFinite(reach)&&!contacts.some(other=>interactionDistance(other)<=reach))return e.name;
      }
      throw Error('No reachable approach for '+kind+' at '+e.x+','+e.y);
    },{kind,fields});
    const context=f.locator('#world-contact');
    await f.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.traveling());
    await expect(context).toHaveAccessibleName(target);
    if(info.project.use.hasTouch)await context.tap();
    else await context.click();
  }
  async function submit(){
    await expect(f.locator('#enc #sql')).toBeVisible();
    const sql=await f.evaluate(()=> (__bw.Q||__bw.FI).task.sql);
    await query(f,sql);
  }
  const getState=()=>f.evaluate(()=>({lesson:ReidLessons.state(__bw.S),tool:__bw.S.fishingRod,
    eq:__bw.S.eq,tonics:__bw.S.tonics,mats:__bw.S.mats}));
  await contact('reidactor');
  await expect(registeredSpeech(f)).toContainText('Reid Wagner');
  await screenshot(page,info,'reid-nursery');
  const quay=await f.evaluate(()=>{
    const actors=Scene.ents();
    const cats=actors.filter(e=>e.kind==='fieldcat'&&e.species==='a11');
    const ship=actors.find(e=>e.place==='marigold');
    const cat=cats[0];
    return {count:cats.length,away:ship&&cat&&Math.hypot(cat.x-ship.x,cat.y-ship.y)};
  });
  expect(quay.count).toBe(1);
  expect(quay.away).toBeGreaterThan(5);
  await contact('fieldcat',{lessonRole:'dockcat'});
  await expect(registeredPage(f,'field.lesson')).toContainText('Dock Cat');
  await expect(f.getByRole('img',{name:'Dock Cat illustration'})).toHaveCount(0);
  await expect(registeredPage(f,'field.lesson')).toContainText('Tamer’s Kit');
  await dismiss();
  const press=button=>info.project.use.hasTouch?button.tap():button.click();
  await press(f.getByRole('button',{name:'Bag',exact:true}));
  await press(registeredAction(bag,'bag.openKit','taming'));
  await press(registeredAction(kit,'bag.readGuide','creatures'));
  const catEntry=registeredPage(f,'bag.guide.entry');
  await expect(catEntry.getByRole('heading',{name:'Dock Cat',exact:true})).toBeVisible();
  await expect.soft(catEntry.getByRole('img',{name:'Dock Cat illustration'})).toBeVisible();
  const guide=await f.evaluate(()=>typeof FieldJournal==='undefined'?null:{
    status:FieldJournal.page(__bw.S,'creatures','a11').status,
    purchased:!!__bw.A.worlds[__bw.A.world].farm.books.creatures
  });
  if(guide)expect(guide).toEqual({status:'confirmed',purchased:false});
  await screenshot(page,info,'dock-cat-free-entry');
  await press(back(catEntry));
  await press(back(kit));
  await expect(registeredAction(bag,'bag.openKit','taming')).toBeVisible();
  await closeRegisteredPage(bag);
  await contact('reidactor');
  await select('oats');
  await expect(registeredSpeech(f)).toContainText('Wild oats grow');
  // The typewriter can move the close button as the panel grows. Read the
  // baker's directions and wait for the objective before closing the panel.
  await advanceToPassage(f,'You’ll want that for planting.');
  await expect(registeredSpeech(f)).toContainText('show your oats to the baker');
  await dismiss();
  const patch=await f.evaluate(()=>{
    const e=Scene.find(e=>e.farmKey===FarmField.lessonOatsKey);
    return {pos:e.pos,town:Scene.debug().forageInTown(...e.pos)};
  });
  const surveyed=await f.evaluate(()=>({oats:Geography.fromTownSurvey(1,351,902),gate:Geography.fromTownSurvey(1,349,909)}));
  // The stadium moved the first suitable wild square within the surveyed verge.
  expect(patch.town).toBe(false);
  expect(Math.max(...patch.pos.map((n,i)=>Math.abs(n-surveyed.oats[i])))).toBeLessThanOrEqual(4);
  await walk(f,surveyed.gate,{fixture:false,steps:0,fullSurfaceJourney:true},false);
  await expect.poll(()=>f.evaluate(()=>Scene.pos())).toEqual(surveyed.gate);
  await screenshot(page,info,'haverly-gate');
  await contactOats(f,info,patch.pos,surveyed.gate,{fixture:false,steps:0,fullSurfaceJourney:true});
  await expect(f.locator('#enc #sql')).toBeVisible();
  const instructions=f.locator('#enc .query-instructions');
  const promptToggle=instructions.locator(':scope > summary');
  await expect(instructions).toHaveAttribute('open','');
  const togglePrompt=()=>info.project.use.hasTouch?promptToggle.tap():promptToggle.click();
  await togglePrompt();
  await expect(instructions).not.toHaveAttribute('open','');
  await togglePrompt();
  await expect(instructions.locator('.needs')).toBeVisible();
  await submit();
  await expect(f.locator('#enc')).toContainText('seed');
  expect(await f.evaluate(()=>FieldJournal.baseline(__bw.S).sources['seen:farm:1:reid-oats'])).toBeGreaterThan(0);
  await screenshot(page,info,'harvested-oats');
  const harvest=registeredPage(f,'field.harvest');
  await harvest.locator('#enc').getByRole('button',{name:'Continue',exact:true}).click();
  await expect(harvest).toBeHidden();
  await contact('farmmarket',{r:1},true);
  await f.getByRole('button',{name:'Show your oats to the baker'}).click();
  await f.getByRole('button',{name:'Oat seed',exact:true}).click();
  await expect(registeredPage(f,'dialogue.story').getByRole('heading',{name:'Wild oats lesson complete',exact:true})).toBeVisible();
  await contact('reidactor');
  await select('water');
  await f.evaluate(()=>{
    const farm=__bw.A.worlds[__bw.A.world].farm;
    farm.jobs.farming={day:Farm.currentDay(farm),count:2};
    __bw.S.sk.farming=0;
    delete __bw.S.nurseryXP;
    __bw.save();
  });
  const nurseryEconomy=()=>f.evaluate(()=>{
    const farm=__bw.A.worlds[__bw.A.world].farm;
    return {jobs:structuredClone(farm.jobs),wallet:farm.gold,purse:__bw.S.gold,
      skills:structuredClone(__bw.S.sk),progression:structuredClone(__bw.S.progression),nurseryXP:__bw.S.nurseryXP};
  });
  const beforeWater=await nurseryEconomy();
  await dismiss();
  await expect.poll(()=>f.evaluate(()=>{
    const reid=Scene.debug().world.reidLessonActor;
    return [reid.x,reid.y];
  })).toEqual(await f.evaluate(()=>TallyportPlan.nursery.stand));
  await contact('farmnursery',{r:1},true);
  await f.getByRole('button',{name:'Visit nursery',exact:true}).click();
  const bed=registeredPage(f,'field.teaching');
  const rowOne=bed.getByRole('button',{name:/^Row 1 · Oats/});
  const rowTwo=bed.getByRole('button',{name:/^Row 2 · Oats/});
  await expect(bed).toContainText('as unpaid practice');
  await rowOne.click();
  await expect(f.locator('#toast').getByRole('status')).toContainText('That row needs weeding.');
  await expect(f.locator('#enc')).toBeHidden();
  await rowTwo.click();
  await submit();
  await expect(f.locator('#enc')).toContainText('Row 2 watered');
  await expect(f.locator('#enc')).toContainText('Unpaid practice complete.');
  expect(await nurseryEconomy()).toEqual(beforeWater);
  await screenshot(page,info,'watered-teaching-bed');
  const wateringResult=f.getByRole('region',{name:'SQL work',exact:true}).locator('#enc');
  await wateringResult.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(wateringResult).toBeHidden();
  await contact('farmnursery',{r:1});
  await f.getByRole('button',{name:'Visit nursery',exact:true}).click();
  await expect(rowTwo).toHaveAccessibleName('Row 2 · Oats · Damp after watering · Watered');
  await expect(rowTwo).toBeDisabled();
  await expect(rowOne).toHaveAccessibleName('Row 1 · Oats · Weed due · Lesson complete');
  await expect(rowOne).toBeDisabled();
  await screenshot(page,info,'teaching-bed-review');
  await dismiss();
  // Reid stops within two tiles of his usual post after the Water lesson.
  await f.waitForFunction(()=>{
    const reid=Scene.debug().world.reidLessonActor;
    const [x,y]=reid.lessonHome;
    return reid.tx==null&&Math.abs(reid.fx-x)+Math.abs(reid.fy-y)<=2;
  });
  // A passing resident can become the nearest contact after the return.
  await contact('reidactor');
  await select('fishing');
  const before=await getState();
  const originalWeapon=await f.evaluate(id=>__bw.S.inv.find(item=>item.id===id),before.eq.weapon);
  expect(originalWeapon).toBeDefined();
  await dismiss();
  expect(await f.evaluate(()=>ProfessionInventory.view(__bw.S,__bw.A.world,'fishing').selection.lure.id)).toBe('plain');
  await press(f.getByRole('button',{name:'Bag',exact:true}));
  const tackleBox=registeredAction(bag,'bag.openKit','fishing');
  await expect(tackleBox).toHaveAccessibleName('Tackle Box · Tier 1');
  await expect(tackleBox).toHaveText('');
  expect(await tackleBox.evaluate(box=>[...document.querySelectorAll('#registered-menu [data-inventory-group]:is([data-inventory-group=gear],[data-inventory-group=items])')].every(
    group=>group.compareDocumentPosition(box)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await tackleBox.scrollIntoViewIfNeeded();
  await screenshot(page,info,'compact-profession-bag');
  await press(tackleBox);
  const pole=kit.locator('[data-inventory-group="poles"]').getByRole('button',{name:/Split-cane Pole/i});
  await press(pole);
  const item=registeredPage(f,'bag.item');
  const equip=registeredAction(item,'bag.itemAction',JSON.stringify(['fishing-select-pole','tools:starter-pole']));
  await press(equip);
  await expect(item).toContainText('Equipped');
  await screenshot(page,info,'equipped-fishing-pole');
  await expect(f.locator('#toast').getByRole('status')).toContainText('Split-cane Pole equipped.');
  await expect(equip).toHaveCount(0);
  await press(back(item));
  await expect(pole).toBeFocused();
  await press(back(kit));
  await expect.poll(()=>f.evaluate(()=>ReidLessons.hasEquippedRod(__bw.S))).toBe(true);
  await closeRegisteredPage(bag);
  const coach=f.locator('#coach').getByRole('button',{name:'Got it',exact:true});
  if(await coach.isVisible())await coach.click();
  await dismiss();
  await f.evaluate(()=>{
    const pier=Scene.sites().find(e=>e.id==='f1-pier');
    if(!pier?.castAt)throw Error('The guided pier has no casting stance');
    const [x,y]=pier.castAt,{world}=Scene.debug();
    const nearby=[[x,y+1],[x-1,y],[x+1,y],[x,y-1]].find(([u,v])=>{
      const cell=v*world.w+u;
      return !world.solid[cell]&&!world.occ.has(cell)&&world.t[cell]!==4;
    });
    if(!nearby)throw Error('Missing an escort position beside the guided pier');
    // Resume at the end of the escort with the real guide in interaction range.
    Scene.hop(x,y);
    Scene.hallMove(world.reidLessonActor,...nearby);
    __bw.save();
  });
  await expect(registeredSpeech(f).getByRole('heading',{name:'Reid Wagner',exact:true})).toBeVisible();
  await expect(registeredSpeech(f).locator('.menu-ui-summary')).toContainText('Tap the green water');
  await screenshot(page,info,'reid-at-pier');
  await speech(f);
  expect(await f.evaluate(()=>__bw.S.fishd['f1-pier']?.n||0)).toBe(0);
  await f.waitForFunction(()=>{
    const pier=Scene.sites().find(e=>e.id==='f1-pier');
    return Scene.debug().viewSettled&&Scene.fishingTargets().some(target=>
      target.stance?.every((at,i)=>at===pier.castAt[i])&&target.waterHabitat==='salt-harbor'&&
      target.patchExpires>Date.now()+5000);
  });
  await expect(f.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
  const at=await f.evaluate(()=>{
    const stance=Scene.sites().find(site=>site.id==='f1-pier').castAt;
    const {world}=Scene.debug(),reid=world.reidLessonActor;
    const water=Scene.fishingTargets().filter(target=>target.reidGuide&&target.waterHabitat==='salt-harbor'&&
      target.stance?.every((at,i)=>at===stance[i])&&target.patchExpires>Date.now()+5000);
    const distance=(target,x,y)=>Math.hypot(target.x+.5-x,target.y+.5-y);
    water.sort((a,b)=>distance(b,reid.fx,reid.fy)-distance(a,reid.fx,reid.fy));
    if(!water.length)throw Error('Missing reachable guided water');
    const [x,y]=stance;
    const places=[[0,1],[-1,0],[1,0],[0,-1]].map(([dx,dy])=>[x+dx,y+dy]).filter(([u,v])=>{
      const cell=v*world.w+u, occupant=world.occ.get(cell);
      return !world.solid[cell]&&(!occupant||occupant===reid)&&world.t[cell]!==4;
    }).sort(([u,v],[a,b])=>distance(water[0],a,b)-distance(water[0],u,v));
    const reachable=places.some(([u,v])=>{
      if(reid.x!==u||reid.y!==v)Scene.hallMove(reid,u,v);
      return Scene.farmReach(reid);
    });
    if(!reachable)throw Error('No place for Reid beside the pier within conversation reach');
    const stage=document.querySelector('#stage').getBoundingClientRect();
    let target;
    for(const cell of water){
      for(const [dx,dy] of [[.5,.5],[.2,.5],[.8,.5],[.5,.2],[.5,.8]]){
        const [x,y]=Scene.projectGround(cell.x+dx,cell.y+dy,0);
        if(document.elementFromPoint(stage.left+x,stage.top+y)?.matches('#stage canvas')){
          target={x,y};
          break;
        }
      }
      if(target)break;
    }
    if(!target)throw Error('No visible water input at the guided pier.');
    // An unlucky draw cannot override Reid's guaranteed first lesson.
    const request=navigator.locks.request.bind(navigator.locks);
    navigator.locks.request=(name,callback)=>{
      if(name!=='brasswake.timed-fishing-save')return request(name,callback);
      delete navigator.locks.request;
      return request(name,lock=>{
        const random=Math.random;
        Math.random=()=>.99;
        try{return callback(lock);}finally{Math.random=random;}
      });
    };
    return target;
  });
  const stage=await f.locator('#stage').boundingBox();
  await page.mouse.move(stage.x+at.x,stage.y+at.y);
  await page.mouse.down();
  await expect(registeredPage(f,'fishing.water')).toContainText('Fish this water');
  await page.mouse.up();
  expect(await f.evaluate(()=>({casts:__bw.S.fishd['f1-pier']?.n||0,
    credit:ReidLessons.state(__bw.S).fishing===true}))).toEqual({casts:0,credit:false});
  await dismiss();
  if(info.project.use.hasTouch)await page.touchscreen.tap(stage.x+at.x,stage.y+at.y);
  else await page.mouse.click(stage.x+at.x,stage.y+at.y);
  const hook=f.getByRole('button',{name:'Set the hook',exact:true});
  await expect(hook).toBeVisible();
  await page.waitForTimeout(3100);
  await screenshot(page,info,'reid-frozen-hook');
  expect((await getState()).lesson.fishing).toBeFalsy();
  await press(hook);
  await expect.poll(async()=>(await getState()).lesson.fishing).toBe(true);
  expect(await f.evaluate(()=>__bw.S.fishd['f1-pier']?.n||0)).toBe(0);
  expect(await f.evaluate(()=>FishingRecords.stock(__bw.S,__bw.A.world).map(item=>item.id))).toContain('fish-harbor-sprat');
  expect((await getState()).eq).toEqual({...before.eq,weapon:'starter-rod'});
  expect(await f.evaluate(id=>__bw.S.inv.find(item=>item.id===id),before.eq.weapon)).toEqual(originalWeapon);
  await screenshot(page,info,'pier-cast');
  await f.waitForFunction(()=>!FishingCast.get(__bw.S,__bw.A.world));
  const reaction=registeredSpeech(f);
  await expect(reaction.getByRole('heading',{name:'Reid Wagner',exact:true})).toBeVisible();
  await expect(reaction).toContainText('absolutely GORKED it!');
  await dismiss();
  await f.getByRole('button',{name:'Bag',exact:true}).click();
  await press(tackleBox);
  await f.getByRole('button',{name:'Return to combat weapon'}).click();
  await expect(f.locator('#toast').getByRole('status').filter({hasText:originalWeapon.name+' equipped.'})).toBeVisible();
  expect((await getState()).eq).toEqual(before.eq);
  expect(await f.evaluate(()=>ReidLessons.hasEquippedRod(__bw.S))).toBe(false);
  await press(back(kit));
  await closeRegisteredPage(bag);
  await contact('reidactor');
  await select('tonic');
  const clinic=registeredPage(f,'services.town');
  const brew=clinic.getByRole('button',{name:'Brew with the workshop’s supplies',exact:true})
    .and(clinic.locator('[data-menu-action="service"]'));
  const openLessonBench=async()=>{
    await contact('bench',{lessonBench:true});
    await expect(brew).toBeVisible();
  };
  await openLessonBench();
  await clinic.getByRole('button',{name:'Open workbench',exact:true}).click();
  const workbench=registeredPage(f,'profession.workbench');
  const stock=await getState();
  const tools=await f.evaluate(()=>Object.fromEntries(['alchemy','crafting'].map(id=>{
    const view=ProfessionInventory.view(__bw.S,__bw.A.world,id);
    return [id,{tier:view.tier,tool:view.selection.tool?.id}];
  })));
  expect(tools).toEqual({alchemy:{tier:1,tool:'brewing-mortar'},crafting:{tier:1,tool:'trade-hammer'}});
  await expect(workbench.getByRole('button',{name:'Open Artisan’s Toolbox',exact:true})).toBeVisible();
  await openLessonBench();
  for(let attempt=0;attempt<8;attempt++){
    await brew.click();
    await expect(f.locator('#enc .ask')).toContainText('product and quantity columns from clinic_supplies');
    await expect(f.locator('#q-body .workshop-pattern')).toHaveText('Healing Draught · 5 × Salt Crystal supplied');
    const sql=f.locator('#enc .sql-workbench');
    await sql.getByRole('button',{name:'Tables',exact:true}).click();
    await expect(sql.getByRole('region',{name:'Tables and columns',exact:true}).getByRole('table').first()).toContainText('Saline');
    await query(f,'SELECT product, quantity FROM clinic_supplies');
    if((await getState()).lesson.tonic)break;
    await f.locator('#enc .q-foot').getByRole('button',{name:'Continue',exact:true}).click();
    await openLessonBench();
  }
  await expect(f.locator('#enc')).toContainText('A Healing Draught');
  const done=await getState();
  expect(done.mats).toEqual(stock.mats);
  expect(done.tonics).toBe(stock.tonics+1);
  expect(await f.evaluate(()=>ProfessionInventory.view(__bw.S,__bw.A.world,'alchemy').rows
    .filter(row=>row.ref.store==='tonics').map(row=>row.count))).toEqual([done.tonics]);
  expect(done.eq).toEqual(before.eq);
  expect(done.lesson).toMatchObject({cat:true,oats:true,fishing:true,water:{row:2,care:1},tonic:true});
  await screenshot(page,info,'first-healing-draught');
  expect(errors).toEqual([]);
});

test('wild forage uses exterior ground in all towns and repairs old saved plants',async({page},info)=>{
  test.setTimeout(245000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:90000});
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  const first=await f.evaluate(()=>{
    const {world,forageInTown}=Scene.debug();
    const audit=Scene.ecologyLayoutAudit();
    const land=OutdoorEcology.entries.filter(row=>row.category!=='fish');
    const first=world.ents.filter(e=>['farmplant','node'].includes(e.kind));
    return {towns:Scene.towns().slice(1).map(at=>forageInTown(...at)), found:land.length, additions:land.filter(row=>row.use==='Vision').map(row=>row.id).sort(),
      missing:land.filter(row=>!audit.species[row.id].length).map(row=>row.id),
      islands:['c:fungus','i:fungus','r:plant'].map(key=>audit.patches[key]),
      outside:first.filter(e=>e.kind==='farmplant').length,
      inside:first.filter(e=>forageInTown(e.x,e.y)).map(e=>e.name)};
  });
  expect(first).toMatchObject({towns:Array(8).fill(true),found:64,additions:['fungus-dragons-eye','fungus-dreamveil','fungus-ghostcap','fungus-starspore'],missing:[],inside:[]});
  expect(first.outside).toBeGreaterThan(0);
  for(const island of first.islands)expect(island).toHaveLength(2);
  for(let r=2;r<=8;r++){
    await f.evaluate(r=>{Scene.load(Scene.towns()[r],r);Scene.farmRefresh();},r);
    const regional=await f.evaluate(r=>{
      const {world,forageInTown}=Scene.debug();
      return world.ents.filter(e=>e.kind==='farmplant'&&e.r===r).map(e=>forageInTown(e.x,e.y));
    },r);
    expect(regional.length).toBeGreaterThan(0);
    expect(regional).not.toContain(true);
  }
  const fixture=await f.evaluate(()=>{
    Scene.load(Geography.fromTownSurvey(1,310,931),1);Scene.farmRefresh();
    const {S,A}=__bw, farm=A.worlds[A.world].farm;
    const old=Geography.fromTownSurvey(1,316,929), live='ecology:h:fungus:0', empty='ecology:h:fungus:1';
    const keeper='ecology:h:plant:0', competing='ecology:h:plant:1';
    const neighbor=farm.patches[keeper].pos;
    farm.time=Farm.day-40000;
    const life=Farm.nextId(farm), deadline=Farm.day+20000;
    farm.patches[live]={id:'fungus-oyster',pos:old,life};
    farm.patches[empty]={pos:Geography.fromTownSurvey(1,318,930),at:deadline};
    farm.patches[competing]={...farm.patches[competing],pos:neighbor};
    const cell={space:'world',region:1,x:312,y:912,count:1};
    S.fieldJournal={v:1,historical:{},leaves:{},sources:{['seen:farm:'+live]:life},
      pages:{'plants:fungus.oyster':{total:1,reports:[],cells:{'world:1:312:912':cell}}}};
    farm.books.plants=true;
    const c={actor:S,worldId:A.world,farm,kitId:'field',inventory:ProfessionInventory};
    if(!FieldKits.grant(c,FarmField.tools.hoe))throw Error('Missing starter Field Satchel');
    const historical={status:'confirmed',total:1,historical:0,reports:[],cells:[{...cell,space:'earlier-map'}]};
    if(!__bw.save())throw Error('Failed to write the v10 fixture');
    if(!localStorage.getItem('brasswake.acct.v10'))throw Error('Missing v10 device save');
    return {old,live,empty,keeper,competing,neighbor,life,deadline,historical};
  });
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').first().click();
  await expect(page.locator('#title')).toBeHidden({timeout:120000});
  await page.waitForFunction(()=>Scene.pos()&&!Scene.debug().map.pending,undefined,{timeout:120000});
  const restored=await page.evaluate(({old,live,empty,keeper,competing})=>{
    Scene.farmRefresh();
    const {S,A}=__bw, farm=A.worlds[A.world].farm, {forageInTown}=Scene.debug();
    return {live:farm.patches[live], empty:farm.patches[empty], keeper:farm.patches[keeper].pos,
      competitor:farm.patches[competing].pos, historical:FieldJournal.page(S,'plants','fungus-oyster'),
      town:[live,empty,keeper,competing].map(key=>forageInTown(...farm.patches[key].pos)),
      stale:!!Scene.find(e=>e.farmKey===live&&e.x===old[0]&&e.y===old[1])};
  },fixture);
  expect(restored).toMatchObject({live:{life:fixture.life,id:'fungus-oyster'},empty:{at:fixture.deadline},
    keeper:fixture.neighbor, historical:fixture.historical,town:Array(4).fill(false),stale:false});
  expect(restored.competitor).not.toEqual(fixture.neighbor);
  const regrowth=await page.evaluate(({empty,deadline})=>{
    const farm=__bw.A.worlds[__bw.A.world].farm;
    Farm.advance(farm,Farm.day-farm.time);Scene.farmRefresh();
    const acrossDay=!!Scene.find(e=>e.farmKey===empty);
    Farm.advance(farm,deadline-farm.time);
    // Choose a regrowth roll for this deadline witness. A rare dormant roll
    // legitimately keeps the patch empty for another six active minutes.
    const random=Math.random;
    try{
      Math.random=()=>.5;
      Scene.farmRefresh();
    }finally{Math.random=random;}
    const patch=Scene.find(e=>e.farmKey===empty);
    return {acrossDay,site:patch?.pos,town:patch&&Scene.debug().forageInTown(...patch.pos)};
  },fixture);
  expect(regrowth).toEqual({acrossDay:false,site:restored.empty.pos,town:false});
  await page.locator('#nav').getByRole('button',{name:'Bag',exact:true}).click();
  const bag=registeredPage(page,'bag.items');
  const kit=registeredPage(page,'bag.kit');
  const guide=registeredPage(page,'bag.guides');
  const entry=registeredPage(page,'bag.guide.entry');
  const map=registeredPage(page,'bag.guide.map');
  await registeredAction(bag,'bag.openKit','field').click();
  await registeredAction(kit,'bag.readGuide','plants').click();
  await registeredAction(guide,'guide.open','fungus.oyster').click();
  await expect(entry.getByRole('heading',{name:'Oyster',exact:true})).toBeVisible();
  await expect(entry.locator('.menu-ui-details')).toContainText('Discovered · 1');
  const openMap=registeredAction(entry,'guide.map','fungus.oyster');
  await openMap.click();
  await expect(map.locator('.field-chart')).toBeVisible();
  await expect(map.locator('.field-pin')).toHaveCount(0);
  await map.getByRole('button',{name:'Back',exact:true}).click();
  await expect(openMap).toBeFocused();
  const earlierMap=entry.locator('summary').filter({hasText:/^Earlier map sightings$/});
  await expect(earlierMap).toBeVisible();
  expect((await earlierMap.boundingBox()).height).toBeGreaterThanOrEqual(44);
  // A native disclosure accepts keyboard activation on mobile WebKit.
  if(info.project.use.browserName==='webkit')await earlierMap.press('Enter');
  else if(info.project.use.hasTouch)await earlierMap.tap();
  else await earlierMap.click();
  await expect(entry.getByRole('img',{name:'Earlier world map'})).toBeVisible();
  const historicalSighting=entry.locator('.field-map .field-heat');
  await expect(historicalSighting).toHaveText('1');
  await historicalSighting.scrollIntoViewIfNeeded();
  await expect(historicalSighting).toBeInViewport();
  await screenshot(page,info,'older-field-guide-heat');
  await closeRegisteredPage(entry);
  const material=await page.evaluate(()=>{
    const e=Scene.find(e=>e.kind==='node'&&e.r===1);
    if(!e)throw Error('No surface material node in Tallyport countryside');
    const {world}=Scene.debug();
    Scene.kill(e);
    const task=world.respawn.find(task=>task.node&&task.terr===e.terr);
    const seconds=task.t;
    task.t=0;
    return {seconds,territory:[e.terr.x,e.terr.y]};
  });
  expect(material.seconds).toBe(240);
  await expect.poll(()=>page.evaluate(([x,y])=>{
    const e=Scene.find(e=>e.kind==='node'&&!e.dying&&e.terr.x===x&&e.terr.y===y);
    return e?Scene.debug().forageInTown(e.x,e.y):null;
  },material.territory)).toBe(false);
});

test('a fresh arrival can gather Reid’s wild oats before the first guided fight',async({page},info)=>{
  test.setTimeout(360000);
  const errors=observeErrors(page);
  const {chooseCreationAppearance}=require('./creation-helper');
  const {fullArrival}=require('./intro-helper');
  const {person,completeMonasteryLesson,acceptOptionalGuide}=require('./first-day-helper');
  const stats={fixture:false,steps:0,queries:0,fullSurfaceJourney:true};
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,'Harbour Reader','warrior');
  await sessionAction(page,'begin').click();
  await fullArrival(page,info,screenshot,{name:'Harbour Reader',visibleOnly:true});
  await expect.poll(()=>page.evaluate(()=>__bw.S.gd)).toBe(3);
  await speech(page);
  await person(page,'dojo',stats);
  await person(page,'odalys',stats);
  await completeMonasteryLesson(page);
  await person(page,'odalys',stats);
  await speech(page,'[data-a=sparreplay]');
  const spar=page.locator('#fight.lesson-spar');
  const button=name=>spar.getByRole('button',{name,exact:true});
  for(let turn=0;turn<3;turn++){
    await button('Attack').click();
    await button('Write').click();
    for(let chunk=0;chunk<3;chunk++)await button('Next SQL step').click();
    await button('Run').click();
    await button('Watch strike').click();
    if(turn<2)await button('Next turn').click();
  }
  await button('Done').click();
  await acceptOptionalGuide(page,stats);
  if(!await registeredSpeech(page).isVisible())await visit(page,'guide',stats);
  const expectedStep=await page.evaluate(()=>__bw.S.gd);
  expect(expectedStep).toBe(4);
  const speaker=registeredSpeech(page).getByRole('heading');
  await expect(speaker).toBeVisible();
  if(!(await speaker.textContent()).includes('Tamsin'))await speech(page);
  await expect(speaker).toContainText('Tamsin');
  await speech(page,'[data-a=firstdayadvance][data-step=hunt]');
  expect(await page.evaluate(()=>__bw.S.firstDay.directions)).toBe(true);
  expect(await page.evaluate(()=>!!Scene.inHall())).toBe(false);

  const hud=page.locator('#tracked-task');
  async function track(id, action){
    await page.getByRole('button',{name:'Journal',exact:true}).click();
    await page.getByRole('button',{name:'View tasks',exact:true}).click();
    const tasks=registeredPage(page,'journal.active');
    const row=tasks.locator('[data-menu-row=' + JSON.stringify(id) + ']');
    await expect(row).toHaveCount(1);
    if(!await row.isVisible()){
      const group=await row.getAttribute('data-menu-disclosure-group');
      expect(group).toBeTruthy();
      const summary=tasks.locator('details.menu-ui-row-disclosure > summary').filter({hasText:group+' · '});
      await expect(summary).toBeVisible();
      await summary.click();
      await expect(summary.locator('..')).toHaveJSProperty('open',true);
    }
    const inspect=registeredAction(tasks,'journal.inspect',id);
    await expect(inspect).toBeVisible();
    await inspect.click();
    const detail=registeredPage(page,'journal.detail');
    await registeredAction(detail,'journal.track',id).click();
    await expect(detail).toBeHidden();
    await closeRegisteredPage(registeredPage(page,'journal'));
    await expect(hud).toHaveAttribute('aria-label',action);
    expect(await page.evaluate(()=>__bw.S.trackedTask)).toBe(id);
  }
  const gullsAction='Current task. Defeat three Harbor Gulls · 0/3';
  const oatsAction='Current task. Forage for wild oats';
  const oatsReply='[data-a=reidlesson][data-id=oats]';
  const close=registeredSpeech(page).getByRole('button',{name:'Close',exact:true});
  stats.onConversation=async()=>{
    const approach='[data-a=firstdayadvance][data-step=approach]';
    if(await registeredSpeech(page).getByRole('heading',{name:'Tamsin'}).count() &&
       await page.evaluate(()=>__bw.S.firstDay.approachOffered && !__bw.S.firstDay.approach))await speech(page,approach);
  };

  await visit(page,'reidactor',stats);
  await speech(page,oatsReply);
  await close.click();
  await track('lesson.oats',oatsAction);
  const patch=await page.evaluate(()=>Scene.taskDestination({kind:'farmplant',farmKey:'1:reid-oats',region:1}));
  expect(patch).toBeTruthy();
  expect(await page.evaluate(()=>__bw.HOST.guide())).toBeTruthy();

  if(info.project.use.hasTouch)await hud.tap();
  else{await hud.focus();await hud.press('Enter');}
  const trackedRow=registeredAction(registeredPage(page,'journal.active'),'journal.inspect','lesson.oats');
  await expect(trackedRow).toBeVisible();
  await expect(trackedRow).toBeFocused();
  await trackedRow.click();
  const trackedDetail=registeredPage(page,'journal.detail');
  await registeredAction(trackedDetail,'journal.untrack','lesson.oats').click();
  await expect(registeredAction(trackedDetail,'journal.track','lesson.oats')).toBeVisible();
  await closeRegisteredPage(trackedDetail);
  await expect(hud).toBeHidden();
  expect(await page.evaluate(()=>({id:__bw.S.trackedTask,route:__bw.HOST.guide(),lesson:ReidLessons.state(__bw.S).active})))
    .toEqual({id:false,route:null,lesson:'oats'});

  await visit(page,'reidactor',stats);
  const discussion=registeredSpeech(page).and(page.getByRole('region',{name:'Reid Wagner',exact:true}));
  const pause=discussion.getByRole('button',{name:'Pause this lesson',exact:true});
  const next=discussion.getByRole('button',{name:'Continue',exact:true});
  await advanceDialogueUntil(discussion,pause,next,control=>control.click(),12);
  await expect(pause).toBeVisible();
  await pause.click();
  expect(await page.evaluate(()=>ReidLessons.state(__bw.S).active)).toBeNull();
  await close.click();
  await track('first-day',gullsAction);
  // Different destinations may initially share a routing waypoint.
  const gullTarget=await page.evaluate(()=>Scene.taskDestination({kind:'creature',species:'b102',region:1}));
  expect(gullTarget).toBeTruthy();
  expect(gullTarget).not.toEqual(patch);

  await visit(page,'reidactor',stats);
  await speech(page,oatsReply);
  expect(await page.evaluate(()=>ReidLessons.state(__bw.S).active)).toBe('oats');
  await close.click();
  await track('lesson.oats',oatsAction);
  await expect.poll(()=>page.evaluate(()=>Scene.ents().filter(e=>e.farmEntity).map(e=>e.crop))).toEqual(['oats']);
  const oats=await page.evaluate(()=>{
    const plant=Scene.find(e=>e.farmKey===FarmField.lessonOatsKey);
    if(!plant)throw Error('Missing Reid’s live Oats patch');
    return {pos:plant.pos,gate:Geography.fromTownSurvey(1,349,909)};
  });
  // Leave neutral wildlife alone on this pre-combat lesson route.
  await contactOats(page,info,oats.pos,oats.gate,stats,{avoidRouteCombat:true});
  await expect(page.locator('#enc #sql')).toBeVisible();
  const sql=await page.evaluate(()=>__bw.Q.task.sql);
  expect(sql).toMatch(/^SELECT [\w, ]+ FROM farm_records$/);
  if(info.project.use.hasTouch){
    const originalViewport=page.viewportSize();
    const activity=registeredPage(page,'field.harvest');
    const field=activity.locator('#enc');
    const editor=field.locator('#sql'), details=field.locator('.query-instructions');
    const run=field.getByRole('button',{name:'Run',exact:true});
    await page.setViewportSize({width:844,height:390});
    const hideKeys=field.getByRole('button',{name:'Hide keys',exact:true});
    if(await hideKeys.isVisible()) await hideKeys.tap();
    try {
      const viewport=()=>page.evaluate(()=>[visualViewport.width,visualViewport.height,visualViewport.offsetTop,visualViewport.scale]);
      const beforeTap=await viewport();
      await editor.tap();
      await expect(editor).toBeFocused();
      await expect(editor).toHaveAttribute('inputmode','none');
      await expect(page.locator('#app')).not.toHaveClass(/native-keyboard/);
      await expect(field.locator('.combat-query-keys')).toBeHidden();
      await expect.poll(viewport).toEqual(beforeTap);
      await editor.fill(sql);
      await editor.evaluate(el=>el.setSelectionRange(8,13));
      await expect(details).toHaveAttribute('open','');
      const toggle=details.locator(':scope > summary');
      const close=activity.getByRole('button',{name:'Close',exact:true});
      await expect(close).toHaveCount(1);
      await expect(field.locator('.q-head .q-x:visible')).toHaveCount(0);
      const controls=[toggle,close,editor,
        ...['Commands','Tables','Help'].map(name=>field.getByRole('button',{name,exact:true})),run];
      const visibleHeight=locator=>locator.evaluate(el=>{
        const r=el.getBoundingClientRect(),v=visualViewport;
        let top=Math.max(r.top,v.offsetTop), bottom=Math.min(r.bottom,v.offsetTop+v.height);
        for(let parent=el.parentElement;parent;parent=parent.parentElement){
          if(getComputedStyle(parent).overflowY==='visible')continue;
          const clip=parent.getBoundingClientRect();
          top=Math.max(top,clip.top);bottom=Math.min(bottom,clip.bottom);
        }
        return Math.max(0,Math.round(bottom-top));
      });
      const heights=await Promise.all(controls.map(visibleHeight));
      expect(Math.min(...heights),'Instructions, Close, editor, Commands, Tables, Help and Run: '+heights).toBeGreaterThanOrEqual(24);
      await toggle.tap();
      await expect(details).not.toHaveAttribute('open','');
      await toggle.tap();
      await expect(details).toHaveAttribute('open','');
      const requirements=details.locator('.needs');
      await expect(requirements).toContainText('rows in any order');
      await requirements.scrollIntoViewIfNeeded();
      expect(await visibleHeight(requirements)).toBeGreaterThanOrEqual(12);
      await expect(editor).toBeFocused();
      expect(await editor.evaluate(el=>[el.value,el.selectionStart,el.selectionEnd])).toEqual([sql,8,13]);
      await screenshot(page,info,'oats-query-844x390');
      await run.tap();
    } finally {
      await page.setViewportSize(originalViewport);
    }
  }else await query(page,sql);
  await expect(page.locator('#enc')).toContainText('seed');
  const harvested=await page.evaluate(()=>({gd:__bw.S.gd,stage:__bw.S.firstDay.stage,
    gulls:__bw.S.firstDay.gulls,kills:__bw.S.stats.kills,oats:ReidLessons.state(__bw.S).gathered}));
  expect(harvested).toMatchObject({gd:expectedStep,stage:'hunt',gulls:0,kills:0});
  expect(harvested.oats).toBeGreaterThan(0);
  await screenshot(page,info,'oats-during-the-guided-day');
  await page.locator('#enc [data-a=qleave]').last().click();
  await track('first-day',gullsAction);
  await screenshot(page,info,'return-to-the-gull-task');
  await info.attach('off-order-oats-receipts',{body:JSON.stringify(harvested),contentType:'application/json'});
  expect(errors).toEqual([]);
});
