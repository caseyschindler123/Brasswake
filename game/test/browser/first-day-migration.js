const {test,expect}=require('@playwright/test');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const {observeErrors,waitForWorldRequests}=require('./flow');
const {advanceToPassage,beginnerFight,speech,visit}=require('./first-day-helper');
const {waitForSavedCharacter}=require('./intro-helper');

const oldWeapon={id:'old-blade',slot:'weapon',w:'swords',name:'Iron Sword',ic:'w_swords_0',rarity:'common',tier:1,stats:{dmg:5}};
function legacySlot(gd,fields={}) {
  return fixtureCharacter({
    name:'Harbor Reader',gd,tut:gd>=15?3:gd>=5?2:1,gold:55,
    g:gd>=15?'done':undefined,prologue:{v:1,phase:'done',named:true,origin:'sunspire',tools:['world','bag','map','hero','ledger']},
    met:{'1.0':1},seen:{'intro.practice':1,bag:1,shop:1,loot:1,hero:1},
    pages:{a1:1},inv:[oldWeapon],eq:{weapon:oldWeapon.id},food:{loaf:1},...fields,
  });
}
async function install(page,slots) {
  const settle=waitForWorldRequests(page), backdrops=new Set();
  page.on('requestfinished',request=>{
    const path=new URL(request.url()).pathname;
    if(/\/art\/bg\/S0[123]\.jpg$/.test(path))backdrops.add(path);
  });
  const account=fixtureAccount(), world=account.worlds[0];
  world.main=world.cur=0;
  slots.forEach((slot,i)=>world.slots[i]=slot);
  await page.addInitScript(account=>{
    const key='brasswake.acct.v10';
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },JSON.parse(JSON.stringify(account)));
  await page.goto('/index.html?visual_test=1');
  return async()=>{
    await expect.poll(()=>backdrops.size,{timeout:45000}).toBe(3);
    // Stop new scene artwork requests before draining requests for this reload.
    await page.evaluate(()=>Scene.pause());
    await settle();
    backdrops.clear();
    await page.reload();
  };
}
async function enter(page,index=0) {
  await page.locator('#title [data-a=playslot][data-i="'+index+'"]').click();
  await waitForSavedCharacter(page);
}
async function kit(page) {
  return page.evaluate(()=>({
    ids:__bw.S.inv.map(i=>i.id),equipped:__bw.S.eq.weapon,gift:__bw.S.gk||null,
    bread:__bw.S.food.loaf||0,gd:__bw.S.gd,
  }));
}

test('first-day migration · a saved first fight starts the gull hunt and a retired guide stays retired',async({page})=>{
  test.setTimeout(240000);
  const errors=observeErrors(page);
  const retiredGift={...oldWeapon,id:'received-blade',rarity:'uncommon',stats:{dmg:12}};
  const reload=await install(page,[legacySlot(4),legacySlot(15,{
    name:'Retired Reader',uid:'retired-reader',gk:retiredGift.id,inv:[retiredGift],eq:{weapon:retiredGift.id},
  })]);
  await enter(page);
  const hunt=()=>page.evaluate(()=>({
    gd:__bw.S.gd,gulls:__bw.S.firstDay?.gulls,stage:__bw.S.firstDay?.stage,
    weapon:__bw.S.eq.weapon,bread:__bw.S.food.loaf,gift:__bw.S.gk||null,
  }));
  const before={gd:4,gulls:0,stage:'hunt',weapon:oldWeapon.id,bread:1,gift:null};
  await expect.poll(hunt).toEqual(before);
  await reload();await enter(page);
  expect(await hunt()).toEqual(before);
  await reload();await enter(page,1);
  const retired=await kit(page);
  expect(retired).toEqual({ids:[retiredGift.id],equipped:retiredGift.id,gift:retiredGift.id,bread:1,gd:15});
  expect(await page.evaluate(()=>!!Scene.guideEnt())).toBe(false);
  await reload();await enter(page,1);
  expect(await kit(page)).toEqual(retired);
  expect(await page.evaluate(()=>!!Scene.guideEnt())).toBe(false);
  expect(errors).toEqual([]);
});

test('first-day migration · a previously issued weapon in the bank remains a single gift',async({page})=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  const gift={...oldWeapon,id:'banked-gift',name:'Iron Flanged Mace',rarity:'uncommon',stats:{dmg:17}};
  const reload=await install(page,[legacySlot(6,{gk:gift.id,bank:{gold:0,items:[gift]},food:{loaf:3}})]);
  await enter(page);
  const original={gd:6,ids:[oldWeapon.id],equipped:oldWeapon.id,gift:gift.id,bread:3};
  expect(await kit(page)).toEqual(original);
  expect(await page.evaluate(()=>__bw.S.bank.items.map(item=>item.id))).toEqual([gift.id]);
  await reload();await enter(page);
  expect(await kit(page)).toEqual(original);
  expect(await page.evaluate(()=>__bw.S.bank.items.map(item=>item.id))).toEqual([gift.id]);
  await expect(page.locator('#say .say-name')).toContainText('Tamsin');
  await speech(page,'#say [data-a=legacytraining]');
  expect(await kit(page)).toEqual({...original,gd:8});
  expect(await page.evaluate(()=>__bw.S.bank.items.map(item=>item.id))).toEqual([gift.id]);
  expect(errors).toEqual([]);
});

