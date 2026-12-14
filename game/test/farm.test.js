const {test}=require('node:test');
const assert=require('node:assert/strict');
const Farm=require('../src/farm');
const Field=require('../src/farm_field');
const Worlds=require('../src/character_worlds');

function oatPlot(f,home='home'){
  const t={id:Farm.tileId(home,'0,0'),soil:'tilled',crop:null};
  f.parcels[home]={tiles:{'0,0':t},furrows:[]};
  assert.equal(Farm.sow(f,t,{'seed:oats':1},'oats',0),true);
  return t;
}

test('field tools require the actual equipped item and planting preserves soil, cost and seeds',()=>{
  const f=Farm.create();
  f.gold=102;
  assert(Farm.claimTile(f,'home','0,0'));
  const tile=f.parcels.home.tiles['0,0'];
  tile.soil='rough';
  const actor={eq:{weapon:'farm-hoe'},inv:[],farmGoods:{'seed:oats':1}};
  assert.equal(Field.workPlot(f,actor,'home','0,0',null,0),false);
  assert.equal(tile.soil,'rough');
  actor.inv.push(Field.tools.hoe);
  assert.equal(Field.workPlot(f,actor,'other','0,0',null,0),false);
  assert(Field.workPlot(f,actor,'home','0,0',null,0));
  assert.equal(f.gold,2);
  assert(Field.workPlot(f,actor,'home','0,0','oats',0));
  assert.equal(f.gold,1);
  assert.equal(actor.farmGoods['seed:oats'],undefined);
  assert.equal(Field.workPlot(f,actor,'home','0,0','oats',0),false);
  assert.equal(f.gold,1);
  actor.eq.weapon='taming-crook';
  actor.inv.push(Field.tools.crook);
  assert.equal(Field.hasTool(actor,'crook'),true);
  assert.equal(Field.hasTool(actor,'hoe'),false);
});

test('first field till charges the farm once; already purchased rough and clear tiles keep their payment',()=>{
  const f=Farm.create(), actor={gold:500,eq:{weapon:'farm-hoe'},inv:[Field.tools.hoe]};
  const claim={intent:'claim',price:Farm.tillPrice,hid:'home',cell:'0,0'};
  f.gold=99;
  assert.equal(Field.claimPlot(f,actor,claim),false);
  assert.equal(f.gold,99);
  assert.deepEqual(f.parcels,{});
  f.gold=205;
  assert.equal(Field.claimPlot(f,actor,{...claim,price:0}),false);
  assert.equal(Field.claimPlot(f,actor,{...claim,hid:'__proto__'}),false);
  assert.equal(Field.claimPlot(f,actor,{...claim,cell:'9007199254740992,1'}),false);
  assert.equal(Field.claimPlot(f,{...actor,eq:{}},claim),false);
  assert(Field.claimPlot(f,actor,claim));
  assert.equal(f.gold,105);
  assert.equal(actor.gold,500);
  assert.equal(Field.claimPlot(f,actor,claim),false);
  assert.equal(f.gold,105);
  const tiles=f.parcels.home.tiles;
  assert.equal(tiles['0,0'].soil,'tilled');
  for(const [index,soil] of ['rough','clear'].entries()){
    const cell=index+1+',0';
    tiles[cell]={id:Farm.tileId('home',cell),soil,crop:null};
    assert(Field.workPlot(f,actor,'home',cell,null,0));
    assert.equal(tiles[cell].soil,'tilled');
    assert.equal(Field.workPlot(f,actor,'home',cell,null,0),false);
  }
  assert.equal(f.gold,105);
});

