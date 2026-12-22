const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const {screenshot}=require('./flow');
const {offlineFlow,hero,newHero,openSaveOptions}=require('./offline-flow');
const {sessionAction,sessionPage,sessionField,sessionStatus,backSession}=require('./session-ui');
const {closeRegisteredPage}=require('./menu-helpers');
const importPage=page=>sessionPage(page,'settings.saves.import');
const fileInput=page=>importPage(page).getByLabel('Choose a save file');
const {waitForSavedCharacter}=require('./intro-helper');
const http=require('node:http');
const path=require('node:path');
const {createHash}=require('node:crypto');

test('real offline updates retain the previous copy on failure and isolate already open tabs',async({page,context})=>{
  test.setTimeout(90000);
  const worker=await fs.readFile(path.join(__dirname,'../../src/service-worker.js'));
  const hash=b=>createHash('sha256').update(b).digest('hex');let label='one',broken=false,transient=false;
  const versions={};
  function release(){const bodies={'index.html':'<!DOCTYPE html><h1>'+label+'</h1>','vendor/sql-asm.js':'SQL '+label,'art/later.webp':'ART '+label};const files=Object.entries(bodies).map(([url,b])=>({url,bytes:Buffer.byteLength(b),sha256:hash(b)}));const manifest={version:hash(label),bytes:files.reduce((n,f)=>n+f.bytes,0),files};versions[label]=manifest.version;return {bodies,manifest};}
  const server=http.createServer((req,res)=>{
    const file=req.url.split('?')[0].replace(/^\/Brasswake\//,''),r=release();
    if(file==='service-worker.js'){res.setHeader('Content-Type','application/javascript');return res.end(worker);}
    if(file==='offline-manifest.json'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(r.manifest));}
    if(file==='art/later.webp'&&(broken||transient)){transient=false;res.statusCode=503;return res.end('Interrupted');}
    res.setHeader('Content-Type',file===''||file==='index.html'?'text/html':'application/octet-stream');res.end(r.bodies[file||'index.html']);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const root='http://localhost:'+server.address().port+'/Brasswake/';
  try {
    await page.goto(root);await page.evaluate(async()=>{await navigator.serviceWorker.register('service-worker.js');await navigator.serviceWorker.ready;});
    async function message(target,type,version){return target.evaluate(({type,version})=>new Promise(async resolve=>{const r=await navigator.serviceWorker.ready,c=new MessageChannel();c.port1.onmessage=e=>{if(e.data.type!=='progress'){c.port1.close();resolve(e.data);}};r.active.postMessage({type,version},[c.port2]);}),{type,version});}
    expect((await message(page,'download',versions.one)).type).toBe('done');
    await page.reload();await expect(page.locator('h1')).toHaveText('one');await message(page,'status',versions.one);
    label='two';broken=true;expect((await message(page,'download',versions.one)).type).toBe('error');
    expect((await message(page,'status',versions.one)).version).toBe(versions.one);
    broken=false;transient=true;
    expect((await message(page,'download',versions.one)).type).toBe('done');
    expect(transient).toBe(false);
    expect(await page.evaluate(async()=>await(await fetch('art/later.webp')).text())).toBe('ART one');
    await context.setOffline(true);const next=await context.newPage();await next.goto(root);await expect(next.locator('h1')).toHaveText('two');
    expect(await next.evaluate(async()=>await(await fetch('vendor/sql-asm.js')).text())).toBe('SQL two');
    expect((await message(next,'status',versions.two)).ready).toBe(true);
    await next.evaluate(async()=>{const names=await caches.keys();for(const name of names){const cache=await caches.open(name);const response=await cache.match(new URL('index.html',location.href));if(response&&(await response.text()).includes('<h1>two'))await cache.delete(new URL('art/later.webp',location.href));}});
    expect((await message(next,'status',versions.two)).ready).toBe(false);await next.close();
  }finally{await context.setOffline(false);await new Promise(resolve=>server.close(resolve));}
});
test('pre-update copy exports the original account and restores the chosen world and character',async({page,context},info)=>{
  test.setTimeout(120000);
  const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
  const a=fixtureAccount();
  a.world=1;
  for(const [i,name] of ['Other World','Before Update'].entries()){
    a.worlds[i].slots[0]=fixtureCharacter({name,v:9});
    a.worlds[i].main=a.worlds[i].cur=0;
  }
  const raw=JSON.stringify(a);
  await context.addInitScript(()=>Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false}));
  await page.goto('/__health');
  await page.evaluate(value=>{
    localStorage.setItem('brasswake.acct.v10',value);
    localStorage.setItem('brasswake.acct.v10.before-update',JSON.stringify({
      version:1,build:'1'.repeat(64),copies:[1,2].map(days=>({
        at:Date.now()-days*86400000,raw:JSON.stringify({...JSON.parse(value),world:0,rev:days})
      }))
    }));
  },raw);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'saves').click();
  await sessionAction(page,'save').click();
  await expect(sessionPage(page,'settings.saves')).toContainText('Saved on this device');
  await sessionAction(page,'backup').click();
  const copies=sessionAction(page,'priorFile');
  await expect(copies).toHaveCount(3);
  if(info.project.name==='phone-chromium')await page.setViewportSize({width:390,height:720});
  await expect(copies.first()).toBeVisible();
  await copies.last().scrollIntoViewIfNeeded();
  await expect(copies.last()).toBeInViewport();
  await screenshot(page,info,'before-update-backups');
  const pending=page.waitForEvent('download');
  await copies.first().click();
  const download=await pending;
  expect(download.suggestedFilename()).toMatch(/^Brasswake-save-before-update-.*\.txt$/);
  const buffer=await fs.readFile(await download.path());
  expect(Buffer.from(buffer.toString().trim(),'base64').toString()).toBe(raw);
  await page.goto('/__health');
  await page.evaluate(()=>localStorage.removeItem('brasswake.acct.v10'));
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'saves').click();
  await sessionAction(page,'import').click();
  await fileInput(page).setInputFiles({name:download.suggestedFilename(),mimeType:'text/plain',buffer});
  await expect(sessionStatus(page)).toContainText('Choose Load');
  await sessionAction(page,'load').click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  const restored=await page.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.acct.v10')));
  expect(restored.world).toBe(1);
  expect(restored.worlds[1].slots[0].name).toBe('Before Update');
  expect(restored.worlds[0].slots[0].name).toBe('Other World');
});

