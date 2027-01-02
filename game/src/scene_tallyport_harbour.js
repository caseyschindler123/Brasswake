  const ALDERMOOT_VESSELS={
    'Merchant cargo cog':{kind:'ship_cog',length:19,beam:5,gangway:[831.25,719.5]},
    'Capital flagship at mooring':{kind:'ship_three'},
    'Second cargo cog':{kind:'ship_cog',length:17,beam:5},
    'Cinderwick ferry':{kind:'ship_ferry',length:13,beam:4,gangway:[829.25,736.5]},
    'Fishing lugger':{kind:'pi_rowboat',hull:'fishing-lugger'},
    'Fishing skiff':{kind:'pi_rowboat',hull:'coastal-skiff'},
    'Sailing tender':{kind:'pi_sailboat'},
    'Offshore working boat':{kind:'pi_rowboat',hull:'offshore-boat'},
  };
  function aldermootFleet(m){
    if(typeof WorldAtlas==='undefined'||!WorldAtlas.capitalFleet)return;
    const survey=WorldAtlas.capitalFleet.slice();
    if(!survey.some(([name])=>name==='Cinderwick ferry'))survey.push(['Cinderwick ferry',817,738]);
    const berths=new Set(survey.map(([,x,y])=>y*m.w+x));
    m.props=m.props.filter(o=>o.r!==8||!berths.has(o.y*m.w+o.x));
    for(const [name,x,y] of survey){
      const vessel=ALDERMOOT_VESSELS[name];
      if(!vessel)throw Error('Unknown Aldermoot vessel '+name);
      const {kind,hull,gangway}=vessel, base=HARBOUR_VESSELS[kind];
      const dimensions=kind==='ship_three'?marigoldHullDimensions():
        hull?PersonalBoats.classOf(hull):vessel;
      const length=dimensions.length||base.length,beam=dimensions.beam||base.beam;
      const scale=base.length?length/base.length:1;
      const spec={...base,length,beam};
      if(base.masts){
        spec.deck*=scale;
        spec.masts=base.masts.map(([f,col,head,foot,height])=>[f,col,head,foot,height*scale]);
      }
      const site={x:x+.5-length/2,y:y+.5,spec,hull,measured:true,
        gangway:gangway?{x:gangway[0],y:gangway[1],stern:true}:null};
      const cells=harbourHullCells(m,site);
      site.water=[...cells].every(i=>m.t[i]===4&&!m.regionalWaterUnder?.has(i));
      m.props.push({name,kind,x,y,r:8,solid:0,berth:site,aldermootVessel:true});
    }
  }
  function fitLakeMoorings(m){
    m.lakeBoats=[];
    for(const [anchor,y,kind] of lakefront.moorings){
      const spec=HARBOUR_VESSELS[kind];
      for(const x of [anchor,anchor+1,anchor-1]){
        const site={x:x+.5-spec.length/2,y:y+.2,spec,water:true};
        if([...harbourHullCells(m,site)].every(i=>m.t[i]===4&&!m.regionalWaterUnder.has(i))){
          m.lakeBoats.push({x,y,kind,site});
          break;
        }
      }
    }
  }
  function lakeMooringLayers(list,x0,y0,x1,y1){
    if(!world.lakeBoats||x1<1086||x0>1157||y1<1589||y0>1620)return;
    // Scenic hulls yield to real craft. They never reserve a navigable
    // cell, take a purchase berth or enter the playable fleet.
    const fleet=mooringFleet(),fitting=worldPiece('dock_6');
    for(const [,start,y,end] of lakefront.piers){
      if(fitting)for(const u of [end+.5,start+.5+(end-start)*.55]){
        const v=y+.12,[cx,base]=tallyView.project(u,v,0),[,top]=tallyView.project(u,v,.46),height=base-top;
        list.push([u+v,null,g=>g.drawImage(fitting,9,1,13,15,cx-height*.43,top,height*.86,height)]);
      }
    }
    for(const {site,kind,x,y} of world.lakeBoats){
      if(fleet.some(b=>Math.hypot(x-b.x,y-b.y)<(PersonalBoats.classOf(b.hull)?.length||4)+2))continue;
      tallyPlacedBoat(list,site,kind);
    }
  }
  function harbourHullCells(m,site){
    const cells=new Set();
    const {x,y,spec}=site;
    for(let u=.125;u<spec.length;u+=.25){
      const col=Math.floor(x+u),half=harbourHalfBeam(spec,u);
      for(let row=Math.floor(y-half);row<=Math.floor(y+half);row++)cells.add(row*m.w+col);
    }
    return cells;
  }
  function harbourSternRamp(site){
    const {x,y,spec,gangway}=site,w=HARBOUR_GANGWAY_WIDTH;
    const stern=x+spec.length-.04, height=spec.deck+.5;
    return [-1,1].map(side=>[
      [stern,y+side*w/2,height],[gangway.x,gangway.y+side*w/2,.07],
    ]);
  }
  function reserveHarbourSternRamp(m,site){
    const {x,y,spec,gangway}=site,stern=x+spec.length, w=HARBOUR_GANGWAY_WIDTH;
    for(let col=Math.floor(stern);col<Math.ceil(gangway.x);col++){
      const f=clamp((col+.5-stern)/(gangway.x-stern),0,1),centre=y+(gangway.y-y)*f;
      for(let row=Math.floor(centre-w/2);row<Math.ceil(centre+w/2);row++){
        const i=row*m.w+col;
        if(m.t[i]===4)m.harbourHullWater.add(i);
      }
    }
  }
  function clearHarbourSlips(m){
    img(hullPaintPath(PersonalBoats.hull,fleetAngles[skiffHeading(1,0)]),false,false);
    const decks=TallyportPlan.roads.filter(road=>road[5]==='deck');
    const left=Math.min(...decks.map(road=>road[1])),top=Math.min(...decks.map(road=>road[2]));
    const right=Math.max(...decks.map(road=>road[1]+road[3])),bottom=Math.max(...decks.map(road=>road[2]+road[4]));
    const north=decks.find(([name])=>name==='North pier'),arrival=TallyportPlan.anchors.find(([name])=>name==='Arrival');
    const tender=m.props.find(o=>o.kind==='pi_sailboat'&&o.x===arrival[1]-7&&o.y===arrival[2]-3);
    // Tie the tender up on the opposite side of the public pier, clear of the flagship's beam.
    if(tender){tender.x=arrival[1]-14;tender.y=north[2]+north[4]+1;}
    const buoy=m.props.find(o=>o.kind==='pi_buoy'&&o.x===arrival[1]-11&&o.y===arrival[2]-1);
    if(buoy){buoy.x=arrival[1]-17;buoy.y=north[2]+north[4]+3;}
    const berthed=[];
    m.harbourHullWater=new Set();
    aldermootFleet(m);
    for(const o of m.props){
      if(!HARBOUR_VESSELS[o.kind])continue;
      if(!o.aldermootVessel)o.berth=harbourVesselSite(o,m,berthed);
      if(!o.kind.startsWith('ship_')&&!o.aldermootVessel)continue;
      berthed.push(o.berth);
      // The chart keeps its existing connected water and saved approach
      // positions. Piloting also checks the physical water under the ships.
      if(!o.berth.water&&!o.aldermootVessel)continue;
      for(const cell of harbourHullCells(m,o.berth))if(m.t[cell]===4)m.harbourHullWater.add(cell);
      if(o.berth.gangway?.stern)reserveHarbourSternRamp(m,o.berth);
    }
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
  // Ground contact only. Tall parts of the hoist, lamp and pilings
  // project above the player without turning into invisible walls.
  const quayFeet={
    dock_0:[.23,.23,.54,.54],dock_1:[.13,.13,.74,.74],
    dock_4:[.02,.02,.96,.96],dock_5:[.22,.22,.56,.56],
    dock_6:[-.22,.16,1.44,.68],dock_8:[.36,.36,.28,.28],
    dock_9:[.26,.26,.48,.48],dock_10:[.38,.38,.24,.24],dock_11:[.18,.18,.64,.64]
  };
  function harbourCargoContacts(kind){
    if(quayFeet[kind])return [quayFeet[kind]];
    if(kind==='dock_2')return [[-.06,.22,.56,.56],[.5,.22,.56,.56]];
    if(kind==='dock_3')return [[.24,.13,.40,.40],[.02,.53,.40,.40],[.51,.53,.40,.40]];
    return [];
  }

  function registerHarbourCargo(m){
    for(const prop of m.props){
      if((prop.r!==1&&prop.r!==8)||!prop.kind.startsWith('dock_')||m.t[prop.y*m.w+prop.x]===4)continue;
      const contacts=harbourCargoContacts(prop.kind);
      if(!contacts.length)continue;
      const {x,y}=prop;
      for(const [u,v,w,h] of contacts){
        const points=[[u,v],[u+w,v],[u+w,v+h],[u,v+h]];
        const edges=points.map((a,i)=>({a,b:points[(i+1)%points.length]}));
        const collision={x,y,harbourCargoCollision:{points,edges,centerFeet:true}};
        for(let row=y-1;row<=y+1;row++)for(let col=x-1;col<=x+2;col++){
          const i=row*m.w+col;
          if(!m.landmarkProximity.has(i))m.landmarkProximity.set(i,[]);
          m.landmarkProximity.get(i).push(collision);
        }
      }
    }
  }

  function harbourCargo(list,o){
    if(o.kind!=='dock_2'&&o.kind!=='dock_3'&&o.kind!=='dock_6')return false;
    const art=worldPiece(o.kind);
    if(!art)return true;
    const p=tallyView.project;
    if(o.kind==='dock_2'){
      // The original stack contains a clean braced front, narrow side and lid.
      const contacts=harbourCargoContacts(o.kind);
      const s=contacts[0][2],h=s*TallyportPlan.tileMetres;
      for(const [u,v,z] of [...contacts.map(([u,v])=>[u,v,0]),[.22,.22,h]]){
        const x=o.x+u,y=o.y+v;
        list.push([x+y+2*s,null,g=>{
          harbourFace(g,art,[[40,22],[75,15],[40,52]],[p(x,y+s,z+h),p(x+s,y+s,z+h),p(x,y+s,z)]);
          harbourFace(g,art,[[27,8],[39,22],[27,38]],[p(x+s,y,z+h),p(x+s,y+s,z+h),p(x+s,y,z)]);
          harbourFace(g,art,[[27,6],[59,1],[40,21]],[p(x,y,z+h),p(x+s,y,z+h),p(x,y+s,z+h)]);
        }]);
      }
      return true;
    }
    if(o.kind==='dock_3'){
      for(const [u,v,w,d] of harbourCargoContacts(o.kind)){
        const x=o.x+u,y=o.y+v;
        const [cx,base]=p(x+w/2,y+d/2),[,top]=p(x+w/2,y+d/2,.81);
        const width=p(x+w,y+d/2)[0]-p(x,y+d/2)[0];
        list.push([x+y+w+d,null,g=>{
          // The isolated front-left barrel retains its painted hoops and rim.
          g.drawImage(art,0,18,43,65,cx-width*.7,top,width*1.4,base-top);
        }]);
      }
      return true;
    }
    const [u,v,w,d]=quayFeet.dock_6,x=o.x+u,y=o.y+v,h=.20;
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

  // Material drops belong to the elevation plane. Only draw them over water.
  function tallyPierEdges(list){
    const faces={timber:worldPiece('pier_edge'),quay:worldPiece('seawall')};
    const {bounds:[x0,y0,x1,y1],project,unproject}=tallyView;
    for(let y=Math.max(0,y0-2);y<=y1;y++)for(let x=Math.max(0,x0-2);x<=x1;x++){
      const tile=world.t[y*world.w+x];
      if(tile!==3&&tile!==6||world.regionalDecks?.has(y*world.w+x)||world.campHull?.has(y*world.w+x))continue;
      for(const east of [false,true]){
        const nx=x+(east?1:0),ny=y+(east?0:1);
        if(nx>=world.w||ny>=world.h||world.t[ny*world.w+nx]!==4)continue;
        const art=faces[tile===3?'quay':'timber'];
        if(!art)continue;
        const a=east?[x+1,y+1]:[x,y+1],b=east?[x+1,y]:[x+1,y+1];
        const p=project(...a),q=project(...b),drop=project(...a,tile===3?-.64:-.80)[1]-p[1];
        const lowA=unproject(p[0],p[1]+drop),lowB=unproject(q[0],q[1]+drop);
        const ground=TerrainEdges.dryOverlaps(world,a,b,lowA,lowB);
        const count=Math.min(5,art.width),segment=(east?y:x)%count;
        const u=Math.floor(segment*art.width/count),end=Math.floor((segment+1)*art.width/count);
        list.push([x+y+1.48,null,g=>{
          g.save();
          if(ground.length){
            g.beginPath();
            const left=Math.min(p[0],q[0])-1,top=Math.min(p[1],q[1])-1;
            g.rect(left,top,Math.abs(p[0]-q[0])+2,Math.abs(p[1]-q[1])+drop+2);
            // Constrain the even-odd clip to the face bounds before removing dry ground.
            g.clip();
            g.beginPath();
            g.rect(left,top,Math.abs(p[0]-q[0])+2,Math.abs(p[1]-q[1])+drop+2);
            for(const [tx,ty] of ground)
              regionalPath(g,[[tx,ty],[tx+1,ty],[tx+1,ty+1],[tx,ty+1]].map(at=>project(...at)));
            g.clip('evenodd');
          }
          g.transform(q[0]-p[0],q[1]-p[1],0,drop,p[0],p[1]);
          g.drawImage(art,u,0,end-u,art.height,0,0,1,1);
          if(east){g.fillStyle='#1d2d343c';g.fillRect(0,0,1,1);}
          g.restore();
        }]);
      }
    }
  }
  // Hull stations are sampled from the existing side paintings: source column,
  // upper gunwale, waterline and fraction of the maximum beam at the station.
  // Vessel dimensions use world tiles. Heights above the quay use metres.
  const HARBOUR_VESSELS={
    ship_three:{art:'ship_three',reference:13,deck:1.30,board:'Arrival',rampInset:1.15,stations:[
      [116,484,507,.03],[162,486,560,.36],[236,510,642,.68],[340,548,693,.90],[480,558,710,1],
      [700,563,714,1],[850,554,710,.98],[986,531,704,.9],[1106,519,683,.73],[1133,494,672,.66]],
      masts:[[.207,333,59,514,11.7],[.475,600,1,523,15.1],[.755,891,57,504,11.45]],
      yards:[[[240,151,416,197,32,4.0,.78],[216,288,440,348,46,5.15,.47]],
        [[503,64,690,104,32,4.15,.85],[452,188,768,262,53,6.2,.58]],
        [[799,142,967,181,32,3.7,.76],[798,262,980,314,43,4.35,.48]]]},
    ship_cog:{art:'ship_cog',length:18.3,beam:4.6,reference:8.2,deck:.94,stations:[
      [58,316,326,.02],[101,351,390,.36],[163,386,491,.75],[270,411,526,.95],[418,420,536,1],
      [582,422,537,1],[694,405,531,.91],[789,363,515,.70],[841,350,509,.57]],
      masts:[[.33,307,0,369,10.4],[.724,641,49,368,8.85]],
      yards:[[[154,138,457,162,44,5.65,.67]],[[526,139,749,186,36,4.65,.69]]]},
    ship_ferry:{art:'ship_ferry',length:13.4,beam:3.35,reference:4.85,deck:.42,board:'Ferry',stations:[
      [13,196,204,.03],[45,225,257,.41],[89,244,294,.72],[154,263,312,.93],[250,272,326,1],
      [352,271,329,1],[435,260,328,.96],[511,243,319,.82],[567,224,295,.57]],
      masts:[[.44,264,0,253,7.55]],yards:[[[143,67,389,64,37,4.4,.73]]]},
    pi_sailboat:{art:'dock_12',length:3.9,beam:1.25,reference:1.95,deck:-.36,stations:[
      [1,62,66,.04],[14,70,87,.65],[36,77,96,1],[75,79,98,1],[114,74,92,.6]]},
    pi_rowboat:{length:3.3,beam:1.05,reference:1.65,stations:[
      [1,10,14,.04],[12,19,34,.68],[36,23,44,1],[75,24,45,1],[111,16,35,.58]]}
  };
  const harbourDeckTimber=new WeakMap();
  const HARBOUR_GANGWAY_WIDTH=.76;
  function harbourDeckMaterial(planks){
    if(harbourDeckTimber.has(planks))return harbourDeckTimber.get(planks);
    const tile=mk(planks.width,planks.height),ctx=tile.getContext('2d');
    ctx.drawImage(planks,0,0);
    // A scrubbed deck is lighter than the tarred wharf. Retain the painted
    // caulking, knots and nail heads from the original full-resolution timber.
    ctx.fillStyle='rgba(230,194,143,.33)';ctx.fillRect(0,0,tile.width,tile.height);
    harbourDeckTimber.set(planks,tile);return tile;
  }
  function harbourHalfBeam(spec,u){
    const stations=spec.stations, min=stations[0][0];
    const at=min+u/spec.length*(stations.at(-1)[0]-min);
    const i=stations.findIndex(([x])=>x>=at);
    if(i<1)return spec.beam*(i===0?stations[0][3]:stations.at(-1)[3])/2;
    const a=stations[i-1],b=stations[i];
    return spec.beam*(a[3]+(b[3]-a[3])*(at-a[0])/(b[0]-a[0]))/2;
  }
  function wetHarbourBerth(map,site,berthed){
    const {length,beam}=site.spec;
    const sections=[];
    for(let u=.125;u<length;u+=.25)sections.push([u,harbourHalfBeam(site.spec,u)]);
    function clear(x,y){
      if(berthed.some(other=>x<other.x+other.spec.length+.18&&x+length+.18>other.x&&
        Math.abs(y-other.y)<(beam+other.spec.beam)/2+.18))return false;
      for(const [u,half] of sections){
        const col=Math.floor(x+u);
        for(let row=Math.floor(y-half);row<=Math.floor(y+half);row++){
          const i=row*map.w+col;
          if(map.t[i]!==4||map.regionalWaterUnder?.has(i))return false;
        }
      }
      return true;
    }
    function findGangway(x,y){
      if(site.gangway){
        const initial=site.gangway,u=initial.x-x;
        if(u>0&&u<length&&Math.abs(initial.y-y)-harbourHalfBeam(site.spec,u)<3.8)return initial;
      }
      let ramp=null;
      for(let col=Math.ceil(x+length*.26);col<x+length*.86;col++){
        const half=harbourHalfBeam(site.spec,col+.5-x);
        for(const side of [1,-1]){
          const edge=y+side*half;
          for(let d=0;d<4;d++){
            const row=Math.floor(edge)+side*d;
            if(map.t[row*map.w+col]!==6)continue;
            // The painted cargo rail and topsides project over the first
            // board. Rest the toe on the next board when the pier is wide.
            const inset=site.spec.art==='ship_cog'&&map.t[(row+side)*map.w+col]===6?1.55:.21;
            const dockY=row+(side>0?inset:1-inset),gap=Math.abs(dockY-edge);
            if(!ramp||gap<ramp.gap)ramp={x:col+.5,y:dockY,gap};
            break;
          }
        }
      }
      return ramp;
    }
    let best=null,score=Infinity;
    for(let dy=-19;dy<=19;dy++)for(let dx=-18;dx<=18;dx++){
      const distance=Math.hypot(dx,dy);
      if(distance>=score)continue;
      const x=site.x+dx,y=site.y+dy;
      if(!clear(x,y))continue;
      const gangway=findGangway(x,y), cost=distance+(gangway?0:4);
      if(cost>=score)continue;
      best={...site,x,y,water:true,gangway};
      score=cost;
    }
    return best||site;
  }

  function harbourVesselSite(o,map,berthed=[]){
    const base=HARBOUR_VESSELS[o.kind];
    const small=!base.masts,flag=o.kind==='ship_three';
    // Marigold's harbour and walkable views share its actual hull dimensions.
    const spec=flag?{...base,...marigoldHullDimensions()}:base;
    const water=map.t[o.y*map.w+o.x]===4;
    if(small)return {x:o.x+.5-spec.reference,y:o.y+.5,water,gangway:null,spec};
    if(o.r!==1){
      const scale=flag?1:o.sc||.8;
      const length=spec.length*scale,beam=spec.beam*scale;
      const regional={...spec,length,beam,deck:spec.deck*scale,
        masts:spec.masts.map(([f,s,t,b,h])=>[f,s,t,b,h*scale])};
      return wetHarbourBerth(map,{x:o.x+.5-length/2,y:o.y+.5,water,gangway:null,spec:regional},berthed);
    }
    const x=o.x+.5-spec.reference,edge=o.y+1,y=edge-.48-spec.beam/2;
    const berth=spec.board&&TallyportPlan.anchors.find(a=>a[0]===spec.board);
    // Only named passenger berths have a fixed landing. Let the cargo
    // vessel find its pier from the waterline after the hull is fitted.
    const gangway=berth?{x:berth[1]+.5,y:berth[2]+.5}:null;
    return wetHarbourBerth(map,{x,y,water,gangway,spec},berthed);
  }
  function harbourLine(g,points,colour,width){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.lineWidth=width;g.strokeStyle=colour;g.stroke();
  }
  function harbourFill(g,points,colour){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();g.fillStyle=colour;g.fill();
  }
  function shipTriangle(g,art,[a,b,c],[p,q,r]){
    const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-a[0],t=c[1]-a[1],det=u*t-v*s;
    if(!det)return;
    const ax=((q[0]-p[0])*t-(r[0]-p[0])*v)/det,bx=((q[1]-p[1])*t-(r[1]-p[1])*v)/det;
    const ay=((r[0]-p[0])*u-(q[0]-p[0])*s)/det,by=((r[1]-p[1])*u-(q[1]-p[1])*s)/det;
    g.save();g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineTo(...r);g.closePath();g.clip();
    g.transform(ax,bx,ay,by,p[0]-ax*a[0]-ay*a[1],p[1]-bx*a[0]-by*a[1]);g.drawImage(art,0,0);g.restore();
  }
  function shipQuad(g,art,uv,quad){
    shipTriangle(g,art,[uv[0],uv[1],uv[2]],[quad[0],quad[1],quad[2]]);
    shipTriangle(g,art,[uv[0],uv[2],uv[3]],[quad[0],quad[2],quad[3]]);
  }
  function shipRect(x,y,w,h){return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];}
  // Bow and stern contacts on the deck plane in uncropped source pixels.
  // The same masters serve short regional ferries and capital berths.
  const vesselPaint={
    ship_three:{file:'marigold',crop:[145,87,1312,754],bow:[172,173],stern:[1306,730]},
    ship_cog:{file:'cog',crop:[76,65,1157,938],bow:[189,402],stern:[1153,850],aspect:18.3/4.6},
    ship_ferry:{file:'ferry',crop:[66,156,1097,861],bow:[174,436],stern:[1078,883],aspect:13.4/3.35},
    camp:{file:'camp',crop:[117,80,1022,877],bow:[263,470],stern:[983,829],aspect:15.1/6.6}
  };
  function vesselBounds(paint,spec,outer=spec) {
    const [x,y,w,h]=paint.crop,[bx,by]=paint.bow,[sx,sy]=paint.stern;
    const scaleX=T*outer.length/(sx-bx),scaleY=T*.5*outer.length/(sy-by);
    const inset=(spec.length-outer.length)*T/2;
    const beam=paint.aspect?paint.aspect*outer.beam/outer.length:1;
    // Preserve the keel and upright masts when a berth needs a broader
    // vessel. Expand projected distances away from the 2:1 centreline.
    const shear=Math.abs(beam-1)<.001?0:(1-beam)/2;
    return {left:(x-bx)*scaleX+inset,top:(y-by)*scaleY*beam+inset/2-spec.deck*TALLY_METRE+
      (x-bx)*scaleX*shear,width:w*scaleX,height:h*scaleY*beam,shear};
  }
  // These are crops of a complete painting. Replay only the foreground
  // rail and rigging in front of actors standing behind those parts.
  const deckClips=new WeakMap();
  function deckForeground(list,depth,art,rect,crop,points) {
    let path=deckClips.get(points);
    if(!path){
      path=new Path2D();
      for(const [x,y] of points)path.lineTo(x,y);
      path.closePath();
      deckClips.set(points,path);
    }
    list.push([depth,null,g=>{
      const [x,y,w,h]=crop;
      g.save();
      g.translate(rect.left,rect.top);
      if(rect.shear)g.transform(1,rect.shear,0,1,0,0);
      g.scale(rect.width/w,rect.height/h);
      g.translate(-x,-y);
      g.clip(path);
      g.drawImage(art,x,y,w,h);
      g.restore();
    }]);
  }
  const campMasts=[
    [[455,605],[456,308],[322,390],[289,350],[453,260],[418,245],[418,199],[452,186],
      [453,75],[650,75],[643,153],[491,140],[490,183],[523,195],[529,233],[644,182],[642,240],[484,307],[488,605]],
    [[768,769],[768,520],[646,597],[630,546],[770,481],[742,463],[742,420],[770,405],
      [772,299],[940,300],[931,370],[797,361],[797,400],[839,421],[839,456],[938,394],[941,450],[803,512],[805,769]]
  ];
  function tallyPlacedBoat(list,site,kind){
    const {x,y,spec,water}=site;
    const project=tallyView.project;
    const [cx,cy]=project(x+spec.length/2,y,water?0:regionalElevation(world,x+spec.length/2-.5,y-.5)+.39);
    const hull=kind==='pi_sailboat'?'tender':site.hull||PersonalBoats.hull;
    const radius=spec.length*T;
    if(cx+radius<0||cx-radius>vw||cy+radius<0||cy-radius>vh)return;
    const view=paintedHull(hull,1,0);
    if(!view)return;
    const {left,top,width,height,full,back,front}=view;
    const atX=layerPixel(cx)+left,atY=layerPixel(cy)+top;
    const depth=x+y+spec.length/2;
    if(water)list.push([depth,null,g=>g.drawImage(full,atX,atY,width,height)]);
    else{
      // Beached boats share their afloat master, split along the near rail.
      for(const [side,paint] of [[-1,back],[1,front]])for(let start=0;start<width;start+=4){
        const pixels=Math.min(4,width-start),offset=(left+start+pixels/2)/T;
        const along=clamp(spec.length/2+offset,0,spec.length);
        const u=clamp(along+side*harbourHalfBeam(spec,along),0,spec.length);
        const key=x+y+u+side*harbourHalfBeam(spec,u);
        list.push([key,null,g=>g.drawImage(paint,start*K,0,pixels*K,height*K,atX+start,atY,pixels,height)]);
      }
    }
  }
  // Ground contacts traced in source coordinates from ArtData.places.hull.
  // The exposed ship side casts a silhouette above the sand and loose timber.
  const WRECK_FOOT=[[0,64],[14,71],[29,73],[43,70],[53,68],[65,73],[79,75]];
  const wreckPaint=new WeakMap();
  function tallyWreck(list,o){
    const sprite=artProp(o.kind,o.r),paint=sprite?.c;
    if(!paint)return;
    const scale=o.sc||1, [cx,cy]=tallyView.project(o.x+.5,o.y+.5);
    const width=lw(paint)*scale,height=lh(paint)*scale;
    const left=layerPixel(cx-sprite.ax*scale),top=layerPixel(cy-sprite.ay*scale);
    if(left+width<0||left>vw||top+height<0||top>vh)return;
    const [w,h]=[paint.width,paint.height];
    let split=wreckPaint.get(paint);
    if(!split){
      const mask=mk(w,h).getContext('2d');
      harbourFill(mask,[[0,0],[w,0],...WRECK_FOOT.slice().reverse()],'#fff');
      split=splitHullPaint(paint,paint.getContext('2d'),mask);
      wreckPaint.set(paint,split);
    }
    list.push([o.x+o.y-.01,null,g=>g.drawImage(split.back,left,top,width,height)]);
    for(let i=1;i<WRECK_FOOT.length;i++){
      const [start,a]=WRECK_FOOT[i-1],[end,b]=WRECK_FOOT[i];
      const dx=left+width*start/w,dw=width*(end-start)/w;
      const [x,y]=tallyView.unproject(dx+dw/2,top+height*(a+b)/(2*h));
      list.push([x+y,null,g=>g.drawImage(split.front,start,0,end-start,h,dx,top,dw,height)]);
    }
  }
  function tallyHarbourVessel(list,o){
    const site=o.berth,s=site.spec,p=tallyView.project;
    if(!s.masts){tallyPlacedBoat(list,site,o.kind);return;}
    const origin=p(site.x,site.y);
    const paint=vesselPaint[o.playableDeck?'camp':o.kind];
    const {left,top,width,height,shear}=vesselBounds(paint,s,o.outerHull);
    const x0=layerPixel(origin[0]+left),y0=layerPixel(origin[1]+top);
    const dy=shear*width;
    const low=y0+height+Math.max(0,dy),high=y0+Math.min(0,dy);
    // A long stern ramp can reach a narrow viewport without the hull.
    // Cull the union with its landing before requesting either material.
    if(x0+width<0||x0>vw||low<0||high>vh){
      if(!site.gangway)return;
      const [x,y]=p(site.gangway.x,site.gangway.y);
      if(x0+width<0&&x<-T||x0>vw&&x>vw+T||low<0&&y<-T||high>vh&&y>vh+2*T)return;
      tallyVesselRamp(list,site,p);
      return;
    }
    const source=img('fleet/'+paint.file+'.webp',false,false);
    if(!source.ok)return;
    const hull=source.im;
    if(o.playableDeck){
      // Clear both approaches. Preserve the existing mast solids and hatch.
      const rect={left:x0,top:y0,width,height,shear};
      list.push([site.x+site.y-s.beam/2-1,null,g=>{
        g.save();g.transform(1,shear,0,1,x0,y0);
        g.drawImage(hull,0,0,width,height);g.restore();
      }]);
      for(const [i,[fraction]] of s.masts.entries())
        deckForeground(list,site.x+site.y+s.length*fraction,hull,rect,paint.crop,campMasts[i]);
      return;
    }
    // Paint directly from one decoded master shared by all ports. Depth
    // follows the near waterline across the ship, even beside a long quay.
    const first=Math.max(0,Math.floor(-x0/8)*8),end=Math.min(width,vw-x0);
    for(let start=first;start<end;start+=8){
      const pixels=Math.min(8,width-start),offset=(left+start+pixels/2)/T;
      const along=clamp(offset,0,s.length),u=clamp(offset+harbourHalfBeam(s,along),0,s.length);
      let depth=site.x+site.y+u+harbourHalfBeam(s,u);
      // The raised ramp crosses the near rail. Keep its supporting hull
      // columns behind both the plank and the person on the landing.
      if(s.rampInset&&site.gangway?.y>site.y&&
        Math.abs(site.x+u-site.gangway.x)<s.rampInset+HARBOUR_GANGWAY_WIDTH/2+pixels/T)
        depth=Math.min(depth,site.gangway.x+site.gangway.y-.04);
      list.push([depth,null,g=>{
        if(shear){g.save();g.transform(1,shear,0,1,0,-x0*shear);}
        g.drawImage(hull,start*hull.width/width,0,pixels*hull.width/width,hull.height,x0+start,y0,pixels,height);
        if(shear)g.restore();
      }]);
    }
    if(site.gangway)tallyVesselRamp(list,site,p);
  }
  function tallyVesselRamp(list,site,p){
    const s=site.spec;
    const wood=worldPiece('pier_edge'),planks=worldPiece('pier');
    if(!wood||!planks)return;
    if(site.gangway.stern){tallySternRamp(list,site,planks,wood,p);return;}
    const {x,y}=site.gangway,part=(x-site.x)/s.length;
    if(part<=0||part>=1)return;
    const side=Math.sign(y-site.y),w=HARBOUR_GANGWAY_WIDTH;
    const edges=[x-w/2,x+w/2].map(xx=>{
      const u=xx-site.x,f=u/s.length;
      // Land inside Marigold's raised rail, clear of the coiled lines.
      const gunwale=site.y+side*(harbourHalfBeam(s,u)-(s.rampInset||.04));
      return [xx,gunwale,s.deck+.50*((1-f)**5+f**6)];
    });
    const ramp=[p(...edges[0]),p(...edges[1]),p(x+w/2,y,.07),p(x-w/2,y,.07)];
    const depthAtDock=x+y-.02;
    list.push([depthAtDock,null,g=>{
      shipQuad(g,planks,shipRect(0,0,planks.width,planks.height),ramp);
      for(const [xx,gunwale,z] of edges){
        harbourLine(g,[p(xx,gunwale,z+.06),p(xx,y,.13)],'#704f34',1.1);
        harbourLine(g,[p(xx,gunwale,z+.78),p(xx,y,.76)],'#95744e',.64);
        for(const [yy,zz] of [[gunwale,z],[y,.07]])harbourLine(g,[p(xx,yy,zz),p(xx,yy,zz+.74)],'#71523c',.85);
      }
    }]);
  }
  function tallySternRamp(list,site,planks,wood,p){
    const edges=harbourSternRamp(site), [left,right]=edges;
    const quad=[p(...left[0]),p(...right[0]),p(...right[1]),p(...left[1])];
    if(quad.every(([x])=>x<0)||quad.every(([x])=>x>vw)||
      quad.every(([,y])=>y<-30)||quad.every(([,y])=>y>vh+30))return;
    const [start,end]=left,depth=(start[0]+start[1]+end[0]+end[1])/2;
    list.push([depth,null,g=>{
      const [a,b,,d]=quad;
      const length=end[0]-start[0],u=length*planks.width/3.3,v=HARBOUR_GANGWAY_WIDTH*planks.height/2.4;
      g.save();
      harbourFill(g,quad,'#806041');
      g.clip();
      g.transform((d[0]-a[0])/u,(d[1]-a[1])/u,(b[0]-a[0])/v,(b[1]-a[1])/v,...a);
      g.fillStyle=g.createPattern(planks,'repeat');
      g.fillRect(0,0,u+1,v+1);
      g.restore();
      for(const [a,b] of edges){
        for(let i=0;i<length;i+=2){
          const part=i/length;
          const [x,y,z]=a.map((value,j)=>value+(b[j]-value)*part);
          harbourLine(g,[p(x,y,z),p(x,y,z+.74)],'#65452d',1.1);
        }
        harbourLine(g,[p(...b),p(b[0],b[1],b[2]+.74)],'#65452d',1.1);
        harbourLine(g,[p(a[0],a[1],a[2]+.74),p(b[0],b[1],b[2]+.74)],'#936b43',.8);
      }
      // The long cargo walkway bears on intermediate timber trestles.
      for(let x=start[0]+3.5;x<end[0]-1;x+=4){
        const f=(x-start[0])/length,z=start[2]+(end[2]-start[2])*f;
        const y=start[1]+(end[1]-start[1])*f;
        const span=HARBOUR_GANGWAY_WIDTH;
        harbourLine(g,[p(x,y+.1,z-.09),p(x,y+span-.1,z-.09)],'#634631',1.6);
        for(const yy of [y+.1,y+span-.1]){
          shipQuad(g,wood,shipRect(1,1,wood.width*.12,wood.height-2),
            [p(x-.09,yy,z),p(x+.09,yy,z),p(x+.09,yy,-.55),p(x-.09,yy,-.55)]);
        }
        harbourLine(g,[p(x,y+.1,z-.16),p(x,y+span-.1,-.34)],'#684a32',.8);
      }
    }]);
  }