test('first-day migration · saved loot advances to the existing gift, sale and dojo-return steps exactly once',async({page})=>{
  test.setTimeout(300000);
  const errors=observeErrors(page);
  const key='1:harbor-rat:0',body={x:1023,y:2075,r:1,name:'Wharf Rat, dead',
    inst:{tpl:'b101',elite:false},loot:{meat:1,items:[],scrolls:[],mats:{}},until:Date.now()+300000};
  const reload=await install(page,[legacySlot(5,{pos:[1023,2075],surfaceBodies:{[key]:body}})]);
  await enter(page);
  expect((await kit(page)).gd).toBe(5);
  expect((await kit(page)).gift).toBe(null);
  // The guide can stand over this historical body. Select the restored record
  // explicitly in this migration fixture, then collect and sell through the UI.
  await page.evaluate(key=>{
    const body=Scene.find(entity=>entity.bodyKey===key);
    if(!body||body.kind!=='corpse')throw Error('Missing saved Wharf Rat corpse');
    __bw.HOST.interact(body);
  },key);
  await page.locator('[data-a=lootall]').click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.gd)).toBe(6);
  const received=await kit(page);
  expect(received.gift).toBeTruthy();
  expect(received.ids).toEqual([oldWeapon.id,received.gift]);
  expect(received.bread).toBe(3);
  await reload();await enter(page);
  expect(await kit(page)).toEqual(received);

  await speech(page);
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  const coach=page.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  await page.locator('[data-a=item][data-id="'+received.gift+'"]').click();
  await page.locator('[data-a=equip]').click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.gd)).toBe(7);
  await expect(page.locator('#say')).toContainText('old weapon');
  await speech(page);
  await visit(page,'stallkeep',{fixture:false,steps:0,queries:0},{r:1});
  await page.locator('#sheet [data-a=sellcommon]').click();
  await page.locator('#sheet [data-a=sellpick][data-id="'+oldWeapon.id+'"]').click();
  await page.locator('#sheet [data-a=sellconfirm]').click();
  await expect.poll(()=>page.evaluate(()=>__bw.S.gd)).toBe(8);
  expect(await kit(page)).toEqual({gd:8,ids:[received.gift],equipped:received.gift,gift:received.gift,bread:3});
  // The post-sale conversation can start an image request after a quiet drain.
  const followUp=page.locator('#say:not([hidden])');
  await expect(followUp.locator('.say-name b')).toHaveText('Tamsin');
  await expect(followUp.locator('#say-text')).toContainText('Odalys said');
  const portrait=followUp.locator('img.say-port[src="art/p/named/tamsin.webp"]');
  await expect.poll(()=>portrait.evaluateAll(images=>images.some(img=>img.complete&&img.naturalWidth>0)),
    {message:'Tamsin’s post-sale portrait is loaded'}).toBe(true);
  await reload();await enter(page);
  expect((await kit(page)).gd).toBe(8);
  expect(await page.evaluate(()=>ReidLessons.state(__bw.S).active||null)).toBe(null);
  expect(errors).toEqual([]);
});

const guidedState=page=>page.evaluate(()=>{
  const actor=__bw.S,day=actor.firstDay;
  return {stage:day.stage,gulls:day.gulls,oldWeapon:day.oldWeapon,sold:day.sold||false,
    pending:FirstDay.trackedObjectives(actor,{isMain:true}).tamsinPending};
});
async function talkToGuide(page,stats) {
  if(!await page.locator('#say').isVisible())await visit(page,'guide',stats);
  await expect(page.locator('#say .say-name')).toContainText('Tamsin');
}
async function previewSale(page,id,stats) {
  await visit(page,'stallkeep',stats,{r:1});
  await page.locator('#sheet [data-a=sellcommon]').click();
  await page.locator('#sheet [data-a=sellpick][data-id="'+id+'"]').click();
  await expect(page.locator('#sheet')).toContainText('Review this sale');
}

