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

async function focusedLandscapeKeyboard(ctx,editor) {
  const {page}=ctx, {use,button}=controls(ctx);
  const portrait=page.viewportSize();
  const landscape={width:844,height:390};
  await page.setViewportSize(landscape);
  await use(editor);
  await editor.evaluate(field=>{
    field.setSelectionRange(1,5);
    const root=field.closest('.sql-workbench');
    const toggle=root.querySelector('[aria-label="Show keyboard"]');
    // No native hardware cancellation in headless mode. Exercise its cleanup
    // first, then use the real touch below for the focus and typing checks.
    for (const type of ['pointerdown','pointercancel']) toggle.dispatchEvent(new PointerEvent(type,{
      bubbles:true,cancelable:true,pointerType:'touch',isPrimary:true,pointerId:10
    }));
    root.addEventListener('pointerdown',event=>{
      field.dataset.released=String(event.isTrusted && event.pointerType==='touch' && document.activeElement!==field);
    },{once:true});
  });
  const state=()=>editor.evaluate(field=>[document.activeElement===field,field.inputMode,
    field.value,field.selectionStart,field.selectionEnd]);
  assert.deepEqual(await state(),[true,'none','SELECT 1',1,5]);
  await use(button('Show keyboard'));
  assert.equal(await editor.getAttribute('data-released'),'true','End the no-keyboard focus before the finger lifts');
  assert.deepEqual(await state(),[true,'text','SELECT 1',1,5]);
  // Headless browsers do not present an OS keyboard. Exercise the real viewport
  // handler with the rectangle left above one, without resizing the layout.
  try {
    await page.evaluate(()=>{
      Object.defineProperty(visualViewport,'height',{value:165,configurable:true});
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await page.locator('#app.native-keyboard').waitFor({timeout:3000});
    const field=await editor.boundingBox();
    assert.ok(field.width>=landscape.width-180 && field.height>=90,'Give landscape typing the space beside Run and the switch');
    for (const control of [button('Run'),button('Hide keyboard')]) {
      assert.ok(await control.evaluate(node=>{
        const rect=node.getBoundingClientRect();
        return rect.bottom<=visualViewport.height+1 && node.contains(document.elementFromPoint(
          rect.left+rect.width/2,rect.top+rect.height/2));
      }),'The typing controls must stay visible and reachable');
    }
    await checkpoint(ctx,'landscape-keyboard');
    await use(button('Hide keyboard'));
  } finally {
    await page.evaluate(()=>{
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
  }
  assert.deepEqual(await state(),[true,'none','SELECT 1',1,5]);
  await button('Symbols').waitFor();
  await page.setViewportSize(portrait);
}

async function exercise(ctx, write = false) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'contract',{job:write ? 'write' : 'read'});
  const editor = page.getByRole('textbox',{name:'SQL query'});
  await editor.waitFor();
  // Regional contracts now teach in the workbench. Exercise the actual
  // example disclosure without leaving the contract for optional practice.
  const concept=write?'insert':'filter';
  const lesson=page.locator('#enc details.sql-concept').filter({has:page.locator('[data-id="'+concept+'"]')});
  const sample=lesson.locator('pre.code');
  await sample.waitFor();
  assert.match(await sample.textContent(),write?/\bINSERT\b/i:/\bWHERE\b/i);
  await use(lesson.locator('summary'));
  await sample.waitFor({state:'hidden'});
  await use(lesson.locator('summary'));
  await sample.waitFor();
  assert.doesNotMatch(await page.locator('.combat-query-instructions:visible').innerText(),/Query instructions/i);
  assert.equal(await page.locator('.sql-assist-key:visible').count(),0,'Contracts exclude Assist');
  if (write) {
    const prompt = page.locator('.combat-query-instructions .sql-value-key');
    await editor.fill('INSERT INTO returns_review VALUES (');
    const tap = async key => {
      const before = await editor.inputValue();
      await use(key);
      await page.waitForFunction(({field,before})=>field.value!==before,
        {field:await editor.elementHandle(),before},{timeout:3000});
    };
    await tap(prompt.filter({hasText:/^8$/}));
    await tap(button('Comma'));
    await tap(prompt.filter({hasText:/^‘C’$/}));
    await tap(button('Comma'));
    await tap(prompt.filter({hasText:/^1$/}));
    await tap(button('Comma'));
    await tap(prompt.filter({hasText:/^‘new’$/}));
    await tap(button('Close parenthesis'));
    const insert="INSERT INTO returns_review VALUES (8, 'C', 1, 'new')";
    assert.equal(await editor.inputValue(),insert);
    await editor.fill(insert+'; DELETE FROM returns_review WHERE id =');
    await tap(prompt.filter({hasText:/^2$/}));
    assert.equal((await editor.inputValue()).trimEnd(),insert+'; DELETE FROM returns_review WHERE id = 2');
    assert.equal(await editor.getAttribute('inputmode'),'none');
    await checkpoint(ctx,'write-from-question');
    await use(button('Run'));
  } else {
    const show = button('Show keyboard');
    assert.equal(await page.locator('.combat-query-keys').count(),0,'Use the device keyboard for letters');
    assert.equal(await editor.getAttribute('inputmode'),'none');
    const symbols=button('Symbols');
    await use(symbols);
    const extras=page.locator('.sql-extra-symbols');
    await extras.getByText('>=',{exact:true}).waitFor();
    await use(symbols);
    await extras.waitFor({state:'hidden'});
    assert.equal(await editor.inputValue(),'');
    assert.equal(await editor.getAttribute('inputmode'),'none');
    const touch = ctx.profile.startsWith('phone');
    if (touch) {
      // A later synthetic click can focus the field with no software keyboard.
      // Observe the end of the actual tap before any replay timer can fire.
      await editor.evaluate(field => {
        field.closest('.sql-workbench').addEventListener('pointerup', event => {
          field.dataset.tapMode = event.isTrusted && event.pointerType === 'touch' &&
            document.activeElement === field ? field.inputMode : 'unfocused';
        }, { once:true });
      });
    }
    await use(show);
    if (touch) assert.equal(await editor.getAttribute('data-tap-mode'), 'text',
      'The native editor must be focused in the trusted touch, before deferred click handling');
    await button('Hide keyboard').waitFor();
    assert.deepEqual(await editor.evaluate(e=>[e.inputMode,document.activeElement===e]),['text',true]);
    await page.keyboard.type('SELECT 1');
    await editor.evaluate(field => field.setSelectionRange(1, 5));
    await use(button('Hide keyboard'));
    assert.deepEqual(await editor.evaluate(field => [field.selectionStart, field.selectionEnd]), [1, 5]);
    assert.equal(await editor.inputValue(),'SELECT 1');
    assert.equal(await editor.getAttribute('inputmode'),'none');
    if (touch) await focusedLandscapeKeyboard(ctx,editor);
    await use(button('Run'));
    await see('#enc',/Wrong SQL/);
    assert.doesNotMatch(await page.locator('#enc').innerText(),/Exercise done|\+\d+ gold/);
    await checkpoint(ctx,'query-correction');
    assert.ok(await show.evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1),
      'Practice must leave the keyboard switch visible below the shortcuts');
    await see('.combat-query-instructions',/List the document and line numbers for sales credit memo lines at ‘PDX’\./);
    await submit(ctx,"SELECT [Document No.], [Line No.] FROM [Sales Cr.Memo Line] WHERE [Location Code]='PDX'");
  }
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
    assert.equal(await bag.locator('.menu-ui-header [data-inventory-group="kits"]').count(),0);
    const load=bag.locator('.menu-ui-capacity');
    assert.match(await load.innerText(),/80 lb/);
    await use(gold);
    await bag.locator('.menu-inventory-preview').filter({hasText:'Gold'}).waitFor();
    await use(gold);
    const detail=page.locator('[data-menu-page="bag.item"]:visible');
    const close=detail.getByRole('button',{name:'Close',exact:true});
    await close.waitFor();
    assert.ok(await bag.isVisible() && await bag.evaluate(node=>node.inert));
    await use(close);
    await detail.waitFor({state:'hidden'});
    await bag.waitFor();
    await use(load);
    await see('.carry-panel',/slow down above 80 lb and stop at 120 lb/);
    await use(button('Back'));
    await gold.waitFor();
  }
}

