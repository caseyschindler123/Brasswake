const {chooseWorld,sessionAction,sessionField,sessionPage,classChoice}=require('./session-ui');
const {registeredPage,closeRegisteredPage}=require('./menu-helpers');
const { fixtureAccount, fixtureCharacter } = require('./progression-fixture');
const {chooseCreationAppearance}=require('./creation-helper');
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot,waitForWorldRequests}=require('./flow');
const {nameAboard,shipApproach,walkAshore,deckSteps,waitForCharacterEntry,waitForSavedCharacter}=require('./intro-helper');

for(const permanent of [false,true]){
  test(`creation · artwork ${permanent?'falls back if the detailed portrait is unavailable':'recovers after one interrupted download'}`,async({page})=>{
    let attempts=0;
    await page.route('**/art/characters/portraits/cloth/tunic-doll.webp',route=>{
      attempts++;
      return permanent||attempts===1?route.abort('failed'):route.continue();
    });
    await page.goto('/index.html?visual_test=1');
    await sessionAction(page,'new').first().click();
    await chooseCreationAppearance(page,'Preview Reader','warrior');
    const preview=sessionPage(page,'start.appearance').locator('[data-session-preview]');
    const pixel=()=>preview.evaluate(el=>el.getContext('2d').getImageData(el.width/2,el.height/2,1,1).data[3]);
    await expect.poll(()=>attempts).toBe(2);
    await expect(sessionPage(page,'start.appearance').locator('[data-session-preview] + [role=status]')).toBeHidden();
    await expect.poll(pixel).toBeGreaterThan(0);
    await page.getByRole('button',{name:'Back',exact:true}).click();
    await page.getByRole('button',{name:'Next',exact:true}).click();
    await expect(sessionPage(page,'start.appearance').locator('[data-session-preview] + [role=status]')).toBeHidden();
    await expect.poll(pixel).toBeGreaterThan(0);
    expect(attempts).toBe(2);
    await expect(page.getByRole('button',{name:'Begin',exact:true})).toBeEnabled();
  });
}

test('creation · unavailable preview art leaves the creation controls usable',async({page})=>{
  await page.route('**/art/characters/**',route=>route.abort('failed'));
  await page.goto('/index.html?visual_test=1');
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,'Preview Reader','warrior');
  await expect(sessionPage(page,'start.appearance').locator('[data-session-preview] + [role=status]')).toHaveText('Preview unavailable');
  await expect(page.getByRole('button',{name:'Begin',exact:true})).toBeEnabled();
  await page.getByRole('button',{name:'Back',exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Name',exact:true})).toHaveValue('Preview Reader');
});

test('story checkpoint resumes the earned reply on the same character and keeps skip optional',async({page})=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  const name='Harbour Reader';
  const scene=page.locator('dialog[data-story-scene]');
  const text=scene.locator('#story-conversation-text');
  const reply=scene.locator('.conversation-replies button').first();
  const option=label=>scene.getByRole('button',{name:label,exact:true});
  const checkpoint=()=>page.evaluate(()=>{
    const {worlds}=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const {uid,name,pilgrimage:{campaign}}=worlds[0].slots[0];
    const {active,scenes}=campaign;
    return {uid,name,active,cursor:scenes[active]?.cursor};
  });
  await page.goto('/index.html?visual_test=1');
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,name,'warrior');
  await sessionAction(page,'begin').click();
  await nameAboard(page,name);
  await page.locator('[data-a=boathome]').click();
  await expect(text).toBeVisible();
  const first=await checkpoint();
  expect(first).toMatchObject({name,active:'M-01',cursor:'line:33'});
  expect(first.uid).toBeTruthy();
  await reply.click();
  await expect.poll(async()=>(await checkpoint()).cursor).not.toBe(first.cursor);
  const earned=await checkpoint(),line=await text.innerText();
  expect(earned).toMatchObject({uid:first.uid,name,active:first.active});
  expect(earned.cursor).toBeTruthy();
  await expect(option('Skip and go ashore')).toBeHidden();
  await option('Skip the crossing').click();
  await expect(option('Skip and go ashore')).toBeVisible();
  await option('Keep learning').click();
  await expect(reply).toBeVisible();
  await expect(text).toHaveText(line);
  await page.waitForLoadState('networkidle');
  await page.reload();
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  await expect(text).toHaveText(line);
  expect(await checkpoint()).toEqual(earned);
  await reply.click();
  await expect.poll(async()=>(await checkpoint()).cursor).not.toBe(earned.cursor);
  expect(await checkpoint()).toMatchObject({uid:first.uid,name,active:first.active});
  expect(errors).toEqual([]);
});

