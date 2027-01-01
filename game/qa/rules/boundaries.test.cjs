'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const Worlds = require('../../src/character_worlds');
const Levels = require('../../src/character_levels');
const rewards = require('../../src/advancement_rewards');

test('a kill keeps the authored base XP through the entire level schedule',()=>{
  for(const [key,xp] of [['b101@1',6],['b202@2',7],['dungeon:2:b202@2',9],['b804@8',74],['elite:b804@8',100]]){
    for(const {level} of Levels.table){
      assert.equal(rewards.pacedXP(rewards.killXP(90,key),level,'kill'),xp);
    }
  }
  assert.ok(rewards.killXP(90,'b804@8')>rewards.killXP(90,'b801@8'));
  assert.equal(rewards.killXP(NaN,'b804@8'),0);
  assert.equal(rewards.killXP(20,'constructor'),12);
});
const Housing = require(sourcePath('housing_furnishings'));
const Clock = require('../../src/world_calendar');
const Battle = require('../../src/battle_rules');
const Trade = require(sourcePath('menu_trade'));
const Inventory = require(sourcePath('inventory_presentation'));

test('all level costs, thresholds and ceilings match the approved progression schedule', () => {
  const {columns,rows} = require('./reference/approved-table.json');
  assert.equal(rows.length,70);
  assert.deepEqual(Levels.table.map(row=>columns.map(key=>row[key])),rows);
});

test('single-world imports keep slots, ownership and belongings through another save', () => {
  for (const v of [6,7,8]) {
    const slots = [{uid:'first',gold:41}, null, null, null, {uid:'last',gold:91}];
    const homes = [{id:'cottage',owner:'last',chest:[{id:'rod'}]}];
    const legacy = {v,cur:4,main:0,slots,homes};
    const loaded = Worlds.normalize(structuredClone(legacy));
    assert.deepEqual(loaded.slots, slots);
    assert.equal(loaded.cur,4);
    assert.equal(loaded.main,0);
    assert.equal(loaded.world,0);
    loaded.slots[4].gold++;
    const restored = Worlds.normalize(JSON.parse(JSON.stringify(loaded)));
    assert.equal(restored.slots[4].gold,92);
    assert.equal(restored.slots[0].gold,41);
    assert.deepEqual(restored.homes,homes);
    assert.ok(Worlds.select(restored,2));
    assert.ok(restored.slots.every(slot=>slot===null));
    assert.deepEqual(restored.homes,[]);
  }
});

test('household inventory rejects stale, equipped, oversized or duplicate transfers', () => {
  const sword = {id:'sword-1',name:'Brass sword'};
  const source = {inv:[sword],eq:{weapon:sword.id},pscr:[{id:'new'}],houseGoods:{desk:1}};
  const destination = {houseGoods:{chair:59},farmGoods:{'crop:oats':5}};
  const item = {store:'inv',key:sword.id};
  assert.equal(Housing.take(source,item,1),null);
  assert.equal(Housing.take(source,{store:'pscr',index:0,signature:'stale'},1),null);
  assert.deepEqual(source.pscr,[{id:'new'}]);
  source.eq = {};
  const payload = Housing.take(source,item,1);
  assert.equal(Housing.receive(destination,payload),true);
  assert.equal(Housing.receive(destination,payload),false);
  assert.deepEqual(destination.inv,[sword]);
  assert.deepEqual(source.inv,[]);
  const desk = {store:'houseGoods',key:'desk'};
  for (const n of [0,-1,1.5,2,NaN,Infinity]) assert.equal(Housing.take(source,desk,n),null);
  const last = Housing.take(source,desk,1);
  assert.deepEqual(source.houseGoods,{});
  assert.equal(Housing.receive(destination,last),true);
  assert.equal(Housing.receive(destination,last),false);
  assert.equal(Housing.receive(destination,{store:'farmGoods',key:'crop:oats',quantity:1},5),false);
  assert.equal(destination.houseGoods.desk,1);
  assert.equal(destination.farmGoods['crop:oats'],5);
  const deskItems = [{id:'cup',transform:{parent:'tray'}},{id:'tray',transform:{parent:'desk'}},
    {id:'desk',owner:'anne'},{id:'lamp',owner:'jo'}];
  assert.deepEqual(Housing.linked(deskItems,'desk').map(p=>p.id).sort(),['cup','desk','tray']);
  assert.equal(Housing.editableBy(deskItems[2],'jo'),false);
});

