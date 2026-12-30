'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const CrashTrials=require('../../src/core/crash_trials');
const source=fs.readFileSync(path.resolve(__dirname,'../../src/core/crash_lab.js'),'utf8');

function device(){
  const data=new Map(), tickets=new Map(), build='b'.repeat(64);
  const store=(map,key)=>({
    getItem(k){assert.equal(k,key);return map.get(k)??null;},
    setItem(k,v){assert.equal(k,key);map.set(k,v);},
    removeItem(k){assert.equal(k,key);map.delete(k);}
  });
  const localStorage=store(data,'brasswake.trials.v1');
  const sessionStorage=store(tickets,'brasswake.trials.next');
  const url=()=>new URL('https://test.invalid/index.html?practice=crash-test');
  const location={href:url().href,replace(u){this.href=u.href;}};
  function boot(){
    let now=0,tick,frames=0;
    const nodes=[], listeners={};
    function element(tag){
      const el={tag,append(){},addEventListener(key,fn){this[key]=fn;},setAttribute(){}};
      nodes.push(el);
      return el;
    }
    const document={body:element('body'),hidden:false,createElement:element,
      querySelector:()=>({content:build}),getElementById:()=>({}),
      addEventListener(key,fn){listeners[key]=fn;}};
    const sandbox={URL,location,document,CrashTrials,crypto:globalThis.crypto,console,performance:{now:()=>now},
      navigator:{standalone:true},devicePixelRatio:3,sessionStorage,window:{localStorage,addEventListener(){}},
      setInterval(fn){tick=fn;},clearInterval(){},PracticeBoot:{active:true,url,storage:{setItem(){}}}};
    const lab=vm.runInNewContext(source+'\nCrashLab',sandbox);
    lab.open(false);
    if(lab.mode)lab.entered({crashRoute:()=>({tick:()=>({distance:now/250})}),pause(){},
      labStats:()=>({terrainBytes:9876543,buildingBuilds:frames*4,canvasAllocBytes:frames*1048576})},
      ()=>({draws:++frames,running:true,width:390,height:797,admittedBytes:frames*3145728,
        readmittedBytes:frames*1048576,evictions:frames*2,private:'never share'}));
    return {mode:lab.mode,click(label){const b=nodes.find(n=>n.textContent?.startsWith(label));assert.ok(b,label);b.click();},
      pass(ms){while(now<ms){now+=20;lab.frame(now);if(now%200===0)tick();}},
      hide(){document.hidden=true;listeners.visibilitychange();},
      draft:()=>new URL(nodes.find(n=>n.tag==='a').href),
      results:()=>JSON.parse(nodes.find(n=>n.tag==='textarea').value)};
  }
  return boot;
}

test('A fresh document consumes each ticket once and two clean baselines stop automatically',()=>{
  const boot=device();
  boot().click('Start automatic');
  const first=boot();
  assert.equal(first.mode,'A');
  first.pass(180000);
  const second=boot();
  assert.equal(second.mode,'A');
  second.pass(180000);
  const idle=boot();
  assert.equal(idle.mode,'');
  assert.equal(idle.results().status,'inconclusive');
  assert.equal(idle.results().results[0].latest.p95Ms,20);
  idle.click('Run comparisons');
  for(const mode of 'BCDEFG'){
    const run=boot();
    assert.equal(run.mode,mode);
    run.pass(180000);
  }
  assert.equal(boot().results().status,'finished');
});
test('A dead document waits for Continue and backgrounding repeats the same comparison',()=>{
  const boot=device();
  boot().click('Start automatic');
  boot().pass(5000);
  assert.equal(boot().mode,'');
  const idle=boot();
  assert.equal(idle.results().status,'interrupted');
  idle.click('Continue');
  const run=boot();
  assert.equal(run.mode,'B');
  run.pass(6000);
  run.hide();
  assert.equal(boot().results().status,'paused');
  boot().click('Continue');
  assert.equal(boot().mode,'B');
});
test('All timed performance scenarios advance from a single real start action',()=>{
  const boot=device();
  boot().click('Run performance');
  for(const mode of 'HIJKLMNO'){
    const run=boot();
    assert.equal(run.mode,mode);
    run.pass(60000);
  }
  assert.equal(boot().results().status,'finished');
});

test('Five room comparisons survive fresh documents, publish only selected numbers and reverse on a new start',()=>{
  const boot=device();
  for(const order of ['PSRTQ','QTRSP']){
    boot().click('Compare interiors');
    for(const mode of order){
      const run=boot();
      assert.equal(run.mode,mode);
      run.pass(120000);
    }
    const idle=boot(),report=idle.results(),url=idle.draft(),body=url.searchParams.get('body');
    assert.equal(report.status,'finished');
    assert.equal(report.results.map(r=>r.mode).join(''),order);
    assert.deepEqual(report.results.map(r=>r.latest.continued),[0,1,1,1,1]);
    assert.ok(url.href.length<1850);
    const rows=body.split('\n').slice(4);
    assert.equal(rows.length,5);
    assert.ok(rows.every(row=>row.endsWith(' 2000 3 1 2 4 1')));
    assert.doesNotMatch(body,/never share|private|https:|\d{13}/);
  }
});

test('Manual Continue after a lost walk does not lose the interruption or mark a manual run as automatic',()=>{
  const boot=device();
  boot().click('Compare interiors');
  boot().pass(5000);
  const idle=boot();
  assert.equal(idle.results().next,'S');
  assert.equal(idle.results().results[0].previous.elapsedMs,2000);
  idle.click('Continue');
  const next=boot();
  next.pass(3000);
  next.hide();
  const paused=boot().results();
  assert.equal(paused.next,'S');
  assert.equal(paused.results[1].latest.continued,0);
});
