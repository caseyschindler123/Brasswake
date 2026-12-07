// Local visual fixture. Start test/server.js against the desired production build first.
// node test/capture-town-interiors.cjs <port> <output> <audit|phone|desktop> [region,region]
require('./browser-path');
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');

const [, , port, directory, mode, regions = '1,2,3,4,5,6,7,8'] = process.argv;
if (!port || !directory || !['audit', 'phone', 'desktop'].includes(mode)) throw Error('Expected port, output directory and mode');
const output = path.resolve(directory);
const selected = regions.split(',').map(Number);
const selection = process.env.BW_INTERIOR_SELECTION;

async function collect(browser, towns) {
  const desktop = mode === 'desktop';
  const context = await browser.newContext({viewport: desktop ? {width:1280,height:800} : {width:390,height:720},
    isMobile:!desktop, hasTouch:!desktop, deviceScaleFactor:1, serviceWorkers:'block'});
  const page = await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`http://localhost:${port}/__visual?scene=tallyport`);
  await page.waitForFunction(()=>document.body.dataset.ready||document.body.dataset.error,null,{timeout:60000});
  const error=await page.locator('body').getAttribute('data-error');
  if(error)throw Error(error);
  const frame = page.frames().find(frame => frame.url().includes('visual_test=1'));
  const coach=frame.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  let inventory=await frame.evaluate(regions=>{
    const venues=Scene.venues();
    return Scene.debug().world.blds.filter(b=>regions.includes(b.r)&&b.enter&&!b.home).flatMap(b=>[
      {r:b.r,id:b.plan.id,floor:0},...venues.filter(v=>v.building===b).map(v=>({r:b.r,id:b.plan.id,floor:v.floor})),
    ]).sort((a,b)=>a.r-b.r||a.id.localeCompare(b.id)||a.floor-b.floor);
  },towns);
  if(selection){
    const keys=new Set(JSON.parse(await fs.readFile(selection,'utf8')));
    inventory=inventory.filter(scene=>keys.has(`${scene.id}:${scene.floor}`));
  }
  const results=[];
  for(const scene of inventory){
    try{
      const result=await frame.evaluate(({id,floor})=>{
        const {world,measuredFurnishingPlan,measuredWallDressing,regionalWallDressing}=Scene.debug();
        const building=world.blds.find(b=>b.plan?.id===id);
        const venue=floor&&Scene.venues().find(v=>v.building===building&&v.floor===floor);
        if(venue&&!Scene.restoreVenue({v:1,id:venue.id,r:venue.r,f:floor}))throw Error('Cannot restore public floor');
        const map=venue?venue.room:world, room=venue?map.blds[0]:building;
        const {x:bx,y:by,w,h}=building;
        const starts=venue?[map.entry||[venue.landing[0]-bx,venue.landing[1]-by]]:
          building.plan.doors.map(d=>[d.inside.x,d.inside.y]);
        if(!starts.length)throw Error('No registered entry point');
        if(!venue)Scene.hop(bx+starts[0][0],by+starts[0][1]);
        const localIndex=(x,y)=>y*w+x;
        const index=(x,y)=>venue?y*map.w+x:(by+y)*world.w+bx+x;
        const free=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&
          [Buildings.FLOOR,Buildings.DOOR].includes(room.plan.tiles[localIndex(x,y)])&&
          !map.solid[index(x,y)]&&!map.occ.get(index(x,y))?.solid;
        const movement=Scene.debug().movementClear;
        const neighbours=[[1,0],[-1,0],[0,1],[0,-1]];
        const accessible=starts.map(start=>{
          const seen=new Set([localIndex(...start)]),queue=[start];
          for(const [x,y] of queue)for(const [dx,dy] of neighbours){
            const nx=x+dx,ny=y+dy,key=localIndex(nx,ny);
            if(seen.has(key)||!free(nx,ny)||!movement(bx+x,by+y,bx+nx,by+ny))continue;
            seen.add(key);queue.push([nx,ny]);
          }
          return {start,cells:[...seen].sort((a,b)=>a-b)};
        });
        const reachable=new Set(accessible.flatMap(route=>route.cells));
        const features=(venue?map.ents:world.ents).filter(e=>e.venueId===id||venue&&e.venueFloor===venue)
          .map(e=>({name:e.name,x:e.x-bx,y:e.y-by})).filter(e=>e.x>=0&&e.y>=0&&e.x<w&&e.y<h);
        const landings=Scene.venues().filter(v=>v.building===building).filter(v=>!floor||v===venue)
          .map(v=>{const at=floor?v.landing:v.street;return {name:v.name,x:at[0]-bx,y:at[1]-by};});
        const stations=[...features,...landings].map(({name,x,y})=>({name,x,y,
          reachable:[[0,0],...neighbours].some(([dx,dy])=>x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h&&
            reachable.has(localIndex(x+dx,y+dy)))}));
        const dressing=room.interiorDressing;
        const measured=building.measured?.levels.find(l=>l.name===(floor<0?'Cellar':floor>0?'Upper':'Ground'));
        const measuredPlan=measured&&measuredFurnishingPlan?.(building.measured,measured);
        const supported=(id,pose,settings)=> (settings||[]).map(([prop,x,y,turn=0])=>({prop,
          supported:!!BW_FURNISHINGS.placeProp(id,pose,'top',prop,{x,y,turn})}));
        const pieces=(dressing?.pieces||[]).map(p=>({name:p.key,x:p.x,y:p.y,id:p.furnishingId,stock:p.caseStock,
          sleepingWall:p.sleep&&[p.sleep.wall.a,p.sleep.wall.b],
          wall:p.wall&&[p.wall.a,p.wall.b],caseBack:p.wall&&p.furnishingId?BW_FURNISHINGS.footprint(p.furnishingId,p).slice(0,2):undefined,
          wallContact:p.wall&&p.furnishingId?BW_FURNISHINGS.footprint(p.furnishingId,p).slice(0,2).every(([x,y])=>
            Math.abs((x-p.wall.a[0])*p.wall.normal[0]+(y-p.wall.a[1])*p.wall.normal[1]+.13)<1e-6):undefined,
          props:supported(p.furnishingId,p,p.settings),blocking:p.cells||[],approach:p.approach}));
        const tables=[...(dressing?.legacyTables||[])].map(([f,p])=>({name:f.fit?.[0]||f.p,x:p.x,y:p.y,id:p.id,
          props:supported(p.id,p,p.settings)}));
        const measuredFixtures=(measured?.fit||[]).map(f=>{
          const m=measuredPlan?.get(f);
          const wall=m?.wall&&[m.wall.ia,m.wall.ib];
          const back=wall&&BW_FURNISHINGS.footprint(m.id,m.pose).slice(0,2);
          const wallContact=wall&&back.every(([x,y])=>{
            const [[ax,ay],[bx,by]]=wall;
            return Math.abs((x-ax)*(by-ay)-(y-ay)*(bx-ax))<1e-6;
          });
          return {name:f[0],id:m?.id,wall:m?.wall&&[m.wall.ia,m.wall.ib],substitute:m?.substitute,reason:m?.reason,
            wallContact,props:supported(m?.id,m?.pose,m?.settings)};
        });
        const focal=(dressing?.drawingRoom&&dressing.pieces.find(p=>p.key==='reader'||p.key==='tea'))||
          dressing?.focal||measured?.fit?.find(f=>/desk|supper|chart table/i.test(f[0]));
        const focus=focal&&(Array.isArray(focal)?[focal[1]+focal[3]/2,focal[2]+focal[4]/2]:[focal.x,focal.y]);
        const subject=focus||[w*.52,h*.53];
        const positions=[...reachable].map(i=>[i%w,Math.floor(i/w)]).filter(([x,y])=>free(x,y));
        positions.sort((a,b)=>Math.hypot(a[0]-subject[0],a[1]-subject[1])-Math.hypot(b[0]-subject[0],b[1]-subject[1]));
        const at=positions[0]||starts[0];
        if(venue)Scene.restoreVenue({v:1,id:venue.id,r:venue.r,f:floor,x:at[0],y:at[1]});
        else Scene.hop(bx+at[0],by+at[1]);
        const reserved=[];
        for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(map.solid[index(x,y)])reserved.push(localIndex(x,y));
        const excludedGroundLamps=floor>0?world.props.filter(o=>o.kind==='lamp'&&
          o.x>=bx&&o.x<bx+w&&o.y>=by&&o.y<by+h&&room.plan.tiles[localIndex(o.x-bx,o.y-by)]===Buildings.FLOOR)
          .map(o=>[o.x-bx,o.y-by]):[];
        const measuredUses=measured?.rooms.map(room=>room.n).filter(name=>!/^(open court|stair hall|stairs?|landing)$/i.test(name));
        const purpose=dressing?.purpose||measuredUses?.join(' · ')||
          (building.slot==='architect'?'Review building plans and survey notes':venue?.name||building.name);
        return {name:venue?.name||building.name||id,building:building.name||id,slot:building.slot,purpose,w,h,at:Scene.pos(),
          inside:!Scene.outdoors(),routes:accessible,stations,reserved,pieces,tables,excludedGroundLamps,
          storage:[...(dressing?.legacyCases||[])].map(([f,p])=>({name:f.fit?.[0]||f.p,mounted:p.mounted,substitute:p.hidden?'Retired':'Chest',
            props:supported('low-storage-chest',p,p.settings)})),
          measured:measuredFixtures,rooms:measured?.rooms.map(room=>room.n)||[],
          rugs:dressing?.carpets||measured?.dressing?.rugs||[],frame:dressing?.frame||measured?.mount?.[0],
          wallDetails:measured?measuredWallDressing?.(building.measured,measured)||[]:
            dressing?regionalWallDressing?.(building,room,venue)||[]:[],
          activity:dressing?.activityMount?.kind,
          existing:(room.furniture||[]).map(f=>f.fit?.[0]||f.label||f.p),
          omitted:dressing?.omitted||[],occupiedSeats:dressing?.seats.size||0};
      },scene);
      if(mode!=='audit'){
        await frame.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:35000});
        const png=`${mode}-${scene.id}-${scene.floor}.png`;
        await page.screenshot({path:path.join(output,png),timeout:35000});
        result.png=png;
        if(desktop&&result.w+result.h>30){
          const overview=`overview-${scene.id}-${scene.floor}.png`;
          await page.setViewportSize({width:2560,height:1440});
          await frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
          await page.screenshot({path:path.join(output,overview),timeout:35000});
          await page.setViewportSize({width:1280,height:800});
          result.overview=overview;
        }
      }
      results.push({...scene,...result});
    }catch(error){
      results.push({...scene,error:error.message});
      console.error(`${mode} ${scene.id}/${scene.floor}: ${error.message.split('\n')[0]}`);
    }
  }
  const report=path.join(output,`${mode}-${towns.join('-')}.json`);
  if(selection){
    const previous=await fs.readFile(report,'utf8').catch(error=>{
      if(error.code!=='ENOENT')throw error;
      return '{"results":[],"errors":[]}';
    });
    const prior=JSON.parse(previous);
    const merged=new Map([...prior.results,...results].map(f=>[`${f.id}:${f.floor}`,f]));
    await fs.writeFile(report,JSON.stringify({results:[...merged.values()],errors:[...prior.errors,...errors]},null,2));
  }else await fs.writeFile(report,JSON.stringify({results,errors},null,2));
  console.log(`${mode} ${towns.join(',')}: ${results.filter(result=>!result.error).length}/${inventory.length} floors; ${errors.length} page errors`);
  await context.close();
}

async function run() {
  await fs.mkdir(output,{recursive:true});
  const browser=await chromium.launch();
  try {await collect(browser,selected);}finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
