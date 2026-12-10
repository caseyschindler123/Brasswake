const {chooseCreationAppearance}=require('./creation-helper');
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const {createHash}=require('node:crypto');
const {setTimeout:delay}=require('node:timers/promises');
const {screenshot}=require('./flow');
async function dismissCoach(page){const button=page.locator('[data-a=coachok]');if(await button.isVisible())await button.click();}
const {skipArrival,waitForSavedCharacter}=require('./intro-helper');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
async function titleReady(page){await expect(page.locator('#artload')).toBeHidden({timeout:45000});await expect(page.locator('#title [data-a=offlinedownload]')).toBeEnabled({timeout:25000});}
async function hero(page){await page.locator('#nav [data-t=hero]').click();await dismissCoach(page);await page.locator('[data-a=skilltab][data-id=skills]').click();}
async function openMagery(page){await page.locator('#view [data-a=progressdetail][data-id=magery]').click();}
async function setMagery(page,count){
  await page.locator('#hud [data-a=progression]').click();
  await page.locator('#sheet summary').getByText('Retrain',{exact:true}).click();
  await page.locator('#sheet [data-a=progression][data-id=creation]').click();
  await page.locator('#sheet [data-a=progressdetail][data-id=magery]').click();
  await page.locator('#sheet #progress-count').fill(String(count));
  await page.locator('#sheet [data-a=progressadjust]').click();
  await page.locator('#sheet [data-a=confirmprogress]').click();
  await page.locator('#sheet .sheet-x').click();
}
async function newHero(page){await page.locator('[data-a=newslot]').first().click();await chooseCreationAppearance(page,'Plane Traveller',"mage");await page.locator('[data-a=begin]').click();await skipArrival(page,'Plane Traveller');}
async function downloadFile(page){
  await page.getByRole('button',{name:'Back up save',exact:true}).click();
  const pending=page.waitForEvent('download');await page.locator('[data-a=savefile]').click();const download=await pending;
  return {name:download.suggestedFilename(),bytes:await fs.readFile(await download.path())};
}
const HOSTED_DOWNLOAD_TIMEOUT_MS=240000;
const HOSTED_DOWNLOAD_IDLE_MS=60000;

async function waitForHostedOfflineDownload(page){
  const card=page.locator('#title .offline-card');
  const started=performance.now();
  let lastProgress=started,verifiedBytes=0;
  for(;;){
    const sample=await card.evaluate(element=>{
      const progress=element.querySelector('[data-offline-progress]');
      return {
        title:element.querySelector('[data-offline-title]').textContent,
        note:element.querySelector('[data-offline-note]').textContent,
        bytes:progress.value,
        total:progress.max
      };
    },null,{timeout:5000});
    const now=performance.now();
    const detail=`${sample.bytes}/${sample.total} verified bytes`;
    if(sample.title==='Download incomplete'||sample.title==='Previous offline copy is safe'){
      throw new Error(`Hosted offline download failed at ${detail}: ${sample.note}`);
    }
    if(now-started>=HOSTED_DOWNLOAD_TIMEOUT_MS){
      throw new Error(`Hosted offline download exceeded ${HOSTED_DOWNLOAD_TIMEOUT_MS/1000}s at ${detail}`);
    }
    if(sample.bytes>verifiedBytes){
      verifiedBytes=sample.bytes;
      lastProgress=now;
    }
    if(sample.title==='Ready for offline play'){
      expect(sample.bytes,'The worker reported ready before every byte was verified').toBe(sample.total);
      return sample.bytes;
    }
    if(now-lastProgress>=HOSTED_DOWNLOAD_IDLE_MS){
      throw new Error(`Hosted offline download made no verified-byte progress for ${HOSTED_DOWNLOAD_IDLE_MS/1000}s at ${detail}: ${sample.note}`);
    }
    await delay(500);
  }
}

