// Static overworld detail uses the same (x-y, (x+y)/2) projection as the
// camera. Rasterize it once at the local origin. Moving the camera then
// changes only the integer destination, never the sampling of the texture.
const ProjectedTerrain = (() => {
  const unavailable=error=>['InvalidStateError','OperationError','QuotaExceededError'].includes(error.name);
  function source(size,make){
    let raw;
    try{
      raw=make(size,size);
      const pen=raw.getContext('2d',{willReadFrequently:true});
      if(pen&&!pen.isContextLost?.())return {raw,pen};
    }catch(error){
      if(!unavailable(error))throw error;
    }
    if(raw)raw.width=raw.height=0;
    return null;
  }

  function diamond(raw,make){
    const width=raw.width;
    let tile;
    try {
      tile=make(width*2,raw.height);
      const pen=tile.getContext('2d');
      if(!pen||pen.isContextLost?.()){
        tile.width=tile.height=0;
        return raw;
      }
      pen.setTransform(1,.5,-1,.5,width,0);
      pen.imageSmoothingEnabled=false;
      pen.drawImage(raw,0,0);
      if(pen.isContextLost?.()){
        tile.width=tile.height=0;
        return raw;
      }
    } catch(error) {
      // A constrained device can still use the original rotated draw.
      if(tile)tile.width=tile.height=0;
      if(!unavailable(error))throw error;
      return raw;
    }
    tile.tx=raw.tx;
    tile.gv=raw.gv;
    tile.retryAt=raw.retryAt;
    tile.projected=true;
    return tile;
  }

  function project(raw,make,chunks,key,pen){
    const tile=pen?.isContextLost?.()?null:diamond(raw,make);
    const lost=!tile||pen?.isContextLost?.();
    if(tile!==raw||lost)raw.width=raw.height=0;
    if(lost){
      if(tile)tile.width=tile.height=0;
      return null;
    }
    // Watch the raw fallback too. Both surfaces can outlive a context.
    tile.addEventListener('contextlost',()=>{
      // A late event from an evicted tile must not delete its replacement.
      if(chunks.get(key)===tile)chunks.delete(key);
      tile.width=tile.height=0;
    },{once:true});
    return tile;
  }

  function draw(pen,tile,view,x,y,scale) {
    const [u,v]=view.project(x,y);
    // Padding belongs to the right and lower edges. Neighboring origins
    // still advance by the unpadded tile count in both map directions.
    pen.save();
    pen.setTransform(1,0,0,1,0,0);
    pen.drawImage(tile,Math.round(u*scale)-tile.width/2,Math.round(v*scale));
    pen.restore();
  }
  return {source,project,draw};
})();
if(typeof module!=='undefined')module.exports=ProjectedTerrain;
