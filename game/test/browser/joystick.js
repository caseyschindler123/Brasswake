const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot } = require('./flow');
const { drivePath } = require('./movement');
const { prepareOpeningDojo } = require('./intro-helper');
const { registeredPage } = require('./menu-helpers');

async function adventure(page, { readyForInput = false } = {}) {
  await page.goto('/__visual?scene=tallyport'+(readyForInput?'&ready=input':''));
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  const frame = page.frames().find(f => f.url().includes('visual_test=1'));
  const coach = frame.locator('[data-a=coachok]');
  if (await coach.isVisible()) await coach.click();
  await frame.evaluate(() => {
    for (const e of Scene.ents()) if (e.wander) {
      e.wander = 0;
      e.tx = null;
      e.fx = e.x;
      e.fy = e.y;
    }
  });
  const stick = frame.getByRole('group', { name: 'Movement joystick' });
  await expect(stick).toHaveAttribute('aria-disabled', 'false');
  return { frame, stick };
}

const position = frame => frame.evaluate(() => Scene.pos());
function movedAlong(frame,start,dx,dy) {
  return frame.waitForFunction(({start,dx,dy})=>{
    const [x,y]=Scene.pos(),sx=x-start[0],sy=y-start[1];
    return sx*dy===sy*dx&&sx*dx+sy*dy>0;
  },{start,dx,dy});
}

async function emptyLane(frame) {
  return frame.evaluate(() => {
    const { world: m } = Scene.debug(), [cx, cy] = Scene.towns()[1];
    for (let y = cy - 22; y <= cy + 22; y++) for (let x = cx - 28; x <= cx + 28; x++) {
      const clear = (xx, yy) => {
        const i = yy * m.w + xx;
        return m.seen[i] && !m.solid[i] && !m.occ.has(i) && !m.ents.some(e => Math.abs(e.x - xx) < 1.5 && Math.abs(e.y - yy) < 1.5);
      };
      if ([0, 1, 2, 3, 4].every(d => clear(x + d, y) && clear(x + d, y + 1) && clear(x + d, y + 2))) {
        Scene.hop(x, y + 2);
        return [x, y + 2];
      }
    }
    throw Error('Missing unobstructed joystick test lane');
  });
}

function joystickPoint(box, dx, dy, fraction) {
  const radius = Math.min(box.width, box.height) / 2;
  return [box.x + box.width / 2 + dx * radius * fraction, box.y + box.height / 2 + dy * radius * fraction];
}

async function hold(page, box, dx, dy, fraction) {
  await page.mouse.move(...joystickPoint(box, 0, 0, 0));
  await page.mouse.down();
  if (fraction) await page.mouse.move(...joystickPoint(box, dx, dy, fraction));
}

async function pointerDriver(page, box, project) {
  if (project !== 'phone-chromium') return {
    start: () => hold(page, box, 0, 0, 0),
    move: (dx, dy, fraction) => page.mouse.move(...joystickPoint(box, dx, dy, fraction)),
    end: () => page.mouse.up()
  };
  const client = await page.context().newCDPSession(page);
  const place = (type, dx, dy, fraction) => {
    const [x, y] = joystickPoint(box, dx, dy, fraction);
    return client.send('Input.dispatchTouchEvent', { type, touchPoints: [{ id: 1, x, y }] });
  };
  return {
    start: () => place('touchStart', 0, 0, 0),
    move: (dx, dy, fraction) => place('touchMove', dx, dy, fraction),
    end: () => client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  };
}

async function settled(frame) {
  // Give an unintended queued step enough time to cross into the next cell.
  await frame.waitForTimeout(580);
  expect(await frame.evaluate(() => Scene.traveling())).toBe(false);
}


