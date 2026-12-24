const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot } = require('./flow');
const { registeredPage, registeredAction, closeRegisteredPage, advanceDialogueUntil } = require('./menu-helpers');

async function scene(page, name) {
  await page.goto('/__visual?scene=' + name);
  await expect(page.locator('body')).toHaveAttribute('data-ready', name, { timeout: 45000 });
  return page.frames().find(frame => frame.url().includes('visual_test=1'));
}

test('NPC names stay anchored and a tap selects the speaker and reveals the job', async ({page},info) => {
  if(!info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page), frame=await scene(page,'tallyport');
  const npc=await frame.evaluate(()=>{
    const {map}=Scene.debug();
    const sighting=Scene.ents().filter(e=>e.kind==='npc'&&e.r===1&&e.name==='Pim Underhill').map(e=>({
      e,lane:[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>
        [4,3,2,1].map(n=>[e.x+dx*n,e.y+dy*n])).find(path=>path.every(([x,y])=>{
        const i=y*map.w+x;
        return !map.solid[i]&&map.t[i]!==4&&!map.occ.has(i);
      }))
    })).find(({lane})=>lane);
    if(!sighting)throw Error('No clear approach to Pim');
    const {e,lane}=sighting;
    Scene.hop(...lane[0]);
    return {name:e.name, job:e.sub, path:lane.slice(1)};
  });
  await frame.waitForFunction(()=>!Scene.debug().map.pending);
  const plate=frame.locator('.npc-nameplate').filter({hasText:npc.name});
  await require('./movement').drivePath(frame,npc.path,false);
  await expect(plate).toBeVisible();
  await expect(plate.locator('b')).toHaveText(npc.name);
  await expect(plate.locator('small')).toBeHidden();
  const checkName=async weight=>{
    const geometry=await plate.evaluate(button=>{
      const actor=Scene.find(e=>e.name===button.getAttribute('aria-label'));
      const {cam,zoom}=Scene.debug(),stage=document.querySelector('#stage').getBoundingClientRect();
      return {weight:getComputedStyle(button.querySelector('b')).fontWeight,
        gap:(actor.rendered.headY-cam.y)*zoom+stage.top-button.getBoundingClientRect().bottom};
    });
    expect(geometry.weight).toBe(weight);
    expect(geometry.gap).toBeGreaterThanOrEqual(-1);
    expect(geometry.gap).toBeLessThanOrEqual(1);
  };
  await checkName('400');
  await frame.waitForTimeout(5300);
  await expect(plate).toBeVisible();
  if(info.project.use.hasTouch)await plate.tap();else await plate.click();
  await expect(plate).toHaveAttribute('aria-pressed','true');
  await expect(registeredPage(frame,'dialogue.town')).toBeHidden();
  await expect(plate.locator('small')).toBeVisible();
  await expect(plate.locator('small')).toHaveText(npc.job);
  await checkName('700');
  await screenshot(page,info,'npc-name-and-job');
  const point=await frame.evaluate(name=>{
    const e=Scene.find(a=>a.name===name), {cam,zoom}=Scene.debug();
    const [x,y]=Scene.projectGround(e.fx+.5,e.fy+.5);
    return {x,y:y-4*zoom};
  },npc.name);
  const canvas=frame.locator('#stage');
  if(info.project.use.hasTouch)await canvas.tap({position:point});else await canvas.click({position:point});
  const town=registeredPage(frame,'dialogue.town');
  await expect(town.getByRole('heading',{name:npc.name,exact:true})).toBeVisible();
  await expect(town.getByText(npc.job,{exact:true})).toBeVisible();
  const press=button=>info.project.use.hasTouch?button.tap():button.click();
  const pimReplies=['Ask about studying with Odalys','This place'];
  await expect(town.locator('[data-menu-action="town-talk"]')).toHaveText(pimReplies);
  for(const name of [...pimReplies,'Close']){
    const reply=town.getByRole('button',{name,exact:true});
    await expect(reply).toBeEnabled();
    await expect(reply).toBeInViewport({ratio:1});
  }
  await expect(town.getByRole('button',{name:'More replies',exact:true})).toHaveCount(0);
  await expect(town.getByRole('button',{name:'Previous replies',exact:true})).toHaveCount(0);
  await screenshot(page,info,'resident-reading-panel');
  if(!info.project.use.hasTouch){
    await page.setViewportSize({width:1280,height:800});
    await screenshot(page,info,'npc-name-and-job-desktop');
  }
  await closeRegisteredPage(town);

  // The training directory must keep every option and Close reachable in portrait.
  await page.setViewportSize({width:390,height:720});
  await frame.evaluate(()=>{
    Scene.enterHall(1);
    const master=Scene.find(e=>e.kind==='master'&&e.r===1);
    const {map}=Scene.debug();
    const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[master.x+dx,master.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
    if(!at)throw Error('No clear approach to the Tallyport dojo master');
    Scene.hop(...at);
  });
  const contact=frame.locator('#world-contact');
  await expect(contact).toHaveAccessibleName('Hesper Coyle');
  await press(contact);
  const masterService=registeredPage(frame,'services.town').getByRole('button',{name:'Talk to the master',exact:true});
  if(await masterService.isVisible())await press(masterService);
  const training=registeredPage(frame,'dojo.training');
  await expect(training.getByRole('heading',{name:'Hesper Coyle',exact:true})).toBeVisible();
  const entries=['Study the local exercise','Official meeting','Learn and practice SQL','Advancement goods and orders'];
  if(await frame.evaluate(()=>!!__bw.S.seen['intro.practice']))entries.push('Watch a practice match');
  await expect(training.getByRole('list').getByRole('button')).toHaveCount(entries.length);
  for(const label of entries){
    const option=training.getByRole('button',{name:new RegExp('^'+label)});
    await expect(option).toBeEnabled();
    await option.scrollIntoViewIfNeeded();
    await expect(option).toBeInViewport({ratio:1});
  }
  await expect(training.getByRole('button',{name:'Close',exact:true})).toBeInViewport({ratio:1});
  await closeRegisteredPage(training);
  expect(errors).toEqual([]);
});

test('directional NPCs walk, differ in appearance, and turn to the player', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await scene(page, 'tallyport');
  const town = await frame.evaluate(() => {
    const rival = Scene.find(e => e.kind === 'rival' && e.r === 1);
    Scene.hop(...Scene.safePosition([rival.x - 4, rival.y + 1], 1));
    return { name: rival.name, position: [rival.fx, rival.fy] };
  });
  await frame.waitForFunction(({ name, position }) => {
    const rival = Scene.find(e => e.name === name);
    // This is a gait measurement. Retry an idle rival's ordinary wander choice
    // immediately if the previous direction met a wall or another resident.
    if(rival.tx==null)rival.t=0;
    return rival.tx != null && rival.walk > 1 &&
      Math.hypot(rival.fx - position[0], rival.fy - position[1]) > .1;
  }, town);
  const motion = await frame.evaluate(async name => {
    const e = Scene.find(e => e.name === name), { npcPose } = Scene.debug();
    const steps = await new Promise(resolve => {
      const samples = [];let previous=null,maxDistanceError=0;
      const start = performance.now();
      function sample() {
        if(e.tx==null)e.t=0;
        const point=[e.fx,e.fy,e.wd||0];
        if(previous)maxDistanceError=Math.max(maxDistanceError,Math.abs(point[2]-previous[2]-Math.hypot(point[0]-previous[0],point[1]-previous[1])));
        previous=point;
        if (e.tx != null) samples.push([e.fx, e.fy, npcPose(e).frame, ActorRig.distance(e), ActorRig.gait(!!e.npcRun,e.gaitProfile).stride * (e.npcLook.height || 1)]);
        if (performance.now() - start > 8500 || new Set(samples.map(s => s[2])).size >= 3) resolve({samples,maxDistanceError});
        else requestAnimationFrame(sample);
      }
      sample();
    });
    return {
      positions: new Set(steps.samples.map(s => s.slice(0, 2).join(','))).size,
      frames: new Set(steps.samples.map(s => s[2])).size,
      maxDistanceError: steps.maxDistanceError,
      phaseMatches: steps.samples.every(([, , frame, distance, stride]) => frame === Math.floor(distance / stride * ArtData.painted.frames) % ArtData.painted.frames),
    };
  }, town.name);
  expect(motion.positions).toBeGreaterThan(2);
  expect(motion.frames).toBeGreaterThanOrEqual(3);
  expect(motion.maxDistanceError).toBeLessThan(1e-8);expect(motion.phaseMatches).toBe(true);

  const sprites = await frame.evaluate(async () => {
    // The audit samples poses offscreen. Pause ambient draws so a different
    // resident cannot retire a fitted atlas between samples.
    Scene.pause();
    const { npcPose, npcFrame, npcCache } = Scene.debug(), count=ArtData.painted.frames;
    const actor = Scene.debug().world.ents.find(e => e.kind === 'odalys');
    const guide = Scene.guideEnt() || Scene.guidePut(actor.x, actor.y + 2), look = actor.npcLook;
    const tunic = { ...look, combo: 6, key: 'cloth-reference' };
    async function readyPose(appearance, pose) {
      const state=PaintedCharacterView.state(appearance,pose.row),deadline=performance.now()+5000;
      do {
        const image=npcFrame(appearance,pose);
        if(image?.gait===state&&image.gaitFrame===pose.frame&&!image.pendingParts)return image;
        await new Promise(requestAnimationFrame);
      } while(performance.now()<deadline);
      throw Error('NPC frame did not load: '+[appearance.key,state,pose.source,pose.frame].join('/'));
    }
    for(const appearance of [look,guide.npcLook,tunic])for(let source=0;source<8;source++)
      for(const row of [0,5])await readyPose(appearance,{row,source,frame:0});
    const vectors = [[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
    const sheet = document.createElement('canvas');
    const size = 128, rootX = 64, rootY = 96;
    sheet.width = size * 4; sheet.height = 24 + size * 4;
    sheet.style.cssText = 'position:fixed;z-index:999;top:48%;left:50%;transform:translate(-50%,-50%);width:min(512px,calc(100vw - 24px));height:auto;background:#485362;border:2px solid #b5ad98;';
    const strip = sheet.getContext('2d'), views = [], frames = [];
    strip.fillStyle = '#f0e8d8'; strip.font = '14px sans-serif'; strip.fillText('Odalys Brine', 12, 21);
    function aligned(source) {
      const display = document.createElement('canvas');
      display.width = display.height = size;
      const ctx = display.getContext('2d');
      ctx.drawImage(source, rootX - source.originX, rootY - source.originY);
      return display;
    }
    for (const [dx, dy] of vectors) {
      const pose = npcPose({ ...actor, fx: 0, fy: 0, tx: dx, ty: dy, wd: 0, gaitOffset: 0, npcRun: false });
      const display = aligned(await readyPose(look, pose));
      views.push(display.toDataURL());
      frames.push(pose);
      strip.drawImage(display, (pose.direction % 4) * size, 24 + (pose.direction >> 2) * size);
    }
    const south = frames[0], southFrame = await readyPose(look, south), base = aligned(southFrame);
    const headTop = rootY - southFrame.originY + southFrame.anchor[0];
    const pixelDiff = (image, x, y, w, h, reference=base) => {
      const a = reference.getContext('2d').getImageData(x, y, w, h).data;
      const b = image.getContext('2d').getImageData(x, y, w, h).data;
      return a.reduce((n, value, i) => n + Math.abs(value - b[i]), 0);
    };
    const alternateTone = look.skinTone==='dark' ? 'standard' : 'dark';
    const tone = aligned(await readyPose({ ...look, skinTone:alternateTone, key: 'tone-sample' }, south));
    const silverHair = aligned(await readyPose({ ...look, hc:['#8c8c8c','#ffffff'], key:'hair-colour-sample' }, south));
    const clothReference=aligned(await readyPose(tunic,south));
    const cloth = aligned(await readyPose({ ...tunic,cloth: '#5592ba', key: 'cloth-sample' }, south));
    const walkSources = [];
    // These are synthetic frame samples, so let the renderer derive stride
    // progress from each frame instead of carrying the initial zero-distance pose.
    for(let sample=0;sample<8;sample++)walkSources.push(await readyPose(look,{...south,frame:sample*(count/8),progress:undefined}));
    const walkFrames = walkSources.map(image => aligned(image).toDataURL());
    const materialY = 24 + size * 2;
    strip.drawImage(base, 0, materialY); strip.drawImage(tone, size, materialY); strip.drawImage(cloth, size * 2, materialY);
    strip.drawImage(aligned(await readyPose(guide.npcLook, south)), size * 3, materialY);
    const side = frames[6];
    // Use the same actor's fitted tunic to measure the boot sole. Odalys's
    // running robe can extend below the boot in this projection.
    const runs = [];
    for(let frame=0;frame<count;frame++)runs.push(await readyPose(tunic,{...side,row:5,frame,progress:undefined}));
    const headWidths = runs.map(image => image.anchor[2]);
    // Pair each airborne image with the next landing to compare the same lead foot.
    const runGait=ActorRig.gait(true,actor.gaitProfile);
    // Compare physical clearance on the reference gait scale. The two-pixel
    // visible clearance and solid-contact bounds below stay in world pixels.
    const scaleToReference=ActorRig.gait(true).stride/runGait.stride;
    const grounded = runGait.contacts.map(phase=>Math.round(phase*count)%count);
    const airborne = grounded.map(frame=>{
      const candidates=Array.from({length:4},(_,i)=>(frame+count-i-1)%count);
      return candidates.find(k=>runs[k].flight && runs[k].feet.every(foot=>foot[3]*scaleToReference>=.06));
    });
    if(airborne.some(frame=>frame==null))throw Error('Missing clear flight immediately before a landing');
    const runPixels = Object.fromEntries([...grounded, ...airborne].map(frame => {
      const canvas = aligned(runs[frame]);
      return [frame, canvas.getContext('2d').getImageData(0, 0, size, size).data];
    }));
    const opaque = (frame, x, y) => x >= 0 && x < size && y >= 0 && y < size &&
      runPixels[frame][(y * size + x) * 4 + 3] > 160;
    const alignedPoint = (image, x, y) => {
      return [rootX - image.originX + x, rootY - image.originY + y];
    };
    // Side-on projection still places the two feet in different depth lanes.
    // Compare the lowest visible pixel near each projected heel's landing column.
    const runBottom = (frame, supportX) => {
      for (let y = size - 1; y >= 0; y--) {
        for (let x = Math.max(0, Math.ceil(supportX - 2.5)); x <= Math.min(size - 1, Math.floor(supportX + 1.5)); x++) {
          if (opaque(frame, x, y)) return y + .5;
        }
      }
      return -1;
    };
    const soleVisible = (frame, pointX, pointY) => {
      for (let y = Math.floor(pointY) - 2; y <= Math.ceil(pointY) + 1; y++) {
        for (let x = Math.floor(pointX) - 2; x <= Math.ceil(pointX) + 1; x++) {
          if (Math.hypot(x + .5 - pointX, y + .5 - pointY) <= 2 && opaque(frame, x, y)) return true;
        }
      }
      return false;
    };
    for (const [i, frame] of [grounded[0],airborne[0],grounded[1],airborne[1]].entries()) {
      strip.drawImage(aligned(runs[frame]), i * size, 24 + size * 3);
    }
    const skinDelta = pixelDiff(tone, 0, headTop, size, 15);
    const hairDelta = pixelDiff(silverHair, 0, headTop, size, 12);
    const hairBootDelta = pixelDiff(silverHair, 0, rootY - 12, size, size - rootY + 12);
    const clothDelta = pixelDiff(cloth, 0, headTop + 17, size, 22,clothReference);
    const bootTop = rootY - 12;
    const bootDelta = pixelDiff(tone, 0, bootTop, size, size - bootTop);
    const bootPixels = base.getContext('2d').getImageData(0, bootTop, size, size - bootTop).data;
    const bootVisible = bootPixels.some((value, index) => index % 4 === 3 && value > 160);
    const gaitFramesMatch = walkSources.every((image, sample) => image.gait === 'walk' && image.gaitFrame === sample * (count / 8)) &&
      runs.every((image, frame) => image.gait === 'run' && image.gaitFrame === frame);
    const runFlight = grounded.map((frame, i) => {
      const landing = runs[frame], flight = runs[airborne[i]];
      if(landing.supports.length!==1)throw Error('Expected one planted foot at run contact '+frame);
      const [columnX, groundY] = alignedPoint(landing, ...landing.supports[0]);
      const landingBottom = runBottom(frame, columnX);
      const flightBottom = runBottom(airborne[i], columnX);
      return {
        grounded: landing.flight === false && landing.supports.length === 1,
        airborne: flight.flight === true && flight.supports.length === 0,
        landingGap: Math.abs(groundY - landingBottom),
        visible: flightBottom >= 0,
        lift: landingBottom - flightBottom,
        feet: flight.feet.map(([x, y, projectedGroundY, height]) => ({
          referenceHeight:height*scaleToReference,
          lift: projectedGroundY - y,
          visible: soleVisible(airborne[i], ...alignedPoint(flight, x, y)),
        })),
      };
    });
    // Fill both LRUs deliberately. Different appearance keys at one pose
    // exercise composed frames but reuse the same anatomical source pixels.
    // Walk all active frames in eight independently projected headings so pixel-cache
    // saturation does not depend on which NPCs happened to animate beforehand.
    for (let source = 0; source < 8; source++) for (let frame = 0; frame < count; frame++)
      await readyPose({ ...look, key: 'eviction-sample-' + source + '-' + frame }, { row: 0, frame, source });
    document.body.append(sheet);
    sheet.id = 'npc-visual-evidence';
    return { directions: frames.map(({direction,row,source,flip})=>[direction,row,source,flip]), painted: new Set(views).size,
      walking: new Set(walkFrames).size, gaitFramesMatch, runHeadRange: Math.max(...headWidths) - Math.min(...headWidths),
      runFlight, skinDelta, hairDelta, hairBootDelta, clothDelta, bootDelta, bootVisible, cache: npcCache(),
      guideName: guide.name, guideLook: guide.npcLook, odalys: look };
  });
  expect(sprites.directions).toEqual(Array.from({length:8},(_,heading)=>[heading,0,heading,0]));
  expect(sprites.painted).toBe(8);
  expect(sprites.walking).toBeGreaterThan(5);
  expect(sprites.gaitFramesMatch).toBe(true);
  expect(sprites.runHeadRange).toBeLessThan(2);
  for (const step of sprites.runFlight) {
    expect(step.grounded).toBe(true);
    expect(step.airborne).toBe(true);
    expect(step.landingGap).toBeLessThanOrEqual(2);
    expect(step.visible).toBe(true);
    expect(step.lift).toBeGreaterThanOrEqual(2);
    expect(step.feet).toHaveLength(2);
    for (const foot of step.feet) {
      expect(foot.referenceHeight).toBeGreaterThanOrEqual(.06);
      expect(foot.lift).toBeGreaterThanOrEqual(2);
      expect(foot.visible).toBe(true);
    }
  }
  expect(sprites.skinDelta).toBeGreaterThan(500);
  expect(sprites.hairDelta).toBeGreaterThan(200);
  expect(sprites.hairBootDelta).toBe(0);
  expect(sprites.clothDelta).toBeGreaterThan(1000);
  expect(sprites.bootVisible).toBe(true);
  expect(sprites.bootDelta).toBe(0);
  expect(sprites.cache).toMatchObject({ limit: 768, budgetBytes:16*1024*1024, materials:32, materialLimit:32, assetLimit:48*1024*1024 });
  expect(sprites.cache.frames).toBeLessThanOrEqual(sprites.cache.limit);
  expect(sprites.cache.bytes).toBeGreaterThan(0);
  expect(sprites.cache.bytes).toBeLessThanOrEqual(sprites.cache.budgetBytes);
  expect(sprites.cache.assetBytes).toBeLessThanOrEqual(sprites.cache.assetLimit);
  expect(sprites.guideName).toBe('Tamsin');
  expect(sprites.guideLook).not.toEqual(sprites.odalys);
  await screenshot(page, info, 'npc-directions-and-materials');
  await frame.evaluate(() => { document.querySelector('#npc-visual-evidence').remove(); Scene.guideOff(); Scene.resume(); });
  await screenshot(page, info, 'npc-roaming-town');

  const approachProof = await frame.evaluateHandle(() => {
    const { map, world, npcPose, movementClear } = Scene.debug();
    const e = world.ents.find(actor => actor.kind === 'odalys');
    // A return visit uses the regular conversation panel. The first visit is
    // exercised in the story portrait case below.
    const campaign=__bw.S.pilgrimage.campaign;
    campaign.heardOffer=true;
    Object.assign(campaign.completed,{'M-05':true,'M-06':true,'M-07':true});
    const initial = npcPose(e).direction;
    const approach = [[1, 0], [-1, 0], [0, -1]].find(([dx, dy]) => {
      const index = (e.x + dx) + (e.y + dy) * map.w;
      return map.t[index] !== 4 && !map.solid[index] && !map.occ.has(index)&&
        movementClear(e.x+dx,e.y+dy,e.x,e.y);
    });
    if (!approach) throw Error('No open direction beside ' + e.name);
    const [dx, dy] = approach;
    const layer = document.getElementById('npc-nameplates');
    let observed, observationFrame;
    function observeNameplate(){
      const plate = Array.from(layer.children).find(label=>label.getAttribute('aria-label')===e.name);
      if(plate){
        const bounds=plate.getBoundingClientRect();
        const hit=document.elementFromPoint(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
        if(bounds.width&&bounds.height&&plate.contains(hit)&&Number(getComputedStyle(plate).opacity)>.5){
          observed=plate.innerText;
          return;
        }
      }
      observationFrame=requestAnimationFrame(observeNameplate);
    }
    observationFrame=requestAnimationFrame(observeNameplate);
    Scene.hop(e.x + dx, e.y + dy);
    return {
      staff:{initial,expected:NpcAppearance.direction(dx,dy),name:e.name},
      readNameplate:()=>observed,
      stop:()=>cancelAnimationFrame(observationFrame)
    };
  });
  const staff = await approachProof.evaluate(proof=>proof.staff);
  try{
    expect(staff.initial).not.toBe(staff.expected);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    await expect.poll(()=>approachProof.evaluate(proof=>proof.readNameplate())).toContain(staff.name);
  }finally{
    await approachProof.evaluate(proof=>proof.stop());
    await approachProof.dispose();
  }
  const speaker=frame.getByRole('button',{name:staff.name,exact:true});
  // Tap Odalys's painted actor. Verify direct contact independently of the name.
  const contact=speaker.and(frame.locator('#world-contact'));
  await contact.evaluate((button,name)=>{
    window.npcFacingClick=null;
    button.addEventListener('click',event=>{
      if(button.getAttribute('aria-label')===name){
        window.npcFacingClick={trusted:event.isTrusted,camera:{...Scene.debug().cam}};
      }
    },{capture:true,once:true});
  },staff.name);
  if(info.project.use.hasTouch)await contact.tap();
  else await contact.click();
  const odalysDirectory=registeredPage(frame,'services.town');
  const odalysService=odalysDirectory.getByRole('button',{name:'Talk to Odalys',exact:true});
  if(await odalysService.isVisible())await odalysService.click();
  const panel=registeredPage(frame,'dialogue.story');
  await expect(panel.getByRole('heading',{name:staff.name,exact:true})).toBeVisible();
  const hit=await frame.evaluate(()=>window.npcFacingClick);
  expect(hit).toMatchObject({trusted:true});
  await expect(panel.locator('.menu-ui-summary')).not.toBeEmpty();
  const bounds=await panel.evaluate(element=>{
    const rect=element.getBoundingClientRect(), stage=document.querySelector('#stage').getBoundingClientRect();
    return {cam:Scene.debug().cam,bottom:stage.bottom-rect.bottom,left:rect.left-stage.left,right:stage.right-rect.right,
      fits:element.scrollHeight<=element.clientHeight+1};
  });
  expect(bounds.cam).toEqual(hit.camera);
  expect(bounds.bottom).toBeGreaterThanOrEqual(0);
  expect(bounds.bottom).toBeLessThan(32);
  expect(Math.min(bounds.left,bounds.right)).toBeGreaterThanOrEqual(0);
  expect(bounds.fits).toBe(true);
  const fitted = 'art/p/named/'+staff.name.toLowerCase().replaceAll(' ','-')+'.webp';
  const portrait=panel.locator('.menu-ui-portrait img');
  await expect(portrait).toHaveAttribute('src', fitted);
  await expect.poll(()=>portrait.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await screenshot(page,info,'authored-speaker-portrait');
  expect(await frame.evaluate(name => Scene.debug().npcPose(Scene.find(e => e.name === name)).direction, staff.name))
    .toBe(staff.expected);
  await closeRegisteredPage(panel);
  if(await odalysDirectory.isVisible())await closeRegisteredPage(odalysDirectory);
  const resident=await frame.evaluate(()=>{
    const {world,movementClear}=Scene.debug();
    for(const actor of world.ents.filter(e=>e.kind==='folk'&&e.r===1&&!e.shipPerson&&!e.hidden&&!e.dojoStudy&&!e.venueId&&e.tx==null)){
      for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){
        const x=actor.x+dx,y=actor.y+dy,cell=y*world.w+x;
        if(world.t[cell]===4||world.solid[cell]||world.occ.has(cell)||!movementClear(x,y,actor.x,actor.y))continue;
        Scene.warp(x,y);
        if(!Scene.farmReach(actor))continue;
        actor.wander=0;
        return actor.name;
      }
    }
    throw Error('No ordinary speaker with a clear approach found');
  });
  await frame.waitForFunction(name=>Scene.ents().some(e=>e.name===name&&Number.isFinite(Scene.debug().interactionDistance(e))),resident,{timeout:10000});
  await frame.evaluate(name=>{
    const actor=Scene.find(e=>e.name===name&&Number.isFinite(Scene.debug().interactionDistance(e)));
    __bw.HOST.interact(actor);
  },resident);
  const residentDialogue=registeredPage(frame,'dialogue.story');
  await expect(residentDialogue.getByRole('heading',{name:resident,exact:true})).toBeVisible();
  await expect(residentDialogue.locator('.menu-ui-portrait img, .menu-ui-portrait canvas')).toHaveCount(0);
  await screenshot(page,info,'text-only-speaker');
  expect(errors).toEqual([]);
});

test('named dialogue and story portraits follow the person across legacy picture IDs',async({page})=>{
  const frame=await scene(page,'tallyport');
  const portraits=[];
  for(const name of ['Hob Sedge','Nym Sable','Calla Vane']){
    const target=await frame.evaluate(name=>{
      const {world}=Scene.debug(), actor=world.ents.find(e=>e.name===name && e.kind==='npc');
      const at=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[actor.x+dx,actor.y+dy])
        .find(([x,y])=>!world.solid[y*world.w+x]&&!world.occ.has(y*world.w+x));
      if(!at)throw Error('No clear approach to '+name);
      Scene.warp(...at);
      return {legacy:actor.pt,fitted:'art/p/named/'+name.toLowerCase().replaceAll(' ','-')+'.webp'};
    },name);
    const contact=frame.locator('#world-contact');
    await expect(contact).toHaveAccessibleName(name);
    await contact.click();
    const dialogue=registeredPage(frame,'dialogue.town');
    await expect(dialogue.getByRole('heading',{name,exact:true})).toBeVisible();
    const portrait=dialogue.locator('img.menu-ui-portrait-image');
    await expect(portrait).toHaveAttribute('src',target.fitted);
    const width=expect.poll(()=>portrait.evaluate(img=>img.naturalWidth));
    if(name==='Calla Vane')await width.toBe(352);
    else await width.toBeGreaterThan(0);
    portraits.push(target);
    await closeRegisteredPage(dialogue);
  }
  expect(portraits[0].legacy).toBe(portraits[1].legacy);
  expect(portraits[0].fitted).not.toBe(portraits[1].fitted);
  await frame.evaluate(()=>{
    const dojo=Scene.debug().world.blds.find(building=>building.r===1&&building.townLandmark==='dojo');
    const {outside}=dojo.plan.doors[0];
    Scene.warp(dojo.x+outside.x,dojo.y+outside.y);
  });
  await frame.waitForFunction(()=>__bw.S.region===1&&!Scene.debug().map.pending);
  await frame.evaluate(()=>{
    __bw.S.seen['intro.practice']=1;
    Scene.enterHall(1);
    const odalys=Scene.find(e=>e.kind==='odalys');
    const {map}=Scene.debug();
    const at=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[odalys.x+dx,odalys.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
    if(!at)throw Error('No clear approach to Odalys');
    Scene.hop(...at);
    __bw.HOST.interact(odalys);
  });
  const odalysService=registeredPage(frame,'services.town').getByRole('button',{name:'Talk to Odalys',exact:true});
  if(await odalysService.isVisible())await odalysService.click();
  const opening=frame.getByRole('dialog',{name:'Story',exact:true});
  const image=opening.locator('img.tt-pt');
  await expect(opening).toContainText('Odalys Brine');
  await expect(image).toHaveAttribute('src','art/p/named/odalys-brine.webp');
  await expect.poll(()=>image.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await opening.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(image).toHaveCount(0);
  await opening.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(image).toHaveAttribute('src','art/p/named/odalys-brine.webp');
  await opening.getByRole('button',{name:'Return later',exact:true}).click();
  await expect(opening).toBeHidden();
  // Preserve the historical card and fitted portrait checks without
  // offering the retired letter in the new conversation.
  await frame.evaluate(()=>__bw.ACT.letter());
  const letter=registeredPage(frame,'journal.letter');
  const next=letter.getByRole('button',{name:'Continue',exact:true});
  await expect(next).toBeVisible();
  const storyPortrait=letter.locator('.menu-ui-portrait img');
  await expect(storyPortrait).toHaveCount(0);
  await next.click();
  await expect(storyPortrait).toHaveAttribute('src','art/p/named/odalys-brine.webp');
  await expect.poll(()=>storyPortrait.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
  await next.click();
  await expect(storyPortrait).toHaveAttribute('src','art/p/named/ilva-thorne.webp');
  await expect.poll(()=>storyPortrait.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
});

// Keep the existing case name for exact CI repair probes.
test('human examiner cards show their illustrations and retain the Grand Audit entry requirement',async({page})=>{
  const frame=await scene(page,'tallyport');
  for(const [region,slug] of [[1,'varrick-stone'],[8,'the-council']]){
    await require('./legacy-examiner').legacyExaminer(frame,region);
    await frame.evaluate(r=>{
      const examiner=Scene.debug().world.ents.find(e=>e.kind==='boss'&&e.r===r);
      const {world}=Scene.debug();
      const adjacent=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[examiner.x+dx,examiner.y+dy])
        .find(([x,y])=>!world.solid[y*world.w+x]&&!world.occ.has(y*world.w+x));
      if(!adjacent)throw Error('No clear approach to '+examiner.name);
      Scene.load(adjacent,r);
      __bw.HOST.interact(examiner);
    },region);
    const card=registeredPage(frame,'town.rivals');
    const art=card.locator('img.menu-ui-portrait-image');
    if(region===1){
      await expect(art).toHaveAttribute('src','art/p/examiners/varrick-stone.webp');
      await expect.poll(()=>art.evaluate(img=>img.naturalWidth)).toBe(512);
      const represent=card.getByRole('button',{name:'Represent Tallyport',exact:true});
      const advance=card.getByRole('button',{name:'Continue',exact:true});
      await advanceDialogueUntil(card,represent,advance,button=>button.click(),4);
      await represent.click();
      await card.getByRole('button',{name:'See the examination',exact:true}).click();
    }
    await expect(art).toHaveAttribute('src','art/p/examiners/'+slug+'.webp');
    await expect.poll(()=>art.evaluate(img=>img.naturalWidth)).toBe(512);
    const start=card.getByRole('button', {name:'Stand the examination', exact:true});
    if(region===8){
      await expect(start).toBeDisabled();
      await expect(card).toContainText('the other seven marks');
    }else await expect(start).toBeEnabled();
    await closeRegisteredPage(card);
  }
});

test('Sorrel’s travelling cape fastens at the collar, leaving her arms free and covering the rear torso',async({page})=>{
  const frame=await scene(page,'tallyport');
  const pairs=await frame.evaluate(async()=>{
    const look=NpcAppearance.describe({kind:'sorrel',name:'Sorrel Ashby'});
    const worn={...look,key:'cape-regression-on'};
    const bare={...look,gear:{...look.gear,cloak:null},key:'cape-regression-off'};
    async function pixels(actor,source) {
      const pose={source,row:5,frame:2,progress:.26};
      for(let n=0;n<150;n++){
        const image=Scene.debug().npcFrame(actor,pose);
        if(!image||image.pendingParts){await new Promise(ok=>setTimeout(ok,15));continue;}
        const canvas=document.createElement('canvas');canvas.width=canvas.height=160;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(image,80-Math.round(image.originX),115-Math.round(image.originY));
        return {rgba:ctx.getImageData(0,0,160,160).data,
          center:80-Math.round(image.originX)+image.anchor[1],
          crown:115-Math.round(image.originY)+image.anchor[0],width:image.anchor[2]};
      }
      throw Error('Missing travelling cape pose '+source);
    }
    const pairs=[];
    for(const heading of [0,6,4]){
      const {rgba:original,center,crown,width}=await pixels(bare,heading);
      const {rgba:equipped}=await pixels(worn,heading);
      let solidChanged=0,added=0,torsoChanged=0,beyondShoulders=0;
      for(let i=0;i<original.length;i+=4){
        const difference=[0,1,2].some(c=>Math.abs(original[i+c]-equipped[i+c])>4);
        if(original[i+3]===255 && difference){
          solidChanged++;
          const x=(i/4)%160,y=Math.floor(i/640);
          if(Math.abs(x-center)>1.65*width||y<crown+.65*width||y>crown+2.40*width)beyondShoulders++;
        }
        if(original[i+3]>220 && difference)torsoChanged++;
        if(original[i+3]<8 && equipped[i+3]>128)added++;
      }
      pairs.push({solidChanged,added,torsoChanged,beyondShoulders});
    }
    return pairs;
  });
  expect(pairs.every(p=>p.added>0)).toBe(true);
  expect(pairs[0].solidChanged).toBeGreaterThan(0);
  expect(pairs[0].beyondShoulders).toBe(0);
  expect(pairs[1].beyondShoulders).toBe(0);
  expect(pairs[2].torsoChanged).toBeGreaterThan(50);
});

test('world conversations page long speech and leave every reply reachable in a fixed panel',async({page},info)=>{
  if(info.project.name==='phone-chromium')await page.setViewportSize({width:390,height:720});
  const frame=await scene(page,'tallyport');
  const panel=registeredPage(frame,'dialogue.story');
  const words=panel.locator('.menu-ui-summary');
  const scroll=panel.locator('.menu-ui-content');
  const story=await frame.evaluate(()=>{
    const resident=Scene.find(e=>e.kind==='folk'&&!e.shipPerson);
    const {map}=Scene.debug();
    const approach=[[0,1],[0,-1],[1,0],[-1,0]].map(([dx,dy])=>[resident.x+dx,resident.y+dy])
      .filter(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x))
      .some(at=>{Scene.hop(...at);return Scene.farmReach(resident);});
    if(!approach)throw Error('Missing an accessible approach to the resident');
    const lines=Array.from({length:12},(_,i)=>'On day '+(i+1)+', the boat came back with a cargo of apples for the people of Tallyport.');
    const passages=[lines[0],lines[1],lines.slice(2).join(' ')];
    Object.assign(resident,{dojoStudy:true,venueLine:passages});
    __bw.HOST.interact(resident);
    return passages;
  });
  await expect(words).toHaveText(story[0]);
  const initial=await panel.boundingBox();
  const next=panel.getByRole('button',{name:'Continue',exact:true});
  await expect(next).toBeInViewport({ratio:1});
  await screenshot(page,info,'long-conversation-more-text');
  if(info.project.use.hasTouch)await next.tap();
  else await next.press('Enter');
  await expect(words).toHaveText(story[1]);
  await panel.getByRole('button',{name:'Previous passage'}).click();
  await expect(words).toHaveText(story[0]);
  for (const passage of story.slice(1)){
    await next.click();
    await expect(words).toHaveText(passage);
    expect(await panel.evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)).toBe(true);
  }
  await expect(next).toBeHidden();
  const choices=panel.getByRole('button',{name:'Review lessons',exact:true});
  const close=panel.getByRole('button',{name:'Close',exact:true});
  await expect(choices).toBeInViewport({ratio:1});
  await expect(close).toBeInViewport({ratio:1});
  // Constrain the panel so the shared text region must scroll while actions stay reachable.
  await panel.evaluate(el=>{el.style.maxHeight='240px';});
  expect(await scroll.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
  // The passage has its own scroll area. Target the surrounding panel.
  if(info.project.use.browserName==='webkit'&&info.project.use.isMobile){
    // Playwright cannot send a wheel event to mobile WebKit.
    await scroll.evaluate(el=>{el.tabIndex=-1;});
    await scroll.press('PageDown');
    await expect.poll(()=>scroll.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
    await scroll.evaluate(el=>el.removeAttribute('tabindex'));
  }else{
    await scroll.hover({position:{x:4,y:12}});
    await page.mouse.wheel(0,150);
    await expect.poll(()=>scroll.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  }
  await expect(words).toHaveText(story.at(-1));
  await expect(choices).toBeInViewport({ratio:1});
  await panel.evaluate(el=>{el.style.maxHeight='';});
  const final=await panel.boundingBox();
  expect(final.x).toBeCloseTo(initial.x,0);
  expect(final.y+final.height).toBeCloseTo(initial.y+initial.height,0);
  await screenshot(page,info,'long-conversation-with-replies');
  await choices.click();
  await expect(panel).toBeHidden();
  const ledger=registeredPage(frame,'ledger.progress');
  await expect(ledger.getByRole('button',{name:'Lessons',exact:true})).toHaveAttribute('aria-current','true');
  await expect(ledger.getByRole('heading',{name:'Ledger',exact:true})).toBeVisible();
  await expect(ledger.getByRole('button',{name:'First SQL lesson',exact:true})).toBeVisible();
  await expect(registeredAction(ledger,'open.ledger.lessons.reader','select')).toBeVisible();
  await closeRegisteredPage(ledger);
  await expect(frame.locator('#world-contact')).toBeVisible();
});

test('ambient dojo jabs reach both ways on the painted contact frame', async ({page},info)=>{
  test.setTimeout(120000);
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page),frame=await scene(page,'tallyport');
  const results=await frame.evaluate(async()=>{
    __bw.S.gd=99;
    const canvas=document.querySelector('#stage canvas.game'),ctx=canvas.getContext('2d');
    const sample=(scene,pair,time)=>{
      const clock=performance.now,draw=ctx.drawImage;
      performance.now=()=>time;
      const poses=pair.map(e=>scene.npcPose(e,true,time));
      const images=poses.map((pose,i)=>scene.npcFrame(pair[i].npcLook,pose));
      const boxes=[];
      ctx.drawImage=function(image,x,y,w,h){
        const i=images.indexOf(image);
        if(i>=0&&Number.isFinite(h))boxes[i]=[x,y,w,h];
        return draw.apply(this,arguments);
      };
      try{scene.draw();}finally{ctx.drawImage=draw;performance.now=clock;}
      if(images.some((im,i)=>!im||im.pendingParts||!boxes[i]||im.gaitFrame!==poses[i].frame))
        return {ready:false};
      const edges=images.map((im,i)=>{
        const [x,y,w,h]=boxes[i],rows=new Map();
        const pixel=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
        for(let j=0;j<im.height;j++)for(let k=0;k<im.width;k++){
          if(pixel[(j*im.width+k)*4+3]<=180)continue;
          const row=Math.floor(3*(y+j*h/im.height)),px=x+k*w/im.width;
          const edge=rows.get(row)||[Infinity,-Infinity];
          edge[0]=Math.min(edge[0],px);
          edge[1]=Math.max(edge[1],px);
          rows.set(row,edge);
        }
        return rows;
      });
      const shared=[...edges[0].keys()].filter(y=>edges[1].has(y));
      const top=Math.min(...shared),height=Math.max(...shared)-top;
      // Only compare shared upper-body scanlines. Foot and shadow overlap
      // cannot count as a landed jab.
      const gap=Math.min(...shared.filter(y=>y>=top+.15*height&&y<=top+.58*height)
        .map(y=>edges[1].get(y)[0]-edges[0].get(y)[1]));
      return {ready:true,gap,rows:poses.map(p=>p.row),frames:poses.map(p=>p.frame),
        directions:poses.map(p=>p.direction),painted:images.map(image=>image.illustratedAction)};
    };
    const samples=[];
    for(let region=1;region<=8;region++){
      Scene.enterHall(region);
      __bw.pauseSparring(true);
      const scene=Scene.debug(),pair=Scene.ents().filter(e=>e.spar);
      if(pair.length!==2)throw Error('Missing drill pair in dojo '+region);
      const stage=pair.map(e=>[e.x,e.y,e.fx,e.fy]);
      const occupied=pair.every(e=>{
        const i=e.y*scene.world.w+e.x;
        return !scene.world.solid[i]&&scene.world.occ.get(i)===e;
      });
      for(let attacker=0;attacker<2;attacker++){
        const actor=pair[attacker],cancel=Scene.playDojoDrill(actor,pair[1-attacker]);
        try{
          const drill=actor.dojoDrill,until=performance.now()+5000;
          let readings;
          do{
            await new Promise(resolve=>requestAnimationFrame(resolve));
            if(Number.isFinite(drill.start))
              readings=[180,226,600].map(ms=>sample(scene,pair,drill.start+ms));
            if(performance.now()>until)throw Error('Drill art did not load in dojo '+region);
          }while(!readings?.every(s=>s.ready));
          const positions=pair.map(e=>[e.x,e.y,e.fx,e.fy]);
          samples.push({region,attacker,occupied,stage,positions,readings});
        }finally{cancel();}
      }
    }
    const tallyport=Scene.enterHall(1);
    Scene.enterHall(2);
    const entrance=[tallyport.x+5,tallyport.y+4];
    Scene.load(entrance,1);
    const player=Scene.debug().P;
    const alternate=Scene.ents().filter(e=>e.spar).map(e=>[e.x,e.y]);
    return {samples,entrance,player:[player.x,player.y],alternate};
  });
  expect(results.samples).toHaveLength(16);
  await info.attach('dojo-contact-samples',{body:JSON.stringify(results.samples),contentType:'application/json'});
  for(const {region,attacker,occupied,stage,positions,readings:[windup,contact,recover]} of results.samples){
    const label='Dojo '+region+', student '+attacker;
    expect(occupied,label).toBe(true);
    expect(stage[1].slice(0,2),label).toEqual([stage[0][0]+1,stage[0][1]-1]);
    expect(positions,label).toEqual(stage);
    expect(windup.rows[1-attacker],label).toBe(-1);
    expect(contact.directions,label).toEqual([6,2]);
    expect([contact.rows[attacker],contact.frames[attacker]],label).toEqual([13,3]);
    expect([contact.rows[1-attacker],contact.frames[1-attacker]],label).toEqual([20,0]);
    expect(contact.painted,label).toEqual([true,true]);
    expect(windup.gap,label).toBeGreaterThan(8);
    expect(contact.gap,label).toBeLessThanOrEqual(3.5);
    expect(contact.gap,label).toBeGreaterThan(-7);
    expect(recover.gap,label).toBeGreaterThan(8);
  }
  expect(results.player).toEqual(results.entrance);
  expect(results.alternate).toEqual([
    [results.entrance[0]+1,results.entrance[1]],
    [results.entrance[0]+2,results.entrance[1]-1],
  ]);
  expect(errors).toEqual([]);
});

test('dojo fighters reuse their walking outfits while sparring', async ({ page }, info) => {
  if (info.project.use.hasTouch) await page.setViewportSize({width:390,height:720});
  const errors = observeErrors(page), frame = await scene(page, 'dojo');
  await frame.waitForFunction(() => Scene.ents().filter(e => e.kind === 'student' && e.spar).length === 2);
  const poses = await frame.evaluate(async () => {
    const e = Scene.find(e => e.kind === 'student' && e.spar);
    const { npcPose, npcFrame, draw, map } = Scene.debug();
    const duration = 5000;
    const origin = [e.fx,e.fy];
    const look=e.npcLook, outfit=PaintedTwoBody.outfit(look);
    const row={swing:10,thrust:13,cast:16}[look.style]||10;
    const gait=PaintedCharacterView.state(look,row);
    const projected=Boolean(map.blds.find(building=>building.townLandmark==='dojo'&&building.r===1)?.measured);
    const rAF=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const directions = [[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
    const play=([dx,dy],milliseconds)=>Scene.playHumanAction(e,{fx:e.fx+dx,fy:e.fy+dy},'attack',milliseconds);
    // Probe the actual registered renderer. Start the attack in the same turn,
    // before an uncached sheet can finish decoding.
    const coldDirection=directions.findIndex((_,facing)=>{
      const attack={row,facing,duration,until:performance.now()+duration};
      const pose=npcPose({...e,react:null,attack},projected);
      return !npcFrame(look,pose);
    });
    if(coldDirection<0)throw Error('No cold ordinary dojo action heading was available');
    __bw.pauseSparring(true);
    try {
      const clock=performance.now;
      const context=document.querySelector('#stage canvas.game').getContext('2d'),drawImage=context.drawImage;
      const stopCold=play(directions[coldDirection],500);
      let first=null;
      try {
        while(performance.now()<e.attack?.until){
          const now=performance.now(),pose=npcPose({...e,react:null},projected,now);
          const image=npcFrame(look,pose);
          if(!pose.drill&&image?.illustratedAction&&!image.pendingParts&&image.gait===gait&&image.gaitFrame===pose.frame){
            let visible=false;
            context.drawImage=function(value,...args){
              if(value===image)visible=true;
              return drawImage.call(this,value,...args);
            };
            try {performance.now=()=>now;draw();}
            finally {performance.now=clock;context.drawImage=drawImage;}
            if(visible){first={source:pose.source,frame:pose.frame};break;}
          }
          await rAF();
        }
      } finally {stopCold();}
      const headings=directions.map(target=>{
        const cancel=play(target,duration);
        const pose=npcPose({...e,react:null});
        cancel();
        return pose.direction;
      });
      const cancel=play([1,0],duration);
      const ordinary={...e.attack};
      const readSamples=()=>{
        const now=performance.now();
        return [0,3,6,9,11,1,2,4,5,7,8,10].map(frame=>{
          const until=now+duration*(1-(frame+.5)/ArtData.painted.actions);
          const pose=npcPose({...e,react:null,attack:{...ordinary,until}},projected,now);
          const image=npcFrame(look,pose);
          if(pose.drill||!image?.illustratedAction||image.pendingParts||image.gaitFrame!==frame)return null;
          return [pose.frame,image.gaitFrame,image.toDataURL()];
        });
      };
      let samples;
      try {
        const deadline=performance.now()+5000;
        do {
          samples=readSamples();
          if(samples.every(Boolean))break;
          if(performance.now()>=deadline)throw Error('Illustrated target bearing did not load');
          await rAF();
        } while(true);
      } finally {cancel();}
      return {headings,samples,first,row,canceled:!e.attack,stationary:origin[0]===e.fx&&origin[1]===e.fy,
        sameOutfit:e.npcLook===look&&PaintedTwoBody.outfit(e.npcLook)===outfit};
    } finally {__bw.pauseSparring(false);}
  });
  expect(poses.first).not.toBeNull();
  expect(poses.sameOutfit).toBeTruthy();
  expect(poses.headings).toEqual([0,1,2,3,4,5,6,7]);
  expect(poses.samples.slice(0,5).map(([frame,drawn]) => [frame,drawn])).toEqual([0,3,6,9,11].map(f=>[f,f]));
  expect(new Set(poses.samples.map(sample=>sample[2])).size).toBeGreaterThan(3);
  // W33's six painted jab keys include a held contact and settle. Sample
  // the full cycle because the last two legacy samples are both at rest.
  const cycle=poses.samples.slice().sort(([a],[b])=>a-b);
  const keys=[...new Set(cycle.map(sample=>sample[2]))];
  expect(cycle.map(([frame,drawn])=>[frame,drawn])).toEqual(Array.from({length:12},(_,i)=>[i,i]));
  expect(keys).toHaveLength(6);
  expect(cycle.map(sample=>keys.indexOf(sample[2]))).toEqual([0,1,2,3,3,4,2,5,5,0,0,0]);
  expect(poses.row).toBeGreaterThanOrEqual(10);
  expect(poses.canceled && poses.stationary).toBeTruthy();
  await info.attach('cold-ordinary-dojo-attack',{body:JSON.stringify(poses.first),contentType:'application/json'});
  await frame.waitForFunction(() => {
    const { npcPose, npcFrame, map }=Scene.debug();
    const projected=Boolean(map.blds.find(building=>building.townLandmark==='dojo'&&building.r===1)?.measured);
    const students=Scene.ents().filter(e=>e.kind==='student'&&e.spar);
    return students.length===2&&students.every(e=>{
      const row={swing:10,thrust:13,cast:16}[e.npcLook.style]||10;
      const base=npcPose({...e,attack:null,react:null,dojoDrill:null},projected);
      return [row,20].every(actionRow=>{
        const gait=PaintedCharacterView.state(e.npcLook,actionRow);
        return Array.from({length:ArtData.painted.actions},(_,frame)=>{
          const image=npcFrame(e.npcLook,{...base,row:actionRow,frame});
          return image?.illustratedAction&&!image.pendingParts&&image.gait===gait&&image.gaitFrame===frame;
        }).every(Boolean);
      });
    });
  });
  const order = await frame.evaluate(() => {
    const d = Scene.debug();
    // Measure a single instant. W34 has weighted attack keys and both
    // fighters can change poses between enumeration and the draw.
    const clock=performance.now, instant=clock.call(performance);
    try {
      performance.now=()=>instant;
      d.draw();
      const room = d.map.blds.find(b => b.townLandmark === 'dojo' && b.r === 1);
      const mats = room.measured ? [d.measuredBuildingCache().lastInterior.floorLayer]
        : room.view.furniture.filter(f => f.sortY === 0).map(f => f.image);
      const fighters = Scene.ents().filter(e => e.spar).flatMap(e => {
        const pose=d.npcPose(e,!!room.measured);
        return Array.from({length:ArtData.painted.actions}, (_,frame) =>
          d.npcFrame(e.npcLook,{...pose,frame}));
      });
      const context = document.querySelector('#stage canvas.game').getContext('2d'), original = context.drawImage;
      const order = [];
      context.drawImage = function (image, ...args) {
        if (mats.includes(image)) order.push(room.measured?'floor':'mat');
        if (fighters.includes(image)) order.push('fighter');
        return original.call(this, image, ...args);
      };
      try { d.draw(); } finally { context.drawImage = original; }
      return {order,measured:!!room.measured,mats:room.measured?d.measuredBuildingCache().lastInterior.paintedTrainingMats:mats.length};
    } finally {performance.now=clock;}
  });
  expect(order.mats).toBe(2);
  expect(order.order).toEqual(order.measured?['floor','fighter','fighter']:['mat','mat','fighter','fighter']);
  await frame.waitForTimeout(1100); // Let the venue name clear above the ring.
  await screenshot(page, info, 'npc-directional-dojo');
  const results = await frame.evaluate(async () => {
    const [a,b] = Scene.ents().filter(actor => actor.spar);
    __bw.pauseSparring(true);
    let canceledContacts = 0, contacts = 0;
    const cancel = __bw.playSparStrike(a,b,'attack',() => canceledContacts++);
    cancel();
    __bw.playSparStrike(b,a,'attack',() => contacts++);
    await new Promise(resolve => setTimeout(resolve,800));
    const expired = [a,b].every(actor => !actor.attack || actor.attack.until < performance.now());
    __bw.pauseSparring(false);
    return {canceledContacts,contacts,expired};
  });
  expect(results).toEqual({canceledContacts:0,contacts:1,expired:true});
  const rosters = await frame.evaluate(() => {
    return [2,4,5,6,7,8,1,3].map(region => {
      Scene.enterHall(region);
      return {
        region:Scene.inHall(),
        students:Scene.ents().filter(actor => actor.spar).map(actor => [actor.dojoStudentIndex,!!actor.npcLook])
      };
    });
  });
  expect(rosters).toEqual([2,4,5,6,7,8,1,3].map(region => ({
    region, students:[[(region-1)*3,true],[(region-1)*3+1,true]]
  })));
  await frame.waitForFunction(() => {
    const [a,b] = Scene.ents().filter(e => e.spar);
    return a && b && [a,b].some(e => {
      const {npcPose,npcFrame} = Scene.debug();
      const pose = npcPose(e);
      return pose.row >= 10 && pose.row < 19 && pose.frame >= 4 && pose.frame <= 7 &&
        npcFrame(e.npcLook,pose)?.gaitFrame === pose.frame;
    });
  });
  await screenshot(page, info, 'npc-haverly-spar');
  expect(errors).toEqual([]);
});

test('human wandering takes a diagonal step without cutting a blocked corner', async ({ page }) => {
  const errors=observeErrors(page),frame=await scene(page,'tallyport');
  const start=await frame.evaluate(()=>{
    const {map}=Scene.debug(),e=Scene.find(e=>e.kind==='rival'&&e.r===1);
    const options=[[1,1,1],[-1,1,3],[-1,-1,5],[1,-1,7]];
    const clear=(x,y)=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&[2,3].includes(map.t[y*map.w+x]);
    const next=options.find(([dx,dy])=>clear(e.x+dx,e.y+dy)&&clear(e.x+dx,e.y)&&clear(e.x,e.y+dy));
    if(!next)throw Error('Rival has no clear diagonal fixture step');
    Scene.hop(...Scene.safePosition([e.x-4,e.y+2],1));
    const [dx,dy,index]=next,old=Math.random;window.__npcDiagonalRandom=old;Math.random=()=> (index+.1)/8;
    e.t=-1;e.tx=null;e.fx=e.x;e.fy=e.y;e.wander=1;e.home=[e.x,e.y];e.range=6;
    return {name:e.name,x:e.x,y:e.y,dx,dy};
  });
  try{
    await frame.waitForFunction(({name,x,y,dx,dy})=>{const e=Scene.find(e=>e.name===name);return e.tx===x+dx&&e.ty===y+dy&&e.fx!==x&&e.fy!==y;},start);
    const moving=await frame.evaluate(name=>{const e=Scene.find(e=>e.name===name);return Scene.debug().npcPose(e).direction;},start.name);
    expect([1,3,5,7]).toContain(moving);
    await frame.waitForFunction(name=>Scene.find(e=>e.name===name).tx==null,start.name);
    const blocked=await frame.evaluate(({name,dx,dy})=>{
      const {map}=Scene.debug(),e=Scene.find(e=>e.name===name),index=e.y*map.w+e.x+dx;
      window.__npcCornerFixture={index,old:map.solid[index]};map.solid[index]=1;e.t=-1;
      return {name,x:e.x,y:e.y};
    },start);
    await frame.waitForFunction(({name})=>Scene.find(e=>e.name===name).t>0,blocked);
    expect(await frame.evaluate(name=>{const e=Scene.find(e=>e.name===name);return {name,x:e.x,y:e.y};},start.name)).toEqual(blocked);
    expect(await frame.evaluate(name=>Scene.find(e=>e.name===name).tx,start.name)).toBeNull();
  }finally{await frame.evaluate(()=>{Math.random=window.__npcDiagonalRandom;delete window.__npcDiagonalRandom;const f=window.__npcCornerFixture;if(f)Scene.debug().map.solid[f.index]=f.old;delete window.__npcCornerFixture;});}
  expect(errors).toEqual([]);
});
