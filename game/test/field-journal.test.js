const {test}=require('node:test');
const assert=require('node:assert/strict');
const FieldJournal=require('../src/field_journal');
const CharacterWorlds=require('../src/character_worlds');
const Farm=require('../src/farm');
const FieldGuideView=require('../src/field_guide_view');

const site={space:'world',region:1,x:200,y:800};
const cat={book:'creatures',id:'a11',source:'farm:dock-cat',kind:'seen',generation:1,site};

test('100 carried gold buys a household book once and the cat entry is free',()=>{
  const household=Farm.create(), actor={gold:99};
  assert.equal(FieldJournal.owned(household,'creatures','a11'),true);
  assert.equal(FieldJournal.owned(household,'creatures'),false);
  assert.equal(FieldJournal.buy(actor,household,'fishing'),false);
  actor.gold++;
  assert.equal(FieldJournal.buy(actor,household,'fishing'),true);
  assert.equal(actor.gold,0);
  assert.equal(FieldJournal.buy(actor,household,'fishing'),false);
  const other={gold:300};
  assert.equal(FieldJournal.buy(other,household,'fishing'),false);
  assert.equal(other.gold,300);
  for(const title of ['plants','creatures']){
    const poor={gold:99};
    assert.equal(FieldJournal.buy(poor,household,title),false);
    assert.equal(poor.gold,99);
    assert.equal(FieldJournal.buy(other,household,title),true);
  }
  assert.equal(other.gold,100);
  assert.equal(FieldJournal.owned(household,'plants'),true);
});

test('confirmed observations cluster across independently seen generations and survive v10 normalization',()=>{
  const save=CharacterWorlds.fresh(), slots=save.worlds[0].slots;
  slots[0]={uid:'parent',gold:18,fishlog:{'Harbor Sprat':3}};
  slots[1]={uid:'sibling'};
  save.worlds[1].slots[0]={uid:'another'};
  const actor=slots[0];
  const report={book:'creatures',id:'a11',kind:'report',source:'specialist:1'};
  assert.equal(FieldJournal.record(actor,report).changed,true);
  assert.equal(FieldJournal.record(actor,report).changed,false);
  assert.deepEqual(FieldJournal.page(actor,'creatures','a11').cells,[]);
  assert.equal(FieldJournal.record(actor,cat).firstConfirmation,true);
  assert.equal(FieldJournal.record(actor,cat).changed,false);
  assert.equal(FieldJournal.record(actor,{...cat,generation:2}).changed,true);
  assert.equal(FieldJournal.record(actor,{...cat,generation:3,site:{...site,x:240}}).changed,true);
  assert.equal(FieldJournal.record(actor,{...cat,generation:2}).changed,false);
  const restored=CharacterWorlds.normalize(JSON.parse(JSON.stringify(save)));
  const current=restored.worlds[0].slots[0];
  assert.deepEqual(FieldJournal.page(current,'creatures','a11').cells.map(cell=>cell.count),[2,1]);
  assert.equal(FieldJournal.page(restored.worlds[0].slots[1],'creatures','a11').status,'unrecorded');
  assert.equal(FieldJournal.page(restored.worlds[1].slots[0],'creatures','a11').status,'unrecorded');
  assert.equal(current.gold,18);
  const id=FieldJournal.fishId('Harbor Sprat');
  assert.equal(id,'fish.harbor-sprat');
  const landing={book:'fishing',id,kind:'landed',source:'pier',generation:1,site};
  assert.equal(FieldJournal.record(current,{...landing,kind:'cast'}).changed,false);
  assert.equal(FieldJournal.record(current,landing).changed,true);
  assert.equal(FieldJournal.record(current,landing).changed,false);
  assert.equal(FieldJournal.page(current,'fishing',id).total,4);
  assert.equal(FieldJournal.page(current,'fishing',id).historical,3);
  assert.equal(FieldJournal.page(current,'fishing',id).cells[0].count,1);
});

