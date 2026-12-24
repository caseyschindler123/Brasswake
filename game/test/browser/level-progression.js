const {test,expect}=require('@playwright/test');
const {chooseCreationAppearance,sessionPage,sessionAction,returnToCharacters}=require('./session-ui');
const {skipArrival}=require('./intro-helper');
const {clickWorld,speech}=require('./first-day-helper');
const {dismiss,liveFight,closeSheet}=require('./dungeon-helper');
const {observeErrors,screenshot,waitForWorldRequests}=require('./flow');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const Levels=require('../../src/character_levels');
const Progression=require('../../src/progression');
const Rewards=require('../../src/advancement_rewards');
const {registeredPage,registeredAction,selectRegisteredSection,closeRegisteredPage}=require('./menu-helpers');

const sheet=page=>page.locator('#sheet');
const bag=page=>page.getByRole('button',{name:'Bag',exact:true});
const liveBag=page=>registeredPage(page,'bag.items');
const inventoryItem=(page,id)=>liveBag(page).locator('[data-inventory-group="items"] [data-id="'+id+'"], [data-inventory-group="gear"] [data-id="'+id+'"]');
const readSave=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.acct.v10')));
const development=page=>page.locator('#hud [data-a=progression]');
const character=page=>registeredPage(page,'character');
const pointDetail=page=>registeredPage(page,'character.detail');
const pointReview=page=>registeredPage(page,'character.review');
const bagDetail=page=>registeredPage(page,'bag.item');
const readButton=page=>bagDetail(page).getByRole('button',{name:'Read',exact:true});
const confirmPoints=page=>registeredAction(pointReview(page),'character.command','confirm-points');
const level=page=>page.evaluate(()=>CharacterLevels.view(__bw.S));
const actual=page=>page.evaluate(()=>({
  name:__bw.S.name,uid:__bw.S.uid,xp:__bw.S.progression.xp,stats:__bw.S.attr,ranks:__bw.S.sk,
  hp:__bw.S.hp,maxHp:__bw.maxHp(),gold:__bw.S.gold,weapon:__bw.S.eq.weapon,
  inv:__bw.S.inv,progression:__bw.S.progression,kills:__bw.S.stats.kills,
}));
const learned=page=>page.evaluate(()=>__bw.S.techniques);

async function start(page,account){
  await page.addInitScript(account=>{
    window.__bwFast=true;
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
    if(account && !localStorage.getItem('brasswake.acct.v10')){
      localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
    }
  },account ? JSON.parse(JSON.stringify(account)) : null);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
}
async function enter(page,index=0){
  const roster=sessionPage(page,'start.world');
  await roster.locator('[data-menu-row]').nth(index).locator('[data-menu-action="session.play"]').click();
  await expect(roster).toBeHidden({timeout:45000});
  await page.waitForFunction(()=>Scene.pos()&&!Scene.debug().map?.pending);
  await dismiss(page);
}
async function createWarrior(page){
  const name='Juniper';
  await start(page);
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,name,'warrior');
  await sessionAction(page,'begin').click();
  await skipArrival(page,name);
  await dismiss(page);
  await speech(page);
}
async function close(page){
  const menu=page.locator('#registered-menu [data-menu-page]:not([hidden]):not([inert])');
  const closeButton=menu.getByRole('button',{name:'Close',exact:true});
  if(await closeButton.isVisible())await closeButton.click();
  else await closeSheet(page,{preserveDialogue:true});
  const discard=page.getByRole('alertdialog').getByRole('button',{name:'Leave',exact:true});
  if(await discard.isVisible())await discard.click();
}
async function worldView(page){
  await close(page);
  const closeView=page.locator('[data-menu-page]:visible').getByRole('button',{name:'Close',exact:true});
  if(await closeView.isVisible())await closeView.click();
  await expect(page.locator('#stage')).toBeVisible();
}
async function returnToRoster(page){
  await worldView(page);
  await returnToCharacters(page);
}
async function openManual(page){
  await worldView(page);
  await development(page).click();
  await expect(character(page).getByRole('heading',{name:'Character development'})).toBeVisible();
}
async function openRank(page,id){
  const section=['str','dex','int'].includes(id)?'attributes':'skills';
  await selectRegisteredSection(character(page),section,'character.section');
  await registeredAction(character(page),'character.inspect',id).click();
}
async function preview(page,id,count){
  await openRank(page,id);
  const detail=pointDetail(page);
  await detail.getByRole('spinbutton').fill(String(count));
  await registeredAction(detail,'character.command','set-points').click();
  await expect(detail).toContainText(count+' staged');
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await character(page).getByRole('button',{name:'Review changes',exact:true}).click();
  await expect(pointReview(page).getByRole('heading',{name:'Review point changes'})).toBeVisible();
}
async function selectCharge(page,id){
  await openManual(page);
  await selectRegisteredSection(character(page),'development','character.section');
  await registeredAction(character(page),'character.inspect',id==='creation'?'retrain-creation':'retrain-'+id).click();
  await registeredAction(pointDetail(page),'character.command','reclaim').click();
}
async function visitDojo(page,region=1){
  await worldView(page);
  await speech(page);
  // Positioning is a test fixture. The instructor, activity and purchases use
  // the same rendered interaction buttons as an ordinary visit.
  await page.evaluate(region=>Scene.enterHall(region),region);
  await page.waitForFunction(region=>Scene.inHall()===region,region);
  const master=await page.evaluate(()=>{
    const e=Scene.find(e=>e.kind==='master'&&!e.hidden);
    if(!e)throw Error('No master in the current dojo');
    const {map,movementClear,interactionDistance}=Scene.debug();
    const approaches=[[e.x-1,e.y],[e.x+1,e.y],[e.x,e.y-1],[e.x,e.y+1]]
      .filter(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,e.x,e.y));
    const others=Scene.ents().filter(actor=>actor!==e&&actor.kind!=='dojo'&&actor.kind!=='fish');
    let fallback;
    for(const at of approaches){
      Scene.hop(...at);
      const distance=interactionDistance(e);
      if(!Number.isFinite(distance))continue;
      if(!others.some(actor=>interactionDistance(actor)<=distance))return {name:e.name,at:[e.x,e.y],contact:true};
      fallback??=at;
    }
    if(!fallback)throw Error('No reachable stance beside dojo master');
    Scene.hop(...fallback);
    return {name:e.name,at:[e.x,e.y],contact:false};
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const contact=page.locator('#world-contact');
  if(master.contact||await contact.getAttribute('aria-label')===master.name){
    await expect(contact).toHaveAttribute('aria-label',master.name);
    await contact.click();
  }else await clickWorld(page,master.at,'master');
  const directory=registeredPage(page,'services.town');
  await expect(directory.getByRole('heading',{name:master.name,exact:true})).toBeVisible();
  await directory.getByRole('button',{name:'Talk to the master',exact:true}).click();
  const dojo=registeredPage(page,'dojo.training');
  await expect(dojo.getByRole('heading',{name:master.name,exact:true})).toBeVisible();
  return dojo;
}
async function openVendor(page,region=1){
  const dojo=await visitDojo(page,region);
  await dojo.getByRole('button',{name:/^Advancement goods and orders · /}).click();
  await expect(registeredPage(page,'dojo.advancement').getByRole('heading',{name:'Dojo advancement'})).toBeVisible();
}
async function purchase(page,kind,tier=1,skill=''){
  const previous=await actual(page);
  const vendor=registeredPage(page,'dojo.advancement');
  await selectRegisteredSection(vendor,kind==='mastery'?'power':'tomes','dojo.advanceSection');
  const itemKey=[kind,tier,skill].join(':');
  const target=await vendor.locator('button[data-menu-action="dojo.buyAdvancement"]').evaluateAll((buttons,key)=>
    buttons.find(button=>JSON.parse(button.dataset.menuTarget)[2]===key)?.dataset.menuTarget,itemKey);
  expect(target, 'Advancement inventory has '+itemKey).toBeTruthy();
  await registeredAction(vendor,'dojo.buyAdvancement',target).click();
  const state=await actual(page);
  expect(state.gold).toBe(previous.gold-Rewards.price(kind,tier));
  const newItems=state.inv.filter(item=>!previous.inv.some(before=>before.id===item.id));
  expect(newItems).toHaveLength(1);
  expect(newItems[0].advancement).toMatchObject({kind,tier});
  return newItems[0].id;
}
async function itemSheet(page,id){
  await close(page);
  const item=bagDetail(page);
  if(await item.isVisible())await item.getByRole('button',{name:'Back',exact:true}).click();
  if(!await liveBag(page).isVisible()){
    await bag(page).click();
    await dismiss(page);
  }
  await inventoryItem(page,id).click();
  await expect(bagDetail(page)).toBeVisible();
}
async function readItem(page,id){
  await itemSheet(page,id);
  const item=bagDetail(page);
  const retrain=item.getByRole('button',{name:'Reclaim skill points',exact:true});
  if(await retrain.isVisible()){
    await retrain.click();
    await expect(character(page).getByRole('heading',{name:'Retrain points'})).toBeVisible();
    return;
  }
  await readButton(page).click();
  const confirm=item.getByRole('button',{name:'Confirm',exact:true});
  await expect(confirm).toBeVisible();
  if(await item.getByRole('heading',{name:'Use this tome now?',exact:true}).isVisible())return;
  await confirm.click();
  const overview=character(page);
  if(await overview.isVisible())await overview.getByRole('button',{name:'Back',exact:true}).click();
}
async function cover(page,info,name){
  if(info.project.name==='phone-chromium'){
    const initial=page.viewportSize();
    await page.setViewportSize({width:390,height:720});
    await screenshot(page,info,name+'-390x720');
    await page.setViewportSize(initial);
  }else await screenshot(page,info,name);
}

async function selectWildOpponent(page,{region,templates=['b102'],isolated=false}) {
  await worldView(page);
  await speech(page);
  const picked=await page.evaluate(({region,templates,isolated})=>{
    if(Scene.inHall()||Scene.region()!==region)Scene.load(Scene.towns()[region],region);
    const world=Scene.debug().world;
    const [px,py]=Scene.pos();
    const enemies=world.ents.filter(e=>e.kind==='mon'&&e.r===region&&!e.dead&&e.dying==null&&!e.hidden);
    const hazards=isolated?enemies.filter(e=>Dungeons.combatProfile(e).hostile):[];
    const candidates=enemies.filter(e=>e.inst&&!e.inst.elite&&!e.tutorial&&!e.npcHunter&&templates.includes(e.inst.tpl))
      .filter(e=>hazards.every(h=>Math.hypot(e.x-h.x,e.y-h.y)>10))
      .map(e=>({e,profile:Dungeons.combatProfile(e),distance:Math.hypot(e.x-px,e.y-py)}));
    candidates.sort((a,b)=>a.distance-b.distance);
    for(const {e,profile} of candidates){
      const side=[[e.x-1,e.y],[e.x+1,e.y],[e.x,e.y-1],[e.x,e.y+1]]
        .find(([x,y])=>!world.solid[y*world.w+x]&&!world.occ.has(y*world.w+x)&&Scene.debug().movementClear(x,y,e.x,e.y));
      if(!side)continue;
      Scene.hop(...side);
      // A new spawn receives its combat ID when the live controller sees it.
      // Select this very creature before sending its identity back to the test.
      if(!__bw.Combat.selectTarget(e))continue;
      return {id:e.id,name:e.name,danger:profile.diff,at:[e.x,e.y],
        lifeKey:e.lifeKey,generation:e.lifeGeneration};
    }
    return null;
  },{region,templates,isolated});
  if(!picked)return null;
  expect(picked.id,'the real combat controller assigned a target ID').toBeTruthy();
  await expect.poll(()=>page.evaluate(()=>__bw.Combat.snapshot().target?.id)).toBe(picked.id);
  return picked;
}
async function restAtTavern(page,region){
  const state=await actual(page);
  if(state.hp===state.maxHp)return;
  await worldView(page);
  await page.evaluate(region=>{
    Scene.load(Scene.towns()[region],region);
    const e=Scene.find(e=>e.kind==='tavern'&&e.r===region);
    if(!e)throw Error('Missing tavern in Circle '+region);
    const {map}=Scene.debug();
    const side=[[e.x-1,e.y],[e.x+1,e.y],[e.x,e.y-1],[e.x,e.y+1]]
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&Scene.debug().movementClear(x,y,e.x,e.y));
    if(!side)throw Error('No dry approach to tavern');
    Scene.hop(...side);
  },region);
  await page.waitForFunction(()=>!Scene.find(e=>!e.dead&&(e.combat?.phase==='chase'||e.chase>0||e.engaged)),
    null,{timeout:15000});
  const contact=page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName('Tavern keeper');
  await contact.click();
  await dismiss(page);
  // A resident can walk across the keeper while the world contact is tapped.
  const keeper=page.getByRole('region',{name:'Talk to whom?',exact:true})
    .getByRole('button',{name:'Tavern keeper',exact:true});
  const rest=registeredPage(page,'services.town').getByRole('button',{name:/^A meal and a bed/});
  await expect(keeper.or(rest)).toBeVisible();
  if(await keeper.isVisible())await keeper.click();
  await rest.click();
  await expect.poll(()=>actual(page)).toMatchObject({hp:state.maxHp,gold:state.gold-4*region});
  await expect(registeredPage(page,'services.town')).toBeHidden();
}
async function defeat(page,stats,opponent){
  const before=await actual(page);
  await liveFight(page,stats,null,24,{targetId:opponent?.id});
  const after=await actual(page);
  if(opponent)expect(await page.evaluate(id=>!!Scene.find(e=>e.id===id&&e.kind==='corpse'),opponent.id)).toBe(true);
  expect(after.kills).toBe(before.kills+1);
  expect(after.xp).toBeGreaterThan(before.xp);
  expect(after.ranks).toEqual(before.ranks);
  return after;
}

