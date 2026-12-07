// Local WebKit diagnostic. Baseline and candidate URLs serve separate built files.
require('./browser-path');
const { webkit } = require('@playwright/test');
const { chooseCreationAppearance } = require('./browser/creation-helper');
const { skipArrival } = require('./browser/intro-helper');
const path = require('node:path');
const fs = require('node:fs/promises');
const os = require('node:os');

const towns = [['Haverly',562,760,-1], ['Brackwater',629,1020,1], ['Tallyport',322,929,1]];
const stacks = ['draw','step','combatStep','clearSight','contextTarget','dress','farmRefresh',
  'setTallyCamera','regionalBuilding','tallyBuildings','townWindowDraw','householdRoomThroughWindow',
  'householdYardLayers','drawEstateGround','npcFrame','actorEdge','paintChunk','placeNpcLabels',
  'localChart','localChartTerrain','drawRoadDirections','serviceMini','drawCreatureCharges'];

function hostCpu() {
  let total=0, idle=0;
  for(const {times} of os.cpus()){
    idle+=times.idle;
    total+=Object.values(times).reduce((sum,value)=>sum+value,0);
  }
  return {total,idle};
}
function cpuBusy(before,after){
  return 1-(after.idle-before.idle)/(after.total-before.total);
}
async function waitForQuietHost(){
  const deadline=Date.now()+30000;
  let busy;
  do {
    const before=hostCpu();
    await new Promise(resolve=>setTimeout(resolve,1000));
    busy=cpuBusy(before,hostCpu());
  } while(busy>.25&&Date.now()<deadline);
  return busy;
}

async function instrument(page, {scale:sceneScale, overlayDpr}, diagnostic) {
  if(!diagnostic&&sceneScale===3&&!overlayDpr)return;
  await page.route(/\/vendor\/game-[a-f0-9]+\.js$/, async route => {
    const response = await route.fetch();
    let body = await response.text();
    if(diagnostic){
      const point = '  return { householdThumb,householdSeamProof,';
      if (!body.includes(point)) throw Error('Unable to locate the scene profiler entry point');
      const wrappers = stacks.map(name => `${name}=measure(${JSON.stringify(name)},${name});`).join('\n');
      body = body.replace(point, `
      { const measure = (name, fn) => function(...args) {
          const stats=window.__renderProfile;
          if(!stats)return fn.apply(this,args);
          const start=performance.now();
          try{return fn.apply(this,args);}
          finally{
            const ms=performance.now()-start, entry=stats[name]||=( [0,0,0] );
            entry[0]++;entry[1]+=ms;entry[2]=Math.max(entry[2],ms);
          }
        };
        ${wrappers}
      }
      ${point}`);
      const overlay = 'const o = ox, z = zoom * dpr';
      body = body.replace(overlay, 'const reportOverlayStart = window.__renderProfile && performance.now();\n    ' + overlay);
      const overlayEnd = 'host.hud(contact,at);host.combatUi?.();';
      body = body.replace(overlayEnd, overlayEnd + `
      if(window.__renderProfile){
        const ms=performance.now()-reportOverlayStart, entry=window.__renderProfile.overlay||=[0,0,0];
        entry[0]++;entry[1]+=ms;entry[2]=Math.max(entry[2],ms);
      }`);
    }
    if (sceneScale !== 3) {
      body = body.replace('g.setTransform(K, 0, 0, K, 0, 0);', `g.setTransform(${sceneScale}, 0, 0, ${sceneScale}, 0, 0);`)
        .replace(/cv\.width = vw \* K/g, `cv.width = Math.ceil(vw * ${sceneScale})`)
        .replace(/cv\.height = vh \* K/g, `cv.height = Math.ceil(vh * ${sceneScale})`)
        .replace(/cv\.width !== vw \* K/g, `cv.width !== Math.ceil(vw * ${sceneScale})`)
        .replace(/cv\.height !== vh \* K/g, `cv.height !== Math.ceil(vh * ${sceneScale})`);
    }
    if (overlayDpr) body = body.replace(/Math\.min\(3,\s*window\.devicePixelRatio\s*\|\|\s*1\)/g, String(overlayDpr));
    await route.fulfill({ response, body });
  });
}

