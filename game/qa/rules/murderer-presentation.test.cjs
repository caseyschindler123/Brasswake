'use strict';
const {sourcePath} = require('../source.cjs');

const assert = require('node:assert/strict');
const test = require('node:test');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');
const Adventurers=require('../../src/adventurers');
const CharacterIdentity=require('../../src/character_identity');
const LiveCombat=require(sourcePath('live_combat'));
const Bounty = require(sourcePath('menu_bounty'));
const Registry = require(sourcePath('menu_registry'));
const Dialogue = require(sourcePath('menu_dialogue'));
const NpcAppearance = require('../../src/npc_appearance');

function menu(model) {
  const calls = [];
  const provider = Bounty.create({
    read: () => model,
    route: destination => {calls.push(destination);return {status:'ok'};},
    apply: action => {calls.push(action);return {status:'ok'};}
  });
  return {provider,calls};
}

test('bounty menu registers the board, dossier, inspection and shakedown', () => {
  const {provider} = menu({});
  const registry = Registry.create();
  for (const page of provider.pages) registry.register(page);
  registry.validate();
  assert.deepEqual(registry.list().map(page => page.id),
    ['bounty.board','bounty.dossier','bounty.inspect','bounty.shakedown']);
  assert.match(registry.get('bounty.shakedown').exitPolicy.guard().reason,/answer the bandit/);
});

test('bounty filters can expose an active thief without opening a filtered-out warrant', () => {
  const {provider,calls} = menu({rows:[
    {id:204,name:'The murderer',category:'murderers'},
    {id:128,name:'The thief',category:'thieves',active:true}
  ]});
  const entry = {pageId:'bounty.board',section:'active'};
  assert.deepEqual(provider.view(entry).rows.map(row => row.label),['The thief']);
  assert.equal(provider.dispatch('bounty.review','204',entry).status,'rejected');
  assert.equal(provider.dispatch('bounty.review','128',entry).status,'ok');
  assert.deepEqual(calls,[{type:'push',pageId:'bounty.dossier',params:{warrantId:'128'}}]);
});

test('partial payment uses the quoted revision and cannot reuse a stale control', () => {
  const offer = {id:'bounty.offer',target:'darius',revision:2,label:'Offer 50 gold (50% chance)'};
  const {provider,calls} = menu({actions:[offer],gold:50});
  const entry = {pageId:'bounty.shakedown'};
  const control = provider.view(entry).dock.actions[0];
  assert.equal(control.label,offer.label);
  offer.revision = 3;
  assert.equal(provider.dispatch(control.id,control.targetId,entry).status,'rejected');
  assert.equal(calls.length,0);
  assert.equal(provider.dispatch(control.id,provider.view(entry).dock.actions[0].targetId,entry).status,'ok');
  assert.equal(calls[0].revision,3);
});

test('a migrated adventurer retains their appearance after respawning', () => {
  const actor = {kind:'adventurer',name:'Bess Reed',r:1,adventurer:{id:2,life:4,region:1}};
  const before = NpcAppearance.describe(actor);
  actor.adventurer = {...actor.adventurer,life:5,identityLife:4};
  assert.deepEqual(NpcAppearance.describe(actor),before);
  assert.ok(NpcAppearance.describe({kind:'townwatch',name:'Watch guard',r:1}));
});

const src=name=>readFileSync(resolve(__dirname,'../../src',name+'.js'),'utf8');

test('a framed introduction uses the standard portrait sheet, passage and skip control',()=>{
  const page=Dialogue.create({bind:(_owner,pages)=>pages}).find(page=>page.id==='town.rivals');
  const live={speaker:{name:'The Red Widow',portrait:'speaker-scene'},
    passages:['First line','Second line'],passage:0,turnId:'place-1:0',paced:true,
    surface:'conversation',earlyReply:{id:'place-1:skip',label:'Skip',accessibleLabel:'Skip introduction'}};
  const view=page.project(live,{});
  assert.equal(view.layout,'sheet');
  assert.equal(view.surface,'conversation');
  assert.equal(view.portrait,'speaker-scene');
  assert.equal(view.summary,'First line');
  assert.deepEqual(view.dock.actions.map(action=>[action.id,action.targetId]),
    [['reply','place-1:skip'],['continue','place-1:0']]);
  assert.equal(view.dock.actions[0].label,'Skip');
  assert.equal(view.dock.actions[0].accessibleLabel,'Skip introduction');
  assert.equal(page.project({...live,surface:undefined,earlyReply:undefined},{}).surface,undefined);
});

