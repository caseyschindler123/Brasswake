const { test, expect } = require('@playwright/test');
const {openPierFishing,prepareFishingRod,speech}=require('./first-day-helper');
const { observeErrors, screenshot } = require('./flow');
const {waitForSavedCharacter}=require('./intro-helper');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const Farm=require('../../src/farm');
const {openRequiredBasic,waitForRequiredBasic}=require('./dungeon-helper');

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
  await openRequiredBasic(frame,attack);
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
    const state=await frame.evaluate(()=>({over:!!__bw.F?.over,repeating:__bw.Combat.snapshot().sequence.repeating}));
    if(state.over)return;
    if(state.repeating){
      const attack=frame.locator('#combat-bar [data-id="basic.swords"]');
      if(!await waitForRequiredBasic(frame,attack,{allowVictory:true}))return;
      await coach(frame);
    }else await basicAttack(frame);
    await correctAttack(frame);
    if (await frame.evaluate(() => !!__bw.F?.over)) return;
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

async function fieldPageCharacter(page) {
  const account = fixtureAccount(), world = account.worlds[0];
  world.cur = world.main = 0;
  world.slots[0] = fixtureCharacter({
    name: 'Visual Tester', path: 'mage', look: 4, gold: 120, tabs: { bag: 1, hero: 1, map: 1, ledger: 1 },
  });
  world.farm = Farm.create();
  // Start before the next seal appearance so the fight cannot grant a coincidental sighting.
  world.farm.draws.a09 = { next: Farm.day, misses: 0 };
  await page.addInitScript(saved => {
    if (!localStorage.getItem('brasswake.acct.v10')) {
      localStorage.setItem('brasswake.acct.v10', JSON.stringify(saved));
    }
  }, account);
  await page.goto('/index.html?visual_test=1');
  await page.locator('#title [data-a=playslot][data-i="0"]').click();
  await waitForSavedCharacter(page);
}

const harbourSealPage = page => page.evaluate(() => FieldJournal.page(__bw.S, 'creatures', 'a09'));

async function showHarbourSeal(page) {
  const site = await page.evaluate(() => {
    const { S, A } = __bw, { world } = Scene.debug();
    const pier = Scene.sites().find(site => site.id === 'f1-pier');
    if (!pier) throw Error('Missing the Tallyport harbour');
    const shoreSteps = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    for (let y = pier.y - 24; y <= pier.y + 24; y++) for (let x = pier.x - 24; x <= pier.x + 24; x++) {
      const cell = y * world.w + x;
      const water = world.t[cell] === 4 && !world.occ.has(cell) && Scene.waterProfileAt(x, y);
      if (water?.salinity !== 'salt' || water.habitat !== 'salt-harbor') continue;
      const bank = shoreSteps.map(([dx, dy]) => [x + dx, y + dy]).find(([bx, by]) => {
        const land = by * world.w + bx;
        const safe = Scene.safePosition([bx, by], 1);
        return world.reg[land] === 1 && world.t[land] !== 4 && !world.occ.has(land) &&
          safe?.[0] === bx && safe?.[1] === by;
      });
      if (!bank) continue;
      const farm = A.worlds[A.world].farm;
      farm.sightings.a09 = { pos: [x, y], life: Farm.nextId(farm), terrain: 'shallows', water: true, until: farm.time + Farm.day };
      Scene.hop(...bank);
      Scene.farmRefresh();
      if (!Scene.find(entity => entity.kind === 'farmwild' && entity.species === 'a09')) {
        throw Error('The harbour seal was not placed in the live scene');
      }
      return { region: 1, x: Math.floor(x / 24) * 24, y: Math.floor(y / 24) * 24, count: 1 };
    }
    throw Error('No visible harbour seal and shore viewpoint near the Tallyport pier');
  });
  await expect.poll(() => harbourSealPage(page)).toMatchObject({
    status: 'confirmed', total: 1, cells: [{ space: 'world', ...site }],
  });
  return page.evaluate(() => {
    const events=FieldJournal.knowledge(__bw.S,'creatures','a09').events;
    const sighting=events.find(event=>event.kind==='seen');
    if(!sighting)throw Error('Missing the seal’s dated sighting');
    return [Math.round(sighting.site.x),Math.round(sighting.site.y)];
  });
}