test('one SQL grade settles only ready compatible crops and keeps their receipts and capacity checks',()=>{
  const f=Farm.create();
  f.gold=301;
  const first=oatPlot(f);
  assert(Farm.claimTile(f,'home','1,0'));
  assert(Farm.claimTile(f,'home','2,0'));
  assert(Farm.claimTile(f,'home','3,0'));
  f.gold=10;
  const second=f.parcels.home.tiles['1,0'], other=f.parcels.home.tiles['2,0'], immature=f.parcels.home.tiles['3,0'];
  assert(Farm.sow(f,second,{'seed:oats':1},'oats',0));
  const [id,crop]=Object.entries(Farm.crops).find(([,crop])=>crop.circle!==Farm.crops.oats.circle);
  assert(Farm.sow(f,other,{[Farm.seed(id)]:1},id,crop.gate));
  assert(Farm.sow(f,immature,{'seed:oats':1},'oats',0));
  const actor={sk:{harvesting:crop.gate},farmGoods:{}};
  const page={view:'home',entity:{hid:'home'}};
  const ready=Farm.crops.oats.time*Farm.minute;
  first.crop.elapsed=second.crop.elapsed=ready;
  other.crop.elapsed=crop.time*Farm.minute;
  const {groups,excluded}=Field.harvestBatch(f,actor,page);
  assert.equal(excluded,0);
  assert.equal(groups.length,2);
  const group=groups.find(group=>group.circle===Farm.crops.oats.circle);
  assert.deepEqual(group.plots.map(req=>req.key),['0,0','1,0']);
  assert.notEqual(group.plots[0].life,group.plots[1].life);
  let draws=0;
  const once=Field.resolveBatch(f,actor,group,1,()=>{draws++;return .9;},()=>{});
  assert.equal(draws,2);
  assert.equal(once.results.length,2);
  assert.equal(once.skipped,0);
  assert.equal(actor.farmGoods['crop:oats'],6);
  assert.deepEqual(Field.resolveBatch(f,actor,group,1,()=>assert.fail('A replay drew loot'),()=>{}),{results:[],skipped:2});
  assert(other.crop);
  assert(immature.crop);
});

test('a harvest batch reports missing skill and skips a plot if an earlier yield fills the bag',()=>{
  const f=Farm.create();
  f.gold=102;
  const first=oatPlot(f);
  assert(Farm.claimTile(f,'home','1,0'));
  const second=f.parcels.home.tiles['1,0'];
  assert(Farm.sow(f,second,{'seed:oats':1},'oats',0));
  const actor={sk:{harvesting:0},farmGoods:{'crop:oats':95}};
  const page={view:'home',entity:{hid:'home'}};
  const ready=Farm.crops.oats.time*Farm.minute;
  first.crop.elapsed=second.crop.elapsed=ready;
  const [group]=Field.harvestBatch(f,actor,page).groups;
  const result=Field.resolveBatch(f,actor,group,1,()=>.9,()=>{});
  assert.equal(result.results.length,1);
  assert.equal(result.skipped,1);
  assert.equal(Farm.size(actor.farmGoods),99);
  assert(second.crop);
  assert.deepEqual(Field.harvestBatch(f,actor,page),{groups:[],excluded:1});
});

test('one farm payment tills a new square and duplicate or unaffordable quotes cannot debit',()=>{
  const f=Farm.create();f.gold=99;
  assert.equal(Farm.claimTile(f,'south','0,0'),false);
  assert.equal(f.gold,99);
  assert.deepEqual(f.parcels,{});
  f.gold=100;
  assert.ok(Farm.claimTile(f,'south','0,0'));
  assert.equal(f.gold,0);
  assert.equal(f.parcels.south.tiles['0,0'].soil,'tilled');
  f.gold=100;
  assert.equal(Farm.claimTile(f,'south','0,0'),false);
  assert.equal(f.gold,100);
  const a=Worlds.fresh();
  a.worlds[0].farm=f;a.worlds[0].homes.push({id:'south',garden:1,chest:[{id:'old-item'}]});
  a.worlds[0].slots[0]={uid:'a',bank:{gold:54},horse:{owned:true}};
  const restored=Worlds.normalize(JSON.parse(JSON.stringify(a)));
  assert.equal(restored.worlds[0].farm.gold,100);
  assert.equal(restored.worlds[0].slots[0].bank.gold,54);
  assert.equal(restored.worlds[0].homes[0].chest[0].id,'old-item');
  assert.equal(restored.worlds[1].farm,undefined);
});

