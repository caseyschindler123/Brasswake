'use strict';

const assert = require('node:assert/strict');
const arrival = require('./arrival.cjs');
const night = require('./night.cjs');
const {open, controls, checkpoint, scene} = require('./player.cjs');

async function submit(ctx, sql) {
  const {use, button} = controls(ctx);
  const editor = ctx.page.getByRole('textbox', {name:'SQL query'});
  await editor.fill(sql);
  await use(button('Run'));
}

async function exercise(ctx, write = false) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'contract',{job:write ? 'write' : 'read'});
  await use(button('Try it'));
  if (!write) {
    await submit(ctx,'SELECT 1');
    await see('#enc',/Wrong SQL/);
    assert.doesNotMatch(await page.locator('#enc').innerText(),/Exercise done|\+\d+ gold/);
    await checkpoint(ctx,'query-correction');
  }
  await submit(ctx,write ? "INSERT INTO shipping_rates VALUES (7,'Standard',4)" :
    'SELECT drill, site FROM safety_drills');
  await see('#enc',/Exercise done/);
  const result = await page.locator('#enc').innerText();
  assert.match(result,/Correct SQL/);
  assert.match(result,write ? /\+156 gold/ : /\+25 gold/);
  await use(button('Continue'));
  await use(button('Bag'));
  await button(write ? 'Gold · Quantity 656' : 'Gold · Quantity 525').waitFor();
}

async function sandbox(ctx) {
  const {button, use, see} = controls(ctx);
  await open(ctx,'sandbox');
  await submit(ctx,'CREATE TABLE qa_points AS SELECT 42 AS score');
  await see('#registered-menu',/1 row changed/);
  await submit(ctx,'SELECT score + 2 AS answer FROM qa_points');
  await see('#registered-menu',/answer\s*44/);
  await use(button('Reset copy'));
  await submit(ctx,'SELECT score FROM qa_points');
  await see('#registered-menu',/No such table: qa_points/i);
}

async function forageExit(ctx) {
  const {page} = ctx;
  const {button, use} = controls(ctx);
  await page.setViewportSize({width:844,height:390});
  await open(ctx,'gather');
  const query = page.getByRole('textbox',{name:'SQL query'});
  await query.waitFor();
  await checkpoint(ctx,'foraging-landscape');
  for (const selector of ['.q-x', '#sql', '.legacy-sql-run']) {
    assert.ok(await page.locator('#enc ' + selector).evaluate(node => {
      const r = node.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight &&
        node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }), 'Clipped or blocked ' + selector);
  }
  await query.fill('SELECT 2');
  await use('#enc .q-x');
  await use(button('Cancel'));
  await page.getByRole('alertdialog').waitFor({state:'hidden'});
  assert.equal(await query.inputValue(),'SELECT 2');
  await use('#enc .q-x');
  await use(button('Leave'));
  await query.waitFor({state:'hidden'});
  await scene(page);
}

async function harvest(ctx) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'farm');
  await see('#enc',/Harvest oats/i);
  // Crop yields vary with the season. Match the actual delivery to the bag.
  await night.submitExample(ctx);
  await see('#enc',/Correct SQL/);
  const reward = (await page.locator('#enc').innerText()).match(/You gathered (\d+) seed and (\d+) oat bundle/i);
  assert.ok(reward && +reward[1] > 0 && +reward[2] > 0, 'Harvest paid no seeds or oats');
  await use(button('Continue'));
  await use(button('Bag'));
  await button('Oat Seeds · Quantity ' + reward[1]).waitFor();
  const oats=button('Oat bundle · Quantity ' + reward[2]);
  await use(oats);
  await see('[data-menu-page="bag.items"]:visible .menu-inventory-preview',/Oat bundle/i);
  await use(oats);
  await see('[data-menu-page="bag.item"]:visible',/Oat bundle/i);
}

async function battle(ctx) {
  const {page} = ctx;
  const {use, see} = controls(ctx);
  await open(ctx,'combat');
  await scene(page);
  await see('#combat-target',/Wharf Rat/);
  const health = await page.locator('#combat-target').innerText();
  const hp = health.match(/\d+\s*\/\s*\d+ HP/);
  assert.ok(hp, health);
  await use(page.locator('#combat-bar').getByRole('button',{name:/^Attack/}));
  await page.getByRole('textbox',{name:'SQL query'}).waitFor();
  await checkpoint(ctx,'combat-workbench');
  await submit(ctx,'SELECT 1');
  await see('#combat-result',/Wrong|no useful effect/);
  await see('#combat-sql-feedback',/0%/);
  assert.ok((await page.locator('#combat-target').innerText()).includes(hp[0]), 'Wrong SQL damaged an enemy');
}

function practice(name, journey, extra = {}) {
  return {name, ...extra, async run(ctx) {
    await journey(ctx);
    assert.equal(await ctx.page.evaluate(() => localStorage.getItem('brasswake.acct.v10')), null,
      'Practice changed the real save');
  }};
}

module.exports = [
  require('./dialogue.cjs'),
  require('./coast-sound.cjs'),
  require('./corpse-bag.cjs'),
  require('./carry.cjs'),
  require('./workday.cjs'),
  require('./wall-run.cjs'),
  ...require('./performance.cjs'),
  ...require('./household.cjs'),
  ...require('./shore.cjs'),
  ...require('./grounds.cjs'),
  ...require('./living-wilderness.cjs'),
  ...require('./blackwake.cjs'),
  ...require('./bounty.cjs'),
  require('./boost.cjs'),
  {name:'new-arrival', run:arrival, hosted:true, timeout:150000},
  {name:'deck-menus', run:arrival.deckMenus, localOnly:true},
  practice('query-retry', exercise, {hosted:true}),
  practice('combat-miss', battle, {hosted:true}),
  practice('forage-exit', forageExit, {localOnly:true}),
  practice('farm-harvest', harvest, {hosted:true}),
  practice('sandbox-reset', sandbox, {hosted:true}),
  {name:'journey-controls', run:require('./controls.cjs'), localOnly:true, deep:true},
  practice('advanced-write', ctx => exercise(ctx,true), {deep:true}),
  practice('night-deck-lesson', night.teaching, {deep:true}),
  practice('night-dungeon-record', night.expedition, {deep:true}),
  practice('night-wheel-history', night.wheel, {deep:true}),
  practice('night-water-inspection', night.order, {deep:true}),
  practice('night-dojo-bout', night.bout, {deep:true}),
  practice('night-alchemy', night.alchemy, {deep:true}),
];