for(const skip of [true,false]){
  test(`creation · ${skip?'skipped':'guided'} landfall survives a reload during preparation`,async({page},info)=>{
    test.setTimeout(150000);
    const phase=skip?'name':'arrival';
    const slot=sessionAction(page,'play').first();
    const saved=()=>page.evaluate(()=>{
      const account=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
      const {prologue,gd,tut,pos}=account.worlds[0].slots[0];
      return {phase:prologue.phase,gd,tut,pos};
    });
    const land=async()=>{
      if(skip){await page.locator('[data-a=skipguide]').click();await page.locator('[data-confirm-skip]').click({noWaitAfter:true});}
      else{
        await shipApproach(page,'shipExit');
        await walkAshore(page,info);
      }
    };
    await page.goto('/index.html?visual_test=1');
    await sessionAction(page,'new').first().click();
    await chooseCreationAppearance(page,'Dock Reader','warrior');
    await sessionAction(page,'begin').click();
    await waitForCharacterEntry(page);
    await page.locator('[data-a=boatskiprescue]').click();
    if(!skip){
      // Prepare the saved arrival checkpoint. The complete walk and orientation
      // are exercised separately by the visible rescue journey.
      await page.evaluate(()=>{
        Object.assign(__bw.S.prologue,{phase:'arrival',pos:[12,18]});
        Object.assign(__bw.S.pilgrimage.campaign.completed,{'M-01':true,'M-02':true,'M-03':true,'M-04':true});
        __bw.save();
      });
      await page.waitForLoadState('networkidle');
      await page.reload();
      await slot.click();
      await waitForCharacterEntry(page);
    }
    await expect(page.locator('#onboard')).toHaveAttribute('data-phase',phase);
    await page.evaluate(()=>{
      const warm=Scene.warmScene;
      Scene.warmScene=(...args)=>new Promise((resolve,reject)=>{
        window.__landingPreparation={resume:resolve,fail:()=>reject(new Error('The dock could not be loaded.'))};
      }).then(()=>warm(...args));
    });
    await land();
    await expect.poll(()=>page.evaluate(()=>!!window.__landingPreparation),{timeout:65000}).toBe(true);
    await expect(page.locator('#artload')).toBeVisible();
    expect(await page.evaluate(()=>Scene.inShip())).toBe(false);
    await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    const checkpoint={phase,gd:-1,tut:0,pos:null};
    expect(await saved()).toEqual(checkpoint);
    if(!skip){
      await page.evaluate(()=>window.__landingPreparation.fail());
      await expect(page.getByRole('button',{name:'Try again',exact:true})).toBeVisible();
      await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
      expect(await saved()).toEqual(checkpoint);
    }
    await page.waitForLoadState('networkidle');
    await page.reload();
    await slot.click();
    await waitForCharacterEntry(page);
    await expect(page.locator('#onboard')).toHaveAttribute('data-phase',phase);
    expect(await page.evaluate(()=>Scene.inShip())).toBe(true);
    await land();
    await expect(page.locator('#artload')).toBeHidden({timeout:65000});
    await expect(page.locator('#onboard')).toBeHidden();
    await expect.poll(saved).toMatchObject({phase:'done',gd:skip?15:3,tut:skip?3:0,pos:[expect.any(Number),expect.any(Number)]});
    expect(await page.evaluate(()=>Scene.inShip())).toBe(false);
    if (!skip) {
      const arrival=page.getByRole('dialog',{name:'Story',exact:true});
      await expect(arrival).toContainText('Odalys');
      await expect(arrival).toContainText('monastery');
    }
  });
}

