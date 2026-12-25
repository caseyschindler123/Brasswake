'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {run:nodeTest}=require('node:test');
const {profiles,run,cases,select}=require('./browser.cjs');
const pkg=require('./package.cjs');
const {collect}=require('./storage.cjs');
const game=path.resolve(__dirname,'..');

async function rules(deep){
  if(deep)process.env.BW_DEEP='1';
  const files=['rules','continuity','system'].flatMap(dir=>{
    const folder=path.join(__dirname,dir);
    const found=fs.readdirSync(folder).filter(f=>f.endsWith('.test.cjs'));
    assert(found.length,'No tests for '+dir);
    return found.map(f=>path.join(folder,f));
  });
  let count=0,bad=0;
  const executed=new Set();
  for await(const {type,data} of nodeTest({files,concurrency:2,timeout:120000})){
    if(type==='test:pass'||type==='test:fail'){
      count++;
      const ok=type==='test:pass'&&!data.skip&&!data.todo;
      if(data.file)executed.add(path.resolve(data.file));
      console.log(ok?'PASS':'FAIL',data.name,Math.round(data.details.duration_ms)+'ms');
      if(!ok){bad++;console.error(data.details.error || data);}
    }else if(type==='test:stderr'||type==='test:stdout')process.stderr.write(data.message);
  }
  assert(count && !bad,bad+' failed, skipped or unfinished checks');
  for(const f of files)assert(executed.has(f),'No results for '+f);
  return {count,files:files.length};
}
async function main([mode='dev',device,match,...extra]){
  const start=Date.now();
  process.chdir(game);
  assert(!extra.length);
  console.log('Storage',collect());
  const deep=['nightly','release'].includes(mode);
  if(mode==='dev'){assert(!device);return console.log(await rules(false));}
  if(mode==='inventory'){
    for(const profile of profiles)for(const scope of [{},{deep:true},{hosted:true}])
      console.log(profile,scope,select(cases(),profile,scope).map(c=>c.name));
    return;
  }
  assert(['play','check','nightly','release','hosted'].includes(mode),'Unknown check mode');
  const hosted=mode==='hosted';
  assert(!match||mode==='play','Filtered runs are for development only');
  if(device)assert(profiles.includes(device),'Unrecognized profile');
  const commit=pkg.commit();
  const details=hosted||mode==='play'?pkg.verify(commit):pkg.build();
  const output={mode,baseline:process.env.BW_BASE,...details,profiles:[]};
  if(!hosted&&mode!=='play'&&(!device||device==='desktop-chromium')){
    const exec=(tool)=>require('node:child_process').execFileSync(process.execPath,[tool],{stdio:'inherit'});
    exec('../arttools/check_packed_art.js');
    output.rules=await rules(deep);
    if(deep){
      exec('qa/rules/mutations.cjs');
      exec('qa/continuity/controls.cjs');
    }
  }
  if(hosted||mode==='nightly')await pkg.hosted(commit);
  for(const profile of device?[device]:profiles){
    const result=await run(profile,{deep,hosted,match,commit,keep:process.env.BW_CAPTURES==='1'});
    output.profiles.push(result);
  }
  if(hosted||mode==='nightly')assert.equal((await pkg.live()).commit,commit,'Live changed during checks');
  output.elapsedSeconds=(Date.now()-start)/1000;
  console.log('Verified',mode,commit,output.elapsedSeconds+'s');
  if(process.env.GITHUB_ACTIONS==='true' && device && mode!=='play'){
    fs.writeFileSync(path.join(process.env.RUNNER_TEMP,device+'.json'),JSON.stringify(output,null,2));
  }
}
module.exports={main,rules};
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
