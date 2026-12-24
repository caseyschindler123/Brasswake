const {sessionAction}=require('./session-ui');
const {test,expect}=require('@playwright/test');
const {chooseCreationAppearance}=require('./creation-helper');
const {skipArrival}=require('./intro-helper');
const {observeErrors,screenshot}=require('./flow');
const {drivePath}=require('./movement');
const {registeredPage,closeRegisteredPage}=require('./menu-helpers');

async function dismissCoach(page){
  const coach=page.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
}

async function enter(page){
  const errors=observeErrors(page);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,'Lake Pilot','mage');
  await sessionAction(page,'begin').click();
  await skipArrival(page,'Lake Pilot');
  await dismissCoach(page);
  return errors;
}

test('relocation preserves map destinations discovery and travel',async({page},info)=>{
  test.setTimeout(150000);
  const errors=await enter(page);
  await page.getByRole('button',{name:'Open map',exact:true}).click();
  await dismissCoach(page);
  const map=registeredPage(page,'map');
  const worldMap=map.getByRole('button',{name:'World',exact:true});
  await worldMap.click();
  await expect(worldMap).toHaveAttribute('aria-pressed','true');
  await expect(map.getByRole('img',{name:'You are here',exact:true})).toBeVisible();
  await expect(map.locator('[data-map-pin="town4"], [data-map-destination="town4"]')).toHaveCount(0);
  await closeRegisteredPage(map);
  const routes=await page.evaluate(()=>{
    const {world}=Scene.debug(),{named,navigator}=world.cartography;
    const town=named.get('town4'),plan=WorldAtlas.lakefront;
    const checkpoints=[
      town.at,[1136,1615],[1088,1690],[1155,1665],[1153,1629],[1048,1642],
    ];
    const required=[...Object.values(plan.parcels).map(p=>p.serviceId).filter(Boolean),'stairs4','town3'];
    const failures=[];
    // Each gate and the launch share the same dry connector. Check the
    // connector and each onward leg in both directions.
    for(const start of checkpoints){
      if(!navigator.route(start,town.at,[],80000)||!navigator.route(town.at,start,[],80000))
        failures.push({start,arrival:town.at});
    }
    for(const id of required){
      const target=named.get(id)?.at;
      if(!target||!navigator.route(town.at,target,[],80000)||!navigator.route(target,town.at,[],80000))
        failures.push({id,target});
    }
    const at=named.get('service:4:architect').at;
    Scene.hop(at[0]+1,at[1]);
    return {failures,label:[town.x,town.y],arrival:town.at,historic:Geography.regionAnchors[4],
      legacyWard:Geography.inTown(...Geography.regionAnchors[4]),service:at};
  });
  expect(routes.failures).toEqual([]);
  expect(routes.label).toEqual([1107,1622]);
  expect(routes.arrival).toEqual([1102,1665]);
  expect(routes.historic).toEqual([1030,1740]);
  expect(routes.legacyWard).toBe(0);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await drivePath(page,[routes.service],false);
  expect(await page.evaluate(()=>Scene.pos())).toEqual(routes.service);
  await screenshot(page,info,'four-fords-south-bank');
  expect(errors).toEqual([]);
});

