  // Camera units are logical canvas pixels; the surface and all saved positions remain in world tiles.
  const TALLY_METRE = Math.sqrt(2*T*T-2*(T/2)**2)/TallyportPlan.tileMetres;
  // The unarmoured standing reference occupies 80 painted pixels at source scale 3.
  const TALLY_ADULT_SCALE = 1.75*TALLY_METRE/(80/3);
  let tallyView = null, tallySignFaces = [], tallyDoorFaces = [], tallyLayers = [], tallyHitSample;
  function setFieldCamera(focusX,focusY,centerX,centerY,width,height) {
    setTallyCamera(focusX,focusY,centerX,centerY);
    const lift=map.cave?0:venueLift();
    cam.x=FieldProjection.origin((focusX+.5)*T,centerX,map.w*T,width,
      viewportInsets.left/zoom,0,map.cave);
    cam.y=FieldProjection.origin((focusY+.5)*T-lift,centerY,map.h*T,height,
      viewportInsets.top/zoom,map.dungeonFloor?-4*T:0,map.cave);
  }
  function tallyElevation(venue) {
    if (!venue) return 0;
    const spec=venue.building?.measured;
    if (!spec) return venue.floor*VENUE_STOREY_HEIGHT/TALLY_METRE+(venue.building?.householdEntry?.deck||0);
    const below=venue.floor<0, level=spec.levels.find(l=>l.name===(below?'Cellar':'Ground'));
    return Math.sign(venue.floor)*((level?.height??2.4)+.25);
  }
  function tallyPlayerElevation(){
    if (map.ship?.phase === 'rescue') return shipHeroElevation();
    if (map===world&&(P?.boatId||P?.underBridge||onWaterLevel()&&world.steppedBridgeWater?.has(P.y*world.w+P.x))) return 0;
    const step=P?.venueSteps;
    const grade=map===world?regionalElevation(map,P.fx,P.fy):0;
    if(!step)return grade+(P?.venueFloor?tallyElevation(P.venueFloor):householdGroundElevation(P));
    const base=step.parent?tallyElevation(step.parent):step.building?.householdEntry?.deck||0;
    return grade+base+(tallyElevation(step)-base)*venueProgress(step);
  }
  function setTallyCamera(focusX,focusY,centerX,centerY) {
    const weight=Number(map===world||!!map.layout?.diagonal||!!map.estateRoom||!!map.ship);
    tallyView=null;
    tallySignFaces=[];
    tallyDoorFaces=[];
    tallyLayers=[];
    townWindowFrame();
    regionalRoofFrame();
    if(!weight)return;
    // The ship's local width faces the quay, and its length follows the harbor's east axis.
    const a=map.ship?-1:1,b=weight/2,c=map.ship?1:-weight,d=1-b,det=a*d-b*c,
      height=lessonFrame?.building===currentDojo()?regionalElevation(map,focusX,focusY):tallyPlayerElevation(), fy=focusY+.5, fx=focusX+.5;
    // Walls, openings, and roof slices share one backing-pixel translation.
    let snapX=0,snapY=0,screen=null;
    // Rooms and diagonal dungeons share the grid. The rescue ship has its
    // own continuous deck movement and backdrop.
    if (!map.ship) {
      const tx = centerX - T * (a * fx + c * fy);
      const ty = centerY - T * (b * fx + d * fy) + height * TALLY_METRE;
      if(map===world)screen=FieldProjection.screen(tx,ty,zoom,dpr);
      snapX = (screen?.x??layerPixel(tx)) - tx;
      snapY = (screen?.y??layerPixel(ty)) - ty;
      centerX += snapX;
      centerY += snapY;
      // Keep the player, personal light and reveal centered after the final
      // canvas translation. Static scenery stays on the shared raster.
      if(screen){snapX+=screen.logicalX;snapY+=screen.logicalY;}
    }
    const projectX=(x,y)=>centerX+T*(a*(x-fx)+c*(y-fy));
    const project=(x,y,z=0)=>[projectX(x,y),
      centerY+T*(b*(x-fx)+d*(y-fy))+(height-z)*TALLY_METRE];
    const unproject=(sx,sy,z=0)=>{
      const u=(sx-centerX)/T,v=(sy-centerY-(height-z)*TALLY_METRE)/T;
      return [fx+(d*u-c*v)/det,fy+(a*v-b*u)/det];
    };
    const corners=[[0,0],[vw,0],[vw,vh],[0,vh]].map(([x,y])=>unproject(x,y));
    const xs=corners.map(q=>q[0]),ys=corners.map(q=>q[1]);
    // One player anchor even when the camera follows a lesson or snaps the map.
    const bodyHeight=host.mounted?.()?1.4:P.swim ? .4:.90;
    const preferences=host.visibilitySettings?.(),[heroX,heroY]=project(P.fx+.5,P.fy+.5,tallyPlayerElevation()+bodyHeight);
    const focus=(preferences?.transparency??.8)>0?{x:heroX-snapX,y:heroY-snapY,r:preferences?.radius??32,
      worldX:P.fx+.5,worldY:P.fy+.5,depth:P.fx+P.fy+1,transparency:preferences?.transparency??.8}:null;
    // While watching, a foreground tree should reveal the combatants just
    // as it reveals the player. Preserve the player's visibility settings.
    const ringFocus=focus&&map===world&&typeof pilgrimageWatch!=='undefined'&&pilgrimageWatch
      ? pilgrimageWatch.match.actors.map(e=>{
        const [x,y]=project(e.fx+.5,e.fy+.5,regionalElevation(map,e.fx,e.fy)+.9);
        return {...focus,x,y,depth:e.fx+e.fy+1};
      }) : null;
    tallyView={weight,a,b,c,d,snapX,snapY,screen,project,projectX,unproject,focus,ringFocus,
      passageGuides:preferences?.passageGuides!==false,bounds:[
      Math.max(0,Math.floor(Math.min(...xs))-1),Math.max(0,Math.floor(Math.min(...ys))-1),
      Math.min(map.w-1,Math.ceil(Math.max(...xs))+1),Math.min(map.h-1,Math.ceil(Math.max(...ys))+1)
    ]};
  }
  // For the overworld x-y runs horizontally and x+y vertically. Work in
  // tile units throughout. Leave tall layers on the wider camera bounds.
  function surfaceWindow(view,width,height){
    const [x,y]=view.project(0,0);
    const pad=2;
    const left=(-x-pad)/T,right=(width-x+pad)/T;
    const top=2*(-y-pad)/T,bottom=2*(height-y+pad)/T;
    return {
      first:row=>Math.ceil(Math.max(left+row-1,top-row-2)),
      last:row=>Math.floor(Math.min(right+row+1,bottom-row)),
      intersects:(col,row,n)=>col-row+n>=left && col-row-n<=right &&
        col+row+2*n>=top && col+row<=bottom
    };
  }
  function sceneGroundPoint(x,y,z=0) {
    if(tallyView)return tallyView.project(x,y,z);
    return [x*T-cam.x,y*T-cam.y-z*TALLY_METRE];
  }
  function projectGround(x,y,elevation) {
    if(elevation!=null)return sceneGroundPoint(x,y,elevation).map(v=>v*zoom);
    if(!tallyView)return sceneGroundPoint(x,y,venueLift()/TALLY_METRE).map(v=>v*zoom);
    const surface=map===world&&!P?.venueFloor;
    const cell=surface&&Math.floor(y)*world.w+Math.floor(x);
    const underBridge=surface&&(P.underBridge&&world.bridgePassages.get(cell)===P.underBridge||
      (P.boatId||onWaterLevel())&&world.bridgeWater?.has(cell));
    if(underBridge)return sceneGroundPoint(x,y).map(v=>v*zoom);
    const grade=surface?regionalElevation(map,x-.5,y-.5):tallyPlayerElevation();
    return sceneGroundPoint(x,y,grade).map(v=>v*zoom);
  }
  function projectHeading(dx,dy) {
    const vx=(tallyView?.a??1)*dx+(tallyView?.c||0)*dy,vy=(tallyView?.b||0)*dx+(tallyView?.d??1)*dy;
    const n=Math.hypot(vx,vy)||1;
    return [vx/n,vy/n];
  }
  function tallyFacing(direction) {
    if(!tallyView)return direction;
    const [dx,dy]=DIRV[Object.keys(FACING_D8)[direction]];
    const [sx,sy]=projectHeading(dx,dy);
    return (Math.round(Math.atan2(-sx,sy)/(Math.PI/4))+8)%8;
  }
  function tallyControlDirection(direction) {
    if(!tallyView||!direction)return direction;
    // Pick the physical heading whose visible motion agrees with the stick.
    let best=direction,score=-Infinity;
    for(const axis of JOYSTICK_DIRECTIONS){
      const [x,y]=projectHeading(...axis),dot=x*direction[0]+y*direction[1];
      if(dot>score){best=axis;score=dot;}
    }
    return best;
  }
  function tallyGroundTransform(g,left,top) {
    const [x,y]=tallyView.project(left/T,top/T);
    g.transform(tallyView.a,tallyView.b,tallyView.c,tallyView.d,x,y);
  }
  function tallyGroundTap(px,py){
    if(tallyView){
      // Match projectWater even where the bed slopes below the swimmer.
      if(map===world&&P.swim&&!P.venueFloor)return tallyView.unproject(px/zoom,py/zoom,0);
      const at=tallyView.unproject(px/zoom,py/zoom,tallyPlayerElevation());
      if(map!==world||P.venueFloor||P.boatId||P.underBridge||
          onWaterLevel()&&world.steppedBridgeWater?.has(Math.floor(at[1])*world.w+Math.floor(at[0])))return at;
      const elevations=new Set([0,tallyPlayerElevation()]);
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)
        elevations.add(regionalCellGrade(map,at[0]-.5+dx,at[1]-.5+dy));
      let best=at,score=-Infinity;
      for(const z of elevations){
        const q=tallyView.unproject(px/zoom,py/zoom,z),x=q[0]-.5,y=q[1]-.5;
        if(Math.abs(regionalElevation(map,x,y)-z)>.16)continue;
        const i=Math.round(x)+Math.round(y)*map.w;
        if(map.solid[i]||map.t[i]===4)continue;
        if(z>score){score=z;best=q;}
      }
      return best;
    }
    return [(cam.x+px/zoom)/T,(cam.y+py/zoom+venueLift())/T];
  }
  function tallyPointInFace(x,y,points){
    let hit=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];
      if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;
    }
    return hit;
  }
  function tallySignCovered(sign,x,y){
    const left=cam.x,top=cam.y;
    for(let i=tallyLayers.length-1;i>=0;i--){
      const layer=tallyLayers[i];
      if(layer[0]<=sign.depth)break;
      if(layer.tallyFacade===sign.facade)continue;
      if(layer[1]){
        if(serviceLayerCovers(layer,left+x,top+y))return true;
      }else if(typeof layer[2]==='function'){
        const box=layer.tallyBox;
        if(box&&(x<box[0]||y<box[1]||x>box[2]||y>box[3]))continue;
        tallyHitSample ||= mk(1,1).getContext('2d',{willReadFrequently:true});
        tallyHitSample.setTransform(1,0,0,1,0,0);tallyHitSample.clearRect(0,0,1,1);
        tallyHitSample.save();tallyHitSample.translate(.5-x,.5-y);layer[2](tallyHitSample);tallyHitSample.restore();
        if(tallyHitSample.getImageData(0,0,1,1).data[3]>160)return true;
      }
    }
    return false;
  }
  const TALLY_SIGN_REACH=22;
  function tallyInspectSign(px,py,direct=true){
    if(!tallyView)return inspectServiceSign(px,py,direct);
    const x=px/zoom,y=py/zoom;
    for(const s of tallySignFaces){
      const face=tallyPointInFace(x,y,s.polygon);
      if(face!==direct)continue;
      const center=s.polygon.reduce(([cx,cy],[xx,yy])=>[cx+xx/s.polygon.length,cy+yy/s.polygon.length],[0,0]);
      if(!face){
        if(Math.hypot(x-center[0],y-center[1])>TALLY_SIGN_REACH/zoom)continue;
        if(s.doorFaces?.some(d=>tallyPointInFace(x,y,d.polygon)))continue;
      }
      if(tallySignCovered(s,face?x:center[0],face?y:center[1])||!face&&tallySignCovered(s,x,y))continue;
      const p=cartographyCatalogue().find(p=>p.kind==='service'&&p.building===s.facade);
      if(p&&host.inspectService){host.inspectService(ServicePlaces.inspect(p));return true;}
    }
    return false;
  }
  function tallyLabelY(x,y,width,scale){
    if(!tallyView)return serviceLabelY(x,y,width,scale);
    for(const sign of tallySignFaces){
      const xs=sign.polygon.map(p=>p[0]*scale),ys=sign.polygon.map(p=>p[1]*scale);
      const top=Math.min(...ys);
      if(x+width/2>Math.min(...xs)&&x-width/2<Math.max(...xs)&&y+3*dpr>top&&y-12*dpr<Math.max(...ys))
        y=top-4*dpr;
    }
    return y;
  }
  function tallyMeasuredDoors(planId){
    return tallyDoorFaces.filter(d=>d.planId===planId).map(d=>({...d,polygon:d.polygon.map(q=>q.map(v=>v*zoom))}));
  }
  function tallyMeasuredSign(id){
    const s=tallySignFaces.find(s=>s.serviceId===id||s.facade?.serviceId===id);
    return s?s.polygon.map(q=>q.map(v=>v*zoom)):null;
  }
  function tallyEffectPoint(x,y,heightPixels,left,top) {
    return tallyView?tallyView.project(x+.5,y+.5,(map===world&&!P.venueFloor?regionalElevation(map,x,y):tallyPlayerElevation())+heightPixels/TALLY_METRE):[x*T+8-left,y*T+8-top-heightPixels];
  }
  // Billboard geometry keeps its vertical axis while its support follows the ground plane.
  function tallyLayer(layer,groundX,groundY,footX,footY,z,scale,depthBias=0) {
    const [sx,sy]=tallyView.project(groundX,groundY,z);
    const left=cam.x,top=cam.y;
    layer[2]=left+sx+(layer[2]-footX)*scale;
    layer[3]=top+sy+(layer[3]-footY)*scale;
    layer[5]=(layer[5]||1)*scale;
    if(layer.drawnHeight!=null)layer.drawnHeight*=scale;
    layer[0]=groundX+groundY+depthBias;
  }
  function lessonLunge(e) {
    const frame=lessonFrame, pose=e.attack, now=performance.now();
    if (!frame || frame.actors[frame.attacking]!==e || !pose || pose.until<=now) return [0,0];
    const opponent=frame.actors[1-frame.attacking];
    const phase=Math.max(0,1-(pose.until-now)/pose.duration);
    const push=phase<.55 ? phase/.55 : (1-phase)/.45;
    const reach=.58*push*push;
    return [(opponent.fx-e.fx)*reach,(opponent.fy-e.fy)*reach];
  }
  function tallyActorLayers(e,list,start,me,legacyLift,now) {
    const estate=!me&&tallyView.householdWindows?householdActorHome(e):null;
    const grade=map===world?regionalElevation(map,e.fx,e.fy):0;
    const height=e.venueFloor?tallyElevation(e.venueFloor):estate?.householdEntry?.deck||0;
    const z=me?tallyPlayerElevation():grade+height;
    const x=e.pool?.x??e.fx+(e.ax||0)+.5,y=e.pool?.y??e.fy+(e.ay||0)+.5;
    const drill=!me&&e.spar&&e.dojoDrill;
    const partner=drill&&(e===drill.attacker?drill.defender:drill.attacker);
    const stance=.235+(dojoDrillPose(e,now)?.push||0);
    const [dx,dy]=partner&&!e.busy&&!partner.busy&&!(e.attack?.until>now)&&!(e.react?.until>now)
      ? [(partner.fx-e.fx)*stance,(partner.fy-e.fy)*stance]
      : lessonLunge(e);
    const groundX=x+dx,groundY=y+dy;
    const oldX=x*T,oldY=e.pool?y*T:(e.fy+(e.ay||0))*T+15-legacyLift;
    const scale=e.npcLook||me ? 1+(TALLY_ADULT_SCALE-1)*tallyView.weight : e.kind==='fieldcat'?.45:1;
    const upper=me?revealedVenue():e.venueFloor;
    const deckOrder=upper?.type==='estate'?200:0;
    for(let i=start;i<list.length;i++){
      const layer=list[i];
      tallyLayer(layer,groundX,groundY,oldX,oldY,z,scale,deckOrder+(i-start)*.0001);
      // Remove only the terrain correction, leaving pose offsets and depth intact.
      if(me){
        layer[2]-=tallyView.snapX;
        layer[3]-=tallyView.snapY;
        // The last sprite blit must also round in the player's screen space.
        layer.playerScreen=tallyView.screen;
      }
    }
    const [sx,sy]=tallyView.project(groundX,groundY,z);
    const left=cam.x,top=cam.y;
    if (!me && e.venueSeated && !e.dead && e.tx == null) {
      const cell=e.y*world.w+e.x;
      const building = upper?.building || world.venueRoofs.get(cell) || world.landmarkCells.get(cell);
      if (building?.enter && !building.home && (upper || e.venueId === building.plan.id)) {
        const direction = tallyFacing(FACING_D8[e.venueActivity || e.dir] ?? 0);
        const chair = tallyChair(direction);
        if (chair) {
          const width = 13*scale, height = 18*scale;
          const x = left+sx-width*chair.anchor, y = top+sy-height+1.5*scale;
          const order = groundX+groundY;
          const add = (image,bias)=>{
            const layer = [order+bias,image,x,y,false,width/lw(image),0,1];
            layer.drawnHeight = height;
            list.push(layer);
          };
          if (!chair.rear) add(chair.image,-.002);
          add(chair.foreground,.002);
        }
      }
    }
    if(e.tradeRole)tradeDisplay(e,list,groundX,groundY,z,scale,now);
    if(e.tradeGuide){
      const sign=serviceSign('carpenter',1,'tools');
      streetPlaque(list,groundX+groundY+.04,sign,sx,sy-27,.5);
    }
    householdWindowActor(e,list,start,estate);
    const r=e.rendered;
    if(r){
      for(const key of ['headX','leftX','rightX','left','right'])if(Number.isFinite(r[key]))r[key]=left+sx+(r[key]-oldX)*scale;
      for(const key of ['headY','topY','bottomY','bottom'])if(Number.isFinite(r[key]))r[key]=top+sy+(r[key]-oldY)*scale;
    }
    if(e.obj?.c){
      const s=e.objectScale||1,w=lw(e.obj.c)*s,h=lh(e.obj.c)*s;
      const x=left+sx-e.obj.ax*s,y=top+sy-e.obj.ay*s+1;
      e.rendered={headX:x+w/2,topY:y,left:x,right:x+w,bottom:y+h};
    }
  }
  function tallyStreetLayer(list,kind,box,entity){
    const [x,y,w,h]=box,pr=tallyView.project;
    if(kind)list.push([x+y+(w+h)/2,null,g=>tallyStreetFitting(g,pr,kind,...box)]);
    if(entity){
      const a=pr(x,y,.95),b=pr(x+w,y,.95),c=pr(x+w,y+h),d=pr(x,y+h,.95);
      const polygon=[a,b,pr(x+w,y),c,pr(x,y+h),d];
      const left=cam.x,top=cam.y;
      entity.rendered={headX:left+(a[0]+c[0])/2,topY:top+a[1],polygon};
    }
  }
  function tallySceneryLayers(list){
    for(const layer of list){
      if(!layer[1])continue;
      const width=lw(layer[1])*(layer[5]||1),x=layer[2]+width/2,y=layer[0];
      if(layer.rockContact){
        if(layer.rockFloor)continue;
        // Keep the surveyed base on grade. Sort the relief at the near
        // edge along the player's sightline, even on a long sloping flank.
        const [rockX,rockY]=layer.rockContact;
        const grade=regionalElevation(map,rockX-.5,rockY-.5);
        tallyLayer(layer,rockX,rockY,rockX*T,rockY*T,grade,1);
        if(layer.footing){
          // The stone on the ground must never cover the actor's body.
          list.push(Object.assign(layer.slice(),{0:-1,rockContact:layer.rockContact,
            drawnHeight:layer.drawnHeight,footing:layer.footing,rockFloor:true}));
          const depth=MountainTerrain.frontDepth(layer.footing,P.fx-P.fy);
          if(Number.isFinite(depth))layer[0]=depth;
        }
        continue;
      }
      const ground=layer.tallyAnchor||[x/T,y/T];
      tallyLayer(layer,ground[0],ground[1],ground[0]*T,layer.tallyFoot??ground[1]*T,0,1);
    }
  }
  function tallyWaterfrontFixture(list,kind,x,y,entity){
    const pr=tallyView.project;
    const shape=TallyportArchitecture.waterfrontFixture(pr,(key,paint)=>list.push([key,null,paint]),
      kind,x+.5,y+.5,entity?.obj?.c);
    if(!entity||!shape)return;
    const [cx,cy]=pr(x+.5,y+.5),[,topY]=pr(x+.5,y+.5,shape.height);
    const left=cam.x,top=cam.y,half=shape.width*T*.52;
    entity.rendered={headX:left+cx,topY:top+topY,left:left+cx-half,right:left+cx+half,bottom:top+cy+T/2};
  }
  // Build guides from the openings used by movement. Keep local positions
  // across frames, but project them again at the current floor and camera.
  const passagePlans=new WeakMap();
  function passagePlan(room){
    if(passagePlans.has(room))return passagePlans.get(room);
    const exits=[],links=[];
    const span=(a,b,inset=0)=>({
      x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,
      dx:(b[0]-a[0])*(.5-inset),dy:(b[1]-a[1])*(.5-inset)
    });
    const plan=room.plan;
    if(room.measuredLevel){
      for(const edge of room.foundation.edges)if(edge.door&&!edge.locked)
        exits.push(span(edge.a,edge.b));
      for(const {x,y,side} of room.measuredLevel.links){
        const east=side==='E',u=east?0:1,v=1-u;
        // Links into an open court or beyond a curved wall have no dividing wall.
        if(!Buildings.walkable(plan,x,y)||!Buildings.walkable(plan,x-v,y-u))continue;
        links.push(span([x,y],[x+u,y+v],1/6));
      }
    }else{
      const home=room.home||room.household;
      const shape=home?null:regionalShape(room);
      if(room.walkInEstate){
        const {left,right,sill}=householdSill(room);
        exits.push(span([left-room.x,sill-room.y],[right-room.x,sill-room.y]));
      }
      for(const bay of shape?.bays||[]){
        if(bay.door&&!bay.door.locked)exits.push(span(bay.a,bay.b,bay.surveyed?.065:.16));
        else if(bay.passage)links.push(span(bay.a,bay.b,bay.passage));
      }
      // A break in a solid partition has walls on opposite sides and
      // walkable floor on both approaches. Do not mark a gap between props.
      const wall=(x,y)=>home?x>0&&y>0&&x<room.w-1&&y<room.h-1&&plan.tiles[y*room.w+x]===Buildings.WALL:
        shape.partitionCells.has(y*room.w+x);
      for(let y=1;y<room.h-1;y++)for(let x=1;x<room.w-1;x++){
        if(!Buildings.walkable(plan,x,y))continue;
        for(const u of [1,0]){
          const v=1-u;
          if(wall(x-u,y-v)&&wall(x+u,y+v)&&
            Buildings.walkable(plan,x-v,y-u)&&Buildings.walkable(plan,x+v,y+u))
            links.push({x:x+.5,y:y+.5,dx:.42*u,dy:.42*v});
        }
      }
    }
    const result={exits,links};
    passagePlans.set(room,result);
    return result;
  }

  function passageStroke(g,points,alpha){
    g.save();
    g.globalAlpha*=alpha;
    g.lineCap='round';g.lineJoin='round';
    g.beginPath();
    for(const [i,p] of points.entries())i?g.lineTo(...p):g.moveTo(...p);
    // Narrow highlight on a dark rim keeps the line legible on pale stone.
    g.lineWidth=3.6;g.strokeStyle='rgba(21,239,129,.24)';g.stroke();
    g.lineWidth=2.0;g.strokeStyle='#075432';g.stroke();
    g.lineWidth=1.1;g.strokeStyle='#53ff9d';g.stroke();
    g.restore();
  }

  function tallyPassages(list,measured,regional,parcels,level){
    const playerX=P.fx+.5,playerY=P.fy+.5;
    const here=level?.building||P.venueSteps?.building||parcels.find(b=>b.enter&&b.inside);
    const show=b=>{
      if(!b.enter||!b.plan||b.locked||b.home&&!b.walkInEstate||here&&here!==b)return;
      if(!here&&(playerX<b.x-3||playerY<b.y-3||playerX>b.x+b.w+3||playerY>b.y+b.h+3))return;
      const room=level?venueRoom(level).blds[0]:b;
      const {exits,links}=passagePlan(room);
      const z=(b.regionalRise||0)+(level?tallyElevation(level):b.householdEntry?.deck||0);
      const add=(x,y,dx,dy,direction=0)=>{
        const dist=Math.hypot(playerX-x,playerY-y);
        if(!here&&dist>=3)return;
        const alpha=(.64+.36*clamp(1-dist/3,0,1))*(here?1:Math.min(1,3-dist));
        const at=(u,v)=>tallyView.project(u,v,z+.035);
        const points=[at(x-dx,y-dy),at(x+dx,y+dy)];
        if(direction)points.splice(1,0,at(x,y+.28*direction));
        // The threshold sits on the sill. Give each stair arrow clearance
        // above the landing board, which is sorted separately from the floor.
        const depth=x+y+(level?.type==='estate'?200:0)+(direction?.18:.06);
        const layer=[depth,null,g=>passageStroke(g,points,alpha)];
        layer.tallyFacade=b;
        list.push(layer);
      };
      if(!level)for(const {x,y,dx,dy} of exits)add(b.x+x,b.y+y,dx,dy);
      if(!here)return;
      for(const {x,y,dx,dy} of links){
        const u=dy?.24:0,v=dx?.24:0;
        if(floorSolidHit(room,level,x-u,y-v,x+u,y+v,Movement.radius))continue;
        if(b.home&&!householdCanStand(b.home,level?.floor||0,x+u,y+v,x-u,y-v))continue;
        add(b.x+x,b.y+y,dx,dy);
      }
      // Use the same mouths as manual and tap movement. A cellar runs
      // in the opposite direction. Estate floors can have two flights.
      if(P.venueSteps)return;
      for(const flight of b.estateStairs||world.venues.values()){
        if(flight.building!==b)continue;
        const from=venueStairFrom(flight,level);
        if(!from)continue;
        const [a,e]=venueStairEdges(flight),mouths=venueStairMouths(flight);
        const y=mouths[flight===level?1:0],direction=Math.sign(y-from[1]);
        const x=(a+e+1)/2;
        add(x,y+.5-direction*.4,Math.min(.3,(e-a)*.34),0,direction);
      }
    };
    for(const b of measured)show(b);
    for(const b of regional)show(b);
    for(const b of parcels)if(b.walkInEstate)show(b);
  }

  function tallyBuildings(list,visible,now){
    tallyLayers=list;
    // A near tap can test a sign's centre just outside the viewport. Include
    // touch movement tolerance and the reveal painter's two-unit padding.
    const pad=(TALLY_SIGN_REACH+12)/zoom+2;
    const stripBounds={left:-pad,top:-pad,right:vw+pad,bottom:vh+pad};
    const guide=GUIDE&&!GUIDE.hidden&&!P.venueFloor&&host.walkTarget?.()&&
      Math.hypot(GUIDE.fx-P.fx,GUIDE.fy-P.fy)<6?GUIDE:null;
    let companion=null;
    if(guide&&tallyView.focus){
      const [x,y]=tallyView.project(guide.fx+.5,guide.fy+.5,.9);
      companion={...tallyView.focus,x,y,depth:guide.fx+guide.fy+1};
    }
    for(const facade of visible){
      if(!facade.measured)continue;
      const record=facade.measured,{x,y,w,h}=facade;
      const corners=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(p=>tallyView.project(...p));
      const top=record.levels.filter(l=>l.name!=='Cellar').reduce((sum,l)=>sum+l.height+.25,2.8)*TALLY_METRE;
      if(corners.every(p=>p[0]<-8)||corners.every(p=>p[0]>vw+8)||
        corners.every(p=>p[1]<-8)||corners.every(p=>p[1]-top>vh+8))continue;
      const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
      const box=[Math.min(...xs)-8,Math.min(...ys)-top,Math.max(...xs)+8,Math.max(...ys)+8];
      const lessonCut = lessonFrame?.building === facade;
      const occupied=lessonCut||buildingContainsPlayer(facade)||revealedVenue()?.building===facade;
      const layer=occupied?revealedVenue()?.floor||0:0;
      venueDoors(facade,[],true);
      const hits=tallyArchitectureLayers({building:record,level:layer>0?'Upper':layer<0?'Cellar':'Ground',occupied,lessonCut,companion,playerFocus:tallyView.focus,
        project:tallyView.project,stripBounds,add:(depth,paint)=>{
          const item=[depth,null,paint];item.tallyFacade=facade;item.tallyBox=box;list.push(item);
        },player:{x:P.fx+.5,y:P.fy+.5,z:tallyPlayerElevation()},visibility:host.visibilitySettings?.(),now,facade});
      for(const [index,door] of (hits?.doors||[]).entries())
        tallyDoorFaces.push({...door,index,planId:facade.plan.id});
      if(!occupied)for(const sign of hits?.signs||[]){
        tallySignFaces.push({...sign,doorFaces:hits.doors,facade});
      }
    }
  }
