
const {test,expect}=require('@playwright/test');
const {drivePath}=require('./movement');
const {observeErrors,screenshot}=require('./flow');

const seams=[
  {id:'aldermoot-highwatch',regions:[8,7],center:[1225,557],turns:[
    [1220,591],[1221,591],[1221,563],[1224,563],[1224,557],
    [1232,557],[1232,556],[1234,556],[1234,552],[1260,552],
  ]},
  {id:'highwatch-kell',regions:[7,6],center:[1539,762],turns:[[1539,739],[1539,786]]},
  {id:'aldermoot-kell',regions:[8,6],center:[1205,958],turns:[[1182,958],[1229,958]]},
];
const portrait={width:390,height:720},landscape={width:844,height:390};

function steps(turns){
  const path=[turns[0]];
  for(const [x,y] of turns.slice(1)){
    let [u,v]=path.at(-1);
    while(u!==x||v!==y){
      u+=Math.sign(x-u);v+=Math.sign(y-v);
      path.push([u,v]);
    }
  }
  return path;
}

function routeFacts({path,center}){
  const {world:m,movementClear,movementTile,CS}=Scene.debug();
  const index=([x,y])=>y*m.w+x;
  const obstructions=path.filter(([x,y],i)=>movementTile(x,y)||
    i>0&&!movementClear(...path[i-1],x,y));
  let edges=0, border=0;
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i], [u,v]=path[i-1];
    if(Math.floor(x/CS)!==Math.floor(u/CS)||Math.floor(y/CS)!==Math.floor(v/CS))edges++;
    if(m.reg[index(path[i])]!==m.reg[index(path[i-1])])border++;
  }
  const first=m.reg[index(path[0])],last=m.reg[index(path.at(-1))];
  return {obstructions,edges,border,first,last,mix:m.north.at(...center)};
}

function chartSamples({center,regions}){
  const {world:m,P}=Scene.debug();
  const keys={6:'kell',7:'highwatch',8:'aldermoot'};
  const [x,y]=center, find=(region)=>{
    const choices=[];
    for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){
      const u=x+dx,v=y+dy,i=v*m.w+u,climate=m.north.at(u,v);
      if(Math.hypot(dx,dy)<=11&&Math.hypot(dx,dy)>=3&&m.reg[i]===region&&m.t[i]===0&&!m.fo[i]&&
        climate[keys[region]]>.25&&climate[keys[region]]<.88)choices.push([u,v,i,climate]);
    }
    return choices.sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y))[0];
  };
  const chart=m.cartography.miniDetail;
  if(!chart)return null;
  const cm=Scene.cartographyMap(Cartography.createMask().fill(63),{},0,801);
  const liveMini=document.querySelector('#minimap canvas'), worldCtx=cm.getContext('2d'),
    localCtx=chart.image.getContext('2d'),screen=liveMini.getContext('2d');
  const rgb=(ctx,x,y)=>[...ctx.getImageData(Math.round(x),Math.round(y),1,1).data.slice(0,3)];
  const delta=(a,b)=>Math.max(...a.map((n,i)=>Math.abs(n-b[i])));
  const [a,b,c,d]=Scene.chartAxes(),ms=liveMini.width/44,det=a*d-b*c;
  const mw=Math.ceil(44*(Math.abs(d)+Math.abs(c))/det),mh=Math.ceil(44*(Math.abs(b)+a)/det);
  const midX=P.x-Math.floor(mw/2)+mw/2,midY=P.y-Math.floor(mh/2)+mh/2,mid=liveMini.width/2;
  const [left,top]=chart.bounds;
  const base=m.pal[8].g.match(/\w\w/g).map(n=>parseInt(n,16));
  return regions.map(region=>{
    const probe=find(region);
    if(!probe)return {region,missing:true};
    const [u,v,,climate]=probe;
    const sampleWorld=rgb(worldCtx,u,v);
    const expectedWorld=NorthernBiomes.tone([],base,climate,false,false).map(n=>n*.85);
    const U=u+.5-midX,V=v+.5-midY;
    const screenRgb=rgb(screen,mid+ms*(a*U+c*V),mid+ms*(b*U+d*V));
    const local=rgb(localCtx,(u+.5-left)*chart.scale-.5,(v+.5-top)*chart.scale-.5);
    const expectedLocal=NorthernBiomes.tone([],[198,201,169],climate,false,false);
    return {region,at:[u,v],world:sampleWorld,local,screen:screenRgb,
      worldError:delta(sampleWorld,expectedWorld),localError:delta(local,expectedLocal),screenError:delta(local,screenRgb)};
  });
}

