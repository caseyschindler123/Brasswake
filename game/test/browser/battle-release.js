const { expect } = require('@playwright/test');
const { screenshot } = require('./flow');
const { skipArrival, waitForSavedCharacter } = require('./intro-helper');
const { registeredPage, advanceDialogueUntil } = require('./menu-helpers');
const { chooseCreationAppearance, openSettings, sessionAction, sessionPage, backSession } = require('./session-ui');

// Public save import prepares post-tutorial access and a nearby location.
async function prepareTraveller(page, name, region, locate, {injured = false, shadows = false} = {}) {
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await sessionAction(page, 'new').first().click();
  await chooseCreationAppearance(page, name, 'warrior');
  await sessionAction(page, 'begin').click();
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await skipArrival(page, name);
  await expect(page.locator('#onboard')).toBeHidden();
  await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled', 'false');
  const at = await page.evaluate(locate);
  const coach = page.locator('[data-a=coachok]:visible');
  if (await coach.isVisible()) await coach.click();
  await openSettings(page);
  await sessionAction(page, 'saves').click();
  await sessionAction(page, 'backup').click();
  await sessionAction(page, 'copyPage').click();
  const code = await sessionPage(page, 'settings.saves.code').getByRole('textbox', {name:'Save code'}).inputValue();
  const account = JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
  const world = account.worlds[account.world], hero = world.slots[world.cur];
  hero.pos = at; hero.region = region; hero.gd = 99; hero.tut = 2; hero.pages.a1 = 1;
  if (injured) hero.hp = 12;
  if (shadows) hero.pages.h1 = 1;
  await backSession(page);
  await backSession(page);
  await sessionAction(page, 'import').click();
  await sessionPage(page, 'settings.saves.import').getByRole('textbox', {name:'Save code'})
    .fill(Buffer.from(JSON.stringify(account)).toString('base64'));
  await sessionAction(page, 'load').click({timeout:45000});
  await waitForSavedCharacter(page);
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
  const say = registeredPage(page, 'town.rivals');
  async function chooseReply(name) {
    const reply = say.getByRole('button', {name, exact:true});
    const next = say.getByRole('button', {name:'Continue', exact:true});
    await advanceDialogueUntil(say, reply, next, press, 12);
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
  const combat = registeredPage(page, 'combat');
  await combat.getByRole('textbox').fill('SELECT -987654321 AS unrelated_result');
  await press(combat.locator('[data-menu-action="combat.submit"]'));
  const result = page.locator('#combat-result');
  const details = registeredPage(page, 'combat.details');
  await press(result.getByRole('button', {name:'Details',exact:true}));
  await expect(details.locator('.query-power')).toContainText('0% power');
  await expect(details.locator('.query-yours')).toContainText('SELECT -987654321');
  await expect(details.locator('.query-solution')).toContainText(/Corrected query|One correct solution/);
  await expect(details.locator('.query-solution pre')).toContainText(/\bSELECT\s+\S/i);
  await expect(details).toBeVisible();
  await expect(page.locator('#hud [data-resource=hp] [role=meter]')).toBeVisible();
  const expand = details.locator('details').filter({has:page.locator('.query-solution')}).last();
  if (await expand.isVisible()) await expect(expand).toHaveAttribute('open', '');
  await screenshot(page, info, 'released-battle-comparison');
  await press(details.getByRole('button', {name:'Close',exact:true}));
  await expect(result).toBeHidden();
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
  await expect(page.locator('#combat-result')).toContainText('Restored');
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
    await expect(page.locator('#registered-menu [data-menu-page]:visible:not([inert])')).toHaveCount(0);
    await expect(page.locator('#sheet')).toBeHidden();
    await expect(page.locator('#combat-result')).toBeHidden();
    if (inside) {
      await screenshot(page, info, 'published-outer-tombs-arrival');
      await page.getByRole('button',{name:'Open map'}).tap();
      const chart = registeredPage(page, 'dungeon.map');
      const zoom = chart.getByRole('slider', {name:'Map zoom'});
      await zoom.press('ArrowRight');
      await expect(zoom).toHaveValue('101');
      const pin = chart.getByRole('list', {name: 'Map landmarks'}).getByRole('button').first();
      await pin.scrollIntoViewIfNeeded();
      await expect(pin).toBeInViewport({ratio:1});
      await pin.tap();
      await expect(pin).toHaveAttribute('aria-pressed', 'true');
      await chart.getByRole('button', {name:'Return to dungeon',exact:true}).tap();
      await expect(chart).toBeHidden();
      await expect.poll(() => page.evaluate(() => Scene.inDungeonMap())).toBe(true);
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
  const panel = registeredPage(page, 'town.rivals');
  const steal = panel.getByRole('button', {name:'Steal from '+name,exact:true});
  await expect(panel.getByRole('heading', {name,exact:true})).toBeVisible();
  await expect(page.locator('#combat-bar [data-id="steal"]')).toBeHidden();
  const duel = panel.getByRole('button', {name:'Duel',exact:true});
  const next = panel.getByRole('button', {name:'Continue',exact:true});
  if (await next.isVisible()) await next.tap();
  await expect(duel).toBeInViewport({ratio:1});
  await expect(steal).toBeInViewport({ratio:1});
  await expect(steal).toBeEnabled();
  await expect(panel).toContainText(/Win \d+ gold/);
  await screenshot(page,info,'published-rival-reading-panel-and-steal');
  await expect(steal).toHaveAccessibleName('Steal from '+name);
  await steal.tap();
  await expect(panel).toBeHidden();
  const theft = registeredPage(page, 'combat');
  const purse = theft.getByRole('button', {name:'Purse · easier',exact:true});
  const prize = theft.getByRole('button', {name:/^.+ · −15 effective skill$/});
  await expect(purse).toBeVisible();
  await expect(prize).toHaveText(/^.+ · −15 effective skill$/);
  await prize.tap();
  await expect(theft.getByText('Selected prize', {exact:true})).toBeVisible();
  await expect(purse).toBeVisible();
  await expect(theft.getByRole('textbox')).toBeVisible();
}
module.exports = { battleRelease, barrowsRelease, rivalConversationRelease };
