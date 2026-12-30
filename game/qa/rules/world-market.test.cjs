'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const {sourcePath}=require('../source.cjs');
const Market=require(sourcePath('world_market'));
const Counter=require(sourcePath('market_counter'));
const Appraise=require(sourcePath('market_appraisal'));
const Worlds=require(sourcePath('character_worlds'));
const Adventurers=require(sourcePath('adventurers'));
const Theft=require(sourcePath('pickpockets'));
const Equipment=require(sourcePath('equipment_rules'));
const Rewards=require(sourcePath('advancement_rewards'));
const Levels=require(sourcePath('character_levels'));
const CreatureLoot=require(sourcePath('creature_loot'));
const Trade=require(sourcePath('town_trade'));
const Weight=require(sourcePath('item_mass'));
const pages=require(sourcePath('quests')).PAGES;
const original=fs.readFileSync(sourcePath('game'),'utf8');
const factory=vm.runInNewContext(original.slice(original.indexOf('  const SLOTS ='),
  original.indexOf('  // The watch uses'))+'\n({makeItem,variants:WV})',{EquipmentRules:Equipment});
const worth=vm.runInNewContext(original.slice(original.indexOf('  const worth ='),original.indexOf('  function rollRarity'))+'\nworth');
const named=(region,id='weapon-'+region)=>{
  const find=CreatureLoot.dungeonFinds.find(f=>f.id==='hunt-'+region+'-weapon');
  const item=factory.makeItem('epic',8,'weapon',find.discipline,{random:()=>.3,id,luck:0});
  return structuredClone(Equipment.namedFind(item,find));
};
const fixture=()=>{
  const world=Worlds.freshWorld();
  world.adventurers=Adventurers.normalize(null,1);
  world.slots=Array.from({length:5},(_,i)=>({uid:'c'+i,name:'Same name',gold:500000,eq:{},inv:[],scr:{},pages:{},pscr:[]}));
  return world;
};
const inventory=item=>{
  const lot=Appraise.inventory(item,CreatureLoot.dungeonFinds.find(f=>f.id===item.huntFind));
  if(lot)lot.level=Rewards.equipLevel(item,Equipment.materialOf(item));
  return lot;
};
const reference=(lot,town)=>Trade.forge(town,lot.channel==='weapon'?'weaponsmith':'armorer',1,false,factory);
const context=(world,slot=0,role='weaponsmith',town=1)=>({world,worldId:0,actor:world.slots[slot],
  role,town,inventory,worth,skill:id=>id,reference:lot=>reference(lot,town),level:70,
  fits:()=>true,bound:()=>false,stackBound:()=>false,chartered:()=>0,page:id=>pages.find(p=>p.id===id)});
function select(c,action){
  const offer=Counter.choices(c).find(o=>o.action===action&&!o.reason);
  assert.ok(offer,action+' must be available');
  return Counter.ticket(c,offer);
}
const perform=(c,action)=>Counter.apply(c,select(c,action));
function npcSale(world,actor,town=1){
  return Adventurers.sell(actor,worth,(good,ordinary)=>{
    const lot=good.item?inventory(good.item):Appraise.scroll({id:good.page,c:8,name:'Gale Shot',technique:'archery.gale-shot'});
    const price=lot&&Counter.assess(context(world,0,'weaponsmith',town),lot);
    return Market.settle(world,actor,town,good,lot,price,ordinary);
  });
}
const clone=x=>JSON.parse(JSON.stringify(x));

