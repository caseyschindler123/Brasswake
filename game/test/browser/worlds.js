const { chooseCreationAppearance, chooseWorld, openSettings, returnToCharacters: returnCharacters,
  sessionAction, sessionField, sessionPage, backSession, classChoice } = require('./session-ui');
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {skipArrival,waitForSavedCharacter}=require('./intro-helper');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
test.beforeEach(async({page})=>{await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));});

async function ready(page){await expect(page.locator('#artload')).toBeHidden({timeout:45000});}



test('frame timing copies a DPR 3 report across phone rotation and visibility changes', async ({browser, baseURL}, info) => {
  test.skip(info.project.name === 'desktop-chromium', 'Exercises the touch viewport');
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  try {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'standalone', { value: true });
      Object.defineProperty(navigator, 'clipboard', { value: {
        writeText: async text => { window.copiedFrameReport = JSON.parse(text); },
      } });
    });
    await page.goto(`${baseURL}/index.html?visual_test=1`);
    await ready(page);
    await sessionAction(page, 'new').first().click();
    await chooseCreationAppearance(page, 'Frame Tester', 'warrior');
    await sessionAction(page, 'begin').click();
    await expect(page.locator('#hud-calendar')).toBeHidden();
    await skipArrival(page, 'Frame Tester');
    await expect(page.locator('#hud-calendar')).toBeVisible();


    await openSettings(page);

    await page.getByRole('button', { name: 'Start recording' }).click();
    await page.evaluate(async () => {
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.setViewportSize({ width: 844, height: 390 });
    await page.evaluate(async () => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
    });
    await openSettings(page);

    await page.getByRole('button', { name: 'Stop and copy report' }).click();
    const report = await page.evaluate(() => window.copiedFrameReport);
    expect(report.start).toMatchObject({ dpr: 3, standalone: true, viewport: [390,844] });
    expect(report.end).toMatchObject({ dpr: 3, standalone: true, viewport: [844,390] });
    expect(report.start.safeArea).toEqual([0,0,0,0]);
    expect(report.end.safeArea).toEqual([0,0,0,0]);
    expect(report.start.overlay[0]).toBeGreaterThan(0);
    expect(report.end.overlay[0]).toBeGreaterThan(report.start.overlay[0]);
    expect(report.interruptions).toBeGreaterThanOrEqual(1);
    expect(report.samples).toBeGreaterThan(4);
    expect(report.samples).toBe(report.intervalsMs.length);
    expect(report.worstMs).toBeGreaterThanOrEqual(report.p95Ms);
    expect(await page.evaluate(() => Scene.frameCaptureActive())).toBe(false);
  } finally {
    await page.context().close();
  }
});

test('character creation keeps the name visible through keyboard pan, input and rotation', async ({page}, info) => {
  test.skip(info.project.name === 'desktop-chromium', 'Exercises the coarse-pointer phone shell');
  await page.setViewportSize({width:844, height:390});
  await page.addInitScript(() => {
    const viewport = window.visualViewport;
    const simulated = {};
    let editingName = false;
    window.nameInputViewportReads = 0;
    window.addEventListener('input', event => {
      editingName = event.target.id === 'cr-name';
    }, true);
    window.addEventListener('input', () => { editingName = false; });
    for (const key of ['height','offsetTop']) {
      const original = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(viewport), key).get;
      Object.defineProperty(viewport, key, {get: () => {
        if (editingName && key === 'height') window.nameInputViewportReads++;
        return simulated[key] ?? original.call(viewport);
      }});
    }
    window.simulateNameKeyboard = (height, offsetTop, event) => {
      Object.assign(simulated, {height, offsetTop});
      viewport.dispatchEvent(new Event(event));
    };
  });
  await page.goto('/index.html?visual_test=1');
  await ready(page);
  await sessionAction(page, 'new').first().click();
  const name = sessionField(page, 'name');
  await name.focus();
  await page.evaluate(() => window.simulateNameKeyboard(102, 0, 'resize'));
  await name.pressSequentially('Marigold FarmerXY');
  await expect(name).toHaveValue('Marigold FarmerX');
  expect(await page.evaluate(() => window.nameInputViewportReads),
    'Typing into a settled viewport should not run the phone layout').toBe(0);
  await name.press('End');
  await name.press('ArrowLeft');
  await name.press('Backspace');
  await name.press('Z');
  const withinViewport = () => name.evaluate(field => {
    const r = field.getBoundingClientRect();
    const v = visualViewport;
    return field === document.activeElement && r.top >= v.offsetTop - 1 &&
      r.bottom <= v.offsetTop + v.height + 1;
  });
  await expect.poll(withinViewport).toBe(true);
  await expect(name).toHaveValue('Marigold FarmeZX');
  await expect.poll(() => name.evaluate(field => field.selectionStart)).toBe(15);
  await page.evaluate(() => window.simulateNameKeyboard(94, 35, 'scroll'));
  await expect.poll(withinViewport).toBe(true);
  await screenshot(page, info, 'creation-landscape-keyboard');
  await page.setViewportSize({width:390,height:720});
  await page.evaluate(() => {
    window.simulateNameKeyboard(310, 0, 'resize');
    window.dispatchEvent(new Event('orientationchange'));
  });
  await expect.poll(withinViewport).toBe(true);
  await screenshot(page, info, 'creation-portrait-keyboard');
  await page.evaluate(() => window.simulateNameKeyboard(undefined, undefined, 'resize'));
  await classChoice(page, 'thief').click();
  await expect(sessionAction(page, 'appearance')).toBeEnabled();
  await expect(name).toHaveValue('Marigold FarmeZX');
  await name.focus();
  await page.evaluate(() => window.simulateNameKeyboard(310, 0, 'resize'));
  await expect.poll(withinViewport).toBe(true);
});