async function huntAdvice(page,info){
  await worldView(page);
  await page.evaluate(()=>{
    const e=Scene.find(e=>e.kind==='cartographer'&&e.r===1);
    if(!e)throw Error('Missing Tallyport cartographer');
    const {map}=Scene.debug();
    const side=[[e.x-1,e.y],[e.x+1,e.y],[e.x,e.y-1],[e.x,e.y+1]]
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&Scene.debug().movementClear(x,y,e.x,e.y));
    if(!side)throw Error('No clear approach to the Tallyport cartographer');
    Scene.hop(...side);
    __bw.HOST.interact(e);
  });
  await dismiss(page);
  await registeredPage(page,'map.cartographer').getByRole('button',{name:'Where can I hunt?',exact:true}).click();
  const hunting=registeredPage(page,'map.hunting');
  await expect(hunting.getByRole('heading',{name:'Where can I hunt?'})).toBeVisible();
  const advice=(await hunting.innerText()).replace(/\s+/g,' ').trim();
  expect(advice).toContain('Split Weir');
  await cover(page,info,'fresh-waterline-hunt-advice');
  await close(page);
  return advice;
}

test('level progression · compact top bar shows current level XP and opens development',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page), account=fixtureAccount();
  account.main=account.cur=0;
  const actor=fixtureCharacter({name:'Juniper',pos:[320,933],tabs:{bag:1,hero:1,map:1,ledger:1},
    trackedTask:'town.'+require('../../src/town_quests').forTown(1).id},{level:49});
  actor.progression.xp+=2130;
  account.slots[0]=actor;
  await start(page,account);
  await enter(page);
  const badge=development(page);
  await expect(badge).toHaveAccessibleName(/level 49, 1615 XP to go/);
  await expect(badge.locator('.hud-level-progress')).toHaveText('2130/3745');
  const scroll=page.getByRole('button',{name:'Journal',exact:true}).locator('.journal-icon img');
  await expect(scroll).toHaveAttribute('src','art/i/journal.webp');
  await expect.poll(()=>scroll.evaluate(img=>[img.naturalWidth,img.naturalHeight])).toEqual([96,96]);
  const sizes=info.project.name.startsWith('phone')?[[390,720],[375,667],[360,640],[320,568],[720,320],[844,390]]:[[1280,800]];
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>Scene.debug().viewSettled);
    await screenshot(page,info,'meters-'+width+'x'+height);
    const layout=await page.locator('#top').evaluate(top=>{
      const rect=e=>e.getBoundingClientRect();
      const labels=[...top.querySelectorAll('.hud-resource > :first-child,.hud-level > :first-child')];
      const values=[...top.querySelectorAll('.hpbar b, .hud-level-progress i')];
      const bars=labels.map(label=>rect(label.nextElementSibling));
      return {
        height:rect(top).height,
        readable:[...labels,...values].filter(e=>e.scrollWidth>e.clientWidth||e.scrollHeight>e.clientHeight).map(e=>e.textContent),
        aligned:labels.length===4&&labels.every((label,i)=>rect(label).bottom<=bars[i].top&&
          Math.abs(bars[i].top-bars[0].top)<1&&bars[i].height===bars[0].height&&bars[i].right<=rect(top).right),
        blocked:[...top.querySelectorAll('.settings-gear,.calendar-launcher,.hud-level')].flatMap(button=>{
          const r=rect(button);
          if(r.height<44)return [button.className+' too short'];
          return [r.top+1,r.bottom-1].flatMap(y=>{
            const hit=document.elementFromPoint(r.left+r.width/2,y);
            return button.contains(hit)?[]:[button.className+' at '+y+' hit '+(hit?.id||hit?.className)];
          });
        })
      };
    });
    expect(layout.height).toBeLessThanOrEqual(37);
    const shortcuts=page.locator('#nav .nav-destinations');
    await expect(shortcuts.locator('.nav-name:visible')).toHaveCount(0);
    const framed=await shortcuts.locator('button').evaluateAll(buttons=>buttons.filter(button=>{
      const slot=button.querySelector('.slot'), style=getComputedStyle(slot);
      const art=slot.firstElementChild.getBoundingClientRect(), box=button.getBoundingClientRect();
      return getComputedStyle(button).borderTopWidth==='0px'||style.borderTopWidth!=='0px'||
        style.backgroundImage!=='none'||style.boxShadow!=='none'||
        art.height<box.height*.8||art.top<box.top||art.bottom>box.bottom||art.left<box.left||art.right>box.right;
    }).map(button=>button.getAttribute('aria-label')));
    expect(framed).toEqual([]);
    for(const name of ['Bag','Character','Journal','Ledger']){
      const button=shortcuts.getByRole('button',{name,exact:true});
      await expect(button).toBeInViewport({ratio:1});
      await button.click({trial:true});
    }
    if(width<height){
      const actions=await page.locator('#combat-bar').boundingBox(), dock=await shortcuts.boundingBox();
      const stick=await page.locator('.movement-joystick').boundingBox();
      expect(dock.x).toBeGreaterThan(stick.x+stick.width);
      expect(dock.y+dock.height).toBeLessThan(actions.y);
      expect(dock.y+dock.height).toBeGreaterThan(actions.y-12);
    }
    expect(layout).toMatchObject({readable:[],aligned:true,blocked:[]});
  }
  await page.evaluate(xp=>{__bw.S.progression.xp=xp;__bw.render();},Levels.table[49].totalXp);
  await expect(badge).toHaveAccessibleName(/level 50, at level cap/);
  await expect(badge.locator('.hud-level-progress')).toHaveText('MAX');
  await openManual(page);
  await closeRegisteredPage(character(page));
  await expect(badge).toBeFocused();
  expect(errors).toEqual([]);
});

