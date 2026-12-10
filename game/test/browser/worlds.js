const {chooseCreationAppearance}=require('./creation-helper');
const {test,expect}=require('@playwright/test');
const {observeErrors,screenshot}=require('./flow');
const {skipArrival,waitForSavedCharacter}=require('./intro-helper');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
test.beforeEach(async({page})=>{await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));});

async function ready(page){await expect(page.locator('#artload')).toBeHidden({timeout:45000});}
async function returnCharacters(page){await page.locator('#nav [data-t=hero]').click();const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();await page.locator('[data-a=charactersettings]').click();await page.locator('[data-a=reset]').click();}
async function chooseWorld(page,index){await page.locator(`[data-a=worldpick][data-i="${index}"]`).click();await expect(page.locator(`[data-a=worldpick][data-i="${index}"]`)).toHaveAttribute('aria-pressed','true');}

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
    await page.locator('[data-a=newslot]').first().click();
    await chooseCreationAppearance(page, 'Frame Tester', 'warrior');
    await page.locator('[data-a=begin]').click();
    await skipArrival(page, 'Frame Tester');
    const settings = page.locator('[data-a=charactersettings]');
    const timing = page.getByText('Frame timing', { exact: true });
    await settings.click();
    await timing.click();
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
    await settings.click();
    await timing.click();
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
  await page.locator('[data-a=newslot]').first().click();
  const name = page.locator('#cr-name');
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
  await page.locator('[data-a=pick][data-id=thief]').click();
  await expect(page.locator('[data-a=crnext]')).toBeEnabled();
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
  await page.locator('[data-a=newslot]').first().click();
  const nameField = page.locator('#cr-name');
  const next = page.locator('[data-a=crnext]');
  await page.locator('[data-a=pick][data-id=thief]').click();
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
  const preview=page.locator('#cr-preview');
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
  await page.locator('[data-a=crwalk]').click();
  const walking=await preview.evaluate(c=>c.toDataURL());await page.waitForTimeout(160);
  expect(await preview.evaluate(c=>c.toDataURL())).not.toBe(walking);
  await page.locator('[data-a=crwalk]').click();await screenshot(page,info,'world-character-creation');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(info.project.name==='phone-chromium'){
    const landscape=page.viewportSize();
    await page.setViewportSize({width:390,height:720});
    await screenshot(page,info,'world-character-creation-portrait');
    await page.setViewportSize(landscape);
  }
  await page.locator('[data-a=begin]').click();
  expect(await page.evaluate(()=>({name:__bw.S.name,app:__bw.S.app,gold:__bw.S.gold}))).toMatchObject({name:savedName,gold:30,app:{body:0,build:0,skinTone:'dark',hair:5,hc:2,beard:-1,headStyle:'m-curly',hairstyle:'gathered'}});
  await require('./intro-helper').returnToCharacters(page);
  // The scene streams the remaining regions and mountain ranges in the
  // background. Finish those requests before deliberately replacing the page.
  await expect.poll(()=>warmBackdrops.size).toBe(3);
  await page.reload();await ready(page);await page.locator('[data-a=playslot]').click();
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
  await page.addInitScript(value=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(value));
  },account);
  await page.goto('/index.html?visual_test=1');await ready(page);await expect(page.locator('[data-a=playslot]')).toHaveCount(5);
  await chooseWorld(page,1);await expect(page.locator('[data-a=newslot]')).toHaveCount(5);
  await page.locator('[data-a=newslot]').first().click();await chooseCreationAppearance(page,'World Two',"mage");await page.locator('[data-a=begin]').click();await skipArrival(page,'World Two');
  await page.evaluate(()=>{__bw.A.homes.push({id:'world-two-home',store:[{id:'only-world-two'}]});__bw.A.codex.second=1;__bw.A.paid.second=1;__bw.A.djp.c2=1;__bw.A.cmds.second=2;__bw.S.bank.gold=777;Scene.ents()[0].__worldTestMarker=1;__bw.save();});
  await returnCharacters(page);await chooseWorld(page,0);
  expect(await page.evaluate(()=>Scene.ents().some(e=>e.__worldTestMarker))).toBe(false);
  expect(await page.evaluate(()=>({main:__bw.A.main,cur:__bw.A.cur,homes:__bw.A.homes,codex:__bw.A.codex,paid:__bw.A.paid,bank:__bw.A.slots[0].bank.gold}))).toEqual({main:2,cur:0,homes:[],codex:{first:1},paid:{first:1},bank:10});
  await chooseWorld(page,2);expect(await page.evaluate(()=>({main:__bw.A.main,homes:__bw.A.homes,paid:__bw.A.paid,cmds:__bw.A.cmds}))).toEqual({main:-1,homes:[],paid:{},cmds:{}});
  await screenshot(page,info,'three-independent-worlds');await chooseWorld(page,1);await page.locator('[data-a=playslot]').click();
  await waitForSavedCharacter(page);
  await page.evaluate(()=>__bw.ACT.export());const code=await page.locator('#savebox').inputValue();
  const exported=JSON.parse(Buffer.from(code,'base64').toString('utf8'));expect(exported).toMatchObject({v:10,era:1});expect(exported.worlds[0].slots).toHaveLength(5);expect(exported.worlds[1].homes[0].store[0].id).toBe('only-world-two');
  await page.locator('.sheet-x').click();await page.evaluate(()=>__bw.ACT.import());await page.locator('#savebox').fill(code);
  // Import prepares the restored scene in place. Wait for its controls to unlock.
  await page.locator('[data-a=doimport]').click({noWaitAfter:true});
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>[__bw.A.world,__bw.A.cur,__bw.S.name])).toEqual([1,0,'World Two']);
  await returnCharacters(page);await page.reload();await ready(page);
  expect(await page.evaluate(()=>({world:__bw.A.world,bank:__bw.A.slots[0].bank.gold,house:__bw.A.homes[0].id}))).toEqual({world:1,bank:777,house:'world-two-home'});
  await chooseWorld(page,0);expect(await page.evaluate(()=>__bw.A.slots.map(c=>c.name))).toEqual(Array.from({length:5},(_,i)=>'First World '+i));
  await page.locator('[data-a=playslot]').first().click({noWaitAfter:true});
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
  await page.goto('/index.html?visual_test=1');await ready(page);await expect(page.locator('[data-a=playslot]')).toContainText('Cloud 1');
  for(let i=0;i<3;i++){await chooseWorld(page,i);expect(await page.evaluate(()=>({name:__bw.A.slots[0].name,codex:__bw.A.codex,bank:__bw.A.slots[0].bank.gold}))).toEqual({name:'Cloud '+i,codex:{['world'+i]:1},bank:30+i});}
});

