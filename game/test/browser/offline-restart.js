const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const {newHero,hero,openMagery,setMagery,titleReady,offlineStatus,saveNow,sandboxQuery}=require('./offline-flow');
const {sessionAction,sessionPage,backSession}=require('./session-ui');
const {registeredPage,closeRegisteredPage}=require('./menu-helpers');
const {waitForSavedCharacter}=require('./intro-helper');
const {screenshot}=require('./flow');

test('offline copy survives browser shutdown and a stopped server',async({browserName},info)=>{
  test.setTimeout(240000);
  const game=path.resolve(__dirname,'../..');
  const server=spawn(process.execPath,[path.join(game,'test/server.js')],{
    cwd:game,windowsHide:true,stdio:['ignore','pipe','pipe'],
    env:{...process.env,BW_TEST_PORT:'0',BW_DIST:path.resolve(game,process.env.BW_DIST||'dist')}
  });
  const stopServer=async()=>{if(server.exitCode===null&&!server.signalCode)await new Promise(resolve=>{server.once('exit',resolve);server.kill();});};
  const work=path.resolve(game,'../work');
  let context,directory;
  try{
    const port=await new Promise((resolve,reject)=>{
      let output='';server.stdout.on('data',chunk=>{output+=chunk;const m=output.match(/http:\/\/localhost:(\d+)/);if(m)resolve(m[1]);});
      server.once('error',reject);server.once('exit',()=>reject(new Error('Offline restart server exited before readiness')));
    });
    const url='http://localhost:'+port+'/Brasswake/',type=require('playwright')[browserName];
    fs.mkdirSync(work,{recursive:true});
    /* Keep Windows browser cache filenames below the native path-length limit. */
    directory=fs.mkdtempSync(path.join(work,'pwa-'));
    /* WebKit's persistent Windows cache has deeper paths than Chromium's. */
    const profile=process.platform==='win32'&&browserName==='webkit'?path.toNamespacedPath(directory):directory;
    const options={...info.project.use.launchOptions,headless:true,viewport:info.project.use.viewport,
      isMobile:!!info.project.use.isMobile,hasTouch:!!info.project.use.hasTouch};
    context=await type.launchPersistentContext(profile,options);
    let page=context.pages()[0]||await context.newPage();await page.goto(url);
    await titleReady(page);
    const launchURL=await page.evaluate(async()=>{
      const manifestURL=document.querySelector('link[rel="manifest"]').href;
      const response=await fetch(manifestURL);
      const manifest=await response.json();
      if(manifest.display!=='standalone')throw Error('The game manifest no longer declares standalone display');
      return new URL(manifest.start_url,manifestURL).href;
    });
    await sessionAction(page,'download').click();
    await expect(offlineStatus(page)).toHaveText(/^(Ready for offline play|Download incomplete)$/,{timeout:120000});
    expect(await offlineStatus(page).textContent(),await sessionPage(page,'settings.offline').locator('.menu-ui-note').textContent()).toBe('Ready for offline play');
    await backSession(page);
    await newHero(page);await hero(page);
    await setMagery(page,2);
    await page.evaluate(()=>{
      const {S}=__bw;
      const sword={id:'offline-watchman',name:'Watchman’s Arming Sword',slot:'weapon',v:28,
        w:'swords',rarity:'common',tier:1,stats:{}};
      S.inv.push(sword);S.eq.weapon=sword.id;S.eq.armor=null;
      Object.assign(S.app,{body:0,build:0,wear:0});
    });
    await saveNow(page);await page.waitForLoadState('networkidle');
    const inspect=async(label,tab)=>{
      try {
        const snapshot=await tab.evaluate(async root=>{
          const prefix='brasswake-offline-v1:'+new URL(root).pathname+':';
          const names=(await caches.keys()).filter(n=>n.startsWith(prefix));
          const result={names,control:navigator.serviceWorker.controller?.state,registration:(await navigator.serviceWorker.getRegistration(root))?.active?.state};
          if(await caches.has('cold-observation')) result.cold=await (await (await caches.open('cold-observation')).match(root+'__cold__')).json();
          for (const name of names){
            const cache=await caches.open(name), keys=await cache.keys();
            if(name===prefix+'meta'){
              result.active=await (await cache.match(root+'__offline_active'))?.json();
              result.metaKeys=keys.map(k=>new URL(k.url).pathname.replace(/pin_.*/,'pin'));
              continue;
            }
            const marker=await (await cache.match(root+'__offline_complete__'))?.json();
            const urls=new Set(keys.map(k=>k.url));
            const missing=marker?.files.filter(f=>!urls.has(root+f.url)).map(f=>f.url);
            const html=await cache.match(root+'index.html');
            result[name]={count:keys.length,marker:marker?.version,manifest:marker?.files.length,missing:missing?.length,examples:missing?.slice(0,5),index:html?.status,bytes:(await html?.arrayBuffer())?.byteLength};
          }
          return result;
        },url);
        console.log('Cold snapshot '+label,JSON.stringify(snapshot));
      } catch(e){console.log('Cold snapshot '+label+' failed',e.message);}
    };
    const profileSize=label=>{
      try {
        const files=fs.readdirSync(directory,{recursive:true,withFileTypes:true}).filter(x=>x.isFile()&&/cacheStorage/i.test(x.parentPath));
        console.log('Cold disk '+label,files.length,files.reduce((n,x)=>n+fs.statSync(path.join(x.parentPath,x.name)).size,0));
      }catch(e){console.log('Cold disk '+label+' failed',e.code);}
    };
    await context.close();context=null;await stopServer();
    /* The original server is gone, in addition to the browser's offline flag. */
    await expect(async()=>{await fetch(url,{signal:AbortSignal.timeout(2000)});}).rejects.toThrow();
    const coldStart=async cycle=>{
    context=await type.launchPersistentContext(profile,{...options,offline:true});
    page=context.pages()[0]||await context.newPage();
    const start=Date.now();
    try{await page.goto(launchURL);}
    catch(error){
      console.log('Cold failure',cycle,Date.now()-start,error.message);
      profileSize('failed');
      try {
        const observer=await context.newPage();
        const probe=new URL('/__read_only__',url).href;
        await observer.route(probe,r=>r.fulfill({contentType:'text/html',body:'<title>cache inspection</title>'}));
        await observer.goto(probe,{timeout:5000});
        await inspect('after-failure',observer);
      }catch(e){console.log('Cold offline observation failed',e.message);}
      throw error;
    }
    console.log('Cold navigation',cycle,Date.now()-start);
    await inspect('after-launch-'+cycle,page);
    };
    await coldStart(1);
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    await sessionAction(page,'offline').click();
    await expect(offlineStatus(page)).toHaveText('Ready for offline play',{timeout:20000});
    await backSession(page);
    await expect(sessionAction(page,'play')).toContainText('Plane Traveller');
    await screenshot(page,info,'offline-restarted-browser-title');
    await sessionAction(page,'play').click();
    await waitForSavedCharacter(page);
    await hero(page);
    const coldSwing=await page.evaluate(async()=>{
      const scene=Scene.debug(), P=scene.P;
      const start=performance.now(), target={fx:P.fx+.65,fy:P.fy-.65};
      if(__bw.S.eq.weapon!=='offline-watchman')throw Error('Offline weapon was not restored');
      P.d8=6;
      Scene.FX.swing('me',target,'swords');
      do {
        scene.draw();
        const image=scene.heroPaintImage();
        if(image?.illustratedAction&&image.gait==='swing'&&!image.pendingParts){
          return {milliseconds:performance.now()-start,phase:image.gaitFrame,cache:scene.npcCache()};
        }
        await new Promise(resolve=>requestAnimationFrame(resolve));
      } while(P.atk>0&&performance.now()-start<1500);
      throw Error('Illustrated swing did not render after offline restart');
    });
    expect(coldSwing.cache.assetBytes).toBeLessThanOrEqual(coldSwing.cache.assetLimit);
    expect(coldSwing.cache.bytes).toBeLessThanOrEqual(coldSwing.cache.budgetBytes);
    await info.attach('offline-first-illustrated-swing',{body:JSON.stringify(coldSwing),contentType:'application/json'});
    await openMagery(page);
    expect(await page.evaluate(()=>__bw.S.progression.correctionRemaining)).toBe(8);
    await closeRegisteredPage(registeredPage(page,'character.detail'));
    await sandboxQuery(page,'SELECT 91 AS restart_check','91');
    await screenshot(page,info,'offline-restarted-browser-query');
    // Diagnostic only. Every launch must work, and the first error ends the observation.
    for(let cycle=2;cycle<=6;++cycle){
      await context.close();context=null;
      await coldStart(cycle);
      await expect(page.locator('#artload')).toBeHidden({timeout:45000});
      await sessionAction(page,'offline').click();
      await expect(offlineStatus(page)).toHaveText('Ready for offline play',{timeout:20000});
    }
  }finally{
    if(context)await context.close();
    await stopServer();
    if(directory&&path.dirname(path.resolve(directory))===work)
      fs.rmSync(directory,{recursive:true,force:true,maxRetries:3});
  }
});
