'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint,reloadField}=require('./player.cjs');
const {account,key}=require('../continuity/data.cjs');

async function run(ctx){
  const {page,log}=ctx, {use}=controls(ctx);
  const progression=account().worlds[0].slots[0].progression;
  progression.xp=667; // The individual skill ceiling reaches 50 at level five.
  const play=await enter(ctx,'Alder',{gold:5000,gscr:2,progression,techniques:{v:1,learned:{'swords.cross-cut':true},equipped:[]},sk:{swords:50,healing:30}});
  // Stage the lawful kill's cargo only. Use the real seller, settlement,
  // live specialist, physical buttons, inventory, device writer and reload.
  const posted=await page.evaluate(()=>{
    const {HOST,makeItem,A,S}=__bw;
    const a=HOST.adventurerRoster().people[2];
    const find=CreatureLoot.dungeonFinds.find(f=>f.id==='hunt-3-weapon');
    const item=EquipmentRules.namedFind(makeItem('epic',8,'weapon','archery',
      {id:'qa-field-bow',random:()=>.1,luck:0}),find);
    const priceBefore=a.purse;
    Adventurers.receive(a,WorldMarket.stamp({items:[item]},a));
    const paid=Adventurers.sell(a,HOST.adventurerWorth,(good,ordinary)=>HOST.adventurerSale(a,1,good,ordinary));
    const row=A.worlds[0].worldMarket?.stock['1:weapon'];
    if(!row || row.lot.item.id!==item.id || a.purse-priceBefore!==paid || paid!==row.bid)
      throw Error('Hunter did not settle one lawful bow');
    return {gold:S.gold,ask:row.ask,serial:row.serial,stats:item.stats,id:item.id};
  });
  const stall=page.locator('[data-menu-page="shop.stallkeeper"]:visible');
  const review=page.locator('[data-menu-page="shop.offer"]:visible');
  const inspect=id=>stall.locator('[data-menu-action="inspect"][data-menu-target="'+id+'"]');
  const confirm=review.locator('[data-menu-action="confirm"]');
  async function visit(role,label){
    await page.evaluate(role=>{
      const e=Scene.find(e=>e.tradeRole===role&&e.tradeTown===1);
      if(!e)throw Error('Missing staffed counter for '+role);
      Scene.hop(...e.tradeCustomer);
      if(!Scene.farmReach(e))throw Error('Counter is unreachable');
    },role);
    await use('#world-contact[aria-label^="'+label+'"]');
    await stall.waitFor();
  }
  const row='exchange:buy:'+posted.serial;
  await visit('weaponsmith','Weaponsmith');
  const filter=id=>stall.locator('[data-menu-action="stock-filter"][data-menu-target="'+id+'"]');
  async function selectStock(id){
    // WebKit can return from tap before the menu's deferred touch activation.
    await use(filter(id));
    await filter(id).and(page.locator('[aria-pressed="true"]')).waitFor();
  }
  assert.equal(await filter('all').getAttribute('aria-pressed'),'true');
  assert.doesNotMatch(await inspect(row).innerText(),/Secondhand|Rare finds/i);
  await selectStock('shop');
  assert.equal(await inspect(row).count(),0);
  await selectStock('traded');
  assert.equal(await stall.locator('[data-menu-action="inspect"]').count(),1);
  await use(inspect(row));
  await review.waitFor();
  assert.match(await review.innerText(),/Traded by/);
  const clock=await page.evaluate(()=>__bw.A.worlds[0].worldMarket.time);
  assert.match(await review.innerText(),/Kingmaker Bow/);
  assert.match(await review.innerText(),/Insurance/);
  await checkpoint(ctx,'secondhand-bow');
  await use(review.locator('[data-menu-action="back"]'));
  assert.equal(await filter('traded').getAttribute('aria-pressed'),'true');
  await use(inspect(row));
  assert.equal(await page.evaluate(()=>__bw.A.worlds[0].worldMarket.time),clock);
  // Fail exactly the first attempted transfer, leaving all other writes intact.
  await page.evaluate(key=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,data){
      if(k===key&&JSON.parse(data).worlds[0].worldMarket?.history.at(-1)?.event==='sold'){
        Storage.prototype.setItem=write;
        throw new Error('Interrupted secondhand purchase');
      }
      return write.call(this,k,data);
    };
  },key);
  await use(confirm);
  await review.getByText(/save could not be written/i).waitFor();
  assert.equal(await page.evaluate(()=>!!__bw.S.tomeLesson),false);
  const live=()=>page.evaluate(id=>{
    const {A,S}=__bw;
    return [S.gold,S.inv.find(i=>i.id===id)?.stats||null,A.worlds[0].worldMarket.stock['1:weapon']?.serial||null];
  },posted.id);
  assert.deepEqual(await live(),[posted.gold,null,posted.serial]);
  await use(confirm);
  await review.getByText(/Bought .*Kingmaker Bow/).waitFor();
  const bought=[posted.gold-posted.ask,posted.stats,null];
  assert.deepEqual(await live(),bought);
  const stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).worlds[0],key);
  assert.equal(stored.worldMarket.history.filter(r=>r.serial===1&&r.event==='sold').length,1);
  assert.equal(stored.slots[0].inv.find(item=>item.id==='qa-field-bow').shopBasis,posted.ask);
  await use(review.locator('[data-menu-action="back"]'));
  await stall.waitFor();
  assert.equal(await inspect(row).count(),0);
  await reloadField(page,log);
  await play();
  assert.deepEqual(await live(),bought);
  await visit('bookseller','Bookseller');
  assert.equal(await filter('all').getAttribute('aria-pressed'),'true');
  await selectStock('traded');
  await stall.getByText('No traded goods available.').waitFor();
  await selectStock('shop');
  const tome=id=>inspect('tome:'+id);
  await checkpoint(ctx,'bookseller-tomes');
  if(ctx.profile.startsWith('phone')){
    const size=page.viewportSize();
    await page.setViewportSize({width:844,height:390});
    await checkpoint(ctx,'bookseller-landscape');
    await selectStock('all');
    await page.setViewportSize(size);
  }
  await use(tome('axes'));
  await review.waitFor();
  assert.equal(await confirm.getAttribute('aria-disabled'),'true');
  assert.match(await review.innerText(),/Requires rank 50/);
  await use(review.locator('[data-menu-action="back"]'));
  await use(tome('swords'));
  await review.waitFor();
  await page.evaluate(key=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,data){
      if(k===key&&JSON.parse(data).worlds[0].slots[0].tomeSkills?.swords){
        Storage.prototype.setItem=write;
        throw new Error('Interrupted tome purchase');
      }
      return write.call(this,k,data);
    };
  },key);
  await use(confirm);
  await review.getByText(/save could not be written/i).waitFor();
  assert.equal(await page.evaluate(()=>!!__bw.S.tomeLesson),false);
  assert.deepEqual(await page.evaluate(()=>[__bw.S.gold,!!__bw.S.tomeSkills?.swords]),[bought[0],false]);
  await use(confirm);
  await review.getByText('Bought Swordsmanship Tome for 1000 gold.').waitFor();
  assert.equal(await page.evaluate(()=>__bw.S.tomeLesson?.skill),'swords');
  await use(review.locator('[data-menu-action="back"]'));
  await use(tome('swords'));
  assert.equal(await confirm.getAttribute('aria-disabled'),'true');
  assert.match(await review.innerText(),/In your Bag/);
  await use(review.locator('[data-menu-action="back"]'));
  assert.deepEqual(await page.evaluate(key=>{
    const hero=JSON.parse(localStorage.getItem(key)).worlds[0].slots[0];
    return [hero.gold,hero.tomeSkills.swords];
  },key),[bought[0]-1000,true]);
  await use(stall.locator('[data-menu-section="services"]'));
  await use(stall.locator('[data-menu-action="service"][data-menu-target="field.reports"]'));
  const reports=page.locator('[data-menu-page="field.reports"]:visible');
  await reports.waitFor();
  await use(reports.locator('[data-menu-action="back"]'));
  await use(stall.locator('[data-menu-section="sell"]'));
  await use(inspect('exchange:sell:gscr:gscr'));
  await review.waitFor();
  await checkpoint(ctx,'secondhand-scroll');
  await use(confirm);
  await review.getByText('Sold Scroll of Study for 75 gold.').waitFor();
  assert.deepEqual(await page.evaluate(key=>{
    const w=JSON.parse(localStorage.getItem(key)).worlds[0];
    return [w.slots[0].gold,w.slots[0].gscr,w.worldMarket.stock['1:scroll'].lot.store];
  },key),[bought[0]-1000+75,1,'gscr']);
  const guide=id=>use('[data-tutorial-focus="tome-'+id+'"]');
  await use(review.locator('[data-menu-action="back"]'));
  await guide('close');
  await guide('bag');
  await guide('book');
  await guide('index');
  await page.locator('[data-tutorial-focus="tome-detail"]').waitFor();
  await checkpoint(ctx,'first-tome');
  await guide('detail');
  await guide('bind');
  await page.locator('[data-tutorial-step="tome-slot"]').waitFor();
  await use('#combat-bar [data-slot="7"]');
  await page.waitForFunction(()=>__bw.S.quickbar.slots[7]?.id==='swords.cross-cut');
  assert.ok(!await page.evaluate(()=>__bw.S.tomeLesson));
  await page.locator('[data-tutorial-step]').waitFor({state:'detached'});
}

module.exports={name:'secondhand-counter',localOnly:true,run,timeout:120000};
