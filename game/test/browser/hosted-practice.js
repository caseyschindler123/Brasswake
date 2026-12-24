const {practiceEntry}=require('./practice-entry');
const {test, expect} = require('@playwright/test');
const {screenshot} = require('./flow');
const {openRequiredBasic}=require('./dungeon-helper');
const {createHash} = require('node:crypto');
const {fixtureAccount, fixtureCharacter} = require('./progression-fixture');
const {registeredPage, closeRegisteredPage} = require('./menu-helpers');
const {waitForSavedCharacter} = require('./intro-helper');

function url(baseURL, route='') {
  const actual = new URL('/Brasswake/index.html'+route,baseURL);
  actual.hostname = '127.0.0.1';
  return actual.href;
}
const keys = ['brasswake.acct.v10','brasswake.sound','brasswake.visibility','brasswake.acct.v10.cloud','brasswake.save.v4','brasswake.weightUnits'];
function savedAccount() {
  const account=fixtureAccount(), world=account.worlds[0];
  account.rev=12;
  account.at=100;
  world.cur=world.main=0;
  world.slots[0]=fixtureCharacter({name:'Saved Rowan',hp:48,pos:[292,910],prologue:{phase:'done'}});
  return account;
}
async function bytes(page) {
  return page.evaluate(names=>Object.fromEntries(names.map(key=>[key,localStorage.getItem(key)])),keys);
}
const fingerprints = data => Object.values(data).map(value=>value==null ? null : createHash('sha256').update(value).digest('hex'));
const tempAccount = page => page.evaluate(()=>JSON.parse(PracticeBoot.storage.getItem('brasswake.acct.v10')));
async function contractReceipt(page) {
  const world=(await tempAccount(page))?.worlds[0];
  const actor=world?.slots[0];
  return {stats:actor?.stats,done:actor?.done,paid:world?.paid,gold:actor?.gold};
}
const pageErrors = page => {
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error' && !message.text().startsWith('Failed to load resource:'))errors.push(message.text());});
  return errors;
};
function pickerErrors(page) {
  const errors = pageErrors(page);
  const cancelledImages = new Map();
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  page.on('requestfailed', request => {
    const reason = request.failure()?.errorText;
    if (request.resourceType() === 'image' && ['Load request cancelled', 'net::ERR_ABORTED'].includes(reason)) {
      cancelledImages.set(request.url(), request);
      return;
    }
    errors.push(request.url() + ': ' + reason);
  });
  page.on('requestfinished', async request => {
    // The browser can replace an image request during navigation. Require a
    // completed response for that same image before clearing its cancellation.
    const cancelled = cancelledImages.get(request.url());
    if (request.resourceType() === 'image' && cancelled && (await request.response())?.ok()
        && cancelledImages.get(request.url()) === cancelled) cancelledImages.delete(request.url());
  });
  return () => errors.concat([...cancelledImages.values()].map(request => request.url() + ': ' + request.failure()?.errorText));
}
async function settleEffects(page) {
  // WebKit reports effect requests cancelled during a tab switch or document
  // navigation as access-control errors. Let real asset failures still surface.
  await expect.poll(() => page.evaluate(() => Sound.status().effects)).toMatchObject({
    loading: [], queued: [],
  });
}
async function settlePickerAssets(page) {
  await settleEffects(page);
  // CSS fonts load on demand, including after same-tab history restores.
  await page.evaluate(async()=>{ await document.fonts.ready; });
}
async function title(page) {
  await expect(page.locator('#registered-menu [data-menu-page="start.world"]:visible')
    .getByRole('heading',{name:'Brasswake',exact:true})).toBeVisible({timeout:45000});
  await expect(page.locator('#artload')).toBeHidden();
}
async function savedTitleBeforeNavigation(page) {
  await title(page);
  await page.getByRole('button',{name:'Offline play',exact:true}).click();
  const offline = page.locator('#registered-menu [data-menu-page="settings.offline"]:visible');
  await expect(offline).toContainText(/\b\d+(?:\.\d+)? MB\b/);
  await offline.getByRole('button',{name:'Back',exact:true}).click();
  await title(page);
  await settlePickerAssets(page);
}
async function exerciseSandbox(page) {
  const sandbox = registeredPage(page,'ledger.progress');
  const fill = sandbox.getByRole('button',{name:'Fill example SQL'});
  const editor = sandbox.getByRole('textbox',{name:'SQL query',exact:true});
  const results = sandbox.getByRole('region',{name:'Query results',exact:true});
  await practiceEntry(page,fill);
  await expect(sandbox.locator('.practice-sql')).toContainText('Ungraded SQL');
  await expect(results).toHaveText(/The sandbox has/);
  await fill.click();
  await expect(editor).toHaveValue(/SELECT /);
  await expect(results).toHaveText(/The sandbox has/);
  await sandbox.getByRole('button',{name:'Run',exact:true}).click();
  await expect(results.getByRole('cell').first()).toHaveText('5');
  expect(await page.evaluate(async()=>{
    const fonts=await document.fonts.load('400 16px "IBM Plex Mono"');
    return fonts.map(font=>font.status);
  })).toEqual(['loaded']);
}

