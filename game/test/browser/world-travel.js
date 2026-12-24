const { sessionAction, sessionPage } = require('./session-ui');
const { registeredPage, registeredAction, closeRegisteredPage } = require('./menu-helpers');
const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot, waitForWorldRequests, warmCharacterPickerAudio } = require('./flow');
const { drivePath } = require('./movement');
const { waitForSavedCharacter } = require('./intro-helper');
const worldRequests=new WeakMap();

test('water journey · real river current, anchor and upstream helm', async ({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  await require('./dev-helper').open(page);
  const lane=await page.evaluate(()=>{
    const {S,A}=__bw,{world:m}=Scene.debug(),hull=PersonalBoats.riverboat.id;
    const boat={id:1,hull,owner:S.uid,world:A.world,bodyId:'central-lake',dock:'central-lake',anchored:true};
    for(const [i] of m.riverNavigation){
      const x=i%m.w,y=Math.floor(i/m.w);
      const water=Hydrology.navigationAt(m,x+.5,y+.5);
      if(!water?.riverboatOnly||water.transition||m.bridgeWater?.has(i))continue;
      const {x:fx,y:fy}=Hydrology.currentAt(m,x+.5,y+.5);
      if(Math.hypot(fx,fy)<.3||Math.hypot(fx,fy)>.85)continue;
      const dx=Math.abs(fx)>Math.abs(fy)?Math.sign(fx):0,dy=dx?0:Math.sign(fy);
      const direction=dx===1?6:dx===-1?2:dy===1?0:4;
      const upstream=[x-3*dx,y-3*dy];
      const clear=(px,py,head)=>BoatRoutes.sailingSkiff(m,boat,px,py,head,[]);
      if(!clear(x,y,direction)||!clear(...upstream,(direction+4)%8)||
          !BoatRoutes.skiffRouteStep(m,boat,x,y,x+dx,y+dy,direction,[])||
          !BoatRoutes.skiffRouteStep(m,boat,x,y,...upstream,(direction+4)%8,[]))continue;
      const entered={...boat,x,y,heading:direction};
      if(!BoatRoutes.boatPosition(m,entered))continue;
      S.boats={serial:1,active:1,fleet:[entered]};
      Scene.load([x,y],m.reg[i]||1,true);
      return {start:[x,y],flow:[fx,fy],upstream};
    }
    throw Error('No open river channel with a navigable upstream line');
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await expect(page.getByRole('button',{name:'Raise anchor',exact:true})).toBeVisible();
  const precision=()=>page.evaluate(()=>[Scene.debug().P.fx,Scene.debug().P.fy]);
  const start=await precision();
  await page.waitForTimeout(300);
  expect(await precision()).toEqual(start);
  await page.getByRole('button',{name:'Raise anchor',exact:true}).click();
  await expect.poll(async()=>{
    const at=await precision();
    return ((at[0]-start[0])*lane.flow[0]+(at[1]-start[1])*lane.flow[1])/Math.hypot(...lane.flow);
  }).toBeGreaterThan(.12);
  const point=await page.evaluate(([x,y])=>{
    const [sx,sy]=Scene.projectGround(x+.5,y+.5);
    return {x:sx,y:sy};
  },lane.upstream);
  await page.locator('#stage').click({position:point});
  await expect.poll(()=>page.evaluate(()=>Scene.pos()),{timeout:12000}).toEqual(lane.upstream);
  await page.getByRole('button',{name:'Drop anchor',exact:true}).click();
  const anchored=await precision();
  await page.waitForTimeout(300);
  expect(await precision()).toEqual(anchored);
  await screenshot(page,info,'riverboat-open-channel');
  expect(errors).toEqual([]);
});

test('water journey · thaw on wake returns a saved traveler to a dry bank', async ({page})=>{
  test.setTimeout(100000);
  const errors=observeErrors(page);
  await require('./dev-helper').open(page);
  const result=await page.evaluate(()=>{
    const {S,A}=__bw,{world:m}=Scene.debug();
    const household=A.worlds[A.world], year=structuredClone(household);
    year.calendar.elapsedMs=38*WorldCalendar.DAY;
    year.slots=[{uid:S.uid,pos:S.pos,region:S.region}];
    Scene.refreshIce(year);
    let pair;
    for(const [i,ice] of m.hydrology.ice){
      if(ice!=='stable')continue;
      const x=i%m.w,y=Math.floor(i/m.w), region=m.reg[i];
      if(m.o[i]||m.occ.has(i)||m.boatObstacles?.has(i))continue;
      const adjacent=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]]
        .some(([a,b])=>BoatRoutes.dry(m,a,b)&&!m.occ.has(b*m.w+a)&&!m.o[b*m.w+a]);
      if(!adjacent)continue;
      pair={at:[x,y],region};
      break;
    }
    if(!pair)throw Error('No winter shoreline supports legal ice footing');
    const {at,region}=pair;
    S.waterFooting='ice';
    Scene.load(at,region,true);
    const from=Scene.pos(), actualIce=Hydrology.iceAt(m,at[0]+.5,at[1]+.5);

    // Use the actual scene callbacks for a calendar wake across the thaw
    // edge. Stage both slots before changing the visible map.
    const wake=structuredClone(year);
    wake.calendar.elapsedMs=39*WorldCalendar.DAY;
    wake.slots=[{uid:S.uid,region,pos:from,waterFooting:'ice'},
      {uid:'offscreen-ice-traveler',region,pos:[...at],waterFooting:'ice'}];
    const staged=Scene.stageSurface(wake,false,A.world);
    const committed=staged&&Scene.commitSurface(wake,wake.slots[0]);
    const after=Scene.pos(), saved=wake.slots.map(s=>({
      dry:BoatRoutes.dry(m,...s.pos),footing:s.waterFooting,at:s.pos
    }));
    return {at,from,actualIce,staged,committed,after,saved,swimming:Scene.isSwimming()};
  });
  expect(result).toMatchObject({from:result.at,actualIce:'stable',staged:true,committed:true,
    swimming:false,saved:[{dry:true,footing:null},{dry:true,footing:null}]});
  expect(result.after).toEqual(result.saved[0].at);
  expect(result.after).not.toEqual(result.at);
  expect(errors).toEqual([]);
});

test('Highwatch saddle stays open and a cave passage works through both mouths', async ({page}, info) => {
  const errors = observeErrors(page), frame = await world(page);
  await dismissCoach(frame);
  const terrain = await frame.evaluate(() => {
    const {world} = Scene.debug();
    const saddle = world.saddle;
    return {
      regions: [...new Set(world.rockFormations.map(formation => formation.region))].sort(),
      saddle: saddle && {
        path: saddle.path.map(([x,y])=>[x,y]),
        blocked: saddle.path.filter(([x,y])=>{
          const i = y * world.w + x;
          return world.solid[i] || world.t[i] === 4 || world.occ.has(i) || !world.forageReach[i];
        }).length
      },
      passage: [...world.caves.values()].find(cave => cave.kind === 'passage')?.endpoints
    };
  });
  expect(terrain.regions).toEqual([1,2,3,4,5,6,7,8]);
  expect(terrain.saddle?.blocked).toBe(0);
  expect(terrain.passage).toHaveLength(2);
  const start = terrain.saddle.path[Math.floor(terrain.saddle.path.length/2)];
  await frame.evaluate(at => Scene.load(at,7),start);
  await expect.poll(()=>frame.evaluate(()=>Scene.debug().viewSettled)).toBe(true);
  await screenshot(page,info,'highwatch-saddle');
  if(info.project.name==='phone-chromium'){
    const viewport = page.viewportSize();
    await page.setViewportSize({width:390,height:720});
    await screenshot(page,info,'highwatch-saddle-portrait');
    await page.setViewportSize(viewport);
  }
  const [left,right] = terrain.passage;
  const useMouth = async (end, enter) => {
    await frame.evaluate(({at,enter}) => {
      if(enter)Scene.load(at,7);
      else Scene.restoreCave({...Scene.caveState(),x:at[0],y:at[1]});
    },{at:enter?end.approach:end.door,enter});
    const button = frame.locator('#world-contact');
    await expect(button).toHaveAttribute('aria-label',enter?'Cave mouth':'Daylight');
    await expect(button).toBeVisible();
    await button.click();
    await expect.poll(()=>frame.evaluate(()=>Scene.inCave())).toBe(enter);
  };
  await useMouth(left,true);
  expect(await frame.evaluate(()=>Scene.caveState().end)).toBe(left.id);
  await screenshot(page,info,'cave-passage');
  await useMouth(right,false);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(right.returnPad);
  await useMouth(right,true);
  expect(await frame.evaluate(()=>Scene.caveState().end)).toBe(right.id);
  await useMouth(left,false);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(left.returnPad);
  expect(errors).toEqual([]);
});

test('Highwatch saddle can be crossed on foot and ridden back through the same pass', async ({page},info)=>{
  // Two full 48-tile journeys including the turns, with one initial scene load.
  test.setTimeout(120000);
  if(info.project.use.isMobile)await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page),frame=await world(page);
  await dismissCoach(frame);
  const route=await frame.evaluate(()=>{
    const {world}=Scene.debug();
    const path=world.saddle.path.map(([x,y])=>[x,y]);
    for(const e of world.ents)if(e.inst){e.agg=0;e.alert=0;}
    Scene.load(path[0],7);
    Scene.debug().environmentLight(.5);
    return path;
  });
  expect(route).toHaveLength(49);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  const check=async(at,mounted)=>{
    expect(await frame.evaluate(()=>[Scene.pos(),!!__bw.S.horse?.mounted])).toEqual([at,mounted]);
  };
  await check(route[0],false);
  for(const mounted of [false,true]){
    const course=mounted?[...route].reverse():route;
    if(mounted)await frame.evaluate(()=>{
      __bw.S.horse={owned:true,mounted:true,breed:Mounts.regionalBreed(7)};
    });
    let start=0;
    for(const end of [12,24,36,48]){
      // The long diagonal is 11 tiles on each axis. Use the normal full
      // thumb deflection for both the runner and rider.
      await drivePath(frame,course.slice(start+1,end+1));
      await check(course[end],mounted);
      await screenshot(page,info,'highwatch-pass-'+(mounted?'ride':'run')+'-'+end);
      start=end;
    }
  }
  expect(errors).toEqual([]);
});

