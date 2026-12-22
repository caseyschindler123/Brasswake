const {estatePreview}=require('./estate-site-fixture');
const {chooseWorld,returnToCharacters,sessionAction,sessionPage}=require('./session-ui');
const {registeredPage,registeredAction,closeRegisteredPage}=require('./menu-helpers');
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {waitForSavedCharacter}=require('./intro-helper');
const fs=require('node:fs/promises');
const kellMushrooms=['tree-inkcap','tree-shelfcap'];
async function scene(page,name='tallyport'){
  await page.goto('/__visual?scene='+name);await expect(page.locator('body')).toHaveAttribute('data-ready',name,{timeout:45000});
  const f=page.frames().find(f=>f.url().includes('visual_test=1'));const coach=f.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();return f;
}

for(let region=1;region<=8;region++)test('living landscape · regional woodland '+region+' keeps routes and reveals foreground actors',async({page},info)=>{
  const errors=observeErrors(page),f=await scene(page);
  const variants=region===6?kellMushrooms:[];
  if(variants.length)await f.waitForFunction(keys=>keys.every(key=>Scene.debug().landscape.piece(6,key)),variants);
  const facts=await f.evaluate(({r,variants})=>{
    const {world:m,landscape}=Scene.debug();
    for(const e of m.ents){e.wander=0;e.tx=null;e.fx=e.x;e.fy=e.y;}
    const [cx,cy]=Scene.towns()[r];
    const candidates=[...m.landscape.trees.values()].filter(t=>t.r===r&&m.reg[t.y*m.w+t.x]===r&&t.stage===2&&t.species===0
      &&!m.blds.some(b=>t.x>b.x-9&&t.x<b.x+b.w+9&&t.y>b.y-9&&t.y<b.y+b.h+9))
      .sort((a,b)=>Math.abs(Math.hypot(a.x-cx,a.y-cy)-65)-Math.abs(Math.hypot(b.x-cx,b.y-cy)-65));
    const found=candidates.find(t=>{const x=t.x,y=t.y-1,i=y*m.w+x;return m.seen[i]&&!m.solid[i]&&!m.occ.has(i)&&!m.keep[i];});
    if(!found)throw Error('No reachable woodland tree in region '+r);
    Scene.hop(found.x,found.y-1);
    const actors=landscape.actors(),entry=landscape.entry(found,found.y*16+15,actors,1000);
    const keys=Object.keys(LandscapeArt.at[r]);
    const details=Landscape.visible(m.landscape,found.x-9,found.y-9,found.x+9,found.y+9);
    let anchorError=0;
    const spriteMismatches=[];
    for(const key of keys.filter(k=>k.startsWith('tree')).concat(variants)){
      const art=landscape.piece(r,key);
      for(const flip of [false,true])for(const width of [.91,1.09]){
        const item=landscape.entry({...found,key,flip,width},found.y*16+15,[],1000);
        if(!art||item?.[1]!==art.c){spriteMismatches.push({key,flip,width});continue;}
        const p=item[10];
        anchorError=Math.max(anchorError,Math.abs(item[2]+p.originX-(found.x*16+8)),Math.abs(item[3]+p.originY-(found.y*16+15)));
      }
    }
    return {r,keys,spriteMismatches,stageKeys:[...new Set([...m.landscape.trees.values()].filter(t=>t.r===r).map(t=>t.key))].sort(),
      alpha:entry&&entry[7],pieces:keys.map(k=>!!landscape.piece(r,k)),details:details.length,
      anchorError,physical:m.solid[(found.y-1)*m.w+found.x],family:Landscape.families[r]};
  },{r:region,variants});
  const expectedTrees=Array.from({length:8},(_,i)=>'tree'+i).concat(variants).sort();
  expect(facts.keys).toHaveLength(16);
  expect(facts.stageKeys).toEqual(expectedTrees);
  expect(facts.pieces.every(Boolean)).toBe(true);
  expect(facts.spriteMismatches).toEqual([]);
  expect(facts.alpha).toBe(.16);expect(facts.physical).toBe(0);expect(facts.details).toBeGreaterThan(2);
  expect(facts.anchorError).toBeLessThan(1e-8);
  await f.waitForTimeout(3400);await f.evaluate(()=>{Scene.pause();Scene.debug().draw();});
  await screenshot(page,info,'landscape-region-'+region);expect(errors).toEqual([]);
});

test('living landscape · repeatable decoration leaves navigation, settlements and save positions intact',async({page})=>{
  const errors=observeErrors(page),f=await scene(page);
  const result=await f.evaluate(()=>{
    const m=Scene.debug().world;
    const digest=a=>{let h=2166136261;for(const v of a)h=Math.imul(h^v,16777619);return h>>>0;};
    const physical=()=>[m.t,m.solid,m.keep,m.o,m.reg].map(digest);
    const before=physical(),original=m.landscape,rebuilt=Landscape.build(m);
    const safe=[...rebuilt.chunks.values()].every(chunk=>chunk.length<=Landscape.MAX_CHUNK&&chunk.every(o=>m.t[o.anchor]<2&&!m.solid[o.anchor]&&(o.tended||!m.keep[o.anchor])));
    return {before,after:physical(),same:JSON.stringify(rebuilt.stats)===JSON.stringify(original.stats),safe,
      trees:rebuilt.stats.trees,details:rebuilt.stats.details,regions:rebuilt.stats.regions,
      cache:Scene.debug().landscape.images.size,budget:8*16};
  });
  expect(result.after).toEqual(result.before);expect(result.same).toBe(true);expect(result.safe).toBe(true);
  expect(result.trees).toBeGreaterThan(1000);expect(result.details).toBeGreaterThan(1000);
  expect(result.regions.slice(1).every(n=>n>100)).toBe(true);expect(result.cache).toBeLessThanOrEqual(result.budget);
  expect(errors).toEqual([]);
});

test('living landscape · tended planting stays on public garden soil beside clear paths',async({page},info)=>{
  const errors=observeErrors(page),f=await scene(page);
  const facts=await f.evaluate(()=>{
    const m=Scene.debug().world,trees=m.props.filter(p=>p.kind==='tree0'&&p.r===8),t=trees[0];
    if(!t)throw Error('Missing authored capital planting');
    const anchors=trees.flatMap(tree=>(tree.gardenBeds||[[-1,-1],[1,-1]])
      .map(([dx,dy])=>tree.x+dx+(tree.y+dy)*m.w));
    const beds=[...m.landscape.chunks.values()].flat().filter(o=>o.tended&&o.r===8&&anchors.includes(o.anchor));
    Scene.hop(...Scene.safePosition([t.x+1,t.y+2],8));
    const walk=[[368,164],[398,164]].map(([x,y])=>Geography.fromTownSurvey(8,x,y)), {navigator}=m.cartography;
    return {trees:trees.length,beds:new Set(beds.map(o=>o.anchor)).size,
      soil:beds.every(o=>m.t[o.anchor]<2&&!m.solid[o.anchor]&&!m.townPublic[o.anchor]),
      pavers:walk.every(([x,y])=>m.t[y*m.w+x]===3&&m.townPublic[y*m.w+x]===8&&!m.solid[y*m.w+x]),
      path:trees.every(t=>navigator.route(walk[0],[t.x,t.y+1],[])?.path.length)
        &&!!navigator.route(walk[0],walk[1],[])?.path.length,
      trails:m.landscape.trails.length};
  });
  expect(facts).toMatchObject({trees:6,beds:12,soil:true,pavers:true,path:true});
  expect(facts.trails).toBeGreaterThan(0);
  await f.waitForTimeout(3400);await f.evaluate(()=>{Scene.pause();Scene.debug().draw();});
  await screenshot(page,info,'landscape-tended-capital-garden');expect(errors).toEqual([]);
});