async function practiceNavigation(page,name,press,arrived) {
  const control=page.locator('#practice-bar').getByRole('button',{name,exact:true});
  await expect(control).toHaveAttribute('data-document-navigation','');
  // Reset commits a fresh practice document. Its scene must load its own
  // effects. The outgoing document must still start no effect requests.
  const effects=[], arrivalEffects=[], commits=[], source=page.url();
  const onCommit=frame=>{
    if(frame===page.mainFrame())commits.push(frame.url());
  };
  const watchEffects=request=>{
    const asset=new URL(request.url());
    if(!asset.pathname.includes('/art/fx/'))return;
    if(name==='Reset' && commits.length)arrivalEffects.push(asset.href);
    else effects.push(asset.href);
  };
  page.on('framenavigated',onCommit);
  page.on('request',watchEffects);
  try{
    await press(control);
    await arrived();
  }finally{
    page.off('request',watchEffects);
    page.off('framenavigated',onCommit);
  }
  expect(effects).toEqual([]);
  if(name==='Reset'){
    expect(commits).toEqual([source]);
    const audio=await page.evaluate(()=>({
      supported:!!(window.AudioContext||window.webkitAudioContext),
      state:Sound.state(), cached:Sound.status().effects.cached, enabled:Sound.pref().fx,
    }));
    if(!audio.supported){
      expect(audio.state).toBe('none');
      expect(arrivalEffects).toEqual([]);
      return;
    }
    expect(audio.enabled).toBe(1);
    expect(audio.state).toBe('running');
    const entry=['s_click','s_door_open','s_swing','s_hit',
      ...['stone','wood','soil','snow','sand'].map(s=>'s_step_'+s+'_1'),
      ...['stone','wood','soil','snow','sand','grass'].map(s=>'s_hoof_'+s+'_1')];
    expect(audio.cached).toEqual(expect.arrayContaining(entry));
    const allowed=new Set([...entry,'s_door_close','s_thrust','s_hurt','s_bow','s_miss',
      's_fish_cast','s_fish_catch','s_fish_empty'].map(id=>new URL('art/fx/'+id+'.wav',source).href));
    expect(arrivalEffects.filter(url=>!allowed.has(url))).toEqual([]);
  }
}

async function openPracticeSettings(page) {
  await closeRegisteredPage(registeredPage(page,'ledger.progress'));
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  const settings = registeredPage(page,'settings');
  await expect(settings).toBeVisible();
  return settings;
}

