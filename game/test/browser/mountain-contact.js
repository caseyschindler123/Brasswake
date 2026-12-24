const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot } = require('./flow');
const { drivePath } = require('./movement');

async function surface(page) {
  await page.goto('/__visual?scene=tallyport&rock_audit=1&ready=input');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const coach=frame.locator('[data-a=coachok]');
  if(await coach.isVisible())await coach.click();
  return frame;
}

// Measure the hero's contribution to the final composited pixels. A correct
// sprite call and a changing position can both pass behind an opaque mountain.
function playerPixels() {
  const {draw,P,TS,zoom,heroPaintImage}=Scene.debug();
  const canvases=document.querySelectorAll('canvas.game');
  if(canvases.length!==1)throw Error('Expected exactly one world rendering canvas');
  const g=canvases[0].getContext('2d');
  const [x,y]=Scene.projectGround(P.fx+.5,P.fy+.5).map(n=>Math.round(n*TS/16/zoom));
  const capture=()=>g.getImageData(x-12,y-54,24,60).data;
  const original=g.drawImage,clock=performance.now,at=performance.now();
  try {
    performance.now=()=>at;
    draw();
    const withHero=capture();
    let removed=0;
    g.drawImage=function(image,...args){
      if(image===heroPaintImage()){removed++;return;}
      return original.call(this,image,...args);
    };
    draw();
    const without=capture();
    let visible=0;
    for(let i=0;i<withHero.length;i+=4){
      const delta=Math.abs(withHero[i]-without[i])+Math.abs(withHero[i+1]-without[i+1])+
        Math.abs(withHero[i+2]-without[i+2]);
      if(delta>24)visible++;
    }
    return {fx:P.fx,fy:P.fy,removed,visible};
  } finally {
    performance.now=clock;
    g.drawImage=original;
    draw();
  }
}

function rangePixels({asset,points}) {
  const {draw,TS,zoom,world}=Scene.debug(),audit=world.rockAudit;
  const g=document.querySelector('canvas.game').getContext('2d');
  const samples=points.map(([x,y])=>Scene.projectGround(x+.5,y+.5)
    .map(v=>Math.round(v*TS/16/zoom)));
  const capture=()=>samples.map(([x,y])=>g.getImageData(x-2,y-2,5,5).data);
  const clock=performance.now,at=clock.call(performance);
  const previous=audit.maskedRange,previousDraws=audit.rangeDraws;
  const kind=Number(asset.slice(1));
  try {
    performance.now=()=>at;
    audit.rangeDraws=new Map();
    draw();
    const draws=audit.rangeDraws.get(kind)||0;
    const before=capture();
    // Mask both production passes, including the shaded relief and any
    // color beneath its stone sample. Compare the final composited pixels.
    audit.maskedRange=kind;
    draw();
    const after=capture();
    const covered=before.map((pixels,i)=>{
      let count=0;
      for(let j=0;j<pixels.length;j+=4){
        const delta=Math.abs(pixels[j]-after[i][j])+Math.abs(pixels[j+1]-after[i][j+1])+
          Math.abs(pixels[j+2]-after[i][j+2]);
        if(delta>24)count++;
      }
      return count;
    });
    return {draws,covered};
  } finally {
    audit.maskedRange=previous;
    audit.rangeDraws=previousDraws;
    performance.now=clock;
    // Leave the real artwork on the canvas for the following screenshot.
    draw();
  }
}

async function enter(frame,at,region) {
  await frame.evaluate(({at,region})=>{
    for(const e of Scene.debug().world.ents)if(e.inst){e.agg=0;e.alert=0;}
    Scene.load(at,region);
  },{at,region});
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(at);
}

async function push(frame,heading,check) {
  const mouse=frame.page().mouse;
  const stick=frame.locator('.movement-joystick');
  await expect(stick).toHaveAttribute('aria-disabled','false');
  const box=await stick.boundingBox();
  const [dx,dy]=await frame.evaluate(d=>Scene.projectHeading(...d),heading);
  const x=box.x+box.width/2,y=box.y+box.height/2;
  await mouse.move(x,y);
  try {
    await mouse.down();
    await mouse.move(x+dx*box.width*.42,y+dy*box.height*.42);
    return await check();
  } finally { await mouse.up(); }
}