test('cave travel preserves the surface save and rolls back a rejected crossing', async ({page},info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  await require('./dev-helper').open(page);
  const survey=await page.evaluate(()=>{
    const {S,A}=__bw,{world}=Scene.debug(),account=A.worlds[A.world];
    const seasons=[], camps=[...world.fixedCamps.values()].filter(camp=>camp.category==='mountain');
    for(const day of [0,38]){
      const winter=structuredClone(account);
      winter.calendar.elapsedMs=day*WorldCalendar.DAY;
      Scene.refreshIce(winter);
      const paths=[...world.caves.values()].flatMap(site=>site.endpoints);
      seasons.push({ends:paths.length, dry:paths.every(end=>[end.approach,end.returnPad,end.recoveryPad]
        .every(at=>CaveSites.dry(world,...at))), saddle:world.saddle.path.every(([x,y])=>
        CaveSites.dry(world,x,y)), camps:camps.filter(camp=>camp.pads.some(at=>CaveSites.dry(world,...at))).length,
        frozen:world.hydrology.ice.size});
    }
    Scene.refreshIce(account);
    const site=[...world.caves.values()].find(site=>site.kind==='passage');
    if(!site)throw Error('Missing the two-ended cave');
    const end=site.endpoints[0];
    S.horse={owned:true,mounted:true,breed:Mounts.regionalBreed(site.region)};
    const farm=account.farm||=Farm.create();
    farm.stable.animals['cave-travel-companion']={species:'pony',name:'Trail Pony',cargo:{'crop:oats':2},rider:null};
    const leg=world.saddle.path.slice(12,18).map(([x,y])=>[x,y]);
    Scene.load(leg[0],site.region);
    return {seasons,leg,region:site.region,approach:end.approach,exit:end.door,recovery:end.recoveryPad,returned:end.returnPad};
  });
  expect(survey.seasons).toEqual([
    {ends:5,dry:true,saddle:true,camps:5,frozen:0},
    {ends:5,dry:true,saddle:true,camps:5,frozen:expect.any(Number)}
  ]);
  expect(survey.seasons[1].frozen).toBeGreaterThan(0);
  // Loading a different region clears pending movement while its art arrives.
  // Begin the mounted crossing only after the same input gate players see.
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  for(const leg of [survey.leg,[...survey.leg].reverse()]){
    expect(await page.evaluate(()=>Scene.pos())).toEqual(leg[0]);
    await page.evaluate(path=>{Scene.debug().P.path=path.slice(1);},leg);
    await expect.poll(()=>page.evaluate(target=>__bw.HOST.mounted()&&Scene.pos().every((v,i)=>v===target[i]),leg.at(-1)))
      .toBe(true);
  }
  await page.evaluate(({approach,region})=>{
    Scene.load(approach,region);
    __bw.S.pos=Scene.pos();
    __bw.save();
  },survey);
  const contact=page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName('Cave mouth');
  await contact.click();
  await expect(page.locator('#toast')).toContainText('Dismount');
  expect(await page.evaluate(()=>[Scene.inCave(),__bw.S.horse.mounted])).toEqual([false,true]);
  await page.evaluate(()=>{
    __bw.S.horse=Mounts.dismount(__bw.S.horse);
    __bw.save();
    const original=localStorage.setItem;
    localStorage.setItem=(key,value)=>{
      if(key===ProgressionSnapshots.DEVICE_KEY)throw Error('Fixture disk write rejected');
      original.call(localStorage,key,value);
    };
    window.restoreCaveWrite=()=>{localStorage.setItem=original;};
  });
  await contact.click();
  await expect(page.locator('#toast')).toContainText('could not be written');
  expect(await page.evaluate(()=>[Scene.inCave(),__bw.S.cave??null,Object.keys(__bw.S.caveSeen||{}).length]))
    .toEqual([false,null,0]);
  await page.evaluate(()=>window.restoreCaveWrite());
  await contact.click();
  await expect.poll(()=>page.evaluate(()=>Scene.inCave())).toBe(true);
  const checkpoint=await page.evaluate(()=>{
    const at=Scene.caveState();
    const interior=[at.x+1,at.y];
    if(!Scene.restoreCave({...at,x:interior[0],y:interior[1]}))throw Error('Could not move to the cave checkpoint');
    __bw.save();
    return {saved:localStorage.getItem(ProgressionSnapshots.DEVICE_KEY),at:Scene.pos()};
  });
  await page.addInitScript(saved=>{
    if(location.pathname==='/index.html'&&!localStorage.getItem('brasswake.acct.v10'))
      localStorage.setItem('brasswake.acct.v10',saved);
  },checkpoint.saved);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>({local:Scene.pos(),surface:__bw.S.pos,cave:Scene.inCave(),horse:__bw.S.horse?.mounted})))
    .toEqual({local:checkpoint.at,surface:survey.approach,cave:true,horse:false});
  expect(await page.evaluate(()=>__bw.A.worlds[__bw.A.world].farm.stable.animals['cave-travel-companion']))
    .toMatchObject({species:'pony',cargo:{'crop:oats':2},rider:null});
  await screenshot(page,info,'cave-resumed');
  const recovery=await page.evaluate(exit=>{
    const {S,makeItem,dropBody}=__bw;
    const item=makeItem('common',1,'weapon','swords',{source:'starter'});
    S.inv.push(item);
    if(dropBody()===false)throw Error('Could not place the recoverable body');
    const record={at:[S.remains.x,S.remains.y],
      contains:S.remains.profession.entries.some(entry=>entry.ref.store==='inv'&&entry.item.id===item.id),
      visibleInside:!!Scene.find(e=>e.mine)};
    Scene.restoreCave({...Scene.caveState(),x:exit[0],y:exit[1]});
    return record;
  },survey.exit);
  expect(recovery).toEqual({at:survey.recovery,contains:true,visibleInside:false});
  await expect(contact).toHaveAccessibleName('Daylight');
  await contact.click();
  await expect.poll(()=>page.evaluate(()=>({inside:Scene.inCave(),at:Scene.pos(),body:!!Scene.find(e=>e.mine)})))
    .toEqual({inside:false,at:survey.returned,body:true});
  expect(errors).toEqual([]);
});

async function world(page,rockAudit=false) {
  worldRequests.set(page,waitForWorldRequests(page));
  await page.goto('/__visual?scene=tallyport'+(rockAudit?'&rock_audit=1':''));
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  return page.frames().find(frame => frame.url().includes('visual_test=1'));
}

async function dismissCoach(frame) {
  const dismiss = frame.locator('[data-a=coachok]');
  if (await dismiss.isVisible()) await dismiss.click();
}

async function focusMovement(frame) {
  await frame.locator('body').evaluate(body=>{
    body.tabIndex=-1;
    body.focus({preventScroll:true});
  });
}

async function holdWorldHeading(page, frame, heading, check) {
  const keys = await frame.evaluate(([dx, dy]) => {
    const [x, y] = Scene.projectHeading(dx, dy);
    const cutoff = Math.sin(Math.PI / 8);
    return [
      Math.abs(x) > cutoff && (x > 0 ? 'ArrowRight' : 'ArrowLeft'),
      Math.abs(y) > cutoff && (y > 0 ? 'ArrowDown' : 'ArrowUp'),
    ].filter(Boolean);
  }, heading);
  try {
    for (const key of keys) await page.keyboard.down(key);
    await check();
  } finally {
    for (const key of keys.reverse()) await page.keyboard.up(key);
  }
}

async function openMap(frame) {
  await frame.locator('#minimap').click();
  await dismissCoach(frame);
}

async function reopenSavedCharacter(page, { warmAudio = true } = {}) {
  const game=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  if(!game)throw Error('Missing game frame before deliberate save reload');
  const characterIdentity=()=>{
    const {A,S}=__bw;
    return {world:A.world,slot:A.cur,uid:S.uid,name:S.name};
  };
  const before=await game.evaluate(characterIdentity);
  // Finish the current view and stop old-world animation before navigation.
  // Otherwise an NPC can request a new body sheet after networkidle but
  // before the old document unloads, producing an expected ERR_ABORTED.
  await game.evaluate(()=>{Scene.debug().draw();Scene.pause();});
  // A prior lifecycle networkidle event can predate this view's new sprite
  // requests. Observe a fresh quiet window across actual request completion.
  await worldRequests.get(page)();
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  const picker=sessionPage(page,'start.world');
  await expect(picker).toBeVisible({timeout:45000});
  if (warmAudio) await warmCharacterPickerAudio(page);
  const activeWorld=picker.locator('[data-menu-section][aria-current=true]');
  await expect(activeWorld).toHaveAttribute('data-menu-section','world-'+(before.world+1));
  const slot=sessionAction(page,'play').and(page.locator(`[data-menu-target="${before.uid}"]`));
  await expect(slot).toContainText(before.name);
  await slot.click();
  await waitForSavedCharacter(page);
  expect(await page.evaluate(characterIdentity)).toEqual(before);
}

async function clickFerry(frame, id, side) {
  const position = await frame.evaluate(({ id, side }) => {
    const ferry = Scene.find(e => e.kind === 'ferry' && e.route === id && e.side === side);
    const { cam, zoom } = Scene.debug();
    const [x,y]=Scene.projectGround(ferry.x+.5,ferry.y+.5);
    return {x,y:y-4*zoom};
  }, { id, side });
  await frame.locator('#stage').click({ position });
  const button = frame.locator('[data-menu-page="travel.ferry"] [data-menu-action="board"]');
  await expect(button).toBeVisible({ timeout: 10000 });
  return button;
}

test('fixed river bridge stairs meet a dry road on each bank',async({page})=>{
  const frame=await world(page);
  const spans=await frame.evaluate(()=>{
    const {world:m,movementClear,movementTile}=Scene.debug();
    const index=([x,y])=>y*m.w+x;
    const dry=point=>m.t[index(point)]!==4&&!m.bridgeWater.has(index(point))&&!movementTile(...point);
    const road=point=>dry(point)&&!m.regionalDecks.has(index(point))&&[2,3].includes(m.t[index(point)]);
    return m.raisedBridges.filter(bridge=>!bridge.moving).map(({name,knots,width})=>{
      const axis=knots[0][0]===knots[3][0]?1:0;
      const banks=[0,3].map(k=>{
        const [x,y]=knots[k],direction=k?1:-1,toe=knots[k][axis];
        const queue=Array.from({length:width},(_,side)=>axis?[x+side,y]:[x,y+side]).filter(dry);
        const seen=new Set(queue.map(index));
        for(let head=0;head<queue.length;head++){
          const [u,v]=queue[head];
          if(Math.abs(u-x)+Math.abs(v-y)>=3)return true;
          for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){
            const next=[u+dx,v+dy],i=index(next);
            if(seen.has(i)||(next[axis]-toe)*direction<0||!road(next)||!movementClear(u,v,...next))continue;
            queue.push(next);seen.add(i);
          }
        }
        return false;
      });
      return {name,banks};
    });
  });
  const fixedCrossings=[
    'North street bridge','Harbour bridge','3-6','4-8','4-6','6-7','6-8','four-fords-cinderwick/4',
    'Lake Gate span','Market span','Guild span','West Road span','Upper Split Weir','Lower Split Weir',
    'Northern crossing 1','Northern crossing 2','Northern crossing 3','Northern crossing 4',
  ];
  expect(spans.map(span=>span.name).sort()).toEqual(fixedCrossings.sort());
  for(const {name,banks} of spans)expect(banks,name).toEqual([true,true]);
});

