'use strict';
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const path=require('node:path');
const {lease}=require('./storage.cjs');
const {site,serve}=require('./site.cjs');

const profiles=['phone-chromium','phone-webkit','desktop-chromium'];
const cases=()=>[...require('./journey/index.cjs'),...require('./continuity/index.cjs'),...require('./rules/field.cjs')];

function select(list,profile,{deep=false,hosted=false,match}={}){
  assert(profiles.includes(profile),'Unknown device');
  const seen=new Set();
  for(const item of list){
    assert(item.name && typeof item.run==='function' && !seen.has(item.name),'Missing or duplicate case '+item.name);
    seen.add(item.name);
    if(item.profiles)assert(item.profiles.length && item.profiles.every(p=>profiles.includes(p)));
    assert(!(item.hosted && (item.localOnly||item.deep)),'Conflicting scope '+item.name);
  }
  const chosen=list.filter(c=>(!c.profiles||c.profiles.includes(profile)) && (!c.deep||deep)
    && (!hosted||c.hosted) && (!match||c.name.includes(match)));
  assert(chosen.length,'No cases selected');
  return chosen;
}
// Chromium can open a long profile path on Windows but fail to create the
// nested service worker cache. Use an existing short name for the same
// leased scratch directory. Never move the profile outside its lease.
function profileRoot(scratch,alias){
  if(alias===undefined&&process.platform==='win32'){
    const shell=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
    const result=require('node:child_process').spawnSync(shell,[
      '-NoProfile','-NonInteractive','-Command',
      '[Console]::OutputEncoding=[Text.Encoding]::UTF8; (New-Object -ComObject Scripting.FileSystemObject).GetFolder($env:BW_PROFILE_DIR).ShortPath'
    ],{windowsHide:true,encoding:'utf8',env:{...process.env,BW_PROFILE_DIR:scratch}});
    if(result.status===0)alias=result.stdout.trim();
  }
  if(!alias||alias===scratch)return scratch;
  const canonical=require('node:fs').realpathSync.native;
  assert(path.isAbsolute(alias)&&canonical(alias)===canonical(scratch),'Browser profile must stay in scratch');
  return alias;
}
async function execute(browser,job,opts,storage,index){
  const {profile,url}=opts;
  const phone=profile.startsWith('phone');
  const settings={viewport:phone?{width:390,height:720}:{width:1280,height:800},
    isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?(job.phoneDpr??1):1,acceptDownloads:true};
  const errors=[], expected=[];
  const version=opts.hosted?JSON.parse(require('node:fs').readFileSync(path.join(__dirname,'../dist/offline-manifest.json'))).version:null;
  let observed=0;
  const log=msg=>console.log('  '+job.name+' — '+msg);
  const record=msg=>{if(errors.length<10)errors.push(msg);};
  let page,context;
  const profileDir=job.persistent?path.join(profileRoot(storage.scratch),'restart-'+index):null;
  const start=async(offline=false)=>{
  context=job.persistent?await require('playwright').chromium.launchPersistentContext(
    profileDir,{...settings,offline,headless:true}):await browser.newContext(settings);
  if(opts.hosted)context.on('page',tab=>tab.on('domcontentloaded',async()=>{
    if(tab.url()==='about:blank')return;
    try{
      const address=new URL(tab.url());
      assert.equal(address.origin+address.pathname,url,'Unexpected player destination');
      assert.equal(await tab.locator('meta[name=brasswake-release]').getAttribute('content',{timeout:3000}),version,
        'Ordinary player navigation served an unexpected release');
      observed++;
    }catch(e){record(e.message);}
  }));
  context.on('page',tab=>tab.on('pageerror',e=>record('Script '+e.message)).on('crash',()=>record('Page crashed')));
  context.on('response',res=>{
    if(res.status()>=400 && !expected.some(fn=>fn(res.url(),String(res.status()))))record(res.status()+' '+res.url());
  });
  context.on('requestfailed',req=>{
    const reason=req.failure()?.errorText||'unknown';
    if(expected.some(fn=>fn(req.url(),reason)))return;
    if(/abort|cancel|interrupted/i.test(reason) && ['media','image','font'].includes(req.resourceType())){
      log('Cancelled '+req.resourceType()+' '+req.url().slice(-96));return;
    }
    record(reason+' '+req.url());
  });
  page=await context.newPage();
  return {page,context};
  };
  const restart=async({offline=false}={})=>{
    assert(job.persistent && profile==='desktop-chromium');
    await context.close();
    return start(offline);
  };
  await start();
  let timer,watch;
  const shots=new Map();
  const capture=async label=>{
    assert(shots.size<12,'Too many captures');
    const image=await page.screenshot({timeout:8000,scale:job.phoneDpr?'css':'device'});
    shots.set(String(label).replace(/[^\w-]/g,'-').slice(0,54),image);
  };
  try{
    await Promise.race([
      job.run({...opts,page,context,restart,capture,log,allowFailure:fn=>expected.push(fn)}),
      new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error('Exceeded '+(job.timeout||90000)+' ms')),job.timeout||90000);
        watch=setInterval(()=>{try{storage.guard();}catch(e){if(e.code!=='ENOENT')reject(e);}},10000);
      })
    ]);
    if(opts.hosted){
      assert(observed>0,'Missing player navigation');
      assert.equal(await page.locator('meta[name=brasswake-release]').getAttribute('content',{timeout:3000}),version);
    }
    assert(!errors.length,errors.join('\n'));
    if(opts.keep)for(const [name,image] of shots)storage.save('view-'+index+'-'+name+'.png',image);
  }catch(e){
    if(!page.isClosed())await capture('failure').catch(()=>{});
    const failure=shots.get('failure')||[...shots.values()].at(-1);
    if(failure)try{storage.save('failure-'+index+'.png',failure);}catch(err){console.warn(err.message);}
    if(errors.length)console.error(errors);
    throw e;
  }finally{
    clearTimeout(timer);clearInterval(watch);
    await context.close();
  }
}

