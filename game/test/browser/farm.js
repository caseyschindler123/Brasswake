const {test,expect}=require('@playwright/test');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const {observeErrors,screenshot}=require('./flow');
const {query,prepareFishingRod}=require('./first-day-helper');

const open=page=>page.locator('#sheet');
const click=(page,name)=>open(page).getByRole('button',{name,exact:true}).click();
const state=page=>page.evaluate(()=>structuredClone(__bw.A.worlds[__bw.A.world].farm));
const menu=page=>click(page,'Done');
async function startTameQuery(page,food){
  const encounter=page.locator('#enc'), editor=encounter.locator('#sql');
  const offer=open(page).getByRole('button',{name:'Offer '+food,exact:true});
  if(await offer.isVisible())await offer.click();
  if(!await editor.isVisible())
    await encounter.getByRole('button',{name:'Tame Answer with SQL',exact:true}).click();
  await expect(editor).toBeVisible();
}
async function boot(page,{download=false,level=1,skills,supportSkills}={}){
  const a=fixtureAccount(), w=a.worlds[0];
  w.cur=w.main=0;
  const farmer={path:'crafter',look:6,hp:50,seen:{hero:1,shop:1,bag:1}};
  w.slots[0]=fixtureCharacter({...farmer,uid:'farm-main',name:'Ada',gold:700},{level,skills});
  w.slots[1]=fixtureCharacter({...farmer,uid:'farm-support',name:'Rowan',gold:0},{skills:supportSkills});
  await page.addInitScript(a=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(a));
    // These prepared characters exercise farm rules, independent of audio preload.
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },JSON.parse(JSON.stringify(a)));
  await page.goto(download?'/Brasswake/':'/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  if(download){
    const control=page.locator('#title [data-a=offlinedownload]');
    await expect(control).toBeEnabled({timeout:25000});
    await control.click();
    await expect(page.locator('#title [data-offline-title]')).toHaveText('Ready for offline play',{timeout:150000});
  }
  await page.locator('[data-a=playslot]').first().click();
  await page.waitForFunction(()=>Scene.pos()&&!Scene.debug().map.pending,undefined,{timeout:120000});
  await page.evaluate(()=>{
    const t=Scene.towns()[1],{world}=Scene.debug();
    let at;
    for(let d=16;d<65&&!at;d++){
      for(const [x,y] of [[t[0]+d,t[1]+d],[t[0]-d,t[1]+d],[t[0]+d,t[1]-d],[t[0]-d,t[1]-d],[t[0]+d,t[1]],[t[0],t[1]+d]]){
        if(world.terr.some(p=>Math.hypot(p.x-x,p.y-y)<(p.rad||6)+6))continue;
        if(Scene.homeFits(x,y,3,2))continue;
        const h={id:'farm-test-home',x,y,w:3,h:2};
        if(Scene.estateFits({kind:'plot',home:h,x:x+5,y:y+4}).why)continue;
        const stool=Scene.estateFits({kind:'stall',home:h,x:x+7,y:y+4});
        if(stool.why||stool.objects.length)continue;
        at=[x,y];break;
      }
    }
    if(!at)throw Error('Missing accessible home site');
    const h={id:'farm-test-home',x:at[0],y:at[1],w:3,h:2,r:1,shape:0,mat:2,chest:[],garden:1,name:'Farm Cottage'};
    __bw.S.homes.push(h);Scene.addHome(h);__bw.save();
  });
}
async function approach(page,kind,region,species,touch=false,{activate=true}={}){
  const dest=await page.evaluate(({kind,region,species})=>{
    const {world}=Scene.debug(), e=world.ents.find(e=>e.kind===kind&&(!region||e.r===region)&&(!species||e.species===species||e.crop===species));
    if(!e)throw Error('Missing '+kind+' '+region+' '+species);
    const candidates=[[0,1],[1,0],[0,-1],[-1,0],[0,0]].map(([dx,dy])=>[e.x+dx,e.y+dy]).filter(([x,y])=>{
      const i=y*world.w+x;return !world.solid[i]&&!world.occ.has(i)&&world.t[i]!==4;
    });
    const to=candidates.find(([x,y])=>{
      // The dry tile south of Tallyport's market is on the other side of a
      // casino wall. Use the same contact check as the player-facing action.
      Scene.hop(x,y);
      return kind!=='farmmarket'||Scene.farmReach(e);
    });
    if(!to)throw Error('No approach to '+kind);
    return {at:[e.x,e.y],name:e.name};
  },{kind,region,species});
  await page.waitForFunction(()=>!Scene.debug().map.pending);
  // Address the real visible contact when several fixtures share a market square.
  const contact=page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName(dest.name);
  if(!activate)return contact;
  if(touch)await contact.tap();
  else await contact.click();
}
async function home(page){
  await approach(page,'myhome',1);
  await click(page,'Household farm');
}
async function deposit(page,amount){
  await open(page).getByText('Household funds',{exact:true}).click();
  await open(page).getByRole('spinbutton',{name:'Gold'}).fill(String(amount));
  await click(page,'Deposit cash');
}
async function advance(page,ms){
  if(process.env.BW_FARM_REALTIME==='1'){
    const start=(await state(page)).time;
    await expect.poll(async()=>(await state(page)).time,{timeout:ms+120000,intervals:[1000,2000,5000]}).toBeGreaterThanOrEqual(start+ms);
    return;
  }
  // Advance only the actual production clock. All game transactions still use their published controls.
  await page.evaluate(ms=>{
    Farm.advance(__bw.A.worlds[0].farm,ms,p=>__bw.gain('farming',Farm.crops[p.id].gate+8,1));
    __bw.save();
  },ms);
}
async function submit(page){
  const sql=await page.evaluate(()=>__bw.Q.task.sql);
  await query(page,sql);
  await expect(page.locator('#enc')).toContainText('Full result');
}
async function pickInstallation(page,kind){
  const h=await page.evaluate(()=>{
    const {home}=Scene.ghostNow();
    return {x:home.x,y:home.y};
  });
  await page.evaluate(({x,y,kind})=>{
    const ghost=Scene.ghostNow();
    Scene.ghost({...ghost,x:x+(kind==='plot'?5:7),y:y+4});
    __bw.HOST.ghostMoved();
  },{...h,kind});
  return page.locator('#placebar [data-a=placego]');
}

async function grow(page,seed='Oats',minutes=12){
  await home(page);
  await open(page).getByRole('button',{name:/^Plot 0,0/}).click();
  if(await open(page).getByRole('button',{name:'Clear plot',exact:true}).isVisible())await click(page,'Clear plot');
  if(await open(page).getByRole('button',{name:'Till',exact:true}).isVisible())await click(page,'Till');
  await click(page,'Sow '+seed+' · 1 gold');
  await click(page,'Water');await menu(page);
  await advance(page,minutes*30000);
  await home(page);await open(page).getByRole('button',{name:/^Plot 0,0/}).click();
  await click(page,'Weed');if(minutes===18)await click(page,'Water');
  await menu(page);await advance(page,minutes*30000);
  await home(page);await open(page).getByRole('button',{name:/^Plot 0,0/}).click();await submit(page);
  await page.locator('#enc [data-a=qleave]').last().click();
}

