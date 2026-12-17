const fs = require('node:fs/promises');
const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot, waitForWorldRequests, warmCharacterPickerAudio } = require('./flow');
const { waitForSavedCharacter } = require('./intro-helper');
const { registeredPage } = require('./menu-helpers');

const weapons = [
  'Short sword', 'Longsword', 'Greatsword', 'Broad axe', 'Battle axe', 'Mace', 'War hammer', 'Spear',
  'Quarterstaff', 'Oak staff', 'Crystal staff', 'Bone staff', 'Iron staff', 'Wand', 'Dagger',
  'Curved blade', 'Throwing knife', 'Short bow', 'Longbow', 'Crossbow',
].map((name, i) => [i < 17 ? i : i + 8, name]).concat([
  [28,'Watchman’s Arming Sword'],[29,'Lantern Court Rapier'],[30,'Orchard Falchion'],[31,'Beacon Halberd'],
]);

async function equipment(page) {
  await page.goto('/__visual?scene=paperdoll');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'paperdoll', { timeout: 45000 });
  return page.frames().find(frame => frame.url().includes('visual_test=1'));
}

test('a cold paper doll draws the cradled orb only after its painting decodes', async ({page}, info) => {
  await page.addInitScript(() => {
    const decode=HTMLImageElement.prototype.decode;
    const gate=new Promise(resolve=>{window.releaseOrbDecode=resolve;});
    HTMLImageElement.prototype.decode=async function(){
      await decode.call(this);
      if (this.src.endsWith('/character-poses/carry-paper.webp')) {
        window.orbLoaded=this.complete && this.naturalWidth>0;
        await gate;
      }
    };
  });
  const frame=await equipment(page);
  const fixture=await frame.evaluateHandle(()=>{
    const doll=document.createElement('canvas');
    doll.width=300;doll.height=450;
    const base={...__bw.HOST.app(),combo:1,build:0,wpn:-1,shield:-1,gear:PaintedGear.resolve()};
    const orb={...base,gear:PaintedGear.resolve({shield:{slot:'shield',name:'Glass Orb'}})};
    let painted=false;
    const g=doll.getContext('2d'),draw=g.drawImage.bind(g);
    g.drawImage=(image,...args)=>{
      if(image.src?.endsWith('/character-poses/carry-paper.webp'))painted=true;
      draw(image,...args);
    };
    return {bare:()=>Scene.drawDoll(doll,base),equipped:()=>Scene.drawDoll(doll,orb),painted:()=>painted,
      picture:()=>doll.toDataURL()};
  });
  await expect.poll(()=>fixture.evaluate(f=>f.bare())).toBe(true);
  expect(await fixture.evaluate(f=>f.equipped())).toBe(false);
  await expect.poll(()=>frame.evaluate(()=>window.orbLoaded)).toBe(true);
  expect(await fixture.evaluate(f=>[f.equipped(),f.painted()])).toEqual([false,false]);
  await frame.evaluate(()=>window.releaseOrbDecode());
  await expect.poll(()=>fixture.evaluate(f=>[f.equipped(),f.painted()])).toEqual([true,true]);
  const image=await fixture.evaluate(f=>f.picture());
  await info.attach('freshly-equipped-orb',{body:Buffer.from(image.split(',')[1],'base64'),contentType:'image/png'});
});

