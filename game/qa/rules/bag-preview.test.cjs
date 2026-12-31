'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const MenuBag=require('../../src/interface/menu_bag');

test('Bag previews a live stack before routing the selected item and forgets stale selections',()=>{
  const gear={container:'gear',id:'1',name:'Knife',description:'Common weapon\nWeight 1 lb'};
  const deed={container:'deed',id:'1',name:'Cottage',inspect:{id:'bagdeed',ref:{k:'1'}}};
  let items=[gear,deed];
  const visits=[];
  const record=intent=>{visits.push(intent);return {status:'ok'};};
  const bag=MenuBag.create({available:()=>true,readBag:()=>({items}),readKitSlots:()=>[],
    route:record,execute:record});
  const entry={pageId:'bag.items',instanceId:3};
  const view=()=>bag.view(entry).inventory;
  const [knife,cottage]=view().groups[0].rowIds;
  const tap=id=>bag.dispatch('bag.inspect',id,entry).status;
  assert.equal(tap(knife),'ok');
  assert.ok(view().preview,'First tap should preview the item in place');
  assert.equal(view().preview.name,'Knife');
  assert.equal(tap(cottage),'ok');
  assert.equal(view().preview.name,'Cottage');
  assert.deepEqual(visits,[]);
  assert.equal(tap(cottage),'ok');
  assert.equal(visits.pop().operation,'bagdeed');
  assert.equal(tap(knife),'ok');
  assert.equal(tap(knife),'ok');
  assert.equal(visits.pop().params.rowId,knife);
  assert.equal(view().inspectedRowId,knife);
  items=[deed];
  assert.equal(view().preview,undefined);
  assert.equal(tap(knife),'rejected');
  items=[gear,deed];
  assert.equal(tap(knife),'ok');
  entry.instanceId++;
  assert.equal(view().preview,undefined);
  assert.equal(tap(knife),'ok');
  assert.deepEqual(visits,[]);
});

test('Dismissing a preview clears its selection without affecting a later preview or item insurance',()=>{
  const entry={pageId:'bag.items',instanceId:10};
  const gear={id:'sword',container:'gear',name:'Sword',actions:[{id:'gear.insurance',label:'Insure'}]};
  const other={id:'herb',container:'produce',name:'Herb'};
  const bag=MenuBag.create({available:()=>true,readBag:()=>({items:[gear,other]}),route:intent=>intent});
  const view=()=>bag.view(entry).inventory;
  const [sword,herb]=view().groups[0].rowIds;
  const tap=id=>bag.dispatch('bag.inspect',id,entry);
  tap(sword);
  const first=view();
  first.dismissPreview();
  assert.equal(view().preview,undefined);
  assert.equal(view().inspectedRowId,undefined);
  assert.equal(tap(sword).status,'ok');
  tap(herb);
  first.dismissPreview();
  assert.equal(view().inspectedRowId,herb);
  tap(sword);
  const details=tap(sword);
  assert.equal(details.pageId,'bag.item');
  assert.deepEqual(bag.view(details).dock.actions.map(a=>a.label),['Insure']);
  assert.equal(bag.dispatch('bag.insuranceHelp',null,details).status,'rejected');
});

test('opening a kit and viewing its tools still take one activation each',()=>{
  const kit={id:'fishing',name:'Tackle Box',tier:1,groups:[
    {id:'tools',label:'Tools',items:[{id:'rod',name:'Rod'}]}
  ]};
  const bag=MenuBag.create({available:()=>true,readKitSlots:()=>[kit],readKit:()=>kit,route:intent=>intent});
  const open=bag.dispatch('bag.openKit','fishing',{pageId:'bag.items',instanceId:1});
  assert.equal(open.pageId,'bag.kit');
  const entry={...open,instanceId:2};
  const detail=bag.dispatch('bag.inspect',bag.view(entry).rows[0].id,entry);
  assert.equal(detail.pageId,'bag.item');
  assert.equal(detail.params.kitId,'fishing');
});

