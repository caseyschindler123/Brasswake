const {test,expect}=require('@playwright/test');
const {collectSatchel}=require('./satchel-helper');
require('./menu-foundation');
require('./menu-gallery');
const {screenshot,observeErrors}=require('./flow');
const {openRequiredBasic,waitForRequiredBasic,submitCombatQuery}=require('./dungeon-helper');
const {registeredPage}=require('./menu-helpers');
async function open(page,seed=1){await page.goto('/__dev/game?visual_test=1&seed='+seed);await page.waitForFunction(()=>window.Dev||document.documentElement.dataset.devError,null,{timeout:45000});expect(await page.evaluate(()=>document.documentElement.dataset.devError)).toBeUndefined();}
test('developer commands prepare real gear, skills, monsters and reset without leaking storage',async({page},info)=>{
  const errors=observeErrors(page);await page.goto('/__health');await page.evaluate(()=>localStorage.setItem('player-sentinel','keep'));
  await open(page);
  const initial=await page.evaluate(()=>Dev.snapshot());
  const result=await page.evaluate(()=>{Dev.skills({swords:60});Dev.attributes({str:75,dex:75,int:75});Dev.resources({gold:1234});const item=Dev.grant({weapon:'swords'});const ids=Dev.spawn({monster:'b102',count:2});return {item,ids,state:Dev.snapshot()};});
  expect(result.state.hero.sk.swords).toBe(60);expect(result.state.hero.gold).toBe(1234);expect(result.state.hero.eq.weapon).toBe(result.item.id);expect(result.ids).toHaveLength(2);
  await screenshot(page,info,'developer-arena');
  await page.evaluate(()=>Dev.battle(Dev.snapshot().spawned[0].id));await expect(page.locator('#combat-bar')).toBeVisible();
  await openRequiredBasic(page,page.locator('#combat-bar [data-id="basic.swords"]'));const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  await submitCombatQuery(page,'SELECT -987654321 AS unrelated_result');
  await page.locator('#combat-result [data-a=combatdetails]').click();
  const details=registeredPage(page,'combat.details');
  await expect(details.locator('.query-power')).toContainText('0% power');
  const reset=await page.evaluate(()=>Dev.reset(1));expect(reset.hero.gold).toBe(initial.hero.gold);expect(reset.spawned).toEqual([]);expect(reset.fight).toBeNull();
  await page.goto('/__health');expect(await page.evaluate(()=>localStorage.getItem('player-sentinel'))).toBe('keep');expect(await page.evaluate(()=>typeof window.Dev)).toBe('undefined');expect(errors).toEqual([]);
});
test('developer building and travel use real geometry and reject invalid setup',async({page},info)=>{
  await open(page);await page.evaluate(()=>Dev.teleport({region:2}));expect(await page.evaluate(()=>__bw.S.region)).toBe(2);
  for(const command of [()=>Dev.skills({swords:999}),()=>Dev.spawn({monster:'unknown'}),()=>Dev.teleport({region:0}),()=>Dev.grant({slot:'unknown'})]){
    expect(await page.evaluate(source=>{try{(0,eval)('('+source+')')();return false;}catch{return true;}},command.toString())).toBe(true);
  }
  await page.evaluate(()=>Dev.building({region:2,shape:'courtyard'}));await expect(page.locator('#dev-building-preview canvas').first()).toBeVisible();await screenshot(page,info,'developer-building');
  const roof=await page.locator('#dev-building-preview canvas').evaluate(c=>c.toDataURL());await page.getByRole('button',{name:'Toggle roof'}).click();expect(await page.locator('#dev-building-preview canvas').evaluate(c=>c.toDataURL())).not.toBe(roof);
  await page.getByRole('button',{name:'Close building preview'}).click();await page.evaluate(()=>Dev.teleport({region:1,dungeon:1}));expect(await page.evaluate(()=>Scene.inDungeon())).toBeTruthy();await page.evaluate(()=>Dev.reset());
});
test('developer panel exposes the same commands with an isolated ready character',async({page},info)=>{
  await page.goto('/__dev');await expect(page.locator('#status')).toContainText('Ready.',{timeout:45000});await page.locator('[data-command=grant]').click();await expect(page.locator('#status')).toContainText('grant completed');await screenshot(page,info,'developer-panel');
});
module.exports={open};

