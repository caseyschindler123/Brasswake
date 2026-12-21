// Run against full-art builds on two loopback fixture servers.
// node test/river-surface-study.cjs BASE_URL CANDIDATE_URL OUTPUT_DIRECTORY
require('./browser-path');
const {chromium,webkit}=require('@playwright/test');
const fs=require('node:fs/promises');
const path=require('node:path');
const {fixtureAccount,fixtureCharacter}=require('./browser/progression-fixture');
const {waitForSavedCharacter}=require('./browser/intro-helper');

async function visit(browser, url, profile, output, label) {
  const context=await browser.newContext(profile.options);
  const errors=[];
  try {
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    const account=fixtureAccount(),world=account.worlds[0];
    world.cur=world.main=0;
    world.slots[0]=fixtureCharacter({uid:'water-study',name:'Water Study',pos:[320,933]});
    await page.addInitScript(account=>{
      localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
      localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
    },account);
    const release=await (await context.request.get(new URL('/release.json',url).href)).json();
    await page.goto(new URL('/index.html?visual_test=1',url).href);
    await page.getByRole('button',{name:'Water Study',exact:false}).first().click({timeout:60000});
    await waitForSavedCharacter(page);
    const results=[];
    for(const station of ['dry','rapid','lake','confluence','river-mouth']){
      const cold=await page.evaluate(async station=>{
        const {world:map}=Scene.debug();
        const center=station==='dry'?Scene.pos():station==='rapid'?WorldAtlas.riverRapids[0].line[1]:
          station==='lake'?WorldAtlas.basin[0]:station==='confluence'?WorldAtlas.tributary.at(-1):
            WorldAtlas.riverDeltas[0].seam[0];
        const [x,y]=center.map(Math.floor);
        let point,best=Infinity;
        for(let v=y-32;v<=y+32;v++)for(let u=x-32;u<=x+32;u++){
          const i=v*map.w+u;
          if(map.solid[i]||map.t[i]>=4||map.occ.has(i))continue;
          const distance=Math.hypot(u-x,v-y);
          if(distance<best){best=distance;point=[u,v];}
        }
        if(!point)throw Error('No bank at '+station);
        const start=performance.now();
        Scene.hop(...point);
        while(!Scene.debug().viewSettled){
          await new Promise(requestAnimationFrame);
          if(performance.now()-start>15000)throw Error('View did not settle at '+station);
        }
        return {point,elapsed:performance.now()-start,distanceToWaterReference:best};
      },station);
      const shot=path.join(output,[profile.name,label,station].join('-')+'.png');
      await page.screenshot({path:shot});
      const result=await page.evaluate(async ()=>{
        const {P,map,movementClear}=Scene.debug();
        const route=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>{
          const cells=[[P.x,P.y]];
          for(let i=1;i<=5;i++){
            const x=P.x+dx*i,y=P.y+dy*i,index=y*map.w+x;
            if(map.t[index]>=4||map.solid[index]||map.occ.has(index)||!movementClear(...cells.at(-1),x,y))break;
            cells.push([x,y]);
          }
          return cells;
        }).sort((a,b)=>b.length-a.length)[0];
        const next=()=>new Promise(requestAnimationFrame),samples=[];
        let previous=await next(), moved=0,fx=P.fx,fy=P.fy,forward=true;
        for(let i=0;i<100;i++){
          if(P.tx==null&&!P.path.length&&route.length>1){
            P.path=forward?route.slice(1):route.slice(0,-1).reverse();
            forward=!forward;
          }
          const now=await next();
          samples.push(now-previous);previous=now;
          moved+=Math.hypot(P.fx-fx,P.fy-fy);fx=P.fx;fy=P.fy;
        }
        const sorted=samples.toSorted((a,b)=>a-b);
        const percentile=p=>sorted[Math.ceil(sorted.length*p)-1];
        return {samples,p50:percentile(.50),p95:percentile(.95),p99:percentile(.99),
          over50:samples.filter(ms=>ms>50).length,moved,cache:RiverSurface.stats?.(map)??null};
      });
      results.push({station,cold,shot,...result});
    }
    return {browser:browser.version(),label,profile,release,errors,results};
  } finally {await context.close();}
}

async function main() {
  const [base,candidate,output]=process.argv.slice(2);
  if(!output||[base,candidate].some(url=>!url||!['localhost','127.0.0.1'].includes(new URL(url).hostname)))
    throw Error('Supply two loopback URLs and an output directory');
  await fs.mkdir(output,{recursive:true});
  const profiles=[
    {name:'portrait',engine:chromium,options:{viewport:{width:390,height:720},deviceScaleFactor:1,hasTouch:true}},
    {name:'landscape',engine:chromium,options:{viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true}},
    {name:'desktop',engine:chromium,options:{viewport:{width:1280,height:800}}},
    {name:'webkit',engine:webkit,options:{viewport:{width:390,height:720},deviceScaleFactor:3,isMobile:true,hasTouch:true}},
  ];
  for(const {engine,...profile} of profiles){
    if(process.env.BW_WATER_PROFILE&&!process.env.BW_WATER_PROFILE.split(',').includes(profile.name))continue;
    const browser=await engine.launch();
    try {
      for(const [url,label] of [[base,'base'],[candidate,'candidate']]){
        const result=await visit(browser,url,profile,output,label);
        await fs.writeFile(path.join(output,profile.name+'-'+label+'.json'),JSON.stringify(result,null,2));
        if(result.errors.length)throw Error(result.errors.join('\n'));
      }
    } finally {await browser.close();}
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
