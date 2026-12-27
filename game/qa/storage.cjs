'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {randomUUID,createHash} = require('node:crypto');

const MiB = 1024 ** 2;
const limits = {slots:3, scratch:1536*MiB, free:2048*MiB, retained:48*MiB, runs:12, hours:72, summaryDays:30};
// Older checkouts recursively remove complete runs, including held evidence.
// Use both a separate namespace and a distinct ownership marker. Never adopt v1.
const workspace=require('./managed.cjs').current();
const cache = path.join(workspace?.dir||os.tmpdir(),'brasswake-qa-v2');
const marker = '.owned-by-brasswake-qa-v2';
const id = /^run-([1-9]\d{0,9})-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const released=new Set();
const tester=/(?:play(?:er)?[-_ ]?study|play[-_ ]?test|tester[-_ ]?profile|(?:^|[\\/._ -])tester(?:[\\/._ -]|$))/i;
const protectedName=name=>tester.test(name)||/(?:^|[._ -])(?:hold|keep|flagged|investigation|manual|approved|preserve|tester|do-not-delete)(?:[._ -]|$)/i.test(name);
const heldReport=report=>report.hold||report.keep||report.flagged||report.investigation||
  report.approved||report.preserve||report.tester||tester.test(JSON.stringify(report));

function inspect(dir) {
  const stat=fs.lstatSync(dir);
  assert(stat.isDirectory() && !stat.isSymbolicLink(),'Unsafe scratch location '+dir);
}
function inspectPath(dir){
  const parent=path.dirname(dir);
  if(parent!==dir)inspectPath(parent);
  inspect(dir);
}
function bytes(dir) {
  let total=0;
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    const child=path.join(dir,entry.name);
    if(entry.isSymbolicLink())continue;
    // The browser rotates its disk cache while measurements are in progress.
    try {total+=entry.isDirectory()?bytes(child):fs.lstatSync(child).size;}
    catch(e){if(e.code!=='ENOENT')throw e;}
  }
  return total;
}
function active(pid) {
  try {process.kill(pid,0); return true;}catch(e){return e.code!=='ESRCH';}
}
function disposableScratch(dir){
  inspect(dir);
  for(const name of fs.readdirSync(dir)){
    if(protectedName(name))return false;
    const file=path.join(dir,name);
    const s=fs.lstatSync(file);
    if(s.isDirectory()){if(!disposableScratch(file))return false;}
    else if(!s.isFile()||s.nlink!==1)return false;
  }
  return true;
}
function owned(base,create) {
  assert(!tester.test(path.resolve(base)),'Protected gameplay study');
  inspectPath(path.dirname(path.resolve(base)));
  if(!fs.lstatSync(base,{throwIfNoEntry:false})){
    if(!create)return false;
    try {
      fs.mkdirSync(base,{mode:0o700});
      fs.writeFileSync(path.join(base,marker),'2',{flag:'wx'});
    } catch(e) { if(e.code!=='EEXIST')throw e; }
  }
  inspect(base);
  const label=path.join(base,marker);
  const stat=fs.lstatSync(label,{throwIfNoEntry:false});
  assert(stat?.isFile() && stat.nlink===1 && fs.readFileSync(label,'utf8')==='2' &&
    !fs.lstatSync(path.join(base,'.owned-by-brasswake-qa-v1'),{throwIfNoEntry:false}),'Unowned scratch root');
  return true;
}
// Ignore an entire run if any part has been claimed or has unknown provenance.
function finished(dir){
  inspect(dir);
  const entries=fs.readdirSync(dir).sort();
  const files=[];
  for(const name of entries){
    if(name!=='complete.json' && !/^[\w-]+\.png$/.test(name))return;
    const file=path.join(dir,name),s=fs.lstatSync(file);
    if(!s.isFile() || s.nlink!==1 || protectedName(name))return;
    const time=Math.max(s.birthtimeMs,s.mtimeMs);
    if(!Number.isFinite(time)||time<=0)return;
    files.push({name,file,time,size:s.size,ino:s.ino,change:s.ctimeMs});
  }
  const summary=files.find(f=>f.name==='complete.json');
  if(!summary || summary.size>MiB)return;
  const text=fs.readFileSync(summary.file,'utf8');
  let report;
  try{report=JSON.parse(text);}catch{return;}
  if(!report || typeof report.passed!=='boolean'||heldReport(report))return;
  const shots=files.filter(f=>f!==summary);
  const list=report.retainedImages;
  // V2 always records its images. A prior expiry can leave only the compact result.
  if(!Array.isArray(list)||list.some(name=>typeof name!=='string'||!/^[-\w]+\.png$/.test(name)||protectedName(name))||
     (shots.length && list.length!==shots.length)||
     shots.some((f,i)=>list[i]!==f.name))return;
  return {dir,files,summary,time:Math.max(...files.map(f=>f.time))};
}
function unchanged(item){
  return JSON.stringify(finished(item.dir))===JSON.stringify(item);
}
function collect(base=cache, quota=limits, now=Date.now()) {
  return scan(base,quota,now,true);
}
function report(base=cache, quota=limits, now=Date.now()) {
  return scan(base,quota,now,false);
}
function scan(base,quota,now,apply){
  const candidates=[];
  if(!owned(base,apply))return {busy:0,count:0,size:0,held:0,previews:0,heldPreviews:0,candidates};
  const retained=[];
  let busy=0,held=0;
  for(const name of fs.readdirSync(base)){
    const m=id.exec(name);
    if(!m)continue;
    const dir=path.join(base,name);
    try {
      inspect(dir);
      if(+m[1]>2147483647){held++;continue;}
      const done=fs.lstatSync(path.join(dir,'complete.json'),{throwIfNoEntry:false});
      if(!released.has(dir)&&active(+m[1])){if(!done)busy++;else held++;continue;}
      if(!done){
        const entries=fs.readdirSync(dir);
        if(entries.some(n=>n!=='scratch')){held++;continue;}
        if(entries.length&&!disposableScratch(path.join(dir,'scratch'))){held++;continue;}
        if(apply){
          fs.rmSync(dir,{recursive:true,force:true,maxRetries:2});
          console.warn('Discarded interrupted scratch',name);
        }else candidates.push({name,kind:'scratch',bytes:bytes(dir)});
        continue;
      }
      const item=finished(dir);
      if(!item||item.time>now){held++;continue;}
      retained.push(item);
    } catch(e){if(e.code!=='ENOENT')throw e;}
  }
  let size=0,count=0;
  for (const item of retained.sort((a,b)=>b.time-a.time)){
    const expired=now-item.time>=quota.hours*3600000;
    const remove=now-item.time>=quota.summaryDays*86400000 || count>=quota.runs || size+item.summary.size>quota.retained;
    const total=item.files.reduce((n,f)=>n+f.size,0);
    const trim=expired||size+total>quota.retained;
    if(remove || (trim&&item.files.length>1)){
      try{
        if(!unchanged(item)){held++;continue;}
        if(apply){
          for(const f of item.files)if(f!==item.summary)fs.unlinkSync(f.file);
        }else candidates.push({name:path.basename(item.dir),kind:remove?'run':'images',
          bytes:remove?total:total-item.summary.size});
        if(remove){
          if(apply){
            fs.unlinkSync(item.summary.file);
            fs.rmdirSync(item.dir);
            released.delete(item.dir);
          }
          continue;
        }
      }catch(e){if(e.code==='ENOENT')continue;throw e;}
    }
    count++;size+=trim?item.summary.size:total;
  }
  const previews=scanPreviews(base,quota,now,apply,candidates);
  return {busy,count,size,held,...previews,...(apply?{}:{candidates})};
}
function lease(base=cache,quota=limits) {
  const before=collect(base,quota);
  assert(before.busy<quota.slots,'Too many active browser workers');
  const dir=path.join(base,'run-'+process.pid+'-'+randomUUID());
  const scratch=path.join(dir,'scratch');
  fs.mkdirSync(dir,{mode:0o700});
  fs.mkdirSync(scratch);
  const images=new Map();
  function checkOutputs(){
    inspect(dir);
    inspect(scratch);
    for(const name of fs.readdirSync(dir)){
      if(name==='scratch')continue;
      const file=fs.lstatSync(path.join(dir,name));
      assert(file.isFile() && file.nlink===1 && images.get(name)===file.size,
        'Unexpected retained output. Keep recordings and temporary files in worker scratch.');
    }
  }
  const guard=()=>{
    checkOutputs();
    const disk=fs.statfsSync(dir);
    assert(disk.bavail*disk.bsize>=quota.free,'Low disk space. Stop browser work to preserve player data.');
    assert(bytes(scratch)<=quota.scratch,'Browser scratch budget exceeded');
  };
  try{
    guard();
    assert(collect(base,quota).busy<=quota.slots,'Worker limit reached');
  }catch(e){
    // No browser has started. Only empty directories belong to this failed lease.
    fs.rmdirSync(scratch);
    fs.rmdirSync(dir);
    throw e;
  }
  let written=0;
  return {dir,scratch,guard,
    save(name,buffer){
      assert(/^[\w-]+\.png$/.test(name));
      if(written+buffer.length>8*MiB)throw Error('Screenshot budget exceeded');
      assert(Buffer.isBuffer(buffer),'Expected screenshot bytes');
      fs.writeFileSync(path.join(dir,name),buffer,{flag:'wx'});
      images.set(name,buffer.length);
      written+=buffer.length;
    },
    finish(report,keep=false) {
      checkOutputs();
      assert(disposableScratch(scratch),'Protected or linked scratch');
      keep=keep||heldReport(report)||[...images.keys()].some(protectedName);
      const reclaimed=workspace&&base===cache?{scratchBytes:bytes(scratch),screenshots:keep?0:images.size,
        imageBytes:keep?0:written}:undefined;
      const output=JSON.stringify({...report,reclaimed,retainedImages:keep?[...images.keys()].sort():[]});
      assert(Buffer.byteLength(output)<=MiB,'Evidence summary over 1 MiB');
      fs.rmSync(scratch,{recursive:true,force:true,maxRetries:4,retryDelay:250});
      if(!keep)for(const file of images.keys())fs.unlinkSync(path.join(dir,file));
      fs.writeFileSync(path.join(dir,'complete.json'),output,{flag:'wx'});
      released.add(dir);
      return collect(base,quota);
    }};
}
// Only new disposable previews can be registered. Never adopt an existing build.
const previewId=/^preview-([1-9]\d{0,9})-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
function previewFiles(root){
  const rows=[];
  function walk(dir){
    inspect(dir);
    for(const name of fs.readdirSync(dir).sort()){
      const file=path.join(dir,name),stat=fs.lstatSync(file);
      const rel=path.relative(root,file);
      assert(!name.startsWith('.')&&!stat.isSymbolicLink()&&!tester.test(name),'Unsafe preview');
      if(stat.isDirectory()){
        assert(!protectedName(name),'Protected directory');
        rows.push([rel,stat.ino,null,stat.birthtimeMs,stat.mtimeMs]);
        walk(file);continue;
      }
      assert(stat.isFile()&&stat.nlink===1,'Linked preview');
      const hash=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
      if(protectedName(name)){
        // These are packaged animation names. Never infer this from the basename alone.
        const url=rel.split(path.sep).join('/');
        assert(/^art\/characters\/(?:mounts\/mounts\/approved-(?:f|m|tack|wild)(?:gallop|walk)|weapons\/forward30\/hold)\.webp$/.test(url),'Protected preview');
        const manifest=path.join(root,'offline-manifest.json');
        const s=fs.lstatSync(manifest);
        assert(s.isFile()&&s.nlink===1);
        assert(JSON.parse(fs.readFileSync(manifest,'utf8')).files.some(f=>f.url===url&&f.sha256===hash));
      }
      rows.push([rel,stat.ino,stat.size,stat.birthtimeMs,stat.mtimeMs,hash]);
    }
  }
  walk(root);
  return rows;
}
function preview(build,base=cache){
  owned(base,true);
  const dir=path.join(base,'preview-'+process.pid+'-'+randomUUID());
  fs.mkdirSync(dir);
  const output=path.join(dir,'build');
  fs.mkdirSync(output);
  build(output);
  const files=previewFiles(output);
  assert(files.length>0);
  fs.writeFileSync(path.join(dir,'generated.json'),JSON.stringify(files),{flag:'wx',flush:true});
  return dir;
}
// An owner explicitly releases the unused preview. A changed tree is held.
function releasePreview(name,base=cache){
  assert(previewId.test(name),'Invalid preview');
  assert(owned(base,false),'Missing preview cache');
  const dir=path.join(base,name);
  inspect(dir);
  const manifest=path.join(dir,'generated.json');
  const s=fs.lstatSync(manifest);
  assert(s.isFile()&&s.nlink===1);
  assert.deepEqual(previewFiles(path.join(dir,'build')),JSON.parse(fs.readFileSync(manifest,'utf8')));
  fs.writeFileSync(path.join(dir,'released'),name,{flag:'wx',flush:true});
}
function scanPreviews(base,quota,now,apply,candidates){
  let previews=0,found=0;
  for(const name of fs.readdirSync(base)){
    const match=previewId.exec(name);
    if(!match)continue;
    found++;
    if(+match[1]>2147483647 || active(+match[1]))continue;
    const dir=path.join(base,name);
    try{
      inspect(dir);
      if(fs.readdirSync(dir).sort().join('|')!=='build|generated.json|released')continue;
      const label=path.join(dir,'released'),manifest=path.join(dir,'generated.json');
      const meta=[label,manifest].map(f=>fs.lstatSync(f));
      const cutoff=now-quota.hours*3600000;
      if(meta.some(s=>!s.isFile()||s.nlink!==1||Math.max(s.birthtimeMs,s.mtimeMs)>cutoff))continue;
      if(fs.readFileSync(label,'utf8')!==name)continue;
      const output=path.join(dir,'build');
      const rows=previewFiles(output);
      assert.deepEqual(rows,JSON.parse(fs.readFileSync(manifest,'utf8')));
      if(!rows.length||rows.some(row=>Math.max(row[3],row[4])>cutoff))continue;
      if(fs.readdirSync(dir).sort().join('|')!=='build|generated.json|released')continue;
      if(!apply){
        candidates.push({name,kind:'preview',bytes:rows.reduce((sum,row)=>sum+row[2],meta[0].size+meta[1].size)});
        previews++;
        continue;
      }
      for(const [rel,ino,size,birth,mtime] of rows.reverse()){
        const target=path.join(output,rel);
        inspectPath(path.dirname(target));
        const s=fs.lstatSync(target);
        assert(s.ino===ino&&s.birthtimeMs===birth&&!s.isSymbolicLink());
        if(size===null)fs.rmdirSync(target);
        else{
          assert(s.isFile()&&s.nlink===1&&s.mtimeMs===mtime&&s.size===size);
          fs.unlinkSync(target);
        }
      }
      fs.rmdirSync(output);
      fs.unlinkSync(label);fs.unlinkSync(manifest);fs.rmdirSync(dir);previews++;
    }catch(e){if(apply)console.warn('Held preview',name,e.code||'unverified');}
  }
  return {previews,heldPreviews:found-previews};
}
module.exports={limits,cache,bytes,collect,report,lease,preview,releasePreview,
  marker,id,previewId,active,owned,finished,disposableScratch,protectedName,previewFiles};
if(require.main===module){
  const [cmd,arg,...extra]=process.argv.slice(2);
  assert(!extra.length);
  if(cmd==='preview'&&arg===undefined){
    console.log(preview(output=>require('node:child_process').execFileSync(process.execPath,['build.js'],
      {cwd:path.resolve(__dirname,'..'),env:{...process.env,BW_DIST:output},stdio:'inherit'})));
  }else if(cmd==='release-preview'&&arg)releasePreview(arg);
  else{
    assert(arg===undefined&&(cmd===undefined||cmd==='report'));
    const workspaces=require('./worktrees.cjs').registrationReport(path.resolve(__dirname,'../..'));
    console.log(JSON.stringify({cache,...workspaces,...(cmd==='report'?report():collect())}));
  }
}