async function sandbox(ctx) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'sandbox');
  await submit(ctx,'CREATE TABLE qa_points AS SELECT 42 AS score');
  await see('#registered-menu',/1 row changed/);
  const editor = page.getByRole('textbox',{name:'SQL query'});
  const phone = ctx.profile.startsWith('phone');
  if (phone) await page.setViewportSize({width:844,height:390});
  // A shortcut between two existing tokens must space both sides.
  await editor.fill('SELECT score2');
  await editor.press('ArrowLeft');
  await use(button('Minus'));
  await page.waitForFunction(el=>el.value.includes('-'),await editor.elementHandle(),{timeout:3000});
  assert.equal(await editor.inputValue(),'SELECT score - 2');
  if (phone) {
    assert.ok(await editor.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return document.elementFromPoint(r.left+12,r.top+12)===el;
    }),'The first line must remain visible above the shortcuts.');
    await checkpoint(ctx,'sandbox-landscape-minus');
    const results=button('Results');
    assert.equal(await results.getAttribute('aria-expanded'),'false');
    await use(results);
    await page.locator('#con-out:visible').getByText(/1 row changed/).waitFor();
    await use(results);
    await page.locator('#con-out').waitFor({state:'hidden'});
    const box=await editor.boundingBox();
    ctx.log('Landscape sandbox writer '+box.width+' × '+box.height);
    assert.ok(box.height>=120,'Landscape SQL needs room for several lines, got '+box.height+'px');
    await use(button('Hide editor'));
    await use(button('Write SQL'));
    assert.equal(await editor.inputValue(),'SELECT score - 2');
    assert.ok((await editor.boundingBox()).height>=120,'Reopening SQL should restore the full workspace');
    await page.setViewportSize({width:390,height:720});
    assert.equal(await editor.inputValue(),'SELECT score - 2');
  }
  const prefix='SELECT score + 2 AS answer FROM qa_points ORDER BY';
  await editor.fill(prefix);
  await use(page.locator('.sql-alias-key:visible').filter({hasText:'answer'}));
  await page.waitForFunction(el=>el.value.includes('ORDER BY answer'),await editor.elementHandle(),{timeout:3000});
  assert.equal((await editor.inputValue()).trim(),prefix+' answer');
  await checkpoint(ctx,'sandbox-reuse-alias');
  await use(button('Run'));
  await see('#registered-menu',/answer\s*44/);
  await page.locator('#con-out:visible').waitFor();
  await checkpoint(ctx,'sandbox-results');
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
  // Harvests arrive inside the Field Satchel. Check both physical stacks
  // there, then unpack them through their details and follow the Bag path.
  await use(page.getByRole('button',{name:/^Field Satchel · Bag \+/}));
  const satchel=page.locator('[data-menu-page="bag.kit"]:visible .kit-contents');
  const seeds=satchel.getByRole('button',{name:'Oats seed · Quantity '+reward[1],exact:true});
  const bundles=satchel.getByRole('button',{name:'Oat bundle · Quantity '+reward[2],exact:true});
  await bundles.waitFor();
  for(const stack of [seeds,bundles]){
    await use(stack);
    await use(button('Return to backpack'));
    await satchel.waitFor();
    await stack.waitFor({state:'detached'});
  }
  await use(button('Back'));
  await button('Oat Seeds · Quantity ' + reward[1]).waitFor();
  const oats=button('Oat bundle · Quantity ' + reward[2]);
  await use(oats);
  await see('[data-menu-page="bag.items"]:visible .menu-inventory-preview',/Oat bundle/i);
  await use(oats);
  await see('[data-menu-page="bag.item"]:visible',/Oat bundle/i);
}

