'use strict';
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {project,reviewDue,registrationReport}=require('../worktrees.cjs');
const {validateClosure}=require('../release.cjs');
const {digest}=require('../package.cjs');

test('Importing the release proof has no Git checkout dependency',()=>{
  const script="const {validateClosure}=require('./release.cjs');require('node:assert/strict').equal(typeof validateClosure,'function')";
  execFileSync(process.execPath,['-e',script],{cwd:path.join(__dirname,'..'),stdio:'pipe',
    env:{...process.env,GIT_DIR:path.join(__dirname,'worktrees.test.cjs')}});
});

const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:'pipe'}).trim();
function setup(t){
  const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'bw-retire-test-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true,maxRetries:3}));
  git(root,'init','-q','-b','main');
  for(const [key,value] of Object.entries({'user.name':'Test','user.email':'test@example.invalid',
    'commit.gpgsign':'false','core.autocrlf':'false','core.hooksPath':path.join(root,'absent')}))git(root,'config',key,value);
  fs.writeFileSync(path.join(root,'.gitignore'),'work/\nignored/\n');
  fs.mkdirSync(path.join(root,'src'));
  fs.writeFileSync(path.join(root,'src','file'),'base');
  git(root,'add','.');
  git(root,'commit','-qm','base');
  const base=git(root,'rev-parse','HEAD');
  git(root,'update-ref','refs/remotes/origin/main',base);
  const key='demo';
  const job=project(root,key);
  const ledger=path.join(root,'.git','brasswake-delivery','temporary','project-'+key);
  async function start(){
    const w=await job.open(base);
    const file=path.join(w.path,'src','file');
    fs.writeFileSync(file,'delivered');
    git(w.path,'commit','-qam','feature');
    const tip=git(w.path,'rev-parse','HEAD');
    const note={guide:'unchanged',summary:'Restores an existing documented rule'};
    return {...w,file,tip,release:()=>job.handoff(w.id,tip,note),
      proof:()=>({source:tip,main:tip,delivery:'11',htmlSha256:digest('game')})};
  }
  return {root,base,key,job,ledger,start};
}
test('pinned game projects refuse new trees before allocation and a separate record key can finish',async t=>{
  const {root,base,key,job,ledger}=setup(t);
  const state=path.join(root,'.git','brasswake-delivery');
  const queue=require('../studio.cjs').store(state);
  queue.edit(s=>{
    s.items.push({id:key,stage:'selected'});
    s.batch={ids:[key],source:base,phase:'verifying'};
  });
  await assert.rejects(job.open(base),/separate.*finish/i);
  assert.deepEqual(fs.readdirSync(ledger),[]);
  assert(!fs.existsSync(path.join(root,'work','bw-disposable')));
  const docs=project(root,'demo-record');
  const w=await docs.open(base);
  const folder=path.join(w.path,'game','docs');
  fs.mkdirSync(folder,{recursive:true});
  fs.writeFileSync(path.join(folder,'RELEASE_HISTORY.md'),'Verified publication\n');
  git(w.path,'add','game/docs');
  git(w.path,'commit','-qm','release record');
  const tip=git(w.path,'rev-parse','HEAD');
  git(root,'merge','--no-ff','-m','merge docs',tip);
  const main=git(root,'rev-parse','HEAD');
  const closed=await docs.finish(w.id,tip,{guide:'unchanged',summary:'Release history only'},()=>({main,live:base}));
  assert(!closed.outstanding);
  assert(!fs.existsSync(w.path));
  assert.equal(queue.read().batch.source,base);
});

async function heldRecord(t,extra){
  const {root,base,job,ledger}=setup(t);
  const w=await job.open(base);
  const folder=path.join(w.path,'game','docs');
  fs.mkdirSync(path.join(folder,'plans'),{recursive:true});
  fs.writeFileSync(path.join(folder,'RELEASE_HISTORY.md'),'Verified publication\n');
  fs.writeFileSync(path.join(folder,'plans','demo.md'),'Complete\n');
  if(extra)fs.appendFileSync(path.join(w.path,'src','file'),'unrelated');
  git(w.path,'add','.');
  git(w.path,'commit','-qm','record release');
  const tip=git(w.path,'rev-parse','HEAD');
  git(root,'merge','--no-ff','-m','merge docs',tip);
  const main=git(root,'rev-parse','HEAD');
  await job.handoff(w.id,tip,{guide:'unchanged',summary:'Only the plan and public record changed'});
  const held=await job.close(()=>({source:base,main,delivery:'11',htmlSha256:digest('game')}));
  assert(held.outstanding);
  assert(!fs.existsSync(path.join(ledger,w.id+'.verified')));
  const finish=(expected=tip)=>job.finishRecord(w.id,expected,()=>({main,live:base}));
  return {root,w,ledger,tip,finish};
}

test('an explicitly reviewed record merge can retire without changing the original game receipt',async t=>{
  const {w,ledger,tip,finish}=await heldRecord(t);
  const original=fs.readFileSync(path.join(ledger,'closure'));
  await assert.rejects(finish('a'.repeat(40)));
  const extra=path.join(w.path,'unexpected.txt');
  fs.writeFileSync(extra,'keep');
  assert((await finish()).outstanding);
  assert(fs.existsSync(extra));
  fs.unlinkSync(extra);
  const result=await finish();
  assert.equal(result.results[0].status,'retired');
  assert.equal(result.source,tip);
  assert(!fs.existsSync(w.path));
  assert.deepEqual(fs.readFileSync(path.join(ledger,'closure')),original);
  assert(!fs.existsSync(path.join(ledger,w.id+'.verified')));
});

