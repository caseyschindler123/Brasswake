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

module.exports = async function arrival(ctx) {
  const {page, log} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx);
  await use(page.locator('[data-menu-action="session.new"]').first());
  await page.getByLabel('Name', {exact:true}).fill('Mira');
  await use(button('Warrior'));
  await use(button('Next'));
  await use(button('Turn right'));
  await use(button('Begin'));
  await see('#onboard', /rescue/);
  await scene(page);
  await use(button('Continue after the rescue'));
  await see('#onboard', /Mira/);
  await use('[data-a=boatname]');
  await use('[data-a=boathome]');
  await see('#onboard', /Mira.*Sunspire.*duelist/s);
  const created = await character(page);
  assert.ok(created.uid);
  assert.deepEqual(created, {name:'Mira',uid:created.uid,path:'warrior',main:true,gold:30,
    phase:'recognition',intro:0,starter:true});
  await checkpoint(ctx,'marigold');
  log('Named character saved. Entering Tallyport.');
  await use('[data-a=skipguide]');
  await use(button('Skip and go ashore'));
  await page.locator('#minimap').waitFor({timeout:60000});
  await see('#stage .world-location', /Tallyport/);
  await scene(page);
  const ashore = await character(page);
  assert.deepEqual(ashore, {...created,gold:55,phase:'done',intro:3});
  await checkpoint(ctx,'tallyport');
  await frames(ctx);

  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden'});
  await use(page.locator('[data-menu-action="session.play"]').filter({hasText:'Mira'}));
  await page.locator('#minimap').waitFor({timeout:60000});
  await scene(page);
  assert.deepEqual(await character(page),ashore);
  await use(button('Bag'));
  await page.getByRole('button', {name:/Weapon: .*equipped/i}).waitFor();
  await button('Gold · Quantity 55').waitFor();
  await checkpoint(ctx,'bag');
};