test('mountain passes remain walkable beside the rock face in two regions',async({page},info)=>{
  const errors=observeErrors(page),frame=await world(page,true);
  const clearance=await frame.evaluate(()=>{
    const {world:m}=Scene.debug(),before=m.rockBefore,after=m.rockAudit;
    const raisedRange=m.ranges.map(r=>r.h/(r.w*ArtData.ranges[r.k][1]/ArtData.ranges[r.k][0]));
    const peakScales=m.props.filter(p=>/^sc_(?:peak[0-2]|snowpeak[01]|ridge[01])$/.test(p.kind))
      .map(p=>p.raisedHeight==null?1:p.raisedHeight/(ArtData.scen[p.kind.slice(3)][3]*(p.sc||1)/48));
    const at=([x,y])=>y*m.w+x;
    const points=Object.values(m.spots).filter(p=>Number.isInteger(p[0])&&Number.isInteger(p[1]));
    const reserved=new Set([...points.map(at),...(m.doorApproaches||[]),...m.sites.map(s=>at([s.x,s.y])),
      ...m.ents.filter(e=>e.castAt).map(e=>at(e.castAt))]);
    let blockedReserve=0,lostRoutes=0;
    for(let i=0;i<m.solid.length;i++){
      // A measured entrance can reopen ground after the rock audit snapshot.
      const blockedInFinalWorld=m.solid[i]||(before.seen[i]&&!m.forageReach[i]);
      if(!before.solid[i]&&after.solid[i]&&blockedInFinalWorld
        &&(m.keep[i]||m.townPublic[i]||reserved.has(i)||[2,3,6,7,8].includes(m.t[i])))blockedReserve++;
      if(before.seen[i]&&!after.solid[i]&&!after.seen[i])lostRoutes++;
    }
    return {blockedReserve,lostRoutes,audit:{surfaces:after.surfaces,gaps:after.collisionGaps,overlap:after.obstructions,bridges:after.bridges},rangeMin:Math.min(...raisedRange),rangeMax:Math.max(...raisedRange),
      peakMax:Math.max(...peakScales),raisedPeaks:peakScales.filter(k=>k>1.001).length,
      boulderGrowth:m.props.some(p=>p.kind==='sc_boulders'&&p.raisedHeight!=null)};
  });
  expect(clearance.blockedReserve).toBe(0);
  expect(clearance.lostRoutes).toBe(0);
  expect(clearance.audit.surfaces).toBeGreaterThan(600);
  expect(clearance.audit).toMatchObject({gaps:0,overlap:0,bridges:0});
  expect(clearance.rangeMax).toBeCloseTo(1.4);
  expect(clearance.rangeMin).toBeLessThan(1.4);
  expect(clearance.peakMax).toBeCloseTo(1.4);
  expect(clearance.raisedPeaks).toBeGreaterThan(600);
  expect(clearance.boulderGrowth).toBe(false);
  const hike=async region=>{
    const point=await frame.evaluate(region=>{
      const {world:m}=Scene.debug(),[tx,ty]=Scene.towns()[region];
      const i=(x,y)=>y*m.w+x;
      const trail=(x,y)=>m.reg[i(x,y)]===region&&m.seen[i(x,y)]&&!m.solid[i(x,y)]
        &&(m.t[i(x,y)]<4||m.t[i(x,y)]===9)&&!m.occ.has(i(x,y));
      const rock=(x,y)=>m.t[i(x,y)]===9&&m.solid[i(x,y)];
      let nearest=null,distance=Infinity;
      for(let y=3;y<m.h-3;y++)for(let x=3;x<m.w-3;x++){
        const d=Math.hypot(tx-x,ty-y);
        if(d>=distance||![-1,0,1,2].every(dx=>trail(x+dx,y)&&trail(x+dx,y+1)&&rock(x+dx,y-1)))continue;
        if(m.ents.some(e=>e.agg&&Math.hypot(e.x-x,e.y-y)<9))continue;
        if(m.camps.some(c=>Math.hypot(c.entry[0]-x,c.entry[1]-y)<16))continue;
        nearest=[x,y];distance=d;
      }
      if(!nearest)throw Error('No continuous mountain boundary in region '+region);
      Scene.load(nearest,region);
      return nearest;
    },region);
    await focusMovement(frame);
    await expect(frame.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
    await holdWorldHeading(page,frame,[0,-1],()=>page.waitForTimeout(600));
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(point);
    const adjacent=[point[0]+1,point[1]];
    await holdWorldHeading(page,frame,[1,0],()=>expect.poll(()=>frame.evaluate(()=>Scene.pos())).toEqual(adjacent));
    await holdWorldHeading(page,frame,[1,-1],()=>page.waitForTimeout(180));
    const ground=await frame.evaluate(()=>{
      const {map:m}=Scene.debug(),[x,y]=Scene.pos(),i=y*m.w+x;
      return {tile:m.t[i],solid:m.solid[i]};
    });
    expect(ground.solid).toBe(0);
    expect(ground.tile<4||ground.tile===9).toBe(true);
    await screenshot(page,info,'mountain-pass-'+region);
    if(region===5){
      await frame.evaluate(()=>Scene.showBlocked(true));
      await screenshot(page,info,'mountain-collision');
      await frame.evaluate(()=>Scene.showBlocked(false));
    }
  };
  await hike(5);
  await hike(7);
  expect(errors).toEqual([]);
});

test('exposed flat rock carries walking routes while a painted rock face stops the player',async({page},info)=>{
  const errors=observeErrors(page),frame=await world(page,true);
  await dismissCoach(frame);
  const fixtures=await frame.evaluate(()=>{
    const {world:m}=Scene.debug(),[tx,ty]=Scene.towns()[1];
    const index=([x,y])=>y*m.w+x;
    const clear=at=>m.seen[index(at)]&&!m.solid[index(at)]&&!m.occ.has(index(at));
    const tile=at=>m.t[index(at)];
    const dirs=[[-1,0],[1,0],[0,-1],[0,1]];
    const offset=([x,y],dx,dy,d=1)=>[x+dx*d,y+dy*d];
    const choose=(best,next)=>!best||Math.hypot(next.start[0]-tx,next.start[1]-ty)<Math.hypot(best.start[0]-tx,best.start[1]-ty)?next:best;
    let lane=null;
    for(let y=ty-100;y<ty+100;y++)for(let x=tx-100;x<tx+100;x++){
      const start=[x,y];if(!clear(start)||tile(start)>1||m.reg[index(start)]!==1)continue;
      for(const [dx,dy] of dirs){
        const rock=[1,2,3].map(d=>offset(start,dx,dy,d));
        if(!rock.every(at=>clear(at)&&tile(at)===9))continue;
        lane=choose(lane,{start,rock});
      }
    }
    if(!lane)throw Error('Missing straight route from grass onto three flat-rock cells');
    const end=lane.rock.at(-1);
    const route=m.cartography.navigator.route(lane.start,end);
    const saved=Scene.safePosition(end,1);
    const footings={};
    const add=(kind,at,dx,dy)=>{
      const goal=offset(at,dx,dy),start=offset(at,dx,dy,2);
      if(m.reg[index(start)]!==1||!m.solid[index(at)]||tile(at)!==9||!clear(goal)||!clear(start))return;
      const route=m.cartography.navigator.route(goal,at);
      footings[kind]=choose(footings[kind],{at,start,goal,route});
    };
    for(const p of m.props){
      if(!p.solid||p.kind!=='sc_cliff'&&p.kind!=='sc_boulders')continue;
      for(const [dx,dy] of dirs)add(p.kind,[p.x,p.y],dx,dy);
    }
    // Use the packed range silhouette, with three open footholds leading to it
    // and a second painted tile behind its blocking edge.
    const ranges=m.rockAudit.rangeCells;
    for(const i of ranges){
      if(m.reg[i]!==1||m.t[i]!==9||!m.solid[i])continue;
      const at=[i%m.w,Math.floor(i/m.w)];
      for(const [dx,dy] of dirs){
        const [goal,middle,start]=[1,2,3].map(d=>offset(at,dx,dy,d));
        const inner=offset(at,dx,dy,-1),j=index(inner);
        if(!ranges.has(j)||tile(inner)!==9||!m.solid[j]||
          ![goal,middle,start].every(p=>clear(p)&&m.reg[index(p)]===1))continue;
        footings.range=choose(footings.range,{at,start,goal,inner});
      }
    }
    if(!footings.sc_boulders||!footings.sc_cliff||!footings.range)throw Error('Missing approachable raised-rock fixtures');
    const range=footings.range;
    range.route=m.cartography.navigator.route(range.goal,range.at);
    const rangeInterior=m.cartography.navigator.route(range.goal,range.inner);
    for(const e of m.ents)if(e.inst){e.agg=0;e.alert=0;}
    Scene.load(lane.start,1);
    return {lane,route,saved,footings,rangeInterior};
  });
  expect(fixtures.route.path).toEqual([fixtures.lane.start,...fixtures.lane.rock]);
  const end=fixtures.lane.rock.at(-1);
  expect(fixtures.saved).toEqual(end);
  expect(fixtures.rangeInterior).toBeNull();
  await drivePath(frame,fixtures.lane.rock);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(end);
  await screenshot(page,info,'walking-flat-rock');
  for(const [kind,{at,start,goal,route}] of Object.entries(fixtures.footings)){
    expect(route).toBeNull();
    await frame.evaluate(start=>Scene.load(start,1),start);
    await drivePath(frame,[goal],false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(goal);
    const distance=()=>frame.evaluate(([x,y])=>{const p=Scene.debug().P;return Math.hypot(x-p.fx,y-p.fy);},at);
    const before=await distance();
    await focusMovement(frame);
    await holdWorldHeading(page,frame,[at[0]-goal[0],at[1]-goal[1]],()=>page.waitForTimeout(800));
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(goal);
    expect(await distance()).toBeLessThan(before-.08);
    await screenshot(page,info,'raised-rock-'+kind);
  }
  expect(errors).toEqual([]);
});

test('legacy errand sites and lairs retain their IDs and walkable approaches', async ({ page }) => {
  const errors = observeErrors(page), frame = await world(page);
  const report = await frame.evaluate(() => {
    const map = Scene.debug().world, sites = Scene.sites(), host = __bw.HOST;
    const expected = { home: [], roam: [], poi: [], lair: host.lairs().map(lair => lair.id), fish: ['f1-pier'] };
    for (let r = 1; r <= 8; r++) {
      expected.home.push(...host.homeRoles(r).map((_, k) => `h${r}-${k}`));
      expected.roam.push(...host.roamRoles(r).map((_, k) => `w${r}-${k}`));
      expected.poi.push(...[0, 1, 2, 3, 4, 5, 6, 7, 'tower', 'shrine', 'ruin'].map(k => `p${r}-${k}`));
      expected.fish.push(...Array.from({ length: 9 }, (_, k) => `f${r}-${k}`));
    }
    const actual = Object.fromEntries(Object.keys(expected).map(kind =>
      [kind, sites.filter(site => site.kind === kind && !site.ground).map(site => site.id).sort()]));
    for (const ids of Object.values(expected)) ids.sort();
    const neighbors = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]];
    const unreachable = sites.filter(site => ['home', 'lair'].includes(site.kind) &&
      !neighbors.some(([dx, dy]) => {
        if (site.kind === 'home' && dx === 0 && dy === 0) return false;
        const x = site.x + dx, y = site.y + dy, i = y * map.w + x;
        return map.seen[i] && !map.solid[i] && map.t[i] !== 4 && map.reg[i] === site.r;
      })).map(site => site.id);
    const leaders = map.terr.filter(territory => territory.lair && territory.lead).map(territory => territory.lair).sort();
    const crossBorderLairs = sites.filter(site => site.kind === 'lair' && map.reg[site.y*map.w+site.x] !== site.r).map(site => site.id);
    return { actual, expected, unreachable, crossBorderLairs, leaders };
  });
  expect(report.actual).toEqual(report.expected);
  expect(report.actual.home).toHaveLength(56);
  expect(report.actual.lair).toHaveLength(13);
  expect(report.unreachable).toEqual([]);
  expect(report.crossBorderLairs).toEqual([]);
  expect(report.leaders).toEqual(report.expected.lair);
  expect(errors).toEqual([]);
});

