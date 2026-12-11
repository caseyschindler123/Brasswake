const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot } = require('./flow');
const { open } = require('./dev-helper');

async function approachBench(page) {
  const target = await page.evaluate(() => {
    Dev.teleport({ region: 1 });
    const { map, movementClear } = Scene.debug();
    for (const actor of Scene.ents()) if (actor.wander) {
      actor.wander = 0;
      actor.tx = null;
      actor.fx = actor.x;
      actor.fy = actor.y;
    }
    const benches = Scene.ents().filter(entity => entity.kind === 'bench' && entity.r === 1 && !entity.hidden);
    for (const bench of benches) {
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const x = bench.x + dx, y = bench.y + dy, cell = y * map.w + x;
        if (map.solid[cell] || map.t[cell] === 4 || map.occ.has(cell)) continue;
        if (!movementClear(x,y,bench.x,bench.y)) continue;
        const safe = Scene.safePosition([x, y], 1);
        if (safe[0] !== x || safe[1] !== y) continue;
        Dev.teleport({ region: 1, x, y });
        return { at: [x, y], bench: [bench.x, bench.y] };
      }
    }
    throw Error(`No clear workbench approach in Tallyport (${benches.length} visible benches)`);
  });
  expect(await page.evaluate(() => Scene.pos())).toEqual(target.at);
  const since = await page.evaluate(() => Scene.tacticalTime());
  await page.waitForFunction(({ bench: [x, y], since }) => {
    const { cam, zoom } = Scene.debug(), canvas = document.querySelector('#stage canvas.over');
    const [px,foot] = Scene.projectGround(x+.5,y+.5), py=foot-4*zoom;
    return Scene.tacticalTime() - since >= 500 && px > 24 && px < canvas.clientWidth - 24 && py > 34 && py < canvas.clientHeight - 34;
  }, { ...target, since });
  const context = page.locator('#world-contact');
  if (await context.isVisible() && (await context.textContent()).includes('Workbench')) {
    await context.click();
    return;
  }
  const position = await page.evaluate(([x, y]) => {
    const { cam, zoom } = Scene.debug();
    const [sx,sy]=Scene.projectGround(x+.5,y+.5);
    return {x:sx,y:sy-4*zoom};
  }, target.bench);
  await page.locator('#stage').click({ position });
}

