/* Piers and quay walls do not turn a working harbour into a shallow beach. */
const WaterDepth = (() => {
  const coastDirections = [[-1,0],[1,0],[0,-1],[0,1]];
  const fadeWidth = 4;
  const surfaceWater=(map,i)=>map.t[i]===4||!!map.regionalWaterUnder?.has(i);

  function coast(map, visit) {
    const { w, h, t } = map;
    const water=i=>surfaceWater(map,i);
    const natural = i => (t[i] < 2 || t[i] === 5 || t[i] === 9) && !water(i) && !map.surface?.[i];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!natural(i) || !((x && water(i-1)) || (x+1<w && water(i+1))
        || (y && water(i-w)) || (y+1<h && water(i+w)))) continue;
      const edges = coastDirections.filter(([dx,dy]) => x+dx>=0 && x+dx<w && y+dy>=0 && y+dy<h && water((y+dy)*w+x+dx));
      if (edges.length) visit(x,y,edges);
    }
  }

  function shallows(map) {
    const { w, h } = map, near = new Uint8Array(w * h);
    coast(map,(x,y)=>{
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && surfaceWater(map,yy * w + xx)) near[yy * w + xx] = 1;
      }
    });
    return near;
  }

  function shoreField(map) {
    const {w,h}=map, field=new Uint8Array(w*h);
    coast(map,(x,y,edges)=>{
      for(const [dx,dy] of edges){
        const edgeX=x+.5+dx*.5,edgeY=y+.5+dy*.5;
        for(let yy=Math.max(0,y-fadeWidth);yy<=Math.min(h-1,y+fadeWidth);yy++)
          for(let xx=Math.max(0,x-fadeWidth);xx<=Math.min(w-1,x+fadeWidth);xx++){
            const offsetX=Math.abs(xx+.5-edgeX),offsetY=Math.abs(yy+.5-edgeY);
            const distance=Math.hypot(dx?offsetX:Math.max(0,offsetX-.5),dy?offsetY:Math.max(0,offsetY-.5));
            // Land-side samples help the filter reach full opacity at the waterline.
            const coverage=xx===x&&yy===y?1:Math.max(0,1-distance/fadeWidth);
            const opacity=Math.round(255*coverage*coverage*(3-2*coverage));
            const i=yy*w+xx;
            field[i]=Math.max(field[i],opacity);
          }
      }
    });
    return field;
  }

  function sample(field,w,h,x,y){
    const x0=Math.floor(x-.5),y0=Math.floor(y-.5),u=x-.5-x0,v=y-.5-y0;
    const at=(xx,yy)=>field[Math.max(0,Math.min(h-1,yy))*w+Math.max(0,Math.min(w-1,xx))];
    const north=at(x0,y0)*(1-u)+at(x0+1,y0)*u;
    const south=at(x0,y0+1)*(1-u)+at(x0+1,y0+1)*u;
    return north*(1-v)+south*v;
  }
  function deckShadow(map,x,y){
    const {w,h,regionalWaterUnder:covered}=map,ix=Math.floor(x),iy=Math.floor(y);
    if(!covered?.size||ix<0||iy<0||ix>=w||iy>=h||!surfaceWater(map,ix+iy*w))return 0;
    const a=Math.floor(x-.5),b=Math.floor(y-.5),u=x-.5-a,v=y-.5-b;
    const at=(x,y)=>x>=0&&y>=0&&x<w&&y<h?Number(covered.has(x+y*w)):0;
    const north=at(a,b)*(1-u)+at(a+1,b)*u,south=at(a,b+1)*(1-u)+at(a+1,b+1)*u;
    return Math.round(48*(north*(1-v)+south*v));
  }
  // The logical fishing tile stays in casting reach. Look only through connected
  // water for a painted spot with a full tile of water around its centre.
  function fishingPool(map, x, y) {
    const wet = (a,b) => a>=0 && b>=0 && a<map.w && b<map.h && map.t[b*map.w+a]===4;
    const queue=[[x,y]], visited=new Set([y*map.w+x]);
    if(!wet(x,y))return null;
    for(let i=0;i<queue.length;i++){
      const [cx,cy]=queue[i];
      let clear=true;
      for(let sy=cy-1;sy<=cy+1;sy++)for(let sx=cx-1;sx<=cx+1;sx++)
        if(!wet(sx,sy))clear=false;
      if(clear)return {x:cx+.5,y:cy+.5};
      for(const [dx,dy] of coastDirections){
        const nx=cx+dx,ny=cy+dy,key=ny*map.w+nx;
        if(Math.hypot(nx-x,ny-y)>4 || !wet(nx,ny) || visited.has(key))continue;
        visited.add(key);
        queue.push([nx,ny]);
      }
    }
    return null;
  }

  return { shallows, shoreField, sample, fishingPool, surfaceWater, deckShadow };
})();
if (typeof module !== 'undefined') module.exports = WaterDepth;
