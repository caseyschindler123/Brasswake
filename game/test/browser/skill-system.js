const {registeredPage,registeredAction,selectRegisteredSection,closeRegisteredPage}=require('./menu-helpers');
const {collectSatchel}=require('./satchel-helper');
const {sessionPage,sessionAction,sessionField,openSettings}=require('./session-ui');
const { test, expect } = require('@playwright/test');
const {openPierFishing,prepareFishingRod,speech}=require('./first-day-helper');
const {findShoreFish,hookNativeFish,submitHookedFish}=require('./fishing-fixture');
const { waitForSavedCharacter } = require('./intro-helper');
const { observeErrors, screenshot } = require('./flow');
const {openRequiredBasic,submitCombatQuery,waitForRequiredBasic}=require('./dungeon-helper');

const action = (f, name, attrs = '') => f.locator(`[data-a=${name}]${attrs}`);
const combat = (f, id) => action(f, 'combatbegin', `[data-id="${id}"]`);
const combatPage=f=>registeredPage(f,'combat');
const combatEditor=f=>combatPage(f).getByRole('textbox',{name:'SQL query',exact:true});
const combatReport=f=>registeredPage(f,'combat.details');
const finishCombat=f=>combatReport(f).getByRole('button',{name:'Continue',exact:true});

async function beginCombat(f, id) {
  await expect(combat(f, id)).toBeEnabled({ timeout: 10000 });
  if(id.startsWith('basic.'))await openRequiredBasic(f,combat(f,id));
  else await combat(f,id).click();
  await coach(f);
  await expect(combatEditor(f)).toBeVisible();
}

async function expectPausedTechnique(f, name) {
  const ability=combatPage(f).locator('.combat-query-instructions .combat-query-ability');
  await expect(ability).toBeVisible();
  await expect(ability).toHaveText(name + ' · Circle 2 · SQL required');
  expect(await f.evaluate(() => __bw.Combat.snapshot().worldPaused)).toBe(true);
}

async function coach(f) {
  const dismiss = action(f, 'coachok');
  if (await dismiss.isVisible()) await dismiss.click();
}

async function savedMage(page) {
  // Start the long theft, collection and respawn journey on the quay. Use
  // the normal Play control and keep the generated world and live spawns.
  const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
  const account=fixtureAccount(), mage=fixtureCharacter({name:'Visual Tester',path:'mage'});
  Object.assign(account.worlds[0],{cur:0,main:0});
  account.worlds[0].slots[0]=mage;
  await page.addInitScript(save=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',save);
  },JSON.stringify(account));
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await registeredAction(sessionPage(page,'start.world'),'session.play',mage.uid).click();
  await waitForSavedCharacter(page);
  await require('./surface-fixture').waitForSurfaceControls(page.mainFrame());
  expect(await page.evaluate(()=>__bw.S.uid)).toBe(mage.uid);
  return page.mainFrame();
}

async function adventure(page,{saved=false}={}) {
  const f=saved ? await savedMage(page) : await require('./surface-fixture').openTallyport(page);
  await f.evaluate(() => {
    Sound.setMu(false);
    window.__bwFast = true;
    // Leave entities and collisions intact while keeping unrelated patrols still.
    for (const e of Scene.ents()) if (e.wander) {
      e.wander = 0;
      e.tx = null;
      e.fx = e.x;
      e.fy = e.y;
      e.alert = 0;
    }
  });
  await coach(f);
  return f;
}

async function tab(f, name) {
  if(name==='world') {
    const active=f.locator('#registered-menu [data-menu-page]:not([hidden]):not([inert])');
    await closeRegisteredPage(active);
    return;
  }
  await f.locator('#nav [data-t='+name+']').click();
  await coach(f);
  if(name==='hero')await selectRegisteredSection(registeredPage(f,'character'),'skills','character.section');
}
async function standBy(f, kind, fields = {}) {
  const destination = await f.evaluate(({ kind, fields }) => {
    const { map } = Scene.debug();
    for (const e of Scene.ents()) {
      if (e.kind !== kind || e.r !== 1 || e.hidden || !Object.entries(fields).every(([key, value]) => e[key] === value)) continue;
      if (kind === 'mon' && (e.npcHunter || e.dead || e.dying != null)) continue;
      if (kind === 'cache' && __bw.S.cache[e.cid]) continue;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const x = e.x + dx, y = e.y + dy, i = y * map.w + x;
        if (map.reg[i] !== e.r || map.solid[i] || map.occ.has(i) || map.t[i] === 4 ||
          !Scene.debug().movementClear(x,y,e.x,e.y)) continue;
        if (kind !== 'mon' && map.ents.some(other => other !== e && !other.hidden && Math.abs(other.x - x) + Math.abs(other.y - y) <= 1)) continue;
        if (kind === 'mon' && Geography.inTown(x, y)) continue;
        Scene.hop(x, y);
        if (kind === 'mon' && !__bw.Combat.selectTarget(e)) continue;
        window.__skillNearby = e;
        return { name: e.name, id: e.cid || e.hid || e.fid, at: [x, y] };
      }
    }
    throw Error('No safe approach for ' + kind + ' ' + JSON.stringify(fields));
  }, { kind, fields });
  expect(await f.evaluate(() => Scene.pos())).toEqual(destination.at);
  if (kind === 'mon') {
    await expect(f.locator('#combat-target')).toContainText(destination.name);
    return destination;
  }
  await expect(f.locator('#world-contact')).toContainText(destination.name);
  await f.locator('#world-contact').click();
  await coach(f);
  return destination;
}

// Queries come from the real seeded exercise generator. Pin only action rolls
// after the task exists and restore randomness before opening the next task.
async function withRoll(f, roll, execute) {
  await f.evaluate(roll => {
    window.__skillTestRandom = Math.random;
    Math.random = () => roll;
  }, roll);
  try { return await execute(); }
  finally {
    await f.evaluate(() => {
      Math.random = window.__skillTestRandom;
      delete window.__skillTestRandom;
    });
  }
}

async function submit(f, surface, { sql, roll = 0, result = false } = {}) {
  if (sql === undefined) sql = await f.evaluate(surface => __bw[surface].task.sql, surface);
  if (surface !== 'F') await f.locator('#enc #sql').fill(sql);
  if (surface === 'F' && !result) {
    // Snapshot the committed resources before the first frame of resumed world time.
    await f.evaluate(() => {
      window.__skillCommitted = undefined;
      const result = document.querySelector('#combat-result');
      const observer = new MutationObserver(() => {
        if (__bw.F?.st !== 'after' && !__bw.LB?.victory) return;
        window.__skillCommitted = { stamina: __bw.S.stamina, mana: __bw.S.mana };
        observer.disconnect();
      });
      observer.observe(result, { childList: true, subtree: true, attributes: true });
    });
  }
  await withRoll(f, roll, async () => {
    if(surface==='F')await submitCombatQuery(f,sql);
    else await f.locator('#enc #kb [data-fn=run]').click();
    if (surface === 'F' && result) await expect(finishCombat(f)).toBeVisible();
    else if (surface === 'F') await f.waitForFunction(() => __bw.LB?.victory || (__bw.F?.live && __bw.F.st === 'after'));
    else await expect(f.locator('#enc .q-foot [data-a=qleave]')).toBeVisible();
  });
  if (surface === 'F' && !result) {
    await f.waitForFunction(() => !!window.__skillCommitted);
    return f.evaluate(() => window.__skillCommitted);
  }
}

