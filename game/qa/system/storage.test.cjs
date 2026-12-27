'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const os=require('node:os');
const path=require('node:path');
const fs=require('node:fs');
const {randomUUID}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {limits,cache,lease,collect,report,preview,releasePreview}=require('../storage.cjs');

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
    const result=run.finish({n,passed:n%2===1},n%2===0);
    assert(!fs.existsSync(run.scratch));
    assert(result.size<=q.retained && result.count<=q.runs);
    if(n%2===1)assert(!fs.existsSync(path.join(run.dir,'image.png')));
  }
  assert.equal(collect(base,q,Date.now()+31*86400000).count,0);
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

test('Newest file sets the 72 hour cutoff, then the compact result lasts up to 30 days',t=>{
  const base=area(t), hour=3600000;
  const run=lease(base,{...limits,free:0});
  run.save('failure.png',Buffer.alloc(20));
  run.finish({passed:false},true);
  const shot=path.join(run.dir,'failure.png'), result=path.join(run.dir,'complete.json');
  const last=Date.now()+hour;
  fs.utimesSync(shot,last/1000,last/1000);
  collect(base,limits,last+72*hour-1);
  assert(fs.existsSync(shot));
  collect(base,limits,last+72*hour+1);
  assert(!fs.existsSync(shot));
  assert(fs.existsSync(result));
  collect(base,limits,last+31*24*hour);
  assert(!fs.existsSync(run.dir));
});

test('Hold, foreign, malformed and still owned results survive expiry and capacity pressure',t=>{
  const base=area(t);
  collect(base);
  for(const [name,content]of [['.keep','investigation'],['tester-notes.md','private'],['complete.json','{']]){
    const dir=path.join(base,'run-2147483647-'+randomUUID());
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir,'complete.json'),'{"passed":false}');
    fs.writeFileSync(path.join(dir,name),content);
  }
  const dir=path.join(base,'run-'+process.pid+'-'+randomUUID());
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir,'complete.json'),'{"passed":false}');
  const prior=fs.readdirSync(base);
  collect(base,{...limits,runs:0},Date.now()+40*86400000);
  assert.deepEqual(fs.readdirSync(base),prior);
});

test('An entire study and its linked or unregistered siblings stay outside expiry',t=>{
  const base=area(t);
  const q={...limits,free:0};
  assert.throws(()=>collect(path.join(path.dirname(base),'bw-playstudy-fixture')),/Protected/);
  for(const kind of ['study','extra','linked','flagged']){
    const run=lease(base,q);
    run.save('failure.png',Buffer.alloc(2));
    run.finish({passed:false,source:kind==='study'?'bw-playstudy-fixture':'qa'},true);
    const file=path.join(run.dir,'failure.png');
    if(kind==='extra')fs.writeFileSync(path.join(run.dir,'unregistered.png'),'other');
    if(kind==='linked')fs.linkSync(file,path.join(path.dirname(base),'twin'));
    if(kind==='flagged')fs.writeFileSync(path.join(run.dir,'.keep'),'investigating');
    collect(base,{...q,runs:0},Date.now()+40*86400000);
    assert(fs.existsSync(file));
    assert(fs.existsSync(path.join(run.dir,'complete.json')));
  }
});

test('An interrupted run with nested holds and links is never collected',t=>{
  const base=area(t);
  collect(base);
  const root=path.join(base,'run-2147483647-'+randomUUID(),'scratch','temp');
  fs.mkdirSync(root,{recursive:true});
  const outside=path.join(path.dirname(base),'outside');
  fs.mkdirSync(outside);
  for(const name of ['.hold','flagged.png','bw-playstudy-protected']){
    fs.writeFileSync(path.join(root,name),'protected');
    assert.equal(collect(base).held,1);
    fs.unlinkSync(path.join(root,name));
  }
  fs.symlinkSync(outside,path.join(root,'linked'),'junction');
  assert.equal(collect(base).held,1);
  assert(fs.existsSync(outside)&&fs.existsSync(root));
});

test('Investigations, approvals and study evidence survive completion and capacity pressure',t=>{
  const base=area(t);
  const holds=[{investigation:true},{approved:true},{preserve:true},{tester:true},{source:'player-study-fixture'}];
  const images=holds.map(hold=>{
    const run=lease(base,{...limits,free:0});
    run.save('image.png',Buffer.alloc(5));
    run.finish({passed:true,...hold});
    return path.join(run.dir,'image.png');
  });
  assert.equal(collect(base,{...limits,runs:0},Date.now()+40*86400000).held,holds.length);
  assert(images.every(file=>fs.existsSync(file)));
});

test('Only owner-released unchanged previews expire and a live PID always wins',t=>{
  const base=area(t), future=Date.now()+80*3600000;
  for(const kind of ['busy','held','changed','expired']){
    let dir=preview(out=>fs.writeFileSync(path.join(out,'index.html'),'demo'),base);
    if(kind!=='busy'){
      const old=dir;
      dir=path.join(base,'preview-2147483647-'+randomUUID());
      fs.renameSync(old,dir);
    }
    if(kind!=='held')releasePreview(path.basename(dir),base);
    if(kind==='changed')fs.writeFileSync(path.join(dir,'build','index.html'),'edit');
    collect(base,limits,Date.now()+70*3600000);
    assert(fs.existsSync(dir));
    collect(base,limits,future);
    assert.equal(fs.existsSync(dir),kind!=='expired');
  }
  assert.throws(()=>releasePreview('../other',base));
});

