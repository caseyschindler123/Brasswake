const assert=require('node:assert/strict');
const {chromium}=require('playwright');

const origin=process.env.BW_PRACTICE_URL||'http://127.0.0.1:8789/Brasswake/index.html';
const phone={viewport:{width:390,height:720},hasTouch:true,isMobile:true};

function practiceUrl(id,options={}){
  const url=new URL(origin);
  url.searchParams.set('practice',id);
  for(const [key,value] of Object.entries(options))url.searchParams.set('practice.'+key,value);
  return url.href;
}
function shown(page,selector){return page.locator(selector+':visible').first();}
async function click(page,selector){
  return shown(page,selector).click({timeout:10000});
}
async function contains(page,selector,pattern){
  await page.waitForFunction(({selector,source,flags})=>new RegExp(source,flags).test(
    document.querySelector(selector)?.innerText||''),{selector,source:pattern.source,flags:pattern.flags},{timeout:10000});
}
async function dismissCoach(page){
  const coach=shown(page,'#coach [data-a=coachok]');
  if(await coach.isVisible())await coach.click();
}
async function correct(page,scope='#enc'){
  await dismissCoach(page);
  const insert=shown(page,scope+' [data-a=practicefill][data-grade=correct]');
  await insert.click({timeout:10000});
  const sql=shown(page,scope+' #sql');
  await page.waitForFunction(scope=>document.querySelector(scope+' #sql')?.value.trim().length>2,scope);
  assert.ok((await sql.inputValue()).trim());
  await click(page,scope+' [data-fn=run]');
}
async function typed(page,scope,sql){
  await dismissCoach(page);
  await shown(page,scope+' #sql').fill(sql);
  await click(page,scope+' [data-fn=run]');
}
async function open(page,id,options){
  await page.goto(practiceUrl(id,options),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!document.getElementById('practice-bar').hidden||
    /Could not (start|prepare)/.test(document.querySelector('#title [role=status]')?.innerText||''),null,{timeout:50000});
  assert.equal(await shown(page,'#practice-bar').isVisible(),true,
    await page.locator('#title').innerText().catch(()=>id));
}
async function recordCase(browser,name,id,options,flow,profile=phone){
  const page=await browser.newPage(profile);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
    if(id==='casino'&&options.game==='capital')await page.clock.setFixedTime(new Date(2026,11,7,12));
    await open(page,id,options);
    await flow(page);
    assert.deepEqual(errors,[]);
    console.log('PASS '+name);
  }catch(error){
    error.message=name+'\n'+error.message+'\n'+(await page.locator('body').innerText()).slice(0,650);
    throw error;
  }finally{await page.close();}
}

