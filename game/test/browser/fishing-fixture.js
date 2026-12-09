const {expect}=require('@playwright/test');

function shoreFishFixture({id,region,habitat,origin,requireAdjacentForage,target,landingDraw}){
  const {world,forageInTown}=Scene.debug(), {S,A}=__bw;
  const context=water=>{
    const rig=FishingRecords.equipped(S,A.world), time=A.worlds[A.world].farm?.time||0;
    const bait=OutdoorEcology.species(S.ecologyBait);
    return {profile:water,access:water.access,skill:S.sk.fishing||0,tackle:rig,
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
    row.patchExpires>Date.now()+15000&&(!requireAdjacentForage||canPlaceCompetitor(row))&&
    FishingCatalog.eligible(context(row)).some(fish=>fish.id===id));
  if(!cast)return false;
  const {patchId,stance,x,y}=cast;
  return {x,y,stance,patchId};
}

async function findShoreFish(frame,{id,region,habitat,origin,requireAdjacentForage=false}){
  const pick=await frame.waitForFunction(shoreFishFixture,
    {id,region,habitat,origin,requireAdjacentForage},{timeout:40000,polling:150});
  const target=await pick.jsonValue();
  await pick.dispose();
  return target;
}

async function fishingPoint(frame,target){
  const bounds=await frame.locator('#stage').boundingBox();
  const point=await frame.evaluate(({x,y})=>{
    const box=document.querySelector('#stage').getBoundingClientRect();
    for(const [dx,dy] of [[.5,.5],[.25,.5],[.75,.5],[.5,.25],[.5,.75]]){
      const [left,top]=Scene.projectGround(x+dx,y+dy,0);
      if(document.elementFromPoint(box.left+left,box.top+top)?.matches('#stage canvas'))return {left,top};
    }
    throw Error('No visible water input inside fishing tile '+x+','+y);
  },target);
  return {x:bounds.x+point.left,y:bounds.y+point.top};
}

async function hookNativeFish(frame,page,target,{id,name,touch,landingDraw=.001}){
  const point=await fishingPoint(frame,target);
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
  await frame.waitForFunction(()=>{
    const pointer=document.querySelector('.fishing-cast-pointer');
    return Number.parseFloat(pointer?.style.left)>=43;
  },null,{timeout:2500});
  if(touch)await hook.tap();
  else await hook.click();
  const encounter=frame.locator('#enc');
  await expect(encounter.locator('.q-steps')).toContainText(name+' ·');
  await expect(encounter.getByRole('button',{name:'Land fish',exact:true})).toBeVisible();
}

module.exports={findShoreFish,fishingPoint,hookNativeFish};
