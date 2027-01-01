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

function counter(){
  const actor={uid:'a',gold:40,eq:{},inv:[{id:'a1',name:'Ring'}],bank:{items:[],gold:90}};
  const vendor={kind:'banker'},scope={sessionId:'s',worldId:0,actorId:'a'};
  const entry={...scope,instanceId:1,pageId:'services.bank',section:'bank'};
  let active=entry;
  const host=Host.create({actor:()=>actor,vendor:()=>vendor,scope:()=>scope,
    navigation:()=>({current:()=>active}),canUse:()=>true,commit:change=>change()});
  host.bindContact(vendor,{});
  const menu=Shop.create(host);
  return {actor,menu,entry,leave(){active=null;}};
}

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