test('hosted practice picker, valid routes and two volatile characters preserve live save and preferences',async({page,context,baseURL},info)=>{
  // The separate tabs, reloads and practice starts each keep their entry limit.
  test.setTimeout(360000);
  if(info.project.name.startsWith('phone')) await page.setViewportSize({width:390,height:720});
  const errors = pickerErrors(page), start = url(baseURL);
  await page.goto(start);
  await savedTitleBeforeNavigation(page);
  await page.evaluate(({keys,account})=>{
    const data=[JSON.stringify(account),'{"mu":0,"fx":0,"muVolume":23,"fxVolume":62}','{"radius":44,"transparency":95}','{"id":"cloud-v1","baseId":"cloud-v1","rev":12}','historic-character-must-survive','metric'];
    keys.forEach((key,index)=>localStorage.setItem(key,data[index]));
  },{keys,account:savedAccount()});
  await page.reload();
  await savedTitleBeforeNavigation(page);
  await expect(page.getByRole('button',{name:/Saved Rowan/})).toBeVisible();
  const original=await bytes(page);
  await page.getByRole('button',{name:'Developer mode',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Developer mode'})).toBeVisible();
  await screenshot(page,info,'hosted-practice-picker');
  await page.getByRole('searchbox').fill('no such activity');
  await expect(page.getByText('No matching activities.')).toBeVisible();
  await page.getByRole('searchbox').fill('SQL sandbox');
  await page.getByRole('button',{name:'SQL sandbox',exact:true}).click();
  await page.getByRole('button',{name:'Back',exact:true}).click();
  await page.getByRole('searchbox').fill('SQL sandbox');
  await page.getByRole('button',{name:'SQL sandbox',exact:true}).click();
  await settlePickerAssets(page);
  await page.getByRole('button',{name:'Start practice'}).click();
  await exerciseSandbox(page);
  await expect(page.getByRole('button',{name:'Fill correct'})).toHaveCount(0);
  await screenshot(page,info,'hosted-practice-sandbox');
  await settleEffects(page);
  const other=await context.newPage();
  await other.goto(url(baseURL,'?practice=sandbox'));
  await practiceEntry(other);
  await expect(other.getByRole('button',{name:'Fill example SQL'})).toBeVisible();
  // Saving a preference and submitting a query use the normal in-document state.
  const practiceSettings = await openPracticeSettings(page);
  await expect(practiceSettings.getByRole('button',{name:/back up|export|import|load save|save now|offline play|download|your saves/i})).toHaveCount(0);
  const units = practiceSettings.getByRole('combobox',{name:'Weight units',exact:true});
  await expect(units).toHaveValue('metric');
  await units.selectOption({label:'Pounds and ounces'});
  await expect(units).toHaveValue('imperial');
  expect(await tempAccount(page)).toBeTruthy();
  expect(await page.evaluate(()=>PracticeBoot.storage.getItem('brasswake.weightUnits'))).toBe('imperial');
  const otherSettings = await openPracticeSettings(other);
  await expect(otherSettings.getByRole('combobox',{name:'Weight units',exact:true})).toHaveValue('metric');
  expect(await other.evaluate(()=>PracticeBoot.storage.getItem('brasswake.weightUnits'))).toBeNull();
  await practiceSettings.getByRole('slider',{name:'Reveal radius',exact:true}).press('End');
  await practiceSettings.getByRole('slider',{name:'Music volume',exact:true}).press('End');
  const practicePrefs=await page.evaluate(()=>[PracticeBoot.storage.getItem('brasswake.visibility'),PracticeBoot.storage.getItem('brasswake.sound')]);
  expect(practicePrefs.map(JSON.parse)).toMatchObject([{radius:64},{muVolume:100}]);
  expect(await other.evaluate(()=>[PracticeBoot.storage.getItem('brasswake.visibility'),PracticeBoot.storage.getItem('brasswake.sound')])).toEqual([null,null]);
  await settlePickerAssets(other);
  await settlePickerAssets(page);
  await other.close();
  expect(fingerprints(await bytes(page))).toEqual(fingerprints(original));
  expect(await page.evaluate(()=>[typeof window.__bw,typeof window.Dev])).toEqual(['undefined','undefined']);
  // A real normal title can still accept a new preference while practice is active.
  await settleEffects(page);
  const live=await context.newPage();
  await live.goto(start);
  await live.getByRole('button',{name:/Saved Rowan/}).click();
  await waitForSavedCharacter(live);
  await expect(live.locator('#hud')).toContainText('Saved Rowan');
  await live.getByRole('button',{name:'Settings',exact:true}).click();
  const liveSettings = live.locator('#registered-menu [data-menu-page="settings"]:visible');
  await liveSettings.getByRole('slider',{name:'Reveal radius'}).press('Home');
  await liveSettings.getByRole('button',{name:'Your saves',exact:true}).click();
  await live.locator('#registered-menu [data-menu-page="settings.saves"]:visible')
    .getByRole('button',{name:'Save now',exact:true}).click();
  const duringPlay=await bytes(live);
  expect(duringPlay[keys[0]]).not.toEqual(original[keys[0]]);
  expect(JSON.parse(duringPlay[keys[2]]).radius).toBe(16);
  // Wait for the ordinary pagehide save to finish before sampling persisted bytes.
  await live.goto(new URL('/__health',start).href);
  const changed=await bytes(live);
  await live.close();
  await settleEffects(page);
  await practiceSettings.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('button',{name:'Ledger',exact:true}).click();
  const ledger=registeredPage(page,'ledger.progress');
  await expect(ledger).toBeVisible();
  const fill=ledger.getByRole('button',{name:'Fill example SQL',exact:true});
  if(!await fill.isVisible())await ledger.getByRole('button',{name:'Sandbox',exact:true}).click();
  await expect(fill).toBeVisible();
  await settlePickerAssets(page);
  await practiceNavigation(page,'Reset',button=>button.click(),async()=>{
    await practiceEntry(page,fill);
    await expect.poll(()=>page.evaluate(()=>PracticeBoot.storage.getItem('brasswake.visibility'))).toBeNull();
  });
  expect(fingerprints(await bytes(page))).toEqual(fingerprints(changed));
  const resetSettings = await openPracticeSettings(page);
  await expect(resetSettings.getByRole('combobox',{name:'Weight units',exact:true})).toHaveValue('metric');
  await settlePickerAssets(page);
  await page.reload();
  await practiceEntry(page,page.getByRole('button',{name:'Fill example SQL'}));
  await settlePickerAssets(page);
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Developer mode'})).toBeVisible({timeout:45000});
  await settlePickerAssets(page);
  await page.goForward();
  await practiceEntry(page,page.getByRole('button',{name:'Fill example SQL'}));
  await settlePickerAssets(page);
  // Holding the button briefly leaves time for a premature audio unlock.
  await practiceNavigation(page,'Activities',button=>button.click({delay:300}),async()=>{
    await expect(page.getByRole('heading',{name:'Developer mode'})).toBeVisible({timeout:45000});
  });
  await page.getByRole('searchbox').fill('SQL sandbox');
  await page.getByRole('button',{name:'SQL sandbox',exact:true}).click();
  await settlePickerAssets(page);
  await page.getByRole('button',{name:'Start practice'}).click();
  await exerciseSandbox(page);
  expect(await page.evaluate(()=>PracticeBoot.storage.getItem('brasswake.visibility'))).toBeNull();
  await settlePickerAssets(page);
  await practiceNavigation(page,'Exit to title',button=>button.click(),async()=>{
    await expect(page.getByRole('button',{name:/Saved Rowan/})).toBeVisible({timeout:45000});
  });
  expect(fingerprints(await bytes(page))).toEqual(fingerprints(changed));
  const invalid=await context.newPage();
  await invalid.goto(url(baseURL,'?practice=shore&practice.rank=45&practice.rank=100'));
  await expect(invalid.getByRole('heading',{name:'Developer mode'})).toBeVisible();
  await expect(invalid.locator('#practice-bar')).toBeHidden();
  expect(fingerprints(await bytes(invalid))).toEqual(fingerprints(changed));
  expect(errors()).toEqual([]);
});

test('hosted practice uses the real contract grader and leaves the receipt until the player runs SQL',async({page,baseURL},info)=>{
  test.setTimeout(95000);
  if(info.project.name.startsWith('phone')) await page.setViewportSize({width:390,height:720});
  const errors = pageErrors(page);
  await page.goto(url(baseURL,'?practice=contract&practice.job=read'));
  await practiceEntry(page);
  const write = page.locator('#enc [data-a=qturn]');
  await expect.poll(async()=>await write.isVisible() || await page.getByRole('button',{name:'Fill correct'}).isVisible()).toBe(true);
  if(await write.isVisible())await write.click();
  const input=page.locator('#enc #sql');
  await expect(input).toBeVisible();
  const initial = await contractReceipt(page);
  expect(initial.stats.q).toBe(0);
  await page.getByRole('button',{name:'Fill incorrect'}).click();
  await expect(input).toHaveValue(/SELECT /);
  const wrong=await input.inputValue();
  await page.getByRole('button',{name:'Fill correct'}).click();
  await expect(input).not.toHaveValue(wrong);
  expect(await contractReceipt(page)).toEqual(initial);
  const run=page.locator('#enc #kb [data-fn=run]');
  await expect(run).toBeVisible();
  await screenshot(page,info,'hosted-practice-graded-sql');
  await page.getByRole('button',{name:'Fill incorrect'}).click();
  await expect(input).toHaveValue(wrong);
  await expect(page.locator('#q-out .practice-grade-result')).toHaveCount(0);
  await run.click();
  await expect(page.locator('#q-out .practice-grade-result')).toHaveText('Wrong SQL');
  const rejected=await contractReceipt(page);
  expect(rejected.stats).toMatchObject({q:initial.stats.q+1,ok:initial.stats.ok});
  expect(rejected.gold).toBe(initial.gold);
  expect(rejected.paid).toEqual(initial.paid);
  await page.getByRole('button',{name:'Fill correct'}).click();
  await expect(input).not.toHaveValue(wrong);
  await expect(page.locator('#q-out .practice-grade-result')).toHaveText('Wrong SQL');
  await run.click();
  await expect(page.locator('#enc')).toContainText('Exercise done');
  await expect(page.locator('#enc .practice-grade-result')).toHaveText('Correct SQL');
  const earned=await contractReceipt(page);
  expect(earned.stats).toMatchObject({q:initial.stats.q+2,ok:initial.stats.ok+1});
  expect(earned.gold).toBeGreaterThan(initial.gold);
  expect(Object.keys(earned.paid)).toHaveLength(Object.keys(initial.paid).length+1);
  expect(errors).toEqual([]);
});

test('hosted practice shares a readable SQL workspace across phone rotation',async({page,baseURL},info)=>{
  test.setTimeout(95000);
  const touch=!!info.project.use.hasTouch;
  const press=control=>touch?control.tap():control.click();
  const sizes=touch?[[390,720],[844,390],[844,320]]:[[1280,800]];
  await page.setViewportSize({width:sizes[0][0],height:sizes[0][1]});
  await page.goto(url(baseURL,'?practice=contract&practice.job=read'));
  await practiceEntry(page);
  const write=page.locator('#enc [data-a=qturn]');
  const fill=page.getByRole('button',{name:'Fill incorrect'});
  await expect(write.or(fill)).toBeVisible();
  if(await write.isVisible())await press(write);
  const editor=page.locator('#enc').getByRole('textbox',{name:'SQL query',exact:true});
  const run=page.locator('#enc #kb [data-fn=run]');
  const tables=page.getByRole('button',{name:'Tables',exact:true});
  const exit=page.getByRole('button',{name:'Exit to title'});
  const question=page.locator('#enc .battle-question');
  const instructions=question.locator('.query-instructions');
  const disclosure=instructions.locator('summary');
  const prompt=question.locator('.ask');
  const visibleHeight=locator=>locator.evaluate(el=>{
    const rect=el.getBoundingClientRect(),viewport=window.visualViewport;
    let top=Math.max(rect.top,viewport.offsetTop), bottom=Math.min(rect.bottom,viewport.offsetTop+viewport.height);
    for(let parent=el.parentElement;parent;parent=parent.parentElement){
      if(getComputedStyle(parent).overflowY==='visible')continue;
      const clip=parent.getBoundingClientRect();
      top=Math.max(top,clip.top);bottom=Math.min(bottom,clip.bottom);
    }
    return Math.max(0,Math.round(bottom-top));
  });
  await press(page.locator('#enc').getByRole('button',{name:'Show keys',exact:true}));
  const firstKey=page.locator('#enc .combat-query-keys').getByRole('button',{name:'q',exact:true});
  await editor.fill('');
  await press(firstKey);
  await expect(editor).toHaveValue('q');
  await press(fill);
  await expect(editor).toHaveValue(/SELECT /);
  const draft=await editor.inputValue();
  await press(tables);
  const reference=page.getByRole('region',{name:'Tables and columns'});
  await expect(reference).toBeVisible();
  const rows=reference.locator(':scope > details').first();
  if(!await rows.evaluate(el=>el.open))await press(rows.locator(':scope > summary'));
  await expect(rows.locator('tbody tr').first()).toBeVisible();
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await expect(editor).toHaveValue(draft);
    await expect(run).toBeInViewport({ratio:1});
    await expect(exit).toBeInViewport({ratio:1});
    const metrics=await page.locator('#enc').evaluate(panel=>Object.fromEntries(
      ['.battle-question','.combat-query-field','.combat-query-reference','.practice-sql','.combat-query-controls'].map(selector=>{
        const el=panel.querySelector(selector),r=el.getBoundingClientRect();
        return [selector,{y:r.y,height:r.height,scrollHeight:el.scrollHeight}];
      })));
    await info.attach(`workspace-${width}x${height}`,{body:JSON.stringify(metrics),contentType:'application/json'});
    await screenshot(page,info,`practice-sql-${width}x${height}`);
    const last=rows.locator('tbody tr:last-child td').last();
    await last.scrollIntoViewIfNeeded();
    await expect.soft(last).toBeInViewport({ratio:.95});
    expect.soft(await visibleHeight(editor),`Editor at ${width}×${height}`).toBeGreaterThanOrEqual(42);
    expect.soft(await visibleHeight(prompt),`Prompt text at ${width}×${height}`).toBeGreaterThanOrEqual(16);
  }
  if(touch){
    await page.setViewportSize({width:390,height:720});
    await press(page.locator('#enc').getByRole('button',{name:'Hide keys',exact:true}));
    const viewport=()=>page.evaluate(()=>[visualViewport.width,visualViewport.height,visualViewport.offsetTop,visualViewport.scale]);
    const beforeTap=await viewport();
    await press(editor);
    await expect(editor).toBeFocused();
    await expect(editor).toHaveAttribute('inputmode','none');
    await expect(page.locator('#app')).not.toHaveClass(/native-keyboard/);
    await expect.poll(viewport).toEqual(beforeTap);
    // The editor tap places the caret on the touched line, so End alone can stop there.
    await editor.press('Control+End');
    expect(await editor.evaluate(el=>[el.selectionStart,el.selectionEnd])).toEqual([draft.length,draft.length]);
    await editor.pressSequentially(' -- draft');
    const typedDraft=await editor.inputValue();
    expect(typedDraft).toBe(draft+' -- draft');
    await editor.press('ArrowLeft');
    const caret=await editor.evaluate(el=>el.selectionStart);
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      await expect(editor).toHaveAttribute('inputmode','none');
      await expect(page.locator('#enc .combat-query-keys')).toBeHidden();
      await expect(page.locator('#app')).not.toHaveClass(/native-keyboard/);
      const heights=await Promise.all([question,editor,tables,run,fill,exit].map(visibleHeight));
      expect.soft(Math.min(...heights),`Prompt, editor, Tables, Run, Fill and Exit at ${width}×${height}: ${heights}`).toBeGreaterThanOrEqual(24);
      const promptHeight=await visibleHeight(prompt);
      expect.soft(promptHeight,`Prompt text at ${width}×${height} with game keys closed`).toBeGreaterThanOrEqual(16);
      await info.attach(`workspace-keys-closed-${width}x${height}`,{body:JSON.stringify({heights,prompt:promptHeight}),contentType:'application/json'});
      await screenshot(page,info,`practice-keys-closed-${width}x${height}`);
      await press(disclosure);
      await expect(instructions).toHaveJSProperty('open',false);
      await expect(prompt).toBeHidden();
      await press(disclosure);
      await expect(instructions).toHaveJSProperty('open',true);
      await expect(editor).toBeFocused();
      expect(await editor.evaluate(el=>el.selectionStart)).toBe(caret);
      await press(page.getByRole('button',{name:'Help',exact:true}));
      await expect(editor).toBeFocused();
      await expect(editor).toHaveValue(typedDraft);
      expect(await editor.evaluate(el=>el.selectionStart)).toBe(caret);
      await expect(page.locator('#enc #sqlhl .caret')).toBeInViewport({ratio:.95});
    }
  }
  await press(run);
  if(touch) await expect(page.locator('#app')).not.toHaveClass(/native-keyboard/);
  const grade=page.locator('#q-out .practice-grade-result');
  await expect(grade).toHaveText('Wrong SQL');
  await grade.scrollIntoViewIfNeeded();
  await expect(grade).toBeInViewport({ratio:.95});
  await press(exit);
  await expect(page.locator('#registered-menu [data-menu-page="start.world"]:visible')
    .getByRole('button',{name:'Developer mode',exact:true})).toBeVisible({timeout:45000});
});

