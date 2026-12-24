const {test,expect}=require('@playwright/test');
const measureNamedWorker=require('../measure-town-window.cjs');
const {drivePath}=require('./movement');
const {observeErrors,screenshot}=require('./flow');

// Independent December 23 survey. Lot x/y/w/h, door x/y, outside x/y, width in tiles.
const surveyedDoors=require('./pilgrimage-doors.json');
const grounds=require('../../src/pilgrimage_competition_grounds');
const townPlan=require('../../src/pilgrimage_town_plan');

test('eight town surveys preserve all public entrances and round trips to the tournament gates',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  const sites=Array.from({length:8},(_,i)=>{
    const {id,region,parcel,gate,approach,board}=grounds.surveyed(i+1);
    return {id,region,parcel,gate,approach,board};
  });
  expect(surveyedDoors).toHaveLength(189);
  const failures=await frame.evaluate(({doors,moves,sites})=>{
    const {world:m}=Scene.debug(),failed=[];
    const index=(x,y)=>x+y*m.w;
    const same=(a,b)=>a?.[0]===b[0]&&a?.[1]===b[1];
    const find=m.ents.find(e=>e.pid==='p4-1'),marker=m.sites.find(s=>s.id==='p4-1');
    if(!find||!marker||marker.x!==find.x||marker.y!==find.y||
      ![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>{
        const i=index(find.x+dx,find.y+dy);
        return m.t[i]!==4&&!m.solid[i]&&!m.occ.has(i)&&!m.pilgrimageSiteCells.has(i);
      }))failed.push(['Four Fords rural approach']);
    if(m.surveyCrossingFailures?.length!==0||m.surveyRoadCrossings.filter(c=>c.plank).length!==4)
      failed.push(['small bridge survey',m.surveyCrossingFailures]);
    const lot=(x,y,w,h)=>m.blds.find(b=>b.x===x&&b.y===y&&b.w===w&&b.h===h&&b.enter);
    for(const [x,y,w,h,u,v,a,b,span] of doors){
      const building=lot(x,y,w,h);
      const d=building?.plan?.doors.find(p=>x+p.x===u&&y+p.y===v);
      if(!d||x+d.outside.x!==a||y+d.outside.y!==b||(d.span||1)!==span){
        failed.push(['door',x,y,u,v]);continue;
      }
      for(let j=0;j<span;j++)for(let k=0;k<3;k++){
        const tx=a+j*(b-v)+k*(a-u),ty=b+j*(a-u)+k*(b-v),i=index(tx,ty);
        if(tx===1535&&ty===1095)continue; // Kell turns onto the side stairs.
        if(m.t[i]===4||m.solid[i]||m.venueRoofs.has(i))failed.push(['approach',u,v,tx,ty]);
      }
    }
    for(const [r,,,x,y,w,h] of moves){
      const b=lot(x,y,w,h);
      if(b?.r!==r){failed.push(['move',r,x,y]);continue;}
      for(const venue of m.venues.values()){
        if(venue.building!==b)continue;
        const {stair,street,landing}=venue,i=index(stair.x,stair.y);
        const registered=venue.measuredFlight?m.measuredStairs.get(i)?.includes(venue):m.venueStairs.get(i)===venue;
        if(!registered||[[stair.x,stair.y],street,landing].some(([a,b])=>a<x||a>=x+w||b<y||b>=y+h))
          failed.push(['stair return',r,x,y]);
      }
    }
    for(const [x,y] of [[1028,2087],[1679,2691],[1681,2690],[1516,415],[1518,415],[1518,417]]){
      const i=index(x,y);
      if(m.o[i]||m.solid[i]||m.t[i]>1)failed.push(['gate sightline',x,y]);
    }
    const barrier=(i,j)=>m.regionalBarriers.has(Math.min(i,j)+':'+Math.max(i,j));
    if(!barrier(index(1535,1094),index(1535,1095)))failed.push(['Kell rail']);
    for(const {id,region:r,parcel,gate,board,approach} of sites){
      const pitch=m.pilgrimageGrounds.get(id),chart=m.cartography;
      if(!pitch?.parcel||Object.keys(parcel).some(k=>pitch.parcel[k]!==parcel[k])||
        !same(pitch.gate,gate)||!same(pitch.approach,approach)){
        failed.push(['official site',r]);continue;
      }
      const npc=m.ents.find(e=>e.id===id+'-board');
      if(!npc||!same([npc.x,npc.y],board))failed.push(['board',r]);
      if(barrier(index(...pitch.entrance),index(...pitch.railView)))failed.push(['closed aisle',r]);
      const view=index(...pitch.watchView);
      if(m.solid[view]||m.occ.has(view)||!m.rockTravelLandings.has(view))failed.push(['watch rail',r]);
      const start=m.spots['dojo'+r];
      for(const mode of ['official','practice']){
        const at=chart.named.get('pilgrimage:'+mode+':'+r)?.at;
        const target=m.pilgrimageGrounds.get('pilgrimage-'+mode+'-'+r);
        if(!at||!target||!same(at,target.gate)||!start||
          !chart.navigator.route(start,at,[])?.path||!chart.navigator.route(at,start,[])?.path)
          failed.push(['round trip',r,mode]);
      }
    }
    return failed;
  },{doors:surveyedDoors,moves:townPlan.moves,sites});
  expect(failures).toEqual([]);
  for(const {region,approach} of sites){
    await frame.evaluate(at=>Scene.hop(...at),approach);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    await screenshot(page,info,'town-'+region+'-stadium-approach');
  }
  // Exercise a real board while the crowd is present. Nearby exhibition
  // fighters used to enter the player's combat HUD as two hostile pursuers.
  const rail=await frame.evaluate(()=>{
    const pitch=Scene.pilgrimageGround(8);
    __bw.A.worlds[__bw.A.world].calendar.elapsedMs=WorldCalendar.phaseStart(1,'day')+7000;
    Scene.hop(...pitch.gate);
    __bw.HOST.interact(Scene.find(e=>e.id===pitch.id+'-board'));
    return pitch.watchView;
  });
  await frame.getByRole('button',{name:'Watch a bout',exact:true}).click();
  await frame.waitForFunction(()=>Scene.pilgrimageWatching()?.region===8&&Scene.debug().viewSettled);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(rail);
  expect(await frame.evaluate(()=>Scene.ents().filter(e=>e.pilgrimageSpectator).length)).toBe(2);
  await expect(frame.locator('#toast')).not.toContainText('This menu is no longer available.');
  await screenshot(page,info,'town-8-exhibition');
  expect(await frame.evaluate(()=>Scene.endPilgrimageWatch())).toBe(true);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(sites[7].gate);
  expect(errors).toEqual([]);
});