test('Aldermoot seams remain walkable through viewport changes',async({page},info)=>{
  test.setTimeout(300000);
  const errors=observeErrors(page);
  await page.setViewportSize(portrait);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:85000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const coach=frame.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  for(const seam of seams){
    await page.setViewportSize(portrait);
    const path=steps(seam.turns),mid=path.findIndex(p=>p[0]===seam.center[0]&&p[1]===seam.center[1]);
    expect(mid).toBeGreaterThan(14);
    await frame.evaluate(([x,y])=>{
      Scene.hop(x,y);
      // Fix the minor fauna in place so each crossing exercises the same
      // traversable corridor and the thumb control has no combat interruption.
      for(const e of Scene.debug().world.ents)if(e.kind==='mon'&&Math.abs(e.x-x)<90&&Math.abs(e.y-y)<90){
        e.agg=0;e.wander=0;e.chase=0;e.returning=0;
      }
    },path[0]);
    await frame.waitForFunction(()=>Scene.debug().viewSettled);
    const facts=await frame.evaluate(routeFacts,{path,center:seam.center});
    expect(facts.obstructions,JSON.stringify(facts)).toEqual([]);
    expect([facts.first,facts.last]).toEqual(seam.regions);
    expect(facts.edges).toBeGreaterThan(3);
    expect(facts.border).toBe(1);
    expect(Object.values(facts.mix).filter(n=>n>.2&&n<.8).length).toBeGreaterThanOrEqual(2);
    // Use the ordinary run detent on the outer approach. The two-way section
    // at the boundary stays at walking pace, including after reorientation.
    const inward=Math.max(1,mid-15);
    await drivePath(frame,path.slice(1,inward),true);
    await drivePath(frame,path.slice(inward,mid+1),false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(seam.center);
    await expect(frame.locator('#minimap canvas')).toBeVisible();
    const charts=await frame.evaluate(chartSamples,seam);
    expect(charts,JSON.stringify(charts)).toHaveLength(2);
    for(const chart of charts){
      expect(chart.missing,JSON.stringify(chart)).toBeFalsy();
      expect(chart.worldError,JSON.stringify(chart)).toBeLessThanOrEqual(2);
      expect(chart.localError,JSON.stringify(chart)).toBeLessThanOrEqual(22);
      expect(chart.screenError,JSON.stringify(chart)).toBeLessThanOrEqual(25);
    }
    await frame.evaluate(()=>Scene.debug().environmentLight(.32));
    await screenshot(page,info,seam.id+'-day-portrait');
    await page.setViewportSize(landscape);
    await expect.poll(()=>frame.evaluate(()=>window.innerWidth)).toBeGreaterThan(720);
    await frame.evaluate(()=>Scene.debug().environmentLight(.78));
    await screenshot(page,info,seam.id+'-night-landscape');
    const outward=Math.min(path.length,mid+16);
    await drivePath(frame,path.slice(mid+1,outward),false);
    await drivePath(frame,path.slice(outward),true);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(path.at(-1));
    const reverse=path.slice(0,-1).reverse(), barrier=path.length-2-mid;
    const returnStart=Math.max(0,barrier-11),returnEnd=Math.min(reverse.length,barrier+12);
    await drivePath(frame,reverse.slice(0,returnStart),true);
    await drivePath(frame,reverse.slice(returnStart,returnEnd),false);
    await drivePath(frame,reverse.slice(returnEnd),true);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(path[0]);
  }
  expect(errors).toEqual([]);
});

test('field equipment keeps fitted strides under winter sun, snow and moonlight',async({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page);
  const settled=require('./flow').waitForWorldRequests(page);
  await page.setViewportSize(info.project.name==='desktop-chromium'?{width:1280,height:800}:
    info.project.name==='phone-webkit'?landscape:portrait);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:85000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const coach=frame.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  // Exercise both the blade and haft under the normal scene compositor.
  await frame.evaluate(()=>{
    const camp=[...Scene.debug().world.fixedCamps.values()].find(c=>c.fire.r===1);
    if(camp)Scene.load(camp.pads[0],1);
  });
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  for(const [body,weapon] of [[0,0],[1,9]]){
    await frame.evaluate(({body,weapon})=>{
      const {S,HOST}=__bw;
      HOST.app();
      Object.assign(S.app,{body,skinTone:'dark',hairstyle:'short',hat:-1});
      const item={id:'weather-weapon-'+body,slot:'weapon',v:weapon,rarity:'common',stats:{},
        name:weapon?'Oak staff':'Short sword',w:weapon?'magery':'swords'};
      S.inv.push(item);
      S.eq.weapon=item.id;
      S.eq.head=null;
      S.eq.shield=null;
      Scene.debug().P.d8=body?3:2;
      Scene.refresh();
    },{body,weapon});
    await expect.poll(()=>frame.evaluate(()=>{
      const view=Scene.debug(),look=__bw.HOST.app();
      view.draw();
      const image=view.heroPaintImage();
      return [Number(look.combo>5),look.gear.weapon,look.skinTone,image?.gait,!!image?.pendingParts,
        image?.riderAppearance?.sex,image?.riderAppearance?.gear.weapon];
    }),{timeout:18000}).toEqual([body,'w'+weapon,'dark','idle',false,body?'w':'m','w'+weapon]);
    let reference;
    for(const [phase,time,snow] of [['day',2700000,0],['day',2040000,.24],['night',4900000,0]]){
      await frame.evaluate(({phase,time,snow})=>{
        const start=35*5400000;
        Scene.debug().environmentFixture({
          calendar:{absoluteDay:35,day:6,year:1,season:'winter',phase,elapsedMs:start+time,fraction:time/5400000},
          boundaries:{dawn:990000,day:1590000,dusk:3810000},
          weather:{1:{kind:snow?'snow':'clear',intensity:snow,atMs:start+1890000,
            endMs:start+2190000,thawMs:start+6390000}},
        });
      },{phase,time,snow});
      const poses=await frame.evaluate(async()=>{
        const scene=Scene.debug(),p=scene.P,prior={moving:p.moving,run:p.run,wd:p.wd};
        const samples=[];
        try {
          for(const run of [false,true])for(const distance of [.1,.58]){
            for(let attempts=0;attempts<60;attempts++){
              Object.assign(p,{moving:true,run,wd:distance});
              scene.draw();
              const image=scene.heroPaintImage();
              if(image&&!image.pendingParts&&image.gait===(run?'run':'walk')){
                samples.push([image.gait,image.gaitFrame,image.width,image.height,image.motionKey]);
                break;
              }
              await new Promise(requestAnimationFrame);
            }
          }
        } finally {Object.assign(p,prior);scene.draw();}
        return samples;
      });
      expect(poses).toHaveLength(4);
      if(reference)expect(poses).toEqual(reference);
      else reference=poses;
      await settled();
      const light=await frame.evaluate(()=>Scene.debug().environmentLight());
      if(snow)expect(light.snow).toBeGreaterThan(0);
      if(phase==='night')expect(light.night).toBeGreaterThan(.9);
      await screenshot(page,info,'field-'+(body?'haft':'blade')+'-'+(snow?'snow':phase));
    }
  }
  expect(errors).toEqual([]);
});

test('seasonal night and snow render with persistent display preferences',async({page},info)=>{
  test.setTimeout(120000);
  if(info.project.name==='phone-chromium')await page.setViewportSize(portrait);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:85000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const coach=frame.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  const fixture = (phase, time, intensity=0) => frame.evaluate(({phase,time,intensity})=>{
    const absoluteDay=35, dayMs=5_400_000;
    Scene.debug().environmentFixture({
      calendar:{absoluteDay,day:6,year:1,season:'winter',phase,elapsedMs:absoluteDay*dayMs+time,fraction:time/dayMs},
      boundaries:{dawn:990_000,day:1_590_000,dusk:3_810_000},
      weather:{1:{kind:intensity?'snow':'clear',intensity,
        atMs:absoluteDay*dayMs+1_890_000,endMs:absoluteDay*dayMs+2_190_000,thawMs:(absoluteDay+1)*dayMs+990_000}},
    });
  },{phase,time,intensity});
  const appearance=()=>frame.evaluate(()=>Scene.debug().environmentLight());
  const settings=require('./session-ui');
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await fixture('day',2_700_000);
  await expect.poll(async()=> (await appearance()).season).toBe('winter');
  expect((await appearance()).snow).toBe(0);
  await screenshot(page,info,'winter-clear');
  await fixture('day',2_040_000,.24);
  await expect.poll(async()=>(await appearance()).snow).toBeCloseTo(.12);
  await expect.poll(async()=>(await appearance()).particles).toBeGreaterThan(0);
  await screenshot(page,info,'tallyport-light-snow');
  await fixture('night',4_900_000);
  await expect.poll(async()=>(await appearance()).night).toBeGreaterThan(.9);
  const dark=(await appearance()).ambient;
  await screenshot(page,info,'winter-night');
  await settings.openSettings(frame);
  await settings.sessionField(frame,'brighterNights').check();
  await settings.sessionField(frame,'reducedEffects').check();
  await expect.poll(async()=>(await appearance()).settings).toEqual({brighterNights:true,reducedEffects:true});
  expect(await frame.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.environment'))))
    .toEqual({brighterNights:true,reducedEffects:true});
  await require('./menu-helpers').closeRegisteredPage(settings.sessionPage(frame,'settings'));
  await expect.poll(async()=>(await appearance()).ambient).toBeLessThan(dark);
  await screenshot(page,info,'winter-brighter-night');
  await fixture('day',2_040_000,.24);
  await expect.poll(async()=>(await appearance()).snow).toBeCloseTo(.12);
  expect((await appearance()).particles).toBe(0);
  expect(errors).toEqual([]);
});

test('real calendar changes the grove and Tallyport atmosphere through the same scene',async({page},info)=>{
  test.setTimeout(135000);
  const errors=observeErrors(page);
  if(info.project.name==='phone-chromium')await page.setViewportSize(portrait);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:85000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const coach=frame.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  const appearance=()=>frame.evaluate(()=>Scene.debug().environmentLight());
  const setTime=(day,phase)=>frame.evaluate(({day,phase})=>{
    const w=__bw.A.worlds[__bw.A.world];
    w.calendar.elapsedMs=WorldCalendar.phaseStart(day,phase)+(phase==='night'?5000:0);
  },{day,phase});
  const sample=async name=>{
    const frames=await frame.evaluate(async()=>{
      Scene.startFrameCapture();
      await new Promise(resolve=>setTimeout(resolve,1600));
      return Scene.finishFrameCapture();
    });
    expect(frames.samples).toBeGreaterThan(10);
    await info.attach(name+'-frames',{body:JSON.stringify(frames),contentType:'application/json'});
    await screenshot(page,info,name);
  };
  const event=await frame.evaluate(()=>{
    const w=__bw.A.worlds[__bw.A.world];
    return WorldWeather.forecast({ ...w.calendar,elapsedMs:30*WorldCalendar.DAY },1,10).find(e=>e.kind==='snow');
  });
  expect(event.intensity).toBe(.24);
  await frame.evaluate(e=>{
    __bw.A.worlds[__bw.A.world].calendar.elapsedMs=(e.atMs+e.endMs)/2;
  },event);
  await expect.poll(async()=>(await appearance()).snow).toBeCloseTo(.12,1);
  await expect.poll(async()=>(await appearance()).particles).toBeGreaterThan(0);
  await sample('tallyport-snow');
  await setTime(35,'night');
  await expect.poll(async()=>(await appearance()).night).toBeGreaterThan(.9);
  expect(await frame.evaluate(()=>VisionEffects.start(__bw.S,'wavy-cap',0))).toBe(true);
  await sample('tallyport-night-vision');
  await frame.evaluate(()=>{
    const {world,P}=Scene.debug();
    const choices=[];
    for(const t of world.landscape.trees.values()){
      const dist=Math.hypot(t.x-P.x,t.y-P.y);
      if(t.r===1&&dist<130&&dist>20)choices.push({t,dist});
    }
    choices.sort((a,b)=>a.dist-b.dist);
    for(const {t} of choices){
      const x=t.x,y=t.y+2,i=y*world.w+x;
      if(world.solid[i]||world.t[i]>=2||world.occ.has(i))continue;
      Scene.hop(x,y);
      return;
    }
    throw Error('No public grove near the Tallyport fixture');
  });
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await setTime(15,'day');
  await expect.poll(async()=>(await appearance()).season).toBe('summer');
  await sample('grove-summer');
  await setTime(35,'day');
  await expect.poll(async()=>(await appearance()).season).toBe('winter');
  await sample('grove-winter');
  const crop=await frame.evaluate(()=>{
    const {world,P}=Scene.debug();
    const farm=Farm.create();
    farm.gold=1000;
    Farm.claimTile(farm,'season-proof','0,0');
    const tile=farm.parcels['season-proof'].tiles['0,0'];
    const bag={[Farm.seed('oats')]:1};
    if(!Farm.sow(farm,tile,bag,'oats',20,{region:1,calendar:{season:'summer'}}))
      throw Error('Farm refused the shared oats fixture');
    tile.crop.elapsed=Farm.crops.oats.time*Farm.minute*.8;
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const x=P.x+dx,y=P.y+dy,i=y*world.w+x;
      if(world.solid[i]||world.t[i]>1||world.occ.has(i))continue;
      const plant=Scene.hallAdd({kind:'farmplot',r:0,x,y,soil:tile.soil,crop:tile.crop.id,stage:FarmArt.stage(tile.crop),
        tileId:tile.id,name:'Oats',solid:0});
      return {crop:plant?.crop,stage:plant?.stage};
    }
    throw Error('No dry plot beside the grove route');
  });
  expect(crop).toEqual({crop:'oats',stage:2});
  await setTime(15,'day');
  await expect.poll(async()=>(await appearance()).season).toBe('summer');
  await screenshot(page,info,'cultivated-oats-summer');
  await setTime(35,'day');
  await expect.poll(async()=>(await appearance()).season).toBe('winter');
  await screenshot(page,info,'dormant-oats-winter');
  expect(errors).toEqual([]);
});
