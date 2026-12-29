'use strict';
// Reusable in-memory hosts for design and regression checks. No account or save access.
const assert=require('node:assert/strict');
const Market=require('../src/interface/menu_market.js');
const Shop=require('../src/interface/menu_shop.js');
const Registry=require('../src/interface/menu_registry.js');

function example(overrides={}){
  const sword={id:'stock-1',label:'Steel Longsword',icon:'sword',price:72,count:1,details:'A sword for close combat.'};
  const live={
    actor:'illustration',world:1,session:'sample',vendor:'smith',vendorName:'Smith',
    balance:150,stock:[sword,{...sword,id:'stock-2',label:'Iron Short Sword',price:36}],
    bagSpace:2,gear:[{...sword,id:'bag-1',price:24,rarity:'common'},
      {...sword,id:'worn',equipped:true}],hides:3,hidePrice:3,hideIcon:'hide',
    oats:5,allowance:5,seeds:0,farmSpace:12,...overrides
  };
  let child;
  const open=(parent,pageId,data)=>child={...data,pageId,instanceId:parent.instanceId+10,callerInstanceId:parent.instanceId};
  const market=Market.create({
    context:()=>live,services:()=>[{id:'repair-example',label:'Workshop'}],openPage:(id,parent,data)=>open(parent,id,data)
  });
  const shop=Shop.create({
    context:()=>({offers:live.stock,balance:{label:'Purse',amount:live.balance}}),
    openOffer:(entry,data)=>open(entry,data.pageId,data)
  });
  const registry=Registry.create();
  for(const page of [...market.pages,...shop.pages])registry.register(page);
  registry.validate();
  const page=id=>registry.get(id);
  const view=entry=>page(entry.pageId).provider(entry);
  return {market,shop,registry,page,view,live,child:()=>child};
}

function screens(){
  const {page,view,market,shop,child}=example();
  const output={};
  function snapshot(name,entry){
    output[name]={page:page(entry.pageId),view:view(entry)};
  }
  const buy={pageId:'shop.stallkeeper',section:'buy',instanceId:1};
  market.dispatch('toggle','stock-1',buy);
  snapshot('buy',buy);
  const sell={...buy,section:'sell'};
  market.dispatch('toggle','hides',sell);
  market.dispatch('increase','hides',sell);
  snapshot('sell',sell);
  market.dispatch('review-sale',null,sell);
  snapshot('review',child());
  snapshot('services',{...buy,section:'services'});
  const service={pageId:'shop.workshop-supplies',instanceId:2};
  snapshot('catalogue',service);
  shop.dispatch('inspect','stock-1',service);
  snapshot('offer',child());
  return output;
}

// The basket example uses toggle. Dedicated workshop offers use inspect.
// Retail stalls can also inspect individual items in Buy.
function checkLayout(page,view,kind,inspectIds=[]){
  assert.equal(page.family,'merchant');
  assert.equal(view.layout,'full','Use the merchant list layout');
  assert.equal(view.listKind,'trade','Use shared trade rows');
  assert(Number.isSafeInteger(view.balance.amount)&&view.balance.amount>=0,'Show the relevant wallet');
  const ids=new Set();
  assert(['stall','catalogue'].includes(kind),'Unknown merchant layout');
  if(kind==='stall'){
    assert.equal(page.id,'shop.stallkeeper','Retail must use the actual stall page');
    assert.deepEqual(page.sections.map(s=>s.id),['buy','sell','services'],'Keep the stall tab order');
    assert(['buy','sell'].includes(view.section),'Choose a trade section');
  }
  for(const row of view.rows){
    assert(row.id&&row.label&&!ids.has(row.id),'Provide unique, labelled offers');
    ids.add(row.id);
    assert(Number.isSafeInteger(row.price)&&row.price>=0,'Offer prices must be safe whole amounts');
    const inspect = kind==='catalogue' || inspectIds.includes(row.id);
    assert.equal(row.actionId,inspect?'inspect':'toggle','Use the correct selection action');
    assert(page.actions.some(a=>a.id===row.actionId),'Declare the row action');
  }
}
module.exports={example,screens,checkLayout};