test('living landscape · managed fruit rows retain existing trunks and reachable farm approaches',async({page},info)=>{
  const errors=observeErrors(page),f=await scene(page);
  const facts=await f.evaluate(()=>{
    const m=Scene.debug().world,orchards=m.landscape.orchards;
    if(!orchards.length)throw Error('No managed orchard rows beside suitable farms');
    const o=orchards.find(o=>o.rows.length===2)||orchards[0],row=o.rows[0],[x,y]=row[Math.floor(row.length/2)];
    Scene.hop(...Scene.safePosition([x,y+1],o.r));
    return {count:orchards.length,rows:o.rows.length,trees:o.rows.flat().length,
      rooted:orchards.every(o=>o.rows.every(row=>row.length>=3&&row.every(([x,y])=>{
        const i=y*m.w+x,t=m.landscape.trees.get(i);return y===row[0][1]&&m.solid[i]&&m.o[i]>0&&m.o[i]<4&&t.r===4&&t.species===1;
      }))),near:Math.hypot(Scene.pos()[0]-x,Scene.pos()[1]-(y+1))};
  });
  expect(facts.count).toBeGreaterThan(0);expect(facts.trees).toBeGreaterThanOrEqual(3);expect(facts.rooted).toBe(true);expect(facts.near).toBeLessThan(3);
  await f.waitForTimeout(3400);await f.evaluate(()=>{Scene.pause();Scene.debug().draw();});
  await screenshot(page,info,'landscape-managed-orchard');expect(errors).toEqual([]);
});
test('living world · cancellation freezes the actual between-tile position without rollback',async({page})=>{
  const errors=observeErrors(page),f=await scene(page);
  await f.evaluate(()=>{for(const e of Scene.ents()){e.wander=0;e.tx=null;e.fx=e.x;e.fy=e.y;}
    const {world:m}=Scene.debug(),[cx,cy]=Scene.towns()[1];
    for(let y=cy-22;y<cy+22;y++)for(let x=cx-28;x<cx+28;x++)if([0,1,2,3].every(d=>m.seen[y*m.w+x+d]&&!m.solid[y*m.w+x+d]&&!m.occ.has(y*m.w+x+d))){Scene.hop(x,y);return;}
    throw Error('No open movement lane');});
  const stick=f.locator('#movement-joystick');await expect(stick).toHaveAttribute('aria-disabled','false');const box=await stick.boundingBox();
  await stick.evaluate(n=>n.addEventListener('pointerdown',e=>n.dataset.pointer=String(e.pointerId),{once:true}));
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width*.74,box.y+box.height/2);
  const stop=await f.evaluate(()=>new Promise(resolve=>{function sample(){const p=Scene.debug().P;if(Math.abs(p.fx-Math.round(p.fx))>.08){const before=[p.fx,p.fy];const n=document.querySelector('#movement-joystick');n.dispatchEvent(new PointerEvent('pointercancel',{pointerId:+n.dataset.pointer}));resolve({before,after:[p.fx,p.fy],moving:Scene.traveling()});}else requestAnimationFrame(sample);}sample();}));
  await page.mouse.up();expect(stop.after).toEqual(stop.before);expect(stop.moving).toBe(false);await f.waitForTimeout(600);expect(await f.evaluate(()=>{const p=Scene.debug().P;return [p.fx,p.fy];})).toEqual(stop.before);expect(errors).toEqual([]);
});
test('living world · names follow rendered heads and town boundaries update location',async({page},info)=>{
  const errors=observeErrors(page),f=await scene(page);
  const actor=await f.evaluate(()=>{const e=Scene.find(e=>e.npcLook&&e.r===1&&e.kind==='banker');Scene.hop(...Scene.safePosition([e.x,e.y+1],1));return e.name;});
  await f.waitForFunction(name=>!!Scene.find(e=>e.name===name).rendered,actor);
  const bounds=await f.evaluate(name=>{
    const e=Scene.find(e=>e.name===name),{cam,zoom}=Scene.debug();
    const [sx,sy]=Scene.projectGround(e.fx+.5,e.fy+.5);
    return {x:e.rendered.headX-cam.x,top:e.rendered.topY-cam.y,footX:sx/zoom,footY:sy/zoom};
  },actor);
  expect(Math.abs(bounds.x-bounds.footX)).toBeLessThan(5);expect(bounds.top).toBeLessThan(bounds.footY-12);
  expect(await f.evaluate(()=>Scene.location().name)).toBe('Tallyport');await screenshot(page,info,'living-town-entrances-and-names');
  await f.evaluate(()=>{
    const {world:m}=Scene.debug(),[cx,cy]=Scene.towns()[1];
    for(let d=40;d<100;d++)for(const [x,y] of [[cx+d,cy],[cx-d,cy],[cx,cy-d],[cx,cy+d]]){
      const i=y*m.w+x;
      // Stream banks have their own location name. Choose inland ground.
      if(Geography.inTown(x,y)||!m.seen[i]||m.solid[i]||m.occ.has(i)||
        [i,i-1,i+1,i-m.w,i+m.w].some(at=>m.t[at]===4))continue;
      Scene.hop(x,y);return;
    }
    throw Error('No wilderness landing');
  });
  expect(await f.evaluate(()=>Scene.location().name)).toBe('Wilderness');expect(errors).toEqual([]);
});
test('living world · entering a business records its matching map symbol across reload',async({page},info)=>{
  const errors=observeErrors(page),f=await scene(page);
  const service=await f.evaluate(()=>{const p=Scene.cartographyCatalogue().find(p=>p.kind==='service'&&p.type==='shop'&&p.r===1),b=p.building;
    if(!p)throw Error('Missing shop service');for(let i=0;i<b.plan.tiles.length;i++){if(b.plan.tiles[i]!==Buildings.FLOOR)continue;const x=b.x+i%b.w,y=b.y+Math.floor(i/b.w);if(!Scene.debug().world.solid[y*Scene.debug().world.w+x]&&!Scene.debug().world.occ.has(y*Scene.debug().world.w+x)){Scene.hop(x,y);return {id:p.id,name:p.name};}}throw Error('No shop interior');});
  await expect.poll(()=>f.evaluate(id=>!!__bw.S.services?.[id],service.id)).toBe(true);
  await f.getByRole('button',{name:'Open map',exact:true}).click();
  const map=registeredPage(f,'map');
  await map.getByRole('button',{name:'Town',exact:true}).click();
  const marker=map.getByRole('button',{name:service.name,exact:true}).and(map.locator('.cmap-service'));
  await expect(marker.locator('svg')).toBeVisible();
  await screenshot(page,info,'remembered-business-map');
  await f.evaluate(()=>__bw.save());
  await expect.poll(()=>f.evaluate(()=>{const effects=Sound.status().effects;return effects.loading.length+effects.queued.length;})).toBe(0);
  await f.waitForLoadState('networkidle');
  // Leave the visual harness: reloading its iframe would rerun its disposable
  // character setup and race the real save-restoration screen on WebKit.
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});await sessionAction(page,'play').click();
  expect(await page.evaluate(id=>!!__bw.S.services?.[id],service.id)).toBe(true);expect(errors).toEqual([]);
});
test('living world · enhanced dungeon depth remains readable at phone and desktop sizes',async({page},info)=>{
  const errors=observeErrors(page),f=await scene(page,'dungeon');await f.evaluate(()=>Scene.debug().draw());await screenshot(page,info,'living-dungeon-depth');
  const shape=await f.evaluate(()=>{
    const {map:{w,h,layout,solid,dt}}=Scene.debug(),banks=new Set();
    for(const [edge,{face}] of layout.ledges){
      const axis=edge%2, walkway=(edge-axis)/2, water=walkway+(axis===0?1:w);
      const [top,bottom]=[face[0],face[3]].map(point=>Scene.projectGround(...point));
      if(!solid[walkway]&&dt[water]===Dungeons.WATER&&bottom[1]-top[1]>=6)banks.add(axis);
    }
    return {size:[w,h],banks:[...banks].sort()};
  });
  expect(shape).toEqual({size:[94,66],banks:[0,1]});
  for(let r=2;r<=8;r++){
    await f.evaluate(r=>Scene.enterDungeon(r,{floor:0,progress:{seen:{},gates:{},claimed:{},kills:{}}}),r);
    await f.waitForTimeout(700);await f.evaluate(()=>Scene.debug().draw());
    await screenshot(page,info,'living-dungeon-theme-'+r);
    expect(await f.evaluate(()=>Scene.debug().map.r)).toBe(r);
  }
  expect(errors).toEqual([]);
});
const estateExitCases=[
  {name:'living world · placement Close keeps editing or discards before returning to characters',guarded:true},
  {name:'living world · a roster request preserves placement until discard is confirmed',guarded:false}
];
for(const {name,guarded} of estateExitCases)test(name,async({page})=>{
  // Enter the first scene and restore it from the roster after discard.
  test.setTimeout(120000);
  const errors=observeErrors(page),f=await scene(page);
  const uid='return-cottage-blueprint';
  await f.evaluate(uid=>{__bw.S.deeds=[{blueprint:'1-cottage',uid}];__bw.save();},uid);
  await f.getByRole('button',{name:'Bag',exact:true}).click();
  const bagCoach=f.locator('[data-a=coachok]');
  if(await bagCoach.isVisible())await bagCoach.click();
  const bag=registeredPage(f,'bag.items');
  const deed=registeredAction(bag,'bag.inspect',JSON.stringify(['items','deed',uid]));
  await expect(deed).toHaveAccessibleName(/Tallyport cottage blueprint/i);
  await deed.click({timeout:10000});
  const deedPage=registeredPage(f,'estate.deed');
  await expect(deedPage).toBeVisible();
  await registeredAction(deedPage,'preview-deed',uid).click();
  const preview=estatePreview(f);
  const ghostPosition=()=>f.evaluate(()=>{
    const ghost=Scene.ghostNow();
    return ghost ? [ghost.x,ghost.y] : null;
  });
  await expect(preview).toBeVisible();
  const draft=await ghostPosition();
  expect(draft).not.toBeNull();
  const settings=f.getByRole('button',{name:'Settings',exact:true,includeHidden:true});
  await expect.poll(()=>settings.evaluate(button=>!!button.closest('[inert]'))).toBe(true);

  const close=preview.getByRole('button',{name:'Close',exact:true});
  const confirm=f.getByRole('alertdialog',{name:'Discard this placement preview?'});
  const start=sessionPage(f,'start.world');
  // ACT.reset calls the same guarded character return operation as Settings → Characters.
  const reset=()=>f.evaluate(()=>__bw.ACT.reset());
  const requestExit=async()=>{
    if(guarded)await close.click();
    else expect(await reset()).toMatchObject({status:'confirm'});
    await expect(confirm).toBeVisible();
    await expect(start).toHaveCount(0);
    expect(await ghostPosition()).toEqual(draft);
  };
  await requestExit();
  await confirm.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(confirm).toHaveCount(0);
  await expect(preview).toBeVisible();
  expect(await ghostPosition()).toEqual(draft);

  await requestExit();
  await confirm.getByRole('button',{name:'Leave',exact:true}).click();
  await expect(preview).toHaveCount(0);
  expect(await ghostPosition()).toBeNull();
  await expect.poll(()=>settings.evaluate(button=>!!button.closest('[inert]'))).toBe(false);
  if(guarded)await returnToCharacters(f);
  else expect(await reset()).toMatchObject({status:'ok'});
  await expect(sessionPage(f,'start.world')).toBeVisible();
  await expect(preview).toHaveCount(0);
  expect(await ghostPosition()).toBeNull();

  await chooseWorld(f,1);
  await expect(preview).toHaveCount(0);
  expect(await ghostPosition()).toBeNull();
  await chooseWorld(f,0);
  // Play replaces the scene in this frame. Wait on actual entry below.
  await sessionAction(f,'play').click({noWaitAfter:true});
  await waitForSavedCharacter(f);
  expect(await f.evaluate(uid=>__bw.S.deeds.some(deed=>deed.uid===uid),uid)).toBe(true);
  await f.evaluate(()=>Scene.enterHall(1,[]));
  expect(await f.evaluate(()=>Scene.location().name)).toBe('Tallyport');
  expect(errors).toEqual([]);
});

