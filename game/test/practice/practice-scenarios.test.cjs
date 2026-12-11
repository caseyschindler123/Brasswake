const assert=require('node:assert/strict');
const test=require('node:test');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const FarmField=require('../../src/farm_field');

const dependencies=['CharacterWorlds','CharacterLevels','Progression','Content','Dungeons','ReidLessons',
  'Farm','OutdoorEcology','AdvancementOrders','Prologue','Techniques','PersonalBoats','BoatCargo','ItemMass','Geography'];
const files=['character_worlds','character_levels','progression','quests','dungeons','reid_lessons',
  'farm','outdoor_ecology','advancement_orders','prologue','techniques','personal_boats','boat_cargo','item_mass','geography'];
const native=Object.fromEntries(dependencies.flatMap((symbol,i)=>files[i]?[[symbol,require('../../src/'+files[i])]]:[]));
// Progression uses the browser's shared CharacterLevels binding.
globalThis.CharacterLevels=native.CharacterLevels;
const moduleContext={...native,module:{exports:{}}};
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../../src/practice_scenarios.js'),'utf8'),moduleContext);
const {groups,prepare,enter}=moduleContext.module.exports;

function actorData(){
  return {uid:'practice-fixture',name:'Practice',inv:[],eq:{},seen:{},pages:{},met:{},stats:{q:0,ok:0},
    done:{},mats:{},tabs:{},gd:-1,rival:{},region:1};
}
function prepareActivity(id,options={}){
  const account=native.CharacterWorlds.fresh();
  const actor=actorData();
  account.worlds[account.world].slots[0]=actor;
  const helpers={gear:(w,tier)=>({id:'fixture-weapon',slot:'weapon',w,tier,rarity:'common'})};
  prepare({id,options,account,actor,helpers});
  return {actor,account};
}
function combinations(options){
  if(!options.length)return [{}];
  const [head,...tail]=options;
  return head.choices.flatMap(choice=>combinations(tail).map(other=>({...other,[head.id]:choice.id})));
}

test('each published scenario and selectable combination prepares a bounded valid character',()=>{
  const ids=new Set();
  let prepared=0;
  for(const group of groups){
    assert.ok(group.label);
    for(const scenario of group.scenarios){
      assert.ok(!ids.has(scenario.id),scenario.id);
      ids.add(scenario.id);
      for(const options of combinations(scenario.options)){
        const {actor}=prepareActivity(scenario.id,options);
        const name=scenario.id+' '+JSON.stringify(options);
        assert.ok(native.CharacterLevels.view(actor).ok,name);
        assert.equal(actor.inv.length,1,name);
        const [weapon]=actor.inv;
        assert.equal(weapon.id,'fixture-weapon',name);
        assert.equal(weapon.slot,'weapon',name);
        assert.ok(['swords','fencing','archery','magery'].includes(weapon.w),name);
        const fishingStart=scenario.id==='shore'||scenario.id==='fish-mastery'||
          scenario.id==='reid'&&options.job==='fishing'||scenario.id==='order'&&options.job==='water';
        const rod=native.ReidLessons.rodItem(actor);
        assert.equal(native.ReidLessons.ownsRod(actor),fishingStart,name);
        assert.equal(native.ReidLessons.hasEquippedRod(actor),fishingStart,name);
        if(fishingStart){
          assert.equal(rod?.slot,'weapon',name);
          assert.equal(actor.eq.weapon,rod.id,name);
          assert.equal(actor.fishingRod.equipped,undefined,name);
        }else{
          assert.equal(rod,null,name);
          assert.equal(actor.eq.weapon,weapon.id,name);
        }
        assert.ok(actor.gold>=0&&actor.gold<=1000,name);
        assert.ok(Number.isInteger(actor.region)&&actor.region>=1&&actor.region<=8,name);
        assert.equal(actor.stats.q,0,name);
        prepared++;
      }
    }
  }
  assert.ok(prepared>=90);
});

test('shore practice starts dry with an equipped owned rod and no fish credited',()=>{
  for(const rank of [0,45,100]){
    const {actor}=prepareActivity('shore',{rank:String(rank)});
    assert.deepEqual(Array.from(actor.pos),native.Geography.fromTownSurvey(1,292,910));
    assert.equal(actor.sk.fishing,rank);
    assert.ok(native.ReidLessons.ownsRod(actor));
    assert.ok(native.ReidLessons.hasEquippedRod(actor));
    assert.equal(actor.ecologyRareFish,undefined);
  }
  const {actor}=prepareActivity('reid',{job:'fishing'});
  assert.equal(native.ReidLessons.state(actor).active,'fishing');
  assert.equal(native.ReidLessons.completed(actor,'fishing'),false);
});

