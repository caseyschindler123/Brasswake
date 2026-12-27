'use strict';
const {sourcePath} = require('../source.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const water=require(sourcePath('water_locomotion'));
const pop=require(sourcePath('wilderness_population'));
const profiles=require('../../src/wilderness_species');
const journal=require('../../src/field_journal');
const field=require('../../src/farm_field');
const farm=require('../../src/farm');
const art=require('../../src/field_guide_art');

test('water under a fixed high span shares a tile with the deck, never a pier, rock or a moving bridge',()=>{
  const map={steppedBridgeWater:new Set([27]),bridgeWater:new Set([27,28]),o:[]};
  const surface={deck:true,kind:'river',depth:'deep'};
  const below=i=>water.mode(surface,false,water.channel(map,i));
  assert.equal(water.mode(surface,false),'walk');
  assert.equal(water.mode(surface,true),'walk');
  assert.equal(below(27),'swim');
  assert.equal(below(28),'walk');
  for(const prop of ['boatObstacles','waterSupportCells','waterRockCells']){
    map[prop]=new Set([27]);
    assert.equal(below(27),'walk',prop);
    map[prop].clear();
  }
  map.o[27]=1;
  assert.equal(below(27),'walk');
  map.o[27]=0;
  surface.depth='shallow';
  assert.equal(below(27),'wade');
  surface.ice='stable';
  assert.equal(below(27),'walk');
  surface.kind='lava';
  assert.equal(below(27),'blocked');
});

test('families, ambush, flock and pack roles come from the same species used by the guide',()=>{
  for(const [id,role] of Object.entries({bison:'circle','musk-ox':'circle',a3:'defend',a16:'flock',
    a2:'flee',jaguar:'pack',anaconda:'ambush',b403:'pack'}))
    assert.equal(pop.behavior(profiles.get(id)),role,id);
  const frog=profiles.get('lantern-frog');
  assert.ok(pop.matches(frog,2,'water'));
  assert.ok(!pop.matches(frog,2,'coast'));
  assert.ok(!pop.matches(frog,4,'water'));
});

test('exceptional sightings respect weather, season and time without inventing weather types',()=>{
  const targets=[
    ['mist-stag','spring','dawn','rain','clear'],
    ['ash-phoenix','summer','day','ash','wind'],
    ['lantern-frog','summer','night','mist','clear'],
    ['thunderhorn','spring','day','wind','clear'],
    ['aurora-wolf','winter','night','clear','wind'],
    ['mirage-gazelle','summer','day','clear','ash']
  ];
  for(const [id,season,phase,good,bad] of targets){
    const p=profiles.get(id);
    assert.ok(pop.suitable(p,{season,phase},{kind:good}),id);
    assert.equal(pop.suitable(p,{season,phase},{kind:bad}),false,id);
    assert.equal(pop.active({...p,type:'animal',schedule:'hut'},{season,phase,absoluteDay:1},{kind:bad}),false,id);
  }
  assert.ok(!pop.suitable(profiles.get('lantern-frog'),{season:'winter',phase:'night'},{kind:'rain'}));
});

test('verge harvests preserve regional crops, depleted sites and independent draw order',()=>{
  const state=farm.create();
  const site=(r,id,prev,purpose)=>purpose?.verge;
  const rows=[{x:103,y:97,hab:'water',cropRoll:.2},{x:129,y:97,hab:'forest',cropRoll:.2}];
  const populate=verges=>field.populate(state,2,site,()=>0,()=>{},null,{verges});
  populate(rows);
  const first=state.patches['verge:2:103:97'],second=state.patches['verge:2:129:97'];
  assert.equal(first.id,'clover');
  assert.equal(second.id,'oats');
  state.patches['verge:2:103:97']={pos:first.pos,at:state.time+10};
  populate(rows.slice().reverse());
  assert.equal(state.patches['verge:2:103:97'].id,undefined);
  assert.equal(state.patches['verge:2:129:97'].life,second.life);
  const saved=farm.normalize(state);
  assert.equal(saved.patches['verge:2:129:97'].id,'oats');
  assert.equal(saved.patches['verge:2:103:97'].at,state.time+10);
});

test('each available creature has its own packed field drawing and aliases resolve to the same plate',()=>{
  journal.installWilderness(profiles);
  const hashes=new Set();
  const manifest=require('../../../arttools/packed_manifest.json');
  for(const [id] of journal.entries('creatures')){
    const {image}=art.illustration('creatures',id);
    assert.equal(image,'art/creature-sketches/'+id+'.webp');
    const file=fs.readFileSync(path.resolve(__dirname,'../..',image));
    const hash=createHash('sha256').update(file).digest('hex');
    assert.equal(manifest.find(e=>e.path===image)?.sha256,hash);
    assert.ok(!hashes.has(hash),id);
    hashes.add(hash);
  }
  for(const [alias,id] of Object.entries(profiles.aliases))
    assert.deepEqual(art.illustration('creatures',alias),art.illustration('creatures',id));
  assert.equal(art.illustration('creatures','boss1'),null);
});