test('level progression · a fresh warrior gains the first level at the Tallyport waterline',async({page},info)=>{
  test.skip(info.project.name!=='phone-chromium','The complete first-level route runs once on the phone profile.');
  test.setTimeout(680000);
  const errors=observeErrors(page);
  await createWarrior(page);
  const fresh=await actual(page);
  expect(fresh).toMatchObject({xp:0,kills:0,ranks:{swords:40,healing:30}});
  expect(await level(page)).toMatchObject({level:1,skill:{spent:70},stat:{spent:120}});
  await expect(development(page)).toHaveAccessibleName(/level 1.*52 XP/);
  expect((await learned(page)).learned).toEqual({});
  const advice=await huntAdvice(page,info);

  const startedAt=Date.now(),stats={queries:0,fights:0},fights=[];
  try {
    while((await level(page)).level===1&&fights.length<70){
      if((await actual(page)).hp<55)await restAtTavern(page,1);
      let target;
      await expect.poll(async()=>{
        target=await selectWildOpponent(page,{region:1,templates:['b102','b103'],isolated:true});
        return Boolean(target);
      },{message:'an isolated waterline creature is available or respawns',timeout:300000,intervals:[1000,4000]}).toBe(true);
      const state=await defeat(page,stats,target);
      fights.push({enemy:target.name,danger:target.danger,lifeKey:target.lifeKey,
        generation:target.generation,xp:state.xp,elapsedMs:Date.now()-startedAt});
      if(fights.length%10===0)console.log('Waterline after '+fights.length+' defeats: '+state.xp+' XP in '+Math.round((Date.now()-startedAt)/1000)+' seconds');
    }
  } finally {
    const report={advice,fights,queries:stats.queries,elapsedMs:Date.now()-startedAt};
    await info.attach('fresh waterline XP',{body:JSON.stringify(report,null,2),contentType:'application/json'});
  }
  expect(fights[0].xp).toBeGreaterThan(0);
  expect(fights.at(-1).xp).toBe(52);
  expect(await level(page)).toMatchObject({level:2,xp:52,skill:{spent:70,unspent:8},stat:{spent:120,unspent:2}});
  await expect(development(page)).toHaveAccessibleName(/level 2/);
  await openManual(page);
  await preview(page,'swords',2);
  expect((await actual(page)).ranks.swords).toBe(40);
  await confirmPoints(page).click();
  expect((await actual(page)).ranks.swords).toBe(42);
  expect((await readSave(page)).worlds[0].slots[0].sk.swords).toBe(42);
  await cover(page,info,'first-earned-level');
  expect(errors).toEqual([]);
});