test('natural wildlife and hostile rewards survive real victories and collection',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);await open(page,17);
  const lootRoll=.01;
  expect(await page.evaluate(roll=>[
    AdvancementRewards.roll('combat',2,roll),
    AdvancementRewards.roll('combat',3,.079999),
    AdvancementRewards.roll('combat',3,.08),
  ],lootRoll)).toEqual([null,'retrain',null]);
  const inventory=()=>page.evaluate(()=>({gold:__bw.S.gold,meat:__bw.S.meat||0,
    hide:__bw.S.mats.hide||0,ids:__bw.S.inv.map(item=>item.id)}));
  let leaderPurse;
  // Play the surface encounters in one seeded world. The bandit must face
  // an available scroll before the wolf consumes it. Reset before the dungeon
  // so the leader's cooldown cannot mask an incorrect rat reward.
  for(const scenario of ['gull','bandit','wolf-leader','wolf-repeat','dungeon-rat']){
    await page.evaluate(async scenario=>{
      if(scenario==='dungeon-rat')await Dev.reset(17);
      if(scenario==='gull'||scenario==='dungeon-rat'){
        __bw.A.cmds=Object.fromEntries(Object.keys(Content.CMDS).map(k=>[k,2]));__bw.S.pages.h1=1;Dev.skills({swords:100,tactics:100,anatomy:100});Dev.attributes({str:100,dex:100,int:25});Dev.resources({hp:Progression.maxHp(__bw.S)});Dev.grant({weapon:'swords',rarity:'legendary',tier:8});
      }
      if(scenario==='dungeon-rat'){
        Dev.teleport({region:1,dungeon:0});const e=Scene.find(e=>e.species==='d11'&&e.kind==='mon');if(!e)throw Error('Missing dungeon rat');window.lootTarget=e;__bw.DP.fight(e);
      }else{
        const id=Dev.spawn({monster:scenario==='gull'?'b102':scenario==='bandit'?'b401':'b403'})[0];
        if(scenario.startsWith('wolf-')){
          const e=Scene.find(e=>e.id===id);
          // Each spawned leader is a new life in the same lair.
          delete e.lifeKey;delete e.practiceLife;delete e.terr;
          Object.assign(e.inst,{lk:'l24',lead:1,lair:'loot-regression',elite:true});
        }
        window.lootTarget=Scene.find(e=>e.id===id);Dev.battle(id);
      }
      const e=window.lootTarget,m=Scene.debug().map;const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));if(!at)throw Error('No clear loot-test approach');Scene.hop(...at);__bw.Combat.selectTarget(e);
    },scenario);
    if(scenario==='bandit')await expect(page.locator('#combat-bar [data-id=steal]')).toBeVisible();else {
      await expect(page.locator('#combat-bar [data-id=steal]')).toHaveAttribute('aria-disabled','true');
      expect(await page.evaluate(()=>__bw.Combat.begin('steal'))).toBe(false);
      expect(await page.evaluate(()=>__bw.F)).toBeNull();
    }
    const receiptBefore=await page.evaluate(()=>{
      const orders=__bw.A.worlds[__bw.A.world].advancementOrders;
      return {readyAt:orders?.nextReceipt?.combat||0,work:orders?.work?.combat||0};
    });
    if(scenario!=='wolf-repeat')expect(receiptBefore.work).toBeGreaterThanOrEqual(receiptBefore.readyAt);
    const attack=page.locator('#combat-bar [data-id="basic.swords"]');
    await expect(attack).toHaveAttribute('aria-disabled','false');
    await openRequiredBasic(page,attack);
    // Use the encounter's reward circle. The arena itself can be in a different region.
    const tier=await page.evaluate(()=>__bw.F.r);
    await page.evaluate(roll=>{
      window.lootRoll=Math.random;
      // Use the same low reward rolls for graded and automatic victory.
      // Distinct draws still give generated items distinct IDs.
      Math.random=()=>{
        window.lootDraw=(window.lootDraw||0)+1;
        return roll+window.lootDraw/100000000;
      };
    },lootRoll);
    try{
      for(let n=0;n<20;n++){
        if(n>0&&!await waitForRequiredBasic(page,attack,{allowVictory:true}))break;
        const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
        await submitCombatQuery(page,await page.evaluate(()=>__bw.F.task.sql));
        await page.waitForFunction(()=>__bw.LB?.victory||(__bw.F&&!__bw.F.busy));
        if(await page.evaluate(()=>!!__bw.LB?.victory))break;
      }
    }finally{await page.evaluate(()=>{Math.random=window.lootRoll;delete window.lootRoll;});}
    expect(await page.evaluate(()=>__bw.LB?.e===window.lootTarget && !!__bw.LB.e.dead)).toBe(true);
    const before=await inventory();
    const {loot,elite,readyAt}=await page.evaluate(()=>({loot:__bw.LB.e.loot,
      elite:!!__bw.LB.e.inst?.elite,readyAt:__bw.A.worlds[__bw.A.world].advancementOrders?.nextReceipt?.combat||0}));
    const gear=loot.items.filter(item=>!item.advancement);
    const advancement=loot.items.filter(item=>item.advancement);
    if(scenario==='wolf-leader'){
      expect(tier).toBeGreaterThanOrEqual(3);
      expect(elite).toBe(true);
      expect(receiptBefore.work).toBeGreaterThanOrEqual(receiptBefore.readyAt);
      expect(readyAt-receiptBefore.work).toBeGreaterThanOrEqual(12*60000);
      expect(advancement).toHaveLength(1);
      expect(advancement[0]).toMatchObject({name:'Retraining Scroll',slot:'advancement',advancement:{kind:'retrain',tier:1}});
    }else{
      expect(advancement).toEqual([]);
      expect(readyAt).toBe(receiptBefore.readyAt);
      if(scenario==='wolf-repeat'){
        expect(elite).toBe(true);
        expect(tier).toBeGreaterThanOrEqual(3);
        expect(receiptBefore.work).toBeLessThan(receiptBefore.readyAt);
      }
    }
    if(scenario==='gull'){
      expect(loot).toMatchObject({gold:0,items:[],scrolls:[],mats:{}});
      expect(loot.sigils).toBeUndefined();expect(loot.hide).toBeUndefined();
      expect(loot.meat).toBeGreaterThan(0);
    }else{
      expect(loot.gold).toBeGreaterThan(0);
      expect(gear).toHaveLength(scenario==='wolf-leader'?2:1);
    }
    if(scenario.startsWith('wolf-'))expect(loot.hide).toBe(3);
    if(scenario==='wolf-leader')leaderPurse=loot.gold;
    if(scenario==='wolf-repeat')expect(loot.gold).toBeLessThan(leaderPurse);
    if(scenario==='dungeon-rat')expect(loot.hide).toBe(1);
    const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
    const satchel=registeredPage(page,'loot');
    await expect(satchel.locator('.satchel-leather')).toBeVisible();
    await expect(page.locator('#toast > div')).toHaveCount(0);
    await screenshot(page,info,'creature-loot-'+scenario);
    await collectSatchel(satchel);
    const after=await inventory(), lootIds=loot.items.map(item=>item.id);
    if(scenario==='gull')expect(after.gold-before.gold).toBe(0);else expect(after.gold-before.gold).toBeGreaterThan(0);
    expect(after.meat-before.meat).toBe(loot.meat||0);expect(after.hide-before.hide).toBe(loot.hide||0);
    expect(new Set(lootIds).size).toBe(lootIds.length);
    expect(after.ids.filter(id=>!before.ids.includes(id)).sort()).toEqual(lootIds.sort());
    if(scenario==='wolf-leader'){
      const scrollId=advancement[0].id;
      expect(after.ids.filter(id=>id===scrollId)).toHaveLength(1);
      expect(await page.evaluate(()=>({empty:!!lootTarget.empty,left:lootTarget.loot}))).toEqual({empty:true,left:{}});
      await page.evaluate(()=>__bw.HOST.interact(lootTarget));
      await expect(page.locator('#toast')).toContainText('Picked clean');
      await expect(satchel).toBeHidden();
      await expect(satchel.locator('[data-menu-action="loot.takeAll"]')).toHaveCount(0);
      expect(await inventory()).toEqual(after);
    }
  }
  expect(errors).toEqual([]);
});
