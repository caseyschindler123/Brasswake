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

function announce(test, status, dir) {
  // Never put raw assertion payloads, page content or arbitrary paths in commands.
  const file = path.basename(test.location.file).replace(/[^\w.-]/g, '_');
  const title = test.title.replace(/[\x00-\x1f\x7f%:]/g,' ').slice(0,240);
  const id = test.id;
  if (!/^[a-f0-9]{20}-[a-f0-9]{20}$/.test(id)) return;
  console.log('::error title=Browser failure::%s %s %s %s', status, id, file, title);
  const alert = path.join(dir,'first.json');
  if (!fs.existsSync(alert)) atomic(alert, { id, file, title, status, line:test.location.line,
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
module.exports = { announce };