test('joystick · two fingers zoom the scene without activating the street sign or resizing controls',async({page,browserName},info)=>{
  if(info.project.name==='phone-chromium')await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page),{frame,stick}=await adventure(page);
  const signId=await frame.evaluate(()=>{
    const p=Scene.debug().world.cartography.destinations.find(p=>p.type==='casino'&&p.r===1);
    const b=p.building,d=p.door;
    Scene.hop(b.x+d.outside.x+d.facing.x,b.y+d.outside.y+d.facing.y);
    return p.id;
  });
  await frame.waitForFunction(id=>Scene.debug().viewSettled&&Scene.measuredSign(id),signId);
  const stage=frame.locator('#stage'),bounds=await stage.boundingBox(),control=await stick.boundingBox();
  const {sign,base,point,anchor,center,entry}=await frame.evaluate(id=>{
    const face=Scene.measuredSign(id),{P,zoom}=Scene.debug(),point=[P.fx+1.5,P.fy+.5];
    const {building:b,door:d}=Scene.debug().world.cartography.destinations.find(p=>p.id===id);
    return {sign:face.reduce(([x,y],p)=>[x+p[0]/face.length,y+p[1]/face.length],[0,0]),base:zoom,point,anchor:Scene.projectGround(...point),
      center:Scene.projectGround(P.fx+.5,P.fy+.5),entry:[b.x+d.outside.x,b.y+d.outside.y]};
  },signId);
  const client=browserName==='chromium'?await page.context().newCDPSession(page):null;
  if(client)await client.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  async function touch(type,points){
    if(client)return client.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x:x+bounds.x,y:y+bounds.y,id:id+1}))});
    // Playwright WebKit exposes native single taps. Exercise its two-pointer DOM handlers separately.
    await frame.evaluate(({type,points})=>{
      const canvas=document.querySelector('#stage canvas.over'),rect=canvas.getBoundingClientRect();
      const previous=window.__zoomPoints||[];
      if(type==='touchEnd')previous.forEach(([x,y],i)=>canvas.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'touch',pointerId:i+1,clientX:rect.x+x,clientY:rect.y+y})));
      else points.forEach(([x,y],i)=>{
        if(type==='touchStart'&&previous[i])return;
        canvas.dispatchEvent(new PointerEvent(type==='touchStart'?'pointerdown':'pointermove',{bubbles:true,pointerType:'touch',pointerId:i+1,clientX:rect.x+x,clientY:rect.y+y}));
      });
      window.__zoomPoints=points;
    },{type,points});
  }
  const fit=bounds.width>=1100?3:2;
  expect(base).toBeCloseTo(1.1*fit,5);
  const dir=sign[0]<bounds.width/2?1:-1;
  const mid=[sign[0]+24*dir,sign[1]],pair=span=>[[mid[0]-span*dir,mid[1]],[mid[0]+span*dir,mid[1]]];
  await touch('touchStart',[sign]);
  await touch('touchStart',pair(24));
  await touch('touchMove',pair(51));
  await frame.waitForFunction(fit=>Scene.debug().zoom===2*fit,fit);
  const magnification=2*fit/base;
  // size() changes scale synchronously. The next drawn frame updates the ground projection.
  await frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const after=await frame.evaluate(point=>Scene.projectGround(...point),point);
  expect(Math.hypot(...after.map((n,i)=>n-(mid[i]+magnification*(anchor[i]-mid[i]))))).toBeLessThan(5);
  const activeMenu=frame.locator('#registered-menu [data-menu-page]:visible:not([inert])');
  await expect(activeMenu).toHaveCount(0);
  expect(await stick.boundingBox()).toEqual(control);
  await screenshot(page,info,'tallyport-camera-pinched');
  await touch('touchEnd',[]);
  await expect(activeMenu).toHaveCount(0);
  await frame.waitForFunction(center=>{
    const {P}=Scene.debug(),[x,y]=Scene.projectGround(P.fx+.5,P.fy+.5);
    return Math.hypot(x-center[0],y-center[1])<5;
  },center);
  // Walk one step closer at full zoom. A projecting sign can sit above the
  // world viewport from the far approach on a short landscape screen.
  await drivePath(frame,[entry],false);
  expect(await position(frame)).toEqual(entry);
  // The top HUD can cover the center of the sign on a short viewport.
  const exposedSign=await frame.waitForFunction(id=>{
    const face=Scene.measuredSign(id);
    if(!face)return null;
    const canvas=document.querySelector('#stage canvas.over'),rect=canvas.getBoundingClientRect();
    const [cx,cy]=face.reduce(([x,y],p)=>[x+p[0]/face.length,y+p[1]/face.length],[0,0]);
    const samples=[[cx,cy],...face.map(([x,y])=>[cx+(x-cx)*.75,cy+(y-cy)*.75])];
    return samples.find(([x,y])=>document.elementFromPoint(rect.left+x,rect.top+y)===canvas);
  },signId);
  const at=await exposedSign.jsonValue();
  await exposedSign.dispose();
  if(client){await touch('touchStart',[at]);await touch('touchEnd',[]);}
  else await page.touchscreen.tap(bounds.x+at[0],bounds.y+at[1]);
  const signNotice=registeredPage(frame,'map.location');
  await expect(signNotice.getByRole('heading',{name:'Harbour Card Room',exact:true})).toBeVisible();
  const closeSign=signNotice.getByRole('button',{name:'Close',exact:true});
  if(info.project.use.hasTouch)await closeSign.tap();
  else await closeSign.click();
  await expect(signNotice).toBeHidden();
  expect(await frame.evaluate(()=>Scene.debug().zoom)).toBe(2*fit);
  await touch('touchStart',pair(48));
  await touch('touchMove',pair(8));
  await frame.waitForFunction(fit=>Scene.debug().zoom===fit,fit);
  await touch('touchEnd',[]);
  expect(await stick.boundingBox()).toEqual(control);
  await expect(activeMenu).toHaveCount(0);
  if(info.project.name==='desktop-chromium'){
    await page.mouse.move(bounds.x+sign[0],bounds.y+sign[1]);
    await page.keyboard.down('Control');
    try{
      await page.mouse.wheel(0,-90);
      await frame.waitForFunction(base=>Scene.debug().zoom>base,base);
      await page.mouse.wheel(0,200);
      await frame.waitForFunction(fit=>Scene.debug().zoom===fit,fit);
    }finally{await page.keyboard.up('Control');}
  }
  // Pinching is temporary. Editing the preference is an explicit device change.
  expect(await frame.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.visibility'))?.zoom)).toBeUndefined();
  await frame.getByRole('button',{name:'Settings',exact:true}).click();
  const slider=frame.getByRole('slider',{name:'Default camera zoom',exact:true});
  await expect(slider).toHaveValue('110');
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext','111%');
  await expect.poll(()=>frame.evaluate(()=>Scene.debug().zoom)).toBeCloseTo(1.11*fit,5);
  expect(await frame.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.visibility')).zoom)).toBe(111);
  expect(errors).toEqual([]);
});

