const {expect}=require('@playwright/test');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const {waitForSavedCharacter}=require('./intro-helper');
const {drivePath}=require('./movement');
const {prepareFishingRod}=require('./first-day-helper');
const {fishingPoint}=require('./fishing-fixture');

async function lakeBank(page){
  const account=fixtureAccount(),world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=fixtureCharacter({name:'Wading Angler',region:4},{level:12,skills:{fishing:35}});
  await page.addInitScript(account=>{
    localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },account);
  await page.goto('/index.html?visual_test=1');
  await page.getByRole('button',{name:'Wading Angler'}).click();
  await waitForSavedCharacter(page);
  await page.evaluate(()=>Scene.hop(1100,1603));
  await page.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.debug().map.pending);
  expect(await page.evaluate(()=>[1101,1102,1103,1104,1105,1106].map(x=>
    WaterLocomotion.mode(WaterLocomotion.sample(Scene.debug().world,x,1603,{}),false))))
    .toEqual(['walk','wade','wade','wade','wade','swim']);
}

// Find an active portion east of the angler, clear of the dock. Forecast
// against the same lake and actor, then require the live highlight and tap.
async function aimFromLake(page){
  await lakeBank(page);
  await prepareFishingRod(page);
  await drivePath(page,[[1104,1603]],false);
  expect(await page.evaluate(()=>Scene.pos())).toEqual([1104,1603]);
  // Eliminate off-screen and HUD-covered targets before selecting a window.
  // Repeat the same native hit test after the scene refreshes its highlights.
  const visible=[];
  for(let y=1600;y<=1606;y++)for(let x=1106;x<=1109;x++){
    if(Math.hypot(x-1104,y-1603)>5)continue;
    if(await fishingPoint(page,{x,y},{allowMiss:true}))visible.push({x,y});
  }
  expect(visible.length).toBeGreaterThan(0);
  const setup=await page.evaluate(visible=>{
    const {S,A}=__bw,world=A.worlds[A.world],clock=world.calendar;
    const calendar={...WorldCalendar.snapshot(clock),seed:clock.seed};
    const candidates=[],fishByTile=new Map(),m=Scene.debug().world;
    for(const {x,y} of visible){
      const target=Scene.fishableWater({x,y});
      if(!target)continue;
      const fish=FishingCatalog.eligible({profile:target,site:target,access:target.access,
        skill:S.sk.fishing,tackle:FishingRecords.equipped(S,A.world),calendar,method:'hook',
        layer:FishingRecords.layer(S,A.world),time:((world.farm?.time||0)%360000)/360000})
        .find(row=>!row.denominator&&row.band<=1);
      if(!fish)continue;
      candidates.push({...target,x,y});
      fishByTile.set(x+','+y,fish);
    }
    const clockNow=Date.now,start=clockNow(),profile=(x,y)=>BoatRoutes.waterProfile(m,x,y);
    for(let offset=0;offset<12*72000;offset+=24000){
      const at=start+offset;
      const patch=FishingCast.patches(S,A.world,candidates,profile,at,world)
        .find(w=>w.patchExpires>at+20000);
      if(!patch)continue;
      const {x,y,patchId}=patch,{id,name}=fishByTile.get(x+','+y);
      // Keep the running animation clock and its target cache on their
      // original time base. Only shift the wall clock for this isolated page.
      Date.now=()=>clockNow()+offset;
      if(Scene.fishingPatchAt(x,y)?.patchId===patchId)return {x,y,patchId,id,name};
      Date.now=clockNow;
    }
    throw Error('No active Central Lake portion among '+candidates.length+' eligible tiles');
  },visible);
  const handle=await page.waitForFunction(({x,y,patchId})=>Scene.fishingTargets()
    .find(t=>t.x===x&&t.y===y&&t.patchId===patchId),setup);
  const target=await handle.jsonValue();
  await handle.dispose();
  await fishingPoint(page,target);
  return {target,id:setup.id,name:setup.name};
}

module.exports={lakeBank,aimFromLake};