test('Cinderwick range leaves the eastbound run visible',async({page},info)=>{
  const errors=observeErrors(page),frame=await surface(page);
  await enter(frame,[252,1372],5);
  const path=Array.from({length:27},(_,i)=>[253+i,1372]);
  expect(await frame.evaluate(path=>path.every(([x,y])=>{
    const {world:m,movementTile}=Scene.debug();
    return m.forageReach[y*m.w+x]&&!movementTile(x,y);
  }),path)).toBe(true);
  const middle=await push(frame,[1,0],async()=>{
    await frame.waitForFunction(()=>Scene.debug().P.fx>=264.5);
    return frame.evaluate(playerPixels);
  });
  await screenshot(page,info,'cinderwick-range-run');
  await drivePath(frame,path.filter(([x])=>x>Math.round(middle.fx)));
  expect(await frame.evaluate(()=>Scene.pos())).toEqual([279,1372]);
  await info.attach('mountain-visibility',{body:JSON.stringify(middle),contentType:'application/json'});
  expect(middle.fx).toBeLessThan(266);
  expect(middle.fy).toBeCloseTo(1372,2);
  expect(middle.removed).toBe(1);
  expect(middle.visible,JSON.stringify(middle)).toBeGreaterThan(100);
  expect(errors).toEqual([]);
});

test('Highwatch stops at the painted east flank and leaves the retreat open',async({page},info)=>{
  const errors=observeErrors(page),frame=await surface(page);
  await enter(frame,[1815,355],7);
  const stop=await push(frame,[0,-1],async()=>{
    await frame.waitForFunction(()=>Scene.debug().P.fy<351.7);
    await page.waitForTimeout(400);
    return frame.evaluate(playerPixels);
  });
  await screenshot(page,info,'highwatch-east-stop');
  await info.attach('mountain-visibility',{body:JSON.stringify(stop),contentType:'application/json'});
  expect(stop.fx).toBeCloseTo(1815,2);
  expect(stop.fy).toBeCloseTo(351.66,4);
  expect(stop.removed).toBe(1);
  expect(stop.visible,JSON.stringify(stop)).toBeGreaterThan(100);
  await drivePath(frame,[[1815,353],[1815,354],[1815,355]]);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual([1815,355]);
  expect(errors).toEqual([]);
});

test('Highwatch west flank reveals the runner behind the crest without hiding the approach',async({page},info)=>{
  const errors=observeErrors(page),frame=await surface(page);
  await enter(frame,[1783,371],7);
  const before=await frame.evaluate(playerPixels);
  const stop=await push(frame,[0,-1],async()=>{
    await frame.waitForFunction(()=>Scene.debug().P.fy<365.7);
    await page.waitForTimeout(400);
    return frame.evaluate(playerPixels);
  });
  await screenshot(page,info,'highwatch-west-crest');
  await frame.evaluate(()=>Scene.showBlocked(true));
  await screenshot(page,info,'highwatch-west-blocked');
  await frame.evaluate(()=>Scene.showBlocked(false));
  expect(stop.fx).toBeCloseTo(1783,2);
  expect(stop.fy).toBeCloseTo(365.66,4);
  for(const sample of [before,stop]){
    expect(sample.removed).toBe(1);
    expect(sample.visible,JSON.stringify(sample)).toBeGreaterThan(100);
  }
  expect(errors).toEqual([]);
});

