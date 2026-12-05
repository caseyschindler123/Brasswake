// Persistent coordinates remain on the surface grid. Only the Haverly
// Card Room moved. Saved upper-floor coordinates are local and never move.
function migrateRegionalPosition(slot) {
  if(!slot||slot.regionalLayout>=1)return;
  const casino=RegionalWalks[3].buildings['casino-3'];
  const translate=(point,venueId)=>{
    if(!Array.isArray(point)||point.length!==2||!point.every(Number.isInteger))return point;
    const [x,y]=point,dy=y-casino.y,dx=x-casino.beforeX;
    const tied=venueId==='casino-3';
    if(tied&&dy===casino.h&&casino.doors.some(d=>d.side==='south'&&d.offset===dx))
      return [x+casino.x-casino.beforeX,y];
    if(dx<0||dy<0||dx>=casino.w||dy>=casino.h)return point;
    // The west two columns overlapped the Wool Market. Keep ambiguous
    // points there unless a venue record identifies them as card-room returns.
    if(!tied&&x<579)return point;
    const tile=Number(casino.legacy[dy*casino.w+dx]);
    if(tile<2)return point;
    return [x+casino.x-casino.beforeX,y];
  };
  if(slot.pos)slot.pos=translate(slot.pos,slot.interior?.id);
  if(slot.interior?.back)slot.interior.back=translate(slot.interior.back,slot.interior.id);
  if(slot.dungeon?.back)slot.dungeon.back=translate(slot.dungeon.back);
  if(slot.deathPending?.at)slot.deathPending.at=translate(slot.deathPending.at);
  if(slot.remains&&typeof slot.remains==='object')
    [slot.remains.x,slot.remains.y]=translate([slot.remains.x,slot.remains.y]);
  slot.regionalLayout=1;
}
if(typeof module!=='undefined')module.exports=migrateRegionalPosition;