test('all 14 wilderness camps have distinct grounds and reachable encounter pockets',async({page})=>{
  const errors=observeErrors(page),frame=await world(page);
  const result=await frame.evaluate(()=>{
    const m=Scene.debug().world, index=(x,y)=>y*m.w+x;
    const regionalCounts=Array(8).fill(0), artIds=new Set(), campErrors=[];
    const leaderTiers={L1a:2,L2a:4,L4a:6,L5a:8,L6b:8};
    for(const camp of m.camps){
      regionalCounts[camp.r-1]++;
      artIds.add(camp.signature.kind);
      const key=index(...camp.entry);
      if(m.solid[key]||m.reg[key]!==camp.r)campErrors.push(camp.id+' entrance');
      if(!camp.base.every(cell=>m.solid[index(...cell)]))campErrors.push(camp.id+' footing');
      const entities=m.ents.filter(e=>e.terr?.camp===camp.id);
      if(entities.length!==camp.groups.reduce((count,group)=>count+group.n,0))campErrors.push(camp.id+' population');
      if(!entities.every(e=>Math.hypot(e.x-e.home[0],e.y-e.home[1])<=2.01))campErrors.push(camp.id+' spawn');
      const lead=entities.find(e=>e.inst.lead);
      if(leaderTiers[camp.id]&&lead?.inst.c!==leaderTiers[camp.id])campErrors.push(camp.id+' leader');
      if(new Set(entities.map(e=>e.lifeKey)).size!==entities.length)campErrors.push(camp.id+' lifecycle');
    }
    return {regionalCounts, landmarks:artIds.size, campErrors};
  });
  expect(result).toEqual({regionalCounts:[2,2,2,1,2,2,2,1],landmarks:14,campErrors:[]});
  expect(errors).toEqual([]);
});

test('the Cove and Roost support mixed hunting routes and grounded dragon forms',async({page},info)=>{
  test.setTimeout(120000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page),frame=await world(page);
  for(const [campId,wanted,exitCount] of [
    ['L1a',['cove-sentry','wreck-hook'],2],
    ['L5a',['cinder-drake','ashwing-wyvern','ashwing-dragon'],3],
  ]){
    const camp=await frame.evaluate(({campId,wanted})=>{
      const m=Scene.debug().world,camp=m.camps.find(c=>c.id===campId);
      const index=(x,y)=>y*m.w+x;
      const dry=point=>!m.solid[index(...point)]&&m.reg[index(...point)]===camp.r;
      const routes=camp.exits.map(exit=>m.cartography.navigator.route(camp.entry,exit).path);
      const quarry=m.ents.filter(e=>e.terr?.camp===camp.id&&wanted.includes(e.species));
      const site=m.cartography.named.get('hunt:'+camp.r+':'+camp.id);
      const roster=[...new Set(quarry.map(e=>e.species))].sort();
      const exact=quarry.every(e=>!Dungeons.combatProfile(e).special&&e.agg&&!e.inst.lead&&!e.inst.elite);
      const adults=quarry.filter(e=>e.species==='ashwing-dragon').map(e=>({home:e.home,groupSize:e.terr.n}));
      return {radius:camp.radius,entry:camp.entry,exits:camp.exits,routes:routes.map(path=>path.at(-1)),adults,
        allDry:[...camp.exits,...quarry.map(e=>e.home)].every(dry),
        leader:m.ents.filter(e=>e.terr?.camp===camp.id&&e.inst.lead).map(e=>e.inst.lk),
        roster,exact,advice:site.hunt.species.slice().sort(),waypoint:site.at};
    },{campId,wanted});
    expect(camp.radius).toBeGreaterThan(15);
    expect(camp.exits).toHaveLength(exitCount);
    expect(camp.routes).toEqual(camp.exits);
    expect(camp.allDry&&camp.exact).toBe(true);
    expect(camp.leader).toEqual([campId==='L1a'?'l05':'l14']);
    expect(camp.roster).toEqual(wanted.slice().sort());
    const advertised=campId==='L5a'?[...wanted,'slag-ram','kiln-sentinel','foundry-juggernaut']:wanted;
    expect(camp.advice).toEqual(advertised.slice().sort());
    expect(camp.waypoint).toEqual(camp.entry);
    if(campId==='L5a'){
      expect(camp.adults.map(e=>e.groupSize).sort()).toEqual([1,1,3,3,3]);
      const [first,second]=camp.adults.filter(e=>e.groupSize===1).map(e=>e.home);
      expect(Math.hypot(first[0]-second[0],first[1]-second[1])).toBeGreaterThan(7);
    }
    for(const species of campId==='L1a'?['cove-sentry']:['cinder-drake','ashwing-dragon']){
      await frame.evaluate(({campId,species})=>{
        const m=Scene.debug().world;
        for(const e of m.ents){if(e.terr?.camp!==campId||e.kind!=='mon')continue;e.agg=e.wander=0;}
        const e=m.ents.find(e=>e.terr?.camp===campId&&e.species===species);
        const stand=[[0,2],[2,0],[-2,0],[0,-2]].map(([dx,dy])=>[e.x+dx,e.y+dy])
          .find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));
        Scene.load(stand,e.r);
      },{campId,species});
      await frame.waitForFunction(({campId,species})=>Scene.find(e=>e.terr?.camp===campId&&e.species===species)?.rendered?.topY>0&&
        (species==='cove-sentry'||Scene.find(e=>e.terr?.camp===campId&&e.species===species)?.spr?.registered),{campId,species});
      await frame.waitForFunction(()=>Scene.debug().viewSettled);
      await screenshot(page,info,'camp-'+species);
    }
  }
  expect(errors).toEqual([]);
});

test('all four ferry routes sail both ways for free and chart their actual sea lanes', async ({ page }, info) => {
  test.setTimeout(120000);
  const errors = observeErrors(page), frame = await world(page);
  const legs = await frame.evaluate(() => {
    __bw.ACT.closesheet();
    __bw.S.gold = 0;
    delete __bw.S.been[2];
    delete __bw.S.been[5];
    return Scene.ferries();
  });
  expect(legs).toHaveLength(4);
  const names = [null, 'Tallyport', 'Brackwater', 'Haverly', 'Four Fords', 'Cinderwick', 'Kell', 'Highwatch', 'Aldermoot'];
  for (const leg of legs) {
    const departure = await frame.evaluate(({ from }) => { const m=Scene.debug().world; const p=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[from.at[0]+dx,from.at[1]+dy]).find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x)&&m.t[y*m.w+x]!==4); if(!p)throw Error('No clear boarding approach'); Scene.load(p,from.r); return {expected:p,actual:Scene.pos()}; }, leg);
    expect(departure.actual).toEqual(departure.expected);
    await frame.waitForTimeout(650);
    const outbound = await clickFerry(frame, leg.id, 'from');
    await expect(outbound).toHaveText('Board for ' + names[leg.to.r]);
    await expect(registeredPage(frame,'travel.ferry')).toContainText(
      'I can take you to ' + names[leg.to.r] + ' whenever you’re ready. It’s a free crossing.');
    const stale = await outbound.elementHandle();
    await outbound.click();
    await expect.poll(() => frame.evaluate(() => ({ r: __bw.S.region, gold: __bw.S.gold, been: !!__bw.S.been[Scene.region()] })))
      .toEqual({ r: leg.to.r, gold: 0, been: true });
    const landed = await frame.evaluate(({ at }) => {
      const p = Scene.pos(), m = Scene.debug().world, i = p[1] * m.w + p[0];
      return { quayside: Math.abs(at[0] - p[0]) + Math.abs(at[1] - p[1]) === 1,
        blocked: !!(m.solid[i] || m.occ.has(i)), saved: p.join() === __bw.S.pos.join() };
    }, leg.to);
    expect(landed).toEqual({ quayside: true, blocked: false, saved: true });
    await stale.dispatchEvent('click');
    expect(await frame.evaluate(() => Scene.region())).toBe(leg.to.r);
    if (leg.to.r === 2 || leg.to.r === 5) await screenshot(page, info, 'ferry-arrival-' + names[leg.to.r].toLowerCase());

    await frame.waitForTimeout(650);
    const inbound = await clickFerry(frame, leg.id, 'to');
    await expect(inbound).toHaveText('Board for ' + names[leg.from.r]);
    await inbound.click();
    await expect.poll(() => frame.evaluate(() => Scene.region())).toBe(leg.from.r);
  }
  await openMap(frame);
  await frame.locator('[data-menu-page=map]').getByRole('button',{name:'World',exact:true}).click();
  await expect(frame.locator('.ferry-routes polyline[stroke-dasharray]')).toHaveCount(4);
  await frame.locator('[data-menu-page=map]').getByRole('button',{name:'Region',exact:true}).click();
  await frame.locator('select[data-cmap-region]').selectOption('8');
  const map=frame.locator('[data-menu-page=map]');
  await map.getByText('About Aldermoot',{exact:true}).click();
  await expect(map.getByRole('heading',{name:'Ferry destinations'})).toBeVisible();
  await expect(map.getByText('Free crossing',{exact:false}).first()).toBeVisible();
  await screenshot(page, info, 'world-map-ferries');
  expect(errors).toEqual([]);
});