test('the Highwatch terrain boulder stays behind the player at fractional contact',async({page},info)=>{
  const errors=observeErrors(page),frame=await surface(page);
  // Same fixed terrain approach as the world-travel check. A randomly
  // placed gathering node must not replace the boulder under test.
  await frame.evaluate(()=>{
    const {world:m}=Scene.debug();
    for(const y of [446,447]){
      const node=m.occ.get(y*m.w+1591);
      if(node?.kind==='node'&&node.terr)Scene.kill(node);
    }
  });
  await enter(frame,[1591,447],7);
  const stop=await push(frame,[0,-1],async()=>{
    await frame.waitForFunction(()=>Scene.debug().P.fy<445.7);
    await page.waitForTimeout(400);
    return frame.evaluate(playerPixels);
  });
  expect(stop.fx).toBeCloseTo(1591,2);
  expect(stop.fy).toBeCloseTo(445.66,4);
  expect(stop.removed).toBe(1);
  expect(stop.visible,JSON.stringify(stop)).toBeGreaterThan(100);
  const order=await frame.evaluate(()=>{
    const {draw,P,spr,heroPaintImage,zoom,TS}=Scene.debug();
    const image=spr('sc_boulders',7).c;
    const canvases=document.querySelectorAll('canvas.game');
    if(canvases.length!==1)throw Error('Expected exactly one world rendering canvas');
    const g=canvases[0].getContext('2d');
    const [x,y]=Scene.projectGround(P.fx+.5,P.fy+.5).map(n=>Math.round(n*TS/16/zoom));
    const read=()=>g.getImageData(x-12,y-54,24,60).data;
    const original=g.drawImage,hits=[];
    try {
      g.drawImage=function(im,...args){
        const before=im===image?read():null;
        original.call(this,im,...args);
        if(im===heroPaintImage())hits.push('player');
        if(before&&read().some((v,i)=>v!==before[i]))hits.push('boulder');
      };
      draw();
    } finally { g.drawImage=original; }
    return hits;
  });
  expect(order).toContain('boulder');
  expect(order.at(-1)).toBe('player');
  await screenshot(page,info,'highwatch-boulder-stop');
  expect(errors).toEqual([]);
});

test('Tallyport north road stays visible for a runner and rider beside the range',async({page},info)=>{
  if(info.project.use.isMobile)await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page),frame=await surface(page);
  const south=[1013,2012],north=[1013,2002];
  await enter(frame,south,1);
  await frame.evaluate(()=>Scene.debug().environmentLight(.5));
  const route=await frame.evaluate(({south,north})=>{
    const {world,movementTile,movementClear}=Scene.debug();
    const ledger=world.worldRouteLedger.get(1);
    const start=ledger.path.findIndex(([x,y])=>x===south[0]&&y===south[1]);
    const finish=ledger.path.findIndex(([x,y])=>x===north[0]&&y===north[1]);
    if(start<0||finish<=start)throw Error('Missing fitted north road section');
    const path=ledger.path.slice(start,finish+1);
    const clear=path.every(([x,y],i)=>!movementTile(x,y)&&
      (!i||movementClear(...path[i-1],x,y)));
    return {path,clear};
  },{south,north});
  expect(route.clear).toBe(true);

  await drivePath(frame,route.path.slice(1));
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(north);
  const runner=await frame.evaluate(playerPixels);
  expect(runner.visible,JSON.stringify(runner)).toBeGreaterThan(100);
  await screenshot(page,info,'tallyport-north-road-run');

  // Measure the range's actual contribution at three road centers from
  // the north. A physical route audit passes even if these pixels are
  // covered by the raised face.
  const road={asset:'U10',points:[2003,2004,2005].flatMap(y=>
    [1013.75,1014,1014.25].map(x=>[x,y]))};
  await expect.poll(async()=>(await frame.evaluate(rangePixels,road)).draws).toBeGreaterThan(0);
  expect((await frame.evaluate(rangePixels,road)).covered).toEqual(road.points.map(()=>0));

  await frame.evaluate(()=>{
    __bw.S.horse={owned:true,mounted:true,breed:Mounts.regionalBreed(1)};
  });
  await drivePath(frame,route.path.slice(0,-1).reverse());
  expect(await frame.evaluate(()=>[Scene.pos(),__bw.S.horse.mounted])).toEqual([south,true]);
  const rider=await frame.evaluate(playerPixels);
  expect(rider.visible,JSON.stringify(rider)).toBeGreaterThan(100);
  await screenshot(page,info,'tallyport-north-road-ride');

  // Revisit the bend from the south. The tree, shoreline and road shoulder
  // line up here with the reported view of the lower slope.
  await frame.evaluate(()=>{__bw.S.horse=Mounts.dismount(__bw.S.horse);});
  const bend=route.path.findIndex(([x,y])=>x===1013&&y===2005);
  expect(bend).toBeGreaterThan(0);
  await drivePath(frame,route.path.slice(1,bend+1));
  expect(await frame.evaluate(()=>Scene.pos())).toEqual([1013,2005]);
  const walker=await frame.evaluate(playerPixels);
  expect(walker.visible,JSON.stringify(walker)).toBeGreaterThan(100);
  await expect.poll(async()=>(await frame.evaluate(rangePixels,road)).draws).toBeGreaterThan(0);
  expect((await frame.evaluate(rangePixels,road)).covered).toEqual(road.points.map(()=>0));
  await screenshot(page,info,'tallyport-north-road-bend');

  // The same range still stops a runner from its northeast side.
  await enter(frame,[1019,1997],1);
  const contact=await push(frame,[1,0],async()=>{
    await frame.waitForFunction(()=>Scene.debug().P.fx>1024.3);
    await frame.waitForTimeout(400);
    return frame.evaluate(playerPixels);
  });
  expect(contact.fx).toBeCloseTo(1024.34,4);
  expect(contact.fy).toBeCloseTo(1997,4);
  expect(contact.visible,JSON.stringify(contact)).toBeGreaterThan(100);
  await screenshot(page,info,'tallyport-north-range-stop');
  expect(errors).toEqual([]);
});

