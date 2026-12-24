'use strict';
// Read-only. Resolve provisional signals using the owner's frozen preflight inventory.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');

function alerts(run, artifacts, report) {
  assert(run.head_sha === report.revision && /^[a-f0-9]{40}$/.test(report.revision) &&
    run.path === '.github/workflows/verify.yml' && Number.isSafeInteger(run.run_attempt) &&
    Number.isSafeInteger(run.id) && report.inventory, 'Use the exact verification run and path report.');
  const prefix = 'bw-alert-' + run.run_attempt + '-';
  const failures = [];
  for (const item of artifacts) {
    if (!item.name.startsWith(prefix) || item.expired) continue;
    const match = /^(phone-webkit|phone-chromium|desktop-chromium)-([1-6])-([a-f0-9]{20}-[a-f0-9]{20})$/
      .exec(item.name.slice(prefix.length));
    assert(match && item.workflow_run?.id === run.id && item.workflow_run.head_sha === report.revision,
      'Unrecognized provisional alert. Inspect the job log.');
    const [,profile,shard,id] = match;
    const found = report.inventory[profile].filter(c => c.id === id);
    assert.equal(found.length,1,'Check the job log for an unresolved case ' + id);
    failures.push({profile,shard,id,file:found[0].file,title:found[0].title,reportedAt:item.created_at});
  }
  return {run:run.id,attempt:run.run_attempt,revision:run.head_sha,status:run.status,
    provisional:true,firstFailurePerShard:failures};
}

// Optional diagnostics only. An expired or temporarily unavailable artifact
// must not hide a known failure or turn it into passing release evidence.
function readDetail(run, item, alert) {
  assert(item.source === run.head_sha && item.run === String(run.id) &&
    item.attempt === String(run.run_attempt) && item.job === alert.profile+'-'+alert.shard &&
    item.id === alert.id && ['failed','timedOut','interrupted'].includes(item.status));
  const d = item.detail;
  assert(d && /^(timeout|runtime|worker|assertion|interrupted|unknown)$/.test(d.kind) &&
    typeof d.message === 'string' && /^[\w .,-]{1,180}$/.test(d.message));
  const at = d.at || {file:item.file,line:item.line};
  assert(/^[\w.-]+\.js$/.test(at.file) && Number.isSafeInteger(at.line) && at.line > 0);
  return {kind:d.kind,message:d.message,file:at.file,line:at.line,
    durationMs:Number.isSafeInteger(d.durationMs) ? d.durationMs : null};
}

function download(run, alert) {
  const path = require('node:path');
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bw-alert-'));
  try {
    const name = ['bw-alert',run.run_attempt,alert.profile,alert.shard,alert.id].join('-');
    execFileSync('gh',['run','download',String(run.id),'--repo','caseyschindler123/Brasswake',
      '--name',name,'--dir',dir],{timeout:20000,stdio:'pipe'});
    const file = path.join(dir,'first.json');
    const st = fs.lstatSync(file);
    assert(st.isFile() && st.size < 8192);
    return readDetail(run, JSON.parse(fs.readFileSync(file,'utf8')),alert);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}

// GitHub may update total_count before the artifact becomes listable. Emit
// any visible exact alerts even when the listing is incomplete. Never turn
// an incomplete last page into a completed observation.
function snapshot(run, report, page) {
  const seen = new Map();
  let count;
  for (let n=1; n<=20; n++) {
    const result = page(n);
    assert(Number.isSafeInteger(result.total_count) && result.total_count>=0 &&
      Array.isArray(result.artifacts) && result.artifacts.length<=100);
    count ??= result.total_count;
    for (const item of result.artifacts) {
      assert(Number.isSafeInteger(item.id) && item.id>0);
      seen.set(item.id,item);
    }
    if (result.artifacts.length<100 || n*100>=result.total_count) {
      const value = alerts(run,[...seen.values()],report);
      if (count!==result.total_count || count!==seen.size)
        value.incomplete = {expected:result.total_count,listed:seen.size};
      return value;
    }
  }
  throw Error('Inspect unusually large artifact inventory directly.');
}

function journal(file) {
  const fd=fs.openSync(file,'wx',0o600);
  return {
    write(value) {
      fs.writeFileSync(fd,JSON.stringify({...value,observedAt:new Date().toISOString()})+'\n');
      fs.fsyncSync(fd);
    },
    close() { fs.closeSync(fd); }
  };
}

async function watch(read, print, pause) {
  let previous, retries=0;
  for (;;) {
    const result = read();
    const key = JSON.stringify(result);
    if (key !== previous) print(result);
    if (result.incomplete) {
      if (++retries>3) throw Error('Artifact listing still incomplete. Inspect run and final receipts.');
    } else {
      retries=0;
      if (result.status === 'completed') return;
    }
    previous = key;
    await pause(retries ? 2000*retries : 60000);
  }
}

if (require.main === module) {
  const [id,file,flag,output,...extra] = process.argv.slice(2);
  assert(/^[1-9]\d+$/.test(id) && file && !extra.length && (!flag || flag==='--watch'),
    'Use browser-alerts.js <run-id> <path-report.json> [--watch [new-journal.ndjson]]');
  const report = JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
  const api = suffix => JSON.parse(execFileSync('gh',['api','--hostname','github.com',
    'repos/caseyschindler123/Brasswake/actions/runs/'+id+suffix],{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024}));
  const cache = new Map();
  const read = () => {
    const run = api('');
    assert.equal(String(run.id),id);
    const result = snapshot(run, report,n=>api('/artifacts?per_page=100&page='+n));
    for (const alert of result.firstFailurePerShard) {
      const key = [run.run_attempt,alert.profile,alert.shard,alert.id].join('/');
      try {
        if (!cache.has(key)) cache.set(key,download(run,alert));
        alert.detail = cache.get(key);
      } catch { alert.detail = 'Details unavailable. Inspect final job logs.'; }
    }
    return result;
  };
  const log = output && journal(output);
  const print = value => {
    log?.write(value);
    fs.writeSync(1,JSON.stringify(value)+'\n');
  };
  if (flag) watch(read,print,ms=>require('node:timers/promises').setTimeout(ms))
    .finally(()=>log?.close());
  else {
    const result=read();
    print(result);
    assert(!result.incomplete,'Incomplete provisional inventory. Inspect again.');
  }
}
module.exports = { alerts, watch, readDetail, snapshot, journal };
