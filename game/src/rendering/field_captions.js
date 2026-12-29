// World captions use the overlay's own resolution. A text baseline can be
// rounded differently between frames. Reuse the raster at a fractional
// destination, keeping position, fade, and animation out of the cache key.
const FieldCaptions = (() => {
  const byteLimit=3*1024*1024, entryLimit=32;
  function create(make,limit=byteLimit,count=entryLimit) {
    if(!Number.isSafeInteger(count)||count<1)throw new RangeError('Invalid caption count');
    const entries=new Map();
    let bytes=0;
    function release(key) {
      const entry=entries.get(key);
      if(!entry)return;
      entries.delete(key);
      bytes-=entry.bytes;
      entry.canvas.width=entry.canvas.height=0;
    }
    function clear(){
      for(const key of entries.keys())release(key);
    }
    function paint(g,text,x,y,outline,maxWidth) {
      if(maxWidth==null){
        if(outline)g.strokeText(text,x,y);
        g.fillText(text,x,y);
      }else{
        if(outline)g.strokeText(text,x,y,maxWidth);
        g.fillText(text,x,y,maxWidth);
      }
    }
    function draw(g,text,x,y,outline=true,maxWidth) {
      const stroke=outline?g.strokeStyle+'|'+g.lineWidth+'|'+g.lineJoin:'';
      const key=g.font+'|'+g.fillStyle+'|'+stroke+'|'+(maxWidth??'')+'|'+text;
      let entry=entries.get(key);
      if(entry){
        entries.delete(key);
      }else{
        const metrics=g.measureText(text);
        const border=Math.ceil((outline?g.lineWidth:0)+2);
        const extent=Math.max(metrics.width/2,metrics.actualBoundingBoxLeft||0,metrics.actualBoundingBoxRight||0);
        const width=2*(Math.ceil(extent)+border);
        const baseline=Math.ceil(metrics.actualBoundingBoxAscent??metrics.fontBoundingBoxAscent??metrics.width)+border;
        const height=baseline+Math.ceil(metrics.actualBoundingBoxDescent??metrics.fontBoundingBoxDescent??metrics.width)+border;
        const size=width*height*4;
        if(!(width>0&&height>0&&size<=limit))return paint(g,text,x,y,outline,maxWidth);
        while(entries.size>=count||bytes+size>limit)release(entries.keys().next().value);
        const canvas=make(width,height),brush=canvas.getContext('2d');
        if(!brush||brush.isContextLost?.()){
          canvas.width=canvas.height=0;
          return paint(g,text,x,y,outline,maxWidth);
        }
        brush.font=g.font;
        brush.textAlign='center';
        brush.fillStyle=g.fillStyle;
        if(outline){
          brush.strokeStyle=g.strokeStyle;
          brush.lineWidth=g.lineWidth;
          brush.lineJoin=g.lineJoin;
        }
        paint(brush,text,width/2,baseline,outline,maxWidth);
        entry={canvas,baseline,bytes:size};
        canvas.addEventListener('contextlost',()=>{
          if(entries.get(key)===entry)release(key);
        },{once:true});
        bytes+=size;
      }
      entries.set(key,entry);
      g.save();
      g.imageSmoothingEnabled=true;
      g.drawImage(entry.canvas,x-entry.canvas.width/2,y-entry.baseline);
      g.restore();
    }
    return {draw,clear};
  }
  return {create};
})();
if(typeof module!=='undefined')module.exports=FieldCaptions;