test('the range keeps its lower ledges off the fitted road edge',async({page},info)=>{
  if(info.project.use.isMobile)await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page),frame=await surface(page);
  const at=[949,1062];
  const fixture=await frame.evaluate(([x,y])=>{
    const {world,movementTile}=Scene.debug();
    const tile=y*world.w+x;
    const range=world.rockAudit.placements.find(({range,art})=>range&&art.x===950&&art.y===1074);
    return {region:world.reg[tile],open:!movementTile(x,y),range:range?.art.k};
  },at);
  expect(fixture).toMatchObject({open:true,range:10});
  await enter(frame,at,fixture.region);
  await frame.evaluate(()=>Scene.debug().environmentLight(.5));
  const road={asset:'U10',points:[[949.35,1061.65],[949.35,1062]]};
  await expect.poll(async()=>(await frame.evaluate(rangePixels,road)).draws).toBeGreaterThan(0);
  expect((await frame.evaluate(rangePixels,road)).covered).toEqual([0,0]);
  await screenshot(page,info,'range-lower-ledge-at-road-edge');
  expect(errors).toEqual([]);
});

test('Highwatch interior gap keeps the runner and the foreground crest visible',async({page},info)=>{
  if(info.project.use.isMobile)await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page),frame=await surface(page);
  await enter(frame,[1799,350],7);
  await frame.evaluate(()=>Scene.debug().environmentLight(.5));
  const path=[[1799,350],[1799,351],[1799,352],[1799,353],[1799,354]];
  const gap=await frame.evaluate(path=>{
    const {world,movementTile}=Scene.debug();
    const cells=world.rockAudit.placements.find(({range,art})=>range&&art.x===1783&&art.y===377)?.cells;
    if(!cells)return false;
    const row=352*world.w;
    return path.every(([x,y])=>!movementTile(x,y))&&
      cells.some(i=>i>=row&&i<row+1799)&&cells.some(i=>i>row+1799&&i<row+world.w);
  },path);
  expect(gap).toBe(true);
  await drivePath(frame,path.slice(1,3));
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(path[2]);
  const runner=await frame.evaluate(playerPixels);
  expect(runner.visible,JSON.stringify(runner)).toBeGreaterThan(100);
  await screenshot(page,info,'highwatch-interior-gap');
  await drivePath(frame,path.slice(3));
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(path[4]);
  const flank=await frame.evaluate(([x,y])=>{
    const {world}=Scene.debug();
    const {cells}=world.rockAudit.placements.find(({range,art})=>range&&art.x===1783&&art.y===377);
    return [...cells].map(i=>[i%world.w,Math.floor(i/world.w)])
      .filter(([a,b])=>Math.abs(a-x)+Math.abs(b-y)<=4);
  },path[2]);
  expect(flank.length).toBeGreaterThan(0);
  const ridge={asset:'U04',points:[path[2],...flank]};
  await expect.poll(async()=>(await frame.evaluate(rangePixels,ridge)).draws).toBeGreaterThan(0);
  const sample=await frame.evaluate(rangePixels,ridge);
  expect(sample.draws).toBeGreaterThan(0);
  expect(sample.covered[0]).toBe(0);
  expect(sample.covered.slice(1).some(pixels=>pixels>0)).toBe(true);
  expect(errors).toEqual([]);
});

