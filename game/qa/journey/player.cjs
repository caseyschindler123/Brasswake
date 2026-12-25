'use strict';

const assert = require('node:assert/strict');

async function open(ctx, scenario, options = {}) {
  const {page,url,log} = ctx;
  const target = new URL(url);
  if (scenario) {
    target.searchParams.set('practice', scenario);
    for (const [key, value] of Object.entries(options)) target.searchParams.set('practice.' + key, value);
  }
  const then = Date.now();
  await page.goto(target.href, {waitUntil: 'domcontentloaded'});
  // A direct link needs a trusted user gesture to start Web Audio.
  if (scenario) await controls(ctx).use('#artload h1');
  await page.locator('#artload').waitFor({state: 'hidden', timeout:60000});
  await page.locator(scenario ? '#practice-bar' : '[data-menu-action="session.new"]').first().waitFor();
  if (scenario) assert.equal(await page.evaluate(() => localStorage.getItem('brasswake.acct.v10')), null);
  log((scenario || 'roster') + ' ready ' + (Date.now() - then) + 'ms');
}

function controls({page, profile}) {
  const phone = profile.startsWith('phone');
  const button = name => page.getByRole('button', {name, exact: true});
  const use = async target => {
    const control = typeof target === 'string' ? page.locator(target) : target;
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    assert.ok(box && box.width >= 16 && box.height >= 16, 'Unusable control ' + control);
    if (phone) await control.tap();
    else await control.click();
  };
  const see = async (selector, pattern) => {
    const area = page.locator(selector).filter({hasText: pattern});
    await area.waitFor();
    return area;
  };
  return {button, use, see};
}

async function checkpoint({page, capture}, label) {
  const issue = await page.evaluate(() => {
    const {scrollWidth, clientWidth} = document.documentElement;
    if (scrollWidth > clientWidth + 2) return 'Page has horizontal scrolling: ' + scrollWidth + ' > ' + clientWidth;
    if (!document.querySelector('#save-warning').hidden) return 'Save failed';
    const buttons = [...document.querySelectorAll('button:not(:disabled)')];
    const visible = buttons.filter(button => {
      const {x,y,width,height} = button.getBoundingClientRect();
      if (width < 16 || height < 16 || x < 0 || x + width > innerWidth + 1 || y < 0 || y + height > innerHeight + 1) return false;
      return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
    return visible.length ? null : 'No unobstructed button in viewport';
  });
  assert.equal(issue, null, label + ': ' + issue);
  await capture(label);
}

// Read the backing image, not the minimap or static loading screen.
async function scene(page) {
  const canvas = page.locator('#stage > canvas.game');
  await canvas.waitFor();
  await page.waitForFunction(source => {
    const sample = document.createElement('canvas');
    sample.width = 48;
    sample.height = 48;
    const pen = sample.getContext('2d');
    pen.drawImage(source, 0, 0, 48, 48);
    const {data} = pen.getImageData(0, 0, 48, 48);
    const pixels = new Uint32Array(data.buffer);
    const {width, height} = source.getBoundingClientRect();
    return width > 240 && height > 180 && new Set(pixels).size > 32;
  }, await canvas.elementHandle(), {timeout:7000}).catch(error => {
    throw new Error('Blank or collapsed game scene', {cause:error});
  });
}

async function frames({page, log}) {
  // Hardware affects speed. Report timings, fail only on stopped animation.
  const result = await page.evaluate(() => new Promise(resolve => {
    const times = [];
    const alarm = setTimeout(() => resolve(null), 10000);
    function sample(t) {
      times.push(t);
      if (times.length < 17) return requestAnimationFrame(sample);
      clearTimeout(alarm);
      const deltas = times.slice(1).map((t, i) => Math.round(t - times[i])).sort((a,b) => a-b);
      resolve({medianMs: deltas[8], maxMs: deltas.at(-1)});
    }
    requestAnimationFrame(sample);
  }));
  assert.ok(result, 'Did not see 16 browser frames in 10 seconds');
  log('frame spacing ' + JSON.stringify(result));
}

module.exports = {open, controls, checkpoint, scene, frames};
