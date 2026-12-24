const {practiceEntry}=require('./practice-entry');
const {registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage} = require('./menu-helpers');
const {chooseCreationAppearance, sessionAction, sessionField, sessionPage, backSession}=require('./session-ui');
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot,waitForWorldRequests}=require('./flow');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const {openRequiredBasic,submitCombatQuery}=require('./dungeon-helper');

async function openDev(page){
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(()=>window.Dev||document.documentElement.dataset.devError,null,{timeout:45000});
  expect(await page.evaluate(()=>document.documentElement.dataset.devError)).toBeUndefined();
}
test('exploration menus fit the action rail and the Ledger preserves a reading session',async({page},info)=>{
  await openDev(page);
  const nav=page.locator('#nav'), view=registeredPage(page, 'ledger.progress'), gear=nav.getByRole('button',{name:'Settings'});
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
  for(const [name, id] of [['Bag','bag.items'],['Character','character'],['Settings','settings'],['Journal','journal']]){
    const trigger=nav.getByRole('button',{name,exact:true}), destination=registeredPage(page,id);
    await trigger.click();
    await expect(destination.getByRole('heading',{name,exact:true})).toBeVisible();
    if(name==='Character') await expect(destination.getByRole('button',{name:'Skills',exact:true})).toHaveAttribute('aria-current','true');
    await closeRegisteredPage(destination);
    await expect(trigger).toBeFocused();
  }
  await nav.getByRole('button',{name:'Ledger'}).click();
  await selectRegisteredSection(view, 'lessons', 'ledger.section');
  await expect(view.locator('#sql,#kb')).toHaveCount(0);
  await screenshot(page,info,'ledger-lessons');
  const sandbox=view.locator('[data-registered-activity="sandbox"]');
  const sql=sandbox.locator('#sql');
  const result=sandbox.locator('#con-out td').first();
  await selectRegisteredSection(view, 'sandbox', 'ledger.section', sandbox);
  await expect(sql).toBeVisible();
  await sql.fill('SELECT 17 AS result');
  await sandbox.getByRole('button',{name:'Run',exact:true}).click();
  await expect(result).toHaveText('17');
  await sql.evaluate(input=>input.setSelectionRange(7,9));
  await closeRegisteredPage(view);
  await nav.getByRole('button',{name:'Ledger'}).click();
  await selectRegisteredSection(view, 'sandbox', 'ledger.section', sandbox);
  await expect(sql).toHaveValue('SELECT 17 AS result');
  await expect(result).toHaveText('17');
  const browse=view.getByRole('button',{name:'Browse tables',exact:true});
  await browse.click();
  const tables=registeredPage(page,'ledger.sandbox.tables');
  await expect(tables.getByRole('heading',{name:'Tables',exact:true})).toBeVisible();
  await expect(page.locator('#sql:visible,#kb:visible')).toHaveCount(0);
  const orders=tables.getByRole('button',{name:'orders',exact:true});
  await orders.click();
  const reference=registeredPage(page,'ledger.sandbox.table');
  await expect(reference.getByRole('heading',{name:'orders',exact:true})).toBeVisible();
  await expect(reference.getByRole('columnheader',{name:'order_id',exact:true})).toBeVisible();
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await reference.getByRole('button',{name:'Back',exact:true}).click();
  await expect(orders).toBeFocused();
  await tables.getByRole('button',{name:'Back',exact:true}).click();
  await expect(browse).toBeFocused();
  await expect(sql).toHaveValue('SELECT 17 AS result');
  expect(await sql.evaluate(input=>[input.selectionStart,input.selectionEnd])).toEqual([7,9]);
  await expect(result).toHaveText('17');
  await closeRegisteredPage(view);
  await expect(page.locator('#sql,#kb')).toHaveCount(0);
  await nav.getByRole('button',{name:'Ledger'}).click();
  await selectRegisteredSection(view, 'lessons', 'ledger.section');
  await expect(page.locator('#sql:visible,#kb:visible')).toHaveCount(0);
});
test('creature nameplates stay selectable and players cross occupied actor cells',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:844,height:390});await openDev(page);
  const lane=await page.evaluate(()=>{
    const {map}=Scene.debug(), dock=Scene.spots().dock;
    for(let dx=4;dx<32;dx++)for(let dy=-8;dy<=8;dy++){
      const x=dock[0]+dx,y=dock[1]+dy;
      const clear=(a,b)=>!map.solid[b*map.w+a]&&!map.occ.has(b*map.w+a)&&map.seen[b*map.w+a]&&map.t[b*map.w+a]!==4;
      if(![0,1,2,3,4].every(i=>clear(x+i,y))||!clear(x+2,y+1)||!clear(x+2,y+4))continue;
      Scene.hop(x,y);
      Scene.hallAdd({kind:'folk',name:'Lane Walker',x:x+1,y});
      Scene.hallAdd({kind:'mon',name:'Lane Rat',inst:{tpl:'b101'},x:x+2,y});
      Scene.hallAdd({kind:'mon',name:'Lane Gull',inst:{tpl:'b102'},x:x+2,y:y+4});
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
  await expect(rat.locator('.creature-health')).toBeVisible();
  await expect(gull.locator('.creature-health')).toBeHidden();
  expect(await page.evaluate(()=>{
    const {target,active}=__bw.Combat.snapshot();
    return {active,approaching:Scene.approaching(target.id),fight:!!__bw.F,full:target.hp===target.max};
  })).toEqual({active:false,approaching:false,fight:false,full:true});
  await screenshot(page,info,'landscape-selected-creature');
  const anchors=await page.evaluate(([x,y])=>{
    const a=Scene.find(e=>e.name==='Lane Rat'), b=Scene.find(e=>e.name==='Lane Gull');
    Scene.hallMove(b,x+2,y+1);
    // Use fractional world movement to place the two living labels in a crowd.
    b.fy=a.fy+.25;
    Scene.debug().draw();
    const {cam,zoom}=Scene.debug(),stage=document.querySelector('#stage').getBoundingClientRect();
    const metrics=e=>{
      const button=document.querySelector('.creature-plate[data-creature-id="'+e.id+'"]');
      const rect=button.getBoundingClientRect();
      return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,
        dx:(rect.left+rect.right)/2-stage.left-(e.rendered.headX-cam.x)*zoom,
        dy:rect.bottom-stage.top-(e.rendered.topY-cam.y)*zoom,
        weight:getComputedStyle(button).fontWeight};
    };
    return [metrics(a),metrics(b)];
  },lane);
  expect(anchors[0].left).toBeLessThan(anchors[1].right);
  expect(anchors[1].left).toBeLessThan(anchors[0].right);
  // The natural head anchors overlap. Keep the selected plate at its
  // head, and require the other to take the first free 26px lane.
  const [selected,neighbor]=anchors;
  const natural=neighbor.bottom-neighbor.dy;
  expect(natural).toBeGreaterThan(selected.top);
  expect(natural-(neighbor.bottom-neighbor.top)).toBeLessThan(selected.bottom);
  const rise=26*Math.ceil((Math.round(natural)-selected.top)/26);
  expect([26,52]).toContain(rise);
  expect(neighbor.bottom).toBeLessThanOrEqual(selected.top);
  for(const label of anchors){
    expect(Math.abs(label.dx)).toBeLessThanOrEqual(1);
    expect(Math.abs(label.dy+(label===neighbor?rise:0))).toBeLessThanOrEqual(1);
  }
  expect(anchors.map(label=>label.weight)).toEqual(['700','400']);
  await gull.press('Enter');await expect(gull).toHaveAttribute('aria-pressed','true');
  await page.evaluate(([x,y])=>Scene.hallMove(Scene.find(e=>e.name==='Lane Gull'),x+2,y+4),lane);
  await expect(gull).toHaveAttribute('aria-pressed','true');
  await rat.press('Enter');await expect(rat).toHaveAttribute('aria-pressed','true');
  // Ignore a stale button activation after its creature leaves visibility.
  await gull.evaluate(button=>{
    const actor=Scene.find(e=>e.id===button.dataset.creatureId);
    actor.hidden=true;
    try{button.click();}finally{actor.hidden=false;}
  });
  await expect(rat).toHaveAttribute('aria-pressed','true');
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
  const roster = sessionPage(page, 'start.world');
  await expect(roster).toBeVisible();
  const manifestURL = await page.locator('link[rel=manifest]').getAttribute('href');
  const manifestResponse = await page.request.get(manifestURL);
  expect(manifestResponse.ok()).toBe(true);
  expect([undefined,'any']).toContain((await manifestResponse.json()).orientation);
  const world = roster.locator('[data-menu-section="world-2"]');
  await world.tap();
  await expect(world).toHaveAttribute('aria-current','true');
  await screenshot(page,info,'phone-portrait-fit');

  await page.setViewportSize({width:812,height:375});
  await expect(roster).toBeVisible();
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
  const frame = roster;
  const card = await frame.boundingBox();
  expect(card.x).toBeGreaterThanOrEqual(compact.x);
  expect(card.y).toBeGreaterThanOrEqual(compact.y);
  expect(card.x+card.width).toBeLessThanOrEqual(compact.x+compact.width);
  expect(card.y+card.height).toBeLessThanOrEqual(compact.y+compact.height);
  await screenshot(page,info,'phone-compact-title');
  await sessionAction(page, 'new').first().click();
  const name = sessionField(page,'name');
  await name.focus();
  await resizeVisible({...compact,height:94});
  await expect(name).toBeFocused();
  await expect.poll(()=>name.evaluate(field=>{
    const box=field.getBoundingClientRect();
    const viewport=window.visualViewport;
    return box.top>=viewport.offsetTop && box.bottom<=viewport.offsetTop+viewport.height &&
      document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===field;
  })).toBe(true);
  await screenshot(page,info,'phone-compact-creation-field');
  await resizeVisible(compact);
  await chooseCreationAppearance(page,'New Reader',"warrior");
  await sessionAction(page, 'begin').click();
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
  await expect(page.locator('#registered-menu [data-menu-page]:visible:not([inert])')).toHaveCount(0);
  const {prepareFishingRod,openPierFishing}=require('./first-day-helper');
  await prepareFishingRod(page);
  await openPierFishing(page);
  const practice = registeredPage(page,'fishing.practice');
  await expect(practice.getByRole('heading',{name:'SQL practice and salvage',exact:true})).toBeVisible();
  await expect(practice.locator('button[data-menu-action="fishing.practiceCast"]').first()).toBeVisible();
  await closeRegisteredPage(practice);
  // WebKit can still hit the dismissed panel until it composites the next frame.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await page.evaluate(([x,y]) => document.elementFromPoint(x,y)?.closest('#minimap')?.id,points.map)).toBe('minimap');
  await tap(points.map);
  await expect(registeredPage(page,'map').locator('.cmap-frame')).toBeVisible();
  await screenshot(page,info,'map-after-document-scroll');
  expect(errors).toEqual([]);
});

