
const {test,expect}=require('@playwright/test');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const {waitForSavedCharacter}=require('./intro-helper');
const {observeErrors,screenshot}=require('./flow');
const {findShoreFish,fishingPoint,fishingLanding,hookNativeFish,pressTimedHook,submitHookedFish}=require('./fishing-fixture');
const {prepareFishingKit,prepareFishingRod,equipStarterPole}=require('./first-day-helper');
const {registeredPage,closeRegisteredPage}=require('./menu-helpers');

async function placeRiverboat(page, drifting) {
  const account=fixtureAccount(), world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=fixtureCharacter({
    uid:'river-cast-reader', name:'River Cast Reader', pos:[320,933],
  }, {level:5,skills:{swords:40,fishing:20}});
  await page.addInitScript(account=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },account);
  await page.goto('/index.html?visual_test=1');
  await page.getByRole('button',{name:/River Cast Reader/}).click();
  await waitForSavedCharacter(page);
  await prepareFishingRod(page);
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
            FishingCatalog.eligible({profile:water,access:'boat',skill:20,tackle:'plain',site:water,school,time:.25,method:'hook'}).length;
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
    const household=A.worlds[A.world];
    return {cast:FishingCast.get(S,A.world),landing:S.fishingCast?.last,
      weapon:S.eq.weapon,selection:ProfessionInventory.view(S,A.world,'fishing').selection,
      debit:4-FishingSupply.left(household,S,fid,'unused'),
      spent:household.fishingSupply?.cells[cell.join(',')]||0,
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
  expect(before).toMatchObject({anchored:true,debit:0,spent:0,hold:[],otherHold:[],weapon:'starter-rod',
    selection:{pole:{id:'hickory-pole'},lure:{id:'plain'}}});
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
    candidate:{kind:'bite',pole:'hickory-pole',tackle:'plain',market:{version:2}}});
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
  const landing=fishingLanding(page);
  await expect(landing.getByRole('button',{name:'Run',exact:true})).toBeVisible();
  const hooked=(await read()).cast;
  expect(hooked.deadline-hooked.activatedAt).toBe(1500);
  expect(hooked).toMatchObject({id,phase:'sql',target:paid.cast.target,patch:paid.cast.patch,
    context:paid.cast.context,candidate:paid.cast.candidate});
  await screenshot(page,info,drifting?'riverboat-drifting-seam-sql':'riverboat-anchored-ordinary-sql');
  await submitHookedFish(landing,await page.evaluate(()=>__bw.FI.task.sql));
  await expect.poll(async()=>(await read()).landing?.status).toBe('landed');
  const result=await read();
  expect(result).toMatchObject({debit:1,spent:paid.spent,otherHold:[],landing:{id,grade:'correct',
    landing:{waterTile:[patch.x,patch.y],fid,pole:'hickory-pole',tackle:'plain',destination:{access:'boat',owner,world,boatId:1}}}});
  expect(result.landing.landing.school??null).toEqual(school);
  expect(result.hold.filter(entry=>entry.ref.kind==='catch')).toMatchObject([
    {count:1,ref:{item:{boatId:1,id:paid.cast.candidate.id,timed:{castId:id}}}},
  ]);
  expect(errors).toEqual([]);
});

