'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../../src/poker');

// Six seats, fresh 100 BB stacks and a rotating button. Count each opponent once
// per hand, regardless of how often the betting comes back to them. A big blind
// check is neither voluntary entry nor a limp.
function sample(pool,count) {
  let seed=1029323;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const stats={};
  let limped=0, multi=0;
  P.withRandom(random,()=>{
    for(let j=0;j<count;j++){
      const seats=pool.length===5 ? pool : Array.from({length:5},()=>pool[Math.floor(random()*pool.length)]);
      const bots=[P.SOLID,...seats].map(p=>P.mkBot(p,6));
      const h=P.deal(2,Array(6).fill(200),j%6);
      bots.forEach((b,i)=>P.botStart(b,h,i));
      const entered=new Set(), raised=new Set();
      while(!h.over&&!h.street){
        const i=h.to, move=P.decide(bots[i],h);
        if(move.type==='raise')raised.add(i);
        if(move.type==='call'||move.type==='raise')entered.add(i);
        P.act(h,move.type,move.amt);
      }
      if(!raised.size && h.limps)limped++;
      if(h.street && h.out.filter(out=>!out).length>=3)multi++;
      seats.forEach((p,i)=>{
        const key=pool.length===5 ? p.name : p.habit||'good';
        const row=stats[key]??={hands:0,vpip:0,pfr:0};
        row.hands++;
        if(entered.has(i+1))row.vpip++;
        if(raised.has(i+1))row.pfr++;
      });
    }
  });
  return {stats,limped:limped/count,multi:multi/count};
}
function checkRanges(stats,bands) {
  for(const [name,[min,max,low,high]] of Object.entries(bands)){
    const row=stats[name];
    assert.ok(row,name);
    const vpip=100*row.vpip/row.hands, pfr=100*row.pfr/row.hands;
    assert.ok(vpip>=min && vpip<=max && pfr>=low && pfr<=high,name+' VPIP/PFR '+vpip+'/'+pfr);
  }
}
test('Fixed 1/2 regulars often limp through to a multiway flop, with Dob the occasional aggressor',()=>{
  const {stats,limped,multi}=sample(P.regulars(1),5000);
  assert.ok(limped>.32 && multi>.60,JSON.stringify({limped,multi}));
  checkRanges(stats,{
    Marl:[25,35,5,10], Wren:[40,55,4,9], Dob:[45,65,20,35],
    Jessa:[55,75,2,7], Hask:[55,75,2,7]
  });
});
test('1/2 visitors favor loose passive play, with rare strong players and maniacs',()=>{
  const pool=Array.from({length:8000},(_,i)=>P.person('example-'+i,'Guest',2));
  const mix={tight:8,cautious:15,loose:30,station:25,any:8,lively:8,maniac:3,good:3};
  for(const [name,share] of Object.entries(mix)){
    const pct=100*pool.filter(p=>(p.habit||'good')===name).length/pool.length;
    assert.ok(Math.abs(pct-share)<1.5,name+' '+pct);
  }
  const {stats}=sample(pool,20000);
  checkRanges(stats,{
    tight:[12,20,3,6], cautious:[25,35,5,10], loose:[40,55,4,9], station:[55,75,2,7],
    any:[80,100,2,8], lively:[45,65,20,35], maniac:[70,100,40,70], good:[20,30,15,24]
  });
});
function choose(p,h,hole,roll=.5){
  const bot=P.mkBot(p,h.n);
  P.botStart(bot,h,h.to);
  h.hole[h.to]=hole;
  return P.withRandom(()=>roll,()=>P.decide(bot,h)).type;
}
const six=()=>P.deal(2,Array(6).fill(200),0);
test('Any two cards can enter an unraised pot, but price still matters',()=>{
  const p=P.person('gallery-3','Guest',2), h=six();
  for(let i=0;i<P.CA.length;i++)assert.notEqual(choose(p,h,[P.CA[i],P.CB[i]]),'fold');
  P.act(h,'raise',200);
  assert.equal(choose(p,h,[20,1]),'fold');
  assert.equal(choose(p,h,[48,49],.99),'call');
});
test('A favorite hand, connected suits, position and earlier limpers each affect entry',()=>{
  const p={...P.regulars(1)[1],spread:0,likes:'pairs',favorite:-1};
  const h=six();
  assert.equal(choose(p,h,[20,1]),'fold'); // 72 offsuit
  assert.equal(choose({...p,favorite:P.cls(20,1)},h,[22,3]),'call');
  assert.equal(choose(p,h,[12,8]),'call'); // 54 suited
  assert.equal(choose(p,h,[12,9]),'fold');
  const middle=[28,25]; // 98 offsuit
  assert.equal(choose(p,h,middle),'fold');
  const limped=six();
  P.act(limped,'call');
  assert.equal(choose(p,limped,middle),'call');
  P.act(h,'fold');
  P.act(h,'fold');
  assert.equal(choose(p,h,middle),'call');
});
test('A calling station can slow play a monster while Dob bets or raises',()=>{
  const [,,dob,jessa]=P.regulars(1), h=six();
  h.full=[32,36,40,1,7];
  while(!h.street)P.act(h,'call');
  const nuts=[44,48];
  assert.equal(choose(jessa,h,nuts,.2),'check');
  assert.equal(choose(dob,h,nuts,.2),'raise');
  P.act(h,'raise',6);
  assert.equal(choose(jessa,h,nuts,.1),'call');
  assert.equal(choose(dob,h,nuts,.1),'raise');
});
