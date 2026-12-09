const {chooseCreationAppearance}=require('./creation-helper');
const { expect } = require('@playwright/test');
const { skipArrival, waitForSavedCharacter } = require('./intro-helper');
const { screenshot } = require('./flow');

/* Shared local-production/hosted flow: public controls, real audio/dependencies,
   read-only audio status, no local debug handles or prepared game state. */
async function audioRelease(page, info, url) {
  await page.goto(url);
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-a=newslot]').first().click();
  await chooseCreationAppearance(page,'Audio Traveller',"mage");
  await page.locator('[data-a=begin]').click();
  await skipArrival(page, 'Audio Traveller');
  await page.locator('#nav [data-t=hero]').click();
  if (await page.locator('[data-a=coachok]').isVisible()) await page.locator('[data-a=coachok]').click();
  await page.locator('[data-a=charactersettings]').click();
  const music = page.getByRole('slider', { name: 'Music volume' });
  const effects = page.getByRole('slider', { name: 'Effects volume' });
  const radius = page.getByRole('slider', { name: 'Reveal radius' });
  const transparency = page.getByRole('slider', { name: 'Obstruction transparency' });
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
    expect(await page.evaluate(() => Object.keys(Sound.SAMPLES).length)).toBe(72);
    const serial = await page.evaluate(() => Sound.status().effects.serial);
    await page.locator('[data-a=snd][data-k=mu]').click();
    expect(await page.evaluate(() => Sound.playing())).toBe(null);
    expect(await page.evaluate(() => Sound.status().effects.serial)).toBeGreaterThan(serial);
    expect(await page.evaluate(() => Sound.status().effects.lastSample)).toBe('s_click');
  } else await page.locator('[data-a=snd][data-k=mu]').click();
  await expect(page.locator('[data-a=snd][data-k=mu]')).toHaveText('Music: off');
  await expect(page.locator('[data-a=snd][data-k=fx]')).toHaveText('Effects: on');
  await screenshot(page, info, 'audio-effects-only');
  await page.locator('[data-a=snd][data-k=fx]').click();
  expect(await page.evaluate(() => Sound.status().effects.voices)).toBe(0);
  await effects.press('ArrowLeft');
  await expect(effects).toHaveAttribute('aria-valuetext', '69%');
  await page.locator('[data-a=snd][data-k=mu]').click();
  await expect(page.locator('[data-a=snd][data-k=fx]')).toHaveText('Effects: off');
  if (available) await page.waitForFunction(() => Sound.playing() === 'm_tallyport', null, { timeout: 20000 });
  await screenshot(page, info, 'audio-music-only');
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await page.locator('[data-a=playslot]').click();
  await waitForSavedCharacter(page);
  await page.locator('#nav [data-t=hero]').click();
  await page.locator('[data-a=charactersettings]').click();
  await expect(page.locator('[data-a=snd][data-k=mu]')).toHaveText('Music: on');
  await expect(page.locator('[data-a=snd][data-k=fx]')).toHaveText('Effects: off');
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
    await page.getByRole('heading', { name: 'Sound', exact: true })
      .evaluate(heading => heading.parentElement.scrollIntoView({ block: 'center' }));
    await expect(music).toBeInViewport();
    await expect(effects).toBeInViewport();
    await screenshot(page, info, 'sound-volume-settings-390');
  }
  expect(await page.evaluate(() => typeof window.__bw)).toBe('undefined');
}

module.exports = { audioRelease };