test('Packaged poses need a matching manifest and a separate hold always wins',t=>{
  const base=area(t);
  function build(out){
    const url='art/characters/weapons/forward30/hold.webp';
    fs.mkdirSync(path.join(out,path.dirname(url)),{recursive:true});
    fs.writeFileSync(path.join(out,url),'frame');
    const sha256=require('node:crypto').createHash('sha256').update('frame').digest('hex');
    fs.writeFileSync(path.join(out,'offline-manifest.json'),JSON.stringify({files:[{url,sha256}]}));
  }
  const dir=preview(build,base);
  fs.writeFileSync(path.join(dir,'build','.keep'),'claimed');
  assert.throws(()=>releasePreview(path.basename(dir),base),/Unsafe/);
  assert.throws(()=>preview(out=>fs.writeFileSync(path.join(out,'hold.webp'),'private'),base),/Protected/);
});

test('Mixed checkouts cannot adopt each other’s cache or evict a held run',t=>{
  const root=path.dirname(area(t));
  const old=path.join(root,'brasswake-qa-v1'),current=path.join(root,path.basename(cache));
  assert.equal(path.basename(cache),'brasswake-qa-v2');
  fs.mkdirSync(old);
  fs.writeFileSync(path.join(old,'.owned-by-brasswake-qa-v1'),'1');
  const prior=path.join(old,'run-2147483647-'+randomUUID());
  fs.mkdirSync(prior);
  fs.writeFileSync(path.join(prior,'complete.json'),'{"passed":true,"retainedImages":[]}');
  const future=Date.now()+40*86400000;
  assert.throws(()=>collect(old,limits,future),/Unowned/);
  assert.throws(()=>report(old,limits,future),/Unowned/);
  const run=lease(current,{...limits,free:0});
  run.finish({passed:false});
  fs.writeFileSync(path.join(run.dir,'.keep'),'review');
  collect(current,{...limits,runs:0},future);
  assert(fs.existsSync(path.join(prior,'complete.json')));
  assert(fs.existsSync(path.join(run.dir,'.keep')));
  assert(!fs.existsSync(path.join(current,'.owned-by-brasswake-qa-v1')));
  assert(!fs.existsSync(path.join(old,'.owned-by-brasswake-qa-v2')));
});

test('Review and hosted jobs upload failures from the worker cache',()=>{
  for(const job of ['deliver','examine']){
    const file=path.resolve(__dirname,'../../../.github/workflows',job+'.yml');
    assert(fs.readFileSync(file,'utf8').includes('/tmp/'+path.basename(cache)+'/run-*/failure-*.png'));
  }
});

test('Read-only report projects cleanup without creating, editing or reclaiming files',t=>{
  const base=area(t);
  assert.deepEqual(report(base).candidates,[]);
  assert(!fs.existsSync(base));
  const run=lease(base,{...limits,free:0});
  run.save('failure.png',Buffer.alloc(21));
  run.finish({passed:false},true);
  const draft=preview(out=>fs.writeFileSync(path.join(out,'index.html'),'demo'),base);
  const name='preview-2147483647-'+randomUUID();
  fs.renameSync(draft,path.join(base,name));
  releasePreview(name,base);
  const dead=path.join(base,'run-2147483647-'+randomUUID(),'scratch');
  const held=lease(base,{...limits,free:0});
  held.finish({passed:false,hold:true});
  fs.mkdirSync(dead,{recursive:true});
  fs.writeFileSync(path.join(dead,'profile'),'scratch');
  const snapshot=()=>fs.readdirSync(base,{recursive:true}).sort().map(name=>{
    const file=path.join(base,name),s=fs.lstatSync(file);
    return [name,s.ino,s.mtimeMs,s.isFile()?fs.readFileSync(file,'hex'):null];
  });
  const before=snapshot(),future=Date.now()+73*3600000;
  const noSlots=report(base,{...limits,runs:0},Date.now()+3600000);
  assert.equal(noSlots.candidates.find(c=>c.kind==='run').name,path.basename(run.dir));
  assert.equal(noSlots.heldPreviews,1);
  assert.deepEqual(snapshot(),before);
  const plan=report(base,limits,future);
  assert.deepEqual(plan.candidates.map(c=>c.kind).sort(),['images','preview','scratch']);
  assert.equal(plan.candidates.find(c=>c.kind==='images').bytes,21);
  assert.equal(plan.held,1);
  assert.equal(plan.count,1);
  assert.deepEqual(snapshot(),before);
  const actual=collect(base,limits,future);
  assert.equal(actual.count,plan.count);
  assert.equal(actual.size,plan.size);
  assert.equal(actual.previews,1);
  assert(!fs.existsSync(dead)&&!fs.existsSync(path.join(run.dir,'failure.png')));
  assert(fs.existsSync(path.join(held.dir,'complete.json')));
});

test('CLI report never initializes an absent cache or cleans abandoned scratch',t=>{
  const root=path.dirname(area(t)),qa=path.join(root,'game','qa');
  fs.mkdirSync(qa,{recursive:true});
  for(const file of ['storage.cjs','worktrees.cjs','package.cjs','site.cjs','managed.cjs'])
    fs.copyFileSync(path.join(__dirname,'..',file),path.join(qa,file));
  const read=()=>JSON.parse(execFileSync(process.execPath,['storage.cjs','report'],{
    cwd:qa,env:{...process.env,TEMP:root,TMP:root,TMPDIR:root},encoding:'utf8'
  }));
  assert.equal(read().registrationState,'unavailable');
  execFileSync('git',['init','-q'],{cwd:root});
  const first=read();
  assert.equal(first.registrationState,'available');
  assert.deepEqual(first.registrations,[]);
  assert(!fs.existsSync(first.cache));
  collect(first.cache);
  const abandoned=path.join(first.cache,'run-2147483647-'+randomUUID());
  fs.mkdirSync(abandoned);
  assert.equal(read().candidates[0].name,path.basename(abandoned));
  assert(fs.existsSync(abandoned));
});
