'use strict';

const {test, expect} = require('@playwright/test');
const {observeErrors} = require('./flow');
const {sessionAction, chooseCreationAppearance} = require('./session-ui');
const {waitForSavedCharacter, nameAboard, deckSteps, cargoReply} = require('./intro-helper');
const {clickWorld} = require('./first-day-helper');
const {sizes, inspectMenu, captureMenu, captureNativePanel, writeObservation, writeSceneObservation} = require('./menu-gallery-matrix');
const {registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage} = require('./menu-helpers');
const {installRouteProbe, readRouteEvidence, expectSceneRestored} = require('./menu-route-probe');
const {historical} = require('../menu-route-crosswalk');
const {auditCoverage, plannedCases} = require('../menu-route-coverage');
const {installEstateSiteFixture, cancelEstatePreview} = require('./estate-site-fixture');

const planned = new Map(plannedCases().filter(row => ['G', 'I'].includes(row.owner)).map(row => [row.id, row]));
const menu = registeredPage;
const named = (root, name) => root.getByRole('button', {name, exact: true});
const heading = (root, name) => root.getByRole('heading', {name, exact: true});
const at = page => page.evaluate(() => Scene.pos());

async function boot(page) {
  await installRouteProbe(page);
  await installEstateSiteFixture(page);
  await page.goto('/__dev/game?visual_test=1');
  await page.waitForFunction(() => window.Dev || document.documentElement.dataset.devError, null, {timeout: 45000});
  expect(await page.evaluate(() => document.documentElement.dataset.devError)).toBeUndefined();
}

// Set up an adjacent stance, then use the game's ordinary contact dispatcher.
async function contact(page, kind, fields = {}, options = {}) {
  return page.evaluate(({kind, fields, options}) => {
    const actor = Scene.find(entity => entity.kind === kind &&
      Object.entries(fields).every(([key, value]) => entity[key] === value));
    if (!actor) throw Error('Missing ' + kind + ' contact ' + JSON.stringify(fields));
    const {map} = Scene.debug();
    const offsets = options.onTile ? [[0,0]] : [[0,1],[1,0],[-1,0],[0,-1]];
    const position = offsets.map(([dx, dy]) => [actor.x + dx, actor.y + dy]).find(([x,y]) => {
      const i=y*map.w+x;
      if (map.solid[i] || (!options.onTile && map.occ.has(i)) || map.t[i]===4) return false;
      Scene.hop(x,y);
      return Scene.farmReach(actor);
    });
    if (!position) throw Error('No reachable dry approach to ' + actor.name);
    const result = {name: actor.name, r: actor.r, hid: actor.hid, position};
    if (kind === 'roadsign') result.arms = Scene.cartographySign(actor);
    if (kind === 'ferry') {
      const leg = WorldServices.ferryDestination(Scene.ferries(), actor, Scene.pos());
      result.landing = leg && {at: leg.at, r: leg.r};
    }
    if (!options.prepareOnly) __bw.HOST.interact(actor);
    return result;
  }, {kind, fields, options});
}

function caseInfo(info, id) {
  return {
    project: info.project,
    outputPath: (...parts) => info.outputPath(id, ...parts),
    attach: (name, attachment) => info.attach(id + ' ' + name, attachment)
  };
}

async function captureState(context, id, root, output) {
  if (context.only && context.only !== id) return null;
  const {page, info, helpers} = context;
  if (helpers.inspectMenu && helpers.captureMenu) {
    return helpers.captureMenu(root, await helpers.inspectMenu(root), page, info, {id, variant:'default'});
  }
  const details = await root.evaluate(node => ({
    pageId: node.dataset.menuPage,
    family: node.dataset.menuFamily,
    viewport: {width: innerWidth, height: innerHeight}
  }));
  return captureMenu(root, details, page, output);
}

async function capture(context, id, pageId, fixture, caller = null) {
  const {page, info} = context;
  const root = menu(page, pageId);
  await expect(root).toBeVisible();
  const entered = await readRouteEvidence(page);
  expect(entered.entry.pageId).toBe(pageId);
  await expect(named(root, 'Close')).toHaveCount(1);
  await expect(root.locator('button[data-menu-action="back"]')).toHaveCount(caller ? 1 : 0);
  if (caller) expect(entered.entry.callerInstanceId).toBe(caller.entry.instanceId);
  const output = caseInfo(info, id);
  return {id, fixture, root, entered, caller, output, artifacts:await captureState(context,id,root,output)};
}

async function record({page, info, helpers}, sample, observation) {
  const {id, fixture, entered, output, artifacts, guarded} = sample;
  if (!artifacts) return;
  const spec = historical[id];
  if (spec && !guarded && spec.pageId === observation.entry.pageId) {
    expect(auditCoverage({list: () => entered.pages}, [id], [observation])).toEqual([]);
    const evidence = {id, variant:'default', fixture, ...artifacts, observation};
    if (helpers.inspectMenu && helpers.writeObservation) await helpers.writeObservation(page,info,evidence);
    else await writeObservation(page,output,evidence);
    return;
  }
  // Write the measured route as it ran. The shared register still requires
  // an approved crosswalk; an unmapped ID cannot take credit for this receipt.
  const receipt = {id, variant:'default', fixture, ...artifacts, observation,
    ...(guarded ? {guardedReturn:'discarded through confirmation'} : {})};
  if (helpers.inspectMenu && helpers.writeObservation) await helpers.writeObservation(page,info,receipt);
  else await writeObservation(page,output,receipt);
}

async function sceneRestored({page}, scene) {
  if (await named(page,'Open map').isVisible()) return expectSceneRestored(page,scene);
  await expect(page.locator('#registered-menu')).toBeHidden();
  const after = await readRouteEvidence(page);
  expect(after.entry).toBeNull();
  expect(after.restored).toBe(scene);
  return after.restored;
}

async function finish(context, sample, closeRoot = sample.root) {
  const {page} = context;
  const {id, root, entered, caller} = sample;
  let back = null;
  if (caller) {
    await root.locator('button[data-menu-action="back"]').click();
    back = (await readRouteEvidence(page)).entry;
    expect(back.instanceId).toBe(caller.entry.instanceId);
    expect(back.pageId).toBe(caller.entry.pageId);
    expect(back.section).toBe(caller.entry.section);
  }
  await closeRegisteredPage(closeRoot);
  const close = await sceneRestored(context,entered.captured);
  await record(context,sample,{id, entry:entered.entry, caller:caller?.entry ?? null, back,
    actions:entered.actions.slice(caller?.actions.length ?? 0), scene:entered.captured, close});
}

