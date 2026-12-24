'use strict';
// Run the real ownership check and write boundary from a reviewed local
// revision against synthetic bytes. This never opens a browser or real profile.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {runInNewContext}=require('node:vm');
const path=require('node:path');
function probe(source) {
  const first=source.indexOf('  function deviceOwnership()');
  const start=first<0?source.indexOf('  function staleDevice()'):first;
  const end=source.indexOf('  function loadCur()',start);
  assert(start>=0 && end>start && end-start<5000 && source.slice(start,end).includes('function commitDevice('),
    'Review the device adapter boundary.');
  function attempt(mode) {
    const original=JSON.stringify({world:1,rev:7,actor:'ash'});
    const replacement=JSON.stringify({world:1,rev:8,actor:null});
    let stored=mode==='deleted'?replacement:original,writes=0,protectedBytes=null;
    const context={
      AKEY:'test-only',PracticeBoot:{active:false},calendarResetTick(){},calendarStale:false,
      deviceChanged:false,deviceSnapshot:original,deviceBuild:'next',protectedBuild:false,
      practiceStorage:{
        getItem(){if(mode==='unreadable') throw Error('synthetic read failure');return stored;},
        setItem(key,value){ assert.equal(key,'test-only');stored=value;writes++; }
      },
      ProgressionSnapshots:{protect(storage,bytes){
        protectedBytes=bytes;
        if (mode==='during-backup') stored=replacement;
      }}
    };
    const submit=runInNewContext(source.slice(start,end)+'\ncommitDevice',context);
    let rejected=false;
    const updated=JSON.stringify({world:1,rev:8,actor:'ash'});
    try { submit(updated); }
    catch(e) {
      if(!/newer save|cannot read device storage|save on this device changed/i.test(e.message)) throw e;
      rejected=true;
    }
    const correct=mode==='control'?writes===1 && !rejected && stored===updated && protectedBytes===original:
      writes===0 && rejected && stored===(mode==='unreadable'?original:replacement);
    return {mode,correct,writes,rejected};
  }
  return ['control','deleted','unreadable','during-backup'].map(attempt);
}
if (require.main===module) {
  const args=process.argv.slice(2);
  assert(args.length===2 && args.every(s=>/^[0-9a-f]{40}$/.test(s)));
  const [before,after]=args.map(revision=>probe(execFileSync('git',['show',revision+':game/src/game.js'],
    {cwd:path.resolve(__dirname,'../../..'),encoding:'utf8',maxBuffer:8*1024*1024})));
  console.log(JSON.stringify({sources:args,before,after},null,2));
  assert(before[0].correct && before.some(row=>!row.correct) && after.every(row=>row.correct),
    'Expected a demonstrated defect and a clean correction.');
}
module.exports={probe};
