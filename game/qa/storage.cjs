'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {randomUUID} = require('node:crypto');

const MiB = 1024 ** 2;
const limits = {slots:3, scratch:1536*MiB, free:2048*MiB, retained:48*MiB, runs:12, days:7};
const cache = path.join(os.tmpdir(),'brasswake-qa-v1');
const marker = '.owned-by-brasswake-qa-v1';
const id = /^run-(\d+)-[0-9a-f-]{36}$/;

function inspect(dir) {
  const stat=fs.lstatSync(dir);
  assert(stat.isDirectory() && !stat.isSymbolicLink(),'Unsafe scratch location '+dir);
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
function initialize(base) {
  try {
    fs.mkdirSync(base,{mode:0o700});
    fs.writeFileSync(path.join(base,marker),'1',{flag:'wx'});
  } catch(e) { if(e.code!=='EEXIST')throw e; }
  inspect(base);
  const label=path.join(base,marker);
  assert(fs.lstatSync(label).isFile() && fs.readFileSync(label,'utf8')==='1','Unowned scratch root');
}
// Only complete, privately owned run directories are disposable. A live PID always wins.
function collect(base=cache, quota=limits, now=Date.now()) {
  initialize(base);
  const retained=[];
  let busy=0;
  for(const name of fs.readdirSync(base)){
    const m=id.exec(name);
    if(!m)continue;
    const dir=path.join(base,name);
    try {
      inspect(dir);
      const done=path.join(dir,'complete.json');
      if(!fs.existsSync(done)){
        if(active(+m[1])){busy++;continue;}
        fs.rmSync(dir,{recursive:true,force:true,maxRetries:2});
        console.warn('Discarded interrupted scratch',name);
        continue;
      }
      retained.push({name,dir,time:fs.statSync(done).mtimeMs,size:bytes(dir)});
    } catch(e){if(e.code!=='ENOENT')throw e;}
  }
  let size=0,count=0;
  for (const item of retained.sort((a,b)=>b.time-a.time)){
    if(now-item.time>quota.days*86400000 || count>=quota.runs || size+item.size>quota.retained){
      fs.rmSync(item.dir,{recursive:true,force:true,maxRetries:2});
    }else{count++;size+=item.size;}
  }
  return {busy,count,size};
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
  }catch(e){fs.rmSync(dir,{recursive:true,force:true});throw e;}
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
      fs.rmSync(scratch,{recursive:true,force:true,maxRetries:4,retryDelay:250});
      if(!keep)for(const file of images.keys())fs.unlinkSync(path.join(dir,file));
      const output=JSON.stringify(report);
      assert(Buffer.byteLength(output)<=MiB,'Evidence summary over 1 MiB');
      fs.writeFileSync(path.join(dir,'complete.json'),output,{flag:'wx'});
      return collect(base,quota);
    }};
}
module.exports={limits,cache,bytes,collect,lease};
if(require.main===module)console.log(cache,collect());
