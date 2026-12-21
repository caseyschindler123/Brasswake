const assert=require('node:assert/strict');
const test=require('node:test');
const Farm=require('../src/farm');
const Field=require('../src/farm_field');
const Ecology=require('../src/outdoor_ecology');
const Cat=require('../src/dock_cat_practice');
const Kits=require('../src/field_kits');

const catPage={view:'tame',entity:{kind:'fieldcat',species:'a11',life:1,r:1}};
const actor=()=>({uid:'one',sk:{harvesting:100,taming:100},farmGoods:{},food:{fish:1}});

test('Quay practice has separate trust, paid offering stock and stall custody',()=>{
  const player=actor(), farm=Farm.create();
  const request=()=>Cat.request(player,0,catPage);
  const first=request();
  assert.equal(Cat.resolve(player,0,first,0,Field.tameBars).bars.patience,84);
  assert.equal(Cat.resolve(player,0,first,1,Field.tameBars),null);
  let req=request();
  assert.equal(Cat.soothe(player,0,req),true);
  assert.equal(Cat.soothe(player,0,req),false);
  player.dockCatPractice=JSON.parse(JSON.stringify(player.dockCatPractice));
  assert.equal(Cat.request(player,1,catPage).rev,0);
  assert.equal(Cat.request({...player,uid:'two'},0,catPage).rev,0);
  for(let i=0;i<3;i++){
    req=request();
    assert.equal(Cat.resolve(player,0,req,1,Field.tameBars).practice,i===2);
  }
  assert.equal(request(),null);
  assert.equal(player.food.fish,1);
  assert.deepEqual(farm.stable.animals,{});
  assert.deepEqual(farm.sightings,{});
});

test('A spooked practice restarts with a new stamp and its serving remains available',()=>{
  const player=actor();
  let result;
  for(let i=0;i<7;i++)result=Cat.resolve(player,0,Cat.request(player,0,catPage),0,Field.tameBars);
  assert.equal(result.spooked,true);
  const fresh=Cat.request(player,0,catPage);
  assert.equal(fresh.epoch,1);
  assert.equal(fresh.step,0);
  assert.equal(Cat.resolve(player,0,fresh,1,Field.tameBars).bars.tamed,34);
});

test('Exact offering selection rejects pending, pledged and legendary fish',()=>{
  const player=actor(), spent=[];
  const context={actor:player,worldId:0, foodInfo:Farm.foodInfo,pendingCatchId:'catch-2',
    stock:()=>[{id:'ordinary',catchId:'catch-1'},{id:'ordinary',catchId:'catch-2'},
      {id:'ordinary',catchId:'catch-3',packedFor:'order'},{id:'legend',catchId:'catch-4'},
      {id:'ordinary',catchId:'catch-5',charter:{}},{id:'ordinary',catchId:'catch-6',boatId:'boat'}],
    catalog:id=>({name:id,legendary:id==='legend'}),
    inventory:{resolve:(_,ref)=>ref.store==='catch'?{ref,count:1}:null,
      quote:(_,intent)=>({ok:true,intent}),apply:(_,q)=>{spent.push(q.intent.ref.id);return {ok:true};}}};
  const rows=Kits.foodRefs(context,'food:fish');
  assert.deepEqual(rows.map(row=>row.ref.id),['catch-1']);
  assert.equal(Kits.consume(context,'food:fish',{...rows[0].ref,id:'catch-2'}),false);
  assert.equal(Kits.consume(context,'food:fish',rows[0].ref),true);
  assert.deepEqual(spent,['catch-1']);
});

test('A harvest blocked by the kit keeps the crop and does not train',()=>{
  const farm=Farm.create(), player=actor();
  const page={view:'wild',entity:{farmKey:'1:0',life:5,pos:[1,2],r:1}};
  farm.patches['1:0']={id:'oats',life:5,pos:[1,2]};
  const req=Field.taskRequest(farm,player,'harvest',page);
  const gain=()=>assert.fail('Blocked output cannot train');
  const context={addHarvest:goods=>{
    assert.deepEqual(goods,[['seed:oats',2],['crop:oats',8]]);
    return false;
  }};
  assert.equal(Field.resolve(farm,player,req,1,.01,gain,undefined,context),null);
  assert.equal(farm.patches['1:0'].id,'oats');
  assert.deepEqual(player.farmGoods,{});
  // Reid's teaching harvest retains the original yield and the same capacity guard.
  const key=Field.lessonOatsKey;
  farm.patches[key]={id:'oats',life:6,pos:[1,2]};
  const lesson=Field.taskRequest(farm,player,'harvest',{view:'wild',entity:{...page.entity,farmKey:key,life:6}});
  assert.equal(Field.resolve(farm,player,lesson,1,.01,gain,undefined,{addHarvest(goods){
    assert.deepEqual(goods,[['seed:oats',2],['crop:oats',3]]);
    return false;
  }}),null);
  assert.equal(farm.patches[key].id,'oats');
  assert.deepEqual(player.farmGoods,{});
});

test('A rare botanical draw persists while its named habitat is unavailable',()=>{
  let farm=Farm.create();
  const key='ecology:c:legend:plant-tidemirror';
  const land=(_r,_key,_pos,habitat)=>{
    if(habitat?.art==='tidemirror')assert.equal(habitat.terrain,'bank');
    return null;
  };
  const site=()=>null;
  Field.populate(farm,1,site,()=>0,()=>{},land);
  assert.equal(farm.patches[key].ready,true);
  farm=Farm.normalize(JSON.parse(JSON.stringify(farm)));
  assert.equal(farm.patches[key].ready,true);
  farm.time+=Farm.minute;
  const entities=Field.populate(farm,1,site,()=>.9,()=>{},
    (_r,_key,_prev,habitat)=>habitat?.art==='tidemirror'?[50,63]:null);
  assert.equal(entities.find(e=>e.farmKey===key)?.crop,'plant-tidemirror');
  assert.equal(Ecology.species('plant-tidemirror').band,3);
  assert.equal(Ecology.patchSpecies('c','plant',1,false,.95,0)?.band===3,false);
});


test('Original legendary botanical world art has a rooted and distinct plate for each species',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const document={createElement(){
    const marks=[];
    const ctx={
      createRadialGradient:()=>({addColorStop:(...args)=>marks.push(args)}),
      beginPath(){},ellipse:(...args)=>marks.push(args),fill(){},stroke(){},
      moveTo(){},quadraticCurveTo(){}
    };
    return {marks,getContext:()=>ctx};
  }};
  const art=vm.runInNewContext(fs.readFileSync(require.resolve('../src/land_legend_art'),'utf8')+
    '\nLandLegendArt',{document});
  const pictures=Object.values(Ecology.landLegends).filter(row=>row.art).map(row=>{
    const image=art.render(row.art);
    assert.equal(image,art.render(row.art));
    assert.equal(image.width,96);
    assert.equal(image.height,96);
    assert.ok(image.marks.length>40);
    return JSON.stringify(image.marks);
  });
  assert.equal(new Set(pictures).size,4);
});
