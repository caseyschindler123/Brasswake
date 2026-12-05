/* Measured additions to regional parcel outlines. Rectangles use local cells. */
const RegionalBuildingForms=(()=>{
  const casino=[
    null,null,[[0,0,3,2],[12,0,2,2]],[[10,0,4,2]],[[0,0,3,2],[11,0,3,2]],
    [[0,0,4,2]],[[10,0,4,2]],[[0,0,3,2],[12,0,2,2]],
    [[0,6,4,3],[25,6,3,2],[10,0,7,1]]
  ];
  const stables=[
    null,null,[[0,5,3,3]],[[0,6,3,2],[10,6,2,2]],[[0,5,4,3]],
    [[0,6,3,2]],[[0,5,3,3],[10,6,2,2]],[[0,6,4,2]],[[0,5,3,3],[10,6,2,2]],
  ];
  const landmarks={
    'building-8-313-143':{form:'Council wings and rear court',cuts:[[10,0,12,5],[0,12,4,5],[18,14,6,3]],
      upper:[[0,0,2,12],[30,0,2,12],[0,14,12,3],[23,14,3,3]]},
    'building-8-373-145':{form:'Temple nave and transept',cuts:[[0,0,5,5],[16,0,5,5],[0,11,5,5],[16,11,5,5]]},
    'casino-8':{form:'Gaming wings and recessed rear terrace',cuts:casino[8],upper:[[0,14,6,1],[10,14,8,1],[26,0,2,1]]},
  };
  const localRooms={
    "building-2-629-1028":{"form":"Corner reception and side passage","cuts":[[5,0,2,1],[0,4,1,1]]},
    "building-2-605-1015":{"form":"Side yard beside a working wing","cuts":[[0,0,3,3]]},
    "building-2-614-1029":{"form":"Corner reception and side passage","cuts":[[4,0,2,1],[0,3,1,1]]},
    "building-2-642-1025":{"form":"Recessed entrance porch","cuts":[[2,4,3,1]]},
    "building-2-607-1026":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-2-637-1028":{"form":"Recessed entrance porch","cuts":[[1,3,3,1]]},
    "building-2-650-1028":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-2-662-1028":{"form":"Recessed entrance porch","cuts":[[1,3,3,1]]},
    "building-3-561-749":{"form":"Side yard beside a working wing","cuts":[[0,0,3,1]]},
    "building-3-539-767":{"form":"Side yard beside a working wing","cuts":[[0,0,3,3]]},
    "building-3-584-765":{"form":"Corner reception and side passage","cuts":[[4,0,2,1],[0,3,1,1]]},
    "building-3-542-778":{"form":"Corner reception and side passage","cuts":[[4,0,2,1],[0,4,1,1]]},
    "building-3-547-778":{"form":"Corner reception and side passage","cuts":[[3,0,2,1],[0,3,1,1]]},
    "building-3-552-782":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-3-560-787":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-3-571-788":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-4-343-692":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[6,3,1,2]]},
    "building-4-337-711":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[6,5,1,2]]},
    "building-4-363-717":{"form":"Corner reception and side passage","cuts":[[4,0,2,1],[0,3,1,1]]},
    "building-4-373-694":{"form":"Recessed entrance porch","cuts":[[2,4,3,1]]},
    "building-4-334-718":{"form":"Corner reception and side passage","cuts":[[3,0,2,1],[0,3,1,1]]},
    "building-4-331-712":{"form":"Recessed entrance porch","cuts":[[1,3,3,1]]},
    "building-4-344-683":{"form":"Corner reception and side passage","cuts":[[3,0,2,1],[0,3,1,1]]},
    "building-4-366-682":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-5-103-511":{"form":"Corner reception and side passage","cuts":[[5,0,2,1],[0,4,1,1]]},
    "building-5-113-519":{"form":"Side yard beside a working wing","cuts":[[0,0,3,3]]},
    "building-5-118-511":{"form":"Corner reception and side passage","cuts":[[4,0,2,1],[0,3,1,1]]},
    "building-5-123-522":{"form":"Recessed entrance porch","cuts":[[2,4,3,1]]},
    "building-5-82-538":{"form":"Recessed entrance porch","cuts":[[1,3,3,1]]},
    "building-5-102-537":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-5-117-537":{"form":"Corner reception and side passage","cuts":[[3,0,2,1],[0,3,1,1]]},
    "building-5-95-537":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-6-610-427":{"form":"Recessed entrance porch","cuts":[[2,4,3,1]]},
    "building-6-591-442":{"form":"Recessed entrance porch","cuts":[[2,6,3,1]]},
    "building-6-613-440":{"form":"Recessed entrance porch","cuts":[[2,4,3,1]]},
    "building-6-591-412":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-6-583-413":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-6-623-413":{"form":"Recessed entrance porch","cuts":[[1,3,3,1]]},
    "building-6-630-413":{"form":"Off-centre front room and side entry walk","cuts":[[0,2,1,2],[4,0,1,2]]},
    "building-7-628-165":{"form":"Recessed entrance porch","cuts":[[2,4,3,1]]},
    "building-7-649-145":{"form":"Side yard beside a working wing","cuts":[[0,0,3,3]]},
    "building-7-616-149":{"form":"Corner reception and side passage","cuts":[[4,0,2,1],[0,3,1,1]]},
    "building-7-642-159":{"form":"Recessed entrance porch","cuts":[[2,4,3,1]]},
    "building-7-629-172":{"form":"Corner reception and side passage","cuts":[[3,0,2,1],[0,3,1,1]]},
    "building-7-637-172":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-7-648-169":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-7-656-169":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-8-317-192":{"form":"Corner reception and side passage","cuts":[[5,0,2,1],[0,4,1,1]]},
    "building-8-303-213":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[6,5,1,2]]},
    "building-8-354-193":{"form":"Corner reception and side passage","cuts":[[4,0,2,1],[0,3,1,1]]},
    "building-8-350-216":{"form":"Corner reception and side passage","cuts":[[4,0,2,1],[0,4,1,1]]},
    "building-8-314-179":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-8-336-178":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-8-342-179":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-8-350-225":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[4,2,1,2]]},
    "building-8-275-158":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[9,7,1,2]]},
    "building-8-394-184":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[8,6,1,2]]},
    "building-8-363-204":{"form":"Party wall with an attached side room","cuts":[[0,0,3,2]],"attach":{"width":6,"top":1,"span":3}},
    "building-8-379-204":{"form":"Recessed entrance porch","cuts":[[3,8,3,1]]},
    "building-8-379-229":{"form":"Recessed entrance porch","cuts":[[4,7,3,1]]},
    "building-8-394-248":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[8,7,1,2]]},
    "building-8-357-156":{"form":"Side yard beside a working wing","cuts":[[0,0,3,3]]},
    "building-8-309-167":{"form":"Party wall with an attached side room","cuts":[],"attach":{"width":5,"top":3,"span":3}},
    "building-8-321-167":{"form":"Two wings around a sheltered entry","cuts":[[2,6,3,1],[5,0,2,1]]},
    "building-8-345-167":{"form":"Party wall with an attached side room","cuts":[],"attach":{"width":5,"top":1,"span":3}},
    "building-8-357-167":{"form":"Side yard beside a working wing","cuts":[[0,0,3,3]]},
    "building-8-369-167":{"form":"Party wall with an attached side room","cuts":[],"attach":{"width":5,"top":1,"span":3}},
    "building-8-381-167":{"form":"Corner reception and side passage","cuts":[[5,0,2,3],[0,6,1,1]]},
    "building-8-393-167":{"form":"Recessed entrance porch","cuts":[[2,6,3,1]]},
    "building-8-381-178":{"form":"Corner reception and side passage","cuts":[[5,0,2,3],[0,6,1,1]]},
    "building-8-381-189":{"form":"Corner reception and side passage","cuts":[[5,0,2,3],[0,6,1,1]]},
    "building-8-261-255":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[6,5,1,2]]},
    "building-8-273-255":{"form":"Side yard beside a working wing","cuts":[[0,0,3,3]]},
    "building-8-285-255":{"form":"Off-centre front room and side entry walk","cuts":[[0,5,1,2],[6,0,1,2]]},
    "building-8-297-255":{"form":"Corner reception and side passage","cuts":[[5,0,2,3],[0,6,1,1]]},
    "building-8-309-255":{"form":"Party wall with an attached side room","cuts":[],"attach":{"width":5,"top":1,"span":3}},
    "building-8-321-255":{"form":"Two wings around a sheltered entry","cuts":[[2,6,3,1],[5,0,2,1]]},
    "building-8-303-143":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[5,3,1,2]]},
    "building-8-347-143":{"form":"Recessed entrance porch","cuts":[[1,5,3,1]]},
    "building-8-396-143":{"form":"Recessed entrance porch","cuts":[[2,4,3,1]]},
    "building-8-350-151":{"form":"Side yard beside a working wing","cuts":[[0,0,1,2]]},
    "building-8-303-152":{"form":"Rear service bay and forecourt","cuts":[[0,0,2,1],[5,3,1,2]]},
    "building-8-396-152":{"form":"Recessed entrance porch","cuts":[[1,5,3,1]]},
    "building-2-655-994":{"form":"Side yard beside a working wing","cuts":[[0,0,3,3]]},
    "building-3-566-739":{"form":"Off-centre front room and side entry walk","cuts":[[0,5,1,2],[7,0,1,2]]},
    "building-4-346-674":{"form":"Off-centre front room and side entry walk","cuts":[[0,5,1,2],[7,0,1,2]]},
    "building-5-101-500":{"form":"Workshop wing with an enclosed light court","cuts":[],"court":[4,3]},
    "building-6-611-449":{"form":"Corner reception and side passage","cuts":[[6,0,2,3],[0,6,1,1]]},
    "building-7-627-131":{"form":"Workshop wing with an enclosed light court","cuts":[],"court":[4,3]}
  };
  function spec(id,r,slot,x,y,w,h,tiles){
    if(r===1||!tiles)return null;
    if(landmarks[id])return landmarks[id];
    if(localRooms[id])return localRooms[id];
    if(slot==='casino')return {form:r%2?'Gaming hall with a shorter wing':'Two gaming wings',cuts:casino[r]};
    if(slot==='stable')return {form:'Stable and recessed equipment court',cuts:stables[r]};
    if(r===8&&w*h>=64&&(slot==='shop'||slot==='house')&&tiles.every(t=>t!==0&&t!==4)){
      const width=Math.max(2,Math.floor(w/3)),depth=Math.max(2,Math.floor(h/3));
      return {form:slot==='shop'?'Shop and workshop wing':'Townhouse and side wing',
        cuts:[[(x+y)%2?0:w-width,0,width,depth]]};
    }
    return null;
  }
  function diagram(w,h,tiles,cuts,upper=false){
    const within=(x,y)=>x>=0&&x<w&&y>=0&&y<h;
    return Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>{
      const tile=tiles[y*w+x];
      if(!tile||cuts.some(([a,b,ww,hh])=>x>=a&&x<a+ww&&y>=b&&y<b+hh))return ' ';
      if(tile===4)return 'o';
      const partition=!upper&&tile===1&&[[0,-1],[-1,0],[0,1],[1,0]].every(([dx,dy])=>
        within(x+dx,y+dy)&&tiles[(y+dy)*w+x+dx]>0)&&x>0&&x<w-1&&y>0&&y<h-1;
      return partition?'#':'.';
    }).join(''));
  }
  function ground(w,h,tiles,form){
    const rows=diagram(w,h,tiles,form.cuts);
    const extension=form.attach;
    if(extension){
      for(let y=0;y<h;y++){
        const bay=y>=extension.top&&y<extension.top+extension.span;
        rows[y]=bay?rows[y].slice(0,w-1)+'.'.repeat(extension.width+1):rows[y]+' '.repeat(extension.width);
      }
    }
    if(form.court){
      const [x,y]=form.court;
      rows[y]=rows[y].slice(0,x)+'o'+rows[y].slice(x+1);
    }
    return rows;
  }
  function wallTexture(a,b,low,high,pitch=1.9,course=2.4){
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
    const start=(a[0]*dx+a[1]*dy)/length;
    return {repeat:[length/pitch,(high-low)/course],offset:[start/pitch,-high/course]};
  }
  return {spec,diagram,ground,wallTexture};
})();
if(typeof module!=='undefined')module.exports=RegionalBuildingForms;
