const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot } = require('./flow');
const { open } = require('./dev-helper');
const {registeredPage,registeredAction,selectRegisteredSection,closeRegisteredPage}=require('./menu-helpers');

const nativeBag = page => registeredPage(page,'bag.items');
const bagItem = page => registeredPage(page,'bag.item');
async function inspectBagGear(page,id) {
  if(await bagItem(page).isVisible())await bagItem(page).getByRole('button',{name:'Back',exact:true}).click();
  await nativeBag(page).locator('.menu-inventory-slot[data-id='+JSON.stringify(id)+']').click();
  await bagItem(page).locator('.menu-ui-workspace-disclosure > summary').filter({hasText:/^Equipment details$/}).click();
}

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
  } else {
    const position = await page.evaluate(([x, y]) => {
      const { zoom } = Scene.debug();
      const [sx,sy]=Scene.projectGround(x+.5,y+.5);
      return {x:sx,y:sy-4*zoom};
    }, target.bench);
    await page.locator('#stage').click({ position });
  }
  const bench = registeredPage(page, 'profession.workbench');
  const service = registeredPage(page, 'services.town').getByRole('button', {name:'Open workbench',exact:true});
  await expect(bench.or(service)).toBeVisible();
  if (await service.isVisible()) await service.click();
  await expect(bench).toBeVisible();
}

