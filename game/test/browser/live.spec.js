const {chooseCreationAppearance, sessionAction, sessionPage, backSession}=require('./session-ui');
const { test, expect } = require('@playwright/test');
const { observeErrors, playerFlow, screenshot, waitForWorldRequests } = require('./flow');
const {fullArrival,waitForCharacterEntry}=require('./intro-helper');
const {drivePath}=require('./movement');
const {speech,registeredSpeech,speechText,clickWorld,readFirstSql,expectSparringOrders,watchOdalysStrike}=require('./first-day-helper');
const {registeredPage,selectRegisteredSection,closeRegisteredPage}=require('./menu-helpers');
const selected = new Set(require('../live-suites').suitesFromLiveEnvironment());

async function dismissTravelTalk(page) {
  const coach = page.locator('#coach [data-a=coachok]');
  if (await coach.isVisible()) await coach.click();
  const registered=registeredSpeech(page);
  const tamsin = page.getByRole('region', {name:'Tamsin',exact:true});
  const showGulls = tamsin.getByRole('button', {name:'Show me the gulls',exact:true});
  if (await showGulls.isVisible()) {
    await showGulls.tap();
    await expect(tamsin).toBeHidden();
  }
  const passage=speechText(page);
  const leave=registered.getByRole('button',{name:'Close',exact:true})
    .or(page.locator('#say:visible').getByRole('button',{name:'Close conversation',exact:true}));
  for (let i = 0; i < 5; i++) {
    if (await leave.isVisible()) { await leave.click(); return; }
    if (!await passage.isVisible()) return;
    await passage.click();
  }
}

async function holdTownDirection(page, dx, dy, tiles, label) {
  await dismissTravelTalk(page);
  const stick=page.getByRole('group',{name:'Movement joystick'});
  await expect(stick).toHaveAttribute('aria-disabled','false');
  const box=await stick.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  const run=tiles>3, radius=Math.min(box.width,box.height)/2*(run?.84:.48);
  const sx=dx-dy,sy=(dx+dy)/2,length=Math.hypot(sx,sy);
  const ms=1000*tiles/require('../../src/actor_rig').speed(run);
  await page.mouse.move(x,y);await page.mouse.down();
  try{
    await page.mouse.move(x+radius*sx/length,y+radius*sy/length);
    await page.evaluate(({ms,label})=>new Promise(resolve=>{
      let elapsed=0,previous;
      const tick=now=>{
        if(previous!==undefined)elapsed+=Math.min(50,now-previous);
        previous=now;
        const contact=document.querySelector('#world-contact');
        const registeredTalk=document.querySelector('#registered-menu [data-menu-page^="dialogue."]:not([hidden]):not([inert])');
        if(elapsed>=ms||registeredTalk||!document.querySelector('#say').hidden||
          label&&contact.getClientRects().length&&contact.textContent===label)resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }),{ms,label});
  } finally {await page.mouse.up();}
}

async function townChartPosition(page, checkWaypoint = false) {
  const town = page.getByRole('button', { name: 'Town', exact: true });
  const map = page.locator('#minimap');
  for (let attempt = 0; attempt < 6 && !await town.isVisible(); attempt++) {
    await dismissTravelTalk(page);
    try {
      await map.click({timeout:1500});
    } catch (error) {
      // Tamsin can speak after the tap starts and hide the map control.
      if (!await speechText(page).isVisible() && !await town.isVisible()) throw error;
    }
  }
  await expect(town).toBeVisible();
  await dismissTravelTalk(page);
  if (await town.getAttribute('aria-pressed') !== 'true') await town.click();
  await dismissTravelTalk(page);
  const mapPage=registeredPage(page,'map');
  const chart=mapPage.locator('.cmap-frame');
  if (checkWaypoint) {
    await chart.getByRole('button',{name:'Zoom in'}).tap();
    const pin = chart.locator('button[data-map-pin]').first();
    await pin.scrollIntoViewIfNeeded();
    await pin.tap();
    const card = chart.locator('.cmap-popover');
    const place=await pin.getAttribute('aria-label');
    await expect(card).toContainText(place);
    // The guided day reserves navigation for Tamsin. The place list shows the unavailable waypoint control.
    const marker = await pin.boundingBox(), box = await card.boundingBox();
    const dx = Math.max(marker.x-box.x-box.width,box.x-marker.x-marker.width,0);
    const dy = Math.max(marker.y-box.y-box.height,box.y-marker.y-marker.height,0);
    expect(Math.hypot(dx,dy)).toBeLessThanOrEqual(8);
    await card.getByRole('button',{name:'Close map place'}).tap();
    await chart.getByRole('button',{name:'Done',exact:true}).tap();
    const set=mapPage.getByRole('button',{name:'Set waypoint for '+place,exact:true});
    await set.scrollIntoViewIfNeeded();
    await expect(set).toBeInViewport({ratio:1});
    await expect(set).toBeDisabled();
  }
  const position = await chart.evaluate(frame => {
    const marker = frame.querySelector('.me[title="You are here"]');
    if (!marker) return null;
    const terrain = frame.querySelector('img');
    const [width, height] = frame.style.aspectRatio.split('/').map(Number);
    const x = width * (parseFloat(marker.style.left) - (parseFloat(terrain.style.left) || 0)) / 100;
    const y = height * parseFloat(marker.style.top) / 100;
    const matrix = terrain.style.transform ? new DOMMatrix(terrain.style.transform) : new DOMMatrix();
    const tile = new DOMPoint(x, y).matrixTransform(matrix.inverse());
    return [Math.floor(tile.x), Math.floor(tile.y)];
  });
  await closeRegisteredPage(mapPage);
  return position;
}

async function zoomAtPier(page, info) {
  await dismissTravelTalk(page);
  const stick = page.getByRole('group', {name:'Movement joystick'});
  const hud = await stick.boundingBox(), world = page.locator('#stage canvas.game');
  const baseline = await world.evaluate(canvas => canvas.width);
  const stage = await page.locator('#stage').boundingBox();
  const x = stage.x + stage.width / 2, y = stage.y + stage.height / 2;
  const fingers = radius => [{x:x-radius,y,id:1}, {x:x+radius,y,id:2}];
  const touch = await page.context().newCDPSession(page);
  try {
    await touch.send('Emulation.setTouchEmulationEnabled', {enabled:true,maxTouchPoints:5});
    await touch.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:fingers(23)});
    await touch.send('Input.dispatchTouchEvent', {type:'touchMove',touchPoints:fingers(35)});
    await touch.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
    await expect.poll(() => world.evaluate(canvas => canvas.width)).toBeLessThan(baseline * .75);
    expect(await stick.boundingBox()).toEqual(hud);
    await screenshot(page,info,'published-zoomed-harbour');
  } finally { await touch.detach(); }
}