test('free creation controls change the real turning and walking preview and persist appearance',async({page},info)=>{
  const warmBackdrops=new Set();
  page.on('requestfinished',request=>{
    const path=new URL(request.url()).pathname;
    if (/\/art\/bg\/S0[123]\.jpg$/.test(path)) warmBackdrops.add(path);
  });
  const errors=observeErrors(page);await page.goto('/index.html?visual_test=1');await ready(page);
  await sessionAction(page, 'new').first().click();
  const nameField = sessionField(page, 'name');
  const next = sessionAction(page, 'appearance');
  await classChoice(page, 'thief').click();
  await nameField.fill('  ');
  await expect(next).toBeDisabled();
  const savedName = 'Jose\u0301 雪';
  await page.keyboard.insertText(savedName + ' ');
  await expect(nameField).toHaveValue('  ' + savedName + ' ');
  await expect(next).toBeEnabled();
  if (info.project.name === 'desktop-chromium') await screenshot(page, info, 'creation-desktop-name');
  await next.click();
  await page.getByRole('combobox',{name:'Body',exact:true}).selectOption('1');
  const styles=page.getByRole('combobox',{name:'Hair style',exact:true});
  await expect(styles.locator('option')).toHaveText(['Ponytail','Long','Low braid']);
  await expect(styles).toHaveValue('ponytail');
  const skinTone=page.getByRole('combobox',{name:'Skin tone',exact:true});
  await skinTone.selectOption('dark');
  await expect(styles.locator('option')).toHaveText(['Ponytail','Long','Low braid']);
  await expect(styles).toHaveValue('ponytail');
  await skinTone.selectOption('standard');
  const preview=sessionPage(page, 'start.appearance').locator('[data-session-preview]');
  const picture=()=>preview.evaluate(c=>c.toDataURL());
  await expect.poll(()=>preview.evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0))).toBe(true);
  const tied=await picture();
  await styles.selectOption('braid');
  await expect.poll(picture).not.toBe(tied);
  const braid=await picture();
  await styles.selectOption('long');
  await expect.poll(picture).not.toBe(braid);
  await expect.poll(picture).not.toBe(tied);
  await page.getByRole('combobox',{name:'Body',exact:true}).selectOption('0');
  await expect(page.getByRole('combobox',{name:'Build',exact:true})).toHaveCount(0);
  await expect(skinTone.locator('option')).toHaveText(['Standard','Dark','Light']);
  await skinTone.selectOption('dark');
  await expect(styles.locator('option')).toHaveText(['Shoulder-length','Gathered','Short','Shaggy']);
  await expect(styles).toHaveValue('shoulder');
  const colours=page.getByRole('combobox',{name:'Hair color',exact:true});
  await expect(colours.locator('option')).toHaveCount(7);
  await expect(page.getByRole('combobox',{name:'Facial hair',exact:true})).toHaveCount(0);
  await expect.poll(()=>preview.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).some((n,i)=>i%4===3&&n>0))).toBe(true);
  const shoulder=await picture();
  await styles.selectOption('short');
  await expect.poll(picture).not.toBe(shoulder);
  const short=await picture();
  await styles.selectOption('shaggy');
  await expect.poll(picture).not.toBe(short);
  const shaggy=await picture();
  await styles.selectOption('gathered');
  await expect.poll(picture).not.toBe(shaggy);
  const original=await picture();
  await colours.selectOption('2');
  await expect.poll(()=>preview.evaluate(c=>c.toDataURL())).not.toBe(original);
  // A tone change replaces the canvas. Blank and fallback frames can differ
  // from the previous image before the requested front pose has painted.
  const toneProbe=await page.evaluateHandle(()=>{
    const original=Scene.previewHuman, frames=new WeakMap();
    Scene.previewHuman=(canvas,look,direction,movingTime,allowFallback)=>{
      const result=original(canvas,look,direction,movingTime,allowFallback);
      if(result==='ready'&&direction===0&&movingTime===null){
        const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        const hasPixels=pixels.some((value,i)=>i%4===3&&value>0);
        frames.set(canvas,{tone:look.skinTone,hasPixels,png:canvas.toDataURL()});
      }
      return result;
    };
    return {frames,restore:()=>{Scene.previewHuman=original;}};
  });
  const tones=[];
  try{
    for(const tone of ['standard','light','dark']){
      await skinTone.selectOption(tone);
      await expect(skinTone).toHaveValue(tone);
      await expect(styles).toHaveValue('gathered');
      await expect(styles.locator('option')).toHaveText(['Shoulder-length','Gathered','Short','Shaggy']);
      let frame;
      await expect.poll(async()=>{
        frame=await preview.evaluate((canvas,probe)=>probe.frames.get(canvas),toneProbe);
        return frame&&{tone:frame.tone,hasPixels:frame.hasPixels};
      }).toEqual({tone,hasPixels:true});
      tones.push(frame.png);
    }
  }finally{
    await toneProbe.evaluate(probe=>probe.restore());
    await toneProbe.dispose();
  }
  expect(new Set(tones).size).toBe(3);
  const gallery=await page.context().newPage();
  await gallery.setContent(`<html><body style="margin:0;background:#eee2c4;color:#33261b;font:16px Georgia;display:grid;grid-template-columns:repeat(2,1fr)">${tones.map((src,i)=>`<figure style="margin:8px"><img style="width:100%" src="${src}"><figcaption>Skin tone ${i+1}</figcaption></figure>`).join('')}</body></html>`);
  const tonesPath=info.outputPath('skin-tones.png');await gallery.screenshot({path:tonesPath,fullPage:true});await info.attach('skin-tones',{path:tonesPath,contentType:'image/png'});await gallery.close();
  const front=await preview.evaluate(c=>c.toDataURL());
  await page.getByRole('button',{name:'Turn right',exact:true}).click();
  await expect.poll(()=>preview.evaluate(c=>c.toDataURL())).not.toBe(front);
  await sessionAction(page, 'walk').click();
  const walking=await preview.evaluate(c=>c.toDataURL());await page.waitForTimeout(160);
  expect(await preview.evaluate(c=>c.toDataURL())).not.toBe(walking);
  await sessionAction(page, 'walk').click();await screenshot(page,info,'world-character-creation');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(info.project.name==='phone-chromium'){
    const landscape=page.viewportSize();
    await page.setViewportSize({width:390,height:720});
    await screenshot(page,info,'world-character-creation-portrait');
    await page.setViewportSize(landscape);
  }
  await sessionAction(page, 'begin').click();
  expect(await page.evaluate(()=>({name:__bw.S.name,app:__bw.S.app,gold:__bw.S.gold}))).toMatchObject({name:savedName,gold:30,app:{body:0,build:0,skinTone:'dark',hair:5,hc:2,beard:-1,headStyle:'m-curly',hairstyle:'gathered'}});
  await returnCharacters(page);
  // The scene streams the remaining regions and mountain ranges in the
  // background. Finish those requests before deliberately replacing the page.
  await expect.poll(()=>warmBackdrops.size).toBe(3);
  await page.reload();await ready(page);await sessionAction(page, 'play').click();
  expect(await page.evaluate(()=>__bw.S.name)).toBe(savedName);
  expect(await page.evaluate(()=>__bw.S.app)).toMatchObject({body:0,build:0,skinTone:'dark',hair:5,hc:2,beard:-1,headStyle:'m-curly',hairstyle:'gathered'});expect(errors).toEqual([]);
});