const wrongSQL = 'SELECT -987654321 AS unrelated_result';
const continueQuery = f => f.locator('#enc .q-foot [data-a=qleave]').click();
async function prepareBuild(f, { level, sk, attr }) {
  await f.evaluate(({ level, sk, attr }) => {
    const actor = __bw.S;
    actor.progression.xp = CharacterLevels.table[level - 1].totalXp;
    actor.sk = sk;
    if (attr) actor.attr = attr;
    Progression.normalize(actor);
    const state = CharacterLevels.view(actor);
    if (!state.ok || state.level !== level) throw Error('Invalid prepared character at level ' + level);
  }, { level, sk, attr });
}

const character=f=>registeredPage(f,'character');
const progressDetail = (f, id) => registeredAction(character(f),'character.inspect',id);
const closeDetail = f => registeredPage(f,'character.detail').getByRole('button',{name:'Back',exact:true}).click();
const allocations = f => f.evaluate(() => ({ sk: __bw.S.sk, attr: __bw.S.attr }));
const experience = f => f.evaluate(() => __bw.S.progression.xp);

async function investPoint(f, id, change) {
  await progressDetail(f, id).click();
  const before = await allocations(f);
  const detail = registeredPage(f,'character.detail');
  await registeredAction(detail,'character.command','add-point').click();
  await closeDetail(f);
  await registeredAction(character(f),'character.review').click();
  expect(await allocations(f)).toEqual(before);
  const review=registeredPage(f,'character.review');
  await expect(review).toContainText(change);
  await registeredAction(review,'character.command','confirm-points').click();
  await expect(character(f)).toBeVisible();
  const after=await allocations(f), kind=id==='dex'?'attr':'sk';
  expect(after[kind][id]).toBe(before[kind][id]+1);
}

async function exportCode(f) {
  if(!await sessionPage(f,'start.world').isVisible())await openSettings(f);
  await sessionAction(f,'saves').click();
  await sessionAction(f,'backup').click();
  await sessionAction(f,'copyPage').click();
  const code = await sessionField(f,'code').inputValue();
  await closeRegisteredPage(sessionPage(f,'settings.saves.code'));
  return JSON.parse(Buffer.from(code,'base64').toString('utf8'));
}

async function loadCode(f, account) {
  if(!await sessionPage(f,'start.world').isVisible())await openSettings(f);
  await sessionAction(f,'saves').click();
  await sessionAction(f,'import').click();
  await sessionField(f,'code').fill(Buffer.from(JSON.stringify(account),'utf8').toString('base64'));
  await sessionAction(f,'load').click();
}
test('skill system · invest points, fish for XP, and restore only a current save', async ({ page }, info) => {
  test.setTimeout(120000);
  const errors = observeErrors(page), f = await adventure(page);
  await prepareBuild(f, { level: 5, sk: { magery: 40, alchemy: 30, fishing: 19 }, attr: { str: 40, dex: 39, int: 40 } });
  await f.evaluate(() => { __bw.S.skills = { select: { v: 10, t: Date.now(), n: 7 } }; });
  await tab(f, 'hero');
  await expect(character(f).locator('[data-menu-action="character.inspect"]')).toHaveCount(23);
  expect(await f.evaluate(()=>CharacterLevels.view(__bw.S).skill)).toMatchObject({spent:89,entitlement:104,unspent:15});
  await character(f).locator('summary').filter({hasText:'Crafting & Gathering'}).click();
  await investPoint(f, 'fishing', 'Invest 1 in Fishing');
  await screenshot(page, info, 'skill-controls');
  await expect(progressDetail(f, 'fishing').locator('.menu-ui-count')).toHaveText('20');
  await selectRegisteredSection(character(f),'attributes','character.section');
  await expect(character(f).locator('[data-menu-action="character.inspect"]')).toHaveCount(3);
  await investPoint(f, 'dex', 'Invest 1 in Dexterity');
  await expect(progressDetail(f, 'dex').locator('.menu-ui-count')).toHaveText('40');
  const invested = await allocations(f), beforeXP = await experience(f);
  expect(invested.sk.fishing).toBe(20);
  expect(invested.attr.dex).toBe(40);

  await tab(f, 'world');
  await prepareFishingRod(f);
  await openPierFishing(f);
  await coach(f);
  const practice=registeredPage(f,'fishing.practice');
  const cast=registeredPage(f,'fishing.practice.query');
  const deepCast=practice.locator('button[data-menu-action="fishing.practiceCast"]:visible').nth(2);
  const repeat=cast.locator('button[data-menu-action="fishing.repeatPractice"]:visible');
  async function submitCast(sql,roll){
    await cast.getByRole('textbox',{name:'SQL query',exact:true}).fill(sql);
    await withRoll(f,roll,async()=>{
      await cast.locator('button[data-menu-action="fishing.submitPractice"]:visible').click();
      await expect(repeat).toBeVisible();
    });
  }
  await deepCast.click();
  const prior = await f.evaluate(() => structuredClone(__bw.S.skills));
  const countFish = () => f.evaluate(() => Object.values(__bw.S.fishlog).reduce((sum, count) => sum + count, 0));
  const beforeFish = await countFish();
  await submitCast(wrongSQL,.99);
  await expect(cast).toContainText('Not the answer');
  expect(await allocations(f)).toEqual(invested);
  expect(await experience(f)).toBe(beforeXP);
  expect(await countFish()).toBe(beforeFish);
  expect(await f.evaluate(() => __bw.S.skills)).toEqual(prior);

  await repeat.click();
  await deepCast.click();
  await coach(f);
  expect(await f.evaluate(() => __bw.FI.c)).toBe(2);
  await submitCast(await f.evaluate(()=>__bw.FI.task.sql),0);
  await expect(cast).toContainText('A clean cast');
  expect(await countFish()).toBe(beforeFish);
  expect(await experience(f)).toBe(beforeXP);
  const concepts = await f.evaluate(() => __bw.FI.res.used.map(id => [id, __bw.S.skills[id].n]));
  expect(concepts.length).toBeGreaterThan(0);
  for (const [id, n] of concepts) expect(n).toBe((prior[id]?.n || 0) + 1);
  await cast.getByRole('button',{name:'Leave the water',exact:true}).click();
  const id='fish-harbor-sprat';
  const target=await findShoreFish(f,{id,region:1,habitat:'salt-harbor'});
  await f.evaluate(({stance})=>Scene.hop(...stance),target);
  await f.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.debug().map.pending);
  await expect.poll(()=>f.evaluate(({x,y})=>Scene.fishingPatchAt(x,y)?.patchId,target)).toBe(target.patchId);
  const landing=await hookNativeFish(f,page,target,{id,name:'Harbor Sprat',touch:info.project.use.hasTouch});
  const castId=await f.evaluate(()=>FishingCast.get(__bw.S,__bw.A.world).id);
  await submitHookedFish(landing,await f.evaluate(()=>__bw.FI.task.sql));
  await expect.poll(()=>f.evaluate(()=>__bw.S.fishingCast.last)).toMatchObject({id:castId,status:'landed',grade:'correct'});
  expect(await countFish()).toBe(beforeFish + 1);
  const earnedXP = await experience(f);
  expect(earnedXP).toBeGreaterThan(beforeXP);
  expect(await allocations(f)).toEqual(invested);
  await screenshot(page, info, 'fishing-experience');

  const exported = await exportCode(f);
  const world = exported.worlds[exported.world], active = world.slots[world.cur];
  expect(exported).toMatchObject({ v: 10, era: 1 });
  expect(active).toMatchObject({
    v: 8, uid: expect.stringMatching(/\S/), progression: { era: 1, xp: earnedXP },
    sk: invested.sk, attr: invested.attr,
  });

  // Reopen the saved character via the title screen without resetting the disposable account.
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await expect(sessionPage(page,'start.world')).toBeVisible({ timeout: 45000 });
  await registeredAction(sessionPage(page,'start.world'),'session.play',active.uid).click();
  await waitForSavedCharacter(page);
  await tab(page, 'hero');
  await character(page).locator('summary').filter({hasText:'Crafting & Gathering'}).click();
  await expect(progressDetail(page, 'fishing').locator('.menu-ui-count')).toHaveText('20');
  await selectRegisteredSection(character(page),'attributes','character.section');
  await expect(progressDetail(page, 'dex').locator('.menu-ui-count')).toHaveText('40');
  expect(await experience(page)).toBe(earnedXP);

  const legacy = { ...structuredClone(world), v: 7, rev: exported.rev + 1, at: exported.at };
  Object.assign(legacy.slots[legacy.cur], { v: 6, name: 'Old character' });
  delete legacy.slots[legacy.cur].progression;
  await loadCode(page, legacy);
  await expect(page.locator('#toast')).toContainText('Use a valid save from the current progression version.');
  await expect(sessionPage(page,'settings.saves.import')).toBeVisible();
  expect(await page.evaluate(() => ({ uid: __bw.S.uid, name: __bw.S.name, xp: __bw.S.progression.xp })))
    .toEqual({ uid: active.uid, name: active.name, xp: earnedXP });
  const importPage=sessionPage(page,'settings.saves.import');
  await importPage.getByRole('button',{name:'Close',exact:true}).click();
  const discard=page.getByRole('alertdialog',{name:'Discard your unsaved entries?'});
  await discard.getByRole('button',{name:'Leave',exact:true}).click();
  await expect(importPage).toBeHidden();

  const current = structuredClone(exported);
  current.worlds[current.world].slots[world.cur].bank.gold = 79;
  await loadCode(page, current);
  await expect(sessionPage(page,'settings.saves.import')).toBeHidden();
  // Import closes its form before scene preparation finishes. Require playable input.
  await waitForSavedCharacter(page);
  await expect(page.locator('#toast')).toContainText('Game loaded');
  expect(await page.evaluate(()=>__bw.S.uid)).toBe(active.uid);
  const restored = await exportCode(page);
  expect(restored.worlds[restored.world].slots[world.cur]).toMatchObject({
    uid: active.uid, bank: { gold: 79 }, sk: invested.sk, attr: invested.attr, progression: { era: 1, xp: earnedXP },
  });
  expect(errors).toEqual([]);
});

