'use strict';

const assert = require('node:assert/strict');
const {open, controls, scene, checkpoint} = require('./player.cjs');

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
  await scripted(/What’s SQL/);
  await reply(/Hold the rope/);
  await see('#cargo-next',/Tap Run/);
  const editor = page.locator('#sql');
  assert.equal(await editor.inputValue(),'SELECT order_id FROM orders');
  assert.ok(!await editor.isEditable());
  await use(button('Run'));
  await scripted(/Where can I learn more/);
  await see('.menu-dialogue-speech', /Odalys teaches SQL/);
  await reply(/Back to the deck/);
  await see('#onboard', /Walk down the gangplank/);
  await scene(page);
}

async function expedition(ctx) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'dungeon',{job:'record'});
  await see('#registered-menu',/Crossing rail/);
  const editor=page.getByRole('textbox',{name:'SQL query'});
  await see('.combat-query-instructions',/Show the document number, line number and quantity for purchase order lines with 1 to 30 units, inclusive\./);
  const prefix='SELECT [Document No.], [Line No.], Quantity FROM [Purchase Line] WHERE Quantity';
  await editor.fill(prefix);
  await use(page.locator('[aria-label="SQL commands"]').getByText('>=',{exact:true}));
  await page.waitForFunction(el=>el.value.includes('>='),await editor.elementHandle(),{timeout:3000});
  const value=number=>page.locator('.combat-query-instructions').getByRole('button',{name:'Insert '+number,exact:true});
  await use(value('1'));
  await page.waitForFunction(el=>el.value.includes('>= 1'),await editor.elementHandle(),{timeout:3000});
  assert.equal((await editor.inputValue()).trim(),prefix+' >= 1');
  await editor.fill(prefix+' >= 1 AND Quantity <=');
  await use(value('30'));
  await page.waitForFunction(el=>el.value.includes('<= 30'),await editor.elementHandle(),{timeout:3000});
  assert.equal((await editor.inputValue()).trim(),prefix+' >= 1 AND Quantity <= 30');
  await use(button('Run query'));
  await see('#registered-menu',/SQL complete/);
  await see('#registered-menu',/rail takes your weight/);
  await use(button('Close'));
  await scene(page);
}

async function readTables(ctx,heading) {
  const {button,use}=controls(ctx);
  await use(button('Tables'));
  const tables=ctx.page.locator('[aria-label="Tables and columns"]');
  await tables.waitFor();
  // A Circle VIII exercise can create its own table or use a practice copy.
  if(await tables.getByText('This action has no source tables.').isVisible()){
    assert.match(heading,/Circle VIII /);
    assert.equal(await tables.locator('.sql-table-key').count(),0);
    return;
  }
  const table=tables.locator('> details[open]').first();
  const tableKey=table.locator('.sql-table-key');
  const name=await tableKey.textContent();
  assert.equal(await table.locator('> summary').textContent(),name);
  assert.ok(await tableKey.evaluate(key=>{
    const box=key.getBoundingClientRect();
    const panel=key.closest('.combat-query-reference').getBoundingClientRect();
    return box.top>=panel.top && box.bottom<=panel.bottom &&
      key.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
  }),'The first table button should be usable without scrolling');
  await checkpoint(ctx,'read-tables');
  const details=table.locator('> .combat-query-shortcuts + details');
  const guide=require('../../src/learning').company.guide[name];
  if(!guide){
    assert.match(heading,/Circle VIII /);
    assert.equal(await table.locator('> details').count(),0);
    return;
  }
  const notes=details.locator('p');
  assert.equal(await notes.isVisible(),false);
  const toggle=details.getByText('Table details',{exact:true});
  await use(toggle);
  await notes.waitFor();
  assert.equal(await notes.textContent(),'Business Central · '+guide.id+' · '+guide.row+' · Key '+guide.key.join(', '));
  await use(toggle);
  await notes.waitFor({state:'hidden'});
}

