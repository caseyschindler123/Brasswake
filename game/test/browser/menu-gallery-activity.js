'use strict';
const {collectSatchel}=require('./satchel-helper');

const {expect} = require('@playwright/test');
const {observeErrors} = require('./flow');
const {drivePath} = require('./movement');
const {prepareOpeningDojo} = require('./intro-helper');
const {crossDoor, interact, openRequiredBasic, submitCombatQuery, tapCreaturePlate, waitForRequiredBasic} = require('./dungeon-helper');
const {historical} = require('../menu-route-crosswalk');
const {clickWorld, holdFishingWater, prepareFishingKit, readFirstSql, speech, query} = require('./first-day-helper');
const {findShoreFish, findVisibleShoreFish, hookNativeFish, submitHookedFish} = require('./fishing-fixture');
const {registeredPage, registeredAction, selectRegisteredSection, closeRegisteredPage} = require('./menu-helpers');
const {installRouteProbe, readRouteEvidence, expectSceneRestored} = require('./menu-route-probe');
const {auditCoverage, plannedCases} = require('../menu-route-coverage');

const action = (menu, id) => menu.locator('button[data-menu-action=' + JSON.stringify(id) + ']:visible');

async function visitActor(page, kind, {index, station, hall = false} = {}) {
  const contact = await page.evaluate(({kind, index, station, hall}) => {
    if (hall && !Scene.inHall()) Scene.enterHall(1);
    const e = Scene.find(actor => actor.kind === kind && actor.r === 1 &&
      (index === undefined || actor.i === index) && (station === undefined || actor.station === station));
    if (!e) throw Error('Missing live activity contact ' + kind);
    const {map, interactionDistance} = Scene.debug();
    const approaches = [[e.x - 1, e.y], [e.x + 1, e.y], [e.x, e.y - 1], [e.x, e.y + 1]];
    let reachable;
    for (const [x, y] of approaches) {
      const cell = y * map.w + x;
      if (map.t[cell] === 4 || map.solid[cell] || map.occ.has(cell)) continue;
      Scene.hop(x, y);
      if (!Number.isFinite(interactionDistance(e))) continue;
      reachable = [x, y];
      if (Scene.ents().every(other => other === e || other.hidden ||
        interactionDistance(other) > interactionDistance(e))) break;
    }
    if (!reachable) throw Error('No reachable stance for ' + kind);
    Scene.hop(...reachable);
    return {name: e.name, at: [e.x, e.y]};
  }, {kind, index, station, hall});
  await page.waitForFunction(() => Scene.debug().viewSettled);
  const launcher = page.locator('#world-contact').and(page.getByRole('button', {name: contact.name, exact: true}));
  if (await launcher.isVisible()) await launcher.click();
  else await clickWorld(page, contact.at, kind);
  return contact;
}

async function dojoDoor(page, info, helpers) {
  const before = await readRouteEvidence(page);
  await visitActor(page, 'dojo');
  const menu = registeredPage(page, 'dojo.controls');
  await expect(menu).toContainText('Walk through the doorway');
  const entered = await readRouteEvidence(page);
  const captured = await helpers.capture(page, info, 'M081', menu);
  await action(menu, 'dojo.readLessons').click();
  const lessons = registeredPage(page, 'ledger.lessons.dojo');
  await expect(lessons.locator('[data-menu-action="open.ledger.lessons.specialist"]')).toHaveCount(3);
  await lessons.getByRole('button', {name: 'Back', exact: true}).click();
  expect((await readRouteEvidence(page)).entry.instanceId).toBe(entered.entry.instanceId);
  await closeRegisteredPage(menu);
  await helpers.record(page, info, 'M081', 'tallyport-dojo-door', captured, before, entered);
}

async function dojoTraining(page, info, helpers) {
  const training = registeredPage(page, 'dojo.training');
  const services = registeredPage(page, 'services.town');
  const before = await readRouteEvidence(page);
  const master = await visitActor(page, 'master', {hall: true});
  await expect(services.or(training)).toBeVisible();
  let caller = before;
  if (await services.isVisible()) {
    caller = await readRouteEvidence(page);
    await services.getByRole('button', {name: 'Talk to the master', exact: true}).click();
  }
  await expect(training.getByRole('heading', {name: master.name, exact: true})).toBeVisible();
  const parent = await readRouteEvidence(page);
  const trainingCapture = await helpers.capture(page, info, 'M082', training);
  const advance = action(training, 'dojo.advancement');
  await expect(advance).toBeEnabled();

  await advance.click();
  const advancement = registeredPage(page, 'dojo.advancement');
  await expect(advancement.getByRole('heading', {name: 'Dojo advancement', exact: true})).toBeVisible();
  await expect(advancement.getByRole('button', {name: /Retraining Scroll/})).toBeVisible();
  const advanceEntry = await readRouteEvidence(page);
  const advanceCapture = await helpers.capture(page, info, 'M085', advancement);
  await advancement.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(advance).toBeFocused();
  const advanceBack = (await readRouteEvidence(page)).entry;

  const rankButton = action(training, 'dojo.openRank');
  await rankButton.click();
  const rank = registeredPage(page, 'dojo.rank');
  await expect(rank.getByRole('heading', {name: 'Ranked bout', exact: true})).toBeVisible();
  await expect(rank).toContainText('Your resources and supplies return afterward');
  const rankEntry = await readRouteEvidence(page);
  const rankCapture = await helpers.capture(page, info, 'M083', rank);
  await rank.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(rankButton).toBeFocused();
  const rankBack = (await readRouteEvidence(page)).entry;
  let trainingBack = null;
  if (caller.entry) {
    await training.getByRole('button', {name: 'Back', exact: true}).click();
    trainingBack = (await readRouteEvidence(page)).entry;
    await closeRegisteredPage(services);
  } else await closeRegisteredPage(training);
  await helpers.record(page, info, 'M082', 'tallyport-dojo-master', trainingCapture, caller, parent, trainingBack);
  await helpers.record(page, info, 'M085', 'tallyport-dojo-master', advanceCapture, parent, advanceEntry, advanceBack);

  await visitActor(page, 'master', {hall: true});
  await expect(services.or(training)).toBeVisible();
  if (await services.isVisible()) await services.getByRole('button', {name: 'Talk to the master', exact: true}).click();
  await rankButton.click();
  await action(rank, 'dojo.beginRanked').click();
  const opponent = page.getByRole('region', {name: 'Selected opponent', exact: true});
  await expect(opponent).toContainText(master.name);
  await expect(opponent).toContainText('Ranked dojo bout');
  await helpers.record(page, info, 'M083', 'tallyport-dojo-master', rankCapture, parent, rankEntry, rankBack);
}

async function dojoStudent(page, info, helpers) {
  const before = await readRouteEvidence(page);
  const student = await visitActor(page, 'student', {hall: true, index: 0});
  const menu = registeredPage(page, 'ledger.lessons.specialist');
  const services = registeredPage(page, 'services.town');
  await expect(menu.or(services).or(page.locator('dialog[data-story-scene]'))).toBeVisible();
  let caller = before;
  if (await services.isVisible()) {
    await expect(services.getByRole('heading', {name: student.name, exact: true})).toBeVisible();
    caller = await readRouteEvidence(page);
    await services.getByRole('button', {name: 'Talk to the student', exact: true}).click();
  }
  await require('./first-day-helper').studentGreeting(page,student.name);
  const mixed = registeredAction(menu, 'ledger.command', 'mixed');
  await expect(mixed).toHaveAccessibleName(/^Practice /);
  const entered = await readRouteEvidence(page);
  const captured = await helpers.capture(page, info, 'M084', menu);
  let back = null;
  if (caller.entry) {
    await menu.getByRole('button', {name: 'Back', exact: true}).click();
    back = (await readRouteEvidence(page)).entry;
    await closeRegisteredPage(services);
  } else await closeRegisteredPage(menu);
  await helpers.record(page, info, 'M084', 'tallyport-dojo-specialist', captured, caller, entered, back);
}

async function firstAbility(page, info, helpers) {
  await prepareOpeningDojo(page,true);
  await page.evaluate(()=>{
    __bw.S.pages={};
    Scene.enterHall(1);
    Scene.hallHop(6,5);
    const dummy=Scene.find(actor=>actor.kind==='dummy'&&actor.i===9);
    if(!dummy||!Scene.farmReach(dummy))throw Error('Odalys’s tutorial dummy is out of reach');
    __bw.HOST.interact(dummy);
  });
  const panel=page.locator('#enc:visible');
  await expect(panel).toBeVisible();
  expect(await page.evaluate(()=>({kind:__bw.Q?.kind,step:__bw.Q?.step})))
    .toEqual({kind:'firstpractice',step:'dummy-choose'});
  await panel.locator('[data-a="practicepage"]').click();
  await expect(panel.getByRole('heading',{name:'Tables',exact:true})).toBeVisible();
  const state=()=>page.evaluate(()=>({kind:__bw.Q?.kind,step:__bw.Q?.step,ability:__bw.Q?.practicePage}));
  const tutorial=await state();
  expect(tutorial).toMatchObject({kind:'firstpractice',step:'i1',ability:expect.any(String)});
  const tutorialCapture = await helpers.captureNative(page, info, 'M087', panel);
  await readFirstSql(page);
  const writing=await state();
  expect(writing).toEqual({...tutorial,step:'turn'});
  await expect(panel.locator('#sql')).toHaveValue('');
  const writingCapture = await helpers.captureNative(page, info, 'M088', panel);
  await require('./first-day-helper').finishFirstSql(page);
  await expect(panel).toContainText('Your first ability');
  expect(await page.evaluate(()=>Boolean(__bw.S.seen['intro.practice']))).toBe(true);
  await panel.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(panel).toHaveCount(0);
  expect(await page.evaluate(() => ({hall: Scene.inHall(), encounter: __bw.Q})))
    .toEqual({hall: 1, encounter: null});
  const guidance = page.getByRole('region', {name: 'Tamsin', exact: true});
  await expect(guidance).toContainText('One correct query gives you five basic attacks');
  await expect(guidance.getByRole('button', {name: 'Show me the gulls', exact: true})).toBeVisible();
  await expect(guidance.getByRole('button', {name: 'Skip the rest of the guide', exact: true})).toBeVisible();
  const hunt = page.getByRole('button', {name: /^Current task\. Defeat three Harbor Gulls/});
  await expect(hunt).toBeVisible();
  await closeRegisteredPage(guidance);
  await expect(guidance).toBeHidden();
  await expect(page.getByRole('button', {name: 'Open map', exact: true})).toBeVisible();
  await expect(hunt).toBeVisible();
  const fixture = 'odalys-first-ability-tutorial';
  await helpers.native(page, info, 'M087', fixture, tutorialCapture, tutorial);
  await helpers.native(page, info, 'M088', fixture, writingCapture, writing);
}

