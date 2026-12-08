const {chooseCreationAppearance}=require('./creation-helper');
const {test,expect}=require('@playwright/test');
require('./learning');
require('./learning-boundaries');
const {screenshot,observeErrors}=require('./flow');
const {prepareFishingRod,speech,clickWorld,learnMovement,person,query,visit,beginnerFight,roadFarewell,finishGuidedDay,beginnerAnswer}=require('./first-day-helper');
test('first-day · road farewell completes across actual-distance phases before its inner waypoint',async({page},info)=>{
  const errors=observeErrors(page),evidence=[];
  await page.goto('/__visual?scene=tallyport');await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const ring=await f.evaluate(()=>{
    for(const e of Scene.ents())if(e.wander){e.wander=0;e.tx=null;e.fx=e.x;e.fy=e.y;}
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
    // Reveal the line using the same tap offered to players. Waiting for its
    // typewriter five times consumed the movement test's unchanged deadline.
    await f.locator('#say-text').click();
    await expect(f.locator('#say-text')).toContainText('New Reader.');
    await expect(f.locator('#say-text')).toContainText('Marigold');
    const state=await f.evaluate(()=>{
      const p=Scene.debug().P;return{gd:__bw.S.gd,tut:__bw.S.tut,hints:__bw.S.hints,at:Scene.pos(),distance:p.wd,phase:p.footDistance};
    });
    expect(state.tut).toBe(3);expect(state.hints).toBe(hints+1);
    expect(Math.hypot(state.at[0]-ring[0],state.at[1]-ring[1])).toBeLessThan(6);
    expect(state.distance).toBeGreaterThan(1);
    evidence.push({initialPhase:phase,...state});
    if(phase===.8)await screenshot(page,info,'farewell-after-fractional-distance-tick');
    await speech(f);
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
  const errors=observeErrors(page);await page.goto('/__visual?scene=tallyport');await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  // Prepared edge state tests all cast choices separately from the earned guided days above.
  await f.evaluate(()=>{__bw.ACT.closesheet();__bw.S.gd=11;__bw.S.tut=2;const p=Scene.spots().pierfish;Scene.guideOff();Scene.load([p[0],p[1]-1],1);__bw.render();});
  const coach=f.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  for(let i=0;i<3;i++){
    await f.evaluate(()=>{
      const e=Scene.find(e=>e.kind==='fish'&&e.fid==='f1-pier');
      const {map}=Scene.debug();
      for(const [x,y] of [[e.x+1,e.y],[e.x-1,e.y],[e.x,e.y+1],[e.x,e.y-1]]){
        const i=y*map.w+x;
        if(map.t[i]===4||map.solid[i]||map.occ.has(i))continue;
        Scene.hop(x,y);
        if(Scene.farmReach(e))break;
      }
      __bw.HOST.interact(e);
    });if(await coach.isVisible())await coach.click();
    await expect(f.locator('#sheet')).not.toContainText('Try a harder query');await prepareFishingRod(f);await f.locator(`[data-a=cast][data-i="${i}"]`).click();
    await expect(f.locator('#enc')).toContainText('First Circle question');const sql=beginnerAnswer(await f.locator('.fi-ask > p:not(.cap2)').innerText());
    if(i<2){await f.locator('[data-a=fileave]').last().click();continue;}
    await query(f,sql);await expect(f.locator('#enc')).toContainText('A clean cast');await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(12);await f.waitForTimeout(600);
    await expect(f.locator('#say')).toBeHidden();await screenshot(page,info,'guided-deep-cast-results');await f.locator('[data-a=fileave]').last().click();
  }
  expect(errors).toEqual([]);
});

test('unfinished safe practice survives dojo reentry and slot reload without losing Tamsin',async({page})=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);await page.goto('/__visual?scene=tallyport');await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  await f.evaluate(()=>{__bw.ACT.closesheet();__bw.S.pos=Scene.pos().slice();__bw.S.gd=3;__bw.S.tut=1;__bw.S.seen['intro.assembled']=1;__bw.S.met['1.0']=1;__bw.save();__bw.render();});
  await f.evaluate(()=>Scene.enterHall(1));
  expect(await f.evaluate(()=>!!Scene.find(e=>e.kind==='odalys'))).toBe(true);
  await f.locator('body').press('ArrowUp',{delay:80});
  expect(await f.evaluate(()=>({hall:Scene.inHall(),sameView:Scene.debug().map===Scene.debug().world}))).toEqual({hall:1,sameView:true});
  await f.evaluate(()=>Scene.hop(...Scene.spots().dojo1));
  await f.evaluate(()=>Scene.enterHall(1));
  await f.evaluate(()=>{__bw.S.pages={};__bw.HOST.interact(Scene.find(e=>e.kind==='odalys'));});
  await expect(f.locator('#sql')).toHaveCount(0);
  await f.locator('[data-a=practicepage]').click();
  await f.getByRole('button',{name:'Write',exact:true}).click();
  await query(f,'SELECT unit_price FROM items');
  await expect(f.locator('#q-out')).toContainText('Not yet');
  await f.locator('#enc [data-a=qleave]').click();
  await f.evaluate(()=>{__bw.save();__bw.ACT.reset();});
  await f.locator('[data-a=playslot][data-i="0"]').click();
  await f.evaluate(()=>{if(!Scene.inHall())Scene.enterHall(1);__bw.HOST.interact(Scene.find(e=>e.kind==='odalys'));});
  await expect(f.locator('#sql')).toHaveValue('SELECT unit_price FROM items');
  await query(f,'SELECT name FROM items');await expect(f.locator('#enc')).toContainText('Your first ability');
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
  await query(f,'SELECT name, unit_price FROM items ORDER BY unit_price DESC');
  await expect(f.locator('#enc .reward-gold')).toContainText('+36 gold');expect(await f.evaluate(()=>__bw.S.gold)-before).toBe(36);await screenshot(page,info,'contract-gold-bonus');
  await f.locator('[data-a=qleave]').last().click();await f.evaluate(()=>__bw.START.contract({id:'c103'}));await query(f,'SELECT name, unit_price FROM items ORDER BY unit_price DESC');await expect(f.locator('#enc .reward-gold')).toHaveCount(0);expect(await f.evaluate(()=>__bw.S.gold)-before).toBe(36);
  expect(errors).toEqual([]);
});

