'use strict';
const assert = require('node:assert/strict');
const {key} = require('../continuity/data.cjs');
const {enter,controls,checkpoint} = require('./player.cjs');

async function run(ctx) {
  const {page,profile} = ctx;
  const {use} = controls(ctx);
  await enter(ctx,'Rin',{gd:3,firstDay:{stage:'dojo',version:1},prologue:{v:1,phase:'done',named:true}});
  const dialog = page.locator('dialog[data-story-scene][open]');
  const body = dialog.locator('#story-conversation-text');
  const turn = () => page.evaluate(k => {
    const w = JSON.parse(localStorage.getItem(k)).worlds[0], p = w.slots[0].pilgrimage.campaign;
    return {uid:w.slots[0].uid,revision:p.revision,active:p.active,row:p.scenes[p.active]};
  },key);
  const pier = async seed => {
    await page.evaluate(seed=>{
      const {S,HOST}=__bw;
      const guide=Scene.guideEnt();
      if(!guide)throw Error('Missing Tamsin');
      if(seed)Object.assign(S.pilgrimage.campaign,{owner:S.uid,worldId:0,firstPractice:false,
        active:'',completed:{'M-04':true},scenes:{}});
      HOST.interact(guide);
    },seed);
    await body.waitFor();
  };
  await pier(true);
  assert.match(await body.innerText(),/Welcome to Tallyport!/);
  await use(dialog.locator('[data-dialogue-next]'));
  await body.filter({hasText:/show you around/}).waitFor();
  assert.equal(await dialog.locator('[data-dialogue-next]').count(),0);
  const before = await turn();
  assert.equal(before.row.cursor,'line:143');
  assert.ok(!before.row.answers['choice:walk']);
  await use(body);
  assert.deepEqual(await turn(),before,'Reading selected a walk');
  const leave = dialog.getByRole('button',{name:'I’ll meet her there'});
  const together = dialog.getByRole('button',{name:'Show me around'});
  await leave.waitFor();
  await together.waitFor();
  const frame=await dialog.locator('.say-port').boundingBox();
  const size=profile==='desktop-chromium'?128:96;
  assert.deepEqual([frame.width,frame.height],[size,size]);
  if (profile.startsWith('phone')) {
    await page.setViewportSize({width:844,height:390});
    const short=await dialog.locator('.say-port').boundingBox();
    assert.deepEqual([short.width,short.height],[80,80]);
    for(const reply of [together,leave]) {
      const box=await reply.boundingBox();
      assert.ok(box.y>=0 && box.y+box.height<=390);
    }
    await checkpoint(ctx,'landscape-consent');
    await page.setViewportSize({width:390,height:720});
  }
  await checkpoint(ctx,'consent');
  const accept = profile==='desktop-chromium';
  const choice = accept ? together : leave, label = await choice.innerText();
  await use(choice);
  const reply = accept ? /start at the pier/ : /practice room/;
  await body.filter({hasText:reply}).waitFor();
  assert.ok(!(await dialog.innerText()).includes(label));
  const after = await turn();
  assert.equal(after.uid,'c90000');
  assert.equal(after.revision,before.revision+1);
  assert.equal(after.row.answers['choice:walk'],accept ? 'together' : 'alone');
  assert.equal(after.row.cursor,'line:reply-walk-'+after.row.answers['choice:walk']);
  await use(dialog.getByRole('button',{name:'Return later'}));
  await dialog.waitFor({state:'hidden'});
  await pier(false);
  assert.match(await body.innerText(),reply);
  assert.deepEqual((await turn()).row,after.row);
  await checkpoint(ctx,'resumed-answer');
  await use(dialog.locator('[data-dialogue-next]'));
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>__bw.S.walkAshore.skipped),!accept);
  // The earned stage and approach are synthetic. Enter through the teacher's
  // service menu, then use the actual reading surface and answer controls.
  await page.evaluate(() => {
    __bw.S.walkAshore.handoff=true;
    __bw.S.gd=15;
    __bw.S.firstDay.stage='done';
    Scene.guideOff();
    if (!Scene.enterHall(1)) throw Error('Missing training hall');
    const teacher = Scene.find(a => a.kind === 'odalys');
    for (const [dx,dy] of [[0,1],[-1,0],[1,0],[0,-1]]) {
      Scene.hop(teacher.x+dx,teacher.y+dy);
      if (Scene.farmReach(teacher)) break;
    }
    if (!Scene.farmReach(teacher)) throw Error('Teacher out of reach');
    Object.assign(__bw.S.pilgrimage.campaign,{v:1,owner:__bw.S.uid,worldId:0,incident:'shown',
      active:'M-07',completed:{'M-05':true,'M-06':true},
      scenes:{'M-07':{cursor:'line:275',answers:{},variant:{}}}});
  });
  await page.waitForFunction(() => Scene.debug().viewSettled);
  const visit = async (ready=body) => {
    await page.evaluate(() => __bw.HOST.interact(Scene.find(e => e.kind === 'odalys')));
    await use(page.getByRole('button',{name:'Talk to Odalys',exact:true}));
    await ready.waitFor();
  };
  await visit();
  const prompt = 'How do I stop that from happening again?';
  assert.match(await body.innerText(),/I don’t know yet/);
  assert.equal((await dialog.innerText()).split(prompt).length,2);
  assert.equal(await dialog.getByRole('button',{name:prompt,exact:true}).count(),0,
    'A fixed reply should be read as dialogue');
  assert.ok((await body.locator('[data-dialogue-you]').innerText()).includes(prompt));
  await checkpoint(ctx,'spoken');
  if (profile==='desktop-chromium') await dialog.locator('[data-dialogue-next]').press('Enter');
  else await use(body.locator('[data-dialogue-you]'));
  await body.filter({hasText:/learn to control it/}).waitFor();
  assert.equal(await dialog.locator('.say-port[src$="/named/odalys-brine.webp"]').count(),1);
  assert.equal((await turn()).row.cursor,'line:286');
  await use(dialog.getByRole('button',{name:'Return later'}));
  await dialog.waitFor({state:'hidden'});
  await visit();
  assert.match(await body.innerText(),/learn to control it/);
  assert.doesNotMatch(await body.innerText(),/letter|private/);
  assert.equal((await turn()).row.cursor,'line:286');
  await use(dialog.getByRole('button',{name:'Return later'}));
  await dialog.waitFor({state:'hidden'});
  // Prepare a completed query. Require both physical gestures, then follow
  // the last reading into Tamsin's offer without a detour to the pier.
  await page.evaluate(()=>{
    const campaign=__bw.S.pilgrimage.campaign;
    campaign.drafts['L2-assist']={step:0,sql:'SELECT order_date FROM orders',passed:true,assisted:true};
    campaign.scenes['M-07'].cursor='action:tip';
  });
  const tip=dialog.getByRole('button',{name:'Tip the block',exact:true});
  await visit(tip);
  await use(tip);
  await use(dialog.getByRole('button',{name:'Stop',exact:true}));
  for(const words of [/safe to use SQL/,/two students/,/Hesper’s mark/,/The Pilgrimage/,new RegExp('rank '+require('../../src/techniques').tomeRequirement+', you can buy its tome from the Bookseller'),/stadium board/]){
    await body.filter({hasText:words}).waitFor();
    assert.equal(await page.evaluate(()=>__bw.S.pilgrimage.campaign.accepted),false);
    await use(dialog.locator('[data-dialogue-next]'));
  }
  await dialog.locator('.conversation-head').filter({hasText:'Tamsin'}).waitFor();
  assert.equal(await dialog.locator('.conversation-replies button').count(),2);
  assert.deepEqual(await page.evaluate(k=>{
    const s=JSON.parse(localStorage.getItem(k)).worlds[0].slots[0];
    return [s.pilgrimage.campaign.accepted,s.pilgrimage.campaign.completed['M-07'],s.firstDay.guideOffered,Scene.inHall()];
  },key),[true,true,true,1]);
}

module.exports = {name:'dialogue-consent',localOnly:true,run};
