const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium,webkit}=require('playwright');

const [origin,target,profile='desktop']=process.argv.slice(2);
assert.ok(origin&&target,'Usage: node test/eightfold-captures.cjs LOCAL_ORIGIN OUTPUT_DIRECTORY [desktop|phone|webkit]');
assert.equal(new URL(origin).hostname,'localhost');
assert.ok(['desktop','phone','webkit'].includes(profile));

async function measure(){
  const browser=await (profile==='webkit'?webkit:chromium).launch();
  const started=process.hrtime.bigint();
  try{
    const phone=profile!=='desktop';
    const viewport=phone?{width:390,height:720}:{width:1280,height:800};
    const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone,deviceScaleFactor:1,serviceWorkers:'block'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const tester=await page.request.get(origin+'/release.json');
    assert.ok(tester.ok());
    const release=await tester.json();
    const cdp=profile!=='webkit'?await page.context().newCDPSession(page):null;
    await cdp?.send('Performance.enable');
    await page.goto(origin+'/__visual?scene=tallyport');
    const ready=page.locator('body:is([data-ready],[data-error])');
    await ready.waitFor({timeout:90000});
    assert.equal(await ready.getAttribute('data-ready'),'tallyport',await ready.getAttribute('data-error'));
    const fixtureReadyMs=Number(process.hrtime.bigint()-started)/1e6;
    const game=page.frames().find(frame=>frame.parentFrame());
    const result=await game.evaluate(()=>{
      const scene=Scene.debug(),w=scene.world;
      return {size:[w.w,w.h],position:Scene.pos(),
        typedPlanes:Object.fromEntries(Object.entries(w).filter(([,v])=>ArrayBuffer.isView(v))
          .map(([k,v])=>[k,v.byteLength])),
        bridges:w.raisedBridges?.map(b=>({name:b.name,knots:b.knots,wet:b.steps.filter(s=>s[2]).length}))||[],
      };
    });
    await fs.mkdir(target,{recursive:true});
    const centres=[['west-bank',[-8,3]],['east-bank',[19,3]]];
    for(const [name,offset] of centres){
      const at=await game.evaluate(([dx,dy])=>{
        const [x,y]=Scene.towns()[1],pos=Scene.safePosition([x+dx,y+dy],1);
        Scene.hop(...pos);
        return pos;
      },offset);
      await game.waitForFunction(()=>!Scene.traveling()&&Scene.debug().viewSettled);
      await page.screenshot({path:path.join(target,profile+'-'+name+'.png')});
      result[name]=at;
    }
    const intervals=await game.evaluate(()=>new Promise(resolve=>{
      let prior=null;
      const ticks=[];
      function tick(time){
        if(prior!==null)ticks.push(time-prior);
        prior=time;
        if(ticks.length===120)resolve(ticks);else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }));
    const sorted=[...intervals].sort((a,b)=>a-b);
    const percentile=p=>sorted[Math.ceil(sorted.length*p)-1];
    const metric=await cdp?.send('Performance.getMetrics');
    const evidence={...result,...release,profile,viewport,fixtureReadyMs,errors,
      frames:{p50:percentile(.5),p95:percentile(.95),p99:percentile(.99),over50:intervals.filter(ms=>ms>50).length},
      sampledJSHeapBytes:metric?.metrics.find(m=>m.name==='JSHeapUsedSize')?.value,
    };
    await fs.writeFile(path.join(target,profile+'-capture.json'),JSON.stringify(evidence,null,2));
    console.log(JSON.stringify(evidence));
    assert.deepEqual(errors,[]);
  }finally{
    await browser.close();
  }
}

measure().catch(error=>{console.error(error);process.exitCode=1;});