test('paid physical and older stable space remain available once after a reload',()=>{
  const f=Farm.create();
  f.stable.capacity=2;
  f.stable.animals.pony={species:'pony',name:'Hazel',cargo:{},rider:null};
  Farm.recordStall(f,'stall-5','south');
  f.sightings.hart={pos:[10,11],life:9,attempt:{v:1,owner:'hero',step:1,rev:1,tamed:40,patience:95,stall:'stall-5'}};
  f.stable.capacity=999;
  const restored=Farm.normalize(f);
  assert.equal(restored.stable.capacity,3);
  assert.equal(restored.stable.legacyCapacity,2);
  assert.deepEqual(Farm.freeStalls(restored),[]);
  assert.equal(Farm.stallFree(restored),true);
  restored.stable.animals.ram={species:'ram',name:'Fennel',cargo:{},rider:null};
  assert.equal(Farm.stallFree(restored),false);
  assert.deepEqual(Farm.normalize(restored),restored);
});

test('overdue care pauses growth and prioritizes manual maturity attribution',()=>{
  const f=Farm.create();f.gold=100;
  const t=oatPlot(f), plant=t.crop, credited=[];
  const advance=ms=>Farm.advance(f,ms,p=>credited.push(p.carer));
  advance(Farm.day);assert.equal(plant.elapsed,0);
  Farm.tend(plant,'farmer');advance(Farm.day);
  assert.equal(plant.elapsed,Farm.day/2);
  Farm.hire(f);Farm.assign(f,Object.keys(f.workers)[0],t.id);advance(Farm.day);
  assert.ok(Farm.ripe(plant));assert.deepEqual(credited,['farmer']);
  advance(Farm.day);assert.deepEqual(credited,['farmer']);
});
test('missed payroll leaves the assigned crop waiting and preserves shared cash',()=>{
  const f=Farm.create();f.gold=13;
  const t=oatPlot(f);Farm.hire(f);
  Farm.advance(f,Farm.day,()=>assert.fail());
  Farm.assign(f,Object.keys(f.workers)[0],t.id);
  Farm.advance(f,1,()=>assert.fail());
  assert.equal(f.gold,0);assert.equal(t.crop.elapsed,0);
});
test('two stands charge real rent, respect regional demand, and never oversell stock',()=>{
  const f=Farm.create();f.gold=30;
  for(const r of [2,5]){
    const s=f.stands[r]=Farm.stand();Farm.rent(f,s);
    s.listings['crop:clover']={...Farm.shelf(),price:12,stock:4};
  }
  assert.equal(Farm.reference(2,'crop:clover'),6);
  assert.equal(Farm.reference(5,'crop:clover'),12);
  Farm.advance(f,Farm.day,()=>assert.fail());
  assert.equal(f.stands[2].listings['crop:clover'].sold,0);
  assert.equal(f.stands[5].listings['crop:clover'].sold,3);
  assert.equal(f.gold,50);
  const copy=Farm.normalize(f);
  for(const s of Object.values(copy.stands))s.renew=false;
  Farm.advance(copy,Farm.day,()=>assert.fail());
  assert.equal(copy.gold,50);
  assert.equal(copy.stands[5].listings['crop:clover'].stock,1);
});
test('market timing is chunk independent and enforces the shared budget per town',()=>{
  function run(step){
    const f=Farm.create();f.gold=8;
    const s=f.stands[5]=Farm.stand();Farm.rent(f,s);s.renew=false;
    s.listings['crop:oats']={...Farm.shelf(),price:8,stock:100};
    s.listings['crop:clover']={...Farm.shelf(),price:12,stock:100};
    s.listings['crop:carrot']={...Farm.shelf(),price:9,stock:100};
    for(let t=0;t<Farm.day;t+=step)Farm.advance(f,Math.min(step,Farm.day-t),()=>assert.fail());
    return [f.gold,s.spent,Object.values(s.listings).map(l=>l.sold)];
  }
  assert.deepEqual(run(Farm.day),run(17));
  assert.ok(run(Farm.day)[0]<=80);
});
test('one failed harvest removes a wild specimen and poison applies once',()=>{
  const f=Farm.create(), actor={sk:{harvesting:95},farmGoods:{}};
  f.patches['7:0']={id:'glassbell',life:11,pos:[22,22]};
  const page={view:'wild',entity:{farmKey:'7:0',life:11}};
  const req=Field.taskRequest(f,actor,'harvest',page);
  const outcome=Field.resolve(f,actor,req,.6,0,()=>assert.fail());
  assert.equal(outcome.hit,30);
  assert.equal(f.patches['7:0'].at,Farm.minute*6);
  assert.equal(Field.resolve(f,actor,req,.6,0,()=>assert.fail()),null);
  assert.deepEqual(actor.farmGoods,{});
});
test('yields and carrier guarantees match their grade and rarity',()=>{
  assert.deepEqual(Farm.harvest('oats',1,.2),{seeds:2,samples:3,hit:0});
  assert.deepEqual(Farm.harvest('oats',.7,.2),{seeds:1,samples:2,hit:0});
  assert.deepEqual(Farm.harvest('silverthorn',.69,.25),{seeds:0,samples:0,hit:0});
  const f=Farm.create();
  for(let n=0;n<49;n++)assert.equal(Farm.seedDrop(f,'b702',.999),null);
  assert.equal(Farm.seedDrop(f,'b702',.999),'seed:glassbell');
  assert.equal(Farm.seedDrop(f,'b702',.999),null);
});
test('last stall reserved with one payment and saved taming resumes on its next prompt',()=>{
  let f=Farm.create();f.stable.capacity=1;f.sightings.hart={life:17,pos:[10,10]};
  const s={uid:'farmer',sk:{taming:30},farmGoods:{'crop:clover':1,'crop:oats':1}},gain=[];
  const page={view:'tame',entity:{species:'hart',life:17}};
  assert.match(Field.taskRequest(f,s,'offer',page,'crop:oats'),/only accepts/);
  const first=Field.taskRequest(f,s,'offer',page,'crop:clover');
  const award=(_,id,gate,q)=>gain.push([id,gate,q]);
  const partial=Field.resolve(f,s,first,1,0,award);
  assert.deepEqual(partial.bars,{tamed:30,patience:95,plate:'tidal-inlet'});
  assert.equal(Farm.occupied(f),1);
  f=Farm.normalize(f);
  assert.equal(Field.resolve(f,s,first,1,0,()=>assert.fail()),null);
  const usable=Field.resolve(f,s,partial.next,.75,0,award);
  const third=Field.resolve(f,s,usable.next,1,0,award);
  assert.equal(Field.resolve(f,s,third.next,1,0,award).tamed,true);
  assert.equal(Object.keys(f.stable.animals).length,1);
  assert.deepEqual(gain,[['taming',30,1],['taming',30,.75],['taming',30,1],['taming',30,1]]);
  assert.deepEqual(s.farmGoods,{'crop:oats':1});
});