test('equipment details compare the worn build and enchanting spends the quoted cost once', async ({ page }, info) => {
  const errors = observeErrors(page);
  await open(page);
  await expect(page.locator('#toast [role=status]')).toHaveCount(0);
  const fixture = await page.evaluate(() => {
    Dev.skills({ swords: 45, fencing: 32 });
    Dev.resources({ gold: 100 });
    __bw.S.mats[1] = 10;
    const generated = Dev.grant({ weapon: 'swords', equip: false });
    const weapon = generated.equipment.enchantment?.id === 'slaying' ? generated :
      EquipmentRules.applyEnchantment(generated, 'slaying', { circle: 1, gold: 35, mats: { 1: 2 } }).item;
    __bw.S.inv[__bw.S.inv.findIndex(item => item.id === weapon.id)] = weapon;
    const armor = Dev.grant({ slot: 'armor', equip: false });
    const blade = Dev.grant({ weapon: 'swords', equip: false });
    const fiery = blade.equipment.enchantment?.id === 'embers' ? blade :
      EquipmentRules.applyEnchantment(blade, 'embers', { circle: 1, gold: 35, mats: { 1: 2 } }).item;
    __bw.S.inv[__bw.S.inv.findIndex(item => item.id === blade.id)] = fiery;
    return { weapon, fiery, armor, enchantment: 'power' };
  });
  const sheet = page.locator('#sheet');
  const selectItem = async id => page.locator(`#view [data-a=item][data-id="${id}"]`).click();
  await page.locator('#nav [data-t=bag]').click();
  await selectItem(fixture.weapon.id);
  const breakdown = sheet.locator('[data-equipment-breakdown]');
  await expect(sheet.locator('.loot')).toContainText('Craftsmanship');
  await expect(sheet.locator('.loot')).toContainText('Material');
  await breakdown.locator('summary').click();
  await expect(breakdown).toContainText(`+${fixture.weapon.stats.dmg}% weapon damage`);
  await screenshot(page, info, 'equipment-breakdown');
  const comparison = sheet.locator('[data-equipment-comparison]');
  await expect(comparison).toContainText(/Expected damage per query\s*\d+\.\d → \d+\.\d/);
  await expect(comparison).toContainText(/Combat DPS\s*\d+\.\d → \d+\.\d/);
  await expect(comparison).toContainText('stationary basic attacks, correct SQL without hints, and active recovery time');
  await expect(comparison).toContainText('SQL pauses the world.');
  const strength = comparison.locator('[data-equipment-strength]');
  await expect(strength).toContainText(/(?:\d+\.\d% (?:more|less)|Same) damage per second · (?:[+−])?\d+\.\d DPS/);
  await expect(sheet.locator('.loot .stats')).toContainText(`+${fixture.weapon.stats.slaying}% damage to undead`);
  await expect(comparison.getByRole('button')).toHaveCount(0);
  await expect(comparison).toContainText('ordinary, unarmoured foe');
  await comparison.evaluate(section => section.scrollIntoView({ block: 'start' }));
  await screenshot(page, info, 'equipment-comparison');
  await sheet.getByRole('button', { name: 'Close' }).click();
  await selectItem(fixture.fiery.id);
  const fire = fixture.fiery.stats.embers;
  await expect(sheet).toContainText(`+${fire * 1.5}% fire damage to frost creatures and +${fire * 0.5}% to fire creatures.`);
  await expect(sheet).not.toContainText('damage to undead');
  await screenshot(page, info, 'equipment-embers');
  await sheet.getByRole('button', { name: 'Close' }).click();
  await selectItem(fixture.armor.id);
  await expect(sheet.locator('[data-equipment-mitigation]')).toContainText(/Physical damage\s*\d+% → \d+%/);
  await expect(sheet.locator('[data-equipment-mitigation]')).toContainText('60%');
  await sheet.getByRole('button', { name: 'Close' }).click();

  await approachBench(page);
  await sheet.getByRole('button', { name: 'Enchant equipment' }).click();
  await sheet.locator(`[data-a=enchitem][data-id="${fixture.weapon.id}"]`).click();
  const confirmation = sheet.locator(`[data-a=enchantapply][data-effect=${fixture.enchantment}]`);
  await expect(confirmation).toBeEnabled();
  await expect(confirmation.locator('..')).toContainText('35 gold');
  await expect(confirmation.locator('..')).toContainText('2 Salt Crystal');
  await screenshot(page, info, 'equipment-enchanting');
  const stale = await confirmation.evaluate(button => ({ ...button.dataset }));
  await confirmation.click();
  await expect(sheet).toContainText('You have 65 gold.');
  const result = await page.evaluate(({ id, stale }) => {
    __bw.ACT.enchantapply(stale);
    const state = Dev.snapshot().hero;
    return { gold: state.gold, materials: state.mats[1], enchanted: state.inv.find(item => item.id === id) };
  }, { id: fixture.weapon.id, stale });
  expect(result.gold).toBe(65);
  expect(result.materials).toBe(8);
  expect(result.enchanted.equipment.enchantment).toEqual({ id: fixture.enchantment, level: 1 });
  expect(result.enchanted.name).toMatch(/of Power I$/);
  expect(result.enchanted.stats.slaying).toBeUndefined();
  expect(errors).toEqual([]);
});