async function poker(ctx) {
  const {page}=ctx;
  const {button,use,see}=controls(ctx);
  await open(ctx,'casino',{game:'poker'});
  const fast=button('Fast Play'), next=button('Next hand'), turn=page.locator('.tally-seat[data-seat="0"].acting');
  await fast.waitFor();
  const auto=button('Auto Deal');
  assert.equal(await auto.getAttribute('aria-pressed'),'true');
  await use(auto);
  await page.locator('.tally-auto[aria-pressed=false]').waitFor();
  assert.equal(await fast.getAttribute('aria-pressed'),'false');
  await use(fast);
  await page.locator('.tally-speed[aria-pressed=true]').waitFor();
  // In the big blind the table can fold around without offering a decision.
  await turn.or(next).waitFor();
  if(await next.isVisible())await use(next);
  await turn.waitFor();
  assert.equal(await button('Read the table').count(),0);
  const raise=page.locator('.tally-raise .menu-ui-button');
  if(await raise.isVisible())assert.equal(await raise.evaluate(b=>getComputedStyle(b).textShadow),'none',
    'The gold Bet/Raise label should have no text shadow');
  const dealer=page.getByRole('img',{name:'Dealer',exact:true});
  await dealer.waitFor();
  assert.ok(await dealer.evaluate(marker=>{
    const box=marker.getBoundingClientRect();
    const seat=marker.closest('.tally-player').getBoundingClientRect();
    const felt=marker.closest('.tally-table').getBoundingClientRect();
    return box.width>document.querySelector('.tally-disc').getBoundingClientRect().width &&
      getComputedStyle(marker).backgroundColor==='rgb(255, 255, 255)' &&
      box.left>=felt.left && box.right<=felt.right && box.top>=felt.top && box.bottom<=felt.bottom &&
      (box.right<=seat.left || box.left>=seat.right || box.bottom<=seat.top || box.top>=seat.bottom);
  }));
  await checkpoint(ctx,'table');
  if(await raise.isVisible()){
    const sizing=page.locator('.tally-presets button');
    assert.deepEqual((await sizing.allTextContents()).slice(-4),['Pot','1.25×','1.5×','All in']);
    await use(sizing.filter({hasText:/^Pot$/}));
    assert.ok(await turn.isVisible(),'Choosing a size must not place the wager');
  }
  const own=page.locator('.tally-seat[data-seat="0"] .tally-player');
  await use(own);
  assert.equal(await button('Auto top-up to 100 BB · Off').getAttribute('aria-pressed'),'false');
  await use(button('Top up to 100 BB after hand'));
  await button('Cancel top-up').waitFor();
  await use(button('Close profile'));
  const opponent=page.locator('.tally-seat[data-seat]:not([data-seat="0"]):not(.folded) .tally-player').first();
  await use(opponent);
  const profile=await see('.tally-profile[open]',/Stack .*gold/);
  const read=profile.getByRole('button',{name:/^(Continue )?SQL Read · Circle (0|[IVX]+)$/});
  assert.ok(await read.isEnabled());
  const name=await profile.locator('h3').innerText();
  const note=profile.getByRole('textbox');
  await note.fill('Watched the blinds');
  await use(button('Save note'));
  await checkpoint(ctx,'opponent');
  await use(read);
  const editor=page.getByRole('textbox',{name:'SQL query'});
  const instructions=page.locator('.combat-query-instructions:visible');
  const heading=await instructions.locator('summary').innerText();
  assert.ok(heading.includes(name) && /Circle (0|[IVX]+) · One submission/.test(heading),heading);
  const question=await instructions.locator('p').first().textContent();
  assert.ok(question && !question.includes(name));
  assert.doesNotMatch(question,/One submission|In this sample|SQL Read| · Circle /i);
  await readTables(ctx,heading);
  assert.equal(await editor.inputValue(),'');
  await use(button('Show keyboard'));
  assert.deepEqual(await editor.evaluate(field=>[field.inputMode,document.activeElement===field]),['text',true]);
  await page.keyboard.type('SELECT 1');
  await use(button('Hide keyboard'));
  assert.equal(await editor.getAttribute('inputmode'),'none');
  assert.equal(await editor.inputValue(),'SELECT 1');
  await checkpoint(ctx,'read');
  await use(button('Back to table'));
  await use(opponent);
  assert.equal(await profile.locator('h3').innerText(),name);
  assert.equal(await note.inputValue(),'Watched the blinds');
  await use(read);
  assert.equal(await editor.inputValue(),'SELECT 1');
  await use(button('Run query'));
  await see('#registered-menu',/The read is spent/);
  const review=page.locator('.post-action-sql');
  assert.ok(await review.isVisible(),'A missed read needs the Attack SQL comparison');
  await review.locator('> .query-pair .query-solution pre').waitFor();
  assert.equal(await review.locator('.query-yours:visible, .query-power, meter').count(),0);
  assert.equal(await button('Run query').count(),0);
  await use(review.getByText('Explain',{exact:true}));
  await see('.post-action-sql details .query-yours',/SELECT 1/);
  await review.locator('details .query-solution pre').waitFor();
  assert.doesNotMatch(await review.innerText(),/query power/i);
  await checkpoint(ctx,'read-explained');
  await use(button('Back to table'));
  await use(opponent);
  assert.ok(await read.isDisabled());
  await see('.tally-profile[open]',/used your read for this hand/);
  await use(button('Close profile'));
  await use(fast);
  await page.locator('.tally-speed[aria-pressed=false]').waitFor();
  const felt=await page.locator('.tally-felt').elementHandle();
  const seat=await page.locator('.tally-seat[data-seat="0"]').elementHandle();
  const fold=button('Fold');
  const cards=page.locator('.tally-seat[data-seat="0"] .tally-hole > *');
  assert.equal(await cards.count(),2);
  async function playTurn(){
    if(!await fold.isVisible())return use(button('Check'));
    await use(fold);
    await page.locator('.tally-seat[data-seat="0"].folded').waitFor();
    assert.equal(await cards.count(),0,'Fold should clear both hole cards');
    await checkpoint(ctx,'folded');
  }
  await playTurn();
  await use(fast);
  for(let street=0;street<4;street++){
    await next.or(fold).or(button('Check')).waitFor();
    if(await next.isVisible())break;
    await playTurn();
  }
  await next.waitFor();
  await page.locator('.tally-table[data-phase=award]').waitFor();
  assert.ok(await felt.evaluate(node=>node.isConnected));
  assert.ok(await seat.evaluate(node=>node.isConnected));
  await checkpoint(ctx,'settled');
  await use(own);
  await see('.tally-profile[open]',/Added \d+ gold\. Next stack 200\./);
  await see('.tally-breakdown strong','Stack 200 gold');
  await use(button('Close profile'));
  await use(button('Hand history'));
  await see('#registered-menu',/Your read .*Before the flop/);
  await see('#registered-menu',/Your cards · .+/);
  await see('#registered-menu',/SELECT 1/);
  await use(button('Back'));
  await use(auto);
  await page.waitForFunction(previous=>!previous.isConnected,felt);
  await page.locator('.tally-auto[aria-pressed=true]').waitFor();
  assert.equal(await cards.count(),2);
  assert.equal(await review.count(),0);
}

