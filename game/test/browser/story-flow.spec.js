const {test,expect}=require('@playwright/test');
if (process.env.BW_MENU_OBSERVE) require('./menu-suite-observer').installMenuObservation(test);
if (process.env.BW_NEIGHBOUR_DIR) require('../nightly-neighbours').observe(test);
const {waitForSavedCharacter}=require('./intro-helper');
const {registeredPage,closeRegisteredPage}=require('./menu-helpers');
const {query}=require('./first-day-helper');
const {sessionPage}=require('./session-ui');

test.use({trace:'off', screenshot:'off', video:'off'});

async function openLookout(frame,startsStory=false) {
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
  if(startsStory)return frame.getByRole('dialog',{name:'Story',exact:true});
  const lookout=registeredPage(frame,'town.harbor');
  await expect(lookout.getByRole('heading',{name,exact:true})).toBeVisible();
  return lookout;
}

const meetIlva=lookout=>lookout.getByRole('button',{name:'Meet Ilva',exact:true});
async function earn(frame,first,last){
  await frame.evaluate(({first,last})=>{
    const {A,S}=__bw, w=A.worlds[A.world];
    const ctx={worldId:A.world,characterId:S.uid,isMain:A.main===A.cur,region:1,place:'berth',name:S.name,day:1};
    const state=S.pilgrimage;
    state.campaign.accepted=state.campaign.heardOffer=true;
    for(let region=first;region<=last;region++){
      const event={id:'meeting:fixture:'+region,entrantId:S.uid,characterId:S.uid,region,
        kind:region===8?'title':'mark',round:2,outcome:'win',day:1,opponentId:PilgrimageCompetition.exhibition(region).id};
      const result=PilgrimageCampaign.award(state.campaign,w.pilgrimage.campaign,ctx,event);
      if(!result.ok)throw Error(result.reason);
      state.campaign=result.personal;
      if(region===8)state.competition.title=event;
      else state.competition.marks[region]=event;
    }
    if(!__bw.save())throw Error('Could not save tournament fixture');
  },{first,last});
}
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
    // This journey interacts immediately. Use the fixture's input mode,
    // which omits the two fixed delays reserved for posed art captures.
    await page.goto('/__visual?scene=tallyport&ready=input');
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

    // Even a complete legacy record and seven regional wins cannot bypass qualification.
    await earn(frame,1,7);
    lookout=await openLookout(frame);
    await expect(meetIlva(lookout)).toHaveCount(0);
    await closeRegisteredPage(lookout);
    await earn(frame,8,8);
    await frame.evaluate(()=>{__bw.A.main=-1;});
    lookout=await openLookout(frame);
    await expect(meetIlva(lookout)).toHaveCount(0);
    await closeRegisteredPage(lookout);
    await frame.evaluate(main=>{__bw.A.main=main;},main);

    const story=await openLookout(frame,true);
    const passage=story.locator('.tt-story');
    await expect(passage).toBeVisible();
    const firstCard=await passage.textContent();
    const action=['ilvaoptiona','ilvaoptionb'][variant];
    const ending=['A','B'][variant];
    const reply=i=>story.locator('button[data-a="storyreply"][data-i="'+i+'"]');
    const branch=()=>frame.evaluate(()=>__bw.S.pilgrimage.campaign.branch||'');
    const choice=reply(variant),otherChoice=reply(1-variant);
    await story.evaluate((dialog,id)=>{
      const forged=document.createElement('button');
      forged.dataset.a=id;
      dialog.append(forged);
      forged.click();
      forged.remove();
    },action);
    expect(await frame.evaluate(()=>!!__bw.S.ending)).toBe(false);
    expect(await branch()).toBe('');
    await expect(story.locator('[data-a='+action+']')).toHaveCount(0);

    const continueStory=reply(0);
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
    const finishVisit=async()=>{
      for(let i=0;i<32&&await story.isVisible();i++)await reply(0).click();
      await expect(story).toBeHidden();
      await expect(frame.locator('#stage')).toBeVisible();
    };
    await finishVisit();
    await openLookout(frame,true);
    const defer=story.getByRole('button',{name:'Leave the choice open',exact:true});
    for(let i=0;i<80&&!await defer.isVisible();i++)await reply(0).click();
    await expect(defer).toBeVisible();
    await expect(choice).toBeVisible();
    await expect(otherChoice).toBeVisible();
    const originalChoice=await choice.elementHandle();
    const detachedAlternative=await otherChoice.elementHandle();
    await choice.click();
    expect(await branch()).toBe('');
    await reply(0).click();
    await expect(story.getByRole('button',{name:'Back',exact:true})).toBeVisible();
    expect(await branch()).toBe('');
    await reply(0).click();
    expect(await branch()).toBe(ending);
    await expect(story).toBeHidden();
    await openLookout(frame,true);
    await expect(passage).toBeVisible();
    const response=await passage.textContent();
    expect(response).not.toBe(firstCard);
    await originalChoice.evaluate(button=>button.click());
    await detachedAlternative.evaluate(button=>button.click());
    expect(await branch()).toBe(ending);
    await expect(passage).toHaveText(response);
    await finishVisit();
    const completed=variant?'M-23':'M-22';
    expect(await frame.evaluate(id=>!!__bw.S.pilgrimage.campaign.completed[id],completed)).toBe(true);
    expect(await frame.evaluate(()=>__bw.save())).toBe(true);
    const saved=await frame.evaluate(({world,slot})=>{
      const account=JSON.parse(localStorage.getItem(ProgressionSnapshots.DEVICE_KEY));
      const household=account.worlds[world];
      return {world:account.world,slot:household.cur,uid:household.slots[slot]?.uid,
        ending:household.slots[slot].pilgrimage.campaign.branch,
        shared:household.pilgrimage.campaign.outcome.branch,author:household.pilgrimage.campaign.outcome.owner};
    },owner);
    expect(saved).toEqual({...owner,ending,shared:ending,author:owner.uid});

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
    const restored=await page.evaluate(({ending,completed})=>{
      const {A,S}=__bw, campaign=S.pilgrimage.campaign, outcome=A.worlds[A.world].pilgrimage.campaign.outcome;
      return !S.ending&&A.main===A.cur&&campaign.branch===ending&&!!campaign.completed[completed]&&
        !campaign.completed[completed==='M-23'?'M-22':'M-23']&&outcome.branch===ending&&outcome.owner===S.uid;
    },{ending,completed});
    expect(restored).toBe(true);
    expect(errors).toBe(0);
  });
});