test('offline download cold reopens with SQL, all assets, saves and portable files',async({page,context},info)=>{
  test.setTimeout(240000);await offlineFlow(page,context,info);
});
test('failed device saves stay visible and file backups remain available',async({page,context},info)=>{
  await context.addInitScript(()=>Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false}));
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});await newHero(page);await hero(page);
  const before=await page.evaluate(()=>{window.originalSet=Storage.prototype.setItem;const saved=localStorage.getItem('brasswake.acct.v10');Storage.prototype.setItem=function(k,v){if(k==='brasswake.acct.v10')throw new DOMException('Full','QuotaExceededError');return originalSet.call(this,k,v);};return saved;});
  await openSaveOptions(page);await sessionAction(page,'save').click();
  await expect(page.locator('#save-warning')).toBeVisible();
  await expect(sessionPage(page,'settings.saves')).toContainText('could not be saved');
  expect(await page.evaluate(()=>localStorage.getItem('brasswake.acct.v10'))).toBe(before);
  await screenshot(page,info,'save-storage-warning');
  await closeRegisteredPage(sessionPage(page,'settings.saves'));
  await page.locator('#save-warning').getByRole('button',{name:'Back up save'}).click();
  const pending=page.waitForEvent('download');await sessionAction(page,'saveFile').click();
  const download=await pending,backup=await fs.readFile(await download.path());expect(JSON.parse(Buffer.from(backup.toString().trim(),'base64')).worlds[0].slots[0].name).toBe('Plane Traveller');
  await closeRegisteredPage(sessionPage(page,'settings.saves.backup'));
  await page.evaluate(()=>{Storage.prototype.setItem=originalSet;});
  await openSaveOptions(page);await sessionAction(page,'save').click();
  await expect(page.locator('#save-warning')).toBeHidden();
});
test('save-file import waits for confirmation and native sharing receives the full account',async({page})=>{
  // Create a hero and restore twice, including a fresh start with no local save.
  test.setTimeout(165000);
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});await newHero(page);await hero(page);
  await openSaveOptions(page);
  await page.evaluate(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});navigator.share=async({files})=>{window.sharedSave={name:files[0].name,code:await files[0].text()};};});
  await sessionAction(page,'backup').click();await sessionAction(page,'saveFile').click();
  await expect(sessionStatus(page)).toContainText('shared');
  const shared=await page.evaluate(()=>sharedSave);expect(JSON.parse(Buffer.from(shared.code.trim(),'base64')).worlds).toHaveLength(3);
  await backSession(page);await sessionAction(page,'import').click();
  await fileInput(page).setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('not a save')});await expect(sessionStatus(page)).toContainText('not a valid');
  expect(await sessionField(page,'code').inputValue()).toBe('');
  await fileInput(page).setInputFiles({name:shared.name,mimeType:'text/plain',buffer:Buffer.from(shared.code)});await expect(sessionStatus(page)).toContainText('Choose Load');
  await expect(importPage(page)).toBeVisible();await sessionAction(page,'load').click({noWaitAfter:true});await expect(importPage(page)).toBeHidden();
  await waitForSavedCharacter(page);
  await page.waitForLoadState('networkidle');await page.goto('/__health');
  await page.evaluate(()=>localStorage.removeItem('brasswake.acct.v10'));
  await page.goto('/index.html?visual_test=1');await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await expect(sessionAction(page,'play')).toHaveCount(0);
  await sessionAction(page,'saves').click();
  await sessionAction(page,'import').click();
  await fileInput(page).setInputFiles({name:shared.name,mimeType:'text/plain',buffer:Buffer.from(shared.code)});
  await expect(sessionStatus(page)).toContainText('Choose Load');await sessionAction(page,'load').click({noWaitAfter:true});
  await waitForSavedCharacter(page);await expect(page.locator('#hud')).toContainText('Plane Traveller');
});
