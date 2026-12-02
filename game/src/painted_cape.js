/* Fitted cloak panels share shoulder registration and directional arm occlusion. */
const PaintedCape = (() => {
  const file='painted-two-body/travelling-cape.webp';
  const frame={r:[0,0,160,200],m:[0,200,160,200]};
  const variants=['cloak-royal','cloak-silk','cloak-wool','relic-u_b4','relic-u_r4','relic-u_r8','relic-u_w7'];
  const fittedFile='painted-two-body/fitted-capes.webp';
  const cloakKeys=['cloak-travelling',...variants];
  const isFitted=slot=>slot.id===10 && cloakKeys.some(key=>slot.bank?.doll?.file?.endsWith('-'+key+'.webp'));
  const variant=key=>variants.indexOf(key);
  const textureFile=key=>variant(key)<0?file:fittedFile;
  const textureFrame=key=>variant(key)<0?frame:{r:[160*variant(key),0,160,200],m:[160*variant(key),200,160,200]};
  const mantleFrame=key=>{const x=160*Math.max(0,variant(key));return {r:[x,400,160,80],m:[x,480,160,80]};};

  function drawMantle(g,image,pose,direction,paper) {
    if(direction>=3 && direction<=5)return;
    const [top,cx,head]=pose.head;
    const side=[0,-.71,-1,-.71,0,.71,1,.71][direction];
    const reach=Math.abs(side);
    const chest=cx-side*head*.30;
    const span=head*(paper?2.54:2.20)*(1-.50*reach);
    const y=paper?top+head*1.28:pose.sockets.collar.p[1]-head*.13;
    const h=head*(paper?.91:.74);
    const middle=chest+span*side*.49;
    const left=chest-span/2,right=chest+span/2;
    // The near panel turns towards the viewer; the far panel disappears at profile.
    if(middle-left>.1)g.drawImage(image,0,0,80,80,left,y,middle-left,h);
    if(right-middle>.1)g.drawImage(image,80,0,80,80,middle,y,right-middle,h);
  }
  function draw(g,image,pose,direction=0,state='idle',phase=0,paper=false,key='cloak-travelling') {
    const [top,cx,head]=pose.head;
    const side=[0,-.71,-1,-.71,0,.71,1,.71][direction];
    const rear=direction>=3 && direction<=5;
    const speed=state==='run'?1:state==='walk'?.38:0;
    const ceremonial=variant(key)>=0;
    const span=ceremonial?(key==='cloak-silk'?3.16:3.40):(paper?3.82:3.58);
    const width=head*span*(1-.52*Math.abs(side));
    const long=key==='cloak-royal'||key?.startsWith('relic-');
    const height=head*(long?(paper?6.0:4.95):ceremonial?(paper?5.35:4.55):(paper?5.0:4.25))*(state==='sit'?.68:1);
    const ripple=Math.sin(phase*2*Math.PI)*speed;
    const y=top+head*(paper?(ceremonial?1.59:1.75):rear?1.32:1.53);
    const x=cx-side*head*(paper?0:.42);
    const rows=Math.max(1,Math.round(height));
    for(let row=0;row<rows;row++){
      const t=(row+.5)/rows,trail=-side*head*(.45+speed*1.15)*t*t;
      const sway=head*ripple*.16*t*t;
      const sy=row*image.height/rows;
      g.drawImage(image,0,sy,image.width,image.height/rows,x+trail+sway-width/2,y+row,width,1.03);
    }
  }
  return {file,frame,isFitted,textureFile,textureFrame,mantleFrame,draw,drawMantle};
})();
