// Static overworld detail uses the same (x-y, (x+y)/2) projection as the
// camera. Rasterize it once at the local origin. Moving the camera then
// changes only the integer destination, never the sampling of the texture.
const ProjectedTerrain = (() => {
  function project(raw, make, chunks, key) {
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
      if(error.name!=='InvalidStateError'&&error.name!=='OperationError'&&error.name!=='QuotaExceededError')throw error;
      return raw;
    }
    tile.tx=raw.tx;
    tile.gv=raw.gv;
    tile.retryAt=raw.retryAt;
    tile.projected=true;
    tile.addEventListener('contextlost',()=>{
      // A late event from an evicted tile must not delete its replacement.
      if(chunks.get(key)===tile)chunks.delete(key);
      tile.width=tile.height=0;
    },{once:true});
    raw.width=raw.height=0;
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
  return {project,draw};
})();
if(typeof module!=='undefined')module.exports=ProjectedTerrain;
