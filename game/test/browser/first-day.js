const {cargoReply,prepareOpeningDojo}=require('./intro-helper');
const {chooseCreationAppearance}=require('./creation-helper');
const {test,expect}=require('@playwright/test');
require('./learning');
require('./learning-boundaries');
require('./first-day-migration');
const {screenshot,observeErrors}=require('./flow');
const {openPierFishing,equipStarterPole,speech,clickWorld,learnMovement,person,query,visit,beginnerFight,roadFarewell,beginnerAnswer,readFirstSql,advanceToPassage}=require('./first-day-helper');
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
    await expect(f.locator('#say')).toBeVisible();
    // Reveal both passages on the capture pass while checking the same
    // farewell trigger and state at every movement phase.
    await advanceToPassage(f,'Varrick Stone');
    if(phase===.8){
      await advanceToPassage(f,'Marigold');
      await expect(f.locator('#say #say-opts')).toContainText('Will I see you again?');
    }
    const state=await f.evaluate(()=>{
      const p=Scene.debug().P;return{gd:__bw.S.gd,tut:__bw.S.tut,hints:__bw.S.hints,at:Scene.pos(),distance:p.wd,phase:p.footDistance};
    });
    expect(state.tut).toBe(3);expect(state.hints).toBe(hints+1);
    expect(Math.hypot(state.at[0]-ring[0],state.at[1]-ring[1])).toBeLessThan(6);
    expect(state.distance).toBeGreaterThan(1);
    evidence.push({initialPhase:phase,...state});
    if(phase===.8)await screenshot(page,info,'farewell-after-fractional-distance-tick');
    await f.getByRole('button',{name:'Close conversation'}).click();
  }
  expect(await f.locator('.movement-joystick').evaluate(node=>node.__roadPointers)).toBeGreaterThanOrEqual(5);
  await info.attach('road-distance-phase-evidence',{body:JSON.stringify(evidence,null,2),contentType:'application/json'});
  expect(errors).toEqual([]);
});