test('an old dock checkpoint goes directly to the dojo introduction and direct bearing',async({page},info)=>{
  await page.setViewportSize({width:844,height:390});
  const account=fixtureAccount();
  account.main=account.cur=0;
  account.slots[0]=fixtureCharacter({
    uid:'old-dock',name:'Dock Reader',hp:50,pos:[288,931],
    gd:2,tut:0,prologue:{v:1,phase:'done',name:'Dock Reader',named:true}
  });
  await page.addInitScript(account=>{
    const key='brasswake.acct.v10';
    if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(account));
  },JSON.parse(JSON.stringify(account)));
  await page.goto('/index.html?visual_test=1');
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  await expect(page.locator('#tracked-task')).toContainText('Odalys');
  expect(await page.evaluate(()=>[__bw.S.gd,__bw.S.tut,Scene.inShip()])).toEqual([3,0,false]);
  await expect(registeredPage(page,'dialogue.story')).toBeHidden();
  const guide=await page.evaluate(()=>{
    const target=__bw.HOST.taskTarget(), [x,y]=Scene.pos();
    const teacher=Scene.debug().world.ents.find(e=>e.kind==='odalys'&&e.r===1);
    const hall=Scene.debug().world.blds.find(b=>b.r===1&&b.townLandmark==='dojo');
    if(!teacher||!hall)throw Error('Missing actor or hall '+JSON.stringify([!!teacher,!!hall,target,Scene.taskDestination(target,true),Scene.taskDestination(target)]));
    const door=hall.plan.doors[0].outside;
    return {target,heading:Scene.taskHeading(target),expected:Scene.projectHeading(teacher.x-x,teacher.y-y),
      approach:Scene.taskDestination(target),entrance:[hall.x+door.x,hall.y+door.y],
      saved:__bw.S.cartography.waypoint};
  });
  expect(guide.target).toEqual({kind:'npc',role:'odalys',region:1});
  expect(guide.approach).toEqual(guide.entrance);
  expect(guide.heading).toEqual(guide.expected);
  expect(guide.saved).toBeNull();
  await screenshot(page,info,'landscape-dojo-compass');
  await page.setViewportSize({width:390,height:720});
  await expect(page.getByRole('button',{name:'Open map'})).toBeVisible();
  await screenshot(page,info,'portrait-dojo-compass');
  await page.getByRole('button',{name:'Journal'}).click();
  expect(await page.evaluate(()=>__bw.HOST.taskTarget())).toBeNull();
});

test('creation · a warrior can start with a bow and the same training budget',async({page},info)=>{
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await page.goto('/index.html?visual_test=1');
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,'Sable','warrior');
  const weapon=page.getByRole('combobox',{name:'Starting weapon',exact:true});
  await expect(weapon).toHaveValue('swords');
  await weapon.selectOption('archery');
  await page.getByRole('button',{name:'Turn right',exact:true}).click();
  await expect(weapon).toHaveValue('archery');
  await expect(sessionPage(page,'start.appearance').locator('[data-session-preview] + [role=status]')).toBeHidden();
  await screenshot(page,info,'warrior-bow-start');
  await page.getByRole('button',{name:'Begin',exact:true}).click();
  await waitForCharacterEntry(page);
  expect(await page.evaluate(()=>{
    const {S}=__bw;
    return [S.path,S.sk.archery,S.sk.swords||0,S.sk.healing,S.inv.find(item=>item.id===S.eq.weapon)?.w,
      Object.values(S.sk).reduce((a,b)=>a+b,0)];
  })).toEqual(['warrior',40,0,30,'archery',70]);
  expect(errors).toEqual([]);
});

