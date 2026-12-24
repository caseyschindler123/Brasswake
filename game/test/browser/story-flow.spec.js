const {test,expect}=require('@playwright/test');
if (process.env.BW_MENU_OBSERVE) require('./menu-suite-observer').installMenuObservation(test);
if (process.env.BW_NEIGHBOUR_DIR) require('../nightly-neighbours').observe(test);
const {waitForSavedCharacter}=require('./intro-helper');
const {registeredPage,closeRegisteredPage}=require('./menu-helpers');
const {query}=require('./first-day-helper');
const {sessionPage}=require('./session-ui');

test.use({trace:'off', screenshot:'off', video:'off'});

async function openLookout(frame) {
  const name=await frame.evaluate(()=>{
    const tower=Scene.find(entity=>entity.kind==='lookout'&&entity.r===1);
    if(!tower)throw Error('The Harbor tower must exist in the live scene');
    const {map}=Scene.debug();
    const approach=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[tower.x+dx,tower.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x));
    if(!approach)throw Error('The Harbor tower needs a reachable approach');
    Scene.hop(...approach);
    return tower.name;
  });
  const contact=frame.locator('#world-contact');
  await expect(contact).toBeVisible();
  await expect(contact).toContainText(name);
  await contact.click();
  const lookout=registeredPage(frame,'town.harbor');
  await expect(lookout.getByRole('heading',{name,exact:true})).toBeVisible();
  return lookout;
}

const meetIlva=lookout=>lookout.getByRole('button',{name:'Meet Ilva',exact:true});
const newMarks=()=>Object.fromEntries(Array.from({length:8},(_,i)=>[i+1,1]));

async function waitForStoryScene(page){
  // The visual fixture uses DOM clicks. When the browser requires a trusted
  // gesture, its outer loading overlay intercepts pointers but not the keyboard.
  const deadline=performance.now()+45000;
  const remaining=()=>{
    const timeout=Math.floor(deadline-performance.now());
    if(timeout<=0)throw Error('Tallyport did not open within 45 seconds');
    return {timeout};
  };
  const ready=page.locator('body[data-ready="tallyport"]');
  const enable=page.frameLocator('iframe[title="Brasswake"]').locator('#startup-sound-actions')
    .getByRole('button',{name:'Enable sound',exact:true});
  await expect.poll(async()=>await ready.isVisible()||await enable.isVisible(),
    {...remaining(),intervals:[100,200,250]}).toBe(true);
  const prompted=await enable.isVisible();
  if(prompted){
    await test.step('Enable sound on the blocked entry screen',async()=>{
      await enable.press('Enter',remaining());
    });
  }
  await expect(page.locator('body')).toHaveAttribute('data-ready','tallyport',remaining());
  const frame=page.frames().find(child=>child.url().includes('visual_test=1'));
  if(prompted){
    expect(await frame.evaluate(()=>Sound.state())).toBe('running');
    test.info().annotations.push({type:'entry',description:'Enabled sound with Enter and confirmed running audio'});
  }
  return frame;
}

