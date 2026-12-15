const {chooseCreationAppearance}=require('./creation-helper');
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const {openRequiredBasic}=require('./dungeon-helper');

async function openDev(page){
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(()=>window.Dev||document.documentElement.dataset.devError,null,{timeout:45000});
  expect(await page.evaluate(()=>document.documentElement.dataset.devError)).toBeUndefined();
}
test('exploration menus fit the action rail and the Ledger preserves a reading session',async({page},info)=>{
  await openDev(page);
  const nav=page.locator('#nav'), view=page.locator('#view'), gear=nav.getByRole('button',{name:'Settings'});
  for(const [width,height,rows] of (info.project.use.hasTouch?[[390,720,0],[844,390,2],[720,320,1]]:[[1280,800,2]])){
    await page.setViewportSize({width,height});
    await expect(gear).toBeInViewport({ratio:1});
    if(rows){
      await expect.poll(()=>nav.locator('.nav-destinations button').evaluateAll(buttons=>new Set(buttons.map(b=>b.offsetTop)).size)).toBe(rows);
      const rail=await page.locator('#combat-bar').boundingBox(), menus=await nav.locator('.nav-destinations').boundingBox();
      expect(rail.y+rail.height).toBeLessThanOrEqual(menus.y);
      for(const button of await nav.locator('button').all()){
        const box=await button.boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
        await button.click({trial:true});
      }
    }
    await screenshot(page,info,'exploration-menus-'+width);
  }
  for(const [name,screen] of [['Bag','bag'],['Skills','hero'],['Settings','settings']]){
    await nav.getByRole('button',{name,exact:true}).click();await expect(view).toHaveAttribute('data-screen',screen);
    await view.locator('.pclose').click();await expect(nav.getByRole('button',{name,exact:true})).toBeFocused();
  }
  await nav.getByRole('button',{name:'Journal'}).click();await expect(page.locator('#sheet')).toBeVisible();await page.locator('#sheet .sheet-x').click();
  await expect(nav.getByRole('button',{name:'Journal'})).toBeFocused();
  await nav.getByRole('button',{name:'Ledger'}).click();
  await expect(view.getByRole('button',{name:'Lessons',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(view.locator('#sql,#kb')).toHaveCount(0);
  await screenshot(page,info,'ledger-lessons');
  const sandbox=view.getByRole('button',{name:'Sandbox'}), write=view.getByRole('button',{name:'Write SQL'});
  await sandbox.click();await expect(view.locator('#sql,#kb')).toHaveCount(0);
  await write.click();
  const sql=view.locator('#sql');
  await sql.fill('SELECT 17 AS result');await view.getByRole('button',{name:'Run',exact:true}).click();
  await sql.evaluate(input=>input.setSelectionRange(7,9));
  await view.locator('.sandbox-header').getByRole('button',{name:'Close'}).click();
  await nav.getByRole('button',{name:'Ledger'}).click();
  await sandbox.click();
  await expect(view.locator('#sql,#kb')).toHaveCount(0);
  await expect(view.locator('#con-out td')).toHaveText('17');
  await view.getByRole('button',{name:'Tables',exact:true}).click();
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await sandbox.click();await write.click();await expect(sql).toHaveValue('SELECT 17 AS result');
  expect(await sql.evaluate(i=>[i.selectionStart,i.selectionEnd])).toEqual([7,9]);
  await expect(view.locator('#con-out td')).toHaveText('17');
  await view.locator('.sandbox-header').getByRole('button',{name:'Close'}).click();
  await expect(page.locator('#sql,#kb')).toHaveCount(0);
  await nav.getByRole('button',{name:'Ledger'}).click();
  await expect(view.getByRole('button',{name:'Lessons',exact:true})).toHaveAttribute('aria-pressed','true');
});
test('creature nameplates stay selectable and players cross occupied actor cells',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:844,height:390});await openDev(page);
  const lane=await page.evaluate(()=>{
    const {map}=Scene.debug(), dock=Scene.spots().dock;
    for(let dx=4;dx<32;dx++)for(let dy=-8;dy<=8;dy++){
      const x=dock[0]+dx,y=dock[1]+dy;
      const clear=(a,b)=>!map.solid[b*map.w+a]&&!map.occ.has(b*map.w+a)&&map.seen[b*map.w+a]&&map.t[b*map.w+a]!==4;
      if(![0,1,2,3,4].every(i=>clear(x+i,y))||!clear(x+2,y+1))continue;
      Scene.hop(x,y);
      Scene.hallAdd({kind:'folk',name:'Lane Walker',x:x+1,y});
      Scene.hallAdd({kind:'mon',name:'Lane Rat',inst:{tpl:'b101'},x:x+2,y});
      Scene.hallAdd({kind:'mon',name:'Lane Gull',inst:{tpl:'b102'},x:x+2,y:y+1});
      Scene.hallAdd({kind:'node',name:'Solid post',x:x+4,y,ok:'pillar'});
      return [x,y];
    }
    throw Error('No clear movement lane near Tallyport');
  });
  const [x,y]=lane, rat=page.getByRole('button',{name:'Lane Rat, Circle I',exact:true}), gull=page.getByRole('button',{name:'Lane Gull, Circle 0',exact:true});
  await expect(rat).toBeVisible();await expect(gull).toBeVisible();
  await expect(gull.locator('.creature-circle')).toHaveAttribute('data-readiness','neutral');
  const before=await page.evaluate(()=>window.__bw.Combat.snapshot().target);
  expect(before).toBeNull();
  await page.evaluate(()=>{Techniques.teach(__bw.S,1);});
  await expect(gull.locator('.creature-circle')).toHaveAttribute('data-readiness','below');
  await expect(rat.locator('.creature-circle')).toHaveAttribute('data-readiness','equal');
  await screenshot(page,info,'landscape-circle-zero');
  await page.evaluate(()=>{Techniques.teach(__bw.S,2);});
  await expect(gull.locator('.creature-circle')).toHaveAttribute('data-readiness','below');
  await page.evaluate(()=>{Scene.find(e=>e.name==='Lane Gull').inst.c=3;});
  await expect(gull.locator('.creature-circle')).toHaveAttribute('data-readiness','below');
  await page.evaluate(()=>{
    const e=Scene.find(e=>e.name==='Lane Gull');e.name='Lane Gremlin';e.inst.tpl='b301';
  });
  const higher=page.getByRole('button',{name:'Lane Gremlin, Circle III',exact:true});
  await expect(higher.locator('.creature-circle')).toHaveAttribute('data-readiness','above');
  expect(await page.evaluate(()=>__bw.Combat.snapshot().target)).toBeNull();
  await screenshot(page,info,'landscape-higher-circle');
  await page.evaluate(()=>{
    const e=Scene.find(e=>e.name==='Lane Gremlin');e.name='Lane Gull';e.inst.tpl='b102';delete e.inst.c;
  });
  const sized=await page.evaluate(()=>{
    const {P,world}=Scene.debug(),gull=world.ents.find(e=>e.name==='Lane Gull');
    const image=P.spr.idle8[0][0],pixels=image.getContext('2d').getImageData(0,0,image.width,image.height).data;
    const rows=[];
    for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++)if(pixels[(y*image.width+x)*4+3]>45){rows.push(y);break;}
    return {hero:(rows.at(-1)-rows[0]+1)/3,gull:gull.rendered.bottom-gull.rendered.topY};
  });
  expect(sized.gull).toBeGreaterThanOrEqual(sized.hero*.5-.4);
  const [a,b]=await Promise.all([rat.boundingBox(),gull.boundingBox()]);
  expect(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y).toBe(true);
  await gull.press('Enter');await expect(gull).toHaveAttribute('aria-pressed','true');
  if(info.project.use.hasTouch)await rat.tap();else await rat.click();
  await expect(rat).toHaveAttribute('aria-pressed','true');await expect(gull).toHaveAttribute('aria-pressed','false');
  await screenshot(page,info,'landscape-selected-creature');
  await page.keyboard.down('ArrowDown');await page.keyboard.down('ArrowRight');
  try{await expect.poll(()=>page.evaluate(()=>Scene.debug().P.x)).toBe(x+3);}finally{await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowDown');}
  await expect(page.locator('#combat-bar [data-id="basic.swords"]')).toHaveAttribute('aria-disabled','false');
  await expect(page.locator('#combat-bar [data-id="basic.magery"]')).toHaveCount(0);
  expect(await page.evaluate(([x,y])=>{
    const {map,P}=Scene.debug(),at=offset=>map.occ.get(y*map.w+x+offset)?.name;
    return {x:P.x,y:P.y,person:at(1),enemy:at(2),fixture:at(4)};
  },lane)).toEqual({x:x+3,y,person:'Lane Walker',enemy:'Lane Rat',fixture:'Solid post'});
  await page.keyboard.down('ArrowDown');await page.keyboard.down('ArrowRight');
  try{await expect.poll(()=>page.evaluate(()=>Scene.debug().P.fx)).toBeGreaterThan(x+3.2);}finally{await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowDown');}
  expect(await page.evaluate(()=>Scene.debug().P.x)).toBe(x+3);
  await page.evaluate(([x,y])=>Scene.hop(x+17,y),lane);
  await expect(page.locator('#combat-target')).toBeHidden();
  expect(errors).toEqual([]);
});
async function heroVisible(page){
  await expect.poll(()=>page.evaluate(()=>{
    const {P}=Scene.debug(), rect=document.querySelector('#stage').getBoundingClientRect();
    const [px,py]=Scene.projectGround(P.fx+.5,P.fy+.5),x=rect.left+px,foot=rect.top+py;
    return [foot-6,foot-24,foot-40].every(y=>document.elementFromPoint(x,y)?.matches('#stage canvas'));
  })).toBe(true);
}

test('phone controls follow the visible viewport through rotation and browser chrome changes', async ({page}, info) => {
  if (!info.project.use.hasTouch) {
    await page.goto('/index.html?visual_test=1');
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    const {width,height} = page.viewportSize();
    expect(await page.locator('#app').boundingBox()).toEqual({x:0,y:0,width,height});
    await screenshot(page,info,'desktop-title-fit');
    return;
  }
  await page.setViewportSize({width:390,height:720});
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  const portrait = {x:0,y:0,width:390,height:720};
  await expect.poll(()=>page.locator('#app').boundingBox()).toEqual(portrait);
  await expect(page.locator('#title')).toBeVisible();
  const manifestURL = await page.locator('link[rel=manifest]').getAttribute('href');
  const manifestResponse = await page.request.get(manifestURL);
  expect(manifestResponse.ok()).toBe(true);
  expect([undefined,'any']).toContain((await manifestResponse.json()).orientation);
  const world = page.locator('[data-a=worldpick][data-i="1"]');
  await world.tap();
  await expect(world).toHaveAttribute('aria-pressed','true');
  await screenshot(page,info,'phone-portrait-fit');

  await page.setViewportSize({width:812,height:375});
  await expect(page.locator('#title')).toBeVisible();
  // Device emulation doesn't report a notch, Safari toolbars or a real keyboard.
  // Keep layout dimensions fixed while changing just the visible rectangle.
  const resizeVisible = box => page.evaluate(({x,y,width,height}) => {
    const vv = window.visualViewport;
    for (const [key,value] of Object.entries({offsetLeft:x,offsetTop:y,width,height})) {
      Object.defineProperty(vv,key,{configurable:true,value});
    }
    vv.dispatchEvent(new Event('resize'));
  },box);
  const compact = {x:34,y:8,width:700,height:265};
  await resizeVisible(compact);
  await expect.poll(()=>page.locator('#app').boundingBox()).toEqual(compact);
  const frame = page.locator('#title .tt-box');
  const card = await frame.boundingBox();
  expect(card.x).toBeGreaterThanOrEqual(compact.x);
  expect(card.y).toBeGreaterThanOrEqual(compact.y);
  expect(card.x+card.width).toBeLessThanOrEqual(compact.x+compact.width);
  expect(card.y+card.height).toBeLessThanOrEqual(compact.y+compact.height);
  await screenshot(page,info,'phone-compact-title');
  await page.locator('[data-a=newslot]').first().click();
  await chooseCreationAppearance(page,'New Reader',"warrior");
  await page.locator('[data-a=begin]').click();
  await require('./intro-helper').waitForCharacterEntry(page);
  await expect(page.locator('#onboard')).toBeVisible();
  const stage = await page.locator('#stage').boundingBox();
  expect(stage.x).toBeGreaterThanOrEqual(compact.x);
  expect(stage.x+stage.width).toBeLessThanOrEqual(compact.x+compact.width);
  expect(stage.y+stage.height).toBeLessThanOrEqual(compact.y+compact.height);
  await screenshot(page,info,'phone-compact-world');
  const full = {x:0,y:0,width:812,height:375};
  await resizeVisible(full);
  await expect.poll(()=>page.locator('#app').boundingBox()).toEqual(full);
  await expect(page.locator('[data-a=boatskiprescue]')).toBeInViewport({ratio:1});

  // Late portrait geometry used to pin the fixed shell to half the display.
  await resizeVisible({x:0,y:0,width:390,height:720});
  await expect.poll(()=>page.locator('#app').boundingBox()).toEqual(full);
  const skip = page.locator('[data-a=boatskiprescue]'), hit = await skip.boundingBox();
  const point = [hit.x + hit.width / 2, hit.y + hit.height / 2];
  expect(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-a]')?.dataset.a,point)).toBe('boatskiprescue');
  await page.touchscreen.tap(...point);
  await expect(skip).toBeHidden();
});

test('world and HUD taps keep their screen positions after the document scrolls on resume',async({page},info)=>{
  const errors=observeErrors(page);
  if(info.project.use.hasTouch)await page.setViewportSize({width:844,height:390});
  await openDev(page);
  await page.evaluate(()=>{
    const spot=Scene.find(e=>e.fid==='f1-pier');
    Scene.hop(...spot.castAt);
  });
  await expect(page.getByRole('button',{name:'End of the pier',exact:true})).toHaveCount(0);
  const points=await page.evaluate(()=>{
    const pier=Scene.find(e=>e.fid==='f1-pier'),[px,py]=Scene.projectWater(pier.x+.5,pier.y+.5);
    const stage=document.querySelector('#stage').getBoundingClientRect(), map=document.querySelector('#minimap').getBoundingClientRect();
    const stick=document.querySelector('#movement-joystick').getBoundingClientRect();
    return {water:[stage.left+px,stage.top+py],map:[map.x+map.width/2,map.y+map.height/2],stick:[stick.x+stick.width*.76,stick.y+stick.height/2]};
  });
  if(info.project.use.hasTouch){
    const displaced=await page.evaluate(()=>{
      // Reproduce a retained document scroll without moving the browser window.
      const spacer=document.createElement('div');spacer.id='viewport-test-spacer';
      spacer.style.cssText='position:absolute;top:120vh;height:180px;width:1px;pointer-events:none';
      document.body.append(spacer);
      document.scrollingElement.scrollTop=82;
      const displacement=window.scrollY;
      window.dispatchEvent(new Event('pageshow'));
      return displacement;
    });
    expect(displaced).toBe(82);
    await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
    await page.evaluate(()=>document.querySelector('#viewport-test-spacer').remove());
  }
  const tap=([x,y])=>info.project.use.hasTouch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  await page.evaluate(()=>window.addEventListener('pointerdown',event=>{
    const stick=event.target.closest('#movement-joystick');
    window.joystickHit=stick && {mode:stick.dataset.mode,x:parseFloat(stick.style.getPropertyValue('--joy-x')),y:parseFloat(stick.style.getPropertyValue('--joy-y'))};
  },{once:true}));
  await tap(points.stick);
  const hit=await page.evaluate(()=>window.joystickHit);
  expect(hit?.mode).toBe('walk');
  expect(hit.x).toBeGreaterThan(10);
  expect(Math.abs(hit.y)).toBeLessThan(2);
  await tap(points.water);
  await expect(page.locator('#sheet')).toBeHidden();
  const {prepareFishingRod,openPierFishing}=require('./first-day-helper');
  await prepareFishingRod(page);
  await openPierFishing(page);
  await expect(page.locator('[data-a=cast]').first()).toBeVisible();
  await page.locator('.sheet-x').click();
  await expect(page.locator('#sheet')).toBeHidden();
  // WebKit dispatches the tap against the composited frame, which can still
  // contain the dismissed sheet immediately after its DOM becomes hidden.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await page.evaluate(([x,y]) => document.elementFromPoint(x,y)?.closest('#minimap')?.id,points.map)).toBe('minimap');
  await tap(points.map);
  await expect(page.locator('#view .cmap-frame')).toBeVisible();
  await screenshot(page,info,'map-after-document-scroll');
  expect(errors).toEqual([]);
});

test('screen taps select the visible title row after rotation, resume and offline status changes', async ({page}, info) => {
  const touch = info.project.use.hasTouch;
  const pointAt = async (x,y) => touch ? page.touchscreen.tap(x,y) : page.mouse.click(x,y);
  // Hold the worker's status message until the picker is visible and scrolled.
  await page.addInitScript(() => {
    const worker = {postMessage(_msg,ports) { window.reportOfflineReady = () => ports[0].postMessage({
      ready:true, version:document.querySelector('meta[name="brasswake-release"]').content
    }); }};
    Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{
      register:async()=>({}), ready:Promise.resolve({active:worker})
    }});
    window.menuEvents=[];
    for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>{
      window.menuEvents.push({type,action:e.target.closest('[data-a]')?.dataset.a,index:e.target.closest('[data-i]')?.dataset.i,
        x:e.clientX,y:e.clientY,scale:visualViewport.scale,scroll:document.querySelector('.tt-slots')?.scrollTop});
    },true);
  });
  if(touch)await page.setViewportSize({width:390,height:720});
  await page.goto('/index.html');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  if(touch)await page.setViewportSize({width:740,height:320});
  const choices=page.locator('.world-tabs button'), list=page.locator('#title .tt-slots');
  const target=choices.nth(1);
  await target.evaluate(b=>b.scrollIntoView({block:'start'}));
  const before=await target.boundingBox();
  await screenshot(page,info,'title-before-offline-status');
  await page.waitForFunction(()=>typeof window.reportOfflineReady==='function');
  await page.evaluate(()=>window.reportOfflineReady());
  await expect(page.locator('[data-offline-title]')).toHaveText('Ready for offline play');
  const after=await target.boundingBox();
  expect(after.y).toBeCloseTo(before.y,0);
  const press=async(index,x,y)=>{
    const rect=await choices.nth(index).boundingBox();
    const px=Math.round(rect.x+x*rect.width), py=Math.round(rect.y+y*rect.height);
    const hit=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-i]')?.dataset.i,[px,py]);
    expect(hit).toBe(String(index));
    const start=await page.evaluate(()=>window.menuEvents.length);
    await pointAt(px,py);
    await expect(choices.nth(index)).toHaveAttribute('aria-pressed','true');
    expect(await page.evaluate(n=>window.menuEvents.slice(n).filter(e=>e.type==='click').map(e=>e.index),start)).toEqual([String(index)]);
  };
  const pos=await list.evaluate(el=>el.scrollTop);
  expect(pos).toBeGreaterThan(0);
  await press(1,.5,.5);
  expect(await list.evaluate(el=>el.scrollTop)).toBe(pos);
  await press(2,.06,.12);
  await page.evaluate(()=>{window.dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'));});
  await press(0,.93,.86);
  const second=await choices.nth(1).boundingBox(), third=await choices.nth(2).boundingBox();
  await pointAt(Math.round((second.x+second.width+third.x)/2),Math.round(second.y+second.height/2));
  await expect(choices.first()).toHaveAttribute('aria-pressed','true');
  const slots=page.locator('#title [data-a=newslot]');
  await slots.first().evaluate(b=>b.scrollIntoView({block:'center'}));
  const top=await slots.first().boundingBox(), below=await slots.nth(1).boundingBox();
  const middle=Math.round(top.x+top.width/2);
  await pointAt(middle,Math.round((top.y+top.height+below.y)/2));
  await expect(page.locator('#title [data-world-picker]')).toBeVisible();
  await pointAt(middle,Math.floor(top.y+top.height-3));
  await expect(page.locator('#title')).toHaveClass('creating');
  await page.locator('#title [data-a=totitle]').click();
  await screenshot(page,info,'title-coordinate-taps');
  await info.attach('menu-events',{body:JSON.stringify(await page.evaluate(()=>window.menuEvents)),contentType:'application/json'});
});

