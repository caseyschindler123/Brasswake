'use strict';
// Run a custom Node diagnostic inside a standard scratch lease. Save durable
// changes in source. Keep browser profiles and downloads in BW_SCRATCH.
const path=require('node:path');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {current}=require('./managed.cjs');
const {lease}=require('./storage.cjs');
const workspace=current();
assert(workspace,'A registered project checkout is required');
assert(process.argv.length>2,'Pass a Node script, or - for stdin');
const worker=lease();
let passed=false;
try{
  const d=worker.scratch;
  const result=spawnSync(process.execPath,process.argv.slice(2),{stdio:'inherit',env:{
    ...process.env,TEMP:d,TMP:d,TMPDIR:d,BW_SCRATCH:d,BW_OUTPUT:workspace.dir,
    BW_DIST:path.join(workspace.dir,'dist')
  }});
  if(result.error)throw result.error;
  passed=result.status===0;
  process.exitCode=passed?0:result.status||1;
}finally{
  worker.finish({passed,custom:true});
}
