const {sessionAction,returnToCharacters}=require('./session-ui');
const {cargoReply,prepareOpeningDojo,waitForSavedCharacter}=require('./intro-helper');
const {chooseCreationAppearance}=require('./creation-helper');
const {test,expect}=require('@playwright/test');
require('./learning');
require('./learning-boundaries');
require('./first-day-migration');
const {screenshot,observeErrors}=require('./flow');
const {registeredPage,registeredAction,selectRegisteredSection,closeRegisteredPage}=require('./menu-helpers');
const {registeredSpeech,equipStarterPole,holdFishingWater,speech,clickWorld,learnMovement,person,query,visit,beginnerFight,roadFarewell,beginnerAnswer,readFirstSql,advanceToPassage,expectSparringOrders,watchOdalysStrike}=require('./first-day-helper');
test('first-day · road farewell completes across actual-distance phases before its inner waypoint',async({page},info)=>{
  test.setTimeout(90000);
  const errors=observeErrors(page),evidence=[];
  await page.goto('/__visual?scene=tallyport');await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const ring=await f.evaluate(()=>{
    for(const e of Scene.ents())if(e.wander){e.wander=0;e.tx=null;e.fx=e.x;e.fy=e.y;}
    // This is a legacy road step, seeded after the visual fixture skipped the new route.
    delete __bw.S.firstDay;
    __bw.S.name='New Reader';
    return Scene.spots().boss1;
  });
  await f.locator('.movement-joystick').evaluate(node=>{
    node.__roadPointers=0;node.addEventListener('pointerdown',e=>{if(e.isTrusted)node.__roadPointers++;});
  });
  for(const phase of [0,.25,.6,.8,.99]){
    const hints=await f.evaluate(({ring,phase})=>{
      __bw.ACT.closesheet();__bw.S.gd=14;__bw.S.tut=2;__bw.S.region=1;
      Scene.hop(ring[0],ring[1]+7);Scene.debug().P.footDistance=phase;
      return __bw.S.hints;
    },{ring,phase});
    await roadFarewell(f,{fixture:false,steps:0,queries:0});
    await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(15);
    await expect(registeredSpeech(f)).toBeVisible();
    // Reveal both passages on the capture pass while checking the same
    // farewell trigger and state at every movement phase.
    await advanceToPassage(f,'the stadium');
    if(phase===.8){
      await advanceToPassage(f,'Marigold');
      await expect(registeredSpeech(f).getByRole('button',{name:'Will I see you again?',exact:true})).toBeVisible();
    }
    const state=await f.evaluate(()=>{
      const p=Scene.debug().P;return{gd:__bw.S.gd,tut:__bw.S.tut,hints:__bw.S.hints,at:Scene.pos(),distance:p.wd,phase:p.footDistance};
    });
    expect(state.tut).toBe(3);expect(state.hints).toBe(hints+1);
    expect(Math.hypot(state.at[0]-ring[0],state.at[1]-ring[1])).toBeLessThan(6);
    expect(state.distance).toBeGreaterThan(1);
    evidence.push({initialPhase:phase,...state});
    if(phase===.8)await screenshot(page,info,'farewell-after-fractional-distance-tick');
    await registeredSpeech(f).getByRole('button',{name:'Close',exact:true}).click();
  }
  expect(await f.locator('.movement-joystick').evaluate(node=>node.__roadPointers)).toBeGreaterThanOrEqual(5);
  await info.attach('road-distance-phase-evidence',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
  expect(errors).toEqual([]);
});

test('supplies explain full health, consume once, and restore the actual amount',async({page},info)=>{
  const errors=observeErrors(page);await page.goto('/__visual?scene=bag');await expect(page.locator('body')).toHaveAttribute('data-ready','bag',{timeout:45000});const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const coach=f.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  const bag=registeredPage(f,'bag.items');
  const item=registeredPage(f,'bag.item');
  if(await bag.isVisible())await closeRegisteredPage(bag);
  await f.evaluate(()=>{__bw.S.food.loaf=2;__bw.S.tonics=2;__bw.render();});
  const openBag=()=>f.locator('#nav').getByRole('button',{name:'Bag',exact:true}).click();
  await openBag();
  const loaf=bag.getByRole('button',{name:/bread.*quantity 2/i});
  await expect(loaf).toBeVisible();
  const quantity=loaf.locator('.menu-inventory-count');
  await expect(quantity).toHaveText('2');
  const contrast=await quantity.evaluate(el=>{
    const lum=c=>{const v=c.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};
    const style=getComputedStyle(el),bg=lum(style.backgroundColor),fg=lum(style.color);
    return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  await screenshot(page,info,'readable-supply-list');
  const eat=item.getByRole('button',{name:'Eat',exact:true});
  await loaf.click();
  await expect(item).toContainText(/health is full/i);
  await expect(eat).toBeDisabled();
  await screenshot(page,info,'bread-full-health-explanation');
  await closeRegisteredPage(item);
  await expect(loaf).toBeFocused();
  await expect(loaf).toHaveAttribute('data-bag-inspected','');
  await closeRegisteredPage(bag);
  const hp=await f.evaluate(()=>{__bw.S.hp-=5;return __bw.S.hp;});
  await openBag();
  await loaf.click();
  await eat.click();
  await expect.poll(()=>f.evaluate(()=>({hp:__bw.S.hp,n:__bw.S.food.loaf}))).toEqual({hp:hp+5,n:1});
  if(await item.isVisible())await item.getByRole('button',{name:'Back',exact:true}).click();
  if(!await bag.isVisible())await openBag();
  const before=await f.evaluate(()=>{__bw.S.hp-=35;return __bw.S.hp;});
  await bag.getByRole('button',{name:/healing draught.*quantity 2/i}).click();
  await registeredAction(item,'bag.itemAction',JSON.stringify(['supply.consume',{id:'tonic'}])).click();
  await expect.poll(()=>f.evaluate(()=>({hp:__bw.S.hp,n:__bw.S.tonics}))).toEqual({hp:before+30,n:1});
  expect(errors).toEqual([]);
});

test('guided fishing keeps every cast within taught SQL and leaves results uninterrupted',async({page},info)=>{
  // A short prompt can also occur inside a longer request. Check every possible draw
  // independently of the visible-only answers used during the journey.
  for(const task of require('../../src/learning').pool(0)){
    expect(beginnerAnswer(task.ask),task.ask).toBe(task.sql);
    expect(beginnerAnswer(task.ask+' Return: '+task.ret),task.ask).toBe(task.sql);
  }
  const errors=observeErrors(page);await page.goto('/__visual?scene=tallyport');await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  // Prepared edge state tests all cast choices separately from the earned guided days above.
  await f.evaluate(()=>{__bw.ACT.closesheet();delete __bw.S.firstDay;__bw.S.gd=11;__bw.S.tut=2;const p=Scene.spots().pierfish;Scene.guideOff();Scene.load([p[0],p[1]-1],1);__bw.render();});
  const coach=f.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  await expect(registeredSpeech(f)).toBeVisible();
  await speech(f);
  expect(await f.evaluate(()=>ProfessionInventory.view(__bw.S,__bw.A.world,'fishing').tier)).toBe(1);
  await equipStarterPole(f);
  await closeRegisteredPage(registeredPage(f,'bag.items'));
  const water=registeredPage(f,'fishing.water');
  const practice=registeredPage(f,'fishing.practice');
  const cast=registeredPage(f,'fishing.practice.query');
  const fishingControl=f.getByRole('group',{name:/^Fishing water\./});
  const pier=await f.evaluate(()=>{
    const site=Scene.find(entity=>entity.fid==='f1-pier');
    if(!site?.castAt)throw Error('The guided pier has no casting stance');
    Scene.hop(...site.castAt);
    return {x:site.x,y:site.y,stance:site.castAt};
  });
  // The keyboard group may still reflect the previous frame while the hop fades in.
  await expect.poll(()=>f.evaluate(({x,y,stance})=>{
    if(!Scene.debug().viewSettled||Scene.traveling()||!Scene.pos().every((tile,index)=>tile===stance[index]))return null;
    const target=Scene.fishingInspectableAt(x,y);
    return target&&Scene.fishingPracticeNear(target)?.fid;
  },pier)).toBe('f1-pier');
  await expect(fishingControl).toBeVisible();
  await fishingControl.focus();
  await expect(fishingControl).toBeFocused();
  await fishingControl.press('i');
  await expect(water.getByRole('button',{name:'Tackle Box',exact:true})).toBeVisible();
  await closeRegisteredPage(water);

  // Keyboard inspection can select a live harbor patch. Target the named pier for practice.
  await expect.poll(()=>f.evaluate(({x,y})=>{
    const target=Scene.fishingInspectableAt(x,y);
    return target&&Scene.fishingPracticeNear(target)?.fid;
  },pier)).toBe('f1-pier');
  for(let i=0;i<3;i++){
    await expect(fishingControl).toBeVisible();
    await holdFishingWater(f,pier);
    await water.getByRole('button',{name:'SQL practice and salvage',exact:true}).click();
    await expect(practice).not.toContainText('Try a harder query');
    const choices=practice.locator('button[data-menu-action="fishing.practiceCast"]:visible');
    await expect(choices).toHaveCount(3);
    const targets=await choices.evaluateAll(buttons=>buttons.map(button=>button.dataset.menuTarget));
    expect(new Set(targets).size).toBe(3);
    await choices.nth(i).click();
    const circle=cast.locator('.combat-query-ability');
    await expect(circle).toBeVisible();
    await expect(circle).toContainText('First Circle');
    const question=cast.locator('.combat-query-instructions > p');
    await expect(question).toBeVisible();
    const sql=beginnerAnswer((await question.innerText()).split('\n')[0]);
    if(i<2){await closeRegisteredPage(cast);continue;}
    await cast.getByRole('textbox',{name:'SQL query',exact:true}).fill(sql);
    await cast.locator('button[data-menu-action="fishing.submitPractice"]:visible').click();
    await expect(cast).toContainText('A clean cast');
    await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(12);
    await f.waitForTimeout(600);
    await expect(registeredSpeech(f)).toBeHidden();
    await screenshot(page,info,'guided-deep-cast-results');
    const leaveWater = cast.getByRole('button', {name:'Leave the water', exact:true});
    const leaveClick = await leaveWater.evaluateHandle(button => {
      const witness = {trusted: false};
      button.addEventListener('click', event => { witness.trusted = event.isTrusted; }, {once:true});
      return witness;
    });
    await leaveWater.click({noWaitAfter:true});
    expect(await leaveClick.evaluate(witness => witness.trusted)).toBe(true);
    await leaveClick.dispose();
    await expect(cast).toBeHidden();
    const tamsin = registeredSpeech(f);
    await expect(tamsin.getByRole('heading', {name:'Tamsin', exact:true})).toBeVisible();
    await expect(tamsin.getByRole('button', {name:'Conversation text', exact:true})).toHaveText(
      /^[“"]These are the Bilge Vaults\. A young man from town named Corin Hale died down there not long ago\. He was Tallyport’s champion\. We’re only going as far as the entrance today\.[”"]$/
    );
    expect(await f.evaluate(() => __bw.S.gd)).toBe(12);
  }
  expect(errors).toEqual([]);
});

async function openOdalysDialogue(page) {
  const talk=page.getByRole('button',{name:'Talk to Odalys',exact:true});
  const dialogue=registeredSpeech(page);
  const odalys=dialogue.getByRole('heading',{name:'Odalys Brine',exact:true});
  await expect.poll(async()=>await talk.isVisible()||await odalys.isVisible()).toBe(true);
  if(await talk.isVisible())await talk.click();
  await expect(odalys).toBeVisible();
}

test('unfinished safe practice survives dojo reentry and slot reload without losing Tamsin',async({page},info)=>{
  test.setTimeout(120000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);await page.goto('/__visual?scene=tallyport');await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  await prepareOpeningDojo(f,true);
  await f.evaluate(()=>Scene.enterHall(1));
  expect(await f.evaluate(()=>!!Scene.find(e=>e.kind==='odalys'))).toBe(true);
  await f.locator('body').press('ArrowUp',{delay:80});
  expect(await f.evaluate(()=>({hall:Scene.inHall(),sameView:Scene.debug().map===Scene.debug().world}))).toEqual({hall:1,sameView:true});
  await f.evaluate(()=>Scene.hop(...Scene.spots().dojo1));
  await f.evaluate(()=>Scene.enterHall(1));
  await f.evaluate(()=>{__bw.S.pages={};});
  await person(f,'odalys',{fixture:false,steps:0,queries:0});
  await expect(f.locator('#sql')).toHaveCount(0);
  await openOdalysDialogue(f);
  await speech(f,'[data-a=intropractice]');
  await f.locator('[data-a=practicepage]').click();
  await readFirstSql(f);
  await expect(f.locator('#sql')).toHaveValue('');
  await screenshot(page,info,'odalys-first-typed-query');
  await query(f,'SELEC order_id FROM orders');
  await expect(f.locator('#q-out')).toContainText('That query didn’t run');
  const explanation=f.locator('#q-out .sql-explain');
  await explanation.locator('summary').first().click();
  await expect(explanation.locator('p').first()).toBeInViewport();
  await screenshot(page,info,'dummy-try-again');
  await f.locator('#sql').fill('SELECT');
  await expect(f.locator('#q-out')).toBeEmpty();
  await query(f,'SELECT order_total FROM orders');
  await expect(f.locator('#q-out')).toContainText('Not yet');
  await f.locator('#enc [data-a=qleave]').click();
  await f.evaluate(()=>__bw.save());
  await speech(f);
  await returnToCharacters(f);
  await sessionAction(f,'play').first().click();
  await waitForSavedCharacter(f);
  await f.evaluate(()=>{if(!Scene.inHall())Scene.enterHall(1);});
  await person(f,'odalys',{fixture:false,steps:0,queries:0});
  await openOdalysDialogue(f);
  await speech(f,'[data-a=intropractice]');
  await expect(f.locator('#sql')).toHaveValue('SELECT order_total FROM orders');
  await require('./first-day-helper').finishFirstSql(f);await expect(f.locator('#enc')).toContainText('Your first ability');
  // A queued RAF can carry a timestamp just before resume's performance.now().
  // Force that ordering once while the practice swing is paused.
  await f.evaluate(()=>{const raf=window.requestAnimationFrame;window.requestAnimationFrame=cb=>{window.requestAnimationFrame=raf;return raf.call(window,t=>cb(t-1000));};});
  await f.locator('[data-a=qleave]').last().click();await f.waitForTimeout(80);await f.evaluate(()=>Scene.hop(...Scene.spots().dojo1));
  await f.evaluate(()=>__bw.save());
  const tamsin=registeredSpeech(f);
  await expect(tamsin.getByRole('heading',{name:'Tamsin',exact:true})).toBeVisible();
  await speech(f,'[data-a=firstdayadvance][data-step=hunt]');
  await expect.poll(()=>f.evaluate(()=>!!__bw.S.firstDay?.directions)).toBe(true);
  await speech(f);
  await returnToCharacters(f);
  await sessionAction(f,'new').first().click();await chooseCreationAppearance(f,'Supporting',"warrior");await sessionAction(f,'begin').click();
  await waitForSavedCharacter(f);
  await expect(registeredPage(f,'start.world')).toBeHidden();
  expect(await f.evaluate(()=>!!Scene.guideEnt())).toBe(false);
  await returnToCharacters(f);
  await sessionAction(f,'play').first().click();
  await waitForSavedCharacter(f);
  await expect(registeredPage(f,'start.world')).toBeHidden();
  expect(await f.evaluate(()=>!!Scene.guideEnt())).toBe(true);expect(await f.evaluate(()=>!!__bw.S.seen['intro.practice'])).toBe(true);
  expect(errors).toEqual([]);
});

test('repeat lesson rewards stay unpaid and gold result matches the credited bonus',async({page},info)=>{
  const errors=observeErrors(page);await page.goto('/__visual?scene=tallyport');await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const before=await f.evaluate(()=>{__bw.ACT.closesheet();__bw.S.inv.push({id:'reward-ring',name:'Test ring',slot:'ring',rarity:'rare',tier:1,stats:{gold:20}});__bw.S.eq.ring='reward-ring';delete __bw.S.done.c103;delete __bw.A.paid.c103;__bw.START.contract({id:'c103'});return __bw.S.gold;});
  if(await f.locator('[data-a=qturn]').isVisible())await f.locator('[data-a=qturn]').click();
  await query(f,'SELECT id, trials FROM safety_drills ORDER BY trials DESC, id ASC');
  await expect(f.locator('#enc .reward-gold')).toContainText('+36 gold');expect(await f.evaluate(()=>__bw.S.gold)-before).toBe(36);await screenshot(page,info,'contract-gold-bonus');
  await f.locator('[data-a=qleave]').last().click();await f.evaluate(()=>__bw.START.contract({id:'c103'}));await query(f,'SELECT id, trials FROM safety_drills ORDER BY trials DESC, id ASC');await expect(f.locator('#enc .reward-gold')).toHaveCount(0);expect(await f.evaluate(()=>__bw.S.gold)-before).toBe(36);
  expect(errors).toEqual([]);
});

test('deck demonstration preserves progress and waits for acknowledgment',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const before=await f.evaluate(()=>{__bw.ACT.closesheet();delete __bw.S.seen['intro.cargo'];__bw.openCargoLesson(()=>window.cargoAcknowledged=true);return __bw.S.stats.q;});
  const cargo=registeredPage(f,'dialogue.story');
  await expect(cargo.getByRole('heading',{name:'Tamsin',exact:true})).toBeVisible();
  await cargoReply(f,'I can’t do it. Why do I feel so weak?');
  await cargoReply(f,'Watch Tamsin');
  await expect(f.locator('#enc #sql')).toHaveAttribute('readonly','');
  await expect(f.locator('#enc #sql')).toHaveValue('SELECT order_id\nFROM orders');
  await f.locator('#enc #kb [data-fn=run]').click();
  await expect(f.locator('#enc')).toBeHidden();
  await expect(cargo).toContainText('The rope pulls tight');
  expect(await f.evaluate(()=>__bw.S.seen['intro.cargo'])).toBeUndefined();
  expect(await f.evaluate(()=>__bw.S.stats.q)).toBe(before);
  await screenshot(page,info,'deck-rope-holds');
  const close=cargo.getByRole('button',{name:'Close',exact:true});
  await expect(close).toBeInViewport({ratio:1});
  await close.click();
  await expect(cargo).toBeHidden();
  expect(await f.evaluate(()=>window.cargoAcknowledged)).toBeUndefined();
  await f.evaluate(()=>__bw.openCargoLesson(()=>window.cargoAcknowledged=true));
  await expect(f.locator('#enc')).toBeHidden();
  await expect(cargo).toContainText('The rope pulls tight');
  for(const label of ['What was that?','That language. I didn’t understand any of it.','I’ve never seen it before in my life.','Back to the deck']){
    await cargoReply(f,label);
  }
  expect(await f.evaluate(()=>[__bw.S.seen['intro.cargo'],window.cargoAcknowledged])).toEqual([1,true]);
  expect(errors).toEqual([]);
});

for(const layout of ['landscape','portrait','desktop']) test('dojo lesson shows the live editor, pauses, replays and skips · '+layout,async({page},info)=>{
  test.skip(layout==='desktop' ? info.project.name!=='desktop-chromium' : !info.project.name.startsWith('phone-'));
  test.setTimeout(210000);
  const errors=observeErrors(page);
  if(layout==='portrait')await page.setViewportSize({width:390,height:720});
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const before=await prepareOpeningDojo(f,false);
  const stats={steps:0,fixture:false};
  await person(f,'dojo',stats);
  await person(f,'odalys',stats);
  await speech(f,'[data-a=odx][data-n="1"]');
  await watchOdalysStrike(f, async()=>{
    await f.waitForFunction(()=>Scene.find(e=>e.kind==='dummy'&&e.i===9)?.ok==='dj_dummy2');
    await screenshot(page,info,layout+'-odalys-strike');
  });
  await speech(f,'[data-a=odx][data-n="2"]');
  const spar=f.locator('#fight.lesson-spar'),button=name=>spar.getByRole('button',{name,exact:true});
  const visibleStep=async name=>{
    await expect(button(name)).toBeInViewport({ratio:1});
    const narration=spar.locator('.f-result > p').last();
    await expect(narration).toBeVisible();
    // Fractional line-box rounding can crop empty space around fully visible text.
    const textVisible=await narration.evaluate(paragraph=>{
      const range=document.createRange();
      range.selectNodeContents(paragraph);
      const lines=Array.from(range.getClientRects());
      const clips=[paragraph.parentElement.getBoundingClientRect(),
        paragraph.closest('#fight').getBoundingClientRect(),
        {left:0,top:0,right:innerWidth,bottom:innerHeight}];
      return lines.length>0&&lines.every(line=>clips.every(clip=>
        line.left>=clip.left&&line.top>=clip.top&&line.right<=clip.right&&line.bottom<=clip.bottom));
    });
    expect(textVisible,await narration.textContent()).toBe(true);
    expect(await spar.evaluate(panel=>panel.scrollHeight-panel.clientHeight)).toBeLessThanOrEqual(1);
  };
  async function advanceVisibleStep(name, capture, inspect) {
    // Inspection and screenshot I/O can outlast a playing demo step.
    await button('Pause').click();
    await visibleStep(name);
    if(inspect)await inspect();
    if(capture)await screenshot(page,info,capture);
    await button('Resume').click();
    await button(name).click();
  }
  const attack = button('Attack');
  await expect(attack).toHaveCSS('width','56px');
  await expect(attack).toHaveCSS('height','56px');
  await expect(attack).toHaveCSS('outline-width','2px');
  await button('Pause').click();
  await expect(attack).toBeDisabled();
  await expect(attack).toHaveCSS('height','56px');
  if(layout==='landscape')await screenshot(page,info,'landscape-square-attack');
  await button('Resume').click();
  for(const [i,columns] of ['order_id','order_id, order_date','*'].entries()){
    await button('Attack').click();await expectSparringOrders(spar);
    await advanceVisibleStep('Write',i===0&&layout+'-spar-inspecting-openings');
    for(let chunk=0;chunk<3;chunk++){
      await advanceVisibleStep('Next SQL step',i===2&&chunk===2&&layout+'-spar-writing-star');
    }
    const sql = 'SELECT '+columns+' FROM orders';
    await advanceVisibleStep('Run',null,async()=>{
      const editor = spar.locator('#sql');
      const highlight = spar.locator('.combat-query-highlight');
      await expect(editor).toBeVisible();
      await expect(editor).toBeInViewport({ratio:1});
      await expect(editor).toHaveValue(sql);
      await expect(editor).toHaveAttribute('readonly', '');
      await expect(highlight).toBeVisible();
      await expect(highlight).toBeInViewport({ratio:1});
      await expect(highlight).toHaveText(sql);
    });
    await advanceVisibleStep('Watch strike',i===2&&layout+'-spar-query-result',async()=>{
      const example = spar.locator('.spar-sql-example');
      await expect(example).toBeVisible();
      await expect(example).toBeInViewport({ratio:1});
      await expect(example).toHaveText(sql);
      const headings=columns==='*'?['order_id','customer_id','order_total','order_date']:columns.split(', ');
      await expect(spar.locator('th')).toHaveText(headings);
    });
    if(i===0)await f.waitForFunction(()=>Scene.ents().some(e=>e.kind==='student'&&e.react?.until>performance.now()));
    if(i<2)await button('Pause').click();
    await expect(spar.locator('.f-result')).toContainText('strikes');
    await expect(spar.locator('.spar-sql-example')).toHaveText('SELECT '+columns+' FROM orders');
    if(i===0)await screenshot(page,info,layout+'-spar-contact');
    if(i<2){
      await button('Resume').click();
      await button('Next turn').click();
    }
  }
  await button('Replay').click();
  await expect(button('Attack')).toBeVisible();
  await expect(spar).toHaveAttribute('data-spar-phase','inspect');
  await button('Skip').click();
  const dummy = f.locator('#enc');
  await expect(dummy).toContainText('Training dummy');
  const starterAction = await f.evaluate(()=>__bw.S.path==='mage'?'Spark':'Attack');
  const dummyAttack = dummy.locator('.combat-action').and(dummy.getByRole('button',{name:starterAction,exact:true}));
  await expect(dummyAttack).toBeInViewport({ratio:1});
  await expect(dummyAttack).toHaveCSS('width','56px');
  await expect(dummyAttack).toHaveCSS('height','56px');
  expect(await f.evaluate(()=>({hp:__bw.S.hp,gold:__bw.S.gold}))).toEqual({hp:before.hp,gold:before.gold+25});
  expect(errors).toEqual([]);
});

for(const layout of ['landscape','portrait','desktop']) test('cargo guidance keeps each control clear · '+layout,async({page},info)=>{
  test.skip(layout==='desktop' ? info.project.name!=='desktop-chromium' : info.project.name!=='phone-chromium');
  test.setTimeout(150000);
  if(layout==='portrait')await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,'Nora Vale','warrior');
  await sessionAction(page,'begin').click();
  await expect(page.locator('#onboard')).toBeVisible({timeout:45000});
  await page.evaluate(()=>{
    // Revisit the older guided controls after the current ship conversation.
    const s=__bw.S;
    s.prologue={...Prologue.fresh(),phase:'cargo',named:true,tools:['map','bag','hero','ledger']};
    Object.assign(s.pilgrimage.campaign.completed,{'M-01':true,'M-02':true,'M-03':true,'M-04':true});
    if(!__bw.save())throw Error('Could not prepare the legacy cargo controls');
    __bw.render();
  });
  const open=()=>page.getByRole('button',{name:'Help with the rope',exact:true}).click();
  const next=label=>cargoReply(page,label);
  const cargo=registeredPage(page,'dialogue.story');
  const close=cargo.getByRole('button',{name:'Close',exact:true});
  await open();
  await expect(cargo.getByRole('heading',{name:'Tamsin',exact:true})).toBeVisible();
  await expect(cargo.locator('.menu-ui-summary')).toContainText('rope slides right back off the cleat');
  const portrait=cargo.locator('.menu-ui-portrait img[src="art/p/named/tamsin.webp"]');
  await expect(portrait).toBeInViewport({ratio:1});
  await expect.poll(()=>portrait.evaluate(image=>({width:image.getBoundingClientRect().width,loaded:image.naturalWidth>0})))
    .toEqual({width:layout==='landscape'?46:56,loaded:true});
  await expect(close).toBeInViewport({ratio:1});
  await screenshot(page,info,layout+'-deck-attempt');
  await next('I can’t do it. Why do I feel so weak?');
  await page.evaluate(()=>{
    window.deckObservations=[];
    new MutationObserver(()=>{
      const cue=document.querySelector('#cargo-next'), sql=document.querySelector('#enc #sql');
      const target=document.querySelector('#enc [data-cargo-focus]');
      const last=window.deckObservations.at(-1);
      if(cue&&sql&&target&&last?.cue!==cue.textContent)window.deckObservations.push({
        cue:cue.textContent, sql:sql.value, control:target.dataset.ins||target.dataset.fn
      });
    }).observe(document.querySelector('#enc'),{subtree:true,childList:true});
  });
  await next('Watch Tamsin');
  const query=page.locator('#enc #sql'), run=page.locator('#enc #kb [data-fn=run]');
  await expect(query).toHaveAttribute('readonly','');
  await expect(run).toBeDisabled();
  await expect(query).toHaveValue('SELECT order_id\nFROM orders');
  await expect(run).toBeEnabled();
  const controls=await page.evaluate(()=>window.deckObservations.map(step=>step.control));
  expect(controls).toEqual(['SELECT','order_id','ret','FROM','orders','run']);
  expect(await page.evaluate(()=>window.deckObservations[2].sql)).toBe('SELECT order_id\n');
  await expect(run).toBeInViewport({ratio:1});
  await expect(page.locator('#cargo-next')).toHaveText('There! Now tap Run.');
  await expect(run).toHaveAttribute('data-cargo-focus','');
  expect(await run.evaluate(el=>[getComputedStyle(el).animationName,getComputedStyle(el).outlineStyle])).toEqual(['none','solid']);
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await run.evaluate(el=>[getComputedStyle(el).animationName,getComputedStyle(el).outlineStyle])).toEqual(['none','solid']);
  await screenshot(page,info,layout+'-deck-editor');
  await run.click();
  await expect(page.locator('#enc')).toBeHidden();
  await expect(cargo).toContainText('The rope pulls tight');
  await expect(close).toBeInViewport({ratio:1});
  await close.click();
  await expect(cargo).toBeHidden();
  await expect(page.locator('#onboard')).toBeVisible();
  await page.reload();
  await sessionAction(page,'play').first().click();
  await expect(page.locator('#onboard')).toBeVisible();
  await open();
  await expect(page.locator('#enc')).toBeHidden();
  await expect(cargo).toContainText('The rope pulls tight');
  await next('What was that?');
  await next('That language. I didn’t understand any of it.');
  await expect(cargo).toContainText('That was SQL.');
  await next('I’ve never seen it before in my life.');
  await screenshot(page,info,layout+'-deck-introduction');
  await next('Back to the deck');
  await expect(page.locator('#onboard')).toHaveAttribute('data-phase','arrival');
  await expect(page.locator('#onboard')).toBeVisible();
  expect(errors).toEqual([]);
});