test('current five-slot saves keep households rewards banks and stories isolated across import and reload',async({page},info)=>{
  test.setTimeout(150000);const errors=observeErrors(page);
  const account=fixtureAccount(), world=account.worlds[0];
  Object.assign(world,{main:2,cur:0,codex:{first:1},paid:{first:1},djp:{m1:1},cmds:{intro:2}});
  world.slots=Array.from({length:5},(_,i)=>fixtureCharacter({name:'First World '+i,
    bank:{gold:10+i,items:[]}}));
  world.slots[0].app={body:0,build:1,skin:2,hair:3,beard:3,hc:1,headStyle:'m-moustache',hat:0,wear:2};
  world.calendar.sleepDebtMs=12345;
  world.calendar.lastSleepDay=0;
  await page.addInitScript(value=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(value));
  },account);
  await page.goto('/index.html?visual_test=1');await ready(page);await expect(sessionAction(page, 'play')).toHaveCount(5);
  await chooseWorld(page,1);await expect(sessionAction(page, 'new')).toHaveCount(5);
  await sessionAction(page, 'new').first().click();await chooseCreationAppearance(page,'World Two',"mage");await sessionAction(page, 'begin').click();await skipArrival(page,'World Two');
  await page.evaluate(()=>{__bw.A.homes.push({id:'world-two-home',store:[{id:'only-world-two'}]});__bw.A.codex.second=1;__bw.A.paid.second=1;__bw.A.djp.c2=1;__bw.A.cmds.second=2;__bw.S.bank.gold=777;Scene.ents()[0].__worldTestMarker=1;__bw.save();});
  await returnCharacters(page);await chooseWorld(page,0);
  expect(await page.evaluate(()=>__bw.HOST.calendar())).toMatchObject({sleepDebtMs:12345,lastSleepDay:0});
  expect(await page.evaluate(()=>Scene.ents().some(e=>e.__worldTestMarker))).toBe(false);
  expect(await page.evaluate(()=>({main:__bw.A.main,cur:__bw.A.cur,homes:__bw.A.homes,codex:__bw.A.codex,paid:__bw.A.paid,bank:__bw.A.slots[0].bank.gold}))).toEqual({main:2,cur:0,homes:[],codex:{first:1},paid:{first:1},bank:10});
  await chooseWorld(page,2);expect(await page.evaluate(()=>__bw.HOST.calendar())).toMatchObject({sleepDebtMs:0,lastSleepDay:null});
  expect(await page.evaluate(()=>({main:__bw.A.main,homes:__bw.A.homes,paid:__bw.A.paid,cmds:__bw.A.cmds}))).toEqual({main:-1,homes:[],paid:{},cmds:{}});
  await screenshot(page,info,'three-independent-worlds');
  await chooseWorld(page,1);
  await sessionAction(page, 'play').click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>[__bw.A.world,__bw.S.name])).toEqual([1,'World Two']);
  await openSettings(page);
  await sessionAction(page, 'saves').click();
  await sessionAction(page, 'backup').click();
  await sessionAction(page, 'copyPage').click();
  const code = await sessionField(page, 'code').inputValue();
  const exported=JSON.parse(Buffer.from(code,'base64').toString('utf8'));expect(exported).toMatchObject({v:10,era:1});expect(exported.worlds[0].slots).toHaveLength(5);expect(exported.worlds[1].homes[0].store[0].id).toBe('only-world-two');
  await backSession(page);
  await backSession(page);
  await sessionAction(page, 'import').click();
  await sessionField(page, 'code').fill(code);
  // Import prepares the restored scene in place. Wait for its controls to unlock.
  await sessionAction(page, 'load').click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>[__bw.A.world,__bw.A.cur,__bw.S.name])).toEqual([1,0,'World Two']);
  await returnCharacters(page);await page.reload();await ready(page);
  expect(await page.evaluate(()=>({world:__bw.A.world,bank:__bw.A.slots[0].bank.gold,house:__bw.A.homes[0].id}))).toEqual({world:1,bank:777,house:'world-two-home'});
  await chooseWorld(page,0);expect(await page.evaluate(()=>__bw.A.slots.map(c=>c.name))).toEqual(Array.from({length:5},(_,i)=>'First World '+i));
  await sessionAction(page, 'play').first().click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>[__bw.A.world,__bw.A.cur,__bw.S.name])).toEqual([0,0,'First World 0']);
  await expect.poll(()=>page.evaluate(()=>{
    const saved=__bw.S.app,appearance=__bw.HOST.app(),debug=Scene.debug();
    const frame=debug.humanSprite(appearance)?.idle8[0][0];
    const prior=debug.humanSprite({...appearance,headStyle:saved.headStyle,hair:saved.hair,beard:saved.beard})?.idle8[0][0];
    return {id:saved.headStyle,build:saved.build,skin:appearance.skin,hair:appearance.hair,beard:appearance.beard,hairstyle:appearance.hairstyle,
      sameFrame:frame?.paintedTwoBody===true&&!frame.pendingParts&&!prior?.pendingParts&&frame.toDataURL()===prior?.toDataURL()};
  })).toEqual({id:'m-moustache',build:1,skin:2,hair:5,beard:-1,hairstyle:'shoulder',sameFrame:true});
  expect(errors).toEqual([]);
});

test('newer cloud saves normalize every world before selecting the active character',async({page})=>{
  const cloud=fixtureAccount();
  cloud.rev=100;
  cloud.world=1;
  for(let i=0;i<3;i++){
    const world=cloud.worlds[i];
    world.cur=world.main=0;
    world.slots[0]=fixtureCharacter({name:'Cloud '+i,hp:80,bank:{gold:30+i,items:[]}});
    world.codex['world'+i]=1;
  }
  await page.addInitScript(remote=>{
    const checkpoint={id:'cloud-worlds-checkpoint',json:JSON.stringify(remote),parent:null,lineage:[]};
    const ref={get:async()=>({exists:true,data:()=>checkpoint}),set:async()=>{}};
    const db={doc:path=>path.endsWith('/acct-progression-v1')?ref:{get:async()=>({exists:false}),set:async()=>{}}};
    window.claude={use:async service=>service==='user'?{id:async()=> 'world-test'}:db};
  },cloud);
  await page.goto('/index.html?visual_test=1');await ready(page);await expect(sessionAction(page, 'play')).toContainText('Cloud 1');
  for(let i=0;i<3;i++){await chooseWorld(page,i);expect(await page.evaluate(()=>({name:__bw.A.slots[0].name,codex:__bw.A.codex,bank:__bw.A.slots[0].bank.gold}))).toEqual({name:'Cloud '+i,codex:{['world'+i]:1},bank:30+i});}
});

test('Commands and Tables keep a visible Return key that inserts a new line',async({page},info)=>{
  const errors=observeErrors(page);await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  await frame.evaluate(()=>{__bw.A.cmds=Object.fromEntries(Object.keys(Content.CMDS).map(k=>[k,2]));__bw.START.contract({id:'c103'});});
  if(await frame.locator('[data-a=qturn]').isVisible())await frame.locator('[data-a=qturn]').click();
  const workbench=frame.locator('#kb .sql-workbench');
  const editor=workbench.getByRole('textbox',{name:'SQL query',exact:true});
  const press=control=>info.project.use.hasTouch?control.tap():control.click();
  const button=name=>workbench.getByRole('button',{name,exact:true});
  const showKeys=button('Show keys');
  if(await showKeys.isVisible())await press(showKeys);
  await expect(button('Hide keys')).toHaveAttribute('aria-expanded','true');
  for(const [mode,label,region] of [['cmd','Commands','SQL commands'],['tables','Tables','Tables and columns']]){
    await editor.fill('SELECT name');
    await expect(editor).toHaveAttribute('inputmode','none');
    const tool=button(label);
    if(await tool.getAttribute('aria-pressed')!=='true')await press(tool);
    const pane=workbench.getByRole('region',{name:region,exact:true});
    await expect(tool).toHaveAttribute('aria-pressed','true');
    await expect(pane).toBeVisible();
    const scroll=workbench.locator('.combat-query-reference');
    await expect(scroll).toBeInViewport();
    const position=await scroll.evaluate(el=>{
      el.scrollTop=el.scrollHeight;
      return {top:el.scrollTop,bottom:Math.max(0,el.scrollHeight-el.clientHeight)};
    });
    expect(Math.abs(position.top-position.bottom)).toBeLessThanOrEqual(1);
    const key=button('New line');
    await expect(key).toBeVisible();
    const common=workbench.getByRole('group',{name:'Common SQL symbols',exact:true});
    for(const name of ['Comma','Star']){
      await expect(common.getByRole('button',{name,exact:true})).toBeVisible();
    }
    await editor.evaluate(el=>el.setSelectionRange(el.value.length,el.value.length));
    await press(key);
    await expect(editor).toHaveValue('SELECT name\n');
    await expect(editor).toHaveAttribute('inputmode','none');
    await expect(tool).toHaveAttribute('aria-pressed','true');
    await expect(pane).toBeVisible();
    await screenshot(page,info,'return-key-'+mode);
  }
  expect(errors).toEqual([]);
});

