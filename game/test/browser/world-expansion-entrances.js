const { test, expect } = require('@playwright/test');
const { openTallyport } = require('./surface-fixture');
const { drivePath } = require('./movement');
const { crossDoor } = require('./dungeon-helper');

async function inSurfacePosition(frame, at, r) {
  // Set up at the public branch junction. All movement from that junction,
  // both portal crossings and the first move after return use normal input.
  await frame.evaluate(({at,r})=>Scene.load(at,r),{at,r});
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(at);
}

async function tapRoof(frame, region, touch) {
  const point=await frame.evaluate(({r,touch})=>{
    const {world,zoom,labels}=Scene.debug(), e=world.surfaceEntrances.get(r);
    const {anchor:[ax,ay],sill:[leftJamb,rightJamb]}=e.entrance.site;
    const {c}=e.obj, {width,height}=c, {left,right}=e.rendered;
    const scale=zoom*(right-left)/width;
    const [sillX,sillY]=Scene.projectGround(e.x+.5,e.y+.5);
    const stage=document.querySelector('#stage'), rect=stage.getBoundingClientRect();
    const {data}=c.getContext('2d').getImageData(0,0,width,height);
    // The visible entrance name is itself tappable. Find solid paint on an
    // upper shoulder away from the jambs, label bands and nearby HUD controls.
    const margin=4;
    const canvasFootprint=touch?[-18,0,18]:[0];
    for(let sy=12;sy<height*.6;sy+=6)for(let sx=12;sx<width-12;sx+=6){
      if(sx>=leftJamb-12&&sx<=rightJamb+12)continue;
      const opaque=[-4,0,4].every(dy=>[-4,0,4].every(dx=>data[((sy+dy)*width+sx+dx)*4+3]>=224));
      if(!opaque)continue;
      const x=sillX+(sx-ax)*scale, y=sillY+(sy-ay)*scale;
      const onLabel=labels.some(t=>!t.plate&&Math.abs(x-t.x)<=t.width/2+margin&&
        y>=(t.band?.top??t.y-12)-margin&&y<=(t.band?.bottom??t.y+3)+margin);
      if(onLabel)continue;
      const unobstructed=canvasFootprint.every(dy=>canvasFootprint.every(dx=>{
        const hit=document.elementFromPoint(rect.left+x+dx,rect.top+y+dy);
        return hit instanceof HTMLCanvasElement&&hit.parentElement===stage;
      }));
      if(unobstructed)
        return {x:rect.left+x,y:rect.top+y};
    }
    return null;
  },{r:region,touch});
  expect(point,'painted exterior clear of the stair name and opening').not.toBeNull();
  if(touch)await frame.page().touchscreen.tap(point.x,point.y);
  else await frame.page().mouse.click(point.x,point.y);
  expect(await frame.evaluate(()=>Scene.inDungeon())).toBe(false);
  await expect(frame.getByRole('group',{name:'Movement joystick'})).toBeVisible();
}

