'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Shop=require('../../src/interface/menu_shop');
const Host=require('../../src/interface/menu_shop_host');
const Bank=require('../../src/interface/menu_bank');

// Direction and amount belong to the selected object, never to a standing Withdraw dock.
test('Transfer picker follows the selected stack, validates amounts and cancels cleanly',async()=>{
  const {actor,menu,entry}=counter();
  const use=(id,target=null)=>menu.dispatch(id,target,entry);
  const view=()=>menu.view(entry);
  const direction=()=>view().actions.filter(a=>['deposit','withdraw'].includes(a.id)).map(a=>a.id);
  assert.equal(view().dock,undefined);
  assert.deepEqual(direction(),[]);
  await use('bank-select','bag:gold');
  const first=view().inventory.picker;
  assert.equal(first.key,'bag:gold');
  assert.equal(first.max,40);
  assert.deepEqual(direction(),['deposit']);
  for (const bad of ['', '0', '-1', '41', '1.5', '1e1']) {
    assert.equal(first.edit(bad),false);
    assert.equal((await use('deposit')).status,'rejected');
    assert.deepEqual([actor.gold,actor.bank.gold],[40,90]);
  }
  assert.equal(first.edit('12'),true);
  assert.equal((await use('deposit')).status,'committed');
  assert.deepEqual([actor.gold,actor.bank.gold],[28,102]);
  assert.equal(view().inventory.picker,undefined);
  await use('bank-select','bank:gold');
  assert.equal(first.edit('5'),false);
  assert.deepEqual(direction(),['withdraw']);
  assert.equal(view().inventory.picker.edit('2'),true);
  await use('bank-clear');
  assert.deepEqual(direction(),[]);
  assert.equal((await use('withdraw')).status,'rejected');
  assert.deepEqual([actor.gold,actor.bank.gold],[28,102]);
  await use('bank-select','bank:gold');
  await use('all','gold');
  actor.bank.gold--;
  assert.equal((await use('withdraw')).status,'rejected');
  assert.deepEqual([actor.gold,actor.bank.gold],[28,101]);
});

function counter(options={}){
  const actor={uid:'a',gold:40,eq:{},inv:[{id:'a1',name:'Ring'}],bank:{items:[],gold:90}};
  const vendor={kind:'banker'},scope={sessionId:'s',worldId:0,actorId:'a'};
  const entry={...scope,instanceId:1,pageId:'services.bank',section:'bank'};
  let active=entry;
  const host=Host.create({actor:()=>actor,vendor:()=>vendor,scope:()=>scope,
    navigation:()=>({current:()=>active}),canUse:()=>true,commit:change=>change(),...options});
  host.bindContact(vendor,{});
  const menu=Shop.create(host);
  return {actor,menu,entry,leave(){active=null;}};
}

test('Portrait separates worn items. Cancel, full bank and a stale slot never unequip',async()=>{
  const {actor,menu,entry}=counter();
  actor.eq.ring='a1';
  const use=(action,target=null)=>menu.dispatch(action,target,entry);
  const bag=()=>menu.view(entry).inventory.groups[0].rowIds;
  assert.deepEqual(bag(),['bag:gold']);
  await use('bank-browse','worn');
  assert.deepEqual(bag(),['bag:gear:a1']);
  await use('bank-select','bag:gear:a1');
  assert.ok(menu.view(entry).actions.some(action=>action.label==='Unequip and deposit'));
  await use('bank-clear');
  assert.equal(actor.eq.ring,'a1');
  actor.bank.items=Array.from({length:60},(_,i)=>({id:'b'+i}));
  await use('bank-select','bag:gear:a1');
  const before=structuredClone(actor);
  assert.equal((await use('deposit')).status,'rejected');
  assert.deepEqual(actor,before);
  actor.bank.items=[];
  actor.eq={};
  assert.equal((await use('deposit')).status,'rejected');
  assert.equal(actor.inv.length,1);
});