async function walkToDojo(page, info) {
  const plan=require('../../src/tallyport_plan');
  const [,ax,ay]=plan.anchors.find(([name])=>name==='Arrival');
  const [,quayX]=plan.roads.find(([name])=>name==='Quayside');
  const [,streetX,streetY,,streetWidth]=plan.roads.find(([name])=>name==='Quay Street');
  const dojo=plan.buildings.find(b=>b.name==='Harbour Training Hall');
  const door=dojo.doors.find(d=>d.use==='Pupils');
  const origin=await townChartPosition(page,true);
  expect(origin,'Find the player on the Tallyport chart at landfall').not.toBeNull();
  await zoomAtPier(page,info);
  const onChart=([x,y])=>[origin[0]+x-ax,origin[1]+y-ay];
  // Pass the mooring sign along the pier's middle row, then turn onto Quay Street.
  const roadY=streetY+Math.floor(streetWidth/2);
  const path=[[ax,ay+1],[Math.max(quayX,streetX),ay+1],[streetX,roadY],
    [door.out[0],roadY],door.out];
  async function reach(worldPoint){
    const target=onChart(worldPoint);
    let at=await townChartPosition(page);
    for(let i=0;i<9;i++){
      const dx=target[0]-at[0],dy=target[1]-at[1];
      if(!dx&&!dy)return;
      await holdTownDirection(page,dx?Math.sign(dx):0,dx?0:Math.sign(dy),
        Math.min(18,Math.abs(dx||dy)-.4));
      at=await townChartPosition(page);
    }
    expect(at,'Reach the registered Tallyport waypoint '+worldPoint.join(',')).toEqual(target);
  }
  for(const target of path)await reach(target);
  // A whole chart tile can still put the player's feet against a jamb.
  // Back onto the street and centre on the registered second leaf.
  await dismissTravelTalk(page);
  const entrance=await page.evaluate(streetOffset=>{
    const {P,world}=Scene.debug();
    const hall=world.blds.find(b=>b.r===1&&b.townLandmark==='dojo');
    const pupils=hall.plan.doors.find(d=>d.use==='Pupils');
    const [outside,threshold,inside]=[pupils.outside,pupils,pupils.inside]
      .map(point=>[hall.x+point.x+pupils.span-1,hall.y+point.y]);
    const street=outside[1]+streetOffset;
    return {approach:[[P.fx,street],[outside[0],street],outside],crossing:[threshold,inside]};
  },roadY-door.out[1]);
  await drivePath(page,entrance.approach,false);
  await dismissTravelTalk(page);
  // Odalys's greeting can interrupt the inward leg after the actual entry.
  await drivePath(page,entrance.crossing,false);
  expect(await page.evaluate(()=>Scene.inHall()===1),
    'Cross the pupils’ entrance into the Harbour Training Hall').toBe(true);
}

