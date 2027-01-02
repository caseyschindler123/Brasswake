'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint,reloadField}=require('./player.cjs');
const plan=require('../../src/tallyport_plan');

async function run(ctx){
  const {page}=ctx,{button,use}=controls(ctx);
  const pos=plan.buildings.find(b=>b.id===7).doors[0].out;
  const play=await enter(ctx,'Cleo',{pos,wv:4,tallyportLayout:plan.layoutRevision,regionalLayout:2,
    gd:3,tut:0,firstDay:{stage:'dojo',version:1},prologue:{v:1,phase:'done',named:true},
    walkAshore:{owner:'c90000',version:1,stop:4,skipped:false,handoff:false}});
  const saved=()=>page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('brasswake.acct.v10')).worlds[0].slots[0],w=s.walkAshore;
    return [s.gold,w.gift?.gold,w.purchase?.price,w.purchase?.stockId,s.inv.filter(i=>i.id===w.purchase?.id).length];
  });
  await button('I’ll ask the Armorer').waitFor();
  assert.deepEqual(await page.evaluate(require('./regional-shops.cjs').regionalShopSurvey),
    {rooms:95,counters:124,homes:53,homesteads:56,outbuildings:11,harbour:15});
  await use(button('I’ll ask the Armorer'));
  await checkpoint(ctx,'forge-bays');
  const failures=await page.evaluate(async()=>{
    const plants=Object.keys(FarmPlantAtlas.crops).map(c=>'plant-'+c).concat(Object.keys(FarmPlantAtlas.wild));
    const keys=plants.map(c=>'farmGoods/specimen:'+c).concat(FishingCatalog.species.map(x=>'catch/'+x.id));
    const slot=document.createElement('div'),canvas=document.createElement('canvas'),bad=[];
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    for(const key of keys){
      slot.replaceChildren();
      if(!MenuInventory.paintKitArt(slot,key)){bad.push(key);continue;}
      const img=slot.firstChild;
      await img.decode();
      canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
      ctx.drawImage(img,0,0);
      const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
      let clear=0,solid=0;
      for(let i=3;i<data.length;i+=4){if(data[i]<5)clear++;if(data[i]>200)solid++;}
      if(clear<.11*canvas.width*canvas.height||!solid)bad.push(key);
    }
    return bad;
  });
  assert.deepEqual(failures,[],'Loose fish and plants have transparent edges and visible artwork');
  await use('#minimap');
  const camera=page.locator('.cmap-continuous');
  await page.waitForFunction(()=>Number(document.querySelector('.cmap-continuous')?.dataset.zoom)>0);
  assert.equal(await camera.locator('.me:visible').count(),1);
  assert.equal(await camera.locator('.cmap-service:visible').count(),0);
  assert.equal(await page.locator('[data-map-pin="town2"],[data-map-destination="town2"]').count(),0);
  for(let i=0;i<9&&await button('Zoom out').isEnabled();i++){
    const from=Number(await camera.getAttribute('data-zoom'));
    await use(button('Zoom out'));
    await page.waitForFunction(s=>Number(document.querySelector('.cmap-continuous')?.dataset.zoom)<s,from);
  }
  assert.ok(await button('Zoom out').isDisabled());
  assert.equal(await camera.locator('.cmap-dot:visible').count(),0);
  await checkpoint(ctx,'world-discoveries');
  await use(button('Center on me'));
  await page.waitForFunction(()=>Number(document.querySelector('.cmap-continuous')?.dataset.zoom)===3);
  await use(button('Zoom in'));
  const pins=page.locator('.cmap-local .cmap-service');
  const smith=pins.filter({has:page.locator('span',{hasText:'Blacksmith'})});
  await smith.waitFor();
  assert.match(await smith.locator('.service-emblem').first().evaluate(e=>getComputedStyle(e).backgroundImage),/shop-signs\.webp/);
  const coin=pins.filter({hasText:'Bank'}).first().locator('.service-emblem').first();
  assert.equal(await coin.evaluate(e=>e.style.backgroundPosition),'100% 60%');
  await page.waitForFunction(()=>document.querySelector('.cmap-local .cmap-service:not([hidden])')?.style.marginLeft);
  const labels=await pins.evaluateAll(els=>{
    const boxes=els.filter(p=>!p.hidden).map(p=>p.getBoundingClientRect());
    for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++){
      const a=boxes[i],b=boxes[j];
      if(a.right>b.left&&b.right>a.left&&a.top<b.bottom&&b.top<a.bottom)throw Error('Overlapping pins '+i+' and '+j);
    }
    return els.map(el=>el.getAttribute('aria-label'));
  });
  for(const role of ['Weaponsmith','Armorer','Stablekeeper','Jeweler','Nursery Keeper','Apothecary','Tool Merchant'])
    assert.ok(labels.some(l=>l.includes(role)),role);
  assert.ok(!labels.some(l=>l.includes('Blackwake')));
  await use(smith);
  const card=page.locator('.cmap-popover:visible');
  await card.waitFor();
  assert.match(await card.innerText(),/Weaponsmith · Armorer/);
  assert.doesNotMatch(await card.innerText(),/Travel/);
  await checkpoint(ctx,'forge-pin');
  await use(button('Close'));
  // Position only. The permanent seller and every quote, debit and receipt must be real.
  await page.evaluate(()=>{
    const e=Scene.find(e=>e.tradeRole==='armorer'&&e.tradeTown===1);
    Scene.hop(...e.tradeCustomer);
    if(!Scene.farmReach(e))throw Error('Staff cannot be reached from their counter');
  });
  const contact=page.locator('#world-contact[aria-label^="Armorer"]');
  await contact.waitFor();
  await use(contact);
  await use('[data-tutorial-focus="gloves-offer"]');
  const review=page.locator('[data-menu-page="shop.offer"]:visible');
  await review.waitFor();
  const stall=page.locator('[data-menu-page="shop.stallkeeper"]');
  async function checkGear(panel) {
    const icon=panel.locator('.menu-ui-icon[data-art-key^="trade-gear:"] img, .menu-ui-icon[data-art-key^="market-item-"] img').first();
    await icon.waitFor();
    await icon.evaluate(async img=>{
      await img.decode();
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    assert.ok((await icon.boundingBox()).width>=24,'Gear artwork must fit the trade slot');
  }
  assert.equal(await stall.count(),1,'The Armorer must use the standard retail menu behind the lesson');
  assert.match(await review.innerText(),/leather gloves/i);
  assert.deepEqual((await saved()).slice(0,2),[120,10]);
  await checkGear(review);
  await checkpoint(ctx,'leather-gloves');
  await use(review.locator('[data-menu-action="confirm"]'));
  const paid=[112,10,8,'basic-gloves',1];
  await page.waitForFunction(()=>__bw.S.walkAshore.purchase?.id);
  assert.deepEqual(await saved(),paid);
  await review.getByText(/Bought Leather gloves for 8 gold/i).waitFor();
  await use(review.locator('[data-menu-action="back"]'));
  await stall.waitFor({state:'visible'});
  await use('[data-tutorial-pause]');
  await page.waitForFunction(()=>__bw.S.walkAshore.paused && !document.querySelector('[data-tutorial-blocked]'));
  const tabs = stall.locator('button[data-menu-section]');
  const sections = await tabs.evaluateAll(nodes=>nodes.map(node=>node.dataset.menuSection));
  assert.deepEqual(sections,['buy','sell','services']);
  assert.doesNotMatch(await stall.innerText(),/Sell unworn gear/);
  await checkGear(stall);
  await checkpoint(ctx,'armorer-buy');
  await use(stall.locator('[data-menu-section="services"]'));
  await stall.locator('[data-menu-action="service"]').first().waitFor();
  assert.doesNotMatch(await stall.innerText(),/Sell unworn gear/);
  await use(stall.locator('[data-menu-section="sell"]'));
  const gloveId=await page.evaluate(()=>__bw.S.walkAshore.purchase.id);
  await use(stall.locator('[data-menu-action="toggle"][data-menu-target="'+gloveId+'"]'));
  await checkGear(stall);
  await checkpoint(ctx,'armorer-sell');
  await use(stall.locator('[data-menu-action="review-sale"]'));
  const sale=page.locator('[data-menu-page="market.sale-review"]:visible');
  await sale.waitFor();
  assert.match(await sale.innerText(),/leather gloves/i);
  assert.equal(await sale.locator('[data-menu-action="confirm-sale"]').isEnabled(),true);
  assert.deepEqual(await saved(),paid);
  await checkGear(sale);
  await checkpoint(ctx,'armorer-sale-review');
  await use(sale.locator('[data-menu-action="back"]'));
  await use(stall.locator('[data-menu-action="clear"]'));
  await use(stall.locator('[data-menu-section="buy"]'));
  await use(stall.locator('[data-menu-action="inspect"][data-menu-target="basic-gloves"]'));
  await review.waitFor();
  await use(review.locator('[data-menu-action="back"]'));
  assert.deepEqual(await saved(),paid);
  // A purchase starts the coin effect on demand. Reloading while its fetch
  // is pending cancels it even though the receipt is already durable.
  await page.waitForFunction(()=>{
    const {loading,queued}=Sound.status().effects;
    return !loading.includes('s_coins')&&!queued.includes('s_coins');
  });
  await reloadField(page);
  await play();
  assert.deepEqual(await saved(),paid);
  assert.ok(await page.evaluate(()=>__bw.S.walkAshore.paused));
  assert.equal(await page.locator('[data-tutorial-focus]').count(),0);
  const {rural,...town}=await page.evaluate(require('./regional-shops.cjs').regionalHallSurvey);
  // The four cove cottages and all 24 camp structures now have fitted, usable floors.
  assert.deepEqual(town,{ground:267,upper:29,cellars:7,galleries:7});
  // All ground floors, then the regional hall survey's floors beyond the harbour.
  const regions=[1,2,3,4,5,6,7,8];
  assert.deepEqual(rural,{
    ground:regions.flatMap(r=>['ruin','shrine','tower'].map(kind=>'p'+r+'-'+kind)),
    upper:regions.slice(1).map(r=>'p'+r+'-tower'),
    cellars:regions.slice(1).map(r=>'p'+r+'-ruin')
  });
  // A travelling buyer uses the same retail surface and its own regional prices.
  const region=await page.evaluate(()=>{
    const {world}=Scene.debug();
    for(const vendor of world.ents.filter(e=>e.kind==='peddler')){
      for(const [dx,dy] of [[1,0],[-1,0],[0,-1],[0,1]]){
        const x=vendor.x+dx,y=vendor.y+dy,i=y*world.w+x;
        if(world.solid[i]||world.occ.has(i)||world.t[i]===4||
          world.ents.some(e=>e!==vendor&&!e.dead&&Math.hypot(x-e.x,y-e.y)<=1))continue;
        Scene.hop(x,y);
        if(Scene.farmReach(vendor))return vendor.r;
      }
    }
    throw Error('No reachable Wayfarer');
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await use('#world-contact[aria-label^="Wayfarer"]:visible');
  await stall.waitFor({state:'visible'});
  assert.deepEqual(await tabs.evaluateAll(nodes=>nodes.map(node=>node.dataset.menuSection)),['buy','sell','services']);
  await use(stall.locator('[data-menu-action="toggle"][data-menu-target="ration"]'));
  await checkpoint(ctx,'wayfarer-buy');
  await use(stall.locator('[data-menu-action="submit"]'));
  await stall.getByText(/Bought .*ration/i).waitFor();
  assert.equal((await saved())[0],paid[0]-3*region);
  await use(stall.locator('[data-menu-action="toggle"][data-menu-target="ration"]'));
  await use(stall.locator('[data-menu-action="increase"]'));
  await stall.getByText('Trail ration × 2',{exact:true}).waitFor();
  await use(stall.locator('[data-menu-action="submit"]'));
  await stall.getByText('Bought Trail ration × 2 for '+6*region+' gold.',{exact:true}).waitFor();
  assert.equal((await saved())[0],paid[0]-9*region);
  await use(stall.locator('[data-menu-section="sell"]'));
  await stall.locator('[data-menu-action="toggle"][data-menu-target="'+gloveId+'"]').waitFor();
  await checkGear(stall);
  await checkpoint(ctx,'wayfarer-sell');
  await use(stall.getByRole('button',{name:'Close',exact:true}));
  const bankId=await page.evaluate(()=>{
    const p=Scene.cartographyCatalogue().find(p=>p.r===1&&p.kind==='service'&&p.type==='bank');
    Scene.hop(p.building.x+p.door.outside.x,p.building.y+p.door.outside.y);
    return p.id;
  });
  await page.waitForFunction(id=>Scene.viewSettled()&&Scene.townCatalogAudit().signs.some(s=>s.id===id),bankId);
  const point=await page.evaluate(id=>{
    const {polygon}=Scene.townCatalogAudit().signs.find(s=>s.id===id);
    const [a,b,c]=polygon,z=Scene.debug().zoom,r=document.querySelector('#stage canvas.game').getBoundingClientRect();
    if(!(a[0]<b[0]&&b[1]<a[1]&&c[1]>b[1]))throw Error('Bank face mirrored or flat');
    const center=[r.left+(a[0]+c[0])*z/2,r.top+(a[1]+c[1])*z/2];
    if(document.elementFromPoint(...center)?.closest('.creature-plate,.npc-nameplate'))throw Error('Nameplate blocks the Bank sign');
    return center;
  },bankId);
  if(ctx.profile.startsWith('phone'))await page.touchscreen.tap(...point);
  else await page.mouse.click(...point);
  const sign=page.locator('[data-menu-page="map.location"] .shop-placard');
  await sign.waitFor();
  const board=sign.locator('img');
  assert.equal(await board.getAttribute('alt'),'Bank. Harbor Counting House. Deposit and withdraw gold. Store belongings');
  await board.evaluate(img=>img.decode());
  assert.equal(await board.evaluate(img=>img.naturalWidth),768);
  assert.equal(await sign.innerText(),'');
  await checkpoint(ctx,'bank-sign');
  // Aim at the visible board. A control locator alone can still hit a collapsed header.
  const close=page.locator('[data-menu-page="map.location"] [data-menu-action="close"]');
  await close.waitFor();
  const hit=await sign.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return [[.08,.12],[.92,.12],[.5,.5],[.08,.88],[.92,.88]].map(([x,y])=>
      document.elementFromPoint(r.x+x*r.width,r.y+y*r.height)?.closest('button')?.dataset.menuAction);
  });
  assert.deepEqual(hit,Array(5).fill('close'),'The entire painted sign must dismiss');
  const rect=await sign.boundingBox();
  const textPoint=[rect.x+rect.width/2,rect.y+rect.height*.8];
  if(ctx.profile.startsWith('phone'))await page.touchscreen.tap(...textPoint);
  else await page.mouse.click(...textPoint);
  await sign.waitFor({state:'hidden'});
  // Sell from the reviewed basket to the personal bank, then spend both
  // balances at the Provisioner. The pack upgrade keeps the same inventory.
  await page.evaluate(()=>{
    const e=Scene.find(row=>row.tradeRole==='provisioner'&&row.tradeTown===1);
    Scene.hop(...e.tradeCustomer);
  });
  await use('#world-contact[aria-label^="Provisioner"]:visible');
  const balances=()=>page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('brasswake.acct.v10')).worlds[0].slots[0];
    return {purse:s.gold,bank:s.bank.gold,tier:s.backpackTier||0,items:s.inv.map(item=>item.id)};
  });
  const beforeSale=await balances();
  await use(stall.locator('[data-menu-section="sell"]'));
  await use(stall.locator('[data-menu-action="toggle"][data-menu-target="'+gloveId+'"]'));
  await use(stall.locator('[data-menu-action="review-sale"]'));
  await sale.waitFor();
  assert.match(await sale.innerText(),/Bag after sale/);
  await use(sale.locator('[data-menu-action="bank-sale"]'));
  await sale.waitFor({state:'hidden'});
  const proceeds=await balances();
  assert.equal(proceeds.purse,beforeSale.purse);
  assert.ok(proceeds.bank>beforeSale.bank);
  assert.deepEqual(proceeds.items,beforeSale.items.filter(id=>id!==gloveId));
  await use(stall.locator('[data-menu-section="buy"]'));
  await use(stall.locator('[data-menu-action="inspect"][data-menu-target="backpack-1"]'));
  await review.waitFor();
  assert.match(await review.innerText(),/Strength.*Purse.*Bank/s);
  assert.equal(await review.locator('img[src="art/ui/pack.webp"]').count(),1);
  await checkpoint(ctx,'pack-review');
  await use(review.locator('[data-menu-action="confirm"]'));
  await review.getByText('Bought Trail Backpack for 150 gold.').waitFor();
  assert.deepEqual(await balances(),{purse:0,bank:proceeds.bank+proceeds.purse-150,tier:1,items:proceeds.items});
}
module.exports={name:'town-trade',localOnly:true,run,timeout:120000};
