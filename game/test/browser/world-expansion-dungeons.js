
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {crossDoor,interact,closeSheet,dismiss}=require('./dungeon-helper');
const {drivePath}=require('./movement');

async function pilot(page){
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:55000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  await dismiss(frame);
  await frame.evaluate(()=>{
    if(__bw.DG.tutorial){__bw.DP.exit();__bw.DP.enter(1);}
  });
  return frame;
}

test('dungeon journeys preserve reciprocal stairs progression and return pads',async({page},info)=>{
  test.setTimeout(140000);
  const errors=observeErrors(page);
  const frame=await pilot(page);
  // Set up at each flight landing; cross the live threshold with the native
  // joystick. Reversal uses the real reciprocal flight, not a floor setter.
  const stats={fixture:true,steps:0};
  for(let floor=0;floor<3;floor++){
    await crossDoor(frame,'r1f'+floor+'-down',stats);
    expect(await frame.evaluate(i=>!!__bw.DP.current().arrivals[i],floor+1)).toBe(true);
    await crossDoor(frame,'r1f'+(floor+1)+'-up',stats);
    expect(await frame.evaluate(()=>__bw.DG.f)).toBe(floor);
    await crossDoor(frame,'r1f'+floor+'-down',stats);
  }
  const vaultId=await frame.evaluate(()=>Scene.find(e=>e.kind==='chest'&&!e.tutorial).id);
  await interact(frame,vaultId,stats);
  const reward = frame.locator('[data-menu-page="dungeon.reward"]');
  const offer=frame.getByRole('dialog',{name:'Story',exact:true});
  await expect(offer).toContainText('The vault chest');
  await expect(offer.getByRole('button',{name:'Open vault',exact:true})).toHaveCount(0);
  expect(await frame.evaluate(()=>DungeonProgress.canVault(__bw.DP.current(),4))).toBe(false);
  await offer.getByRole('button',{name:'Leave',exact:true}).click();
  const free=await frame.evaluate(()=>Scene.find(e=>e.repeatable&&!e.difficulty).id);
  const gold=await frame.evaluate(()=>__bw.S.gold);
  await interact(frame,free,stats);
  await expect(reward).toContainText('Restocks in 30 min.');
  const paid=await frame.evaluate(()=>__bw.S.gold);
  expect(paid).toBeGreaterThan(gold);
  await reward.getByRole('button',{name:'Close',exact:true}).click();
  await interact(frame,free,stats);
  expect(await frame.evaluate(()=>__bw.S.gold)).toBe(paid);
  const locked=await frame.evaluate(()=>Scene.find(e=>e.repeatable&&e.difficulty).id);
  await interact(frame,locked,stats);
  const lock = frame.locator('[data-menu-page="dungeon.cache"]');
  await expect(lock).toContainText(/Stealing 80/);
  await lock.getByRole('button',{name:'Close',exact:true}).click();
  const pad='r1f3-return';
  // The return-pad menu pauses the floor banner animation.
  await interact(frame,pad,stats,false,()=>frame.waitForFunction(()=>Scene.debug().viewSettled));
  const first=frame.locator('[data-menu-page="dungeon.interaction"]').getByRole('button',{name:/^Return to /});
  const name=(await first.innerText()).trim().replace(/^Return to /,'');
  await expect(first).toBeVisible();
  expect(await frame.evaluate(()=>Scene.debug().viewSettled)).toBe(true);
  await screenshot(page,info,'bilge-return-pad');
  const retreat=await frame.evaluate(()=>{
    const {map,P,movementClear}=Scene.debug();
    return [[P.x+1,P.y],[P.x-1,P.y],[P.x,P.y+1],[P.x,P.y-1]].find(([x,y])=>
      !map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(P.fx,P.fy,x,y));
  });
  expect(retreat).toBeTruthy();
  await first.click();
  await drivePath(frame,[retreat],false);
  await expect.poll(()=>frame.evaluate(()=>Scene.inDungeon())).toBe(true);
  await frame.waitForTimeout(2450);
  expect(await frame.evaluate(()=>Scene.inDungeon())).toBe(true);
  const before=await frame.evaluate(()=>Object.entries(__bw.DP.current().kills));
  await interact(frame,pad,stats);
  await first.click();
  await frame.waitForFunction(()=>!Scene.inDungeon(),null,{timeout:8000});
  const landed=await frame.evaluate(name=>({
    actual:Scene.pos(),
    expected:Scene.cartographyCatalogue().find(t=>t.kind==='town'&&t.name===name)?.at,
    kills:Object.entries(__bw.DP.progress(1).kills),
  }),name);
  expect(landed.actual).toEqual(landed.expected);
  expect(landed.kills).toEqual(before);
  expect(errors).toEqual([]);
});

test('large Bilge floors cap their painted ground cache across distant rooms',async({page},info)=>{
  test.setTimeout(140000);
  const frame=await pilot(page);
  await frame.evaluate(()=>__bw.DP.floor(3));
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  const resident=await frame.evaluate(async()=>{
    const dbg=()=>Scene.debug();
    const m=dbg().map, visited=new Set(), chunks=new Set();
    for(const e of m.ents)if(['mon','keeper'].includes(e.kind)){
      e.wander=0;e.agg=0;e.chase=0;
    }
    let peak=0, peakBytes=0;
    // Probe distinct viewpoints on the live renderer. Skip walls and avoid
    // placing the fixture character on a spawn, chest or stair.
    for(let y=12;y<m.h-5;y+=14)for(let x=12;x<m.w-5;x+=14){
      const i=y*m.w+x;
      if(m.solid[i]||m.occ.has(i))continue;
      Scene.hop(x,y);
      visited.add(i);
      for(let n=0;n<3;n++)await new Promise(r=>requestAnimationFrame(r));
      const {map,dungeonCache}=dbg(), stats=dungeonCache();
      for(const key of map.chunks.keys())chunks.add(key);
      peak=Math.max(peak,map.chunks.size);
      peakBytes=Math.max(peakBytes,stats.chunks);
    }
    const stats=dbg().dungeonCache();
    return {views:visited.size,distinct:chunks.size,peak,peakBytes,budget:stats.budgetBytes-stats.faceLimit};
  });
  await info.attach('dungeon-cache-probe',{body:JSON.stringify(resident),contentType:'application/json'});
  expect(resident.views).toBeGreaterThan(20);
  expect(resident.distinct).toBeGreaterThan(35);
  expect(resident.peak).toBeLessThanOrEqual(35);
  expect(resident.peakBytes).toBeLessThanOrEqual(resident.budget);
});
