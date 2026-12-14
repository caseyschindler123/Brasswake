const {test,expect}=require('@playwright/test');
const Farm=require('../../src/farm');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const {observeErrors,screenshot}=require('./flow');
const {query,speech}=require('./first-day-helper');
const {findShoreFish,fishingPoint,hookNativeFish}=require('./fishing-fixture');
const {waitForSavedCharacter}=require('./intro-helper');
const {installEstateSiteFixture}=require('./estate-site-fixture');

const open=page=>page.locator('#sheet');
const click=(page,name)=>open(page).getByRole('button',{name,exact:true}).click();
const state=page=>page.evaluate(()=>structuredClone(__bw.A.worlds[__bw.A.world].farm));
const menu=page=>open(page).locator('.sheet-x').click();
async function startTameQuery(page,food){
  const encounter=page.locator('#enc'), editor=encounter.locator('#sql');
  const offer=open(page).getByRole('button',{name:'Offer '+food,exact:true});
  if(await offer.isVisible())await offer.click();
  if(!await editor.isVisible())
    await encounter.getByRole('button',{name:'Tame Answer with SQL',exact:true}).click();
  await expect(editor).toBeVisible();
}
async function boot(page,{download=false,level=1,skills,supportSkills,farm,farmGoods}={}){
  const a=fixtureAccount(), w=a.worlds[0];
  w.cur=w.main=0;
  if(farm)w.farm=farm;
  const farmer={path:'crafter',look:6,hp:50,seen:{hero:1,shop:1,bag:1}};
  w.slots[0]=fixtureCharacter({...farmer,uid:'farm-main',name:'Ada',gold:700},{level,skills});
  if(farmGoods)w.slots[0].farmGoods=farmGoods;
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
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>!!Scene.pos()&&!Scene.debug().map.pending)).toBe(true);
  await page.evaluate(()=>{
    const [townX,townY]=Scene.towns()[1],{world}=Scene.debug();
    let at;
    // Check the whole nearby perimeter, since clear ground varies with live occupancy.
    for(let distance=16;distance<65&&!at;distance++){
      for(let dy=-distance;dy<=distance&&!at;dy++){
        const step=Math.abs(dy)===distance?1:2*distance;
        for(let dx=-distance;dx<=distance;dx+=step){
          const x=townX+dx,y=townY+dy;
          if(Scene.estateRegion(x,y)!==1||!world.forageReach[(y+2)*world.w+x+1])continue;
          if(world.terr.some(p=>Math.hypot(p.x-x,p.y-y)<(p.rad||6)+6))continue;
          const h={id:'farm-test-home',x,y,w:3,h:2};
          if(Scene.estateFits({kind:'plot',home:h,x:x+5,y:y+4}).why)continue;
          const stall=Scene.estateFits({kind:'stall',home:h,x:x+7,y:y+4});
          if(stall.why||stall.objects.length||Scene.homeFits(x,y,3,2))continue;
          at=[x,y];break;
        }
      }
    }
    if(!at)throw Error('Missing accessible home site');
    const h={id:'farm-test-home',x:at[0],y:at[1],w:3,h:2,r:1,shape:0,mat:2,chest:[],garden:1,name:'Farm Cottage'};
    __bw.S.homes.push(h);Scene.addHome(h);__bw.save();
  });
}
async function approach(page,kind,region,species,touch=false,{activate=true,farmKey,atThreshold=false}={}){
  const dest=await page.evaluate(({kind,region,species,farmKey,atThreshold})=>{
    const {world}=Scene.debug(), e=world.ents.find(e=>e.kind===kind&&(!region||e.r===region)&&
      (!species||e.species===species||e.crop===species)&&(!farmKey||e.farmKey===farmKey));
    if(!e)throw Error('Missing '+kind+' '+region+' '+species);
    const offsets=[[0,1],[1,0],[0,-1],[-1,0]];
    // Start on the walkable plant tile so nearby wildlife cannot outrank it for contact.
    if(kind==='farmplant')offsets.unshift([0,0]);
    else offsets.push([0,0]);
    const candidates=(atThreshold?[[0,0]]:offsets).map(([dx,dy])=>[e.x+dx,e.y+dy]).filter(([x,y])=>{
      const i=y*world.w+x;return !world.solid[i]&&!world.occ.has(i)&&world.t[i]!==4;
    });
    const to=candidates.find(([x,y])=>{
      // A dry neighbor can still be across a wall or shoreline.
      Scene.hop(x,y);
      return !(atThreshold||['farmmarket','farmplant'].includes(kind))||Scene.farmReach(e);
    });
    if(!to)throw Error('No approach to '+kind);
    return {at:[e.x,e.y],name:e.name};
  },{kind,region,species,farmKey,atThreshold});
  await page.waitForFunction(()=>!Scene.debug().map.pending);
  // Address the real visible contact when several fixtures share a market square.
  const contact=page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName(dest.name);
  if(!activate)return contact;
  if(touch)await contact.tap();
  else await contact.click();
}
async function home(page,options){
  await approach(page,'myhome',1,undefined,false,options);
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
  const placement=await page.evaluate(kind=>{
    const ghost=Scene.ghostNow(),{home}=ghost;
    const plotX=home.blueprint?home.x:home.x+home.w+2;
    const plotY=home.blueprint?home.y:home.y+home.h+2;
    const startX=plotX+(kind==='stall'?2:0);
    for(let y=plotY;y<plotY+6;y++)for(let x=startX;x<startX+6;x++){
      if(Scene.estateRegion(x,y)!==home.r)continue;
      const next={...ghost,x,y};
      const quote=Scene.estateFits(next);
      if(quote.why||quote.objects.length)continue;
      Scene.ghost(next);
      __bw.HOST.ghostMoved();
      return {at:[x,y],tile:Estates.cell(x-plotX,y-plotY)};
    }
    throw Error('No clear '+kind+' site beside Farm Cottage');
  },kind);
  return {...placement,button:page.locator('#placebar [data-a=placego]')};
}

async function equipTestHoe(page){
  await page.evaluate(()=>{
    const hoe=FarmField.tools.hoe;
    __bw.S.inv.push({...hoe});
    __bw.S.eq.weapon=hoe.id;
    __bw.render();
  });
}