test('long play retains a single landing cursor and still confirms a newly encountered rare fish',()=>{
  const actor={};
  for(let generation=1;generation<=3000;generation++)
    assert.equal(FieldJournal.record(actor,{book:'fishing',id:'fish.harbor-sprat',kind:'landed',
      source:'cast-'+generation,generation,site}).changed,true);
  const rare={book:'fishing',id:'fish.brass-scaled-wrasse',source:'new-ground',kind:'landed',
    generation:3001,site:{...site,x:240}};
  assert.equal(FieldJournal.record(actor,rare).firstConfirmation,true);
  assert.equal(FieldJournal.record(actor,rare).changed,false);
  assert.equal(FieldJournal.page(actor,'fishing',rare.id).cells[0].count,1);
  assert.deepEqual(actor.fieldJournal.sources,{landed:3001});
  for(let generation=1;generation<=3000;generation++)
    assert.equal(FieldJournal.record(actor,{...cat,generation}).changed,true);
  assert.equal(FieldJournal.record(actor,cat).changed,false);
  assert.equal(Object.keys(actor.fieldJournal.sources).length,2);
});

test('Reid’s exterior oat patch confirms once per life and retains the original heat cell',()=>{
  const actor={};
  const oats={kind:'seen',book:'plants',id:'plant.oats',source:'farm:1:reid-oats',generation:9,site};
  assert.equal(FieldJournal.record(actor,oats).firstConfirmation,true);
  const loaded=JSON.parse(JSON.stringify(actor));
  const moved={...oats,site:{...site,x:351,y:902}};
  assert.equal(FieldJournal.record(loaded,moved).changed,false);
  assert.equal(FieldJournal.page(loaded,'plants','plant.oats').cells[0].x,192);
  assert.equal(FieldJournal.record(loaded,{...moved,generation:10}).changed,true);
  assert.equal(FieldJournal.page(loaded,'plants','plant.oats').total,2);
});

test('partial journal and historical fish rows cannot create false map marks',()=>{
  const slot={fishlog:{'Harbor Sprat':4,'Dock Perch':-5,'Sea Bass':'2'},
    fieldJournal:{v:1,pages:{'fishing:fish.harbor-sprat':{reports:{},cells:{corrupt:{x:'100'}},total:null}},sources:[]}};
  assert.deepEqual(FieldJournal.page(slot,'fishing','fish.harbor-sprat'),
    {status:'confirmed',total:4,historical:4,reports:[],cells:[]});
  assert.equal(FieldJournal.page(slot,'fishing','fish.dock-perch').status,'unrecorded');
  assert.equal(FieldJournal.page(slot,'fishing','fish.sea-bass').status,'unrecorded');
  assert.equal(FieldJournal.record(slot,cat).firstConfirmation,true);
});

test('fishing advice selects an eligible ground and cast without recording a catch',()=>{
  const pier={id:'f1-pier',region:1,ground:'p',access:'shore',x:1,y:2};
  const shelf={id:'west-tallyport-shelf',region:1,ground:'o',access:'boat',x:20,y:20};
  const waters=[pier,shelf], origin={x:1,y:1};
  const sprat=FieldJournal.species('fishing','fish.harbor-sprat');
  assert.equal(FieldJournal.fishingClue(sprat,1,waters,origin).water.id,pier.id);
  assert.equal(FieldJournal.fishingClue(sprat,1,waters,origin).cast,'The near bank');
  const rare={grounds:['o','d'],gate:45};
  assert.deepEqual(FieldJournal.fishingClue(rare,1,waters,origin),{water:shelf,cast:'Mid water',gate:45});
  assert.equal(FieldJournal.fishingClue(rare,1,[pier],origin),null);
  assert.equal(FieldJournal.fishingClue(rare,7,waters,origin),null);
  const cinderwick={id:'f5-4',region:5,ground:null,named:true,x:20,y:20};
  const ashLoach=FieldJournal.species('fishing','fish.ash-loach');
  assert.equal(FieldJournal.fishingClue(ashLoach,5,[cinderwick],origin).water.id,'f5-4');
  assert.equal(FieldJournal.fishingClue(rare,5,[cinderwick],origin),null);
});

