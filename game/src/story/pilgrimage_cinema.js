// A disposable stage clock. Seeking, finishing early and repainting after
// a resize give the same light, pose, camera and debris at the same instant.
const PilgrimageCinema=(()=>{
  const duration=20000,impact=14000,tau=Math.PI*2;
  const clamp=x=>Math.max(0,Math.min(1,x));
  function ease(a,b,t){
    const x=clamp((t-a)/(b-a));
    return x*x*(3-2*x);
  }
  function sample(ms){
    const t=Math.min(duration,Math.max(0,ms>=12000&&ms<13000?12000:ms));
    const ramp=(a,b)=>ease(a,b,t);
    const actor=(name,x,y,face)=>({name,x,y,face,row:-1,p:0});
    const hero=actor('You',130,207,6),teacher=actor('Odalys Brine',116,156,7);
    const master=actor('Hesper Coyle',314,157,1);
    function step(a,x,y,start,end,run=false){
      const u=ramp(start,end),dx=x-a.x,dy=y-a.y;
      a.x+=dx*u;a.y+=dy*u;
      if(u>0&&u<1){
        a.travel=Math.hypot(dx,dy)*u;a.row=run?5:0;a.face=dx>0?6:2;
      }
    }
    function pose(a,row,p){a.row=row;a.p=p;}
    step(hero,174,184,0,775);
    if(t>=775&&t<1450){
      pose(hero,13,(t-775)/675);
      hero.x+=7*Math.sin(hero.p*Math.PI);
    }
    // Back away after the ordinary push. The second thrust has no wind-up.
    step(hero,135,184,1470,2000);
    if(t>=2930){
      const lift=ramp(2930,3980);
      pose(hero,13,.02+.19*lift);
      if(t>=13060)hero.p=.37;
      if(t>=14200)hero.p=.37+.55*ramp(14200,14610);
    }
    if(t>=14610){
      const down=ramp(14610,15950);
      hero.x-=16*down;hero.y+=32*down;pose(hero,19,down);
    }
    step(teacher,80,151,0,1620);
    step(teacher,55,148,8500,10750);
    if(t>=10900){
      pose(teacher,19,.58*ramp(10900,11800)*(1-ramp(15100,16100)));
      if(t>=16100){
        teacher.row=-1;
        step(teacher,112,175,16100,17900,true);
        if(t>=17900)pose(teacher,19,.34*ramp(17900,18600));
      }
    }
    if(t>=11260&&t<16800)pose(master,19,.58*ramp(11260,11980)*(1-ramp(15900,16800)));
    const hit=Math.max(0,t-1040),burst=t-impact;
    return {t,actors:[hero,teacher,master],set:'hall',id:'M-06',
      target:[227,184],tilt:.13*Math.sin(hit/82)*Math.exp(-hit/285),
      grey:ramp(2000,3960)*(1-ramp(14000,14800)),
      sql:ramp(4000,11400),power:ramp(3250,6200)*(1-ramp(13200,13600)),
      release:ramp(13150,impact),burst,dummy:burst>=0?'wreck':'whole',
      camera:ramp(2000,6640)*(1-ramp(7500,9000)),
      recoil:ramp(14000,14500),settle:ramp(16000,20000)};
  }

  // Contact is on the extended hand of the eastern unarmed attack. Use
  // its cropped edge so outfit/body differences move the light with it.
  function castLayer(g,f,readyFrame,paint){
    const {oval}=paint(g);
    let hand;
    for(const a of f.actors.slice().sort((a,b)=>a.y-b.y)){
      const image=readyFrame(a);
      if(!image)continue;
      const scale=a.name==='You'?1.43:1.25;
      const x=a.x-image.originX*scale,y=a.y-image.originY*scale;
      const prone=a.row===19&&a.p>=.75;
      oval(a.x,a.y,prone?43:23,prone?9:6,'#160d0b99');
      g.save();
      if(f.grey){
        g.shadowColor='rgba(255,247,205,'+(.86*f.grey)+')';
        g.shadowBlur=4;g.shadowOffsetX=a.x>192?-1.5:1.5;g.shadowOffsetY=-1;
      }
      g.drawImage(image.detail||image,x,y,image.width*scale,image.height*scale);g.restore();
      if(a.name==='You'&&a.row===13)hand={x:x+(image.width-3)*scale,y:y+image.height*scale*.24};
    }
    return hand||{x:169,y:108};
  }

  function glow(g,x,y,r,inner,mid){
    const light=g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,inner);light.addColorStop(.36,mid);light.addColorStop(1,'#ffc56900');
    g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2);
  }

  // The desks sit behind the cast. Candle smoke and lofted leaves show
  // the changing air pressure before there is any visible impact.
  function furniture(g,f,paint){
    const {wood,oval,paper,line,rect}=paint(g);
    for(const side of [-1,1]){
      const x=192+side*(119+f.recoil*37),y=107;
      oval(x,y+7,51,7,'#1a0d09a0');
      for(const dx of [-32,27]){
        wood(x+dx,y-27,7,36);
        rect(x+dx,y+4,7,2,'#655245');
      }
      wood(x-39,y-29,80,8);wood(x-32,y-15,65,4);
      rect(x-37,y-34,75,5,'#b88446');rect(x-36,y-33,73,1,'#e1b677');
      const cx=x+side*27,cy=y-47;
      oval(cx,cy+12,7,2.6,'#704425');oval(cx,cy+11,7,2,'#e7b25a');
      rect(cx-2,cy,4,11,'#ffebbd');line('#362518',1,cx,cy,cx,cy-3);
      const off=side>0?9630:9860;
      if(f.t<off){
        const flicker=Math.sin(f.t/51+side);
        glow(g,cx,cy-4,32,'#ffdf75cd','#ff812644');
        oval(cx+.56*flicker,cy-5,2,3.8+.6*flicker,'#fff2ac');
        oval(cx,cy-4,1,2,'#fffde7');
      }else if(f.t<off+1200){
        const u=(f.t-off)/1200;
        for(let i=0;i<7;i++)oval(cx+u*side*(11+i*3),cy-u*(41-i*4),1+u*4,2+u*5,'#ddd6ca35');
      }
      for(let i=0;i<3;i++){
        const up=ease(8300+310*i,11100,f.t),fall=ease(14000,16400+i*900,f.t);
        const wind=f.t<14000?f.t:14000;
        const drift=Math.sin(wind/524+i)*up;
        const dx=side*(i*5-14-up*(32+i*14)+drift*11+fall*(60-i*10));
        const dy=-36+i-up*(38+i*22+drift*7);
        g.save();g.translate(x+dx,y+dy+(85-dy+i*21)*fall);
        g.rotate((i-.8)*.15+side*(up*(i+.6)+drift+fall*(tau-.7)));
        g.scale(.47,.43-.31*Math.abs(Math.sin(fall*7+up*i*2.1)));
        paper(0,0);g.restore();
      }
    }
  }

  function strokeArc(g,x,y,r,start,sweep,color,line){
    g.strokeStyle=color;g.lineWidth=line;g.beginPath();
    g.arc(x,y,r,start,start+sweep);g.stroke();
  }

  // Wrap on spaces in the authored statement. Its hanging lines keep
  // their indentation, even when the portrait frame has to wrap a clause.
  function sqlLines(query,columns){
    const rows=[];
    for(const source of query.split('\n')){
      let rest=source;
      const indent=' '.repeat(source.search(/\S/)+2);
      while(rest.length>columns){
        const cut=rest.lastIndexOf(' ',columns);
        if(cut<=indent.length)break;
        rows.push(rest.slice(0,cut));
        rest=indent+rest.slice(cut+1);
      }
      rows.push(rest);
    }
    return rows;
  }

  // The same lines appear in the optional reference. Only light and
  // particles move with the hand. Keep letters level during the zoom.
  function script(g,f,query,w,h){
    if(!f.sql||f.t>=13450)return;
    const narrow=w<550&&h>=300;
    const width=Math.min(820,w-(narrow?24:Math.min(148,w*.23)));
    const size=Math.min(21,Math.max(13,Math.floor(width/34)));
    const pitch=size*.625,leading=Math.ceil(size*1.32);
    const columns=Math.floor((width-22)/pitch);
    const text=sqlLines(query,columns).join('\n');
    const visible=Math.min(8,Math.max(2,Math.floor((h*(w>h ? .25 : .30)-12)/leading)));
    const fill=text.slice(0,Math.ceil(text.length*f.sql));
    const lines=fill.split('\n').slice(-visible);
    const x=narrow?(w-width)/2:Math.min((w-width)/2,Math.max(8,w-width-134));
    const y=narrow?Math.min(115,h*.124):Math.min(72,h*.045);
    g.save();g.globalAlpha=ease(4000,4550,f.t)*(1-ease(13000,13450,f.t));
    const veil=g.createLinearGradient(x,y,x+width,y);
    veil.addColorStop(0,'#0d151cee');veil.addColorStop(.93,'#0d151cc4');veil.addColorStop(1,'#0d151c00');
    g.fillStyle=veil;g.fillRect(x,y,width,12+visible*leading);
    g.fillStyle='#edbf69';g.fillRect(x,y,2,12+visible*leading);
    g.font='bold '+size+'px monospace';g.textBaseline='middle';g.textAlign='left';
    for(const [i,row] of lines.entries()){
      for(const token of row.matchAll(/'[^']*'|[A-Za-z_]+|[0-9]+|[^\s]/g)){
        const part=token[0];
        g.fillStyle=/^[A-Z]+$/.test(part)?'#ffda84':/^['0-9]/.test(part)?'#9ce8dc':'#fff6e2';
        g.save();g.translate(x+11+token.index*pitch,y+6+(i+.5)*leading);
        g.fillText(part,0,0);g.restore();
      }
    }
    g.restore();
  }

  // The script climbs above the casting hand. Keep a clear corridor
  // between the witnesses' faces, the hand and the dummy's painted eye.
  function inscription(g,f,hand,paint,short){
    const {line}=paint(g),{t,power}=f;
    const collapse=ease(13000,13450,t);
    const spin=clamp((t-4000)/8000)*8;
    g.save();g.translate(hand.x,hand.y);g.globalAlpha=power;
    for(let i=0;i<(short?2:3);i++){
      const rise=ease(3950+i*1160,4520+i*1160,t);
      if(!rise)break;
      const radius=(short?63:76)+24*i;
      const span=2.25-.25*i;
      const size=(.97+.03*rise)*(1-.92*collapse);
      const angle=-Math.PI/2-span/2+.065*Math.sin((i===1?-1:1)*spin*1.4);
      const alpha=power*rise*(1-collapse);
      g.save();g.scale(size,size);g.translate(0,-10);
      g.globalAlpha=alpha;
      strokeArc(g,0,0,radius-10,angle,span,'#ffc449af',.75);
      strokeArc(g,0,0,radius-8,angle+.06,span-.12,'#ffe9ac6b',.55);
      for(let j=0;j<=24;j++){
        const a=angle+j*span/24;
        strokeArc(g,0,0,radius-10,a,.006,'#ffebaa',j%6?2:5);
        if(j%6===0)glow(g,Math.cos(a)*(radius-10),Math.sin(a)*(radius-10),6,'#fffdeb','#ffc24c84');
      }
      g.restore();
    }
    // Broken, accelerating traces describe the rest of the orbit. They
    // thin into a few sparks rather than passing through the faces.
    g.globalAlpha=power*(1-collapse);
    for(let i=0;i<66;i++){
      const phase=(i*.618+spin*spin*.009*(i%2?1:-1)+1)%1;
      const a=phase*Math.PI,r=(50+i*31%69)*(1-collapse);
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      if(y<23||x<-18&&x>-60&&y<66)continue;
      const d=i%4?2:7;
      line(i%3?'#ffcb6387':'#fffde6',i%4?.85:1.4,x,y,x-d*Math.sin(a),y+d*Math.cos(a));
    }
    // Fine sparks rise from the palm to the freshly written letters.
    for(let i=0;i<25;i++){
      const v=(i*.618+spin*.74)%1;
      const x=Math.sin(6*v+i)*12*v;
      const y=-v*(60+i%6*8)*(1-collapse);
      line('#fff6bdbb',1,x,y,x+.6,y-1.5);
    }
    g.globalAlpha=power;
    const fire=1+.07*Math.sin(t/71);
    glow(g,0,0,29*fire,'#fffdea','#ffb62b82');
    g.fillStyle='#fffde7';g.beginPath();g.arc(0,0,(2+collapse*9)*fire,0,tau);g.fill();
    g.restore();
  }

  function wave(g,f,hand,paint){
    const {line,oval}=paint(g);
    const {t,release,burst}=f;
    // Two nearly parallel glints begin right on the painted hand. They
    // meet as the compressed front travels to the chest of the dummy.
    const endX=f.target[0]-2,endY=f.target[1]-59;
    const x=hand.x+(endX-hand.x)*release,y=hand.y+(endY-hand.y)*release;
    const front=ease(13030,13210,t)*(1-ease(14000,14130,t));
    if(front){
      g.save();g.globalAlpha=front;
      glow(g,x,y,25,'#fffde1','#ffc53a86');
      for(const side of [-1,1]){
        const start=hand.y+side*1.4;
        line('#ffbf26ac',2.8,hand.x-1,start,x+5,y+side*(1-release)*1.6);
        line('#fffede',1,hand.x-1,start,x+5,y+side*(1-release)*1.6);
      }
      for(let i=0;i<3;i++){
        const u=release*(1-.22*i);
        const px=hand.x+(endX-hand.x)*u;
        g.beginPath();g.ellipse(px,y,2+u*14,6+u*53,0,-1.36,1.36);
        g.strokeStyle=i?'#ffd460b8':'#fffaca';g.lineWidth=i?1:2.5;g.stroke();
      }
      oval(x,y,5,6,'#fffde6');
      g.restore();
    }
    if(burst<0||burst>1180)return;
    g.save();
    const u=clamp(burst/810),radius=6+314*u*(1.7-.7*u);
    g.globalAlpha=(1-u)*(1-u*.7);
    // Keep the shock front bright around the edges. Clear the flash
    // before the painted pieces separate from the struck torso.
    g.save();g.globalAlpha=1-ease(30,210,burst);
    glow(g,endX,endY,208,'#fffde7','#ffcf68a6');
    glow(g,endX,endY,110,'#ffffff','#fffceb');g.restore();
    g.strokeStyle='#fffad5';g.lineWidth=2+9*(1-u);
    g.beginPath();g.ellipse(endX,endY,radius,radius*.89,0,0,tau);g.stroke();
    for(let i=0;i<52;i++){
      const a=i*2.4,dx=Math.cos(a),dy=Math.sin(a);
      const r=radius*(.61+(i*13%32)/40);
      line(i%3?'#ffc650':'#fffde1',i%3?1:2.4,endX+dx*r*.36,endY+dy*r*.36,endX+dx*r,endY+dy*r);
    }
    // A second, shallow wave sweeps the floorboards.
    g.globalAlpha=.77*(1-burst/1180);
    const sweep=23+burst*.28;
    g.beginPath();g.ellipse(227,184,sweep,.31*sweep,0,0,tau);
    g.strokeStyle='#ffe2a6';g.lineWidth=2;g.stroke();
    g.restore();
  }

  // Release the painted fibres, oak and torn bullseye from the impact.
  // Measure height separately from floor depth. Each piece can bounce once.
  function wreckage(g,burst,paint){
    const {oval,shard}=paint(g);
    for(let i=0;i<27;i++){
      const cell=i<6?i:6+i%3,heavy=cell<6;
      const a=i*2.39996;
      const range=42+(i*19)%100;
      const height=heavy?63+i%26:68+(17*i)%124;
      const duration=Math.sqrt((height+53)/.00043)+Math.sqrt(height/.00043);
      const age=burst-110-3*(i%17);
      if(age<=0)continue;
      const u=clamp(age/duration);
      const bounce=clamp((age-duration)/260);
      const x=227+Math.cos(a)*range*(u+.13*bounce);
      const floor=184+Math.sin(a)*range*.38*u;
      // Ballistic solution passes through the origin height and lands at zero.
      const lift=53*(1-u)+.00043*duration*duration*u*(1-u)+34*bounce*(1-bounce);
      const y=floor-lift;
      oval(x,floor,heavy?6:3,1.3,'#29161139');
      g.save();g.translate(x,y);g.rotate(a+u*(heavy?3:9)+bounce*.7);
      g.globalAlpha=ease(0,120,age);
      shard(cell,heavy?[26,26,22,34,20,17][cell]:10+i%11);
      g.restore();
    }
    // Slow-falling chaff catches the returning window light.
    for(let i=0;i<43;i++){
      const age=clamp((burst-320-i*55)/3100);
      if(!age||age===1)continue;
      const x=186+Math.cos(i*2.4)*153+9*Math.sin(14*age+i);
      const y=-30+age*245;
      g.save();g.translate(x,y);g.rotate(age*9+i);
      g.globalAlpha=.8*(1-ease(.85,1,age));shard(6+i%3,6+i%5);g.restore();
    }
  }

  function draw({g,w,h,t,query,cast,setting,practice,paint,readyFrame}){
    const f=sample(t),{camera,settle,burst}=f;
    const shake=burst>=0?Math.exp(-burst/231):0;
    // Portrait has extra headroom. Push the camera closer while the
    // inscription is forming, then pull out to show both witnesses.
    const tall=ease(.8,1.48,h/w),short=h/w<.92;
    const frame=ease(.6,1.27,h/w);
    const zoom=1+(.08+.37*frame)*camera+.22*settle-.081*shake+tall*(.125+.14*camera-.19*settle);
    const scale=zoom*Math.min(w/362,h/224,2.75);
    const centerX=192-25*camera-(28-22*tall)*settle+shake*9*Math.cos(burst/23)-7*tall*(1-camera);
    const centerY=133-19*camera+13*settle+shake*6*Math.sin(burst/18)-17*tall*camera-(short?20:31)*f.power;
    g.save();
    g.fillStyle='#170f0c';g.fillRect(0,0,w,h);
    g.save();
    g.translate(w/2,h/2);g.scale(scale,scale);g.translate(-centerX,-centerY);
    const room=setting(g,f,cast);
    furniture(g,f,paint);
    // Draw the wreck behind anyone approaching the hero.
    const broken=burst>=0;
    let prop;
    if(broken){
      prop=practice(g,f,cast);
      wreckage(g,burst,paint);
    }
    if(f.grey){
      g.save();g.globalAlpha=f.grey;
      glow(g,175,115,162,'#fff9cbed','#fff2c55b');
      g.restore();
    }
    const hand=castLayer(g,f,readyFrame,paint);
    if(!broken)prop=practice(g,f,cast);
    if(f.grey){
      // Desaturate in place. Only the real scene is affected. The warm
      // inscription and point lighting are painted after restoring source-over.
      g.save();g.globalCompositeOperation='saturation';
      g.globalAlpha=f.grey;g.fillStyle='#888';g.fillRect(-220,-190,824,643);
      g.globalCompositeOperation='source-over';g.globalAlpha=f.grey*.19;
      g.fillStyle='#081422';g.fillRect(-220,-190,824,643);g.restore();
    }
    if(f.power)inscription(g,f,hand,paint,short);
    if(f.t>=13000&&burst<=1180)wave(g,f,hand,paint);
    if(burst>0&&burst<6000){
      g.save();g.globalAlpha=.16*ease(0,350,burst)*(1-ease(390,4400,burst));
      for(let i=0;i<15;i++){
        const u=ease(0,3100+i*90,burst);
        const x=227+Math.cos(i*2.4)*u*(65+5*i);
        const y=146+Math.sin(i*2.4)*u*43-u*i*4;
        glow(g,x,y,20+44*u,'#fcdeaa91','#d9b68b6e');
      }
      g.restore();
    }
    g.restore();
    const radius=Math.hypot(w,h)*.5;
    const edge=g.createRadialGradient(w/2,h/2,0,w/2,h/2,radius);
    edge.addColorStop(0,'#10090000');edge.addColorStop(.52,'#10090000');
    edge.addColorStop(1,'#100900cc');g.fillStyle=edge;g.fillRect(0,0,w,h);
    g.restore();
    script(g,f,query,w,h);
    return room&&prop;
  }

  // The neighbouring dialogue uses the same furniture, exactly at rest.
  // The stage owns the floor contact of the painted dummy.
  function drawRoom(g,paint,wreck){
    const f=sample(wreck?duration:0);
    g.save();
    furniture(g,f,paint);
    if(wreck)wreckage(g,f.burst,paint);
    g.restore();
  }

  return {draw,drawRoom,sample,duration,sqlLines};
})();
if(typeof module!=='undefined')module.exports=PilgrimageCinema;
