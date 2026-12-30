'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), vm=require('node:vm');
const read=name=>fs.readFileSync(require.resolve('../../src/'+name),'utf8');
const Adventurers=require('../../src/adventurers'), CriminalLaw=require('../../src/criminal_law');
const Pickpockets=require('../../src/pickpockets');
const player={id:'p:local',role:'player',level:10,life:0};
const zero=()=>0;
const gear={id:'ring',name:'Ring',slot:'ring',stats:{},rarity:'rare'};

test('one small stack or one eligible spare moves to a thief and remains recoverable after save and death',()=>{
  const roster=Adventurers.normalize(null,1), thief=roster.people[128];
  const bag={gold:60,tonics:3,bandages:5,mats:{2:4,sigil:1},inv:[gear],eq:{ring:gear.id}};
  const take=pick=>Pickpockets.transfer(bag,true,thief,pick);
  assert.equal(take({key:'item',itemId:'ring',count:1}),false);
  delete bag.eq.ring;
  for(const flag of ['ins','bless','unique','quest','charter','reserved','advancement','bound','fieldTool','starterOwner','consignment']){
    bag.inv=[{...gear,[flag]:true}];
    assert.equal(take({key:'item',itemId:'ring',count:1}),false);
  }
  bag.inv=[gear];
  assert.equal(take({key:'sigil',count:1}),false);
  assert.equal(take({key:'tonics',count:4}),false);
  assert.equal(take({key:'tonics',count:1}),true);
  assert.equal(take({key:'2',count:2}),true);
  assert.equal(take({key:'item',itemId:'ring',count:1}),true);
  assert.equal(take({key:'item',itemId:'ring',count:1}),false);
  assert.equal(bag.tonics,2);
  assert.equal(bag.mats[2],2);
  const victim=roster.people[7];
  assert.ok(Pickpockets.transfer(thief,false,victim,{key:'2',count:1}));
  assert.equal(thief.bag.find(i=>i.key==='2').n,1);
  thief.at=[12,15];
  Adventurers.die(thief,true);
  const copy=Adventurers.normalize(JSON.parse(JSON.stringify(roster)),1).people[128];
  const loot=Adventurers.remains(copy);
  assert.deepEqual(loot.items,[gear]);
  assert.equal(loot.items[0].stolen,true);
  assert.equal(loot.tonics,1);
  assert.equal(loot.mats[2],1);
  Adventurers.updateRemains(copy,{...loot,tonics:0});
  assert.equal(Adventurers.remains(copy).tonics,undefined);
});

test('shared protection survives save and prevents a second thief even across midnight',()=>{
  const roster=Adventurers.normalize(null,1), law=CriminalLaw.fresh();
  assert.ok(Pickpockets.start(roster.people[128],0,0,law,player,zero));
  const restored=CriminalLaw.normalize(law);
  assert.equal(Pickpockets.canTry(roster.people[136],1,0,restored,player),false);
  restored.clock=1201;
  const copy=Adventurers.normalize(roster,1).people[128];
  assert.equal(Pickpockets.canTry(copy,0,1201,restored,player),false);
  assert.ok(Pickpockets.canTry(copy,1,1201,restored,player));
  for(let day=1;day<=40;day++){
    let count=0;
    for(let i=0;i<10;i++)if(Pickpockets.start(copy,day,(day*10+i)*1800,restored,{...player,id:'n:'+day+'-'+i,role:'adventurer'},zero))count++;
    assert.equal(count,2+(day+copy.id)%4);
  }
});