test('skill system · a warrior bandages and spends stamina on a damaging technique', async ({ page }, info) => {
  const errors = observeErrors(page), f = await adventure(page);
  await prepareBuild(f, {
    level: 15, sk: { swords: 55, tactics: 34, anatomy: 25, healing: 35, parrying: 40 },
    attr: { str: 60, dex: 60, int: 25 },
  });
  await f.evaluate(() => {
    const s = __bw.S;
    s.hp = 28; s.mana = 5; s.bandages = 2;
    for (const e of Scene.ents()) {
      if (e.kind !== 'mon') continue;
      e.agg = false;
      if (e.r === 1 && e.inst.tpl === 'b101' && !e.inst.elite && !e.inst.lair) e.testBandageFight = true;
    }
    const sword = __bw.makeItem('common', 1, 'weapon', 'swords');
    const shield = __bw.makeItem('common', 1, 'shield');
    s.inv.push(sword, shield); s.eq = { weapon: sword.id, shield: shield.id };
    s.stamina = Progression.maxStamina(s);
    Techniques.teach(s, 1);
    if (!__bw.Combat.equip('swords.cross-cut', 0).ok) throw Error('Could not equip Cross Cut');
  });
  await standBy(f, 'mon', { testBandageFight: true });
  await f.evaluate(() => { const e = window.__skillNearby; e.combat.hp = e.combat.max = 1200; });
  const bandage = combat(f, 'supply');
  await expect(bandage).toContainText('Bandage');
  const assigned = await allocations(f), beforeXP = await experience(f);
  const vitals = () => f.evaluate(() => ({
    hp: __bw.S.hp, mana: __bw.S.mana, bandages: __bw.S.bandages, stamina: __bw.S.stamina,
  }));
  const bandageAmount=()=>f.evaluate(()=>Progression.bandage(__bw.S));
  const initial=await vitals(),firstBase=await bandageAmount();
  await bandage.click();
  await coach(f);
  await expect(combatEditor(f)).toBeHidden();
  await expect(f.locator('#combat-result')).toContainText('Restored '+firstBase+' health.');
  const bandaged=await vitals();
  expect(bandaged).toEqual({...initial,hp:initial.hp+firstBase,bandages:1});
  expect(await allocations(f)).toEqual(assigned);
  expect(await experience(f)).toBe(beforeXP);
  await expect(bandage).toBeDisabled();
  await screenshot(page, info, 'bandage-independent-recovery');
  await expect(bandage).toBeEnabled();
  const secondBase=await bandageAmount();
  await bandage.click();
  await expect(combatEditor(f)).toBeHidden();
  await expect(f.locator('#combat-result')).toContainText('Restored '+secondBase+' health.');
  expect(await vitals()).toEqual({...bandaged,hp:bandaged.hp+secondBase,bandages:0});
  await expect(bandage).toBeDisabled();

  const cut = 'swords.cross-cut';
  await expect(combat(f, cut)).toContainText('Cross Cut');
  await beginCombat(f, cut);
  await expectPausedTechnique(f, 'Cross Cut');
  const before = await f.evaluate(() => __bw.S.stamina);
  const committed = await submit(f, 'F', { roll: .02 });
  expect(committed.stamina).toBe(before - 7);
  const foeHP = await f.evaluate(() => __bw.F.foe.hp);
  expect(foeHP).toBeLessThan(1200);
  await expect(f.locator('#combat-result')).toContainText('Cross Cut dealt ' + (1200 - foeHP) + ' damage.');
  expect(await allocations(f)).toEqual(assigned);
  expect(await experience(f)).toBe(beforeXP);

  await withRoll(f, .02, async () => {
    const hp = await f.evaluate(() => {
      const enemy = window.__skillNearby;
      enemy.combat.windup = .15;
      window.__skillBlocked = false;
      const hit = Scene.FX.hit;
      Scene.FX.hit = (target, text, ...args) => {
        if (target === 'me' && text === 'blocked') window.__skillBlocked = true;
        return hit(target, text, ...args);
      };
      return __bw.S.hp;
    });
    await f.waitForFunction(() => window.__skillBlocked);
    expect(await f.evaluate(() => __bw.S.hp)).toBe(hp);
  });
  expect(await allocations(f)).toEqual(assigned);
  expect(await experience(f)).toBe(beforeXP);
  await screenshot(page, info, 'warrior-technique');
  expect(errors).toEqual([]);
});