for(const first of [1,3,5,7])test('regional architect shops have native doors, interior vendors and chart approaches in towns '+first+' and '+(first+1),async({page})=>{
  test.setTimeout(90000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  await frame.evaluate(()=>{__bw.S.gold=100;__bw.S.bank.gold=100000;__bw.S.deeds=[];});
  for(const r of [first,first+1]){
    const site=await frame.evaluate(r=>{
      const {world:m}=Scene.debug(),b=m.blds.find(b=>b.plan?.id==='architect-'+r),d=b.plan.doors[0];
      const vendors=m.ents.filter(e=>e.kind==='architect'&&e.r===r);
      if(vendors.length!==1)throw Error('Expected one architect in region '+r);
      const e=vendors[0],place=m.cartography.named.get('service:'+r+':architect');
      const world=p=>[b.x+p.x,b.y+p.y];
      const inside=world(d.inside),start={x:inside[0],y:inside[1],steps:[]};
      const q=[start],seen=new Set([start.x+','+start.y]);let found;
      for(let k=0;k<q.length;k++){
        const {x,y,steps}=q[k];
        if(Math.abs(x-e.x)+Math.abs(y-e.y)===1){found=steps;break;}
        for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
          const nx=x+dx,ny=y+dy,id=nx+','+ny,i=ny*m.w+nx;
          if(!Buildings.walkable(b.plan,nx-b.x,ny-b.y)||m.solid[i]||m.occ.has(i)||seen.has(id))continue;
          seen.add(id);q.push({x:nx,y:ny,steps:[...steps,[nx,ny]]});
        }
      }
      if(!found||e.venueId!==b.plan.id)throw Error('Architect counter has no path in region '+r);
      Scene.hop(...world(d.outside));
      return {outside:world(d.outside),marker:place?.at,door:world(d),inside,path:found,name:e.name,
        painted:!!e.npcLook,hasCounter:b.furniture.some(f=>f.fit?.[0]==='Drafting counter')};
    },r);
    expect(site.marker).toEqual(site.outside);
    expect(site.painted).toBe(true);
    expect(site.hasCounter).toBe(true);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    await drivePath(frame,[site.door,site.inside,...site.path],false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(site.path.at(-1)||site.inside);
    expect(await frame.evaluate(r=>{
      const {world,regionalBuildingCache}=Scene.debug();
      return regionalBuildingCache().architectWorkwall(world.blds.find(b=>b.plan?.id==='architect-'+r));
    },r)).toBe(true);
    const tap=await frame.evaluate(r=>{
      const {zoom}=Scene.debug(),e=Scene.find(e=>e.kind==='architect'&&e.r===r);
      const [x,y]=Scene.projectGround(e.fx+.5,e.fy+.5);
      return {x,y:y-8*zoom};
    },r);
    await frame.locator('#stage').click({position:tap});
    await expect(frame.locator('[data-menu-page="estate.architect"] [data-menu-action="quoteestate"]')).toHaveCount(r===8?5:4);
    const total=await frame.evaluate(()=>__bw.S.gold+__bw.S.bank.gold);
    await frame.locator('[data-menu-page="estate.architect"] [data-menu-action="quoteestate"][data-menu-target="'+r+'-cottage"]').click();
    await frame.locator('[data-menu-page="estate.quote"] [data-menu-action="confirmestate"]').click();
    await expect.poll(()=>frame.evaluate(()=>__bw.S.gold+__bw.S.bank.gold)).toBe(total-4000);
    expect(await frame.evaluate(()=>__bw.S.deeds.at(-1).blueprint)).toBe(r+'-cottage');
    await frame.getByRole('button',{name:'Close',exact:true}).click();
  }
  expect(errors).toEqual([]);
});

test('continuous wall material matches across depth slices on both axes and at fractional zoom',async({page})=>{
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const proof=await frame.evaluate(()=>{
    const tile=document.createElement('canvas');
    tile.width=72;tile.height=61;
    const art=tile.getContext('2d'),data=art.createImageData(tile.width,tile.height);
    for(let y=0;y<tile.height;y++)for(let x=0;x<tile.width;x++){
      const i=(y*tile.width+x)*4;
      data.data.set([Math.floor(100+60*Math.sin(x/7)),Math.floor(105+65*Math.cos(y/9)),88,255],i);
    }
    art.putImageData(data,0,0);
    const out=[];
    for(const alongEast of [true,false])for(const zoom of [1,1.37]){
      const a=[1.13,1.37],b=alongEast?[7.24,a[1]]:[a[0],7.24];
      const pr=(x,y,z=0)=>[222+(x-y)*23,101+(x+y)*11.5-z*15];
      const mid=a.map((v,i)=>v+(b[i]-v)*.49);
      const low=mid.map((v,i)=>v-(b[i]-a[i])*.006),high=mid.map((v,i)=>v+(b[i]-a[i])*.006);
      const image=(parts)=>{
        const c=document.createElement('canvas');c.width=530;c.height=360;
        const g=c.getContext('2d');g.setTransform(zoom,0,0,zoom,.23,.57);
        for(const [a,b] of parts)Scene.debug().regionalWall(g,pr,tile,a,b,0,2.75,'#998161',.17);
        return g.getImageData(0,0,c.width,c.height);
      };
      const whole=image([[a,b]]),split=image([[a,high],[low,b]]);
      let count=0,delta=0;
      for(const distance of [-.075,-.050,-.02,0,.02,.050,.075]){
        for(const z of [.42,1.03,1.52,2.1]){
          const at=mid.map((v,i)=>v+(b[i]-a[i])*distance);
          const [x,y]=pr(...at,z).map(n=>n*zoom);
          const k=(Math.floor(y+.57)*whole.width+Math.floor(x+.23))*4;
          if(Math.min(whole.data[k+3],split.data[k+3])>250)count++;
          delta=Math.max(delta,...[0,1,2,3].map(i=>Math.abs(whole.data[k+i]-split.data[k+i])));
        }
      }
      out.push({alongEast,zoom,count,delta});
    }
    return out;
  });
  for(const row of proof){
    expect(row.count).toBe(28);
    expect(row.delta).toBeLessThanOrEqual(5);
  }
});

test('town camera moves static door and eave points together at backing-pixel boundaries',async({page})=>{
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const proof=await frame.evaluate(()=>{
    Scene.pause();
    const {P,draw,TS,zoom}=Scene.debug(), start=[P.fx,P.fy];
    const anchors=[[P.x+.27,P.y+1.63],[P.x-1.12,P.y+.118]];
    const sample=()=>anchors.map(([x,y])=>Scene.projectGround(x,y).map(v=>v*TS/16/zoom));
    const first=sample();
    let drift=0,travel=0;
    for(let i=1;i<=12;i++){
      P.fx=start[0]+i*.019;
      P.fy=start[1]+i*.006;
      draw();
      const shift=sample().map((point,k)=>point.map((v,axis)=>v-first[k][axis]));
      for(let axis=0;axis<2;axis++){
        travel=Math.max(travel,Math.abs(shift[0][axis]));
        drift=Math.max(drift,Math.abs(shift[0][axis]-shift[1][axis]),
          Math.abs(shift[0][axis]-Math.round(shift[0][axis])));
      }
    }
    return {drift,travel};
  });
  expect(proof.travel).toBeGreaterThan(2);
  expect(proof.drift).toBeLessThan(0.0001);
});

test('all eight town walks use the approved entrances and physical grade graph',async({page})=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const proof=await frame.evaluate(()=>{
    const {world,movementClear}=Scene.debug(),failures=[];
    const cell=([x,y])=>x+y*world.w;
    const clear=(from,to)=>movementClear(...from,...to)&&movementClear(...to,...from);
    let count=0;
    for(const d of RegionalWalks.slice(1)){
      const start=world.cartography.named.get('town'+d.r).at;
      for(const b of world.blds.filter(b=>b.r===d.r&&b.enter))for(const door of b.plan.doors){
        const end=[b.x+door.outside.x,b.y+door.outside.y];
        if(!world.cartography.navigator.route(start,end,[],16384)&&world.occ.get(cell(end))?.kind!=='dojo')
          failures.push({id:b.plan.id,end,reason:'route from town square'});
        // A measured cart opening can have one leaf beside a work surface.
        const passable=Array.from({length:door.span??1},(_,leaf)=>{
          const xy=p=>[b.x+p.x+leaf*door.facing.y,b.y+p.y+leaf*door.facing.x];
          const [outside,sill,inside]=[door.outside,door,door.inside].map(xy);
          return [outside,sill,inside].every(p=>!world.solid[cell(p)])&&
            clear(end,outside)&&clear(outside,sill)&&clear(sill,inside);
        }).some(Boolean);
        if(!passable)failures.push({id:b.plan.id,end,reason:'doorway threshold'});
        count++;
      }
    }
    const shared=world.blds.filter(b=>b.r===8&&b.partySeams);
    const pairs=shared.length;
    // Only actual neighbours share wall collision after the move.
    for(const b of shared)if(!b.partySeams.some(([x,y,a,c])=>
      (a===b||c===b)&&x===a.x+a.w&&x===c.x&&y>=Math.max(a.y,c.y)&&y<Math.min(a.y+a.h,c.y+c.h)))
      failures.push({id:b.plan.id,reason:'detached party wall'});
    const elevated=world.blds.filter(b=>b.r===2&&b.regionalRise>0).length;
    const mapRoom=world.cartography.destinations.find(p=>p.r===2&&p.type==='cartographer'&&p.building.cartographer);
    const mapRoomStreet=!!world.cartography.navigator.route(world.cartography.named.get('town2').at,mapRoom.at,[],16384);
    const shops=world.blds.filter(b=>b.regionalTrade&&world.cartography.destinations.some(p=>p.building===b)).length;
    const casino=world.blds.find(b=>b.plan?.id==='casino-3');
    const candidate=world.ents.find(e=>e.r===2&&e.kind==='rival');
    const rivalApproach=[[0,1],[0,-1],[1,0],[-1,0]].some(([dx,dy])=>{
      const x=candidate.x+dx,y=candidate.y+dy,i=x+y*world.w;
      return !world.solid[i]&&world.t[i]!==4&&movementClear(x,y,candidate.x,candidate.y)&&
        !!world.cartography.navigator.route(world.cartography.named.get('town2').at,[x,y]);
    });
    const courtyard=movementClear(...Geography.fromTownSurvey(2,628.25,1004.88),...Geography.fromTownSurvey(2,628.25,1004.26));
    return {count,failures,pairs,elevated,mapRoomStreet,shops,casino:Geography.toTownSurvey(3,casino.x,casino.y)[0],courtyard,rivalApproach};
  });
  // The expanded shoreline places the Map Room on a different dry parcel.
  expect(proof).toEqual({count:189,failures:[],pairs:8,elevated:14,mapRoomStreet:true,shops:6,casino:580,courtyard:false,rivalApproach:true});
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  for(const id of ['building-2-607-1026','building-2-662-1028','building-6-610-427','building-7-628-165']){
    const [outside,sill,inside]=await frame.evaluate(id=>{
      const b=Scene.debug().world.blds.find(b=>b.plan?.id===id),door=b.plan.doors[0];
      return [door.outside,door,door.inside].map(p=>[b.x+p.x,b.y+p.y]);
    },id);
    await frame.evaluate(outside=>Scene.hop(...outside),outside);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    await drivePath(frame,[sill,inside],false);
    expect(await frame.evaluate(()=>Scene.pos()),id).toEqual(inside);
    await drivePath(frame,[sill,outside],false);
    expect(await frame.evaluate(()=>Scene.pos()),id).toEqual(outside);
  }
  // Take the full Kell flight through normal input. The adjacent retaining
  // face is not an alternative path to the archive.
  const flight=await frame.evaluate(()=>Array.from({length:9},(_,i)=>Geography.fromTownSurvey(6,618,432-i)));
  await frame.evaluate(at=>Scene.hop(...at),flight[0]);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await drivePath(frame,flight.slice(1),false);
  const high=await frame.evaluate(()=>{
    const {P,regionalElevation,movementClear}=Scene.debug();
    return {at:Scene.pos(),z:regionalElevation(P.fx,P.fy),
      wall:movementClear(...Geography.fromTownSurvey(6,619,426),...Geography.fromTownSurvey(6,620,426))};
  });
  expect(high.at).toEqual(flight.at(-1));expect(high.z).toBeCloseTo(2.16,1);expect(high.wall).toBe(false);
  await drivePath(frame,flight.slice(0,-1).reverse(),false);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(flight[0]);
  expect(errors).toEqual([]);
});

