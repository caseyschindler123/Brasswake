const {test,expect}=require('@playwright/test');
const {collectSatchel}=require('./satchel-helper');
const {screenshot,observeErrors,warmCharacterPickerAudio,waitForWorldRequests}=require('./flow');
const {waitForSavedCharacter}=require('./intro-helper');
const {registeredPage,registeredAction}=require('./menu-helpers');
const {openRequiredBasic,waitForRequiredBasic,dismiss,closeSheet,win,canvasClick,assertTexture,assertPortalArt,capturePortal,walk,crossDoor,interact,engage}=require('./dungeon-helper');
const {drivePath}=require('./movement');

test('the Sunken Sluice valve stops feet at its plinth and leaves an open shoulder',async({page,browserName},info)=>{
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const plinth=await frame.evaluate(()=>{
    __bw.DP.exit();__bw.DP.enter(2);__bw.DP.floor(1);
    for(const e of Scene.ents())if(['mon','keeper','guard'].includes(e.kind))
      Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
    const {map,P}=Scene.debug(),{points}=map.layout.fixtures[0];
    const [left,back]=points[0],[right,front]=points[2];
    const x=(left+right)/2,y=front+1.4;
    Scene.hop(Math.round(x),Math.round(y));
    [P.fx,P.fy]=[x,y];
    return {right,front,back};
  });
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  const touch=browserName==='chromium'&&info.project.use.hasTouch?
    await page.context().newCDPSession(page):null;
  async function steer(dx,dy,run){
    const [sx,sy]=await frame.evaluate(([x,y])=>Scene.projectHeading(x,y),[dx,dy]);
    const box=await frame.locator('.movement-joystick').boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    const target={x:x+sx*box.width*.32,y:y+sy*box.width*.32};
    if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    else{await page.mouse.move(x,y);await page.mouse.down();}
    try{
      if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[target]});
      else await page.mouse.move(target.x,target.y);
      return await run();
    }finally{
      if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      else await page.mouse.up();
    }
  }
  const contact=await steer(0,-1,async()=>{
    await frame.waitForFunction(front=>Scene.dungeonFoot()[1]<front+.22,plinth.front);
    return await frame.evaluate(()=>new Promise(resolve=>{
      let previous,stable=0;
      function sample(){
        const foot=Scene.dungeonFoot();
        stable=foot[1]===previous?stable+1:0;
        previous=foot[1];
        if(stable===4)resolve(foot);
        else requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }));
  });
  expect(contact[1]).toBeGreaterThanOrEqual(plinth.front+.16-.001);
  await steer(1,0,()=>frame.waitForFunction(right=>Scene.dungeonFoot()[0]>=right+.65,plinth.right));
  await steer(0,-1,()=>frame.waitForFunction(back=>Scene.dungeonFoot()[1]<=back-.28,plinth.back));
  const shoulder=await frame.evaluate(()=>Scene.dungeonFoot());
  expect(shoulder[0]).toBeGreaterThan(plinth.right+.55);
  expect(shoulder[1]).toBeLessThan(plinth.back-.25);
});

test.describe('Barrows release rehearsal', () => {
  test.use({hasTouch:true});

  test('bandage heals and native movement crosses both doorways after using the map', async ({page}, info) => {
    test.setTimeout(180000);
    const errors = observeErrors(page);
    await page.goto('/index.html?visual_test=1');
    await require('./battle-release').barrowsRelease(page, info, {hosted:false});
    expect(errors).toEqual([]);
  });
});