test('release record recovery refuses other files and damaged original proof',async t=>{
  const mixed=await heldRecord(t,true);
  await assert.rejects(mixed.finish(),/release history and plans/i);
  assert(fs.existsSync(mixed.w.path));
  const damaged=await heldRecord(t);
  fs.appendFileSync(path.join(damaged.ledger,'closure'),'bad receipt');
  await assert.rejects(damaged.finish());
  assert(fs.existsSync(damaged.w.path));
});

test('72 hours without a handoff triggers a review only',async t=>{
  const {root,base,key,job}=setup(t);
  const w=await job.open(base);
  const receipts=path.join(root,'.git','brasswake-delivery','temporary');
  fs.symlinkSync(root,path.join(receipts,'project-playtest-fixture'),'junction');
  fs.symlinkSync(root,path.join(receipts,'project-player-study-fixture'),'junction');
  assert.deepEqual(reviewDue(root,Date.now()+71*3600000),[]);
  assert.deepEqual(reviewDue(root,Date.now()+73*3600000),[{project:key,id:w.id}]);
  const report=()=>registrationReport(root,Date.now()+73*3600000);
  assert.deepEqual(report().registrations.map(x=>x.status),['owner-active']);
  assert.throws(()=>project(root,'gameplay-tester'),/Protected/);
  assert.equal(git(w.path,'rev-parse','HEAD'),base);
  await job.handoff(w.id,base,{guide:'unchanged',summary:'No change to existing behavior'});
  assert.equal(report().registrations[0].status,'released');
  assert.deepEqual(reviewDue(root,Date.now()+71*3600000),[]);
  const ledger=path.join(receipts,'project-'+key);
  fs.mkdirSync(path.join(ledger,'busy'));
  assert.equal(report().registrations[0].status,'busy');
  assert.deepEqual(reviewDue(root,Date.now()+73*3600000),[]);
  fs.rmdirSync(path.join(ledger,'busy'));
  fs.writeFileSync(path.join(ledger,w.id+'.retired'),'retired');
  assert.deepEqual(reviewDue(root,Date.now()+73*3600000),[]);
});

test('Lasting documentation must be tracked in the exact tip, or explain why existing guidance stands',async t=>{
  const {start,job}=setup(t);
  const w=await start();
  for(const evidence of [undefined,{}, {guide:'unchanged',summary:'todo'},
    {guide:'../README.md',summary:'Escape into the parent checkout'},
    {guide:'game/docs/absent.md',summary:'A file that does not exist'},
    {guide:'game/docs/plans/draft.md',summary:'A proposal alone cannot own current guidance'}]){
    await assert.rejects(job.handoff(w.id,w.tip,evidence),/reference|summary/i);
  }
  assert(fs.existsSync(w.file));
});

test('Finishing integrated documentation retires only that ID, without a game delivery',async t=>{
  const {root,base,job,ledger}=setup(t);
  const w=await job.open(base),other=await job.open(base);
  const note={guide:'game/docs/guide.md',summary:'Explain how to check the map legend'};
  fs.mkdirSync(path.join(w.path,'game','docs'),{recursive:true});
  fs.writeFileSync(path.join(w.path,note.guide),'# Map\nUse the legend.\n');
  git(w.path,'add',note.guide);
  git(w.path,'commit','-qm','guide');
  const tip=git(w.path,'rev-parse','HEAD');
  const close=()=>job.finish(w.id,tip,note,async()=>({main:tip,live:base}));
  await assert.rejects(close());
  assert(fs.existsSync(w.path));
  git(root,'merge','--ff-only',tip);
  await assert.rejects(job.finish(w.id,tip,note,async()=>({main:base,live:base})));
  await assert.rejects(job.finish(w.id,tip,note,async()=>{throw Error('verification failed');}),/verification failed/);
  fs.writeFileSync(path.join(w.path,'keep'),'private');
  await assert.rejects(close(),/Dirty/);
  assert(fs.existsSync(w.path));
  fs.unlinkSync(path.join(w.path,'keep'));
  const result=await close();
  assert(!result.outstanding);
  assert(!fs.existsSync(w.path)&&fs.existsSync(other.path));
  assert.equal(git(root,'rev-parse',w.branch),tip);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(ledger,w.id+'.retired'))).reference,note);
  assert.equal((await close()).results[0].status,'already retired');
});

test('A changed guide needs handoff evidence and survives a revert until reviewed',async t=>{
  const {root,base,job}=setup(t);
  const w=await job.open(base);
  const guide='game/docs/fitting.md';
  fs.mkdirSync(path.join(w.path,'game','docs'),{recursive:true});
  fs.writeFileSync(path.join(w.path,guide),'Grip at the measured socket.');
  git(w.path,'add',guide);
  git(w.path,'commit','-qm','record fit');
  const tip=git(w.path,'rev-parse','HEAD');
  git(root,'merge','--ff-only',tip);
  const summary='Record the measured socket for the grip';
  await assert.rejects(job.finish(w.id,tip,{guide:'unchanged',summary},
    async()=>({main:tip,live:base})),/changed guide/i);
  await assert.rejects(job.handoff(w.id,tip,{guide:'unchanged',summary}),/changed guide/i);
  await job.handoff(w.id,tip,{guide,summary});
  fs.writeFileSync(path.join(root,guide),'Old fitting notes.');
  git(root,'commit','-qam','undo measurements');
  const result=await job.close(()=>({source:tip,main:git(root,'rev-parse','HEAD'),delivery:'11',htmlSha256:digest('game')}));
  assert(result.outstanding&&fs.existsSync(w.path));
  assert.match(result.results[0].reason,/Integrated reference differs/);
});

