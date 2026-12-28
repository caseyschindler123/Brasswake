'use strict';
const assert = require('node:assert/strict');
const {key} = require('../continuity/data.cjs');
const {enter,controls,checkpoint} = require('./player.cjs');

async function run(ctx) {
  const {page,profile} = ctx;
  const {use} = controls(ctx);
  await enter(ctx,'Rin',{});
  // The earned stage and approach are synthetic. Enter through the teacher's
  // service menu, then use the actual reading surface and answer controls.
  await page.evaluate(() => {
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
  const dialog = page.locator('dialog[data-story-scene][open]');
  const body = dialog.locator('#story-conversation-text');
  const visit = async () => {
    await page.evaluate(() => __bw.HOST.interact(Scene.find(e => e.kind === 'odalys')));
    await use(page.getByRole('button',{name:'Talk to Odalys',exact:true}));
    await body.waitFor();
  };
  const turn = () => page.evaluate(k => {
    const w = JSON.parse(localStorage.getItem(k)).worlds[0], p = w.slots[0].pilgrimage.campaign;
    return {uid:w.slots[0].uid,revision:p.revision,privacy:p.privacy,row:p.scenes['M-07']};
  },key);
  await visit();
  const prompt = 'Who else knows what happened today?';
  assert.match(await body.innerText(),/enough yet/);
  assert.equal((await dialog.innerText()).split(prompt).length,2);
  assert.equal(await dialog.getByRole('button',{name:prompt,exact:true}).count(),0,
    'A fixed reply should be read as dialogue');
  assert.ok((await body.locator('[data-dialogue-you]').innerText()).includes(prompt));
  await checkpoint(ctx,'spoken');
  if (profile==='desktop-chromium') await dialog.locator('[data-dialogue-next]').press('Enter');
  else await use(body.locator('[data-dialogue-you]'));
  await body.filter({hasText:/leave your name out of the letters/}).waitFor();
  assert.equal(await dialog.locator('[data-dialogue-next]').count(),0);
  const before = await turn();
  assert.equal(before.row.cursor,'line:277');
  assert.ok(!before.privacy);
  await use(body);
  assert.deepEqual(await turn(),before,'Reading selected a private answer');
  const leave = dialog.getByRole('button',{name:/^Please leave/});
  const tell = dialog.getByRole('button',{name:/^You can/});
  await leave.waitFor();
  await tell.waitFor();
  const frame=await dialog.locator('.say-port[src$="/named/odalys-brine.webp"]').boundingBox();
  const size=profile==='desktop-chromium'?128:96;
  assert.deepEqual([frame.width,frame.height],[size,size]);
  if (profile.startsWith('phone')) {
    await page.setViewportSize({width:844,height:390});
    const short=await dialog.locator('.say-port').boundingBox();
    assert.deepEqual([short.width,short.height],[80,80]);
    for(const reply of [tell,leave]) {
      const box=await reply.boundingBox();
      assert.ok(box.y>=0 && box.y+box.height<=390);
    }
    await checkpoint(ctx,'landscape-consent');
    await page.setViewportSize({width:390,height:720});
  }
  await checkpoint(ctx,'consent');
  const share = profile==='desktop-chromium';
  const choice = share ? tell : leave, label = await choice.innerText();
  await use(choice);
  const reply = share ? /send them what I remember/ : /name stays between us/;
  await body.filter({hasText:reply}).waitFor();
  assert.ok(!(await dialog.innerText()).includes(label));
  const after = await turn();
  assert.equal(after.uid,'c90000');
  assert.equal(after.revision,before.revision+1);
  assert.equal(after.privacy,share ? 'named' : 'sealed');
  assert.equal(after.row.answers['choice:privacy'],after.privacy);
  assert.equal(after.row.cursor,'line:reply-privacy-'+after.privacy);
  await use(dialog.getByRole('button',{name:'Return later'}));
  await dialog.waitFor({state:'hidden'});
  await visit();
  assert.match(await body.innerText(),reply);
  assert.deepEqual((await turn()).row,after.row);
  await checkpoint(ctx,'resumed-answer');
}

module.exports = {name:'dialogue-consent',localOnly:true,run};