test('Mirror Wells stair caption and its tap area clear the actual controls',async({page})=>{
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  const approach=await f.evaluate(()=>{
    __bw.DP.exit();__bw.DP.enter(6);__bw.DP.floor(2);
    const {map}=Scene.debug();
    for(const e of map.ents)if(['mon','keeper','guard'].includes(e.kind))Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
    const {center,inward}=map.layout.down;
    const [start,...steps]=[6,5,4,3].map(depth=>center.map((v,i)=>Math.round(v+depth*inward[i])));
    const clear=[start,...steps].every(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
    Scene.hop(...start);
    return {steps,clear};
  });
  expect(approach.clear).toBe(true);
  await f.waitForFunction(()=>Scene.debug().viewSettled);
  await drivePath(f,approach.steps,false);
  expect(await f.evaluate(()=>({floor:__bw.DG.f,position:Scene.pos()})))
    .toEqual({floor:2,position:approach.steps.at(-1)});
  for(const view of [{width:844,height:390},{width:660,height:350},{width:390,height:720}]){
    await page.setViewportSize(view);
    await f.waitForFunction(()=>{
      const caption=Scene.debug().labels.find(label=>label.e.flight&&label.e.to===3);
      if(!caption?.band)return false;
      const canvas=document.querySelector('#stage canvas.over').getBoundingClientRect();
      const bounds={left:canvas.left+caption.x-caption.width/2,right:canvas.left+caption.x+caption.width/2,
        top:canvas.top+caption.band.top,bottom:canvas.top+caption.band.bottom};
      if(bounds.left<canvas.left||bounds.right>canvas.right||bounds.top<canvas.top||bounds.bottom>canvas.bottom)return false;
      return [...document.querySelectorAll('#combat-bar:not([hidden]), #nav .nav-destinations, .movement-joystick, #placebar, #minimap')]
        .every(el=>{
          const b=el.getBoundingClientRect();
          return !b.width||!b.height||bounds.left>=b.right||bounds.right<=b.left||bounds.top>=b.bottom||bounds.bottom<=b.top;
        });
    },null,{timeout:8000});
  }
});

test('dungeon area status keeps nearby nameplates clear and selectable',async({page},info)=>{
  await page.setViewportSize({width:844,height:390});
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const weaverId=await frame.evaluate(()=>{
    __bw.DP.exit();__bw.DP.enter(6);__bw.DP.floor(3);
    const {map}=Scene.debug();
    for(const e of map.ents)if(['mon','guard','keeper'].includes(e.kind))Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
    const weaver=map.ents.find(e=>e.kind==='mon'&&e.species==='prism-weaver'&&e.huntDistrict==='survey-cleft');
    const at=[[-2,0],[0,2],[-1,-1]].map(([dx,dy])=>[weaver.x+dx,weaver.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
    if(!at)throw Error('Survey Cleft has no clear nearby view of the Prism Weaver');
    Scene.hop(...at);
    return weaver.id;
  });
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  const plate=frame.getByRole('button',{name:/Prism Weaver, Circle/}).and(frame.locator('[data-creature-id="'+weaverId+'"]'));
  for(const [width,height,shot] of [[844,390,'dungeon-area-status-landscape'],[660,350],[390,720,'dungeon-area-status-portrait']]){
    await page.setViewportSize({width,height});
    await expect(plate).toBeVisible();
    const layout=await frame.evaluate(()=>{
      const canvas=document.querySelector('#stage canvas.over'),context=canvas.getContext('2d');
      const bounds=canvas.getBoundingClientRect(),ratio=Math.min(3,devicePixelRatio||1);
      const fillRect=context.fillRect;
      const calendar=document.querySelector('#hud-calendar').getBoundingClientRect();
      const map=document.querySelector('#minimap').getBoundingClientRect();
      let status;
      context.fillRect=function(x,y,width,height){
        if(x===(map.right-bounds.left+8)*ratio&&y===84*ratio&&height===23*ratio)
          status={left:bounds.left+x/ratio,top:bounds.top+y/ratio,right:bounds.left+(x+width)/ratio,bottom:bounds.top+(y+height)/ratio};
        return fillRect.apply(this,arguments);
      };
      try{Scene.debug().draw();}finally{context.fillRect=fillRect;}
      const overlapping=[...document.querySelectorAll('.creature-plate,.npc-nameplate')].filter(button=>{
        const r=button.getBoundingClientRect();
        return status&&r.width&&r.height&&getComputedStyle(button).visibility==='visible'&&
          r.left<status.right&&r.right>status.left&&r.top<status.bottom&&r.bottom>status.top;
      }).map(button=>button.getAttribute('aria-label'));
      return {status,overlapping,calendarBottom:calendar.bottom,mapTop:map.top};
    });
    expect(layout.status).toBeDefined();
    expect(layout.calendarBottom).toBeLessThanOrEqual(layout.mapTop);
    expect(layout.status.top).toBeGreaterThan(layout.calendarBottom);
    expect(layout.overlapping).toEqual([]);
    if(shot)await screenshot(page,info,shot);
  }
  const id=await plate.getAttribute('data-creature-id');
  const target=frame.locator('.creature-plate[data-creature-id="'+id+'"]');
  if(info.project.use.hasTouch)await target.tap();
  else await target.click();
  await expect(target).toHaveAttribute('aria-pressed','true');
  expect(errors).toEqual([]);
});

test('dungeon exteriors have full landforms or buildings and usable centered doorways in all eight regions',async({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  for(let r=1;r<=8;r++){
    const door=await f.evaluate(r=>{
      const {world}=Scene.debug(),e=world.ents.find(e=>e.r===r&&e.kind==='stairs');
      Scene.hop(...e.entrance.landing);
      return {x:e.x,y:e.y,r,landing:e.entrance.landing,approach:e.entrance.approach};
    },r);
    await f.waitForFunction(r=>{
      const {map}=Scene.debug();
      return !map.pending&&!!Scene.find(e=>e.kind==='stairs'&&e.r===r)?.obj?.surfaceFile;
    },r,{timeout:15000});
    const fields=await f.evaluate(({x,y,r,landing,approach})=>{
      const {map,movementClear}=Scene.debug(),returned=Scene.dungeonReturn(r,landing);
      const navigable=at=>!map.solid[at[1]*map.w+at[0]]&&map.t[at[1]*map.w+at[0]]!==4&&
        !!map.cartography.navigator.route(at,approach,[])?.path;
      const roadTiles = [];
      for(let dy=-6;dy<=6;dy++)for(let dx=-7;dx<=7;dx++){
        const a=x+dx,b=y+dy,i=b*map.w+a;
        if ([2,3,6].includes(map.t[i]) && !map.solid[i] && map.seen[i] && !map.occ.has(i)) roadTiles.push([a,b]);
      }
      const bypass=roadTiles.length>0&&roadTiles.every(navigable);
      // The reshaped river passes three cells farther east at the Crystal Vaults.
      // Require the surveyed bank contact and the entire channel there.
      const shore={2:[5,-2],6:[7,-4]}[r];
      if(shore){
        const [dx,dy]=shore,edge=(y+dy)*map.w+x+dx;
        if(!WaterDepth.surfaceWater(map,edge)||WaterDepth.surfaceWater(map,edge-1))
          throw Error('Region '+r+' entrance is missing its water-side contact');
        if(r===6&&(!WaterDepth.surfaceWater(map,edge+1)||!WaterDepth.surfaceWater(map,edge+2)||
          WaterDepth.surfaceWater(map,edge+3)))throw Error('Crystal Vaults channel or opposite bank missing');
      }
      return {bypass,
        approach:movementClear(...approach,...landing)&&movementClear(...landing,x,y),
        safeReturn:navigable(returned)};
    },door);
    expect(fields,'region '+r+' public approach, sill and return').toEqual({bypass:true,approach:true,safeReturn:true});
    await assertPortalArt(f,'stairs',r,'down');
    // Wait for the transient location banner to leave the doorway.
    await f.waitForTimeout(4000);
    await screenshot(page,info,'exterior-region-'+r);
    if(!info.project.use.hasTouch){
      await page.setViewportSize({width:390,height:720});
      await screenshot(page,info,'exterior-narrow-region-'+r);
      await page.setViewportSize({width:1280,height:800});
    }
    await crossDoor(f,r,{fixture:true});
    const exit=await f.evaluate(()=>Scene.find(e=>e.kind==='dtravel'&&e.to===-1).id);
    await crossDoor(f,exit,{fixture:true});
    const surface=await f.evaluate(r=>{
      const saved=__bw.S.pos;
      return {at:Scene.pos(),saved,restored:Scene.safePosition(saved,r)};
    },r);
    expect(surface).toEqual({at:door.landing,saved:door.landing,restored:door.landing});
  }
  expect(errors).toEqual([]);
});

test('the White Hart telegraphs a charge from outside contact and the player can sidestep',async({page},info)=>{
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const boss=await frame.evaluate(()=>{
    __bw.DP.exit();__bw.DP.enter(7);__bw.DP.floor(3);
    const {map}=Scene.debug(),hart=map.ents.find(e=>e.deepBoss);
    for(const e of map.ents)if(e!==hart){e.agg=0;e.wander=0;}
    const directions=[[0,-1],[-1,0],[1,0],[0,1]];
    const choices=directions.flatMap(([dx,dy])=>[-1,1].map(side=>{
      const at=[hart.x+3*dx,hart.y+3*dy];
      const escape=[1,2].map(n=>[at[0]+side*n*dy,at[1]-side*n*dx]);
      const cells=[...[1,2,3].map(n=>[hart.x+n*dx,hart.y+n*dy]),...escape];
      return {at,escape,clear:cells.every(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x))};
    }));
    const spot=choices.find(choice=>choice.clear);
    Scene.hop(...spot.at);Scene.resume();
    return {id:hart.id,name:hart.name,escape:spot.escape,beyondContact:Scene.debug().interactionDistance(hart)===Infinity};
  });
  expect(boss.beyondContact).toBe(true);
  await dismiss(frame);
  await frame.locator(`.creature-plate[data-creature-id="${boss.id}"]`).click();
  const hp=await frame.evaluate(id=>{
    Scene.combatEngage(Scene.find(e=>e.id===id));
    return __bw.S.hp;
  },boss.id);
  await frame.waitForFunction(id=>{
    const combat=Scene.find(e=>e.id===id).combat;
    if(!(combat.windup>0)||!combat.aim)return false;
    // Pause this evidence frame so the screenshot cannot consume the dodge window.
    Scene.pause();
    return true;
  },boss.id);
  const target=frame.locator('#combat-target');
  await expect(target).toContainText(boss.name);
  await expect(target).not.toContainText(/lowers its antlers|step out|strike incoming/i);
  expect(await frame.evaluate(id=>Scene.find(e=>e.id===id).combat.round,boss.id)).toBe(0);
  await screenshot(page,info,'white-hart-charge-windup');
  const joystick=frame.locator('.movement-joystick');
  const destination=boss.escape.at(-1);
  const direction=await frame.evaluate(([x,y])=>{
    const [px,py]=Scene.pos();
    return [Math.sign(x-px),Math.sign(y-py)];
  },destination);
  const [sx,sy]=await frame.evaluate(([dx,dy])=>Scene.projectHeading(dx,dy),direction);
  const box=await joystick.boundingBox();
  expect(box,'the sidestep has a visible joystick').not.toBeNull();
  await expect(joystick).toHaveAttribute('aria-disabled','true');
  await joystick.evaluate(stick=>{
    // The screenshot freezes the charge and disables the stick. Let a real
    // press at the run radius resume time before the game's pointer handler.
    stick.addEventListener('pointerdown',event=>{
      if(event.isTrusted)Scene.resume();
    },{capture:true,once:true});
  });
  await page.mouse.move(box.x+box.width/2+sx*box.width*.42,box.y+box.height/2+sy*box.height*.42);
  await page.mouse.down();
  try{
    await frame.waitForFunction(({destination:[x,y],direction:[dx,dy]})=>{
      const {fx,fy}=Scene.debug().P;
      const stick=document.querySelector('.movement-joystick');
      if(stick.dataset.mode!=='run'||(dx&&(fx-x)*dx<0)||(dy&&(fy-y)*dy<0))return false;
      // Release between ticks so browser automation latency cannot add a step.
      Scene.pause();
      return true;
    },{destination,direction},{timeout:5000});
  }finally{
    await page.mouse.up();
    await frame.evaluate(()=>Scene.resume());
  }
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(destination);
  await frame.waitForFunction(id=>Scene.find(e=>e.id===id).combat.round>0,boss.id);
  expect(await frame.evaluate(()=>__bw.S.hp)).toBe(hp);
  expect(errors).toEqual([]);
});

test('spatial dungeon revisions expose physical cover and transparent water on every floor',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  for(let r=1;r<=8;r++){
    const count=await frame.evaluate(r=>Dungeons.get(r).floors.length,r);
    for(let f=0;f<count;f++){
      const result=await frame.evaluate(({r,f})=>{
        if(__bw.DG)__bw.DP.exit();__bw.DP.enter(r);if(f)__bw.DP.floor(f);
        const m=Scene.debug().map;
        for(const e of m.ents)if(['mon','guard','keeper'].includes(e.kind)){e.agg=0;e.wander=0;e.chase=0;e.alert=0;}
        const doors=m.ents.filter(e=>e.kind==='dgate'||e.kind==='dsecret');
        const closed=doors.every(e=>e.cells.every(([x,y])=>m.solid[y*m.w+x]===1&&m.opaque[y*m.w+x]===1));
        for(const e of doors)__bw.DP.open(e.id);
        const opened=doors.every(e=>e.cells.every(([x,y])=>m.solid[y*m.w+x]===0&&m.opaque[y*m.w+x]===0));
        // Barrels stop feet while leaving the sight line open. The Bilge note
        // on one barrel has its own occupied contact instead of a terrain solid.
        const authored=m.layout.authored,barrels=new Set();
        if(m.layout.diagonal){
          // The measured cover and fixtures are already in the terrain mask.
        }else if(authored){
          for(const [x,y,kind] of authored.props)if(kind==='barrels'&&!m.layout.entities.some(e=>e.kind==='dlore'&&e.x===x&&e.y===y))
            barrels.add(y*m.w+x);
        }else if(m.layout.expedition){
          for(const [x,y,kind] of m.layout.expedition.props)if(kind==='dock_3')barrels.add((y*4+2)*m.w+x*4+2);
        }
        const mismatches=[];
        m.dt.forEach((t,i)=>{
          const solid=Number([0,2,3].includes(t)||barrels.has(i)),opaque=Number(t===0);
          if(m.solid[i]!==solid||m.opaque[i]!==opaque)mismatches.push({x:i%m.w,y:Math.floor(i/m.w),terrain:t,
            expected:{solid,opaque},actual:{solid:m.solid[i],opaque:m.opaque[i]}});
        });
        const R=m.layout.rooms.filter(R=>R.id!=='A').sort((a,b)=>b.cells.length-a.cells.length)[0];
        const at=R.cells.map(i=>[i%m.w,Math.floor(i/m.w)]).filter(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x))
          .sort((a,b)=>Math.hypot(a[0]-R.cx,a[1]-R.cy)-Math.hypot(b[0]-R.cx,b[1]-R.cy))[0];
        Scene.hop(...at);
        return {r,f,closed,opened,mismatches,revision:__bw.S.dungeon.layout,cover:m.layout.cover.length};
      },{r,f});
      expect(result).toEqual({r,f,closed:true,opened:true,mismatches:[],revision:7,cover:expect.any(Number)});
      if(r!==7||f!==2)expect(result.cover).toBeGreaterThan(0);
      if(f===count-1){await frame.waitForFunction(()=>!Scene.debug().map.pending);await frame.waitForTimeout(600);await screenshot(page,info,'spatial-dungeon-'+r);}
    }
  }
  expect(errors).toEqual([]);
});

test('the Bilge sealed scroll contact stays separate from the descent',async({page})=>{
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  const note=await f.evaluate(()=>{
    const {map}=Scene.debug();
    __bw.DP.current().storyKeeper=true;
    for(const e of map.ents){
      if(['mon','keeper','guard'].includes(e.kind))Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
    }
    const scroll=map.ents.find(e=>e.kind==='dlore'&&!e.record&&!e.docket);
    if(map.ents.some(e=>e.kind==='ltable'))throw Error('Retired scroll must not compete with dungeon contacts');
    Scene.hop(scroll.x,scroll.y+1);
    return {id:scroll.id,...PilgrimageExpeditions.regionalReading(1,0)};
  });
  const contact=f.locator('#world-contact');
  await expect(contact).toContainText(note.title);
  await contact.click();
  await expect(f.getByRole('dialog',{name:'Story',exact:true})).toContainText(note.fullText);
  await expect.poll(()=>f.evaluate(id=>({floor:__bw.DG.f,read:!!__bw.DP.current().lore[id],unlocked:!!__bw.S.tabs[1]}),note.id))
    .toEqual({floor:0,read:true,unlocked:false});
});

test('dungeon strata keep opaque, aligned joins at native and fractional zoom, including archive masonry',async({page})=>{
  const fs=require('node:fs'),path=require('node:path');
  const renderer=fs.readFileSync(path.join(__dirname,'../../src/scene_dungeon_diagonal.js'),'utf8');
  await page.goto('/__health');
  const result=await page.evaluate(renderer=>{
    const mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
    const material=mk(960,320),brush=material.getContext('2d');
    const stripe=brush.createLinearGradient(0,0,0,material.height);
    stripe.addColorStop(0,'#937851');stripe.addColorStop(.8,'#665144');
    stripe.addColorStop(.83,'#b69778');stripe.addColorStop(1,'#463628');
    brush.fillStyle=stripe;brush.fillRect(0,0,material.width,material.height);
    const ashlar=mk(960,320),ashlarBrush=ashlar.getContext('2d');
    ashlarBrush.fillStyle='#b39778';ashlarBrush.fillRect(0,0,ashlar.width,ashlar.height);
    let stock=material;
    const paint=new Function('T','K','TALLY_METRE','mk','img',renderer+'\nreturn diagonalFace;')(
      16,3,13,mk,()=>({ok:true,im:stock}));
    const canvas=mk(320,260),g=canvas.getContext('2d',{willReadFrequently:true});
    let tested=0;
    const defects=[];
    for(const r of [4,6,7,8])for(const axis of [0,1])for(const zoom of [.7,1,1.37,2.2]){
      const m={r,f:0,layout:{height:5.8,theme:{alternate:'#49382e'}}};
      const natural=r!==8;
      stock=natural?material:ashlar;
      const width=axis?-16:16;
      const x=147.3,y=143.7;
      const render=heights=>{
        g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
        g.translate(x,y);g.scale(zoom,zoom);
        for(let i=0;i<2;i++){
          const ridge=r===6||r===7?{crown:i===0?.25:-.25,shelf:i===0?.5:.125,notch:i===0?.25:.125}:null;
          const face=paint(m,heights[i],axis,-1,6+(natural?i:0),false,natural,
            heights[i+1],false,natural?3:0,0,0,null,3,ridge);
          g.drawImage(face.canvas,width*i-face.x,8*i-face.y,face.width,face.height);
        }
        return g.getImageData(0,0,canvas.width,canvas.height).data;
      };
      const split=render(natural?[4.15,3.75,4.65]:[4.65,4.65,4.65]),level=render([4.65,4.65,4.65]);
      for(const z of natural?[3,6,10,16,23,30,36]:[13,16,19,23,29,33,38]){
        const row=Math.round(y+(8-z)*zoom),join=Math.floor(x+width*zoom);
        const inner=4*(row*canvas.width+join+(axis?-5:5));
        for(const dx of [-1,0,1]){
          const i=4*(row*canvas.width+join+dx);
          tested++;
          const reference=natural?level[i]:split[inner];
          if(split[i+3]<235||Math.abs(split[i]-reference)>12)
            defects.push({r,axis,zoom,z,alpha:split[i+3],sample:split[i],reference});
        }
      }
    }
    return {tested,defects};
  },renderer);
  expect(result.tested).toBe(672);
  expect(result.defects).toEqual([]);
});

test('dungeon drop fascias preserve nearer top planes at the Bucket Winch and equivalent corners',async({page})=>{
  test.setTimeout(120000);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  const audit=await f.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=224;
    const g=canvas.getContext('2d',{willReadFrequently:true}), errors=[];
    const orientations=[0,0];
    // The two axis-0 ledges with a nearer walking plane border the span and shore.
    const winchSpanCorners=[[63,56],[39,68]];
    const bucket=winchSpanCorners.map(()=>({hidden:0,exposed:0}));
    let faces=0, exposed=0, hidden=0;
    for(let r=1;r<=8;r++)for(let f=0;f<4;f++){
      const m=Dungeons.build(r,f);
      for(const [id,edge] of m.ledges){
        const [a,b]=edge.face,axis=id%2;
        const corner=r===7&&f===1&&axis===0?winchSpanCorners.findIndex(([x,y])=>x===a[0]&&y===a[1]):-1;
        faces++;
        for(const zoom of [.7,1,2.2]){
          const scale=32*zoom,zScale=1/Math.sqrt(1.5),origin=80;
          const project=(x,y,z=0)=>[
            origin+((x-a[0])-(y-a[1]))*scale,
            origin+((x-a[0])+(y-a[1]))*scale/2-z*scale*zScale
          ];
          g.clearRect(0,0,canvas.width,canvas.height);
          g.save();
          DungeonDiagonal.clipLedge(g,project,edge);
          g.fillStyle='#f45';g.fillRect(0,0,canvas.width,canvas.height);g.restore();
          const projected=edge.face.map(p=>project(...p));
          const ys=projected.map(p=>p[1]),xs=projected.map(p=>p[0]);
          const left=Math.floor(Math.min(...xs)),topRow=Math.floor(Math.min(...ys));
          const width=Math.ceil(Math.max(...xs))-left,height=Math.ceil(Math.max(...ys))-topRow;
          const {data}=g.getImageData(left,topRow,width,height);
          for(const s of [.2,.4,.6,.8])for(const depth of [.2,.4,.6,.8]){
            const fraction=-m.ledgeDepth*depth,px=a[0]+(b[0]-a[0])*s,py=a[1]+(b[1]-a[1])*s;
            const [sx,sy]=project(px,py,fraction).map(Math.floor);
            const u=(sx+.5-origin)/scale,v=(sy+.5-origin)/scale;
            const x=a[0]+v+u/2,y=a[1]+v-u/2;
            if(Math.min(Math.abs(x-Math.round(x)),Math.abs(y-Math.round(y)))<1.5/scale)continue;
            const tx=Math.floor(x),ty=Math.floor(y),j=ty*m.w+tx;
            const top=tx>=0&&ty>=0&&tx<m.w&&ty<m.h&&([1,4].includes(m.tiles[j])||m.glyphs[j]==='K');
            const alpha=data[((sy-topRow)*width+sx-left)*4+3];
            if(top){
              hidden++;orientations[axis]++;
              if(corner>=0)bucket[corner].hidden++;
            }else{
              exposed++;
              if(corner>=0)bucket[corner].exposed++;
            }
            if((top?alpha!==0:alpha<240)&&errors.length<16)errors.push({r,f,id,zoom,tx,ty,top,alpha});
          }
        }
      }
    }
    return {errors,orientations,bucket,faces,exposed,hidden};
  });
  expect(audit.errors).toEqual([]);
  expect(audit.faces).toBeGreaterThan(500);
  expect(audit.exposed).toBeGreaterThan(audit.hidden);
  expect(audit.orientations.every(n=>n>0)).toBe(true);
  for(const {hidden,exposed} of audit.bucket){
    expect(hidden).toBeGreaterThan(0);
    expect(exposed).toBeGreaterThan(0);
  }
});