test('paved courtyard walls block conversation and leave nearby open contact available',async({page})=>{
  test.setTimeout(90000);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const proof=await frame.evaluate(()=>{
    const {world,P,movementClear,interactionDistance}=Scene.debug();
    const [from,across,beside]=[[628,1004],[628,1005],[629,1004]].map(at=>Geography.fromTownSurvey(2,...at));
    const snapshot={x:P.x,y:P.y,fx:P.fx,fy:P.fy};
    const actor=([x,y])=>({kind:'folk',x,y,fx:x,fy:y});
    const oldStyle=at=>Number.isFinite(InteractionRules.distance(P,actor(at),world,null,1.75));
    const contact=at=>Number.isFinite(interactionDistance(actor(at)));
    try{
      Object.assign(P,{x:from[0],y:from[1],fx:from[0],fy:from[1]});
      return {paving:oldStyle(across),wallBlocksMotion:!movementClear(...from,...across),
        wallBlocksContact:!contact(across),openContact:contact(beside)};
    }finally{Object.assign(P,snapshot);}
  });
  expect(proof).toEqual({paving:true,wallBlocksMotion:true,wallBlocksContact:true,openContact:true});
});

test('live window apertures show a named worker without exposing solid east and south walls',async({page},info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  const sides=new Set();
  for(const [id,r,x,y] of [['civic-3',3,579,760],['civic-7',7,642,149],['civic-4',4,358,720]]){
    await frame.evaluate(([r,x,y])=>Scene.hop(...Geography.fromTownSurvey(r,x,y)),[r,x,y]);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    const before=await frame.evaluate(id=>{
      const {world,regionalWindows,regionalBuildingCache,interactionDistance}=Scene.debug(),worker=world.ents.find(e=>e.regionalDuty?.b.plan.id===id);
      if(!worker)throw Error('No local worker for '+id);
      const {apertures,bytes,budget,actors}=regionalWindows(),cache=regionalBuildingCache();
      const windows=apertures.filter(w=>w.b.plan.id===id&&!String(w.id).includes('door'));
      return {feet:[worker.fx,worker.fy],outsideDistance:interactionDistance(worker),actors,bytes,budget,
        surfaceBytes:cache.surfaces,surfaceBudget:cache.surfaceBudget,visible:windows.flatMap(w=>w.actors),
        sides:windows.map(w=>w.side)};
    },id);
    expect(before.outsideDistance).toBe(Infinity);
    expect(before.bytes).toBeLessThanOrEqual(before.budget);
    expect(before.surfaceBytes).toBeGreaterThan(0);
    expect(before.surfaceBytes).toBeLessThanOrEqual(before.surfaceBudget);
    before.sides.forEach(side=>sides.add(side));
    if(id==='civic-3'){
      expect(before.actors).toBeGreaterThan(0);
      let first=null;
      await expect.poll(async()=>{
        const next=await frame.evaluate(measureNamedWorker,{id,key:null,atHome:true});
        if(!next)return 0;
        first=next;
        return first.changed;
      },{timeout:25000,intervals:[180,250,250,300]}).toBeGreaterThan(3);
      expect(first.name).toBe('Hall assistant');
      expect(first.outsideSolid).toBe(0);expect(first.label).toBe(false);expect(first.outside).toBe(false);
      const center=first.pixel.reduce(([x,y],[u,v])=>[x+u/4,y+v/4],[0,0]);
      await frame.locator('#stage').click({position:{x:center[0],y:center[1]}});
      expect(await frame.evaluate(id=>__bw.CE?.regionalDuty?.b?.plan.id===id,id)).toBe(false);
      await info.attach('window-worker-visible',{body:Buffer.from(first.clips.visible.split(',')[1],'base64'),contentType:'image/png'});
      await info.attach('window-worker-hidden',{body:Buffer.from(first.clips.hidden.split(',')[1],'base64'),contentType:'image/png'});
    }
  }
  expect([...sides].sort()).toEqual(['east','south']);
  expect(errors).toEqual([]);
});

