'use strict';

const {expect} = require('@playwright/test');
const {plannedCases} = require('../menu-route-coverage');
const {historical} = require('../menu-route-crosswalk');

const button = (menu, name) => menu.getByRole('button', {name, exact: true});
const rowAction = (menu, action) => menu.locator('button[data-menu-action=' + JSON.stringify(action) + ']:visible');
const owned = new Set(plannedCases().filter(row => ['D', 'H'].includes(row.owner)).map(row => row.id));

function journeys({openGallery, inspectMenu, captureMenu, installRouteProbe, readRouteEvidence, expectSceneRestored,
  registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage, auditCoverage, writeObservation}) {

  async function contact(page, kind) {
    const candidates = await page.evaluate(kind => {
      const {map, movementClear, world} = Scene.debug();
      const actor = Scene.ents().find(entity => {
        if(entity.kind!==kind||entity.r!==1||entity.hidden)return false;
        if(kind==='reidactor')return entity===world.reidLessonActor;
        if(kind!=='home')return true;
        const stock=Content.SETTLE[entity.role];
        return stock&&(stock.sells?.length||stock.gear||stock.keys||stock.tonic||stock.mats||stock.hides);
      });
      if (!actor) throw Error('No live Tallyport contact for ' + kind);
      const positions = [[0, 1], [1, 0], [0, -1], [-1, 0], [0, 0]]
        .map(([dx, dy]) => [actor.x + dx, actor.y + dy])
        .filter(([x, y]) => {
          const i = y * map.w + x;
          return !map.solid[i] && !map.occ.has(i) && map.t[i] !== 4 && movementClear(x, y, actor.x, actor.y);
        });
      return {name: actor.name, positions};
    }, kind);
    const opener = page.locator('#world-contact');
    const namedOpener = opener.and(page.getByRole('button', {name: candidates.name, exact: true}));
    const before = await readRouteEvidence(page);
    for (const position of candidates.positions) {
      await page.evaluate(at => Scene.hop(...at), position);
      if (kind === 'reidactor') {
        // A hop clears the contact until the scene fade progresses. A cold desktop
        // frame can take longer than the ordinary neighbouring-contact probe.
        const ready = await page.waitForFunction(() => {
          const {world, interactionTarget, viewSettled} = Scene.debug();
          const reid = world?.reidLessonActor;
          const control = document.getElementById('world-contact');
          const current = interactionTarget && control && !control.hidden && !control.disabled &&
            control.getAttribute('aria-disabled') !== 'true' && control.getAttribute('aria-label') === interactionTarget.name;
          if (current) return interactionTarget === reid && Scene.farmReach(reid) ? 'reid' : 'other';
          return viewSettled ? 'other' : null;
        }, null, {timeout: 12000});
        const contact = await ready.jsonValue();
        await ready.dispose();
        if (contact !== 'reid') continue;
      } else {
        await page.waitForFunction(() => !Scene.debug().map.pending);
        try {
          await expect(opener).toHaveAccessibleName(candidates.name, {timeout: 900});
        } catch {
          continue;
        }
      }
      await (kind === 'reidactor' ? namedOpener : opener).click();
      await page.waitForFunction(()=>window.readMenuRouteEvidence()?.entry,null,{timeout:7000});
      const picker=registeredPage(page,'dialogue.story');
      const choice=button(picker,candidates.name);
      if(await picker.getByRole('heading',{name:'Talk to whom?',exact:true}).isVisible())await choice.click();
      return before;
    }
    throw Error('The native contact did not expose ' + candidates.name);
  }

  async function visit(page, kind, route, service) {
    const before = await contact(page, kind);
    const menu = registeredPage(page, route);
    if (service) {
      const directory = registeredPage(page, 'services.town');
      await expect(menu.or(directory)).toBeVisible();
      if (await directory.isVisible()) {
        const caller = await readRouteEvidence(page);
        const open = button(directory, service);
        await open.click();
        await expect(menu).toBeVisible();
        const entered=await readRouteEvidence(page);
        if(entered.entry?.callerInstanceId==null)return {menu,caller:before};
        expect(entered.entry.callerInstanceId).toBe(caller.entry.instanceId);
        return {menu, caller, open};
      }
    }
    await expect(menu).toBeVisible();
    return {menu, caller: before};
  }

  async function snapshot(page, info, id, menu, caller) {
    expect(owned.has(id)).toBe(true);
    const entered = await readRouteEvidence(page);
    await expect(menu).toBeVisible();
    const artifacts = await captureMenu(menu, await inspectMenu(menu), page, info, {id, variant: 'default'});
    return {id, menu, caller, entered, artifacts, info};
  }

  async function back(page, item, opener) {
    await button(item.menu, 'Back').click();
    item.back = (await readRouteEvidence(page)).entry;
    expect(item.back?.instanceId).toBe(item.caller.entry.instanceId);
    expect(item.back?.section).toBe(item.caller.entry.section);
    if (opener) await expect(opener).toBeFocused();
  }

  async function recordObservation(page, item, fixture, observation) {
    if (historical[item.id]) {
      expect(auditCoverage({list: () => item.entered.pages}, [item.id], [observation])).toEqual([]);
    } else {
      await item.info.attach(item.id + '-pending-crosswalk', {
        body: JSON.stringify(observation, null, 2),
        contentType: 'application/json',
      });
    }
    await writeObservation(page, item.info, {id: item.id, variant: 'default', fixture,
      ...item.artifacts, observation});
  }

  async function finish(page, root, items, fixture) {
    await closeRegisteredPage(root);
    const after = await readRouteEvidence(page);
    for (const item of items) {
      const scene = item.entered.captured;
      const close = await expectSceneRestored(page, scene);
      const observation = {id: item.id, entry: item.entered.entry, caller: item.caller.entry,
        back: item.back ?? null, scene, close, actions: after.actions.slice(item.caller.actions.length)};
      await recordObservation(page, item, fixture, observation);
    }
  }

  async function verifyBack(page, item, opener) {
    if (item.caller.entry) await back(page, item, opener);
    else await expect(button(item.menu, 'Back')).toHaveCount(0);
  }

  async function gear(page, info) {
    const seeded = await page.evaluate(() => {
      Dev.resources({gold: 300});
      const sale = Dev.grant({weapon: 'swords', equip: false});
      const stock = __bw.makeItem('common', 1, 'weapon', 'fencing', {source: 'shop'});
      __bw.S.stall = {r: 1, n: 0, stock: [stock]};
      return {sale: sale.id, stock: stock.id, name: stock.name};
    });
    const state = () => page.evaluate(() => ({gold: __bw.S.gold, bag: __bw.S.inv.map(item => item.id),
      stock: __bw.S.stall.stock.map(item => item.id)}));
    const {menu, caller} = await visit(page, 'stallkeep', 'shop.stallkeeper');
    const buy = registeredAction(menu, 'toggle', seeded.stock);
    await expect(buy).toHaveAccessibleName(new RegExp(seeded.name));
    const initial = await state();
    const inventory = await snapshot(page, info, 'M107', menu, caller);
    await expect(button(menu, 'Back')).toHaveCount(0);

    const inspect = registeredAction(menu, 'details', seeded.stock);
    const stockCaller = await readRouteEvidence(page);
    await inspect.click();
    const details = registeredPage(page, 'market.details');
    await expect(details.getByRole('heading', {name: seeded.name, exact: true})).toBeVisible();
    await expect(details).toContainText('Weight');
    const inspected = await snapshot(page, info, 'M108', details, stockCaller);
    await back(page, inspected, inspect);
    expect(await state()).toEqual(initial);

    await selectRegisteredSection(menu, 'sell', 'section');
    const sale = registeredAction(menu, 'toggle', seeded.sale);
    await sale.click();
    await expect(sale).toHaveAttribute('aria-pressed', 'true');
    const submit = registeredAction(menu, 'review-sale');
    await expect(submit).toBeEnabled();
    const selection = await snapshot(page, info, 'M109', menu, caller);

    await button(menu, 'Close').click();
    const discard = page.getByRole('alertdialog', {name: 'Discard your basket?'});
    await expect(discard).toBeVisible();
    await button(discard, 'Cancel').click();
    await expect(sale).toHaveAttribute('aria-pressed', 'true');
    expect(await state()).toEqual(initial);

    const price = await menu.locator('.menu-ui-dock-amount .menu-ui-amount-value').textContent();
    const amount = Number(price.replace(/[^0-9]/g, ''));
    expect(amount).toBeGreaterThan(0);
    await submit.click();
    const review = registeredPage(page,'market.sale-review');
    await expect(review.locator('[data-menu-row]')).toHaveCount(1);
    await registeredAction(review,'confirm-sale').click();
    await expect(menu).toContainText(/Sold .+ for .+ gold/);
    const receipt = await snapshot(page, info, 'M110', menu, caller);
    await expect.poll(state).toEqual({gold: initial.gold + amount,
      bag: initial.bag.filter(id => id !== seeded.sale), stock: initial.stock});
    await finish(page, menu, [inventory, inspected, selection, receipt], 'tallyport-stallkeeper-one-stock-one-unworn');
  }

  async function bank(page, info) {
    const purse = await page.evaluate(() => {
      Dev.resources({gold: 30});
      return {gold: __bw.S.gold, bank: __bw.S.bank.gold};
    });
    const {menu, caller, open} = await visit(page, 'banker', 'services.bank', 'Open the bank');
    await expect(menu.getByRole('heading', {name: 'Bank', exact: true, level: 2})).toBeVisible();
    await expect(registeredAction(menu, 'section', 'bank')).toHaveAttribute('aria-current', 'true');
    const opened = await snapshot(page, info, 'M111', menu, caller);
    await selectRegisteredSection(menu, 'bag', 'section');
    const gold = registeredAction(menu, 'bank-select', 'gold');
    await gold.click();
    await expect(registeredAction(menu, 'deposit')).toBeEnabled();
    await button(menu, 'Close').click();
    const discard = page.getByRole('alertdialog', {name:'Discard this transfer?'});
    await button(discard, 'Cancel').click();
    await expect(gold).toHaveAttribute('aria-pressed', 'true');
    await gold.click();
    expect(await page.evaluate(() => ({gold: __bw.S.gold, bank: __bw.S.bank.gold}))).toEqual(purse);
    await verifyBack(page, opened, open);
    const root = caller.entry ? registeredPage(page, caller.entry.pageId) : menu;
    await finish(page, root, [opened], 'tallyport-banker-carried-gold');
  }

  async function catalogue(page, info, id, kind, route, item, service) {
    const {menu, caller, open} = await visit(page, kind, route, service);
    const product = registeredAction(menu, 'inspect', item);
    await expect(product).toBeEnabled();
    if (route === 'services.stable') {
      for (const key of ['horse-bay', 'horse-tideglass-grey']) {
        const profile = menu.locator('[data-art-key="' + key + '"] svg');
        await expect(profile).toHaveAttribute('viewBox', '1344 704 336 352');
        const painted = await profile.evaluate(async svg => {
          const image = new Image();
          image.src = svg.querySelector('image').getAttribute('href');
          await image.decode();
          const canvas = document.createElement('canvas');
          const g = canvas.getContext('2d');
          g.drawImage(image,1344,704,336,352,0,0,48,50);
          return g.getImageData(0,0,48,50).data.some((channel,i)=>i%4===3&&channel>128);
        });
        expect(painted).toBe(true);
      }
      await expect(menu.locator('[data-art-key="horse-bay"] svg image')).toHaveAttribute('href', 'art/characters/mounts/mounts/stride-brine-coast-cob.webp');
      await expect(menu.locator('[data-art-key="horse-tideglass-grey"] svg image')).toHaveAttribute('href', 'art/characters/mounts/mounts/stride-tideglass-grey.webp');
    }
    const opened = await snapshot(page, info, id, menu, caller);
    const gold = await page.evaluate(() => __bw.S.gold);
    await product.click();
    const offer = registeredPage(page, 'shop.offer');
    await expect(offer.getByRole('heading')).toBeVisible();
    if (route === 'services.stable') {
      await expect(offer.locator('[data-art-key="horse-bay"] svg image')).toHaveAttribute('href', 'art/characters/mounts/mounts/stride-brine-coast-cob.webp');
    }
    await expect(registeredAction(offer, 'confirm')).toBeVisible();
    await button(offer, 'Back').click();
    await expect(product).toBeFocused();
    expect(await page.evaluate(() => __bw.S.gold)).toBe(gold);
    await verifyBack(page, opened, open);
    await finish(page, caller.entry ? registeredPage(page, caller.entry.pageId) : menu, [opened], 'tallyport-' + kind);
  }

  async function fieldBooks(page, info) {
    const {menu, caller} = await visit(page, 'farmbookseller', 'field.shop');
    const guide = registeredAction(menu, 'inspect', 'plants');
    await expect(guide).toContainText('100');
    const books = await snapshot(page, info, 'M150', menu, caller);
    const gold = await page.evaluate(() => __bw.S.gold);
    await guide.click();
    const offer = registeredPage(page, 'shop.offer');
    await expect(offer.getByRole('heading', {name: 'Herbalist’s Atlas'})).toBeVisible();
    await button(offer, 'Back').click();
    await expect(guide).toBeFocused();
    expect(await page.evaluate(() => __bw.S.gold)).toBe(gold);

    const service = registeredAction(menu, 'service', 'field.reports');
    const parent = await readRouteEvidence(page);
    await service.click();
    const reports = registeredPage(page, 'field.reports');
    const cat = registeredAction(reports, 'farm-command', 'a11');
    await expect(cat).toHaveAccessibleName(/^Record Dock Cat/);
    const knowledge=()=>page.evaluate(()=>FieldJournal.knowledge(__bw.S,'creatures','a11'));
    const prior=await knowledge();
    await cat.click();
    await expect.poll(async()=> (await knowledge()).notes.length).toBe(prior.notes.length+1);
    expect((await knowledge()).events).toEqual(prior.events);
    const report = await snapshot(page, info, 'M161', reports, parent);
    await back(page, report, service);
    await verifyBack(page, books);
    await finish(page, caller.entry ? registeredPage(page, caller.entry.pageId) : menu, [books, report], 'tallyport-field-bookseller');
  }

  async function nursery(page, info) {
    const first = await visit(page, 'farmnursery', 'field.teaching', 'Visit nursery');
    await expect(first.menu.getByRole('heading', {name: 'Nursery practice'})).toBeVisible();
    const nurseryRecord = await snapshot(page, info, 'M151', first.menu, first.caller);
    await verifyBack(page, nurseryRecord, first.open);
    await finish(page, first.caller.entry ? registeredPage(page, first.caller.entry.pageId) : first.menu,
      [nurseryRecord], 'tallyport-nursery-practice');

    await page.evaluate(() => { ReidLessons.select(__bw.S, 'water'); __bw.save(); });
    const teaching = await visit(page, 'farmnursery', 'field.teaching', 'Visit nursery');
    const dry = registeredAction(teaching.menu, 'farm-command', '2');
    await expect(dry).toHaveAccessibleName(/Row 2.*Water due/);
    const wrong = registeredAction(teaching.menu, 'farm-command', '1');
    await wrong.click();
    await expect(page.locator('#enc')).toBeHidden();
    const bed = await snapshot(page, info, 'M152', teaching.menu, teaching.caller);
    await dry.click();
    const encounter = page.locator('#enc');
    await encounter.locator('#sql').fill(await page.evaluate(() => __bw.Q.task.sql));
    await encounter.locator('#kb [data-fn=run]').click();
    await expect(encounter).toContainText('Row 2 watered');
    await button(encounter, 'Continue').click();
    await expect(dry).toBeDisabled();
    expect(await page.evaluate(() => ReidLessons.state(__bw.S).water)).toEqual({row: 2, care: 1});
    await verifyBack(page, bed, teaching.open);
    await finish(page, teaching.caller.entry ? registeredPage(page, teaching.caller.entry.pageId) : teaching.menu,
      [bed], 'tallyport-nursery-row-two');
  }

  async function stand(page, info) {
    await page.evaluate(() => {
      const farm = __bw.A.worlds[__bw.A.world].farm ||= Farm.create();
      farm.gold = 100;
      __bw.S.farmGoods = {'crop:oats': 7};
      __bw.save();
    });
    const {menu: market} = await visit(page, 'farmmarket', 'market');
    await selectRegisteredSection(market, 'services', 'section');
    const standOwner = await readRouteEvidence(page);
    const entrance = registeredAction(market, 'stand');
    await entrance.click();
    const menu = registeredPage(page, 'market.services.stand');
    await registeredAction(menu, 'rent').click();
    const oats = 'crop:oats';
    await registeredAction(menu, 'details', oats).click();
    await registeredAction(menu, 'stock', oats).click();
    const press = control => info.project.use.hasTouch ? control.tap() : control.click();
    const units = menu.getByRole('group', {name: 'Units', exact: true});
    const ask = menu.getByRole('group', {name: 'Ask', exact: true});
    const dock = menu.locator('.menu-ui-dock');
    await expect(dock.getByRole('button')).toHaveCount(2);
    const apply = button(dock, 'Apply'), cancel = button(dock, 'Cancel');
    await expect(apply).toBeVisible();
    await expect(cancel).toBeVisible();
    for (const control of [apply, cancel]) {
      const { width, height } = await control.boundingBox();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    }
    for (const [group, less, more] of [[units, 'Fewer units', 'More units'], [ask, 'Lower ask', 'Raise ask']]) {
      const down = button(group, less), up = button(group, more);
      await expect(down).toBeVisible();
      await expect(up).toBeVisible();
      const [left, right] = await Promise.all([down.boundingBox(), up.boundingBox()]);
      expect(Math.min(left.width, left.height, right.width, right.height)).toBeGreaterThanOrEqual(44);
      expect(left.x + left.width).toBeLessThanOrEqual(right.x);
    }
    const [unitsBox, askBox] = await Promise.all([units.boundingBox(), ask.boundingBox()]);
    expect(unitsBox.x + unitsBox.width <= askBox.x || unitsBox.y + unitsBox.height <= askBox.y).toBe(true);
    await expect(button(units, 'Fewer units')).toBeDisabled();
    await press(button(units, 'More units'));
    await expect(units.getByText('2', {exact: true})).toBeVisible();
    await expect(ask.getByText('4 gold', {exact: true})).toBeVisible();
    const price = await snapshot(page, info, 'M172', menu, standOwner);
    await press(button(ask, 'Raise ask'));
    await expect(ask.getByText('5 gold', {exact: true})).toBeVisible();
    await expect(units.getByText('2', {exact: true})).toBeVisible();
    await press(apply);
    const snapshotState = () => page.evaluate(() => {
      const farm = __bw.A.worlds[__bw.A.world].farm;
      return {listing: farm.stands[1].listings['crop:oats'], carried: __bw.S.farmGoods['crop:oats']??0, gold: farm.gold};
    });
    const listed = await snapshotState();
    expect(listed.listing).toMatchObject({stock: 2, price: 5});
    expect(listed.carried).toBe(5);
    await back(page, price, entrance);

    await selectRegisteredSection(market, 'sell', 'section');
    await registeredAction(market, 'toggle', 'oats').click();
    await button(market,'Max').click();
    const total=market.locator('.menu-ui-dock-amount .menu-ui-amount-value');
    await expect(total).toHaveText('+10');
    await registeredAction(market, 'submit').click();
    await expect(market).toContainText('Baker paid your household 10 gold for 5 oat bundles.');
    const sold=await snapshotState();
    expect(sold).toEqual({...listed,carried:0,gold:listed.gold+10});

    await finish(page,market,[price],'tallyport-market-stand-oats');
    const rolled=await page.evaluate(()=>{
      const farm=__bw.A.worlds[__bw.A.world].farm;
      const before=Farm.currentDay(farm);
      Farm.advance(farm,(before+1)*Farm.day-farm.time+1);
      __bw.save();
      const shop=farm.stands[1];
      return {before, after:Farm.currentDay(farm), standDay:shop.day, ask:shop.listings['crop:oats'].price};
    });
    expect(rolled).toMatchObject({after:rolled.before+1,standDay:rolled.before+1,ask:listed.listing.price});
    const next=await visit(page,'farmmarket','market');
    await selectRegisteredSection(next.menu,'services','section');
    const rolloverCaller=await readRouteEvidence(page);
    const rolloverEntrance=registeredAction(next.menu,'stand');
    await rolloverEntrance.click();
    const rollover=registeredPage(page,'market.services.stand');
    await expect(rollover.getByRole('heading',{name:'Market stand'})).toBeVisible();
    await expect(registeredAction(rollover,'details',oats)).toBeVisible();
    const afterRollover=await snapshot(page,info,'P07',rollover,rolloverCaller);
    await back(page,afterRollover,rolloverEntrance);
    await finish(page,next.menu,[afterRollover],'tallyport-market-stand-oats');
  }

  async function workbench(page, info) {
    const enchantable = await page.evaluate(() => {
      Dev.resources({gold: 500});
      const item = Dev.grant({weapon: 'swords', equip: false});
      __bw.S.scr.c1 = 1;
      return item.id;
    });
    const {menu, caller, open} = await visit(page, 'bench', 'profession.workbench', 'Open workbench');
    await expect(menu.getByRole('heading', {name: 'Workbench', exact: true})).toBeVisible();
    await expect(rowAction(menu, 'inspect').first()).toBeVisible();
    const work = await snapshot(page, info, 'M127', menu, caller);
    const items = [work];
    for (const [id, action, route] of [
      ['M128', 'materials', 'profession.materials'], ['M129', 'enchant', 'profession.enchant'],
      ['M132', 'scrolls', 'profession.scrolls'],
    ]) {
      const opener = registeredAction(menu, action);
      const parent = await readRouteEvidence(page);
      await opener.click();
      const child = registeredPage(page, route);
      await expect(child.getByRole('heading', {level: 2})).toBeVisible();
      if (action === 'materials') await expect(rowAction(child, 'select').first()).toBeVisible();
      if (action === 'scrolls') {
        await expect(child).toContainText('Scrolls and spell pages');
        await expect(registeredAction(child,'select','c1')).toBeVisible();
      }
      const screen = await snapshot(page, info, id, child, parent);
      items.push(screen);
      if (action === 'enchant') {
        const offer = rowAction(child, 'inspect').and(child.locator('[data-menu-target^=' + JSON.stringify(enchantable + ':') + ']')).first();
        await expect(offer).toBeVisible();
        const reviewCaller = await readRouteEvidence(page);
        const gold = await page.evaluate(() => __bw.S.gold);
        await offer.click();
        const preview = registeredPage(page, 'profession.enchant.preview');
        await expect(rowAction(preview, 'run')).toBeVisible();
        const reviewed = await snapshot(page, info, 'M130', preview, reviewCaller);
        items.push(reviewed);
        await back(page, reviewed, offer);
        expect(await page.evaluate(() => __bw.S.gold)).toBe(gold);
      }
      await back(page, screen, opener);
    }
    await verifyBack(page, work, open);
    await finish(page, caller.entry ? registeredPage(page, caller.entry.pageId) : menu, items, 'tallyport-workbench');
  }

  async function household(page, info) {
    await page.evaluate(() => {
      const [centerX, centerY] = Scene.towns()[1];
      const {world} = Scene.debug();
      let position;
      for (let radius = 16; radius < 65 && !position; radius++) {
        for (let y = centerY - radius; y <= centerY + radius && !position; y++) {
          for (const x of [centerX - radius, centerX + radius]) {
            if (Scene.estateRegion(x, y) !== 1 || Scene.homeFits(x, y, 3, 2) ||
                !world.forageReach[(y + 2) * world.w + x + 1]) continue;
            position = [x, y];
            break;
          }
        }
      }
      if (!position) throw Error('No available site for the disposable farm cottage');
      const id = 'menu-gallery-farm';
      const [x, y] = position;
      const home = {id, x, y, w: 3, h: 2, r: 1, shape: 0, mat: 2, chest: [], garden: 1, name: 'Gallery Cottage'};
      __bw.S.homes.push(home);
      Scene.addHome(home);
      const farm = __bw.A.worlds[__bw.A.world].farm ||= Farm.create();
      farm.gold = 100;
      __bw.S.farmGoods = {'seed:oats': 3, 'crop:oats': 5};
      farm.parcels[id] = {tiles: {
        '0,0': {id: Farm.tileId(id, '0,0'), soil: 'rough', crop: null},
        '1,0': {id: Farm.tileId(id, '1,0'), soil: 'tilled', crop: null},
        '0,1': {id: Farm.tileId(id, '0,1'), soil: 'tilled', crop: {id: 'oats', life: Farm.nextId(farm), elapsed: 240000, care: 0}},
      }, furrows: []};
      farm.chests[id] = {'crop:oats': 2};
      farm.stable.capacity = 1;
      farm.stable.animals['gallery-pony'] = {species: 'pony', name: 'Gallery Pony', cargo: {'crop:oats': 2},
        rider: null, stall: 'stall-1'};
      __bw.save();
    });
    await contact(page, 'myhome');
    const home = registeredPage(page, 'estate.manage');
    const enter = button(home, 'Household farm');
    const homeCaller = await readRouteEvidence(page);
    await enter.click();
    const menu = registeredPage(page, 'farm');
    await expect(menu.getByRole('heading', {name: 'Household farm'})).toBeVisible();
    const opened = await snapshot(page, info, 'M162', menu, homeCaller);
    const reports = [opened];
    const farm = () => page.evaluate(() => structuredClone(__bw.A.worlds[__bw.A.world].farm));

    for (const [id, cell, action, label] of [
      ['M163', '0,0', 'clear', 'Clear plot'], ['M164', '1,0', 'oats', 'Select Oats · 1 gold'],
      ['M165', '0,1', 'tend', 'Water'],
    ]) {
      const opener = registeredAction(menu, 'open-farm', cell);
      const parent = await readRouteEvidence(page);
      await opener.click();
      const plot = registeredPage(page, 'farm.plot');
      const act = registeredAction(plot, 'farm-command', action);
      await expect(act).toHaveAccessibleName(label);
      const record = await snapshot(page, info, id, plot, parent);
      reports.push(record);
      if (action !== 'oats') {
        const before = (await farm()).parcels['menu-gallery-farm'].tiles[cell];
        await act.click();
        await expect.poll(async () => (await farm()).parcels['menu-gallery-farm'].tiles[cell]).not.toEqual(before);
      } else {
        expect((await farm()).parcels['menu-gallery-farm'].tiles[cell].crop).toBeNull();
      }
      await back(page, record, opener);
    }

    const workersLauncher = button(menu, 'Farmhands');
    const workersCaller = await readRouteEvidence(page);
    await workersLauncher.click();
    const workers = registeredPage(page, 'farm.workers');
    await button(workers, 'Hire · 12 gold').click();
    await expect.poll(async () => Object.keys((await farm()).workers)).toHaveLength(1);
    await expect(workers.getByRole('button', {name: /^Assign /}).first()).toBeVisible();
    const workersRecord = await snapshot(page, info, 'M166', workers, workersCaller);
    reports.push(workersRecord);
    await back(page, workersRecord, workersLauncher);

    const chestLauncher = button(menu, 'Farm chest');
    const chestCaller = await readRouteEvidence(page);
    await chestLauncher.click();
    const chest = registeredPage(page, 'farm.storage');
    const seeChest=button(chest,'View chest');
    const chestBag=await readRouteEvidence(page);
    await seeChest.click();
    await expect(registeredAction(chest, 'farm-command', 'crop:oats')).toHaveAccessibleName('Oat bundle · 2');
    const chestRecord = await snapshot(page, info, 'M167', chest, chestBag);
    reports.push(chestRecord);
    await back(page, chestRecord, seeChest);
    await button(chest,'Back').click();
    expect((await readRouteEvidence(page)).entry?.instanceId).toBe(chestCaller.entry.instanceId);
    await expect(chestLauncher).toBeFocused();

    const stableLauncher = button(menu, 'Farm stable');
    const stableCaller = await readRouteEvidence(page);
    await stableLauncher.click();
    const stable = registeredPage(page, 'farm.stable');
    const pony = registeredAction(stable, 'open-farm', 'gallery-pony');
    await expect(pony).toHaveAccessibleName(/^Gallery Pony/);
    const stableRecord = await snapshot(page, info, 'M168', stable, stableCaller);
    reports.push(stableRecord);
    const ponyCaller = await readRouteEvidence(page);
    await pony.click();
    const animal = registeredPage(page, 'farm.animal');

    const cargoLauncher = button(animal, 'Cargo');
    const cargoCaller = await readRouteEvidence(page);
    await cargoLauncher.click();
    const cargo = registeredPage(page, 'farm.cargo');
    const seeCargo=button(cargo,'View cargo');
    const cargoBag=await readRouteEvidence(page);
    await seeCargo.click();
    await expect(registeredAction(cargo, 'farm-command', 'crop:oats')).toHaveAccessibleName('Oat bundle · 2');
    const cargoRecord = await snapshot(page, info, 'M169', cargo, cargoBag);
    reports.push(cargoRecord);
    await back(page, cargoRecord, seeCargo);
    await button(cargo,'Back').click();
    expect((await readRouteEvidence(page)).entry?.instanceId).toBe(cargoCaller.entry.instanceId);
    await expect(cargoLauncher).toBeFocused();

    const nameLauncher = button(animal, 'Name');
    const nameCaller = await readRouteEvidence(page);
    await nameLauncher.click();
    const form = registeredPage(page, 'profession.form');
    const text = form.getByRole('textbox', {name: 'Name', exact: true});
    await expect(text).toBeEditable();
    const nameRecord = await snapshot(page, info, 'M170', form, nameCaller);
    reports.push(nameRecord);
    await back(page, nameRecord, nameLauncher);
    await nameLauncher.click();
    await text.fill('Fern');
    await registeredAction(form, 'form-save').click();
    await expect(animal.getByRole('heading', {name: 'Fern'})).toBeVisible();
    expect((await farm()).stable.animals['gallery-pony'].name).toBe('Fern');

    await button(animal, 'Release Fern').click();
    await expect(button(animal, 'Confirm')).toBeVisible();
    const release = await snapshot(page, info, 'M171', animal, ponyCaller);
    reports.push(release);
    await button(animal, 'Cancel').click();
    expect((await farm()).stable.animals['gallery-pony']).toMatchObject({name: 'Fern', cargo: {'crop:oats': 2}});
    await back(page, release, pony);
    await back(page, stableRecord, stableLauncher);
    await back(page, opened, enter);
    await finish(page, home, reports, 'disposable-cottage-plots-chest-and-stable');

    const seedBalance=await page.evaluate(()=>__bw.S.farmGoods['seed:oats']);
    const householdGold=(await farm()).gold;
    await contact(page,'myhome');
    await enter.click();
    await registeredAction(menu,'open-farm','1,0').click();
    await registeredAction(registeredPage(page,'farm.plot'),'farm-command','oats').click();
    await expect(page.locator('#registered-menu')).toBeHidden();
    const plotName=await page.evaluate(()=>{
      const plot=Scene.find(e=>e.kind==='farmplot'&&e.homeId==='menu-gallery-farm'&&e.cell==='1,0');
      if(!plot)throw Error('Missing the real tilled plot for seed placement');
      Scene.hop(plot.x,plot.y);
      return plot.name;
    });
    const target=page.locator('#world-contact');
    await expect(target).toHaveAccessibleName(plotName);
    await target.click();
    await expect.poll(async()=> (await farm()).parcels['menu-gallery-farm'].tiles['1,0'].crop?.id).toBe('oats');
    expect((await farm()).gold).toBe(householdGold-1);
    expect(await page.evaluate(()=>__bw.S.farmGoods['seed:oats'])).toBe(seedBalance-1);
  }

  async function guides(page, info) {
    await page.evaluate(() => {
      const {S:actor,A}=__bw;
      const farm=A.worlds[A.world].farm ||= Farm.create();
      const context={actor,worldId:A.world,inventory:ProfessionInventory};
      for (const [kitId,tool] of [['field',FarmField.tools.hoe],['taming',FarmField.tools.crook],['fishing',null]]) {
        if (ProfessionInventory.view(actor,A.world,kitId).tier) continue;
        if(tool){
          if(!FieldKits.grant({...context,kitId},tool))throw Error('Could not prepare '+kitId);
        }else{
          const quote=ProfessionInventory.quote(context,{kind:'grant',kitId});
          if(!quote.ok||!ProfessionInventory.apply(context,quote).ok)throw Error('Could not prepare '+kitId);
        }
      }
      Object.assign(farm.books,{plants:true,creatures:true,fishing:true});
      __bw.save();
    });
    const bagOpener = page.locator('#nav').getByRole('button', {name: 'Bag', exact: true});
    await bagOpener.click();
    const bag = registeredPage(page, 'bag.items');
    const items = [];
    for (const [directoryId, entryId, kitId, bookId, bookName, speciesId, speciesName] of [
      ['M156', 'M157', 'field', 'plants', 'Herbalist’s Atlas', 'plant.oats', 'Oats'],
      ['M158', 'M153', 'taming', 'creatures', 'Field Guide to Creatures', 'a11', 'Dock Cat'],
      ['M159', 'M160', 'fishing', 'fishing', 'Fishing Waters', 'fish.harbor-sprat', 'Harbor Sprat'],
    ]) {
      const kitOpener=registeredAction(bag, 'bag.openKit', kitId);
      const bagCaller=await readRouteEvidence(page);
      await kitOpener.click();
      const kit=registeredPage(page, 'bag.kit');
      const cover=registeredAction(kit, 'bag.readGuide', bookId);
      const kitCaller=await readRouteEvidence(page);
      await cover.click();
      const list=registeredPage(page, 'bag.guides');
      await expect(list.getByRole('heading', {name:bookName,exact:true})).toBeVisible();
      const species=registeredAction(list, 'guide.open', speciesId);
      await expect(species).toBeEnabled();
      const directory=await snapshot(page, info, directoryId, list, kitCaller);
      items.push(directory);
      const search=list.getByRole('searchbox', {name:'Find a species'});
      await search.fill(speciesName);
      const listCaller=await readRouteEvidence(page);
      await species.click();
      const detail=registeredPage(page, 'bag.guide.entry');
      await expect(detail.getByRole('heading', {name:speciesName,exact:true})).toBeVisible();
      await expect(registeredAction(detail, 'guide.map', speciesId)).toBeEnabled();
      const entry=await snapshot(page, info, entryId, detail, listCaller);
      items.push(entry);
      await back(page, entry, species);
      await expect(search).toHaveValue(speciesName);
      await back(page, directory, cover);
      await button(kit, 'Back').click();
      expect((await readRouteEvidence(page)).entry?.instanceId).toBe(bagCaller.entry.instanceId);
      await expect(kitOpener).toBeFocused();
    }
    await finish(page, bag, items, 'owned-field-satchel-tamer-kit-and-tackle-box-guides');
    await expect(bagOpener).toBeFocused();
  }

  async function taming(page, info) {
    await page.evaluate(() => {
      Dev.teleport({region:2});
      const {S,A}=__bw, {world}=Scene.debug();
      const farm=A.worlds[A.world].farm ||= Farm.create();
      const market=world.ents.find(e=>e.kind==='farmmarket'&&e.r===2);
      let position;
      const clear=(x,y)=>{
        const i=y*world.w+x;
        return !world.solid[i]&&!world.occ.has(i)&&world.t[i]!==4&&world.reg[i]===2&&
          !world.ents.some(e=>!e.farmEntity&&Math.hypot(e.x-x,e.y-y)<2);
      };
      for(let distance=8;distance<32&&!position;distance++){
        for(const [x,y] of [[market.x+distance,market.y+4],[market.x-distance,market.y+4]]){
          if([0,1,2,3,4].every(dx=>clear(x+dx,y))){position=[x,y];break;}
        }
      }
      if(!position)throw Error('No clear approach to the wild hart');
      S.sk.taming=29;
      S.farmGoods={'crop:clover':3};
      farm.stable.capacity=1;
      farm.sightings.hart={pos:position,life:Farm.nextId(farm),terrain:'bank'};
      Scene.hop(position[0]+1,position[1]);
      Scene.farmRefresh();
      __bw.save();
    });
    const openHart=async()=>{
      const opener=page.locator('#world-contact');
      await expect(opener).toHaveAccessibleName('Marsh hart');
      const before=await readRouteEvidence(page);
      await opener.click();
      const menu=registeredPage(page,'field.taming');
      await expect(menu).toBeVisible();
      return {before,menu};
    };
    const low=await openHart();
    await expect(low.menu).toContainText('Requires Taming 30');
    await expect(low.menu.getByRole('button',{name:/^Offer /})).toHaveCount(0);
    const gate=await snapshot(page,info,'M155',low.menu,low.before);
    await finish(page,low.menu,[gate],'brackwater-wild-hart-taming-29');

    await page.evaluate(()=>{ __bw.S.sk.taming=30; __bw.save(); });
    const live=await openHart();
    const offer=button(live.menu,'Offer Dusk clover sprig');
    const food=()=>page.evaluate(()=>__bw.S.farmGoods['crop:clover']);
    const offering=await snapshot(page,info,'M173',live.menu,live.before);
    const caller=await readRouteEvidence(page);
    await offer.click();
    const encounter=page.locator('#enc');
    await button(encounter,'Tame Answer with SQL').click();
    await expect(encounter.locator('#sql')).toBeVisible();
    await expect(encounter).toContainText('First submission spends 1 dusk clover sprig');
    expect(await food()).toBe(3);
    const activity=registeredPage(page,'profession.activity');
    const challenge=await snapshot(page,info,'M174',activity,caller);
    await encounter.locator('#sql').fill(await page.evaluate(()=>__bw.Q.task.sql));
    await encounter.locator('#kb [data-fn=run]').click();
    await expect(encounter.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','30');
    expect(await food()).toBe(2);
    await encounter.getByRole('button',{name:/Leave/}).click();
    const leave=page.getByRole('alertdialog',{name:'Leave and resume taming later?'});
    await expect(leave).toBeVisible();
    await button(leave,'Cancel').click();
    await expect(encounter.getByRole('meter',{name:'Tamed'})).toHaveAttribute('aria-valuenow','30');
    await encounter.getByRole('button',{name:/Leave/}).click();
    await button(leave,'Leave').click();
    await expect(live.menu).toBeVisible();
    challenge.back=(await readRouteEvidence(page)).entry;
    expect(challenge.back.instanceId).toBe(caller.entry.instanceId);
    await expect(button(live.menu,'Continue tame')).toBeVisible();
    expect(await food()).toBe(2);
    await finish(page,live.menu,[offering,challenge],'brackwater-wild-hart-taming-30');
  }

  async function mixedBasket(page, info) {
    const stock=await page.evaluate(()=>{
      Dev.resources({gold:400});
      const a=__bw.makeItem('common',1,'weapon','fencing',{source:'shop'});
      const b=__bw.makeItem('common',1,'weapon','archery',{source:'shop'});
      __bw.S.stall={r:1,n:0,stock:[a,b]};
      for(let count=__bw.S.inv.length;count<59;count++)Dev.grant({weapon:'swords',equip:false});
      return [a.id,b.id];
    });
    const state=()=>page.evaluate(()=>({gold:__bw.S.gold,bag:__bw.S.inv.map(item=>item.id),
      stock:__bw.S.stall.stock.map(item=>item.id)}));
    const {menu,caller}=await visit(page,'stallkeep','shop.stallkeeper');
    const submit=registeredAction(menu,'submit');
    const clear=registeredAction(menu,'clear');
    const select=id=>registeredAction(menu,'toggle',id);
    const initial=await state();
    expect(initial.bag).toHaveLength(59);
    for(const id of stock)await select(id).click();
    await expect(submit).toBeDisabled();
    await expect(menu).toContainText('The basket exceeds your bag capacity.');
    expect(await state()).toEqual(initial);
    await clear.click();

    await page.evaluate(()=>{
      const held=new Set(Object.values(__bw.S.eq));
      const spare=__bw.S.inv.findIndex(item=>!held.has(item.id));
      if(spare<0)throw Error('The full-bag fixture needs an unworn spare');
      __bw.S.inv.splice(spare,1);
    });
    for(const id of stock)await select(id).click();
    const before=await state();
    const refreshQuote=async()=>{
      const detail=registeredAction(menu,'details',stock[0]);
      await detail.click();
      await button(registeredPage(page,'market.details'),'Back').click();
      await expect(detail).toBeFocused();
    };
    await page.evaluate(id=>{__bw.S.stall.stock.find(item=>item.id===id).rarity='uncommon';},stock[0]);
    await refreshQuote();
    await expect(submit).toBeDisabled();
    await expect(menu).toContainText('Review the current unit price');
    expect(await state()).toEqual(before);
    const review=registeredAction(menu,'review',stock[0]);
    await expect(review).toBeEnabled();
    await review.click();
    await expect(submit).toBeEnabled();

    // Cancel the close with a mixed basket, then prove an independently removed offer is rejected.
    await button(menu,'Close').click();
    const discard=page.getByRole('alertdialog',{name:'Discard your basket?'});
    await button(discard,'Cancel').click();
    for(const id of stock)await expect(select(id)).toHaveAttribute('aria-pressed','true');
    await page.evaluate(id=>{
      const stock=__bw.S.stall.stock;
      window.galleryRemovedOffer=stock.splice(stock.findIndex(row=>row.id===id),1)[0];
    },stock[1]);
    const missing=await state();
    await refreshQuote();
    await expect(submit).toBeDisabled();
    await expect(menu).toContainText('No longer available');
    expect(await state()).toEqual(missing);

    await clear.click();
    await page.evaluate(()=>{
      __bw.S.stall.stock.push(window.galleryRemovedOffer);
      delete window.galleryRemovedOffer;
    });
    // Changing to another section and back refreshes the live offer list.
    await selectRegisteredSection(menu,'services','section');
    await selectRegisteredSection(menu,'buy','section');
    for(const id of stock)await select(id).click();
    const selected=await snapshot(page,info,'P06',menu,caller);
    const price=await menu.locator('.menu-ui-dock-amount .menu-ui-amount-value').textContent();
    const amount=Number(price.replace(/[^0-9]/g,''));
    expect(amount).toBeGreaterThan(0);
    await submit.dblclick();
    await expect(menu).toContainText('Bought 2 items');
    await expect.poll(state).toEqual({gold:before.gold-amount,bag:[...before.bag,...stock],stock:[]});
    await finish(page,menu,[selected],'tallyport-mixed-gear-cart-live-revalidation');
  }

  async function forage(page, info) {
    const {speech,speechText,advanceToPassage}=require('./first-day-helper');
    await contact(page,'reidactor');
    const lesson=registeredPage(page,'dialogue.story');
    await expect(lesson.getByRole('heading',{name:'Reid Wagner',exact:true})).toBeVisible();
    const lessonCaller=await readRouteEvidence(page);
    await speech(page,'#say [data-a=reidlesson][data-id=oats]');
    await advanceToPassage(page,'Wild oats grow all over the place');
    await expect(speechText(page)).toContainText('Wild oats grow all over the place');
    expect(await page.evaluate(()=>ReidLessons.state(__bw.S).active)).toBe('oats');
    const lessonState=await snapshot(page,info,'M149',lesson,lessonCaller);
    await back(page,lessonState);
    await finish(page,lesson,[lessonState],'reid-nursery-foraging-lesson');

    const name=await page.evaluate(()=>{
      Scene.farmRefresh();
      const oats=Scene.find(e=>e.kind==='farmplant'&&e.farmKey===FarmField.lessonOatsKey);
      if(!oats)throw Error('The selected oats lesson did not spawn its live patch');
      Scene.hop(oats.x,oats.y);
      return oats.name;
    });
    const contactControl=page.locator('#world-contact');
    await expect(contactControl).toHaveAccessibleName(name);
    const fieldCaller=await readRouteEvidence(page);
    const count=await page.evaluate(()=>__bw.S.farmGoods?.['crop:oats']??0);
    await contactControl.click();
    const harvest=registeredPage(page,'field.harvest');
    const encounter=harvest.locator('#enc');
    await expect(encounter).toContainText('Forage Oats');
    const wild=await snapshot(page,info,'M154',harvest,fieldCaller);
    await encounter.locator('#sql').fill(await page.evaluate(()=>__bw.Q.task.sql));
    await encounter.locator('#kb [data-fn=run]').click();
    await expect(encounter).toContainText('Full result');
    expect(await page.evaluate(()=>__bw.S.farmGoods['crop:oats'])).toBeGreaterThan(count);
    await button(encounter,'Continue').click();
    const close=await expectSceneRestored(page,wild.entered.captured);
    const observation={id:wild.id,entry:wild.entered.entry,caller:null,back:null,
      actions:(await readRouteEvidence(page)).actions.slice(fieldCaller.actions.length),
      scene:wild.entered.captured,close};
    await recordObservation(page,wild,'reid-native-oat-patch',observation);
  }

  async function resident(page, info) {
    const {speech,registeredSpeech}=require('./first-day-helper');
    const before=await contact(page,'home');
    await expect(registeredSpeech(page)).toBeVisible();
    const resident=await readRouteEvidence(page);
    await speech(page,'#say [data-a=ctrade]');
    const menu=registeredPage(page,'shop.resident');
    await expect(menu).toBeVisible();
    const entered=await readRouteEvidence(page);
    const caller=entered.entry?.callerInstanceId===resident.entry?.instanceId?resident:before;
    const product=rowAction(menu,'inspect').first();
    await expect(product).toBeVisible();
    const recorded=await snapshot(page,info,'M124',menu,caller);
    const wallet=await page.evaluate(()=>__bw.S.gold);
    await product.click();
    const offer=registeredPage(page,'shop.offer');
    await expect(registeredAction(offer,'confirm')).toBeVisible();
    await button(offer,'Back').click();
    await expect(product).toBeFocused();
    expect(await page.evaluate(()=>__bw.S.gold)).toBe(wallet);
    await verifyBack(page,recorded);
    await finish(page,caller.entry?registeredPage(page,caller.entry.pageId):menu,[recorded],'tallyport-household-resident-trade');
  }

  async function orders(page, info) {
    const {person}=require('./first-day-helper');
    await person(page,'dojo',{steps:0,queries:0,fights:0});
    expect(await page.evaluate(()=>Scene.inHall())).toBe(1);
    const before=await contact(page,'master');
    const trainer=registeredPage(page,'dojo.training');
    const services=registeredPage(page,'services.town');
    await expect(trainer.or(services)).toBeVisible();
    if(await services.isVisible())await button(services,'Talk to the master').click();
    await expect(trainer).toBeVisible();
    const goods=rowAction(trainer,'dojo.advancement');
    await goods.click();
    const advancement=registeredPage(page,'dojo.advancement');
    await expect(advancement).toBeVisible();
    const parent=await readRouteEvidence(page);
    const orderBoard=rowAction(advancement,'dojo.openOrders');
    await orderBoard.click();
    const menu=registeredPage(page,'profession.orders');
    await expect(menu.getByRole('heading',{name:'Work orders',exact:true})).toBeVisible();
    const order=rowAction(menu,'inspect').first();
    await expect(order).toBeVisible();
    const entered=await readRouteEvidence(page);
    const caller=entered.entry?.callerInstanceId===parent.entry?.instanceId?parent:before;
    const recorded=await snapshot(page,info,'M131',menu,caller);
    await order.click();
    const details=registeredPage(page,'profession.order');
    await expect(details.getByRole('heading',{level:2})).toBeVisible();
    await button(details,'Back').click();
    await expect(order).toBeFocused();
    await verifyBack(page,recorded,caller.entry?orderBoard:undefined);
    await finish(page,caller.entry?advancement:menu,[recorded],'tallyport-dojo-advancement-orders');
  }

  return [
    ['M107 M108 M109 M110', gear],
    ['M111', bank],
    ['M114', (page, info) => catalogue(page, info, 'M114', 'peddler', 'shop.travel', 'ration')],
    ['M115', (page, info) => catalogue(page, info, 'M115', 'stablekeep', 'services.stable', 'bay')],
    ['M124', resident],
    ['M127 M128 M129 M130 M132', workbench],
    ['M131', orders],
    ['M149 M154', forage],
    ['M150 M161', fieldBooks],
    ['M151 M152', nursery],
    ['M153 M156 M157 M158 M159 M160', guides],
    ['M155 M173 M174', taming],
    ['M162 M163 M164 M165 M166 M167 M168 M169 M170 M171', household],
    ['M172 P07', stand],
    ['P06', mixedBasket],
  ];
}

function register({addCase, addGroup, ...helpers}) {
  if (process.env.BW_MENU_GALLERY_MATRIX !== '1') return;
  for (const [members, journey] of journeys(helpers)) {
    const cases = members.split(' ').map(id => ({id}));
    const run = async ({page, info}) => {
      info.setTimeout(150000);
      await helpers.installRouteProbe(page);
      await helpers.openGallery(page);
      await journey(page, info);
    };
    if (cases.length === 1) addCase({...cases[0], run});
    else addGroup({cases, run});
  }
}

module.exports = {register};