async function grow(page,tile,seed='Oats',minutes=12){
  const plot=open(page).getByRole('button',{name:new RegExp('^Plot '+tile+' ·')});
  await home(page);
  await plot.click();
  if(await open(page).getByRole('button',{name:'Clear plot',exact:true}).isVisible())await click(page,'Clear plot');
  if(await open(page).getByRole('button',{name:'Till',exact:true}).isVisible())await click(page,'Till');
  await click(page,'Select '+seed+' seed · 1 gold per plot');
  await page.evaluate(tile=>{
    const target=Scene.find(e=>e.kind==='farmplot'&&e.homeId==='farm-test-home'&&e.cell===tile);
    if(!target)throw Error('Missing tilled plot '+tile);
    Scene.hop(target.x,target.y);
  },tile);
  const target=page.locator('#world-contact');
  await expect(target).toBeVisible();
  await target.click();
  await expect.poll(async()=>(await state(page)).parcels['farm-test-home'].tiles[tile].crop?.id).toBeTruthy();
  await home(page);
  await plot.click();
  await click(page,'Water');await menu(page);
  await advance(page,minutes*30000);
  await home(page);await plot.click();
  await click(page,'Weed');if(minutes===18)await click(page,'Water');
  await menu(page);await advance(page,minutes*30000);
  await home(page);await plot.click();await submit(page);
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
  await open(page).locator('.sheet-x').tap();
  await expect(open(page)).toBeHidden();
});

test('farm · fund an owned house, harvest oats, hire a hand and collect a priced sale',async({page},info)=>{
  test.setTimeout(process.env.BW_FARM_REALTIME==='1'?20*60000:150000);
  const errors=observeErrors(page);
  await boot(page);
  await equipTestHoe(page);
  expect(await page.evaluate(()=>Scene.debug().world.ents.filter(e=>e.kind==='farmmarket').map(e=>e.r).sort())).toEqual([1,2,3,4,5,6,7,8]);
  await home(page);await deposit(page,99);
  await click(page,'Till ground · 100 gold');
  const unpaid=await pickInstallation(page,'plot');
  await expect(unpaid.button).toBeDisabled();
  await expect(page.locator('#placebar')).toContainText('short 1 gold');
  await screenshot(page,info,'new-square-quote');
  await page.locator('#placebar [data-a=placecancel]').click();
  expect(await state(page)).toMatchObject({gold:99,parcels:{}});
  await home(page);await deposit(page,1);await click(page,'Till ground · 100 gold');
  // Hold the scene still during the confirmation checks so a roaming actor
  // cannot change occupancy between the quote and the storage fault.
  await page.evaluate(()=>Scene.pause());
  let tile;
  try {
    const placement=await pickInstallation(page,'plot');
    const {button:install,at}=placement;
    tile=placement.tile;
    await expect(install).toBeEnabled();
    const blocker=await page.evaluate(([x,y])=>{
      const {world}=Scene.debug();
      const distance=e=>Math.abs(e.x-x)+Math.abs(e.y-y);
      const actor=world.ents.filter(e=>e.r===1&&e.wander&&!e.dead&&!e.hidden&&
        world.occ.get(e.y*world.w+e.x)===e).sort((a,b)=>distance(a)-distance(b))[0];
      if(!actor)throw Error('Missing a roaming actor to block the farm plot');
      const from=[actor.x,actor.y];
      Scene.hallMove(actor,x,y);
      return {from,name:actor.name};
    },at);
    await install.click();
    await expect(page.locator('#placebar')).toContainText('This space is already in use.');
    await expect(install).toBeDisabled();
    expect(await state(page)).toMatchObject({gold:100,parcels:{}});
    await page.evaluate(({at:[x,y],from,name})=>{
      const {world}=Scene.debug(),actor=world.occ.get(y*world.w+x);
      if(actor?.name!==name)throw Error('Farm plot blocker moved before it could be restored');
      Scene.hallMove(actor,...from);
      Scene.ghost(Scene.ghostNow());
      __bw.HOST.ghostMoved();
    },{at,...blocker});
    await expect(install).toBeEnabled();
    await page.evaluate(tile=>{
      const original=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key==='brasswake.acct.v10'){
          const account=JSON.parse(value);
          if(account.worlds[account.world].farm?.parcels['farm-test-home']?.tiles[tile]){
            Storage.prototype.setItem=original;
            throw new DOMException('Fixture could not write till','QuotaExceededError');
          }
        }
        return original.call(this,key,value);
      };
    },tile);
    await install.click();
    await expect(page.locator('#toast')).toContainText('could not be written');
    expect(await state(page)).toMatchObject({gold:100,parcels:{}});
    await install.click();
    expect((await state(page)).gold).toBe(0);
  }finally{
    await page.evaluate(()=>Scene.resume());
  }
  await page.evaluate(()=>__bw.ACT.placego());
  expect((await state(page)).gold).toBe(0);
  await home(page);await deposit(page,8);await menu(page);
  await approach(page,'farmmarket',1);await click(page,'Buy oat seed · 3 gold');await menu(page);
  await grow(page,tile);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:oats'])).toBe(3);
  await home(page);await deposit(page,40);await click(page,'Farmhands');await click(page,'Hire · 12 gold');await click(page,'Assign '+tile);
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
  await expect(open(page).getByRole('button',{name:/Fishing Waters.*100 gold/})).toBeVisible();
  await screenshot(page,info,'tallyport-field-bookseller');
});

