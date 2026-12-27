'use strict';
// Resolve only the sibling output allocated to this exact registered checkout.
// No Git invocation on imports (including CI's sparse proof checkout).
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const exists=p=>!!fs.lstatSync(p,{throwIfNoEntry:false});
const identity=s=>[s.dev,s.ino,s.birthtimeNs].join(':');
function directory(p,create=false){
  const parent=path.dirname(p);
  if(parent!==p)directory(parent,create);
  if(create&&!exists(p)){
    try{fs.mkdirSync(p,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;}
  }
  const st=fs.lstatSync(p,{bigint:true});
  assert(st.isDirectory()&&!st.isSymbolicLink(),'Unsafe directory '+p);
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
const digest=data=>createHash('sha256').update(data).digest('hex');
function write(p,data){
  fs.writeFileSync(p,JSON.stringify(data)+'\n',{flag:'wx',mode:0o600,flush:true});
}
// Detect receipt damage. The local operator and private Git directory are trusted.
function seal(p,data){write(p,{...data,checksum:digest(JSON.stringify(data))});}
function sealed(p){
  const {checksum,...data}=JSON.parse(read(p));
  assert.equal(checksum,digest(JSON.stringify(data)),'Damaged closure receipt');
  return data;
}
function paths(root,id){
  assert(uuid.test(id));
  const state=path.join(root,'.git','brasswake-delivery');
  return {root,id,state,dir:path.join(root,'work','bw-qa',id),
    tree:path.join(root,'work','bw-disposable',id),ledger:path.join(state,'outputs',id)};
}
function registered(p){
  directory(p.ledger);
  const data=sealed(path.join(p.ledger,'owner'));
  assert(data.id===p.id&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(data.project)&&
    !/play(?:er)?-?study|play-?test|tester/.test(data.project),'Invalid output owner');
  return {...data,record:path.join(p.state,'temporary','project-'+data.project,p.id)};
}
function current(tree=path.resolve(__dirname,'../..')){
  const id=path.basename(tree);
  if(!uuid.test(id)||path.basename(path.dirname(tree))!=='bw-disposable')return;
  const p=paths(path.resolve(tree,'../../..'),id);
  if(p.tree!==tree||!exists(p.ledger))return; // pre-registration checkout
  const info=registered(p);
  directory(path.dirname(info.record));
  assert(!exists(info.record+'.released')&&!exists(info.record+'.retired'),'Released checkout');
  assert.equal(directory(tree),info.checkout);
  assert.equal(directory(p.dir),info.output);
  return {...p,...info};
}
module.exports={current,paths,registered,uuid,directory,exists,identity,file,read,write,seal,sealed,digest};
