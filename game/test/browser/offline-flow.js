const {chooseCreationAppearance,sessionAction,sessionPage,sessionStatus,backSession,openSettings}=require('./session-ui');
const {registeredPage,registeredAction,selectRegisteredSection,closeRegisteredPage}=require('./menu-helpers');
const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const {createHash}=require('node:crypto');
const {setTimeout:delay}=require('node:timers/promises');
const {screenshot}=require('./flow');
async function dismissCoach(page){const button=page.locator('[data-a=coachok]');if(await button.isVisible())await button.click();}
const {skipArrival,waitForSavedCharacter}=require('./intro-helper');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const offlinePage=page=>sessionPage(page,'settings.offline');
const offlineStatus=page=>offlinePage(page).locator('[data-session-offline-status]');
async function titleReady(page){
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page,'offline').click();
  await expect(sessionAction(page,'download')).toBeEnabled({timeout:25000});
}
async function hero(page){
  await page.locator('#nav [data-t=hero]').click();
  await dismissCoach(page);
  await selectRegisteredSection(registeredPage(page,'character'),'skills','character.section');
}
async function openMagery(page){
  const menu=registeredPage(page,'character');
  const skill=registeredAction(menu,'character.inspect','magery');
  await expect(skill).toContainText('38');
  await skill.click();
  await expect(registeredPage(page,'character.detail')).toContainText('38 / 45');
  await expect(registeredPage(page,'character.detail').getByRole('heading',{name:'Magery'})).toBeVisible();
}
async function sandboxQuery(page,query,result){
  await page.locator('#nav [data-t=ledger]').click();
  await dismissCoach(page);
  const ledger=registeredPage(page,'ledger.progress');
  const sandbox=ledger.locator('[data-registered-activity="sandbox"]');
  await selectRegisteredSection(ledger,'sandbox','ledger.section',sandbox);
  await sandbox.getByRole('textbox',{name:'SQL query',exact:true}).fill(query);
  await sandbox.getByRole('button',{name:'Run',exact:true}).click();
  await expect(sandbox.getByRole('region',{name:'Query results'}).locator('td')).toHaveText(result);
  await closeRegisteredPage(ledger);
}
async function openSaveOptions(page){
  await openSettings(page);
  await sessionAction(page,'saves').click();
}
async function saveNow(page){
  await openSaveOptions(page);
  await sessionAction(page,'save').click();
  await expect(sessionPage(page,'settings.saves')).toContainText('Saved on this device');
}
async function setMagery(page,count){
  const character=registeredPage(page,'character');
  if(await character.isVisible())await closeRegisteredPage(character);
  await page.locator('#hud [data-a=progression]').click();
  const detail=registeredPage(page,'character.detail');
  const review=registeredPage(page,'character.review');
  await selectRegisteredSection(character,'development','character.section');
  await registeredAction(character,'character.inspect','retrain-creation').click();
  await registeredAction(detail,'character.command','reclaim').click();
  await selectRegisteredSection(character,'skills','character.section');
  await registeredAction(character,'character.inspect','magery').click();
  await detail.getByRole('spinbutton').fill(String(count));
  await registeredAction(detail,'character.command','set-points').click();
  await expect(detail).toContainText(count+' staged');
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await character.getByRole('button',{name:'Review changes',exact:true}).click();
  await registeredAction(review,'character.command','confirm-points').click();
  await closeRegisteredPage(character);
}
async function newHero(page){await sessionAction(page,'new').first().click();await chooseCreationAppearance(page,'Plane Traveller',"mage");await sessionAction(page,'begin').click();await skipArrival(page,'Plane Traveller');}
async function downloadFile(page){
  await page.getByRole('button',{name:'Back up save',exact:true}).click();
  const pending=page.waitForEvent('download');await sessionAction(page,'saveFile').click();const download=await pending;
  return {name:download.suggestedFilename(),bytes:await fs.readFile(await download.path())};
}
const HOSTED_DOWNLOAD_TIMEOUT_MS=240000;
const HOSTED_DOWNLOAD_IDLE_MS=60000;

