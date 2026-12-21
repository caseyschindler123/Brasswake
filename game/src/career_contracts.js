/* Accepted contracts keep their terms even when the catalog or season changes. */
const CareerContracts = (() => {
  const tiers = [
    ['Apprentice', 0, 7, 280, 2], ['Local', 25, 12, 510, 2],
    ['Regional', 45, 17, 760, 2], ['Specialist', 70, 25, 1110, 3],
    ['Master', 90, 32, 1500, 3], ['Grandmaster', 105, 45, 1950, 4]
  ];
  const disciplines = [
    ['farming','farming','Trial beds','Inspect beds and prepare the next sowing'],
    ['harvesting','harvesting','Herbal survey','Sort samples for the apothecary'],
    ['taming','taming','Stable shift','Check feed and prepare a foster stall'],
    ['fishing','fishing','Harbor work','Inspect the catch ledger and mend nets'],
    ['smith','smith','Forge repair','Inspect damaged tools and issue repairs'],
    ['carpentry','carpentry','Estate fittings','Check measurements and allocate timber'],
    ['alchemy','alchemy','Preservation batch','Sort ingredients and prepare a batch'],
    ['inscription','inscription','Archive order','Compare records and prepare an inscription'],
    ['rogue','lockpicking','Lock service','Inspect issued locks and record faults'],
    ['rogue','stealing','Bonded recovery','Trace missing stock for a bonded buyer']
  ];
  // Orders use employer-owned stock. Field deliveries surrender the actual
  // lot or specimen at handover. Public work remains available year-round.
  const commissions = {
    farming: [['crop','Crop shipment'], ['issued','Prepare sheltered trial beds','seed',2,'prepared beds']],
    harvesting: [['field','Botanical shipment'], ['issued','Grade the apothecary’s samples','samples',2,'catalogued samples']],
    taming: [['tame','Companion placement'], ['issued','Fit the foster stall and portion feed','feed',2,'prepared stall']],
    fishing: [['fish','Land a fish for the buyer'], ['issued','Mend the employer’s net','twine',2,'mended net']],
    smith: [['issued','Refit a broken tool','iron',2,'repaired tool'], ['issued','Fit and rivet an issued harness','rivets',3,'fitted harness'],
      ['issued','Repair an issued cuirass','iron',4,'repaired cuirass']],
    carpentry: [['issued','Join a storage chest','timber',6,'storage chest'], ['issued','Fit an archive shelf','timber',8,'archive shelf']],
    alchemy: [['issued','Preserve the employer’s provisions','reagents',2,'preserved provisions'], ['issued','Brew a healing draught','reagents',3,'healing draught']],
    inscription: [['issued','Bind a prepared spell scroll','sigils',3,'prepared scroll'], ['issued','Inscribe the archive register','sigils',2,'inscribed register']],
    lockpicking: [['issued','Disarm and service the practice lock','fittings',2,'serviced lock'], ['recovery','Open an intact field lock']],
    stealing: [['issued','Audit an employer’s missing freight','manifest',1,'checked recovery manifest'], ['theft','Recover a fresh carrier’s goods']]
  };
  const madeGoods = {
    smith:['gear','Deliver newly forged equipment'], carpentry:['chest','Deliver a newly built chest'],
    alchemy:['tonic','Deliver a newly brewed draught'], inscription:['spellscroll','Deliver a newly prepared scroll']
  };
  const deliveryInstructions = {
    crop:'Harvest a new plot and keep one unit of the crop for the buyer.',
    field:'Gather a fresh unbound specimen or wild crop and bring one unit.',
    tame:'Tame a companion and bring it off the saddle with its cargo emptied.',
    fish:'Land an ordinary fish from the shore and keep it unpacked in your tackle.',
    gear:'Forge a new piece at a workbench and bring it unequipped.',
    chest:'Build a storage chest at a workbench and leave it uninstalled.',
    tonic:'Brew a Healing Draught and keep it for delivery.',
    spellscroll:'Prepare a spell scroll at a workbench and keep it unused.',
    recovery:'Open and disarm a fresh field lock, then report to the employer.',
    theft:'Complete a clean lift on a fresh carrier, then return to report it.'
  };
  const repeated = new Set(Object.keys(deliveryInstructions));
  const instructions = stage=>deliveryInstructions[stage?.kind]||stage?.label;
  function termsFor(job, stage=job.stage) {
    if (!job.rules) return null;
    const choices=commissions[job.skill];
    if(job.variant==='delivery'&&madeGoods[job.skill]&&stage%2===0&&!job.substitutions?.[stage]){
      const [kind,label]=madeGoods[job.skill];
      return {kind,label};
    }
    let choice;
    if (job.variant==='public'||job.substitutions?.[stage]) choice=choices.find(([kind])=>kind==='issued');
    else if(job.tier===0)choice=choices.find(([kind])=>kind==='issued');
    else choice=choices[(stage+(job.season==='winter'?1:0))%choices.length];
    const [kind,label,material,units,output] = choice;
    return {kind,label,material,units,output};
  }
  // A delivery allowance compensates for supplies, failed work and bringing
  // the workpiece to the buyer. An issued stage cannot draw this allowance.
  const deliveryCompensation = {
    crop:16, field:12, tame:96, fish:26, gear:68, chest:52,
    tonic:42, spellscroll:34, recovery:15, theft:38
  };
  const winterCosts = new Set(['crop','field','fish','tame']);
  const reserveLimit=3600;
  const outstanding = (state, region) => Object.values(state.active).reduce((total,job)=>
    total+(job.rules&&job.region===region?job.escrow.wage:0),0);
  const fresh = () => ({serial:0, active:{}, paid:{}});
  const interval = 12 * 60000;
  const offer = (skill, index, region, terms) => {
    const discipline = disciplines.find(row => row[1] === skill), tier = tiers[index];
    if (!discipline || !tier || !Number.isInteger(region) || region < 1 || region > 8) return null;
    const [profession,, title, work] = discipline, [label, rank, minutes, rate, stages] = tier;
    const pay=Math.round(rate*minutes/60);
    const offer={key:skill+'-'+index,skill,profession,title:label+' '+title.toLowerCase(),
      work,rank,minutes,region,tier:index,stages,pay};
    if(!terms)return offer;
    const schedule={...offer,rules:1,variant:terms.variant,season:terms.season};
    const allowances=Array.from({length:stages},(_,stage)=>{
      const kind=termsFor(schedule,stage).kind;
      const seasonal=terms.season==='winter'&&winterCosts.has(kind)?1.18:1;
      const local=region===7?1.08:region===4?.96:1;
      return Math.round((deliveryCompensation[kind]||0)*seasonal*local);
    });
    return {...offer,basePay:pay,allowances,pay:pay+allowances.reduce((n,amount)=>n+amount,0)};
  };
  // Stop the labor clock on numeric creep along a blocked collision edge.
  // A tenth of a tile per second is well below the supported walking paces.
  // A second town step can be a fraction of a millisecond. Reject collision
  // settling even when that step makes its apparent speed look high.
  const walkingSeconds = (dx,dy,seconds) => seconds>0 && Math.abs(dx)<1 && Math.abs(dy)<1 &&
    (dx*dx+dy*dy)>=Math.max(.001,seconds*.1)**2 ? seconds : 0;
  const budget = 520;
  const paid = (state, region, time) => state?.paid[region]?.period === Math.floor(time / interval) ?
    state.paid[region].amount : 0;
  function menuChoice(subject) {
    const match=/^([a-z]+)-(\d)(?:-(public|delivery))?$/.exec(subject);
    if(!match)return null;
    const [,skill,index,variant='specialty']=match;
    if(variant==='delivery'&&!Object.hasOwn(madeGoods,skill))return null;
    return {skill,tier:Number(index),variant};
  }
  function accept(state, actor, skill, index, region, time, options) {
    const terms = offer(skill,index,region,options);
    if (!terms || !actor?.uid || state.active[actor.uid] || !Number.isFinite(time) ||
        (actor.sk?.[skill] || 0) < terms.rank || paid(state,region,time) >= budget) return null;
    if(options && outstanding(state,region)+terms.pay>reserveLimit)return null;
    const job=state.active[actor.uid] = {...terms, actor:actor.uid, id:'career-'+(++state.serial),
      accepted:time, stage:0, credited:0, paid:0, supplied:terms.stages};
    if(options){
      Object.assign(job,{rules:1,season:options.season,variant:options.variant,employer:options.employer,
        evidence:null,used:[],escrow:{wage:job.pay,stock:{},stageStock:{}}});
      for(let stage=0;stage<job.stages;stage++)reserveSupplies(job,stage);
    }
    return job;
  }
  function reserveSupplies(job, stage) {
    const terms=termsFor(job,stage);
    if(!terms.material)return;
    const units=terms.units+5*Math.ceil(terms.units/2);
    if(job.escrow.stageStock){
      job.escrow.stageStock[stage]=units;
      if(stage===job.stage)job.escrow.stock={[terms.material]:units};
    }else job.escrow.stock[terms.material]=(job.escrow.stock[terms.material]||0)+units;
  }
  function stagePay(job) {
    const pay=job.basePay ?? job.pay;
    const wageThrough=stage=>job.tier===0&&stage===0&&job.allowances?4:
      Math.floor(pay*required(job,stage)/(job.minutes*60000));
    const partial=wageThrough(job.stage);
    if(!job.allowances)return partial-job.paid;
    return partial-(job.stage?wageThrough(job.stage-1):0)+(job.allowances[job.stage]||0);
  }
  const required = (job,stage=job.stage) => job.tier===0&&stage===0 ? 60000 : Math.floor(job.minutes * 60000 * (stage+1) / job.stages);
  function credit(state, actor, elapsed) {
    const job = state?.active[actor];
    if (job && Number.isSafeInteger(elapsed) && elapsed > 0)
      job.credited = Math.min(required(job),job.credited+elapsed);
  }
  function observe(state, actor, event) {
    const job=state?.active[actor], terms=job&&termsFor(job);
    if(!terms || !repeated.has(terms.kind) || event.kind!==terms.kind || !event.id ||
      job.evidence || job.used.includes(event.id) || (event.region && event.region!==job.region))return false;
    job.evidence={id:event.id,kind:event.kind,species:event.species,payload:event.payload,site:event.site};
    return true;
  }
  function substitute(job, season) {
    const current=job&&termsFor(job);
    if(!current||!repeated.has(current.kind)||job.season===season)return false;
    (job.substitutions ||= {})[job.stage]=season;
    job.evidence=null;
    reserveSupplies(job,job.stage);
    if(job.allowances){
      const released=job.allowances[job.stage]||0;
      job.allowances[job.stage]=0;
      job.escrow.wage-=released;
      job.pay-=released;
    }
    return true;
  }
  function spendStock(job, success) {
    const terms=termsFor(job);
    if(terms?.kind!=='issued')return false;
    const available=job.escrow.stock[terms.material]||0;
    const cost=success?terms.units:Math.ceil(terms.units/2);
    const reserved=job.escrow.stageStock;
    if(available<cost||reserved&&reserved[job.stage]<cost)return false;
    job.escrow.stock[terms.material]=available-cost;
    if(reserved)reserved[job.stage]-=cost;
    return true;
  }
  function canWork(state, job, time) {
    return !!job && job.supplied > 0 && job.credited >= required(job) &&
      (!job.rules || job.escrow.wage>=stagePay(job)) && paid(state,job.region,time)+stagePay(job)<=budget;
  }
  function settle(state, actor, jobId, stage, region, time, evidence) {
    const job = state.active[actor];
    if (!job || job.id !== jobId || job.stage !== stage || job.region !== region || !canWork(state,job,time)) return null;
    const terms=termsFor(job);
    if(terms){
      if(terms.kind==='issued'){
        if(evidence?.kind!=='issued'||!spendStock(job,true))return null;
      }else{
        if(!job.evidence || evidence?.id!==job.evidence.id)return null;
        job.used.push(job.evidence.id);
        job.evidence=null;
      }
    }
    const amount = stagePay(job), period = Math.floor(time/interval);
    state.paid[region] = {period, amount:paid(state,region,time)+amount};
    if(job.rules)job.escrow.wage-=amount;
    if(job.rules){
      (job.delivered ||= []).push(terms.output || terms.kind);
    }
    job.paid += amount;
    job.supplied--;
    job.stage++;
    if (job.stage === job.stages) delete state.active[actor];
    else if(job.escrow?.stageStock){
      delete job.escrow.stageStock[stage];
      const next=termsFor(job);
      job.escrow.stock=next.material?{[next.material]:job.escrow.stageStock[job.stage]}:{};
    }
    return {amount, id:jobId+'-'+stage, complete:job.stage===job.stages, output:terms?.output};
  }
  function cancel(state, actor, id) {
    if (state.active[actor]?.id !== id) return false;
    delete state.active[actor];
    return true;
  }
  // The physics loop caps each step at 50 ms. Count only the fraction of
  // this visible frame in which the character actually made progress.
  function travelTime(elapsed, simulated, walked) {
    if (!(elapsed>0 && elapsed<.5 && simulated>0 && walked>0)) return 0;
    return Math.min(.25,elapsed)*Math.min(1,walked/simulated);
  }
  return Object.freeze({fresh, tiers, disciplines, offer, accept, credit, required, stagePay, canWork, termsFor, observe, substitute, spendStock, settle, madeGoods, cancel, walkingSeconds, menuChoice, instructions, travelTime});
})();
if (typeof module !== 'undefined') module.exports = CareerContracts;
