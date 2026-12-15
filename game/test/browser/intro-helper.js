const {expect}=require('@playwright/test');
const {drivePath}=require('./movement');

async function nameAboard(page,name){
  await waitForCharacterEntry(page);
  await answerAboard(page,name);
}
async function answerAboard(page,name){
  // The repeatable controls below are the same choices exposed to players.
  const rescue=page.locator('[data-a=boatskiprescue]');
  const answer=page.locator('[data-a=boatname]');
  await expect(rescue.or(answer).first()).toBeVisible();
  if(await rescue.isVisible())await rescue.click();
  await expect(answer).toBeVisible();
  const legacyName=page.locator('#boat-name');
  if(await legacyName.isVisible())await legacyName.fill(name);
  else await expect(answer).toHaveText(`“${name}.”`);
  await answer.click();
}
async function skipArrival(page,name){
  await nameAboard(page,name);
  await page.locator('[data-a=skipguide]').click({noWaitAfter:true});
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
}
async function waitForCharacterEntry(page) {
  // Creation, saved-slot selection and restore release input after entry.
  const entry = await page.waitForFunction(() => {
    const retry = document.querySelector('#picker-load [data-a=retryentry]:not([hidden]), #startup-retry:not([hidden])');
    if (retry) return { ready: false, error: retry.parentElement.querySelector('[role=status]')?.textContent };
    const playable = document.querySelector('#title[hidden]') && document.querySelector('#artload[hidden]') &&
      document.querySelector('#app:not([inert])');
    return playable ? { ready: true } : null;
  }, undefined, { timeout: 45000, polling: 100 });
  expect(await entry.jsonValue(), 'Character finishes loading without a retry').toEqual({ ready: true });
}

