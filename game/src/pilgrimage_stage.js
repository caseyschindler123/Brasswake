// A paused story has one camera, one clock and no access to world simulation.
const PilgrimageStage=(()=>{
  const {clamp,ease,sample}=PilgrimagePerformance;
  const tau=2*Math.PI;
  const images=new Map();
  function texture(path){
    if(!images.has(path)){
      const image=new Image();image.src='art/'+path;images.set(path,image);
    }
    const image=images.get(path);
    return image.naturalWidth?image:null;
  }
  function paint(g){
    const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    const oval=(x,y,w,h,c)=>{
      g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=c;g.fill();
    };
    function line(c,w,...xy){
      g.beginPath();g.moveTo(xy[0],xy[1]);
      for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
      g.lineWidth=w;g.strokeStyle=c;g.stroke();
    }
    function rope(x,y,u,v,slack){
      for(const [color,width] of [['#2e1d14',4.5],['#c38b4e',3],['#ffdb8d',1]]){
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+u)/2,(y+v)/2+slack,u,v);
        g.strokeStyle=color;g.lineWidth=width;g.setLineDash(width===1?[3,3]:[]);g.stroke();
      }
      g.setLineDash([]);
    }
    function loop(x,y,rx,ry){
      g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);
      for(const [c,w] of [['#422413',4],['#edbd70',2]]){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    }
    function wood(x,y,w,h){
      rect(x,y,w,h,'#482615');rect(x+1,y+1,w-2,h-3,'#996033');
      rect(x+1,y+1,w-2,1,'#efbd76');
      for(let k=1;k<4;k++)rect(x+w*.14*k,y+h*k/5,w*.4,.65,'#502a198c');
    }
    function paper(x,y,tilt=0){
      g.save();g.translate(x,y);g.rotate(tilt);rect(-20,-14,42,30,'#583721');
      rect(-20,-15,40,28,'#f6dfab');
      for(let i=0;i<5;i++)rect(-15,-10+i*4,27-i*1.5,1,'#775031');
      oval(12,8,4,4,'#942e1d');g.restore();
    }
    function cup(x,y){
      loop(x+8,y-6,4,4);rect(x-7,y-12,14,12,'#985028');rect(x-4,y-12,5,12,'#e2ac65');
      oval(x,y-12,7,2.6,'#ffdfa0');oval(x,y-12,6,1.6,'#48271c');
    }
    return {rect,oval,line,rope,loop,wood,paper,cup};
  }

  function setting(g,f,cast){
    const {rect,line,wood,oval}=paint(g);
    const inside=['hall','bowl','desk','pages','letter','crate'].includes(f.set);
    const boat=['cleat','sleeve','model','watch','release','belt'].includes(f.set);
    const bg=texture(inside?'bg/DJ03.jpg':'bg/I0'+(boat?1:cast.region||1)+'.jpg');
    rect(-210,-130,810,520,'#38231a');
    if(inside){
      const oak=texture('ui/oak.webp');
      if(oak)rect(-210,-130,810,520,g.createPattern(oak,'repeat'));
      // Only the sunlit windows of the hall. Keep the illustrated noticeboard off stage.
      for(let x=-208;x<606;x+=160){
        if(bg)g.drawImage(bg,0,1,265,287,x,-68,159,175);
        wood(x-5,-70,11,189);
      }
      wood(-210,104,810,15);
      rect(-210,-122,818,228,'#24181244');
      const haze=g.createLinearGradient(0,-60,0,116);
      haze.addColorStop(0,'#1f130e');haze.addColorStop(1,'#3c261400');
      rect(-210,-126,810,243,haze);
      for(let i=0;i<22;i++){
        const y=118+i*7+i*i*.47;
        line('#24110996',1,-210,y,600,y);line('#ffc18246',.8,-210,y+1,600,y+1);
        for(let x=i%2?0:83;x<610;x+=166)line('#3b21149a',1,x,y,x-2,y+8+i);
      }
      const light=g.createRadialGradient(192,173,11,192,173,222);
      light.addColorStop(0,'#ffd38961');light.addColorStop(1,'#250f087d');
      rect(-210,-128,810,520,light);
      oval(195,181,151,49,'#23130e51');
      oval(195,180,148,48,'#843931');oval(195,180,145,46,'#dab56e');
      oval(195,180,140,44,'#873e2a');oval(195,180,122,38,'#b36e42');
      g.save();g.beginPath();g.ellipse(195,180,141,43,0,0,tau);g.clip();
      const cloth=texture('ui/b_leather.webp');
      g.globalAlpha=.22;
      if(cloth)g.drawImage(cloth,52,136,288,88);
      g.globalAlpha=.72;
      for(let i=0;i<80;i++){
        const a=i*tau/80;
        line('#f7cd91',1,195+138*Math.cos(a),180+42*Math.sin(a),195+130*Math.cos(a),180+39*Math.sin(a));
      }
      for(let i=0;i<480;i++){
        const px=58+(i*91.123)%278,py=141+(i*57.35)%83;
        line(i%2?'#ffdea324':'#35160b25',.65,px,py,px+2+i%7,py);
      }
      g.restore();
    }else if(bg){
      const w=690,h=w*bg.height/bg.width;
      g.drawImage(bg,192-w/2,119-h*.445,w,h);
      if(boat){
        const oak=texture('ui/oak.webp');
        rect(-190,137,764,282,oak?g.createPattern(oak,'repeat'):'#975c34');
        for(let i=0;i<18;i++)line('#48270d',1,-190,139+i*13,590,139+i*13);
        wood(-190,103,764,9);
        for(let x=-111;x<555;x+=145)wood(x,93,10,51);
        wood(-185,133,756,8);
      }
      rect(-200,-120,790,512,'#33190f30');
    }
    const shade=g.createLinearGradient(0,-13,0,293);
    shade.addColorStop(0,'#150b058f');shade.addColorStop(.48,'#28160a00');shade.addColorStop(.78,'#28160a1c');shade.addColorStop(1,'#150906c9');
    rect(-210,-148,810,560,shade);
    return !!bg;
  }

  function practice(g,f,cast){
    const {rect,line,wood,oval,paper,loop}=paint(g);
    const [x,y]=f.target;
    const wreck=f.dummy==='wreck',b=f.burst;
    const image=cast.prop(wreck?'dj_dummy2':'dj_dummy');
    oval(x,y,23,6,'#210f0999');
    if(image){
      const h=wreck?35:91,w=h*image.width/image.height;
      g.save();g.translate(x,y);g.rotate(f.tilt);g.drawImage(image,-w/2,-h,w,h);g.restore();
    }
    if(wreck){
      // Distinct splinters and bundles follow ballistic arcs and then persist.
      for(let i=1;i<=87;i++){
        const seed=i*137.51,u=b==null?1:clamp(b/(540+i%7*80));
        const dx=Math.cos(seed)*((i%11)*6+19),dy=6+Math.sin(seed)*(i%5*6);
        g.save();g.translate(x+u*dx,y-51*(1-u)+dy*u-4*u*(1-u)*(38+i%8*7));
        g.rotate(seed+u*7);
        if(i%7===0)wood(-11,-3,22,6);
        else line(['#865321','#efc262','#ffdf86'][i%3],1.4,-4-i%6,0,5,0);
        g.restore();
      }
    }
    if(f.page){
      const holder=f.actors.find(a=>a.name==='Hesper Coyle');
      paper(holder.x-28,holder.y-47,-.18);
    }
    if(f.coil){
      const a=f.actors.find(person=>person.name==='Tamsin');
      for(let i=0;i<4;i++)loop(a.x-9,a.y-53+i*2,9+i,14);
    }
    if(f.block){
      g.save();g.translate(187,212-(1-f.block)*55);g.rotate(f.angle);
      rect(-19,-32,20,32,'#5f3516');rect(-18,-31,18,30,'#d79d42');
      for(let i=0;i<9;i++)line(i%2?'#f6cf6c':'#985e25',1,-18+i*2,-31-i%3,-17+i*2,0);
      for(const y of [-25,-7])line('#633515',3,-20,y,1,y);
      if(f.still){g.strokeStyle='#ffedac';g.lineWidth=1.4;g.strokeRect(-19,-32,20,32);}
      g.restore();
    }
    if(f.id==='M-24'&&f.n===1090){
      const x=389-18*ease(f.t/1100);
      wood(x,91,9,80);
      for(let i=0;i<4;i++)wood(x-5-i*4,97+i*2,4,62);
      for(const y of [108,142])line('#573012',4,x,y,x-18,y+10);
    }
    return !!image;
  }

  function demonstration(g,f){
    const {wood,oval,rect,line,rope,loop}=paint(g);
    const u=f.boat,x=126+103*u;
    // An overhead view of the shallow tray lets both boundary lines stay visible.
    wood(59,162,266,76);rect(63,166,258,66,'#27525a');
    for(let i=0;i<33;i++)line('#acd9c354',1,70+i*7,170+i*13%58,80+i*7,169+i*13%58);
    for(const x of [156,245])line('#faf2cf',1.7,x,166,x,231);
    wood(65,174,54,48);
    g.save();g.translate(x,195);g.rotate(f.righting);g.translate(-x,-195);
    oval(x,197,30,14,'#512315');oval(x,195,29,13,'#d18e52');oval(x,195,22,9,'#69371d');
    wood(x-13,185,6,20);loop(x+24,195,4,4);g.restore();
    const pull=f.pull,cast=f.loop;
    const first=f.caught?167:201-34*pull;
    const second=f.caught?295-39*pull:223+72*cast;
    for(const [cx,y] of [[first,212],[second,187]]){
      oval(cx,y+2,8,3,'#b1e5db');oval(cx,y,5,5,'#ffe4a0');oval(cx,y-2,4,3,'#c5793e');
    }
    const reach=x+25+(f.caught?41:50)*cast-(f.caught?39:34)*pull;
    const y=196+(f.caught?-9:16)*cast-34*Math.sin(cast*Math.PI);
    rope(x+21,195,reach-6,y,11*(1-pull));loop(reach,y,9+5*cast,6+4*cast);
    if(f.caught)rope(f.actors[4].x-4,104,259,111,16-13*pull);
  }

  function business(g,f,cast){
    const {rect,wood,oval,line,rope,paper,loop,cup}=paint(g);
    const {set,n,t}=f,hand=f.actors[1];
    // Leave props where they came to rest on subsequent dialogue.
    const moves=[74,80,86,350,364,440,455,477,509,513,551,555,608,620,656,673,693,711,782,808,826,954,960,1020,1048];
    const u=moves.includes(n)||f.id==='R4-bunkhouse'&&n===124||set==='garden'||set==='bowl'?ease(t/1150):1;
    const x=190;
    function bench(){
      wood(125,193,135,10);for(const x of [130,249])wood(x,203,6,26);
    }
    if(f.tray)return demonstration(g,f);
    switch(set){
      case 'sleeve':
        if(f.patch){
          const y=155-(n===74?u:1)*23;
          rope(hand.x-16,142,210,y,10);
          rect(162,y-16,81,34,'#283e54');rect(167,y-12,71,25,'#eeddb5');
          g.fillStyle='#76312b';g.font='bold 15px Georgia';g.fillText('Edda',182,y+6);
        }
        if(f.letter)paper(266-53*f.letter,153,1-f.letter);
        break;
      case 'cleat':case 'watch':case 'release':case 'line':case 'belt':{
        const a=f.actors[0],b=f.actors[1],end=set==='release'?36*(1-f.tension):0;
        if(f.unbound){
          if(set==='release'){bench();loop(194+53*u,174-51*u,11,12);}
          else if(n>=954){bench();cup(249-53*(n===954?u:1),153+40*(n===960?u:0));}
          break;
        }
        if(f.id==='M-22-return'){
          wood(118,204,158,8);wood(123,212,8,18);wood(259,212,8,18);
          if(n>=970)cup(232,204);
          if(n>=980){wood(255,180,24,24);loop(267,180,12,4);}
        }
        wood(188,175,10,29);wood(176,173,35,7);loop(193,181,9,4);
        rope(a.x+41,a.y-74+end,193,181,66*(1-f.tension));rope(193,181,b.x+3,b.y-60,59*(1-f.tension));
        if(set==='release'&&n>=1010)loop(193+25*(1-f.tension),180+26*(1-f.tension),9,5);
        if(set==='belt'&&n<1030)rope(f.actors[2].x,f.actors[2].y-39,f.actors[3].x-4,92,10);
        if(set==='belt'&&n===1048){bench();cup(176+26*u,193);}
        break;
      }
      case 'pier':{
        const c=cast.prop('pi_crates');if(c)g.drawImage(c,5,161,58,57);
        break;
      }
      case 'gate':{
        const a=f.gate??.45;
        for(const x of [302,362])wood(x,83,9,96);
        for(let i=0;i<5;i++)wood(365-i*(8-6*a),95+i*a*3,6,71);
        for(let i=0;i<2;i++)line('#672f15',6,366,106+i*43,366-4*(8-6*a),106+i*43+a*12);
        break;
      }
      case 'cart':case 'trolley':{
        if(set==='trolley'&&!f.cart)break;
        const cx=f.cart??hand.x-65;
        for(const x of [cx-17,cx+17]){loop(x,189,10,10);line('#573413',2,x-9,189,x+9,189);}
        wood(cx-30,170,60,16);wood(cx+24,165,29,5);
        if(set==='trolley')for(let i=0;i<3;i++)cup(cx-20+20*i,170);
        else if(n>=390)paper(cx,166,-.13);
        if(set==='cart'&&n===402)rect(hand.x-34,123,30,10,'#e7ce9c');
        if(set==='cart'&&n===406)paper(153,147,.14);
        break;
      }
      case 'stool':{
        const seat=n===782?164+20*u:184;
        wood(seat,182,42,8);for(let i=0;i<2;i++)wood(seat+4+i*28,190,6,23);
        if(f.id==='M-20'){
          const winding=n===808?Math.sin(u*Math.PI):0;
          rope(seat+38,182,hand.x-14,hand.y-47,46-40*winding);
          if(winding>.45)loop(hand.x-15,hand.y-46,5,6);
        }
        break;
      }
      case 'splinter':case 'brace':{
        bench();g.save();g.translate(x,173);g.rotate(-.23*u);wood(-36,-6,74,12);
        loop(20,0,7,7);line('#301d11',2,29,-6,22,0,32,5);g.restore();
        if([370,481,485,487,495].includes(n))paper(145,176,.24);break;
      }
      case 'cloth':
        bench();rect(131,150,118,38,'#eedcb6');
        for(let i=0;i<21;i++)line('#655042',1,134+i*5,154,134+i*5,184);
        rope(134,167,154+(n>=440?88*u:0),167,n>=440?0:24);
        if(n===432||n===434)paper(157,147,.08);break;
      case 'iron':
        bench();g.save();g.translate(152,178);g.rotate(n<=513?-.39*(1-u):0);
        rect(0,-6,88,13,'#332d31');rect(1,-5,86,4,'#999192');
        if(n>=517){rect(42,-6,6,13,'#653a20');loop(35,0,4,4);loop(55,0,4,4);}
        loop(48,1,6,6);g.restore();if(n>=525)paper(193,166,.13);break;
      case 'cups':case 'bowl':case 'garden':
        bench();
        if(set==='cups'){
          cup(200-49*(n<555?0:u),192);cup(229,192);
          if(n===559||n===561)paper(200,165,-.14);
        }
        else{
          oval(x,180,25,14,'#724427');oval(x,176,27,10,'#c17b48');oval(x,175,23,8,'#53958a');
          loop(x,174,5+15*u,2+4*u);
          if(set==='garden')for(let i=0;i<3;i++){rect(156-i*10,182,4,11,'#ecdcaa');oval(158-i*10,182,6,4,'#cb563a');}
        }
        break;
      case 'cakes':
        bench();loop(191,168,33,18);wood(161,163,61,30);
        oval(209,164,11,6,'#efae57');
        for(const side of [-1,1])oval(179+side*(5+(n<656?0:u*8)),164,6,6,'#efae57');
        if(n<656)rope(157,167,225,165,13);break;
      case 'crate':
        {const lift=n===124?21*u:0;
          wood(151,169-lift,73,48);line('#f6c175',4,154,172-lift,221,213-lift);break;}
      case 'pages':case 'letter':case 'desk':case 'model':
        bench();paper(193,176,.17*(1-u));
        if(set==='pages'||set==='model')paper(194-38*u,176,-.09);
        if(set==='pages'&&n===624)paper(177,150,.12);
        if(set==='model'){wood(207,146,10,46);wood(219,155,28,7);wood(229+11*u,174,16,6);}
        break;
    }
  }

  function arc(g,f,query){
    const {rect,line,oval}=paint(g);
    if(f.sql){
      g.save();g.translate(0,-51);
      const text=query.slice(0,Math.ceil(f.sql*query.length));
      const rows=text.split('\n').flatMap(s=>s.trim().match(/.{1,47}(?:\s+|$)|.{1,47}/g)||['']).slice(-5);
      rect(23,3,338,76,'#121c20eb');
      rect(23,77,338*f.sql,2,'#ffe097');
      g.font='11.3px monospace';
      rows.forEach((s,i)=>{g.fillStyle=i===rows.length-1?'#fff2ba':'#a7d6cd';g.fillText(s,30,17+14*i);});
      g.restore();
    }
    if(f.power){
      const x=210,y=139;g.save();g.globalAlpha=f.power;
      const flare=g.createRadialGradient(x,y,0,x,y,39);
      flare.addColorStop(0,'#fffde7');flare.addColorStop(.28,'#ffda70b0');flare.addColorStop(1,'#ff9a0000');
      rect(x-39,y-39,78,78,flare);
      for(let i=0;i<19;i++){
        const a=i*2.4+f.t/510,r=12+(i*11+f.t/21)%23;
        oval(x+Math.sin(a)*r,y+Math.cos(a)*r,1.25,1.25,'#fffad4');
      }
      g.restore();
    }
    if(f.burst>=0&&f.burst<510){
      const u=f.burst/510;g.save();g.globalAlpha=1-u;
      g.beginPath();g.arc(227,138,13+u*105,0,tau);g.strokeStyle='#fffbd6';g.lineWidth=8*(1-u);g.stroke();
      for(let i=0;i<18;i++){
        const dx=Math.cos(i*2.4),dy=Math.sin(i*2.4);
        line('#ffe8a0',2,227+26*dx,138+26*dy,227+dx*u*173,138+dy*u*173);
      }
      g.restore();
    }
    if(f.blackout)rect(-230,-180,844,611,'rgba(13,9,7,'+f.blackout+')');
  }

  // The campaign has already saved the waking conversation. This clock cannot
  // advance it. A skipped, interrupted or inaccessible scene ends at that save.
  function cinema(dialog,beat,cast,sound,beginAudio){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const panel=dialog.querySelector('.story-conversation');
    const shell=document.createElement('div'),canvas=document.createElement('canvas');
    const subtitle=document.createElement('div'),finish=document.createElement('button');
    shell.className='pilgrimage-stage strike-stage';
    subtitle.className='strike-caption';subtitle.setAttribute('role','status');
    finish.type='button';finish.className='stage-finish';finish.textContent='Skip motion';
    shell.append(canvas,subtitle,finish);
    const g=canvas.getContext('2d');
    const seen=new Map(),query=PilgrimageCampaignText.extraordinary;
    const resume=()=>mount(dialog,beat,cast,sound,PilgrimagePerformance.plan(beat));
    if(!g||cast.reduced||reduced.matches)return resume();
    panel.inert=true;panel.hidden=true;
    dialog.prepend(shell);finish.focus({preventScroll:true});
    canvas.dataset.performance=beat.sceneId;canvas.dataset.cursor=beat.cursor;
    canvas.dataset.phase='loading';canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label','Your hand writes SQL on its own. A wave strikes the dummy.');
    let elapsed=0,last,waiting=0,frameId=0,done=false,audio,after;
    const queue=()=>{if(!done&&!frameId&&!document.hidden)frameId=requestAnimationFrame(frame);};
    function visibility(){last=undefined;queue();}
    function stop(){
      if(done)return;
      done=true;
      cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange',visibility);
      reduced.removeEventListener('change',settle);
      finish.removeEventListener('click',settle);
      audio?.stop();seen.clear();canvas.width=canvas.height=0;shell.remove();
      panel.inert=false;panel.hidden=false;
    }
    function settle(){
      if(done)return;
      stop();
      if(dialog.open&&panel.isConnected){
        after=resume();
        dialog.querySelector('#story-conversation-text')?.focus({preventScroll:true});
      }
    }
    function frame(now){
      frameId=0;
      if(done||document.hidden)return;
      if(!dialog.open||!shell.isConnected){stop();return;}
      if(last!==undefined&&now-last<30){queue();return;}
      const dt=last===undefined?0:Math.min(100,now-last);
      last=now;
      const w=shell.clientWidth,h=shell.clientHeight;
      let ready=!!(w&&h);
      if(ready){
        const d=Math.min(2,window.devicePixelRatio||1,1750/Math.max(w,h));
        if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
          canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
        }
        g.setTransform(d,0,0,d,0,0);
        const readyFrame=actor=>{
          const image=cast.frame(actor);
          if(image)seen.set(actor.name,image);
          else ready=false;
          return image||seen.get(actor.name);
        };
        const loaded=PilgrimageCinema.draw({g,w,h,t:elapsed,query,cast,setting,practice,paint,readyFrame});
        ready=ready&&loaded;
      }
      if(!ready){
        if(audio){audio.stop();audio=null;}
        waiting+=dt;
        if(waiting>8500){settle();return;}
        queue();return;
      }
      waiting=0;
      if(!audio)audio=beginAudio();
      audio.tick(elapsed);
      const t=elapsed;
      canvas.dataset.cast=[...seen.keys()].join('|');
      canvas.dataset.phase=t<2000?'push':t<4000?'still':t<9000?'inscription':t<11000?'warning':
        t<12000?'duck':t<13000?'suspended':t<14000?'wave':t<15500?'impact':'fall';
      const words=t>=9000&&t<11000?'Odalys: What are you doing?':
        t>=11000&&t<12000?'Hesper: Odalys, get down!':'';
      if(subtitle.textContent!==words)subtitle.textContent=words;
      if(t>=PilgrimageCinema.duration){settle();return;}
      elapsed=Math.min(PilgrimageCinema.duration,t+dt);
      queue();
    }
    document.addEventListener('visibilitychange',visibility);
    reduced.addEventListener('change',settle);
    finish.addEventListener('click',settle);
    queue();
    return {dispose(){stop();after?.dispose();}};
  }

  function mount(dialog,beat,cast,sound,plan=PilgrimagePerformance.plan(beat),beginAudio){
    if(!plan||!cast)return null;
    if(plan.cinema)return cinema(dialog,beat,cast,sound,beginAudio);
    const shell=document.createElement('div'),canvas=document.createElement('canvas');
    shell.className='pilgrimage-stage';shell.append(canvas);
    const g=canvas.getContext('2d');
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const query=beat.sceneId==='M-06'?PilgrimageCampaignText.extraordinary:'';
    const waking=beat.sceneId==='M-06'&&beat.cursor==='line:184';
    if(beat.cue==='first-lesson'||waking){
      const details=document.createElement('details'),caption=document.createElement('summary'),code=document.createElement('pre');
      details.className='study-reference';caption.textContent='Read the query';code.textContent=query;
      details.append(caption,code);
      const body=dialog.querySelector('#story-conversation-text');
      if(waking){
        const note=document.createElement('p');note.className='strike-recap';
        note.textContent='Your hand wrote a query on its own. The dummy flew apart. You wake up on the floor.';
        body.prepend(note);
      }
      body.append(details);
    }
    const finish=document.createElement('button');
    finish.type='button';finish.textContent='Skip motion';finish.className='stage-finish';
    shell.append(finish);dialog.prepend(shell);
    canvas.dataset.performance=beat.sceneId;canvas.dataset.cursor=beat.cursor;
    canvas.dataset.phase='loading';canvas.setAttribute('role','img');
    const summary=plan.blast?'The dummy bursts into splinters. You fall to the floor.':
      plan.demo===1?'The fixed model reaches the first cork. The second drifts out of reach.':
      plan.demo===2?'The moving model reaches the second cork with another hand on the belt.':
      beat.sceneId==='M-05'&&plan.n===170?'Odalys pushes the dummy twice. The second push moves it farther.':
      plan.n===293?'The straw block tips halfway over.':null;
    canvas.setAttribute('aria-label',summary||[beat.speaker,beat.text||beat.label].filter(Boolean).join('. ')||'Practice');
    let request=0,elapsed=0,last,disposed=false,skipped=false,ready=false,previous=-1,started;
    const seen=new Map();
    const reduced=()=>motion.matches||cast.reduced;
    const schedule=()=>{if(!disposed&&!request&&!document.hidden)request=requestAnimationFrame(frame);};
    function frame(now){
      request=0;
      if(disposed||!dialog.open||!shell.isConnected||document.hidden)return;
      started??=now;
      if(last!==undefined&&now-last<30){schedule();return;}
      if(skipped||reduced())elapsed=plan.duration;
      else if(ready&&last!==undefined)elapsed=Math.min(plan.duration,elapsed+Math.min(84,now-last));
      last=now;
      const f=sample(plan,elapsed);
      const w=shell.clientWidth,h=shell.clientHeight;
      if(!w||!h)return;
      const d=Math.min(2,window.devicePixelRatio||1);
      if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
        canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      }
      g.setTransform(d,0,0,d,0,0);
      // Fit the cast horizontally and keep their feet above every reply.
      const scale=Math.min(w/384,h/(f.sql?301:220),2.05);
      g.save();g.translate(w/2,h/2);g.scale(scale,scale);g.translate(-192,f.sql?-94:-128);
      const waiting=[];
      const hasSet=setting(g,f,cast);
      if(f.set==='hall'&&['M-05','M-06','M-07','invitation','R1'].includes(f.id)){
        PilgrimageCinema.drawRoom(g,paint,f.dummy==='wreck');
      }
      if(f.set==='hall'&&f.dummy==='wreck'&&!practice(g,f,cast))waiting.push('target');
      for(const a of f.actors.slice().sort((a,b)=>a.y-b.y)){
        const im=cast.frame(a);
        if(im)seen.set(a.name,im);
        else waiting.push(a.name);
        const body=im||seen.get(a.name);
        if(!body)continue;
        const s=(a.y<160?1.25:1.43);
        const {oval}=paint(g);
        oval(a.x,a.y,24,6,'#1b0b0790');
        if(a.name===f.focus){
          g.strokeStyle='#ffdc86';g.lineWidth=1.5;
          g.beginPath();g.ellipse(a.x,a.y,22,5,0,0,tau);g.stroke();
        }
        const breathe=1+.006*Math.sin((elapsed+a.x)/360);
        g.drawImage(body,a.x-body.originX*s,a.y-body.originY*s*breathe,body.width*s,body.height*s*breathe);
      }
      if(f.set==='hall'){
        if(f.dummy!=='wreck'&&!practice(g,f,cast))waiting.push('target');
      }else business(g,f,cast);
      canvas.style.filter=f.grey?'grayscale('+f.grey+')':'';
      arc(g,f,query);g.restore();
      ready=hasSet&&!waiting.length;
      const done=elapsed===plan.duration;
      canvas.dataset.phase=!ready?'loading':done?'settled':f.burst>=90?'impact':'playing';
      canvas.dataset.cast=[...seen.keys()].join('|');
      if(!skipped&&!reduced()){
        const hits=plan.blast?[730]:plan.id==='M-05'&&plan.n===170?[1220,2110]:
          plan.id==='M-06'&&plan.n===179?[1040]:[];
        for(const hit of hits)if(previous<hit&&elapsed>=hit)sound('hit');
      }
      previous=elapsed;
      finish.hidden=done||plan.duration<1800;
      finish.style.top=f.sql?'auto':'4px';finish.style.bottom=f.sql?'4px':'auto';
      if(!ready&&now-started>8500) {
        // A failed layer must never trap the player or spin forever.
        canvas.dataset.phase='incomplete';finish.hidden=true;return;
      }
      if(!done||!ready)schedule();
    }
    function settle(){skipped=true;last=undefined;schedule();}
    function visibility(){last=undefined;schedule();}
    finish.addEventListener('click',settle);
    const observer=new ResizeObserver(()=>{last=undefined;schedule();});
    observer.observe(shell);
    document.addEventListener('visibilitychange',visibility);
    motion.addEventListener('change',visibility);
    schedule();
    return {dispose(){
      disposed=true;cancelAnimationFrame(request);observer.disconnect();
      document.removeEventListener('visibilitychange',visibility);
      motion.removeEventListener('change',visibility);
      seen.clear();canvas.width=canvas.height=0;shell.remove();
    }};
  }
  return {mount};
})();
if(typeof module!=='undefined')module.exports=PilgrimageStage;