test('joystick · dead zone, walking and diagonal running use the stage control', async ({ page }, info) => {
  const errors = observeErrors(page), { frame, stick } = await adventure(page);
  const start = await emptyLane(frame), box = await stick.boundingBox();
  const stage = await frame.locator('#stage').boundingBox();
  const map = await frame.locator('#minimap').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(stage.x);
  expect(box.x + box.width).toBeLessThan(stage.x + stage.width / 2);
  expect(Math.abs(box.y + box.height / 2 - (stage.y + stage.height / 2))).toBeLessThanOrEqual(1);
  expect(box.y).toBeGreaterThan(map.y + map.height);
  const pointer = await pointerDriver(page, box, info.project.name);
  await stick.evaluate(el=>el.addEventListener('pointerup',()=>{el.dataset.release=JSON.stringify(Scene.pos());}));
  const released=async()=>{
    const at=JSON.parse(await stick.getAttribute('data-release'));
    await settled(frame);
    expect(await position(frame)).toEqual(at);
    return at;
  };

  try {
    await pointer.start();
    await expect(stick).toHaveAttribute('data-mode', 'rest');
    await settled(frame);
    expect(await position(frame)).toEqual(start);
    await pointer.move(1, 0, .38);
    await expect(stick).toHaveAttribute('data-mode', 'walk');
    await expect.poll(() => frame.evaluate(() => Scene.traveling() && !Scene.debug().P.run)).toBe(true);
    await movedAlong(frame,start,1,-1);
  } finally { await pointer.end(); }
  await expect(stick).toHaveAttribute('data-mode', 'rest');
  const walking=await released();
  expect(walking[0]-start[0]).toBe(start[1]-walking[1]);
  expect(walking[0]).toBeGreaterThan(start[0]);
  await frame.evaluate(at=>Scene.hop(...at),start);

  const diagonal = Math.SQRT1_2;
  try {
    await pointer.start();
    await pointer.move(diagonal, diagonal, .84);
    await expect(stick).toHaveAttribute('data-mode', 'run');
    await expect.poll(() => frame.evaluate(() => Scene.traveling() && Scene.debug().P.run)).toBe(true);
    await movedAlong(frame,start,1,0);
  } finally { await pointer.end(); }
  const running=await released();
  expect(running[0]).toBeGreaterThan(start[0]);expect(running[1]).toBe(start[1]);
  await screenshot(page, info, 'directional-joystick');

  if (info.project.use.hasTouch) {
    await frame.evaluate(at=>Scene.hop(...at),start);
    await page.setViewportSize({width:390,height:720});
    const upright = await pointerDriver(page, await stick.boundingBox(), info.project.name);
    try {
      await upright.start();
      await upright.move(1, 0, .38);
      await movedAlong(frame,start,1,-1);
    } finally { await upright.end(); }
    const portrait=await released();
    expect(portrait[0]-start[0]).toBe(start[1]-portrait[1]);expect(portrait[0]).toBeGreaterThan(start[0]);
  }
  expect(errors).toEqual([]);
});

async function tapCanvas(frame, coords, touch) {
  // A scene hop starts an input-blocking fade. Slow frames advance that fade
  // in capped simulation steps, so elapsed wall time cannot guarantee a live tap.
  const point = await frame.waitForFunction(({ x, y, banker }) => {
    const { viewSettled, cam, zoom } = Scene.debug();
    if (!viewSettled) return false;
    if (banker) {
      const body = Scene.find(e => e.kind === 'banker' && e.r === 1)?.rendered;
      if (!body) return false;
      const bottom = body.bottomY ?? body.bottom;
      if (!Number.isFinite(body.headX) || !(bottom > body.topY)) return false;
      return { x: (body.headX - cam.x) * zoom, y: ((body.topY + bottom) / 2 - cam.y) * zoom };
    }
    const [px, py] = Scene.projectGround(x, y);
    return { x: px, y: py };
  }, coords);
  const position = await point.jsonValue();
  await point.dispose();
  const canvas = frame.locator('#stage');
  if (touch) await canvas.tap({ position });
  else await canvas.click({ position });
}