test('first-day receipts · an earned third gull remains ready after reload and only a confirmed old-weapon sale advances',async({page})=>{
  test.setTimeout(300000);
  const errors=observeErrors(page);
  const spare={...oldWeapon,id:'other-blade',name:'Spare Iron Sword'};
  const state={version:1,stage:'hunt',gulls:2,oldWeapon:oldWeapon.id,dojoReturn:true,directions:true,approach:true};
  // This save is from immediately after two shore kills, while both lives are still respawning.
  const shoreLifePrefix='wild:1:994:2129::b102:0:';
  const respawnAt=Date.now()+240000;
  const combatLives=Object.fromEntries([0,1].map(slot=>[shoreLifePrefix+slot,{generation:0,guidedGull:true,respawnAt}]));
  const lastLife=shoreLifePrefix+2;
  const reload=await install(page,[legacySlot(4,{
    pos:[995,2127],stats:{kills:2},firstDay:state,combatLives,inv:[oldWeapon,spare],
  })]);
  await enter(page);
  expect(await guidedState(page)).toMatchObject({stage:'hunt',gulls:2,pending:false});
  const gulls=await page.evaluate(()=>Scene.ents().filter(e=>e.terr?.starterGulls&&FirstDay.gull(e)).map(e=>e.lifeKey));
  expect(gulls).toEqual([lastLife]);
  const stats={fixture:false,steps:0,queries:0,solveVisibleFight:beginnerFight};
  const targetId=await visit(page,'mon',stats,{r:1,species:'b102',lifeKey:lastLife});
  await beginnerFight(page,stats,{targetId,preserveDialogue:true});
  expect(await page.evaluate(life=>__bw.S.combatLives[life],lastLife)).toMatchObject({generation:0,guidedGull:true});
  await expect(page.locator('#say [data-a=firstdayadvance][data-step=reward]')).toBeVisible();
  const pending={stage:'reward',gulls:3,oldWeapon:oldWeapon.id,sold:false,pending:true};
  expect(await guidedState(page)).toEqual(pending);
  expect((await kit(page)).gift).toBe(null);
  await reload();await enter(page);
  expect(await guidedState(page)).toEqual(pending);
  expect((await kit(page)).gift).toBe(null);
  await talkToGuide(page,stats);
  await speech(page,'#say [data-a=firstdayadvance][data-step=reward]');
  const received=await kit(page);
  expect(received.gift).toBeTruthy();
  expect(received.bread).toBe(3);
  expect(received.ids.filter(id=>id===received.gift)).toHaveLength(1);
  await reload();await enter(page);
  expect(await kit(page)).toEqual(received);
  expect((await guidedState(page)).pending).toBe(true);
  await expect(page.getByRole('button',{name:'Open my bag',exact:true})).toBeVisible();
  await speech(page,'#say [data-a=firstdayadvance][data-step=equip]');
  expect((await guidedState(page)).pending).toBe(false);

  const coach=page.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  await page.locator('[data-a=item][data-id="'+received.gift+'"]').click();
  await page.locator('[data-a=equip]').click();
  await talkToGuide(page,stats);
  await speech(page,'#say [data-a=firstdayadvance][data-step=sell]');
  await previewSale(page,oldWeapon.id,stats);
  await page.getByRole('button',{name:'Keep my items',exact:true}).click();
  expect((await kit(page)).ids).toContain(oldWeapon.id);
  expect(await guidedState(page)).toMatchObject({stage:'sell',sold:false});

  await previewSale(page,spare.id,stats);
  await page.locator('#sheet [data-a=sellconfirm]').click();
  await expect.poll(async()=>(await kit(page)).ids.includes(spare.id)).toBe(false);
  expect((await kit(page)).ids).toContain(oldWeapon.id);
  expect(await guidedState(page)).toMatchObject({stage:'sell',sold:false});
  await previewSale(page,oldWeapon.id,stats);
  await page.locator('#sheet [data-a=sellconfirm]').click();
  await expect.poll(async()=>(await guidedState(page)).stage).toBe('introduction');
  expect(await guidedState(page)).toMatchObject({sold:true,pending:true});
  expect((await kit(page)).ids).toContain(received.gift);
  expect((await kit(page)).bread).toBe(3);
  expect(errors).toEqual([]);
});

test('first-day receipts · stored and lost old weapons each have a continuation with no replacement sale or gear',async({page})=>{
  test.setTimeout(180000);
  const errors=observeErrors(page),gift={...oldWeapon,id:'gift',rarity:'uncommon',stats:{dmg:17}};
  const state={version:1,stage:'sell',gulls:3,oldWeapon:oldWeapon.id,saleDirections:true,dojoReturn:true,directions:true,approach:true};
  const slots=['Stored','Lost'].map((name,i)=>legacySlot(7,{
    name,uid:'guide-'+name.toLowerCase(),pos:[980,2112],bank:{items:i?[]:[oldWeapon],gold:0},gold:55,
    gk:gift.id,inv:[gift],eq:{weapon:gift.id},food:{loaf:3},firstDay:{...state},
  }));
  const reload=await install(page,slots);
  const stats={fixture:false,steps:0,queries:0};
  for(const i of [0,1]) {
    if(i)await reload();
    await enter(page,i);
    expect((await guidedState(page)).pending).toBe(true);
    await talkToGuide(page,stats);
    await advanceToPassage(page,i?'lost it':'in the bank');
    await speech(page,'#say [data-a=firstdayadvance][data-step=missing]');
    expect(await guidedState(page)).toMatchObject({stage:'introduction',sold:false,pending:true});
    expect(await kit(page)).toMatchObject({ids:[gift.id],equipped:gift.id,gift:gift.id,bread:3});
    expect(await page.evaluate(()=>__bw.S.bank.items.map(item=>item.id))).toEqual(i?[]:[oldWeapon.id]);
    expect(await page.evaluate(()=>__bw.S.gold)).toBe(55);
  }
  expect(errors).toEqual([]);
});