async function report(context, id, pageId, fixture, caller = null, closeRoot = null) {
  const sample = await capture(context, id, pageId, fixture, caller);
  await finish(context, sample, closeRoot ?? sample.root);
}

async function mapViews(context) {
  const {page} = context;
  await page.evaluate(() => { __bw.S.cartography.maps = {1:true}; });
  const map = menu(page, 'map');
  const views = map.getByRole('navigation', {name:'Map views'});
  const origin = await at(page);
  const fog = await page.evaluate(() => __bw.CMap.snapshot().explored);
  for (const [id, label, chart] of [
    ['M025','Town','Tallyport town chart'],
    ['M027','Region','Tallyport regional chart'],
    ['M028','World','Chart of Brasswake']
  ]) {
    const opener = page.getByRole('button', {name:'Open map', exact:true});
    await opener.click();
    await named(views, label).click();
    await expect(named(views, label)).toHaveAttribute('aria-pressed','true');
    await expect(views.locator('button[aria-pressed=true]')).toHaveCount(1);
    await expect(map.getByRole('img', {name:chart, exact:true})).toBeVisible();
    if (label === 'Town') await expect(map.getByRole('img', {name:'You are here'})).toBeInViewport();
    await report(context, id, 'map', 'personal-map-with-tallyport-survey');
    await expect(opener).toBeFocused();
    expect(await at(page)).toEqual(origin);
    expect(await page.evaluate(() => __bw.CMap.snapshot().explored)).toBe(fog);
  }
}

async function locationReports(context) {
  const {page} = context;
  const landmark = await contact(page, 'landmark', {place:'marigold'});
  const mapReport = menu(page, 'map.location');
  await expect(heading(mapReport, landmark.name)).toBeVisible();
  await expect(mapReport).toContainText('The Marigold is moored at Tallyport');
  await report(context, 'M026', 'map.location', 'marigold-quay-landmark');
  expect(await at(page)).toEqual(landmark.position);

  const sign = await contact(page, 'roadsign', {r:1});
  expect(sign.arms.length).toBeGreaterThan(0);
  await expect(heading(mapReport, sign.name)).toBeVisible();
  for (const arm of sign.arms) {
    await expect(mapReport.getByText(arm.name, {exact:true}).locator('..')).toContainText(arm.direction);
  }
  await report(context, 'M030', 'map.location', 'tallyport-road-sign');
  expect(await at(page)).toEqual(sign.position);
}

async function chartShop(context) {
  const {page} = context;
  await page.evaluate(() => Dev.resources({gold:600}));
  const cartographer = await contact(page, 'cartographer', {r:1});
  const shop = menu(page, 'map.cartographer');
  await expect(heading(shop, cartographer.name)).toBeVisible();
  await expect(shop).toContainText('Tallyport map');
  const stock = registeredAction(shop, 'buy-chart', 'region-1');
  await expect(stock).toBeEnabled();
  const before = await page.evaluate(() => ({gold:__bw.S.gold, maps:__bw.CMap.snapshot().maps}));
  await report(context, 'M033', 'map.cartographer', 'tallyport-cartographer-stock');

  await contact(page, 'cartographer', {r:1});
  const caller = await readRouteEvidence(page);
  const consult = registeredAction(shop, 'consult', '1');
  await consult.click();
  const chart = menu(page, 'map.chart');
  await expect(heading(chart, 'Tallyport wall chart')).toBeVisible();
  await expect(chart.locator('.cmap-frame img')).toBeVisible();
  await expect(chart.getByRole('button', {name:/^Travel/})).toHaveCount(0);
  await report(context, 'M034', 'map.chart', 'cartographer-wall-chart', caller, shop);

  await contact(page, 'cartographer', {r:1});
  const huntCaller = await readRouteEvidence(page);
  await registeredAction(shop, 'hunt', '1').click();
  const directory = menu(page, 'map.hunting');
  await expect(heading(directory, 'Where can I hunt?')).toBeVisible();
  await expect(directory.locator('[data-menu-action="discipline"]').first()).toBeEnabled();
  await report(context, 'M035', 'map.hunting', 'cartographer-hunting-directory', huntCaller, shop);
  expect(await page.evaluate(() => ({gold:__bw.S.gold, maps:__bw.CMap.snapshot().maps}))).toEqual(before);
}

async function atlasDisplay(context) {
  const {page} = context;
  const origin = await contact(page, 'atlasdisplay', {r:8});
  const atlas = menu(page,'map.atlas');
  await expect(heading(atlas,'Grand Atlas of Brasswake')).toBeVisible();
  await expect(atlas).toContainText('all eight regional maps');
  await expect(atlas.getByRole('button', {name:/^Travel/})).toHaveCount(0);
  await report(context, 'M032', 'map.atlas', 'capital-atlas-display-without-all-surveys');
  expect(await at(page)).toEqual(origin.position);
}

async function ferryContact(context) {
  const {page} = context;
  const ferry = await contact(page,'ferry',{route:'tallyport-brackwater',side:'from'});
  const crossing = menu(page,'travel.ferry');
  await expect(heading(crossing,ferry.name)).toBeVisible();
  await expect(crossing).toHaveClass(/menu-ui-surface-conversation/);
  await expect(crossing).toContainText('I can take you to Brackwater whenever you’re ready. It’s a free crossing.');
  const board = crossing.getByRole('button',{name:'Board for Brackwater',exact:true});
  const stay = crossing.getByRole('button',{name:'Stay ashore',exact:true});
  await expect(board).toBeEnabled();
  await expect(stay).toBeEnabled();
  const [boardBox, stayBox] = await Promise.all([board.boundingBox(), stay.boundingBox()]);
  expect(boardBox.width).toBeGreaterThanOrEqual(44);
  expect(boardBox.height).toBeGreaterThanOrEqual(44);
  expect(boardBox.width).toBeCloseTo(stayBox.width, 0);
  expect(boardBox.height).toBeCloseTo(stayBox.height, 0);
  const gold = await page.evaluate(() => __bw.S.gold);
  const stale = await board.elementHandle();
  await report(context,'M031','travel.ferry','mainland-island-ferry-offer');
  await stale.dispatchEvent('click');
  expect(await at(page)).toEqual(ferry.position);
  expect(await page.evaluate(() => __bw.S.gold)).toBe(gold);
  expect(ferry.landing).toMatchObject({r:2,at:expect.any(Array)});
  await contact(page,'ferry',{route:'tallyport-brackwater',side:'from'});
  await board.click();
  await page.waitForFunction(landing => {
    const [x,y]=Scene.pos();
    return Scene.region()===landing.r && !Scene.traveling() &&
      Math.abs(x-landing.at[0])+Math.abs(y-landing.at[1])<=2;
  },ferry.landing);
  expect(await page.evaluate(() => __bw.S.gold)).toBe(gold);
}