test('living world · rebuilt walk and run preserve adult heads, planted feet and flight in every outfit and direction',async({page},info)=>{
  const errors=observeErrors(page),f=await scene(page);
  const result=await f.evaluate(async()=>{
    Scene.pause();const debug=Scene.debug(),base={...__bw.HOST.app(),build:0,hair:-1,hat:-1,beard:-1,wpn:-1,shield:-1,gear:null,fx:null},failures=[],sample=[];
    // Warm only the fitting under review so the bounded asset cache can retire
    // prior outfits without substituting an idle frame into a motion check.
    const readySprite=async a=>{let s;while(!(s=debug.humanSprite(a))||s.w8[0][0]?.gait!=='walk'||s.r8[0][0]?.gait!=='run')await new Promise(requestAnimationFrame);return s;};
    const bounds=im=>{
      const w=im.width,h=im.height,p=im.getContext('2d').getImageData(0,0,w,h).data;let bottom=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>160)bottom=y;
      const inkAt=([sx,sy])=>{for(let y=Math.max(0,Math.floor(sy)-2);y<=Math.min(h-1,Math.ceil(sy)+2);y++)for(let x=Math.max(0,Math.floor(sx)-2);x<=Math.min(w-1,Math.ceil(sx)+2);x++)if(p[(y*w+x)*4+3]>100)return true;return false;};
      return {bottom:bottom-im.originY,headWidth:im.anchor[2],supports:im.supports.length,flight:im.flight,grounded:im.supports.every(inkAt),feet:im.feet.map(p=>({height:p[3],lift:p[2]-p[1],visible:inkAt(p)}))};
    };
    const encoded=im=>({src:im.toDataURL(),x:im.originX,y:im.originY,width:im.width,height:im.height});
    const outfits=Array.from({length:10},(_,i)=>({combo:i+1,armorGear:null}));
    for(const combo of [5,10])outfits.push({combo,armorGear:'armor-knights-plate'});
    for(const {combo,armorGear} of outfits){
      const headStyle=PaintedTwoBody.headStyle(Number(combo>5));
      const sprite=await readySprite({...base,combo,armorGear,headStyle});
      const profile=Math.floor((combo-1)/5)*3+(base.build||0),heightScale=ActorRig.gait(true,profile).stride/ActorRig.gait(true,0).stride;
      for(let direction=0;direction<8;direction++){
        const runFrames=sprite.r8[direction].map(image=>image),walkFrames=sprite.w8[direction].map(image=>image);
        let still=sprite.idle8[direction][0];
        const ready=()=>[still,...runFrames,...walkFrames].every(image=>image?.paintedTwoBody&&!image.pendingParts);
        const timeout=performance.now()+5000;
        while(!ready()&&performance.now()<timeout){
          await new Promise(requestAnimationFrame);
          still=sprite.idle8[direction][0];
          for(let k=0;k<runFrames.length;k++){
            runFrames[k]=sprite.r8[direction][k];walkFrames[k]=sprite.w8[direction][k];
          }
        }
        if(!ready())throw Error('Painted standing and movement poses did not load for '+combo+'/'+direction);
        const run=runFrames.map(bounds),walk=walkFrames.map(bounds);
        const widths=run.map(b=>b.headWidth);
        if(Math.max(...widths)-Math.min(...widths)>2)failures.push({combo,direction,issue:'changing skull width',widths});
        if(!run.some(b=>b.flight)||run.some(b=>b.supports>1))failures.push({combo,direction,issue:'missing running flight or unexpected double support'});
        if(walk.some(b=>b.flight||b.supports<1)||!walk.some(b=>b.supports===2))failures.push({combo,direction,issue:'walking lost continuous/double support'});
        if([...run,...walk].some(b=>!b.grounded))failures.push({combo,direction,issue:'visible sole misses its planted support'});
        const flights=[0,.5].map(start=>run.findIndex((b,k)=>k>=start*run.length&&k<(start+.5)*run.length&&b.flight));
        // The source cycle and stature scale changed with painted bodies.
        // Keep the same normalized clearance and actual visible-pixel minimum.
        for(const phase of flights)if(phase<0||run[phase].feet.some(f=>f.height/heightScale<.06||f.lift<2||!f.visible))failures.push({combo,direction,issue:'no visible sole clearance during flight',phase,feet:run[phase]?.feet});
        if(combo===1&&[6,7,0].includes(direction)){
          sample.push({direction,walk:walkFrames.map(encoded),run:runFrames.map(encoded)});
        }
        if(still.gait!=='idle'||!still.width||!still.height)failures.push({combo,direction,issue:'missing coherent standing pose'});
      }
    }
    for(const combo of [1,6])for(const [hairstyle]of PaintedTwoBody.hairstyles(Number(combo>5))){
      const attachmentBase={...base,combo,build:1,hairstyle};
      for(const gear of [{},{hat:0},{hat:3}]){
        const worn={...attachmentBase,...gear,hc:['#211914','#593d29']};
        const control=gear.hat>=0?{...worn,hat:-1}:{...worn,hc:['#8c8c8c','#ffffff']};
        const s=await readySprite(worn),plainSprite=await readySprite(control);
        for(const direction of [0,6,7]){
          const read=(running,k)=>{
            let dressed,gearWidth=0,registeredWidth=0;
            if(gear.hat>=0){
              // W26 fits an entire painted head. Isolate the live draw at
              // the same transform as the body, including its shoulder drape.
              const apply=CharacterIdentity.apply;
              CharacterIdentity.apply=(body,...args)=>{
                const ctx=body.getContext('2d'),draw=ctx.drawImage;
                ctx.drawImage=function(...image){
                  draw.apply(ctx,image);
                  const item=document.createElement('canvas');item.width=body.width;item.height=body.height;
                  const g=item.getContext('2d',{willReadFrequently:true});
                  const fit=ctx.getTransform();g.setTransform(fit);g.drawImage(...image);
                  // Measure the hood crown above the chin separately from
                  // the complete shell, including the shoulder drape.
                  const chin=fit.f+image.at(-1)*(args[0].sex==='w'?134:144)/320;
                  const inkWidth=rows=>{
                    const pixels=g.getImageData(0,0,item.width,rows).data;
                    let left=item.width,right=-1;
                    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>16){
                      const x=(i-3)/4%item.width;
                      left=Math.min(left,x);right=Math.max(right,x);
                    }
                    return Math.max(0,right-left+1);
                  };
                  gearWidth=inkWidth(gear.hat===3?Math.floor(chin):item.height);
                  registeredWidth=inkWidth(item.height);
                };
                try{return apply(body,...args);}finally{delete ctx.drawImage;}
              };
              try{
                dressed=(running?s.r8:s.w8)[direction][k];
                const look=dressed.riderAppearance;
                if(look.hat!==(gear.hat===3?'head-3':'leather'))throw Error('Missing equipped headwear');
                // readySprite warmed the first south-facing pose before this
                // observation. Reproduce a cached fitting and check exact pixels.
                if(!registeredWidth){
                  const heading={0:'S',6:'E',7:'SE'}[direction];
                  const fresh=CharacterField.travel(look,running?'Run':'Walk',heading,k/24);
                  if(fresh?.toDataURL()!==dressed.toDataURL())throw Error('Equipped fitting and live frame disagree');
                }
              } finally { CharacterIdentity.apply=apply; }
            } else dressed=(running?s.r8:s.w8)[direction][k];
            const plain=(running?plainSprite.r8:plainSprite.w8)[direction][k];
            const canvases=[dressed,plain].map(im=>{
              const c=document.createElement('canvas');c.width=c.height=64;
              const g=c.getContext('2d',{willReadFrequently:true});
              g.drawImage(im,32-im.anchor[1],22-im.anchor[0]);
              return g.getImageData(0,0,64,64).data;
            });
            const unit=dressed.anchor[2],end=22+Math.ceil(unit*1.10),top=22+Math.ceil(unit*.48);
            let crown=0,ink=0;
            for(let y=0;y<end;y++)for(let x=0;x<64;x++){
              const i=(y*64+x)*4,a=canvases[0],b=canvases[1];
              const difference=[0,1,2,3].reduce((sum,c)=>sum+Math.abs(a[i+c]-b[i+c]),0);
              if(y>=22&&y<top&&Math.abs(x-32)<unit){
                if(a[i+3]>100)ink++;
                if(difference>16&&a[i+3]>100&&b[i+3]>100)crown++;
              }
            }
            return {width:gearWidth,registeredWidth,crown,ink,unit,integrated:dressed.integratedHair};
          };
          const walk=read(false,16),run=Array.from({length:s.r8[direction].length},(_,k)=>read(true,k));
          // Equipped gear has a rigid footprint. The painted hair can move,
          // so check colored visible crown pixels and the registered skull instead.
          if(gear.hat>=0&&(['width','registeredWidth'].some(field=>walk[field]<=0||run.some(r=>r[field]<=0||Math.abs(r[field]-walk[field])>2))))
            failures.push({combo,hairstyle,direction,gear,issue:'headwear changes size',walk,run});
          if(gear.hat==null&&[walk,...run].some(r=>!r.integrated||r.ink<r.unit||r.crown<3))
            failures.push({combo,hairstyle,direction,issue:'integrated crown lost visible dye or adult head',walk,run});
        }
      }
    }
    const profile={...base,combo:6,skin:1,cloth:null,hc:['#2e1c10','#8f5e34']};
    const ponytail=await readySprite({...profile,headStyle:'f-ponytail'});
    const legacy=await readySprite({...profile,headStyle:'f-cropped',hair:4});
    const behindNeck=im=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      g.drawImage(im,32-im.anchor[1],16-im.anchor[0]);
      // W26's anchor follows the feet. Locate the moving crown from
      // the painted pixels so the same 9 × 10 probe follows the nape.
      const crest=g.getImageData(0,17,64,4).data;
      let total=0,count=0;
      for(let i=3;i<crest.length;i+=4)if(crest[i]>127){total+=((i-3)/4)%64;count++;}
      if(!count)return 0;
      const pixels=g.getImageData(Math.round(total/count)-9,25,9,10).data;
      let strands=0;
      for(let i=0;i<pixels.length;i+=4){
        const r=pixels[i],green=pixels[i+1],b=pixels[i+2];
        if(pixels[i+3]>127&&r-green>8&&r-b>20&&.22*r+.70*green+.08*b<127)strands++;
      }
      return strands;
    };
    for(const bank of ['w8','r8'])for(const frame of [0,6,12,18]){
      const original=ponytail[bank][6][frame],prior=legacy[bank][6][frame];
      const strands=behindNeck(original);
      if(strands<24||prior.toDataURL()!==original.toDataURL())
        failures.push({bank,frame,issue:'fixed tied-back hair changes with an old style selection',strands});
    }
    return {failures,sample,cache:debug.npcCache(),scale:debug.zoom/3,gaits:{walk:ActorRig.gait(false),run:ActorRig.gait(true)}};
  });
  expect(result.failures).toEqual([]);expect(errors).toEqual([]);
  expect(result.cache.frames).toBeLessThanOrEqual(result.cache.limit);expect(result.cache.materials).toBeGreaterThan(0);expect(result.cache.materials).toBeLessThanOrEqual(result.cache.materialLimit);
  const html=require('../motion-sample')(result);
  const path=info.outputPath('motion-sample.html');await fs.writeFile(path,html);await info.attach('motion-sample',{path,contentType:'text/html'});
  // Load the standalone sample in place of the game harness before checking playback.
  const gallery=page,galleryErrors=errors;await gallery.waitForLoadState('networkidle');await gallery.goto('about:blank');await gallery.setContent(html);await gallery.waitForFunction(()=>document.body.dataset.ready==='true'&&time>40);await expect(gallery.locator('canvas')).toHaveCount(12);
  // rAF timestamps describe frame start and may precede initialization in that frame.
  expect(await gallery.evaluate(()=>{const before={time,last};paint(last-1);return {time:time-before.time,last:last-before.last};})).toEqual({time:0,last:0});
  const first=await gallery.locator('canvas').first().evaluate(c=>c.toDataURL());await expect.poll(()=>gallery.locator('canvas').first().evaluate(c=>c.toDataURL())).not.toBe(first);
  await gallery.getByRole('button',{name:'Slow motion',exact:true}).click();expect(await gallery.evaluate(()=>{const before=time;paint(last+100);return time-before;})).toBeCloseTo(30,5);
  await gallery.getByRole('button',{name:'Normal speed',exact:true}).click();expect(await gallery.evaluate(()=>{const before=time;paint(last+100);return time-before;})).toBeCloseTo(100,5);
  await gallery.getByRole('button',{name:'Pause',exact:true}).click();const stopped=await gallery.locator('canvas').first().evaluate(c=>c.toDataURL());await gallery.waitForTimeout(150);expect(await gallery.locator('canvas').first().evaluate(c=>c.toDataURL())).toBe(stopped);expect(galleryErrors).toEqual([]);
  await gallery.screenshot({path:info.outputPath('motion-sample.png'),fullPage:true});
});

