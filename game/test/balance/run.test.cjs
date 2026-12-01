'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {mkdtempSync,readFileSync,writeFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const {scenarios}=require('./scenarios.cjs');
const {options,runner,main}=require('./run.cjs');

test('the same monster and error probability are used in all six opening comparisons',()=>{
  const six=[...scenarios('matched')].slice(0,6);
  assert.equal(new Set(six.map(c=>c.discipline+'/'+c.start)).size,6);
  for(const c of six) {
    assert.equal(c.opponent,'b401');assert.equal(c.wrongRate,.5);
    assert.equal(c.skill,40);assert.equal(c.bandages,4);assert.equal(c.heal,'bandage');
  }
});
test('rejects ambiguous replay inputs and trial counts',()=>{
  for(const argv of [['--trials=0'],['--suite=typo'],['--suite=replay'],['--case=character.json']])
    assert.throws(()=>options(argv));
});

test('a custom study compares requested builds on matching seeds and runs a chosen two-hour route',async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'bw-balance-custom-'));
  try {
    const input=path.join(dir,'cases.json');
    writeFileSync(input,JSON.stringify([{kit:'leather'},{kit:'leather'},{study:'hunt',opponent:'b101',service:'town'}]));
    const argv=['--suite=custom','--case='+input,'--trials=3','--out='+dir];
    await main(argv);
    const results=JSON.parse(readFileSync(path.join(dir,'custom.json')));
    assert.equal(results.meta.gradingVersion,1);
    assert.deepEqual(results.rows[0],results.rows[1]);
    assert.equal(results.rows[0].n,3);
    assert.equal(results.comparisons[0].change,0);
    assert.equal(results.hunts[0].n,3);
    assert.equal(results.hunts[0].seconds,7200);
    writeFileSync(input,JSON.stringify({wrongRte:.25}));
    await assert.rejects(main(argv),/Unknown case field wrongRte/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
test('custom timing changes elapsed time while preserving live action outcomes',()=>{
  const c=[...scenarios('matched')][0];
  const simulate=seconds=>runner(options(['--trials=8','--query-seconds='+seconds])).simulate(c).row;
  const a=simulate(10), b=simulate(40);
  assert.deepEqual(a.actions,b.actions);assert.deepEqual(a.damageTaken,b.damageTaken);
  assert.equal(a.elapsedSeconds.p50,b.medianElapsedAt10s);
  assert.equal(b.elapsedSeconds.p50,a.medianElapsedAt40s);
  assert.ok(a.commits>0&&a.wrong>0&&a.wrong<a.commits);
});
test('healing budget accounts for every paired seed and all five permitted allowances',()=>{
  const s=runner(options(['--trials=6'])).healing();
  for(const r of s){
    assert.equal(r.counts.reduce((a,b)=>a+b,0)+r.never,r.n);
    assert.equal(r.counts[0],r.winsByBudget[0]);assert.equal(r.trials,5*r.n);
  }
});
test('replay via the command entry point records source, resource changes and events',async()=>{
  const dir=mkdtempSync(path.join(tmpdir(),'bw-balance-replay-'));
  try {
    const input=path.join(dir,'case.json');
    writeFileSync(input,JSON.stringify({opponent:'b401',discipline:'archery',wrongRate:1}));
    await main(['--case='+input,'--suite=replay','--out='+dir,'--query-seconds=15']);
    const {meta,row,sample}=JSON.parse(readFileSync(path.join(dir,'replay.json')));
    assert.match(meta.runtimeTree,/^[a-f0-9]{40}$/);assert.equal(row.n,1);
    assert.ok(sample.events.length);assert.equal(sample.queries*15,sample.sqlSeconds);
    assert.equal(sample.wrong,sample.commits);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
