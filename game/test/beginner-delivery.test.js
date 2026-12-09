'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {test}=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8');
const rules=source.slice(source.indexOf('  function errandFor('),source.indexOf('  const errandFish='));
const giver={id:'h1-6',hid:'h1-6',kind:'home',r:1,role:'hermit',name:'Ysolde the Hermit',x:1034,y:2104};
const target={id:'h1-2',hid:'h1-2',kind:'home',r:1,role:'farmer',name:'Petra the Farmer',x:1052,y:2154};
const homes=[
  {id:'h1-0',hid:'h1-0',kind:'home',r:1,role:'fisher',name:'Mabb the Fisher'},
  {id:'h1-1',hid:'h1-1',kind:'home',r:1,role:'keeper',name:'Oswin the Beekeeper'},
  target,
  {id:'h1-3',hid:'h1-3',kind:'home',r:1,role:'hunter',name:'Garrick the Hunter'},
  {id:'h1-4',hid:'h1-4',kind:'home',r:1,role:'woodcutter',name:'Linnet the Woodcutter'},
  {id:'h1-5',hid:'h1-5',kind:'home',r:1,role:'shepherd',name:'Dunstan the Shepherd'},
  giver,
];
const roster=[...homes,...['p1-0','p1-1','p1-2','p1-3','p1-4','p1-5','p1-6','p1-7','p1-tower','p1-shrine','p1-ruin']
  .map((id,n)=>({id,kind:'poi',r:1,name:'Place '+n}))];
const quiet='2026-12-10',next='2026-12-11',busy='2026-12-8';
const dateHash=s=>{let h=7;for(const char of s)h=(Math.imul(h,31)+char.charCodeAt(0))>>>0;return h;};
const rng=seed=>{let x=seed>>>0||1;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};};

function fixture(){
  const state={date:quiet,tour:false,reach:true,save:true,wait:()=>Promise.resolve(),paid:[]};
  const actor={uid:'test-player',path:'crafter',tut:3,gd:99,prologue:{phase:'done'},
    gold:30,sk:{fishing:0},er:{a:{},d:{},n:0}};
  const world={world:1};
  const scene={sites:()=>roster,ents:()=>homes,refresh:()=>{}};
  const perform=change=>state.save&&change();
  const context=vm.createContext({hsh:dateHash,rngOf:rng,S:actor,A:world,Scene:scene,HOST:{tpls:()=>['creature']},
    gOn:()=>state.tour,rv:id=>actor.sk[id]||0,dayKey:()=>state.date,
    ERR:{hunt:['hunt'],bring:['bring'],deliver:['deliver'],find:['find']},MONSTERS:{creature:['a sheep']},
    MATS:{1:'timber'},LOST:['a ring'],SETTLE:Object.fromEntries(homes.map(home=>[home.role,{sells:[]}])) ,
    compass:()=> 'south-east',theName:name=>name.toLowerCase(),PersonalBoats:{boats:(owner,id)=>
      owner.boats?.fleet.filter(boat=>boat.owner===owner.uid&&boat.world===id)||[]},
    farmReach:contact=>state.reach&&contact===target,farmCommit:perform,supportsTimedFishing:()=>true,
    castTransaction:async change=>{const owner=context.S,current=world.world;await state.wait();
      return context.S===owner&&world.world===current&&perform(change);},
    toast:message=>state.paid.push(message),dlg:()=>{},bye:null});
  const methods=vm.runInContext(rules+'\n({homeErrandOffer,payBeginnerDelivery,currentErrands})',context,{filename:'game.js'});
  const offer=(e=giver)=>methods.homeErrandOffer(e,state.date);
  const accept=()=>{const job=offer();assert.equal(job.beginnerDeliveryDay,state.date);actor.er.a[giver.id]=job;return job;};
  return {state,actor,world,methods,offer,accept};
}