async function run(profile,options={}){
  const {deep=false,hosted=false,keep=false,match}=options;
  const jobs=select(options.cases||cases(),profile,options);
  const result={profile,deep,hosted,commit:options.commit,planned:jobs.map(j=>j.name),cases:[],passed:false};
  console.log('Starting',profile,result.planned);
  const storage=lease();
  const saved={};
  let server,browser;
  try{
    for(const key of ['TEMP','TMP','TMPDIR']){saved[key]=process.env[key];process.env[key]=storage.scratch;}
    if(!hosted)server=await serve();
    const url=hosted?site:server.url;
    const engine=require('playwright')[profile.endsWith('webkit')?'webkit':'chromium'];
    browser=await engine.launch({headless:true,downloadsPath:storage.scratch});
    result.engine=browser.version();
    console.log('Engine',result.engine);
    for(const [index,job] of jobs.entries()){
      storage.guard();
      const start=performance.now();
      const entry={name:job.name};
      result.cases.push(entry);
      console.log('START',job.name);
      try {
        await execute(browser,job,{url,profile,deep,hosted,keep},storage,index);
        entry.ok=true;
      }catch(e){
        entry.ok=false;
        entry.failure=String(e.stack||e).slice(0,4000);
        console.error('FAIL',job.name,entry.failure);
        if(process.env.GITHUB_ACTIONS)console.error('::error::Failed '+profile+' '+job.name);
      }
      entry.ms=Math.round(performance.now()-start);
      console.log(entry.ok?'PASS':'FAILED',entry.name,entry.ms+'ms');
    }
    assert.deepEqual(result.cases.filter(c=>c.ok).map(c=>c.name),result.planned,'Missing or failing player journeys');
    result.passed=true;
    return result;
  }finally{
    try{await browser?.close();}finally{
      server?.close();
      for(const [key,value] of Object.entries(saved))if(value===undefined)delete process.env[key];else process.env[key]=value;
      console.log('Bounded results',storage.dir,storage.finish(result,keep||!result.passed));
    }
  }
}
module.exports={profiles,run,select,cases,profileRoot};
