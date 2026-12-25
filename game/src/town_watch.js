/* Stable watch posts. Terrain fitting stays in Scene. */
const TownWatch = (() => {
  const first=['Mara','Aldric','Iona','Tamsin','Cadan','Brea','Dain','Sera'];
  const last=['Ashford','Steele','Trent','Hale','Ward','Clay','Beck','Wren'];
  const posts=['gate','gate relief','road watch','bank','market','harbour','patrol','patrol relief'];
  const dimension=8;
  function record(region,index){
    if(!Number.isInteger(region)||region<1||region>dimension||
      !Number.isInteger(index)||index<0||index>=posts.length)return null;
    const given=first[(region+index-1)%dimension];
    const family=last[(index+2*(region-1))%dimension];
    return {id:'watch:'+region+':'+index,name:given+' '+family,level:70,circle:8,post:posts[index],region,index};
  }
  function nearest(anchor,open,radius=22,rotation=0){
    const [ax,ay]=anchor;
    for(let d=0;d<=radius;d++)for(let k=0;k<=d;k++){
      const dx=k,dy=d-k, orientations=[[dx,dy],[-dy,dx],[-dx,-dy],[dy,-dx]];
      for(let i=0;i<4;i++){
        const [u,v]=orientations[(i+rotation)%4];
        if(open(ax+u,ay+v))return [ax+u,ay+v];
      }
    }
    return null;
  }
  return {record,posts,nearest};
})();
if(typeof module!=='undefined')module.exports=TownWatch;
