const ExamMasteryView = (() => {
  function create(host){
    const {bank,esc}=host, rules=ExamMastery;
    const byId=new Map(bank.map(q=>[q.id,q]));
    const button=(action,label,attrs='',kind='quiet')=>`<button class="btn ${kind}" data-a="${action}" ${attrs}>${esc(label)}</button>`;
    const source=q=>`<a href="${esc(q.source)}" target="_blank" rel="noopener noreferrer">Read the Microsoft Learn reference ↗</a>`;
    const title=exam=>'MB-'+exam+' Mastery';
    const town=()=>host.town();
    let active=null;
    function account(){return host.account().examMastery ||= rules.fresh();}
    function menu(exam){
      if(!town()||!rules.exams[exam])return;
      const s=account(),round=host.player().examRound;
      const {left,fee}=rules.allowance(s,host.day(),town());
      const offer=(focus,label,detail)=>`<li><div><b>${esc(label)}</b><small>${esc(detail)}</small></div>${button('examstart','Play',`aria-label="Play ${esc(label)}" data-exam="${exam}" data-focus="${focus}" data-rev="${s.rev}" ${left>0&&host.player().gold>=fee?'':'disabled'}`)}</li>`;
      if(round&&!round.result&&byId.has(round.id))return draw(round);
      const domains=Object.entries(rules.exams[exam]).map(([id,[label]])=>offer(id,label,'Mastery '+rules.level(s,exam,id).toFixed(1))).join('');
      host.sheet(`<h2>${title(exam)}</h2><p>Choose an exam area. Each round deals one question.</p><p class="cap2">${left} of 5 rounds left in this town today · ${fee?fee+' gold per round':'Your first round today is free · Later rounds cost 3 gold'} · Purse ${host.player().gold} gold</p><ul class="exam-areas">${offer('mixed','Mixed exam','All areas · Mastery '+rules.overall(s,exam).toFixed(1))}${domains}</ul>`);
    }
    function draw(round){
      const q=byId.get(round.id);if(!q)return;
      const result=round.result;
      const heading=`<p class="eyebrow">${title(q.exam)} · ${esc(q.difficulty)}</p><h2>${esc(rules.exams[q.exam][q.area][0])}</h2><p class="exam-case">${esc(q.prompt)}</p>`;
      if(!result){
        host.sheet(heading+'<div class="exam-choices">'+round.order.map((n,i)=>button('examanswer',String.fromCharCode(65+i)+'. '+q.choices[n],`data-serial="${round.serial}" data-choice="${n}"`)).join('')+'</div>');
        return;
      }
      host.sheet(heading+`<h3>${host.resultMark?host.resultMark(result.right):result.right?'Correct':'Review this answer'}</h3>${result.right?'':'<p>Your choice · '+esc(q.choices[result.index])+'</p>'}<p><b>${esc(q.choices[q.correct])}</b></p><p>${esc(q.why)}</p><p>${source(q)}</p><p class="cap2">Area mastery ${(result.prior/10).toFixed(1)} → ${(result.after/10).toFixed(1)}${result.right?' · +'+result.gold+' gold':''}${result.prize?' · '+esc(result.prize):''}</p>${button('exammenu','Choose next area',`data-exam="${q.exam}"`)}`);
    }
    async function transact(operation){
      if(active)return;
      const owner=host.player();active=owner;
      try{
        const run=()=>{if(owner!==host.player()||!town())return;if(host.stale())return host.toast('Progress changed in another tab. Reopen the game before playing.');operation(owner);};
        if(globalThis.navigator?.locks)await navigator.locks.request('brasswake-exam-round',run);
        else run();
      }finally{active=null;}
    }
    function checkpoint(owner){
      return {study:JSON.parse(JSON.stringify(account())),round:owner.examRound&&JSON.parse(JSON.stringify(owner.examRound)),
        gold:owner.gold,bandages:owner.bandages,mats:{...owner.mats},eq:{...owner.eq},inv:owner.inv.slice()};
    }
    function persist(owner,prior){
      // One fallback copy fits older v9 readers without multiplying a full bank history by fifteen slots.
      for(const world of host.account().worlds)for(const slot of world.slots)if(slot)delete slot.examMasterySnapshot;
      owner.examMasterySnapshot=account();
      if(!host.save()){
        host.account().examMastery=prior.study;owner.examMasterySnapshot=prior.study;owner.examRound=prior.round;
        Object.assign(owner,{gold:prior.gold,bandages:prior.bandages,mats:prior.mats,eq:prior.eq,inv:prior.inv});
        host.sync();host.toast('Could not save this round. Reopen the game or free device storage and try again.');return false;
      }
      host.hud();return true;
    }
    function start(data){return transact(owner=>{
      const s=account();
      if(+data.rev!==s.rev)return menu(data.exam);
      const prior=checkpoint(owner);
      const round=rules.start(bank,s,owner,{exam:data.exam,focus:data.focus,town:town(),day:host.day()});
      if(!round)return menu(data.exam);
      if(persist(owner,prior))draw(round);
    });}
    function answer(data){return transact(owner=>{
      const s=account(),round=owner.examRound;
      if(!round||round.result||round.serial!==+data.serial)return;
      const prior=checkpoint(owner);
      const result=rules.answer(bank,s,owner,+data.serial,+data.choice);
      if(!result)return;
      if(result.bonus)result.prize=host.prize(result.bonus,round.town);
      if(persist(owner,prior))draw(round);
    });}
    function ledger(exam='800',page=0){
      if(!rules.exams[exam])return;
      const s=account(),seen=bank.filter(q=>q.exam===exam&&s.history[q.id]);
      const missed=seen.filter(q=>s.history[q.id].misses>0);
      const tabs=Object.keys(rules.exams).map(id=>button('examreview',title(id),`data-exam="${id}" aria-pressed="${exam===id}"`,exam===id?'solid':'quiet')).join(' ');
      const rows=Object.entries(rules.exams[exam]).map(([id,[name]])=>{
        const first=seen.filter(q=>q.area===id),right=first.filter(q=>s.history[q.id].first).length;
        return `<li><div><b>${esc(name)}</b><small>Mastery ${rules.level(s,exam,id).toFixed(1)} · First answers correct ${right}/${first.length}</small></div></li>`;
      }).join('');
      page=Math.max(0,Math.min(Math.floor((missed.length-1)/8),page||0));
      const entries=missed.slice(page*8,page*8+8).map(q=>`<details class="lesson"><summary>${esc(q.prompt)}</summary><div class="lb"><b>${esc(q.choices[q.correct])}</b><p>${esc(q.why)}</p>${source(q)}</div></details>`).join('');
      const nav=(p,label)=>button('examreview',label,`data-exam="${exam}" data-page="${p}"`);
      return `<section class="sec"><h2>Exam practice</h2><div class="row">${tabs}</div><p class="cap2">Microsoft Learn exam outline · ${rules.outlineLabels[exam]}</p><ul class="exam-areas">${rows}</ul><h3>Missed questions · ${missed.length}</h3>${entries||'<p>Your missed questions will appear here after you play at a card room.</p>'}<div class="row">${page?nav(page-1,'Previous'):''}${(page+1)*8<missed.length?nav(page+1,'Next'):''}</div></section>`;
    }
    return {menu,start,answer,ledger};
  }
  return {create};
})();