test('skill system · craft and install furniture, then spend a prepared scroll to cast a ward', async ({ page }, info) => {
  test.setTimeout(120000);
  const errors = observeErrors(page), f = await adventure(page);
  await prepareBuild(f, {
    level: 37, sk: { magery: 70, eval: 30, inscription: 32, meditation: 35, carpentry: 35, resisting: 30 },
    attr: { str: 80, dex: 35, int: 80 },
  });
  const assigned = await allocations(f), beforeCraftXP = await experience(f);
  await f.evaluate(() => {
    const s = __bw.S;
    s.pages = { c1: 1 };
    s.mats[1] = 11;
    s.hp = 90; s.mana = 2; s.stamina = 5;
    s.prepared = 0; s.furniture = {};
    const [x, y] = Scene.towns()[1];
    s.homes.push({ id: 'tested-home', name: 'Workshop Cottage', r: 1, x: x + 55, y: y - 38, w: 6, h: 4,
      shape: 9, mat: 1, wall: '#8c7858', roof: '#633a2c', chest: [] });
    Scene.restoreHomes(s.homes);
  });
  await standBy(f, 'bench');
  await registeredPage(f,'services.town').getByRole('button',{name:'Open workbench',exact:true}).click();
  const workbench=registeredPage(f,'profession.workbench'), recipe=registeredPage(f,'profession.recipe');
  for (const [id, result] of [['chest', 'Storage chest crafted'], ['spellscroll', 'Prepared spell scroll crafted']]) {
    await registeredAction(workbench,'inspect',id).click();
    await registeredAction(recipe,'run',id).click();
    await submit(f, 'Q');
    await expect(f.locator('#enc')).toContainText(result);
    await continueQuery(f);
    await recipe.getByRole('button',{name:'Back',exact:true}).click();
  }
  await closeRegisteredPage(workbench);
  expect(await f.evaluate(() => [__bw.S.mats[1], __bw.S.furniture.chest, __bw.S.prepared])).toEqual([2, 1, 1]);
  const craftedXP = await experience(f);
  expect(craftedXP).toBeGreaterThan(beforeCraftXP);
  expect(await allocations(f)).toEqual(assigned);
  // Set up the non-hostile bystanders before leaving town. If a creature
  // starts pursuit outside the cottage, the real loadout lock denies Ward.
  await f.evaluate(() => {
    for (const e of Scene.ents()) if (e.kind === 'mon') e.agg = 0;
  });
  await standBy(f, 'myhome', { hid: 'tested-home' });
  const cottage=registeredPage(f,'estate.manage');
  await expect(cottage).toContainText('Workshop Cottage');
  const install=registeredAction(cottage,'install-fitting','chest');
  await install.click();
  await expect(install).toHaveCount(0);
  expect(await f.evaluate(() => [__bw.S.homes.find(h => h.id === 'tested-home').xch, __bw.S.furniture.chest])).toEqual([1, 0]);
  await screenshot(page, info, 'furnished-home');
  await closeRegisteredPage(cottage);

  await f.evaluate(() => {
    const s = __bw.S;
    for (const e of Scene.ents()) {
      if (e.kind !== 'mon') continue;
      e.agg = 0;
      if (e.r === 1 && e.inst.tpl === 'b104' && !e.inst.elite && !e.inst.lair) e.testWardCaster = true;
    }
    Techniques.teach(s, 3);
    const equipped = __bw.Combat.equip('magery.ward', 0);
    if (!equipped.ok) throw Error('Could not equip Ward: ' + equipped.reason);
  });
  await standBy(f, 'mon', { testWardCaster: true });
  await f.evaluate(() => {
    const e = window.__skillNearby;
    e.combat.hp = e.combat.max = 1200;
    Scene.combatEngage(e);
    e.combat.cooldown = 30;
  });
  await beginCombat(f, 'recover');
  const before = await f.evaluate(() => {
    __bw.S.stamina = 5;
    return { mana: __bw.S.mana, stamina: __bw.S.stamina, meditation:__bw.S.sk.meditation };
  });
  const recovered = await submit(f, 'F', { roll: .02 });
  expect(recovered.mana).toBe(before.mana + Math.round(8 + before.meditation * .2 + 80 * .08));
  expect(recovered.stamina).toBe(before.stamina + 12);
  await expect(f.locator('#combat-result')).toContainText('Recovered ' + (recovered.mana - before.mana) + ' mana and 12 stamina.');
  expect(await allocations(f)).toEqual(assigned);
  expect(await experience(f)).toBe(craftedXP);

  // Use the real low-mana fallback for the scroll earned at the bench.
  const costs = await f.evaluate(() => {
    const staff=__bw.makeItem('common',1,'weapon','magery');
    __bw.S.inv.push(staff);__bw.S.eq.weapon=staff.id;
    const spark = __bw.Combat.descriptor('basic.magery').mana;
    const ward = __bw.Combat.descriptor('magery.ward').mana;
    __bw.S.mana = spark + 1;
    return { spark, ward, mana: __bw.S.mana };
  });
  expect(costs.mana).toBeLessThan(costs.ward);
  await beginCombat(f, 'magery.ward');
  await expectPausedTechnique(f, 'Ward');
  await screenshot(page, info, 'ward-prompt');
  await submit(f, 'F', { roll: .02 });
  await expect(f.locator('#combat-result')).toContainText('Protection holds for five seconds of active combat.');
  expect(await f.evaluate(() => ({ prepared: __bw.S.prepared, mana: __bw.S.mana }))).toEqual({ prepared: 0, mana: costs.mana });
  await screenshot(page, info, 'prepared-ward');

  // Time two ordinary caster strikes against the same player and input roll.
  async function casterHit() {
    return withRoll(f, .02, async () => {
      const initial = await f.evaluate(() => {
        const e = window.__skillNearby;
        Scene.combatEngage(e);
        e.combat.round = 0;
        e.combat.windup = .12;
        return __bw.S.hp;
      });
      await f.waitForFunction(hp => __bw.S.hp < hp, initial);
      return initial - await f.evaluate(() => __bw.S.hp);
    });
  }
  const protectedDamage = await casterHit();
  await f.evaluate(() => {
    window.__skillNearby.combat.cooldown = 30;
    window.__skillWardExpires = Scene.tacticalTime() + 5000;
  });
  await f.waitForFunction(() => Scene.tacticalTime() >= window.__skillWardExpires);
  expect(protectedDamage).toBeLessThan(await casterHit());
  expect(await allocations(f)).toEqual(assigned);
  expect(await experience(f)).toBe(craftedXP);

  await beginCombat(f, 'basic.magery');
  const cast = await submit(f, 'F', { roll: .02 });
  // Check the committed cost before a live caster can siphon mana again.
  expect(cast.mana).toBe(costs.mana - costs.spark);
  expect(await f.evaluate(() => __bw.F.foe.hp)).toBeLessThan(1200);
  expect(await allocations(f)).toEqual(assigned);
  expect(await experience(f)).toBe(craftedXP);
  expect(errors).toEqual([]);
});

