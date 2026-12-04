const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot } = require('./flow');
const { drivePath } = require('./movement');

async function adventure(page) {
  await page.goto('/__visual?scene=tallyport');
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
  await expect(frame.locator('#sheet')).toBeHidden();
  await expect(frame.locator('#say')).toBeHidden();

  await frame.evaluate(at => Scene.hop(...at), close);
  await tapCanvas(frame, tap, touch);
  const bank = frame.locator('#sheet');
  await expect(bank).toBeVisible();
  await expect(bank).toContainText('Your account');
  // Canvas interaction suppresses click-through to overlays for 450 ms.
  await frame.waitForTimeout(470);
  const coach = frame.locator('[data-a=coachok]');
  if (await coach.isVisible()) await coach.click();
  await expect(frame.locator('#coach')).toBeHidden();
  await expect(stick).toHaveAttribute('aria-disabled', 'true');
  // The sheet physically covers the thumb control. Native keys still reach the
  // scene's window, so they exercise the shared modal input guard.
  await frame.locator('body').evaluate(body => { body.tabIndex = -1; body.focus({ preventScroll: true }); });
  for(const key of keys)await page.keyboard.down(key);
  try { await settled(frame); } finally { for(const key of keys)await page.keyboard.up(key); }
  expect(await position(frame)).toEqual(close);
  await frame.locator('.sheet-x').click();
  await expect(stick).toHaveAttribute('aria-disabled', 'false');
  await frame.locator('body').evaluate(body => body.focus({ preventScroll: true }));
  for(const key of keys)await page.keyboard.down(key);
  try { await frame.waitForFunction(at=>Scene.pos().every((n,i)=>n===at[i]),target); } finally { for(const key of keys)await page.keyboard.up(key); }
  await expect.poll(() => position(frame)).toEqual(target);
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
  const errors=observeErrors(page),{frame,stick}=await adventure(page);
  await frame.evaluate(()=>{__bw.S.gd=3;__bw.S.tut=0;Scene.enterHall(1);});
  // Keep the real first-day instructor and dummy. Let the existing welcome
  // dialogue arrive before preparing the interrupted-movement position.
  await expect(frame.locator('#say-text')).toContainText('have a look at you');
  await frame.evaluate(()=>__bw.ACT.closesheet());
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
        const {map:m}=Scene.debug(),[cx,cy]=Scene.towns()[1];
        const free=(x,y)=>{const i=y*m.w+x;return m.reg[i]===1&&m.seen[i]&&!m.solid[i]&&!m.occ.has(i);};
        for(let y=cy-32;y<cy+32;y++)for(let x=cx-40;x<cx+40;x++){
          if(!Array.from({length:12},(_,k)=>[x+k*dx,y+k*dy]).every(([xx,yy])=>free(xx,yy)&&free(xx+1,yy)&&free(xx,yy+1)))continue;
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
      art=ArtData.twoBodyMovement,canvas=document.createElement('canvas');
    canvas.width=960;canvas.height=PaintedTwoBody.hairstyles(0).length*400;const g=canvas.getContext('2d');g.fillStyle='#eadbbd';g.fillRect(0,0,canvas.width,canvas.height);g.font='15px sans-serif';g.fillStyle='#302a21';
    const failures=[];let checked=0;
    for(const [i,[hairstyle]]of PaintedTwoBody.hairstyles(0).entries()){
      const look={...base,hairstyle},plate=art.cuts.short.banks.plate;
      let sprite;for(let n=0;n<100;n++){sprite=Scene.debug().humanSprite(look);if(sprite)break;await new Promise(r=>setTimeout(r,30));}if(!sprite)throw Error('Facing sprite unavailable for '+hairstyle);
      for(const [row,state]of ['walk','run'].entries())for(let direction=0;direction<8;direction++){
        const images=state==='run'?sprite.r8:sprite.w8;
        for(const k of [0,6,12,18]){
          let image;for(let n=0;n<100;n++){image=images[direction][k];if(image?.gait===state&&image.paintedTwoBody&&!image.pendingParts)break;await new Promise(r=>setTimeout(r,30));}
          if(image?.gait!==state||!image.paintedTwoBody||image.pendingParts)throw Error('Facing frame unavailable');
          const phase=PaintedTwoBody.indexFor(art,state,k/ArtData.painted.frames);
          const [source,mirror]=art.frames['man/'+state+'/'+art.heading[direction]][phase];
          const soles=(plate?.[source]||art.banks.plate[source]).soles;
          for(let foot=0;foot<2;foot++)for(let axis=0;axis<2;axis++){
            const actual=image.feet[foot][axis]-(axis?image.originY:image.originX);
            const coordinate=soles[mirror?1-foot:foot][axis];
            const wanted=(coordinate-(axis?art.ground:art.cell/2))*art.scale*(!axis&&mirror?-1:1);
            if(Math.abs(actual-wanted)>.001)failures.push({hairstyle,state,direction,k,foot,axis,actual,wanted});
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