test('creation · class and name lead to appearance, and the saved character opens from a full-screen transition',async({page},info)=>{
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await page.goto('/index.html?visual_test=1');
  await sessionAction(page,'new').first().click();
  const name=page.getByRole('textbox',{name:'Name',exact:true});
  const next=page.getByRole('button',{name:'Next',exact:true});
  const classes=sessionField(page,'path');
  await expect(classes.locator('[data-session-choice]')).toHaveText(['Warrior','Thief','Crafter','Mage']);
  await expect(sessionPage(page,'start.character').locator('img,canvas')).toHaveCount(0);
  await expect(next).toBeDisabled();
  await classChoice(page,'mage').click();
  await expect(next).toBeDisabled();
  await name.fill('Aster');
  await screenshot(page,info,'creation-name-and-class');
  await next.click();
  const body=page.getByRole('combobox',{name:'Body',exact:true});
  await expect(body.locator('option')).toHaveText(['Male','Female']);
  await body.selectOption('1');
  await expect(body).toHaveValue('1');
  await expect(page.getByRole('combobox',{name:'Build',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Back',exact:true}).click();
  await expect(name).toHaveValue('Aster');
  await expect(classChoice(page,'mage')).toHaveAttribute('aria-pressed','true');
  await next.click();
  await expect(body).toHaveValue('1');
  await expect(sessionPage(page,'start.appearance').locator('[data-session-preview] + [role=status]')).toBeHidden();
  const preview=sessionPage(page,'start.appearance').locator('[data-session-preview]');
  const fits=()=>preview.evaluate(canvas=>{
    const {width,height}=canvas;
    const pixels=canvas.getContext('2d').getImageData(0,0,width,height).data;
    let top=height,bottom=0;
    for(let y=0;y<height;y++){
      for(let x=0;x<width;x++){
        if(pixels[(y*width+x)*4+3]<64)continue;
        top=Math.min(top,y);
        bottom=y;
      }
    }
    return top>8&&bottom<height-8&&bottom-top>height/2;
  });
  expect(await fits()).toBe(true);
  await screenshot(page,info,'creation-appearance');
  const front=await preview.evaluate(canvas=>canvas.toDataURL());
  await page.getByRole('button',{name:'Turn right',exact:true}).click();
  await expect.poll(()=>preview.evaluate(canvas=>canvas.toDataURL())).not.toBe(front);
  await expect.poll(fits).toBe(true);
  await screenshot(page,info,'creation-appearance-turned');
  await page.getByRole('button',{name:'Begin',exact:true}).click();
  await waitForCharacterEntry(page);
  await page.locator('[data-a=boatskiprescue]').click();
  await expect(page.locator('#boat-name')).toHaveCount(0);
  await expect(page.locator('[data-a=boatname]')).toHaveText('“Aster.”');
  await page.locator('[data-a=boatname]').click();
  await expect(page.locator('#onboard')).toContainText('All right, Aster.');
  await require('./intro-helper').returnToCharacters(page);
  await require('./intro-helper').settleTitle(page);

  let releaseSql;
  const sql=new Promise(resolve=>{releaseSql=resolve;});
  await page.route('**/vendor/sql-asm.js',async route=>{await sql;await route.continue();});
  try{
    await page.reload();
    const slot=sessionAction(page,'play').filter({hasText:'Aster'});
    await expect(slot).toHaveAccessibleName(/Aster.*Main character.*Mage/);
    await slot.click();
    await expect(page.locator('#startup-status')).toHaveText('Preparing character…');
    await expect(page.locator('#startup-status')).toBeInViewport();
    await expect(page.locator('#app')).toHaveAttribute('inert','');
    await page.mouse.click(20,20);
    await expect(page.locator('#onboard')).toBeHidden();
    await screenshot(page,info,'creation-preparing-character');
  }finally{releaseSql();}
  await expect(page.locator('#onboard')).toContainText('All right, Aster.');
  expect(await page.evaluate(()=>({path:__bw.S.path,look:__bw.S.look,body:__bw.S.app.body,build:__bw.S.app.build,count:__bw.A.slots.filter(Boolean).length})))
    .toEqual({path:'mage',look:5,body:1,build:0,count:1});
  expect(errors).toEqual([]);
});

test('creation · startup requests music before input and reveals the roster if the track is slow',async({page},info)=>{
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  let releaseGame,releaseTrack,requested=false;
  const game=new Promise(resolve=>{releaseGame=resolve;});
  const track=new Promise(resolve=>{releaseTrack=resolve;});
  await page.route('**/vendor/game-*.js',async route=>{await game;await route.continue();});
  await page.route('**/art/mu/m_title.mp3',async route=>{requested=true;await track;await route.continue();});
  try{
    await page.goto('/index.html?visual_test=1',{waitUntil:'commit'});
    await expect(page.locator('#startup-status')).toHaveText('Loading…');
    await expect(page.locator('#artload h1')).toHaveText('Brasswake');
    await expect(page.locator('#artload')).toBeVisible();
    // WebKit waits on fonts while the deferred bundle is held. Its capture
    // can happen after the bundle loads while the title track is still held.
    if(info.project.name!=='phone-webkit')await screenshot(page,info,'creation-brasswake-loading');
    releaseGame();
    await expect.poll(()=>requested).toBe(true);
    await expect(page.locator('#artload')).toBeVisible();
    if(info.project.name==='phone-webkit')await screenshot(page,info,'creation-brasswake-loading');
    await expect(sessionPage(page,'start.world')).toBeVisible({timeout:6000});
    await expect(page.locator('#artload')).toBeHidden();
    await expect(sessionAction(page,'new').first()).toBeEnabled();
  }finally{releaseGame();releaseTrack();}
  await require('./intro-helper').settleTitle(page);
});

async function visibleRescue(page,info,railApproachOffset){
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});await sessionAction(page,'new').first().click();await chooseCreationAppearance(page,'Sea Traveller',"thief",'1');await sessionAction(page,'begin').click();
  await require('./intro-helper').fullArrival(page,info,screenshot,{name:'Sea Traveller',origin:'dwarrowdeep',visibleOnly:true,railApproachOffset});
}
test('visible controls carry the rescued character all the way ashore',async({page},info)=>{
  // Include the sustained deck movement and the chapter's review captures.
  test.setTimeout(90000);
  const errors=observeErrors(page);await page.goto('/index.html?visual_test=1');await visibleRescue(page,info);expect(errors).toEqual([]);
});

test('visible rescue clears the mast at reduced frame throughput',async({page},info)=>{
  // Match the burst case's outer budget for the whole voyage and its captures.
  // The frame delay and each movement, contact and arrival wait stay the same.
  test.setTimeout(90000);
  await page.addInitScript(()=>{
    const native=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>native(()=>setTimeout(()=>callback(performance.now()),64));
  });
  const errors=observeErrors(page);await page.goto('/index.html?visual_test=1');
  await visibleRescue(page,info,{tamsin:-.28,gangplank:.28});expect(errors).toEqual([]);
});

test('visible rescue clears the mast when frames arrive in 120 ms bursts',async({page},info)=>{
  // The deliberately throttled voyage includes every onboarding stop and nine
  // captures. Individual motion, contact and UI waits keep their own deadlines.
  test.setTimeout(90000);
  await page.addInitScript(()=>{
    const native=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=callback=>native(()=>{
      const phase=document.querySelector('#onboard')?.dataset.phase;
      setTimeout(()=>callback(performance.now()),['walk','arrival'].includes(phase)?120:0);
    });
  });
  const errors=observeErrors(page);await page.goto('/index.html?visual_test=1');
  await visibleRescue(page,info,{tamsin:.31,gangplank:-.40});expect(errors).toEqual([]);
});

test('the launch screen paints before the game and world selection stays responsive while SQL loads',async({page},info)=>{
  let loadGame,loadSql;
  const game=new Promise(resolve=>{loadGame=resolve;}), sql=new Promise(resolve=>{loadSql=resolve;});
  let sqlRequested=false;
  await page.route('**/vendor/game-*.js',async route=>{await game;await route.continue();});
  await page.route('**/vendor/sql-asm.js',async route=>{sqlRequested=true;await sql;await route.continue();});
  try {
    await page.goto('/index.html?visual_test=1',{waitUntil:'commit'});
    await expect(page.locator('#startup-status')).toHaveText('Loading…');
    await expect(page.locator('#startup-status')).toBeVisible();
    const backdrop=await page.locator('#artload').evaluate(node=>getComputedStyle(node).backgroundColor);
    expect(backdrop).toBe('rgb(43, 28, 17)');
    if(info.project.name!=='phone-webkit')await screenshot(page,info,'launch-before-game');
    loadGame();
    const roster=sessionPage(page,'start.world');
    const worlds=roster.getByRole('navigation',{name:'Sections',exact:true});
    const secondWorld=worlds.getByRole('button',{name:'World 2',exact:true});
    await expect(worlds).toBeVisible();
    expect(sqlRequested).toBe(false);
    const position=await worlds.boundingBox();
    expect(position.y).toBeLessThan(100);
    if(info.project.name==='phone-chromium'){
      const landscape=page.viewportSize();
      await page.setViewportSize({width:390,height:720});
      await expect(worlds).toBeInViewport({ratio:1});
      await secondWorld.tap({trial:true});
      await screenshot(page,info,'launch-portrait-390x720');
      await page.setViewportSize(landscape);
    }
    await chooseWorld(page,1);
    await expect.poll(()=>sqlRequested).toBe(true);
    await expect(roster).toContainText('Preparing world…');
    if(info.project.name!=='phone-webkit')await screenshot(page,info,'world-picker-loading');
    await sessionAction(page,'new').first().click();
    await chooseCreationAppearance(page,'World Traveller',"warrior");
    await sessionAction(page,'begin').click();
    await expect(page.locator('#startup-status')).toHaveText('Preparing character…');
    await expect(page.locator('#artload')).toBeVisible();
    await expect(page.locator('#app')).toHaveAttribute('inert','');
  } finally {loadGame();loadSql();}
  await expect(page.locator('#onboard')).toBeVisible({timeout:45000});
  await require('./intro-helper').returnToCharacters(page);
  await chooseWorld(page,2);
  await expect(page.locator('#onboard')).toBeHidden();
  await expect(sessionAction(page,'play')).toHaveCount(0);
  await chooseWorld(page,1);
  await sessionAction(page,'play').first().click();
  await expect(page.locator('#onboard')).toBeVisible({timeout:45000});
});

test('a failed character-entry SQL download leaves the world picker available and can retry',async({page})=>{
  await page.route('**/__sql.js',route=>route.abort('failed'));
  await page.route('**/sql-asm.js',route=>route.abort('failed'));
  await page.goto('/index.html?visual_test=1');
  await expect(sessionPage(page,'start.world')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('brasswake.acct.v10'))).toBeNull();
  await sessionAction(page,'new').first().click();await chooseCreationAppearance(page,'Retry Traveller',"warrior");await sessionAction(page,'begin').click();
  await expect(sessionPage(page,'start.world')).toContainText('could not be downloaded');
  await expect(sessionPage(page,'start.world')).toBeVisible();
  await expect(page.locator('#onboard')).toBeHidden();
  await page.unroute('**/sql-asm.js');
  await page.getByRole('button',{name:'Try again',exact:true}).click();
  await expect(page.locator('#onboard')).toBeVisible();
  expect(await page.evaluate(()=>{
    const account=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    return ['rescue','name'].includes(account.worlds[account.world].slots[0].prologue.phase);
  })).toBe(true);
});