test('skill system · optional locks disarm or force through queries and can be retried after failure', async ({ page }, info) => {
  test.setTimeout(90000);
  const errors = observeErrors(page), f = await adventure(page);
  await prepareBuild(f, { level: 8, sk: { magery: 40, alchemy: 30, lockpicking: 30, tactics: 30 } });
  const beforeXP = await experience(f), assigned = await allocations(f);
  const pair = await f.evaluate(() => Scene.ents().filter(e => e.kind === 'cache' && e.r === 1).map(e => e.cid));
  expect(pair.length).toBeGreaterThanOrEqual(2);
  const first = await standBy(f, 'cache');
  const lock=registeredPage(f,'loot.lock');
  const chest=registeredPage(f,'loot.cache');
  await expect(lock.getByRole('heading',{name:'A locked container',exact:true})).toBeVisible();
  await lock.getByRole('button',{name:/^Pick and disarm/}).click();
  const workspace = f.locator('#enc.battle-workspace');
  await expect(workspace.locator('#sql')).toBeVisible();
  await expect(workspace.getByRole('button',{name:'Tables',exact:true})).toBeVisible();
  const [appBox,workspaceBox,editorBox]=await Promise.all([
    f.locator('#app').boundingBox(),workspace.boundingBox(),workspace.locator('#sql').boundingBox(),
  ]);
  expect(workspaceBox.height).toBeGreaterThan(appBox.height * .9);
  expect(editorBox.height).toBeGreaterThan(appBox.height * .18);
  await screenshot(page,info,'lockpicking-workspace');
  const before = await f.evaluate(() => __bw.S.hp);
  await submit(f, 'Q', { sql: wrongSQL, roll: .99 });
  await expect(f.locator('#enc')).toContainText('The lock holds');
  expect(await f.evaluate(id => ({ hp: __bw.S.hp, skill: __bw.S.sk.lockpicking, looted: !!__bw.S.cache[id] }), first.id))
    .toEqual({ hp: before - 2, skill: 30, looted: false });
  expect(await experience(f)).toBe(beforeXP);
  await continueQuery(f);
  await standBy(f, 'cache', { cid: first.id });
  await lock.getByRole('button',{name:/^Pick and disarm/}).click();
  await submit(f, 'Q');
  await expect(f.locator('#enc')).toContainText('trap is disarmed');
  await screenshot(page, info, 'lockpicking-result');
  await continueQuery(f);
  await expect(chest.getByRole('heading',{name:'An old chest',exact:true})).toBeVisible();
  expect(await f.evaluate(id => !!__bw.S.cache[id], first.id)).toBe(true);
  const disarmedXP = await experience(f);
  expect(disarmedXP).toBeGreaterThan(beforeXP);
  expect(await allocations(f)).toEqual(assigned);
  await closeRegisteredPage(chest);

  const {id:second}=await standBy(f,'cache');
  expect(second).not.toBe(first.id);
  await lock.getByRole('button',{name:/^Force ·/}).click();
  await submit(f, 'Q');
  await expect(f.locator('#enc')).toContainText('The lock gives way');
  await continueQuery(f);
  await expect(chest.getByRole('heading',{name:'An old chest',exact:true})).toBeVisible();
  expect(await f.evaluate(id => !!__bw.S.cache[id], second)).toBe(true);
  expect(await experience(f)).toBeGreaterThan(disarmedXP);
  expect(await allocations(f)).toEqual(assigned);
  expect(errors).toEqual([]);
});

