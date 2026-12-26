'use strict';
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {project}=require('../worktrees.cjs');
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
    return {...w,file,tip,release:()=>job.handoff(w.id,tip),proof:()=>({source:tip,main:tip,delivery:'1'})};
  }
  return {root,base,key,job,ledger,start};
}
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
  assert((await job.close(()=>({source:w.tip,main:base}))).outstanding);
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
  fs.mkdirSync(path.join(ledger,'busy'));
  await assert.rejects(job.close(w.proof),/interrupted/);
  assert(fs.existsSync(w.file));
});

test('Local release CLI closes a recorded delivery and reports held work without contacting GitHub',async t=>{
  const {root,base}=setup(t);
  const qa=path.join(root,'work','controller','game','qa');
  fs.mkdirSync(qa,{recursive:true});
  for(const name of ['release','package','worktrees','proof','browser','storage','site']){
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
  const first=invoke('open','demo').output;
  const second=invoke('open','demo').output;
  fs.writeFileSync(path.join(first.path,'src','file'),'ship');
  git(first.path,'commit','-qam','implement');
  env.TIP=git(first.path,'rev-parse','HEAD');
  invoke('handoff','demo',first.id,env.TIP);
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
  assert.equal(result.output.results.find(r=>r.id===second.id).status,'held');
  assert.equal(git(root,'rev-parse',first.branch),env.TIP);
});

test('Accept only the disabled sparse defaults and hold changes or links after owner release',async t=>{
  const {root,start,job}=setup(t);
  git(root,'config','extensions.worktreeConfig','true');
  const w=await start();
  const config=path.join(root,'.git','worktrees',w.id,'config.worktree');
  const standard='[core]\n\tsparseCheckout = false\n\tsparseCheckoutCone = false\n[index]\n\tsparse = false\n';
  fs.writeFileSync(config,standard);
  git(root,'merge','--ff-only',w.tip);
  await w.release();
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
  fs.writeFileSync(config,standard);
  assert((await job.close(w.proof)).outstanding);
  fs.unlinkSync(config);
  fs.renameSync(saved,config);
  assert(!(await job.close(w.proof)).outstanding);
  assert(!fs.existsSync(w.path));
  assert.equal(git(root,'rev-parse','refs/heads/'+w.branch),w.tip);
});
