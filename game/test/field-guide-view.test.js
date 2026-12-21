const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const source = path.join(__dirname, '../src');
const catalogSource = process.env.BRASSWAKE_GUIDE_CATALOG_SOURCE || source;
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function openGuide({view='creature', id='a15', best='', event}={}) {
  const actor = {};
  const card = {scrollTop:0};
  const context = vm.createContext({
    require:createRequire(path.resolve(catalogSource,'field_journal.js')),
    document:{querySelector:selector=>selector==='#sheet .sheet-card'?card:null},
    requestAnimationFrame() {},
  });
  const load = (dir, name) => vm.runInContext(readFileSync(path.join(dir, name+'.js'), 'utf8'), context);
  for(const name of ['outdoor_ecology','taming_catalog','farm','town_dialogue','quests','field_journal','fishing_catalog','taming_view']){
    load(catalogSource, name);
  }
  load(source, 'field_guide_view');
  load(source, 'menu_frame');
  load(source, 'farm_field');
  load(source, 'farm_screen');
  const {FarmScreen,Farm,FieldJournal,OutdoorEcology,FishingCatalog,FieldGuideView,MenuFrame} = vm.runInContext(
    '({FarmScreen,Farm,FieldJournal,OutdoorEcology,FishingCatalog,FieldGuideView,MenuFrame})', context
  );
  FieldJournal.installEcology(OutdoorEcology);
  FieldJournal.installFishing(FishingCatalog);
  if(event)FieldJournal.record(actor,event);
  const farm = Farm.create();
  farm.books = {creatures:true,plants:true,fishing:true};
  let frame, markup;
  const screen = FarmScreen.create({
    esc, farm:()=>farm, character:()=>actor, world:()=>1, reach:()=>true,
    fishBest:()=>best, mapSize:[768,1152], region:id=>'Region '+id, range:()=>'<svg></svg>',
    portrait:()=>'<img alt="" src="plate.webp">',
    sheet(html,options){markup=html;frame=options;},
    guidePortrait:(_,key,entry)=>FieldGuideView.plate(key,entry,'plate.webp',esc),
  });
  screen.open(view,null,id);
  return {screen, page:()=>({frame,markup,header:MenuFrame.header(frame.title,esc,frame.back)})};
}

function fact(markup,label,value) {
  assert.ok(markup.includes(`<dt>${label}</dt><dd>${value}</dd>`), `${label} = ${value}`);
}

test('Bullfrog renders actual encounter facts and Back returns to the creature book', () => {
  const {screen,page} = openGuide();
  const {markup,frame,header} = page();
  assert.equal(frame.title,'Bullfrog');
  assert.equal(frame.layout,'field-guide');
  for(const [label,value] of [
    ['Rarity','Common'],['Habitat','Muddy banks and shallow pools'],['SQL Circle','I'],
    ['Required Animal Taming',0],['Preferred food','Meat'],['Classification','Wild animal'],
  ])fact(markup,label,value);
  assert.doesNotMatch(markup,/collect meat|buy a serving/i);
  assert.match(markup,/alt="Bullfrog illustration".*<dl class="field-fact-list">/);
  const back = header.match(/aria-label="Back"[^>]+data-token="(\d+)" data-op="return"><span aria-hidden="true">←<\/span><\/button><h2 id="menu-frame-title">Bullfrog/);
  assert.ok(back);
  screen.act({op:'return',token:back[1]});
  assert.equal(page().frame.title,'Field Guide to Creatures');
});

test('Plant facts keep care and harvest risk and omit sourcing directions', () => {
  const {markup}=openGuide({view:'plant',id:'plant.silverthorn'}).page();
  fact(markup,'Required Foraging',75);
  fact(markup,'SQL Circle','VI');
  fact(markup,'Care','Water at sowing · Weed at 18 min · Water at 27 min');
  fact(markup,'Harvest risk','25% chance of 18 poison damage after failure. Can be fatal.');
  assert.doesNotMatch(markup,/seed carrier|sold at town markets/i);
});

test('Fishing details keep a zero gate, best weight and recorded locations', () => {
  const id='fish.harbor-sprat';
  const {markup}=openGuide({view:'fishpage',id,best:'0.4 lb',event:{kind:'landed',book:'fishing',id,
    source:'guide-test',generation:1,site:{space:'world',region:1,x:38,y:50}}}).page();
  fact(markup,'Required Fishing',0);
  fact(markup,'Personal best','0.4 lb');
  fact(markup,'Fish landed',1);
  assert.match(markup,/class="field-status">Personally confirmed · 1/);
  assert.match(markup,/Recorded locations.*Region 1 · map 24, 48 · 1/);
});