for(const choice of ['stay','gohome']) test('the recovered history leads to the '+choice+' ending with a consistent rescue date',async({page},info)=>{
  const errors=observeErrors(page);await page.goto('/__visual?scene=tallyport');await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  // Prepared story state verifies the actual query and ending delivery, not an expedition.
  await f.evaluate(()=>{__bw.ACT.closesheet();__bw.S.letter=1;__bw.S.archive=1;__bw.S.tabs={0:1,1:1,2:1,3:1,4:1,5:1,6:1,7:1,8:1};__bw.S.jr[8]=1;__bw.S.boss={1:1,2:1,3:1,4:1,5:1,6:1,7:1,8:1};__bw.ACT.truth({id:'t12'});});
  await query(f,"SELECT x.name, MIN(l.seen_on) AS door FROM (SELECT name, found_on FROM strangers UNION ALL SELECT old_name, old_date FROM erasures WHERE table_name = 'strangers') x JOIN lights l ON l.sea = 'Brass Sea' AND l.seen_on > x.found_on GROUP BY x.name, x.found_on ORDER BY x.found_on");
  await expect(f.locator('#enc')).toContainText('That is the Truth');await f.locator('[data-a=trclose]').last().click();
  await expect(f.locator('.tt-story')).toContainText('2026-07-24');await expect(f.locator('.tt-story')).toContainText('forty days');await screenshot(page,info,'light-after-rescue');
  await f.locator('[data-a=sbeat]').click();await f.locator(`[data-a=${choice}]`).click();await expect(f.locator('.tt-story')).toContainText(choice==='stay'?'staying':'shore of your homeland');expect(await f.evaluate(()=>__bw.S.ending)).toBe(choice==='stay'?'stay':'home');await screenshot(page,info,'ending-'+choice);
  while(await f.locator('[data-a=sbeat]').isVisible())await f.locator('[data-a=sbeat]').click();
  await expect(f.locator('#title')).toBeHidden();
  await expect(f.locator('#stage')).toBeVisible();
  await expect(f.getByRole('group',{name:'Movement joystick'})).toHaveAttribute('aria-disabled','false');
  // A new action follows the story transition, rather than its protected
  // synthetic click. The existing touch-redraw guard lasts 450 milliseconds.
  await f.waitForTimeout(500);
  const journal=f.locator('[data-a=journal]');
  if(info.project.use.hasTouch)await journal.tap();else await journal.click();
  await expect(f.locator('#sheet')).toBeVisible();
  await expect(f.locator('#sheet')).toContainText('The reopened archive');
  await f.locator('#sheet summary').filter({hasText:'Ilva’s story'}).click();
  await f.getByRole('heading',{name:'The reopened archive',exact:true}).scrollIntoViewIfNeeded();
  await screenshot(page,info,'journal-'+choice);expect(errors).toEqual([]);
});

