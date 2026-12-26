'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const os=require('node:os');
const path=require('node:path');
const fs=require('node:fs');
const {randomUUID}=require('node:crypto');
const {limits,lease,collect}=require('../storage.cjs');

function area(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'brasswake-budget-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  return path.join(root,'cache');
}
test('Long series stays bounded by age, number and bytes, with immediate profile cleanup',t=>{
  const base=area(t);
  const q={...limits,runs:4,retained:400,free:0};
  for(let n=0;n<30;n++){
    const run=lease(base,q);
    fs.writeFileSync(path.join(run.scratch,'temporary-profile'),Buffer.alloc(4096));
    run.save('image.png',Buffer.alloc(105));
    const result=run.finish({n},n%2===0);
    assert(!fs.existsSync(run.scratch));
    assert(result.size<=q.retained && result.count<=q.runs);
    if(n%2===1)assert(!fs.existsSync(path.join(run.dir,'image.png')));
  }
  assert.equal(collect(base,q,Date.now()+8*86400000).count,0);
});
test('Interrupted worker cleanup protects concurrent sessions, unrelated files and unmarked roots',t=>{
  const base=area(t);
  const q={...limits,slots:1,free:0,scratch:32};
  const owner=lease(base,q);
  const orphan=path.join(base,'run-2147483647-'+randomUUID());
  const other=path.join(base,'notes');
  fs.mkdirSync(orphan);fs.writeFileSync(other,'unrelated');
  assert.equal(collect(base,q).busy,1);
  assert(!fs.existsSync(orphan));
  assert(fs.existsSync(owner.scratch));
  assert.throws(()=>lease(base,q),/workers/);
  assert.throws(()=>owner.save('../other.png',Buffer.alloc(4)));
  fs.writeFileSync(path.join(owner.scratch,'overflow'),Buffer.alloc(33));
  assert.throws(()=>owner.guard(),/budget/);
  owner.finish({});
  assert.equal(fs.readFileSync(other,'utf8'),'unrelated');
  assert.throws(()=>collect(path.dirname(base)));
  assert.throws(()=>lease(base,{...q,free:Number.MAX_SAFE_INTEGER}),/Low disk/);
});
test('Recordings stay transient and unregistered files cannot become retained evidence',t=>{
  const base=area(t);
  const q={...limits,free:0};
  const run=lease(base,q);
  const archive=path.join(run.dir,'trace.zip');
  fs.writeFileSync(archive,'unexpected');
  assert.throws(()=>run.guard(),/Unexpected retained output/);
  assert.throws(()=>run.finish({passed:true}),/Unexpected retained output/);
  assert(!fs.existsSync(path.join(run.dir,'complete.json')));
  assert.equal(fs.readFileSync(archive,'utf8'),'unexpected');
  fs.unlinkSync(archive);
  fs.mkdirSync(path.join(run.dir,'report'));
  assert.throws(()=>run.guard(),/Unexpected retained output/);
  fs.rmdirSync(path.join(run.dir,'report'));
  fs.writeFileSync(path.join(run.scratch,'trace.zip'),'temporary');
  run.save('failure.png',Buffer.alloc(128));
  run.guard();
  const file=path.join(run.dir,'failure.png');
  fs.appendFileSync(file,'unbudgeted');
  assert.throws(()=>run.finish({passed:false},true),/Unexpected retained output/);
  fs.truncateSync(file,128);
  run.finish({passed:false},true);
  assert.deepEqual(fs.readdirSync(run.dir).sort(),['complete.json','failure.png']);
});
test('Symbolic links and junctions cannot redirect the collector',t=>{
  const base=area(t);
  collect(base);
  const outside=path.join(path.dirname(base),'outside');
  fs.mkdirSync(outside);
  fs.symlinkSync(outside,path.join(base,'run-2147483647-'+randomUUID()),'junction');
  assert.throws(()=>collect(base),/Unsafe/);
  assert(fs.existsSync(outside));
});
