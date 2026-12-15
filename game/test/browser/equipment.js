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
  await expect(sheet.locator('.loot .stats')).toContainText(`+${fixture.weapon.stats.dmg}% weapon damage`);
  await expect(breakdown).toContainText('Base');
  await expect(breakdown).toContainText('Slaying');
  await screenshot(page, info, 'equipment-breakdown');
  const comparison = sheet.locator('[data-equipment-comparison]');
  await expect(comparison.getByRole('columnheader')).toHaveText(['Measure','Current','Proposed','Change']);
  for(const measure of ['Expected damage per query','Combat DPS']){
    const values=comparison.getByRole('row',{name:new RegExp(measure)}).getByRole('cell');
    await expect(values).toHaveCount(3);
    await expect(values.nth(0)).toHaveText(/^\d+\.\d$/);
    await expect(values.nth(1)).toHaveText(/^\d+\.\d$/);
    await expect(values.nth(2)).toHaveText(/^[+−]?\d+\.\d$/);
  }
  const actions = sheet.locator('.gear-report-actions');
  const equip = actions.getByRole('button',{name:'Equip',exact:true});
  const insure = actions.getByRole('button',{name:/^Insure \d+ gold$/});
  const insuranceHelp = actions.getByRole('button',{name:'How insurance works'});
  await expect(sheet.locator('.loot').getByRole('button',{name:'Equip'})).toHaveCount(0);
  await expect(insure.locator('.coin')).toBeVisible();
  await expect(insuranceHelp).toBeVisible();
  await expect(insuranceHelp).toHaveClass('qm');
  const viewport=page.viewportSize();
  if(info.project.use.isMobile)await page.setViewportSize({width:320,height:650});
  await expect.poll(async()=>{
    const [equipBox,insureBox,helpBox]=await Promise.all([equip.boundingBox(),insure.boundingBox(),insuranceHelp.boundingBox()]);
    const centers=[equipBox,insureBox,helpBox].map(box=>box.y+box.height/2);
    return Math.max(...centers)-Math.min(...centers)<2&&
      equipBox.x+equipBox.width<=insureBox.x&&insureBox.x+insureBox.width<=helpBox.x&&helpBox.x+helpBox.width<=(page.viewportSize().width);
  }).toBe(true);
  await insuranceHelp.click();
  await expect(sheet.getByRole('heading',{name:'Equipment insurance'})).toBeVisible();
  await expect(sheet).toContainText('from your bank each time you fall');
  await sheet.locator('.menu-frame-header').getByRole('button',{name:'Back to item'}).click();
  await expect(equip).toBeVisible();
  if(info.project.use.isMobile)await page.setViewportSize(viewport);
  const strength = comparison.locator('[data-equipment-strength]');
  await expect(strength).toContainText(/(?:\d+\.\d% (?:more|less)|Same) damage per second · (?:[+−])?\d+\.\d DPS/);
  await expect(sheet.locator('.loot .stats')).toContainText(`+${fixture.weapon.stats.slaying}% damage to undead`);
  await expect(comparison.getByRole('button')).toHaveCount(0);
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
  await expect(sheet.locator('[data-equipment-mitigation]').getByRole('row',{name:/Physical damage/}).getByRole('cell')).toHaveCount(3);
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
  const inspect = shop.locator('.merchant-product[data-a=shopreview]').first();
  const buy = shop.locator('[data-a=shopbuycommit]');
  const name = await inspect.locator('b').textContent();
  const identity = await page.evaluate(()=>__bw.S.stall.stock[0].id);
  const before = await state();
  await press(inspect);
  await expect(shop.getByRole('heading',{name,exact:true})).toBeVisible();
  await expect(buy).toBeDisabled();
  const facts = await shop.locator('.gear-facts').textContent();
  await expect(shop.locator('[data-item-weight]')).toContainText('Weight');
  await screenshot(page, info, 'inspect-market-gear');
  await press(shop.getByRole('button',{name:'Back to shop'}));
  await expect(inspect).toBeFocused();
  expect(await state()).toEqual(before);
  await page.evaluate(() => {
    Dev.resources({gold:100000});
    __bw.HOST.interact(Scene.find(e => e.kind==='stallkeep' && e.r===1));
  });
  await press(inspect);
  const cost = Number((await buy.textContent()).match(/\d+/)[0]);
  await press(buy);
  await expect.poll(async()=>(await state()).gold).toBe(100000-cost);
  const after = await state();
  expect(after.gold).toBe(100000-cost);
  expect(after.gear.filter(id => id===identity)).toHaveLength(1);
  expect(after.stock).not.toContain(identity);
  expect(after.weapon).toBe(before.weapon);

  const reviewSale = async () => {
    await press(shop.getByRole('button',{name:'Sell',exact:true}));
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
    const mg=ItemMass.measureMg({store:'inv',value:weapon}), kilograms=mg>=1000000;
    return {weapon,unknown,slotCount:previousCount+3,
      weight:'Weight '+(mg/(kilograms?1000000:1000)).toFixed(1)+(kilograms?' kg':' g')};
  });

  const sheet = page.locator('#sheet');
  const bag = () => page.locator('#nav [data-t=bag]').click();
  const close = () => sheet.getByRole('button',{name:'Close',exact:true}).click();
  await bag();
  const capacity=page.locator('#view .bag-heading .cap2');
  const caption=fixture.slotCount+' of 60 gear slots';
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
    const {map,movementClear}=Scene.debug();
    const at=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy])=>[healer.x+dx,healer.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,healer.x,healer.y));
    if(!at)return false;
    Scene.hop(...at);
    __bw.HOST.interact(healer);
    return true;
  });
  expect(healer,'Tallyport healer fixture').toBe(true);
  await expect(sheet.locator('li.good').filter({hasText:'Bind my wounds'}).locator('[data-item-weight]')).toHaveCount(0);
  const bandages = sheet.getByRole('button',{name:/^Five bandages/});
  const draught = sheet.getByRole('button',{name:/^Healing Draught/});
  await draught.click();
  await expect(sheet.locator('[data-item-weight]')).toHaveText('Weight 250 g');
  await sheet.getByRole('button',{name:'Back to shop'}).click();
  await bandages.click();
  await expect(sheet.locator('[data-item-weight]')).toHaveText('Weight 150 g total · 30 g each');
  await screenshot(page,info,'item-weight-shop');
  const before = await page.evaluate(()=>({gold:__bw.S.gold,bandages:__bw.S.bandages}));
  await sheet.getByRole('button',{name:'Buy for 3 gold',exact:true}).click();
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
  const inspectDrop = sheet.getByRole('button',{name:drop.name,exact:true});
  await inspectDrop.click();
  await expect(sheet.locator('.loot b')).toHaveText(drop.name);
  expect(await page.evaluate(id => __bw.S.inv.some(it => it.id===id),drop.id)).toBe(false);
  await sheet.getByRole('button',{name:'Back to loot'}).click();
  await expect(inspectDrop).toBeFocused();
  await inspectDrop.click();
  await sheet.getByRole('button',{name:'Take item',exact:true}).click();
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
    const banker = Scene.ents().find(e=>e.r===1&&e.kind==='banker');
    const {map,movementClear}=Scene.debug();
    const at=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy])=>[banker.x+dx,banker.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,banker.x,banker.y));
    if(!at)throw Error('No clear tile beside the banker');
    Scene.hop(...at);
    __bw.HOST.interact(banker);
  });
  if (!await sheet.locator('[data-a=btake]').count()) await page.evaluate(()=>__bw.ACT.bankopen());
  const row = sheet.getByRole('button',{name:'Take Wooden Shield'});
  await expect(row.locator('[data-item-weight]')).toHaveText('2.5 kg');
  await screenshot(page,info,'item-weight-bank');
  await row.click();
  expect(await page.evaluate(()=>__bw.S.inv.some(it=>it.id==='bank-legacy-shield'))).toBe(true);
  expect(errors).toEqual([]);
});