test('hosted practice opens the ropewalk form with a physical direction',async({page,baseURL})=>{
  const errors=pageErrors(page);
  await page.goto(url(baseURL,'?practice=dungeon&practice.job=docket'));
  await practiceEntry(page);
  const form=registeredPage(page,'dungeon.record');
  await expect(form).toContainText('A blue coil is painted');
  await expect(form.getByRole('button',{name:'Fill partial',exact:true})).toHaveCount(0);
  const editor=form.getByRole('textbox',{name:'SQL query',exact:true});
  const run=form.getByRole('button',{name:'Run query',exact:true});
  await editor.fill('SELECT missing_column FROM equipment_checks');
  await run.click();
  await expect(form.getByRole('alert')).toContainText(/column|row/i);
  await editor.fill('SELECT inspection, result FROM equipment_checks');
  await run.click();
  await expect(form.getByText('SQL complete',{exact:true})).toBeVisible();
  await expect(form).toContainText('The line holds fast to the cleat.');
  expect(errors).toEqual([]);
});

test('hosted practice switches from an open contract to live combat through Activities',async({page,baseURL},info)=>{
  test.setTimeout(120000);
  if(info.project.name.startsWith('phone')) await page.setViewportSize({width:390,height:720});
  const errors=pageErrors(page), start=url(baseURL);
  await page.goto(new URL('/__health',start).href);
  await page.evaluate(({key, account})=>localStorage.setItem(key,JSON.stringify(account)),{key:keys[0],account:savedAccount()});
  const original=fingerprints(await bytes(page));
  await page.goto(url(baseURL,'?practice=contract&practice.job=read'));
  const bar=page.locator('#practice-bar');
  await practiceEntry(page,bar);
  const turn=page.locator('#enc [data-a=qturn]');
  const fill=page.getByRole('button',{name:'Fill correct'});
  await expect(turn.or(fill)).toBeVisible();
  if(await turn.isVisible())await turn.click();
  await fill.click();
  await expect(page.locator('#enc #sql')).toHaveValue(/SELECT/);

  const first=(await tempAccount(page)).worlds[0].slots[0];
  await expect(bar.getByRole('button',{name:'Reset',exact:true})).toBeVisible();
  await expect(bar.getByRole('button',{name:'Exit to title',exact:true})).toBeVisible();
  await screenshot(page,info,'practice-activities-during-contract-sql');
  await settleEffects(page);
  await bar.getByRole('button',{name:'Activities',exact:true}).click();
  await expect(page).toHaveURL(url(baseURL,'?practice=menu'));
  await expect(page.getByRole('heading',{name:'Developer mode'})).toBeVisible();
  expect(await tempAccount(page)).toBeNull();
  expect(fingerprints(await bytes(page))).toEqual(original);

  await page.getByRole('searchbox').fill('Live combat');
  await page.getByRole('button',{name:'Live combat',exact:true}).click();
  await settleEffects(page);
  await page.getByRole('button',{name:'Start practice'}).click();
  await expect(bar.locator('[data-practice-label]')).toHaveText('Live combat',{timeout:45000});
  await openRequiredBasic(page,page.locator('#combat-bar [data-id="basic.swords"]'));
  await expect(registeredPage(page,'combat').getByRole('textbox',{name:'SQL query',exact:true})).toBeVisible();
  const second=(await tempAccount(page)).worlds[0].slots[0];
  expect(second.uid).not.toBe(first.uid);
  await settleEffects(page);
  await bar.getByRole('button',{name:'Exit to title',exact:true}).click();
  await expect(page).toHaveURL(start);
  await expect(page.getByRole('button',{name:/Saved Rowan/})).toBeVisible();
  expect(fingerprints(await bytes(page))).toEqual(original);
  expect(errors).toEqual([]);
});