test('Four Fords preserves NPC routes schedules and services',async({page})=>{
  test.setTimeout(150000);
  const errors=await enter(page);
  const audit=await page.evaluate(()=>{
    const {world}=Scene.debug(),cell=([x,y])=>y*world.w+x;
    const byName=name=>world.ents.filter(e=>e.r===4&&e.name===name);
    const roles={
      'Tobin Ash':'building-4-343-692','Corwin Dale':'civic-4','Bly Hobb':'civic-4',
      'Edith Ford':'architect-4','Stable keeper':'stable-4','Banker':'bank-4',
      'Cartographer':'building-4-351-678',
    };
    const failures=[];
    for(const [name,id] of Object.entries(roles)){
      const actors=byName(name),actor=actors[0];
      if(actors.length!==1||actor.venueId!==id){failures.push({name,id,count:actors.length});continue;}
      const approach=[[1,0],[-1,0],[0,1],[0,-1]]
        .map(([dx,dy])=>[actor.x+dx,actor.y+dy]).filter(p=>!world.solid[cell(p)]&&world.forageReach[cell(p)]);
      if(!approach.length)failures.push({name,id,reason:'no reachable standing point'});
    }
    // Every public service in the relocation register keeps its own approach.
    const chart=world.cartography, town=chart.named.get('town4').at;
    for(const [id,{serviceId}] of Object.entries(WorldAtlas.lakefront.parcels)){
      if(!serviceId)continue;
      const marker=chart.named.get(serviceId), b=marker?.building, outside=marker?.door?.outside;
      if(b?.plan.id!==id||!outside){failures.push({id,serviceId,reason:'wrong service parcel'});continue;}
      const at=[b.x+outside.x,b.y+outside.y], i=cell(at);
      if(marker.at.join()!==at.join()||world.solid[i]||world.t[i]===4||!chart.navigator.route(town,at,[],12000))
        failures.push({id,serviceId,at,reason:'unreachable service approach'});
      if(b.townLandmark&&world.townPublic[i]!==4)failures.push({id,serviceId,at,reason:'missing public threshold'});
    }
    const duty=world.ents.filter(e=>e.r===4&&e.regionalDuty);
    const homes=duty.filter(e=>e.regionalDuty.home.every(Number.isFinite)&&
      e.regionalDuty.b.plan.id===e.venueId);
    return {failures,duty:duty.length,homes:homes.length,
      kraken:byName('The River Kraken').map(e=>[e.x,e.y]),
      officials:world.ents.filter(e=>e.r===4&&e.kind==='pilgrimageBoard'&&e.pilgrimageMode==='official')
        .map(e=>[[0,1],[0,-1],[1,0],[-1,0]].some(([dx,dy])=>{
          const at=[e.x+dx,e.y+dy],i=cell(at);
          return !world.solid[i]&&world.t[i]!==4&&!!chart.navigator.route(town,at,[],16384);
        })),
      corwin:byName('Corwin the Herbalist').map(e=>[e.x,e.y]),
      grounds:world.blds.filter(b=>b.r===4&&b.townCore&&b.y>1710).map(b=>b.plan.id)};
  });
  expect(audit.failures).toEqual([]);
  expect(audit.homes).toBe(audit.duty);
  expect(audit.duty).toBeGreaterThan(0);
  expect(audit.kraken).toEqual([]);
  expect(audit.officials).toEqual([true]);
  expect(audit.corwin).toEqual([[1106,1646]]);
  expect(audit.grounds).toEqual([]);
  expect(errors).toEqual([]);
});

test('Four Fords water routes preserve vessels ferries and dry access',async({page})=>{
  test.setTimeout(150000);
  const errors=await enter(page);
  const audit=await page.evaluate(()=>{
    const {world:m}=Scene.debug(),{navigator}=m.cartography;
    const cell=(x,y)=>y*m.w+x, hull='riverboat';
    const boat={id:1,hull,heading:0};
    const west=910,north=1580;
    const clear=(x,y)=>BoatRoutes.clear(m,x,y,[],boat.id,hull);
    const heading=(x,y,nx,ny)=>[[3,4,5],[2,0,6],[1,0,7]][Math.sign(ny-y)+1][Math.sign(nx-x)+1];
    const pilot=Navigation.create(261,531,(x,y)=>clear(x+west,y+north),
      (x,y,nx,ny)=>BoatRoutes.skiffRouteStep(m,boat,x+west,y+north,nx+west,ny+north,heading(x,y,nx,ny),[]),
      {diagonal:true});
    const local=([x,y])=>[x-west,y-north];
    const tide=[997,2089,996,2089],lake=[1136,1614,1136,1615];
    const crossings=[...WorldAtlas.lakefront.crossings,...WorldAtlas.splitWeirCrossings];
    const spans=m.raisedBridges.filter(b=>crossings.some(([name])=>b.name===name));
    const walks=spans.map(b=>{
      const a=b.knots[0].slice(0,2),z=b.knots.at(-1).slice(0,2);
      const path=navigator.route(a,z,[],30000)?.path;
      return {name:b.name,clear:!!path&&path.length<=Math.abs(a[0]-z[0])+Math.abs(a[1]-z[1])+3};
    });
    const voyages=[[tide,lake],[lake,tide]].map(([a,b])=>{
      const route=pilot.route(local(a),local(b));
      const cells=new Set(route?.path.map(([x,y])=>cell(x+west,y+north))||[]);
      return {steps:route?.path.length||0,spans:spans.filter(s=>s.steps.some(([i,,wet])=>wet&&cells.has(i))).length};
    });
    const berths=[tide,lake].map(([x,y,u,v])=>{
      const land=[u,v];
      return BoatRoutes.suitableLanding(m,{...boat,x,y,land},[],land)&&BoatRoutes.dry(m,...land);
    });
    const ferry=m.ferries.find(f=>f.id==='four-fords-cinderwick');
    const launch=m.ents.filter(e=>e.kind==='boatseller'&&e.dockId==='central-lake-launch').length;
    return {walks,voyages,berths,terminals:[ferry.from.at,ferry.to.at],launch};
  });
  expect(audit.walks).toHaveLength(6);
  expect(audit.walks.every(s=>s.clear)).toBe(true);
  for(const voyage of audit.voyages){
    expect(voyage.steps).toBeGreaterThan(475);
    expect(voyage.spans).toBe(6);
  }
  expect(audit.berths).toEqual([true,true]);
  expect(audit.terminals).toEqual([[607,1750],[534,1610]]);
  expect(audit.launch).toBe(1);
  expect(errors).toEqual([]);
});