test('equipment details compare the worn build and enchanting spends the quoted cost once', async ({ page }, info) => {
  if (info.project.use.isMobile) await page.setViewportSize({width:390,height:720});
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
  const itemDetail = bagItem(page);
  const itemFacts = itemDetail.locator('.menu-ui-details');
  const selectItem = id => inspectBagGear(page,id);
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  await selectItem(fixture.weapon.id);
  const breakdown = itemDetail.locator('[data-equipment-breakdown]');
  await expect(itemFacts).toContainText('Craftsmanship');
  await expect(itemFacts).toContainText('Material');
  await breakdown.locator('summary').click();
  await expect(itemFacts).toContainText(`+${fixture.weapon.stats.dmg}% weapon damage`);
  await expect(breakdown).toContainText('Base');
  await expect(breakdown).toContainText('Slaying');
  await screenshot(page, info, 'equipment-breakdown');
  const comparison = itemDetail.locator('[data-equipment-comparison]');
  await expect(comparison.getByRole('columnheader')).toHaveText(['Measure','Current','Proposed','Change']);
  for(const measure of ['Expected damage per query','Combat DPS']){
    const values=comparison.getByRole('row',{name:new RegExp(measure)}).getByRole('cell');
    await expect(values).toHaveCount(3);
    await expect(values.nth(0)).toHaveText(/^\d+\.\d$/);
    await expect(values.nth(1)).toHaveText(/^\d+\.\d$/);
    await expect(values.nth(2)).toHaveText(/^[+−]?\d+\.\d$/);
  }
  const actions = itemDetail.locator('.menu-ui-dock .menu-ui-actions');
  const equip = actions.getByRole('button',{name:'Equip',exact:true});
  const insure = actions.getByRole('button',{name:/^Insure · \d+ gold per fall$/});
  const insuranceHelp = actions.getByRole('button',{name:'How insurance works'});
  await expect(itemDetail.getByRole('button',{name:'Equip',exact:true})).toHaveCount(1);
  await expect(insure.locator('.menu-ui-icon > *')).toBeVisible();
  await expect(insuranceHelp).toBeVisible();
  const viewport=page.viewportSize();
  if(info.project.use.isMobile)await page.setViewportSize({width:320,height:650});
  await expect.poll(async()=>{
    const [equipBox,insureBox,helpBox]=await Promise.all([equip.boundingBox(),insure.boundingBox(),insuranceHelp.boundingBox()]);
    const centers=[equipBox,insureBox,helpBox].map(box=>box.y+box.height/2);
    return Math.max(...centers)-Math.min(...centers)<2&&
      equipBox.x+equipBox.width<=insureBox.x&&insureBox.x+insureBox.width<=helpBox.x&&helpBox.x+helpBox.width<=(page.viewportSize().width);
  }).toBe(true);
  await insuranceHelp.click();
  await expect(itemDetail.getByRole('heading',{name:'Equipment insurance'})).toBeVisible();
  await expect(itemDetail).toContainText('from your bank each time you fall');
  await itemDetail.getByRole('button',{name:'Back',exact:true}).click();
  await expect(equip).toBeVisible();
  await expect(insuranceHelp).toBeFocused();
  await insure.click();
  await expect(itemDetail).toContainText('from your bank while this item is insured');
  await expect(itemDetail.getByRole('button',{name:'Confirm',exact:true})).toBeEnabled();
  await itemDetail.getByRole('button',{name:'Back',exact:true}).click();
  await expect(insure).toBeFocused();
  if(info.project.use.isMobile)await page.setViewportSize(viewport);
  const strength = comparison.locator('[data-equipment-strength]');
  await expect(strength).toContainText(/(?:\d+\.\d% (?:more|less)|Same) damage per second · (?:[+−])?\d+\.\d DPS/);
  await expect(itemFacts).toContainText(`+${fixture.weapon.stats.slaying}% damage to undead`);
  await expect(comparison.getByRole('button')).toHaveCount(0);
  await comparison.evaluate(section => section.scrollIntoView({ block: 'start' }));
  await screenshot(page, info, 'equipment-comparison');
  await selectItem(fixture.fiery.id);
  const fire = fixture.fiery.stats.embers;
  await expect(itemFacts).toContainText(`+${fire * 1.5}% fire damage to frost creatures and +${fire * 0.5}% to fire creatures.`);
  await expect(itemFacts).not.toContainText('damage to undead');
  await screenshot(page, info, 'equipment-embers');
  await selectItem(fixture.armor.id);
  await expect(itemDetail.locator('[data-equipment-mitigation]').getByRole('row',{name:/Physical damage/}).getByRole('cell')).toHaveCount(3);
  await expect(itemDetail.locator('[data-equipment-mitigation]')).toContainText('60%');

  await closeRegisteredPage(itemDetail);
  const inspected=nativeBag(page).locator('[data-bag-inspected]');
  await expect(inspected).toHaveAttribute('data-id',fixture.armor.id);
  await expect(inspected).toBeFocused();
  await closeRegisteredPage(nativeBag(page));
  await approachBench(page);
  const bench = registeredPage(page, 'profession.workbench');
  const list = registeredPage(page, 'profession.enchant');
  const offer = registeredPage(page, 'profession.enchant.preview');
  const subject = fixture.weapon.id + ':' + fixture.enchantment;
  await registeredAction(bench, 'enchant').click();
  await registeredAction(list, 'inspect', subject).click();
  const confirmation = registeredAction(offer, 'run', subject);
  await expect(confirmation).toBeEnabled();
  await expect(offer).toContainText('35 gold');
  await expect(offer).toContainText('2 Salt Crystal');
  await screenshot(page, info, 'equipment-enchanting');
  const current = () => page.evaluate(id => {
    const state = Dev.snapshot().hero;
    return { gold: state.gold, materials: state.mats[1], enchanted: state.inv.find(item => item.id === id) };
  }, fixture.weapon.id);
  const before = await current();
  await confirmation.evaluate(button => {
    __bw.S.mats[1] = 1;
    button.click();
  });
  await expect(page.locator('#toast [role=status]')).toHaveText('The requirements changed. Review this again.');
  expect(await current()).toEqual({ ...before, materials: 1 });
  await offer.getByRole('button', { name: 'Back', exact: true }).click();
  await page.evaluate(() => { __bw.S.mats[1] = 10; });
  await registeredAction(list, 'inspect', subject).click();
  await expect(confirmation).toBeEnabled();
  await confirmation.evaluate(button => {
    button.click();
    button.click();
  });
  await expect.poll(() => page.evaluate(() => __bw.S.gold)).toBe(65);
  const result = await current();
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

  const bench = registeredPage(page, 'profession.workbench');
  const materials = registeredPage(page, 'profession.materials');
  const recipe = registeredPage(page, 'profession.recipe');
  const result = page.locator('#enc');
  for (const [slot, name, roll, remainder] of [
    ['ring', / Ring of (?:the Purse|Study|Fortune)$/, .01, 14],
    ['charm', / Amulet of (?:the Purse|Study|Fortune)$/, .02, 8],
  ]) {
    if (await recipe.isVisible()) await recipe.getByRole('button',{name:'Back',exact:true}).click();
    if (!await bench.isVisible()) await approachBench(page);
    await selectRegisteredSection(bench, 'equipment', 'section');
    await registeredAction(bench, 'materials').click();
    await registeredAction(materials, 'select', 'slot:' + slot).click();
    await materials.getByRole('button',{name:'Back',exact:true}).click();
    await registeredAction(bench, 'inspect', 'uncommon').click();
    await registeredAction(recipe, 'run', 'uncommon').click();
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

test('profession wells paint the actual starter pole and both lures', async ({page}, info) => {
  if (info.project.use.isMobile) await page.setViewportSize({width: 390, height: 720});
  await open(page);
  await page.evaluate(() => {
    const context = {actor: __bw.S, worldId: __bw.A.world};
    if (!ProfessionInventory.view(context.actor, context.worldId, 'fishing').tier) {
      const grant = ProfessionInventory.quote(context, {kind:'grant', kitId:'fishing'});
      if (!ProfessionInventory.apply(context, grant).ok) throw Error('Could not grant the starter tackle.');
    }
    const item = {catchId:'catch-314', id:'fish-channel-herring', massMg:301234, consignment:false};
    const catchRef = {store:'catch', id:item.catchId};
    const addition = ProfessionInventory.quote(context, {kind:'add', ref:catchRef, count:1, item});
    if (!ProfessionInventory.apply(context, addition).ok) throw Error('Could not add a catch.');
    const bait = {store:'farmGoods', id:'specimen:fish-three-spined-stickleback'};
    context.actor.farmGoods = {...context.actor.farmGoods, [bait.id]:2};
    if (!ProfessionInventory.select({...context, sharedRefs:[bait]}, 'fishing', 'bait', bait).ok) {
      throw Error('Could not set shared bait.');
    }
    __bw.save();
  });
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  await registeredAction(nativeBag(page), 'bag.openKit', 'fishing').click();
  const kit = registeredPage(page, 'bag.kit');
  const tackle = kit.locator('[data-inventory-group="poles"], [data-inventory-group="lures"]');
  const occupied = tackle.locator('[data-inventory-empty="false"]');
  const art = occupied.locator('.menu-inventory-art img');
  await expect(occupied).toHaveCount(3);
  await expect(art).toHaveCount(3);
  const paintedPaths = images => images.evaluateAll(async panels => Promise.all(panels.map(async image => {
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 36;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, 36, 36);
    const pixels = ctx.getImageData(0, 0, 36, 36).data;
    if (!pixels.some((channel, index) => index % 4 === 3 && channel > 32)) return null;
    return image.getAttribute('src');
  })));
  expect(await paintedPaths(art)).toEqual([
    'art/fishing/gear/starter-pole.png', 'art/fishing/gear/plain.png', 'art/fishing/gear/spinner.png'
  ]);
  const catchArt = kit.locator('[data-inventory-group="catch"] [data-inventory-empty="false"] img');
  await expect(catchArt).toHaveCount(1);
  expect(await paintedPaths(catchArt)).toEqual(['art/fishing/channel-herring.png']);
  const baitArt = kit.locator('[data-inventory-group="bait"] img');
  await expect(baitArt).toHaveCount(1);
  expect(await paintedPaths(baitArt)).toEqual(['art/field-guide/fish.three-spined-stickleback.webp']);
  for (const image of await art.all()) {
    await expect(image).toBeInViewport({ratio: 1});
  }
  const catches = kit.locator('[data-inventory-group="catch"] [data-inventory-empty="true"]');
  expect(await catches.count()).toBeGreaterThan(0);
  await expect(catches.locator('img, svg, canvas, .ico')).toHaveCount(0);
  await expect(kit.locator('.menu-ui-summary')).toBeHidden();
  await expect(kit.locator('[data-menu-row="fishing"]')).toContainText('100 gold at Bookseller');
  await expect(kit.getByRole('button', {name: /Fishing Waters/})).toHaveCount(0);
  await screenshot(page, info, 'starter-tackle-art');
});

test('occupied field, taming and workshop wells keep their real tool and stock art', async ({page}, info) => {
  if (info.project.use.isMobile) await page.setViewportSize({width:390,height:720});
  await open(page);
  await page.evaluate(() => {
    const context = {actor: __bw.S, worldId: __bw.A.world};
    const tools = {
      field: {...FarmField.tools.hoe, kitId:'field', group:'tools'},
      taming: {...FarmField.tools.crook, kitId:'taming', group:'tools'},
      alchemy: WorkshopKits.starterTool('alchemy'),
      crafting: WorkshopKits.starterTool('crafting')
    };
    for (const [kitId, tool] of Object.entries(tools)) {
      if (ProfessionInventory.view(context.actor, context.worldId, kitId).tier) continue;
      const grant = ProfessionInventory.quote(context, {kind:'grant', kitId, tool});
      if (!ProfessionInventory.apply(context, grant).ok) throw Error('Could not grant ' + kitId);
    }
    context.actor.farmGoods = {'crop:oats':2, 'specimen:plant-bladderwrack':1};
    context.actor.tonics = 2;
    context.actor.mats[1] = 2;
    __bw.save();
  });
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  const cases = [
    {id:'field', name:/^Hoe/, tool:'.field-hoe-icon', stock:/Oat bundle/, art:'art/field-guide/plant.oats.webp'},
    {id:'taming', name:/Shepherd’s crook/, tool:'.field-tool-mark', stock:/Oat bundle/, art:'art/field-guide/plant.oats.webp'},
    {id:'alchemy', name:/Brewing mortar/, tool:'.ico:not(.none)', stock:/Bladderwrack/, art:'art/field-guide/plant.bladderwrack.webp', shared:true},
    {id:'crafting', name:/Trade hammer/, tool:'.ico:not(.none)', stock:/Salt Crystal/, art:null, shared:true}
  ];
  const kit = registeredPage(page, 'bag.kit');
  for (const entry of cases) {
    const launch = registeredAction(nativeBag(page), 'bag.openKit', entry.id);
    if (['alchemy','crafting'].includes(entry.id)) {
      const caseImage = launch.locator('img');
      await expect(caseImage).toHaveAttribute('src', 'art/workshop/' + entry.id + '-1.png');
      await caseImage.evaluate(image => image.decode());
    }
    await launch.click();
    const tools = kit.locator('[data-inventory-group="tools"]');
    const supplies = kit.locator(entry.shared ? '[data-inventory-group="shared"]' : '[data-inventory-group="supplies"]');
    await expect(tools.getByRole('button',{name:entry.name}).locator(entry.tool)).toBeVisible();
    if (entry.shared) {
      await expect(supplies.locator('[data-inventory-empty="true"]')).toHaveCount(0);
      const stock = kit.locator('[data-inventory-group="supplies"]');
      await expect(stock.locator('[data-inventory-empty="false"]')).toHaveCount(entry.id === 'alchemy' ? 1 : 0);
    }
    const supplyArt = supplies.getByRole('button',{name:entry.stock}).locator('.menu-inventory-art');
    if (entry.art) {
      const image = supplyArt.locator('img');
      await expect(image).toHaveAttribute('src',entry.art);
      await image.evaluate(picture => picture.decode());
    } else await expect(supplyArt.locator('.ico:not(.none)')).toBeVisible();
    await screenshot(page, info, 'occupied-kit-' + entry.id);
    await kit.getByRole('button',{name:'Back',exact:true}).click();
    await expect(launch).toBeFocused();
  }
});

test('dragging spare equipment onto the paperdoll equips it through the bag rules',async({page},info)=>{
  await open(page);
  const item=await page.evaluate(()=>Dev.grant({slot:'feet',equip:false}));
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  const gear=page.locator('[data-inventory-group="gear"] [data-id="'+item.id+'"]');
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
  const loot = registeredPage(page, 'loot');
  const takeDye = loot.getByRole('button',{name:/^Ember glow dye.*Weight 4\.59 oz total · 2\.29 oz each$/});
  await expect(takeDye).toHaveAttribute('data-menu-action','loot.take');
  expect(await page.evaluate(()=>__bw.S.dyes?.ember||0)).toBe(0);
  await takeDye.click();
  await expect.poll(() => page.evaluate(()=>__bw.S.dyes?.ember)).toBe(2);
  await expect(loot).toHaveCount(0);
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  const items = nativeBag(page).getByRole('region',{name:'Items',exact:true});
  await expect(items.getByRole('button',{name:/Bandages/})).toBeVisible();
  await expect(items.getByRole('button',{name:'Named rare collection'})).toBeVisible();
  await expect(items.getByRole('heading',{name:'Items',exact:true})).toHaveCount(1);
  const dye = registeredAction(items, 'bag.inspect', JSON.stringify(['items','dye','ember']));
  await expect(dye).toHaveAccessibleName('Ember glow dye · Quantity 2');
  await dye.click();
  const item = bagItem(page);
  await expect(item.getByRole('heading',{name:'Ember glow dye',exact:true})).toBeVisible();
  await item.getByRole('button',{name:'Use on clothing',exact:true}).click();
  await expect(item).toContainText('Use one vial of Ember glow dye on your clothing?');
  expect(await page.evaluate(()=>__bw.S.dyes.ember)).toBe(2);
  await item.getByRole('button',{name:'Confirm',exact:true}).click();
  await expect(item.locator('.menu-ui-summary')).toHaveText('Quantity 1');
  await item.getByRole('button',{name:'Back',exact:true}).click();
  await expect(dye).toHaveAccessibleName('Ember glow dye · Quantity 1');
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
    const {map,movementClear} = Scene.debug();
    const approach = [[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy]) => [vendor.x+dx,vendor.y+dy])
      .find(([x,y]) => !map.solid[y*map.w+x] && !map.occ.has(y*map.w+x) && movementClear(x,y,vendor.x,vendor.y));
    if (!approach) throw Error('No clear stallkeeper approach');
    Dev.teleport({region:1,x:approach[0],y:approach[1]});
    const gear = __bw.makeItem('common',1,'weapon','fencing',{source:'shop'});
    __bw.S.stall = {r:1,n:0,stock:[gear]};
    __bw.HOST.interact(vendor);
  });
  const state = () => page.evaluate(() => ({
    gold:__bw.S.gold, gear:__bw.S.inv.map(item => item.id),
    stock:__bw.S.stall.stock.map(item => item.id), weapon:__bw.S.eq.weapon,
  }));
  const press = control => info.project.use.hasTouch ? control.tap() : control.click();
  const shop = registeredPage(page, 'shop.stallkeeper');
  const detail = registeredPage(page, 'market.details');
  const {id: identity, name} = await page.evaluate(()=>__bw.S.stall.stock[0]);
  const row = shop.locator('[data-menu-row='+JSON.stringify(identity)+']');
  const inspect = registeredAction(row, 'details', identity);
  const pick = registeredAction(row, 'toggle', identity);
  await expect(shop).toBeVisible();
  await expect(inspect.locator('.menu-ui-icon > *')).toBeVisible();
  const buy = registeredAction(shop, 'submit');
  const amount = shop.locator('.menu-ui-dock-amount .menu-ui-amount-value');
  const before = await state();
  await press(inspect);
  await expect(detail.getByRole('heading',{name,exact:true})).toBeVisible();
  const facts = await detail.locator('.menu-ui-details').textContent();
  await expect(detail).toContainText('Weight');
  await screenshot(page, info, 'inspect-market-gear');
  await press(detail.getByRole('button',{name:'Back',exact:true}));
  await expect(inspect).toBeFocused();
  await press(pick);
  await expect(buy).toBeDisabled();
  await press(registeredAction(shop, 'clear'));
  expect(await state()).toEqual(before);
  await closeRegisteredPage(shop);
  await page.evaluate(() => {
    Dev.resources({gold:100000});
    __bw.HOST.interact(Scene.find(e => e.kind==='stallkeep' && e.r===1));
  });
  await press(pick);
  const cost = Number((await amount.innerText()).match(/\d+/)[0]);
  await press(buy);
  await expect.poll(async()=>(await state()).gold).toBe(100000-cost);
  const after = await state();
  expect(after.gold).toBe(100000-cost);
  expect(after.gear.filter(id => id===identity)).toHaveLength(1);
  expect(after.stock).not.toContain(identity);
  expect(after.weapon).toBe(before.weapon);

  await selectRegisteredSection(shop, 'sell', 'section');
  await press(inspect);
  await expect(detail.getByRole('heading',{name,exact:true})).toBeVisible();
  await expect(detail.locator('.menu-ui-details')).toHaveText(facts);
  await press(detail.getByRole('button',{name:'Back',exact:true}));
  await press(pick);
  await press(registeredAction(shop, 'clear'));
  expect(await state()).toEqual(after);
  await press(pick);
  const proceeds = Number((await amount.innerText()).match(/\d+/)[0]);
  await press(registeredAction(shop, 'review-sale'));
  const saleReview = registeredPage(page, 'market.sale-review');
  await expect(saleReview.getByRole('heading', {name:'Review sale', exact:true})).toBeVisible();
  await expect(saleReview.locator('[data-menu-row] .menu-ui-row-label')).toHaveText([name]);
  await expect(saleReview.locator('.menu-ui-dock-amount')).toHaveAttribute(
    'aria-label', '+'+proceeds.toLocaleString('en-US')+' gold'
  );
  expect(await state()).toEqual(after);
  const confirm = registeredAction(saleReview, 'confirm-sale');
  await expect(confirm).toBeEnabled();
  await confirm.evaluate(button => {
    button.click();
    button.click();
  });
  await expect.poll(state).toEqual({
    ...after, gold:after.gold+proceeds, gear:after.gear.filter(id => id!==identity),
  });
  expect((await state()).gold).toBe(after.gold+proceeds);
  expect(errors).toEqual([]);
});

