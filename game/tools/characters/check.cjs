'use strict';
// All public inputs are local. Regenerating the paintings requires the private study.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const game=path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(game,f));
const json=f=>JSON.parse(read(f));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const data=name=>vm.runInNewContext(read('src/character_'+name.toLowerCase()+'.js')+'\nJSON.stringify(Character'+name+')',{},{timeout:3000});
const bank=json('docs/character-assets/character-bank.json');
const program=JSON.parse(data('Data')),actors=JSON.parse(data('Roster'));
const families=['bodies','faces','hair','headwear','accessories','animations','portraits','clothing','armor','weapons','mounts','icons'];
const range=(start,n)=>Array.from({length:n},(_,i)=>i+start);
function methods(b,p){
 const d=p.data;
 assert.equal(Object.keys(b.jobs).length,279);
 const steps=Object.values(b.jobs).flatMap(j=>Object.values(j.steps));
 assert.equal(steps.length,1038);
 assert.equal(steps.filter(s=>s==='integral to suit').length,8);
 assert.equal(steps.filter(s=>s==='physical review outstanding').length,1);
 assert.deepEqual(p.routes,b.paths,'Unregistered path changes');
 assert.equal(Object.keys(b.referenceFiles).length,40);
 assert.equal(Object.keys(b.sourceDecisions).length,263);
 assert.equal(Object.values(b.sourceDecisions).flatMap(Object.values).length,1014);
 assert.equal(b.baseViews.length,3093);
 const views=new Set();
 for(const [n,ids,files] of b.baseViews){
  assert(!views.has(n),'Duplicate study '+n);views.add(n);
  for(const file of files)assert(b.files[file],'Unresolved '+n+' '+file);
 }
 assert.equal(Object.keys(b.paths).length,1379);
 for(const name of Object.values(b.paths))assert(Object.hasOwn(b.files,name),name);
 assert.deepEqual(new Set(Object.values(b.paths)),new Set(Object.keys(b.files)),'Unused image');
 const held=d['bearing.json'].rows;
 assert.deepEqual(held.map(r=>r.n),range(6193,266));
 assert.deepEqual(b.scopedAcceptance[0].views,[6193,6458]);
 for(const row of held){
  assert(views.has(row.n));
  assert.deepEqual(row.angles,['S','SE','E','NE','N','NW','W','SW']);
 }
 assert.equal(held.reduce((s,r)=>s+r.frames*8,0),20080);
 for(const heading of ['S','SE','E','NE','N'])for(const [name,n] of [['walk',12],['run',14]]){
  const track=d.contact[name+heading];assert.equal(track.length,n);
  for(const feet of track)assert(feet.length===2&&feet.every(f=>f.length===3&&f.flat().every(Number.isFinite)));
 }
 assert.equal(d.cloth.length,240);
 assert.equal(d.activity.length,192);assert.equal(new Set(d.activity.map(r=>r.activity)).size,16);
 assert.equal(d.mounts.length,168);
 assert.equal(d.combat.rows.length,16);
 assert.equal(Object.keys(actors).length,795);
 assert.equal(Object.keys(b.paths).filter(f=>f.startsWith('roster/images/turn-')).length,20);
 for(const [key,start,count] of [['people',9300,20],['horses',9000,120],['fishing',6459,672],['combat',8200,72],['activity',8500,192]])assert.deepEqual(b.updates[key],[start,start+count-1]);
}
function inventory(b){
 const entries=Object.entries(b.files),manifest=new Map(json('../arttools/packed_manifest.json').map(r=>[r.path,r]));
 assert.equal(entries.length,1189);
 assert.deepEqual(new Set(entries.map(([f])=>f.split('/')[0])),new Set(families));
 const walk=rel=>fs.readdirSync(path.join(game,rel),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(rel+'/'+e.name):[rel+'/'+e.name]);
 assert.deepEqual(walk('art/characters').sort(),entries.map(([f])=>'art/characters/'+f).sort());
 for(const [name,expected] of entries){
  const f='art/characters/'+name,m=manifest.get(f),bytes=read(f);
  assert.equal(sha(bytes),expected,f);
  assert.equal(m?.sha256,expected,'Manifest '+f);assert.equal(m?.size,bytes.length,f);
 }
}
function check(){
 methods(bank,program);inventory(bank);
 assert.deepEqual(bank.checks,json('docs/character-assets/w34-checks.json'));
 assert.equal(read('docs/character-assets/W34_CHECKLIST.md').toString().replace(/\r\n/g,'\n'),require('./checklist.cjs').render(bank),'Regenerate the W34 checklist');
 const rules=json('docs/character-assets/method-lock.json');
 for(const [method,rule] of Object.entries(rules)){
  assert(rule.reference&&rule.control&&rule.check&&rule.limits,method);
  for(const [file,digest] of Object.entries(rule.inputs)){
   const bytes=read(file).toString('utf8').replace(/\r\n/g,'\n');
   assert.equal(sha(bytes),digest,method+' changed. Recheck '+rule.control+' against '+rule.reference+' and document the decision.');
  }
 }
 assert.deepEqual(Object.keys(rules).sort(),['activities','armed','clothing','fishing','identity','motion','mount','portrait']);
}
if(require.main===module){check();console.log('Character bank verified across 12 categories and 8 design methods.')}
module.exports={check,methods,bank,program};