async function dojoTournament(page,info,helpers) {
  await page.evaluate(()=>Dev.resources({gold:500}));
  const fixture='tallyport-dummy-and-tournament';
  const beforePractice=await readRouteEvidence(page);
  await visitActor(page,'dummy',{index:0,hall:true});
  const practice=registeredPage(page,'dojo.practice');
  await expect(practice.getByRole('heading',{name:'Training dummy',exact:true})).toBeVisible();
  const practiceEntry=await readRouteEvidence(page);
  const practiceCapture=await helpers.capture(page,info,'M086',practice);
  await practice.getByRole('textbox',{name:'SQL query',exact:true}).fill(await page.evaluate(()=>__bw.DU.task.sql));
  await action(practice,'dojo.strike').click();
  await expect(practice.locator('.combat-query-ability', { hasText: 'Clean hit · 1 so far' })).toBeVisible();
  await action(practice,'dojo.done').click();
  expect(await page.evaluate(()=>__bw.DU)).toBeNull();
  await helpers.record(page,info,'M086',fixture,practiceCapture,beforePractice,practiceEntry);

  const before=await readRouteEvidence(page);
  await visitActor(page,'bracket',{hall:true});
  const board=registeredPage(page,'dojo.tournament');
  const enter=action(board,'dojo.enter');
  await expect(enter).toHaveAccessibleName(/^Enter tournament · \d+ gold$/);
  const boardEntry=await readRouteEvidence(page);
  const boardCapture=await helpers.capture(page,info,'M090',board);
  await enter.click();
  const stake=await page.evaluate(()=>({fee:Dojo.bracketFee(1),gold:__bw.S.gold,round:__bw.S.djb?.round}));
  expect(stake).toMatchObject({gold:500-stake.fee,round:0});
  await expect(board).toContainText('Your next bout');
  const bracketEntry=await readRouteEvidence(page);
  const bracketCapture=await helpers.capture(page,info,'M091',board);
  await closeRegisteredPage(board);
  await helpers.record(page,info,'M090',fixture,boardCapture,before,boardEntry);
  await helpers.record(page,info,'M091',fixture,bracketCapture,before,bracketEntry);

  const beforeBout=await readRouteEvidence(page);
  await visitActor(page,'bracket',{hall:true});
  await action(board,'dojo.continue').click();
  const strike=action(practice,'dojo.strike');
  await expect(strike).toBeEnabled();
  await expect(action(practice,'dojo.yield')).toBeEnabled();
  expect(await page.evaluate(()=>__bw.DU?.mode)).toBe('duel');
  const boutEntry=await readRouteEvidence(page);
  const boutCapture=await helpers.capture(page,info,'M089',practice);
  for(let i=0;i<2;i++) {
    await practice.getByRole('textbox',{name:'SQL query',exact:true}).fill(await page.evaluate(()=>__bw.DU.task.sql));
    await strike.click();
    await expect(practice).toContainText('You took the round.');
    await action(practice,'dojo.advance').click();
  }
  await expect(practice).toHaveCount(0);
  expect(await page.evaluate(()=>__bw.S.djb.round)).toBe(1);
  await helpers.record(page,info,'M089',fixture,boutCapture,beforeBout,boutEntry);

  const beforeAdvance=await readRouteEvidence(page);
  await visitActor(page,'bracket',{hall:true});
  await expect(board).toContainText('Quarter-final');
  await expect(board).toContainText('Your next bout');
  const advanced=await readRouteEvidence(page);
  const advancedCapture=await helpers.capture(page,info,'P04',board);
  await closeRegisteredPage(board);
  await helpers.record(page,info,'P04',fixture,advancedCapture,beforeAdvance,advanced);
}
async function selectGalleryOpponent(page, template) {
  const target=await page.evaluate(template=>{
    const id=Dev.spawn({monster:template})[0];
    const foe=Scene.find(actor=>actor.id===id), {map,movementClear}=Scene.debug();
    const at=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[foe.x+dx,foe.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&map.t[y*map.w+x]!==4&&
        movementClear(x,y,foe.x,foe.y));
    if(!at)throw Error('No reachable floor beside '+template);
    Scene.hop(...at);
    return {id,name:foe.name};
  },template);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  const plate=page.locator('.creature-plate[data-creature-id='+JSON.stringify(target.id)+']');
  await expect(plate).toBeVisible();
  expect(await tapCreaturePlate(page,target.id)).toBe(true);
  await expect(plate).toHaveAttribute('aria-pressed','true');
  await expect.poll(()=>page.evaluate(()=>__bw.Combat.snapshot().target?.id)).toBe(target.id);
  return target;
}

async function combatTarget(page,info,helpers) {
  expect(await page.evaluate(()=>__bw.Combat.snapshot().target)).toBeFalsy();
  const foe=await selectGalleryOpponent(page,'b101');
  const selected=page.getByRole('region',{name:'Selected opponent',exact:true});
  await expect(selected).toContainText(foe.name);
  expect(await page.evaluate(()=>__bw.F)).toBeNull();
  await helpers.scene(page,info,'M092','live-wharf-rat-selection',{actor:foe.id});
}

async function combatQuery(page,info,helpers) {
  const fixture='live-wharf-rat-query-and-feedback';
  await selectGalleryOpponent(page,'b101');
  const before=await readRouteEvidence(page);
  const attack=page.locator('#combat-bar [data-id="basic.swords"]');
  await openRequiredBasic(page,attack);
  const combat=registeredPage(page,'combat');
  const editor=combat.getByRole('textbox',{name:'SQL query',exact:true});
  await expect(editor).toBeEditable();
  const entered=await readRouteEvidence(page);
  const panelBounds = await combat.boundingBox();
  const instructionBounds = await combat.locator('.combat-query-instructions').boundingBox();
  const editorBounds = await editor.boundingBox();
  expect(instructionBounds.width).toBeGreaterThanOrEqual(panelBounds.width * .9);
  expect(editorBounds.width).toBeGreaterThanOrEqual(panelBounds.width * .36);
  const run = action(combat, 'combat.submit');
  await expect(run).toBeVisible();
  expect(await run.evaluate(button => {
    const bounds = button.getBoundingClientRect();
    const centre = document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
    return bounds.width >= 44 && bounds.height >= 44 && button.contains(centre);
  })).toBe(true);
  const prompt=await helpers.capture(page,info,'M093',combat);
  const helpButton=action(combat,'combat.help');
  await helpButton.click();
  const help=registeredPage(page,'combat.help');
  await expect(help.getByRole('heading',{name:'Query help',exact:true})).toBeVisible();
  await expect(help).toContainText('Practice example');
  const helpEntry=await readRouteEvidence(page);
  const helpCapture=await helpers.capture(page,info,'M094',help);
  await help.getByRole('button',{name:'Back',exact:true}).click();
  await expect(helpButton).toBeFocused();
  const helpBack=(await readRouteEvidence(page)).entry;
  await combat.getByRole('button',{name:'Commands',exact:true}).click();
  const tables=combat.getByRole('region',{name:'Tables and columns',exact:true});
  await expect(tables).toBeHidden();
  await combat.getByRole('button',{name:'Tables',exact:true}).click();
  await expect(tables.getByRole('table').first()).toBeVisible();
  const schema=await page.evaluate(()=>Object.keys(__bw.F.task.columns??{}));
  expect(schema.length).toBeGreaterThan(0);
  await expect(tables).toContainText(schema[0]);
  const tableEntry=await readRouteEvidence(page);
  const tableCapture=await helpers.capture(page,info,'M095',combat);

  const assist=action(combat,'combat.assist');
  await expect(action(combat,'combat.answer')).toHaveCount(0);
  for (const tier of [1, 2]) {
    await assist.click();
    await expect.poll(() => page.evaluate(() => __bw.F.assistTier)).toBe(tier);
  }
  const draft=await editor.inputValue();
  const sql=await page.evaluate(()=>__bw.F.task.sql);
  const beforeAnswer=await readRouteEvidence(page);
  await assist.click();
  const answer=registeredPage(page,'combat.answer');
  await expect(answer).toContainText('85% damage');
  await expect(answer).toContainText('55% XP');
  await expect(answer).toContainText('No SQL mastery. Normal skill and attribute practice rules apply.');
  await expect(answer).not.toContainText(sql);
  const answerEntry=await readRouteEvidence(page);
  expect(answerEntry.entry.callerInstanceId).toBe(beforeAnswer.entry.instanceId);
  expect(answerEntry.actions.slice(beforeAnswer.actions.length)).toContainEqual(expect.objectContaining({
    pageId:'combat', actionId:'combat.assist', command:'combat.assist', enabled:true
  }));
  const answerCapture=await helpers.capture(page,info,'M096',answer);
  await answer.getByRole('button',{name:'Back',exact:true}).click();
  await expect(assist).toBeFocused();
  await expect(editor).toHaveValue(draft);
  expect(await page.evaluate(()=>__bw.F.assistTier)).toBe(2);
  const answerBack=(await readRouteEvidence(page)).entry;
  await assist.click();
  await action(answer,'combat.confirmAnswer').click();
  const status=combat.locator('.sql-assist-status');
  await expect(status).toContainText('Assist 3');
  await expect(status).toHaveAttribute('aria-live','polite');
  await expect(editor).toHaveValue(sql);
  expect(await page.evaluate(()=>[__bw.F.assistTier,Boolean(__bw.F.shown)])).toEqual([3,false]);
  const shownEntry=await readRouteEvidence(page);
  const shownCapture=await helpers.capture(page,info,'M097',combat);
  await run.click();
  const outcome=page.locator('#combat-result');
  await expect(outcome).toBeVisible();
  expect(await page.evaluate(()=>[__bw.F.res.ok,__bw.F.queryPower,__bw.F.attackAssistTier])).toEqual([true,1,3]);
  await helpers.record(page,info,'M093',fixture,prompt,before,entered);
  await helpers.record(page,info,'M094',fixture,helpCapture,entered,helpEntry,helpBack);
  await helpers.record(page,info,'M096',fixture,answerCapture,beforeAnswer,answerEntry,answerBack);

  await helpers.record(page,info,'M095',fixture,tableCapture,before,tableEntry);
  await helpers.record(page,info,'M097',fixture,shownCapture,before,shownEntry);

  const beforeDetails=await readRouteEvidence(page);
  await outcome.getByRole('button',{name:'Details',exact:true}).click();
  const details=registeredPage(page,'combat.details');
  await expect(details.getByRole('heading',{name:'Last action',exact:true})).toBeVisible();
  await expect(details).toContainText('Assist 3 · 85% damage');
  expect(await page.evaluate(()=>__bw.F.queryPower)).toBe(1);
  const detailEntry=await readRouteEvidence(page);
  const detailCapture=await helpers.capture(page,info,'M099',details);
  await closeRegisteredPage(details);
  await helpers.record(page,info,'M099',fixture,detailCapture,beforeDetails,detailEntry);
}

