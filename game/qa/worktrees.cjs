'use strict';
// Only this factory creates disposable source trees. No adoption by path or age.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {hex,digest}=require('./package.cjs');

const idPattern=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const protectedProject=/play(?:er)?-?study|play-?test|tester/;
const redirectedGit=()=>Object.keys(process.env).some(k=>/^GIT_(?:DIR|COMMON_DIR|WORK_TREE|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES)$/i.test(k));
function knownReceipt(name){
  if(name==='busy'||name==='closure')return true;
  const [id,kind,...extra]=name.split('.');
  return !extra.length&&idPattern.test(id)&&['intent','opened','released','verified','retiring','retired'].includes(kind);
}
const {exists,directory,file,read,write,seal,sealed}=require('./managed.cjs');
function stamp(p){
  return {identity:file(p),checksum:digest(fs.readFileSync(p))};
}
function deliveryProof(proof){
  const {source,main,delivery,htmlSha256}=proof;
  assert([source,main,delivery,htmlSha256].every(v=>typeof v==='string')&&
    hex.test(source)&&hex.test(main)&&/^[1-9]\d+$/.test(delivery)&&
    /^[a-f0-9]{64}$/.test(htmlSha256),'Incomplete delivery proof');
  return {source,main,delivery,htmlSha256};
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
  let bytes=0;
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
        bytes+=fs.lstatSync(p).size;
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
  return bytes;
}