async function waitForHostedOfflineDownload(page){
  const card=offlinePage(page);
  const started=performance.now();
  let lastProgress=started,verifiedBytes=0;
  for(;;){
    const sample=await card.evaluate(element=>{
      const progress=element.querySelector('progress[aria-label=\'Offline download progress\']');
      return {
        title:element.querySelector('[data-session-offline-status]').textContent,
        note:element.querySelector('.menu-ui-note').textContent,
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

async function expectOfflineEntryAudio(page) {
  // Read once on entry, before further gestures can unlock or warm sound.
  const audio = await page.evaluate(() => ({
    supported: !!(window.AudioContext || window.webkitAudioContext),
    scene: Scene.musicContext(),
    preferences: Sound.pref(),
    context: Sound.state(),
    playing: Sound.playing(),
    cached: Sound.status().effects.cached
  }));
  expect(audio.scene).toMatchObject({ region: 1, town: true });
  expect(audio.preferences).toMatchObject({ mu: 1, fx: 1 });
  if (!audio.supported) {
    expect(audio.context).toBe('none');
    return;
  }
  expect(audio.context).toBe('running');
  expect(audio.playing).toMatch(/^m_tallyport(?:_day|_night)?$/);
  expect(audio.cached).toEqual(expect.arrayContaining(['s_click', 's_step_stone_1']));
}

async function offlineFlow(page,context,info,{url='/Brasswake/',live=false}={}){
  const pageErrors=[];page.on('pageerror',e=>pageErrors.push(String(e)));
  /* Exercise browser downloads predictably; the native share path has separate coverage. */
  await context.addInitScript(()=>Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false}));
  await page.goto(url);await titleReady(page);
  await expect(offlinePage(page)).toContainText('MB');
  await screenshot(page,info,'offline-before-download');
  await sessionAction(page,'download').click();
  const verifiedBytes=live?await waitForHostedOfflineDownload(page):null;
  if(!live)await expect(offlineStatus(page)).toHaveText('Ready for offline play',{timeout:120000});
  await expect(sessionAction(page,'download')).toBeHidden();
  await backSession(page);
  await sessionAction(page,'saves').click();
  await expect(sessionAction(page,'save')).toBeInViewport();
  await backSession(page);
  const m=await page.evaluate(async()=>await(await fetch('offline-manifest.json',{cache:'no-store'})).json());
  if(live)expect(verifiedBytes,'The completed copy must match the hosted manifest byte count').toBe(m.bytes);
  await screenshot(page,info,'offline-ready-title');
  await newHero(page);await hero(page);
  await setMagery(page,2);
  await saveNow(page);
  const backup=await downloadFile(page);expect(backup.name).toMatch(/^Brasswake-save-.+\.txt$/);
  const account=JSON.parse(Buffer.from(backup.bytes.toString().trim(),'base64').toString('utf8'));
  expect(account.worlds).toHaveLength(3);expect(account.worlds[account.world].slots[0]).toMatchObject({name:'Plane Traveller',sk:{magery:38},progression:{era:1,correctionRemaining:8}});
  await screenshot(page,info,'offline-save-file');await backSession(page);
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);await page.close();
  const reopened=await context.newPage();reopened.on('pageerror',e=>pageErrors.push(String(e)));
  await reopened.goto(url);await expect(reopened.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(reopened,'offline').click();
  await expect(offlineStatus(reopened)).toHaveText('Ready for offline play',{timeout:20000});
  await backSession(reopened);
  await expect(sessionAction(reopened,'play')).toContainText('Plane Traveller');
  const assets=[m.files.find(f=>/^art\/dun\/.+\.webp$/.test(f.url)),m.files.find(f=>/^art\/mu\/m_crystal\.mp3$/.test(f.url)),m.files.find(f=>f.url==='vendor/fonts/IBMPlexMono-Regular.ttf')];
  for(const asset of assets){expect(asset).toBeTruthy();const bytes=await reopened.evaluate(async url=>[...new Uint8Array(await(await fetch(url)).arrayBuffer())],asset.url);expect(sha(Buffer.from(bytes))).toBe(asset.sha256);}
  await sessionAction(reopened,'play').click();
  await waitForSavedCharacter(reopened);
  await expectOfflineEntryAudio(reopened);
  await hero(reopened);await openMagery(reopened);
  await closeRegisteredPage(registeredPage(reopened,'character.detail'));
  await sandboxQuery(reopened,'SELECT 43 AS airplane_check','43');
  await hero(reopened);await setMagery(reopened,2);
  await saveNow(reopened);
  const planeBackup=await downloadFile(reopened);
  const planeAccount=JSON.parse(Buffer.from(planeBackup.bytes.toString().trim(),'base64').toString('utf8'));
  expect(planeAccount.worlds[planeAccount.world].slots[0]).toMatchObject({sk:{magery:36},progression:{era:1,correctionRemaining:6}});
  await backSession(reopened);
  await screenshot(reopened,info,'offline-playing-and-saving');
  await sessionAction(reopened,'import').click();
  await sessionPage(reopened,'settings.saves.import').getByLabel('Choose a save file').setInputFiles({name:backup.name,mimeType:'text/plain',buffer:backup.bytes});
  await expect(sessionStatus(reopened)).toContainText('Choose Load');
  await screenshot(reopened,info,'offline-load-file');
  await sessionAction(reopened,'load').click({noWaitAfter:true});
  await expect(sessionPage(reopened,'settings.saves.import')).toBeHidden();
  await waitForSavedCharacter(reopened);
  await hero(reopened);await openMagery(reopened);

  await reopened.waitForLoadState('networkidle');await reopened.reload();
  await expect(sessionAction(reopened,'play')).toContainText('Plane Traveller');
  if(live)expect(await reopened.evaluate(()=>typeof window.__bw)).toBe('undefined');
  expect(pageErrors).toEqual([]);await reopened.close();await context.setOffline(false);
}

module.exports={offlineFlow,expectOfflineEntryAudio,hero,newHero,openMagery,setMagery,HOSTED_DOWNLOAD_TIMEOUT_MS,offlineStatus,titleReady,openSaveOptions,saveNow,sandboxQuery};