test('equipment crafting honors fabrication shapes and preserves ring and charm identities', async ({ page }) => {
  const errors = observeErrors(page);
  await open(page);
  const crafted = await page.evaluate(() => {
    Dev.skills({ smith: 65 });
    __bw.S.pages.c1 = 1;
    __bw.S.mats[1] = 20;
    const make = (slot, archetype, material, skill, rarity = 'legendary') => __bw.makeItem(rarity, 8, slot, skill,
      { source: 'craft', archetype, material, skill: 75, queryQuality: 1 });
    return {
      helm: make('head', 'Steel Helm', 'steel'), gloves: make('hands', 'Leather Gloves', 'waxed'),
      boots: make('feet', 'Leather Boots', 'boiled'), robe: make('armor', 'Travelling Robe', 'silk'),
      shield: make('shield', 'Wooden Shield', 'yew'), staff: make('weapon', undefined, 'yew', 'magery'),
      leather: make('armor', 'Leather Jerkin', 'waxed'), mail: make('armor', 'Chain Shirt', 'steel'),
      plate: make('armor', 'Plate Cuirass', 'tempered'),
      lesserPlate: make('armor', 'Plate Cuirass', 'tempered', undefined, 'uncommon'),
    };
  });
  expect(crafted.helm).toMatchObject({ ic: 'hq3', equipment: { material: 'steel' } });
  expect(crafted.helm.name).toMatch(/Steel Helm$/);
  expect(crafted.helm.stats.learn).toBeUndefined();
  expect(crafted.gloves).toMatchObject({ ic: 'hq7', equipment: { material: 'waxed' } });
  expect(crafted.gloves.name).toMatch(/Waxed Leather Gloves$/);
  expect(crafted.gloves.stats.deft).toBeUndefined();
  expect(crafted.boots).toMatchObject({ ic: 'hq10', equipment: { material: 'boiled' } });
  expect(crafted.boots.name).toMatch(/Boiled Leather Boots$/);
  expect(crafted.robe).toMatchObject({ ic: 'cloak_1', equipment: { material: 'silk' } });
  expect(crafted.robe.name).toMatch(/Silk Robe$/);
  expect(crafted.robe.stats.learn).toBeGreaterThan(0);
  expect(crafted.leather).toMatchObject({ ic: 'armor_1', equipment: { material: 'waxed' } });
  expect(crafted.mail).toMatchObject({ ic: 'armor_2', equipment: { material: 'steel' } });
  expect(crafted.plate).toMatchObject({ ic: 'armor_3', equipment: { material: 'tempered' } });
  expect(crafted.lesserPlate).toMatchObject({ ic: crafted.plate.ic, equipment: { material: 'tempered', baseRarity: 'uncommon' } });
  expect(crafted.lesserPlate.equipment.base.def).toBeLessThan(crafted.plate.equipment.base.def);
  expect(crafted.shield).toMatchObject({ ic: 'shield_1', off: 20, equipment: { material: 'yew' } });
  expect(crafted.shield.name).toMatch(/Yew Shield$/);
  expect(crafted.shield.stats.learn).toBeUndefined();
  expect(crafted.staff).toMatchObject({ w: 'magery', equipment: { material: 'yew', enchantment: null } });
  expect([8, 9, 13]).toContain(crafted.staff.v);

  const sheet = page.locator('#sheet');
  const result = page.locator('#enc');
  for (const [slot, name, roll, remainder] of [
    ['ring', / Ring of (?:the Purse|Study|Fortune)$/, .01, 14],
    ['charm', / Amulet of (?:the Purse|Study|Fortune)$/, .02, 8],
  ]) {
    await approachBench(page);
    await sheet.locator(`[data-a=slot][data-s=${slot}]`).click();
    await sheet.locator('[data-a=craft][data-id=uncommon]').click();
    const sql = await page.evaluate(() => __bw.Q.task.sql);
    await result.locator('#sql').fill(sql);
    await page.evaluate(value => { window.__equipmentRoll = Math.random; Math.random = () => value; }, roll);
    try {
      await result.locator('#sql').press('Control+Enter');
      await expect(result.locator('.q-foot [data-a=qleave]')).toBeVisible();
      await expect(result).toContainText('Exceptional work');
    } finally {
      await page.evaluate(() => { Math.random = window.__equipmentRoll; delete window.__equipmentRoll; });
    }
    const actual = await page.evaluate(slot => ({ item: __bw.S.inv.find(piece => piece.slot === slot), materials: __bw.S.mats[1] }), slot);
    expect(actual.item.name).toMatch(name);
    expect(actual.materials).toBe(remainder);
    expect(Object.values(actual.item.stats)).toEqual([5]);
    await result.locator('.q-foot [data-a=qleave]').click();
    await expect(result).toBeHidden();
  }
  expect(errors).toEqual([]);
});

test('dragging spare equipment onto the paperdoll equips it through the bag rules',async({page},info)=>{
  await open(page);
  const item=await page.evaluate(()=>Dev.grant({slot:'feet',equip:false}));
  await page.locator('#nav [data-t=bag]').click();
  const gear=page.locator('.bag-inventory [data-id="'+item.id+'"]');
  await gear.scrollIntoViewIfNeeded();
  const src=await gear.boundingBox(), doll=await page.locator('.bag-paperdoll #doll').boundingBox();
  await page.mouse.move(src.x+src.width/2,src.y+src.height/2);
  await page.mouse.down();
  await page.mouse.move(doll.x+doll.width/2,doll.y+doll.height/2,{steps:12});
  await expect(page.locator('[data-gear-slot="feet"]')).toHaveClass(/gear-drop-slot/);
  await page.mouse.up();
  await expect(page.locator('[data-gear-slot="feet"]')).toHaveAttribute('data-id',item.id);
  await screenshot(page,info,'drag-equipped-boots');
});