test('shared menus preview: gear drops, allocation draft and SQL table return', async ({page}, info) => {
  await open(page);
  const boots=await page.evaluate(()=>{
    __bw.S.progression.xp=CharacterLevels.table[5].totalXp;
    __bw.render();
    return Dev.grant({slot:'feet',equip:true});
  });
  const mobile=info.project.use.isMobile;
  if(mobile)await page.setViewportSize({width:390,height:720});
  const press=locator=>mobile?locator.tap():locator.click();
  await press(page.locator('#nav [data-t=bag]'));
  const worn=page.locator('[data-gear-slot=feet]');
  const drop=page.locator('.bag-inventory');
  const bagOwnsBoots=()=>page.evaluate(id=>__bw.S.inv.filter(item=>item.id===id).length,boots.id);
  const visibleDoll=()=>page.locator('#doll').evaluate(canvas=>{
    const ctx=canvas.getContext('2d'),pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    let top=canvas.height,bottom=0;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>80){
      const y=Math.floor((i-3)/4/canvas.width);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    const box=canvas.getBoundingClientRect();
    return {width:box.width,height:box.height,visibleHeight:Math.max(0,bottom-top+1)*box.height/canvas.height};
  });
  await expect(worn).toHaveAttribute('data-id',boots.id);
  await expect(worn.locator('.ico')).toHaveCount(1);
  await expect(page.locator('.bag-paperdoll .cell.empty :is(.ico, img, svg)')).toHaveCount(0);
  await expect(page.locator('#toast > div')).toHaveCount(0);
  await expect.poll(async()=>(await visibleDoll()).visibleHeight).toBeGreaterThan(125);
  expect((await visibleDoll()).width).toBeGreaterThanOrEqual(150);
  await screenshot(page,info,'shared-gear-'+(mobile?'portrait':'desktop'));
  if(mobile)await page.setViewportSize({width:720,height:390});
  await expect(worn).toBeVisible();
  if(mobile)expect((await visibleDoll()).width).toBeGreaterThanOrEqual(140);
  await expect.poll(async()=>(await visibleDoll()).visibleHeight).toBeGreaterThan(110);
  const destinations=await page.locator('[data-gear-slot]').evaluateAll(buttons=>{
    const viewport=document.querySelector('#view').getBoundingClientRect();
    return buttons.every(button=>{
      const box=button.getBoundingClientRect();
      return box.top>=viewport.top-1&&box.bottom<=viewport.bottom+1;
    });
  });
  expect(destinations).toBe(true);
  const box=await worn.boundingBox();
  const inventory=await drop.locator('.bag-heading').boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(inventory.x+inventory.width/2,inventory.y+inventory.height/2,{steps:12});
  await expect(drop).toHaveClass(/gear-drop-slot/);
  await page.mouse.up();
  await expect(worn).not.toHaveAttribute('data-id',boots.id);
  await expect(worn).toHaveAccessibleName('Feet: Empty');
  await expect(page.locator('.bag-paperdoll .cell.empty :is(.ico, img, svg)')).toHaveCount(0);
  expect(await bagOwnsBoots()).toBe(1);
  await expect(page.locator('.gear-drag-preview')).toHaveCount(0);
  if(mobile)await screenshot(page,info,'shared-gear-landscape');
  await press(page.locator('#view .pclose'));

  if(mobile)await page.setViewportSize({width:390,height:720});
  await press(page.locator('#hud [data-a=progression]'));
  const sheet=page.locator('#sheet');
  const row=sheet.locator('[data-point-row=swords]');
  const plus=row.locator('[data-step="1"]');
  const minus=row.locator('[data-step="-1"]');
  const rank=()=>page.evaluate(()=>__bw.S.sk.swords||0);
  const before=await rank();
  const budgets=await page.evaluate(()=>CharacterLevels.view(__bw.S));
  const budget=sheet.locator('[data-point-budget]');
  const skillPoints=count=>new RegExp('^'+count+' unspent skill points?$');
  await expect(budget).toHaveText(skillPoints(budgets.skill.unspent));
  await press(sheet.getByRole('button',{name:'Attributes',exact:true}));
  await expect(budget).toHaveText(budgets.stat.unspent+' unspent attribute points');
  await press(sheet.getByRole('button',{name:'Skills',exact:true}));
  await press(plus);
  await expect(row).toContainText('→');
  await expect(budget).toHaveText(skillPoints(budgets.skill.unspent-1));
  expect(await rank()).toBe(before);
  await screenshot(page,info,'shared-allocation-draft');
  await press(minus);
  await expect(sheet.locator('[data-a=applypointdraft]')).toHaveCount(0);
  await press(plus);
  await press(sheet.locator('[data-a=resetpointdraft]'));
  await expect(sheet.locator('[data-a=applypointdraft]')).toHaveCount(0);
  await expect(budget).toHaveText(skillPoints(budgets.skill.unspent));
  await press(plus);
  await press(sheet.locator('[data-a=applypointdraft]'));
  expect(await rank()).toBe(before);
  await press(sheet.locator('[data-a=confirmprogress]'));
  expect(await rank()).toBe(before+1);
  await expect(budget).toHaveText(skillPoints(budgets.skill.unspent-1));
  if(mobile){
    await page.setViewportSize({width:720,height:390});
    await expect(budget).toBeInViewport();
    await screenshot(page,info,'shared-allocation-landscape');
  }
  await press(sheet.locator('.sheet-x'));
  if(mobile)await page.setViewportSize({width:390,height:720});

  await press(page.locator('#nav [data-t=ledger]'));
  await press(page.locator('[data-a=lsub][data-s=sandbox]'));
  await press(page.getByRole('button',{name:'Write SQL'}));
  const toolbar=page.locator('#view .sandbox-header');
  expect(await toolbar.evaluate(el=>[...el.querySelectorAll('button')].every(button=>{
    const outer=el.getBoundingClientRect(), box=button.getBoundingClientRect();
    return box.left>=outer.left&&box.right<=outer.right+1&&box.width>=44;
  }))).toBe(true);
  const browse=toolbar.getByRole('button',{name:'Browse tables'});
  expect(await browse.evaluate(button=>{
    const range=document.createRange();
    range.selectNodeContents(button);
    const text=range.getBoundingClientRect(), box=button.getBoundingClientRect();
    return text.left>=box.left+2&&text.right<=box.right-2;
  })).toBe(true);
  await press(page.locator('#view').getByRole('button',{name:'Show keys',exact:true}));
  const firstKey=page.locator('#view .battle-query-keys [data-k=q]');
  expect(await firstKey.evaluate(key=>{
    const box=key.getBoundingClientRect();
    return key.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
  })).toBe(true);
  const sql=page.locator('#view #sql');
  await sql.fill('SELECT 42 AS proof;');
  await sql.evaluate(node=>node.setSelectionRange(7,9));
  await press(page.getByRole('button',{name:'Browse tables'}));
  await expect(sheet.getByRole('heading',{name:'Tables of the Great Ledger'})).toBeVisible();
  await press(sheet.getByRole('button',{name:'customers',exact:true}));
  const preview=sheet.locator('table');
  await expect(preview.locator('tbody tr').first()).toBeVisible();
  const rows=await preview.innerText();
  await press(sheet.getByRole('button',{name:'Back to query'}));
  await press(page.getByRole('button',{name:'Browse tables'}));
  await press(sheet.getByRole('button',{name:'customers',exact:true}));
  await expect(preview).toHaveText(rows,{useInnerText:true});
  await press(sheet.getByRole('button',{name:'Back to query'}));
  await expect(sql).toHaveValue('SELECT 42 AS proof;');
  expect(await sql.evaluate(node=>[node.selectionStart,node.selectionEnd])).toEqual([7,9]);
  await press(page.locator('[data-a=conrun]'));
  await expect(page.locator('#con-out td')).toHaveText('42');
  await screenshot(page,info,'shared-sandbox-result');
  if(mobile){
    await page.setViewportSize({width:720,height:390});
    await expect(sql).toHaveValue('SELECT 42 AS proof;');
    const reset=page.getByRole('button',{name:'Reset copy'});
    const close=page.locator('#view .pclose');
    await expect(reset).toBeVisible();
    const resetBox=await reset.boundingBox(), closeBox=await close.boundingBox();
    expect(resetBox.x+resetBox.width).toBeLessThanOrEqual(closeBox.x);
    const visibleResult=await page.locator('#con-out td').evaluate(node=>{
      const r=node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    expect(visibleResult).toBe(true);
    await screenshot(page,info,'shared-sandbox-landscape');
    await press(reset);
    await expect(page.locator('#con-out')).toContainText('The sandbox has a copy');
  }
});

test('shared menus preview: merchant review commits a purchase and sale once',async({page},info)=>{
  await open(page);
  await page.evaluate(()=>{
    const vendor=Scene.find(entity=>entity.kind==='peddler'&&entity.r===1);
    const {map,movementClear}=Scene.debug();
    const approach=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy])=>[vendor.x+dx,vendor.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,vendor.x,vendor.y));
    if(!approach)throw Error('No clear Wayfarer approach');
    Dev.teleport({region:1,x:approach[0],y:approach[1]});
    Dev.resources({gold:0});
    Dev.grant({slot:'hands',equip:false});
    __bw.HOST.interact(vendor);
  });
  const sheet=page.locator('#sheet');
  const mobile=info.project.use.isMobile;
  const press=locator=>mobile?locator.tap():locator.click();
  const product=sheet.locator('[data-a=merchantinspect][data-id=buymeat]');
  const buy=sheet.locator('[data-a=merchantpurchase]');
  const snapshot=()=>page.evaluate(()=>({gold:__bw.S.gold,meat:__bw.S.meat,bag:__bw.S.inv.map(item=>item.id)}));
  if(mobile)await page.setViewportSize({width:390,height:720});
  await expect(sheet.getByRole('heading',{name:'Wayfarer'})).toBeVisible();
  await expect(page.locator('#toast > div')).toHaveCount(0);
  await screenshot(page,info,'shared-merchant-menu');
  await press(product);
  await expect(buy).toBeDisabled();
  await screenshot(page,info,'shared-merchant-disabled');
  await press(sheet.getByRole('button',{name:'Back to shop'}));
  await expect(product).toBeFocused();
  await page.evaluate(()=>Dev.resources({gold:30}));
  const before=await snapshot();
  if(mobile)await page.setViewportSize({width:720,height:390});
  await press(product);
  await expect(buy).toBeEnabled();
  await screenshot(page,info,'shared-merchant-purchase');
  await press(buy);
  await page.evaluate(()=>__bw.ACT.merchantpurchase());
  expect(await snapshot()).toEqual({...before,gold:27,meat:(before.meat||0)+1});
  await press(sheet.getByRole('button',{name:'Sell',exact:true}));
  const offer=sheet.locator('[data-a=sellpick]').first();
  await expect(offer).toBeVisible();
  const id=await offer.getAttribute('data-id');
  await press(offer);
  const sale=sheet.getByRole('button',{name:/^Sell for /});
  const proceeds=Number((await sale.textContent()).match(/\d+/)[0]);
  await press(sale);
  await page.evaluate(()=>__bw.ACT.sellconfirm());
  await expect.poll(snapshot).toEqual({gold:27+proceeds,meat:(before.meat||0)+1,bag:before.bag.filter(item=>item!==id)});
});

