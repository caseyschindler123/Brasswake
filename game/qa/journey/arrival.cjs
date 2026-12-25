'use strict';
const assert = require('node:assert/strict');
const {open, controls, checkpoint, scene, frames} = require('./player.cjs');

async function character(page) {
  return page.evaluate(() => {
    const account = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const world = account.worlds[account.world];
    const actor = world.slots[world.cur];
    return {name: actor.name, uid: actor.uid, path: actor.path, main: world.main === world.cur,
      gold: actor.gold, phase: actor.prologue.phase, intro: actor.tut, starter: !!actor.eq.weapon};
  });
}

async function choose(ctx) {
  const {page} = ctx;
  const {button, use} = controls(ctx);
  await open(ctx);
  await use(page.locator('[data-menu-action="session.new"]').first());
  await page.getByLabel('Name', {exact:true}).fill('Mira');
  const next = button('Next');
  assert.ok(await next.isDisabled(), 'Class is required to continue');
  await page.locator('[data-session-choice]').evaluateAll(buttons => {
    window.choices = [];
    for (const button of buttons) {
      button.addEventListener('click', () => window.choices.push(button.dataset.sessionChoice));
    }
  });
  for (const name of ['Mage','Warrior']) {
    const choice = button(name);
    if (ctx.profile === 'desktop-chromium') await choice.press('Enter');
    else await use(choice);
    await page.locator('[data-session-choice="' + name.toLowerCase() + '"][aria-pressed=true]').waitFor();
    assert.equal(await page.locator('[data-session-choice][aria-pressed=true]').count(),1);
  }
  assert.ok(await next.isEnabled(), 'Selected class should allow creation');
  await use(next);
  assert.deepEqual(await page.evaluate(() => window.choices), ['mage','warrior']);
  await button('Turn right').waitFor();
}

module.exports = async function arrival(ctx) {
  const {page, log} = ctx;
  const {button, use, see} = controls(ctx);
  async function atPort() {
    // The minimap may exist while the game is still constructing the world.
    await page.locator('#artload[hidden] ~ #app:not([inert]) #minimap').waitFor({timeout:60000});
    await see('#stage .world-location', /Tallyport/);
    await scene(page);
  }
  await choose(ctx);
  await use(button('Turn right'));
  await use(button('Begin'));
  await see('#onboard', /rescue/);
  await scene(page);
  await use(button('Continue after the rescue'));
  await see('#onboard', /Mira/);
  await use('[data-a=boatname]');
  await see('[data-a=boathome]', /Sunspire/);
  await use('[data-a=boathome]');
  await see('[data-story-scene] #story-conversation-text', /glass in Tallyport/);
  await scene(page);
  assert.ok(await page.locator('[data-story-scene]').evaluate(el =>
    getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)' && !el.querySelector('.tt-art')),
    'The crossing should show the ship behind the dialogue');
  const created = await character(page);
  assert.ok(created.uid);
  assert.deepEqual(created, {name:'Mira',uid:created.uid,path:'warrior',main:true,gold:30,
    phase:'recognition',intro:0,starter:true});
  await checkpoint(ctx,'marigold');
  const story = page.locator('[data-story-scene]');
  const advance = () => use(story.getByRole('button',{name:'Continue',exact:true}));
  for (const text of [/duel in Sunspire/,/Where are we/,/coast of Brasswake/,/I was in Sunspire yesterday/,/weeks to get here by ship/]) {
    await advance();
    await see('[data-story-scene] #story-conversation-text',text);
  }
  // A saved conversation must resume with the ship still visible behind it.
  await page.waitForLoadState('networkidle');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await use(page.locator('[data-menu-action="session.play"][data-menu-target="'+created.uid+'"]:visible'));
  await see('[data-story-scene] #story-conversation-text',/weeks to get here by ship/);
  await scene(page);
  assert.deepEqual(await character(page),created);
  await checkpoint(ctx,'marigold-resumed');
  log('Named character saved. Entering Tallyport.');
  await use(button('Skip the crossing'));
  await use(button('Keep learning'));
  await use(button('Skip the crossing'));
  await use(button('Skip and go ashore'));
  await atPort();
  const ashore = await character(page);
  assert.deepEqual(ashore, {...created,gold:55,phase:'done',intro:3});
  await checkpoint(ctx,'tallyport');
  await frames(ctx);

  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden'});
  await use(page.locator('[data-menu-action="session.play"]').filter({hasText:'Mira'}));
  await atPort();
  assert.deepEqual(await character(page),ashore);
  await use(button('Bag'));
  await page.getByRole('button', {name:/Weapon: .*equipped/i}).waitFor();
  await button('Gold · Quantity 55').waitFor();
  await checkpoint(ctx,'bag');
};
module.exports.choose = choose;
