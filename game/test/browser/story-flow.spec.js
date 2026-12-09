const {test,expect}=require('@playwright/test');
const {waitForSavedCharacter}=require('./intro-helper');

test.use({trace:'off', screenshot:'off', video:'off'});

test.describe('protected story progression', () => {

  for (const variant of [0, 1]) test('sequence '+(variant+1)+' survives a reload', async ({page, context}) => {
    test.setTimeout(130000);
    let errors = 0;
    page.on('pageerror', () => { errors++; });
    await page.goto('/__visual?scene=tallyport');
    await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',{timeout:45000});
    const frame = page.frames().find(f => f.url().includes('visual_test=1'));
    const owner = await frame.evaluate(() => {
      const {A,S}=__bw;
      return {world:A.world, slot:A.cur, uid:S.uid};
    });
    expect(typeof owner.uid === 'string' && owner.uid.length > 0).toBe(true);
    const evidenceReady = await frame.evaluate(() => {
      const {S,SH,ACT} = __bw;
      S.g = 'done';
      S.gd = -1;
      S.letter = 1;
      S.archive = 1;
      S.boss = Object.fromEntries(Array.from({length:8}, (_, i) => [i+1, 1]));
      S.ilvaWork = {2:1,3:1};
      SH.lookout(Scene.find(e=>e.kind==='lookout' && e.r===1));
      const early = !!document.querySelector('[data-a=ilvavisit]');
      ACT.closesheet();
      Scene.enterHall(1);
      return !early;
    });
    expect(evidenceReady).toBe(true);
    await frame.waitForFunction(() => Scene.inHall() === 1);
    const lessonCredited = await frame.evaluate(() => {
      const {S,ACT} = __bw;
      ACT.learnpractice({r:1,spec:'1.0'});
      const input = document.querySelector('#sql'), task = __bw.Q?.task;
      if (!input || !task) return false;
      input.value = task.sql;
      ACT.run();
      ACT.qleave();
      return S.ilvaWork?.[1] === 1;
    });
    expect(lessonCredited).toBe(true);
    const returned = await frame.evaluate(() => {
      const tower = Scene.find(e=>e.kind==='lookout' && e.r===1);
      if(!tower)return false;
      const town = Scene.towns()[1];
      Scene.load([town[0],town[1]+3],1);
      return true;
    });
    expect(returned).toBe(true);
    await frame.waitForFunction(() => !Scene.inHall() && Scene.region() === 1);
    const checks = await frame.evaluate(variant => {
      const {A,S,ACT,SH} = __bw;
      const marks = Object.fromEntries(Array.from({length:8}, (_, i) => [i+1, 1]));
      const button = action => document.querySelector('[data-a='+action+']');
      const lookout = () => SH.lookout(Scene.find(e => e.kind==='lookout' && e.r===1));
      const open = () => { lookout(); return !!button('ilvavisit'); };
      ACT.closesheet();
      S.g = 'done';
      S.gd = -1;
      S.letter = 1;
      S.archive = variant === 0 ? 1 : 0;
      S.boss = variant === 0 ? Object.fromEntries(Object.entries(marks).slice(0, 7)) : marks;
      const blocked = !open();
      ACT.closesheet();
      S.boss = marks;
      S.archive = 1;
      const main = A.main;
      A.main = -1;
      const supportingBlocked = !open();
      ACT.closesheet();
      A.main = main;
      const available = open();
      const start = button('ilvavisit');
      if (!start) return {blocked, supportingBlocked, available};
      try {
        start.click();
        const firstCard = document.querySelector('.tt-story')?.textContent;
        const action = ['ilvaoptiona','ilvaoptionb'][variant];
        const other = ['ilvaoptiona','ilvaoptionb'][1-variant];
        ACT[action]();
        const earlyChoiceBlocked = !S.ending && !button(action);
        for (let j=0; j<64; j++) {
          const advance=button('sbeat')||button('storyreply');
          if (!advance) break;
          advance.click();
        }
        const offeredAfterScene = !!button(action) && !!button(other);
        if (!offeredAfterScene) return {blocked, supportingBlocked, available, earlyChoiceBlocked, offeredAfterScene};
        button(action).click();
        const chosen = S.ending === ['home','stay'][variant];
        const response = document.querySelector('.tt-story')?.textContent;
        const consequenceShown = Boolean(response && response !== firstCard);
        ACT[other]();
        const secondChoiceBlocked = S.ending === ['home','stay'][variant];
        for (let j=0; j<8 && button('sbeat'); j++) button('sbeat').click();
        const worldReturned = document.querySelector('#title').hidden && !document.querySelector('#stage').hidden;
        const replayBlocked = !open();
        ACT.closesheet();
        __bw.save();
        return {blocked, supportingBlocked, available, earlyChoiceBlocked, offeredAfterScene, chosen, consequenceShown, secondChoiceBlocked, worldReturned, replayBlocked};
      } catch {
        return {completed:false};
      } finally {
        const title = document.querySelector('#title');
        if (title.querySelector('.tt-story')) { title.hidden = true; title.replaceChildren(); }
      }
    }, variant);
    expect(checks).toEqual({blocked:true, supportingBlocked:true, available:true, earlyChoiceBlocked:true, offeredAfterScene:true, chosen:true, consequenceShown:true, secondChoiceBlocked:true, worldReturned:true, replayBlocked:true});
    const reopened = await context.newPage();
    reopened.on('pageerror', () => { errors++; });
    await reopened.goto('/index.html?visual_test=1');
    await reopened.locator(`#title [data-a=playslot][data-i="${owner.slot}"]`).click();
    await waitForSavedCharacter(reopened);
    const sameOwner = await reopened.evaluate(owner => {
      const {A,S}=__bw;
      return A.world === owner.world && A.cur === owner.slot && S.uid === owner.uid &&
        A.slots[A.cur]?.uid === owner.uid;
    }, owner);
    expect(sameOwner, 'Restored the original player in the original world and slot').toBe(true);
    const restored = await reopened.evaluate(variant => {
      const {A,S}=__bw;
      return S.ending === ['home','stay'][variant] && A.main === A.cur && IlvaStory.stage(S) === 'complete';
    }, variant);
    expect(restored).toBe(true);
    expect(errors).toBe(0);
    await reopened.close();
  });
});