test('legacy paid trust, wrong answers, soothe and exact-zero victory preserve one transactional stall',()=>{
  let f=Farm.create();f.stable.capacity=1;
  f.sightings.hart={life:4,pos:[10,10],attempt:{owner:'farmer',step:2,trust:2}};
  f=Farm.normalize(f);
  const page={view:'tame',entity:{species:'hart',life:4}};
  const farmer={uid:'farmer',sk:{taming:30},farmGoods:{'crop:clover':1}};
  const request=()=>Field.taskRequest(f,farmer,'offer',page,'crop:clover');
  assert.equal(Farm.occupied(f),1);
  assert.equal(Field.tameState(f,farmer,page).tamed,66);
  assert.equal(Field.soothe(f,farmer,request()),false);
  assert.match(Field.taskRequest(f,{...farmer,uid:'other'},'offer',page,'crop:clover'),/Another member/);
  const missed=Field.resolve(f,farmer,request(),0,0,()=>assert.fail());
  assert.equal(missed.bars.tamed,66);assert.equal(missed.bars.patience,80);
  assert.equal(Field.soothe(f,farmer,missed.next),true);
  assert.equal(Field.soothe(f,farmer,missed.next),false);
  assert.equal(Farm.foodCount(farmer,'crop:clover'),0);
  f.sightings.hart.attempt.tamed=90;
  f.sightings.hart.attempt.patience=5;
  const victory=Field.resolve(f,farmer,request(),.75,0,()=>{});
  assert.equal(victory.tamed,true);
  assert.equal(victory.bars.patience,0);
  assert.equal(Farm.occupied(f),1);
  assert.equal(f.discoveries.hart,true);
});