test('world calendar advances in the forecast and a rejected camp sleep can retry', async ({ page }, info) => {
  test.setTimeout(150000);
  const errors = observeErrors(page);
  const account = fixtureAccount();
  account.worlds[0].cur = 0;
  account.worlds[0].main = 0;
  account.worlds[0].slots[0] = fixtureCharacter({ name: 'Calendar Traveler' });
  await page.addInitScript(value => {
    if (!localStorage.getItem('brasswake.acct.v10')) localStorage.setItem('brasswake.acct.v10', JSON.stringify(value));
  }, account);
  await page.goto('/index.html?visual_test=1');
  await ready(page);
  await sessionAction(page, 'play').first().click();
  await waitForSavedCharacter(page);
  const clock = () => page.evaluate(() => __bw.HOST.calendar());
  const initial = await clock();
  const calendar = page.getByRole('button', { name: /Open local forecast/ });
  await expect(calendar).toBeVisible();
  const icon = calendar.locator('svg');
  const originalIcon = await icon.evaluate(node => node.outerHTML);
  const initialLabel = await calendar.getAttribute('aria-label');
  await screenshot(page, info, 'calendar-hud');
  await calendar.click();
  const forecast = page.locator('.calendar-details[open]');
  await expect(forecast).toContainText('Calendar and local forecast');
  await expect(forecast.getByText(/Year 1, Spring, day 1 of 10/).first()).toBeInViewport({ ratio: 1 });
  await expect.poll(async () => (await clock()).elapsedMs).toBeGreaterThan(initial.elapsedMs);
  await screenshot(page, info, 'calendar-forecast');
  if (info.project.name === 'phone-chromium') {
    await page.setViewportSize({ width: 390, height: 720 });
    await expect(forecast).toBeVisible();
    await screenshot(page, info, 'calendar-forecast-390x720');
  }

  const { closeRegisteredPage, registeredPage } = require('./menu-helpers');
  await closeRegisteredPage(registeredPage(page, 'map'));
  const frozen = await page.evaluate(async () => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    const elapsed = __bw.HOST.calendar().elapsedMs;
    await new Promise(resolve => setTimeout(resolve, 600));
    const actual = __bw.HOST.calendar().elapsedMs;
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    return { actual, elapsed };
  });
  expect(frozen.actual).toBe(frozen.elapsed);
  const found = await page.evaluate(() => {
    const {fire, pads} = Scene.debug().map.fixedCamps.get(96);
    Scene.load(pads[0], fire.r);
    return Scene.fixedCampSleepSite() === fire.fixedCampId &&
      Scene.farmReach(fire) && Scene.ents().includes(fire) && __bw.HOST.calendarCamp(fire);
  });
  expect(found).toBe(true);
  const sheet = registeredPage(page, 'calendar.sleep');
  const activate = control => info.project.name.startsWith('phone') ? control.tap() : control.click();
  await expect(sheet).toBeVisible();
  const evening = sheet.getByRole('button', { name: 'Until evening' });
  await activate(evening);
  await expect(evening).toHaveAttribute('aria-pressed','true');
  await expect(sheet).toContainText('Wake');
  await screenshot(page, info, 'calendar-sleep');
  const values = await page.evaluate(() => {
    const world = __bw.A.worlds[__bw.A.world];
    const get = () => ({ last: world.calendar.lastSleepDay, debt: world.calendar.sleepDebtMs,
      purse: __bw.S.gold, hp: __bw.S.hp, farm: world.farm?.time });
    const write = Storage.prototype.setItem;
    window.restoreCalendarTestWrite = () => { Storage.prototype.setItem = write; };
    const departure=get().last;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'brasswake.acct.v10') {
        const pending=JSON.parse(value);
        if(pending.worlds[pending.world].calendar.lastSleepDay!==departure)
          throw Error('Calendar test write failure');
      }
      return write.call(this, key, value);
    };
    window.calendarSleepControl = get;
    return get();
  });
  const sleep = sheet.getByRole('button', { name: 'Sleep', exact: true });
  await activate(sleep);
  await expect(sheet).toContainText('Sleep could not be saved');
  expect(await page.evaluate(() => window.calendarSleepControl())).toEqual(values);

  const before = await page.evaluate(() => {
    window.restoreCalendarTestWrite();
    const before = window.calendarSleepControl(), write = Storage.prototype.setItem;
    // Observe the actual persisted transaction. After Sleep closes, normal play
    // resumes and a farm tick can legitimately produce another save.
    Storage.prototype.setItem = function (key, value) {
      const result = write.call(this,key,value);
      if (key === 'brasswake.acct.v10') {
        const account = JSON.parse(this.getItem(key));
        const world = account.worlds[account.world], actor = world.slots[world.cur];
        if (world.calendar.lastSleepDay !== before.last) {
          window.savedSleep = {calendar:world.calendar,purse:actor.gold,hp:actor.hp,farm:world.farm?.time};
          window.restoreCalendarTestWrite();
        }
      }
      return result;
    };
    return before;
  });
  await activate(sleep);
  await expect(sheet).toBeHidden();
  const after = await clock();
  expect(after.phase).toBe('dusk');
  await expect(calendar).not.toHaveAttribute('aria-label', initialLabel);
  expect(await icon.evaluate(node => node.outerHTML)).toBe(originalIcon);
  expect(after.lastSleepDay).toBe(0);
  expect(after.sleepDebtMs).toBeGreaterThanOrEqual(45 * 60000);
  const saved = await page.evaluate(() => window.savedSleep);
  expect(saved).toBeDefined();
  expect(saved.calendar.lastSleepDay).toBe(0);
  expect(saved.calendar.sleepDebtMs).toBe(after.sleepDebtMs);
  expect({purse:saved.purse,hp:saved.hp,farm:saved.farm})
    .toEqual({purse:before.purse,hp:before.hp,farm:before.farm});
  const latest = await page.evaluate(() => {
    const account = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const world=account.worlds[account.world], actor=world.slots[world.cur];
    return {day:world.calendar.lastSleepDay,debt:world.calendar.sleepDebtMs,purse:actor.gold,hp:actor.hp};
  });
  expect(latest).toEqual({day:0,debt:after.sleepDebtMs,purse:before.purse,hp:before.hp});

  expect(await page.evaluate(()=>{
    const camp=Scene.ents().find(entity=>entity.kind==='camp'&&Scene.farmReach(entity));
    return __bw.HOST.calendarCamp(camp);
  })).toBe(true);
  await expect(sheet).toContainText('Travel or complete active work');
  await activate(sheet.getByRole('button',{name:'Rest by the fire',exact:true}));
  await expect(sheet).toBeHidden();
  const rested=await page.evaluate(()=>({hp:__bw.S.hp,camp:__bw.S.campT}));
  expect(rested.hp).toBeGreaterThan(saved.hp);
  expect(rested.camp).toBeGreaterThan(0);
  expect((await clock()).sleepDebtMs).toBe(after.sleepDebtMs);
  expect((await clock()).lastSleepDay).toBe(after.lastSleepDay);

  const reachedLodging=await page.evaluate(()=>{
    Scene.load(Geography.towns[1],1);
    const keeper=Scene.debug().world.ents.find(entity=>entity.kind==='tavern'&&entity.r===1);
    if(!keeper)return false;
    const reached=[[1,0],[0,1],[-1,0],[0,-1]].some(([dx,dy])=>{
      Scene.hop(keeper.x+dx,keeper.y+dy);
      return Scene.ents().includes(keeper)&&Scene.farmReach(keeper);
    });
    if(reached)__bw.HOST.interact(keeper);
    return reached;
  });
  expect(reachedLodging).toBe(true);
  await activate(registeredPage(page,'services.town').getByRole('button',{name:'Sleep until a time',exact:true}));
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('button',{name:'Sleep',exact:true})).toBeDisabled();
  await expect(sheet).toContainText('Travel or complete active work');
  await sheet.getByRole('button',{name:'Close',exact:true}).click();

  const installedBed=await page.evaluate(()=>{
    Scene.load(Geography.towns[1],1);
    const [ox,oy]=Scene.pos();
    const plan=Estates.plan('1-cottage'), {world}=Scene.debug();
    let spot;
    for(let dy=-145;dy<=145&&!spot;dy+=4)for(let dx=-145;dx<=145&&!spot;dx+=4){
      const x=ox+dx,y=oy+dy,cell=y*world.w+x;
      if(world.t[cell]<=1&&world.seen[cell]&&Scene.estateRegion(x,y)===1&&
          !Scene.estateFits({kind:'house',blueprint:plan,x,y}).why)spot={x,y};
    }
    if(!spot)return false;
    const home={id:'calendar-bed',name:'Test cottage',...spot,w:plan.w,h:plan.h,r:1,
      blueprint:plan.id,layout:2,furnishings:{v:1,legacyFit:true,pieces:[]},chest:[],stalls:{}};
    __bw.S.homes.push(home);
    Scene.addHome(home);
    Scene.enterEstate(home);
    if(Scene.householdContext()?.home!==home)return false;
    return true;
  });
  expect(installedBed).toBe(true);
  await page.getByRole('button',{name:'Furnish',exact:true}).click();
  await registeredPage(page,'estate.furnish').locator('[data-menu-action="household"]').click();
  const household=registeredPage(page,'estate.manage');
  await expect(household.getByRole('button',{name:'Rest in the bed',exact:true})).toBeVisible();
  await activate(household.getByRole('button',{name:'Sleep until a time',exact:true}));
  await expect(sheet).toContainText('Travel or complete active work');
  await expect(sheet.getByRole('button',{name:'Sleep',exact:true})).toBeDisabled();
  await sheet.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(()=>Scene.leaveEstate(Scene.householdContext().home));

  await page.evaluate(()=>__bw.DP.enter(1,false));
  await expect.poll(()=>page.evaluate(()=>Scene.inDungeon())).toBe(true);
  await calendar.click();
  const dungeonMap=registeredPage(page,'dungeon.map');
  await expect(dungeonMap.locator('.calendar-details[open]')).toContainText('Calendar and local forecast');
  await expect(dungeonMap.getByRole('img',{name:'Explored passages on this dungeon floor'})).toBeVisible();
  await screenshot(page,info,'calendar-dungeon-forecast');
  await dungeonMap.getByRole('button',{name:'Return to dungeon',exact:true}).click();
  const stopped=await page.evaluate(async()=>{
    const actor=__bw.S, hp=actor.hp;
    actor.hp=0;
    actor.deathPending={r:1,at:Geography.towns[1]};
    const before=__bw.HOST.calendar().elapsedMs;
    await new Promise(resolve=>setTimeout(resolve,600));
    const after=__bw.HOST.calendar().elapsedMs;
    delete actor.deathPending;
    actor.hp=hp;
    return {before,after};
  });
  expect(stopped.after).toBe(stopped.before);
  expect(errors).toEqual([]);
});