async function battleDisplayRecovery(ctx) {
  const {page}=ctx,{use,see}=controls(ctx);
  await open(ctx,'combat');
  await scene(page);
  await see('#combat-target',/Wharf Rat/);
  await page.evaluate(()=>{
    const canvas=document.querySelector('#stage canvas.game');
    const g=canvas.getContext('2d'),fill=g.fillRect;
    document.addEventListener('click',()=>{
      g.fillRect=function(...args){
        g.fillRect=fill;
        window.combatDrawFailed=true;
        throw Error('Synthetic combat redraw');
      };
    },{capture:true,once:true});
  });
  await use(page.locator('#combat-bar').getByRole('button',{name:/^Attack/}));
  const editor=page.getByRole('textbox',{name:'SQL query'});
  await editor.waitFor();
  await page.waitForFunction(()=>window.combatDrawFailed);
  await editor.fill('SELECT 1');
  const instructions=page.locator('.combat-query-instructions:visible');
  const prompt=await instructions.innerText();
  const width=await page.evaluate(()=>{
    const c=document.querySelector('#stage canvas.game'),w=c.width;
    c.width=0;
    window.dispatchEvent(new Event('pageshow'));
    return w;
  });
  assert.ok(width>0);
  await page.waitForFunction(w=>{
    const c=document.querySelector('#stage canvas.game');
    return c.width===w && c.getContext('2d').getImageData(c.width>>1,c.height>>1,1,1).data[3]>0;
  },width);
  assert.equal(await editor.inputValue(),'SELECT 1');
  assert.equal(await instructions.innerText(),prompt);
  // No restoration event arrives. Resume must replace the lost canvas,
  // preserve the prepared opportunity and keep a single live editor.
  await page.evaluate(()=>{
    window.oldSurface=document.querySelector('#stage canvas.game');
    window.oldSurface.dispatchEvent(new Event('contextlost'));
  });
  const resume=page.getByRole('button',{name:'Resume',exact:true});
  await resume.waitFor();
  await use(resume);
  await page.locator('#artload').waitFor({state:'hidden'});
  assert.ok(await page.evaluate(()=>!window.oldSurface.isConnected));
  await scene(page);
  assert.equal(await editor.inputValue(),'SELECT 1');
  assert.equal(await instructions.innerText(),prompt);
  await checkpoint(ctx,'combat-display-restored');
}