test('Dragging a heavy withdrawal requires confirmation with a projected load',async()=>{
  const {actor,menu,entry}=counter({bankLoad:actor=>({over:actor.gold>100,summary:'Bag '+actor.gold})});
  const result=await menu.bankDrag(entry,'bank:gold')('bag',{aspect:1,x:0,y:0});
  assert.equal(result.status,'updated');
  assert.equal(actor.gold,40);
  const picker=menu.view(entry).inventory.picker;
  assert.equal(picker.preview(),'Bag 130');
  assert.equal(picker.edit('10'),true);
  assert.equal(picker.preview(),'Bag 50');
  assert.equal((await menu.dispatch('withdraw',null,entry)).status,'committed');
  assert.equal(actor.gold,50);
});

test('A measured offering and another catch of the same species retain distinct identities',async()=>{
  const custody=require('../../src/profession_inventory');
  const {actor,menu,entry}=counter({bankCustody:custody});
  const kits=custody.normalize(actor,0).kits;
  const pole={store:'tools',id:'starter-pole',owner:actor.uid,worldId:0};
  const offering={store:'catch',id:'catch-2',owner:actor.uid,worldId:0};
  kits.fishing={tier:1,selection:{pole}};
  kits.taming={tier:1,selection:{offering}};
  actor.professionInventory.tools[pole.id]={count:1,item:{id:pole.id,group:'tools',kitId:'fishing'}};
  actor.eq.weapon='starter-rod';
  const stock={};
  for(const i of [1,2])stock['catch-'+i]={id:'fish-channel-herring',catchId:'catch-'+i,massMg:150000*i};
  actor.fishingRecords={v:1,owner:actor.uid,worlds:{0:{stock}}};
  const use=(action,target=null)=>menu.dispatch(action,target,entry);
  const rows=()=>menu.view(entry).inventory.groups[0].rowIds;
  await use('bank-select',rows().find(key=>key.includes('fishing')));
  assert.equal(rows().length,3);
  await use('bank-select',rows().find(key=>key.includes('catch-2')));
  assert.match(menu.view(entry).inventory.picker.preview(),/offering/);
  assert.equal((await use('deposit')).status,'committed');
  assert.equal(actor.bank.storage.entries[0].item.massMg,300000);
  assert.deepEqual(Object.keys(actor.fishingRecords.worlds[0].stock),['catch-1']);
  assert.equal(actor.professionInventory.kits.taming.selection.offering,undefined);
  await use('bank-browse','whole');
  assert.equal((await use('deposit')).status,'committed');
  assert.equal(actor.eq.weapon,undefined);
  assert.equal(actor.professionInventory.kits.fishing.banked,true);
  assert.equal(actor.bank.storage.entries[1].slots,3);
});

test('A rig is a single stack. Whole kit reservations and individual transfers are separate',async()=>{
  const custody=require('../../src/profession_inventory');
  const {actor,menu,entry}=counter({bankCustody:custody,bankSlots:2});
  const lure={store:'supplies',id:'spinner-basic',owner:actor.uid,worldId:0};
  actor.professionInventory={v:1,owner:actor.uid,worldId:0,revision:1,deathSerial:0,
    kits:{fishing:{tier:1,selection:{lure}}},tools:{},supplies:{
      [lure.id]:{count:3,item:{id:lure.id,kitId:'fishing',group:'supplies',name:'Spinner'}}
    }};
  const use=(action,target=null)=>menu.dispatch(action,target,entry);
  const rows=()=>menu.view(entry).inventory.groups[0].rowIds;
  const kit=rows().find(key=>key.includes('kits'));
  assert.ok(kit);
  assert.ok(!rows().some(key=>key.includes(lure.id)));
  const move=menu.bankDrag(entry,kit);
  assert.equal((await move('bag',{x:.2,y:.7,aspect:1})).status,'committed');
  const initial=structuredClone(actor);
  assert.equal((await move('bank',{x:.2,y:.7,aspect:1})).status,'rejected');
  await use('bank-select',kit);
  assert.deepEqual(actor,initial);
  const rig=rows().find(key=>key.includes(lure.id));
  assert.ok(rig);
  assert.equal(menu.bankDrag(entry,rig),undefined);
  await use('bank-select',rig);
  assert.equal(menu.view(entry).inventory.picker.edit('2'),true);
  assert.equal((await use('deposit')).status,'committed');
  assert.equal(actor.professionInventory.supplies[lure.id].count,1);
  assert.equal(actor.professionInventory.kits.fishing.selection.lure,undefined);
  assert.equal(actor.bank.storage.entries[0].count,2);
  await use('bank-browse','whole');
  assert.match(menu.view(entry).inventory.picker.preview(),/Needs 2 bank slots. 1 free/);
  const full=structuredClone(actor);
  assert.equal((await use('deposit')).status,'rejected');
  assert.deepEqual(actor,full);
  await use('bank-clear');
  await use('bank-select','bank:'+rig.slice(4));
  await use('all',rig.slice(4));
  assert.equal((await use('withdraw')).status,'committed');
  assert.equal(actor.professionInventory.supplies[lure.id].count,3);
  await use('bank-browse','whole');
  actor.professionInventory.supplies[lure.id].count++;
  assert.equal((await use('deposit')).status,'rejected');
  assert.equal(actor.professionInventory.supplies[lure.id].count,4);
});

