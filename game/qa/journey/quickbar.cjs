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
  const inspectLock=async editing=>{
    const lock=page.locator('#combat-bar [data-quick-lock][aria-pressed="'+editing+'"]');
    await lock.waitFor();
    const box=await lock.evaluate(el=>{
      const rect=node=>node.getBoundingClientRect(),r=rect(el),rail=rect(el.parentElement);
      const basic=rect(el.parentElement.querySelector('.combat-action.basic'));
      const first=rect(el.parentElement.querySelector('[data-slot="0"]'));
      return {asset:getComputedStyle(el.querySelector('i')).backgroundImage,
        within:r.left>=rail.left&&r.right<=rail.right&&r.bottom<=rail.bottom&&r.top>=rail.top,
        between:r.top>=basic.bottom&&r.bottom<=first.top,
        target:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
    });
    assert.ok(box.within&&box.between&&box.target,'Lock sits inside the landscape rail, between fixed and editable controls');
    assert.match(box.asset,editing?/open\.webp/:/shut\.webp/);
    assert.equal(await lock.locator('span').isVisible(),editing);
  };
  const row=id=>'[data-menu-target="'+id+'"]:visible';
  const inspect=()=>page.evaluate(()=>{
    const {hp,food,quickbar}=__bw.S;
    return {hp,bread:food.loaf,slots:quickbar.slots};
  });
  const initial=await inspect();
  assert.equal(initial.slots.length,8);
  assert.deepEqual(initial.slots[0],{kind:'action',id:spell});
  assert.deepEqual(initial.slots[4],{kind:'item',id:'bandages'});
  await inspectLock(false);
  await page.locator('#combat-bar .basic [data-action-art="recover"]').waitFor();
  await use(button('Character'));
  await use('button[data-menu-section="techniques"]:visible');
  // WebKit can release the tap while the five Attributes cards are still active.
  await page.locator('button[data-menu-section="techniques"][aria-current="true"]:visible').waitFor();
  const cards=page.locator('[data-menu-page="character"] [data-menu-action="character.inspect"]');
  const basics=['swords','fencing','archery','magery','axes','maces'].filter(id=>moves.basic(id));
  assert.equal(await cards.count(),moves.catalog.length+basics.length+Number(!!moves.get('backstab')));
  const art=await cards.evaluateAll(nodes=>nodes.map(node=>{
    const cell=node.querySelector('[data-action-art]');
    if(!cell || cell.dataset.actionArt!==node.dataset.menuTarget)return null;
    return cell.style.backgroundImage+' '+cell.style.backgroundPosition;
  }));
  assert(!art.includes(null),'Each ability shows its own icon');
  assert.equal(new Set(art).size,art.length,'No duplicate cells');
  await use(row('filter-known'));
  await checkpoint(ctx,'known-abilities');
  await use(row(spell));
  await page.locator('[data-menu-page="character.detail"] [data-action-art="magery.fireball"]').waitFor();
  await use(row('bind'));
  await picker.waitFor();
  await use(slot(7));
  await picker.waitFor({state:'hidden'});
  await page.locator(slot(7)+'[data-id="magery.fireball"]').waitFor();
  await page.locator(slot(7)+' [data-action-art="magery.fireball"]').waitFor();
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
  await inspectLock(true);
  await use(slot(2));
  await picker.waitFor();
  await checkpoint(ctx,'edit-consumable');
  assert.deepEqual(await inspect(),before,'Editing cannot consume an item');
  await use(button('Close'));
  await picker.waitFor({state:'hidden'});
  await use(edit);
  await inspectLock(false);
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