test('ecology metadata preserves the specific habitat of a native crop',()=>{
  FieldJournal.installEcology({entries:[{id:'plant.clover',name:'Dusk clover',category:'plant',
    habitat:'brackish marsh',grounds:['b'],regions:[2],band:1,gate:15}]});
  const crop=FieldJournal.species('plants','plant.clover');
  assert.equal(crop.habitat,'Wet banks');
  assert.deepEqual(crop.regions,[2]);
  assert.deepEqual(crop.grounds,['b']);
});

test('a regional field page must be collected and read before it gives a free illustrated report',()=>{
  const actor={}, household=Farm.create();
  assert.equal(FieldJournal.dropLeaf(actor,3,.03),null);
  for(const [region,book,id] of [[1,'creatures','a09'],[2,'plants','plant.duskflower'],[3,'fishing','fish.sun-carp']]){
    const code=FieldJournal.dropLeaf(actor,region,.029);
    assert.equal(code,book+':'+id);
    assert.equal(FieldJournal.readLeaf(actor,code),null);
    assert.equal(FieldJournal.collectLeaf(actor,code),true);
    assert.equal(FieldJournal.collectLeaf(actor,code),false);
    assert.equal(FieldJournal.dropLeaf(actor,region,0),null);
    assert.equal(FieldJournal.page(actor,book,id).status,'unrecorded');
    assert.equal(FieldJournal.canOpen(household,actor,book,id),false);
    const leaf=FieldJournal.readLeaf(actor,code);
    assert.equal(leaf.id,id);
    assert.equal(FieldJournal.readLeaf(actor,code).id,id);
    assert.equal(FieldJournal.canOpen(household,actor,book,id),true);
    assert.equal(FieldJournal.owned(household,book),false);
    const loaded=JSON.parse(JSON.stringify(actor));
    assert.deepEqual(FieldJournal.page(loaded,book,id),{
      status:'reported',total:0,historical:0,reports:['field-page:'+region],cells:[]
    });
    assert.equal(FieldJournal.canOpen(household,loaded,book,id),true);
    assert.equal(FieldJournal.canOpen(household,{},book,id),false);
  }
});

test('reported and confirmed pages use the identical accessible species plate',()=>{
  const id='fish.harbor-sprat', entry=FieldJournal.species('fishing',id);
  const src='art/field-guide/'+id+'.webp';
  const illustration=FieldGuideView.plate(id,entry,src,String);
  assert.match(illustration,/class="field-plate"/);
  assert.match(illustration,/alt="Harbor Sprat illustration"/);
  assert.match(illustration,/data-species="fish\.harbor-sprat"/);
  assert.ok(illustration.includes('src="'+src+'"'));
  assert.match(FieldGuideView.plate(id,entry,src,String,true),/alt=""[\s\S]*loading="lazy"/);
  assert.match(FieldGuideView.status({status:'reported'}),/Reported/);
  assert.match(FieldGuideView.status({status:'confirmed',total:2}),/Personally confirmed · 2/);
});

test('compact guide facts display existing activity counts including zero',()=>{
  const reported={status:'reported',total:0};
  assert.match(FieldGuideView.progress('plants',reported),/Plant sightings · 0 · Reported locally/);
  assert.match(FieldGuideView.progress('creatures',{total:2}),/Creature sightings · 2/);
  assert.match(FieldGuideView.progress('fishing',{total:3,historical:2}),/Fish landed · 3/);
  assert.equal(FieldGuideView.progress('plants',{}),'');
  const markup=FieldGuideView.row({name:'<River carp>',portrait:'<img>',book:'fishing',page:{total:0},
    skill:'Fishing 20',location:'Still water',bestWeight:'2.4 lb',esc:value=>value.replaceAll('<','&lt;').replaceAll('>','&gt;')});
  assert.match(markup,/<img>.*&lt;River carp&gt;.*Fishing 20 · Still water · 2.4 lb.*Fish landed · 0/);
});

