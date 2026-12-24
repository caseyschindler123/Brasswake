const { test, expect } = require('@playwright/test');
const { open: openDev } = require('./dev-helper');
const { observeErrors, screenshot } = require('./flow');
const { speech, registeredSpeech } = require('./first-day-helper');
const { drivePath } = require('./movement');
const {openRequiredBasic,waitForRequiredBasic,submitCombatQuery}=require('./dungeon-helper');
const {registeredPage,registeredAction,selectRegisteredSection,closeRegisteredPage,advanceDialogueUntil}=require('./menu-helpers');

const nav = (page, tab) => page.locator('#nav [data-t="' + tab + '"]');
const legacySpeech = page => page.locator('#say:not([hidden])');

function tamsinDialogue(page) {
  const guide = registeredPage(page, 'dialogue.story')
    .filter({has: page.getByRole('heading', {name:/^Tamsin\b/})});
  const legacy = legacySpeech(page).filter({has: page.locator('.say-name b').filter({hasText:/^Tamsin$/})});
  return {guide, legacy, dialogue:guide.or(legacy)};
}

async function readTamsin(page, excerpt, inspect) {
  const {guide, legacy, dialogue} = tamsinDialogue(page);
  await expect(dialogue).toBeVisible();
  const registered = await guide.isVisible();
  const passage = registered ? guide.locator('.menu-ui-summary') : legacy.locator('#say-text');
  if (registered) {
    const next = guide.getByRole('button',{name:'Continue',exact:true});
    await advanceDialogueUntil(guide, passage.filter({hasText:excerpt}), next, button=>button.click(), 8);
  } else {
    for(let index=0; index<8 && !(await passage.textContent()).includes(excerpt); index++) {
      await passage.click();
    }
  }
  await expect(passage).toContainText(excerpt);
  if (inspect) await inspect(passage);
  if (!registered) {
    const done = legacy.getByRole('button',{name:'Done',exact:true});
    if (await done.isVisible()) await done.click();
    else await speech(page);
    await expect(legacy).toBeHidden();
    return;
  }
  const finish = guide.getByRole('button',{name:'Finish conversation',exact:true});
  if (await finish.isVisible()) await finish.click();
  else await closeRegisteredPage(guide);
  await expect(guide).toBeHidden();
}

async function chooseOdalysReply(page, label, legacyAction) {
  const service = registeredPage(page, 'services.town');
  const talk = service.getByRole('button',{name:'Talk to Odalys',exact:true});
  const heading = page.getByRole('heading',{name:'Odalys Brine',exact:true});
  const legacyName = legacySpeech(page).locator('.say-name').filter({hasText:'Odalys Brine'});
  const speaker = heading.or(legacyName);
  await expect(talk.or(speaker).first()).toBeVisible();
  if (await talk.isVisible()) await talk.click();
  await expect(speaker).toBeVisible();
  if (await legacyName.isVisible()) {
    await speech(page, '#say [data-a=' + JSON.stringify(legacyAction) + ']');
    return;
  }
  const panel = registeredSpeech(page).filter({has:heading});
  const topic = panel.getByRole('button',{name:label,exact:true});
  const next = panel.getByRole('button',{name:'Continue',exact:true});
  await advanceDialogueUntil(panel, topic, next, button=>button.click(), 8);
  await topic.click();
}
const state = page => page.evaluate(() => {
  const s = __bw.S;
  return { gold: s.gold, hides: s.mats.hide || 0, equipment: { ...s.eq }, keys: s.hints,
    sigils: s.mats.sigil, items: s.inv.map(item => item.id), scrolls: { ...s.scr } };
});

test('first-day boundaries · damage labels expire while Skills pauses the world', async ({ page },info) => {
  const errors = observeErrors(page);
  await openDev(page);
  await expect(page.locator('#movement-joystick')).toHaveAttribute('aria-disabled', 'false');
  const hero = nav(page, 'hero');
  const character = page.locator('[data-menu-page="character"]:visible');
  const close = character.getByRole('button', { name: 'Close', exact: true });
  await hero.evaluate(button => button.addEventListener('click', () => {
    const marker = '−913';
    Scene.FX.hit('me', marker);
    const { map, effects } = Scene.debug();
    window.__pausedLabel = { marker, map, began: performance.now(), clock: Scene.tacticalTime(),
      recorded: effects.floats.some(float => float.e === 'me' && float.txt === marker) };
  }, { once: true }));
  if(info.project.use.hasTouch)await hero.tap();
  else await hero.click();
  await expect(character.getByRole('heading',{name:'Character',exact:true})).toBeVisible();
  await page.waitForFunction(() => performance.now() - window.__pausedLabel.began >= 1100, null, { timeout: 4000 });
  expect(await page.evaluate(() => ({
    recorded: window.__pausedLabel.recorded,
    paused: Scene.tacticalTime() === window.__pausedLabel.clock
  }))).toEqual({ recorded: true, paused: true });

  await close.evaluate(button => button.addEventListener('click', () => {
    // Inspect the first returned scene frames, before active animation time
    // could expire a label that survived the pause.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const { map, effects } = Scene.debug(), before = window.__pausedLabel;
      window.__returnedLabel = { sameScene: map === before.map,
        present: effects.floats.some(float => float.txt === before.marker) };
    }));
  }, { once: true }));
  await close.click();
  await expect(character).toBeHidden();
  await expect(page.locator('#stage')).toBeVisible();
  await page.waitForFunction(() => !!window.__returnedLabel, null, { timeout: 3000 });
  expect(await page.evaluate(() => window.__returnedLabel)).toEqual({ sameScene: true, present: false });
  expect(errors).toEqual([]);
});