for(const reducedMotion of ['no-preference','reduce']){
  test('level progression · first earned level guides point investment with '+reducedMotion+' motion',async({page},info)=>{
    test.setTimeout(90000);
    if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
    await page.emulateMedia({reducedMotion});
    const errors=observeErrors(page),account=fixtureAccount();
    account.cur=account.main=0;
    const sword={id:'first-point-sword',name:'Iron Short Sword',slot:'weapon',w:'swords',tier:1,rarity:'common',stats:{dmg:16}};
    const learner=fixtureCharacter({name:'Juniper',inv:[sword],eq:{weapon:sword.id},pos:[320,933]});
    learner.progression.xp=Levels.table[1].totalXp-1;
    account.slots[0]=learner;
    account.slots[1]=fixtureCharacter({name:'Veteran',pos:[320,933]},{level:5});
    await start(page,account);
    await enter(page,1);
    const badge=development(page);
    await expect(badge).toHaveAccessibleName(/level 5/);
    await expect(badge).not.toHaveClass(/first-level-cue/);
    await openManual(page);
    await expect(sheet(page)).not.toContainText('choose Invest and Confirm');
    await returnToRoster(page);
    await enter(page);
    await expect(badge).toHaveAccessibleName(/level 1, 1 XP to go/);
    await expect(badge).not.toHaveClass(/points-available/);
    await expect(badge).not.toHaveClass(/first-level-cue/);
    await badge.evaluate(el=>{
      window.firstLevelBadge=el;
      window.firstLevelStarts=0;
      document.addEventListener('animationstart',event=>{
        if(event.animationName==='first-level-pulse')window.firstLevelStarts++;
      });
    });

    const opponent=await selectWildOpponent(page,{region:1,templates:['b102','b103'],isolated:true});
    expect(opponent).toBeTruthy();
    const state=await defeat(page,{fights:0,queries:0},opponent);
    expect(state).toMatchObject({xp:52,kills:1,ranks:{swords:40}});
    await expect(badge).toHaveAccessibleName(/level 2/);
    await expect(badge).toHaveAccessibleName(/8 skill points and 2 attribute points available/);
    await expect(badge).toHaveClass(/points-available/);
    await expect(badge).toHaveClass(/first-level-cue/);
    const cue=await badge.evaluate(el=>{
      const animation=el.getAnimations().find(a=>a.animationName==='first-level-pulse');
      const style=getComputedStyle(el);
      return {sameNode:el===window.firstLevelBadge,duration:style.animationDuration,outline:style.outlineWidth,
        iteration:animation?.effect.getTiming().iterations};
    });
    expect(cue.sameNode).toBe(true);
    if(reducedMotion==='reduce'){
      expect(cue).toMatchObject({duration:'0s',outline:'2px',iteration:undefined});
      expect(await page.evaluate(()=>window.firstLevelStarts)).toBe(0);
    }else{
      expect(cue).toMatchObject({duration:'3s',outline:'1px',iteration:1});
      await expect.poll(()=>page.evaluate(()=>window.firstLevelStarts)).toBe(1);
      await page.waitForFunction(()=>window.firstLevelBadge.getAnimations().some(a=>
        a.animationName==='first-level-pulse' && a.currentTime>=1200),{},{timeout:3000});
    }
    const profile=info.project.name.startsWith('phone')?'390x720':'1280x800';
    const badgeCapture='first-level-badge-'+profile+'-'+reducedMotion;
    const badgePath=info.outputPath(badgeCapture+'.png');
    await page.screenshot({path:badgePath});
    await info.attach(badgeCapture,{path:badgePath,contentType:'image/png'});

    await page.evaluate(()=>{__bw.render();__bw.render();});
    await expect(badge).toHaveClass(/first-level-cue/);
    expect(await badge.evaluate(el=>el===window.firstLevelBadge)).toBe(true);
    await openManual(page);
    const firstPoints='Stage points, then review your changes.';
    await expect(character(page)).toContainText(firstPoints);
    await expect(badge).not.toHaveClass(/first-level-cue/);
    expect(await page.evaluate(()=>window.firstLevelStarts)).toBe(reducedMotion==='reduce'?0:1);
    await expect(page.locator('#toast')).toBeEmpty();
    await screenshot(page,info,'first-level-development-'+profile+'-'+reducedMotion);
    await preview(page,'swords',1);
    await pointReview(page).getByRole('button',{name:'Back',exact:true}).click();
    await expect(character(page)).toContainText(firstPoints);
    await close(page);
    await openManual(page);
    await expect(character(page)).toContainText(firstPoints);
    await preview(page,'swords',1);
    expect(await level(page)).toMatchObject({skill:{spent:70,unspent:8}});
    expect((await actual(page)).ranks.swords).toBe(40);
    await screenshot(page,info,'first-level-review-'+profile+'-'+reducedMotion);
    await confirmPoints(page).click();
    expect(await level(page)).toMatchObject({skill:{spent:71,unspent:7}});
    await expect(badge).toHaveAccessibleName(/7 skill points and 2 attribute points available/);
    expect((await actual(page)).ranks.swords).toBe(41);
    await expect(character(page)).not.toContainText(firstPoints);
    expect((await readSave(page)).worlds[0].slots[0].seen).toMatchObject({firstLevelCue:'shown',firstPointInvested:true});
    await page.reload();
    await enter(page);
    await expect(badge).toHaveAccessibleName(/level 2/);
    await expect(badge).not.toHaveClass(/first-level-cue/);
    expect(await level(page)).toMatchObject({skill:{spent:71,unspent:7}});
    expect((await actual(page)).ranks.swords).toBe(41);
    await openManual(page);
    await expect(character(page)).not.toContainText(firstPoints);
    expect(errors).toEqual([]);
  });
}

async function investEarlyBuild(page,info){
  await openManual(page);
  await openRank(page,'swords');
  await pointDetail(page).getByRole('spinbutton').fill('1.5');
  await registeredAction(pointDetail(page),'character.command','set-points').click();
  await expect(page.locator('#toast')).toContainText('whole number');
  expect((await actual(page)).ranks.swords).toBe(40);
  await openManual(page);
  await preview(page,'swords',10);
  expect((await actual(page)).ranks.swords).toBe(40);
  await expect(pointReview(page)).toContainText('Invest 10 in Swordsmanship');
  await cover(page,info,'swords-investment-preview');
  await confirmPoints(page).click();
  expect((await actual(page)).ranks.swords).toBe(50);
  await close(page);
  const beforeAttribute=await actual(page);
  await openManual(page);
  await preview(page,'str',2);
  expect((await actual(page)).stats.str).toBe(beforeAttribute.stats.str);
  await expect(pointReview(page)).toContainText(/health/i);
  await confirmPoints(page).click();
  expect(await actual(page)).toMatchObject({
    stats:{str:beforeAttribute.stats.str+2},maxHp:beforeAttribute.maxHp+1,hp:beforeAttribute.hp,
  });
  await close(page);
}

const crossCut={id:'swords.cross-cut',name:'Cross Cut',discipline:'swords'};
async function earnAndEquipSignature(page,info,signature){
  const trainingMenu=await visitDojo(page);
  await trainingMenu.getByRole('button',{name:/^Learn and practice SQL · /}).click();
  const lessons=registeredPage(page,'ledger.lessons.dojo');
  await lessons.getByRole('button',{name:'Technique training · mixed bout',exact:true}).click();
  for(let exchange=1;exchange<=3;exchange++){
    await dismiss(page);
    const write=page.locator('#enc [data-a=qturn]');
    if(await write.isVisible())await write.click();
    await expect(page.locator('#enc #sql')).toBeVisible();
    await page.locator('#enc #sql').fill(await page.evaluate(()=>__bw.Q.task.sql));
    await page.locator('#enc #kb [data-fn=run]').click();
    await expect(page.locator('#enc')).toContainText('You '+exchange+' · specialist 0');
    if(exchange<3)await page.locator('#enc [data-a=learnnext]').click();
  }
  await expect(page.locator('#enc')).toContainText(signature.name);
  expect((await learned(page)).learned).toMatchObject({
    'swords.cross-cut':true,'fencing.stop-thrust':true,'archery.true-shot':true,'magery.frost-dart':true,
  });
  await page.locator('#enc .q-head').getByRole('button',{name:/Leave$/}).click();
  await expect(lessons).toBeVisible();
  await closeRegisteredPage(lessons);
  await page.getByRole('button',{name:'Character',exact:true}).click();
  await dismiss(page);
  const overview=character(page);
  await selectRegisteredSection(overview,'techniques','character.section');
  await registeredAction(overview,'character.inspect',signature.id).click();
  const entry=pointDetail(page);
  const training=await page.evaluate(({id,discipline})=>({
    invested:__bw.S.sk[discipline],required:Techniques.get(id).requirement,
  }),signature);
  expect(training).toEqual({invested:50,required:45});
  await expect(entry).toContainText(new RegExp('Requires .+ '+training.required+' · Dojo 1'));
  const equip=entry.getByRole('button',{name:'Assign to slot 1',exact:true});
  await expect(equip).toBeEnabled();
  await equip.click();
  expect((await learned(page)).equipped[0]).toBe(signature.id);
  await cover(page,info,signature.id.split('.')[1]+'-equipped');
  await worldView(page);
}

async function useSignature(page,info,stats,signature){
  expect(await selectWildOpponent(page,{region:1})).toBeTruthy();
  const attack=page.locator('#combat-bar button[data-id='+JSON.stringify(signature.id)+']');
  await expect(attack).toBeVisible();
  await attack.click();
  await expect(registeredPage(page,'combat').locator('textarea')).toBeVisible();
  const action=await page.evaluate(()=>({id:__bw.F.actionId,sql:__bw.F.task.sql,circle:__bw.F.kc}));
  expect(action).toMatchObject({id:signature.id,circle:0});
  await cover(page,info,signature.id.split('.')[1]+'-live-sql');
  await defeat(page,stats);
  const account=await readSave(page),world=account.worlds[account.world],actor=world.slots[world.cur];
  expect(actor.techniques.equipped[0]).toBe(signature.id);
  expect(actor.sk[signature.discipline]).toBe(50);
}

