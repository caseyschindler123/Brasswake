const { estatePreview, confirmEstatePreview, cancelEstatePreview } = require('./estate-site-fixture');
const { waitForMountSheet } = require('./mount-readiness');
const {test,expect}=require('@playwright/test');
const {sessionAction,sessionPage,backSession}=require('./session-ui');
const {registeredAction,advanceDialogueUntil}=require('./menu-helpers');
const Farm=require('../../src/farm');
const Weather=require('../../src/world_weather');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const {observeErrors,screenshot,waitForWorldRequests}=require('./flow');
const {holdFishingWater,query,speech,registeredSpeech,speechText,speechName}=require('./first-day-helper');
const {findShoreFish,fishingPoint,hookNativeFish,submitHookedFish}=require('./fishing-fixture');
const {waitForSavedCharacter}=require('./intro-helper');
const {installEstateSiteFixture}=require('./estate-site-fixture');

const legacySheet=page=>page.locator('#sheet');
const guideAtlas=page=>page.locator('[data-menu-page="bag.guide.map"]:visible');
const state=page=>page.evaluate(()=>structuredClone(__bw.A.worlds[__bw.A.world].farm));
const registeredFarmPage=(page,id)=>page.locator('#registered-menu [data-menu-page="'+id+'"]:not([hidden]):not([inert])');
const farmMenuAction=(page,id,action,target)=>registeredFarmPage(page,id).locator(
  '[data-menu-action="'+action+'"]'+(target==null?'':'[data-menu-target='+JSON.stringify(target)+']'));
const closeFarmMenu=(page,id)=>registeredFarmPage(page,id).getByRole('button',{name:'Close',exact:true}).click();
const farmButton=(page,id,name)=>registeredFarmPage(page,id).getByRole('button',{name,exact:true});
const registeredFarmer=page=>page.locator('#registered-menu');
const openBookOffer=(page,id)=>farmMenuAction(page,'field.shop','inspect',id).click();
const finishBookOffer=async(page)=>{
  await farmButton(page,'shop.offer','Back').click();
};
async function startTameQuery(page,food){
  const encounter=page.locator('#enc'), editor=encounter.locator('#sql');
  const offer=farmButton(page,'field.taming','Offer '+food);
  if(await offer.isVisible())await offer.click();
  if(!await editor.isVisible())
    await encounter.getByRole('button',{name:'Tame Answer with SQL',exact:true}).click();
  await expect(editor).toBeVisible();
}
async function boot(page,{download=false,level=1,skills,supportSkills,farm,farmGoods,estate=true,manualWatering=false}={}){
  const a=fixtureAccount(), w=a.worlds[0];
  // A rainy dawn completes the Water step automatically. Keep the two
  // manual-care journeys dry for their entire first day in Tallyport.
  if(manualWatering){
    w.calendar.seed=3;
    expect(Weather.schedule(w.calendar,1,0)).toEqual([]);
  }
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
    await sessionAction(page,'offline').click();
    const control=sessionAction(page,'download');
    await expect(control).toBeEnabled({timeout:25000});
    await control.click();
    await expect(sessionPage(page,'settings.offline').getByText('Ready for offline play',{exact:true})).toHaveText('Ready for offline play',{timeout:150000});
    await backSession(page);
  }
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>!!Scene.pos()&&!Scene.debug().map.pending)).toBe(true);
  if(!estate)return;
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
async function approach(page,kind,region,species,touch=false,{activate=true,farmKey,atThreshold=false,nameplate=false}={}){
  const dest=await page.evaluate(({kind,region,species,farmKey,atThreshold,nameplate})=>{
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
      return !(atThreshold||nameplate||['farmmarket','farmplant'].includes(kind))||Scene.farmReach(e);
    });
    if(!to)throw Error('No approach to '+kind);
    return {at:[e.x,e.y],name:e.name};
  },{kind,region,species,farmKey,atThreshold,nameplate});
  await page.waitForFunction(()=>!Scene.debug().map.pending);
  // A named plate can target the intended speaker even when another NPC is closer.
  const contact=nameplate
    ? page.locator('#npc-nameplates').getByRole('button',{name:dest.name,exact:true})
    : page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName(dest.name);
  if(!activate)return contact;
  await require('./menu-helpers').useWorldName(contact,touch);
}
async function talkToResidentReid(page,touch){
  const paused=await page.evaluateHandle(()=>{
    const {world}=Scene.debug(),reid=world.reidLessonActor;
    if(!reid||reid.hidden)throw Error('Missing resident Reid');
    // Keep random wanderers from taking over the contact during scene entry.
    return Scene.ents().filter(actor=>actor!==reid&&actor.wander&&
      Math.hypot(actor.x-reid.x,actor.y-reid.y)<=12).map(actor=>{
      const wander=actor.wander;
      if(actor.tx!=null)Scene.hallMove(actor,actor.x,actor.y);
      actor.wander=0;
      return {actor,wander};
    });
  });
  try {
    const name=await page.evaluate(()=>{
      const {world,interactionDistance}=Scene.debug();
      const reid=world.reidLessonActor;
      if(!reid||reid.hidden)throw Error('Missing resident Reid');
      for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
        const x=reid.x+dx,y=reid.y+dy,cell=y*world.w+x;
        if(world.solid[cell]||world.occ.has(cell)||world.t[cell]===4)continue;
        Scene.hop(x,y);
        const reach=interactionDistance(reid);
        if(!Number.isFinite(reach))continue;
        const competing=Scene.ents().some(actor=>actor!==reid&&actor.kind!=='dojo'&&
          Math.abs(actor.fx-x)<=reach&&Math.abs(actor.fy-y)<=reach&&interactionDistance(actor)<=reach);
        if(!competing)return reid.name;
      }
      throw Error('No clear approach with Reid as the nearest contact');
    });
    // Exercise direct contact independently of the selectable nameplate.
    await page.waitForFunction(()=>{
      const {viewSettled,world,interactionTarget}=Scene.debug();
      return viewSettled&&!Scene.traveling()&&!__bw.HOST.inputBlocked()&&interactionTarget===world.reidLessonActor;
    },null,{timeout:15000});
    const contact=page.locator('#world-contact').and(page.getByRole('button',{name,exact:true}));
    if(touch)await contact.tap();
    else await contact.click();
  } finally {
    try {
      await paused.evaluate(actors=>{for(const {actor,wander} of actors)actor.wander=wander;});
    } finally {
      await paused.dispose();
    }
  }
}
async function home(page,options){
  const household=registeredFarmPage(page,'farm');
  if(!await household.isVisible()){
    await approach(page,'myhome',1,undefined,false,options);
    await farmButton(page,'estate.manage','Household farm').click();
  }
  await expect(household).toBeVisible();
}
const openStable=page=>farmButton(page,'farm','Farm stable').click();
const stableAnimal=(page,name)=>registeredFarmPage(page,'farm.stable').getByRole('button',{
  name:new RegExp('^'+name+'(?: · |$)')
});
async function openAnimal(page,name){
  await openStable(page);
  await stableAnimal(page,name).click();
}
async function releaseAnimal(page,name){
  await farmButton(page,'farm.animal','Release '+name).click();
  await farmButton(page,'farm.animal','Confirm').click();
}
async function deposit(page,amount){
  await farmButton(page,'farm','Household funds').click();
  await farmButton(page,'farm.funds','Deposit cash').click();
  await registeredFarmer(page).getByRole('spinbutton',{name:'Gold'}).fill(String(amount));
  await registeredFarmer(page).getByRole('button',{name:'Deposit cash',exact:true}).last().click();
  await farmButton(page,'farm.funds','Back').click();
}
async function advance(page,ms){
  if(process.env.BW_FARM_REALTIME==='1'){
    const start=(await state(page)).time;
    await expect.poll(async()=>(await state(page)).time,{timeout:ms+120000,intervals:[1000,2000,5000]}).toBeGreaterThanOrEqual(start+ms);
    return;
  }
  // Advance only the actual production clock. All game transactions still use their published controls.
  await page.evaluate(ms=>{
    const calendar=__bw.HOST.calendar();
    Farm.advance(__bw.A.worlds[0].farm,ms,p=>__bw.gain('farming',Farm.crops[p.id].gate+8,1),
      {calendar,atPlot:()=>({calendar,region:1,weather:__bw.HOST.weather(1)})});
    __bw.save();
  },ms);
}
async function submit(page){
  await expect(page.locator('#enc #sql')).toBeVisible();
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
  return {...placement,button:confirmEstatePreview(page)};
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
  const plot=farmMenuAction(page,'farm','open-farm',tile);
  await home(page);
  await plot.click();
  if(await farmButton(page,'farm.plot','Clear plot').isVisible())await farmButton(page,'farm.plot','Clear plot').click();
  if(await farmButton(page,'farm.plot','Till').isVisible())await farmButton(page,'farm.plot','Till').click();
  const samples=seed==='Oats'?4:2;
  await expect(registeredFarmPage(page,'farm.plot')).toContainText(seed+' · '+samples+' samples at full grade');
  if(seed==='Oats'){
    const info=test.info(), original=page.viewportSize();
    if(info.project.name==='phone-chromium')await page.setViewportSize({width:390,height:720});
    await expect(farmButton(page,'farm.plot','Select Oats · 1 gold')).toBeInViewport();
    await screenshot(page,info,'spring-plot');
    if(info.project.name==='phone-chromium')await page.setViewportSize(original);
  }
  await farmButton(page,'farm.plot','Select '+seed+' · 1 gold').click();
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
  await farmButton(page,'farm.plot','Water').click();await closeFarmMenu(page,'farm.plot');
  await advance(page,minutes*30000);
  await home(page);await plot.click();
  await farmButton(page,'farm.plot','Weed').click();if(minutes===18)await farmButton(page,'farm.plot','Water').click();
  await closeFarmMenu(page,'farm.plot');await advance(page,minutes*30000);
  await home(page);await plot.click();
  await farmButton(page,'farm.plot','Harvest').click();
  await submit(page);
  await page.locator('#enc').getByRole('button',{name:'Continue',exact:true}).click();
  await closeFarmMenu(page,'farm.plot');
}

test('farm · phone keyboard keeps household funds available through rotation',async({page},info)=>{
  test.skip(!info.project.use.hasTouch,'Exercises the coarse-pointer phone shell');
  test.setTimeout(120000);
  await page.setViewportSize({width:390,height:844});
  await boot(page);
  await approach(page,'myhome',1,undefined,true);
  await farmButton(page,'estate.manage','Household farm').tap();
  await farmButton(page,'farm','Household funds').tap();
  await farmButton(page,'farm.funds','Deposit cash').tap();
  const gold=registeredFarmer(page).getByRole('spinbutton',{name:'Gold'});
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
      const deposit=registeredFarmer(page).getByRole('button',{name:'Deposit cash',exact:true}).last();
      const card=registeredFarmer(page).locator('.menu-ui-content:visible').last();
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
  const balances=()=>page.evaluate(()=>({
    household:__bw.A.worlds[__bw.A.world].farm.gold, carried:__bw.S.gold, bank:__bw.S.bank.gold,
  }));
  const before=await balances();
  await registeredFarmer(page).getByRole('button',{name:'Deposit cash',exact:true}).last().tap();
  await expect(registeredFarmPage(page,'profession.form')).toBeHidden();
  expect(await balances()).toEqual({...before,household:before.household+23,carried:before.carried-23});
  await farmButton(page,'farm.funds','Withdraw to bag').tap();
  const form=registeredFarmPage(page,'profession.form');
  await form.getByRole('spinbutton',{name:'Gold'}).fill('7');
  await form.getByRole('button',{name:'Withdraw to bag',exact:true}).tap();
  await expect(form).toBeHidden();
  expect(await balances()).toEqual({...before,household:before.household+16,carried:before.carried-16});
  await closeFarmMenu(page,'farm.funds');
  await expect(registeredFarmer(page)).toBeHidden();
});

