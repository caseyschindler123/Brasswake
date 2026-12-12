// Audit the generated, occupied town against the same collision geometry used by movement.
async function measuredTownAudit(frame) {
  return frame.evaluate(() => {
    const {world}=Scene.debug(), errors=[], expected=TallyportPlan.buildings;
    const street=Geography.fromTownSurvey(1,310,931);
    const cardinal=[[1,0],[-1,0],[0,1],[0,-1]];
    let floors=0, doors=0;
    function inspect(shell,grid,staff,origin,entry,landings) {
      floors++;
      const {w,h,measuredCollision:shape,measuredLevel:level,measuredStair:flight}=shell;
      const fail=label=>errors.push(shell.measured.name+' / '+level.name+' / '+label);
      const occupied=new Set(staff.filter(e=>e.solid&&!e.wander).map(e=>(e.y-origin[1])*w+e.x-origin[0]));
      const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h;
      const swept=(x,y,dx,dy)=>LandmarkFootprints.footClear(shape,x,y,x+dx,y+dy,Movement.radius);
      const open=(x,y)=>inside(x,y)&&shell.plan.roof[y*w+x]&&!grid(x,y)&&!occupied.has(y*w+x)
        &&!(flight&&flight.x===x&&y>=flight.y&&y<flight.y+flight.h);
      const queue=[entry],seen=new Set([entry[1]*w+entry[0]]);
      if(!open(...entry))fail('blocked public landing');
      for(let n=0;n<queue.length;n++){
        const [x,y]=queue[n];
        for(const [dx,dy] of cardinal){
          const xx=x+dx,yy=y+dy,i=yy*w+xx;
          if(open(xx,yy)&&!seen.has(i)&&swept(x,y,dx,dy)){seen.add(i);queue.push([xx,yy]);}
        }
      }
      const accessible=(x,y)=>cardinal.some(([dx,dy])=>inside(x+dx,y+dy)&&seen.has((y+dy)*w+x+dx)&&swept(x,y,dx,dy));
      for(const [x,y] of landings)if(!seen.has(y*w+x))fail('unreachable landing '+[x,y]);
      for(const e of staff)if(e.kind!=='dojo'&&!accessible(e.x-origin[0],e.y-origin[1]))fail('staff '+e.name);
      for(const [label,x,y,fw,fh] of level.fit){
        let reached=false;
        for(let yy=y;yy<y+fh;yy++)for(let xx=x;xx<x+fw;xx++){
          if(!grid(xx,yy)&&!occupied.has(yy*w+xx))fail('missing fitting collision '+label);
          reached ||= accessible(xx,yy);
        }
        if(!reached)fail('unreachable '+label);
      }
    }
    const lots=world.blds.filter(b=>b.measured);
    for(const spec of expected){
      const b=lots.find(b=>b.measured.id===spec.id);
      if(!b||b.x!==spec.x||b.y!==spec.y||b.w!==spec.w||b.h!==spec.h){
        errors.push('Parcel mismatch: '+spec.name);continue;
      }
      if(spec.id===14){
        const [x,y]=b.street.at;
        if(!world.publicVenueDistrict.has(y*world.w+x))errors.push('Chandler’s house lies outside Tallyport');
        for(let y=b.y-1;y<=b.y+b.h;y++)for(let x=b.x-1;x<=b.x+b.w;x++){
          if(world.t[y*world.w+x]===4||BoatRoutes.passable(world,x,y))
            errors.push('Chandler’s house lacks dry clearance at '+[x,y]);
        }
      }
      for(const d of b.plan.doors)for(let k=0;k<d.span;k++){
        const dx=d.facing.x,dy=d.facing.y,x=d.x+k*dy,y=d.y+k*dx;
        const from=[b.x+x+dx,b.y+y+dy];
        const onward=[[-dx,-dy],[dy,dx],[-dy,-dx]].some(([sx,sy])=>{
          const xx=x+sx,yy=y+sy,i=(b.y+yy)*world.w+b.x+xx;
          return xx>=0&&yy>=0&&xx<b.w&&yy<b.h&&b.plan.roof[yy*b.w+xx]&&!world.solid[i]&&!world.occ.has(i)
            &&LandmarkFootprints.footClear(b.measuredCollision,x,y,xx,yy,Movement.radius);
        });
        const approach=world.cartography.navigator.route(street,from,[]);
        const passage=LandmarkFootprints.footClear(b.measuredCollision,x+dx,y+dy,x,y,Movement.radius);
        if(!onward||!approach||!passage)errors.push('Blocked door bay: '+spec.name+' '+d.use+' '+k+
          ' (street route '+!!approach+', threshold '+passage+', exit into room '+onward+')');
        doors++;
      }
      const f=b.measuredStair,ends=f?[[f.x,f.y-1],[f.x,f.y+f.h]]:[];
      const [d]=b.plan.doors;
      inspect(b,(x,y)=>world.solid[(b.y+y)*world.w+b.x+x],world.ents.filter(e=>e.venueId===b.plan.id),
        [b.x,b.y],[d.x,d.y],ends.concat(b.plan.doors.map(d=>[d.x,d.y])));
      for(const v of Scene.venues().filter(v=>v.building===b)){
        const x=v.landing[0]-b.x,y=v.landing[1]-b.y;
        if(!Scene.restoreVenue({v:1,id:v.id,r:v.r,f:v.floor,x,y})){errors.push('Floor restoration: '+v.id);continue;}
        const room=v.room;
        inspect(room.blds[0],(x,y)=>room.solid[y*room.w+x],room.ents,[b.x,b.y],[x,y],ends);
        Scene.hop(...street);
      }
    }
    return {errors,floors,doors,lots:lots.length,plannedDoors:expected.flatMap(b=>b.doors).reduce((n,d)=>n+d.span,0)};
  });
}
module.exports={measuredTownAudit};