function project(root,key){
  assert(typeof key==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(key),'Expected project key');
  assert(!protectedProject.test(key),'Protected gameplay study');
  assert(!redirectedGit(),'Redirected Git environment');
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
  const closure=path.join(ledger,'closure');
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
    const bytes=exactTree(dir,sha);
    assert.deepEqual(location(id),item.identity,'Checkout replaced');
    available();
    assert.equal(defaultConfig(id),config,'Worktree configuration changed');
    return {config,bytes};
  }
  function open(baseSha,remote=baseSha){
    return exclusive(()=>{
      assert(!exists(closure),'Project closed. Use a fresh key');
      const {batch,items}=require('./studio.cjs').store(state).read();
      assert(!(batch?.source&&batch.ids.includes(key))&&!items.some(i=>i.id===key&&i.stage==='closed'),
        'Project source already pinned. Use a separate key for release notes and run finish after the docs merge.');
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
      const output=require('./cleanup.cjs').allocate(primary,key,id);
      write(record(id,'opened'),{project:key,id,base:baseSha,identity:location(id),managed:directory(output)});
      return {project:key,id,path:dir,branch:branch(id),base:baseSha,output,plan:path.join(output,'plan.md')};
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
  function releaseOwner(id,sha,reference,config){
    const output=require('./cleanup.cjs').freeze(primary,key,id,reference,sha);
    available();
    write(record(id,'released'),{project:key,id,sha,config,reference,...(output?{output}:{})});
  }
  function handoff(id,sha,reference){
    return exclusive(()=>{
      assert(idPattern.test(id)&&hex.test(sha),'Invalid handoff');
      assert(!exists(record(id,'retiring')),'Already retiring');
      checkGuides(id,sha,reference);
      require('./cleanup.cjs').parkBuild(primary,id,sha);
      const {config}=inspect(id,sha);
      releaseOwner(id,sha,reference,config);
      return {id,sha,ownerReleased:true};
    });
  }
  // No deletion on dispatch, failed delivery, a live job or an ambiguous prior attempt.
  // One explicit owner completion, restricted to a registered, integrated non-game change.
  function finish(id,sha,reference,verify){
    return exclusive(async()=>{
      assert(idPattern.test(id)&&hex.test(sha),'Invalid completion');
      assert(!exists(closure),'Project closed. Review the original delivery');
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
      require('./cleanup.cjs').parkBuild(primary,id,sha);
      const {config}=inspect(id,sha);
      pinned();
      releaseOwner(id,sha,reference,config);
      return complete([id],proof,pinned);
    });
  }
  // A historical release note can be a direct child of the game, never part
  // of its ancestry. Only the exact second parent of the sealed merge qualifies.
  function finishRecord(id,sha,verify){
    return exclusive(async()=>{
      assert(idPattern.test(id)&&hex.test(sha),'Invalid release record');
      const {main,live}=await verify();
      assert(hex.test(main)&&hex.test(live));
      const {proof}=readClosure();
      const original=binding(id,proof);
      const released=record(id,'released'),ticket=JSON.parse(read(released));
      assert(ticket.id===id&&ticket.project===key&&ticket.sha===sha,'Unexpected record tip');
      assert(!exists(record(id,'verified'))&&!exists(record(id,'retiring'))&&!exists(record(id,'retired')),
        'Use the original retirement procedure');
      assert.equal(ticket.reference?.guide,'unchanged','A current guide needs separate review');
      assert(fs.statSync(released).mtimeMs<=fs.statSync(closure).mtimeMs,'Late documentation handoff');
      const opened=JSON.parse(read(record(id,'opened')));
      assert.equal(opened.base,proof.source);
      assert.equal(git(root,'show','-s','--format=%P',sha),proof.source,'Expected one record commit');
      assert.equal(git(root,'show','-s','--format=%P',proof.main),proof.source+' '+sha,'Different release merge');
      assert.equal(git(root,'rev-parse',sha+'^{tree}'),git(root,'rev-parse',proof.main+'^{tree}'));
      const changes=git(root,'diff','--no-renames','--name-only','-z',proof.source,sha).split('\0').filter(Boolean);
      const history='game/docs/RELEASE_HISTORY.md';
      assert(changes.includes(history)&&changes.every(f=>f===history||/^game\/docs\/plans\/[\w.-]+\.md$/.test(f)),
        'Only release history and plans qualify');
      for(const f of changes)assert(git(root,'ls-tree',sha,'--',f).startsWith('100644 blob '),'Expected regular documents');
      git(root,'merge-base','--is-ancestor',proof.main,main);
      git(root,'merge-base','--is-ancestor',live,main);
      const managed=require('./managed.cjs'),p=managed.paths(primary,id);
      function pinned(){
        available();
        assert.equal(git(root,'rev-parse','HEAD'),main,'Control checkout moved');
        assert.equal(git(root,'rev-parse','refs/heads/main'),main);
        assert.equal(git(root,'status','--porcelain','-uno'),'','Tracked control changes');
        assert.deepEqual(binding(id,proof),original,'Changed release receipts');
        const owner=managed.registered(p),manifest=path.join(p.ledger,'inventory');
        assert.equal(owner.project,key);
        assert.equal(owner.output,opened.managed);
        assert.equal(directory(p.dir),owner.output);
        const snapshot=sealed(manifest);
        assert(snapshot.id===id&&snapshot.project===key&&snapshot.output===owner.output);
        assert.equal(ticket.output,digest(fs.readFileSync(manifest)),'Changed output inventory');
      }
      pinned();
      return complete([id],{source:sha,main,live,releaseRecord:original},pinned);
    });
  }
  function readClosure(){
    assert(fs.readdirSync(ledger).every(knownReceipt),'Unknown project state. Review manually');
    const data=sealed(closure);
    assert(data.project===key&&Array.isArray(data.ids)&&data.ids.length&&data.ids.every(id=>idPattern.test(id)),
      'Invalid project closure');
    return {ids:data.ids,proof:deliveryProof(data.proof)};
  }
  function binding(id,proof){
    const saved=readClosure();
    assert(saved.ids.includes(id),'ID absent from verified closure');
    assert.deepEqual(saved.proof,proof,'Different verified delivery');
    return {project:key,id,proof,closure:stamp(closure),intent:stamp(record(id,'intent')),
      opened:stamp(record(id,'opened')),released:stamp(record(id,'released'))};
  }
  function blocked(ids,error){
    const reason=error.message.split('\n')[0];
    return {project:key,results:ids.map(id=>({id,status:'held',reason})),outstanding:true};
  }
  function close(verify){
    return exclusive(async()=>{
      const entries=fs.readdirSync(ledger).filter(n=>n!=='busy'&&n!=='closure');
      const ids=[...new Set(entries.map(n=>n.split('.')[0]))].sort();
      assert(ids.length,'No registrations for this project');
      const verified=await verify();
      available();
      let proof;
      try{
        proof=deliveryProof(verified);
        assert.equal(git(root,'rev-parse','HEAD'),proof.main,'Closure checkout moved');
        git(root,'merge-base','--is-ancestor',proof.source,proof.main);
        assert(entries.every(knownReceipt),'Unknown registration');
        if(!exists(closure)){
          assert(!entries.some(n=>n.endsWith('.verified')),'Missing original closure');
          seal(closure,{project:key,ids,proof,at:new Date().toISOString()});
        }
        assert.deepEqual(readClosure(),{ids,proof},'Project already closed. Review the original delivery');
      }catch(e){return blocked(ids,e);}
      return complete(ids,proof,available,'close');
    });
  }
  // Never consult a newer delivery to authorize removal of an earlier checkout.
  function retire(id,verify){
    return exclusive(async()=>{
      assert(idPattern.test(id),'Invalid registration');
      const {main}=await verify();
      assert(hex.test(main));
      function pinned(){
        available();
        assert.equal(git(root,'rev-parse','HEAD'),main,'Control checkout moved');
        assert.equal(git(root,'status','--porcelain','-uno'),'','Tracked control changes');
      }
      pinned();
      let proof;
      try{
        assert(exists(record(id,'verified')),'No verified handoff at closure. Review manually');
        proof=readClosure().proof;
        git(root,'merge-base','--is-ancestor',proof.main,main);
      }catch(e){return blocked([id],e);}
      return complete([id],proof,pinned,'retire',main);
    });
  }
  function complete(ids,proof,pinned,action='finish',current=proof.main){
    const results=[];
    assert(hex.test(proof.source)&&hex.test(proof.main));
    assert.equal(git(root,'rev-parse','HEAD'),current,'Closure checkout moved');
    available();
    for(const id of ids){
      try{
        assert(idPattern.test(id),'Invalid registration');
        const verified=record(id,'verified');
        function checkBinding(){
          if(action!=='finish')assert.deepEqual(sealed(verified),binding(id,proof),'Changed closure or owner receipts');
        }
        if(exists(record(id,'retired'))){
          if(action==='retire')checkBinding();
          assert(!exists(tree(id)),'Replacement at former path');
          results.push({id,status:'already retired'});continue;
        }
        assert(!exists(record(id,'retiring')),'Interrupted removal, reconcile manually');
        assert(exists(record(id,'released')),'Owner still active or handoff incomplete');
        if(action==='retire')checkBinding();
        const expected=action==='close'?binding(id,proof):null;
        const ticket=JSON.parse(read(record(id,'released')));
        assert(ticket.id===id&&ticket.project===key&&hex.test(ticket.sha),'Invalid owner handoff');
        git(root,'merge-base','--is-ancestor',ticket.sha,proof.source);
        git(root,'merge-base','--is-ancestor',proof.source,proof.main);
        assert(ticket.reference,'Legacy handoff needs reference review');
        checkGuides(id,ticket.sha,ticket.reference,proof.main);
        if(current!==proof.main)checkGuides(id,ticket.sha,ticket.reference,current);
        if(action==='close'&&!exists(verified)){
          available();
          assert.equal(git(root,'rev-parse','HEAD'),current,'Closure checkout moved');
          seal(verified,expected);
        }
        checkBinding();
        const treeCheck=inspect(id,ticket.sha);
        assert.equal(treeCheck.config,ticket.config??null,'Worktree configuration changed since handoff');
        checkBinding();
        const evidence={...ticket,...proof,treeBytes:treeCheck.bytes,retiredAtMain:current,at:new Date().toISOString()};
        write(record(id,'retiring'),evidence);
        available();
        assert.equal(git(root,'rev-parse','HEAD'),current,'Closure checkout moved');
        assert.deepEqual(location(id),JSON.parse(read(record(id,'opened'))).identity);
        assert.equal(git(tree(id),'symbolic-ref','HEAD'),'refs/heads/'+branch(id));
        assert.equal(git(tree(id),'rev-parse','HEAD'),ticket.sha);
        available();
        assert.equal(defaultConfig(id),ticket.config??null,'Worktree configuration changed during closure');
        pinned();
        checkBinding();
        git(root,'worktree','remove','--',tree(id));
        assert(!exists(tree(id)),'Checkout remains');
        assert.equal(git(root,'rev-parse','refs/heads/'+branch(id)),ticket.sha);
        seal(record(id,'retired'),evidence);
        results.push({id,status:'retired'});
      }catch(e){
        results.push({id,status:'held',reason:e.message.split('\n')[0]});
      }
    }
    return {project:key,...proof,results,outstanding:results.some(x=>x.status==='held')};
  }
  return {open,handoff,close,finish,finishRecord,retire};
}
// A stale assignment is a prompt to check with its owner, never a release ticket.
// Read registration receipts only. Do not open somebody else's working files.
function registrationReport(root,now=Date.now()){
  const registrations=[],reviewDue=[];
  const result={registrationState:'available',registrations,reviewDue};
  let base,names;
  try{
    assert(!redirectedGit());
    directory(root);
    const marker=fs.lstatSync(path.join(root,'.git'));
    assert(marker.isDirectory()||marker.isFile());
    const common=path.resolve(root,git(root,'rev-parse','--git-common-dir'));
    directory(common);
    const state=path.join(common,'brasswake-delivery');
    if(!exists(state))return result;
    directory(state);
    base=path.join(state,'temporary');
    if(!exists(base))return result;
    directory(base);
    names=fs.readdirSync(base);
  }catch{return {...result,registrationState:'unavailable'};}
  for(const name of names){
    if(!/^project-[a-z0-9][a-z0-9-]{0,63}$/.test(name)||protectedProject.test(name))continue;
    const dir=path.join(base,name),project=name.slice(8);
    try{
      directory(dir);
      if(exists(path.join(dir,'busy'))){
        registrations.push({project,status:'busy',action:'Check owner or interrupted operation'});
        continue;
      }
      const entries=fs.readdirSync(dir),closed=entries.includes('closure');
      assert(entries.every(knownReceipt));
      const ids=new Set(entries.filter(n=>n!=='closure').map(n=>n.split('.')[0]));
      for(const id of ids){
        assert(idPattern.test(id));
        const has=kind=>entries.includes(id+'.'+kind);
        if(has('retired'))continue;
        const times=['intent','opened','released','verified','retiring'].filter(has).map(kind=>{
          const receipt=path.join(dir,id+'.'+kind);
          file(receipt);
          const s=fs.lstatSync(receipt);
          return Math.max(s.birthtimeMs,s.mtimeMs);
        });
        const review=Math.max(...times)+72*3600000;
        const reviewAt=new Date(review).toISOString();
        if(now>=review)reviewDue.push({project,id});
        const [status,action]=
          has('retiring')?['interrupted','Reconcile removal manually']:
          !has('opened')||!has('intent')?['incomplete','Investigate registration with owner']:
          !has('released')?['owner-active','Check with owner before handoff']:
          has('verified')&&closed?['verified','Review hold before retiring this ID']:
          closed||has('verified')?['review','Missing closure or ID proof. Review original delivery']:
          ['released','Confirm original integration and closure'];
        registrations.push({project,id,status,action,reviewAt});
      }
    }catch{registrations.push({project,status:'review',action:'Inspect unsafe or incomplete receipts manually'});}
  }
  return result;
}
const reviewDue=(root,now)=>registrationReport(root,now).reviewDue;
module.exports={project,reviewDue,registrationReport};