test('living world · natural materials blend across shoulders and remain continuous at chunk seams',async({page},info)=>{
  const errors=observeErrors(page),f=await scene(page);
  await f.waitForFunction(()=>['meadow','trail','rock','shallow','deep','shingle','black_sand'].every(name=>!!Scene.debug().gpat(name)));
  const result=await f.evaluate(()=>{
    Scene.pause();const d=Scene.debug(),size=d.CS*d.TS,results=[],gallery=document.createElement('canvas');
    const pairs=[[0,5],[0,3],[6,7],[7,9],[7,10]];
    gallery.width=size;gallery.height=pairs.length*size/3;const gg=gallery.getContext('2d');
    for(const [index,[left,right]]of pairs.entries()){
      const water=left===6,shore=14;
      const m={w:48,h:32,pal:d.world.pal,t:new Uint8Array(48*32),b:new Uint8Array(48*32).fill(1),reg:new Uint8Array(48*32).fill(1),fields:[]};
      if(water)for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)m.t[y*m.w+x]=x<shore?5:4;
      if(right>=9){
        m.surface=new Uint8Array(m.w*m.h);
        for(let i=0;i<m.t.length;i++){
          m.t[i]=i%m.w<16?4:5;
          m.surface[i]=m.t[i]===5?right-5:0;
        }
      }
      d.groundKinds(m);
      if(right>=9 && d.GCL[d.gclass(m,1,m.gk[16])].name!==(right===9?'black_sand':'shingle'))throw Error('Regional beach lost its own texture');
      if(!water&&right<9)for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)m.gk[y*m.w+x]=x<16?left:right;
      const render=x=>{const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.translate(-x*d.TS,0);if(!d.paintGround(m,g,x,0))throw Error('Missing material');return c;};
      const smooth=render(12),a=render(8),b=render(16),blend=TerrainEdges.blend;
      const pixels=c=>c.getContext('2d').getImageData(0,0,size,size).data;
      let hard,pale;
      if(water){
        // Bracket the rendered fade using the same scene and its two
        // full-coverage textures. The chunk join runs through the fade.
        m.shoreField=new Uint8Array(m.w*m.h);
        hard=render(12);
        m.shoreField.fill(255);
        pale=pixels(render(12));
      }else{
        try{TerrainEdges.blend=(g,trace,fill)=>{g.save();g.clip(trace());fill();g.restore();};hard=render(12);}finally{TerrainEdges.blend=blend;}
      }
      const p=pixels(smooth),q=pixels(hard);
      let mixed=0,far=0,seam=0,holes=0;
      const aa=a.getContext('2d').getImageData(size-4,0,4,size).data,bb=b.getContext('2d').getImageData(0,0,4,size).data;
      for(let y=8;y<size-8;y++)for(let x=0;x<size;x++){
        const i=(y*size+x)*4,changed=p[i]!==q[i]||p[i+1]!==q[i+1]||p[i+2]!==q[i+2];
        if(changed&&water){
          const worldX=12+x/d.TS;
          if(worldX>=19)far++;
          else if(worldX>=shore&&(p[i]!==pale[i]||p[i+1]!==pale[i+1]||p[i+2]!==pale[i+2]))mixed++;
        }
        if(changed&&!water){if(Math.abs(x-size/2)<d.TS*1.5)mixed++;else far++;}
        if(p[i+3]!==255)holes++;
        if(x>=size/2-4&&x<size/2+4){const edge=x<size/2?aa:bb,j=(y*4+(x-size/2+4)%4)*4;for(let channel=0;channel<4;channel++)seam=Math.max(seam,Math.abs(p[i+channel]-edge[j+channel]));}
      }
      const levels=water?[15,15.5,16,16.5,17,17.5].map(worldX=>{
        const x=Math.round((worldX-12)*d.TS);
        let weight=0,coverage=0;
        for(let y=8;y<size-8;y++)for(let channel=0;channel<3;channel++){
          const i=(y*size+x)*4+channel,delta=pale[i]-q[i];
          if(Math.abs(delta)<12)continue;
          weight+=delta*delta;
          coverage+=(p[i]-q[i])*delta;
        }
        return coverage/(weight||1);
      }):null;
      results.push({left,right,mixed,far,seam,holes,levels});gg.drawImage(smooth,0,index*size/3,size,size/3);
    }
    return {results,image:gallery.toDataURL()};
  });
  for(const r of result.results){expect(r.mixed,JSON.stringify(r)).toBeGreaterThan(500);expect(r.far,JSON.stringify(r)).toBe(0);expect(r.seam,JSON.stringify(r)).toBeLessThanOrEqual(2);expect(r.holes,JSON.stringify(r)).toBe(0);}
  const {levels}=result.results.find(r=>r.levels);
  expect(levels[0]).toBeGreaterThan(.7);
  expect(levels.at(-1)).toBeLessThan(.15);
  for(let i=1;i<levels.length;i++)expect(levels[i-1]-levels[i],JSON.stringify(levels)).toBeGreaterThan(.04);
  const path=info.outputPath('terrain-material-blends.png');await fs.writeFile(path,Buffer.from(result.image.split(',')[1],'base64'));await info.attach('terrain-material-blends',{path,contentType:'image/png'});expect(errors).toEqual([]);
});

