'use strict';
// A checkout can release only the outputs allocated with its own registration.
// Nothing outside that UUID is discovered by size, suffix or age.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {paths,registered,current,uuid,exists,directory,file,read,seal,sealed,digest}=require('./managed.cjs');
const qa=require('./storage.cjs');
const {verify,hex}=require('./package.cjs');
const TTL=72*3600000;
const cache='brasswake-qa-v2';
const types={scripts:/\.(?:js|cjs|mjs|py|ps1)$/,shots:/\.(?:png|webp|jpg)$/,failures:/\.(?:png|webp|jpg)$/,logs:/\.(?:log|txt)$/};
const message=e=>e.message.split('\n')[0].slice(0,240);
const git=(root,...args)=>execFileSync('git',['--no-optional-locks','--no-replace-objects',...args],
  {cwd:root,encoding:'utf8',stdio:'pipe',env:{...process.env,GIT_NO_LAZY_FETCH:'1'}}).trim();
function allocate(root,project,id){
  const p=paths(root,id);
  directory(path.dirname(p.dir),true);
  directory(path.dirname(p.ledger),true);
  fs.mkdirSync(p.ledger,{mode:0o700});
  fs.mkdirSync(p.dir,{mode:0o700});
  const folders={};
  for(const name of Object.keys(types))folders[name]=directory(path.join(p.dir,name),true);
  seal(path.join(p.ledger,'owner'),{id,project,checkout:directory(p.tree),output:directory(p.dir),folders});
  return p.dir;
}
function allow(p){
  assert(!exists(path.join(p.state,'hold')),'Deployment held');
  assert.equal(directory(p.dir),p.output,'Output replaced');
  assert(!exists(path.join(p.dir,'.keep')),'Output protected');
}
function remember(p,kind,sha){
  assert(p&&hex.test(sha)&&['candidate','temporary'].includes(kind),'Expected registered release branch');
  allow(p);
  const name=path.join(p.ledger,kind+'-'+sha);
  const data={kind,sha,id:p.id};
  if(exists(name))assert.deepEqual(sealed(name),data);
  else seal(name,data);
}
function stamp(f){
  const id=file(f),s=fs.lstatSync(f);
  return {id,bytes:s.size,time:Math.max(s.birthtimeMs,s.mtimeMs),hash:digest(fs.readFileSync(f))};
}
function inventory(p,reference,sha){
  const groups=[],held=[],dirs={},workers={runs:0,bytes:0,screenshots:0};
  function group(name,kind,files,delay=false,folders=[]){
    const rows=files.map(f=>({rel:path.relative(p.dir,f),...stamp(f)}));
    const until=delay?Math.max(0,...rows.map(r=>r.time))+TTL:0;
    for(const dir of folders)dirs[path.relative(p.dir,dir)]=directory(dir);
    groups.push({name,kind,rows,until});
  }
  function inspect(name,fn){
    try{fn();}catch(e){held.push({name,reason:message(e)});}
  }
  function inspectCache(base){
    qa.owned(base,false);
    dirs[cache]=directory(base);
    for(const name of fs.readdirSync(base)){
      if(name===qa.marker)continue;
      const f=path.join(base,name);
      inspect(path.join(cache,name),()=>{
        const run=qa.id.exec(name),preview=qa.previewId.exec(name);
        assert(run||preview,'Unregistered QA output');
        directory(f);
        assert(!qa.active(+(run||preview)[1]),'Live or reused process ID');
        if(run){
          if(!exists(path.join(f,'complete.json'))){
            const entries=fs.readdirSync(f);
            assert(entries.every(e=>e==='scratch'),'Unclaimed diagnostic');
            if(!entries.length)return group(name,'scratch',[],false,[f]);
            const scratch=path.join(f,'scratch');
            assert(qa.disposableScratch(scratch),'Protected scratch');
            const files=[],folders=[f];
            function walk(dir){
              folders.push(dir);
              for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
                const child=path.join(dir,entry.name);
                if(entry.isDirectory())walk(child);
                else files.push(child);
              }
            }
            walk(scratch);
            return group(name,'scratch',files,false,folders);
          }
          const item=qa.finished(f);
          assert(item,'Held or incomplete diagnostic');
          const report=JSON.parse(read(item.summary.file));
          group(name,'run',item.files.map(x=>x.file),!report.passed,[f]);
          if(report.reclaimed){
            const {scratchBytes,imageBytes,screenshots}=report.reclaimed;
            if([scratchBytes,imageBytes,screenshots].every(n=>Number.isSafeInteger(n)&&n>=0)){
              workers.runs++;
              workers.bytes+=scratchBytes+imageBytes;
              workers.screenshots+=screenshots;
            }
          }
        }else{
          assert.deepEqual(fs.readdirSync(f).sort(),['build','generated.json','released']);
          const marker=path.join(f,'released'),meta=path.join(f,'generated.json'),build=path.join(f,'build');
          assert.equal(read(marker),name);
          const rows=qa.previewFiles(build);
          assert.deepEqual(rows,JSON.parse(read(meta)),'Changed preview');
          group(name,'preview',[marker,meta,...rows.filter(r=>r[2]!==null).map(r=>path.join(build,r[0]))],false,
            [f,build,...rows.filter(r=>r[2]===null).map(r=>path.join(build,r[0]))]);
        }
      });
    }
    group(cache,'marker',[path.join(base,qa.marker)]);
  }
  for(const name of fs.readdirSync(p.dir)){
    const dir=path.join(p.dir,name);
    inspect(name,()=>{
      if(name==='plan.md'){
        const before=stamp(dir);
        const lines=read(dir).replaceAll('\r','').split('\n');
        const [header,guide,issues,ready]=lines.slice(-4);
        assert(header==='## Handoff'&&guide==='Reference '+reference.guide&&ready==='Ready to retire',
          'Finish plan.md with the committed handoff reference and retirement confirmation');
        if(issues!=='Open issues none'){
          const register='game/docs/OPEN_ISSUES.md';
          assert(issues==='Open issues '+register&&git(p.tree,'show',sha+':'+register),
            'Record unresolved findings in '+register+' or state Open issues none');
        }
        group(name,'plan',[dir]);
        assert.deepEqual(stamp(dir),before,'Plan changed during handoff');
        return;
      }
      if(name===cache)return inspectCache(dir);
      if(name==='dist'||name==='local-dist'){
        const rows=qa.previewFiles(dir);
        const commit=JSON.parse(read(path.join(dir,'release.json'))).commit;
        verify(commit,dir,()=>{});
        return group(name,'build',rows.filter(r=>r[2]!==null).map(r=>path.join(dir,r[0])),false,
          [dir,...rows.filter(r=>r[2]===null).map(r=>path.join(dir,r[0]))]);
      }
      assert(Object.hasOwn(types,name),'Unregistered output');
      assert.equal(directory(dir),p.folders[name],'Folder replaced');
      assert(!exists(path.join(dir,'.keep')),'Protected group');
      dirs[name]=p.folders[name];
      for(const leaf of fs.readdirSync(dir)){
        inspect(path.join(name,leaf),()=>{
          assert(/^[\w-][\w.-]*$/.test(leaf)&&types[name].test(leaf)&&!qa.protectedName(leaf),'Unknown or protected file');
          group(name+'/'+leaf,name,[path.join(dir,leaf)],name==='logs'||name==='failures');
        });
      }
    });
  }
  return {groups,dirs,held,workers};
}
// npm run build predates the managed QA package path. A new checkout starts
// empty. Park only its exact generated package before the clean-tree check.
function parkBuild(root,id,sha){
  const loc=paths(root,id);
  const dir=path.join(loc.tree,'game','dist');
  if(!exists(loc.ledger)||!exists(dir))return;
  const p=current(loc.tree);
  allow(p);
  const target=path.join(p.dir,'local-dist');
  assert(!exists(target),'Another build needs review');
  assert.equal(git(loc.tree,'rev-parse','HEAD'),sha);
  assert(!git(loc.tree,'ls-files','--','game/dist'),'Tracked build');
  const original=directory(dir);
  qa.previewFiles(dir);
  verify(sha,dir,()=>{});
  assert.equal(directory(dir),original);
  allow(p);
  fs.renameSync(dir,target);
  assert.equal(directory(target),original);
}
function freeze(root,key,id,reference,sha){
  const loc=paths(root,id);
  const reg=path.join(loc.state,'temporary','project-'+key,id+'.opened');
  const opened=JSON.parse(read(reg));
  if(!opened.managed){
    assert(!exists(loc.ledger),'Inconsistent registration');
    return;
  }
  assert(exists(loc.ledger),'Missing output registration');
  const p=current(loc.tree);
  assert.equal(p.project,key);
  assert.equal(opened.managed,p.output);
  assert.equal(directory(p.dir),p.output);
  const refs=[];
  for(const name of fs.readdirSync(p.ledger)){
    if(name==='owner')continue;
    const ref=sealed(path.join(p.ledger,name));
    assert(ref.id===id&&hex.test(ref.sha)&&['candidate','temporary'].includes(ref.kind)&&name===ref.kind+'-'+ref.sha);
    refs.push(ref);
  }
  const contents=exists(path.join(p.dir,'.keep'))?
    {groups:[],dirs:{},held:[{name:'outputs',reason:'Protected at handoff'}]}:inventory(p,reference,sha);
  const plan=contents.held.find(h=>h.name==='plan.md');
  assert(!plan,plan?.reason);
  assert(!contents.held.some(h=>h.reason==='Live or reused process ID'),'Active QA worker. Wait for exit before release');
  const snapshot={id,project:key,output:p.output,refs,...contents};
  const dest=path.join(p.ledger,'inventory');
  if(exists(dest))assert.deepEqual(sealed(dest),snapshot,'Interrupted handoff inventory changed');
  else seal(dest,snapshot);
  return digest(fs.readFileSync(dest));
}
function cleanFiles(p,snapshot,receipt,now){
  receipt.held.push(...snapshot.held);
  function checkDir(dir){
    allow(p);
    while(dir!==p.dir){
      const rel=path.relative(p.dir,dir);
      assert(Object.hasOwn(snapshot.dirs,rel)&&directory(dir)===snapshot.dirs[rel],'Directory changed');
      assert(!exists(path.join(dir,'.keep')),'Protected group');
      dir=path.dirname(dir);
    }
  }
  function safe(rel){
    assert(rel&&rel!=='.'&&!path.isAbsolute(rel)&&!rel.split(/[\\/]/).some(n=>!n||n==='..'||n==='.'),'Unsafe inventory');
  }
  for(const rel of Object.keys(snapshot.dirs))safe(rel);
  for(const g of snapshot.groups)for(const row of g.rows)safe(row.rel);
  const dirs=Object.keys(snapshot.dirs).sort((a,b)=>b.length-a.length);
  const children=new Map();
  const known=rel=>{
    const parent=path.dirname(rel);
    if(!children.has(parent))children.set(parent,new Set());
    children.get(parent).add(path.basename(rel));
  };
  dirs.forEach(known);
  for(const held of snapshot.held)known(held.name);
  for(const g of snapshot.groups)for(const row of g.rows)known(row.rel);
  const changed=new Set();
  for(const rel of ['.',...dirs.slice().reverse()]){
    const dir=path.join(p.dir,rel);
    try{
      if(rel!=='.'&&changed.has(path.dirname(rel))){changed.add(rel);continue;}
      if(!exists(dir))continue;
      checkDir(dir);
      for(const name of fs.readdirSync(dir)){
        if(!children.get(rel)?.has(name))throw Error('Additional output after handoff');
      }
    }catch(e){changed.add(rel);receipt.held.push({name:rel,reason:message(e)});}
  }
  for(const g of snapshot.groups){
    try{
      if(changed.has('.'))throw Error('Output root changed');
      const rows=g.rows.filter(r=>{
        const f=path.join(p.dir,r.rel);
        let dir=path.dirname(f);
        while(dir!==p.dir){
          assert(!changed.has(path.relative(p.dir,dir)),'Changed group');
          dir=path.dirname(dir);
        }
        if(!exists(f))return false;
        checkDir(path.dirname(f));
        return true;
      });
      if(!rows.length)continue;
      if(g.kind==='marker'&&(receipt.held.length||receipt.pending.length))continue;
      if(g.until>now){
        receipt.pending.push({name:g.name,until:new Date(g.until).toISOString()});
        continue;
      }
      function verifyFile(row){
        const f=path.join(p.dir,row.rel);
        checkDir(path.dirname(f));
        const {rel,...expected}=row;
        assert.deepEqual(stamp(f),expected,'File changed after handoff');
        return f;
      }
      rows.forEach(verifyFile);
      for(const row of rows){
        const f=verifyFile(row);
        fs.unlinkSync(f);
        assert(!exists(f),'Output remains');
        receipt.files++;
        if(g.kind==='plan')receipt.plans++;
        receipt.bytes+=row.bytes;
        if(/\.(png|webp|jpg)$/i.test(f)&&g.kind!=='build'&&g.kind!=='preview')receipt.screenshots++;
      }
      if(['build','preview'].includes(g.kind))receipt.builds++;
    }catch(e){receipt.held.push({name:g.name,reason:message(e)});}
  }
  for(const rel of dirs){
    const dir=path.join(p.dir,rel);
    try{
      if(changed.has(rel)||!exists(dir))continue;
      checkDir(dir);
      if(!fs.readdirSync(dir).length)fs.rmdirSync(dir);
    }catch(e){receipt.held.push({name:rel,reason:message(e)});}
  }
  allow(p);
  if(!fs.readdirSync(p.dir).length)fs.rmdirSync(p.dir);
  if(!receipt.pending.length&&!receipt.held.length)assert(!exists(p.dir),'Output remains');
}