async function actionLayout(actions,{width,height}) {
  const layout=await actions.evaluateAll(buttons=>buttons.map(button=>{
    const box=button.getBoundingClientRect();
    const style=getComputedStyle(button);
    const left=box.left+parseFloat(style.borderLeftWidth);
    const right=box.right-parseFloat(style.borderRightWidth);
    const text=button.querySelector('.menu-ui-action-label').firstChild;
    const words=Array.from(text.textContent.matchAll(/\S+/g),word=>{
      const range=document.createRange();
      range.setStart(text,word.index);
      range.setEnd(text,word.index+word[0].length);
      const [fragment,...rest]=range.getClientRects();
      return fragment && !rest.length && fragment.left>=left-.5 && fragment.right<=right+.5;
    });
    return {label:text.textContent,width:box.width,height:box.height,top:box.top,bottom:box.bottom,
      contained:words.length>0 && words.every(Boolean) && button.scrollWidth<=button.clientWidth,
      hit:button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))};
  }));
  for(const box of layout){
    const label=width+'px · '+box.label;
    expect(box.contained,label).toBe(true);
    expect(box.hit,label).toBe(true);
    expect(box.top,label).toBeGreaterThanOrEqual(0);
    expect(box.bottom,label).toBeLessThanOrEqual(height);
    expect(box.width,label).toBeGreaterThanOrEqual(44);
    expect(box.height,label).toBeGreaterThanOrEqual(44);
    expect(box.width,label).toBeCloseTo(layout[0].width,0);
    expect(box.height,label).toBeCloseTo(layout[0].height,0);
  }
  return layout;
}

