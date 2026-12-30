'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint,reloadField}=require('./player.cjs');
const moves=require('../../src/techniques');

async function run(ctx){
  const {page,profile,log}=ctx, {button,use}=controls(ctx);
  if(profile.startsWith('phone'))await page.setViewportSize({width:844,height:390});
  const spell='magery.fireball';
  const play=await enter(ctx,'Cora',{gd:-1,firstDay:null,hp:50,food:{loaf:2},
    techniques:{v:1,learned:{[spell]:true},equipped:[spell]}});
  const slot=i=>'#combat-bar [data-slot="'+i+'"]';
  const picker=page.locator('[data-menu-page="character.loadout"]:visible');
  const edit=page.locator('#combat-bar [data-quick-lock]');
  const row=id=>'[data-menu-target="'+id+'"]:visible';
  const inspect=()=>page.evaluate(()=>{
    const {hp,food,quickbar}=__bw.S;
    return {hp,bread:food.loaf,slots:quickbar.slots};
  });
  const initial=await inspect();
  assert.equal(initial.slots.length,8);
  assert.deepEqual(initial.slots[0],{kind:'action',id:spell});
  assert.deepEqual(initial.slots[4],{kind:'item',id:'bandages'});
  await use(button('Character'));
  await use('button[data-menu-section="techniques"]:visible');
  // WebKit can release the tap while the five Attributes cards are still active.
  await page.locator('button[data-menu-section="techniques"][aria-current="true"]:visible').waitFor();
  const cards=page.locator('[data-menu-page="character"] [data-menu-action="character.inspect"]');
  const basics=['swords','fencing','archery','magery','axes','maces'].filter(id=>moves.basic(id));
  assert.equal(await cards.count(),moves.catalog.length+basics.length+Number(!!moves.get('backstab')));
  await use(row('filter-known'));
  await checkpoint(ctx,'known-abilities');
  await use(row(spell));
  await use(row('bind'));
  await picker.waitFor();
  await use(slot(7));
  await picker.waitFor({state:'hidden'});
  await page.locator(slot(7)+'[data-id="magery.fireball"]').waitFor();
  const bound=await inspect();
  assert.equal(bound.slots[0],null);
  assert.deepEqual(bound.slots[7],initial.slots[0]);
  await use(button('Close'));
  await page.locator('[data-menu-page="character.detail"]').waitFor({state:'hidden'});
  await use(slot(2));
  await use('[data-menu-action="character.loadout"][data-menu-target*="food/loaf"]:visible');
  await picker.waitFor({state:'hidden'});
  const before=await inspect();
  assert.deepEqual(before.slots[2],{kind:'item',id:'food/loaf'});
  assert.equal(before.bread,2);
  assert.equal(before.hp,initial.hp);
  await use(edit);
  await edit.filter({hasText:'Done'}).waitFor();
  await use(slot(2));
  await picker.waitFor();
  await checkpoint(ctx,'edit-consumable');
  assert.deepEqual(await inspect(),before,'Editing cannot consume an item');
  await use(button('Close'));
  await picker.waitFor({state:'hidden'});
  await use(edit);
  await edit.filter({hasText:'Edit'}).waitFor();
  await use(slot(2));
  await page.locator(slot(2)).filter({hasText:'1 left'}).waitFor();
  const after={...before,bread:1,hp:before.hp+12};
  assert.deepEqual(await inspect(),after,'Exactly one loaf is eaten');
  await reloadField(page,log);
  await play();
  assert.deepEqual(await inspect(),after,'Reload preserves assignments, count and health');
  await checkpoint(ctx,'restored-quickbar');
}

module.exports={name:'quickbar-bindings',localOnly:true,run,timeout:120000};