test('farm · phone keyboard keeps household funds available through rotation',async({page},info)=>{
  test.skip(!info.project.use.hasTouch,'Exercises the coarse-pointer phone shell');
  test.setTimeout(120000);
  await page.setViewportSize({width:390,height:844});
  await boot(page);
  await approach(page,'myhome',1,undefined,true);
  await open(page).getByRole('button',{name:'Household farm',exact:true}).tap();
  await open(page).getByText('Household funds',{exact:true}).tap();
  const gold=open(page).getByRole('spinbutton',{name:'Gold'});
  await gold.tap();
  await gold.fill('');await gold.pressSequentially('23');
  for(const [width,height,visible,offset] of [[390,844,315,20],[844,390,138,14],[390,720,260,0]]){
    await page.setViewportSize({width,height});
    await page.evaluate(([visible,offset])=>{
      Object.defineProperty(visualViewport,'height',{configurable:true,value:visible});
      Object.defineProperty(visualViewport,'offsetTop',{configurable:true,value:offset});
      visualViewport.dispatchEvent(new Event('resize'));
    },[visible,offset]);
    await expect(page.locator('#top')).toBeHidden();
    await screenshot(page,info,`farm-funds-${width}x${height}`);
    await expect.soft(gold).toBeFocused();
    expect.soft(await gold.evaluate(el=>{
      const r=el.getBoundingClientRect(),v=visualViewport;
      return r.top>=v.offsetTop&&r.bottom<=v.offsetTop+v.height&&
        el===document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    }),`Gold input reachable in ${width}×${height}`).toBe(true);
    await expect(gold).toHaveValue('23');
    if(width===844){
      const deposit=open(page).getByRole('button',{name:'Deposit cash',exact:true});
      const card=open(page).locator('.sheet-card');
      if(info.project.use.browserName==='webkit')await card.evaluate(el=>el.scrollBy(0,54));
      else{
        const box=await card.boundingBox();
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
        await page.mouse.wheel(0,54);
      }
      await expect.poll(()=>deposit.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      })).toBe(true);
      await expect(gold).toBeFocused();
    }
  }
  await page.evaluate(()=>{
    document.activeElement.blur();
    delete visualViewport.height;
    delete visualViewport.offsetTop;
    visualViewport.dispatchEvent(new Event('resize'));
  });
  const before=await state(page);
  await open(page).getByRole('button',{name:'Deposit cash',exact:true}).tap();
  expect((await state(page)).gold).toBe(before.gold+23);
  await open(page).getByRole('button',{name:'Done',exact:true}).tap();
  await expect(open(page)).toBeHidden();
});

test('farm · fund an owned house, harvest oats, hire a hand and collect a priced sale',async({page},info)=>{
  test.setTimeout(process.env.BW_FARM_REALTIME==='1'?20*60000:150000);
  const errors=observeErrors(page);
  await boot(page);
  expect(await page.evaluate(()=>Scene.debug().world.ents.filter(e=>e.kind==='farmmarket').map(e=>e.r).sort())).toEqual([1,2,3,4,5,6,7,8]);
  await home(page);await deposit(page,99);
  await click(page,'Till ground · 100 gold');
  let install=await pickInstallation(page,'plot');
  await expect(install).toBeDisabled();
  await expect(page.locator('#placebar')).toContainText('short 1 gold');
  await screenshot(page,info,'new-square-quote');
  await page.locator('#placebar [data-a=placecancel]').click();
  expect(await state(page)).toMatchObject({gold:99,parcels:{}});
  await home(page);await deposit(page,1);await click(page,'Till ground · 100 gold');
  install=await pickInstallation(page,'plot');
  await expect(install).toBeEnabled();
  await page.evaluate(()=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='brasswake.acct.v10'){
        const account=JSON.parse(value);
        if(account.worlds[account.world].farm?.parcels['farm-test-home']?.tiles['0,0']){
          Storage.prototype.setItem=original;
          throw new DOMException('Fixture could not write till','QuotaExceededError');
        }
      }
      return original.call(this,key,value);
    };
  });
  await install.click();
  await expect(page.locator('#toast')).toContainText('could not be written');
  expect(await state(page)).toMatchObject({gold:100,parcels:{}});
  await install.click();
  expect((await state(page)).gold).toBe(0);
  await page.evaluate(()=>__bw.ACT.placego());
  expect((await state(page)).gold).toBe(0);
  await home(page);await deposit(page,8);await menu(page);
  await approach(page,'farmmarket',1);await click(page,'Buy oat seed · 3 gold');await menu(page);
  await grow(page);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:oats'])).toBe(3);
  await home(page);await deposit(page,40);await click(page,'Farmhands');await click(page,'Hire · 12 gold');await click(page,'Assign 0,0');
  await screenshot(page,info,'farmhand-paid');await menu(page);
  await approach(page,'farmmarket',1);await click(page,'Rent · 8 gold');
  await open(page).getByRole('spinbutton',{name:'Units'}).fill('3');
  await open(page).getByRole('spinbutton',{name:'Ask per unit'}).fill('4');
  await open(page).getByRole('button',{name:'Stock',exact:true}).last().click();
  await open(page).getByText('Local rate 4.',{exact:false}).last().scrollIntoViewIfNeeded();
  await screenshot(page,info,'listed-oats');
  await menu(page);await advance(page,72001);await approach(page,'farmmarket',1);
  await expect(open(page)).toContainText('Sold 1');
  const f=await state(page);expect(f.stands[1].listings['crop:oats'].stock).toBe(2);
  await page.reload();await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=playslot]').nth(1).click();
  await page.waitForFunction(()=>Scene.pos()&&!Scene.debug().map.pending);
  expect((await state(page)).stands[1].listings['crop:oats'].stock).toBe(2);
  expect(await page.evaluate(()=>__bw.S.farmGoods?.['crop:oats']||0)).toBe(0);
  expect(errors).toEqual([]);
});

test('field guides · the dedicated Tallyport bookseller can be opened from the public street',async({page},info)=>{
  test.setTimeout(90000);
  await boot(page);
  const phone=info.project.name.startsWith('phone');
  if(phone)await page.setViewportSize({width:390,height:720});
  await approach(page,'farmbookseller',1,undefined,phone);
  await expect(open(page).getByRole('heading',{name:'Field books',exact:true})).toBeVisible();
  await expect(open(page).getByRole('button',{name:'Fishing Waters · 5 gold',exact:true})).toBeVisible();
  await screenshot(page,info,'tallyport-field-bookseller');
});

test('field guides · free cat report becomes a personal sighting',async({page},info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  await boot(page);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  await approach(page,'farmmarket',1);
  await click(page,'Bookseller');
  await click(page,'Ask for a field report');
  await click(page,'Record Dock Cat');
  const reported=open(page).getByText('Reported · awaiting your confirmation');
  await expect(reported).toBeVisible();
  expect(await reported.evaluate(status=>status.getBoundingClientRect().bottom<=
    document.querySelector('#sheet .field-map').getBoundingClientRect().top)).toBe(true);
  await expect(open(page).locator('.field-heat')).toHaveCount(0);
  await screenshot(page,info,'dock-cat-report');
  await menu(page);
  await approach(page,'fieldcat',1,'a11');
  await expect(open(page).getByText('Personally confirmed · 1')).toBeVisible();
  await expect(open(page).locator('.field-heat')).toHaveText('1');
  await screenshot(page,info,'dock-cat-confirmed');
  await menu(page);
  await approach(page,'fieldcat',1,'a11');
  await expect(open(page).getByText('Personally confirmed · 1')).toBeVisible();
  expect((await state(page)).books.creatures).toBeUndefined();
  expect(errors).toEqual([]);
});