async function battle(ctx) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'combat');
  await scene(page);
  await see('#combat-target',/Wharf Rat/);
  const meter=page.locator('#combat-target [role="meter"]');
  const health=async()=>[await meter.getAttribute('aria-valuenow'),await meter.getAttribute('aria-valuemax')];
  const hp=await health();
  assert.ok(+hp[0]>0&&+hp[1]>=+hp[0],hp.join('/'));
  assert.equal(await meter.getAttribute('aria-valuetext'),hp[0]+' of '+hp[1]+' HP');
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
    await button('Show keyboard').waitFor();
    assert.equal(await editor.getAttribute('inputmode'),'none','Repair must leave the phone keyboard closed');
    assert.ok(await button('Space').evaluate(e=>e.getBoundingClientRect().bottom <= innerHeight+1));
    await page.setViewportSize({width:844,height:390});
    await use(button('Edit SQL'));
    await checkpoint(ctx,'combat-repair-landscape');
    assert.equal(await editor.inputValue(), broken);
    assert.deepEqual(await editor.evaluate(e=>[e.selectionStart,e.selectionEnd]),[8,9]);
  }
  const quick = page.getByRole('group',{name:'Common SQL symbols'});
  const remove = () => use(page.locator('.combat-query-backspace:visible'));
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
  for (const [sign,inserted] of [['+',' + '],['-',' - '],['=',' = '],['(',' ('],[')',')']]) {
    await edited(()=>use(quick.getByText(sign,{exact:true})),'SELECT 1'+inserted);
    await edited(remove,'SELECT 1');
  }
  if (!ctx.hosted) assert.deepEqual(await page.evaluate(()=>keyTaps),Array(11).fill('sql'));
  assert.equal(await editor.inputValue(), 'SELECT 1');
  if (phone) await page.setViewportSize({width:390,height:720});
  await use(button('Run'));
  await see('#combat-result',/Wrong|no useful effect/);
  await see('#combat-sql-feedback',/0%/);
  assert.deepEqual(await health(),hp,'Wrong SQL damaged an enemy');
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
  require('./stable.cjs'),
  require('./quickbar.cjs'),
  require('./almanac.cjs'),
  require('./workday.cjs'),
  require('./wall-run.cjs'),
  require('./dungeon-movement.cjs'),
  ...require('./performance.cjs'),
  ...require('./household.cjs'),
  ...require('./shore.cjs'),
  ...require('./grounds.cjs'),
  ...require('./field-motion.cjs'),
  ...require('./living-wilderness.cjs'),
  ...require('./blackwake.cjs'),
  ...require('./bounty.cjs'),
  ...require('./fishing-feedback.cjs'),
  ...require('./boost.cjs'),
  require('./learner.cjs'),
  {name:'concept-reader',run:require('./learner.cjs').conceptReader,localOnly:true,timeout:120000},
  ...require('./walk-ashore.cjs'),
  require('./town-trade.cjs'),
  require('./secondhand.cjs'),
  {name:'new-arrival', run:arrival, hosted:true, timeout:150000},
  {name:'deck-menus', run:arrival.deckMenus, localOnly:true},
  {name:'first-sql', run:arrival.firstSql, localOnly:true, timeout:120000},
  practice('query-retry', exercise, {hosted:true}),
  practice('combat-miss', battle, {hosted:true}),
  practice('combat-display-recovery', battleDisplayRecovery, {localOnly:true}),
  practice('forage-exit', forageExit, {localOnly:true}),
  practice('farm-harvest', harvest, {hosted:true}),
  practice('sandbox-reset', sandbox, {hosted:true}),
  {name:'journey-controls', run:require('./controls.cjs'), localOnly:true, deep:true},
  practice('advanced-write', ctx => exercise(ctx,true), {deep:true}),
  practice('night-deck-lesson', night.teaching, {deep:true}),
  practice('night-dungeon-record', night.expedition, {deep:true}),
  practice('night-wheel-history', night.wheel, {deep:true}),
  practice('poker-table', night.poker, {hosted:true}),
  practice('night-water-inspection', night.order, {deep:true}),
  practice('night-dojo-bout', night.bout, {deep:true}),
  practice('night-alchemy', night.alchemy, {deep:true}),
];
