'use strict';
const assert = require('node:assert/strict');
const {open, controls, checkpoint, scene, frames, reloadField, muteUnsupported} = require('./player.cjs');

async function character(page) {
  return page.evaluate(() => {
    const account = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const world = account.worlds[account.world];
    const actor = world.slots[world.cur];
    const weapon=actor.inv.find(item=>item.id===actor.eq.weapon);
    if (!weapon?.bound || !weapon.bless || weapon.starterOwner!==actor.uid || actor.starterWeapon?.id!==weapon.id)
      throw Error('The exact issued weapon should remain blessed and bound');
    return {name: actor.name, uid: actor.uid, path: actor.path, main: world.main === world.cur,
      gold: actor.gold, phase: actor.prologue.phase, intro: actor.tut, starter: !!actor.eq.weapon};
  });
}

async function choose(ctx) {
  const {page} = ctx;
  const {button, use} = controls(ctx);
  await open(ctx);
  await muteUnsupported(ctx);
  await use(page.locator('[data-menu-action="session.new"]').first());
  await page.getByLabel('Name', {exact:true}).fill('Mira');
  const next = button('Next');
  assert.ok(await next.isDisabled(), 'Class is required to continue');
  await page.locator('[data-session-choice]').evaluateAll(buttons => {
    window.choices = [];
    for (const button of buttons) {
      button.addEventListener('click', () => window.choices.push(button.dataset.sessionChoice));
    }
  });
  for (const name of ['Mage','Warrior']) {
    const choice = button(name);
    if (ctx.profile === 'desktop-chromium') await choice.press('Enter');
    else await use(choice);
    await page.locator('[data-session-choice="' + name.toLowerCase() + '"][aria-pressed=true]').waitFor();
    assert.equal(await page.locator('[data-session-choice][aria-pressed=true]').count(),1);
  }
  assert.ok(await next.isEnabled(), 'Selected class should allow creation');
  await use(next);
  assert.deepEqual(await page.evaluate(() => window.choices), ['mage','warrior']);
  await button('Turn right').waitFor();
}

