// Capture a real resident's window view, movement and room on the local fixture.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const measureNamedWorker=require('./measure-town-window.cjs');
require('./browser-path');
const dir=process.argv[2];
if(!dir)throw Error('Provide the absolute evidence directory');
const url=process.env.BW_WINDOW_URL||'http://localhost:31901';
const quick=process.argv.includes('--quick');
const portrait=process.argv.includes('--phone');
const named=process.argv.includes('--named');
const only=process.argv.find(arg=>arg.startsWith('--only='))?.slice(7);
const out=path.resolve(dir);
const sites=[
  {id:'civic-3',r:3,at:[579,760]},
  {id:'civic-7',r:7,at:[642,149]},
  {id:'civic-2',r:2,at:[630,1014]},
  {id:'civic-5',r:5,at:[81,514]},
  {id:'civic-6',r:6,at:[615,423]},
  {id:'civic-4',r:4,at:[358,720]},
  {id:'building-8-345-167',r:8,at:[350,174]},
  {id:'casino-1',r:1,at:[329,942]}
];
async function run(){
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch();
  const reports=[],errors=[];
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url+'/__visual?scene=tallyport');
    await page.waitForSelector('body[data-ready=tallyport]',{timeout:60000});
    const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
    if(await frame.locator('[data-a=coachok]').isVisible())await frame.locator('[data-a=coachok]').click();
    if(named){
      const id='civic-3';
      await frame.evaluate(()=>Scene.hop(579,760));
      await frame.waitForFunction(()=>Scene.debug().viewSettled);
      let first=null,second=null;
      const movements=[];
      for(let i=0;i<95&&!second;i++){
        const event=await frame.evaluate(id=>{
          const {world,regionalWindows}=Scene.debug(),worker=world.ents.find(e=>e.regionalDuty?.b.plan.id===id);
          return {at:[worker.fx,worker.fy],home:worker.regionalDuty.home,target:[worker.tx,worker.ty],
            wait:worker.regionalDuty.wait,windows:regionalWindows().apertures.filter(w=>w.b.plan.id===id&&w.actors.includes(worker.name)).map(w=>w.id)};
        },id);
        const distance=first?Math.hypot(event.at[0]-first.feet[0],event.at[1]-first.feet[1]):0;
        const ready=first?distance>.24&&event.windows.includes(first.key):event.windows.length>0;
        if(ready){
          const proof=await frame.evaluate(measureNamedWorker,{id,key:first?.key??null});
          if(proof&&!proof.outsideSolid&&!proof.outside&&!proof.label){
            if(!first)first=proof;
            else if(Math.hypot(proof.centroid[0]-first.centroid[0],proof.centroid[1]-first.centroid[1])>.7)second=proof;
          }
        }
        movements.push(event);
        if(!second)await page.waitForTimeout(240);
      }
      fs.writeFileSync(path.join(out,'duty-steps.json'),JSON.stringify(movements,null,2));
      if(!first||!second||first.name!==second.name||errors.length)throw Error('Could not record two clean views of the same resident: '+errors.join(','));
      for(const [label,proof] of [['first',first],['second',second]]){
        for(const [state,png] of Object.entries(proof.clips))
          fs.writeFileSync(path.join(out,'hall-assistant-'+label+'-'+state+'.png'),Buffer.from(png.split(',')[1],'base64'));
        delete proof.clips;
      }
      fs.writeFileSync(path.join(out,'same-window-pixel-audit.json'),JSON.stringify({first,second},null,2));
      await page.screenshot({path:path.join(out,'wool-market-east-window.png')});
      return;
    }
    for(const width of portrait?[390]:quick?[844]:[844,390,1280]){
      await page.setViewportSize({width,height:width===844?390:width===390?720:800});
      for(const {id,r,at} of only?sites.filter(site=>site.id===only):quick?sites.slice(0,4):width===844?sites:sites.slice(0,2)){
        await frame.evaluate(at=>Scene.hop(...at),at);
        await frame.waitForFunction(()=>Scene.debug().viewSettled);
        const scan=await frame.evaluate(id=>{
          const d=Scene.debug(),{apertures,bytes,budget,actors}=d.regionalWindows();
          const windows=apertures.filter(w=>w.b.plan.id===id&&!String(w.id).includes('door'))
            .map(w=>({side:w.side,id:w.id,pixel:w.pixel,a:w.a,e:w.e,sill:w.sill,head:w.head,actors:w.actors}));
          const b=d.world.blds.find(b=>b.plan.id===id),worker=d.world.ents.find(e=>e.regionalDuty?.b===b);
          return {windows,bytes,budget,actors,worker:worker?{name:worker.name,at:[worker.fx,worker.fy]}:null};
        },id);
        await page.screenshot({path:path.join(out,width+'-'+id+'-outside.png')});
        if(scan.worker){
          await frame.waitForFunction(({id,at})=>{
            const e=Scene.debug().world.ents.find(e=>e.regionalDuty?.b.plan.id===id);
            return Math.hypot(e.fx-at[0],e.fy-at[1])>.4;
          },{id,at:scan.worker.at},{timeout:10000}).catch(()=>{});
          scan.later=await frame.evaluate(id=>{
            const e=Scene.debug().world.ents.find(e=>e.regionalDuty?.b.plan.id===id);
            return [e.fx,e.fy];
          },id);
          await page.screenshot({path:path.join(out,width+'-'+id+'-outside-later.png')});
        }
        const stage=await frame.locator('#stage').boundingBox();
        const focus=scan.windows.slice().sort((a,b)=>b.actors.length-a.actors.length).find(w=>w.pixel.every(([x,y])=>x>stage.width*.18&&x<stage.width*.8&&y>15&&y<stage.height-32));
        if(focus){
          const center=focus.pixel.reduce(([x,y],[u,v])=>[x+u/4,y+v/4],[0,0]);
          const wheel=(deltaY)=>frame.evaluate(({center,deltaY})=>{
            const canvas=document.querySelector('#stage canvas.game'),rect=canvas.getBoundingClientRect();
            canvas.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY,
              clientX:rect.left+center[0],clientY:rect.top+center[1]}));
            return Scene.debug().zoom;
          },{center,deltaY});
          const zoom=await wheel(-28);
          await page.waitForTimeout(340);
          await page.screenshot({path:path.join(out,width+'-'+id+'-fractional.png')});
          scan.fractionalZoom=zoom;
          await wheel(260);
        }
        if(scan.worker&&width===844){
          // Freeze just the room's actors for the empty-window comparison.
          await frame.evaluate(id=>{
            const {world}=Scene.debug();
            window.bwHiddenRoom=world.ents.filter(e=>e.venueId===id&&!e.hidden);
            for(const e of window.bwHiddenRoom)e.hidden=true;
          },id);
          try{await page.screenshot({path:path.join(out,width+'-'+id+'-empty.png')});}
          finally{await frame.evaluate(()=>{for(const e of window.bwHiddenRoom)e.hidden=false;delete window.bwHiddenRoom;});}
        }
        const samples=await frame.evaluate(async()=>{
          const times=[],frames=[];
          let previous=await new Promise(requestAnimationFrame);
          for(let i=0;i<30;i++){
            const frame=await new Promise(requestAnimationFrame);
            frames.push(frame-previous);previous=frame;
          }
          Scene.pause();
          try{
            for(let i=0;i<20;i++){
              await new Promise(requestAnimationFrame);
              const started=performance.now();
              Scene.debug().draw();times.push(performance.now()-started);
            }
          }finally{Scene.resume();}
          const quantile=(a,n)=>a.sort((x,y)=>x-y)[Math.floor((a.length-1)*n)];
          const cache=Scene.debug().regionalBuildingCache(),window=Scene.debug().regionalWindows();
          return {drawMedian:quantile(times,.5),draw95:quantile(times,.95),frame95:quantile(frames,.95),
            surfaceBytes:cache.surfaces,windowBytes:window.bytes};
        });
        const interior=await frame.evaluate(id=>{
          const b=Scene.debug().world.blds.find(b=>b.plan.id===id),p=b.plan.doors[0].inside;
          return [b.x+p.x,b.y+p.y];
        },id);
        await frame.evaluate(p=>Scene.hop(...p),interior);
        await frame.waitForFunction(()=>Scene.debug().viewSettled);
        await page.screenshot({path:path.join(out,width+'-'+id+'-inside.png')});
        reports.push({width,id,r,...scan,...samples});
      }
    }
    fs.writeFileSync(path.join(out,'windows.json'),JSON.stringify({reports,errors},null,2));
    if(errors.length)throw Error(errors.join('\n'));
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});
