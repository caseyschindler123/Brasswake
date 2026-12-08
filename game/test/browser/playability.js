const { test, expect } = require('@playwright/test');
const {openPierFishing,prepareFishingRod}=require('./first-day-helper');
const { observeErrors, screenshot } = require('./flow');

async function game(page) {
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  return page.frames().find(frame => frame.url().includes('visual_test=1'));
}
async function coach(frame) {
  if (await frame.locator('[data-a=coachok]').isVisible()) await frame.locator('[data-a=coachok]').click();
}
async function run(frame, sql) {
  await frame.locator('#sql').fill(sql);
  await frame.locator('#kb [data-fn=run]').click();
  // Let the game's protection against touch clicks after a redraw expire.
  await frame.waitForTimeout(500);
}
async function basicAttack(frame) {
  await coach(frame);
  const attack = frame.locator('#combat-bar [data-id="basic.swords"]');
  await expect(attack).toBeEnabled({ timeout: 15000 });
  await attack.click();
  await coach(frame);
}
async function correctAttack(frame) {
  const sql = await frame.evaluate(() => __bw.F.task.sql);
  const original = await frame.evaluateHandle(() => Math.random);
  try {
    await frame.evaluate(() => { Math.random = () => .02; });
    await run(frame, sql);
    await frame.waitForFunction(() => __bw.F && !__bw.F.busy, null, { timeout: 20000 });
  } finally {
    await frame.evaluate(random => { Math.random = random; }, original);
    await original.dispose();
  }
}
async function winFight(frame) {
  for (let i = 0; i < 6; i++) {
    await basicAttack(frame);
    await correctAttack(frame);
    if (await frame.evaluate(() => !!__bw.F.over)) return;
  }
  throw new Error('Fight did not end after six correct queries');
}

test('commented queries survive Format, grading, and sandbox execution', async ({ page }, info) => {
  const errors = observeErrors(page), f = await game(page);
  await f.evaluate(() => __bw.START.contract({ id: 'c103' }));
  if (await f.locator('[data-a=qturn]').isVisible()) await f.locator('[data-a=qturn]').click();
  const sql = await f.evaluate(() => __bw.Q.task.sql);
  await f.locator('#sql').fill('/* my query; keep this note */\n' + sql + '; -- finished;');
  await f.locator('[data-fn=fmt]').click();
  expect(await f.locator('#sql').inputValue()).toContain('/* my query; keep this note */');
  await run(f, await f.locator('#sql').inputValue());
  await expect(f.locator('#enc')).toContainText('Exercise done');
  expect(await f.evaluate(() => !!__bw.S.done.c103)).toBe(true);
  await screenshot(page, info, 'commented-contract');
  await f.locator('[data-a=qleave]').last().click();
  const paidGold = await f.evaluate(() => __bw.S.gold);
  await f.evaluate(() => __bw.START.contract({ id: 'c103' }));
  await expect(f.locator('#combat-bar')).toBeHidden();
  await run(f, sql);
  await expect(f.locator('#enc')).toContainText('Still sharp');
  expect(await f.evaluate(() => __bw.S.gold)).toBe(paidGold);
  await f.locator('[data-a=qleave]').last().click();
  await f.locator('#nav [data-t=ledger]').click(); await coach(f);
  await f.locator('[data-a=lsub][data-s=sandbox]').click();await f.getByRole('button',{name:'Write SQL'}).click();
  await f.locator('#view #sql').fill('/* practice; */ SELECT 42 AS answer; -- done;');
  await f.locator('[data-a=conrun]').click();
  await expect(f.locator('#con-out td').first()).toHaveText('42');
  expect(errors).toEqual([]);
});

