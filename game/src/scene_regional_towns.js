  function regionalTownSetup(m) {
    applyRegionalForms(m);
    const index=(x,y)=>y*m.w+x;
    const parcels=new Set();
    for(const b of m.blds)for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){
      if(!b.plan||Buildings.contains(b.plan,x-b.x,y-b.y))parcels.add(index(x,y));
    }
    const reserved=new Set(m.props.map(o=>index(o.x,o.y)));
    for(let r=1;r<RegionalTownPlans.architects.length;r++){
      const [x,y,w,h,side,offset,walk]=RegionalTownPlans.architects[r];
      const actor=m.ents.find(e=>e.kind==='architect'&&e.r===r);
      if(!actor)throw Error('Missing architect in region '+r);
      const b={x,y,w,h,r,slot:'architect',townCore:true,by:(y+h)*T-1};
      for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
        const i=index(xx,yy);
        if(parcels.has(i)||m.solid[i]||m.townPublic[i]||m.t[i]===4||m.occ.has(i)||reserved.has(i))
          throw Error('Blocked architect parcel '+r+' at '+xx+','+yy);
        parcels.add(i);
      }
      const id='architect-'+r;
      const spec=RegionalWalks[r].buildings[id];
      worldBuilding(m,b,{id,name:actor.name+' · Architect',serviceId:'service:'+r+':architect',diagram:regionalDiagram(spec),doors:[{side,offset}]});
      regionalDetail(b,spec);
      b.furniture=spec.counter.map(([i,j])=>({p:'f'+r+'_counter',x:i+.5,y:j+.85}));
      for(const [i,j] of spec.counter)m.solid[index(x+i,y+j)]=1;
      m.blds.push(b);
      const prior=index(actor.x,actor.y);
      if(m.occ.get(prior)===actor)m.occ.delete(prior);
      b.architectFrom=[actor.x,actor.y];
      addEnt(m,{kind:'roadsign',x:actor.x,y:actor.y,r,solid:0,name:'Architect directions',ok:'road_sign',
        destinations:['service:'+r+':architect']});
      actor.x=actor.fx=x+1;actor.y=actor.fy=y+1;actor.venueId=id;
      m.occ.set(index(actor.x,actor.y),actor);
      const d=b.plan.doors[0];
      for(const p of [d,d.inside,d.outside])m.doorApproaches.add(index(x+p.x,y+p.y));
      for(let j=0;j<b.plan.roof.length;j++)if(b.plan.roof[j])
        m.venueRoofs.set(index(x+j%w,y+Math.floor(j/w)),b);
      m.keep[index(actor.x,actor.y)]=1;
      // Extend the existing public approach using the local walking surface.
      for(const [xx,yy] of walk){
        const i=index(xx,yy);
        if(m.solid[i]||m.t[i]===4)throw Error('Blocked architect approach '+r);
        if(m.t[i]<2||m.t[i]===5)m.t[i]=r===2?6:r===3||r===7?2:3;
        m.townPublic[i]=r;m.keep[i]=1;
      }
    }

    m.regionalGround=new Map();
    for(let r=2;r<RegionalTownPlans.regions.length;r++){
      const open=(x,y)=>{
        const i=index(x,y),t=m.t[i];
        return m.reg[i]===r&&t<8&&t!==4&&!m.solid[i]&&!parcels.has(i);
      };
      const doors=m.blds.filter(b=>b.r===r&&b.enter).flatMap(b=>b.plan.doors.map(d=>({x:b.x+d.outside.x,y:b.y+d.outside.y})));
      const cells=RegionalTownPlans.layout(r,open,doors);
      for(const {x,y,tier,tile} of cells.values()){
        const i=index(x,y),old=m.t[i],quiet=tier==='yard'||tier==='green';
        if(old===6&&(r!==2||!Geography.land(x,y)))continue;
        if(quiet&&(reserved.has(i)||m.occ.has(i)||m.doorApproaches.has(i)))continue;
        if(quiet&&tier==='yard'&&r!==8&&m.townPublic[i]!==r)continue;
        if(quiet&&old<2&&tier==='yard')continue;
        if(!quiet){
          m.keep[i]=1;
          m.townPublic[i]=r;
        }
        m.t[i]=tile;
        if(old===6||m.surface[i]===3)m.surface[i]=0;
        if(r===8&&tile===3&&(tier==='main'||tier==='court'))m.surface[i]=3;
        m.regionalGround.set(i,tier);
      }
    }
    applyRegionalGround(m);
    regionalWindowDuty(m);
  }

  function regionalWorldMini(m) {
    const image=mk(m.w,m.h),g=image.getContext('2d'),frame=g.createImageData(m.w,m.h),pixels=frame.data;
    for(let i=0;i<m.t.length;i++){
      const b=m.pal[m.b[i]],k=m.t[i],c=hex([b.g,b.G,b.d,b.p,b.w,b.s,'#6b5238',b.df,'#3a3a40',b.mt][k]);
      const gain=k===9?(hash(i%m.w,Math.floor(i/m.w),5)<.5?.72:b.cap?1.5:.95):k<2?(m.fo[i]?.62:.85):1;
      for(let j=0;j<3;j++)pixels[i*4+j]=Math.min(255,c[j]*gain);
      pixels[i*4+3]=255;
    }
    g.putImageData(frame,0,0);g.fillStyle='#5a3a2a';
    for(const b of m.blds){
      if(!b.plan){g.fillRect(b.x,b.y,b.w,b.h);continue;}
      for(const [i,roof] of b.plan.roof.entries())if(roof)g.fillRect(b.x+i%b.w,b.y+Math.floor(i/b.w),1,1);
    }
    return image;
  }