test('shoreline fades stay continuous at chunk joins when shallow art arrives late',async({page},info)=>{
  const errors=observeErrors(page);
  let releaseShallow;
  const shallowGate=new Promise(resolve=>{releaseShallow=resolve;});
  await page.route('**/art/g/shallow.webp',async route=>{
    await shallowGate;
    await route.continue();
  });
  try{
    await page.goto('/index.html?visual_test=1',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>typeof Scene!=='undefined'&&['deep','beach','lush','rock'].every(name=>Scene.debug().gpat(name)));
    const pending=await page.evaluate(()=>{
      const {CS,TS,groundKinds,paintGround}=Scene.debug();
      const setup=coastAt=>{
        const w=40,h=40,t=new Uint8Array(w*h);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const coast=coastAt(y);
          t[y*w+x]=x<coast?4:x<coast+3?5:y<16?1:9;
        }
        const m={w,h,t,b:new Uint8Array(w*h).fill(1),pal:[null,{liquid:'water'}]};
        groundKinds(m);
        return (x,y)=>{
          const canvas=document.createElement('canvas');
          canvas.width=canvas.height=CS*TS;
          const context=canvas.getContext('2d');
          context.translate(-x*TS,-y*TS);
          return {canvas,context,ready:paintGround(m,context,x,y)};
        };
      };
      const render=setup(y=>12+Math.floor(y/8));
      const coast=render(8,8);
      // At the inland join only one chunk sees the beach in its padding.
      window.shorelineJoinFixture={render,renderInland:setup(()=>9),CS,TS};
      return {coastReady:coast.ready,alpha:coast.context.getImageData(0,0,1,1).data[3],inlandReady:render(24,8).ready};
    });
    expect(pending).toEqual({coastReady:false,alpha:0,inlandReady:true});
  }finally{releaseShallow();}

  await page.waitForFunction(()=>!!Scene.debug().gpat('shallow'));
  const result=await page.evaluate(()=>{
    const {render,renderInland,CS,TS}=window.shorelineJoinFixture;
    const size=CS*TS;
    function joins(draw){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size*2;
      const context=canvas.getContext('2d');
      for(const y of [8,16])for(const x of [8,16]){
        const chunk=draw(x,y);
        if(!chunk.ready)throw Error('Coastal chunk still missing art');
        context.drawImage(chunk.canvas,(x-8)*TS,(y-8)*TS);
      }
      // Render the same world pixels with the joins inside a single chunk.
      const reference=draw(12,12);
      const actual=context.getImageData(4*TS,4*TS,size,size).data;
      const wanted=reference.context.getImageData(0,0,size,size).data;
      let difference=0,holes=0;
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        if(Math.abs(x-size/2)>4&&Math.abs(y-size/2)>4)continue;
        const i=(y*size+x)*4;
        if(actual[i+3]!==255)holes++;
        for(let c=0;c<3;c++)difference=Math.max(difference,Math.abs(actual[i+c]-wanted[i+c]));
      }
      return {difference,holes,canvas};
    }
    const coastal=joins(render),inland=joins(renderInland);
    return {differences:[coastal.difference,inland.difference],holes:coastal.holes+inland.holes,image:coastal.canvas.toDataURL()};
  });
  const capture=info.outputPath('shoreline-chunk-joins.png');
  await fs.writeFile(capture,Buffer.from(result.image.split(',')[1],'base64'));
  await info.attach('shoreline-chunk-joins',{path:capture,contentType:'image/png'});
  expect(result.holes).toBe(0);
  for(const difference of result.differences)expect(difference,JSON.stringify(result.differences)).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

test('outdoor ground retains its blends when an intermediate canvas draw is lost',async({page})=>{
  const f=await scene(page);
  await f.waitForFunction(()=>['deep','shallow','beach','dry','meadow','lush','forest','rock','trail','desert'].every(name=>Scene.debug().gpat(name)));
  // Surveyed Tallyport chunks cover a grass/trail seam, a beach, and a rocky biome boundary.
  const surveyed=[[314,929],[354,897],[328,985]];
  const mismatches=await f.evaluate(surveyed=>{
    Scene.pause();
    const {world,CS,TS,paintGround}=Scene.debug(),side=CS*TS;
    const points=surveyed.map(([x,y])=>Geography.fromTownSurvey(1,x,y));
    function render([x,y]){
      const canvas=Object.assign(document.createElement('canvas'),{width:side,height:side});
      const ctx=canvas.getContext('2d');
      const left=Math.floor(x/CS)*CS,top=Math.floor(y/CS)*CS;
      ctx.translate(-left*TS,-top*TS);
      if(!paintGround(world,ctx,left,top))throw Error('Reported ground is missing art');
      return ctx.getImageData(0,0,side,side).data;
    }
    const reference=points.map(render);
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,masked=new WeakSet();
    try{
      proto.drawImage=function(image,...args){
        if(this.globalCompositeOperation==='destination-in')masked.add(this.canvas);
        if(!masked.has(image))return draw.call(this,image,...args);
      };
      return points.map((p,index)=>render(p).some((v,i)=>v!==reference[index][i]));
    }finally{proto.drawImage=draw;}
  },surveyed);
  expect(mismatches).toEqual([false,false,false]);
  const key=await f.evaluate(([sx,sy])=>{
    const {world,CS}=Scene.debug(), [x,y]=Geography.fromTownSurvey(1,sx,sy);
    const left=Math.floor(x/CS)*CS,top=Math.floor(y/CS)*CS,key=top/CS*1000+left/CS;
    const paint=TerrainEdges.paintMask;
    TerrainEdges.paintMask=function(g,x0,y0,...rest){
      if(x0===left&&y0===top)throw Error('Interrupted ground paint');
      return paint(g,x0,y0,...rest);
    };
    window.restoreGroundPaint=()=>{TerrainEdges.paintMask=paint;};
    world.chunks.delete(key);
    Scene.resume();Scene.hop(x,y);
    return key;
  },surveyed[0]);
  await f.waitForFunction(key=>!!Scene.debug().world.chunks.get(key)?.retryAt,key);
  await f.evaluate(()=>window.restoreGroundPaint());
  await f.waitForFunction(key=>!!Scene.debug().world.chunks.get(key)?.tx,key);
});

test('town construction fits the character while Aldermoot retains its original plaza tiles',async({page})=>{
  const f=await scene(page);
  const surfaces=[['cobble',.20,.20],['planks',.55,.22],['quay',.65,.65],['pier',.75,.55],['plaza',1,1]];
  await f.waitForFunction(surfaces=>surfaces.every(([name])=>Scene.debug().gpat(name)),surfaces);
  const mismatches=await f.evaluate(async surfaces=>{
    const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}).getContext('2d');
    const failures=[];
    for(const [name,sx,sy] of surfaces){
      const entry=WorldArt.at[name],image=new Image();
      image.src='art/'+(entry?.f||'g/'+name+'.webp');
      await image.decode();
      const [x,y,w,h]=entry?.r||[0,0,image.width,image.height];
      const source=canvas(w,h);
      source.drawImage(image,x,y,w,h,0,0,w,h);
      const actual=canvas(96,96),expected=canvas(96,96);
      const original=expected.createPattern(entry?source.canvas:image,'repeat');
      original.setTransform(new DOMMatrix().scale(sx,sy));
      for(const [g,pattern] of [[expected,original],[actual,Scene.debug().gpat(name)]]){
        g.translate(-173,-89);
        g.fillStyle=pattern;g.fillRect(173,89,96,96);
      }
      const before=expected.getImageData(0,0,96,96).data,after=actual.getImageData(0,0,96,96).data;
      if(after.some((v,i)=>Math.abs(v-before[i])>2))failures.push(name);
    }
    return failures;
  },surfaces);
  expect(mismatches).toEqual([]);
});