test('all 48 murderer appearances use one identity across worlds, regions and lives',()=>{
  assert.equal(Adventurers.murdererNames.length,48);
  assert.equal(new Set(Adventurers.murdererNames.map(name=>name.toLowerCase().replaceAll(' ','-'))).size,48);
  for(const [index,name] of Adventurers.murdererNames.entries()){
    const id=index+160, profile=Adventurers.murdererProfile(id);
    assert.equal(profile.name,name);
    const look=(region,life,identityLife,seed)=>{
      const actor={kind:'adventurer',r:region,name,outfit:profile.outfit,carried:profile.gear,
        adventurer:{id,region,life,identityLife,seed}};
      return CharacterIdentity.resolve(NpcAppearance.describe(actor),actor);
    };
    const original=look(profile.region,0,undefined,1);
    assert.equal(original.gear.cloak,'death-robe',name);
    assert.equal(look(1,18,4,12).key,original.key,name);
    assert.equal(look(7,30,undefined,39).key,original.key,name);
    if(name==='The Red Widow'){
      assert.deepEqual([profile.level,profile.circle,profile.archetype,profile.gear],[70,8,'honorable','crystalStaff']);
      assert.deepEqual([original.sex,original.shade,original.cut,original.suit,original.cloak],
        ['w','dark','gathered','robe','mark']);
    }
  }
  assert.equal(Adventurers.murdererProfile(159),null);
  assert.equal(Adventurers.murdererProfile(208),null);
});

function visitFixture(boxedIn=false){
  const map={r:1,f:0,dungeonFloor:true,w:24,h:24,ents:[],occ:new Map(),solid:new Uint8Array(24*24)};
  const P={x:10,y:10,fx:10,fy:10};
  if(boxedIn){
    map.solid.fill(1);
    map.solid[P.y*map.w+P.x]=0;
  }
  const npcLabels=new Map();
  const steps=[];
  const context={map,P,npcLabels,Adventurers,NpcAppearance,LiveCombat,
    viewSettled:()=>true,clearSight:()=>true,creatureEdgeClear:()=>true,faceActor:()=>{},
    blocked:(x,y)=>x<1||y<1||x>=map.w-1||y>=map.h-1||!!map.solid[y*map.w+x],
    heroOverlaps:(x,y)=>x===P.x&&y===P.y,ActorRig:{speed:()=>3},
    addEnt(floor,actor){floor.ents.push(actor);return Object.assign(actor,{fx:actor.x,fy:actor.y});},
    combatMove(actor,[x,y]){steps.push([x,y]);Object.assign(actor,{x,y,fx:x,fy:y});}
  };
  const scene=runInNewContext(src('scene_adventurers')+'\n'+src('scene_red_widow')+
    '\n({showWidowVisit,stepWidowVisit,widowVisitCurrent,dismissWidowVisit})',context);
  return {scene,map,context,steps,npcLabels};
}

test('the visitor follows real path steps, waits for a painted frame and departs',()=>{
  const {scene,map,steps,npcLabels}=visitFixture();
  assert.equal(scene.showWidowVisit(),null);
  assert.equal(map.ents.length,1);
  const actor=map.ents[0];
  assert.equal(actor.storyVisitor,true);
  assert.equal(actor.adventurer,undefined);
  assert.equal(actor.solid,0);
  for(let i=0;i<10;i++)scene.stepWidowVisit(.1);
  assert.ok(steps.length>0);
  npcLabels.set(actor,{});
  assert.equal(scene.showWidowVisit(),null,'a plate alone does not prove the visitor rendered');
  actor.rendered={headX:64,topY:40};
  assert.equal(scene.showWidowVisit(),actor);
  assert.equal(scene.widowVisitCurrent(actor),true);
  scene.dismissWidowVisit({});
  assert.equal(scene.widowVisitCurrent(actor),true,'a stale actor cannot dismiss the visitor');
  scene.dismissWidowVisit(actor);
  assert.equal(scene.widowVisitCurrent(actor),false);
  scene.stepWidowVisit(4);
  assert.deepEqual(map.ents,[]);
  assert.equal(map.occ.size,0);
});

test('when every adjacent cell is blocked, one visible nonsolid visitor stages at the hero',()=>{
  const {scene,map,context,npcLabels}=visitFixture(true);
  assert.equal(scene.showWidowVisit(),null);
  assert.equal(map.ents.length,1);
  const actor=map.ents[0];
  assert.equal(actor.name,'The Red Widow');
  assert.deepEqual([actor.x,actor.y],[context.P.x,context.P.y]);
  assert.notDeepEqual([actor.fx,actor.fy],[context.P.fx,context.P.fy]);
  assert.equal(map.occ.size,0);
  assert.equal(scene.showWidowVisit(),null);
  assert.equal(map.ents.length,1);
  actor.rendered={headX:64,topY:40};
  npcLabels.set(actor,{});
  assert.equal(scene.showWidowVisit(),actor);
  context.map={...map,f:1,ents:[]};
  assert.equal(scene.widowVisitCurrent(actor),false);
  assert.equal(scene.showWidowVisit(),null);
  scene.stepWidowVisit(.05);
  assert.deepEqual(map.ents,[]);
  assert.deepEqual(context.map.ents,[]);
});