module.exports = async function arrival(ctx) {
  const {page, log} = ctx;
  const {button, use, see} = controls(ctx);
  async function atPort() {
    // The minimap may exist while the game is still constructing the world.
    await page.locator('#artload[hidden] ~ #app:not([inert]) #minimap').waitFor({timeout:60000});
    await see('#stage .world-location', /Tallyport/);
    await scene(page);
  }
  async function board(control) {
    await page.evaluate(()=>{
      const cover=document.querySelector('#artload');
      window.deckAudio=null;
      const watch=new MutationObserver(()=>{
        if(!cover.hidden)return;
        watch.disconnect();
        const {playing,wanted,effects}=Sound.status();
        window.deckAudio={state:Sound.state(),playing,wanted,ready:effects.cached.includes('s_hit'),
          supported:!!(window.AudioContext||window.webkitAudioContext),pref:Sound.pref()};
      });
      watch.observe(cover,{attributes:true,attributeFilter:['hidden']});
    });
    await use(control);
    await page.waitForFunction(()=>window.deckAudio,null,{timeout:60000});
    const audio=await page.evaluate(()=>window.deckAudio);
    if(!audio.supported){
      assert.deepEqual([audio.pref.mu,audio.pref.fx,audio.state,audio.playing],[0,0,'none',null]);
      return;
    }
    assert.equal(audio.state,'running');
    assert.match(audio.playing,/^m_wild_coast(?:_spring|_autumn|_winter)?$/);
    assert.equal(audio.wanted,audio.playing);
    assert.ok(audio.ready);
  }
  await choose(ctx);
  await use(button('Turn right'));
  await board(button('Begin'));
  await see('#onboard', /rescue/);
  await scene(page);
  await use(button('Continue after the rescue'));
  await see('#boat-dialogue-text [data-dialogue-you]', /Mira/);
  assert.equal(await page.locator('#onboard [data-a=boatname][data-dialogue-next]').count(),1);
  await use('[data-a=boatname]');
  await see('#boat-dialogue-text [data-dialogue-you]', /Sunspire/);
  assert.equal(await page.locator('#onboard [data-a=boathome][data-dialogue-next]').count(),1);
  await use('[data-a=boathome]');
  await see('[data-story-scene] #story-conversation-text', /glass in Tallyport/);
  await scene(page);
  assert.ok(await page.locator('[data-story-scene]').evaluate(el =>
    getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)' && !el.querySelector('.tt-art')),
    'The crossing should show the ship behind the dialogue');
  const created = await character(page);
  assert.ok(created.uid);
  assert.deepEqual(created, {name:'Mira',uid:created.uid,path:'warrior',main:true,gold:30,
    phase:'recognition',intro:0,starter:true});
  const frame=await page.locator('[data-story-scene] .say-port[src$="/named/tamsin.webp"]').boundingBox();
  const size=ctx.profile==='desktop-chromium'?128:96;
  assert.deepEqual([frame.width,frame.height],[size,size]);
  await checkpoint(ctx,'marigold');
  const story = page.locator('[data-story-scene]');
  const speech = story.locator('#story-conversation-text');
  const reply = async (name, next) => {
    const answer = speech.locator('[data-dialogue-you]');
    await answer.waitFor();
    assert.equal(await answer.textContent(),name);
    assert.equal((await story.innerText()).split(name).length,2,'Show each line exactly once');
    assert.equal(await story.getByRole('button',{name,exact:true}).count(),0);
    assert.equal(await story.getByRole('button',{name:'Continue',exact:true}).count(),0);
    assert.ok(await answer.evaluate(el=>el.clientWidth+1>=el.scrollWidth && getComputedStyle(el).textTransform==='none'));
    assert.ok(await story.locator('[data-dialogue-next]').evaluate(el=>el.getBoundingClientRect().height>=44));
    await use(answer);
    await see('[data-story-scene] #story-conversation-text',next);
  };
  await use(story.getByRole('button',{name:'Next passage',exact:true}));
  await see('[data-story-scene] #story-conversation-text',/duel in Sunspire/);
  await checkpoint(ctx,'class-question');
  await reply('Yes, that’s me. Where are we?',/coast of Brasswake/);
  await reply('That can’t be right. I was in Sunspire yesterday.',/weeks to get here by ship/);
  // A saved conversation must resume with the ship still visible behind it.
  await page.waitForLoadState('networkidle');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  await board(page.locator('[data-menu-action="session.play"][data-menu-target="'+created.uid+'"]:visible'));
  await see('[data-story-scene] #story-conversation-text',/weeks to get here by ship/);
  await scene(page);
  assert.deepEqual(await character(page),created);
  assert.equal(await story.locator('.pilgrimage-stage').count(),0);
  await checkpoint(ctx,'marigold-resumed');
  log('Named character saved. Entering Tallyport.');
  const skip = story.getByRole('button',{name:'Skip the crossing',exact:true});
  assert.ok(await skip.evaluate(el=>el.closest('.conversation-head')!==null && el.getBoundingClientRect().height>=44));
  await use(skip);
  await use(button('Keep learning'));
  await see('[data-story-scene] #story-conversation-text',/weeks to get here by ship/);
  await reply('I was helping a boy with his wrist guard. He’d strapped it on so tight he could barely move his hand.',/What happened after that/);
  await checkpoint(ctx,'long-reply');
  await reply('I was on the steps by the water. All of a sudden I was falling. When I came up, I couldn’t see the docks or the sea wall. There was nothing around me.',/Was anyone with you/);
  await use(skip);
  await use(button('Skip and go ashore'));
  await atPort();
  const ashore = await character(page);
  assert.deepEqual(ashore, {...created,gold:55,phase:'done',intro:3});
  await checkpoint(ctx,'tallyport');
  await frames(ctx);

  await reloadField(page);
  await page.locator('#artload').waitFor({state:'hidden'});
  await use(page.locator('[data-menu-action="session.play"]').filter({hasText:'Mira'}));
  await atPort();
  assert.deepEqual(await character(page),ashore);
  await use(button('Bag'));
  await page.getByRole('button', {name:/Weapon: .*equipped/i}).waitFor();
  await button('Gold · Quantity 55').waitFor();
  await checkpoint(ctx,'bag');
};
module.exports.choose = choose;