test('reusable mounts preserve one exact item, protection, provenance and household ownership',()=>{
  const rack={id:'r',owner:'a',shape:'rack',payload:{store:'houseGoods',key:'mount-weapon-0',quantity:1},
    transform:{kind:'wall',floor:1,x:1,y:1,turn:0}};
  const hero={uid:'a',inv:[],eq:{}};
  const original={slot:'weapon',id:'s',name:'Saber',stats:{atk:8},ins:true,stolen:true,shopBasis:73,magic:'storm'};
  hero.inv=[structuredClone(original),{...original,id:'other'},{id:'chest',slot:'armor'}];
  const home=Housing.withPieces({},[rack]);
  assert.deepEqual(Housing.stock(2).filter(row=>row.key.startsWith('mount-')).map(row=>row.price),
    [500,1500,2500,5000,5000,10000]);
  assert.deepEqual(Housing.mountOptions({...hero,uid:'b'},home,1,'r'),[]);
  assert.deepEqual(Housing.mountOptions(hero,home,0,'r'),[]);
  const choices=Housing.mountOptions(hero,home,1,'r');
  assert.equal(choices.length,2);
  hero.eq.weapon='s';
  assert.equal(Housing.fit(hero,home,1,'r',choices[0].id,'p'),null);
  hero.eq={};
  const displayed=JSON.parse(JSON.stringify(Housing.fit(hero,home,1,'r',choices[0].id,'p')));
  assert.equal(hero.inv.length,2);
  assert.equal(Housing.fit(hero,displayed,1,'r',choices[1].id,'stale'),null);
  const group=Housing.linked(Housing.pieces(displayed),'r');
  assert.equal(group.length,2);
  assert.deepEqual(group[1].payload.value,original);
  while(hero.inv.length<60)hero.inv.push({id:'f-'+hero.inv.length});
  assert.equal(Housing.receive(hero,group[1].payload),false);
  const swap=Housing.mountOptions(hero,displayed,1,'r')[0];
  const moved=Housing.fit(hero,displayed,1,'r',swap.id,'next');
  assert.deepEqual(hero.inv.at(-1),original);
  assert.equal(hero.inv.length,60);
  assert.equal(Housing.pieces(moved)[1].payload.value.id,'other');
  assert.equal(Housing.pieces(moved).length,2);
});

test('retail source filters keep stock, seller offers and settlement separate',()=>{
  const filter=Trade.stockFilters(), entry={instanceId:9};
  const rows=[{id:'scroll'}, {id:'common',traded:true}, {id:'gem',traded:true}, {id:'withdraw',forSale:true}];
  const model={rows,actions:[{id:'select-all'}]};
  const ids=()=>filter.view(entry,model).rows.map(row=>row.id);
  assert.deepEqual(ids(),rows.map(row=>row.id));
  assert.equal(filter.set(entry,'rare').status,'rejected');
  assert.equal(filter.set(entry,'traded',true).status,'rejected');
  assert.deepEqual(ids(),rows.map(row=>row.id));
  filter.set(entry,'shop');
  assert.deepEqual(ids(),['scroll']);
  filter.set(entry,'traded');
  assert.deepEqual(ids(),['common','gem']);
  const view=filter.view(entry,model);
  assert(!view.actions.some(action=>action.id==='select-all'));
  assert.equal(view.actions.find(action=>action.pressed).label,'Traded Goods');
  assert.equal(filter.view({instanceId:10},model).rows.length,4);
  filter.discard(entry);
  assert.deepEqual(ids(),rows.map(row=>row.id));
});