test('bag · carried field goods appear once and update after use',async({page},info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  const farm=Farm.create();
  farm.books.plants=true;
  farm.gold=6;
  await boot(page,{farm,farmGoods:{'seed:oats':12,'crop:oats':2,'specimen:fish-three-spined-stickleback':1,
    'crop:carrot':0,'specimen:obsolete':3}});
  const weapon=await page.evaluate(()=>{
    const c={actor:__bw.S,worldId:__bw.A.world,kitId:'field',inventory:ProfessionInventory};
    if(!FieldKits.grant(c,FarmField.tools.hoe))throw Error('Could not prepare the Field Satchel');
    FieldJournal.record(__bw.S,{kind:'report',book:'plants',id:'fungus.wavy-cap',source:'specialist:8',region:8});
    const item=__bw.makeItem('common',1,'weapon','swords',{source:'starter'});
    __bw.S.inv.push(item);
    __bw.save();
    return item.id;
  });
  const bag=page.locator('#view');
  const items=bag.getByRole('region',{name:'Other items'});
  const fieldGoods=items.locator('button.cell[data-a=farmgood]');
  const seeds=items.locator('button.cell[data-a=farmgood][data-k="seed:oats"]');
  const oat=items.locator('button.cell[data-a=farmgood][data-k="crop:oats"]');
  const press=control=>info.project.use.isMobile?control.tap():control.click();
  const openBag=()=>page.getByRole('button',{name:'Bag',exact:true}).click();
  const closeBag=()=>bag.getByRole('button',{name:'Close',exact:true}).click();
  const seedDetails=async(orientation)=>{
    await press(seeds);
    await expect(open(page).getByRole('heading',{name:'Oat Seeds'})).toBeVisible();
    await expect(open(page)).toContainText('12 in bag');
    await expect(open(page).locator('[data-item-weight]')).toContainText('total');
    await screenshot(page,info,'oat-seed-details-'+orientation);
    await menu(page);
  };
  await openBag();
  const gearCapacity=bag.locator('.bag-heading .cap2');
  await expect(gearCapacity).toHaveText('1 of 60 gear slots');
  await expect(bag.getByRole('button',{name:'Farm goods',exact:true})).toHaveCount(0);
  await expect(bag.getByRole('button',{name:'Dock Cat · free',exact:true})).toHaveCount(0);
  await expect(bag.locator(`button.cell[data-a=item][data-id="${weapon}"]`)).toBeVisible();
  await expect(fieldGoods).toHaveCount(3);
  await expect(seeds).toHaveAccessibleName('Oat Seeds, 12');
  await expect(items.getByRole('button',{name:'Three-spined Stickleback, 1'})).toBeVisible();
  await expect(oat).toHaveAccessibleName('Oat bundle, 2');
  await items.scrollIntoViewIfNeeded();
  await screenshot(page,info,'bag-field-goods');
  await seedDetails(info.project.use.isMobile?'landscape':'desktop');
  if(info.project.use.isMobile){
    await page.setViewportSize({width:390,height:720});
    await items.scrollIntoViewIfNeeded();
    expect(await items.evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(390);
    await screenshot(page,info,'bag-field-goods-390x720');
    await seedDetails('portrait');
  }
  await expect(bag.getByRole('button',{name:'Field Guide to Creatures',exact:true})).toHaveCount(0);
  await expect(items.getByRole('button',{name:'Herbalist’s Atlas',exact:true})).toHaveCount(0);
  const satchel=bag.locator('[data-a=professionkit][data-k=field]');
  await press(satchel);
  await press(bag.getByRole('button',{name:/Herbalist’s Atlas/}));
  await expect(open(page).getByRole('heading',{name:'Herbalist’s Atlas'})).toBeVisible();
  const plant = open(page).getByRole('button',{name:'Wavy Cap',exact:true});
  await expect(plant).toBeVisible();
  await press(plant);
  const guideHeader = open(page).locator('.menu-frame-header');
  const back = guideHeader.getByRole('button',{name:'Back',exact:true});
  await expect(open(page).locator('.sheet-x')).toBeVisible();
  const backBox=await back.boundingBox(), titleBox=await guideHeader.getByRole('heading',{name:'Wavy Cap'}).boundingBox();
  expect(backBox.height).toBeGreaterThanOrEqual(44);
  expect(backBox.x+backBox.width).toBeLessThan(titleBox.x);
  expect(titleBox.y).toBeGreaterThanOrEqual(backBox.y);
  expect(titleBox.y+titleBox.height).toBeLessThanOrEqual(backBox.y+backBox.height);
  await press(back);
  await expect(plant).toBeFocused();
  await menu(page);
  await press(bag.getByRole('button',{name:'Back',exact:true}));
  await expect(satchel).toBeFocused();
  await closeBag();
  await approach(page,'farmmarket',1);
  await click(page,'Buy oat seed · 3 gold');
  await expect.poll(async()=>(await state(page)).gold).toBe(3);
  await menu(page);
  await openBag();
  await expect(seeds).toHaveCount(1);
  await expect(seeds).toHaveAccessibleName('Oat Seeds, 13');
  await expect(gearCapacity).toHaveText('1 of 60 gear slots');
  await press(items.getByRole('button',{name:'Three-spined Stickleback, 1'}));
  await click(page,'Set bait');
  expect(await page.evaluate(()=>__bw.S.ecologyBait)).toBe('fish-three-spined-stickleback');
  await menu(page);
  await press(oat);
  await click(page,'Eat');
  await expect(open(page)).toContainText('1 in bag');
  await expect(oat).toHaveAccessibleName('Oat bundle, 1');
  await click(page,'Eat');
  await expect(open(page)).toBeHidden();
  await expect(oat).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=playslot]').first().click();
  await waitForSavedCharacter(page);
  await openBag();
  await expect(fieldGoods).toHaveCount(2);
  await expect(seeds).toHaveAccessibleName('Oat Seeds, 13');
  expect(await page.evaluate(()=>__bw.S.farmGoods)).toEqual({
    'seed:oats':13,'specimen:fish-three-spined-stickleback':1,
  });
  expect(errors).toEqual([]);
});

test('field guides · free cat report becomes a personal sighting',async({page},info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  const farm=Farm.create();
  // A roaming Dock Cat can confirm this page before the bookseller or the fixed quay encounter.
  farm.draws.a11={next:Farm.day,misses:0};
  await boot(page,{farm});
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  const bag=page.locator('#view');
  await expect(bag.getByRole('button',{name:'Dock Cat · free',exact:true})).toHaveCount(0);
  await expect(bag.locator('[data-a=farmgood]')).toHaveCount(0);
  await bag.getByRole('button',{name:'Close',exact:true}).click();
  await approach(page,'farmmarket',1);
  await click(page,'Bookseller');
  await click(page,'Ask for a field report');
  await click(page,'Record Dock Cat');
  const cat=()=>page.evaluate(()=>FieldJournal.knowledge(__bw.S,'creatures','a11'));
  await expect.poll(async()=>(await cat()).rank).toBe('Reported');
  expect((await cat()).events).toEqual([]);
  await expect(open(page).getByRole('button',{name:'View Map'})).toHaveCount(0);
  await screenshot(page,info,'dock-cat-report');
  await menu(page);
  await approach(page,'fieldcat',1,'a11');
  await click(page,'Look inside Tamer’s Kit');
  await page.locator('#view [data-a=professionbook][data-id=creatures]').click();
  await expect(open(page).getByText('Personally confirmed · 1')).toBeVisible();
  await click(page,'View Map');
  await expect(open(page).locator('.field-chart .me')).toBeVisible();
  await expect(open(page).locator('.field-pin')).toHaveCount(1);
  await open(page).locator('.field-pin').click();
  await expect(open(page).locator('#field-events')).toContainText('Seen');
  await screenshot(page,info,'dock-cat-confirmed');
  await open(page).locator('[data-layer=pins]').click();
  await expect(open(page).locator('.field-pin')).toBeHidden();
  await open(page).locator('[data-a=fieldmapback]').click();
  await expect(open(page).getByRole('button',{name:'View Map'})).toBeFocused();
  await menu(page);
  await page.locator('#view [data-a=professionback]').click();
  await approach(page,'fieldcat',1,'a11');
  expect((await cat()).total).toBe(1);
  expect((await cat()).events).toHaveLength(1);
  expect((await state(page)).books.creatures).toBeUndefined();
  expect(Object.values((await state(page)).stable.animals).some(animal=>animal.species==='a11')).toBe(false);
  expect(errors).toEqual([]);
});

async function openFarmJourneyKit(page,kitId){
  await page.locator('#nav').getByRole('button',{name:'Bag',exact:true}).click();
  const bag=page.locator('#view');
  await bag.locator(`[data-a=professionkit][data-k="${kitId}"]`).click();
  return bag;
}