async function seed(browser,url) {
  const page = await browser.newPage({ viewport: {width:390,height:844}, isMobile:true, hasTouch:true });
  try {
    await page.goto(url);
    await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
    await page.locator('[data-a=newslot]').first().click();
    await chooseCreationAppearance(page,'Frame Tester','warrior');
    await page.locator('[data-a=begin]').click();
    await skipArrival(page,'Frame Tester');
    await page.waitForFunction(() => Scene.debug().viewSettled, null, {timeout:60000});
    await page.evaluate(() => __bw.save());
    const state=await page.context().storageState();
    if(!state.origins.length)throw Error('No seed save was written');
    return state;
  }finally{await page.context().close();}
}

async function inspect(browser,url,state,profile,mode,round) {
  const origin=new URL(url).origin;
  const storageState={cookies:[],origins:state.origins.map(entry=>({...entry,origin}))};
  const viewport={width:390,height:844};
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:profile.dpr,storageState});
  try {
    const blank=await page.evaluate(async()=>{
      const next=()=>new Promise(requestAnimationFrame),values=[];
      let previous=await next();
      for(let i=0;i<20;i++){const now=await next();values.push(now-previous);previous=now;}
      values.sort((a,b)=>a-b);
      return {median:values[9],p95:values[18],worst:values[19]};
    });
    const timedWalk=mode==='matched'||mode==='verify';
    if(!timedWalk)await page.addInitScript(()=>{
      const clear=CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect=function(...args){
        const report=window.__renderProfile;
        if(!report||this.canvas.className!=='over')return clear.apply(this,args);
        const start=performance.now();
        try{return clear.apply(this,args);}
        finally{
          const ms=performance.now()-start, entry=report.overlayClear||=[0,0,0];
          entry[0]++;entry[1]+=ms;entry[2]=Math.max(entry[2],ms);
        }
      };
    });
    await instrument(page,profile,!timedWalk);
    await page.goto(url);
    await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
    await page.locator('[data-a=playslot]').first().click();
    await page.waitForFunction(() => Scene.debug().viewSettled,null,{timeout:60000});
    const results=[];
    const requested=process.env.BW_PROFILE_TOWN?.split(',');
    if(requested?.some(name=>!towns.some(t=>t[0]===name)))throw Error('Unknown profile town');
    for (const town of (requested ? towns.filter(t=>requested.includes(t[0])) : towns)) {
      const beforeBusy=mode==='verify'?await waitForQuietHost():null;
      const before=hostCpu();
      const result=await page.evaluate(async ({town:[name,x,y,dx],timedWalk})=>{
        const next=()=>new Promise(requestAnimationFrame);
        const wait=async predicate=>{const until=performance.now()+45000;while(!predicate()){
          if(performance.now()>until)throw Error(`Timed out at ${name}`);await next();
        }};
        Scene.hop(x,y);
        await wait(()=>Scene.debug().viewSettled);
        const {P}=Scene.debug(), cells=Array.from({length:6},(_,i)=>[x+i*dx,y]);
        const route=cells.slice(1).concat(cells.slice(0,-1).reverse());
        const sample=async (walking, diagnostic)=>{
          let prior=await next(), lastX=P.fx,lastY=P.fy,distance=0;
          const intervals=[], start=prior;
          if(walking)P.path=route.slice();
          if(diagnostic)window.__renderProfile={};
          do {
            const now=await next();
            intervals.push(now-prior);prior=now;
            distance+=Math.hypot(P.fx-lastX,P.fy-lastY);lastX=P.fx;lastY=P.fy;
            if(now-start>45000)throw Error(`Movement timed out at ${name}`);
          }while(walking?P.path.length:intervals.length<36);
          const stacks=window.__renderProfile;window.__renderProfile=null;
          const sorted=intervals.slice().sort((a,b)=>a-b);
          return {elapsed:prior-start,distance,end:[P.fx,P.fy],intervals,median:sorted[Math.ceil(sorted.length/2)-1],
            p95:sorted[Math.ceil(sorted.length*.95)-1],worst:sorted.at(-1),over50:sorted.filter(ms=>ms>50).length,stacks};
        };
        const idle=await sample(false,!timedWalk);
        let walk;
        if(timedWalk) {
          await sample(true,false);
          walk=await sample(true,false);
          walk.completed=walk.end[0]===x&&walk.end[1]===y&&walk.distance>=9.8;
        }
        const world=document.querySelector('canvas.game'), overlay=document.querySelector('canvas.over');
        const debug=Scene.debug();
        return {name,idle,walk,world:[world.width,world.height],overlay:[overlay.width,overlay.height],
          viewport:[visualViewport.width,visualViewport.height],dpr:devicePixelRatio,
          terrainChunks:debug.world.chunks.size,npcCache:debug.npcCache()};
      },{town,timedWalk});
      console.error(`${profile.label} round ${round} ${result.name} idle ${result.idle.p95} walk ${result.walk?.p95??'–'}`);
      const destination=process.env.BW_PROFILE_SHOTS;
      if(destination&&timedWalk&&round===0){
        await fs.mkdir(destination,{recursive:true});
        await page.screenshot({path:path.join(destination,`${profile.label}-${result.name}.png`)});
      }
      const hostBusy=cpuBusy(before,hostCpu());
      results.push({profile:profile.label,round,hostBusy,beforeBusy,blank,...result});
    }
    const graphics=await page.evaluate(()=>{
      const context=document.createElement('canvas').getContext('webgl');
      const detail=context?.getExtension('WEBGL_debug_renderer_info');
      return {webglRenderer:detail?context.getParameter(detail.UNMASKED_RENDERER_WEBGL):null,userAgent:navigator.userAgent};
    });
    for(const result of results)result.graphics=graphics;
    return results;
  }finally{await page.context().close();}
}

