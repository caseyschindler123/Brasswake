const {test,expect}=require('@playwright/test');
const {spawn}=require('node:child_process');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs');
const {newHero,hero,openMagery,setMagery}=require('./offline-flow');
const {waitForSavedCharacter}=require('./intro-helper');
const {screenshot}=require('./flow');

function storageSnapshot(page,url) {
  return page.evaluate(async address=>{
    const scope=new URL(address);
    const prefix='brasswake-offline-v1:'+scope.pathname+':';
    const cacheNames=await caches.keys();
    const key=name=>new URL('__offline_'+name,scope).href;
    const meta=cacheNames.includes(prefix+'meta')?await caches.open(prefix+'meta'):null;
    const active=await meta?.match(key('active'));
    const copies=[];
    for(const name of cacheNames.filter(name=>name.startsWith(prefix)&&name!==prefix+'meta')){
      const cache=await caches.open(name);
      const entries=new Set((await cache.keys()).map(request=>request.url));
      const marker=await cache.match(key('complete__'));
      const manifest=await marker?.json();
      const index=await cache.match(new URL('index.html',scope).href);
      const body=index&&await index.arrayBuffer();
      const digest=body&&await crypto.subtle.digest('SHA-256',body);
      const hash=digest&&Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
      copies.push({name,entries:entries.size,manifestEntries:manifest?.files.length,
        firstMissing:manifest?.files.find(file=>!entries.has(new URL(file.url,scope).href))?.url,
        indexBytes:body?.byteLength,indexHash:hash,
        expectedIndexHash:manifest?.files.find(file=>file.url==='index.html')?.sha256});
    }
    const storage=navigator.storage;
    return {origin:scope.origin,persisted:await storage?.persisted?.(),estimate:await storage?.estimate?.(),
      active:await active?.json(),registered:!!(await navigator.serviceWorker.getRegistration(scope.href))?.active,
      accountKeys:Object.keys(localStorage).filter(name=>name.startsWith('brasswake.acct.')),copies};
  },url);
}

async function reportStorage(page,url,phase) {
  try {
    console.log(JSON.stringify({phase,...await storageSnapshot(page,url)}));
  } catch(error) {
    console.log(JSON.stringify({phase,storageError:error.message}));
  }
}

async function inspectAfterColdFailure(context,page,url) {
  const inspector=http.createServer((request,response)=>{
    response.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});
    response.end('<!doctype html><title>Read-only offline storage diagnostic</title>');
  });
  try {
    // Only after the original navigation has failed. This out-of-scope page
    // exposes the surviving same-origin browser data without running the game.
    const address=new URL(url);
    await new Promise((resolve,reject)=>inspector.once('error',reject).listen(Number(address.port),'127.0.0.1',resolve));
    await context.setOffline(false);
    await page.goto(new URL('/__offline_storage_diagnostic',address).href,{timeout:5000});
    await reportStorage(page,url,'offline-storage-after-failure');
  } catch(error) {
    console.log(JSON.stringify({phase:'offline-storage-inspection-error',error:error.message}));
  } finally {
    if(inspector.listening)await new Promise(resolve=>inspector.close(resolve));
  }
}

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
    const options={headless:true,viewport:info.project.use.viewport,
      isMobile:!!info.project.use.isMobile,hasTouch:!!info.project.use.hasTouch};
    context=await type.launchPersistentContext(profile,options);
    let page=context.pages()[0]||await context.newPage();await page.goto(url);
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    await expect(page.locator('#title [data-a=offlinedownload]')).toBeEnabled({timeout:25000});
    await page.locator('#title [data-a=offlinedownload]').click();
    await expect(page.locator('#title [data-offline-title]')).toHaveText(/^(Ready for offline play|Download incomplete)$/,{timeout:120000});
    expect(await page.locator('#title [data-offline-title]').textContent(),await page.locator('#title [data-offline-note]').textContent()).toBe('Ready for offline play');
    await reportStorage(page,url,'offline-storage-after-download');
    await newHero(page);await hero(page);
    await setMagery(page,2);
    await page.evaluate(()=>{
      const {S}=__bw;
      const sword={id:'offline-watchman',name:'Watchman’s Arming Sword',slot:'weapon',v:28,
        w:'swords',rarity:'common',tier:1,stats:{}};
      S.inv.push(sword);S.eq.weapon=sword.id;S.eq.armor=null;
      Object.assign(S.app,{body:0,build:0,wear:0});
    });
    await page.locator('[data-a=charactersettings]').click();await page.locator('#view [data-a=savenow]').click();await page.waitForLoadState('networkidle');
    await context.close();context=null;await stopServer();
    /* The original server is gone, in addition to the browser's offline flag. */
    await expect(async()=>{await fetch(url,{signal:AbortSignal.timeout(2000)});}).rejects.toThrow();
    context=await type.launchPersistentContext(profile,{...options,offline:true});
    page=context.pages()[0]||await context.newPage();
    try {
      await page.goto(url);
    } catch(error) {
      await inspectAfterColdFailure(context,page,url);
      throw error;
    }
    await reportStorage(page,url,'offline-storage-after-cold-start');
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    await expect(page.locator('#title [data-offline-title]')).toHaveText('Ready for offline play',{timeout:20000});
    await expect(page.locator('[data-a=playslot]')).toContainText('Plane Traveller');
    await screenshot(page,info,'offline-restarted-browser-title');
    await page.locator('[data-a=playslot]').click();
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
    await expect(page.locator('#sheet')).toContainText('38 / 45');
    expect(await page.evaluate(()=>__bw.S.progression.correctionRemaining)).toBe(8);
    await page.locator('#sheet .sheet-x').click();
    await page.locator('#nav [data-t=ledger]').click();const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
    await page.locator('[data-a=lsub][data-s=sandbox]').click();await page.getByRole('button',{name:'Write SQL'}).click();await page.locator('#view #sql').fill('SELECT 91 AS restart_check');
    await page.locator('[data-a=conrun]').click();await expect(page.locator('#con-out td')).toHaveText('91');
    await screenshot(page,info,'offline-restarted-browser-query');
  }finally{
    if(context)await context.close();
    await stopServer();
    if(directory&&path.dirname(path.resolve(directory))===work)
      fs.rmSync(directory,{recursive:true,force:true,maxRetries:3});
  }
});