// Start the second morning in a disposable local save. All four visits use
// the real menu controls, including a detour and a restart between visits.
module.exports.deckMenus = async function deckMenus(ctx) {
  const {page, url} = ctx;
  assert.equal(new URL(url).hostname, 'localhost');
  const {button, use, see} = controls(ctx);
  const story = '[data-story-scene] #story-conversation-text';
  await choose(ctx);
  await page.getByLabel('Body',{exact:true}).selectOption('1');
  await use(button('Begin'));
  await use(button('Continue after the rescue'));
  await use('[data-a=boatname]');
  await use('[data-a=boathome]');
  await see(story, /glass in Tallyport/);
  await page.locator('[data-story-scene] .say-port[src$="/named/tamsin-mariner.webp"]').waitFor();
  await page.waitForLoadState('networkidle');
  const uid = await page.evaluate(() => {
    const key = 'brasswake.acct.v10';
    const account = JSON.parse(localStorage.getItem(key));
    const world = account.worlds[account.world], player = world.slots[world.cur];
    Object.assign(player.prologue, {phase:'chart', tools:[], steps:6, named:true});
    Object.assign(player.pilgrimage.campaign, {active:'M-03', introduction:true,
      completed:{'M-01':true,'M-02':true}, scenes:{'M-03':{cursor:'line:93', answers:{}, variant:{}}}});
    localStorage.setItem(key, JSON.stringify(account));
    return player.uid;
  });
  async function resume() {
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#artload').waitFor({state:'hidden', timeout:60000});
    await use('[data-menu-action="session.play"][data-menu-target="'+uid+'"]:visible');
  }
  const next = () => use(page.locator('[data-story-scene]').getByRole('button',{name:'Next passage',exact:true}));
  // Run every layout assertion, retaining one before/after pair within the capture budget.
  const tour = {...ctx, capture:label => label.endsWith('-map') && ctx.capture(label)};
  const cursor = () => page.evaluate(() => {
    const a = JSON.parse(localStorage.getItem('brasswake.acct.v10')), w = a.worlds[a.world];
    const p = w.slots[w.cur];
    return [p.uid, p.pilgrimage.campaign.scenes['M-03'].cursor];
  });
  await resume();
  await see(story, /map of the coast/);
  for (const [tool, instruction, line, words] of [
    ['map', /Tap Map/, 97, /bandages/],
    ['bag', /Tap Bag/, 101, /skills and attributes/],
    ['hero', /Open Character/, 105, /Ledger tracks your SQL lessons/],
    ['ledger', /Open the Ledger/, 109, /Tallyport tomorrow/]
  ]) {
    await next();
    await see('#boat-dialogue-text', instruction);
    const focus=page.locator('[data-tutorial-focus="ship-'+tool+'"]');
    await focus.waitFor();
    assert.equal(await focus.getAttribute('data-guide-control'),tool);
    assert.equal(await page.locator('[data-tutorial-focus]').count(),1);
    if (tool === 'bag') {
      await use('#minimap');
      assert.ok(await page.locator('#registered-menu').isHidden(),'Unrelated actions must stay locked');
      assert.deepEqual(await cursor(), [uid,'action:99']);
      await page.waitForLoadState('networkidle');
      await resume();
      await see('#boat-dialogue-text', instruction);
      assert.deepEqual(await cursor(), [uid,'action:99']);
    }
    await checkpoint(tour, 'instruction-'+tool);
    await use('[data-guide-control="'+tool+'"]');
    await use(button('Close'));
    await page.locator('#registered-menu').waitFor({state:'hidden'});
    assert.deepEqual(await cursor(), [uid,'line:'+line], 'Closing '+tool+' must advance exactly once');
    await see(story, words);
    assert.ok(await page.locator('#onboard').isHidden());
    await checkpoint(tour, 'after-'+tool);
    assert.doesNotMatch(await page.locator(story).innerText(),/Odalys/);
  }
  const answer=page.locator('dialog .conversation-replies button:visible');
  async function progressUntil(found,forbidden){
    for(let i=0;i<18;i++){
      if(await found.isVisible())return;
      const current=page.locator('dialog[open]');
      await current.waitFor();
      if(forbidden)assert.doesNotMatch(await current.innerText(),forbidden);
      const revision=await page.evaluate(()=>__bw.S.pilgrimage.campaign.revision);
      await use(answer);
      await page.waitForFunction(r=>__bw.S.pilgrimage.campaign.revision!==r,revision);
    }
    assert.fail('Missing crossing interaction '+found);
  }
  await progressUntil(button('Pull the rope tight'),/Odalys/);
  await progressUntil(page.locator('dialog textarea'),/Odalys/);
  const editor=page.locator('dialog textarea');
  assert.equal(await editor.inputValue(),'SELECT order_id FROM orders');
  assert.equal(await editor.isEditable(),false);
  await use(button('Skip the crossing'));
  await use(button('Keep learning'));
  await use(page.locator('dialog [data-tutorial-focus="rope"]'));
  await see(story,/rope went tight/i);
  await progressUntil(page.locator(story).filter({hasText:/friend Odalys/}));
  await use(answer);
  await see('#tracked-task',/Walk down the gangplank/);
};

