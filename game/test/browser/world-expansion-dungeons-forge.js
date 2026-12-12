const {test,expect}=require('@playwright/test');
const {observeErrors}=require('./flow');
const {crossDoor,dismiss,walk}=require('./dungeon-helper');

test('native Forge journeys cross six reciprocal links and reach both deep refuges',async({page},info)=>{
  test.setTimeout(125000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:55000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  await dismiss(frame);

  const fixture={fixture:true,steps:0};
  const route={fixture:false,steps:0};
  const crossed=[],refuges=[];
  async function quiet(){
    await frame.evaluate(()=>{
      for(const e of Scene.ents())if(['mon','keeper','guard'].includes(e.kind))
        Object.assign(e,{agg:0,wander:0,chase:0,alert:0,tx:null});
    });
  }

  async function cross(from,reverse,region,floor){
    await quiet();
    const landing=await frame.evaluate(id=>Scene.find(e=>e.id===id).destinationFlight.landing,from);
    await crossDoor(frame,from,fixture);
    const arrival=await frame.evaluate(id=>{
      const {map,P}=Scene.debug(),other=Scene.find(e=>e.id===id);
      return {region:map.r,floor:map.f,reverse:other?.flight.landing,foot:[P.fx,P.fy]};
    },reverse);
    expect(arrival,from).toMatchObject({region,floor,reverse:landing});
    expect(Math.hypot(arrival.foot[0]-landing[0],arrival.foot[1]-landing[1]),from+' landing').toBeLessThan(1);
    crossed.push({from,reverse,landing});
  }

  for(const [region,district] of [[5,'rail-stop'],[6,'survey-cleft']]){
    await frame.evaluate(r=>{__bw.DP.exit();__bw.DP.enter(r);},region);
    for(let floor=0;floor<3;floor++){
      if(floor>0)await frame.evaluate(f=>__bw.DP.floor(f),floor);
      const upper='r'+region+'f'+floor+'-down',lower='r'+region+'f'+(floor+1)+'-up';
      await cross(upper,lower,region,floor+1);
      if(floor===2){
        await quiet();
        const refuge=await frame.evaluate(id=>Scene.debug().map.layout.districts.find(d=>d.id===id).retreat,district);
        const before=route.steps;
        await walk(frame,refuge,route,false);
        expect(await frame.evaluate(()=>({floor:__bw.DG.f,at:Scene.pos()}))).toEqual({floor:3,at:refuge});
        expect(route.steps-before).toBeGreaterThan(15);
        refuges.push({region,district,refuge,steps:route.steps-before});
      }
      await cross(lower,upper,region,floor);
    }
  }
  expect(new Set(crossed.map(link=>link.from)).size).toBe(12);
  expect(errors).toEqual([]);
  await info.attach('native-forge-journey',{body:JSON.stringify({crossed,refuges}),contentType:'application/json'});
});
