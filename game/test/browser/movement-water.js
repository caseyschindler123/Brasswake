const {test,expect}=require('@playwright/test');
const {drivePath}=require('./movement');
const {fishingPoint,hookNativeFish,submitHookedFish}=require('./fishing-fixture');
const {observeErrors,screenshot}=require('./flow');
const {lakeBank,aimFromLake}=require('./movement-water-fixture');

test('water movement · a wading angler aims and lands one shore catch',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  const {target,id,name}=await aimFromLake(page);
  expect(target).toMatchObject({stance:[1104,1603],access:'shore'});
  expect(target.boatId).toBeUndefined();
  const stock=()=>page.evaluate(()=>FishingRecords.stock(__bw.S,__bw.A.world).length);
  const before=await stock();
  await screenshot(page,info,'wade-aim');
  const landing=await hookNativeFish(page,page,target,{id,name,touch:info.project.use.hasTouch});
  const cast=await page.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world));
  expect(cast.context).toMatchObject({stance:[1104,1603],access:'shore'});
  await submitHookedFish(landing,await page.evaluate(()=>__bw.FI.task.sql));
  await expect.poll(()=>page.evaluate(()=>__bw.S.fishingCast.last)).toMatchObject({id:cast.id,status:'landed',grade:'correct'});
  await screenshot(page,info,'wade-reel');
  await expect.poll(stock).toBe(before+1);
  expect(await page.evaluate(()=>[Scene.pos(),__bw.S.waterFooting,!!Scene.piloting()])).toEqual([[1104,1603],'wade',false]);
  expect(errors).toEqual([]);
});

test('water movement · lost footing cannot reserve a cast',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page),{target}=await aimFromLake(page);
  const point=await fishingPoint(page,target);
  await page.evaluate(()=>{
    const exclusive=FishingCast.exclusive;
    FishingCast.exclusive=commit=>{
      FishingCast.exclusive=exclusive;
      return new Promise(resolve=>{window.releaseCast=()=>exclusive(commit).then(result=>{
        resolve(result);
        return result;
      });});
    };
  });
  if(info.project.use.hasTouch)await page.touchscreen.tap(point.x,point.y);
  else await page.mouse.click(point.x,point.y);
  await page.waitForFunction(()=>!!window.releaseCast);
  await drivePath(page,[[1106,1603]],false);
  expect(await page.evaluate(()=>Scene.isSwimming())).toBe(true);
  expect(await page.evaluate(()=>window.releaseCast())).toBeNull();
  expect(await page.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world))).toBeFalsy();
  expect(await page.evaluate(cell=>{
    const {A}=__bw,world=A.worlds[A.world];
    return FishingSupply.cellSpent(world,cell)||world.fishingWater?.[cell]>Date.now();
  },target.patchCell.join(','))).toBe(false);
  expect(errors).toEqual([]);
});

test('water movement · feet meet the shallows and return from swimming',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  await lakeBank(page);
  const footing=()=>page.evaluate(()=>[__bw.S.waterFooting,Scene.isSwimming()]);
  await drivePath(page,[[1104,1603]],false);
  expect(await footing()).toEqual(['wade',false]);
  await screenshot(page,info,'wade-standing');
  await drivePath(page,[[1106,1603]],false);
  expect(await footing()).toEqual(['swim',true]);
  await screenshot(page,info,'wade-deep');
  await drivePath(page,[[1103,1603]],false);
  expect(await footing()).toEqual(['wade',false]);
  await drivePath(page,[[1100,1603]],false);
  expect(await footing()).toEqual([null,false]);
  expect(errors).toEqual([]);
});