test('taking rare dye from a body adds a vial and using it spends exactly one',async({page},info)=>{
  await open(page);
  await page.evaluate(()=>{
    const [x,y]=Scene.pos(), body=Scene.remains(x,y,{dyes:{ember:2}},300,'Dye loot');
    __bw.HOST.interact(body);
  });
  await expect(page.getByRole('button',{name:'Ember glow dye',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>__bw.S.dyes?.ember||0)).toBe(0);
  await page.getByRole('button',{name:'Ember glow dye',exact:true}).click();
  await expect(page.locator('#sheet')).toBeHidden();
  await page.locator('#nav [data-t=bag]').click();
  const items=page.getByRole('region',{name:'Other items'});
  await expect(items.getByRole('button',{name:/Bandages/})).toBeVisible();
  await expect(items.getByRole('button',{name:'Named rare collection'})).toBeVisible();
  await expect(page.locator('.bag-inventory h2')).toHaveCount(0);
  await items.getByRole('button',{name:'Ember glow dye, 2',exact:true}).click();
  await page.getByRole('button',{name:'Use on clothing',exact:true}).click();
  await expect(page.getByRole('button',{name:'Ember glow dye, 1',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>({dye:__bw.S.app.dye,quantity:__bw.S.dyes.ember}))).toEqual({dye:'ember',quantity:1});
  await screenshot(page,info,'rare-dye-in-bag');
});

test('market gear inspection returns to stock and preserves purchase and sale receipts', async ({page}, info) => {
  if (info.project.use.isMobile) await page.setViewportSize({width:390,height:720});
  const errors = observeErrors(page);
  await open(page);
  await page.evaluate(() => {
    Dev.teleport({region:1});
    Dev.resources({gold:0});
    Dev.grant({weapon:'swords',equip:true});
    const vendor = Scene.find(e => e.kind==='stallkeep' && e.r===1);
    const {map} = Scene.debug();
    const approach = [[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy]) => [vendor.x+dx,vendor.y+dy])
      .find(([x,y]) => !map.solid[y*map.w+x] && !map.occ.has(y*map.w+x));
    if (!approach) throw Error('No clear stallkeeper approach');
    Scene.warp(...approach);
    __bw.HOST.interact(vendor);
    __bw.S.stall.stock.unshift(__bw.makeItem('common',1,'weapon','fencing'));
    __bw.HOST.interact(vendor);
  });
  const state = () => page.evaluate(() => ({
    gold:__bw.S.gold, gear:__bw.S.inv.map(item => item.id),
    stock:__bw.S.stall.stock.map(item => item.id), weapon:__bw.S.eq.weapon,
  }));
  const press = control => info.project.use.hasTouch ? control.tap() : control.click();
  const shop = page.locator('#sheet');
  const row = shop.locator('.shop-gear').first();
  const inspect = row.getByRole('button',{name:/^Inspect /});
  const buy = row.locator('[data-a=buy]');
  const name = await row.locator('b').textContent();
  const identity = await buy.getAttribute('data-stock');
  const facts = await row.locator('.gear-facts').textContent();
  const weight = await row.locator('[data-item-weight]').textContent();
  const before = await state();
  await expect(buy).toBeDisabled();
  await press(inspect);
  await expect(shop.locator('.loot b')).toHaveText(name);
  await expect(shop.locator('.gear-facts')).toHaveText(facts);
  await expect(shop.locator('[data-item-weight]')).toHaveText(weight);
  await screenshot(page, info, 'inspect-market-gear');
  await press(shop.getByRole('button',{name:'Back to shop'}));
  await expect(inspect).toBeFocused();
  expect(await state()).toEqual(before);
  await page.evaluate(() => {
    Dev.resources({gold:100000});
    __bw.HOST.interact(Scene.find(e => e.kind==='stallkeep' && e.r===1));
  });
  const cost = parseInt(await buy.textContent(), 10);
  await press(buy);
  const after = await state();
  expect(after.gold).toBe(100000-cost);
  expect(after.gear.filter(id => id===identity)).toHaveLength(1);
  expect(after.stock).not.toContain(identity);
  expect(after.weapon).toBe(before.weapon);

  const reviewSale = async () => {
    await press(shop.getByRole('button',{name:'Sell goods',exact:true}));
    await press(shop.locator(`[data-a=sellpick][data-id="${identity}"]`));
    await expect(shop.getByRole('heading',{name:'Review this sale'})).toBeVisible();
    await expect(shop.locator('.gear-facts')).toHaveText(facts);
  };
  await reviewSale();
  await press(shop.getByRole('button',{name:'Keep my items'}));
  expect(await state()).toEqual(after);
  await page.evaluate(() => __bw.HOST.interact(Scene.find(e => e.kind==='stallkeep' && e.r===1)));
  await reviewSale();
  const confirm = shop.getByRole('button',{name:/^Sell for /});
  const proceeds = Number((await confirm.textContent()).match(/\d+/)[0]);
  await press(confirm);
  await expect.poll(state).toEqual({
    ...after, gold:after.gold+proceeds, gear:after.gear.filter(id => id!==identity),
  });
  await page.evaluate(() => __bw.ACT.sellconfirm());
  expect((await state()).gold).toBe(after.gold+proceeds);
  expect(errors).toEqual([]);
});

test('item weights appear before equipping, buying, storing and taking loot', async ({page}, info) => {
  if (info.project.name.startsWith('phone')) await page.setViewportSize({width:390,height:720});
  const errors = observeErrors(page);
  await open(page);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByRole('button',{name:'Grams and kilograms',exact:true}).click();
  await page.locator('#view [data-t=world]').click();
  const fixture = await page.evaluate(() => {
    Dev.resources({gold:100000});
    const previousCount=__bw.S.inv.length;
    const weapon = Dev.grant({weapon:'swords',equip:false});
    const unknown = {
      id:'legacy-weight-unknown', name:'Old unmarked keepsake', slot:'relic', rarity:'common', stats:{}, ic:'gem', trophy:true,
    };
    __bw.S.inv.push(unknown,AdvancementRewards.item('retrain',{id:'bag-capacity-scroll'}));
    __bw.S.tonics = 3;
    __bw.S.farmGoods = {'seed:oats':7, 'specimen:fish-three-spined-stickleback':1};
    return {weapon,unknown,slotCount:previousCount+3,
      weight:'Weight '+ItemMass.formatMg(ItemMass.measureMg({store:'inv',value:weapon}),'metric')};
  });

  const sheet = page.locator('#sheet');
  const bag = () => page.locator('#nav [data-t=bag]').click();
  const close = () => sheet.getByRole('button',{name:'Close',exact:true}).click();
  await bag();
  const capacity=page.locator('#view .bag-heading .cap2');
  const caption='Gear, trophies & advancement · '+fixture.slotCount+' / 60';
  await expect(capacity).toHaveText(caption);
  await screenshot(page,info,'bag-capacity-caption');
  await page.locator('#view [data-a=item][data-id="'+fixture.weapon.id+'"]').click();
  await expect(sheet.locator('[data-item-weight]')).toHaveText(fixture.weight);
  await expect(sheet.getByRole('button',{name:'Equip',exact:true})).toBeVisible();
  await screenshot(page,info,'item-weight-gear');
  await sheet.getByRole('button',{name:'Equip',exact:true}).click();
  expect(await page.evaluate(()=>__bw.S.eq.weapon)).toBe(fixture.weapon.id);
  if (await sheet.isVisible()) await close();
  await expect(capacity).toHaveText(caption);
  await page.locator('#view [data-gear-slot=weapon]').click();
  await expect(sheet.locator('.gear-facts')).toContainText('Equipped');
  await close();

  await page.locator('#view [data-a=item][data-id="'+fixture.unknown.id+'"]').click();
  await expect(sheet.locator('[data-item-weight]')).toHaveText('Weight unknown');
  await close();
  await page.locator('#view [data-a=supply][data-k=tonic]').click();
  await expect(sheet.locator('[data-item-weight]')).toHaveText('Weight 750 g total · 250 g each');
  await screenshot(page,info,'item-weight-supply');
  await close();
  await page.locator('#view .bag-items button.cell[data-a=farmgood][data-k="seed:oats"]').click();
  await expect(sheet.locator('[data-item-weight]')).toHaveText('Weight 42 g total · 6 g each');
  await close();
  await page.locator('#view .bag-items button.cell[data-a=farmgood][data-k="specimen:fish-three-spined-stickleback"]').click();
  await expect(sheet.locator('[data-item-weight]')).toHaveText(/Estimated weight .+ g/);
  await close();

  await page.locator('#view [data-t=world]').click();
  const healer = await page.evaluate(() => {
    Dev.teleport({region:1});
    const healer = Scene.ents().find(e=>e.r===1&&e.kind==='healer');
    if (!healer) return false;
    __bw.HOST.interact(healer);
    return true;
  });
  expect(healer,'Tallyport healer fixture').toBe(true);
  const bandages = sheet.locator('li.good').filter({hasText:'Five bandages'});
  await expect(bandages.locator('[data-item-weight]')).toHaveText('Weight 150 g total · 30 g each');
  await expect(sheet.locator('li.good').filter({hasText:'Healing Draught'}).locator('[data-item-weight]')).toHaveText('Weight 250 g');
  await expect(sheet.locator('li.good').filter({hasText:'Bind my wounds'}).locator('[data-item-weight]')).toHaveCount(0);
  await screenshot(page,info,'item-weight-shop');
  const before = await page.evaluate(()=>({gold:__bw.S.gold,bandages:__bw.S.bandages}));
  await bandages.getByRole('button',{name:'3 gold',exact:true}).click();
  expect(await page.evaluate(()=>({gold:__bw.S.gold,bandages:__bw.S.bandages}))).toEqual({
    gold:before.gold-3,bandages:before.bandages+5,
  });
  await close();

  const drop = await page.evaluate(() => {
    const [x,y]=Scene.pos();
    const item=__bw.makeItem('common',1,'shield');
    const loot={gold:6,mats:{2:2},dyes:{ember:2},items:[item]};
    __bw.HOST.interact(Scene.remains(x,y,loot,300,'Item weight loot'));
    return item;
  });
  const inspectDrop = sheet.getByRole('button',{name:'Inspect '+drop.name,exact:true});
  await inspectDrop.click();
  await expect(sheet.locator('.loot b')).toHaveText(drop.name);
  expect(await page.evaluate(id => __bw.S.inv.some(it => it.id===id),drop.id)).toBe(false);
  await sheet.getByRole('button',{name:'Back to loot'}).click();
  await expect(inspectDrop).toBeFocused();
  await sheet.getByRole('button',{name:drop.name,exact:true}).click();
  expect(await page.evaluate(id => __bw.S.inv.filter(it => it.id===id).length,drop.id)).toBe(1);
  const dye = sheet.getByRole('button',{name:'Ember glow dye',exact:true});
  await expect(sheet.getByRole('button',{name:'Gold',exact:true}).locator('[data-item-weight]')).toHaveText('48 g');
  await expect(sheet.getByRole('button',{name:'Bog Iron',exact:true}).locator('[data-item-weight]')).toHaveText('1.8 kg');
  await expect(dye).toHaveAccessibleDescription('Weight 130 g total · 65 g each');
  await screenshot(page,info,'item-weight-loot');
  await dye.click();
  expect(await page.evaluate(()=>__bw.S.dyes.ember)).toBe(2);
  await close();

  await page.evaluate(() => {
    __bw.S.bank.items.push({id:'bank-legacy-shield',name:'Wooden Shield',slot:'shield',stats:{def:3},ic:'shield_1',rarity:'common'});
    const banker = Scene.ents().find(e=>e.r===1&&e.kind==='bank');
    if (banker) __bw.HOST.interact(banker);
    else __bw.setCE({kind:'bank',name:'Banker',r:1});
  });
  if (!await sheet.locator('[data-a=btake]').count()) await page.evaluate(()=>__bw.ACT.bankopen());
  const row = sheet.locator('li.good').filter({hasText:'Wooden Shield'});
  await expect(row.locator('[data-item-weight]')).toHaveText('Weight 2.486 kg');
  await screenshot(page,info,'item-weight-bank');
  await row.getByRole('button',{name:'Take',exact:true}).click();
  expect(await page.evaluate(()=>__bw.S.inv.some(it=>it.id==='bank-legacy-shield'))).toBe(true);
  expect(errors).toEqual([]);
});