async function main(){
  const [baseline,candidate=baseline]=process.argv.slice(2),mode=process.env.BW_PROFILE_MODE||'dpr';
  if(!baseline||[baseline,candidate].some(url=>!['localhost','127.0.0.1'].includes(new URL(url).hostname)))throw Error('Pass loopback build URLs');
  const modes={
    dpr:[1,1.5,2,3].map(dpr=>({label:`DPR-${dpr}`,url:baseline,dpr,scale:3})),
    matched:[{label:'baseline',url:baseline,dpr:3,scale:3}, {label:'candidate',url:candidate,dpr:3,scale:3},
      {label:'scene-cap',url:candidate,dpr:3,scale:2}],
    verify:[{label:'baseline',url:baseline,dpr:3,scale:3}, {label:'candidate',url:candidate,dpr:3,scale:3}],
    surfaces:[{label:'native-overlay',url:candidate,dpr:3,scale:3}, {label:'DPR-2-overlay',url:candidate,dpr:3,scale:3,overlayDpr:2},
      {label:'DPR-1-overlay',url:candidate,dpr:3,scale:3,overlayDpr:1}, {label:'scene-cap',url:candidate,dpr:3,scale:2}],
  };
  const profiles=modes[mode];
  if(!profiles)throw Error(`Unknown profile mode ${mode}`);
  const browser=await webkit.launch(),results=[];
  try {
    const state=await seed(browser,baseline);
    const repeats=Number(process.env.BW_PROFILE_REPEATS||(mode==='matched'?'2':'1'));
    for(let round=0;round<repeats;round++){
      for(const profile of (round%2?profiles.slice().reverse():profiles))
        results.push(...await inspect(browser,profile.url,state,profile,mode,round));
    }
  }finally{console.log(JSON.stringify({browser:browser.version(),mode,results},null,2));await browser.close();}
}

main().catch(error=>{console.error(error);process.exitCode=1;});
