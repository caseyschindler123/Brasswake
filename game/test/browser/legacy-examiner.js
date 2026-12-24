// The retired field examiners have no spawn in new worlds. Exercise the
// historical combat, portrait and sponsorship handlers in a disposable
// visual-test world only. Current board access is checked in world-buildings.
async function legacyExaminer(frame,region=1) {
  await frame.evaluate(r=>{
    if(!window.__bw || !new URL(location.href).searchParams.has('visual_test'))throw Error('Fixture requires visual test');
    const {world:m}=Scene.debug();
    if(m.ents.some(e=>e.kind==='boss' && e.r===r))throw Error('Unexpected world examiner');
    const [cx,cy]=m.spots['boss'+r];
    for(let d=3;d<42;d++)for(let dy=-d;dy<=d;dy++)for(let dx=-d;dx<=d;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==d)continue;
      const x=cx+dx,y=cy+dy;
      let clear=true;
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
        const k=(y+j)*m.w+x+i;
        if(m.reg[k]!==r||m.solid[k]||m.t[k]===4||m.occ.has(k)||m.doorApproaches.has(k))clear=false;
      }
      if(!clear||m.ents.some(e=>Math.hypot(e.x-x,e.y-y)<3))continue;
      const e={kind:'boss',r,x,y,fx:x,fy:y,dir:'f',solid:1,big:1,id:'legacy-boss-'+r,
        name:__bw.HOST.bossName(r),sub:'Examiner'};
      m.ents.push(e);
      m.occ.set(y*m.w+x,e);
      return;
    }
    throw Error('No open historical encounter site in '+r);
  },region);
}
module.exports={legacyExaminer};