test('combat errors remain readable, correct attacks win, and loot can be banked', async ({ page }, info) => {
  test.setTimeout(120000);
  const errors = observeErrors(page), f = page;
  await fieldPageCharacter(f);
  const press=control=>info.project.use.hasTouch?control.tap():control.click();
  const sheet=f.locator('#sheet'), bagView=f.locator('#view');
  const closeSheet=()=>press(sheet.getByRole('button',{name:'Close',exact:true}));
  const closeView=()=>press(bagView.locator('.pclose'));
  const openBag=()=>press(f.locator('#nav [data-t=bag]'));
  const openTamerKit=()=>press(bagView.locator('[data-a=professionkit][data-k=taming]'));
  const selectHarbourSeal=async()=>{
    await press(bagView.locator('[data-a=professionbook][data-id=creatures]'));
    const seal=sheet.getByRole('button',{name:'Harbour Seal',exact:true});
    const next=sheet.getByRole('button',{name:'Next page',exact:true});
    while(!await seal.isVisible()&&await next.isVisible()&&await next.isEnabled())await press(next);
    await press(seal);
  };
  expect(await harbourSealPage(f)).toMatchObject({ status: 'unrecorded', total: 0, cells: [] });
  await f.evaluate(() => {
    const s=__bw.S;
    const context={actor:s,worldId:__bw.A.world,kitId:'taming',inventory:ProfessionInventory};
    if(!ProfessionInventory.view(s,context.worldId,'taming').tier&&!FieldKits.grant(context,FarmField.tools.crook))
      throw Error('Could not prepare the starter Tamer’s Kit');
    s.sk.swords=100;
    Object.assign(s.progression,{xp:CharacterLevels.table[49].totalXp,unlockedCap:55});
    if(!CharacterLevels.view(s).ok)throw Error('Prepared swordsman has invalid progression');
    // The visual new-player fixture also began with the mage's unequipped starter weapon.
    s.inv.push(__bw.makeItem('common', 1, 'weapon', 'magery', { source: 'starter' }));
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
  if (!await f.evaluate(() => !!__bw.F?.over)) await winFight(f);
  await expect(f.locator('[data-a=floot]')).toBeVisible();
  await f.locator('[data-a=floot]').click(); await coach(f);
  await expect(f.getByRole('button',{name:'Sealed field page',exact:true})).toBeVisible();
  await f.locator('[data-a=lootall]').click();
  expect(await f.evaluate(() => __bw.S.stats.kills)).toBeGreaterThan(0);
  const unread=await f.evaluate(()=>({leaves:FieldJournal.leaves(__bw.S).map(p=>p.read),
    page:FieldJournal.page(__bw.S,'creatures','a09')}));
  expect(unread.leaves).toEqual([false]);
  expect(unread.page.status).toBe('unrecorded');
  await openBag();
  await press(bagView.getByRole('button',{name:'Sealed field page',exact:true}));
  expect(await harbourSealPage(f)).toMatchObject({status:'unrecorded',total:0,cells:[]});
  await expect(sheet).toContainText('Open the matching profession kit');
  await expect(sheet.locator('.field-status')).toHaveCount(0);
  await closeSheet();
  await expect(bagView.locator('[data-a=professionbook]')).toHaveCount(0);
  await closeView();

  const beforeBook=await f.evaluate(()=>{
    const seller=Scene.find(e=>e.kind==='farmbookseller'&&e.r===1);
    if(!seller)throw Error('Missing the Tallyport field bookseller');
    const {map,movementClear}=Scene.debug();
    const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[seller.x+dx,seller.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,seller.x,seller.y));
    if(!at)throw Error('No clear tile beside the field bookseller');
    Scene.hop(...at);
    __bw.HOST.interact(seller);
    return __bw.S.gold;
  });
  const guideOffer=sheet.getByRole('button',{name:/^Field Guide to Creatures, 100 gold$/});
  await expect(guideOffer).toBeVisible();
  await press(guideOffer);
  expect(await f.evaluate(()=>__bw.S.gold)).toBe(beforeBook);
  await press(sheet.getByRole('button',{name:/^Buy for 100 gold$/}));
  await expect.poll(()=>f.evaluate(()=>({gold:__bw.S.gold,
    owned:FieldJournal.owned(__bw.A.worlds[__bw.A.world].farm,'creatures')})))
    .toEqual({gold:beforeBook-100,owned:true});
  await expect(guideOffer).toHaveCount(0);
  await closeSheet();

  await openBag();
  await openTamerKit();
  await press(bagView.getByRole('button',{name:'Harbour Seal · Loose page',exact:true}));
  await press(bagView.getByRole('button',{name:'Add to Book',exact:true}));
  await expect(bagView.getByRole('button',{name:'Harbour Seal · Loose page',exact:true})).toHaveCount(0);
  expect(await f.evaluate(()=>FieldJournal.leaves(__bw.S).map(p=>p.read))).toEqual([true]);
  await selectHarbourSeal();
  await expect(sheet.locator('.field-status')).toHaveText('Reported · awaiting your confirmation');
  await expect(f.getByRole('img',{name:'Harbour Seal illustration'})).toBeVisible();
  const viewMap=sheet.getByRole('button',{name:'View Map',exact:true});
  await press(viewMap);
  await expect(sheet.getByRole('img',{name:'Chart of Brasswake'})).toBeVisible();
  await expect(sheet.locator('[data-a=fieldcluster]')).toHaveCount(0);
  await press(sheet.getByRole('button',{name:'Back',exact:true}));
  await expect(viewMap).toBeFocused();
  await screenshot(page,info,'rare-field-page');
  await f.evaluate(() => {
    __bw.ACT.closesheet();
    __bw.ACT.tab({t:'world'});
    const banker=Scene.find(e=>e.kind==='banker'&&e.r===1);
    const {map,movementClear}=Scene.debug();
    const at=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy])=>[banker.x+dx,banker.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,banker.x,banker.y));
    if(!at)throw Error('No clear tile beside the banker');
    Scene.hop(...at);
    __bw.setCE(banker);
    __bw.ACT.bankopen();
  });
  await coach(f);
  // A rolled dye stays with the loot source until the player takes it.
  const dye=await f.evaluate(()=>{
    const id=__bw.maybeDye(1);
    if (__bw.S.dyes?.[id]) throw Error('Roll granted a vial before pickup');
    return id;
  });
  await expect(f.locator('#sheet')).toContainText('Tallyport bank');
  expect(dye).toBeTruthy();
  const money = await f.evaluate(() => __bw.S.gold + __bw.S.bank.gold);
  expect(money).toBeGreaterThan(0);
  await f.locator('[data-a=bankgold][data-id=deposit]').click();
  await f.locator('[data-a=bdep][data-n=all]').click();
  expect(await f.evaluate(() => __bw.S.bank.gold)).toBe(money);
  await f.locator('[data-a=bankgold][data-id=withdraw]').click();
  await f.locator('[data-a=bwd][data-n=all]').click();
  expect(await f.evaluate(() => __bw.S.gold)).toBe(money);
  await f.locator('[data-a=bankmode][data-id=bag]').click();
  const store = f.locator('[data-a=bstore]').first(), id = await store.getAttribute('data-id');
  await store.click();
  await f.locator('[data-a=bankmode][data-id=bank]').click();
  await f.locator('[data-a=btake][data-id="' + id + '"]').click();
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
  await waitForSavedCharacter(page);
  await expect(page.locator('#hud')).toContainText(persisted.name);
  expect(await page.evaluate(id=>{
    const s=__bw.S;
    return {name:s.name,gold:s.gold,bank:s.bank.gold,xp:s.progression.xp,swords:s.sk.swords,
      items:s.inv.filter(item=>item.id===id).length,fieldPage:FieldJournal.page(s,'creatures','a09')};
  },id)).toEqual(persisted);
  await openBag();
  await expect(bagView.getByRole('button',{name:'Harbour Seal · field page',exact:true})).toHaveCount(0);
  await openTamerKit();
  await selectHarbourSeal();
  await expect(sheet.locator('.field-status')).toHaveText('Reported · awaiting your confirmation');
  await closeSheet();
  await press(bagView.locator('[data-a=professionback]'));
  await closeView();
  const [x,y]=await showHarbourSeal(page);
  expect(await harbourSealPage(page)).toMatchObject({reports:['field-page:1']});
  await openBag();
  await openTamerKit();
  await selectHarbourSeal();
  await expect(sheet.locator('.field-status')).toHaveText('Personally confirmed · 1');
  await press(viewMap);
  const sighting=sheet.locator('[data-a=fieldcluster].seen');
  await expect(sighting).toHaveCount(1);
  await expect(sighting).toHaveAccessibleName('Open 1 personal records at '+x+', '+y);
  await press(sighting);
  await expect(sheet.locator('#field-events')).toContainText(x+', '+y+' · Seen');
  await press(sheet.getByRole('button',{name:'Back',exact:true}));
  await expect(viewMap).toBeFocused();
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
  await f.evaluate(()=>{const pier=Scene.find(e=>e.fid==='f1-pier');Scene.hop(...pier.castAt);});
  await expect(f.getByRole('button',{name:'End of the pier',exact:true})).toHaveCount(0);
  await expect(f.locator('#sheet [data-a=cast]')).toHaveCount(0);
  const rejected=await f.evaluate(()=>{
    const before=JSON.stringify(__bw.S.fishd);
    __bw.ACT.cast({i:'0'});
    return {opened:!!__bw.FI,spent:JSON.stringify(__bw.S.fishd)!==before};
  });
  expect(rejected).toEqual({opened:false,spent:false});
  await expect(f.locator('#enc')).toBeHidden();
  await prepareFishingRod(f);
  await f.evaluate(()=>{
    const context={actor:__bw.S,worldId:__bw.A.world};
    const {view,quote,apply,select}=ProfessionInventory;
    if(!view(context.actor,context.worldId,'fishing').tier&&
      !apply(context,quote(context,{kind:'grant',kitId:'fishing'})).ok)throw Error('Could not prepare the starter Tackle Box');
    if(!select(context,'fishing','pole',{store:'tools',id:'starter-pole'}).ok||
      !select(context,'fishing','lure',{store:'supplies',id:'plain'}).ok)throw Error('Could not equip the starter tackle');
  });
  await coach(f);
  await openPierFishing(f);
  await f.locator('[data-a=cast]').first().click();
  await run(f, await f.evaluate(() => __bw.FI.task.sql));
  await expect(f.locator('#enc')).toContainText('3 casts left here');
  const color = await f.locator('.pk-dock [data-a=fileave]').evaluate(el => getComputedStyle(el).color);
  expect(color).toBe('rgb(245, 226, 184)');
  await screenshot(page, info, 'fishing-result');
  await f.locator('.pk-dock [data-a=fileave]').click(); await expect(f.locator('#enc')).toBeHidden();
  await f.evaluate(() => {
    const s=__bw.S;
    delete s.firstDay;
    s.gd=12;
    s.tut=2;
    s.seen['guide.read.12']=1;
    s.sk.swords=100;
    Object.assign(s.progression,{xp:CharacterLevels.table[49].totalXp,unlockedCap:55});
    if(!CharacterLevels.view(s).ok)throw Error('Prepared swordsman has invalid progression');
    const sword = __bw.makeItem('rare', 1, 'weapon', 'swords');
    __bw.S.inv.push(sword);
    __bw.S.eq.weapon = sword.id;
    const e = Scene.find(e => e.kind === 'stairs' && e.r === 1); Scene.warp(e.x, e.y + 1); __bw.setCE(e); __bw.START.dungeon();
  });
  await f.waitForTimeout(900);
  await expect(f.locator('#say')).toContainText('Beat the cellar rat');
  await speech(f);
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