test('regional town travel and a home pad save arrivals immediately and reject remote town travel', async ({ page }, info) => {
  test.setTimeout(120000);
  // WebKit can leave the effects cache empty in a headless run.
  const warmAudio=info.project.use.browserName!=='webkit';
  const errors = observeErrors(page), frame = await world(page);
  await frame.evaluate(() => {
    Sound.setMu(false);
    const [x, y] = Scene.towns()[1];
    __bw.S.homes.push({ id: 'h-travel', name: 'Travel Cottage', r: 1, x: x + 55, y: y - 38,
      w: 3, h: 2, shape: 0, mat: 1, wall: '#8c7858', roof: '#633a2c', pad: 1, chest: [] });
    Scene.restoreHomes(__bw.S.homes);
    __bw.S.pos = Scene.pos();
    __bw.S.been[2] = 1;
    __bw.S.cartography.maps[2] = true;
    __bw.save();
  });
  await openMap(frame);
  await frame.locator('select[data-cmap-region]').selectOption('2');
  await expect(frame.locator('[data-menu-page=map]').getByRole('button',{name:/^Travel to /})).toHaveCount(0);
  const beforeRemote = await frame.evaluate(() => Scene.pos());
  await expect(frame.locator('[data-map-destination="town2"]').getByRole('button',{name:/^Travel to /})).toHaveCount(0);
  expect(await frame.evaluate(() => Scene.pos())).toEqual(beforeRemote);
  await frame.locator('[data-menu-page=map]').getByRole('button', { name: 'Close', exact: true }).click();
  await frame.evaluate(() => { const t=Scene.towns()[2]; Scene.load([t[0]+10,t[1]+18],2); __bw.S.pos=Scene.pos(); });
  await openMap(frame);
  await frame.locator('[data-map-destination="town2"]').getByRole('button',{name:/^Travel to /}).click();
  const brackwater = await frame.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const world = saved.worlds[saved.world], slot = world.slots[world.cur];
    return { actual: Scene.pos(), stored: slot.pos, region: slot.region };
  });
  expect(brackwater.stored).toEqual(brackwater.actual);
  expect(brackwater.region).toBe(2);
  await reopenSavedCharacter(page, { warmAudio });
  expect(await page.evaluate(() => ({ actual: Scene.pos(), region: Scene.region() })))
    .toEqual({ actual: brackwater.actual, region: 2 });

  await openMap(page);
  const map=page.locator('[data-menu-page=map]');
  await map.getByText('Your homes',{exact:true}).click();
  await map.getByRole('button',{name:'Teleport to Travel Cottage'}).click();
  const cottage = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const world = saved.worlds[saved.world], slot = world.slots[world.cur];
    return { actual: Scene.pos(), stored: slot.pos, region: slot.region };
  });
  expect(cottage.stored).toEqual(cottage.actual);
  expect(cottage.region).toBe(1);
  const occupiedLanding = await page.evaluate(at => {
    const w = Scene.debug().world, index = at[1]*w.w+at[0];
    const e = w.ents.find(e => e.solid && e.wander && !e.busy && !e.hunt && !(e.chase > 0));
    if (!e) throw new Error('No wandering creature for the occupied landing regression');
    const old = e.y*w.w+e.x;
    if (w.occ.get(old) === e) w.occ.delete(old);
    e.x = e.fx = at[0]; e.y = e.fy = at[1]; e.tx = e.ty = null;
    w.occ.set(index,e);
    Scene.load(at,1);
    const actor = [e.x,e.y], occupied = w.occ.get(index) === e;
    const actual = Scene.pos(), dry = !w.solid[e.y*w.w+e.x] && w.t[e.y*w.w+e.x] !== 4;
    const fixed = w.ents.find(e => e.r === 1 && e.solid && !e.wander && e.kind === 'npc');
    if (!fixed) throw new Error('No fixed story character for the landing guard regression');
    const anchor = [fixed.x,fixed.y];
    Scene.load(anchor,1);
    const fixedStayed = fixed.x === anchor[0] && fixed.y === anchor[1] && w.occ.get(anchor[1]*w.w+anchor[0]) === fixed;
    const fixedArrival = Scene.pos();
    const block = w.ents.find(e => e.r === 1 && e.solid && e.kind === 'bench');
    if (!block) throw new Error('No solid workbench for the landing guard regression');
    Scene.load([block.x,block.y],1);
    const avoidedFixture = Scene.pos().some((n,i) => n !== [block.x,block.y][i]);
    Scene.load(at,1);
    return { actual, actor, occupied, dry, fixedStayed, sharedFixed: fixedArrival.join() === anchor.join(), avoidedFixture };
  }, cottage.actual);
  expect(occupiedLanding.actual).toEqual(cottage.actual);
  expect(occupiedLanding.actor).toEqual(cottage.actual);
  expect(occupiedLanding).toMatchObject({occupied:true,dry:true,fixedStayed:true,sharedFixed:true,avoidedFixture:true});
  await reopenSavedCharacter(page, { warmAudio });
  expect(await page.evaluate(() => ({ actual: Scene.pos(), region: Scene.region() })))
    .toEqual({ actual: cottage.actual, region: 1 });
  await screenshot(page, info, 'home-pad-restored');
  expect(errors).toEqual([]);
});

test('a cloud replacement invalidates an open ferry ticket at the same quay', async ({ page }) => {
  // World entry, saved quay, remote replacement and roster re-entry can
  // each load a scene. Leave time for the ticket and balance assertions.
  test.setTimeout(210000);
  const errors = observeErrors(page), frame = await world(page);
  const trip = await frame.evaluate(() => {
    Sound.setMu(false);
    const ferry = Scene.ferries()[0], [x, y] = ferry.from.at;
    const at = [[x, y + 1], [x + 1, y], [x - 1, y], [x, y - 1]].find(p =>
      Scene.safePosition(p, ferry.from.r)?.join() === p.join());
    if (!at) throw Error('No safe quayside position');
    Scene.load(at, ferry.from.r);
    __bw.save();
    return { id: ferry.id, at, from: ferry.from.r, to: ferry.to };
  });
  await page.addInitScript(() => {
    if (location.pathname !== '/index.html') return;
    const documents = new Map();
    const accountKey = 'data/users/ferry-fixture/acct-progression-v1';
    const db = {
      doc: path => ({
        get: async () => {
          const snapshot = documents.get(path);
          return { exists: !!snapshot, data: () => structuredClone(snapshot) };
        },
        set: async snapshot => { documents.set(path, structuredClone(snapshot)); },
      }),
    };
    window.__bwFast = true;
    window.claude = { use: async kind => kind === 'db' ? db : { id: async () => 'ferry-fixture' } };
    window.__ferryCloud = {
      current: () => documents.get(accountKey),
      fork: (base, json) => documents.set(accountKey, {
        id: 'ferry-remote-checkpoint', parent: base, lineage: [base], json,
      }),
    };
  });
  await reopenSavedCharacter(page, { warmAudio: false });
  await page.waitForFunction(() => Scene.debug().viewSettled);
  expect(await page.evaluate(() => Scene.pos())).toEqual(trip.at);
  const board = await clickFerry(page, trip.id, 'from');
  const destinationLabel = await board.textContent();
  const staleTicket = await board.getAttribute('data-menu-target');
  expect(staleTicket).toMatch(/^\d+$/);
  const staleControl = await board.elementHandle();

  await expect.poll(() => page.evaluate(() => {
    const checkpoint = window.__ferryCloud.current();
    const device = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const meta = JSON.parse(localStorage.getItem('brasswake.acct.v10.cloud'));
    return !!checkpoint && meta?.id === checkpoint.id && meta.baseId === checkpoint.id && meta.rev === device.rev;
  }), { message: 'the cloud and device share a confirmed progression checkpoint' }).toBe(true);
  const before = await page.evaluate(() => {
    const base = window.__ferryCloud.current();
    const remote = JSON.parse(base.json);
    const world = remote.worlds[remote.world], slot = world.slots[world.cur];
    const before = { world: remote.world, uid: slot.uid, name: slot.name, gold: slot.gold, bank: slot.bank.gold };
    remote.rev++;
    slot.name = 'Cloud Ferry Keeper';
    if (!ProgressionSnapshots.accountFrom(remote)) throw Error('Invalid remote progression fixture');
    window.__ferryCloud.fork(base.id, JSON.stringify(remote));
    __bw.S.bank.gold += 7;
    if (!__bw.save()) throw Error('Could not save the local branch');
    return before;
  });
  await expect(page.locator('#toast')).toContainText('Two saved versions');
  await expect(board).toBeVisible();
  await expect(page.locator('#hud')).toContainText(before.name);
  const state = () => page.evaluate(() => ({
    at: Scene.pos(), r: Scene.region(), world: __bw.A.world, uid: __bw.S.uid, gold: __bw.S.gold, bank: __bw.S.bank.gold,
  }));
  const atQuay = { at: trip.at, r: trip.from, world: before.world, uid: before.uid, gold: before.gold, bank: before.bank };
  expect(await state()).toEqual({ ...atQuay, bank: before.bank + 7 });

  await closeRegisteredPage(registeredPage(page,'travel.ferry'));
  expect(await state()).toEqual({ ...atQuay, bank: before.bank + 7 });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await sessionAction(page, 'saves').click();
  await sessionAction(page, 'conflict').click();
  // replaceAccount restores the scene synchronously before showing the roster.
  await page.getByRole('button', { name: 'Continue account', exact: true }).click({timeout:45000});
  const roster = registeredPage(page,'start.world');
  await expect(roster).toBeVisible();
  await expect(registeredPage(page,'settings.saves.conflict')).toHaveCount(0);
  await expect(registeredPage(page,'travel.ferry')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => {
    const account = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const receipt = JSON.parse(localStorage.getItem('brasswake.acct.v10.cloud'));
    const world = account.worlds[account.world], slot = world.slots[world.cur];
    return { id: receipt.id, baseId: receipt.baseId, matchesRevision: receipt.rev === account.rev,
      world: account.world, uid: slot.uid, pos: slot.pos, region: slot.region, gold: slot.gold, bank: slot.bank.gold };
  })).toEqual({ id: 'ferry-remote-checkpoint', baseId: 'ferry-remote-checkpoint', matchesRevision: true,
    world: before.world, uid: before.uid, pos: trip.at, region: trip.from, gold: before.gold, bank: before.bank });

  await expect(roster.locator('[data-menu-section][aria-current=true]'))
    .toHaveAttribute('data-menu-section','world-'+(before.world+1));
  const restoredSlot=registeredAction(roster,'session.play',before.uid);
  await expect(restoredSlot).toContainText('Cloud Ferry Keeper');
  await restoredSlot.click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  await expect(page.locator('#hud')).toContainText('Cloud Ferry Keeper');
  expect(await state()).toEqual(atQuay);
  await page.waitForFunction(() => Scene.debug().viewSettled);

  const freshBoard = await clickFerry(page, trip.id, 'from');
  await expect(freshBoard).toHaveAccessibleName(destinationLabel.trim());
  const freshTicket = await freshBoard.getAttribute('data-menu-target');
  expect(freshTicket).toMatch(/^[0-9]+$/);
  expect(freshTicket).not.toBe(staleTicket);
  await staleControl.dispatchEvent('click');
  await freshBoard.evaluate((button, ticket) => {
    const unbound = button.cloneNode(true);
    unbound.dataset.menuTarget = ticket;
    button.after(unbound);
    unbound.click();
    unbound.remove();
  }, staleTicket);
  expect(await state()).toEqual(atQuay);
  await expect(freshBoard).toBeVisible();
  await freshBoard.click();
  await expect.poll(state).toMatchObject({ r: trip.to.r, world: before.world, uid: before.uid, gold: before.gold });
  const landed = await state();
  expect(Math.abs(landed.at[0] - trip.to.at[0]) + Math.abs(landed.at[1] - trip.to.at[1])).toBe(1);
  await expect(page.locator('[data-menu-page="travel.ferry"]')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Grand Market specialists sell their own goods at existing prices', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await world(page);
  const press = control => info.project.use.hasTouch ? control.tap() : control.click();
  const directory = registeredPage(frame, 'services.town');
  const shop = registeredPage(frame, 'shop.specialist');
  const review = registeredPage(frame, 'shop.offer');
  const goods = shop.locator('button[data-menu-action="inspect"]');
  const open = async (specialty, name) => {
    await frame.evaluate(index => {
      const e = Scene.find(n => n.kind === 'specialist' && n.specialty === index);
      const {map}=Scene.debug();
      const approach=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy])
        .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
      if(!approach)throw Error('No clear stall approach for '+e.name);
      Scene.warp(...approach);
      __bw.HOST.interact(e);
    }, specialty);
    await dismissCoach(frame);
    await expect(directory.getByRole('heading',{name,exact:true})).toBeVisible();
    await press(directory.getByRole('button',{name:'Browse specialist stock',exact:true}));
    await expect(shop.getByRole('heading',{name,exact:true})).toBeVisible();
  };
  const shops = await frame.evaluate(() => {
    Scene.load(null, 8);
    __bw.S.gold = 1000;
    return Scene.ents().filter(e => e.kind === 'specialist').map(e => e.name);
  });
  expect(shops).toEqual(['Weaponsmith', 'Armourer', 'Fletcher', 'Bookseller', 'Apothecary', 'Baker',
    'Fishmonger', 'Clothier', 'Carpenter', 'Stonemason', 'Jeweller', 'Provisioner']);
  await open(2, 'Fletcher');
  const stocked = await frame.evaluate(()=>__bw.S.cs['specialist:2'].items.map(({id,name,w})=>({id,name,w})));
  expect(stocked.map(item=>item.w)).toEqual(['archery','archery']);
  await expect(goods).toHaveCount(2);
  await expect(registeredAction(shop,'inspect',String(stocked[1].id))).toContainText(stocked[1].name);
  const inspect = registeredAction(shop,'inspect',String(stocked[0].id));
  await expect(inspect).toContainText(stocked[0].name);
  const receipt = await inspect.getAttribute('aria-label');
  expect(receipt).toMatch(/ · [\d,]+ gold$/);
  const price = Number(receipt.match(/([\d,]+) gold$/)[1].replaceAll(',',''));
  await press(inspect);
  await expect(review.getByRole('heading',{name:stocked[0].name,exact:true})).toBeVisible();
  await expect(review.locator('[data-equipment-comparison]')).toBeVisible();
  await expect(review.locator('[data-item-weight]')).toBeVisible();
  await press(review.getByRole('button',{name:'Back',exact:true}));
  await expect(inspect).toBeFocused();
  expect(await frame.evaluate(() => __bw.S.gold)).toBe(1000);
  await press(inspect);
  await press(review.getByRole('button',{name:'Buy',exact:true}));
  await expect(review).toContainText('Bought '+stocked[0].name+' for '+price+' gold.');
  expect(await frame.evaluate(() => ({ gold: __bw.S.gold, id: __bw.S.inv.at(-1).id })))
    .toEqual({ gold: 1000 - price, id: stocked[0].id });
  await press(review.getByRole('button',{name:'Back',exact:true}));
  await expect(goods).toHaveCount(1);
  await expect(registeredAction(shop,'inspect',String(stocked[1].id))).toContainText(stocked[1].name);

  await closeRegisteredPage(shop);
  await open(5, 'Baker');
  await expect(shop).toContainText('Dark bread');
  await expect(shop).toContainText('Meat pie');
  await expect(goods).toHaveCount(2);
  await closeRegisteredPage(shop);
  await open(9, 'Stonemason');
  await expect(shop.getByRole('button',{name:/deed|blueprint|house plans/i})).toHaveCount(0);
  await expect(goods).toHaveCount(1);
  await screenshot(page, info, 'capital-stonemason');
  expect(errors).toEqual([]);
});

