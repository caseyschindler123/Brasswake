'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const yaml=require('yaml');
const {profiles,select,profileRoot}=require('../browser.cjs');
const {validate,eligible}=require('../proof.cjs');
const sha='a'.repeat(40);
const list=[{name:'load',run(){},hosted:true},{name:'fault',run(){},deep:true}];
const result=profiles.map(profile=>({
  commit:sha,mode:'release',rules:{count:10},packageSha256:'b'.repeat(64),
  profiles:[{profile,planned:['load','fault'],passed:true,commit:sha,deep:true,hosted:false,
    cases:list.map(({name})=>({name,ok:true,ms:10}))}]
}));
test('A browser profile can use only another spelling of the same scratch directory',()=>{
  const root=path.dirname(__dirname);
  assert.equal(profileRoot(root,root),root);
  assert.equal(profileRoot(root,''),root);
  assert.throws(()=>profileRoot(root,__dirname),/scratch/);
  assert.throws(()=>profileRoot(root,'system'),/scratch/);
  assert.equal(fs.realpathSync.native(profileRoot(root)),fs.realpathSync.native(root));
});
test('Reject missing, partial, duplicated, mismatched and failed results even when job reports success',()=>{
  validate(result,'release',sha,list);
  for(const corrupt of [
    rows=>rows.pop(), rows=>rows[2]=rows[1], rows=>rows[1].packageSha256='a'.repeat(64),
    rows=>rows[0].commit='b'.repeat(40),rows=>rows[2].rules.count=0,
    rows=>rows[1].profiles[0].cases.pop(),rows=>rows[0].profiles[0].cases[0].ok=false,
    rows=>rows[2].profiles[0].planned.reverse(),rows=>rows[1].profiles[0].deep=false]){
    const rows=structuredClone(result);corrupt(rows);
    assert.throws(()=>validate(rows,'release',sha,list));
  }
  assert.throws(()=>select([...list,list[0]],profiles[0]));
  assert.deepEqual(select(list,profiles[1],{hosted:true}),[list[0]]);
});
test('Only an original exact candidate run can authorize the archive',()=>{
  const run={head_sha:sha,head_branch:'candidate/'+sha,event:'push',path:'.github/workflows/examine.yml',
    head_repository:{full_name:'caseyschindler123/Brasswake'},conclusion:'success',run_attempt:1};
  eligible(run,sha);
  for(const [k,v] of Object.entries({head_sha:'b'.repeat(40),head_branch:'main',event:'schedule',run_attempt:2,
    path:'other',head_repository:{full_name:'fork'},conclusion:'failure'}))assert.throws(()=>eligible({...run,[k]:v},sha));
});
test('Nightly, candidate and delivery jobs have separate permissions, fixed dependencies and expiry',()=>{
  const load=name=>yaml.parse(fs.readFileSync(path.resolve(__dirname,'../../../.github/workflows/'+name+'.yml'),'utf8'));
  const examine=load('examine'),deliver=load('deliver');
  assert.deepEqual(examine.permissions,{contents:'read'});
  assert.deepEqual(examine.on.schedule,[{cron:'7 10 * * *'}]);
  assert.deepEqual(Object.keys(deliver.on),['workflow_dispatch']);
  assert.deepEqual(deliver.jobs.hosted.needs,'publish');
  assert.equal(deliver.jobs.publish.needs,'prepare');
  for(const doc of [examine,deliver])for(const [name,job] of Object.entries(doc.jobs)){
    assert(job['timeout-minutes']>0);
    if(name!=='publish')assert(!job.permissions);
    if(job.strategy)assert.deepEqual(job.strategy.matrix.device,profiles);
    if(job.container)assert.match(job.container.image,/@sha256:[a-f0-9]{64}$/);
    for(const step of job.steps.filter(s=>s.uses)){
      assert.match(step.uses,/@[a-f0-9]{40}$/);
      if(step.uses.startsWith('actions/upload-artifact'))assert([1,3].includes(step.with['retention-days']));
    }
  }
});

test('Every production journey and profile is accounted for against the live inventory',()=>{
  const {inventory,verify}=require('../coverage.cjs');
  const current=inventory();
  assert.deepEqual(current,require('../journeys.json'),'Review new checks and update the journey inventory');
  const group='phone-webkit/public', removed=group+'/query-retry';
  const short={...current,[group]:current[group].filter(name=>name!=='query-retry')};
  assert.throws(()=>verify(current,short),/Lost player coverage/);
  assert.throws(()=>verify(current,short,[{removed,replacement:'unknown'}]),/Missing replacement/);
  const replacement='query-and-bag';
  const next={...short,[group]:short[group].concat(replacement)};
  assert.throws(()=>verify(current,next,[{removed,replacement}]),/explicit decision/);
  verify(current,next,[{removed,replacement,decision:'2026-12-27 Approved fixture rename preserves the query and the Bag.'}]);
});

test('Every profile exercises real play and recovery before and after publication',()=>{
  const inventory=require('../browser.cjs').cases();
  for(const profile of profiles){
    const remote=select(inventory,profile,{hosted:true}).map(c=>c.name);
    const deep=select(inventory,profile,{deep:true}).map(c=>c.name);
    for(const id of ['new-arrival','query-retry','combat-miss','farm-harvest','sandbox-reset',
      'world-slot-resume','restore-before-update','stale-tab-export'])assert(remote.includes(id),profile+' missing '+id);
    for(const id of [...remote,'duplicate-identity-recovery','interrupted-first-write','field-surface',
      'night-alchemy','journey-controls'])assert(deep.includes(id),profile+' missing '+id);
  }
});

test('A wrong commit, changed bytes or an unlisted asset fails package verification',t=>{
  const {verify,digest}=require('../package.cjs');
  const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'brasswake-proof-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  fs.mkdirSync(path.join(root,'vendor'));
  const put=(name,data)=>fs.writeFileSync(path.join(root,name),data);
  const runtime='vendor/game-'+digest('runtime')+'.js';
  const version=digest('fixture');
  const html=version+runtime;
  const assets={'index.html':html,'manifest.webmanifest':'{"icons":[]}',[runtime]:'runtime',
    'vendor/sql-asm.js':'sql','vendor/SQL-LICENSE':'notice'};
  const files=Object.entries(assets).map(([url,data])=>{
    put(url,data);
    return {url,bytes:data.length,sha256:digest(data)};
  });
  put('release.json',JSON.stringify({commit:sha,htmlSha256:digest(html)}));
  put('offline-manifest.json',JSON.stringify({files,version,bytes:files.reduce((n,f)=>n+f.bytes,0)}));
  put('service-worker.js',fs.readFileSync(path.join(__dirname,'../../src/service-worker.js')));
  verify(sha,root);
  assert.throws(()=>verify('c'.repeat(40),root),/revision/);
  put(runtime,'damaged');
  assert.throws(()=>verify(sha,root),/vendor/);
  put(runtime,'runtime');
  put('unexpected.js','');
  assert.throws(()=>verify(sha,root),/unexpected/);
});
