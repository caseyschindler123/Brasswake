const {expect}=require('@playwright/test');

async function findShoreFish(frame,{id,region,habitat,origin,requireAdjacentForage=false}){
  const pick=await frame.waitForFunction(({id,region,habitat,origin,requireAdjacentForage})=>{
    const {world,forageInTown}=Scene.debug(), {S,A}=__bw;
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
      row.patchExpires>Date.now()+8000&&(!requireAdjacentForage||canPlaceCompetitor(row)));
    if(!cast)return false;
    const {patchId,stance,x,y}=cast;
    const spec={profile:cast,access:'shore',skill:S.sk.fishing,tackle:'plain',time:0.25};
    for(let n=0;n<1024;n++)if(FishingCatalog.candidate(spec,{species:n/1024,legendary:.99})?.id===id)
      return {x,y,stance,patchId,draw:n/1024};
    return false;
  },{id,region,habitat,origin,requireAdjacentForage},{timeout:40000,polling:150});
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
  await frame.evaluate(({draw,landingDraw})=>{
    // Seed only the next real reservation inside its native lock. Keep the
    // interaction, timing, query and market transitions under production rules.
    const request=navigator.locks.request.bind(navigator.locks);
    navigator.locks.request=(name,callback)=>{
      if(name!=='brasswake.timed-fishing-save')return request(name,callback);
      delete navigator.locks.request;
      return request(name,lock=>{
        const random=Math.random, draws=[draw,.99,.99,.001,landingDraw,.99,.5,.5,.5,.001];
        Math.random=()=>draws.length?draws.shift():random();
        try{return callback(lock);}finally{Math.random=random;}
      });
    };
  },{draw:target.draw,landingDraw});
  if(touch)await page.touchscreen.tap(point.x,point.y);
  else await page.mouse.click(point.x,point.y);
  await expect.poll(()=>frame.evaluate(()=>{
    const cast=FishingCast.get(__bw.S,__bw.A.world);
    return cast&&{id:cast.candidate.id,patchId:cast.patch.id,...cast.target};
  })).toEqual({id,patchId:target.patchId,x:target.x,y:target.y});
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
