
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {crossDoor}=require('./dungeon-helper');

test('native marsh journeys traverse all nine reciprocal links and one full tomb approach',async({page},info)=>{
  test.setTimeout(230000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:55000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const quiet=()=>frame.evaluate(()=>{
    for(const e of Scene.ents())if(['mon','keeper','guard'].includes(e.kind))
      Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
  });
  const fixture={fixture:true,steps:0};
  const approach={fixture:false,steps:0};
  const crossed=[];
  for(const region of [3,2,4]){
    await frame.evaluate(r=>{__bw.DP.exit();__bw.DP.enter(r);},region);
    await quiet();
    for(let floor=0;floor<3;floor++){
      const from='r'+region+'f'+floor+'-down', to='r'+region+'f'+(floor+1)+'-up';
      const played=region===3&&floor===0;
      // The tomb run starts at the upper landing and follows physically clear
      // cells with gates closed. Other links are staged at their approaches.
      await crossDoor(frame,from,played?approach:fixture);
      crossed.push(from);
      expect(await frame.evaluate(f=>!!__bw.DP.current().arrivals[f],floor+1)).toBe(true);
      await crossDoor(frame,to,fixture);
      crossed.push(to);
      expect(await frame.evaluate(()=>__bw.DG.f)).toBe(floor);
      await crossDoor(frame,from,fixture);
      await quiet();
    }
    await frame.evaluate(()=>{
      const {map}=Scene.debug();
      const area=map.layout.districts.find(d=>d.alternate&&d.find);
      const point=map.r===4?map.layout.detailSites[2].slice(0,2):area.retreat;
      const [x,y]=point, candidates=[];
      for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
        const at=[x+dx,y+dy],i=at[1]*map.w+at[0];
        if(!map.solid[i]&&!map.occ.has(i))candidates.push([Math.hypot(dx,dy),at]);
      }
      candidates.sort((a,b)=>a[0]-b[0]);
      Scene.hop(...candidates[0][1]);
    });
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    await screenshot(page,info,'marsh-circuit-'+region);
  }
  expect(approach.steps).toBeGreaterThan(90);
  expect(new Set(crossed).size).toBe(18);
  expect(errors).toEqual([]);
  await info.attach('native-marsh-journey',{body:JSON.stringify({crossed,tombApproachSteps:approach.steps}),contentType:'application/json'});
});