async function meetDojoTeacher(page, name) {
  const contact=page.locator('#world-contact, #npc-nameplates button')
    .and(page.getByRole('button',{name,exact:true})).first();
  const chooser=page.getByRole('region',{name:'Talk to whom?',exact:true});
  const inReach=()=>page.evaluate(name=>{
    const teacher=Scene.find(e=>e.name===name&&!e.hidden);
    return !!teacher&&Number.isFinite(Scene.debug().interactionDistance(teacher));
  },name);
  const activate=async()=>{
    await dismissTravelTalk(page);
    await require('./menu-helpers').useWorldName(contact,true);
    if(await chooser.isVisible())await chooser.getByRole('button',{name,exact:true}).tap();
  };
  for(let attempt=0;attempt<4;attempt++){
    await dismissTravelTalk(page);
    if(await contact.isVisible()&&await inReach())return activate();
    const {path,at,kind}=await page.evaluate(name=>{
      const {map,P,movementClear}=Scene.debug(),teacher=Scene.find(e=>e.name===name&&!e.hidden);
      if(!teacher||!Scene.inHall())throw Error('Missing dojo teacher '+name);
      const at=[teacher.x,teacher.y],start=P.y*map.w+P.x;
      const queue=[start],previous=new Map([[start,start]]);
      for(let i=0;i<queue.length;i++){
        const cell=queue[i],x=cell%map.w,y=Math.floor(cell/map.w);
        if(Math.abs(x-teacher.x)+Math.abs(y-teacher.y)===1&&movementClear(x,y,...at)){
          const path=[];
          for(let n=cell;n!==start;n=previous.get(n))path.push([n%map.w,Math.floor(n/map.w)]);
          return {path:path.reverse(),at,kind:teacher.kind};
        }
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const nx=x+dx,ny=y+dy,key=ny*map.w+nx;
          const distance=Math.abs(nx-teacher.x)+Math.abs(ny-teacher.y);
          if(nx<0||ny<0||nx>=map.w||ny>=map.h||distance>18||previous.has(key)||
              map.solid[key]||map.occ.has(key)||!movementClear(x,y,nx,ny))continue;
          previous.set(key,cell);queue.push(key);
        }
      }
      throw Error('No walkable approach to '+name);
    },name);
    if(!path.length){
      await clickWorld(page,at,kind);
      if(await chooser.isVisible())await chooser.getByRole('button',{name,exact:true}).tap();
      return;
    }
    await drivePath(page,path,false);
  }
  await dismissTravelTalk(page);
  await expect(contact,'Reach the real interaction for '+name).toBeVisible();
  await activate();
}