test('shore fishing opens registered landing and keeps the timed catch receipt',async({page},info)=>{
  test.setTimeout(90000);
  const errors=observeErrors(page), account=fixtureAccount(), world=account.worlds[0];
  world.main=world.cur=0;
  world.slots[0]=fixtureCharacter({name:'Harbor Angler',pos:[292,915]}, {level:12,skills:{fishing:35}});
  await page.addInitScript(account=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
  },account);
  await page.goto('/index.html?visual_test=1');
  await page.getByRole('button',{name:/Harbor Angler/}).click();
  await waitForSavedCharacter(page);
  await prepareFishingRod(page);
  const id='fish-harbor-sprat';
  const target=await findShoreFish(page,{id,region:1,habitat:'salt-harbor'});
  await page.evaluate(({stance})=>Scene.hop(...stance),target);
  await page.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.debug().map.pending);
  const stock=()=>page.evaluate(id=>FishingRecords.stock(__bw.S,__bw.A.world).filter(row=>row.id===id).length,id);
  const before=await stock();
  const landing=await hookNativeFish(page,page,target,{id,name:'Harbor Sprat',touch:info.project.use.hasTouch});
  const castId=await page.evaluate(()=>__bw.FI.timed);
  await expect(page.locator('#enc')).toBeHidden();
  await screenshot(page,info,'shore-registered-landing');
  await submitHookedFish(landing,await page.evaluate(()=>__bw.FI.task.sql));
  await expect.poll(()=>page.evaluate(()=>__bw.S.fishingCast.last)).toMatchObject({id:castId,status:'landed',grade:'correct'});
  await expect.poll(stock).toBe(before+1);
  await expect(landing).toHaveCount(0);
  await expect(page.locator('.fishing-cast-panel.landed img')).toHaveAttribute('src','art/fishing/harbor-sprat.png');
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
  const bag=registeredPage(page,'bag.items');
  const slot=bag.locator('[data-gear-slot=weapon]');
  const gear=registeredPage(page,'bag.item');
  const basic=()=>page.evaluate(()=>__bw.Combat.snapshot().actions[0].id);
  await expect(slot).toHaveAttribute('data-id','starter-rod');
  expect(await basic()).toBe('basic.swords');
  await slot.click();
  await expect(gear.locator('.menu-ui-details')).toContainText('Weight 1.15 lb');
  await screenshot(page,info,'rod-in-weapon-slot');
  await gear.getByRole('button',{name:'Take off',exact:true}).click();
  if(await gear.isVisible())await gear.getByRole('button',{name:'Back',exact:true}).click();
  await expect(slot).toHaveClass(/empty/);
  expect(await basic()).toBe('basic.swords');
  await slot.click();
  const options=registeredPage(page,'bag.slot');
  await options.getByRole('button',{name:/^Yew Bow/}).click();
  await gear.getByRole('button',{name:'Equip',exact:true}).click();
  if(await gear.isVisible())await gear.getByRole('button',{name:'Back',exact:true}).click();
  if(await options.isVisible())await options.getByRole('button',{name:'Back',exact:true}).click();
  await expect(slot).toHaveAttribute('data-id',bow.id);
  expect(await basic()).toBe('basic.archery');
  await prepareFishingKit(page);
  // Refresh the Bag via its real close and open controls to expose the newly prepared kit.
  await closeRegisteredPage(bag);
  await equipStarterPole(page);
  await expect(slot).toHaveAttribute('data-id','starter-rod');
  expect(await basic()).toBe('basic.swords');
  expect(await page.evaluate(()=>__bw.S.inv.find(item=>item.id==='retained-bow')?.stats.precision)).toBe(7);
  expect(errors).toEqual([]);
});


