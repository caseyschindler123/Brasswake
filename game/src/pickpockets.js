/* A thief only inspects actual cargo after opening a bag. No cached inventory
   references survive an approach or cross the save boundary. */
const Pickpockets = (() => {
  const direct=['tonics','bandages','meat'];
  const stack=key=>direct.includes(key)||/^(hide|[1-8])$/.test(key);
  const gear=item=>item && typeof item.id==='string' && typeof item.name==='string' &&
    ['weapon','armor','shield','ring','charm','head','hands','feet','cloak'].includes(item.slot) &&
    ['common','uncommon','rare','epic','legendary'].includes(item.rarity) &&
    item.stats && Object.values(item.stats).every(Number.isFinite) &&
    !['unique','quest','bless','ins','reserved','charter','advancement','bound','trophy','fieldTool',
      'fishingTool','consignment','starter','starterOwner','story','locked','huntFind'].some(k=>item[k]);
  function available(a,day,clock){
    if(a.layLow>clock||a.casing?.next>clock)return false;
    return a.casing?.day!==day || a.casing.count<2+(a.id+day)%4;
  }
  function canTry(a,day,clock,law,ref){
    return available(a,day,clock) && !(law.people[ref.id]?.safeUntil>law.clock) &&
      !(a.casing?.day===day && a.casing.targets.includes(ref.id));
  }
  function start(a,day,clock,law,ref,random){
    if(!canTry(a,day,clock,law,ref))return false;
    if(a.casing?.day!==day)a.casing={day,count:0,targets:[]};
    a.casing.count++;
    a.casing.targets.push(ref.id);
    a.casing.next=clock+600+random()*480;
    const record=law.people[ref.id] ||= {active:0,lifetime:0,quiet:0,alarm:0,stolen:0,thefts:0,paidUntil:0};
    record.safeUntil=law.clock+(ref.role==='player'?1200+random()*600:300);
    return true;
  }
  function contents(owner,player){
    const options=[];
    const add=(key,n,item)=>{
      if(!Number.isSafeInteger(n)||n<1)return;
      if(item ? gear(item) : key==='gold'||stack(key))
        options.push({key,n,...(item?{item}:{})});
    };
    add('gold',player?owner.gold:owner.purse);
    if(player){
      const worn=new Set(Object.values(owner.eq||{}));
      for(const item of owner.inv||[])if(item&&!worn.has(item.id))add('item',1,item);
      for(const key of direct)add(key,owner[key]);
      for(const [key,n] of Object.entries(owner.mats||{}))if(/^(hide|[1-8])$/.test(key))add(key,n);
    }else for(const good of owner.bag){
      if(good.item)add('item',1,good.item);
      else if(stack(good.key))add(good.key,good.n);
    }
    return options;
  }
  function choose(owner,player,a,level,measure,worth,random){
    const options=[];
    for(const {key,n,item} of contents(owner,player)){
      if(key!=='gold' && a.bag.length>=8)continue;
      const count=key==='gold'?Math.min(n,Math.max(1,Math.round(2+level*.7))):Math.min(n,1+Math.floor(3*random()));
      const value=key==='gold'?count:item?worth(item):count*(key==='tonics'?15:4);
      const mass=measure(key,item);
      if(!Number.isFinite(value)||value<=0||!Number.isFinite(mass)||mass<0)continue;
      const weight=mass*count/1e6;
      const favored=['gold','item','tonics','material'][a.id%4];
      const bias=(favored===key || favored==='material'&&stack(key))?2:1;
      const score=bias*(.25+random())*Math.sqrt(value)/(1+weight);
      options.push({key,itemId:item?.id,count,value,weight,score});
    }
    return options.sort((a,b)=>b.score-a.score)[0];
  }
  function transfer(owner,player,a,pick){
    if(!pick||owner===a||!Number.isSafeInteger(pick.count)||pick.count<1)return false;
    const {key,itemId,count}=pick;
    const row=contents(owner,player).find(g=>g.key===key&&g.item?.id===itemId&&g.n>=count);
    if(!row)return false;
    if(key==='gold'){
      if(!Number.isSafeInteger(a.purse+count)||a.purse+count>1e8)return false;
      owner[player?'gold':'purse']-=count;
      a.purse+=count;
    }else{
      if(a.bag.length>=8||count>12)return false;
      if(player){
        if(row.item)owner.inv.splice(owner.inv.indexOf(row.item),1);
        else (direct.includes(key)?owner:owner.mats)[key]-=count;
      }else{
        const index=owner.bag.findIndex(g=>row.item?g.item===row.item:g.key===key&&g.n>=count);
        if(index<0)return false;
        if(row.item || owner.bag[index].n===count)owner.bag.splice(index,1);
        else owner.bag[index].n-=count;
      }
      if(row.item){
        delete row.item.marketOrigin;
        if(player&&!row.item.stolen&&owner.uid)row.item.stolenFrom=owner.uid;
        row.item.stolen=true;
      }
      a.bag.push(row.item?{item:row.item}:{key,n:count});
    }
    return true;
  }
  function odds(look,victim,risk,goods){
    const skill=look.skill, advantage=(look.level-victim.level)/240;
    const chance=n=>Math.min(.95,Math.max(.05,n));
    const attention=(risk.behind?-.08:.04)+Math.min(.42,risk.witnesses*.09)+(risk.watch?.7:0);
    return {open:chance(.54+skill/350+advantage-attention*.45),
      lift:chance(.50+skill/340+advantage-Math.min(.65,(goods?.weight||0)*.105+(goods?.count||0)*.005)),
      notice:chance(.33+attention-skill/500-advantage)};
  }
  return {available,canTry,start,contents,choose,transfer,odds};
})();
if(typeof module!=='undefined')module.exports=Pickpockets;