test('shared menus preview: item-rich vendor uses the expanded catalog and explicit purchase',async({page},info)=>{
  await open(page);
  const item=await page.evaluate(()=>{
    const vendor=Scene.find(entity=>entity.kind==='stallkeep'&&entity.r===1);
    const {map,movementClear}=Scene.debug();
    const approach=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy])=>[vendor.x+dx,vendor.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,vendor.x,vendor.y));
    if(!approach)throw Error('No clear stall approach');
    Dev.teleport({region:1,x:approach[0],y:approach[1]});
    Dev.resources({gold:500});
    const stock=['weapon','shield','head','armor','hands','feet','cloak','ring'].map(slot=>
      __bw.makeItem('uncommon',1,slot,slot==='weapon'?'swords':undefined,{source:'shop'}));
    __bw.S.stall={r:1,n:0,stock};
    __bw.HOST.interact(vendor);
    return stock[0];
  });
  const sheet=page.locator('#sheet'), rows=sheet.locator('.merchant-products li');
  const product=rows.getByRole('button',{name:new RegExp(item.name)});
  const mobile=info.project.use.isMobile;
  const press=locator=>mobile?locator.tap():locator.click();
  const size=()=>sheet.locator('.sheet-card').boundingBox();
  const icons=rows.locator('.merchant-product > .ico');
  if(mobile)await page.setViewportSize({width:390,height:720});
  await expect(page.locator('#toast > div')).toHaveCount(0);
  // Eight equipment icons and two tool icons, plus two workshop kit images.
  await expect(rows).toHaveCount(12);
  await expect(icons).toHaveCount(10);
  await expect(rows.locator('.merchant-product > img[src^="art/workshop/"]')).toHaveCount(2);
  for (let i=0;i<8;i++) await expect(rows.nth(i).locator('.ico')).toHaveCount(1);
  if(mobile)expect((await size()).height).toBeGreaterThanOrEqual(520);
  await screenshot(page,info,'rich-merchant-'+(mobile?'portrait':'desktop'));
  if(mobile){
    await page.setViewportSize({width:720,height:390});
    const [overlay,dialog]=await Promise.all([sheet.boundingBox(),size()]);
    expect(dialog.height/overlay.height).toBeGreaterThanOrEqual(.84);
    expect(dialog.y).toBeGreaterThanOrEqual(overlay.y);
    const first=await rows.nth(0).boundingBox(),second=await rows.nth(1).boundingBox();
    expect(first.y).toBe(second.y);
    expect(first.x).toBeLessThan(second.x);
    await screenshot(page,info,'rich-merchant-landscape');
  }
  await press(product);
  await expect(sheet.getByRole('heading',{name:item.name})).toBeVisible();
  const confirm=sheet.getByRole('button',{name:/^Buy for /});
  await expect(confirm).toBeEnabled();
  const amount=Number((await confirm.innerText()).match(/\d+/)[0]);
  await press(confirm);
  await page.evaluate(()=>__bw.ACT.shopbuycommit());
  const bought=await page.evaluate(id=>({gold:__bw.S.gold,items:__bw.S.inv.filter(it=>it.id===id).length}),item.id);
  expect(bought).toEqual({gold:500-amount,items:1});
});

