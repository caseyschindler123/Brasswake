'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint,reloadField}=require('./player.cjs');
const moves=require('../../src/techniques');

async function run(ctx){
  const {page,profile,log}=ctx, {button,use}=controls(ctx);
  if(profile.startsWith('phone'))await page.setViewportSize({width:844,height:390});
  const spell='magery.fireball';
  const play=await enter(ctx,'Cora',{gd:-1,firstDay:null,hp:50,food:{loaf:2},scr:{'tech:magery.poison':1},tomeSkills:Object.fromEntries(moves.tomeIds.map(id=>[id,true])),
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
  await use(button('Bag'));
  const scroll=page.locator('[data-menu-page="bag.items"] [data-menu-row*="tech:magery.poison"]');
  await scroll.waitFor();
  assert.equal(await scroll.locator('.material-icon').count(),1,'The loose scroll uses transparent inventory art');
  assert.equal(await scroll.locator('.ability-icon').count(),0,'No dark action tile on the leather');
  // Every learned or discoverable move still has its own painted cell in its book.
  // Wait for the selection to take effect before reading the entire book.
  const filterBook=async target=>{
    await use(row(target));
    await page.locator(row(target)+'[aria-pressed="true"]').waitFor();
  };
  const painted=new Set();
  for (const id of moves.tomeIds.filter(id=>id!=='magery')) {
    await use('[data-pack-id="'+id+'"]:visible');
    await filterBook('filter-all');
    const expected=moves.tomeMoves(id).map(d=>d.id);
    if(id==='theft')expected.push('backstab');
    const book=page.locator('[data-tome] [data-menu-action="character.inspect"]');
    const icons=await book.evaluateAll(nodes=>nodes.map(node=>{
      const art=node.querySelector('[data-action-art]');
      return [node.dataset.menuTarget,art?.dataset.actionArt,art?.style.backgroundImage+' '+art?.style.backgroundPosition];
    }));
    assert.deepEqual(icons.map(i=>i[0]).sort(),expected.sort());
    for (const [move,icon,cell] of icons) {
      assert.equal(icon,move);
      assert(!painted.has(cell),'Each ability shows its own icon');
      painted.add(cell);
    }
    await use('[data-menu-action="back"]:visible');
  }
  await use('[data-pack-id="magery"]:visible');
  await page.locator('[data-tome]').waitFor();
  assert.equal(await page.locator(row('filter-known')).getAttribute('aria-pressed'),'true');
  await filterBook('filter-available');
  const cards=page.locator('[data-menu-page="character"] [data-menu-action="character.inspect"]');
  const available=page.locator(row('filter-available'));
  assert.equal(await available.getAttribute('aria-pressed'),'true');
  const rank=await page.evaluate(()=>__bw.S.sk.magery);
  assert.equal(await page.locator(row(spell)).count(),Number(rank>=moves.get(spell).requirement));
  await filterBook('filter-all');
  assert.equal(await cards.count(),moves.catalog.filter(d=>d.skill==='magery').length);
  assert.equal(await cards.locator('xpath=self::*[starts-with(@data-menu-target,"basic.")]').count(),0);
  const art=await cards.evaluateAll(nodes=>nodes.map(node=>{
    const cell=node.querySelector('[data-action-art]');
    if(!cell || cell.dataset.actionArt!==node.dataset.menuTarget)return null;
    return cell.style.backgroundImage+' '+cell.style.backgroundPosition;
  }));
  assert(!art.includes(null),'Each ability shows its own icon');
  assert.equal(new Set(art).size,art.length,'No duplicate cells');
  assert.equal(new Set([...painted,...art]).size,moves.catalog.length+1);
  const unknown=moves.tomeMoves('magery').find(move=>move.id!==spell);
  await use(row(unknown.id));
  await page.locator('[data-menu-page="character.detail"] [data-action-art="'+unknown.id+'"]').waitFor();
  await use('[data-menu-action="back"]:visible');
  await use(row('filter-known'));
  await checkpoint(ctx,'known-abilities');
  await use(row(spell));
  const card=page.locator('.character-reference:visible');
  await card.waitFor();
  assert.equal(await card.locator('progress').getAttribute('max'),'60');
  assert.match(await card.innerText(),/10 mana/);
  await checkpoint(ctx,'ability-card');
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
  const bread=page.locator(slot(2));
  const count=bread.locator('.menu-inventory-count:visible');
  assert.equal(await count.innerText(),'2');
  assert.equal(await bread.getAttribute('data-kind'),'item');
  assert.equal(await page.locator(slot(7)).getAttribute('data-kind'),'action');
  assert.equal(await page.locator('#combat-bar :is(.action-label,.action-meta,.action-slot):visible').count(),0);
  const inspectShortcut=async (shortcut,pattern)=>{
    const bounds=await shortcut.boundingBox();
    await page.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
    await page.mouse.down();
    const card=page.locator('#quick-detail');
    try {
      await card.waitFor();
      assert.match(await card.innerText(),pattern);
      const r=await card.boundingBox(),view=page.viewportSize();
      assert.ok(r.x>=0 && r.y>=0 && r.x+r.width<=view.width && r.y+r.height<=view.height);
      assert.ok(r.y+r.height<bounds.y || r.x+r.width<bounds.x);
      await checkpoint(ctx,'inspect-'+await shortcut.getAttribute('data-slot'));
    } finally { await page.mouse.up(); }
    await card.waitFor({state:'detached'});
    assert.deepEqual(await inspect(),before,'Releasing a hold never activates the shortcut');
  };
  await inspectShortcut(bread,/Restores 12 HP/);
  await inspectShortcut(page.locator(slot(7)),/10 mana/);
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
  await count.filter({hasText:/^1$/}).waitFor();
  assert.match(await bread.getAttribute('aria-label'),/1 left/);
  const after={...before,bread:1,hp:before.hp+12};
  assert.deepEqual(await inspect(),after,'Exactly one loaf is eaten');
  await reloadField(page,log);
  await play();
  assert.deepEqual(await inspect(),after,'Reload preserves assignments, count and health');
  await checkpoint(ctx,'restored-quickbar');
}

module.exports={name:'quickbar-bindings',localOnly:true,run,timeout:120000};
