const test = require('node:test');
const assert = require('node:assert/strict');
const Farm = require('../src/farm');
const Field = require('../src/farm_field');
const Ecology = require('../src/outdoor_ecology');
const Vision = require('../src/mushroom_effects');
const Clock = require('../src/world_calendar');
const {random} = require('./balance/progression-release-support.cjs');

function seasonStudy(seed, season) {
  const region=6, roll=random(seed), farm=Farm.create();
  farm.gold=40;
  const actor={sk:{harvesting:70},farmGoods:{}};
  const calendar=Clock.snapshot({...Clock.fresh(),elapsedMs:(season==='winter'?35:15)*Clock.DAY});
  const stand=farm.stands[region]=Farm.stand();
  assert.ok(Farm.rent(farm,stand));
  const money=()=>Object.values(stand.listings).reduce((sum,shelf)=>sum+shelf.gross,0);
  const land=(_region,_id,previous,_purpose,key)=>previous??[100+farm.serial,100];
  const waterbank=(_region,_key,previous)=>previous??[100+farm.serial,101];
  const totals={opportunities:0,harvests:0,units:0,stocked:0,doses:0,cash:0,rent:0,net:0,remaining:0};
  for(let minute=0;minute<60;minute++){
    const entities=Field.populate(farm,region,land,roll,()=>{},waterbank,{calendar,region});
    totals.opportunities+=entities.filter(e=>e.kind==='farmplant').length;
    const target=entities.find(e=>e.kind==='farmplant'&&!e.farmKey.includes(':legend:')&&
      Field.taskRequest(farm,actor,'harvest',{view:'wild',entity:e})?.op==='harvest');
    if(target){
      const request=Field.taskRequest(farm,actor,'harvest',{view:'wild',entity:target});
      const result=Field.resolve(farm,actor,request,roll()<.1?0:1,roll(),()=>{});
      if(result?.progress){
        totals.harvests++;
        totals.units+=result.progress.samples;
      }
    }
    for(const [key,count] of Object.entries(actor.farmGoods)){
      const row=Ecology.item(key), effect=row&&Vision.info(row.key);
      if(effect&&row.use!=='Mastery'&&!Vision.active(actor)&&minute%15===0){
        assert.ok(Vision.start(actor,effect.id,0));
        assert.ok(Farm.change(actor.farmGoods,key,-1));
        totals.doses++;
        continue;
      }
      const price=Math.max(1,Math.floor(Farm.reference(region,key,calendar)));
      if(!Farm.demand(region,key,price,calendar))continue;
      const shelf=stand.listings[key]??=Farm.shelf();
      shelf.price=price;
      shelf.stock+=count;
      totals.stocked+=count;
      assert.ok(Farm.change(actor.farmGoods,key,-count));
    }
    Vision.advance(actor,Clock.MINUTE);
    Farm.advance(farm,Farm.minute,()=>{},{calendar});
  }
  totals.cash=money();
  totals.rent=stand.rent;
  totals.net=totals.cash-totals.rent;
  totals.remaining=Farm.size(actor.farmGoods)+Object.values(stand.listings).reduce((sum,shelf)=>sum+shelf.stock,0);
  assert.equal(farm.gold,40+totals.net);
  return totals;
}

test('Kell seasonal forage control tracks realized stall earnings and retained stock separately',()=>{
  const report={};
  for(const season of ['summer','winter']){
    const trials=Array.from({length:12},(_,i)=>seasonStudy(2027+i,season));
    const means=Object.fromEntries(Object.keys(trials[0]).map(key=>[key,
      Math.round(trials.reduce((sum,trial)=>sum+trial[key],0)*10/trials.length)/10]));
    report[season]=means;
  }
  assert.ok(report.summer.cash>0&&report.winter.cash>0);
  assert.ok(report.winter.opportunities<report.summer.opportunities*.5);
  assert.ok(report.summer.harvests>report.winter.harvests);
  // This one-hour controlled budget check is not a player journey or an earnings target.
  console.log('Kell matched one-hour field/stall controls',JSON.stringify(report));
});
const Sneaking = require('../src/sneaking');
const Progression = require('../src/progression');
const Rewards = require('../src/advancement_rewards');

test('effect benefits end with the same eligible duration as their presentation',()=>{
  const actor={attr:{int:50,dex:40},sk:{meditation:20},mana:0,stamina:0,region:6,inv:[],eq:{}};
  assert.ok(Vision.start(actor,'ghostcap',0));
  const concealment={hidden:true};
  assert.equal(Sneaking.detection(concealment,0,1.5,true,true),true);
  assert.equal(Sneaking.detection(concealment,0,1.5,true,true,Vision.active(actor)?.id==='ghostcap'),false);
  assert.equal(Vision.advance(actor,1800000),true);
  assert.equal(Sneaking.detection(concealment,0,1.5,true,true,Vision.active(actor)?.id==='ghostcap'),true);
  const control=Progression.recover(actor);
  actor.mana=0;
  assert.ok(Vision.start(actor,'dragons-eye',0));
  const boosted=Progression.recover(actor,false,Vision.active(actor)?.id==='dragons-eye');
  assert.ok(boosted>control&&boosted-control<=8);
  assert.equal(Vision.advance(actor,1800000),true);
  actor.mana=0;
  assert.equal(Progression.recover(actor,false,Vision.active(actor)?.id==='dragons-eye'),control);
  assert.ok(Vision.start(actor,'liberty-cap',0));
  assert.equal(Vision.active(actor).remainingMs,3600000);
  const xp=Rewards.outcomeBoost({rawLearn:200,restedActive:true,libertyCap:Vision.active(actor)?.id==='liberty-cap'});
  assert.equal(xp.study,.1);
  assert.equal(xp.total,.125);
});