async function rivalResult(page,info,helpers) {
  const before=await readRouteEvidence(page);
  await visitActor(page,'rival');
  const rival=registeredPage(page,'town.rivals');
  await rival.getByRole('button',{name:'Duel',exact:true}).click();
  const prompt=registeredPage(page,'combat');
  await expect(prompt.getByRole('button',{name:'Answer',exact:true})).toBeVisible();
  const wager=await page.evaluate(()=>({sql:__bw.F.task.sql,gold:__bw.S.gold}));
  const random=await page.evaluateHandle(()=>{
    const initial=Math.random;
    Math.random=()=>.01;
    return ()=>{Math.random=initial;};
  });
  try {
    await submitCombatQuery(page,wager.sql);
  } finally {
    await random.evaluate(restore=>restore());
    await random.dispose();
  }
  const result=registeredPage(page,'combat.details');
  await expect(result).toContainText('Duel won');
  const paid=await page.evaluate(()=>__bw.S.gold)-wager.gold;
  expect(paid).toBeGreaterThan(0);
  await expect(result).toContainText('+'+paid+' gold');
  const entered=await readRouteEvidence(page);
  const captured=await helpers.capture(page,info,'M098',result);
  await result.getByRole('button',{name:'Continue',exact:true}).click();
  expect(await page.evaluate(()=>__bw.F)).toBeNull();
  await helpers.record(page,info,'M098','tallyport-rival-duel-result',captured,before,entered);
}

async function finishGalleryHunt(page, draw) {
  const attack = page.locator('#combat-bar [data-id="basic.swords"]');
  await openRequiredBasic(page, attack);
  const random = await page.evaluateHandle(draw => {
    const initial = Math.random;
    let calls = 0;
    Math.random = () => draw + ++calls / 100000000;
    return () => { Math.random = initial; };
  }, draw);
  try {
    for (let strike = 0; strike < 12; strike++) {
      await submitCombatQuery(page, await page.evaluate(() => __bw.F.task.sql));
      if (!await waitForRequiredBasic(page, attack, {allowVictory: true})) break;
    }
    await expect.poll(() => page.evaluate(() => Boolean(__bw.LB?.victory))).toBe(true);
  } finally {
    await random.evaluate(restore => restore());
    await random.dispose();
  }
}

async function prepareGalleryHunt(page, full = false) {
  await page.evaluate(full => {
    __bw.A.cmds = Object.fromEntries(Object.keys(Content.CMDS).map(key => [key, 2]));
    Dev.skills({swords: 100, tactics: 100, anatomy: 100});
    Dev.attributes({str: 100, dex: 100, int: 25});
    Dev.grant({weapon: 'swords', rarity: 'legendary', tier: 8});
    if (full) {
      while (__bw.S.inv.length < 60) __bw.S.inv.push(__bw.makeItem('common', 1, 'feet'));
    }
  }, full);
}

async function hostileLoot(page,info,helpers) {
  await prepareGalleryHunt(page);
  await selectGalleryOpponent(page,'b401');
  const before=await readRouteEvidence(page);
  await finishGalleryHunt(page, .01);
  const loot=registeredPage(page,'loot');
  const proof=await page.evaluate(()=>{
    const {S,LB}=__bw;
    return {gold:S.gold,gear:LB.e.loot.items.map(item=>({id:item.id,name:item.name}))};
  });
  expect(proof.gear).toHaveLength(1);
  const entered=await readRouteEvidence(page);
  const containerCapture=await helpers.capture(page,info,'M100',loot);
  const gear=action(loot,'loot.take').filter({hasText:proof.gear[0].name});
  await gear.click();
  await expect(gear).toHaveAttribute('aria-pressed','true');
  await expect(loot.locator('.menu-ui-message')).toContainText(proof.gear[0].name);
  await expect(action(loot,'loot.inspect')).toHaveCount(0);
  await collectSatchel(loot);
  await expect(loot).toHaveCount(0);
  expect(await page.evaluate(({id,gold})=>__bw.S.inv.filter(item=>item.id===id).length===1&&__bw.S.gold>gold,
    {id:proof.gear[0].id,gold:proof.gold})).toBe(true);
  await helpers.record(page,info,'M100','real-bandit-victory-loot',containerCapture,before,entered);

  // Only personal remains still open the full equipment comparison page.
  const recovered=await page.evaluate(()=>{
    const [x,y]=Scene.pos();
    const item=__bw.makeItem('common',1,'shield');
    __bw.HOST.interact(Scene.remains(x,y,{items:[item]},300,'Your body'));
    return {name:item.name,id:item.id};
  });
  await expect(loot).toBeVisible();
  const recovery=await readRouteEvidence(page);
  const inspect=action(loot,'loot.inspect');
  await inspect.click();
  const item=registeredPage(page,'loot.item');
  await expect(item.getByRole('heading',{name:recovered.name,exact:true})).toBeVisible();
  await expect(action(item,'loot.take')).toBeEnabled();
  const inspected=await readRouteEvidence(page);
  const itemCapture=await helpers.capture(page,info,'M101',item);
  await item.getByRole('button',{name:'Back',exact:true}).click();
  await expect(inspect).toBeFocused();
  const back=(await readRouteEvidence(page)).entry;
  await action(loot,'loot.takeAll').click();
  await expect(loot).toHaveCount(0);
  expect(await page.evaluate(id=>__bw.S.inv.filter(item=>item.id===id).length,recovered.id)).toBe(1);
  await helpers.record(page,info,'M101','personal-remains-gear',itemCapture,recovery,inspected,back);
}
async function lootOverflow(page, info, helpers) {
  await prepareGalleryHunt(page, true);
  const target = await page.evaluate(() => {
    Dev.teleport({region: 1, dungeon: 0});
    const enemy = Scene.find(actor => actor.kind === 'mon' && actor.inst?.dungeon &&
      CreatureLoot.huntFinds(actor, () => 0).length > 0);
    if (!enemy) throw Error('No hunt-find source on the Bilge entry floor');
    return enemy.id;
  });
  const before = await readRouteEvidence(page);
  await interact(page, target, {fixture: true, steps: 0, queries: 0, fights: 0});
  await finishGalleryHunt(page, .00001);
  const loot = registeredPage(page, 'loot');
  const proof = await page.evaluate(() => {
    const {LB,S} = __bw;
    const item = LB.e.loot.items.find(part => part.huntFind);
    return {item: item?.id, name: item?.name, corpse: LB.e.id, gold: S.gold, size: S.inv.length};
  });
  expect(proof).toMatchObject({item: expect.any(String), name: expect.any(String), size: 60});
  await expect(loot.getByRole('button', {name: new RegExp(proof.name)})).toBeVisible();
  const entered = await readRouteEvidence(page);
  const capture = await helpers.capture(page, info, 'P03', loot);
  const gold=loot.getByRole('button',{name:/^Gold ·/});
  await gold.click();
  await expect(gold).toHaveAttribute('aria-pressed','true');
  await gold.click();
  const protectedDrop=loot.getByRole('button',{name:new RegExp(proof.name)});
  await protectedDrop.click();
  await expect(protectedDrop).toHaveAttribute('aria-pressed','true');
  await protectedDrop.click();
  await expect(loot.locator('.menu-ui-message')).toContainText('Make room');
  await expect(loot).toBeVisible();
  const remaining = () => page.evaluate(proof => {
    const {S,LB} = __bw;
    return {gold: S.gold, size: S.inv.length, stored: S.inv.some(item => item.id === proof.item),
      onCorpse: LB?.e.id === proof.corpse && LB.e.loot.items.some(item => item.id === proof.item)};
  }, proof);
  const first = await remaining();
  expect(first).toEqual({gold: expect.any(Number), size: 60, stored: false, onCorpse: true});
  expect(first.gold).toBeGreaterThan(proof.gold);
  await protectedDrop.click();
  expect(await remaining()).toEqual(first);
  await closeRegisteredPage(loot);
  await helpers.record(page, info, 'P03', 'full-bag-dungeon-hunt-find', capture, before, entered);
  await interact(page, proof.corpse, {fixture: true, steps: 0, queries: 0, fights: 0});
  await expect(loot.getByRole('button', {name: new RegExp(proof.name)})).toBeVisible();
  expect(await remaining()).toEqual(first);
  await closeRegisteredPage(loot);
}