for(const styleIndex of [0,1])test(`paper doll grips preserve fingers and fit every weapon and offhand on ${styleIndex?'the alternate':'the standard'} figures`, async ({ page }, info) => {
  const errors = observeErrors(page), frame = await equipment(page);
  const { failures, sheets } = await frame.evaluate(async ({ weapons, makeSheets, styleIndex }) => {
    const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
    const figure = canvas(300, 450), bare = canvas(300, 450), isolated = canvas(364, 514);
    const g = figure.getContext('2d', { willReadFrequently: true });
    const q = isolated.getContext('2d', { willReadFrequently: true });
    const b = bare.getContext('2d', { willReadFrequently: true });
    const fingerImage=canvas(300,450).getContext('2d',{willReadFrequently:true});
    const fingers=new Set(Object.entries(ArtData.fittedIdentities.items)
      .filter(([id])=>/-paper-(?:right|left)-fingers$/.test(id))
      .map(([,v])=>v.slice(0,4).join(',')));
    // Observe the final finger draw even when the Bag already warmed its body cache.
    const paintGear=PaintedGear.drawPaper;
    let fingerRect=null;
    PaintedGear.drawPaper=(ctx,look,frame,options)=>{
      if(!options.afterPrimary)return paintGear(ctx,look,frame,options);
      return paintGear(ctx,look,frame,{...options,afterPrimary:g=>{
        const {registered,scale}=frame.paperGrip;
          const [x,y]=registered.at,[,,w,h]=registered.bare;
          fingerRect=[0,0,w,h,150+(x-150)*scale,y,w*scale,h];
        try{options.afterPrimary(g);}finally{fingerRect=null;}
      }});
    };
    let cradled=false, authoredFingers=false, beforeFingers, plateOrb=false;
    const carry=CharacterPoses.drawCarry;
    CharacterPoses.drawCarry=(ctx,pose,frame)=>{
      plateOrb=pose.platePaper&&ctx===g;
      try{return carry(ctx,pose,frame);}finally{plateOrb=false;}
    };
    const draw = g.drawImage.bind(g);
    // Replay just the weapon draw on a larger canvas. Its real opaque pixels
    // expose clipping and show which original fingers cover the grip.
    g.drawImage = (im, ...rect) => {
      if(fingerRect && im instanceof HTMLCanvasElement && rect.length===8 && rect.every((v,i)=>v===fingerRect[i]) || im.src?.includes('/painted-identities/') && fingers.has(rect.slice(0,4).join(','))){
        authoredFingers=true;
        beforeFingers=g.getImageData(0,0,300,450).data;
        fingerImage.setTransform(g.getTransform());
        fingerImage.drawImage(im,...rect);
        fingerImage.resetTransform();
      }
      if(plateOrb||im.src?.endsWith('/character-poses/carry-paper.webp')){
        cradled=true;
        // Replay the orb and its painted support fingers at the real shoulder transform.
        // Exclude the source painting's torso, head and other arm.
        const tr=g.getTransform();
        q.save();
        q.setTransform(tr.a,tr.b,tr.c,tr.d,tr.e+32,tr.f+32);
        q.beginPath();
        if(plateOrb) q.rect(...(rect[2]===94?[57,59,34,33]:[47,64,31,29]));
        else q.rect(.66,.30,.28,.13);
        q.clip();
        q.drawImage(im,...rect);
        q.restore();
      }
      if (/\/paintedgear\/(?:gear|reviewed-armory)\.webp$/.test(im.src||'')) {
        const transform = g.getTransform();
        q.setTransform(transform.a, transform.b, transform.c, transform.d, transform.e + 32, transform.f + 32);
        q.drawImage(im, ...rect);
        q.resetTransform();
      }
      draw(im, ...rect);
    };
    document.body.append(bare);
    bare.style.display = 'none';
    const look = { ...__bw.HOST.app(), hair: -1, hat: -1, beard: -1, wpn: -1, shield: -1, glow: null, fx: null,
      weaponMaterial:null,shieldMaterial:null,gear:PaintedGear.resolve() };
    const items = weapons.map(([wpn, name]) => ({ wpn, name }));
    for (const name of ['Wooden Shield','Iron Shield','Kite Shield','Tower Shield','Glass Orb','Spellbook']) {
      items.push({ shieldItem: { slot:'shield', name }, name });
    }
    const failures = [], plates = [];
    for (let build = 0; build < 3; build++) for (let combo = 1; combo <= 10; combo++) {
      const hairstyle=PaintedTwoBody.hairstyles(Number(combo>5))[styleIndex][0];
      const appearance = { ...look, combo, build, hairstyle };
      const deadline = performance.now() + 5000;
      let ready=Scene.drawDoll(bare, appearance);
      while (!ready && performance.now() < deadline) {
        await new Promise(requestAnimationFrame);
        ready=Scene.drawDoll(bare, appearance);
      }
      if (!ready) {
        failures.push({ combo, build, issue: 'base figure never loaded' });
        continue;
      }
      const inspect=Scene.debug().paintedDollFitting;
      const {sockets,head,embeddedHead,fittedBody,bodyScale}=inspect(appearance);
      const average=inspect({...appearance,build:0});
      if(!fittedBody||!embeddedHead||head[2]!==average.head[2]||(bodyScale||1)!==[1,1.075,1.15][build])
        failures.push({combo,build,hairstyle,issue:'unexpected figure or skull fitting'});
      const base = b.getImageData(0, 0, 300, 450).data;
      b.clearRect(0, 0, 300, 450);
      for (const [index, { name, wpn=-1, shieldItem }] of items.entries()) {
        q.clearRect(0, 0, 364, 514);
        fingerImage.clearRect(0,0,300,450);
        cradled=false; authoredFingers=false;
        const gearSelection=PaintedGear.resolve({wpn,shield:shieldItem});
        const wkind=[25,26].includes(wpn)?'bow':wpn===27?'crossbow':'';
        const selected={...appearance,wpn,wkind,gear:gearSelection};
        let drawn=Scene.drawDoll(figure,selected);
        const deadline=performance.now()+5000;
        while(!drawn&&performance.now()<deadline){await new Promise(requestAnimationFrame);drawn=Scene.drawDoll(figure,selected);}
        const gear = q.getImageData(0, 0, 364, 514).data;
        const armed = g.getImageData(0, 0, 300, 450).data;
        const fingerPixels=authoredFingers?fingerImage.getImageData(0,0,300,450).data:null;
        let visible = 0, preserved = 0, clipped = 0;
        const [palmX,palmY]=(wpn>=0 && ![25,26].includes(wpn)?sockets.rightPalm:sockets.leftPalm).p;
        const fingerBand=[palmX-20,palmX+20];
        for (let y = 0; y < 514; y++) for (let x = 0; x < 364; x++) {
          const source = (y * 364 + x) * 4;
          if (gear[source + 3] < 180) continue;
          const fx = x - 32, fy = y - 32;
          if (fx < 6 || fx >= 294 || fy < 6 || fy >= 444) {
            clipped++;
            continue;
          }
          const p = (fy * 300 + fx) * 4;
          const same = armed[p] === base[p] && armed[p + 1] === base[p + 1] &&
            armed[p + 2] === base[p + 2] && armed[p + 3] === base[p + 3];
          if (!same) visible++;
          if(fingerPixels){
            const alpha=fingerPixels[p+3]/255;
            if(alpha>=.65 && [0,1,2].every(c=>Math.abs(armed[p+c]-
                (alpha*fingerPixels[p+c]+(1-alpha)*beforeFingers[p+c]))<=2))preserved++;
          }else if(cradled){
            // The approved carry atlas uses alpha 254 inside the glass and fingers.
            if(gear[source+3]>=248 && !same && [0,1,2].every(c=>Math.abs(armed[p+c]-gear[source+c])<=2))preserved++;
          }else if (same && base[p + 3] > 240 && fx >= fingerBand[0] && fx <= fingerBand[1] && fy >= palmY-12 && fy <= palmY+17) preserved++;
        }
        // A closed spellbook is tucked against the ribs; its movement independence
        // and opening are checked in painted-book-carry.test.js.
        const heldByFingers = wpn>=0 || gearSelection.shield==='off-orb';
        if (ArtData.paperHand.weapons[gearSelection.weapon] && !authoredFingers)
          failures.push({combo,build,name,issue:'missing painted finger pass'});
        if (!drawn || visible < 100 || (heldByFingers && preserved < 3) || clipped) {
          failures.push({ combo, build, name, drawn, visible, preserved, clipped });
        }
        if (!makeSheets) continue;
        const plate = build*Math.ceil(items.length/2)+Math.floor(index / 2);
        if (!plates[plate]) {
          const sheet = canvas(750, (index === items.length - 1 ? 2 : 4) * 237), s = sheet.getContext('2d');
          s.fillStyle = '#302824';
          s.fillRect(0, 0, sheet.width, sheet.height);
          plates[plate] = sheet;
        }
        const s = plates[plate].getContext('2d'), x = (combo - 1) % 5 * 150;
        const y = ((index % 2) * 2 + Math.floor((combo - 1) / 5)) * 237;
        s.fillStyle = '#eee2cd';
        s.font = '13px sans-serif';
        if (x === 0) s.fillText(name + ' · Body ' + (combo <= 5 ? '1' : '2'), 8, y + 15);
        s.drawImage(figure, x, y + 12, 150, 225);
      }
    }
    PaintedGear.drawPaper=paintGear;
    CharacterPoses.drawCarry=carry;
    bare.remove();
    return { failures, sheets: plates.map(plate => plate.toDataURL()) };
  }, { weapons, makeSheets: info.project.name === 'phone-chromium', styleIndex });
  await Promise.all(sheets.map((sheet, i) =>
    fs.writeFile(info.outputPath('arming-matrix-' + (i + 1) + '.png'), Buffer.from(sheet.split(',')[1], 'base64'))));
  expect(failures).toEqual([]);
  expect(errors).toEqual([]);
});