test('blackjack grades the count query without reading the shoe or changing the wager', async ({page},info) => {
  test.setTimeout(130000);
  const errors=observeErrors(page), f=await game(page);
  await f.evaluate(() => {
    House.seed(() => .2);
    window.__bwFast=true;
    __bw.S.gold=500;
    __bw.save();
    __bw.SH.casino({kind:'casino',r:1,name:'Card room'});
  });
  await f.getByRole('button',{name:'Deal',exact:true}).click();
  await coach(f);
  const bet=f.getByRole('button',{name:'Bet 2',exact:true});
  const count=f.getByRole('button',{name:'Count shown cards',exact:true});
  const read=f.locator('#enc .hs-res tbody td');
  const savedHand=()=>f.evaluate(()=>({gold:__bw.S.gold,round:__bw.S.blackjack}));
  await bet.click();
  await expect(f.locator('#enc .pk-seat').first().locator('.cd.bk')).toHaveCount(1);
  await expect(count).toHaveCount(0);
  await expect(f.locator('#enc #sql')).toHaveCount(0);
  await f.getByRole('button',{name:'Stand',exact:true}).click();
  await expect(f.locator('#enc .pk-seat').first().locator('.cd.bk')).toHaveCount(0);
  await expect(count).toHaveCount(0);
  await expect(f.locator('#enc #sql')).toHaveCount(0);
  const before=await savedHand();
  expect(before.gold).toBe(498);
  await f.getByRole('button',{name:'‹ Leave',exact:true}).click();
  await f.evaluate(()=>__bw.ACT.casinoexercise({id:'blackjack'}));
  await expect(f.locator('#enc')).toContainText('Card counting practice');
  await expect(bet).toHaveCount(0);
  await expect(f.locator('#enc .fi-ask')).toContainText('sample cards');
  await expect(f.locator('#enc .fi-ask')).toBeInViewport();
  await expect(f.getByRole('region',{name:'Tables and columns'})).toContainText('card_notes');
  await f.getByRole('button',{name:'Commands',exact:true}).click();
  await expect(f.locator('#kb [data-ins="SUM("]').first()).toBeVisible();
  await f.getByRole('button',{name:'Tables',exact:true}).click();
  if(info.project.use.hasTouch) await page.setViewportSize({width:390,height:720});
  await screenshot(page,info,'blackjack-counting-form');
  await run(f,'SELECT FROM');
  await expect(f.locator('#enc [role=alert]')).toBeInViewport();
  await expect(f.locator('#enc #sql')).toHaveValue('SELECT FROM');
  await expect(read).toHaveCount(0);
  await run(f,'SELECT * FROM seen');
  await expect(f.locator('#enc [role=alert]')).toContainText(/no such table/i);
  await run(f,'SELECT 2');
  await expect(f.locator('#enc [role=alert]')).toContainText('second sample');
  expect(await savedHand()).toEqual(before);
  await run(f,'SELECT COUNT(CASE WHEN points BETWEEN 2 AND 6 THEN 1 END) - COUNT(CASE WHEN points >= 10 THEN 1 END) AS running_count FROM card_notes');
  await expect(f.locator('#enc .fi-ask')).toContainText('Correct query');
  await expect(read).toHaveText('2');
  expect(await savedHand()).toEqual(before);
  await f.getByRole('button',{name:'‹ Leave',exact:true}).click();
  const beforeReopen=errors.length;
  await page.goto('/index.html?visual_test=1');
  // Replacing the old iframe also cancels its optional town music request.
  const navigationErrors=errors.splice(beforeReopen);
  errors.push(...navigationErrors.filter(error=>!/^http:\/\/localhost:\d+\/art\/mu\/m_tallyport\.mp3: (?:net::ERR_ABORTED|Cancelled)$/.test(error)));
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=playslot]').first().click();
  await expect.poll(()=>page.evaluate(()=>({gold:__bw.S.gold,round:__bw.S.blackjack}))).toEqual(before);
  await page.waitForFunction(()=>document.querySelector('#title').hidden, null, {timeout:45000});
  await page.evaluate(()=>__bw.SH.casino({kind:'casino',r:1,name:'Card room'}));
  await page.getByRole('button',{name:'Deal',exact:true}).click();
  await coach(page);
  await expect(page.getByRole('button',{name:'Bet 2',exact:true})).toBeVisible();
  await expect(page.locator('#enc #sql')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Count shown cards',exact:true})).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('poker grades a commented rehearsal and keeps private cards outside SQL', async ({ page }, info) => {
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
  await expect(f.getByRole('button',{name:'GROUP BY',exact:true})).toBeVisible();
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await screenshot(page, info, 'poker-count-editor');
  const work=await f.evaluate(()=>Poker.readForm(__bw.PK.room.guard,__bw.PK.h.street));
  expect(await f.evaluate(()=>__bw.KB.tables)).toEqual(['rehearsal']);
  await run(f,'/* my read; */ '+work.sql+'; -- done;');
  const read = await f.evaluate(() => __bw.PK.reads[0]);
  expect(read.err).toBeUndefined();
  expect(read.grade).toBe('correct');
  expect(read.tell).toMatch(/voluntary move|matched|passed|rais|open the betting|counted out|remaining stack|extra chips/);
  expect(read.ans).toBeUndefined();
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

async function townContactThroughWorld(f,r,index) {
  const dismiss=f.locator('#say [data-a=saydismiss]');
  if(await dismiss.isVisible())await dismiss.click();
  await f.waitForFunction(()=>!!Scene.debug().world&&!Scene.traveling());
  const name=await f.evaluate(({r,index})=>{
    const {map,world,interactionDistance}=Scene.debug();
    const e=world.ents.find(e=>e.kind==='npc'&&e.i===index&&e.r===r);
    if(!e)throw Error('Missing town contact '+r+'.'+index);
    const tiles=[];
    for(let y=e.y-3;y<=e.y+3;y++)for(let x=e.x-3;x<=e.x+3;x++)tiles.push([x,y]);
    const distance=([x,y])=>Math.hypot(x-e.x,y-e.y);
    tiles.sort((a,b)=>distance(a)-distance(b));
    for(const [x,y] of tiles){
      const i=y*map.w+x;
      if(map.solid[i]||map.occ.has(i)||map.t[i]===4)continue;
      Scene.hop(x,y);
      const at=Scene.pos();
      if(at[0]!==x||at[1]!==y||!Number.isFinite(interactionDistance(e)))continue;
      const reach=interactionDistance(e);
      const other=Scene.ents().some(target=>target!==e&&target.kind!=='dojo'&&interactionDistance(target)<=reach);
      if(!other)return e.name;
    }
    throw Error('No adjacent town quest approach for '+e.name+' at '+e.x+','+e.y);
  },{r,index});
  const button=f.locator('#world-contact');
  await expect(button).toHaveAccessibleName(name);
  await button.click();
}

// The fixture supplies the starting position. NPC replies and SQL use the player interface.
test('optional town work retries, switches route, reloads and pays once',async({page},info)=>{
  test.setTimeout(220000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const {speech,query}=require('./first-day-helper');
  const {screenshot}=require('./flow');
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  let f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  await f.evaluate(()=>{window.__bwFast=true;});
  const contact=index=>townContactThroughWorld(f,1,index);
  const phase=()=>f.evaluate(()=>TownQuests.state(__bw.S,TownQuests.forTown(1)).phase);
  await contact(2);
  await speech(f,'#say [data-a=townquest]');
  await speech(f,'#say [data-a=townaccept]');
  await expect.poll(phase).toBe('accepted');
  await contact(1);
  await speech(f,'#say [data-a=townquest]');
  await speech(f,'#say [data-a=townwork][data-id=brace]');
  await query(f,'SELECT FROM');
  await expect(f.locator('#q-out')).toContainText('That query didn’t run');
  await query(f,'SELECT NULL');
  await expect(f.locator('#enc')).toContainText('Try again');
  await expect(f.locator('#enc')).toContainText('The cleat twists loose');
  await expect.poll(phase).toBe('accepted');
  expect(await f.evaluate(()=>!!__bw.S.ilvaWork?.[1])).toBe(false);
  await f.locator('#enc footer [data-a=qleave]').click();
  await contact(1);
  await speech(f,'#say [data-a=townquest]');
  await speech(f,'#say [data-a=townwork][data-id=line]');
  await f.evaluate(()=>{
    const key='brasswake.acct.v10', prior=localStorage.getItem(key);
    const updated=JSON.parse(prior);
    updated.rev++;
    window.restoreQuestTestSave=()=>localStorage.setItem(key,prior);
    localStorage.setItem(key,JSON.stringify(updated));
  });
  await query(f,'SELECT sample FROM examples ORDER BY sequence');
  await expect(f.locator('#enc')).toBeHidden();
  await expect.poll(phase).toBe('accepted');
  await f.evaluate(()=>{window.restoreQuestTestSave();});
  await contact(1);
  await speech(f,'#say [data-a=townquest]');
  await speech(f,'#say [data-a=townwork][data-id=line]');
  await screenshot(page,info,'tallyport-town-work');
  await f.evaluate(()=>{Math.random=()=>0.01;});
  await query(f,'SELECT sample FROM examples ORDER BY sequence');
  await expect(f.locator('#enc')).toContainText('Work done');
  await expect(f.locator('#enc')).toContainText('The dock sits flat on the water.');
  await expect.poll(phase).toBe('worked');
  expect(await f.evaluate(()=>__bw.S.ilvaWork?.[1])).toBe(1);
  const gold=await f.evaluate(()=>__bw.S.gold);
  await page.goto('/index.html?visual_test=1');
  f=page.mainFrame();
  await f.evaluate(()=>{window.__bwFast=true;});
  await expect(f.locator('#artload')).toBeHidden({timeout:45000});
  await f.locator('[data-a=playslot]').first().click();
  await waitForSavedCharacter(f);
  await contact(2);
  await speech(f,'#say [data-a=townquest]');
  await speech(f,'#say [data-a=townclaim]');
  await expect.poll(phase).toBe('completed');
  expect(await f.evaluate(()=>__bw.S.gold)).toBe(gold+25);
  expect(await f.evaluate(()=>__bw.S.ilvaWork?.[1])).toBe(1);
  await contact(2);
  await expect(f.locator('#say')).toBeVisible();
  await expect(f.locator('#say [data-a=townquest]')).toHaveCount(0);
  expect(await f.evaluate(()=>__bw.S.gold)).toBe(gold+25);
  expect(errors).toEqual([]);
});

test('quest notices reach the named workers in the eight town layouts',async({page},info)=>{
  test.setTimeout(240000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const {speech}=require('./first-day-helper');
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  await f.evaluate(()=>{window.__bwFast=true;});
  for(const {r,giver,worker,title} of require('../../src/town_quests').towns){
    await f.evaluate(r=>{
      const [x,y]=Scene.towns()[r];
      Scene.load([x,y],r);
    },r);
    await townContactThroughWorld(f,r,giver);
    await expect(f.locator('#say [data-a=townquest]')).toContainText(title);
    await speech(f,'#say [data-a=townquest]');
    await speech(f,'#say [data-a=townaccept]');
    await townContactThroughWorld(f,r,worker);
    await speech(f,'#say [data-a=townquest]');
    const actions=f.locator('#say [data-a=townwork]');
    const next=f.locator('#say-next');
    for(let passage=0;passage<12&&await next.isVisible()&&!(await actions.count());passage++)await next.click();
    await expect(actions).toHaveCount(2);
    await f.locator('#say [data-a=saydismiss]').click();
  }
  expect(errors).toEqual([]);
});

for(const source of ['varrick','hesper']){
  test(`Tallyport sponsorship through ${source} can be deferred and accepted once`,async({page},info)=>{
    test.setTimeout(180000);
    if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
    const {speech}=require('./first-day-helper');
    const errors=observeErrors(page);
    await page.goto('/__visual?scene=tallyport');
    await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
    const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
    await f.evaluate(()=>{window.__bwFast=true;});
    await f.evaluate(source=>{
      if(source==='hesper'){
        // A saved first ranked win. The repeated dialogue is the flow under test.
        __bw.S.dj ??= {};
        __bw.S.dj[1]={...__bw.S.dj[1],ranked:true};
        Scene.enterHall(1);
      }else{
        const [x,y]=Scene.spots().boss1;
        Scene.load([x,y+2],1);
      }
    },source);
    if(source==='hesper')await f.waitForFunction(()=>Scene.inHall()===1);
    const offer=async()=>{
      await f.evaluate(source=>{
        const e=Scene.ents().find(e=>e.r===1&&e.kind===(source==='hesper'?'master':'boss'));
        if(!e)throw Error('No first-tier sponsor in the scene');
        Scene.hop(e.x,e.y+1);
        __bw.HOST.interact(e);
      },source);
      if(source==='hesper')await speech(f,'#say [data-a=sponsoroffer]');
      await expect(f.locator('#say')).toBeVisible();
    };
    await offer();
    await speech(f,'#say [data-a=sponsordefer]');
    expect(await f.evaluate(()=>SliceTrials.sponsored(__bw.S))).toBe(false);
    await offer();
    await screenshot(page,info,'tallyport-sponsorship-'+source);
    await speech(f,'#say [data-a=sponsoraccept]');
    expect(await f.evaluate(()=>__bw.A.slots[__bw.A.cur].trialsSponsor)).toBe(source);
    expect(await f.evaluate(()=>Object.keys(__bw.S.boss).length)).toBe(0);
    expect(errors).toEqual([]);
  });
}