test('winter footing, discovered charts and inactive travelers change only after a durable thaw', async ({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page);
  const account=fixtureAccount(), household=account.worlds[0];
  household.main=household.cur=0;
  household.slots[0]=fixtureCharacter({name:'First traveler'});
  household.slots[1]=fixtureCharacter({name:'Second traveler'});
  await page.addInitScript(value=>{
    const key='brasswake.acct.v10';
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(value));
  },account);
  await page.goto('/index.html?visual_test=1');
  await ready(page);
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  await page.evaluate(()=>{
    const w=__bw.A.worlds[0];
    w.calendar.elapsedMs=31*5400000-5;
  });
  await expect.poll(()=>page.evaluate(()=>Scene.debug().map.hydrology.ice.size>0)).toBe(true);
  const ponds=await page.evaluate(()=>{
    const w=__bw.A.worlds[0], m=Scene.debug().map;
    window.beforeLakes=new Set(m.hydrology.ice.keys());
    w.calendar.elapsedMs=33*5400000-5;
    return window.beforeLakes.size;
  });
  await expect.poll(()=>page.evaluate(()=>Scene.debug().map.hydrology.ice.size)).toBeGreaterThan(ponds);
  const setup=await page.evaluate(()=>{
    const m=Scene.debug().map, w=__bw.A.worlds[0];
    const tile=[...m.hydrology.ice.keys()].find(i=>!window.beforeLakes.has(i)&&!m.occ.has(i)&&!m.o[i]&&
      [1,-1,m.w,-m.w].some(delta=>m.hydrology.ice.has(i+delta)));
    if(tile===undefined)return false;
    const x=tile%m.w,y=Math.floor(tile/m.w);
    const mask=new Uint8Array(m.w*m.h).fill(63);
    const color=()=>Scene.cartographyMap(mask,{},0,1).getContext('2d').getImageData(x,y,1,1).data.join(',');
    const frozen=color();
    __bw.S.waterFooting='ice';
    Scene.load([x,y],m.reg[tile],true);
    w.slots[1].pos=[x,y];
    w.slots[1].waterFooting='ice';
    w.slots[1].region=m.reg[tile];
    w.slots[1].remains={x,y,r:m.reg[tile],loot:{gold:17}};
    const original=Storage.prototype.setItem;
    let blocked=0;
    Storage.prototype.setItem=function(key,value){
      if(key==='brasswake.acct.v10'){blocked++;throw Error('No space');}
      return original.call(this,key,value);
    };
    window.allowThaw=()=>{Storage.prototype.setItem=original;};
    window.thawReport=()=>{
      const ice=m.hydrology.ice.get(tile);
      const safe=pos=>m.t[pos[1]*m.w+pos[0]]!==4&&!m.solid[pos[1]*m.w+pos[0]];
      const saved=JSON.parse(localStorage.getItem('brasswake.acct.v10')).worlds[0];
      const other=w.slots[1],body=other.remains;
      return {
        blocked:blocked>0, frozen:ice==='stable', chart:color()===frozen,
        still:Scene.pos()[0]===x&&Scene.pos()[1]===y&&other.pos[0]===x&&other.pos[1]===y,
        safe:safe(Scene.pos())&&safe(other.pos)&&safe([body.x,body.y]),
        saved:saved.calendar.elapsedMs>=39*5400000&&saved.slots.every(s=>!s||safe(s.pos)),
        gold:body.loot.gold
      };
    };
    w.calendar.elapsedMs=39*5400000-5;
    return frozen==='195,224,233,255';
  });
  expect(setup).toBe(true);
  const status=()=>page.evaluate(()=>window.thawReport());
  await expect.poll(status).toMatchObject({blocked:true,still:true,frozen:true,chart:true,gold:17,saved:false});
  await page.evaluate(()=>window.allowThaw());
  await expect.poll(status).toMatchObject({frozen:false,still:false,chart:false,safe:true,saved:true,gold:17});
  await page.reload();
  await ready(page);
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>{
    const m=Scene.debug().map,w=__bw.A.worlds[0];
    return m.hydrology.ice.size===0&&w.slots[1].remains?.loot.gold===17&&
      w.slots.every(s=>!s||m.t[s.pos[1]*m.w+s.pos[0]]!==4);
  })).toBe(true);
  expect(errors).toEqual([]);
});