test('Commands and Tables keep a visible Return key that inserts a new line',async({page},info)=>{
  const errors=observeErrors(page);await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  await frame.evaluate(()=>{__bw.A.cmds=Object.fromEntries(Object.keys(Content.CMDS).map(k=>[k,2]));__bw.START.contract({id:'c103'});});
  if(await frame.locator('[data-a=qturn]').isVisible())await frame.locator('[data-a=qturn]').click();
  for(const [mode,label] of [['cmd','Commands'],['tables','Tables']]){
    await frame.locator('#sql').fill('SELECT name');
    const tool=frame.locator('#kb').getByRole('button',{name:label,exact:true});
    if(await tool.getAttribute('aria-pressed')!=='true')await tool.click();
    await expect(frame.locator('#kb')).toHaveAttribute('data-view',mode);
    await frame.locator('#klist').evaluate(el=>el.scrollTop=el.scrollHeight);
    const key=frame.locator('#kb .battle-query-keys [data-fn=ret]');
    await expect(key).toBeVisible();
    await expect(frame.locator('#kb').getByRole('button',{name:'Comma',exact:true})).toBeVisible();
    await expect(frame.locator('#kb').getByRole('button',{name:'Star',exact:true})).toBeVisible();
    await frame.locator('#sql').evaluate(el=>el.setSelectionRange(el.value.length,el.value.length));
    await key.click();
    await expect(frame.locator('#sql')).toHaveValue('SELECT name\n');
    await expect(frame.locator('#kb')).toHaveAttribute('data-view',mode);
    await screenshot(page,info,'return-key-'+mode);
  }
  expect(errors).toEqual([]);
});