test('all eight exterior approaches and entrances work in both directions',async({page},info)=>{
  // The full native trip took up to 278 seconds on the protected runners.
  test.setTimeout(360000);
  const frame=await openTallyport(page,{readyForInput:true});
  const landscape=info.project.name.startsWith('phone');
  for(let r=1;r<=8;r++)await test.step('region '+r,async()=>{
    const site=await frame.evaluate(r=>{
      const world=Scene.debug().world, e=world.surfaceEntrances.get(r);
      const {landing,approach,path,site}=e.entrance;
      if(![landing,approach,[e.x,e.y],...path].every(([x,y])=>world.stairApproaches.has(y*world.w+x)))
        throw Error('Missing public stair path at '+site.id);
      const id='stairs'+r, town=world.cartography.named.get('town'+r);
      const route=Scene.cartographyRoute(id,town.at);
      return {name:site.id,x:e.x,y:e.y,landing,approach,path,pin:route?.target,
        task:Scene.taskDestination({kind:'stairs',region:r}),
        blockerAtFormerStacks:world.occ.get(751*world.w+845)?.kind==='stairs'};
    },r);
    expect(site.pin,site.name).toMatchObject({at:site.approach,site:[site.x,site.y]});
    expect(site.task).toEqual(site.approach);
    expect(site.blockerAtFormerStacks).toBe(false);
    await inSurfacePosition(frame,site.path.at(-1),r);
    const approachSteps=site.path.slice(0,-1).reverse();
    if(site.name==='ice-halls'){
      // Take the staggered bends at a walk so each pulse settles before the next turn.
      for(const step of approachSteps){
        await drivePath(frame,[step],false);
        expect(await frame.evaluate(()=>Scene.pos()),'Ice Halls approach step').toEqual(step);
      }
    }else await drivePath(frame,approachSteps);
    expect(await frame.evaluate(()=>Scene.pos()),site.name+' public approach').toEqual(site.approach);
    await drivePath(frame,[site.landing],false);
    expect(await frame.evaluate(()=>Scene.pos()),site.name+' return landing').toEqual(site.landing);
    await tapRoof(frame,r,landscape);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(site.landing);
    const solid=await frame.evaluate(r=>{
      const {world,movementClear,movementTile}=Scene.debug();
      const {x,y,entrance:{site,landing,approach}}=world.surfaceEntrances.get(r);
      const front=movementClear(...approach,x,y);
      const base=site.base.points.reduce(([x,y],[a,b])=>[x+a/site.base.points.length,y+b/site.base.points.length],[0,0]);
      const at=[x+base[0]-.5,y+base[1]-.5];
      const rear=[at[0]-2,at[1]-2];
      const across=movementClear(...landing,...at);
      const dummy={x:landing[0],y:landing[1],fx:landing[0],fy:landing[1]};
      Movement.advance(dummy,at[0]-dummy.fx,at[1]-dummy.fy,8,movementTile,undefined,movementClear);
      const inside=LandmarkFootprints.footInside(site.base,dummy.fx-x,dummy.fy-y);
      const reverse=DungeonSurfaceEntrances.crossing(site,0,-.3,0,1,Movement.radius);
      return {front,across,inside,reverse,
        rearContact:!DungeonSurfaceEntrances.crossing(site,rear[0]-x,rear[1]-y,0,0,Movement.radius)};
    },r);
    expect(solid).toEqual({front:true,across:false,inside:false,reverse:false,rearContact:true});
    await crossDoor(frame,r,{});
    const exit=await frame.evaluate(r=>{
      const {map}=Scene.debug();
      if(map.r!==r||map.f!==0)throw Error('Wrong dungeon arrival '+map.r+'/'+map.f);
      const e=map.ents.find(e=>e.to<0);
      if(!e)throw Error('Missing return flight for '+r);
      return e.id;
    },r);
    await crossDoor(frame,exit,{});
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    expect(await frame.evaluate(()=>{
      const {P}=Scene.debug();
      return {at:[P.x,P.y],out:P.dir};
    })).toEqual({at:site.landing,out:'f'});
    await drivePath(frame,[site.approach],false);
    expect(await frame.evaluate(()=>({inside:Scene.inDungeon(),at:Scene.pos()}))).toEqual({inside:false,at:site.approach});
  });
});

test('Bilge Vaults still paints the entrance behind the player',async({page},info)=>{
  const frame=await openTallyport(page,{readyForInput:true});
  const behind=await frame.evaluate(()=>{
    const {world,movementTile}=Scene.debug();
    const e=world.surfaceEntrances.get(1);
    for(const delta of [3,4,5]){
      const x=e.x-delta,y=e.y-delta;
      if(!movementTile(x,y)&&Scene.debug().movementClear(x,y,x,y))return [x,y];
    }
  });
  expect(behind).toBeTruthy();
  await inSurfacePosition(frame,behind,1);
  await frame.waitForFunction(()=>Scene.debug().world.surfaceEntrances.get(1).rendered);
  const bounds=await frame.evaluate(()=>{
    const {world}=Scene.debug(),e=world.surfaceEntrances.get(1);
    return {site:e.entrance.site.id,width:e.rendered.right-e.rendered.left};
  });
  expect(bounds.site).toBe('bilge-vaults');
  expect(bounds.width).toBeGreaterThan(0);
  await require('./flow').screenshot(page,info,'bilge-behind');
});