test('coastal skiffs keep separate berths, exact cargo and one weight preference', async ({page},info) => {
  test.setTimeout(200000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
  const {price:skiffPrice}=require('../../src/personal_boats');
  const FishingRecords=require('../../src/fishing_records');
  const account=fixtureAccount(), world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=fixtureCharacter({name:'Skiff Tester',gold:6251+2*skiffPrice,pos:[240,950]});
  world.slots[1]=fixtureCharacter({name:'Shore Tester',gold:30,pos:[240,950]});
  // Seed the old log before migration. Neither specimen has an exact landing site.
  for(const [id,massMg] of [['fish-sand-goby',710],['fish-atlantic-blue-marlin',520000000]]){
    const actor=world.slots[0], worldId=account.world;
    const recorded=FishingRecords.record(actor,worldId,{
      id,massMg,region:1,sequence:FishingRecords.nextSequence(actor,worldId),disposition:'keep',
    });
    if(!recorded?.catchId)throw Error('Cannot create the catch fixture for '+id);
  }
  await page.addInitScript(value=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(value));
  },account);
  const press = locator => info.project.use.hasTouch ? locator.tap() : locator.click();
  async function enter(slot){
    await page.goto('/index.html?visual_test=1');
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    // WebKit can leave the effects cache empty in this headless environment.
    if(info.project.use.browserName!=='webkit')await warmCharacterPickerAudio(page);
    const expected=world.slots[slot];
    const savedSlot=sessionAction(page,'play').and(page.locator(`[data-menu-target="${expected.uid}"]`));
    await expect(savedSlot).toContainText(expected.name);
    await press(savedSlot);
    await waitForSavedCharacter(page);
    await page.waitForFunction(() => Boolean(Scene.debug().world) && Scene.debug().viewSettled);
    expect(await page.evaluate(()=>({world:__bw.A.world,uid:__bw.S.uid})))
      .toEqual({world:account.world,uid:expected.uid});
  }
  await enter(0);
  await page.evaluate(()=>{
    const actor=__bw.S, account=__bw.A, world=account.world;
    const farm=account.worlds[world].farm ||= Farm.create();
    farm.books.fishing=true;
    actor.tonics=3;
    const context={actor,worldId:world};
    if(!ProfessionInventory.view(actor,world,'fishing').tier&&
      !ProfessionInventory.apply(context,ProfessionInventory.quote(context,{kind:'grant',kitId:'fishing'})).ok)
      throw Error('Could not prepare the starter Tackle Box');
    __bw.save();
  });
  const survey=await page.evaluate(()=>{
    const {world}=Scene.debug();
    return PersonalBoats.launchDocks.map(dock=>BoatRoutes.availableBerths(world,dock,[]).length);
  });
  expect(survey).toHaveLength(9);
  expect(Math.min(...survey)).toBeGreaterThanOrEqual(2);
  const buySkiff=page.getByRole('button',{name:'Buy a skiff',exact:true});
  const sellerServices=registeredPage(page,'services.town');
  const seller=registeredPage(page,'boats.seller');
  const expectedBerths=[];
  for(let i=0;i<2;i++){
    const [x,y]=await page.evaluate(()=>BoatRoutes.availableBerths(
      Scene.debug().world,PersonalBoats.docks[0],__bw.S.boats?.fleet||[],
    )[0]);
    expectedBerths.push([i+1,x,y]);
    await press(buySkiff);
    await expect(sellerServices.getByRole('heading',{name:'Boat seller',exact:true})).toBeVisible();
    await press(sellerServices.getByRole('button',{name:'Shop for boats',exact:true}));
    const purchase=seller.getByRole('button',{name:/^Buy skiff/});
    await expect(purchase).toBeVisible();
    expect(await page.locator('.boat-controls').evaluateAll(controls=>controls.some(node=>{
      const rect=node.getBoundingClientRect();
      const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
      return rect.width>0&&rect.height>0&&node.contains(hit);
    }))).toBe(false);
    await press(purchase);
    await expect.poll(()=>page.evaluate(()=>__bw.S.boats?.fleet.length)).toBe(i+1);
    await expect(seller).toBeHidden();
  }
  const inventory=await page.evaluate(()=>({gold:__bw.S.gold,fleet:__bw.S.boats.fleet}));
  expect(inventory.gold).toBe(6251);
  expect(inventory.fleet.map(boat=>[boat.id,boat.x,boat.y])).toEqual(expectedBerths);
  expect(new Set(inventory.fleet.map(boat=>[boat.x,boat.y].join(','))).size).toBe(2);
  const clearance=await page.evaluate(()=>{
    const {world}=Scene.debug();
    return __bw.S.boats.fleet.every(boat=>BoatRoutes.skiffWaterline(world,BoatRoutes.mooredSkiff(world,boat)));
  });
  expect(clearance).toBe(true);
  const holdButton=page.getByRole('button',{name:'Hold · Skiff 1',exact:true});
  await press(holdButton);
  const cargo=registeredPage(page,'boats.cargo');
  const aboard=registeredPage(page,'boats.hold');
  const item=registeredPage(page,'boats.cargo.item');
  const closeCargo=()=>closeRegisteredPage(cargo);
  await expect(cargo.getByRole('heading',{name:'Skiff 1 hold'})).toBeVisible();
  await press(cargo.locator('[data-menu-action="boats.cargoTab"][data-menu-target="load"]'));
  const loadGold=cargo.getByRole('button',{name:/^Gold coins/});
  await press(loadGold);
  await item.getByLabel('Quantity').fill('6250');
  await press(item.getByRole('button',{name:'Load',exact:true}));
  await expect(cargo).toContainText('110.23 lb / 110.23 lb · 0 lb free');
  await press(loadGold);
  await expect(page.getByText('There is not enough room by weight.',{exact:true})).toBeVisible();
  await expect(cargo).toContainText('110.23 lb / 110.23 lb · 0 lb free');
  const savedFacts=()=>page.evaluate(()=>{
    const actor=__bw.S, world=__bw.A.world, hold=BoatCargo.view(actor,world,1);
    return {gold:actor.gold,used:hold.usedMg,free:hold.freeMg,capacity:hold.capacityGrams,
      cargo:hold.entries.map(row=>[row.id,row.count,row.weightMg]),
      fish:FishingRecords.stock(actor,world).map(row=>[row.id,row.massMg,row.quote]),
      best:['fish-sand-goby','fish-atlantic-blue-marlin'].map(id=>FishingRecords.page(actor,world,id).best.mg)};
  });
  const unchanged=await savedFacts();
  expect(unchanged).toMatchObject({gold:1,used:50000000,free:0,capacity:50000,best:[710,520000000]});
  const settings=registeredPage(page,'settings');
  const openSettings=()=>press(page.getByRole('button',{name:'Settings',exact:true}));
  const units=settings.getByRole('combobox',{name:'Weight units',exact:true});
  const bag=registeredPage(page,'bag.items');
  const kit=registeredPage(page,'bag.kit');
  const detail=registeredPage(page,'bag.item');
  const directory=registeredPage(page,'bag.guides');
  const guideEntry=registeredPage(page,'bag.guide.entry');
  const atlas=registeredPage(page,'bag.guide.map');
  const back=menu=>press(menu.getByRole('button',{name:'Back',exact:true}));
  const showFish=async(tiny,large,stockTiny,stockLarge,stack)=>{
    await press(page.locator('#nav [data-t=bag]'));
    await press(registeredAction(bag,'bag.inspect',JSON.stringify(['items','supplies','tonic'])));
    await expect(detail).toContainText(stack);
    await back(detail);
    await press(registeredAction(bag,'bag.openKit','fishing'));
    const catches=kit.getByRole('region',{name:'Catches',exact:true});
    for(const [name,weight] of [['Sand Goby',stockTiny],['Atlantic Blue Marlin',stockLarge]]){
      await press(catches.getByRole('button',{name:new RegExp('^'+name+'(?: ·|$)')}));
      await expect(detail).toContainText(weight);
      await back(detail);
    }
    await expect(kit.getByRole('button',{name:/^(Sell|Lend|Buy)\b/})).toHaveCount(0);
    await press(registeredAction(kit,'bag.readGuide','fishing'));
    for(const [id,weight] of [['fish.sand-goby',tiny],['fish.atlantic-blue-marlin','≈ '+large]]){
      await press(registeredAction(directory,'guide.open',id));
      await expect(guideEntry).toContainText('Personal best · '+weight);
      await expect.soft(guideEntry).toContainText('1 earlier catch with unknown location',{timeout:1000});
      const viewMap=registeredAction(guideEntry,'guide.map',id);
      await press(viewMap);
      await expect(atlas.getByRole('img',{name:'Chart of Brasswake'})).toBeVisible();
      await expect(atlas.locator('.field-pin')).toHaveCount(0);
      await back(atlas);
      await expect(viewMap).toBeFocused();
      if(id==='fish.atlantic-blue-marlin')
        await screenshot(page,info,'weight-fish-records-'+(tiny.includes('oz')?'pounds':'metric'));
      await back(guideEntry);
    }
    await back(directory);
    await back(kit);
    await closeRegisteredPage(bag);
  };
  await screenshot(page,info,'weight-hold-pounds');
  await closeCargo();
  await showFish('0.025 oz','1146.4 lb','0.03 oz','1146.4 lb','Weight 1.65 lb total · 8.82 oz each');
  await openSettings();
  await expect(units).toHaveValue('imperial');
  await units.selectOption('metric');
  await expect(units).toHaveValue('metric');
  await screenshot(page,info,'weight-settings-metric');
  await closeRegisteredPage(settings);
  await press(holdButton);
  await expect(cargo).toContainText('50 kg / 50 kg · 0 g free');
  await screenshot(page,info,'weight-hold-metric');
  await closeCargo();
  await showFish('0.71 g','520.0 kg','0.71 g','520 kg','Weight 750 g total · 250 g each');
  expect(await savedFacts()).toEqual(unchanged);

  await enter(0);
  expect(await savedFacts()).toEqual(unchanged);
  await openSettings();
  await expect(units).toHaveValue('metric');
  await units.selectOption('imperial');
  await expect(units).toHaveValue('imperial');
  await closeRegisteredPage(settings);
  expect(await page.evaluate(()=>localStorage.getItem('brasswake.weightUnits'))).toBe('imperial');
  await press(holdButton);
  await expect(cargo).toContainText('110.23 lb / 110.23 lb · 0 lb free');
  expect(await savedFacts()).toEqual(unchanged);
  await press(cargo.getByRole('button',{name:/^Gold coins/}));
  await expect(item.getByLabel('Quantity')).toHaveValue('1');
  await press(item.getByRole('button',{name:'Unload',exact:true}));
  await expect(cargo).toContainText('0.28 oz free');
  await screenshot(page,info,'tallyport-skiff-hold');
  await closeCargo();
  await press(page.getByRole('button',{name:'Board Skiff 1',exact:true}));
  await focusMovement(page);
  await holdWorldHeading(page,page,[0,-1],()=>expect.poll(()=>page.evaluate(()=>Scene.pos()[1])).toBeLessThan(inventory.fleet[0].y-1));
  const afloat=await page.evaluate(()=>{__bw.save();return Scene.pos();});
  await screenshot(page,info,'tallyport-skiff-afloat');
  await enter(1);
  expect(await page.evaluate(()=>Scene.ownedBoatSites().filter(s=>s.kind==='personalboat'))).toEqual([]);
  await enter(0);
  expect(await page.evaluate(()=>[Scene.piloting(),Scene.pos()])).toEqual([1,afloat]);
  await press(page.getByRole('button',{name:'Hold',exact:true}));
  await expect(aboard).toContainText('0.28 oz free');
  await expect(aboard.getByRole('button',{name:/^Unload/})).toHaveCount(0);
  await closeRegisteredPage(aboard);
  await page.locator('#minimap').click();
  await dismissCoach(page);
  const chart=registeredPage(page,'map');
  await chart.getByRole('navigation',{name:'Map views'}).getByRole('button',{name:'World',exact:true}).click();
  await expect(chart.locator('[data-map-pin^="personal-boat:"]')).toHaveCount(2);
  // At world scale Tallyport can cover the skiff pin. Activate the actual pin by keyboard.
  await chart.locator('[data-map-pin="personal-boat:2"]').press('Enter');
  const selected=chart.getByRole('group',{name:'Selected map place',exact:true});
  await expect(selected).toContainText('Skiff 2');
  await selected.getByRole('button',{name:'Set waypoint',exact:true}).click();
  expect(await page.evaluate(()=>__bw.S.cartography.waypoint.id)).toBe('personal-boat:2');
  await screenshot(page,info,'two-personal-boat-markers');
});

