const fs = require('node:fs');
const { expect, test } = require('@playwright/test');

async function readinessFailure(page, frame, phase) {
  if (process.env.BW_BROWSER_CHECK_DIAGNOSTICS !== '1') return;
  let limit;
  try {
    const snapshot = Promise.all([
      page.locator('body').evaluate(body => ({
        ready: body.getAttribute('data-ready'),
        fixtureError: body.hasAttribute('data-error'),
      })).catch(() => null),
      frame?.evaluate(() => {
        const booting = !document.querySelector('#artload')?.hidden;
        if (typeof Scene === 'undefined') return { booting };
        const { map, viewSettled } = Scene.debug();
        return { booting, mapReady: Boolean(map), pendingArt: Boolean(map?.pending), viewSettled,
          position: Scene.pos(), region: Scene.region(),
          inputEnabled: document.querySelector('.movement-joystick')?.getAttribute('aria-disabled') === 'false' };
      }).catch(() => null),
    ]);
    const result = await Promise.race([snapshot, new Promise(resolve => {
      limit = setTimeout(() => resolve([]), 800);
    })]);
    const [fixture = null, surface = null] = result;
    const info = test.info();
    const snapshotFile = info.outputPath('fixture-state.json');
    fs.writeFileSync(snapshotFile, JSON.stringify({ phase, fixture, surface }));
    await info.attach('fixture-state', { path: snapshotFile, contentType: 'application/json' });
  } catch {
    // The original readiness error remains the failure when the page is gone.
  } finally {
    clearTimeout(limit);
  }
}

async function waitForSurfaceControls(frame) {
  try {
    await frame.waitForFunction(() => Boolean(Scene.debug().map) && !Scene.debug().map.pending);
    await expect(frame.getByRole('group', { name: 'Movement joystick' })).toHaveAttribute('aria-disabled', 'false');
  } catch (error) {
    await readinessFailure(frame.page(), frame, 'surface controls');
    throw error;
  }
}

// The default fixture retains its presentation delays for captures. Callers
// that need a playable map can use the existing input-ready entry mode.
async function openTallyport(page, { readyForInput = false } = {}) {
  let frame;
  try {
    await page.goto('/__visual?scene=tallyport' + (readyForInput ? '&ready=input' : ''));
    await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
    frame = page.frames().find(frame => frame.url().includes('visual_test=1'));
    expect(frame, 'Tallyport game frame').toBeTruthy();
  } catch (error) {
    await readinessFailure(page, frame || page.frames().find(frame => frame.url().includes('visual_test=1')), 'fixture entry');
    throw error;
  }
  if (readyForInput) await waitForSurfaceControls(frame);
  return frame;
}

module.exports = { openTallyport, waitForSurfaceControls };