test('the landscape arrival keeps the player beside readable dialogue',async({page},info)=>{
  const errors=observeErrors(page);
  if(info.project.use.hasTouch)await page.setViewportSize({width:740,height:320});
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().click();
  await chooseCreationAppearance(page,'Landscape Reader',"mage");
  await page.locator('[data-a=begin]').click();
  await require('./intro-helper').waitForCharacterEntry(page);
  await expect(page.locator('#onboard')).toBeVisible();
  await heroVisible(page);
  await page.locator('[data-a=boatskiprescue]').click();
  await expect(page.locator('[data-a=boatname]')).toHaveText('“Landscape Reader.”');
  await expect(page.locator('#onboard .say-name')).toContainText('Tamsin');
  await expect(page.locator('#onboard .say-port')).toBeVisible();
  await expect(page.locator('#onboard .say-port')).toHaveAttribute('src','art/p/named/tamsin.webp');
  await expect.poll(()=>page.locator('#onboard .say-port').evaluate(img=>img.naturalWidth)).toBe(352);
  await expect(page.locator('#onboard .say-text')).toContainText('What’s your name?');
  expect(await page.locator('#onboard .conversation-body').evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(1);
  await expect(page.locator('#onboard .conversation-panel .opts [data-a=boatname]')).toBeInViewport({ratio:1});
  await screenshot(page,info,'tamsin-opening-dialogue');
  await heroVisible(page);
  expect(await page.locator('.boat-paragraph').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(17);
  await screenshot(page,info,'landscape-arrival-character');
  await page.locator('[data-a=boatname]').click();
  await expect(page.locator('[data-a=boathome]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('an optional Hide shortcut survives a device reload beside an existing Technique',async({page},info)=>{
  const errors=observeErrors(page);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().click();
  await chooseCreationAppearance(page,'Shortcut Reader',"warrior");
  await page.locator('[data-a=begin]').click();
  await require('./intro-helper').skipArrival(page,'Shortcut Reader');
  await page.evaluate(()=>{
    __bw.S.sk.swords=70;
    __bw.S.progression.xp=CharacterLevels.table[19].totalXp;
    Techniques.teach(__bw.S,1);
    if(!__bw.Combat.equip('swords.cross-cut',2).ok)throw Error('Could not prepare the existing Technique');
  });
  await expect(page.locator('#combat-bar [data-id=hide]')).toHaveCount(0);
  await page.locator('#combat-bar [data-slot="0"]').click();
  await page.locator('#sheet [data-a=techniquefilter][data-id=utility]').click();
  await page.locator('#sheet [data-technique=hide] summary').click();
  await page.locator('#sheet [data-a=combatequip][data-id=hide]').click();
  await page.locator('#sheet .sheet-x').click();
  await expect(page.locator('#combat-bar [data-slot="0"][data-id=hide]')).toBeVisible();
  await expect(page.locator('#combat-bar [data-slot="2"][data-id="swords.cross-cut"]')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.getByRole('button',{name:/Shortcut Reader/}).click();
  await expect(page.locator('#combat-bar [data-slot="0"][data-id=hide]')).toBeVisible();
  await expect(page.locator('#combat-bar [data-slot="2"][data-id="swords.cross-cut"]')).toBeVisible();
  await screenshot(page,info,'retained-action-slots');
  expect(errors).toEqual([]);
});

test('landscape SQL reference views keep the keyboard and preserve the selected draft through rotation',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:844,height:390});await openDev(page);
  await page.evaluate(()=>{
    Learning.introduce(__bw.A.learning,Learning.CONCEPTS.map(c=>c.id));
    Dev.resources({mana:1,stamina:1});
  });
  await page.locator('#combat-bar [data-id=recover]').click();await expect(page.locator('#sql')).toBeVisible();
  const draft='/* keep my draft */ SELECT name FROM items;';await page.locator('#sql').fill(draft);
  await page.locator('#sql').evaluate(el=>el.setSelectionRange(27,31));
  const context=await page.evaluate(()=>({task:__bw.F.task.sql,hint:__bw.F.hint,fixed:__bw.F.fixed}));
  const tools=page.locator('#fight .battle-query-reference .kbar button');
  async function expectToolColumn(){
    await expect.poll(()=>tools.evaluateAll(buttons=>{
      const boxes=buttons.map(button=>button.getBoundingClientRect());
      const keys=document.querySelector('#fight .battle-query-controls').getBoundingClientRect();
      return boxes.length===3 && boxes.every((box,index)=>
        box.width>=32 && box.height>=32 && box.x===boxes[0].x && box.bottom<=keys.top && (!index || box.y>=boxes[index-1].bottom));
    })).toBe(true);
    for(const tool of await tools.all())await expect(tool).toBeInViewport({ratio:1});
  }
  const keys=page.locator('.battle-query-keys');
  const showKeys=keys.getByRole('button',{name:'Show keys',exact:true});
  await expect(showKeys).toHaveAttribute('aria-expanded','false');
  await expect(keys.locator('.row.r0')).toHaveCount(0);
  const compact=await page.locator('.battle-query-controls').boundingBox();
  await showKeys.click();
  await expect(keys.getByRole('button',{name:'Hide keys',exact:true})).toHaveAttribute('aria-expanded','true');
  expect((await page.locator('.battle-query-controls').boundingBox()).height).toBeGreaterThan(compact.height);
  await expect(page.locator('#sql')).toHaveValue(draft);
  expect(await page.locator('#sql').evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([27,31]);
  await expectToolColumn();
  for(const [label,view] of [['Tables','tables'],['Commands','cmd'],['Help','help']]){
    const tool=page.locator('#kb .kbar').getByRole('button',{name:label,exact:true});
    await tool.click();await expect(page.locator('#kb')).toHaveAttribute('data-view',view);
    await expect(tool).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('.battle-query-keys .row.r0')).toBeVisible();await expect(page.locator('#sql')).toHaveValue(draft);
    expect(await page.locator('#sql').evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([27,31]);
    if(view==='help'){
      const help=page.getByRole('region',{name:'Query help'});
      const lesson=await page.evaluate(()=>{
        const ids=__bw.F.noHint?[]:__bw.F.task.concepts||[];
        const id=ids.find(id=>id!=='select')||'select';
        const {title,body}=Learning.CONCEPTS.find(c=>c.id===id);
        return {title,body:id==='sort'
          ? 'ORDER BY chooses the column that sets the order. DESC puts text from Z to A, numbers from largest to smallest, or dates from newest to oldest. Each row stays together.'
          :body};
      });
      await expect(help.locator('.battle-help-concept h4').first()).toBeInViewport();
      await expect(help.locator('.battle-help-concept h4').first()).toHaveText(lesson.title);
      await expect(help.locator('.battle-help-concept p').first()).toHaveText(lesson.body);
      expect(await page.evaluate(()=>!!__bw.F.readinessHelp)).toBe(false);
    }
    if(view==='tables'||view==='help')await screenshot(page,info,'landscape-'+view);
  }
  if(info.project.use.hasTouch){
    await page.setViewportSize({width:390,height:720});
    await expectToolColumn();
    const sql = page.locator('#sql');
    await expect(sql).toBeInViewport({ratio:1});
    await expect(sql).toHaveValue(draft);
    expect(await sql.evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([27,31]);
    await expect(page.locator('.battle-query-run [data-fn=run]')).toBeInViewport({ratio:1});
    const tables = page.locator('#kb .kbar').getByRole('button',{name:'Tables',exact:true});
    await tables.tap();
    await expect(page.locator('#kb')).toHaveAttribute('data-view','tables');
    await expect(sql).toHaveValue(draft);
    expect(await sql.evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([27,31]);
    expect(await page.evaluate(()=>__bw.F.st)).toBe('prompt');
    await screenshot(page,info,'portrait-sql-tables');
  }
  for(const size of [{width:812,height:375},{width:740,height:320},{width:844,height:390}]){
    await page.setViewportSize(size);await expectToolColumn();await expect(page.locator('#sql')).toHaveValue(draft);
    await expect(page.locator('#app')).not.toHaveAttribute('inert','');
    const run=await page.locator('.battle-query-run [data-fn=run]').boundingBox();
    expect(run.y+run.height).toBeLessThanOrEqual(size.height);
    expect(await page.locator('#fight .battle-question .ask').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(17);
    if(size.height===320)await screenshot(page,info,'landscape-short-sql');
    expect(await page.evaluate(()=>({task:__bw.F.task.sql,hint:__bw.F.hint,fixed:__bw.F.fixed}))).toEqual(context);
  }
  await page.locator('[data-a=combatback]').click();await expect(page.locator('#fight')).toBeHidden();
  await page.locator('#combat-bar [data-id=recover]').click();await expect(page.locator('#sql')).toHaveValue(draft);
  expect(await page.locator('#sql').evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([27,31]);
  await screenshot(page,info,'landscape-keyboard');
  await keys.getByRole('button',{name:'Hide keys',exact:true}).click();
  await expect(keys.locator('.row.r0')).toHaveCount(0);
  await expect(page.locator('#sql')).toHaveValue(draft);
  expect(await page.locator('#sql').evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([27,31]);
  await screenshot(page,info,'landscape-sql-shortcuts');
  expect(errors).toEqual([]);
});

test('battle symbol shortcuts sit beside the centered keyboard and toggle symbols',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:740,height:320});await openDev(page);
  await page.evaluate(()=>{
    Dev.resources({mana:1,stamina:1});
    __bw.A.cmds=Object.fromEntries(Object.keys(Content.CMDS).map(command=>[command,2]));
  });
  const press=locator=>info.project.use.hasTouch?locator.tap():locator.click();
  await press(page.locator('#combat-bar [data-id=recover]'));
  const fight=page.locator('#fight'),sql=fight.locator('#sql');
  const rail=fight.getByRole('group',{name:'SQL symbols'}),keys=fight.locator('.battle-query-keys');
  const select=fight.locator('#klist [data-ins=SELECT]');
  await expect(select).toBeVisible();
  await expect(fight.locator('#klist .li.sy,#klist [data-fn=lsym],#klist [data-ins="="]')).toHaveCount(0);
  await expect(rail.getByRole('button')).toHaveText([',','*',"'",'Symbols']);
  await expect(keys.getByRole('button',{name:'q',exact:true})).toHaveCount(0);
  await press(select);
  await expect(sql).toHaveValue(/^SELECT\s*$/);
  await sql.fill('SELECT name');await sql.evaluate(input=>input.setSelectionRange(input.value.length,input.value.length));
  await press(rail.getByRole('button',{name:'Comma',exact:true}));
  await press(rail.getByRole('button',{name:'Single quote',exact:true}));
  await expect(sql).toHaveValue("SELECT name, '");
  await sql.fill('SELECT replace_me FROM items');await sql.evaluate(input=>input.setSelectionRange(7,17));
  await press(rail.getByRole('button',{name:'Star',exact:true}));
  await expect(sql).toHaveValue(/^SELECT \* +FROM items$/);
  await sql.press('End');
  await sql.pressSequentially('x');
  await expect(sql).toHaveValue(/^SELECT \* +FROM itemsx$/);
  await press(keys.getByRole('button',{name:'Delete',exact:true}));
  await expect(sql).toHaveValue(/^SELECT \* +FROM items$/);
  await press(keys.getByRole('button',{name:'Show keys',exact:true}));
  const position=await keys.boundingBox(), side=await rail.boundingBox();
  expect(side.x+side.width).toBeLessThan(position.x);
  expect(Math.abs(position.x+position.width/2-370)).toBeLessThan(2);
  expect(Math.abs(side.y+side.height-position.y-position.height)).toBeLessThan(2);
  await press(rail.getByRole('button',{name:'Symbols',exact:true}));
  await expect(keys.getByRole('button',{name:'q',exact:true})).toHaveCount(0);
  await expect(keys.getByRole('button',{name:'||',exact:true})).toBeVisible();
  expect(await keys.boundingBox()).toEqual(position);
  await sql.fill('rank');await sql.evaluate(input=>input.setSelectionRange(4,4));
  await press(keys.getByRole('button',{name:'>=',exact:true}));
  await press(keys.getByRole('button',{name:'1',exact:true}));
  await expect(sql).toHaveValue('rank>=1');
  await press(fight.getByRole('button',{name:'Tables',exact:true}));
  await press(rail.getByRole('button',{name:'Letters',exact:true}));
  await expect(keys.getByRole('button',{name:'q',exact:true})).toBeVisible();
  await expect(fight.locator('#kb')).toHaveAttribute('data-view','tables');
  await expect(sql).toHaveValue('rank>=1');
  expect(errors).toEqual([]);
});

async function openRecoveryQuery(page, touch, entryTimeout=45000) {
  const account=fixtureAccount();
  const world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=fixtureCharacter({name:'Reference Reader',mana:1,stamina:1,seen:{fight:1,fprompt:1}});
  await page.addInitScript(save=>{
    localStorage.setItem('brasswake.acct.v10',JSON.stringify(save));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },account);
  await page.goto('/index.html?visual_test=1');
  const play=page.locator('[data-a=playslot]').first();
  if(touch)await play.tap();else await play.click();
  await expect(page.locator('#artload')).toBeHidden({timeout:entryTimeout});
  const recover=page.locator('#combat-bar [data-id=recover]');
  if(touch)await recover.tap();else await recover.click();
}

test('battle Tables browse columns and insert at the selected range',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:844,height:390});
  await openRecoveryQuery(page,info.project.use.hasTouch);
  const fight=page.locator('#fight');
  await expect(fight.locator('#klist').getByRole('heading')).toHaveCount(0);
  await expect(fight.locator('.kbar button')).toHaveCount(3);
  const keyboard=fight.locator('.battle-query-keys'), center=async()=>{const box=await keyboard.boundingBox();return box.x+box.width/2;};
  const showKeys=keyboard.getByRole('button',{name:'Show keys',exact:true});
  if(info.project.use.hasTouch) await showKeys.tap(); else await showKeys.click();
  const initialCenter=await center();
  expect(initialCenter).toBeCloseTo(422,0);
  await fight.getByRole('button',{name:'Tables',exact:true}).click();
  await expect(page.locator('#kb')).toHaveAttribute('data-view','tables');
  const browser=fight.getByRole('region',{name:'Tables and columns'});
  await expect(browser.getByRole('heading',{name:'Tables',exact:true})).toHaveCount(0);
  const questionTables=browser.locator(':scope > .battle-table-entry > [data-schema-table]');
  if(await questionTables.count()===1)await expect(questionTables).toHaveAttribute('open','');
  const table=questionTables.first(), fields=table.locator(':scope > summary');
  if(!await table.evaluate(node=>node.open))await fields.click();
  const name=await table.getAttribute('data-schema-table');
  const column=table.locator('button.li.cl').first();
  const field=(await column.textContent()).trim();
  const draft=`SELECT replace_me FROM ${name}`;
  await page.locator('#sql').fill(draft);
  await page.locator('#sql').evaluate(el=>el.setSelectionRange(7,17));
  await expect(page.locator('#sql')).toHaveValue(draft);
  expect(await page.locator('#sql').evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([7,17]);
  await column.click();
  expect((await page.locator('#sql').inputValue()).replace(/\s+/g,' ').trim()).toBe(`SELECT ${field} FROM ${name}`);
  await expect(table).toHaveAttribute('open','');
  const prefix=`SELECT ${field} FROM `;
  await page.locator('#sql').fill(prefix+'replace_me');
  await page.locator('#sql').evaluate((el,start)=>el.setSelectionRange(start,el.value.length),prefix.length);
  await fields.click();
  const tableName=browser.getByRole('button',{name,exact:true});
  if(info.project.use.hasTouch) await tableName.tap(); else await tableName.click();
  await expect(table).not.toHaveAttribute('open','');
  await screenshot(page,info,'table-name-and-fields');
  await fields.click();
  expect((await page.locator('#sql').inputValue()).trimEnd()).toBe(prefix+name);
  const preview=table.locator('[data-schema-preview]');
  await expect(preview.locator('table')).toHaveCount(0);
  await preview.locator('summary').click();
  await expect(preview.locator('table tbody tr').first()).toBeVisible();
  await page.locator('[data-fn=fmt]').click();await expect(page.locator('#sql')).toHaveValue(/SELECT[\s\S]*FROM/);
  await page.locator('[data-fn=ret]').click();await expect(page.locator('#sql')).toHaveValue(/\n/);
  await expect(page.locator('#kb')).toHaveAttribute('data-view','tables');
  expect(await center()).toBeCloseTo(initialCenter,1);
  await page.locator('[data-fn=sys]').click();await expect(page.locator('#sql')).toHaveAttribute('inputmode','text');
  await expect(preview).toHaveAttribute('open','');
  if(info.project.use.hasTouch){
    await page.locator('[data-fn=sys]').tap();
    const key=keyboard.getByRole('button',{name:'a',exact:true});
    await expect(key).toHaveCSS('touch-action','none');
    await page.locator('#sql').fill('');
    const scale=await page.evaluate(()=>visualViewport.scale);
    await key.tap(); await key.tap();
    await expect(page.locator('#sql')).toHaveValue('aa');
    await page.locator('#sql').tap();
    await expect(page.locator('#sql')).toHaveAttribute('inputmode','none');
    expect(await page.evaluate(()=>visualViewport.scale)).toBe(scale);
    await keyboard.getByRole('button',{name:'s',exact:true}).tap();
    await keyboard.getByRole('button',{name:'d',exact:true}).tap();
    await expect(page.locator('#sql')).toHaveValue(/sd/);
    await keyboard.locator('[data-fn=del]').tap();
    await keyboard.locator('[data-fn=del]').tap();
    await expect(page.locator('#sql')).toHaveValue('aa');
    await page.locator('[data-fn=sys]').tap();
    await expect(page.locator('#sql')).toHaveAttribute('inputmode','text');
    await expect(page.locator('#sql')).toBeFocused();
    await page.evaluate(()=>{
      Object.defineProperty(visualViewport,'height',{configurable:true,value:160});
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await expect(page.locator('#app')).toHaveClass(/native-keyboard/);
    const run=await fight.getByRole('button',{name:'Run',exact:true}).boundingBox();
    expect(run.y+run.height).toBeLessThanOrEqual(160);
    await expect(fight.getByRole('button',{name:'Tables',exact:true})).toBeVisible();
    await screenshot(page,info,'native-keyboard-space');
    const keyboardPan=await page.evaluate(()=>{
      const spacer=document.createElement('div');
      spacer.id='keyboard-pan-spacer';spacer.style.cssText='position:absolute;top:120vh;height:180px;width:1px;pointer-events:none';
      document.body.append(spacer);
      document.scrollingElement.scrollTop=64;
      return window.scrollY;
    });
    expect(keyboardPan).toBe(64);
    await expect.poll(()=>page.locator('#app').boundingBox()).toMatchObject({y:0,height:160});
    expect(await page.evaluate(()=>window.scrollY)).toBe(64);
    await page.evaluate(()=>{
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await expect(page.locator('#sql')).toHaveValue('aa');
    await expect(preview).toHaveAttribute('open','');
    await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
    await page.evaluate(()=>document.querySelector('#keyboard-pan-spacer').remove());
    await page.locator('[data-fn=sys]').tap();
    await expect(page.locator('#sql')).toHaveAttribute('inputmode','none');
  }
  await expect(fight.getByRole('button',{name:'Run',exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});

test('native SQL keyboard leaves the question, editor and reference controls usable at phone sizes', async ({page}, info) => {
  test.skip(!info.project.use.hasTouch, 'Exercises the coarse-pointer phone shell');
  test.setTimeout(120000);
  await openRecoveryQuery(page,true,90000);
  const fight=page.locator('#fight');
  const sql=fight.locator('#sql');
  await fight.locator('[data-fn=sys]').tap();
  await expect(sql).toBeFocused();
  await sql.pressSequentially('SELECT 17');
  await sql.press('ArrowLeft');
  for(const {width,height,visible,top} of [
    {width:390,height:844,visible:320,top:35},
    {width:844,height:390,visible:138,top:17},
    {width:390,height:720,visible:265,top:0}
  ]) {
    await page.setViewportSize({width,height});
    await page.evaluate(({visible,top})=>{
      Object.defineProperty(visualViewport,'height',{configurable:true,value:visible});
      Object.defineProperty(visualViewport,'offsetTop',{configurable:true,value:top});
      visualViewport.dispatchEvent(new Event('resize'));
    },{visible,top});
    await expect(page.locator('#app')).toHaveClass(/native-keyboard/);
    const control = label => fight.getByRole('button',{name:label,exact:true});
    const selectors = [fight.locator('.battle-question'),sql,control('Commands'),control('Tables'),control('Help'),control('Run')];
    const visibleHeight = async locator => locator.evaluate(el=>{
      const r=el.getBoundingClientRect(), v=visualViewport;
      let top=Math.max(r.top,v.offsetTop), bottom=Math.min(r.bottom,v.offsetTop+v.height);
      for(let parent=el.parentElement;parent;parent=parent.parentElement){
        if(getComputedStyle(parent).overflowY==='visible')continue;
        const clip=parent.getBoundingClientRect();
        top=Math.max(top,clip.top);bottom=Math.min(bottom,clip.bottom);
      }
      return Math.max(0,Math.round(bottom-top));
    });
    const reach=await Promise.all(selectors.map(visibleHeight));
    await screenshot(page,info,`native-sql-${width}x${height}`);
    expect.soft(Math.min(...reach),`Question, editor, Commands, Tables, Help and Run at ${width}×${height}: ${reach}`).toBeGreaterThanOrEqual(24);
    await control('Tables').tap();
    await expect(fight.getByRole('region',{name:'Tables and columns'})).toBeVisible();
    await expect(sql).toBeFocused();
    await control('Help').tap();
    await expect(fight.getByRole('region',{name:'Query help'})).toBeVisible();
    await expect(sql).toBeFocused();
    await expect(sql).toHaveValue('SELECT 17');
    expect(await sql.evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([8,8]);
  }
  await page.evaluate(()=>{
    delete visualViewport.height;
    delete visualViewport.offsetTop;
    visualViewport.dispatchEvent(new Event('resize'));
  });
  await expect(page.locator('#app')).not.toHaveClass(/native-keyboard/);
});

test('Compact character views group skills and show technique requirements',async({page})=>{
  await page.setViewportSize({width:844,height:390});await openDev(page);
  await page.evaluate(()=>{
    Dev.grant({slot:'weapon',weapon:'archery',equip:true});
    Dev.skills({archery:40});
    Techniques.learn(__bw.S,'archery.full-draw');
    Techniques.learn(__bw.S,'archery.pinning-shot');
  });
  const view=page.locator('#view');
  await page.locator('#nav [data-t=hero]').click();
  await expect(view.locator('.skill-category h3')).toHaveText(['Combat','Magic','Crafting & Gathering','Thievery']);
  const skillIds=await view.locator('.skill-category [data-a=progressdetail]').evaluateAll(rows=>rows.map(row=>row.dataset.id).sort());
  expect(skillIds).toEqual(await page.evaluate(()=>Progression.skills.map(([id])=>id).sort()));
  await view.locator('.skill-category [data-id=eval]').click();
  await expect(page.locator('#sheet').getByRole('heading',{name:'Evaluating Intelligence'})).toBeVisible();
  await page.locator('#sheet .sheet-x').click();
  await view.getByRole('button',{name:'Techniques',exact:true}).click();
  await expect(view.getByRole('button',{name:'Archery',pressed:true})).toBeVisible();
  const entries=view.locator('.technique-entry');
  expect(await entries.evaluateAll(rows=>rows.map(row=>row.dataset.technique))).toEqual(['archery.pinning-shot','archery.full-draw']);
  await expect(view.locator('[data-technique="archery.true-shot"]')).toHaveCount(0);
  await expect(entries.first()).toContainText('Archery 40/60');
  await expect(entries.first()).toHaveClass(/skill-locked/);
  await expect(entries.first().locator('[aria-label="Skill requirement unmet"]')).toBeVisible();
  await entries.first().locator('summary').click();
  await expect(entries.first().locator('.technique-detail')).toContainText('Requires Archery 60');
  await expect(entries.first().locator('[data-a=combatequip]')).toBeDisabled();
  await page.evaluate(()=>Dev.skills({archery:60}));
  await expect(entries.first()).toContainText('Archery 60/60');
  await expect(entries.first().locator('[aria-label="Skill requirement unmet"]')).toHaveCount(0);
  await entries.first().locator('summary').click();
  await expect(entries.first().locator('[data-a=combatequip]')).toBeEnabled();
  await view.getByRole('button',{name:'Utility',exact:true}).click();
  await expect(entries).toHaveCount(1);
  await expect(entries.first()).toContainText('Hide');
});

test('Technique Book equips exactly four stable slots across weapon and spell disciplines',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:1280,height:800});await openDev(page);
  // Prepare learned knowledge; earned dojo learning is covered by the gameplay suite.
  await page.evaluate(()=>{Dev.grant({slot:'weapon',weapon:'swords',equip:true});Dev.skills({swords:70,magery:70});Techniques.teach(__bw.S,1);Techniques.teach(__bw.S,2);__bw.S.scr['tech:magery.unwrite']=1;__bw.render();});
  await page.locator('#nav [data-t=hero]').click();if(await page.locator('[data-a=coachok]').isVisible())await page.locator('[data-a=coachok]').click();
  await page.locator('#view [data-a=skilltab][data-id=techniques]').click();await expect(page.locator('.technique-position')).toHaveCount(4);
  const ids=await page.evaluate(()=>__bw.Combat.snapshot().techniques.filter(t=>t.learned&&t.requirement<=70&&['swords','magery'].includes(t.discipline)).slice(0,4).map(t=>t.id));
  // Choose two weapon techniques and two spells, rather than relying on catalog ordering.
  const mixed=await page.evaluate(()=>['swords','magery'].flatMap(d=>__bw.Combat.snapshot().techniques.filter(t=>t.learned&&t.requirement<=70&&t.discipline===d).slice(0,2).map(t=>t.id)));
  expect(ids.length).toBeGreaterThanOrEqual(4);expect(mixed).toHaveLength(4);
  for(let slot=0;slot<4;slot++){
    await page.locator(`[data-a=techniqueslot][data-slot="${slot}"]`).click();
    await page.locator(`[data-a=techniquefilter][data-id=${mixed[slot].split('.')[0]}]`).click();
    await page.locator(`[data-technique="${mixed[slot]}"] summary`).click();
    await page.locator(`[data-a=combatequip][data-id="${mixed[slot]}"]`).click();
  }
  expect(await page.evaluate(()=>__bw.Combat.snapshot().loadout.map(t=>t?.id))).toEqual(mixed);
  await expect(page.locator('.technique-position').filter({hasNotText:'Empty'})).toHaveCount(4);await screenshot(page,info,'technique-book-mixed');
  await page.locator('#view .pclose').click();
  await expect(page.locator('.combat-techniques .combat-action')).toHaveCount(4);await screenshot(page,info,'desktop-four-techniques');
  await expect(page.locator('#combat-bar .combat-action:not([data-id=""]) .ico.none')).toHaveCount(0);
  await page.setViewportSize({width:844,height:390});await expect(page.locator('.combat-techniques .combat-action')).toHaveCount(4);await screenshot(page,info,'landscape-four-techniques');
  // Prepare a rare teaching document; its random earning path is gameplay-owned.
  await page.setViewportSize({width:812,height:375});await page.locator('#nav [data-t=bag]').click();
  await page.locator('[data-a=scrollinfo][data-k="tech:magery.unwrite"]').click();
  await expect(page.locator('#sheet')).toContainText('Magery 95');await expect(page.locator('#sheet')).toContainText('+2 Circles above the opponent');
  await expect(page.locator('#sheet')).not.toContainText('VIII Circle');
  await page.getByRole('button',{name:'Add to the Technique Book',exact:true}).click();
  expect(await page.evaluate(()=>!!__bw.S.techniques.learned['magery.unwrite'])).toBe(true);
  await page.locator('#nav [data-t=hero]').click();await page.locator('#view [data-a=skilltab][data-id=techniques]').click();
  await page.locator('[data-a=techniquefilter][data-id=magery]').click();
  const rare=page.locator('[data-technique="magery.unwrite"]');await rare.locator('summary').click();await expect(rare.locator('[data-a=combatequip]')).toBeDisabled();
  expect(await page.evaluate(()=>__bw.Combat.snapshot().loadout.map(t=>t?.id))).toEqual(mixed);
  await screenshot(page,info,'rare-technique-book-phone');expect(errors).toEqual([]);
});

test('rotation releases held movement instead of replaying the old input on the new layout',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:844,height:390});await openDev(page);
  await page.keyboard.down('w');await page.waitForTimeout(160);
  await page.setViewportSize({width:390,height:720});
  await expect.poll(()=>page.evaluate(()=>!!Scene.debug().P.manual)).toBe(false);
  const stopped=await page.evaluate(()=>Scene.pos());await page.waitForTimeout(250);
  const after=await page.evaluate(()=>Scene.pos());expect(Math.hypot(after[0]-stopped[0],after[1]-stopped[1])).toBeLessThan(.05);
  await page.keyboard.up('w');
  if(info.project.use.hasTouch){
    await expect.poll(()=>page.locator('#app').boundingBox()).toEqual({x:0,y:0,width:390,height:720});
    await heroVisible(page);
    await expect(page.locator('#movement-joystick')).toHaveAttribute('aria-disabled','false');
    const minimap = page.locator('#minimap');
    await expect(minimap).toBeInViewport({ratio:1});
    const joystick = await page.locator('#movement-joystick').boundingBox();
    const actions = await page.locator('#combat-bar').boundingBox();
    expect(joystick.y + joystick.height).toBeLessThan(actions.y);
    const valuesFit = await page.locator('#hud .hpbar b').evaluateAll(values =>
      values.length === 3 && values.every(value => value.scrollWidth <= value.clientWidth));
    expect(valuesFit).toBe(true);
    await screenshot(page,info,'portrait-world');
    await minimap.tap();
    await expect(page.locator('#view .cmap-frame')).toBeVisible();
    await page.locator('#view .pclose').tap();
    await expect(page.locator('#view')).toBeHidden();
    await page.evaluate(()=>{
      Object.defineProperty(visualViewport,'width',{configurable:true,value:390});
      Object.defineProperty(visualViewport,'height',{configurable:true,value:720});
    });
    await page.setViewportSize({width:844,height:390});
    await expect.poll(()=>page.locator('#app').boundingBox()).toEqual({x:0,y:0,width:844,height:390});
    const aligned = () => page.locator('#stage').evaluate(stage=>{
      const rect=stage.getBoundingClientRect(), overlay=stage.querySelector('canvas.over');
      return Math.abs(rect.width-overlay.width/Math.min(3,devicePixelRatio))<1 &&
        Math.abs(rect.height-overlay.height/Math.min(3,devicePixelRatio))<1;
    });
    await expect.poll(aligned).toBe(true);
    await screenshot(page,info,'world-after-portrait-to-landscape');
    const map = await page.locator('#minimap').boundingBox();
    await page.touchscreen.tap(map.x+map.width/2,map.y+map.height/2);
    await expect(page.locator('#view .cmap-frame')).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('the full-screen query covers the world and preserves actor positions on rotation',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:844,height:390});await openDev(page);
  await page.evaluate(()=>{
    Dev.grant({weapon:'magery'});
    const ids=Dev.spawn({monster:'b102',count:3});
    for(const id of ids){Dev.battle(id);if(__bw.Combat.snapshot().actions.some(a=>a.id==='basic.magery'&&a.ready))return;}
    throw Error('No prepared creature has a clear casting approach.');
  });
  await openRequiredBasic(page,page.locator('#combat-bar [data-id="basic.magery"]'));await expect(page.locator('#sql')).toBeVisible();
  const actors=()=>page.evaluate(()=>{const d=Scene.debug(),e=__bw.F.ent;return [[d.P.fx,d.P.fy],[e.fx??e.x,e.fy??e.y]];});
  const initial=await actors();
  for(const size of [{width:844,height:390},{width:812,height:375},{width:740,height:320}]){
    await page.setViewportSize(size);
    const panel=await page.locator('#fight').boundingBox();
    expect(panel.x).toBeLessThanOrEqual(1);
    expect(panel.y).toBeLessThanOrEqual(1);
    expect(panel.x+panel.width).toBeGreaterThanOrEqual(size.width-1);
    expect(panel.y+panel.height).toBeGreaterThanOrEqual(size.height-1);
    await expect(page.locator('#hud .hud-resources')).toBeHidden();
    await expect(page.locator('#kb [data-fn=run]')).toBeInViewport({ratio:1});
    expect(await actors()).toEqual(initial);
  }
  await screenshot(page,info,'landscape-paused-world');expect(errors).toEqual([]);
});

// A query may open immediately after entering a scene while its visual fade is
// still black. Presentation must finish without advancing the paused world.
test('scene arrival becomes visible while SQL keeps both actors paused',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:844,height:390});await openDev(page);
  await page.evaluate(()=>{Dev.teleport({region:1});Dev.resources({mana:1,stamina:1});__bw.Combat.begin('recover');});
  await expect(page.locator('#sql')).toBeVisible();
  const before=await page.evaluate(()=>({p:[Scene.debug().P.fx,Scene.debug().P.fy],clock:Scene.tacticalTime()}));
  await expect.poll(()=>page.locator('#stage canvas.game').evaluate(cv=>{const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let bright=0,total=0;for(let i=0;i<d.length;i+=64){total++;if(d[i]+d[i+1]+d[i+2]>90)bright++;}return bright/total;}),{timeout:15000}).toBeGreaterThan(.2);
  expect(await page.evaluate(()=>({p:[Scene.debug().P.fx,Scene.debug().P.fy],clock:Scene.tacticalTime()}))).toEqual(before);
  await screenshot(page,info,'paused-arrival-visible');expect(errors).toEqual([]);
});

test('resolved support actions leave menus and nearby dialogue usable without resetting recovery',async({page},info)=>{
  const errors=observeErrors(page);await openDev(page);
  await page.evaluate(()=>{const e=Scene.find(e=>e.kind==='npc'&&e.r===1&&e.i===1),m=Scene.debug().map;const at=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));if(!at)throw Error('No dialogue approach');Scene.hop(...at);Dev.resources({mana:1,stamina:1});});
  const recover=async()=>{await page.waitForFunction(()=>__bw.Combat.descriptor('recover').ready);await page.locator('#combat-bar [data-id=recover]').click();await page.locator('#sql').fill(await page.evaluate(()=>__bw.F.task.sql));await page.locator('#kb [data-fn=run]').click();await page.waitForFunction(()=>__bw.F?.live&&__bw.F.st==='after');};
  await recover();expect(await page.evaluate(()=>__bw.Combat.snapshot().recovery.remaining)).toBeGreaterThan(0);
  await page.locator('#nav [data-t=hero]').click();await expect(page.locator('#nav [data-t=hero]')).toHaveAttribute('aria-current','page');expect(await page.evaluate(()=>__bw.F)).toBeNull();
  const paused=await page.evaluate(()=>__bw.Combat.snapshot().recovery.remaining);expect(paused).toBeGreaterThan(0);await page.waitForTimeout(300);expect(await page.evaluate(()=>__bw.Combat.snapshot().recovery.remaining)).toBe(paused);
  await page.locator('#view .pclose').click();await recover();await expect(page.locator('#world-contact')).toContainText('Pim');await page.locator('#world-contact').click();await expect(page.locator('#say')).toBeVisible();expect(await page.evaluate(()=>__bw.F)).toBeNull();
  for(const id of ['hp','mana','stamina'])await expect(page.locator('#hud [data-resource='+id+'] [role=meter]')).toBeVisible();
  await screenshot(page,info,'resolved-action-dialogue');expect(errors).toEqual([]);
});