test('the painted range north of Tallyport follows the grade beside its walking route',async({page},info)=>{
  const errors=observeErrors(page),frame=await world(page,true);
  await dismissCoach(frame);
  const foothold=await frame.evaluate(()=>{
    const {world:m}=Scene.debug(), [tx,ty]=Scene.towns()[1];
    const ranges=m.ranges.filter(range=>range.y<ty&&Math.hypot(range.x+range.w/2-tx,range.y-ty)<110);
    ranges.sort((a,b)=>b.y-a.y);
    const index=(x,y)=>y*m.w+x;
    const open=(x,y)=>m.forageReach[index(x,y)]&&!m.solid[index(x,y)]&&!m.occ.has(index(x,y));
    const points=[];
    for(const {x,y,w,h} of ranges){
      for(let j=Math.floor(y-h);j<y;j++)for(let i=x;i<x+w;i++){
        if(!m.rockAudit.rangeCells.has(index(i,j))||!m.solid[index(i,j)])continue;
        if(!open(i,j+1)||!open(i,j+2)||!open(i+1,j+1)||!open(i+1,j+2))continue;
        points.push({site:[i,j],edge:[i,j+1],start:[i,j+2],lateral:[i+1,j+1],range:ranges.find(r=>r.x===x&&r.y===y)});
      }
    }
    points.sort((a,b)=>Math.hypot(a.site[0]-tx,a.site[1]-ty)-Math.hypot(b.site[0]-tx,b.site[1]-ty));
    const point=points[0];
    if(!point)throw Error('Missing north Tallyport range with a two-cell walking approach');
    for(const entity of m.ents)if(entity.inst){entity.agg=0;entity.alert=0;}
    Scene.load(point.start,m.reg[index(...point.start)]);
    return point;
  });
  await focusMovement(frame);
  await expect(frame.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
  await drivePath(frame,[foothold.edge],false);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(foothold.edge);
  await holdWorldHeading(page,frame,[0,-1],()=>page.waitForTimeout(600));
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(foothold.edge);
  await drivePath(frame,[foothold.lateral],false);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(foothold.lateral);
  // The fitted relief is composited in patches. Inspect the actual transform
  // of this rock's footprint clip at both surveyed endpoints, on the game canvas.
  const measureFooting=async({range,boulder})=>{
    const scene=Scene.debug(),{world,zoom,TS}=scene,backing=TS/16;
    const rock=range?world.ranges.find(e=>e.x===range.x&&e.y===range.y&&e.k===range.k)
      :world.props.find(e=>e.kind==='sc_boulders'&&e.x===boulder[0]&&e.y===boulder[1]);
    const shape=world.rockAudit.footing(rock);
    const y=range?rock.y:rock.rockBase,center=rock.x+(range?rock.w/2:.5);
    const width=range?rock.w:scene.spr('sc_boulders',7).c.width/backing/16;
    const grade=scene.regionalElevation(center-.5,y-.5);
    const ends=[center-width/2,center+width/2];
    const expected=ends.map(x=>Scene.projectGround(x,y,grade).map(n=>n/zoom));
    const g=document.querySelector('canvas.game').getContext('2d'),clip=g.clip,draws=[];
    try{
      g.clip=function(path,...args){
        if(path===shape.path){
          const tr=this.getTransform();
          draws.push(ends.map(x=>{
            const at=tr.transformPoint({x:(x-y-shape.lo+1)*16,y:(x+y-shape.back)*8});
            return [at.x/backing,at.y/backing];
          }));
        }
        return clip.call(this,path,...args);
      };
      scene.draw();
    }finally{g.clip=clip;}
    const error=points=>Math.max(...points.map((at,i)=>Math.hypot(at[0]-expected[i][0],at[1]-expected[i][1])));
    return {expected,rendered:draws[0],error:draws.length?error(draws[0]):null};
  };
  const alignment=await frame.evaluate(measureFooting,{range:foothold.range});
  expect(alignment.rendered,JSON.stringify(alignment)).toBeDefined();
  expect(alignment.error,JSON.stringify(alignment)).toBeLessThan(.25);
  await screenshot(page,info,'north-tallyport-range');
  await frame.evaluate(()=>Scene.showBlocked(true));
  await screenshot(page,info,'north-tallyport-range-collision');
  await frame.evaluate(()=>Scene.showBlocked(false));

  const highwatch = [
    {boulder:[1557,418],start:[1559,418],edge:[1558,418],face:[1557,418],heading:[-1,0],legacy:true},
    {boulder:[1590,445],start:[1591,447],edge:[1591,446],face:[1591,445],heading:[0,-1],legacy:false},
  ];
  for(const site of highwatch){
    const geometry=await frame.evaluate(site=>{
      const {world:m}=Scene.debug(), [x,y]=site.boulder;
      const o=m.props.find(p=>p.kind==='sc_boulders'&&p.x===x&&p.y===y&&p.r===7);
      if(!o)throw Error('Missing Highwatch boulder at '+site.boulder);
      // A wild gathering node can randomly occupy this fixed walking approach.
      // Keep the terrain and all other blockers in the live movement check.
      for(const [a,b] of [site.start,site.edge]){
        const node=m.occ.get(b*m.w+a);
        if(node?.kind==='node'&&node.terr)Scene.kill(node);
      }
      Scene.load(site.start,7);
      const {movementTile}=Scene.debug();
      const tiles=[];
      for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
        if(m.solid[j*m.w+i])tiles.push([i,j]);
      }
      return {base:o.rockBase??null,tiles,block:movementTile(...site.face),
        open:!movementTile(...site.start)&&!movementTile(...site.edge)};
    },site);
    expect(geometry).toEqual({base:site.legacy?null:446,
      tiles:site.legacy?[[1557,418]]:[[1590,444],[1591,444],[1589,445],[1590,445],[1591,445]],
      block:true,open:true});
    await focusMovement(frame);
    await drivePath(frame,[site.edge],false);
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(site.edge);
    await holdWorldHeading(page,frame,site.heading,()=>page.waitForTimeout(600));
    expect(await frame.evaluate(()=>Scene.pos())).toEqual(site.edge);
    const paint=()=>!site.legacy?frame.evaluate(measureFooting,site).then(r=>r.error):frame.evaluate(site=>{
      const {draw,TS,zoom,landscape}=Scene.debug(), [x,y]=site.boulder, backing=TS/16;
      const variant=(x+Math.round(y/3))%4, size=[.94,.89,.96,1][variant];
      const catalog=landscape.images.get('rock'+variant)?.c;
      if(!catalog)return null;
      const expected=[Scene.projectGround(x+.5,y+.5).map(n=>n/zoom)];
      const proto=CanvasRenderingContext2D.prototype, realDraw=proto.drawImage, calls=[];
      try{
        proto.drawImage=function(image,...args){
          if(args.length===4&&image===catalog){
            const tr=this.getTransform(),[px,py]=args;
            const points=[[px+100/backing*size,py+172/backing*size]];
            const actual=points.map(([x,y])=>{
              const p=tr.transformPoint({x,y});return [p.x/backing,p.y/backing];
            });
            calls.push({actual,shear:tr.b/tr.a});
          }
          return realDraw.call(this,image,...args);
        };
        draw();
      }finally{proto.drawImage=realDraw;}
      const error=call=>Math.max(...call.actual.map(([x,y],i)=>Math.hypot(x-expected[i][0],y-expected[i][1])));
      const matches=calls.filter(call=>Math.abs(call.shear)<.01);
      return matches.length?Math.min(...matches.map(error)):null;
    },site);
    const tolerance=site.legacy?1.5:.25;
    await expect.poll(async()=>await paint()??Infinity,{timeout:6000,
      message:site.legacy?'Highwatch lane boulder uses its local one-tile catalog painting':'Highwatch terrain boulder follows the full measured solid footprint'}).toBeLessThan(tolerance);
    await screenshot(page,info,site.legacy?'highwatch-lane-boulder':'highwatch-terrain-boulder');
  }
  expect(errors).toEqual([]);
});
test('fixed traveler fires and atlas roads have legal surface approaches',async({page},info)=>{
  const frame=await world(page);
  const audit=await frame.evaluate(()=>{
    const {map}=Scene.debug();
    const fixed=[...map.fixedCamps.values()];
    const routes=Scene.worldRouteAudit();
    const frozen=Hydrology.applyIce(map,{frozenBodyIds:['highwatch-west-tarn','highwatch-east-tarn']});
    const winterFailures=Scene.worldRouteAudit().filter(route=>route.failure);
    const thawed=Hydrology.applyIce(map,{});
    const thawFailures=Scene.worldRouteAudit().filter(route=>route.failure);
    const fordFailures=map.surveyRoadCrossings.filter(crossing=>crossing.type==='ford').flatMap(crossing=>
      crossing.wet.filter(([x,y])=>{
        const surface=WaterLocomotion.sample(map,x,y,{});
        return WaterLocomotion.mode(surface,false)!=='wade'||WaterLocomotion.mode(surface,true)!=='wade'||
          Hydrology.navigationAt(map,x+.5,y+.5)!==null;
      }).map(()=>crossing.id));
    const ferries=map.ferries.map((ferry,index)=>{
      const approaches=routes.filter(route=>route.id===10+index*2||route.id===11+index*2);
      const ends=[ferry.from.at,ferry.to.at];
      const seaDistance=ferry.path.reduce((total,at,step)=>
        total+(step?WorldRoutes.distance(ferry.path[step-1],at):0),0);
      return {id:ferry.id,seaDistance,land:approaches.map((route,side)=>({
        id:route.id,distance:route.distance,
        boards:route.end&&Math.abs(route.end[0]-ends[side][0])+Math.abs(route.end[1]-ends[side][1])===1
      }))};
    });
    return {
      routes,ferries,frozen,thawed,winterFailures,thawFailures,fordFailures,
      campCount:fixed.length,
      fireCount:map.ents.filter(e=>e.kind==='camp').length,
      legacyCount:fixed.filter(camp=>Object.entries(map.spots).some(([key,at])=>
        /^camp[0-9]+$/.test(key)&&at[0]===camp.fire.x&&at[1]===camp.fire.y)).length,
      camps:fixed.map(({fire,pads,perimeter})=>({id:fire.fixedCampId,pads:pads.length,perimeter:perimeter.length})),
      crossings:map.surveyRoadCrossings.map(({id,route,type})=>({id,route,type})),
      missingCrossings:map.surveyCrossingFailures
    };
  });
  await info.attach('atlas-route-audit',{body:JSON.stringify(audit,null,2),contentType:'application/json'});
  expect(audit.routes.map(route=>route.id)).toEqual(Array.from({length:135},(_,index)=>index+1));
  expect(audit.missingCrossings).toEqual([]);
  expect(audit.crossings).toHaveLength(12);
  expect(audit.fordFailures).toEqual([]);
  expect(audit.ferries).toHaveLength(4);
  for(const ferry of audit.ferries){
    expect(ferry.seaDistance,ferry.id).toBeGreaterThan(0);
    expect(ferry.land.map(leg=>leg.boards),ferry.id).toEqual([true,true]);
  }
  expect(audit.frozen).toBe(true);
  expect(audit.winterFailures).toEqual([]);
  expect(audit.thawed).toBe(true);
  expect(audit.thawFailures).toEqual([]);
  expect(audit.routes.slice(0,9).flatMap(route=>route.gates)).toHaveLength(18);
  expect(audit.campCount).toBe(40);
  expect(audit.fireCount).toBe(40);
  expect(audit.legacyCount).toBe(9);
  expect(audit.camps.filter(camp=>camp.pads===0||camp.perimeter===0)).toEqual([]);
  expect(audit.routes.filter(route=>route.failure),'Route IDs with failed traversal').toEqual([]);
});