async function firstDojoLesson(page,info) {
  await meetDojoTeacher(page,'Odalys Brine');
  await speech(page,'[data-a=odx][data-n="1"]');
  await watchOdalysStrike(page);
  await speech(page,'[data-a=odx][data-n="2"]');
  const spar=page.locator('#fight.lesson-spar');
  for(const [turn,columns] of ['order_id','order_id, order_date','*'].entries()){
    await expect(spar.locator('.f-head b')).toContainText((turn+1)+'/3');
    await spar.getByRole('button',{name:'Attack',exact:true}).click();
    await expectSparringOrders(spar);
    await spar.getByRole('button',{name:'Write',exact:true}).click();
    for(let chunk=0;chunk<3;chunk++)await spar.getByRole('button',{name:'Next SQL step'}).click();
    await expect(spar.locator('#sql')).toHaveValue('SELECT '+columns+' FROM orders');
    await spar.getByRole('button',{name:'Run',exact:true}).click();
    await expect(spar.locator('th')).toHaveText(columns==='*'?['order_id','customer_id','order_total','order_date']:columns.split(', '));
    if(!turn)await screenshot(page,info,'published-dojo-sparring-result');
    await spar.getByRole('button',{name:'Watch strike'}).click();
    await expect(spar.locator('.f-result')).toContainText('strikes');
    if(turn<2)await spar.getByRole('button',{name:'Next turn'}).click();
  }
  await spar.getByRole('button',{name:'Try the dummy'}).click();
  const lesson=page.locator('#enc');
  await expect(lesson.locator('#sql')).toHaveCount(0);
  await lesson.getByRole('button',{name:'Attack',exact:true}).click();
  await readFirstSql(page);
  await require('./first-day-helper').finishFirstSql(page);
  await expect(lesson).toContainText('Your first ability');
  await screenshot(page,info,'published-dojo-dummy');
  await lesson.locator('[data-a=qleave]').last().click();
  await expect(lesson).toBeHidden();
}

// Answer from the published wording. Each row is a way a player could apply
// the sorting lesson to one of Davy's questions.
const sortingAnswers = [
  [/^Show just the supplier names/, 'SELECT name FROM suppliers ORDER BY name'],
  [/^Show each account’s city and name, with names/, 'SELECT city, name FROM customer_accounts ORDER BY name DESC'],
  [/^Show the item name and unit price/, 'SELECT name, unit_price FROM inventory_items ORDER BY unit_price'],
  [/^Show each employee’s monthly salary/, 'SELECT monthly_salary, name FROM sales_staff ORDER BY monthly_salary DESC'],
  [/^Show the order date, status and order number/, 'SELECT order_date, status, order_id FROM sales_orders ORDER BY order_date DESC'],
  [/^Show each supplier’s market, rating and name/, 'SELECT market, rating, name FROM suppliers ORDER BY market, rating DESC'],
  [/^Show each account’s city and name\. Sort cities/, 'SELECT city, name FROM customer_accounts ORDER BY city DESC, name'],
  [/^Show category, unit price, name and quantity/, 'SELECT category, unit_price, name, stock_qty FROM inventory_items ORDER BY category, unit_price DESC, name'],
];