test('an expedition restores its same-floor position, earned progress and live loot',async({page})=>{
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const seed=await frame.evaluate(()=>{
    __bw.DP.floor(1);const m=Scene.debug().map,p=__bw.DP.current();
    m.discovered.fill(1);p.claimed.vault=true;p.seals[0]=true;p.keeper=p.storyKeeper=true;p.gates['r1f1-gate']=true;p.lore['r1f1-lore']=true;
    __bw.S.gold=123;__bw.S.bank.gold=345;__bw.save();
    const raw=JSON.parse(localStorage.getItem('brasswake.acct.v10')),world=raw.worlds[raw.world],slot=world.slots[world.cur],layout=Dungeons.build(1,1);
    const point=layout.rooms.find(r=>r.id==='bonded-quay').cells
      .map(i=>[i%layout.w,Math.floor(i/layout.w)]).find(point=>DungeonProgress.validPosition(layout,point,p));
    const enemy=layout.entities.find(e=>e.kind==='dmon'&&!e.tutorial);
    slot.dungeon={...slot.dungeon,x:point[0],y:point[1]};
    slot.dungeons[2]={v:1,layout:Dungeons.revision(2),day:slot.dungeons[1].day,seen:{0:'b1:_B'},gates:{},lore:{},kills:{},seals:{},claimed:{}};
    slot.dungeons[1].kills[enemy.id]=Date.now();
    slot.dungeons[1].bodies={[enemy.id]:{x:enemy.x,y:enemy.y,floor:1,until:Date.now()+120000,loot:{gold:19},empty:false}};
    return {raw,enemy:enemy.id,at:point,bodyAt:[enemy.x,enemy.y],size:layout.w*layout.h};
  });
  const intended = seed.raw.worlds[seed.raw.world].slots[seed.raw.worlds[seed.raw.world].cur].dungeon;
  expect(intended).toMatchObject({r:1,f:1,x:seed.at[0],y:seed.at[1]});
  await page.addInitScript(raw=>localStorage.setItem('brasswake.acct.v10',JSON.stringify(raw)),seed.raw);
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  expect(await page.evaluate(()=>{
    const {A}=__bw;
    return A.worlds[A.world].slots[A.worlds[A.world].cur].dungeon;
  }),'The roster loaded the seeded dungeon save').toEqual(intended);
  const actor = seed.raw.worlds[seed.raw.world].slots[seed.raw.worlds[seed.raw.world].cur];
  const roster = registeredPage(page, 'start.world');
  await registeredAction(roster, 'session.play', actor.uid).click();
  await expect(roster).toHaveCount(0, {timeout:45000});
  await expect.poll(()=>page.evaluate(()=>{
    const {S,DG}=__bw;
    return { active:DG?.f ?? null, saved:S.dungeon ?? null, actor:S.uid };
  }),{timeout:15000}).toMatchObject({active:1,saved:intended,actor:actor.uid});
  const restored=await page.evaluate(id=>{
    const p=__bw.DP.current(),body=Scene.find(e=>e.id===id&&e.kind==='corpse');
    return {layout:__bw.S.dungeon.layout,f:__bw.DG.f,at:Scene.pos(),gold:__bw.S.gold,bank:__bw.S.bank.gold,
      gate:p.gates['r1f1-gate'],note:p.lore['r1f1-lore'],seal:p.seals[0],claimed:p.claimed.vault,keeper:p.storyKeeper,
      other:__bw.DP.progress(2).seen[0],seen:Scene.debug().map.discovered.reduce((n,v)=>n+v,0),body:body&&{at:[body.x,body.y],gold:body.loot.gold}};
  },seed.enemy);
  expect(restored).toEqual({layout:7,f:1,at:seed.at,gold:123,bank:345,gate:true,note:true,seal:true,claimed:true,keeper:true,
    other:'b1:_B',seen:seed.size,body:{at:seed.bodyAt,gold:19}});
});
test('the same dungeon life preserves useful HP through reload and a partial corpse claim',async({page},info)=>{
  // Reserve one 45 s window per scene load (initial and two restores)
  // plus combat and both loot claims. Each load keeps its own deadline.
  test.setTimeout(180000);
  const errors=observeErrors(page),settleRequests=waitForWorldRequests(page);
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  let f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const id=await f.evaluate(()=>{
    __bw.S.sk={swords:8};
    const weapon=__bw.makeItem('common',1,'weapon','swords',{source:'starter'});
    __bw.S.inv.push(weapon);__bw.S.eq.weapon=weapon.id;
    const m=Scene.debug().map;
    for(const creature of m.ents){creature.agg=0;creature.wander=0;}
    for(const e of m.ents.filter(e=>e.kind==='mon'&&e.species==='d11')){
      const at=[[e.x+1,e.y],[e.x-1,e.y],[e.x,e.y+1],[e.x,e.y-1]]
        .find(([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x));
      if(!at)continue;
      Scene.hop(...at);__bw.DP.fight(e);__bw.save();return e.id;
    }
    throw Error('No reachable Circle I scavenger');
  });
  let promptCaptured=false;
  const commit=async(continuing=false)=>{
    await dismiss(f);
    const attack=f.locator('#combat-bar [data-id="basic.swords"]');
    if(continuing){
      if(!await waitForRequiredBasic(f,attack,{allowVictory:true}))return false;
    }else await openRequiredBasic(f,attack);
    await expect(f.locator('[data-menu-page="combat"] textarea')).toBeVisible();
    await dismiss(f);
    await f.locator('[data-menu-page="combat"] textarea').fill(await f.evaluate(()=>__bw.F.task.sql));
    if(!promptCaptured){
      await screenshot(page,info,'dungeon-sql-prompt');
      promptCaptured=true;
    }
    await f.evaluate(()=>{window.trainingRandom=Math.random;Math.random=()=>.01;});
    try{await f.locator('[data-menu-page="combat"] [data-menu-action="combat.submit"]').click();}
    finally{await f.evaluate(()=>Math.random=window.trainingRandom);}
    return true;
  };
  await commit();
  const wounded=await f.evaluate(id=>{
    const life=__bw.S.combatLives['d:'+id];
    return {used:life.used,skill:__bw.S.sk.swords,xp:__bw.S.progression.xp,maximum:__bw.F.foe.max,dead:!!__bw.F.over};
  },id);
  expect(wounded.dead).toBe(false);expect(wounded.used).toBeGreaterThan(0);expect(wounded.used).toBeLessThan(wounded.maximum);
  expect(wounded.skill).toBe(8);
  expect(wounded.xp).toBe(0);
  await screenshot(page,info,'dungeon-useful-hit');
  const reopen=async()=>{
    const saved=await f.evaluate(()=>{
      // The checkpoint has been proved. Stop the scene between documents so
      // draining existing FX cannot start another attack or advance the trial.
      Scene.pause();
      const account=JSON.parse(localStorage.getItem('brasswake.acct.v10')), world=account.worlds[account.world];
      return world.slots[world.cur].dungeon;
    });
    expect(saved).toMatchObject({r:1,f:0});
    await settleRequests();
    await page.goto('/index.html?visual_test=1');f=page.mainFrame();
    await expect(f.locator('#artload')).toBeHidden({timeout:45000});
    await f.locator('[data-menu-page="start.world"] [data-menu-action="session.play"]').first().click();
    // The saved floor rebuilds its neighbors on both reloads. Isolate them
    // again as soon as the dungeon is mounted, before resuming this trial.
    await f.waitForFunction(()=>{
      if(!window.__bw?.DG||!Scene.inDungeonMap())return false;
      for(const creature of Scene.ents()){creature.agg=0;creature.wander=0;}
      return true;
    },null,{polling:100,timeout:45000});
    expect(await f.evaluate(id=>Scene.ents()
      .filter(e=>e.kind==='mon'&&e.id!==id&&!e.dead&&(e.agg||e.engaged))
      .map(e=>e.id),id),'Neighbors must stay out of the restored trial').toEqual([]);
  };
  await reopen();
  expect(await f.evaluate(id=>{
    const life=__bw.S.combatLives['d:'+id];
    return {used:life.used,skill:__bw.S.sk.swords,xp:__bw.S.progression.xp};
  },id)).toEqual({used:wounded.used,skill:wounded.skill,xp:wounded.xp});
  const finishRolls=await f.evaluateHandle(id=>{
    const encounter=Scene.find(e=>e.id===id);
    if(!encounter||!__bw.Combat.selectTarget(encounter))throw Error('The wounded dungeon life is not available');
    const host=__bw.HOST,{combatTick,combatHit}=host;
    let responses=0;
    const withRoll=(roll,fn,args)=>{
      const original=Math.random;Math.random=roll;
      try{return fn(...args);}
      finally{Math.random=original;}
    };
    // Use the same damage and loot roll for graded and repeated strikes.
    host.combatTick=(...args)=>withRoll(()=>.01,combatTick,args);
    // Keep real incoming attacks and damage, with a fixed hit rate for the wound fixture.
    host.combatHit=(...args)=>{
      if(args[0]?.id!==id)return combatHit(...args);
      const hit=responses++%3===0;
      let rolls=0;
      return withRoll(()=>rolls++===0&&!hit ? .99 : .01,combatHit,args);
    };
    return ()=>Object.assign(host,{combatTick,combatHit});
  },id);
  try{
    for(let attempts=0;attempts<10;attempts++){
      if(!await commit(attempts>0))break;
      if(await f.evaluate(()=>!!__bw.LB?.victory))break;
    }
  }finally{
    await finishRolls.evaluate(restore=>restore());
    await finishRolls.dispose();
  }
  const victory=await f.evaluate(id=>({skill:__bw.S.sk.swords,xp:__bw.S.progression.xp,used:__bw.S.combatLives['d:'+id].used,body:__bw.LB?.e.id}),id);
  expect(victory).toMatchObject({skill:8,used:wounded.maximum,body:id});
  expect(victory.xp).toBeGreaterThan(wounded.xp);
  await expect(f.locator('[data-menu-page="loot"]')).toBeVisible();await dismiss(f);
  const cash=f.locator('[data-menu-page="loot"]').getByRole('button',{name:/^Gold(?: ·|$)/});
  await expect(cash).toBeVisible();
  const initialGold=await f.evaluate(()=>__bw.S.gold);
  await cash.click();
  await expect(cash).toHaveAttribute('aria-pressed','true');
  expect(await f.evaluate(()=>__bw.S.gold)).toBe(initialGold);
  await cash.click();
  const balance=await f.evaluate(()=>__bw.S.gold);
  expect(await f.evaluate(id=>__bw.DP.current().bodies[id].loot.gold,id)).toBe(0);
  await reopen();
  await f.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:15000});
  const {name,items:rest}=await f.evaluate(id=>{
    const body=Scene.find(e=>e.id===id&&e.kind==='corpse');
    if(!body)throw Error('The partially claimed corpse did not survive the reload');
    return {name:body.name,items:body.loot.items.map(it=>it.id)};
  },id);
  expect(rest).toHaveLength(1);
  const contact=f.locator('#world-contact');
  await expect(contact).toHaveAccessibleName(name);
  if(info.project.use.hasTouch)await contact.tap();
  else await contact.click();
  await expect.poll(()=>f.evaluate(()=>__bw.LB?.e.id)).toBe(id);
  await collectSatchel(f.locator('[data-menu-page="loot"]'));
  expect(await f.evaluate(item=>({balance:__bw.S.gold,owned:__bw.S.inv.filter(it=>it.id===item).length,skill:__bw.S.sk.swords,xp:__bw.S.progression.xp}),rest[0]))
    .toEqual({balance,owned:1,skill:victory.skill,xp:victory.xp});
  expect(errors).toEqual([]);
});
test('an old save leaves the new roster empty and remains untouched',async({page})=>{
  const legacy=structuredClone(require('../fixtures/progression-reset/legacy-v6.json'));
  legacy.slots[legacy.main].bank.gold=321;
  await page.addInitScript(save=>localStorage.setItem('brasswake.acct.v6',JSON.stringify(save)),legacy);
  await page.goto('/index.html?visual_test=1');
  const title=page.locator('[data-menu-page="start.world"]');
  await expect(title.locator('[data-menu-action="session.play"]')).toHaveCount(0);
  await expect(title.locator('[data-menu-action="session.new"]').first()).toBeEnabled();
  await title.getByRole('button',{name:'Your saves',exact:true}).click();
  await page.locator('[data-menu-page="settings.saves"]').getByRole('button',{name:'Save now',exact:true}).click();
  const copies=await page.evaluate(()=>({
    current:JSON.parse(localStorage.getItem('brasswake.acct.v10')),
    legacy:JSON.parse(localStorage.getItem('brasswake.acct.v6')),
  }));
  expect(copies.legacy).toEqual(legacy);
  expect(copies.current).toMatchObject({v:10,era:1,world:0});
  for(const world of copies.current.worlds){
    expect(world).toMatchObject({cur:-1,main:-1,slots:[null,null,null,null,null],homes:[],cmds:{},paid:{}});
  }
});