test('A game change cannot use the documentation and tooling shortcut',async t=>{
  const {root,base,job}=setup(t);
  const w=await job.open(base);
  fs.mkdirSync(path.join(w.path,'game','src'),{recursive:true});
  fs.writeFileSync(path.join(w.path,'game','src','file.js'),'newGame()');
  git(w.path,'add','game/src/file.js');
  git(w.path,'commit','-qm','game');
  const tip=git(w.path,'rev-parse','HEAD');
  git(root,'merge','--ff-only',tip);
  await assert.rejects(job.finish(w.id,tip,{guide:'unchanged',summary:'No new instructions required'},
    async()=>({main:tip,live:base})),/delivery/);
  assert(fs.existsSync(w.path));
});

test('Delivery proof binds public receipt, exact run, all profiles, live bytes and current closure record',()=>{
  const source='a'.repeat(40);
  const html='game';
  const hash=digest(html);
  const evidence={source,delivery:'123',html,receipt:{commit:source,htmlSha256:hash},
    record:{id:123,event:'workflow_dispatch',path:'.github/workflows/deliver.yml',head_branch:'main',
      head_sha:source,head_repository:{full_name:'caseyschindler123/Brasswake'},status:'completed',conclusion:'success'},
    history:'## Current\n'+source+' [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/123) '+hash,
    jobs:['prepare','publish','hosted (phone-chromium)','hosted (desktop-chromium)','hosted (phone-webkit)']
      .map(name=>({name,status:'completed',conclusion:'success'}))};
  validateClosure(evidence);
  for(const corrupt of [
    x=>x.record.id++,x=>x.record.head_sha='b'.repeat(40),x=>x.record.path='.github/workflows/examine.yml',
    x=>x.record.head_branch='other',x=>x.record.head_repository.full_name='other',
    x=>x.record.status='in_progress',x=>x.record.conclusion='failure',x=>x.jobs.pop(),
    x=>x.jobs[1].conclusion='skipped',x=>x.jobs[2].name=x.jobs[3].name,x=>x.html+='!',
    x=>x.receipt.commit='b'.repeat(40),x=>x.history='## Later\n'+x.history,x=>x.delivery='12']){
    const wrong=structuredClone(evidence);
    corrupt(wrong);
    assert.throws(()=>validateClosure(wrong));
  }
});
test('Verified closure removes only its released tree, preserves source, and safely repeats',async t=>{
  const {root,job,start,base}=setup(t);
  const w=await start();
  const other=await project(root,'other').open(base);
  const unrelated=path.join(root,'work','unmanaged');
  git(root,'worktree','add','-q','--detach',unrelated,base);
  git(root,'merge','--ff-only',w.tip);
  assert((await job.close(w.proof)).outstanding,'Active creator must be protected');
  await w.release();
  await assert.rejects(job.close(()=>{throw Error('Hosted checks incomplete');}));
  assert(fs.existsSync(w.path));
  const report=await job.close(w.proof);
  assert.deepEqual(report.results,[{id:w.id,status:'retired'}]);
  assert(!report.outstanding&&!fs.existsSync(w.path));
  assert.equal(git(root,'rev-parse','refs/heads/'+w.branch),w.tip);
  assert.equal(git(root,'show',w.tip+':src/file'),'delivered');
  assert(fs.existsSync(other.path)&&fs.existsSync(unrelated)&&fs.existsSync(root));
  assert.equal((await job.close(w.proof)).results[0].status,'already retired');
  fs.mkdirSync(w.path);
  assert((await job.close(w.proof)).outstanding);
  assert(fs.existsSync(w.path));
});
test('A verified lock survives release turnover and only the exact released ID can retire',async t=>{
  const {root,job,start,ledger,base}=setup(t);
  const w=await start(),late=await job.open(base);
  const verified=path.join(ledger,w.id+'.verified');
  git(root,'merge','--ff-only',w.tip);
  await w.release();
  git(root,'worktree','lock',w.path);
  await assert.rejects(job.close(()=>{throw Error('Incomplete delivery');}),/Incomplete/);
  assert(!fs.existsSync(verified)&&!fs.existsSync(path.join(ledger,'closure')));
  const first=await job.close(w.proof);
  assert(first.outstanding&&first.results.every(r=>r.status==='held'));
  const saved=fs.readFileSync(verified,'utf8');
  assert.equal(registrationReport(root).registrations.find(r=>r.id===w.id).status,'verified');
  assert(!fs.existsSync(path.join(ledger,late.id+'.verified')));
  await assert.rejects(job.open(base),/closed/i);
  await job.handoff(late.id,base,{guide:'unchanged',summary:'No change to existing behavior'});
  git(root,'commit','--allow-empty','-qm','another delivery');
  const main=git(root,'rev-parse','HEAD'),current=()=>({main});
  assert((await job.close(()=>({...w.proof(),source:main,main,delivery:'22'}))).outstanding);
  assert.equal(fs.readFileSync(verified,'utf8'),saved);
  assert(!fs.existsSync(path.join(ledger,late.id+'.verified')));
  assert((await job.retire(late.id,current)).outstanding);
  assert.equal(registrationReport(root).registrations.find(r=>r.id===late.id).status,'review');
  assert((await job.retire(w.id,current)).outstanding);
  git(root,'worktree','unlock',w.path);
  const hold=path.join(root,'.git','brasswake-delivery','hold');
  fs.writeFileSync(hold,'paused');
  await assert.rejects(job.retire(w.id,current),/held/);
  fs.unlinkSync(hold);
  await assert.rejects(job.retire(w.id,()=>({main:base})),/moved/i);
  assert(fs.existsSync(w.file));
  const result=await job.retire(w.id,current);
  assert.deepEqual(result.results,[{id:w.id,status:'retired'}]);
  const evidence=JSON.parse(fs.readFileSync(path.join(ledger,w.id+'.retired')));
  assert.equal(evidence.source,w.tip);
  assert.equal(evidence.delivery,'11');
  assert.equal(evidence.main,w.tip);
  assert.equal(evidence.retiredAtMain,main);
  assert.equal(git(root,'rev-parse',w.branch),w.tip);
  assert(!fs.existsSync(w.path)&&fs.existsSync(late.path));
  assert.equal((await job.retire(w.id,current)).results[0].status,'already retired');
  fs.mkdirSync(w.path);
  assert((await job.retire(w.id,current)).outstanding);
  assert(fs.existsSync(w.path));
});