test('a chosen character waits for scene art and can retry an interrupted download',async({page},info)=>{
  const atlas='mobs.webp';
  let release;
  const delayed=new Promise(resolve=>{release=resolve;});
  let requests=0;
  await page.route('**/art/'+atlas,async route=>{
    if(++requests===1)return route.abort('failed');
    await delayed;await route.continue();
  });
  try {
    await page.goto('/index.html?visual_test=1',{waitUntil:'domcontentloaded'});
    await sessionAction(page,'new').first().click();await chooseCreationAppearance(page,'Art Traveller',"warrior");
    await expect(sessionPage(page,'start.appearance').locator('[data-session-preview] + [role=status]')).toBeHidden();
    await expect.poll(()=>sessionPage(page,'start.appearance').locator('[data-session-preview]').evaluate(el=>el.getContext('2d').getImageData(el.width/2,el.height/2,1,1).data[3])).toBeGreaterThan(0);
    await sessionAction(page,'begin').click();
    await expect(sessionPage(page,'start.world')).toContainText(atlas+' could not be loaded');
    await expect(sessionPage(page,'start.world')).toBeVisible();
    await page.getByRole('button',{name:'Try again',exact:true}).click();
    await expect.poll(()=>requests).toBe(2);
    await expect(page.locator('#startup-progress')).toBeVisible();
    await expect(page.locator('#onboard')).toBeHidden();
    await expect.poll(()=>page.locator('#startup-progress').evaluate(el=>el.value)).toBeGreaterThan(0);
    expect(await page.locator('#startup-progress').evaluate(el=>el.value)).toBeLessThan(100);
    if(info.project.name!=='phone-webkit')await screenshot(page,info,'startup-progress');
  } finally { release(); }
  await expect(page.locator('#onboard')).toBeVisible({timeout:45000});
});
module.exports={visibleRescue};

