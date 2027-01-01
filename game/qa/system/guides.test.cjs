'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const guides=require('../guides.cjs');
const vendors=require('../guide-vendors.cjs');
const dialogue=require('../dialogue-review.cjs');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../../..',f),'utf8');
const folder='game/docs/guides/';
const files=new Set([folder+'README.md',...guides.names.map(n=>folder+n+'.md')]);

test('Every guide has one copyable checklist, a worked example and current ownership',()=>{
  guides.catalog(files,read);
  assert.throws(()=>guides.catalog(new Set([...files,folder+'extra.md']),read),/Unregistered/);
  const replace=(from,to)=>f=>read(f).replace(from,to);
  assert.throws(()=>guides.catalog(files,replace('## Worked example','## Missing')),/section/);
  assert.throws(()=>guides.catalog(files,replace('\x60\x60\x60text','\x60\x60\x60js')),/checklist/);
  assert.throws(()=>guides.catalog(files,replace('](menus.md)','](lost.md)')),/Catalog/);
  assert.throws(()=>guides.print(['../private'],read),/Unknown guide/);
  const copy=guides.print(guides.names,read);
  assert.equal(copy.split('Existing template <').length-1,8);
  for(const name of guides.names)assert(copy.includes(folder+name+'.md'));
});

test('Field inspection and fixture changes point to the matching examples',()=>{
  for(const [file,guide] of [['interface/menu_quickbar.js','menus'],['menu_activity_loot.js','menus'],['scene_estates.js','assets']]){
    const example='game/src/'+file;
    assert.deepEqual(guides.suggest([example]),[{guide,example,reason:''}]);
  }
});

test('Release choices must identify a linked example and explain why it fits',()=>{
  const stall='game/src/interface/menu_market.js';
  const files=new Set([stall,'game/src/unrelated.js',folder+'README.md']);
  const choice={guide:'menus',example:stall,reason:'Shop sells from stock and reviews a basket of goods.'};
  const check=rows=>guides.choices(rows,files,read);
  check([choice]);
  assert.throws(()=>check([{...choice,reason:'Unclear which shop to use'}]),/decision/);
  assert.throws(()=>check([{...choice,example:folder+'README.md'}]),/reference/);
  assert.throws(()=>guides.choices([{...choice,guide:'none',example:''}],files,read,[stall]),/menus template/);
  assert.throws(()=>check(undefined),/Ask Casey/);
  const draft=guides.suggest([stall,'game/src/interface/menu_market_host.js','game/src/equipment_rules.js']);
  assert.deepEqual(draft.map(row=>row.guide),['menus','equipment']);
  assert.throws(()=>check([draft[0]]),/decision/);
  assert.throws(()=>guides.choices([choice],files,read,['game/src/painted_gear.js']),/assets template/);
  guides.choices([choice],files,read,[stall]);
  check([{guide:'none',example:'',reason:'Only the offline worker recovery logic changed.'}]);
  for(const rows of [[],[choice,choice],[{...choice,guide:'unknown'}],[{...choice,reason:'TBD'}],
    [{...choice,example:'game/src/removed.js'}],[{...choice,example:'game/src/unrelated.js'}],
    [{...choice,guide:'none',example:''},choice]])assert.throws(()=>check(rows));
});

test('Dialogue drafts distinguish scripted scenes, shared hosts and unrelated files',()=>{
  const mixed={paths:['game/src/game.js']},other={templates:[{guide:'none'}]};
  const example='game/src/pilgrimage_campaign_scenes.js';
  const draft=guides.suggest([example,'game/src/town_dialogue.js','game/src/town_quests.js']);
  assert.deepEqual(draft.map(t=>t.guide),['dialogue','quests']);
  assert.equal(guides.suggest(['game/src/story/new_dialogue.js'])[0].guide,'dialogue');
  assert.throws(()=>guides.choices(other.templates,new Set(),read,[example]),/dialogue template/);
  const shared=guides.suggest([...mixed.paths,'game/src/town_quests.js'],true);
  assert.deepEqual(shared.map(t=>t.guide),['quests','dialogue']);
  const impact=dialogue.draft(mixed,other.templates,read).dialogue;
  assert.equal(impact.unaffected,'');
  assert.match(impact.revision,/^[a-f0-9]{64}$/);
  assert.throws(()=>dialogue.check(mixed,other,read),/impact/);
  const noSpeech={...other,dialogue:{...impact,unaffected:'Only the movement speed calculation changed.'}};
  dialogue.check(mixed,noSpeech,read);
  assert.throws(()=>dialogue.check({...mixed,inputs:'changed'},noSpeech,read),/Recheck/);
  assert.throws(()=>dialogue.check(mixed,{...other,dialogue:{...impact,unaffected:'TODO explain this'}},read),/impact/);
  assert.throws(()=>dialogue.check(mixed,{...noSpeech,templates:draft},read),/independent/);
  assert.deepEqual(dialogue.draft({paths:['game/art/']},other.templates,read),{});
  dialogue.check({paths:['game/art/']},other,read);
});