test('shore fishing hints stay visible through a blocked range crossing and the ring follows running feet',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  const account=fixtureAccount(),world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=fixtureCharacter({uid:'shore-hint-reader',name:'Shore Hint Reader',pos:[320,933]}, {level:5,skills:{fishing:20}});
  await page.addInitScript(account=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },account);
  await page.goto('/index.html?visual_test=1');
  await page.getByRole('button',{name:/Shore Hint Reader/}).click();
  await waitForSavedCharacter(page);
  await prepareFishingRod(page);
  const route=await page.evaluate(()=>{
    const {world:m}=Scene.debug(), {S,A}=__bw;
    const pier=Scene.sites().find(s=>s.id==='f1-pier'), [cx,cy]=pier.castAt, points=[];
    let waterCount=0,openLanes=0,activeTargets=0;
    const profile=(x,y)=>BoatRoutes.waterProfile(m,x,y);
    const dry=(x,y)=>m.t[y*m.w+x]!==4&&!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x)&&m.surface?.[y*m.w+x]!==6;
    const next=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for(let y=cy-60;y<=cy+60;y++)for(let x=cx-60;x<=cx+60;x++){
      if(!BoatRoutes.castWater(m,x,y))continue;
      const water=profile(x,y);
      if(!water?.patchReachable||!FishingCatalog.eligible({profile:{...water,waterHabitat:water.habitat},
        site:{...water,access:'shore',waterTile:[x,y]},access:'shore',skill:20,tackle:'plain',time:0,method:'hook'}).length)continue;
      waterCount++;
      const target={x,y};
      for(let sy=y-6;sy<=y+6;sy++)for(let sx=x-6;sx<=x+6;sx++){
        const distance=Math.hypot(sx-x,sy-y);
        if(distance<=5||distance>6.5||!dry(sx,sy))continue;
        if(!BoatRoutes.inspectCastOpportunity(m,{x:sx,y:sy},target))continue;
        openLanes++;
        for(const [dx,dy] of next){
          const end=[sx+dx,sy+dy];
          if(!dry(...end)||dx&&dy&&(!dry(sx+dx,sy)||!dry(sx,sy+dy))||!BoatRoutes.withinCastRange(...end,x,y)||
            BoatRoutes.fishableWater(m,{x:end[0],y:end[1]},target))continue;
          points.push({start:[sx,sy],end,target,candidate:{...water,x,y}});
        }
      }
    }
    const now=Date.now();
    for(let offset=0;offset<144000;offset+=3000){
      const at=now+offset;
      const patches=FishingCast.patches(S,A.world,points.map(p=>p.candidate),profile,at,A.worlds[A.world]);
      activeTargets+=patches.length;
      for(const distant of patches){
        if(distant.patchExpires<at+25000)continue;
        const witness=points.find(p=>p.target.x===distant.x&&p.target.y===distant.y);
        const [sx,sy]=witness.start, candidates=[];
        for(let y=sy-5;y<=sy+5;y++)for(let x=sx-5;x<=sx+5;x++){
          const water=BoatRoutes.fishableWater(m,{x:sx,y:sy},{x,y});
          if(water)candidates.push({...water,x,y});
        }
        const close=FishingCast.patches(S,A.world,candidates,profile,at,A.worlds[A.world])
          .find(water=>water.patchExpires>at+25000);
        if(!close)continue;
        return {at,start:witness.start,end:witness.end,distant:{x:distant.x,y:distant.y,id:distant.patchId,
          cell:distant.patchCell,expires:distant.patchExpires},close:{x:close.x,y:close.y}};
      }
    }
    throw Error('No active Tallyport shoreline witness: '+JSON.stringify({waterCount,openLanes,points:points.length,activeTargets}));
  });
  await page.clock.setSystemTime(route.at);
  await page.evaluate(({start,distant,close})=>{
    Scene.hop(...start);
    const originalPatch=FishingView.patchField, originalStroke=CanvasRenderingContext2D.prototype.stroke;
    const stage=document.querySelector('#stage'), canvas=stage.querySelector('canvas.game');
    const trace=window.shoreFishingTrace={distant:null,near:null,ring:[],paintedAt:0};
    FishingView.patchField=function(g,tiles,...args){
      const observed=tiles.find(({x,y})=>x===distant.x&&y===distant.y);
      if(observed)trace.distant={at:Scene.pos(),t:performance.now(),time:Date.now(),id:observed.patchId};
      if(tiles.some(({x,y})=>x===close.x&&y===close.y))trace.near=performance.now();
      return originalPatch.call(this,g,tiles,...args);
    };
    CanvasRenderingContext2D.prototype.stroke=function(...args){
      if(this.canvas===canvas&&this.strokeStyle==='rgba(179, 234, 167, 0.68)'){
        trace.paintedAt=Date.now();
        const {P,zoom}=Scene.debug(),r=this.getTransform();
        const expected=Scene.projectWater(P.fx+.5,P.fy+.5);
        const painted=[r.e/r.a*zoom,r.f/r.d*zoom];
        const at=[P.fx,P.fy],tile=[P.x,P.y];
        trace.ring.push({at,tile,painted,delta:Math.hypot(painted[0]-expected[0],painted[1]-expected[1]),run:P.run,moving:P.moving});
        if(trace.ring.length>600)trace.ring.shift();
      }
      return originalStroke.apply(this,args);
    };
  },route);
  await page.waitForFunction(({distant,close})=>Scene.debug().viewSettled&&
    Scene.fishingAttemptAt(distant.x,distant.y)?.outOfRange&&Scene.fishingPatchAt(close.x,close.y)&&
    window.shoreFishingTrace.distant?.id===distant.id&&Number.isFinite(window.shoreFishingTrace.near),route);
  await screenshot(page,info,'rod-near-and-distant-patches-before-run');
  const castState=()=>page.evaluate(()=>{
    const {S,A}=__bw, supply=A.worlds[A.world].fishingSupply;
    return {cast:FishingCast.get(S,A.world),debit:supply?.actors[S.uid]?.grounds ?? {},spent:supply?.cells ?? {}};
  });
  const before=await castState();
  await require('./movement').drivePath(page,[route.end],true);
  await expect.poll(()=>page.evaluate(()=>Scene.pos())).toEqual(route.end);
  const state=await page.evaluate(({distant,end})=>{
    const t=window.shoreFishingTrace;
    return {ring:t.ring.filter(r=>r.run&&r.moving&&Math.hypot(r.at[0]-r.tile[0],r.at[1]-r.tile[1])>.04),
      liveHint:t.distant?.at.every((value,i)=>value===end[i])&&performance.now()-t.distant.t<150,
      activeUntil:distant.expires-Date.now(),reachable:!!Scene.fishingPatchAt(distant.x,distant.y)};
  },route);
  await screenshot(page,info,'rod-hint-after-shore-run');
  const maxDrift=Math.max(...state.ring.map(row=>row.delta));
  expect(state.activeUntil).toBeGreaterThan(0);
  expect(state.reachable).toBe(false);
  expect(await castState()).toEqual(before);
  expect(state.ring.length).toBeGreaterThan(2);
  expect.soft(maxDrift,'Range stroke follows fractional world position').toBeLessThan(1);
  expect.soft(state.liveHint,'The active display hint survives even though the new stance cannot cast through land').toBe(true);
  const spentAt=await page.evaluate(({cell})=>{
    // Simulate the shared record arriving from another household fisher.
    const world=__bw.A.worlds[__bw.A.world];
    FishingSupply.reserveCell(world,cell.join(','));
    world.fishingSupply.cells={...world.fishingSupply.cells};
    return Date.now();
  },route.distant);
  const painted=()=>page.evaluate(()=>window.shoreFishingTrace.paintedAt);
  await expect.poll(painted).toBeGreaterThan(spentAt);
  const afterSpend=await page.evaluate(()=>window.shoreFishingTrace.distant);
  expect(afterSpend.time).toBeLessThanOrEqual(spentAt);
  expect(await painted()).toBeLessThan(route.distant.expires);
  await page.evaluate(record=>{__bw.A.worlds[__bw.A.world].fishingSupply.cells=record;},before.spent);
  await expect.poll(()=>page.evaluate(()=>window.shoreFishingTrace.distant.time)).toBeGreaterThan(spentAt);

  await page.clock.setSystemTime(route.distant.expires+10);
  await expect.poll(painted).toBeGreaterThan(route.distant.expires);
  const afterExpiry=await page.evaluate(()=>window.shoreFishingTrace.distant);
  expect(afterExpiry.id===route.distant.id&&afterExpiry.time>=route.distant.expires).toBe(false);
  const evidence=info.outputPath('shore-run-fishing-frames.json');
  require('node:fs').writeFileSync(evidence,JSON.stringify({route,state,maxDrift,spentAt,afterSpend,afterExpiry},null,2));
  await info.attach('shore-run-fishing-frames',{path:evidence,contentType:'application/json'});
  expect(errors).toEqual([]);
});