test('farm · open both guides, grow a field seed, tame and release the marsh hart',async({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page);
  await boot(page,{skills:{farming:15,harvesting:15,taming:30}});await home(page);await deposit(page,620);
  await click(page,'Till ground · 100 gold');
  await (await pickInstallation(page,'plot')).click();
  await home(page);await click(page,'Farm stable');await click(page,'Place stall · 400 gold');
  await (await pickInstallation(page,'stall')).click();
  expect((await state(page)).gold).toBe(120);
  await approach(page,'farmmarket',1);await click(page,'Bookseller');
  await click(page,'Herbalist’s Atlas · 5 gold');
  await screenshot(page,info,'plant-atlas');await menu(page);
  await approach(page,'farmmarket',1);await click(page,'Bookseller');
  await click(page,'Field Guide to Creatures · 5 gold');
  const seen=new Set(), breeds=new Set();
  let hartPage=0;
  for(let i=0;i<6;i++){
    const rows=open(page).locator('.creature-book-row');
    await expect(rows).toHaveCount(6);
    for(const row of await rows.all()){
      const name=await row.getAttribute('aria-label');seen.add(name);
      if(name==='Marsh hart')hartPage=i;
    }
    for(const painting of await open(page).locator('svg.farm-portrait image').all()){
      const path=await painting.getAttribute('href');breeds.add(path.split('/').at(-1));
      await expect.poll(()=>painting.evaluate(node=>node.getBBox().height)).toBeGreaterThan(152);
    }
    if(i===0){
      await screenshot(page,info,'creature-guide-first-page');
      if(info.project.use.isMobile){
        await page.setViewportSize({width:390,height:720});
        await expect(rows.first()).toBeInViewport();
        await screenshot(page,info,'creature-guide-390x720');
        await page.setViewportSize({width:320,height:650});
        expect(await open(page).locator('.creature-book').evaluate(n=>n.scrollWidth)).toBeLessThanOrEqual(320);
        await expect(rows.last()).toBeInViewport();
        await expect(open(page).getByRole('button',{name:'Next page',exact:true})).toBeInViewport();
        await screenshot(page,info,'creature-guide-320');
        await page.setViewportSize({width:844,height:390});
      }
    }
    if(i<5)await click(page,'Next page');
  }
  expect(seen.size).toBe(36);
  expect([...breeds].sort()).toEqual(['cinder-draft.webp','tideglass-grey.webp']);
  for(let i=5;i>hartPage;i--)await click(page,'Previous page');
  await click(page,'Marsh hart');
  await expect(open(page)).toContainText('Brackwater');await screenshot(page,info,'creature-range');
  await click(page,'Open food entry');
  await expect(open(page)).toContainText('Wet banks');await click(page,'Back');
  await expect(open(page)).toContainText('Marsh hart');await click(page,'Back');
  await expect(open(page).locator('.creature-book-pages')).toContainText(`Page ${hartPage+1} of 6`);
  await expect(open(page).getByRole('button',{name:'Marsh hart',exact:true})).toHaveAttribute('aria-current','true');
  await menu(page);
  // Prepare the specialist and guaranteed sightings. The query, harvest, sowing,
  // food check, mount choice and release are real player actions.
  await page.evaluate(()=>{
    const f=__bw.A.worlds[0].farm;
    __bw.S.farmGoods={'crop:oats':1};
    const {world}=Scene.debug(),market=world.ents.find(e=>e.r===2&&e.kind==='farmmarket');
    const pos=[];
    for(let d=2;d<12&&pos.length<2;d++)for(const [x,y] of [[market.x+d,market.y+3],[market.x-d,market.y+3]]){
      const i=y*world.w+x;
      if(!world.solid[i]&&!world.occ.has(i)&&world.t[i]<=3)pos.push([x,y]);
      if(pos.length===2)break;
    }
    if(pos.length<2)throw Error('Could not place prepared specimens');
    f.patches['2:0']={id:'clover',life:Farm.nextId(f),pos:pos[0]};
    f.sightings.hart={life:Farm.nextId(f),pos:pos[1]};
    f.stable.animals[Farm.nextId(f)]={species:'pony',name:'Bracken',cargo:{},rider:null,
      stall:Object.keys(f.stable.stalls)[0]};
    Scene.hop(market.x,market.y);Scene.farmRefresh();__bw.save();
  });
  const outOfReach=await page.evaluate(()=>{
    const {S,HOST}=__bw, plant=Scene.ents().find(e=>e.kind==='farmplant'&&e.crop==='clover');
    const before=JSON.stringify(S.farmGoods);
    if(!plant||Scene.farmReach(plant))return false;
    HOST.interact(plant);
    return !__bw.Q&&before===JSON.stringify(S.farmGoods);
  });
  expect(outOfReach).toBe(true);
  const ripePlant=await approach(page,'farmplant',2,'clover',false,{activate:false});
  const {x,y,width,height}=await ripePlant.boundingBox();
  const [px,py]=[x+width/2,y+height/2];
  const beforePlant=(await state(page)).patches['2:0'];
  await page.mouse.move(px,py);await page.mouse.down();await page.mouse.move(px+18,py);
  await page.mouse.move(px,py);await page.mouse.up();
  await expect(page.locator('#enc')).toBeHidden();
  await page.mouse.down();
  await expect(page.locator('#enc')).toBeHidden();
  await page.waitForTimeout(520);
  await page.mouse.up();
  await expect(page.locator('#enc')).toBeHidden();
  expect((await state(page)).patches['2:0']).toEqual(beforePlant);
  await ripePlant.press('Enter');
  await expect(page.locator('#enc')).toContainText('Forage Dusk clover');
  await expect(open(page)).toBeHidden();
  await submit(page);
  await page.locator('#enc [data-a=qleave]').last().click();
  expect(await page.evaluate(()=>__bw.S.farmGoods['seed:clover'])).toBeGreaterThan(0);
  await grow(page,'Dusk clover',18);
  await page.evaluate(()=>{
    const {world}=Scene.debug(), market=world.ents.find(e=>e.r===2&&e.kind==='farmmarket');
    Scene.hop(market.x,market.y);Scene.farmRefresh();
  });
  await approach(page,'farmwild',2,'hart');
  await click(page,'Offer Oat bundle');await expect(page.locator('#toast')).toContainText('only accepts');
  const before=await page.evaluate(()=>__bw.S.farmGoods['crop:clover']);
  await click(page,'Offer Dusk clover sprig');await expect(page.locator('#toast')).toContainText('Add or free a stall');
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:clover'])).toBe(before);
  await menu(page);await home(page);await click(page,'Farm stable');await click(page,'Release');await click(page,'Release Bracken');await menu(page);
  await approach(page,'farmwild',2,'hart');
  const encounter=page.locator('#enc');
  const tame=()=>encounter.getByRole('button',{name:'Tame Answer with SQL',exact:true}).click();
  await click(page,'Offer Dusk clover sprig');
  await expect(encounter.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','0');
  await expect(encounter.locator('#sql')).toBeVisible();
  await expect(encounter).toContainText('First submission spends 1 dusk clover sprig');
  await expect(encounter.getByRole('button',{name:'Tame Answer with SQL',exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:clover'])).toBe(before);
  await submit(page);
  await expect(encounter.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','30');
  await expect(encounter.getByRole('meter',{name:'Patience'})).toHaveAttribute('aria-valuenow','95');
  await tame();await query(page,'SELECT 1');
  await expect(encounter.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','30');
  await expect(encounter.getByRole('meter',{name:'Patience'})).toHaveAttribute('aria-valuenow','75');
  await screenshot(page,info,'taming-after-miss');
  await encounter.getByRole('button',{name:/^Soothe/}).click();
  await expect(encounter.getByRole('meter',{name:'Patience'})).toHaveAttribute('aria-valuenow','100');
  for(let turn=0;turn<3;turn++){
    await tame();
    const sql=await page.evaluate(()=>__bw.Q.task.sql);
    await query(page,sql);
  }
  await expect(encounter.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','100');
  await page.locator('#enc [data-a=qleave]').last().click();
  expect(Object.keys((await state(page)).stable.animals)).toHaveLength(1);
  await home(page);await click(page,'Farm stable');await click(page,'Ride');
  expect(Object.values((await state(page)).stable.animals)[0].rider).toBe('farm-main');
  await screenshot(page,info,'hart-mounted');
  await home(page);await click(page,'Farm stable');await click(page,'Return to stall');
  await home(page);await click(page,'Farm stable');await click(page,'Release');
  await click(page,'Release Marsh hart');
  const f=await state(page);expect(Object.values(f.stable.animals)).toHaveLength(0);expect(f.discoveries.hart).toBe(true);
  expect(errors).toEqual([]);
});

test('farm · the same painted pack pony appears in the pasture, stall and saddle',async({page},info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page), breed='tideglass-grey';
  await boot(page);
  expect(await page.evaluate(()=>Object.hasOwn(ArtData.mobs.at,'s4'))).toBe(false);
  await page.evaluate(()=>{
    const farm=__bw.A.worlds[0].farm;
    farm.stable.capacity=1;
    __bw.S.farmGoods={'crop:oats':1};
    const {world}=Scene.debug(), market=world.ents.find(e=>e.r===4&&e.kind==='farmmarket');
    let pos;
    for(let dy=-14;dy<=14&&!pos;dy++)for(let dx=-14;dx<=14;dx++){
      const x=market.x+dx,y=market.y+dy;
      if([0,1].every(offset=>{
        const i=(y+offset)*world.w+x;
        return !world.solid[i]&&!world.occ.has(i)&&world.t[i]<=3;
      })&&!world.ents.some(e=>Math.hypot(e.x-x,e.y-y)<3)){pos=[x,y];break;}
    }
    if(!pos)throw Error('No accessible pony field');
    farm.sightings.pony={life:Farm.nextId(farm),pos};
    Scene.hop(market.x,market.y);Scene.farmRefresh();
    __bw.save();
  });
  await page.waitForFunction(()=>Scene.debug().world.ents.some(e=>e.kind==='farmwild'&&e.species==='pony'));
  await approach(page,'farmwild',4,'pony');
  await expect(open(page).locator('svg.farm-portrait image')).toHaveAttribute('href','art/mount/herd/'+breed+'.webp');
  await page.evaluate(b=>MountView.preload(false,b).decode(),breed);
  async function expectHorse(ridden){
    await expect.poll(()=>page.evaluate(({ridden,breed})=>{
      const {world,draw,P}=Scene.debug();
      const pony=world.ents.find(e=>e.kind==='farmwild'&&e.species==='pony');
      const vectors=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
      const physical = ridden ? P.d8||0 : ({f:0,dl:1,l:2,ul:3,b:4,ur:5,s:6,dr:7}[pony?.dir] ?? 0);
      const [x,y]=Scene.projectHeading(...vectors[physical]);
      const direction=(Math.round(Math.atan2(-x,y)/(Math.PI/4))+8)%8;
      const rider=P.spr?.idle8?.[direction]?.[0];
      const frame=ridden?rider&&MountView.frame(rider,{direction,breed}):
        pony&&MountView.horse({direction,breed,saddled:false,moving:pony.tx!=null,distance:pony.wd});
      if(!frame||frame.pendingParts)return false;
      const g=document.querySelector('#stage canvas.game').getContext('2d'), original=g.drawImage;
      let matched=false;
      g.drawImage=function(image,...args){if(image===frame)matched=true;return original.call(this,image,...args);};
      try{draw();}finally{g.drawImage=original;}
      return matched;
    },{ridden,breed})).toBe(true);
  }
  await expectHorse(false);
  await startTameQuery(page,'Oat bundle');
  const ponyEncounter=page.locator('#enc');
  const profile=ponyEncounter.locator('.taming-profile.ground');
  await expect(profile).toHaveAttribute('data-contact','fitted');
  const contact=await profile.evaluate(node=>{
    const art=node.closest('.taming-art'), picture=node.getBoundingClientRect(), plate=art.getBoundingClientRect();
    const foot=parseFloat(node.style.getPropertyValue('--tame-contact'));
    const ground=plate.top+plate.height*parseFloat(art.style.getPropertyValue('--tame-y'))/100;
    return {foot,gap:Math.abs(picture.top+picture.height*foot/100-ground)};
  });
  expect(contact.foot).toBeLessThan(90);
  expect(contact.gap).toBeLessThan(1);
  for(let turn=0;turn<3;turn++){
    if(turn)await ponyEncounter.getByRole('button',{name:'Tame Answer with SQL',exact:true}).click();
    await query(page,await page.evaluate(()=>__bw.Q.task.sql));
  }
  await expect(ponyEncounter.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','100');
  await page.locator('#enc [data-a=qleave]').last().click();
  expect(Object.values((await state(page)).stable.animals).map(a=>a.species)).toEqual(['pony']);
  await home(page);await click(page,'Farm stable');
  await expect(open(page).locator('svg.farm-portrait image')).toHaveAttribute('href','art/mount/herd/'+breed+'.webp');
  await open(page).getByRole('button',{name:'Ride',exact:true}).scrollIntoViewIfNeeded();
  await screenshot(page,info,'farm-pony-in-stall');
  await click(page,'Ride');
  await expectHorse(true);
  await screenshot(page,info,'farm-pony-mounted');
  expect(errors).toEqual([]);
});

test('farm · clock pauses in sheets and a lethal harvest survives a failed save and reload',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  await boot(page,{level:44,skills:{harvesting:95}});await home(page);await deposit(page,20);
  const paused=(await state(page)).time;
  await page.waitForTimeout(750);
  expect((await state(page)).time).toBe(paused);
  await menu(page);
  await expect.poll(async()=>(await state(page)).time).toBeGreaterThan(paused);
  await page.evaluate(()=>{
    const farm=__bw.A.worlds[0].farm,home='farm-test-home';
    farm.gold=8;
    const tile={id:Farm.tileId(home,'0,0'),soil:'tilled',crop:null};
    farm.parcels[home]={tiles:{'0,0':tile},furrows:[]};
    tile.soil='tilled';tile.crop={id:'glassbell',life:Farm.nextId(farm),elapsed:48*60000,care:3};
    __bw.S.hp=30;
    __bw.S.deeds=[{blueprint:'1-cottage',uid:'protected-a'},{blueprint:'1-cottage',uid:'protected-b'}];
    __bw.save();
  });
  await home(page);await open(page).getByRole('button',{name:/^Plot 0,0/}).click();
  await expect(page.locator('#enc .farm-risk')).toContainText('30 poison damage');
  await screenshot(page,info,'lethal-harvest-risk');
  await page.evaluate(()=>{
    __bw.Q.farmRoll=0;
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==='brasswake.acct.v10')throw new DOMException('fixture','QuotaExceededError');
      return original.call(this,k,v);
    };
    window.restoreFarmStorage=()=>{Storage.prototype.setItem=original;};
  });
  await query(page,'SELECT -1');
  await expect(page.locator('#toast')).toContainText('could not be written');
  expect((await state(page)).parcels['farm-test-home'].tiles['0,0'].crop.id).toBe('glassbell');
  expect(await page.evaluate(()=>__bw.S.hp)).toBe(30);
  await page.evaluate(()=>window.restoreFarmStorage());
  await query(page,'SELECT -1');
  await expect(page.locator('#enc')).toContainText('Poison overcame you');
  const pending=await page.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.acct.v10')));
  expect(pending.worlds[0].slots[0].deathPending).toBeTruthy();
  expect(pending.worlds[0].slots[0].deeds.map(deed=>deed.uid)).toEqual(['protected-a','protected-b']);
  expect(pending.worlds[0].slots[0].remains?.deeds).toBeUndefined();
  expect(pending.worlds[0].farm.gold).toBe(8);
  expect(pending.worlds[0].farm.parcels['farm-test-home'].tiles['0,0'].crop).toBeNull();
  await page.reload();await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=playslot]').first().click();
  await page.waitForFunction(()=>Scene.pos()&&!Scene.debug().map.pending);
  expect(await page.evaluate(()=>[__bw.S.deathPending,__bw.S.stats.falls,__bw.S.farmGoods||{}])).toEqual([null,1,{}]);
  expect(await page.evaluate(()=>__bw.S.deeds.map(deed=>deed.uid))).toEqual(['protected-a','protected-b']);
  expect((await state(page)).parcels['farm-test-home'].tiles['0,0'].crop).toBeNull();
  if(info.project.name==='phone-chromium'){
    await page.setViewportSize({width:390,height:720});
    await screenshot(page,info,'portrait-390x720');
  }
  expect(errors).toEqual([]);
});

test('farm · spot the hart, retry the paid answer, then resume the exact turn after reload',async({page},info)=>{
  test.setTimeout(155000);
  await boot(page,{skills:{taming:29},supportSkills:{taming:30}});
  const spot=await page.evaluate(()=>{
    const active=__bw.A.worlds[__bw.A.world], f=active.farm||=Farm.create();
    const {world}=Scene.debug(), market=world.ents.find(e=>e.kind==='farmmarket'&&e.r===2);
    const legal=(x,y)=>{
      const i=y*world.w+x;
      return !world.solid[i]&&!world.occ.has(i)&&world.t[i]!==4&&world.reg[i]===2&&
        !world.ents.some(e=>!e.farmEntity&&Math.hypot(e.x-x,e.y-y)<2);
    };
    let pos;
    for(let d=8;d<32&&!pos;d++) for(const [x,y] of [[market.x+d,market.y+4],[market.x-d,market.y+4]]){
      if([0,1,2,3,4].every(step=>legal(x+step,y))){pos=[x,y];break;}
    }
    if(!pos)throw Error('No straight dry approach to the hart');
    const [x,y]=pos;
    __bw.S.farmGoods={'crop:clover':3};
    f.stable.capacity=1;f.sightings.hart={pos,life:Farm.nextId(f),terrain:'bank'};
    Scene.hop(x+3,y);Scene.farmRefresh();__bw.save();
    return {far:[x+3,y],close:[x+1,y]};
  });
  const contact=page.locator('#world-contact'), enc=page.locator('#enc');
  const talk=()=>contact.and(page.getByRole('button',{name:'Marsh hart',exact:true})).click();
  const tame=()=>enc.getByRole('button',{name:'Tame Answer with SQL',exact:true}).click();
  const meter=(name,val)=>expect(enc.getByRole('meter',{name})).toHaveAttribute('aria-valuenow',String(val));
  await talk();
  await expect(open(page)).toContainText('Your Taming is 29.0');
  await expect(open(page).getByRole('button',{name:/^Offer /})).toHaveCount(0);
  await menu(page);
  await page.evaluate(at=>Scene.hop(...at),spot.close);
  await expect(page.locator('#toast')).toContainText('shies away');
  await expect.poll(()=>page.evaluate(()=>!!Scene.ents().find(e=>e.species==='hart')?.tameFlight)).toBe(true);
  expect((await state(page)).sightings.hart.attempt).toBeUndefined();
  await page.locator('#hud [data-a=progression]').click();
  const points=()=>page.evaluate(()=>({
    rank:__bw.S.sk.taming,unspent:CharacterLevels.view(__bw.S).skill.unspent,
  }));
  const previewTaming=async()=>{
    await open(page).locator('[data-a=progressdetail][data-id=taming]').click();
    const before=await points();
    await click(page,'Invest');
    await expect(open(page)).toContainText('Invest 1 in Animal Taming');
    expect(await points()).toEqual(before);
    return before;
  };
  const beforeOtherSpend=await previewTaming();
  // Apply a separate, valid point spend while the first preview is open.
  await page.evaluate(()=>{
    const actor=__bw.S, op={type:'allocate',skills:{smith:1},
      context:{actorId:actor.uid,worldId:__bw.A.world,inventoryRevision:actor.rev}};
    const quote=CharacterLevels.quote(actor,op);
    if(!quote.ok)throw Error('Could not quote the separate point spend: '+quote.code);
    const applied=CharacterLevels.apply(actor,{...op,quoteToken:quote.quoteToken});
    if(!applied.ok)throw Error('Could not apply the separate point spend: '+applied.code);
    Object.assign(actor,applied.delta);
    if(!__bw.save())throw Error('Could not save the separate point spend');
  });
  const afterOtherSpend={rank:29,unspent:beforeOtherSpend.unspent-1};
  expect(await points()).toEqual(afterOtherSpend);
  await click(page,'Confirm');
  await expect(page.locator('#toast')).toContainText('Those points or items are not available.');
  expect(await points()).toEqual(afterOtherSpend);
  await click(page,'Cancel');
  const beforeInvest=await previewTaming();
  // An ordinary save can land after the preview without changing the allocation.
  const backgroundSave=await page.evaluate(()=>{
    const revision=__bw.S.rev, saved=__bw.save();
    return {revision,saved,after:__bw.S.rev};
  });
  expect(backgroundSave).toMatchObject({saved:true,after:backgroundSave.revision+1});
  expect(await points()).toEqual(beforeInvest);
  await click(page,'Confirm');
  await expect(open(page)).toContainText('Animal Taming · 30');
  expect(await points()).toEqual({rank:30,unspent:beforeInvest.unspent-1});
  await open(page).locator('.sheet-x').click();
  await talk();
  await expect(open(page)).toBeHidden();
  await expect(enc.locator('#sql')).toBeVisible();
  await page.locator('#sql').fill('SELECT 1');
  await enc.getByRole('button',{name:/Leave/}).click();
  expect((await state(page)).sightings.hart.attempt).toBeUndefined();
  await talk();await startTameQuery(page,'Dusk clover sprig');
  await expect(page.locator('#toast')).not.toContainText('shies away');
  await screenshot(page,info,'layered-hart-opening');
  if(info.project.use.isMobile){
    await page.setViewportSize({width:390,height:720});
    await expect(enc.getByRole('heading',{name:'Marsh hart'})).toBeVisible();
    await screenshot(page,info,'layered-hart-390x720');
    await page.setViewportSize({width:720,height:320});
    await screenshot(page,info,'layered-hart-720x320');
    await page.setViewportSize({width:844,height:390});
  }
  const answer=await page.evaluate(()=>__bw.Q.task.sql);
  await page.evaluate(()=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='brasswake.acct.v10')throw new Error('fixture rejected this write');
      return original.call(this,key,value);
    };
    window.restoreTamingWrite=()=>{Storage.prototype.setItem=original;};
  });
  await query(page,answer);
  await expect(page.locator('#toast')).toContainText('save could not be written');
  expect((await state(page)).sightings.hart.attempt).toBeUndefined();
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:clover'])).toBe(3);
  await page.evaluate(()=>window.restoreTamingWrite());
  await query(page,answer);await meter('Tamed',30);await meter('Patience',95);
  const committed=(await state(page)).sightings.hart.attempt;
  await tame();
  await expect(page.locator('#toast')).not.toContainText('save could not be written',{timeout:7000});
  const next=await page.evaluate(()=>__bw.Q.task.id);
  await screenshot(page,info,'hart-query-workspace');
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=playslot]').nth(1).click();
  await page.waitForFunction(()=>!!Scene.pos()&&!!Scene.debug().map&&!Scene.debug().map.pending);
  await page.evaluate(at=>{Scene.hop(...at);Scene.farmRefresh();},spot.close);
  await talk();
  await expect(open(page)).toContainText('Another member of your household');
  await expect(open(page).getByRole('button',{name:'Continue tame',exact:true})).toHaveCount(0);
  expect((await state(page)).sightings.hart.attempt).toEqual(committed);
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=playslot]').first().click();
  await page.waitForFunction(()=>!!Scene.pos()&&!!Scene.debug().map&&!Scene.debug().map.pending);
  await page.evaluate(at=>{Scene.hop(...at);Scene.farmRefresh();},spot.close);
  await talk();await click(page,'Continue tame');
  await meter('Tamed',30);await meter('Patience',95);
  expect((await state(page)).sightings.hart.attempt).toEqual(committed);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:clover'])).toBe(2);
  await tame();expect(await page.evaluate(()=>__bw.Q.task.id)).toBe(next);
  await enc.getByRole('button',{name:/Leave/}).click();
  await click(page,'End attempt');
  const ended=(await state(page)).sightings.hart;
  expect(ended.attempt).toBeUndefined();
  expect(ended.retreat).toBeGreaterThan((await state(page)).time);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:clover'])).toBe(2);
  await advance(page,2*60000);await page.evaluate(()=>Scene.farmRefresh());
  await talk();await startTameQuery(page,'Dusk clover sprig');
  for(let turn=0;turn<5;turn++){if(turn)await tame();await query(page,'SELECT 1');}
  await expect(enc.getByRole('heading',{name:'Spooked'})).toBeVisible();
  await meter('Patience',0);
  expect((await state(page)).sightings.hart.attempt).toBeUndefined();
  expect((await state(page)).stable.animals).toEqual({});
});

