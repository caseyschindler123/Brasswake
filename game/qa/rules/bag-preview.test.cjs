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

test('Eight Bag pockets preserve item identity, release missing entries and allow any stack',()=>{
  const {pockets,moveInBag}=require('../../src/interface/menu_inventory');
  const ids=['bait','kit','tome','sword','gold','tonic'];
  const top=pockets(ids,undefined,['kit','tome']);
  assert.deepEqual(top,['kit','tome',null,null,null,null,null,null]);
  assert.deepEqual(pockets(ids,['gone','kit','kit',null,null,null,null,'tonic','gold']),
    [null,'kit',null,null,null,null,null,'tonic']);
  assert.deepEqual(pockets(ids,[],['kit','tome']),Array(8).fill(null));
  const loose=[['sword',0,.5],['bait',.1,.2],['gold',.4,.4],['tonic',1,0]];
  const first=moveInBag(loose,top,'tonic',0);
  assert.deepEqual(first.pockets.slice(0,2),['tonic','tome']);
  assert.deepEqual(first.layout.at(-1),['kit',1,0]);
  const swap=moveInBag(first.layout,first.pockets,'tome',0);
  assert.deepEqual(swap.pockets.slice(0,2),['tome','tonic']);
  const back=moveInBag(swap.layout,swap.pockets,'tonic',null,.44,.77);
  assert.deepEqual(back.layout.at(-1),['tonic',.44,.77]);
  assert.equal(back.pockets[1],null);
  const filled=moveInBag(back.layout,back.pockets,'gold',7);
  assert.equal(filled.pockets[7],'gold');
  assert.deepEqual(pockets(ids,JSON.parse(JSON.stringify(filled.pockets))),filled.pockets);
  assert.deepEqual([...filled.layout.map(row=>row[0]),...filled.pockets.filter(Boolean)].sort(),[...ids].sort());
  assert.equal(moveInBag(loose,top,'bait',8),null);
  assert.equal(moveInBag(loose,top,'gone',1),null);
  assert.equal(moveInBag(loose,top,'kit',null,Infinity,1),null);
  assert.deepEqual(top.slice(0,2),['kit','tome']);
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
test('Bookseller tome settlement checks skill, purse and prior grants before charging',()=>{
  const techniques=require('../../src/techniques');
  const {skillTomeProducts}=require('../../src/interface/profession_merchant_view');
  const {tomeEligibility}=techniques;
  const actor={sk:{swords:49},level:99,gold:1000};
  const products=()=>skillTomeProducts(actor,techniques);
  const sword=()=>products().find(row=>row.id==='tome:swords');
  assert.deepEqual(products().map(p=>p.icon),techniques.tomeIds.map(id=>'tome:'+id));
  assert.equal(tomeEligibility(actor,'swords'),'Requires rank 50');
  assert.equal(sword().quote().available,false);
  assert.equal(sword().apply().status,'rejected');
  assert.equal(actor.gold,1000);
  actor.sk.swords=50;
  assert.equal(tomeEligibility(actor,'swords'),'');
  assert.equal(tomeEligibility(actor,'lost'),'Unknown skill.');
  const reviewed=sword();
  assert.equal(reviewed.quote().amount,1000);
  assert.equal(reviewed.quote().available,true);
  actor.gold=999;
  assert.equal(reviewed.apply().status,'rejected');
  assert.equal(actor.gold,999);
  actor.gold=2000;
  actor.sk.swords=49;
  assert.equal(reviewed.apply().status,'rejected');
  assert.equal(actor.gold,2000);
  actor.sk.swords=50;
  assert.equal(actor.tomeLesson,undefined);
  const first={sk:{swords:50,axes:50},gold:2000};
  const buy=id=>skillTomeProducts(first,techniques).find(r=>r.id==='tome:'+id).apply();
  assert.equal(buy('swords').status,'committed');
  assert.deepEqual(first.tomeLesson,{skill:'swords'});
  delete first.tomeLesson;
  assert.equal(buy('axes').status,'committed');
  assert.equal(first.tomeLesson,undefined);
  actor.tomeSkills={axes:true};
  assert.equal(reviewed.apply().status,'committed');
  assert.deepEqual(actor.tomeSkills,{axes:true,swords:true});
  assert.equal(tomeEligibility(actor,'swords'),'In your Bag');
  assert.equal(sword().stock,0);
  assert.equal(reviewed.apply().status,'rejected');
  assert.equal(actor.gold,1000);
  assert(!require('../../src/menu_activity_dojo').pages.some(page=>page.id==='dojo.tomes'));
});

test('One Thievery tome accepts any of the four skills and honours either old grant',()=>{
  const techniques=require('../../src/techniques');
  const {tomeIds,tomeEligibility,ownsTome}=techniques;
  const {skillTomeProducts}=require('../../src/interface/profession_merchant_view');
  const actor={sk:{fencing:100,stealth:49,hiding:49,snooping:49,stealing:49},gold:1000};
  const rows=()=>skillTomeProducts(actor,techniques);
  assert.match(tomeEligibility(actor,'theft'),/Stealth, Hiding, Snooping or Stealing/);
  assert.equal(rows().filter(row=>row.id==='tome:theft').length,1);
  assert(!rows().some(row=>['tome:hiding','tome:stealth'].includes(row.id)));
  for(const skill of ['stealth','hiding','snooping','stealing']){
    actor.sk[skill]=50;
    const row=rows().find(r=>r.id==='tome:theft');
    assert.equal(row.name,'Thievery Tome');
    assert.equal(row.quote().available,true);
    actor.sk[skill]=49;
  }
  for(const grant of [{hiding:true},{stealth:true},{stealth:true,hiding:true},{theft:true}]){
    actor.tomeSkills=grant;
    assert.deepEqual(tomeIds.filter(id=>ownsTome(actor,id)),['theft']);
    assert.equal(tomeEligibility(actor,'theft'),'In your Bag');
    assert.equal(tomeEligibility(actor,'stealth'),'Unknown skill.');
    assert.equal(rows().find(r=>r.id==='tome:theft').apply().status,'rejected');
    assert.equal(actor.gold,1000);
  }
});

test('Tome drops accept legacy and shadow page mappings without inventing missing disciplines',()=>{
  const {scrollTomes}=require('../../src/techniques');
  assert.deepEqual(scrollTomes({book:'shadow',id:'h1'}),['theft']);
  assert.deepEqual(scrollTomes({id:'s1'}),['magery']);
  assert.deepEqual(scrollTomes({id:'a1'}),['swords','fencing','archery']);
  assert.deepEqual(scrollTomes({technique:'theft.cut-and-run'}),['theft']);
  assert.deepEqual(scrollTomes({technique:'lost'}),[]);
  assert.deepEqual(scrollTomes({book:'craft',id:'c1'}),[]);
  assert.deepEqual(scrollTomes(null),[]);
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