test('every town has a distinct set of catalog-backed leads',()=>{
  for(let region=1;region<=8;region++){
    const hints=FieldJournal.hints(region);
    assert.ok(hints.length>=3);
    for(const {entry} of hints)assert.ok((entry.regions||[entry.region]).includes(region),entry.name);
  }
});

test('expanded fishing guide maps all 75 aliases and keeps only genuine locations after legacy normalization',()=>{
  const ecology=require('../src/outdoor_ecology');
  const fishing=require('../src/fishing_catalog');
  FieldJournal.installEcology(ecology);
  FieldJournal.installFishing(fishing);
  assert.equal(FieldJournal.entries('fishing').length,75);
  for(const row of fishing.species) {
    const canonical=FieldJournal.speciesId('fishing',row.id);
    assert.equal(FieldJournal.fishId(row.name),canonical);
    const entry=FieldJournal.species('fishing',canonical);
    assert.equal(entry.sqlCircle,row.sqlCircle);
    assert.equal(entry.gate,row.gate);
    assert.deepEqual(entry.waterHabitats,row.grounds);
  }
  assert.equal(FieldJournal.fishId("SCHOLAR'S STURGEON"),'fish.scholars-sturgeon');
  assert.equal(FieldJournal.species('fishing','fish.harbor-sprat').sqlCircle,0);
  assert.equal(FieldJournal.species('fishing','fish.north-atlantic-swordfish').sqlCircle,8);
  const actor={fishlog:{'Sand Goby':4,"Scholar's Sturgeon":3},
    fieldJournal:{v:1,historical:{},pages:{
      'fishing:fish.sand-goby':{reports:['local-guide'],cells:{
        'world:1:192:792':{space:'world',region:1,x:192,y:792,count:1},
      },total:1}},sources:{landed:19}}};
  const save=CharacterWorlds.fresh();
  save.worlds[0].slots[0]=actor;
  const normalized=CharacterWorlds.normalize(JSON.parse(JSON.stringify(save))).worlds[0].slots[0];
  const old=FieldJournal.page(normalized,'fishing','fish.sand-goby');
  assert.equal(old.total,4);
  assert.equal(old.historical,3);
  assert.deepEqual(old.reports,['local-guide']);
  assert.equal(old.cells.length,1);
  assert.equal(old.cells[0].count,1);
  assert.equal(FieldJournal.page(normalized,'fishing','fish.scholars-sturgeon').historical,3);
  const marlin={book:'fishing',id:'fish-atlantic-blue-marlin',kind:'landed',source:'west-shelf',generation:20,site};
  assert.equal(FieldJournal.record(normalized,marlin).firstConfirmation,true);
  assert.equal(FieldJournal.record(normalized,marlin).changed,false);
  const reopened=JSON.parse(JSON.stringify(normalized));
  assert.equal(FieldJournal.page(reopened,'fishing','fish-atlantic-blue-marlin').total,1);
  assert.equal(FieldJournal.page(reopened,'fishing','fish.sand-goby').total,4);
});

