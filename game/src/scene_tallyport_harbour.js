  function clearHarbourSlips(m){
    const decks=TallyportPlan.roads.filter(road=>road[5]==='deck');
    const left=Math.min(...decks.map(road=>road[1])),top=Math.min(...decks.map(road=>road[2]));
    const right=Math.max(...decks.map(road=>road[1]+road[3])),bottom=Math.max(...decks.map(road=>road[2]+road[4]));
    m.props=m.props.filter(p=>!(p.x>=left-1&&p.x<=right&&p.y>=top-1&&p.y<=bottom&&['pi_reeds','pi_lilies','pi_wetrock'].includes(p.kind)));
  }
  // Map three corners of a painted material to three corners of a physical face.
  function harbourFace(g,art,[a,b,c],[p,q,r]){
    const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;
    const qx=q[0]-p[0],qy=q[1]-p[1],rx=r[0]-p[0],ry=r[1]-p[1];
    const xx=(qx*vy-rx*uy)/det,xy=(qy*vy-ry*uy)/det,yx=(rx*ux-qx*vx)/det,yy=(ry*ux-qy*vx)/det;
    g.save();
    g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineTo(q[0]+r[0]-p[0],q[1]+r[1]-p[1]);g.lineTo(...r);g.closePath();g.clip();
    g.transform(xx,xy,yx,yy,p[0]-xx*a[0]-yx*a[1],p[1]-xy*a[0]-yy*a[1]);
    g.drawImage(art,0,0);g.restore();
  }
  function harbourCargo(list,o){
    if(o.kind!=='dock_2'&&o.kind!=='dock_6')return false;
    const art=worldPiece(o.kind);
    if(!art)return true;
    const p=tallyView.project;
    if(o.kind==='dock_2'){
      // The original stack contains a clean braced front, narrow side and lid.
      const s=.56,h=s*TallyportPlan.tileMetres,baseX=o.x+.5,baseY=o.y+.5-s/2;
      list.push([o.x+o.y+1.5,null,g=>{
        for(const [x,y,z] of [[baseX-s,baseY,0],[baseX,baseY,0],[baseX-s/2,baseY,h]]){
          harbourFace(g,art,[[40,22],[75,15],[40,52]],[p(x,y+s,z+h),p(x+s,y+s,z+h),p(x,y+s,z)]);
          harbourFace(g,art,[[27,8],[39,22],[27,38]],[p(x+s,y,z+h),p(x+s,y+s,z+h),p(x+s,y,z)]);
          harbourFace(g,art,[[27,6],[59,1],[40,21]],[p(x,y,z+h),p(x+s,y,z+h),p(x,y+s,z+h)]);
        }
      }]);
      return true;
    }
    const x=o.x-.22,y=o.y+.16,w=1.44,d=.68,h=.20;
    list.push([x+y+w+d,null,g=>{
      const wood=worldPiece('pier_edge');
      if(wood){
        const uv=[[5,0],[82,0],[5,20]];
        harbourFace(g,wood,uv,[p(x,y+d,h),p(x+w,y+d,h),p(x,y+d,0)]);
        harbourFace(g,wood,uv,[p(x+w,y,h),p(x+w,y+d,h),p(x+w,y,0)]);
      }
      // Only the deck boards go onto the horizontal plane. Upright mooring
      // hardware is sampled independently from the original end of the gangway.
      harbourFace(g,art,[[25,16],[74,47],[12,23]],[p(x,y,h),p(x+w,y,h),p(x,y+d,h)]);
      for(const [u,v] of [[.10,.22],[.90,.78]]){
        const at=p(x+u*w,y+v*d,h),top=p(x+u*w,y+v*d,h+.36),height=at[1]-top[1];
        g.drawImage(art,9,1,13,15,at[0]-height*.43,top[1],height*.86,height);
      }
    }]);
    return true;
  }

  // Deck textures occupy the walking plane. Rim planks and piles descend
  // vertically to the water on the two faces visible from this camera.
  function tallyPierEdges(list){
    const edge=worldPiece('pier_edge');
    if(!edge)return;
    const [x0,y0,x1,y1]=tallyView.bounds, project=tallyView.project;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const i=y*world.w+x;
      if(world.surface[i]!==2||world.townPublic[i]!==1||world.reg[i]!==1)continue;
      for(const east of [false,true]){
        if(world.t[i+(east?1:world.w)]!==4)continue;
        const a=east?[x+1,y+1]:[x,y+1],b=east?[x+1,y]:[x+1,y+1];
        const p=project(...a),q=project(...b),low=project(...a,-.8);
        const count=5,segment=(east?y:x)%count;
        const u=Math.floor(segment*edge.width/count),end=Math.floor((segment+1)*edge.width/count);
        list.push([x+y+1.5-.02,null,g=>{
          g.save();
          g.transform(q[0]-p[0],q[1]-p[1],0,low[1]-p[1],p[0],p[1]);
          g.drawImage(edge,u,0,end-u,edge.height,0,0,1,1);
          g.restore();
        }]);
      }
    }
  }