test('Bag and bank have distinct coins, stacked positions and no cross-account gestures',async()=>{
  const {actor,menu,entry,leave}=counter();
  const view=menu.view(entry);
  assert.deepEqual(view.inventory.groups.map(g=>g.rowIds),[['bag:gold','bag:gear:a1'],['bank:gold']]);
  const point={x:.3,y:.7,aspect:1};
  const drop=key=>menu.bankDrag(entry,key);
  assert.equal((await drop('bag:gear:a1')('bank',point)).status,'committed');
  assert.equal(actor.bank.items[0].id,'a1');
  assert.equal(actor.inv.length,0);
  assert.equal((await drop('bank:gold')('bank',point)).status,'committed');
  assert.deepEqual(actor.bank.layout.bank,[['gear:a1',.3,.7],['gold',.3,.7]]);
  const saved=JSON.parse(JSON.stringify(actor));
  assert.deepEqual(Bank.positions(saved.bank,'bank',Bank.rows({actor:saved},'bank')),saved.bank.layout.bank);
  assert.equal((await drop('bank:gear:a1')('bag',point)).status,'committed');
  assert.equal(actor.inv.length,1);
  assert.equal(actor.bank.items.length,0);
  const old=drop('bag:gold');
  actor.gold--;
  assert.equal((await old('bank',point)).status,'rejected');
  assert.equal(actor.bank.gold,90);
  const away=drop('bank:gold');
  leave();
  assert.equal((await away('bag',point)).status,'rejected');
  assert.equal(actor.gold,39);
});

test('Partial transfer, wrong direction, worn gear and full-bank rejection preserve custody',async()=>{
  const {actor,menu,entry}=counter();
  const use=(action,target=null)=>menu.dispatch(action,target,entry);
  await use('bank-select','bank:gold');
  await use('more','gold');
  assert.equal((await use('deposit')).status,'rejected');
  assert.equal((await use('withdraw')).status,'committed');
  assert.deepEqual([actor.gold,actor.bank.gold],[42,88]);
  actor.eq.ring='a1';
  assert.equal(menu.bankDrag(entry,'bag:gear:a1'),undefined);
  actor.eq={};
  actor.bank.items=Array.from({length:60},(_,i)=>({id:'b'+i}));
  const full=structuredClone(actor);
  const refused=await menu.bankDrag(entry,'bag:gear:a1')('bank',{x:0,y:0,aspect:1});
  assert.equal(refused.status,'rejected');
  assert.deepEqual(actor,full);
  assert.equal((await use('bank-sort','bank')).status,'committed');
  assert.equal(actor.bank.layout.bank.length,61);
  assert.equal(new Set(actor.bank.layout.bank.map(([id])=>id)).size,61);
});