test('trade quotes reject unsafe numbers, duplicate lines, stale prices and changed buyers', async () => {
  const scope = {actor:'anne',world:1,session:1,vendor:'mill',direction:'buy',wallet:'gold',inventory:'pack',day:1,balance:27};
  const current = {...scope};
  const goods = {id:'oats',label:'Oats',max:20,price:5,enabled:true};
  const line = {id:'oats',quantity:2};
  for (const quantity of [0,-1,NaN,1.2,21,Infinity,Number.MAX_SAFE_INTEGER+1]) {
    assert.equal(Trade.quote(scope,[goods],[{...line,quantity}]).status,'rejected');
  }
  assert.equal(Trade.quote(scope,[goods],[line,line]).status,'rejected');
  assert.equal(Trade.quote({...scope,direction:'sell',balance:Number.MAX_SAFE_INTEGER},[goods],[line]).status,'rejected');
  assert.equal(Trade.quote(scope,[{...goods,priceDivisor:0}],[line]).status,'rejected');
  const trade = Trade.create({
    readContext:()=>current,
    listOffers:()=>[goods],
    commit:prepare=>({status:prepare().status==='quoted'?'committed':'rejected'})
  },scope);
  assert.equal(trade.change('max','oats').status,'updated');
  assert.equal(trade.snapshot().selected[0].quantity,5);
  goods.price = 4;
  assert.equal((await trade.submit()).status,'rejected');
  assert.equal(trade.change('review','oats').status,'updated');
  for (const key of ['actor','world','session','vendor','wallet','inventory','day']) {
    current[key] = 'changed';
    assert.equal((await trade.submit()).status,'rejected',key);
    current[key] = scope[key];
  }
  const paid = await trade.submit();
  assert.equal(paid.status,'committed');
  assert.equal(paid.receipt.balance,7);
  assert.equal((await trade.submit()).status,'rejected');
});

test('inventory markup retains the last unit, maximum selection, accessible reasons and row commands', () => {
  const command = {action:'transfer',data:{id:'key-2'}};
  const item = {name:'Key',quantity:2,rarity:'rare',command,actionLabel:'Take'};
  const grid = Inventory.slotGrid([item],{chest:true});
  assert.match(grid,/class="lb-grid"/);
  assert.match(grid,/class="lb-cell rar-rare"/);
  assert.match(grid,/data-a="transfer"/);
  assert.match(grid,/data-id="key-2"/);
  assert.match(grid,/×2/);
  const list = Inventory.compactList([{...item,quantity:1,quantityInput:{id:'qty',max:1}}]);
  assert.match(list,/class="good"/);
  assert.match(list,/inventory-quantity/);
  assert.match(list,/max="1"/);
  assert.match(list,/data-a="transfer"/);
  assert.match(Inventory.quantityChooser({max:9,value:9}),/value="9"/);
  const disabled = Inventory.merchantRows([{...item,disabled:true,reason:'Pack full'}]);
  assert.match(disabled,/aria-label="[^"]*Pack full"/);
  assert.match(disabled,/class="inventory-reason">Pack full</);
  assert.match(disabled,/ disabled/);
});

test('combat cycles, hit caps, shield training, ward and mana drain retain distinct effects', () => {
  assert.ok(Battle.enemyHit(15,50)>Battle.enemyHit(75,50));
  assert.equal(Battle.rankAccuracy(20,55,2),0);
  assert.equal(Battle.health(8,1,true),78);
  assert.equal(Battle.ward(0),.5);
  assert.equal(Battle.ward(120),.7);
  assert.equal(Battle.guard({shield:true,parrying:100,tactics:0}).physical,.65);
  assert.equal(Battle.guard({shield:false,parrying:100,tactics:0}).physical,.5);
  assert.equal(Battle.intent({role:'caster',circle:8},1).manaDrain,11);
  assert.equal(Battle.intent({role:'caster',circle:1},1).manaDrain,4);
  const cycle = ['attack','heavy-blow','guarded-strike'];
  for (let round=0;round<12;round++) assert.equal(Battle.intent({boss:true},round).id,cycle[round%3]);
});