test('every fitted mountain has opaque stone on its final exposed ground',async({page},info)=>{
  const frame=await surface(page);
  const inventory=await frame.evaluate(async()=>{
    const {world:m}=Scene.debug(),audit=m.rockAudit;
    const paths=document.createElement('canvas').getContext('2d');
    const materials=new Map(),regions=new Set(),owned=new Set(),seen=new Set();
    const result={ranges:0,props:0,cells:0,edges:0,misses:0,open:0,missing:0,grades:0};
    for(const {art,cells,range} of audit.placements){
      seen.add(art);
      const shape=audit.footing(art);
      if(!shape){result.missing++;continue;}
      if(range)result.ranges++;else result.props++;
      const key=range?'range'+art.k:art.kind;
      materials.set(key,{crop:shape.stone,source:range?'mt/U'+String(art.k).padStart(2,'0')+'.webp':'sc.webp',
        rect:range?null:ArtData.scen[art.kind.slice(3)]});
      if(!range)materials.set('regional'+shape.material,{crop:[.34,.42,.32,.25],
        source:'mt/U'+String(shape.material).padStart(2,'0')+'.webp'});
      for(const i of cells){
        regions.add(m.reg[i]);
        owned.add(i);
        if(!m.solid[i])result.open++;
        if(m.regionalGrade?.get(i))result.grades++;
        const x=i%m.w,y=Math.floor(i/m.w);
        // Sample the actual Path2D on both sides of each exposed boundary.
        // Ground points use the camera's two world axes, independently of
        // the image profile used to stamp the original collision.
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const neighbour=i+dx+dy*m.w;
          if(m.solid[neighbour]||!m.forageReach[neighbour])continue;
          result.edges++;
          for(const offset of [-.375,0,.375])for(const normal of [.49,.51]){
            const a=x+.5+normal*dx+offset*dy,b=y+.5+normal*dy-offset*dx;
            const inside=paths.isPointInPath(shape.path,(a-b-shape.lo+1)*16,(a+b-shape.back)*8);
            if(inside!==(normal<.5))result.misses++;
          }
        }
      }
    }
    for(const o of [...m.ranges,...m.props.filter(o=>o.rockBase!=null)])if(!seen.has(o))result.missing++;
    const atlas=new Map(),transparent=[];
    for(const [key,{source,rect,crop}] of materials){
      if(!atlas.has(source)){
        const im=new Image();
        im.src='/art/'+source;
        await im.decode();
        atlas.set(source,im);
      }
      const im=atlas.get(source),[x,y,w,h]=rect||[0,0,im.width,im.height];
      const [u,v,sw,sh]=crop,canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(im,x,y,w,h,0,0,w,h);
      const data=ctx.getImageData(Math.floor(w*u)-1,Math.floor(h*v)-1,Math.ceil(w*sw)+2,Math.ceil(h*sh)+2).data;
      for(let j=3;j<data.length;j+=4)if(data[j]<144){transparent.push(key);break;}
    }
    return {...result,cells:owned.size,regions:[...regions].sort(),transparent,expected:m.ranges.length+
      m.props.filter(o=>o.rockBase!=null).length};
  });
  await info.attach('mountain-inventory',{body:JSON.stringify(inventory),contentType:'application/json'});
  expect(inventory.ranges+inventory.props).toBe(inventory.expected);
  expect(inventory.ranges).toBeGreaterThan(0);
  expect(inventory.cells).toBeGreaterThan(0);
  expect(inventory.edges).toBeGreaterThan(0);
  expect(inventory).toMatchObject({regions:[1,2,3,4,5,6,7,8],misses:0,open:0,missing:0,grades:0,transparent:[]});
});