test('winter angler cuts a hole from stable ice and spends one ordinary cast',async({page},info)=>{
  test.setTimeout(140000);
  const errors=observeErrors(page);
  const account=fixtureAccount(), world=account.worlds[0];
  world.main=world.cur=0;
  world.slots[0]=fixtureCharacter({name:'Winter Angler',pos:[320,933],fishingAuger:true},
    {level:12,skills:{fishing:50}});
  await page.addInitScript(account=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
  },account);
  await page.goto('/index.html?visual_test=1');
  await page.getByRole('button',{name:/Winter Angler/}).click();
  await waitForSavedCharacter(page);
  await prepareFishingRod(page);
  const placed=await page.evaluate(()=>{
    const map=Scene.debug().world, household=__bw.A.worlds[__bw.A.world];
    household.calendar.elapsedMs=WorldCalendar.phaseStart(35,'day');
    Scene.refreshIce(household);
    for(const cell of map.freshwater){
      const x=cell%map.w,y=Math.floor(cell/map.w), contact=Hydrology.sample(map,x,y);
      if(contact.ice!=='stable'||!contact.bodyId||!['lake','pond'].includes(contact.kind))continue;
      const north=Hydrology.sample(map,x,y-1);
      if(north.ice!=='stable'||north.bodyId!==contact.bodyId)continue;
      if(!map.forageReach[(y+1)*map.w+x] && !map.forageReach[y*map.w+x+1])continue;
      __bw.S.waterFooting='ice';
      Scene.load([x,y],Geography.region(x,y),true);
      return Hydrology.iceAt(map,...Scene.pos())==='stable';
    }
    return false;
  });
  expect(placed).toBe(true);
  const control=page.getByRole('button',{name:'Cut fishing hole',exact:true});
  await expect(control).toBeVisible();
  await control.click();
  await expect.poll(()=>page.evaluate(()=>{
    const map=Scene.debug().world, index=__bw.A.worlds[__bw.A.world].iceHoles?.at(-1);
    return index != null && Hydrology.iceAt(map,index%map.w,Math.floor(index/map.w))==='hole';
  })).toBe(true);
  const choice=await page.waitForFunction(()=>{
    const map=Scene.debug().world, household=__bw.A.worlds[__bw.A.world];
    const index=household.iceHoles?.at(-1);
    if(index==null)return null;
    const x=index%map.w,y=Math.floor(index/map.w);
    if(Hydrology.iceAt(map,x,y)!=='hole')return null;
    const patch=Scene.fishingPatchAt(x,y);
    if(!patch || patch.patchExpires-Date.now()<12000)return null;
    return {x,y,patchId:patch.patchId};
  },undefined,{timeout:45000});
  const target=await choice.jsonValue();
  await choice.dispose();
  const point=await fishingPoint(page,target);
  if(info.project.use.hasTouch)await page.touchscreen.tap(point.x,point.y);
  else await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>{
    const {A,S}=__bw, cast=FishingCast.get(S,A.world);
    return {locked:cast?.context?.iceHole!=null,phase:cast?.context?.calendar?.phase,year:cast?.context?.calendar?.year};
  })).toEqual({locked:true,phase:'day',year:1});
  await expect.poll(()=>page.evaluate(()=>{
    const {A,S}=__bw, household=A.worlds[A.world], cast=FishingCast.get(S,A.world);
    return cast && FishingSupply.left(household,S,cast.context.fid,'irrelevant');
  })).toBe(3);
  expect(errors).toEqual([]);
});