test('supplies explain full health, consume once, and restore the actual amount',async({page},info)=>{
  const errors=observeErrors(page);await page.goto('/__visual?scene=bag');await expect(page.locator('body')).toHaveAttribute('data-ready','bag',{timeout:45000});const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const coach=f.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  await f.evaluate(()=>{__bw.S.food.loaf=2;__bw.S.tonics=2;__bw.render();});
  const loaf=f.locator('#view [data-a=supply][data-k=loaf]');
  await expect(loaf).toHaveAccessibleName(/, 2$/);
  const contrast=await loaf.locator('.ico b').evaluate(el=>{
    const lum=c=>{const v=c.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};
    const style=getComputedStyle(el),bg=lum(style.backgroundColor),fg=lum(style.color);
    return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  await screenshot(page,info,'readable-supply-list');
  await f.locator('[data-a=supply][data-k=loaf]').click();await expect(f.locator('#sheet')).toContainText('Health is full');await expect(f.locator('#sheet [data-a=eat]')).toBeDisabled();await screenshot(page,info,'bread-full-health-explanation');
  await f.locator('.sheet-x').click();const hp=await f.evaluate(()=>{__bw.S.hp-=5;return __bw.S.hp;});
  await f.locator('[data-a=supply][data-k=loaf]').click();await f.locator('#sheet [data-a=eat]').click();expect(await f.evaluate(()=>({hp:__bw.S.hp,n:__bw.S.food.loaf}))).toEqual({hp:hp+5,n:1});
  const before=await f.evaluate(()=>{__bw.S.hp-=35;return __bw.S.hp;});await f.locator('[data-a=supply][data-k=tonic]').click();await f.locator('#sheet [data-a=tonic]').click();expect(await f.evaluate(()=>({hp:__bw.S.hp,n:__bw.S.tonics}))).toEqual({hp:before+30,n:1});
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
  await expect(f.locator('#say')).toBeVisible();
  await speech(f);
  expect(await f.evaluate(()=>ProfessionInventory.view(__bw.S,__bw.A.world,'fishing').tier)).toBe(1);
  await equipStarterPole(f);
  await f.locator('#view').getByRole('button',{name:'Close',exact:true}).click();
  for(let i=0;i<3;i++){
    await openPierFishing(f);
    await expect(f.locator('#sheet')).not.toContainText('Try a harder query');
    const cast=f.locator(`[data-a=cast][data-i="${i}"]`);
    await cast.click();
    await expect(f.locator('#enc')).toContainText('First Circle question');const sql=beginnerAnswer(await f.locator('.fi-ask > p:not(.cap2)').innerText());
    if(i<2){await f.locator('[data-a=fileave]').last().click();continue;}
    await query(f,sql);await expect(f.locator('#enc')).toContainText('A clean cast');await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(12);await f.waitForTimeout(600);
    await expect(f.locator('#say')).toBeHidden();await screenshot(page,info,'guided-deep-cast-results');await f.locator('[data-a=fileave]').last().click();
  }
  expect(errors).toEqual([]);
});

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
  await f.evaluate(()=>{__bw.S.pages={};__bw.HOST.interact(Scene.find(e=>e.kind==='odalys'));});
  await expect(f.locator('#sql')).toHaveCount(0);
  await expect(f.locator('#say .say-name')).toContainText('Odalys Brine');
  await speech(f,'#say [data-a=intropractice]');
  await f.locator('[data-a=practicepage]').click();
  await readFirstSql(f);
  await expect(f.locator('#sql')).toHaveValue('');
  await screenshot(page,info,'odalys-first-typed-query');
  await query(f,'SELEC order_id FROM orders');
  await expect(f.locator('#q-out')).toContainText('That query didn’t run');
  await query(f,'SELECT order_total FROM orders');
  await expect(f.locator('#q-out')).toContainText('Not yet');
  await f.locator('#enc [data-a=qleave]').click();
  await f.evaluate(()=>{__bw.save();__bw.ACT.reset();});
  await f.locator('[data-a=playslot][data-i="0"]').click();
  await f.evaluate(()=>{if(!Scene.inHall())Scene.enterHall(1);__bw.HOST.interact(Scene.find(e=>e.kind==='odalys'));});
  await expect(f.locator('#say .say-name')).toContainText('Odalys Brine');
  await speech(f,'#say [data-a=intropractice]');
  await expect(f.locator('#sql')).toHaveValue('SELECT order_total FROM orders');
  await query(f,'SELECT order_id FROM orders');await expect(f.locator('#enc')).toContainText('Your first ability');
  // A queued RAF can carry a timestamp just before resume's performance.now().
  // Force that ordering once while the practice swing is paused.
  await f.evaluate(()=>{const raf=window.requestAnimationFrame;window.requestAnimationFrame=cb=>{window.requestAnimationFrame=raf;return raf.call(window,t=>cb(t-1000));};});
  await f.locator('[data-a=qleave]').last().click();await f.waitForTimeout(80);await f.evaluate(()=>Scene.hop(...Scene.spots().dojo1));
  await f.evaluate(()=>{__bw.save();__bw.ACT.reset();});
  await f.locator('[data-a=newslot]').first().click();await chooseCreationAppearance(f,'Supporting',"warrior");await f.locator('[data-a=begin]').click();
  await expect(f.locator('#title')).toBeHidden();
  expect(await f.evaluate(()=>!!Scene.guideEnt())).toBe(false);await f.evaluate(()=>__bw.ACT.reset());await f.locator('[data-a=playslot][data-i="0"]').click();
  await expect(f.locator('#title')).toBeHidden();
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
  await cargoReply(f,'I can’t do it. Why do I feel so weak?');
  await cargoReply(f,'Watch Tamsin');
  await expect(f.locator('#enc #sql')).toHaveAttribute('readonly','');
  await expect(f.locator('#enc #sql')).toHaveValue('SELECT order_id\nFROM orders');
  await f.locator('#enc #kb [data-fn=run]').click();
  await expect(f.locator('#enc')).toBeHidden();
  await expect(f.locator('#say')).toContainText('The rope pulls tight');
  expect(await f.evaluate(()=>__bw.S.seen['intro.cargo'])).toBeUndefined();
  expect(await f.evaluate(()=>__bw.S.stats.q)).toBe(before);
  await screenshot(page,info,'deck-rope-holds');
  await f.getByRole('button',{name:'Close conversation'}).click();
  await f.evaluate(()=>__bw.openCargoLesson(()=>window.cargoAcknowledged=true));
  await expect(f.locator('#enc')).toBeHidden();
  await expect(f.locator('#say')).toContainText('The rope pulls tight');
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
  await f.waitForFunction(()=>Scene.find(e=>e.kind==='dummy'&&e.i===9)?.ok==='dj_dummy2');
  await screenshot(page,info,layout+'-odalys-strike');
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
  async function advanceVisibleStep(name, capture) {
    // Inspection and screenshot I/O can outlast a playing demo step.
    await button('Pause').click();
    await visibleStep(name);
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
    await button('Attack').click();await expect(spar.locator('[data-schema-table=orders]')).toBeVisible();
    await advanceVisibleStep('Write',i===0&&layout+'-spar-inspecting-openings');
    for(let chunk=0;chunk<3;chunk++){
      await advanceVisibleStep('Next SQL step',i===2&&chunk===2&&layout+'-spar-writing-star');
    }
    await expect(spar.locator('#sql')).toHaveValue('SELECT '+columns+' FROM orders');
    await advanceVisibleStep('Run');
    const headings=columns==='*'?['order_id','customer_id','order_total','order_date']:columns.split(', ');
    await expect(spar.locator('th')).toHaveText(headings);
    await advanceVisibleStep('Watch strike',i===2&&layout+'-spar-query-result');
    if(i===0)await f.waitForFunction(()=>Scene.ents().some(e=>e.kind==='student'&&e.react?.until>performance.now()));
    if(i<2)await button('Pause').click();
    await expect(spar.locator('.f-result')).toContainText('strikes');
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
  await expect(f.locator('#enc')).toContainText('Training dummy');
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
  await page.locator('[data-a=newslot]').first().click();
  await chooseCreationAppearance(page,'Nora Vale','warrior');
  await page.locator('[data-a=begin]').click();
  await expect(page.locator('#onboard')).toBeVisible({timeout:45000});
  await page.evaluate(()=>{__bw.S.prologue={...Prologue.fresh(),phase:'cargo',named:true};__bw.save();__bw.render();});
  const open=()=>page.getByRole('button',{name:'Help with the rope',exact:true}).click();
  const next=label=>cargoReply(page,label);
  await open();
  await expect(page.locator('#say')).toContainText('rope slides right back off the cleat');
  const portrait=page.locator('#say .say-port');
  await expect(portrait).toBeVisible();
  await expect.poll(()=>portrait.evaluate(image=>({width:image.getBoundingClientRect().width,loaded:image.naturalWidth>0})))
    .toEqual({width:layout==='landscape'?46:56,loaded:true});
  await expect(page.getByRole('button',{name:'Close conversation'})).toBeInViewport({ratio:1});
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
  await expect(page.locator('#say')).toContainText('The rope pulls tight');
  await page.getByRole('button',{name:'Close conversation'}).click();
  await expect(page.locator('#onboard')).toBeVisible();
  await page.reload();
  await page.locator('[data-a=playslot]').first().click();
  await expect(page.locator('#onboard')).toBeVisible();
  await open();
  await expect(page.locator('#enc')).toBeHidden();
  await expect(page.locator('#say')).toContainText('The rope pulls tight');
  await next('What was that?');
  await next('That language. I didn’t understand any of it.');
  await expect(page.locator('#say')).toContainText('That was SQL.');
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
    __bw.S.inv.push(old,current);__bw.S.eq.weapon=current.id;return {old:old.id,current:current.id};
  });
  await visit(f,'stallkeep',stats,{r:1});
  await expect(f.locator('#coach')).toBeHidden();
  const saleTab=f.locator('#sheet').getByRole('button',{name:'Sell',exact:true});
  await saleTab.click();
  await expect(saleTab).toHaveAttribute('aria-pressed','true');
  await expect(f.locator('#sheet [data-a=sellpick][data-id="'+gear.current+'"]')).toHaveCount(0);
  await screenshot(page,info,'guided-sale-price');
  await f.locator('#sheet [data-a=sellpick][data-id="'+gear.old+'"]').click();
  await expect(f.locator('#sheet')).toContainText('Review this sale');
  await f.locator('#sheet [data-a=sellconfirm]').click();
  await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(8);
  expect(await f.evaluate(({old,current})=>[__bw.S.inv.some(it=>it.id===old),__bw.S.eq.weapon===current],gear)).toEqual([false,true]);
  await speech(f);await person(f,'dojo',stats);await person(f,'odalys',stats);
  await speech(f,'#say [data-a=learnpractice]');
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
  await expect(f.locator('#say:not([hidden]) .say-name')).toContainText('Tamsin');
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
  await expect(f.locator('#sheet')).toContainText('Starter chest');
  expect(errors).toEqual([]);
});
