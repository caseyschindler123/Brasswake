/* Save data and small deterministic operations shared by near and distant fights.
   Coordinates, health and technique costs stay on the world roster. */
const TravelerEncounters = (() => {
  const available = a => !!(a?.hp>0 && a.at && !a.lodged && !a.voyage && !a.rb &&
    !a.landing && !a.pursuit && a.scene!==1);
  const member = (a,now) => ({id:a.id,life:a.life,next:now,seenAt:now,last:a.at.slice()});
  const valid = n => Number.isSafeInteger(n) && n>0 && n<Number.MAX_SAFE_INTEGER;
  function restore(roster,value) {
    const {clock,people}=roster,rows=[],occupied=new Set(),ids=new Set();
    const serial=valid(value?.encounterSerial)?value.encounterSerial:0;
    // Each fight needs two distinct lives. No references to a saved render object,
    // movement reservation or spell in flight can survive a restore.
    if(Array.isArray(value?.encounters))for(const row of value.encounters.slice(0,people.length/2)){
      if(!valid(row?.id)||row.id>serial||ids.has(row.id)||!Number.isInteger(row.rng)||
        row.rng<0||row.rng>0xffffffff||!Array.isArray(row.members)||
        row.members.length<2||row.members.length>4||
        !Number.isFinite(row.start)||row.start<0||row.start>clock||row.start<clock-180)continue;
      const members=[];
      for(const saved of row.members){
        const a=Number.isInteger(saved?.id)&&people[saved.id];
        if(!available(a)||a.quarry||occupied.has(a.id)||members.some(m=>m.id===a.id)||
          a.life!==saved.life||a.seed!==row.seed||a.scene!==row.scene||
          !Number.isFinite(saved.next)||!Number.isFinite(saved.seenAt))break;
        const m=member(a,clock);
        m.next=Math.max(clock,Math.min(clock+10,saved.next));
        m.seenAt=Math.max(row.start,Math.min(clock,saved.seenAt));
        if(saved.flee===true)m.flee=true;
        if(Array.isArray(saved.last)&&saved.last.length===2&&saved.last.every(n=>Number.isInteger(n)&&n>=0&&n<4096))
          m.last=saved.last.slice();
        members.push(m);
      }
      if(members.length!==row.members.length)continue;
      ids.add(row.id);
      for(const m of members)occupied.add(m.id);
      rows.push({id:row.id,scene:row.scene,seed:row.seed,rng:row.rng,start:row.start,members,
        incident:valid(row.incident)?row.incident:0,demand:row.demand===true});
    }
    if(serial)roster.encounterSerial=serial;
    if(rows.length)roster.encounters=rows;
    return roster;
  }
  // Distant walking is staggered. Compare the portions of two segments which
  // occurred at the same time, never the intersection of unrelated journeys.
  function crossed(a,b,radius) {
    const from=Math.max(a.start,b.start),to=Math.min(a.end,b.end);
    if(to<=from||a.end-a.start>5||b.end-b.start>5)return false;
    const vx=a.vx-b.vx,vy=a.vy-b.vy;
    const x=a.x-b.x+(from-a.end)*a.vx-(from-b.end)*b.vx;
    const y=a.y-b.y+(from-a.end)*a.vy-(from-b.end)*b.vy;
    const t=Math.max(0,Math.min(to-from,-(x*vx+y*vy)/(vx*vx+vy*vy||1)));
    return (x+vx*t)**2+(y+vy*t)**2<=radius*radius;
  }
  function random(row) {
    row.rng=(Math.imul(1664525,row.rng)+1013904223)>>>0;
    return row.rng/4294967296;
  }
  return {restore,available,member,crossed,random};
})();
if(typeof module!=='undefined')module.exports=TravelerEncounters;