test('level progression · Circle I training gives a prepared level 5 learner a usable signature',async({page},info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  const account=fixtureAccount();
  account.cur=account.main=0;
  const sword={id:'training-sword',name:'Iron Short Sword',slot:'weapon',w:'swords',tier:1,rarity:'common',stats:{dmg:16}};
  account.slots[0]=fixtureCharacter({name:'Learner',inv:[sword],eq:{weapon:sword.id},pos:[320,933]},
    {level:5});
  await start(page,account);
  await enter(page);
  expect((await learned(page)).learned).toEqual({});
  await investEarlyBuild(page,info);
  await earnAndEquipSignature(page,info,crossCut);
  await useSignature(page,info,{queries:0,fights:0},crossCut);
  expect(errors).toEqual([]);
});

test('level progression · fencing, archery and magery learn their own signatures on separate slots',async({page},info)=>{
  test.skip(info.project.name!=='desktop-chromium','The three additional disciplines run once on the desktop profile.');
  test.setTimeout(240000);
  const errors=observeErrors(page);
  const disciplines=[
    {id:'fencing.stop-thrust',name:'Stop Thrust',discipline:'fencing',path:'thief',gear:'Iron Dagger',character:'Flint'},
    {id:'archery.true-shot',name:'True Shot',discipline:'archery',path:'warrior',gear:'Ash Shortbow',character:'Ash'},
    {id:'magery.frost-dart',name:'Frost Dart',discipline:'magery',path:'mage',gear:'Ash Staff',character:'Iris'},
  ];
  const account=fixtureAccount();
  account.cur=account.main=0;
  disciplines.forEach((d,index)=>{
    const weapon={id:d.discipline+'-starter',name:d.gear,slot:'weapon',w:d.discipline,tier:1,rarity:'common',stats:{dmg:16}};
    account.slots[index]=fixtureCharacter({name:d.character,path:d.path,inv:[weapon],eq:{weapon:weapon.id}},
      {level:5,skills:{[d.discipline]:40,healing:30}});
  });
  await start(page,account);
  for(const [index,signature] of disciplines.entries()){
    await enter(page,index);
    expect((await learned(page)).learned).toEqual({});
    await openManual(page);
    await preview(page,signature.discipline,10);
    await confirmPoints(page).click();
    await close(page);
    await earnAndEquipSignature(page,info,signature);
    await useSignature(page,info,{queries:0,fights:0},signature);
    await returnToRoster(page);
  }
  expect(errors).toEqual([]);
});

test('level progression · a purchased scroll transfers through the household and binds one retraining mode',async({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page);
  const account=fixtureAccount(), world=account.worlds[0];
  world.main=world.cur=0;
  world.slots[0]=fixtureCharacter({name:'Maren',gold:5000,pos:[320,933]},{level:7});
  world.slots[1]=fixtureCharacter({name:'Sable',gold:200},{level:7});
  world.wv=3;
  world.homes=[{id:'retrain-house',name:'Shared home',shape:0,mat:2,r:1,x:420,y:920,w:3,h:2,chest:[]}];
  await start(page,account);
  await enter(page);

  await selectCharge(page,'creation');
  await openRank(page,'str');
  await expect(registeredAction(pointDetail(page),'character.command','set-points')).toBeDisabled();
  await expect(pointDetail(page)).toContainText('different mode');
  expect((await actual(page)).progression.correctionRemaining).toBe(10);
  await selectCharge(page,'creation');
  await preview(page,'healing',3);
  await confirmPoints(page).click();
  expect(await actual(page)).toMatchObject({ranks:{healing:27},progression:{correctionRemaining:7}});
  await close(page);

  await openVendor(page);
  const id=await purchase(page,'retrain');
  await close(page);
  await openHouse(page,'retrain-house');
  await openHouseStorage(page,'retrain-house');
  await registeredAction(registeredPage(page,'estate.storage'),'transfer',id).click();
  expect((await actual(page)).inv.some(item=>item.id===id)).toBe(false);
  const held=await readSave(page);
  expect(held.worlds[0].homes[0].chest.filter(item=>item.id===id)).toHaveLength(1);
  await close(page);
  await returnToRoster(page);
  await enter(page,1);
  await openHouse(page,'retrain-house');
  await openHouseStorage(page,'retrain-house');
  await registeredAction(registeredPage(page,'estate.storage'),'transfer',id).click();
  expect((await actual(page)).inv.filter(item=>item.id===id)).toHaveLength(1);
  expect((await readSave(page)).worlds[0].homes[0].chest).toHaveLength(0);

  await readItem(page,id);
  await preview(page,'swords',3);
  await expect(pointReview(page)).toContainText('Reclaim 3 in Swordsmanship');
  expect((await actual(page)).inv.some(item=>item.id===id)).toBe(true);
  await cover(page,info,'partial-retraining-preview');
  await confirmPoints(page).click();
  const partial=await actual(page);
  expect(partial.inv.some(item=>item.id===id)).toBe(false);
  expect(partial.progression.retraining[id]).toEqual({ownerId:partial.uid,mode:'skills',remaining:7});
  expect(partial.ranks.swords).toBe(37);
  await selectCharge(page,id);
  await openRank(page,'int');
  await expect(registeredAction(pointDetail(page),'character.command','set-points')).toBeDisabled();
  await expect(pointDetail(page)).toContainText('different mode');
  expect((await actual(page)).progression.retraining[id]).toEqual(partial.progression.retraining[id]);

  await page.reload();
  await enter(page,1);
  await selectCharge(page,id);
  await preview(page,'swords',7);
  await confirmPoints(page).click();
  const done=await actual(page);
  expect(done.progression.retraining[id]).toBeUndefined();
  expect(done.ranks.swords).toBe(30);
  expect(done.inv.some(item=>item.id===id)).toBe(false);
  const data=await readSave(page);
  expect(data.worlds[0].slots[0].progression.retraining[id]).toBeUndefined();
  expect(data.worlds[0].homes[0].chest).toHaveLength(0);
  expect(errors).toEqual([]);
});

async function openHouse(page,id){
  await worldView(page);
  const house=await page.evaluate(id=>{
    const home=__bw.A.homes.find(home=>home.id===id);
    if(!home)throw Error('Missing shared home');
    if(Scene.inHall())Scene.load(Scene.towns()[home.r],home.r);
    const e=Scene.debug().world.ents.find(e=>e.kind==='myhome'&&e.hid===id);
    if(!e)throw Error('Shared home has no exterior door');
    const {map}=Scene.debug();
    const at=[[e.x,e.y+1],[e.x+1,e.y],[e.x-1,e.y],[e.x,e.y-1]]
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&Scene.debug().movementClear(x,y,e.x,e.y));
    if(!at)throw Error('House has no clear approach');
    Scene.hop(...at);
    return e.name;
  },id);
  const contact=page.getByRole('button',{name:house,exact:true});
  await contact.click();
  const homeMenu=registeredPage(page,'estate.manage');
  await expect(homeMenu.getByRole('heading',{name:house,exact:true})).toBeVisible();
  return homeMenu;
}

async function openHouseStorage(page,id){
  await registeredAction(registeredPage(page,'estate.manage'),'storage',id).click();
  await expect(registeredPage(page,'estate.storage')).toBeVisible();
}

async function openFarmPlot(page,house,key){
  const home=await openHouse(page,house);
  await registeredAction(home,'farm',house).click();
  await registeredAction(registeredPage(page,'farm'),'open-farm',key).click();
  return registeredPage(page,'farm.plot');
}

test('level progression · item previews show exact tome allowances and why a draught is disabled',async({page},info)=>{
  const errors=observeErrors(page), account=fixtureAccount(), world=account.worlds[0];
  world.main=world.cur=0;
  const tome=Rewards.item('combined',{id:'preview-tome'});
  world.slots[0]=fixtureCharacter({name:'Tome Preview',inv:[tome],tonics:2});
  world.slots[0].hp=Progression.maxHp(world.slots[0]);
  await start(page,account);
  await enter(page);
  await itemSheet(page,tome.id);
  await expect(bagDetail(page)).toContainText('Skill allowance 70 → 80 · Maximum 700');
  await expect(readButton(page)).toBeEnabled();
  expect(await level(page)).toMatchObject({skill:{entitlement:70}});
  await cover(page,info,'tome-and-draught-allowance');
  const {hp,maxHp}=await actual(page);
  expect(hp).toBe(maxHp);
  await bagDetail(page).getByRole('button',{name:'Back',exact:true}).click();
  await liveBag(page).getByRole('button',{name:/^Healing Draught · Quantity 2$/}).click();
  await expect(bagDetail(page)).toContainText('Quantity 2');
  await expect(bagDetail(page).getByRole('button',{name:'Drink'})).toBeDisabled();
  await expect(bagDetail(page)).toContainText('Health is full.');
  expect(await page.evaluate(()=>__bw.S.tonics)).toBe(2);
  expect(errors).toEqual([]);
});