test('farm · fund an owned house, harvest oats, hire a hand and collect a priced sale',async({page},info)=>{
  test.setTimeout(process.env.BW_FARM_REALTIME==='1'?20*60000:150000);
  const errors=observeErrors(page);
  await boot(page,{manualWatering:true});
  await equipTestHoe(page);
  expect(await page.evaluate(()=>Scene.debug().world.ents.filter(e=>e.kind==='farmmarket').map(e=>e.r).sort())).toEqual([1,2,3,4,5,6,7,8]);
  await home(page);await deposit(page,99);
  await farmButton(page,'farm','Till ground').click();
  const unpaid=await pickInstallation(page,'plot');
  await expect(unpaid.button).toBeDisabled();
  await expect(estatePreview(page)).toContainText('short 1 gold');
  await screenshot(page,info,'new-square-quote');
  await cancelEstatePreview(page);
  expect(await state(page)).toMatchObject({gold:99,parcels:{}});
  await home(page);await deposit(page,1);await farmButton(page,'farm','Till ground').click();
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
    await expect(estatePreview(page)).toContainText('This space is already in use.');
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
    const submitted=await install.elementHandle();
    await install.click();
    await submitted.dispatchEvent('click');
    expect((await state(page)).gold).toBe(0);
  }finally{
    await page.evaluate(()=>Scene.resume());
  }
  expect((await state(page)).gold).toBe(0);
  await home(page);await deposit(page,8);await closeFarmMenu(page,'farm');
  await approach(page,'farmmarket',1);
  await farmMenuAction(page,'market','section','buy').click();
  await farmMenuAction(page,'market','toggle','oat-seed').click();
  await farmMenuAction(page,'market','submit').click();
  await expect(registeredFarmPage(page,'market')).toContainText('Bought 1 oat seed for 3 gold.');
  await closeFarmMenu(page,'market');
  await grow(page,tile);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:oats'])).toBe(4);
  await home(page);await deposit(page,40);
  await farmButton(page,'farm','Farmhands').click();
  await farmButton(page,'farm.workers','Hire · 12 gold').click();
  await farmButton(page,'farm.workers','Assign '+tile).click();
  await screenshot(page,info,'farmhand-paid');await closeFarmMenu(page,'farm.workers');
  await approach(page,'farmmarket',1);
  await farmMenuAction(page,'market','section','services').click();
  await farmMenuAction(page,'market','stand').click();
  await farmMenuAction(page,'market.services.stand','rent').click();
  const oats=Farm.sample('oats');
  await farmMenuAction(page,'market.services.stand','details',oats).click();
  await farmMenuAction(page,'market.services.stand','stock',oats).click();
  await farmMenuAction(page,'market.services.stand','units-up').click();
  await farmMenuAction(page,'market.services.stand','units-up').click();
  const stand=registeredFarmPage(page,'market.services.stand');
  await expect(stand.getByRole('group',{name:'Units',exact:true}).getByText('3',{exact:true})).toBeVisible();
  await expect(stand.getByRole('group',{name:'Ask',exact:true}).getByText('5 gold',{exact:true})).toBeVisible();
  await farmMenuAction(page,'market.services.stand','ask-down').click();
  await expect(stand.getByRole('group',{name:'Ask',exact:true}).getByText('4 gold',{exact:true})).toBeVisible();
  await farmMenuAction(page,'market.services.stand','stand-apply').click();
  const listed=await state(page);
  expect(listed.stands[1].listings[oats]).toMatchObject({stock:3,price:4,sold:0,gross:0});
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:oats'])).toBe(1);
  await screenshot(page,info,'listed-oats');
  await closeFarmMenu(page,'market.services.stand');
  await advance(page,72001);
  await approach(page,'farmmarket',1);
  await farmMenuAction(page,'market','section','services').click();
  await farmMenuAction(page,'market','stand').click();
  await expect(registeredFarmPage(page,'market.services.stand')).toContainText('1 sold');
  const f=await state(page);
  expect(f.stands[1].listings[oats]).toMatchObject({stock:2,price:4,sold:1,gross:4});
  expect(f.gold).toBe(listed.gold+4);
  await page.reload();await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').nth(1).click();
  await waitForSavedCharacter(page);
  await page.waitForFunction(()=>Scene.pos()&&!Scene.debug().map.pending);
  expect(await page.evaluate(()=>__bw.S.uid)).toBe('farm-support');
  expect((await state(page)).stands[1].listings['crop:oats'].stock).toBe(2);
  expect(await page.evaluate(()=>__bw.S.farmGoods?.['crop:oats']||0)).toBe(0);
  expect(await page.evaluate(()=>__bw.A.worlds[__bw.A.world].slots.find(slot=>slot?.uid==='farm-main').farmGoods['crop:oats'])).toBe(1);
  expect(errors).toEqual([]);
});

test('market services keep supplies, books, practice and scroll sales on registered pages',async({page},info)=>{
  await boot(page);
  const touch=info.project.use.hasTouch;
  const market='market', stall='shop.stallkeeper', offer='shop.offer';
  const service=(root,id)=>farmMenuAction(page,root,'service',id);
  const active=async id=>{
    await expect(registeredFarmPage(page,id)).toBeVisible();
    await expect(legacySheet(page)).toBeHidden();
  };
  const back=id=>farmButton(page,id,'Back').click();
  await approach(page,'farmmarket',1,undefined,touch);
  await farmMenuAction(page,market,'section','services').click();
  await service(market,'market.field-supplies').click();
  await active('field.supplies');
  const cash=await page.evaluate(()=>__bw.S.gold);
  await farmMenuAction(page,'field.supplies','inspect','field-starter').click();
  await active(offer);
  await farmMenuAction(page,offer,'confirm').click();
  await expect.poll(()=>page.evaluate(()=>({
    gold:__bw.S.gold,tier:ProfessionInventory.view(__bw.S,__bw.A.world,'field').tier
  }))).toEqual({gold:cash,tier:1});
  await back(offer);
  await expect(farmMenuAction(page,'field.supplies','inspect','field-starter')).toHaveCount(0);
  await back('field.supplies');

  await service(market,'market.bookseller').click();
  await active('field.shop');
  await expect(farmMenuAction(page,'field.shop','inspect','fishing')).toBeVisible();
  await back('field.shop');
  await service(market,'market.practice').click();
  await active('field.teaching');
  await expect(registeredFarmPage(page,'field.teaching')).toContainText('Two jobs per profession each workday');
  await closeFarmMenu(page,'field.teaching');

  await approach(page,'stallkeep',1,undefined,touch);
  await farmMenuAction(page,stall,'section','services').click();
  await expect(service(stall,'shop.scroll-sales')).toHaveCount(0);
  await service(stall,'shop.profession-stock').click();
  await active('shop.workshop-supplies');
  await expect(farmMenuAction(page,'shop.workshop-supplies','inspect','alchemy-tier-2')).toBeVisible();
  await back('shop.workshop-supplies');
  await service(stall,'shop.woodworker').click();
  await active('estate.shop');
  await back('estate.shop');
  await expect(service(stall,'shop.woodworker')).toBeVisible();
  await closeFarmMenu(page,stall);

  await page.evaluate(()=>{
    __bw.S.pages.c1=1;
    __bw.S.scr.c1=1;
  });
  await approach(page,'stallkeep',1,undefined,touch);
  await farmMenuAction(page,stall,'section','services').click();
  await service(stall,'shop.scroll-sales').click();
  await active('shop.special-sales');
  await farmMenuAction(page,'shop.special-sales','inspect','scroll:c1').click();
  await active(offer);
  await farmMenuAction(page,offer,'confirm').click();
  await expect.poll(()=>page.evaluate(()=>({gold:__bw.S.gold,scrolls:__bw.S.scr.c1??0,known:__bw.S.pages.c1})))
    .toEqual({gold:cash+20,scrolls:0,known:1});
});

test('market · cultivated delivery consumes one documented lot and pays the household once',async({page},info)=>{
  test.setTimeout(120000);
  await boot(page,{estate:false});
  await page.evaluate(()=>{
    const {farm}=__bw.A.worlds[__bw.A.world], owner=__bw.S.uid, lease='lease:1:'+owner;
    farm.parcels[lease]={tiles:{'0,0':{id:Farm.tileId(lease,'0,0'),soil:'tilled',greenhouse:true,
      crop:{id:'oats',life:Farm.nextId(farm),elapsed:Farm.crops.oats.time*Farm.minute,care:2,carer:owner}}},
      furrows:[],leaseUntil:farm.time+4*Farm.day};
    __bw.save();
  });
  await approach(page,'farmnursery',1,undefined,info.project.use.hasTouch);
  const visit=farmButton(page,'services.town','Visit nursery');
  if(await visit.isVisible())await visit.click();
  const nursery=registeredFarmPage(page,'field.teaching');
  if(await nursery.getByRole('button',{name:'Other nursery jobs',exact:true}).isVisible())
    await nursery.getByRole('button',{name:'Other nursery jobs',exact:true}).click();
  await farmMenuAction(page,'field.teaching','open-farm','nursery-bed').click();
  await farmMenuAction(page,'farm.plot','farm-command','harvest').click();
  await expect(page.locator('#sql')).toBeVisible();
  await query(page,await page.evaluate(()=>__bw.Q.task.sql));
  await expect(page.locator('#enc')).toContainText('oat bundle');
  await page.locator('#enc').getByRole('button',{name:'Continue',exact:true}).click();
  const plot=registeredFarmPage(page,'farm.plot');
  await expect(plot).toBeVisible();
  await closeFarmMenu(page,'farm.plot');
  await approach(page,'farmmarket',1,undefined,info.project.use.hasTouch);
  await farmMenuAction(page,'market','section','services').click();
  await farmMenuAction(page,'market','service','market.crop-delivery').click();
  const deliveries=registeredFarmPage(page,'farm.deliveries');
  const before=await page.evaluate(()=>{
    const {farm}=__bw.A.worlds[__bw.A.world];
    const lot=RuralCareers.cropLots(farm,__bw.S.uid)[0];
    const quote=RuralCareers.cropOffer(farm,__bw.S,1,lot.life,__bw.HOST.calendar(),Farm.crops,Farm.reference);
    return {gold:farm.gold,quantity:lot.quantity,life:lot.life,price:quote.price};
  });
  await expect(deliveries).toContainText('Recent local harvests');
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await screenshot(page,info,'rural-crop-delivery');
  const offer=farmMenuAction(page,'farm.deliveries','farm-command','deliver-'+before.life);
  const confirm=farmButton(page,'farm.deliveries','Confirm');
  await offer.click();
  await page.evaluate(expected=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='brasswake.acct.v10'){
        const account=JSON.parse(value), farm=account.worlds[account.world].farm;
        if(farm.gold===expected){
          Storage.prototype.setItem=original;
          throw new DOMException('Fixture could not write delivery','QuotaExceededError');
        }
      }
      return original.call(this,key,value);
    };
  },before.gold+before.price);
  await confirm.click();
  await expect(deliveries).toContainText('The save could not be written');
  expect((await state(page)).gold).toBe(before.gold);
  await expect(offer).toBeVisible();
  if(!await confirm.isVisible())await offer.click();
  await confirm.click();
  await expect.poll(()=>page.evaluate(()=>{
    const {farm}=__bw.A.worlds[__bw.A.world];
    return {gold:farm.gold,remaining:__bw.S.farmGoods['crop:oats']||0,lots:RuralCareers.cropLots(farm,__bw.S.uid).length};
  })).toEqual({gold:before.gold+before.price,remaining:0,lots:0});
  await expect(deliveries).toContainText('Bring a recent local harvest');
});

test('nursery · training spends feed and a confirmed placement frees the foster stall',async({page},info)=>{
  test.setTimeout(120000);
  await boot(page,{estate:false});
  const animalId=await page.evaluate(()=>{
    const {farm}=__bw.A.worlds[__bw.A.world], actor=__bw.S;
    RuralCareers.rentFoster(farm,actor,1,4*Farm.day);
    actor.food.fish=2;
    const life=Farm.nextId(farm);
    farm.stable.animals[life]={species:'a11',name:'Dock companion',cargo:{},rider:null,foster:actor.uid,
      earned:{owner:actor.uid,rank:0,region:1,nextTraining:farm.time}};
    __bw.save();
    return String(life);
  });
  const nursery=registeredFarmPage(page,'field.teaching');
  async function openCompanion(){
    await approach(page,'farmnursery',1,undefined,info.project.use.hasTouch);
    const visit=farmButton(page,'services.town','Visit nursery');
    if(await visit.isVisible())await visit.click();
    if(await nursery.getByRole('button',{name:'Other nursery jobs',exact:true}).isVisible())
      await nursery.getByRole('button',{name:'Other nursery jobs',exact:true}).click();
    await farmMenuAction(page,'field.teaching','open-farm','foster-animal').click();
  }
  await openCompanion();
  const train=farmMenuAction(page,'farm.animal','farm-command','train-animal');
  await train.click();
  await expect(train).toBeDisabled();
  await expect.poll(()=>page.evaluate(()=>__bw.S.food.fish)).toBe(1);
  await closeFarmMenu(page,'farm.animal');
  await page.evaluate(()=>Farm.advance(__bw.A.worlds[__bw.A.world].farm,2*Farm.minute,()=>{}));
  await openCompanion();
  await train.click();
  const read=()=>page.evaluate(id=>{
    const {farm}=__bw.A.worlds[__bw.A.world], animal=farm.stable.animals[id];
    const price=animal?RuralCareers.quote(farm,1,animal,__bw.HOST.calendar(),Farm.animals[animal.species]):0;
    return {training:animal?.training||0,fish:__bw.S.food.fish||0,price,gold:farm.gold,space:RuralCareers.fosterFree(farm,__bw.S,1)};
  },animalId);
  const before=await read();
  expect(before).toMatchObject({training:2,fish:0,space:false});
  const place=farmMenuAction(page,'farm.animal','farm-command','place-animal');
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await screenshot(page,info,'rural-trained-placement');
  await place.click();
  await farmButton(page,'farm.animal','Confirm').click();
  await expect.poll(read).toEqual({training:0,fish:0,price:0,gold:before.gold+before.price,space:true});
});