async function main(){
  const browser=await chromium.launch();
  const outcomes=[
    ['ripe crop yields actual seed and samples','farm',{job:'harvest'},async page=>{
      await contains(page,'#enc',/Harvest Oats/i);
      await shown(page,'#enc #sql').waitFor({state:'visible'});
      assert.equal(await shown(page,'#sheet [data-op=harvest]').count(),0);
      await correct(page);
      await contains(page,'#enc',/gathered \d seed and 3 oat bundles/i);
    }],
    ['paid taming job submits and settles','farm',{job:'taming'},async page=>{
      await correct(page);
      await contains(page,'#enc',/completed the job and returned the materials/i);
    }],
    ['physical plant care waters a planted row','farm',{job:'care'},async page=>{
      await click(page,'#sheet [data-op=tend]');
      await contains(page,'#sheet',/growing|weed|watered/i);
    }],
    ['Reid teaching bed grades a legal care query','reid',{job:'water'},async page=>{
      await click(page,'#sheet [data-a=reidwater][data-row="2"]');
      await correct(page);
      await contains(page,'#enc',/Row 2 watered/i);
    }],
    ['taming changes the real pony trust and finds its stall','tame',{},async page=>{
      await shown(page,'#enc #sql').waitFor({state:'visible'});
      assert.equal(await shown(page,'#sheet [data-op=offer]').count(),0);
      await contains(page,'#enc',/First submission spends 1 oat bundle and reserves a stall/i);
      assert.equal(await page.locator('#q-body .taming-query-lead .farm-risk').evaluate(cost=>
        cost.nextElementSibling?.matches('.ask')),true);
      for(let attempt=0;attempt<3;attempt++){
        if(attempt)await click(page,'#enc [data-a=farmnext]');
        await correct(page);
      }
      await contains(page,'#enc',/tamed and has a place in your stable/i);
    }],
    ['wild foraging opens a native query and yields an oat sample','gather',{plant:'oats'},async page=>{
      await contains(page,'#enc',/Forage Oats/i);
      await shown(page,'#enc #sql').waitFor({state:'visible'});
      assert.equal(await shown(page,'#sheet [data-op=harvest]').count(),0);
      await correct(page);
      await contains(page,'#enc',/gathered [\s\S]*oat/i);
    }],
    ['workshop crafting runs its native grader','craft',{trade:'smith'},async page=>{
      await correct(page);
      await contains(page,'#enc .rollline',/Correct query/i);
    }],
    ['the shore preset can cast from dry quay ground','shore',{rank:'100'},async page=>{
      await page.waitForFunction(()=>Scene.fishingTargets().some(water=>water.access==='shore'&&
        BoatRoutes.castWater(Scene.debug().world,water.x,water.y)),null,{timeout:75000});
      assert.equal(await shown(page,'#sql').isVisible(),false);
    }],
    ['the water-inspection order opens and grades from a native fishing site','order',{job:'water'},async page=>{
      await shown(page,'#enc #sql').waitFor({state:'visible'});
      await correct(page);
      await contains(page,'#enc',/Query complete[\s\S]*You demonstrated the target concept/i);
    }],
    ['the Bilge docket reveals the real solution clue','dungeon',{},async page=>{
      const text="SELECT bay FROM docket WHERE mark = 'Blue coil'";
      await typed(page,'#enc',text);
      await contains(page,'#enc',/The high locker/i);
    }],
    ['native recovery restores depleted resources','recover',{},async page=>{
      await correct(page);
      await contains(page,'#enc',/Recovered \d+(?:\.\d+)? mana and \d+(?:\.\d+)? stamina/i);
    }],
    ['rival theft reaches the real purse or caught result','covert',{},async page=>{
      await click(page,'#combat-bar [data-id=steal]');
      await typed(page,'#fight','SELECT -987654321 AS unrelated_result');
      await contains(page,'#fight',/Caught|Purse lifted/i);
    }],
    ['optional lock uses the query and opens its result','lock',{},async page=>{
      await correct(page);
      await contains(page,'#enc',/trap is disarmed|The lock holds/i);
    }],
    ['live combat selects a real target and grades the basic weapon action','combat',{},async page=>{
      await click(page,'#combat-bar [data-id="basic.swords"]');
      await correct(page,'#fight');
      await page.locator('#combat-result').waitFor({state:'visible',timeout:10000});
    }],
    ['ordinary correct SQL is graded at the profession desk','curriculum',{mode:'ordinary',profession:'fishing'},async page=>{
      await correct(page);
      await contains(page,'#enc',/Query complete[\s\S]*You demonstrated the target concept/i);
    }],
    ['open SQL renders real sandbox rows with no outcome grade','sandbox',{},async page=>{
      const editor=shown(page,'#view #sql');
      await editor.fill('SELECT 42 AS practice_marker');
      await click(page,'#view [data-a=conrun]');
      await contains(page,'#con-out',/practice_marker\s+42/i);
      assert.equal(await shown(page,'#view [data-a=practicefill][data-grade=correct]').count(),0);
    },{viewport:{width:1280,height:800}}],

    ['native poker rehearsal uses the actual partial fill and spends the street read','casino',{game:'poker'},async page=>{
      await dismissCoach(page);
      await click(page,'#enc [data-a=pkread]');
      await contains(page,'#enc',/one submission[\s\S]*rehearsal/i);
      await click(page,'#enc [data-a=practicefill][data-grade=partial]');
      const editor=shown(page,'#enc #sql');
      await page.waitForFunction(()=>document.querySelector('#enc #sql')?.value.trim().length>2);
      assert.match(await editor.inputValue(),/rehearsal/i);
      await click(page,'#enc [data-fn=run]');
      await contains(page,'.tally-answer',/Partly right SQL/i);
      assert.equal(await shown(page,'#enc [data-a=pkread]').isDisabled(),true);
    }],
    ['native Aldermoot poker practice fills a latest-block count form','casino',{game:'capital'},async page=>{
      await dismissCoach(page);
      await click(page,'#enc [data-a=pkread]');
      await contains(page,'#enc',/highest block_no/i);
      await correct(page);
      await contains(page,'.tally-answer',/Correct SQL/i);
      assert.equal(await shown(page,'#enc [data-a=pkread]').isDisabled(),true);
    }],
    ['native poker rejects a reference to a private hand and spends one read','casino',{game:'poker'},async page=>{
      await click(page,'#enc [data-a=pkread]');
      await typed(page,'#enc','SELECT * FROM hands;');
      await contains(page,'.tally-answer',/no such table: hands[\s\S]*read is spent/i);
      assert.equal(await shown(page,'#enc [data-a=pkread]').isDisabled(),true);
    }],
    ['native blackjack grades a count query and reports only shown cards','casino',{game:'blackjack'},async page=>{
      await correct(page);
      await contains(page,'#enc',/Running count 0[\s\S]*0 cards shown in this shoe/i);
    }]
  ];
  try{
    const requested=process.argv.slice(2);
    const work=outcomes.filter(row=>!requested.length||requested.includes(row[1]));
    assert.ok(work.length,'Specify a valid activity id.');
    const failed=[];
    async function worker(){
      for(let item;(item=work.shift());){
        try{await recordCase(browser,...item);}catch(error){failed.push(error);console.error(error.message);}
      }
    }
    await Promise.all([worker(),worker()]);
    assert.equal(failed.length,0,'Native practice outcomes with failures');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
