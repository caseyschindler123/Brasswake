// Inspect the generated world through a local Playwright visual fixture.
const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {chromium}=require('playwright');
(async()=>{
 const base=process.argv[2]||'http://localhost:18961';
 const launchOptions=process.env.BW_ECOLOGY_CHROMIUM?{executablePath:process.env.BW_ECOLOGY_CHROMIUM}:{};
 const browser=await chromium.launch(launchOptions);
 try{
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];
  let bundleHash;
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack||error);});
  await page.route(/\/index\.html\?visual_test=1$|\/vendor\/game-[a-f0-9]{64}\.js$/,async route=>{
   const response=await route.fetch();
   const source=await response.text();
   const hook='return { fishingGuideWaters, plantGuideSite,';
   if(!source.includes(hook))return route.fulfill({response});
   bundleHash=createHash('sha256').update(source).digest('hex');
   const body=source.replace(hook,'window.__ecologyProof={ecologySite,farmSite};\n  '+hook)
     .replace('  function visibleFishingPatches(', '  window.__fishingQuotas=fishingQuotas;\n  function visibleFishingPatches(');
   return route.fulfill({response,body});
  });
  await page.goto(base+'/__visual?scene=tallyport');
  await page.locator('body:is([data-ready],[data-error])').waitFor({timeout:760000});
  assert.equal(await page.locator('body').getAttribute('data-error'),null,await page.locator('#status').textContent());
  assert.ok(bundleHash,'Scene ecology audit hook is unavailable');
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  const report=await f.evaluate(()=>{
   const {world:m,forageInTown}=Scene.debug(), reach=m.forageReach;
   const axis=Array.from({length:2*BoatRoutes.SHORE_CAST_RANGE+1},(_,i)=>i-BoatRoutes.SHORE_CAST_RANGE);
   const steps=axis.flatMap(dy=>axis.map(dx=>[dx,dy])).filter(([dx,dy])=>
    dx*dx+dy*dy<=BoatRoutes.SHORE_CAST_RANGE**2&&(dx||dy));
   const profiles=new Map(), bodySamples=new Map(), shoreRegions={}, dockProof={};
   const withinShore=new Set();
   const sample=(x,y,access,stance)=>{
    const target={x,y};
    let water;
    if(access==='boat'){
     if(!BoatRoutes.passable(m,x,y))return;
     water=BoatRoutes.fishableWater(m,{x,y,boatId:1,hull:PersonalBoats.hull},target);
    }else{
     const index=y*m.w+x;
     if(withinShore.has(index))return;
     water=BoatRoutes.fishableWater(m,{x:stance[0],y:stance[1]},target);
     if(water)withinShore.add(index);
    }
    if(!water||!water.patchReachable)return;
    const key=[water.waterHabitat,water.salinity,water.depth,water.access].join(':');
    const overview={region:water.region,water:[x,y],stance:water.stance,bodyId:water.bodyId,kind:water.waterHabitat,
      depth:water.depth,salinity:water.salinity,access:water.access,groundId:water.groundId};
    if(access==='shore'&&water.bodyId==='outer-sea')shoreRegions[water.region]=(shoreRegions[water.region]||0)+1;
    const label=water.name||water.bodyId;
    if(!water.bodyId.startsWith('fresh-pool:')&&!bodySamples.has(label+':'+access))bodySamples.set(label+':'+access,overview);
    if(!profiles.has(key))profiles.set(key,overview);
   };
   for(const i of m.freshwater||[]){
    const x=i%m.w,y=Math.floor(i/m.w);
    sample(x,y,'boat');
   }
   for(let i=m.w+1;i<m.t.length-m.w-1;i++){
    if(!reach[i]||m.t[i]===4||m.t[i-1]!==4&&m.t[i+1]!==4&&m.t[i-m.w]!==4&&m.t[i+m.w]!==4)continue;
    const sx=i%m.w,sy=Math.floor(i/m.w);
    for(const [dx,dy] of steps)if(m.t[i+dy*m.w+dx]===4)sample(sx+dx,sy+dy,'shore',[sx,sy]);
   }
   const named=m.ents.filter(e=>e.kind==='fish').map(e=>{
    const [sx,sy]=e.castAt;
    const target={x:e.x,y:e.y,fid:e.fid};
    const water=OutdoorEcology.regionalWater(BoatRoutes.fishableWater(m,{x:sx,y:sy},target),target,m.sites);
    const quota=water&&__fishingQuotas({...water,x:e.x,y:e.y},m.sites);
    const marker=m.cartography.named.get(e.fid);
    return {id:e.fid,region:e.r,target:[e.x,e.y],stance:e.castAt,water,
      reachable:!!reach[sy*m.w+sx],clear:BoatRoutes.castWater(m,e.x,e.y)&&BoatRoutes.shoreCastClear(m,sx,sy,e.x,e.y),
      quota,marker:marker?.at};
   });
   const starter=named.filter(e=>e.id==='f1-pier'||e.id==='f1-0').map(e=>({
     ...e,eligible:[0,20,45].map(skill=>FishingCatalog.eligible({profile:e.water?.waterHabitat,access:'shore',
      depth:e.water?.depth,salinity:e.water?.salinity,skill,tackle:'plain',method:'hook',time:.5}).map(row=>row.id))
   }));
   for(const site of PersonalBoats.waters){
    const {x,y,radius}=site;
    for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
     if(dx*dx+dy*dy<=radius*radius)sample(x+dx,y+dy,'boat');
    }
   }
   for(const dock of PersonalBoats.launchDocks||PersonalBoats.docks){
    dockProof[dock.id]=BoatRoutes.berths(m,dock).length;
   }
   const rigs=FishingCatalog.tackles.filter(rig=>rig.grade==='basic'||rig.id==='survey'||rig.id==='heavy-advanced');
   const fish={};
   for(const sample of profiles.values()){
    for(const rig of rigs)for(const time of [.2,.5,.75,0]){
     const method=rig.id==='survey'?'survey':'hook';
     const context={profile:sample.kind,access:sample.access,depth:sample.depth,salinity:sample.salinity,
       skill:100,tackle:rig.id,method,time};
     const pool=FishingCatalog.eligible(context);
     if(!pool.some(row=>!fish[row.id]))continue;
     for(const legendary of [0,.99])for(let i=0;i<200;i++){
      const row=FishingCatalog.candidate(context,{species:(i+.5)/200,legendary});
      if(row&&!fish[row.id])fish[row.id]={...sample,rig:rig.id,time};
      if(pool.every(row=>fish[row.id]))break;
     }
    }
   }
   const reserved=new Set(), nodes={};
   for(const [ground,{region}] of Object.entries(OutdoorEcology.routes)){
    for(const category of ['fungus','plant'])if(OutdoorEcology.land.some(row=>row.category===category&&row.grounds.includes(ground))){
     nodes[ground+':'+category]=[];
     for(let index=0;index<2;index++){
      const id='ecology:'+ground+':'+category+':'+index;
      const pos=__ecologyProof.ecologySite(region,id,null,(x,y)=>!reserved.has(x+','+y));
      if(pos){reserved.add(pos.join(','));nodes[ground+':'+category].push(pos);}
     }
    }
   }
   const crops={};
   for(const [id,crop] of Object.entries(Farm.crops)){
    crops[id]=crop.regions.flatMap(region=>{
     const site=__ecologyProof.farmSite(region,id);
     return site?[site]:[];
    });
   }
   const wild=m.ents.filter(e=>e.kind==='farmplant'||e.kind==='node');
   const stories=Object.fromEntries(Scene.towns().slice(1).map((_,i)=>[i+1,Scene.fishingGuideWaters(i+1)]));
   const missingLeads=Object.entries(stories).flatMap(([r,waters])=>{
    const [x,y]=Scene.towns()[r];
    return FieldJournal.hints(+r).filter(h=>h.book==='fishing'&&!FieldJournal.fishingClue(h.entry,+r,waters,{x,y})).map(h=>h.id);
   });
   const guide={fish:FieldJournal.entries('fishing').length,plants:FieldJournal.entries('plants').length,
    missingPlate:FieldJournal.entries('plants').filter(([id])=>!FieldGuideArt.illustration('plants',id)).map(([id])=>id)};
   const missingFish=FishingCatalog.species.filter(row=>!fish[row.id]).map(row=>[row.id,row.grounds]);
   return {dimensions:[m.w,m.h],profiles:[...profiles.values()],bodies:[...bodySamples.values()],shoreRegions,dockProof,fish,named,starter,
    missingFish,missingLeads,nodes,crops,insideTown:wild.filter(e=>forageInTown(e.x,e.y)).map(e=>[e.name,e.x,e.y]),guide,stories};
  });
  const snapshot=bundleHash;
  const result={snapshot,errors,...report};
  if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2));
  console.log(JSON.stringify({bundleHash, dimensions:report.dimensions, profiles:report.profiles.length,
   fish:Object.keys(report.fish).length, land:report.guide.plants, missingFish:report.missingFish,
   missingLeads:report.missingLeads, insideTown:report.insideTown, errors}));
  assert.deepEqual(report.dimensions,[2176,3264]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(report.missingFish,[]);
  assert.deepEqual(report.missingLeads,[]);
  assert.equal(report.named.length,73);
  assert.deepEqual(report.named.filter(e=>!e.reachable||!e.clear||e.quota?.[0]!==e.id||e.quota.length!==1||
    e.marker?.join(',')!==e.stance.join(',')).map(e=>e.id),[]);
  assert.equal(report.starter.length,2);
  assert.ok(report.starter.every(e=>e.water?.waterHabitat==='salt-harbor'&&e.eligible.every(pool=>pool.length)));
  assert.deepEqual(report.insideTown,[]);
  assert.ok(Object.values(report.nodes).every(sites=>sites.length===2),'a named forage ground lost a slot');
  assert.ok(Object.values(report.crops).every(sites=>sites.length),'a native plant lost its last wild site');
  assert.deepEqual([report.guide.fish,report.guide.plants],[66,56]);
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
