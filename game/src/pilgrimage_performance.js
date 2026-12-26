// Storyboard in camera coordinates. Only the campaign may advance a saved cursor.
const PilgrimagePerformance=(()=>{
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const od='Odalys Brine',hes='Hesper Coyle',tam='Tamsin',sor='Sorrel Ashby',ness='Ness Corrigan',bram='Bram Tull';
  const sites={
    'M-01':['deck',tam,bram], 'M-02':['sleeve',tam], 'M-03':['deck',tam], 'M-04':['cleat',tam],
    landing:['pier',tam,bram], invitation:['hall',od,hes],
    'M-05':['hall',od,hes], 'M-06':['hall',od,hes], 'M-07':['hall',od,hes],
    'M-08':['gate',sor], 'M-09':['splinter',hes,od], 'M-10':['cart','Pell Rushing'],
    'M-11':['cloth','Sela Marrow'], 'M-12':['brace','Gus Harrow'], 'M-13':['iron',ness],
    'M-14':['cups','Aurel Dunn','Novice'], 'M-15':['pages','Signe Vale'], 'M-16':['cakes',sor],
    'M-17':['desk','Oswin Gale'], 'M-17-private':['pages','Oswin Gale'], 'M-18':['letter'],
    'M-19':['trolley',sor], 'M-20':['stool',tam,bram], 'M-21':['model',od,tam],
    'M-22':['watch',tam,ness,od], 'M-23':['release',tam,ness,od],
    'M-22-return':['line',tam,'Young fellow'], 'M-23-return':['belt',tam,'Deckhand','Sailor'],
    'M-24':['hall',hes,od,'Pupil'], R1:['hall',od], 'R1-belief':['bowl','Brother Iven'],
    'R1-garden':['garden','Brother Iven'], 'R4-title':['gate','First novice','Second novice'],
    'R4-A':['stool','Porter'], 'R4-B':['line','Ferryman'], 'R4-support':['line','Watch hand'],
    'R4-bunkhouse':['crate','Stranger']
  };
  // A folded player response sometimes jumps straight to a choice or to a
  // named reply. Keep that part of the performance at the preceding place.
  function number(beat) {
    const k=beat.cursor;
    if(k==='action:tip')return 292;
    if(k==='action:stop')return 293;
    if(k==='action:demo-a')return 890;
    if(k==='action:demo-b')return 891;
    if(k.includes('trace'))return 833;
    if(k.includes('privacy'))return 281;
    if(k.includes('invitation'))return 310;
    if(k.includes('decision')||k.includes('confirm'))return 916;
    return Number(k.match(/^(?:line|choice|action):(?:reply-)?(\d+)/)?.[1]||0);
  }
  function plan(beat,impact=false) {
    const id=beat.sceneId;
    if(!Object.hasOwn(sites,id)||!beat.cursor||beat.kind==='lesson')return null;
    const [set,...people]=sites[id],n=number(beat);
    // Native rescue, tools and ship dialogue own their existing field view.
    if(set==='deck'||set==='sleeve'&&n<74||id==='M-04'&&beat.deckExample)return null;
    const blast=id==='M-06'&&n===184&&!!impact;
    const cinema=blast&&impact==='cinema';
    if(id==='M-06'&&n>206)people.pop();
    if(id==='M-07'&&n>=247)people.push(tam);
    if(id==='M-21'&&n>=851)people.push(ness,bram);
    if(id==='M-21'&&n>907)people.splice(0,people.length,tam);
    if(id==='M-22-return'&&n>=980)people.pop();
    if(id==='M-22'&&n>=948)people.splice(1);
    if(id==='M-23'&&n>=1014)people.splice(1);
    const name=beat.speaking||beat.speaker==='Visitor'?'You':beat.speaker;
    const speaker=people.find(p=>p===name||p.startsWith(name+' ')||p.endsWith(' '+name))||
      (name==='You'?'You':null);
    // Show the result of the demonstration the player just chose. The
    // next button offers the next action and must not give it away.
    const demo=id==='M-21'?(n===891?1:n===893?2:0):0;
    const duration=blast?3340:demo?3850:id==='M-05'&&n===170?3620:
      id==='M-06'&&n===179?2930:set==='hall'&&[206,229,247,1070,1078,1090].includes(n)?2170:1580;
    return {id,n,set,people,speaker,blast,cinema,demo,duration,action:beat.action};
  }

  function sample(plan,time) {
    const {id,n,set,people,speaker,blast,demo,duration}=plan;
    const t=Math.min(duration,time),r=(a,b)=>ease((t-a)/(b-a));
    const actors=[],f={actors,id,set,n,t,demo,focus:speaker,tilt:0,grey:0,power:0,sql:0};
    function actor(name,x,y) {
      const a={name,x,y,row:-1,p:0};
      actors.push(a);
      return a;
    }
    function walk(a,x,y,start,end,run=false){
      const u=r(start,end),dx=x-a.x,dy=y-a.y;
      a.x+=dx*u;a.y+=dy*u;
      if(u>0&&u<1){
        a.row=run?5:0;a.travel=Math.hypot(dx,dy)*u;
        a.face=dx>0?6:2;
      }
    }
    function push(a,start,force=1){
      const p=(t-start)/620;
      if(p<0||p>=1)return;
      a.row=13;a.face=6;a.p=p;
      a.x+=force*9*Math.sin(p*Math.PI);
    }
    const player=actor('You',100,192);
    const positions=people.length===4?[[54,146],[305,196],[219,139],[342,139]]:
      people.length===3?[[273,188],[200,145],[46,145]]:[[275,188],[198,141]];
    people.forEach((person,i)=>actor(person,...positions[i]));
    const find=name=>actors.find(a=>a.name===name);
    const teacher=find(od),master=find(hes),sailor=find(tam);
    if(set==='hall'){
      const intro=id==='M-05',incident=id==='M-06',after=id==='M-07';
      const broken=incident&&n>=184||after||id==='invitation'||id==='R1';
      f.dummy=broken?'wreck':'whole';
      f.target=[227,184];
      Object.assign(player,{x:86,y:203});
      Object.assign(teacher,{x:after?85:116,y:156});
      if(master)Object.assign(master,{x:314,y:157});
      if(intro&&n===170){
        walk(teacher,185,184,80,940);
        push(teacher,960);push(teacher,1850);
        const hit=t<2110?t-1220:t-2110;
        f.tilt=hit<0?0:Math.sin(hit/87)*Math.exp(-hit/320)*(t<2110?.24:.53);
        if(t>2530)walk(teacher,120,148,2530,3370);
        walk(player,130,207,2490,3500);
      }else if(incident){
        const pushBeat=n===179;
        if(n>=178){
          Object.assign(player,{x:130,y:207});
          if(n>=179)walk(player,185,184,pushBeat?0:-1000,pushBeat?775:-1);
        }
        if(pushBeat){
          push(player,775);
          const hit=Math.max(0,t-1040);
          f.tilt=.16*Math.sin(hit/78)*Math.exp(-hit/310);
          f.grey=r(1320,2220);f.sql=.74*r(1460,2890);
        }
        if(n>=180&&n<=182){
          f.grey=1;f.sql=n===180?.74+.26*r(0,710):1;
          f.power=.55+.35*r(0,1480);
          if(n===181)walk(teacher,61,139,100,800,true);
          if(n===182)Object.assign(teacher,{x:61,y:139});
        }
        if(n>=179&&n<=182){
          player.face=6;
          if(!pushBeat||t>=1395){
            player.row=13;
            player.p=.39+.047*Math.sin(t/47);
          }
        }
        if(n>=184){
          if(blast){
            f.dummy=t<730?'whole':'wreck';
            f.grey=1-r(1750,2950);f.power=1-r(700,860);
            f.burst=t-730;
            teacher.x=61;teacher.y=139;
            walk(teacher,112,155,1540,3010);
            push(player,445,1.35);player.face=6;
            f.blackout=r(1450,1860)*(1-r(2100,3070));
          }
          if(!blast||t>=1090){
            const u=blast?r(1090,1660):1;
            player.x=185-66*u;player.y=184+32*u;
            if(!blast&&n<196)Object.assign(teacher,{row:19,p:.34,face:7,x:112,y:175});
            const up=n>=196;
            player.row=up?20:19;player.face=6;
            player.p=up?(n===196?r(0,1240):1):u;
            if(up&&player.p===1){player.row=-1;delete player.face;}
          }
          if(master&&n===206)walk(master,433,116,50,1810);
        }
      }else if(after){
        Object.assign(player,{x:135,y:213});
        if(n===229){master.x=433;master.y=116;walk(master,314,157,0,1710);}
        f.page=n<247;
        f.target=[268,166];
        if(sailor){
          sailor.x=333;sailor.y=218;
          if(n===247){
            sailor.x=446;sailor.y=180;walk(sailor,333,218,220,1610);
            if(t>=1610){sailor.face=3;sailor.p=0;}
          }
          f.coil=true;
        }
        if(n>=291){
          f.block=n===291?r(0,950):1;
          f.angle=n<293?0:n===293?.69*r(0,1200):.69;
          f.still=n>=294;
          if(n===291){walk(teacher,169,153,0,740);push(teacher,754);}
          if(n>=293&&n<=296){player.x=144;player.row=13;player.face=6;player.p=n===293?.41*r(0,460):.41;}
          if(n>=298)walk(player,112,216,n===298?0:-1100,n===298?1010:-1);
        }
      }else if(id==='M-24'){
        const pupil=find('Pupil');pupil.x=185;pupil.y=184;
        teacher.x=100;teacher.y=136;master.x=309;master.y=144;
        player.x=61;player.y=204;
        if(n===1070||n===1078){push(pupil,300);f.tilt=.22*Math.sin((t-570)/100)*r(570,650)*(1-r(800,1700));}
        if(n>=1086){
          pupil.x=275;pupil.y=216;f.block=1;f.angle=0;
          if(n===1090){
            walk(player,143,214,0,830);
            f.angle=.69*r(1060,1670);f.still=t>=1670;
            if(t>=830){player.row=13;player.face=6;player.p=.41*r(830,1100);}
          }
        }
        if(n===1090)walk(master,349,163,0,920);
      }
    }else{
      if(set==='sleeve'){
        f.patch=n<80;
        if(n===74||n===80){sailor.row=13;sailor.p=.48*r(0,800);sailor.face=2;}
        f.letter=n<80||n>86?0:n===80?r(0,900):n===86?1-r(0,820):1;
      }
      if(set==='cleat'){
        sailor.x=279;sailor.y=187;
        f.tension=n===118?r(0,300)*(1-r(410,1080)):
          n<123?0:n===123?r(40,660):1;
        if(n>=123)walk(sailor,309,184,n===123?150:-1250,n===123?1050:-1);
      }
      if(set==='pier')walk(player,132,200,n===141?0:-1200,n===141?1160:-1);
      if(set==='cart'&&n>=386)walk(actors[1],222,175,n===386?0:-1300,n===386?1240:-1);
      if(set==='trolley'&&n===741){
        walk(actors[1],208,176,250,960);
        f.cart=305-147*r(0,1410);
        if(t>950)walk(actors[1],242,183,950,1480);
      }
      if(id==='M-08'){
        f.gate=n<335?.35:n===335?.35+.55*r(0,670):n===350?.90-.7*r(310,1060):.90;
        if(n===335||n===350)walk(actors[1],318,166,0,840);
        if(n===335)push(actors[1],830);
      }
      if(id==='M-14'&&n===551)walk(actors[2],220,151,110,960);
      if(set==='cloth'){actors[1].row=23;actors[1].face=2;}
      if(set==='model'&&n===851){
        for(const person of [find(ness),find(bram)]){
          const x=person.x;person.x+=190;walk(person,x,person.y,0,1540);
        }
      }
      if(set==='model'&&n===907){
        for(const person of [teacher,find(ness),find(bram)]){
          walk(person,person.x<180?-115:512,128,0,1450);
        }
      }
      if(demo||set==='model'&&n>=895&&n<=903){
        f.tray=true;
        f.righting=n===897?.41*r(300,1080):n===901?.41*(1-r(260,1080)):0;
        f.boat=demo===1?0:demo===2?r(100,1320):1;
        f.loop=demo?r(670,1640):1;f.pull=demo?r(2380,3420):1;
        f.caught=demo!==1;
        Object.assign(sailor,{x:257,y:152});
        Object.assign(player,{x:43,y:214});
        Object.assign(teacher,{x:91,y:132});
        Object.assign(find(ness),{x:175,y:141});
        if(demo===2)walk(find(bram),319,143,80,1260);
        if(n===901){const helper=find(bram);helper.x=318;helper.row=13;helper.face=2;helper.p=.46*r(80,540);}
        if(demo&&t>520&&t<1280){sailor.row=13;sailor.p=r(520,1280);sailor.face=2;}
      }
      if(set==='watch'&&n>=948||set==='release'&&n===1020)f.unbound=true;
      if(['line','belt','watch','release'].includes(set)) {
        const take={line:972,belt:1032,watch:942,release:1006}[set];
        f.tension=id==='R4-B'?1:n<take?0:n===take?r(100,900):1;
        if(set==='release'&&n>=1010)f.tension=n===1010?1-r(140,1320):0;
        if(set==='belt'){actors[3].x=227;actors[3].y=131;actors[2].x=156;}
        if(set==='belt'&&n>=1028)walk(actors[2],172,133,n===1028?0:-1500,n===1028?1370:-1);
        if(id==='M-22-return'&&n>=974&&actors[2])walk(actors[2],148,147,n===974?0:-1500,n===974?1100:-1);
      }
      if([551,509,513,477,440].includes(n)||id==='R4-bunkhouse'&&n===124)push(player,300);
    }
    if(!f.unbound&&['line','belt','release','watch','cleat'].includes(set)){
      for(const a of [player,actors[1]]){
        a.face=a===player?6:2;
        if(a.row===-1){a.row=13;a.p=.34+.05*(f.tension||0);}
      }
    }
    const focus=find(speaker)||player;
    for(const a of actors){
      const other=a===focus?(a===player?actors[1]:player):focus;
      a.face??=other?other.x>a.x?(other.y<a.y-28?5:other.y>a.y+28?7:6):
        (other.y<a.y-28?3:other.y>a.y+28?1:2):6;
    }
    return f;
  }
  return {sites,plan,sample,clamp,ease};
})();
if(typeof module!=='undefined')module.exports=PilgrimagePerformance;