async function offlineFlow(page,context,info,{url='/Brasswake/',live=false}={}){
  const pageErrors=[];page.on('pageerror',e=>pageErrors.push(String(e)));
  /* Exercise browser downloads predictably; the native share path has separate coverage. */
  await context.addInitScript(()=>Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false}));
  await page.goto(url);await titleReady(page);
  await expect(page.locator('#title .offline-card')).toContainText('MB');
  await screenshot(page,info,'offline-before-download');
  await page.locator('#title [data-a=offlinedownload]').click();
  const verifiedBytes=live?await waitForHostedOfflineDownload(page):null;
  if(!live)await expect(page.locator('#title [data-offline-title]')).toHaveText('Ready for offline play',{timeout:120000});
  await expect(page.locator('#title [data-a=offlinedownload]')).toBeHidden();
  await expect(page.locator('#title [data-a=savenow]')).toBeInViewport();
  const m=await page.evaluate(async()=>await(await fetch('offline-manifest.json',{cache:'no-store'})).json());
  if(live)expect(verifiedBytes,'The completed copy must match the hosted manifest byte count').toBe(m.bytes);
  await screenshot(page,info,'offline-ready-title');
  await newHero(page);await hero(page);
  await setMagery(page,2);
  await page.locator('[data-a=charactersettings]').click();await page.locator('#view [data-a=savenow]').click();await expect(page.locator('#view [data-save-status]')).toContainText('Saved on this device');
  const backup=await downloadFile(page);expect(backup.name).toMatch(/^Brasswake-save-.+\.txt$/);
  const account=JSON.parse(Buffer.from(backup.bytes.toString().trim(),'base64').toString('utf8'));
  expect(account.worlds).toHaveLength(3);expect(account.worlds[account.world].slots[0]).toMatchObject({name:'Plane Traveller',sk:{magery:38},progression:{era:1,correctionRemaining:8}});
  await screenshot(page,info,'offline-save-file');await page.locator('.sheet-x').click();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);await page.close();
  const reopened=await context.newPage();reopened.on('pageerror',e=>pageErrors.push(String(e)));
  await reopened.goto(url);await expect(reopened.locator('#artload')).toBeHidden({timeout:45000});
  await expect(reopened.locator('#title [data-offline-title]')).toHaveText('Ready for offline play',{timeout:20000});
  await expect(reopened.locator('[data-a=playslot]')).toContainText('Plane Traveller');
  const assets=[m.files.find(f=>/^art\/dun\/.+\.webp$/.test(f.url)),m.files.find(f=>/^art\/mu\/m_crystal\.mp3$/.test(f.url)),m.files.find(f=>f.url==='vendor/fonts/IBMPlexMono-Regular.ttf')];
  for(const asset of assets){expect(asset).toBeTruthy();const bytes=await reopened.evaluate(async url=>[...new Uint8Array(await(await fetch(url)).arrayBuffer())],asset.url);expect(sha(Buffer.from(bytes))).toBe(asset.sha256);}
  await reopened.locator('[data-a=playslot]').click();
  await waitForSavedCharacter(reopened);
  await hero(reopened);await openMagery(reopened);
  await expect(reopened.locator('#sheet')).toContainText('38 / 45');await reopened.locator('#sheet .sheet-x').click();
  await reopened.locator('#nav [data-t=ledger]').click();await dismissCoach(reopened);await reopened.locator('[data-a=lsub][data-s=sandbox]').click();await reopened.getByRole('button',{name:'Write SQL'}).click();
  await reopened.locator('#view #sql').fill('SELECT 43 AS airplane_check');await reopened.locator('[data-a=conrun]').click();await expect(reopened.locator('#con-out td')).toHaveText('43');
  await hero(reopened);await setMagery(reopened,2);
  await reopened.locator('[data-a=charactersettings]').click();await reopened.locator('#view [data-a=savenow]').click();await expect(reopened.locator('#view [data-save-status]')).toContainText('Saved on this device');
  const planeBackup=await downloadFile(reopened);
  const planeAccount=JSON.parse(Buffer.from(planeBackup.bytes.toString().trim(),'base64').toString('utf8'));
  expect(planeAccount.worlds[planeAccount.world].slots[0]).toMatchObject({sk:{magery:36},progression:{era:1,correctionRemaining:6}});
  await reopened.locator('.sheet-x').click();
  await screenshot(reopened,info,'offline-playing-and-saving');
  await reopened.locator('#view [data-a=import]').click();
  await reopened.locator('#save-file').setInputFiles({name:backup.name,mimeType:'text/plain',buffer:backup.bytes});
  await expect(reopened.locator('#save-file-status')).toContainText('Choose Load');
  await screenshot(reopened,info,'offline-load-file');
  await reopened.locator('[data-a=doimport]').click({noWaitAfter:true});
  await expect(reopened.locator('#sheet')).toBeHidden();
  await waitForSavedCharacter(reopened);
  await hero(reopened);await openMagery(reopened);
  await expect(reopened.locator('#sheet')).toContainText('38 / 45');
  await reopened.waitForLoadState('networkidle');await reopened.reload();
  await expect(reopened.locator('[data-a=playslot]')).toContainText('Plane Traveller');
  if(live)expect(await reopened.evaluate(()=>typeof window.__bw)).toBe('undefined');
  expect(pageErrors).toEqual([]);await reopened.close();await context.setOffline(false);
}

module.exports={offlineFlow,hero,newHero,openMagery,setMagery,HOSTED_DOWNLOAD_TIMEOUT_MS};
