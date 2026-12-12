
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {crossDoor,walk}=require('./dungeon-helper');

test('native Halls journeys cross six ways and approach the Archivist before the press',async({page},info)=>{
  test.setTimeout(200000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:55000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const quiet=()=>frame.evaluate(()=>{
    for(const e of Scene.ents())if(['mon','keeper','guard'].includes(e.kind))
      Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
  });
  const fixture={fixture:true,steps:0}, played={fixture:false,steps:0};
  const crossed=[];
  for(const r of [7,8]){
    await frame.evaluate(r=>{__bw.DP.exit();__bw.DP.enter(r);},r);
    await quiet();
    for(let f=0;f<3;f++){
      const down='r'+r+'f'+f+'-down', up='r'+r+'f'+(f+1)+'-up';
      await crossDoor(frame,down,fixture);
      crossed.push(down);
      expect(await frame.evaluate(f=>!!__bw.DP.current().arrivals[f],f+1)).toBe(true);
      await crossDoor(frame,up,fixture);
      crossed.push(up);
      expect(await frame.evaluate(()=>__bw.DG.f)).toBe(f);
      await crossDoor(frame,down,fixture);
      await quiet();
      if(r===7&&f===0){
        await frame.evaluate(()=>{
          const {map}=Scene.debug(),[x,y]=map.layout.marks.K[0];
          const candidates=[];
          for(let dy=-24;dy<=24;dy++)for(let dx=-24;dx<=24;dx++){
            const px=x+dx,py=y+dy,id=py*map.w+px;
            if(!map.solid[id]&&!map.occ.has(id))candidates.push([Math.hypot(dx,dy),px,py]);
          }
          candidates.sort((a,b)=>a[0]-b[0]);
          Scene.hop(candidates[0][1],candidates[0][2]);
        });
        await frame.waitForFunction(()=>Scene.debug().viewSettled);
        await screenshot(page,info,'frozen-cistern-bank');
      }
    }
  }
  const keeper=await frame.evaluate(()=>Scene.find(e=>e.storyKeeper).id);
  await walk(frame,keeper,played);
  await expect.poll(()=>frame.evaluate(id=>Number.isFinite(Scene.interactionDistance(Scene.find(e=>e.id===id))),keeper)).toBe(true);
  expect(await frame.evaluate(()=>DungeonProgress.canVault(__bw.DP.current(),4))).toBe(false);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await screenshot(page,info,'archive-charter-court');
  const press=await frame.evaluate(()=>{
    const {layout}=Scene.debug().map;
    const site=layout.districts.find(d=>d.id==='tome-press');
    return site.retreat;
  });
  const stepsToCourt=played.steps;
  await walk(frame,press,played,false);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(press);
  expect(await frame.evaluate(()=>__bw.DP.current().storyKeeper)).toBe(false);
  await screenshot(page,info,'archive-tome-press');
  expect(new Set(crossed).size).toBe(12);
  expect(stepsToCourt).toBeGreaterThan(25);
  expect(played.steps-stepsToCourt).toBeGreaterThan(45);
  expect(errors).toEqual([]);
});

test('the east-facing Record Stores stair reverses and the Cistern winch reads from the span',async({page},info)=>{
  test.setTimeout(85000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:55000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  await frame.evaluate(()=>{__bw.DP.exit();__bw.DP.enter(8);});
  const fixture={fixture:true,steps:0};
  await crossDoor(frame,'r8f0-down',fixture);
  expect(await frame.evaluate(()=>Scene.find(e=>e.id==='r8f1-up').flight.inward)).toEqual([1,0]);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await screenshot(page,info,'east-facing-record-stores');
  await crossDoor(frame,'r8f1-up',fixture);
  expect(await frame.evaluate(()=>__bw.DG.f)).toBe(0);
  await frame.evaluate(()=>{
    __bw.DP.exit();__bw.DP.enter(7);__bw.DP.floor(1);
    const {map}=Scene.debug(),[x,y]=map.layout.marks.K[0];
    for(const e of map.ents)if(['mon','keeper','guard'].includes(e.kind)){
      Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
    }
    const col=[x+4,x+5,x+6].find(col=>map.dt[y*map.w+col]===Dungeons.BRIDGE);
    if(col==null)throw Error('The measured winch loses its view from the ice span');
    Scene.hop(col,y);
  });
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await screenshot(page,info,'winch-from-the-span');
  expect(errors).toEqual([]);
});