async function wheel(ctx) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'casino',{game:'wheel'});
  await see('#registered-menu',/Northline practice/);
  const editor=page.getByRole('textbox',{name:'SQL query'});
  const example=page.locator('.sql-workbench-example');
  await use(example.locator('summary'));
  await example.locator('pre').waitFor();
  const sql=await example.locator('pre').innerText();
  assert.match(sql,/^SELECT .+ FROM \[/i);
  assert.doesNotMatch(sql,/\bspins\b/i);
  const expected=await example.locator('tr').allTextContents();
  assert.ok(expected.length>1,'The worked example must show data');
  await use(button('Use example query'));
  await page.waitForFunction(({field,sql})=>field.value===sql,
    {field:await editor.elementHandle(),sql},{timeout:3000});
  assert.equal(await editor.inputValue(),sql);
  await use(button('Run query'));
  const results=page.getByRole('region',{name:'Query results'});
  await results.waitFor();
  assert.deepEqual(await results.locator('tr').allTextContents(),expected);
  await use(button('Try a report'));
  await see('#registered-menu',/Independent report/);
  assert.equal(await example.count(),0,'The independent report must not include a solution');
  await editor.fill('SELECT 1');
  await use(button('Check SQL'));
  await page.locator('.activity-sql-feedback [role=alert]').waitFor();
  await use(button('Study an example'));
  await results.waitFor();
  assert.equal(await editor.inputValue(),sql);
  assert.deepEqual(await results.locator('tr').allTextContents(),expected);
}