test('hosted practice opens both public poker presets and grades their table reads',async({page,baseURL},info)=>{
  test.setTimeout(120000);
  const touch=!!info.project.use.hasTouch;
  const press=button=>touch?button.tap():button.click();
  if(touch)await page.setViewportSize({width:390,height:720});
  // The Capital preset opens tournament registration on a real weekend.
  await page.clock.setFixedTime(new Date(2026,11,6,13));
  const errors=pageErrors(page), start=url(baseURL);
  await page.goto(new URL('/__health',start).href);
  await page.evaluate(({key,account})=>localStorage.setItem(key,JSON.stringify(account)),{key:keys[0],account:savedAccount()});
  const original=fingerprints(await bytes(page));
  await page.goto(start);
  await savedTitleBeforeNavigation(page);
  await press(page.getByRole('button',{name:'Developer mode',exact:true}));
  const bar=page.locator('#practice-bar'), table=registeredPage(page,'games.poker');
  const read=table.getByRole('button',{name:'Read the table',exact:true});
  const run=table.getByRole('button',{name:'Run query',exact:true});
  const editor=table.getByRole('textbox',{name:'SQL query',exact:true});
  const receipt=table.locator('.menu-ui-details');

  for(const [value,label] of [['poker','Poker · read the table'],['capital','Capital Poker · read the table']]){
    await expect(page.getByRole('heading',{name:'Developer mode'})).toBeVisible();
    await page.getByRole('searchbox').fill('Casino reads');
    await press(page.getByRole('button',{name:'Casino reads',exact:true}));
    await page.getByRole('combobox',{name:'Table',exact:true}).selectOption({label});
    await settlePickerAssets(page);
    await press(page.getByRole('button',{name:'Start practice',exact:true}));
    await expect(page).toHaveURL(url(baseURL,`?practice=casino&practice.game=${value}`));
    await expect(bar.locator('[data-practice-label]')).toHaveText('Casino reads',{timeout:45000});
    if(value==='capital'){
      const room=registeredPage(page,'games.tournament');
      await expect(room.getByRole('heading',{name:'Capital Open',exact:true})).toBeVisible();
      await expect(room).toContainText('10 tables · 60 seats');
      await press(room.getByRole('button',{name:'Enter · 500 gold',exact:true}));
      await expect(receipt).toContainText('60 left · 10 tables · 6 paid');
    }else{
      await expect(table.getByRole('heading',{name:"Brasswake Hold'em"})).toBeVisible({timeout:45000});
      await expect(receipt).not.toContainText('60 left · 10 tables · 6 paid');
      // The first hand can end before the big blind gets a turn.
      const next=table.getByRole('button',{name:'Next hand',exact:true});
      await expect(read.or(next)).toBeVisible();
      if(await next.isVisible())await press(next);
    }
    await expect(read).toBeEnabled();
    await press(read);
    await expect(editor).toBeVisible();
    if(value==='poker'){
      await editor.fill('SELECT * FROM hands');
    }else{
      const instructions=table.locator('.combat-query-instructions > p');
      await expect(instructions).toBeVisible();
      await expect(instructions).toContainText('One submission.');
      await expect(table.locator('.combat-query-ability')).toContainText('tables · 6 paid');
      const prompt=await instructions.textContent();
      const sql=await page.evaluate(prompt=>{
        for(let street=0;street<4;street++){
          const form=Poker.readForm(Poker.ROOM[7].guard,street);
          if(prompt.includes(form.ask))return form.sql;
        }
        throw Error('The Capital table did not show its active SQL prompt');
      },prompt);
      await editor.fill(sql);
      await expect(editor).toHaveValue(sql);
    }
    await press(run);
    await expect(receipt).toContainText(value==='poker'?/no such table: hands.*read is spent/i:/Correct SQL\./);
    await expect(read).toBeDisabled();
    await receipt.scrollIntoViewIfNeeded();
    await expect(receipt).toBeInViewport({ratio:.95});
    await screenshot(page,info,`practice-${value}-receipt`);
    await settlePickerAssets(page);
    await press(bar.getByRole('button',{name:value==='poker'?'Activities':'Exit to title',exact:true}));
    if(value==='poker')await expect(page).toHaveURL(url(baseURL,'?practice=menu'));
  }
  await expect(page).toHaveURL(start);
  await expect(page.getByRole('button',{name:/Saved Rowan/})).toBeVisible();
  expect(fingerprints(await bytes(page))).toEqual(original);
  expect(errors).toEqual([]);
});

