  // Apply the new survey after the original room masks have been compiled. This
  // preserves door bays, upper floors, seeded identities and service addresses.
  function fitPilgrimageLots(m) {
    const index = (x,y) => y*m.w+x;
    const reserved = new Set(), cleared = new Set();
    const claim = (x,y,w,h) => {
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)reserved.add(index(i,j));
    };
    const shifts = new Map();
    for(const b of TallyportPlan.buildings)if(b.seedSize)claim(b.x,b.y,b.w,b.h);
    for(const b of Object.values(PilgrimageTownPlan.workshops))claim(b.x,b.y,b.w,b.h);
    for(const [r,x,y,u,v,w,h] of PilgrimageTownPlan.fittedMoves) {
      claim(u,v,w,h);
      if(r===1)continue; // The measured Tallyport rebuild and architects use the register directly.
      const b=m.blds.find(o=>o.r===r&&o.x===x&&o.y===y&&o.plan&&o.w===w&&o.h===h);
      if(!b)continue; // The architect is added immediately after these moves.
      const dx=u-x,dy=v-y;
      shifts.set(b.plan.id,{b,dx,dy});
    }
    const venues=new Set([...shifts.values()].map(s=>s.b));
    m.pilgrimageLotCells=new Set(reserved);
    // The original forecourts were registered before the harbour was surveyed.
    for(const slot of ['dojo','bank','casino']){
      const yard=m.townForecourts.filter(a=>a.r===1)[['dojo','bank','casino'].indexOf(slot)];
      const b=m.blds.find(o=>o.r===1&&o.slot===slot&&o.measured);
      if(yard&&b)Object.assign(yard,{x:b.x,y:b.y+b.h,w:b.w});
    }
    // Read all original footprints before stamping any destination.
    for(const change of shifts.values()){
      const {b,dx,dy}=change, cells=change.cells=[];
      for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){
        const i=index(x,y);
        if(!Buildings.contains(b.plan,x-b.x,y-b.y))continue;
        const j=index(x+dx,y+dy);
        cells.push({i,j,t:m.t[i],solid:m.solid[i],roof:m.venueRoofs.get(i)===b,
          landmark:m.landmarkCells.get(i)===b});
        cleared.add(i);
      }
      for(const d of b.plan.doors)for(const p of [d,d.inside,d.outside])
        m.doorApproaches.delete(index(b.x+p.x,b.y+p.y));
      if(b.foundation||b.regionalOutline){
        for(let y=b.y-1;y<=b.y+b.h;y++)for(let x=b.x-1;x<=b.x+b.w;x++){
          const i=index(x,y), near=m.landmarkProximity.get(i);
          if(near)m.landmarkProximity.set(i,near.filter(other=>other!==b));
        }
      }
    }
    for(const i of cleared){
      m.venueRoofs.delete(i);
      m.landmarkCells.delete(i);
      m.solid[i]=0;m.t[i]=1;m.surface[i]=0;m.townPublic[i]=0;
    }
    // A streetlight remains a streetlight when its street changes. Keep it
    // outside the new wall, away from the opening and its approach.
    function moveFixture(p,workshop=false){
      const i=index(p.x,p.y);
      for(let d=1;d<=26;d++)for(let dy=-d;dy<=d;dy++){
        const dx=d-Math.abs(dy);
        for(const x of [p.x+dx,p.x-dx]){
          const y=p.y+dy,j=index(x,y);
          if(reserved.has(j)||m.solid[j]||m.occ.has(j)||m.venueRoofs.has(j)||m.doorApproaches.has(j)||
             m.t[j]===4||m.t[j]===6||m.townPublic[j]||m.keep[j]||m.o[j])continue;
          if(p.kind==='lamp')for(const light of m.lights){
            const attached=workshop?light.x===p.x+.5&&light.y===p.y-.6:
              Math.floor(light.x)===p.x&&Math.floor(light.y)===p.y;
            if(attached){light.x+=x-p.x;light.y+=y-p.y;}
          }
          if(!workshop)m.solid[i]=0; // The workshop already owns the new wall or floor here.
          p.x=x;p.y=y;m.solid[j]=Number(!!p.solid);m.keep[j]=1;
          return;
        }
      }
    }
    for(let r=1;r<=8;r++){
      const {x,y,w,h}=PilgrimageCompetitionGrounds.surveyed(r).parcel;
      claim(x,y,w,h);
      for(const points of PilgrimageTownPlan.streets[r])PilgrimageTownPlan.walk(points,(u,v)=>reserved.add(index(u,v)));
    }
    for(const box of PilgrimageTownPlan.boardwalks)claim(...box);
    // Move free-roaming occupants before an architect claims a new lot.
    // Preserve the original reservation guard for fixed encounters and shops.
    for(const e of m.ents){
      if(e.venueId||!e.wander||!m.pilgrimageLotCells.has(index(e.x,e.y)))continue;
      let to;
      for(let d=1;d<=24&&!to;d++)for(let dy=-d;dy<=d&&!to;dy++){
        const dx=d-Math.abs(dy);
        for(const x of [e.x+dx,e.x-dx]){
          const y=e.y+dy,i=index(x,y);
          if(reserved.has(i)||m.occ.has(i)||m.venueRoofs.has(i)||m.doorApproaches.has(i)||
             m.reg[i]!==m.reg[index(e.x,e.y)]||m.t[i]===4||m.o[i]||m.solid[i])continue;
          to=[x,y];break;
        }
      }
      if(!to)continue;
      const dx=to[0]-e.x,dy=to[1]-e.y;
      regionalMoveOccupant(m,e,...to);
      if(e.roam)e.roam=e.roam.map((value,j)=>value+(j%2?dy:dx));
    }
    for(const p of m.props){
      const shift=shifts.get(p.venueId);
      if(shift){p.x+=shift.dx;p.y+=shift.dy;continue;}
      if(p.venueId||!reserved.has(index(p.x,p.y))||!['lamp','pi_cairn'].includes(p.kind))continue;
      const roof=m.venueRoofs.get(index(p.x,p.y));
      if(!roof||roof.regionalDesign?.workshopRefit)moveFixture(p,!!roof);
    }
    for(const {b,dx,dy,cells} of shifts.values()){
      const offset=([x,y])=>[x+dx,y+dy];
      const v=m.venues.get(b.plan.id);
      if(v){
        m.venueStairs.delete(index(v.stair.x,v.stair.y));
        v.street=offset(v.street);v.landing=offset(v.landing);
        v.stair.x+=dx;v.stair.y+=dy;
        m.venueStairs.set(index(v.stair.x,v.stair.y),v);
      }
      for(const light of m.lights)if(light.x>=b.x&&light.x<b.x+b.w&&light.y>=b.y&&light.y<b.y+b.h){
        light.x+=dx;light.y+=dy;
      }
      const yard=m.townForecourts.find(a=>a.x===b.x&&a.y===b.y+b.h&&a.r===b.r);
      if(yard){yard.x+=dx;yard.y+=dy;}
      b.x+=dx;b.y+=dy;b.by=(b.y+b.h)*T-1;
      b.plan={...b.plan,x:b.x,y:b.y};
      if(b.regionalDesign)b.regionalDesign={...b.regionalDesign,x:b.x,y:b.y};
      if(b.furnitureReservations)b.furnitureReservations=new Set([...b.furnitureReservations].map(i=>i+dx+dy*m.w));
      if(b.regionalOutline||b.foundation){
        for(let y=b.y-1;y<=b.y+b.h;y++)for(let x=b.x-1;x<=b.x+b.w;x++){
          const i=index(x,y);
          m.landmarkProximity.set(i,[...(m.landmarkProximity.get(i)||[]),b]);
        }
      }
      for(const {j,t,solid,roof,landmark} of cells){
        m.keep[j]=1;m.reg[j]=m.b[j]=b.r;m.o[j]=0;m.fo[j]=0;
        m.t[j]=t;m.solid[j]=solid;m.surface[j]=0;m.townPublic[j]=0;
        if(roof)m.venueRoofs.set(j,b);
        if(landmark)m.landmarkCells.set(j,b);
      }
      const {outside}=b.plan.doors[0], entrance=[b.x+outside.x,b.y+outside.y];
      b.street={at:entrance,joins:entrance.slice(),paving:b.r===2?6:[3,7].includes(b.r)?2:3};
      if(b.slot==='dojo')m.spots['dojo'+b.r]=entrance;
      if(b.cartographer)m.spots['cartographer'+b.r]=entrance;
      for(const d of b.plan.doors)for(const p of [d,d.inside,d.outside])
        m.doorApproaches.add(index(b.x+p.x,b.y+p.y));
    }
    for(const e of m.ents){
      const shift=shifts.get(e.venueId);
      if(!shift)continue;
      regionalMoveOccupant(m,e,e.x+shift.dx,e.y+shift.dy);
      if(e.regionalDuty)e.regionalDuty.home=[e.x,e.y];
      if(e.roam)e.roam=e.roam.map((v,i)=>v+(i%2?shift.dy:shift.dx));
    }
    for(const e of m.ents){
      const b=m.venueRoofs.get(index(e.x,e.y));
      if(venues.has(b)&&e.venueId!==b.plan.id)venueClearDoor(m,e);
    }
  }

  function savedPlotGuard() {
    const saved=host.pilgrimageHomes?.(),homes=Array.isArray(saved)?saved:[];
    const claims=[],farms=host.farmParcels?.();
    for(const home of homes){
      if(!home||![home.x,home.y,home.w,home.h].every(Number.isSafeInteger))continue;
      claims.push(home);
      for(const stall of Object.values(home.stalls||{}))if(stall)claims.push({x:stall.x,y:stall.y,w:2,h:4});
      const [u,v]=estatePlotOrigin(home);
      for(const key of Object.keys(farms?.[home.id]?.tiles||{})){
        const [dx,dy]=Estates.xy(key);
        claims.push({x:u+dx,y:v+dy,w:1,h:1});
      }
    }
    return (x,y,w=1,h=1)=>claims.some(o=>x<o.x+o.w+1&&o.x<x+w+1&&y<o.y+o.h+2&&o.y<y+h+1);
  }

  function layPilgrimageStreets(m) {
    const at=(x,y)=>x+y*m.w,intersectsHome=savedPlotGuard();
    const protectedCells=new Set();
    for(const b of m.blds)for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)
      if(!b.plan||Buildings.contains(b.plan,x-b.x,y-b.y))protectedCells.add(at(x,y));
    const paving=(r,x,y,wide=false)=>{
      const i=at(x,y);
      if(protectedCells.has(i)||m.t[i]===4||m.regionalDecks.has(i)||m.regionalLanes.has(i)||
         m.t[i]===6||m.measuredStairs.has(i)||intersectsHome(x,y))return;
      if(r===1&&((x>=1026&&x<=1030&&y>=2106&&y<=2107)||(x>=1034&&x<=1040&&y>=2088&&y<=2089)))return;
      if(wide&&(m.keep[i]||m.solid[i]||m.o[i]))return;
      if(m.o[i]&&m.o[i]<=6)m.solid[i]=m.o[i]=m.fo[i]=0;
      if(m.solid[i])return;
      if(m.t[i]<2||m.t[i]===5)m.t[i]=[3,4,7].includes(r)?2:3;
      m.keep[i]=1;m.townPublic[i]=r;m.publicVenueDistrict.add(i);
    };
    // Extend the existing 45 cm walk with stepped abutments. Keep the
    // original channel underneath the planks for fishing and animation.
    for(const [u,v,w,h] of PilgrimageTownPlan.boardwalks){
      for(let y=v;y<v+h;y++)for(let x=u;x<u+w;x++){
        const i=at(x,y);
        if(protectedCells.has(i)||m.regionalLanes.has(i)||m.regionalDecks.has(i)&&m.doorApproaches.has(i))continue;
        if(m.t[i]===4||m.regionalWet.has(i)){
          m.regionalWaterUnder.add(i);m.regionalWet.add(i);
        }
        m.t[i]=6;m.keep[i]=1;m.townPublic[i]=2;
        m.solid[i]=m.o[i]=m.fo[i]=0;
        m.regionalDecks.add(i);m.regionalGradeCells.add(i);
        // The map room and the southern approach meet dry level streets.
        const grade=y<=2688&&x<1621?Math.min(.45,Math.max(0,(x-1617)*.225)):
          y===2716 ? .225 : y===2714&&x<1620 ? .225 : x>=1666&&y<2697?Math.max(0,(y-2694)*.15):.45;
        m.regionalGrade.set(i,Math.min(.45,grade));
      }
    }
    for(let r=1;r<=8;r++){
      for(const [n,points] of PilgrimageTownPlan.streets[r].entries()){
        PilgrimageTownPlan.walk(points,(x,y)=>{
          paving(r,x,y);
          if(n===0&&r!==2){paving(r,x+1,y,true);paving(r,x,y+1,true);}
        });
      }
    }
    for(const b of m.blds)if(b.enter&&b.plan&&b.r&&b.r<=8&&!b.home&&(b.measured||b.townCore||b.regionalDesign||b.cartographer||b.stalls)){
      for(const d of b.plan.doors){
        const east=d.side==='east';
        for(let j=0;j<(d.span||1);j++)for(let step=0;step<3;step++){
          const x=b.x+d.outside.x+(east?step:j),y=b.y+d.outside.y+(east?j:step);
          if(b.r===6&&x===1535&&y===1095)break;
          paving(b.r,x,y);
        }
      }
    }
    // Keep a straight, unobstructed lane on the upper side of the rail.
    for(let x=1530;x<=1537;x++){
      const a=at(x,1094),b=a+m.w;
      m.regionalBarriers.add(a+':'+b);
      m.regionalGradeCells.add(a);m.regionalGradeCells.add(b);
    }
    // A riverside garden replaces the former cartographer. Keep a way
    // clear of the bank edge and connect it to the healer and ramp foot.
    for(let y=2090;y<=2096;y++)for(let x=989;x<=996;x++){
      const i=at(x,y);
      if(m.t[i]===4||m.regionalDecks.has(i)||protectedCells.has(i)||m.solid[i])continue;
      m.keep[i]=1;
      m.t[i]=x===990||y===2094||x===995?2:1;
      m.regionalGround.set(i,m.t[i]===1?'green':'walk');
    }
    m.pilgrimageSurveys=new Map();
    m.pilgrimageSiteCells=new Set();
    // A small rural find may have been seeded here after its atlas lot failed
    // the original terrain checks. Preserve its identity and the full 3×3
    // approach, without consuming another roll or moving an authored site.
    function rehouseFind(e,parcel){
      if(e.kind!=='poi'||e.venueId||!/^p4-[0-7]$/.test(e.pid))return;
      const fixed=WorldAtlas.ruralDestinations.get(e.pid);
      if(!fixed||(fixed[0]===e.x&&fixed[1]===e.y)||WorldAtlas.lakefront.protectedLots[e.pid])return;
      const site=m.sites.find(s=>s.id===e.pid&&s.x===e.x&&s.y===e.y&&s.kind==='poi');
      if(!site)return;
      const clear=(u,v)=>{
        const i=at(u,v);
        return m.reg[i]===4&&m.seen[i]&&(m.t[i]<2||m.t[i]===5)&&!Geography.inlandWater(u,v)&&
          !m.keep[i]&&!m.solid[i]&&!m.o[i]&&!m.occ.has(i)&&!m.townPublic[i]&&!parcel.has(i)&&
          !protectedCells.has(i)&&!m.doorApproaches.has(i)&&!m.measuredStairs.has(i)&&
          !m.bridgeWater.has(i)&&!m.freshwater.has(i)&&!m.regionalWaterUnder.has(i)&&
          !m.regionalDecks.has(i)&&!m.regionalLanes.has(i);
      };
      for(let d=1;d<=40;d++)for(let dy=-d;dy<=d;dy++){
        const dx=d-Math.abs(dy);
        for(const x of [e.x+dx,e.x-dx]){
          const y=e.y+dy;
          if(!clear(x,y)||intersectsHome(x-1,y-1,3,3))continue;
          const patch=[];
          for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++)if(clear(i,j))patch.push(at(i,j));
          if(patch.length===9&&!m.props.some(p=>patch.includes(at(p.x,p.y)))&&
             !m.ents.some(o=>patch.includes(at(o.x,o.y))))return {e,site,x,y,patch};
        }
      }
    }
    for(let region=1;region<=8;region++){
      const pitch=PilgrimageCompetitionGrounds.surveyed(region);
      const {x,y,w,h}=pitch.parcel;
      if(intersectsHome(x,y,w,h))continue; // Keep the existing adaptive site for occupied legacy worlds.
      const cells=[];
      for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)cells.push(at(u,v));
      if(cells.some(i=>protectedCells.has(i)||m.t[i]===4||m.regionalWaterUnder.has(i)||
        m.bridgeWater.has(i)||m.freshwater.has(i)||m.measuredStairs.has(i)||m.regionalLanes.has(i)))continue;
      const parcel=new Set(cells);
      const occupants=m.ents.filter(e=>parcel.has(at(e.x,e.y)));
      const find=region===4?occupants.find(e=>e.kind==='poi'):null;
      const move=find&&rehouseFind(find,parcel);
      const people=occupants.filter(e=>e!==move?.e);
      // Fixed interactive sites have priority over a parcel on an alternate survey.
      if(people.some(e=>e.venueId||(!e.wander&&!['folk','roadsign','npc'].includes(e.kind))))continue;
      const destinations=[];
      for(let v=y-1;v<=y+h;v++)for(let u=x-1;u<=x+w;u++){
        const i=at(u,v);
        if(parcel.has(i)||move?.patch.includes(i)||protectedCells.has(i)||m.doorApproaches.has(i)||m.occ.has(i)||m.solid[i]||
          m.t[i]===4||m.t[i]===6||m.o[i]||i===at(...pitch.approach))continue;
        destinations.push([u,v]);
      }
      if(people.length>destinations.length)continue;
      if(move){
        regionalMoveOccupant(m,move.e,move.x,move.y);
        Object.assign(move.site,{x:move.x,y:move.y});
        for(const i of move.patch)m.keep[i]=1;
      }
      for(const e of people){
        destinations.sort(([a,b],[c,d])=>Math.hypot(c-e.x,d-e.y)-Math.hypot(a-e.x,b-e.y));
        const [u,v]=destinations.pop(),dx=u-e.x,dy=v-e.y;
        regionalMoveOccupant(m,e,u,v);
        if(e.roam)e.roam=e.roam.map((value,j)=>value+(j%2?dy:dx));
      }
      m.props=m.props.filter(p=>!parcel.has(at(p.x,p.y)));
      for(const i of cells){
        m.pilgrimageSiteCells.add(i);
        m.o[i]=m.fo[i]=0;m.solid[i]=Number(pitch.solid(i%m.w,Math.floor(i/m.w)));
        m.t[i]=1;m.surface[i]=0;m.keep[i]=1;m.townPublic[i]=region;
        m.regionalGrade.delete(i);m.regionalDecks.delete(i);m.regionalGround.delete(i);
        m.publicVenueDistrict.add(i);
      }
      // Keep the same rail opening for free walking, chart paths and the drawing.
      const entry=at(...pitch.entrance),aisle=at(...pitch.railView);
      for(const i of cells){
        const u=i%m.w,v=Math.floor(i/m.w);
        if(!pitch.contains(u,v))continue;
        for(const [dx,dy] of chartSteps){
          const j=at(u+dx,v+dy);
          if((i===entry&&j===aisle)||pitch.contains(u+dx,v+dy))continue;
          m.regionalBarriers.add(Math.min(i,j)+':'+Math.max(i,j));
          m.regionalGradeCells.add(i);m.regionalGradeCells.add(j);
        }
      }
      for(const [u,v] of PilgrimageTownPlan.gateVerge[region]||[]){
        const i=at(u,v);
        if(m.t[i]>1||m.keep[i]||m.o[i]<1||m.o[i]>3||m.occ.has(i)||intersectsHome(u,v)||
          protectedCells.has(i)||m.landmarkPropCells?.has(i)||m.rockAudit?.rangeCells?.has(i)||
          m.regionalWaterUnder.has(i)||m.freshwater.has(i)||m.bridgeWater.has(i))continue;
        m.o[i]=m.fo[i]=m.solid[i]=0;
        m.keep[i]=1;
      }
      m.pilgrimageSiteCells.add(at(...pitch.approach));
      m.pilgrimageSurveys.set(region,pitch);
    }
  }

  function pilgrimageTerraceRail(list,x0,y0,x1,y1){
    if(map!==world||x1<1530||x0>1538||y1<1094||y0>1096)return;
    const pr=tallyView.project,stone=architecturePiece(6,'foundation');
    for(let x=1530;x<1538;x++){
      const z=regionalCellGrade(map,x,1094);
      list.push([x+1094.95,null,g=>{
        regionalBox(g,pr,stone,x,1094.86,.13,.14,z,z+.86,'#726a61');
        if(x===1537)regionalBox(g,pr,stone,x+.87,1094.86,.13,.14,z,z+.86,'#726a61');
        for(const h of [.36,.72])regionalBox(g,pr,stone,x,1094.89,1,.09,z+h,z+h+.09,'#8e887c');
      }]);
    }
  }