// Replacing a receipt can change its file identity on Windows even when
// the original is renamed back. Never use a tampered ledger to test a
// different refusal reason. Each case must reach the intended safeguard.
async function deferredRemoval(t){
  const {root,job,ledger,base}=setup(t);
  const w=await job.open(base),guide='game/docs/guide.md';
  fs.mkdirSync(path.join(w.path,'game/docs'),{recursive:true});
  fs.writeFileSync(path.join(w.path,guide),'Current policy');
  git(w.path,'add',guide);
  git(w.path,'commit','-qm','guide');
  const tip=git(w.path,'rev-parse','HEAD');
  git(root,'merge','--ff-only',tip);
  await job.handoff(w.id,tip,{guide,summary:'Record the current policy'});
  const proof={source:tip,main:tip,delivery:'123',htmlSha256:digest('game')};
  const pathOf=kind=>path.join(ledger,w.id+'.'+kind);
  const draft=path.join(w.path,'draft');
  fs.writeFileSync(draft,'hold');
  assert((await job.close(()=>({...proof,htmlSha256:''}))).outstanding);
  assert(!fs.existsSync(pathOf('verified'))&&!fs.existsSync(path.join(ledger,'closure')));
  assert((await job.close(()=>proof)).outstanding);
  const held=async reason=>{
    const result=await job.retire(w.id,()=>({main:git(root,'rev-parse','HEAD')}));
    assert(result.outstanding);
    assert.match(result.results[0].reason,reason);
    assert(fs.existsSync(w.path)&&!fs.existsSync(pathOf('retiring')));
  };
  await held(/Dirty/);
  fs.unlinkSync(draft);
  return {root,base,guide,pathOf,held};
}

test('A damaged proof, dirty tree or unknown project state holds a deferred removal',async t=>{
  const {root,pathOf,held}=await deferredRemoval(t);
  fs.writeFileSync(pathOf('hold'),'needs review');
  assert.equal(registrationReport(root).registrations[0].status,'review');
  await held(/Unknown project state/);
  fs.unlinkSync(pathOf('hold'));
});

for(const kind of ['verified','opened','released','intent']){
  test('A missing or replaced '+kind+' receipt holds a deferred removal',async t=>{
    const {root,pathOf,held}=await deferredRemoval(t);
    const file=pathOf(kind),saved=path.join(root,'saved-'+kind);
    fs.renameSync(file,saved);
    await held(/ENOENT|No verified|Owner still active/);
    if(kind==='verified'){
      const data=JSON.parse(fs.readFileSync(saved));
      data.proof.delivery='456';
      fs.writeFileSync(file,JSON.stringify(data));
      await held(/Damaged/);
    }else{
      fs.copyFileSync(saved,file);
      await held(/Changed closure/);
    }
    fs.unlinkSync(file);
    fs.renameSync(saved,file);
  });
}

test('A changed current guide or missing integration holds a deferred removal',async t=>{
  const {root,base,guide,held}=await deferredRemoval(t);
  fs.writeFileSync(path.join(root,guide),'Later policy');
  git(root,'commit','-qam','change policy');
  await held(/Integrated reference differs/);
  git(root,'checkout','--detach',base);
  await held(/merge-base/);
});

test('A verified game delivery cannot absorb a later unintegrated workspace',async t=>{
  const {job,base,start,ledger}=setup(t);
  const w=await start();
  await w.release();
  assert((await job.close(()=>({...w.proof(),source:base,main:base}))).outstanding);
  assert(!fs.existsSync(path.join(ledger,w.id+'.verified')));
  assert(fs.existsSync(w.path));
});