test('skill system · SQL concealment spends steps on a real approach and running reveals the player', async ({ page }, info) => {
  const errors = observeErrors(page), f = await adventure(page);
  await prepareBuild(f, { level: 10, sk: { magery: 40, alchemy: 30, hiding: 45, stealth: 25 } });
  const assigned = await allocations(f), beforeXP = await experience(f);
  const route = await f.evaluate(() => {
    const { map } = Scene.debug();
    if (!__bw.Combat.equip('hide', 0).ok) throw Error('Could not assign Hide');
    const dirs = [[1, 0, 's'], [-1, 0, 'l'], [0, 1, 'f'], [0, -1, 'b']];
    for (const target of map.ents) {
      if (target.kind !== 'mon' || target.r !== 1 || target.inst.tpl !== 'b102') continue;
      for (const [dx, dy, dir] of dirs) {
        const cells = [3, 2, 1].map(n => [target.x - n * dx, target.y - n * dy]);
        if (!cells.every(([x, y]) => {
          const i = y * map.w + x;
          return map.reg[i] === 1 && !map.solid[i] && !map.occ.has(i) && map.t[i] !== 4;
        })) continue;
        // Keep the gull facing away, with its normal detection still active.
        Object.assign(target, { wander: 1, dir, t: 120, calm: 120, agg: 0, chase: 0, alert: 0 });
        Scene.hop(...cells[0]);
        // The training step must end two world tiles from the gull. Project
        // that cardinal route into the keyboard and joystick's screen axes.
        const screen = Scene.projectHeading(dx, dy);
        const [x, y] = screen, cutoff = Math.sin(Math.PI / 8);
        const keys = [
          Math.abs(x) > cutoff && (x > 0 ? 'ArrowRight' : 'ArrowLeft'),
          Math.abs(y) > cutoff && (y > 0 ? 'ArrowDown' : 'ArrowUp'),
        ].filter(Boolean);
        return { cells, screen, keys };
      }
    }
    throw Error('No clear approach to a Tallyport gull');
  });
  const hide = combat(f, 'hide');
  await expect(hide.locator('.action-label')).toHaveText('Hide');
  await hide.click();
  await submit(f, 'Q');
  await expect(f.locator('#enc')).toContainText('You are concealed');
  await continueQuery(f);
  await expect(hide.locator('.action-label')).toHaveText('Reveal');
  await expect(hide.locator('.action-meta')).toHaveText('6 steps');
  expect(await f.evaluate(() => __bw.CONCEAL.steps)).toBe(6);
  await f.waitForTimeout(650);
  expect(await f.evaluate(() => [Scene.pos(), __bw.S.sk.stealth])).toEqual([route.cells[0], 25]);

  await f.locator('body').evaluate(body => { body.tabIndex = -1; body.focus({ preventScroll: true }); });
  await withRoll(f, 0, async () => {
    try {
      for (const key of route.keys) await page.keyboard.down(key);
      await f.waitForFunction(() => __bw.CONCEAL.steps===5);
    } finally {
      for (const key of [...route.keys].reverse()) await page.keyboard.up(key);
    }
    await expect.poll(() => f.evaluate(() => Scene.pos())).toEqual(route.cells[1]);
  });
  await expect(hide.locator('.action-label')).toHaveText('Reveal');
  await expect(hide.locator('.action-meta')).toHaveText('5 steps');
  expect(await f.evaluate(() => __bw.CONCEAL.steps)).toBe(5);
  expect(await allocations(f)).toEqual(assigned);
  await f.waitForTimeout(650);
  expect(await f.evaluate(() => __bw.CONCEAL.steps)).toBe(5);
  await screenshot(page, info, 'stealth-step-budget');

  const stick = f.getByRole('group', { name: 'Movement joystick' });
  const box = await stick.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
  const radius = Math.min(box.width, box.height) * .42;
  await stick.evaluate((node, destination) => {
    // Release on the frame that reaches the cell. A round trip to the test
    // runner can keep a real pointer held long enough to cross a second cell.
    node.addEventListener('pointerdown', ({ pointerId }) => {
      function releaseAtCell() {
        if (!node.hasPointerCapture(pointerId)) return;
        if (Scene.pos().every((n, i) => n === destination[i])) {
          node.dataset.testArrivalMode = node.dataset.mode;
          node.dispatchEvent(new PointerEvent('pointerup', { pointerId }));
          return;
        }
        requestAnimationFrame(releaseAtCell);
      }
      requestAnimationFrame(releaseAtCell);
    }, { once: true });
  }, route.cells[2]);
  await page.mouse.move(x, y);
  await page.mouse.down();
  try {
    await page.mouse.move(x + route.screen[0] * radius, y + route.screen[1] * radius);
    await expect(stick).toHaveAttribute('data-test-arrival-mode', 'run');
    await expect(stick).toHaveAttribute('data-mode', 'rest');
    await expect(hide.locator('.action-label')).toHaveText('Hide');
  } finally { await page.mouse.up(); }
  expect(await f.evaluate(() => Scene.pos())).toEqual(route.cells[2]);
  expect(await allocations(f)).toEqual(assigned);
  expect(await experience(f)).toBe(beforeXP);
  expect(errors).toEqual([]);
});

test('skill system · an unaffordable spell grants no query credit or free training', async ({ page }) => {
  const errors = observeErrors(page), f = await adventure(page);
  await f.evaluate(() => {
    const s = __bw.S;
    s.mana = 3; s.prepared = 0; s.sk.magery = 32;
    const staff=__bw.makeItem('common',1,'weapon','magery');
    s.inv.push(staff);s.eq.weapon=staff.id;
    for (const e of Scene.ents()) if (e.kind === 'mon') e.agg = 0;
  });
  await standBy(f, 'mon');
  await beginCombat(f, 'basic.magery');
  const credit = () => f.evaluate(() => ({
    stats: __bw.S.stats, streak: __bw.S.streak, best: __bw.S.best,
    skills: __bw.S.skills, sk: __bw.S.sk, attr: __bw.S.attr, xp: __bw.S.progression.xp, round: __bw.F.round, hp: __bw.F.foe.hp,
  }));
  const before = await credit();
  const sql = await f.evaluate(() => { __bw.S.mana = 0; return __bw.F.task.sql; });
  await submitCombatQuery(f,sql);
  await expect(f.locator('#toast')).toContainText('Not enough mana for that action.');
  expect(await credit()).toEqual(before);
  await closeRegisteredPage(combatPage(f));
  await expect(combat(f, 'basic.magery')).toBeDisabled();
  await expect(combat(f, 'basic.magery')).toHaveAccessibleName(/Not enough mana/);
  await expect(combat(f, 'recover')).toBeEnabled();
  expect(errors).toEqual([]);
});

test('skill system · movement pauses during boss SQL and resumes with live pursuit', async ({ page }, info) => {
  test.setTimeout(120000);
  const errors = observeErrors(page), f = await adventure(page);
  await prepareBuild(f, { level: 30, sk: { magery: 40, alchemy: 30, swords: 80 } });
  await f.evaluate(() => {
    const s = __bw.S;
    s.hp = __bw.maxHp();
    const sword = __bw.makeItem('common', 1, 'weapon', 'swords');
    s.inv.push(sword);
    s.eq.weapon = sword.id;
  });
  await require('./legacy-examiner').legacyExaminer(f);
  await standBy(f, 'boss');
  await speech(f, '#say [data-a=sponsoraccept]');
  expect(await f.evaluate(() => SliceTrials.sponsored(__bw.S))).toBe(true);
  await f.getByRole('button',{name:'See the examination',exact:true}).click();
  await f.locator('[data-menu-page="town.rivals"]:visible').getByRole('button',{name:/^Stand (the examination|again)/}).click();
  await beginCombat(f, 'basic.swords');
  const initial = await f.evaluate(() => {
    const { map, P } = Scene.debug(), enemy = __bw.F.ent;
    const directions = [['ArrowRight', 1, 0], ['ArrowLeft', -1, 0], ['ArrowDown', 0, 1], ['ArrowUp', 0, -1]];
    const away = directions.find(([, dx, dy]) => {
      const x = P.x + dx, y = P.y + dy, i = y * map.w + x;
      return !map.solid[i] && !map.occ.has(i) && Math.hypot(x - enemy.x, y - enemy.y) > 1;
    });
    if (!away) throw Error('Boss approach has no adjacent retreat tile');
    return { hp: __bw.S.hp, swords: __bw.S.sk.swords, feet: [P.fx, P.fy], key: away[0], enemy: enemy.id };
  });
  await f.locator('body').evaluate(body => { body.tabIndex = -1; body.focus({ preventScroll: true }); });
  await page.keyboard.down(initial.key);
  try {
    await f.waitForTimeout(300);
    expect(await f.evaluate(() => {
      const { P } = Scene.debug();
      return { hp: __bw.S.hp, feet: [P.fx, P.fy], paused: __bw.Combat.snapshot().worldPaused };
    })).toEqual({ hp: initial.hp, feet: initial.feet, paused: true });
  } finally { await page.keyboard.up(initial.key); }
  await screenshot(page, info, 'boss-movement-paused-during-sql');
  await submit(f, 'F', { roll: .02 });
  await expect(combatPage(f)).toBeHidden();
  expect(await f.evaluate(() => ({ round: __bw.F.round, paused: Boolean(__bw.Combat.snapshot().worldPaused) })))
    .toEqual({ round: 1, paused: false });
  expect(await f.evaluate(() => ({swords:__bw.S.sk.swords, used:__bw.S.combatLives['examiner:1'].used})))
    .toEqual({swords:initial.swords, used:expect.any(Number)});
  expect(await f.evaluate(() => __bw.S.combatLives['examiner:1'].used)).toBeGreaterThan(0);
  await withRoll(f, .02, async () => f.waitForFunction(hp => __bw.S.hp < hp, initial.hp));

  await page.keyboard.down(initial.key);
  try {
    await f.waitForFunction(feet => {
      const { P } = Scene.debug();
      return Math.hypot(P.fx - feet[0], P.fy - feet[1]) > .5;
    }, initial.feet);
  } finally { await page.keyboard.up(initial.key); }
  await standBy(f, 'mon');
  expect(await f.evaluate(() => {
    const e = window.__skillNearby;
    return { target: __bw.Combat.snapshot().target.id, queries: e.combat.queries };
  })).toEqual({ target: await f.evaluate(() => window.__skillNearby.id), queries: 0 });
  expect(await f.evaluate(() => __bw.Combat.snapshot().target.id)).not.toBe(initial.enemy);
  expect(errors).toEqual([]);
});