test('hosted practice ignores an active cloud and hot adapter',async({page,context,baseURL})=>{
  test.setTimeout(90000);
  const account=savedAccount();
  account.rev=100;
  account.worlds[0].slots[0].name='Cloud Rowan';
  await context.addInitScript(snapshot=>{
    window.fixtureCalls=[];
    const calls=window.fixtureCalls;
    window.claude={
      hot:{snapshot:()=>calls.push('snapshot'),ready:start=>{calls.push('ready');start({});}},
      use:service=>{
        calls.push(service);
        if(service==='user')return {id:()=> 'hosted-practice-test'};
        return {doc:path=>({
          get:async()=>{calls.push('get');return {exists:true,data:()=>({id:'cloud-remote',json:JSON.stringify(snapshot)})};},
          set:async()=>{calls.push('set');}
        })};
      }
    };
  },account);
  const live=await context.newPage();
  await live.goto(url(baseURL));
  await expect(live.getByRole('button',{name:/Cloud Rowan/})).toBeVisible({timeout:45000});
  const original=await bytes(live), liveCalls=await live.evaluate(()=>fixtureCalls.slice());
  expect(liveCalls).toEqual(expect.arrayContaining(['snapshot','ready','user','db','get']));
  await page.goto(url(baseURL,'?practice=sandbox'));
  await exerciseSandbox(page);
  expect(await page.evaluate(()=>fixtureCalls)).toEqual([]);
  expect(fingerprints(await bytes(page))).toEqual(fingerprints(original));
  expect(await live.evaluate(()=>fixtureCalls)).toEqual(liveCalls);
});

