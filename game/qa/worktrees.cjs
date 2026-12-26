'use strict';
// Only this factory creates disposable source trees. No adoption by path or age.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {hex}=require('./package.cjs');

const idPattern=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const exists=p=>!!fs.lstatSync(p,{throwIfNoEntry:false});
const identity=st=>[st.dev,st.ino,st.birthtimeNs].join(':');
function directory(dir,create=false){
  const parent=path.dirname(dir);
  if(parent!==dir)directory(parent,create);
  if(create&&!exists(dir)){
    try{fs.mkdirSync(dir,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;}
  }
  const st=fs.lstatSync(dir,{bigint:true});
  assert(st.isDirectory()&&!st.isSymbolicLink(),'Unsafe directory '+dir);
  return identity(st);
}
function file(p){
  const st=fs.lstatSync(p,{bigint:true});
  assert(st.isFile()&&st.nlink===1n,'Linked or unusual file '+p);
  return identity(st);
}
function read(p){
  file(p);
  return fs.readFileSync(p,'utf8').trim();
}
function write(p,data){
  fs.writeFileSync(p,JSON.stringify(data)+'\n',{flag:'wx',mode:0o600,flush:true});
}
function localGit(root,args,input){
  // Older Git in test containers lacks the --no-lazy-fetch switch.
  const env={...process.env,GIT_NO_LAZY_FETCH:'1',GIT_ALLOW_PROTOCOL:''};
  return execFileSync('git',['--no-optional-locks','--no-replace-objects',...args],
    {cwd:root,env,input,encoding:'utf8',maxBuffer:32*1024*1024,stdio:'pipe'}).trimEnd();
}
const git=(root,...args)=>localGit(root,args);
function inside(parent,p){
  const rel=path.relative(parent,p);
  return rel===''||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep));
}