async function dungeonChart(page, info, helpers) {
  await page.evaluate(() => Dev.teleport({region: 1, dungeon: 0}));
  await expect.poll(() => page.evaluate(() => Scene.inDungeonMap())).toBe(true);
  await page.waitForFunction(() => Scene.debug().viewSettled);
  const step = await page.evaluate(() => {
    const {map, P, movementClear} = Scene.debug();
    const from = [P.x, P.y];
    const to = [[1, 0], [0, 1], [-1, 0], [0, -1]]
      .map(([dx, dy]) => [P.x + dx, P.y + dy]).find(([x, y]) => {
        const i = y * map.w + x;
        return !map.solid[i] && !map.occ.has(i) && movementClear(P.x, P.y, x, y) &&
          (!map.layout?.diagonal || DungeonDiagonal.sameFloorStep(map.layout.flights, from, [x, y]));
      });
    if (!to) throw Error('No ordinary dungeon step beside the entry');
    return {from, to, floor: map.f};
  });
  await drivePath(page, [step.to], false);
  await expect.poll(() => page.evaluate(() => ({floor: Scene.debug().map.f, at: Scene.pos().slice(0, 2)})))
    .toEqual({floor: step.floor, at: step.to});
  const scene = JSON.stringify({region: 1, floor: step.floor, from: step.from, to: step.to});
  await helpers.writeSceneObservation(page, info, {
    fixture: 'tallyport-dungeon-entry-floor',
    observation: {id: 'M104', scene, gesture: 'dungeon.walk', outcome: 'position changed on the same floor',
      entry: null, caller: null, back: null, close: null},
  });

  const before = await readRouteEvidence(page);
  const at = await page.evaluate(() => Scene.pos());
  await page.locator('#minimap').click();
  const menu = registeredPage(page, 'dungeon.map');
  await expect(menu.getByRole('img', {name: 'Explored passages on this dungeon floor'})).toBeVisible();
  const entered = await readRouteEvidence(page);
  const captured = await helpers.capture(page, info, 'M105', menu);
  const provisional = await helpers.capture(page, info, 'P05.overlay', menu);
  const landmarks = menu.getByRole('list', {name: 'Map landmarks'});
  const controls = await menu.locator('button:visible, input[type=range]:visible').evaluateAll(nodes =>
    nodes.map(node => {
      const {width, height} = node.getBoundingClientRect();
      return {name: node.getAttribute('aria-label') || node.textContent.trim(), width, height};
    }));
  expect(controls.filter(({width, height}) => width < 44 || height < 44)).toEqual([]);
  const zoom = menu.getByRole('slider', {name: 'Map zoom'});
  await zoom.press('ArrowRight');
  await expect(zoom).toHaveValue('101');
  const waypoint = landmarks.getByRole('button').first();
  await waypoint.press('Enter');
  await expect(waypoint).toHaveAttribute('aria-pressed', 'true');
  await expect(menu.locator('[data-dungeon-landmark][data-selected="true"]')).toHaveCount(1);
  await action(menu, 'dungeon.mapClear').click();
  await expect(waypoint).toHaveAttribute('aria-pressed', 'false');
  await action(menu, 'dungeon.mapReturn').click();
  expect(await page.evaluate(() => ({at: Scene.pos(), inside: Scene.inDungeonMap()}))).toEqual({at, inside: true});
  await helpers.record(page, info, 'M105', 'tallyport-dungeon-entry-floor', captured, before, entered);
  await helpers.record(page, info, 'P05.overlay', 'tallyport-dungeon-entry-floor', provisional, before, entered);
  await helpers.scene(page,info,'P05.floor','tallyport-dungeon-entry-floor',{from:step.from,to:step.to,floor:step.floor});

  const down=await page.evaluate(()=>Scene.find(e=>e.kind==='dtravel'&&e.to===1)?.id);
  expect(down).toBeTruthy();
  await crossDoor(page,down,{fixture:true,steps:0,queries:0,fights:0});
  expect(await page.evaluate(()=>({floor:__bw.DG.f,inside:Scene.inDungeonMap()}))).toEqual({floor:1,inside:true});
  await helpers.scene(page,info,'P05.transition','tallyport-dungeon-entry-floor',{from:0,to:1,stairs:down});
}

