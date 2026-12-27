'use strict';
// One queue per clone. All commits and approvals come from a human-directed
// project chat. A ready message can wake an agent, never authorize new scope.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const sha=/^[0-9a-f]{40}$/;
const name=/^[a-z0-9][a-z0-9-]{0,63}$/;
const exists=file=>fs.lstatSync(file,{throwIfNoEntry:false});
const text=value=>typeof value==='string'&&value.trim().length>=5&&value.length<=1000;
const now=()=>new Date().toISOString();
const empty=()=>({version:1,items:[],batch:null,generation:0});

function store(dir){
  const file=path.join(dir,'studio.json'),lock=path.join(dir,'studio.lock');
  function safe(){
    const stat=exists(dir);
    if(stat)assert(stat.isDirectory()&&!stat.isSymbolicLink(),'Unsafe delivery directory');
    if(exists(file))assert(exists(file).isFile()&&exists(file).nlink===1,'Unsafe queue file');
  }
  function read(){
    safe();
    if(!exists(file))return empty();
    const values=JSON.parse(fs.readFileSync(file,'utf8'));
    assert(values.version===1&&Array.isArray(values.items)&&Number.isSafeInteger(values.generation));
    return values;
  }
  function edit(fn){
    safe();
    if(!exists(dir))fs.mkdirSync(dir,{recursive:true});
    assert(!exists(lock),'Busy or interrupted queue. Inspect owner and status before recovery.');
    fs.writeFileSync(lock,JSON.stringify({pid:process.pid,at:now()}),{flag:'wx',mode:0o600,flush:true});
    try{
      const data=read();
      const result=fn(data);
      assert(!result?.then,'Queue edits must be synchronous');
      data.generation++;
      const temp=file+'.'+randomUUID();
      fs.writeFileSync(temp,JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600,flush:true});
      fs.renameSync(temp,file);
      return result;
    }finally{fs.unlinkSync(lock);}
  }
  return {read,edit,stopped:()=>!!exists(path.join(dir,'hold'))};
}
function queue(){
  const root=path.resolve(__dirname,'../..');
  const git=(...args)=>execFileSync('git',['--no-optional-locks','--no-replace-objects',...args],{cwd:root,encoding:'utf8'}).trim();
  assert(!Object.keys(process.env).some(k=>/^GIT_(DIR|WORK_TREE|COMMON_DIR|INDEX_FILE)$/i.test(k)),'Redirected Git environment');
  const common=fs.realpathSync.native(path.resolve(root,git('rev-parse','--git-common-dir')));
  assert.equal(path.basename(common),'.git');
  return store(path.join(common,'brasswake-delivery'));
}
function item(s,id){
  const it=s.items.find(i=>i.id===id);
  assert(it,'Unknown project '+id);
  return it;
}
function eligible(s){
  return s.items.filter(i=>i.stage==='ready'&&!i.hold&&i.dependencies.every(d=>item(s,d).stage==='closed'))
    .sort((a,b)=>a.turn-b.turn);
}
function wake(s){
  if(!s.batch){
    const next=eligible(s)[0];
    s.worker=next?(s.worker||next.owner):null;
  }
  return s.worker;
}
function owner(s,who,batch){
  assert(s.batch&&s.batch.id===batch&&who===s.worker,'Stale batch or different coordinator');
  return s.batch;
}
function active(s,who,batch,phases){
  const b=owner(s,who,batch);
  assert(phases.includes(b.phase),'Unexpected release phase '+b.phase);
  assert(b.ids.every(id=>!item(s,id).hold),'Selected work on hold');
  return b;
}
function transition(s,args){
  const [op,id,who,value,extra,mode='group',...deps]=args;
  const count=n=>assert.equal(args.length,n,'Unexpected arguments for '+op);
  if(op==='start'){
    assert(name.test(id)&&name.test(who)&&text(value)&&text(extra)&&!s.items.some(x=>x.id===id),'Check ID, owner, brief and authority');
    assert(['group','solo','preview','control'].includes(mode)&&deps.every(d=>item(s,d)));
    s.items.push({id,owner:who,scope:value,authority:extra,mode,dependencies:deps,stage:'building',created:now()});
  }else if(op==='together'){
    assert(args.length>=5&&(args.length-2)%3===0&&name.test(id));
    for(let i=2;i<args.length;i+=3)transition(s,['ready',args[i],id,args[i+1],args[i+2]]);
  }else if(op==='work'){
    count(2);
    assert(name.test(id));
    if(s.worker&&s.worker!==id)return {worker:s.worker,waiting:true};
    if(!s.batch)return transition(s,['take',id]);
    return {worker:id,batch:s.batch,resume:true};
  }else if(op==='take'){
    count(2);
    assert(name.test(id)&&!s.batch&&(!s.worker||s.worker===id),'A coordinator already owns this turn');
    const list=eligible(s);
    if(!list.length)return {idle:true};
    const ids=(list[0].mode==='group'?list.filter(i=>i.mode==='group'):[list[0]]).map(i=>i.id);
    s.worker=id;
    s.batch={id:randomUUID(),ids,phase:'integrating',started:now()};
    for(const key of ids)item(s,key).stage='selected';
  }else if(op==='transfer'){
    count(4);
    assert(s.worker===id&&name.test(who)&&who!==id&&text(value),'Record explicit owner transfer and reconciliation');
    s.transfer={from:id,to:who,reason:value,at:now()};
    s.worker=who;
  }else if(op==='return'){
    count(4);
    const b=owner(s,who,id);
    assert(['integrating','submitted'].includes(b.phase)&&text(value),'Reconcile publication first');
    for(const key of b.ids){
      const it=item(s,key);
      it.stage='ready';
      it.lastAttempt={...b,reason:value};
    }
    s.batch=null;
  }else{
    const it=item(s,id);
    assert(it.stage!=='closed','Finished project');
    if(op==='withdraw'){
      count(4);
      assert(['ready','building'].includes(it.stage)&&it.owner===who&&text(value));
      Object.assign(it,{stage:'withdrawn',withdrawn:value,at:now()});
    }else if(op==='hold'){
      count(3);
      assert(text(who),'Specify the reason');
      it.hold=who;
    }else if(op==='resume'){
      count(4);
      assert(it.hold&&it.owner===who&&text(value),'Record new authority');
      it.resumed={at:now(),authority:value};
      delete it.hold;
    }else if(op==='ready'){
      count(5);
      assert(it.owner===who&&['building','ready'].includes(it.stage)&&sha.test(value)&&text(extra),'Invalid handoff');
      assert(it.mode!=='preview','A preview requires fresh delivery authority');
      if(it.tip!==value)it.turn=s.generation;
      Object.assign(it,{stage:'ready',tip:value,evidence:extra,ready:now()});
    }else if(op==='authorize'){
      count(4);
      assert(it.mode==='preview'&&it.owner===who&&text(value),'Record the explicit release instruction');
      it.mode='solo';
      it.authority=value;
    }else{
      assert.fail('Expected start, ready, status, work, hold, resume, withdraw, authorize, transfer or return');
    }
  }
  return {worker:wake(s),batch:s.batch,next:eligible(s).map(x=>x.id)};
}
function pin(s,who,batch,details,ancestor){
  const b=active(s,who,batch,['integrating']);
  const {source,live,base,head,pr}=details;
  assert([source,live,base,head].every(x=>sha.test(x))&&/^[1-9]\d*$/.test(pr));
  for(const id of b.ids){
    const it=item(s,id);
    assert(it.mode!=='control'&&it.mode!=='preview','Use the control path for non-game work');
    ancestor(it.tip,head);
  }
  for(const other of s.items){
    if(other.tip&&other.stage!=='closed'&&!b.ids.includes(other.id)){
      assert(!details.contains(other.tip),'Unselected project is included: '+other.id);
    }
  }
  ancestor(head,source);
  ancestor(base,source);
  Object.assign(b,{source,live,base,head,pr,phase:'checking'});
}
function finish(s,who,batch,result){
  const b=active(s,who,batch,['delivered','integrating']);
  const control=b.ids.length===1&&item(s,b.ids[0]).mode==='control';
  assert(control?b.phase==='integrating':b.phase==='delivered');
  for(const id of b.ids){
    const it=item(s,id);
    const proof=result[id];
    assert(proof&&proof.project===id&&proof.results?.length&&
      (control?proof.source===it.tip:proof.source===b.source&&proof.delivery===b.delivery),'Missing verified closure '+id);
    Object.assign(it,{stage:'closed',source:proof.source,main:proof.main,delivery:proof.delivery,
      cleanup:proof.results,receipt:proof.cleanup,closed:now(),batch:b.id});
  }
  s.batch=null;
  return {worker:wake(s),next:eligible(s).map(i=>i.id)};
}
function status(q){
  const s=q.read();
  return {stopped:q.stopped(),...s,next:eligible(s).map(i=>i.id)};
}
if(require.main===module){
  try{
    const args=process.argv.slice(2),q=queue();
    const notify=['ready','together'].includes(args[0]);
    const worker=args[0]==='ready'?args[2]:args[1];
    if(notify)for(let i=3;i<args.length;i+=3){
      assert(sha.test(args[i]));
      execFileSync('git',['--no-lazy-fetch','cat-file','-e',args[i]+'^{commit}'],{cwd:__dirname});
    }
    const result=!args.length||args[0]==='status'?status(q):q.edit(s=>{
      assert(!q.stopped()||args[0]==='hold','Deployment held');
      return transition(s,args);
    });
    if(notify&&result.worker===worker&&!result.batch){
      // The elected agent gets a concrete integration assignment in this turn.
      // Re-check under the lock in case another ready signal arrived first.
      const assignment=q.edit(s=>{
        assert(!q.stopped(),'Deployment held');
        return transition(s,['work',worker]);
      });
      console.log(JSON.stringify(assignment,null,2));
    }else console.log(JSON.stringify(result,null,2));
  }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={store,queue,transition,status,item,active,owner,pin,finish};
