/* Finite starting positions for the hosted practice session. Game activities keep
   their normal UI, SQL grader, prerequisites and settlement. */
const PracticeScenarios = (() => {
  const option = (id, label, pairs) => ({
    id, label, choices:pairs.map(([id,label])=>({id,label}))
  });
  const scenario = (id,label,description,options=[]) => ({id,label,description,options});
  const group = (id,label,scenarios) => ({id,label,scenarios});
  const builds = [['swords','Sword and bandages'],['fencing','Fencing and stealth'],
    ['archery','Bow'],['magery','Staff and spells']];
  const groups = [
    group('world','Field and water',[
      scenario('shore','Shore and boat fishing','Tap a fishing ripple to cast. A nearly full hold has room for a small catch.',[
        option('rank','Fishing skill',[['0','0 · beginner'],['45','45 · practiced'],['100','100 · specialist']]),
        option('start','Starting position',[['quay','Dry quay'],...PersonalBoats.classes.flatMap(({id,name})=>[
          [id,id===PersonalBoats.riverboat.id?name+' · river current':name], [id+'-loaded',name+' · nearly full']
        ])])]),
      scenario('reid','Reid’s outdoor lessons','Resume the chosen lesson at the place where you do the work.',[
        option('job','Lesson',[['fishing','Pier fishing'],['water','Water the nursery bed'],
          ['oats','Wild oats'],['tonic','Brew a Healing Draught']])]),
      scenario('farm','Farming and nursery work','Start at an owned crop or a public practice job.',[
        option('job','Activity',[['harvest','Harvest ripe oats'],['care','Care for a planted row'],
          ['farming','Paid farming job'],['harvesting','Paid foraging job'],['taming','Paid taming job']])]),
      scenario('gather','Wild foraging','Select a living plant or fungus to open its foraging query.',[
        option('plant','Specimen',[['oats','Wild oats'],['fungus','Common fungus']])]),
      scenario('tame','Animal taming','Approach a wild pack pony with feed and an available stall.'),
      scenario('fish-mastery','Fishing mastery','Study a specimen with the fishing prerequisites met.')
    ]),
    group('battle','Combat and covert work',[
      scenario('combat','Live combat','A trained build, native opponent and the normal action bar.',[
        option('build','Build',builds),option('opponent','Opponent',[['rat','Wharf Rat'],['crab','Shore Crab'],
          ['imp','Violet Imp'],['bandit','Road Bandit'],['examiner','First Circle Examiner']])]),
      scenario('ranked','Ranked dojo bout','Challenge the dojo master in nonlethal live combat.',[
        option('build','Build',builds),option('tier','Dojo',[['1','Tallyport'],['8','Aldermoot']])]),
      scenario('dojo','Dojo training','Practice with a dummy, a teacher, or a timed rival.',[
        option('style','Activity',[['dummy','Training dummy'],['mixed','Mixed teaching bout'],
          ['specialist','Specialist lesson'],['advanced9','Ninth Circle teaching'],
          ['advanced10','Tenth Circle teaching'],['tournament','Enter the tournament'],
          ['master','Timed bout with the master']])]),
      scenario('covert','Theft and stealth','Lift a real purse or use the native Hide action.',[
        option('job','Activity',[['steal','Lift a rival’s purse'],['hide','Hide and move unseen'],
          ['duel','Challenge the rival to a duel']])]),
      scenario('lock','Optional treasure lock','Use SQL to pick and disarm a lock or to force it.',[
        option('method','Method',[['lock','Pick and disarm'],['force','Force with Tactics']])]),
      scenario('recover','Recover out of combat','Use SQL to recover depleted mana and stamina.')
    ]),
    group('jobs','Exercises, crafts and lessons',[
      scenario('contract','Regional exercise, drill or rumor','Try a live activity with its normal result and reward.',[
        option('job','Activity',[['read','Tallyport SQL projection'],['write','Aldermoot practice insert'],
          ['drill','Daily drill'],['rumor','Tavern rumor']])]),
      scenario('craft','Make something at a workbench','Use normal materials and the workshop’s SQL prompt.',[
        option('trade','Trade',[['smith','Forge equipment'],['alchemy','Brew a Healing Draught'],
          ['carpentry','Build a storage chest'],['inscription','Prepare a spell scroll']])]),
      scenario('curriculum','Profession SQL desk','Practice profession SQL with the real grader.',[
        option('mode','Activity',[['ordinary','Independent job'],['guided','Lesson'],['practical','Guided job']]),
        option('profession','Profession',[
          ['farming','Farming'],['harvesting','Foraging'],['taming','Animal Taming'],['fishing','Fishing'],
          ['smith','Blacksmithing'],['alchemy','Alchemy'],['carpentry','Carpentry'],['inscription','Inscription'],
          ['rogue','Rogue trades'],['healing','Healing'],['arcane','Arcane practice'],['arms','Arms'],
          ['cartography','Cartography']])]),
      scenario('order','Advancement orders','Complete a native workshop or field inspection for an active order.',[
        option('job','Activity',[['sponsor','Issued workshop craft'],['review','Review a finished order’s SQL'],['water','Inspect fishing water'],
          ['animal','Observe an animal']])]),
      scenario('intro','First Steps SQL','Start at a real guide checkpoint.',[
        option('lesson','Checkpoint',[['cargo','Tamsin’s deck demonstration'],['dummy','Odalys’s first dummy'],
          ['technique','Odalys’s guided technique training'],['ledger','First SQL lesson']])]),
      scenario('dungeon','Bilge Vaults and field exercises','Start inside an existing dungeon with local objectives intact.',[
        option('job','Activity',[['docket','Set the ropewalk line'],['record','Try a dungeon SQL exercise'],
          ['lock','Open an optional chest'],['guardian','Fight a dungeon guardian']])])
    ]),
    group('free','Open SQL',[
      scenario('sandbox','SQL sandbox','Read or edit disposable practice data. Open SQL has no answer grade.'),
      scenario('casino','Casino reads','Run queries using the game’s table or betting rules. Open SQL has no answer grade.',[
        option('game','Table',[['wheel','Crooked Wheel · study'],['bet','Crooked Wheel · bet'],
          ['blackjack','Blackjack · count'],['poker','Poker · read the table'],['capital','Capital Poker · read the table']])])
    ])
  ];
  const catalogue = new Map(groups.flatMap(g=>g.scenarios.map(s=>[s.id,s])));
  const approach = [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
  const disciplinePath = {swords:'warrior',fencing:'thief',archery:'warrior',magery:'mage'};
  const looks = {warrior:0,thief:2,mage:4,crafter:6};
  const creatures = {rat:['b101',1],crab:['b103',1],imp:['b104',1],bandit:['b401',4]};
  const tutorialPosition = {dummy:3,technique:8};
  const starterTips = ['hero','ledger','shop','bag','fish','wheel','bj','poker','stealth','map','combat'];
  const quay = Geography.fromTownSurvey(1,292,910);

  function selections(id, values={}) {
    const preset=catalogue.get(id);
    if(!preset)throw new RangeError('Unknown practice activity.');
    return Object.fromEntries(preset.options.map(field=>[
      field.id,field.choices.find(choice=>choice.id===values[field.id])?.id||field.choices[0].id
    ]));
  }

  function equip(actor,helpers,weapon,tier) {
    const item=helpers.gear(weapon,tier);
    if(!item?.id)throw new Error('The practice weapon could not be prepared.');
    actor.inv.push(item);
    actor.eq.weapon=item.id;
  }

  function enrouteDungeon(actor,r,f) {
    const [x,y]=Dungeons.build(r,f).entry;
    actor.region=r;
    actor.dungeon={r,f,x,y,layout:Dungeons.revision(r),tutorial:false};
  }

  function prepareTechniques(actor,weapon,region) {
    const tier=weapon==='magery'?Math.max(3,region):region;
    const known=Array.from({length:tier},(_,i)=>Techniques.teach(actor,i+1)).flat();
    known.filter(id=>id.startsWith(weapon+'.')).slice(0,4)
      .forEach((id,i)=>Techniques.equip(actor,id,i,{weapon}));
  }

  function readyActor(ctx,path,level,skills,weapon,tier) {
    const {actor,helpers}=ctx;
    Object.assign(actor,CharacterLevels.newProgression(path),{
      name:'Practice hero',path,look:looks[path],intro:1,tut:3,gd:-1,
      gold:500,hints:3,tonics:4,bandages:12,
      pages:{a1:1,h1:1,s1:1,c1:1},
      seen:Object.fromEntries(starterTips.map(id=>[id,1]))
    });
    actor.progression.unlockedCap=level>50?55:50;
    actor.progression.xp=CharacterLevels.table[level-1].totalXp;
    Object.assign(actor.sk,skills);
    if(!CharacterLevels.view(actor).ok)throw new RangeError('Invalid practice character allocation.');
    equip(actor,helpers,weapon,tier);
    Progression.normalize(actor);
    actor.hp=Progression.maxHp(actor);
    actor.mana=Progression.maxMana(actor);
    actor.stamina=Progression.maxStamina(actor);
  }

  function equipRod(actor) {
    ReidLessons.issueRod(actor);
    (actor.eq ??= {}).weapon = 'starter-rod';
  }

  function loadPracticeHold(actor,world,boat) {
    const ore={store:'mats',key:'2'};
    const coin={store:'coinage',key:'gold'};
    const oreMg=ItemMass.measureMg(ore,1), coinMg=ItemMass.measureMg(coin,1);
    const marginMg=40000;
    const load=(ref,count,cargoId)=>{
      const {revision}=BoatCargo.lookup(actor,world,boat.id);
      return BoatCargo.admitExact(actor,world,boat.id,{ref,count,cargoId,revision,origin:{kind:BoatCargo.originKinds.pack}});
    };
    const capacityMg=PersonalBoats.classOf(boat.hull).capacityGrams*1000;
    const oreCount=Math.floor((capacityMg-marginMg)/oreMg);
    actor.mats[ore.key]=oreCount;
    const oreLoad=load(ore,oreCount,'practice-ore');
    const coinCount=Math.floor((oreLoad.freeMg-marginMg)/coinMg);
    if(!oreLoad.ok || coinCount>0 && !load(coin,coinCount,'practice-coins').ok)
      throw new Error('The practice hold could not be loaded.');
  }

  function enterFishingBoat({actor,account,scene},start) {
    const loaded=start.endsWith('-loaded');
    const hull=PersonalBoats.classOf(loaded?start.slice(0,-7):start);
    const world=account.world;
    const originalFleet=actor.boats;
    const beginner=actor.sk.fishing===0;
    const docks=new Set([beginner?PersonalBoats.docks[0]:PersonalBoats.launchDocks.at(-1),
      ...PersonalBoats.launchDocks]);
    let fallback;
    const rememberStart=(dock,boat,fleet)=>{
      const stopped={...boat};
      return {dock,boat:stopped,fleet:{...fleet,fleet:fleet.fleet.map(entry=>entry===boat?stopped:entry)}};
    };
    for(const dock of docks){
      scene.hop(dock.x,dock.y);
      actor.boats=originalFleet;
      if(scene.boatDock(dock.region)?.id!==dock.id)continue;
      const berth=scene.boatBerths(dock.region,hull.id)[0];
      if(!berth)continue;
      const purse=actor.gold;
      actor.gold+=hull.price;
      const owned=PersonalBoats.purchase(actor,world,dock,berth,hull.id);
      actor.gold=purse;
      if(!owned)continue;
      const boat=owned.fleet.at(-1);
      actor.boats=owned;
      actor.boats.active=boat.id;
      if(hull===PersonalBoats.riverboat){
        for(const start of scene.riverPracticeStarts(boat)){
          Object.assign(boat,start);
          scene.load(null,dock.region,true);
          if(scene.piloting()!==boat.id)continue;
          if(practiceFishingWaterInReach(scene)){
            if(loaded)loadPracticeHold(actor,world,boat);
            return;
          }
          if(!fallback&&approach.some(([dx,dy])=>scene.practiceFishableWater(boat.x+dx,boat.y+dy)))
            fallback=rememberStart(dock,boat,owned);
        }
        continue;
      }
      scene.load(boat.land,dock.region,true);
      if(scene.piloting()!==boat.id)continue;
      if(!fallback)fallback=rememberStart(dock,boat,owned);
      for(let step=0;step<=8;step++){
        if(practiceFishingWaterInReach(scene)){
          if(loaded)loadPracticeHold(actor,world,boat);
          return;
        }
        if(step<8&&!scene.advanceBoatFromDock(dock.dx,dock.dy))break;
      }
    }
    if(!fallback)throw new Error(hull===PersonalBoats.riverboat?
      'No fishable river current was available for this practice boat.':'No berth was available for this practice boat.');
    actor.boats=fallback.fleet;
    scene.load(fallback.boat.land,fallback.dock.region,true);
    if(loaded)loadPracticeHold(actor,world,fallback.boat);
  }

  function practiceFishingWaterInReach(scene,habitat) {
    const readyThrough=Date.now()+15000;
    return scene.fishingTargets(true).some(water=>
      water.patchExpires>=readyThrough&&(!habitat||water.waterHabitat===habitat));
  }

  function enterFishingQuay(ctx){
    const {scene}=ctx;
    const [x,y]=quay;
    const harbour='salt-harbor';
    const banks=scene.fishingGuideWaters(1).filter(site=>
      site.access==='shore'&&site.stance&&site.id!=='f1-pier'&&site.waterHabitat===harbour);
    banks.sort((a,b)=>Math.hypot(a.stance[0]-x,a.stance[1]-y)-Math.hypot(b.stance[0]-x,b.stance[1]-y));
    const surveyed=new Set(banks.map(site=>site.stance.join(',')));
    const positions=[[0,0],...approach].map(([dx,dy])=>[x+dx,y+dy]).concat(banks.map(site=>site.stance));
    const tried=new Set();
    let nextBank;
    for(const stance of positions){
      const key=stance.join(',');
      if(tried.has(key))continue;
      tried.add(key);
      const safe=scene.safePosition(stance,1);
      if(!safe||safe[0]!==stance[0]||safe[1]!==stance[1])continue;
      if(!nextBank&&surveyed.has(key))nextBank=stance;
      scene.hop(...stance);
      if(practiceFishingWaterInReach(scene,harbour))return;
    }
    if(nextBank){
      scene.hop(...nextBank);
      return;
    }
    // The named pier has a surveyed approach players can reach while patches cycle.
    lessonPier(ctx);
  }

  function prepareOrder(world,actor,job) {
    const workshop=job==='sponsor'||job==='review';
    const spec=workshop?'fittings':job==='water'?'watershed-inspection':'companion-survey';
    const skill=workshop?'smith':job==='water'?'fishing':'taming';
    const recipient={recipient:actor.uid,skill:skill==='taming'?'swords':skill,skillTier:1,levelTier:1};
    const orders=world.advancementOrders ||= AdvancementOrders.fresh();
    if(!AdvancementOrders.accept(orders,spec,actor,recipient,0,8,.5,workshop))
      throw new Error('The practice commission could not be prepared.');
    if(job!=='review')return;
    for(const proof of ['practice-fitting-1','practice-fitting-2']){
      if(!AdvancementOrders.serviceOrder(orders,actor.uid,'uncommon',proof,true,0))
        throw new Error('The practice delivery could not be prepared.');
    }
    AdvancementOrders.credit(orders,actor.uid,'profession',24*Farm.minute);
  }

  function preparePonyPopulation(world) {
    const farm=world.farm ||= Farm.create();
    const {region}=Farm.animals.pony;
    // Leave space in the normal regional population for the selected animal.
    for(const [species,animal] of Object.entries(Farm.animals)){
      if(species!=='pony'&&animal.region===region)farm.draws[species]={next:farm.time+Farm.day,misses:0};
    }
    return farm;
  }

  function prepare({id,options,account,actor,helpers}) {
    const opts=selections(id,options);
    const world=account.worlds[account.world];
    const {build='swords',opponent,job,lesson,style,tier,trade,rank}=opts;
    const craft=id==='craft'||id==='order'||id==='curriculum'||id==='farm';
    const covert=id==='covert'||id==='lock';
    const weapon=covert?'fencing':build;
    let level=15,skills={},grade=1;
    if(id==='combat'||id==='ranked'){
      const advanced=tier==='8'||opponent==='bandit';
      const magic=build==='magery';
      level=advanced?50:27;
      grade=tier==='8'?8:opponent==='bandit'?4:1;
      skills={[build]:advanced?98:60,tactics:advanced?85:35,healing:45,
        ...(magic?{eval:advanced?90:40,meditation:30}:{anatomy:advanced?85:30})};
    }
    if(covert){level=34;skills={stealing:70,hiding:65,stealth:50,lockpicking:65,tactics:65};}
    if(id==='shore'){level=+rank===100?50:15;skills={fishing:+rank};}
    if(id==='craft'){level=35;skills={smith:70,alchemy:70,carpentry:70,inscription:70};}
    if(id==='order'){level=50;skills=job==='water'?{fishing:100}:job==='animal'?{taming:100}:{smith:100};}
    if(id==='fish-mastery'){level=55;skills={fishing:100};}
    readyActor({actor,helpers},covert?'thief':craft?'crafter':disciplinePath[build],level,skills,weapon,grade);
    switch(id){
      case 'shore':
        equipRod(actor);
        actor.pos=quay.slice();
        break;
      case 'reid':
        ReidLessons.select(actor,job);
        if(job==='fishing')equipRod(actor);
        break;
      case 'tame':
        actor.region=Farm.animals.pony.region;
        actor.farmGoods={[Farm.foodKey(Farm.animals.pony)]:3};
        preparePonyPopulation(world).stable.capacity=1;
        break;
      case 'farm':
        if(job==='harvest'||job==='care')actor.farmGoods={[Farm.seed('oats')]:1};
        break;
      case 'fish-mastery': {
        const rare=OutdoorEcology.fish.find(fish=>fish.band===2);
        if(!rare)throw new Error('The fishing catalogue has no mastery specimen.');
        actor.farmGoods={'specimen:fungus-wavy-cap':1};
        actor.ecologyRareFish={world:account.world,actor:actor.uid,species:rare.id};
        equipRod(actor);
        break;
      }
      case 'combat':
        actor.region=creatures[opponent]?.[1]||1;
        if(opponent==='examiner'){actor.met['1.0']=1;actor.trialsSponsor='varrick';}
        prepareTechniques(actor,build,grade);
        break;
      case 'ranked':
        actor.region=Number(tier);
        prepareTechniques(actor,build,grade);
        if(actor.region===8)actor.dj=Object.fromEntries(Array.from({length:7},(_,i)=>[i+1,{ranked:true}]));
        break;
      case 'dojo':
        if(style.startsWith('advanced'))actor.region=8;
        if(style==='master')actor.dj={1:{champ:1}};
        break;
      case 'recover':
        actor.mana=0;
        actor.stamina=0;
        break;
      case 'contract':
        actor.stats.ok=5;
        if(job==='write')actor.region=8;
        if(job==='rumor'){
          for(const task of Content.CONTRACTS.filter(task=>task.r===1).slice(0,5))
            actor.done[task.id]={t:Date.now(),tries:0,hint:0};
        }
        break;
      case 'craft':
        actor.mats[1]=20;
        break;
      case 'order':
        if(job==='water')equipRod(actor);
        if(job==='animal'){
          actor.region=Farm.animals.pony.region;
          preparePonyPopulation(world);
        }
        prepareOrder(world,actor,job);
        break;
      case 'intro':
        if(lesson==='cargo'){
          actor.prologue={...Prologue.fresh(),named:true,phase:'cargo'};
          actor.tut=0;
        }else if(lesson in tutorialPosition){
          actor.gd=tutorialPosition[lesson];
          actor.tut=1;
          actor.met['1.0']=1;
          actor.seen['intro.spar']=1;
          if(lesson==='technique')actor.seen['intro.practice']=1;
        }else actor.tut=0;
        break;
      case 'dungeon': {
        enrouteDungeon(actor,job==='record'?2:1,0);
        break;
      }
      case 'casino':
        if(opts.game==='capital'){
          actor.region=8;
          actor.interior={v:1,id:'casino-8',r:8,f:1};
        }
        break;
    }
  }

  function placeNear(scene,e,reachable) {
    const {map}=scene.debug();
    for(const [dx,dy] of approach){
      const x=Math.round(e.x)+dx,y=Math.round(e.y)+dy,i=y*map.w+x;
      if(x<1||y<1||x>=map.w-1||y>=map.h-1||map.solid[i]||map.occ.has(i)||map.t[i]===4)continue;
      scene.hop(x,y);
      if(reachable(e))return true;
    }
    return false;
  }

  function contact(ctx, match, label, {reach=ctx.scene.farmReach, interact=true}={}) {
    const {scene,helpers}=ctx;
    const at=scene.pos();
    const candidates=scene.ents().filter(e=>match(e)&&!e.hidden&&!e.dead&&e.dying==null);
    candidates.sort((a,b)=>Math.hypot(a.x-at[0],a.y-at[1])-Math.hypot(b.x-at[0],b.y-at[1]));
    for(const entity of candidates){
      if(!placeNear(scene,entity,reach))continue;
      if(interact)helpers.interact(entity);
      return entity;
    }
    throw new Error('Could not reach '+label+' in this practice session.');
  }

  function kind(ctx,id,fields={},extra) {
    return contact(ctx,e=>e.kind===id&&Object.entries(fields).every(([key,value])=>e[key]===value),id,extra);
  }

  function lessonPier(ctx){
    const site=ctx.scene.sites().find(e=>e.id==='f1-pier');
    if(!site)throw new Error('Could not find the native lesson pier.');
    const target={x:site.x,y:site.y,fid:site.id};
    const reach=()=>!!ctx.scene.fishableWater(target);
    const mark=ctx.scene.ents().find(e=>e.fid===site.id);
    if(mark?.castAt){
      ctx.scene.hop(...mark.castAt);
      if(reach())return;
    }
    if(!placeNear(ctx.scene,site,reach))throw new Error('Could not reach the native lesson pier water.');
  }

  function farmSite(scene){
    const [tx,ty]=scene.towns()[1];
    // Sample the entire outskirts. Fixed spokes can all land in terrain
    // that a given world's seed makes unsuitable for plots.
    for(let ring=18;ring<=72;ring+=3){
      for(let offset=-ring;offset<=ring;offset+=3){
        for(const [dx,dy] of [[ring,offset],[offset,ring],[-ring,offset],[offset,-ring]]){
          const x=tx+dx,y=ty+dy,px=x+5,py=y+4;
          if(scene.estateRegion(px,py)!==1)continue;
          const home={id:'practice-farm',x,y,w:3,h:2,r:1,shape:0,mat:2,chest:[],garden:1,name:'Farm Cottage'};
          const plot=scene.estateFits({kind:'plot',home,x:px,y:py});
          if(!plot.why&&!plot.objects.length&&!scene.homeFits(x,y,home.w,home.h))return home;
        }
      }
    }
    throw new Error('Could not find ground for the practice farm.');
  }

  function farmPlot(ctx,ripe){
    const {scene,account,actor}=ctx;
    const farm=account.worlds[account.world].farm ||= Farm.create();
    const home=farmSite(scene);
    const {id}=home;
    actor.homes.push(home);
    scene.addHome(home);
    farm.gold=110;
    if(!Farm.claimTile(farm,id,'0,0'))throw new Error('Could not till the practice plot.');
    const tile=farm.parcels[id].tiles['0,0'];
    if(!Farm.sow(farm,tile,actor.farmGoods,'oats',actor.sk.farming||0))
      throw new Error('Could not sow the practice plot.');
    if(ripe){
      Farm.tend(tile.crop,actor.uid);
      tile.crop.elapsed=Farm.crops.oats.time*Farm.minute;
      Farm.tend(tile.crop,actor.uid);
    }
    scene.farmRefresh();
    return kind(ctx,'farmplot',{homeId:id});
  }

  function wild(ctx,plant,lesson=false){
    ctx.scene.farmRefresh();
    return contact(ctx,e=>e.kind==='farmplant'&&e.r===1&&
      (plant==='fungus'?e.crop?.startsWith('fungus-')&&(OutdoorEcology.species(e.crop)?.gate||0)===0:e.crop==='oats'&&(!lesson||e.farmKey===FarmField.lessonOatsKey)),'wild '+plant);
  }

  function pony(ctx){
    ctx.scene.farmRefresh();
    return kind(ctx,'farmwild',{species:'pony'},{reach:ctx.scene.farmOfferReach});
  }

  function farmControl(act,op,key) {
    // The active farm page owns the normal action token.
    const button=document.querySelector('#sheet [data-a="farmcmd"][data-op="'+op+'"][data-key="'+key+'"]');
    if(!button||button.disabled)throw new Error('The practice farm job is unavailable.');
    return act('farmcmd',button.dataset);
  }

  function combatContact(ctx,match,name) {
    const {scene,helpers}=ctx;
    const reach=entity=>{
      const facts=scene.combatFacts(entity);
      return !!(facts?.melee&&facts.lineOfFire);
    };
    const target=contact(ctx,e=>!e.npcHunter&&match(e),name,{reach,interact:false});
    if(!helpers.combat(target))throw new Error('Could not select '+name+' for combat.');
    return target;
  }

  function enter(ctx) {
    const {id,actor,scene,helpers}=ctx;
    const {act,hall,combat}=helpers;
    const {opponent,job,lesson,style,trade,mode,profession,method,game,plant,start}=selections(id,ctx.options);
    switch(id){
      case 'shore':
        if(start!=='quay')return enterFishingBoat(ctx,start);
        return enterFishingQuay(ctx);
      case 'reid':
        if(job==='fishing')return lessonPier(ctx);
        if(job==='water')return kind(ctx,'farmnursery',{r:1});
        if(job==='tonic')return kind(ctx,'bench',{lessonBench:true});
        return wild(ctx,'oats',true);
      case 'farm':
        if(job==='care'||job==='harvest')return farmPlot(ctx,job==='harvest');
        kind(ctx,'farmnursery',{r:1});
        return farmControl(act,'job',job+':0');
      case 'gather':
        return wild(ctx,plant);
      case 'tame':
        return pony(ctx);
      case 'fish-mastery':
        act('tab',{t:'bag'});
        return act('farmgood',{k:'specimen:fungus-wavy-cap'});
      case 'combat': {
        if(opponent==='examiner')return kind(ctx,'boss',{r:actor.region});
        const [bounty,r]=creatures[opponent];
        return combatContact(ctx,e=>e.kind==='mon'&&e.r===r&&(e.inst?.tpl===bounty||e.species===bounty),
          Content.MONSTERS[bounty][0]);
      }
      case 'ranked':
        hall(actor.region);
        kind(ctx,'master',{r:actor.region});
        return act('rankedoffer');
      case 'dojo':
        hall(actor.region);
        if(style==='dummy')return contact(ctx,e=>e.kind==='dummy'&&e.i!==9,'training dummy');
        if(style==='tournament')return kind(ctx,'bracket',{r:actor.region});
        if(style==='master')return act('djmaster');
        if(style==='specialist')return kind(ctx,'student',{r:actor.region});
        return act('learnpractice',{r:actor.region,advanced:style.startsWith('advanced')?Number(style.slice(8)):undefined});
      case 'covert': {
        if(job==='hide'){hall(1);return act('conceal');}
        const target=kind(ctx,'rival',{r:1},job==='steal'?
          {reach:e=>scene.farmReach(e)&&scene.behind(e),interact:false}:undefined);
        if(job==='duel')return act('start',{k:'rival',m:'duel'});
        target.unseen=!target.alert;
        return combat(target,true);
      }
      case 'lock':
        kind(ctx,'cache',{r:1});
        return act('lockwork',{kind:method});
      case 'recover':
        return act('outrecover');
      case 'contract':
        if(job==='rumor'){kind(ctx,'tavern',{r:1});return act('start',{k:'rumor',id:Content.RUMORS[0].id});}
        if(job==='drill'){kind(ctx,'board',{r:1});return act('start',{k:'round',i:0});}
        return act('contract',{id:job==='write'?'c801':'c101'});
      case 'craft':
        kind(ctx,'bench',{r:1,lessonBench:true});
        if(trade==='carpentry'||trade==='inscription')return act('profession',{id:trade==='carpentry'?'chest':'spellscroll'});
        return act('craft',{id:trade==='alchemy'?'tonic':'uncommon'});
      case 'curriculum':
        kind(ctx,'farmnursery',{r:1});
        return act('curriculumtask',{id:'select',mode,profession});
      case 'order':
        if(job==='review'){hall(1);return act('orderreview');}
        if(job==='sponsor'){
          kind(ctx,'bench',{r:1,lessonBench:true});
          return act('ordersponsorbench');
        }
        if(job==='water'){
          lessonPier(ctx);
          const site=scene.fishingPracticeSite('f1-pier');
          const water=site&&scene.fishingInspectableAt(site.x,site.y);
          if(!water)throw new Error('Could not inspect the native lesson pier water.');
          helpers.shore(water,{inspect:true});
        }else pony(ctx);
        return act('orderinspect');
      case 'intro':
        if(lesson==='cargo')return act('boatmanifest');
        if(lesson==='ledger')return act('start',{k:'intro'});
        hall(1);
        if(lesson==='dummy')return kind(ctx,'dummy',{i:9});
        return kind(ctx,'odalys');
      case 'dungeon':
        if(job==='lock')return contact(ctx,e=>e.kind==='dcache'&&!e.tutorial,'dungeon treasure lock');
        if(job==='guardian')return combatContact(ctx,e=>e.storyKeeper,'the Bilge keeper');
        if(job==='docket')return contact(ctx,e=>e.docket,'ropewalk cleat');
        return contact(ctx,e=>e.record,'field practice station');
      case 'sandbox':
        act('tab',{t:'ledger'});
        act('lsub',{s:'sandbox'});
        return act('conedit');
      case 'casino':
        if(game==='capital'){
          if(scene.venueState()?.id!=='casino-8')throw new Error('Could not open the upstairs poker room.');
          if(CapitalPoker.weekend(new Date())!==null)return act('capitalroom');
          return act('pksit',{r:8,table:1,n:20*CapitalPoker.stakes[0].bb});
        }
        contact(ctx,e=>e.kind==='casino'&&e.r===actor.region&&(!e.station||e.station==='poker'),'casino host');
        if(game==='poker')return act('pksit',{r:1,n:20*Poker.ROOM[0].bb});
        if(game==='blackjack'){act('bjopen',{r:1});return act('bjcount');}
        act('whopen',{r:1});
        if(game==='bet')return act('whmode',{m:'bet'});
    }
  }

  return Object.freeze({groups,prepare,enter});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PracticeScenarios;
