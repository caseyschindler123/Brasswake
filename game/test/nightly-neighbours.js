'use strict';
// Observations supplement the static policy. Only test identities and relative
// source names leave the worker. Do not send source text or runtime arguments.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {key} = require('./everyday');
const {createHash} = require('node:crypto');
const digest = value => createHash('sha256').update(value).digest('hex');
const src = path.resolve(__dirname,'../src');

function spans(bundle, root=src) {
  const sections = [];
  for (const file of fs.readdirSync(root)) {
    if (!/^[\w.-]+\.js$/.test(file)) continue;
    const text = fs.readFileSync(path.join(root,file),'utf8');
    if (!text.trim()) continue;
    const start = bundle.indexOf(text);
    if (start >= 0) sections.push({file:'game/src/'+file,start,end:start+text.length});
  }
  return sections.sort((a,b)=>a.start-b.start);
}

function exercised(functions, sections) {
  const files = new Set();
  for (const fn of functions) {
    const entry = fn.ranges[0];
    if (!entry?.count) continue;
    // Count executed nested functions. The enclosing script and module
    // initializers run on every boot and would mask all useful differences.
    const part = sections.find(s=>entry.startOffset>=s.start && entry.endOffset<=s.end);
    if (part && entry.endOffset-entry.startOffset < (part.end-part.start)*0.95) files.add(part.file);
  }
  return [...files].sort();
}

const cache = new Map();
function observe(test) {
  const directory = process.env.BW_NEIGHBOUR_DIR;
  if (!directory) return;
  const observations = new WeakMap();
  test.beforeEach(async ({page,browserName})=>{
    if (browserName !== 'chromium') return;
    const client = await page.context().newCDPSession(page);
    await client.send('Profiler.enable');
    await client.send('Profiler.startPreciseCoverage',{callCount:false,detailed:false});
    observations.set(page,client);
  });
  test.afterEach(async ({page},info)=>{
    const row = {source:process.env.BW_NEIGHBOUR_SOURCE,profile:info.project.name,id:info.testId,
      file:path.basename(info.file),title:info.title,files:[]};
    if (observations.has(page) && !page.isClosed()) {
      const client = observations.get(page);
      const {result} = await client.send('Profiler.takePreciseCoverage');
      await client.send('Profiler.stopPreciseCoverage');
      await client.detach();
      for (const entry of result) {
        const hash = /\/vendor\/game-([a-f0-9]{64})\.js(?:\?|$)/.exec(entry.url)?.[1];
        if (!hash) continue;
        if (!cache.has(hash)) {
          const bundle = fs.readFileSync(path.resolve(src,'../dist/vendor/game-'+hash+'.js'),'utf8');
          assert.equal(digest(bundle),hash);
          cache.set(hash,spans(bundle));
        }
        row.files.push(...exercised(entry.functions,cache.get(hash)));
      }
    }
    // WebKit has no V8 API. Use the union of Chromium observations across
    // matching titles on every profile and retain explicit misses separately.
    fs.mkdirSync(directory,{recursive:true});
    fs.writeFileSync(path.join(directory,info.testId+'.json'),JSON.stringify(row));
  });
}

function aggregate(rows, source, inventory, previous) {
  assert(/^[a-f0-9]{40}$/.test(source) && previous?.version===1);
  const expected = new Map();
  const exclusions = new Map();
  for (const profile of ['phone-chromium','desktop-chromium','phone-webkit']) {
    assert(inventory[profile]?.length,'Missing nightly inventory');
    for (const item of inventory[profile]) {
      assert(!expected.has(item.id) && !exclusions.has(item.id),'Duplicate nightly inventory ID');
      const target = item.approvedSkip ? exclusions : expected;
      target.set(item.id,{profile,key:key(item)});
    }
  }
  const files = new Map();
  const seen = new Set();
  for (const row of rows) {
    // A test.skip() inside the body still runs afterEach. Preserve its
    // diagnostic row without granting coverage or dropping a required case.
    const test = expected.get(row.id) || exclusions.get(row.id);
    assert(row.source === source && test?.profile===row.profile && test.key===key(row) &&
      !seen.has(row.id) && Array.isArray(row.files),'Mismatched, stale or duplicate observation');
    seen.add(row.id);
    if (exclusions.has(row.id)) {
      assert(!row.files.length,'Review unexpected execution on an excluded profile');
      continue;
    }
    for (const file of row.files) {
      assert(/^game\/src\/[\w.-]+\.js$/.test(file));
      if (!files.has(file)) files.set(file,new Set());
      files.get(file).add(test.key);
    }
  }
  assert([...expected.keys()].every(id=>seen.has(id)) && files.size>0,
    'Incomplete nightly observations. Preserve previous map.');
  return {version:1,source,files:Object.fromEntries([...files.keys()].sort().map(file=>[file,[...files.get(file)].sort()])),
    misses:previous.misses};
}

if (require.main===module) {
  const [folder,source,reportFile] = process.argv.slice(2);
  const read = file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
  const report = read(reportFile);
  assert(report.revision===source && report.selection.tier==='full');
  const rows=fs.readdirSync(folder,{recursive:true}).filter(f=>/(?:^|[\\/])[a-f0-9]{20}-[a-f0-9]{20}\.json$/.test(f))
    .map(f=>read(path.join(folder,f)));
  console.log(JSON.stringify(aggregate(rows,source,report.inventory,require('./everyday-neighbours.json')),null,2));
}
module.exports={spans, exercised, observe, aggregate};