test('only a real, lawful hunter can settle the same cargo once, including after load',()=>{
  const world=fixture(), a=world.adventurers.people[2], bow=named(3);
  Adventurers.receive(a,Market.stamp({items:[bow],scrolls:['tech:archery.gale-shot']},a));
  const after=world.adventurers=Adventurers.normalize(clone(world.adventurers),1);
  const actor=after.people[2], purse=actor.purse;
  assert.equal(actor.bag.length,2);
  const paid=npcSale(world,actor);
  const rows=Object.values(world.worldMarket.stock);
  assert.equal(rows.length,2);
  assert.equal(rows[0].lot.item.id,bow.id);
  assert.equal(rows[1].lot.key,'tech:archery.gale-shot');
  assert.equal(paid,rows[0].bid+rows[1].bid);
  assert.equal(actor.purse,purse+paid);
  assert.equal(actor.bag.length,0);
  assert.equal(npcSale(world,actor),0);
  assert.equal(Market.funds(world.worldMarket,1),Market.reserve-paid);
  assert.equal(Market.valid(world.worldMarket),true);
  assert.equal(world.worldMarket.history.length,2);
  assert.equal(Adventurers.deposit(actor).gold,purse+paid-8);
  assert.equal(world.worldMarket.history.length,2);
});
test('no stock from a scavenger, theft, a stale actor, a quest, a gift, or a false title',()=>{
  for(const flag of ['stolen','quest','unique','bless','ins','bound','charter','reserved','mounted','starterOwner','gift','consignment']){
    const world=fixture(),actor=world.adventurers.people[2];
    Adventurers.receive(actor,Market.stamp({items:[{...named(3),[flag]:true}]},actor));
    npcSale(world,actor);
    assert.equal(world.worldMarket,undefined,flag);
  }
  const world=fixture(),a=world.adventurers.people[2],b=world.adventurers.people[4];
  const item=named(3);
  Adventurers.receive(a,{items:[item]});
  npcSale(world,a);
  assert.equal(world.worldMarket,undefined);
  Adventurers.receive(b,Market.stamp({items:[item]},a));
  npcSale(world,b);
  assert.equal(world.worldMarket,undefined);
  const stolen={...item,id:'stolen',huntFind:undefined};
  Adventurers.receive(a,Market.stamp({items:[stolen]},a));
  assert.equal(Theft.transfer(a,false,b,{key:'item',itemId:stolen.id,count:1}),true);
  assert.equal(stolen.stolen,true);
  assert.equal(stolen.marketOrigin,undefined);
  assert.equal(Trade.accepts('weaponsmith',clone(stolen)),false);
  npcSale(world,b);
  assert.equal(world.worldMarket,undefined);
  Adventurers.receive(a,Market.stamp({items:[item]},a));
  npcSale(world,clone(a));
  assert.equal(world.worldMarket,undefined);
});
test('two worlds, five heroes and mirrored counters share exactly one serialized item and no grants',()=>{
  const account=Worlds.fresh(), world=account.worlds[0]=fixture(), seller=context(world);
  const bow=named(3);
  // A high-circle find can roll a low-tier material. Make the restriction
  // explicit to exercise the 32 gate independently of that material roll.
  bow.equipLevel=32;
  seller.actor.inv.push(bow);
  const untouched=clone(account);
  const ticket=select(seller,'sell');
  assert.deepEqual(clone(account),untouched,'inspection cannot mint stock or advance time');
  const sale=Counter.apply(seller,ticket);
  assert.equal(sale.action,'sell');
  assert.equal(seller.actor.inv.length,0);
  assert.equal(seller.actor.gold,500000+sale.amount);
  assert.ok(Counter.apply(seller,ticket).reason);
  assert.equal(Counter.choices(seller).some(o=>o.action==='buy'),false,'no self-purchase');
  const restored=Worlds.normalize(clone(Worlds.normalize(clone(account))));
  const fresh=restored.worlds[0], stock=fresh.worldMarket.stock['1:weapon'];
  assert.deepEqual(fresh.worldMarket,clone(world.worldMarket));
  assert.equal(restored.worlds[1].worldMarket,undefined);
  assert.equal(Counter.choices(context(fresh,1,'weaponsmith',2)).length,0);
  for(let i=1;i<5;i++)assert.equal(Counter.choices(context(fresh,i,'fletcher'))[0].row.serial,sale.serial);
  const buyer=context(fresh,1,'fletcher'), review=select(buyer,'buy');
  const stale=select(context(fresh,2),'buy');
  assert.ok(Counter.apply({...buyer,worldId:2},review).reason);
  assert.ok(Counter.apply({...buyer,actor:fresh.slots[2]},review).reason);
  assert.ok(Counter.apply({...buyer,fits:()=>false},review).reason);
  assert.ok(Counter.apply({...buyer,level:1},review).reason);
  assert.equal(buyer.actor.gold,500000);
  const amount=Counter.apply(buyer,review).amount;
  assert.equal(amount,Math.round(sale.amount*1.2));
  assert.equal(amount,stock.ask);
  assert.equal(buyer.actor.gold,500000-amount);
  assert.equal(buyer.actor.inv[0].shopBasis,amount);
  assert.deepEqual(buyer.actor.inv[0].stats,bow.stats);
  assert.equal(buyer.actor.huntFinds,undefined);
  assert.ok(Counter.apply(context(fresh,2),stale).reason);
  assert.ok(Counter.apply(buyer,review).reason);
  assert.equal(Counter.choices(context(fresh,2)).length,0);
  const quote=Counter.choices(context(fresh,1,'weaponsmith',8))[0];
  assert.ok(quote.row.bid<=Math.floor(amount*.75));
  assert.ok(worth(buyer.actor.inv[0])<=Math.floor(amount*.75));
  assert.equal(Market.funds(fresh.worldMarket,1),4000-sale.amount+amount);
});
test('unmatched gear closes without a second payment and expired purchases fail',()=>{
  const world=fixture(), seller=context(world), buyer=context(world,1);
  seller.actor.inv.push(named(3));
  const sale=perform(seller,'sell');
  const row=world.worldMarket.stock['1:weapon'], ticket=select(buyer,'buy');
  Market.advance(world,row.due-1);
  assert.equal(world.worldMarket.stock['1:weapon'].serial,sale.serial);
  Market.advance(world,1);
  assert.ok(Counter.apply(buyer,ticket).reason);
  assert.equal(buyer.actor.gold,500000);
  assert.equal(seller.actor.gold,500000+sale.amount);
  assert.equal(world.worldMarket.totals.unrecovered,sale.amount);
  assert.equal(world.worldMarket.history.at(-1).event,'wholesale');
  assert.equal(Market.funds(world.worldMarket,1),4000-sale.amount);
  assert.equal(Market.valid(world.worldMarket),true);
});
test('a funded scroll earmarks real savings, never creates funds, and partially used charges cannot be traded',()=>{
  const world=fixture(), c=context(world,0,'monastery');
  const item=Rewards.item('level',{id:'scroll-55'});
  c.actor.inv.push(item);
  assert.match(Counter.choices(c)[0].reason,/fund/);
  const a=world.adventurers.people[0];
  a.bank=50000;
  c.actor.progression={retraining:{'scroll-55':{remaining:1}}};
  assert.equal(Counter.choices(c).length,0);
  c.actor.progression.retraining={};
  assert.equal(Counter.choices({...c,bound:()=>true}).length,0);
  item.advancement.remaining=2;
  assert.equal(Counter.choices(c).length,0);
  delete item.advancement.remaining;
  const quote=perform(c,'consign'), state=world.worldMarket;
  assert.equal(quote.amount,0);
  assert.equal(a.bank,50000);
  assert.equal(c.actor.inv.length,0);
  const row=state.stock['1:scroll'];
  assert.equal(row.ask,46860);
  assert.equal(row.buyer.id,0);
  assert.equal(Market.pending(world,c.actor.uid),true);
  Market.advance(world,row.due);
  assert.equal(a.bank,50000-row.ask);
  assert.equal(c.actor.gold,500000);
  const payment=perform(context(world,0,'bookseller',2),'collect');
  assert.equal(payment.amount,39050);
  assert.equal(c.actor.gold,539050);
  assert.equal(Market.pending(world,c.actor.uid),false);
  assert.equal(Market.funds(state,1),4000+row.ask-row.bid);
  assert.equal(Market.valid(state),true);
  Market.advance(world,10000000);
  assert.equal(a.bank,50000-row.ask);
});
test('withdraw, short bank and competing hero buy are mutually exclusive, even with a full pack',()=>{
  for(const end of ['withdraw','no funds','bought']){
    const world=fixture(), c=context(world,0,'monastery'), buyer=context(world,1,'bookseller');
    const item=Rewards.item('level',{id:'scroll-60',tier:2});
    c.actor.inv.push(item);
    const patron=world.adventurers.people[0];
    patron.bank=80000;
    perform(c,'consign');
    const row=world.worldMarket.stock['1:scroll'];
    if(end==='bought'){
      assert.equal(perform(buyer,'buy').amount,row.ask);
      assert.equal(buyer.actor.inv[0].id,item.id);
      assert.equal(buyer.actor.progression,undefined);
      assert.equal(perform(c,'collect').amount,row.bid);
      const original=require('../continuity/data.cjs').account().worlds[0].slots[0];
      const read=Levels.quote(original,{type:'unlock-cap',item:buyer.actor.inv[0]});
      assert.equal(read.ok,false,'buying a higher tier must not unlock it');
    }else{
      if(end==='no funds'){
        patron.bank=0;
        Market.advance(world,row.due);
        assert.equal(c.actor.gold,500000);
        assert.equal(Market.pending(world,c.actor.uid),true);
      }
      const action=end==='withdraw'?'withdraw':'return';
      const ticket=select(c,action);
      assert.ok(Counter.apply({...c,fits:()=>false},ticket).reason);
      Counter.apply(c,ticket);
      assert.deepEqual(c.actor.inv,[item]);
      assert.equal(c.actor.gold,500000);
      assert.equal(Market.pending(world,c.actor.uid),false);
    }
    Market.advance(world,row.due);
    assert.equal(patron.bank,end==='no funds'?0:80000);
    assert.equal(Market.valid(world.worldMarket),true);
  }
});
test('one physical first or spare scroll at a time, charter shadow protected and paid basis retained across towns',()=>{
  const page=pages.find(p=>p.book==='craft'&&!p.rare);
  for(const known of [false,true]){
    const world=fixture(), c=context(world,0,'bookseller'), b=context(world,1,'bookseller');
    if(known)c.actor.pages[page.id]=1;
    c.actor.scr[page.id]=known?2:1;
    assert.equal(Counter.choices({...c,chartered:()=>2}).length,0);
    perform(c,'sell');
    assert.equal(!!c.actor.pages[page.id],known);
    assert.equal(c.actor.scr[page.id]||0,known?1:0);
    const {amount}=perform(b,'buy');
    assert.equal(b.actor.scr[page.id],1);
    assert.equal(b.actor.pages[page.id],undefined);
    b.actor.pages[page.id]=1;
    const sold=perform(context(world,1,'bookseller',7),'sell');
    assert.ok(sold.amount<=Math.floor(.75*amount));
    assert.equal(b.actor.pages[page.id],1);
    assert.equal(b.actor.scr[page.id],undefined);
  }
});
test('the dealer recognizes only documented collectibles and never transfers ownership credit',()=>{
  const world=fixture(), c=context(world,0,'jeweler');
  const find=CreatureLoot.dungeonFinds.find(f=>f.kind==='trophy');
  const item={id:'ornament',huntFind:find.id,slot:'relic',trophy:true,name:find.name,
    stats:{},rarity:find.rarity,tier:find.tier,ic:'gem'};
  assert.ok(Weight.measureMg({store:'inv',value:item}));
  c.actor.inv.push(item);
  assert.match(Counter.choices(c)[0].reason,/fund/);
  world.adventurers.people[0].bank=9999;
  c.actor.huntFinds={[find.id]:true};
  perform(c,'consign');
  const b=context(world,1,'jeweler');
  perform(b,'buy');
  assert.equal(b.actor.huntFinds,undefined);
  assert.equal(c.actor.huntFinds[find.id],true);
  assert.equal(b.actor.inv[0].id,item.id);
  assert.equal(Counter.choices({...b,role:'bookseller'}).length,0);
  assert.equal(Appraise.inventory({...item,huntFind:'personal'},find),null);
});
test('named reference prices follow actual stats, substitute prices and condition, independent of the house',()=>{
  for(const [r,stat,bid] of [[3,51,1075],[6,65,645],[7,51,675]]){
    const lot=inventory(named(r));
    lot.item.stats.dmg=stat;
    const stock=reference(lot,8);
    const value=Appraise.price(lot,stock,worth(lot.item));
    assert.equal(value.bid,bid);
    assert.equal(value.ask,Math.round(bid*1.2));
    lot.item.houseGoods={'mount-masterwork':100};
    assert.equal(Appraise.price(lot,stock,worth(lot.item)).bid,bid);
    stock.find(r=>r.line==='featured').item.stats.dmg=100;
    assert.ok(Appraise.price(lot,stock,worth(lot.item)).bid<bid);
    Object.assign(lot.item,{durability:1,maxDurability:2});
    assert.ok(Appraise.price(lot,stock,worth(lot.item)).bid<bid/2);
  }
});