async function learnSorting(page, info) {
  await meetDojoTeacher(page,'Davy Pruitt');
  const specialist=registeredPage(page,'ledger.lessons.specialist');
  const contact=registeredPage(page,'services.town');
  await expect(specialist.or(contact)).toBeVisible();
  if(await contact.isVisible()){
    await expect(contact.getByRole('heading',{name:'Davy Pruitt',exact:true})).toBeVisible();
    await contact.getByRole('button',{name:'Talk to the student',exact:true}).click();
  }
  await specialist.getByRole('button',{name:/^Sorting rows\b/}).click();
  const reader=registeredPage(page,'ledger.lessons.reader');
  await expect(reader.getByRole('heading',{name:'Sorting rows',exact:true})).toBeVisible();
  await reader.getByRole('button',{name:/^Guided practice\b/}).click();
  const practice=registeredPage(page,'ledger.lessons.practice');
  await practice.getByRole('button',{name:/^(Begin guided lesson|Practice)$/}).click();
  const exercise = page.locator('#enc');
  // Odalys already taught SELECT on this save.
  await expect(exercise.getByRole('heading', { name: 'Earlier SQL concepts', exact: true })).toBeHidden();
  await expect(exercise.getByRole('heading', { name: 'Sorting rows', exact: true })).toBeVisible();
  await expect(exercise.getByText('What it returns', { exact: true })).toBeVisible();
  // The source rows are in a closed disclosure. Check the report under its own label.
  const demo=exercise.locator('.lesson-demo[data-demo="sort"]');
  const report=demo.locator('p.lab + .tw table.res');
  const oldest=['104','2026-02-04','101','2026-02-08','103','2026-02-10','102','2026-02-13'];
  await expect(report).toBeVisible();
  await expect(report.locator('th')).toHaveText(['order_id','order_date']);
  await expect(report.locator('tbody td')).toHaveText(oldest);
  await demo.getByRole('button',{name:'Newest first',exact:true}).click();
  await expect(report.locator('tbody td')).toHaveText(['102','2026-02-13','103','2026-02-10','101','2026-02-08','104','2026-02-04']);
  await demo.getByRole('button',{name:'Restore example',exact:true}).click();
  await expect(report.locator('tbody td')).toHaveText(oldest);
  await screenshot(page, info, 'published-dojo-sorting-lesson');
  await exercise.getByRole('button', { name: 'Try it', exact: true }).click();
  await expect(exercise.locator('.practice-safety')).toHaveText('Dojo practice · no resources or RPG rewards');
  const question = (await exercise.locator('.ask').innerText()).trim();
  const answer = sortingAnswers.find(([pattern]) => pattern.test(question));
  expect(answer, 'Recognize the sorting task from its visible wording: ' + question).toBeDefined();
  await page.locator('#sql').fill(answer[1]);
  await exercise.getByRole('button',{name:'Run',exact:true}).tap();
  await expect(exercise.getByRole('heading', { name: 'That worked', exact: true })).toBeVisible();
  await expect(exercise).toContainText('First to three scored exchanges; there is no time limit.');
  await expect(exercise).toContainText('No health, supplies, gold or equipment were spent. RPG skills were unchanged.');
  await screenshot(page, info, 'published-dojo-sorting-result');
  await exercise.locator('.q-head [data-a=qleave]').click();
  await expect(exercise).toBeHidden();
  if(await practice.isVisible())await closeRegisteredPage(practice);
  await page.locator('#nav [data-t=ledger]').click();
  await dismissTravelTalk(page);
  const ledger=registeredPage(page,'ledger.progress');
  await selectRegisteredSection(ledger,'lessons','ledger.section');
  await ledger.getByRole('button',{name:/^Sorting rows\b/}).click();
  await expect(reader.getByRole('heading',{name:'Sorting rows',exact:true})).toBeVisible();
  await expect(reader.getByRole('button',{name:/^Guided practice\b/})).toBeVisible();
  await reader.getByRole('button',{name:'Submission history',exact:true}).click();
  const history=registeredPage(page,'ledger.lessons.history');
  await expect(history.getByRole('heading',{name:'Sorting rows · History',exact:true})).toBeVisible();
  await expect(history).toContainText('Concept demonstrated');
}

if (selected.has('audio')) test('the published generated soundtrack and effects obey independent persistent controls', async ({ page }, info) => {
  const errors = observeErrors(page);
  await require('./audio-release').audioRelease(page, info, './?commit=' + process.env.BW_EXPECT_COMMIT);
  expect(errors).toEqual([]);
});

if (selected.has('offline')) test('the published game downloads, cold reopens offline, and restores a save file',async({page,context},info)=>{
  const {offlineFlow,HOSTED_DOWNLOAD_TIMEOUT_MS}=require('./offline-flow');
  // Keep the existing 180 seconds for setup and the cold reopen, backup and restore.
  test.setTimeout(HOSTED_DOWNLOAD_TIMEOUT_MS+180000);
  await offlineFlow(page,context,info,{url:'./',live:true});
});

if (selected.has('battle')) test('the published battle grades SQL and compares the wrong query', async ({ page }, info) => {
  const errors = observeErrors(page);
  await page.goto('./?commit=' + process.env.BW_EXPECT_COMMIT);
  await require('./battle-release').battleRelease(page, info);
  expect(errors).toEqual([]);
});

if (selected.has('battle')) test('the published rival keeps dialogue and the selected Steal skill within reach',async({page},info)=>{
  const errors=observeErrors(page);
  await page.goto('./?commit='+process.env.BW_EXPECT_COMMIT);
  await require('./battle-release').rivalConversationRelease(page,info);
  expect(errors).toEqual([]);
});

if (selected.has('battle')) test('the published Barrows heals immediately and accepts a walk through each doorway', async ({page}, info) => {
  const errors = observeErrors(page);
  await page.goto('./?commit=' + process.env.BW_EXPECT_COMMIT);
  await require('./battle-release').barrowsRelease(page, info);
  expect(errors).toEqual([]);
});