async function settleTitle(page){
  await expect(page.locator('#title')).toBeVisible();
  if(!await page.evaluate(()=>Sound.pref().mu))return;
  if(await page.evaluate(()=>Sound.state()!=='running'))await page.locator('#title').click({position:{x:2,y:2}});
  if(await page.evaluate(()=>Sound.state()==='none'))return;
  await expect.poll(()=>page.evaluate(()=>{const s=Sound.status();return {state:Sound.state(),hidden:document.hidden,wanted:s.wanted,cached:s.cached,titleLoading:s.loading.includes('m_title')};})).toMatchObject({wanted:'m_title',cached:expect.arrayContaining(['m_title']),titleLoading:false});
}
async function returnToCharacters(page){
  await expect(page.locator('#title')).toBeHidden({timeout:45000});
  await expect(page.locator('#onboard [data-a=boatmenu]')).toHaveCount(0);
  const rescueMenu=page.getByRole('button',{name:'Character menu',exact:true});
  if(await rescueMenu.isVisible()){
    await rescueMenu.click();
    await expect(page.locator('#sheet-body')).toContainText('Progress saves automatically');
    await page.locator('#sheet [data-a=boatmenu]').click();
  }else{
    await page.getByRole('button',{name:'Settings',exact:true}).click();
    await expect(page.locator('#view [data-save-status]')).toContainText('Saved on this device');
    await page.locator('#view [data-a=boatmenu]').click();
  }
  await expect(page.locator('#title')).toBeVisible();
  await settleTitle(page);
}
async function shipApproach(page,property){
  for(let attempt=0;attempt<10;attempt++){
    const path=await page.evaluate(property=>{
      const {map:m,P}=Scene.debug(),e=property==='shipExit'?{x:Prologue.gangplank[0],y:Prologue.gangplank[1]}:m.ents.find(e=>e[property]);if(!e)throw Error('No ship target '+property);
      const start=P.y*m.w+P.x,q=[start],prev=new Map([[start,start]]);
      for(let i=0;i<q.length;i++){
        const k=q[i],x=k%m.w,y=Math.floor(k/m.w);
        if(property==='shipExit'?x===e.x-1&&y===e.y:Math.abs(x-e.x)+Math.abs(y-e.y)===1){const path=[];for(let n=k;n!==start;n=prev.get(n))path.push([n%m.w,Math.floor(n/m.w)]);return path.reverse();}
        for(const [dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy,n=Y*m.w+X;if(X<0||Y<0||X>=m.w||Y>=m.h||prev.has(n)||m.solid[n]||m.occ.has(n))continue;prev.set(n,k);q.push(n);}
      }throw Error('No safe deck route');
    },property);
    if(!path.length){if(property!=='shipExit')await expect(page.locator('#world-contact')).toBeVisible();await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');await page.waitForTimeout(500);return;}
    await drivePath(page,path,false);await page.waitForTimeout(120);
  }throw Error('Could not approach ship target');
}
async function walkAshore(page, info) {
  const [dx,dy]=await page.evaluate(()=>Scene.projectHeading(1,0));
  const stick=page.locator('.movement-joystick'),box=await stick.boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  const destination={x:x+dx*box.width*.38,y:y+dy*box.height*.38};
  const touch=info.project.use.hasTouch&&info.project.use.browserName==='chromium'?
    await page.context().newCDPSession(page):null;
  try {
    if(touch){
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[destination]});
    }else{
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(destination.x,destination.y);
    }
    await page.waitForFunction(()=>Scene.debug().map?.ship?.landing===true||!Scene.inShip());
  }finally{
    if(touch){
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await touch.detach();
    }else await page.mouse.up();
  }
}
async function deckSteps(page, steps, {visibleOnly=false}={}) {
  const joystick=page.locator('.movement-joystick');
  await expect(joystick).toHaveAttribute('aria-disabled','false');
  const box=await joystick.boundingBox();
  const heading=await page.evaluate(()=>Scene.projectHeading(0,1));
  const x=box.x+box.width/2,y=box.y+box.height/2,radius=Math.min(box.width,box.height)/2;
  await joystick.evaluate(node=>node.addEventListener('pointerdown',event=>{
    node.dataset.arrivalPointer=event.pointerId;
  },{once:true}));
  try{
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+heading[0]*radius*.54,y+heading[1]*radius*.54);
    await page.waitForFunction(({steps,visibleOnly})=>{
      const account=visibleOnly?JSON.parse(localStorage.getItem(ProgressionSnapshots.DEVICE_KEY)||'null'):null;
      const world=account?.worlds[account.world];
      const prologue=visibleOnly?world?.slots[world.cur]?.prologue:window.__bw.S.prologue;
      if(!prologue||prologue.steps<steps&&prologue.phase==='walk')return false;
      const stick=document.querySelector('.movement-joystick');
      stick.dispatchEvent(new PointerEvent('pointercancel',{pointerId:+stick.dataset.arrivalPointer}));
      return true;
    },{steps,visibleOnly});
  }finally{await page.mouse.up();}
}
async function fullArrival(page,info,screenshot,{name='New Reader',origin='sunspire',rescue=true,visibleOnly=false}={}){
  await waitForCharacterEntry(page);
  await expect(page.locator('#onboard')).toContainText('Hold on');
  if(screenshot){
    await expect.poll(()=>page.evaluate(()=>Scene.debug().map.ship?.time)).toBeGreaterThan(.75);
    await screenshot(page,info,'rescue-in-the-sea');
  }
  if(rescue)await expect(page.locator('[data-a=boatname]')).toBeVisible({timeout:15000});
  await answerAboard(page,name);
  if(screenshot)await screenshot(page,info,'where-are-you-from');
  await expect(page.locator('[data-a=boathome]')).toHaveCount(1);
  await expect(page.locator('[data-a=boathome]')).toContainText('Sunspire');
  await page.locator('[data-a=boathome]').click();
  await expect(page.locator('#onboard')).toContainText(name);
  await page.locator('[data-a=boatnext]').click();await expect(page.locator('#onboard')).toContainText('weeks away');
  await page.locator('[data-a=boatnext]').click();await expect(page.locator('#onboard')).toContainText('another three days');
  await expect(page.locator('#onboard .conversation-panel .opt[data-a=boatnext]')).toBeVisible();
  if(screenshot)await screenshot(page,info,'bound-for-tallyport');
  await page.locator('[data-a=boatnext]').click();
  await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
  await deckSteps(page,3,{visibleOnly});
  await expect(page.locator('#onboard')).toContainText('How are you feeling?');
  await expect(page.locator('#onboard')).not.toContainText('SQL');
  await page.getByRole('button',{name:'Better. Thank you for pulling me out.'}).click();
  if(screenshot)await screenshot(page,info,'meet-tamsin-on-deck');
  await page.locator('[data-a=boatnext]').click();
  await orientAboard(page,info,screenshot);
  await expect(page.locator('#onboard')).toContainText('three days later');
  await shipApproach(page,'shipExit');
  if(screenshot)await screenshot(page,info,'gangplank-arrival');
  await walkAshore(page,info);
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.waitForFunction(()=>{
    const {map,world}=Scene.debug();
    return map===world&&!map?.pending&&Scene.region()===1&&!Scene.inShip();
  });
  await expect(page.locator('#onboard')).toBeHidden();
  await expect(page.locator('#hud')).toContainText(name);
  await expect(page.locator('#say')).toContainText('Odalys Brine');
}
async function cargoReply(page,label) {
  const conversation=page.getByRole('region',{name:'Conversation'});
  const reply=conversation.getByRole('button',{name:label,exact:true});
  // The passage remains a native advance target when the typewriter hides Continue.
  const passage=conversation.locator('#say-text');
  for(let i=0;i<8&&!await reply.isVisible();i++)await passage.click();
  await expect(reply).toBeInViewport({ratio:1});
  await reply.click();
}
async function orientAboard(page,info,screenshot,reopen){
  // Keep extra layout probes out of the existing frame-throughput stress runs.
  const review=!/reduced frame throughput|120 ms bursts/.test(info.title);
  for(const [phase,tab]of [['chart','map'],['kit','bag'],['hero','hero'],['ledger','ledger']]){
    await expect(page.locator('#onboard')).toHaveAttribute('data-phase',phase);
    const onboard=page.locator('#onboard').getByRole('region',{name:'Conversation',exact:true});
    await expect(onboard.locator('.say-name')).toContainText('Tamsin');
    await expect(onboard.locator('.say-port')).toHaveAttribute('src','art/p/named/tamsin.webp');
    await expect(page.locator('#nav button[data-t]')).toHaveCount(3);
    await expect(page.locator('#hud .hud-face')).toHaveCount(0);
    const control=page.locator(tab==='map'?'#minimap':`#nav [data-t=${tab}]`);
    if(review){
      await expect(page.locator('#onboard [data-a=boatnext]')).toBeInViewport({ratio:1});
      await expect(control).toBeInViewport({ratio:1});
    }
    await expect(control).toHaveAttribute('data-guide-control',tab);
    if(tab==='map'){
      expect(await control.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('"Map"');
    }else await expect(control.locator('.nav-name')).toBeVisible();
    if (review && phase === 'chart') {
      await page.emulateMedia({reducedMotion:'reduce'});
      expect(await control.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
      expect(await control.evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
      await page.emulateMedia({reducedMotion:'no-preference'});
      expect(await control.evaluate(el=>getComputedStyle(el).animationDuration)).toBe('3.6s');
    }
    if(review&&screenshot&&phase==='chart')await screenshot(page,info,'boat-chart-controls');
    if(review&&phase==='chart'){
      await expect(page.locator('#onboard .boat-instruction')).toContainText('Tap Map');
      await page.locator('#onboard .conversation-body').evaluate(el=>{el.scrollTop=el.scrollHeight;});
      await expect(page.locator('#onboard [data-a=boatnext]')).toBeInViewport({ratio:1});
      await expect(control).toBeInViewport({ratio:1});
    }
    if(tab==='hero'){
      await expect(page.locator('#onboard .boat-instruction')).toContainText('Open Skills. You earn XP from battles and work.');
      if(review && screenshot)await screenshot(page,info,'boat-skills-spoken');
    }
    await control.click();
    await expect(control).not.toHaveAttribute('data-guide-control');
    await expect(page.locator('#view')).toBeVisible();
    const note=page.locator('.boat-tool-note').getByRole('region',{name:'Conversation',exact:true});
    await expect(note).toContainText('Tamsin');
    await expect(note.locator('.say-port')).toBeVisible();
    if(tab==='hero')await expect(page.locator('.boat-tool-note')).toContainText('Tap your level badge to open Character development and spend points. Once you learn a technique, equip it in one of four slots under Techniques.');
    if(tab==='map'){
      const mark=page.locator('#view [data-sketch-town]');
      await expect(mark).toBeVisible();
      expect(await mark.evaluate(el=>{
        const x=el.cx.baseVal.value,y=el.cy.baseVal.value;
        const land=el.ownerSVGElement.querySelector('[data-sketch-land]');
        const pt=el.ownerSVGElement.createSVGPoint();pt.x=x;pt.y=y;
        return [x,y,...Geography.towns[1],land.isPointInFill(pt)];
      })).toEqual([987,2110,987,2110,true]);
      await expect(page.locator('#view')).toContainText('not your explored land map');
    }
    if(screenshot)await screenshot(page,info,'boat-'+tab);
    await page.locator('#view .pclose').click();
    if(reopen)await reopen(phase);
    if(review)await expect(page.locator('#onboard [data-a=boatnext]')).toBeInViewport({ratio:1});
    await expect(page.locator('#onboard [data-a=boatnext]')).toBeEnabled();
    await page.locator('#onboard [data-a=boatnext]').click();
  }
  await expect(page.locator('#onboard')).toHaveAttribute('data-phase','cargo');
  if(reopen)await reopen('cargo');
  await page.locator('[data-a=boatmanifest]').click();
  await expect(page.locator('#onboard')).toBeHidden();
  await expect(page.locator('#say .say-name')).toContainText('Tamsin');
  await expect(page.locator('#say .say-port')).toBeVisible();
  await cargoReply(page,'I can’t do it. Why do I feel so weak?');
  await cargoReply(page,'Watch Tamsin');
  if(reopen){
    await page.locator('#enc [data-a=qleave]').click();
    await reopen('cargo');
    await page.locator('[data-a=boatmanifest]').click();
  }
  await expect(page.locator('#enc #sql')).toHaveAttribute('readonly','');
  await expect(page.locator('#enc #sql')).toHaveValue('SELECT order_id\nFROM orders');
  await page.locator('#enc #kb [data-fn=run]').click();
  await expect(page.locator('#enc')).toBeHidden();
  await expect(page.locator('#say')).toContainText('The rope pulls tight');
  await expect(page.locator('#onboard')).toHaveAttribute('data-phase','cargo');
  await expect(page.locator('#onboard')).toBeHidden();
  for(const label of ['What was that?','That language. I didn’t understand any of it.','I’ve never seen it before in my life.','Back to the deck']){
    await cargoReply(page,label);
  }
  await expect(page.locator('#onboard')).toHaveAttribute('data-phase','arrival');

}
async function prepareOpeningDojo(frame, lessonComplete) {
  return frame.evaluate(lessonComplete=>{
    __bw.ACT.closesheet();
    const actor=__bw.S;
    // The visual preview skipped the guide. Restore the opening dojo checkpoint.
    FirstDay.begin(actor).stage='dojo';
    actor.gd=3;
    actor.seen['guide.read.3']=1;
    actor.tut=lessonComplete?1:0;
    actor.hints--;
    actor.inv=actor.inv.filter(item=>item.id!==actor.gk);
    delete actor.gk;
    actor.food.loaf-=2;
    delete actor.seen['intro.practice'];
    delete actor.seen['intro.spar'];
    if(lessonComplete){
      actor.seen['intro.assembled']=1;
      actor.met['1.0']=1;
    }else{
      delete actor.met['1.0'];
      delete actor.done.c101;
      delete actor.done.c102;
      actor.gold-=25;
    }
    actor.pos=Scene.pos().slice();
    __bw.save();
    __bw.render();
    return {hp:actor.hp,gold:actor.gold};
  },lessonComplete);
}

module.exports={prepareOpeningDojo,nameAboard,skipArrival,waitForCharacterEntry,waitForSavedCharacter:waitForCharacterEntry,shipApproach,walkAshore,deckSteps,fullArrival,returnToCharacters,orientAboard,settleTitle,cargoReply};
