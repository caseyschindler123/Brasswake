const {expect}=require('@playwright/test');
const {registeredPage}=require('./menu-helpers');

function shoreFishFixture({id,region,habitat,origin,requireAdjacentForage,target,landingDraw,excluded=[],preferVisible=false}){
  const {world,forageInTown}=Scene.debug(), {S,A}=__bw;
  const context=water=>{
    const rig=FishingRecords.equipped(S,A.world), time=A.worlds[A.world].farm?.time||0;
    const bait=OutdoorEcology.species(S.ecologyBait);
    const clock=A.worlds[A.world].calendar;
    const calendar=typeof WorldCalendar!=='undefined' && { ...WorldCalendar.snapshot(clock), seed:clock?.seed };
    return {profile:water,site:water,access:water.access,skill:S.sk.fishing||0,tackle:rig,calendar,
      layer:FishingRecords.layer(S,A.world),time:(time%360000)/360000,method:rig==='survey'?'survey':'hook',
      baitTarget:bait&&S.farmGoods?.[OutdoorEcology.specimen(bait.id)] ? bait.baitTarget : undefined};
  };
  if(target){
    // A temporary property on WebKit's LockManager can disappear before the
    // pointer event. Keep the one-shot fixture on the game's own JS object.
    const exclusive=FishingCast.exclusive;
    FishingCast.exclusive=commit=>{
      FishingCast.exclusive=exclusive;
      return exclusive(()=>{
        const water=Scene.fishingPatchAt(target.x,target.y);
        if(water?.patchId!==target.patchId)throw Error('Selected fishing patch expired before reservation');
        const spec=context(water);
        let draw;
        for(let n=0;n<1024;n++){
          const species=(n+.5)/1024;
          if(FishingCatalog.candidate(spec,{species,legendary:.99})?.id===id){draw=species;break;}
        }
        if(draw===undefined)throw Error(id+' cannot be drawn at the selected water with the current rig and clock');
        const random=Math.random, draws=[draw,.99,.99,.001,landingDraw,.99,.5,.5,.5,.001];
        Math.random=()=>draws.length?draws.shift():random();
        try{return commit();}finally{Math.random=random;}
      });
    };
    return true;
  }
  const profile=(x,y)=>BoatRoutes.waterProfile(world,x,y);
  const pier=region===1&&Scene.sites().find(site=>site.id==="f1-pier");
  const [cx,cy]=pier?[pier.x,pier.y]:Geography.fromTownSurvey(region,...origin), water=[];
  const range=BoatRoutes.SHORE_CAST_RANGE;
  const axis=Array.from({length:2*range+1},(_,i)=>i-range);
  const offsets=axis.flatMap(dy=>axis.map(dx=>[dx,dy])).filter(([dx,dy])=>dx*dx+dy*dy<=range*range);
  if (preferVisible) offsets.sort(([ax,ay],[bx,by]) => ax*ax + ay*ay - bx*bx - by*by);
  for(let y=cy-16;y<=cy+16;y++)for(let x=cx-16;x<=cx+16;x++){
    if(excluded.includes(x+','+y)||!BoatRoutes.castWater(world,x,y)||profile(x,y)?.habitat!==habitat)continue;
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
      !Object.values(A.worlds[A.world].farm?.patches||{}).some(({pos})=>pos?.[0]===x&&pos[1]===y);
  };
  const cast=active.sort((a,b)=>b.patchExpires-a.patchExpires).find(row=>
    row.patchExpires>Date.now()+15000&&(!requireAdjacentForage||canPlaceCompetitor(row))&&
    FishingCatalog.eligible(context(row)).some(fish=>fish.id===id));
  if(!cast)return false;
  const {patchId,stance,x,y}=cast;
  return {x,y,stance,patchId};
}

async function findShoreFish(frame,{id,region,habitat,origin,requireAdjacentForage=false,excluded=[],preferVisible=false}){
  const pick=await frame.waitForFunction(shoreFishFixture,
    {id,region,habitat,origin,requireAdjacentForage,excluded,preferVisible},{timeout:40000,polling:150});
  const target=await pick.jsonValue();
  await pick.dispose();
  return target;
}

async function fishingPoint(frame,target,{allowMiss=false}={}){
  const bounds=await frame.locator('#stage').boundingBox();
  const point=await frame.evaluate(({x,y})=>{
    const box=document.querySelector('#stage').getBoundingClientRect();
    for(const [dx,dy] of [[.5,.5],[.25,.5],[.75,.5],[.5,.25],[.5,.75]]){
      const [left,top]=Scene.projectGround(x+dx,y+dy,0);
      if(document.elementFromPoint(box.left+left,box.top+top)?.matches('#stage canvas'))return {left,top};
    }
    return null;
  },target);
  if (!point && allowMiss) return null;
  if (!point) throw Error('No visible water input inside fishing tile '+target.x+','+target.y);
  return {x:bounds.x+point.left,y:bounds.y+point.top};
}

