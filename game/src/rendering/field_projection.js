// One raster grid for the map, one fractional CSS anchor for interactive
// overlays. Positions are presentation only. Never round actor or save data.
const FieldProjection = (() => {
  const density=3;
  function pixel(value,offset=0) {
    // The subtraction of large world coordinates can leave a half-pixel
    // tie infinitesimally above or below the midpoint during a camera pan.
    return Math.round((value+offset)*density+1e-7)/density-offset;
  }

  // A free camera can pass the map edge. Small maps center in the available
  // space. Every consumer, including inverse taps, sees this same origin.
  function origin(focus,center,extent,span,inset,minimum=0,free=false) {
    const desired=focus-center;
    if(free)return pixel(desired);
    if(extent<span)return pixel(extent/2-center);
    return pixel(Math.max(minimum-inset,Math.min(extent-span-inset,desired)));
  }

  // On a dense display a single backing pixel can span several physical
  // pixels. Round the final world origin once, then take the remainder off
  // the whole surface. One extra backing pixel on the far edges covers it.
  const dense=(zoom,dpr)=>dpr>=2&&zoom*dpr>density;
  function span(length,zoom,dpr){
    return Math.ceil(length/zoom+(dense(zoom,dpr)?1/density:0));
  }
  function screen(tx,ty,zoom,dpr){
    if(!dense(zoom,dpr))return null;
    const scale=zoom*dpr;
    const u=Math.round(tx*scale),v=Math.round(ty*scale);
    const x=Math.ceil(u*density/scale-1e-7)/density;
    const y=Math.ceil(v*density/scale-1e-7)/density;
    const dx=Math.min(0,u/dpr-x*zoom),dy=Math.min(0,v/dpr-y*zoom);
    return {x,y,dx,dy,logicalX:dx/zoom,logicalY:dy/zoom,overlayX:dx*dpr,overlayY:dy*dpr};
  }

  function present(canvas,screen,zoom){
    const style=canvas.style;
    if(!screen){
      if(style.transform){
        style.transform='';
        style.transformOrigin='';
        style.width=canvas.width/density*zoom+'px';
        style.height=canvas.height/density*zoom+'px';
      }
      return;
    }
    if(!style.transform){
      style.width=canvas.width+'px';
      style.height=canvas.height+'px';
      style.transformOrigin='0 0';
    }
    style.transform='translate3d('+screen.dx+'px,'+screen.dy+'px,0) scale('+(zoom/density)+')';
  }

  // Place the actual control, including its hit area. Rounding CSS pixels
  // independently can turn several device steps into a single visible jump.
  function place(node,x,y,anchor='bottom',screen) {
    if(screen){x+=screen.dx;y+=screen.dy;}
    const percent=anchor==='bottom'?-100:anchor==='center'?-50:0;
    node.style.transform='translate('+x+'px,'+y+'px) translate(-50%,'+percent+'%)';
  }
  return {density,pixel,origin,span,screen,present,place};
})();
if(typeof module!=='undefined')module.exports=FieldProjection;
