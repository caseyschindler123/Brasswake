/* Once-per-question transactions share study progress across all characters. */
const ExamMastery = (() => {
  const exams = {
    '800': {setup:['Set up Business Central',90],finance:['Configure financials',130],trade:['Configure sales and purchasing',50],operations:['Perform Business Central operations',130]},
    '820': {design:['Design Business Central solutions',30],deploy:['Install, develop and deploy',50],objects:['Develop objects using AL',130],logic:['Develop user experiences and logic',70],test:['Test and monitor AL code',50],integrate:['Integrate applications',70]}
  };
  const outlineLabels={'800':'Includes the December 18, 2026 journal update','820':'November 20, 2026'};
  const bands=['easy','medium','hard'];
  const gain=[5,8,12],loss=[5,4,3];
  const fresh=()=>({points:{},history:{},recent:[],day:'',towns:{},rev:0});
  const areaKey=(exam,area)=>exam+'-'+area;
  const level=(s,exam,area)=>(s.points[areaKey(exam,area)]||0)/10;
  function overall(s,exam){
    return Object.entries(exams[exam]).reduce((v,[area,[,weight]])=>v+level(s,exam,area)*weight/400,0);
  }
  function pick(values,random){return values[Math.floor(random()*values.length)];}
  function weighted(entries,random){
    let roll=random()*entries.reduce((v,[,weight])=>v+weight,0);
    for(const [key,weight] of entries){roll-=weight;if(roll<0)return key;}
    return entries.at(-1)[0];
  }
  function select(bank,s,exam,focus,random){
    const areas=exams[exam];
    const area=focus==='mixed'?weighted(Object.entries(areas).map(([k,[,w]])=>[k,w]),random):focus;
    const skill=level(s,exam,area);
    const mix=skill<20?[100,0,0]:skill<40?[65,35,0]:skill<70?[30,50,20]:[20,40,40];
    const difficulty=weighted(bands.map((k,i)=>[k,mix[i]]),random);
    const all=bank.filter(q=>q.exam===exam&&q.area===area&&q.difficulty===difficulty);
    const available=all.filter(q=>!s.recent.includes(q.id));
    // Exhaust a small area pool before repeating its oldest available case.
    if(!available.length)return all.slice().sort((a,b)=>s.recent.indexOf(a.id)-s.recent.indexOf(b.id))[0];
    const pool=available;
    const missed=pool.filter(q=>s.history[q.id]?.missed);
    const unseen=pool.filter(q=>!s.history[q.id]);
    if(missed.length&&random()<.3)return pick(missed,random);
    return pick(unseen.length?unseen:pool,random);
  }
  const calendarNumber=key=>{const [y,m,d]=key.split('-').map(Number);return y*10000+m*100+d;};
  function allowance(s,day,town){
    const same=!!s.day&&calendarNumber(day)<=calendarNumber(s.day);
    return {fee:same?3:0,left:5-(same?s.towns[town]||0:0)};
  }
  function start(bank,s,player,{exam,focus,town,day},random=Math.random){
    if(!Object.hasOwn(exams,exam)||focus!=='mixed'&&!Object.hasOwn(exams[exam],focus)||!Number.isInteger(town)||town<1||town>8)return;
    if(player.examRound&&!player.examRound.result&&bank.some(q=>q.id===player.examRound.id))return player.examRound;
    const {fee,left}=allowance(s,day,town);
    if(left<1||player.gold<fee)return;
    const q=select(bank,s,exam,focus,random);
    if(!q)return;
    const order=q.choices.map((_,i)=>i);
    for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
    if(fee===0){s.day=day;s.towns={};}
    s.towns[town]=(s.towns[town]||0)+1;
    player.gold-=fee;
    s.recent=[...s.recent.filter(id=>id!==q.id),q.id].slice(-72);
    return player.examRound={id:q.id,serial:++s.rev,exam,focus,town,order};
  }
  function answer(bank,s,player,serial,index,random=Math.random){
    const round=player.examRound;
    if(!round||round.serial!==serial||round.result||!round.order.includes(index))return;
    const q=bank.find(x=>x.id===round.id);
    if(!q)return;
    const key=areaKey(q.exam,q.area),prior=s.points[key]||0,d=bands.indexOf(q.difficulty),right=index===q.correct;
    const h=s.history[q.id]||{first:right,tries:0};
    h.tries++;if(!right)h.misses=(h.misses||0)+1;h.missed=!right;s.history[q.id]=h;
    s.points[key]=Math.min(1000,Math.max(0,prior+(right?gain[d]:-loss[d])));
    const gold=right?[4,6,10][d]+Math.floor(random()*[3,5,7][d]):0;
    const bonus=right&&random()<(d===2?(prior>=700?.001:0):.1)?['bandage','material','weapon'][d]:null;
    player.gold+=gold;s.rev++;
    return round.result={index,right,gold,bonus,prior,after:s.points[key]};
  }
  return {exams,outlineLabels,bands,fresh,level,overall,allowance,start,answer};
})();
if(typeof module!=='undefined')module.exports=ExamMastery;