async function townServices(context) {
  const {page} = context;
  await page.evaluate(() => Dev.resources({gold:100}));
  for (const [id, kind, label, cost, pageId] of [
    ['M112','healer','Bind my wounds',3,'shop.healer'],
    ['M113','tavern','A meal and a bed',4,'services.town']
  ]) {
    const before = await page.evaluate(() => {
      __bw.S.hp = Math.max(1,__bw.maxHp() - 12);
      return {gold:__bw.S.gold, maxHp:__bw.maxHp()};
    });
    const actor = await contact(page,kind,{r:1});
    const directory = menu(page,pageId);
    await expect(heading(directory,actor.name)).toBeVisible();
    if (kind === 'healer') {
      const draught = registeredAction(directory,'toggle','town-draught');
      const bandages = registeredAction(directory,'toggle','town-bandages');
      await expect(draught).toBeEnabled();
      await expect(bandages).toBeEnabled();
      await draught.click();
      await bandages.click();
      const buyState = () => page.evaluate(() => [__bw.S.gold,__bw.S.tonics,__bw.S.bandages]);
      const beforeReview = await buyState();
      await registeredAction(directory,'review-purchase').click();
      const review = menu(page,'shop.healer.review');
      await expect(review.locator('[data-menu-row="town-bandages"] .menu-ui-count')).toHaveText('1');
      await expect(review.locator('.menu-ui-dock-amount')).toHaveAttribute('aria-label', /11 gold/);
      await named(review,'Back').click();
      expect(await buyState()).toEqual(beforeReview);
      await registeredAction(directory,'clear').click();
      await selectRegisteredSection(directory,'services','section');
    }
    const rest = directory.getByRole('button',{name:new RegExp('^' + label)});
    await expect(rest).toBeEnabled();
    const sample = await capture(context,id,pageId,'injured-character-' + kind);
    await rest.click();
    await expect.poll(() => page.evaluate(() => ({hp:__bw.S.hp, gold:__bw.S.gold})))
      .toEqual({hp:before.maxHp, gold:before.gold-cost});
    await expect(directory).toBeHidden();
    const {entered} = sample;
    const close = await sceneRestored(context,entered.captured);
    await record(context,sample,{id, entry:entered.entry, caller:null, back:null,
      actions:(await readRouteEvidence(page)).actions, scene:entered.captured, close});
  }
}

async function harborTower(context) {
  const {page} = context;
  const actor = await contact(page,'lookout',{r:1});
  const lookout = menu(page,'town.harbor');
  await expect(heading(lookout,actor.name)).toBeVisible();
  await expect(lookout).toContainText('where the road turns north');
  const open = named(lookout,'Open the Map');
  await expect(open).toBeEnabled();
  await report(context,'M116','town.harbor','harbor-tower-lookout');
  expect(await at(page)).toEqual(actor.position);
  await contact(page,'lookout',{r:1});
  await open.click();
  await expect(menu(page,'map').getByRole('region',{name:'Personal map'})).toBeVisible();
  await closeRegisteredPage(menu(page,'map'));
}

async function readPassages(root) {
  const next = named(root,'Continue');
  for (let passage = 0; passage < 16 && await next.isVisible(); passage++) await next.click();
  await expect(next).toBeHidden();
}

async function rivalAndSponsorship(context) {
  const {page} = context;
  const rival = await contact(page,'rival',{r:1});
  const choices = menu(page,'town.rivals');
  await expect(heading(choices,rival.name)).toBeVisible();
  await expect(choices).toContainText(/Win .* gold.*if correct/);
  const duel = named(choices,'Duel');
  await expect(duel).toBeEnabled();
  await report(context,'M118','town.rivals','tallyport-rival-offered-purse');
  expect(await at(page)).toEqual(rival.position);

  await require('./legacy-examiner').legacyExaminer(page);
  const examiner = await contact(page,'boss',{r:1});
  await expect(heading(choices,examiner.name)).toBeVisible();
  await readPassages(choices);
  const offer = named(choices,'Represent Tallyport');
  await expect(offer).toBeEnabled();
  await expect(named(choices,'Decide later')).toBeEnabled();
  const stale = await offer.elementHandle();
  await report(context,'M120','town.rivals','varrick-first-sponsorship-offer');
  await stale.dispatchEvent('click');
  expect(await page.evaluate(() => SliceTrials.sponsored(__bw.S))).toBe(false);
}

async function residentErrand(context) {
  const {page} = context;
  const id = await page.evaluate(() => {
    const home = Scene.find(entity => entity.kind === 'home' && entity.r === 1);
    if (!home) throw Error('No Tallyport resident');
    delete __bw.S.er.a[home.hid];
    delete __bw.S.er.d[home.hid];
    return home.hid;
  });
  const actor = await contact(page,'home',{hid:id});
  const scene = menu(page,'dialogue.resident');
  await expect(heading(scene,actor.name)).toBeVisible();
  const errand = named(scene,'An errand');
  await expect(errand).toBeEnabled();
  await report(context,'M122','dialogue.resident','tallyport-household-conversation');
  await contact(page,'home',{hid:id});
  const before = await readRouteEvidence(page);
  await errand.click();
  await readPassages(scene);
  await expect(scene).toContainText(/Reward .* gold/);
  const accept = named(scene,'I will do it');
  await expect(accept).toBeEnabled();
  await expect(named(scene,'Not today')).toBeVisible();
  const entry = await readRouteEvidence(page);
  const caller = entry.entry.callerInstanceId === before.entry.instanceId ? before : null;
  await report(context,'M123','dialogue.resident','resident-offered-errand',caller,scene);
  expect(await page.evaluate(id => Boolean(__bw.S.er.a[id]),id)).toBe(false);
}