test('a traveler can approach and use a fixed fire',async({page},info)=>{
  const frame=await world(page);
  const camp=await frame.evaluate(()=>{
    const {map}=Scene.debug();
    const selected=map.fixedCamps.get(96);
    if(!selected)return null;
    const [at]=selected.pads;
    Scene.load(at,selected.fire.r);
    return {id:selected.fire.fixedCampId,at};
  });
  expect(camp).toBeTruthy();
  await expect.poll(()=>frame.evaluate(()=>Scene.fixedCampSleepSite())).toBe(camp.id);
  await expect.poll(()=>frame.evaluate(()=>Scene.debug().viewSettled)).toBe(true);
  await screenshot(page,info,'fixed-roadside-fire');
  const position=await frame.evaluate(id=>{
    const fire=Scene.find(e=>e.fixedCampId===id);
    const [x,y]=Scene.projectGround(fire.x+.5,fire.y+.5);
    window.__bwFast=true;
    return {x,y:y-4*Scene.debug().zoom};
  },camp.id);
  await frame.locator('#stage').click({position});
  const sheet=registeredPage(frame,'calendar.sleep');
  const pressWakeAction=async name=>{
    const button=sheet.getByRole('button',{name,exact:true});
    await button.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
    await expect.poll(()=>button.evaluate(el=>{
      const {left,top,width,height}=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(left+width/2,top+height/2));
    })).toBe(true);
    await button.click();
  };
  await pressWakeAction('Until morning');
  await expect(sheet).toContainText('Wake · Year 1, Spring, day 2');
  const read=()=>frame.evaluate(()=>{
    const {calendar}=__bw.A.worlds[__bw.A.world];
    return {last:calendar.lastSleepDay,day:__bw.HOST.calendar().absoluteDay,debt:calendar.sleepDebtMs};
  });
  expect(await read()).toEqual({last:null,day:0,debt:0});
  await pressWakeAction('Sleep');
  await expect(frame.locator('#sheet')).toHaveJSProperty('hidden',true);
  await expect(sheet).toBeHidden();
  const wake=await read();
  expect(wake).toMatchObject({last:0,day:1});
  expect(wake.debt).toBeGreaterThanOrEqual(45*60_000);
  expect(await frame.evaluate(()=>{
    const account=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    return account.worlds[account.world].calendar.lastSleepDay;
  })).toBe(0);

  await frame.evaluate(()=>{
    const {map}=Scene.debug();
    const {fire,pads}=map.fixedCamps.get(105);
    Scene.load(pads[0],fire.r);
  });
  await page.setViewportSize({width:390,height:720});
  await expect.poll(()=>frame.evaluate(()=>Scene.debug().viewSettled)).toBe(true);
  await worldRequests.get(page)();
  await screenshot(page,info,'riverside-fire-portrait');
  await page.setViewportSize({width:1280,height:800});
  await worldRequests.get(page)();
  await screenshot(page,info,'riverside-fire-desktop');
});

require('./movement-water');
require('./mountain-contact');