test('Reject dirty, hidden, ignored, replaced and extra paths even after handoff',async t=>{
  const {root,job,start}=setup(t);
  const w=await start();
  git(root,'merge','--ff-only',w.tip);
  await w.release();
  const held=async()=>{
    assert((await job.close(w.proof)).outstanding);
    assert(fs.existsSync(w.path));
  };
  fs.writeFileSync(w.file,'draft');
  await held();
  git(w.path,'update-index','--assume-unchanged','src/file');
  await held();
  git(w.path,'update-index','--no-assume-unchanged','src/file');
  git(w.path,'add','src/file');
  await held();
  git(w.path,'restore','--staged','--worktree','src/file');
  for(const name of ['draft','ignored']){
    const dir=path.join(w.path,name);
    fs.mkdirSync(dir);
    await held();
    fs.writeFileSync(path.join(dir,'private'),'preserve');
    await held();
    assert.equal(fs.readFileSync(path.join(dir,'private'),'utf8'),'preserve');
    fs.unlinkSync(path.join(dir,'private'));
    fs.rmdirSync(dir);
  }
  const ref=path.join(root,'keep');
  fs.linkSync(w.file,ref);
  await held();
  fs.unlinkSync(ref);
  const dir=path.dirname(w.file);
  const outside=path.join(root,'other');
  fs.renameSync(dir,outside);
  fs.symlinkSync(outside,dir,'junction');
  await held();
  assert.equal(fs.readFileSync(path.join(outside,'file'),'utf8'),'delivered');
  fs.unlinkSync(dir);
  fs.renameSync(outside,dir);
  const moved=path.join(root,'moved');
  fs.renameSync(w.path,moved);
  fs.symlinkSync(moved,w.path,'junction');
  await held();
  fs.unlinkSync(w.path);
  fs.mkdirSync(w.path);
  fs.copyFileSync(path.join(moved,'.git'),path.join(w.path,'.git'));
  await held();
  assert(fs.existsSync(path.join(moved,'src','file')));
});
test('Reject locks, nested checkouts, unknown owners and unintegrated or moved heads',async t=>{
  const {root,job,start,base}=setup(t);
  const w=await start();
  await assert.rejects(project(root,'other').handoff(w.id,w.tip));
  await assert.rejects(job.handoff('../escape',w.tip));
  assert.throws(()=>project(root,'../escape'));
  await assert.rejects(job.handoff(w.id,base));
  await w.release();
  assert((await job.close(()=>({source:base,main:base}))).outstanding);
  assert((await job.close(()=>({...w.proof(),main:base}))).outstanding);
  git(root,'merge','--ff-only',w.tip);
  git(root,'worktree','lock',w.path);
  assert((await job.close(w.proof)).outstanding);
  git(root,'worktree','unlock',w.path);
  const nested=path.join(w.path,'ignored','nested');
  git(root,'worktree','add','-q','--detach',nested,base);
  assert((await job.close(w.proof)).outstanding);
  assert(fs.existsSync(nested));
  git(root,'worktree','remove',nested);
  git(w.path,'commit','--allow-empty','-qm','new work');
  assert((await job.close(w.proof)).outstanding);
  assert(fs.existsSync(w.file));
});
test('An unknown project or missing recovery blob cannot authorize removal',async t=>{
  const {job,start,root}=setup(t);
  const w=await start();
  git(root,'merge','--ff-only',w.tip);
  await w.release();
  await assert.rejects(project(root,'typo').close(w.proof),/No registrations/);
  const blob=git(root,'rev-parse',w.tip+':src/file');
  const loose=path.join(root,'.git','objects',blob.slice(0,2),blob.slice(2));
  fs.renameSync(loose,loose+'.unavailable');
  assert((await job.close(w.proof)).outstanding);
  assert.equal(fs.readFileSync(w.file,'utf8'),'delivered');
});
test('A competing operation, a deployment hold or interrupted removal cannot delete a checkout',async t=>{
  const {job,start,ledger,root}=setup(t);
  const w=await start();
  git(root,'merge','--ff-only',w.tip);
  await w.release();
  const hold=path.join(root,'.git','brasswake-delivery','hold');
  await assert.rejects(job.close(async()=>{
    await assert.rejects(job.close(w.proof),/Concurrent/);
    fs.writeFileSync(hold,'paused');
    return w.proof();
  }),/held/);
  fs.unlinkSync(hold);
  fs.writeFileSync(path.join(ledger,w.id+'.retiring'),'interrupted');
  assert((await job.close(w.proof)).outstanding);
  assert.equal(registrationReport(root).registrations[0].status,'interrupted');
  fs.mkdirSync(path.join(ledger,'busy'));
  await assert.rejects(job.close(w.proof),/interrupted/);
  assert(fs.existsSync(w.file));
});