test('nursery · two supplied careers earn separate wages without an estate',async({page},info)=>{
  test.setTimeout(120000);
  await boot(page,{estate:false});
  expect(await page.evaluate(()=>__bw.S.homes.length)).toBe(0);
  await approach(page,'farmnursery',1,undefined,info.project.use.hasTouch);
  const visit=farmButton(page,'services.town','Visit nursery');
  if(await visit.isVisible())await visit.click();
  const nursery=registeredFarmPage(page,'field.teaching');
  if(await nursery.getByRole('button',{name:'Other nursery jobs',exact:true}).isVisible())
    await nursery.getByRole('button',{name:'Other nursery jobs',exact:true}).click();
  await expect(nursery).toContainText('Farm employment');
  await expect(nursery).toContainText('Stable employment');
  const before=await page.evaluate(()=>({gold:__bw.S.gold,xp:__bw.S.progression.xp}));
  await screenshot(page,info,'nursery-employment');
  if(info.project.use.hasTouch){
    await page.setViewportSize({width:390,height:720});
    await screenshot(page,info,'nursery-employment-portrait');
  }
  for(const skill of ['farming','taming']){
    for(let stage=0;stage<3;stage++){
      await farmMenuAction(page,'field.teaching','farm-command','employment-'+skill).click();
      await expect(page.locator('#sql')).toBeVisible();
      const opened=await page.evaluate(()=>{
        const Q=__bw.Q, entity=Q.req.page.entity;
        return {sql:Q.task.sql,owner:Q.owner===__bw.S,world:Q.world===__bw.A.world,
          contact:Scene.ents().includes(entity),reachable:Scene.farmReach(entity)};
      });
      expect(opened).toMatchObject({owner:true,world:true,contact:true,reachable:true});
      await page.locator('#sql').fill(opened.sql);
      await page.locator('#kb [data-fn=run]').click();
      const submitted=await page.evaluate(skill=>({step:__bw.Q?.step,work:__bw.A.worlds[__bw.A.world].farm.rural?.work?.[__bw.S.uid]?.[skill],
        toast:document.querySelector('#toast')?.textContent}),skill);
      expect(submitted).toMatchObject({step:'result',work:{stage:stage+1}});
      await expect(page.locator('#enc')).toContainText(stage===2?'You earned 25 gold':'Work saved.');
      await page.locator('#enc').getByRole('button',{name:'Continue',exact:true}).click();
      if(stage<2){
        // Elapsed farm time alone never completes the route.
        await page.evaluate(()=>{
          Farm.advance(__bw.A.worlds[__bw.A.world].farm,2*Farm.minute,()=>{});
        });
        if(await nursery.isVisible())await closeFarmMenu(page,'field.teaching');
        await approach(page,'farmnursery',1,undefined,info.project.use.hasTouch);
        if(await visit.isVisible())await visit.click();
        await expect(farmMenuAction(page,'field.teaching','farm-command','employment-'+skill)).toBeDisabled();
        if(skill==='farming'&&stage===0){
          await expect(farmMenuAction(page,'field.teaching','farm-command','employment-taming')).toBeDisabled();
          await expect(farmButton(page,'field.teaching','Cancel nursery job')).toBeVisible();
          await screenshot(page,info,'nursery-employment-interlock');
          await farmMenuAction(page,'field.teaching','farm-service','career-orders').click();
          await farmMenuAction(page,'profession.orders','inspect','farming-0').click();
          const order=registeredFarmPage(page,'profession.order');
          await expect(order).toContainText('Finish or cancel your nursery job first.');
          await expect(farmMenuAction(page,'profession.order','run','farming-0')).toBeDisabled();
          await order.getByRole('button',{name:'Back',exact:true}).click();
          await closeFarmMenu(page,'profession.orders');
        }
        if(await nursery.isVisible())await closeFarmMenu(page,'field.teaching');
        const walked=await page.evaluate(skill=>{
          __bw.HOST.farmTick(120,true,120);
          return __bw.A.worlds[__bw.A.world].farm.rural.work[__bw.S.uid][skill].walked;
        },skill);
        expect(walked).toBe(120000);
        await approach(page,'farmnursery',1,undefined,info.project.use.hasTouch);
        if(await visit.isVisible())await visit.click();
      }
    }
    await page.evaluate(()=>Farm.advance(__bw.A.worlds[__bw.A.world].farm,Farm.minute,()=>{}));
    if(skill==='farming'){
      if(await nursery.isVisible())await closeFarmMenu(page,'field.teaching');
      await approach(page,'farmnursery',1,undefined,info.project.use.hasTouch);
      if(await visit.isVisible())await visit.click();
    }
  }
  const after=await page.evaluate(()=>{
    const {farm,homes}=__bw.A.worlds[__bw.A.world];
    return {gold:__bw.S.gold,xp:__bw.S.progression.xp,homes:homes.length,stalls:farm.stable.capacity};
  });
  expect(after.gold).toBe(before.gold+50);
  expect(after.xp).toBeGreaterThan(before.xp);
  expect(after.homes).toBe(0);
  expect(after.stalls).toBe(0);
});

test('nursery · winter rental keeps its planted crop and foster lease through dawn and reload',async({page},info)=>{
  test.setTimeout(120000);
  await boot(page,{estate:false,farmGoods:{'seed:oats':1}});
  const current=await page.evaluate(()=>{
    const world=__bw.A.worlds[__bw.A.world];
    const winterSnow=Array.from({length:10},(_,day)=>WorldWeather.schedule(world.calendar,1,day+30))
      .flat().find(event=>event.kind==='snow');
    world.calendar.elapsedMs=winterSnow.atMs+1000;
    const state={day:__bw.HOST.calendar().absoluteDay,weather:__bw.HOST.weather(1).kind};
    __bw.save();
    return state;
  });
  expect(current.weather).toBe('snow');
  await approach(page,'farmnursery',1,undefined,info.project.use.hasTouch);
  const visit=farmButton(page,'services.town','Visit nursery');
  if(await visit.isVisible())await visit.click();
  const nursery=registeredFarmPage(page,'field.teaching');
  if(await nursery.getByRole('button',{name:'Other nursery jobs',exact:true}).isVisible())
    await nursery.getByRole('button',{name:'Other nursery jobs',exact:true}).click();
  await expect(nursery).toContainText('Prepare the employer’s covered bed');
  await expect(nursery).toContainText('Prepare a recovery stall');
  await farmMenuAction(page,'field.teaching','farm-command','rent-foster').click();
  await farmMenuAction(page,'field.teaching','farm-command','rent-bed').click();
  await farmMenuAction(page,'field.teaching','open-farm','nursery-bed').click();
  const plot=registeredFarmPage(page,'farm.plot');
  await expect(plot).toContainText('1 seed on success');
  await expect.poll(()=>plot.locator('.menu-ui-details').textContent()).toContain('\nLease');
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await screenshot(page,info,'winter-nursery-preview');
  await farmMenuAction(page,'farm.plot','farm-command','oats').click();
  await expect(plot).toContainText('Water now');
  await farmMenuAction(page,'farm.plot','farm-command','tend').click();
  await screenshot(page,info,'winter-nursery-bed');
  const state=()=>page.evaluate(()=>{
    const world=__bw.A.worlds[__bw.A.world];
    const uid=__bw.S.uid;
    return {day:__bw.HOST.calendar().absoluteDay,phase:__bw.HOST.calendar().phase,
      bed:world.farm.parcels['lease:1:'+uid]?.tiles['0,0']?.crop,
      foster:world.farm.rural?.foster?.[uid]};
  });
  const planted=await state();
  expect(planted.bed).toMatchObject({id:'oats',care:1});
  expect(planted.foster).toMatchObject({region:1});
  await page.evaluate(day=>{
    __bw.A.worlds[__bw.A.world].calendar.elapsedMs=WorldCalendar.phaseStart(day+1,'dawn')+1000;
    __bw.save();
  },current.day);
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  const restored=await state();
  expect(restored).toMatchObject({day:current.day+1,phase:'dawn',bed:{id:'oats',life:planted.bed.life,care:1},foster:planted.foster});
});

test('taming · a paid nocturnal attempt stays available past dawn',async({page},info)=>{
  test.setTimeout(120000);
  await boot(page,{estate:false,level:25,skills:{taming:45}});
  await page.evaluate(()=>{
    const world=__bw.A.worlds[__bw.A.world];
    const {farm,calendar}=world;
    calendar.elapsedMs=WorldCalendar.phaseStart(4,'day')+1000;
    __bw.S.meat=2;
    RuralCareers.rentFoster(farm,__bw.S,4,4*Farm.day);
    farm.draws.a22={next:0,misses:0,readyAt:0};
    Scene.hop(...Scene.towns()[4]);
    __bw.save();
  });
  const owl=()=>page.evaluate(()=>Scene.ents().some(entity=>entity.kind==='farmwild'&&entity.species==='a22'));
  await expect.poll(()=>page.evaluate(()=>Scene.region())).toBe(4);
  await page.evaluate(()=>Scene.farmRefresh());
  expect(await owl()).toBe(false);
  await page.evaluate(()=>{
    __bw.A.worlds[__bw.A.world].calendar.elapsedMs=WorldCalendar.phaseStart(4,'night')+1000;
    Scene.farmRefresh();
  });
  await expect.poll(owl).toBe(true);
  // Select a generated perch away from roaming combat. The overnight
  // reservation must keep that exact owl, even when it would normally leave.
  const owlLife=await page.evaluate(()=>{
    const world=Scene.debug().world;
    const farm=__bw.A.worlds[__bw.A.world].farm;
    for(let n=0;n<40;n++){
      const e=world.ents.find(e=>e.kind==='farmwild'&&e.species==='a22'&&e.r===4);
      if(!e||e.life!==farm.sightings.a22?.life||farm.sightings.a22.attempt)
        throw Error('Expected a live unpaid night sighting');
      const threatened=world.ents.some(actor=>!actor.dead&&(actor.agg||actor.kind==='boss')&&
        Math.hypot(actor.x-e.x,actor.y-e.y)<12);
      if(!threatened)return e.life;
      delete farm.sightings.a22;
      farm.draws.a22={next:0,misses:0,readyAt:0};
      Scene.farmRefresh();
    }
    throw Error('No unthreatened night perch');
  });
  await approach(page,'farmwild',4,'a22',info.project.use.hasTouch);
  await startTameQuery(page,'Meat');
  await query(page,await page.evaluate(()=>__bw.Q.task.sql));
  const attempt=()=>page.evaluate(()=>{
    const sight=__bw.A.worlds[__bw.A.world].farm.sightings.a22;
    return {life:sight?.life,step:sight?.attempt?.step,foster:sight?.attempt?.foster};
  });
  const paid=await attempt();
  expect(paid).toEqual({life:owlLife,step:1,foster:'farm-main'});
  await page.evaluate(()=>{
    __bw.A.worlds[__bw.A.world].calendar.elapsedMs=WorldCalendar.phaseStart(5,'dawn')+1000;
    Scene.farmRefresh();
    __bw.save();
  });
  expect(await owl()).toBe(true);
  expect(await attempt()).toEqual(paid);
  await screenshot(page,info,'owl-reserved-past-dawn');
});