test('An independent agent must clear the current script with new coverage and play evidence',()=>{
  const paths=['game/src/pilgrimage_campaign_text.js'];
  const diff={paths,live:'a'.repeat(40),inputs:'b'.repeat(64)};
  const templates=guides.suggest(paths);
  const coverage='Tallyport landing, both walk routes and a return to the chosen reply.';
  const lookup=(file,old)=>file.endsWith('STORY_COVERAGE.md')?(old?'Earlier scene':coverage):read(file);
  const draft=dialogue.draft(diff,templates,lookup).dialogue;
  assert.match(draft.revision,/^[a-f0-9]{64}$/);
  const approved={...draft,writers:['writer-a','writer-b'],reviewer:'reader-c',verdict:'approved',
    authority:'routine',coverage,reading:'Tamsin offers to lead. Both answers preserve the player’s choice.',
    play:'WebKit chose alone and desktop chose together. Reopening retained both answers.'};
  const check=(edits={},scope=diff,source=lookup)=>dialogue.check(scope,{templates,dialogue:{...approved,...edits}},source);
  check();
  check({authority:'confirmed'});
  check({}, { ...diff, paths:['game/src/game.js'] });
  const reflow=(f,old)=>old&&f.endsWith('STORY_COVERAGE.md')?coverage.replace('both walk','both\n  walk'):lookup(f,old);
  assert.throws(()=>check({},diff,reflow),/new scene/);
  assert.throws(()=>check({}, {...diff,inputs:'c'.repeat(64)}),/Stale/);
  assert.throws(()=>check({}, {...diff,live:'c'.repeat(40)}),/Stale/);
  assert.throws(()=>check({},diff,(f,old)=>f.endsWith('STORY_BIBLE.md')?'Changed canon':lookup(f,old)),/Stale/);
  assert.throws(()=>check({},diff,f=>lookup(f,false)),/new scene/);
  for(const edits of [draft,{writers:[]},{writers:['writer-a','writer-a']},{reviewer:''},
    {reviewer:'writer-b'},{reviewer:'Writer-B'},{reviewer:'writer-b '},{verdict:'changes-requested'},
    {authority:'pending'},{reading:'TODO read again'},{play:''},{play:approved.reading},
    {coverage:'An invented route which is missing.'},{unaffected:'Only a single reply changed.'}]){
    assert.throws(()=>check(edits));
  }
});

test('Vendor examples keep distinct browsing, basket, sale and confirmation flows',()=>{
  const {buy,sell,review,services,catalogue,offer}=vendors.screens();
  for(const {page,view} of [buy,sell])vendors.checkLayout(page,view,'stall');
  vendors.checkLayout(catalogue.page,catalogue.view,'catalogue');
  assert.deepEqual(buy.view.dock.amount,{amount:72,sign:'−'});
  assert.equal(buy.view.dock.actions.at(-1).id,'submit');
  assert.equal(services.view.actions[0].id,'service');
  assert.equal(sell.view.dock.actions.at(-1).id,'review-sale');
  assert.equal(sell.view.dock.actions.at(-1).label,'Review');
  assert.equal(sell.view.dock.actions.at(-1).accessibleLabel,'Review sale');
  assert(!sell.view.rows.some(row=>row.id==='worn'));
  assert.deepEqual(review.view.dock.amount,{amount:6,sign:'+'});
  assert.equal(review.view.dock.actions.at(-1).id,'confirm-sale');
  assert.equal(offer.page.id,'shop.offer');
  assert.equal(offer.view.dock.actions[0].id,'confirm');
  const broken=change=>vendors.checkLayout(buy.page,{...buy.view,...change},'stall');
  assert.throws(()=>broken({listKind:'inventory'}),/trade rows/);
  assert.throws(()=>broken({rows:[buy.view.rows[0],buy.view.rows[0]]}),/unique/);
  assert.throws(()=>broken({rows:[{...buy.view.rows[0],price:-1}]}),/prices/);
  assert.throws(()=>vendors.checkLayout({...buy.page,sections:[]},buy.view,'stall'),/tab order/);
  assert.throws(()=>vendors.checkLayout({...buy.page,id:'shop.specialist'},buy.view,'stall'),/actual stall/);
});

