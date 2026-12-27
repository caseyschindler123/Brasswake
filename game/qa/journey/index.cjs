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
    assert.ok(await button('Show keys').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1),
      'Practice must leave the keyboard switch visible below the shortcuts');
  }
  await submit(ctx,write ? "INSERT INTO shipping_rates VALUES (7,'Standard',4)" :
    'SELECT drill, site FROM safety_drills');
  await see('#enc',/Exercise done/);
  const result = await page.locator('#enc').innerText();
  assert.match(result,/Correct SQL/);
  assert.match(result,write ? /\+156 gold/ : /\+25 gold/);
  await use(button('Continue'));
  await use(button('Bag'));
  const gold=button(write ? 'Gold · Quantity 656' : 'Gold · Quantity 525');
  await gold.waitFor();
  if (!write) {
    // Verify the actual production Bag, including updates that still serve an old slot counter.
    const bag=page.locator('[data-menu-page="bag.items"]:visible');
    assert.equal(await bag.locator('[data-inventory-group="gear"]').count(),0);
    assert.equal(await bag.locator('.menu-inventory-doll [data-inventory-group="kits"]').count(),1);
    const load=bag.locator('.menu-ui-capacity');
    assert.match(await load.innerText(),/80 lb/);
    await use(gold);
    await bag.locator('.menu-inventory-preview').filter({hasText:'Gold'}).waitFor();
    await use(gold);
    const detail=page.locator('[data-menu-page="bag.item"]:visible');
    const back=detail.getByRole('button',{name:'Back',exact:true});
    await back.waitFor();
    await use(back);
    await bag.waitFor();
    await use(load);
    await see('.carry-panel',/slow down above 80 lb and stop at 120 lb/);
    await use(button('Back'));
    await gold.waitFor();
  }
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
  const {button, use, see} = controls(ctx);
  await open(ctx,'combat');
  await scene(page);
  await see('#combat-target',/Wharf Rat/);
  const health = await page.locator('#combat-target').innerText();
  const hp = health.match(/\d+\s*\/\s*\d+ HP/);
  assert.ok(hp, health);
  await use(page.locator('#combat-bar').getByRole('button',{name:/^Attack/}));
  const editor = page.getByRole('textbox',{name:'SQL query'});
  await editor.waitFor();
  await checkpoint(ctx,'combat-workbench');
  const broken = 'SELECT 1)';
  await submit(ctx,broken);
  await see('.query-fix', /One free fix/);
  assert.equal(await editor.inputValue(), broken);
  assert.equal(await editor.isEditable(), true);
  assert.equal(await page.locator('.query-fix pre').count(), 0, 'Repair must show only the editable draft');
  await checkpoint(ctx,'combat-repair');
  assert.deepEqual(await editor.evaluate(e=>[e.selectionStart,e.selectionEnd]),[8,9]);
  const phone = ctx.profile.startsWith('phone');
  if (phone) {
    await button('Hide keys').waitFor();
    assert.ok(await button('Space').evaluate(e=>e.getBoundingClientRect().bottom <= innerHeight+1));
    await page.setViewportSize({width:844,height:390});
    await use(button('Edit SQL'));
    await checkpoint(ctx,'combat-repair-landscape');
    assert.equal(await editor.inputValue(), broken);
    assert.deepEqual(await editor.evaluate(e=>[e.selectionStart,e.selectionEnd]),[8,9]);
  }
  const quick = page.getByRole('group',{name:'Common SQL symbols'});
  const remove = () => use(page.locator('.combat-query-backspace:visible, .combat-query-keys button[aria-label="Delete"]:visible').first());
  // A touch can resolve before the browser dispatches its click. Wait for
  // each edit, then verify exactly what the one physical tap produced.
  const edited = async (tap,expected) => {
    const before=await editor.inputValue();
    await tap();
    await page.waitForFunction(({field,before})=>field.value!==before,
      {field:await editor.elementHandle(),before},{timeout:3000});
    assert.equal(await editor.inputValue(),expected);
  };
  if (!ctx.hosted) await page.evaluate(()=>{
    const play=Sound.sfx;
    window.keyTaps=[];
    Sound.sfx=(name,detail)=>{
      if(name==='click') keyTaps.push(detail);
      return play(name,detail);
    };
  });
  await edited(remove,'SELECT 1');
  for (const sign of ['+','-','=','(',')']) {
    await edited(()=>use(quick.getByText(sign,{exact:true})),'SELECT 1'+sign);
    await edited(remove,'SELECT 1');
  }
  if (!ctx.hosted) assert.deepEqual(await page.evaluate(()=>keyTaps),Array(11).fill('sql'));
  assert.equal(await editor.inputValue(), 'SELECT 1');
  if (phone) await page.setViewportSize({width:390,height:720});
  await use(button('Run'));
  await see('#combat-result',/Wrong|no useful effect/);
  await see('#combat-sql-feedback',/0%/);
  assert.ok((await page.locator('#combat-target').innerText()).includes(hp[0]), 'Wrong SQL damaged an enemy');
  await use('#combat-sql-feedback');
  const feedback = page.locator('.post-action-sql');
  await feedback.locator('> .query-pair .query-solution pre').waitFor();
  assert.equal(await feedback.locator('.query-yours:visible, .query-power:visible').count(),0);
  assert.match(await feedback.locator('> .query-pair .query-solution mark').textContent(),/\bFROM\b/);
  await checkpoint(ctx,'combat-solution');
  await use(feedback.getByText('Explain',{exact:true}));
  const pair = feedback.locator('details .query-pair');
  await pair.waitFor();
  await see('.menu-ui-workspace',/1 row returned/);
  assert.equal(await pair.locator('.query-yours pre').textContent(),'SELECT 1');
  assert.equal(await pair.locator('.query-solution .s-kw').first().textContent(),'SELECT');
  // A solution ending in LIMIT 1 can legitimately share the last token.
  assert.equal(await pair.locator('.query-yours .s-nu').textContent(),'1');
  assert.match(await pair.locator('.query-solution mark').textContent(),/\bFROM\b/);
  assert.match(await pair.locator('.query-solution pre').textContent(),/\nFROM\b/);
  const compare = async landscape => {
    await pair.scrollIntoViewIfNeeded();
    const a = await pair.locator('.query-yours').boundingBox();
    const b = await pair.locator('.query-solution').boundingBox();
    if (landscape) assert.ok(b.x >= a.x + a.width && Math.abs(a.y-b.y)<1);
    else assert.ok(b.y >= a.y + a.height);
    await checkpoint(ctx,landscape?'combat-side-by-side':'combat-stacked');
  };
  await compare(!phone);
  if (phone) {
    await page.setViewportSize({width:844,height:390});
    await compare(true);
  }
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
  require('./almanac.cjs'),
  require('./workday.cjs'),
  require('./wall-run.cjs'),
  require('./dungeon-movement.cjs'),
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