test('boat practice starts with exact cargo and skips a berth that is about to lose its fishing patch',()=>{
  for(const {id:hull,capacityGrams} of native.PersonalBoats.classes){
    const options={rank:'100',start:hull+'-loaded'};
    const {account,actor}=prepareActivity('shore',options);
    let dock,visited=0;
    const scene={
      hop(x,y){
        dock=native.PersonalBoats.launchDocks.find(site=>site.x===x&&site.y===y);
        visited++;
      },
      boatDock:()=>dock,
      boatBerths:()=>[[dock.x+dock.dx,dock.y+dock.dy,dock.x,dock.y]],
      riverPracticeStarts:()=>[{x:dock.x+dock.dx*3,y:dock.y+dock.dy*3,heading:0,land:null,anchored:false}],
      practiceFishableWater:()=>false,
      load(){},
      piloting:()=>actor.boats.active,
      advanceBoatFromDock:()=>false,
      fishingTargets:()=>[{patchExpires:Date.now()+(visited===1?3000:30000)}],
    };
    enter({id:'shore',options,account,actor,scene,helpers:{}});
    assert.equal(visited,2);
    assert.equal(actor.boats.fleet.length,1);
    if(hull===native.PersonalBoats.riverboat.id){
      assert.equal(actor.boats.fleet[0].land,null);
      assert.equal(actor.boats.fleet[0].anchored,false);
    }
    const held=native.BoatCargo.view(actor,account.world,actor.boats.active);
    assert.equal(held.hull,hull);
    assert.equal(held.capacityGrams,capacityGrams);
    assert.ok(held.freeMg>=40_000 && held.freeMg<48_000);
    assert.equal(held.entries.length,2);
    assert.equal(actor.fishingCast,undefined);
    assert.equal(actor.stats.q,0);
    assert.ok(actor.gold>0 && actor.gold<500);
  }
});

test('riverboat practice can start at fishable current between natural fishing patches',()=>{
  const {account,actor}=prepareActivity('shore',{rank:'45',start:'riverboat'});
  const dock=native.PersonalBoats.docks[0];
  const start={x:dock.x+dock.dx*3,y:dock.y+dock.dy*3,heading:0,land:null,anchored:false};
  const scene={
    hop(){},load(){},
    boatDock:()=>dock,
    boatBerths:()=>[[dock.x+dock.dx,dock.y+dock.dy,dock.x,dock.y]],
    riverPracticeStarts:()=>[start],
    piloting:()=>actor.boats.active,
    fishingTargets:()=>[],
    practiceFishableWater:()=>true
  };
  enter({id:'shore',options:{rank:'45',start:'riverboat'},account,actor,scene,helpers:{}});
  const boat=actor.boats.fleet[0];
  assert.deepEqual([boat.x,boat.y,boat.land,boat.anchored],[start.x,start.y,null,false]);
  assert.equal(actor.fishingCast,undefined);
});

test('the native sighting limit leaves room for the pony in taming and order practice',()=>{
  for(const [id,options] of [['tame',{}],['order',{job:'animal'}]]){
    const {actor,account}=prepareActivity(id,options);
    const farm=account.worlds[account.world].farm;
    const contacts=FarmField.populate(farm,actor.region,()=>[400,700],()=>0);
    assert.deepEqual(contacts.filter(contact=>contact.kind==='farmwild').map(contact=>contact.species),['pony']);
    assert.equal(farm.sightings.pony.attempt,undefined);
  }
});

test('one selection cannot grant an unfixed option or start an unknown scenario',()=>{
  const {actor}=prepareActivity('combat',{build:'unknown',opponent:'__proto__',gold:900000});
  assert.equal(actor.path,'warrior');
  assert.equal(actor.inv[0].w,'swords');
  assert.equal(actor.region,1);
  assert.equal(actor.gold,500);
  assert.throws(()=>prepareActivity('__proto__'),/Unknown practice activity/);
});

test('the native order, progression, prologue and dungeon prerequisites agree with each preset',()=>{
  const {actor,account}=prepareActivity('order',{job:'sponsor'});
  const active=account.worlds[account.world].advancementOrders.active[actor.uid];
  assert.equal(active.order,'fittings');
  assert.ok(active.sponsor.uncommon>=6);
  const mastery=prepareActivity('fish-mastery');
  assert.equal(native.CharacterLevels.view(mastery.actor).level,55);
  assert.equal(native.OutdoorEcology.species(mastery.actor.ecologyRareFish.species).band,2);
  const cargo=prepareActivity('intro',{lesson:'cargo'}).actor;
  assert.equal(native.Prologue.normalize(cargo.prologue).phase,'cargo');
  const record=prepareActivity('dungeon',{job:'record'}).actor;
  assert.ok(native.Dungeons.build(record.dungeon.r,record.dungeon.f).entities.some(entity=>entity.record));
});