async function theftTarget(f, elite) {
  await prepareBuild(f, {
    level: 50, sk: { magery: 40, alchemy: 30, stealing: 40, hiding: 40, swords: 100, fencing: 100 },
  });
  await f.evaluate(elite=>{
    for(const target of Scene.ents()) if(target.kind==='mon') target.agg=false;
    for(const target of Scene.ents().filter(e=>e.kind==='mon'&&e.r===1&&!e.inst.lair&&e.inst.tpl[0]==='b'&&CreatureLoot.carries(e))) {
      target.testTheftCandidate=true;
      target.inst.elite=elite;
      target.combat=undefined;
      target.combatConfig=undefined;
    }
    __bw.S.pages={h1:1};
    const sword=__bw.makeItem('rare',1,'weapon','swords');
    __bw.S.inv.push(sword);__bw.S.eq.weapon=sword.id;
  },elite);
  await standBy(f,'mon',{testTheftCandidate:true});
  await f.evaluate(()=>{
    window.__theftTarget=window.__skillNearby;
    window.__theftTarget.testTheftTarget=true;
    window.__theftTarget.unseen=true;
  });
}

const theftPayout = f => f.evaluate(()=>({
  gold:__bw.S.gold,mats:__bw.S.mats[1]||0,sigils:__bw.S.mats.sigil||0,
  items:__bw.S.inv.length,steals:__bw.S.stats.steals,kills:__bw.S.stats.kills,
}));

for(const prize of [false,true]) {
  test(`skill system · a successful ${prize?'prize':'purse'} lift exhausts a living elite's theft rewards`,async({page},info)=>{
    const errors=observeErrors(page),f=await adventure(page,{saved:!prize});
    await theftTarget(f,true);
    const before=await theftPayout(f);
    await beginCombat(f,'steal');
    if(prize)await combatPage(f).getByRole('button',{name:/−15 effective skill/}).click();
    await submit(f,'F',{result:true,roll:.01});
    await expect(combatReport(f)).toContainText('Clean lift');
    await finishCombat(f).click();
    await expect(combatReport(f)).toBeHidden();
    await coach(f);
    await f.waitForFunction(()=>!__bw.Combat.snapshot().worldPaused);
    const lifted=await theftPayout(f);
    expect(lifted.gold-before.gold).toBe(prize?16:32);
    expect(lifted.mats-before.mats).toBe(6);
    expect(lifted.sigils-before.sigils).toBe(1);
    expect(lifted.items-before.items).toBe(prize?1:0);
    expect(lifted.steals-before.steals).toBe(1);

    // Re-enter the surface with the same live entity and a fresh unseen approach.
    const at=await f.evaluate(()=>Scene.pos());
    await f.evaluate(at=>Scene.load(at,1),at);
    await standBy(f,'mon',{testTheftTarget:true});
    await expect(combat(f,'steal')).toHaveAttribute('aria-disabled','true');
    await expect(combat(f,'steal')).toContainText('Pockets are empty.');
    await expect(f.locator('#combat-target')).toBeVisible();
    if(!prize)await screenshot(page,info,'lifted-purse');
    expect(await f.evaluate(()=>{
      const e=window.__theftTarget;
      const rejected=!__bw.Combat.begin('steal');
      return {same:__bw.Combat.snapshot().target.id===e.id,living:!e.dead,pocketsEmpty:e.pocketsEmpty,rejected};
    })).toEqual({same:true,living:true,pocketsEmpty:true,rejected:true});
    expect(await theftPayout(f)).toEqual(lifted);

    if(!prize) {
      const loot=registeredPage(f,'loot');
      const automaticRoll=await f.evaluateHandle(()=>{
        const host=__bw.HOST,{combatTick}=host;
        // Use the submit fixture's roll if a repeated player strike lands the kill.
        host.combatTick=(...args)=>{
          const random=Math.random;Math.random=()=>0;
          try{return combatTick(...args);}
          finally{Math.random=random;}
        };
        return ()=>{host.combatTick=combatTick;};
      });
      try{
        for (let turns = 0; turns < 6 && !await loot.isVisible(); turns++) {
          if(turns===0)await beginCombat(f,'basic.swords');
          else if(!await waitForRequiredBasic(f,combat(f,'basic.swords'),{allowVictory:true}))break;
          await submit(f,'F');
        }
      }finally{
        await automaticRoll.evaluate(restore=>restore());
        await automaticRoll.dispose();
      }
      await expect(loot).toBeVisible();
      const corpse=await f.evaluate(()=>{
        const target=window.__theftTarget;
        return {dead:target.dead,gold:target.loot.gold,mats:target.loot.mats[1],sigils:target.loot.sigils,items:target.loot.items.length};
      });
      expect(corpse).toEqual({dead:1,gold:expect.closeTo(19.2,8),mats:3,sigils:1,items:1});
      await expect(loot).toContainText('Brass Sigil');
      await coach(f);
      await collectSatchel(loot);
      const killed=await theftPayout(f);
      expect(killed.kills-lifted.kills).toBe(1);
      expect(killed.sigils-lifted.sigils).toBe(1);

      // Expire the real timer. Force one unavailable placement, then reopen
      // exactly the same ground; the live queue must retain and retry its slot.
      await f.evaluate(()=>{
        const { map } = Scene.debug(), target=window.__theftTarget, terr=target.terr;
        const [townX, townY] = Scene.towns()[1], minimum = (terr.rad || 7) * Math.SQRT2 + 5;
        const tiles = Array.from({ length: 21 * 21 }, (_, i) => [townX + i % 21 - 10, townY + Math.floor(i / 21) - 10]);
        const safe = tiles.find(([x, y]) => {
          const i = y * map.w + x;
          return Geography.inTown(x, y) && Math.hypot(x - terr.x, y - terr.y) >= minimum &&
            !map.solid[i] && !map.occ.has(i) && map.t[i] !== 4;
        });
        if (!safe) throw Error('No clear town tile beyond the respawn radius');
        Scene.hop(...safe);
        window.__beforeRespawn = new Set(map.ents);
        window.__respawnBlocked = [];
        const radius = Math.ceil(terr.rad || 7);
        for (let y=terr.y-radius;y<=terr.y+radius;y++) for (let x=terr.x-radius;x<=terr.x+radius;x++) {
          if (x<0 || y<0 || x>=map.w || y>=map.h) continue;
          const i=y*map.w+x; __respawnBlocked.push([i,map.keep[i]]); map.keep[i]=1;
        }
        const request=map.respawn.find(entry=>entry.terr===terr&&entry.slot===target.slot);
        const arrival=__bw.S.combatLives[target.lifeKey].respawnAt;
        window.__respawnClock=Date.now;
        const offset=arrival-Date.now()+1;
        Date.now=()=>window.__respawnClock()+offset;
        request.t=0;
      });
      try {
        await f.waitForFunction(()=>Scene.debug().map.respawn.some(entry=>entry.terr===window.__theftTarget.terr&&entry.t>0));
        expect(await f.evaluate(()=>Scene.ents().some(e=>e.kind==='mon'&&e.terr===window.__theftTarget.terr&&!window.__beforeRespawn.has(e)))).toBe(false);
      } finally {
        await f.evaluate(()=>{
          const {map}=Scene.debug();
          for(const [i,value] of __respawnBlocked)map.keep[i]=value;
          Date.now=window.__respawnClock;
          delete window.__respawnClock;
          delete window.__respawnBlocked;
        });
      }
      await f.waitForFunction(()=>Scene.ents().some(e=>e.kind==='mon'&&e.terr===window.__theftTarget.terr&&!window.__beforeRespawn.has(e)));
      await f.evaluate(()=>{
        const newcomer=Scene.find(e=>e.kind==='mon'&&e.terr===window.__theftTarget.terr&&!window.__beforeRespawn.has(e));
        newcomer.testTheftNewcomer=true;newcomer.agg=0;newcomer.unseen=true;
      });
      await standBy(f,'mon',{testTheftNewcomer:true});
      await beginCombat(f,'steal');
      await submit(f,'F',{result:true});
      await expect(combatReport(f)).toContainText('Clean lift');
      expect((await theftPayout(f)).steals-killed.steals).toBe(1);
    }
    expect(errors).toEqual([]);
  });
}