async function townQuest(context) {
  const {page} = context;
  const quest = await page.evaluate(() => {
    const data = TownQuests.forTown(1);
    return {giver:data.giver,title:data.title};
  });
  const actor = await contact(page,'npc',{r:1,i:quest.giver});
  const town = menu(page,'dialogue.town');
  await expect(heading(town,actor.name)).toBeVisible();
  const offer = named(town,quest.title);
  await expect(offer).toBeEnabled();
  await report(context,'M125','dialogue.town','tallyport-quest-giver-conversation');
  await contact(page,'npc',{r:1,i:quest.giver});
  const before = await readRouteEvidence(page);
  await offer.click();
  const terms = menu(page,'dialogue.story');
  await readPassages(terms);
  await expect(named(terms,'Offer to help')).toBeEnabled();
  const entry = await readRouteEvidence(page);
  const caller = entry.entry.callerInstanceId === before.entry.instanceId ? before : null;
  await report(context,'M126','dialogue.story','tallyport-town-work-offer',caller,caller ? town : terms);
  expect(await page.evaluate(() => TownQuests.state(__bw.S,TownQuests.forTown(1)).phase)).toBe('available');
}

async function guideBriefings(context) {
  const {page} = context;
  const guide = menu(page,'dialogue.story');
  await page.evaluate(() => {
    const here = Scene.pos();
    Scene.guidePut(here[0]+1,here[1]);
    const day = FirstDay.begin(__bw.S);
    Object.assign(day,{stage:'hunt',gulls:0,directions:false});
    __bw.S.gd=5;
    __bw.render();
  });
  await expect(heading(guide,'Tamsin')).toBeVisible();
  await expect(named(guide,'Show me the gulls')).toBeEnabled();
  await expect(guide).toContainText('three Harbor Gulls');
  await report(context,'M014','dialogue.story','opening-harbor-gull-briefing');

  for (const [id, stage, choice, text] of [
    ['M015','reward','Take the weapon and bread',/That makes three/],
    ['M016','sell','I’ll visit the stall',/stallkeeper buys used gear/],
    ['M017','introduction','Let’s meet Reid',/find Reid Wagner/],
    ['M018','activity','Goodbye, Tamsin',/Drowned Knight/]
  ]) {
    await page.evaluate(({stage}) => {
      const day = __bw.S.firstDay;
      const [x,y] = Scene.pos();
      Scene.guidePut(x+1,y);
      if (stage === 'sell') {
        const weapon = __bw.makeItem('common',1,'weapon','swords');
        __bw.S.inv.push(weapon);
        day.oldWeapon=weapon.id;
        day.oldName=weapon.name;
      }
      if (stage === 'activity') {
        ReidLessons.select(__bw.S,'water');
        if (!ReidLessons.record(__bw.S,{type:'water',row:2,care:1})) throw Error('Missing completed Reid lesson');
      }
      Object.assign(day, {stage,gulls:3,directions:true,sold:['introduction','activity'].includes(stage)});
      __bw.render();
    }, {stage});
    await expect(heading(guide,'Tamsin')).toBeVisible();
    await expect(guide).toContainText(text);
    await expect(named(guide,choice)).toBeEnabled();
    const gift = stage === 'reward' ? await page.evaluate(() => ({
      weapon:__bw.S.gk ?? null,bread:__bw.S.food.loaf ?? 0
    })) : null;
    await report(context,id,'dialogue.story','first-day-' + stage + '-checkpoint');
    if (gift) expect(await page.evaluate(() => ({
      weapon:__bw.S.gk ?? null,bread:__bw.S.food.loaf ?? 0
    }))).toEqual(gift);
  }
}

async function reidActivities(context) {
  const {page} = context;
  const actor = await contact(page,'reidactor',{lessonRole:'reid',r:1});
  const greeting = menu(page,'dialogue.story');
  await expect(heading(greeting,actor.name)).toBeVisible();
  await expect(greeting).toContainText(/Reid/);
  await report(context,'M019','dialogue.story','reid-at-the-town-nursery');
  await page.evaluate(() => {
    const day=FirstDay.begin(__bw.S);
    day.stage='activity';
    __bw.S.gd=8;
  });
  await contact(page,'reidactor',{lessonRole:'reid',r:1});
  const picker = menu(page,'dialogue.activity');
  await expect(heading(picker,'Choose an activity')).toBeVisible();
  await expect(registeredAction(picker,'activity','water')).toBeEnabled();
  await report(context,'M020','dialogue.activity','reid-activity-selection');
  await contact(page,'reidactor',{lessonRole:'reid',r:1});
  await registeredAction(picker,'activity','water').click();
  expect(await page.evaluate(() => ReidLessons.state(__bw.S).active)).toBe('water');
  await expect(picker).toBeHidden();
}

async function letterJourney(context) {
  const {page} = context;
  await page.evaluate(() => {
    __bw.S.seen['intro.practice']=1;
    Scene.enterHall(1);
  });
  await contact(page,'odalys',{r:1});
  const services = menu(page,'services.town');
  if (await services.isVisible()) await named(services,'Talk to Odalys').click();
  const speech = menu(page,'dialogue.story');
  const before = await readRouteEvidence(page);
  await named(speech,'Read Ilva’s letter').click();
  const letter = menu(page,'journal.letter');
  await expect(heading(letter,'Ilva’s letter')).toBeVisible();
  await readPassages(letter);
  await expect(named(letter,'Keep letter')).toBeEnabled();
  const entered = await readRouteEvidence(page);
  const caller = entered.entry.callerInstanceId === before.entry.instanceId ? before : null;
  await report(context,'M021','journal.letter','unread-ilva-letter-from-odalys',caller,caller ? speech : letter);
  expect(await page.evaluate(() => Boolean(__bw.S.letter))).toBe(false);
}

