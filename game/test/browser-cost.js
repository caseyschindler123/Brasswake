'use strict';
// Passive telemetry only. No attachments, screenshots, step titles, URLs or input values.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {PROFILES} = require('./scope-policy');
const categories = ['setup','navigation','restore','readiness','wait','assertion','input','capture','teardown','other'];
const helper = fs.readFileSync(path.join(__dirname,'browser','intro-helper.js'),'utf8').split('\n');
const first = helper.findIndex(line=>line.startsWith('async function waitForCharacterEntry('));
const last = helper.findIndex((line,i)=>i>first && line.trim()==='}');
const locations = new Map();
function readiness(location) {
  if (!location || !Number.isInteger(location.line)) return false;
  const file=path.basename(location.file || '');
  if (!/^[\w.-]+\.js$/.test(file) || path.dirname(location.file)!==path.join(__dirname,'browser')) return false;
  if (!locations.has(file)) {
    const lines=fs.readFileSync(location.file,'utf8').split('\n');
    locations.set(file,new Set(lines.flatMap((line,i)=>
      /toHaveAttribute\(['"]data-ready|waitForFunction\(.*(?:window\.Dev|dataset\.ready)|#artload.*toBeHidden/.test(line)?[i+1]:[])));
  }
  return locations.get(file).has(location.line);
}
function classify(step) {
  if (first>=0 && path.win32.basename(step.location?.file || '')==='intro-helper.js' &&
      step.location.line>first && step.location.line<=last+1) return 'restore';
  const title = step.title || '';
  if (step.category === 'hook') return /^After|^Worker Cleanup/.test(title) ? 'teardown' : 'setup';
  if (step.category === 'fixture') return 'setup';
  if (readiness(step.location)) return 'readiness';
  if (step.category === 'expect') return 'assertion';
  // Playwright 1.65 reports human-readable operations. Restrict matching
  // to the start so selector text cannot masquerade as another action.
  if (/^(?:Navigate to|Reload|Go back|Go forward|Create page|Create context|Launch browser)\b/i.test(title)) return 'navigation';
  if (/^(?:Screenshot|Take screenshot|Attach)\b/i.test(title)) return 'capture';
  if (/^(?:Click|Double click|Press|Tap|Fill|Type|Drag|Select option|Swipe)\b/i.test(title)) return 'input';
  if (/^Wait for\b/i.test(title)) return 'wait';
  if (/\b(?:goto|reload|goBack|goForward|newPage|newContext|launchPersistentContext)\b/.test(title)) return 'navigation';
  if (/\b(?:screenshot|attach)\b/.test(title)) return 'capture';
  if (/\b(?:click|dblclick|press|tap|fill|type|dragTo|selectOption|swipe)\b/.test(title)) return 'input';
  if (/\bwaitFor\w*/.test(title)) return 'wait';
  return 'other';
}
function breakdown(result) {
  const ms = result.duration, start = +result.startTime;
  assert(Number.isSafeInteger(ms) && ms >= 0 && Number.isFinite(start));
  const events = [];
  const visit = (steps, parent, depth) => {
    for (const step of steps || []) {
      const a = Math.max(0, +step.startTime - start);
      const b = Math.min(ms, +step.startTime - start + step.duration);
      let label = classify(step);
      // The enclosing named step has a reviewed semantic meaning, even if it
      // contains polling. Never infer a restore from arbitrary locator text.
      if (step.category === 'test.step' && step.title === 'Restore saved character') label = 'restore';
      else if (parent && parent !== 'other') label = parent;
      if (Number.isFinite(a) && Number.isFinite(b) && b > a) {
        const span = {label,depth};
        events.push({at:a,span,begin:true},{at:b,span,begin:false});
      }
      visit(step.steps,label,depth+1);
    }
  };
  visit(result.steps,null,0);
  const times = Object.fromEntries(categories.map(k=>[k,0]));
  const active = new Set();
  let last = 0;
  // Equal-depth overlaps use the earliest still-active interval.
  for (const event of events.sort((a,b)=>a.at-b.at)) {
    let owner;
    for (const span of active) if (!owner || span.depth < owner.depth) owner = span;
    times[owner?.label || 'other'] += event.at-last;
    last=event.at;
    if (event.begin) active.add(event.span);
    else active.delete(event.span);
  }
  times.other += ms-last;
  return times;
}
class CostReporter {
  onBegin(config,suite) {
    this.rows = [];
    const project = suite.allTests()[0]?.parent.project();
    this.dir = project?.outputDir;
  }
  onTestEnd(test,result) {
    try {
      this.rows.push({id:test.id,profile:test.parent.project().name,status:result.status,
        retry:result.retry,ms:result.duration,phases:breakdown(result)});
    } catch { this.incomplete=true; }
  }
  onEnd() {
    if (!this.dir || !this.rows?.length) return;
    try {
      fs.mkdirSync(this.dir,{recursive:true});
      const env=process.env;
      const report = {schema:1,source:env.BW_NEIGHBOUR_SOURCE || env.GITHUB_SHA || null,
        run:env.GITHUB_RUN_ID || null,attempt:env.GITHUB_RUN_ATTEMPT || null,
        incomplete:Boolean(this.incomplete),rows:this.rows};
      fs.writeFileSync(path.join(this.dir,'browser-cost.json'),JSON.stringify(report)+'\n');
    } catch { console.warn('Browser timing unavailable. No change to execution evidence.'); }
  }
}
function summarize(reports) {
  assert(reports.length);
  const {source,run,attempt}=reports[0], seen=new Set(), totals={};
  for (const report of reports) {
    assert(report.schema===1 && !report.incomplete && report.rows?.length &&
      report.source===source && report.run===run && report.attempt===attempt,'Incomplete or mixed timing reports.');
    for (const row of report.rows) {
      const {profile,id,ms,status,phases}=row;
      const key=profile+'/'+id;
      assert(PROFILES.includes(profile) && /^[a-f0-9]{20}-[a-f0-9]{20}$/.test(id) &&
        row.retry===0 && !seen.has(key),'Unexpected or duplicate observation.');
      seen.add(key);
      assert(categories.every(k=>Number.isSafeInteger(phases[k]) && phases[k]>=0) &&
        categories.reduce((n,k)=>n+phases[k],0)===ms,'Invalid phase accounting.');
      const entry=totals[profile]??={cases:0,passed:0,ms:0,phases:{},largest:[]};
      entry.cases++;
      entry.passed+=Number(status==='passed');
      entry.ms+=ms;
      for(const k of categories) entry.phases[k]=(entry.phases[k]||0)+phases[k];
      entry.largest.push({id,ms,setupAndNavigation:phases.setup+phases.navigation+phases.readiness});
    }
  }
  for (const entry of Object.values(totals)) {
    entry.largest.sort((a,b)=>b.setupAndNavigation-a.setupAndNavigation);
    entry.largest=entry.largest.slice(0,10);
    entry.idealFloorMinutesAtFour=entry.ms/240000;
  }
  return {source,run,attempt,totals,advisory:true};
}
if (require.main===module) console.log(JSON.stringify(summarize(process.argv.slice(2)
  .map(file=>JSON.parse(fs.readFileSync(file,'utf8')))),null,2));
module.exports=CostReporter;
module.exports.breakdown=breakdown;
module.exports.summarize=summarize;