test('verified walking repays sleep debt when the calendar interval is delayed',async({page})=>{
  const account=fixtureAccount(),world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=fixtureCharacter({name:'Walking Traveler'});
  world.calendar.sleepDebtMs=60000;
  await page.addInitScript(value=>{
    localStorage.setItem('brasswake.acct.v10',JSON.stringify(value));
    const original=window.setInterval.bind(window);
    window.delayedCalendar={held:false,missed:0};
    window.setInterval=(fn,ms,...args)=>{
      if(ms!==250||fn?.name!=='calendarTick')return original(fn,ms,...args);
      return original(()=>{
        if(window.delayedCalendar.held)window.delayedCalendar.missed++;
        else fn(...args);
      },ms);
    };
  },account);
  await page.goto('/index.html?visual_test=1');await ready(page);
  await sessionAction(page,'play').first().click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const route=await page.evaluate(()=>{
    const {P,map,movementClear,movementTile}=Scene.debug();
    for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
      const path=[1,2,3].map(i=>[P.x+i*dx,P.y+i*dy]);
      if(path.every(([x,y])=>!movementTile(x,y)&&!map.occ.has(y*map.w+x)&&
        !map.solid[y*map.w+x]&&map.t[y*map.w+x]!==4&&movementClear(x-dx,y-dy,x,y)))return path;
    }
    throw Error('Missing unobstructed three-cell walk');
  });
  const start=await page.evaluate(()=>{
    window.delayedCalendar.held=true;
    return __bw.HOST.calendar();
  });
  try{
    await require('./movement').drivePath(page,route,false);
    expect(await page.evaluate(()=>Scene.pos())).toEqual(route.at(-1));
    const end=await page.evaluate(()=>({...__bw.HOST.calendar(),missed:window.delayedCalendar.missed}));
    expect(end.missed).toBeGreaterThan(1);
    expect(start.sleepDebtMs).toBe(60000);
    expect(end.sleepDebtMs).toBeLessThan(start.sleepDebtMs);
    expect(start.sleepDebtMs-end.sleepDebtMs).toBeLessThanOrEqual(end.elapsedMs-start.elapsedMs);
    expect(end.sleepDebtMs).toBeGreaterThan(55000);
  }finally{await page.evaluate(()=>{window.delayedCalendar.held=false;});}
});

