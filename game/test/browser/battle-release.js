const {chooseCreationAppearance}=require('./creation-helper');
const { expect } = require('@playwright/test');
const { screenshot } = require('./flow');
const { skipArrival, waitForSavedCharacter } = require('./intro-helper');

// Public save import prepares post-tutorial access and a nearby location.
async function prepareTraveller(page, name, region, locate, {injured = false, shadows = false} = {}) {
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-a=newslot]').first().click();
  await chooseCreationAppearance(page,name,"warrior");
  await page.locator('[data-a=begin]').click();
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await skipArrival(page, name);
  await expect(page.locator('#onboard')).toBeHidden();
  await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled', 'false');
  const at = await page.evaluate(locate);
  await page.locator('#nav [data-t=hero]').click();
  const coach = page.locator('[data-a=coachok]'); if (await coach.isVisible()) await coach.click();
  await page.locator('[data-a=charactersettings]').click();await page.locator('[data-a=export]').click();
  const account = JSON.parse(Buffer.from(await page.locator('#savebox').inputValue(), 'base64').toString('utf8'));
  const world = account.worlds[account.world], hero = world.slots[world.cur];
  hero.pos = at; hero.region = region; hero.gd = 99; hero.tut = 2; hero.pages.a1 = 1;
  if (injured) hero.hp = 12;
  if (shadows) hero.pages.h1 = 1;
  await page.locator('.sheet-x').click(); await page.locator('[data-a=import]').click();
  await page.locator('#savebox').fill(Buffer.from(JSON.stringify(account)).toString('base64'));
  await page.locator('[data-a=doimport]').click({timeout:45000});
  await waitForSavedCharacter(page);
  await page.locator('#view .pclose').click();
  if (await coach.isVisible()) await coach.click();
  await page.waitForFunction(({ at, region }) =>
    Scene.region() === region && Scene.pos()?.every((v, i) => v === at[i]), { at, region });
  await expect(page.locator('#hud')).toContainText(name);
  await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled', 'false');
}

