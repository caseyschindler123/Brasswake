'use strict';

const {expect} = require('@playwright/test');

// Exercise the real two-tap path. Never fall through to the recovery sheet's
// Take all action, and fail on a stuck item instead of looping until timeout.
async function collectSatchel(loot) {
  const drops=loot.locator('button[data-menu-action="loot.take"]');
  await expect(loot).toHaveAttribute('data-satchel', /^[012]$/);
  await expect(loot.locator('[data-menu-action="loot.takeAll"]')).toHaveCount(0);
  await expect(drops.first()).toBeVisible();
  for(let count=await drops.count(); count>0; count--) {
    const drop=drops.first();
    const target=await drop.getAttribute('data-menu-target');
    if (await drop.getAttribute('aria-pressed')!=='true') {
      await drop.click();
      await expect(drop).toHaveAttribute('aria-pressed','true');
      await expect(drop).toHaveAttribute('data-menu-target',target);
      await expect(drops).toHaveCount(count);
    }
    await drop.click();
    await expect(drops).toHaveCount(count-1);
  }
  await expect(loot).toBeHidden();
}

module.exports={collectSatchel};
