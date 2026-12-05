/* Capture the live ground plan and visual review from an isolated local test server. */
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('@playwright/test');
require('./browser-path');
const atlasPath=path.resolve(__dirname,'../docs/plans/2026-12-05-eight-walks.html');
const url=process.argv.find(arg=>arg.startsWith('--url='))?.slice(6)||'http://localhost:31901';
const sample=process.argv.includes('--sample');
const parade=process.argv.includes('--parade');
const signatureSpots=[[303,963],[638,1018],[572,767],[345,704],[87,512],[618,430],[639,155],[355,174]];
const output=path.resolve(process.argv.find(arg=>arg.startsWith('--output='))?.slice(9)||'work/regional-review');

async function main(){
  const source=fs.readFileSync(atlasPath,'utf8'),script=/<script type="application\/json" id="survey">([^<]*)<\/script>/;
  const data=JSON.parse(source.match(script)[1]);
  fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(url+'/__visual?scene=tallyport');
    await page.waitForSelector('body[data-ready=tallyport]',{timeout:60000});
    const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
    if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
    const captured=await frame.evaluate(bounds=>{
      const m=Scene.debug().world;
      return bounds.map(([l,t,u,v],index)=>{
        const r=index+1,grid=[];
        for(let y=t;y<v;y++){
          let row='';
          for(let x=l;x<u;x++){
            const i=y*m.w+x;
            row+=m.regionalGround?.get(i)==='green'&&m.t[i]===1?'g':m.t[i];
          }
          grid.push(row.replace(/(.)\1{3,}/g,s=>'~'+s.length+'.'+s[0]));
        }
        const places=m.cartography.destinations.filter(d=>d.kind==='service'&&d.r===r);
        const sites=m.blds.filter(b=>b.r===r).map(b=>{
          const id=b.plan?.id||('scenery-'+b.x+'-'+b.y),dest=places.find(d=>d.building===b);
          return {id,name:b.name||b.slot,r,slot:b.slot,x:b.x,y:b.y,w:b.w,h:b.h,
            doors:b.plan?.doors||[],points:b.foundation?.points,grid:b.plan&&Array.from(b.plan.tiles).join(''),
            levels:b.measured?.levels.map(l=>l.name),enter:b.enter,
            service:dest?.type,dest:dest?.id};
        });
        const named=m.cartography.named;
        return {grid,sites,arrival:named.get('town'+r).at,architect:named.get('service:'+r+':architect')?.at,
          bank:places.find(p=>p.type==='bank').at,casino:places.find(p=>p.type==='casino').at,
          civic:places.find(p=>p.type==='civic')?.at};
      });
    },data.map(d=>d.bounds));
    for(const [i,d] of data.entries()){
      captured[i].signature=signatureSpots[i];
      d.grid=captured[i].grid;
      d.buildings=d.buildings.map(saved=>{
        const live=captured[i].sites.find(lot=>lot.id===saved.id);
        if(!live)throw Error('No live lot for '+saved.id);
        return {...saved,...live};
      });
    }
    fs.writeFileSync(path.join(output,'regional-town-atlas.html'),source.replace(script,
      '<script type="application/json" id="survey">'+JSON.stringify(data)+'</script>'));
    const timing=[];
    for(const [width,height] of [[844,390],[390,720],[1280,800]]){
      await page.setViewportSize({width,height});
      for(const [i,site] of captured.entries()){
        if((sample||parade)&&width!==844&&i!==0&&i!==7)continue;
        const kinds=parade?(width===844?['signature','architect']:['signature']):
          sample&&i!==0&&i!==7?['signature','architect']:['signature','arrival','architect','bank','casino','civic'];
        for(const kind of kinds){
          if(!site[kind])throw Error('Missing '+kind+' in region '+(i+1));
          await frame.evaluate(cell=>Scene.hop(...cell),site[kind]);
          await frame.waitForFunction(()=>Scene.debug().viewSettled,null,{timeout:45000});
          await page.screenshot({path:path.join(output,`${width}x${height}-town-${i+1}-${kind}.png`)});
          if(kind==='arrival'){
            const samples=await frame.evaluate(async()=>{
              const {draw}=Scene.debug(),cpu=[],frames=[];
              let prior=performance.now();
              for(let i=0;i<32;i++){
                await new Promise(requestAnimationFrame);
                const start=performance.now();
                if(i)frames.push(start-prior);
                prior=start;draw();cpu.push(performance.now()-start);
              }
              const report=list=>{list.sort((a,b)=>a-b);return [list[Math.floor(list.length*.5)],list[Math.floor(list.length*.95)]];};
              return {cpu:report(cpu),frame:report(frames)};
            });
            timing.push({r:i+1,viewport:[width,height],at:site[kind],...samples});
          }
        }
      }
    }
    fs.writeFileSync(path.join(output,'timing.json'),JSON.stringify(timing,null,2));
    if(errors.length)throw Error(errors.join('\n'));
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
