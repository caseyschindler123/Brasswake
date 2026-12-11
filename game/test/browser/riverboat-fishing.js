
const {test,expect}=require('@playwright/test');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const {waitForSavedCharacter}=require('./intro-helper');
const {observeErrors,screenshot}=require('./flow');
const {fishingPoint,pressTimedHook}=require('./fishing-fixture');

async function placeRiverboat(page, drifting) {
  const account=fixtureAccount(), world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=fixtureCharacter({
    uid:'river-cast-reader', name:'River Cast Reader', pos:[320,933],
    fishingRod:{id:'starter-rod',equipped:true},
  }, {level:5,skills:{swords:40,fishing:20}});
  await page.addInitScript(account=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },account);
  await page.goto('/index.html?visual_test=1');
  await page.getByRole('button',{name:/River Cast Reader/}).click();
  await waitForSavedCharacter(page);
  const setup=await page.evaluate(drifting=>{
    const {S,A}=__bw, {world:m}=Scene.debug();
    const shared=A.worlds[A.world], now=Date.now();
    const hull=PersonalBoats.riverboat.id;
    const boat={id:1,owner:S.uid,world:A.world,bodyId:'central-lake',hull,dock:'central-lake',anchored:true};
    const coastal=PersonalBoats.launchDocks[0];
    const [bx,by,lx,ly]=BoatRoutes.availableBerths(m,coastal,[])[0];
    const other={id:2,owner:S.uid,world:A.world,hull:PersonalBoats.hull,dock:1,x:bx,y:by,heading:0,land:[lx,ly]};
    const reachable=[];
    const profile=(x,y)=>BoatRoutes.waterProfile(m,x,y);
    // Find an open stance near the mapped Kell bend. Test the native seam
    // from a clear downstream lane and ordinary water from the same river.
    for(let y=1316;y<=1364;y++)for(let x=1286;x<=1334;x++){
      const current=BoatRoutes.riverAt(m,x,y);
      if(!current?.riverboatOnly||current.transition||!BoatRoutes.boatPosition(m,{...boat,x,y,heading:0}))continue;
      const [dx,dy]=current.downstream;
      const heading=[0,2,4,6,1,3,5,7].find(h=>BoatRoutes.sailingSkiff(m,boat,x,y,h,[])&&
        (!drifting||BoatRoutes.skiffRouteStep(m,boat,x,y,x+dx*1.6,y+dy*1.6,h,[])));
      if(heading===undefined)continue;
      const waters=[];
      for(let yy=y-5;yy<=y+5;yy++)for(let xx=x-5;xx<=x+5;xx++){
        if(Math.hypot(xx-x,yy-y)<3)continue;
        const water=BoatRoutes.fishableWater(m,{x,y,boatId:boat.id,hull},{x:xx,y:yy});
        if(water?.name==='Kell Inflow')waters.push({...water,x:xx,y:yy,worldId:A.world});
      }
      if(waters.length)reachable.push({x,y,heading,waters});
    }
    if(!reachable.length)throw Error('No legal Kell riverboat stances');
    for(let offset=0;offset<=216000;offset+=6000){
      const at=now+offset;
      for(const {x,y,heading,waters} of reachable){
        const entered={...boat,x,y,heading};
        const patch=FishingCast.patches(S,A.world,waters,profile,at,shared).find(water=>{
          const school=FishingSchools.at(water,entered);
          return water.patchExpires>at+20000&&
            (drifting?school?.id==='kell-cold-bend':!school)&&
            FishingCatalog.eligible({profile:water,access:'boat',skill:20,tackle:'plain',layer:'auto',school,time:.25,method:'hook'}).length;
        });
        if(!patch)continue;
        S.boats={serial:2,active:entered.id,fleet:[entered,other]};
        Scene.load([x,y],6,true);
        if(Scene.piloting()!==entered.id)throw Error('Could not restore the identified riverboat');
        // Confirm the forecast against the occupied hull and the real highlight.
        const clock=Date.now;
        let live;
        try{
          Date.now=()=>at;
          live=Scene.fishingPatchAt(patch.x,patch.y);
        }finally{Date.now=clock;}
        if(live?.patchId!==patch.patchId||
          (FishingSchools.at(live,__bw.HOST.activeBoat())?.id??null)!==(drifting?'kell-cold-bend':null))continue;
        __bw.save();
        return {at,patch:{x:live.x,y:live.y,id:live.patchId,stance:live.stance,cell:live.patchCell},
          fid:Scene.riverFishingQuota(live.x,live.y,Scene.sites()),owner:S.uid,world:A.world};
      }
    }
    throw Error('No active Kell water matched the required school and stance');
  },drifting);
  await page.clock.setSystemTime(setup.at);
  await page.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.debug().map.pending);
  return setup;
}