test('installed package navigates into practice with networking disabled',async({page,context,baseURL},info)=>{
  test.skip(info.project.name!=='desktop-chromium','The full immutable release only needs one download.');
  test.setTimeout(240000);
  const start=url(baseURL);
  await page.goto(start);
  await title(page);
  await registeredPage(page,'start.world').getByRole('button',{name:'Offline play',exact:true}).click();
  const offline=registeredPage(page,'settings.offline');
  const download=offline.getByRole('button',{name:'Download for offline play',exact:true});
  await expect(download).toBeEnabled({timeout:35000});
  await download.click();
  await expect(offline.getByText('Ready for offline play',{exact:true})).toBeVisible({timeout:175000});
  const release=await page.locator('meta[name=brasswake-release]').getAttribute('content');
  expect(release).toMatch(/^[a-f0-9]{64}$/);
  const original=await bytes(page);
  await context.setOffline(true);
  try {
    await page.reload();
    await page.getByRole('button',{name:'Developer mode',exact:true}).click();
    await page.getByRole('searchbox').fill('SQL sandbox');
    await page.getByRole('button',{name:'SQL sandbox',exact:true}).click();
    await page.getByRole('button',{name:'Start practice'}).click();
    await exerciseSandbox(page);
    expect(await page.locator('meta[name=brasswake-release]').getAttribute('content')).toBe(release);
    expect(await page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
    expect(fingerprints(await bytes(page))).toEqual(fingerprints(original));
  }finally{await context.setOffline(false);}
});