test('five fully mapped characters compact local and cloud saves and reload an inactive slot',async({page},info)=>{
  test.setTimeout(120000);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));
  const saved=await f.evaluate(()=>{
    const maps={};
    for(let r=1;r<=8;r++){
      const p=maps[r]={v:1,layout:Dungeons.revision(r),day:'capacity-test',seen:{},gates:{},lore:{},kills:{},seals:{},claimed:{}};
      for(let floor=0;floor<Dungeons.get(r).floors.length;floor++)p.seen[floor]=Array.from({length:Dungeons.build(r,floor).tiles.length},(_,i)=>i);
    }
    const legacy=JSON.stringify(maps);
    for(let i=0;i<5;i++){
      const s=structuredClone(__bw.S);
      s.name='Map keeper '+i;
      s.uid='map-keeper-'+i;
      s.dungeons=JSON.parse(legacy);
      // Preserve the five full maps while creating independent progress records.
      delete s.pilgrimage;
      PilgrimageState.initialize(s,__bw.A.world,{
        campaign:PilgrimageCampaign,competition:PilgrimageCompetition,expeditions:PilgrimageExpeditions
      },true);
      __bw.A.slots[i]=s;
    }
    __bw.S.dungeons=maps;__bw.save();
    const inspect=()=>{
      const raw=localStorage.getItem('brasswake.acct.v10'),a=JSON.parse(raw),world=a.worlds[a.world];
      if(!PilgrimageState.compatible(a))throw Error('Map fixture has conflicting character owners');
      return {bytes:raw.length*2,revision:a.rev,current:__bw.A.rev,slots:world.slots.filter(Boolean).length,
        compact:world.slots.every(s=>Object.values(s.dungeons).every(p=>Object.values(p.seen).every(v=>typeof v==='string')))};
    };
    const active=inspect();
    for(const s of __bw.A.slots)s.dungeons=JSON.parse(legacy);
    __bw.A.cur=-1;__bw.save();
    return [active,inspect()];
  });
  for(const state of saved){expect(state.revision).toBe(state.current);expect(state.slots).toBe(5);expect(state.compact).toBe(true);expect(state.bytes).toBeLessThan(1048576);}
  await page.addInitScript(()=>{
    let checkpoint=null;
    const db={doc:key=>key.endsWith('/acct-progression-v1')?{
      get:async()=>checkpoint?{exists:true,data:()=>checkpoint}:{exists:false},
      set:async data=>{checkpoint=data;window.__capacityCloudWrite=data.json;}
    }:{set:async()=>{},get:async()=>({exists:false})}};
    window.claude={use:async kind=>kind==='db'?db:{id:async()=>'capacity-fixture'}};
  });
  await page.waitForLoadState('networkidle');
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.waitForFunction(()=>!!window.__capacityCloudWrite);
  const cloud=await page.evaluate(()=>{
    const raw=localStorage.getItem('brasswake.acct.v10'),a=JSON.parse(raw),world=a.worlds[a.world];
    const upload=window.__capacityCloudWrite,remote=JSON.parse(upload),remoteWorld=remote.worlds[remote.world];
    return {bytes:raw.length*2,cloudBytes:upload.length*2,rev:a.rev,cloudRev:remote.rev,cur:world.cur,
      sameMaps:JSON.stringify(remoteWorld.slots.map(slot=>slot.dungeons))===JSON.stringify(world.slots.map(slot=>slot.dungeons)),
      compact:world.slots.every(s=>Object.values(s.dungeons).every(p=>Object.values(p.seen).every(v=>typeof v==='string')))};
  });
  expect(cloud.rev).toBeGreaterThanOrEqual(saved[1].revision);
  expect(cloud.cloudRev).toBeGreaterThanOrEqual(saved[1].revision);
  expect(cloud).toMatchObject({cur:-1,compact:true,sameMaps:true});
  expect(cloud.bytes).toBeLessThan(1048576);expect(cloud.cloudBytes).toBeLessThan(1048576);
  await screenshot(page,info,'five-mapped-characters');
  await page.locator('[data-menu-page="start.world"] [data-menu-action="session.play"]').nth(4).click();
  await require('./intro-helper').waitForSavedCharacter(page);
  expect(await page.evaluate(()=>[__bw.S.name,__bw.S.uid,__bw.S.pilgrimage.uid]))
    .toEqual(['Map keeper 4','map-keeper-4','map-keeper-4']);
  expect(await page.evaluate(()=>{
    const size=Dungeons.build(8,3).tiles.length;
    return DungeonProgress.unpackSeen(__bw.S.dungeons[8].seen[3],size).reduce((sum,v)=>sum+v,0)===size;
  })).toBe(true);
});

