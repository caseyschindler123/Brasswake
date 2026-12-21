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

test('equipped strides keep both arms, skin, secondary grip and the southwest strike head registered',async({page})=>{
  // Hit the packed field renderer directly. No menu navigation or paper
  // doll setup is needed to exercise an authored gameplay frame.
  await page.goto('/index.html?visual_test=1',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof CharacterArmed!=='undefined'&&CharacterBank.data('bearing'));
  const result=await page.evaluate(async()=>{
    const render=async(sex,id,dir,act,k,shield=null,shade='dark')=>{
      const actor={combo:sex?6:1,armorGear:'armor-tunic',gear:{weapon:id,shield},
        wpn:-1,shield:-1,hat:-1,hairstyle:'short',skinTone:shade,build:0,height:1};
      const look=CharacterIdentity.resolve(actor),row=CharacterArmed.lookup(look,act);
      for(let i=0;i<24;i++){
        try{return CharacterArmed.frame(row,dir,k,look)}
        catch(error){if(typeof error!=='symbol')throw error;await CharacterBank.wait()}
      }
      throw Error('Missing equipped pose '+[sex,id,dir,act,k]);
    };
    const pixels=(b,x,y,w,h)=>b.canvas.getContext('2d').getImageData(Math.round(x),Math.round(y),w,h).data;
    const failures=[];
    let checked=0;
    for(const sex of [0,1]){
      for(const dir of ['S','SE','E','NE','N','NW','W','SW']){
        for(const [act,id,shield] of [['run','w0','off-orb'],['walk','w7','off-book']]){
          const offsets=[];
          for(const k of [3,9]){
            const {secondary:s,body:b}=await render(sex,id,dir,act,k,shield);
            if(!b.free||s.stowed||Math.hypot(s.x-b.free[0],s.y-b.free[1])>.01)
              failures.push(['palm',sex,dir,act,k]);
            if(b.free&&!pixels(b,b.seat.free[0]-5,b.seat.free[1]-5,11,11)
                .some((v,i)=>i%4===3&&v>160))failures.push(['empty grip',sex,dir,act,k]);
            offsets.push([s.x-b.waist[0],s.y-b.waist[1]]);
            checked++;
          }
          if((dir==='W'||dir==='NW')&&Math.abs(offsets[0][0]-offsets[1][0])<16)
            failures.push(['swing',sex,dir,act,offsets]);
        }
      }
      const reference=(await render(sex,'w0','E','run',3,null,'standard')).body;
      const dark=(await render(sex,'w0','E','run',3)).body;
      const [x,y]=dark.hands[0];
      const region=b=>pixels(b,x-12,y-6,17,12);
      const a=region(reference),b=region(dark);
      let warm=0,tinted=0;
      for(let i=0;i<a.length;i+=4)if(a[i+3]>210&&a[i]>145&&a[i]-a[i+1]>20&&a[i+1]-a[i+2]>7){
        warm++;
        if(a[i]-b[i]>20)tinted++;
      }
      if(!warm||tinted<warm*.8)failures.push(['grip tone',sex,warm,tinted]);
      if(sex){
        const {x,y,h}=dark.seat;
        const arm=pixels(dark,x-h*1.56,y+h*1.17,Math.round(.85*h),Math.round(.44*h));
        let solid=0;
        for(let i=3;i<arm.length;i+=4)if(arm[i]>150)solid++;
        // The intact W30 sleeve fills 247 of the 288 sampled pixels.
        if(solid<.75*arm.length/4)failures.push(['missing rear arm',solid]);
      }
      const stow=await render(sex,'w2','SW','action',4,'shield-kite');
      if(!stow.secondary.stowed)failures.push(['two-handed support',sex]);
    }
    const {body:{seat}}=await render(0,'w0','SW','action',4);
    if(Math.abs(seat.x-129)>2||Math.abs(seat.y-30)>2)failures.push(['6196 SW frame 5',seat.x,seat.y]);
    return {failures,checked};
  });
  expect(result.failures).toEqual([]);
  expect(result.checked).toBe(64);
});