async function dungeonCache(page,info,helpers) {
  const fixture='bilge-dungeon-trapped-cache';
  const cache=await page.evaluate(()=>{
    Dev.skills({lockpicking:100,tactics:75});
    for(const {f} of Dungeons.get(1).floors) {
      Dev.teleport({region:1,dungeon:f});
      const target=Scene.find(e=>e.kind==='dcache'&&e.id==='r1f'+f+'-cache'&&!e.repeatable);
      if(target)return {id:target.id,floor:f};
    }
    throw Error('Cannot find a one-time trapped cache in the Bilge dungeon');
  });
  const before=await readRouteEvidence(page);
  const materials=await page.evaluate(()=>__bw.S.mats[1]||0);
  await interact(page,cache.id,{fixture:true,steps:0,queries:0,fights:0});
  const lock=registeredPage(page,'loot.lock');
  await expect(lock.getByRole('heading',{name:'A locked container',exact:true})).toBeVisible();
  const pick=lock.getByRole('button',{name:/^Pick and disarm/});
  await expect(pick).toBeEnabled();
  const lockEntry=await readRouteEvidence(page);
  const lockCapture=await helpers.capture(page,info,'M102',lock);
  await closeRegisteredPage(lock);
  expect(await page.evaluate(()=>__bw.S.mats[1]||0)).toBe(materials);
  await helpers.record(page,info,'M102',fixture,lockCapture,before,lockEntry);

  const beforeDisarm=await readRouteEvidence(page);
  await interact(page,cache.id,{fixture:true,steps:0,queries:0,fights:0});
  const random=await page.evaluateHandle(()=>{
    const initial=Math.random;
    Math.random=()=>.01;
    return ()=>{Math.random=initial;};
  });
  try{
    await pick.click();
    await expect(page.locator('#enc:visible #sql')).toBeEditable();
    await query(page,await page.evaluate(()=>__bw.Q.task.sql));
    await page.locator('#enc:visible .q-foot [data-a="qleave"]').click();
  } finally {
    await random.evaluate(restore=>restore());
    await random.dispose();
  }
  const reward=registeredPage(page,'dungeon.reward');
  await expect(reward.getByRole('heading',{name:'A hidden cache',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>__bw.S.mats[1]||0)).toBe(materials+2);
  const collected=await readRouteEvidence(page);
  const rewardCapture=await helpers.capture(page,info,'M103',reward);
  await closeRegisteredPage(reward);
  await helpers.record(page,info,'M103',fixture,rewardCapture,beforeDisarm,collected);
}

async function dungeonExit(page, info, helpers) {
  await page.evaluate(() => Dev.teleport({region: 1, dungeon: 0}));
  const exit = await page.evaluate(() => {
    const door = Scene.find(e => e.kind === 'dtravel' && e.to < 0);
    const run = __bw.DG;
    if (!door || !run) throw Error('The real outward dungeon stairs are unavailable');
    const back = run.back || __bw.S.pos;
    const returnAt = Dungeons.surface(run.r) ? Scene.dungeonReturn(run.r, back) : back;
    const direction = door.flight ? door.flight.inward.map(step => -step) : [0, -1];
    return {id: door.id, region: run.r, returnAt, direction};
  });
  const fixture = 'bilge-dungeon-surface-door';
  await crossDoor(page, exit.id, {fixture: true, steps: 0, queries: 0, fights: 0}, async () => {
    // crossDoor has placed the character at the approach it will actually cross.
    const joystick = page.locator('#movement-joystick');
    await expect(joystick).toHaveAttribute('aria-disabled', 'false');
    const bounds = await joystick.boundingBox();
    if (!bounds) throw Error('Missing movement control at the outward stairs');
    const [dx, dy] = await page.evaluate(direction => Scene.projectHeading(...direction), exit.direction);
    const position = () => page.evaluate(() => ({
      floor: __bw.DG.f, tile: Scene.pos(), foot: Scene.dungeonFoot(),
      run: __bw.DG, savedDungeon: __bw.S.dungeon,
    }));
    // Persist the fractional approach before testing changes caused by blocked input.
    expect(await page.evaluate(() => __bw.save())).toBe(true);
    const approach = await position();
    const before = await readRouteEvidence(page);
    await page.locator('#minimap').click();
    const map = registeredPage(page, 'dungeon.map');
    await expect(map.getByRole('img', {name: 'Explored passages on this dungeon floor'})).toBeVisible();
    const entered = await readRouteEvidence(page);

    // Apply the same outward joystick vector used for the successful crossing.
    await page.mouse.move(bounds.x + bounds.width * (.5 + .32 * dx),
      bounds.y + bounds.height * (.5 + .32 * dy));
    await page.mouse.down();
    let held;
    let heldInstanceId;
    try {
      await page.waitForTimeout(450);
      await expect(map).toBeVisible();
      await expect(joystick).toHaveAttribute('data-mode', 'rest');
      heldInstanceId = (await readRouteEvidence(page)).entry.instanceId;
      held = await position();
      expect(heldInstanceId).toBe(entered.entry.instanceId);
      expect(held).toEqual(approach);
    } finally {
      await page.mouse.up();
    }
    const exitProtection = {
      before: {tile: approach.tile, floor: approach.floor, instanceId: entered.entry.instanceId},
      after: {tile: held.tile, floor: held.floor, instanceId: heldInstanceId},
      savedDungeonUnchanged: JSON.stringify(held.savedDungeon) === JSON.stringify(approach.savedDungeon),
    };
    expect(exitProtection.savedDungeonUnchanged).toBe(true);
    const protectedExit = await helpers.capture(page, info, 'P05.protectedExit', map);
    await action(map, 'dungeon.mapReturn').click();
    await expect(joystick).toHaveAttribute('aria-disabled', 'false');
    expect(await position()).toEqual(approach);
    await helpers.record(page, info, 'P05.protectedExit', fixture, protectedExit, before, entered,
      null, undefined, exitProtection);
  });
  await expect.poll(() => page.evaluate(() => ({run: __bw.DG, region: Scene.region(), at: Scene.pos()})))
    .toEqual({run: null, region: exit.region, at: exit.returnAt});
  expect(await page.evaluate(() => __bw.S.dungeon)).toBeNull();
  await helpers.scene(page, info, 'M106', fixture, {stairs: exit.id, returned: exit.returnAt});
}

async function emptyTackle(page, info, helpers) {
  const opener = page.locator('#nav').getByRole('button', {name: 'Bag', exact: true});
  await opener.click();
  const bag = registeredPage(page, 'bag.items');
  const before = await readRouteEvidence(page);
  const kit = registeredAction(bag, 'bag.openKit', 'fishing');
  await kit.click();
  const tackle = registeredPage(page, 'bag.kit');
  const catches = tackle.getByRole('region', {name: 'Catches', exact: true});
  await expect(catches.getByRole('button')).toHaveCount(0);
  await expect(catches.getByRole('img', {name: 'Catches · Empty slot 1', exact: true})).toBeVisible();
  expect(await page.evaluate(() => FishingRecords.stock(__bw.S, __bw.A.world))).toEqual([]);
  const entered = await readRouteEvidence(page);
  const captured = await helpers.capture(page, info, 'M138', tackle);
  await tackle.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(kit).toBeFocused();
  const back = (await readRouteEvidence(page)).entry;
  await closeRegisteredPage(bag);
  await expect(opener).toBeFocused();
  await helpers.record(page, info, 'M138', 'tallyport-empty-tackle-box', captured, before, entered, back, 'empty');
}

async function shoreFishing(page, info, helpers) {
  await prepareFishingKit(page, {equip: true});
  await emptyTackle(page, info, helpers);
  const id = 'fish-harbor-sprat', name = 'Harbor Sprat';
  const target = await findShoreFish(page, {id, region: 1, habitat: 'salt-harbor', origin: [292, 915]});
  await page.evaluate(target => {
    const {world} = Scene.debug();
    const range = BoatRoutes.SHORE_CAST_RANGE;
    let stance = target.stance;
    let nearest = (stance[0] - target.x) ** 2 + (stance[1] - target.y) ** 2;
    // Use the nearest legal bank of this patch so the short-screen HUD does not cover the water press.
    for (let dy = -range; dy <= range; dy++) {
      for (let dx = -range; dx <= range; dx++) {
        const x = target.x + dx, y = target.y + dy;
        const distance = dx * dx + dy * dy;
        if (distance >= nearest || world.occ.has(y * world.w + x) ||
            BoatRoutes.fishableWater(world, {x, y}, target)?.access !== 'shore') continue;
        const unsafe = world.ents.some(e => e.kind === 'mon' && e.agg && !e.dead && Math.hypot(e.x - x, e.y - y) < 13) ||
          world.terr.some(e => e.agg && Math.hypot(e.x - x, e.y - y) < (e.rad || 7) + 9);
        if (unsafe) continue;
        stance = [x, y];
        nearest = distance;
      }
    }
    Scene.hop(...stance);
  }, target);
  await page.waitForFunction(() => Scene.debug().viewSettled);
  expect(await page.evaluate(({x,y}) => Scene.fishingPatchAt(x,y)?.patchId, target)).toBe(target.patchId);
  const before = await readRouteEvidence(page);
  await holdFishingWater(page, target);
  const water = registeredPage(page, 'fishing.water');
  await expect(water).toContainText(name);
  await expect(action(water, 'fishing.waterTackle')).toBeEnabled();
  expect(await page.evaluate(() => FishingCast.get(__bw.S, __bw.A.world))).toBeNull();
  const entered = await readRouteEvidence(page);
  const captured = await helpers.capture(page, info, 'M142', water);
  await closeRegisteredPage(water);
  await helpers.record(page, info, 'M142', 'tallyport-shore-water-hold', captured, before, entered);

  // The first release happens while the registered panel makes the world inert.
  await holdFishingWater(page, target);
  await expect(water).toContainText(name);
  await closeRegisteredPage(water);
  const beforeCast = await readRouteEvidence(page);
  const landing = await hookNativeFish(page, page, target, {id, name, touch: info.project.use.hasTouch});
  const cast = await page.evaluate(() => FishingCast.get(__bw.S, __bw.A.world));
  await submitHookedFish(landing, cast.task.sql);
  const result = registeredPage(page, 'fishing.cast');
  await expect(result.locator('.fishing-cast-panel.landed .fishing-cast-catch'))
    .toHaveAttribute('src', 'art/fishing/harbor-sprat.png');
  const resultEntry = await readRouteEvidence(page);
  const resultCapture = await helpers.capture(page, info, 'M146', result);
  await expect(result).toHaveCount(0);
  expect(await page.evaluate(castId => FishingCast.landedReceipt(__bw.S, __bw.A.world, castId)?.species,
    cast.id)).toBe(id);
  await helpers.record(page, info, 'M146', 'tallyport-timed-harbor-sprat', resultCapture, beforeCast, resultEntry, null, 'result');
  await fishingRecords(page, info, helpers, name);
  await fishingCounter(page, info, helpers, id, name);
}

async function fishingCounter(page, info, helpers, species, name) {
  const catchId = await page.evaluate(species => FishingRecords.stock(__bw.S, __bw.A.world)
    .find(row => row.id === species)?.catchId, species);
  expect(catchId).toEqual(expect.any(String));
  const merchant = await visitActor(page, 'boatseller');
  const services = registeredPage(page, 'services.town');
  const launcher = services.getByRole('button', {name: 'Fish market', exact: true});
  await expect(launcher).toBeEnabled();
  const before = await readRouteEvidence(page);
  await launcher.click();
  const counter = registeredPage(page, 'fishing.counter');
  await expect(counter.getByRole('heading', {name: merchant.name, exact: true})).toBeVisible();
  const row = action(counter, 'fishing.reviewCatch').filter({hasText: name});
  await expect(row).toHaveAccessibleName(new RegExp(name));
  expect(JSON.parse(await row.getAttribute('data-menu-target'))[2]).toBe(catchId);
  const entered = await readRouteEvidence(page);
  const captured = await helpers.capture(page, info, 'M141', counter);
  await row.click();
  const item = registeredPage(page, 'fishing.counter.item');
  await expect(item.getByRole('heading', {name, exact: true})).toBeVisible();
  await expect(action(item, 'fishing.counterSell')).toHaveAccessibleName(/^Sell · \d+ gold$/);
  await item.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(row).toBeFocused();
  await counter.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(launcher).toBeFocused();
  const back = (await readRouteEvidence(page)).entry;
  await closeRegisteredPage(services);
  expect(await page.evaluate(id => FishingRecords.stock(__bw.S, __bw.A.world)
    .some(row => row.catchId === id), catchId)).toBe(true);
  await helpers.record(page, info, 'M141', 'tallyport-catch-at-fish-counter', captured, before, entered, back);
}

async function fishingPractice(page, info, helpers) {
  await prepareFishingKit(page, {equip: true});
  const before = await readRouteEvidence(page);
  await page.evaluate(() => {
    const pier = Scene.find(entity => entity.kind === 'fish' && entity.fid === 'f1-pier');
    if (!pier?.castAt) throw Error('Missing Tallyport fishing contact');
    Scene.hop(...pier.castAt);
    const live = Scene.find(entity => entity.kind === 'fish' && entity.fid === pier.fid);
    if (!live || !Scene.fishingInspectableAt(live.x, live.y)) throw Error('The fishing contact is out of reach');
    __bw.HOST.interact(live);
  });
  const menu = registeredPage(page, 'fishing.practice');
  await expect(menu.getByRole('heading', {name: 'SQL practice and salvage', exact: true})).toBeVisible();
  const entered = await readRouteEvidence(page);
  const captured = await helpers.capture(page, info, 'M137', menu);
  await action(menu, 'fishing.practiceCast').first().click();
  const query = registeredPage(page, 'fishing.practice.query');
  const editor = query.getByRole('textbox', {name: 'SQL query', exact: true});
  await expect(query).toHaveClass(/menu-ui-surface-workbench/);
  await expect(editor).toBeEditable();
  await expect(query.getByRole('button', {name: 'Run', exact: true})).toBeEnabled();
  const practice = await page.evaluate(() => ({sql: __bw.FI?.task?.sql, timed: Boolean(__bw.FI?.timed)}));
  expect(practice).toMatchObject({sql: expect.any(String), timed: false});
  await editor.fill(practice.sql);
  await editor.press('Control+Enter');
  await expect(query).toContainText('A clean cast');
  await action(query, 'fishing.leavePractice').click();
  if (await menu.isVisible()) await closeRegisteredPage(menu);
  await helpers.record(page, info, 'M137', 'tallyport-pier-salvage-contact', captured, before, entered);
}

async function fishingTimedStages(page, info, helpers) {
  await prepareFishingKit(page, {equip: true});
  const habitat = 'salt-harbor';
  const { point } = await findVisibleShoreFish(page, {id: 'fish-harbor-sprat', region: 1, habitat, origin: [292, 915]});
  const before = await readRouteEvidence(page);
  await page.evaluate(() => {
    const exclusive = FishingCast.exclusive;
    FishingCast.exclusive = commit => {
      FishingCast.exclusive = exclusive;
      return exclusive(() => {
        const random = Math.random;
        const draws = [.001, .99, .99, .001, .001, .99, .5, .5, .5, .001];
        Math.random = () => draws.length ? draws.shift() : random();
        try { return commit(); }
        finally { Math.random = random; }
      });
    };
  });
  const touch = info.project.use.hasTouch;
  if (touch) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  const castMenu = registeredPage(page, 'fishing.cast');
  const hook = castMenu.getByRole('button', {name: 'Set Hook', exact: true});
  await expect(castMenu).toContainText('Waiting for a bite.');
  await expect(castMenu).toHaveClass(/menu-ui-surface-cast/);
  await expect(castMenu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(castMenu.locator('.fishing-cast-panel')).toBeHidden();
  await expect(hook).toBeHidden();
  const waiting = await readRouteEvidence(page);
  const waitCapture = await helpers.capture(page, info, 'M143', castMenu);
  await expect(hook).toBeEnabled({timeout: 9000});
  await expect(castMenu.getByRole('img', {name: /Hook timing/})).toBeVisible();
  const bite = await readRouteEvidence(page);
  const hookCapture = await helpers.capture(page, info, 'M144', castMenu);
  await expect(castMenu).toHaveCount(0, {timeout: 10000});
  const fixture = 'tallyport-shore-native-timing';
  await helpers.record(page, info, 'M143', fixture, waitCapture, before, waiting, null, 'waiting');
  await helpers.record(page, info, 'M144', fixture, hookCapture, before, bite, null, 'bite');

  // A real hook window can finish while Playwright captures its geometry.
  // Land a second cast with the same player's rig and the timed input helper.
  const id = 'fish-harbor-sprat';
  const { target: nextWater } = await findVisibleShoreFish(page, {id, region: 1, habitat, origin: [292, 915]});
  const landing = await hookNativeFish(page, page, nextWater, {id, name: 'Harbor Sprat', touch});
  const cast = await page.evaluate(() => FishingCast.get(__bw.S, __bw.A.world));
  expect(cast).toMatchObject({phase: 'sql', target: {x: nextWater.x, y: nextWater.y}, task: {sql: expect.any(String)}});
  await expect(landing).toHaveClass(/menu-ui-surface-workbench/);
  await expect(landing.getByRole('textbox', {name: 'SQL query'})).toBeVisible();
  await expect(landing).toContainText('% if correct');
  await expect(landing.getByRole('button', {name: 'Run', exact: true})).toBeEnabled();
  await expect(landing.getByRole('button', {name: 'Release fish', exact: true})).toBeEnabled();
  const landedEntry = await readRouteEvidence(page);
  const landCapture = await helpers.capture(page, info, 'M145', landing);
  const layout = await landing.evaluate(root => {
    const content = root.querySelector('.menu-ui-content');
    const editor = root.querySelector('textarea');
    return { editor: editor.getBoundingClientRect().width, width: content.clientWidth,
      overflow: content.scrollWidth - content.clientWidth };
  });
  expect(layout.overflow).toBeLessThanOrEqual(1);
  expect(layout.editor).toBeGreaterThan(layout.width * 0.38);
  const commands = landing.getByRole('button', {name: 'Commands', exact: true});
  const tables = landing.getByRole('button', {name: 'Tables', exact: true});
  await expect(commands).toBeInViewport({ratio: 1});
  await commands.click();
  await expect(landing.locator('[aria-label="SQL commands"]')).toBeVisible();
  await expect(tables).toBeInViewport({ratio: 1});
  await tables.click();
  await expect(landing.locator('[aria-label="Tables and columns"]')).toBeVisible();
  const backButton = landing.getByRole('button', {name: 'Back', exact: true});
  if (await backButton.isVisible()) {
    await backButton.click();
    await expect(page.getByText('Land or release the fish before leaving.', {exact: true})).toBeVisible();
    expect((await readRouteEvidence(page)).entry.instanceId).toBe(landedEntry.entry.instanceId);
  }
  await submitHookedFish(landing, cast.task.sql);
  await expect(castMenu.locator('.fishing-cast-panel.landed .fishing-cast-catch')).toBeVisible();
  const after = await readRouteEvidence(page);
  if (landedEntry.entry.callerInstanceId != null)
    expect(after.entry?.instanceId).toBe(landedEntry.entry.callerInstanceId);
  await expect(castMenu).toHaveCount(0, {timeout: 10000});
  expect(await page.evaluate(id => FishingCast.landedReceipt(__bw.S, __bw.A.world, id)?.species, cast.id)).toBe(id);
  const returnTo = landedEntry.entry.callerInstanceId == null ? null : after.entry;
  await helpers.record(page, info, 'M145', fixture, landCapture, {...before, entry: returnTo}, landedEntry, returnTo);
}

async function fishingRecords(page, info, helpers, species) {
  await page.locator('#nav').getByRole('button', {name: 'Bag', exact: true}).click();
  const bag = registeredPage(page, 'bag.items');
  const kit = registeredAction(bag, 'bag.openKit', 'fishing');
  await kit.click();
  const tackle = registeredPage(page, 'bag.kit');
  const launcher = tackle.getByRole('button', {name: 'Fishing records', exact: true});
  const before = await readRouteEvidence(page);
  await launcher.click();
  const records = registeredPage(page, 'fishing.records');
  await expect(records).toContainText(species);
  await expect(records).toContainText('1 landed');
  const entered = await readRouteEvidence(page);
  const capture = await helpers.capture(page, info, 'M140', records);
  await records.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(launcher).toBeFocused();
  const back = (await readRouteEvidence(page)).entry;
  await tackle.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(kit).toBeFocused();
  await closeRegisteredPage(bag);
  await helpers.record(page, info, 'M140', 'tackle-box-after-first-shore-catch', capture, before, entered, back);
}

async function boatCharter(page, info, helpers) {
  const setup = await page.evaluate(() => {
    const dock = PersonalBoats.docks[0];
    const fee = BoatCharters.fee;
    Dev.resources({gold: fee + 30});
    Scene.hop(dock.x, dock.y);
    return {dock: dock.id, fee, limit: BoatCharters.limit};
  });
  const seller = registeredPage(page, 'boats.seller');
  const services = registeredPage(page, 'services.town');
  const openSeller = async () => {
    const origin = await readRouteEvidence(page);
    await page.locator('.boat-controls').getByRole('button', {name: 'Buy a skiff', exact: true}).click();
    await expect(seller.or(services)).toBeVisible();
    if (await seller.isVisible()) return origin;
    const parent = await readRouteEvidence(page);
    await services.getByRole('button', {name: 'Shop for boats', exact: true}).click();
    return parent;
  };
  const closeSeller = async () => {
    let back = null;
    const backButton = seller.getByRole('button', {name: 'Back', exact: true});
    if (await backButton.isVisible()) {
      await backButton.click();
      await expect(services.getByRole('button', {name: 'Shop for boats', exact: true})).toBeFocused();
      back = (await readRouteEvidence(page)).entry;
    } else if (await seller.isVisible()) await closeRegisteredPage(seller);
    if (await services.isVisible()) await closeRegisteredPage(services);
    return back;
  };
  const fixture = 'tallyport-seller-before-and-after-charter';
  const caller = await openSeller();
  const offeredEntry = await readRouteEvidence(page);
  const boats = seller.locator('.menu-ui-rows [data-menu-row]');
  await expect(boats).toHaveCount(4);
  const offshorePrice = boats.filter({hasText: 'Offshore boat'}).locator('.menu-ui-amount-value');
  await expect(offshorePrice).toHaveText('14,000');
  expect(await offshorePrice.evaluate(value => {
    const text = document.createRange();
    text.selectNodeContents(value);
    return text.getClientRects().length;
  })).toBe(1);
  await expect(boats.filter({hasText: 'Riverboat'})).toContainText('Shallow draft');
  await expect(seller.locator('.menu-ui-rows')).not.toContainText(/You need \d+ carried gold/);
  await expect(action(seller, 'boats.buy').first()).toHaveAccessibleName(/^Buy skiff · .*cargo · 600 gold/);
  await expect(seller.locator('.menu-ui-dock button[data-menu-action="boats.buy"]')).toHaveCount(0);
  const offer = action(seller, 'boats.reviewCharter');
  await expect(offer).toHaveAccessibleName('View charter · ' + setup.fee + ' gold');
  const offered = await helpers.capture(page, info, 'M133', seller);
  const firstBack = await closeSeller();

  await openSeller();
  await offer.click();
  const charter = registeredPage(page, 'boats.charter');
  await expect(charter).toContainText(setup.limit + ' casts');
  await charter.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(offer).toBeFocused();
  await offer.click();
  await action(charter, 'boats.startCharter').click();
  await expect.poll(() => page.evaluate(() => {
    const {S,A} = __bw;
    const record = BoatCharters.active(S,A.world);
    return {gold: S.gold, dock: record?.dockId, remaining: BoatCharters.remaining(S,A.world,record?.boatId)};
  })).toEqual({gold: 30, dock: setup.dock, remaining: setup.limit});
  await expect(charter).toHaveCount(0);
  await expect(seller).toBeVisible();
  await expect(offer).toHaveCount(0);
  const toast = page.locator('#toast');
  await expect(toast).toContainText('Your chartered skiff is at the pier.');
  await expect(toast).not.toContainText('This menu is no longer available.');
  await closeSeller();
  const afterTrade = await openSeller();
  await expect(action(seller, 'boats.buy').first()).toBeVisible();
  await expect(offer).toHaveCount(0);
  const reopened = await readRouteEvidence(page);
  const noOffer = await helpers.capture(page, info, 'M134', seller);
  const finalBack = await closeSeller();
  await helpers.record(page, info, 'M133', fixture, offered, caller, offeredEntry, firstBack);
  await helpers.record(page, info, 'M134', fixture, noOffer, afterTrade, reopened, finalBack);
}

async function boatCargo(page, info, helpers) {
  const berth = await page.evaluate(() => {
    const dock = PersonalBoats.docks[0], world = Scene.debug().world;
    const berth = BoatRoutes.availableBerths(world, dock, [])[0];
    if (!berth) throw Error('No skiff berth at the Tallyport launch');
    Dev.resources({gold: PersonalBoats.price + 30});
    Scene.hop(dock.x, dock.y);
    return berth;
  });
  const controls = page.locator('.boat-controls');
  await controls.getByRole('button', {name: 'Buy a skiff', exact: true}).click();
  const seller = registeredPage(page, 'boats.seller');
  const services = registeredPage(page, 'services.town');
  await expect(seller.or(services)).toBeVisible();
  if (await services.isVisible())
    await services.getByRole('button', {name: 'Shop for boats', exact: true}).click();
  await seller.getByRole('button', {name: /^Buy skiff ·/}).click();
  await expect.poll(() => page.evaluate(() => ({
    gold: __bw.S.gold, boat: __bw.S.boats?.fleet?.map(({id, x, y}) => [id, x, y]),
  }))).toEqual({gold: 30, boat: [[1, berth[0], berth[1]]]});
  if (await services.isVisible()) await closeRegisteredPage(services);
  await page.evaluate(([, , x, y]) => Scene.hop(x, y), berth);

  const before = await readRouteEvidence(page);
  const opener = controls.getByRole('button', {name: 'Hold · Skiff 1', exact: true});
  await opener.click();
  const cargo = registeredPage(page, 'boats.cargo');
  await expect(cargo.getByRole('heading', {name: 'Skiff 1 hold', exact: true})).toBeVisible();
  await expect(cargo).toContainText('The hold is empty.');
  const dock = await readRouteEvidence(page);
  const dockCapture = await helpers.capture(page, info, 'M135.docked', cargo);
  await selectRegisteredSection(cargo, 'load', 'boats.cargoTab');

  const gold = cargo.getByRole('button', {name: /^Gold coins/});
  const parent = await readRouteEvidence(page);
  await gold.click();
  const item = registeredPage(page, 'boats.cargo.item');
  const quantity = item.getByLabel('Quantity', {exact: true});
  await expect(quantity).toBeEditable();
  const itemEntry = await readRouteEvidence(page);
  const itemCapture = await helpers.capture(page, info, 'M136', item);
  await item.getByRole('button', {name: 'Back', exact: true}).click();
  await expect(gold).toBeFocused();
  const back = (await readRouteEvidence(page)).entry;
  await gold.click();
  await quantity.fill('3');
  await action(item, 'boats.cargoCommit').click();
  const totals = () => page.evaluate(() => {
    const {S, A} = __bw;
    const {entries} = BoatCargo.view(S, A.world, 1);
    return {purse: S.gold, stored: entries.find(row => row.ref.store === 'coinage')?.count};
  });
  await expect.poll(totals).toEqual({purse: 27, stored: 3});
  if (await cargo.isVisible()) await closeRegisteredPage(cargo);
  await helpers.record(page, info, 'M135.docked', 'tallyport-skiff-cargo', dockCapture, before, dock);
  await helpers.record(page, info, 'M136', 'tallyport-skiff-cargo', itemCapture, parent, itemEntry, back);

  await controls.getByRole('button', {name: 'Board Skiff 1', exact: true}).click();
  expect(await page.evaluate(() => Scene.piloting())).toBe(1);
  const board = await readRouteEvidence(page);
  const aboardOpener = controls.getByRole('button', {name: 'Hold', exact: true});
  await aboardOpener.click();
  const hold = registeredPage(page, 'boats.hold');
  await expect(hold.getByRole('heading', {name: 'Skiff 1 hold', exact: true})).toBeVisible();
  const stored = hold.getByRole('button', {name: /^Gold coins/});
  await expect(stored).toBeDisabled();
  const afloat = await readRouteEvidence(page);
  const afloatCapture = await helpers.capture(page, info, 'M135.aboard', hold);
  await closeRegisteredPage(hold);
  await expect(aboardOpener).toBeFocused();
  expect(await totals()).toEqual({purse: 27, stored: 3});
  expect(await page.evaluate(() => Scene.piloting())).toBe(1);
  await helpers.record(page, info, 'M135.aboard', 'tallyport-skiff-cargo', afloatCapture, board, afloat);
}

async function casino(page, info, helpers) {
  await page.evaluate(() => {
    Dev.resources({gold: 500});
    let seed = 17;
    Poker.seed(() => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296));
  });
  const fixture = 'tallyport-casino-contact';
  const before = await readRouteEvidence(page);
  const contact = await visitActor(page, 'casino', {station:'poker'});
  const directory = registeredPage(page, 'games.directory');
  await expect(directory.getByRole('heading', {name: contact.name, exact: true})).toBeVisible();
  const entrance = await readRouteEvidence(page);
  const entranceCapture = await helpers.capture(page, info, 'M186', directory);
  const poker = action(directory, 'games.directoryPoker');
  await poker.click();
  const rules = registeredPage(page, 'games.poker.rules');
  await expect(rules).toContainText('Six-handed no-limit Hold’em');
  await expect(action(rules, 'games.pokerSit')).toHaveCount(3);
  const ruleEntry = await readRouteEvidence(page);
  const ruleCapture = await helpers.capture(page, info, 'M187', rules);
  await rules.getByRole('button', {name:'Back',exact:true}).click();
  const ruleBack = (await readRouteEvidence(page)).entry;
  expect(ruleBack.instanceId).toBe(entrance.entry.instanceId);
  await expect(poker).toBeFocused();
  await closeRegisteredPage(directory);
  expect(await page.evaluate(() => __bw.S.gold)).toBe(500);
  await helpers.record(page, info, 'M186', fixture, entranceCapture, before, entrance);
  await helpers.record(page, info, 'M187', fixture, ruleCapture, entrance, ruleEntry, ruleBack);

  await visitActor(page, 'casino', {station:'poker'});
  await poker.click();
  const beforeTable = await readRouteEvidence(page);
  const reset = await page.evaluateHandle(() => {
    const initial = Math.random;
    Math.random = () => .4;
    return () => { Math.random = initial; };
  });
  try {
    await rules.getByRole('button',{name:'100 gold · 50 BB',exact:true}).click();
  } finally {
    await reset.evaluate(restore=>restore());
    await reset.dispose();
  }
  const table = registeredPage(page, 'games.poker');
  await expect(table.locator('.tally-seat')).toHaveCount(6);
  await expect(table.locator('.seat-0 .tally-hole .cd:not(.bk)')).toHaveCount(2);
  await expect(table.locator('.tally-seat:not(.seat-0) .cd.bk')).toHaveCount(10);
  expect(await page.evaluate(() => __bw.S.gold)).toBe(400);
  const tableEntry = await readRouteEvidence(page);
  const tableCapture = await helpers.capture(page, info, 'M188', table);
  const historyButton = action(table, 'games.pokerHistory');
  await historyButton.click();
  const history = registeredPage(page, 'games.poker.history');
  await expect(history.getByRole('heading',{name:'Hand history',exact:true})).toBeVisible();
  await expect(history).toContainText('Your cards');
  const historyEntry = await readRouteEvidence(page);
  const historyCapture = await helpers.capture(page, info, 'M189', history);
  await history.getByRole('button',{name:'Back',exact:true}).click();
  await expect(historyButton).toBeFocused();
  const historyBack = (await readRouteEvidence(page)).entry;
  await action(table, 'games.pokerLeave').click();
  await expect(table).toHaveCount(0);
  expect(await page.evaluate(() => __bw.PK)).toBeNull();
  await helpers.record(page, info, 'M188', fixture, tableCapture,
    tableEntry.entry.callerInstanceId == null ? {...beforeTable,entry:null} : beforeTable, tableEntry);
  await helpers.record(page, info, 'M189', fixture, historyCapture, tableEntry, historyEntry, historyBack);
}

async function casinoCapital(page, info, helpers) {
  await page.clock.setFixedTime(new Date(2026,11,6,13));
  const stairs = await page.evaluate(() => {
    Dev.resources({gold: 500});
    const venue = Scene.debug().world.venues.get('casino-8');
    Scene.hop(...venue.street);
    return [[venue.stair.x, venue.stair.y], venue.landing];
  });
  await drivePath(page, stairs, false);
  await expect.poll(() => page.evaluate(() => Scene.venueState()?.id)).toBe('casino-8');
  const name = 'Capital Open registration';
  await page.evaluate(name => {
    const venue = Scene.debug().world.venues.get('casino-8');
    const room = venue.room;
    const actor = room.ents.find(entry => entry.name === name);
    const tile = [[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy]) =>
      [actor.x + dx - venue.building.x, actor.y + dy - venue.building.y]).find(([x,y]) => {
      const index = y * room.w + x;
      return x > 0 && x < room.w - 1 && y > 0 && y < room.h - 1 && !room.solid[index] && !room.occ.has(index);
    });
    if (!tile || !Scene.restoreVenue({...Scene.venueState(), x: tile[0], y: tile[1]}))
      throw Error('No approach to Capital Open registration');
  },name);
  const contact = page.locator('#world-contact');
  await expect(contact).toHaveAccessibleName(name);
  const before = await readRouteEvidence(page);
  await contact.click();
  const capital = registeredPage(page,'games.tournament');
  await expect(capital.getByRole('button',{name:/^Enter · 500 gold$/})).toBeEnabled();
  await expect(capital).toContainText('Capital Open');
  const entered = await readRouteEvidence(page);
  const captured = await helpers.capture(page, info, 'M190', capital);
  await closeRegisteredPage(capital);
  await expect(contact).toBeFocused();
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(500);
  await helpers.record(page, info, 'M190', 'aldermoot-capital-open-weekend-registration', captured, before, entered);
}