test('Local release CLI closes a recorded delivery and reports held work without contacting GitHub',async t=>{
  const {root,base}=setup(t);
  // Use a repository-root control so Git resolves the same document paths as production.
  const qa=path.join(root,'game','qa');
  fs.appendFileSync(path.join(root,'.git','info','exclude'),'\n/game/qa/\n');
  fs.mkdirSync(qa,{recursive:true});
  for(const name of ['release','package','worktrees','studio','proof','browser','storage','site','docs','links','managed','cleanup']){
    fs.copyFileSync(path.join(__dirname,'..',name+'.cjs'),path.join(qa,name+'.cjs'));
  }
  const stub=path.join(qa,'local.cjs');
  fs.writeFileSync(stub,[
    "const cp=require('node:child_process'),real=cp.execFileSync;",
    "const {TIP,MAIN,HTML}=process.env;",
    "const repo='caseyschindler123/Brasswake';",
    "global.fetch=async url=>new Response(url.includes('release.json')?JSON.stringify({commit:TIP,htmlSha256:HTML}):'game');",
    "cp.execFileSync=(cmd,args,opts)=>{",
    " if(cmd==='git'&&args[0]==='ls-remote')return MAIN+'\\trefs/heads/main';",
    " if(cmd==='git'&&args[0]==='remote')return 'https://github.com/'+repo+'.git';",
    " if(cmd==='git'&&!args.includes('push'))return real(cmd,args,opts);",
    " if(cmd==='gh'&&args[0]==='api')return JSON.stringify({id:123,head_sha:TIP,head_repository:{full_name:repo},",
    "   head_branch:'main',event:'workflow_dispatch',path:'.github/workflows/deliver.yml',status:'completed',conclusion:'success'});",
    " if(cmd==='gh'&&args[0]==='run'&&args[1]==='view')return JSON.stringify({jobs:",
    "   ['prepare','publish','hosted (phone-chromium)','hosted (desktop-chromium)','hosted (phone-webkit)']",
    "   .map(name=>({name,status:'completed',conclusion:'success'}))});",
    " throw Error('Unexpected command');",
    "};"
  ].join('\n'));
  const env={...process.env,MAIN:base,HTML:digest('game')};
  function invoke(...args){
    const result=require('node:child_process').spawnSync(process.execPath,
      ['--require',stub,path.join(qa,'release.cjs'),...args],{cwd:root,encoding:'utf8',env});
    assert([0,2].includes(result.status),result.stderr);
    return {code:result.status,output:JSON.parse(result.stdout)};
  }
  const plan=guide=>'# Technical work\n## Handoff\nReference '+guide+'\nOpen issues none\nReady to retire\n';
  const local=invoke('open','notes').output;
  assert.equal(local.plan,path.join(local.output,'plan.md'));
  fs.writeFileSync(local.plan,plan('game/docs/guide.md'));
  const profileCache=path.join(local.output,'brasswake-qa-v2');
  require('../storage.cjs').collect(profileCache);
  const checked=path.join(profileCache,'run-2147483647-'+require('node:crypto').randomUUID());
  fs.mkdirSync(checked);
  fs.writeFileSync(path.join(checked,'complete.json'),JSON.stringify({passed:true,retainedImages:[]}));
  const folder=path.join(local.path,'game','docs');
  fs.mkdirSync(folder,{recursive:true});
  fs.writeFileSync(path.join(folder,'guide.md'),'# Guide\nThe reference is in main.\n');
  git(local.path,'add','game/docs/guide.md');
  git(local.path,'commit','-qm','record durable note');
  const integrated=git(local.path,'rev-parse','HEAD');
  git(root,'merge','--ff-only',integrated);
  env.TIP=base;
  const finished=invoke('finish','notes',local.id,integrated,'game/docs/guide.md','Record the durable reference in main');
  assert.equal(finished.output.results[0].status,'retired');
  assert(!fs.existsSync(local.path));
  assert.equal(finished.code,0);
  assert.equal(finished.output.cleanup.held.length,0);
  assert.equal(finished.output.cleanup.plans,1);
  assert(!fs.existsSync(local.output));
  const first=invoke('open','demo').output;
  assert.equal(first.base,integrated);
  const second=invoke('open','demo').output;
  fs.writeFileSync(first.plan,plan('unchanged'));
  fs.writeFileSync(second.plan,'Still active');
  const deferred=invoke('open','demo').output;
  invoke('handoff','demo',deferred.id,deferred.base,'unchanged','Integration reference already covers this unchanged copy');
  git(root,'worktree','lock',deferred.path);
  fs.writeFileSync(path.join(first.path,'src','file'),'ship');
  git(first.path,'commit','-qam','implement');
  env.TIP=git(first.path,'rev-parse','HEAD');
  invoke('handoff','demo',first.id,env.TIP,'unchanged','Existing guide already covers this restoration');
  assert(fs.existsSync(first.plan));
  git(root,'merge','--ff-only',env.TIP);
  fs.mkdirSync(path.join(root,'game','docs'),{recursive:true});
  fs.writeFileSync(path.join(root,'game','docs','RELEASE_HISTORY.md'),
    '## Release\n'+env.TIP+' [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/123) '+env.HTML);
  git(root,'add','game/docs/RELEASE_HISTORY.md');
  git(root,'commit','-qm','record');
  env.MAIN=git(root,'rev-parse','HEAD');
  const result=invoke('close',env.TIP,'123','demo');
  assert.equal(result.code,2);
  assert(result.output.outstanding);
  assert(!fs.existsSync(first.path)&&fs.existsSync(second.path));
  assert.equal(result.output.cleanup.plans,1);
  assert(!fs.existsSync(first.plan)&&fs.existsSync(second.plan));
  assert.equal(result.output.results.find(r=>r.id===second.id).status,'held');
  assert.equal(result.output.results.find(r=>r.id===deferred.id).status,'held');
  assert.equal(invoke('retire','demo',second.id).code,2);
  assert.equal(invoke('retire','demo',deferred.id).code,2);
  git(root,'worktree','unlock',deferred.path);
  const original=env.TIP;
  git(root,'commit','--allow-empty','-qm','later work');
  env.MAIN=git(root,'rev-parse','HEAD');
  env.TIP=env.MAIN;
  const recovered=invoke('retire','demo',deferred.id);
  assert.equal(recovered.output.results[0].status,'retired');
  assert(!fs.existsSync(deferred.path)&&fs.existsSync(second.path));
  assert.equal(git(root,'branch','--list',first.branch),'');
  assert.equal(git(root,'merge-base',original,'main'),original);
  assert.equal(recovered.output.source,original);

  // A prior operator mistakenly opened the release note with the game key.
  git(root,'update-ref','refs/remotes/origin/main',env.MAIN);
  const record=invoke('open','old-game').output;
  fs.writeFileSync(path.join(record.path,'game','docs','RELEASE_HISTORY.md'),
    '## Release\n'+env.TIP+' [Delivery](https://github.com/caseyschindler123/Brasswake/actions/runs/123) '+env.HTML);
  git(record.path,'commit','-qam','record only');
  const recordTip=git(record.path,'rev-parse','HEAD');
  invoke('handoff','old-game',record.id,recordTip,'unchanged','Release history only');
  git(root,'merge','--no-ff','-m','merge record',recordTip);
  env.MAIN=git(root,'rev-parse','HEAD');
  assert.equal(invoke('close',env.TIP,'123','old-game').code,2);
  assert.equal(invoke('retire','old-game',record.id).code,2);
  assert(fs.existsSync(record.path));
  const finishedRecord=invoke('finish-record','old-game',record.id,recordTip);
  assert.equal(finishedRecord.code,0);
  assert.equal(finishedRecord.output.cleanup.held.length,0);
  assert(!fs.existsSync(record.path)&&!fs.existsSync(record.output));
  assert.equal(git(root,'branch','--list',record.branch),'');
});