test('phone HUD keeps the world full width and the action quadrant clear of both cutout positions',async({page},info)=>{
  if(!info.project.use.hasTouch){
    await openDev(page);
    const stage=page.locator('#stage');
    await expect(stage).toBeVisible();
    expect((await stage.boundingBox()).width).toBe(page.viewportSize().width-2);
    await expect(page.locator('#top')).toHaveCSS('padding-top','0px');
    await expect(page.locator('#app')).not.toHaveClass(/ios-standalone/);
    await screenshot(page,info,'desktop-hud-unchanged');
    return;
  }
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'standalone',{value:true,configurable:true});
    Object.defineProperty(window,'orientation',{value:0,configurable:true,writable:true});
  });
  await openDev(page);
  // Browser engines on desktop have zero hardware insets. Supply only the
  // geometry and standalone signal. Use the real stylesheet and layout logic.
  await page.addStyleTag({content:`
    @media (orientation:landscape) {
      #app { --edge-left:47px; --edge-right:47px; --home-gap:21px; }
    }
    @media (orientation:portrait) { #app { --home-gap:34px; } }
  `});
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content',/viewport-fit=cover/);
  const top=page.locator('#top'),bar=page.locator('#combat-bar');
  await expect(bar).toBeVisible();
  await expect.poll(async()=>Math.round((await top.boundingBox()).y)).toBe(24);
  const rect=await bar.boundingBox();
  expect(844-rect.y-rect.height).toBeGreaterThanOrEqual(34);
  expect(844-rect.y-rect.height).toBeLessThanOrEqual(38);
  await screenshot(page,info,'phone-hud-standalone');
  for(const angle of [90,-90]){
    await page.evaluate(a=>{window.orientation=a;window.dispatchEvent(new Event('orientationchange'));},angle);
    await page.setViewportSize({width:844,height:390});
    await expect.poll(()=>page.evaluate(()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const stage=box('#stage'),rail=box('#combat-bar'),nav=box('.nav-destinations');
      const cells=[...document.querySelectorAll('.nav-destinations button')].map(node=>node.getBoundingClientRect());
      return {full:stage.x===0&&stage.width===844,safe:box('#minimap').x>=47&&box('.movement-joystick').x>=47,
        edge:Math.round(844-rail.right),aligned:Math.abs(rail.right-nav.right)<1&&rail.bottom<=nav.top&&nav.bottom<=369,
        quadrant:cells.length===4&&cells[0].top===cells[1].top&&cells[0].left===cells[2].left&&cells[2].top>=cells[0].bottom,
        reachable:[...document.querySelectorAll('.nav-destinations button,#combat-bar .combat-action')].every(node=>{
          const r=node.getBoundingClientRect();
          return r.width>=44&&r.height>=44&&node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })};
    })).toEqual({full:true,safe:true,edge:angle===90?16:53,aligned:true,quadrant:true,reachable:true});
    await screenshot(page,info,angle===90?'phone-hud-right':'phone-hud-cutout');
    await page.locator('.nav-destinations [data-t=bag]').tap();
    const close=page.locator('#view .view-close [data-a=tab]').first();
    await expect(close).toBeVisible();
    const r=await close.boundingBox();
    expect(r.x+r.width).toBeLessThanOrEqual(797);
    await close.tap();
  }
  await page.setViewportSize({width:390,height:720});
  await expect.poll(async()=>Math.round((await top.boundingBox()).y)).toBe(24);
  await expect(bar).toBeInViewport({ratio:1});
});
