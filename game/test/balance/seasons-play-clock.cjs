'use strict';

const {existsSync} = require('node:fs');
const {join} = require('node:path');
const seasons = ['spring', 'summer', 'autumn', 'winter'];

function studyClock(seed, startingSeason, enabled) {
  const file = join(__dirname, '../../src/world_calendar.js');
  const Clock = enabled && existsSync(file) ? require(file) : null;
  const state = Clock?.fresh(seed);
  if (Clock) {
    const day = seasons.indexOf(startingSeason) * 10;
    if (day < 0) throw Error('Unknown study season');
    state.elapsedMs = Clock.phaseStart(day, 'dawn');
  }
  let elapsed = 0;
  const snapshot = () => Clock && {...Clock.snapshot(state), seed: state.seed};
  function advance(ms, eligible, step) {
    let remaining = ms;
    while (remaining > 0) {
      const before = snapshot();
      const boundary = Clock ? (Math.floor(before.elapsedMs / (Clock.DAY * 10)) + 1) * Clock.DAY * 10 : 0;
      const duration = Clock ? Math.min(remaining, Clock.DAY, boundary - before.elapsedMs) : remaining;
      if (Clock) Clock.advance(state, duration, eligible ? duration : 0);
      remaining -= duration;
      elapsed += duration;
      step(duration, before);
    }
  }
  return {snapshot, advance, elapsed: () => elapsed};
}

let initialized;
async function nativeGrader(modules) {
  const Engine = require('../../src/engine');
  if (!initialized) {
    const init = require(require.resolve('sql.js/dist/sql-asm.js', {paths: [join(modules, '..')]}));
    initialized = init().then(SQL => Engine.init(SQL, require('../../src/world')));
  }
  await initialized;
  return Engine.grade;
}

module.exports = {studyClock, nativeGrader};
