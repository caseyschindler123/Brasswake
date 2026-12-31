// Combat owns the clock and hit decisions. Cues retain only an action id, geometry
// and phase data. Each atlas cell is already cropped, isolated and ready to paint.
const CombatVisuals = (() => {
  const sheet='ability-fx/actions.webp', stride=104, cols=16;
  const FLAME=125, MOTION=141, RING=205, SKY=213, METEOR=217, ICE=221, ROOT=225,
    STORM=229, CONE=233, ACCENT=237, BURST=253, DUST=258;
  const actions=new Map(), profile=id=>actions.get(id)||null;
  // Each spell has five paintings. Order here follows the packed art, never the
  // order of the spellbook. The hold is visual only, after a real landed event.
  const spells=[
    ['fireball',.55],['ice-lance',.46],['lightning-bolt',.42],['poison',.94],['sunlance',.72],
    ['frost-dart',.55],['gust',.42],['magic-barrage',.28],['chain-lightning',.47],['meteor',.94],
    ['life-drain',.66],['mana-siphon',.52],['unwrite',.72],['crystal-shard',.55],['rewrite',.90],
    ['flame-touch',.55],['poison-cloud',2.15],['scorch',.54],['blizzard',.98],['force-wave',.77],
    ['healing',1.05],['ward',1.45],['entangle',1.36],['regeneration',1.85],['blink',.48]
  ];
  spells.forEach(([kind,hold],i)=>actions.set('magery.'+kind,{kind,hold,cell:i*5,magic:true}));
  actions.set('basic.magery',{kind:'spark',cell:10,hold:.26,magic:true,basic:true});
  for(const group of ['swords','axes','fencing','maces','archery'])
    actions.set('basic.'+group,{kind:'basic',basic:true,hold:.19});
  function set(group,first,entries){
    entries.split(' ').forEach((entry,i)=>{
      const [key,kind='arrow']=entry.split('/');
      const hold=({guard:.8,counter:.8,mirror:.8,steps:.64,step:.64,spin:.63,double:.55,beat:.55,
        repeat:.55,throw:.6,impale:.6,low:.43,rend:.54})[kind]||.49;
      actions.set(key==='backstab'?key:group+'.'+key,{kind,hold,cell:first+i});
    });
  }
  set('swords',0,'cross-cut/swipe cleave/sweep guard-break/break hamstring/low pommel-strike/spark iron-guard/guard long-cut/drive armor-shear/shards kingsfall/fall rending-cut/rend final-stroke/finish');
  set('fencing',11,'stop-thrust/thrust drawn-point/draw bind/bind impale/impale riposte/counter passata/drive disengage/swerve mirror-riposte/mirror needle-point/thrust beat-and-thrust/beat redouble/repeat');
  set('axes',22,'split/split hook/hook axe-hurl/throw breach/break whirlwind/spin rift/quake hew/cleave fell/fall overrun/drive sunder/break');
  set('maces',32,'knock/burst ring-out/ring crack/fracture earthshock/quake set-guard/guard low-blow/low battering-ram/drive crush/fall aftershock/quake judgment/fall');
  set('theft',42,'backstab/double quiet-step/steps pocket-sand/sand cut-and-run/swerve false-footfall/step hooked-blade/hook');
  set('archery',48,'true-shot pinning-shot bodkin volley broadhead knee-shot split-fletch full-draw gale-shot far-shot siege-shot');

  function cue(phase,actor,target,def) {
    if(!actor||!def)return null;
    const from=actor,to=target||actor,art=profile(def.id);
    if(![from.x,from.y,to.x,to.y].every(Number.isFinite))return null;
    const magic=def.discipline==='magery',hurl=def.effect==='hurl',arrow=def.discipline==='archery';
    const arc=def.shape==='arc'||def.shape==='ring'||def.effect==='lunge';
    if(!art && !magic&&!arc&&!hurl&&!arrow&&def.effect!=='backstab')return null;
    // These two non-damaging actions only release. Neither receives a hit.
    if(phase==='flight'&&(art?.kind==='step'||art?.kind==='sand'))phase='impact';
    const d=phase==='cast'?def.cast:phase==='flight'?def.travel:
      def.retrieval?.22:def.secondary?.24:art?.hold||(arc?.38:.30);
    if(!(d>0)||!Number.isFinite(d))return null;
    return {paintedCue:true,phase,t:0,d,x:from.x,y:from.y,tx:to.x,ty:to.y,
      magic,hurl,arrow,shape:def.shape,element:def.element,action:def.id,axe:def.discipline==='axes',
      secondary:!!def.secondary,tick:!!def.tick,retrieval:!!def.retrieval};
  }
  const send=phase=>(_s,a,b,def)=>{
    const c=cue(phase,a,b,def);
    if(c&&typeof Scene!=='undefined')Scene.FX?.painted?.(c,def.weapon,def);
  };
  const cap=v=>Math.min(1,Math.max(0,v)),rise=v=>1-(1-cap(v))**2,fade=v=>cap(3.6*(1-v));
  const mix=(a,b,t)=>a+(b-a)*t;

  // The last row also carries four horizontal shafts, one axe and one rapier.
  // No per-frame canvas extraction, filters, inventory images or rotated copies.
  function layer(g,atlas,sx,sy,sw,sh,x,y,w,h,angle,alpha,mode,pivot=.5,flip=false){
    if(!(alpha>.002&&w>0&&h>0))return;
    g.save();g.translate(x,y);if(angle)g.rotate(angle);
    if(flip)g.scale(-1,1);
    g.globalCompositeOperation=mode;g.globalAlpha*=cap(alpha);
    g.imageSmoothingEnabled=true;
    g.drawImage(atlas,sx,sy,sw,sh,-w*pivot,-h*.5,w,h);
    g.restore();
  }
  function paint(g,atlas,n,x,y,w,h,angle=0,alpha=1,mode='screen',pivot=.5){
    layer(g,atlas,n%cols*stride+2,Math.floor(n/cols)*stride+2,stride-4,stride-4,
      x,y,w,h,angle,alpha,mode,pivot);
  }
  function blend(g,atlas,n,x,y,w,h,angle,alpha,pivot){
    const i=Math.floor(n),v=n-i;
    paint(g,atlas,i,x,y,w,h,angle,alpha*(1-v),'screen',pivot);
    if(v>.002)paint(g,atlas,i+1,x,y,w,h,angle,alpha*v,'screen',pivot);
  }
  function shaft(g,atlas,row,x,y,angle,length,alpha=1){
    layer(g,atlas,(7+2*(row%2))*stride+4,16*stride+6+50*Math.floor(row/2),200,38,
      x,y,length,length*.188,angle,alpha,'source-over',.959);
  }
  function draw(g,atlas,s,u,a,b,reduced,heading){
    const art=profile(s.action);
    if(!atlas||!art)return false;
    const [ax,ay]=a,[bx,by]=b,x=bx-ax,y=by-ay,dist=Math.hypot(x,y);
    const dx=dist?x/dist:heading[0],dy=dist?y/dist:heading[1],angle=Math.atan2(dy,dx);
    u=cap(u);
    const frame={g,atlas,s,art,u,ax,ay,bx,by,dx,dy,angle,dist,reduced};
    if(art.magic)spell(frame);
    else if(s.arrow)arrow(frame);
    else if(s.hurl)thrown(frame);
    else melee(frame);
    return true;
  }
  function imprint({g,atlas,reduced},n,x,y,w,h,angle,alpha){
    paint(g,atlas,MOTION+n,x,y,w,h,angle,.88*alpha,'source-over');
    if(!reduced)paint(g,atlas,MOTION+n,x,y,w,h,angle,.47*alpha);
  }
  function dust({g,atlas,reduced},x,y,u,size=1){
    if(reduced||u<0||u>=1)return;
    const r=(12+23*Math.sqrt(u))*size;
    paint(g,atlas,DUST+Math.floor(5*u),x,y-u*2,r,r*.53,0,.57*(1-u));
  }
  function burst({g,atlas},x,y,u,size=1){
    if(u<0||u>=1)return;
    const r=(12+20*Math.sqrt(u))*size;
    paint(g,atlas,BURST+Math.floor(5*u),x,y,r,r*.86,0,.72*(1-u));
  }
  function arrow(f){
    const {g,atlas,s,art,u,ax,ay,bx,by,dx,dy,dist,reduced}=f;
    const n=art.cell,heavy=n===58,row=n===50||n===53?1:n===52||n===54?2:heavy||n===56?3:0;
    const v=s.phase==='flight'?u:1,travel=Math.min(10.6,dist*.65);
    const sx=ax+dx*travel,sy=ay-14+dy*travel;
    if(s.phase==='cast'){imprint(f,n,sx,sy,17,21,f.angle,.69*u);return;}
    const count=n===51&&!reduced?3:1;
    for(let i=0;i<count;i++){
      const spread=count===3?(i-1)*7:0;
      const tx=bx-dy*spread,ty=by-(n===53?4:8)+dx*spread;
      const theta=Math.atan2(ty-sy,tx-sx),x=mix(sx,tx,v),y=mix(sy,ty,v);
      if(!art.basic&&v<1&&!reduced)imprint(f,n===56||n===57?n:60,x-10*Math.cos(theta),
        y-10*Math.sin(theta),13,7,theta,.53*Math.sin(v*Math.PI));
      if(!s.secondary)shaft(g,atlas,row,x,y,theta,heavy?11.55:10.6,v<1?1:cap((.21-u*s.d)/.12));
    }
    if(s.phase==='impact'&&!art.basic){
      const r=(heavy?39:28)*(.67+.51*rise(u));
      const advance=[49,50,52,54].includes(n)?.28:n===48||n===57?-.35:0;
      imprint(f,n,bx+dx*r*advance,by-8+dy*r*advance+(n===53?5:0),r,r*.82,f.angle,1-u*u);
      burst(f,bx,by-8,u*2,.68);
      if(heavy||n===53)dust(f,bx,by,u);
    }
  }
  function thrown(f){
    const {g,atlas,s,art,u,ax,ay,bx,by,dx,dy,angle,dist,reduced}=f;
    const axe=s.axe,fly=s.phase==='flight',v=fly?u:1;
    if(s.retrieval)burst(f,bx-3*dx,by-7-3*dy,u,.69);
    const spin=fly&&!reduced?(v-1)*2*Math.PI:0;
    const launch=Math.min(axe?3:9,dist*.5),pull=s.retrieval?rise(u):0;
    const x=mix(ax+dx*launch,bx-dx*(1+pull*7),v);
    const y=mix(ay-(axe?17:12)+dy*launch,by-8-dy*(1+pull*7)-2*pull,v)-(axe&&!reduced?4*Math.sin(v*Math.PI):0);
    // Both weapons are centred on their painted shafts. Freeze the final
    // angle immediately on contact. A real retrieval supersedes this hold.
    if(fly&&!reduced)imprint(f,art.cell,x-4*dx,y-4*dy,17,14,angle+spin,.72*Math.sin(v*Math.PI));
    const h=axe?11.4:12.2,w=axe?2.54:1.6,tip=axe?1:5;
    const right=dx>=0,bearing=angle+(axe?(right?.12:-Math.PI-.12):Math.PI/2)+spin;
    // Place the cutting edge at contact. Both east and west leave the haft
    // hanging below the head. Paint the prop last so sparks never hide it.
    const cx=x-tip*dx-(axe?dy*2.7*(right?1:-1):0),cy=y-tip*dy+(axe?Math.abs(dx)*2.7:0);
    if(!fly){
      burst(f,x,y,u*2,.82);
      imprint(f,art.cell,x-4*dx,y-4*dy,20,18,angle,.64*cap(1-2*u));
      dust(f,ax,ay,u-.13);
    }
    layer(g,atlas,11*stride+(axe?4:36),16*stride+3,axe?22:12,98,
      cx,cy,w,h,bearing,fly?1:fade(u),'source-over',.5,axe&&right);
  }
  function melee(f){
    const {g,atlas,s,art,u,ax,ay,bx,by,dx,dy,angle,reduced}=f;
    const {cell:n,kind}=art,x=bx-2*dx,y=by-8-2*dy,alpha=1-u**1.55;
    if(art.basic||s.secondary){burst(f,bx,by-7,u,art.basic?.47:.7);return;}
    // A cut has already connected. Keep the bearing and blade registration
    // fixed. Any later motion is a second thrust, dust or a radial pressure wave.
    const mark=(X,Y,w,h,r=angle,a=alpha)=>imprint(f,n,X,Y,w,h,r,a);
    const accent=(row,w,h,r=angle,power=.86)=>{
      if(!reduced)blend(g,atlas,ACCENT+row*4+3*rise(u),x,y,w,h,r,power*fade(u));
    };
    switch(kind){
      case 'swipe':
        mark(x,y,32,30);accent(2,26,22,angle+1.25,.76);break;
      case 'sweep':case 'cleave':
        mark(x,y,40,kind==='sweep'?29:34,angle+.15);
        if(kind==='cleave')dust(f,bx,by,u);break;
      case 'spin':{
        const w=26+35*rise(u*3);
        mark(ax,ay-7,w,w*.55,.27,fade(u));
        if(!reduced)mark(ax,ay-6,54,28,Math.PI+.24,.84*Math.sin(u*Math.PI));
        dust(f,ax,ay,u,1.55);break;
      }
      case 'fall':case 'finish':case 'split':
        mark(x,y-3,31,39,0);
        if(n===8||n===41)accent(3,33,37,0,.94);
        if(n===29)accent(1,21,22,angle-.6,.77);
        if(kind==='finish')imprint(f,51,x,y,32,33,0,.77*alpha);
        dust(f,bx,by,u);break;
      case 'rend':
        mark(x,y,30,23,angle,.64*alpha);accent(1,32,30);break;
      case 'low':
        mark(x,y+5,34,19,angle-.15);
        if(n===3)accent(1,23,13,angle+.48,.74);
        dust(f,bx,by,u,.7);break;
      case 'guard':case 'mirror':case 'counter':
        mark(ax,ay-10,24+12*rise(u*3),29+5*rise(u*3),0,fade(u));
        if(kind!=='guard'&&!reduced)blend(g,atlas,ACCENT+8+u*3,ax+dx*5,ay-9,28,20,angle,.87*fade(u));
        return;
      case 'double':case 'repeat':case 'beat':
        for(let j=0;j<(reduced?1:2);j++){
          const v=cap((u-.29*j)/.71);
          if(u<.29*j)continue;
          mark(x-2*dx+(2-4*j)*dy,y-2*dy+(4*j-2)*dx,29,20,angle+j*.16,1-v*v);
        }
        if(n===42)accent(1,25,23,angle+.1);
        if(kind==='beat')accent(2,23,20,angle-.4);
        burst(f,x,y,(u-.29)*2.5,.58);break;
      case 'drive':case 'thrust':case 'draw':
        mark(x-8*dx,y-8*dy,41,22);
        if(kind==='draw')accent(1,21,12,angle+.32);
        if(n===11||n===16)accent(2,24,21);
        if(kind==='drive')dust(f,ax,ay,u);
        if(n===30)dust(f,bx,by,u,1.3);
        break;
      case 'ring':case 'quake':case 'fracture':case 'burst':{
        const center=n===35,w=14+rise(u*2)*(center?50:kind==='quake'?37:29);
        const X=center?ax:bx,Y=(center?ay:by)-3;
        mark(X,Y,w,w*.73,0,fade(u));
        if(center||kind==='ring')blend(g,atlas,RING+3*rise(u),X,Y,w*1.21,w*.9,0,.76*alpha);
        if(kind==='fracture')accent(0,24,25,angle+.1,.65);
        dust(f,X,Y+2,u,1.18);return;
      }
      case 'steps':case 'step':
        mark(kind==='step'?bx:ax,(kind==='step'?by:ay)-1,35,23,0,Math.sin(u*Math.PI));return;
      case 'sand':
        mark(x,y-2,29,24,angle-.12);return;
      case 'hook':case 'swerve':
        mark(x-3*dx,y-3*dy,30,27,angle+.22);
        if(kind==='swerve')dust(f,ax,ay,u);break;
      case 'bind':case 'break':case 'shards':
        mark(x,y,13+20*rise(u*2),13+20*rise(u*2));
        if(kind==='bind')accent(2,24,26,angle-.18);
        if(n===7||n===25)accent(0,n===7?29:36,29);
        if(n===31)accent(3,29,36,0,.84);
        break;
      default:mark(x,y,32,29);
    }
    burst(f,x,y,u*2,n>=32&&n<42?.88:.51);
  }
  function spell(f){
    const {g,atlas,s,art,u,ax,ay,bx,by,dx,dy,angle,dist,reduced}=f;
    const k=art.kind,cast=s.phase==='cast',flight=s.phase==='flight',end=!cast&&!flight;
    const vis=end?fade(u):1,riseUp=rise(u),gain=cast?.38+.62*u:vis;
    const sample=(cell,x,y,w,h,alpha=1,rotation=0,pivot=.5)=>
      blend(g,atlas,reduced?Math.round(cell):cell,x,y,w,h,rotation,alpha,pivot);
    const own=(p,x,y,w,h,alpha=1,rotation=0,pivot=.5)=>
      sample(art.cell+Math.min(4,Math.max(0,p)),x,y,w,h,alpha,rotation,pivot);
    const ring=(x,y,w,h,t,a)=>sample(RING+3*cap(t),x,y,w,h,a);
    const X=bx,Y=by-8,hx=ax+dx*Math.min(dist*.65,10.5),hy=ay-14+dy*3.8;
    const large=k==='fireball'||k==='meteor',arc=k==='spark'||k==='lightning-bolt';
    if(s.secondary&&k!=='chain-lightning'){
      own(4,X,Y,18+7*u,19,vis*.8);return;
    }
    // Floor and overhead marks stay upright, even when the camera turns.
    if(k==='force-wave'){
      if(cast){
        const w=39-15*u;
        ring(ax,ay,w,w*.91,(1-.8*u)/3,.45+.49*u);
      }else{
        const v=flight?0:rise(u*1.8),w=mix(45,s.width||112,v),h=mix(34,s.height||64,v);
        ring(ax,ay,w,h,riseUp,vis);
        own(2,ax,ay-1,w*.9,h*.76,.65*cap(1-1.5*u));
        if(!reduced)ring(ax,ay,w*.71,h*.71,riseUp,.54*vis);
      }
      return;
    }
    if(k==='meteor'){
      if(!end){
        sample(METEOR+(cast?.12+.6*u:.72+.28*u),bx,by-5,37,26,cast?.89*cap((u-.15)/.65):.89);
        if(flight){
          const drop=cap((u-.19)/.81),x=bx-16*(1-drop*drop),y=by-49+42*drop*drop;
          own(2+drop,x-3,y-7,52,37,.99,1.209);
          sample(FLAME+10,x,y,15,15,.89);
        }
      }else{
        sample(METEOR+1.25+1.75*riseUp,bx,by-7,47+20*rise(4*u),43,vis);
        own(4,bx,by-8,35+34*rise(3*u),39,.94*cap(1-1.65*u));
        if(!reduced)ring(bx,by+1,64,44,u*2.8,.76*cap(1-1.8*u));
      }
      return;
    }
    if(k==='sunlance'){
      sample(SKY+(cast?.7*u:flight?.7+1.3*u:2+riseUp),bx,by-14,38,60,cast?.75*u:vis);
      if(end)own(4,bx,by-6,29,30,.79*cap(1-2*u));
      return;
    }
    if(k==='blizzard'){
      sample(ICE,bx,by,cast?47:60,cast?24:28,.84*(cast?u:vis));
      if(end){
        sample(ICE+3*riseUp,bx,by-6,54,33,.88*vis);
        own(1.22+1.85*u,bx-3+6*u,by-15+10*u,61,48,.92*vis);
      }
      return;
    }
    if(k==='poison-cloud'||k==='poison'||k==='entangle'){
      const root=k==='entangle',cloud=k==='poison-cloud';
      if(!end){
        sample(root?ROOT:85,bx,by-(root?5:3),root?35:cloud?39:21,root?23:15,cast?cap((u-.24)/.76):1);
      }else if(root){
        const v=cap(u*2.12);
        sample(ROOT+3*rise(v),bx,by-4-5*v,33,13+19*v,.97*vis);
        own(1.3+2.7*u,X,Y,36,33,.78*vis);
      }else if(cloud){
        const v=cap(u*3.8);
        own(1.97*v+1.5*u,bx,by-6,39+18*v,33,.96*vis);
        if(!reduced)own(2.3*v+1.45*u,bx-6+11*u,by-9,43,27,.68*vis);
      }else{
        own(1.05+2.95*u,bx,by-3-9*u,22,26,.88*vis);
        sample(86,bx,by-1,24,14,.72*vis);
      }
      return;
    }
    if(k==='ward'||k==='healing'||k==='regeneration'||k==='blink'){
      if(cast)own(1.05*u,ax,ay-6,22,26,u*.9);
      else if(k==='ward')own(1+rise(4*u)+2*cap((u-.67)*3),ax,ay-11,42,36,.98*vis);
      else if(k==='blink'){
        own(2+2*u,ax,ay-10,30,38,.97*vis);
        if(!reduced&&s.exit)own(3+u,...s.exit,21,36,.78*vis);
      }else{
        const j=k==='regeneration'&&!reduced?u*3%1:u;
        own(1.14+2.64*u,ax,ay-9,32,39,.97*vis);
        if(!reduced)own(1.7+2*j,ax-2+4*j,ay-3-15*j,22,25,.83*vis);
      }
      return;
    }
    if(k==='unwrite'||k==='rewrite'){
      const v=cast?u:flight?1:1-u,w=k==='unwrite'?19+22*v:40-15*v;
      own(!end?v:.5+3.5*u,X,Y,24,27,.85*v);
      own(!end?.95*v:4,X,Y,w,w,!end?.8*v:vis);
      if(end)sample(ACCENT+(k==='unwrite'?3:12),bx,by-11,26,29,.65*vis);
      return;
    }
    if(k==='chain-lightning'){
      if(cast)sample(STORM,bx,by-25,30,41,u*.85);
      else if(s.secondary){
        const x=s.chain?.[0]??ax,y=s.chain?.[1]??ay-8;
        own(2+u,(x+X)/2,(y+Y)/2,1.27*Math.hypot(X-x,Y-y),22,cap(1-u*2),Math.atan2(Y-y,X-x));
        own(4,X,Y,27,28,vis);
      }else{
        sample(STORM+(flight?1+u:2+u),bx,by-18,37,54,flight?1:cap(1-1.5*u));
        if(end)own(4,X,Y,27,28,vis);
      }
      return;
    }
    if(k==='life-drain'||k==='mana-siphon'){
      if(cast)own(u,X,Y,25,24,u*.97);
      else if(flight){
        const blood=k==='life-drain',count=blood||reduced?1:3;
        for(let i=0;i<count;i++){
          const offset=(count===1?0:i-1)*Math.sin(Math.PI*u)*5;
          own(2+u,mix(X,ax,u)-dy*offset,mix(Y,ay-13,u)+dx*offset,blood?41:26,19,.98,angle+Math.PI);
        }
      }else own(4,ax,ay-10,30,31,.86*vis);
      return;
    }
    if(k==='scorch'||k==='flame-touch'||k==='gust'){
      if(cast)sample(k==='gust'?31:FLAME+u*10,hx,hy,11+7*u,14+4*u,.48+.47*u);
      else if(k==='flame-touch')own(1+3*u,X,Y,24,28,vis);
      else if(k==='gust'){
        const v=flight?u:1,x=mix(hx,X,v),y=mix(hy,Y,v);
        own(1.9+v+(end?u:0),x,y,34,24,.96*vis,angle);
        dust(f,x,y+8,end?u:.07);
      }else{
        const w=Math.max(14,dist+10);
        sample(CONE+3*rise(u*1.7),(hx+X)*.5,(hy+Y)*.5,w,.75*w,.98*vis,angle);
        own(1.8+u*2.2,X,Y,33,28,.8*vis);
      }
      return;
    }
    if(cast){
      const p=u*u*(3-2*u),wobble=reduced?1:.96+.045*Math.sin(21*u)+.036*Math.sin(49*u-.9);
      const x=ax+dx*Math.min(dist*.65,6+4.5*p),y=hy+2-p*5,w=(7+13.8*p)*wobble;
      if(k==='fireball')sample(FLAME+u*10.99,x,y,w,w,gain);
      else own(p,x,y,w,w,.52+.46*gain,arc?0:angle);
    }else if(flight){
      const v=u*(.8+.2*u),x=mix(hx,X,v),y=mix(hy,Y,v)-(reduced?0:2.2*Math.sin(Math.PI*v));
      if(arc){
        const t=cap(u*2.5),ex=mix(hx,X,t),ey=mix(hy,Y,t),w=Math.hypot(ex-hx,ey-hy);
        own(2+(reduced?0:Math.floor(u*5)%2),ex,ey,1.12*w,Math.min(35,14+w*.27),
          k==='spark'?.66:.89,Math.atan2(ey-hy,ex-hx),.9);
      }else if(k==='magic-barrage'){
        for(let i=-1;i<=1;i++){
          const h=i*6*Math.sin(Math.PI*v);
          own(2,x-h*dy,y+h*dx,18,14,.91,angle);
        }
      }else{
        const w=Math.min(1.08*dist,((large?33:29)+7*Math.sin(v*Math.PI))*(k==='frost-dart'?.72:1));
        own(2+riseUp,x,y,w,Math.min(w,large?26:23),.97,angle,.84);
      }
    }else{
      const w=(18+25*Math.sqrt(u))*(art.basic?.48:k==='magic-barrage'?.68:1);
      if(k==='fireball'){
        sample(FLAME+12+3*u,X,Y-3*u,w,w,(1-u*u)*.89);
        own(4,X,Y,w*1.28,w*1.06,.48*(1-u*u));
      }else own(4,X,Y-2*u,w,w,.93*(1-u*u));
    }
  }
  // Creature flights already own collision, height, leading and elapsed time.
  // Paint at those positions, including the short approach from a dragon's jaw.
  const creatureCells={fire:0,frost:25,sun:20,storm:10,crystal:65,blizzard:90,rewrite:70,
    spark:50,marsh:15,grave:60,web:110};
  function creature(g,atlas,attack,phase,x,y,theta,u,length=0){
    if(!atlas)return false;
    if(!attack.style&&attack.type==='shot'){
      if(phase!=='flight')return false;
      shaft(g,atlas,0,x,y,theta,10.6);return true;
    }
    const base=creatureCells[attack.style];
    if(base==null)return false;
    const size=attack.burst?32:22;
    if(phase==='cast'){
      const w=size*(.42+.51*u);
      blend(g,atlas,attack.style==='fire'?FLAME+10*u:base+u,x,y,w,w,0,.48+.5*u);
    }else if(phase==='impact'){
      if(attack.type==='line'&&length>0)paint(g,atlas,base+2,x,y,length*1.12,26,theta,1-u,'screen',.91);
      const w=size*(.8+.75*Math.sqrt(u));
      blend(g,atlas,attack.style==='fire'?FLAME+12+3*u:base+4,x,y,w,w,0,1-u*u);
    }else if(attack.type==='mark'){
      blend(g,atlas,base+u,x,y,30,18,0,.83);
    }else if(attack.type==='shot'){
      blend(g,atlas,base+2+u,x,y,size*1.28,size,theta,.98,.81);
    }else return false;
    return true;
  }
  return {sheet,profile,draw,creature,cue,cast:send('cast'),strike:send('flight'),impact:send('impact')};
})();