test('five failed turns spook an animal, release its stall and invalidate the paid encounter',()=>{
  const f=Farm.create();f.stable.capacity=1;f.sightings.hart={life:5,pos:[10,10]};
  const page={view:'tame',entity:{species:'hart',life:5}};
  const s={uid:'farmer',sk:{taming:30},farmGoods:{'crop:clover':1}};
  const first=Field.taskRequest(f,s,'offer',page,'crop:clover');
  let req=first, result;
  for(let turn=0;turn<5;turn++){
    result=Field.resolve(f,s,req,0,0,()=>assert.fail());
    req=result.next;
  }
  assert.equal(result.spooked,true);
  assert.equal(Farm.occupied(f),0);
  assert.equal(f.sightings.hart.retreat,2*Farm.minute);
  assert.equal(f.discoveries.hart,undefined);
  f.time+=2*Farm.minute;s.farmGoods['crop:clover']=1;
  assert.equal(Field.resolve(f,s,first,1,0,()=>assert.fail()),null);
  assert.equal(s.farmGoods['crop:clover'],1);
});

test('the whole wildlife catalogue has guide pages, a compatible plate, obtainable food and a complete tame',()=>{
  const Catalog=require('../src/taming_catalog'),Habitat=require('../src/taming_habitats');
  const manifest=require('../../arttools/creature_manifest.json');
  const keys=new Set(manifest.map(a=>a.key)), entries=Object.entries(Farm.animals);
  assert.equal(entries.length,38);
  assert.equal(Object.keys(Habitat.plates).length,24);
  assert.deepEqual(Array.from({length:8},(_,index)=>Object.values(Habitat.plates).filter(p=>p.region===index+1).length),Array(8).fill(3));
  for(const size of [1,6,7,12,36]){
    const catalogue=Object.fromEntries(entries.slice(0,size)),{pages}=Catalog.index(catalogue);
    const sorted=Array.from({length:pages},(_,page)=>Catalog.index(catalogue,page).entries).flat();
    assert.equal(pages,Math.ceil(size/6));assert.equal(new Set(sorted.map(r=>r[0])).size,size);
    assert.deepEqual(sorted.map(([,a])=>a.gate),sorted.map(([,a])=>a.gate).sort((a,b)=>a-b));
  }
  for(const [id,a] of entries){
    if(/^a\d/.test(id))assert.ok(keys.has(id),id);
    const key=Farm.foodKey(a),food=Farm.foodInfo(key);
    assert.ok(food?.crop||food?.source,id);
    if(food.crop)assert.ok(Farm.crops[food.crop].gate<=a.gate,id);
    assert.ok(Habitat.compatible(a).length,id);
    const f=Farm.create();f.stable.capacity=1;f.sightings[id]={life:1,pos:[4,4]};
    const actor={uid:'owner',sk:{taming:a.gate},farmGoods:{},food:{},meat:0}, page={view:'tame',entity:{species:id,life:1}};
    if(food.crop)actor.farmGoods[key]=1;
    else if(key==='food:meat')actor.meat=1;
    else actor.food[key.slice(5)]=1;
    let req=Field.taskRequest(f,actor,'offer',page,key),turns=0,result;
    while(req&&turns++<8){result=Field.resolve(f,actor,req,1,0,()=>{});req=result.next;}
    assert.equal(result?.tamed,true,id);
    assert.equal(f.stable.animals[1].species,id);
    assert.equal(Farm.foodCount(actor,key),0,id);
    assert.ok(turns>=3&&turns<=5,id);
  }
});

