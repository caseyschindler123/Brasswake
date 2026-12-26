'use strict';

const assert = require('node:assert/strict');
const {open, controls, scene} = require('./player.cjs');

async function teaching(ctx) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'intro',{lesson:'cargo'});
  const reply = pattern => use(page.getByRole('button',{name:pattern}));
  const scripted = async pattern => {
    await see('.menu-dialogue-speech [data-dialogue-you]',pattern);
    assert.equal(await page.getByRole('button',{name:pattern}).count(),0);
    await use(button('Next passage'));
  };
  await scripted(/Why do I feel so weak/);
  await reply(/Watch Tamsin/);
  await see('#cargo-next',/Now tap Run/);
  const editor = page.locator('#sql');
  assert.equal(await editor.inputValue(),'SELECT order_id\nFROM orders');
  assert.ok(!await editor.isEditable());
  await use(button('Run'));
  await scripted(/What was that/);
  await scripted(/Yes. I didn’t understand any of it/);
  await scripted(/seen it before/);
  // During the reveal the arrow completes the current line.
  await see('.menu-dialogue-speech', /SQL is a magical language.*rope tight.*practice.*Nobody knows why it works/);
  await use(button('Next passage'));
  await reply(/Back to the deck/);
  await see('#onboard', /Walk down the gangplank/);
  await scene(page);
}

async function expedition(ctx) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'dungeon',{job:'record'});
  await see('#registered-menu',/Crossing rail/);
  await page.getByRole('textbox',{name:'SQL query'}).fill(
    'SELECT id, observations FROM route_inspections WHERE observations >= 14');
  await use(button('Run query'));
  await see('#registered-menu',/SQL complete/);
  await see('#registered-menu',/rail takes your weight/);
  await use(button('Close'));
  await scene(page);
}

async function wheel(ctx) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'casino',{game:'wheel'});
  await see('#registered-menu',/Study the spins/);
  await page.getByRole('textbox',{name:'SQL query'}).fill(
    'SELECT COUNT(*) AS history_size FROM spins');
  await use(button('Run query'));
  await see('#registered-menu',/history_size\s*360/);
  await use(button('Place a bet'));
  await see('#registered-menu',/pocket/i);
}

async function order(ctx) {
  const {button, use, see} = controls(ctx);
  await open(ctx,'order',{job:'water'});
  await see('#registered-menu',/Salt harbor/i);
  await use(button('Inspect for your order'));
  await submitExample(ctx);
  await see('#enc',/Query complete/);
  await see('#enc',/demonstrated the target concept/);
}

async function submitExample(ctx) {
  const {button, use} = controls(ctx);
  await use(button('Fill correct'));
  await ctx.page.waitForFunction(() => !!document.querySelector('#sql')?.value.trim());
  await use(button('Run'));
}

async function bout(ctx) {
  const {button, use, see} = controls(ctx);
  await open(ctx,'dojo',{style:'mixed'});
  for (let score = 1; score <= 3; score++) {
    await submitExample(ctx);
    await see('#enc', /That worked/);
    await see('#enc',new RegExp('You ' + score + ' · specialist 0'));
    if (score < 3) await use(button('Next question'));
  }
  await see('#enc', /bout is finished/);
  await use(button('Continue'));
  await use(button('Bag'));
  await button('Gold · Quantity 500').waitFor();
}

async function alchemy(ctx) {
  const {button, use, see} = controls(ctx);
  await open(ctx,'craft',{trade:'alchemy'});
  // The practice route opens the workbench directory and the query together.
  // Moving a desktop pointer dismisses the directory. On WebKit, its Close
  // overlaps the query's Leave button. Choose the workbench on touch screens.
  const directory = await see('#registered-menu', /Workshop bench/);
  const workbench = directory.getByRole('button',{name:/Open workbench/});
  if (ctx.profile === 'desktop-chromium') await workbench.press('Enter');
  else await use(workbench);
  await ctx.page.locator('#registered-menu').waitFor({state:'hidden'});
  await see('#enc',/Healing Draught/i);
  await submitExample(ctx);
  await see('#enc',/Correct query/);
  // Correct SQL does not guarantee a successful roll.
  const result = await ctx.page.locator('#enc h2').textContent();
  const amount = {'Two Healing Draughts':2, 'A Healing Draught':1, Ruined:0}[result];
  assert.notEqual(amount, undefined, result);
  await use(button('Continue'));
  await use(button('Bag'));
  await button('Healing Draught · Quantity ' + (4 + amount)).waitFor();
  await use(button('Close'));
  await ctx.page.locator('#registered-menu').waitFor({state:'hidden'});
  await scene(ctx.page);
}

module.exports = {teaching, expedition, wheel, order, bout, alchemy, submitExample};