test('level progression · a legitimate level 50 character unlocks ordered tomes without spending rejected items',async({page},info)=>{
  test.setTimeout(200000);
  const errors=observeErrors(page);
  const account=fixtureAccount(),world=account.worlds[0];
  world.main=world.cur=0;
  world.wv=3;
  const sword={id:'cap-keeper-sword',name:'Iron Short Sword',slot:'weapon',w:'swords',tier:1,rarity:'common',stats:{dmg:16}};
  world.slots[0]=fixtureCharacter({name:'Cap keeper',gold:350000,inv:[sword],eq:{weapon:sword.id},pos:[320,933]},
    {level:50,skills:{swords:100,healing:60}});
  await start(page,account);
  await enter(page);
  const base=await actual(page);
  expect(base.progression).toMatchObject({xp:93000,unlockedCap:50,storyClaims:[],xpReceipts:{}});
  expect(await level(page)).toMatchObject({level:50,atCap:true,skill:{entitlement:490}});
  const stats={fights:0,queries:0};
  expect(await selectWildOpponent(page,{region:1})).toBeTruthy();
  await liveFight(page,stats,null,24);
  expect(await actual(page)).toMatchObject({xp:93000,kills:1});

  await openVendor(page,8);
  const combined=[];
  const beforeOvertaking=Math.floor((700-Levels.table.at(-1).ordinarySkills)/10);
  for(let n=0;n<=beforeOvertaking;n++)combined.push(await purchase(page,'combined'));
  const cap60=await purchase(page,'level',2);
  const cap55=await purchase(page,'level');
  const power105=await purchase(page,'mastery',1,'swords');
  await itemSheet(page,cap60);
  await expect(readButton(page)).toBeDisabled();
  await expect(bagDetail(page)).toContainText('Read the next cap tome in order.');
  await itemSheet(page,power105);
  await expect(readButton(page)).toBeDisabled();
  await expect(bagDetail(page)).toContainText('Raise your character level cap');
  expect((await actual(page)).inv.map(i=>i.id)).toEqual(expect.arrayContaining([combined[0],cap60,cap55,power105]));

  await readItem(page,cap55);
  expect(await level(page)).toMatchObject({level:50,xp:93000,atCap:false,unlockedCap:55,skill:{caps:{swords:100}}});
  expect((await actual(page)).inv.some(item=>item.id===cap55)).toBe(false);
  await readItem(page,power105);
  expect(await level(page)).toMatchObject({level:50,skill:{caps:{swords:100},scrollCaps:{swords:105}}});
  expect((await actual(page)).inv.some(item=>item.id===power105)).toBe(false);
  await itemSheet(page,cap60);
  await expect(readButton(page)).toBeDisabled();
  await expect(bagDetail(page)).toContainText('Reach your current cap first.');
  for(const id of combined.slice(0,beforeOvertaking)) {
    await readItem(page,id);
    expect((await actual(page)).inv.some(item=>item.id===id)).toBe(false);
  }
  await readItem(page,combined.at(-1));
  await expect(bagDetail(page).getByRole('heading',{name:'Use this tome now?'})).toBeVisible();
  expect(await level(page)).toMatchObject({skill:{entitlement:620,combinedTomes:13,projectedAt70:700}});
  await cover(page,info,'combined-tome-preview');
  await bagDetail(page).getByRole('button',{name:'Confirm',exact:true}).click();
  expect(await level(page)).toMatchObject({skill:{entitlement:630,combinedTomes:14,projectedAt70:700}});
  const current=await actual(page);
  expect(current.inv.some(i=>combined.includes(i.id))).toBe(false);
  expect(current.inv.filter(i=>i.id===cap60)).toHaveLength(1);
  await worldView(page);
  expect(await selectWildOpponent(page,{region:1})).toBeTruthy();
  const settleArt=waitForWorldRequests(page);
  const postUnlock=await defeat(page,stats);
  expect(postUnlock.xp).toBeLessThan(Levels.table[50].totalXp);
  // Let post-combat world art finish before navigation can cancel it.
  await settleArt();
  await page.reload();
  await enter(page);
  expect(await actual(page)).toMatchObject({xp:postUnlock.xp,progression:{
    unlockedCap:55,combinedTomes:14,skillScrolls:{swords:105},storyClaims:[],
  }});
  expect((await actual(page)).inv.filter(item=>item.advancement).map(item=>item.id)).toEqual([cap60]);
  expect(errors).toEqual([]);
});

test('level progression · an earned tome survives a failed save and can be read once',async({page},info)=>{
  const account=fixtureAccount(), world=account.worlds[0];
  world.main=world.cur=0;
  world.wv=3;
  const earned={version:1,target:55,minutes:240,last:{profession:17}};
  world.slots[0]=fixtureCharacter({
    name:'Endgame farmer',gold:13000,pos:[320,933],advancementGuarantee:earned
  },{level:50,skills:{farming:100}});
  await start(page,account);
  await enter(page);
  await openVendor(page);
  const vendor=registeredPage(page,'dojo.advancement');
  const claim=vendor.getByRole('button',{name:/Earned Level-Cap Tome · 55/});
  await expect(claim).toBeEnabled();
  await cover(page,info,'earned-tome');
  await page.evaluate(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='brasswake.acct.v10')throw new DOMException('fixture','QuotaExceededError');
      return write.call(this,key,value);
    };
    window.restoreAdvancementWrite=()=>{Storage.prototype.setItem=write;};
  });
  await claim.click();
  await expect.poll(()=>level(page)).toMatchObject({unlockedCap:50});
  expect((await readSave(page)).worlds[0].slots[0].advancementGuarantee).toEqual(earned);
  await page.evaluate(()=>window.restoreAdvancementWrite());
  await claim.click();
  await expect.poll(()=>level(page)).toMatchObject({unlockedCap:55});
  await expect(claim).toHaveCount(0);
  const scroll=await purchase(page,'mastery',1,'farming');
  await readItem(page,scroll);
  const saved=(await readSave(page)).worlds[0].slots[0];
  expect(saved.progression).toMatchObject({unlockedCap:55,skillScrolls:{farming:105}});
  expect(saved.inv.some(item=>item.advancement?.kind==='level')).toBe(false);
});