test('nursery · registered teaching bed waters row two with the native SQL editor',async({page},info)=>{
  await boot(page);
  const progress=()=>page.evaluate(()=>{
    const farm=__bw.A.worlds[__bw.A.world].farm;
    return {water:ReidLessons.state(__bw.S).water??null,active:ReidLessons.state(__bw.S).active,
      jobs:structuredClone(farm.jobs),gold:__bw.S.gold};
  });
  await page.evaluate(()=>{
    const farm=__bw.A.worlds[__bw.A.world].farm;
    farm.jobs.farming={day:Farm.currentDay(farm),count:2};
    ReidLessons.select(__bw.S,'water');
    __bw.save();
  });
  const before=await progress();
  await approach(page,'farmnursery',1,undefined,info.project.use.hasTouch);
  const nursery=registeredFarmPage(page,'services.town');
  const visit=nursery.getByRole('button',{name:'Visit nursery',exact:true});
  if(await visit.isVisible())await visit.click();
  const bed=registeredFarmPage(page,'field.teaching');
  await expect(bed).toContainText('as unpaid practice');
  await bed.getByRole('button',{name:/^Row 1 · Oats/}).click();
  await expect(page.locator('#toast')).toContainText('That row needs weeding');
  expect(await progress()).toEqual(before);

  await bed.getByRole('button',{name:/^Row 2 · Oats · Water due/}).click();
  const editor=page.locator('#enc');
  await expect(editor.locator('#sql')).toBeVisible();
  await editor.getByRole('button',{name:'Assist',exact:true}).click();
  const sql=editor.locator('#sql');
  for(const name of ['batch_id','supplier','pack_size']){
    if(name!=='batch_id')await editor.getByRole('button',{name:'Comma',exact:true}).click();
    await editor.getByRole('button',{name:'Insert column '+name,exact:true}).click();
  }
  await editor.getByRole('button',{name:'Insert table seed_batches',exact:true}).click();
  expect((await sql.inputValue()).trim().replace(/\s+/g,' ')).toBe('SELECT batch_id, supplier, pack_size FROM seed_batches');
  await editor.locator('.combat-query-field [data-fn=run]').click();
  await expect(editor).toContainText('Row 2 watered');
  await expect(editor.getByRole('button',{name:'Continue',exact:true})).toBeInViewport({ratio:1});
  await screenshot(page,info,'teaching-spell-complete');
  await expect(editor).toContainText('Unpaid practice complete.');
  expect(await progress()).toEqual({...before,active:null,water:{row:2,care:1}});
});

test('field guides · the dedicated Tallyport bookseller can be opened from the public street',async({page},info)=>{
  test.setTimeout(90000);
  await boot(page);
  const phone=info.project.name.startsWith('phone');
  if(phone)await page.setViewportSize({width:390,height:720});
  await approach(page,'farmbookseller',1,undefined,phone);
  const books=registeredFarmPage(page,'field.shop');
  await expect(books.getByRole('heading',{name:'Field books',exact:true})).toBeVisible();
  await expect(books.getByRole('button',{name:/Fishing Waters.*100 gold/})).toBeVisible();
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
  const bag=registeredFarmPage(page,'bag.items');
  const items=bag.locator('[data-inventory-group="items"]');
  const farmRowPrefix=JSON.stringify('["items","farm",');
  const fieldGoods=items.locator('button[data-menu-row^='+farmRowPrefix+']');
  const farmItem=key=>registeredAction(bag,'bag.inspect',JSON.stringify(['items','farm',key]));
  const seeds=farmItem('seed:oats'), oat=farmItem('crop:oats');
  const fish=farmItem('specimen:fish-three-spined-stickleback');
  const press=control=>info.project.use.isMobile?control.tap():control.click();
  const openBag=()=>page.getByRole('button',{name:'Bag',exact:true}).click();
  const closeBag=()=>bag.getByRole('button',{name:'Close',exact:true}).click();
  const detail=registeredFarmPage(page,'bag.item');
  const itemBack=()=>press(detail.getByRole('button',{name:'Back',exact:true}));
  const seedDetails=async(orientation)=>{
    await press(seeds);
    await expect(detail.getByRole('heading',{name:'Oat Seeds'})).toBeVisible();
    await expect(detail).toContainText('Quantity 12');
    await expect(detail).toContainText(/Weight .*total/i);
    await screenshot(page,info,'oat-seed-details-'+orientation);
    await itemBack();
  };
  await openBag();
  const gearCapacity=bag.locator('.menu-ui-capacity');
  await expect(gearCapacity).toHaveAccessibleName(/^1 of 60 inventory slots used\b/);
  await expect(bag.getByRole('button',{name:'Farm goods',exact:true})).toHaveCount(0);
  await expect(bag.getByRole('button',{name:'Dock Cat · free',exact:true})).toHaveCount(0);
  await expect(registeredAction(bag,'bag.inspect',JSON.stringify(['items','gear',weapon]))).toBeVisible();
  await expect(fieldGoods).toHaveCount(3);
  await expect(seeds).toHaveAccessibleName('Oat Seeds · Quantity 12');
  await expect(fish).toHaveAccessibleName('Three-spined Stickleback · Quantity 1');
  await expect(oat).toHaveAccessibleName('Oat bundle · Quantity 2');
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
  const satchel=registeredAction(bag,'bag.openKit','field');
  const kit=registeredFarmPage(page,'bag.kit');
  const atlas=registeredAction(kit,'bag.readGuide','plants');
  await press(satchel);
  await press(atlas);
  const guide=registeredFarmPage(page,'bag.guides');
  await expect(guide.getByRole('heading',{name:'Herbalist’s Atlas',exact:true})).toBeVisible();
  const plant=registeredAction(guide,'guide.open','fungus.wavy-cap');
  await expect(plant).toBeVisible();
  await press(plant);
  const entry=registeredFarmPage(page,'bag.guide.entry');
  const guideHeader=entry.locator('.menu-ui-header');
  const back=guideHeader.getByRole('button',{name:'Back',exact:true});
  await expect(guideHeader.getByRole('button',{name:'Close',exact:true})).toBeVisible();
  const backBox=await back.boundingBox(), titleBox=await guideHeader.getByRole('heading',{name:'Wavy Cap',exact:true}).boundingBox();
  expect(backBox.height).toBeGreaterThanOrEqual(44);
  expect(backBox.x+backBox.width).toBeLessThan(titleBox.x);
  expect(titleBox.y).toBeGreaterThanOrEqual(backBox.y);
  expect(titleBox.y+titleBox.height).toBeLessThanOrEqual(backBox.y+backBox.height);
  await press(back);
  await expect(plant).toBeFocused();
  await press(guide.getByRole('button',{name:'Back',exact:true}));
  await expect(atlas).toBeVisible();
  await press(kit.getByRole('button',{name:'Back',exact:true}));
  await expect(satchel).toBeFocused();
  await closeBag();
  await approach(page,'farmmarket',1);
  await farmMenuAction(page,'market','section','buy').click();
  await farmMenuAction(page,'market','toggle','oat-seed').click();
  await farmMenuAction(page,'market','submit').click();
  await expect.poll(async()=>(await state(page)).gold).toBe(3);
  await closeFarmMenu(page,'market');
  await openBag();
  await expect(seeds).toHaveCount(1);
  await expect(seeds).toHaveAccessibleName('Oat Seeds · Quantity 13');
  await expect(gearCapacity).toHaveAccessibleName(/^1 of 60 inventory slots used\b/);
  await press(fish);
  await press(detail.getByRole('button',{name:'Set bait',exact:true}));
  expect(await page.evaluate(()=>__bw.S.ecologyBait)).toBe('fish-three-spined-stickleback');
  await itemBack();
  await press(oat);
  await press(detail.getByRole('button',{name:'Eat',exact:true}));
  await expect(detail).toContainText('Quantity 1');
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:oats'])).toBe(1);
  await itemBack();
  await expect(oat).toHaveAccessibleName('Oat bundle · Quantity 1');
  await press(oat);
  await press(detail.getByRole('button',{name:'Eat',exact:true}));
  await expect(detail).toBeHidden();
  await expect(oat).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  await openBag();
  await expect(fieldGoods).toHaveCount(2);
  await expect(seeds).toHaveAccessibleName('Oat Seeds · Quantity 13');
  expect(await page.evaluate(()=>__bw.S.farmGoods)).toEqual({
    'seed:oats':13,'specimen:fish-three-spined-stickleback':1,
  });
  expect(errors).toEqual([]);
});

test('bag · mushroom doses are personal and cannot refresh an active vision',async({page},info)=>{
  const errors=observeErrors(page);
  const dream='specimen:fungus-dreamveil', ghost='specimen:fungus-ghostcap';
  await boot(page,{farm:Farm.create(),farmGoods:{[dream]:1,[ghost]:1}});
  if(info.project.use.isMobile)await page.setViewportSize({width:390,height:720});
  const bag=registeredFarmPage(page,'bag.items');
  const detail=registeredFarmPage(page,'bag.item');
  const openItem=key=>registeredAction(bag,'bag.inspect',JSON.stringify(['items','farm',key])).click();
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  await openItem(dream);
  await expect(detail).toContainText('Highlights nearby forage.');
  await screenshot(page,info,'dreamveil-bag');
  await detail.getByRole('button',{name:'Use · 30 min',exact:true}).click();
  await openItem(ghost);
  await expect(detail).toContainText(/A vision is already active/);
  await expect(detail.getByRole('button',{name:'Use · 30 min',exact:true})).toBeDisabled();
  const state=await page.evaluate(({dream,ghost})=>({
    dream:__bw.S.farmGoods[dream]||0,ghost:__bw.S.farmGoods[ghost],
    effect:VisionEffects.active(__bw.S),motif:VisionEffects.experienced(__bw.S,'white-stag-bell'),
  }),{dream,ghost});
  expect(state).toMatchObject({dream:0,ghost:1,effect:{id:'dreamveil',remainingMs:1800000},motif:true});
  expect(errors).toEqual([]);
});

test('forage · two local buyers pay once for separate documented wild harvests',async({page},info)=>{
  test.setTimeout(165000);
  const errors=observeErrors(page);
  const touch=info.project.use.hasTouch;
  await boot(page,{farm:Farm.create(),estate:false,level:50,skills:{harvesting:95}});
  await page.evaluate(()=>{
    const {S,A}=__bw, world=A.worlds[A.world];
    const kit={actor:S,worldId:A.world,kitId:'field',inventory:ProfessionInventory};
    if(!FieldKits.grant(kit,FarmField.tools.hoe))throw Error('Could not prepare the Field Satchel');
    Scene.farmRefresh();
    const old=world.farm.patches['ecology:h:plant:1'];
    if(!old)throw Error('Missing the authored verge plant stand');
    world.farm.patches['ecology:h:plant:1']={...old,id:'plant-nettle',life:Farm.nextId(world.farm)};
    Scene.farmRefresh();
    __bw.save();
  });
  for(const [species,key] of [['plant-blackberry','ecology:h:plant:0'],['plant-nettle','ecology:h:plant:1']]){
    await approach(page,'farmplant',1,species,touch,{farmKey:key});
    await submit(page);
    await expect(page.locator('#enc')).toContainText(/can review this harvest/);
    await page.locator('#enc').getByRole('button',{name:'Continue',exact:true}).click();
  }
  const holdings=()=>page.evaluate(()=>{
    const {S}=__bw;
    return {gold:S.gold,blackberries:S.farmGoods['specimen:plant-blackberry'],
      nettles:S.farmGoods['specimen:plant-nettle'],lots:S.forageLots.length};
  });
  const original=await holdings();
  expect(original).toMatchObject({lots:2});
  if(info.project.use.isMobile)await page.setViewportSize({width:390,height:720});
  const sell=async(kind,root,service,good)=>{
    await approach(page,kind,1,undefined,touch);
    await farmMenuAction(page,root,'section','services').click();
    await farmMenuAction(page,root,'service',service).click();
    const dialogue=registeredSpeech(page);
    const offer=dialogue.getByRole('button',{name:new RegExp('^'+good+' · 1 sample · [0-9]+g$')});
    await expect(offer).toBeVisible();
    const price=Number((await offer.innerText()).match(/([0-9]+)g/)[1]);
    await screenshot(page,info,'wild-offer-'+kind);
    await offer.click();
    await expect(speechText(page)).toContainText('Paid '+price+'g');
    await expect(offer).toHaveCount(0);
    await dialogue.getByRole('button',{name:'Close',exact:true}).click();
    return price;
  };
  const preserve=await sell('farmmarket','market','market.wild-preserver','Blackberry');
  expect(await holdings()).toEqual({...original,gold:original.gold+preserve,blackberries:original.blackberries-1,lots:1});
  const identify=await sell('stallkeep','shop.stallkeeper','shop.wild-herbalist','Nettle');
  expect(await holdings()).toEqual({gold:original.gold+preserve+identify,blackberries:original.blackberries-1,
    nettles:original.nettles-1,lots:0});
  expect(errors).toEqual([]);
});