test('moving an unused bought stack into a home carries its cost and cannot transfer a charter claim',()=>{
  const Housing=require(sourcePath('housing_furnishings'));
  const world=fixture(), a=world.slots[0], b=world.slots[1];
  a.marketCosts={'scr:c1':{count:1,basis:9},'prepared:prepared':{count:2,basis:10}};
  a.scr.c1=2;
  a.prepared=2;
  a.boats={starterCharters:{0:{owner:a.uid,scrolls:{c1:[{source:'charter'}]}}}};
  const page={store:'scr',key:'c1'};
  assert.equal(Housing.take(a,page,2),null);
  const payload=Housing.take(a,page,1);
  assert.equal(a.scr.c1,1);
  assert.equal(a.marketCosts['scr:c1'],undefined);
  assert.ok(Housing.receive(b,clone(payload),100));
  assert.deepEqual(b.marketCosts['scr:c1'],{count:1,basis:9});
  const prepared=Housing.take(a,{store:'prepared'},1);
  assert.ok(Housing.receive(b,clone(prepared),100));
  assert.equal(a.marketCosts['prepared:prepared'].count,1);
  assert.equal(b.marketCosts['prepared:prepared'].count,1);
  assert.equal(Counter.choices(context(world,1,'bookseller')).find(x=>x.row.lot.store==='prepared').amount,7);
  assert.equal(Housing.receive(b,{...prepared,marketCost:{count:5,basis:10}},100),false);
});