async function holdFishingLock(page) {
  await page.evaluate(()=>{
    const exclusive=FishingCast.exclusive;
    return new Promise(ready=>{
      void exclusive(()=>new Promise(release=>{
        window.releaseRiverCastLock=release;
        ready();
      }));
      FishingCast.exclusive=callback=>{
        FishingCast.exclusive=exclusive;
        window.riverCastQueued=true;
        return exclusive(()=>{
          const random=Math.random;
          const draws=[.02,.99,.99,0,0,.99,.5,.5,.5,0];
          Math.random=()=>draws.shift()??.99;
          try{return callback();}finally{Math.random=random;}
        });
      };
    });
  });
}

for(const drifting of [false,true])test('riverboat fishing · '+(drifting?'a drifting hull keeps its tapped seam':'an anchored hull can fish ordinary water'),async({page},info)=>{
  const errors=observeErrors(page);
  const {patch,fid,owner,world}=await placeRiverboat(page,drifting);
  expect(fid).toBe('f6-0');
  const nativeTap=({x,y})=>info.project.use.hasTouch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
  const read=()=>page.evaluate(({fid,cell})=>{
    const {S,A,HOST}=__bw, {P}=Scene.debug(), boat=HOST.activeBoat();
    return {cast:FishingCast.get(S,A.world),landing:S.fishingCast?.last,
      debit:S.fishd[fid]?.n||0,spent:A.worlds[A.world].fishingWater?.[cell.join(',')]||0,
      tile:Scene.pos(),pos:[P.fx,P.fy],anchored:boat?.anchored,hold:BoatCargo.view(S,A.world,1)?.entries,
      otherHold:BoatCargo.view(S,A.world,2)?.entries};
  },{fid,cell:patch.cell});

  const original=await page.evaluate(({x,y})=>{
    const water=Scene.fishingPatchAt(x,y), boat=__bw.HOST.activeBoat();
    return {water,school:FishingSchools.at(water,boat)};
  },patch);
  const school=drifting?{id:'kell-cold-bend',kind:'seam',generation:patch.id}:null;
  expect(original.school).toEqual(school);
  expect(original.water).toMatchObject({patchId:patch.id,stance:patch.stance,boatId:1,worldId:world});
  const point=await fishingPoint(page,patch);
  await holdFishingLock(page);
  const before=await read();
  expect(before).toMatchObject({anchored:true,debit:0,spent:0,hold:[],otherHold:[]});
  if(drifting)await page.getByRole('button',{name:'Raise anchor',exact:true}).click();
  await nativeTap(point);
  await page.waitForFunction(()=>window.riverCastQueued,null,{timeout:5000});
  const queued=await read();
  expect(queued).toMatchObject({cast:null,debit:0,spent:0});
  expect(queued.tile).toEqual(patch.stance);
  if(drifting){
    await page.waitForFunction(([x,y])=>Scene.pos().some((n,i)=>n!==[x,y][i]),patch.stance,{timeout:8500});
    expect(await page.evaluate(water=>FishingSchools.at(water,__bw.HOST.activeBoat()),original.water)).toBeNull();
  }
  await page.evaluate(()=>window.releaseRiverCastLock());
  await expect.poll(async()=>({phase:(await read()).cast?.phase,errors})).toEqual({phase:'waiting',errors:[]});
  const paid=await read();
  const id=paid.cast.id;
  expect(id).toBe(world+':'+owner+':cast:1');
  expect(paid.cast).toMatchObject({patch:{id:patch.id,cell:patch.cell},target:{x:patch.x,y:patch.y},
    context:{boatId:1,access:'boat',fid,stance:patch.stance,waterTile:[patch.x,patch.y]},
    candidate:{kind:'bite',market:{version:2}}});
  expect(paid.cast.context.school??null).toEqual(school);
  expect(paid.cast.readyAt-paid.cast.startedAt).toBe(5000);
  expect(paid.debit).toBe(1);
  expect(paid.spent).toBeGreaterThan(0);
  if(drifting)expect(paid.tile).not.toEqual(patch.stance);
  else expect(paid.pos).toEqual(before.pos);

  await nativeTap(point);
  expect((await read()).debit).toBe(1);
  const hook=page.getByRole('button',{name:'Set Hook',exact:true});
  await expect(hook).toBeEnabled({timeout:9000});
  await pressTimedHook(page,page,info.project.use.hasTouch,!drifting&&!info.project.use.hasTouch);
  const land=page.getByRole('button',{name:'Land fish',exact:true});
  await expect(land).toBeVisible();
  const hooked=(await read()).cast;
  expect(hooked.deadline-hooked.activatedAt).toBe(1000);
  expect(hooked).toMatchObject({id,phase:'sql',target:paid.cast.target,patch:paid.cast.patch,
    context:paid.cast.context,candidate:paid.cast.candidate});
  await screenshot(page,info,drifting?'riverboat-drifting-seam-sql':'riverboat-anchored-ordinary-sql');
  await page.locator('#enc #sql').fill(await page.evaluate(()=>__bw.FI.task.sql));
  await land.click();
  await expect.poll(async()=>(await read()).landing?.status).toBe('landed');
  const result=await read();
  expect(result).toMatchObject({debit:1,spent:paid.spent,otherHold:[],landing:{id,grade:'correct',
    landing:{waterTile:[patch.x,patch.y],fid,destination:{access:'boat',owner,world,boatId:1}}}});
  expect(result.landing.landing.school??null).toEqual(school);
  expect(result.hold.filter(entry=>entry.ref.kind==='catch')).toMatchObject([
    {count:1,ref:{item:{boatId:1,id:paid.cast.candidate.id,timed:{castId:id}}}},
  ]);
  expect(errors).toEqual([]);
});

