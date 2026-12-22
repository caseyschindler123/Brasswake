const {chooseCreationAppearance}=require('./creation-helper');
const { expect } = require('@playwright/test');
const { skipArrival, waitForSavedCharacter } = require('./intro-helper');
const { screenshot } = require('./flow');

/* Shared local-production/hosted flow: public controls, real audio/dependencies,
   read-only audio status, no local debug handles or prepared game state. */
async function audioRelease(page, info, url) {
  await page.goto(url);
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  const menu = id => page.locator('#registered-menu [data-menu-page="' + id + '"]:visible:not([inert])');
  await menu('start.world').locator('button[data-menu-action="session.new"]:not([aria-disabled="true"])').first().click();
  await expect(menu('start.character')).toBeVisible();
  await chooseCreationAppearance(page,'Audio Traveller','mage');
  await menu('start.appearance').getByRole('button',{name:'Begin',exact:true}).click();
  await skipArrival(page, 'Audio Traveller');
  const settings = menu('settings');
  const musicEnabled = settings.getByRole('checkbox',{name:'Music',exact:true});
  const effectsEnabled = settings.getByRole('checkbox',{name:'Effects',exact:true});
  const openSettings = async () => {
    await page.getByRole('button',{name:'Settings',exact:true}).click();
    await expect(settings).toBeVisible();
  };
  await openSettings();
  if (await page.locator('[data-a=coachok]').isVisible()) await page.locator('[data-a=coachok]').click();
  const music = settings.getByRole('slider', { name: 'Music volume' });
  const effects = settings.getByRole('slider', { name: 'Effects volume' });
  const radius = settings.getByRole('slider', { name: 'Reveal radius' });
  const transparency = settings.getByRole('slider', { name: 'Obstruction transparency' });
  await expect(radius).toHaveValue('32');
  await expect(transparency).toHaveValue('80');
  await radius.press('ArrowRight');
  await transparency.press('ArrowLeft');
  await expect(radius).toHaveAttribute('aria-valuetext', '33 px');
  await expect(transparency).toHaveAttribute('aria-valuetext', '79%');
  await screenshot(page, info, 'character-visibility-settings');
  await music.scrollIntoViewIfNeeded();
  await expect(music).toHaveValue('45');
  await expect(effects).toHaveValue('70');
  await music.press('ArrowLeft');
  await expect(music).toHaveAttribute('aria-valuetext', '44%');
  expect(await page.evaluate(() => typeof window.__bw)).toBe('undefined');
  const available = await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
  if (available) {
    await page.waitForFunction(() => Sound.playing() === 'm_tallyport', null, { timeout: 20000 });
    await page.waitForFunction(() => Sound.status().effects.cached.includes('s_click'), null, { timeout: 20000 });
    expect(await page.evaluate(() => Object.keys(Sound.SAMPLES).length)).toBe(292);
    const serial = await page.evaluate(() => Sound.status().effects.serial);
    await expect(musicEnabled).toBeChecked();
    await musicEnabled.uncheck();
    expect(await page.evaluate(() => Sound.playing())).toBe(null);
    expect(await page.evaluate(() => Sound.status().effects.serial)).toBeGreaterThan(serial);
    expect(await page.evaluate(() => Sound.status().effects.lastSample)).toBe('s_click');
  } else await musicEnabled.uncheck();
  await expect(musicEnabled).not.toBeChecked();
  await expect(effectsEnabled).toBeChecked();
  if (available) {
    const expectClick = async control => {
      // Use the production click rate limit between distinct activations.
      const previous = await page.evaluate(() => performance.now());
      await page.waitForFunction(start => performance.now() - start >= 30, previous);
      const serial = await page.evaluate(() => Sound.status().effects.serial);
      await control.click();
      await expect.poll(() => page.evaluate(() => {
        const { effects } = Sound.status();
        return effects.lastSample === 's_click' ? effects.serial : -1;
      })).toBeGreaterThan(serial);
    };
    await expectClick(settings.getByRole('button', { name: 'Your saves', exact: true }));
    const saves = menu('settings.saves');
    await expect(saves).toBeVisible();
    await expectClick(saves.getByRole('button', { name: 'Back', exact: true }));
    await expect(settings).toBeVisible();
    await expect(musicEnabled).not.toBeChecked();
  }
  await screenshot(page, info, 'audio-effects-only');
  await effectsEnabled.uncheck();
  expect(await page.evaluate(() => Sound.status().effects.voices)).toBe(0);
  await effects.press('ArrowLeft');
  await expect(effects).toHaveAttribute('aria-valuetext', '69%');
  await musicEnabled.check();
  await expect(effectsEnabled).not.toBeChecked();
  if (available) await page.waitForFunction(() => Sound.playing() === 'm_tallyport', null, { timeout: 20000 });
  await screenshot(page, info, 'audio-music-only');
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await menu('start.world').locator('button[data-menu-action="session.play"]').filter({hasText:'Audio Traveller'}).click();
  await waitForSavedCharacter(page);
  await openSettings();
  await expect(musicEnabled).toBeChecked();
  await expect(effectsEnabled).not.toBeChecked();
  await expect(music).toHaveValue('44');
  await expect(effects).toHaveValue('69');
  await expect(radius).toHaveValue('33');
  await expect(transparency).toHaveValue('79');
  await effects.scrollIntoViewIfNeeded();
  await screenshot(page, info, 'sound-volume-settings');
  if (info.project.use.hasTouch) {
    const track = await music.boundingBox();
    await music.tap({ position: { x: track.width / 4, y: track.height / 2 } });
    const volume = Number(await music.inputValue());
    expect(volume).toBeGreaterThan(15);
    expect(volume).toBeLessThan(35);
    expect(await effects.inputValue()).toBe('69');
  } else {
    await page.setViewportSize({ width: 390, height: 720 });
    await settings.getByRole('group',{name:'Sound',exact:true})
      .evaluate(group => group.scrollIntoView({block:'center'}));
    await expect(music).toBeInViewport();
    await expect(effects).toBeInViewport();
    await screenshot(page, info, 'sound-volume-settings-390');
  }
  expect(await page.evaluate(() => typeof window.__bw)).toBe('undefined');
}

module.exports = { audioRelease };
