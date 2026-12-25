'use strict';
const assert = require('node:assert/strict');
const {open, checkpoint, frames, scene} = require('./player.cjs');

// Deliberate faults run only on the local site in a disposable context.
module.exports = async function controls(ctx) {
  const {page, hosted, url} = ctx;
  assert.ok(!hosted && ['localhost','127.0.0.1'].includes(new URL(url).hostname));
  await open(ctx);
  await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.className = 'game';
    canvas.width = 320;
    canvas.height = 320;
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:320px;height:320px';
    document.querySelector('#stage').prepend(canvas);
    const cover = document.createElement('div');
    cover.style.cssText = 'position:fixed;inset:0;z-index:99999;background:black';
    document.body.append(cover);
  });
  await assert.rejects(checkpoint(ctx,'obstructed'), /No unobstructed button/);
  await assert.rejects(scene(page,300), /Blank or collapsed game scene/);
  await assert.rejects(frames(ctx,true), /Repeated animation callbacks/);
};