test('scarcity guarantees survive capped populations and a temporarily obstructed site',()=>{
  let f=Farm.create();
  const all=new Set();
  function site(r,id) {
    if(id==='olm'||r===6&&id==='a30'&&f.time<14*Farm.day)return null;
    return [r+10,id.length+10];
  }
  for(let d=0;d<35;d++){
    f.time=d*Farm.day;
    for(let r=1;r<=8;r++){
      const animals=Field.populate(f,r,site,()=>.999).filter(x=>x.kind==='farmwild');
      assert.ok(animals.length<=Field.visibleLimit);
      for(const a of animals)all.add(a.species);
    }
    f=Farm.normalize(f);
  }
  assert.deepEqual([...all].sort(),Object.keys(Farm.animals).sort());
});

test('ten paid workdays reconcile crop production, stock, wages, rent and cash',()=>{
  const ledger=[];
  for(const [plots,workers,ask] of [[2,0,4],[4,1,4],[4,1,6],[4,0,4],[8,2,4]]){
    const f=Farm.create();f.gold=500;
    const stand=f.stands[1]=Farm.stand();
    const shelf=stand.listings['crop:oats']={...Farm.shelf(),price:ask};
    const fields=Array.from({length:plots},(_,i)=>oatPlot(f,'farm-'+i));
    const capital=500-f.gold-plots; // The first batch is charged as operating supplies.
    f.gold+=plots;
    const opened=f.gold;
    for(let i=0;i<workers;i++){
      Farm.hire(f);
      const id=Object.keys(f.workers).at(-1);
      for(const t of fields.slice(i*2,i*2+2))Farm.assign(f,id,t.id);
    }
    let produced=0,stocked=0,seeds=plots,supplies=0,seedCost=0;
    const mix=[1,1,1,.75,1,1,1,0,1,1];
    for(let day=0;day<10;day++){
      if(day===0)Farm.rent(f,stand);
      for(const [index,t] of fields.entries()){
        const quality=mix[(day+index)%mix.length],out=Farm.harvest('oats',quality,day%3===0?.1:.8);
        assert.ok(seeds>=0);
        if(!seeds){seedCost+=3;f.gold-=3;seeds++;}
        seeds+=out.seeds-1;produced+=out.samples;
        shelf.stock+=out.samples;stocked+=out.samples;
        t.crop=null;
        assert.ok(Farm.sow(f,t,{'seed:oats':1},'oats',0));supplies++;
        if(index>=workers*2)Farm.tend(t.crop,'manual');
      }
      Farm.advance(f,Farm.day/2,()=>{});
      for(const t of fields.slice(workers*2))Farm.tend(t.crop,'manual');
      Farm.advance(f,Farm.day/2,()=>{});
      assert.ok(fields.every(t=>Farm.ripe(t.crop)));
    }
    const rent=stand.rent,wages=workers*12*10,net=shelf.gross-supplies-seedCost-rent-wages;
    assert.equal(f.gold-opened,net);
    assert.equal(produced,stocked);
    assert.equal(stocked,shelf.sold+shelf.stock);
    ledger.push({plots,workers,ask,capital,gross:shelf.gross,supplies,seedCost,rent,wages,net,sold:shelf.sold,left:shelf.stock,seeds});
  }
  const staffed=ledger.find(row=>row.plots===4&&row.workers===1&&row.ask===4);
  assert.ok(staffed.net>=120&&staffed.net<=200,JSON.stringify(staffed));
  if(process.env.BW_FARM_LEDGER==='1')console.table(ledger);
});