async function stageRegionalHunt(page, { onlyHunter = false, clearContact = false } = {}) {
  await require('./dev-helper').open(page);
  await page.evaluate(()=>Dev.teleport({region:1}));
  await page.waitForFunction(()=>__bw.A.adventurers?.people);
  await page.evaluate(onlyHunter=>{
    const {map,adventurers}=Scene.debug(), [x,y]=Scene.pos();
    const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[x+dx,y+dy]).find(([nx,ny])=>{
      const i=ny*map.w+nx;
      return !map.solid[i]&&!map.occ.has(i)&&map.t[i]!==4;
    });
    if(!at)throw Error('No place to stage the regional hunter');
    const people=__bw.A.adventurers.people, hunter=people[4];
    // The expanded town can put the scheduled hunter outside the first view.
    // Keep the staged actor nearby until the hunt lane is ready.
    if(onlyHunter)for(const traveler of people)traveler.wait=Math.max(traveler.wait,60);
    Object.assign(hunter,{scene:0,at,hunt:0,wait:Math.max(hunter.wait,60)});
    const actor=adventurers?.actors.get(hunter.id);
    if(actor)Scene.hallMove(actor,...at);
  },onlyHunter);
  await page.waitForFunction(()=>Scene.debug().adventurers?.actors.get(4)?.rendered);
  if(clearContact)await page.waitForFunction(()=>Scene.find(e=>e.kind==='farmplant'&&e.r===1));
  return page.evaluate(clearContact=>{
    const {map:m,adventurers:view}=Scene.debug(), hunter=view.actors.get(4), a=hunter.adventurer;
    const rt=view.runtime.get(a.id);
    for(const e of m.ents)if(e.kind==='mon')e.agg=e.wander=0;
    const contactPatches=clearContact?m.ents.filter(e=>e.kind==='farmplant'&&e.r===1):[];
    for(const camp of m.terr.filter(c=>c.r===1&&c.name!=='The Green')){
      const foes=m.ents.filter(e=>{
        if(e.kind!=='mon'||e.terr!==camp||e.dead||e.dying!=null||e.npcHunter) return false;
        const profile=Dungeons.combatProfile(e);
        return profile.hostile&&!profile.special&&profile.diff<=rt.look.skill+8;
      });
      if(foes.length<2)continue;
      for(let y=camp.y-6;y<=camp.y+6;y++)for(let x=camp.x-6;x<=camp.x+6;x++){
        const lane=[[0,0],[1,0],[2,0],[3,0],[4,0],[2,1],[1,1],[0,1]];
        if(clearContact)lane.push([1,2]);
        if(!lane.every(([dx,dy])=>!m.solid[(y+dy)*m.w+x+dx]&&!m.occ.has((y+dy)*m.w+x+dx)))continue;
        // Wild plants have no collision footprint but can claim the nearest-contact button.
        if(contactPatches.some(e=>Math.hypot(e.x-x-1,e.y-y-1)<=InteractionRules.reach))continue;
        Scene.hop(x+1,y+1);
        Scene.hallMove(hunter,x,y);
        Scene.hallMove(foes[0],x+4,y);
        foes[0].npcHunter=hunter;
        for(const foe of foes.slice(1))foe.busy=1;
        const leader=m.cartography.named.get('town1').at;
        a.at=[x,y];a.leg=0;a.hunt=0;a.wait=0;a.returning=false;
        rt.path=null;
        rt.route=[{scene:0,at:[x+3,y],action:'pass'},{scene:0,at:[x+3,y],action:'hunt',target:camp},
          {scene:0,at:leader,action:'rest'}];
        Scene.combatFacts(foes[0]);
        foes[0].combat.hp=30;
        __bw.S.pages.h1=1;
        __bw.S.path='thief';
        window.hunt={hunter,a,foes,rt,x,y};
        return {name:hunter.name,kills:__bw.S.stats.kills};
      }
    }
    throw Error('Missing clear regional hunting lane');
  },clearContact);
}

test('regional adventurers ride, fight, settle a death and replace the fallen life',async({page},info)=>{
  const errors=observeErrors(page);
  const start=await stageRegionalHunt(page);
  await page.waitForFunction(()=>hunt.hunter.wd>.05&&hunt.hunter.mounted&&hunt.hunter.rendered);
  await screenshot(page,info,'mounted-adventurer');
  await page.waitForFunction(()=>hunt.foes[0].combat.hp<30);
  await screenshot(page,info,'adventurer-in-battle');
  await page.waitForFunction(()=>hunt.foes[0].dead&&hunt.a.event?.kind==='collected');
  await page.evaluate(()=>{
    const {hunter,a,foes,rt,x,y}=hunt, foe=foes[1];
    Scene.hallMove(hunter,x+1,y);Scene.hallMove(foe,x+2,y);
    Scene.endChase(foe);
    // The previous hunt may already have advanced to the return leg.
    a.at=[x+1,y];a.leg=1;a.wait=0;a.returning=false;
    a.hunt=30;a.hp=2;a.mana=0;
    rt.path=null;
    rt.look.hp=6;
    hunter.rest=0;hunter.toCollect=null;hunter.quarry=foe;
    foe.npcHunter=hunter;foe.busy=0;foe.returning=false;
    hunter.nextHit=40;hunter.nextCounter=0;
  });
  await page.waitForFunction(()=>hunt.hunter.dead);
  expect(await page.evaluate(()=>({
    fallen:hunt.hunter.kind,monsterAlive:!hunt.foes[1].dead,kills:__bw.S.stats.kills,
    gold:hunt.hunter.loot.gold,spent:hunt.a.wait>170
  }))).toEqual({fallen:'corpse',monsterAlive:true,kills:start.kills,gold:await page.evaluate(()=>hunt.a.purse),spent:true});
  await page.evaluate(()=>{hunt.a.wait=0;});
  await page.waitForFunction(()=>__bw.A.adventurers.people[hunt.a.id].life===hunt.a.life+1);
  expect(await page.evaluate(()=>__bw.A.adventurers.people[hunt.a.id].theft)).toBeFalsy();
  if(info.project.name==='phone-chromium'){
    await page.setViewportSize({width:390,height:720});
    await expect(page.locator('#stage canvas.game')).toBeVisible();
    await page.locator('#minimap').tap({trial:true});
    await screenshot(page,info,'adventurers-phone-portrait');
  }
  expect(errors).toEqual([]);
});

test('a learned Steal keeps its slot and leaves Bag reachable at either distance',async({page},info)=>{
  await stageRegionalHunt(page,{onlyHunter:true});
  const steal=page.locator('#combat-bar [data-id=steal]'),bag=page.locator('#nav').getByRole('button',{name:'Bag',exact:true});
  await expect(steal).toBeVisible();
  await expect(steal).toHaveAttribute('aria-disabled','true');
  await page.evaluate(()=>{
    const {x,y}=hunt;
    const [id]=Dev.spawn({monster:'b401'});
    const foe=Scene.find(e=>e.id===id);
    foe.agg=foe.wander=0; foe.unseen=true;
    hunt.theftMark=foe;
    Scene.hallMove(foe,x+4,y);
    __bw.Combat.selectTarget(foe);
  });
  for(const [width,height] of info.project.use.hasTouch?[[390,720],[844,390],[667,375],[568,320]]:[[1280,800]]){
    await page.setViewportSize({width,height});
    await expect(steal).toHaveAccessibleName(/Move within range/);
    await bag.click({trial:true});
    const before=await steal.boundingBox(),navBefore=await bag.boundingBox();
    await page.evaluate(()=>Scene.hallMove(hunt.theftMark,hunt.x+2,hunt.y+1));
    await expect(steal).toHaveAttribute('aria-disabled','false');
    expect(await steal.boundingBox()).toEqual(before);
    expect(await bag.boundingBox()).toEqual(navBefore);
    await bag.click();
    const bagPage=registeredPage(page,'bag.items');
    await expect(bagPage).toBeVisible();
    await closeRegisteredPage(bagPage);
    await page.evaluate(()=>Scene.hallMove(hunt.theftMark,hunt.x+4,hunt.y));
    await expect(steal).toHaveAttribute('aria-disabled','true');
    await screenshot(page,info,'thief-action-rail-'+width);
  }
});