test('solid town shutters appear edge-on on both street faces and prop open over Brackwater sills',async({page},info)=>{
  test.setTimeout(125000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  const places=await frame.evaluate(()=>{
    const {world:m}=Scene.debug();
    const scans=[[3,579,760],[4,358,720],[7,642,149],[8,369,166],[8,322,183]]
      .map(at=>Geography.fromTownSurvey(...at));
    const marsh=m.blds.find(b=>b.plan?.id==='civic-2'),door=marsh.plan.doors[0];
    scans.push([marsh.x+door.outside.x,marsh.y+door.outside.y]);
    return scans;
  });
  const needed=new Set(['east','south','awning']);
  let closedSeen=0;
  for(const at of places){
    await frame.evaluate(at=>Scene.hop(...at),at);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    const visible=await frame.evaluate(()=>{
      const {regionalWindows}=Scene.debug(),box=document.querySelector('#stage').getBoundingClientRect();
      const apertures=regionalWindows().apertures,closed=Scene.townCatalogAudit().closedWindows;
      const exposed=closed.filter(s=>apertures.some(w=>w.b.plan.id===s.building&&w.id===s.id));
      const open=apertures.filter(w=>w.mode==='ajar'||w.mode==='awning').filter(w=>
        w.pixel.every(([x,y])=>x>20&&x<box.width-20&&y>20&&y<box.height-60))
        .map(w=>({side:w.side,mode:w.mode,id:w.b.plan.id,pixel:w.pixel}));
      return {open,closed:closed.length,exposed};
    });
    expect(visible.exposed).toEqual([]);
    if(!closedSeen&&visible.closed)await screenshot(page,info,'closed-shutter-street');
    closedSeen+=visible.closed;
    for(const target of visible.open){
      const key=target.mode==='awning'?'awning':target.side;
      if(!needed.delete(key))continue;
      await screenshot(page,info,'solid-shutters-'+key);
      await info.attach('shutter-aperture-'+key,{body:JSON.stringify(target),contentType:'application/json'});
    }
    if(!needed.size)break;
  }
  expect([...needed]).toEqual([]);
  expect(closedSeen).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('Brackwater stilt water keeps the native texture and a soft shade on both channel edges',async({page},info)=>{
  test.setTimeout(105000);
  if(info.project.name.startsWith('phone-'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  const edges=await frame.evaluate(async()=>{
    await Scene.preload(2);
    const {world:m}=Scene.debug(),b=m.blds.find(b=>b.plan?.id==='civic-2');
    const candidates=[...m.regionalWaterUnder].filter(i=>m.t[i]!==4&&m.regionalGrade.get(i)>=.63)
      .map(i=>[i%m.w,Math.floor(i/m.w),i]);
    candidates.sort((a,c)=>Math.hypot(a[0]-b.x,a[1]-b.y)-Math.hypot(c[0]-b.x,c[1]-b.y));
    return [['east',1,0],['south',0,1]].map(([name,dx,dy])=>{
      const [x,y]=candidates.find(([,,i])=>m.t[i+dx+dy*m.w]===4);
      const at=Scene.safePosition([x+2*dx,y+2*dy],2);
      return {name,x,y,at,dx,dy};
    });
  });
  for(const edge of edges){
    await frame.evaluate(({at})=>Scene.hop(...at),edge);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    const result=await frame.evaluate(({x,y,dx,dy})=>{
      const {world:m,paintGround,CS,TS,GCL}=Scene.debug(),i=y*m.w+x;
      const offset=(axis,count)=>Math.floor(axis/count)*count;
      const x0=offset(x,CS),y0=offset(y,CS),canvas=document.createElement('canvas');
      canvas.width=canvas.height=CS*TS;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      const draw=()=>{g.save();g.translate(-x0*TS,-y0*TS);const result=paintGround(m,g,x0,y0);g.restore();return result;};
      const sample=()=>g.getImageData((x-x0)*TS,(y-y0)*TS,TS,TS).data;
      const ready=draw(),shadowed=sample();
      const shade=TerrainEdges.paintDeckWater;
      let original;
      try{TerrainEdges.paintDeckWater=()=>{};draw();original=sample();}
      finally{TerrainEdges.paintDeckWater=shade;}
      let changed=0;
      const greens=new Set(),source=new Set();
      for(let j=0;j<original.length;j+=4){
        source.add(original[j+1]);greens.add(shadowed[j+1]);
        if(Math.abs(shadowed[j+1]-original[j+1])>3)changed++;
      }
      const worldX=x+.5+dx*.5,worldY=y+.5+dy*.5;
      return {ready,kind:m.gk[i],hard:GCL[m.gc[i]].hard,open:m.t[i+dx+dy*m.w]===4,deck:m.t[i]!==4,
        details:greens.size,retained:greens.size/source.size,changed,
        shoreStep:Math.abs(WaterDepth.deckShadow(m,worldX-.03*dx,worldY-.03*dy)-
          WaterDepth.deckShadow(m,worldX+.03*dx,worldY+.03*dy))};
    },edge);
    expect(result).toMatchObject({ready:true,hard:false,open:true,deck:true});
    expect([6,7]).toContain(result.kind);
    expect(result.details).toBeGreaterThan(15);
    expect(result.retained).toBeGreaterThan(.55);
    expect(result.changed).toBeGreaterThan(40);
    expect(result.shoreStep).toBeLessThan(6);
    await screenshot(page,info,'brackwater-covered-water-'+edge.name);
  }
  expect(errors).toEqual([]);
});

test('roof deposits use the packed organic sprites on cold and wet town roofs',async({page},info)=>{
  test.setTimeout(100000);
  if(info.project.name.startsWith('phone-'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  const cells=await frame.evaluate(async()=>{
    const image=new Image();
    image.src='art/architecture/roof-deposits.webp';
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=image.width;canvas.height=image.height;
    const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);
    return Array.from({length:4},(_,y)=>Array.from({length:8},(_,x)=>{
      const {data}=c.getImageData(x*80,y*80,80,80);
      let solid=0,soft=0,rim=0,hash=0;
      for(let i=3,p=0;i<data.length;i+=4,p++){
        const a=data[i],u=p%80,v=Math.floor(p/80);
        if(a>135)solid++;
        if(a>20&&a<170)soft++;
        if((u<2||v<2||u>77||v>77)&&a>8)rim++;
        hash=(Math.imul(hash,31)+a)>>>0;
      }
      return {solid,soft,rim,hash};
    }));
  });
  for(const forms of cells){
    expect(new Set(forms.map(c=>c.hash)).size).toBe(8);
    for(const form of forms){
      expect(form.solid).toBeGreaterThan(16);
      expect(form.soft).toBeGreaterThan(14);
      expect(form.rim).toBe(0);
    }
  }
  for(const [types,at] of [[['snow'],[7,642,149]],[['moss','reeds','ivy'],[2,630,1013]]]){
    const prior=await frame.evaluate(()=>Scene.debug().roofWeather().drawn);
    await frame.evaluate(at=>Scene.hop(...Geography.fromTownSurvey(...at)),at);
    await frame.waitForFunction(()=>Scene.debug().viewSettled&&Scene.debug().roofWeather().atlasReady);
    await expect.poll(()=>frame.evaluate(
      ({types,prior})=>types.every(type=>Scene.debug().roofWeather().drawn[type]>prior[type]),{types,prior}
    )).toBe(true);
    const {bytes,budget,atlasBytes}=await frame.evaluate(()=>{
      const d=Scene.debug().roofWeather();
      return {bytes:d.bytes,budget:d.budget,atlasBytes:d.atlasBytes};
    });
    expect(atlasBytes).toBe(819200);
    expect(bytes).toBeLessThanOrEqual(budget);
    await screenshot(page,info,'packed-roof-'+types[0]);
  }
  expect(errors).toEqual([]);
});

test('civic upper rooms and cellars keep fitted groups clear of partitions and stairs',async({page})=>{
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const summary=await frame.evaluate(()=>{
    const {world}=Scene.debug(),results=[];
    for(const [id,floor,expected] of [
      ['bank-3',-1,['vaultStack','reader','archive']],
      ['civic-6',1,['reader','archive','cart']],
      ['civic-7',1,['trade','gear','mapChest']],
      ['casino-8',1,['settle','cabinet']],
      ['building-8-313-143',0,['dais','council','publicBench']],
    ]){
      const b=world.blds.find(o=>o.plan?.id===id),v=floor&&Scene.venues().find(o=>o.building===b&&o.floor===floor);
      if(v){
        const [x,y]=v.landing;
        if(!Scene.restoreVenue({v:1,id:v.id,r:v.r,f:v.floor,x:x-b.x,y:y-b.y}))
          throw Error('Could not restore '+id);
      }
      const map=v?v.room:world,room=v?map.blds[0]:b,d=room.interiorDressing;
      const kinds=new Set(d.pieces.map(p=>p.key));
      const valid=d.pieces.every(p=>p.wall||
        p.cells.every(i=>map.solid[i]&&!map.reserved?.has(i))&&!map.solid[p.approach]);
      if(id==='civic-6'){
        const cases=d.pieces.filter(p=>p.key==='archive');
        if(cases.length!==3||!cases.every(p=>p.wall&&!p.wall.front&&!p.wall.door&&!p.wall.passage&&
          !map.solid[p.approach]&&BW_FURNISHINGS.footprint(p.furnishingId,p).slice(0,2).every(([x,y])=>
            Math.abs((x-p.wall.a[0])*p.wall.normal[0]+(y-p.wall.a[1])*p.wall.normal[1]+.13)<1e-6)))
          throw Error('Archive cases must meet the opaque wall and keep a usable approach');
        const north=cases.map(p=>p.x).sort((a,b)=>a-b);
        if(new Set(cases.map(p=>p.caseStock)).size!==3||north[1]-north[0]>1.08||north[2]-north[1]<2)
          throw Error('Archive cases need a paired collection and separate scroll storage');
        for(let y=4;y<=8;y++)for(let x=3;x<=7;x++){
          const i=y*room.w+x;
          if(room.plan.tiles[i]!==Buildings.COURT||!map.solid[i]||d.pieces.some(p=>p.cells.includes(i)))
            throw Error('The courtyard is open below the upper gallery');
        }
        const copying=d.pieces.find(piece=>piece.copying);
        if(!copying||map.solid[copying.approach])throw Error('The upper gallery copying desk needs a clear approach');
      }
      results.push({id,complete:expected.every(p=>kinds.has(p)),valid,
        carpets:d.carpets.length,chairs:d.chairLayouts.size,
        audience:d.pieces.filter(p=>p.key==='publicBench').map(p=>[p.x,Math.floor(p.y)])});
    }
    const tavern=world.blds.find(b=>b.plan?.id==='building-4-337-711');
    const dressing=tavern.interiorDressing;
    const table=dressing.legacyTables.get(tavern.furniture.find(f=>f.p==='f4_ltable'));
    const seat=tavern.furniture.find(f=>f.p==='venue_seat');
    const contains=(rug,object)=>object&&object.x>=rug.x&&object.x<=rug.x+rug.w&&
      object.y>=rug.y&&object.y<=rug.y+rug.h;
    if(!dressing.carpets.some(rug=>rug.w*rug.h>=3.3&&contains(rug,table)&&contains(rug,seat)))
      throw Error('Waystone supper table and guest seat need a shared carpet');
    const workshops=world.blds.filter(b=>b.enter&&b.r>1&&b.slot==='work');
    for(const workshop of workshops){
      const dressing=workshop.interiorDressing;
      const worktops=[...dressing.pieces.map(piece=>[piece.furnishingId,piece]),
        ...[...dressing.legacyCases.values()].map(chest=>['low-storage-chest',chest])];
      if(!worktops.some(([id,pose])=>pose.settings?.some(([prop,x,y])=>prop==='drafting-tools'&&
          BW_FURNISHINGS.placeProp(id,pose,'top',prop,{x,y}))))
        throw Error('No supported hand tools in '+workshop.name);
    }
    const guest=Scene.venues().find(v=>v.building.plan.id==='building-6-591-442'&&v.floor===1);
    if(!Scene.restoreVenue({v:1,id:guest.id,r:6,f:1}))throw Error('Cannot enter the Glowworm guest floor');
    const guestRoom=guest.room.blds[0],guestDressing=guestRoom.interiorDressing;
    const bed=guestDressing.replacement;
    const bedside=[...guestDressing.legacyCases.values()].find(surface=>
      surface.settings?.some(([prop,x,y])=>prop==='study-lantern'&&
        BW_FURNISHINGS.placeProp('low-storage-chest',surface,'top',prop,{x,y})));
    const wall=bed?.sleep?.wall;
    if(!wall||bed.key!=='bed'||!bedside||Math.hypot(bed.x-bedside.x,bed.y-bedside.y)>1.4||
      !BW_FURNISHINGS.footprint('guest-bed',bed.sleep).slice(0,2).every(([,y])=>Math.abs(y-wall.a[1]-.13)<1e-6))
      throw Error('Guest floor needs a wall-backed bed and a supported light beside it');
    const townhouse=world.blds.find(b=>b.plan?.id==='building-8-275-158').interiorDressing;
    if(!townhouse.pieces.some(piece=>piece.key==='reader'||piece.key==='tea')||
      ![...townhouse.legacyCases.values()].some(piece=>piece.domestic))
      throw Error('The townhouse needs a reading group and one retired duplicate table');
    return results;
  });
  expect(summary.every(r=>r.complete&&r.valid&&(r.carpets>0||r.audience.length||r.id==='casino-8'&&r.chairs===60)),
    JSON.stringify(summary)).toBe(true);
  expect(summary.find(r=>r.audience.length)?.audience).toEqual([[13,10],[20,10],[13,12],[20,12]]);
  expect(summary.find(r=>r.id==='casino-8').chairs).toBe(60);
});

test('the Council Palace ceremonial floor stays walkable through the public entrance',async({page},info)=>{
  if(info.project.name.startsWith('phone-'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  const route=await frame.evaluate(()=>{
    const palace=Scene.debug().world.blds.find(b=>b.plan.id==='building-8-313-143');
    const door=palace.plan.doors.find(d=>d.side==='south');
    return Array.from({length:8},(_,i)=>[palace.x+door.outside.x,palace.y+door.outside.y+1-i]);
  });
  await frame.evaluate(at=>Scene.hop(...at),route[0]);
  await frame.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:45000});
  await drivePath(frame,route.slice(1),false);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(route.at(-1));
  expect(await frame.evaluate(()=>Scene.outdoors())).toBe(false);
  await frame.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:45000});
  const colours=await frame.evaluate(()=>{
    const {draw,TS,zoom}=Scene.debug(),g=document.querySelector('#stage canvas.game').getContext('2d');
    const sample=(x,y)=>{
      const [px,py]=Scene.projectGround(x,y).map(v=>Math.floor(v*TS/16/zoom));
      const pixels=g.getImageData(px-2,py-2,5,5).data;
      let warm=0;
      for(let i=0;i<pixels.length;i+=4)warm+=pixels[i]-pixels[i+1];
      return warm/25;
    };
    Scene.pause();
    try{
      draw();
      const palace=Scene.debug().world.blds.find(b=>b.plan.id==='building-8-313-143');
      return {runner:sample(palace.x+16.5,palace.y+9.25),stone:sample(palace.x+18.4,palace.y+9.25)};
    }finally{
      Scene.resume();
    }
  });
  expect(colours.runner-colours.stone,JSON.stringify(colours)).toBeGreaterThan(20);
  await screenshot(page,info,'council-palace-ceremonial-floor');
  await drivePath(frame,route.slice(0,-1).reverse(),false);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(route[0]);
  expect(await frame.evaluate(()=>Scene.outdoors())).toBe(true);
  expect(errors).toEqual([]);
});

test('Kell archive consultation and gathering footprints preserve the terrace routes',async({page},info)=>{
  test.setTimeout(90000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:60000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const proof=await frame.evaluate(()=>{
    const {world,movementClear}=Scene.debug(), scene=world.kellArchive;
    if(!scene)return null;
    const [x,y]=scene.terrace;
    const approach=[[x,y+1],[x-1,y],[x+1,y],[x,y-1]]
      .find(at=>movementClear(...at,x,y)&&movementClear(x,y,...at));
    const dry=([a,b])=>{const i=b*world.w+a;return !world.solid[i]&&!world.occ.has(i)&&!world.doorApproaches.has(i);};
    const bays=[scene.court,scene.shelter].map((bay,idx)=>!!bay&&
      (idx ? [0,1,2] : [0,...(scene.courtSeats||[0,1,2]),6]).every(i=>dry([bay[0]+i,bay[1]])));
    const markets=world.ents.filter(e=>e.r===6&&['farmmarket','farmnursery','stallkeep'].includes(e.kind));
    const marketGap=scene.court&&Math.min(...markets.map(e=>Math.hypot(e.x-scene.court[0],e.y-scene.court[1])));
    return {approach,bays,marketGap,services:[...new Set(markets.map(e=>e.kind))].sort(),people:scene.people.length,art:scene.art.map(prop=>prop.kind),
      nell:world.ents.filter(e=>e.kellArchive).length};
  });
  expect(proof).toMatchObject({bays:[true,true],people:3,art:['mural','textile','violet','amber'],nell:1});
  expect(proof.services).toEqual(['farmmarket','farmnursery','stallkeep']);
  expect(proof.marketGap).toBeGreaterThanOrEqual(10);
  expect(proof.approach).toBeTruthy();
  await frame.evaluate(at=>Scene.hop(...at),proof.approach);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
  await screenshot(page,info,'kell-terrace');
  if(info.project.name.startsWith('phone-')){
    const landscape=page.viewportSize();
    await page.setViewportSize({width:390,height:720});
    await expect(frame.locator('.npc-nameplate[aria-label="Nell Vesper"]')).toBeVisible();
    await screenshot(page,info,'kell-terrace-portrait');
    await page.setViewportSize(landscape);
  }
  async function courtLabels() {
    const names=['Mara Fen','Evan Rook','Kit Bell'];
    for (const name of names)
      await expect(frame.locator('.npc-nameplate').and(frame.getByRole('button',{name,exact:true}))).toBeVisible();
    await expect.poll(()=>frame.evaluate(names=>{
      const labels=[...document.querySelectorAll('.npc-nameplate')].filter(e=>getComputedStyle(e).visibility==='visible');
      const touched=labels.filter(e=>names.includes(e.getAttribute('aria-label')));
      function overlaps(a,b) {
        return Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
      }
      return touched.flatMap(a=>labels.filter(b=>a!==b&&overlaps(a.getBoundingClientRect(),b.getBoundingClientRect()))
        .map(b=>[a.getAttribute('aria-label'),b.getAttribute('aria-label')]));
    },names)).toEqual([]);
    for (const name of names)
      await frame.locator('.npc-nameplate').and(frame.getByRole('button',{name,exact:true})).click({trial:true});
  }
  for (const [mode,conditions] of [
    ['shelter',{phase:'night',weather:{kind:'rain',intensity:.7}}],
    ['court',{phase:'dusk',weather:{kind:'clear',intensity:0}}],
    ['court',{phase:'night',weather:{kind:'clear',intensity:0}}]
  ]) {
    await frame.evaluate(({mode,conditions})=>{
      const scene=Scene.debug();
      const [x,y]=scene.world.kellArchive[mode];
      scene.kellConditions(conditions);
      const boundaries=Object.fromEntries(['dawn','day','dusk','night'].map(phase=>[phase,WorldCalendar.phaseStart(0,phase)]));
      scene.environmentFixture({calendar:WorldCalendar.snapshot({elapsedMs:boundaries[conditions.phase]+300_000}),
        boundaries,weather:{6:conditions.weather}});
      if(scene.world.kellArchive.mode!==mode)Scene.hop(x+(mode==='court'?3:1),y+1);
    },{mode,conditions});
    await frame.waitForFunction(({mode,phase})=>{
      const scene=Scene.debug(), archive=scene.world.kellArchive, night=scene.environmentLight().night;
      return archive.mode===mode&&scene.viewSettled&&(phase==='night'?night>.85:night>.25&&night<.75);
    },{mode,phase:conditions.phase});
    expect(await frame.evaluate(()=>{
      const {world,movementClear}=Scene.debug(), archive=world.kellArchive, [x,y]=archive[archive.mode];
      return world.ents.filter(e=>e.kellVoice).length===3&&archive.people.every(({person,i})=>{
        const expected=x+(archive.mode==='court'?archive.courtSeats[i]:i);
        return person.x===expected&&person.y===y&&[1,-1].some(dy=>movementClear(expected,y+dy,expected,y));
      });
    })).toBe(true);
    const night=await frame.evaluate(()=>Scene.debug().environmentLight().night);
    expect(night).toBeGreaterThan(conditions.phase==='night'?.85:.25);
    if(mode==='court')await courtLabels();
    await screenshot(page,info,'kell-'+mode+'-'+conditions.phase);
    if(mode==='court'&&conditions.phase==='night'&&info.project.name.startsWith('phone-')){
      const landscape=page.viewportSize();
      await page.setViewportSize({width:390,height:720});
      await courtLabels();
      await screenshot(page,info,'kell-court-night-portrait');
      await page.setViewportSize(landscape);
    }
  }
  await frame.evaluate(at=>{const scene=Scene.debug();scene.kellConditions(null);scene.environmentFixture(null);Scene.hop(...at);},proof.approach);
  await frame.waitForFunction(()=>Scene.debug().viewSettled&&Scene.debug().world.kellArchive.mode==='day');
  const nell=frame.locator('.npc-nameplate[aria-label="Nell Vesper"]');
  await nell.click();
  await expect(nell).toHaveAttribute('aria-pressed','true');
  // The bench shares her reach. Tap her name again, not the nearest object.
  await nell.click();
  await expect(frame.getByText(/I’m Nell Vesper/)).toBeVisible();
  await frame.getByRole('button',{name:'Identify a specimen'}).click();
  await expect(frame.getByText(/Bring me a mushroom specimen/)).toBeVisible();
  await expect(frame.getByRole('button',{name:'Back to Nell'})).toBeVisible();
  await screenshot(page,info,'kell-consultation');
  if(info.project.name.startsWith('phone-')){
    await page.setViewportSize({width:390,height:720});
    await expect(frame.getByText(/Bring me a mushroom specimen/)).toBeVisible();
    await screenshot(page,info,'kell-consultation-portrait');
  }
  expect(errors).toEqual([]);
});
