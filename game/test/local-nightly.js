'use strict';
// Advisory, never a release receipt. Run only in an isolated detached checkout
// of the current published game. Keep a single local worker and yield between
// groups. A new live source requires fresh checks in a different checkout.
const {execFileSync,spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {publishedSource} = require('./deployment-baseline');
const {PROFILES,SCENES} = require('./scope-policy');
const {ALL_SUITES} = require('./ui-suites');
const {encodeSelection} = require('./selection-transport');
const {impactPlan} = require('./impact-plan');
const game = path.resolve(__dirname,'..');
const root = path.dirname(game);
const git = (...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();

function available({active,live,source,dirty}) {
  if (active) return 'deferred-release';
  if (dirty || live !== source) return 'superseded';
  return 'ready';
}
async function main() {
  const source=git('rev-parse','HEAD');
  assert(!git('branch','--show-current'),'Use a detached nightly checkout.');
  const dir=path.join(root,'work','nightly',source);
  fs.mkdirSync(dir,{recursive:true});
  const log=path.join(dir,'events.jsonl');
  const emit=(status,check)=>fs.appendFileSync(log,JSON.stringify({at:new Date().toISOString(),source,status,check})+'\n');
  const env={...process.env,BW_UI_WORKERS:'1',BW_LIVE:'0',BW_UI_SESSION_PROFILE:'',
    BW_UI_SUITES:JSON.stringify(ALL_SUITES),BW_SCENES:JSON.stringify(SCENES),
    BW_SCENE_PROFILES:JSON.stringify(PROFILES),BW_EVERYDAY:'',BW_BROWSER_RETRY_INPUT:'',
    BW_SELECTION:encodeSelection(impactPlan({forceReason:'Complete local nightly sweep.',release:false,live:false}))};
  const work=[['core',['test/verify.js','--use-selection','--defer-ui']]];
  for (const project of PROFILES) for (let i=1;i<=4;i++) {
    const name=project+'-'+i;
    work.push([name,['test/browser-shard.js',project,i+'/4','--receipt',path.join(dir,name+'.json')]]);
  }
  work.push(['exploration',['test/exploration/run.js','nightly',path.join(dir,'exploration.json')]]);
  const active=()=>git('for-each-ref','--format=%(refname)','refs/brasswake/active');
  const check=async()=>available({source,active:active(),dirty:git('status','--porcelain'),
    live:(await publishedSource()).commit});
  const lock=path.join(git('rev-parse','--path-format=absolute','--git-common-dir'),'brasswake-nightly.lock');
  fs.writeFileSync(lock,JSON.stringify({source,pid:process.pid,dir}),{flag:'wx'});
  try {
    const events=fs.existsSync(log)?fs.readFileSync(log,'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s)):[];
    const done=new Set(events.filter(e=>e.status==='passed'||e.status==='failed').map(e=>e.check));
    let failed=events.some(e=>e.status==='failed');
    if (events.some(e=>e.status==='completed'||e.status==='finished-red')) throw Error('Sweep already finished. Preserve the record.');
    for (const [name,args] of work) {
      if (done.has(name)) continue;
      const ready=await check();
      if (ready!=='ready' || active()) {
        emit(ready==='ready'?'deferred-release':ready,name);
        process.exitCode=2;
        return;
      }
      if (events.some(e=>e.check===name && e.status==='started'))
        throw Error('Interrupted check '+name+'. Preserve the evidence and diagnose before resuming.');
      emit('started',name);
      const handle=fs.openSync(path.join(dir,name+'.log'),'wx');
      let result;
      try {
        result=spawnSync(process.execPath,args,{env,cwd:game,windowsHide:true,stdio:['ignore',handle,handle]});
      } finally { fs.closeSync(handle); }
      const ok=result.status===0 && !result.error;
      emit(ok?'passed':'failed',name);
      failed ||= !ok;
      if (!ok && name==='core' && !fs.existsSync(path.join(game,'dist','offline-manifest.json'))) {
        emit('blocked-build',name);
        process.exitCode=1;
        return;
      }
    }
    const end=await check();
    emit(end==='ready'?(failed?'finished-red':'completed'):end);
    process.exitCode=end!=='ready'?2:failed?1:0;
  } finally { fs.unlinkSync(lock); }
}
if (require.main===module) main().catch(err=>{console.error(err.message);process.exitCode=1;});
module.exports={available};