test('farm · catch the right fish and tame land, perched and swimming companions',async({page},info)=>{
  test.setTimeout(360000);
  await boot(page,{level:44,skills:{fishing:80,taming:95}});
  const enc=page.locator('#enc'), errors=observeErrors(page);
  await page.evaluate(()=>{
    __bw.S.farmGoods={'crop:glassbell':1};
    const farm=__bw.A.worlds[0].farm ||= Farm.create();
    farm.stable.capacity=4;__bw.save();
  });
  await approach(page,'fish',1);
  await prepareFishingRod(page);
  expect(await page.evaluate(()=>ReidLessons.hasEquippedRod(__bw.S))).toBe(true);
  await open(page).getByRole('button',{name:'Close',exact:true}).click();
  const fishingTimings=[];
  const nameFor=suffix=>({'harbor-sprat':'Harbor Sprat','marsh-pike':'Marsh Pike'})[suffix];
  async function fish(suffix,region,habitat,origin,key,quantity){
    const id='fish-'+suffix, stage=page.locator('#stage');
    for(let i=0;i<quantity;i++){
      const pick=await page.waitForFunction(({id,region,habitat,origin})=>{
        const {world,forageInTown}=Scene.debug(), {S,A}=__bw;
        const profile=(x,y)=>BoatRoutes.waterProfile(world,x,y);
        const pier=region===1&&Scene.sites().find(site=>site.id==="f1-pier");
        const [cx,cy]=pier?[pier.x,pier.y]:Geography.fromTownSurvey(region,...origin), water=[];
        const range=BoatRoutes.SHORE_CAST_RANGE;
        const axis=Array.from({length:2*range+1},(_,i)=>i-range);
        const offsets=axis.flatMap(dy=>axis.map(dx=>[dx,dy])).filter(([dx,dy])=>dx*dx+dy*dy<=range*range);
        for(let y=cy-16;y<=cy+16;y++)for(let x=cx-16;x<=cx+16;x++){
          if(!BoatRoutes.castWater(world,x,y)||profile(x,y)?.habitat!==habitat)continue;
          for(const [dx,dy] of offsets){
            const cast=BoatRoutes.fishableWater(world,{x:x+dx,y:y+dy},{x,y});
            if(cast?.region!==region)continue;
            const sx=x+dx, sy=y+dy;
            const unsafe=world.ents.some(e=>e.kind==='mon'&&e.agg&&!e.dead&&Math.hypot(e.x-sx,e.y-sy)<13)||
              world.terr.some(e=>e.agg&&Math.hypot(e.x-sx,e.y-sy)<(e.rad||7)+9);
            if(!unsafe){water.push({...cast,x,y});break;}
          }
        }
        const active=FishingCast.patches(S,A.world,water,profile,Date.now(),A.worlds[A.world]);
        const canPlaceCompetitor=({stance:[x,y]})=>{
          const cell=y*world.w+x;
          return !forageInTown(x,y)&&world.forageReach[cell]&&[0,1,5].includes(world.t[cell])&&
            !world.forageParcels.has(cell)&&!world.doorApproaches.has(cell)&&!world.occ.has(cell)&&
            !Object.values(A.worlds[A.world].farm?.patches||{}).some(({pos})=>pos[0]===x&&pos[1]===y);
        };
        const cast=active.sort((a,b)=>b.patchExpires-a.patchExpires).find(row=>
          row.patchExpires>Date.now()+8000&&(region!==2||canPlaceCompetitor(row)));
        if(!cast)return false;
        const {patchId,stance,x,y}=cast;
        const spec={profile:cast,access:'shore',skill:S.sk.fishing,tackle:'plain',time:0.25};
        for(let n=0;n<1024;n++)if(FishingCatalog.candidate(spec,{species:n/1024,legendary:.99})?.id===id)
          return {x,y,stance,patchId,draw:n/1024};
        return false;
      },{id,region,habitat,origin},{timeout:40000,polling:150});
      const target=await pick.jsonValue();
      await pick.dispose();
      const competingPlant=region===2;
      await page.evaluate(({stance,competingPlant})=>{
        Scene.hop(...stance);
        if(competingPlant){
          const farm=__bw.A.worlds[__bw.A.world].farm;
          // The generic interaction can select this plant while the water remains castable.
          farm.patches['ecology:b:fungus:0']={id:'fungus-scarlet-elfcup',pos:stance,life:Farm.nextId(farm)};
          Scene.farmRefresh();
        }
      },{stance:target.stance,competingPlant});
      await page.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.debug().map.pending);
      if(competingPlant)await expect(page.locator('#world-contact')).toHaveAccessibleName('Scarlet Elfcup');
      await expect.poll(()=>page.evaluate(({x,y,patchId})=>Scene.fishingTargets().some(water=>
        water.x===x&&water.y===y&&water.patchId===patchId),target)).toBe(true);
      const castPoint=()=>page.evaluate(({x,y})=>{
        const box=document.querySelector('#stage').getBoundingClientRect();
        for(const [dx,dy] of [[.5,.5],[.25,.5],[.75,.5],[.5,.25],[.5,.75]]){
          const [left,top]=Scene.projectGround(x+dx,y+dy,0);
          const point={x:box.left+left,y:box.top+top};
          if(document.elementFromPoint(point.x,point.y)?.matches('#stage canvas'))return point;
        }
        throw Error('No visible water input inside fishing tile '+x+','+y);
      },target);
      const inspectionPoint=await castPoint();
      await expect(stage.getByRole('button',{name:/^(SQL fishing|Inspect water|Next spot)$/})).toHaveCount(0);
      await page.mouse.move(inspectionPoint.x,inspectionPoint.y);
      await page.mouse.down();
      await expect(open(page)).toContainText(nameFor(suffix));
      await page.mouse.up();
      expect(await page.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world))).toBeNull();
      const journalBefore=await page.evaluate(id=>FieldJournal.page(__bw.S,'fishing',id),id);
      expect(journalBefore.total).toBe(i);
      await expect(open(page).getByRole('button',{name:'Cast here',exact:true})).toHaveCount(0);
      await open(page).getByRole('button',{name:'Close',exact:true}).click();
      await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
      await expect.poll(()=>page.evaluate(({x,y})=>Scene.fishingPatchAt(x,y)?.patchId,target)).toBe(target.patchId);
      const point=await castPoint();
      await page.evaluate(({draw})=>{
        // Seed only the next real reservation inside its native lock. Keep the
        // interaction, timing, query and market transitions under production rules.
        const request=navigator.locks.request.bind(navigator.locks);
        navigator.locks.request=(name,callback)=>{
          if(name!=='brasswake.timed-fishing-save')return request(name,callback);
          delete navigator.locks.request;
          return request(name,lock=>{
            const random=Math.random, draws=[draw,.99,.99,.001,.001,.99,.5,.5,.5,.001];
            Math.random=()=>draws.length?draws.shift():random();
            try{return callback(lock);}finally{Math.random=random;}
          });
        };
      },target);
      if(info.project.use.hasTouch)await page.touchscreen.tap(point.x,point.y);
      else await page.mouse.click(point.x,point.y);
      await expect.poll(()=>page.evaluate(()=>{
        const cast=FishingCast.get(__bw.S,__bw.A.world);
        return cast&&{id:cast.candidate.id,patchId:cast.patch.id,...cast.target};
      })).toEqual({id,patchId:target.patchId,x:target.x,y:target.y});
      const hook=page.getByRole('button',{name:'Set Hook',exact:true});
      await expect(hook).toBeHidden();
      await expect(hook).toBeEnabled({timeout:9000});
      await page.waitForFunction(()=>{
        const pointer=document.querySelector('.fishing-cast-pointer');
        return Number.parseFloat(pointer?.style.left)>=43;
      },null,{timeout:2500});
      if(info.project.use.hasTouch)await hook.tap();
      else await hook.click();
      await expect(enc.getByRole('heading',{name:'Land '+nameFor(suffix)})).toBeVisible();
      const {id:castId,task,readyAt,startedAt,activatedAt,hookedAt,elapsed}=await page.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world));
      const before=await page.evaluate(key=>__bw.S.food[key]||0,key);
      expect(before).toBe(i);
      await enc.locator('#sql').fill(task.sql);
      await enc.locator('#kb [data-fn=run]').click();
      await expect.poll(()=>page.evaluate(()=>{
        const {id,status}=__bw.S.fishingCast.last||{};
        return {id,status};
      })).toEqual({id:castId,status:'landed'});
      const journalAfter=await page.evaluate(id=>FieldJournal.page(__bw.S,'fishing',id),id);
      expect(journalAfter).toMatchObject({status:'confirmed',total:i+1});
      expect(journalAfter.cells.reduce((sum,cell)=>sum+cell.count,0)).toBe(i+1);
      const {endedAt,grade,chance}=await page.evaluate(()=>__bw.S.fishingCast.last);
      expect(endedAt).toBeGreaterThanOrEqual(hookedAt);
      const catchArt=page.locator('.fishing-cast-panel.landed .fishing-cast-catch');
      await expect(catchArt).toHaveAttribute('src','art/fishing/'+suffix+'.png');
      expect(await catchArt.evaluate(async image=>{
        await image.decode();
        return [image.naturalWidth,image.naturalHeight];
      })).toEqual([256,160]);
      if(i===0)await screenshot(page,info,'catch-art-'+suffix);
      fishingTimings.push({id,castId,region,habitat,coordinates:[target.x,target.y],castWaitMs:readyAt-startedAt,
        actualBiteMs:activatedAt-startedAt,hookElapsedMs:elapsed,preparedSqlMs:endedAt-hookedAt,grade,chance});
      await info.attach('native-fishing-'+suffix+'-'+(i+1)+'.json',{
        contentType:'application/json',body:JSON.stringify(fishingTimings.at(-1))
      });
      expect(grade).toBe('correct');
      expect(await page.evaluate(key=>__bw.S.food[key]||0,key)).toBe(before);

      await page.locator('#nav').getByRole('button',{name:'Bag',exact:true}).click();
      await page.locator('[data-a=reidrod]').click();
      await click(page,'Tackle and catch records');
      await click(page,'Catch');
      await open(page).locator('li').filter({hasText:nameFor(suffix)}).getByRole('button',{name:'Pack provision',exact:true}).click();
      await expect.poll(()=>page.evaluate(key=>__bw.S.food[key]||0,key)).toBe(i+1);
      expect(await page.evaluate(id=>FishingRecords.stock(__bw.S,__bw.A.world).some(row=>row.id===id),id)).toBe(false);
      await open(page).getByRole('button',{name:'Close',exact:true}).click();
      const closeBag=page.locator('#view .pclose');
      if(await closeBag.isVisible())await closeBag.click();
    }
  }
  await fish('harbor-sprat',1,'salt-harbor',[292,915],'fish',2);
  await fish('marsh-pike',2,'freshwater-pocket',[686,1062],'marshpike',1);
  await info.attach('native-fishing-and-sql-timings.json',{
    contentType:'application/json',body:JSON.stringify(fishingTimings,null,2)
  });
  for(const [id,label,food] of [
    ['a11','Dock Cat','Fish'],['a10','Pelican','Fish'],['a14','River Otter','Marsh pike'],['glasshorn','Glasshorn','Glassbell flower'],
  ]){
    await page.evaluate(id=>{
      const a=Farm.animals[id], f=__bw.A.worlds[0].farm;
      const {world}=Scene.debug(), market=world.ents.find(e=>e.kind==='farmmarket'&&e.r===a.region);
      const offsets=[[1,0],[-1,0],[0,1],[0,-1]], water=a.pose==='water';
      const safe=(x,y)=>{
        const i=y*world.w+x;
        return world.reg[i]===a.region&&!world.solid[i]&&world.t[i]!==4&&!world.occ.has(i)&&
          !world.ents.some(e=>!e.farmEntity&&Math.hypot(e.x-x,e.y-y)<2);
      };
      let chosen;
      for(let d=5;d<65&&!chosen;d++)for(let j=-d;j<=d&&!chosen;j++)for(const [x,y] of [[market.x+j,market.y+d],[market.x+j,market.y-d],[market.x+d,market.y+j],[market.x-d,market.y+j]]){
        if(!safe(x,y))continue;
        const next=offsets.map(([dx,dy])=>[x+dx,y+dy]).find(([u,v])=>water?world.t[v*world.w+u]===4:safe(u,v));
        if(next){chosen={at:[x,y],pos:next};break;}
      }
      if(!chosen)throw Error('No legal test approach for '+a.name);
      delete f.sightings[id];
      const old=world.ents.find(e=>e.kind==='farmwild'&&e.species===id);
      if(old)world.ents.splice(world.ents.indexOf(old),1);
      f.sightings[id]={pos:chosen.pos,life:Farm.nextId(f),terrain:water?'shallows':a.habitats[0],water};
      Scene.hop(...chosen.at);Scene.farmRefresh();__bw.save();
    },id);
    const contact=page.locator('#world-contact');
    await expect(contact).toHaveAccessibleName(label);await contact.click();
    await startTameQuery(page,food);
    const art=enc.locator('.taming-art');
    await expect(art.locator('.taming-plate')).toBeVisible();
    await expect(art.locator('.taming-profile img')).toBeVisible();
    await expect.poll(()=>art.locator('.taming-profile img').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
    await screenshot(page,info,'companion-'+id);
    const count=await page.evaluate(id=>Farm.foodCount(__bw.S,Farm.foodKey(Farm.animals[id])),id);
    const tame=enc.getByRole('button',{name:'Tame Answer with SQL',exact:true});
    if(id==='glasshorn'){
      await query(page,'SELECT 1');
      await expect(enc.getByRole('meter',{name:'Patience'})).toHaveAttribute('aria-valuenow','76');
      await expect(enc.getByRole('button',{name:/^Soothe .*0 left in bag/})).toBeDisabled();
      await screenshot(page,info,'glasshorn-last-flower');
    }else await query(page,await page.evaluate(()=>__bw.Q.task.sql));
    for(let round=0;round<5&&await tame.isVisible();round++){
      await tame.click();
      await query(page,await page.evaluate(()=>__bw.Q.task.sql));
    }
    await expect(enc.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','100');
    expect(await page.evaluate(id=>Farm.foodCount(__bw.S,Farm.foodKey(Farm.animals[id])),id)).toBe(count-1);
    await enc.getByRole('button',{name:'Continue',exact:true}).click();
  }
  await home(page);await click(page,'Farm stable');
  await expect(open(page)).toContainText('4 / 4 stalls in use');
  await expect(open(page).getByRole('button',{name:'Ride',exact:true})).toHaveCount(1);
  await expect(open(page).locator('li').filter({hasText:'Glasshorn'}).getByRole('button',{name:'Ride',exact:true})).toBeVisible();
  const otter=open(page).locator('li').filter({hasText:'River Otter'});
  await otter.getByRole('button',{name:'Name',exact:true}).click();
  await open(page).getByRole('textbox',{name:'Name'}).fill('Pippin');await click(page,'Save name');
  await open(page).locator('li').filter({hasText:'Pippin'}).getByRole('button',{name:'Release',exact:true}).click();
  await click(page,'Release Pippin');
  await expect(open(page)).toContainText('3 / 4 stalls in use');
  expect((await state(page)).discoveries.a14).toBe(true);
  expect(errors).toEqual([]);
});