if (selected.has('arrival')) test('the published rescue reaches Tallyport and a dojo lesson through visible controls',async({page},info)=>{
  const expected=process.env.BW_EXPECT_COMMIT;expect(expected).toMatch(/^[a-f0-9]{40}$/);const errors=observeErrors(page);
  await page.goto('./?commit='+expected);await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page, 'new').first().click();await chooseCreationAppearance(page,'Sea Traveller',"thief",'1');await sessionAction(page, 'begin').click();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await fullArrival(page,info,screenshot,{name:'Sea Traveller',origin:'dwarrowdeep',visibleOnly:true});
  await dismissTravelTalk(page);
  await expect.poll(()=>page.evaluate(()=>Scene.debug().map.cartography.compass?.id)).toBe('guide-dojo');
  await screenshot(page,info,'published-dojo-compass');
  await walkToDojo(page,info);
  await firstDojoLesson(page,info);
  await learnSorting(page,info);
  // This character earned every checkpoint in the test's own clean context.
  await expect.poll(()=>page.evaluate(()=>{
    const account=JSON.parse(localStorage.getItem('brasswake.acct.v10')||localStorage.getItem('brasswake.acct.v9'));
    const world=account.worlds[account.world],slot=world.slots[world.cur];
    return {name:slot.name,phase:slot.prologue.phase,cargo:!!slot.seen['intro.cargo'],
      sparring:!!slot.seen['intro.spar'],dummy:!!slot.seen['intro.practice'],
      select:!!world.learning.introduced.select,sort:!!world.learning.introduced.sort};
  })).toEqual({name:'Sea Traveller',phase:'done',cargo:true,sparring:true,dummy:true,select:true,sort:true});
  expect(await page.evaluate(()=>typeof window.__bw)).toBe('undefined');expect(errors).toEqual([]);
});

if (selected.has('arrival')) test('the published intro keeps character selection in its portrait menu and resumes a name draft',async({page},info)=>{
  const expected=process.env.BW_EXPECT_COMMIT;expect(expected).toMatch(/^[a-f0-9]{40}$/);const errors=observeErrors(page);
  const settled=waitForWorldRequests(page);
  const landscape=page.viewportSize();
  await page.setViewportSize({width:390,height:720});
  await page.goto('./?commit='+expected);await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await sessionAction(page, 'new').first().tap();await chooseCreationAppearance(page,'Menu Traveller',"warrior");await sessionAction(page, 'begin').tap();
  await waitForCharacterEntry(page);
  const rescue=page.locator('[data-a=boatskiprescue]'), name=page.locator('[data-a=boatname]');
  await expect(rescue.or(name).first()).toBeVisible();
  if(await rescue.isVisible())await rescue.tap();
  await expect(name).toBeInViewport({ratio:1});await expect(name).toHaveText('“Menu Traveller.”');
  await screenshot(page,info,'published-portrait-arrival');
  await page.setViewportSize(landscape);
  await expect(name).toHaveText('“Menu Traveller.”');
  await expect(page.locator('#onboard [data-a=boatmenu]')).toHaveCount(0);
  const characterMenu = page.getByRole('button', {name: 'Character menu', exact: true});
  await characterMenu.click();
  const settings = sessionPage(page, 'settings');
  await expect(settings).toBeVisible();
  await sessionAction(page, 'saves').click();
  await expect(sessionPage(page, 'settings.saves')).toContainText(/progress saves automatically|saved on this device/i);
  await screenshot(page,info,'published-intro-character-menu');
  await backSession(page);
  await settings.getByRole('button', {name: 'Close', exact: true}).click();
  await expect(settings).toBeHidden();
  await expect(name).toHaveText('“Menu Traveller.”');
  await characterMenu.click();
  await sessionAction(page, 'characters').click();
  const roster = sessionPage(page, 'start.world');
  await expect(roster).toBeVisible();
  await page.waitForLoadState('networkidle');
  await settled();
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await expect(roster).toBeVisible();
  await sessionAction(page, 'play').first().click();
  await waitForCharacterEntry(page);
  await expect(name).toHaveText('“Menu Traveller.”');expect(await page.evaluate(()=>typeof window.__bw)).toBe('undefined');expect(errors).toEqual([]);
});

test('the exact deployed commit serves a working game', async ({ page, request }, info) => {
  const expected = process.env.BW_EXPECT_COMMIT;
  expect(expected, 'Set BW_EXPECT_COMMIT to the full commit to verify').toMatch(/^[a-f0-9]{40}$/);
  // test/live.js has already verified the live commit and HTML hash.
  const errors = observeErrors(page);
  await page.goto('./?commit=' + expected);
  await playerFlow(page, info);
  expect(await page.evaluate(() => typeof window.__bw)).toBe('undefined');
  expect(errors).toEqual([]);
});