async function architectAndDeed(context) {
  const {page} = context;
  await page.evaluate(() => Dev.resources({gold:6000}));
  await contact(page,'architect',{r:1});
  const catalogue = menu(page,'estate.architect');
  const cottage = registeredAction(catalogue,'quoteestate','1-cottage');
  await expect(heading(catalogue, 'Architect')).toBeVisible();
  await expect(cottage).toBeEnabled();
  await expect(cottage).toContainText('Cottage');
  const plans=catalogue.locator('button[data-menu-action="quoteestate"]');
  expect(await plans.evaluateAll(rows => rows.map(row => row.dataset.menuTarget))).toEqual(
    ['1-cottage','1-homestead','1-great-house','1-manor']
  );
  await report(context,'M175','estate.architect','tallyport-architect-local-blueprints');

  await contact(page,'architect',{r:1});
  const caller = await readRouteEvidence(page);
  await cottage.click();
  const quote = menu(page,'estate.quote');
  const buy = quote.locator('[data-menu-action="confirmestate"]');
  await expect(buy).toBeEnabled();
  await expect(quote).toContainText('4,000');
  const balance = await page.evaluate(() => __bw.S.gold + __bw.S.bank.gold);
  await report(context,'M176','estate.quote','tallyport-cottage-blueprint-quote',caller,catalogue);
  expect(await page.evaluate(() => __bw.S.gold + __bw.S.bank.gold)).toBe(balance);

  await contact(page,'architect',{r:1});
  await cottage.click();
  await buy.click();
  const deed = await page.evaluate(() => __bw.S.deeds.find(item => item.blueprint === '1-cottage'));
  expect(deed?.uid).toBeTruthy();
  await closeRegisteredPage(catalogue);
  const site = await page.evaluate(() => {
    const blueprint=Estates.plan('1-cottage'),{world}=Scene.debug();
    for (const [x,y] of estateFixtureSites(1)) {
      const quote=Scene.estateFits({kind:'house',blueprint,x,y});
      if (quote.why || quote.price) continue;
      const [a,b]=Estates.xy(quote.entrance),approach=[a,b+1];
      if (world.solid[approach[1]*world.w+approach[0]] || world.occ.has(approach[1]*world.w+approach[0])) continue;
      Scene.hop(...approach);
      return {x,y,w:blueprint.w,h:blueprint.h};
    }
    throw Error('No valid dry cottage lot for placement');
  });
  await page.locator('#nav [data-t="bag"]').click();
  const bag = menu(page,'bag.items');
  await expect(bag).toBeVisible();
  const bagEntry=await readRouteEvidence(page);
  await registeredAction(bag,'bag.inspect',JSON.stringify(['items','deed',deed.uid])).click();
  const deedPage = menu(page,'estate.deed');
  const deedEntry = await readRouteEvidence(page);
  await registeredAction(deedPage,'preview-deed',deed.uid).click();
  const placement = menu(page,'estate.placement');
  await clickWorld(page,[site.x + (site.w-1)/2 + .1,site.y + (site.h-1)/2 + .1]);
  await expect.poll(() => page.evaluate(() => {
    const ghost=Scene.ghostNow(); return ghost && [ghost.x,ghost.y];
  })).toEqual([site.x,site.y]);
  await expect(named(placement,'Build here')).toBeEnabled();
  const entered = await readRouteEvidence(page);
  const output = caseInfo(context.info,'M177');
  const callerEntry = [deedEntry,bagEntry].find(item => item.entry.instanceId === entered.entry.callerInstanceId);
  const shot = await captureState(context,'M177',placement,output);
  await cancelEstatePreview(page);
  const close = await sceneRestored(context,entered.captured);
  expect(await page.evaluate(() => ({gold:__bw.S.gold + __bw.S.bank.gold,homes:__bw.S.homes.length,
    ghosts:Boolean(Scene.ghostNow()), deeds:__bw.S.deeds.map(item => item.uid)})))
    .toEqual({gold:balance-4000, homes:0, ghosts:false, deeds:[deed.uid]});
  await record(context,{id:'M177', fixture:'purchased-deed-clear-site-guarded-discard',
    entered, output, artifacts:shot, caller:callerEntry, guarded:true},
  {id:'M177',entry:entered.entry,caller:callerEntry?.entry ?? null,back:null,scene:entered.captured,close});
}

async function legacyHome(context) {
  const {page} = context;
  const home = await page.evaluate(() => {
    for (const [x,y] of estateFixtureSites(1,120)) {
      if (Scene.homeFits(x,y,3,2)) continue;
      const item = __bw.makeItem('common',1,'weapon','swords');
      const home = {id:'gallery-legacy-cottage',name:'Cottage gallery fixture',r:1,x,y,w:3,h:2,
        shape:0,mat:2,chest:[item],furnishings:HousingFurnishings.newHouse()};
      __bw.S.homes.push(home);
      Scene.addHome(home);
      return {id:home.id,name:home.name,item:item.name};
    }
    throw Error('No legal legacy cottage fixture');
  });
  const manage = menu(page,'estate.manage');
  await contact(page,'myhome',{hid:home.id});
  await expect(heading(manage,home.name)).toBeVisible();
  await expect(manage.locator('[data-menu-action="storage"]')).toBeEnabled();
  await report(context,'M178','estate.manage','owned-cottage-doorstep-management');

  await contact(page,'myhome',{hid:home.id});
  const caller = await readRouteEvidence(page);
  await manage.locator('[data-menu-action="storage"]').click();
  const storage = menu(page,'estate.storage');
  await expect(storage).toContainText(home.item);
  await expect(storage).toContainText('In chest');
  await expect(storage.locator('[data-menu-action="transfer"]').first()).toBeEnabled();
  await report(context,'M179','estate.storage','legacy-cottage-chest-with-owned-gear',caller,manage);

  await contact(page,'myhome',{hid:home.id});
  await manage.locator('[data-menu-action="abandon"]').click();
  const abandon = manage.locator('[data-menu-action="confirm-abandon"]');
  await expect(abandon).toBeVisible();
  await expect(manage).toContainText(/abandon|recover/i);
  const stale = await abandon.elementHandle();
  await report(context,'M180','estate.manage','estate-abandon-confirmation-dismissed');
  await stale.dispatchEvent('click');
  expect(await page.evaluate(id => __bw.S.homes.some(home => home.id === id),home.id)).toBe(true);
}