test('a raised glove leaves no second gauntlet below either robe sleeve', async ({page})=>{
  const frame=await equipment(page);
  const checks=await frame.evaluate(async()=>{
    const result=[];
    for(const combo of [2,7])for(const wpn of [1,25]){
      const cv=Object.assign(document.createElement('canvas'),{width:300,height:450});
      const look={...__bw.HOST.app(),combo,build:0,skinTone:'dark',wpn,armorGear:null,gear:PaintedGear.resolve({wpn})};
      async function crop(appearance){
        const until=performance.now()+10000;
        while(!Scene.drawDoll(cv,appearance)){
          if(performance.now()>until)throw Error('Equipped robe did not become ready');
          await new Promise(requestAnimationFrame);
        }
        return cv.getContext('2d').getImageData(wpn===25?150:0,216,150,68).data;
      }
      const base=await crop(look),worn=await crop({...look,gear:{...look.gear,hands:'hands-gilded'}});
      result.push(base.every((v,i)=>v===worn[i]));
    }
    return result;
  });
  expect(checks).toEqual([true,true,true,true]);
});

test('four additional painted weapons equip from normal loot and show their own eight heading cuts', async ({page},info)=>{
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  const frame=await equipment(page);
  const result=await frame.evaluate(async()=>{
    await PaintedGear.preload();
    const pixels=new Map(),observed=[],failures=[];
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(image.src?.endsWith('/paintedgear/reviewed-armory.webp'))pixels.set(args.slice(0,4).join(','),this.getTransform().d);
      return draw.call(this,image,...args);
    };
    try{
      const {S,ACT,HOST,makeItem}=__bw;
      const loot=[[28,'swords'],[29,'fencing'],[30,'swords'],[31,'fencing']].map(([n,role])=>{
        let item;
        for(let i=0;i<256&&item?.v!==n;i++)item=makeItem('epic',6,'weapon',role);
        if(item.v!==n)throw Error('Loot did not produce '+n);
        return item;
      });
      const requirement=Math.max(...loot.map(item=>AdvancementRewards.equipLevel(item,EquipmentRules.materialOf(item))));
      const current=CharacterLevels.view(S);
      if(!current.ok)throw Error('Invalid armory fixture character');
      if(current.level<requirement)S.progression.xp=CharacterLevels.table[requirement-1].totalXp;
      const advanced=CharacterLevels.view(S);
      if(!advanced.ok||advanced.level<requirement)throw Error('Armory fixture does not meet the loot level requirement');
      for(const item of loot){
        const n=item.v;
        S.inv.push(item);
        ACT.equip({id:item.id});
        const live=HOST.app(),id='w'+n,entry=ArtData.reviewedArmory.entries[id];
        const appearance={...live,key:'armory-source-'+n,weaponMaterial:null};
        if(S.eq.weapon!==item.id||live.wpn!==n||live.gear.weapon!==id||!PaintedGear.icon(item))throw Error('Inventory binding '+n);
        const cv=Object.assign(document.createElement('canvas'),{width:300,height:450});
        for(let k=0;k<160&&!Scene.drawDoll(cv,appearance);k++)await new Promise(ok=>setTimeout(ok,15));
        if(!pixels.has(entry.rect.join(',')))failures.push(id+'/doll');
        for(let heading=0;heading<8;heading++){
          let pose;
          for(let k=0;k<160;k++){
            pose=Scene.debug().npcFrame(appearance,{source:heading,row:0,frame:0,progress:0});
            if(pose&&!pose.pendingParts)break;
            await new Promise(ok=>setTimeout(ok,15));
          }
          const sprite=entry.views[heading].rect.join(',');
          if(!pose||pose.pendingParts||!pixels.has(sprite))failures.push(id+'/'+heading);
          if(n===31 && !(pixels.get(sprite)>0))failures.push(id+'/'+heading+'/head-below-grip');
        }
        observed.push(entry.displayName);
      }
      return {observed,failures};
    }finally{CanvasRenderingContext2D.prototype.drawImage=draw;}
  });
  expect(result.failures).toEqual([]);
  expect(result.observed).toEqual(['Watchman’s Arming Sword','Lantern Court Rapier','Orchard Falchion','Beacon Halberd']);
  if(info.project.use.hasTouch){
    const doll = frame.locator('#doll');
    await expect(doll).toBeInViewport();
    await expect(frame.locator('[data-menu-page="bag.items"]:visible').getByRole('button',{name:'Close',exact:true})).toBeEnabled();
    await screenshot(page,info,'armory-bag-halberd-portrait');
    await page.setViewportSize({width:720,height:390});
    await expect(doll).toBeInViewport();
    expect(await frame.evaluate(()=>__bw.HOST.app().gear.weapon)).toBe('w31');
  }
  await screenshot(page,info,'armory-bag-halberd');
});

