'use strict';
// Each external effect has a durable preceding intent. Never infer failure
// from a lost response or resubmit a workflow from a polling loop.
const assert=require('node:assert/strict');
const studio=require('./studio.cjs');

function validateArtifacts(records,now=Date.now()){
  const names=['tested-game',...require('./browser.cjs').profiles.map(n=>'result-'+n)];
  for(const name of names){
    const found=records.filter(r=>r.name===name);
    assert(found.length===1&&!found[0].expired&&found[0].size_in_bytes>0&&Date.parse(found[0].expires_at)>now,
      'Missing or expired artifact: '+name);
  }
}
function validatePR(p,head,base){
  assert(p.state==='OPEN'&&!p.isDraft&&!p.isCrossRepository&&p.baseRefName==='main','Open local PR to main required');
  assert.equal(p.headRefOid,head,'PR head changed');
  assert.equal(p.baseRefOid,base,'PR base changed');
  assert(p.mergeable==='MERGEABLE'&&p.mergeStateStatus==='CLEAN','Resolve pending checks or conflicts');
  assert(['APPROVED','',null].includes(p.reviewDecision),'Required approval or changes pending');
}
function worker({q,git,main,live,pr,deliveries,push,dispatch,unheld,canPublish},who,batch){
  function checkAccess(){
    assert(canPublish()===true,'The active GitHub CLI session needs repository write and Actions access. Check the release runbook.');
  }
  function check(s,phases){
    unheld();
    return studio.active(s,who,batch,phases);
  }
  const ancestor=(a,b)=>git('merge-base','--is-ancestor',a,b);
  const idle=(source)=>{
    const all=deliveries(source);
    assert(!all.some(r=>r.status!=='completed'),'Another delivery is running');
    assert(!all.some(r=>r.headSha===source),'Delivery already exists. Verify it in place.');
  };
  function confirm(b){
    validatePR(pr(b.pr),b.head,b.base);
    assert.equal(main(),b.base,'Main advanced');
    assert.equal(git('rev-parse','HEAD'),b.source,'Source moved');
    assert(!git('status','--porcelain'),'Uncommitted files');
  }
  function same(b,source,info){
    assert.equal(b.source,source);
    assert.equal(info.source,source);
    assert.equal(info.baseline,b.live);
    assert(/^[1-9]\d*$/.test(info.run)&&/^[a-f0-9]{64}$/.test(info.archive));
  }
  return {
    submit(source,base,baseline,number){
      assert(/^[1-9]\d*$/.test(number));
      const head=pr(number).headRefOid;
      const refs={source,live:baseline,base,head,pr:number};
      confirm(refs);
      assert.equal(git('rev-parse',head+'^{tree}'),git('rev-parse',source+'^{tree}'),'PR must contain the reviewed tree');
      q.edit(s=>{
        check(s,['integrating']);
        studio.pin(s,who,batch,{...refs,contains:tip=>{
          // A queued branch can start from an already-integrated base.
          return git('rev-list','--ancestry-path',tip+'..'+source).length>0||tip===source;
        }},ancestor);
      });
      check(q.read(),['checking']);
      push(source,'candidate/'+source);
      q.edit(s=>{check(s,['checking']).phase='submitted';});
    },
    async publish(source,info){
      const b=check(q.read(),['submitted']);
      same(b,source,info);
      confirm(b);
      checkAccess();
      idle(source);
      assert.equal((await live()).commit,b.live,'Live advanced');
      q.edit(s=>{
        const c=check(s,['submitted']);
        same(c,source,info);
        Object.assign(c,{phase:'promoting',review:info.run,archive:info.archive});
      });
      // A normal push cannot overwrite a newer main. Never force it.
      check(q.read(),['promoting']);
      if(b.base!==source)push(source,'main');
      return this.dispatch(source,info);
    },
    async dispatch(source,info){
      const b=check(q.read(),['promoting']);
      same(b,source,info);
      assert(b.review===info.run&&b.archive===info.archive,'Changed decision');
      assert.equal(main(),source,'Reconcile the main update');
      const p=pr(b.pr);
      assert(p.state==='MERGED'&&p.headRefOid===b.head,'Confirm exact PR merge');
      checkAccess();
      idle(source);
      assert.equal((await live()).commit,b.live,'Live advanced');
      q.edit(s=>{check(s,['promoting']).phase='dispatching';});
      check(q.read(),['dispatching']);
      dispatch(info);
      q.edit(s=>{check(s,['dispatching']).phase='verifying';});
    },
    async reconcile(reason){
      // Operator recovery only. Reconcile after fencing the old writer.
      assert(reason&&reason.trim().length>=12,'Record the diagnosed interruption');
      const b=check(q.read(),['checking','promoting','dispatching']);
      const mainNow=main(),liveNow=(await live()).commit;
      const found=deliveries(b.source).filter(r=>r.headSha===b.source);
      let phase;
      if(b.phase==='checking'){
        assert(mainNow===b.base&&liveNow===b.live);
        const ref=git('ls-remote','origin','refs/heads/candidate/'+b.source);
        assert(!ref||ref.split(/\s/)[0]===b.source);
        phase=ref?'submitted':'integrating';
      }else if(found.length){
        assert(mainNow===b.source&&found.length===1);
        phase='verifying';
      }else{
        assert.equal(liveNow,b.live);
        assert.equal(b.phase,'promoting','Ambiguous dispatch. Inspect GitHub and adopt the existing run.');
        assert([b.source,b.base].includes(mainNow));
        phase=mainNow===b.source?'promoting':'submitted';
      }
      q.edit(s=>Object.assign(check(s,[b.phase]),{phase,recovery:reason}));
      return phase;
    }
  };
}
module.exports={worker,validatePR,validateArtifacts};