async function casinoBlackjack(page, info, helpers) {
  await page.evaluate(() => {House.seed(()=>.2); Dev.resources({gold:500});});
  const fixture = 'tallyport-blackjack-dealer';
  const before = await readRouteEvidence(page);
  await visitActor(page,'casino',{station:'blackjack'});
  const table = registeredPage(page,'games.blackjack');
  const stake = table.getByRole('button',{name:'Bet 2 gold',exact:true});
  await expect(stake).toBeEnabled();
  const stakeEntry = await readRouteEvidence(page);
  const stakeCapture = await helpers.capture(page, info, 'M193', table);
  await stake.click();
  const dealerCards = table.locator('.activity-blackjack-table').getByRole('region', { name: 'Dealer' }).locator('.cd');
  await expect(dealerCards).toHaveCount(2);
  await expect(dealerCards.last()).toHaveAttribute('aria-label', 'Facedown card');
  await expect(dealerCards.last()).toHaveText('');
  await expect(table.getByRole('button',{name:'Stand',exact:true})).toBeEnabled();
  await expect(table.locator('textarea')).toHaveCount(0);
  const handEntry = await readRouteEvidence(page);
  const handCapture = await helpers.capture(page, info, 'M195', table);
  const save = () => page.evaluate(()=>({gold:__bw.S.gold,round:__bw.S.blackjack}));
  const hand = await save();
  await table.getByRole('button',{name:'Close',exact:true}).click();
  const guard = page.getByRole('alertdialog',{name:/active hand will be saved/i});
  await guard.getByRole('button',{name:'Cancel',exact:true}).click();
  expect(await save()).toEqual(hand);
  await table.getByRole('button',{name:'Stand',exact:true}).click();
  await expect(table.locator('.activity-blackjack-table .cd.bk')).toHaveCount(0);
  await expect(dealerCards.nth(1)).toHaveText(/^(?:[2-9JQKA]|10)[♠♥♦♣]$/);
  const settled = await save();
  expect(settled.gold).toBe(498);
  await closeRegisteredPage(table);
  await helpers.record(page, info, 'M193', fixture, stakeCapture, before, stakeEntry);
  await helpers.record(page, info, 'M195', fixture, handCapture, before, handEntry);

  await visitActor(page,'casino',{station:'blackjack'});
  const studyOrigin = await readRouteEvidence(page);
  await action(table,'games.blackjackPractice').click();
  const study = registeredPage(page,'games.blackjack.count');
  await expect(study.getByRole('region',{name:'SQL commands',exact:true})).toBeVisible();
  await study.getByRole('button',{name:'Tables',exact:true}).click();
  await expect(study.getByRole('region',{name:'Tables and columns'})).toContainText('card_notes');
  const countEntry = await readRouteEvidence(page);
  const countCapture = await helpers.capture(page, info, 'M194', study);
  await study.getByRole('textbox',{name:'SQL query',exact:true}).fill(
    'SELECT COUNT(CASE WHEN points BETWEEN 2 AND 6 THEN 1 END) - COUNT(CASE WHEN points >= 10 THEN 1 END) AS running_count FROM card_notes');
  await action(study,'games.blackjackCount').click();
  await expect(study.getByText('Correct query',{exact:true})).toBeVisible();
  expect(await save()).toEqual(settled);
  await closeRegisteredPage(study);
  await helpers.record(page, info, 'M194', fixture, countCapture, {...studyOrigin,entry:null}, countEntry);
}
async function casinoWheelAnalysis(page, info, helpers) {
  await page.goto('/index.html?practice=casino&practice.game=wheel');
  const wheel = registeredPage(page, 'games.wheel.analysis');
  const editor = wheel.getByRole('textbox', {name: 'SQL query', exact: true});
  await expect(editor).toBeEditable({timeout: 45000});
  const fixture = 'hosted-crooked-wheel-study-and-bet';
  const study = await readRouteEvidence(page);
  const studyCapture = await helpers.capture(page, info, 'M191', wheel);
  await editor.fill('SELECT * FROM spins LIMIT 5');
  await wheel.getByRole('button', {name: 'Run query', exact: true}).click();
  const results = wheel.locator('.activity-sql-feedback');
  await expect(results.getByText('Query results', {exact: true})).toBeVisible();
  await expect(results.getByRole('row')).toHaveCount(6);
  await wheel.getByRole('button', {name: 'Place a bet', exact: true}).click();
  await expect(editor).toHaveValue('SELECT pocket FROM wheel WHERE ');
  const bet = await readRouteEvidence(page);
  expect(bet.entry.instanceId).toBe(study.entry.instanceId);
  const betCapture = await helpers.capture(page, info, 'M192', wheel);
  await editor.fill('SELECT pocket FROM wheel WHERE ring=1');
  await wheel.getByRole('button', {name: 'Check bet', exact: true}).click();
  await expect(wheel).toContainText(/Your query covers [1-9]\d* of 36 pockets/);
  await wheel.getByRole('button', {name: 'Study the spins', exact: true}).click();
  await expect(editor).toHaveValue('SELECT * FROM spins LIMIT 5');
  const backButton = wheel.getByRole('button', {name: 'Back', exact: true});
  let caller = null;
  if (await backButton.isVisible()) {
    await backButton.click();
    const directory = registeredPage(page, 'games.directory');
    await expect(directory).toBeVisible();
    caller = (await readRouteEvidence(page)).entry;
    await closeRegisteredPage(directory);
  } else {
    await closeRegisteredPage(wheel);
  }
  const before = {...study, entry: caller, actions: []};
  await helpers.record(page, info, 'M191', fixture, studyCapture, before, study, caller, 'study');
  await helpers.record(page, info, 'M192', fixture, betCapture, before, bet, caller, 'bet');
}