test('saved reports, exact personal events and earlier area records stay distinct',()=>{
  const actor={}, book='fishing', id='fish.harbor-sprat';
  const event={book,id,kind:'report',source:'specialist:1',speaker:'Ada',region:1,clue:'Try the coast.'};
  const read=()=>FieldJournal.knowledge(JSON.parse(JSON.stringify(actor)),book,id);
  assert.equal(read().rank,'Undiscovered');
  assert.ok(FieldJournal.record(actor,event).changed);
  assert.equal(FieldJournal.record(actor,event).changed,false);
  assert.equal(read().rank,'Reported');
  assert.equal(read().notes[0].speaker,'Ada');
  assert.deepEqual(read().regions,[1]);
  assert.deepEqual(read().events,[]);
  const landed={kind:'landed',book,id,site,source:'pier',pole:'Ash',lure:'Spinner',massMg:125000,date:'2026-12-14'};
  for(let generation=1;generation<=3;generation++){
    assert.ok(FieldJournal.record(actor,{...landed,generation}).changed);
    assert.equal(read().rank,generation===3?'Well studied':'Discovered');
  }
  assert.equal(read().events.length,3);
  assert.deepEqual(read().events[0].site,site);
  assert.equal(read().events[1].lure,'Spinner');
  assert.equal(read().events[2].massMg,125000);
  assert.equal(FieldJournal.knowledge({fishlog:{'Harbor Sprat':5}},book,id).events.length,0);
});

test('harvest and tame detail never repeat sightings or count an unsuccessful attempt',()=>{
  for(const [book,id,source,kind] of [['creatures','a11','farm:dock-cat','tame'],['plants','plant.oats','farm:1:reid-oats','harvest']]){
    const a={},e={kind:'seen',book,id,source,site,generation:3};
    assert.ok(FieldJournal.record(a,e).changed);
    assert.equal(FieldJournal.record(a,{...e,kind}).changed,false);
    const done={...e,kind,success:true,quantity:3,food:'Fish'};
    assert.ok(FieldJournal.record(a,done).changed);
    const copy=structuredClone(a);
    assert.equal(FieldJournal.record(copy,done).changed,false);
    const journal=FieldJournal.knowledge(copy,book,id);
    assert.equal(journal.total,1);
    assert.equal(journal.events.length,2);
    assert.equal(kind==='tame'?journal.tamed:journal.gathered,kind==='tame'?1:3);
  }
});

test('travelers give one independent account per day and do not fabricate encounters',()=>{
  const travelers=require('../src/field_travelers');
  FieldJournal.installEcology(require('../src/outdoor_ecology'));
  FieldJournal.installFishing(require('../src/fishing_catalog'));
  const actor={uid:'wayfarer'};
  const residents=Array.from({length:8},(_,i)=>travelers.residents(i+1)).flat();
  assert.equal(new Set(residents.map(e=>e.fieldId)).size,24);
  const person=residents[0];
  const site=(_,id)=>id==='fish.harbor-sprat'?{broad:'Tallyport harbor',local:'From the pier',detail:'Try a spinner',narrows:true}:null;
  const news=[];
  for(let i=1;i<=20;i++){
    const date='2026-12-'+i, result=travelers.meet(actor,person,date,site);
    if(!result)continue;
    news.push(result.notice);
    assert.equal(travelers.meet(structuredClone(actor),person,date,site),null);
  }
  assert.deepEqual(news.map(message=>message.split(' · ')[0]),['New lead','Range narrowed','Field note added']);
  const info=FieldJournal.knowledge(actor,'fishing','fish.harbor-sprat');
  assert.equal(info.total,0);
  assert.deepEqual(info.events,[]);
  assert.equal(info.confidence,3);
  assert.equal(info.rank,'Reported');
  const reid={fieldId:'reid',name:'Reid Wagner'};
  const reunion=travelers.meet(actor,reid,'2026-12-21',()=>({broad:'Distant water'}));
  const entry=FieldJournal.species(reunion.hint.book,reunion.hint.id);
  assert.ok(entry.legend||entry.denominator||entry.legendary||entry.rarity===3);
  assert.ok(!reunion.notice.includes(entry.name));
  assert.equal(travelers.meet(structuredClone(actor),reid,'2026-12-21',site),null);
  assert.equal(travelers.choose(actor,reid,'2026-12-22',()=>null),null);
  const routes=Array.from({length:10000},(_,day)=>travelers.route(actor,day)).filter(Boolean);
  assert.ok(routes.length>420&&routes.length<640);
  assert.equal(new Set(routes.map(row=>row.region)).size,8);
});