test('forage · Wavy Cap mastery survives expiration of its vision',async({page},info)=>{
  test.setTimeout(150000);
  const cap='specimen:fungus-wavy-cap';
  await boot(page,{estate:false,farmGoods:{[cap]:2}});
  await page.evaluate(()=>{
    const {S,A}=__bw;
    S.progression.unlockedCap=55;
    S.progression.xp=CharacterLevels.table[54].totalXp;
    S.sk.fishing=100;
    const catchRow=OutdoorEcology.fish.find(row=>row.band===2);
    S.ecologyRareFish={world:A.world,actor:S.uid,species:catchRow.id};
    __bw.save();
  });
  const bag=registeredFarmPage(page,'bag.items'), detail=registeredFarmPage(page,'bag.item');
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  await registeredAction(bag,'bag.inspect',JSON.stringify(['items','farm',cap])).click();
  await detail.getByRole('button',{name:'Study Fishing mastery',exact:true}).click();
  await expect(page.locator('#enc')).toContainText('Fishing mastery');
  const sql=await page.evaluate(()=>__bw.Q.task.sql);
  await query(page,sql);
  const mastery=()=>page.evaluate(()=>({
    stock:__bw.S.farmGoods['specimen:fungus-wavy-cap'], vision:VisionEffects.active(__bw.S)?.id||null,
    cap:CharacterLevels.view(__bw.S).skill.caps.fishing, claimed:!!__bw.S.ecologyMastery,
  }));
  await expect.poll(mastery).toEqual({stock:1,vision:'wavy-cap',cap:105,claimed:true});
  // Set the last fraction of a second to exercise expiration on the real foreground clock.
  await page.evaluate(()=>{__bw.S.visionEffect.remainingMs=250;__bw.save();});
  const openDetail=detail.getByRole('button',{name:'Close',exact:true});
  if(await openDetail.isVisible())await openDetail.click();
  if(await bag.isVisible())await bag.getByRole('button',{name:'Close',exact:true}).click();
  await expect(bag).toBeHidden();
  await expect.poll(mastery).toEqual({stock:1,vision:null,cap:105,claimed:true});
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  await expect.poll(mastery).toEqual({stock:1,vision:null,cap:105,claimed:true});
});

test('forage · cave Dreamveil reaches the Bag, Atlas and Nell’s recurring account',async({page},info)=>{
  test.setTimeout(185000);
  const errors=observeErrors(page);
  const farm=Farm.create();
  farm.books.plants=true;
  await boot(page,{farm,estate:false,level:50,skills:{harvesting:70}});
  await page.evaluate(()=>{
    const {S,A}=__bw, world=A.worlds[A.world];
    const kit={actor:S,worldId:A.world,kitId:'field',inventory:ProfessionInventory};
    if(!FieldKits.grant(kit,FarmField.tools.hoe))throw Error('Could not prepare the Field Satchel');
    const grotto=[...Scene.debug().world.caves.values()].find(cave=>cave.ecology.some(site=>site.category==='forage'));
    if(!grotto)throw Error('Missing the authored forage grotto');
    const survey=()=>{
      Scene.farmRefresh();
      return Scene.ents().filter(e=>e.kind==='farmplant'&&e.r===grotto.region).map(e=>e.life);
    };
    world.calendar.elapsedMs=15*WorldCalendar.DAY+WorldCalendar.DAY/2;
    Scene.load(grotto.endpoints[0].approach,grotto.region);
    const summer=survey();
    world.calendar.elapsedMs+=20*WorldCalendar.DAY;
    const winter=survey();
    if(summer.length<5||winter.length>=summer.length/2||winter.some(life=>!summer.includes(life)))
      throw Error('Winter should expose fewer of the same outdoor patches: '+summer.length+'/'+winter.length);
    // Advance the population serial to a reproducible natural spawn for this journey.
    const household=world.farm, ceiling=household.serial+200;
    while(household.serial<ceiling){
      const draft={...household,patches:{...household.patches}};
      const [plant]=FarmField.populateCaveForage(draft,grotto.ecology);
      if(plant?.crop==='fungus-dreamveil')break;
      household.serial++;
    }
    if(household.serial===ceiling)throw Error('Could not find the Dreamveil spawn control');
    __bw.save();
  });
  const contact=page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName('Cave mouth');
  await contact.click();
  await expect.poll(()=>page.evaluate(()=>Scene.inCave())).toBe(true);
  await page.evaluate(()=>{
    Scene.farmRefresh();
    const target=Scene.ents().find(e=>e.crop==='fungus-dreamveil');
    if(!target)throw Error('Missing the generated cave patch');
    const entrance=Scene.caveState(), cave=Scene.debug().map.cave;
    const approach=[[0,1],[-1,0],[1,0],[0,-1]].map(([dx,dy])=>[target.x+dx,target.y+dy])
      .find(([x,y])=>cave.rows[y]?.[x]==='.');
    if(!approach||!Scene.restoreCave({...entrance,x:approach[0],y:approach[1]}))throw Error('No supported cave approach');
    Scene.farmRefresh();
  });
  if(info.project.use.isMobile)await page.setViewportSize({width:390,height:720});
  await expect(contact).toHaveAccessibleName('Dreamveil');
  await screenshot(page,info,'dreamveil-cave-patch');
  await contact.click();
  const encounter=page.locator('#enc');
  await expect(encounter).toContainText('Forage Dreamveil');
  await submit(page);
  await expect(encounter).toContainText(/You gathered [1-6] × Dreamveil/);
  await encounter.getByRole('button',{name:'Continue',exact:true}).click();
  const count=await page.evaluate(()=>{
    const {S}=__bw, notes=FieldJournal.knowledge(S,'plants','fungus.dreamveil');
    const harvested=notes.events.find(event=>event.kind==='harvest');
    if(!harvested?.site.space.startsWith('cave:')||harvested.quantity!==S.farmGoods['specimen:fungus-dreamveil'])
      throw Error('Cave harvest must retain local discovery and actual quantity');
    const current=Scene.caveState(), endpoint=Scene.debug().world.caves.get(current.id).endpoints[0];
    Scene.restoreCave({...current,x:endpoint.door[0],y:endpoint.door[1]});
    return harvested.quantity;
  });
  await expect(contact).toHaveAccessibleName('Daylight');
  await contact.click();
  await expect.poll(()=>page.evaluate(()=>Scene.inCave())).toBe(false);
  const visitNell=async()=>{
    await page.evaluate(()=>{
      const {world, movementClear}=Scene.debug(), nell=world.ents.find(e=>e.kellArchive);
      if(!nell)throw Error('Missing Nell Vesper');
      const at=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>[nell.x+dx,nell.y+dy])
        .find(([x,y])=>movementClear(x,y,nell.x,nell.y)&&movementClear(nell.x,nell.y,x,y));
      if(!at)throw Error('Missing legal approach to Nell');
      Scene.load(at,nell.r);
    });
    await page.waitForFunction(()=>Scene.debug().viewSettled);
    const nell=page.locator('.npc-nameplate[aria-label="Nell Vesper"]');
    await nell.click();
    await expect(nell).toHaveAttribute('aria-pressed','true');
    await nell.click();
    await expect(page.getByRole('button',{name:'Identify a specimen',exact:true})).toBeVisible();
  };
  await visitNell();
  await page.getByRole('button',{name:'Identify a specimen',exact:true}).click();
  await page.getByRole('button',{name:'Dreamveil',exact:true}).click();
  await expect(speechText(page)).toContainText('Keep the specimen');
  await registeredSpeech(page).getByRole('button',{name:'Close',exact:true}).click();
  expect(await page.evaluate(()=>__bw.S.farmGoods['specimen:fungus-dreamveil'])).toBe(count);

  const bag=registeredFarmPage(page,'bag.items'), detail=registeredFarmPage(page,'bag.item');
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  await registeredAction(bag,'bag.openKit','field').click();
  await registeredAction(registeredFarmPage(page,'bag.kit'),'bag.readGuide','plants').click();
  await registeredAction(registeredFarmPage(page,'bag.guides'),'guide.open','fungus.dreamveil').click();
  const atlas=registeredFarmPage(page,'bag.guide.entry');
  await expect(atlas).toContainText('Identified by Nell Vesper');
  await expect(atlas).toContainText('Highlights nearby forage');
  await screenshot(page,info,'dreamveil-atlas');
  await atlas.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  await registeredAction(bag,'bag.inspect',JSON.stringify(['items','farm','specimen:fungus-dreamveil'])).click();
  await detail.getByRole('button',{name:'Use · 30 min',exact:true}).click();
  const readClocks=()=>page.evaluate(()=>({
    vision:VisionEffects.active(__bw.S)?.remainingMs,
    calendar:__bw.A.worlds[__bw.A.world].calendar.elapsedMs,
  }));
  const beforeMenu=await readClocks();
  const remaining=beforeMenu.vision;
  expect(remaining).toBe(1800000);
  await expect.poll(async()=>(await readClocks()).calendar).toBeGreaterThan(beforeMenu.calendar+250);
  expect((await readClocks()).vision).toBe(remaining);
  // Using the last specimen already returns to the Bag. Otherwise Close
  // returns from the remaining stack to the same paused inventory.
  if(count>1){
    await detail.getByRole('button',{name:'Close',exact:true}).click();
    await expect(registeredAction(bag,'bag.inspect',JSON.stringify(['items','farm','specimen:fungus-dreamveil']))).toBeFocused();
  }
  await expect(bag).toBeVisible();
  expect((await readClocks()).vision).toBe(remaining);
  await bag.getByRole('button',{name:'Close',exact:true}).click();
  await expect(bag).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>VisionEffects.active(__bw.S)?.remainingMs)).toBeLessThan(remaining);
  await visitNell();
  await page.getByRole('button',{name:'Read local accounts',exact:true}).click();
  await expect(speechText(page)).toContainText('Did yours have a bell?');
  await page.getByRole('button',{name:'The stag wore a bell.',exact:true}).click();
  await expect(speechText(page)).toContainText('Both deserve their own page.');
  await screenshot(page,info,'nell-dreamveil-account');
  const settled=await page.evaluate(()=>({
    stock:__bw.S.farmGoods['specimen:fungus-dreamveil']||0,
    account:__bw.S.kellVisionAccount,
    identified:VisionEffects.identified(__bw.S,'dreamveil'),
  }));
  expect(settled).toEqual({stock:count-1,account:'bell',identified:true});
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
  const bag=registeredFarmPage(page,'bag.items');
  await expect(bag.getByRole('button',{name:'Dock Cat · free',exact:true})).toHaveCount(0);
  const carriedFarmGoods=bag.locator('[data-inventory-group="items"] [data-menu-action="bag.inspect"][data-menu-target^='+JSON.stringify('["items","farm",')+']');
  await expect(carriedFarmGoods).toHaveCount(0);
  await bag.getByRole('button',{name:'Close',exact:true}).click();
  await approach(page,'farmmarket',1);
  await farmMenuAction(page,'market','section','services').click();
  await farmMenuAction(page,'market','service','market.bookseller').click();
  await farmMenuAction(page,'field.shop','service','field.reports').click();
  await farmMenuAction(page,'field.reports','farm-command','a11').click();
  const cat=()=>page.evaluate(()=>FieldJournal.knowledge(__bw.S,'creatures','a11'));
  await expect.poll(async()=>(await cat()).rank).toBe('Reported');
  expect((await cat()).events).toEqual([]);
  await expect(farmButton(page,'field.reports','View Map')).toHaveCount(0);
  await screenshot(page,info,'dock-cat-report');
  await closeFarmMenu(page,'field.reports');
  await approach(page,'fieldcat',1,'a11');
  await farmButton(page,'field.lesson','Look inside Tamer’s Kit').click();
  await farmMenuAction(page,'bag.kit','bag.readGuide','creatures').click();
  const entry=registeredFarmPage(page,'bag.guide.entry');
  await expect(entry).toContainText('Discovered');
  expect((await cat()).total).toBe(1);
  const viewMap=farmMenuAction(page,'bag.guide.entry','guide.map','a11');
  await viewMap.click();
  await expect(guideAtlas(page).locator('.field-chart .me')).toBeVisible();
  await expect(guideAtlas(page).locator('.field-pin')).toHaveCount(1);
  await guideAtlas(page).locator('.field-pin').click();
  await expect(guideAtlas(page).locator('[data-menu-row]')).toContainText('Seen');
  await screenshot(page,info,'dock-cat-confirmed');
  await guideAtlas(page).locator('[data-menu-action="guide.pins"]').click();
  await expect(guideAtlas(page).locator('.field-pin')).toBeHidden();
  await guideAtlas(page).getByRole('button',{name:'Back',exact:true}).click();
  await expect(viewMap).toBeFocused();
  await farmButton(page,'bag.guide.entry','Back').click();
  await farmButton(page,'bag.kit','Back').click();
  await closeFarmMenu(page,'field.lesson');
  await approach(page,'fieldcat',1,'a11');
  expect((await cat()).total).toBe(1);
  expect((await cat()).events).toHaveLength(1);
  expect((await state(page)).books.creatures).toBeUndefined();
  expect(Object.values((await state(page)).stable.animals).some(animal=>animal.species==='a11')).toBe(false);
  expect(errors).toEqual([]);
});