test.describe('protected story progression',()=>{
  for(const variant of [0,1])test('sequence '+(variant+1)+' survives a reload',async({page})=>{
    test.setTimeout(130000);
    let errors=0;
    page.on('pageerror',()=>{errors++;});
    await page.goto('/__visual?scene=tallyport');
    const frame=await waitForStoryScene(page);
    const marks=newMarks();
    const owner=await frame.evaluate(marks=>{
      const {A,S}=__bw;
      Object.assign(S,{g:'done',gd:-1,letter:1,archive:1,boss:marks,ilvaWork:{2:1,3:1}});
      return {world:A.world,slot:A.cur,uid:S.uid};
    },marks);
    expect(typeof owner.uid==='string'&&owner.uid.length>0).toBe(true);

    let lookout=await openLookout(frame);
    await expect(meetIlva(lookout)).toHaveCount(0);
    await closeRegisteredPage(lookout);
    await frame.evaluate(()=>Scene.enterHall(1));
    await frame.waitForFunction(()=>Scene.inHall()===1);
    await frame.evaluate(()=>__bw.ACT.learnpractice({r:1,spec:'1.0'}));
    const lesson=frame.locator('#enc');
    await expect(lesson.locator('#sql')).toBeVisible();
    await query(frame,await frame.evaluate(()=>__bw.Q.task.sql));
    await expect.poll(()=>frame.evaluate(()=>__bw.S.ilvaWork?.[1])).toBe(1);
    await lesson.locator('[data-a="qleave"]').first().click();
    await frame.evaluate(()=>{
      const town=Scene.towns()[1];
      Scene.load([town[0],town[1]+3],1);
    });
    await frame.waitForFunction(()=>!Scene.inHall()&&Scene.region()===1);

    await frame.evaluate(({variant,marks})=>{
      const {S}=__bw;
      S.archive=variant===0?1:0;
      S.boss=variant===0?Object.fromEntries(Object.entries(marks).slice(0,7)):marks;
    },{variant,marks});
    lookout=await openLookout(frame);
    await expect(meetIlva(lookout)).toHaveCount(0);
    await closeRegisteredPage(lookout);

    const main=await frame.evaluate(marks=>{
      const {A,S}=__bw;
      S.archive=1;
      S.boss=marks;
      const main=A.main;
      A.main=-1;
      return main;
    },marks);
    lookout=await openLookout(frame);
    await expect(meetIlva(lookout)).toHaveCount(0);
    await closeRegisteredPage(lookout);
    await frame.evaluate(main=>{__bw.A.main=main;},main);

    lookout=await openLookout(frame);
    await expect(meetIlva(lookout)).toBeEnabled();
    await meetIlva(lookout).click();
    const story=frame.getByRole('dialog',{name:'Story',exact:true});
    const passage=story.locator('.tt-story');
    await expect(passage).toBeVisible();
    const firstCard=await passage.textContent();
    const action=['ilvaoptiona','ilvaoptionb'][variant];
    const other=['ilvaoptiona','ilvaoptionb'][1-variant];
    const ending=['home','stay'][variant];
    const choice=story.locator('button[data-a="'+action+'"]');
    const otherChoice=story.locator('button[data-a="'+other+'"]');
    await story.evaluate((dialog,id)=>{
      const forged=document.createElement('button');
      forged.dataset.a=id;
      dialog.append(forged);
      forged.click();
      forged.remove();
    },action);
    expect(await frame.evaluate(()=>!!__bw.S.ending)).toBe(false);
    await expect(choice).toHaveCount(0);

    const continueStory=story.getByRole('button',{name:'Continue',exact:true});
    await continueStory.press('Escape');
    await expect(story).toBeVisible();
    await continueStory.evaluate(button=>{
      button.disabled=true;
      button.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      button.disabled=false;
      const account=__bw.A, originalWorld=account.world;
      try {
        account.world=(originalWorld+1)%3;
        button.click();
      } finally {
        account.world=originalWorld;
      }
    });
    await expect(passage).toHaveText(firstCard);
    await continueStory.click();
    await expect(passage).not.toHaveText(firstCard);
    const advance=story.locator('button[data-a="sbeat"],button[data-a="storyreply"]').first();
    for(let i=0;i<64&&await advance.isVisible();i++)await advance.click();
    await expect(choice).toBeVisible();
    await expect(otherChoice).toBeVisible();
    const originalChoice=await choice.elementHandle();
    const detachedAlternative=await otherChoice.elementHandle();
    await choice.click();
    expect(await frame.evaluate(()=>__bw.S.ending)).toBe(ending);
    await expect(passage).toBeVisible();
    const response=await passage.textContent();
    expect(response).not.toBe(firstCard);
    await originalChoice.evaluate(button=>button.click());
    await detachedAlternative.evaluate(button=>button.click());
    expect(await frame.evaluate(()=>__bw.S.ending)).toBe(ending);
    await expect(passage).toHaveText(response);

    const finish=story.locator('button[data-a="sbeat"]');
    for(let i=0;i<8&&await finish.isVisible();i++)await finish.click();
    await expect(story).toBeHidden();
    await expect(frame.locator('#stage')).toBeVisible();
    lookout=await openLookout(frame);
    await expect(meetIlva(lookout)).toHaveCount(0);
    await closeRegisteredPage(lookout);
    expect(await frame.evaluate(()=>__bw.save())).toBe(true);
    const saved=await frame.evaluate(({world,slot})=>{
      const account=JSON.parse(localStorage.getItem(ProgressionSnapshots.DEVICE_KEY));
      const household=account.worlds[world];
      return {world:account.world,slot:household.cur,uid:household.slots[slot]?.uid,
        ending:household.slots[slot]?.ending};
    },owner);
    expect(saved).toEqual({...owner,ending});

    // Unload the live fixture before booting the same device save in a fresh document.
    await page.goto('/index.html?visual_test=1');
    const roster=sessionPage(page,'start.world');
    await expect(roster.locator('[data-menu-section][aria-current="true"]'))
      .toHaveAttribute('data-menu-section','world-'+(owner.world+1));
    await roster.locator('[data-menu-action="session.play"][data-menu-target='+JSON.stringify(owner.uid)+']').click();
    await waitForSavedCharacter(page);
    const sameOwner=await page.evaluate(owner=>{
      const {A,S}=__bw;
      return A.world===owner.world&&A.cur===owner.slot&&S.uid===owner.uid&&A.slots[A.cur]?.uid===owner.uid;
    },owner);
    expect(sameOwner,'Restored the original player in the original world and slot').toBe(true);
    const restored=await page.evaluate(ending=>{
      const {A,S}=__bw;
      return S.ending===ending&&A.main===A.cur&&IlvaStory.stage(S)==='complete';
    },ending);
    expect(restored).toBe(true);
    expect(errors).toBe(0);
  });
});