async function furnitureShop(context) {
  const {page} = context;
  await page.evaluate(() => Dev.resources({gold:200}));
  await contact(page,'stallkeep',{r:1});
  const merchant = menu(page,'shop.stallkeeper');
  await registeredAction(merchant,'section','services').click();
  const caller = await readRouteEvidence(page);
  await registeredAction(merchant,'service','shop.woodworker').click();
  const woodworker = menu(page,'estate.shop');
  const buy = registeredAction(woodworker,'buy-item','table');
  await expect(woodworker).toContainText('Dining table');
  await expect(buy).toBeEnabled();
  const sample = await capture(context,'M181','estate.shop','stallkeeper-woodworker-stock',caller);
  const before = await page.evaluate(() => ({gold:__bw.S.gold,tables:__bw.S.houseGoods?.table ?? 0}));
  const price = await page.evaluate(() => HousingFurnishings.stock(1).find(row => row.key === 'table').price);
  await buy.click();
  expect(await page.evaluate(() => ({gold:__bw.S.gold,tables:__bw.S.houseGoods.table})))
    .toEqual({gold:before.gold-price,tables:before.tables+1});
  await finish(context,sample,merchant);
}

async function chooseContact(context) {
  const {page} = context;
  const names = await page.evaluate(() => {
    const reid = Scene.find(actor => actor.lessonRole === 'reid');
    const tamsin = Scene.find(actor => actor.lessonRole === 'tamsin');
    if (!reid || !tamsin) throw Error('Both live quay contacts are required');
    // Re-create the overlap that the pointer contact chooser exists to resolve.
    reid.wander=0;
    reid.tx=null;
    Object.assign(tamsin,{x:reid.x,y:reid.y,fx:reid.fx,fy:reid.fy,wander:0,tx:null,venueId:reid.venueId});
    const {map}=Scene.debug();
    const near=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[reid.x+dx,reid.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&map.t[y*map.w+x]!==4);
    if (!near) throw Error('No reachable approach to the overlapping contacts');
    Scene.hop(...near);
    return [reid.name,tamsin.name];
  });
  await page.waitForFunction(() => Scene.debug().viewSettled);
  const at = await page.evaluate(() => {
    const actor = Scene.find(entity => entity.lessonRole === 'reid');
    return [actor.fx, actor.fy-.3];
  });
  await clickWorld(page,at);
  const choices = menu(page,'dialogue.story');
  await expect(heading(choices,'Talk to whom?')).toBeVisible();
  for (const name of names) await expect(named(choices,name)).toBeEnabled();
  await report(context,'M121','dialogue.story','overlapping-quay-contacts');
}

async function furnishAndRecover(context) {
  const {page} = context;
  await page.evaluate(() => Dev.resources({gold:200}));
  await contact(page,'stallkeep',{r:1});
  const merchant = menu(page,'shop.stallkeeper');
  await registeredAction(merchant,'section','services').click();
  await registeredAction(merchant,'service','shop.woodworker').click();
  const shop = menu(page,'estate.shop');
  const goldBefore = await page.evaluate(() => __bw.S.gold);
  const price = await page.evaluate(() => HousingFurnishings.stock(1).find(row => row.key === 'table').price);
  expect(price).toBeGreaterThan(0);
  await registeredAction(shop,'buy-item','table').click();
  await expect.poll(() => page.evaluate(() => ({gold:__bw.S.gold, tables:__bw.S.houseGoods.table})))
    .toEqual({gold:goldBefore-price,tables:1});
  await closeRegisteredPage(shop);

  const home = await page.evaluate(() => {
    const blueprint=Estates.plan('1-cottage'),{world}=Scene.debug();
    for (const [x,y] of estateFixtureSites(1,120)) {
      const quote=Scene.estateFits({kind:'house',blueprint,x,y});
      if (quote.why || quote.price || quote.objects.length) continue;
      const [a,b]=Estates.xy(quote.entrance);
      const i=(b+1)*world.w+a;
      if (world.solid[i]||world.occ.has(i)) continue;
      const house={id:'gallery-furnished-cottage',name:'Furnishing gallery cottage',r:1,x,y,w:blueprint.w,h:blueprint.h,
        shape:blueprint.shape,blueprint:blueprint.id,layout:2,entrance:quote.entrance,chest:[],
        furnishings:HousingFurnishings.newHouse()};
      __bw.S.homes.push(house);
      Scene.addHome(house);
      return house.id;
    }
    throw Error('No valid dry lot for the furnishing fixture');
  });
  await contact(page,'myhome',{hid:home});
  const manage = menu(page,'estate.manage');
  await manage.locator('[data-menu-action="enter"]').click();
  await expect.poll(() => page.evaluate(() => Scene.householdContext()?.home.id)).toBe(home);
  const furnish = menu(page,'estate.furnish');
  const furnishInHome = named(manage,'Furnish this room');
  await expect(furnishInHome).toBeEnabled();
  const inside = await readRouteEvidence(page);
  await furnishInHome.click();
  await expect(heading(furnish,'Furnish room')).toBeVisible();
  await expect(furnish.locator('[data-menu-action="move"]')).toHaveCount(0);
  expect(await page.evaluate(() => HousingFurnishings.pieces(Scene.householdContext().home))).toEqual([]);
  await report(context,'M182','estate.furnish','entered-an-empty-owned-cottage',inside,manage);

  await page.getByRole('button',{name:'Furnish',exact:true}).click();
  const placement = menu(page,'estate.placement');
  const choice = registeredAction(furnish,'place-item',JSON.stringify({store:'houseGoods',key:'table'}));
  await expect(choice).toBeEnabled();
  await report(context,'M183','estate.furnish','cottage-with-carried-table-to-furnish');

  await page.getByRole('button',{name:'Furnish',exact:true}).click();
  const furnishingCaller = await readRouteEvidence(page);
  await choice.click();
  const output = caseInfo(context.info,'M184');
  const entered = await readRouteEvidence(page);
  await expect(placement.getByRole('button',{name:'Rotate',exact:true})).toBeEnabled();
  const shot = await captureState(context,'M184',placement,output);
  await cancelEstatePreview(page);
  const close = await sceneRestored(context,entered.captured);
  expect(await page.evaluate(() => (__bw.S.houseGoods || {}).table)).toBe(1);
  await record(context,{id:'M184',fixture:'table-preview-guarded-discard',entered,output,artifacts:shot,guarded:true},
    {id:'M184',entry:entered.entry,caller:entered.entry.callerInstanceId === furnishingCaller.entry.instanceId ? furnishingCaller.entry : null,
      back:null,scene:entered.captured,close});

  await page.getByRole('button',{name:'Furnish',exact:true}).click();
  await choice.click();
  const place = placement.locator('[data-menu-action="estate-place"]');
  await expect(place).toBeVisible();
  const target = await page.evaluate(() => {
    const room = Scene.householdContext();
    const stage = document.getElementById('stage');
    const bounds = stage.getBoundingClientRect();
    const initial = [room.player[0]+.5,room.player[1]-.5];
    const blocked = [];
    for (let y=.5;y<room.plan.h;y+=.5) for (let x=.5;x<room.plan.w;x+=.5) {
      const transform = {floor:room.floor,kind:'floor',x,y,turn:0};
      const piece = {id:'gallery-table-target',shape:'table',transform};
      if ((x === initial[0] && y === initial[1]) || Scene.householdCheck(piece)) continue;
      const [screenX,screenY] = Scene.projectGround(room.ox+x,room.oy+y);
      const viewportX = bounds.left+screenX, viewportY = bounds.top+screenY;
      const hit = document.elementFromPoint(viewportX,viewportY);
      if (hit === stage || (hit instanceof HTMLCanvasElement && stage.contains(hit))) {
        return {x:viewportX,y:viewportY,transform};
      }
      blocked.push([x,y,hit?.closest('.menu-ui-header') ? 'preview header' : hit?.tagName || 'outside viewport']);
    }
    throw Error('No exposed legal table position: '+JSON.stringify(blocked));
  });
  if (context.info.project.use.hasTouch) await page.touchscreen.tap(target.x,target.y);
  else await page.mouse.click(target.x,target.y);
  await expect(place).toBeEnabled();
  await place.click();
  const pieces = await page.evaluate(() => HousingFurnishings.pieces(Scene.householdContext().home)
    .map(({shape,transform}) => ({shape,transform})));
  expect(pieces).toMatchObject([{shape:'table',transform:target.transform}]);
  expect(await page.evaluate(() => __bw.S.houseGoods.table ?? 0)).toBe(0);
  if (await furnish.isVisible()) await closeRegisteredPage(furnish);
  await page.evaluate(() => Scene.leaveEstate(Scene.householdContext().home));
  await contact(page,'myhome',{hid:home});
  await manage.locator('[data-menu-action="abandon"]').click();
  await manage.locator('[data-menu-action="confirm-abandon"]').click();
  expect(await page.evaluate(() => __bw.S.homes.length)).toBe(0);
  await page.locator('#nav [data-t="bag"]').click();
  const bag = menu(page,'bag.items');
  const caller = await readRouteEvidence(page);
  await named(bag,'Household recovery').click();
  const recovery = menu(page,'estate.recovery');
  const claim = recovery.locator('button[data-menu-action="claim-item"]').filter({hasText:'Dining table'});
  await expect(claim).toBeEnabled();
  const sample = await capture(context,'M185','estate.recovery','abandoned-cottage-table-recovery',caller);
  await claim.click();
  expect(await page.evaluate(() => ({gold:__bw.S.gold,tables:__bw.S.houseGoods.table})))
    .toEqual({gold:goldBefore-price,tables:1});
  await expect(claim).toHaveCount(0);
  await finish(context,sample,bag);
}