test('level progression · a gated item and an intact scroll retain unique ownership through corpse recovery',async({page})=>{
  test.setTimeout(140000);
  const errors=observeErrors(page);
  const account=fixtureAccount(),world=account.worlds[0];
  world.main=world.cur=0;
  world.wv=3;
  const scroll=Rewards.item('retrain',{id:'corpse-scroll'});
  const armor={id:'corpse-plate',name:'Starsteel Plate Armor',slot:'armor',tier:8,rarity:'common',stats:{def:9},
    equipment:{v:1,material:'starsteel',baseName:'Plate Armor',baseRarity:'common',quality:'standard'}};
  const home={id:'death-house',name:'Shared home',shape:0,mat:2,r:1,x:420,y:920,w:3,h:2,chest:[]};
  world.homes=[home];
  world.slots[0]=fixtureCharacter({name:'Rowan',hp:30,gold:27,inv:[scroll]},
    {level:44,skills:{farming:95}});
  // The invalid worn reference simulates a stale loadout while keeping one legal item.
  world.slots[1]=fixtureCharacter({name:'Kit',gold:16,inv:[armor],eq:{armor:armor.id}});
  await start(page,account);
  await enter(page,1);
  expect(await page.evaluate(()=>__bw.S.eq.armor)).toBeUndefined();
  await itemSheet(page,armor.id);
  const equip=bagDetail(page).getByRole('button',{name:'Equip',exact:true});
  await expect(equip).toBeDisabled();
  await expect(bagDetail(page)).toContainText('Equip at level 32');
  await equip.evaluate(button=>button.click());
  expect(await page.evaluate(()=>__bw.S.eq.armor)).toBeUndefined();
  expect((await actual(page)).inv.filter(item=>item.id===armor.id)).toHaveLength(1);
  await close(page);
  await openHouse(page,'death-house');
  await openHouseStorage(page,'death-house');
  await registeredAction(registeredPage(page,'estate.storage'),'transfer',armor.id).click();
  await close(page);
  await returnToRoster(page);
  await enter(page);

  const kitContents=await page.evaluate(()=>{
    const {A,S}=__bw;
    const w=A.worlds[A.world],home='death-house',f=w.farm||=Farm.create();
    const context={actor:S,worldId:A.world,farm:f};
    const change=intent=>{
      const quote=ProfessionInventory.quote(context,intent);
      const result=ProfessionInventory.apply(context,quote);
      if(!result.ok)throw Error('Could not prepare corpse fixture: '+intent.kind+' '+result.reason);
    };
    const tools={fishing:undefined,field:{...FarmField.tools.hoe,kitId:'field',group:'tools'},
      taming:{...FarmField.tools.crook,kitId:'taming',group:'tools'},
      alchemy:WorkshopKits.starterTool('alchemy'),crafting:WorkshopKits.starterTool('crafting')};
    for(const [kitId,tool] of Object.entries(tools))change({kind:'grant',kitId,tool});
    const pole={store:'tools',id:'starter-pole'};
    if(!ProfessionInventory.select(context,'fishing','pole',pole).ok)throw Error('Could not select the fixture pole');
    change({kind:'add',ref:{store:'farmGoods',id:'seed:oats'},count:80});
    change({kind:'add',ref:{store:'tonics',id:'tonics'},count:2});
    const fish={catchId:'catch-39',id:'channel-herring',massMg:301234,consignment:false};
    change({kind:'add',ref:{store:'catch',id:fish.catchId},count:1,item:fish});
    f.parcels[home]={tiles:{'0,0':{id:Farm.tileId(home,'0,0'),soil:'tilled',
      crop:{id:'glassbell',life:Farm.nextId(f),elapsed:48*60000,care:3}}},furrows:[]};
    if(!__bw.save())throw Error('The mixed-kit corpse fixture could not be saved');
    return {toolIds:Object.values(S.professionInventory.tools).map(row=>row.item.id).sort(),
      lureIds:Object.keys(S.professionInventory.supplies).sort(),tonics:S.tonics,fish,
      seedName:Farm.crops.oats.name+' seed'};
  });
  const lethalPlot=await openFarmPlot(page,'death-house','0,0');
  await expect(lethalPlot).toContainText('30 poison damage');
  await lethalPlot.getByRole('button',{name:'Harvest',exact:true}).click();
  await page.evaluate(()=>{__bw.Q.farmRoll=0;});
  await page.locator('#enc #sql').fill('SELECT -1');
  await page.locator('#enc #kb [data-fn=run]').click();
  await expect(page.locator('#enc')).toContainText('Poison overcame you');
  const death=(await readSave(page)).worlds[0];
  expect(death.slots[0].inv.some(item=>item.id===scroll.id)).toBe(false);
  expect(death.slots[0].remains.profession.entries.filter(entry=>entry.ref.store==='inv'&&entry.item.id===scroll.id)).toHaveLength(1);
  expect(death.homes[0].chest.filter(item=>item.id===armor.id)).toHaveLength(1);
  const dead=death.slots[0], rows=dead.remains.profession.entries;
  expect(Object.values(dead.professionInventory.kits).map(kit=>kit.tier)).toEqual([1,1,1,1,1]);
  expect(dead.professionInventory.kits.fishing.selection).toEqual({});
  expect(Object.keys(dead.professionInventory.tools)).toHaveLength(0);
  expect(Object.keys(dead.professionInventory.supplies)).toHaveLength(0);
  expect(dead.farmGoods['seed:oats']).toBeUndefined();
  expect(dead.tonics).toBe(0);
  expect(dead.fishingRecords.worlds[0].stock[kitContents.fish.catchId]).toBeUndefined();
  expect(rows.filter(row=>row.ref.store==='tools').map(row=>row.ref.id).sort()).toEqual(kitContents.toolIds);
  expect(rows.filter(row=>row.ref.store==='supplies').map(row=>row.ref.id).sort()).toEqual(kitContents.lureIds);
  expect(rows.find(row=>row.ref.store==='tonics').count).toBe(kitContents.tonics);
  expect(rows.find(row=>row.ref.id==='seed:oats').count).toBe(80);
  expect(rows.find(row=>row.ref.id===kitContents.fish.catchId).item).toEqual(kitContents.fish);
  await page.reload();
  await enter(page);
  await page.evaluate(()=>{
    // Reserve 30 of the 100 field units after death so one take can only fit 70.
    const {A,S}=__bw,context={actor:S,worldId:A.world};
    const intent={kind:'add',ref:{store:'farmGoods',id:'seed:carrot'},count:30};
    if(!ProfessionInventory.apply(context,ProfessionInventory.quote(context,intent)).ok||!__bw.save())
      throw Error('Could not reserve room in the recovered Field Satchel');
  });
  const approachRemains=async()=>{
    const target=await page.evaluate(()=>{
      const e=Scene.find(e=>e.kind==='corpse'&&e.mine);
      if(!e)throw Error('Missing restored personal corpse');
      const {map}=Scene.debug();
      const at=[[e.x+1,e.y],[e.x-1,e.y],[e.x,e.y+1],[e.x,e.y-1]]
        .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
      if(!at)throw Error('No clear ground beside remains');
      Scene.hop(...at);
      return [e.x,e.y];
    });
    // Scene.hop starts a new fade and may load regional art. Project the real
    // click only after that view has settled and the player can interact.
    await page.waitForFunction(()=>Scene.debug().viewSettled&&!!document.querySelector('#app:not([inert])'));
    return target;
  };
  await clickWorld(page,await approachRemains(),'corpse');
  const loot=registeredPage(page,'loot');
  const seed=loot.locator('button[data-menu-action="loot.take"]').filter({hasText:kitContents.seedName});
  await expect(seed).toBeVisible();
  const beforeFailedTake=(await readSave(page)).worlds[0].slots[0];
  await page.evaluate(()=>{
    const setItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='brasswake.acct.v10')throw new DOMException('Fixture quota','QuotaExceededError');
      return setItem.call(this,key,value);
    };
    window.restoreCorpseStorage=()=>{Storage.prototype.setItem=setItem;delete window.restoreCorpseStorage;};
  });
  try{
    await seed.click();
    await expect(page.locator('#toast')).toContainText('could not be written');
  }finally{
    await page.evaluate(()=>window.restoreCorpseStorage());
  }
  expect((await readSave(page)).worlds[0].slots[0]).toEqual(beforeFailedTake);
  expect(await page.evaluate(()=>({seeds:__bw.S.farmGoods['seed:oats']??0,
    dropped:__bw.S.remains.profession.entries.find(row=>row.ref.id==='seed:oats').count})))
    .toEqual({seeds:0,dropped:80});

  await seed.click();
  await expect(page.locator('#toast')).toContainText('The rest remains on your body');
  const partial=(await readSave(page)).worlds[0].slots[0];
  expect(partial.farmGoods['seed:oats']).toBe(70);
  expect(partial.remains.profession.entries.find(row=>row.ref.id==='seed:oats').count).toBe(10);
  await page.reload();
  await enter(page);
  await page.evaluate(()=>{
    const {A,S}=__bw,context={actor:S,worldId:A.world};
    const intent={kind:'consume',ref:{store:'farmGoods',id:'seed:carrot'},count:30};
    if(!ProfessionInventory.apply(context,ProfessionInventory.quote(context,intent)).ok||!__bw.save())
      throw Error('Could not free room for the remaining oat seeds');
  });
  await clickWorld(page,await approachRemains(),'corpse');
  await expect(seed).toBeVisible();
  const take=loot.getByRole('button',{name:'Take all',exact:true});
  await expect(take).toBeVisible();
  await take.click();
  expect((await actual(page)).inv.filter(item=>item.id===scroll.id)).toHaveLength(1);
  const after=(await readSave(page)).worlds[0];
  expect(after.slots[0].remains?.profession?.entries.filter(entry=>entry.ref.store==='inv'&&entry.item.id===scroll.id)??[]).toHaveLength(0);
  expect(after.homes[0].chest.filter(item=>item.id===armor.id)).toHaveLength(1);
  const recovered=after.slots[0];
  expect(recovered.remains).toBeNull();
  expect(recovered.farmGoods['seed:oats']).toBe(80);
  expect(recovered.tonics).toBe(kitContents.tonics);
  expect(Object.keys(recovered.professionInventory.tools).sort()).toEqual(kitContents.toolIds);
  expect(Object.keys(recovered.professionInventory.supplies).sort()).toEqual(kitContents.lureIds);
  expect(recovered.professionInventory.kits.fishing.selection).toEqual({});
  expect(recovered.fishingRecords.worlds[0].stock[kitContents.fish.catchId]).toEqual(kitContents.fish);
  expect(errors).toEqual([]);
});