// Enter at the first demonstration. All choices, edits, submissions and scene
// transitions from here through the offer are ordinary player inputs.
module.exports.firstSql=async function firstSql(ctx){
  const {page,profile}=ctx, {enter}=require('./player.cjs');
  const {use,button}=controls(ctx);
  if(profile.startsWith('phone'))await page.setViewportSize({width:740,height:360});
  await enter(ctx,'Rin',{firstDay:{version:1,stage:'dojo'},gd:3,tut:3});
  await page.evaluate(()=>{
    if(!Scene.enterHall(1))throw Error('Missing hall');
    const e=Scene.find(e=>e.kind==='odalys');
    for(const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]]){
      Scene.hop(e.x+dx,e.y+dy);
      if(Scene.farmReach(e))break;
    }
    if(!Scene.farmReach(e))throw Error('Odalys out of reach');
    Object.assign(__bw.S.pilgrimage.campaign,{v:1,owner:__bw.S.uid,worldId:0,arrival:'shore',firstPractice:false,incident:'',
      active:'M-05',completed:{},scenes:{'M-05':{cursor:'action:172',answers:{},variant:{}}}});
  });
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await page.evaluate(()=>__bw.HOST.interact(Scene.find(e=>e.kind==='odalys')));
  if(!await page.locator('dialog[open]').count())await use(button('Talk to Odalys'));
  const field=page.locator('dialog textarea');
  const guided=async id=>{
    const target=page.locator('[data-tutorial-focus="'+id+'"]');
    await target.waitFor();
    assert.equal(await page.locator('[data-tutorial-focus]').count(),1);
    assert.equal(await target.evaluate(n=>getComputedStyle(n).animationName),'none');
    await use(target);
  };
  await use(button('Watch the query'));
  await use(button('101'));
  await button('104').waitFor();
  await checkpoint(ctx,'orders');
  await use(button('104'));
  await use(button('order_total'));
  await use(button('order_date'));
  const start='SELECT order_id FROM orders', answer='SELECT order_date FROM orders';
  assert.equal(await field.inputValue(),start);
  assert.equal(await page.locator('dialog .sql-assist-key').count(),0);
  await page.locator('dialog .combat-query-instructions > summary [data-tutorial-step]').waitFor();
  await page.locator('dialog .activity-combat-query .combat-query-field [aria-label="Run Query"]').waitFor();
  assert.equal(await page.locator('dialog .conversation-replies').count(),0);
  assert.ok(await page.locator('dialog .combat-query-instructions').evaluate(n=>
    n.querySelector('p[data-raw]').getBoundingClientRect().bottom<=n.getBoundingClientRect().bottom+1));
  await use(button('Run Query'));
  assert.equal(await field.inputValue(),start);
  await guided('edit-column');
  await guided('tables');
  await checkpoint(ctx,'choose-date');
  await guided('insert-date');
  assert.equal(await field.inputValue(),answer);
  await guided('run-dates');
  await button('Push the dummy').waitFor();
  for(const date of ['2026-02-08','2026-02-04','2026-02-13','2026-02-10'])
    assert.ok((await page.locator('dialog').innerText()).includes(date));
  await checkpoint(ctx,'result');
  await use(button('Push the dummy'));
  const dialogue=[], current=()=>page.evaluate(()=>__bw.S.pilgrimage.campaign);
  async function readUntil(predicate){
    for(let i=0;i<60;i++){
      const before=await current();
      if(predicate(before))return;
      const next=page.locator('dialog .conversation-replies button:visible');
      await next.first().waitFor();
      assert.equal(await next.count(),1,'One passage or action, no redundant choices');
      dialogue.push(await page.locator('#story-conversation-text').innerText());
      await use(next);
      await page.waitForFunction(rev=>__bw.S.pilgrimage.campaign.revision!==rev,before.revision);
    }
    assert.fail('Did not reach the next exercise');
  }
  await readUntil(p=>p.scenes['M-07']?.cursor==='action:assist');
  assert.match(dialogue.join(' '),/other end of the rope/);
  assert.match(dialogue.join(' '),/Sunspire/);
  assert.doesNotMatch(dialogue.join(' '),/leave your name out/);
  await guided('assist');
  await checkpoint(ctx,'assist-confirmation');
  assert.equal(await field.inputValue(),'');
  await guided('confirm-help');
  assert.match(await field.inputValue(),/⟦columns⟧/);
  await guided('fill-column');
  await guided('fill-table');
  assert.equal(await field.inputValue(),answer+' ','The table key leaves space for the next clause');
  await guided('run-dates');
  await use(button('Tip the block'));
  await use(button('Stop'));
  await readUntil(p=>p.completed['M-07']);
  assert.equal((await current()).accepted,true);
  await page.locator('[data-tutorial-blocked]').first().waitFor({state:'detached'});
  await checkpoint(ctx,'after-monastery');
};