async function openFarmJourneyKit(page,kitId){
  await page.locator('#nav').getByRole('button',{name:'Bag',exact:true}).click();
  await farmMenuAction(page,'bag.items','bag.openKit',kitId).click();
  return registeredFarmPage(page,'bag.kit');
}

async function leaveFarmJourneyKit(page){
  await farmButton(page,'bag.kit','Back').click();
  await closeFarmMenu(page,'bag.items');
}

async function equipFarmJourneyTool(page,kitId,pattern){
  const kit=await openFarmJourneyKit(page,kitId);
  await kit.locator('[data-inventory-group="tools"]').getByRole('button',{name:pattern}).click();
  await farmButton(page,'bag.item','Equip').click();
  await farmButton(page,'bag.item','Back').click();
  const equipped=kit.locator('[data-inventory-group="tools"]').getByRole('button',{name:pattern});
  await expect(equipped).toHaveAttribute('aria-pressed','true');
  await expect(equipped).toHaveAccessibleName(/Quantity 1 · Equipped/);
  await leaveFarmJourneyKit(page);
}

test('farm · open both guides, grow a field seed, tame and release the marsh hart',async({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page);
  await boot(page,{manualWatering:true,skills:{farming:15,harvesting:15,taming:30}});
  // Fund the two current book prices independently of the household wallet.
  await page.evaluate(()=>{ __bw.S.gold=820; __bw.save(); });
  await approach(page,'farmnursery',1);
  await farmButton(page,'services.town','Visit nursery').click();
  await closeFarmMenu(page,'field.teaching');
  await equipFarmJourneyTool(page,'field',/^Hoe\b/);
  await home(page);await deposit(page,620);
  await farmButton(page,'farm','Till ground').click();
  const plot=await pickInstallation(page,'plot');
  await plot.button.click();
  await home(page);await openStable(page);await farmButton(page,'farm.stable','Place stall · 400 gold').click();
  await page.evaluate(([x,y])=>{
    Scene.ghost({...Scene.ghostNow(),x,y});
    __bw.HOST.ghostMoved();
  },plot.at);
  await expect(estatePreview(page)).toContainText('This space is already in use.');
  await expect(confirmEstatePreview(page)).toBeDisabled();
  const stall=await pickInstallation(page,'stall');
  await stall.button.click();
  expect((await state(page)).gold).toBe(120);
  for(const [title,book,balance] of [
    ['Herbalist’s Atlas','plants',100],['Field Guide to Creatures','creatures',0],
  ]){
    await approach(page,'farmbookseller',1);
    const product=farmMenuAction(page,'field.shop','inspect',book);
    await expect(product).toContainText('100');
    await openBookOffer(page,book);
    await expect(registeredFarmPage(page,'shop.offer').getByRole('heading',{name:title,exact:true})).toBeVisible();
    await farmMenuAction(page,'shop.offer','confirm').click();
    await expect.poll(()=>page.evaluate(()=>__bw.S.gold)).toBe(balance);
    expect((await state(page)).books[book]).toBe(true);
    await finishBookOffer(page);
    await expect(product).toHaveCount(0);
    await closeFarmMenu(page,'field.shop');
  }
  await approach(page,'fieldcat',1,'a11');
  await farmButton(page,'field.lesson','Look inside Tamer’s Kit').click();
  await expect(farmMenuAction(page,'bag.kit','bag.readGuide','creatures')).toBeVisible();
  await farmButton(page,'bag.kit','Back').click();
  await closeFarmMenu(page,'field.lesson');
  await equipFarmJourneyTool(page,'taming',/^Shepherd’s crook\b/);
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
    // The atlas exposes habitat after a real report, independently of the harvest below.
    FieldJournal.record(__bw.S,{kind:'report',book:'plants',id:'plant.clover',source:'specialist:2',region:2});
    result.saved=__bw.save();
    return result;
  });
  expect(roster.saved).toBe(true);
  expect(roster.creatures).toHaveLength(38);
  expect(roster.plants).toHaveLength(64);
  const guide=registeredFarmPage(page,'bag.guides');
  const entry=registeredFarmPage(page,'bag.guide.entry');
  const readGuide=async(kitId,book)=>{
    await openFarmJourneyKit(page,kitId);
    await farmMenuAction(page,'bag.kit','bag.readGuide',book).click();
  };
  const rows=guide.locator('button[data-menu-action="guide.open"]:visible');
  const missing=guide.getByRole('button',{name:/^Missing page/});
  const renderedEntries=()=>rows.evaluateAll(nodes=>nodes.map(node=>({
    id:node.dataset.menuTarget,name:node.querySelector('.menu-ui-row-label').textContent.trim(),
  })));
  const sorted=entries=>entries.slice().sort((a,b)=>a.id.localeCompare(b.id));
  await readGuide('field','plants');
  await expect(rows).toHaveCount(roster.plants.length);
  await expect(missing).toHaveCount(0);
  expect(sorted(await renderedEntries())).toEqual(sorted(roster.plants));
  await screenshot(page,info,'plant-atlas');
  await farmButton(page,'bag.guides','Back').click();
  await leaveFarmJourneyKit(page);

  const tamer=await openFarmJourneyKit(page,'taming');
  const creatureCover=registeredAction(tamer,'bag.readGuide','creatures');
  const hart=farmMenuAction(page,'bag.guides','guide.open','hart');
  await creatureCover.click();
  await expect(missing).toHaveCount(1);
  await expect(hart).toBeDisabled();
  await expect(guide.getByRole('button',{name:/^Marsh hart\b/})).toHaveCount(0);
  await farmButton(page,'bag.guides','Back').click();
  const loose=registeredAction(tamer,'bag.inspect',JSON.stringify(['pages','leaf-creatures:hart']));
  await loose.click();
  await farmButton(page,'bag.item','Add to Book').click();
  await farmButton(page,'bag.item','Back').click();
  await expect.poll(()=>page.evaluate(()=>FieldJournal.leaves(__bw.S).find(row=>row.code==='creatures:hart')?.read)).toBe(true);
  await expect(creatureCover).toBeVisible();
  await expect(loose).toHaveCount(0);
  await creatureCover.click();
  await expect(rows).toHaveCount(roster.creatures.length);
  await expect(missing).toHaveCount(0);
  expect(sorted(await renderedEntries())).toEqual(sorted(roster.creatures));
  await screenshot(page,info,'creature-guide-index');
  const list=guide.locator('.menu-ui-content');
  const search=guide.getByRole('searchbox',{name:'Find a species'});
  if(info.project.use.isMobile){
    await page.setViewportSize({width:390,height:720});
    await expect(rows.first()).toBeInViewport();
    await screenshot(page,info,'creature-guide-390x720');
    await page.setViewportSize({width:320,height:650});
    expect(await list.evaluate(n=>n.scrollWidth)).toBeLessThanOrEqual(320);
    await search.fill('Marsh hart');
    await expect(hart).toBeInViewport();
    await expect(search).toBeInViewport();
    await screenshot(page,info,'creature-guide-320');
    await search.clear();
    await page.setViewportSize({width:844,height:390});
  }
  for(const [id,art] of [['pony','tideglass-grey.webp'],['courser','cinder-draft.webp']]){
    await farmMenuAction(page,'bag.guides','guide.open',id).click();
    const portrait=entry.getByRole('img',{name:/illustration$/});
    const painting=portrait.locator('image');
    await expect(painting).toHaveAttribute('href','art/characters/mounts/mounts/stride-'+art);
    await expect.poll(()=>painting.evaluate(node=>node.getBBox().height)).toBeGreaterThan(152);
    await expect.poll(async()=>(await portrait.boundingBox())?.height??0).toBeGreaterThan(152);
    await screenshot(page,info,'creature-guide-'+id);
    await farmButton(page,'bag.guide.entry','Back').click();
  }
  await search.fill('Marsh hart');
  await hart.click();
  await expect(entry).toContainText('Brackwater');
  await expect(entry).toContainText('Dusk clover sprig');
  await farmMenuAction(page,'bag.guide.entry','guide.map','hart').click();
  await expect(guideAtlas(page).getByRole('button',{name:'Hide personal records',exact:true})).toBeVisible();
  await screenshot(page,info,'creature-range');
  await farmButton(page,'bag.guide.map','Back').click();
  await expect(entry).toContainText('Marsh hart');
  await farmButton(page,'bag.guide.entry','Back').click();
  await expect(search).toHaveValue('Marsh hart');
  await expect(hart).toBeFocused();
  await farmButton(page,'bag.guides','Back').click();
  await leaveFarmJourneyKit(page);
  await readGuide('field','plants');
  await farmMenuAction(page,'bag.guides','guide.open','plant.clover').click();
  await expect(entry).toContainText('Wet banks');
  await farmButton(page,'bag.guide.entry','Back').click();
  await farmButton(page,'bag.guides','Back').click();
  await leaveFarmJourneyKit(page);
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
  // Forage placement allows a wandering animal on the crop. Contact
  // correctly rejects an occupied endpoint from every adjacent tile.
  // Wait for a free endpoint while keeping this exact patch and all reach checks.
  await page.waitForFunction(()=>{
    const {world}=Scene.debug();
    const patch=world.ents.find(e=>e.kind==='farmplant'&&e.farmKey==='2:0'&&e.crop==='clover');
    return patch&&!world.occ.has(patch.y*world.w+patch.x);
  });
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
  await expect(registeredFarmPage(page,'field.harvest').locator('#enc')).toContainText('Forage Dusk clover');
  await expect(legacySheet(page)).toBeHidden();
  await submit(page);
  await page.locator('#enc').getByRole('button',{name:'Continue',exact:true}).click();
  const seedCount=await page.evaluate(()=>__bw.S.farmGoods['seed:clover']);
  expect(seedCount).toBeGreaterThan(0);
  const satchel=await openFarmJourneyKit(page,'field');
  await expect(registeredAction(satchel,'bag.inspect',JSON.stringify(['supplies','seed:clover'])))
    .toHaveAccessibleName('Dusk clover seed · Quantity '+seedCount);
  await leaveFarmJourneyKit(page);
  // A region-one household needs a covered bed for the wet-bank species.
  await page.evaluate(tile=>{
    const farm=__bw.A.worlds[__bw.A.world].farm;
    farm.parcels['farm-test-home'].tiles[tile].greenhouse=true;
    __bw.save();
  },plot.tile);
  await grow(page,plot.tile,'Dusk clover',18);
  await page.evaluate(()=>{
    const {world}=Scene.debug(), market=world.ents.find(e=>e.r===2&&e.kind==='farmmarket');
    Scene.hop(market.x,market.y);Scene.farmRefresh();
  });
  await approach(page,'farmwild',2,'hart');
  await expect(farmButton(page,'field.taming','Offer Oat bundle')).toHaveCount(0);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:oats'])).toBe(1);
  const before=await page.evaluate(()=>__bw.S.farmGoods['crop:clover']);
  await expect(registeredFarmPage(page,'field.taming')).toContainText('Add or free a stall');
  await expect(farmButton(page,'field.taming','Offer Dusk clover sprig')).toHaveCount(0);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:clover'])).toBe(before);
  await closeFarmMenu(page,'field.taming');
  await home(page);await openAnimal(page,'Bracken');await releaseAnimal(page,'Bracken');
  await closeFarmMenu(page,'farm.stable');
  await approach(page,'farmwild',2,'hart');
  const encounter=page.locator('#enc');
  const tame=()=>encounter.getByRole('button',{name:'Tame Answer with SQL',exact:true}).click();
  await farmButton(page,'field.taming','Offer Dusk clover sprig').click();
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
  await encounter.getByRole('button',{name:'Continue',exact:true}).click();
  expect(Object.keys((await state(page)).stable.animals)).toHaveLength(1);
  await home(page);await openAnimal(page,'Marsh hart');await farmButton(page,'farm.animal','Ride').click();
  expect(Object.values((await state(page)).stable.animals)[0].rider).toBe('farm-main');
  await screenshot(page,info,'hart-mounted');
  await home(page);await openAnimal(page,'Marsh hart');await farmButton(page,'farm.animal','Return to stall').click();
  await home(page);await openAnimal(page,'Marsh hart');await releaseAnimal(page,'Marsh hart');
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
  await expect(registeredFarmPage(page,'field.taming').locator('.menu-ui-detail-art svg image'))
    .toHaveAttribute('href','art/characters/mounts/mounts/stride-'+breed+'.webp');
  await waitForMountSheet(page,breed);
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
  await ponyEncounter.getByRole('button',{name:'Continue',exact:true}).click();
  expect(Object.values((await state(page)).stable.animals).map(a=>a.species)).toEqual(['pony']);
  const ponyName=Object.values((await state(page)).stable.animals)[0].name;
  await home(page);await openAnimal(page,ponyName);
  await expect(registeredFarmPage(page,'farm.animal').locator('.menu-ui-detail-art svg image'))
    .toHaveAttribute('href','art/characters/mounts/mounts/stride-'+breed+'.webp');
  await farmButton(page,'farm.animal','Ride').scrollIntoViewIfNeeded();
  await screenshot(page,info,'farm-pony-in-stall');
  await farmButton(page,'farm.animal','Ride').click();
  await expectHorse(true);
  await screenshot(page,info,'farm-pony-mounted');
  expect(errors).toEqual([]);
});

