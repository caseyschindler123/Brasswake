const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium,webkit,devices}=require('playwright');
async function main(){
  const [,,port='8796',folder,profile='desktop',mode]=process.argv;
  const baseline=mode==='baseline';
  const browser=await (profile==='landscape'?webkit:chromium).launch();
  const touch=profile!=='desktop';
  const options=profile==='landscape'?{...devices['iPhone 14 landscape'],viewport:{width:844,height:390}}:
    profile==='phone'?{viewport:{width:390,height:720},isMobile:true,hasTouch:true}:
    {viewport:{width:1280,height:800}};
  const page=await browser.newPage(options);
  const errors=[];
  if(folder)await fs.mkdir(folder,{recursive:true});
  page.on('pageerror',error=>errors.push(error.message));
  try{
    if(!baseline)await page.route(/\/vendor\/game-[0-9a-f]{64}\.js$/,async route=>{
      const response=await route.fetch(),body=await response.text();
      const marker='return { householdThumb,';
      assert.ok(body.includes(marker));
      const hooks='window.__stairs={venueStairFace,venueStairEdges,venueStairMouths,'+
        'walk:(dx,dy,d)=>Movement.advance(P,dx,dy,d,playerMovementTile,undefined,playerMovementClear,playerMovementSlide,moveOnStairs),'+
        'point:flight=>venueStairFace(flight).reduce(([x,y],[a,b],i)=>{'+
        'const weight=(i<2)===(P.venueFloor===flight)?.4:.1;return [x+a*zoom*weight,y+b*zoom*weight];},[0,0])};';
      await route.fulfill({response,body:body.replace(marker,hooks+marker)});
    });
    await page.goto('http://localhost:'+port+'/__visual?scene=tallyport');
    await page.locator('body:is([data-ready],[data-error])').waitFor({timeout:90000});
    const frame=page.frames().find(x=>x.url().includes('visual_test=1'));
    if(!frame)throw Error(await page.locator('body').getAttribute('data-error'));
    const coach=frame.locator('[data-a=coachok]');
    if(await coach.isVisible())await coach.click();
    const joystick=await frame.locator('.movement-joystick').boundingBox();
    const x=joystick.x+joystick.width/2,y=joystick.y+joystick.height/2;
    const id='dojo-3';
    const at=()=>frame.evaluate(()=>{const p=Scene.debug().P;return [p.fx,p.fy,p.venueFloor?.floor||0,!!p.venueSteps];});
    const widths=await frame.evaluate(id=>{
      const v=Scene.venues().find(v=>v.id===id);
      return {w:v.stairEdges?v.stairEdges[1]-v.stairEdges[0]:.86,edges:v.stairEdges,street:v.street,landing:v.landing,
        total:Scene.venues().length,widened:Scene.venues().filter(v=>v.stairEdges).map(v=>v.id)};
    },id);
    const cases=[];
    for(const descending of [false,true])for(const offset of [0,-.34,-.39,-.58,.30]){
      const sign=descending?1:-1;
      const expected=descending?0:1;
      const aim=await frame.evaluate(({id,descending,sign,offset})=>{
        const v=Scene.venues().find(v=>v.id===id);
        if(descending)Scene.restoreVenue({v:1,id:v.id,r:v.r,f:v.floor});
        else Scene.hop(...v.street);
        const p=Scene.debug().P;
        p.fx+=offset;p.x=Math.round(p.fx);
        return Scene.projectHeading(0,sign);
      },{id,descending,sign,offset});
      await frame.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:15000});
      if(folder&&offset===0)await page.screenshot({path:folder+'/'+profile+'-haverly-'+(descending?'top':'bottom')+'.png'});
      const keyboard=offset===-.34||offset===-.39;
      const keys=[aim[1]>0?'ArrowDown':'ArrowUp',aim[0]>0?'ArrowRight':'ArrowLeft'];
      if(keyboard){
        for(const key of keys)await page.keyboard.down(key);
      }else{
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x+aim[0]*joystick.width*.20,y+aim[1]*joystick.height*.20);
      }
      await frame.waitForFunction(expected=>(Scene.debug().P.venueFloor?.floor||0)===expected,expected,{timeout:baseline?3500:6500}).catch(()=>{});
      await page.waitForTimeout(180);
      if(keyboard){for(const key of keys)await page.keyboard.up(key);}
      else await page.mouse.up();
      cases.push({descending,offset,keyboard,at:await at()});
    }
    if(baseline){
      const report=JSON.stringify({profile,viewport:options.viewport,widths,cases,errors},null,2);
      if(folder)await fs.writeFile(folder+'/'+profile+'-report.json',report);
      console.log(report);
      assert.deepEqual(errors,[]);
      return;
    }
    for(const descending of [false,true]){
      const target=await frame.evaluate(({id,descending})=>{
        const v=Scene.venues().find(v=>v.id===id);
        if(descending)Scene.restoreVenue({v:1,id:v.id,r:v.r,f:v.floor});
        else Scene.hop(...v.street);
        return v.floor;
      },{id,descending});
      await frame.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:15000});
      const [px,py]=await frame.evaluate(id=>window.__stairs.point(Scene.venues().find(v=>v.id===id)),id);
      const rect=await frame.locator('#stage').boundingBox();
      const point=[rect.x+px,rect.y+py];
      await (touch?page.touchscreen.tap(...point):page.mouse.click(...point));
      await frame.waitForFunction(expected=>(Scene.debug().P.venueFloor?.floor||0)===expected,descending?0:target,{timeout:6500}).catch(()=>{});
      cases.push({descending,tap:true,point,at:await at()});
    }
    const inventory=await frame.evaluate(()=>{
      const {walk,venueStairEdges}=window.__stairs;
      return Scene.venues().map(v=>{
        const out={id:v.id,kind:v.type,floor:v.floor,at:[v.stair.x,v.stair.y],
          width:venueStairEdges(v)[1]-venueStairEdges(v)[0],wide:!!v.stairEdges,results:[]};
        for(const down of [false,true]){
          if(down)Scene.restoreVenue({v:1,id:v.id,r:v.r,f:v.floor});
          else Scene.hop(...v.street);
          const p=Scene.debug().P,dy=Math.sign(v.landing[1]-v.street[1])*(down?-1:1);
          for(let tick=0;tick<50;tick++)walk(0,dy,.075);
          out.results.push({down,at:[p.fx,p.fy],floor:p.venueFloor?.floor||0,
            climbing:!!p.venueSteps,pass:(p.venueFloor?.floor||0)===(down?0:v.floor)&&!p.venueSteps});
        }
        return out;
      });
    });
    const margins=await frame.evaluate(id=>{
      const v=Scene.venues().find(v=>v.id===id),{walk}=window.__stairs;
      const [x,y]=v.street, side=-1;
      Scene.hop(x,y);
      const p=Scene.debug().P;
      walk(.10,-1,.7);
      const started=!!p.venueSteps;
      walk(0,1,1);
      const returned=!p.venueSteps&&!p.venueFloor;
      const brush=Scene.debug().P;
      brush.fx=brush.x=x+side;brush.y=y;brush.fy=y-.49;
      walk(1,0,1.4);
      const stayed=!brush.venueSteps&&!brush.venueFloor;
      Scene.hop(x,y);
      const held=Scene.debug().P;
      walk(.3,-1,2.5);
      const angled=held.venueFloor===v&&!held.venueSteps;
      return {started,returned,stayed,angled};
    },id);
    const homes=profile!=='desktop'?[]:await frame.evaluate(()=>{
      const {walk,venueStairEdges}=window.__stairs;
      const plot=[[343,353],[383,363],[431,363],[231,441],[309,449],[337,451],[393,477]];
      const cases=[];
      const layouts=Estates.catalog.filter(blueprint=>blueprint.floors>1).map(blueprint=>[blueprint.id,false]);
      layouts.push(['1-manor',true]);
      for(const [id,saved] of layouts){
        Scene.hop(...Scene.towns()[1]);
        const blueprint=Estates.plan(id);
        const {world}=Scene.debug();
        const site=plot.find(([x,y])=>{
          for(let yy=y-3;yy<y+blueprint.h+4;yy++)for(let xx=x-3;xx<x+blueprint.w+4;xx++)
            world.seen[yy*world.w+xx]=1;
          return !Scene.estateFits({kind:'house',blueprint,x,y}).why;
        });
        if(!site)throw Error('No usable test lot for '+id);
        const [x,y]=site,{w,h}=blueprint;
        const quote=Scene.estateFits({kind:'house',blueprint,x,y});
        const piece={id:'saved-shelf',shape:'shelf',transform:{kind:'floor',floor:0,x:w-2.68,y:h-2.5,turn:0}};
        const home={id:'stairs-fixture',name:id,blueprint:id,layout:2,householdLayout:1,x,y,w,h,
          r:Scene.estateRegion(x,y),land:quote.cells,gate:quote.gate,chest:[],
          furnishings:{pieces:saved?[piece]:[]},cleared:Object.fromEntries(quote.objects.map(o=>[o.id,o]))};
        const placed=JSON.stringify(home.furnishings);
        Scene.addHome(home);
        const b=Scene.debug().world.blds.find(b=>b.home===home),results=[];
        for(const f of b.estateStairs)for(const down of [false,true]){
          const at=down?f.landing:f.street,source=down?f.floor:f.floor-1;
          const restored=Scene.restoreVenue({v:1,id:'estate:'+home.id,r:home.r,f:source,layout:2,x:at[0]-x,y:at[1]-y});
          const p=Scene.debug().P;
          walk(0,down?1:-1,2.5);
          const [left,right]=venueStairEdges(f);
          results.push({down,source,width:right-left,restored,at:[p.fx,p.fy],floor:p.venueFloor?.floor||0,
            pass:restored&&(p.venueFloor?.floor||0)===(down?f.floor-1:f.floor)&&!p.venueSteps});
        }
        cases.push({id,saved,preserved:placed===JSON.stringify(home.furnishings),results});
        Scene.hop(x,y+h+2);
        Scene.dropHome(home.id);
      }
      return cases;
    });
    const report={profile,viewport:options.viewport,widths,cases,errors,margins,homes,flightCount:inventory.length,
      flightFailures:inventory.filter(v=>v.results.some(x=>!x.pass))};
    if(folder){
      await fs.writeFile(folder+'/'+profile+'-flights.json',JSON.stringify(inventory,null,2));
      await fs.writeFile(folder+'/'+profile+'-report.json',JSON.stringify(report,null,2));
      await frame.evaluate(id=>{
        const flight=Scene.venues().find(v=>v.id===id);
        Scene.hop(...flight.street);
      },id);
      await frame.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:15000});
      await frame.evaluate(()=>window.__stairs.walk(0,-1,.96));
      await page.screenshot({path:folder+'/'+profile+'-haverly-midflight.png'});
    }
    console.log(JSON.stringify(report,null,2));
    assert.deepEqual(errors,[]);
    assert.deepEqual(inventory.flatMap(v=>v.results.filter(x=>!x.pass).map(x=>({id:v.id,...x}))),[]);
    assert.deepEqual(homes.filter(home=>!home.preserved||home.results.some(result=>!result.pass)),[]);
    assert.deepEqual(margins,{started:true,returned:true,stayed:true,angled:true});
    for(const test of cases)assert.equal(test.at[2],test.descending?0:1,JSON.stringify(test));
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
