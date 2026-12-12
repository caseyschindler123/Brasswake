const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {test} = require('node:test');
const {runInNewContext} = require('node:vm');
const Farm = require('../src/farm');
const FarmField = require('../src/farm_field');

function fixture() {
  const farm=Farm.create(), cell='0,0', home={id:'farm'};
  const entity={kind:'farmplot',homeId:home.id,cell,tileId:Farm.tileId(home.id,cell)};
  const tile={id:entity.tileId,soil:'tilled',crop:null};
  const actor={inv:[FarmField.tools.hoe],eq:{weapon:FarmField.tools.hoe.id},farmGoods:{'seed:barley':2}};
  farm.parcels[home.id]={tiles:{[cell]:tile}};
  farm.gold=2;
  const state={actor,home,world:0,reachable:true,skill:60,html:'',refreshes:0,commits:0};
  const FarmScreen=runInNewContext(readFileSync(require.resolve('../src/farm_screen'),'utf8')+'\nFarmScreen;',
    {Farm,FarmField,FieldJournal:{books:{},price:0},document:{querySelector:()=>null}});
  const screen=FarmScreen.create({
    farm:()=>farm,character:()=>state.actor,world:()=>state.world,estate:()=>state.home,reach:()=>state.reachable,
    esc:String,sheet:html=>{state.html=html;},toast:()=>{},close:()=>{},skill:()=>state.skill,
    commit:change=>{state.commits++;state.beforeCommit?.();return change();},
    refreshField:()=>{state.refreshes++;},
  });
  const chooseSeed=()=>{
    screen.open('plot',entity,cell);
    const token=state.html.match(/data-token="(\d+)" data-op="chooseSeed"/)[1];
    screen.act({token,op:'chooseSeed',key:'barley'});
  };
  return {farm,entity,tile,actor,state,screen,chooseSeed};
}

test('plot intent checks the current tool, reach, live tile and home without mutating them',()=>{
  const {screen,entity,tile,actor,state,farm}=fixture();
  tile.soil='rough';
  farm.gold=0;
  const before=JSON.stringify({farm,entity,actor});
  assert.equal(screen.plotIntent(entity),'till');
  tile.soil='clear';
  assert.equal(screen.plotIntent(entity),'till');
  tile.soil='rough';
  assert.equal(JSON.stringify({farm,entity,actor}),before);
  assert.equal(state.commits,0);
  state.reachable=false;
  assert.equal(screen.plotIntent(entity),null);
  state.reachable=true;
  state.home=null;
  assert.equal(screen.plotIntent(entity),null);
  state.home={id:entity.homeId};
  assert.equal(screen.plotIntent({...entity,tileId:'stale'}),null);
  actor.eq.weapon=null;
  assert.equal(screen.plotIntent(entity),null);
});

test('seed intent belongs to one actor and world and rechecks stock, gold and skill at settlement',()=>{
  const f=fixture(), {screen,state,entity,farm,actor,tile,chooseSeed}=f;
  assert.equal(screen.plotIntent(entity),null);
  chooseSeed();
  assert.equal(screen.plotIntent(entity),'plant');
  state.world=1;
  assert.equal(screen.plotIntent(entity),null);
  state.world=0;
  state.actor={...actor};
  assert.equal(screen.plotIntent(entity),null);
  state.actor=actor;
  state.skill=59;
  assert.equal(screen.plotIntent(entity),null);
  state.skill=60;
  actor.farmGoods['seed:barley']=0;
  assert.equal(screen.plotIntent(entity),null);
  actor.farmGoods['seed:barley']=2;
  farm.gold=0;
  assert.equal(screen.plotIntent(entity),null);
  farm.gold=2;
  state.beforeCommit=()=>{state.world=1;};
  screen.contact('plot',entity,entity.cell);
  assert.equal(tile.crop,null);
  assert.equal(actor.farmGoods['seed:barley'],2);
  assert.equal(farm.gold,2);
  state.world=0;
  state.beforeCommit=null;
  screen.contact('plot',entity,entity.cell);
  assert.equal(tile.crop.id,'barley');
  assert.equal(actor.farmGoods['seed:barley'],1);
  assert.equal(farm.gold,1);
  assert.equal(state.refreshes,1);
  assert.equal(screen.plotIntent(entity),null);
});
