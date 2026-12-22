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

async function watch(read, print, pause) {
  let previous;
  for (;;) {
    const result = read();
    const key = JSON.stringify(result);
    if (key !== previous) print(result);
    if (result.status === 'completed') return;
    previous = key;
    await pause();
  }
}

if (require.main === module) {
  const [id,file,flag] = process.argv.slice(2);
  assert(/^[1-9]\d+$/.test(id) && file && (!flag || flag==='--watch'),
    'Use browser-alerts.js <run-id> <path-report.json> [--watch]');
  const report = JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
  const api = suffix => JSON.parse(execFileSync('gh',['api','--hostname','github.com',
    'repos/caseyschindler123/Brasswake/actions/runs/'+id+suffix],{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024}));
  const cache = new Map();
  const read = () => {
    const run = api('');
    assert.equal(String(run.id),id);
    const list = api('/artifacts?per_page=100');
    assert.equal(list.total_count,list.artifacts.length,'Inspect paginated run artifacts directly.');
    const result = alerts(run,list.artifacts,report);
    for (const alert of result.firstFailurePerShard) {
      const key = [run.run_attempt,alert.profile,alert.shard,alert.id].join('/');
      try {
        if (!cache.has(key)) cache.set(key,download(run,alert));
        alert.detail = cache.get(key);
      } catch { alert.detail = 'Details unavailable. Inspect final job logs.'; }
    }
    return result;
  };
  const print = value => console.log(JSON.stringify(value,null,2));
  if (flag) watch(read,print,()=>require('node:timers/promises').setTimeout(60000));
  else print(read());
}
module.exports = { alerts, watch, readDetail };