async function guideSkip(context) {
  const {page} = context;
  await page.evaluate(() => {
    const [x,y] = Scene.pos();
    Scene.guidePut(x+1,y);
    delete __bw.S.firstDay;
    __bw.S.gd=11;
    __bw.render();
  });
  const dialogue = menu(page,'dialogue.story');
  await expect(heading(dialogue,'Tamsin')).toBeVisible();
  await readPassages(dialogue);
  await expect(named(dialogue,'Skip it')).toBeEnabled();
  await closeRegisteredPage(dialogue);
  expect(await page.evaluate(() => __bw.S.seen['guide.read.11'])).toBe(1);

  await page.locator('#world-contact').and(named(page,'Tamsin')).click();
  await expect(heading(dialogue,'Tamsin')).toBeVisible();
  await readPassages(dialogue);
  await expect(named(dialogue,'Skip the fishing')).toBeEnabled();
  await expect(named(dialogue,'Skip the rest of the guide')).toBeEnabled();
  await report(context,'M013','dialogue.story','legacy-tamsin-pier-with-skip');
  expect(await page.evaluate(() => __bw.S.gd)).toBe(11);
}

async function nativeCapture({page, info, helpers, only}, id, panel) {
  if (only && only !== id) return null;
  const measure = helpers.captureNativePanel ?? captureNativePanel;
  return measure(panel, page, info, {id, variant:'default'});
}

async function nativeReceipt({page, info, helpers}, id, evidence, gesture, outcome) {
  if (!evidence) return;
  const write = helpers.writeSceneObservation ?? writeSceneObservation;
  await write(page, info, {
    fixture: 'fresh-marigold-' + gesture,
    ...evidence,
    observation: {id, variant:'default', gesture, outcome, entry:null, caller:null, back:null, close:null,
      scene:JSON.stringify({map:'Marigold',phase:await page.locator('#onboard').getAttribute('data-phase')})}
  });
}