test('farm · a registered batch harvest keeps the household caller available',async({page})=>{
  const errors=observeErrors(page);
  await boot(page,{skills:{harvesting:30}});
  await page.evaluate(()=>{
    const farm=__bw.A.worlds[__bw.A.world].farm,home='farm-test-home';
    const tiles=Object.fromEntries(['0,0','1,0'].map(cell=>[cell,{
      id:Farm.tileId(home,cell),soil:'tilled',
      crop:{id:'oats',life:Farm.nextId(farm),elapsed:Farm.crops.oats.time*60000,care:3},
    }]));
    farm.parcels[home]={tiles,furrows:[]};
    __bw.save();
  });
  await home(page,{atThreshold:true});
  await farmButton(page,'farm','Harvest Circle 1 crops').click();
  const encounter=page.locator('#enc');
  await expect(encounter.locator('#sql')).toBeVisible();
  await query(page,await page.evaluate(()=>__bw.Q.task.sql));
  await expect(encounter).toContainText('2 harvested · 0 failed');
  await encounter.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(registeredFarmPage(page,'farm')).toBeVisible();
  const tiles=(await state(page)).parcels['farm-test-home'].tiles;
  expect(Object.values(tiles).map(tile=>tile.crop)).toEqual([null,null]);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:oats'])).toBe(8);
  expect(errors).toEqual([]);
});