const journeys = [
  [['M081'], dojoDoor],
  [['M084'], dojoStudent],
  [['M087', 'M088'], firstAbility],
  [['M086', 'M090', 'M091', 'M089', 'P04'], dojoTournament],
  [['M082', 'M083', 'M085'], dojoTraining],
  [['M092'], combatTarget],
  [['M093', 'M094', 'M095', 'M096', 'M097', 'M099'], combatQuery],
  [['M098'], rivalResult],
  [['M100', 'M101'], hostileLoot],
  [['P03'], lootOverflow],
  [['M104', 'M105', 'P05.floor', 'P05.overlay', 'P05.transition'], dungeonChart],
  [['M102', 'M103'], dungeonCache],
  [['P05.protectedExit', 'M106'], dungeonExit],
  [['M138', 'M142', 'M146', 'M140', 'M141'], shoreFishing],
  [['M137'], fishingPractice],
  [['M143', 'M144', 'M145'], fishingTimedStages],
  [['M133', 'M134'], boatCharter],
  [['M135.docked', 'M136', 'M135.aboard'], boatCargo],
  [['M186', 'M187', 'M188', 'M189'], casino],
  [['M190'], casinoCapital],
  [['M191', 'M192'], casinoWheelAnalysis, {boot: false}],
  [['M193', 'M194', 'M195'], casinoBlackjack],
];