async function leaveFarmJourneyKit(page){
  const view=page.locator('#view');
  await view.locator('[data-a=professionback]').click();
  await view.getByRole('button',{name:'Close',exact:true}).click();
}

async function equipFarmJourneyTool(page,kitId,pattern){
  const kit=await openFarmJourneyKit(page,kitId);
  await kit.locator('.profession-group').filter({has:page.getByRole('heading',{name:'Tools',exact:true})})
    .getByRole('button',{name:pattern}).click();
  await kit.getByRole('button',{name:'Equip',exact:true}).click();
  await kit.locator('[data-a=professionback]').click();
  await expect(kit.locator('.profession-group').filter({
    has:page.getByRole('heading',{name:'Active tool',exact:true})
  }).getByRole('button',{name:pattern})).toBeVisible();
  await leaveFarmJourneyKit(page);
}

test('farm · open both guides, grow a field seed, tame and release the marsh hart',async({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page);
  await boot(page,{skills:{farming:15,harvesting:15,taming:30}});
  // Fund the two current book prices independently of the household wallet.
  await page.evaluate(()=>{ __bw.S.gold=820; __bw.save(); });
  await approach(page,'farmnursery',1);await menu(page);
  await equipFarmJourneyTool(page,'field',/^Hoe ×1$/);
  await home(page);await deposit(page,620);
  await click(page,'Till ground · 100 gold');
  const plot=await pickInstallation(page,'plot');
  await plot.button.click();
  await home(page);await click(page,'Farm stable');await click(page,'Place stall · 400 gold');
  await page.evaluate(([x,y])=>{
    Scene.ghost({...Scene.ghostNow(),x,y});
    __bw.HOST.ghostMoved();
  },plot.at);
  await expect(page.locator('#placebar')).toContainText('This space is already in use.');
  await expect(page.locator('#placebar [data-a=placego]')).toBeDisabled();
  const stall=await pickInstallation(page,'stall');
  await stall.button.click();
  expect((await state(page)).gold).toBe(120);
  for(const [title,book,balance] of [
    ['Herbalist’s Atlas','plants',100],['Field Guide to Creatures','creatures',0],
  ]){
    await approach(page,'farmbookseller',1);
    const product=open(page).locator('[data-a=shopreview]').filter({hasText:title});
    await expect(product).toContainText('100');
    await product.click();
    await expect(open(page).getByRole('heading',{name:title,exact:true})).toBeVisible();
    await open(page).locator('[data-a=shopbuycommit]').click();
    await expect.poll(()=>page.evaluate(()=>__bw.S.gold)).toBe(balance);
    expect((await state(page)).books[book]).toBe(true);
    await expect(open(page).locator('[data-a=shopreview]').filter({hasText:title})).toHaveCount(0);
    await menu(page);
  }
  await approach(page,'fieldcat',1,'a11');
  await click(page,'Look inside Tamer’s Kit');
  await expect(page.locator('#view [data-a=professionbook][data-id=creatures]')).toBeVisible();
  await page.locator('#view [data-a=professionback]').click();
  await equipFarmJourneyTool(page,'taming',/^Shepherd’s crook ×1$/);
  const roster=await page.evaluate(()=>{
    // Fixture for a character who earned pages while exploring. Bind one
    // remaining loose page in the kit during this journey.
    const result={};
    for(const book of ['plants','creatures']){
      result[book]=FieldJournal.entries(book).map(([id,entry])=>({id,name:entry.name}));
      for(const {id} of result[book]){
        if(!FieldJournal.sealed(__bw.S,book,id))continue;
        const code=book+':'+id;
        if(!FieldJournal.collectLeaf(__bw.S,code))throw Error('Could not collect '+code);
        if(code!=='creatures:hart'&&!FieldJournal.readLeaf(__bw.S,code))
          throw Error('Could not bind '+code);
      }
    }
    result.saved=__bw.save();
    return result;
  });
  expect(roster.saved).toBe(true);
  expect(roster.creatures).toHaveLength(38);
  expect(roster.plants).toHaveLength(60);
  const readGuide=async(kitId,book)=>{
    const kit=await openFarmJourneyKit(page,kitId);
    await kit.locator(`[data-a=professionbook][data-id="${book}"]`).click();
  };
  const renderedEntries=rows=>rows.evaluateAll(nodes=>nodes.map(node=>({
    id:node.dataset.key,name:node.getAttribute('aria-label'),
  })));
  const sorted=entries=>entries.slice().sort((a,b)=>a.id.localeCompare(b.id));
  const rows=open(page).locator('button.creature-book-row');
  await readGuide('field','plants');
  await expect(rows).toHaveCount(roster.plants.length);
  await expect(open(page).locator('.field-missing')).toHaveCount(0);
  expect(sorted(await renderedEntries(rows))).toEqual(sorted(roster.plants));
  await screenshot(page,info,'plant-atlas');
  await click(page,'Back');await leaveFarmJourneyKit(page);

  const tamer=await openFarmJourneyKit(page,'taming');
  const creatureCover=tamer.locator('[data-a=professionbook][data-id=creatures]');
  await creatureCover.click();
  const pages=Math.ceil(roster.creatures.length/6);
  const order=await page.evaluate(()=>Array.from({length:Math.ceil(Object.keys(Farm.animals).length/6)},(_,page)=>
    TamingCatalog.index(Farm.animals,page).entries.map(([id])=>id)));
  const hartPage=order.findIndex(ids=>ids.includes('hart'));
  for(let i=0;i<hartPage;i++)await click(page,'Next page');
  await expect(open(page).locator('.field-missing')).toHaveCount(1);
  await expect(open(page).getByRole('button',{name:'Marsh hart',exact:true})).toHaveCount(0);
  await click(page,'Back');
  const loose=tamer.locator('[data-a=professionitem][data-id="leaf-creatures:hart"]');
  await loose.click();
  await tamer.getByRole('button',{name:'Add to Book',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>FieldJournal.leaves(__bw.S).find(row=>row.code==='creatures:hart')?.read)).toBe(true);
  await expect(creatureCover).toBeVisible();
  await expect(loose).toHaveCount(0);
  await creatureCover.click();
  const seen=[], breeds=new Set();
  for(let i=0;i<pages;i++){
    await expect(rows).toHaveCount(Math.min(6,roster.creatures.length-i*6));
    await expect(open(page).locator('.field-missing')).toHaveCount(0);
    seen.push(...await renderedEntries(rows));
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
    if(i<pages-1)await click(page,'Next page');
  }
  expect(sorted(seen)).toEqual(sorted(roster.creatures));
  expect([...breeds].sort()).toEqual(['cinder-draft.webp','tideglass-grey.webp']);
  for(let i=pages-1;i>hartPage;i--)await click(page,'Previous page');
  await click(page,'Marsh hart');
  await expect(open(page)).toContainText('Brackwater');
  await expect(open(page)).toContainText('Dusk clover sprig');
  await click(page,'View Map');
  await expect(open(page).getByRole('button',{name:'Personal records',exact:true})).toBeVisible();
  await screenshot(page,info,'creature-range');
  await click(page,'Back');
  await expect(open(page)).toContainText('Marsh hart');
  await click(page,'Back');
  await expect(open(page).locator('.creature-book-pages')).toContainText(`Page ${hartPage+1} of ${pages}`);
  await expect(open(page).getByRole('button',{name:'Marsh hart',exact:true})).toHaveAttribute('aria-current','true');
  await click(page,'Back');await leaveFarmJourneyKit(page);
  await readGuide('field','plants');
  await click(page,'Dusk clover');
  await expect(open(page)).toContainText('Wet banks');
  await click(page,'Back');await click(page,'Back');await leaveFarmJourneyKit(page);
  // Prepare the specialist and guaranteed sightings. The query, harvest, sowing,
  // food check, mount choice and release are real player actions.
  await page.evaluate(()=>{
    const f=__bw.A.worlds[0].farm;
    __bw.S.farmGoods={'crop:oats':1};
    const {world}=Scene.debug(),market=world.ents.find(e=>e.r===2&&e.kind==='farmmarket');
    const clover=Scene.plantGuideSite(2,OutdoorEcology.species('plant-clover'),market);
    let hart;
    for(let d=2;d<12&&!hart;d++)for(const [x,y] of [[market.x+d,market.y+3],[market.x-d,market.y+3]]){
      const i=y*world.w+x;
      if(!world.solid[i]&&!world.occ.has(i)&&world.t[i]<=3){hart=[x,y];break;}
    }
    if(!clover||!hart)throw Error('Could not place prepared specimens');
    f.patches['2:0']={id:'clover',life:Farm.nextId(f),pos:clover};
    f.sightings.hart={life:Farm.nextId(f),pos:hart};
    f.stable.animals[Farm.nextId(f)]={species:'pony',name:'Bracken',cargo:{},rider:null,
      stall:Object.keys(f.stable.stalls)[0]};
    Scene.hop(market.x,market.y);Scene.farmRefresh();__bw.save();
  });
  const outOfReach=await page.evaluate(()=>{
    const {S,HOST}=__bw, plant=Scene.ents().find(e=>e.kind==='farmplant'&&e.farmKey==='2:0');
    const before=JSON.stringify(S.farmGoods);
    if(!plant||Scene.farmReach(plant))return false;
    HOST.interact(plant);
    return !__bw.Q&&before===JSON.stringify(S.farmGoods);
  });
  expect(outOfReach).toBe(true);
  const ripePlant=await approach(page,'farmplant',2,'clover',false,{activate:false,farmKey:'2:0'});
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
  const seedCount=await page.evaluate(()=>__bw.S.farmGoods['seed:clover']);
  expect(seedCount).toBeGreaterThan(0);
  const satchel=await openFarmJourneyKit(page,'field');
  await expect(satchel.locator('[data-a=professionitem][data-id="seed:clover"]'))
    .toHaveAccessibleName('Dusk clover seed ×'+seedCount);
  await leaveFarmJourneyKit(page);
  await grow(page,plot.tile,'Dusk clover',18);
  await page.evaluate(()=>{
    const {world}=Scene.debug(), market=world.ents.find(e=>e.r===2&&e.kind==='farmmarket');
    Scene.hop(market.x,market.y);Scene.farmRefresh();
  });
  await approach(page,'farmwild',2,'hart');
  await expect(open(page).getByRole('button',{name:'Offer Oat bundle',exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:oats'])).toBe(1);
  const before=await page.evaluate(()=>__bw.S.farmGoods['crop:clover']);
  await click(page,'Offer Dusk clover sprig');await expect(page.locator('#toast')).toContainText('Add or free a stall');
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:clover'])).toBe(before);
  await menu(page);await home(page);await click(page,'Farm stable');await click(page,'Release');await click(page,'Release Bracken');await menu(page);
  await approach(page,'farmwild',2,'hart');
  const encounter=page.locator('#enc');
  const tame=()=>encounter.getByRole('button',{name:'Tame Answer with SQL',exact:true}).click();
  await click(page,'Offer Dusk clover sprig');
  await expect(encounter.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','0');
  await tame();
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
    __bw.S.farmGoods={'crop:oats':1,'crop:carrot':1};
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
  // Use the cottage threshold so a nearby roaming contact cannot take the visit.
  await boot(page,{level:44,skills:{harvesting:95}});await home(page,{atThreshold:true});await deposit(page,20);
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
  await home(page,{atThreshold:true});await open(page).getByRole('button',{name:/^Plot 0,0/}).click();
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
  await talk();await startTameQuery(page,'Dusk clover sprig');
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
  // Start after Reid's grant and a prior pole upgrade, as this fixture is
  // concerned with catching and spending supplies in the wild.
  await page.evaluate(()=>{
    const context={actor:__bw.S,worldId:__bw.A.world};
    const apply=intent=>{
      const quote=ProfessionInventory.quote(context,intent);
      if(!quote.ok||!ProfessionInventory.apply(context,quote).ok)
        throw Error('Could not prepare fishing equipment: '+intent.kind);
    };
    apply({kind:'grant',kitId:'fishing'});
    context.actor.gold+=50;
    apply({kind:'upgrade',kitId:'fishing',tier:2});
    apply({kind:'add',ref:{store:'tools',id:'hickory-pole'},
      item:{id:'hickory-pole',kitId:'fishing',group:'tools',name:'Hickory Pole'},count:1});
    if(!__bw.save())throw Error('Could not save fishing equipment.');
  });
  const tackle=await openFarmJourneyKit(page,'fishing');
  for(const [id,action] of [['tools:hickory-pole','Equip pole'],['supplies:plain','Equip lure']]){
    await tackle.locator(`[data-a=professionitem][data-id="${id}"]`).click();
    await tackle.getByRole('button',{name:action,exact:true}).click();
    await tackle.locator('[data-a=professionback]').click();
  }
  expect(await page.evaluate(()=>{
    const {selection}=ProfessionInventory.view(__bw.S,__bw.A.world,'fishing');
    return {pole:selection.pole.id,lure:selection.lure.id,equipped:ReidLessons.hasEquippedRod(__bw.S)};
  })).toEqual({pole:'hickory-pole',lure:'plain',equipped:true});
  await leaveFarmJourneyKit(page);
  const fishingTimings=[], catches={};
  const stockIds=(id)=>page.evaluate(id=>FishingRecords.stock(__bw.S,__bw.A.world)
    .filter(row=>row.id===id&&!row.pending).map(row=>row.catchId),id);
  const nameFor=suffix=>({'harbor-sprat':'Harbor Sprat','marsh-pike':'Marsh Pike'})[suffix];
  async function fish(suffix,region,habitat,origin,quantity){
    const id='fish-'+suffix, stage=page.locator('#stage');
    for(let i=0;i<quantity;i++){
      const target=await findShoreFish(page,{id,region,habitat,origin,requireAdjacentForage:region===2});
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
      const inspectionPoint=await fishingPoint(page,target);
      await expect(stage.getByRole('button',{name:/^(SQL fishing|Inspect water|Next spot)$/})).toHaveCount(0);
      await page.mouse.move(inspectionPoint.x,inspectionPoint.y);
      await page.mouse.down();
      // A dismissed inspection may still have its previous text in the hidden sheet.
      await expect(open(page).locator('.fishing-inspection')).toBeVisible();
      await expect(open(page)).toContainText(nameFor(suffix));
      await page.mouse.up();
      expect(await page.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world))).toBeNull();
      const journalBefore=await page.evaluate(id=>FieldJournal.page(__bw.S,'fishing',id),id);
      expect(journalBefore.total).toBe(i);
      await expect(open(page).getByRole('button',{name:'Cast here',exact:true})).toHaveCount(0);
      await open(page).getByRole('button',{name:'Close',exact:true}).click();
      await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
      await expect.poll(()=>page.evaluate(({x,y})=>Scene.fishingPatchAt(x,y)?.patchId,target)).toBe(target.patchId);
      await hookNativeFish(page,page,target,{id,name:nameFor(suffix),touch:info.project.use.hasTouch});
      const {id:castId,task,readyAt,startedAt,activatedAt,hookedAt,elapsed}=await page.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world));
      const before=await stockIds(id);
      expect(before).toHaveLength(i);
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
      const expectedArt=await page.evaluate(id=>FishingCatalog.catchImage(id),id);
      expect(expectedArt).toBe('art/fishing/'+suffix+'.png');
      await expect(catchArt).toHaveAttribute('src',expectedArt);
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
      await expect.poll(()=>stockIds(id)).toHaveLength(i+1);
      const caught=await stockIds(id);
      const added=caught.filter(catchId=>!before.includes(catchId));
      expect(added).toHaveLength(1);
      (catches[suffix]??=[]).push(added[0]);

      const box=await openFarmJourneyKit(page,'fishing');
      await box.getByRole('button',{name:'Catch',exact:true}).click();
      const item=box.locator(`[data-a=professionitem][data-id="${added[0]}"]`);
      await expect(item).toContainText(nameFor(suffix));
      await leaveFarmJourneyKit(page);
    }
  }
  await fish('harbor-sprat',1,'salt-harbor',[292,915],2);
  await fish('marsh-pike',2,'freshwater-pocket',[686,1062],1);
  await info.attach('native-fishing-and-sql-timings.json',{
    contentType:'application/json',body:JSON.stringify(fishingTimings,null,2)
  });
  let remainingFish=[...catches['harbor-sprat'],...catches['marsh-pike']];
  const carriedFish=()=>page.evaluate(()=>FishingRecords.stock(__bw.S,__bw.A.world).map(row=>row.catchId).sort());
  for(const [id,label,food,offeringId] of [
    ['a11','Dock Cat','Harbor Sprat',catches['harbor-sprat'][0]],
    ['a10','Pelican','Harbor Sprat',catches['harbor-sprat'][1]],
    ['a14','River Otter','Marsh Pike',catches['marsh-pike'][0]],
    ['glasshorn','Glasshorn','Glassbell flower',null],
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
    if(offeringId){
      const offers=open(page).getByRole('button',{name:'Offer '+food,exact:true});
      const index=await offers.evaluateAll((nodes,id)=>nodes.findIndex(node=>JSON.parse(node.dataset.key).id===id),offeringId);
      expect(index).toBeGreaterThanOrEqual(0);
      await offers.nth(index).click();
      await startTameQuery(page,food);
      expect(await page.evaluate(()=>__bw.Q.req.offering.id)).toBe(offeringId);
      expect(await carriedFish()).toEqual(remainingFish.slice().sort());
    }else await startTameQuery(page,food);
    const art=enc.locator('.taming-art');
    await expect(art.locator('.taming-plate')).toBeVisible();
    await expect(art.locator('.taming-profile img')).toBeVisible();
    await expect.poll(()=>art.locator('.taming-profile img').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
    await screenshot(page,info,'companion-'+id);
    const flowers=await page.evaluate(()=>__bw.S.farmGoods['crop:glassbell']||0);
    const tame=enc.getByRole('button',{name:'Tame Answer with SQL',exact:true});
    if(id==='glasshorn'){
      await query(page,'SELECT 1');
      await expect(enc.getByRole('meter',{name:'Patience'})).toHaveAttribute('aria-valuenow','76');
      await expect(enc.locator('[data-a=farmsoothe]')).toBeDisabled();
      expect(await page.evaluate(()=>__bw.S.farmGoods['crop:glassbell']||0)).toBe(0);
      await screenshot(page,info,'glasshorn-last-flower');
    }else await query(page,await page.evaluate(()=>__bw.Q.task.sql));
    for(let round=0;round<5&&await tame.isVisible();round++){
      await tame.click();
      await query(page,await page.evaluate(()=>__bw.Q.task.sql));
    }
    await expect(enc.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','100');
    if(offeringId)remainingFish=remainingFish.filter(catchId=>catchId!==offeringId);
    expect(await carriedFish()).toEqual(remainingFish.slice().sort());
    expect(await page.evaluate(()=>__bw.S.farmGoods['crop:glassbell']||0)).toBe(flowers-Number(!offeringId));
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
  await installEstateSiteFixture(page);
  await boot(page,{download:true});
  const {saved,...expected}=await page.evaluate(()=>{
    const w=__bw.A.worlds[__bw.A.world],h=w.homes.find(h=>h.id==='farm-test-home'),f=w.farm||=Farm.create();
    const b=Estates.plan('1-cottage'),{world}=Scene.debug();
    let site;
    for(const [x,y] of estateFixtureSites(1,230,2)){
      const quote=Scene.estateFits({kind:'house',blueprint:b,x,y});
      if(quote.why)continue;
      const [a,c]=Estates.xy(quote.entrance);
      // Check the walk from the door through both cells of the saved gate.
      const openApproach=[0,1,2,3].every(dy=>{
        const i=(c+dy)*world.w+a;
        return world.forageReach[i]&&world.t[i]<=1&&!world.solid[i]&&!world.occ.has(i);
      });
      if(!openApproach)continue;
      const home={id:'offline-paid-home',blueprint:b.id,x,y,w:b.w,h:b.h};
      if(Scene.estateFits({kind:'plot',home,x:x+6,y:y+6}).why)continue;
      site={x,y,a,c,objects:quote.objects};
      break;
    }
    if(!site)throw Error('Missing a reachable legacy cottage site with an open crop square');
    const {x,y,a,c,objects}=site;
    const old={id:'offline-paid-home',blueprint:b.id,layout:2,householdLayout:1,x,y,w:b.w,h:b.h,
      r:Scene.estateRegion(x,y),chest:[{id:'heirloom'}],
      land:Estates.rect(x-1,y-1,b.w+3,b.h+4),gate:{from:Estates.cell(a,c+2),to:Estates.cell(a,c+3),side:2},
      cleared:Object.fromEntries(objects.map(o=>[o.id,o]))};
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

test('Reid · free Dock Cat practice completes the fifth lesson before his farewell',async({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page);
  await boot(page,{skills:{taming:1}});
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  await page.evaluate(()=>{
    const {S}=__bw;
    S.tut=1;
    S.reidLessons={v:1,oats:true,water:{row:2,care:1},tonic:true,fishing:true};
    ReidLessons.select(S,'taming');
    __bw.save();
  });
  await approach(page,'fieldcat',1,'a11');
  await click(page,'Practise with the Dock Cat');
  const enc=page.locator('#enc');
  const answer=enc.getByRole('button',{name:'Tame Answer with SQL',exact:true});
  await expect(answer).toBeVisible();
  await screenshot(page,info,'dock-cat-practice');
  for(let turn=0;turn<6&&await answer.isVisible();turn++){
    await answer.click();
    await query(page,await page.evaluate(()=>__bw.Q.task.sql));
  }
  await expect(enc).toContainText('Taming lesson complete');
  await enc.getByRole('button',{name:'Continue',exact:true}).click();
  const progress=()=>page.evaluate(()=>[ReidLessons.graduated(__bw.S),ReidLessons.departed(__bw.S),
    !!Scene.debug().world.reidLessonActor.hidden,__bw.S.gold,Object.keys(__bw.A.worlds[0].farm.stable.animals).length]);
  expect(await progress()).toEqual([true,false,false,700,0]);
  await approach(page,'reidactor',1);
  const farewell=page.locator('#say [data-a=reidfarewell]');
  for(let i=0;i<6&&!await farewell.isVisible();i++)await page.locator('#say-text').click();
  await expect(farewell).toHaveText('Safe travels, Reid.');
  await screenshot(page,info,'reid-farewell');
  await farewell.click();
  await expect.poll(progress).toEqual([true,true,true,700,0]);
  await page.reload();
  await page.locator('#title [data-a=playslot]').first().click({timeout:45000});
  await waitForSavedCharacter(page);
  await expect.poll(progress).toEqual([true,true,true,700,0]);
  expect(errors).toEqual([]);
});

test('field guides · fishing leads, a bound page and the species map stay inside the Tackle Box',async({page},info)=>{
  test.setTimeout(160000);
  const errors=observeErrors(page);
  await boot(page);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  await page.evaluate(()=>{
    const {S:actor,A}=__bw, c={actor,worldId:A.world};
    actor.gold=99;
    const grant=ProfessionInventory.quote(c,{kind:'grant',kitId:'fishing'});
    if(!ProfessionInventory.apply(c,grant).ok||
        !ProfessionInventory.receivePage(c,{code:'fishing:fish.needleback'}).ok)throw Error('Fishing kit fixture');
    __bw.save();
  });
  await approach(page,'farmmarket',1);
  await click(page,'Bookseller');
  await click(page,'Ask for a field report');
  await click(page,'Record Harbor Sprat');
  const lead=()=>page.evaluate(()=>FieldJournal.knowledge(__bw.S,'fishing','fish.harbor-sprat'));
  expect(await lead()).toMatchObject({rank:'Reported',events:[],total:0,regions:[1]});
  await menu(page);
  await expect(page.getByRole('status').filter({hasText:'New lead · Harbor Sprat'})).toHaveCount(1);
  await screenshot(page,info,'new-fishing-lead');
  const shop=async()=>{
    await approach(page,'farmbookseller',1);
    await open(page).getByRole('button',{name:/Fishing Waters.*100 gold/}).click();
  };
  await shop();
  const buy=open(page).locator('[data-a=shopbuycommit]');
  await expect(buy).toBeDisabled();
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(99);
  await menu(page);
  await page.evaluate(()=>{__bw.S.gold=100;__bw.save();});
  await shop();
  await buy.click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.gold)).toBe(0);
  await menu(page);
  const bag=page.locator('#view');
  await page.locator('#nav [data-t=bag]').click();
  await expect(page.locator('#toast')).toBeEmpty();
  await bag.locator('.profession-slots').scrollIntoViewIfNeeded();
  await screenshot(page,info,'profession-slots');
  await bag.locator('[data-a=professionkit][data-k=fishing]').click();
  await screenshot(page,info,'tackle-box-ready');
  await expect(bag.locator('[data-a=shopreview],[data-a=shopbuycommit],[data-a=fishsale]')).toHaveCount(0);
  const leaf=bag.locator('[data-a=professionitem][data-id="leaf-fishing:fish.needleback"]');
  await leaf.click();
  await bag.getByRole('button',{name:'Add to Book',exact:true}).click();
  await expect(leaf).toHaveCount(0);
  const cover=bag.locator('[data-a=professionbook][data-id=fishing]');
  await expect(page.locator('#toast')).toBeEmpty();
  await cover.scrollIntoViewIfNeeded();
  await screenshot(page,info,'fishing-cover');
  await cover.click();
  await expect(open(page).getByRole('button',{name:'Needleback',exact:true})).toHaveCount(1);
  await open(page).getByRole('button',{name:'Harbor Sprat',exact:true}).click();
  await expect(open(page)).toContainText('Reported');
  await screenshot(page,info,'reported-sprat');
  await click(page,'View Map');
  await expect(open(page).locator('.field-range')).toBeVisible();
  await expect(open(page).locator('.field-pin')).toHaveCount(0);
  await screenshot(page,info,'fishing-water-range');
  await open(page).locator('[data-layer=range]').click();
  await expect(open(page).locator('.field-range')).toBeHidden();
  await open(page).locator('[data-a=fieldmapback]').click();
  await expect(open(page)).toContainText('Reported');
  expect((await lead()).events).toEqual([]);
  expect(errors).toEqual([]);
});

test('field specialists · a local traveler saves one lead without requiring a guide',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  await boot(page);
  const expert=await page.evaluate(()=>{
    const {S}=__bw, {world}=Scene.debug(),date=new Date();
    const day=[date.getFullYear(),date.getMonth()+1,date.getDate()].join('-');
    const residents=world.ents.filter(e=>e.fieldId&&e.fieldId!=='reid');
    const e=residents.find(e=>FieldTravelers.choose(S,e,day,(book,id,entry,r)=>
      Scene.fieldSites(book,id,entry,r).length?{broad:'Habitat'}:null));
    if(!e)throw Error('No available specialist');
    // Freeze only this traveler's movement while checking both conversations.
    e.wander=0;e.tx=null;e.fx=e.x;e.fy=e.y;
    Scene.hop(e.x,e.y);
    return {id:e.fieldId,name:e.name,region:e.r,count:residents.length};
  });
  expect(expert.count).toBe(24);
  const talk=page.locator('#world-contact');
  await expect(talk).toHaveAccessibleName(expert.name);
  const pages=()=>page.evaluate(()=>Object.values(__bw.S.fieldJournal?.pages||{}).flatMap(row=>row.notes||[]));
  await talk.click();
  await speech(page,'#say [data-a=fieldask]');
  await expect.poll(pages).toHaveLength(1);
  const notes=await pages();
  expect(notes[0]).toMatchObject({speaker:expert.name,region:expert.region});
  await screenshot(page,info,'specialist-lead');
  await speech(page);
  await expect(page.getByRole('status').filter({hasText:'New lead ·'})).toHaveCount(1);
  await talk.click();
  await speech(page,'#say [data-a=fieldask]');
  await speech(page);
  expect(await pages()).toEqual(notes);
  expect(errors).toEqual([]);
});

test('Reid · forced remote routes and an island reunion give one rare report',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  await boot(page);
  const stops=await page.evaluate(()=>{
    const {S}=__bw, {world}=Scene.debug(), route=FieldTravelers.route;
    S.reidLessons={v:1,oats:true,water:true,tonic:true,fishing:true,taming:true,departed:true};
    __bw.save();
    try{
      return [1,2,3,5,6,7,8,4].map(region=>{
        FieldTravelers.route=()=>({region,index:0});
        world.fieldRoute=null;
        Scene.syncFieldTravelers();
        const e=world.travelingReid;
        if(!e||!world.reidLessonActor.hidden||world.ents.filter(e=>e.fieldId==='reid').length!==1)
          throw Error('Invalid traveler in region '+region);
        if(region===4){
          e.wander=0;
          Scene.hop(e.x,e.y);
        }
        return {region:e.r,reachable:!!world.forageReach[e.y*world.w+e.x]||!!Geography.lakeIslandAt(e.x,e.y),
          island:Geography.lakeIslandAt(e.x,e.y)?.name};
      });
    }finally{FieldTravelers.route=route;}
  });
  expect(stops.map(row=>row.region)).toEqual([1,2,3,5,6,7,8,4]);
  expect(stops.every(row=>row.reachable)).toBe(true);
  expect(stops.at(-1).island).toBe('Heron Rock');
  const talk=page.locator('#world-contact');
  await expect(talk).toHaveAccessibleName('Reid Wagner');
  await talk.click();
  const reports=()=>page.evaluate(()=>Object.entries(__bw.S.fieldJournal?.pages||{}).flatMap(([code,page])=>{
    const entry=FieldJournal.species(...code.split(':'));
    return (page.notes||[]).map(n=>[n.speaker,page.total,!!(entry.legend||entry.denominator||entry.legendary)]);
  }));
  await expect.poll(reports).toEqual([['Reid Wagner',0,true]]);
  await screenshot(page,info,'reid-remote');
  await speech(page);
  await talk.click();await speech(page);
  expect(await reports()).toEqual([['Reid Wagner',0,true]]);
  expect(errors).toEqual([]);
});

test('Reid · the first pier fish waits through a reload and leads to the Vaults',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await boot(page);
  await page.evaluate(()=>{
    const {S}=__bw;
    S.firstDay={version:1,stage:'meet',gulls:3};
    S.gd=8;S.tut=2;
    S.sk.fishing=0;
    const d=new Date();
    S.fishd['f1-pier']={day:[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'),n:99};
    __bw.save();
  });
  await approach(page,'reidactor',1);
  await speech(page,'#say [data-a=reidlesson][data-id=fishing]');
  await expect(page.locator('#say-text')).toContainText('free Tackle Box');
  await screenshot(page,info,'reid-first-pole');
  await speech(page,'#say [data-a=reidtackle]');
  await page.locator('#view [data-a=professionitem][data-id="tools:starter-pole"]').click();
  await page.locator('#view [data-a=professionaction][data-op=fishing-select-pole]').click();
  for(let i=0;i<2;i++)await page.locator('#view [data-a=professionback]').first().click();
  await page.evaluate(()=>{
    const site=Scene.sites().find(site=>site.id==='f1-pier');
    Scene.hop(...site.castAt);
    __bw.save();
  });
  await expect(page.locator('#say-text')).toContainText('Tap the green water');
  await speech(page);
  await page.waitForFunction(()=>Scene.debug().viewSettled&&Scene.fishingTargets().some(t=>t.reidGuide));
  await screenshot(page,info,'reid-green-water');
  const target=await page.evaluate(()=>Scene.fishingTargets().find(t=>t.reidGuide));
  const at=await fishingPoint(page,target);
  if(info.project.use.hasTouch)await page.touchscreen.tap(at.x,at.y);
  else await page.mouse.click(at.x,at.y);
  const hook=page.getByRole('button',{name:'Set the hook',exact:true});
  await expect(hook).toBeVisible();
  await page.reload();
  await page.locator('[data-a=playslot]').first().click();
  await expect(hook).toBeVisible({timeout:45000});
  await page.waitForTimeout(3100);
  await expect(page.locator('.fishing-cast-pointer')).toHaveJSProperty('hidden',false);
  expect(await page.locator('.fishing-cast-pointer').evaluate(el=>el.style.left)).toBe('50%');
  const cue=page.locator('.fishing-cast-message');
  await expect(cue).toHaveText('Reid · Set the hook!');
  await expect(cue).toBeInViewport({ratio:1});
  expect((await cue.boundingBox()).height).toBeGreaterThanOrEqual(18);
  await screenshot(page,info,'reid-reloaded-hook');
  expect(await page.evaluate(()=>ReidLessons.completed(__bw.S,'fishing'))).toBe(false);
  await hook.click();
  await expect(page.locator('.fishing-cast-panel.landed')).toContainText(/sprat/i);
  await expect(page.locator('#say .say-name')).toContainText('Reid');
  await speech(page);
  expect(await page.evaluate(()=>{
    const {S,A}=__bw;
    return [ReidLessons.completed(S,'fishing'),S.fishd['f1-pier'].n,
      FishingRecords.stock(S,A.world).map(item=>item.id),Scene.fishingTargets().some(t=>t.reidGuide)];
  })).toEqual([true,99,['fish-harbor-sprat'],false]);
  await expect(page.locator('#say .say-name')).toContainText('Tamsin');
  await speech(page,'#say [data-a=firstdayadvance][data-step=farewell]');
  await expect(page.locator('#tracked-task')).toContainText('Enter the Bilge Vaults on Floor 1');
  expect(errors).toEqual([]);
});