async function waitForDoll(frame) {

  await frame.waitForFunction(() => {
    const doll = document.getElementById('doll');
    return doll && doll.getContext('2d').getImageData(150, 50, 1, 1).data[3] > 0;
  });
}

test('paper doll in the Bag reflects equip, unequip, legacy gear and reload', async ({ page }, info) => {
  test.setTimeout(95000);
  const waitForRequests=waitForWorldRequests(page);
  const errors = observeErrors(page), frame = await equipment(page);
  const bag = registeredPage(frame,'bag.items');
  const item = registeredPage(frame,'bag.item');
  const press = locator => info.project.use.hasTouch ? locator.tap() : locator.click();
  const openBag = () => press(frame.locator('#nav [data-t=bag]'));
  const current = () => bag.locator('#doll').evaluate(cv => cv.toDataURL());
  const changeGear = async (slot, id = null) => {
    const worn = bag.locator('[data-gear-slot='+JSON.stringify(slot)+']');
    const source = id ? bag.locator('.menu-inventory-slot[data-id='+JSON.stringify(id)+']') : worn;
    await press(source);
    await press(item.getByRole('button',{name:id ? 'Equip' : 'Take off',exact:true}));
    await expect.poll(() => frame.evaluate(slot => __bw.S.eq[slot] ?? null, slot)).toBe(id);
    if (await item.isVisible()) await press(item.getByRole('button',{name:'Back',exact:true}));
    await expect(bag).toBeVisible();
    if (id) await expect(worn).toHaveAttribute('data-id',id);
    else await expect(worn).toHaveAccessibleName(/: Empty$/);
    await waitForDoll(frame);
  };
  await waitForDoll(frame);
  const loading = await frame.evaluate(async () => {
    const preview = document.querySelector('#doll');
    const warm = __bw.HOST.app(), pending = { ...warm, combo: 10, armorGear:'armor-knights-plate', wpn: 9, gear:PaintedGear.resolve({wpn:9}) };
    const deferred = !Scene.drawDoll(preview, pending);
    Scene.drawDoll(preview, warm);
    const current = preview.toDataURL();
    const probe = preview.cloneNode();
    const deadline = performance.now() + 5000;
    let loaded = Scene.drawDoll(probe, pending);
    while (!loaded && performance.now() < deadline) {
      await new Promise(requestAnimationFrame);
      loaded = Scene.drawDoll(probe, pending);
    }
    await new Promise(resolve => setTimeout(resolve, 350));
    return { deferred, loaded, preserved: preview.toDataURL() === current };
  });
  expect(loading).toEqual({ deferred: true, loaded: true, preserved: true });
  await press(bag.getByRole('button',{name:'Close',exact:true}));
  await frame.evaluate(() => {
    const { S } = __bw;
    S.inv.push({ id: 'arming-staff', slot: 'weapon', name: 'Oak Staff', w: 'magery', v: 9,
      rarity: 'epic', ic: 'w_magery_1', stats: { dmg: 6 } });
    S.inv.push({ id: 'arming-sword', slot: 'weapon', name: 'Iron Sword', w: 'swords',
      rarity: 'common', ic: 'w_swords_1', stats: { dmg: 6 } });
    S.inv.push({ id: 'arming-shield', slot: 'shield', name: 'Iron Shield', rarity: 'common',
      ic: 'hq21', off: 20, stats: { def: 2 } });
  });
  await openBag();
  await waitForDoll(frame);
  for (const slot of ['weapon','shield']) {
    const equipped = await frame.evaluate(slot => __bw.S.eq[slot], slot);
    if (!equipped) continue;
    const before = await current();
    await changeGear(slot);
    await expect.poll(current).not.toBe(before);
  }
  const bare = await current();

  await changeGear('weapon','arming-staff');
  await expect.poll(current).not.toBe(bare);
  const staff = await current();
  expect(await frame.evaluate(() => __bw.HOST.app().wpn)).toBe(9);
  await screenshot(page, info, 'arming-bag-staff');

  await changeGear('weapon');
  await expect.poll(current).toBe(bare);

  await changeGear('weapon','arming-staff');
  await expect.poll(current).toBe(staff);

  await changeGear('weapon','arming-sword');
  await expect.poll(async () => [bare,staff].includes(await current())).toBe(false);
  const sword = await current();
  await changeGear('shield','arming-shield');
  await expect(bag.locator('#doll')).toBeVisible();
  await expect.poll(async () => [bare,staff,sword].includes(await current())).toBe(false);
  const swordAndShield = await current();
  expect(await frame.evaluate(() => [__bw.HOST.app().wpn, __bw.HOST.app().shield])).toEqual([0, 20]);
  await screenshot(page, info, 'arming-bag-sword-and-shield');

  // The fixture's parent clears saves on navigation, so reload the game frame.
  await page.evaluate(() => { document.querySelector('iframe').onload = null; });
  await frame.evaluate(()=>Scene.pause());
  await waitForRequests();
  await frame.goto('/index.html?visual_test=1');
  await expect(frame.locator('#artload')).toBeHidden({ timeout: 45000 });
  const audioAvailable = await frame.evaluate(() => Boolean(window.AudioContext || window.webkitAudioContext));
  if (audioAvailable) await warmCharacterPickerAudio(frame);
  await frame.locator('[data-menu-page="start.world"] [data-menu-action="session.play"]').click();
  await waitForSavedCharacter(frame);
  await openBag();
  await expect(bag.locator('[data-gear-slot=weapon]')).toHaveAttribute('data-id','arming-sword');
  await expect(bag.locator('[data-gear-slot=shield]')).toHaveAttribute('data-id','arming-shield');
  await waitForDoll(frame);
  await expect.poll(current).toBe(swordAndShield);
  await changeGear('shield');
  await expect.poll(current).toBe(sword);
  await changeGear('shield','arming-shield');
  await expect.poll(current).toBe(swordAndShield);
  expect(errors).toEqual([]);
});