test('rank-zero shore fishing earns a reviewed ordinary sale at the real harbor counter',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page), account=fixtureAccount(), world=account.worlds[0];
  world.main=world.cur=0;
  world.slots[0]=fixtureCharacter({name:'Starter Market Angler',pos:[292,915],gold:0},{level:1,skills:{fishing:0}});
  await page.addInitScript(account=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
  },account);
  await page.goto('/index.html?visual_test=1');
  await page.getByRole('button',{name:/Starter Market Angler/}).click();
  await waitForSavedCharacter(page);
  await prepareFishingKit(page,{poleId:'starter-pole',equip:true});
  const target=await findShoreFish(page,{id:'fish-harbor-sprat',region:1,habitat:'salt-harbor'});
  await page.evaluate(({stance})=>Scene.hop(...stance),target);
  await page.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.debug().map.pending);
  const landing=await hookNativeFish(page,page,target,{id:'fish-harbor-sprat',name:'Harbor Sprat',touch:info.project.use.hasTouch});
  const reserved=await page.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world).candidate.market.ordinaryGross);
  expect(reserved).toBeGreaterThanOrEqual(50);
  await submitHookedFish(landing,await page.evaluate(()=>__bw.FI.task.sql));
  await expect.poll(()=>page.evaluate(()=>FishingRecords.stock(__bw.S,__bw.A.world).length)).toBe(1);

  const merchant=await page.evaluate(()=>{
    const vendor=Scene.find(e=>e.kind==='boatseller' && e.r===1);
    if (!vendor) return null;
    const {map,interactionDistance}=Scene.debug();
    const positions=[[vendor.x-1,vendor.y],[vendor.x+1,vendor.y],[vendor.x,vendor.y-1],[vendor.x,vendor.y+1]];
    let stand;
    for(const [x,y] of positions){
      const cell=y*map.w+x;
      if(map.t[cell]===4 || map.solid[cell] || map.occ.has(cell))continue;
      Scene.hop(x,y);
      if(!Number.isFinite(interactionDistance(vendor)))continue;
      stand=[x,y];
      if(Scene.ents().every(other=>other===vendor||other.hidden||interactionDistance(other)>interactionDistance(vendor)))break;
    }
    if (!stand) return null;
    Scene.hop(...stand);
    return {name:vendor.name,at:[vendor.x,vendor.y]};
  });
  expect(merchant).not.toBeNull();
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const contact=page.locator('#world-contact').and(page.getByRole('button',{name:merchant.name,exact:true}));
  if (await contact.isVisible()) await contact.click();
  else await require('./first-day-helper').clickWorld(page,merchant.at,'boatseller');
  await registeredPage(page,'services.town').getByRole('button',{name:'Fish market',exact:true}).click();
  const counter=registeredPage(page,'fishing.counter');
  await counter.locator('[data-menu-action="fishing.reviewCatch"]').filter({hasText:'Harbor Sprat'}).click();
  const item=registeredPage(page,'fishing.counter.item');
  const sale=item.getByRole('button',{name:/^Sell · \d+ gold$/});
  const label=await sale.getAttribute('aria-label') ?? await sale.textContent();
  const quoted=Number(/\d+/.exec(label)?.[0]);
  expect(quoted).toBeGreaterThanOrEqual(42);
  const before=await page.evaluate(()=>__bw.S.gold);
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await screenshot(page,info,'starter-reviewed-fish-sale');
  await sale.click();
  await expect.poll(()=>page.evaluate(()=>{
    const {A,S}=__bw, buyer=A.worlds[A.world].regionalMarkets?.buyers['fish-market:1'];
    return {gold:S.gold,stock:FishingRecords.stock(S,A.world).length,spend:buyer?.gold,units:buyer?.units['fish-harbor-sprat']};
  })).toEqual({gold:before+quoted,stock:0,spend:quoted,units:1});
  await info.attach('starter-fish-cash-receipt',{
    body:JSON.stringify({reserved,reviewed:quoted,paid:quoted,buyerUnits:1}),contentType:'application/json'
  });
  expect(errors).toEqual([]);
});