test('joystick · taps interact only in reach and a bank modal blocks movement', async ({ page }, info) => {
  const errors = observeErrors(page), { frame, stick } = await adventure(page);
  const touch = info.project.use.hasTouch;
  const start = await emptyLane(frame);
  await tapCanvas(frame, { x: start[0] + 2.5, y: start[1] + .5 }, touch);
  await settled(frame);
  expect(await position(frame)).toEqual(start);

  const { distant, close, tap, keys, target } = await frame.evaluate(() => {
    const { world: m } = Scene.debug(), actor = Scene.find(e => e.kind === 'banker' && e.r === 1);
    const legal = ([x, y]) => !m.solid[y * m.w + x] && !m.occ.has(y * m.w + x);
    const bank=m.blds.find(b=>b.plan.id===actor.venueId),inside=([x,y])=>x>=bank.x&&y>=bank.y&&x<bank.x+bank.w&&y<bank.y+bank.h;
    const at = n => [[0,n],[0,-n],[n,0],[-n,0]].map(([x,y])=>[actor.x+x,actor.y+y]).find(tile=>inside(tile)&&legal(tile));
    const close=at(1);
    const [keys,target]=[[['ArrowRight','ArrowDown'],1,0],[['ArrowLeft','ArrowUp'],-1,0],[['ArrowLeft','ArrowDown'],0,1],[['ArrowRight','ArrowUp'],0,-1]]
      .map(([keys,dx,dy])=>[keys,[close[0]+dx,close[1]+dy]]).find(([,tile])=>inside(tile)&&legal(tile));
    return { distant:at(3),close,keys,target,tap:{banker:true} };
  });
  await frame.evaluate(at => Scene.hop(...at), distant);
  await tapCanvas(frame, tap, touch);
  await expect(frame.locator('#toast')).toContainText('Move closer to interact.');
  await settled(frame);
  expect(await position(frame)).toEqual(distant);
  await expect(frame.locator('#registered-menu [data-menu-page]:visible:not([inert])')).toHaveCount(0);

  await frame.evaluate(at => Scene.hop(...at), close);
  await tapCanvas(frame, tap, touch);
  const bank = registeredPage(frame,'services.bank');
  await expect(bank).toBeVisible();
  await expect(bank.getByRole('heading',{name:'Bank',exact:true})).toBeVisible();
  await expect(bank.locator('[data-menu-action=section][data-menu-target=bank]')).toHaveAttribute('aria-current','true');
  await expect(bank.getByRole('button',{name:'Withdraw',exact:true})).toBeVisible();
  // Canvas interaction suppresses click-through to overlays for 450 ms.
  await frame.waitForTimeout(470);
  const coach = frame.locator('[data-a=coachok]');
  if (await coach.isVisible()) await coach.click();
  await expect(frame.locator('#coach')).toBeHidden();
  await expect(stick).toHaveAttribute('aria-disabled', 'true');
  // The bank panel covers the thumb control. Native keys still reach the
  // scene's window, so they exercise the shared modal input guard.
  await frame.locator('body').evaluate(body => { body.tabIndex = -1; body.focus({ preventScroll: true }); });
  for(const key of keys)await page.keyboard.down(key);
  try { await settled(frame); } finally { for(const key of keys)await page.keyboard.up(key); }
  expect(await position(frame)).toEqual(close);
  await bank.locator('[data-menu-action=section][data-menu-target=bag]').click();
  await expect(bank.getByRole('button',{name:'Deposit',exact:true})).toBeVisible();
  await bank.getByRole('button',{name:'Close',exact:true}).click();
  await expect(bank).toBeHidden();
  await expect(stick).toHaveAttribute('aria-disabled', 'false');
  await frame.locator('body').evaluate(body => body.focus({ preventScroll: true }));
  for(const key of keys)await page.keyboard.down(key);
  try { await frame.waitForFunction(at=>Scene.pos().every((n,i)=>n===at[i]),target); } finally { for(const key of keys)await page.keyboard.up(key); }
  await expect.poll(() => position(frame)).toEqual(target);

  // A touch tap must activate the registered capacity control exactly once.
  await frame.evaluate(() => {
    while (__bw.S.inv.length < 42) {
      __bw.S.inv.push(__bw.makeItem('common', 1, 'weapon', 'swords'));
    }
  });
  const press = control => touch ? control.tap() : control.click();
  const bag = registeredPage(frame,'bag.items');
  await press(frame.locator('#nav [data-t=bag]'));
  await press(bag.locator('.menu-ui-capacity'));
  const capacity = registeredPage(frame,'bag.capacity');
  await expect(capacity.getByRole('heading',{name:'Inventory capacity',exact:true})).toBeVisible();
  await press(capacity.getByRole('button',{name:'Back',exact:true}));
  await expect(capacity).toBeHidden();
  await expect(bag).toBeVisible();
  await press(bag.getByRole('button',{name:'Close',exact:true}));
  expect(errors).toEqual([]);
});