test('retired sites leave no stale destinations or references',async({page})=>{
  test.setTimeout(150000);
  const errors=await enter(page);
  const audit=await page.evaluate(()=>{
    const {world}=Scene.debug(),entries=Object.entries(WorldAtlas.relocate.camps);
    const retired=new Set(entries.filter(([,p])=>p.retired).map(([id])=>id));
    const present=world.camps.map(c=>c.id).sort();
    const retained=entries.filter(([,p])=>!p.retired).map(([id])=>id).sort();
    const stale=[...world.sites.map(s=>s.id),...world.lairs.map(s=>s.id),...world.terr.flatMap(t=>[t.lair,t.camp]),
      ...[...world.cartography.named.keys()].map(id=>id.split(':').at(-1))].filter(id=>retired.has(id));
    const routes=world.cartography.navigator;
    const reach=(from,to)=>Boolean(routes.route(from,to,[],22000));
    const connected=(a,b)=>reach(a,b)&&reach(b,a);
    const populated=world.camps.map(c=>{
      const catalogue=world.cartography.named.get('hunt:'+c.r+':'+c.id);
      const assigned=c.groups.reduce((n,g)=>n+g.n,0);
      const live=world.ents.filter(e=>e.terr?.camp===c.id).length;
      const paired=c.exits.every(exit=>connected(exit,c.entry));
      const clear=c.groups.every(g=>g.tpl==='l05'||c.bypasses.every(path=>path.every(([x,y])=>
        Math.hypot(x-g.x,y-g.y)>=10)));
      return {id:c.id,assigned,live,paired,clear,approach:catalogue?.at,entry:c.entry,
        pockets:c.pockets.length,loot:c.loot.length};
    });
    const cove=world.camps.find(c=>c.id==='L1a'),weir=world.camps.find(c=>c.id==='H1');
    const water=[weir,cove].map(c=>{
      const {water:[x,y],land,hull}=c.waterAccess;
      return connected(land,c.entry)&&BoatRoutes.suitableLanding(world,{id:1,x,y,land,hull},[],land);
    });
    const gangways=cove.flagship.approaches.map(land=>connected(land,cove.flagship.deckCenter));
    const transfers=Object.fromEntries([['L2b',['reedback-leech']],
      ['L5a',['slag-ram','kiln-sentinel','foundry-juggernaut']],
      ['L8a',['vault-tome-golem']]].map(([id,species])=>[id,species.every(s=>
        world.ents.some(e=>e.terr?.camp===id&&e.species===s))]));
    return {present,retained,stale,populated,water,gangways,transfers};
  });
  expect(audit.present).toEqual(audit.retained);
  expect(audit.present).toHaveLength(14);
  expect(audit.stale).toEqual([]);
  for(const camp of audit.populated){
    expect(camp.live,camp.id).toBe(camp.assigned);
    expect(camp.paired&&camp.clear,camp.id).toBe(true);
    expect(camp.approach,camp.id).toEqual(camp.entry);
    expect(camp.pockets,camp.id).toBeGreaterThanOrEqual(4);
    expect(camp.loot,camp.id).toBeGreaterThanOrEqual(2);
  }
  expect(audit.populated.find(c=>c.id==='H1')).toMatchObject({assigned:36,loot:3});
  expect(audit.populated.find(c=>c.id==='L1a')).toMatchObject({assigned:70,loot:5});
  expect(audit.water).toEqual([true,true]);
  expect(audit.gangways).toEqual([true,true]);
  expect(audit.transfers).toEqual({L2b:true,L5a:true,L8a:true});
  expect(errors).toEqual([]);
});