test('a dungeon death survives reload before Wake up and its belongings survive a second dungeon reload',async({page},info)=>{
  test.setTimeout(120000);const stats={steps:0,fights:0,queries:0};
  await page.goto('/__visual?scene=tallyport');await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  let f=page.frames().find(f=>f.url().includes('visual_test=1'));
  await f.evaluate(()=>{window.__bwFast=true;__bw.S.gold=77;__bw.S.sk={magery:0};__bw.S.hp=1;const e=Scene.find(e=>e.kind==='stairs'&&e.r===1);Scene.warp(e.x+1,e.y);});
  await crossDoor(f,1,{fixture:true});
  let setup;
  try{
    setup=await f.evaluate(()=>{
      const {map}=Scene.debug();
      const approach=e=>[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy])
        .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
      const e=Scene.find(e=>e.kind==='mon'&&e.species==='d11'&&approach(e));
      if(!e)throw Error('No hostile Bilge Scavenger with a clear attack lane');
      for(const actor of map.ents){
        actor.wander=0;
        if(actor!==e)actor.agg=0;
      }
      const hook={swing:Scene.FX.swing,random:Math.random,attempts:[]};window.__dungeonDeathStrike=hook;
      Scene.FX.swing=function(from,to,...rest){
        const result=hook.swing.call(this,from,to,...rest);
        if(from===e&&to==='me'){
          const attempt={id:e.id,clock:Scene.tacticalTime(),beforeHp:__bw.S.hp,beforeKick:!!__bw.F?.kick,rolls:[]};
          hook.attempts.push(attempt);const random=Math.random;
          // Pin only this naturally scheduled strike's accuracy/parry/damage
          // rolls. The real enemy damage and defeat transactions still run.
          Math.random=()=>{const roll=attempt.rolls.length===0?.01:.99;attempt.rolls.push(roll);return roll;};
          queueMicrotask(()=>{Math.random=random;attempt.afterHp=__bw.S.hp;attempt.afterKick=!!__bw.F?.kick;});
        }
        return result;
      };
      Scene.hop(...approach(e));return {id:e.id,x:e.x,y:e.y,back:__bw.DG.back};
    });
    await f.waitForTimeout(450);await dismiss(f);
    if(!await f.locator('#fight').isVisible())await canvasClick(f,setup.x,setup.y);
    // Enemy attacks advance in live world time; death no longer requires a
    // submitted player action to trigger the opponent's response round.
    await f.waitForFunction(()=>__bw.F?.kick===true,null,{polling:100,timeout:15000});
    expect(await f.evaluate(()=>__bw.F.ent.id)).toBe(setup.id);
    const attempts=await f.evaluate(()=>window.__dungeonDeathStrike.attempts);
    expect(attempts.length).toBeGreaterThan(0);
    const fatal=attempts.find(a=>a.id===setup.id&&a.beforeHp>0&&!a.beforeKick&&a.afterHp===0&&a.afterKick);
    expect(fatal,'the selected enemy really struck before the death transaction').toBeTruthy();
    expect(fatal.rolls[0]).toBe(.01);expect(fatal.rolls.slice(1).every(roll=>roll===.99)).toBe(true);
    await info.attach('enemy-caused-death',{body:JSON.stringify(attempts,null,2),contentType:'application/json'});
  }finally{
    const restored=await f.evaluate(()=>{
      const hook=window.__dungeonDeathStrike;if(!hook)return false;
      Math.random=hook.random;Scene.FX.swing=hook.swing;
      const restored=Math.random===hook.random&&Scene.FX.swing===hook.swing;delete window.__dungeonDeathStrike;return restored;
    });
    expect(restored,'the death fixture restores both temporary hooks').toBe(true);
  }
  await expect(f.locator('[data-menu-page="combat.details"] [data-menu-action="combat.finish"]')).toContainText('Wake up');
  const dropped=await f.evaluate(()=>({pending:!!__bw.S.deathPending,dungeon:__bw.S.dungeon,gold:__bw.S.gold,body:[__bw.S.remains.x,__bw.S.remains.y]}));
  expect(dropped).toEqual({pending:true,dungeon:null,gold:0,body:setup.back});
  await screenshot(page,info,'dungeon-death-before-reload');
  async function reload(){
    await page.waitForLoadState('networkidle');
    await page.goto('/index.html?visual_test=1');
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    await page.locator('[data-menu-page="start.world"] [data-menu-action="session.play"]').first().click();
    f=page.mainFrame();
    await f.waitForFunction(()=>!!Scene.debug().map&&!Scene.debug().map.pending,null,{polling:100,timeout:45000});
  }
  await reload();expect(await f.evaluate(()=>Scene.inDungeon())).toBe(false);expect(await f.evaluate(()=>__bw.S.hp)).toBeGreaterThan(0);
  await f.evaluate(back=>{window.__bwFast=true;Scene.warp(...back);},setup.back);
  await crossDoor(f,1,{fixture:true});
  await f.evaluate(()=>__bw.save());await reload();
  expect(await f.evaluate(()=>Scene.inDungeon())).toBe(true);
  const up=await f.evaluate(()=>Scene.find(e=>e.kind==='dtravel'&&e.to===-1).id);
  await crossDoor(f,up,stats);
  expect(await f.evaluate(()=>!!Scene.find(e=>e.mine))).toBe(true);
  await f.locator('#world-contact').click();await dismiss(f);await f.locator('[data-menu-page="loot"]').getByRole('button',{name:'Take all',exact:true}).click();
  expect(await f.evaluate(()=>__bw.S.gold)).toBe(77);expect(await f.evaluate(()=>__bw.S.remains)).toBeNull();
});