async function aboardJourney(context) {
  const {page} = context;
  const name = 'Chart reader';
  const onboard = page.locator('#onboard');
  const next = named(onboard,'Continue');
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,name,'mage');
  await sessionAction(page,'begin').click();
  await waitForSavedCharacter(page);
  await expect(onboard).toHaveAttribute('data-phase','rescue');
  await expect(onboard).toContainText('Hold on');
  const rescue = await nativeCapture(context,'M009',onboard);
  await expect(onboard).toHaveAttribute('data-phase','name',{timeout:15000});
  await nativeReceipt(context,'M009',rescue,'boat.rescue','The rescue advances to Tamsin’s naming prompt.');

  await expect(onboard).toContainText('I’m Tamsin');
  await expect(onboard.locator('.say-port')).toHaveAttribute('src','art/p/named/tamsin.webp');
  const meet = await nativeCapture(context,'M010',onboard);
  await nameAboard(page,name);
  await expect(onboard).toHaveAttribute('data-phase','home');
  await expect(onboard).toContainText(name);
  await nativeReceipt(context,'M010',meet,'boat.name','Tamsin uses the chosen name in her next question.');

  const hometown = onboard.getByRole('button',{name:/Sunspire/});
  await expect(hometown).toHaveCount(1);
  await expect(hometown).toContainText('Sunspire');
  const chooseHome = await nativeCapture(context,'M011',onboard);
  await hometown.click();
  await expect(onboard).toHaveAttribute('data-phase','recognition');
  expect(await page.evaluate(() => __bw.S.prologue.origin)).toBe('sunspire');
  await nativeReceipt(context,'M011',chooseHome,'boat.home','Sunspire is saved and the recognition passage opens.');

  for (const [label,phase] of [
    ['“Yes, that’s me.”','question'],
    ['“I was in Sunspire yesterday.”','where'],
    ['Get to your feet','walk']
  ]) {
    await named(onboard,label).click();
    await expect(onboard).toHaveAttribute('data-phase',phase);
  }
  await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled','false');
  await deckSteps(page,3);
  await expect(onboard).toContainText('How are you feeling?');
  await named(onboard,'Better. Thank you for pulling me out.').click();
  await named(onboard,'Let Tamsin show you around').click();

  for (const [phase,tab,pageId] of [
    ['chart','map','map'],['kit','bag','bag.items'],['hero','hero','character'],['ledger','ledger','ledger.progress']
  ]) {
    await expect(onboard).toHaveAttribute('data-phase',phase);
    const trigger = page.locator(tab === 'map' ? '#minimap' : '#nav [data-t="' + tab + '"]');
    await trigger.click();
    const destination = menu(page,pageId);
    await expect(destination).toBeVisible();
    if (tab === 'map') {
      await expect(heading(destination,'Your map')).toBeVisible();
      await expect(destination.getByRole('figure',{name:"Tamsin's incomplete coastal chart"})).toBeVisible();
      await expect(destination.locator('[data-sketch-town]')).toBeVisible();
      await report(context,'M029','map','marigold-deck-chart-control');
    } else await closeRegisteredPage(destination);
    await expect(next).toBeEnabled();
    await next.click();
  }

  await expect(onboard).toHaveAttribute('data-phase','cargo');
  const manifest = named(onboard,'Help with the rope');
  await manifest.click();
  const cargo = menu(page,'dialogue.story');
  await expect(heading(cargo,'Tamsin')).toBeVisible();
  await readPassages(cargo);
  await expect(named(cargo,'I can’t do it. Why do I feel so weak?')).toBeEnabled();
  await report(context,'M012','dialogue.story','marigold-authored-cargo-choice');
  await manifest.click();
  await cargoReply(page,'I can’t do it. Why do I feel so weak?');
  await readPassages(cargo);
  await expect(named(cargo,'Watch Tamsin')).toBeVisible();
}

async function challengeRegionalRival(context) {
  const {page} = context;
  await page.evaluate(() => Dev.teleport({region:2}));
  const rival = await contact(page,'rival',{r:2});
  const challenge = menu(page,'town.rivals');
  await expect(heading(challenge,rival.name)).toBeVisible();
  const duel = named(challenge,'Duel');
  await expect(duel).toBeEnabled();
  await report(context,'M119','town.rivals','brackwater-rival-challenge');
  await contact(page,'rival',{r:2});
  await duel.click();
  await expect.poll(() => page.evaluate(() => Boolean(__bw.Q || __bw.F))).toBe(true);
  await expect(challenge).toBeHidden();
}

const groups = [
  [['M025','M027','M028'],mapViews],
  [['M009','M010','M011','M029','M012'],aboardJourney,{startup:true}],
  [['M026','M030'],locationReports],
  [['M033','M034','M035'],chartShop],
  [['M032'],atlasDisplay],
  [['M031'],ferryContact],
  [['M112','M113'],townServices],
  [['M116'],harborTower],
  [['M118','M120'],rivalAndSponsorship],
  [['M119'],challengeRegionalRival],
  [['M121'],chooseContact],
  [['M122','M123'],residentErrand],
  [['M125','M126'],townQuest],
  [['M013'],guideSkip],
  [['M014','M015','M016','M017','M018'],guideBriefings],
  [['M019','M020'],reidActivities],
  [['M021'],letterJourney],
  [['M175','M176','M177'],architectAndDeed],
  [['M178','M179','M180'],legacyHome],
  [['M181'],furnitureShop],
  [['M182','M183','M184','M185'],furnishAndRecover]
];

function register({addCase, addGroup, ...helpers} = {}) {
  if (process.env.BW_MENU_GALLERY_MATRIX !== '1') return;
  for (const [ids, journey, options={}] of groups) {
    for (const id of ids) if (!planned.has(id)) throw Error('Not a Places gallery ID: ' + id);
    const run = async ({page, info, id}) => {
      test.setTimeout(125000);
      const errors = observeErrors(page);
      if (options.startup) {
        await installRouteProbe(page);
        await page.goto('/index.html?visual_test=1');
      } else await boot(page);
      await journey({page, info, helpers, only:id});
      expect(errors).toEqual([]);
    };
    if (addGroup && ids.length > 1) {
      addGroup({cases:ids.map(id => ({id})), run: context => run({...context,id:undefined})});
    } else if (addCase) {
      for (const id of ids) addCase({id, run: context => run({...context,id})});
    } else {
      for (const [width,height] of sizes) {
        test('menu matrix ' + ids.join('+') + ' ' + width + 'x' + height, async ({page}, info) => {
          await page.setViewportSize({width,height});
          await run({page,info});
        });
      }
    }
  }
}

function registerTownServicesTest(checkEvidence) {
  test('Town healer and tavern restore health at the quoted price', async ({page}, info) => {
    info.setTimeout(125000);
    if (info.project.use.isMobile) await page.setViewportSize({width: 390, height: 720});
    const errors = observeErrors(page);
    await boot(page);
    await townServices({page, info, helpers: {inspectMenu, captureMenu, writeObservation}});
    expect(errors).toEqual([]);
    checkEvidence(info.outputDir, [{id: 'M112'}, {id: 'M113'}]);
  });
}

module.exports = {register, registerTownServicesTest};