test('rod occupies the normal weapon slot and unequips to fallback combat',async({page},info)=>{
  const errors=observeErrors(page);
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  const account=fixtureAccount(), world=account.worlds[0];
  world.cur=world.main=0;
  const bow={id:'retained-bow',slot:'weapon',name:'Yew Bow',w:'archery',rarity:'common',ic:'bow',tier:1,stats:{precision:7}};
  world.slots[0]=fixtureCharacter({
    name:'Rod Gear Reader',pos:[320,933],inv:[bow],eq:{weapon:bow.id},
    fishingRod:{id:'starter-rod',equipped:true},
  },{level:12,skills:{swords:45,fishing:20}});
  await page.addInitScript(account=>{if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));},account);
  await page.goto('/index.html?visual_test=1');
  await page.getByRole('button',{name:/Rod Gear Reader/}).click();
  await waitForSavedCharacter(page);
  await page.locator('#nav [data-t=bag]').click();
  const slot=page.locator('#view [data-gear-slot=weapon]');
  const gear=page.locator('#sheet');
  const basic=()=>page.evaluate(()=>__bw.Combat.snapshot().actions[0].id);
  await expect(slot).toHaveAttribute('data-id','starter-rod');
  expect(await basic()).toBe('basic.swords');
  await slot.click();
  await expect(gear.locator('[data-item-weight]')).toContainText(await page.evaluate(()=>ItemMass.formatMg(520000)));
  await screenshot(page,info,'rod-in-weapon-slot');
  await gear.getByRole('button',{name:'Take off',exact:true}).click();
  await expect(slot).toHaveAttribute('data-a','bagslot');
  expect(await basic()).toBe('basic.swords');
  await slot.click();
  await gear.locator('[data-id=retained-bow]').click();
  await gear.getByRole('button',{name:'Equip',exact:true}).click();
  await expect(slot).toHaveAttribute('data-id',bow.id);
  expect(await basic()).toBe('basic.archery');
  await page.locator('#view [data-id=starter-rod]').click();
  await gear.getByRole('button',{name:'Equip',exact:true}).click();
  await expect(slot).toHaveAttribute('data-id','starter-rod');
  expect(await basic()).toBe('basic.swords');
  expect(await page.evaluate(()=>__bw.S.inv.find(item=>item.id==='retained-bow')?.stats.precision)).toBe(7);
  expect(errors).toEqual([]);
});