test('stale sleep cannot rewind time, same-phase sleep advances, debt and year boundaries hold', () => {
  const calendar = Clock.fresh(101);
  const same = Clock.sleepPreview(calendar,'dawn');
  assert.ok(same.skipMs>80*Clock.MINUTE);
  const next = Clock.sleepPreview(calendar,'day');
  assert.equal(next.nextDebtMs,45*Clock.MINUTE);
  const start = calendar.elapsedMs;
  Clock.advance(calendar,1);
  assert.equal(Clock.sleepCommit(calendar,next),false);
  assert.equal(calendar.elapsedMs,start+1);
  assert.equal(Clock.sleepCommit(calendar,Clock.sleepPreview(calendar,'day')),true);
  Clock.advance(calendar,1000,500);
  assert.equal(calendar.sleepDebtMs,45*Clock.MINUTE-500);
  assert.equal(Clock.snapshot({elapsedMs:40*Clock.DAY-1}).year,1);
  assert.equal(Clock.snapshot({elapsedMs:40*Clock.DAY}).year,2);
});

const TownTrade = require(sourcePath('town_trade'));
const Equipment = require(sourcePath('equipment_rules'));
const Mass = require(sourcePath('item_mass'));
const Content = require(sourcePath('quests'));
function tradeFactory() {
  const code = require('node:fs').readFileSync(sourcePath('game'),'utf8');
  const gear = code.slice(code.indexOf('  const SLOTS ='),code.indexOf('  // The watch uses'));
  return require('node:vm').runInNewContext(gear+'\n({makeItem,variants:WV})',{EquipmentRules:Equipment});
}