/* Presentation only: spell Circles retain their existing combat rules. */
const Effects = (() => {
  const SPELLS = [
    { id: 'spark', color: '#8acaff', light: '#f4fbff', pitch: 740 },
    { id: 'frost', color: '#70dded', light: '#e7ffff', pitch: 1300 },
    { id: 'sun', color: '#ffc24e', light: '#fff7cf', pitch: 523 },
    { id: 'storm', color: '#b5a2ff', light: '#f5efff', pitch: 185 },
    { id: 'fire', color: '#ff7938', light: '#ffe5a0', pitch: 110 },
    { id: 'crystal', color: '#db9dff', light: '#fff0ff', pitch: 1568 },
    { id: 'blizzard', color: '#a4d5ff', light: '#ffffff', pitch: 880 },
    { id: 'rewrite', color: '#a58cff', light: '#eee1ff', pitch: 262 }
  ];
  const spell = (circle, rare) => Object.assign({}, SPELLS[Math.max(0, Math.min(7, (Number(circle) || 1) - 1)) | 0], { rare: !!rare });
  const creatureStyles={
    marsh:{id:'frost',color:'#8bc871',light:'#edffbe',pitch:510},
    grave:{id:'sun',color:'#a4cbd3',light:'#f0fcf4',pitch:330},
    web:{id:'rewrite',color:'#c9bfa5',light:'#fff7e0',pitch:420},
  };
  function creatureSpell(id) {
    return creatureStyles[id]||SPELLS.find(style=>style.id===id);
  }
  /* Names include dungeon keepers and later creature packs, not just region-one mobs. */
  function creature(name) {
    const n = String(name || '').toLowerCase();
    if (/archer|crossbow|slinger/.test(n)) return 'bow';
    if (/dragon|wyvern|wyrm|hydra/.test(n)) return 'dragon';
    if (/ghost|wraith|spect|lich|witch|shade|phantom|archivist|wisp/.test(n)) return 'spirit';
    if (/golem|sentinel|armor|armour|automaton|marshal|warden/.test(n)) return 'stone';
    if (/gull|bird|pelican|pheasant|heron|owl|raven|goose|swan|pigeon|partridge|ptarmigan|mallard|peacock|oystercatcher/.test(n)) return 'bird';
    if (/crab|spider|beetle|moth|cricket|scorpion/.test(n)) return 'insect';
    if (/leech|slug|slime|toad|frog|olm|salamander|lizard/.test(n)) return 'wet';
    if (/rat|rabbit|hare|stoat|mole|hedgehog|bat/.test(n)) return 'small';
    if (/wolf|hound|boar|fox|lynx|cat|badger|bear|yeti|terrier|seal|otter|deer|elk|goat|sheep|ram|mouflon/.test(n)) return 'beast';
    return 'swing';
  }
  // Species choose calls independently of the spell/weapon classification above.
  const reactions = new Map();
  for (const [family, ids] of Object.entries({
    rodent: 'b101 a20 a21 a32 d11',
    bird: 'b102 b303 b701 a5 a10 a12 a13 a16 a19 a22 a23 a26 a36 a37 a38 a39',
    shell: 'b103 b203 b503 b504 a31 l10 l11 d12 d42',
    imp: 'b104 b301 b803',
    goblin: 'b201 l17 l18',
    ooze: 'b202 b302 b801 l09 boss4 d82 eel',
    wing: 'b204 b502 a29 k2 d41',
    frog: 'b205 a15',
    ghost: 'b304 b402 b404 b602 b603 b704 l08 boss2 d22 d62',
    fighter: 'b401 l01 l02 l03 l04 l05 l06 l07 boss1',
    canine: 'b403 a4 a33 a40 l21 l24 l29 d51 d71',
    rock: 'b501 b604 b703 l27 k5 d52',
    ghoul: 'b601 l15 boss6 d32',
    ice: 'b702 k6 k7 d61 d72',
    paper: 'b802 b804 l30 l32 boss8',
    rabbit: 'a1 a8 a24',
    deer: 'a2 a35',
    boar: 'a3 a18',
    goat: 'a6 a7 a17 a28',
    seal: 'a09 a14',
    cat: 'a11 l22 boss7',
    reptile: 'a25 a27 a30 d21 croc',
    giant: 'l12 l19 l20 l23 mammoth',
    dragon: 'l13 l14 k4 boss3 leviathan',
    bone: 'l16 k3 d31',
    metal: 'l25 l26 l28 l31 k1 k8 boss5 d81'
  })) for (const id of ids.split(' ')) reactions.set(id, family);

  // A dungeon's loot template can be unrelated to the creature. Prefer its
  // species, then its actual actor artwork, before the surface template.
  const variants = {
    a34: 'a8', pony: 's4', courser: 's4', hart: 'a2', ram: 'a17', elk: 'a35', glasshorn: 'a6',
    'mire-crocodile': 'croc', 'rime-mammoth': 'mammoth', 'flood-eel': 'eel', keelbreaker: 'leviathan',
    'weir-hydra': 'boss3', 'cinder-drake': 'l13', 'ashwing-dragon': 'l14', 'iron-ram': 'l25',
    'iron-mantis': 'b503', 'bookworm': 'b202', 'seal7-1': 'd72', 'seal5-1': 'd52',
    'seal1-1': 'l04', 'seal2-1': 'd22', 'seal4-2': 'l31', 'seal6-1': 'd62', 'seal8-0': 'l32'
  };
  function voiceId(e) {
    if (!e) return null;
    if (e.kind === 'boss' && e.r >= 1 && e.r <= 8) return 'boss' + e.r;
    for (const key of [e.species, e.inst?.art, e.inst?.lk, e.st, e.inst?.tpl, e.tpl, e.sprite]) {
      if (typeof key !== 'string') continue;
      const id = Object.hasOwn(variants, key) ? variants[key] : key;
      if (reactions.has(id) || /^s[1-8]$/.test(id)) return id;
    }
    return null;
  }
  const reaction = e => reactions.get(voiceId(e));
  const living = new Set(['rodent','imp','goblin','wing','frog','canine','rabbit','deer','boar','goat','seal','cat','reptile','dragon']);
  const leavesMark = e => living.has(reaction(e));
  const attackSound = e => voiceId(e) || creature(e?.name);

  function drawMagic(g, s, phase, u) {
    const rare = s.rare ? 1.2 : 1;
    g.save(); g.scale(rare, rare); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = s.color; g.fillStyle = s.color; g.lineWidth = 1.5;
    const line = points => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    const ring = (r, sy) => { g.beginPath(); g.ellipse(0, 0, r, r * (sy || 1), 0, 0, Math.PI * 2); g.stroke(); };
    const shard = (x, y, size) => { g.beginPath(); g.moveTo(x + size, y); g.lineTo(x, y - size * .45); g.lineTo(x - size, y); g.lineTo(x, y + size * .45); g.closePath(); g.fill(); g.strokeStyle = s.light; line([[x - size * .5, y], [x + size * .65, y]]); g.strokeStyle = s.color; };
    if (phase === 'cast') {
      g.globalAlpha *= Math.sin(Math.PI * Math.min(.95, u)) * .8;
      ring(6 + u * 7, .5); if (s.rare) ring(10 + u * 7, .5);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + u; g.fillRect(Math.cos(a) * 11 - .7, Math.sin(a) * 5 - 1 - u * 6, 1.5, 2); }
      g.translate(0, -3); g.scale(.4, .4); drawMagic(g, Object.assign({}, s, { rare: false }), 'flight', u);
      g.restore(); return;
    }
    if (phase === 'impact' || phase === 'fizzle') {
      const miss = phase === 'fizzle'; g.globalAlpha *= (1 - u) * (miss ? .45 : 1);
      g.rotate(u * .4); ring(3 + u * (miss ? 9 : 17), .65);
      for (let i = 0; i < (miss ? 4 : 8); i++) { const a = i * Math.PI / (miss ? 2 : 4), r = 4 + u * 14; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r * .7); g.rotate(a); shard(0, 0, miss ? 1 : 2.5 * (1 - u) + .5); g.restore(); }
      if (miss) { g.restore(); return; }
      g.scale(1 - u * .5, 1 - u * .5);
    }
    /* Distinct silhouettes stay readable at phone scale; no full-screen flashes. */
    switch (s.id) {
      case 'spark':
        g.strokeStyle = s.light; line([[-12, 2], [-5, -4], [-2, 2], [4, -3], [11, 0]]);
        g.strokeStyle = s.color; line([[-7, -5], [-3, -1], [-5, 5]]); break;
      case 'frost':
        shard(2, 0, 10); g.globalAlpha *= .6; line([[-15, -3], [-8, -3]]); line([[-17, 3], [-9, 3]]); break;
      case 'sun':
        g.lineWidth = 4; line([[-15, 0], [11, 0]]); g.strokeStyle = s.light; g.lineWidth = 1.5; line([[-12, 0], [13, 0]]); line([[5, -5], [5, 5]]); break;
      case 'storm':
        g.lineWidth = 2.5; line([[-15, -4], [-7, 3], [-2, -5], [4, 3], [12, 0]]);
        g.strokeStyle = s.light; g.lineWidth = 1; line([[-2, -5], [3, -9], [8, -7]]); line([[-7, 3], [-5, 9], [0, 6]]); break;
      case 'fire':
        g.beginPath(); g.moveTo(-14, -5); g.quadraticCurveTo(1, -9, 11, 0); g.quadraticCurveTo(1, 9, -14, 5); g.lineTo(-7, 0); g.closePath(); g.fill();
        g.fillStyle = s.light; shard(4, 0, 5); for (let i = 0; i < 3; i++) g.fillRect(-14 - i * 4, Math.sin(u * 12 + i) * 5, 1.5, 1.5); break;
      case 'crystal':
        shard(4, 0, 8); shard(-5, -6, 5); shard(-8, 6, 4); break;
      case 'blizzard':
        for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + u * 5, x = Math.cos(a) * 8, y = Math.sin(a) * 6; line([[x - 2, y], [x + 2, y]]); line([[x, y - 2], [x, y + 2]]); }
        g.strokeStyle = s.light; g.beginPath(); g.ellipse(0, 0, 13, 8, 0, u * 4, u * 4 + 4); g.stroke(); break;
      case 'rewrite':
        g.rotate(-u * 3); ring(9, .75); g.strokeStyle = s.light; ring(5, .75);
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.fillRect(Math.cos(a) * 13 - 1, Math.sin(a) * 9 - 1, 3, 2); } break;
    }
    if (s.rare) { g.fillStyle = s.light; for (let i = 0; i < 3; i++) g.fillRect(-8 - i * 4, Math.sin(u * 10 + i * 2) * 9, 1.5, 1.5); }
    g.restore();
  }
  function labelSlot(rows, columns, prior, fits) {
    if (prior && fits(prior.row,prior.column,2)) return prior;
    for (const row of rows) for (const column of columns) {
      if (fits(row,column,6)) return {row,column};
    }
    return null;
  }
  return { labelSlot, spell, creature, voiceId, reaction, leavesMark, attackSound, creatureSpell, drawMagic, spells: () => SPELLS.map((_, i) => spell(i + 1)) };
})();
