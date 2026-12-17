const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {test} = require('node:test');
const Workshop = require('../src/workshop_kits');
const Panel = require('../src/workshop_kit_panel');
const SkillCrafting = require('../src/skill_crafting');
const Ecology = require('../src/outdoor_ecology');

const tonic = {id:'tonic', name:'Healing Draught', mats:5};
function fixture() {
  const actor = {uid:'a', rows:new Map(), kits:{}, revision:0};
  const key = ref => ref.store + '/' + ref.id;
  const inventory = {
    view(a, w, id, shared=[]) {
      const kit=a.kits[id];
      const rows = [...a.rows.values()].filter(row =>
        row.kitId===id||shared.some(ref=>key(ref)===key(row.ref)));
      const supplies = rows.filter(row=>row.kitId===id&&row.group==='supplies');
      return {tier:kit?1:0,selection:kit?.selection||{},limits:{tools:1,supplies:4},
        used:{tools:kit?1:0,supplies:supplies.length},rows};
    },
    resolve({actor:a},ref) {return a.rows.get(key(ref));},
    quote({actor:a},{kind,kitId,tool,ref,count}) {
      const ok=kind==='grant'?!a.kits[kitId]:(a.rows.get(key(ref))?.count||0)>=count;
      return {ok,kind,kitId,tool,ref,count,revision:a.revision};
    },
    apply({actor:a,worldId},quote) {
      if(!quote.ok||quote.revision!==a.revision)return {ok:false};
      if(quote.kind==='grant'){
        const ref={store:'tools',id:quote.tool.id,owner:a.uid,worldId};
        a.rows.set(key(ref),{ref,item:quote.tool,count:1,kitId:quote.kitId,group:'tools'});
        a.kits[quote.kitId]={selection:{}};
      }else{
        const row=a.rows.get(key(quote.ref));
        row.count-=quote.count;
        if(!row.count)a.rows.delete(key(row.ref));
      }
      a.revision++;
      return {ok:true};
    },
    select({actor:a},id,slot,ref) {
      if(!a.rows.has(key(ref))||!a.kits[id])return {ok:false};
      a.kits[id].selection[slot]=ref;
      return {ok:true};
    }
  };
  const put=(store,id,count)=>actor.rows.set(store+'/'+id,{
    ref:{store,id,owner:'a',worldId:0},count,
    ...(store==='tonics'?{kitId:'alchemy',group:'supplies'}:{})
  });
  return {context:{actor,worldId:0,inventory,atBench:true},put};
}

test('each bench issues its distinct starter once and lends a tool after loss',()=>{
  const {context}=fixture();
  for(const kitId of ['alchemy','crafting']){
    assert.equal(Workshop.benchTool({...context,atBench:false},kitId),null);
    assert.equal(Workshop.acquire({...context,atBench:false},kitId),false);
    assert.ok(Workshop.acquire(context,kitId));
    const tool=Workshop.starterTool(kitId);
    assert.deepEqual(Workshop.benchTool({...context,atBench:false},kitId),tool);
    context.actor.rows.delete('tools/'+tool.id);
    assert.ok(Workshop.acquire(context,kitId));
    assert.equal(context.actor.rows.has('tools/'+tool.id),false);
    assert.equal(Workshop.benchTool({...context,atBench:false},kitId),null);
    assert.deepEqual(Workshop.benchTool(context,kitId),{...tool,loan:true});
  }
});

test('standard and alternate draught paths quote and debit existing stock',()=>{
  const {context,put}=fixture();
  assert.equal(Ecology.item(Workshop.specimen).name,'Bladderwrack');
  put('mats','1',5);
  put('farmGoods',Workshop.specimen,1);
  const standard=Workshop.costs(tonic);
  const alternate=Workshop.costs(tonic,Workshop.alternate);
  assert.deepEqual(standard,{success:{material:5},failure:{material:3}});
  assert.deepEqual(alternate,{success:{material:4,specimen:1},failure:{material:2,specimen:1}});
  assert.equal(Workshop.batches(Workshop.stock(context,1),alternate.success),1);
  assert.ok(Workshop.consume(context,1,alternate.failure));
  assert.equal(Workshop.stock(context,1).material,3);
  assert.equal(Workshop.stock(context,1).specimen,0);
  assert.equal(Workshop.consume(context,1,alternate.failure),false);
  assert.equal(Workshop.stock(context,1).material,3);
  assert.equal(Workshop.consume(context,1,standard.success),false);
});

test('kit panel displays a shared specimen and one draught stack without writing stock',()=>{
  const {context,put}=fixture();
  Workshop.acquire(context,'alchemy');
  put('farmGoods',Workshop.specimen,2);
  put('tonics','tonics',3);
  const snapshot=structuredClone(context.actor);
  const view=Panel.getKitView('alchemy',{...context,atBench:false,materialName:'Salt Crystal',
    icon:()=>'',stockName:row=>row.item?.name||row.ref.id,recipes:()=>[{recipe:tonic}],
    recipeQuote:()=>({batches:0}),drinkReason:'Your health is full.'});
  const supplies=view.groups.find(group=>group.id==='supplies');
  assert.equal(supplies.items.filter(item=>item.id==='tonics/tonics').length,1);
  const shared=view.groups.find(group=>group.id==='shared');
  assert.equal(shared.items.find(item=>item.id==='farmGoods/'+Workshop.specimen).count,2);
  assert.equal(shared.capacity,undefined);
  assert.equal(supplies.items.length,1);
  assert.equal(supplies.capacity.used,1);
  assert.equal(view.groups.find(group=>group.id==='work').items[0].actions[0].reason,'Approach a workbench.');
  assert.deepEqual(context.actor,snapshot);
});

test('furnishing rewards can follow a confirmed inventory debit and install once',()=>{
  const actor={mats:{1:0}}, home={};
  assert.ok(SkillCrafting.reward(actor,'chest'));
  assert.equal(actor.mats[1],0);
  assert.ok(SkillCrafting.install(actor,home,'chest'));
  assert.equal(home.xch,1);
  assert.equal(SkillCrafting.install(actor,home,'chest'),false);
});

test('each tier has a distinct in-tree illustration',()=>{
  const seen=new Set();
  for(const id of ['alchemy','crafting']){
    for(const tier of [1,2,3]){
      const bytes=readFileSync(require('node:path').join(__dirname,'..',Workshop.art(id,tier)));
      assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
      seen.add(bytes.toString('base64'));
    }
  }
  assert.equal(seen.size,6);
});