test('combat errors remain readable, correct attacks win, and loot can be banked', async ({ page }, info) => {
  test.setTimeout(120000);
  const errors = observeErrors(page), f = await game(page);
  await f.evaluate(() => {
    const s=__bw.S;
    s.sk.swords=100;
    Object.assign(s.progression,{xp:CharacterLevels.table[49].totalXp,unlockedCap:55});
    if(!CharacterLevels.view(s).ok)throw Error('Prepared swordsman has invalid progression');
    const sword = __bw.makeItem('rare', 1, 'weapon', 'swords');
    __bw.S.inv.push(sword);
    __bw.S.eq.weapon = sword.id;
    const e = Scene.find(e => e.kind === 'mon' && e.r === 1 && e.inst.tpl === 'b102' && !e.inst.elite);
    e.wander = 0;
    for (const other of Scene.ents()) if (other.kind === 'mon') other.agg = 0;
    const { map } = Scene.debug();
    const next = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => [e.x + dx, e.y + dy])
      .find(([x, y]) => !map.solid[y * map.w + x] && !map.occ.has(y * map.w + x));
    if (!next) throw Error('No clear tile beside the creature');
    Scene.hop(...next);
    __bw.Combat.selectTarget(e);
  });
  await basicAttack(f);
  for (const id of ['hp', 'mana', 'stamina']) await expect(f.locator(`#hud [data-resource=${id}] [role=meter]`)).toBeHidden();
  await run(f, 'SELECT missing FROM vendors');
  await expect(f.locator('#f-out')).toContainText('One free fix');
  expect(await f.evaluate(() => __bw.F.round)).toBe(0);
  const layout = await f.locator('.battle-question').evaluate(el => {
    const strip = el.getBoundingClientRect(), ask = el.querySelector('.ask').getBoundingClientRect();
    const close = document.querySelector('#fight [data-a=combatback]').getBoundingClientRect();
    return { width: strip.width, viewport: document.documentElement.clientWidth,
      overlap: ask.right > close.left && ask.left < close.right && ask.bottom > close.top && ask.top < close.bottom,
      text: getComputedStyle(document.querySelector('#f-out .cap2')).color };
  });
  expect(layout.width).toBeGreaterThanOrEqual(layout.viewport * .9);
  expect(layout.overlap).toBe(false);
  expect(layout.text).toBe('rgb(98, 81, 61)');
  const runBox = await f.locator('#kb [data-fn=run]').boundingBox();
  expect(runBox.y + runBox.height).toBeLessThanOrEqual(page.viewportSize().height);
  await screenshot(page, info, 'combat-error-layout');
  await correctAttack(f);
  if (!await f.evaluate(() => !!__bw.F.over)) await winFight(f);
  await expect(f.locator('[data-a=floot]')).toBeVisible();
  await f.locator('[data-a=floot]').click(); await coach(f);
  await expect(f.getByRole('button',{name:'Sealed field page',exact:true})).toBeVisible();
  await f.locator('[data-a=lootall]').click();
  expect(await f.evaluate(() => __bw.S.stats.kills)).toBeGreaterThan(0);
  const unread=await f.evaluate(()=>({leaves:FieldJournal.leaves(__bw.S).map(p=>p.read),
    page:FieldJournal.page(__bw.S,'creatures','a09')}));
  expect(unread.leaves).toEqual([false]);
  expect(unread.page.status).toBe('unrecorded');
  await f.locator('#nav [data-t=bag]').click();
  await f.getByRole('button',{name:'Read sealed field page',exact:true}).click();
  await expect(f.locator('#sheet')).toContainText('Harbour Seal');
  await expect(f.locator('#sheet .field-status')).toHaveText('Reported · awaiting your confirmation');
  await expect(f.locator('#sheet .field-heat')).toHaveCount(0);
  await expect(f.getByRole('img',{name:'Harbour Seal illustration'})).toBeVisible();
  await screenshot(page,info,'rare-field-page');
  await f.evaluate(() => { __bw.ACT.closesheet(); __bw.setCE(Scene.find(e => e.kind === 'banker' && e.r === 1)); __bw.ACT.bankopen(); });
  await coach(f);
  // A rolled dye stays with the loot source until the player takes it.
  const dye=await f.evaluate(()=>{
    const id=__bw.maybeDye(1);
    if (__bw.S.dyes?.[id]) throw Error('Roll granted a vial before pickup');
    return id;
  });
  await expect(f.locator('#sheet')).toContainText('Your account');
  expect(dye).toBeTruthy();
  const money = await f.evaluate(() => __bw.S.gold + __bw.S.bank.gold);
  await f.locator('[data-a=bdep]').click();
  expect(await f.evaluate(() => __bw.S.bank.gold)).toBe(money);
  await f.locator('[data-a=bwd][data-n=all]').click();
  expect(await f.evaluate(() => __bw.S.gold)).toBe(money);
  const store = f.locator('[data-a=bstore]').first(), id = await store.getAttribute('data-id');
  await store.click(); await f.locator('[data-a=btake][data-id="' + id + '"]').click();
  expect(await f.evaluate(id => __bw.S.inv.filter(it => it.id === id).length, id)).toBe(1);
  const persisted=await f.evaluate(id=>{
    if(!__bw.save())throw Error('Could not save the loot and bank checkpoint');
    const s=__bw.S;
    return {name:s.name,gold:s.gold,bank:s.bank.gold,xp:s.progression.xp,swords:s.sk.swords,
      items:s.inv.filter(item=>item.id===id).length,fieldPage:FieldJournal.page(s,'creatures','a09')};
  },id);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  const slot=page.locator('[data-a=playslot]').first();
  await expect(slot).toContainText(persisted.name);
  await slot.click();
  await expect(page.locator('#hud')).toContainText(persisted.name);
  expect(await page.evaluate(id=>{
    const s=__bw.S;
    return {name:s.name,gold:s.gold,bank:s.bank.gold,xp:s.progression.xp,swords:s.sk.swords,
      items:s.inv.filter(item=>item.id===id).length,fieldPage:FieldJournal.page(s,'creatures','a09')};
  },id)).toEqual(persisted);
  await page.locator('#nav [data-t=bag]').click();
  await expect(page.getByRole('button',{name:'Harbour Seal · field page',exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});

test('death protects insured and blessed gear and dropped equipment can be recovered', async ({ page }, info) => {
  const errors = observeErrors(page), f = await game(page);
  const setup = await f.evaluate(() => {
    const sword = __bw.makeItem('rare', 1, 'weapon', 'swords'), armor = __bw.makeItem('rare', 1, 'armor'), ring = __bw.makeItem('rare', 1, 'ring');
    armor.ins = 1; ring.bless = 1;
    __bw.S.inv = [sword, armor, ring]; __bw.S.eq = { weapon: sword.id, armor: armor.id, ring: ring.id };
    __bw.S.gold = 77; __bw.S.bank.gold = 500;
    const fee = __bw.insFee(armor); __bw.dropBody();
    __bw.HOST.interact(Scene.find(e => e.mine));
    return { sword: sword.id, armor: armor.id, ring: ring.id, fee };
  });
  expect(await f.evaluate(() => __bw.S.eq.weapon)).toBeUndefined();
  expect(await f.evaluate(() => __bw.S.eq.armor)).toBe(setup.armor);
  expect(await f.evaluate(() => __bw.S.eq.ring)).toBe(setup.ring);
  expect(await f.evaluate(() => __bw.S.bank.gold)).toBe(500 - setup.fee);
  await coach(f); await screenshot(page, info, 'recoverable-body');
  await f.locator('[data-a=lootall]').click();
  expect(await f.evaluate(() => __bw.S.eq.weapon)).toBe(setup.sword);
  expect(await f.evaluate(() => __bw.S.gold)).toBe(77);
  expect(await f.evaluate(() => __bw.S.inv.length)).toBe(3);
  expect(await f.evaluate(() => !!__bw.S.remains)).toBe(false);
  expect(errors).toEqual([]);
});

test('fishing, dungeon keys and chest, and dojo practice remain playable', async ({ page }, info) => {
  test.setTimeout(150000);
  const errors = observeErrors(page), f = await game(page);
  await openPierFishing(f);
  await expect(f.locator('#sheet [data-a=reidissue]')).toBeVisible();
  await expect(f.locator('#sheet [data-a=cast]')).toHaveCount(0);
  const rejected=await f.evaluate(()=>{
    const before=JSON.stringify(__bw.S.fishd);
    __bw.ACT.cast({i:'0'});
    return {opened:!!__bw.FI,spent:JSON.stringify(__bw.S.fishd)!==before};
  });
  expect(rejected).toEqual({opened:false,spent:false});
  await expect(f.locator('#enc')).toBeHidden();
  await prepareFishingRod(f);
  await coach(f); await f.locator('[data-a=cast]').first().click();
  await run(f, await f.evaluate(() => __bw.FI.task.sql));
  await expect(f.locator('#enc')).toContainText('3 casts left here');
  const color = await f.locator('.pk-dock [data-a=fileave]').evaluate(el => getComputedStyle(el).color);
  expect(color).toBe('rgb(245, 226, 184)');
  await screenshot(page, info, 'fishing-result');
  await f.locator('.pk-dock [data-a=fileave]').click(); await expect(f.locator('#enc')).toBeHidden();
  await f.evaluate(() => {
    __bw.S.gd = 12;
    const s=__bw.S;
    s.sk.swords=100;
    Object.assign(s.progression,{xp:CharacterLevels.table[49].totalXp,unlockedCap:55});
    if(!CharacterLevels.view(s).ok)throw Error('Prepared swordsman has invalid progression');
    const sword = __bw.makeItem('rare', 1, 'weapon', 'swords');
    __bw.S.inv.push(sword);
    __bw.S.eq.weapon = sword.id;
    const e = Scene.find(e => e.kind === 'stairs' && e.r === 1); Scene.warp(e.x, e.y + 1); __bw.setCE(e); __bw.START.dungeon();
  });
  await f.waitForTimeout(900);
  await f.evaluate(() => { __bw.ACT.closesheet(); __bw.HOST.interact(Scene.find(e => e.kind === 'chest')); });
  expect(await f.evaluate(() => __bw.DG.done)).toBe(false);
  expect(await f.evaluate(() => __bw.DG.left)).toBe(1);
  await f.evaluate(() => {
    __bw.ACT.closesheet();
    const guard = Scene.find(e => e.kind === 'guard');
    const { map } = Scene.debug();
    const next = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([dx, dy]) => [guard.x + dx, guard.y + dy])
      .find(([x, y]) => !map.solid[y * map.w + x] && !map.occ.has(y * map.w + x));
    if (!next) throw Error('No clear tile beside the cellar guard');
    Scene.hop(...next);
    __bw.HOST.interact(guard);
  });
  await winFight(f);
  expect(await f.evaluate(() => __bw.DG.left)).toBe(0);
  await f.locator('[data-a=fdone]').click();
  await f.evaluate(() => { __bw.ACT.closesheet(); __bw.HOST.interact(Scene.find(e => e.kind === 'chest')); });
  await expect(f.locator('#sheet').getByRole('heading', { name: 'Starter chest', exact: true })).toBeVisible();
  expect(await f.evaluate(() => __bw.DG.done)).toBe(true);
  expect(await f.evaluate(() => __bw.S.stats.dungeons)).toBe(1);
  await screenshot(page, info, 'earned-vault-chest');
  await f.evaluate(() => { __bw.ACT.closesheet(); __bw.ACT.exitdungeon(); __bw.ACT.gskip(); Scene.enterHall(1); });
  await f.waitForTimeout(700);
  await f.evaluate(() => __bw.HOST.interact(Scene.find(e => e.kind === 'dummy' && e.i === 0)));
  await run(f, await f.evaluate(() => __bw.DU.task.sql));
  await expect(f.locator('#f-out')).toContainText('Clean hit. 1 so far.');
  await screenshot(page, info, 'dojo-practice');
  await f.locator('[data-a=dudone]').click();
  await f.evaluate(() => Scene.hop(...Scene.spots().dojo1));
  expect(await f.evaluate(() => Scene.inHall())).toBe(0);
  expect(await f.evaluate(()=>{
    if(!__bw.save())return false;
    const raw=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    return !!ProgressionSnapshots.accountFrom(raw);
  })).toBe(true);
  expect(errors).toEqual([]);
});

test('poker accepts a commented count without wasting the read', async ({ page }, info) => {
  const errors = observeErrors(page), f = await game(page);
  await f.evaluate(() => {
    // Seat the player first before the flop, with the same cards across browser profiles.
    const random = Math.random;
    let seed = 17;
    Poker.seed(() => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296));
    __bw.S.gold = 500;
    try {
      Math.random = () => .4;
      __bw.ACT.pksit({ r: '1', n: '100' });
    } finally { Math.random = random; }
  });
  await coach(f);
  await expect(f.locator('.tally-seat')).toHaveCount(6);
  await expect(f.locator('.seat-0 .tally-hole .cd:not(.bk)')).toHaveCount(2);
  await expect(f.locator('.tally-seat:not(.seat-0) .cd.bk')).toHaveCount(10);
  await expect(f.locator('.tally-wager')).toHaveCount(2);
  await expect(f.locator('.tally-pot')).toHaveText('Pot 3');
  await expect(f.locator('[data-t=fold]')).toBeVisible();
  await expect(f.locator('[data-t=call]')).toHaveText('Call 2');
  await expect(f.locator('.tally-head h2')).toHaveText("Brasswake Hold'em");
  await f.getByRole('button',{name:'3 big blinds',exact:true}).click();
  await expect(f.locator('[data-t=raise]')).toHaveText('Raise to 6');
  const slider=f.getByRole('slider',{name:'Total wager in gold'});
  await slider.focus();await slider.press('ArrowRight');
  await expect(f.locator('[data-t=raise]')).toHaveText('Raise to 7');
  await expect(f.locator('.tally-pot')).toHaveText('Pot 3');
  const before = await f.evaluate(() => __bw.PK.size);
  await f.locator('[data-a=pksize][data-d="1"]').click();
  await expect(f.locator('[data-t=raise]')).toHaveText('Raise to ' + (before + 2));
  for (const size of info.project.use.hasTouch ? [{width:390,height:720},{width:700,height:265},{width:740,height:320},{width:844,height:390}] : [page.viewportSize()]) {
    await page.setViewportSize(size);
    // The embedded game can receive WebKit resize and orientation events on different frames.
    await expect.poll(()=>f.locator('#app').evaluate(el=>{
      const {width,height}=el.getBoundingClientRect();
      return {width,height};
    })).toEqual(size);
    const clipped = () => f.locator('.tally-player, .tally-board, [data-a=pkact], [data-a=pkread]').evaluateAll(elements =>
      elements.filter(el => {
        const box = el.getBoundingClientRect(), hit = document.elementFromPoint(box.x + box.width/2, box.y + box.height/2);
        return box.top < 0 || box.left < 0 || box.right > innerWidth || box.bottom > innerHeight || !el.contains(hit);
      }).map(el => el.textContent));
    await expect.poll(clipped).toEqual([]);
    if (size.width===390) {
      const history=f.locator('[data-a=pkhistory]');
      await history.tap();
      await expect(f.locator('.tally-dock h3')).toHaveText('Hand history');
      await history.tap();
      await expect(f.locator('[data-t=raise]')).toHaveText('Raise to ' + (before + 2));
    }
    await screenshot(page, info, size.width===390 ? 'poker-portrait' : 'poker-table-' + size.width);
  }
  await f.locator('[data-a=pkread]').click();
  await screenshot(page, info, 'poker-count-editor');
  await run(f, '/* my read; */ SELECT /* count; */ COUNT(*) FROM hands; -- done;');
  const read = await f.evaluate(() => __bw.PK.reads[0]);
  expect(read.err).toBeUndefined();
  expect(read.ans).toMatch(/^(\d+|more than 10)$/);
  await expect(f.locator('[data-a=pkread]')).toBeDisabled();
  await screenshot(page, info, 'poker-commented-count');
  await f.locator('[data-a=pkhistory]').click();
  await expect(f.locator('.tally-dock .pk-q.me')).toContainText(read.sql);
  await f.locator('[data-a=pkhistory]').click();
  await f.evaluate(() => { window.__bwFast = true; });
  await f.locator('[data-t=raise]').click();
  await f.waitForFunction(() => __bw.PK.h.over || (!__bw.PK.busy && __bw.PK.h.to === 0));
  expect(await f.evaluate(() => __bw.PK.log.some(line => line.startsWith('You raise to ')))).toBe(true);
  for (let step=0; step<16 && !(await f.evaluate(() => __bw.PK.h.over)); step++) {
    await f.locator('[data-t=call]').click();
    await f.waitForFunction(() => __bw.PK.h.over || (!__bw.PK.busy && __bw.PK.h.to === 0));
  }
  const end = await f.evaluate(() => ({over:__bw.PK.h.over, shown:__bw.PK.h.shown, live:__bw.PK.h.out.filter(folded => !folded).length}));
  expect(end.over).toBe(true);
  await expect(f.locator('.tally-seat.winner')).not.toHaveCount(0);
  expect(end.shown).toBe(true);
  await expect(f.locator('.tally-community .cd:not(.no)')).toHaveCount(5);
  await expect(f.locator('.tally-seat:not(.folded) .cd:not(.bk)')).toHaveCount(end.live * 2);
  await screenshot(page, info, 'poker-hand-complete');
  const completed=await f.evaluate(()=>({id:__bw.PK.handNo,stack:__bw.PK.h.stack[0]}));
  expect(completed.stack).toBeGreaterThanOrEqual(2);
  await f.locator('[data-a=pknext]').click();
  await f.locator('[data-a=pkhistory]').click();
  await f.getByRole('button',{name:'Last hand',exact:true}).click();
  await expect(f.locator('.tally-dock')).toContainText('Hand #'+completed.id+' ·');
  await expect(f.locator('.tally-dock .pk-log')).toContainText('posts');
  await expect(f.locator('.tally-record-cards.opponent')).toHaveCount(end.live-1);
  await expect(f.locator('.tally-dock .pk-q.me')).toContainText(read.sql);
  await screenshot(page,info,'poker-previous-hand');
  await f.getByRole('button',{name:'This hand',exact:true}).click();
  await expect(f.locator('.tally-dock')).toContainText('Hand #'+(completed.id+1)+' ·');
  await f.locator('[data-a=pkhistory]').click();
  await f.waitForFunction(()=>__bw.PK.h.over||__bw.PK.h.to===0);
  await f.locator('[data-a=pkleave]').click();
  await expect(f.locator('#enc')).toBeHidden();
  expect(errors).toEqual([]);
});