// A successful Git status alone can miss ignored, sparse or assume-unchanged files.
function exactTree(dir,head){
  assert.equal(git(dir,'status','--porcelain=v1','--untracked-files=all','--ignored','--ignore-submodules=none'),'','Dirty, ignored or untracked files');
  const expected=new Map(),folders=new Set();
  for(const row of git(dir,'ls-tree','-rz',head).split('\0').filter(Boolean)){
    const match=/^100(?:644|755) blob ([0-9a-f]{40})\t([^\r\n"]+)$/.exec(row);
    assert(match,'Unexpected Git entry');
    const [,oid,name]=match;
    expected.set(name,oid);
    for(let p=path.posix.dirname(name);p!=='.';p=path.posix.dirname(p))folders.add(p);
  }
  const names=[];
  function visit(folder){
    for(const name of fs.readdirSync(folder)){
      const p=path.join(folder,name);
      const relative=path.relative(dir,p).split(path.sep).join('/');
      if(relative==='.git')continue;
      if(folders.has(relative)){
        const st=fs.lstatSync(p);
        assert(st.isDirectory()&&!st.isSymbolicLink(),'Directory replaced');
        visit(p);
      }else{
        assert(expected.has(relative),'Unregistered path '+relative);
        file(p);
        names.push(relative);
      }
    }
  }
  visit(dir);
  assert(names.length&&names.length===expected.size,'Incomplete working tree');
  const hashes=localGit(dir,['hash-object','--stdin-paths'],names.join('\n')+'\n').split(/\r?\n/);
  assert(names.every((name,i)=>hashes[i]===expected.get(name)),'Content differs from commit');
  // Hashing disk contents doesn't prove that the Git copy can be recovered.
  const objects=localGit(dir,['cat-file','--batch-check=%(objecttype)'],hashes.join('\n')+'\n').split(/\r?\n/);
  assert(objects.length===hashes.length&&objects.every(type=>type==='blob'),'Missing recovery object');
}

function project(root,key){
  assert(typeof key==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(key),'Expected project key');
  assert(!Object.keys(process.env).some(k=>/^GIT_(?:DIR|COMMON_DIR|WORK_TREE|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES)$/i.test(k)),'Redirected Git environment');
  const original=path.resolve(root,git(root,'rev-parse','--git-common-dir'));
  directory(original);
  const common=fs.realpathSync.native(original);
  assert.equal(path.basename(common),'.git');
  assert(!exists(path.join(common,'objects','info','alternates')),'Shared object store requires review');
  const primary=path.dirname(common);
  const base=path.join(primary,'work','bw-disposable');
  assert(!inside(base,fs.realpathSync.native(root))&&!inside(base,fs.realpathSync.native(process.cwd())),
    'Manage temporary checkouts from a separate durable checkout');
  const state=path.join(common,'brasswake-delivery');
  const ledger=path.join(state,'temporary','project-'+key);
  const lock=path.join(ledger,'busy');
  const tree=id=>path.join(base,id);
  const record=(id,kind)=>path.join(ledger,id+'.'+kind);
  const branch=id=>'codex/temporary-'+id;
  function available(){
    directory(ledger);
    assert(!exists(path.join(state,'hold')),'Deployment held');
  }
  async function exclusive(fn){
    directory(common);
    directory(ledger,true);
    available();
    assert(!exists(lock),'Concurrent or interrupted project operation');
    fs.mkdirSync(lock);
    try{return await fn();}finally{fs.rmdirSync(lock);}
  }
  function location(id){
    const dir=tree(id);
    const admin=path.join(common,'worktrees',id);
    const marker=path.join(dir,'.git');
    const info={dir:directory(dir),admin:directory(admin),marker:file(marker)};
    assert.equal(read(marker).replaceAll('\\','/'),'gitdir: '+admin.replaceAll('\\','/'),'Registration changed');
    assert.equal(path.resolve(admin,read(path.join(admin,'gitdir'))),marker);
    assert.equal(path.resolve(admin,read(path.join(admin,'commondir'))),common);
    return info;
  }
  // Git can write these defaults even for a complete, non-sparse checkout.
  // Never parse arbitrary local settings as permission to remove a tree.
  function defaultConfig(id){
    const p=path.join(common,'worktrees',id,'config.worktree');
    if(!exists(p))return null;
    const stamp=file(p);
    const defaults='[core]\n\tsparseCheckout = false\n\tsparseCheckoutCone = false\n[index]\n\tsparse = false\n';
    assert(fs.lstatSync(p).size===defaults.length && fs.readFileSync(p).equals(Buffer.from(defaults)),'Custom worktree configuration');
    assert.equal(git(root,'config','--local','--get','extensions.worktreeConfig'),'true');
    return stamp;
  }
  function inspect(id,sha){
    assert(idPattern.test(id)&&hex.test(sha));
    const dir=tree(id);
    const item=JSON.parse(read(record(id,'opened')));
    assert.deepEqual(JSON.parse(read(record(id,'intent'))),{project:key,id,base:item.base});
    assert.equal(item.project,key);
    assert.equal(item.id,id);
    assert.deepEqual(location(id),item.identity,'Path identity changed');
    assert(!inside(dir,root)&&!inside(dir,process.cwd()),'Checkout is in use');
    const admin=path.join(common,'worktrees',id);
    const config=defaultConfig(id);
    const permitted=new Set(['config.worktree','HEAD','index','logs','commondir','gitdir','ORIG_HEAD','COMMIT_EDITMSG','refs']);
    for(const name of fs.readdirSync(admin)){
      assert(permitted.has(name),'Lock or additional worktree state '+name);
      const target=path.join(admin,name);
      if(name==='logs'||name==='refs'){
        directory(target);
        assert(fs.readdirSync(target).every(s=>name==='logs'&&s==='HEAD'),'Additional worktree references');
      }else file(target);
    }
    const log=path.join(admin,'logs','HEAD');
    if(exists(log)){
      const tips=new Set(read(log).split('\n').flatMap(line=>line.split(' ').slice(0,2)));
      tips.delete('0'.repeat(40));
      for(const tip of tips){
        assert(hex.test(tip));
        git(root,'merge-base','--is-ancestor',tip,sha);
      }
    }
    for(const line of git(root,'worktree','list','--porcelain','-z').split('\0')){
      if(!line.startsWith('worktree '))continue;
      const other=path.resolve(line.slice(9));
      assert(!inside(dir,other)||other===dir,'Nested checkout');
    }
    assert.equal(git(dir,'symbolic-ref','HEAD'),'refs/heads/'+branch(id),'Branch changed');
    assert.equal(git(dir,'rev-parse','HEAD'),sha,'Checkout changed');
    assert(!git(dir,'ls-files','-v','-z').split('\0').some(s=>s&&!s.startsWith('H ')),'Nonstandard index');
    assert(hex.test(item.base));
    git(root,'merge-base','--is-ancestor',item.base,sha);
    exactTree(dir,sha);
    assert.deepEqual(location(id),item.identity,'Checkout replaced');
    available();
    assert.equal(defaultConfig(id),config,'Worktree configuration changed');
    return config;
  }
  function open(baseSha,remote=baseSha){
    return exclusive(()=>{
      assert(hex.test(baseSha)&&hex.test(remote)&&git(root,'rev-parse','refs/remotes/origin/main')===remote,'Refresh origin/main first');
      if(remote!==baseSha){
        assert.equal(git(root,'rev-parse','refs/heads/main'),baseSha);
        git(root,'merge-base','--is-ancestor',remote,baseSha);
      }
      const id=randomUUID(),dir=tree(id);
      directory(base,true);
      assert(!exists(dir));
      write(record(id,'intent'),{project:key,id,base:baseSha});
      git(root,'worktree','add','--quiet','-b',branch(id),dir,baseSha);
      write(record(id,'opened'),{project:key,id,base:baseSha,identity:location(id)});
      return {project:key,id,path:dir,branch:branch(id),base:baseSha};
    });
  }
  function validateReference(tip,reference){
    const {guide,summary}=reference||{};
    assert(typeof summary==='string'&&summary.trim().length>=12&&!/[\r\n]/.test(summary)&&
      !/^(todo|tbd|placeholder|n\/a)\b/i.test(summary.trim()),'Give a specific handoff summary');
    if(guide==='unchanged')return;
    assert(typeof guide==='string'&&/^game\/docs\/(?!plans\/|studies\/|RELEASE_HISTORY\.md$)(?:[\w-]+\/)*[\w.-]+\.md$/.test(guide),
      'Use a current game/docs reference or unchanged with a reason');
    assert(/^100(?:644|755) blob /.test(git(root,'ls-tree',tip,'--',guide))&&git(root,'show',tip+':'+guide).trim(),
      'Missing committed reference '+guide);
  }
  function checkGuides(id,tip,reference,main){
    validateReference(tip,reference);
    const opened=JSON.parse(read(record(id,'opened')));
    assert(opened.id===id&&opened.project===key&&hex.test(opened.base));
    const changed=(a,b)=>git(root,'diff','--name-only','--no-renames','-z',a,b,'--','game/docs/').split('\0');
    const guides=changed(opened.base,tip).filter(f=>/^game\/docs\/(?!plans\/|studies\/|RELEASE_HISTORY\.md$).+\.md$/i.test(f));
    if(reference.guide==='unchanged')assert(!guides.length,'A changed guide needs a reference');
    else guides.push(reference.guide);
    if(main&&guides.length){
      const later=new Set(changed(tip,main));
      for(const guide of guides)assert(!later.has(guide),'Integrated reference differs '+guide);
    }
  }
  function handoff(id,sha,reference){
    return exclusive(()=>{
      assert(idPattern.test(id)&&hex.test(sha),'Invalid handoff');
      assert(!exists(record(id,'retiring')),'Already retiring');
      checkGuides(id,sha,reference);
      const config=inspect(id,sha);
      write(record(id,'released'),{project:key,id,sha,config,reference});
      return {id,sha,ownerReleased:true};
    });
  }
  // No deletion on dispatch, failed delivery, a live job or an ambiguous prior attempt.
  // One explicit owner completion, restricted to a registered, integrated non-game change.
  function finish(id,sha,reference,verify){
    return exclusive(async()=>{
      assert(idPattern.test(id)&&hex.test(sha),'Invalid completion');
      const {main,live}=await verify();
      assert(hex.test(main)&&hex.test(live));
      function pinned(){
        available();
        assert.equal(git(root,'rev-parse','HEAD'),main,'Control checkout moved');
        assert.equal(git(root,'rev-parse','refs/heads/main'),main,'Local main moved');
      }
      pinned();
      const opened=JSON.parse(read(record(id,'opened')));
      assert(opened.id===id&&opened.project===key&&hex.test(opened.base));
      git(root,'merge-base','--is-ancestor',sha,main);
      git(root,'merge-base','--is-ancestor',live,main);
      const changes=git(root,'diff','--name-only','--no-renames','-z',opened.base,sha).split('\0').filter(Boolean);
      assert(changes.every(f=>/^(?:game\/(?:qa|docs)\/|\.agents\/skills\/|[\w./-]+\.md$)/.test(f)),
        'Only documentation and QA tooling qualify without delivery');
      checkGuides(id,sha,reference,main);
      const proof={source:sha,main,live};
      if(exists(record(id,'retired'))){
        assert.equal(JSON.parse(read(record(id,'retired'))).sha,sha);
        assert(!exists(tree(id)),'Replacement at former path');
        return {project:key,...proof,results:[{id,status:'already retired'}],outstanding:false};
      }
      assert(!exists(record(id,'retiring'))&&!exists(record(id,'released')),'Prior handoff or removal requires review');
      const config=inspect(id,sha);
      pinned();
      write(record(id,'released'),{project:key,id,sha,config,reference});
      return complete([id],proof,pinned);
    });
  }
  function close(verify){
    return exclusive(async()=>{
      const ids=new Set(fs.readdirSync(ledger).filter(n=>n!=='busy').map(n=>n.split('.')[0]));
      assert(ids.size,'No registrations for this project');
      return complete(ids,await verify(),available);
    });
  }
  function complete(ids,proof,pinned){
    const results=[];
    assert(hex.test(proof.source)&&hex.test(proof.main));
    assert.equal(git(root,'rev-parse','HEAD'),proof.main,'Closure checkout moved');
    available();
    for(const id of ids){
      try{
        assert(idPattern.test(id),'Invalid registration');
        if(exists(record(id,'retired'))){
          assert(!exists(tree(id)),'Replacement at former path');
          results.push({id,status:'already retired'});continue;
        }
        assert(!exists(record(id,'retiring')),'Interrupted removal, reconcile manually');
        assert(exists(record(id,'released')),'Owner still active or handoff incomplete');
        const ticket=JSON.parse(read(record(id,'released')));
        assert(ticket.id===id&&ticket.project===key&&hex.test(ticket.sha),'Invalid owner handoff');
        git(root,'merge-base','--is-ancestor',ticket.sha,proof.source);
        git(root,'merge-base','--is-ancestor',proof.source,proof.main);
        assert(ticket.reference,'Legacy handoff needs reference review');
        checkGuides(id,ticket.sha,ticket.reference,proof.main);
        assert.equal(inspect(id,ticket.sha),ticket.config??null,'Worktree configuration changed since handoff');
        const evidence={...ticket,...proof,at:new Date().toISOString()};
        write(record(id,'retiring'),evidence);
        available();
        assert.equal(git(root,'rev-parse','HEAD'),proof.main,'Closure checkout moved');
        assert.deepEqual(location(id),JSON.parse(read(record(id,'opened'))).identity);
        assert.equal(git(tree(id),'symbolic-ref','HEAD'),'refs/heads/'+branch(id));
        assert.equal(git(tree(id),'rev-parse','HEAD'),ticket.sha);
        available();
        assert.equal(defaultConfig(id),ticket.config??null,'Worktree configuration changed during closure');
        pinned();
        git(root,'worktree','remove','--',tree(id));
        assert(!exists(tree(id)),'Checkout remains');
        assert.equal(git(root,'rev-parse','refs/heads/'+branch(id)),ticket.sha);
        write(record(id,'retired'),evidence);
        results.push({id,status:'retired'});
      }catch(e){
        results.push({id,status:'held',reason:e.message.split('\n')[0]});
      }
    }
    return {project:key,...proof,results,outstanding:results.some(x=>x.status==='held')};
  }
  return {open,handoff,close,finish};
}
// A stale assignment is a prompt to check with its owner, never a release ticket.
// Read registration receipts only. Do not open somebody else's working files.
function reviewDue(root,now=Date.now()){
  const common=path.resolve(root,git(root,'rev-parse','--git-common-dir'));
  directory(common);
  const state=path.join(common,'brasswake-delivery');
  if(!exists(state))return [];
  directory(state);
  const base=path.join(state,'temporary');
  if(!exists(base))return [];
  directory(base);
  const due=[];
  for(const name of fs.readdirSync(base)){
    if(!/^project-[a-z0-9][a-z0-9-]{0,63}$/.test(name)||/play(?:er)?-?study|play-?test|tester/.test(name))continue;
    const dir=path.join(base,name);
    directory(dir);
    if(exists(path.join(dir,'busy')))continue;
    for(const receipt of fs.readdirSync(dir)){
      if(!receipt.endsWith('.opened'))continue;
      const id=receipt.slice(0,-7);
      if(!idPattern.test(id))continue;
      const record=kind=>path.join(dir,id+'.'+kind);
      if(exists(record('retired')))continue;
      const times=['opened','released','retiring'].filter(k=>exists(record(k))).map(k=>{
        file(record(k));
        const s=fs.lstatSync(record(k));
        return Math.max(s.birthtimeMs,s.mtimeMs);
      });
      if(now-Math.max(...times)>=72*3600000)due.push({project:name.slice(8),id});
    }
  }
  return due;
}
module.exports={project,reviewDue};