async function releasedSparseDefaults(t){
  const {root,start,job}=setup(t);
  git(root,'config','extensions.worktreeConfig','true');
  const w=await start();
  const config=path.join(root,'.git','worktrees',w.id,'config.worktree');
  const standard='[core]\n\tsparseCheckout = false\n\tsparseCheckoutCone = false\n[index]\n\tsparse = false\n';
  fs.writeFileSync(config,standard);
  git(root,'merge','--ff-only',w.tip);
  await w.release();
  return {root,job,w,config,standard};
}

test('Accept only the disabled sparse defaults and hold changes or links after owner release',async t=>{
  const {root,job,w,config,standard}=await releasedSparseDefaults(t);
  for(const changed of [standard+'# keep\n',standard.replace('false','true'),standard+'[include]\n\tpath = extra\n']){
    fs.writeFileSync(config,changed);
    assert((await job.close(w.proof)).outstanding);
    assert(fs.existsSync(w.path));
  }
  fs.writeFileSync(config,standard);
  const outside=path.join(root,'config-twin');
  fs.linkSync(config,outside);
  assert((await job.close(w.proof)).outstanding);
  fs.unlinkSync(outside);
  const saved=path.join(root,'saved-config');
  fs.renameSync(config,saved);
  assert((await job.close(w.proof)).outstanding);
  fs.renameSync(saved,config);
  const result=await job.close(w.proof);
  assert(!result.outstanding,JSON.stringify(result.results));
  assert(!fs.existsSync(w.path));
  assert.equal(git(root,'rev-parse','refs/heads/'+w.branch),w.tip);
});

// As with the receipt cases above, replacing a pathname on Windows can
// change the restored file's identity. Give that refusal its own fixture.
test('An identical copy of the released sparse defaults cannot authorize removal',async t=>{
  const {root,job,w,config,standard}=await releasedSparseDefaults(t);
  fs.renameSync(config,path.join(root,'saved-config'));
  fs.writeFileSync(config,standard);
  const result=await job.close(w.proof);
  assert(result.outstanding);
  assert.match(result.results[0].reason,/Worktree configuration changed since handoff/);
  assert(fs.existsSync(w.path));
});