test('Local merchants use the shared stall for baskets, individual offers and only the sections they support',()=>{
  const actor={gold:100,inv:[]}, world={}, fields={contactId:'visit',npcId:'merchant'};
  const scope=()=>({actorId:'player',worldId:1,sessionId:2});
  let vendor={kind:'specialist',tradeRole:'fishmonger'}, active, sequence=0, reachable=true;
  const open=entry=>active={...entry,instanceId:++sequence};
  const navigation=()=>({open,push:open,current:()=>active});
  const shared={actor:()=>actor,vendor:()=>vendor,navigation};
  const stock={id:'food',label:'Fish',price:4,max:8,count:8,enabled:true};
  const sale={id:'catch',label:'Sell catches',sectionId:'sell'};
  let rows=[stock], offers=[], services=[sale], buysHides=false;
  const shop=require('../../src/interface/menu_shop_host').create({...shared,
    scope,canUse:()=>reachable,openRetail:(...args)=>host.openRetail(...args),
    catalog:()=>({offers,services,buysHides}),performService:(live,id)=>[live.root,id]
  });
  shop.providers=[];
  shop.merchant=require('../../src/interface/menu_shop').create(shop);
  const host=require('../../src/interface/menu_market_host').create({...shared,shop,
    currentScope:scope, world:()=>world, merchantContext:()=>({actor,vendor,world,inReach:reachable}),
    day:()=>1, saleVendor:entity=>entity.kind==='peddler' ? entity : null, have:()=>0,
    supplies:()=>({rows,space:40}), places:{contactFields:f=>f}
  });
  const market=require('../../src/interface/menu_market').create(host);
  for (const source of ['shop.specialist','shop.resident','shop.travel'])
    assert(!shop.merchant.pages.some(page=>page.id===source),source+' must not register a second shop front');
  for (const entry of ['specialist','resident-trade','peddler'])
    assert(market.pages.find(page=>page.id==='shop.stallkeeper').entryPoints.includes(entry));
  const stall=shop.open(vendor,'shop.specialist',fields);
  assert.equal(stall.pageId,'shop.stallkeeper');
  assert.deepEqual(market.view(stall).availableSections,['buy','sell']);
  assert.equal(market.dispatch('service','catch',stall).status,'rejected');
  market.dispatch('toggle','food',stall);
  market.dispatch('increase','food',stall);
  assert.equal(market.view(stall).dock.amount.amount,8);
  assert.equal(market.view(stall).dock.summary,'Fish × 2');
  market.dispatch('clear',null,stall);
  active={...stall,section:'sell'};
  assert.deepEqual(market.view(active).rows,[]);
  assert.deepEqual(market.dispatch('service','catch',active),['shop.specialist','catch']);

  vendor={kind:'resident'};
  rows=[]; services=[]; buysHides=true;
  offers=[{id:'cloak',label:'Cloak',price:7},{id:'lot',label:'Hides',sign:'+',price:12,count:3}];
  const rural=shop.push(vendor,'shop.resident',fields);
  assert.equal(rural.pageId,'shop.stallkeeper');
  assert.deepEqual(market.view(rural).rows.map(r=>r.id),['cloak']);
  const page=market.pages.find(p=>p.id===rural.pageId);
  vendors.checkLayout(page,market.view(rural),'stall',['cloak']);
  assert.throws(()=>vendors.checkLayout(page,market.view(rural),'stall'),/selection action/);
  assert.equal(market.dispatch('inspect','lot',rural).status,'rejected');
  active={...rural,section:'sell'};
  assert.deepEqual(market.view(active).rows.map(r=>r.id),['lot']);
  assert.equal(market.view(active).priceLabel,'Lot total');
  assert.equal(market.dispatch('inspect','lot',active).pageId,'shop.offer');
  assert.equal(active.sourcePageId,'shop.resident');
  assert.equal(active.sourceSection,'sell');
  offers=[]; buysHides=false; services=[{id:'print',label:'Study sheets'}];
  vendor={kind:'specialist'};
  const printer=shop.open(vendor,'shop.specialist',fields);
  assert.equal(printer.section,'services');
  assert.deepEqual(market.view(printer).availableSections,['services']);
  assert.equal(market.dispatch('service','print',rural).status,'rejected');
  vendor={kind:'peddler'};
  rows=[{...stock,id:'ration',label:'Trail ration',price:3}];
  services=[{id:'shop.scroll-sales',label:'Scrolls and charter goods'}];
  const travel=shop.open(vendor,'shop.travel',fields);
  assert.equal(travel.pageId,'shop.stallkeeper');
  assert.deepEqual(market.view(travel).availableSections,['buy','sell','services']);
  assert.deepEqual(market.view(travel).rows.map(r=>r.id),['ration']);
  active={...travel,section:'services'};
  assert.deepEqual(market.dispatch('service','shop.scroll-sales',active),['shop.travel','shop.scroll-sales']);
  reachable=false;
  assert.equal(market.dispatch('service','shop.scroll-sales',active).status,'rejected');
  assert.equal(actor.gold,100);
});