test('joystick · cancellation, capture loss and focus loss clear a held direction', async ({ page }) => {
  const errors = observeErrors(page), { frame, stick } = await adventure(page);
  const box = await stick.boundingBox();
  for (const stop of ['cancel', 'capture', 'blur','viewport','pagehide']) {
    const start = await emptyLane(frame);
    await stick.evaluate(node => node.addEventListener('pointerdown', e => { node.dataset.testPointer = e.pointerId; }, { once: true }));
    try {
      await hold(page, box, 1, 0, .38);
      await expect(stick).toHaveAttribute('data-mode', 'walk');
      // Establish real movement before interrupting it. A completed tile while
      // the direction is still held is valid, regardless of browser/API speed.
      await frame.waitForFunction(start => Scene.traveling() && Scene.pos().some((n, i) => n !== start[i]), start);
      await stick.evaluate((node, stop) => {
        const pointerId = Number(node.dataset.testPointer);
        delete node.dataset.testStoppedAt;
        const event={cancel:'pointercancel',capture:'lostpointercapture',blur:'blur',viewport:'scroll',pagehide:'pagehide'}[stop];
        const target=stop==='viewport'?window.visualViewport:['pagehide','blur'].includes(stop)?window:node;
        // The game's existing handler runs first. Record the exact delivered
        // event boundary, including deferred native lostpointercapture events.
        target.addEventListener(event, () => { node.dataset.testStoppedAt = JSON.stringify(Scene.pos()); }, { once: true });
        if (stop === 'cancel') node.dispatchEvent(new PointerEvent('pointercancel', { pointerId }));
        else if (stop === 'capture') node.releasePointerCapture(pointerId);
        else target.dispatchEvent(new Event(event));
      }, stop);
      if (stop === 'capture') await page.mouse.move(...joystickPoint(box, 1, 0, .42));
      await expect(stick).toHaveAttribute('data-mode', 'rest');
      await expect(stick).toHaveAttribute('data-test-stopped-at', /^\[/);
      const stoppedAt = JSON.parse(await stick.getAttribute('data-test-stopped-at'));
      await settled(frame);
      expect(await position(frame)).toEqual(stoppedAt);
    } finally { await page.mouse.up(); }
  }
  expect(errors).toEqual([]);
});

test('joystick · fixture routes centre stopped feet before the dojo dummy lane and retain fractional endpoints',async({page},info)=>{
  const errors=observeErrors(page),{frame,stick}=await adventure(page,{readyForInput:true});
  await prepareOpeningDojo(frame,false);
  await frame.evaluate(()=>Scene.enterHall(1));
  const welcome=frame.locator('.npc-nameplate.dojo-call[aria-label="Odalys Brine"]');
  await expect(welcome).toBeVisible();
  await expect(welcome.locator('small')).toHaveText('Over here!');
  await expect(registeredPage(frame,'dialogue.story')).toBeHidden();
  await expect(stick).toHaveAttribute('aria-disabled','false');
  const dummy=await frame.evaluate(()=>{
    const actor=Scene.find(e=>e.kind==='dummy'&&e.i===9),{world}=Scene.debug();
    const dojo=world.blds.find(b=>b.plan?.id==='dojo-1');
    return {x:actor.x,y:actor.y,local:[actor.x-dojo.x,actor.y-dojo.y]};
  });
  expect(dummy.local).toEqual([6,4]);
  const at=(x,y)=>[dummy.x+x,dummy.y+y];
  await stick.evaluate(node=>{
    node.__routePointers=[];
    for(const type of ['pointerdown','pointercancel'])node.addEventListener(type,e=>node.__routePointers.push({type,trusted:e.isTrusted}));
  });
  await frame.evaluate(point=>Scene.hop(...point),at(1,1));
  // Stop through the real control in the owned cell's left edge, where an
  // uncentred northward route collides with the dummy's radius clearance.
  await drivePath(frame,[at(.64,1)],false);
  expect(await position(frame)).toEqual(at(1,1));
  const stopped=await frame.evaluate(()=>{const p=Scene.debug().P;return{fx:p.fx,fy:p.fy,wd:p.wd};});
  expect(stopped.fx-dummy.x).toBeGreaterThan(.5);expect(stopped.fx-dummy.x).toBeLessThan(.66);
  await drivePath(frame,[at(1,0),at(1,-1)],false);
  expect(await position(frame)).toEqual(at(1,-1));
  const arrived=await frame.evaluate(()=>{const p=Scene.debug().P;return{fx:p.fx,fy:p.fy,wd:p.wd};});
  expect(Math.abs(arrived.fx-(dummy.x+1))).toBeLessThanOrEqual(.12);
  expect(Math.abs(arrived.fy-(dummy.y-1))).toBeLessThanOrEqual(.12);
  // Recentring adds real distance; the driver must not assign coordinates or wd.
  expect(arrived.wd-stopped.wd).toBeGreaterThan(2.25);
  expect(arrived.wd-stopped.wd).toBeLessThan(2.9);
  await screenshot(page,info,'dojo-fractional-lane');

  await frame.evaluate(point=>Scene.hop(...point),at(1,1));
  await drivePath(frame,[at(.64,1)],false);
  const before=await frame.evaluate(()=>({fx:Scene.debug().P.fx,wd:Scene.debug().P.wd}));
  await drivePath(frame,[at(1,1)],false);
  const centred=await frame.evaluate(()=>({fx:Scene.debug().P.fx,wd:Scene.debug().P.wd}));
  expect(await position(frame)).toEqual(at(1,1));
  expect(Math.abs(centred.fx-(dummy.x+1))).toBeLessThanOrEqual(.12);
  expect(centred.wd-before.wd).toBeGreaterThan(.25);

  await frame.evaluate(point=>Scene.hop(...point),at(1,1));
  await drivePath(frame,[at(2.25,1)],false);
  const fractional=await frame.evaluate(()=>[Scene.debug().P.fx,Scene.debug().P.fy]);
  expect(await position(frame)).toEqual(at(2,1));
  expect(fractional[0]-dummy.x).toBeGreaterThanOrEqual(2.25);
  expect(fractional[0]-dummy.x).toBeLessThanOrEqual(2.37);
  expect(Math.abs(fractional[1]-(dummy.y+1))).toBeLessThanOrEqual(.12);
  const events=await stick.evaluate(node=>node.__routePointers);
  expect(events.filter(e=>e.type==='pointerdown'&&e.trusted).length).toBeGreaterThanOrEqual(6);
  expect(events.filter(e=>e.type==='pointercancel').length).toBeGreaterThanOrEqual(6);
  await settled(frame);expect(await position(frame)).toEqual(at(2,1));
  expect(errors).toEqual([]);
});



test('joystick · all eight projected run headings cover equal ground per second',async({page},info)=>{
  const errors=observeErrors(page),{frame,stick}=await adventure(page),box=await stick.boundingBox();
  const start=await frame.evaluate(()=>{
    const {world:m}=Scene.debug(),[cx,cy]=Scene.towns()[1];
    for(let y=cy-20;y<cy+24;y++)for(let x=cx-34;x<cx+34;x++){
      let open=true;
      for(let sy=y-3;sy<=y+3&&open;sy++)for(let sx=x-3;sx<=x+3;sx++){
        const i=sy*m.w+sx;
        if(m.solid[i]||m.occ.has(i)||m.venueRoofs.has(i)||m.measuredStairs.has(i)){open=false;break;}
      }
      if(open)return [x,y];
    }
    throw Error('No open level ground in the Tallyport camera');
  });
  const driver=await pointerDriver(page,box,info.project.name),samples=[];
  for(const [dx,dy] of [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]){
    const heading=await frame.evaluate(({start,dx,dy})=>{Scene.hop(...start);Scene.debug().draw();return Scene.projectHeading(dx,dy);},{start,dx,dy});
    await driver.start();
    try{
      await driver.move(...heading,.9);
      await frame.waitForFunction(()=>Scene.debug().P.run&&Scene.debug().P.moving);
      const sample=await frame.evaluate(async()=>{
        const {P,zoom}=Scene.debug(),x=P.fx,y=P.fy,time=Scene.tacticalTime();
        while(Scene.tacticalTime()-time<180)await new Promise(requestAnimationFrame);
        const [sx,sy]=Scene.projectGround(x+.5,y+.5),[ex,ey]=Scene.projectGround(P.fx+.5,P.fy+.5);
        const seconds=(Scene.tacticalTime()-time)/1000,wx=P.fx-x,wy=P.fy-y,ground=Math.hypot(wx,wy);
        return {physical:ground/seconds,screen:Math.hypot(ex-sx,ey-sy)/zoom/seconds,
          heading:[wx/ground,wy/ground],expected:ActorRig.speed(true)*__bw.HOST.runMul()};
      });
      expect(sample.physical).toBeCloseTo(sample.expected,4);
      expect(sample.heading[0]).toBeCloseTo(dx/Math.hypot(dx,dy),4);
      expect(sample.heading[1]).toBeCloseTo(dy/Math.hypot(dx,dy),4);
      samples.push({dx,dy,...sample});
    }finally{await driver.end();}
  }
  const ground=samples.map(s=>s.physical),screen=samples.map(s=>s.screen);
  expect(Math.max(...ground)/Math.min(...ground)).toBeCloseTo(1,4);
  expect(Math.max(...screen)/Math.min(...screen)).toBeCloseTo(2,3);
  await info.attach('directional-run-speeds',{body:JSON.stringify(samples,null,2),contentType:'application/json'});
  expect(errors).toEqual([]);
});

test('joystick · slower gaits keep travel, contact sounds and distance events synchronized',async({page},info)=>{
  const errors=observeErrors(page),{frame,stick}=await adventure(page),box=await stick.boundingBox();
  const driver=await pointerDriver(page,box,info.project.name);let holding=false;
  await frame.evaluate(()=>{
    for(const e of Scene.ents()){e.wander=0;e.tx=null;e.fx=e.x;e.fy=e.y;}
    window.__gaitSounds=[];window.__gaitMoved=[];window.__gaitOriginalSound=Sound.sfx;window.__gaitOriginalMoved=__bw.HOST.moved;
    Sound.sfx=(name,detail)=>{if(name==='step'){const p=Scene.debug().P,distance=ActorRig.distance(p),frame=ActorRig.phase(distance,p.run),image=(p.run?p.spr.r8:p.spr.w8)[p.d8||0][frame],gait=ActorRig.gait(p.run);__gaitSounds.push({wd:p.wd,run:p.run,frame,cycle:distance/gait.stride,grounded:!image.flight&&image.supports.length>0,offsets:gait.contacts,detail});}return __gaitOriginalSound(name,detail);};
    __bw.HOST.moved=(...args)=>{__gaitMoved.push(Scene.debug().P.wd);return __gaitOriginalMoved(...args);};
  });
  try{
    for(const [run,dx,dy]of [[false,1,0],[true,1,0],[true,1,1]]){
      await frame.evaluate(({dx,dy})=>{
        const {map:m,movementClear,movementTile}=Scene.debug(),[cx,cy]=Scene.towns()[1];
        const free=(x,y)=>{const i=y*m.w+x;return m.reg[i]===1&&m.seen[i]&&m.t[i]!==4&&m.t[i]!==6&&!m.solid[i]&&!m.occ.has(i);};
        // A dry tile can still cross a continuous wall or a bridge edge.
        const clearLane=(x,y)=>{
          for(let k=0;k<11*20;k++){
            const start=k/20,end=(k+1)/20;
            const ax=x+dx*start,ay=y+dy*start,bx=x+dx*end,by=y+dy*end;
            if(!Movement.clear(bx,by,movementTile,ax,ay)||!movementClear(ax,ay,bx,by))return false;
          }
          return true;
        };
        for(let y=cy-32;y<cy+32;y++)for(let x=cx-40;x<cx+40;x++){
          if(!Array.from({length:12},(_,k)=>[x+k*dx,y+k*dy]).every(([xx,yy])=>free(xx,yy)&&free(xx+1,yy)&&free(xx,yy+1))||!clearLane(x,y))continue;
          Scene.hop(x,y);window.__gaitSounds=[];window.__gaitMoved=[];return;
        }
        throw Error('No clear gait lane');
      },{dx,dy});
      await frame.waitForFunction(()=>!Scene.debug().map.pending);
      const screen=await frame.evaluate(([dx,dy])=>Scene.projectHeading(dx,dy),[dx,dy]);
      await driver.start();holding=true;await driver.move(...screen,run?.8:.45);
      try{
        await frame.waitForFunction(()=>Scene.debug().P.moving);
        const start=await frame.evaluate(()=>({wd:Scene.debug().P.wd,time:Scene.tacticalTime()}));
        await frame.waitForFunction(t=>Scene.tacticalTime()-t>=1800,start.time);
        const end=await frame.evaluate(()=>({wd:Scene.debug().P.wd,time:Scene.tacticalTime(),run:Scene.debug().P.run,mul:__bw.HOST.runMul(),gait:ActorRig.gait(Scene.debug().P.run)}));
        expect(end.run).toBe(run);
        const speed=(end.wd-start.wd)/((end.time-start.time)/1000),multiplier=run?end.mul:1;
        // The approved 30 FPS source cycles take 31 walk or 21 run frames, with two steps per cycle.
        const sourceCadence=2*60*30/(run?21:31);
        expect(speed).toBeCloseTo(end.gait.stride*end.gait.cadence/120*multiplier,3);
        expect(speed/end.gait.stride*120).toBeCloseTo(sourceCadence*multiplier,3);
      }finally{if(holding){await driver.end();holding=false;}}
      await frame.waitForFunction(()=>!Scene.traveling());
      const stopped=await frame.evaluate(run=>({wd:Scene.debug().P.wd,sounds:__gaitSounds,moved:__gaitMoved,expected:ActorRig.contacts(0,Scene.debug().P.wd,run)}),run);
      expect(stopped.sounds.length).toBe(stopped.expected);expect(stopped.sounds.length).toBeGreaterThanOrEqual(3);
      expect(stopped.sounds.every(s=>s.run===run&&s.grounded&&s.offsets.some(offset=>(s.cycle-offset+1)%1<.1))).toBe(true);
      expect(stopped.moved.length).toBe(Math.floor(stopped.wd));
      await frame.waitForTimeout(160);expect(await frame.evaluate(()=>__gaitSounds.length)).toBe(stopped.sounds.length);
      await frame.evaluate(()=>Scene.hop(...Scene.pos()));expect(await frame.evaluate(()=>__gaitSounds.length)).toBe(stopped.sounds.length);
    }
    const settledTime=await frame.evaluate(()=>Scene.tacticalTime());await frame.waitForFunction(t=>Scene.tacticalTime()-t>=600,settledTime);
    await screenshot(page,info,'grounded-cadence');
  }finally{if(holding)await driver.end();await frame.evaluate(()=>{Sound.sfx=__gaitOriginalSound;__bw.HOST.moved=__gaitOriginalMoved;delete window.__gaitOriginalSound;delete window.__gaitOriginalMoved;});}
  expect(errors).toEqual([]);
});


test('joystick · painted bodies and fitted gear face the direction of travel',async({page},info)=>{
  const errors=observeErrors(page),{frame}=await adventure(page);
  const result=await frame.evaluate(async()=>{
    const base={...__bw.HOST.app(),combo:5,build:0,wpn:-1,shield:-1,hat:-1,gear:{cloak:'cloak-wool',hands:'hands-plated',feet:'feet-steel'}},
      contact=CharacterBank.data('contact'),canvas=document.createElement('canvas');
    canvas.width=960;canvas.height=PaintedTwoBody.hairstyles(0).length*400;const g=canvas.getContext('2d');g.fillStyle='#eadbbd';g.fillRect(0,0,canvas.width,canvas.height);g.font='15px sans-serif';g.fillStyle='#302a21';
    const failures=[];let checked=0;
    for(const [i,[hairstyle]]of PaintedTwoBody.hairstyles(0).entries()){
      const look={...base,hairstyle};
      let sprite;for(let n=0;n<100;n++){sprite=Scene.debug().humanSprite(look);if(sprite)break;await new Promise(r=>setTimeout(r,30));}if(!sprite)throw Error('Facing sprite unavailable for '+hairstyle);
      for(const [row,state]of ['walk','run'].entries())for(let direction=0;direction<8;direction++){
        const images=state==='run'?sprite.r8:sprite.w8;
        for(const k of [0,6,12,18]){
          let image;for(let n=0;n<100;n++){image=images[direction][k];if(image?.gait===state&&image.paintedTwoBody&&!image.pendingParts)break;await new Promise(r=>setTimeout(r,30));}
          if(image?.gait!==state||!image.paintedTwoBody||image.pendingParts)throw Error('Facing frame unavailable');
          // W10 records 224×272 cells at a ground point of (112,219).
          // West views reflect the east key half a stride later.
          const facing=['S','SE','E','NE','N','NE','E','SE'][direction];
          const west=direction>=1&&direction<=3;
          const count=state==='walk'?12:14;
          const phase=Math.floor(((k/24+(west ? .5 : 0))%1)*count);
          const registration=contact[state+facing][phase];
          const sample={hairstyle,state,direction,k};
          if(image.motionKey!==phase||image.gaitFrame!==k)failures.push({...sample,phase,actual:image.motionKey,frame:image.gaitFrame});
          const {width,height}=image;
          const rgba=image.getContext('2d').getImageData(0,0,width,height).data;
          const opaque=(x,y)=>x>=0&&x<width&&y>=0&&y<height&&rgba[(y*width+x)*4+3]>=190;
          for(let foot=0;foot<2;foot++){
            // Choose the lowest of the heel, ball and toe in camera space.
            const points=registration[foot],bottom=Math.max(...points.map(p=>p[1]));
            const [x,y]=points.findLast(p=>p[1]===bottom);
            const wanted=[image.originX+(west?112-x:x-112)*72/182,image.originY+(y-219)*72/182];
            const actual=image.projectedFeet[foot];
            if(wanted.some((value,axis)=>!Number.isFinite(value)||!Number.isFinite(actual[axis])||Math.abs(actual[axis]-value)>.001))
              failures.push({...sample,foot,actual,wanted});
            // Inspect the bottom of each solid column in the registered
            // seven-pixel search radius. Require an exact pixel centre,
            // an exposed edge, and the closest fit by the sole metric.
            const [px,py]=image.feet[foot],col=Math.floor(px),line=Math.floor(py);
            const [cx,cy]=wanted.map(Math.floor);
            const gap=(u,v)=>Math.abs(u-wanted[0])+1.35*Math.abs(v-wanted[1]);
            let nearest=Infinity;
            for(let u=cx-7;u<=Math.ceil(wanted[0])+7;u++){
              let bottom=-1;
              for(let v=cy-7;v<=Math.ceil(wanted[1])+7;v++)if(opaque(u,v))bottom=v;
              if(bottom>=0&&!opaque(u,bottom+1))nearest=Math.min(nearest,gap(u+.5,bottom+.5));
            }
            if(px!==col+.5||py!==line+.5||!opaque(col,line)||opaque(col,line+1)||
              !Number.isFinite(nearest)||Math.abs(gap(px,py)-nearest)>.001)
              failures.push({...sample,foot,paint:[px,py],wanted,nearest,solid:opaque(col,line),below:opaque(col,line+1)});
          }
          if(k===6){const top=(2*i+row)*200,x=direction*120+60,y=top+180;g.fillText(state+' '+['S','SW','W','NW','N','NE','E','SE'][direction],direction*120+15,top+20);g.drawImage(image,x-image.originX*2,y-image.originY*2,image.width*2,image.height*2);}
          checked++;
        }
      }
    }
    return{failures,checked,data:canvas.toDataURL()};
  });
  expect(result.failures).toEqual([]);expect(result.checked).toBe(256);
  const path=info.outputPath('painted-facing-directions.png');await require('node:fs/promises').writeFile(path,Buffer.from(result.data.split(',')[1],'base64'));await info.attach('painted-facing-directions',{path,contentType:'image/png'});
  await screenshot(page,info,'painted-facing-world');expect(errors).toEqual([]);
});