async function battleRelease(page, info, { hosted = true } = {}) {
  await prepareTraveller(page, 'Battle Review', 1, () => {
    const e = Scene.find(e => e.kind === 'boss' && e.r === 1);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = [e.x + dx, e.y + dy], safe = Scene.safePosition(p, 1);
      if (safe[0] !== p[0] || safe[1] !== p[1]) continue;
      if (Scene.find(other => other !== e && !other.hidden && Math.abs(other.x - p[0]) + Math.abs(other.y - p[1]) <= 1)) continue;
      return p;
    }
    throw Error('No clear approach to the First Circle Examiner');
  });
  const press = target => info.project.use.hasTouch ? target.tap() : target.click();
  const say = page.locator('#say');
  async function chooseReply(name) {
    const reply = say.getByRole('button', {name, exact:true});
    for (let i = 0; i < 12 && !(await reply.isVisible()); i++) {
      await press(say.locator('#say-text'));
    }
    await press(reply);
  }

  const coach = page.locator('[data-a=coachok]');
  const contact = page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName('Varrick Stone');
  await press(contact);
  await expect(say).toBeVisible();
  await chooseReply('Represent Tallyport');
  await chooseReply('See the examination');
  const examination = page.getByRole('button', {name:'Stand the examination', exact:true});
  await expect(examination).toBeEnabled();
  await press(examination);
  if (await coach.isVisible()) await press(coach);
  await press(page.locator('#combat-bar [data-id="basic.swords"]'));
  if (await coach.isVisible()) await press(coach);
  await page.locator('#sql').fill('SELECT -987654321 AS unrelated_result');
  await press(page.locator('#kb [data-fn=run]'));
  await press(page.locator('#combat-result [data-a=combatdetails]'));
  await expect(page.locator('.query-power')).toContainText('0% power');
  await expect(page.locator('.query-yours')).toContainText('SELECT -987654321');
  await expect(page.locator('.query-solution')).toContainText(/Corrected query|One correct solution/);
  await expect(page.locator('.query-solution pre')).toContainText(/\bSELECT\s+\S/i);
  await expect(page.locator('#sheet')).toBeVisible();
  await expect(page.locator('#hud [data-resource=hp] [role=meter]')).toBeVisible();
  const expand = page.locator('[data-a=fcompare]');
  if (await expand.isVisible()) await expect(expand).toHaveAttribute('aria-expanded', 'true');
  await screenshot(page, info, 'released-battle-comparison');
  await press(page.locator('#sheet .sheet-x'));
  await expect(page.locator('#combat-result')).toBeHidden();
  if (hosted) expect(await page.evaluate(() => typeof window.__bw)).toBe('undefined');
}
async function barrowsRelease(page, info, { hosted = true } = {}) {
  await prepareTraveller(page, 'Barrows Review', 3, () => {
    const e = Scene.find(e => e.kind === 'stairs' && e.r === 3);
    return [e.x, e.y + 1];
  }, {injured:true});
  const hp = page.locator('#hud [data-resource=hp] [role=meter]');
  const before = Number(await hp.getAttribute('aria-valuenow'));
  expect(before).toBe(12);
  await page.locator('#combat-bar [data-id=supply]').tap();
  await expect.poll(async () => Number(await hp.getAttribute('aria-valuenow'))).toBeGreaterThan(before);
  await expect(page.getByRole('button', {name:'Boost with SQL?'})).toBeVisible();
  await screenshot(page, info, 'published-barrow-mouth-and-base-heal');
  const stick = page.getByRole('group', {name:'Movement joystick'});
  for (const inside of [true, false]) {
    await expect(stick).toHaveAttribute('aria-disabled', 'false');
    const [x, y] = await page.evaluate(entering => {
      const exit = entering ? null : Scene.find(e => e.kind === 'dtravel' && e.to < 0);
      if (!entering && !exit?.flight) throw new Error('The measured surface stair is missing');
      const approach = entering ? [0, -1] : exit.flight.inward.map(value => -value);
      return Scene.projectHeading(...approach);
    }, inside);
    const {width, height} = await stick.boundingBox();
    const deflection = Math.min(width, height) * .3;
    // Press at the full heading in one event so each frame follows the stair axis.
    await stick.hover({position:{x:width / 2 + x * deflection, y:height / 2 + y * deflection}});
    await page.mouse.down();
    try {
      await expect.poll(() => page.evaluate(() => Scene.inDungeonMap()), {timeout:5000}).toBe(inside);
    } finally {
      await page.mouse.up();
    }
    await expect(page.locator('#sheet')).toBeHidden();
    await expect(page.locator('#combat-result')).toBeHidden();
    if (inside) {
      await screenshot(page, info, 'published-outer-tombs-arrival');
      await page.getByRole('button',{name:'Open map'}).tap();
      const chart=page.locator('#view .dungeon-map');
      await chart.getByRole('button',{name:'Zoom in'}).tap();
      const pin=chart.locator('[data-a=cmapmark]').first();
      await pin.scrollIntoViewIfNeeded();
      await pin.tap();
      const set=chart.getByRole('button',{name:'Set waypoint',exact:true});
      await expect(set).toBeInViewport({ratio:1});
      await set.tap();
      await expect(pin).toHaveClass(/waypoint/);
      await chart.getByRole('button',{name:'Done',exact:true}).tap();
      await page.getByRole('button',{name:'Return to dungeon'}).tap();
    }
  }
  if (hosted) expect(await page.evaluate(() => typeof window.__bw)).toBe('undefined');
}
async function rivalConversationRelease(page,info) {
  await prepareTraveller(page,'Rival Review',1,()=>{
    const rival=Scene.find(e=>e.kind==='rival'&&e.r===1);
    for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]) {
      const at=[rival.x+dx,rival.y+dy], safe=Scene.safePosition(at,1);
      if(safe?.every((value,i)=>value===at[i]))return at;
    }
    throw Error('No approach to the regional rival');
  }, {shadows:true});
  const name=await page.evaluate(()=>Scene.find(e=>e.kind==='rival'&&e.r===1).name);
  await page.getByRole('button',{name,exact:true}).filter({visible:true}).first().tap();
  const panel=page.locator('#say .conversation-panel'), steal=page.locator('#combat-bar [data-id=steal]');
  await expect(panel.locator('.say-name')).toContainText(name);
  await expect(steal).toHaveAccessibleName(new RegExp('Steal from '+name));
  await expect(steal).toBeInViewport({ratio:1});
  await expect(panel.getByRole('button',{name:/steal/i})).toHaveCount(0);
  const box=await panel.boundingBox(), action=await steal.boundingBox();
  expect(box.x+box.width).toBeLessThanOrEqual(action.x);
  const passage=panel.locator('#say-text');
  await passage.tap();
  const prizes=panel.getByRole('button',{name:'Inspect prizes'});
  await expect(prizes).toBeInViewport({ratio:1});
  await prizes.tap();
  await expect(page.locator('#sheet')).toContainText(/Carries \d+ gold/);
  const item=await page.locator('#sheet .loot b').first().innerText();
  await page.getByRole('button',{name:'Back to conversation'}).tap();
  await expect(panel.locator('.say-name')).toContainText(name);
  await passage.tap();
  await screenshot(page,info,'published-rival-reading-panel-and-steal');
  await expect(steal).toHaveAccessibleName('Steal from '+name);
  await steal.tap();
  await expect(panel).toBeHidden();
  await expect(page.locator('#fight [data-a=fprize][data-id=prize]')).toContainText(item);
  await expect(page.locator('#fight #sql')).toBeVisible();
}
module.exports = { battleRelease, barrowsRelease, rivalConversationRelease };
