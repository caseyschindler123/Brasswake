/* The chart uses the available channel. The live crossing controls who can use it. */
const MarketDrawbridge = (() => {
  const openingTime = 1.65;
  const closeDelay = .75;
  const travelAngle = Math.PI / 2;

  function create(west,east,north,south,height) {
    return {west,east,north,south,height,angle:0,demand:false,requested:false,linger:0,cells:new Set()};
  }

  function covers(bridge,x,y,radius=0) {
    if(!bridge)return false;
    return x+.5+radius>bridge.west&&x+.5-radius<bridge.east&&
      y+.5+radius>bridge.north&&y+.5-radius<bridge.south;
  }

  function walkClear(bridge,x,y,nx,ny,radius) {
    if(!bridge||!bridge.demand&&bridge.angle===0)return true;
    if(!covers(bridge,nx,ny,radius))return true;
    return bridge.angle===0&&covers(bridge,x,y,radius);
  }

  function restore(bridge,hullInSpan) {
    bridge.angle=hullInSpan?travelAngle:0;
    bridge.demand=hullInSpan;
    bridge.requested=false;
    bridge.linger=hullInSpan?closeDelay:0;
  }

  function step(bridge,dt,walkerInSpan,hullInSpan) {
    const demand=bridge.requested||hullInSpan;
    bridge.requested=false;
    bridge.demand=demand;
    if(demand) {
      bridge.linger=closeDelay;
      if(!walkerInSpan)bridge.angle=Math.min(travelAngle,bridge.angle+dt*travelAngle/openingTime);
    }else if(bridge.linger>0) {
      bridge.linger=Math.max(0,bridge.linger-dt);
    }else {
      bridge.angle=Math.max(0,bridge.angle-dt*travelAngle/openingTime);
    }
  }

  const open=bridge=>bridge.angle===travelAngle;
  return {create,covers,walkClear,restore,step,open};
})();
if(typeof module!=='undefined')module.exports=MarketDrawbridge;