for(let r=1;r<=8;r++){
  const expedition=process.env.BW_DUNGEON_EXPEDITIONS==='1';
  test('dungeon '+(expedition?'expedition ':'components ')+r+': rendered routes, controls, combat, loot and persistence',async({page},info)=>{
    // Component runs can meet additional live enemies between objectives.
    // Reserve time for those fights separately from the bounded re-entry clicks.
    test.setTimeout(expedition?2700000:300000);
    const errors=observeErrors(page),stats={r,expedition,fixture:!expedition,coverage:expedition?'complete expedition with actual canvas walking':'all-floor UI components with prepared positions',steps:0,queries:0,fights:0,pathRecoveries:0,floors:[]},start=Date.now();
    const markStage=stage=>{
      console.log('Dungeon '+r+' '+stage+' at '+(Date.now()-start)+' ms');
    };
    // This verifies one day's vault. Keep its advancing calendar away from
    // midnight; daily rollover itself is covered by dungeon-progress.test.js.
    await page.addInitScript(offset => {
      const NativeDate=Date;
      globalThis.Date=new Proxy(NativeDate,{
        apply:()=>new NativeDate(NativeDate.now()+offset).toString(),
        construct:(target,args,newTarget)=>Reflect.construct(target,args.length?args:[NativeDate.now()+offset],newTarget),
        get:(target,key)=>key==='now'?()=>NativeDate.now()+offset:Reflect.get(target,key),
      });
    },Date.parse('2026-11-23T12:00:00Z')-Date.now());
    await page.goto('/__visual?scene=tallyport');
    await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
    let f=page.frames().find(f=>f.url().includes('visual_test=1'));
    // Expedition mode uses real UI movement after this initial surface setup.
    // The default component mode explicitly prepares positions in walk(),
    // while controls, SQL, travel, rewards and reload remain real UI actions.
    await f.evaluate(({r,expedition})=>{
      const archiveArcher=expedition&&r===8;
      const s=__bw.S;
      // A prepared veteran has level 70 unlocked and 14 tomes used before the
      // later level-up awards overlap the combined skill entitlement.
      Object.assign(s.progression,{
        xp:CharacterLevels.table[68].totalXp,unlockedCap:70,combinedTomes:14,
      });
      s.sk=archiveArcher
        ?{magery:100,archery:100,tactics:100,meditation:100,resisting:100,parrying:100,lockpicking:100}
        :{magery:100,healing:100,eval:100,meditation:100,resisting:100,inscription:100,lockpicking:100};
      s.attr=archiveArcher?{str:100,dex:85,int:40}:{str:100,dex:25,int:100};
      s.mana=s.attr.int;s.stamina=s.attr.dex;s.pages={['s'+r]:1};s.tonics=50;s.hp=75;

      const archiveEnchantments={weapon:'power',shield:'vitality',armor:'vitality',
        head:'vitality',hands:'focus',feet:'focus',cloak:'focus'};
      let enchantGold=10000,enchantMats={1:80,3:80,4:80,6:100,sigil:80};
      for(const slot of ['weapon','shield','armor','head','hands','feet','cloak']){
        const discipline=archiveArcher?'archery':'magery';
        let item=__bw.makeItem('legendary',r,slot,slot==='weapon'?discipline:undefined);
        if(archiveArcher){
          const effect=archiveEnchantments[slot];
          // Circle VI benches can prepare this gear before the Archive keeper.
          for(let level=0;level<4;level++){
            const current=item.equipment?.enchantment;
            if(current?.id===effect&&current.level>=4)break;
            const result=EquipmentRules.applyEnchantment(item,effect,{circle:6,gold:enchantGold,mats:enchantMats});
            if(!result.ok)throw Error('Cannot prepare '+slot+' enchantment: '+result.quote.reason);
            item=result.item;enchantGold=result.gold;enchantMats=result.mats;
          }
          if(item.equipment?.enchantment?.level<4)throw Error('Endgame gear missing enhancement');
        }
        if(AdvancementRewards.equipLevel(item,EquipmentRules.materialOf(item))>69){
          throw Error('Prepared expedition gear is not level-eligible for '+slot);
        }
        item.bless=1;
        s.inv.push(item);s.eq[slot]=item.id;
      }
      if(archiveArcher)s.hp=__bw.maxHp();
      __bw.S.er.a.audit={type:'hunt',tpl:'b'+r+'01',have:0,n:2,from:'Test hunt',x:'creature'};
      __bw.S.seen.fight=__bw.S.seen.fprompt=__bw.S.seen.loot=1;
      __bw.Combat.setSupply('draught');
      if(expedition){
        // Use learned support spells and a practiced shield for sustained combat.
        s.sk.healing=0;s.sk.parrying=100;
        const offense=archiveArcher?['archery.bodkin','archery.knee-shot']:['magery.fireball','magery.force-wave'];
        for(const [slot,id] of ['magery.healing','magery.ward',...offense].entries()){
          Techniques.learn(__bw.S,id);
          if(!__bw.Combat.equip(id,slot).ok)throw Error('Missing expedition action '+id);
        }
      }
      const prepared=CharacterLevels.view(s);
      if(!prepared.ok||prepared.level!==69||prepared.skill.spent!==prepared.skill.entitlement||prepared.stat.spent!==225){
        throw Error('Expedition fixture violates character development rules');
      }
      window.__bwFast=true;
      const stairs=Scene.find(e=>e.kind==='stairs'&&e.r===r);Scene.warp(stairs.x+1,stairs.y);
      if(!__bw.save())throw Error('Could not save the prepared expedition');
    },{r,expedition});
    await f.waitForTimeout(250);
    await crossDoor(f,r,stats,async()=>{
      await assertPortalArt(f,'stairs',r,'down');
      await capturePortal(f,page,info,'dungeon-'+r+'-surface-stairs');
      if(r===3&&stats.fixture){
        await f.evaluate(()=>{__bw.S.hp=__bw.maxHp()-40;});
        await f.locator('#combat-bar [data-id=supply]').click();
        await expect(f.locator('#combat-result')).toContainText('Restored');
      }
    });
    await f.waitForFunction(()=>Scene.debug().map.dungeonFloor);
    markStage('entered from the surface');
    if(r===3&&stats.fixture){
      await expect(f.locator('#combat-result')).toBeHidden();
      expect(await f.evaluate(()=>__bw.F)).toBeNull();
    }
    const count=await f.evaluate(r=>Dungeons.get(r).floors.length,r);
    await assertTexture(f);
    const practiceIds=[],salvageDeadlines=[];
    for(let floor=0;floor<count;floor++){
      expect(await f.evaluate(()=>__bw.DG.f)).toBe(floor);
      const entities=await f.evaluate(()=>Scene.debug().map.ents.map(e=>({id:e.id,kind:e.kind,name:e.name,repeatable:e.repeatable,record:e.record,docket:e.docket,lieutenant:!!e.lieutenant,storyKeeper:!!e.storyKeeper,deepBoss:!!e.deepBoss})));
      const up=await f.evaluate(()=>Scene.find(e=>e.kind==='dtravel'&&e.to<__bw.DG.f).id);
      await assertPortalArt(f,up,r,'up');
      if(floor===0)await capturePortal(f,page,info,'dungeon-'+r+'-entrance');
      else await capturePortal(f,page,info,'dungeon-'+r+'-floor-'+(floor+1)+'-arrival');
      if(stats.fixture&&floor===0){const gate=entities.find(e=>e.kind==='dgate');await walk(f,gate.id,stats);await screenshot(page,info,'dungeon-'+r+'-barrier');}
      for(const kind of ['dlever','dsecret']){
        const e=entities.find(e=>e.kind===kind);await interact(f,e.id,stats);
        await f.locator('[data-menu-page="dungeon.interaction"] [data-menu-action="dungeon.open"]').click();
        expect(await f.evaluate(id=>!!__bw.DP.current().gates[id],kind==='dlever'?await f.evaluate(id=>Scene.find(e=>e.id===id).target,e.id):e.id)).toBe(true);
      }
      const lore=entities.find(e=>e.kind==='dlore'&&!e.record&&!e.docket);
      const reading=f.getByRole('dialog',{name:'Story',exact:true});
      const readFloor=async opened=>{
        await interact(f,lore.id,stats);
        const page=await f.evaluate(opened=>PilgrimageExpeditions.regionalReading(__bw.DG.r,__bw.DG.f,{vaultOpened:opened}),opened);
        if(page){
          await expect(reading).toContainText(page.title);
          await expect(reading.locator('.tt-story')).toHaveText(page.fullText);
          practiceIds.push(lore.id);
        }else{
          expect(floor).toBe(3);
          await expect(reading).toContainText('Open the vault chest to read this note.');
        }
        expect(await f.evaluate(id=>!!__bw.DP.current().lore[id],lore.id)).toBe(!!page);
        await reading.getByRole('button',{name:'Leave',exact:true}).click();
        await expect(reading).toBeHidden();
      };
      await readFloor(false);
      const record=entities.find(e=>e.record);
      if(record) {
        await interact(f,record.id,stats);
        const station=await f.evaluate(region=>{
          const {title,visible,outcome,task}=Dungeons.recordFor(region);
          return {title,visible,outcome,sql:task.sql,ask:task.ask,
            gold:__bw.S.gold,queries:__bw.S.stats.q};
        },record.record);
        const form=f.locator('[data-menu-page="dungeon.record"]');
        const prompt=form.locator('.combat-query-instructions > p');
        await expect(form.getByRole('heading',{name:station.title})).toBeVisible();
        await expect(prompt).toBeVisible();
        await expect(prompt).toContainText(station.visible);
        await expect(prompt).toContainText(station.ask);
        await form.getByRole('textbox',{name:'SQL query'}).fill(station.sql);
        await form.getByRole('button',{name:'Run query',exact:true}).click();
        await expect(form.getByText('SQL complete',{exact:true})).toBeVisible();
        await expect(form).toContainText(station.outcome);
        await form.getByRole('button',{name:'Close',exact:true}).click();
        expect(await f.evaluate(id=>({gold:__bw.S.gold,queries:__bw.S.stats.q,
          lore:__bw.DP.current().lore[id]}),record.id)).toEqual({gold:station.gold,queries:station.queries,lore:true});
        practiceIds.push(record.id);
      }
      const cache=entities.find(e=>e.kind==='dcache'&&e.id===`r${r}f${floor}-cache`);
      const reward=registeredPage(f,'dungeon.reward');
      const supplies=()=>f.evaluate(r=>({gold:__bw.S.gold,mats:__bw.S.mats[r]||0,now:Date.now()}),r);
      let before;
      await interact(f,cache.id,stats,false,async()=>{before=await supplies();});
      if(cache.repeatable){
        await expect(reward.getByRole('heading',{name:cache.name,exact:true})).toBeVisible();
        await expect(reward).toContainText('Restocks in 30 min.');
        const after=await supplies();
        expect(after.mats-before.mats).toBe(1);
        expect(after.gold-before.gold).toBeGreaterThanOrEqual(r+5*(floor+1));
        await expect(reward.locator('.menu-ui-detail-amount')).toHaveText(`+${after.gold-before.gold} gold`);
        const state=await f.evaluate(key=>__bw.DP.current().caches[key],cache.repeatable);
        expect(state.restock).toBeGreaterThanOrEqual(before.now+30*60*1000);
        expect(state.restock).toBeLessThanOrEqual(after.now+30*60*1000);
        salvageDeadlines.push([cache.repeatable,state.restock]);
      }else{
        const lock=registeredPage(f,'loot.lock').getByRole('button',{name:/^Pick and disarm/});
        const lockWork=f.locator('#enc:visible');
        await expect(lock).toBeVisible();
        for(let attempt=0;attempt<10&&await lock.isVisible();attempt++){
          await lock.click();
          await lockWork.locator('#sql').fill(await f.evaluate(()=>__bw.Q.task.sql));
          await lockWork.locator('#kb [data-fn=run]').click();stats.queries++;
          await lockWork.locator('.q-foot [data-a=qleave]').click();
          if(!await lock.isVisible()&&!await reward.isVisible())await interact(f,cache.id,stats,false,async()=>{before=await supplies();});
        }
        await expect(reward.getByRole('heading',{name:'A hidden cache',exact:true})).toBeVisible();
        expect((await supplies()).mats-before.mats).toBe(2);
        expect(await f.evaluate(id=>__bw.DP.current().claimed[id],cache.id)).toBe(true);
      }
      await reward.getByRole('button',{name:'Close',exact:true}).click();
      if(floor===0){
        await f.locator('#minimap').click();
        const map=f.locator('[data-menu-page="dungeon.map"]');
        await expect(map.getByRole('img',{name:'Explored passages on this dungeon floor'})).toBeVisible();
        await expect(f.locator('#coach')).toBeHidden();
        await screenshot(page,info,'dungeon-'+r+'-map');
        await map.getByRole('button',{name:'Return to dungeon',exact:true}).click();
      }
      await screenshot(page,info,'dungeon-'+r+'-floor-'+(floor+1));
      const objective=entities.find(e=>e.lieutenant||e.storyKeeper||e.deepBoss);
      if(objective)await engage(f,objective.id,stats);
      if(objective?.deepBoss){
        markStage('deep boss defeated');
        await screenshot(page,info,'dungeon-'+r+'-deep-boss');
      }
      // Former story tables must not appear or write an obsolete chapter.
      expect(entities.some(e=>e.kind==='ltable')).toBe(false);
      expect(await f.evaluate(r=>!!__bw.S.tabs[r],r)).toBe(false);
      stats.floors.push(floor+1);
      markStage('floor '+(floor+1)+' explored');
      console.log('Dungeon '+r+' floor '+(floor+1)+' explored; '+stats.fights+' fights, '+stats.queries+' queries.');
      if(floor<count-1){
        const down=await f.evaluate(()=>Scene.debug().map.ents.find(e=>e.kind==='dtravel'&&e.to>__bw.DG.f).id);
        await crossDoor(f,down,stats,async()=>{
          await assertPortalArt(f,down,r,'down');
          await screenshot(page,info,'dungeon-'+r+'-floor-'+(floor+1)+'-departure');
        });
        await f.waitForFunction(expected=>__bw.DG.f===expected,floor+1);
      }else{
        const chest=entities.find(e=>e.kind==='chest');await interact(f,chest.id,stats);
        await expect(reading).toContainText('The vault chest');
        await reading.getByRole('button',{name:'Open vault',exact:true}).click();
        const vaultReward=f.locator('[data-menu-page="dungeon.reward"]');
        await expect(vaultReward).toContainText('The vault chest');await screenshot(page,info,'dungeon-'+r+'-vault');
        await vaultReward.getByRole('button',{name:'Close',exact:true}).click();
        const gold=await f.evaluate(()=>__bw.S.gold);await interact(f,chest.id,stats);expect(await f.evaluate(()=>__bw.S.gold)).toBe(gold);
        // Optional dye stays on the chest until taken, even after the vault has paid out.
        const dye=await f.evaluate(()=>__bw.DP.current().pendingDyes?.vault);
        if(dye){
          const count=()=>f.evaluate(id=>__bw.S.dyes?.[id]||0,dye);
          const before=await count();
          const take=vaultReward.locator('[data-menu-action="dungeon.takeDye"]');
          await expect(take).toHaveAccessibleName(/^Take .+ dye$/);
          await take.click();
          await expect(vaultReward).toBeHidden();
          expect(await count()).toBe(before+1);
          expect(await f.evaluate(()=>!!__bw.DP.current().pendingDyes?.vault)).toBe(false);
          await interact(f,chest.id,stats);
          expect(await count()).toBe(before+1);
          expect(await f.evaluate(()=>__bw.S.gold)).toBe(gold);
        }
        await expect(reading).toContainText('Collected today.');
        await expect(reading.getByRole('button',{name:'Open vault',exact:true})).toHaveCount(0);
        await reading.getByRole('button',{name:'Leave',exact:true}).click();
        await readFloor(true);
        markStage('vault opened and repeat payout rejected');
      }
    }
    expect(new Set(practiceIds).size).toBe(count+(r===1?0:1));
    // A reload must preserve the final floor, discoveries and claimed vault.
    await f.evaluate(()=>__bw.save());
    const mapped=await f.evaluate(()=>Array.from(Scene.debug().map.discovered).flatMap((v,i)=>v?[i]:[]));
    expect(mapped.length).toBeGreaterThan(0);
    expect(await f.evaluate(()=>typeof __bw.DP.current().seen[__bw.DG.f])).toBe('string');
    const musicOn=await f.evaluate(()=>{const on=Sound.pref().mu;Sound.setMu(false);return on;});
    await f.waitForFunction(()=>!Sound.status().pending,null,{timeout:15000});
    await page.waitForLoadState('networkidle',{timeout:15000});
    await page.goto('/index.html?visual_test=1');
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    const picker=page.locator('[data-menu-page="start.world"]').getByRole('heading',{name:'Brasswake',exact:true});
    if(info.project.use.hasTouch)await picker.tap();
    else await picker.click();
    // This setup warm-up only applies when the picker can create an audio
    // context. The saved-slot and dungeon persistence checks run in either case.
    if(await page.evaluate(()=>Sound.state()!=='none'))await warmCharacterPickerAudio(page);
    await page.locator('[data-menu-page="start.world"] [data-menu-action="session.play"]').first().click();
    await waitForSavedCharacter(page);
    f=page.mainFrame();
    await f.waitForFunction(()=>!!__bw.DG,null,{timeout:5000});
    expect(await f.evaluate(()=>__bw.DG.f)).toBe(count-1);
    expect(await f.evaluate(()=>__bw.DP.current().claimed.vault)).toBe(true);
    expect(await f.evaluate(ids=>ids.every(id=>__bw.DP.current().lore[id]===true),practiceIds)).toBe(true);
    expect(await f.evaluate(deadlines=>{
      const {caches}=__bw.DP.current(),now=Date.now();
      return deadlines.every(([id,until])=>until<=now||caches?.[id]?.restock===until);
    },salvageDeadlines)).toBe(true);
    expect(await f.evaluate(indices=>indices.every(i=>Scene.debug().map.discovered[i]===1),mapped)).toBe(true);
    expect(await f.evaluate(region=>{
      const {A,S,DP}=__bw;
      const trophy=A.worlds[A.world].pilgrimage.expeditions.trophies[region];
      return [!!S.seen['ilva.s3'],!!DP.current().vaultOpened,trophy?.author?.uid===S.uid];
    },r)).toEqual([false,true,true]);
    markStage('saved floor, vault and discoveries restored');
    await f.evaluate(on=>{window.__bwFast=true;Sound.setMu(on);},musicOn);
    for(let floor=count-1;floor>=0;floor--){
      const up=await f.evaluate(()=>Scene.debug().map.ents.find(e=>e.kind==='dtravel'&&e.to<__bw.DG.f).id);
      await crossDoor(f,up,stats);
      if(floor)await f.waitForFunction(expected=>__bw.DG.f===expected,floor-1);
      else await f.waitForFunction(()=>!Scene.inDungeon());
    }
    expect(await f.evaluate(()=>__bw.S.dungeon)).toBeNull();
    expect(await f.evaluate(()=>__bw.S.stats.dungeons)).toBe(1);
    markStage('back on the surface');
    await screenshot(page,info,'dungeon-'+r+'-returned');
    const entrance=await f.evaluate(r=>Scene.find(e=>e.kind==='stairs'&&e.r===r).name,r);
    const contact=f.locator('#world-contact');
    await expect(contact).toHaveAccessibleName(entrance,{timeout:5000});
    await contact.click({timeout:5000});
    const fourthFloor=await f.evaluate(r=>Dungeons.get(r).floors[3].name,r);
    await f.locator('[data-menu-page="dungeon.entrance"]').getByRole('button',{name:'Return to '+fourthFloor}).click({timeout:5000});
    expect(await f.evaluate(()=>__bw.DG.f)).toBe(3);
    expect(await f.evaluate(()=>__bw.DP.current().claimed.vault)).toBe(true);
    stats.elapsedMs=Date.now()-start;
    markStage('surface return and floor IV re-entry verified');
    await info.attach(expedition?'expedition-evidence':'component-evidence',{body:JSON.stringify(stats,null,2),contentType:'application/json'});
    expect(errors).toEqual([]);
  });
}