test('A full bag blocks selection and an obsolete catalogue quote cannot be confirmed',()=>{
  const {view,shop,child,live}=vendors.example({bagSpace:0});
  const row=view({pageId:'shop.stallkeeper',instanceId:1,section:'buy'}).rows[0];
  assert.equal(row.enabled,false);
  assert.match(row.reason,/full/);
  shop.dispatch('inspect','stock-1',{pageId:'shop.workshop-supplies',instanceId:2});
  live.stock[0].price++;
  const stale=view(child()).dock;
  assert.equal(stale.actions[0].enabled,false);
  assert.equal(stale.amount,undefined);
});

test('The example blade, robe, magic and fitted art agree across game systems',()=>{
  const eq=require('../../src/equipment_rules');
  const mass=require('../../src/item_mass');
  const paint=require('../../src/painted_gear');
  const bank=JSON.parse(read('game/docs/character-assets/character-bank.json'));
  const opts={source:'shop',random:()=>0};
  const sword=eq.decorate({name:'Longsword',slot:'weapon',v:1,w:'swords',tier:3,rarity:'uncommon',stats:{dmg:18}},
    {...opts,material:'steel'});
  const robe=eq.decorate({name:'Travelling Robe',archetype:'Travelling Robe',slot:'armor',tier:3,rarity:'rare',stats:{def:7,learn:7}},
    {...opts,material:'linen'});
  assert.equal(sword.stats.dmg,21);
  assert.equal(robe.stats.def,8);
  assert.equal(robe.stats.learn,7);
  assert.equal(eq.enchantQuote(robe,'power').reason,'incompatible');
  assert.equal(eq.enchantQuote(sword,'protection').reason,'incompatible');
  const result=eq.applyEnchantment(sword,'power',{circle:1,gold:9999,mats:{1:2}});
  assert(result.ok);
  assert.equal(result.item.stats.dmg,24);
  for(const value of [sword,result.item])assert.equal(mass.measure({store:'inv',value}).mg,1416000);
  const attack=skillId=>eq.attack({weapon:result.item,skillId,queryPower:1}).multiplier;
  assert.equal(attack('swords'),1.24);
  assert.equal(attack('fencing'),1);
  const key='gear/'+paint.itemId(sword);
  assert.equal(key,'gear/w1');
  assert(bank.jobs[key]&&bank.sourceDecisions[key]);
  assert(read('game/docs/character-assets/gear.md').includes('Bellwarden Longsword'));
});

test('Nell checks a live specimen and the landing-stage claim stays single-use across reload',()=>{
  const archive=require('../../src/story/kell_archive');
  const key=archive.specimenKey('ghostcap');
  const actor={farmGoods:{[key]:1}};
  const effects={info:()=>true};
  assert.deepEqual(archive.available(actor,effects),['ghostcap']);
  actor.farmGoods[key]=0;
  assert.deepEqual(archive.available(actor,effects),[]);
  assert.equal(archive.gathering('night',{kind:'clear'}),'court');
  assert.equal(archive.gathering('night',{kind:'rain',intensity:1}),'shelter');
  const jobs=require('../../src/town_quests');
  const quest=jobs.forTown(1);
  assert.deepEqual([quest.id,quest.giver,quest.worker,quest.gold],['landing-stage',2,1,25]);
  for(const id of ['brace','line']){
    const a={};
    assert(!jobs.advance(a,quest,'claim'));
    assert(jobs.advance(a,quest,'accept'));
    assert(!jobs.advance(a,quest,'work','retired'));
    assert(jobs.advance(a,quest,'work',id));
    const restored=JSON.parse(JSON.stringify(a));
    assert(jobs.advance(restored,quest,'claim'));
    const paid=JSON.parse(JSON.stringify(restored));
    assert.equal(jobs.state(paid,quest).phase,'completed');
    assert(!jobs.advance(paid,quest,'claim'));
  }
});

test('Reference doors meet the surveyed edges and bison keep group and loot behavior',()=>{
  const hall=require('../../src/tallyport_plan').buildings.find(b=>b.id===3);
  assert.deepEqual([hall.w,hall.h],[13,7]);
  assert.deepEqual(hall.doors.map(d=>[d.side,d.out[0]-hall.x,d.out[1]-hall.y,d.span]),[['S',6,7,2],['E',13,4,1]]);
  const bison=require('../../src/wilderness_species').get('bison');
  assert.deepEqual([bison.name,bison.food,bison.gate],['Plains Bison','clover',60]);
  assert.equal(require('../../src/creatures/wilderness_population').behavior(bison),'circle');
  const entity={kind:'mon',r:3,inst:{tpl:'bison',wilderness:true,elite:false}};
  assert.equal(require('../../src/combat/creature_loot').profile(entity),'game');
});
