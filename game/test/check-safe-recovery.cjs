'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
require('./browser-path');
const { chromium, expect } = require('@playwright/test');
const { open } = require('./browser/dev-helper');

const recover = page => page.locator('#combat-bar [data-a=combatbegin][data-id=recover]');
const wrongQuery = 'SELECT -987654321 AS unrelated_result';

async function use(control, touch) {
  if (touch) await control.tap();
  else await control.click();
}

async function capture(page, output, name) {
  await page.screenshot({ path: path.join(output, name + '.png') });
}

async function submit(page, surface, touch, { mana = 2, stamina = 5, wrong = false } = {}) {
  const panel = page.locator(surface === 'F' ? '#fight' : '#enc');
  const input = panel.locator('#sql');
  await expect(input).toBeVisible();
  const sql = await page.evaluate(({ surface, mana, stamina }) => {
    // Place the deficit while the real prompt has paused passive stamina recovery.
    Object.assign(__bw.S, { mana, stamina });
    return __bw[surface].task.sql;
  }, { surface, mana, stamina });
  await input.fill(wrong ? wrongQuery : sql);
  await page.evaluate(() => {
    const read = () => {
      const s = __bw.S;
      return { hp: s.hp, mana: s.mana, stamina: s.stamina, meditation: s.sk.meditation,
        base: Math.round(8 + s.sk.meditation * .2 + s.attr.int * .08),
        maxMana: Progression.maxMana(s), maxStamina: Progression.maxStamina(s) };
    };
    const run = __bw.ACT.run;
    // Observe the committed resources before the first resumed world frame.
    __bw.ACT.run = function (...args) {
      const before = read();
      try {
        return run.apply(this, args);
      } finally {
        window.recoveryCommit = { before, after: read(), grade: __bw.F?.res?.grade };
        __bw.ACT.run = run;
      }
    };
  });
  await use(panel.locator('#kb [data-fn=run]'), touch);
  return page.evaluate(() => window.recoveryCommit);
}

function verifyRecovery({ before, after }, mana, stamina) {
  assert.deepEqual(
    { hp: after.hp - before.hp, mana: after.mana - before.mana, stamina: after.stamina - before.stamina },
    { hp: 0, mana, stamina }
  );
  assert.equal(after.meditation > before.meditation, mana > 0 || stamina > 0);
}