test('the Bilge cleat form keeps physical directions visible and preserves rewards and skill state',async({page},info)=>{
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  const before=await f.evaluate(()=>({gold:__bw.S.gold,queries:__bw.S.stats.q,stats:JSON.stringify(__bw.S.sk),claimed:JSON.stringify(__bw.DP.current().claimed)}));
  await interact(f,'r1f0-docket',{fixture:true,steps:0});
  const form=f.locator('[data-menu-page="dungeon.record"]');
  const prompt=form.locator('.combat-query-instructions > p');
  await expect(prompt).toBeVisible();
  await expect(prompt).toContainText('inspection and result');
  await expect(prompt).toContainText('A blue coil is painted');
  await form.getByRole('textbox',{name:'SQL query'}).fill('SELECT inspection FROM equipment_checks');
  await form.getByRole('button',{name:'Run query',exact:true}).click();
  await expect(form.getByRole('alert')).toContainText('column');
  await form.getByRole('textbox',{name:'SQL query'}).fill('SELECT inspection, result FROM equipment_checks');
  await form.getByRole('button',{name:'Run query',exact:true}).click();
  await expect(form.getByText('SQL complete',{exact:true})).toBeVisible();
  await screenshot(page,info,'bilge-ropewalk-form');
  await form.getByRole('button',{name:'Close',exact:true}).click();
  const after=await f.evaluate(()=>({gold:__bw.S.gold,queries:__bw.S.stats.q,stats:JSON.stringify(__bw.S.sk),claimed:JSON.stringify(__bw.DP.current().claimed),lore:__bw.DP.current().lore['r1f0-docket']}));
  expect(after).toEqual({...before,lore:true});
});