async function order(ctx) {
  const {page} = ctx;
  const {button, use, see} = controls(ctx);
  await open(ctx,'order',{job:'water'});
  await see('#registered-menu',/Salt harbor/i);
  // The order form and a practice cast have different rules and hosts.
  await use(button('SQL practice and salvage'));
  await see('#registered-menu',/4 of 4 casts/);
  await use(page.getByRole('button',{name:/The near bank/}));
  const editor=page.getByRole('textbox',{name:'SQL query'});
  await editor.waitFor();
  await editor.fill('SELECT 7');
  await use(page.locator('.sql-assist-key:visible'));
  // A successful salvage cast earns profession XP even in the near-bank activity.
  const help=await see('.sql-workbench-help',/−15% XP/);
  assert.equal(await editor.inputValue(),'SELECT 7','Preview replaced the unassisted draft');
  await use(help.getByRole('button',{name:'Use Assist'}));
  const gaps=page.locator('.combat-query-highlight .s-gap');
  const selected=page.locator('.combat-query-highlight .s-gap.is-selected');
  await selected.waitFor();
  const draft=await editor.inputValue();
  const fields=[...draft.matchAll(/⟦[^⟧]+⟧/g)];
  assert.ok(fields.length>=2,draft);
  assert.equal(await gaps.count(),fields.length);
  const checkSelection=async field=>{
    await selected.filter({hasText:field[0]}).waitFor();
    assert.deepEqual(await editor.evaluate(el=>[el.selectionStart,el.selectionEnd,el.inputMode]),
      [field.index,field.index+field[0].length,'none']);
  };
  await checkSelection(fields[0]);
  // The textarea sits over the colored SQL. Tap where the player sees the
  // second empty field rather than setting a selection in the DOM.
  const point=await gaps.nth(1).evaluate(el=>{
    for(const r of el.getClientRects()){
      const x=r.left+r.width/2, y=r.top+r.height/2;
      if(document.elementFromPoint(x,y)?.matches('textarea.combat-query-text'))return {x,y};
    }
  });
  assert.ok(point,'Second fishing field is obscured: '+draft);
  if(ctx.profile.startsWith('phone'))await page.touchscreen.tap(point.x,point.y);
  else await page.mouse.click(point.x,point.y);
  await checkSelection(fields[1]);
  await checkpoint(ctx,'fishing-assist-selected');
  const column=page.getByRole('button',{name:/^Insert column /}).first();
  const name=(await column.textContent()).trim();
  await use(column);
  await page.waitForFunction(({el,token})=>!el.value.includes(token),
    {el:await editor.elementHandle(),token:fields[1][0]},{timeout:3000});
  const guided=draft.replace(fields[1][0],'['+name+']');
  assert.equal((await editor.inputValue()).trim(),guided);
  const tools=page.locator('.sql-draft-tools:visible');
  await use(tools);
  await use(button('Restore my SQL'));
  await page.waitForFunction(el=>el.value==='SELECT 7',await editor.elementHandle(),{timeout:3000});
  await use(tools);
  await use(button('Guided copy'));
  await page.waitForFunction(({el,guided})=>el.value.trim()===guided,
    {el:await editor.elementHandle(),guided},{timeout:3000});
  await use(button('Back'));
  await see('#registered-menu',/4 of 4 casts/);
  await use(page.getByRole('button',{name:/The near bank/}));
  await editor.fill('SELECT 1');
  await use(button('Run'));
  const comparison=page.locator('.post-action-sql');
  await comparison.locator('> .query-pair .query-solution pre').waitFor();
  assert.equal(await comparison.locator('.query-yours:visible,.query-power,meter').count(),0);
  await use(comparison.getByText('Explain',{exact:true}));
  assert.equal(await comparison.locator('details[open] .query-yours pre').innerText(),'SELECT 1');
  await checkpoint(ctx,'fishing-practice-explanation');
  await use(button('Cast again (3 left)'));
  await see('#registered-menu',/3 of 4 casts/);
  await use(button('Back'));
  await use(button('Inspect for your order'));
  await editor.waitFor();
  assert.equal(await page.locator('.sql-assist-key:visible').count(),0,'An inspection keeps its assessment rules');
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
  const editor=ctx.page.locator('#sql:visible');
  async function startQuestion(){
    const begin=button('Begin Practice');
    await editor.or(begin).first().waitFor();
    if(await begin.isVisible()){
      await see('#enc',/Before practice/);
      assert.equal(await editor.count(),0);
      await use(begin);
    }
    await editor.waitFor();
    assert.equal(await editor.inputValue(),'');
  }
  await startQuestion();
  await editor.fill('SELECT missing_column FROM missing_table');
  await use(button('Run'));
  await see('#enc', /That query did not run/);
  await editor.fill('SELECT 1');
  await use(button('Run'));
  const repair=await see('#enc', /Retry\. No point\./);
  assert.doesNotMatch(await repair.innerText(),/specialist takes this exchange/);
  await see('#enc', /You 0 · specialist 0/);
  await checkpoint(ctx,'dojo-retry');
  await use(button('Next question'));
  for (let score = 1; score <= 3; score++) {
    await startQuestion();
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
  // Enter through the workbench. A duplicate editor behind this menu would
  // invalidate the directory and leave a misleading stale-menu warning.
  const directory = await see('#registered-menu', /Workshop bench/);
  assert.equal(await ctx.page.locator('#enc .combat-query-text').count(),0);
  const workbench = directory.getByRole('button',{name:/Open workbench/});
  if (ctx.profile === 'desktop-chromium') await workbench.press('Enter');
  else await use(workbench);
  await ctx.page.locator('#registered-menu').waitFor({state:'hidden'});
  await see('#enc',/Healing Potion/i);
  assert.equal(await ctx.page.getByText('This menu is no longer available.',{exact:true}).count(),0);
  const {page}=ctx;
  if (ctx.profile.startsWith('phone')) await page.setViewportSize({width:844,height:390});
  const editor=page.getByRole('textbox',{name:'SQL query'});
  await editor.fill('SELECT 7');
  const assist=page.locator('.sql-assist-key:visible');
  await use(assist);
  const help=await see('.sql-workbench-help',/−15% XP/);
  assert.doesNotMatch(await help.innerText(),/damage/i);
  await checkpoint(ctx,'alchemy-assist-preview');
  await use(help.getByRole('button',{name:'Cancel'}));
  await help.waitFor({state:'hidden'});
  assert.equal(await editor.inputValue(),'SELECT 7');
  if (ctx.profile.startsWith('phone')) await page.setViewportSize({width:390,height:720});
  assert.equal(await editor.inputValue(),'SELECT 7');
  await editor.fill('');
  await submitExample(ctx);
  await see('#enc',/Correct query/);
  // Correct SQL does not guarantee a successful roll.
  const result = await ctx.page.locator('#enc h2').textContent();
  const amount = {'Two Healing Potions':2, 'A Healing Potion':1, Ruined:0}[result];
  assert.notEqual(amount, undefined, result);
  await use(button('Continue'));
  await use(button('Bag'));
  await button('Healing Potion · Quantity ' + (4 + amount)).waitFor();
  await use(button('Close'));
  await ctx.page.locator('#registered-menu').waitFor({state:'hidden'});
  await scene(ctx.page);
}

module.exports = {teaching, expedition, wheel, poker, order, bout, alchemy, submitExample};