test('all public patterns use real fits, grades, masses and matching shared offers',()=>{
  const factory = tradeFactory();
  const weapons = [40,75,110,150,210,275,345,435];
  const featured = [70,135,200,270,380,495,620,785];
  const jewels = [55,95,140,195,270,360,455,575];
  const art={ArtData:{},require:require('node:module').createRequire(sourcePath('character_identity'))};
  for(const file of ['artpaintedgear','artreviewedarmory','painted_gear','character_identity'])
    require('node:vm').runInNewContext(require('node:fs').readFileSync(sourcePath(file),'utf8'),art);
  const identity=require('node:vm').runInNewContext('CharacterIdentity',art);
  const shapes = new Map();
  const armor = [
    [30,40,0,0,25,15,10,45,30,60],[60,75,95,0,45,30,25,80,55,110],
    [90,110,140,0,65,45,35,120,80,160],[120,150,190,225,90,60,45,160,110,215],
    [170,210,265,315,125,85,65,225,150,300],[220,275,345,415,165,110,85,295,200,395],
    [275,345,430,520,205,140,105,375,250,495],[350,435,545,655,260,175,130,470,315,625]
  ];
  for (let town=1; town<=8; town++) for (let day=0; day<4; day++) {
    const stock=role=>TownTrade.forge(town,role,day,false,factory);
    const arms = stock('weaponsmith'), protection = stock('armorer');
    assert.deepEqual(arms.map(row=>row.price),[20,20,20,20,...Array(6).fill(weapons[town-1]),featured[town-1]]);
    const blades=arms.filter(row=>row.line==='regional'&&row.item.w==='swords').map(row=>row.item.v);
    assert.equal(blades.filter(v=>v<=2).length,1);
    assert.equal(blades.filter(v=>v===3||v===4).length,1);
    assert.equal(blades.filter(v=>v===5||v===6).length,1);
    assert.deepEqual(arms.slice(0,4).map(row=>row.item.w),['swords','fencing','archery','magery']);
    assert.equal(arms[2].name,'Ash short bow');
    const [robe,jerkin,mail,plate,off,head,hands,shield,cloak,scholar]=armor[town-1];
    assert.deepEqual(protection.map(row=>row.price),[20,25,15,15,10,8,8,10,
      robe,jerkin,mail,plate,off,off,head,hands,hands,head,[featured[town-1],shield,cloak,scholar][day]].filter(Boolean));
    assert.equal(protection.find(row=>row.id==='basic-gloves').price,8);
    assert.equal(protection.some(row=>row.id==='regional-mail'),town>=2);
    assert.equal(protection.some(row=>row.id==='regional-plate'),town>=4);
    const jewel = TownTrade.jewelry(town,day);
    assert.deepEqual(jewel.map(row=>row.price),[...Array(6).fill(jewels[town-1]),2*jewels[town-1]]);
    assert.equal(jewel.at(-1).item.slot,day%2?'charm':'ring');
    assert.deepEqual(Object.values(jewel.at(-1).item.stats),[Math.ceil(town/2),1]);
    const full = [...arms,...protection,...jewel];
    assert.equal(new Set(full.map(row=>row.id)).size,full.length);
    assert.equal(full.filter(row=>row.pool).length,3);
    for (const row of full) {
      const item=row.item;
      assert.ok(Mass.measureMg({store:'inv',value:item})>0,item.name);
      assert.equal(item.shopBasis,row.price);
      const fit=identity.item(item);
      assert.match(fit,/^gear\//,item.name);
      if(item.slot==='weapon')assert.equal(fit,'gear/w'+item.v);
      if(row.id.endsWith('-book'))assert.equal(fit,'gear/off-book');
      if(row.id.endsWith('-tower'))assert.equal(fit,'gear/shield-tower');
      if (!item.equipment) continue;
      assert.equal(item.equipment.quality,row.pool?'exceptional':row.line==='regional'&&[2,5,7].includes(town)?'fine':'standard');
      assert.deepEqual(item.stats,Equipment.breakdown(item).total);
      const level=require(sourcePath('advancement_rewards')).equipLevel(item,Equipment.materialOf(item));
      assert.equal(level,row.line==='basic'?1:town===8?32:town>=6?20:1);
      const bonuses=shapes.get(row.name)||new Map();
      for (const [price,value] of bonuses) if (row.price!==price)
        assert.ok((row.price-price)*((item.stats.dmg||item.stats.def)-value)>0,row.name);
      bonuses.set(row.price,item.stats.dmg||item.stats.def);
      shapes.set(row.name,bonuses);
      const basic=full.find(other=>other.id.startsWith('basic-')&&other.name===row.name);
      if (basic && basic!==row) assert.notDeepEqual(item.stats,basic.item.stats);
    }
    for (const role of ['weaponsmith','armorer','clothier','fletcher']) {
      for(const row of TownTrade.forge(town,role,day,true,factory)) {
        assert.deepEqual(row,full.find(other=>other.id===row.id));
      }
    }
  }
  assert.equal(TownTrade.forge(9,'weaponsmith',1,false,factory).length,4);
  assert.equal(TownTrade.forge(9,'armorer',1,false,factory).length,8);
  assert.deepEqual(TownTrade.jewelry(9,1),[]);
});

test('local stock follows the civil day, survives rollback and cannot be repurchased through another counter',()=>{
  for(const date of [new Date(2026,2,8),new Date(2026,10,1),new Date(2026,11,31)]) {
    const tomorrow=new Date(date);
    tomorrow.setDate(date.getDate()+1);
    date.setHours(23,59,59);
    assert.equal(TownTrade.day(tomorrow)-TownTrade.day(date),1);
  }
  const actor={gold:1500};
  const stock=(role,town=1,date=30,room=5000000)=>TownTrade.supplyRows(actor,town,date,
    TownTrade.goods(town,role,Content.FOOD,Content.MATS,false,Content.SETTLE[role]),room,Mass);
  const buy=(order,space=5000000)=>TownTrade.supply(actor,1,30,stock('provisioner'),order,space);
  const pack={id:'daily-pack',price:10,quantity:1};
  for(const line of [{...pack,id:'invalid'},{...pack,price:1},{...pack,quantity:2},{...pack,quantity:-1}]) {
    assert.equal(buy({lines:[line],balance:1500-line.price*line.quantity}),false);
    assert.deepEqual(actor,{gold:1500});
  }
  assert.equal(buy({lines:[pack],balance:1490},1000),false);
  assert.equal(buy({lines:[pack],balance:1490}),true);
  assert.deepEqual(actor.food,{loaf:2,apple:1});
  assert.equal(buy({lines:[pack],balance:1480}),false);
  const key=stock('bookseller')[0];
  assert.equal(TownTrade.supply(actor,1,30,[key],{lines:[{id:key.id,price:22,quantity:1}],balance:1468},5000000),true);
  assert.equal(actor.hints,1);
  assert.equal(stock('hermit').find(row=>row.pool==='key').max,0);
  assert.equal(stock('tinker').find(row=>row.pool==='key').max,0);
  assert.equal(stock('bookseller',2)[0].max,1);
  assert.equal(stock('bookseller',1,31)[0].max,1);
  const jewel={id:'featured',pool:'jewel',quantity:1,price:110};
  assert.ok(TownTrade.record(actor,1,30,[jewel]));
  assert.ok(TownTrade.record(actor,1,31,[jewel]));
  const restored=JSON.parse(JSON.stringify(actor));
  assert.equal(TownTrade.record(restored,1,30,[jewel]),false);
  assert.equal(TownTrade.sold(restored,1,30,'pack'),true);
  assert.equal(TownTrade.sold(restored,1,30,'key'),true);
  assert.equal(TownTrade.sold({},1,30,'key'),false);
  const fish=stock('fishmonger')[0];
  assert.ok(TownTrade.supply(actor,1,30,[fish],{lines:[{id:fish.id,price:5,quantity:1}],balance:1463},5000000));
  assert.equal(actor.food.fish,undefined);
  assert.equal(actor.food['retail-fish'],1);
  assert.equal(TownTrade.accepts('armorer',{slot:'weapon'}),false);
  assert.equal(TownTrade.accepts('weaponsmith',{slot:'weapon'}),true);
  for(const reason of ['unique','trophy','charter','stolen','reserved','fieldTool']) {
    assert.equal(TownTrade.accepts('provisioner',{[reason]:true}),false);
  }
  assert.equal(TownTrade.accepts('wayfarer',{shopBasis:0}),false);
});

test('regional suppliers share regular prices and distinguish provisions from landed catches',()=>{
  const regional=[
    [[2,5,9,4,5,6,10],12,14,18,5],[[3,7,13,6,20,12,14],17,20,26,20],
    [[4,10,17,8,18,20],23,27,34,15],[[5,12,21,9,9,24,25],28,33,42,9],
    [[6,14,25,11,42,30,29],34,39,50,17],[[7,16,29,13,26,36,33],39,46,59,26],
    [[7,19,33,15,67,42,38],44,52,67,56],[[8,21,37,17,58,48,43],50,58,75,58]
  ];
  const factory=tradeFactory();
  for(const [index,[prices,herbs,fine,pie,meal]] of regional.entries()){
    const r=index+1;
    const stock=role=>TownTrade.goods(r,role,Content.FOOD,Content.MATS,false,Content.SETTLE[role]);
    const amounts=role=>stock(role).map(row=>row.price);
    assert.deepEqual(amounts('provisioner'),prices);
    assert.deepEqual(amounts('healer'),[3*r,7*r,herbs]);
    assert.deepEqual(amounts('apothecary'),amounts('healer'));
    assert.deepEqual(amounts('fishmonger'),[prices[1],fine]);
    assert.deepEqual(amounts('innkeeper'),[prices[1],prices[3],pie,meal]);
    assert.deepEqual(amounts('stallkeeper'),[prices[0],prices[1],3*r]);
    assert.deepEqual(amounts('wayfarer'),[8*r,3*r]);
    assert.deepEqual(amounts('tinker'),[prices[0],22*r]);
    for(const role of ['provisioner','innkeeper','fishmonger',...Object.keys(Content.SETTLE)])
      for(const row of stock(role))for(const part of row.parts){
        assert.ok(Mass.measureMg(part,part.n)>0,row.name);
        if(part.store==='food')assert.ok(!['meat','fish','bigfish','marshpike'].includes(part.key));
      }
    for(const [role,expected] of [['trapper',[20]],['shepherd',[10]],['miner',[20]],['tinker',[8,8]]])
      assert.deepEqual(TownTrade.forge(r,role,0,false,factory).map(row=>row.price),expected);
  }
});