function cleanBranches(p,ticket,refs,receipt){
  const run=(...args)=>git(p.root,...args);
  const name='refs/heads/codex/temporary-'+p.id;
  const pinned=()=>{
    assert(!exists(path.join(p.state,'hold')),'Deployment held');
    assert(!exists(p.tree),'Replacement at released checkout');
    assert.equal(run('rev-parse','HEAD'),run('rev-parse','refs/heads/main'));
    run('merge-base','--is-ancestor',ticket.retiredAtMain,'HEAD');
  };
  const local=()=>run('for-each-ref','--format=%(objectname) %(refname) %(worktreepath)%(symref)',name);
  try{
    pinned();
    if(local()){
      assert.equal(local(),ticket.sha+' '+name,'Branch moved or checked out');
      run('merge-base','--is-ancestor',ticket.sha,'HEAD');
      pinned();
      run('update-ref','--no-deref','-d',name,ticket.sha);
      assert(!local(),'Branch remains');
      receipt.branches++;
    }
  }catch(e){receipt.held.push({name,reason:message(e)});}
  if(!refs.length)return;
  const targets=new Map();
  for(const {id,kind,sha} of refs){
    assert(id===p.id&&hex.test(sha)&&['temporary','candidate'].includes(kind));
    const target=kind==='temporary'?name:'refs/heads/candidate/'+sha;
    if(!targets.has(target))targets.set(target,new Set());
    targets.get(target).add(sha);
  }
  const origin=run('remote','get-url','--push','--all','origin');
  assert(/^(https:\/\/github\.com\/|git@github\.com:)caseyschindler123\/Brasswake(?:\.git)?$/i.test(origin),'Unexpected push destination');
  assert(run('remote','get-url','origin')===origin,'Remote destination mismatch');
  const remote=ref=>run('ls-remote','--refs','origin',ref);
  for(const [ref,tips] of targets){
    try{
      const before=remote(ref);
      if(!before)continue;
      const [sha,actual]=before.split('\t');
      assert(actual===ref&&tips.has(sha),'Remote branch moved');
      const main=run('rev-parse','HEAD');
      assert.equal(remote('refs/heads/main'),main+'\trefs/heads/main','Refresh main before cleanup');
      run('merge-base','--is-ancestor',sha,main);
      pinned();
      // A deletion with an exact expected old value. Never overwrite a ref.
      run('push','--force-with-lease='+ref+':'+sha,'origin',':'+ref);
      assert(!remote(ref),'Temporary remote ref remains');
      receipt.branches++;
    }catch(e){receipt.held.push({name:ref,reason:message(e)});}
  }
}
function cleanup(root,id,now=Date.now()){
  const loc=paths(root,id);
  const receipt={id,files:0,plans:0,builds:0,branches:0,screenshots:0,bytes:0,held:[],pending:[]};
  let claim;
  try{
    assert(!Object.keys(process.env).some(k=>/^GIT_(?:DIR|COMMON_DIR|WORK_TREE|INDEX_FILE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES)$/i.test(k)),'Redirected Git environment');
    assert(!exists(path.join(loc.state,'hold')),'Deployment held');
    directory(root);
    const p={...loc,...registered(loc)};
    receipt.project=p.project;
    const done=path.join(p.ledger,'done');
    if(exists(done)){
      assert.equal(sealed(done).id,id);
      assert(!exists(p.tree)&&!exists(p.dir),'Replacement at retired path');
      return receipt;
    }
    directory(path.dirname(p.record));
    const ticket=sealed(p.record+'.retired');
    // Exclusive among concurrent wake-ups. A dead worker's claim never
    // grants permission, and a reused PID conservatively delays a retry.
    const own=path.join(p.ledger,'cleaning-'+process.pid);
    fs.writeFileSync(own,'',{flag:'wx'});
    claim=own;
    for(const f of fs.readdirSync(p.ledger)){
      const m=/^cleaning-([1-9][0-9]*)$/.exec(f);
      if(m&&+m[1]!==process.pid)assert(!qa.active(+m[1]),'Another cleanup is active');
    }
    assert(ticket.id===id&&ticket.project===p.project&&hex.test(ticket.sha)&&hex.test(ticket.retiredAtMain));
    assert(!exists(p.tree),'Replacement at former path');
    assert.equal(git(root,'rev-parse','HEAD'),git(root,'rev-parse','refs/heads/main'),'Expected main');
    const manifest=path.join(p.ledger,'inventory');
    const snap=sealed(manifest);
    assert.equal(ticket.output,digest(fs.readFileSync(manifest)),'Unbound inventory');
    assert(snap.id===id&&snap.project===p.project&&snap.output===p.output);
    git(root,'merge-base','--is-ancestor',ticket.retiredAtMain,'refs/heads/main');
    receipt.treeBytes=ticket.treeBytes;
    receipt.workers=snap.workers;
    if(exists(p.dir)){
      try{allow(p);cleanFiles(p,snap,receipt,now);}
      catch(e){receipt.held.push({name:'outputs',reason:message(e)});}
    }
    cleanBranches(p,ticket,snap.refs,receipt);
    if(!receipt.held.length&&!receipt.pending.length){
      assert(!exists(p.tree)&&!exists(p.dir),'Retirement incomplete');
      seal(done,{id,at:new Date(now).toISOString(),project:p.project,sha:ticket.sha});
      file(manifest);
      fs.unlinkSync(manifest);
    }
  }catch(e){receipt.held.push({name:'cleanup',reason:message(e)});}
  finally{
    if(claim){
      try{directory(loc.ledger);file(claim);fs.unlinkSync(claim);}
      catch(e){receipt.held.push({name:'claim',reason:message(e)});}
    }
  }
  return receipt;
}
function summarize(result,receipts){
  const summary={worktrees:0,plans:0,branches:0,builds:0,screenshots:0,files:0,logicalBytes:0,workerCleanup:{runs:0,bytes:0,screenshots:0},held:[],pending:[]};
  for(const r of result.results){
    if(r.status==='retired')summary.worktrees++;
    if(r.status==='held')summary.held.push({id:r.id,reason:r.reason});
  }
  for(const r of receipts){
    for(const k of ['branches','builds','screenshots','files','plans'])summary[k]+=r[k]||0;
    summary.logicalBytes+=r.bytes;
    if(result.results.some(x=>x.id===r.id&&x.status==='retired')){
      summary.logicalBytes+=r.treeBytes||0;
      if(r.workers)for(const key of Object.keys(summary.workerCleanup))summary.workerCleanup[key]+=r.workers[key];
    }
    for(const k of ['held','pending'])summary[k].push(...r[k].map(issue=>({id:r.id,...issue})));
  }
  result.cleanup=summary;
  if(summary.held.length)result.outstanding=true;
  return result;
}
function finish(root,result){
  const receipts=[];
  for(const item of result.results){
    if(item.status==='held'||!uuid.test(item.id))continue;
    const loc=paths(root,item.id);
    const entry=path.join(loc.state,'temporary','project-'+result.project,item.id+'.opened');
    if(exists(loc.ledger)||JSON.parse(read(entry)).managed)receipts.push(cleanup(root,item.id));
  }
  return summarize(result,receipts);
}
// Read only enrolled IDs. Do not enter an active owner's output directory.
async function recover(root,verifyMain){
  const base=path.join(root,'.git','brasswake-delivery','outputs');
  const results=[];
  if(!exists(base))return results;
  directory(base);
  for(const id of fs.readdirSync(base)){
    if(!uuid.test(id))continue;
    try{
      const p=paths(root,id);
      const {project,record}=registered(p);
      if(exists(path.join(p.ledger,'done')))continue;
      directory(path.dirname(record));
      if(exists(record+'.retired'))results.push(cleanup(root,id));
      else if(exists(record+'.verified')&&exists(record+'.released')&&!exists(record+'.retiring')&&
        !exists(path.join(path.dirname(record),'busy'))&&exists(path.join(p.ledger,'inventory'))){
        // Reuse the original verified game proof. All original guards still apply.
        const result=await require('./worktrees.cjs').project(root,project).retire(id,verifyMain);
        results.push(finish(root,result).cleanup);
      }
    }catch(e){results.push({id,held:[{name:'recovery',reason:message(e)}]});}
  }
  return results;
}
module.exports={allocate,parkBuild,freeze,remember,cleanup,finish,recover};