test('Cleanup requires verified retirement and checks changes, unknown files and protections by class',async t=>{
  const {root,base,job}=setup(t);
  const {cleanup,finish}=require('../cleanup.cjs');
  const w=await job.open(base);
  const shot=path.join(w.output,'shots','view.png'),keep=path.join(w.output,'shots','approved.png');
  const script=path.join(w.output,'scripts','case.js'),log=path.join(w.output,'logs','test.log');
  const ordinary=path.join(w.output,'shots','obsolete.png');
  for(const f of [shot,ordinary,keep,script,log])fs.writeFileSync(f,'first');
  await job.handoff(w.id,base,{guide:'unchanged',summary:'No changes to current guidance'});
  assert(cleanup(root,w.id).held.length);
  assert(fs.existsSync(shot)&&fs.existsSync(script));
  fs.writeFileSync(shot,'other');
  const proof={source:base,main:base,delivery:'11',htmlSha256:digest('game')};
  const result=finish(root,await job.close(()=>proof));
  assert(result.outstanding);
  assert.equal(result.cleanup.worktrees,1);
  assert.equal(result.cleanup.branches,1);
  assert.equal(result.cleanup.pending.length,1);
  assert(result.cleanup.held.some(x=>x.reason.includes('File changed')));
  assert(!fs.existsSync(script)&&fs.existsSync(log));
  assert.equal(fs.readFileSync(shot,'utf8'),'other');
  assert(!fs.existsSync(ordinary));
  assert(fs.existsSync(keep));
  cleanup(root,w.id,Date.now()+73*3600000);
  assert(!fs.existsSync(log)&&fs.existsSync(shot)&&fs.existsSync(keep));
});
test('Restart drains a verified inventory, skips active siblings and expires only due logs and failures',async t=>{
  const {root,base,job}=setup(t);
  const {cleanup,recover}=require('../cleanup.cjs');
  const w=await job.open(base),other=await job.open(base);
  const add=(name,data='test')=>fs.writeFileSync(path.join(w.output,name),data);
  add('shots/phone.png');add('failures/original.png');add('logs/test.log');
  const active=path.join(other.output,'shots','active.png');
  fs.writeFileSync(active,'personal review');
  const cache=path.join(w.output,'brasswake-qa-v2');
  const {collect}=require('../storage.cjs');
  collect(cache);
  const make=()=>path.join(cache,'run-2147483647-'+require('node:crypto').randomUUID());
  const run=make(),orphan=make();
  fs.mkdirSync(run);
  fs.writeFileSync(path.join(run,'capture.png'),'picture');
  fs.writeFileSync(path.join(run,'complete.json'),JSON.stringify({passed:true,retainedImages:['capture.png']}));
  fs.mkdirSync(path.join(orphan,'scratch','browser'),{recursive:true});
  fs.writeFileSync(path.join(orphan,'scratch','browser','cache'),'old');
  const result=await job.finish(w.id,base,{guide:'unchanged',summary:'No changed guidance in this task'},async()=>({main:base,live:base}));
  assert(!result.outstanding);
  const hold=path.join(root,'.git','brasswake-delivery','hold');
  fs.writeFileSync(hold,'pause');
  assert(cleanup(root,w.id).held.length);
  assert(fs.existsSync(run));
  fs.unlinkSync(hold);
  const [receipt]=await recover(root);
  assert.deepEqual(receipt.held,[]);
  assert.equal(receipt.screenshots,2);
  assert.equal(receipt.pending.length,2);
  assert(!fs.existsSync(run)&&!fs.existsSync(orphan)&&fs.existsSync(active));
  const later=cleanup(root,w.id,Date.now()+73*3600000);
  assert.deepEqual(later.held,[]);
  assert.equal(later.screenshots,1);
  assert(!fs.existsSync(w.output)&&fs.existsSync(active));
  assert.deepEqual(await recover(root),[]);
});
test('Cleanup refuses redirected directories, post-handoff additions and branch changes',async t=>{
  const {root,base,job}=setup(t);
  const {finish}=require('../cleanup.cjs');
  const w=await job.open(base);
  const outside=path.join(root,'unmanaged');
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(outside,'test.png'),'outside');
  const shots=path.join(w.output,'shots');
  fs.writeFileSync(path.join(shots,'test.png'),'original');
  const result=await job.finish(w.id,base,{guide:'unchanged',summary:'No documentation changed'},async()=>({main:base,live:base}));
  fs.renameSync(shots,path.join(root,'moved'));
  fs.symlinkSync(outside,shots,'junction');
  fs.writeFileSync(path.join(w.output,'scripts','new.js'),'late');
  git(root,'commit','--allow-empty','-qm','new activity');
  git(root,'branch','-f',w.branch,'HEAD');
  const report=finish(root,result);
  assert(report.outstanding&&report.cleanup.held.length>=3);
  assert.equal(git(root,'rev-parse',w.branch),git(root,'rev-parse','HEAD'));
  assert.equal(fs.readFileSync(path.join(outside,'test.png'),'utf8'),'outside');
  assert(fs.existsSync(path.join(w.output,'scripts','new.js')));
});

test('A worker blocks handoff, an unverified direct build stays in place and a changed receipt blocks removal',async t=>{
  const {root,base,job}=setup(t);
  const w=await job.open(base);
  const release=()=>job.handoff(w.id,base,{guide:'unchanged',summary:'No change to approved behavior'});
  const qa=require('../storage.cjs');
  const run=qa.lease(path.join(w.output,'brasswake-qa-v2'),{...qa.limits,free:0});
  await assert.rejects(release(),/Active QA worker/);
  assert(fs.existsSync(run.scratch));
  // This test process outlives its synthetic worker. Simulate exit with an unused PID.
  run.finish({passed:true});
  fs.renameSync(run.dir,run.dir.replace('run-'+process.pid+'-','run-2147483647-'));
  const dist=path.join(w.path,'game','dist');
  fs.mkdirSync(dist,{recursive:true});
  fs.writeFileSync(path.join(dist,'personal.txt'),'unknown');
  await assert.rejects(release(),/ENOENT/);
  assert(fs.existsSync(path.join(dist,'personal.txt')));
  fs.renameSync(path.join(w.path,'game'),path.join(root,'quarantined'));
  await release();
  const summary=await job.close(()=>({source:base,main:base,delivery:'88',htmlSha256:digest('page')}));
  const inv=path.join(root,'.git','brasswake-delivery','outputs',w.id,'inventory');
  fs.appendFileSync(inv,'invalid');
  const result=require('../cleanup.cjs').finish(root,summary);
  assert(result.outstanding&&result.cleanup.held.length);
  assert(fs.existsSync(w.output));
  assert.equal(git(root,'rev-parse',w.branch),base);
});

test('Plan disposal requires a matching handoff and preserves changes made after release',async t=>{
  const {root,base,job}=setup(t);
  const w=await job.open(base);
  const handoff=()=>job.handoff(w.id,base,{guide:'unchanged',summary:'No change to documented behavior'});
  const ready='# Survey\n## Handoff\nReference unchanged\nOpen issues none\nReady to retire\n';
  for(const draft of ['Still editing',ready.replace('unchanged','game/docs/guide.md'),ready.replace('none','later')]){
    fs.writeFileSync(w.plan,draft);
    await assert.rejects(handoff(),/plan\.md|unresolved findings/);
    assert.equal(fs.readFileSync(w.plan,'utf8'),draft);
  }
  fs.writeFileSync(w.plan,ready);
  await handoff();
  fs.appendFileSync(w.plan,'New work');
  const result=require('../cleanup.cjs').finish(root,await job.close(()=>({
    source:base,main:base,delivery:'11',htmlSha256:digest('game')
  })));
  assert.equal(result.cleanup.plans,0);
  assert(result.cleanup.held.some(item=>item.name==='plan.md'));
  assert(fs.existsSync(w.plan));
});