async function findVisibleShoreFish(frame, options) {
  const excluded = [];
  // A legal tile can sit under a label, joystick or HUD in short landscape.
  // Keep the on-screen hit test and try a different legal patch before casting.
  for (let attempt = 0; attempt < 12; attempt++) {
    const target = await findShoreFish(frame, { ...options, excluded, preferVisible:true });
    await frame.evaluate(({stance}) => Scene.hop(...stance), target);
    await frame.waitForFunction(() => Scene.debug().viewSettled);
    const point = await fishingPoint(frame, target, { allowMiss: true });
    if (point) return { target, point };
    excluded.push(target.x + ',' + target.y);
  }
  throw Error('No visible water input among the legal fishing tiles: ' + excluded.join(' · '));
}

async function hookFrameOffset(frame,page){
  if(frame===page)return {x:0,y:0};
  const handle=await frame.frameElement();
  try {
    const rect=await handle.boundingBox();
    if(!rect)throw Error('Fishing frame is not visible');
    return {x:rect.x,y:rect.y};
  } finally {await handle.dispose();}
}

async function pressTimedHook(frame,page,touch,keyboard=false,origin){
  const offset=origin||await hookFrameOffset(frame,page);
  const location=await frame.waitForFunction(()=>{
    const button=document.querySelector(".fishing-cast-panel.hooking .fishing-cast-button");
    const progress=Number.parseFloat(document.querySelector(".fishing-cast-pointer")?.style.left);
    if(!button||!(progress>=40&&progress<78)||button.getAttribute("aria-disabled")==="true")return null;
    const rect=button.getBoundingClientRect();
    const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
    return document.elementFromPoint(x,y)===button?{x,y}:null;
  },null,{timeout:2500});
  const point=await location.jsonValue();
  const x=point.x+offset.x, y=point.y+offset.y;
  if(keyboard)await page.keyboard.press('Space');
  else if(touch)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  await location.dispose();
}

const fishingLanding = frame => registeredPage(frame,'fishing.landing');

async function submitHookedFish(landing, sql) {
  await landing.getByRole('textbox',{name:'SQL query',exact:true}).fill(sql);
  await landing.getByRole('button',{name:'Run',exact:true}).click();
}

async function hookNativeFish(frame,page,target,{id,name,touch,landingDraw=.001}){
  const point=await fishingPoint(frame,target);
  // Resolve the fixed preview frame before casting. The timed hit test
  // still measures the live button and pointer on the actual hook frame.
  const origin=await hookFrameOffset(frame,page);
  await frame.evaluate(shoreFishFixture,{id,target,landingDraw});
  if(touch)await page.touchscreen.tap(point.x,point.y);
  else await page.mouse.click(point.x,point.y);
  const reserved=await frame.waitForFunction(()=>{
    const cast=FishingCast.get(__bw.S,__bw.A.world);
    return cast&&{id:cast.candidate.id,patchId:cast.patch.id,...cast.target};
  });
  const actual=await reserved.jsonValue();
  await reserved.dispose();
  expect(actual).toEqual({id,patchId:target.patchId,x:target.x,y:target.y});
  const hook=frame.getByRole('button',{name:'Set Hook',exact:true});
  await expect(hook).toBeHidden();
  await expect(hook).toBeEnabled({timeout:9000});
  await pressTimedHook(frame,page,touch,false,origin);
  const landing=fishingLanding(frame);
  await expect(landing.getByRole('heading',{name,exact:true})).toBeVisible();
  await expect(landing.getByRole('textbox',{name:'SQL query',exact:true})).toBeVisible();
  await expect(landing.getByRole('button',{name:'Run',exact:true})).toBeVisible();
  expect(await frame.evaluate(()=>{
    const cast=FishingCast.get(__bw.S,__bw.A.world);
    return {species:cast?.candidate.id,phase:cast?.phase,ownsQuestion:!!cast?.id&&__bw.FI?.timed===cast.id};
  })).toEqual({species:id,phase:'sql',ownsQuestion:true});
  return landing;
}

module.exports={findShoreFish,findVisibleShoreFish,fishingPoint,fishingLanding,hookNativeFish,pressTimedHook,submitHookedFish};