test('loose Bag positions follow identity, honour stacks and ignore broken or removed entries',()=>{
  const {scatter,place}=require('../../src/interface/menu_inventory');
  const old=[['a',.3,.1],['gone',1,0],['a',.9,.5],['b',-1,.4],['c',NaN,0],null];
  const layout=scatter(['b','a','c'],old,()=>.7);
  assert.deepEqual(layout,[['a',.3,.1],['b',.7,.7],['c',.7,.7]]);
  const pile=place(layout,'a',.7,.7);
  assert.deepEqual(pile.at(-1),['a',.7,.7]);
  assert.deepEqual(scatter(['a','b','c'],JSON.parse(JSON.stringify(pile))),pile);
  const uncovered=place(pile,'a',.2,.3);
  assert.deepEqual(uncovered.filter(([,x,y])=>x===.7 && y===.7),[['b',.7,.7],['c',.7,.7]]);
  assert.deepEqual(uncovered.at(-1),['a',.2,.3]);
  assert.deepEqual(place(pile,'b',-1,2).at(-1),['b',0,1]);
  assert.equal(place(pile,'gone',0,0),null);
  assert.equal(place(pile,'a',Infinity,0),null);
});

test('A carried tome opens its skill index directly. Missing tomes cannot be reopened by stale controls',()=>{
  const entry={pageId:'bag.items',instanceId:4};
  let items=[{id:'swords',container:'tome',name:'Swordsmanship Tome',icon:'book'}];
  const bag=MenuBag.create({available:()=>true,readBag:()=>({items}),route:intent=>intent});
  const key=bag.view(entry).inventory.groups[0].rowIds[0];
  const route=bag.dispatch('bag.inspect',key,entry);
  assert.equal(route.section,'techniques');
  assert.equal(route.params.tomeSkill,'swords');
  items=[];
  assert.equal(bag.dispatch('bag.inspect',key,entry).status,'rejected');
});
test('Monastery books use the skill rank, reject unknown skills and cannot be claimed twice',()=>{
  const {tomeEligibility}=require('../../src/menu_activity_dojo');
  const catalog=[{skill:'swords'}],actor={sk:{swords:49},level:99};
  assert.equal(tomeEligibility(actor,'swords',catalog),'Requires rank 50');
  actor.sk.swords=50;
  assert.equal(tomeEligibility(actor,'swords',catalog),'');
  assert.equal(tomeEligibility(actor,'lost',catalog),'Unknown skill.');
  actor.tomeSkills={swords:true};
  assert.equal(tomeEligibility(actor,'swords',catalog),'In your Bag');
});

test('One Thievery tome accepts any of the four skills and honours either old grant',()=>{
  const {tomeEligibility,readTomes}=require('../../src/menu_activity_dojo');
  const {catalog,tomeIds,ownsTome}=require('../../src/techniques');
  const actor={sk:{fencing:100,stealth:49,hiding:49,snooping:49,stealing:49}};
  const rows=()=>readTomes('master',actor,catalog,id=>id).rows;
  assert.match(tomeEligibility(actor,'theft',catalog),/Stealth, Hiding, Snooping or Stealing/);
  assert.equal(rows().filter(row=>row.action.target==='theft').length,1);
  assert(!rows().some(row=>['hiding','stealth'].includes(row.action.target)));
  for(const skill of ['stealth','hiding','snooping','stealing']){
    actor.sk[skill]=50;
    const row=rows().find(r=>r.action.target==='theft');
    assert.equal(row.label,'Claim Thievery Tome');
    assert.equal(row.action.reason,undefined);
    actor.sk[skill]=49;
  }
  for(const grant of [{hiding:true},{stealth:true},{stealth:true,hiding:true},{theft:true}]){
    actor.tomeSkills=grant;
    assert.deepEqual(tomeIds.filter(id=>ownsTome(actor,id)),['theft']);
    assert.equal(tomeEligibility(actor,'theft',catalog),'In your Bag');
    assert.equal(tomeEligibility(actor,'stealth',catalog),'Unknown skill.');
  }
});

test('The Thievery index groups five moves while each retains its own rank checks',()=>{
  const {tomeMoves,skillProgress,get}=require('../../src/techniques');
  assert.deepEqual(tomeMoves('theft').map(d=>d.id),['theft.quiet-step','theft.pocket-sand',
    'theft.cut-and-run','theft.false-footfall','theft.hooked-blade']);
  assert(!tomeMoves('fencing').some(d=>d.discipline==='theft'));
  const actor={sk:{snooping:50,hiding:45,fencing:70,stealth:64},tomeSkills:{theft:true}};
  const meets=id=>skillProgress(actor,get('theft.'+id)).met;
  assert(meets('quiet-step'));
  assert(meets('pocket-sand'));
  assert(!meets('false-footfall'));
  assert(!meets('cut-and-run'));
  actor.sk.stealth=65;
  assert(meets('cut-and-run'));
  assert(!meets('hooked-blade'));
});