test('registered point controls fit the viewport and preserve visible keyboard focus',async({page},info)=>{
  await page.setViewportSize({width:390,height:720});
  await openDev(page);
  await page.evaluate(()=>{
    __bw.S.progression.xp=CharacterLevels.table[5].totalXp;
    __bw.render();
  });
  await page.locator('#nav [data-t="hero"]').press('Enter');
  const character=registeredPage(page,'character');
  await registeredAction(character,'character.inspect','swords').press('Enter');
  const detail=registeredPage(page,'character.detail');
  const heading=detail.getByRole('heading',{name:'Swordsmanship',exact:true});
  const field=detail.getByRole('spinbutton',{name:'Points to invest',exact:true});
  const close=detail.getByRole('button',{name:'Close',exact:true});
  await expect(heading).toBeFocused();
  expect(await heading.evaluate(el=>el.matches(':focus-visible'))).toBe(true);
  await expect(heading).toHaveCSS('outline-style','none');
  expect(await heading.evaluate(el=>getComputedStyle(el.parentElement,'::after').borderBottomWidth)).toBe('2px');
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await expect(close).toHaveCSS('outline-width','2px');
  await registeredAction(detail,'character.command','add-point').click();
  await expect(detail).toContainText('1 staged');
  const actions=detail.locator('.menu-ui-dock').getByRole('button');
  await expect(actions).toHaveCount(4);
  for(const [width,height] of [[320,640],[390,720],[640,320],[844,390],[1280,800]]){
    await page.setViewportSize({width,height});
    await expect(field).toBeInViewport({ratio:1});
    expect((await field.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(field).toHaveCSS('background-color','rgb(243, 223, 182)');
    const layout=await actionLayout(actions,{width,height});
    expect(new Set(layout.map(box=>box.top)).size).toBe(width<=390?2:1);
    await screenshot(page,info,'character-point-actions-'+width);
  }
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await registeredAction(character,'character.command','reset-points').click();
  await selectRegisteredSection(character,'attributes','character.section');
  await registeredAction(character,'character.inspect','str').click();
  await expect(detail.getByRole('heading',{name:'Strength',exact:true})).toBeVisible();
  await expect(registeredAction(detail,'character.command','add-point')).toBeEnabled();
  for(const [width,height] of [[390,720],[844,390]]){
    await page.setViewportSize({width,height});
    await expect(field).toBeInViewport({ratio:1});
    expect((await field.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(field).toHaveCSS('background-color','rgb(243, 223, 182)');
    await actionLayout(detail.locator('.menu-ui-dock').getByRole('button'),{width,height});
    await screenshot(page,info,'character-strength-actions-'+width);
  }
});

test('populated roster keeps every footer action readable and reachable as the viewport shrinks', async ({page},info)=>{
  const account=fixtureAccount();
  const world=account.worlds[0];
  world.main=world.cur=0;
  world.slots[0]=fixtureCharacter({name:'Gallery Ada'});
  world.slots[1]=fixtureCharacter({name:'Gallery Bryn'});
  await page.addInitScript(value=>localStorage.setItem('brasswake.acct.v10',value),JSON.stringify(account));
  await page.goto('/index.html?visual_test=1');
  const roster=sessionPage(page,'start.world');
  await expect(roster).toBeVisible({timeout:45000});
  const content=roster.locator('.menu-ui-content');
  const list=content.locator(':scope > .menu-ui-actions[data-menu-action-layout="list"]');
  const actions=list.getByRole('button');
  const labels=['Your saves','Offline play','Developer mode','Delete a character','Delete this world'];
  await expect(actions).toHaveCount(labels.length);
  await expect(actions).toHaveText(labels);
  for(const [index,label] of labels.entries()){
    await expect(actions.nth(index)).toHaveAccessibleName(label);
    await expect(actions.nth(index)).toBeEnabled();
  }
  await actions.first().focus();

  for(const [width,height] of [[1280,800],[844,390],[640,320],[390,720],[320,640]]){
    await page.setViewportSize({width,height});
    await expect(actions.first()).toBeFocused();
    const rows=await actions.evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().top));
    expect(new Set(rows).size).toBe(labels.length);
    const header=roster.getByRole('heading',{name:'Brasswake',exact:true});
    const headerTop=(await header.boundingBox()).y;
    const layout=[];
    for(let index=0;index<labels.length;index++){
      const button=actions.nth(index);
      await button.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest'}));
      await expect(button).toBeInViewport({ratio:1});
      const [box]=await actionLayout(button,{width,height});
      layout.push(box);
    }
    for(const box of layout){
      expect(box.width).toBeCloseTo(layout[0].width,0);
      expect(box.height).toBeCloseTo(layout[0].height,0);
    }
    if(width===640){
      const scrolled=await content.evaluate(el=>el.scrollTop);
      expect(scrolled).toBeGreaterThan(0);
      expect((await header.boundingBox()).y).toBe(headerTop);
    }
    await screenshot(page,info,'populated-roster-actions-'+width);
  }

  await actions.first().press('Tab');
  await expect(actions.nth(1)).toBeFocused();
  await actions.nth(1).press('Enter');
  await expect(sessionPage(page,'settings.offline')).toBeVisible();
  await backSession(page);
  await expect(actions.nth(1)).toBeFocused();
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
    window.addEventListener('brasswake-offline-status', event => { window.lastOfflineStatus=event.detail; });
    for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>{
      window.menuEvents.push({type,action:e.target.closest('[data-menu-action]')?.dataset.menuAction,section:e.target.closest('[data-menu-section]')?.dataset.menuSection,
        x:e.clientX,y:e.clientY,scale:visualViewport.scale,scroll:document.querySelector('[data-menu-page="start.world"] .menu-ui-content')?.scrollTop});
    },true);
  });
  if(touch)await page.setViewportSize({width:390,height:720});
  await page.goto('/index.html');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.setViewportSize({width:740,height:320});
  const roster=sessionPage(page, 'start.world');
  const choices=roster.locator('button[data-menu-section]'), list=roster.locator('.menu-ui-content');
  const target=choices.nth(1);
  await sessionAction(page, 'new').last().evaluate(button=>button.scrollIntoView({block:'end'}));
  const before=await target.boundingBox();
  await screenshot(page,info,'title-before-offline-status');
  await page.waitForFunction(()=>typeof window.reportOfflineReady==='function');
  await page.evaluate(()=>window.reportOfflineReady());
  await expect.poll(()=>page.evaluate(()=>window.lastOfflineStatus?.title)).toBe('Ready for offline play');
  const after=await target.boundingBox();
  expect(after.y).toBeCloseTo(before.y,0);
  const press=async(index,x,y)=>{
    const rect=await choices.nth(index).boundingBox();
    const px=Math.round(rect.x+x*rect.width), py=Math.round(rect.y+y*rect.height);
    const hit=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-menu-section]')?.dataset.menuSection,[px,py]);
    const section='world-'+(index+1);
    expect(hit).toBe(section);
    const start=await page.evaluate(()=>window.menuEvents.length);
    await pointAt(px,py);
    const picker=roster.getByRole('combobox',{name:'Section',exact:true});
    const pickerMode=await picker.isVisible();
    const selected=pickerMode?picker:choices.nth(index);
    if(pickerMode)await expect(selected).toHaveValue(section);
    else await expect(selected).toHaveAttribute('aria-current','true');
    expect(await page.evaluate(n=>window.menuEvents.slice(n).filter(e=>e.type==='click').map(e=>e.section),start)).toEqual([section]);
    return selected;
  };
  const pos=await list.evaluate(el=>el.scrollTop);
  expect(pos).toBeGreaterThan(0);
  const secondWorld=await press(1,.5,.5);
  expect(await list.evaluate(el=>el.scrollTop)).toBe(pos);
  await expect(secondWorld).toBeFocused();
  await expect(await press(2,.06,.12)).toBeFocused();
  await page.evaluate(()=>{window.dispatchEvent(new Event('pageshow'));document.dispatchEvent(new Event('visibilitychange'));});
  await expect(await press(0,.93,.86)).toBeFocused();
  const second=await choices.nth(1).boundingBox(), third=await choices.nth(2).boundingBox();
  const gap=await page.evaluate(({second,third})=>{
    const y=Math.round(second.y+second.height/2);
    for(let x=Math.ceil(second.x+second.width);x<third.x;x++){
      const hit=document.elementFromPoint(x,y);
      if(hit?.closest('[aria-label="Sections"]')&&!hit.closest('button[data-menu-section]'))return [x,y];
    }
    return null;
  },{second,third});
  expect(gap,'World tabs provide a neutral point between their hit targets').not.toBeNull();
  await pointAt(...gap);
  await expect(choices.first()).toHaveAttribute('aria-current','true');
  // Probe the last whole pixel before World 3. Some browsers resolve this
  // gap point to the button even though it is outside the button's CSS bounds.
  const edgeX=Math.ceil(third.x)-1;
  const edgeY=Math.round(second.y+second.height/2);
  expect(edgeX).toBeGreaterThanOrEqual(second.x+second.width);
  expect(edgeX).toBeLessThan(third.x);
  const edgeStart=await page.evaluate(()=>window.menuEvents.length);
  await pointAt(edgeX,edgeY);
  const edgeEvents=await page.evaluate(start=>window.menuEvents.slice(start),edgeStart);
  await info.attach('world-tab-gap-hit',{body:JSON.stringify({second,third,gap,edgeX,edgeY,edgeEvents}),contentType:'application/json'});
  await expect(choices.first()).toHaveAttribute('aria-current','true');
  expect(await list.evaluate(el=>el.scrollTop)).toBe(pos);
  const slots=sessionAction(page, 'new');
  await slots.first().evaluate(b=>b.scrollIntoView({block:'center'}));
  const top=await slots.first().boundingBox(), below=await slots.nth(1).boundingBox();
  const middle=Math.round(top.x+top.width/2);
  await pointAt(middle,Math.round((top.y+top.height+below.y)/2));
  await expect(roster).toBeVisible();
  await pointAt(middle,Math.floor(top.y+top.height-3));
  await expect(sessionPage(page, 'start.character')).toBeVisible();
  await backSession(page);
  await expect(roster).toBeVisible();
  await sessionAction(page, 'offline').click();
  await expect(sessionPage(page, 'settings.offline')).toContainText('Ready for offline play');
  await backSession(page);
  await expect(roster).toBeVisible();
  await screenshot(page,info,'title-coordinate-taps');
  await expect(await press(1,.5,.5)).toBeFocused();
  await sessionAction(page, 'new').first().click();
  const name='World Two Check';
  await chooseCreationAppearance(page,name,'mage');
  await sessionAction(page, 'begin').click();
  await expect.poll(()=>page.evaluate(name=>{
    const account=JSON.parse(localStorage.getItem('brasswake.acct.v10')??'null');
    return {world:account?.world,slotWorld:account?.worlds?.findIndex(world=>
      world?.slots?.some(slot=>slot?.name===name))};
  },name)).toEqual({world:1,slotWorld:1});
  await info.attach('menu-events',{body:JSON.stringify(await page.evaluate(()=>window.menuEvents)),contentType:'application/json'});
});