test('farm · clock pauses in sheets and a lethal harvest survives a failed save and reload',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  // Use the cottage threshold so a nearby roaming contact cannot take the visit.
  await boot(page,{level:44,skills:{farming:95,harvesting:95}});await home(page,{atThreshold:true});await deposit(page,20);
  const paused=(await state(page)).time;
  await page.waitForTimeout(750);
  expect((await state(page)).time).toBe(paused);
  await closeFarmMenu(page,'farm');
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
  await home(page,{atThreshold:true});await farmMenuAction(page,'farm','open-farm','0,0').click();
  await expect(registeredFarmPage(page,'farm.plot')).toContainText('30 poison damage');
  await screenshot(page,info,'lethal-harvest-risk');
  await farmButton(page,'farm.plot','Harvest').click();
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
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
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

function placeMarshHart(page,offset=3){
  return page.evaluate(offset=>{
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
    Scene.hop(x+offset,y);Scene.farmRefresh();__bw.save();
    return {far:[x+3,y],close:[x+1,y]};
  },offset);
}

test('farm · both taming leave controls honor the mounted exit guard',async({page},info)=>{
  const errors=observeErrors(page);
  await boot(page,{skills:{taming:30}});
  await placeMarshHart(page,1);
  await approach(page,'farmwild',2,'hart',info.project.use.hasTouch);
  await startTameQuery(page,'Dusk clover sprig');
  const encounter=page.locator('#enc');
  const editor=encounter.locator('#sql');
  const exit=page.getByRole('alertdialog',{name:'Leave and resume taming later?'});
  const food=()=>page.evaluate(()=>__bw.S.farmGoods['crop:clover']);
  const before=await food();
  await editor.fill('SELECT 1');

  expect(await page.evaluate(()=>__bw.ACT.farmleave())).toMatchObject({status:'confirm'});
  await expect(exit).toBeVisible();
  await expect(legacySheet(page)).toBeHidden();
  await exit.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(editor).toHaveValue('SELECT 1');
  expect(await food()).toBe(before);

  await farmButton(page,'profession.activity','Close').click();
  await expect(exit).toBeVisible();
  await exit.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(editor).toHaveValue('SELECT 1');
  expect(await food()).toBe(before);

  await farmButton(page,'profession.activity','Back').click();
  await expect(exit).toBeVisible();
  await exit.getByRole('button',{name:'Leave',exact:true}).click();
  await expect(editor).toBeHidden();
  await expect(registeredFarmPage(page,'field.taming')).toBeVisible();
  expect((await state(page)).sightings.hart.attempt).toBeUndefined();
  expect(await food()).toBe(before);
  expect(errors).toEqual([]);
});

test('farm · spot the hart, retry the paid answer, then resume the exact turn after reload',async({page},info)=>{
  test.setTimeout(155000);
  await boot(page,{skills:{taming:29},supportSkills:{taming:30}});
  const spot=await placeMarshHart(page);
  const contact=page.locator('#world-contact'), enc=page.locator('#enc');
  const talk=()=>contact.and(page.getByRole('button',{name:'Marsh hart',exact:true})).click();
  const tame=()=>enc.getByRole('button',{name:'Tame Answer with SQL',exact:true}).click();
  const meter=(name,val)=>expect(enc.getByRole('meter',{name})).toHaveAttribute('aria-valuenow',String(val));
  await talk();
  await expect(registeredFarmPage(page,'field.taming')).toContainText('Your Taming is 29.0');
  await expect(registeredFarmPage(page,'field.taming').getByRole('button',{name:/^Offer /})).toHaveCount(0);
  await closeFarmMenu(page,'field.taming');
  await page.evaluate(at=>Scene.hop(...at),spot.close);
  await expect(page.locator('#toast')).toContainText('shies away');
  await expect.poll(()=>page.evaluate(()=>!!Scene.ents().find(e=>e.species==='hart')?.tameFlight)).toBe(true);
  expect((await state(page)).sightings.hart.attempt).toBeUndefined();
  await page.locator('#nav [data-t=hero]').click();
  await farmMenuAction(page,'character','character.section','skills').click();
  const detail=registeredFarmPage(page,'character.detail');
  await registeredFarmPage(page,'character').locator('summary').filter({hasText:'Crafting & Gathering'}).click();
  const progress=farmMenuAction(page,'character','character.inspect','taming');
  await progress.click();
  const points=()=>page.evaluate(()=>({
    rank:__bw.S.sk.taming,unspent:CharacterLevels.view(__bw.S).skill.unspent,
  }));
  const previewTaming=async()=>{
    const before=await points();
    await farmMenuAction(page,'character.detail','character.command','add-point').click();
    await expect(detail.getByRole('heading',{name:/Animal Taming/})).toBeVisible();
    await farmButton(page,'character.detail','Back').click();
    await farmMenuAction(page,'character','character.review').click();
    await expect(registeredFarmPage(page,'character.review')).toContainText('Invest 1 in Animal Taming');
    await expect(farmMenuAction(page,'character.review','character.command','confirm-points')).toBeEnabled();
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
  const confirmPoints=farmMenuAction(page,'character.review','character.command','confirm-points');
  await confirmPoints.click();
  await expect(page.locator('#toast')).toContainText(/go back to review again|review your point changes again/i);
  expect(await points()).toEqual(afterOtherSpend);
  await farmButton(page,'character.review','Back').click();
  await farmMenuAction(page,'character','character.command','reset-points').click();
  await progress.click();
  const beforeInvest=await previewTaming();
  // An ordinary save can land after the preview without changing the allocation.
  const backgroundSave=await page.evaluate(()=>{
    const revision=__bw.S.rev, saved=__bw.save();
    return {revision,saved,after:__bw.S.rev};
  });
  expect(backgroundSave).toMatchObject({saved:true,after:backgroundSave.revision+1});
  expect(await points()).toEqual(beforeInvest);
  await farmMenuAction(page,'character.review','character.command','confirm-points').click();
  await expect.poll(points).toEqual({rank:30,unspent:beforeInvest.unspent-1});
  await expect(progress.locator('.menu-ui-count')).toHaveText('30');
  await closeFarmMenu(page,'character');
  await talk();await startTameQuery(page,'Dusk clover sprig');
  await expect(legacySheet(page)).toBeHidden();
  await expect(enc.locator('#sql')).toBeVisible();
  await enc.locator('#sql').fill('SELECT 1');
  await farmButton(page,'profession.activity','Back').click();
  const tamingExit=page.getByRole('alertdialog',{name:'Leave and resume taming later?'});
  await expect(tamingExit).toBeVisible();
  await tamingExit.getByRole('button',{name:'Leave',exact:true}).click();
  await expect(enc.locator('#sql')).toBeHidden();
  expect((await state(page)).sightings.hart.attempt).toBeUndefined();
  await closeFarmMenu(page,'field.taming');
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
  await sessionAction(page,'play').nth(1).click();
  await waitForSavedCharacter(page);
  await page.waitForFunction(()=>!!Scene.pos()&&!!Scene.debug().map&&!Scene.debug().map.pending);
  await page.evaluate(at=>{Scene.hop(...at);Scene.farmRefresh();},spot.close);
  await talk();
  await expect(registeredFarmPage(page,'field.taming')).toContainText('Another household member');
  await expect(farmButton(page,'field.taming','Continue tame')).toHaveCount(0);
  expect((await state(page)).sightings.hart.attempt).toEqual(committed);
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  await page.waitForFunction(()=>!!Scene.pos()&&!!Scene.debug().map&&!Scene.debug().map.pending);
  await page.evaluate(at=>{Scene.hop(...at);Scene.farmRefresh();},spot.close);
  await talk();await farmButton(page,'field.taming','Continue tame').click();
  await meter('Tamed',30);await meter('Patience',95);
  expect((await state(page)).sightings.hart.attempt).toEqual(committed);
  expect(await page.evaluate(()=>__bw.S.farmGoods['crop:clover'])).toBe(2);
  await tame();expect(await page.evaluate(()=>__bw.Q.task.id)).toBe(next);
  await farmButton(page,'profession.activity','Back').click();
  await expect(tamingExit).toBeVisible();
  await tamingExit.getByRole('button',{name:'Leave',exact:true}).click();
  await farmButton(page,'field.taming','End attempt').click();
  await farmButton(page,'field.taming','Confirm').click();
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
    const group=id.startsWith('tools:')?'poles':'lures';
    await registeredAction(tackle,'bag.inspect',JSON.stringify([group,id])).click();
    await farmButton(page,'bag.item',action).click();
    await farmButton(page,'bag.item','Back').click();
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
      // The previous catch can still be reeling after Bag returns to the scene.
      await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
      await expect(stage.getByRole('button',{name:/^(SQL fishing|Inspect water|Next spot)$/})).toHaveCount(0);
      const water=registeredFarmPage(page,'fishing.water');
      if(i===0&&!competingPlant)await holdFishingWater(page,target);
      else {
        // The keyboard cursor can start on a different patch after movement.
        const waterInput=page.getByRole('group',{name:/^Fishing water\./});
        const reachable=await page.evaluate(()=>Scene.fishingTargets().length);
        for(let attempt=0;attempt<reachable;attempt++){
          if(attempt)await waterInput.press('ArrowRight');
          await waterInput.press('i');
          await expect(water).toBeVisible();
          if((await water.innerText()).includes('Catchable now · '+nameFor(suffix))||attempt+1===reachable)break;
          await closeFarmMenu(page,'fishing.water');
        }
      }
      await expect(water).toContainText('Catchable now · '+nameFor(suffix));
      expect(await page.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world))).toBeNull();
      const journalBefore=await page.evaluate(id=>FieldJournal.page(__bw.S,'fishing',id),id);
      expect(journalBefore.total).toBe(i);
      await expect(water.getByRole('button',{name:'Cast here',exact:true})).toHaveCount(0);
      await closeFarmMenu(page,'fishing.water');
      await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
      await expect.poll(()=>page.evaluate(({x,y})=>Scene.fishingPatchAt(x,y)?.patchId,target)).toBe(target.patchId);
      const landing=await hookNativeFish(page,page,target,{id,name:nameFor(suffix),touch:info.project.use.hasTouch});
      const {id:castId,task,readyAt,startedAt,activatedAt,hookedAt,elapsed}=await page.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world));
      const before=await stockIds(id);
      expect(before).toHaveLength(i);
      await submitHookedFish(landing,task.sql);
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
      const catchesPanel=box.getByRole('region',{name:'Catches',exact:true});
      const catchRow=registeredAction(catchesPanel,'bag.inspect',JSON.stringify(['catch',added[0]]));
      await expect(catchRow).toHaveAccessibleName(new RegExp('^'+nameFor(suffix)+'(?: ·|$)'));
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
    const animal=registeredFarmPage(page,'field.taming');
    const approachAnimal=farmButton(page,'services.town','Approach the animal');
    await expect(animal.or(approachAnimal)).toBeVisible();
    if(await approachAnimal.isVisible())await approachAnimal.click();
    await expect(animal).toBeVisible();
    if(offeringId){
      const offers=animal.getByRole('button',{name:'Offer '+food,exact:true});
      const matchingOffer=()=>offers.evaluateAll((nodes,id)=>nodes.findIndex(node=>JSON.parse(node.dataset.menuTarget).id===id),offeringId);
      await expect.poll(matchingOffer).toBeGreaterThanOrEqual(0);
      await offers.nth(await matchingOffer()).click();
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
  await home(page);await openStable(page);
  await expect(registeredFarmPage(page,'farm.stable')).toContainText('4 / 4 stalls in use');
  for(const name of ['Dock Cat','Pelican','River Otter','Glasshorn']){
    await stableAnimal(page,name).click();
    await expect(farmButton(page,'farm.animal','Ride')).toHaveCount(Number(name==='Glasshorn'));
    await farmButton(page,'farm.animal','Back').click();
  }
  await stableAnimal(page,'River Otter').click();
  await farmButton(page,'farm.animal','Name').click();
  await registeredFarmPage(page,'profession.form').getByRole('textbox',{name:'Name'}).fill('Pippin');
  await farmMenuAction(page,'profession.form','form-save').click();
  await expect(registeredFarmPage(page,'farm.animal').getByRole('heading',{name:'Pippin',exact:true})).toBeVisible();
  await releaseAnimal(page,'Pippin');
  await expect(registeredFarmPage(page,'farm.stable')).toContainText('3 / 4 stalls in use');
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
    const slot=sessionAction(page,'play').first();
    await expect(slot).toContainText('Ada');
    await slot.click();
    await waitForSavedCharacter(page);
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
  await farmMenuAction(page,'farm','open-farm','0,0').click();
  await farmButton(page,'farm.plot','Till').click();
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
  const errors=observeErrors(page), waitForRequests=waitForWorldRequests(page);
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
  await farmButton(page,'field.lesson','Practise with the Dock Cat').click();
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
  await closeFarmMenu(page,'field.lesson');
  await expect(registeredFarmPage(page,'field.lesson')).toBeHidden();
  await talkToResidentReid(page,info.project.use.hasTouch);
  const dialogue=registeredSpeech(page);
  await expect(dialogue.getByRole('heading',{name:'Reid Wagner',exact:true})).toBeVisible();
  const farewell=dialogue.getByRole('button',{name:'Safe travels, Reid.',exact:true});
  const next=dialogue.getByRole('button',{name:'Continue',exact:true});
  await advanceDialogueUntil(dialogue,farewell,next,button=>button.click(),6);
  await expect(farewell).toHaveText('Safe travels, Reid.');
  await screenshot(page,info,'reid-farewell');
  await farewell.click();
  await expect.poll(progress).toEqual([true,true,true,700,0]);
  // Keep passing NPCs from starting a clothing request between idle and reload.
  await page.evaluate(()=>{Scene.debug().draw();Scene.pause();});
  await waitForRequests();
  await page.reload();
  await sessionAction(page,'play').first().click({timeout:45000});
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
  await farmMenuAction(page,'market','section','services').click();
  await farmMenuAction(page,'market','service','market.bookseller').click();
  await farmMenuAction(page,'field.shop','service','field.reports').click();
  await farmMenuAction(page,'field.reports','farm-command','fish.harbor-sprat').click();
  const lead=()=>page.evaluate(()=>FieldJournal.knowledge(__bw.S,'fishing','fish.harbor-sprat'));
  expect(await lead()).toMatchObject({rank:'Reported',events:[],total:0,regions:[1]});
  await closeFarmMenu(page,'field.reports');
  await expect(page.getByRole('status').filter({hasText:'New lead · Harbor Sprat'})).toHaveCount(1);
  await screenshot(page,info,'new-fishing-lead');
  const shop=async()=>{
    await approach(page,'farmbookseller',1);
    await expect(farmMenuAction(page,'field.shop','inspect','fishing')).toContainText('100');
    await openBookOffer(page,'fishing');
  };
  await shop();
  const buy=farmMenuAction(page,'shop.offer','confirm');
  await expect(buy).toBeDisabled();
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(99);
  await closeFarmMenu(page,'shop.offer');
  await page.evaluate(()=>{__bw.S.gold=100;__bw.save();});
  await shop();
  await buy.click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.gold)).toBe(0);
  await finishBookOffer(page);
  await closeFarmMenu(page,'field.shop');
  const bag=registeredFarmPage(page,'bag.items');
  await page.locator('#nav [data-t=bag]').click();
  await expect(page.locator('#toast')).toBeEmpty();
  const tackleBox=registeredAction(bag,'bag.openKit','fishing');
  await tackleBox.scrollIntoViewIfNeeded();
  await screenshot(page,info,'profession-slots');
  await tackleBox.click();
  const kit=registeredFarmPage(page,'bag.kit');
  await screenshot(page,info,'tackle-box-ready');
  await expect(kit.getByRole('button',{name:/\b(?:buy|sell)\b/i})).toHaveCount(0);
  const leaf=registeredAction(kit,'bag.inspect',JSON.stringify(['pages','leaf-fishing:fish.needleback']));
  await leaf.click();
  await farmButton(page,'bag.item','Add to Book').click();
  await farmButton(page,'bag.item','Back').click();
  await expect(kit).toBeVisible();
  await expect(leaf).toHaveCount(0);
  const cover=registeredAction(kit,'bag.readGuide','fishing');
  await expect(page.locator('#toast')).toBeEmpty();
  await cover.scrollIntoViewIfNeeded();
  await screenshot(page,info,'fishing-cover');
  await cover.click();
  await expect(farmMenuAction(page,'bag.guides','guide.open','fish.needleback')).toBeEnabled();
  await farmMenuAction(page,'bag.guides','guide.open','fish.harbor-sprat').click();
  const entry=registeredFarmPage(page,'bag.guide.entry');
  await expect(entry).toContainText('Reported');
  await screenshot(page,info,'reported-sprat');
  await farmMenuAction(page,'bag.guide.entry','guide.map','fish.harbor-sprat').click();
  await expect(guideAtlas(page).locator('.field-range')).toBeVisible();
  await expect(guideAtlas(page).locator('.field-pin')).toHaveCount(0);
  await screenshot(page,info,'fishing-water-range');
  await guideAtlas(page).locator('[data-menu-action="guide.range"]').click();
  await expect(guideAtlas(page).locator('.field-range')).toBeHidden();
  await guideAtlas(page).getByRole('button',{name:'Back',exact:true}).click();
  await expect(entry).toContainText('Reported');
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
  // The daily tie-break can pick a tier-three animal or plant without a legend flag.
  // Require the exact available lead on this date, including its region, on both visits.
  const expected=await page.evaluate(()=>{
    const d=new Date(), day=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
    const reid=Scene.debug().world.travelingReid;
    const hint=FieldTravelers.choose(__bw.S,reid,day,(book,id,entry,r)=>
      Scene.fieldSites(book,id,entry,r).length?{broad:'Habitat'}:null);
    if(!hint)throw Error('Expected an available lead from Reid');
    return {code:hint.book+':'+hint.id,region:hint.region};
  });
  await talk.click();
  const reports=()=>page.evaluate(expected=>Object.entries(__bw.S.fieldJournal?.pages||{}).flatMap(([code,page])=>{
    const entry=FieldJournal.species(...code.split(':'));
    const topTier=!!(entry.legend||entry.denominator||entry.legendary)||(entry.rarity??entry.band)===3;
    return (page.notes||[]).map(n=>[n.speaker,page.total,topTier&&code===expected.code&&n.region===expected.region]);
  }),expected);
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
  await talkToResidentReid(page,info.project.use.hasTouch);
  await expect(speechName(page)).toHaveText('Reid Wagner');
  await speech(page,'#say [data-a=reidlesson][data-id=fishing]');
  await expect(speechText(page)).toContainText('free Tackle Box');
  await screenshot(page,info,'reid-first-pole');
  await speech(page,'#say [data-a=reidtackle]');
  await farmMenuAction(page,'bag.kit','bag.inspect',JSON.stringify(['poles','tools:starter-pole'])).click();
  await farmMenuAction(page,'bag.item','bag.itemAction',JSON.stringify(['fishing-select-pole','tools:starter-pole'])).click();
  await farmButton(page,'bag.item','Back').click();
  await farmButton(page,'bag.kit','Back').click();
  await speech(page);
  await page.evaluate(()=>{
    const site=Scene.sites().find(site=>site.id==='f1-pier');
    const [x,y]=site.castAt, {world}=Scene.debug();
    const reid=world.reidLessonActor;
    const nearby=[[x,y+1],[x-1,y],[x+1,y],[x,y-1]].find(([u,v])=>{
      const cell=v*world.w+u;
      return !world.solid[cell]&&!world.occ.has(cell)&&world.t[cell]!==4;
    });
    if(!nearby)throw Error('Missing an available escort position at the pier');
    // Resume at the completed escort checkpoint. Prompt and casting still use the live actors.
    Scene.hop(x,y);
    Scene.hallMove(reid,...nearby);
    __bw.save();
  });
  await expect(speechText(page)).toContainText('Tap the green water');
  await speech(page);
  await expect(registeredSpeech(page)).toBeHidden();
  await page.waitForFunction(()=>Scene.debug().viewSettled&&Scene.fishingTargets().some(t=>t.reidGuide));
  await screenshot(page,info,'reid-green-water');
  const target=await page.evaluate(()=>{
    const {world}=Scene.debug();
    const reid=world.reidLessonActor;
    const [x,y]=Scene.pos();
    const distance=(water,u,v)=>Math.hypot(water.x+.5-u,water.y+.5-v);
    const waters=Scene.fishingTargets().filter(water=>water.reidGuide);
    const target=waters.sort((a,b)=>distance(b,reid.fx,reid.fy)-distance(a,reid.fx,reid.fy))[0];
    const aside=[[0,2],[-2,0],[2,0],[0,-2],[-1,-1],[-1,1],[1,-1],[1,1]]
      .map(([u,v])=>[x+u,y+v])
      .filter(([u,v])=>{
        const cell=v*world.w+u;
        return !world.solid[cell]&&!world.occ.has(cell)&&world.t[cell]!==4;
      })
      .sort(([u,v],[a,b])=>distance(target,a,b)-distance(target,u,v))[0];
    if(aside)Scene.hallMove(reid,...aside);
    return target;
  });
  const at=await fishingPoint(page,target);
  if(info.project.use.hasTouch)await page.touchscreen.tap(at.x,at.y);
  else await page.mouse.click(at.x,at.y);
  const hook=page.getByRole('button',{name:'Set the hook',exact:true});
  await expect(hook).toBeVisible();
  await page.reload();
  await sessionAction(page,'play').first().click();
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
  await expect(speechName(page)).toContainText('Reid');
  await speech(page);
  expect(await page.evaluate(()=>{
    const {S,A}=__bw;
    return [ReidLessons.completed(S,'fishing'),S.fishd['f1-pier'].n,
      FishingRecords.stock(S,A.world).map(item=>item.id),Scene.fishingTargets().some(t=>t.reidGuide)];
  })).toEqual([true,99,['fish-harbor-sprat'],false]);
  await expect(speechName(page)).toContainText('Tamsin');
  await speech(page,'#say [data-a=firstdayadvance][data-step=trackvault]');
  await expect(page.locator('#tracked-task')).toContainText('Enter the Bilge Vaults on Floor 1');
  expect(errors).toEqual([]);
});

test('farm · baker receipt names the household and leaves stand stock alone', async ({ page }, info) => {
  const farm = Farm.create();
  farm.gold = 4;
  farm.stands[1] = Farm.stand();
  const key = Farm.sample('oats');
  farm.stands[1].listings[key] = { ...Farm.shelf(), stock: 3, price: 4 };
  await boot(page, { farm, farmGoods: { [key]: 7 } });
  await approach(page, 'farmmarket', 1);
  const market = page.locator('[data-menu-page="market"]');
  const oats = market.locator('[data-menu-action="toggle"][data-menu-target="oats"]');
  await expect(oats).toBeVisible();
  await oats.click();
  await market.getByRole('button', { name: 'Max', exact: true }).click();
  await market.getByRole('button', { name: 'Sell', exact: true }).last().click();
  await expect(market.getByText('Baker paid your household 10 gold for 5 oat bundles.', { exact: true })).toBeVisible();
  const settled = await state(page);
  expect(settled.gold).toBe(14);
  expect(settled.baker.sold).toBe(5);
  expect(settled.stands[1].listings[key]).toMatchObject({ stock: 3, price: 4, sold: 0, gross: 0 });
  expect(await page.evaluate(key => __bw.S.farmGoods[key], key)).toBe(2);
  await screenshot(page, info, 'baker-household-receipt');
});