test('separate counters cannot pledge the same money, and a missed sale returns the exact item',()=>{
  const world=fixture(), actor=world.slots[0], sponsor=world.adventurers.people[0];
  sponsor.bank=47000;
  actor.inv.push(Rewards.item('level',{id:'mastery-volume'}));
  perform(context(world,0,'bookseller'),'consign');
  const trophy=CreatureLoot.dungeonFinds.find(x=>x.kind==='trophy');
  actor.inv.push({id:'badge',name:trophy.name,trophy:true,huntFind:trophy.id,slot:'relic'});
  const dealer=context(world,0,'jeweler');
  assert.match(Counter.choices(dealer)[0].reason,/fund/);
  perform(context(world,0,'monastery'),'withdraw');
  perform(dealer,'consign');
  const outstanding=world.worldMarket.stock['1:collectible'];
  assert.equal(sponsor.bank,47000);
  sponsor.hp=0;
  Market.advance(world,outstanding.due);
  assert.equal(sponsor.bank,47000);
  assert.deepEqual(world.worldMarket.claims[outstanding.serial].lot.item,outstanding.lot.item);
});

test('every town runs its own finite reserve, with no day reset, and settlement conserves its cash',()=>{
  const world=fixture();
  for(let town=1;town<=8;town++){
    const c=context(world,0,'bookseller',town);
    c.actor.gscr=56;
    for(let i=0;i<53;i++){
      perform(c,'sell');
      const row=world.worldMarket.stock[town+':scroll'];
      assert.ok(row.due>row.start&&row.due-row.start<=8*3600000);
      Market.advance(world,row.due-row.start);
    }
    assert.equal(Market.funds(world.worldMarket,town),25);
    assert.equal(Counter.choices(c).some(o=>o.action==='sell'),false);
  }
  const ledger=world.worldMarket;
  assert.equal(ledger.totals.advances,53*75*8);
  assert.equal(ledger.totals.advances,ledger.totals.unrecovered);
  assert.equal(ledger.totals.patronSpend,0);
  assert.equal(ledger.history.length,64);
  assert.equal(Market.valid(ledger),true);
  const broken=clone(world);
  broken.worldMarket.funds[8]=-1;
  assert.equal(Market.read(broken),null);
  assert.equal(Counter.choices(context(broken,0,'bookseller',8)).length,0);
});