test('boat checkpoints resume and character switching keeps ship coordinates out of the world',async({page},info)=>{
  test.setTimeout(180000);const errors=observeErrors(page);
  const warmBackdrops=new Set(),waitForRequests=waitForWorldRequests(page);
  page.on('requestfinished',request=>{
    const path=new URL(request.url()).pathname;
    if(/\/art\/bg\/S0[123]\.jpg$/.test(path))warmBackdrops.add(path);
  });
  async function reloadAfterWorldWarmup(){
    // Scene.preload starts these backdrops after its sequential region and
    // mountain requests. A prior networkidle event can miss that chain.
    await expect.poll(()=>warmBackdrops.size,{message:'world warmup backdrops finished'}).toBe(3);
    await waitForRequests();
    warmBackdrops.clear();
    await page.reload();
  }
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'new').first().click();await chooseCreationAppearance(page,'Mara',"thief",'1');await sessionAction(page,'begin').click();
  await waitForCharacterEntry(page);
  await expect(page.locator('[data-a=boatskiprescue]')).toBeVisible();
  await page.evaluate(()=>{
    // Preserve the historical deck controls and repeated switching path.
    // The current saved conversation has a separate checkpoint journey.
    __bw.S.name='';__bw.S.prologue.named=false;
    Object.assign(__bw.S.pilgrimage.campaign.completed,{'M-01':true,'M-02':true,'M-03':true,'M-04':true});
    __bw.save();
  });
  await reloadAfterWorldWarmup();
  await sessionAction(page,'play').first().click();
  await waitForCharacterEntry(page);
  await page.locator('[data-a=boatskiprescue]').click();await page.locator('#boat-name').fill('Mara');await require('./intro-helper').returnToCharacters(page);await sessionAction(page,'play').first().click();await waitForCharacterEntry(page);await expect(page.locator('#boat-name')).toHaveValue('Mara');await nameAboard(page,'Mara');
  await page.locator('[data-a=boathome]').click();
  async function reopen(phase){
    await require('./intro-helper').returnToCharacters(page);await expect(sessionPage(page,'start.world')).toBeVisible();
    await reloadAfterWorldWarmup();await expect(page.locator('#artload')).toBeHidden({timeout:45000});await require('./intro-helper').settleTitle(page);await sessionAction(page,'play').first().click();
    await waitForCharacterEntry(page);
    await expect(page.locator('#onboard')).toBeVisible();
    await expect(page.locator('#onboard')).toHaveAttribute('data-phase',phase);expect(await page.evaluate(()=>__bw.S.pos)).toBe(null);
  }
  await reopen('recognition');await expect(page.locator('#onboard')).toContainText('lockpicker');await expect(page.locator('#onboard')).toContainText('Mara');
  await page.locator('[data-a=boatnext]').click();await page.locator('[data-a=boatnext]').click();await page.locator('[data-a=boatnext]').click();
  await deckSteps(page,1);const deck=await page.evaluate(()=>Scene.pos());
  expect(await page.evaluate(()=>__bw.S.prologue.steps)).toBe(1);
  await reopen('walk');expect(await page.evaluate(()=>Scene.pos())).toEqual(deck);
  await require('./intro-helper').returnToCharacters(page);
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,'Supporting',"crafter");
  // World preparation is in-page. Check the actual character and scene below.
  await sessionAction(page,'begin').click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>__bw.S.name)).toBe('Supporting');
  expect(await page.evaluate(()=>Scene.inShip())).toBe(false);expect(await page.evaluate(()=>__bw.S.pos===null||__bw.S.pos[0]>18)).toBe(true);
  expect(await page.evaluate(()=>__bw.S.app.build)).toBe(0);
  await require('./intro-helper').returnToCharacters(page);
  await sessionAction(page,'play').first().click();
  await waitForCharacterEntry(page);
  await expect(page.locator('#onboard')).toBeVisible();
  await expect(page.locator('#onboard')).toHaveAttribute('data-phase','walk');expect(await page.evaluate(()=>Scene.pos())).toEqual(deck);expect(await page.evaluate(()=>__bw.S.pos)).toBe(null);await expect(page.locator('#toast')).toBeEmpty();
  await deckSteps(page,3);
  await expect(page.locator('#onboard')).toHaveAttribute('data-phase','decktalk');
  expect(await page.evaluate(()=>__bw.S.prologue.steps)).toBe(3);
  await page.getByRole('button',{name:'Still a bit shaky.'}).click();await page.locator('[data-a=boatnext]').click();await require('./intro-helper').orientAboard(page,info,screenshot,reopen);await reopen('arrival');await shipApproach(page,'shipExit');await walkAshore(page,info);
  await waitForSavedCharacter(page);
  await expect(page.locator('#onboard')).toBeHidden();await expect.poll(()=>page.evaluate(()=>({done:__bw.S.prologue.phase,gd:__bw.S.gd,ship:Scene.inShip()}))).toEqual({done:'done',gd:3,ship:false});await screenshot(page,info,'resumed-arrival-ashore');expect(errors).toEqual([]);
});