test('the landscape arrival keeps the player beside readable dialogue',async({page},info)=>{
  const errors=observeErrors(page);
  if(info.project.use.hasTouch)await page.setViewportSize({width:740,height:320});
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page, 'new').first().click();
  await chooseCreationAppearance(page,'Landscape Reader',"mage");
  await sessionAction(page, 'begin').click();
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
  const settleArt=waitForWorldRequests(page);
  const errors=observeErrors(page);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page, 'new').first().click();
  await chooseCreationAppearance(page,'Shortcut Reader',"warrior");
  await sessionAction(page, 'begin').click();
  await require('./intro-helper').skipArrival(page,'Shortcut Reader');
  await page.evaluate(()=>{
    __bw.S.sk.swords=70;
    __bw.S.progression.xp=CharacterLevels.table[19].totalXp;
    Techniques.teach(__bw.S,1);
    if(!__bw.Combat.equip('swords.cross-cut',2).ok)throw Error('Could not prepare the existing Technique');
  });
  await expect(page.locator('#combat-bar [data-id=hide]')).toHaveCount(0);
  const hudSlot = page.locator('#combat-bar [data-slot="0"]');
  const loadout = registeredPage(page, 'character.loadout');
  const detail = registeredPage(page, 'character.detail');
  await hudSlot.click();
  await selectRegisteredSection(loadout, 'utility', 'character.loadoutSection');
  const hide = registeredAction(loadout, 'character.inspect', 'hide');
  await hide.click();
  const assign = registeredAction(detail, 'character.command', 'slot-0');
  await assign.click();
  await expect(assign).toHaveText('Clear slot 1');
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await expect(hide).toBeFocused();
  await closeRegisteredPage(loadout);
  await expect(hudSlot).toBeFocused();
  await expect(page.locator('#combat-bar [data-slot="0"][data-id=hide]')).toBeVisible();
  await expect(page.locator('#combat-bar [data-slot="2"][data-id="swords.cross-cut"]')).toBeVisible();
  await page.evaluate(()=>Scene.pause());
  await settleArt();
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.getByRole('button',{name:/Shortcut Reader/}).click();
  await require('./intro-helper').waitForSavedCharacter(page);
  await expect(page.locator('#combat-bar [data-slot="0"][data-id=hide]')).toBeVisible();
  await expect(page.locator('#combat-bar [data-slot="2"][data-id="swords.cross-cut"]')).toBeVisible();
  await screenshot(page,info,'retained-action-slots');
  expect(errors).toEqual([]);
});