async function checkRegion(page, region, touch, output, label) {
  await open(page);
  await page.evaluate(region => {
    Dev.teleport({ region });
    Dev.attributes({ int: 75, dex: 40 });
    Dev.skills({ meditation: 20 });
    const s = __bw.S;
    const mana = Progression.maxMana(s);
    const stamina = Progression.maxStamina(s);
    Dev.resources({ hp: 11, mana, stamina });
  }, region);

  await expect(recover(page)).toBeVisible();
  await expect(recover(page)).toHaveAttribute('aria-disabled', 'true');
  await page.evaluate(() => Dev.resources({ mana: 2, stamina: 5 }));
  await expect(recover(page)).toHaveAttribute('aria-disabled', 'false');
  await use(recover(page), touch);
  assert.equal(await page.evaluate(() => __bw.F?.ent), null);
  await expect(page.locator('#f-odds')).toContainText('Double mana in safety');
  await capture(page, output, label + '-' + region + '-prompt');
  const safe = await submit(page, 'F', touch);
  assert.equal(safe.grade, 'correct');
  verifyRecovery(safe, safe.before.base * 2, 12);
  await expect(page.locator('#combat-result')).toContainText('Recovered ' + safe.before.base * 2 + ' mana and 12 stamina.');
  await capture(page, output, label + '-' + region + '-safe');

  await use(page.locator('#nav [data-a=tab][data-t=hero]'), touch);
  // This legacy route has no visible entry point. Exercise its real SQL controls.
  const beginLegacy = () => page.evaluate(() => __bw.ACT.outrecover());
  const continueLegacy = () => use(page.locator('#enc .q-foot [data-a=qleave]'), touch);
  await beginLegacy();
  await expect(page.locator('#enc')).toContainText('Recovering between fights restores twice the usual mana.');
  const wrong = await submit(page, 'Q', touch, { wrong: true });
  verifyRecovery(wrong, 0, 0);
  await expect(page.locator('#enc')).toContainText('The query gives no useful result.');
  await continueLegacy();
  await beginLegacy();
  const legacy = await submit(page, 'Q', touch);
  verifyRecovery(legacy, legacy.after.base * 2, 12);
  await continueLegacy();
  await beginLegacy();
  const deficits = await page.evaluate(() => ({
    mana: Progression.maxMana(__bw.S) - 3, stamina: Progression.maxStamina(__bw.S) - 2
  }));
  const capped = await submit(page, 'Q', touch, deficits);
  const cappedMana = capped.after.maxMana - capped.before.mana;
  const cappedStamina = capped.after.maxStamina - capped.before.stamina;
  verifyRecovery(capped, cappedMana, cappedStamina);
  await expect(page.locator('#enc')).toContainText(`Recovered ${cappedMana} mana and ${cappedStamina} stamina.`);
  await capture(page, output, label + '-' + region + '-capped');
  await continueLegacy();

  await use(page.locator('#view .view-close [data-a=tab][data-t=world]'), touch);
  const enemy = await page.evaluate(region => {
    const { map } = Scene.debug();
    const town = Scene.towns()[region];
    let field;
    for (let radius = 6; radius < 50 && !field; radius++) {
      for (let dx = -radius; dx <= radius && !field; dx++) {
        for (const dy of [-radius, radius]) {
          const x = town[0] + dx, y = town[1] + dy;
          const i = y * map.w + x;
          if (map.reg[i] !== region || Geography.inTown(x,y,2) || map.solid[i] || map.occ.has(i)) continue;
          if (Scene.safePosition([x,y], region).every((v,j) => v === [x,y][j])) { field = { region, x, y }; break; }
        }
      }
    }
    if (!field) throw Error('No safe fixture position outside town');
    Dev.teleport(field);
    for (const e of Scene.ents()) if (e.kind === 'mon') e.agg = 0;
    Dev.resources({ mana: 2, stamina: 5 });
    const [id] = Dev.spawn({ monster: 'b102' });
    const e = Scene.find(e => e.id === id);
    if (!Scene.combatEngage(e)) throw Error('Could not engage the ordinary enemy');
    e.combat.cooldown = 30;
    return id;
  }, region);
  await page.waitForFunction(id => __bw.Combat.descriptor('recover').targetId === id, enemy);
  await expect(recover(page)).toHaveAttribute('aria-disabled', 'false');
  await use(recover(page), touch);
  assert.equal(await page.evaluate(() => __bw.F?.ent?.id), enemy);
  await expect(page.locator('#f-odds')).not.toContainText('Double mana in safety');
  const engaged = await submit(page, 'F', touch);
  assert.equal(engaged.grade, 'correct');
  verifyRecovery(engaged, engaged.before.base, 12);
  await expect(page.locator('#combat-result')).toContainText('Recovered ' + engaged.before.base + ' mana and 12 stamina.');
  await capture(page, output, label + '-' + region + '-engaged');
  return { label, region, safeMana: safe.after.mana - safe.before.mana,
    engagedMana: engaged.after.mana - engaged.before.mana, capped: [capped.after.mana, capped.after.stamina] };
}

async function check(baseURL, output) {
  assert.equal(new URL(baseURL).hostname, 'localhost');
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const { label, viewport, touch } of [
      { label: 'desktop', viewport: { width: 1280, height: 800 }, touch: false },
      { label: 'phone', viewport: { width: 390, height: 720 }, touch: true }
    ]) {
      const page = await browser.newPage({ baseURL, viewport, hasTouch: touch });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      try {
        if (touch) {
          await open(page);
          await expect(page.locator('#movement-joystick')).toBeInViewport({ratio:1});
          await expect(page.locator('#app')).not.toHaveAttribute('inert','');
          await capture(page, output, 'phone-portrait');
          await page.setViewportSize({ width: 720, height: 390 });
          await expect(page.locator('#movement-joystick')).toBeInViewport({ratio:1});
        }
        for (const region of [1, 2]) console.log(JSON.stringify(await checkRegion(page, region, touch, output, label)));
        assert.deepEqual(errors, []);
      } catch (error) {
        await capture(page, output, label + '-failure');
        console.error(await page.locator('body').innerText().then(text => text.slice(-1500)), errors);
        throw error;
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}

check(process.argv[2] || 'http://localhost:8941', path.resolve(process.argv[3] || 'work/recovery-ui'))
  .catch(error => { console.error(error); process.exitCode = 1; });
