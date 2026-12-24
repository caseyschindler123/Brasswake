const { test, expect } = require('@playwright/test');
const {collectSatchel}=require('./satchel-helper');
const {prepareFishingKit}=require('./first-day-helper');
const { observeErrors, screenshot, waitForWorldRequests } = require('./flow');
const {waitForSavedCharacter}=require('./intro-helper');
const {useActorName}=require('./menu-helpers');
const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
const Farm=require('../../src/farm');
const {
  openRequiredBasic, waitForRequiredBasic, submitCombatQuery,
  visibleDialogue, registeredDialogue, dialogueReply, advanceDialogue
}=require('./dungeon-helper');

const chooseReply = (frame, action, params) =>
  advanceDialogue(frame,dialogueReply(frame,action,params));

async function game(page) {
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  return page.frames().find(frame => frame.url().includes('visual_test=1'));
}
function activeMenu(frame, id) {
  return frame.locator('#registered-menu [data-menu-page="' + id + '"]:visible:not([inert])');
}

async function contactThroughNameplate(frame, info, {kind, region, station}) {
  const target = await frame.evaluate(({kind, region, station}) => {
    const entity = Scene.ents().find(e => e.kind === kind && e.r === region &&
      (e.station ?? null) === station);
    if (!entity) throw new Error('Missing ' + kind + ' contact at ' + station);
    const {map, movementClear} = Scene.debug();
    const at = [[0,1],[1,0],[0,-1],[-1,0]].map(([x,y]) => [entity.x+x, entity.y+y])
      .find(([x,y]) => !map.solid[y*map.w+x] && !map.occ.has(y*map.w+x) &&
        movementClear(x,y,entity.x,entity.y));
    if (!at) throw new Error('No clear tile beside ' + entity.name);
    Scene.hop(...at);
    return {name:entity.name, x:entity.x, y:entity.y};
  }, {kind, region, station});
  // An activity's deferred coaching prompt may resume as its menu closes.
  await coach(frame);
  await useActorName(frame, {kind,...target}, info.project.use.hasTouch);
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
    await submitCombatQuery(frame, sql);
    await frame.waitForTimeout(500);
    await frame.waitForFunction(() => __bw.LB?.victory || (__bw.F && !__bw.F.busy), null, { timeout: 20000 });
  } finally {
    await frame.evaluate(random => { Math.random = random; }, original);
    await original.dispose();
  }
}
async function winFight(frame) {
  for (let i = 0; i < 6; i++) {
    const state=await frame.evaluate(()=>({over:!!__bw.LB?.victory,repeating:__bw.Combat.snapshot().sequence.repeating}));
    if(state.over)return;
    if(state.repeating){
      const attack=frame.locator('#combat-bar [data-id="basic.swords"]');
      if(!await waitForRequiredBasic(frame,attack,{allowVictory:true}))return;
      await coach(frame);
    }else await basicAttack(frame);
    await correctAttack(frame);
    if (await frame.evaluate(() => !!__bw.LB?.victory)) return;
  }
  throw new Error('Fight did not end after six correct queries');
}