test('landscape SQL reference views keep the keyboard and preserve the selected draft through rotation',async({page},info)=>{
  const errors=observeErrors(page);
  await page.setViewportSize({width:844,height:390});
  await openDev(page);
  await page.evaluate(()=>{
    Learning.introduce(__bw.A.learning,Learning.CONCEPTS.map(c=>c.id));
    Dev.resources({mana:1,stamina:1});
  });
  const recover=page.locator('#combat-bar [data-id=recover]');
  await recover.click();
  const combat=registeredPage(page,'combat');
  const sql=combat.getByRole('textbox',{name:'SQL query',exact:true});
  const tables=combat.getByRole('button',{name:'Tables',exact:true});
  const commands=combat.getByRole('button',{name:'Commands',exact:true});
  const help=combat.getByRole('button',{name:'Query help',exact:true});
  const run=combat.locator('button[data-menu-action="combat.submit"]');
  const draft='/* keep my draft */ SELECT name FROM items;';
  const queryState=()=>page.evaluate(()=>({
    task:__bw.F.task.sql,hint:__bw.F.hint,fixed:__bw.F.fixed,stage:__bw.F.st,round:__bw.F.round
  }));
  const expectDraft=async()=>{
    await expect(sql).toHaveValue(draft);
    expect(await sql.evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([27,31]);
  };
  await sql.fill(draft);
  await sql.evaluate(el=>el.setSelectionRange(27,31));
  const context=await queryState();
  await expect(combat.locator('.sql-assist-status')).toHaveText('If assisted · No SQL mastery');
  for(const size of [
    {width:844,height:390},
    ...(info.project.use.hasTouch?[{width:390,height:720}]:[]),
    {width:812,height:375},{width:740,height:320},{width:844,height:390}
  ]){
    await page.setViewportSize(size);
    await expect(page.locator('#app')).not.toHaveAttribute('inert','');
    await expect(run).toBeInViewport({ratio:1});
    const prompt=combat.locator('.combat-query-instructions > p');
    await expect(prompt).not.toBeEmpty();
    await expect(prompt).toBeInViewport();
    expect(await prompt.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(17);
    for(const control of [tables,commands,help]){
      await expect(control).toBeInViewport({ratio:1});
      const box=await control.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(32);
      expect(box.height).toBeGreaterThanOrEqual(32);
    }
    await tables.click();
    await expect(combat.getByRole('region',{name:'Tables and columns',exact:true})).toBeVisible();
    await expectDraft();
    await commands.click();
    await expect(combat.getByRole('region',{name:'SQL commands',exact:true})).toBeVisible();
    await expect(combat.getByRole('region',{name:'Tables and columns',exact:true})).toBeHidden();
    await expectDraft();
    expect(await queryState()).toEqual(context);
    if (size.width === 812 || size.width === 740) {
      const left = size.width === 812 ? 44 : 8;
      const right = size.width === 740 ? 44 : 8;
      // Emulate each notch at the live safe-area boundary. The registered host
      // now owns these insets so the SQL page does not charge them a second time.
      await combat.evaluate((panel, {left, right}) => {
        panel.closest('.menu-ui-host').style.setProperty('--edge-left', left + 'px');
        panel.closest('.menu-ui-host').style.setProperty('--edge-right', right + 'px');
      }, {left, right});
      for (const control of [sql, tables, commands, help, run, combat.getByRole('button',{name:'Show keys',exact:true})]) {
        await expect(control).toBeInViewport({ratio:1});
        const bounds = await control.boundingBox();
        expect(bounds.x).toBeGreaterThanOrEqual(left);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(size.width - right + 0.5);
      }
    }
    await screenshot(page,info,'registered-sql-'+size.width+'x'+size.height);
    await combat.evaluate(panel => {
      panel.closest('.menu-ui-host').style.removeProperty('--edge-left');
      panel.closest('.menu-ui-host').style.removeProperty('--edge-right');
    });
  }
  await sql.fill('SELECT name replace_me items');
  await sql.evaluate(el=>el.setSelectionRange(12,22));
  await combat.getByRole('region',{name:'SQL commands',exact:true}).getByRole('button',{name:'FROM',exact:true}).click();
  await expect(sql).toHaveValue(/^SELECT name FROM +items$/);
  await expect(sql).toBeFocused();
  await sql.press('End');
  await sql.pressSequentially(';');
  await expect(sql).toHaveValue(/^SELECT name FROM +items;$/);
  await sql.fill(draft);
  await sql.evaluate(el=>el.setSelectionRange(27,31));
  const concepts=await page.evaluate(()=>{
    const task=__bw.F.task;
    return [...new Set(task.concepts ?? ['select'])].map(id=>
      Learning.CONCEPTS.find(concept=>concept.id===id)).filter(Boolean).map(({id,title,body})=>({id,title,body}));
  });
  await help.click();
  const helpPage=registeredPage(page,'combat.help');
  await expect(helpPage.getByRole('heading',{name:'Query help',exact:true})).toBeVisible();
  await expect(helpPage).toContainText('Hints can reduce action power and practice credit.');
  expect(concepts.length).toBeGreaterThan(0);
  const teachers=helpPage.getByRole('button',{name:/^Mark teacher · /});
  await expect(teachers).toHaveCount(concepts.length);
  for(const {title,body} of concepts){
    const heading=page.getByRole('heading',{level:3,name:title,exact:true});
    const topic=helpPage.getByRole('listitem').filter({has:heading});
    await expect(topic.getByRole('heading',{level:3,name:title,exact:true})).toBeVisible();
    await expect(topic.getByRole('paragraph')).toContainText(body);
    await expect(topic.getByRole('paragraph')).toContainText('Practice example');
    await expect(teachers.and(helpPage.getByRole('button',{name:title}))).toBeEnabled();
  }
  const first=concepts[0];
  const firstTeacher=helpPage.getByRole('button',{name:first.title});
  await teachers.and(firstTeacher).click();
  await expect(helpPage.getByRole('button',{name:/^Marked for after battle · /}).and(firstTeacher)).toBeVisible();
  expect(await page.evaluate(()=>__bw.S.sqlLesson)).toBe(first.id);
  expect(await page.evaluate(()=>!!__bw.F.readinessHelp)).toBe(false);
  await helpPage.getByRole('button',{name:'Back',exact:true}).click();
  await expect(help).toBeFocused();
  await expectDraft();
  expect(await queryState()).toEqual(context);
  await closeRegisteredPage(combat);
  await recover.click();
  await expectDraft();
  expect(await queryState()).toEqual(context);
  expect(errors).toEqual([]);
});

// Hosted Practice still exposes the shared game keyboard and insertable schema controls.
async function openPracticeSql(page,touch){
  await page.goto('/Brasswake/index.html?practice=contract&practice.job=read');
  await practiceEntry(page);
  const panel=page.locator('#enc.battle-workspace');
  const write=page.locator('#enc [data-a=qturn]');
  const fill=page.getByRole('button',{name:'Fill incorrect',exact:true});
  await expect(write.or(fill)).toBeVisible();
  if(await write.isVisible()){
    if(touch)await write.tap();
    else await write.click();
  }
  await expect(panel.getByRole('textbox',{name:'SQL query',exact:true})).toBeVisible();
  return panel;
}

test('battle symbol shortcuts sit beside the centered keyboard and toggle symbols',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:740,height:320});
  const press=locator=>info.project.use.hasTouch?locator.tap():locator.click();
  const fight=await openPracticeSql(page,info.project.use.hasTouch),sql=fight.locator('#sql');
  const rail=fight.locator('.combat-query-symbols'),keys=fight.locator('.combat-query-keys');
  const commands=fight.getByRole('region',{name:'SQL commands',exact:true});
  const select=commands.getByRole('button',{name:'SELECT',exact:true});
  await expect(select).toBeVisible();
  await expect(commands.getByRole('button',{name:/^(Symbols|=|,|\*|')$/})).toHaveCount(0);
  const common=rail.getByRole('group',{name:'Common SQL symbols',exact:true});
  await expect(common.getByRole('button')).toHaveText([',','*',"'"]);
  const keyboardTools=rail.locator('.combat-query-keyboard-tools');
  const keyToggle=keyboardTools.getByRole('button',{name:/^(Show|Hide) keys$/});
  const symbolToggle=keyboardTools.getByRole('button',{name:/^(Symbols|Letters)$/});
  await expect(keyToggle).toHaveAccessibleName('Show keys');
  await expect(keyboardTools.getByRole('button')).toHaveCount(1);
  await expect(symbolToggle).toBeHidden();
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
  await expect(sql).toHaveAttribute('inputmode','none');
  await expect(sql).toHaveValue(/^SELECT \* +FROM itemsx$/);
  await press(fight.getByRole('button',{name:'Delete last character',exact:true}));
  await expect(sql).toHaveValue(/^SELECT \* +FROM items$/);
  await press(keyToggle);
  await expect(keyToggle).toHaveAccessibleName('Hide keys');
  await expect(keyboardTools.getByRole('button')).toHaveCount(2);
  await expect(symbolToggle).toHaveAccessibleName('Symbols');
  await expect(symbolToggle).toBeInViewport({ratio:1});
  await expect(keyToggle).toBeInViewport({ratio:1});
  const position=await keys.boundingBox(), side=await rail.boundingBox();
  expect(side.x+side.width).toBeLessThan(position.x);
  expect(Math.abs(position.x+position.width/2-370)).toBeLessThan(2);
  expect(Math.abs(side.y-position.y)).toBeLessThan(2);
  const letterRows=keys.locator('.combat-query-key-row');
  for (let index=0;index<3;index++) {
    const row=letterRows.nth(index);
    const boxes=await row.getByRole('button').evaluateAll(buttons=>buttons.map(button=>{
      const {left,right,top}=button.getBoundingClientRect();
      return {left,right,top};
    }));
    expect(boxes).toHaveLength(index===0?10:9);
    expect(Math.max(...boxes.map(box=>box.top))-Math.min(...boxes.map(box=>box.top))).toBeLessThan(2);
    expect(Math.abs((boxes[0].left+boxes.at(-1).right)/2-370)).toBeLessThan(2);
  }
  await press(symbolToggle);
  await expect(symbolToggle).toHaveAccessibleName('Letters');
  await expect(keys.getByRole('button',{name:'q',exact:true})).toHaveCount(0);
  await expect(keys.getByRole('button',{name:'||',exact:true})).toBeVisible();
  expect(await keys.boundingBox()).toEqual(position);
  await sql.fill('rank');await sql.evaluate(input=>input.setSelectionRange(4,4));
  await press(keys.getByRole('button',{name:'>=',exact:true}));
  await press(keys.getByRole('button',{name:'1',exact:true}));
  await expect(sql).toHaveValue('rank>=1');
  await press(fight.getByRole('button',{name:'Tables',exact:true}));
  await press(symbolToggle);
  await expect(symbolToggle).toHaveAccessibleName('Symbols');
  await expect(keys.getByRole('button',{name:'q',exact:true})).toBeVisible();
  await expect(fight.getByRole('button',{name:'Tables',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(sql).toHaveValue('rank>=1');
  await press(keyToggle);
  await expect(keyToggle).toHaveAccessibleName('Show keys');
  await expect(symbolToggle).toBeHidden();
  await expect(keys.getByRole('button',{name:'q',exact:true})).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('battle Tables browse columns and insert at the selected range',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:844,height:390});
  const fight=await openPracticeSql(page,info.project.use.hasTouch);
  await expect(fight.locator('.combat-query-tools button')).toHaveCount(3);
  const keyboard=fight.locator('.combat-query-keys'), center=async()=>{const box=await keyboard.boundingBox();return box.x+box.width/2;};
  const showKeys=fight.getByRole('button',{name:'Show keys',exact:true});
  if(info.project.use.hasTouch) await showKeys.tap(); else await showKeys.click();
  const initialCenter=await center();
  expect(initialCenter).toBeCloseTo(422,0);
  await fight.getByRole('button',{name:'Tables',exact:true}).click();
  await expect(fight.getByRole('button',{name:'Tables',exact:true})).toHaveAttribute('aria-pressed','true');
  const browser=fight.getByRole('region',{name:'Tables and columns'});
  await expect(browser.getByRole('heading',{name:'Tables',exact:true})).toHaveCount(0);
  const questionTables=browser.locator(':scope > details').filter({hasNot:page.getByText('Other tables',{exact:true})});
  if(await questionTables.count()===1)await expect(questionTables).toHaveAttribute('open','');
  const table=questionTables.first(), fields=table.locator(':scope > summary');
  if(!await table.evaluate(node=>node.open))await fields.click();
  const tableName=table.getByRole('button',{name:/^Insert table /});
  const name=(await tableName.textContent()).trim();
  const column=table.getByRole('button',{name:/^Insert column /}).first();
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
  if(info.project.use.hasTouch) await tableName.tap(); else await tableName.click();
  expect((await page.locator('#sql').inputValue()).trimEnd()).toBe(prefix+name);
  await screenshot(page,info,'table-name-and-fields');
  const preview=table;
  const firstRow=preview.locator('table tbody tr').first();
  await expect(firstRow).toBeVisible();
  await fields.click();
  await expect(table).not.toHaveAttribute('open','');
  await expect(firstRow).toBeHidden();
  await fields.click();
  await expect(firstRow).toBeVisible();
  await fight.getByRole('button',{name:'Format',exact:true}).click();await expect(page.locator('#sql')).toHaveValue(/SELECT[\s\S]*FROM/);
  await fight.getByRole('button',{name:'New line',exact:true}).click();await expect(page.locator('#sql')).toHaveValue(/\n/);
  await expect(fight.getByRole('button',{name:'Tables',exact:true})).toHaveAttribute('aria-pressed','true');
  expect(await center()).toBeCloseTo(initialCenter,1);
  const sql=fight.locator('#sql');
  const hideKeys=fight.getByRole('button',{name:'Hide keys',exact:true});
  const gameKeys=fight.getByRole('button',{name:'Show keys',exact:true});
  await hideKeys.click();
  await sql.click();
  await expect(sql).toHaveAttribute('inputmode','none');
  await expect(preview).toHaveAttribute('open','');
  if(info.project.use.hasTouch){
    await gameKeys.tap();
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
    await fight.getByRole('button',{name:'Delete last character',exact:true}).tap();
    await fight.getByRole('button',{name:'Delete last character',exact:true}).tap();
    await expect(page.locator('#sql')).toHaveValue('aa');
    await hideKeys.tap();
    await sql.tap();
    await expect(page.locator('#sql')).toHaveAttribute('inputmode','none');
    await expect(page.locator('#sql')).toBeFocused();
    await expect(keyboard).toBeHidden();
    await sql.press('End');
    await sql.pressSequentially('b');
    await expect(sql).toHaveValue('aab');
    await expect(preview).toHaveAttribute('open','');
    await expect(page.locator('#app')).not.toHaveClass(/native-keyboard/);
  }
  await expect(fight.getByRole('button',{name:'Run',exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});

// Keep the original profile-specific case identity. Native input must now
// leave controls usable by keeping the OS keyboard closed on an editor tap.
test('native SQL keyboard leaves the question, editor and reference controls usable at phone sizes', async ({page}, info) => {
  test.skip(!info.project.use.hasTouch, 'Exercises the coarse-pointer phone shell');
  test.setTimeout(120000);
  const fight=await openPracticeSql(page,true);
  const sql=fight.locator('#sql');
  const hideKeys=fight.getByRole('button',{name:'Hide keys',exact:true});
  if(await hideKeys.isVisible()) await hideKeys.tap();
  await sql.tap();
  await expect(sql).toBeFocused();
  await sql.pressSequentially('SELECT 17');
  await sql.press('ArrowLeft');
  for(const {width,height} of [
    {width:390,height:844},
    {width:844,height:390},
    {width:390,height:720}
  ]) {
    await page.setViewportSize({width,height});
    await expect(sql).toHaveAttribute('inputmode', 'none');
    await expect(fight.locator('.combat-query-keys')).toBeHidden();
    await expect(page.locator('#app')).not.toHaveClass(/native-keyboard/);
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
    await screenshot(page,info,`phone-sql-${width}x${height}`);
    expect.soft(Math.min(...reach),`Question, editor, Commands, Tables, Help and Run at ${width}×${height}: ${reach}`).toBeGreaterThanOrEqual(24);
    await control('Tables').tap();
    await expect(fight.getByRole('region',{name:'Tables and columns'})).toBeVisible();
    await expect(sql).toBeFocused();
    const helpReceivesTap=await control('Help').evaluate(button=>{
      const {x,y,width,height}=button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(x+width/2,y+height/2));
    });
    expect(helpReceivesTap, `Help receives the center tap at ${width}×${height}`).toBe(true);
    await control('Help').tap();
    await expect(fight.getByRole('region',{name:'Query help'})).toBeVisible();
    await expect(sql).toBeFocused();
    await expect(sql).toHaveValue('SELECT 17');
    expect(await sql.evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([8,8]);
  }
  await expect(page.locator('#app')).not.toHaveClass(/native-keyboard/);
});

test('Compact character views group skills and show technique requirements',async({page},info)=>{
  await page.setViewportSize({width:844,height:390});await openDev(page);
  await page.evaluate(()=>{
    Dev.grant({slot:'weapon',weapon:'archery',equip:true});
    Dev.skills({archery:40});
    Techniques.learn(__bw.S,'archery.full-draw');
    Techniques.learn(__bw.S,'archery.pinning-shot');
    __bw.S.skills.select = {v:25,t:Date.now()-21*3600e3};
    __bw.A.cmds = {...__bw.A.cmds,intro:2,c103:1};
    __bw.S.gscr = 1;
  });
  const view = registeredPage(page, 'character');
  const detail = registeredPage(page, 'character.detail');
  const loadout = registeredPage(page, 'character.loadout');
  await page.locator('#nav [data-t=hero]').click();
  const skillIds = await view.locator('[data-menu-action="character.inspect"]').evaluateAll(rows=>rows.map(row=>row.dataset.menuTarget).sort());
  const expectedSkills = await page.evaluate(()=>Progression.skills.map(([id])=>id).sort());
  expect(skillIds).toEqual(expectedSkills);
  await expect(view.locator('[data-menu-row]')).toHaveCount(23);
  const headings = view.locator('summary.menu-ui-group-heading');
  await expect(headings).toHaveText(['Combat','Magic','Crafting & Gathering','Thievery']);
  const combat = headings.first();
  const swords = registeredAction(view, 'character.inspect', 'swords');
  await expect(swords).toBeVisible();
  if (info.project.use.hasTouch) await combat.tap();
  else await combat.press('Enter');
  await expect(swords).toBeHidden();
  await expect(registeredAction(view, 'character.inspect', 'eval')).toBeVisible();
  await combat.press('Space');
  await expect(swords).toBeVisible();
  await selectRegisteredSection(view, 'attributes', 'character.section');
  await expect(view.locator('[data-menu-row]')).toHaveCount(3);
  await selectRegisteredSection(view, 'skills', 'character.section');
  await registeredAction(view, 'character.inspect', 'eval').click();
  await expect(detail.getByRole('heading',{name:'Evaluating Intelligence'})).toBeVisible();
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await selectRegisteredSection(view, 'techniques', 'character.section');
  await registeredAction(view, 'character.loadout', 'action-slot-0').click();
  await expect(registeredAction(loadout, 'character.loadoutSection', 'archery').or(loadout.getByRole('combobox',{name:'Section',exact:true}))).toBeVisible();
  const entries = loadout.locator('[data-menu-action="character.inspect"]');
  expect(await entries.evaluateAll(rows=>rows.map(row=>row.dataset.menuTarget))).toEqual(['archery.pinning-shot','archery.full-draw']);
  const first = registeredAction(loadout, 'character.inspect', 'archery.pinning-shot');
  await expect(first).toContainText('Archery 40/60');
  await first.click();
  await expect(detail).toContainText('Requires Archery 60');
  const assign = registeredAction(detail, 'character.command', 'slot-0');
  await expect(assign).toBeDisabled();
  await page.evaluate(()=>Dev.skills({archery:60}));
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await expect(first).toContainText('Archery 60/60');
  await first.click();
  await expect(assign).toBeEnabled();
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await selectRegisteredSection(loadout, 'utility', 'character.loadoutSection');
  await expect(entries).toHaveCount(1);
  await expect(entries.first()).toContainText('Hide');
  await closeRegisteredPage(loadout);
  await page.locator('#nav [data-t=ledger]').click();
  const progress = registeredPage(page, 'ledger.progress');
  const sqlSkills = registeredPage(page, 'ledger.progress.skills');
  const sqlSkill = registeredPage(page, 'ledger.progress.skill');
  const openSkills = registeredAction(progress, 'ledger.skills');
  await expect(progress).toContainText('SQL mastery');
  await expect(progress.locator('[data-menu-row]')).toHaveCount(9);
  for (const viewport of [{width:390,height:720},{width:844,height:390}]) {
    await page.setViewportSize(viewport);
    await expect(progress.getByText(/SQL mastery/)).toBeInViewport();
    await expect(openSkills).toBeInViewport();
    await screenshot(page,info,'ledger-character-skills-launcher-'+viewport.width);
  }
  await openSkills.click();
  await expect(sqlSkills.getByRole('heading',{name:'Character SQL skills',exact:true})).toBeVisible();
  await expect(sqlSkills.locator('[data-menu-row]')).toHaveCount(15);
  const openRecord = id => registeredAction(sqlSkills, 'open.ledger.progress.skill', id);
  await expect(openRecord('sql-select')).toContainText('Rusty');
  await expect(openRecord('sql-select')).toContainText('25.0');
  await openRecord('sql-select').click();
  await expect(sqlSkill).toContainText('SELECT, columns, aliases, DISTINCT');
  await sqlSkill.getByRole('button',{name:'Back',exact:true}).click();
  await expect(openRecord('sql-select')).toBeFocused();
  await openRecord('sql-commands').click();
  await expect(sqlSkill).toContainText('SELECT and FROM · Learned');
  await expect(sqlSkill).toContainText('· Taught');
  await sqlSkill.getByRole('button',{name:'Back',exact:true}).click();
  await openRecord('study-bonuses').click();
  await expect(sqlSkill).toContainText('Scrolls of Study in Bag · 1');
  await sqlSkill.getByRole('button',{name:'Back',exact:true}).click();
  await sqlSkills.getByRole('button',{name:'Back',exact:true}).click();
  await expect(openSkills).toBeFocused();
});

test('Technique Book equips exactly four stable slots across weapon and spell disciplines',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:1280,height:800});await openDev(page);
  // Prepare learned knowledge; earned dojo learning is covered by the gameplay suite.
  await page.evaluate(()=>{Dev.grant({slot:'weapon',weapon:'swords',equip:true});Dev.skills({swords:70,magery:70});Techniques.teach(__bw.S,1);Techniques.teach(__bw.S,2);__bw.S.scr['tech:magery.unwrite']=1;__bw.render();});
  await page.locator('#nav [data-t=hero]').click();if(await page.locator('[data-a=coachok]').isVisible())await page.locator('[data-a=coachok]').click();
  const character = registeredPage(page, 'character');
  const loadout = registeredPage(page, 'character.loadout');
  const detail = registeredPage(page, 'character.detail');
  const slots = character.locator('[data-menu-action="character.loadout"]');
  await selectRegisteredSection(character, 'techniques', 'character.section');
  await expect(slots).toHaveCount(4);
  const ids=await page.evaluate(()=>__bw.Combat.snapshot().techniques.filter(t=>t.learned&&t.requirement<=70&&['swords','magery'].includes(t.discipline)).slice(0,4).map(t=>t.id));
  // Choose two weapon techniques and two spells, rather than relying on catalog ordering.
  const mixed=await page.evaluate(()=>['swords','magery'].flatMap(d=>__bw.Combat.snapshot().techniques.filter(t=>t.learned&&t.requirement<=70&&t.discipline===d).slice(0,2).map(t=>t.id)));
  expect(ids.length).toBeGreaterThanOrEqual(4);expect(mixed).toHaveLength(4);
  for(let slot=0;slot<4;slot++){
    const launcher = registeredAction(character, 'character.loadout', 'action-slot-' + slot);
    await launcher.click();
    await selectRegisteredSection(loadout, mixed[slot].split('.')[0], 'character.loadoutSection');
    const move = registeredAction(loadout, 'character.inspect', mixed[slot]);
    await move.click();
    await registeredAction(detail, 'character.command', 'slot-' + slot).click();
    await detail.getByRole('button',{name:'Back',exact:true}).click();
    await expect(move).toBeFocused();
    await loadout.getByRole('button',{name:'Back',exact:true}).click();
    await expect(launcher).toBeFocused();
  }
  expect(await page.evaluate(()=>__bw.Combat.snapshot().loadout.map(t=>t?.id))).toEqual(mixed);
  await expect(slots.filter({hasNotText:'Empty'})).toHaveCount(4);
  const dragSlot = async (from, to) => {
    const source = await registeredAction(character, 'character.loadout', 'action-slot-' + from).boundingBox();
    const target = await registeredAction(character, 'character.loadout', 'action-slot-' + to).boundingBox();
    await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, {steps: 12});
    await page.mouse.up();
  };
  const savedSlots = () => page.evaluate(()=>__bw.Combat.snapshot().loadout.map(t=>t?.id));
  await dragSlot(0,1);
  await expect.poll(savedSlots).toEqual([mixed[1],mixed[0],...mixed.slice(2)]);
  await dragSlot(1,0);
  await expect.poll(savedSlots).toEqual(mixed);
  await registeredAction(character, 'character.command', 'supply-draught').click();
  await expect(character).toContainText('Combat supply · Draught');
  expect(await page.evaluate(()=>__bw.Combat.snapshot().supply)).toBe('draught');
  await screenshot(page,info,'technique-book-mixed');
  await closeRegisteredPage(character);
  await expect(page.locator('.combat-techniques .combat-action')).toHaveCount(4);await screenshot(page,info,'desktop-four-techniques');
  await expect(page.locator('#combat-bar .combat-action:not([data-id=""]) .ico.none')).toHaveCount(0);
  await page.setViewportSize({width:844,height:390});await expect(page.locator('.combat-techniques .combat-action')).toHaveCount(4);await screenshot(page,info,'landscape-four-techniques');
  // Prepare a rare teaching document; its random earning path is gameplay-owned.
  await page.setViewportSize({width:812,height:375});await page.locator('#nav [data-t=bag]').click();
  const bag = registeredPage(page, 'bag.items');
  const scroll = registeredPage(page, 'bag.item');
  await registeredAction(bag, 'bag.inspect', JSON.stringify(['items','scroll','tech:magery.unwrite'])).click();
  await expect(scroll).toContainText('Magery 95');
  await expect(scroll).toContainText('+2 Circles above the opponent');
  await expect(scroll).not.toContainText('VIII Circle');
  await scroll.getByRole('button',{name:'Add to the Technique Book',exact:true}).click();
  await closeRegisteredPage(bag);
  expect(await page.evaluate(()=>!!__bw.S.techniques.learned['magery.unwrite'])).toBe(true);
  await page.locator('#nav [data-t=hero]').click();
  await selectRegisteredSection(character, 'techniques', 'character.section');
  await registeredAction(character, 'character.loadout', 'action-slot-0').click();
  await selectRegisteredSection(loadout, 'magery', 'character.loadoutSection');
  await registeredAction(loadout, 'character.inspect', 'magery.unwrite').click();
  await expect(registeredAction(detail, 'character.command', 'slot-0')).toBeDisabled();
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
    const mapPage=registeredPage(page,'map');
    await expect(mapPage.locator('.cmap-frame')).toBeVisible();
    await mapPage.getByRole('button',{name:'Close',exact:true}).tap();
    await expect(mapPage).toBeHidden();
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
    await expect(mapPage.locator('.cmap-frame')).toBeVisible();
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
  await openRequiredBasic(page,page.locator('#combat-bar [data-id="basic.magery"]'));
  const combat=registeredPage(page,'combat');
  await expect(combat.getByRole('textbox',{name:'SQL query',exact:true})).toBeVisible();
  const actors=()=>page.evaluate(()=>{const d=Scene.debug(),e=__bw.F.ent;return [[d.P.fx,d.P.fy],[e.fx??e.x,e.fy??e.y]];});
  const initial=await actors();
  for(const size of [{width:844,height:390},{width:812,height:375},{width:740,height:320}]){
    await page.setViewportSize(size);
    const panel=await combat.boundingBox();
    expect(panel.x).toBeLessThanOrEqual(1);
    expect(panel.y).toBeLessThanOrEqual(1);
    expect(panel.x+panel.width).toBeGreaterThanOrEqual(size.width-1);
    expect(panel.y+panel.height).toBeGreaterThanOrEqual(size.height-1);
    await expect(page.locator('#hud .hud-resources')).toBeHidden();
    await expect(combat.locator('button[data-menu-action="combat.submit"]')).toBeInViewport({ratio:1});
    expect(await actors()).toEqual(initial);
  }
  await screenshot(page,info,'landscape-paused-world');expect(errors).toEqual([]);
});

// A query may open immediately after entering a scene while its visual fade is
// still black. Presentation must finish without advancing the paused world.
test('scene arrival becomes visible while SQL keeps both actors paused',async({page},info)=>{
  const errors=observeErrors(page);await page.setViewportSize({width:844,height:390});await openDev(page);
  await page.evaluate(()=>{Dev.teleport({region:1});Dev.resources({mana:1,stamina:1});__bw.Combat.begin('recover');});
  await expect(registeredPage(page,'combat').getByRole('textbox',{name:'SQL query',exact:true})).toBeVisible();
  const before=await page.evaluate(()=>({p:[Scene.debug().P.fx,Scene.debug().P.fy],clock:Scene.tacticalTime()}));
  await expect.poll(()=>page.locator('#stage canvas.game').evaluate(cv=>{const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let bright=0,total=0;for(let i=0;i<d.length;i+=64){total++;if(d[i]+d[i+1]+d[i+2]>90)bright++;}return bright/total;}),{timeout:15000}).toBeGreaterThan(.2);
  expect(await page.evaluate(()=>({p:[Scene.debug().P.fx,Scene.debug().P.fy],clock:Scene.tacticalTime()}))).toEqual(before);
  await screenshot(page,info,'paused-arrival-visible');expect(errors).toEqual([]);
});

test('resolved support actions leave menus and nearby dialogue usable without resetting recovery',async({page},info)=>{
  const errors=observeErrors(page);await openDev(page);
  await page.evaluate(()=>{const e=Scene.find(e=>e.kind==='npc'&&e.r===1&&e.i===1),m=Scene.debug().map;const at=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));if(!at)throw Error('No dialogue approach');Scene.hop(...at);Dev.resources({mana:1,stamina:1});});
  const recover=async()=>{
    await page.waitForFunction(()=>__bw.Combat.descriptor('recover').ready);
    await page.locator('#combat-bar [data-id=recover]').click();
    await submitCombatQuery(page,await page.evaluate(()=>__bw.F.task.sql));
    await page.waitForFunction(()=>__bw.F?.live&&__bw.F.st==='after');
  };
  await recover();expect(await page.evaluate(()=>__bw.Combat.snapshot().recovery.remaining)).toBeGreaterThan(0);
  const character=registeredPage(page,'character');
  await page.locator('#nav [data-t=hero]').click();
  await expect(character.getByRole('heading',{name:'Character',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>__bw.F)).toBeNull();
  const paused=await page.evaluate(()=>__bw.Combat.snapshot().recovery.remaining);expect(paused).toBeGreaterThan(0);await page.waitForTimeout(300);expect(await page.evaluate(()=>__bw.Combat.snapshot().recovery.remaining)).toBe(paused);
  await closeRegisteredPage(character);
  await recover();
  const contact=page.locator('#world-contact');
  await expect(contact).toContainText('Pim');
  await contact.click();
  const dialogue=page.locator('#registered-menu [data-menu-page^="dialogue."]:visible:not([inert])');
  await expect(dialogue.getByRole('heading',{name:'Pim Underhill',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>__bw.F)).toBeNull();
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
    const bag = registeredPage(page, 'bag.items');
    await expect(bag).toBeVisible();
    const close = bag.getByRole('button', {name: 'Close', exact: true});
    await expect(close).toBeVisible();
    const r = await close.boundingBox();
    expect(r.x + r.width).toBeLessThanOrEqual(797);
    await close.tap();
    await expect(bag).toHaveCount(0);
  }
  await page.setViewportSize({width:390,height:720});
  await expect.poll(async()=>Math.round((await top.boundingBox()).y)).toBe(24);
  await expect(bar).toBeInViewport({ratio:1});
});
