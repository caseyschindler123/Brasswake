'use strict';
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {drivePath}=require('./movement');

test('Ashwing fireball hits on arrival and a real sidestep moves out of its lane',async({page},info)=>{
  test.setTimeout(90000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(()=>window.Dev,{},{timeout:45000});
  const prepare=(specimen=null)=>page.evaluate(specimen=>{
    const {world,map}=Scene.debug();
    if(map!==world||Scene.inHall())throw Error('Ashwing setup requires the surface world');
    const tile=(x,y)=>y*world.w+x;
    const dry=(x,y)=>x>=0&&y>=0&&x<world.w&&y<world.h&&!world.solid[tile(x,y)];
    const free=(x,y)=>dry(x,y)&&!world.occ.has(tile(x,y));
    const dragons=world.ents.filter(e=>e.terr?.camp==='L5a'&&e.species==='ashwing-dragon');
    const offsets=[[1,0],[-1,0],[0,1],[0,-1]];
    for(const e of world.ents)if(e.kind==='mon')e.agg=e.wander=0;
    // Reset restores the save, but camp slots can respawn at different tiles.
    // Restore the first trial's specimen and coordinates before checking the same lane.
    const candidates=specimen?dragons.filter(e=>e.lifeKey===specimen.lifeKey):dragons;
    for(const e of candidates)for(const [dx,dy] of specimen?[specimen.heading]:offsets){
      const profile=Dungeons.combatProfile(e).combat?.key;
      if(!profile||specimen&&profile!==specimen.profile)continue;
      const attack=CreatureAttacks.select(e);
      if(attack?.type!=='shot'||attack.style!=='fire')continue;
      const origin=specimen?.origin??[e.x,e.y];
      const [x,y]=origin;
      const start=[x+dx*5,y+dy*5];
      const exit=[start[0]-dy,start[1]+dx];
      const approach=Array.from({length:5},(_,i)=>[x+dx*(i+1),y+dy*(i+1)]);
      // Cover can burst the fireball beside the sidestep. Check its entire range.
      if(!Array.from({length:Math.ceil(attack.range)},(_,i)=>dry(x+dx*(i+1),y+dy*(i+1))).every(Boolean))continue;
      if(!dry(x,y)||!dry(...exit))continue;
      if(specimen){
        const reserved=new Set([origin,...approach,exit].map(position=>tile(...position)));
        for(const cell of reserved){
          const occupant=world.occ.get(cell);
          if(!occupant||occupant===e)continue;
          // If reset rolled a different camp resident onto the lane, give it another
          // authored spawn tile. The terrain and all non-wildlife blockers stay in place.
          const spare=occupant.kind==='mon'&&occupant.terr?.camp==='L5a'&&
            occupant.terr.spots.find(position=>!reserved.has(tile(...position))&&free(...position));
          if(!spare)throw Error('Cannot restore Ashwing lane: occupied tile '+cell);
          Scene.hallMove(occupant,...spare);
        }
        Scene.hallMove(e,x,y);
      }
      if(![...approach,exit].every(position=>free(...position)))continue;
      const state=__bw.S;
      Dev.skills({magery:86,resisting:46});
      Dev.grant({weapon:'magery'});
      Dev.attributes({str:45,dex:45,int:85});
      Dev.resources({hp:__bw.maxHp()});
      const hit=__bw.Combat.hit;
      window.creatureHits=[];
      __bw.Combat.hit=(source,combat,flight)=>{
        if(source===e&&flight)window.creatureHits.push({hp:state.hp,age:flight.age});
        const random=Math.random;
        try{Math.random=()=>.01;return hit(source,combat,flight);}
        finally{Math.random=random;}
      };
      window.ashwingSpecimen=e;
      return {lifeKey:e.lifeKey,profile,origin,heading:[dx,dy],start,exit};
    }
    throw Error('No clear approach and sidestep at the Dragon Roost');
  },specimen);
  async function start(fixture){
    await page.evaluate(({start})=>{
      Dev.teleport({region:5,x:start[0],y:start[1]});
    },fixture);
    await page.waitForFunction(()=>Scene.debug().viewSettled);
    // Dev reset can leave this specimen outside the loaded scene with no live ID.
    await page.waitForFunction(()=>Scene.find(e=>e===window.ashwingSpecimen));
    fixture.id=await page.evaluate(()=>{
      const e=Scene.find(e=>e===window.ashwingSpecimen);
      e.combat=null;
      window.creatureHits.length=0;
      const combat=__bw.Combat.enemy(e);
      if(!combat)throw Error('The selected Ashwing specimen could not enter combat');
      LiveCombat.engage(combat);
      combat.cooldown=0;
      return e.id;
    });
    await page.waitForFunction(id=>Scene.find(e=>e.id===id)?.combat?.windup>.7,fixture.id);
  }
  const fixture=await prepare();
  await start(fixture);
  await expect(page.locator('#combat-target')).toContainText('Ashwing Dragon');
  await expect(page.locator('#combat-target')).not.toContainText(/fire gathers|breath|step out|break sight|strike incoming/i);
  const paintedWarning=await page.evaluate(()=>{
    const context=document.querySelector('#stage canvas.game').getContext('2d');
    const dash=context.setLineDash;
    let matched=false;
    context.setLineDash=function(segments){
      if(segments.length===2&&segments.every(n=>n===3))matched=true;
      return dash.call(this,segments);
    };
    try{Scene.debug().draw();}finally{context.setLineDash=dash;}
    return matched;
  });
  expect(paintedWarning).toBe(false);
  await screenshot(page,info,'ashwing-fireball-windup');
  const launched=await page.waitForFunction(id=>{
    const flight=Scene.debug().map.creatureFlights?.find(f=>f.source.id===id);
    return flight?.age>.18&&{hp:__bw.S.hp,age:flight.age,hits:window.creatureHits.length};
  },fixture.id);
  const release=await launched.jsonValue();
  expect(release.hits).toBe(0);
  await screenshot(page,info,'ashwing-fireball-flight');
  await page.waitForFunction(hp=>__bw.S.hp<hp,release.hp);
  expect(await page.evaluate(()=>window.creatureHits[0].age)).toBeGreaterThan(.45);
  expect(await page.evaluate(()=>window.creatureHits.length)).toBe(1);

  // Standing can be lethal against this challenge creature. Start the dodge
  // with matching creature stats and geometry without altering the defeat state.
  await page.evaluate(()=>Dev.reset(1));
  const sidestep=await prepare(fixture);
  expect(sidestep.profile).toBe(fixture.profile);
  expect(sidestep.heading).toEqual(fixture.heading);
  expect(sidestep.lifeKey).toBe(fixture.lifeKey);
  expect(sidestep.origin).toEqual(fixture.origin);
  expect(sidestep.start).toEqual(fixture.start);
  expect(sidestep.exit).toEqual(fixture.exit);
  await start(sidestep);
  await Promise.all([
    drivePath(page,[sidestep.exit],true),
    page.waitForFunction(id=>Scene.debug().map.creatureFlights?.some(f=>f.source.id===id),sidestep.id),
  ]);
  expect(await page.evaluate(()=>Scene.pos())).toEqual(sidestep.exit);
  await page.waitForFunction(id=>!Scene.debug().map.creatureFlights?.some(f=>f.source.id===id),sidestep.id);
  expect(await page.evaluate(()=>window.creatureHits.length)).toBe(0);
  expect(errors).toEqual([]);
});

for(const specimen of [
  {title:'Rivet Thrower uses the live dungeon opacity grid and a real ranged attack',region:5,floor:1,species:'rivet-thrower',type:'shot',magic:false,capture:'foundry-rivet-windup'},
  {title:'Crystal Seer prepares lightning beside real dungeon cover',region:6,floor:2,species:'d62',type:'line',magic:true,capture:'mirror-wells-seer-windup'},
])test(specimen.title,async({page},info)=>{
  test.setTimeout(90000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const id=await frame.evaluate(({region,floor,species,type,magic})=>{
    if(__bw.DG)__bw.DP.exit();
    __bw.DP.enter(region);
    __bw.DP.floor(floor);
    const {map}=Scene.debug();
    for(const e of map.ents)if(['mon','guard','keeper'].includes(e.kind))e.wander=e.agg=0;
    const opaque=(x,y)=>x<0||y<0||x>=map.w||y>=map.h||!!map.opaque[y*map.w+x];
    const sight=(...coords)=>LiveCombat.clearLine(...coords,opaque);
    for(const e of map.ents.filter(e=>e.species===species)){
      const c=__bw.Combat.enemy(e);
      if(!c.profile.ranged||c.profile.magic!==magic||c.profile.attack?.type!==type)throw Error('Incorrect attack for '+species);
      for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
        const x=e.x+dx,y=e.y+dy,d=Math.hypot(dx,dy);
        if(d<3||d>5||opaque(x,y)||map.solid[y*map.w+x]||map.occ.has(y*map.w+x)||!sight(e.x,e.y,x,y))continue;
        const attack=c.profile.attack;
        const adjacentWall=[[1,0],[-1,0],[0,1],[0,-1]].find(([wx,wy])=>opaque(x+wx,y+wy)&&!sight(e.x,e.y,x+wx,y+wy));
        if(!adjacentWall)continue;
        const proof=LiveCombat.attacks.release(attack,[e.x,e.y],[x+adjacentWall[0],y+adjacentWall[1]],e,c);
        if(LiveCombat.attacks.advance(proof,1,[x+adjacentWall[0],y+adjacentWall[1]],sight)!=='end')throw Error('Attack crossed the dungeon wall');
        Scene.hop(x,y);
        return e.id;
      }
    }
    throw Error('No open approach beside cover for '+species);
  },specimen);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await frame.evaluate(id=>{
    const e=Scene.find(e=>e.id===id);
    LiveCombat.engage(__bw.Combat.enemy(e));
  },id);
  await frame.waitForFunction(id=>{
    const state=Scene.find(e=>e.id===id)?.combat;
    return state?.windup>state?.windupTotal*.15&&state.windup<state.windupTotal*.65;
  },id);
  // A short flight can finish while the windup screenshot is being saved.
  const [flight]=await Promise.all([
    frame.waitForFunction(id=>{
      const launched=Scene.debug().map.creatureFlights?.find(f=>f.source.id===id);
      return launched&&{id:launched.source.id,attack:launched.attack.type,magic:launched.attack.magic};
    },id),
    screenshot(page,info,specimen.capture),
  ]);
  expect(await flight.jsonValue()).toEqual({id,attack:specimen.type,magic:specimen.magic});
  expect(errors).toEqual([]);
});
