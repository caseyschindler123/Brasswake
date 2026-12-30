// Static overworld detail uses the same (x-y, (x+y)/2) projection as the
// camera. Rasterize it once at the local origin. Moving the camera then
// changes only the integer destination, never the sampling of the texture.
const ProjectedTerrain = (() => {
  const unavailable=error=>['InvalidStateError','OperationError','QuotaExceededError'].includes(error.name);
  // A map may lend one source square to its next paint. A square used as
  // the actual fallback stays with its chunk and never enters this pool.
  const scratch=new WeakMap(),owners=new WeakMap();
  function source(size,make,chunks){
    let raw;
    try{
      const prior=scratch.get(chunks);
      if(prior){
        scratch.delete(chunks);
        raw=prior.raw;
        const {pen}=prior;
        if(raw.width===size&&raw.height===size&&!pen.isContextLost?.()){
          // paintChunk restores the save made before its clip. The padding
          // blit changes only smoothing afterwards.
          pen.imageSmoothingEnabled=true;
          pen.beginPath();
          pen.clearRect(0,0,size,size);
          raw.retryAt=undefined;
          return prior;
        }
        raw.width=raw.height=0;
      }
      raw=make(size,size);
      const pen=raw.getContext('2d',{willReadFrequently:true});
      if(pen&&!pen.isContextLost?.())return {raw,pen};
    }catch(error){
      if(!unavailable(error))throw error;
    }
    if(raw)raw.width=raw.height=0;
    return null;
  }

  function retiringTile(chunks,key,reuse,raw){
    if(!reuse||chunks.size<reuse.limit||chunks.has(key))return;
    // Only take the exact tile due to be trimmed. If the oldest tile is
    // visible, let normal drawing promote it before trimming.
    const [id,tile]=chunks.entries().next().value;
    if(!tile.projected||tile.width!==raw.width*2||tile.height!==raw.height||reuse.visible(id))return;
    chunks.delete(id);
    return tile;
  }

  function diamond(raw,make,recycled){
    const width=raw.width;
    let tile;
    try {
      tile=recycled||make(width*2,raw.height);
      const pen=tile.getContext('2d');
      if(!pen||pen.isContextLost?.()){
        tile.width=tile.height=0;
        return raw;
      }
      if(recycled){
        pen.setTransform(1,0,0,1,0,0);
        pen.clearRect(0,0,tile.width,tile.height);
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

  function project(raw,make,chunks,key,pen,reuse){
    const tile=pen?.isContextLost?.()?null:diamond(raw,make,retiringTile(chunks,key,reuse,raw));
    const lost=!tile||pen?.isContextLost?.();
    // A paint scheduled for retry may have thrown inside a nested clip.
    // Preserve the fallback tile, but discard its uncertain drawing state.
    if(reuse&&!lost&&tile!==raw&&!raw.retryAt)scratch.set(chunks,{raw,pen});
    else if(tile!==raw||lost)raw.width=raw.height=0;
    if(lost){
      if(tile)tile.width=tile.height=0;
      return null;
    }
    // One listener follows each canvas to its current key. A late event
    // cannot delete a replacement at an old key.
    let owner=owners.get(tile);
    if(owner)owner.key=key;
    else{
      owner={key};
      owners.set(tile,owner);
      tile.addEventListener('contextlost',()=>{
        if(chunks.get(owner.key)===tile)chunks.delete(owner.key);
        tile.width=tile.height=0;
      },{once:true});
    }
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
  function release(chunks){
    const saved=scratch.get(chunks);
    if(!saved)return;
    scratch.delete(chunks);
    saved.raw.width=saved.raw.height=0;
  }
  return {source,project,draw,release};
})();
if(typeof module!=='undefined')module.exports=ProjectedTerrain;