test('worn equipment glyphs and labels stay centered across phone orientations',async({page},info)=>{
  await open(page);
  await page.evaluate(()=>{
    Dev.grant({slot:'weapon',weapon:'swords',equip:true});
    for(const slot of ['shield','hands','feet'])Dev.grant({slot,equip:true});
  });
  const mobile=info.project.use.isMobile;
  if(mobile)await page.setViewportSize({width:390,height:720});
  await page.locator('#nav [data-t=bag]').click();
  await expect(page.locator('#toast > div')).toHaveCount(0);
  async function alignment(label){
    const measurements=await page.locator('.bag-paperdoll [data-gear-slot]').evaluateAll(buttons=>buttons.map(button=>{
      const glyph=button.querySelector('.ico'), label=button.querySelector('em');
      const bounds=button.getBoundingClientRect(), y=label.getBoundingClientRect(), g=glyph?.getBoundingClientRect();
      const cx=bounds.left+bounds.width/2,cy=bounds.top+bounds.height/2;
      return {slot:button.dataset.gearSlot,width:bounds.width,height:bounds.height,
        normalBorder:getComputedStyle(button).borderStyle,normalOutline:getComputedStyle(button).outlineStyle,
        xOffset:g?g.left+g.width/2-cx:y.left+y.width/2-cx,
        yOffset:g?g.top+g.height/2-(bounds.top+y.top)/2:y.top+y.height/2-cy,
        glyph:!!glyph};
    }));
    expect(measurements).toHaveLength(10);
    for(const item of measurements){
      expect(item.width).toBeGreaterThanOrEqual(44);
      expect(item.height).toBeGreaterThanOrEqual(44);
      expect(item.normalBorder).toBe('solid');
      expect(item.normalOutline).not.toMatch(/dash|dot/);
      expect(Math.abs(item.xOffset)).toBeLessThan(2);
      expect(Math.abs(item.yOffset)).toBeLessThan(3);
    }
    expect(measurements.filter(x=>x.glyph).map(x=>x.slot)).toEqual(['weapon','shield','hands','feet']);
    await info.attach('alignment-'+label,{body:JSON.stringify(measurements),contentType:'application/json'});
    await screenshot(page,info,'worn-alignment-'+label);
  }
  await alignment(mobile?'portrait':'desktop');
  if(mobile){await page.setViewportSize({width:720,height:390});await alignment('landscape');}
});

