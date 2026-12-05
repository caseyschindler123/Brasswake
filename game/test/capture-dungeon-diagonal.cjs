const fs=require('node:fs/promises'), path=require('node:path');
require('./browser-path');
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {drivePath}=require('./browser/movement');
const full=process.argv.includes('--all'), base='http://localhost:'+(process.env.BW_TEST_PORT||31901);
const out=path.resolve(process.argv.find(arg=>arg.startsWith('--output='))?.slice(9)||'work/diagonal-dungeons/captures');
const selection=(key,fallback)=>process.argv.find(arg=>arg.startsWith('--'+key+'='))?.split('=')[1].split(',').map(Number)||fallback;
const details=process.argv.includes('--details');
const benchmark=process.argv.includes('--benchmark');
const scroll=process.argv.includes('--scroll');
const rooms=process.argv.find(arg=>arg.startsWith('--rooms='))?.slice(8).split(',');
(async()=>{
 const errors=[],report=[],only=process.argv.find(arg=>arg.startsWith('--profile='))?.slice(10);
 await fs.mkdir(out,{recursive:true});
 for (const [profile,kind,viewport] of [
  ['landscape',chromium,{width:844,height:390}],['desktop',chromium,{width:1280,height:800}],
  ['webkit',webkit,{width:844,height:390}],['webkit-desktop',webkit,{width:1280,height:800}],['portrait',chromium,{width:390,height:720}]
 ].filter(p=>only?p[0]===only:full||['landscape','desktop'].includes(p[0]))){
  const b=await kind.launch(),p=await b.newPage({viewport,isMobile:profile!=='desktop'&&profile!=='webkit-desktop',hasTouch:true});
  p.on('pageerror',err=>errors.push(err.stack));p.on('console',msg=>{if(msg.type()==='error')console.log('console',msg.text());});
  await p.goto(base+'/__visual?scene=dungeon');
  const ready=p.locator('body[data-ready=dungeon],body[data-error]');
  await ready.waitFor({timeout:45000});
  assert.equal(await ready.getAttribute('data-error'),null);
  const frame=p.frames().find(f=>f.url().includes('visual_test=1'));
  const capture=async(r,f,label)=>{
   await frame.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:13000});
   const settledMs=await frame.evaluate(()=>performance.now()-performance.getEntriesByName('dungeon-capture-enter').at(-1).startTime);
   await p.screenshot({path:path.join(out,profile+'-'+r+'-'+f+'-'+label+'.png')});
   return settledMs;
  };
  for(const r of selection('regions',full?[1,2,3,4,5,6,7,8]:[3,6]))for(const f of selection('floors',full?[0,1,2,3]:[0])){
   if(rooms&&!rooms.includes(r+':'+f))continue;
   const enter=()=>frame.evaluate(({r,f})=>{
    if(__bw.DG)__bw.DP.exit();
    performance.mark('dungeon-capture-enter');
    const start=performance.now();__bw.DP.enter(r);if(f)__bw.DP.floor(f);
    const m=Scene.debug().map;
    for(const e of m.ents)if(['mon','keeper','guard'].includes(e.kind))Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
    return {room:m.layout.name,diagonal:m.layout.diagonal,enterMs:Math.round(performance.now()-start)};
   },{r,f});
   const setup=await enter();
   assert.ok(setup.diagonal);
   const firstPlayable=async()=>{
    await frame.waitForFunction(()=>Scene.inDungeonMap()&&!Scene.debug().map.pending);
    return frame.evaluate(()=>performance.now()-performance.getEntriesByName('dungeon-capture-enter').at(-1).startTime);
   };
   setup.firstPlayableMs=await firstPlayable();
   setup.settledMs=await capture(r,f,'entrance');
   if(benchmark){
    setup.warm=[];
    for(let i=0;i<3;i++){
     const {enterMs}=await enter();
     const firstPlayableMs=await firstPlayable();
     await frame.waitForFunction(()=>Scene.debug().viewSettled);
     const settledMs=await frame.evaluate(()=>performance.now()-performance.getEntriesByName('dungeon-capture-enter').at(-1).startTime);
     setup.warm.push({enterMs,firstPlayableMs,settledMs});
    }
   }
   if(details){
    for(const label of ['landmark','ascent','descent','bank','bank-return','fight']){
     const placed=await frame.evaluate(label=>{
      const {map:m}=Scene.debug();
      const [lx,ly]=m.layout.marks.K?.[0]||m.entry;
      const up=m.layout.up,down=m.layout.down;
      const edges=[...m.layout.ledges.entries()];
      const bank=label==='bank-return'?edges.find(([id,e])=>id%2===1&&e.tops.length):
        m.r===7&&m.f===1?edges.find(([id,e])=>id%2===0&&e.face[0][0]===18&&e.face[0][1]===14):
          edges.find(([id,e])=>id%2===0&&e.tops.length);
      const enemy=m.ents.find(e=>e.deepBoss||e.storyKeeper||e.lieutenant)||m.ents.find(e=>e.kind==='mon');
      const at=label==='ascent'?up.landing:label==='descent'?down?.landing:label==='landmark'?[lx+1,ly+1]:
        label==='fight'?(enemy&&[enemy.x-1,enemy.y]):bank&&[Math.floor(bank[0]/2)%m.w,Math.floor(bank[0]/2/m.w)];
      if(!at)return false;
      const nearest=Array.from(m.dt.keys(),i=>[i%m.w,Math.floor(i/m.w),i])
        .filter(([, ,i])=>!m.solid[i]&&!m.occ.has(i)&&m.dt[i]!==2)
        .sort(([x,y],[xx,yy])=>Math.hypot(x-at[0],y-at[1])-Math.hypot(xx-at[0],yy-at[1]))[0];
      Scene.hop(nearest[0],nearest[1]);
      return true;
     },label);
     if(placed)await capture(r,f,label);
    }
   }else if(!full){
    for(const label of ['choice','encounter','wall','stair']){
     await frame.evaluate(label=>{
      const m=Scene.debug().map;
      const dry=(x,y)=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x);
      const near=(x,y)=>Array.from({length:m.w*m.h},(_,i)=>[i%m.w,Math.floor(i/m.w)])
       .filter(([x,y])=>dry(x,y)).sort(([a,b],[c,d])=>Math.hypot(a-x,b-y)-Math.hypot(c-x,d-y))[0];
      const [x,y]=label==='wall'?m.layout.cover.find(c=>!c.landmark) ? [m.layout.cover[0].x-.8,m.layout.cover[0].y-.4]:m.entry:
        label==='stair'?m.layout.down.landing:label==='encounter'?m.layout.marks[4][0]:m.layout.marks[2][0];
      Scene.hop(...near(x,y));
     },label);
     await p.waitForTimeout(250);
     await capture(r,f,label);
    }
    await frame.evaluate(()=>{
      const m=Scene.debug().map, e=m.ents.find(e=>e.to===1&&e.flight);
      if(!__bw.DP.travel(e.id,.57))throw Error('pilot descent failed');
      const lower=Scene.debug().map;
      for(const e of lower.ents)if(['mon','keeper','guard'].includes(e.kind))Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
    });
    await capture(r,f,'landing-below');
   }
   if(scroll){
    const route=await frame.evaluate(()=>{
     const {map:m,movementClear}=Scene.debug();
     const dry=(x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h&&m.dt[y*m.w+x]===1&&!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x);
     let best=[],rank=0;
     for(let y=1;y<m.h-1;y++)for(let x=1;x<m.w-1;x++)for(const [dx,dy] of [[1,0],[0,1]]){
      if(!dry(x,y))continue;
      for(const side of [-1,1]){
       const cells=[[x,y]];
       let roots=0;
       for(let t=0;t<14;t++){
        const xx=x+t*dx,yy=y+t*dy,wx=xx+side*dy,wy=yy+side*dx;
        if(!dry(xx,yy)||m.dt[wy*m.w+wx]!==0||m.layout.glyphs[wy*m.w+wx]==='K')break;
        if(t&&(!movementClear(xx-dx,yy-dy,xx,yy)||
          !DungeonDiagonal.sameFloorStep(m.layout.flights,[xx-dx,yy-dy],[xx,yy])))break;
        const wallFace=(wy*m.w+wx)*4+(dx?(side>0?0:1):(side>0?2:3));
        if(m.diagonalRockRuns?.get(wallFace)?.root!=null)roots++;
        if(t)cells.push([xx,yy]);
       }
       const score=cells.length+Math.min(4,roots)*.6;
       if(cells.length>=7&&score>rank){best=cells;rank=score;}
      }
     }
     if(best.length)Scene.hop(...best[0]);
     return best;
    });
    assert.ok(route.length>=7,'a long clear wall approach');
    setup.scroll=[];
    const pass=async(name,path)=>{
     setup.scroll.push({name,zoom:await frame.evaluate(()=>Scene.debug().zoom),path});
     await capture(r,f,name+'-0');
     let ordinal=1;
     for(let from=1;from<path.length;from+=3){
      const leg=path.slice(from,from+3);
      await drivePath(frame,leg,false);
      assert.deepEqual(await frame.evaluate(()=>Scene.pos()),leg.at(-1));
      await capture(r,f,name+'-'+ordinal++);
     }
    };
    await pass('moving-native',route);
    await frame.locator('#stage canvas').first().dispatchEvent('wheel',{ctrlKey:true,deltaY:-35,
      clientX:viewport.width/2,clientY:viewport.height/2,bubbles:true,cancelable:true});
    await frame.waitForFunction(initial=>Scene.debug().zoom>initial,setup.scroll[0].zoom);
    await pass('moving-fractional',route.slice().reverse());
   }
   const render=await frame.evaluate(async benchmark=>{
    const frames=[];let last=performance.now();
    const start=last;
    const before=Scene.debug().dungeonCache();
    do await new Promise(resolve=>requestAnimationFrame(now=>{frames.push(now-last);last=now;resolve();}));
    while(benchmark?last-start<30000:frames.length<25);
    const stats=Scene.debug().dungeonCache();frames.sort((a,b)=>a-b);
    return {median:+frames[Math.floor(frames.length/2)].toFixed(1),p95:+frames[Math.floor(frames.length*.95)].toFixed(1),
      timedFaceEvictions:stats.faceEvictions-before.faceEvictions,timedFaceHits:stats.faceHits-before.faceHits,...stats};
   },benchmark);
   report.push({profile,r,f,...setup,...render});
  }
  await b.close();
 }
 await fs.writeFile(path.join(out,'report'+(full?'-full':'')+(only?'-'+only:'')+'.json'),JSON.stringify({report,errors},null,2));
 assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exit(1);});