test('cargo lesson runs a real query and waits for acknowledgment',async({page},info)=>{
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  await f.evaluate(()=>{__bw.ACT.closesheet();delete __bw.S.seen['intro.cargo'];__bw.openCargoLesson(()=>window.cargoAcknowledged=true);});
  await expect(f.locator('#enc .manifest')).toContainText('Healing Draught');
  await f.getByRole('button',{name:'Write the query'}).click();
  await query(f,'SELECT name FROM manifest');
  await expect(f.locator('#q-out')).toContainText('Edit the query');
  await f.getByRole('button',{name:'Details',exact:true}).click();
  await expect(f.locator('#sheet')).toContainText('Bread');
  await f.locator('#sheet .sheet-x').click();
  await query(f,'SELECT destination FROM manifest');
  await expect(f.locator('#enc .res')).toContainText('Galley');
  expect(await f.evaluate(()=>__bw.S.seen['intro.cargo'])).toBeUndefined();
  await screenshot(page,info,'cargo-query-result');
  await f.locator('#enc [data-a=qleave]').click();
  await f.evaluate(()=>__bw.openCargoLesson(()=>window.cargoAcknowledged=true));
  await expect(f.locator('#enc .res')).toContainText('Galley');
  await f.getByRole('button',{name:'Give Tamsin the result'}).click();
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
  const before=await f.evaluate(()=>{
    __bw.ACT.closesheet();__bw.S.gd=3;__bw.S.tut=0;
    delete __bw.S.met['1.0'];delete __bw.S.seen['intro.practice'];delete __bw.S.seen['intro.spar'];
    return {hp:__bw.S.hp,gold:__bw.S.gold};
  });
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
  for(const [i,columns] of ['opening','opening, guard','*'].entries()){
    await button('Attack').click();await expect(spar.locator('[data-schema-table=openings]')).toBeVisible();
    await advanceVisibleStep('Write',i===0&&layout+'-spar-inspecting-openings');
    for(let chunk=0;chunk<3;chunk++){
      await advanceVisibleStep('Next SQL step',i===2&&chunk===2&&layout+'-spar-writing-star');
    }
    await expect(spar.locator('#sql')).toHaveValue('SELECT '+columns+' FROM openings');
    await advanceVisibleStep('Run');
    await expect(spar.locator('th')).toHaveCount(i+1);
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
  if(layout==='portrait')await page.emulateMedia({reducedMotion:'reduce'});
  const errors=observeErrors(page);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().click();
  await chooseCreationAppearance(page,'Nora Vale','warrior');
  await page.locator('[data-a=begin]').click();
  await expect(page.locator('#onboard')).toBeVisible({timeout:45000});
  await page.evaluate(()=>{__bw.S.prologue={...Prologue.fresh(),phase:'cargo',named:true};__bw.save();__bw.render();});
  const open=()=>page.getByRole('button',{name:'Read the manifest'}).click();
  let frame=0;
  const capture=async(name)=>{
    await expect(page.locator('#onboard')).toBeHidden();
    await screenshot(page,info,layout+'-'+String(++frame).padStart(2,'0')+'-'+name);
  };
  const next=async(name,cue)=>{
    const target=page.locator('#enc [data-cargo-focus]');
    await expect(target).toHaveAccessibleName(name);
    await expect(page.locator('#cargo-next')).toHaveText(cue);
    await expect(target).toBeInViewport({ratio:1});
    if(layout==='portrait')await expect(target).toHaveCSS('animation-name','none');
    await capture(name.toLowerCase());
    await target.click();
  };
  await open();
  await expect(page.locator('#enc')).toContainText('Structured Query Language');
  await expect(page.locator('#enc')).toContainText('Bread takes up one row');
  await expect(page.locator('#enc .manifest tbody tr').last()).toBeInViewport({ratio:1});
  await capture('inspect');
  await page.getByRole('button',{name:'Write the query'}).click();
  await page.getByRole('button',{name:'Example'}).click();
  await expect(page.locator('#sheet pre')).toHaveText('SELECT destination FROM manifest');
  await page.locator('#sheet .sheet-x').click();
  await next('Tables','Open Tables to find the manifest.');
  await next('destination','Tap destination in manifest.');
  await next('Commands','Open Commands, then tap FROM.');
  await next('FROM','Tap FROM to name the table.');
  await next('Tables','Open Tables to find the manifest.');
  await next('manifest','Tap manifest, the table name.');
  await next('Run','Tap Run to read the destinations.');
  await expect(page.locator('#enc .res')).toContainText('Galley');
  await capture('result');
  await page.locator('#enc [data-a=qleave]').click();
  await expect(page.locator('#onboard')).toBeVisible();
  await page.reload();
  await page.locator('[data-a=playslot]').first().click();
  await expect(page.locator('#onboard')).toBeVisible();
  await open();
  await expect(page.locator('#enc .res')).toContainText('Galley');
  await expect(page.locator('#onboard')).toBeHidden();
  await page.getByRole('button',{name:'Give Tamsin the result'}).click();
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
    __bw.ACT.closesheet();__bw.S.gd=7;__bw.S.tut=2;
    delete __bw.S.seen.trade;
    __bw.S.techniques={v:1,legacyMigrated:true,learned:{},equipped:[null,null,null,null],dojo:{},supply:'bandage'};
    const old=__bw.makeItem('common',1,'weapon','swords'),current=__bw.makeItem('uncommon',1,'weapon','swords');
    __bw.S.inv.push(old,current);__bw.S.eq.weapon=current.id;return {old:old.id,current:current.id};
  });
  await visit(f,'stallkeep',stats,{r:1});
  await expect(f.locator('#coach')).toBeHidden();
  await f.locator('#sheet [data-a=sellcommon]').click();
  await expect(f.locator('#sheet')).toContainText('Tap the price');
  await screenshot(page,info,'guided-sale-price');
  await f.locator('#sheet [data-a=sellpick][data-id="'+gear.old+'"]').click();
  await expect(f.locator('#sheet')).toContainText('Review this sale');
  await f.locator('#sheet [data-a=sellconfirm]').click();
  await expect.poll(()=>f.evaluate(()=>__bw.S.gd)).toBe(8);
  expect(await f.evaluate(({old,current})=>[__bw.S.inv.some(it=>it.id===old),__bw.S.eq.weapon===current],gear)).toEqual([false,true]);
  await speech(f);await person(f,'dojo',stats);await person(f,'odalys',stats);
  await speech(f,'#say [data-a=learnpractice]');
  await query(f,'SELECT category FROM items');
  await expect(f.locator('#enc')).toContainText('Odalys 1');
  await f.locator('#enc [data-a=learnnext]').click();
  await expect(f.locator('#enc .ask')).toHaveText('Show the name of every item in items.');
  const answers=['SELECT name FROM items','SELECT name, city FROM customers','SELECT name FROM vendors ORDER BY name'];
  const prompts=['Show the name of every item in items.','Show each customer’s name followed by their city.','Show every vendor name from A to Z.'];
  for(const [i,sql] of answers.entries()){
    await expect(f.locator('#enc .ask')).toHaveText(prompts[i]);
    await expect(f.locator('#kb [data-fn=run]')).toBeInViewport({ratio:1});
    if(i===2){
      const example=f.locator('#enc [data-lesson-example]');
      await expect(example).toBeInViewport({ratio:1});
      await expect(example.locator('b')).toHaveText('Example');
      await expect(example.locator('code')).toHaveText('SELECT name FROM customers ORDER BY name');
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
  expect(await f.evaluate(()=>__bw.Q.guidedTechnique)).toBe(false);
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
    __bw.ACT.closesheet();__bw.S.gd=12;__bw.S.tut=2;
    __bw.S.knownEntrances={...__bw.S.knownEntrances,1:true};
  });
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