test('calendar repays verified travel, pauses safely, and renders the single Tallyport snowfall', async ({ page }, info) => {
  test.setTimeout(150000);
  const errors = observeErrors(page), account = fixtureAccount();
  const world = account.worlds[0];
  world.cur = world.main = 0;
  world.calendar.sleepDebtMs = 60000;
  world.slots[0] = fixtureCharacter({ name: 'Winter Traveler' });
  world.slots[1] = fixtureCharacter({ name: 'Winter Partner' });
  await page.addInitScript(value => {
    if (!localStorage.getItem('brasswake.acct.v10')) localStorage.setItem('brasswake.acct.v10', JSON.stringify(value));
  }, account);
  await page.goto('/index.html?visual_test=1');
  await ready(page);
  await sessionAction(page, 'play').first().click();
  await waitForSavedCharacter(page);
  const clock = () => page.evaluate(() => __bw.HOST.calendar());
  const {drivePath} = require('./movement');
  const route = await page.evaluate(() => {
    const { map, P, movementClear, movementTile } = Scene.debug();
    for (const length of [3,2]) for (const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]) {
      const cells=Array.from({length},(_,i)=>[P.x+(i+1)*dx,P.y+(i+1)*dy]);
      if(cells.every(([x,y])=>!movementTile(x,y) && !map.solid[y*map.w+x] &&
        map.t[y*map.w+x]!==4 && !map.occ.has(y*map.w+x) && movementClear(x-dx,y-dy,x,y))) return cells;
    }
    return [];
  });
  expect(route.length).toBeGreaterThanOrEqual(2);
  const baselineFrame = await page.evaluate(async () => {
    Scene.startFrameCapture();
    await new Promise(resolve=>setTimeout(resolve,900));
    return Scene.finishFrameCapture();
  });
  const initial = await clock();
  expect(initial.sleepDebtMs).toBe(60000);
  await page.evaluate(()=>Scene.startFrameCapture());
  await drivePath(page,route,false);
  const travelFrame=await page.evaluate(()=>Scene.finishFrameCapture());
  expect(await page.evaluate(()=>Scene.pos())).toEqual(route.at(-1));
  await info.attach('calendar-traversal-control',{body:JSON.stringify({initial,end:await clock(),travelFrame}),contentType:'application/json'});
  expect((await clock()).elapsedMs).toBeGreaterThan(initial.elapsedMs);
  await expect.poll(async()=>(await clock()).sleepDebtMs).toBeLessThan(initial.sleepDebtMs);
  expect((await clock()).sleepDebtMs).toBeGreaterThan(55000);

  // Keep the real key pressed against a collision cell. Credit can stop after approach.
  await page.evaluate(()=>{
    const {map,P}=Scene.debug();
    const cells=[];
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(!dx&&!dy)continue;
      const index=(P.y+dy)*map.w+P.x+dx;
      cells.push([index,map.solid[index]]);
      map.solid[index]=1;
    }
    window.restoreCalendarBarrier=()=>{for(const [index,value] of cells)map.solid[index]=value;};
  });
  await page.keyboard.down('ArrowRight');
  let blocked;
  try {
    await page.waitForTimeout(750);
    // A movement frame can finish just before the 250 ms calendar tick.
    // Keep the key held through two real ticks to post the approach, then
    // measure the original full stationary window with no further credit.
    await page.waitForFunction(()=>!Scene.debug().P.moving);
    const contact=await page.evaluate(()=>Scene.dungeonFoot());
    for(let i=0;i<2;i++){
      const tick=(await clock()).elapsedMs;
      await page.waitForFunction(t=>__bw.HOST.calendar().elapsedMs>t,tick);
    }
    blocked = await page.evaluate(()=>({foot:Scene.dungeonFoot(), debt:__bw.HOST.calendar().sleepDebtMs}));
    expect(Math.hypot(blocked.foot[0]-contact[0],blocked.foot[1]-contact[1])).toBeLessThan(.01);
    await page.waitForTimeout(850);
    const still=await page.evaluate(()=>({foot:Scene.dungeonFoot(),debt:__bw.HOST.calendar().sleepDebtMs}));
    expect(Math.hypot(still.foot[0]-blocked.foot[0],still.foot[1]-blocked.foot[1])).toBeLessThan(0.12);
    expect(still.debt).toBe(blocked.debt);
  } finally {
    await page.keyboard.up('ArrowRight');
    await page.evaluate(()=>window.restoreCalendarBarrier());
  }

  const snowfall = await page.evaluate(()=>{
    const calendar=__bw.A.worlds[0].calendar;
    const year=WorldWeather.eventsBetween(calendar,1,0,40*WorldCalendar.DAY);
    const snow=year.filter(event=>event.kind==='snow');
    __bw.HOST.calendarPause(true);
    calendar.elapsedMs=snow[0].atMs;
    return {count:snow.length, weather:__bw.HOST.weather(1), time:calendar.elapsedMs};
  });
  expect(snowfall.count).toBe(1);
  expect(snowfall.weather).toMatchObject({kind:'snow',intensity:0.24});
  await page.waitForTimeout(600);
  expect((await clock()).elapsedMs).toBe(snowfall.time);
  expect((await clock()).sleepDebtMs).toBe(blocked.debt);
  await page.evaluate(()=>__bw.HOST.calendarPause(false));
  await expect.poll(async()=>(await clock()).elapsedMs).toBeGreaterThan(snowfall.time);
  await expect.poll(()=>page.evaluate(()=>Scene.debug().environmentLight().particles)).toBeGreaterThan(0);
  const winterFrame=await page.evaluate(async()=>{
    Scene.startFrameCapture();
    await new Promise(resolve=>setTimeout(resolve,900));
    return Scene.finishFrameCapture();
  });
  const frames=info.outputPath('calendar-frame-samples.json');
  require('node:fs').writeFileSync(frames,JSON.stringify({baselineFrame,travelFrame,winterFrame},null,2));
  await info.attach('calendar-frame-samples',{path:frames,contentType:'application/json'});
  await screenshot(page,info,'calendar-tallyport-snow');
  await page.evaluate(thawMs=>{__bw.A.worlds[0].calendar.elapsedMs=thawMs;},snowfall.weather.thawMs);
  await expect.poll(()=>page.evaluate(()=>__bw.HOST.weather(1).accumulation)).toBe(0);
  await expect.poll(()=>page.evaluate(()=>Scene.debug().environmentLight().snow)).toBe(0);

  await returnCharacters(page);
  const rosterClock=await clock();
  await page.waitForTimeout(600);
  expect((await clock()).elapsedMs).toBe(rosterClock.elapsedMs);
  await sessionAction(page,'play').filter({hasText:'Winter Partner'}).click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>__bw.S.name)).toBe('Winter Partner');
  expect((await clock()).sleepDebtMs).toBe(rosterClock.sleepDebtMs);

  await page.evaluate(()=>__bw.HOST.calendarPause(true));
  const arrival=await page.evaluate(()=>{
    const account=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const actor=account.worlds[0].slots[1];
    return {name:actor.name,stored:actor.cartography?.explored,visible:Cartography.encode(__bw.CMap.visual().mask)};
  });
  expect(arrival.name).toBe('Winter Partner');
  expect(arrival.stored,'the restored map must be saved before a second tab takes ownership').toEqual(arrival.visible);
  const sibling=await page.context().newPage();
  // Neither suppress real saves nor retry the write. Record only synthetic
  // revision and marker events, including writes the other tab never sees.
  const installOwnershipTrace=()=>{
    const key='brasswake.acct.v10';
    const events=window.calendarOwnershipEvents=[];
    const record=(kind,raw=localStorage.getItem(key))=>{
      const value=raw&&JSON.parse(raw);
      events.push({kind,ms:performance.timeOrigin+performance.now(),visible:document.visibilityState,
        rev:value?.rev,marker:value?.calendarOwnershipProof==='sibling'});
    };
    record('start');
    addEventListener('storage',e=>{if(e.key===key||e.key===null)record('storage',e.newValue);});
    document.addEventListener('visibilitychange',()=>record('visibility'));
    window.recordCalendarOwner=record;
  };
  try {
    const url=new URL('/calendar-sibling-check',page.url()).href;
    await sibling.route(url,route=>route.fulfill({contentType:'text/html',body:'<title>Second save owner</title>'}));
    await sibling.goto(url);
    await Promise.all([page.evaluate(installOwnershipTrace),sibling.evaluate(installOwnershipTrace)]);
    // Finish switching focus before the competing write, while the clock's own checkpoint is paused.
    await page.bringToFront();
    await sibling.evaluate(()=>{
      const key='brasswake.acct.v10', save=JSON.parse(localStorage.getItem(key));
      save.rev++;
      save.calendarOwnershipProof='sibling';
      const bytes=JSON.stringify(save);
      window.recordCalendarOwner('before-write');
      localStorage.setItem(key,bytes);
      window.recordCalendarOwner('after-write');
      if(localStorage.getItem(key)!==bytes)throw Error('Competing save did not persist at write time');
      window.siblingSaveIntact=()=>localStorage.getItem(key)===bytes;
    });
    await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.acct.v10')).calendarOwnershipProof)).toBe('sibling');
    await page.evaluate(()=>__bw.HOST.calendarPause(false));
    const stale=await clock();
    await page.waitForTimeout(750);
    expect((await clock()).elapsedMs).toBe(stale.elapsedMs);
    expect(await page.evaluate(()=>__bw.save())).toBe(false);
    expect(await sibling.evaluate(()=>window.siblingSaveIntact())).toBe(true);
    // Check again beyond the old 1.5 second reveal timer.
    await page.waitForTimeout(900);
    expect((await clock()).elapsedMs).toBe(stale.elapsedMs);
    expect(await sibling.evaluate(()=>window.siblingSaveIntact())).toBe(true);
    expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.acct.v10')).calendarOwnershipProof)).toBe('sibling');
  } finally {
    const read=tab=>tab.evaluate(()=>{
      window.recordCalendarOwner?.('final');
      return {origin:location.origin,events:window.calendarOwnershipEvents};
    }).catch(()=>({unavailable:true}));
    const [owner,writer]=await Promise.all([read(page),read(sibling)]);
    await info.attach('calendar-save-ownership',{body:JSON.stringify({owner,writer}),contentType:'application/json'});
    await sibling.close();
  }
  expect(errors).toEqual([]);
});