test('a cold paper doll draws the cradled orb only after its painting decodes', async ({page}, info) => {
  await page.addInitScript(() => {
    const decode=HTMLImageElement.prototype.decode;
    const gate=new Promise(resolve=>{window.releaseOrbDecode=resolve;});
    HTMLImageElement.prototype.decode=async function(){
      await decode.call(this);
      if (this.src.endsWith('/characters/weapons/arms/orb.webp')) {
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
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(image.src?.endsWith('/characters/weapons/arms/orb.webp'))painted=true;
      return draw.call(this,image,...args);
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
    // W23 cuts the finger mask out of the item layer before compositing.
    // Replay the uncut object at the actual transform and measure occlusion on the result.
    let authoredFingers=false, measuring=false;
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    let objectLayer=null;
    CanvasRenderingContext2D.prototype.drawImage=function(im,...rect){
      if(measuring && im.src?.includes('/characters/weapons/arms/')){
        const tr=this.getTransform();
        q.save();
        q.setTransform(tr.a,tr.b,tr.c,tr.d,tr.e+32,tr.f+32);
        draw.call(q,im,...rect);
        q.restore();
        objectLayer=this;
      }
      if(measuring && this===objectLayer && this.globalCompositeOperation==='destination-out')authoredFingers=true;
      return draw.call(this,im,...rect);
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
      const inspect=CharacterPortrait.fitting;
      const {sockets,head,source,fittedBody,bodyScale}=inspect(appearance);
      const average=inspect({...appearance,build:0});
      if(!fittedBody||!CharacterBank.image(source)||head[2]!==average.head[2]||(bodyScale||1)!==[1,1.075,1.15][build])
        failures.push({combo,build,hairstyle,issue:'unexpected figure or skull fitting'});
      const base = b.getImageData(0, 0, 300, 450).data;
      b.clearRect(0, 0, 300, 450);
      for (const [index, { name, wpn=-1, shieldItem }] of items.entries()) {
        q.clearRect(0, 0, 364, 514);
        measuring=true;authoredFingers=false;objectLayer=null;
        const gearSelection=PaintedGear.resolve({wpn,shield:shieldItem});
        const wkind=[25,26].includes(wpn)?'bow':wpn===27?'crossbow':'';
        const selected={...appearance,wpn,wkind,gear:gearSelection};
        let drawn=Scene.drawDoll(figure,selected);
        const deadline=performance.now()+5000;
        while(!drawn&&performance.now()<deadline){await new Promise(requestAnimationFrame);drawn=Scene.drawDoll(figure,selected);}
        const gear = q.getImageData(0, 0, 364, 514).data;
        const armed = g.getImageData(0, 0, 300, 450).data;
        measuring=false;
        let visible = 0, preserved = 0, clipped = 0;
        const [palmX,palmY]=(wpn>=0?sockets.rightPalm:sockets.leftPalm).p;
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
          if (same && base[p + 3] > 240 && fx >= fingerBand[0] && fx <= fingerBand[1] && fy >= palmY-12 && fy <= palmY+17) preserved++;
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
    CanvasRenderingContext2D.prototype.drawImage=draw;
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
        return cv.getContext('2d').getImageData(0,216,150,68).data;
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
    await CharacterBank.wait();
    const pixels=new Set(),observed=[],failures=[];
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(image.src)pixels.add(image.src.split('/art/').pop());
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
        CharacterPortrait.equipmentIcon(item);
        await CharacterBank.wait();
        if(S.eq.weapon!==item.id||live.wpn!==n||live.gear.weapon!==id||!CharacterPortrait.equipmentIcon(item))throw Error('Inventory binding '+n);
        const cv=Object.assign(document.createElement('canvas'),{width:300,height:450});
        for(let k=0;k<160&&!Scene.drawDoll(cv,appearance);k++)await new Promise(ok=>setTimeout(ok,15));
        const key=['arming','rapier','falchion','halberd'][n-28];
        const file=CharacterBank.data('folio/arms/data.json').items[key].file;
        if(!pixels.has(CharacterBank.url('folio/arms/'+file).slice(4)))failures.push(id+'/doll');
        for(let heading=0;heading<8;heading++){
          let pose;
          for(let k=0;k<160;k++){
            pose=Scene.debug().npcFrame(appearance,{source:heading,row:0,frame:0,progress:0});
            if(pose&&!pose.pendingParts)break;
            await new Promise(ok=>setTimeout(ok,15));
          }
          const expected=CharacterBank.data('bearing').rows.find(r=>r.id==='gear/'+key&&r.sex===Number(live.combo>5)&&r.act==='walk');
          if(!pose||pose.pendingParts||!expected||pose.weaponPose?.n!==expected.n||pose.weaponPose.direction!==['S','SW','W','NW','N','NE','E','SE'][heading])failures.push(id+'/'+heading);
          if(n===31 && !(pose?.weaponPose?.tipY<pose?.weaponPose?.gripY))failures.push(id+'/'+heading+'/head-below-grip');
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
    return doll && doll.getContext('2d').getImageData(doll.width/2, doll.height*.32, 1, 1).data[3] > 0;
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