test('first-day boundaries · guided Deposit all keeps the bank open and advances the objective once', async ({ page }) => {
  const errors = observeErrors(page);
  await openDev(page);
  const prepared = await page.evaluate(() => {
    Dev.teleport({ region: 1 });
    Dev.resources({ gold: 73 });
    const s = __bw.S;
    // The developer fixture skipped the new route. Model a saved legacy bank step.
    delete s.firstDay;
    s.gd = 9;
    s.tut = 2;
    s.gbk = 0;
    s.bank.gold = 11;
    const { map } = Scene.debug(), banker = Scene.find(e => e.r === 1 && e.kind === 'banker');
    if (!banker) throw Error('Missing Tallyport banker');
    const room = map.blds.find(b => b.r === 1 && b.slot === 'bank' &&
      banker.x >= b.x && banker.x < b.x + b.w && banker.y >= b.y && banker.y < b.y + b.h);
    for (const [dx, dy] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
      const x = banker.x + dx, y = banker.y + dy, i = y * map.w + x;
      if (map.solid[i] || map.occ.has(i) || map.t[i] === 4) continue;
      if (room && (x < room.x || x >= room.x + room.w || y < room.y || y >= room.y + room.h)) continue;
      if (map.ents.some(e => e !== banker && !e.hidden && Math.hypot(e.fx - x, e.fy - y) < 1)) continue;
      Scene.hop(x, y);
      return { name: banker.name, at: [x, y] };
    }
    throw Error('The banker has no clear prepared approach');
  });
  const context = page.locator('#world-contact');
  await readTamsin(page, 'Let’s stop at the bank');
  await expect(context).toContainText(prepared.name);
  await context.click();
  const bank = registeredPage(page, 'services.bank');
  const openBank = page.getByRole('button', {name:'Open the bank',exact:true});
  await expect(bank.or(openBank).first()).toBeVisible();
  if (!await bank.isVisible()) await openBank.click();
  const coach = page.locator('[data-a="coachok"]');
  if (await coach.isVisible()) await coach.click();
  await expect(bank).toBeVisible();
  await expect(registeredAction(bank, 'section', 'bank')).toHaveAttribute('aria-current', 'true');
  await expect(registeredAction(bank, 'withdraw')).toBeDisabled();
  await expect(bank).toContainText('Purse 73 gold');
  await expect(bank.locator('.menu-ui-balance')).toHaveAttribute('aria-label','Bank 11 gold');
  await registeredAction(bank, 'section', 'bag').click();
  const carriedGold = registeredAction(bank, 'bank-select', 'gold');
  await expect(carriedGold).toBeEnabled();
  await carriedGold.click();
  const all = registeredAction(bank, 'all', 'gold');
  await all.click();
  await expect(bank.locator('.menu-ui-total')).toHaveText('73 gold');
  await registeredAction(bank, 'deposit').click();
  await expect(registeredAction(bank, 'deposit')).toBeDisabled();
  await expect(bank).toContainText('Purse 0 gold');
  await expect(bank.locator('.menu-ui-balance')).toHaveAttribute('aria-label','Bank 84 gold');
  // Confirm the bank remains open beyond the previous automatic-close delay.
  await page.waitForTimeout(950);
  await expect(bank).toBeVisible();
  await expect(all).toHaveCount(0);
  await registeredAction(bank, 'section', 'bank').click();
  await registeredAction(bank, 'bank-select', 'gold').click();
  await expect(registeredAction(bank, 'withdraw')).toBeEnabled();
  await all.click();
  await expect(bank.locator('.menu-ui-total')).toHaveText('84 gold');
  await expect(registeredAction(bank, 'more', 'gold')).toBeDisabled();
  await expect(registeredPage(page,'dialogue.story')).toBeHidden();
  await expect(page.locator('#stage')).toBeVisible();
  expect(await page.evaluate(() => ({ gd: __bw.S.gd, gold: __bw.S.gold, bank: __bw.S.bank.gold, at: Scene.pos() })))
    .toEqual({ gd: 10, gold: 0, bank: 84, at: prepared.at });
  expect(errors).toEqual([]);
});

