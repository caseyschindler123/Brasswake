const fs=require('node:fs/promises'), path=require('node:path');
require('./browser-path');
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const full=process.argv.includes('--all'), base='http://localhost:'+(process.env.BW_TEST_PORT||31901);
const out=path.resolve(process.argv.find(arg=>arg.startsWith('--output='))?.slice(9)||'work/diagonal-dungeons/captures');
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
  await p.locator('body[data-ready=dungeon]').waitFor({timeout:45000});
  const frame=p.frames().find(f=>f.url().includes('visual_test=1'));
  const capture=async(r,f,label)=>{
   await frame.waitForFunction(()=>Scene.debug().viewSettled,{},{timeout:13000});
   await p.screenshot({path:path.join(out,profile+'-'+r+'-'+f+'-'+label+'.png')});
  };
  for(const r of full?[1,2,3,4,5,6,7,8]:[3,6])for(const f of full?[0,1,2,3]:[0]){
   const setup=await frame.evaluate(({r,f})=>{
    if(__bw.DG)__bw.DP.exit();
    const start=performance.now();__bw.DP.enter(r);if(f)__bw.DP.floor(f);
    const m=Scene.debug().map;
    for(const e of m.ents)if(['mon','keeper','guard'].includes(e.kind))Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
    return {room:m.layout.name,diagonal:m.layout.diagonal,enterMs:Math.round(performance.now()-start)};
   },{r,f});
   assert.ok(setup.diagonal);
   await capture(r,f,'entrance');
   if(!full){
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
   const render=await frame.evaluate(async()=>{
    const frames=[];let last=performance.now();
    for(let i=0;i<25;i++)await new Promise(resolve=>requestAnimationFrame(now=>{frames.push(now-last);last=now;resolve();}));
    const stats=Scene.debug().dungeonCache();frames.sort((a,b)=>a-b);
    return {median:+frames[12].toFixed(1),p95:+frames[23].toFixed(1),...stats};
   });
   report.push({profile,r,f,...setup,...render});
  }
  await b.close();
 }
 await fs.writeFile(path.join(out,'report'+(full?'-full':'')+(only?'-'+only:'')+'.json'),JSON.stringify({report,errors},null,2));
 assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e);process.exit(1);});
