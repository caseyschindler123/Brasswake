'use strict';

// Diagnostic only. The separate result.json and the verifier's exit remain authoritative.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const { setTimeout: wait } = require('node:timers/promises');
const assert = require('node:assert/strict');

function atomic(file, value) {
  fs.writeFileSync(file + '.partial', JSON.stringify(value) + '\n');
  fs.renameSync(file + '.partial', file);
}

// Send only recognized message fragments. Never serialize locator targets, actual
// values, player data, URLs, query text or a worker's complete stack.
function failedStep(steps) {
  if (!Array.isArray(steps)) return;
  for (const step of steps) {
    if (!step || (step.category === 'hook' && step.title === 'After Hooks')) continue;
    const match = failedStep(step.steps);
    if (match) return match;
    if (step.error) return step;
  }
}
function diagnosis(result = {}) {
  const step = failedStep(result.steps);
  const error = result.error || result.errors?.[0] || {};
  // A generic test failure can still have a precise failed action. Use its
  // operation and source line only. Never send a raw step title or argument.
  const message = [error.message,step?.error?.message,step?.title].filter(Boolean).join('\n')
    .replace(/\x1b\[[0-9;]*m/g,'');
  const kind = result.status === 'interrupted' ? 'interrupted'
    : result.status === 'timedOut' || /\btimeout|timed out/i.test(message) ? 'timeout'
    : /\b(?:TypeError|ReferenceError|RangeError|SyntaxError)\b/.test(message) ? 'runtime'
    : (step?.category === 'expect' || /expect[.(]|AssertionError/.test(message)) ? 'assertion'
    : /worker process|browser has been closed/i.test(message) ? 'worker' : 'unknown';
  const operation = message.match(/\b(?:locator|page|browserContext)\.(?:click|fill|goto|evaluate|waitFor(?:Function|Selector|URL|Response|Request|LoadState|Timeout|Event|Navigation)?|reload|press|tap|check|focus)\b|\bto(?:BeVisible|BeHidden|HaveCount|BeInViewport|HaveText|ContainText|Equal|BeEnabled|HaveAttribute|BeTruthy|BeFalsy|BeLessThanOrEqual|BeGreaterThanOrEqual|BeGreaterThan|BeLessThan|BeCloseTo|MatchObject|StrictEqual|Contain|Match|Be)\b/)?.[0];
  const fragment = message.match(/\b(?:Cannot read properties of (?:undefined|null)|Test timeout of \d{1,9}ms exceeded|Timeout \d{1,9}ms exceeded|Timed out \d{1,9}ms|strict mode violation|Target page, context or browser has been closed|worker process exited unexpectedly|ReferenceError|TypeError|RangeError|SyntaxError|AssertionError)\b/i)?.[0];
  const frame = [error.stack,step?.error?.stack].join('\n').match(/[\\/]test[\\/]browser[\\/]([\w.-]+\.js):(\d+):\d+/);
  const location = [error.location,step?.location].find(loc=>loc?.file &&
    (/^[\w.-]+\.js$/.test(loc.file) || /[\\/]test[\\/]browser[\\/]/.test(loc.file)));
  const file = location ? path.win32.basename(location.file) : frame?.[1];
  const line = Number(location?.line ?? frame?.[2]);
  const at = /^[\w.-]+\.js$/.test(file || '') && Number.isSafeInteger(line) && line > 0 ? {file,line} : undefined;
  return {kind, message:[operation,fragment].filter(Boolean).join(' - ') || kind,
    ...(at ? {at} : {}), durationMs:Number.isSafeInteger(result.duration) ? result.duration : null};
}

function announce(test, status, dir, result) {
  // Never put raw assertion payloads, page content or arbitrary paths in commands.
  const file = path.basename(test.location.file).replace(/[^\w.-]/g, '_');
  const title = test.title.replace(/[\x00-\x1f\x7f%:]/g,' ').slice(0,240);
  const id = test.id;
  if (!/^[a-f0-9]{20}-[a-f0-9]{20}$/.test(id)) return;
  const detail = diagnosis(result);
  const at = detail.at || {file,line:test.location.line};
  console.log('::error title=Browser failure::%s %s %s %s [%s] %s at %s:%d', status, id, file, title,
    detail.kind, detail.message, at.file, at.line);
  const alert = path.join(dir,'first.json');
  if (!fs.existsSync(alert)) atomic(alert, { id, file, title, status, detail, line:test.location.line,
    source:process.env.GITHUB_SHA, job:process.env.BW_VERIFY_JOB, run:process.env.GITHUB_RUN_ID,
    attempt:process.env.GITHUB_RUN_ATTEMPT, observedAt:new Date().toISOString() });
}

// Keep the single Playwright invocation alive while the runner uploads the first
// alert. Only this worker writes the terminal status, after the verifier exits.
function worker(dir) {
  const result = spawnSync(process.execPath, ['test/ci-verify.js','browser',process.env.BW_VERIFY_JOB],
    { stdio:'inherit', env:{...process.env,BW_ALERT_DIR:dir} });
  if (result.error) throw result.error;
  atomic(path.join(dir,'exit.json'),{code:result.status,signal:result.signal});
}

async function monitor(dir, start) {
  const file = name => path.join(dir,name);
  const read = name => JSON.parse(fs.readFileSync(file(name),'utf8'));
  if (start) {
    fs.mkdirSync(dir);
    const log = fs.openSync(file('browser.log'),'wx');
    const child = spawn(process.execPath,[__filename,'worker'],{
      stdio:['ignore',log,log], detached:true, windowsHide:true
    });
    fs.closeSync(log);
    child.unref();
    atomic(file('monitor.json'),{pid:child.pid,offset:0});
  }
  let {pid,offset} = read('monitor.json');
  assert(Number.isSafeInteger(pid) && pid > 0 && Number.isSafeInteger(offset) && offset >= 0);
  const log = fs.openSync(file('browser.log'),'r');
  const buffer = Buffer.alloc(65536);
  try {
    for (;;) {
      const done = fs.existsSync(file('exit.json'));
      // Stream the live log across both steps without repeating its beginning.
      let n;
      while ((n = fs.readSync(log,buffer,0,buffer.length,offset))) {
        process.stdout.write(buffer.subarray(0,n));
        offset += n;
      }
      if (start && (done || fs.existsSync(file('first.json')))) {
        atomic(file('monitor.json'),{pid,offset});
        if (fs.existsSync(file('first.json'))) {
          const {id} = read('first.json');
          assert(/^[a-f0-9]{20}-[a-f0-9]{20}$/.test(id));
          fs.appendFileSync(process.env.GITHUB_OUTPUT,'failed_id=' + id + '\n');
        }
        return 0;
      }
      if (done) {
        const {code,signal} = read('exit.json');
        assert.equal(signal,null);
        assert(Number.isInteger(code) && code >= 0 && code <= 255);
        return code;
      }
      try { process.kill(pid,0); } catch (error) {
        if (!fs.existsSync(file('exit.json'))) throw error;
      }
      await wait(500);
    }
  } finally { fs.closeSync(log); }
}

if (require.main === module) {
  const mode = process.argv[2];
  const dir = path.join(process.env.RUNNER_TEMP,'bw-browser-feedback');
  assert(['start','worker','finish'].includes(mode));
  if (mode === 'worker') worker(dir);
  else monitor(dir,mode === 'start').then(code => { process.exitCode = code; });
}
module.exports = { announce, diagnosis };