test('first-day boundaries · selling requires a nearby vendor and preserves unselected goods', async ({ page }, info) => {
  const errors = observeErrors(page);
  await openDev(page);
  const fixtures = await page.evaluate(() => {
    Dev.resources({ gold: 73 });
    const s = __bw.S;
    s.hints = 4;
    s.mats.sigil = 2;
    s.mats.hide = 3;
    s.pages.a1=1;s.scr.a1=2;
    // Loot generation may promote a nominal common piece when it rolls an
    // enchantment. Create this fixture without loot enchantments.
    const item = (rarity, slot) => __bw.makeItem(rarity, 1, slot, 'swords', { source: 'starter' });
    const armor = item('common', 'armor'), ring = item('common', 'ring'), rare = item('rare', 'charm');
    s.inv.push(armor, ring, rare);
    const worn = s.inv.find(it => it.id === s.eq.weapon);
    if (armor.rarity !== 'common' || ring.rarity !== 'common' ||
        rare.rarity !== 'rare' || worn?.rarity !== 'common') throw Error('Invalid sale comparison inventory');
    const quotation = it => Math.round(Object.values(it.stats).reduce((sum, value) => sum + value, 0) * 3 + 4);
    return { armor, ring, rare, worn, armorGold: quotation(armor), ringGold: quotation(ring) };
  });
  const bagButton=nav(page,'bag');
  if(info.project.use.hasTouch)await bagButton.tap();
  else await bagButton.click();
  const bag = registeredPage(page,'bag.items');
  await expect(bag.getByRole('heading',{name:'Bag',exact:true})).toBeVisible();
  const inspection = registeredPage(page,'bag.item');
  for (const [name, description] of [
    ['Hint Keys', 'Spend a Hint Key on a priced exercise hint.'],
    ['Brass Sigils', 'Earn these in regional challenges and spend them on special purchases.']
  ]) {
    const counter = bag.getByRole('region', { name: 'Items', exact: true }).getByRole('button', { name: new RegExp(name) });
    await expect(counter).toBeVisible();
    if (info.project.use.hasTouch) await counter.tap();
    else await counter.click();
    await expect(inspection.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(inspection).toContainText(description);
    await inspection.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(counter).toBeFocused();
  }

  const before = await state(page);
  await expect(bag.getByRole('button',{name:/sell/i})).toHaveCount(0);
  await bag.locator('[data-inventory-group="gear"] [data-id="'+fixtures.ring.id+'"]').click();
  await expect(inspection.getByRole('heading',{name:fixtures.ring.name,exact:true})).toBeVisible();
  await expect(inspection.locator('.menu-ui-details')).toContainText(/common Ring/);
  await expect(inspection.getByRole('button',{name:'Equip',exact:true})).toBeVisible();
  await expect(inspection.getByRole('button',{name:/sell/i})).toHaveCount(0);
  await closeRegisteredPage(inspection);
  await expect(bag).toBeVisible();
  await expect(bag.locator('[data-inventory-group="gear"] [data-id="'+fixtures.ring.id+'"]')).toBeFocused();
  await closeRegisteredPage(bag);
  const shop=registeredPage(page,'shop.stallkeeper');
  const scrolls=registeredPage(page,'shop.special-sales');
  await page.evaluate(()=>__bw.ACT.sellcommon());
  await page.evaluate(id=>__bw.ACT.sell({id}),fixtures.ring.id);
  await page.evaluate(()=>__bw.ACT.sellscroll({id:'a1'}));
  await expect(shop).toBeHidden();
  await expect(scrolls).toBeHidden();
  expect(await state(page)).toEqual(before);
  const vendor=await page.evaluate(()=>{
    const {map:m}=Scene.debug(),e=m.ents.find(e=>e.kind==='stallkeep'&&e.r===1);
    for(const [dx,dy]of [[0,1],[1,0],[-1,0],[0,-1]]){
      const x=e.x+dx,y=e.y+dy,i=y*m.w+x;
      if(m.solid[i]||m.occ.has(i))continue;
      Scene.hop(x,y);return e.name;
    }
    throw Error('No vendor approach');
  });
  await expect(page.locator('#world-contact')).toContainText(vendor);
  await page.locator('#world-contact').click();
  const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  await selectRegisteredSection(shop,'sell','section');
  await expect(shop.locator('.menu-ui-rows')).toBeVisible();
  await expect(registeredAction(shop,'toggle',fixtures.worn.id)).toHaveCount(0);
  const armorChoice=registeredAction(shop,'toggle',fixtures.armor.id);
  await expect(armorChoice).toHaveAccessibleName(fixtures.armor.name+' · 1 owned · '+fixtures.armorGold+' gold');
  await expect(armorChoice.locator('.menu-ui-row-label')).toHaveText(fixtures.armor.name);
  await registeredAction(shop,'details',fixtures.armor.id).click();
  const detail=registeredPage(page,'market.details');
  await expect(detail.getByRole('heading',{name:fixtures.armor.name,exact:true})).toBeVisible();
  await expect(detail.locator('.menu-ui-detail-amount')).toHaveAttribute('aria-label',fixtures.armorGold+' gold');
  await expect(detail.locator('.menu-ui-details')).toContainText(/common armor/i);
  await expect(detail.locator('.menu-ui-details')).toContainText(/Weight \d/);
  await screenshot(page,info,'individual-vendor-sale');
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await armorChoice.click();
  await expect(armorChoice).toHaveAttribute('aria-pressed','true');
  const total=shop.locator('.menu-ui-dock-amount');
  await expect(total).toHaveAttribute('aria-label','+'+fixtures.armorGold+' gold');
  expect(await state(page)).toEqual(before);
  await registeredAction(shop,'clear').click();
  await expect(armorChoice).toHaveAttribute('aria-pressed','false');
  expect(await state(page)).toEqual(before);
  await armorChoice.click();
  const saleReview=registeredPage(page,'market.sale-review');
  const confirm=registeredAction(saleReview,'confirm-sale');
  await registeredAction(shop,'review-sale').click();
  await expect(saleReview.getByRole('heading',{name:'Review sale',exact:true})).toBeVisible();
  await expect(saleReview.locator('[data-menu-row] .menu-ui-row-label')).toHaveText([fixtures.armor.name]);
  await expect(saleReview.locator('.menu-ui-dock-amount')).toHaveAttribute('aria-label','+'+fixtures.armorGold+' gold');
  expect(await state(page)).toEqual(before);
  await confirm.click();
  await expect.poll(()=>state(page)).toEqual({...before,gold:before.gold+fixtures.armorGold,items:before.items.filter(id=>id!==fixtures.armor.id)});

  await selectRegisteredSection(shop,'services','section');
  await registeredAction(shop,'service','shop.scroll-sales').click();
  await registeredAction(scrolls,'inspect','scroll:a1').click();
  const offer=registeredPage(page,'shop.offer');
  await expect(offer.getByRole('heading',{name:'Strike scroll',exact:true})).toBeVisible();
  await expect(offer.locator('.menu-ui-dock-amount')).toHaveAttribute('aria-label','+20 gold');
  const scrollBefore=await state(page);
  await registeredAction(offer,'confirm').click();
  await expect.poll(()=>state(page)).toEqual({
    ...scrollBefore,gold:scrollBefore.gold+20,scrolls:{...scrollBefore.scrolls,a1:1}
  });
  await expect(offer.getByRole('status')).toContainText('Sold Strike scroll for 20 gold.');
  await offer.getByRole('button',{name:'Back',exact:true}).click();
  await scrolls.getByRole('button',{name:'Back',exact:true}).click();

  // A review cannot be reused after moving away from the vendor.
  await selectRegisteredSection(shop,'sell','section');
  const ring=registeredAction(shop,'toggle',fixtures.ring.id);
  await ring.click();
  await expect(total).toHaveAttribute('aria-label','+'+fixtures.ringGold+' gold');
  const beforeReview=await state(page);
  await registeredAction(shop,'review-sale').click();
  await expect(saleReview.locator('[data-menu-row] .menu-ui-row-label')).toHaveText([fixtures.ring.name]);
  await expect(saleReview.locator('.menu-ui-dock-amount')).toHaveAttribute('aria-label','+'+fixtures.ringGold+' gold');
  expect(await state(page)).toEqual(beforeReview);
  await expect(confirm).toBeEnabled();
  const pending=await confirm.elementHandle();
  await page.evaluate(()=>{const p=Scene.pos();Scene.hop(p[0]+8,p[1]+8);});
  const after=await state(page);
  await pending.evaluate(button=>button.click());
  await pending.dispose();
  expect(await state(page)).toEqual(after);
  expect(errors).toEqual([]);
});

test('first-day boundaries · Recover requires a resource deficit and restores missing stamina at full mana', async ({ page }) => {
  const errors = observeErrors(page);
  await openDev(page);
  const before = await page.evaluate(() => {
    Dev.skills({ meditation: 12 });
    const s = __bw.S;
    Dev.resources({ mana: Progression.maxMana(s), stamina: Progression.maxStamina(s) });
    return { meditation: s.sk.meditation, mana: s.mana, stamina: s.stamina };
  });
  const recover = page.locator('#combat-bar [data-a="combatbegin"][data-id="recover"]');
  await expect(recover).toHaveAttribute('aria-disabled', 'true');
  expect(await page.evaluate(() => __bw.Combat.begin('recover'))).toBe(false);
  await expect(page.locator('#toast')).toContainText('Mana and stamina are already full.');
  await expect(registeredPage(page,'combat')).toBeHidden();
  expect(await page.evaluate(() => ({ query: __bw.Q, fight: __bw.F, meditation: __bw.S.sk.meditation })))
    .toEqual({ query: null, fight: null, meditation: before.meditation });

  const deficit = await page.evaluate(() => {
    Dev.resources({ stamina: Progression.maxStamina(__bw.S) - 15 });
    // Keep fixture setup time out of the exact restoration delta. Opening the
    // real action resumes Scene into its own authoritative SQL pause.
    Scene.pause();
    return __bw.S.stamina;
  });
  await expect(recover).toHaveAttribute('aria-disabled', 'false');
  await recover.click();
  await expect(registeredPage(page,'combat').getByRole('textbox',{name:'SQL query'})).toBeVisible();
  const task = await page.evaluate(() => {
    const f = __bw.F;
    return { live: f.live, action: f.actionId, discipline: f.definition.discipline, effect: f.definition.effect, sql: f.task.sql };
  });
  expect(task).toMatchObject({ live: true, action: 'recover', discipline: 'support', effect: 'recover' });
  const commitBefore=await page.evaluate(()=>{
    const read=()=>{
      const s=__bw.S;
      return {meditation:s.sk.meditation,mana:s.mana,stamina:s.stamina,xp:s.progression.xp,
        q:s.stats.q,ok:s.stats.ok,sqlPractice:Object.values(s.skills).reduce((n,skill)=>n+(skill.n||0),0)};
    };
    // Capture the committed result before the next scene frame regenerates stamina.
    const result=document.querySelector('#combat-result');
    window.recoverCommit=new Promise(resolve=>{
      const observer=new MutationObserver(()=>{
        if(result.hidden||!result.textContent.includes('Recovered 0 mana and 12 stamina.'))return;
        observer.disconnect();
        resolve({after:read(),action:__bw.F.actionId,grade:__bw.F.res.grade});
      });
      observer.observe(result,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
    });
    return read();
  });
  await submitCombatQuery(page,task.sql);
  await expect(page.locator('#combat-result')).toContainText('Recovered 0 mana and 12 stamina.');
  const result={before:commitBefore,...await page.evaluate(()=>window.recoverCommit)};
  expect(result.action).toBe('recover'); expect(result.grade).toBe('correct');
  expect(result.before.stamina).toBe(deficit);
  expect(result.after.mana).toBe(before.mana);
  expect(result.after.stamina).toBe(deficit + 12);
  expect(result.after.meditation).toBe(before.meditation);
  expect(result.after.xp).toBe(result.before.xp);
  expect(result.after.q).toBe(result.before.q + 1);
  expect(result.after.ok).toBe(result.before.ok + 1);
  expect(result.after.sqlPractice).toBeGreaterThan(result.before.sqlPractice);
  await page.locator('[data-a="combatdetails"]').click();
  const details=registeredPage(page,'combat.details');
  await expect(details.getByRole('heading', { name: 'Last action' })).toBeVisible();
  await expect(details.getByRole('region', { name: 'Practice results' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

async function openVendor(page, kind) {
  const name = await page.evaluate(kind => {
    const { map } = Scene.debug();
    const vendor = Scene.find(e => e.kind === kind && e.r === 1);
    if (!vendor) throw Error('Missing vendor ' + kind);
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const x = vendor.x + dx, y = vendor.y + dy, i = y * map.w + x;
      if (map.solid[i] || map.occ.has(i)) continue;
      Scene.hop(x, y);
      return vendor.name;
    }
    throw Error('No clear vendor approach for ' + kind);
  }, kind);
  const ctx = page.locator('#world-contact');
  await expect(ctx).toBeVisible();
  await expect(ctx).toContainText(name);
  await ctx.click();
}

async function enterOdalysDojo(page) {
  const path = await page.evaluate(() => {
    const dojo = Scene.debug().world.blds.find(b => b.plan.id === 'dojo-1');
    const door = dojo.plan.doors[0];
    const tile = p => [dojo.x + p.x, dojo.y + p.y];
    Scene.hop(...tile(door.outside));
    return [tile(door), tile(door.inside)];
  });
  await page.waitForFunction(() => !Scene.debug().map.pending);
  await drivePath(page, path, false);
  await expect.poll(() => page.evaluate(() => Scene.inHall())).toBe(1);
}

async function shopIcons(surface) {
  const icons = surface.locator('.menu-ui-icon .ico');
  await expect(icons.first()).toBeVisible();
  return icons.evaluateAll(async icons => Promise.all(icons.map(async icon => {
    const css = getComputedStyle(icon), match = css.backgroundImage.match(/^url\(["']?(.+?)["']?\)$/);
    if (!match || icon.classList.contains('none')) return { source: 'missing' };
    const image = new Image();
    image.src = match[1];
    await image.decode();
    const atlas = new URL(image.src, location.href).pathname.endsWith('/art/icons.webp');
    const source = atlas ? 'atlas' : image.src.startsWith('data:image/png') ? 'material' : 'other';
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 44;
    const context = canvas.getContext('2d');
    if (atlas) {
      const scale = image.naturalWidth / parseFloat(css.backgroundSize);
      context.drawImage(image, -parseFloat(css.backgroundPositionX) * scale,
        -parseFloat(css.backgroundPositionY) * scale, 44 * scale, 44 * scale, 0, 0, 44, 44);
    } else context.drawImage(image, 0, 0, 44, 44);
    const bytes = context.getImageData(0, 0, 44, 44).data;
    return { source, painted: bytes.some((value, i) => i % 4 === 3 && value > 127) };
  })));
}

test('first-day boundaries · stall gear and Odalys’s pages show loaded item icons', async ({ page }, info) => {
  const errors = observeErrors(page);
  await openDev(page);
  await page.evaluate(() => {
    const s = __bw.S;
    // Armor and jewelry both have material previews in the painted renderer.
    const armor = __bw.makeItem('common', 1, 'armor', 'swords', { source: 'starter' });
    const ring = __bw.makeItem('common', 1, 'ring', 'swords', { source: 'starter' });
    s.stall = { r: 1, n: 0, stock: [armor, ring] };
    s.letter = 1;
    s.gold = 30;
    s.seen.trade = s.seen.shop = 1;
  });
  // W34 armor and jewelry can use different sheets. Verify both material
  // presentation once its art is ready. Pages below retain atlas coverage.
  await page.waitForFunction(() => __bw.S.stall.stock.every(item=>!!Scene.equipmentIcon(item)), null, { timeout: 5000 });
  await openVendor(page, 'stallkeep');
  const stall = registeredPage(page, 'shop.stallkeeper');
  await expect(stall.locator('[data-menu-row]')).toHaveCount(2);
  const gearIcons = await shopIcons(stall);
  await expect(page.locator('#toast [role="status"]')).toHaveCount(0, { timeout: 5000 });
  await screenshot(page, info, 'stall-material-and-atlas-icons');
  await selectRegisteredSection(stall, 'services', 'section');
  await registeredAction(stall, 'service', 'shop.profession-stock').click();
  const supplies = registeredPage(page, 'shop.workshop-supplies');
  await expect(supplies.locator('[data-menu-row]')).toHaveCount(4);
  const bases = ['brewing-mortar', 'trade-hammer'].map(id => registeredAction(supplies, 'inspect', id));
  await expect(bases[0]).toContainText('Brewing mortar');
  await expect(bases[1]).toContainText('Trade hammer');
  for (const kit of ['alchemy', 'crafting']) {
    const art = registeredAction(supplies, 'inspect', kit + '-tier-2').locator('img');
    await expect.soft(art).toBeVisible({timeout:3000});
    if (await art.isVisible()) {
      await expect.soft(art).toHaveAttribute('src', 'art/workshop/' + kit + '-2.png');
      await art.evaluate(image => image.decode());
    }
  }
  const supplyIcons = (await Promise.all(bases.map(control => shopIcons(control)))).flat();
  await closeRegisteredPage(supplies);

  await enterOdalysDojo(page);
  await openVendor(page, 'odalys');
  const services = registeredPage(page, 'services.town');
  const pagesOffer = services.getByRole('button', { name: 'Pages for sale', exact: true });
  await pagesOffer.click();
  const odalys = registeredPage(page, 'shop.circle-pages');
  await expect(odalys.getByRole('heading', { name: 'Pages for sale', exact: true })).toBeVisible();
  const lift = registeredAction(odalys, 'inspect', 'h1');
  const plainWork = registeredAction(odalys, 'inspect', 'c1');
  await expect(lift).toContainText('Lift');
  await expect(plainWork).toContainText('Plain Work');
  const rows = odalys.locator('[data-menu-list-kind="trade"]');
  await expect(rows.getByRole('button', { name: 'Profession lessons and jobs', exact: true })).toHaveCount(0);
  await expect(odalys.getByRole('button', { name: 'Profession lessons and jobs', exact: true })).toBeVisible();
  const pageIcons = [...await shopIcons(lift), ...await shopIcons(plainWork)];
  await screenshot(page, info, 'odalys-page-icons');
  await lift.click();
  const offer = registeredPage(page, 'shop.offer');
  await expect(offer.getByRole('heading', { name: 'Lift', exact: true })).toBeVisible();
  await expect(offer).toContainText('Book of Shadows');
  await expect(offer).toContainText('Tricks for Stealing');
  const purse = await page.evaluate(() => __bw.S.gold);
  await offer.getByRole('button', { name: 'Buy', exact: true }).click();
  await expect.poll(() => page.evaluate(() => ({ gold: __bw.S.gold, learned: !!__bw.S.pages.h1 }))).toEqual({ gold: purse - 10, learned: true });
  await expect(offer.getByRole('status')).toContainText('Bought Lift for 10 gold.');
  await offer.getByRole('button',{name:'Back',exact:true}).click();
  await expect(lift).toContainText('In your Book of Shadows');
  await lift.click();
  await expect(offer.getByRole('button', { name: 'Buy', exact: true })).toBeDisabled();
  await expect(offer).toContainText('You already know this page.');
  expect(pageIcons.length).toBeGreaterThan(1);
  expect.soft(pageIcons).toEqual(Array.from({ length: pageIcons.length }, () => ({ source: 'atlas', painted: true })));
  expect.soft(gearIcons).toEqual(Array.from({length: 2}, () => ({source: 'material', painted: true})));
  expect(supplyIcons).toEqual(Array.from({length: 2}, () => ({source: 'atlas', painted: true})));
  await offer.getByRole('button',{name:'Back',exact:true}).click();
  await odalys.getByRole('button',{name:'Back',exact:true}).click();
  await expect(services.getByRole('heading',{name:'Odalys Brine',exact:true})).toBeVisible();
  await expect(pagesOffer).toBeFocused();
  expect(errors).toEqual([]);
});


test('first-day boundaries · Journal leads with the guide and separates optional records',async({page},info)=>{
  await openDev(page);
  await expect(page.locator('#toast [role=status]')).toHaveCount(0);
  const journal=page.getByRole('button',{name:'Journal',exact:true});
  await page.evaluate(()=>{
    const {S}=__bw;
    // The old return-to-Odalys step predates the firstDay record.
    delete S.firstDay;
    S.gd=8;
    S.tut=2;
    S.met['1.0']=1;
    S.seen['intro.practice']=1;
    S.letter=1; // Already-read story dialogue leaves this fixture on the guided technique route.
    __bw.save();
    __bw.render();
  });
  await readTamsin(page, 'Odalys said she’d teach you a few moves if you went back.', async passage => {
    await expect(passage).toContainText('It’s free');
    await screenshot(page,info,'tamsin-sends-you-back-to-odalys');
  });
  const journalMenu = registeredPage(page,'journal');
  await journal.click();
  await expect(journalMenu.getByRole('heading',{name:'Journal',exact:true})).toBeVisible();
  await expect(journalMenu).toContainText('Your next step');
  await expect(journalMenu.locator('.menu-ui-summary')).toContainText('Complete Odalys’s free technique training');
  await expect(journalMenu.getByRole('button',{name:'Optional SQL practice',exact:true})).toBeVisible();
  await expect(journalMenu).not.toContainText('Your road book follows your journey. Everyone in this household can read Unusual Findings.');
  await screenshot(page,info,'journal-next-step');
  await selectRegisteredSection(journalMenu, 'story', 'journal.section');
  await expect(journalMenu).toContainText('Your road book follows your journey. Everyone in this household can read Unusual Findings.');
  await closeRegisteredPage(journalMenu);
  await page.evaluate(()=>Dev.resources({gold:1000}));
  expect(await page.evaluate(()=>Scene.ents().some(e=>e.name==='Odalys Brine'))).toBe(false);
  await enterOdalysDojo(page);
  await openVendor(page,'odalys');
  await chooseOdalysReply(page, 'Begin technique training', 'learnpractice');
  await expect(page.locator('#enc #sql')).toBeVisible();
  const before=await page.evaluate(()=>({gold:__bw.S.gold,hp:__bw.S.hp,mana:__bw.S.mana,stamina:__bw.S.stamina,sk:JSON.stringify(__bw.S.sk),attr:JSON.stringify(__bw.S.attr)}));
  const guidedAnswers=['SELECT order_id FROM orders','SELECT order_id, order_date FROM orders','SELECT order_id, order_total FROM orders ORDER BY order_total DESC'];
  const bankTask = page.getByRole('button',{name:'Current task. Talk to the banker and deposit your gold',exact:true});
  await expect.poll(()=>page.evaluate(()=>__bw.Q.guidedTechnique)).toBe(true);
  let learned;
  for(let bout=0;bout<2;bout++){
    for(let i=0;i<3;i++){
      if(bout===0&&i===2)await page.locator('#enc [data-a=qturn]').click();
      const sql=bout===0?guidedAnswers[i]:await page.evaluate(()=>__bw.Q.task.sql);
      await page.locator('#enc #sql').fill(sql);
      await page.locator('#enc #kb [data-fn=run]').click();
      await expect(page.locator('#enc')).toContainText('Your query gives the requested result.');
      expect(await page.evaluate(()=>__bw.Q.practiceScore[0])).toBe(i+1);
      if(i<2){await page.waitForTimeout(350);await page.locator('#enc [data-a=learnnext]').click();}
    }
    expect(await page.evaluate(()=>__bw.S.gd)).toBe(9);
    const knowledge=await page.evaluate(()=>Object.keys(__bw.S.techniques.learned));
    expect(knowledge).toEqual(expect.arrayContaining(['swords.cross-cut','fencing.stop-thrust','archery.true-shot','magery.frost-dart']));
    if(bout===0){
      await expect(page.locator('#enc')).toContainText('They’re in your Technique Book.');
      learned=knowledge;
      await page.waitForTimeout(350);
      await page.getByRole('button',{name:'Continue with Tamsin',exact:true}).click();
      const guide = tamsinDialogue(page).dialogue;
      const odalysCaller = registeredPage(page, 'services.town')
        .filter({has:page.getByRole('heading',{name:'Odalys Brine',exact:true})});
      const sceneJournal = page.locator('#nav:not([inert])').getByRole('button',{name:'Journal',exact:true});
      await expect(guide.or(odalysCaller).first()).toBeVisible();
      if (await odalysCaller.isVisible()) await closeRegisteredPage(odalysCaller);
      await readTamsin(page, 'Let’s stop at the bank');
      await expect(bankTask).toBeVisible();
      await sceneJournal.click();
      await journalMenu.getByRole('button',{name:'Optional SQL practice',exact:true}).click();
      const ledger = registeredPage(page,'ledger.progress');
      await registeredAction(ledger,'open.ledger.lessons.dojo','dojo').click();
      await registeredPage(page,'ledger.lessons.dojo').getByRole('button',{name:'Technique training · mixed bout',exact:true}).click();
      await expect.poll(()=>page.evaluate(()=>({kind:__bw.Q?.kind,guided:!!__bw.Q?.guidedTechnique}))).toEqual({kind:'learning',guided:false});
    }else expect(knowledge).toEqual(learned);
  }
  expect(await page.evaluate(()=>({gold:__bw.S.gold,hp:__bw.S.hp,mana:__bw.S.mana,stamina:__bw.S.stamina,sk:JSON.stringify(__bw.S.sk),attr:JSON.stringify(__bw.S.attr)}))).toEqual(before);
  await page.locator('#enc .q-head [data-a=qleave]').click();
  const ledgerCaller = registeredPage(page,'ledger.lessons.dojo');
  if (await ledgerCaller.isVisible()) await closeRegisteredPage(ledgerCaller);
  await expect(bankTask).toBeVisible();
  await expect(page.getByLabel('Four customizable action slots').getByRole('button')).toHaveCount(4);
  // Explicitly untrack before choosing the new public campaign objective.
  await page.evaluate(()=>{__bw.S.gd=99;__bw.S.done={};__bw.S.trackedTask=false;__bw.save();__bw.render();});
  await journal.click();
  await expect(journalMenu.locator('.menu-ui-summary')).toHaveText('Choose a task in View tasks and tap Track to show it on the map.');
  expect(await page.evaluate(()=>__bw.S.trackedTask)).toBe(false);
  await journalMenu.getByRole('button',{name:'View tasks',exact:true}).click();
  const tasks=registeredPage(page,'journal.active');
  await expect(tasks.locator('[data-menu-row="dojo-return"], [data-menu-row="sponsor.varrick"]')).toHaveCount(0);
  const road=tasks.locator('[data-menu-row="pilgrimage.road"]');
  if (!await road.isVisible()) {
    const group = await road.getAttribute('data-menu-disclosure-group');
    await tasks.locator('.menu-ui-row-disclosure summary').filter({hasText:group}).click();
  }
  const title=await road.locator('.menu-ui-row-label').innerText();
  const inspect=registeredAction(tasks,'journal.inspect','pilgrimage.road');
  await expect(inspect).toHaveAttribute('aria-pressed','false');
  await inspect.click();
  const detail = registeredPage(page,'journal.detail');
  await expect(detail.getByRole('button',{name:'Track',exact:true})).toBeVisible();
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await registeredAction(tasks,'journal.track','pilgrimage.road').click();
  await expect(registeredAction(tasks,'journal.untrack','pilgrimage.road')).toBeFocused();
  await tasks.getByRole('button',{name:'Back',exact:true}).click();
  await expect(journalMenu.locator('.menu-ui-summary')).toHaveText(title);
  await expect(page.locator('#toast [role=status]')).toHaveCount(0);
  await screenshot(page,info,'journal-after-the-guide');
});

test('first-day boundaries · earned point investment has a preview and saves without a dojo fee',async({page},info)=>{
  await openDev(page);
  await page.evaluate(()=>{__bw.S.progression.xp=CharacterLevels.table[1].totalXp;__bw.render();});
  const balance=await page.evaluate(()=>__bw.S.gold);
  await page.locator('#hud [data-a=progression]').click();
  const character = registeredPage(page,'character');
  const detail = registeredPage(page,'character.detail');
  const review = registeredPage(page,'character.review');
  await registeredAction(character,'character.inspect','swords').click();
  await registeredAction(detail,'character.command','add-point').click();
  await expect(detail).toContainText('1 staged');
  await detail.getByRole('button',{name:'Back',exact:true}).click();
  await character.getByRole('button',{name:'Review changes',exact:true}).click();
  await expect(review).toContainText('Invest 1 in Swordsmanship');
  expect(await page.evaluate(()=>__bw.S.sk.swords)).toBe(40);
  await registeredAction(review,'character.command','confirm-points').click();
  expect(await page.evaluate(()=>[__bw.S.gold,__bw.S.sk.swords,CharacterLevels.view(__bw.S).skill.unspent])).toEqual([balance,41,7]);
  await screenshot(page,info,'earned-point-allocation');
});

test('first-day boundaries · battle XP settles once on victory and leaves invested skills unchanged',async({page},info)=>{
  await openDev(page);
  await expect(page.locator('#toast [role=status]')).toHaveCount(0);
  await page.evaluate(()=>{
    Dev.skills({swords:40});
    const weapon=__bw.makeItem('common',1,'weapon','swords');
    weapon.stats={};
    __bw.S.inv.push(weapon);__bw.S.eq.weapon=weapon.id;
    __bw.S.boost=Date.now()+60000;
    const [id]=Dev.spawn({monster:'b401'});Dev.battle(id);
    const e=Scene.find(e=>e.id===id);
    e.combat.hp=e.combat.max=50;
    e.combat.cooldown=100;
  });
  const attack=page.locator('#combat-bar [data-id="basic.swords"]');
  await expect(attack).toHaveAttribute('aria-disabled','false');
  await openRequiredBasic(page,attack);
  const before=await page.evaluate(()=>({skill:__bw.S.sk.swords,xp:__bw.S.progression.xp,kills:__bw.S.stats.kills}));
  const submit=async()=>{
    const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
    await submitCombatQuery(page,await page.evaluate(()=>__bw.F.task.sql));
    await page.waitForFunction(()=>__bw.LB?.victory||__bw.F&&!__bw.F.busy);
  };
  await page.evaluate(()=>{window.gainTestRandom=Math.random;Math.random=()=>.01;});
  try{
    await submit();
    expect(await page.evaluate(()=>({skill:__bw.S.sk.swords,xp:__bw.S.progression.xp,kills:__bw.S.stats.kills,won:!!__bw.LB?.victory})))
      .toEqual({...before,won:false});
    await screenshot(page,info,'battle-exchange-xp-pending');
    const details=registeredPage(page,'combat.details');
    if(await details.isVisible())await closeRegisteredPage(details);
    for(let turns=0;turns<6;turns++){
      if(!await waitForRequiredBasic(page,attack,{allowVictory:true}))break;
      await submit();
    }
  }finally{await page.evaluate(()=>{Math.random=window.gainTestRandom;delete window.gainTestRandom;});}
  const loot=registeredPage(page,'loot');
  await expect(loot).toBeVisible();
  await expect(loot.locator('.satchel-leather')).toBeVisible();
  await expect(loot.locator('[data-menu-action="loot.take"]').first()).toBeEnabled();
  const won=await page.evaluate(()=>({skill:__bw.S.sk.swords,xp:__bw.S.progression.xp,kills:__bw.S.stats.kills,won:!!__bw.LB?.victory}));
  expect(won).toMatchObject({skill:before.skill,kills:before.kills+1,won:true});
  expect(won.xp).toBeGreaterThan(before.xp);
  await screenshot(page,info,'battle-victory-xp');
  const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  await closeRegisteredPage(loot);
  expect(await page.evaluate(()=>({xp:__bw.S.progression.xp,kills:__bw.S.stats.kills}))).toEqual({xp:won.xp,kills:won.kills});
});


test('first-day boundaries · a stale standalone Recover cannot change resources or SQL receipts', async ({page})=>{
  await openDev(page);
  await page.evaluate(()=>{
    Dev.skills({meditation:12});
    Dev.resources({mana:Progression.maxMana(__bw.S)-10,stamina:Progression.maxStamina(__bw.S)-15});
    Scene.pause();
    __bw.ACT.outrecover();
  });
  const editor=page.locator('#enc #sql');
  await expect(editor).toBeVisible();
  const snapshot=()=>page.evaluate(()=>{
    const {A,S,Q}=__bw,world=A.worlds[A.world];
    return {step:Q.step,mana:S.mana,stamina:S.stamina,meditation:S.sk.meditation,stats:S.stats,
      worldLearning:world.learning,history:world.learningHistory,mastery:world.sqlMastery,decision:S.sqlWork};
  });
  const before=await snapshot();
  await editor.fill(await page.evaluate(()=>__bw.Q.task.sql));
  const written=await page.evaluate(()=>{
    const key='brasswake.acct.v10', data=JSON.parse(localStorage.getItem(key));
    data.rev+=1;
    const encoded=JSON.stringify(data);
    localStorage.setItem(key,encoded);
    return encoded;
  });
  await page.locator('#kb [data-fn=run]').click();
  expect(await snapshot()).toEqual(before);
  await expect(page.locator('#toast')).toContainText('newer save');
  expect(await page.evaluate(()=>localStorage.getItem('brasswake.acct.v10'))).toBe(written);
  await page.locator('#enc .q-head [data-a=qleave]').click();
  await page.evaluate(()=>__bw.ACT.outrecover());
  await expect(editor).toBeHidden();
  expect(await page.evaluate(()=>localStorage.getItem('brasswake.acct.v10'))).toBe(written);
});