test('level progression · the harvest submitter keeps SQL credit while the carer receives crop XP',async({page})=>{
  test.setTimeout(220000);
  const errors=observeErrors(page), account=fixtureAccount(), world=account.worlds[0];
  const house='crop-credit-house';
  // Rain auto-waters. This test must exercise both manual care commands.
  world.calendar.seed=3;
  expect(require('../../src/world_weather').schedule(world.calendar,1,0)).toEqual([]);
  world.main=world.cur=0;
  world.slots[0]=fixtureCharacter({name:'Carer',uid:'crop-carer',pos:[320,933]});
  world.slots[1]=fixtureCharacter({name:'Harvester',uid:'crop-harvester'});
  const beforeFirstLevel=Levels.table[1].totalXp-1;
  world.slots[0].progression.xp=world.slots[1].progression.xp=beforeFirstLevel;
  world.slots[2]=fixtureCharacter({name:'Capped carer',uid:'crop-capped'},{level:50});
  world.slots[3]=fixtureCharacter({name:'Replacement',uid:'crop-replacement'});
  world.homes=[{id:house,name:'Shared home',shape:0,mat:2,r:1,x:420,y:920,w:3,h:2,chest:[]}];
  world.wv=3;
  await start(page,account);
  await enter(page);
  await page.evaluate(house=>{
    const world=__bw.A.worlds[0], farm=world.farm||=Farm.create();
    const fixtures=[
      ['0,0',6*Farm.minute,0,null],
      ['1,0',12*Farm.minute,2,'crop-capped'],
      ['2,0',12*Farm.minute,2,'crop-deleted'],
    ];
    const tiles=Object.fromEntries(fixtures.map(([key,elapsed,care,carer])=>[
      key,{id:Farm.tileId(house,key),soil:'tilled',crop:{id:'oats',life:Farm.nextId(farm),elapsed,care,carer}}
    ]));
    farm.parcels[house]={tiles,furrows:[]};
    __bw.save();
  },house);

  const plot=key=>openFarmPlot(page,house,key);
  const tending=await plot('0,0');
  await tending.getByRole('button',{name:'Water',exact:true}).click();
  await tending.getByRole('button',{name:'Weed',exact:true}).click();
  await page.evaluate(house=>{
    const farm=__bw.A.worlds[0].farm;
    if(farm.parcels[house].tiles['0,0'].crop.carer!=='crop-carer')throw Error('Real tending must identify the carer');
    Farm.advance(farm,6*Farm.minute,()=>{});
    __bw.save();
  },house);
  await returnToRoster(page);
  await enter(page,1);
  const submission=async key=>{
    const surface=await plot(key);
    await surface.getByRole('button',{name:'Harvest',exact:true}).click();
    const sql=await page.evaluate(()=>__bw.Q.task.sql);
    const query=page.locator('#enc');
    await query.locator('#sql').fill(sql);
    return {sql,run:query.locator('#kb [data-fn=run]'),query};
  };
  const first=await submission('0,0');
  await page.evaluate(()=>{
    const setItem=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='brasswake.acct.v10')throw new DOMException('Fixture quota','QuotaExceededError');
      return setItem.call(this,key,value);
    };
    window.restoreCropStorage=()=>{Storage.prototype.setItem=setItem;};
  });
  await first.run.click();
  await expect(page.locator('#toast')).toContainText('could not be written');
  await page.evaluate(()=>window.restoreCropStorage());
  const xp=async()=>((await readSave(page)).worlds[0].slots.slice(0,4).map(actor=>actor.progression.xp));
  let saved=(await readSave(page)).worlds[0];
  expect(saved.farm.parcels[house].tiles['0,0'].crop.carer).toBe('crop-carer');
  expect(saved.learningHistory?.history.some(row=>row.sql===first.sql)??false).toBe(false);
  expect(await xp()).toEqual([beforeFirstLevel,beforeFirstLevel,Levels.table[49].totalXp,0]);
  expect(saved.slots[0].seen?.firstLevelCue).toBeUndefined();

  await first.run.click();
  await expect(first.query).toContainText('Full result');
  await first.query.locator('[data-a=qleave]').last().click();
  saved=(await readSave(page)).worlds[0];
  expect(saved.farm.parcels[house].tiles['0,0'].crop).toBeNull();
  const transcript=saved.learningHistory.history.filter(row=>row.sql===first.sql);
  expect(transcript).toHaveLength(1);
  expect(transcript[0]).toMatchObject({actor:'crop-harvester',profession:'farming',activity:'crop',
    verdict:'correct',rpg:'success',attempt:1,retry:false,appliedTargets:[],presentation:expect.any(String)});
  const afterCarer=await xp();
  expect(afterCarer[0]).toBeGreaterThan(beforeFirstLevel);
  expect(afterCarer.slice(1)).toEqual([beforeFirstLevel,Levels.table[49].totalXp,0]);
  expect(saved.slots[0].seen.firstLevelCue).toBe('pending');
  expect(saved.slots[1].seen?.firstLevelCue).toBeUndefined();
  await expect(development(page)).not.toHaveClass(/first-level-cue/);

  const atCap=await submission('1,0');
  await atCap.run.click();
  await expect(atCap.query).toContainText('Full result');
  await atCap.query.locator('[data-a=qleave]').last().click();
  expect(await xp()).toEqual(afterCarer);

  const deletedCarer=await submission('2,0');
  await deletedCarer.run.click();
  await expect(deletedCarer.query).toContainText('Full result');
  expect((await readSave(page)).worlds[0].slots[1].seen.firstLevelCue).toBe('pending');
  await expect(development(page)).not.toHaveClass(/first-level-cue/);
  await deletedCarer.query.getByRole('button',{name:'Continue',exact:true}).click();
  const harvestedPlot=registeredPage(page,'farm.plot');
  await expect(harvestedPlot).toContainText('Ready for seed');
  await expect(development(page)).not.toHaveClass(/first-level-cue/);
  expect((await readSave(page)).worlds[0].slots[1].seen.firstLevelCue).toBe('pending');
  await closeRegisteredPage(harvestedPlot);
  await expect(development(page)).toHaveClass(/first-level-cue/);
  const afterDeleted=await xp();
  expect(afterDeleted[1]).toBeGreaterThan(beforeFirstLevel);
  expect(afterDeleted[3]).toBe(0);
  await page.reload();
  await enter(page,1);
  expect(await xp()).toEqual(afterDeleted);
  saved=(await readSave(page)).worlds[0];
  expect(saved.farm.parcels[house].tiles['2,0'].crop).toBeNull();
  expect(saved.learningHistory.history.filter(row=>row.presentation===transcript[0].presentation)).toEqual(transcript);
  await expect(development(page)).not.toHaveClass(/first-level-cue/);
  expect(saved.slots[0].seen.firstLevelCue).toBe('pending');
  expect(saved.slots[1].seen.firstLevelCue).toBe('shown');
  await returnToRoster(page);
  await enter(page,0);
  await expect(development(page)).toHaveAccessibleName(/level 2/);
  await expect(development(page)).toHaveClass(/first-level-cue/);
  expect((await readSave(page)).worlds[0].slots[0].seen.firstLevelCue).toBe('shown');
  expect(errors).toEqual([]);
});
