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
    const hull=hullPaintPath(PersonalBoats.hull,skiffHeading(1,0));
    img(hull+'.png',false,false);
    img(hull+'-mask.png',false,false);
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
      if(tile!==3&&tile!==6||world.regionalDecks?.has(y*world.w+x))continue;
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
    ship_three:{art:'ship_three',reference:13,deck:1.30,board:'Arrival',stations:[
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
  const harbourShips=new WeakMap(), harbourArtMasks=new WeakMap(),harbourDeckTimber=new WeakMap();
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
  function harbourFerryCanopy(site){
    const length=site.spec.length, width=length*.20, stern=length*.71;
    const gate=site.gangway?site.gangway.x-site.x:-Infinity;
    const aisle=HARBOUR_GANGWAY_WIDTH/2+.28;
    const start=gate+aisle>stern&&gate-aisle<stern+width?gate-aisle-width:stern;
    return [start,start+width];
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
            const dockY=row+(side>0?.21:.79),gap=Math.abs(dockY-edge);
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
    const gangway={x:berth?berth[1]+.5:x+spec.length*.68,y:berth?berth[2]+.5:edge+.65};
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
  function harbourMasked(art,key,points){
    let masks=harbourArtMasks.get(art);if(!masks){masks=new Map();harbourArtMasks.set(art,masks);}
    if(masks.has(key))return masks.get(key);
    const x=Math.floor(Math.min(...points.map(p=>p[0]))),y=Math.floor(Math.min(...points.map(p=>p[1])));
    const w=Math.ceil(Math.max(...points.map(p=>p[0])))-x,h=Math.ceil(Math.max(...points.map(p=>p[1])))-y;
    const im=mk(w,h),g=im.getContext('2d');g.translate(-x,-y);
    g.beginPath();points.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));g.closePath();g.clip();g.drawImage(art,0,0);
    const patch={im,x,y,w,h};masks.set(key,patch);return patch;
  }
  function paintHarbourVessel(g,site,p,art,wood,planks,kind){
    const s=site.spec,L=s.length,beam=s.beam,flag=kind==='ship_three',cog=kind==='ship_cog';
    const bottom=site.water?-.78:-.22,deck=s.deck;
    const u0=s.stations[0][0],u1=s.stations.at(-1)[0];
    const stations=s.stations.map(([u,rim,water,breadth])=>{
      const f=(u-u0)/(u1-u0),sheer=.50*((1-f)**5+f**6);
      return {u,rim,water,x:f*L,b:beam*breadth/2,z:deck+sheer};
    });
    const endpoint=(v,side)=>p(v.x,side*v.b,v.z);
    const deckUV=shipRect(0,0,planks.width,planks.height);
    function stroke(pts,colour,w){harbourLine(g,pts,colour,w);}
    function spar(a,b,width){stroke([a,b],'#3f2d21',width);stroke([a,b],'#9b754d',width*.61);stroke([a,b],'#d1ae75',width*.19);}
    function rope(a,b,width=.30,sag=0){
      const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2+sag];
      stroke([a,mid,b],'#493b2b',width+.21);stroke([a,mid,b],'#c2a47c',width*.68);
    }
    function timber(x,y,w,h,z,rise,texture=wood){
      const top=shipRect(x,y,w,h).map(([a,b])=>p(a,b,z+rise));
      const uv=shipRect(1,1,texture.width-2,texture.height-2);
      shipQuad(g,texture,uv,[top[3],top[2],p(x+w,y+h,z),p(x,y+h,z)]);
      shipQuad(g,texture,uv,[top[1],top[2],p(x+w,y+h,z),p(x+w,y,z)]);
      shipQuad(g,planks,deckUV,top);stroke([...top,top[0]],'#765137',.44);
    }
    function deckPatch(uv,x,y,w,h,z){shipQuad(g,art,uv,shipRect(x,y,w,h).map(([a,b])=>p(a,b,z)));}
    // The deck narrows independently at the bow and stern. The painted long side
    // slopes in towards the keel; the visible transom gains its own vertical face.
    if(site.water){
      const wake=stations.map(v=>p(v.x,v.b+.09,bottom)).concat(stations.slice().reverse().map(v=>p(v.x,-v.b-.15,bottom)));
      harbourFill(g,wake,'rgba(24,55,55,.27)');
    }
    const perimeter=stations.map(v=>endpoint(v,-1)).concat(stations.slice().reverse().map(v=>endpoint(v,1)));
    harbourFill(g,perimeter,'#976e48');
    g.save();g.clip();
    // The deck boards run fore and aft, including where the hull narrows at either end.
    const tile=harbourDeckMaterial(planks);
    const a=p(0,0,deck),u=p(3.3,0,deck),v=p(0,2.4,deck);
    g.transform((u[0]-a[0])/tile.width,(u[1]-a[1])/tile.width,(v[0]-a[0])/tile.height,(v[1]-a[1])/tile.height,...a);
    g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(-tile.width*2,-tile.height*(beam+3),tile.width*(L+5),tile.height*(beam+5)*2);
    g.restore();
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i],top=[endpoint(a,-1),endpoint(b,-1),endpoint(b,1),endpoint(a,1)];
      const lowA=p(a.x+.025,a.b*.86,bottom),lowB=p(b.x,b.b*.86,bottom);
      const side=[top[3],top[2],lowB,lowA];
      harbourFill(g,side,'#69503b');
      const uv=[[a.u,a.rim],[b.u,b.rim],[b.u,b.water],[a.u,a.water]];
      if(kind==='ship_ferry'&&a.u===154){uv[0][0]=266;uv[1][0]=340;uv[2][0]=340;uv[3][0]=266;}
      // The original flagship sweeps in sharply below its stern gallery.
      // Behind its painted carving, continue the hull planks to the modelled keel.
      if(flag&&b.u>=986)shipQuad(g,art,shipRect(732,568,129,130),side);
      shipQuad(g,art,uv,side);
      stroke([lowA,lowB],site.water?'#445a50':'#513d2e',.75);
      if(site.water)stroke([p(a.x,a.b*.87,bottom-.045),p(b.x,b.b*.87,bottom-.045)],'rgba(196,213,185,.57)',.52);
    }
    const stern=stations.at(-1),transom=[p(L,-stern.b,stern.z),p(L,stern.b,stern.z),p(L,stern.b*.86,bottom),p(L,-stern.b*.86,bottom)];
    const sternUV=flag?shipRect(878,582,91,84):cog?shipRect(715,418,75,76):shipRect(353,272,65,52);
    shipQuad(g,art,sternUV,transom);
    if(flag){
      shipQuad(g,art,shipRect(1002,455,103,103),transom);
      const crest=harbourMasked(art,'figurehead',[[112,481],[120,467],[132,465],[146,477],[157,501],[174,532],[177,547],[160,543],[134,516]]);
      const head=p(.3,0,deck+.57);g.drawImage(crest.im,head[0]-7,head[1]-4,14,19);
    }
    // Continuous sheer rails, actual upright posts and a gap at the gangway.
    const opening=site.gangway&&[
      site.gangway.x-site.x-HARBOUR_GANGWAY_WIDTH/2,
      site.gangway.x-site.x+HARBOUR_GANGWAY_WIDTH/2,
    ];
    const openingSide=site.gangway&&Math.sign(site.gangway.y-site.y);
    function rail(side){
      const h=.58;
      for(let i=1;i<stations.length;i++){
        const a=stations[i-1],b=stations[i], span=b.x-a.x;
        const n=Math.max(1,Math.ceil(span/1.18));
        const at=(x,z)=>{
          const f=(x-a.x)/span;
          return p(x,side*(a.b+(b.b-a.b)*f),a.z+(b.z-a.z)*f+z);
        };
        function segment(start,end){
          if(end<=start)return;
          spar(at(start,0),at(start,h),1.12);
          spar(at(start,h),at(end,h),1.18);
          stroke([at(start,h*.48),at(end,h*.48)],'#ac8657',.48);
        }
        for(let j=0;j<n;j++){
          const start=a.x+span*j/n,end=a.x+span*(j+1)/n;
          if(side!==openingSide){segment(start,end);continue;}
          segment(start,Math.min(end,opening[0]));
          segment(Math.max(start,opening[1]),end);
        }
        if(side===openingSide&&opening[0]>a.x&&opening[0]<=b.x)
          spar(at(opening[0],0),at(opening[0],h),1.12);
      }
    }
    rail(-1);
    const hatch=flag?shipRect(453,475,77,46):cog?shipRect(354,350,40,36):shipRect(300,239,37,20);
    const canopy=kind==='ship_ferry'?harbourFerryCanopy(site):null;
    const hatchPositions=flag?[.35,.59]:cog?[.43]:[canopy[0]<L*.65?.35:.54];
    for(const f of hatchPositions){
      timber(f*L,-beam*.16,L*.082,beam*.32,deck,.16);
      deckPatch(hatch,f*L+.05,-beam*.16+.05,L*.082-.1,beam*.32-.1,deck+.17);
    }
    if(flag||cog){
      const sternAt=flag?.82:.86,w=(1-sternAt)*L;
      timber(sternAt*L,-beam*.28,w,beam*.56,deck,flag?1.05:.72);
      for(let j=0;j<4;j++)timber(sternAt*L-.83+j*.19,-beam*.19,.21,beam*.24,deck,(j+1)*(flag?.22:.15));
      const rise=flag?1.05:.72,x=sternAt*L,yy=beam*.28;
      const cabin=flag?shipRect(1001,452,129,96):shipRect(736,358,70,48);
      shipQuad(g,art,cabin,[p(x,yy,deck+rise),p(L,yy,deck+rise),p(L,yy,deck),p(x,yy,deck)]);
      shipQuad(g,art,cabin,[p(L,-yy,deck+rise),p(L,yy,deck+rise),p(L,yy,deck),p(L,-yy,deck)]);
      if(cog){
        const boat=harbourMasked(art,'deck dinghy',[[400,353],[418,335],[444,326],[493,326],[523,341],[539,357],[531,366],[409,376],[399,370]]);
        const at=p(L*.56,-beam*.05,deck+.13);g.save();g.translate(...at);g.transform(1,.5,0,1,0,0);
        g.drawImage(boat.im,-L*T*.085,-beam*T*.14,L*T*.17,beam*T*.23);g.restore();
      }else{
        const wheel=harbourMasked(art,'steering wheel',[[1008,389],[1008,378],[1016,374],[1018,365],[1025,361],[1031,368],[1038,366],[1043,384],[1048,388],[1040,400],[1040,427],[1017,428],[1016,407],[1007,407]]);
        const at=p(L*.875,-.1,deck+rise);g.drawImage(wheel.im,at[0]-7,at[1]-22,14,22);
      }
      const stow=flag?[[.103,.04],[.13,-.18],[.80,.18],[.935,-.11]]:[[.115,.04],[.14,-.17],[.75,.13],[.79,-.22]];
      const barrel=flag?harbourMasked(art,'cask',[[327,490],[332,486],[343,485],[351,490],[353,512],[348,521],[331,520],[326,513]]):
        harbourMasked(art,'cask',[[184,315],[187,310],[196,306],[205,309],[212,316],[210,338],[204,344],[191,344],[184,337]]);
      for(const [f,offset] of stow){
        const at=p(L*f,beam*offset,deck+(f>=sternAt?rise:0));g.drawImage(barrel.im,at[0]-4.3,at[1]-12,8.6,12);
      }
    }else{
      // An arched linen canopy has timber uprights at both ends and a curved roof.
      const [a,b]=canopy,half=beam*.35;
      const seats=[.23,.38];
      if(a>=L*.71)seats.push(.57);
      for(const f of seats)for(const side of [-1,1]){
        const yy=side*beam*.30;timber(L*f,yy-.12,L*.12,.24,deck+.08,.27);
      }
      for(const x of [a,b])for(const y of [-half,half])spar(p(x,y,deck),p(x,y,deck+1.56),1);
      for(let i=0;i<7;i++){
        const arch=j=>{const v=j/7,angle=Math.PI*v;return [-half*Math.cos(angle),deck+1.38+.58*Math.sin(angle)];};
        const [y,z]=arch(i),[ny,nz]=arch(i+1),uv=shipRect(448+i*12,146,13,31);
        shipQuad(g,art,uv,[p(a,y,z),p(b,y,z),p(b,ny,nz),p(a,ny,nz)]);
      }
    }
    const mastPoints=s.masts.map(m=>p(m[0]*L,0,deck+m[4]));
    const boom=p(-L*.105,-.06,deck+(flag?2.75:cog?1.95:1.15));
    spar(p(L*.09,0,deck+.14),boom,flag?2.7:cog?2:1.35);
    for(let i=0;i<s.masts.length;i++){
      const [f,col,top,foot,height]=s.masts[i],x=f*L,cap=mastPoints[i];
      rope(i?mastPoints[i-1]:boom,cap,flag?.43:.35,flag?2.7:1.4);
      if(i===s.masts.length-1)rope(cap,p(L*.975,-beam*.22,deck+1),.39,2);
      // Rope ladders descend to the chain plate on each side, not to a flat screen baseline.
      for(const side of [-1,1]){
        const high=deck+height*.72,low=deck+.37,span=flag?.84:cog?.63:.46;
        const from=p(x,0,high),left=p(x-span,side*beam*.42,low),right=p(x+span,side*beam*.42,low);
        for(let k=0;k<4;k++){const u=k/3;rope(from,[left[0]+(right[0]-left[0])*u,left[1]+(right[1]-left[1])*u],.35);}
        for(let k=0;k<Math.floor((high-low)/.38);k++){
          const u=.12+k*.38/(high-low);
          stroke([[from[0]+(left[0]-from[0])*u,from[1]+(left[1]-from[1])*u],[from[0]+(right[0]-from[0])*u,from[1]+(right[1]-from[1])*u]],'#987c52',.29);
        }
      }
      const sourceScale=(foot-top)/height,thin=flag?5:cog?6:3.5,wide=flag?12:cog?13:9;
      const mast=harbourMasked(art,'mast'+i,[[col-thin,top],[col+thin,top],[col+wide,foot],[col-wide,foot]]);
      const at=p(x,0,deck),sx=L*T/(u1-u0),sy=(at[1]-cap[1])/(foot-top);
      g.drawImage(mast.im,at[0]+(mast.x-col)*sx,cap[1]+(mast.y-top)*sy,mast.w*sx,mast.h*sy);
      if(flag||cog){
        const crown=flag?[i===1?600:i===0?333:891,i===1?146:i===0?247:217,i===1?80:62]:[col,i===0?66:104,i===0?73:66];
        const [cx,cy,w]=crown,im=harbourMasked(art,'crown'+i,[[cx-w*.50,cy],[cx-w*.31,cy-6],[cx+w*.31,cy-6],[cx+w*.50,cy],[cx+w*.42,cy+26],[cx+w*.17,cy+38],[cx-w*.17,cy+38],[cx-w*.43,cy+25]]);
        const z=height-(cy-top)/sourceScale,origin=p(x,0,deck+z);
        g.drawImage(im.im,origin[0]+(im.x-cx)*sx,origin[1]+(im.y-cy)*sy,im.w*sx,im.h*sy);
      }
      for(const [j,yard] of s.yards[i].entries()){
        const [ax,ay,bx,by,h,spread,up]=yard;const z=deck+height*up;
        const patch=harbourMasked(art,'yard'+i+'-'+j,[[ax-3,ay-7],[bx+4,by-7],[bx+4,by+5],[bx-12,by+7],[bx-17,by+h*.49],[bx-35,by+h*.57],[ax+16,ay+h],[ax+4,ay+9]]);
        // Horizontal source travel follows the transverse spar; cloth and its folds fall vertically.
        const a=p(x,.5*spread,z),b=p(x,-.5*spread,z),c=p(x,.5*spread,z-h/sourceScale);
        const uv=[[ax-patch.x,ay-patch.y],[bx-patch.x,by-patch.y],[ax-patch.x,ay+h-patch.y]];
        const ux=uv[1][0]-uv[0][0],uy=uv[1][1]-uv[0][1],vy=uv[2][1]-uv[0][1];
        const xx=(b[0]-a[0])/ux,yy=(c[1]-a[1])/vy,yx=(b[1]-a[1]-yy*uy)/ux;
        g.save();g.transform(xx,yx,0,yy,a[0]-xx*uv[0][0],a[1]-yx*uv[0][0]-yy*uv[0][1]);g.drawImage(patch.im,0,0);g.restore();
        rope(cap,a,.25);rope(cap,b,.25);
      }
    }
    rail(1);
  }
  function tallyPlacedBoat(list,site,kind){
    const {x,y,spec,water}=site;
    const project=tallyView.project;
    const [cx,cy]=project(x+spec.length/2,y,water?0:regionalElevation(world,x+spec.length/2-.5,y-.5)+.39);
    const tender=kind==='pi_sailboat', scale=tender?spec.length/HARBOUR_VESSELS.pi_rowboat.length:1;
    const hull=site.hull||PersonalBoats.hull;
    const radius=spec.length*T;
    if(cx+radius<0||cx-radius>vw||cy+radius<0||cy-radius>vh)return;
    const view=paintedHull(hull,1,0);
    const rig=tender?worldPiece(spec.art):null;
    if(!view||tender&&!rig)return;
    const {left,top,width,height,full,back,front}=view;
    const atX=layerPixel(cx)+left*scale,atY=layerPixel(cy)+top*scale;
    const depth=x+y+spec.length/2;
    if(water)list.push([depth,null,g=>g.drawImage(full,atX,atY,width*scale,height*scale)]);
    else{
      // Depth follows the length of the beached hull. Each column of the
      // approved master is assigned once, retaining its exact near-wall pixels.
      for(const [side,paint] of [[-1,back],[1,front]])for(let start=0;start<width;start+=4){
        const pixels=Math.min(4,width-start),offset=(left+start+pixels/2)*scale/T;
        const along=clamp(spec.length/2+offset,0,spec.length);
        const u=clamp(along+side*harbourHalfBeam(spec,along),0,spec.length);
        const key=x+y+u+side*harbourHalfBeam(spec,u);
        list.push([key,null,g=>g.drawImage(paint,start*K,0,pixels*K,height*K,
          atX+start*scale,atY,pixels*scale,height*scale)]);
      }
    }
    if(tender){
      // The furled sail is the original tender's painted cloth. This rig sits
      // on the hull centreline and uses the tender's full mast height.
      const mast=x+spec.length*.43, deck=spec.deck, hi=3.2;
      const p=(u,z)=>project(mast+u,y,z);
      list.push([depth+.01,null,g=>{
        harbourLine(g,[p(0,deck),p(0,hi)],'#513a29',1.35);
        harbourLine(g,[p(0,deck),p(0,hi)],'#a98759',.56);
        harbourLine(g,[p(0,hi),project(x+.18,y,deck+.19)],'#ad9473',.39);
        shipQuad(g,rig,[[51,10],[55,29],[108,64],[60,48]],
          [p(0,hi-.1),p(.1,hi-.7),p(1.52,deck+.82),p(.14,deck+1.12)]);
      }]);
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
    const art=worldPiece(s.art),wood=worldPiece('pier_edge'),planks=worldPiece('pier');
    if(!art||!wood||!planks)return;
    if(site.gangway?.stern)tallySternRamp(list,site,planks,wood,p);
    const origin=p(site.x,site.y),px=p(site.x+1,site.y),py=p(site.x,site.y+1),pz=p(site.x,site.y,1);
    const ex=[px[0]-origin[0],px[1]-origin[1]],ey=[py[0]-origin[0],py[1]-origin[1]],ez=pz[1]-origin[1];
    const local=(x,y,z=0)=>[x*ex[0]+y*ey[0],x*ex[1]+y*ey[1]+z*ez];
    const high=Math.max(...s.masts.map(m=>m[4]))+s.deck+1;
    const corners=[-s.length*.13,s.length+.3].flatMap(x=>[-s.beam*.68,s.beam*.68].flatMap(y=>[-1.1,high].map(z=>local(x,y,z))));
    const left=Math.floor(Math.min(...corners.map(v=>v[0])))-2,top=Math.floor(Math.min(...corners.map(v=>v[1])))-2;
    const right=Math.ceil(Math.max(...corners.map(v=>v[0])))+2,bottom=Math.ceil(Math.max(...corners.map(v=>v[1])))+2;
    if(origin[0]+right<0||origin[0]+left>vw||origin[1]+bottom<0||origin[1]+top>vh)return;
    const width=right-left,height=bottom-top;
    let hull=harbourShips.get(o);
    if(!hull){
      hull=mk(width*K,height*K);
      const paint=hull.getContext('2d');
      paint.scale(K,K);
      paint.translate(-left,-top);
      paintHarbourVessel(paint,site,local,art,wood,planks,o.kind);
      harbourShips.set(o,hull);
    }
    // Layer each projected column at the hull edge it rests above. A long
    // vessel's stern must cover the feet of an actor on the opposite quay even
    // when the same actor stands in front of its bow.
    const first=Math.max(0,Math.floor((-origin[0]-left)/8)*8);
    const end=Math.min(width,vw-origin[0]-left);
    for(let start=first;start<end;start+=8){
      const pixels=Math.min(8,width-start),offset=(left+start+pixels/2)/T;
      const along=clamp(offset,0,s.length),u=clamp(offset+harbourHalfBeam(s,along),0,s.length);
      // The Cove's deck is a played surface. Its hull composite supplies
      // the floor under hero, crew and objects standing on the deck.
      const depth=site.x+site.y+(o.playableDeck?-s.beam/2-1:u+harbourHalfBeam(s,u));
      list.push([depth,null,g=>g.drawImage(hull,start*K,0,pixels*K,height*K,
        origin[0]+left+start,origin[1]+top,pixels,height)]);
    }
    if(!site.gangway||site.gangway.stern)return;
    const {x,y}=site.gangway,part=(x-site.x)/s.length;
    if(part<=0||part>=1)return;
    const side=Math.sign(y-site.y),w=HARBOUR_GANGWAY_WIDTH;
    const edges=[x-w/2,x+w/2].map(xx=>{
      const u=xx-site.x,f=u/s.length;
      const gunwale=site.y+side*(harbourHalfBeam(s,u)-.04);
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