test('a replaced world cannot finish entering Tallyport when delayed music arrives', async ({page}) => {
  const key = 'brasswake.acct.v10';
  const original = fixtureAccount();
  const world = original.worlds[0];
  world.main = world.cur = 0;
  world.slots[0] = fixtureCharacter({name: 'Retired Sailor'});
  await page.addInitScript(({key, value}) => {
    if (!sessionStorage.getItem('seeded-entry')) {
      sessionStorage.setItem('seeded-entry', 'yes');
      localStorage.setItem(key, JSON.stringify(value));
    }
  }, {key, value: original});
  const errors = observeErrors(page);
  const requestsSettled = require('./flow').waitForWorldRequests(page);
  await page.goto('/index.html?visual_test=1');
  await ready(page);
  const play = sessionAction(page, 'play');
  await expect(play).toContainText('Retired Sailor');

  // Delay only the destination track. The title, graphics and real input still run.
  const music = /\/art\/mu\/m_tallyport(?:_day|_night)?\.mp3(?:\?.*)?$/;
  let release;
  const delayed = new Promise(resolve => { release = resolve; });
  const audioAvailable = await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
  if (audioAvailable) {
    await page.route(music, async route => { await delayed; await route.continue(); });
  } else {
    // Without Web Audio there is no destination request. Hold only the
    // return of the real preparation, at the same ownership boundary.
    await page.evaluate(() => {
      const prepare = Sound.prepareEntry;
      const gate = new Promise(resolve => { window.releaseEntryAudio = resolve; });
      Sound.prepareEntry = async (...args) => {
        const result = await prepare(...args);
        window.entryAudioObserved = {
          result, state: Sound.state(), track: Sound.trackFor(args[0])
        };
        await gate;
        return result;
      };
    });
  }
  const replacement = fixtureAccount();
  replacement.world = 1;
  replacement.worlds[1].main = replacement.worlds[1].cur = 0;
  replacement.worlds[1].slots[0] = fixtureCharacter({name: 'Current Sailor'});
  let bytes;
  try {
    if (audioAvailable) {
      await Promise.all([page.waitForRequest(music, {timeout: 45000}), play.click()]);
    } else {
      await play.click();
      await expect.poll(() => page.evaluate(() => window.entryAudioObserved), {timeout: 45000})
        .toEqual({result:'ready', state:'none', track:expect.stringMatching(/^m_tallyport(?:_day|_night)?$/)});
    }
    expect(await page.locator('#app').evaluate(app => app.inert)).toBe(true);
    await expect(page.locator('#artload')).toBeVisible();
    // Let the visual warmup finish. Otherwise its independent ownership check
    // can cancel the track before this test reaches the audio handoff.
    await expect(page.locator('#startup-status')).toHaveText('Preparing sound…');
    // Model another tab's write *before* the storage event is delivered. Only
    // the final ownership check can see this change before entry resumes.
    bytes = await page.evaluate(({key, replacement}) => {
      const previous = JSON.parse(localStorage.getItem(key));
      replacement.rev = previous.rev + 1;
      replacement.at = Date.now();
      const next = JSON.stringify(replacement);
      localStorage.setItem(key, next);
      return next;
    }, {key, replacement});
  } finally {
    release();
    if (!audioAvailable) await page.evaluate(() => window.releaseEntryAudio());
  }
  const recovery = sessionPage(page, 'settings.saves.recovery');
  await expect(recovery.getByRole('heading', {name: 'Save needs recovery'})).toBeVisible();
  await expect(recovery).not.toContainText('Retired Sailor');
  await expect(play).toHaveCount(0);
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(bytes);
  if (audioAvailable) {
    expect(await page.evaluate(() => Sound.status().cached)).toEqual(
      expect.arrayContaining([expect.stringMatching(/^m_tallyport(?:_day|_night)?$/)]));
  }
  // Reloading during final terrain image transfers would abort those requests.
  await requestsSettled();
  await page.reload();
  await ready(page);
  await expect(play).toContainText('Current Sailor');
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  expect(saved.world).toBe(1);
  expect(saved.worlds[0].slots.every(slot => slot === null)).toBe(true);
  expect(saved.worlds[1].slots[0].uid).toBe('current-sailor');
  expect(errors).toEqual([]);
});

test('running into Tallyport from the northern gate keeps the same world and character', async ({page}, info) => {
  const {drivePath} = require('./movement');
  const [, x, north] = require('../../src/tallyport_plan').roads.find(([name]) => name === 'East Road');
  // The gate's venue district extends seven tiles north of East Road.
  // Start one tile beyond it so the journey includes the audio boundary.
  const outside = north - 8, inside = north + 5;
  const account = fixtureAccount(), world = account.worlds[0];
  world.cur = world.main = 0;
  world.slots[0] = fixtureCharacter({name: 'Gate Runner', pos: [x, outside], tallyportLayout: 2});
  await page.addInitScript(value => {
    const key = 'brasswake.acct.v10';
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
  }, account);
  const errors = observeErrors(page);
  await page.goto('/index.html?visual_test=1');
  await ready(page);
  await sessionAction(page, 'play').click();
  await waitForSavedCharacter(page);
  await page.waitForFunction(() => Scene.debug().viewSettled);
  const navigations = [];
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) navigations.push(frame.url()); });
  const observations = [];
  async function inspect(y, town) {
    const sample = await page.evaluate(() => {
      const cache = Scene.debug().regionalBuildingCache();
      const acct = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
      return {
        pos: Scene.pos(), town: Scene.musicContext().town, uid: __bw.S.uid,
        world: __bw.A.world, saved: acct.worlds[acct.world].slots[0]?.uid,
        track: Sound.playing(), effectsBytes: Sound.status().effects.bytes,
        buildings: cache.bytes, budget: cache.budgetBytes,
        surfaces: cache.surfaces, surfaceBudget: cache.surfaceBudget
      };
    });
    observations.push(sample);
    expect(sample).toMatchObject({pos: [x, y], town, uid: 'gate-runner', world: 0, saved: 'gate-runner'});
    expect(sample.buildings).toBeLessThanOrEqual(sample.budget);
    expect(sample.surfaces).toBeLessThanOrEqual(sample.surfaceBudget);
    await expect(sessionPage(page, 'start.world')).toHaveCount(0);
    await expect(page.locator('#app:not([inert])')).toBeVisible();
  }
  await inspect(outside, false);
  const audioAvailable = await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
  if (audioAvailable) expect(observations[0].track).toMatch(/^m_wild_coast(?:_|$)/);
  else {
    expect(await page.evaluate(() => Sound.state())).toBe('none');
    expect(observations[0].track).toBeNull();
    expect(await page.evaluate(() => Sound.trackFor(Scene.musicContext()))).toMatch(/^m_wild_coast(?:_|$)/);
  }
  const inbound = Array.from({length: inside - outside}, (_, i) => [x, outside + i + 1]);
  const outbound = Array.from({length: inside - outside}, (_, i) => [x, inside - i - 1]);
  for (const sound of [true, false]) {
    if (!sound) await page.evaluate(() => { Sound.setMu(false); Sound.setFx(false); });
    expect(await page.evaluate(() => [!!Sound.pref().mu, !!Sound.pref().fx])).toEqual([sound, sound]);
    await page.evaluate(() => Scene.startFrameCapture());
    try {
      await drivePath(page, inbound);
      await inspect(inside, true);
      // Stay long enough for the real area transition and music decode.
      if (sound && audioAvailable) {
        await expect.poll(() => page.evaluate(() => Sound.playing())).toMatch(/^m_tallyport(?:_|$)/);
      } else {
        expect(observations.at(-1).track).toBeNull();
        expect(await page.evaluate(() => Sound.trackFor(Scene.musicContext()))).toMatch(/^m_tallyport(?:_|$)/);
        if (!audioAvailable) expect(await page.evaluate(() => Sound.state())).toBe('none');
      }
      await drivePath(page, outbound);
      await inspect(outside, false);
    } finally {
      const report = await page.evaluate(() => Scene.finishFrameCapture());
      await info.attach(sound ? 'gate-with-sound' : 'gate-muted',
        {body: JSON.stringify({report, observations}), contentType: 'application/json'});
      expect(report?.samples).toBeGreaterThan(0);
    }
  }
  expect(navigations).toEqual([]);
  expect(errors).toEqual([]);
});
