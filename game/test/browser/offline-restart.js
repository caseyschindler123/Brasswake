const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const path=require('node:path');
const fs=require('node:fs');
const {expectOfflineEntryAudio,newHero,hero,openMagery,setMagery,titleReady,offlineStatus,saveNow,sandboxQuery}=require('./offline-flow');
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
    await context.close();context=null;await stopServer();
    /* The original server is gone, in addition to the browser's offline flag. */
    await expect(async()=>{await fetch(url,{signal:AbortSignal.timeout(2000)});}).rejects.toThrow();
    context=await type.launchPersistentContext(profile,{...options,offline:true});
    page=context.pages()[0]||await context.newPage();await page.goto(launchURL);
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    await sessionAction(page,'offline').click();
    await expect(offlineStatus(page)).toHaveText('Ready for offline play',{timeout:20000});
    await backSession(page);
    await expect(sessionAction(page,'play')).toContainText('Plane Traveller');
    await screenshot(page,info,'offline-restarted-browser-title');
    await sessionAction(page,'play').click();
    await waitForSavedCharacter(page);
    await expectOfflineEntryAudio(page);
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
  }finally{
    if(context)await context.close();
    await stopServer();
    if(directory&&path.dirname(path.resolve(directory))===work)
      fs.rmSync(directory,{recursive:true,force:true,maxRetries:3});
  }
});