test('skill system · a failed ordinary theft starts live pursuit after closing the result', async ({ page }) => {
  const errors = observeErrors(page), f = await adventure(page);
  await theftTarget(f, false);
  const before = await theftPayout(f);
  await beginCombat(f, 'steal');
  await submit(f, 'F', { result: true, sql: wrongSQL, roll: .99 });
  await expect(combatReport(f)).toContainText('It comes after you.');
  expect(await theftPayout(f)).toEqual({ ...before, gold: before.gold - 5 });
  const hp = await f.evaluate(() => __bw.S.hp);
  await finishCombat(f).click();
  await expect(combatReport(f)).toBeHidden();
  await coach(f);
  await f.waitForFunction(()=>!__bw.Combat.snapshot().worldPaused);
  expect(await f.evaluate(() => {
    const e = window.__theftTarget, combat = __bw.Combat.snapshot();
    return { pursuit: e.combat.phase, hp: __bw.S.hp, paused: combat.worldPaused, active: combat.active, target: combat.target.id === e.id };
  })).toEqual({ pursuit: 'chase', hp, paused: false, active: true, target: true });
  await expect(combatPage(f)).toBeHidden();
  await withRoll(f, .02, async () => f.waitForFunction(before => __bw.S.hp < before, hp));
  expect(errors).toEqual([]);
});

test('skill system · an old cloud account cannot replace a live era-1 fight', async ({ page }) => {
  await page.addInitScript(() => {
    const snapshots = new Map();
    window.cloudSkillReads = [];
    window.cloudSkillCheckpoint = () => snapshots.get('data/users/skill-cloud-fixture/acct-progression-v1');
    const db = {
      doc: path => ({
        get: async () => {
          window.cloudSkillReads.push(path);
          const data = path.endsWith('/acct') && window.__skillRemote
            ? { json: JSON.stringify(window.__skillRemote) }
            : snapshots.get(path);
          return { exists: !!data, data: () => data };
        },
        set: async data => { snapshots.set(path, data); },
      }),
    };
    window.claude = { use: async kind => kind === 'db' ? db : { id: async () => 'skill-cloud-fixture' } };
  });
  const errors = observeErrors(page), f = await adventure(page);
  const active = await f.evaluate(() => {
    __bw.S.pages = { a1: 1 };
    const sword = __bw.makeItem('common', 1, 'weapon', 'swords');
    __bw.S.inv.push(sword);
    __bw.S.eq.weapon = sword.id;
    __bw.save();
    const stored = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const world = stored.worlds[stored.world];
    window.__skillRemote = { ...world, v: 7, rev: stored.rev + 10000, at: stored.at };
    window.__skillRemote.slots[world.cur].bank.gold = 321;
    return { uid: __bw.S.uid, gold: __bw.S.bank.gold };
  });
  await standBy(f, 'mon');
  await beginCombat(f, 'basic.swords');
  const sql = await f.evaluate(() => __bw.F.task.sql);
  await combatEditor(f).fill(sql);

  const revision = await f.evaluate(() => {
    __bw.save();
    return __bw.A.rev;
  });
  const cloudSlot = () => f.evaluate(rev => {
    const checkpoint = window.cloudSkillCheckpoint();
    if (!checkpoint) return null;
    const account = JSON.parse(checkpoint.json);
    if (account.rev < rev) return null;
    const world = account.worlds[account.world];
    const slot = world.slots[world.cur];
    return { v: account.v, uid: slot.uid, gold: slot.bank.gold };
  }, revision);
  await expect.poll(cloudSlot).toEqual({ v: 10, ...active });
  await expect(combatPage(f)).toBeVisible();
  await expect(combatEditor(f)).toHaveValue(sql);
  expect(await f.evaluate(() => ({
    v: __bw.A.v, uid: __bw.S.uid, gold: __bw.S.bank.gold,
    legacyRead: window.cloudSkillReads.some(path => path.endsWith('/acct')),
  }))).toEqual({ v: 10, ...active, legacyRead: false });
  expect(errors).toEqual([]);
});
