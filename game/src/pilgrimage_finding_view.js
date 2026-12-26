/* A transient close-up of a newly saved observation. No game clock or input ownership. */
const PilgrimageFindingView = (() => {
  const actions = new Map([
    ['f01','landing'], ['f02','vision'], ['f03','hoof'],
    ['f01-copy','rubbing'], ['f02-copy','rubbing'], ['f03-copy','rubbing'],
    ['f04-copy','copy'], ['f05-copy','copy'], ['f06','rubbing'],
    ['f07','tag'], ['f07-copy','copy'], ['f08','book'], ['f09','reverse'],
    ['f10','letter'], ['f10-copy','letter'], ['f11','brush'],
  ]);
  // Select only the raw persisted source. A copied lead and its firsthand
  // counterpart share a page, but do not have the same illustration.
  function observation(leaves, leaf) {
    const source=leaves?.[leaf]?.at(-1)?.source;
    const action=actions.get(source);
    if (!action) return null;
    const content=typeof PilgrimageExpeditionContent==='undefined' ?
      require('./pilgrimage_expeditions_content') : PilgrimageExpeditionContent;
    return {action, figure:content.lineArt[source]};
  }
  function ease(t,from,to) {
    const p=Math.min(1,Math.max(0,(t-from)/(to-from)));
    return p*p*(3-2*p);
  }
  function phase(action,t,still) {
    const paper=ease(t,.12,.43), leave=ease(t,.57,.92);
    return {
      turn:still?1:paper,
      mark:still?1:ease(t,.32,.79),
      walk:still?(action==='hoof'?1:0):action==='hoof'?ease(t,.08,.64):leave,
      lift:still?0:Math.sin(Math.PI*ease(t,.05,.5)),
      opacity:still?1:ease(t,0,.07)*(1-ease(t,.87,1))
    };
  }

  function panel(g,parch,x,y,w,h,wash) {
    g.save();
    g.shadowColor='#180e0ec9';g.shadowBlur=7;g.shadowOffsetY=3;
    g.drawImage(parch,x,y,w,h);
    g.restore();
    if(wash){g.fillStyle=wash;g.fillRect(x,y,w,h);}
    g.strokeStyle='#6d391b90';g.lineWidth=.8;
    g.strokeRect(x+2,y+2,w-4,h-4);
  }
  function fold(g,points,color) {
    g.beginPath();
    for(const [x,y] of points)g.lineTo(x,y);
    g.closePath();g.fillStyle=color;g.fill();g.strokeStyle='#582c1c9a';g.stroke();
  }
  function dispatch(g,p,{parch,seal}) {
    const hinge=Math.cos(Math.PI*p.turn), rise=32*ease(p.turn,.54,1);
    panel(g,parch,53,45,174,66,'#88482045');
    if(hinge<0) fold(g,[[53,45],[140,45+hinge*39],[227,45]],'#b18051');
    g.save();g.translate(140,56-rise);g.rotate(-.06*p.turn);
    panel(g,parch,-69,0,138,49);
    ruled(g,-53,9,108,1);g.restore();
    fold(g,[[53,45],[140,90],[227,45],[227,111],[53,111]],'#d5ac72');
    fold(g,[[53,111],[140,69],[227,111]],'#e8c18a');
    if(hinge>=0)fold(g,[[53,45],[140,45+hinge*45],[227,45]],'#f0d19b');
    g.drawImage(seal,30,24,124,123,126+68*p.turn,68+13*p.turn,29,29);
  }
  // Short ink strokes suggest a written account without inventing legible clues.
  function ruled(g,x,y,w,amount) {
    g.save();g.translate(x,y);g.scale(w/100,1);
    g.strokeStyle='#683b28';g.lineWidth=1.3;
    for(let i=0;i<5;i++){
      const end=Math.floor((i===4?61:92-i%3*6)*ease(amount,i/5,(i+1)/5));
      g.beginPath();
      for(let u=0;u<end;u+=2){
        const v=i*6+Math.sin(u*2.4+i)*1.25;
        if(u%24===0)g.moveTo(u,v);else g.lineTo(u,v);
      }
      g.stroke();
    }
    g.restore();
  }
  function drawing(g,path,x,y,scale,mark,ink) {
    g.save();g.translate(x,y);g.scale(scale,scale);
    g.beginPath();g.rect(0,0,80*mark,52);g.clip();
    g.lineWidth=1.65;g.strokeStyle=ink;g.lineCap='round';g.stroke(path);
    g.restore();
  }
  function copy(g,action,p,art,path) {
    const {parch,ring}=art;
    g.save();g.translate(74,60);g.rotate(-.09);
    const turn=action==='reverse'||action==='tag';
    if(turn)g.scale(Math.max(.022,Math.abs(Math.cos(p.turn*Math.PI))),1);
    if(action==='book'){
      panel(g,parch,-61,-43,122,86,'#481d13d9');
      panel(g,parch,-57,-39,56,78);
      panel(g,parch,1,-39,56,78);
      ruled(g,7,-25,46,1);ruled(g,7,10,39,1);
      // The binding stays fixed as the free edge turns over it.
      const edge=55*Math.cos(p.turn*Math.PI);
      if(Math.abs(edge)>1){
        g.save();g.scale(edge/55,1);
        panel(g,parch,0,-39,55,78,edge>0?'#8c5c2c88':null);
        ruled(g,5,-21,44,1);g.restore();
      }
    }else if(action==='reverse') {
      panel(g,parch,-45,-46,90,92,'#63432580');
      g.drawImage(ring,-36,-42,72,84);
      if(p.turn>.5)drawing(g,path,-40,-26,1,1,'#412615');
    }else{
      const brushed=action==='brush';
      panel(g,parch,-57,-42,114,84,brushed?'#534326a0':action==='tag'?'#9e46108c':'#a5722c32');
      if(action==='tag'||brushed) {
        g.fillStyle='#482b1f';
        for(const u of [-48,48]){g.beginPath();g.arc(u,-33,3,0,Math.PI*2);g.fill();}
      }
      if(path)drawing(g,path,-54,-35,1.34,brushed?ease(p.turn,0,.9):1,'#472a19');
      else if(!turn||p.turn>.5)ruled(g,-44,-20,90,1);
      if(brushed && p.turn<1) {
        g.translate(-56+112*p.turn,-4);
        fold(g,[[-7,-54],[11,-54],[17,4],[-14,4]],'#d29d56');
        panel(g,parch,-10,-67,23,41,'#68371acc');
        for(let i=0;i<18;i++){
          g.fillStyle='#ffe8aa9e';g.fillRect(i*1.7,7+9*Math.sin(i*4+p.turn*20),1.4,1.4);
        }
      }
    }
    g.restore();
    g.save();g.translate(205,59);g.rotate(.055);
    panel(g,parch,-60,-44,120,88);
    if(path)drawing(g,path,-57,-37,1.41,p.mark,'#4c2c18');
    else ruled(g,-46,-21,95,p.mark);
    if(p.mark>0 && p.mark<1){
      const x=path?-57+113*p.mark:-46+90*(p.mark*5%1);
      const y=path?25*Math.sin(p.mark*28):-21+Math.floor(p.mark*5)*6;
      g.translate(x,y);g.rotate(.48);
      fold(g,[[-3,-8],[0,0],[3,-8]],'#29201c');
      panel(g,parch,-3,-70,7,63,'#6f3715cd');
    }
    g.restore();
  }
  function study(g,action,p,art,path) {
    const {parch,fish,wood,stag}=art;
    if(action==='landing') {
      for(let i=0;i<4;i++){
        g.strokeStyle='#9acbb773';g.beginPath();
        g.ellipse(83,83+i*4,45+i*7+p.lift*10,4+i*.6,0,0,Math.PI*2);g.stroke();
      }
      g.save();g.translate(80,62-14*p.lift);g.rotate(-.14*p.lift);
      g.drawImage(fish,-87,-87*fish.height/fish.width,174,174*fish.height/fish.width);
      g.restore();
    }else if(action==='vision') {
      g.drawImage(wood,0,0,280,120);
      g.fillStyle='#14234292';g.fillRect(0,0,280,120);
      panel(g,parch,10,-8,44,145,'#66361baf');
      drawing(g,path,6,27,.65,1,'#45332b');
      const [w,h]=WildernessMotionArt['mist-stag'].cell;
      const step=Math.floor(p.walk*12)%4;
      g.drawImage(stag,step*w,2*h,w,h,50-p.walk*183,8,108,100);
    }else{
      const frame=CharacterField.mount(null,Mounts.regionalBreed(5),6,p.walk>0&&p.walk<1,false,0,p.walk*.99);
      if(!frame)return false;
      drawing(g,path,12,81,.64,ease(p.walk,0,.4),'#542f1d');
      const z=87/frame.originY;
      g.drawImage(frame,48+p.walk*64-frame.originX*z,99-frame.originY*z,frame.width*z,frame.height*z);
    }
    g.save();g.translate(217,61);g.rotate(.075);
    panel(g,parch,-54,-43,108,86);
    drawing(g,path,-52,-33,1.29,p.mark,'#422215');
    g.restore();
    return true;
  }
  let active;
  function show(finding,valid,still) {
    if(!finding)return;
    const {action,figure}=finding, path=figure && new Path2D(figure);
    const art={},files={parch:'art/ui/parch.webp'};
    if(action==='landing') files.fish=FieldGuideArt.illustration('fishing','fish.bellwater-tench').image;
    if(action==='vision') {
      files.wood='art/taming/willow-wood.webp';
      files.stag='art/'+WildernessMotionArt['mist-stag'].motion;
    }
    if(action==='reverse')files.ring='art/ui/medallion.webp';
    if(action==='letter')files.seal='art/ui/seal.webp';
    for(const [id,file] of Object.entries(files)){
      const image=new Image();image.src=file;art[id]=image;
    }
    const card=document.createElement('canvas');
    card.width=560;card.height=240;card.dataset.finding=action;
    card.setAttribute('aria-hidden','true');
    card.style.cssText='position:fixed;z-index:96;pointer-events:none;left:50%;transform:translateX(-50%);top:max(7dvh,env(safe-area-inset-top));width:min(280px,73vw,36dvh);height:auto;border:1px solid #c8a45e;border-radius:9px;box-shadow:0 3px 12px #140c08a6';
    const g=card.getContext('2d');
    if(!g)return;
    g.scale(2,2);
    active?.remove();active=card;
    const issued=performance.now();
    let start,host,last=-Infinity;
    function finish(){
      card.remove();
      if(active===card)active=null;
    }
    function paint(now){
      if(active!==card || !valid() || (host&&!card.isConnected) ||
         (start===undefined?now-issued>3000:now-start>=2500))return finish();
      if(still && start!==undefined) {
        setTimeout(()=>paint(performance.now()),150);
        return;
      }
      requestAnimationFrame(paint);
      if(now-last<42)return;
      last=now;
      if(Object.values(art).some(im=>!im.naturalWidth))return;
      const p=phase(action,(now-(start??now))/2500,still);
      const bg=g.createLinearGradient(0,0,0,120);
      const colors=action==='landing'?['#0c2031','#39726d']:action==='hoof'?['#fedba1','#ad6338']:['#623c26','#291a16'];
      bg.addColorStop(0,colors[0]);bg.addColorStop(1,colors[1]);
      g.fillStyle=bg;g.fillRect(0,0,280,120);
      if(action==='letter')dispatch(g,p,art);
      else if(['landing','vision','hoof'].includes(action)){
        if(!study(g,action,p,art,path))return;
      }else copy(g,action,p,art,path);
      card.style.opacity=p.opacity;
      if(!host){
        host=document.querySelector('dialog:modal') || document.body;
        host.append(card);start=now;
      }
    }
    requestAnimationFrame(paint);
  }
  return {observation,phase,show};
})();
if(typeof module!=='undefined')module.exports=PilgrimageFindingView;