test('the ordinary schedule takes precedence, and only a tutorial graduate under Fishing 20 without an owned hull gets the quiet route',()=>{
  const f=fixture();
  const job=f.offer();
  assert.equal(job.type,'deliver');
  assert.equal(job.to,target.id);
  assert.equal(job.gold,10);
  assert.equal(job.bonus,'');
  assert.equal(f.offer(target).beginnerDeliveryDay,undefined);
  f.state.date=busy;
  assert.notEqual(f.offer().to,target.id);
  assert.equal(f.offer().beginnerDeliveryDay,undefined);
  f.state.date=quiet;
  f.actor.sk.fishing=20;
  assert.equal(f.offer().beginnerDeliveryDay,undefined);
  f.actor.sk.fishing=0;
  f.state.tour=true;
  assert.equal(f.offer().beginnerDeliveryDay,undefined);
  f.state.tour=false;
  f.actor.prologue={phase:'rescue'};
  assert.equal(f.offer().beginnerDeliveryDay,undefined);
  f.actor.prologue=null;
  assert.equal(f.offer().beginnerDeliveryDay,quiet,'older completed callers remain eligible');
  f.actor.boats={serial:5,fleet:[{id:1,owner:f.actor.uid,world:1,charterId:'temporary'}]};
  assert.equal(f.offer().beginnerDeliveryDay,quiet,'a borrowed hull does not disqualify the beginner');
  f.actor.boats.fleet.push({id:2,owner:f.actor.uid,world:2});
  assert.equal(f.offer().beginnerDeliveryDay,quiet,'another world is separate');
  f.actor.boats.fleet.push({id:3,owner:f.actor.uid,world:1});
  assert.equal(f.offer().beginnerDeliveryDay,undefined);
});

test('only Petra pays; concurrent attempts and a JSON round trip preserve the single shared Ysolde claim',async()=>{
  const f=fixture(), job=f.accept();
  assert.equal(f.offer(),null);
  await f.methods.payBeginnerDelivery(job,giver);
  assert.equal(f.actor.gold,30);
  await Promise.all([f.methods.payBeginnerDelivery(job,target),f.methods.payBeginnerDelivery(job,target)]);
  assert.equal(f.actor.gold,40);
  assert.equal(f.actor.er.n,1);
  assert.equal(f.actor.er.d[giver.id],quiet);
  assert.equal(f.actor.er.a[giver.id],undefined);
  assert.equal(f.state.paid.filter(text=>text==='+10 gold').length,1);
  f.actor.er=JSON.parse(JSON.stringify(f.actor.er));
  assert.equal(f.offer(),null);
  await f.methods.payBeginnerDelivery(job,target);
  assert.equal(f.actor.gold,40);
  f.state.date=next;
  const nextJob=f.accept();
  await f.methods.payBeginnerDelivery(nextJob,target);
  assert.equal(f.actor.gold,50);
  f.state.date=quiet;
  assert.equal(f.offer(),null,'a timezone rollback cannot reopen an earlier novice claim');
});

test('a midnight crossing, a rank change, lost access and save failure cannot pay the old parcel',async()=>{
  const f=fixture(), job=f.accept();
  const locked=f.methods.payBeginnerDelivery(job,target);
  f.state.date=next;
  await locked;
  assert.equal(f.actor.gold,30);
  assert.equal(f.methods.currentErrands(next).length,0);
  assert.equal(f.offer().beginnerDeliveryDay,next);
  f.state.date=quiet;
  f.state.reach=false;
  await f.methods.payBeginnerDelivery(job,target);
  f.state.reach=true;
  f.actor.sk.fishing=20;
  await f.methods.payBeginnerDelivery(job,target);
  f.actor.sk.fishing=0;
  f.state.save=false;
  await f.methods.payBeginnerDelivery(job,target);
  assert.equal(f.actor.gold,30);
  assert.equal(f.actor.er.d[giver.id],undefined);
  f.state.save=true;
  await f.methods.payBeginnerDelivery(job,target);
  assert.equal(f.actor.gold,40);
});