test('selected civilian explains unavailable Steal and replaces the previous creature target',async({page},info)=>{
  await stageRegionalHunt(page,{onlyHunter:true});
  const {resident,foeId}=await page.evaluate(()=>{
    const {x,y,hunter,a,foes}=hunt;
    const person=Scene.find(e=>e.kind==='folk'&&e.r===1&&!e.venueFloor&&!e.shipPerson);
    if(!person)throw Error('Missing Tallyport resident');
    // Hold the fixture's background hunt so its moving rat cannot cover the
    // resident with a combat nameplate during the native tap.
    Scene.hallMove(hunter,x+4,y+1);
    a.at=[x+4,y+1];a.wait=60;a.hunt=0;
    hunter.quarry=null;
    foes[0].npcHunter=null;foes[0].busy=1;
    person.wander=0;Scene.hallMove(person,x+1,y);
    const [id]=Dev.spawn({monster:'b401'});
    const foe=Scene.find(e=>e.id===id);
    // Keep the selected bandit in theft range, clear of the civilian’s
    // projected silhouette and the nameplate above it on both layouts.
    foe.agg=foe.wander=0;
    Scene.hallMove(foe,x,y+1);foe.unseen=true;
    if(!__bw.Combat.selectTarget(foe)||!__bw.Combat.descriptor('steal').ready)throw Error('Initial creature needs a valid theft opening');
    return {resident:person.name,foeId:id};
  });
  const contact=page.locator('#world-contact');
  await expect(contact).toContainText(resident);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const point=await page.evaluate(({name,foeId})=>{
    const {cam,zoom,interactionTarget:e}=Scene.debug();
    if(e?.name!==name||!e.rendered)throw Error('The visible civilian must remain in contact');
    if(!__bw.Combat.selected(Scene.find(e=>e.id===foeId)))throw Error('The creature must stay selected until the resident tap');
    const r=e.rendered;
    return {x:(r.headX-cam.x)*zoom,y:((r.topY+r.bottomY)/2-cam.y)*zoom};
  },{name:resident,foeId});
  const stage=page.locator('#stage');
  if(info.project.use.hasTouch)await stage.tap({position:point});else await stage.click({position:point});
  const dialogue=registeredPage(page,'dialogue.story');
  await expect(dialogue.getByRole('heading',{name:resident,exact:true})).toBeVisible();
  expect(await page.evaluate(({name,foeId})=>{
    const person=Scene.debug().interactionTarget, foe=Scene.find(e=>e.id===foeId);
    return person?.name===name&&__bw.Combat.contactIs(person)&&!__bw.Combat.selected(foe);
  },{name:resident,foeId})).toBe(true);
  const steal=page.locator('#combat-bar [data-id=steal]');
  await expect(steal).toBeVisible();
  await expect(steal).toHaveAccessibleName('Steal from '+resident+' · No purse to lift.');
  await expect(steal).toContainText('No purse to lift.');
  await expect(steal).toHaveAttribute('aria-disabled','true');
  await screenshot(page,info,'civilian-steal-unavailable');
  if(!info.project.use.hasTouch){
    await page.setViewportSize({width:390,height:720});
    await expect(dialogue.getByRole('heading',{name:resident,exact:true})).toBeInViewport({ratio:1});
    await expect(dialogue.getByRole('button',{name:'Close',exact:true})).toBeInViewport({ratio:1});
    await screenshot(page,info,'civilian-conversation-narrow');
  }
  await closeRegisteredPage(dialogue);
  await expect(steal).toBeInViewport({ratio:1});
  await expect(steal).toHaveAccessibleName('Steal from '+resident+' · No purse to lift.');
  const bounds=await steal.boundingBox(),cx=bounds.x+bounds.width/2,cy=bounds.y+bounds.height/2;
  if(info.project.use.hasTouch)await page.touchscreen.tap(cx,cy);else await page.mouse.click(cx,cy);
  await expect(page.locator('#toast')).toContainText('No purse to lift.');
  expect(await page.evaluate(()=>__bw.F)).toBeNull();
});

for(const catches of [false,true])test('regional adventurer '+(catches?'catches the thief':'loses real cargo')+' and gives chase',async({page},info)=>{
  const errors=observeErrors(page);
  await stageRegionalHunt(page,{onlyHunter:true,clearContact:true});
  const initial=await page.evaluate(()=>{
    const {hunter,a,foes,x,y}=hunt;
    Scene.hallMove(hunter,x+1,y);
    Scene.hop(x+1,y+2);
    a.at=[x+1,y];a.hunt=30;hunter.rest=100;hunter.quarry=null;
    hunter.npcFacing=0;hunter.dir='f';
    a.bag=[{key:'hide',n:2}];a.purse=20;
    foes[0].busy=1;
    __bw.S.gold=40;
    return {name:hunter.name,approach:[x+1,y+1],gold:__bw.S.gold,steals:__bw.S.stats.steals,hides:__bw.S.mats.hide||0,hp:__bw.S.hp};
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const inReach=()=>Number.isFinite(Scene.debug().interactionDistance(hunt.hunter));
  expect(await page.evaluate(inReach)).toBe(false);
  await require('./movement').drivePath(page,[initial.approach],false);
  await expect.poll(()=>page.evaluate(inReach)).toBe(true);
  const dialogue=registeredPage(page,'town.rivals');
  const openContact=async()=>{
    const point=await page.evaluate(()=>{
      const {cam,zoom,interactionDistance}=Scene.debug(), e=hunt.hunter, r=e.rendered;
      if(!r||!Number.isFinite(interactionDistance(e)))throw Error('The adventurer must be visible and in talking range');
      return {x:(r.headX-cam.x)*zoom,y:((r.topY+r.bottomY)/2-cam.y)*zoom};
    });
    const stage=page.locator('#stage');
    if(info.project.use.hasTouch)await stage.tap({position:point});else await stage.click({position:point});
    await expect(dialogue.getByRole('heading',{name:initial.name,exact:true})).toBeVisible();
    expect(await page.evaluate(()=>__bw.Combat.contactIs(hunt.hunter))).toBe(true);
  };
  await openContact();
  const steal=page.locator('#combat-bar [data-id=steal]');
  await expect(dialogue.getByRole('button',{name:/steal/i})).toHaveCount(0);
  await expect(steal).toHaveAttribute('aria-disabled','true');
  await expect(steal).toHaveAccessibleName('Steal from '+initial.name+' · Hide or approach from behind.');
  await closeRegisteredPage(dialogue);
  await page.evaluate(()=>{hunt.hunter.quarry=hunt.foes[0];});
  await openContact();
  await expect(steal).toHaveAccessibleName('Steal from '+initial.name);
  await expect(steal).toHaveAttribute('aria-disabled','false');
  await screenshot(page,info,'selected-adventurer-steal');
  await closeRegisteredPage(dialogue);
  await expect(steal).toHaveAccessibleName('Steal from '+initial.name);
  await steal.click({timeout:10000});
  expect(await page.evaluate(()=>__bw.F.ent===hunt.hunter)).toBe(true);
  const combat=registeredPage(page,'combat');
  if(!catches)await combat.locator('[data-menu-action="combat.prize"]').click();
  await screenshot(page,info,catches?'caught-adventurer-setup':'carried-hide-theft');
  await combat.locator('textarea').fill(catches?'SELECT -99 AS wrong':await page.evaluate(()=>__bw.F.task.sql));
  await page.evaluate(catches=>{window.theftRandom=Math.random;Math.random=()=>catches?.99:.01;},catches);
  await combat.locator('[data-menu-action="combat.submit"]').click();
  const result=registeredPage(page,'combat.details');
  await expect(result).toContainText(catches?'Caught':'Prize lifted');
  await page.evaluate(()=>{Math.random=window.theftRandom;});
  expect(await page.evaluate(()=>({
    gold:__bw.S.gold,steals:__bw.S.stats.steals,hides:__bw.S.mats.hide||0,spent:hunt.a.theft,
    cargo:hunt.a.bag.length,target:hunt.a.pursuit?.uid===__bw.S.uid
  }))).toEqual({gold:initial.gold+(catches?-5:10),steals:initial.steals+(catches?0:1),
    hides:initial.hides+(catches?0:2),spent:true,cargo:catches?1:0,target:true});
  await result.locator('[data-menu-action="combat.finish"]').click();
  await page.waitForFunction(hp=>hunt.hunter.npcRun&&__bw.S.hp<hp,initial.hp);
  await screenshot(page,info,'adventurer-retaliation');
  await page.evaluate(()=>{hunt.a.pursuit.until=__bw.A.adventurers.clock;});
  await page.waitForFunction(()=>!hunt.a.pursuit&&!hunt.hunter.npcRun&&hunt.a.returning);
  expect(errors).toEqual([]);
});

test('regional adventurer takes reciprocal stairs with the same equipment, wounds and cargo',async({page})=>{
  const errors=observeErrors(page);
  await require('./dev-helper').open(page);
  await page.evaluate(()=>Dev.teleport({region:1,dungeon:0}));
  await page.waitForFunction(()=>Scene.debug().adventurers?.map===Scene.debug().map&&Scene.debug().adventurers.runtime.has(13));
  const before=await page.evaluate(()=>{
    const {map:m,adventurers:view}=Scene.debug(), portal=m.ents.find(e=>e.kind==='dtravel'&&e.to===1);
    const hunter=view.roster.people[13], rt=view.runtime.get(hunter.id);
    if(!rt)throw Error('Adventurer route has not initialized');
    for(const e of m.ents)if(e.kind==='mon')e.agg=e.wander=0;
    const approach=portal.flight.landing.map(Math.round);
    const clear=([x,y])=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x);
    const start=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[approach[0]+dx,approach[1]+dy])
      .find(at=>clear(at)&&DungeonDiagonal.sameFloorStep(m.layout.flights,at,approach));
    if(!start)throw Error('No adjacent traveler approach to the measured flight');
    const camera=[[2,0],[-2,0],[0,2],[0,-2]]
      .map(([dx,dy])=>[approach[0]+dx,approach[1]+dy])
      .find(at=>clear(at)&&DungeonDiagonal.sameFloorStep(m.layout.flights,at,approach));
    if(!camera)throw Error('No safe player overlook beside the traveler flight');
    Scene.hop(...camera);
    hunter.scene=1;hunter.leg=0;hunter.at=start;
    hunter.wait=0;hunter.hunt=0;hunter.hp=42;hunter.bag=[{key:'hide',n:2}];
    rt.path=null;
    rt.route=[{scene:1,at:approach,action:'stairs',portal,next:2},
      {scene:2,at:portal.arrival.map(Math.round),action:'look'}];
    return {id:hunter.id,name:rt.look.name,gear:rt.look.gear,portal:portal.id,
      arrival:portal.arrival.map(Math.round)};
  });
  // Check the arrival before the player occupies that landing. The rendered
  // traveler can take the next clear cell when the two arrive together.
  const landing=await page.waitForFunction(id=>{
    const traveler=__bw.A.adventurers.people[id];
    return traveler.scene===2&&traveler.event?.kind==='stairs'&&traveler.at;
  },before.id);
  expect(await landing.jsonValue()).toEqual(before.arrival);
  await landing.dispose();
  await require('./dungeon-helper').crossDoor(page,before.portal,{fixture:true});
  await page.waitForFunction(id=>Scene.debug().map.f===1&&Scene.debug().adventurers?.actors.get(id)?.rendered,before.id);
  expect(await page.evaluate(id=>{
    const e=Scene.debug().adventurers.actors.get(id);
    return {name:e.name,gear:e.carried,hp:e.adventurer.hp,bag:e.adventurer.bag};
  },before.id)).toEqual({name:before.name,gear:before.gear,hp:42,bag:[{key:'hide',n:2}]});
  expect(errors).toEqual([]);
});