test('commented queries survive Format, grading, and sandbox execution', async ({ page }, info) => {
  const errors = observeErrors(page), f = await game(page);
  await f.evaluate(() => __bw.START.contract({ id: 'c103' }));
  if (await f.locator('[data-a=qturn]').isVisible()) await f.locator('[data-a=qturn]').click();
  const sql = await f.evaluate(() => __bw.Q.task.sql);
  await f.locator('#sql').fill('/* my query; keep this note */\n' + sql + '; -- finished;');
  await f.locator('#enc').getByRole('button',{name:'Format',exact:true}).click();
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
  const ledger = activeMenu(f, 'ledger.progress');
  await ledger.getByRole('button',{name:'Sandbox',exact:true}).click();
  const sandbox = ledger.getByRole('textbox',{name:'SQL query',exact:true});
  await expect(sandbox).toBeVisible();
  await sandbox.fill('/* practice; */ SELECT 42 AS answer; -- done;');
  await ledger.locator('[data-registered-activity="sandbox"]').getByRole('button',{name:'Run',exact:true}).click();
  await expect(ledger.getByRole('region',{name:'Query results'}).locator('td').first()).toHaveText('42');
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
  await activeMenu(page,'start.world').getByRole('button',{name:/^Visual Tester/}).click();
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
  const bagView=activeMenu(f,'bag.items'), kit=activeMenu(f,'bag.kit');
  const guide=activeMenu(f,'bag.guides'), sealEntry=activeMenu(f,'bag.guide.entry');
  const guideMap=activeMenu(f,'bag.guide.map');
  const sealStatus=sealEntry.locator('.menu-ui-details');
  const viewMap=sealEntry.getByRole('button',{name:'View map',exact:true});
  const closeGuide=async()=>{
    await press(sealEntry.getByRole('button',{name:'Back',exact:true}));
    await press(guide.getByRole('button',{name:'Back',exact:true}));
  };
  const closeView=()=>press(f.locator('#registered-menu [data-menu-page]:visible:not([inert])')
    .getByRole('button',{name:'Close',exact:true}));
  const openBag=()=>press(f.locator('#nav [data-t=bag]'));
  const openTamerKit=()=>press(bagView.locator('button[data-menu-action="bag.openKit"][data-menu-target="taming"]').first());
  const selectHarbourSeal=async()=>{
    await press(kit.getByRole('button',{name:'Field Guide to Creatures',exact:true}));
    await guide.getByRole('searchbox',{name:'Find a species'}).fill('Harbour Seal');
    const seal=guide.locator('button[data-menu-action="guide.open"][data-menu-target="a09"]');
    await expect(seal).toHaveAccessibleName(/^Harbour Seal\b/);
    await press(seal);
    await expect(sealEntry.getByRole('heading',{name:'Harbour Seal',exact:true})).toBeVisible();
  };
  expect(await harbourSealPage(f)).toMatchObject({ status: 'unrecorded', total: 0, cells: [] });
  const creatureName = await f.evaluate(() => {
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
    return e.name;
  });
  await basicAttack(f);
  for (const id of ['hp', 'mana', 'stamina']) await expect(f.locator(`#hud [data-resource=${id}] [role=meter]`)).toBeHidden();
  const failedQuery = 'SELECT missing FROM vendors';
  await submitCombatQuery(f, failedQuery);
  const combat = activeMenu(f,'combat');
  const repair = combat.getByRole('region',{name:'Query feedback',exact:true});
  const alert = repair.getByRole('alert');
  await expect(alert).toContainText('One free fix');
  await expect(alert).toHaveCSS('color','rgb(52, 35, 21)'); // Registered menu ink.
  const repairNote = repair.getByText('Edit and try again. Another query that cannot run uses your turn.', {exact:true});
  await expect(repairNote).toHaveCSS('color','rgb(98, 81, 61)');
  await expect(repair.locator('.query-yours pre')).toBeVisible();
  await expect(repair.locator('.query-yours pre')).toHaveText(failedQuery);
  expect(await f.evaluate(() => __bw.F.round)).toBe(0);
  const prompt = combat.locator('.combat-query-instructions > p');
  await expect(prompt).not.toBeEmpty();
  await expect(prompt).toBeInViewport();
  await expect(combat.getByRole('button', {name: 'Close', exact: true})).toBeInViewport({ratio: 1});
  const layout = await combat.evaluate(el => {
    const strip = el.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(el.querySelector('.combat-query-instructions > p'));
    const ask = text.getBoundingClientRect();
    const close = el.querySelector('[data-menu-action="close"]').getBoundingClientRect();
    return { width: strip.width, viewport: document.documentElement.clientWidth,
      promptWidth: ask.width, promptHeight: ask.height, closeWidth: close.width, closeHeight: close.height,
      overlap: ask.right > close.left && ask.left < close.right && ask.bottom > close.top && ask.top < close.bottom };
  });
  expect(layout.width).toBeGreaterThanOrEqual(layout.viewport * .9);
  expect(Math.min(layout.promptWidth, layout.promptHeight, layout.closeWidth, layout.closeHeight)).toBeGreaterThan(0);
  expect(layout.overlap).toBe(false);
  const runBox = await combat.locator('[data-menu-action="combat.submit"]').boundingBox();
  expect(runBox.y + runBox.height).toBeLessThanOrEqual(page.viewportSize().height);
  await screenshot(page, info, 'combat-error-layout');
  await correctAttack(f);
  if (!await f.evaluate(() => !!__bw.LB?.victory)) await winFight(f);
  const loot = activeMenu(f,'loot');
  await coach(f);
  const corpse = f.getByRole('button',{name:creatureName+', dead',exact:true});
  await expect(loot.or(corpse).first()).toBeVisible();
  if(!await loot.isVisible())await press(corpse);
  await expect(loot).toBeVisible();
  await expect(f.locator('#fight')).toBeHidden();
  await expect(loot.getByRole('button',{name:/^Sealed field page(?: · Weight .+)?$/})).toBeVisible();
  await collectSatchel(loot);
  await expect(loot).toBeHidden();
  await expect(f.locator('#toast').getByText('This menu is no longer available.',{exact:true})).toHaveCount(0);
  expect(await f.evaluate(() => __bw.S.stats.kills)).toBeGreaterThan(0);
  const unread=await f.evaluate(()=>({leaves:FieldJournal.leaves(__bw.S).map(p=>p.read),
    page:FieldJournal.page(__bw.S,'creatures','a09')}));
  expect(unread.leaves).toEqual([false]);
  expect(unread.page.status).toBe('unrecorded');
  await openBag();
  await press(bagView.getByRole('button',{name:/^Sealed field page(?: · Weight .+)?$/}));
  expect(await harbourSealPage(f)).toMatchObject({status:'unrecorded',total:0,cells:[]});
  const item = activeMenu(f,'bag.item');
  await expect(item.getByRole('heading',{name:'Sealed field page',exact:true})).toBeVisible();
  await expect(item).toContainText('Open the matching profession kit');
  await expect(item.locator('.field-status')).toHaveCount(0);
  await press(item.getByRole('button',{name:'Back',exact:true}));
  await expect(bagView.getByRole('button',{name:'Field Guide to Creatures',exact:true})).toHaveCount(0);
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
  const shop=activeMenu(f,'field.shop'), offer=activeMenu(f,'shop.offer');
  const guideOffer=shop.getByRole('button',{name:/^Field Guide to Creatures(?:$|[ ·,])/});
  await expect(guideOffer).toBeVisible();
  await press(guideOffer);
  await expect(offer.getByRole('heading',{name:'Field Guide to Creatures',exact:true})).toBeVisible();
  const quote=offer.locator('.menu-ui-dock-amount');
  await expect(quote).toBeVisible();
  await expect(quote).toHaveAttribute('aria-label','−100 gold');
  expect(await f.evaluate(()=>__bw.S.gold)).toBe(beforeBook);
  await press(offer.getByRole('button',{name:'Buy',exact:true}));
  await expect.poll(()=>f.evaluate(()=>({gold:__bw.S.gold,
    owned:FieldJournal.owned(__bw.A.worlds[__bw.A.world].farm,'creatures')})))
    .toEqual({gold:beforeBook-100,owned:true});
  await expect(offer.getByRole('status')).toContainText('Bought Field Guide to Creatures for 100 gold.');
  await press(offer.getByRole('button',{name:'Back',exact:true}));
  await expect(shop).toBeVisible();
  await expect(guideOffer).toHaveCount(0);
  await closeView();

  await openBag();
  await openTamerKit();
  const pageRow=kit.getByRole('region',{name:'Loose pages'}).getByRole('button',{name:'Harbour Seal',exact:true});
  await press(pageRow);
  await press(item.getByRole('button',{name:'Add to Book',exact:true}));
  await expect.poll(()=>f.evaluate(()=>FieldJournal.leaves(__bw.S).map(p=>p.read))).toEqual([true]);
  await press(item.getByRole('button',{name:'Back',exact:true}));
  await expect(kit).toBeVisible();
  await expect(pageRow).toHaveCount(0);
  await selectHarbourSeal();
  await expect(sealStatus).toContainText(/^Reported\b/);
  expect(await harbourSealPage(page)).toMatchObject({status:'reported',total:0});
  await expect(sealEntry.getByRole('img',{name:'Harbour Seal illustration'})).toBeVisible();
  await press(viewMap);
  await expect(guideMap.getByRole('img',{name:'Chart of Brasswake'})).toBeVisible();
  await expect(guideMap.getByRole('button',{name:/^Open \d+ personal records at /})).toHaveCount(0);
  await press(guideMap.getByRole('button',{name:'Back',exact:true}));
  await expect(viewMap).toBeFocused();
  await screenshot(page,info,'rare-field-page');
  await closeView();
  await contactThroughNameplate(f, info, {kind:'banker', region:1, station:null});
  const bank = activeMenu(f, 'services.bank');
  const openBank = f.getByRole('button',{name:'Open the bank',exact:true});
  await expect(bank.or(openBank)).toBeVisible();
  if (await openBank.isVisible()) await press(openBank);
  await coach(f);
  // A rolled dye stays with the loot source until the player takes it.
  const dye=await f.evaluate(()=>{
    const id=__bw.maybeDye(1);
    if (__bw.S.dyes?.[id]) throw Error('Roll granted a vial before pickup');
    return id;
  });
  await expect(bank.getByRole('heading',{name:'Bank',exact:true})).toBeVisible();
  expect(await f.evaluate(()=>Scene.region())).toBe(1);
  expect(dye).toBeTruthy();
  const money = await f.evaluate(() => __bw.S.gold + __bw.S.bank.gold);
  expect(money).toBeGreaterThan(0);
  const bankAction = name => bank.getByRole('button',{name,exact:true});
  const tab = side => bank.locator('[data-menu-action="section"][data-menu-target=' + JSON.stringify(side) + ']');
  const bankSlot = key => bank.locator('button[data-menu-action="bank-select"][data-menu-target=' + JSON.stringify(key) + ']');
  const transferAll = async (side, verb) => {
    await press(tab(side));
    await press(bankSlot('gold'));
    await press(bankAction('All'));
    await press(bankAction(verb));
  };
  await transferAll('bag', 'Deposit');
  await expect.poll(() => f.evaluate(() => __bw.S.bank.gold)).toBe(money);
  await transferAll('bank', 'Withdraw');
  await expect.poll(() => f.evaluate(() => __bw.S.gold)).toBe(money);
  await press(tab('bag'));
  const store = bank.locator('button[data-menu-action="bank-select"][data-menu-target^="gear:"]:enabled:not([aria-disabled="true"])').first();
  const key = await store.getAttribute('data-menu-target');
  expect(key).toBeTruthy();
  const id = key.slice('gear:'.length);
  await press(store);
  await press(bankAction('Deposit'));
  await expect.poll(() => f.evaluate(id => __bw.S.bank.items.filter(it => it.id === id).length, id)).toBe(1);
  await press(tab('bank'));
  await press(bankSlot(key));
  await press(bankAction('Withdraw'));
  await expect.poll(() => f.evaluate(id => __bw.S.inv.filter(it => it.id === id).length, id)).toBe(1);
  const persisted=await f.evaluate(id=>{
    if(!__bw.save())throw Error('Could not save the loot and bank checkpoint');
    const s=__bw.S;
    return {name:s.name,gold:s.gold,bank:s.bank.gold,xp:s.progression.xp,swords:s.sk.swords,
      items:s.inv.filter(item=>item.id===id).length,fieldPage:FieldJournal.page(s,'creatures','a09')};
  },id);
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  const slot=activeMenu(page,'start.world').locator('button[data-menu-action="session.play"]').first();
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
  await expect(sealStatus).toContainText(/^Reported\b/);
  expect(await harbourSealPage(page)).toMatchObject({status:'reported',total:0});
  await closeGuide();
  await press(kit.getByRole('button',{name:'Back',exact:true}));
  await closeView();
  const [x,y]=await showHarbourSeal(page);
  expect(await harbourSealPage(page)).toMatchObject({reports:['field-page:1']});
  await openBag();
  await openTamerKit();
  await selectHarbourSeal();
  await expect(sealStatus).toContainText(/^Discovered\b/);
  expect(await harbourSealPage(page)).toMatchObject({status:'confirmed',total:1});
  await press(viewMap);
  const sighting=guideMap.locator('.field-pin.seen');
  await expect(sighting).toHaveCount(1);
  await expect(sighting).toHaveAccessibleName('Open 1 personal records at '+x+', '+y);
  await press(sighting);
  await expect(guideMap.getByRole('button',{name:/^Set waypoint/})).toContainText(x+', '+y+' · Seen');
  await press(guideMap.getByRole('button',{name:'Back',exact:true}));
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
    const fee = __bw.insFee(armor);
    if (!__bw.dropBody()) throw Error('Could not transfer belongings to the body');
    __bw.surfaceBodies();
    __bw.HOST.interact(Scene.find(e => e.mine));
    return { sword: sword.id, armor: armor.id, ring: ring.id, fee };
  });
  expect(await f.evaluate(() => __bw.S.eq.weapon)).toBeUndefined();
  expect(await f.evaluate(() => __bw.S.eq.armor)).toBe(setup.armor);
  expect(await f.evaluate(() => __bw.S.eq.ring)).toBe(setup.ring);
  expect(await f.evaluate(() => __bw.S.bank.gold)).toBe(500 - setup.fee);
  const remains = activeMenu(f,'loot');
  await expect(remains).toBeVisible();
  await coach(f); await screenshot(page, info, 'recoverable-body');
  await remains.getByRole('button',{name:'Take all',exact:true}).click();
  expect(await f.evaluate(() => __bw.S.eq.weapon)).toBe(setup.sword);
  expect(await f.evaluate(() => __bw.S.gold)).toBe(77);
  expect(await f.evaluate(() => __bw.S.inv.length)).toBe(3);
  expect(await f.evaluate(() => !!__bw.S.remains)).toBe(false);
  expect(errors).toEqual([]);
});

