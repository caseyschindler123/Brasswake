'use strict';
const assert=require('node:assert/strict');
const {enter,controls,checkpoint}=require('./player.cjs');

// Start a legacy character with a purchased Lantern and enough cash for both
// offers. Position by the stable. Open, review, buy and switch through the UI.
async function run(ctx) {
  const {page}=ctx, {use,button}=controls(ctx);
  const date=new Date('2026-12-28T01:23:45Z');
  await page.clock.setFixedTime(date);
  const play=await enter(ctx,'Cora',{gold:16000,horse:{owned:true,breed:'lantern-palomino'}});
  await page.evaluate(()=>{
    const keeper=Scene.find(e=>e.kind==='stablekeep'&&e.r===1);
    for(const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]]){
      Scene.hop(keeper.x+dx,keeper.y+dy);
      if(Scene.farmReach(keeper))return;
    }
    throw Error('No reachable stall');
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await page.locator('#world-contact[aria-label^="Stable"]').waitFor();
  await checkpoint(ctx,'stable-stalls');
  await use('#world-contact');
  const shop=page.locator('[data-menu-page="services.stable"]:visible');
  const row=type=>shop.locator('[data-menu-action="inspect"]').filter({hasText:type});
  const panel=page.locator('#registered-menu [data-menu-page]:visible');
  const confirm=panel.locator('[data-menu-action="confirm"]');
  const status=()=>page.evaluate(()=>{
    const {horse,gold}=__bw.S;
    return [gold,horse.breed,horse.grade,horse.collection.length];
  });
  await row('Visiting').waitFor();
  assert.match(await shop.innerText(),/Tallyport · Prize Brine Coast Cob · 15,000 gold · 1.85× on roads · 46h 37m left/);
  assert.ok(await row('Visiting').locator('.menu-ui-amount-value').evaluate(el=>{
    const range=document.createRange();
    range.selectNodeContents(el);
    return range.getClientRects().length===1;
  }), 'The stable price wraps');
  await checkpoint(ctx,'stable-stock');
  await use(row('Visiting'));
  await confirm.waitFor();
  await checkpoint(ctx,'stable-offer');
  await page.clock.setFixedTime(new Date('2026-12-30T00:00:00Z'));
  await use(confirm);
  await page.locator('#toast').filter({hasText:/offer changed/}).waitFor();
  assert.deepEqual(await status(),[16000,'lantern-palomino','lantern',1]);
  await page.clock.setFixedTime(date);
  await use(button('Back'));

  async function trade(rowToUse,verb,receipt){
    await use(rowToUse);
    await use(button(verb));
    await panel.filter({hasText:receipt}).waitFor();
    await use(button('Back'));
  }
  await trade(row('Local'),'Buy','Bought Brine Coast Cob for 650 gold.');
  await trade(row('Visiting'),'Buy','Bought Prize Brine Coast Cob for 15000 gold.');
  await shop.filter({hasText:'Owned'}).waitFor();
  assert.deepEqual(await status(),[350,'lantern-palomino','lantern',3]);
  await trade(row('Prize Brine Coast Cob'),'Make active','Updated Prize Brine Coast Cob.');
  assert.deepEqual(await status(),[350,'brine-coast-cob','prize',3]);
  await row('Active').filter({hasText:'Prize'}).waitFor();
  await checkpoint(ctx,'stable-active');
  await use(button('Close'));
  await page.evaluate(()=>{
    const keeper=Scene.find(e=>e.kind==='stablekeep'&&e.r===1);
    const {world}=Scene.debug();
    for(let dy=1;dy<=20;dy++)for(let dx=-8;dx<=8;dx++){
      const x=keeper.x+dx,y=keeper.y+dy;
      if(![2,3].includes(world.t[y*world.w+x]))continue;
      Scene.hop(x,y);
      if(Scene.outdoors() && Scene.onRidingRoad())return;
    }
    throw Error('No road outside stable');
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await use(button('Character'));
  const stats=page.locator('#registered-menu select:visible, #registered-menu button[data-menu-section="stats"]:visible').first();
  await stats.waitFor();
  if(await stats.evaluate(el=>el.tagName==='SELECT'))await stats.selectOption('stats');
  else await use(stats);
  await use(button('Mount horse'));
  await button('Dismount').waitFor();
  await use(button('Close'));
  await panel.waitFor({state:'hidden'});
  await page.waitForFunction(()=>Scene.debug().heroPaintImage()?.mounted);
  const ratio=await page.evaluate(()=>__bw.HOST.travelSpeed(true,1)/__bw.HOST.travelSpeed(false,1));
  assert.ok(Math.abs(ratio-1.85)<1e-6);
  await checkpoint(ctx,'stable-riding');
  await page.reload({waitUntil:'domcontentloaded'});
  await play();
  assert.deepEqual(await status(),[350,'brine-coast-cob','prize',3]);
}
module.exports={name:'stable-market',localOnly:true,run,timeout:120000};