test('guided return sells the old weapon and requires three short dojo wins',async({page},info)=>{
  test.setTimeout(300000);
  const errors=observeErrors(page),stats={fixture:false,steps:0,queries:0};
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const gear=await f.evaluate(()=>{
    __bw.ACT.closesheet();delete __bw.S.firstDay;__bw.S.gd=7;__bw.S.tut=2;
    delete __bw.S.seen.trade;
    __bw.S.techniques={v:1,legacyMigrated:true,learned:{},equipped:[null,null,null,null],dojo:{},supply:'bandage'};
    const old=__bw.makeItem('common',1,'weapon','swords'),current=__bw.makeItem('uncommon',1,'weapon','swords');
    __bw.S.inv.push(old,current);__bw.S.eq.weapon=current.id;return {old:old.id,soldName:old.name,current:current.id};
  });
  await visit(f,'stallkeep',stats,{r:1});
  await expect(f.locator('#coach')).toBeHidden();
  const shop=registeredPage(f,'shop.stallkeeper');
  await selectRegisteredSection(shop,'sell','section');
  await expect(registeredAction(shop,'toggle',gear.current)).toHaveCount(0);
  const spare=registeredAction(shop,'toggle',gear.old);
  await spare.click();
  await expect(spare).toHaveAttribute('aria-pressed','true');
  const quote=shop.locator('.menu-ui-dock-amount .menu-ui-amount-value');
  await expect(quote).toHaveText(/\d/);
  const payout=Number((await quote.innerText()).replace(/[^0-9]/g,''));
  expect(payout).toBeGreaterThan(0);
  await screenshot(page,info,'guided-sale-price');
  await registeredAction(shop,'review-sale').click();
  const beforeSale=await f.evaluate(()=>__bw.S.gold);
  await registeredAction(registeredPage(f,'market.sale-review'),'confirm-sale').click();
  await expect(shop.getByRole('status')).toHaveText('Sold '+gear.soldName+' for '+payout+' gold.');
  expect(await f.evaluate(()=>__bw.S.gold)).toBe(beforeSale+payout);
  await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(8);
  expect(await f.evaluate(({old,current})=>[__bw.S.inv.some(it=>it.id===old),__bw.S.eq.weapon===current],gear)).toEqual([false,true]);
  await screenshot(page,info,'guided-sale-receipt');
  await closeRegisteredPage(shop);
  const tamsin=registeredSpeech(f).getByRole('heading',{name:'Tamsin',exact:true});
  if(!await tamsin.isVisible())await visit(f,'guide',stats);
  await expect(tamsin).toBeVisible();
  await advanceToPassage(f,'Odalys said');
  await speech(f);
  await person(f,'dojo',stats);
  await person(f,'odalys',stats);
  await openOdalysDialogue(f);
  await speech(f,'[data-a=learnpractice]');
  await query(f,'SELECT order_total FROM orders');
  await expect(f.locator('#enc')).toContainText('Odalys 1');
  await f.locator('#enc [data-a=learnnext]').click();
  await expect(f.locator('#enc .ask')).toHaveText('Show every receipt number in orders.');
  const answers=['SELECT order_id FROM orders','SELECT order_id, order_date FROM orders','SELECT order_id, order_total FROM orders ORDER BY order_total DESC'];
  const prompts=['Show every receipt number in orders.','Show receipt numbers followed by purchase dates.','Show receipt numbers and totals, largest purchase first.'];
  for(const [i,sql] of answers.entries()){
    if(i===2){
      const demo=f.locator('#enc .lesson-demo');
      await expect(demo.locator('table.res').last().locator('tbody tr').first()).toContainText('104');
      await demo.getByRole('button',{name:'Newest first'}).click();
      await expect(demo.locator('table.res').last().locator('tbody tr').first()).toContainText('102');
      await f.locator('#enc [data-a=qturn]').click();
    }
    await expect(f.locator('#enc .ask')).toHaveText(prompts[i]);
    await expect(f.locator('#kb [data-fn=run]')).toBeInViewport({ratio:1});
    if(i===2){
      const example=f.locator('#enc [data-lesson-example]');
      await expect(example).toBeInViewport({ratio:1});
      await expect(example.locator('b')).toHaveText('Example');
      await expect(example.locator('code')).toHaveText('SELECT order_id, order_date FROM orders ORDER BY order_date DESC');
      await screenshot(page,info,'guided-first-sort-example');
    }
    await query(f,sql);
    expect(await f.evaluate(()=>__bw.Q.practiceScore)).toEqual([i+1,1]);
    if(i<2){
      expect(await f.evaluate(()=>Object.keys(__bw.S.techniques.learned))).toEqual([]);
      await f.locator('#enc [data-a=learnnext]').click();
    }
  }
  await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(9);
  expect(await f.evaluate(()=>Object.keys(__bw.S.techniques.learned))).toEqual(expect.arrayContaining(['swords.cross-cut','fencing.stop-thrust','archery.true-shot','magery.frost-dart']));
  expect(await f.evaluate(()=>Object.values((__bw.A.learning||{}).ready||{}).some(Boolean))).toBe(false);
  await f.getByRole('button',{name:'Continue with Tamsin'}).click();
  await f.evaluate(()=>__bw.ACT.learnpractice({r:1}));
  expect(await f.evaluate(()=>({kind:__bw.Q?.kind,guided:!!__bw.Q?.guidedTechnique}))).toEqual({kind:'learning',guided:false});
  expect(errors).toEqual([]);
});