test('item weights appear before equipping, buying, storing and taking loot', async ({page}, info) => {
  if (info.project.name.startsWith('phone')) await page.setViewportSize({width:390,height:720});
  const errors = observeErrors(page);
  await open(page);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  const settings = registeredPage(page,'settings');
  const weightUnits = settings.getByRole('combobox',{name:'Weight units',exact:true});
  await weightUnits.selectOption('metric');
  await expect(weightUnits).toHaveValue('metric');
  await closeRegisteredPage(settings);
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
    const mg=ItemMass.measureMg({store:'inv',value:weapon});
    const specimen = ItemMass.measure({store:'farmGoods',key:'specimen:fish-three-spined-stickleback'});
    if (!specimen?.estimated) throw Error('The bait specimen should have estimated mass.');
    return {weapon,unknown,slotCount:previousCount+3,weight:'Weight '+ItemMass.formatMg(mg,'metric'),
      specimenWeight:'Estimated weight '+ItemMass.formatMg(specimen.mg,'metric')};
  });

  const bag = () => page.getByRole('button',{name:'Bag',exact:true}).click();
  await bag();
  const capacity=nativeBag(page).locator('.menu-ui-capacity');
  const caption=new RegExp(fixture.slotCount+' of 60 (?:gear |inventory )?slots used');
  await expect(capacity).toHaveAccessibleName(caption);
  await expect(capacity).toBeEnabled();
  await screenshot(page,info,'bag-capacity-caption');
  const item = bagItem(page);
  const backToBag = () => item.getByRole('button',{name:'Back',exact:true}).click();
  const selectGear = id => nativeBag(page).locator('.menu-inventory-slot[data-id='+JSON.stringify(id)+']').click();
  await selectGear(fixture.weapon.id);
  await expect(item.locator('.menu-ui-details')).toContainText(fixture.weight);
  const equip = item.getByRole('button',{name:'Equip',exact:true});
  await expect(equip).toBeVisible();
  await screenshot(page,info,'item-weight-gear');
  await equip.click();
  await expect.poll(() => page.evaluate(()=>__bw.S.eq.weapon)).toBe(fixture.weapon.id);
  if(await item.isVisible())await backToBag();
  await expect(capacity).toHaveAccessibleName(caption);
  await nativeBag(page).locator('[data-gear-slot=weapon]').click();
  await expect(item.locator('.menu-ui-summary')).toHaveText('Equipped');
  await backToBag();

  await selectGear(fixture.unknown.id);
  await expect(item.locator('.menu-ui-details')).toContainText('Weight unknown');
  await backToBag();
  await nativeBag(page).getByRole('button',{name:/^Healing Draught/}).click();
  await expect(item.locator('.menu-ui-details')).toContainText('Weight 750 g total · 250 g each');
  await screenshot(page,info,'item-weight-supply');
  await backToBag();
  const farmStack = key => registeredAction(nativeBag(page),'bag.inspect',JSON.stringify(['items','farm',key]));
  await farmStack('seed:oats').click();
  await expect(item.locator('.menu-ui-details')).toHaveText('Weight 42 g total · 6 g each');
  await backToBag();
  await expect(farmStack('seed:oats')).toBeFocused();
  await farmStack('specimen:fish-three-spined-stickleback').click();
  await expect(item.locator('.menu-ui-details')).toHaveText(fixture.specimenWeight);
  await backToBag();

  await closeRegisteredPage(nativeBag(page));
  const healer = await page.evaluate(() => {
    Dev.teleport({region:1});
    const healer = Scene.ents().find(e=>e.r===1&&e.kind==='healer');
    if (!healer) return false;
    const {map,movementClear}=Scene.debug();
    const at=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy])=>[healer.x+dx,healer.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,healer.x,healer.y));
    if(!at)return false;
    Scene.hop(...at);
    __bw.S.gold = Math.max(__bw.S.gold, 19);
    __bw.HOST.interact(healer);
    return true;
  });
  expect(healer,'Tallyport healer fixture').toBe(true);
  const townShop = registeredPage(page,'shop.healer');
  const bandages = registeredAction(townShop,'toggle','town-bandages');
  const draught = registeredAction(townShop,'toggle','town-draught');
  await expect(draught).toHaveAccessibleName(/Weight 250 g/);
  await expect(bandages).toHaveAccessibleName(/Weight 30 g/);
  await screenshot(page,info,'item-weight-shop');
  await selectRegisteredSection(townShop,'services','section');
  const service = townShop.getByRole('button',{name:/^Bind my wounds/});
  await expect(service).toBeVisible();
  await expect(service.locator('..')).not.toContainText(/\bWeight\b/);
  await selectRegisteredSection(townShop,'buy','section');

  const supplies = () => page.evaluate(()=>({gold:__bw.S.gold,bandages:__bw.S.bandages,tonics:__bw.S.tonics}));
  const before = await supplies();
  await draught.click();
  await bandages.click();
  const more = registeredAction(townShop,'increase','town-bandages');
  const less = registeredAction(townShop,'decrease','town-bandages');
  await more.click();
  const openReview = registeredAction(townShop,'review-purchase');
  const review = registeredPage(page,'shop.healer.review');
  await openReview.click();
  await expect(review.locator('[data-menu-row="town-bandages"] .menu-ui-count')).toHaveText('2');
  await expect(review.locator('.menu-ui-dock-amount')).toHaveAttribute('aria-label', /12 gold/);
  await review.getByRole('button',{name:'Back',exact:true}).click();
  expect(await supplies()).toEqual(before);
  await registeredAction(townShop,'max','town-bandages').click();
  await expect(more).toBeDisabled();
  await less.click();
  await expect(more).toBeEnabled();
  await registeredAction(townShop,'clear').click();
  await draught.click();
  await bandages.click();
  await openReview.click();
  await expect(review.locator('[data-menu-row="town-bandages"] .menu-ui-count')).toHaveText('1');
  await expect(review).toContainText('Healing Draught');
  await expect(review.locator('.menu-ui-dock-amount')).toHaveAttribute('aria-label', /11 gold/);
  await review.getByRole('button',{name:'Back',exact:true}).click();
  expect(await supplies()).toEqual(before);
  await expect(openReview).toBeFocused();
  await openReview.click();
  await registeredAction(review,'confirm-purchase').click();
  await expect.poll(supplies).toEqual({gold:before.gold-11,bandages:before.bandages+1,tonics:before.tonics+1});
  await closeRegisteredPage(townShop);

  const drop = await page.evaluate(() => {
    const [x,y]=Scene.pos();
    const item=__bw.makeItem('common',1,'shield');
    const sword = __bw.makeItem('common', 1, 'weapon', 'swords');
    const blade = EquipmentRules.applyEnchantment(sword, 'embers', {circle:1, gold:35, mats:{1:2}}).item;
    const loot={gold:6,mats:{2:2},dyes:{ember:2},items:[item,blade]};
    __bw.HOST.interact(Scene.remains(x,y,loot,300,'Item weight loot'));
    return { ...item, blade };
  });
  const loot = registeredPage(page,'loot');
  const lootItem = registeredPage(page,'loot.item');
  const backToLoot = lootItem.getByRole('button',{name:'Back',exact:true});
  const inspectDrop = loot.locator('button[data-menu-action="loot.inspect"]').filter({hasText:drop.name});
  await inspectDrop.click();
  await expect(lootItem.getByRole('heading',{name:drop.name,exact:true})).toBeVisible();
  const mitigation = lootItem.locator('[data-equipment-mitigation]');
  await expect(mitigation.getByRole('columnheader')).toHaveText(['Measure','Current','Proposed','Change']);
  for (const label of ['Physical damage', 'Magical damage']) {
    await expect(mitigation.getByRole('row',{name:new RegExp(label)}).getByRole('cell'))
      .toHaveText([/^\d+%$/, /^\d+%$/, /^[+−]?\d+%$/]);
  }
  await expect(lootItem).toContainText('Craftsmanship');
  await expect(lootItem).toContainText('Weight');
  expect(await page.evaluate(id => __bw.S.inv.some(it => it.id===id),drop.id)).toBe(false);
  await backToLoot.click();
  await expect(inspectDrop).toBeFocused();
  await inspectDrop.click();
  await lootItem.getByRole('button',{name:'Take',exact:true}).click();
  await expect.poll(() => page.evaluate(id => __bw.S.inv.filter(it => it.id===id).length,drop.id)).toBe(1);
  if (await lootItem.isVisible()) await backToLoot.click();
  const inspectBlade = loot.locator('button[data-menu-action="loot.inspect"]').filter({hasText:drop.blade.name});
  await inspectBlade.click();
  const comparison = lootItem.locator('[data-equipment-comparison]');
  for (const label of ['Expected damage per query', 'Combat DPS', 'Chance per strike', 'Strikes per query']) {
    await expect(comparison.getByRole('row',{name:new RegExp(label)}).getByRole('cell')).toHaveCount(3);
  }
  const embers = drop.blade.stats.embers;
  await expect(lootItem).toContainText('+' + embers * 1.5 + '% fire damage to frost creatures');
  await expect(lootItem).toContainText('+' + embers * .5 + '% to fire creatures.');
  const breakdown = lootItem.locator('[data-equipment-breakdown]');
  await breakdown.locator('summary').click();
  await expect(breakdown).toContainText('Base');
  await expect(breakdown).toContainText('Embers');
  await expect(lootItem.getByRole('button',{name:'Equip',exact:true})).toHaveCount(0);
  await backToLoot.click();
  await expect(inspectBlade).toBeFocused();
  expect(await page.evaluate(id => __bw.S.inv.some(it => it.id===id),drop.blade.id)).toBe(false);
  const dye = loot.getByRole('button',{name:/^Ember glow dye/});
  await expect(loot.getByRole('button',{name:/^Gold/})).toHaveAccessibleName(/Weight 48 g/);
  await expect(loot.getByRole('button',{name:/^Bog Iron/})).toHaveAccessibleName(/Weight 1\.8 kg/);
  await expect(dye).toHaveAccessibleName(/Weight 130 g total · 65 g each/);
  await screenshot(page,info,'item-weight-loot');
  await dye.click();
  await expect.poll(() => page.evaluate(()=>__bw.S.dyes.ember)).toBe(2);
  await closeRegisteredPage(loot);

  const bankWeight = await page.evaluate(() => {
    const shield={id:'bank-legacy-shield',name:'Wooden Shield',slot:'shield',stats:{def:3},ic:'shield_1',rarity:'common'};
    __bw.S.bank.items.push(shield);
    const banker = Scene.ents().find(e=>e.r===1&&e.kind==='banker');
    const {map,movementClear}=Scene.debug();
    const at=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy])=>[banker.x+dx,banker.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,banker.x,banker.y));
    if(!at)throw Error('No clear tile beside the banker');
    Scene.hop(...at);
    __bw.HOST.interact(banker);
    return ItemMass.formatMg(ItemMass.measureMg({store:'inv',value:shield}),'metric');
  });
  const bank = registeredPage(page, 'services.bank');
  const row = registeredAction(bank, 'bank-select', 'gear:bank-legacy-shield');
  await expect(row).toHaveAccessibleName('Wooden Shield · '+bankWeight);
  await screenshot(page,info,'item-weight-bank');
  await row.click();
  await registeredAction(bank, 'withdraw').click();
  await expect.poll(() => page.evaluate(()=>__bw.S.inv.some(it=>it.id==='bank-legacy-shield'))).toBe(true);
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
  await press(page.getByRole('button',{name:'Bag',exact:true}));
  const worn=nativeBag(page).locator('[data-gear-slot=feet]');
  const drop=nativeBag(page).locator('[data-inventory-group="gear"]');
  const inventoryGeometry=()=>page.locator('.menu-inventory').evaluate(panel=>{
    const doll=panel.querySelector('.menu-inventory-doll').getBoundingClientRect();
    const gear=panel.querySelector('[data-inventory-group=gear] .menu-inventory-grid');
    const items=panel.querySelector('[data-inventory-group=items] .menu-inventory-grid');
    const wornSlots=Array.from(panel.querySelectorAll('[data-gear-slot]'));
    return {
      slots:wornSlots.length, fullyVisible:wornSlots.every(node=>{
        const box=node.getBoundingClientRect();
        return box.height>=44&&box.top>=doll.top-1&&box.bottom<=doll.bottom+1;
      }),
      equalHeight:Math.abs(gear.clientHeight-items.clientHeight)<=1,
      independentlyScrollable:[gear,items].every(grid=>getComputedStyle(grid).overflowY==='auto')
    };
  });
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
  expect(await inventoryGeometry()).toEqual({slots:10,fullyVisible:true,equalHeight:true,independentlyScrollable:true});
  await screenshot(page,info,'shared-gear-'+(mobile?'portrait':'desktop'));
  if(mobile)await page.setViewportSize({width:720,height:390});
  await expect(worn).toBeVisible();
  if(mobile){
    await expect.poll(()=>page.evaluate(()=>
      matchMedia('(width: 720px) and (height: 390px) and (orientation: landscape)').matches
    )).toBe(true);
    await expect.poll(async()=>(await visibleDoll()).width).toBeGreaterThanOrEqual(140);
  }
  await expect.poll(async()=>(await visibleDoll()).visibleHeight).toBeGreaterThan(110);
  const destinations=await page.locator('[data-gear-slot]').evaluateAll(buttons=>{
    const viewport=document.querySelector('.menu-inventory-doll').getBoundingClientRect();
    return buttons.every(button=>{
      const box=button.getBoundingClientRect();
      return box.top>=viewport.top-1&&box.bottom<=viewport.bottom+1;
    });
  });
  expect(destinations).toBe(true);
  expect(await inventoryGeometry()).toEqual({slots:10,fullyVisible:true,equalHeight:true,independentlyScrollable:true});
  const box=await worn.boundingBox();
  const grid=drop.locator('.menu-inventory-grid');
  await expect(grid).toBeVisible();
  const inventory=await grid.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(inventory.x+inventory.width/2,inventory.y+inventory.height/2,{steps:12});
  await expect(drop).toHaveClass(/gear-drop-slot/);
  await expect(drop).toHaveClass(/gear-drop-hover/);
  await page.mouse.up();
  await expect(worn).not.toHaveAttribute('data-id',boots.id);
  await expect(worn).toHaveAccessibleName('Feet: Empty');
  await expect(page.locator('.bag-paperdoll .cell.empty :is(.ico, img, svg)')).toHaveCount(0);
  await expect(grid.locator('.menu-inventory-slot[data-id='+JSON.stringify(boots.id)+']')).toHaveCount(1);
  expect(await bagOwnsBoots()).toBe(1);
  expect(await page.evaluate(()=>__bw.S.eq.feet ?? null)).toBeNull();
  await expect(page.locator('.gear-drag-preview')).toHaveCount(0);
  if(mobile)await screenshot(page,info,'shared-gear-landscape');
  await closeRegisteredPage(nativeBag(page));

  await page.evaluate(()=>{
    const {S,makeItem,render}=__bw;
    while(S.inv.length<60) S.inv.push(makeItem('common',1,'feet'));
    for(let circle=1;circle<=8;circle++) S.mats[circle]=1;
    S.farmGoods ??= {};
    for(const crop of ['oats','barley','carrot','clover','duskflower','glassbell','pear','silverthorn']){
      S.farmGoods['seed:'+crop]=1;
      S.farmGoods['crop:'+crop]=1;
    }
    render();
  });
  await press(page.getByRole('button',{name:'Bag',exact:true}));
  const full = nativeBag(page).locator('.menu-ui-capacity');
  await expect(full).toHaveAccessibleName(/60 of 60 (?:gear |inventory )?slots used/);
  const fullBag = () => nativeBag(page).locator('.menu-inventory').evaluate(panel=>{
    const groups = ['gear','items'].map(id=>panel.querySelector('[data-inventory-group='+id+'] .menu-inventory-grid'));
    return {
      gearOverflow: groups[0].scrollHeight>groups[0].clientHeight,
      itemsOverflow: groups[1].scrollHeight>groups[1].clientHeight,
      emptyWells: groups.map(group=>group.querySelectorAll('[data-inventory-empty="true"]').length)
    };
  });
  for(const viewport of mobile ? [{width:390,height:720},{width:720,height:390}] : [page.viewportSize()]){
    await page.setViewportSize(viewport);
    await expect.poll(inventoryGeometry).toEqual({slots:10,fullyVisible:true,equalHeight:true,independentlyScrollable:true});
    await expect.poll(fullBag).toMatchObject(mobile ?
      {gearOverflow:true,itemsOverflow:true,emptyWells:[0,0]} : {emptyWells:[0,0]});
    await expect(nativeBag(page).getByRole('heading',{name:'Profession kits',exact:true})).toBeInViewport();
    await screenshot(page,info,'shared-full-bag-'+viewport.width);
  }
  await full.click();
  const breakdown = registeredPage(page,'bag.capacity');
  await expect(breakdown.getByRole('heading',{name:'Inventory capacity',exact:true})).toBeVisible();
  await expect(breakdown).toContainText('60 of 60 slots used');
  for(const label of ['Worn','Unworn','Trophies']) await expect(breakdown).toContainText(label);
  await breakdown.getByRole('button',{name:'Back',exact:true}).click();
  await expect(full).toBeFocused();
  const tonic = nativeBag(page).getByRole('button',{name:/^Healing Draught/});
  await tonic.click();
  await expect(bagItem(page)).toContainText('Weight');
  await bagItem(page).getByRole('button',{name:'Back',exact:true}).click();
  await closeRegisteredPage(nativeBag(page));

  if(mobile)await page.setViewportSize({width:390,height:720});
  await press(page.locator('#hud [data-a=progression]'));
  const character=registeredPage(page,'character');
  const detail=registeredPage(page,'character.detail');
  const review=registeredPage(page,'character.review');
  const row=registeredAction(character,'character.inspect','swords');
  const plus=registeredAction(detail,'character.command','add-point');
  const minus=registeredAction(detail,'character.command','remove-point');
  const rank=()=>page.evaluate(()=>__bw.S.sk.swords||0);
  const before=await rank();
  const budgets=await page.evaluate(()=>CharacterLevels.view(__bw.S));
  const budget=character.locator('[data-menu-section=skills] .menu-ui-point-budget');
  const attributes=character.locator('[data-menu-section=attributes] .menu-ui-point-budget');
  await expect(page.locator('#hud [data-a=progression]')).toHaveClass(/points-available/);
  const reviewAction=character.getByRole('button',{name:'Review changes',exact:true});
  const back=()=>press(detail.getByRole('button',{name:'Back',exact:true}));
  await expect(budget).toHaveText(budgets.skill.unspent+' available');
  await expect(attributes).toHaveText(budgets.stat.unspent+' available');
  await selectRegisteredSection(character,'attributes','character.section');
  await expect(attributes).toBeVisible();
  await expect(attributes).toHaveText(budgets.stat.unspent+' available');
  await selectRegisteredSection(character,'skills','character.section');
  await press(row);
  await press(plus);
  await expect(detail).toContainText('1 staged');
  await back();
  await expect(row.locator('.menu-ui-count')).toHaveText(String(before+1));
  await expect(row.locator('.menu-ui-row-note')).toHaveText('+1');
  await expect(budget).toHaveText((budgets.skill.unspent-1)+' available');
  await expect(attributes).toHaveText(budgets.stat.unspent+' available');
  expect(await rank()).toBe(before);
  await screenshot(page,info,'shared-allocation-draft');
  await press(row);
  await press(minus);
  await back();
  await expect(reviewAction).toHaveCount(0);
  await press(row);
  await press(plus);
  await back();
  await press(registeredAction(character,'character.command','reset-points'));
  await expect(reviewAction).toHaveCount(0);
  await expect(row.locator('.menu-ui-count')).toHaveText(String(before));
  await expect(row.locator('.menu-ui-row-note')).toHaveText('');
  await expect(budget).toHaveText(budgets.skill.unspent+' available');
  await press(row);
  await press(plus);
  await back();
  await press(reviewAction);
  expect(await rank()).toBe(before);
  await press(registeredAction(review,'character.command','confirm-points'));
  await expect.poll(rank).toBe(before+1);
  await expect(budget).toHaveText((budgets.skill.unspent-1)+' available');
  if(mobile){
    await page.setViewportSize({width:720,height:390});
    await expect(budget).toBeInViewport();
    await screenshot(page,info,'shared-allocation-landscape');
  }
  await closeRegisteredPage(character);
  if(mobile)await page.setViewportSize({width:390,height:720});

  await press(page.getByRole('button',{name:'Ledger',exact:true}));
  const ledger=registeredPage(page,'ledger.progress');
  const sandbox=ledger.locator('[data-registered-activity="sandbox"]');
  await selectRegisteredSection(ledger,'sandbox','ledger.section',sandbox);
  const toolbar=sandbox.locator('.sandbox-header');
  expect(await toolbar.evaluate(el=>[...el.querySelectorAll('button')].every(button=>{
    const outer=el.getBoundingClientRect(), box=button.getBoundingClientRect();
    return box.left>=outer.left&&box.right<=outer.right+1&&box.width>=44;
  }))).toBe(true);
  const browse=ledger.getByRole('button',{name:'Browse tables',exact:true});
  expect(await browse.evaluate(button=>{
    const range=document.createRange();
    range.selectNodeContents(button);
    const text=range.getBoundingClientRect(), box=button.getBoundingClientRect();
    return text.left>=box.left+2&&text.right<=box.right-2;
  })).toBe(true);
  await press(sandbox.getByRole('button',{name:'Show keys',exact:true}));
  const firstKey=sandbox.locator('.combat-query-keys').getByRole('button',{name:'q',exact:true});
  expect(await firstKey.evaluate(key=>{
    const box=key.getBoundingClientRect();
    return key.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
  })).toBe(true);
  const sql=sandbox.locator('#sql');
  await sql.fill('SELECT 42 AS proof;');
  await sql.evaluate(node=>node.setSelectionRange(7,9));
  const tables=registeredPage(page,'ledger.sandbox.tables');
  const table=registeredPage(page,'ledger.sandbox.table');
  const preview=table.locator('table');
  const showCustomers=async()=>{
    await press(browse);
    await expect(tables.getByRole('heading',{name:'Tables',exact:true})).toBeVisible();
    await press(tables.getByRole('button',{name:'customers',exact:true}));
    await expect(preview.locator('tbody tr').first()).toBeVisible();
  };
  const backToQuery=async()=>{
    await press(table.getByRole('button',{name:'Back',exact:true}));
    await press(tables.getByRole('button',{name:'Back',exact:true}));
  };
  await showCustomers();
  const rows=await preview.innerText();
  await backToQuery();
  await showCustomers();
  await expect(preview).toHaveText(rows,{useInnerText:true});
  await backToQuery();
  await expect(sql).toHaveValue('SELECT 42 AS proof;');
  expect(await sql.evaluate(node=>[node.selectionStart,node.selectionEnd])).toEqual([7,9]);
  await press(sandbox.getByRole('button',{name:'Run',exact:true}));
  await expect(page.locator('#con-out td')).toHaveText('42');
  const assertSandboxTouchKeys = async () => {
    const hitPoint = node => {
      const box = node.getBoundingClientRect();
      const x = Math.round(box.left + box.width / 2);
      const y = Math.round(box.top + box.height / 2);
      return node.contains(document.elementFromPoint(x, y)) ? {x, y} : null;
    };
    const keyboard = sandbox.locator('.combat-query-controls');
    const assertKeysReachable = async () => {
      const unreachable = await keyboard.getByRole('button').evaluateAll(buttons => {
        const point = (node) => {
          const box = node.getBoundingClientRect();
          return document.elementFromPoint(Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2));
        };
        return buttons.filter(button => !button.contains(point(button)))
          .map(button => button.getAttribute('aria-label') || button.textContent);
      });
      expect(unreachable).toEqual([]);
    };
    const tapKey = async name => {
      const key = keyboard.getByRole('button', {name, exact:true});
      const point = await key.evaluate(hitPoint);
      expect(point, name + ' has a tappable center').not.toBeNull();
      await page.touchscreen.tap(point.x, point.y);
    };
    await assertKeysReachable();
    const editorDraft = await sql.inputValue();
    await sql.evaluate(node => node.setSelectionRange(node.value.length, node.value.length));
    await tapKey('Symbols');
    await expect(keyboard.getByRole('button', {name:'Letters', exact:true})).toBeVisible();
    await assertKeysReachable();
    await tapKey('Letters');
    await tapKey('z');
    await expect(sql).toHaveValue(editorDraft + 'z');
    await tapKey('Delete last character');
    await expect(sql).toHaveValue(editorDraft);
    await tapKey('New line');
    await expect(sql).toHaveValue(editorDraft + '\n');
    await tapKey('Space');
    await expect(sql).toHaveValue(editorDraft + '\n ');
    await sql.fill(editorDraft);
  };
  if (mobile) await assertSandboxTouchKeys();
  await screenshot(page,info,'shared-sandbox-result');
  if(mobile){
    await page.setViewportSize({width:720,height:390});
    await expect(sql).toHaveValue('SELECT 42 AS proof;');
    const reset=page.getByRole('button',{name:'Reset copy'});
    const close=ledger.getByRole('button',{name:'Close',exact:true});
    await expect(reset).toBeVisible();
    const resetBox=await reset.boundingBox(), closeBox=await close.boundingBox();
    expect(resetBox.x+resetBox.width).toBeLessThanOrEqual(closeBox.x);
    const visibleResult=await page.locator('#con-out td').evaluate(node=>{
      const r=node.getBoundingClientRect();
      return node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    expect(visibleResult).toBe(true);
    await screenshot(page,info,'shared-sandbox-landscape');
    await assertSandboxTouchKeys();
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
  const travel=registeredPage(page, 'shop.travel');
  const offerPage=registeredPage(page, 'shop.offer');
  const sales=registeredPage(page, 'shop.sales');
  const mobile=info.project.use.isMobile;
  const press=locator=>mobile?locator.tap():locator.click();
  const product=registeredAction(travel, 'inspect', 'ration');
  const buy=registeredAction(offerPage, 'confirm');
  const snapshot=()=>page.evaluate(()=>({gold:__bw.S.gold,meat:__bw.S.meat,bag:__bw.S.inv.map(item=>item.id)}));
  if(mobile)await page.setViewportSize({width:390,height:720});
  await expect(travel.getByRole('heading',{name:'Wayfarer'})).toBeVisible();
  await expect(page.locator('#toast > div')).toHaveCount(0);
  await screenshot(page,info,'shared-merchant-menu');
  await press(product);
  await expect(buy).toBeDisabled();
  await screenshot(page,info,'shared-merchant-disabled');
  await press(offerPage.getByRole('button',{name:'Back',exact:true}));
  await expect(product).toBeFocused();
  await page.evaluate(()=>Dev.resources({gold:30}));
  const before=await snapshot();
  if(mobile)await page.setViewportSize({width:720,height:390});
  await press(product);
  await expect(buy).toBeEnabled();
  await screenshot(page,info,'shared-merchant-purchase');
  await buy.evaluate(button => {
    button.click();
    button.click();
  });
  await expect.poll(snapshot).toEqual({...before,gold:27,meat:(before.meat||0)+1});
  await expect(offerPage.getByRole('status')).toHaveText('Bought Trail ration for 3 gold.');
  await expect(buy).toHaveCount(0);
  await press(offerPage.getByRole('button',{name:'Back',exact:true}));
  await expect(product).toBeFocused();
  await press(registeredAction(travel, 'service', 'sell-goods'));
  const offer=sales.locator('button[data-menu-action="toggle"]').first();
  await expect(offer).toBeVisible();
  const id=await offer.getAttribute('data-menu-target');
  await press(offer);
  const review=registeredAction(sales, 'review-sale');
  const proceeds=Number((await sales.locator('.menu-ui-dock-amount .menu-ui-amount-value').innerText()).match(/\d+/)[0]);
  await press(review);
  const sale=registeredAction(registeredPage(page,'market.sale-review'),'confirm-sale');
  await sale.evaluate(button => {
    button.click();
    button.click();
  });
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
  const shop=registeredPage(page,'shop.stallkeeper');
  const suppliers=registeredPage(page,'shop.workshop-supplies');
  const rows=shop.locator('[data-menu-row]');
  const product=registeredAction(shop,'toggle',item.id);
  const mobile=info.project.use.isMobile;
  const press=locator=>mobile?locator.tap():locator.click();
  if(mobile)await page.setViewportSize({width:390,height:720});
  await expect(page.locator('#toast > div')).toHaveCount(0);
  await expect(rows).toHaveCount(8);
  for (let i=0;i<8;i++) await expect(rows.nth(i).locator('.menu-ui-icon > *')).toHaveCount(1);
  if(mobile)expect((await shop.boundingBox()).height).toBeGreaterThanOrEqual(520);
  await screenshot(page,info,'rich-merchant-'+(mobile?'portrait':'desktop'));
  if(mobile){
    await page.setViewportSize({width:720,height:390});
    const dialog=await shop.boundingBox();
    expect(dialog.height/390).toBeGreaterThanOrEqual(.84);
    expect(dialog.y).toBeGreaterThanOrEqual(0);
    const first=await rows.nth(0).boundingBox(),second=await rows.nth(1).boundingBox();
    expect(first.x).toBe(second.x);
    expect(first.y).toBeLessThan(second.y);
    await screenshot(page,info,'rich-merchant-landscape');
  }
  await selectRegisteredSection(shop,'services','section');
  await press(registeredAction(shop,'service','shop.profession-stock'));
  await expect(suppliers.locator('[data-menu-row]')).toHaveCount(4);
  for (const id of ['crafting-tier-2','alchemy-tier-2','trade-hammer','brewing-mortar']){
    await expect(registeredAction(suppliers,'inspect',id).locator('.menu-ui-icon > *')).toHaveCount(1);
  }
  await press(suppliers.getByRole('button',{name:'Back',exact:true}));
  await selectRegisteredSection(shop,'buy','section');
  await press(product);
  await expect(product).toHaveAttribute('aria-pressed','true');
  const confirm=registeredAction(shop,'submit');
  await expect(confirm).toBeEnabled();
  const amount=Number((await shop.locator('.menu-ui-dock-amount .menu-ui-amount-value').innerText()).match(/\d+/)[0]);
  await confirm.evaluate(button => {
    button.click();
    button.click();
  });
  await expect.poll(()=>page.evaluate(id=>({gold:__bw.S.gold,items:__bw.S.inv.filter(it=>it.id===id).length}),item.id))
    .toEqual({gold:500-amount,items:1});
});

test('worn equipment glyphs and labels stay centered across phone orientations',async({page},info)=>{
  await open(page);
  const equipped=await page.evaluate(()=>{
    const weapon=Dev.grant({slot:'weapon',weapon:'swords',equip:true});
    const entries=[['weapon',weapon]];
    for(const slot of ['shield','hands','feet'])entries.push([slot,Dev.grant({slot,equip:true})]);
    return Object.fromEntries(entries.map(([slot,item])=>[slot,item.name]));
  });
  const mobile=info.project.use.isMobile;
  if(mobile)await page.setViewportSize({width:390,height:720});
  await page.getByRole('button',{name:'Bag',exact:true}).click();
  await expect(page.locator('#toast > div')).toHaveCount(0);
  const worn=registeredPage(page,'bag.items').getByRole('region',{name:'Worn gear',exact:true});
  const slots=['weapon','shield','head','armor','hands','feet','cloak','ring','charm','relic'];
  async function alignment(label){
    const bag = registeredPage(page,'bag.items');
    await expect(bag.getByRole('heading',{name:'Bag',exact:true})).toHaveCount(1);
    await expect(bag.locator('.menu-inventory-bag-divider').getByRole('heading',{name:'Bag',exact:true})).toBeVisible();
    await expect(worn.getByRole('heading',{name:'Worn gear',exact:true})).toBeVisible();
    const gearGrid = bag.locator('[data-inventory-group="gear"] .menu-inventory-grid');
    const itemsGrid = bag.locator('[data-inventory-group="items"] .menu-inventory-grid');
    const [gearBounds, itemsBounds] = await Promise.all([gearGrid.boundingBox(), itemsGrid.boundingBox()]);
    expect(gearBounds.height).toBeGreaterThan(0);
    expect(Math.abs(gearBounds.height-itemsBounds.height)).toBeLessThan(2);
    await expect(bag.locator('[data-inventory-group="kits"]')).toBeInViewport({ratio:1});
    await expect(bag.locator('.menu-ui-capacity')).toBeEnabled();
    await expect(worn.locator('button[data-gear-slot]')).toHaveCount(slots.length);
    for(const slot of slots){
      const name=slot[0].toUpperCase()+slot.slice(1)+': '+(equipped[slot]?equipped[slot]+', equipped':'Empty');
      const button=worn.getByRole('button',{name,exact:true});
      await expect(button).toHaveAttribute('title',name);
      await expect(button.locator('em')).toHaveText(slot[0].toUpperCase()+slot.slice(1));
      await expect(button.locator('em')).toBeVisible();
      await expect(button).toBeInViewport({ratio:1});
      if(equipped[slot]){
        const glyph=button.locator('.ico');
        await expect(glyph).toBeVisible();
        await expect(glyph).toHaveCSS('background-image',/^url\(/);
      }
    }
    const measurements=await worn.locator('button[data-gear-slot]').evaluateAll(buttons=>buttons.map(button=>{
      const glyph=button.querySelector('.ico');
      const bounds=button.getBoundingClientRect(), art=glyph?.getBoundingClientRect();
      const cx=bounds.left+bounds.width/2,cy=bounds.top+bounds.height/2;
      const artArea=button.querySelector('.bag-worn-art')?.getBoundingClientRect();
      const style=getComputedStyle(button);
      return {slot:button.dataset.gearSlot,width:bounds.width,height:bounds.height,
        normalBorder:style.borderStyle,normalOutline:style.outlineStyle,
        xOffset:art?art.left+art.width/2-cx:null,
        yOffset:art?art.top+art.height/2-(artArea.top+artArea.height/2):null,
        glyph:!!glyph, hit:button.contains(document.elementFromPoint(cx,cy))};
    }));
    expect(measurements.map(item=>item.slot)).toEqual(slots);
    for(const item of measurements){
      expect(item.width).toBeGreaterThanOrEqual(44);
      expect(item.height).toBeGreaterThanOrEqual(44);
      expect(item.normalBorder).toBe('solid');
      expect(item.normalOutline).not.toMatch(/dash|dot/);
      expect(item.hit).toBe(true);
      if(item.glyph){
        expect(Math.abs(item.xOffset),item.slot+' glyph horizontal offset').toBeLessThan(2);
        expect(Math.abs(item.yOffset),item.slot+' glyph vertical offset').toBeLessThan(3);
      }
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
  const ledger=registeredPage(page,'ledger.progress');
  const view=ledger.locator('[data-registered-activity="sandbox"]'), editor=view.locator('#sql');
  for(const viewport of [{width:720,height:390},{width:390,height:720}]){
    await page.setViewportSize(viewport);
    await page.getByRole('button',{name:'Ledger',exact:true}).click();
    await selectRegisteredSection(ledger,'sandbox','ledger.section',view);
    await expect(editor).toBeVisible();
    await editor.fill('');
    const showKeys=view.getByRole('button',{name:'Show keys',exact:true});
    if(await showKeys.isVisible())await center(showKeys);
    await center(view.locator('.combat-query-keys').getByRole('button',{name:'q',exact:true}));
    await center(view.getByRole('button',{name:'Comma',exact:true}));
    await expect(editor).toHaveValue('q, ');
    await center(view.getByRole('button',{name:'Help',exact:true}));
    const help=registeredPage(page,'ledger.help');
    await expect(help.getByRole('heading',{name:'Sandbox help'})).toBeVisible();
    await expect(help).toContainText('practice copy of the Great Ledger');
    await center(help.getByRole('button',{name:'Back',exact:true}));
    await expect(view.getByRole('button',{name:'Help',exact:true})).toBeFocused();
    await expect(editor).toHaveValue('q, ');
    await editor.fill('SELECT 42 AS answer;');
    await center(view.getByRole('button',{name:'Run',exact:true}));
    await expect(view.locator('#con-out td')).toHaveText('42');
    const toggle=registeredAction(ledger,'ledger.sandboxEditor');
    await toggle.click();
    await expect(editor).toHaveCount(0);
    await expect(view.locator('#con-out td')).toHaveText('42');
    for (const example of ['my_skills','bestiary','my_bag','my_materials','recipes']) {
      await registeredAction(ledger,'ledger.sandboxExample',example).click();
      await expect(view.locator('#con-out')).not.toBeEmpty();
      await expect(view.locator('#con-out .err')).toHaveCount(0);
    }
    await toggle.click();
    await expect(editor).toHaveValue('SELECT 42 AS answer;');
    await center(view.getByRole('button',{name:'Reset copy',exact:true}));
    await expect(view.locator('#con-out')).toContainText('The sandbox has a copy');
    await center(ledger.getByRole('button',{name:'Close',exact:true}));
    await expect(view).toBeHidden();
  }
});
