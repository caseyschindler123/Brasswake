const {chooseCreationAppearance}=require('./creation-helper');
const { test, expect } = require('@playwright/test');
const { observeErrors, playerFlow } = require('./flow');
const {fullArrival}=require('./intro-helper');
const {screenshot}=require('./flow');
const selected = new Set(require('../live-suites').suitesFromLiveEnvironment());

async function dismissTravelTalk(page) {
  const coach = page.locator('#coach [data-a=coachok]');
  if (await coach.isVisible()) await coach.click();
  const leave = page.locator('#say [data-a=closesheet]');
  const speech = page.locator('#say-text');
  for (let i = 0; i < 5 && await speech.isVisible(); i++) {
    if (await leave.isVisible()) { await leave.click(); return; }
    await speech.click();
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
        if(elapsed>=ms||!document.querySelector('#say').hidden||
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
      if (!await page.locator('#say-text').isVisible() && !await town.isVisible()) throw error;
    }
  }
  await expect(town).toBeVisible();
  await dismissTravelTalk(page);
  if (await town.getAttribute('aria-pressed') !== 'true') await town.click();
  await dismissTravelTalk(page);
  if (checkWaypoint) {
    const chart = page.locator('#view .cmap-frame');
    await chart.getByRole('button',{name:'Zoom in'}).tap();
    const pin = chart.locator('[data-a=cmapmark]').first();
    await pin.scrollIntoViewIfNeeded();
    await pin.tap();
    const card = chart.locator('.cmap-popover');
    const set = card.getByRole('button',{name:'Set waypoint',exact:true});
    await expect(set).toBeInViewport({ratio:1});
    // The guided day reserves navigation for Tamsin. Check the visible pin
    // and its action here; the independent traveller test sets a waypoint.
    const marker = await pin.boundingBox(), box = await card.boundingBox();
    const dx = Math.max(marker.x-box.x-box.width,box.x-marker.x-marker.width,0);
    const dy = Math.max(marker.y-box.y-box.height,box.y-marker.y-marker.height,0);
    expect(Math.hypot(dx,dy)).toBeLessThanOrEqual(8);
    await card.getByRole('button',{name:'Close map place'}).tap();
    await chart.getByRole('button',{name:'Done',exact:true}).tap();
  }
  const position = await page.locator('#view .cmap-frame').evaluate(frame => {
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
  await page.locator('#view .pclose').click();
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
  const name='Davy Pruitt',contact=page.locator('#world-contact').filter({hasText:name});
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
  // Aim between the two leaves. A chart marker reports a whole tile and can
  // still sit at the west jamb when it first reaches the pupils' threshold.
  await holdTownDirection(page,1,0,.55,null);
  await reach([door.out[0]+1,door.out[1]]);
  // The chart reports a whole tile. Check that the player crossed before
  // searching inside, and realign from Quay Street if a jamb stopped the walk.
  let entered=false;
  for(const [attempt,leaf] of [1,0,1].entries()){
    if(attempt){
      await holdTownDirection(page,0,1,1.4);
      await reach([door.out[0]+leaf,roadY]);
      await reach([door.out[0]+leaf,door.out[1]]);
    }
    await holdTownDirection(page,0,-1,2.8,name);
    entered=await contact.isVisible()||await townChartPosition(page)===null;
    if(entered)break;
  }
  expect(entered,'Cross the pupils’ entrance into the Harbour Training Hall').toBe(true);
  // Walk the sparring floor until the real interaction becomes available.
  const sparring=dojo.levels.find(l=>l.name==='Ground').rooms.find(r=>r.n==='Sparring floor');
  for(const [dx,distance] of [[-1,2.2],[1,sparring.w/2],[-1,sparring.w/2]]){
    if(await contact.isVisible())break;
    await holdTownDirection(page,dx,0,distance,name);
  }
  await expect(contact,'Walk through the pupils’ entrance and reach Davy').toBeVisible();
  await contact.tap();
}

// Answer from the published wording. Each row is a way a player could apply
// the sorting lesson to one of Davy's questions.
const sortingAnswers = [
  [/^Show just the vendor names/, 'SELECT name FROM vendors ORDER BY name'],
  [/^Show each customer’s city and name, with names/, 'SELECT city, name FROM customers ORDER BY name DESC'],
  [/^Show the item name and price/, 'SELECT name, unit_price FROM items ORDER BY unit_price'],
  [/^Show each employee’s salary/, 'SELECT salary, name FROM employees ORDER BY salary DESC'],
  [/^Show the order date, status and order number/, 'SELECT order_date, status, order_id FROM orders ORDER BY order_date DESC'],
  [/^Show each vendor’s realm, rating and name/, 'SELECT realm, rating, name FROM vendors ORDER BY realm, rating DESC'],
  [/^Show each customer’s city and name\. Sort cities/, 'SELECT city, name FROM customers ORDER BY city DESC, name'],
  [/^Show category, price, name and quantity/, 'SELECT category, unit_price, name, stock_qty FROM items ORDER BY category, unit_price DESC, name'],
];

async function learnSorting(page, info) {
  await walkToDojo(page,info);
  const menu = page.locator('#sheet');
  await expect(menu).toContainText('Davy Pruitt');
  await menu.getByRole('button', { name: 'Explain and try it' }).click();
  const exercise = page.locator('#enc');
  await expect(exercise.getByRole('heading', { name: 'Earlier SQL concepts', exact: true })).toBeVisible();
  await expect(exercise.getByRole('heading', { name: 'Sorting rows', exact: true })).toBeVisible();
  await expect(exercise.getByText('What it returns', { exact: true })).toBeVisible();
  await expect(exercise.locator('table.res').first()).toBeVisible();
  await screenshot(page, info, 'published-dojo-sorting-lesson');
  await exercise.getByRole('button', { name: 'Try it', exact: true }).click();
  await expect(exercise).toContainText('Free, untimed dojo practice');
  const question = (await exercise.locator('.ask').innerText()).trim();
  const answer = sortingAnswers.find(([pattern]) => pattern.test(question));
  expect(answer, 'Recognize the sorting task from its visible wording: ' + question).toBeDefined();
  await page.locator('#sql').fill(answer[1]);
  await page.locator('#kb [data-fn=run]').tap();
  await expect(exercise.getByRole('heading', { name: 'That worked', exact: true })).toBeVisible();
  await expect(exercise).toContainText('No health, supplies, gold or equipment were spent.');
  await screenshot(page, info, 'published-dojo-sorting-result');
  await exercise.locator('.q-head [data-a=qleave]').click();
  await expect(exercise).toBeHidden();
  await page.locator('#nav [data-t=ledger]').click();
  await dismissTravelTalk(page);
  await page.getByRole('button', { name: 'Lessons', exact: true }).click();
  await expect(page.locator('#view').getByRole('heading', { name: 'Your SQL concepts', exact: true })).toBeVisible();
  const note = page.locator('#view .sql-concept', { hasText: 'Sorting rows' });
  await note.locator('summary').click();
  await expect(note).toContainText('Use ORDER BY when the order of the rows matters.');
  await expect(note.getByRole('button', { name: 'Practise this SQL concept safely' })).toBeVisible();
}

if (selected.has('audio')) test('the published generated soundtrack and effects obey independent persistent controls', async ({ page }, info) => {
  const errors = observeErrors(page);
  await require('./audio-release').audioRelease(page, info, './?commit=' + process.env.BW_EXPECT_COMMIT);
  expect(errors).toEqual([]);
});

if (selected.has('offline')) test('the published game downloads, cold reopens offline, and restores a save file',async({page,context},info)=>{
  test.setTimeout(300000);
  await require('./offline-flow').offlineFlow(page,context,info,{url:'./',live:true});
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
  await page.locator('[data-a=newslot]').first().click();await chooseCreationAppearance(page,'Sea Traveller',"thief",'1');await page.locator('[data-a=begin]').click();
  await fullArrival(page,info,screenshot,{name:'Sea Traveller',origin:'dwarrowdeep',visibleOnly:true});
  await learnSorting(page,info);
  expect(await page.evaluate(()=>typeof window.__bw)).toBe('undefined');expect(errors).toEqual([]);
});

if (selected.has('arrival')) test('the published intro keeps character selection in its portrait menu and resumes a name draft',async({page},info)=>{
  const expected=process.env.BW_EXPECT_COMMIT;expect(expected).toMatch(/^[a-f0-9]{40}$/);const errors=observeErrors(page);
  const landscape=page.viewportSize();
  await page.setViewportSize({width:390,height:720});
  await page.goto('./?commit='+expected);await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().tap();await chooseCreationAppearance(page,'Menu Traveller',"warrior");await page.locator('[data-a=begin]').tap();
  const rescue=page.locator('[data-a=boatskiprescue]'), name=page.locator('[data-a=boatname]');
  await expect(rescue.or(name).first()).toBeVisible();
  if(await rescue.isVisible())await rescue.tap();
  await expect(name).toBeInViewport({ratio:1});await expect(name).toHaveText('“Menu Traveller.”');
  await screenshot(page,info,'published-portrait-arrival');
  await page.setViewportSize(landscape);
  await expect(name).toHaveText('“Menu Traveller.”');
  await expect(page.locator('#onboard [data-a=boatmenu]')).toHaveCount(0);
  await page.getByRole('button',{name:'Character menu',exact:true}).click();await expect(page.locator('#sheet-body')).toContainText('Progress saves automatically');await screenshot(page,info,'published-intro-character-menu');
  await page.getByRole('button',{name:'Continue playing',exact:true}).click();await expect(page.locator('#sheet')).toBeHidden();await expect(name).toHaveText('“Menu Traveller.”');
  await page.getByRole('button',{name:'Character menu',exact:true}).click();await page.locator('#sheet').getByRole('button',{name:'Return to characters',exact:true}).click();
  await expect(page.locator('#title')).toBeVisible();await page.waitForLoadState('networkidle');await page.reload();await expect(page.locator('#artload')).toBeHidden({timeout:45000});await page.locator('[data-a=playslot]').first().click();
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