test('farm · paid legacy plots and mixed stable capacity survive offline and online reload',async({page,context},info)=>{
  test.skip(info.project.name!=='desktop-chromium','The cold-cache offline package has its own cross-profile gate.');
  test.setTimeout(260000);
  await boot(page,{download:true});
  const {saved,...expected}=await page.evaluate(()=>{
    const w=__bw.A.worlds[__bw.A.world],h=w.homes.find(h=>h.id==='farm-test-home'),f=w.farm||=Farm.create();
    const b=Estates.plan('1-cottage'),{world}=Scene.debug(),[cx,cy]=Scene.towns()[1];
    const sites=[[375,977],[415,932],[309,890]];
    for(let d=24;d<96;d+=3)sites.push([cx-d,cy+d],[cx+d,cy-d]);
    const site=sites.find(([x,y])=>!Scene.estateFits({kind:'house',blueprint:b,x,y}).why);
    if(!site)throw Error('Missing an open farm-aware legacy cottage site');
    const [x,y]=site,q=Scene.estateFits({kind:'house',blueprint:b,x,y}),[a,c]=Estates.xy(q.entrance);
    const old={id:'offline-paid-home',blueprint:b.id,layout:2,householdLayout:1,x,y,w:b.w,h:b.h,
      r:Scene.estateRegion(x,y),chest:[{id:'heirloom'}],
      land:Estates.rect(x-1,y-1,b.w+3,b.h+4),gate:{from:Estates.cell(a,c+2),to:Estates.cell(a,c+3),side:2},
      cleared:Object.fromEntries(q.objects.map(o=>[o.id,o]))};
    h.stalls={'stall-1':{id:'stall-1',x:h.x+7,y:h.y+4},'stall-2':{id:'stall-2',x:h.x+10,y:h.y+4}};
    w.homes.push(old);
    f.gold=161;f.serial=25;f.stable.capacity=1;
    Farm.recordStall(f,'stall-1',h.id);Farm.recordStall(f,'stall-2',h.id);
    f.stable.animals.pony={species:'pony',name:'Moss',cargo:{'crop:oats':2},rider:null,stall:'stall-1'};
    f.sightings.hart={life:21,pos:[h.x+12,h.y+10],epoch:1,attempt:{
      v:1,owner:__bw.S.uid,step:1,rev:1,tamed:34,patience:86,plate:null,stall:'stall-2',
    }};
    const id=Farm.tileId(h.id,'0,0'),other=Farm.tileId(old.id,'6,6');
    f.parcels[h.id]={tiles:{'0,0':{id,soil:'clear',crop:null}},furrows:[]};
    f.parcels[old.id]={tiles:{'6,6':{id:other,soil:'tilled',crop:{id:'oats',life:23,elapsed:0,care:0}}},furrows:[]};
    f.workers.old={paid:720000,tiles:[id]};
    __bw.S.deeds=[{blueprint:b.id},{blueprint:b.id}];
    Scene.restoreHomes(w.homes);
    const saved=__bw.save();
    return {saved,land:old.land,gate:old.gate,plot:id,crop:other};
  });
  expect(saved,'The legacy account must be written before the browser goes offline').toBe(true);
  const reopen=async offline=>{
    await context.setOffline(offline);
    await page.close();
    // A new document must restore the real device save without boot's seed script.
    page=await context.newPage();
    const response=await page.goto('/Brasswake/',{waitUntil:'domcontentloaded'});
    if(offline)expect(response?.fromServiceWorker(),'Offline navigation uses the downloaded release').toBe(true);
    await expect(page.locator('#artload')).toBeHidden({timeout:55000});
    const slot=page.locator('[data-a=playslot]').first();
    await expect(slot).toContainText('Ada');
    await slot.click();
    await expect(page.locator('#title')).toBeHidden({timeout:45000});
    await expect(page.locator('#hud')).toContainText('Ada');
    // The arrival banner uses capped simulation ticks. The farm can be used
    // as soon as the character and regional map are ready.
    await expect.poll(()=>page.evaluate(()=>{
      const {map,world}=Scene.debug();
      return __bw.S.uid==='farm-main'&&!!Scene.pos()&&!!map&&map===world&&!map.pending;
    }),{timeout:45000,message:'The saved character enters the playable surface'}).toBe(true);
  };
  const inspect=()=>page.evaluate(()=>{
    const w=__bw.A.worlds[__bw.A.world],h=w.homes.find(h=>h.id==='offline-paid-home'),f=w.farm;
    return {land:h.land,gate:h.gate,plot:f.parcels['farm-test-home'].tiles['0,0'].id,
      crop:f.parcels[h.id].tiles['6,6'].id,gold:f.gold,spaces:f.stable.capacity,
      physical:Object.keys(f.stable.stalls).length,reservation:f.sightings.hart?.attempt?.stall,
      cargo:f.stable.animals.pony.cargo['crop:oats'],deeds:new Set(__bw.S.deeds.map(d=>d.uid)).size,
      item:h.chest[0].id,fences:!!Scene.debug().world.estates.fences};
  });
  await reopen(true);
  expect(await inspect()).toEqual({...expected,gold:161,spaces:3,physical:2,reservation:'stall-2',
    cargo:2,deeds:2,item:'heirloom',fences:false});
  await home(page);
  await open(page).getByRole('button',{name:/^Plot 0,0/}).click();
  await click(page,'Till');
  const tilled=await state(page);
  expect(tilled.gold).toBe(161);
  expect(tilled.parcels['farm-test-home'].tiles['0,0'].soil).toBe('tilled');
  await screenshot(page,info,'offline-grandfathered-till');
  await reopen(false);
  expect((await state(page)).parcels['farm-test-home'].tiles['0,0'].soil).toBe('tilled');
  expect(await inspect()).toMatchObject({...expected,gold:161,spaces:3,reservation:'stall-2',deeds:2});
  const conflict=await page.evaluate(()=>{
    const [legacy,other]=__bw.S.homes;
    return Scene.estateFits({kind:'plot',home:other,x:legacy.x+legacy.w+2,y:legacy.y+legacy.h+2}).why;
  });
  expect(conflict).toBe('occupied');
});
