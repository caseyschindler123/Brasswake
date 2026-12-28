// A cutaway of the work site. The caller has already settled the attempt.
// All motion ends on the same still used with reduced effects.
const TownWorkScene = (() => {
  const sites = {
    brace:'shallow', line:'shallow', channel:'marsh', escort:'marsh',
    ewe:'meadow', lambs:'meadow', pin:'trail', guard:'shallow',
    brake:'volcanic', cooling:'volcanic', repair:'cave', relief:'cave',
    deliver:'snow', watch:'snow', hinge:'marble', 'side-door':'marble'
  };
  const width=360, height=134;
  const turn=(t,start,end)=>Math.min(1,Math.max(0,(t-start)/(end-start)));
  const ease=t=>t*t*(3-2*t);
  const wave=t=>Math.sin(Math.PI*t);

  function paint(g,images,figure,path,ok,t) {
    const at=(a,b)=>ease(turn(t,a,b));
    const act=at(.08,.69), settle=at(.55,.94);
    const back=ok?0:settle;
    const move=act-back*.78;
    const stride=t>.09 && t<.88 ? Math.floor(t*24)%12 : -1;
    const walking=stride>=0;
    const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
    const line=(points,w,color)=>{
      g.beginPath();
      for(const [x,y] of points)g.lineTo(x,y);
      g.lineJoin='round';g.lineCap='round';g.lineWidth=w;g.strokeStyle=color;g.stroke();
    };
    const oval=(x,y,rx,ry,color)=>{
      g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
    };
    const glow=(x,y,r,color)=>{
      const light=g.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,color);light.addColorStop(1,'transparent');
      box(x-r,y-r,r*2,r*2,light);
    };
    const shade=(x,y,w)=>oval(x,y,w,w*.22,'#120e1159');
    const wood=(x,y,w,h)=>{
      box(x-1,y,w+2,h+3,'#38231a');
      g.drawImage(images.wood,x,y,w,h);
      box(x,y,w,1,'#ffe2ae94');
      box(x,y+h-2,w,2,'#49281cbf');
      for(const a of [x+3,x+w-3]){
        oval(a,y+3,1.45,1.45,'#251b19');
        oval(a-.4,y+2.5,.7,.55,'#dbbc86');
      }
    };
    const metal=(points,w)=>{
      line(points,w+2,'#201c19');line(points,w,'#74604b');line(points,Math.max(.8,w*.38),'#ebcb87');
    };
    const rope=points=>{
      line(points,4,'#321c10');line(points,2.5,'#c58745');
      g.setLineDash([1.4,2]);line(points,1.5,'#ffe4a5');g.setLineDash([]);
    };
    const prop=(key,x,y,h,flip=false)=>{
      const [a,b,w,l]=ArtData.places[key], size=w*h/l;
      g.save();g.translate(x,y);if(flip)g.scale(-1,1);
      g.drawImage(images.places,a,b,w,l,-size/2,-h,size,h);
      g.restore();
    };
    const person=(role,x,y,dir=6,size=.94,step=-1)=>{
      const sprite=figure(role,dir,step);
      if(!sprite)return;
      shade(x,y,16*size);
      g.drawImage(sprite.detail||sprite,x-sprite.originX*size,y-sprite.originY*size,sprite.width*size,sprite.height*size);
    };
    const ripples=(x,y,size)=>{
      for(let i=0;i<5;i++){
        const offset=(i%2?-1:1)*(size-i*2);
        const left=x+offset+wave(t*4+i)*3;
        line([[left-6,y+i*2],[left+3,y+i*2-1],[left+7,y+i*2]],1.4,'#ebfaffad');
      }
    };
    const bank=(x,y)=>{
      prop('stones',x,y,35);
      prop('reeds',x+21,y+5,48);
    };
    const lantern=(x,y,fire)=>{
      shade(x,y,12);
      prop('shiplantern',x,y,50);
      if(fire){
        glow(x,y-16,81*fire,'#ffbd37a5');
        glow(x,y-17,19*fire,'#ffffc9');
      }else{
        oval(x,y-17,8,10,'#151526c2');
        for(let i=0;i<3;i++)oval(x+3*i,y-42-i*5,4+i,4,'#7f899280');
      }
    };

    g.drawImage(images.floor,0,0,width,height);
    const wash=g.createLinearGradient(0,0,0,height);
    wash.addColorStop(0,'#191124ad');wash.addColorStop(.32,'#ffc69418');wash.addColorStop(1,'#1a0c1a33');
    box(0,0,width,height,wash);

    if(path==='brace'||path==='line'){
      prop('rowboat',56,68,71);
      ripples(54,62,20);
      prop('nets',302,56,70);
      wood(242,46,137,87);
      const tilt=(1-act)*-.065+back*.14;
      g.save();g.translate(180,85);g.rotate(tilt);
      wood(-190,-12,205,58);
      prop('fishbarrel',-154,35,55);
      person('hero',-42,19);
      // The bolt and the tail of the knot respond to the load separately.
      g.translate(-9,-2);
      if(path==='brace')g.rotate(back*.92);
      metal([[0,2],[0,-12]],6);
      metal([[-12,-12],[12,-12]],5);
      g.restore();
      const slack=path==='line'?back:0;
      const knot=path==='line';
      if(knot)wood(253,42,13,48);
      rope([[171+slack*34,74+slack*33],[204,76+slack*37],[258,63],[281+move*10,65]]);
      if(knot)for(let i=0;i<3;i++)rope([[252,60+i*3],[267,61+i*3]]);
      for(let i=0;i<3;i++)rope([[166+i*3+slack*34,71+slack*33],[169+i*3+slack*34,78+slack*33]]);
      person('worker',287+move*10,94,2);
      ripples(202,117,20);
    }else if(path==='channel'||path==='escort'){
      box(0,0,width,height,'#03657458');
      prop('lilies',35,39,29);bank(16,112);bank(320,38);
      const channel=path==='channel';
      const boat=channel?114+move*146:68;
      if(channel){
        for(let i=0;i<5;i++)prop('reeds',146+i*18,62-act*(12+i*3),59);
        prop('driftwood',165,95,36);
        person('hero',82,101);
      }else{
        wood(194,64,185,53);
        prop('fence',309,75,53);
        person('hero',139+move*129,106,6,.88,stride);
        if(back)ripples(168,106,14);
      }
      const walk=channel?0:at(.25,.94)*(ok?157:52);
      prop('rowboat',boat,106,70,true);
      g.save();
      if(channel||walk<20) {
        g.beginPath();g.rect(boat-18,10,36,56);g.clip();
      }
      person('extra',boat+walk,80+walk*.12,6,.71,channel?-1:stride);
      g.restore();
      ripples(boat,101,23);
      if(channel){
        for(let i=0;i<4;i++)prop('reeds',147+i*23,139+act*21,55);
        if(back)ripples(155,96,18);
      }else prop('reeds',105,134,46);
    }else if(path==='ewe'||path==='lambs'){
      const sheep=(x,y,s,flip=false)=>{
        const m=ArtData.mobs,[u,v]=m.at.a7;
        shade(x,y,34*s);
        g.save();g.translate(x,y);if(flip)g.scale(-1,1);
        g.drawImage(images.flock,u*m.cw,v*m.ch,m.cw,m.ch,-50*s,-85*s,100*s,88*s);
        g.restore();
      };
      prop('haystack',28,72,80);
      for(let i=0;i<4;i++)prop('fence',83+i*80,40,54);
      if(path==='ewe'){
        const y=109+7*(1-move);
        person('hero',104,105,6,1.14);
        sheep(185,y,1.17);
        prop('hay',315,106,65);
        g.save();g.translate(177+back*16,y-16+back*13);g.rotate(back*1.3);
        wood(-5,-11,8,23);
        for(let i=-1;i<2;i++)line([[-7,i*6-1],[6,i*6+1]],4,'#fff5d1');
        g.restore();
      }else{
        prop('fence',248,58,49);
        person('hero',75+act*57,107,6,.96,stride);
        for(let i=0;i<3;i++){
          const x=108+i*34+act*113+back*(i===0?-168:i===1?67:13);
          const y=68+i*16+back*(i===1?-25:12);
          sheep(x,y-(walking?Math.abs(wave(t*7+i))*3:0),.52,i!==0||ok);
        }
        prop('fence',252,132,52);
        prop('gate',192,53,50);
      }
    }else if(path==='pin'||path==='guard'){
      if(path==='pin'){
        prop('woodpile',312,67,77);
        prop('wagon',154,118,116);
        person('worker',74,100,6,1.05);
        person('hero',250,109,2,1.15);
        // A spoke and axle at the wagon's near wheel.
        g.save();g.translate(166,100);g.rotate(move*4.6);
        for(let i=0;i<4;i++){g.rotate(Math.PI/4);metal([[-13,0],[13,0]],1.2);}
        g.restore();
        const x=166+back*35,y=100+back*22;
        metal([[x-7,y+3],[x+7,y-3]],5);
        oval(x+6,y-3,3,4,'#eee1be');
      }else{
        bank(13,102);prop('wetrock',133,126,35);
        wood(170,65,205,77);
        const x=53+move*136;
        prop('wagon',x,93,72,true);
        rope([[x+16,74],[x+85,68]]);
        for(let i=0;i<2;i++)person('horse',x+81+i*10,81+13*i,6,.55,stride);
        prop('stones',151,105,29);
        if(!ok)ripples(164,109,21);
        person('hero',199+move*124,119,6,.88,stride);
      }
    }else if(path==='brake'||path==='cooling'){
      box(0,0,width,height,'#1c0c14a0');
      glow(54,57,135,'#ff6b148c');
      prop('cauldron',35,103,89);
      wood(95,-8,17,137);wood(254,-8,17,137);wood(81,-3,202,19);
      wood(131,110,107,19);
      const hook=path==='cooling'?44+wave(t*2)**2*39+18*move:45+act*31+back*34;
      for(let y=hook-24;y>0;y-=8){
        oval(180,y,4,7,'#c39d6d');oval(180,y,2,5,'#402f28');
      }
      metal([[180,hook-25],[180,hook-11],[186,hook-8],[186,hook-3],[181,hook],[174,hook-2],[172,hook-7]],4);
      line([[95,76],[110,76]],2,'#ffeac0');
      person('worker',297,99,2);
      metal([[260,78],[278,48+act*18]],4);
      oval(278,48+act*18,4,4,'#c55426');
      person('hero',82-back*21,119);
      if(path==='cooling'){
        metal([[101,54],[131,54],[131,62]],6);
        metal([[109,46],[123,46]],3);
        line([[131,64],[133,77],[130,106]],5,'#8ddff7');
        ripples(130,101,10);
        for(let i=0;i<11;i++)oval(129+Math.sin(i*3)*i*2,99-i*(3+back*5),6+i*back*1.9,8+i*back,'#e4f2ff77');
      }else if(back)ripples(181,108,18);
    }else if(path==='repair'||path==='relief'){
      box(0,0,width,height,'#0d1125ac');
      prop('stones',24,88,81);prop('ice',314,67,74);
      wood(55,0,18,122);wood(278,0,18,123);wood(47,1,262,15);
      if(path==='repair'){
        wood(145,93,67,13);
        person('worker',241,98,2,1.02);person('hero',112,111,6,1.04);
        const fire=ok ? .48+.22*act : .12+.38*wave(t*8)**2;
        lantern(179,93,fire);
        wood(167-act*10,56,5+back*13,34);
      }else{
        lantern(246,83,.8);
        person('worker',133+move*96,100,6,.9,stride);
        const exit=ok?at(.4,.98):0;
        person('extra',222-exit*104,104,2,.85,exit?stride:-1);
        person('hero',94+move*70-exit*81,114,exit?2:6,.94,stride);
        if(!ok)for(let i=0;i<5;i++)prop('wetrock',206+i*17-settle*(62+i*3),79+i*7+settle*18,14+i*2);
      }
    }else{
      const snow=path==='deliver'||path==='watch';
      box(0,0,360,134,snow?'#2b456c80':'#97472342');
      for(let i=0;i<5;i++)wood(61-i*12,65+i*13,249+i*24,13);
      box(206,30,48,42,'#251810b5');
      prop('archway',230,79,106);
      if(snow){
        prop('ice',32,90,83);
        for(let i=0;i<42;i++){
          const x=(i*67+t*142)%360,y=(i*29+t*79)%134;
          line([[x,y],[x-5,y-2]],1.4,'#edf5ffae');
        }
        if(path==='deliver'){
          person('hero',108+act*60,110-act*25,6,.91,stride);
          lantern(132+act*92,98-act*31,1-back);
        }else{
          person('hero',93,113,6);
          person('worker',250-move*117,83+move*37,1,.91,stride);
          person('extra',265-move*76,71+move*43,1,.82,stride);
          g.save();g.translate(192,22);g.rotate(back*-1.08);
          prop('gate',-19,48,43);g.restore();
        }
      }else{
        prop('banner',301,91,93);
        if(path==='hinge'){
          person('hero',158,101,6,1.06);person('worker',282,94,2);
          g.save();g.translate(205,19);g.rotate(back*.08);
          const w=49-35*move;
          wood(0,0,w,59);
          for(let i=0;i<2;i++)metal([[0,8+42*i],[w*.57,8+42*i]],3);
          oval(w-6,31,3,3,'#ffd589');g.restore();
          if(back)line([[231,81],[222,82],[216,84]],3,'#53321f');
        }else{
          person('hero',148,86,6,.88);
          const through=at(.05,.86);
          for(let i=0;i<4;i++){
            const f=ok?turn(through,i*.15,.55+i*.15):through;
            if(ok&&f===1)continue;
            person('extra'+i,133-i*28+f*(96+i*(ok?28:19)),96+i*8-f*(27+i*(ok?8:3)),5,.86,stride);
          }
          if(ok&&t>=.88)person('worker',233,60,4,.74);
        }
      }
    }
    const rim=g.createRadialGradient(180,67,73,180,67,200);
    rim.addColorStop(0,'transparent');rim.addColorStop(1,'#170f19af');box(0,0,width,height,rim);
  }

  async function picture(file){
    const image=new Image();
    image.src='art/'+file+'.webp';
    await image.decode();
    return image;
  }

  function cast(look,speaker){
    const cast={hero:{look},worker:{look:speaker.npcLook,actor:speaker}};
    return (role,source,step)=>{
      if(role==='horse')return CharacterField.mount(null,Mounts.regionalBreed(4),source,step>=0,false,0,Math.max(0,step)/12);
      if(!cast[role]){
        const actor={kind:'folk',r:speaker.r,venueId:'town-work-'+role};
        cast[role]={look:NpcAppearance.describe(actor),actor};
      }
      const person=cast[role];
      return CharacterField.frame(person.look,{cinema:true,source,row:step<0?-1:0,frame:Math.max(0,step)*2},person.actor);
    };
  }

  // The scene lives exactly as long as this result canvas. Never wait for it
  // to enable Continue, never resolve the work decision a second time.
  async function play(canvas,path,ok,look,speaker,reduced) {
    if(!Object.hasOwn(sites,path)||typeof ok!=='boolean')return;
    canvas.dataset.work=path;
    canvas.dataset.result=ok?'done':'retry';
    const [floor,wood,places,flock]=await Promise.all([
      picture('g/'+sites[path]),picture('g/planks'),picture('pp'),
      sites[path]==='meadow'?picture('mobs'):null
    ]);
    if(!canvas.isConnected)return;
    const figures=cast(look,speaker);
    const g=canvas.getContext('2d');
    g.scale(canvas.width/width,canvas.height/height);
    g.imageSmoothingQuality='high';
    const render=t=>{
      let ready=true;
      paint(g,{floor,wood,places,flock},(...args)=>{
        const frame=figures(...args);
        if(!frame)ready=false;
        return frame;
      },path,ok,t);
      return ready;
    };
    // The field painter can discover linked costume layers while resolving a
    // pose. Assemble the last frame first so anyone can leave immediately.
    for(let pass=0;!render(1);pass++){
      if(pass>=10||!CharacterBank.status().pending)throw Error('Missing town work figure for '+path);
      await CharacterBank.wait();
      if(!canvas.isConnected)return;
    }
    canvas.style.visibility='visible';
    if(!reduced){
      const start=performance.now();
      for(;;){
        const now=await new Promise(requestAnimationFrame);
        if(!canvas.isConnected)return;
        const t=turn(now,start,start+2100);
        // Late walk sheets cannot leave gaps in the final illustration.
        if(t===1){render(1);break;}
        if(!render(t))render(1);
      }
    }
    canvas.dataset.settled='true';
  }

  const markup='<canvas class="town-work-scene" width="720" height="268" aria-hidden="true" style="display:block;flex:none;width:100%;max-width:540px;height:auto;margin-inline:auto;border-radius:8px;visibility:hidden"></canvas>';
  return {markup,paint,play};
})();
if(typeof module!=='undefined')module.exports=TownWorkScene;