function encounter(){
  const P={x:10,y:10,fx:10,fy:10,dir:'f'}, e={x:10,y:9,fx:10,fy:9,dir:'f'};
  const world={ents:[e],townWatch:new Map()}, events=[];
  const a=Adventurers.fresh(128,1), look=Adventurers.describe(a);
  const ref={id:'n:128',life:0,role:'thief',level:look.level};
  const law=CriminalLaw.fresh(), S={gold:50}, view={scene:0,roster:{clock:0},actors:new Map([[128,e]])};
  Object.assign(e,{adventurer:a,travelerProfile:look});
  const rt={look,route:[{intent:'theft'}]};
  a.leg=0;
  const source=read('game'), context={P,world,map:world,S,Adventurers,CriminalLaw,Pickpockets,
    ProfessionInventory:{reconcile(){}},inventoryContext(){},
    Math:Object.assign(Object.create(Math),{random:zero}),clearSight:()=>true,faceActor(){},FACING_D8:{},DIRV:{f:[0,1],b:[0,-1]},
    ACTOR_STEPS:[],ActorRig:{speed:()=>2},combatMove(e){e.tx=null;},A:{adventurers:view.roster},townTime:()=>({absoluteDay:0}),
    humanLaw:()=>law,criminalTransaction:(actors,action)=>action(),rnd:()=>.1,worth:()=>1,ItemMass:{measureMg:()=>1000},
    toast(){},renderHud(){},alertTownWatch(){},host:{humanRef:o=>o?ref:player,humanLaw:()=>law,
      townTime:()=>({absoluteDay:0}),humanFacts:()=>({scene:'surface'})}};
  const code=read('scene_adventurers')+source.slice(source.indexOf('  function npcHumanTheft('),source.indexOf('  function beginHumanDemand('));
  const api=vm.runInNewContext(code+'\n({travelerHumanStep,npcHumanTheft})',context);
  context.host.humanIntent=(actor,target,action,detail)=>{
    events.push([action,view.roster.clock]);
    return api.npcHumanTheft(actor,target,ref,player,{scene:'surface'},action,detail);
  };
  const step=n=>{for(let i=0;i<n;i++){view.roster.clock+=.25;api.travelerHumanStep(view,a,rt,e,.25);}};
  return {P,world,e,step,events,S,law};
}

test('no drive-by theft, separate stationary snoop and lift, turning or walking away or a guard interrupts',()=>{
  const good=encounter();
  good.e.tx=10;
  good.step(1);
  assert.equal(good.S.gold,50);
  good.step(31);
  assert.deepEqual(good.events.map(x=>x[0]),['snoop']);
  assert.equal(good.S.gold,50);
  good.step(5);
  assert.equal(good.events[1][0],'theft');
  assert.ok(good.events[1][1]-good.events[0][1]>=2);
  assert.equal(good.S.gold,41);
  for(const interrupt of [c=>c.P.dir='b',c=>c.P.x++,c=>c.world.townWatch.set(1,{fx:11,fy:11})]){
    const c=encounter();
    c.step(31);
    interrupt(c);
    c.step(12);
    assert.equal(c.S.gold,50);
    assert.equal(c.events.length,1);
  }
});

test('watch scans NPCs with line of sight and only two guards respond to a life',()=>{
  for(const kind of ['murderer','wanted','thief','unseen','stale']){
    const law=CriminalLaw.fresh(), P={fx:0,fy:0};
    const suspect={id:'n:160',life:0,role:['thief','wanted'].includes(kind)?'thief':'murderer',level:12};
    if(kind==='wanted')CriminalLaw.propertyCrime(law,suspect,10);
    suspect.standing=CriminalLaw.status(law,suspect);
    const e={fx:2,fy:1,adventurer:{id:160}};
    const guards=[1,2,3].map(i=>({fx:1,fy:1,watchKit:{weapon:{stats:{dmg:80}}},watchPost:[1,1],ref:{id:'w:'+i,life:0,role:'townwatch',level:70}}));
    if(kind==='stale')for(const g of guards)g.watchEngaged={victim:{...suspect,life:1},until:10};
    const world={townWatch:new Map(guards.map((g,i)=>[i,g]))};
    let strikes=0;
    const host={humanRef:t=>t===e?suspect:t?.ref||player,humanLaw:()=>law,humanFacts:()=>({scene:'surface',watch:true}),
      humanIntent(g,t,action,{damage}){assert.equal(t,e);assert.ok(damage>=64&&damage<=80);strikes++;return true;}};
    const code=read('scene_combat');
    vm.runInNewContext(code.slice(code.indexOf('  function stepWatchCombat'),code.indexOf('  function combatStep('))+'\nstepWatchCombat(.1)',
      {map:world,world,P,host,adventurerView:{actors:new Map([[160,e]])},CriminalLaw,clearSight:()=>kind!=='unseen',FX:{swing(){}}});
    assert.ok(guards.every(g=>!g.chase),'An NPC pursuit must never lock player actions.');
    assert.equal(strikes,['wanted','murderer'].includes(kind)?2:0,kind);
  }
});