test('regional adventurer and hero cannot share a monster target',async({page})=>{
  const errors=observeErrors(page);
  await stageRegionalHunt(page,{onlyHunter:true});
  const mark=await page.evaluate(()=>{
    const {hunter,a,foes,rt,x,y}=hunt,foe=foes[0];
    foe.npcHunter=null;
    Scene.hallMove(hunter,x+2,y);
    a.at=[x+2,y];a.leg=1;a.wait=0;a.hunt=40;
    hunter.rest=0;hunter.quarry=null;rt.path=null;
    if(!Scene.combatTarget(foe.id))throw Error('Could not select the hero’s target');
    if(!Scene.combatEngage(foe))throw Error('Could not engage the hero’s target');
    return {id:foe.id,hp:foe.combat.hp,start:__bw.A.adventurers.clock};
  });
  await page.waitForFunction(start=>__bw.A.adventurers.clock>=start+2,mark.start);
  expect(await page.evaluate(()=>({
    npcOwner:!!hunt.foes[0].npcHunter,hp:hunt.foes[0].combat.hp,
    playerOwns:__bw.Combat.selected(hunt.foes[0])
  }))).toEqual({npcOwner:false,hp:mark.hp,playerOwns:true});
  await page.evaluate(()=>{
    const [creature,other]=hunt.foes;
    Scene.endChase(creature);
    creature.combat.phase='idle';creature.returning=false;
    other.agg=0;
    if(!Scene.combatTarget(other.id))throw Error('Could not switch the hero’s target');
  });
  await page.waitForFunction(()=>hunt.foes[0].npcHunter===hunt.hunter);
  const creaturePlate=page.locator(`button[data-creature-id="${mark.id}"]`);
  await expect(creaturePlate).toBeVisible();
  await creaturePlate.click();
  await expect(page.locator('#toast')).toContainText('An adventurer is already fighting this creature.');
  expect(await page.evaluate(()=>({
    marked:__bw.Combat.selected(hunt.foes[0]),npcOwns:hunt.foes[0].npcHunter===hunt.hunter,open:!!__bw.F
  }))).toEqual({marked:false,npcOwns:true,open:false});
  expect(errors).toEqual([]);
});

test('the active guide body stays tappable beside a sign while her name remains visible',async({page},info)=>{
  const errors=observeErrors(page);
  await require('./dev-helper').open(page);
  const signAt=await page.evaluate(()=>{
    // Face the sign from its clear north side, away from the nursery traffic.
    const {world,movementTile,movementClear}=Scene.debug();
    const sign=world.ents.find(e=>e.kind==='roadsign'&&e.r===1&&e.name==='Architect directions');
    if(!sign)throw Error('Missing Tallyport Architect directions sign');
    const x=sign.x,y=sign.y-1,i=y*world.w+x;
    if(world.t[i]===4||movementTile(x,y)||!movementClear(x,y,x,y))
      throw Error('Blocked north approach to the directions sign');
    Dev.teleport({region:1,x,y});
    __bw.S.gd=4;__bw.S.tut=3;
    __bw.S.firstDay={version:1,stage:'meet',gulls:3};
    return [sign.x,sign.y];
  });
  // Keep the player stationary beyond the former five-second timeout.
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await page.evaluate(([x,y])=>{
    const guide=Scene.guidePut(x,y);
    if(!guide)throw Error('Missing Tamsin beside the directions sign');
    Scene.hallMove(guide,x,y);
  },signAt);
  await page.waitForFunction(()=>Scene.guideEnt()?.rendered);
  const plate=page.locator('#npc-nameplates').getByRole('button',{name:'Tamsin',exact:true});
  await expect(plate).toBeVisible();
  await page.waitForTimeout(5300);
  await expect(plate).toBeVisible();
  const dialogue=registeredPage(page,'dialogue.story');
  await expect(dialogue).toHaveCount(0);
  await expect(page.locator('#world-contact')).toHaveAccessibleName('Architect directions');
  const point=await page.evaluate(()=>{
    const r=Scene.guideEnt().rendered,{cam,zoom}=Scene.debug();
    return {x:(r.headX-cam.x)*zoom,y:((r.topY+r.bottomY)/2-cam.y)*zoom};
  });
  const stage=page.locator('#stage');
  if(info.project.use.hasTouch)await stage.tap({position:point});else await stage.click({position:point});
  const choices=page.getByRole('region',{name:'Talk to whom?',exact:true});
  if(await choices.getByRole('heading',{name:'Talk to whom?',exact:true}).isVisible())
    await choices.getByRole('button',{name:'Tamsin',exact:true}).click();
  await expect(dialogue.getByRole('heading',{name:'Tamsin',exact:true})).toBeVisible();
  await closeRegisteredPage(dialogue);
  await expect(plate).toBeVisible();
  const sign=await page.waitForFunction(()=>{
    if(!Scene.debug().viewSettled)return false;
    const label=Scene.debug().labels.find(({e})=>e.kind==='roadsign'&&e.name==='Architect directions');
    return label&&{x:label.x,y:label.y-4};
  });
  const caption=await sign.jsonValue();await sign.dispose();
  if(info.project.use.hasTouch)await stage.tap({position:caption});else await stage.click({position:caption});
  await expect(registeredPage(page,'map.location').getByRole('heading',{name:'Architect directions',exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});

test('the active guide stays tappable when a town resident overlaps her',async({page})=>{
  const errors=observeErrors(page);
  await require('./dev-helper').open(page);
  await page.evaluate(()=>Dev.teleport({region:1}));
  const spot=await page.evaluate(()=>{
    const {map}=Scene.debug(), resident=map.ents.find(e=>e.kind==='folk'&&e.r===1);
    const [x,y]=Scene.pos();
    const offset=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>
      !map.solid[(y+dy)*map.w+x+dx]&&!map.occ.has((y+dy)*map.w+x+dx));
    if(!resident||!offset)throw Error('Missing clear guide interaction setup');
    const at=[x+offset[0],y+offset[1]], guide=Scene.guidePut(...at);
    if(!guide)throw Error('Missing Tamsin');
    delete __bw.S.firstDay;
    __bw.S.gd=11;
    __bw.S.tut=2;
    resident.wander=0;
    Scene.hallMove(guide,...at);
    Scene.hallMove(resident,...at);
    return at;
  });
  await page.waitForFunction(()=>!Scene.debug().map.pending);
  // Dismiss Tamsin's automatic fishing invitation before tapping the overlap.
  const dialogue=registeredPage(page,'dialogue.story');
  await expect(dialogue.getByRole('heading',{name:'Tamsin',exact:true})).toBeVisible();
  await closeRegisteredPage(dialogue);
  await expect(page.locator('#world-contact')).toBeVisible();
  const click=await page.evaluate(([x,y])=>{
    const {cam,zoom}=Scene.debug();
    const box=document.querySelector('#stage').getBoundingClientRect();
    const [sx,sy]=Scene.projectGround(x+.5,y+.5);
    return {x:box.left+sx,y:box.top+sy};
  },spot);
  await page.mouse.click(click.x,click.y);
  const choices=page.getByRole('region',{name:'Talk to whom?',exact:true});
  await expect(choices.getByRole('heading',{name:'Talk to whom?',exact:true})).toBeVisible();
  await choices.getByRole('button',{name:'Tamsin',exact:true}).click();
  await expect(dialogue.getByRole('heading',{name:'Tamsin',exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});