test('Sandbox Help, comma and Q have independent pointer targets in short and tall layouts',async({page})=>{
  await open(page);
  const center=async control=>{
    await expect(control).toBeVisible();
    const coordinates=await control.evaluate(button=>{
      const {x,y,width,height}=button.getBoundingClientRect();
      const cx=x+width/2,cy=y+height/2;
      return {cx,cy,exposed:button.contains(document.elementFromPoint(cx,cy))};
    });
    expect(coordinates.exposed).toBe(true);
    await page.mouse.click(coordinates.cx,coordinates.cy);
  };
  const view=page.locator('#view'), editor=view.locator('#sql');
  for(const viewport of [{width:720,height:390},{width:390,height:720}]){
    await page.setViewportSize(viewport);
    await page.locator('#nav [data-t=ledger]').click();
    if(!await editor.isVisible()){
      await view.getByRole('button',{name:'Sandbox',exact:true}).click();
      await view.getByRole('button',{name:'Write SQL'}).click();
    }
    await editor.fill('');
    const showKeys=view.getByRole('button',{name:'Show keys',exact:true});
    if(await showKeys.isVisible())await center(showKeys);
    await center(view.locator('[data-k=q]'));
    await center(view.getByRole('button',{name:'Comma',exact:true}));
    await expect(editor).toHaveValue('q, ');
    await center(view.getByRole('button',{name:'Help',exact:true}));
    const help=page.locator('#sheet');
    await expect(help.getByRole('heading',{name:'Sandbox help'})).toBeVisible();
    await expect(help).toContainText('practice copy of the Ledger');
    await center(help.getByRole('button',{name:'Close',exact:true}));
    await expect(editor).toHaveValue('q, ');
    await editor.fill('SELECT 42 AS answer;');
    await center(view.getByRole('button',{name:'Run',exact:true}));
    await expect(view.locator('#con-out td')).toHaveText('42');
    await center(view.getByRole('button',{name:'Reset copy',exact:true}));
    await expect(view.locator('#con-out')).toContainText('The sandbox has a copy');
    await center(view.getByRole('button',{name:'Close',exact:true}));
    await expect(view).toBeHidden();
  }
});