test('fishing, dungeon keys and chest, and dojo practice remain playable', async ({ page }, info) => {
  test.setTimeout(150000);
  const errors = observeErrors(page), f = await game(page);
  const water = activeMenu(f,'fishing.water');
  const casts = activeMenu(f,'fishing.practice');
  const practiceCast = casts.getByRole('button',{name:'The near bank · Practice the fishing query.',exact:true});
  const fishing = activeMenu(f,'fishing.practice.query');
  const inspectPier = async equipped => {
    const spot = await f.evaluate(() => {
      const pier = Scene.find(e=>e.fid==='f1-pier');
      if (!pier?.castAt) throw Error('The guided pier has no casting stance');
      Scene.hop(...pier.castAt);
      return {x:pier.x,y:pier.y};
    });
    await f.waitForFunction(() => Scene.debug().viewSettled);
    if (equipped) {
      await expect.poll(() => f.evaluate(({x,y}) => !!Scene.fishingInspectableAt(x,y),spot)).toBe(true);
    }
    const stage = await f.locator('#stage').boundingBox();
    const [x,y] = await f.evaluate(({x,y}) => Scene.projectWater(x+.5,y+.5),spot);
    await page.mouse.move(stage.x+x,stage.y+y);
    await page.mouse.down();
    try {
      if (equipped) await expect(water).toBeVisible();
      else await f.waitForTimeout(550);
    } finally {
      await page.mouse.up();
    }
  };
  const before = await f.evaluate(() => JSON.stringify(__bw.S.fishd));
  await inspectPier(false);
  await expect(f.getByRole('button',{name:'End of the pier',exact:true})).toHaveCount(0);
  await expect(water).toBeHidden();
  await expect(practiceCast).toHaveCount(0);
  expect(await f.evaluate(before => ({
    opened:!!__bw.FI,spent:JSON.stringify(__bw.S.fishd)!==before
  }),before)).toEqual({opened:false,spent:false});
  await expect(fishing).toBeHidden();
  await prepareFishingKit(f,{equip:true});
  await coach(f);
  await inspectPier(true);
  await water.getByRole('button',{name:'SQL practice and salvage',exact:true}).click();
  // Seasonal practice refills with active play, independent of midnight.
  await expect(casts).toContainText('4 of 4 casts left here.');
  await expect(casts).not.toContainText('return tomorrow');
  await practiceCast.click();
  await fishing.getByRole('textbox',{name:'SQL query'}).fill(await f.evaluate(() => __bw.FI.task.sql));
  await fishing.getByRole('button',{name:'Run',exact:true}).click();
  await expect(fishing).toContainText('3 casts left here');
  const leave = fishing.getByRole('button',{name:'Leave the water',exact:true});
  const color = await leave.evaluate(el => getComputedStyle(el).color);
  expect(color).toBe('rgb(255, 240, 206)'); // Registered secondary action ink.
  await screenshot(page, info, 'fishing-result');
  await leave.click();
  await expect(fishing).toBeHidden();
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
  await expect(visibleDialogue(f)).toContainText('Beat the cellar rat');
  await advanceDialogue(f);
  const chest = activeMenu(f,'dungeon.reward');
  const rewardState = () => f.evaluate(() => ({
    gold:__bw.S.gold, clears:__bw.S.stats.dungeons, done:__bw.DG.done, left:__bw.DG.left
  }));
  const lockedState = await rewardState();
  await f.evaluate(() => { __bw.HOST.interact(Scene.find(e => e.kind === 'chest')); });
  await expect(chest.getByRole('heading',{name:'Starter chest',exact:true})).toBeVisible();
  await expect(chest).toContainText('The entrance guardian holds this chest’s key.');
  expect(await rewardState()).toEqual({...lockedState,done:false,left:1});
  await chest.getByRole('button',{name:'Close',exact:true}).click();
  await expect(chest).toBeHidden();
  await f.evaluate(() => {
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
  await coach(f);
  const ratLoot = activeMenu(f,'loot');
  if(await ratLoot.isVisible())await ratLoot.getByRole('button',{name:'Close',exact:true}).click();
  await expect(ratLoot).toBeHidden();
  expect(await f.evaluate(() => __bw.DP.current().claimed.tutorialKey)).toBe(true);
  const beforeReward = await rewardState();
  await f.evaluate(() => { __bw.HOST.interact(Scene.find(e => e.kind === 'chest')); });
  await expect(chest.getByRole('heading',{name:'Starter chest',exact:true})).toBeVisible();
  await expect(chest).toContainText('Collected for today.');
  expect(await rewardState()).toEqual({
    gold:beforeReward.gold + 50, clears:1, done:true, left:0
  });
  await screenshot(page, info, 'earned-vault-chest');
  await chest.getByRole('button',{name:'Close',exact:true}).click();
  await expect(chest).toBeHidden();
  // The starter vault fixture opens the exit route. The registered action must
  // actually return to the surface before the dojo fixture runs.
  await f.evaluate(() => __bw.ACT.exitdungeon());
  const exit = activeMenu(f,'dungeon.exit');
  await expect(exit.getByRole('heading',{name:'Leave dungeon',exact:true})).toBeVisible();
  await exit.getByRole('button',{name:'Leave dungeon',exact:true}).click();
  await expect.poll(() => f.evaluate(() => !__bw.DG && !Scene.inDungeonMap())).toBe(true);
  const farewell=activeMenu(f,'dialogue.story').filter({
    has:f.getByRole('heading',{name:'Tamsin',exact:true}),
    hasText:'I’ll walk you to the road out of town.'
  });
  const finishFarewell=farewell.getByRole('button',{name:'Finish conversation',exact:true});
  await expect(finishFarewell).toBeVisible();
  if(info.project.use.hasTouch)await finishFarewell.tap();
  else await finishFarewell.click();
  await expect(visibleDialogue(f)).toBeHidden();
  await expect.poll(() => f.evaluate(() => __bw.S.seen['guide.read.'+__bw.S.gd])).toBe(1);
  await f.evaluate(() => { __bw.ACT.gskip(); Scene.enterHall(1); });
  await f.waitForTimeout(700);
  await f.waitForFunction(() => Scene.inHall()===1);
  const dummyName = await f.evaluate(() => {
    const target = Scene.find(e => e.kind === 'dummy' && e.i === 0);
    if (!target) throw Error('Missing first dojo dummy');
    const {map,movementClear} = Scene.debug();
    const at = [[1,0],[0,1],[-1,0],[0,-1]].map(([x,y]) => [target.x+x,target.y+y])
      .find(([x,y]) => !map.solid[y*map.w+x] && !map.occ.has(y*map.w+x) &&
        movementClear(x,y,target.x,target.y));
    if (!at) throw Error('No clear tile beside the first dojo dummy');
    Scene.hop(...at);
    return target.name;
  });
  if(await visibleDialogue(f).isVisible()){
    await advanceDialogue(f);
    await expect(visibleDialogue(f)).toBeHidden();
  }
  await coach(f);
  const dummy = f.locator('#world-contact');
  await expect(dummy).toHaveAccessibleName(dummyName);
  await dummy.press('Enter');
  const practice = activeMenu(f,'dojo.practice');
  await expect(practice.getByRole('textbox',{name:'SQL query'})).toBeVisible();
  await practice.getByRole('textbox',{name:'SQL query'}).fill(await f.evaluate(() => __bw.DU.task.sql));
  await practice.getByRole('button',{name:'Strike',exact:true}).click();
  await expect(practice).toContainText('Clean hit. 1 so far.');
  await screenshot(page, info, 'dojo-practice');
  await practice.getByRole('button',{name:'Done',exact:true}).click();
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
  const errors=observeErrors(page), waitForRequests=waitForWorldRequests(page);
  const f=await game(page);
  await f.evaluate(() => {
    House.seed(() => .2);
    window.__bwFast=true;
    __bw.S.gold=500;
    __bw.save();
  });
  const visitDealer = frame => contactThroughNameplate(frame, info, {kind:'casino', region:1, station:'blackjack'});
  await visitDealer(f);
  await coach(f);
  const table = activeMenu(f,'games.blackjack');
  const counting = activeMenu(f,'games.blackjack.count');
  const bet = table.getByRole('button',{name:'Bet 2 gold',exact:true});
  const dealerCards = table.locator('.activity-blackjack-table').getByRole('region', { name: 'Dealer' }).locator('.cd');
  const privateReadControls = table.getByRole('button',{name:/count shown cards|run query/i});
  const savedHand=()=>f.evaluate(()=>({gold:__bw.S.gold,round:__bw.S.blackjack}));
  const expectPrivateTable = async () => {
    await expect(table).toBeVisible();
    await expect(privateReadControls).toHaveCount(0);
    await expect(table.locator('textarea, [contenteditable], #sql')).toHaveCount(0);
  };
  await bet.click();
  await expect(dealerCards).toHaveCount(2);
  await expect(dealerCards.first()).toHaveText(/^(?:[2-9JQKA]|10)[♠♥♦♣]$/);
  await expect(dealerCards.last()).toHaveAttribute('aria-label', 'Facedown card');
  await expect(dealerCards.last()).toHaveText('');
  await expectPrivateTable();
  await expect(table.getByRole('button',{name:'Card counting practice',exact:true})).toHaveCount(0);
  const liveHand = await savedHand();
  await table.getByRole('button',{name:'Close',exact:true}).click();
  const guard = f.getByRole('alertdialog',{name:/active hand will be saved/i});
  await expect(guard).toBeVisible();
  await guard.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(table.getByRole('button',{name:'Stand',exact:true})).toBeVisible();
  expect(await savedHand()).toEqual(liveHand);
  await table.getByRole('button',{name:'Stand',exact:true}).click();
  await expect(table.locator('.activity-blackjack-table .cd.bk')).toHaveCount(0);
  await expect(dealerCards.nth(0)).toHaveText(/^(?:[2-9JQKA]|10)[♠♥♦♣]$/);
  await expect(dealerCards.nth(1)).toHaveText(/^(?:[2-9JQKA]|10)[♠♥♦♣]$/);
  await expectPrivateTable();
  const before=await savedHand();
  expect(before.gold).toBe(498);
  await table.getByRole('button',{name:'Card counting practice',exact:true}).click();
  await expect(counting.getByRole('heading',{name:'Card counting practice',exact:true})).toBeVisible();
  await expect(counting.getByRole('button',{name:/^Bet /})).toHaveCount(0);
  const instructions = counting.locator('.combat-query-instructions > p').filter({hasText:'Use every row from card_notes.'});
  await expect(instructions).toBeVisible();
  await expect(instructions).toBeInViewport();
  const editor = counting.getByRole('textbox',{name:'SQL query'});
  const read = counting.locator('.menu-ui-workspace [aria-live="polite"] tbody td');
  const submit = async sql => {
    await editor.fill(sql);
    await counting.getByRole('button',{name:'Run query',exact:true}).click();
  };
  await expect(counting.getByRole('region',{name:'SQL commands',exact:true})).toBeVisible();
  await counting.getByRole('button',{name:'Tables',exact:true}).click();
  await expect(counting.getByRole('region',{name:'Tables and columns'})).toContainText('card_notes');
  await counting.getByRole('button',{name:'Commands',exact:true}).click();
  await expect(counting.getByRole('region',{name:'SQL commands'}).getByRole('button',{name:'SUM(',exact:true})).toBeVisible();
  await counting.getByRole('button',{name:'Tables',exact:true}).click();
  if(info.project.use.hasTouch) await page.setViewportSize({width:390,height:720});
  await screenshot(page,info,'blackjack-counting-form');
  await submit('SELECT FROM');
  await expect(counting.getByRole('alert')).toBeInViewport();
  await expect(editor).toHaveValue('SELECT FROM');
  await expect(read).toHaveCount(0);
  await submit('SELECT * FROM seen');
  await expect(counting.getByRole('alert')).toContainText(/no such table/i);
  await submit('SELECT 2');
  await expect(counting.getByRole('alert')).toContainText('second sample');
  expect(await savedHand()).toEqual(before);
  await submit('SELECT COUNT(CASE WHEN points BETWEEN 2 AND 6 THEN 1 END) - COUNT(CASE WHEN points >= 10 THEN 1 END) AS running_count FROM card_notes');
  await expect(counting.getByText('Correct query',{exact:true})).toBeVisible();
  await expect(read).toHaveText('2');
  expect(await savedHand()).toEqual(before);
  await counting.getByRole('button',{name:'Close',exact:true}).click();
  // Stop periodic harbour sounds before draining requests for the reload.
  await f.evaluate(()=>Scene.pause());
  await waitForRequests();
  const beforeReopen=errors.length;
  await page.goto('/index.html?visual_test=1');
  // Replacing the old iframe also cancels its optional town music request.
  const navigationErrors=errors.splice(beforeReopen);
  errors.push(...navigationErrors.filter(error=>!/^http:\/\/localhost:\d+\/art\/mu\/m_tallyport\.mp3: (?:net::ERR_ABORTED|Cancelled)$/.test(error)));
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await activeMenu(page,'start.world').locator('button[data-menu-action="session.play"]').first().click();
  await expect.poll(()=>page.evaluate(()=>({gold:__bw.S.gold,round:__bw.S.blackjack}))).toEqual(before);
  await page.waitForFunction(()=>document.querySelector('#title').hidden &&
    Scene.debug().viewSettled && Scene.ents().some(e=>e.kind==='casino' && e.r===1 && e.station==='blackjack'),
    null, {timeout:45000});
  await visitDealer(page);
  await coach(page);
  const reopened = activeMenu(page,'games.blackjack');
  await expect(reopened.getByRole('button',{name:'Bet 2 gold',exact:true})).toBeVisible();
  await expect(reopened.locator('textarea, [contenteditable], #sql')).toHaveCount(0);
  await expect(reopened.getByRole('button',{name:/count shown cards|run query/i})).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('poker grades a commented rehearsal and keeps private cards outside SQL', async ({ page }, info) => {
  const errors = observeErrors(page), f = await game(page);
  await f.evaluate(() => {
    // Seat the player first before the flop, with the same cards across browser profiles.
    let seed = 17;
    Poker.seed(() => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296));
    __bw.S.gold = 500;
  });
  await contactThroughNameplate(f, info, {kind:'casino', region:1, station:'poker'});
  const directory = activeMenu(f,'games.directory');
  await directory.locator('[data-menu-action="games.directoryPoker"]').click();
  const rules = activeMenu(f,'games.poker.rules');
  await expect(rules.getByRole('heading',{name:"Brasswake Hold'em",exact:true})).toBeVisible();
  const buyIn = rules.getByRole('button',{name:'100 gold · 50 BB',exact:true});
  const restoreRandom = await f.evaluateHandle(() => {
    const random = Math.random;
    Math.random = () => .4;
    return () => { Math.random = random; };
  });
  try {
    await buyIn.click();
  } finally {
    await restoreRandom.evaluate(restore => restore());
    await restoreRandom.dispose();
  }
  await coach(f);
  const poker = activeMenu(f,'games.poker');
  const history = activeMenu(f,'games.poker.history');
  const pokerAction = id => poker.locator('[data-menu-action="games.' + id + '"]');
  const raise = () => poker.getByRole('button',{name:/^Raise to \d+$/});
  const readTable = pokerAction('pokerRead');
  const openHistory = () => pokerAction('pokerHistory').click();
  const backToTable = () => history.getByRole('button',{name:'Back',exact:true}).click();
  await expect(poker.locator('.tally-seat')).toHaveCount(6);
  await expect(poker.locator('.seat-0 .tally-hole .cd:not(.bk)')).toHaveCount(2);
  await expect(poker.locator('.tally-seat:not(.seat-0) .cd.bk')).toHaveCount(10);
  await expect(poker.locator('.tally-wager')).toHaveCount(2);
  await expect(poker.locator('.tally-community .cd.no')).toHaveCount(5);
  await expect(poker.locator('.tally-felt')).toHaveAttribute('src', 'art/bg/S01.jpg');
  await expect(poker.locator('.tally-pot')).toHaveAccessibleName('Pot 3 gold');
  await expect(poker.locator('.tally-pot')).toHaveText('Pot 3');
  await expect(poker.getByRole('button',{name:'Fold',exact:true})).toBeVisible();
  await expect(poker.getByRole('button',{name:'Call 2',exact:true})).toBeVisible();
  await expect(poker.getByRole('heading',{name:"Brasswake Hold'em",exact:true})).toBeVisible();
  await poker.getByRole('button',{name:'3 BB',exact:true}).click();
  await expect(raise()).toHaveText('Raise to 6');
  const slider=poker.getByRole('slider',{name:'Total wager',exact:true});
  await slider.focus();await slider.press('ArrowRight');
  await expect(raise()).toHaveText('Raise to 7');
  await expect(poker.locator('.tally-pot')).toHaveAccessibleName('Pot 3 gold');
  await expect(poker.locator('.tally-pot')).toHaveText('Pot 3');
  const before = await f.evaluate(() => __bw.PK.size);
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  await expect(raise()).toHaveText('Raise to ' + (before + 2));
  const decrease = poker.getByRole('button', {name:'Decrease wager', exact:true});
  const increase = poker.getByRole('button', {name:'Increase wager', exact:true});
  const wagerState = () => f.evaluate(() => ({stack: __bw.PK.h.stack[0], pot: __bw.PK.h.pot}));
  const stakeBefore = await wagerState();
  const pressStep = button => info.project.use.hasTouch ? button.tap() : button.click();
  await pressStep(increase);
  await expect(raise()).toHaveText('Raise to ' + (before + 4));
  await pressStep(decrease);
  await expect(raise()).toHaveText('Raise to ' + (before + 2));
  await slider.press('End');
  await expect(increase).toBeDisabled();
  await slider.press('Home');
  await expect(decrease).toBeDisabled();
  await poker.getByRole('button',{name:'3 BB',exact:true}).click();
  await expect(raise()).toHaveText('Raise to 6');
  await pressStep(increase);
  await slider.press('ArrowRight');
  await expect(raise()).toHaveText('Raise to ' + (before + 2));
  expect(await wagerState()).toEqual(stakeBefore);
  for (const size of info.project.use.hasTouch ? [{width:390,height:720},{width:700,height:265},{width:740,height:320},{width:844,height:390}] : [page.viewportSize()]) {
    await page.setViewportSize(size);
    // The embedded game can receive WebKit resize and orientation events on different frames.
    await expect.poll(()=>f.locator('#app').evaluate(el=>{
      const {width,height}=el.getBoundingClientRect();
      return {width,height};
    })).toEqual(size);
    for (const control of [decrease, increase]) {
      const box = await control.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    const clipped = () => poker.locator('.tally-seat.seat-0, .tally-board, [data-menu-action="games.pokerAct"], [data-menu-action="games.pokerRead"]').evaluateAll(elements =>
      elements.filter(el => {
        const box = el.getBoundingClientRect(), hit = document.elementFromPoint(box.x + box.width/2, box.y + box.height/2);
        return box.top < 0 || box.left < 0 || box.right > innerWidth || box.bottom > innerHeight || !el.contains(hit);
      }).map(el => el.textContent));
    await expect.poll(clipped).toEqual([]);
    if (size.width===390) {
      const suspendedStep = await increase.elementHandle();
      await pokerAction('pokerHistory').tap();
      await expect(history.getByRole('heading',{name:'Hand history',exact:true})).toBeVisible();
      await suspendedStep.evaluate(button => button.click());
      expect(await f.evaluate(() => __bw.PK.size)).toBe(before + 2);
      await history.getByRole('button',{name:'Back',exact:true}).tap();
      await expect(raise()).toHaveText('Raise to ' + (before + 2));
    }
    await screenshot(page, info, size.width===390 ? 'poker-portrait' : 'poker-table-' + size.width);
  }
  await readTable.click();
  await expect(poker.getByRole('region',{name:'SQL commands',exact:true})).toBeVisible();
  await poker.getByRole('button',{name:'Tables',exact:true}).click();
  await expect(poker.getByRole('region',{name:'Tables and columns'}).locator('summary')).toHaveText([/^rehearsal\b/]);
  await poker.getByRole('button',{name:'Commands',exact:true}).click();
  await expect(poker.getByRole('button',{name:'GROUP BY',exact:true})).toBeVisible();
  if(info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await screenshot(page, info, 'poker-count-editor');
  const work=await f.evaluate(()=>Poker.readForm(__bw.PK.room.guard,__bw.PK.h.street));
  await poker.getByRole('textbox',{name:'SQL query'}).fill('/* my read; */ '+work.sql+'; -- done;');
  await pokerAction('pokerRun').click();
  const read = await f.evaluate(() => __bw.PK.reads[0]);
  expect(read.err).toBeUndefined();
  expect(read.grade).toBe('correct');
  expect(read.tell).toMatch(/voluntary move|matched|passed|rais|open the betting|counted out|remaining stack|extra chips/);
  expect(read.ans).toBeUndefined();
  await expect(readTable).toBeDisabled();
  await screenshot(page, info, 'poker-commented-count');
  await openHistory();
  await expect(history).toContainText(read.sql);
  await backToTable();
  await f.evaluate(() => { window.__bwFast = true; });
  await raise().click();
  await f.waitForFunction(() => __bw.PK.h.over || (!__bw.PK.busy && __bw.PK.h.to === 0));
  expect(await f.evaluate(() => __bw.PK.log.some(line => line.startsWith('You raise to ')))).toBe(true);
  for (let step=0; step<16 && !(await f.evaluate(() => __bw.PK.h.over)); step++) {
    await poker.getByRole('button',{name:/^(Check|Call \d+)$/}).click();
    await f.waitForFunction(() => __bw.PK.h.over || (!__bw.PK.busy && __bw.PK.h.to === 0));
  }
  const end = await f.evaluate(() => ({over:__bw.PK.h.over, shown:__bw.PK.h.shown, live:__bw.PK.h.out.filter(folded => !folded).length}));
  expect(end.over).toBe(true);
  await expect(poker.locator('.tally-seat').getByText(/^Won \d+/)).not.toHaveCount(0);
  expect(end.shown).toBe(true);
  await expect(poker.locator('.tally-board .cd:not(.bk)')).toHaveCount(5);
  await expect(poker.locator('.tally-seat:not(.folded) .cd:not(.bk)')).toHaveCount(end.live * 2);
  await screenshot(page, info, 'poker-hand-complete');
  const completed=await f.evaluate(()=>({id:__bw.PK.handNo,stack:__bw.PK.h.stack[0]}));
  expect(completed.stack).toBeGreaterThanOrEqual(2);
  await pokerAction('pokerNext').click();
  await openHistory();
  await history.getByRole('button',{name:'Last hand',exact:true}).click();
  await expect(history).toContainText('Hand '+completed.id+' ·');
  await expect(history).toContainText('posts');
  const revealedOpponents = (await history.locator('.menu-ui-details').innerText()).split('\n')
    .filter(line => !line.startsWith('Your cards') && /^[^·]+ · (?:[2-9JQKA]|10)[♠♥♦♣] (?:[2-9JQKA]|10)[♠♥♦♣]$/.test(line));
  expect(revealedOpponents).toHaveLength(end.live-1);
  await expect(history).toContainText(read.sql);
  await screenshot(page,info,'poker-previous-hand');
  await history.getByRole('button',{name:'This hand',exact:true}).click();
  await expect(history).toContainText('Hand '+(completed.id+1)+' ·');
  await backToTable();
  await f.waitForFunction(()=>__bw.PK.h.over||__bw.PK.h.to===0);
  await pokerAction('pokerLeave').click();
  await expect(poker).toBeHidden();
  expect(errors).toEqual([]);
});

async function townContactThroughWorld(f,r,index) {
  if(await visibleDialogue(f).isVisible()){
    await advanceDialogue(f);
    await expect(visibleDialogue(f)).toBeHidden();
  }
  await f.waitForFunction(()=>!!Scene.debug().world&&!Scene.traveling());
  const name=await f.evaluate(({r,index})=>{
    const {map,world,interactionDistance}=Scene.debug();
    const target=world.ents.find(e=>e.kind==='npc'&&e.i===index&&e.r===r);
    if(!target)throw Error('Missing town contact '+r+'.'+index);
    const tiles=[];
    for(let y=target.y-3;y<=target.y+3;y++)for(let x=target.x-3;x<=target.x+3;x++){
      const cell=y*map.w+x;
      if(!map.solid[cell]&&!map.occ.has(cell)&&map.t[cell]!==4)tiles.push([x,y]);
    }
    const distance=([x,y])=>Math.hypot(x-target.x,y-target.y);
    tiles.sort((a,b)=>distance(a)-distance(b));
    for(const [x,y] of tiles){
      Scene.hop(x,y);
      const at=Scene.pos();
      if(at[0]!==x||at[1]!==y||Scene.region()!==r)continue;
      const reach=interactionDistance(target);
      if(!Number.isFinite(reach))continue;
      const other=Scene.ents().some(entity=>entity!==target&&
        !['dojo','fish'].includes(entity.kind)&&interactionDistance(entity)<=reach);
      if(!other)return target.name;
    }
    throw Error('No clear world contact for '+target.name+' in region '+r);
  },{r,index});
  // Hopping starts a new scene fade. Let the chosen contact appear before pressing it.
  const named=f.locator('#world-contact').and(f.getByRole('button',{name,exact:true}));
  await expect(named).toHaveAccessibleName(name);
  await named.click();
}

// The fixture supplies the starting position. NPC replies and SQL use the player interface.
test('optional town work retries, switches route, reloads and pays once',async({page},info)=>{
  test.setTimeout(220000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const {query}=require('./first-day-helper');
  const {screenshot}=require('./flow');
  const errors=observeErrors(page);
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
  let f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
  await f.evaluate(()=>{window.__bwFast=true;});
  const contact=index=>townContactThroughWorld(f,1,index);
  const phase=()=>f.evaluate(()=>TownQuests.state(__bw.S,TownQuests.forTown(1)).phase);
  const identity=()=>f.evaluate(()=>({world:__bw.A.world,slot:__bw.A.cur,uid:__bw.S.uid}));
  const owner=await identity();
  const reopenQuest=async()=>{
    await page.goto('/index.html?visual_test=1');
    f=page.mainFrame();
    await f.evaluate(()=>{window.__bwFast=true;});
    await expect(f.locator('#artload')).toBeHidden({timeout:45000});
    await activeMenu(f,'start.world').locator('button[data-menu-action="session.play"][data-menu-target='+
      JSON.stringify(owner.uid)+']').click();
    await waitForSavedCharacter(f);
    expect(await identity()).toEqual(owner);
  };
  await contact(2);
  await chooseReply(f,'townquest');
  await chooseReply(f,'townaccept');
  await expect.poll(phase).toBe('accepted');
  await contact(1);
  await chooseReply(f,'townquest');
  await chooseReply(f,'townwork',{id:'brace'});
  const townEditor=f.locator('#enc:visible');
  await expect(townEditor).toBeVisible();
  await expect(f.locator('#toast')).not.toContainText('This menu is no longer available.');
  await townEditor.getByRole('textbox',{name:'SQL query',exact:true}).fill('SELECT FROM');
  await townEditor.getByRole('button',{name:'Run',exact:true}).click();
  await expect(townEditor.getByRole('heading',{name:'That query didn’t run',exact:true})).toBeVisible();
  await query(f,'SELECT NULL');
  await expect(f.locator('#enc')).toContainText('Try again');
  await expect(f.locator('#enc')).toContainText('The cleat twists loose');
  await expect.poll(phase).toBe('accepted');
  expect(await f.evaluate(()=>!!__bw.S.ilvaWork?.[1])).toBe(false);
  await f.locator('#enc footer [data-a=qleave]').click();
  await contact(1);
  await chooseReply(f,'townquest');
  await chooseReply(f,'townwork',{id:'line'});
  await f.evaluate(()=>{
    const key='brasswake.acct.v10', prior=localStorage.getItem(key);
    const updated=JSON.parse(prior);
    updated.rev++;
    const newer=JSON.stringify(updated);
    window.restoreQuestTestSave=()=>{
      const newerIntact=localStorage.getItem(key)===newer;
      localStorage.setItem(key,prior);
      const saved=__bw.save();
      return {newerIntact,saved,priorIntact:localStorage.getItem(key)===prior};
    };
    localStorage.setItem(key,newer);
  });
  await query(f,'SELECT sample FROM examples ORDER BY sequence');
  await expect(f.locator('#enc')).toBeHidden();
  await expect(f.locator('#toast')).toContainText('A newer save is open. Reload before continuing.');
  await expect.poll(phase).toBe('accepted');
  // Restoring the same bytes must not give this stale document permission to save.
  expect(await f.evaluate(()=>window.restoreQuestTestSave())).toEqual({
    newerIntact:true,saved:false,priorIntact:true
  });
  await reopenQuest();
  expect(await phase()).toBe('accepted');
  expect(await f.evaluate(()=>!!__bw.S.ilvaWork?.[1])).toBe(false);
  await contact(1);
  await chooseReply(f,'townquest');
  await chooseReply(f,'townwork',{id:'line'});
  await screenshot(page,info,'tallyport-town-work');
  await f.evaluate(()=>{Math.random=()=>0.01;});
  await query(f,'SELECT sample FROM examples ORDER BY sequence');
  await expect(f.locator('#enc')).toContainText('Work done');
  await expect(f.locator('#enc')).toContainText('The dock sits flat on the water.');
  await expect.poll(phase).toBe('worked');
  expect(await f.evaluate(()=>__bw.S.ilvaWork?.[1])).toBe(1);
  const gold=await f.evaluate(()=>__bw.S.gold);
  await reopenQuest();
  expect(await phase()).toBe('worked');
  await contact(2);
  await chooseReply(f,'townquest');
  await chooseReply(f,'townclaim');
  await expect.poll(phase).toBe('completed');
  expect(await f.evaluate(()=>__bw.S.gold)).toBe(gold+25);
  expect(await f.evaluate(()=>__bw.S.ilvaWork?.[1])).toBe(1);
  await contact(2);
  await expect(visibleDialogue(f)).toBeVisible();
  await expect(dialogueReply(f,'townquest')).toHaveCount(0);
  expect(await f.evaluate(()=>__bw.S.gold)).toBe(gold+25);
  expect(errors).toEqual([]);
});

test('quest notices reach the named workers in the eight town layouts',async({page},info)=>{
  test.setTimeout(240000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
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
    await expect(dialogueReply(f,'townquest')).toContainText(title);
    await chooseReply(f,'townquest');
    await chooseReply(f,'townaccept');
    await townContactThroughWorld(f,r,worker);
    await chooseReply(f,'townquest');
    const actions=dialogueReply(f,'townwork');
    const next=registeredDialogue(f).getByRole('button',{name:'Continue',exact:true}).or(f.locator('#say:visible #say-next'));
    for(let passage=0;passage<12&&await next.isVisible()&&!(await actions.count());passage++)await next.click();
    await expect(actions).toHaveCount(2);
    await advanceDialogue(f);
    await expect(visibleDialogue(f)).toBeHidden();
  }
  expect(errors).toEqual([]);
});

for(const source of ['varrick','hesper']){
  test(`Tallyport sponsorship through ${source} can be deferred and accepted once`,async({page},info)=>{
    test.setTimeout(180000);
    if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
       const errors=observeErrors(page);
    await page.goto('/__visual?scene=tallyport');
    await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
    const f=page.frames().find(frame=>frame.url().includes('visual_test=1'));
    await f.evaluate(()=>{window.__bwFast=true;});
    if(source==='varrick')await require('./legacy-examiner').legacyExaminer(f);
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
      if (source === 'hesper') {
        const directory = activeMenu(f, 'services.town');
        if (await directory.isVisible()) await directory.getByRole('button', {name: 'Talk to the master'}).click();
        // There is no standalone sponsor in the new directory. Resume the
        // historic conversation directly to exercise its saved replies.
        const training=activeMenu(f,'dojo.training');
        await expect(training.locator('[data-menu-action="dojo.sponsor"]')).toHaveCount(0);
        await expect(training.locator('[data-menu-action="dojo.openTournament"]')).toBeVisible();
        await training.getByRole('button',{name:'Close',exact:true}).click();
        await f.evaluate(()=>__bw.legacySponsorship(Scene.find(e=>e.r===1&&e.kind==='master')));
      }
      const conversation = activeMenu(f, 'town.rivals');
      await expect(conversation.getByRole('heading', {name: source === 'hesper' ? 'Hesper Coyle' : 'Varrick Stone'})).toBeVisible();
    };
    await offer();
    const conversation = activeMenu(f, 'town.rivals');
    const reply = action => conversation.locator(`[data-menu-action="reply"][data-menu-target^='["${action}",']`);
    await advanceDialogue(f, reply('sponsordefer'));
    expect(await f.evaluate(()=>SliceTrials.sponsored(__bw.S))).toBe(false);
    await advanceDialogue(f);
    await offer();
    const next = conversation.getByRole('button', {name: 'Continue', exact: true});
    for (let passage = 0; passage < 12 && await next.isVisible(); passage++) await next.click();
    await expect(reply('sponsoraccept')).toHaveText('Represent Tallyport');
    await expect(reply('sponsordefer')).toHaveText('Decide later');
    await screenshot(page,info,'tallyport-sponsorship-'+source);
    await advanceDialogue(f, reply('sponsoraccept'));
    expect(await f.evaluate(()=>__bw.A.slots[__bw.A.cur].trialsSponsor)).toBe(source);
    expect(await f.evaluate(()=>Object.keys(__bw.S.boss).length)).toBe(0);
    expect(errors).toEqual([]);
  });
}