test('guided starter guardian stays within the taught SELECT forms',async({page},info)=>{
  test.setTimeout(210000);
  const errors=observeErrors(page),stats={fixture:true,steps:0,queries:0};
  const {crossDoor,liveFight}=require('./dungeon-helper');
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  await f.evaluate(()=>{
    __bw.ACT.closesheet();delete __bw.S.firstDay;__bw.S.gd=12;__bw.S.tut=2;
    __bw.S.knownEntrances={...__bw.S.knownEntrances,1:true};
    __bw.save();
  });
  await expect(registeredSpeech(f).getByRole('heading')).toContainText('Tamsin');
  await speech(f);
  await crossDoor(f,1,stats);
  stats.fixture=false;
  await visit(f,'guard',stats,{tutorial:true});
  const prompts=[];
  await liveFight(f,stats,ask=>{
    const sql=beginnerAnswer(ask);
    expect(sql).toMatch(/^SELECT (?:[a-z_]+|\*) FROM [a-z_]+$/i);
    prompts.push({ask,sql});
    return sql;
  },40);
  expect(prompts.length).toBeGreaterThan(0);
  await info.attach('guardian-queries',{body:JSON.stringify(prompts,null,2),contentType:'application/json'});
  await visit(f,'chest',stats,{tutorial:true});
  await expect(registeredPage(f,'dungeon.reward')).toContainText('Starter chest');
  expect(errors).toEqual([]);
});