function register({addCase, addGroup, openGallery, inspectMenu, captureMenu, captureNativePanel, writeObservation, writeSceneObservation}) {
  const owned = new Set(plannedCases().filter(row => row.owner === 'J').map(row => row.id));
  const helpers = {
    writeSceneObservation,
    async scene(page,info,key,fixture,sample) {
      const [id,variant]=key.split('.');
      const plan=variant?historical[id]?.variants?.[variant]:historical[id];
      if(plan?.kind!=='scene')throw Error('Missing reviewed scene mapping for '+id);
      await writeSceneObservation(page,info,{fixture,observation:{
        id,variant,entry:null,caller:null,back:null,close:null,scene:JSON.stringify(sample),
        gesture:plan.gesture,outcome:plan.outcome,
      }});
    },
    captureNative(page, info, id, panel) {
      return captureNativePanel(panel, page, info, {id});
    },
    async native(page,info,id,fixture,captured,sample) {
      const plan = historical[id];
      if (plan?.kind !== 'scene' || !plan.nativePanel)
        throw Error('Missing reviewed native scene mapping for '+id);
      await writeSceneObservation(page,info,{...captured,fixture,observation:{
        id,entry:null,caller:null,back:null,close:null,scene:JSON.stringify(sample),
        gesture:plan.gesture,outcome:plan.outcome,
      }});
    },
    async capture(page, info, key, menu) {
      const [id, variant] = key.split('.');
      return captureMenu(menu, await inspectMenu(menu), page, info, {id, variant});
    },
    async record(page, info, key, fixture, captured, before, entered, back = null, state, exitProtection) {
      const [id, variant] = key.split('.');
      const close = await expectSceneRestored(page, entered.captured);
      const observation = {
        id, variant, entry: entered.entry, caller: before.entry, back, state, exitProtection,
        actions: (await readRouteEvidence(page)).actions.slice(before.actions.length),
        scene: entered.captured, close,
      };
      expect(auditCoverage({list: () => entered.pages}, variant ? [] : [id], [observation])).toEqual([]);
      await writeObservation(page, info, {id, variant, fixture, ...captured, observation});
    },
  };
  for (const [keys, journey, {boot = true} = {}] of journeys) {
    const cases = keys.map(key => {
      const [id, variant] = key.split('.');
      if (!owned.has(id)) throw Error('Unassigned activity gallery case ' + id);
      return {id, variant};
    });
    const run = async ({page, info}) => {
      info.setTimeout(Math.max(info.timeout, 120000));
      const errors = observeErrors(page);
      await installRouteProbe(page);
      if (boot) await openGallery(page);
      await journey(page, info, helpers);
      expect(errors).toEqual([]);
    };
    if (cases.length === 1) addCase({...cases[0], run});
    else addGroup({cases, run});
  }
}

module.exports = {register};
